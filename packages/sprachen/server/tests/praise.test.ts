// Loben-Karten (server/praise.ts): geöffnet, Danke, Übersicht, Vorschläge, Zurückziehen – Rechte und Grenzen.
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import { recentlyPraised, withoutPraised } from "@schule/kern/server/praise.ts";
import { praiseCardText, praiseSentence, type PraiseCard, type PraiseOverviewRow, type PraiseQueue } from "../../src/shared/praise.ts";
import { SESSION_COOKIE } from "../sessions.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, levels: { 1: "x", 2: "y", 3: "z" } });
const book = { id: "jg5", chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [block("a"), block("b")] }] }] };
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = { t: mk("t", "Lehrer", true, g5a), other: mk("o", "Andere", true, {}), s: mk("s", "Anna Beispiel", false, g5a), s2: mk("s2", "Ben Zweit", false, g5a) };
  const cookie = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, sessionFor(db, id)])) as Record<keyof typeof ids, string>;
  const k5a = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k5a);
  const call = (who: keyof typeof ids, p: string, method = "GET", body?: unknown) =>
    app.request(p, { method, headers: { Cookie: cookie[who], "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const json = async <T>(who: keyof typeof ids, p: string) => (await call(who, p)).json() as Promise<T>;
  return { db, ids, k5a, call, json };
}

const send = async (w: ReturnType<typeof world>, who: keyof ReturnType<typeof world>["ids"], message: string) =>
  (await (await w.call("t", `/api/classes/${w.k5a}/students/${w.ids[who]}/praise`, "POST", { message })).json()) as PraiseCard;

test("Loben: geöffnet und Danke gehören dem eigenen Kind, Wegklicken (seen) zählt nicht mehr", async () => {
  const w = world();
  const card = await send(w, "s", "Du bist drangeblieben.");
  assert.deepEqual([card.opened, card.thanked], [false, false]);
  assert.equal((await w.call("s2", `/api/me/praise/${card.id}/open`, "POST")).status, 404, "fremdes Kind");
  assert.equal((await w.call("s2", `/api/me/praise/${card.id}/thanks`, "POST")).status, 404, "fremdes Kind");
  assert.equal((await w.call("t", `/api/me/praise/${card.id}/open`, "POST")).status, 404, "Lehrkraft ist nicht das Kind");
  assert.equal((await w.json<PraiseCard[]>("s", "/api/me/praise"))[0].opened, false, "Laden allein öffnet nicht");
  assert.equal((await w.call("s", `/api/me/praise/${card.id}/open`, "POST")).status, 200);
  let mine = (await w.json<PraiseCard[]>("s", "/api/me/praise"))[0];
  assert.ok(mine.opened && mine.openedAt && !mine.thanked);
  const firstOpen = mine.openedAt;
  await w.call("s", `/api/me/praise/${card.id}/open`, "POST");
  assert.equal((await w.json<PraiseCard[]>("s", "/api/me/praise"))[0].openedAt, firstOpen, "erstes Öffnen bleibt");
  assert.equal((await w.call("s", `/api/me/praise/${card.id}/thanks`, "POST")).status, 200);
  mine = (await w.json<PraiseCard[]>("s", "/api/me/praise"))[0];
  assert.ok(mine.thanked && mine.thankedAt);
});

test("Loben: Danke ohne vorheriges Öffnen zählt auch als geöffnet", async () => {
  const w = world();
  const card = await send(w, "s", "Gut gemacht.");
  await w.call("s", `/api/me/praise/${card.id}/thanks`, "POST");
  const mine = (await w.json<PraiseCard[]>("s", "/api/me/praise"))[0];
  assert.ok(mine.opened && mine.thanked);
});

test("Loben: Übersicht, Vorschläge und Zurückziehen – nur Lehrkraft der Klasse", async () => {
  const w = world();
  const base = `/api/classes/${w.k5a}/praise`;
  assert.equal((await w.call("s", base)).status, 403, "Kinder sehen die Übersicht nicht");
  assert.ok([403, 404].includes((await w.call("other", base)).status), "fremde Lehrkraft");
  assert.ok([403, 404].includes((await w.call("other", `${base}/queue`)).status));
  // noch niemand gelobt: Hinweis, Vorschläge enthalten Kinder, die noch nie eine Karte hatten
  let q = await w.json<PraiseQueue>("t", `${base}/queue`);
  assert.equal(q.weekEmpty, true);
  assert.deepEqual(q.kids.map((k) => k.name), ["Anna Beispiel", "Ben Zweit"]);
  assert.ok(q.kids.every((k) => k.longAgo && k.lastPraisedAt === null));
  const card = await send(w, "s", "Du hast regelmäßig geübt.");
  // wer diese Woche eine Karte hat, fällt aus den Vorschlägen
  q = await w.json<PraiseQueue>("t", `${base}/queue`);
  assert.equal(q.weekEmpty, false);
  assert.deepEqual(q.kids.map((k) => k.name), ["Ben Zweit"]);
  // Übersicht mit Status
  let rows = await w.json<PraiseOverviewRow[]>("t", base);
  assert.deepEqual(rows.map((r) => [r.studentName, r.openedAt, r.thankedAt]), [["Anna Beispiel", null, null]]);
  await w.call("s", `/api/me/praise/${card.id}/thanks`, "POST");
  rows = await w.json<PraiseOverviewRow[]>("t", base);
  assert.ok(rows[0].openedAt && rows[0].thankedAt);
  // Zurückziehen: Kind und fremde Lehrkraft nicht, Klasse muss zur Karte passen
  assert.equal((await w.call("s", `${base}/${card.id}`, "DELETE")).status, 403);
  assert.ok([403, 404].includes((await w.call("other", `${base}/${card.id}`, "DELETE")).status));
  assert.equal((await w.json<PraiseCard[]>("s", "/api/me/praise")).length, 1, "nicht zurückgezogen");
  assert.equal((await w.call("t", `/api/classes/${w.k5a}/praise/gibtsnicht`, "DELETE")).status, 404);
  assert.equal((await w.call("t", `${base}/${card.id}`, "DELETE")).status, 200);
  assert.deepEqual(await w.json<unknown[]>("s", "/api/me/praise"), [], "beim Kind weg");
  assert.deepEqual(await w.json<unknown[]>("t", base), []);
});

test("Loben: Vorschlagsreihenfolge – wer lange keine Karte hatte, steht oben", async () => {
  const w = world();
  // Ben bekam vor 40 Tagen eine Karte, Anna vor 10: beide nicht diese Woche (Alter über Montag hinaus)
  const old = (id: string, student: string, days: number) => run(w.db, "INSERT INTO praise_cards (id, class_id, student_id, teacher_id, reasons_json, message, motif, created_at) VALUES (?, ?, ?, ?, '[]', 'x', 'sonne', ?)", id, w.k5a, student, w.ids.t, new Date(Date.now() - days * 86_400_000).toISOString());
  old("c1", w.ids.s2, 40);
  old("c2", w.ids.s, 10);
  const q = await w.json<PraiseQueue>("t", `/api/classes/${w.k5a}/praise/queue`);
  // ohne Anlass kommt nur, wer seit 4 Wochen nichts hatte
  assert.deepEqual(q.kids.map((k) => k.name), ["Ben Zweit"]);
  assert.equal(q.kids[0].longAgo, true);
});

test("Loben: ein Anlass, für den in den letzten 14 Tagen schon eine Karte ging, wird nicht erneut vorgeschlagen", () => {
  const w = world();
  const add = (student: string, days: number, reasons: object[]) => run(w.db, "INSERT INTO praise_cards (id, class_id, student_id, teacher_id, reasons_json, motif, created_at) VALUES (?, ?, ?, ?, ?, 'sonne', ?)",
    crypto.randomUUID(), w.k5a, student, w.ids.t, JSON.stringify(reasons), new Date(Date.now() - days * 86_400_000).toISOString());
  add(w.ids.s, 3, [{ blockId: "a", title: "Übung a", kind: "sicher" }]);
  add(w.ids.s2, 20, [{ blockId: "a", title: "Übung a", kind: "sicher" }]);
  add(w.ids.s2, 2, []);
  const done = recentlyPraised(w.db, w.k5a);
  assert.deepEqual([...(done.get(w.ids.s) ?? [])], ["a"]);
  assert.equal(done.get(w.ids.s2)?.size ?? 0, 0, "zu alt bzw. ohne Anlass zählt nicht");
  const names = [
    { studentId: w.ids.s, name: "Anna", blocks: ["Übung a (jetzt sicher)", "Übung b (besser)"] },
    { studentId: w.ids.s2, name: "Ben", blocks: ["Übung a (jetzt sicher)"] },
  ];
  const left = withoutPraised(w.db, w.k5a, names);
  assert.deepEqual(left.map((n) => [n.name, n.blocks]), [["Anna", ["Übung b (besser)"]], ["Ben", ["Übung a (jetzt sicher)"]]]);
});

test("praiseSentence: Standardsatz aus den Anlässen, Karten ohne Satz lesen ihn auch", () => {
  assert.equal(praiseSentence([]), "");
  assert.equal(praiseSentence([{ title: "Runden", kind: "sicher" }]), "Bei „Runden“ bist du jetzt sicher, super!");
  assert.equal(praiseSentence([{ title: "Runden", kind: "besser" }]), "Bei „Runden“ bist du deutlich besser geworden, stark!");
  assert.equal(
    praiseSentence([{ title: "A", kind: "sicher" }, { title: "B", kind: "sicher" }, { title: "C", kind: "sicher" }, { title: "D", kind: "besser" }]),
    "Bei 3 Übungen bist du jetzt sicher, super! Bei „D“ bist du deutlich besser geworden, stark!",
    "mehrere Übungen nur als Anzahl, eine mit Titel",
  );
  const many = Array.from({ length: 12 }, (_, i) => ({ title: "Eine ziemlich lange Übung Nummer " + i, kind: "sicher" as const }));
  assert.ok(praiseSentence(many).length <= 280);
  assert.equal(praiseCardText({ message: "Eigener Satz", reasons: [{ blockId: "a", title: "A", kind: "sicher" }] }), "Eigener Satz");
  assert.equal(praiseCardText({ message: null, reasons: [{ blockId: "a", title: "A", kind: "sicher" }] }), "Bei „A“ bist du jetzt sicher, super!");
});

test("Loben „viel geübt“: 5 Tage oder 100 Aufgaben in den letzten 7 Tagen, Satz und 14-Tage-Sperre", async () => {
  const { diligenceOf, FLEISS_ID } = await import("../lernstand.ts");
  const rounds = (spec: [string, number][]) => spec.map(([day, tasks], i) => ({ id: i, day, tasks }));
  const ctxOf = (spec: [string, number][]) => ({ today: "2026-10-21", data: new Map([["k", { items: new Map(), rounds: rounds(spec) }]]) }) as unknown as Parameters<typeof diligenceOf>[0];
  assert.equal(diligenceOf(ctxOf([["2026-10-20", 10], ["2026-10-21", 10]]), "k"), null, "2 Tage, 20 Aufgaben");
  assert.equal(diligenceOf(ctxOf([["2026-10-15", 5], ["2026-10-17", 5], ["2026-10-19", 5], ["2026-10-20", 5], ["2026-10-21", 5]]), "k"), "an 5 der letzten 7 Tage geübt");
  assert.equal(diligenceOf(ctxOf([["2026-10-14", 5], ["2026-10-17", 5], ["2026-10-19", 5], ["2026-10-20", 5], ["2026-10-21", 5]]), "k"), null, "der älteste Tag liegt außerhalb");
  assert.equal(diligenceOf(ctxOf([["2026-10-21", 50], ["2026-10-21", 49]]), "k"), null, "99 Aufgaben");
  assert.equal(diligenceOf(ctxOf([["2026-10-21", 50], ["2026-10-21", 52]]), "k"), "102 Aufgaben in den letzten 7 Tagen geübt");

  assert.equal(praiseSentence([{ title: "an 4 der letzten 7 Tage geübt", kind: "fleiss" }]), "In den letzten 7 Tagen hast du an 4 Tagen geübt, so bleibt es hängen!");
  assert.equal(praiseSentence([{ title: "52 Aufgaben in den letzten 7 Tagen geübt", kind: "fleiss" }]), "Du hast 52 Aufgaben geübt, toll drangeblieben!");
  assert.equal(praiseSentence([{ title: "A", kind: "sicher" }, { title: "an 3 der letzten 7 Tage geübt", kind: "fleiss" }]), "Bei „A“ bist du jetzt sicher, super! In den letzten 7 Tagen hast du an 3 Tagen geübt, so bleibt es hängen!");

  const w = world();
  run(w.db, "INSERT INTO praise_cards (id, class_id, student_id, teacher_id, reasons_json, motif, created_at) VALUES (?, ?, ?, ?, ?, 'sonne', ?)", crypto.randomUUID(), w.k5a, w.ids.s, w.ids.t,
    JSON.stringify([{ blockId: FLEISS_ID, title: "an 3 der letzten 7 Tage geübt", kind: "fleiss" }]), new Date(Date.now() - 3 * 86_400_000).toISOString());
  assert.ok(recentlyPraised(w.db, w.k5a).get(w.ids.s)?.has("@fleiss"));
  const left = withoutPraised(w.db, w.k5a, [{ studentId: w.ids.s, name: "Anna", blocks: ["an 4 der letzten 7 Tage geübt (viel geübt)"] }]);
  assert.deepEqual(left, [], "Fleiß-Anlass gesperrt, auch wenn die Tageszahl abweicht");
});
