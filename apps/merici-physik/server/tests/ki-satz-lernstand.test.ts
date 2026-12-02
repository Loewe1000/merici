// Tests: Korrektur eines Satz-Urteils durch die Lehrkraft zieht den Lernstand des Kindes nach (server/ki/satz-ergebnis.ts) –
// Zuordnung beim Speichern der Runde, richtig/falsch/Punkte/„gemeistert“, Rückgängig stellt das Original exakt her, alte Zeilen ohne Zuordnung
// – npx tsx --test server/tests/ki-satz-lernstand.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { merkeSatz } from "../ki/satz-daten.ts";
import { aufgabenErgebnis } from "../ki/satz-ergebnis.ts";
import type { Level } from "../../src/content/types.ts";
import type { KiSaetzeListe, KiSatzEntscheidungErgebnis, KiSatzZurueck } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = { grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a")] }] }] };
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));
const AUFGABE = { art: "wandler", kennung: "foehn" } as const;
const S1 = "Der Föhn macht Wind aus Strom.";
const S2 = "Der Föhn macht Wärme und Wind aus Strom.";
const S3 = "Der Föhn macht Wärme aus Strom.";

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, adminAccounts: ["chef.admin"] }, secret: "geheim", catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, teacher: boolean) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups: g5a }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true), s: mk("s", "Anna Beispiel", false) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown, status = 200): Promise<T> => {
    const res = await req(who, method, p, body);
    const text = await res.text();
    assert.equal(res.status, status, `${method} ${p}: ${text}`);
    return JSON.parse(text) as T;
  };
  return { db, ids, req, json };
}
type W = ReturnType<typeof world>;

const satzInput = (text: string, v: "richtig" | "falsch") => ({ kind: "kisatz", text, ruling: { v, src: "ki", ...(v === "falsch" ? { text: "Das passt noch nicht zur Aufgabe." } : {}) } });
const check = (inputs: unknown[], status: string[]) => ({ inputs, status, at: "2026-11-01T10:00:00.000Z" });
const stepLog = (checks: unknown[]) => ({ hintOpened: false, solutionShown: false, checks });
const taskOf = (n: number) => ({ blockId: "a", level: 1, key: `a-${n}`, steps: [{ instruction: "Beschreibe.", hint: "Tipp", explanation: "So", content: [] }] });
const einfach = (n: number) => ({ task: taskOf(n), outcome: "first", steps: [stepLog([check([{ kind: "number", text: "1" }], ["ok"])])] });

/** Runde mit drei Aufgaben; Aufgabe 0: erster Satz falsch, zweiter richtig (KI) = im zweiten Versuch gelöst */
function runde(w: W, extra: Record<string, unknown> = {}) {
  const log = [
    { task: taskOf(0), outcome: "second", steps: [stepLog([check([satzInput(S1, "falsch")], ["error"]), check([satzInput(S2, "richtig")], ["ok"])])] },
    einfach(1), einfach(2),
  ];
  return w.json<{ blockId: string }>("s", "POST", "/api/results", { blockId: "a", level: 1, items: [{ level: 1, outcome: "second" }, { level: 1, outcome: "first" }, { level: 1, outcome: "first" }], log, ...extra });
}
const ergebnis = (db: Db) => get<{ id: number; correct: number; total: number; score: number; items_json: string; log_json: string }>(db, "SELECT id, correct, total, score, items_json, log_json FROM results ORDER BY id DESC LIMIT 1")!;
const standA = (db: Db, userId: string) => ({ ...get<{ solved: number; mastered: number; best_score: number; mastered_at: string | null }>(db, "SELECT solved, mastered, best_score, mastered_at FROM block_states WHERE user_id = ? AND block_id = 'a'", userId)! });
const ausgang = (r: { items_json: string }) => (JSON.parse(r.items_json) as { outcome: string }[])[0].outcome;

async function saetze(w: W): Promise<Record<string, string>> {
  const liste = await w.json<KiSaetzeListe>("t", "GET", "/api/ki/saetze");
  return Object.fromEntries(liste.eintraege.map((e) => [e.text, e.id]));
}
const entscheide = (w: W, id: string, v: "richtig" | "falsch", status = 200) => w.json<KiSatzEntscheidungErgebnis>("t", "POST", `/api/ki/saetze/${id}`, { v }, status);
const zurueck = (w: W, id: string, vorher: KiSatzZurueck) => w.json<KiSatzEntscheidungErgebnis>("t", "POST", `/api/ki/saetze/${id}/zurueck`, vorher);

test("Ergebnis einer Aufgabe aus dem Protokoll: zwei Fehler = failed, ein Fehler = second, sonst first", () => {
  const c = (...s: string[]) => check([], s);
  assert.equal(aufgabenErgebnis({ steps: [stepLog([c("ok")])] }), "first");
  assert.equal(aufgabenErgebnis({ steps: [stepLog([c("error"), c("ok")])] }), "second");
  assert.equal(aufgabenErgebnis({ steps: [stepLog([c("error"), c("error")])] }), "failed");
  assert.equal(aufgabenErgebnis({ steps: [stepLog([c("ok", "error")]), stepLog([c("ok")])] }), "failed");
  assert.equal(aufgabenErgebnis({ steps: [stepLog([c("empty"), c("remark"), c("ok")])] }), "first", "unvollständige Prüfungen und Anmerkungen zählen nicht");
  assert.equal(aufgabenErgebnis({ steps: [stepLog([c("open")])] }), "second");
  assert.equal(aufgabenErgebnis({ steps: [] }), null);
});

test("Satz-Korrektur zieht den Lernstand nach, Rückgängig stellt das Original exakt her", async () => {
  const w = world();
  // die beiden Urteile entstehen beim Schreiben (POST /api/ki/satz), die Runde wird erst später gespeichert
  merkeSatz(w.db, w.ids.s, AUFGABE, S1, "falsch", undefined, "Das passt noch nicht zur Aufgabe.");
  merkeSatz(w.db, w.ids.s, AUFGABE, S2, "richtig", undefined, undefined);
  await runde(w);
  const original = ergebnis(w.db);
  const standOriginal = standA(w.db, w.ids.s);
  assert.deepEqual([original.correct, original.total, original.score], [3, 3, 83]);
  assert.deepEqual([standOriginal.solved, standOriginal.mastered, standOriginal.best_score], [3, 1, 83]);

  // Zuordnung: beide Sätze kennen jetzt Runde, Aufgabe, Schritt, Prüfung und Eingabe
  const zuordnung = all<{ text: string; result_id: number; task_no: number; step_no: number; check_no: number; input_no: number }>(w.db, "SELECT text, result_id, task_no, step_no, check_no, input_no FROM ki_saetze ORDER BY check_no");
  assert.deepEqual(zuordnung.map((z) => [z.text, z.result_id, z.task_no, z.step_no, z.check_no, z.input_no]), [[S1, original.id, 0, 0, 0, 0], [S2, original.id, 0, 0, 1, 0]]);
  const id = await saetze(w);

  // richtig → falsch: der zweite Versuch war doch falsch = nicht gelöst; Übung nicht mehr gemeistert
  const a = await entscheide(w, id[S2], "falsch");
  assert.deepEqual(a.lernstand, { angepasst: true, vorher: "second", nachher: "failed" });
  const nachA = ergebnis(w.db);
  assert.deepEqual([nachA.correct, nachA.total, nachA.score, ausgang(nachA)], [2, 3, 67, "failed"]);
  assert.deepEqual(JSON.parse(nachA.log_json)[0].steps[0].checks[1].status, ["error"]);
  assert.equal(JSON.parse(nachA.log_json)[0].outcome, "failed");
  assert.deepEqual(JSON.parse(nachA.log_json)[0].steps[0].checks[1].inputs[0].ruling.v, "falsch");
  assert.deepEqual(standA(w.db, w.ids.s), { solved: 2, mastered: 0, best_score: 67, mastered_at: standOriginal.mastered_at });

  // Rückgängig (auch auf das Urteil der KI zurück): alles wieder wie am Anfang, bis auf das Byte
  const b = await zurueck(w, id[S2], { v: "richtig", vKi: null, stand: null, lehrkraftText: null });
  assert.equal(b.lernstand?.angepasst, true);
  assert.deepEqual(ergebnis(w.db), original);
  assert.deepEqual(standA(w.db, w.ids.s), standOriginal);
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM ki_ergebnis_vorher")!.n, 0, "nichts mehr gemerkt");

  // falsch → richtig: der erste Versuch war doch richtig = alles im ersten Versuch; Punkte steigen
  const c = await entscheide(w, id[S1], "richtig");
  assert.deepEqual(c.lernstand, { angepasst: true, vorher: "second", nachher: "first" });
  const nachC = ergebnis(w.db);
  assert.deepEqual([nachC.correct, nachC.score, ausgang(nachC)], [3, 100, "first"]);
  assert.deepEqual(standA(w.db, w.ids.s), { solved: 3, mastered: 1, best_score: 100, mastered_at: standOriginal.mastered_at });

  // wieder falsch (= Urteil der KI): Original exakt zurück, auch ohne „zurück“
  const d = await entscheide(w, id[S1], "falsch");
  assert.equal(d.lernstand?.angepasst, true);
  assert.deepEqual(ergebnis(w.db), original);
  assert.deepEqual(standA(w.db, w.ids.s), standOriginal);

  // zwei Korrekturen nacheinander rechnen jeweils vom Original aus, nicht übereinander
  await entscheide(w, id[S2], "falsch");
  await entscheide(w, id[S1], "richtig");
  const beide = ergebnis(w.db);
  assert.equal(ausgang(beide), "failed", "erster Versuch richtig, zweiter falsch: der letzte Versuch zählt, er bleibt ungelöst");
  await zurueck(w, id[S2], { v: "richtig", vKi: null, stand: null, lehrkraftText: null });
  await zurueck(w, id[S1], { v: "falsch", vKi: null, stand: null, lehrkraftText: null });
  assert.deepEqual(ergebnis(w.db), original);
  assert.deepEqual(standA(w.db, w.ids.s), standOriginal);
});

test("Korrektur nach einer Runde mit Weiterüben: der Stand der Übung bleibt, was das Kind inzwischen erreicht hat", async () => {
  const w = world();
  merkeSatz(w.db, w.ids.s, AUFGABE, S1, "falsch", undefined, "Das passt noch nicht zur Aufgabe.");
  merkeSatz(w.db, w.ids.s, AUFGABE, S2, "richtig", undefined, undefined);
  await runde(w);
  const id = await saetze(w);
  await entscheide(w, id[S2], "falsch");
  assert.equal(standA(w.db, w.ids.s).mastered, 0);
  // das Kind übt weiter und meistert Stufe 1 in einer neuen Runde
  await w.json("s", "POST", "/api/results", { blockId: "a", level: 1, items: [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 1, outcome: "first" }] });
  const dazwischen = standA(w.db, w.ids.s);
  assert.equal(dazwischen.mastered, 1);
  // Rückgängig: Zähler der ersten Runde zurück, die neue Meisterung bleibt
  await zurueck(w, id[S2], { v: "richtig", vKi: null, stand: null, lehrkraftText: null });
  const nach = standA(w.db, w.ids.s);
  assert.equal(nach.mastered, 1);
  assert.equal(nach.solved, dazwischen.solved + 1);
});

test("Alte Zeile ohne Zuordnung: Korrektur wirkt nur auf ki_saetze, kein Fehler", async () => {
  const w = world();
  merkeSatz(w.db, w.ids.s, AUFGABE, S3, "falsch", undefined, "Das passt noch nicht zur Aufgabe.");
  await w.json("s", "POST", "/api/results", { blockId: "a", level: 1, items: [{ level: 1, outcome: "failed" }, { level: 1, outcome: "first" }, { level: 1, outcome: "first" }] });
  const vorher = ergebnis(w.db);
  const stand = standA(w.db, w.ids.s);
  const id = (await saetze(w))[S3];
  const r = await entscheide(w, id, "richtig");
  assert.equal(r.eintrag.v, "richtig");
  assert.equal(r.eintrag.stand, "korrigiert");
  assert.equal(r.lernstand?.angepasst, false);
  // frischer Satz ohne Zuordnung: die Runde ist wohl noch nicht beendet (die Korrektur kommt beim Speichern nach)
  assert.match(r.lernstand?.grund ?? "", /noch nicht gespeichert/);
  const z = await zurueck(w, id, { v: "falsch", vKi: null, stand: null, lehrkraftText: null });
  assert.equal(z.eintrag.v, "falsch");
  assert.equal(z.lernstand?.angepasst, false);
  assert.deepEqual(ergebnis(w.db), vorher);
  assert.deepEqual(standA(w.db, w.ids.s), stand);
});

test("„Unklar“ war kein Versuch: Korrektur ohne Lernstand, mit Begründung dafür", async () => {
  const w = world();
  merkeSatz(w.db, w.ids.s, AUFGABE, S3, "unklar", undefined, undefined);
  const id = (await saetze(w))[S3];
  const r = await entscheide(w, id, "richtig");
  assert.equal(r.lernstand?.angepasst, false);
  assert.match(r.lernstand?.grund ?? "", /nicht als Versuch/);
});

test("Satz schon korrigiert, bevor die Runde gespeichert wird: die Korrektur gilt gleich beim Speichern", async () => {
  const w = world();
  merkeSatz(w.db, w.ids.s, AUFGABE, S1, "falsch", undefined, "Das passt noch nicht zur Aufgabe.");
  merkeSatz(w.db, w.ids.s, AUFGABE, S2, "richtig", undefined, undefined);
  const id = await saetze(w);
  await entscheide(w, id[S2], "falsch");
  await runde(w);
  const r = ergebnis(w.db);
  assert.deepEqual([r.correct, ausgang(r)], [2, "failed"]);
  assert.equal(standA(w.db, w.ids.s).mastered, 0);
});

test("Satz ohne Protokoll, ohne KI-Urteil oder aus der Auswahl wird nicht zugeordnet", async () => {
  const w = world();
  merkeSatz(w.db, w.ids.s, AUFGABE, S1, "falsch", undefined, undefined);
  const log = [
    { task: taskOf(0), outcome: "first", steps: [stepLog([check([{ kind: "kisatz", text: S1, ruling: { v: "richtig", src: "auswahl" } }], ["ok"])])] },
    einfach(1), einfach(2),
  ];
  await w.json("s", "POST", "/api/results", { blockId: "a", level: 1, items: [{ level: 1, outcome: "first" }, { level: 1, outcome: "first" }, { level: 1, outcome: "first" }], log });
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM ki_saetze WHERE result_id IS NOT NULL")!.n, 0);
});

test("Mitteilung an das Kind steht fertig im Eintrag (nur nach einer Entscheidung, nicht mehr nach Zurück)", async () => {
  const w = world();
  merkeSatz(w.db, w.ids.s, AUFGABE, S1, "falsch", undefined, "Das passt noch nicht zur Aufgabe.");
  const id = (await saetze(w))[S1];
  const eintrag = async () => (await w.json<KiSaetzeListe>("t", "GET", "/api/ki/saetze")).eintraege[0];
  assert.equal((await eintrag()).mitteilung, undefined);
  await entscheide(w, id, "richtig");
  assert.match((await eintrag()).mitteilung ?? "", /wurde nachgeprüft: richtig\./);
  await zurueck(w, id, { v: "falsch", vKi: null, stand: null, lehrkraftText: null });
  assert.equal((await eintrag()).mitteilung, undefined);
});
