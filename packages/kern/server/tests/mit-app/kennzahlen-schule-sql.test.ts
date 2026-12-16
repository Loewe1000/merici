// Schulzahlen eines Fachs, Stufe 1 (kennzahlen/schule-sql.ts, Paket 12): reine SQL-Aggregate gegen eine echte App-Datenbank. Prüft, dass sie
// dieselben Aufgaben zählt wie die Berechnung über classCtx, Wochenmasken, aktive Kinder der letzten 28 Tage, Wochenvergleich, Frist-Anteil für V1 und
// Monate für V7 stimmen, Klassen ohne Fach im Einsatz keine Aktivität tragen und nirgends Namen oder users.id stehen. Außerdem: Stufe 1 liest
// `results` je Kind über den Index (user_id, created_at), kein Scan über das ganze Fach (EXPLAIN QUERY PLAN).
// npx tsx --test ../../packages/kern/server/tests/mit-app/kennzahlen-schule-sql.test.ts   (in einer App)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildCatalog } from "@app/server/blocks.ts";
import { DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { all, get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { classCtx, resolveRange } from "@app/server/lernstand.ts";
import "@app/server/kennzahlen.app.ts";
import { berechneSchuleKlasse, opakerSchluessel } from "../../kennzahlen/fach.ts";
import { montag, plusTage } from "../../kennzahlen/regeln.ts";
import { berechneSchuleSql } from "../../kennzahlen/schule-sql.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b", "c"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));
const G5A = { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" };
const G6 = { id: 2, uuid: "u6", act: "klasse.6a", name: "Klasse 6a" };
const FACH = "testfach";
const heute = new Date().toLocaleDateString("sv-SE");
/** Mittag des Tages in der Zeitzone des Prozesses (so liegt `date(created_at, 'localtime')` auf genau diesem Tag) */
const mittag = (tag: string) => new Date(`${tag}T12:00:00`).toISOString();
const vor = (n: number) => plusTage(heute, -n);

function welt() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kennzahlen-schule-sql-"));
  const db: Db = openDatabase(path.join(dir, "test.sqlite"));
  const kind = (sub: string, groups: Record<string, typeof G5A>) => provisionUser(db, { sub, name: sub, groups }, options).user.id;
  const lehrkraft = provisionUser(db, { sub: "t", name: "t", roles: ["Lehrer"], groups: { "1": G5A, "2": G6 } }, options).user.id;
  const ids = Object.fromEntries(["k1", "k2", "k3", "k4", "k5", "k6"].map((n) => [n, kind(n, { "1": G5A })])) as Record<string, string>;
  // Klasse 6a: fünf Kinder, aber nie geübt und nie etwas zugewiesen: das Fach ist dort nicht im Einsatz
  const stille = ["s1", "s2", "s3", "s4", "s5"].map((n) => kind(n, { "2": G6 }));
  const klasse = (name: string) => get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", name)!.id;
  return { dir, db, ids, stille, lehrkraft, k: { a: klasse("Klasse 5a"), b: klasse("Klasse 6a") }, close: () => { db.close(); fs.rmSync(dir, { recursive: true, force: true }); } };
}
const runde = (db: Db, user: string, tag: string, opt: { zuweisung?: string | null } = {}) =>
  run(db, "INSERT INTO results (user_id, kind, block_id, level, assignment_id, correct, total, score, created_at, items_json) VALUES (?, 'block', 'a', 2, ?, 5, 6, 80, ?, ?)",
    user, opt.zuweisung ?? null, mittag(tag), JSON.stringify(Array.from({ length: 6 }, (_, i) => ({ blockId: "a", level: 2, outcome: i < 5 ? "first" : "wrong" }))));

function befuelle(w: ReturnType<typeof welt>) {
  // Zuweisung mit Frist vor 3 Tagen: die Tage 4 und 5 davor sind „vor der Frist“
  run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, created_by, created_at) VALUES ('as1', ?, 'block', 'a', 1, 6, ?, ?, ?)", w.k.a, vor(3), w.lehrkraft, new Date().toISOString());
  runde(w.db, w.ids.k1!, heute);
  runde(w.db, w.ids.k1!, vor(1), { zuweisung: "as1" });
  runde(w.db, w.ids.k2!, plusTage(montag(heute), -7)); // Montag der letzten Woche
  runde(w.db, w.ids.k4!, vor(4));
  runde(w.db, w.ids.k5!, vor(20));
  runde(w.db, w.ids.k6!, vor(300)); // innerhalb der 365 Tage, aber weit zurück
}

const sql = (w: ReturnType<typeof welt>, vergleich = true) =>
  berechneSchuleSql(w.db, { fach: FACH, heute, vergleichAb: vergleich ? plusTage(montag(heute), -7) : null, schuljahrAb: "2026-08-01" });
const wochenIndex = (wochenAb: string, tag: string) => Math.round((Date.parse(montag(tag) + "T12:00:00Z") - Date.parse(wochenAb + "T12:00:00Z")) / (7 * 86_400_000));

test("Stufe 1: Aufgaben und Kinder aus reinen SQL-Aggregaten, gleiche Aufgabenzahlen wie über classCtx, Klassen ohne Fach im Einsatz ohne Aktivität", async () => {
  const w = welt();
  try {
    befuelle(w);
    const s = await sql(w);
    assert.equal(s.stufe, 1);
    assert.equal(s.fach, FACH);
    assert.equal(s.klassenZahl?.gesamt, 2);
    assert.equal(s.klassenZahl?.imEinsatz, 1, "die Klasse 6a hat nie geübt: das Fach ist dort nicht im Einsatz");
    const a = s.klassen.find((k) => k.imEinsatz)!;
    const stille = s.klassen.find((k) => !k.imEinsatz)!;
    assert.equal(a.kinder, 6);
    assert.deepEqual(new Set(a.alle), new Set(Object.values(w.ids).map((id) => opakerSchluessel(FACH, id))));
    assert.deepEqual(stille.aktiv28 ?? [], [], "ohne Fach im Einsatz keine Aktivität");
    assert.deepEqual(Object.keys(stille.wochenmaske), []);
    assert.equal(stille.aktiveKinder, 0);
    // die Aufgaben zählt Stufe 1 wie die Berechnung über classCtx (zugewiesen: Runde zur Zuweisung, frei: der Rest), im selben Zeitraum
    const range = resolveRange({ zeitraum: "frei", von: vor(364) }, heute);
    const schwer = berechneSchuleKlasse(classCtx(w.db, catalog, [], w.k.a), range, { fach: FACH, iservKey: null, jahrgang: 5 });
    assert.deepEqual(a.aufgaben, { zugewiesen: 6, frei: 30 });
    assert.deepEqual(a.aufgaben, schwer.aufgaben, "Stufe 1 und Stufe 2 zählen dieselben Aufgaben");
    assert.equal(a.aktiveKinder, schwer.aktiveKinder);
    assert.equal(a.aktiveKinder, 5);
    // die letzten 28 Tage: k1, k2 (Montag der letzten Woche), k4 und k5 (vor 20 Tagen), nicht k6 (vor 300 Tagen)
    assert.equal(a.aktiv28!.length, 4);
    assert.ok(!a.aktiv28!.includes(opakerSchluessel(FACH, w.ids.k6!)));
    assert.ok(!a.aktiv28!.includes(opakerSchluessel(FACH, w.ids.k3!)));
  } finally { w.close(); }
});

test("Stufe 1: Wochenmasken und Übungstage je Kind stehen in der Woche des Tages, Monate und Rekorde stimmen", async () => {
  const w = welt();
  try {
    befuelle(w);
    const s = await sql(w);
    const a = s.klassen.find((k) => k.imEinsatz)!;
    const wa = s.wochenAb!;
    assert.equal(montag(wa), wa, "die erste Spalte ist ein Montag");
    const maske = (id: string) => a.wochenmaske[opakerSchluessel(FACH, id)]!;
    assert.equal(maske(w.ids.k1!)[wochenIndex(wa, heute)], true);
    assert.equal(maske(w.ids.k2!)[wochenIndex(wa, plusTage(montag(heute), -7))], true);
    assert.equal(maske(w.ids.k2!)[wochenIndex(wa, heute)], false);
    assert.equal(maske(w.ids.k6!)[wochenIndex(wa, vor(300))], true);
    assert.equal(Object.keys(a.wochenmaske).length, 5, "k3 hat nie geübt und steht nicht in den Masken");
    // Übungstage ohne Spiele: k1 an zwei Tagen (heute und gestern), höchstens zwei in einer Woche
    const u = a.uebungstage![opakerSchluessel(FACH, w.ids.k1!)]!;
    assert.equal(u.reduce((n, x) => n + x, 0), 2);
    // Monate: der aktuelle Monat hat aktive Kinder, jeder Monat bis heute steht in der Liste
    const monate = s.monate!;
    assert.equal(monate.at(-1)!.monat, heute.slice(0, 7));
    assert.ok(monate.at(-1)!.aktiveKinder >= 1);
    assert.ok(monate.length <= 13);
    assert.deepEqual(monate.map((m) => m.monat), [...monate.map((m) => m.monat)].sort());
    assert.equal(s.rekorde!.runden >= 0, true);
  } finally { w.close(); }
});

test("Stufe 1: Wochenvergleich (diese Woche gegen die letzte Schulwoche), Frist-Anteil für V1, Lehrkräfte der Zuweisungen nur als Schlüssel", async () => {
  const w = welt();
  try {
    befuelle(w);
    const s = await sql(w);
    const k = (id: string) => opakerSchluessel(FACH, id);
    const woche = s.woche!;
    assert.equal(woche.diese.von, montag(heute));
    assert.equal(woche.diese.bis, heute);
    assert.ok(woche.diese.aktive.includes(k(w.ids.k1!)));
    assert.ok(!woche.diese.aktive.includes(k(w.ids.k5!)));
    assert.ok(woche.vorher, "mit Vergleichswoche");
    assert.equal(woche.vorher!.von, plusTage(montag(heute), -7));
    assert.ok(woche.vorher!.aktive.includes(k(w.ids.k2!)));
    assert.ok(!woche.vorher!.aktive.includes(k(w.ids.k4!)));
    assert.equal((await sql(w, false)).woche!.vorher, null, "ohne Vergleichswoche kein Vorher-Fenster");
    // V1: Aufgaben in den 2 Tagen vor der Frist (vor 3 Tagen, also die Tage 4 und 5 davor): nur die Runde von k4
    const a = s.klassen.find((x) => x.imEinsatz)!;
    assert.deepEqual(a.fristAufgaben, { vorFrist: 6, gesamt: 36 });
    assert.equal(s.klassen.find((x) => !x.imEinsatz)!.fristAufgaben ?? null, null);
    // Lehrkraft der Zuweisung: nur ein opaker Schlüssel, nie die users.id
    assert.deepEqual(s.lehrkraefte, [k(w.lehrkraft)]);
  } finally { w.close(); }
});

test("Stufe 1: nirgends Namen oder users.id, auch nicht in den Schlüsseln der Mengen", async () => {
  const w = welt();
  try {
    befuelle(w);
    const s = await sql(w);
    const text = JSON.stringify(s);
    for (const id of [...Object.values(w.ids), ...w.stille, w.lehrkraft]) assert.ok(!text.includes(id), "keine users.id");
    // Klassennamen stehen seit dem Klassennamen-Rückfall an den Klassen (keine Personendaten), sonst nirgends ein Name
    const ohneKlassenNamen = JSON.stringify({ ...s, klassen: s.klassen.map(({ name: _name, ...k }) => k) });
    for (const name of ["k1", "k2", "s1", "Klasse 5a", "Klasse 6a"]) assert.ok(!ohneKlassenNamen.includes(`"${name}"`), `kein Name ${name}`);
    assert.doesNotMatch(ohneKlassenNamen, /"name"/);
  } finally { w.close(); }
});

test("Stufe 1: results wird je Kind über den Index (user_id, created_at) gelesen, kein Scan über das ganze Fach", () => {
  const w = welt();
  try {
    const plan = all<{ detail: string }>(w.db, `EXPLAIN QUERY PLAN SELECT date(created_at, 'localtime') AS tag, SUM(total) FROM results WHERE user_id = ? AND created_at >= ? GROUP BY tag`, w.ids.k1, "2026-01-01").map((z) => z.detail).join(" | ");
    assert.match(plan, /USING (COVERING )?INDEX/i);
    assert.doesNotMatch(plan, /SCAN results(?! USING)/i, plan);
  } finally { w.close(); }
});

test("Kleine Gruppe unter 5 Kindern: Woche und Monate zählen dieselben Kinder wie der Verlauf, der Unterschied verrät sie nicht", async () => {
  const w = welt();
  try {
    befuelle(w);
    // Klasse 7a mit zwei übenden Kindern: als Zelle zu klein, entfällt im Verlauf
    for (const sub of ["r1", "r2"]) {
      const id = provisionUser(w.db, { sub, name: sub, groups: { "3": { id: 3, uuid: "u7a", act: "klasse.7a", name: "Klasse 7a" } } }, options).user.id;
      runde(w.db, id, heute);
    }
    run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, created_by, created_at) SELECT 'as7', id, 'block', 'a', 1, 6, ?, ? FROM classes WHERE name = 'Klasse 7a'", w.lehrkraft, new Date().toISOString());
    const s = await sql(w);
    assert.equal(s.klassenZahl?.imEinsatz, 2);
    const i = wochenIndex(s.wochenAb!, heute);
    const verlauf = new Set(s.klassen.flatMap((k) => Object.entries(k.wochenmaske).filter(([, m]) => m[i]).map(([key]) => key)));
    assert.deepEqual(new Set(s.woche!.diese.aktive), verlauf);
    assert.ok(s.monate!.at(-1)!.aktiveKinder <= 5);
  } finally { w.close(); }
});
