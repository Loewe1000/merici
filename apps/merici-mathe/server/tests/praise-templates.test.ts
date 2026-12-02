// Lob-Vorlagen je Lehrkraft und die Gründe zum Loben (server/praise-templates.ts, server/praise.ts, src/shared/praise.ts)
// – npx tsx --test server/tests/praise-templates.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { all, get, openDatabase, run, type Db } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import { longAway, praiseDue, recentlyPraised, trendOf, withoutPraised } from "@schule/kern/server/praise.ts";
import { classCtx } from "../lernstand.ts";
import {
  composePraise, defaultPraiseTemplates, groundOfReason, praiseSentence, renderPraiseTemplate, unknownPlaceholders,
  type PraiseCard, type PraiseInfo, type PraiseQueue, type PraiseReason, type PraiseTemplateSet, } from "../../src/shared/praise.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const book = {
  grade: 5,
  chapters: [
    { number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b", "c", "d", "e", "f"].map(block) }] },
    { number: "2", title: "Brüche", sections: [{ number: "2.1", title: "Anteile", blocks: [block("g"), block("h")] }] },
    { number: "3", title: "Geometrie", sections: [{ number: "3.1", title: "Winkel", blocks: [block("i"), block("j")] }, { number: "3.2", title: "Kreise", blocks: [block("k")] }] },
    { number: "4", title: "Körper", sections: [{ number: "4.1", title: "Quader", blocks: [block("m"), block("n"), block("o")] }] },
  ],
};
const catalog = buildCatalog(book, () => ({ levels: [1, 2, 3] as Level[] }));

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `mm_session=${id}`;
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
  const json = async <T>(who: keyof typeof ids, p: string, method = "GET", body?: unknown) => (await call(who, p, method, body)).json() as Promise<T>;
  return { db, ids, k5a, call, json };
}

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
/** eine Runde zu einer Übung: `ok` Aufgaben ohne Lösungsweg (outcome first), der Rest nicht gelöst */
function round(db: Db, userId: string, blockId: string, n: number, createdAt: string, level = 2, ok = n) {
  const items = Array.from({ length: n }, (_, i) => ({ blockId, level, outcome: i < ok ? "first" : "failed" }));
  run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json) VALUES (?, 'block', ?, ?, ?, ?, ?, ?, ?, '[]')", userId, blockId, level, ok, n, Math.round((100 * ok) / n), createdAt, JSON.stringify(items));
}
/** fünf Übungen sicher an fünf Tagen, je 24 Aufgaben (120 Aufgaben): Anlässe sicher, Tage und Aufgaben */
const fiveSure = (db: Db, userId: string) => ["a", "b", "c", "d", "e"].forEach((id, i) => round(db, userId, id, 24, daysAgo(4 - i)));

// ---------------------------------------------------------------------------
// Vorlagen: Platzhalter, Wechsel, Satz aus den Gründen

test("Vorlagen: Platzhalter werden eingesetzt, „1 Übungen“ wird zu „1 Übung“, Unbekanntes bleibt stehen", () => {
  assert.equal(renderPraiseTemplate("{name}, {anzahl} Übungen kannst du jetzt sicher!", { name: "Anna", anzahl: "3" }), "Anna, 3 Übungen kannst du jetzt sicher!");
  assert.equal(renderPraiseTemplate("{anzahl} Übungen kannst du jetzt sicher", { anzahl: "1" }), "1 Übung kannst du jetzt sicher");
  assert.equal(renderPraiseTemplate("Bei {uebungen} super", { "übungen": "„A“" }), "Bei „A“ super", "ue-Schreibweise geht auch");
  assert.equal(renderPraiseTemplate("Hallo {foo}", { name: "x" }), "Hallo {foo}");
  assert.deepEqual(unknownPlaceholders("{name} {tage} {foo} {uebungen}", ["name", "übungen"]), ["tage", "foo"]);
});

test("Vorlagen: je Grund eine Vorlage, nicht dieselbe wie zuletzt für das Kind, Wechsel mit shift", () => {
  const templates = defaultPraiseTemplates();
  const reasons: PraiseReason[] = [
    { blockId: "@sicher", kind: "sicher", title: "2 Übungen jetzt sicher", count: 2, ids: ["a", "b"], titles: ["Runden", "Bruchteile"] },
    { blockId: "@tage", kind: "tage", title: "an 4 der letzten 7 Tage geübt", days: 4 },
  ];
  const first = composePraise({ reasons, templates, name: "Anna", shift: 0 });
  assert.equal(first.used.length, 2);
  assert.ok(!/[{}]/.test(first.text), first.text);
  assert.ok(first.text.includes("4 Tagen") || first.text.includes("4 Tagen"), first.text);
  // dieselben Vorlagen als „zuletzt benutzt“: es kommt je Grund eine andere
  const second = composePraise({ reasons, templates, name: "Anna", avoid: first.used, shift: 0 });
  assert.equal(second.used.length, 2);
  assert.ok(second.used.every((id) => !first.used.includes(id)), "keine Vorlage zweimal hintereinander");
  assert.notEqual(second.text, first.text);
  // nur eine Vorlage im Grund: sie kommt trotzdem (nichts anderes da)
  const single = { ...templates, tage: [templates.tage[0]!] };
  assert.deepEqual(composePraise({ reasons: [reasons[1]!], templates: single, name: "Anna", avoid: [templates.tage[0]!.id] }).used, [templates.tage[0]!.id]);
  // alle benutzt: die am längsten nicht benutzte (hinten in avoid) zuerst
  const all2 = templates.tage.map((t) => t.id);
  assert.equal(composePraise({ reasons: [reasons[1]!], templates, name: "A", avoid: all2 }).used[0], all2[all2.length - 1]);
  // shift dreht weiter
  const a = composePraise({ reasons: [reasons[1]!], templates, name: "A", shift: 0 }).used[0];
  const b = composePraise({ reasons: [reasons[1]!], templates, name: "A", shift: 1 }).used[0];
  assert.notEqual(a, b);
});

test("Vorlagen: zu langer Satz lässt hintere Gründe weg (280 Zeichen), Grund ohne Vorlage fällt auf den Standardsatz", () => {
  const templates = defaultPraiseTemplates();
  templates.sicher = [{ id: "x", text: "x".repeat(200) }];
  templates.tage = [{ id: "y", text: "y".repeat(200) }];
  const made = composePraise({ reasons: [{ blockId: "@sicher", kind: "sicher", title: "t", count: 1 }, { blockId: "@tage", kind: "tage", title: "t", days: 3 }], templates, name: "A" });
  assert.deepEqual(made.used, ["x"]);
  assert.ok(made.text.length <= 280);
  templates.besser = [];
  assert.equal(composePraise({ reasons: [{ blockId: "@besser", kind: "besser", title: "Runden", titles: ["Runden"] }], templates, name: "A" }).text, "Bei „Runden“ bist du deutlich besser geworden, stark!");
});

test("praiseSentence: neue Gründe und zusammengefasste Übungen, alte Karten wie bisher", () => {
  assert.equal(praiseSentence([{ title: "2 Übungen jetzt sicher", kind: "sicher", titles: ["A", "B"] }]), "Bei 2 Übungen bist du jetzt sicher, super!");
  assert.equal(praiseSentence([{ title: "x", kind: "tage", days: 5 }]), "In den letzten 7 Tagen hast du an 5 Tagen geübt, so bleibt es hängen!");
  assert.equal(praiseSentence([{ title: "x", kind: "aufgaben", tasks: 61 }]), "Du hast 61 Aufgaben geübt, toll drangeblieben!");
  assert.ok(praiseSentence([{ title: "x", kind: "streak", weeks: 6 }]).includes("6 Wochen"));
  assert.equal(groundOfReason({ kind: "fleiss", title: "52 Aufgaben in den letzten 7 Tagen geübt" }), "aufgaben");
  assert.equal(groundOfReason({ kind: "fleiss", title: "an 4 der letzten 7 Tage geübt" }), "tage");
});

// ---------------------------------------------------------------------------
// Verwaltung: privat je Lehrkraft

test("Vorlagen-API: Startwerte, eigene Sätze, nur für die eigene Lehrkraft, zurück auf Startwerte", async () => {
  const w = world();
  assert.equal((await w.call("s", "/api/me/praise-templates")).status, 403, "Kinder nicht");
  let set = await w.json<PraiseTemplateSet>("t", "/api/me/praise-templates");
  assert.equal(set.custom.sicher, false);
  assert.ok(set.templates.sicher.length >= 2 && set.templates.sicher[0]!.id.startsWith("default:"));
  assert.deepEqual(Object.keys(set.templates).sort(), ["aufgaben", "allgemein", "besser", "dran", "kapitelsicher", "sicher", "streak", "tage", "trend"].sort());

  set = await w.json<PraiseTemplateSet>("t", "/api/me/praise-templates", "PUT", { templates: { sicher: [{ text: "  {name}, {anzahl}   Übungen sitzen!  " }, { text: "Bei {übungen} bist du jetzt fit." }] } });
  assert.equal(set.custom.sicher, true);
  assert.deepEqual(set.templates.sicher.map((t) => t.text), ["{name}, {anzahl} Übungen sitzen!", "Bei {übungen} bist du jetzt fit."]);
  assert.equal(set.custom.tage, false, "andere Gründe bleiben bei den Startwerten");
  const [id1] = set.templates.sicher.map((t) => t.id);

  // privat: die andere Lehrkraft sieht Startwerte
  assert.equal((await w.json<PraiseTemplateSet>("other", "/api/me/praise-templates")).custom.sicher, false);

  // Ändern behält die ID des Satzes, Löschen entfernt, fremde IDs werden nicht übernommen
  const other = await w.json<PraiseTemplateSet>("other", "/api/me/praise-templates", "PUT", { templates: { sicher: [{ text: "Andere Lehrkraft {name}" }] } });
  set = await w.json<PraiseTemplateSet>("t", "/api/me/praise-templates", "PUT", { templates: { sicher: [{ id: id1, text: "Neu: {name}" }, { id: other.templates.sicher[0]!.id, text: "Geklaut?" }] } });
  assert.equal(set.templates.sicher[0]!.id, id1);
  assert.notEqual(set.templates.sicher[1]!.id, other.templates.sicher[0]!.id);
  assert.equal((await w.json<PraiseTemplateSet>("other", "/api/me/praise-templates")).templates.sicher[0]!.text, "Andere Lehrkraft {name}", "fremde Zeile unberührt");
  assert.equal(all(w.db, "SELECT 1 FROM praise_templates WHERE teacher_id = ? AND ground = 'sicher'", w.ids.t).length, 2);

  set = await w.json<PraiseTemplateSet>("t", "/api/me/praise-templates", "PUT", { templates: { sicher: [] } });
  assert.equal(set.custom.sicher, false, "leere Liste = Startwerte");
  assert.equal(all(w.db, "SELECT 1 FROM praise_templates WHERE teacher_id = ?", w.ids.t).length, 0);
});

test("Vorlagen-API: ungültige Eingaben werden abgelehnt, nichts wird halb gespeichert", async () => {
  const w = world();
  const put = (templates: unknown) => w.call("t", "/api/me/praise-templates", "PUT", { templates });
  assert.equal((await put({ sicher: [{ text: "Gut {tage}" }] })).status, 400, "{tage} gibt es bei „sicher“ nicht");
  assert.equal((await put({ tage: [{ text: "x".repeat(201) }] })).status, 400, "zu lang");
  assert.equal((await put({ nirgends: [{ text: "x" }] })).status, 400, "unbekannter Grund");
  assert.equal((await put({ tage: Array.from({ length: 9 }, (_, i) => ({ text: "Satz " + i })) })).status, 400, "zu viele");
  assert.equal((await put({ tage: "kein Array" })).status, 400);
  assert.equal((await put({ allgemein: [{ text: "Ok" }], sicher: [{ text: "{foo}" }] })).status, 400);
  assert.equal(all(w.db, "SELECT 1 FROM praise_templates").length, 0, "auch der gültige Teil wurde nicht gespeichert");
  assert.equal((await w.call("s", "/api/me/praise-templates", "PUT", { templates: {} })).status, 403);
});

// ---------------------------------------------------------------------------
// Gründe

test("Gründe: sicher gesammelt in EINEM Anlass, viele Tage, viele Aufgaben; Satz aus den Vorlagen; 14-Tage-Sperre", async () => {
  const w = world();
  // vier Übungen sicher reicht nicht (erst ab 5), auch 4 Tage nicht
  ["a", "b", "c", "d"].forEach((id, i) => round(w.db, w.ids.s2, id, 12, daysAgo(3 - i)));
  assert.deepEqual((await w.json<PraiseInfo>("t", `/api/classes/${w.k5a}/students/${w.ids.s2}/praise`)).reasons, []);
  fiveSure(w.db, w.ids.s);
  const info = await w.json<PraiseInfo>("t", `/api/classes/${w.k5a}/students/${w.ids.s}/praise`);
  const kinds = info.reasons.map((r) => r.kind);
  assert.deepEqual(kinds.filter((k) => k === "sicher"), ["sicher"], "genau ein Anlass für alle sicheren Übungen");
  const sure = info.reasons.find((r) => r.kind === "sicher")!;
  assert.equal(sure.blockId, "@sicher");
  assert.equal(sure.count, 5);
  assert.deepEqual([...sure.ids!].sort(), ["a", "b", "c", "d", "e"]);
  assert.ok(sure.titles!.includes("Übung a"));
  const tage = info.reasons.find((r) => r.kind === "tage");
  assert.ok(tage && (tage.days ?? 0) >= 5, "an 5 Tagen geübt");
  assert.ok(info.reasons.find((r) => r.kind === "aufgaben"), "120 Aufgaben ≥ 100");
  assert.ok(!info.reasons.some((r) => r.kind === "kapitelsicher"), "im Kapitel fehlt noch Übung f");
  assert.ok(!info.reasons.some((r) => r.kind === "streak" || r.kind === "trend"));
  assert.ok(info.templates.sicher.length >= 2);
  assert.deepEqual(info.recentTemplateIds, []);

  // Warteschlange zeigt dieselben Gründe samt Vorlagen
  const queue = await w.json<PraiseQueue>("t", `/api/classes/${w.k5a}/praise/queue`);
  assert.deepEqual(queue.kids.find((k) => k.studentId === w.ids.s)!.reasons.map((r) => r.blockId), info.reasons.map((r) => r.blockId));
  assert.ok(queue.templates.tage.length >= 2);

  // Satz aus den Vorlagen (compose): enthält den Vornamen nur, wenn die Vorlage ihn nennt; keine Platzhalter übrig
  await w.json("t", "/api/me/praise-templates", "PUT", { templates: { sicher: [{ text: "{name}: {anzahl} Übungen sitzen jetzt." }, { text: "Zweiter Satz für {übungen}." }] } });
  const res = await w.call("t", `/api/classes/${w.k5a}/students/${w.ids.s}/praise`, "POST", { blockIds: ["@sicher", "@tage"], compose: true });
  assert.equal(res.status, 201);
  const card = (await res.json()) as PraiseCard;
  assert.deepEqual(card.reasons.map((r) => r.blockId), ["@sicher", "@tage"]);
  assert.ok(card.message && !/[{}]/.test(card.message), card.message ?? "");
  assert.ok(/Anna: 5 Übungen sitzen jetzt\.|Zweiter Satz für 5 Übungen\./.test(card.message!), card.message!);
  const used = JSON.parse(get<{ templates_json: string }>(w.db, "SELECT templates_json FROM praise_cards WHERE id = ?", card.id)!.templates_json) as string[];
  assert.equal(used.length, 2);
  const after = await w.json<PraiseInfo>("t", `/api/classes/${w.k5a}/students/${w.ids.s}/praise`);
  assert.deepEqual([...after.recentTemplateIds].sort(), [...used].sort(), "zuletzt benutzte Vorlagen merken, nur für diese Lehrkraft");
  assert.deepEqual(after.reasons.map((r) => r.kind), ["aufgaben"], "gelobte Gründe sind 14 Tage gesperrt (Aufgaben waren nicht gewählt)");
  assert.deepEqual((await w.json<PraiseInfo>("other", `/api/classes/${w.k5a}/students/${w.ids.s}/praise`).catch(() => null))?.recentTemplateIds ?? [], []);
  assert.ok(recentlyPraised(w.db, w.k5a).get(w.ids.s)!.has("a") && recentlyPraised(w.db, w.k5a).get(w.ids.s)!.has("@tage"));
});

test("Gründe: alte Anfragen mit Übungs-ID oder @fleiss wählen weiter den passenden Anlass; MCP-Weg vorlage ohne Anlass braucht Text", async () => {
  const w = world();
  fiveSure(w.db, w.ids.s);
  const card = (await (await w.call("t", `/api/classes/${w.k5a}/students/${w.ids.s}/praise`, "POST", { blockIds: ["a", "@fleiss"] })).json()) as PraiseCard;
  assert.deepEqual(card.reasons.map((r) => r.kind).sort(), ["aufgaben", "sicher", "tage"].sort());
  // Kind ohne Anlass: compose allein reicht nicht
  assert.equal((await w.call("t", `/api/classes/${w.k5a}/students/${w.ids.s2}/praise`, "POST", { compose: true })).status, 400);
});

test("Kapitel sicher nennt, was wirklich geschafft ist: Unterkapitel oder nur das Verteilte", async () => {
  const w = world();
  for (const id of ["i", "j", "m", "n"]) run(w.db, "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, created_by, created_at) VALUES (?, ?, ?, 2, 6, NULL, ?, ?)", "hw-" + id, w.k5a, id, w.ids.t, daysAgo(10));
  // Ben: ganzes Unterkapitel 3.1 (3.2 fehlt noch), Anna: zwei von drei Übungen in 4.1
  for (const id of ["i", "j"]) round(w.db, w.ids.s2, id, 12, daysAgo(1));
  for (const id of ["m", "n"]) round(w.db, w.ids.s, id, 12, daysAgo(1));
  const ben = (await w.json<PraiseInfo>("t", `/api/classes/${w.k5a}/students/${w.ids.s2}/praise`)).reasons.find((r) => r.kind === "kapitelsicher")!;
  assert.equal(ben.title, "Unterkapitel „Winkel“ sicher");
  assert.deepEqual(ben.scopes, ["abschnitt"]);
  assert.match(praiseSentence([ben]), /Im Unterkapitel „Winkel“ bist du jetzt in allen Übungen sicher/);
  const anna = (await w.json<PraiseInfo>("t", `/api/classes/${w.k5a}/students/${w.ids.s}/praise`)).reasons.find((r) => r.kind === "kapitelsicher")!;
  assert.equal(anna.title, "Alle verteilten Übungen in „Körper“ sicher");
  assert.deepEqual(anna.scopes, ["verteilt"]);
  assert.match(praiseSentence([anna]), /In „Körper“ kannst du jetzt alle Übungen sicher, die bisher dran waren/);
  // die Vorlagen sprechen vom ganzen Kapitel und gelten hier nicht
  const text = composePraise({ reasons: [ben], templates: { kapitelsicher: [{ id: "x", text: "Im ganzen Kapitel {kapitel} bist du sicher." }] } as never, name: "Ben" }).text;
  assert.doesNotMatch(text, /ganzen Kapitel/);
});

test("Besondere Anlässe: Kapitel sicher und drangeblieben, auch in der Ruhezeit und über den Anteil hinaus", async () => {
  const w = world();
  // Anna: Übung a erst schwach (3 von 10), nach 4 Runden sicher → drangeblieben
  round(w.db, w.ids.s, "a", 10, daysAgo(4), 2, 3);
  round(w.db, w.ids.s, "a", 10, daysAgo(3), 2, 6);
  round(w.db, w.ids.s, "a", 10, daysAgo(2), 2, 8);
  round(w.db, w.ids.s, "a", 12, daysAgo(1));
  // Ben: beide Übungen des Kapitels „Brüche“ sicher → Kapitel sicher
  for (const id of ["g", "h"]) run(w.db, "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, created_by, created_at) VALUES (?, ?, ?, 2, 6, NULL, ?, ?)", "hw-" + id, w.k5a, id, w.ids.t, daysAgo(10));
  round(w.db, w.ids.s2, "g", 12, daysAgo(2));
  round(w.db, w.ids.s2, "h", 12, daysAgo(1));
  const anna = await w.json<PraiseInfo>("t", `/api/classes/${w.k5a}/students/${w.ids.s}/praise`);
  assert.deepEqual(anna.reasons.map((r) => [r.blockId, r.kind, r.ids]), [["@dran", "dran", ["a"]]]);
  assert.equal(anna.reasons[0]!.title, "drangeblieben bei „Übung a“, jetzt sicher");
  const ben = await w.json<PraiseInfo>("t", `/api/classes/${w.k5a}/students/${w.ids.s2}/praise`);
  assert.deepEqual(ben.reasons.map((r) => [r.blockId, r.kind, r.titles]), [["@kapitelsicher", "kapitelsicher", ["Brüche"]]]);
  assert.match(praiseSentence(ben.reasons), /Im Kapitel „Brüche“ bist du jetzt in allen Übungen sicher/);
  // Anna bekam gestern eine Karte ohne Anlass (Ruhezeit), die Woche ist damit „voll“: beide trotzdem fällig
  run(w.db, "INSERT INTO praise_cards (id, class_id, student_id, teacher_id, reasons_json, motif, created_at) VALUES (?, ?, ?, ?, '[]', 'sonne', ?)", crypto.randomUUID(), w.k5a, w.ids.s, w.ids.t, daysAgo(0));
  const due = praiseDue(w.db, classCtx(w.db, catalog, [], w.k5a));
  assert.deepEqual(due.map((k) => [k.name, k.special]).sort(), [["Anna Beispiel", true], ["Ben Zweit", true]]);
  // gelobt: der besondere Anlass ist 14 Tage gesperrt
  await w.call("t", `/api/classes/${w.k5a}/students/${w.ids.s2}/praise`, "POST", { blockIds: ["@kapitelsicher"] });
  assert.deepEqual((await w.json<PraiseInfo>("t", `/api/classes/${w.k5a}/students/${w.ids.s2}/praise`)).reasons, []);
});

test("Lob fällig: höchstens ein Fünftel der Klasse je Woche (mindestens 1), stärkster Anlass zuerst, 4 Wochen Ruhezeit", async () => {
  const w = world();
  fiveSure(w.db, w.ids.s);
  // Ben: an 5 Tagen ein paar Aufgaben (nur „viele Tage“)
  for (let i = 0; i < 5; i++) round(w.db, w.ids.s2, "f", 3, daysAgo(i), 2, 1);
  const kinder = async () => (await w.json<{ students: { id: string; up: boolean; praisedAt?: string | null }[] }>("t", `/api/classes/${w.k5a}/lernstand/kinder`)).students;
  // 2 Kinder → 1 Platz: Anna hat die stärkeren Anlässe
  assert.deepEqual((await kinder()).filter((r) => r.up).map((r) => r.id), [w.ids.s]);
  let q = await w.json<PraiseQueue>("t", `/api/classes/${w.k5a}/praise/queue`);
  assert.deepEqual(q.kids.map((k) => [k.studentId, k.due]), [[w.ids.s, true], [w.ids.s2, false]], "Lob fällig zuerst, Ben mit Anlass dahinter");
  assert.deepEqual(q.counts, { total: 2, due: 1, withReason: 1, noReason: 0, praisedRecent: 0, notLoggedIn: 0 });
  // Anna gelobt: Woche voll, Anna in der Ruhezeit → niemand fällig; die Liste zeigt die letzte Karte
  await w.call("t", `/api/classes/${w.k5a}/students/${w.ids.s}/praise`, "POST", { blockIds: ["@sicher"] });
  const rows = await kinder();
  assert.deepEqual(rows.filter((r) => r.up), []);
  assert.ok(rows.find((r) => r.id === w.ids.s)!.praisedAt);
  assert.equal(rows.find((r) => r.id === w.ids.s2)!.praisedAt, null);
  q = await w.json<PraiseQueue>("t", `/api/classes/${w.k5a}/praise/queue`);
  assert.deepEqual(q.kids.map((k) => k.studentId), [w.ids.s2], "Anna steht in der Ruhezeit nicht mehr in der Liste");
  assert.deepEqual(q.counts, { total: 2, due: 0, withReason: 1, noReason: 0, praisedRecent: 1, notLoggedIn: 0 });
  // vor 30 Tagen gelobt: keine Ruhezeit mehr, Tage und Aufgaben waren nicht Teil der Karte und sind stärker als Bens Anlass
  run(w.db, "UPDATE praise_cards SET created_at = ?", daysAgo(30));
  assert.deepEqual((await kinder()).filter((r) => r.up).map((r) => r.id), [w.ids.s]);
});

test("Lob passt und Lange nicht geübt schließen sich aus: wer lange nicht geübt hat, ist nicht Lob fällig", async () => {
  const w = world();
  fiveSure(w.db, w.ids.s);
  const ctx = () => classCtx(w.db, catalog, [], w.k5a);
  const kid = (id: string) => ctx().students.find((s) => s.id === id)!;
  assert.equal(longAway(ctx(), kid(w.ids.s)), false, "Anna übt gerade");
  assert.equal(longAway(ctx(), kid(w.ids.s2)), true, "Ben hat noch nie geübt");
  assert.deepEqual(praiseDue(w.db, ctx()).map((k) => k.studentId), [w.ids.s]);
  // Annas Runden liegen jetzt 30 Tage zurück: lange nicht geübt, damit nicht mehr Lob fällig (auch wenn ein Anlass bliebe)
  run(w.db, "UPDATE results SET created_at = ? WHERE user_id = ?", daysAgo(30), w.ids.s);
  assert.equal(longAway(ctx(), kid(w.ids.s)), true);
  assert.deepEqual(praiseDue(w.db, ctx()), []);
  const kinder = (await w.json<{ students: { id: string; up: boolean }[] }>("t", `/api/classes/${w.k5a}/lernstand/kinder`)).students;
  assert.deepEqual(kinder.filter((r) => r.up), []);
});

test("Trend: letzte 14 Tage gegen die 14 davor – mindestens 20 Aufgaben je Fenster und 15 Prozentpunkte", () => {
  const mk = (spec: [string, number, number][]) => ({
    today: "2026-10-28",
    data: new Map([["k", { items: new Map(), rounds: spec.map(([day, tasks, first], i) => ({ id: i, day, tasks, per: new Map([["a", new Map([[2, { tasks, ok: first, first }]])]]) })) }]]),
  }) as unknown as Parameters<typeof trendOf>[0];
  assert.deepEqual(trendOf(mk([["2026-10-05", 20, 8], ["2026-10-24", 20, 14]]), "k"), { before: 40, now: 70 });
  assert.equal(trendOf(mk([["2026-10-05", 20, 8], ["2026-10-24", 20, 10]]), "k"), null, "nur 10 Punkte");
  assert.equal(trendOf(mk([["2026-10-05", 10, 2], ["2026-10-24", 20, 20]]), "k"), null, "zu wenig Aufgaben davor");
  assert.equal(trendOf(mk([["2026-09-20", 20, 2], ["2026-10-24", 20, 20]]), "k"), null, "Fenster davor ist leer");
});

test("Sperre: zusammengefasste Karte sperrt ihre Übungen und die Kennzahl-Texte; neue Übung bleibt frei", () => {
  const w = world();
  run(w.db, "INSERT INTO praise_cards (id, class_id, student_id, teacher_id, reasons_json, motif, created_at) VALUES (?, ?, ?, ?, ?, 'sonne', ?)", crypto.randomUUID(), w.k5a, w.ids.s, w.ids.t,
    JSON.stringify([{ blockId: "@sicher", kind: "sicher", title: "2 Übungen jetzt sicher", count: 2, ids: ["a", "b"], titles: ["Übung a", "Übung b"] }]), daysAgo(2));
  assert.deepEqual([...recentlyPraised(w.db, w.k5a).get(w.ids.s)!].sort(), ["@sicher", "a", "b"]);
  const left = withoutPraised(w.db, w.k5a, [{ studentId: w.ids.s, name: "Anna", blocks: ["Übung a (jetzt sicher)", "Übung b (jetzt sicher)", "Übung c (jetzt sicher)"] }]);
  assert.deepEqual(left[0]!.blocks, ["Übung c (jetzt sicher)"]);
});

test("Migration 42: Tabelle und Spalte da, ältere Karten bleiben lesbar", () => {
  const db = openDatabase(":memory:");
  assert.ok(get(db, "SELECT name FROM sqlite_master WHERE name = 'praise_templates'"));
  assert.ok(all<{ name: string }>(db, "PRAGMA table_info(praise_cards)").some((c) => c.name === "templates_json"));
});
