// MCP-Werkzeuge für Challenges und Klasse gegen Klasse (packages/kern/server/challenge/challenge-mcp.ts) – npx tsx --test server/tests/challenge-mcp.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.ts";
import { buildCatalog } from "../blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "../config.ts";
import { get, openDatabase, run, type UserRow } from "../db.ts";
import { provisionUser, type ProvisioningOptions } from "../provisioning.ts";
import type { Level } from "../../src/content/types.ts";
import { berlinDay } from "@schule/kern/server/weekgoal.ts";
import { registerChallengeMcpTools, type ChallengeToolRegistrar } from "@schule/kern/server/challenge/challenge-mcp.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as Level[] }));

type Handler = (args: Record<string, unknown>) => Promise<{ text: string; data: unknown }> | { text: string; data: unknown };

function world() {
  const db = openDatabase(":memory:");
  createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "s", catalog });
  const g = (id: number, name: string) => ({ [String(id)]: { id, uuid: `u${id}`, act: `klasse.${name}`, name: `Klasse ${name}` } });
  const g5a = g(1, "5a"), g5b = g(2, "5b"), g6a = g(3, "6a");
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const t = mk("t", "Lena Lehrer", true, { ...g5a, ...g5b });
  const t2 = mk("t2", "Tom Zweit", true, g6a);
  const kidsA = ["Anna", "Ben", "Cem", "Dora", "Emil", "Fine"].map((n, i) => mk(`a${i}`, `${n} Kind`, false, g5a));
  const kidsB = ["Gero", "Hanna", "Ida"].map((n, i) => mk(`b${i}`, `${n} Kind`, false, g5b));
  mk("c0", "Jan Kind", false, g6a);
  run(db, "UPDATE memberships SET created_at = '2000-01-01T00:00:00.000Z'");
  const cls = (name: string) => get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", `Klasse ${name}`)!.id;
  const k = { a: cls("5a"), b: cls("5b"), c: cls("6a") };
  run(db, "UPDATE classes SET owner_id = ? WHERE id IN (?, ?)", t, k.a, k.b);
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", t2, k.c);
  const user = get<UserRow>(db, "SELECT * FROM users WHERE id = ?", t)!;
  const tools = new Map<string, { scope: string; handler: Handler }>();
  const tool: ChallengeToolRegistrar = (name, scope, _options, _shape, handler) => { tools.set(name, { scope, handler: handler as unknown as Handler }); };
  registerChallengeMcpTools({ tool, db, catalog, user, classRef: (id) => ({ id, name: get<{ name: string }>(db, "SELECT name FROM classes WHERE id = ?", id)!.name }), themaBeispiel: "{ jahrgang: 5, kapitel: \"1\" }", mastery: true });
  const use = async (name: string, args: Record<string, unknown> = {}) => {
    const entry = tools.get(name);
    if (!entry) throw new Error(`kein Werkzeug ${name}`);
    return entry.handler(args) as Promise<{ text: string; data: Record<string, unknown> & { id: string } }>;
  };
  const roundOf = (kid: string, at: string, items: object[], blockId = "a") =>
    run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', ?, 1, 1, ?, 0, ?, ?)", kid, blockId, items.length, at, JSON.stringify(items));
  return { db, k, kidsA, kidsB, tools, use, roundOf, names: ["Anna", "Ben", "Cem", "Dora", "Emil", "Fine", "Gero", "Hanna", "Ida", ...kidsA, ...kidsB] };
}

const ok = (level: 1 | 2 | 3) => ({ level, outcome: "first" });
/** jetzt, aber sicher im Zeitfenster 7 bis 20 Uhr (sonst zählt nichts) */
const inWindow = () => {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  return hour >= 7 && hour < 20;
};

test("Werkzeuge mit Bereich: lesen, ergebnisse, verteilen", () => {
  const w = world();
  assert.deepEqual([...w.tools].map(([name, t]) => `${name}:${t.scope}`).sort(), [
    "challenge_aendern:verteilen", "challenge_anlegen:verteilen", "challenge_einstellungen:verteilen", "challenge_loeschen:verteilen",
    "challenge_stand:ergebnisse", "challenge_steuern:verteilen", "challenges_auflisten:lesen", "duell_anlegen:verteilen", "duell_klassen_auflisten:lesen",
  ]);
});

test("Team-Challenge: einschalten, anlegen, Regeln vor dem Start ändern, starten, Stand ohne Kinder, danach gesperrt, beenden, löschen", async () => {
  const w = world();
  await assert.rejects(w.use("challenge_anlegen", { klasse: w.k.a, teams: 2 }), /ausgeschaltet/);
  const prefs = await w.use("challenge_einstellungen", { klasse: w.k.a, an: true, teambildung: "zufaellig" });
  assert.match(prefs.text, /an, Teambildung ganz zufällig/);
  await assert.rejects(w.use("challenge_anlegen", { klasse: w.k.a, teams: 3 }), /mindestens 3 Kinder/);
  const made = await w.use("challenge_anlegen", { klasse: w.k.a, teams: 2, titel: "Herbst", hoechstmenge_je_kind_tag: 40, geheime_phase: { ab_uhr: 18, tage: "letzter_abend" }, ziel_zaehlt_mit: true });
  const id = made.data.id;
  assert.equal((made.data.regeln as Record<string, unknown>).hoechstmenge_je_kind_tag, 40);
  assert.deepEqual((made.data.regeln as Record<string, unknown>).geheime_phase, { ab_uhr: 18, tage: "letzter Abend", aufloesung_uhr: 8 });

  // vor dem Start: Höchstmenge änderbar (null = unbegrenzt)
  const changed = await w.use("challenge_aendern", { id, hoechstmenge_je_kind_tag: null, tagesziel_je_kind: 20 });
  assert.equal((changed.data.regeln as Record<string, unknown>).hoechstmenge_je_kind_tag, "unbegrenzt");
  await assert.rejects(w.use("challenge_aendern", { id, themen: [{ jahrgang: 5, kapitel: "1" }] }), /nicht ändern/);

  await w.use("challenge_steuern", { id, aktion: "teams_mischen" });
  const started = await w.use("challenge_steuern", { id, aktion: "starten" });
  assert.equal(started.data.zustand, "läuft");
  await assert.rejects(w.use("challenge_aendern", { id, hoechstmenge_je_kind_tag: 10 }), /nur vor dem Start/);

  if (inWindow()) {
    run(w.db, "UPDATE challenge_members SET joined_at = '2000-01-01T00:00:00.000Z'");
    for (const kid of w.kidsA.slice(0, 4)) w.roundOf(kid, new Date().toISOString(), [ok(2), ok(3)]);
  }
  const stand = await w.use("challenge_stand", { id });
  const out = JSON.stringify(stand);
  for (const name of w.names) assert.ok(!out.includes(name), `kein Kind in der Ausgabe: ${name}`);
  const spread = stand.data.verteilung as { je_einheit: { kinder: number; kinder_mit_punkten: number; tage: unknown[] }[] };
  assert.equal(spread.je_einheit.length, 2);
  assert.equal(spread.je_einheit.reduce((n, u) => n + u.kinder, 0), 6);
  if (inWindow()) assert.equal(spread.je_einheit.reduce((n, u) => n + u.kinder_mit_punkten, 0), 4);

  const list = await w.use("challenges_auflisten", { klasse: w.k.a });
  assert.equal((list.data.eintraege as { id: string }[])[0]!.id, id);
  assert.equal(list.data.team_challenges_an, true);

  const ended = await w.use("challenge_steuern", { id, aktion: "beenden" });
  assert.equal(ended.data.zustand, "beendet");
  await w.use("challenge_loeschen", { id });
  await assert.rejects(w.use("challenge_stand", { id }), /gibt es nicht/);
});

test("Duell: anlegen, Einstellungen vor der Zustimmung teilweise ändern (Rest bleibt), danach nur Ende und Zeitfenster, Stand mit Verteilung", async () => {
  const w = world();
  const options = await w.use("duell_klassen_auflisten", { jahrgang: 6 });
  assert.deepEqual((options.data as unknown as { name: string; eigene: boolean }[]).map((c) => [c.name, c.eigene]), [["6a", false]]);

  // fremde Klasse: wartet auf Zustimmung
  const invited = await w.use("duell_anlegen", { klasse: w.k.a, gegner: [w.k.c], art: "wer_uebt_mehr", hoechstmenge_je_kind_tag: 25, tageswertung: true, nur_aktive_kinder: true });
  assert.match(invited.text, /Wartet auf Zustimmung von 6a/);
  const changed = await w.use("challenge_aendern", { id: invited.data.id, zeitfenster_von: 8, geheime_phase: { ab_uhr: 18 } });
  const rules = changed.data.regeln as Record<string, unknown>;
  assert.equal(rules.hoechstmenge_je_kind_tag, 25, "Höchstmenge bleibt");
  assert.equal(rules.tageswertung, true, "Tageswertung bleibt");
  assert.equal(rules.nur_aktive_kinder, true, "nur aktive Kinder bleibt");
  assert.equal(rules.zeitfenster, "8 bis 20 Uhr");
  assert.deepEqual(rules.geheime_phase, { ab_uhr: 18, tage: "letzter Abend", aufloesung_uhr: 8 });
  await assert.rejects(w.use("challenge_aendern", { id: invited.data.id, geheime_phase: { ab_uhr: 18, tage: "jeden_abend" } }), /letzten Abend/);
  await assert.rejects(w.use("challenge_steuern", { id: invited.data.id, aktion: "starten" }), /startet von selbst/);

  // eigene Klassen: läuft sofort
  const own = await w.use("duell_anlegen", { klasse: w.k.a, gegner: [w.k.b], art: "wer_uebt_mehr" });
  assert.equal(own.data.zustand, "läuft");
  await assert.rejects(w.use("challenge_aendern", { id: own.data.id, hoechstmenge_je_kind_tag: 10 }), /nur das Ende und das Zeitfenster/);
  const later = await w.use("challenge_aendern", { id: own.data.id, zeitfenster_bis: 21 });
  assert.equal((later.data.regeln as Record<string, unknown>).zeitfenster, "7 bis 21 Uhr");

  if (inWindow()) for (const kid of [w.kidsA[0]!, w.kidsB[0]!]) w.roundOf(kid, new Date().toISOString(), [ok(1)]);
  const stand = await w.use("challenge_stand", { id: own.data.id });
  for (const name of w.names) assert.ok(!JSON.stringify(stand).includes(name), `kein Kind in der Ausgabe: ${name}`);
  const units = (stand.data.verteilung as { je_einheit: { name: string; kinder: number }[] }).je_einheit;
  assert.deepEqual(units.map((u) => [u.name, u.kinder]).sort(), [["5a", 6], ["5b", 3]]);
  assert.equal((stand.data.verteilung as { anteil_letzter_tag_prozent: number | null }).anteil_letzter_tag_prozent, inWindow() ? 100 : null);
  assert.equal(berlinDay(new Date()), (stand.data.beginn as string));
});
