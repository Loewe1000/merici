// Kennzahlen eines Fachs (Paket 10b, kennzahlen/fach.ts mit der Fassade apps/<app>/server/kennzahlen-quelle.ts): berechneKlasse stimmt mit
// buildStudents überein (Aufgaben, sicher, Hausaufgaben), Liste und Klasse geben dasselbe, Kurs-Level und Spiele gehen nie in die
// Aufgabensumme, Fach im Einsatz, aktive Tage aus den Hooks der Aktivitäten.
// npx tsx --test ../../packages/kern/server/tests/mit-app/kennzahlen-fach.test.ts   (in einer App)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildCatalog } from "@app/server/blocks.ts";
import { DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { all, get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { buildStudents, classCtx, kidCtx, listCtx, resolveRange } from "@app/server/lernstand.ts";
import { ALL_CHAPTERS } from "@app/src/shared/lernstand.ts";
import "@app/server/kennzahlen.app.ts";
import { fuehreKlasseZusammen, kalenderAusFerien } from "../../kennzahlen/zusammenfuehren.ts";
import { berechneKind, berechneKlasse, berechneListe, berechneSchule, berechneSchuleKlasse, einsatzBeginn, fachGenutzt, opakerSchluessel } from "../../kennzahlen/fach.ts";
import { kennzahlenQuellen } from "../../kennzahlen/quelle.ts";
import { MIN_ZELLE } from "../../../src/shared/kennzahlen.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b", "c"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));
const G5A = { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" };
const G5B = { id: 2, uuid: "u5b", act: "klasse.5b", name: "Klasse 5b" };
const FACH = "testfach";

function welt() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kennzahlen-fach-"));
  const db: Db = openDatabase(path.join(dir, "test.sqlite"));
  const kind = (sub: string, groups: Record<string, typeof G5A>) => provisionUser(db, { sub, name: sub, groups }, options).user.id;
  const teacher = provisionUser(db, { sub: "t", name: "t", roles: ["Lehrer"], groups: { "1": G5A, "2": G5B } }, options).user.id;
  const ids = { anna: kind("anna", { "1": G5A }), ben: kind("ben", { "1": G5A }), cleo: kind("cleo", { "1": G5A }), dora: kind("dora", { "2": G5B }) };
  const klasse = (name: string) => get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", name)!.id;
  return { dir, db, ids, teacher, k: { a: klasse("Klasse 5a"), b: klasse("Klasse 5b") }, close: () => { db.close(); fs.rmSync(dir, { recursive: true, force: true }); } };
}

const tageZurueck = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
const runde = (db: Db, user: string, block_: string, at: string, opt: { korrekt?: number; gesamt?: number; zuweisung?: string | null } = {}) => {
  const korrekt = opt.korrekt ?? 5;
  const gesamt = opt.gesamt ?? 6;
  run(db, "INSERT INTO results (user_id, kind, block_id, level, assignment_id, correct, total, score, created_at, items_json) VALUES (?, 'block', ?, 2, ?, ?, ?, 80, ?, ?)",
    user, block_, opt.zuweisung ?? null, korrekt, gesamt, at,
    JSON.stringify(Array.from({ length: gesamt }, (_, i) => ({ blockId: block_, level: 2, outcome: i < korrekt ? "first" : "wrong" }))));
};
const zuweisung = (db: Db, id: string, klasse: string, block_: string, lehrkraft: string, frist: string) =>
  run(db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, created_by, created_at) VALUES (?, ?, 'block', ?, 1, 6, ?, ?, ?)", id, klasse, block_, frist, lehrkraft, new Date().toISOString());

function befuelle(w: ReturnType<typeof welt>) {
  const heute = new Date().toLocaleDateString("sv-SE");
  const frist = new Date(Date.now() + 5 * 86_400_000).toLocaleDateString("sv-SE");
  const vorbei = new Date(Date.now() - 4 * 86_400_000).toLocaleDateString("sv-SE");
  zuweisung(w.db, "h1", w.k.a, "a", w.teacher, frist);
  zuweisung(w.db, "h2", w.k.a, "b", w.teacher, vorbei);
  // Anna: eine Runde zur Zuweisung, eine freie, an zwei Tagen. Ben: nur frei. Cleo: nichts. Dora: andere Klasse
  runde(w.db, w.ids.anna, "a", tageZurueck(1), { zuweisung: "h1" });
  runde(w.db, w.ids.anna, "b", tageZurueck(2), { korrekt: 3, gesamt: 4 });
  runde(w.db, w.ids.ben, "c", tageZurueck(1), { korrekt: 6, gesamt: 6 });
  runde(w.db, w.ids.dora, "c", tageZurueck(3));
  run(w.db, "INSERT INTO block_states (user_id, block_id, level, mastered, mastered_at) VALUES (?, 'c', 2, 1, ?)", w.ids.ben, tageZurueck(1));
  return { heute, range: resolveRange({ zeitraum: "jahr" }, heute) };
}

test("berechneKlasse stimmt mit buildStudents überein (Aufgaben, sicher, geübt, Hausaufgaben), Aufgaben getrennt nach Zuweisung und frei", () => {
  const w = welt();
  try {
    const { range, heute } = befuelle(w);
    const ctx = classCtx(w.db, catalog, [], w.k.a);
    const liste = buildStudents(ctx, range, ALL_CHAPTERS).students;
    const klasse = berechneKlasse(ctx, range, { fach: FACH, gruppenKey: "uuid:u5a" });
    assert.equal(klasse.kinder.length, liste.length);
    assert.equal(klasse.gruppenKey, "uuid:u5a");
    for (const zeile of liste) {
      const kind = klasse.kinder.find((k) => k.kindId === zeile.id)!;
      const z = kind.kennzahlen;
      assert.equal(kind.name, zeile.name);
      assert.equal(z.aufgaben.zugewiesen + z.aufgaben.frei, zeile.tasks, `Aufgaben von ${zeile.name}`);
      assert.equal(z.themen.sicher, zeile.sure, `sicher von ${zeile.name}`);
      assert.equal(z.themen.geuebt, zeile.practiced, `geübt von ${zeile.name}`);
      assert.equal(z.themen.geuebt + z.themen.offen, zeile.total);
      assert.deepEqual(z.hausaufgaben, {
        faellig: zeile.homework.onTime + zeile.homework.late + zeile.homework.missed, puenktlich: zeile.homework.onTime, spaet: zeile.homework.late, versaeumt: zeile.homework.missed, laufend: zeile.homework.running,
        naechsteFrist: z.hausaufgaben.naechsteFrist,
      }, `Hausaufgaben von ${zeile.name}`);
      assert.equal(z.lerneinheiten.aufgaben, zeile.tasks);
      assert.equal(z.lerneinheiten.kursLevel, 0);
    }
    const anna = klasse.kinder.find((k) => k.kindId === w.ids.anna)!.kennzahlen;
    assert.deepEqual(anna.aufgaben, { zugewiesen: 6, frei: 4 }, "die Runde zur Zuweisung zählt als zugewiesen");
    assert.equal(anna.aktiveTage, 2);
    assert.equal(anna.runden, 2);
    assert.equal(anna.ohneHilfe, 5 + 3);
    assert.equal(anna.richtig, 8);
    assert.equal(anna.zugewieseneEinheiten, 2);
    assert.equal(anna.hausaufgaben.faellig, 1, "h2 ist fällig, versäumt");
    assert.equal(anna.hausaufgaben.versaeumt, 1);
    const benHa = klasse.kinder.find((k) => k.kindId === w.ids.ben)!.kennzahlen.hausaufgaben;
    assert.equal(benHa.laufend, 1, "h1 läuft noch");
    assert.ok(benHa.naechsteFrist && benHa.naechsteFrist > heute, "nächste Frist liegt in der Zukunft");
    assert.equal(klasse.kinder.find((k) => k.kindId === w.ids.ben)!.kennzahlen.themen.sicher >= 0, true);
    assert.equal(klasse.kinder.find((k) => k.kindId === w.ids.cleo)!.kennzahlen.aktiveTage, 0);
    assert.equal(klasse.kinder.find((k) => k.kindId === w.ids.cleo)!.kennzahlen.letzteAktivitaet, null);
    assert.ok(klasse.genutzt.genutzt, "Zuweisungen vorhanden: Fach im Einsatz");
    assert.equal(klasse.verknuepfungsgrad, null, "ohne Konto-Zuordnung nicht ermittelt");
  } finally { w.close(); }
});

test("Hausaufgaben: heute fällige, noch offene senken keine Quote; die letzten 4 Wochen stehen getrennt vom Schuljahr", () => {
  const w = welt();
  try {
    const tag = (n: number) => new Date(Date.now() - n * 86_400_000).toLocaleDateString("sv-SE");
    const range = { from: tag(100), to: tag(0) };
    zuweisung(w.db, "heute", w.k.a, "a", w.teacher, tag(0));
    zuweisung(w.db, "neu", w.k.a, "b", w.teacher, tag(4));
    zuweisung(w.db, "grenze", w.k.a, "b", w.teacher, tag(27));
    zuweisung(w.db, "alt", w.k.a, "c", w.teacher, tag(40));
    runde(w.db, w.ids.anna, "b", tageZurueck(5), { zuweisung: "neu", korrekt: 6, gesamt: 6 });
    const klasse = berechneKlasse(classCtx(w.db, catalog, [], w.k.a), range, { fach: FACH });
    const anna = klasse.kinder.find((k) => k.kindId === w.ids.anna)!.kennzahlen;
    const { naechsteFrist, ...zahlen } = anna.hausaufgaben;
    assert.deepEqual(zahlen, { faellig: 3, puenktlich: 1, spaet: 0, versaeumt: 2, laufend: 1 }, "„heute“ läuft noch");
    assert.equal(naechsteFrist, tag(0));
    assert.deepEqual(anna.hausaufgaben4Wochen, { faellig: 2, versaeumt: 1 }, "ohne „alt“ und ohne „heute“");
    // dieselbe Quote in der Zusammenfassung der Klasse und in den Schulzahlen
    const kinder = klasse.kinder.filter((k) => k.kindId === w.ids.anna);
    const gesamt = fuehreKlasseZusammen({
      gruppenKey: "g", name: "5a", jahrgang: 5, heute: tag(0), stand: 1, kalender: kalenderAusFerien([]),
      teile: [{ fach: FACH, status: "ok", genutzt: { genutzt: true, zuweisungen: 4, kinderMitAktivitaet: 1 }, kinder, nichtUeberIserv: 0 }],
    });
    assert.equal(gesamt.zusammenfassung[0]!.hausaufgabenPuenktlich, 1 / 3);
    const schule = berechneSchuleKlasse(classCtx(w.db, catalog, [], w.k.a), range, { fach: FACH, iservKey: null, jahrgang: 5 });
    assert.deepEqual(schule.haKind![opakerSchluessel(FACH, w.ids.anna)], [3, 1, 0, 2]);
  } finally { w.close(); }
});

test("berechneListe (listCtx) gibt je Kind dasselbe wie berechneKlasse; personIds und Verknüpfungsgrad kommen vom Aufrufer", () => {
  const w = welt();
  try {
    const { range } = befuelle(w);
    const klasse = berechneKlasse(classCtx(w.db, catalog, [], w.k.a), range, { fach: FACH });
    const kontexte = listCtx(w.db, catalog, [], [w.ids.anna, w.ids.ben, w.ids.cleo]);
    const liste = berechneListe(w.db, kontexte, range, { fach: FACH, personIds: new Map([[w.ids.anna, "p-anna"]]) });
    assert.equal(liste.length, 3);
    for (const k of liste) {
      const aus = klasse.kinder.find((x) => x.kindId === k.kindId)!;
      // Anmeldung und Name kommen im listCtx und im classCtx gleich aus der Datenbank bzw. dem Kontext
      assert.deepEqual(k.kennzahlen, aus.kennzahlen, `Kennzahlen von ${k.name}`);
    }
    assert.equal(liste.find((k) => k.kindId === w.ids.anna)!.personId, "p-anna");
    assert.equal(liste.find((k) => k.kindId === w.ids.ben)!.personId, null);
    const mitKonto = berechneKlasse(classCtx(w.db, catalog, [], w.k.a), range, { fach: FACH, personIds: new Map([[w.ids.anna, "p1"], [w.ids.ben, "p2"]]) });
    assert.equal(mitKonto.verknuepfungsgrad, 2 / 3);
    // ein einzelnes Kind über kidCtx
    const einzel = berechneKind(kidCtx(w.db, catalog, [], { id: w.ids.anna, name: "anna" }), w.ids.anna, range, { fach: FACH });
    assert.deepEqual(einzel, klasse.kinder.find((k) => k.kindId === w.ids.anna)!.kennzahlen);
  } finally { w.close(); }
});

test("Kurs-Level und Spiele gehen nie in die Aufgabensumme; ihre Tage zählen als aktive Tage (Hooks aktivTageSql)", async () => {
  const w = welt();
  try {
    const { range } = befuelle(w);
    const vorher = berechneKlasse(classCtx(w.db, catalog, [], w.k.a), range, { fach: FACH }).kinder.find((k) => k.kindId === w.ids.cleo)!.kennzahlen;
    assert.equal(vorher.aktivitaet.tage, 0);
    const hatSpiele = kennzahlenQuellen().some((q) => q.id === "spiele");
    const hatKurse = kennzahlenQuellen().some((q) => q.id === "kurse");
    assert.equal(hatSpiele !== hatKurse, true, "jede App trägt genau eine Art Zusatz ein (Spiele oder Kurse)");
    if (hatSpiele) {
      w.db.exec(`CREATE TABLE IF NOT EXISTS game_results (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, game TEXT NOT NULL, variant TEXT NOT NULL,
        mode TEXT NOT NULL CHECK (mode IN ('app', 'zwei')), level INTEGER, won INTEGER NOT NULL, created_at TEXT NOT NULL)`);
      for (let i = 0; i < 3; i++) run(w.db, "INSERT INTO game_results (id, user_id, game, variant, mode, level, won, created_at) VALUES (?, ?, 'x', 'v', 'app', NULL, 1, ?)", `g${i}`, w.ids.cleo, tageZurueck(i < 2 ? 1 : 2));
    } else {
      const { TASK_BY_ID } = await import("@schule/kurse/server/course-teacher-catalog.ts");
      const [taskId, task] = [...TASK_BY_ID.entries()][0]!;
      run(w.db, "INSERT INTO course_progress (user_id, task_id, version, completed_at, attempts, hint_level_max) VALUES (?, ?, ?, ?, 2, 0)", w.ids.cleo, taskId, task.version ?? 1, tageZurueck(1));
      run(w.db, `INSERT INTO course_attempts (id, user_id, task_id, version, language, source, status, diagnostics_json, evaluation_json, hint_level, created_at)
        VALUES ('at1', ?, ?, ?, 'sim', '', 'success', '[]', '{}', 0, ?)`, w.ids.cleo, taskId, task.version ?? 1, tageZurueck(2));
    }
    const nachher = berechneKlasse(classCtx(w.db, catalog, [], w.k.a), range, { fach: FACH }).kinder.find((k) => k.kindId === w.ids.cleo)!.kennzahlen;
    assert.deepEqual(nachher.aufgaben, { zugewiesen: 0, frei: 0 }, "keine Aufgaben aus Spielen oder Kurs-Leveln");
    assert.equal(nachher.lerneinheiten.aufgaben, 0);
    assert.equal(nachher.aktiveTage, 0, "Übungstage bleiben wie in der Fach-Ansicht");
    assert.ok(nachher.aktivitaet.tage >= 1, "Spieltage oder Kurs-Abgaben zählen als aktive Tage");
    assert.ok(nachher.aktivitaet.letzterTag);
    if (hatSpiele) { assert.deepEqual(nachher.spiele, { gespielt: 3, spieltage: 2 }); assert.equal(nachher.kurse, undefined); assert.equal(nachher.lerneinheiten.kursLevel, 0); }
    else { assert.equal(nachher.lerneinheiten.kursLevel, 1, "Kurs-Level getrennt ausgewiesen"); assert.equal(nachher.kurse?.levelGeloest, 1); assert.equal(nachher.spiele, undefined); }
    // fremde Kinder bleiben unberührt
    const ben = berechneKlasse(classCtx(w.db, catalog, [], w.k.a), range, { fach: FACH }).kinder.find((k) => k.kindId === w.ids.ben)!.kennzahlen;
    assert.equal(ben.spiele, undefined);
    assert.equal(ben.kurse, undefined);
  } finally { w.close(); }
});

test("Fach im Einsatz: Zuweisung oder drei Kinder mit Runde in den letzten 8 Schulwochen, nicht die bloße Fach-Klasse", () => {
  const w = welt();
  try {
    const leer = fachGenutzt(w.db, w.k.a);
    assert.deepEqual(leer, { genutzt: false, zuweisungen: 0, kinderMitAktivitaet: 0 }, "die Klasse existiert, aber nichts ist passiert");
    runde(w.db, w.ids.anna, "a", tageZurueck(2));
    runde(w.db, w.ids.ben, "a", tageZurueck(2));
    assert.equal(fachGenutzt(w.db, w.k.a).genutzt, false, "zwei Kinder genügen nicht");
    runde(w.db, w.ids.cleo, "a", tageZurueck(2));
    assert.deepEqual(fachGenutzt(w.db, w.k.a), { genutzt: true, zuweisungen: 0, kinderMitAktivitaet: 3 });
    assert.equal(fachGenutzt(w.db, w.k.b).genutzt, false, "andere Klasse");
    zuweisung(w.db, "z1", w.k.b, "a", w.teacher, "2099-01-01");
    assert.equal(fachGenutzt(w.db, w.k.b).genutzt, true);
    // eine alte Zuweisung (vor den 8 Schulwochen) zählt nicht
    run(w.db, "UPDATE assignments SET created_at = ? WHERE id = 'z1'", tageZurueck(150));
    assert.equal(fachGenutzt(w.db, w.k.b).genutzt, false);
    const beginn = einsatzBeginn("2026-12-14");
    assert.equal(beginn, "2026-10-26", "acht Schulwochen: 14.12. bis 26.10.");
    assert.equal(einsatzBeginn("2026-12-14", 1), "2026-12-14");
  } finally { w.close(); }
});

test("Schulzahlen: Teilauftrag je Fach-Klasse ohne Namen, opake Schlüssel, Zellen unter 5 Kindern nicht einzeln", () => {
  const w = welt();
  try {
    const { range } = befuelle(w);
    const teil = berechneSchuleKlasse(classCtx(w.db, catalog, [], w.k.a), range, { fach: FACH, iservKey: "uuid:u5a", jahrgang: 5 });
    assert.equal(teil.kinder, 3);
    assert.equal(teil.aktiveKinder, 2);
    assert.deepEqual(teil.aufgaben, { zugewiesen: 6, frei: 10 });
    assert.equal(Object.keys(teil.wochenmaske).length, 3);
    for (const schluessel of Object.keys(teil.wochenmaske)) {
      assert.match(schluessel, /^[0-9a-f]{16}$/);
      assert.ok(!Object.values(w.ids).includes(schluessel), "nicht die users.id");
    }
    assert.ok(Object.keys(teil.wochenmaske).includes(opakerSchluessel(FACH, w.ids.anna)));
    assert.notEqual(opakerSchluessel(FACH, w.ids.anna), opakerSchluessel("anderes", w.ids.anna), "je Fach ein anderer Schlüssel");
    const json = JSON.stringify(teil);
    for (const name of ["anna", "ben", "cleo"]) assert.ok(!json.includes(`"${name}"`), `kein Name ${name} in den Schulzahlen`);
    for (const id of Object.values(w.ids)) assert.ok(!json.includes(id), "keine users.id in den Schulzahlen");
    // 3 Kinder sind unter MIN_ZELLE: allein ausgelassen, mit einer zweiten kleinen Klasse zusammengefasst
    assert.ok(teil.kinder < MIN_ZELLE);
    const teilB = berechneSchuleKlasse(classCtx(w.db, catalog, [], w.k.b), range, { fach: FACH, iservKey: "uuid:u5b", jahrgang: 5 });
    assert.equal(berechneSchule(FACH, range, [teil]).klassen.length, 0);
    const zusammen = berechneSchule(FACH, range, [teil, teilB]);
    assert.equal(zusammen.klassen.length, 0, "3 und 1 Kinder ergeben nur 4: bleibt unter der Grenze und entfällt");
    assert.equal(all(w.db, "SELECT 1 FROM users").length > 0, true);
  } finally { w.close(); }
});
