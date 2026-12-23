// Werkzeug merici-daten (kern/server/merge): Einzeldateien der Fächer verlustfrei in die Gesamtdatei und zurück.
// Testdaten entstehen mit dem echten openDatabase jeder App (merge-fixture.ts), alles liegt noch im -wal (Hauptdatei fast leer).
// npx tsx --test packages/kern/server/tests/merge.test.ts

import { test, before } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { dateiStand, kopiere, verschiebe } from "../merge/dateien.ts";
import { FAECHER } from "../merge/faecher.ts";
import { objekte, tabellenHash } from "../merge/kopieren.ts";
import { KONTO_TABELLEN } from "../konto/schema.ts";
import { fachHeraus, inventarGesamt, vergleicheMitQuellen, zusammenfuehren } from "../merge/zusammenfuehren.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const TSX = path.join(ROOT, "node_modules/.bin/tsx");
const { startentscheidung } = (await import(path.join(ROOT, "apps/merici-alle/startentscheidung.mjs"))) as {
  startentscheidung: (dir: string, env?: Record<string, string>) => { art: string; grund?: string; hinweise: string[] };
};
const ENV = Object.fromEntries(FAECHER.map((f) => [`${f.fach.toUpperCase()}__SESSION_SECRET`, `geheim-${f.fach}`]));
const tmp = (name: string) => fs.mkdtempSync(path.join(os.tmpdir(), `merici-merge-${name}-`));

/** Vorrat: vier Einzeldateien je App, einmal erzeugt, für jeden Test kopiert */
let VORRAT = "";
before(() => {
  VORRAT = tmp("vorrat");
  for (const f of FAECHER) {
    const r = spawnSync(TSX, [path.join(ROOT, "packages/kern/server/tests/merge-fixture.ts"), path.join(VORRAT, f.datei), f.aiSalz], {
      cwd: path.join(ROOT, "apps", f.app),
      env: { ...process.env, SECRET: `geheim-${f.fach}`, MERICI_TEST_PRAEFIX: "" },
      encoding: "utf8",
    });
    assert.equal(r.status, 0, `${f.fach}: ${r.stderr}`);
    assert.ok(fs.existsSync(path.join(VORRAT, f.datei + "-wal")), "Testdaten sollen im -wal liegen");
  }
});

function ordnerMitVorrat(name: string, nur?: string[]): string {
  const dir = tmp(name);
  for (const f of FAECHER) if (!nur || nur.includes(f.fach)) kopiere(path.join(VORRAT, f.datei), path.join(dir, f.datei));
  return dir;
}
const arbeitsordnerIn = (dir: string) => fs.readdirSync(dir).filter((n) => n.startsWith(".migration-laufend"));
const staende = (dir: string) => Object.fromEntries(FAECHER.map((f) => [f.fach, dateiStand(path.join(dir, f.datei))]));

/** Inhalt einer Einzeldatei je Tabelle (über eine Kopie, das Original bleibt unberührt) */
function hashesEinzel(datei: string): Record<string, string> {
  const dir = tmp("lesen");
  const k = path.join(dir, "k.sqlite");
  kopiere(datei, k);
  const db = new DatabaseSync(k);
  const out: Record<string, string> = {};
  for (const o of objekte(db, "main")) {
    if (o.type === "table") {
      const h = tabellenHash(db, "main", o.name);
      out[`T ${o.name}`] = `${h.zeilen}:${h.sha256}`;
    }
    out[`S ${o.type} ${o.name}`] = o.sql ?? "";
  }
  if (db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'sqlite_sequence'").get())
    for (const r of db.prepare("SELECT name, seq FROM sqlite_sequence").all() as { name: string; seq: number }[]) out[`Q ${r.name}`] = String(r.seq);
  db.close();
  return out;
}

test("alle Fächer: zusammenführen, Originale unberührt, zurück Hash-gleich mit dem Original", () => {
  const dir = ordnerMitVorrat("rund");
  const vorher = staende(dir);
  const bericht = zusammenfuehren({ ordner: dir, env: ENV });
  assert.deepEqual(staende(dir), vorher, "Originale (Hauptdatei und -wal) byte-gleich");
  assert.equal(bericht.faecher.length, FAECHER.length);
  for (const f of bericht.faecher) {
    assert.ok(f.tabellen > 50 && f.zeilen > 100, `${f.fach}: ${f.tabellen} Tabellen, ${f.zeilen} Zeilen`);
    assert.ok(f.geheimnis.ok && f.geheimnis.geprueft.length >= 2, `${f.fach}: Geheimnisprobe`);
  }
  const ziel = path.join(dir, "merici.sqlite");
  const inv = inventarGesamt(ziel);
  assert.equal(inv.marke, true);
  assert.equal(inv.layout, 2);
  assert.deepEqual(inv.fremd, []);
  assert.ok(fs.existsSync(path.join(dir, "merici-migration-bericht.json")));
  assert.deepEqual(arbeitsordnerIn(dir), [], "Arbeitsordner aufgeräumt");
  // der Bericht enthält keine Inhalte, nur Zahlen und Hashes
  assert.doesNotMatch(fs.readFileSync(path.join(dir, "merici-migration-bericht.json"), "utf8"), /geheim-|sk-test|wert-/);

  for (const f of FAECHER) {
    const zurueck = path.join(dir, `zurueck-${f.datei}`);
    fachHeraus(ziel, f.fach, zurueck);
    assert.deepEqual(hashesEinzel(zurueck), hashesEinzel(path.join(dir, f.datei)), `${f.fach}: Rückweg gleich (Daten, Struktur, sqlite_sequence)`);
  }
});

test("jede App öffnet die Gesamtdatei mit ihrem echten openDatabase und sieht alle Zeilen", () => {
  const dir = ordnerMitVorrat("app");
  const bericht = zusammenfuehren({ ordner: dir, env: ENV });
  const ziel = path.join(dir, "merici.sqlite");
  for (const f of FAECHER) {
    const r = spawnSync(TSX, [path.join(ROOT, "packages/kern/server/tests/merge-app-probe.ts"), ziel], {
      cwd: path.join(ROOT, "apps", f.app),
      env: { ...process.env, MERICI_TEST_PRAEFIX: "", MERICI_FACH: "", SESSION_SECRET: `geheim-${f.fach}` },
      encoding: "utf8",
    });
    assert.equal(r.status, 0, `${f.fach}: ${r.stderr}`);
    const probe = JSON.parse(r.stdout.trim().split("\n").pop()!) as { art: string; zeilen: Record<string, number>; fk: number };
    assert.equal(probe.art, "FachDatabase", `${f.fach}: Namensraum aktiv`);
    const fb = bericht.faecher.find((x) => x.fach === f.fach)!;
    for (const t of fb.tabellenNachweis) {
      // meta darf beim Öffnen Einträge bekommen (Schema-Schritte merken sich ihren Stand); alles andere bleibt gleich
      if (t.tabelle === "meta") assert.ok(probe.zeilen.meta >= t.zeilen);
      else assert.equal(probe.zeilen[t.tabelle], t.zeilen, `${f.fach}.${t.tabelle}`);
    }
    assert.equal(probe.fk, fb.fremdschluesselAltlasten, `${f.fach}: foreign_key_check sieht nur die eigenen Altlasten`);
  }
  // nach dem Öffnen durch alle Fächer: keine Tabelle ohne Präfix entstanden
  assert.deepEqual(inventarGesamt(ziel).fremd, []);
});

// Rückweg-Test für das spätere gemeinsame Konto (Plan einheitliche Anmeldung, 4.4, 3.8): Die Konto-Schicht legt in der Gesamtdatei
// konto__*-Tabellen und neue Spalten in oidc_flows an. Ein älteres Image (der Stand ohne Konto, hier der aktuelle Code) muss eine
// solche Datei öffnen, sichern und mit „zurueck“ in Einzeldateien zerlegen können, sonst braucht es ein Zwischen-Image.
test("Gesamtdatei mit konto__x und erweitertem oidc_flows: jede App startet darauf, Sicherung klappt, zurueck liefert die Fach-Daten gleich", () => {
  const dir = ordnerMitVorrat("konto");
  zusammenfuehren({ ordner: dir, env: ENV });
  const ziel = path.join(dir, "merici.sqlite");
  /** Inhalt eines Fachs aus der Gesamtdatei als Einzeldatei, je Tabelle gehasht; ohne meta (Schema-Schritte schreiben beim Öffnen) und oidc_flows (bekommt Spalten) */
  const fachStand = (gesamt: string, fach: string) => {
    const out = path.join(tmp("stand"), `${fach}.sqlite`);
    fachHeraus(gesamt, fach, out);
    const h = hashesEinzel(out);
    for (const k of Object.keys(h)) if (/ (meta|oidc_flows)$/.test(k) || /^S \w+ oidc_flows/.test(k)) delete h[k];
    return { out, h };
  };
  const vorher = Object.fromEntries(FAECHER.map((f) => [f.fach, fachStand(ziel, f.fach).h]));
  // Sicherheitszeile: Die Filter oben löschen per Regex. Ändert hashesEinzel sein Schlüsselformat, bliebe der Vergleich leer und der Test grün.
  for (const f of FAECHER) assert.ok(Object.keys(vorher[f.fach]).length > 100, `${f.fach}: der Vergleich ist nicht leer gelaufen (nach dem Filtern ${Object.keys(vorher[f.fach]).length} Einträge)`);

  // so sieht die Datei nach dem Einschalten der Konto-Schicht aus (Namen der neuen Spalten frei gewählt, es zählt: Spalten kommen hinzu)
  const neueSpalten = ["ruecksprung_fach", "erwartete_person", "stille_marke"];
  const g = new DatabaseSync(ziel);
  g.exec("CREATE TABLE konto__x (id INTEGER PRIMARY KEY, wert TEXT NOT NULL); INSERT INTO konto__x (wert) VALUES ('a'), ('b')");
  for (const f of FAECHER) for (const sp of neueSpalten) g.exec(`ALTER TABLE ${f.fach}__oidc_flows ADD COLUMN ${sp} TEXT`);
  g.close();

  // Fach starten: der echte openDatabase jeder App (Namensraum aktiv, Schema-Schritte laufen, die Konto-Tabelle bleibt unsichtbar)
  for (const f of FAECHER) {
    const r = spawnSync(TSX, [path.join(ROOT, "packages/kern/server/tests/merge-app-probe.ts"), ziel], {
      cwd: path.join(ROOT, "apps", f.app),
      env: { ...process.env, MERICI_TEST_PRAEFIX: "", MERICI_FACH: "", SESSION_SECRET: `geheim-${f.fach}` },
      encoding: "utf8",
    });
    assert.equal(r.status, 0, `${f.fach}: ${r.stderr}`);
    const probe = JSON.parse(r.stdout.trim().split("\n").pop()!) as { art: string; zeilen: Record<string, number>; fk: number };
    assert.equal(probe.art, "FachDatabase", `${f.fach}: Namensraum aktiv`);
    assert.ok(!("konto__x" in probe.zeilen) && !("x" in probe.zeilen), `${f.fach}: sieht die Konto-Tabelle nicht`);
  }
  const inv = inventarGesamt(ziel);
  assert.deepEqual(inv.konto, ["konto__x"]);
  assert.deepEqual(inv.fremd, [], "konto__* ist nicht „fremd“, und das Öffnen hat keine Tabelle ohne Präfix angelegt");

  // der Verteiler startet auf dieser Datei ganz normal (Plan 3.8: „Start mit konto__-Tabellen gibt art: starten“), konto__ ist weder „fremd“ noch Anlass zur Migration
  const entscheidung = startentscheidung(dir, ENV);
  assert.equal(entscheidung.art, "starten", entscheidung.grund ?? "");

  // sichern (merici-daten) und die Sicherung prüfen
  const sicherung = path.join(dir, "backups", "gesichert.sqlite");
  const s = spawnSync(TSX, [path.join(ROOT, "packages/kern/scripts/merici-daten.ts"), "sichern", "--ordner", dir, "--ziel", sicherung], { encoding: "utf8", env: { ...process.env, ...ENV } });
  assert.equal(s.status, 0, s.stdout + s.stderr);
  assert.match(s.stdout, /Gesichert und geprüft/);
  assert.deepEqual(inventarGesamt(sicherung).konto, ["konto__x"]);

  // zurueck: alle Fächer als Einzeldateien mit den alten Namen; Fach-Daten gleich wie vor den Konto-Änderungen, oidc_flows nur mit mehr Spalten
  const zurueckOrdner = tmp("zurueck-konto");
  const z = spawnSync(TSX, [path.join(ROOT, "packages/kern/scripts/merici-daten.ts"), "zurueck", "--ordner", dir, "--ziel-ordner", zurueckOrdner], { encoding: "utf8", env: { ...process.env, ...ENV } });
  assert.equal(z.status, 0, z.stdout + z.stderr);
  for (const f of FAECHER) {
    const datei = path.join(zurueckOrdner, f.datei);
    assert.ok(fs.existsSync(datei), `${f.fach}: ${f.datei} entstanden`);
    const h = hashesEinzel(datei);
    for (const k of Object.keys(h)) if (/ (meta|oidc_flows)$/.test(k) || /^S \w+ oidc_flows/.test(k)) delete h[k];
    assert.deepEqual(h, vorher[f.fach], `${f.fach}: Fach-Daten und Struktur nach Konto-Tabelle, Spalten und Start unverändert`);
    assert.ok(!Object.keys(h).some((k) => /konto/.test(k)), `${f.fach}: keine Konto-Tabelle in der Einzeldatei`);
    const e = new DatabaseSync(datei, { readOnly: true });
    const spalten = (e.prepare("PRAGMA table_info(oidc_flows)").all() as { name: string }[]).map((c) => c.name);
    for (const sp of neueSpalten) assert.ok(spalten.includes(sp), `${f.fach}: oidc_flows hat ${sp}`);
    e.close();
  }
});

// Paket 4 (Konto-Schema): die echten openDatabase der vier Apps auf der Gesamtdatei, mit und ohne Schalter
test("Konto-Schema über die vier echten Apps: nur mit KONTO_SCHICHT=an und mehreren Fächern, genau ein Satz konto__*, Fach-Tabellen unverändert", () => {
  const probe = (ziel: string, f: (typeof FAECHER)[number], env: Record<string, string>) => {
    const r = spawnSync(TSX, [path.join(ROOT, "packages/kern/server/tests/merge-app-probe.ts"), ziel], {
      cwd: path.join(ROOT, "apps", f.app),
      env: { ...process.env, MERICI_TEST_PRAEFIX: "", MERICI_FACH: "", SESSION_SECRET: `geheim-${f.fach}`, KONTO_SCHICHT: "", FAECHER: "", ...env },
      encoding: "utf8",
    });
    assert.equal(r.status, 0, `${f.fach}: ${r.stderr}`);
    return JSON.parse(r.stdout.trim().split("\n").pop()!) as { art: string; zeilen: Record<string, number>; fk: number };
  };
  const ohneMetaUndFlows = (h: Record<string, string>) => {
    for (const k of Object.keys(h)) if (/ (meta|oidc_flows)$/.test(k) || /^S \w+ oidc_flows/.test(k)) delete h[k];
    return h;
  };
  const stand = (gesamt: string) =>
    Object.fromEntries(FAECHER.map((f) => {
      const out = path.join(tmp("stand"), `${f.fach}.sqlite`);
      fachHeraus(gesamt, f.fach, out);
      return [f.fach, ohneMetaUndFlows(hashesEinzel(out))];
    }));
  const alleVier = FAECHER.map((f) => f.fach).join(",");

  // 1. Demo-Lage: mehrere Fächer, aber Schalter aus oder falsch geschrieben: keine konto__-Tabelle
  const aus = ordnerMitVorrat("konto-aus");
  zusammenfuehren({ ordner: aus, env: ENV });
  const zielAus = path.join(aus, "merici.sqlite");
  for (const f of FAECHER) {
    probe(zielAus, f, { FAECHER: alleVier });
    probe(zielAus, f, { FAECHER: alleVier, KONTO_SCHICHT: "aus" });
    probe(zielAus, f, { FAECHER: alleVier, KONTO_SCHICHT: "vielleicht" });
  }
  assert.deepEqual(inventarGesamt(zielAus).konto, [], "ohne Schalter keine konto__-Tabelle");

  // 2. Schalter an, aber ein Fach allein (Einzel-Fach-Lage): keine konto__-Tabelle
  for (const f of FAECHER) probe(zielAus, f, { FAECHER: f.fach, KONTO_SCHICHT: "an" });
  assert.deepEqual(inventarGesamt(zielAus).konto, [], "ein einzelnes Fach schaltet das Konto nie ein");

  // 3. Schalter an und alle vier Fächer: genau ein Satz Tabellen, Fach-Tabellen unverändert
  const dir = ordnerMitVorrat("konto-an");
  zusammenfuehren({ ordner: dir, env: ENV });
  const ziel = path.join(dir, "merici.sqlite");
  const vorher = stand(ziel);
  for (const f of FAECHER) {
    const p = probe(ziel, f, { FAECHER: alleVier, KONTO_SCHICHT: "an" });
    assert.equal(p.art, "FachDatabase", `${f.fach}: Namensraum aktiv`);
    assert.ok(!Object.keys(p.zeilen).some((t) => t.startsWith("konto")), `${f.fach}: sieht die Konto-Tabellen nicht`);
  }
  // zweiter Durchlauf: nichts ändert sich (idempotent, in jeder Reihenfolge und von jedem Fach aus)
  for (const f of [...FAECHER].reverse()) probe(ziel, f, { FAECHER: alleVier, KONTO_SCHICHT: "an" });
  const inv = inventarGesamt(ziel);
  assert.deepEqual([...inv.konto].sort(), [...KONTO_TABELLEN].sort(), "genau ein Satz Konto-Tabellen");
  assert.deepEqual(inv.fremd, [], "keine Tabelle ohne Präfix, kein mathe__konto__*");
  const db = new DatabaseSync(ziel, { readOnly: true });
  assert.equal((db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name LIKE '%\\_\\_konto\\_\\_%' ESCAPE '\\'").get() as { n: number }).n, 0);
  db.close();
  assert.deepEqual(stand(ziel), vorher, "Fach-Hashes unverändert, nur konto__* kommt dazu");
  assert.equal(startentscheidung(dir, ENV).art, "starten");
});

test("vorhandenes Ziel, auch nur ein verwaistes -wal, wird nie überschrieben", () => {
  for (const teil of ["", "-wal", "-shm"]) {
    const dir = ordnerMitVorrat(`ziel${teil}`, ["musik"]);
    fs.writeFileSync(path.join(dir, "merici.sqlite" + teil), "fremd");
    assert.throws(() => zusammenfuehren({ ordner: dir, env: ENV }), /existiert schon/);
    assert.equal(fs.readFileSync(path.join(dir, "merici.sqlite" + teil), "utf8"), "fremd");
  }
});

test("verschiebe legt eine Datei nie neben ein fremdes -wal", () => {
  const dir = tmp("verschiebe");
  const a = path.join(dir, "a.sqlite");
  const db = new DatabaseSync(a);
  db.exec("CREATE TABLE t(x); INSERT INTO t VALUES (1)");
  db.close();
  const b = path.join(dir, "b.sqlite");
  fs.writeFileSync(b + "-wal", "fremdes wal");
  fs.writeFileSync(b + "-shm", "fremdes shm");
  verschiebe(a, b);
  assert.ok(!fs.existsSync(b + "-wal") || fs.readFileSync(b + "-wal", "utf8") !== "fremdes wal");
  const r = new DatabaseSync(b, { readOnly: true });
  assert.deepEqual(r.prepare("SELECT x FROM t").all().map((z) => ({ ...z })), [{ x: 1 }]);
  r.close();
  assert.throws(() => verschiebe(b, b), /existiert schon/);
});

test("falsches Geheimnis: Abbruch, Ziel nicht angelegt; mit Bestätigung möglich", () => {
  const dir = ordnerMitVorrat("geheimnis", ["physik"]);
  assert.throws(() => zusammenfuehren({ ordner: dir, env: { PHYSIK__SESSION_SECRET: "falsch" } }), /lassen sich .* nicht öffnen/);
  assert.ok(!fs.existsSync(path.join(dir, "merici.sqlite")));
  // SESSION_SECRET ohne Fach-Präfix gilt auch (eigene .env je Fach vorher)
  assert.doesNotThrow(() => zusammenfuehren({ ordner: dir, env: { SESSION_SECRET: "geheim-physik" }, trocken: true }));
  const b = zusammenfuehren({ ordner: dir, env: { PHYSIK__SESSION_SECRET: "falsch" }, geheimnisIgnorieren: true });
  assert.equal(b.faecher[0].geheimnis.ok, false);
  assert.ok(fs.existsSync(path.join(dir, "merici.sqlite")));
});

test("trocken: alles geprüft, nichts angelegt", () => {
  const dir = ordnerMitVorrat("trocken");
  const vorher = fs.readdirSync(dir).sort();
  const b = zusammenfuehren({ ordner: dir, env: ENV, trocken: true });
  assert.equal(b.trocken, true);
  assert.deepEqual(fs.readdirSync(dir).sort(), vorher);
});

test("Quelle ändert sich während des Laufs: Abbruch, kein Ziel", () => {
  const dir = ordnerMitVorrat("aendert", ["mathe", "musik"]);
  const datei = path.join(dir, "mericimusik.sqlite");
  assert.throws(
    () =>
      zusammenfuehren({
        ordner: dir,
        env: ENV,
        log: (z) => {
          if (z.startsWith("Zweiter Durchgang")) {
            const db = new DatabaseSync(datei);
            db.exec("INSERT INTO meta (key, value) VALUES ('spaet', '1')");
            db.close();
          }
        },
      }),
    /während der Migration geändert/,
  );
  assert.ok(!fs.existsSync(path.join(dir, "merici.sqlite")));
  assert.deepEqual(arbeitsordnerIn(dir), []);
});

test("fremder Arbeitsordner, Gesamtdatei als Quelle, Trigger: Abbruch ohne Änderung", () => {
  const a = ordnerMitVorrat("fremdarbeit", ["musik"]);
  fs.mkdirSync(path.join(a, ".migration-laufend"));
  fs.writeFileSync(path.join(a, ".migration-laufend", "wichtig.txt"), "x");
  assert.throws(() => zusammenfuehren({ ordner: a, env: ENV }), /stammt nicht von merici-daten/);
  assert.ok(fs.existsSync(path.join(a, ".migration-laufend", "wichtig.txt")));

  const b = ordnerMitVorrat("schongesamt", ["musik"]);
  zusammenfuehren({ ordner: b, env: ENV });
  const c = tmp("schongesamt2");
  kopiere(path.join(b, "merici.sqlite"), path.join(c, "mericimusik.sqlite"));
  assert.throws(() => zusammenfuehren({ ordner: c, env: ENV }), /schon eine Gesamtdatei/);

  const d = tmp("trigger");
  const db = new DatabaseSync(path.join(d, "mericimusik.sqlite"));
  db.exec("CREATE TABLE t(x); CREATE TRIGGER tr AFTER INSERT ON t BEGIN SELECT 1; END;");
  db.close();
  assert.throws(() => zusammenfuehren({ ordner: d, env: ENV }), /Trigger oder Sichten/);
  assert.ok(!fs.existsSync(path.join(d, "merici.sqlite")));
});

test("Sonderfälle der Struktur: WITHOUT ROWID, generierte Spalten, rowid ohne Alias, AUTOINCREMENT, sessions als Tabelle und Spalte", () => {
  const dir = tmp("struktur");
  const quelle = path.join(dir, "mericimusik.sqlite");
  const db = new DatabaseSync(quelle);
  db.exec(`PRAGMA foreign_keys = OFF;
    CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT);
    CREATE TABLE sessions (id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id));
    CREATE TABLE block_states (user_id TEXT, sessions INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id)) WITHOUT ROWID;
    CREATE TABLE log (id INTEGER PRIMARY KEY AUTOINCREMENT, msg TEXT);
    CREATE TABLE lose (a TEXT, b BLOB, c REAL, d INT, voll TEXT GENERATED ALWAYS AS (a || '!') VIRTUAL, fest TEXT GENERATED ALWAYS AS (upper(a)) STORED);
    CREATE INDEX lose_a ON lose(a) WHERE d > 0;
    CREATE UNIQUE INDEX "sessions user" ON sessions(user_id);
    INSERT INTO users VALUES ('u1', 'A'), ('u2', NULL);
    INSERT INTO sessions VALUES ('s1', 'u1'), ('s2', 'weg');
    INSERT INTO block_states VALUES ('u1', 3), ('u2', 0);
    INSERT INTO log (msg) VALUES ('a'), ('b'), ('c'); DELETE FROM log WHERE id = 3;
    INSERT INTO lose (rowid, a, b, c, d) VALUES (7, 'x', x'00ff', -0.0, 1), (3, '1', NULL, 1e308, NULL), (100, NULL, x'', 0.1, 9223372036854775807);
    DELETE FROM lose WHERE rowid = 3; INSERT INTO lose (a, d) VALUES ('nach', 2);
  `);
  db.close();
  const vorher = hashesEinzel(quelle);
  zusammenfuehren({ ordner: dir, env: {}, faecher: ["musik"] });
  const g = new DatabaseSync(path.join(dir, "merici.sqlite"), { readOnly: true });
  assert.deepEqual(g.prepare("SELECT rowid, a, d = 9223372036854775807 AS gross, voll, fest FROM musik__lose ORDER BY rowid").all().map((r) => ({ ...r })), [
    { rowid: 7, a: "x", gross: 0, voll: "x!", fest: "X" },
    { rowid: 100, a: null, gross: 1, voll: null, fest: null },
    { rowid: 101, a: "nach", gross: 0, voll: "nach!", fest: "NACH" },
  ]);
  assert.equal((g.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'musik__log'").get() as { seq: number }).seq, 3);
  assert.match((g.prepare("SELECT sql FROM sqlite_master WHERE name = 'musik__block_states'").get() as { sql: string }).sql, /\bsessions INTEGER\b/);
  g.close();
  fachHeraus(path.join(dir, "merici.sqlite"), "musik", path.join(dir, "zurueck.sqlite"));
  assert.deepEqual(hashesEinzel(path.join(dir, "zurueck.sqlite")), vorher);
});

test("tabellenHash unterscheidet Typ, rowid und Reihenfolge der Werte", () => {
  const db = new DatabaseSync(":memory:");
  const h = (sql: string) => {
    db.exec(`DROP TABLE IF EXISTS t; CREATE TABLE t(a, b); ${sql}`);
    return tabellenHash(db, "main", "t").sha256;
  };
  const basis = h("INSERT INTO t VALUES (1, 'x')");
  assert.notEqual(h("INSERT INTO t VALUES ('1', 'x')"), basis);
  assert.notEqual(h("INSERT INTO t (rowid, a, b) VALUES (2, 1, 'x')"), basis);
  assert.notEqual(h("INSERT INTO t VALUES ('x', 1)"), basis);
  assert.notEqual(h("INSERT INTO t VALUES (1.0, 'x')"), basis);
  assert.equal(h("INSERT INTO t VALUES (1, 'x')"), basis);
});

test("eine Spalte namens rowid/oid/_rowid_ verdeckt die echte rowid: Abbruch statt still anderer rowids", () => {
  const db = new DatabaseSync(":memory:");
  for (const name of ["rowid", "OID", "_rowid_"]) {
    db.exec(`DROP TABLE IF EXISTS t; CREATE TABLE t("${name}" TEXT, x); INSERT INTO t(_rowid_, "${name}", x) VALUES (500, 'r1', 1)`);
    assert.throws(() => tabellenHash(db, "main", "t"), /verdeckt die rowid/, name);
  }
});

/** Kindprozesse von pid, die den Lauf fortsetzen könnten (pgrep -lP). Ohne esbuild: den Dienst startet tsx bei kaltem Zwischenspeicher, er endet mit seinem Elternprozess. */
const kinderVon = (pid: number) =>
  (spawnSync("pgrep", ["-lP", String(pid)], { encoding: "utf8" }).stdout ?? "")
    .split("\n")
    .filter((z) => z.trim() && !/\besbuild$/.test(z.trim()));

/** Läuft der Prozess noch? (Signal 0 prüft nur, ob es ihn gibt) */
function lebt(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

// Der Lauf startet als EIN Node-Prozess (node --import tsx), nicht über node_modules/.bin/tsx: tsx startet sonst einen zweiten
// Node-Prozess, und der SIGKILL trifft nur den Starter. Der eigentliche Lauf lief dann als Waise weiter, kam dem nächsten Lauf im
// selben Arbeitsordner in die Quere (der räumt .migration-laufend weg und legt dort ein frisches merici.sqlite an) und ließ den Test
// gelegentlich mit „Tabellenmenge weicht ab (77 → 0)“ scheitern (CI, 10.12.2026). Abgebrochen wird an festen Stellen des Ablaufs
// (nach einer Logzeile) und zu festen Zeiten, nicht zufällig.
test("harter Abbruch (SIGKILL) zu beliebiger Zeit: Ziel fehlt oder ist vollständig, Originale unberührt, Neustart klappt", async () => {
  const dir = ordnerMitVorrat("kill");
  const vorher = staende(dir);
  const quellen = FAECHER.map((f) => ({ fach: f.fach, datei: path.join(dir, f.datei) }));
  const ziel = path.join(dir, "merici.sqlite");
  const stellen: (number | RegExp)[] = [/^mathe: Kopie/, /^musik: Kopie/, /^mathe: Tabellen/, /^musik: Tabellen/, /^Zweiter Durchgang/, /^Fertig/, 150, 400, 700, 1000, 1400, 1900];
  let fertig = 0;
  for (const stelle of stellen) {
    const kind = spawn(process.execPath, ["--import", "tsx", path.join(ROOT, "packages/kern/server/tests/merge-lauf.ts"), dir], {
      cwd: ROOT,
      env: { ...process.env, ...ENV },
      stdio: ["ignore", "pipe", "ignore"],
    });
    const ende = new Promise((r) => kind.once("exit", r));
    let ausgabe = "";
    let gestoppt = false;
    const stopp = () => {
      if (gestoppt) return;
      gestoppt = true;
      assert.deepEqual(kinderVon(kind.pid!), [], `Lauf ist ein einziger Prozess (${stelle})`);
      kind.kill("SIGKILL");
    };
    if (typeof stelle === "number") setTimeout(stopp, stelle);
    kind.stdout!.on("data", (d: Buffer) => {
      ausgabe += d.toString();
      if (stelle instanceof RegExp && ausgabe.split("\n").some((z) => stelle.test(z))) stopp();
    });
    await ende;
    assert.ok(!lebt(kind.pid!), `Lauf nach SIGKILL beendet (${stelle})`);
    if (ausgabe.includes("FERTIG")) fertig++;
    assert.deepEqual(staende(dir), vorher, `Originale nach Abbruch bei ${stelle}`);
    if (fs.existsSync(ziel)) {
      assert.equal(vergleicheMitQuellen(ziel, quellen).length, FAECHER.length, `Ziel nach Abbruch bei ${stelle} vollständig`);
      for (const t of ["", "-wal", "-shm"]) fs.rmSync(ziel + t, { force: true });
      fs.rmSync(path.join(dir, "merici-migration-bericht.json"), { force: true });
    } else {
      assert.ok(!fs.existsSync(ziel + "-wal") && !fs.existsSync(ziel + "-shm"), `keine Reste des Ziels nach Abbruch bei ${stelle}`);
    }
  }
  assert.ok(fertig < stellen.length, "mindestens ein Lauf wurde wirklich abgebrochen");
  const b = zusammenfuehren({ ordner: dir, env: ENV });
  assert.equal(b.faecher.length, FAECHER.length);
  assert.equal(vergleicheMitQuellen(ziel, quellen).length, FAECHER.length);
});

/** Startet merge-lauf.ts als eigenen Prozess (node --import tsx) und liefert Exit-Code und Ausgabe */
function lauf(dir: string): Promise<{ code: number | null; aus: string; err: string }> {
  const kind = spawn(process.execPath, ["--import", "tsx", path.join(ROOT, "packages/kern/server/tests/merge-lauf.ts"), dir], { cwd: ROOT, env: { ...process.env, ...ENV }, stdio: ["ignore", "pipe", "pipe"] });
  let aus = "";
  let err = "";
  kind.stdout!.on("data", (d: Buffer) => (aus += d.toString()));
  kind.stderr!.on("data", (d: Buffer) => (err += d.toString()));
  return new Promise((r) => kind.once("exit", (code) => r({ code, aus, err })));
}

// Zwei Läufe im selben Ordner (etwa Nacht-Deploy und ein Lauf von Hand): jeder hat seinen eigenen Arbeitsordner, und das Ziel wird
// exklusiv abgelegt (linkSync, EEXIST). Früher teilten sie sich .migration-laufend, der spätere räumte den Ordner des früheren weg.
test("zwei Läufe gleichzeitig: genau einer legt ein vollständiges Ziel an, der andere bricht ohne Schaden ab", async () => {
  const dir = ordnerMitVorrat("parallel");
  const vorher = staende(dir);
  const quellen = FAECHER.map((f) => ({ fach: f.fach, datei: path.join(dir, f.datei) }));
  const ziel = path.join(dir, "merici.sqlite");
  for (const versatz of [0, 0, 300, 800]) {
    const erster = lauf(dir);
    await new Promise((r) => setTimeout(r, versatz));
    const ergebnisse = await Promise.all([erster, lauf(dir)]);
    const gut = ergebnisse.filter((e) => e.code === 0 && e.aus.includes("FERTIG"));
    const abbruch = ergebnisse.filter((e) => e.code !== 0);
    assert.equal(gut.length, 1, `genau ein Lauf fertig (Versatz ${versatz} ms): ${ergebnisse.map((e) => e.err.split("\n").find((z) => z.includes("Error")) ?? "ok").join(" | ")}`);
    assert.equal(abbruch.length, 1, `der andere bricht ab (Versatz ${versatz} ms)`);
    assert.match(abbruch[0].err, /existiert schon|während der Migration entstanden/, `Abbruch wegen des vorhandenen Ziels (Versatz ${versatz} ms)`);
    assert.deepEqual(staende(dir), vorher, `Originale unberührt (Versatz ${versatz} ms)`);
    assert.equal(vergleicheMitQuellen(ziel, quellen).length, FAECHER.length, `Ziel vollständig (Versatz ${versatz} ms)`);
    assert.deepEqual(arbeitsordnerIn(dir), [], `beide Arbeitsordner aufgeräumt (Versatz ${versatz} ms)`);
    for (const t of ["", "-wal", "-shm"]) fs.rmSync(ziel + t, { force: true });
    fs.rmSync(path.join(dir, "merici-migration-bericht.json"), { force: true });
  }
});

test("Reste abgebrochener Läufe: nur Ordner mit Marke und ohne laufenden Lauf werden weggeräumt", async () => {
  const dir = ordnerMitVorrat("reste", ["musik"]);
  const marke = (name: string, inhalt: string) => {
    fs.mkdirSync(path.join(dir, name));
    fs.writeFileSync(path.join(dir, name, "MERICI-MIGRATION"), inhalt);
    fs.writeFileSync(path.join(dir, name, "musik.sqlite"), "kopie");
  };
  // ein toter Prozess: kurz gelaufen und beendet
  const tot = spawnSync(process.execPath, ["-e", "process.stdout.write(String(process.pid))"], { encoding: "utf8" }).stdout;
  const schlaefer = spawn("sleep", ["30"], { stdio: "ignore" });
  try {
    marke(".migration-laufend-tot", `pid: ${tot}\nrechner: ${os.hostname()}\n`);
    marke(".migration-laufend-lebt", `pid: ${schlaefer.pid}\nrechner: ${os.hostname()}\n`);
    marke(".migration-laufend-fremd", `pid: ${schlaefer.pid}\nrechner: anderer-container\n`);
    marke(".migration-laufend", "Arbeitsordner von merici-daten (alte Marke ohne pid)\n");
    fs.mkdirSync(path.join(dir, ".migration-laufend-ohnemarke"));
    zusammenfuehren({ ordner: dir, env: ENV });
    assert.deepEqual(arbeitsordnerIn(dir).sort(), [".migration-laufend-fremd", ".migration-laufend-lebt", ".migration-laufend-ohnemarke"]);
    assert.equal(fs.readFileSync(path.join(dir, ".migration-laufend-lebt", "musik.sqlite"), "utf8"), "kopie");
  } finally {
    schlaefer.kill("SIGKILL");
  }
});
