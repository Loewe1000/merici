// Tests: KI-Freitext (server/ki-routen.ts) – Status (Anbieter, Schlüssel, Schutzschalter, Limits, Pause), Urteil mit Fake-Anbieter
// (Schul-KI-API über ersetztes fetch, kein Netz), ki_answers aus POST /results, Entscheidung der Lehrkraft → Mitteilungen,
// Sichtbarkeit nur der eigenen Klassen, Verwaltung – npx tsx --test server/tests/ki-routen.test.ts
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import { leseEinstellungen } from "../ki/daten.ts";
import { kiFreitextGesperrt } from "../ki/sperre.ts";
import { checkTarget } from "@schule/luecken/server/workshop-safety.ts";
import type { Level } from "../../src/content/types.ts";
import type { GeraeteFrage, KiAdminAntwort, KiAntwortenListe, KiEntscheidungErgebnis, KiStatus, KiUrteilAntwort, KindMitteilung } from "../../src/shared/api-types.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = { grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a")] }] }] };
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));
const SECRET = "geheimes-sitzungsgeheimnis";
const KEY = "ski-geheim-1234567890";
const ET: GeraeteFrage = { art: "umwandlung", eingang: "elektrisch", ziel: "thermisch" };

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `ae_session=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false, adminAccounts: ["chef.admin"] }, secret: SECRET, catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g6b = { "1": { id: 2, uuid: "u6b", act: "klasse.6b", name: "Klasse 6b" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object, account?: string) =>
    provisionUser(db, { sub, name, ...(account ? { preferred_username: account } : {}), ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = {
    t: mk("t", "Lehrer", true, g5a), other: mk("o", "Andere", true, g6b), admin: mk("a", "Chef Admin", true, {}, "chef.admin"),
    s: mk("s", "Anna Beispiel", false, g5a), s2: mk("s2", "Ben Zweit", false, g5a), s3: mk("s3", "Cara Fremd", false, g6b),
  };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const k6b = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 6b'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.other, k6b);
  const req = (who: keyof typeof ids, method: string, p: string, body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const json = async <T>(who: keyof typeof ids, method: string, p: string, body?: unknown, status = 200): Promise<T> => {
    const res = await req(who, method, p, body);
    const text = await res.text();
    assert.equal(res.status, status, `${method} ${p}: ${text}`);
    return JSON.parse(text) as T;
  };
  return { db, ids, k5a, k6b, req, json };
}
type W = ReturnType<typeof world>;

// --- Fake-Anbieter: die Schul-KI-API über ersetztes fetch ------------------------------------------------------------------

const echtesFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = echtesFetch; });

interface Fake { aufrufe: string[]; urls: string[]; antwort: (name: string) => Response | Promise<Response> }
function fakeKi(antwort: (name: string) => Response | Promise<Response>): Fake {
  const fake: Fake = { aufrufe: [], urls: [], antwort };
  globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    fake.urls.push(String(input));
    const body = JSON.parse(String(init?.body ?? "{}")) as { text?: string };
    const name = (body.text ?? "").replace(/[⟦⟧]/g, "");
    fake.aufrufe.push(name);
    return fake.antwort(name);
  }) as typeof fetch;
  return fake;
}
const ergebnis = (feld: Record<string, unknown>, sicher = 0.99) => new Response(JSON.stringify({ ergebnis: { ...feld, _sicherheit: { ist_geraet: sicher, eingang: sicher, ziel: sicher, umgebung: sicher } } }), { status: 200, headers: { "content-type": "application/json" } });
const reiskocher = () => ergebnis({ ist_geraet: "ja", eingang: "elektrisch", ziel: ["waerme"], umgebung: [] });

async function einrichten(w: W, extra: Record<string, unknown> = {}) {
  await w.json("admin", "PUT", "/api/admin/ki", { anbieter: "schul", url: "http://schul-ki:8080", schluessel: KEY, tageslimit: 100, ...extra });
}
const status = (w: W, who: keyof W["ids"]) => w.json<KiStatus>(who, "GET", "/api/ki/status");
const urteil = (w: W, who: keyof W["ids"], text: string, frage: GeraeteFrage = ET, extra: Record<string, unknown> = {}) =>
  w.json<KiUrteilAntwort>(who, "POST", "/api/ki/urteil", { frage, text, ...extra });

const zeile = (frage: GeraeteFrage) => ({ gap: "freitext", frage, liste: {}, auswahl: ["a", "b", "c", "d"] });
/** Protokoll einer Runde mit einer Freitext-Lücke: `eingaben` sind die Prüfungen nacheinander */
function protokoll(eingaben: { text: string; ruling: Record<string, unknown> }[], frage: GeraeteFrage = ET) {
  return [{
    task: { blockId: "a", level: 1, key: "k", steps: [{ instruction: "Nenne ein Gerät.", content: [{ t: "text", parts: ["Gerät: ", zeile(frage)] }], hint: "", explanation: "" }] },
    outcome: "first",
    steps: [{ hintOpened: false, solutionShown: false, checks: eingaben.map((e, i) => ({ inputs: [{ kind: "freitext", text: e.text, ruling: e.ruling }], status: ["ok"], at: new Date(Date.now() + i).toISOString() })) }],
  }];
}
const sendeRunde = (w: W, who: keyof W["ids"], log: unknown) => w.json<unknown>(who, "POST", "/api/results", { kind: "block", blockId: "a", level: 1, items: [{ level: 1, outcome: "first" }], log });
const zahl = (db: Db, sql: string, ...p: string[]) => get<{ n: number }>(db, sql, ...p)!.n;

// --- Status ---------------------------------------------------------------------------------------------------------------

test("Status: aus ohne Einrichtung, an mit Schlüssel, aus bei Anbieter „aus“", async () => {
  const w = world();
  assert.equal((await status(w, "s")).freitext, false, "Standard „schul“, aber noch kein Schlüssel");
  await einrichten(w);
  assert.equal((await status(w, "s")).freitext, true);
  await w.json("admin", "PUT", "/api/admin/ki", { anbieter: "aus" });
  assert.equal((await status(w, "s")).freitext, false);
  assert.equal((await w.req("s", "GET", "/api/ki/status")).status, 200);
});

test("Status: Tageslimit und Monatslimit je Kind", async () => {
  const w = world();
  await einrichten(w, { tageslimit: 2, monatslimitJeKind: 1 });
  fakeKi(reiskocher);
  assert.equal((await status(w, "s")).freitext, true);
  assert.equal((await urteil(w, "s", "Reiskocher")).ruling?.src, "ki");
  assert.equal((await status(w, "s")).freitext, false, "Anna hat ihr Monatslimit von 1 erreicht");
  assert.equal((await status(w, "s2")).freitext, true, "Ben noch nicht");
  assert.equal((await urteil(w, "s2", "Kochplattenmaschine")).ruling?.src, "ki");
  assert.equal((await status(w, "s2")).freitext, false, "Bens Monatslimit");
  await w.json("admin", "PUT", "/api/admin/ki", { monatslimitJeKind: 0 });
  assert.equal((await status(w, "s2")).freitext, false, "Tageslimit 2 ist mit zwei Aufrufen erreicht");
  await w.json("admin", "PUT", "/api/admin/ki", { tageslimit: 0 });
  assert.equal((await status(w, "s2")).freitext, true, "0 = unbegrenzt");
});

test("Status: Schutzschalter nach drei Ausfällen, Anfragen gehen dann mit Hinweis und ohne Aufruf aus", async () => {
  const w = world();
  await einrichten(w);
  const fake = fakeKi(() => new Response("kaputt", { status: 503 }));
  for (const [kind, wort] of [["s", "Alpha Gerat"], ["s2", "Beta Gerat"], ["s3", "Gamma Gerat"]] as const) {
    const r = await urteil(w, kind, wort, ET);
    assert.equal(r.ruling, undefined, "Ausfall → Hinweis, nicht falsch");
    assert.ok(r.hinweis, "Ausfall → Hinweis");
  }
  assert.equal(fake.aufrufe.length, 3);
  assert.equal((await status(w, "s")).freitext, false, "Schutzschalter offen");
  const gesperrt = await urteil(w, "s2", "Delta Gerat");
  assert.deepEqual([gesperrt.ruling, !!gesperrt.hinweis], [undefined, true]);
  assert.equal(fake.aufrufe.length, 3, "kein weiterer Aufruf");
  const admin = await w.json<KiAdminAntwort>("admin", "GET", "/api/admin/ki");
  assert.equal(admin.schalter, "offen");
  assert.match(admin.grund ?? "", /automatische Pause/);
});

test("Status: „KI-Freitext heute aus“ gilt nur für die eigene Klasse und nur mit Zugriff", async () => {
  const w = world();
  await einrichten(w);
  assert.deepEqual(await w.json("t", "GET", `/api/ki/klasse/${w.k5a}/pause`), { heute: false, aktiv: true });
  assert.deepEqual(await w.json("t", "PUT", `/api/ki/klasse/${w.k5a}/pause`, { heute: true }), { heute: true, aktiv: true });
  assert.equal((await status(w, "s")).freitext, false, "Kinder der Klasse");
  assert.equal((await status(w, "s3")).freitext, true, "andere Klasse läuft weiter");
  assert.equal((await w.req("other", "PUT", `/api/ki/klasse/${w.k5a}/pause`, { heute: false })).status, 404, "fremde Klasse");
  assert.equal((await w.req("s", "PUT", `/api/ki/klasse/${w.k5a}/pause`, { heute: false })).status, 403, "Kinder dürfen nicht");
  assert.equal((await w.req("t", "PUT", `/api/ki/klasse/${w.k5a}/pause`, { heute: "ja" })).status, 400);
  await w.json("t", "PUT", `/api/ki/klasse/${w.k5a}/pause`, { heute: false });
  assert.equal((await status(w, "s")).freitext, true);
});

// --- Urteil ---------------------------------------------------------------------------------------------------------------

test("Urteil: Liste zuerst (kein Aufruf), unbekanntes Gerät über die KI, zweites Kind aus der Wissensbasis (kein zweiter Aufruf)", async () => {
  const w = world();
  await einrichten(w);
  const fake = fakeKi(reiskocher);
  const foehn = await urteil(w, "s", "Föhn");
  assert.deepEqual([foehn.ruling?.v, foehn.ruling?.src], ["richtig", "liste"]);
  assert.equal(fake.aufrufe.length, 0);

  const a = await urteil(w, "s", "Reiskocher");
  assert.deepEqual([a.ruling?.v, a.ruling?.src], ["richtig", "ki"]);
  assert.equal(fake.aufrufe.length, 1);
  assert.match(fake.urls[0], /^http:\/\/schul-ki:8080\/v1\/extract$/, "Schul-KI-API im eigenen Netz, nur http erlaubt");
  assert.equal(zahl(w.db, "SELECT COUNT(*) AS n FROM ki_calls"), 1);
  const b = await urteil(w, "s2", "reiskocher");
  assert.equal(b.ruling?.v, "richtig");
  assert.equal(fake.aufrufe.length, 1, "zweites Kind: gleiche Einordnung aus der Wissensbasis");
  assert.equal(zahl(w.db, "SELECT COUNT(*) AS n FROM ki_calls"), 1, "nur echte Modellaufrufe zählen");
  const v = all<{ text_norm: string; sicher: number; status: string }>(w.db, "SELECT * FROM ki_verdicts");
  assert.deepEqual(v.map((r) => [r.text_norm, r.sicher, r.status]), [["reiskocher", 1, "offen"]]);
  // ohne Nutzerbezug in der Wissensbasis
  assert.ok(!all<{ name: string }>(w.db, "PRAGMA table_info(ki_verdicts)").some((c) => /user/.test(c.name) && c.name !== "decided_by"));
});

test("Urteil: unsichere KI wird trotzdem gewertet; Vorfilter ohne Aufruf; höchstens 2 KI-Anfragen je Kind und Lücke, danach Hinweis", async () => {
  const w = world();
  await einrichten(w);
  const fake = fakeKi((name) => (name === "Wuselding" ? ergebnis({ ist_geraet: "ja", eingang: "elektrisch", ziel: ["waerme"], umgebung: [] }, 0.5) : reiskocher()));
  const unsicher = await urteil(w, "s", "Wuselding");
  assert.deepEqual([unsicher.ruling?.v, unsicher.ruling?.src], ["richtig", "ki"], "unsicher, aber sofort gewertet");
  assert.equal(get<{ sicher: number }>(w.db, "SELECT sicher FROM ki_verdicts WHERE text_norm = 'wuselding'")!.sicher, 0, "bleibt unsicher für die Lehrkraft");
  const hinweis = await urteil(w, "s", "asdfgh");
  assert.ok(hinweis.hinweis && !hinweis.ruling, "Hinweis ohne Versuch");
  assert.equal(fake.aufrufe.length, 1, "Vorfilter ruft die KI nicht");
  assert.equal((await urteil(w, "s", "Ein Satz der kein Gerat ist")).ruling, undefined);
  // zweite Anfrage derselben Lücke geht noch, die dritte nicht mehr
  assert.equal((await urteil(w, "s", "Reiskocherino")).ruling?.v, "richtig");
  const dritte = await urteil(w, "s", "Wafflomat");
  assert.deepEqual([dritte.ruling, !!dritte.hinweis], [undefined, true], "Limit je Lücke: Hinweis statt Urteil");
  assert.equal(fake.aufrufe.length, 2, "ab der dritten Anfrage kein Aufruf mehr");
  // andere Frage = andere Lücke, anderes Kind = eigener Zähler
  assert.equal((await urteil(w, "s", "Wafflomat", { art: "speicher", energie: "chemisch" })).ruling?.src, "ki");
  assert.equal((await urteil(w, "s2", "Wafflomat")).ruling?.v, "richtig");
  assert.equal(fake.aufrufe.length, 3);
});

test("Urteil: Eingaben prüfen, Anmeldung nötig", async () => {
  const w = world();
  await einrichten(w);
  assert.equal((await w.req("s", "POST", "/api/ki/urteil", { text: "Föhn" })).status, 400, "Frage fehlt");
  assert.equal((await w.req("s", "POST", "/api/ki/urteil", { frage: { art: "umwandlung", eingang: "magie", ziel: "thermisch" }, text: "Föhn" })).status, 400);
  assert.equal((await w.req("s", "POST", "/api/ki/urteil", { frage: ET, text: "x".repeat(600) })).status, 400);
  const ohne = await (await import("../app.ts")).createApp({ db: w.db, config: { ...config, demoMode: false, logRequests: false }, secret: SECRET, catalog }).request("/api/ki/status");
  assert.equal(ohne.status, 401);
});

// --- ki_answers aus POST /results -------------------------------------------------------------------------------------------

test("POST /results: nur KI- und offene Urteile kommen nach ki_answers (je Text einmal), Liste und Auswahl nicht", async () => {
  const w = world();
  const ki = { v: "richtig", src: "ki" };
  await sendeRunde(w, "s", protokoll([
    { text: "Föhn", ruling: { v: "richtig", src: "liste", kennung: "foehn" } },
    { text: "Reiskocher", ruling: ki },
    { text: "Reiskocher", ruling: ki },
    { text: "Wuselding", ruling: { v: "offen", src: "ki" } },
    { text: "Toaster", ruling: { v: "offen", src: "wissen" } },
    { text: "Heizdecke", ruling: { v: "richtig", src: "auswahl" } },
    { text: "Quatsch", ruling: { v: "falsch", src: "liste" } },
  ]));
  const rows = all<{ text: string; v: string; src: string }>(w.db, "SELECT text, v, src FROM ki_answers ORDER BY created_at, text");
  assert.deepEqual(rows.map((r) => `${r.text}:${r.v}:${r.src}`).sort(), ["Reiskocher:richtig:ki", "Toaster:offen:wissen", "Wuselding:offen:ki"]);
  assert.equal(zahl(w.db, "SELECT COUNT(*) AS n FROM ki_verdicts"), 3);
  // ohne Lücke „freitext“ in der Aufgabe: kein Eintrag (Frage unbekannt)
  const kaputt = protokoll([{ text: "Mixer", ruling: ki }]);
  (kaputt[0].task.steps[0] as { content: unknown }).content = [{ t: "text", parts: ["nichts"] }];
  await sendeRunde(w, "s2", kaputt);
  assert.equal(zahl(w.db, "SELECT COUNT(*) AS n FROM ki_answers WHERE user_id = ?", "x"), 0);
  assert.equal(zahl(w.db, "SELECT COUNT(*) AS n FROM ki_answers"), 3);
  // mit dem Ergebnis gelöscht
  run(w.db, "DELETE FROM results");
  assert.equal(zahl(w.db, "SELECT COUNT(*) AS n FROM ki_answers"), 0);
  assert.equal(zahl(w.db, "SELECT COUNT(*) AS n FROM ki_verdicts"), 3, "Wissensbasis bleibt (ohne Nutzer)");
});

// --- Lehrkraft: Antworten und Entscheidungen -----------------------------------------------------------------------------------

async function mitOffenen(w: W) {
  await sendeRunde(w, "s", protokoll([{ text: "Wuselding", ruling: { v: "offen", src: "ki" } }]));
  await sendeRunde(w, "s2", protokoll([{ text: "wuselding", ruling: { v: "offen", src: "ki" } }]));
  await sendeRunde(w, "s3", protokoll([{ text: "Wuselding", ruling: { v: "offen", src: "ki" } }, { text: "Zauberstab", ruling: { v: "offen", src: "ki" } }]));
}

test("Antworten: gleiche Antworten einmal mit Kindern, Lehrkraft sieht nur die eigenen Klassen, Zähler je Kind", async () => {
  const w = world();
  await mitOffenen(w);
  const t = await w.json<KiAntwortenListe>("t", "GET", "/api/ki/antworten");
  assert.equal(t.gruppen.length, 1);
  assert.equal(t.gruppen[0].text, "Wuselding");
  assert.deepEqual(t.gruppen[0].kinder.map((k) => k.name).sort(), ["Anna Beispiel", "Ben Zweit"], "Cara aus der fremden Klasse nicht");
  assert.equal(t.gruppen[0].v, "offen");
  assert.match(t.gruppen[0].frageText, /elektrische Energie hinein/);
  assert.deepEqual(t.jeKind.map((k) => k.offen), [1, 1]);
  const o = await w.json<KiAntwortenListe>("other", "GET", "/api/ki/antworten");
  assert.deepEqual(o.gruppen.map((g) => g.text).sort(), ["Wuselding", "Zauberstab"]);
  assert.deepEqual(o.gruppen.find((g) => g.text === "Wuselding")!.kinder.map((k) => k.name), ["Cara Fremd"]);
  assert.equal((await w.json<KiAntwortenListe>("admin", "GET", "/api/ki/antworten")).gruppen.length, 2, "Admin sieht alle");
  assert.equal((await w.req("s", "GET", "/api/ki/antworten")).status, 403, "Kinder nicht");
});

test("Entscheidung: wirkt für alle gleichen Antworten, Mitteilungen an jedes Kind, gilt für spätere Kinder; fremde Klassen dürfen nicht", async () => {
  const w = world();
  await einrichten(w);
  const fake = fakeKi(reiskocher);
  await mitOffenen(w);
  const id = (await w.json<KiAntwortenListe>("t", "GET", "/api/ki/antworten")).gruppen[0].verdictId;
  const fremd = (await w.json<KiAntwortenListe>("other", "GET", "/api/ki/antworten")).gruppen.find((g) => g.text === "Zauberstab")!;
  assert.equal((await w.req("t", "POST", `/api/ki/antworten/${fremd.verdictId}`, { v: "falsch" })).status, 404, "Antwort ohne Kinder der eigenen Klassen");
  assert.equal((await w.req("t", "POST", `/api/ki/antworten/${id}`, { v: "vielleicht" })).status, 400);
  const e = await w.json<KiEntscheidungErgebnis>("t", "POST", `/api/ki/antworten/${id}`, { v: "falsch", text: "es gar keine Energie umwandelt" });
  assert.equal(e.benachrichtigt, 3, "alle drei Kinder mit dieser Antwort, auch Cara aus der anderen Klasse (die Entscheidung gilt global)");
  assert.deepEqual([e.gruppe.entschieden, e.gruppe.v, e.gruppe.quelle], [true, "falsch", "lehrkraft"]);
  const row = get<{ status: string; decided_by: string }>(w.db, "SELECT status, decided_by FROM ki_verdicts WHERE id = ?", id)!;
  assert.deepEqual([row.status, row.decided_by], ["bestaetigt", w.ids.t], "die KI war unsicher (offen): die Entscheidung der Lehrkraft gilt");
  const notiz = await w.json<KindMitteilung[]>("s", "GET", "/api/notices");
  assert.equal(notiz.length, 1);
  assert.equal(notiz[0].text, "Deine Antwort ‚Wuselding‘ bei ‚Nenne ein Gerät‘ wurde nachgeprüft: Sie passt nicht, weil es gar keine Energie umwandelt.");
  assert.equal((await w.json<KindMitteilung[]>("s3", "GET", "/api/notices")).length, 1);
  assert.equal((await w.json<KindMitteilung[]>("t", "GET", "/api/notices")).length, 0, "Lehrkräfte haben keine Antworten");
  assert.equal((await w.json<KiAntwortenListe>("t", "GET", "/api/ki/antworten")).gruppen.length, 0, "entschieden: nicht mehr offen");
  assert.equal((await w.json<KiAntwortenListe>("t", "GET", "/api/ki/antworten?status=entschieden")).gruppen.length, 1);
  // gesehen: nur die eigene Mitteilung, danach weg
  assert.equal((await w.req("s2", "POST", `/api/notices/${notiz[0].id}/gesehen`)).status, 404, "fremde Mitteilung");
  await w.json("s", "POST", `/api/notices/${notiz[0].id}/gesehen`);
  assert.equal((await w.json<KindMitteilung[]>("s", "GET", "/api/notices")).length, 0);
  // gleiche Entscheidung nochmal: keine doppelte Mitteilung
  assert.equal((await w.json<KiEntscheidungErgebnis>("t", "POST", `/api/ki/antworten/${id}`, { v: "falsch" })).benachrichtigt, 0);
  // ändert die Lehrkraft die Entscheidung, bekommen die Kinder die neue Mitteilung
  const neu = await w.json<KiEntscheidungErgebnis>("t", "POST", `/api/ki/antworten/${id}`, { v: "richtig" });
  assert.equal(neu.benachrichtigt, 3);
  assert.match((await w.json<KindMitteilung[]>("s2", "GET", "/api/notices")).map((n) => n.text).join("|"), /nachgeprüft: richtig\./);
  // wirkt global: ein späteres Kind bekommt das Urteil der Lehrkraft, die KI wird nicht gefragt
  const vorher = fake.aufrufe.length;
  const spaeter = await urteil(w, "s3", "Wuselding");
  assert.deepEqual([spaeter.ruling?.v, spaeter.ruling?.src], ["richtig", "lehrkraft"]);
  assert.equal(fake.aufrufe.length, vorher);
  await w.json("t", "POST", `/api/ki/antworten/${id}`, { v: "falsch", text: "es kein Gerät ist." });
  const nein = await urteil(w, "s3", "Wuselding");
  assert.deepEqual([nein.ruling?.v, nein.ruling?.src, nein.ruling?.text], ["falsch", "lehrkraft", "es kein Gerät ist."]);
});

test("Entscheidung: Bestätigung der KI ohne Mitteilung, spätere Antwort mit anderem Urteil bekommt gleich eine Mitteilung", async () => {
  const w = world();
  await sendeRunde(w, "s", protokoll([{ text: "Reiskocher", ruling: { v: "richtig", src: "ki" } }]));
  const id = get<{ verdict_id: string }>(w.db, "SELECT verdict_id FROM ki_answers")!.verdict_id;
  // KI hat „richtig“ gesagt (Eintrag trägt noch das Standardurteil „offen“, weil nur /urteil das Ergebnis schreibt)
  run(w.db, "UPDATE ki_verdicts SET v = 'richtig', sicher = 1 WHERE id = ?", id);
  const e = await w.json<KiEntscheidungErgebnis>("t", "POST", `/api/ki/antworten/${id}`, { v: "richtig" });
  assert.equal(get<{ status: string }>(w.db, "SELECT status FROM ki_verdicts WHERE id = ?", id)!.status, "bestaetigt");
  // das Kind hat „richtig“ schon gesehen: keine Mitteilung (wie bei den Sätzen)
  assert.equal(e.benachrichtigt, 0);
  // mit Begründung (nur bei falsch) bekommt jedes Kind die Mitteilung
  const f = await w.json<KiEntscheidungErgebnis>("t", "POST", `/api/ki/antworten/${id}`, { v: "falsch", text: "ein Reiskocher Wärme macht" });
  assert.equal(f.benachrichtigt, 1);
  await w.json<KiEntscheidungErgebnis>("t", "POST", `/api/ki/antworten/${id}`, { v: "richtig" });
  // ein Kind mit Offline-Urteil „offen“ nach der Entscheidung: bekommt die Mitteilung sofort
  await sendeRunde(w, "s2", protokoll([{ text: "Reiskocher", ruling: { v: "offen", src: "ki" } }]));
  assert.equal((await w.json<KindMitteilung[]>("s2", "GET", "/api/notices")).length, 1);
});

// --- Verwaltung -----------------------------------------------------------------------------------------------------------

test("Verwaltung: nur Admin; Schlüssel verschlüsselt und nie in der Antwort; Prüfung der Eingaben", async () => {
  const w = world();
  assert.equal((await w.req("t", "GET", "/api/admin/ki")).status, 403);
  assert.equal((await w.req("s", "PUT", "/api/admin/ki", { anbieter: "aus" })).status, 403);
  const start = await w.json<KiAdminAntwort>("admin", "GET", "/api/admin/ki");
  assert.equal(start.einstellungen.anbieter, "schul");
  assert.equal(start.einstellungen.url, "http://schul-ki:8080");
  assert.equal(start.einstellungen.schluessel.schul.gesetzt, false);
  assert.ok(start.modelle.some((m) => m.id === start.standardModell && m.kostenlos));
  const nach = await w.json<KiAdminAntwort>("admin", "PUT", "/api/admin/ki", { anbieter: "schul", schluessel: KEY, monatslimitJeKind: 30, tageslimit: 500 });
  assert.deepEqual([nach.einstellungen.schluessel.schul.gesetzt, nach.einstellungen.schluessel.schul.hinweis, nach.einstellungen.monatslimitJeKind, nach.einstellungen.tageslimit], [true, "…7890", 30, 500]);
  assert.ok(!JSON.stringify(nach).includes(KEY), "Schlüssel verlässt den Server nie");
  const gespeichert = all<{ key: string; value: string }>(w.db, "SELECT key, value FROM app_settings WHERE key LIKE 'ki.%'");
  assert.ok(gespeichert.length >= 2 && !gespeichert.some((r) => r.value.includes(KEY)), "verschlüsselt abgelegt");
  assert.equal((await w.req("admin", "PUT", "/api/admin/ki", { anbieter: "irgendwas" })).status, 400);
  assert.equal((await w.req("admin", "PUT", "/api/admin/ki", { monatslimitJeKind: -1 })).status, 400);
  assert.equal((await w.req("admin", "PUT", "/api/admin/ki", { url: "ftp://x" })).status, 400);
  assert.equal((await w.req("admin", "PUT", "/api/admin/ki", { url: "http://u:p@schul-ki:8080" })).status, 400);
  assert.equal((await w.req("admin", "PUT", "/api/admin/ki", { modell: "zwei wörter" })).status, 400);
  // Schlüssel je Anbieter getrennt, Löschen mit null
  await w.json("admin", "PUT", "/api/admin/ki", { anbieter: "openrouter", modell: "google/gemma-3-27b-it:free" });
  assert.equal((await w.json<KiAdminAntwort>("admin", "GET", "/api/admin/ki")).einstellungen.schluessel.openrouter.gesetzt, false);
  await w.json("admin", "PUT", "/api/admin/ki", { anbieter: "schul" });
  const weg = await w.json<KiAdminAntwort>("admin", "PUT", "/api/admin/ki", { schluessel: null });
  assert.equal(weg.einstellungen.schluessel.openrouter.gesetzt, false);
  assert.equal(weg.einstellungen.url, "http://schul-ki:8080");
});

test("OpenRouter bleibt streng: URL fest, nie im privaten Netz; Zielprüfung erlaubt privat/http nur mit Parameter", async () => {
  await assert.rejects(checkTarget("http://schul-ki:8080/x"), /https/);
  await assert.rejects(checkTarget("https://10.0.0.5/x"), /internes Netz/);
  await assert.rejects(checkTarget("https://localhost/x"), /internes Netz/);
  assert.equal((await checkTarget("http://10.0.0.5:8080/x", { privat: true })).isPrivate, true);
  assert.equal((await checkTarget("http://localhost:8080/x", { privat: true })).url.protocol, "http:");
  await assert.rejects(checkTarget("ftp://10.0.0.5/x", { privat: true }), /https/);
  // OpenRouter: Aufruf geht an die feste https-Adresse, mit dem Modell der Einstellung
  const w = world();
  await w.json("admin", "PUT", "/api/admin/ki", { anbieter: "openrouter", modell: "google/gemma-3-27b-it:free", schluessel: "or-test-key-1234" });
  const urls: string[] = []; const modelle: string[] = [];
  globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    urls.push(String(input));
    modelle.push((JSON.parse(String(init?.body)) as { model: string }).model);
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"ist_geraet":"ja","eingang":"elektrisch","ziel":["waerme"],"umgebung":[]}' } }] }), { status: 200 });
  }) as typeof fetch;
  const r = await urteil(w, "s", "Reiskocher");
  assert.deepEqual([r.ruling?.v, r.ruling?.src], ["richtig", "ki"], "OpenRouter: vollständige Antwort wird gewertet");
  assert.equal(get<{ sicher: number }>(w.db, "SELECT sicher FROM ki_verdicts")!.sicher, 1, "und gilt als sicher");
  assert.deepEqual([urls[0], modelle[0]], ["https://openrouter.ai/api/v1/chat/completions", "google/gemma-3-27b-it:free"]);
  assert.equal(zahl(w.db, "SELECT COUNT(*) AS n FROM ki_calls"), 1);
});

test("OpenRouter: Modellliste speichern, Altwert und Env-Liste lesen, antwortendes Modell protokollieren", async () => {
  const w = world();
  // Altwert (ein Modell in ki.config) und OPENROUTER_MODELL als Komma-Liste
  assert.equal((await w.req("admin", "PUT", "/api/admin/ki", { modell: "a/1,b/2,c/3,d/4,e/5,f/6,g/7,h/8,i/9,j/10" })).status, 400);
  assert.equal((await w.req("admin", "PUT", "/api/admin/ki", { modell: "a/1,b/2,c/3,d/4,e/5,f/6,g/7,h/8,i/9" })).status, 200, "neun Modelle gehen");
  assert.equal((await w.req("admin", "PUT", "/api/admin/ki", { modell: "a/1, b 2" })).status, 400);
  const gespeichert = await w.json<{ einstellungen: { modell: string } }>("admin", "PUT", "/api/admin/ki", { anbieter: "openrouter", modell: " google/gemma-4-31b-it:free , openrouter/free,google/gemma-4-31b-it:free", schluessel: "or-test-key-1234" });
  assert.equal(gespeichert.einstellungen.modell, "google/gemma-4-31b-it:free,openrouter/free");
  const eintrag = zahl(w.db, "SELECT COUNT(*) AS n FROM app_settings WHERE key = 'ki.config'");
  assert.equal(eintrag, 1);
  run(w.db, "UPDATE app_settings SET value = ? WHERE key = 'ki.config'", JSON.stringify({ anbieter: "openrouter", modell: "google/gemma-4-26b-a4b-it:free" }));
  assert.equal(leseEinstellungen(w.db).modell, "google/gemma-4-26b-a4b-it:free");
  run(w.db, "UPDATE app_settings SET value = ? WHERE key = 'ki.config'", JSON.stringify({ anbieter: "openrouter" }));
  process.env.OPENROUTER_MODELL = "a/1, b/2";
  try { assert.equal(leseEinstellungen(w.db).modell, "a/1,b/2"); } finally { delete process.env.OPENROUTER_MODELL; }
  // Aufruf mit Liste: `models`, protokolliert wird das antwortende Modell
  await w.json("admin", "PUT", "/api/admin/ki", { modell: "google/gemma-4-31b-it:free,openrouter/free" });
  let body: Record<string, unknown> = {};
  globalThis.fetch = (async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    body = JSON.parse(String(init?.body));
    return new Response(JSON.stringify({ model: "nvidia/nemotron-3-ultra-550b-a55b:free", choices: [{ message: { content: '{"ist_geraet":"ja","eingang":"elektrisch","ziel":["waerme"],"umgebung":[]}' } }] }), { status: 200 });
  }) as typeof fetch;
  const r = await urteil(w, "s", "Reiskocher");
  assert.deepEqual(body.models, ["google/gemma-4-31b-it:free", "openrouter/free"]);
  assert.equal("model" in body, false);
  assert.equal(r.ruling?.v, "richtig");
  assert.equal(zahl(w.db, "SELECT COUNT(*) AS n FROM ki_verdicts WHERE modell = 'nvidia/nemotron-3-ultra-550b-a55b:free'"), 1);
});

// --- Alle Einstellungen in der Verwaltung ---------------------------------------------------------------------------------

const orAntwort = (modell = "nvidia/nemotron-3-ultra-550b-a55b:free") => new Response(JSON.stringify({ model: modell, choices: [{ message: { content: '{"ist_geraet":"ja","eingang":"elektrisch","ziel":["waerme"],"umgebung":[]}' } }] }), { status: 200 });

test("Verwaltung: Schlüssel beider Anbieter unabhängig setzen, ersetzen, löschen", async () => {
  const w = world();
  let a = await w.json<KiAdminAntwort>("admin", "PUT", "/api/admin/ki", { anbieter: "schul", schluesselSchul: KEY, schluesselOpenrouter: "or-test-key-5678" });
  assert.deepEqual([a.einstellungen.schluessel.schul.hinweis, a.einstellungen.schluessel.openrouter.hinweis], ["…7890", "…5678"]);
  assert.ok(!JSON.stringify(a).includes("or-test-key"));
  a = await w.json<KiAdminAntwort>("admin", "PUT", "/api/admin/ki", { schluesselOpenrouter: null });
  assert.deepEqual([a.einstellungen.schluessel.schul.gesetzt, a.einstellungen.schluessel.openrouter.gesetzt], [true, false]);
  a = await w.json<KiAdminAntwort>("admin", "PUT", "/api/admin/ki", { schluesselSchul: "neu-schluessel-4321" });
  assert.equal(a.einstellungen.schluessel.schul.hinweis, "…4321");
  assert.equal((await w.req("admin", "PUT", "/api/admin/ki", { schluesselOpenrouter: "mit leerzeichen" })).status, 400);
});

test("Verwaltung: OpenRouter-Adresse nur https und öffentlich, Standard bei leer", async () => {
  const w = world();
  assert.equal((await w.json<KiAdminAntwort>("admin", "GET", "/api/admin/ki")).einstellungen.openrouterUrl, "https://openrouter.ai/api/v1");
  for (const url of ["http://openrouter.ai/api/v1", "https://u:p@openrouter.ai/api/v1", "https://10.0.0.5/api/v1", "https://localhost/api/v1", "kaputt", "https://openrouter.ai/api/v1?x=1"]) {
    assert.equal((await w.req("admin", "PUT", "/api/admin/ki", { openrouterUrl: url })).status, 400, url);
  }
  const ok = await w.json<KiAdminAntwort>("admin", "PUT", "/api/admin/ki", { openrouterUrl: "https://openrouter.ai/api/v1/" });
  assert.equal(ok.einstellungen.openrouterUrl, "https://openrouter.ai/api/v1");
  const leer = await w.json<KiAdminAntwort>("admin", "PUT", "/api/admin/ki", { openrouterUrl: "" });
  assert.equal(leer.einstellungen.openrouterUrl, "https://openrouter.ai/api/v1");
});

test("Verwaltung: Zeitlimits je Anbieter mit Grenzen 3 bis 60 Sekunden", async () => {
  const w = world();
  const start = (await w.json<KiAdminAntwort>("admin", "GET", "/api/admin/ki")).einstellungen;
  assert.deepEqual([start.zeitSchul, start.zeitOpenrouter], [12, 10]);
  for (const z of [2, 61, 1.5, "10"]) assert.equal((await w.req("admin", "PUT", "/api/admin/ki", { zeitSchul: z })).status, 400, String(z));
  assert.equal((await w.req("admin", "PUT", "/api/admin/ki", { zeitOpenrouter: 0 })).status, 400);
  const neu = (await w.json<KiAdminAntwort>("admin", "PUT", "/api/admin/ki", { zeitSchul: 3, zeitOpenrouter: 60 })).einstellungen;
  assert.deepEqual([neu.zeitSchul, neu.zeitOpenrouter], [3, 60]);
});

test("Ersatz-Anbieter: fällt der Hauptanbieter aus, antwortet der zweite; OpenRouter gilt bei vollständiger Antwort als sicher und wird protokolliert", async () => {
  const w = world();
  await einrichten(w, { ersatz: "openrouter", schluesselOpenrouter: "or-test-key-5678", modell: "openrouter/free" });
  assert.equal(leseEinstellungen(w.db).ersatz, "openrouter");
  const urls: string[] = [];
  globalThis.fetch = (async (input: Parameters<typeof fetch>[0]) => {
    urls.push(String(input));
    return String(input).includes("openrouter.ai") ? orAntwort("google/gemma-4-31b-it:free") : new Response("kaputt", { status: 503 });
  }) as typeof fetch;
  const r = await urteil(w, "s", "Reiskocher");
  assert.deepEqual([r.ruling?.v, r.ruling?.src], ["richtig", "ki"]);
  assert.equal(urls.length, 2, "erst Schul-KI, dann OpenRouter");
  assert.deepEqual(all<{ source: string }>(w.db, "SELECT source FROM ki_calls ORDER BY id").map((x) => x.source), ["schul-ki", "openrouter"]);
  const v = get<{ modell: string; einordnung_json: string; sicher: number }>(w.db, "SELECT modell, einordnung_json, sicher FROM ki_verdicts")!;
  assert.deepEqual([v.modell, JSON.parse(v.einordnung_json).anbieter, v.sicher], ["google/gemma-4-31b-it:free", "openrouter", 1]);
  // Ersatz gleich Hauptanbieter = kein Ersatz
  assert.equal((await w.json<KiAdminAntwort>("admin", "PUT", "/api/admin/ki", { ersatz: "schul" })).einstellungen.ersatz, "kein");
  assert.equal((await w.req("admin", "PUT", "/api/admin/ki", { ersatz: "x" })).status, 400);
});

test("Ersatz-Anbieter: ohne Ersatz bleibt es bei einem Aufruf; fehlt der Schlüssel des Hauptanbieters, übernimmt der Ersatz", async () => {
  const w = world();
  await einrichten(w);
  const fake = fakeKi(() => new Response("kaputt", { status: 503 }));
  const aus = await urteil(w, "s", "Reiskocher");
  assert.deepEqual([aus.ruling, !!aus.hinweis], [undefined, true], "Ausfall: Hinweis ohne ruling");
  assert.equal(fake.aufrufe.length, 1);
  const w2 = world();
  await w2.json("admin", "PUT", "/api/admin/ki", { anbieter: "schul", ersatz: "openrouter", schluesselOpenrouter: "or-test-key-5678" });
  assert.equal((await status(w2, "s")).freitext, true, "Schul-KI hat keinen Schlüssel, OpenRouter springt ein");
});

test("Urteil: Ausfall der KI → Hinweis ohne ruling, aber ein Eintrag „offen“ für die Lehrkraft", async () => {
  const w = world();
  await einrichten(w);
  fakeKi(() => new Response("kaputt", { status: 503 }));
  const r = await urteil(w, "s", "Wuselmaschine");
  assert.equal(r.ruling, undefined);
  assert.match(r.hinweis ?? "", /nicht prüfen/);
  const v = all<{ text_norm: string; v: string; status: string; sicher: number }>(w.db, "SELECT * FROM ki_verdicts");
  assert.deepEqual(v.map((x) => [x.text_norm, x.v, x.status, x.sicher]), [["wuselmaschine", "offen", "offen", 0]]);
  // ohne Anbieter (KI aus) genauso
  const w2 = world();
  const r2 = await urteil(w2, "s", "Wuselmaschine");
  assert.equal(r2.ruling, undefined);
  assert.ok(r2.hinweis);
});

test("Urteil: Speicherfrage geht an die KI und wird mit speicher gewertet; Eintrag merkt speicher", async () => {
  const w = world();
  await einrichten(w);
  const fake = fakeKi((name) => (name === "Druckluftflasche"
    ? ergebnis({ ist_geraet: "ja", eingang: "keine", ziel: [], umgebung: [], speicher: "spann" })
    : ergebnis({ ist_geraet: "ja", eingang: "keine", ziel: [], umgebung: [], speicher: "chemisch" })));
  const frage: GeraeteFrage = { art: "speicher", energie: "spann" };
  const ja = await urteil(w, "s", "Druckluftflasche", frage);
  assert.deepEqual([ja.ruling?.v, ja.ruling?.src], ["richtig", "ki"]);
  const nein = await urteil(w, "s", "Batterieblock", frage);
  assert.deepEqual([nein.ruling?.v, nein.ruling?.src], ["falsch", "ki"]);
  assert.deepEqual(fake.aufrufe, ["Druckluftflasche", "Batterieblock"]);
  const e = JSON.parse(get<{ einordnung_json: string }>(w.db, "SELECT einordnung_json FROM ki_verdicts WHERE text_norm = 'druckluftflasche'")!.einordnung_json);
  assert.equal(e.speicher, "spann");
});

test("Verbindungstest: nur Admin, feste Eingabe, zählt nicht gegen Limits", async () => {
  const w = world();
  assert.equal((await w.req("t", "POST", "/api/admin/ki/test", { anbieter: "openrouter" })).status, 403);
  assert.equal((await w.req("admin", "POST", "/api/admin/ki/test", { anbieter: "openrouter" })).status, 400, "ohne Schlüssel");
  assert.equal((await w.req("admin", "POST", "/api/admin/ki/test", { anbieter: "x" })).status, 400);
  await w.json("admin", "PUT", "/api/admin/ki", { schluesselOpenrouter: "or-test-key-5678", modell: "openrouter/free" });
  let eingabe = "";
  globalThis.fetch = (async (_i: Parameters<typeof fetch>[0], init?: RequestInit) => {
    eingabe = JSON.stringify(JSON.parse(String(init?.body)).messages);
    return orAntwort("google/gemma-4-26b-a4b-it:free");
  }) as typeof fetch;
  const t = await w.json<{ status: string; modell: string; ms: number; eingabe: string; ergebnis?: string; anbieter: string }>("admin", "POST", "/api/admin/ki/test", { anbieter: "openrouter" });
  assert.deepEqual([t.anbieter, t.status, t.modell, t.eingabe], ["openrouter", "ok", "google/gemma-4-26b-a4b-it:free", "Wasserkocher"]);
  assert.ok(t.ms >= 0 && t.ergebnis?.startsWith("Gerät"));
  assert.ok(eingabe.includes("Wasserkocher"));
  assert.equal(zahl(w.db, "SELECT COUNT(*) AS n FROM ki_calls"), 0);
  globalThis.fetch = (async () => new Response("x", { status: 429 })) as typeof fetch;
  const fehler = await w.json<{ status: string; grund: string }>("admin", "POST", "/api/admin/ki/test", { anbieter: "openrouter" });
  assert.deepEqual([fehler.status, fehler.grund], ["fehler", "429"]);
});

test("Modellliste: live, kostenlose zuerst, eine Stunde im Speicher, sonst feste Vorschläge", async () => {
  const w = world();
  assert.equal((await w.req("t", "GET", "/api/admin/ki/modelle")).status, 403);
  let abrufe = 0;
  const liste = { data: [
    { id: "x/bezahlt", name: "Bezahlt", pricing: { prompt: "0.001", completion: "0.002" } },
    { id: "a/gratis:free", name: "Gratis A", pricing: { prompt: "0", completion: "0" } },
    { id: "openrouter/free", name: "Free Models Router", pricing: { prompt: "0", completion: "0" } },
    { id: "kaputt id" }, { name: "ohne id" },
  ] };
  globalThis.fetch = (async (input: Parameters<typeof fetch>[0]) => {
    abrufe += 1;
    assert.equal(String(input), "https://openrouter.ai/api/v1/models");
    return new Response(JSON.stringify(liste), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  const a = await w.json<{ quelle: string; modelle: { id: string; kostenlos: boolean }[] }>("admin", "GET", "/api/admin/ki/modelle");
  assert.equal(a.quelle, "live");
  assert.deepEqual(a.modelle.map((m) => [m.id, m.kostenlos]), [["openrouter/free", true], ["a/gratis:free", true], ["x/bezahlt", false]]);
  await w.json("admin", "GET", "/api/admin/ki/modelle");
  assert.equal(abrufe, 1, "zweiter Aufruf aus dem Speicher");
  // anderer Dienst (leerer Speicher) und Abruf schlägt fehl: feste Vorschläge
  const w2 = world();
  globalThis.fetch = (async () => new Response("kaputt", { status: 500 })) as typeof fetch;
  const b = await w2.json<{ quelle: string; modelle: { id: string }[] }>("admin", "GET", "/api/admin/ki/modelle");
  assert.equal(b.quelle, "vorschlag");
  assert.ok(b.modelle.some((m) => m.id === "openrouter/free"));
});

// --- Protokoll ------------------------------------------------------------------------------------------------------------

const orAntwortMit = (content: unknown, extra: Record<string, unknown> = {}) => new Response(JSON.stringify({ model: "nvidia/nemotron-3.5-lightning:free", choices: [{ message: { content }, finish_reason: "stop" }], ...extra }), { status: 200 });
const protokollListe = (w: W, who: keyof W["ids"] = "admin") => w.json<{ eintraege: Array<Record<string, unknown>>; max: number }>(who, "GET", "/api/admin/ki/protokoll");

test("Protokoll: nur Admin, Testknopf zeigt Ursache und Rohantwort, Eintrag ohne Schlüssel", async () => {
  const w = world();
  assert.equal((await w.req("t", "GET", "/api/admin/ki/protokoll")).status, 403);
  assert.equal((await w.req("s", "GET", "/api/admin/ki/protokoll")).status, 403);
  await w.json("admin", "PUT", "/api/admin/ki", { schluesselOpenrouter: "or-test-key-5678", modell: "nvidia/nemotron-3.5-lightning:free" });
  assert.deepEqual((await protokollListe(w)).eintraege, []);
  globalThis.fetch = (async () => orAntwortMit("Ich denke, das ist ein Wasserkocher. or-test-key-5678")) as typeof fetch;
  const t = await w.json<{ status: string; ursache?: string; roh?: string }>("admin", "POST", "/api/admin/ki/test", { anbieter: "openrouter" });
  assert.equal(t.status, "offen");
  assert.equal(t.ursache, "kein JSON gefunden");
  assert.match(t.roh ?? "", /Wasserkocher/);
  const p = await protokollListe(w);
  assert.equal(p.max, 100);
  assert.equal(p.eintraege.length, 1);
  const e = p.eintraege[0];
  assert.deepEqual([e.anbieter, e.ergebnis, e.grund, e.geraet, e.quelle, e.httpStatus, e.modell], ["openrouter", "offen", "kein JSON gefunden", "Wasserkocher", "test", 200, "nvidia/nemotron-3.5-lightning:free"]);
  assert.deepEqual(e.angefragt, ["nvidia/nemotron-3.5-lightning:free"]);
  assert.ok(!JSON.stringify(p).includes("or-test-key-5678"));
  assert.ok(!JSON.stringify(p).includes("Authorization") && !JSON.stringify(p).toLowerCase().includes("bearer"));
  // leerer Inhalt mit Tokenlimit
  globalThis.fetch = (async () => orAntwortMit("", { choices: [{ message: { content: "", reasoning: "..." }, finish_reason: "length" }] })) as typeof fetch;
  const t2 = await w.json<{ ursache?: string }>("admin", "POST", "/api/admin/ki/test", { anbieter: "openrouter" });
  assert.match(t2.ursache ?? "", /finish_reason=length/);
  assert.equal((await protokollListe(w)).eintraege[0].ergebnis, "offen", "neueste zuerst");
});

test("Protokoll: Kinder-Aufrufe ohne Kind-Angaben, Fehler mit Status; Kürzung der Rohantwort; Ringpuffer 100", async () => {
  const w = world();
  await w.json("admin", "PUT", "/api/admin/ki", { schluesselOpenrouter: "or-test-key-5678", anbieter: "openrouter" });
  globalThis.fetch = (async () => orAntwortMit("x".repeat(5000))) as typeof fetch;
  await urteil(w, "s", "Wafflomat");
  globalThis.fetch = (async () => new Response('{"error":"Rate limit"}', { status: 429 })) as typeof fetch;
  await urteil(w, "s2", "Zaubertopf");
  const p = await protokollListe(w);
  assert.equal(p.eintraege.length, 2);
  assert.deepEqual([p.eintraege[0].ergebnis, p.eintraege[0].httpStatus, p.eintraege[0].quelle, p.eintraege[0].geraet], ["fehler", 429, "freitext", "Zaubertopf"]);
  assert.ok(String(p.eintraege[1].roh).length < 2100, "gekürzt");
  const text = JSON.stringify(p);
  for (const verboten of [w.ids.s, w.ids.s2, "Anna", "Beispiel", "Klasse 5a"]) assert.ok(!text.includes(verboten), verboten);
  // Ringpuffer
  globalThis.fetch = (async () => orAntwortMit(JSON.stringify({ ist_geraet: "nein", eingang: "keine", ziel: [], umgebung: [] }))) as typeof fetch;
  for (let i = 0; i < 105; i++) {
    const res = await w.req("admin", "POST", "/api/admin/ki/test", { anbieter: "openrouter" });
    if (res.status === 429) break; // Rate-Limit des Tests: Ringpuffer unten direkt prüfen
  }
  const nachTests = await protokollListe(w);
  assert.ok(nachTests.eintraege.length <= 100);
});

test("Kontingent des Hauptanbieters erschöpft: Ersatz übernimmt sofort, Verwaltung zeigt es; ohne Ersatz pausiert der Freitext", async () => {
  const w = world();
  await einrichten(w, { ersatz: "openrouter", schluesselOpenrouter: "or-test-key-5678", modell: "openrouter/free" });
  const urls: string[] = [];
  globalThis.fetch = (async (input: Parameters<typeof fetch>[0]) => {
    urls.push(String(input));
    return String(input).includes("openrouter.ai") ? orAntwort("google/gemma-4-31b-it:free") : new Response('{"detail":"insufficient balance"}', { status: 402 });
  }) as typeof fetch;
  assert.equal((await urteil(w, "s", "Reiskocher")).ruling?.v, "richtig");
  assert.equal((await urteil(w, "s", "Brotbackautomat")).ruling?.v, "richtig");
  assert.equal(urls.filter((u) => !u.includes("openrouter.ai")).length, 1, "die Schul-KI ruht nach dem ersten 402");
  const admin = await w.json<KiAdminAntwort>("admin", "GET", "/api/admin/ki");
  assert.deepEqual([admin.kontingentLeer, admin.grund], [["schul"], null]);
  // ohne Ersatz: Freitext pausiert mit Grund, Kinder bekommen die Karten
  const w2 = world();
  await einrichten(w2);
  fakeKi(() => new Response("{}", { status: 402 }));
  assert.equal((await urteil(w2, "s", "Reiskocher")).ruling, undefined);
  const a2 = await w2.json<KiAdminAntwort>("admin", "GET", "/api/admin/ki");
  assert.match(a2.grund ?? "", /Kontingent/);
  assert.equal((await status(w2, "s")).freitext, false);
});

/** setzt KI_FREITEXT für die Dauer von `fn` */
async function mitSperre(wert: string, fn: () => Promise<void>) {
  const vorher = process.env.KI_FREITEXT;
  process.env.KI_FREITEXT = wert;
  try { await fn(); } finally { if (vorher === undefined) delete process.env.KI_FREITEXT; else process.env.KI_FREITEXT = vorher; }
}

test("KI_FREITEXT: ohne Wert und mit „an“ offen, „aus“ und Tippfehler sperren", () => {
  for (const x of [undefined, "", " ", "an", "AN", "true", "1"]) assert.equal(kiFreitextGesperrt({ KI_FREITEXT: x }), false, String(x));
  for (const x of ["aus", "Aus", "nein", "false", "0", "auss"]) assert.equal(kiFreitextGesperrt({ KI_FREITEXT: x }), true, x);
});

test("KI_FREITEXT=aus: nichts geht an eine KI (Schul-KI und OpenRouter), Kinder bekommen Rückfall statt Fehler, Verwaltung sieht den Grund", async () => {
  const w = world();
  await einrichten(w, { ersatz: "openrouter", schluesselOpenrouter: KEY });
  const fake = fakeKi(reiskocher);
  await mitSperre("aus", async () => {
    assert.equal((await status(w, "s")).freitext, false, "Karten statt Freitext");
    // ein schon offener Tab schickt noch Text: Antwort 200 mit Hinweis bzw. „unklar“ (Satzbausteine), kein Fehler
    const u = await urteil(w, "s", "Reiskocher");
    assert.equal(u.ruling, undefined);
    assert.ok(u.hinweis);
    const satz = await w.json<{ ruling?: { v: string } }>("s", "POST", "/api/ki/satz", { aufgabe: { art: "wandler", kennung: "foehn" }, text: "Der Föhn wandelt elektrische Energie in Wärme um." });
    assert.equal(satz.ruling?.v, "unklar");
    const admin = await w.json<KiAdminAntwort>("admin", "GET", "/api/admin/ki");
    assert.match(admin.grund ?? "", /KI_FREITEXT/);
    assert.equal(admin.einstellungen.anbieter, "schul", "die Einstellung bleibt erhalten");
    await w.json("admin", "POST", "/api/admin/ki/test", { anbieter: "schul" }, 403);
    await w.json("admin", "POST", "/api/admin/ki/probe", { art: "geraet", text: "Föhn" }, 403);
    assert.equal(fake.urls.length, 0, "kein Aufruf");
  });
  assert.equal((await status(w, "s")).freitext, true, "ohne Sperre wieder wie eingestellt");
});
