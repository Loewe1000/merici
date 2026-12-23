// Gemeinsamer Container in einem Prozess (apps/merici-alle): Startentscheidung fail-closed, Umgebung je Fach-Thread, echter Start und Stopp.
// npx tsx --test packages/kern/server/tests/merici-alle.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { MERICI_ANWENDUNG, MERICI_LAYOUT_VERSION } from "../fach-db/fach-database.ts";
import { dateiStand } from "../merge/dateien.ts";
import { FAECHER, quellDatei } from "../merge/faecher.ts";
import { fachPort, fachPortsUmgebung } from "./fach-ports.ts";
// @ts-expect-error reines JavaScript ohne Typen
import { ALLE, startseiteFaecherTeile } from "../../../../apps/merici-alle/faecher.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const ALLE_DIR = path.join(ROOT, "apps/merici-alle");
const { startentscheidung, legeGesamtdateiAn, MERICI_ANWENDUNG: A2, MERICI_LAYOUT_VERSION: L2 } = (await import(path.join(ALLE_DIR, "startentscheidung.mjs"))) as {
  startentscheidung: (dir: string, env?: Record<string, string>) => { art: string; grund?: string; hinweise: string[] };
  legeGesamtdateiAn: (dir: string) => void;
  MERICI_ANWENDUNG: number;
  MERICI_LAYOUT_VERSION: number;
};
const { fachUmgebung, einzelDatei, kontoSchalterFehler, istKennzahlenPfad, fachPortBasis } = (await import(path.join(ALLE_DIR, "faecher.mjs"))) as {
  fachPortBasis: (env?: Record<string, string>) => number;
  einzelDatei: (fach: string, dir: string, env?: Record<string, string>) => string;
  fachUmgebung: (fach: string, env: Record<string, string>, o: { publicUrl: string; hops: number; datenOrdner: string; faecher?: string[]; kontoIntern?: string; warn?: (z: string) => void }) => Record<string, string>;
  kontoSchalterFehler: (env: Record<string, string>) => string[];
  istKennzahlenPfad: (pfad: string) => boolean;
};
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "merici-alle-"));
const einzel = (dir: string, datei: string) => {
  const db = new DatabaseSync(path.join(dir, datei));
  db.exec("CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT); INSERT INTO meta VALUES ('x', '1')");
  db.close();
};

test("Marke und Aufbau im Verteiler gleich wie in fach-database.ts", () => {
  assert.equal(A2, MERICI_ANWENDUNG);
  assert.equal(L2, MERICI_LAYOUT_VERSION);
});

test("Startentscheidung: neu, Migration nötig, kaputt, starten", () => {
  const leer = tmp();
  assert.equal(startentscheidung(leer).art, "neu");
  legeGesamtdateiAn(leer);
  assert.equal(startentscheidung(leer).art, "starten");
  assert.throws(() => legeGesamtdateiAn(leer), /existiert schon/);

  const alt = tmp();
  einzel(alt, "mericimathe.sqlite");
  const e = startentscheidung(alt);
  assert.equal(e.art, "migration-noetig");
  assert.match(e.grund!, /mathe/);

  const wal = tmp();
  fs.writeFileSync(path.join(wal, "merici.sqlite-wal"), "x");
  assert.equal(startentscheidung(wal).art, "kaputt");

  const leereDatei = tmp();
  fs.writeFileSync(path.join(leereDatei, "merici.sqlite"), "");
  assert.equal(startentscheidung(leereDatei).art, "kaputt");

  const ohneMarke = tmp();
  einzel(ohneMarke, "merici.sqlite");
  assert.match(startentscheidung(ohneMarke).grund!, /Marke/);

  // nach der Umstellung: Einzeldatei liegt noch daneben, ihr Fach ist übernommen → starten mit Hinweis
  const danach = tmp();
  legeGesamtdateiAn(danach);
  einzel(danach, "mericimathe.sqlite");
  const stand = dateiStand(path.join(danach, "mericimathe.sqlite"));
  const g = new DatabaseSync(path.join(danach, "merici.sqlite"));
  g.exec("CREATE TABLE mathe__meta (key TEXT PRIMARY KEY, value TEXT)");
  g.prepare("INSERT INTO merici_meta (key, value) VALUES ('migration:mathe', ?)").run(JSON.stringify({ sha256: stand.datei, wal: stand.wal }));
  g.close();
  const d = startentscheidung(danach);
  assert.equal(d.art, "starten");
  assert.match(d.hinweise.join(), /mathe/);

  // die Einzeldatei hat sich nach der Übernahme geändert (alte Version lief weiter): nicht starten
  const e2 = new DatabaseSync(path.join(danach, "mericimathe.sqlite"));
  e2.exec("INSERT INTO meta VALUES ('spaet', '1')");
  e2.close();
  const k = startentscheidung(danach);
  assert.equal(k.art, "kaputt");
  assert.match(k.grund!, /nach der Übernahme/);
  fs.rmSync(path.join(danach, "mericimathe.sqlite"));

  // Einzeldatei eines Fachs, das nicht übernommen ist: nicht leer starten
  einzel(danach, "angelektron.sqlite");
  const p = startentscheidung(danach);
  assert.equal(p.art, "migration-noetig");
  assert.match(p.grund!, /physik/);
});

test("Umgebung je Fach: Gesamtdatei fest, Namensraum, App-Ordner, tsconfig, FACH__ gewinnt", () => {
  const warnungen: string[] = [];
  const env = fachUmgebung("physik", { SESSION_SECRET: "a", PHYSIK__SESSION_SECRET: "b", MATHE__X: "m", DATABASE_PATH: "/data/angelektron.sqlite" }, {
    publicUrl: "https://merici.example",
    hops: 1,
    datenOrdner: "/data",
    warn: (z) => warnungen.push(z),
  });
  assert.equal(env.DATABASE_PATH, "/data/merici.sqlite");
  assert.equal(env.MERICI_FACH, "physik");
  assert.equal(env.MERICI_LAYOUT, "2");
  assert.equal(env.MERICI_APP_DIR, path.join(ROOT, "apps/merici-physik"));
  assert.equal(env.TSX_TSCONFIG_PATH, path.join(ROOT, "apps/merici-physik/tsconfig.json"));
  assert.ok(fs.existsSync(env.TSX_TSCONFIG_PATH));
  assert.equal(env.SESSION_SECRET, "b");
  assert.equal(env.PUBLIC_URL, "https://merici.example/physik");
  assert.equal(env.PORT, "8802");
  assert.equal(env.LISTEN_HOST, "127.0.0.1", "Fach-Server nur über Loopback erreichbar, Eingang ist der Verteiler");
  assert.ok(!("MATHE__X" in env));
  assert.equal(warnungen.length, 1);
});

test("Konto-Schalter: FAECHER steht ausdrücklich in jeder Fach-Umgebung, KONTO_SCHICHT gilt global und nie mit Fach-Präfix", () => {
  const o = { publicUrl: "https://merici.example", hops: 1, datenOrdner: "/data" };
  const faecher = ["mathe", "physik", "informatik", "musik"];
  for (const f of faecher) {
    const e = fachUmgebung(f, { KONTO_SCHICHT: "an" }, { ...o, faecher });
    assert.equal(e.FAECHER, "mathe,physik,informatik,musik", `${f}: der Worker kennt die Fächerliste`);
    assert.equal(e.KONTO_SCHICHT, "an");
  }
  // ohne Schalter bleibt die Umgebung ohne KONTO_SCHICHT (Standard aus), ohne faecher bleibt FAECHER wie in der .env
  assert.ok(!("KONTO_SCHICHT" in fachUmgebung("mathe", {}, { ...o, faecher })));
  assert.equal(fachUmgebung("mathe", { FAECHER: "mathe,physik" }, o).FAECHER, "mathe,physik");
  // ein Fach-Präfix darf den globalen Wert nie überschreiben (der Verteiler lehnt es ohnehin ab)
  const e = fachUmgebung("mathe", { KONTO_SCHICHT: "aus", MATHE__KONTO_SCHICHT: "an" }, { ...o, faecher });
  assert.equal(e.KONTO_SCHICHT, "aus");
  // FACH_PORTS: interne Ports der laufenden Fächer, ohne Fach-Präfix und in jeder Worker-Umgebung gleich
  for (const f of faecher) assert.equal(fachUmgebung(f, {}, { ...o, faecher }).FACH_PORTS, "mathe:8801,physik:8802,informatik:8803,musik:8804", `${f}: FACH_PORTS`);
  assert.equal(fachUmgebung("mathe", {}, { ...o, faecher: ["physik", "mathe"] }).FACH_PORTS, "physik:8802,mathe:8801", "nur die laufenden Fächer, in Reihenfolge");
  assert.equal(fachUmgebung("mathe", { FACH_PORTS: "x:1", MATHE__FACH_PORTS: "y:2" }, { ...o, faecher: ["mathe"] }).FACH_PORTS, "mathe:8801", "weder .env noch Fach-Präfix überschreibt");
  assert.ok(!("FACH_PORTS" in fachUmgebung("mathe", {}, o)), "ohne faecher bleibt die Umgebung wie heute");
  // KONTO_SITZUNG_FAECHER: laufende Fächer mit Konto-Sitzung (je Fach vor gemeinsam), in jeder Worker-Umgebung gleich, nie aus der .env
  const gemischt = { KONTO_SITZUNG: "an", PHYSIK__KONTO_SITZUNG: "aus", KONTO_SITZUNG_FAECHER: "erfunden", MATHE__KONTO_SITZUNG_FAECHER: "x" };
  for (const f of faecher) assert.equal(fachUmgebung(f, gemischt, { ...o, faecher }).KONTO_SITZUNG_FAECHER, "mathe,informatik,musik", `${f}: KONTO_SITZUNG_FAECHER`);
  assert.equal(fachUmgebung("mathe", { MUSIK__KONTO_SITZUNG: "an" }, { ...o, faecher }).KONTO_SITZUNG_FAECHER, "musik");
  assert.equal(fachUmgebung("mathe", {}, { ...o, faecher }).KONTO_SITZUNG_FAECHER, "", "ohne Konto-Sitzung leer");
  assert.ok(!("KONTO_SITZUNG_FAECHER" in fachUmgebung("mathe", { KONTO_SITZUNG_FAECHER: "mathe" }, o)), "ohne faecher nicht gesetzt, auch nicht aus der .env");
  assert.deepEqual(kontoSchalterFehler({ KONTO_SCHICHT: "an" }), []);
  assert.deepEqual(kontoSchalterFehler({ MATHE__KONTO_SCHICHT: "an", MUSIK__KONTO_SCHICHT: "aus" }), ["MATHE__KONTO_SCHICHT", "MUSIK__KONTO_SCHICHT"]);
  // KONTO_ADMIN_UUIDS ist ebenso global: in jeder Fach-Umgebung gleich, mit Fach-Präfix ein Fehler, nie überschrieben
  assert.deepEqual(kontoSchalterFehler({ KONTO_ADMIN_UUIDS: "aaaa-bbbb" }), []);
  assert.deepEqual(kontoSchalterFehler({ PHYSIK__KONTO_ADMIN_UUIDS: "aaaa-bbbb" }), ["PHYSIK__KONTO_ADMIN_UUIDS"]);
  for (const f of faecher) assert.equal(fachUmgebung(f, { KONTO_ADMIN_UUIDS: "aaaa-bbbb", [`${f.toUpperCase()}__KONTO_ADMIN_UUIDS`]: "fremd" }, { ...o, faecher }).KONTO_ADMIN_UUIDS, "aaaa-bbbb", `${f}: globale Liste`);
  // KONTO_VERWALTUNG (Paket 17) ist ebenso global: mit Fach-Präfix ein Fehler, ohne Präfix in jeder Fach-Umgebung gleich
  assert.deepEqual(kontoSchalterFehler({ KONTO_VERWALTUNG: "an" }), []);
  assert.deepEqual(kontoSchalterFehler({ MATHE__KONTO_VERWALTUNG: "an" }), ["MATHE__KONTO_VERWALTUNG"]);
  for (const f of faecher) assert.equal(fachUmgebung(f, { KONTO_VERWALTUNG: "an", [`${f.toUpperCase()}__KONTO_VERWALTUNG`]: "aus" }, { ...o, faecher }).KONTO_VERWALTUNG, "an", `${f}: globaler Schalter`);
});

test("FACH_PORT_BASIS: Standard 8801 bis 8809, ein Wert verschiebt den ganzen Block, ungültige Werte brechen ab", () => {
  assert.equal(fachPortBasis({}), 8801);
  assert.equal(fachPortBasis({ FACH_PORT_BASIS: "" }), 8801, "leer gilt als nicht gesetzt");
  assert.equal(fachPortBasis({ FACH_PORT_BASIS: " 23000 " }), 23000);
  for (const falsch of ["abc", "1.5", "-5", "80", "1023", "65528", "0x2000", "23000 23010"]) {
    assert.throws(() => fachPortBasis({ FACH_PORT_BASIS: falsch }), /FACH_PORT_BASIS/, falsch);
  }
  assert.equal(fachPortBasis({ FACH_PORT_BASIS: "65527" }), 65527, "der letzte Block, der noch passt");
  // die Ports der Fächer entstehen beim Laden des Moduls: Standard ohne Wert, sonst Basis, Basis+1, …; FACH_PORTS und PORT der Worker folgen
  const lies = (basis?: string) => {
    const r = spawnSync(
      process.execPath,
      ["--input-type=module", "-e", `const m = await import(${JSON.stringify(path.join(ALLE_DIR, "faecher.mjs"))}); console.log(JSON.stringify({ alle: Object.fromEntries(Object.entries(m.ALLE).map(([f, v]) => [f, v.port])), werte: m.fachPortsWert(Object.keys(m.ALLE)), port: m.fachUmgebung("physik", {}, { publicUrl: "http://x", hops: 0, datenOrdner: "/d" }).PORT }))`],
      { encoding: "utf8", env: { PATH: process.env.PATH, ...(basis ? { FACH_PORT_BASIS: basis } : {}) } },
    );
    return { status: r.status, aus: r.status === 0 ? JSON.parse(r.stdout) : r.stderr };
  };
  const standard = lies();
  assert.equal(standard.status, 0);
  assert.deepEqual(standard.aus.alle, { mathe: 8801, physik: 8802, informatik: 8803, musik: 8804, deutsch: 8805, englisch: 8806, franzoesisch: 8807, spanisch: 8808, latein: 8809 });
  assert.equal(standard.aus.werte, "mathe:8801,physik:8802,informatik:8803,musik:8804,deutsch:8805,englisch:8806,franzoesisch:8807,spanisch:8808,latein:8809");
  const verschoben = lies("23000");
  assert.deepEqual(verschoben.aus.alle, { mathe: 23000, physik: 23001, informatik: 23002, musik: 23003, deutsch: 23004, englisch: 23005, franzoesisch: 23006, spanisch: 23007, latein: 23008 });
  assert.equal(verschoben.aus.werte, "mathe:23000,physik:23001,informatik:23002,musik:23003,deutsch:23004,englisch:23005,franzoesisch:23006,spanisch:23007,latein:23008");
  assert.equal(verschoben.aus.port, "23001");
  const kaputt = lies("kaputt");
  assert.equal(kaputt.status, 1);
  assert.match(kaputt.aus, /FACH_PORT_BASIS=kaputt ist ungültig/);
});

test("KONTO_INTERN: der Verteiler setzt das Geheimnis der internen Kennzahlen-Routen in jede Worker-Umgebung, weder .env noch Fach-Präfix überschreibt es", () => {
  const o = { publicUrl: "https://merici.example", hops: 1, datenOrdner: "/data" };
  const faecher = ["mathe", "physik", "informatik", "musik"];
  const geheim = "ein-zufaelliges-geheimnis-0123456789abcdef";
  for (const f of faecher) {
    const e = fachUmgebung(f, { KONTO_INTERN: "aus-der-env", [`${f.toUpperCase()}__KONTO_INTERN`]: "fremd" }, { ...o, faecher, kontoIntern: geheim });
    assert.equal(e.KONTO_INTERN, geheim, `${f}: nur der Wert des Verteilers`);
  }
  // ohne Option (oder ohne faecher, Einzelstart) steht nichts in der Umgebung, auch nicht aus der .env: die Routen bleiben geschlossen
  for (const f of faecher) {
    assert.ok(!("KONTO_INTERN" in fachUmgebung(f, { KONTO_INTERN: "aus-der-env", [`${f.toUpperCase()}__KONTO_INTERN`]: "fremd" }, { ...o, faecher })), `${f}: ohne Option kein Geheimnis`);
    assert.ok(!("KONTO_INTERN" in fachUmgebung(f, { KONTO_INTERN: "aus-der-env" }, { ...o, kontoIntern: geheim })), `${f}: ohne faecher kein Geheimnis`);
  }
  // mit Fach-Präfix eingestellt: Startfehler wie bei den anderen globalen Schaltern
  assert.deepEqual(kontoSchalterFehler({ MATHE__KONTO_INTERN: "x" }), ["MATHE__KONTO_INTERN"]);
  assert.deepEqual(kontoSchalterFehler({ KONTO_INTERN: "x" }), [], "ohne Präfix ist es nur wirkungslos");
});

test("KONTO_CODE_GEHEIMNIS (Paket 15): für alle Fächer gleich, aus der .env oder aus dem gemeinsamen SESSION_SECRET abgeleitet, nie mit Fach-Präfix", () => {
  const o = { publicUrl: "https://merici.example", hops: 1, datenOrdner: "/data", faecher: ["mathe", "physik"] };
  const abgeleitet = fachUmgebung("mathe", { SESSION_SECRET: "s".repeat(40) }, o).KONTO_CODE_GEHEIMNIS;
  assert.match(abgeleitet, /^[0-9a-f]{64}$/);
  assert.notEqual(abgeleitet, "s".repeat(40), "nicht das Sitzungsgeheimnis selbst");
  assert.equal(fachUmgebung("physik", { SESSION_SECRET: "s".repeat(40), PHYSIK__SESSION_SECRET: "p".repeat(40) }, o).KONTO_CODE_GEHEIMNIS, abgeleitet, "ein Fach-Geheimnis ändert es nicht");
  assert.equal(fachUmgebung("mathe", { KONTO_CODE_GEHEIMNIS: "k".repeat(40), SESSION_SECRET: "s".repeat(40) }, o).KONTO_CODE_GEHEIMNIS, "k".repeat(40));
  assert.ok(!("KONTO_CODE_GEHEIMNIS" in fachUmgebung("mathe", { MATHE__SESSION_SECRET: "m".repeat(40) }, o)), "nur Fach-Geheimnisse: keine Codes für alle Fächer");
  assert.deepEqual(kontoSchalterFehler({ MATHE__KONTO_CODE_GEHEIMNIS: "x" }), ["MATHE__KONTO_CODE_GEHEIMNIS"]);
});

test("istKennzahlenPfad: die internen Routen sind für Browser nie erreichbar, auch nicht verkleidet (Fach-Präfix, Groß-/Kleinschreibung, Kodierung, Punkt-Segmente, Rückwärts-Schrägstrich)", () => {
  for (const p of [
    "/api/konto/kennzahlen", "/api/konto/kennzahlen/schule", "/mathe/api/konto/kennzahlen/schule", "/informatik/api/konto/kennzahlen/klasse/uuid:x",
    "/mathe/api/konto/Kennzahlen/x", "/MATHE/API/KONTO/KENNZAHLEN/x", "/mathe/api%2Fkonto/kennzahlen/x", "/mathe/api/konto%2fkennzahlen/x",
    "/mathe//api//konto/kennzahlen/x", "/mathe/api/./konto/kennzahlen/x", "/mathe/api/konto/x/../kennzahlen/y", "/mathe/api\\konto\\kennzahlen",
    "/mathe/api/konto/kennzahlen%252fschule", "/mathe/%61pi/konto/kennzahlen/x", "/%E0%A4%A/kennzahlen",
  ]) assert.equal(istKennzahlenPfad(p), true, p);
  // die internen Routen der Verwaltung (rollen-der-person, Paket 17) ebenso, auch unter /verwaltung/
  for (const p of ["/mathe/api/konto/intern/verwaltung/rollen-der-person", "/api/konto/intern/x", "/MATHE/API/KONTO/INTERN/x", "/mathe/api%2Fkonto%2Fintern/x", "/mathe/api/konto/x/../intern/y"]) {
    assert.equal(istKennzahlenPfad(p), true, p);
  }
  for (const p of ["/", "/mathe/", "/mathe/api/me", "/mathe/api/konto/me", "/mathe/api/konto/uebersicht/klasse/x", "/mathe/api/verwaltung/ich", "/mathe/api/konto/internx", "/mathe/api/konto/kennzahlen-x", "/mathe/api/konto/kennzahlenx/y", "/mathe/kennzahlen", "/mathe/api/kennzahlen/x", "/bilder/x.webp"]) {
    assert.equal(istKennzahlenPfad(p), false, p);
  }
});

test("Quelle der Übernahme: FACH__DATABASE_PATH (Demo) gilt in Verteiler und Werkzeug gleich", () => {
  const faelle: Record<string, string>[] = [{}, { MATHE__DATABASE_PATH: "/data/merici-demo.sqlite" }, { MATHE__DATABASE_PATH: "eigen.sqlite" }, { MATHE__DATABASE_PATH: "/data/merici.sqlite" }, { DATABASE_PATH: "/data/x.sqlite" }];
  for (const env of faelle) for (const f of FAECHER) assert.equal(einzelDatei(f.fach, "/data", env), quellDatei(f.fach, "/data", env), `${f.fach} ${JSON.stringify(env)}`);
  assert.equal(einzelDatei("mathe", "/data", { MATHE__DATABASE_PATH: "/data/merici-demo.sqlite" }), "/data/merici-demo.sqlite");
  assert.equal(einzelDatei("mathe", "/data", { MATHE__DATABASE_PATH: "/data/merici.sqlite" }), "/data/mericimathe.sqlite");
  assert.equal(einzelDatei("mathe", "/data", { DATABASE_PATH: "/data/x.sqlite" }), "/data/mericimathe.sqlite");

  const dir = tmp();
  einzel(dir, "merici-demo.sqlite");
  assert.equal(startentscheidung(dir).art, "neu", "ohne Angabe unbekannt");
  const e = startentscheidung(dir, { MATHE__DATABASE_PATH: path.join(dir, "merici-demo.sqlite") });
  assert.equal(e.art, "migration-noetig");
  assert.match(e.grund!, /mathe/);
});

function verteiler(dir: string, port: number, extra: Record<string, string> = {}) {
  const kind = spawn(process.execPath, [path.join(ALLE_DIR, "verteiler.mjs")], {
    cwd: ALLE_DIR,
    env: { ...process.env, DATA_DIR: dir, FAECHER: "musik", PORT: String(port), PUBLIC_URL: `http://localhost:${port}`, TRUST_PROXY_HOPS: "0", MERICI_TEST_PRAEFIX: "", NODE_ENV: "production", ...fachPortsUmgebung(port), ...extra },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  kind.stdout.on("data", (d) => (log += d));
  kind.stderr.on("data", (d) => (log += d));
  const ende = new Promise<number | null>((r) => kind.once("exit", (code) => r(code)));
  return { kind, ende, log: () => log };
}

async function warteGesund(port: number, fach: string) {
  let gesund: Record<string, unknown> = {};
  for (let i = 0; i < 160 && gesund[fach] !== true; i++) {
    await new Promise((r) => setTimeout(r, 250));
    try {
      gesund = (await (await fetch(`http://127.0.0.1:${port}/healthz`)).json()) as Record<string, unknown>;
    } catch {
      /* noch nicht offen */
    }
  }
  return gesund;
}

test("Verteiler mit MERICI_MIGRATION=aus startet nicht über alten Einzeldateien und verändert sie nicht", async () => {
  const dir = tmp();
  einzel(dir, "mericimusik.sqlite");
  const vorher = dateiStand(path.join(dir, "mericimusik.sqlite"));
  const v = verteiler(dir, 18791, { MERICI_MIGRATION: "aus" });
  assert.equal(await v.ende, 1, v.log());
  assert.match(v.log(), /merici-daten zusammenfuehren/);
  assert.deepEqual(dateiStand(path.join(dir, "mericimusik.sqlite")), vorher);
  assert.ok(!fs.existsSync(path.join(dir, "merici.sqlite")));
});

test("Verteiler: neue Installation, Schema-Phase, Fach als Thread erreichbar, SIGTERM in unter 8 s", async () => {
  const dir = tmp();
  const port = 18792;
  const v = verteiler(dir, port);
  const gesund = await warteGesund(port, "musik");
  assert.deepEqual(gesund, { phase: "laeuft", musik: true }, v.log());
  const config = (await (await fetch(`http://127.0.0.1:${port}/musik/api/config`)).json()) as { schoolName: string };
  assert.equal(config.schoolName, "Merici Musik");
  const t0 = Date.now();
  v.kind.kill("SIGTERM");
  assert.equal(await v.ende, 0);
  assert.ok(Date.now() - t0 < 8000);
  const db = new DatabaseSync(path.join(dir, "merici.sqlite"), { readOnly: true });
  assert.equal((db.prepare("PRAGMA application_id").get() as { application_id: number }).application_id, MERICI_ANWENDUNG);
  const fremd = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND instr(name, '__') = 0 AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name <> 'merici_meta'").all();
  assert.deepEqual(fremd, []);
  assert.ok((db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name LIKE 'musik\\_\\_%' ESCAPE '\\'").get() as { n: number }).n > 30);
  db.close();
});

test("Verteiler führt alte Einzeldateien einmal selbst zusammen, Originale unberührt, Fach sieht seine Daten", async () => {
  const dir = tmp();
  const datei = path.join(dir, "mericimusik.sqlite");
  const r = spawnSync(path.join(ROOT, "node_modules/.bin/tsx"), [path.join(ROOT, "packages/kern/server/tests/merge-fixture.ts"), datei, "mericimusik"], {
    cwd: path.join(ROOT, "apps/merici-musik"),
    env: { ...process.env, SECRET: "geheim-musik", MERICI_TEST_PRAEFIX: "" },
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr);
  const vorher = dateiStand(datei);
  const port = 18793;
  const v = verteiler(dir, port, { MUSIK__SESSION_SECRET: "geheim-musik" });
  const gesund = await warteGesund(port, "musik");
  assert.equal(gesund.musik, true, v.log());
  assert.match(v.log(), /führe sie in merici.sqlite zusammen/);
  assert.deepEqual(dateiStand(datei), vorher, "Einzeldatei unverändert");
  v.kind.kill("SIGTERM");
  assert.equal(await v.ende, 0);
  const db = new DatabaseSync(path.join(dir, "merici.sqlite"), { readOnly: true });
  const m = JSON.parse((db.prepare("SELECT value FROM merici_meta WHERE key = 'migration:musik'").get() as { value: string }).value) as { sha256: string; zeilen: number };
  assert.equal(m.sha256, vorher.datei);
  assert.ok(m.zeilen > 100);
  // Nachweis der Übernahme exakt gleich der Einzeldatei (Tabellen und Zeilen); nach dem Start sieht das Fach seine Daten
  // (einzelne Tabellen räumt die App beim Start auf, z. B. alte Audit-Einträge, wie früher im eigenen Container)
  db.prepare("ATTACH DATABASE ? AS alt").run(`file:${datei}?mode=ro`);
  const tabellen = (db.prepare("SELECT name FROM alt.sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'").all() as { name: string }[]).map((t) => t.name);
  const zaehle = (schema: string, t: string) => (db.prepare(`SELECT count(*) AS n FROM ${schema}."${t}"`).get() as { n: number }).n;
  const summe = tabellen.reduce((x, t) => x + zaehle("alt", t), 0);
  assert.equal(m.zeilen, summe);
  assert.equal((m as unknown as { tabellen: number }).tabellen, tabellen.length);
  const mitDaten = tabellen.filter((t) => zaehle("main", `musik__${t}`) > 0).length;
  assert.ok(mitDaten > 20, `${mitDaten} Tabellen mit Daten`);
  db.exec("DETACH DATABASE alt");
  db.close();
});


test("Stopp mit allen vier Fächern: Exit 0, kein -wal (der Verteiler schließt nach dem letzten Thread selbst ab), dreimal", async () => {
  const dir = tmp();
  const port = 18794;
  for (let runde = 1; runde <= 3; runde++) {
    const v = verteiler(dir, port, { FAECHER: "mathe,physik,informatik,musik" });
    const gesund = await warteGesund(port, "mathe");
    assert.equal(gesund.phase, "laeuft", v.log());
    const t0 = Date.now();
    v.kind.kill("SIGTERM");
    assert.equal(await v.ende, 0, v.log());
    assert.ok(Date.now() - t0 < 6000, `Runde ${runde}: Stopp dauerte ${Date.now() - t0} ms`);
    assert.ok(!fs.existsSync(path.join(dir, "merici.sqlite-wal")), `Runde ${runde}: -wal blieb liegen\n${v.log()}`);
  }
});

test("Stopp während die Fächer noch starten: kein Warten auf den harten Abbruch", async () => {
  const dir = tmp();
  const port = 18795;
  const v = verteiler(dir, port, { FAECHER: "mathe,physik,informatik,musik" });
  for (let i = 0; i < 400 && !/Fächer starten/.test(v.log()); i++) await new Promise((r) => setTimeout(r, 25));
  assert.match(v.log(), /Fächer starten/);
  const t0 = Date.now();
  v.kind.kill("SIGTERM");
  assert.equal(await v.ende, 0, v.log());
  assert.ok(Date.now() - t0 < 7000, `Stopp dauerte ${Date.now() - t0} ms (harter Abbruch nach 8 s?)\n${v.log()}`);
});

test("Stopp während der automatischen Übernahme: bricht sauber ab, Einzeldatei unberührt, nächster Start übernimmt", async () => {
  const dir = tmp();
  const datei = path.join(dir, "mericimusik.sqlite");
  const r = spawnSync(path.join(ROOT, "node_modules/.bin/tsx"), [path.join(ROOT, "packages/kern/server/tests/merge-fixture.ts"), datei, "mericimusik"], {
    cwd: path.join(ROOT, "apps/merici-musik"),
    env: { ...process.env, SECRET: "geheim-musik", MERICI_TEST_PRAEFIX: "" },
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr);
  const vorher = dateiStand(datei);
  const port = 18796;
  const v = verteiler(dir, port, { MUSIK__SESSION_SECRET: "geheim-musik" });
  for (let i = 0; i < 400 && !/führe sie in merici.sqlite zusammen/.test(v.log()); i++) await new Promise((r) => setTimeout(r, 10));
  const t0 = Date.now();
  v.kind.kill("SIGTERM");
  assert.equal(await v.ende, 0, v.log());
  assert.ok(Date.now() - t0 < 5000, `Stopp dauerte ${Date.now() - t0} ms`);
  assert.deepEqual(dateiStand(datei), vorher, "Einzeldatei unverändert");
  // entweder abgebrochen (keine Gesamtdatei) oder schon ganz fertig; nie eine halbe
  if (fs.existsSync(path.join(dir, "merici.sqlite"))) assert.equal(startentscheidung(dir).art, "starten");
  const w = verteiler(dir, port, { MUSIK__SESSION_SECRET: "geheim-musik" });
  assert.equal((await warteGesund(port, "musik")).musik, true, w.log());
  w.kind.kill("SIGTERM");
  assert.equal(await w.ende, 0);
  assert.deepEqual(dateiStand(datei), vorher, "Einzeldatei auch nach dem zweiten Start unverändert");
});

test("merici-daten sichern im laufenden Betrieb: wird unter ständigen Schreibzugriffen fertig und ist geprüft", async () => {
  const dir = tmp();
  legeGesamtdateiAn(dir);
  const gesamt = path.join(dir, "merici.sqlite");
  const db = new DatabaseSync(gesamt);
  db.exec("PRAGMA journal_mode = WAL; CREATE TABLE musik__t (x BLOB)");
  const ins = db.prepare("INSERT INTO musik__t VALUES (randomblob(4000))");
  db.exec("BEGIN");
  for (let i = 0; i < 5000; i++) ins.run();
  db.exec("COMMIT");
  // Schreiber in einem eigenen Prozess, alle 2 ms (wie die Fach-Threads im Betrieb)
  const schreiber = spawn(process.execPath, ["-e", `const {DatabaseSync}=require("node:sqlite");const d=new DatabaseSync(${JSON.stringify(gesamt)});d.exec("PRAGMA busy_timeout=5000");setInterval(()=>d.exec("INSERT INTO musik__t VALUES (randomblob(100))"),2)`], { stdio: "ignore" });
  await new Promise((r) => setTimeout(r, 300));
  const ziel = path.join(dir, "sicherung.sqlite");
  const lauf = spawn(path.join(ROOT, "node_modules/.bin/tsx"), [path.join(ROOT, "packages/kern/scripts/merici-daten.ts"), "sichern", "--ordner", dir, "--ziel", ziel], { stdio: ["ignore", "pipe", "pipe"] });
  let aus = "";
  lauf.stdout.on("data", (d) => (aus += d));
  lauf.stderr.on("data", (d) => (aus += d));
  const code = await Promise.race([new Promise<number | null>((r) => lauf.once("exit", r)), new Promise<string>((r) => setTimeout(() => r("zeit"), 20000))]);
  schreiber.kill();
  lauf.kill();
  db.close();
  assert.equal(code, 0, aus);
  const s = new DatabaseSync(ziel, { readOnly: true });
  assert.equal((s.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check, "ok");
  assert.ok((s.prepare("SELECT count(*) AS n FROM musik__t").get() as { n: number }).n >= 5000);
  s.close();
});

test("Startseite: Gruppen und Spalten je nach Fächern und Rolle; leere Gruppen fallen weg, Gesperrtes steht für andere nirgends", () => {
  const html = fs.readFileSync(path.join(ROOT, "apps/merici-alle/start/index.html"), "utf8");
  const alle = Object.keys(ALLE);
  const sprachen = ["deutsch", "englisch", "franzoesisch", "spanisch", "latein"];
  const titel = (h: string) => [...h.matchAll(/<h2 id="gruppe-[a-z]+">(.*?)<\/h2>/g)].map((m) => m[1]);
  const knoepfe = (h: string) => [...h.matchAll(/<li data-fach="([a-z]+)">/g)].map((m) => m[1]);

  const kind = startseiteFaecherTeile(html, { faecher: alle, gesperrt: sprachen });
  assert.deepEqual(titel(kind), ["Mathe und Naturwissenschaften", "Musik und Gesellschaft"]);
  assert.deepEqual(knoepfe(kind), ["mathe", "physik", "informatik", "musik"]);
  assert.match(kind, /<main style="--n:2">/);
  assert.doesNotMatch(kind, /deutsch|englisch|französisch|franzoesisch|spanisch|latein|Sprachen|Nur für dich|#900642|#364e00/i, "weder Knopf noch Farbe, Kommentar oder Gruppe");

  const admin = startseiteFaecherTeile(html, { faecher: alle, gesperrt: sprachen, admin: true });
  assert.deepEqual(titel(admin), ["Sprachen", "Mathe und Naturwissenschaften", "Musik und Gesellschaft"]);
  assert.match(admin, /<main style="--n:3">/);
  assert.match(admin, />Sprachen<\/h2>\s*<p>Nur für dich sichtbar<\/p>/);
  assert.equal(admin.match(/Nur für dich/g)!.length, 1, "ganze Gruppe gesperrt: einmal im Kopf");

  const gemischt = startseiteFaecherTeile(html, { faecher: ["physik", "latein", "deutsch"], gesperrt: ["latein"], admin: true });
  assert.match(gemischt, /<strong>Latein<\/strong><span class="hinweis">Nur für dich sichtbar<\/span>/);
  assert.equal(gemischt.match(/Nur für dich/g)!.length, 1);
  assert.doesNotMatch(gemischt, /<\/h2>\s*<p>/);

  // ohne Mathe (gesperrt oder nicht laufend) nennt die Überschrift Mathe nicht
  const ohneMathe = startseiteFaecherTeile(html, { faecher: ["mathe", "physik", "informatik"], gesperrt: ["mathe"] });
  assert.match(ohneMathe, /<h2 id="gruppe-natur">Naturwissenschaften und Informatik<\/h2>/);
  assert.doesNotMatch(ohneMathe, /Mathe und/);
  assert.match(startseiteFaecherTeile(html, { faecher: ["informatik"] }), /<h2 id="gruppe-natur">Informatik<\/h2>/);
  const eines = startseiteFaecherTeile(html, { faecher: ["physik"] });
  assert.deepEqual([titel(eines), knoepfe(eines)], [["Naturwissenschaften"], ["physik"]]);
  assert.match(eines, /<main style="--n:1">/);
  assert.doesNotMatch(eines, /class="aufbau">|\{\{AUFBAU/);
});

async function startseite(extra: Record<string, string>, port: number) {
  const v = verteiler(tmp(), port, extra);
  try {
    assert.equal((await warteGesund(port, "musik")).musik, true, v.log());
    // ohne Konto-Sitzung liefert der Verteiler auch die Dateien von Paket 19 nicht aus
    for (const name of ["sitzung.js", "leerlauf-kern.js", "leerlauf.css"]) assert.doesNotMatch(await (await fetch(`http://127.0.0.1:${port}/${name}`)).text(), /starteWaechter|leerlauf-frage/, name);
    return await (await fetch(`http://127.0.0.1:${port}/`)).text();
  } finally {
    v.kind.kill("SIGTERM");
    await v.ende;
  }
}

test("Startseite: Musik als Fach im Aufbau (Standard) nur klein im Fuß, nicht als Kachel", async () => {
  const start = await startseite({}, 18797);
  assert.doesNotMatch(start, /<li data-fach=/);
  assert.match(start, /<footer class="aufbau">Im Aufbau: <a href="musik\/"><span class="farbe" style="--f:#6a3fa6;--fd:#908acc" aria-hidden="true"><\/span>Musik<\/a><\/footer>/);
  assert.doesNotMatch(start, /<section class="gruppe"|class="gruppen"/, "ohne Knopf keine Gruppe");
  assert.doesNotMatch(start, /\{\{/);
});

test("Startseite: FAECHER_IM_AUFBAU leer zeigt Musik als Kachel und keinen Fuß", async () => {
  const start = await startseite({ FAECHER_IM_AUFBAU: "" }, 18798);
  assert.match(start, /<li data-fach="musik"><a class="fach" href="musik\/" style="[^"]*"><strong>Musik<\/strong>/);
  assert.doesNotMatch(start, /(src|href)="(sitzung\.js|leerlauf\.css)"|class="geraet-haken/, "ohne Konto-Sitzung nichts von Paket 19");
  assert.doesNotMatch(start, /class="aufbau">|\{\{/);
});


// Konto-Schalter im echten Verteiler (Plan einheitliche Anmeldung, Paket 4)
const kontoTabellen = (dir: string) => {
  const db = new DatabaseSync(path.join(dir, "merici.sqlite"), { readOnly: true });
  const namen = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE '%konto%' ORDER BY name").all() as { name: string }[]).map((r) => r.name);
  db.close();
  return namen;
};

test("Verteiler: MATHE__KONTO_SCHICHT bricht den Start ab (Exit 1, Fehlerzeile, keine Datei angelegt)", async () => {
  const dir = tmp();
  const v = verteiler(dir, 18797, { FAECHER: "mathe,physik", MATHE__KONTO_SCHICHT: "an" });
  const t0 = Date.now();
  assert.equal(await v.ende, 1, v.log());
  assert.match(v.log(), /MATHE__KONTO_SCHICHT nicht erlaubt/);
  assert.ok(Date.now() - t0 < 5000, "bricht sofort ab");
  assert.ok(!fs.existsSync(path.join(dir, "merici.sqlite")));
});

test("Verteiler: MATHE__KONTO_ADMIN_UUIDS bricht den Start ab (Exit 1, Fehlerzeile, keine Datei angelegt)", async () => {
  const dir = tmp();
  const v = verteiler(dir, 18796, { FAECHER: "mathe,physik", MATHE__KONTO_ADMIN_UUIDS: "aaaa-bbbb" });
  assert.equal(await v.ende, 1, v.log());
  assert.match(v.log(), /MATHE__KONTO_ADMIN_UUIDS nicht erlaubt/);
  assert.ok(!fs.existsSync(path.join(dir, "merici.sqlite")));
});

test("Verteiler: Demo-Lage (mehrere Fächer, KONTO_SCHICHT=aus) legt keine konto__-Tabellen an; mit Schalter an und zwei Fächern genau einen Satz", async () => {
  const faecher = "informatik,musik";
  // ohne Schalter und mit aus: keine konto__*
  for (const extra of [{} as Record<string, string>, { KONTO_SCHICHT: "aus" }]) {
    const dir = tmp();
    const port = 18798;
    const v = verteiler(dir, port, { FAECHER: faecher, ...extra });
    assert.equal((await warteGesund(port, "musik")).musik, true, v.log());
    try {
      // Code-Anmeldung der Startseite (Paket 15) nur mit Schalter: /anmelden und code.js gibt es dann nicht, die Startseite hat kein Formular
      assert.equal((await fetch(`http://127.0.0.1:${port}/anmelden`)).status, 404, "ohne Schalter kein /anmelden");
      assert.equal((await fetch(`http://127.0.0.1:${port}/code.js`)).status, 404, "ohne Schalter kein code.js");
      assert.doesNotMatch(await (await fetch(`http://127.0.0.1:${port}/`)).text(), /id="code-anmeldung"|src="code\.js"/);
    } catch (e) {
      v.kind.kill("SIGKILL");
      throw e;
    }
    v.kind.kill("SIGTERM");
    assert.equal(await v.ende, 0, v.log());
    assert.deepEqual(kontoTabellen(dir), [], `ohne Schalter keine konto__-Tabellen ${JSON.stringify(extra)}`);
  }
  // an, aber nur ein Fach: keine
  {
    const dir = tmp();
    const port = 18799;
    const v = verteiler(dir, port, { FAECHER: "musik", KONTO_SCHICHT: "an" });
    assert.equal((await warteGesund(port, "musik")).musik, true, v.log());
    assert.equal((await fetch(`http://127.0.0.1:${port}/anmelden`)).status, 404, "ein Fach: kein /anmelden");
    v.kind.kill("SIGTERM");
    assert.equal(await v.ende, 0, v.log());
    assert.deepEqual(kontoTabellen(dir), []);
  }
  // an mit zwei Fächern: ein Satz, kein Fach-Präfix davor
  {
    const dir = tmp();
    const port = 18800;
    // Konto-Sitzung nur in Informatik (Fach-Präfix), Geheimnis gesetzt: die Startseite schickt Codes dorthin
    const v = verteiler(dir, port, { FAECHER: faecher, KONTO_SCHICHT: "an", INFORMATIK__KONTO_SITZUNG: "an", KONTO_CODE_GEHEIMNIS: "g".repeat(40) });
    assert.equal((await warteGesund(port, "musik")).musik, true, v.log());
    assert.equal((await warteGesund(port, "informatik")).informatik, true, v.log());
    // mit Schalter, zwei Fächern und einem Fach mit Konto-Sitzung: /anmelden zeigt die Startseite mit dem Formular, code.js wird ausgeliefert
    const anmelden = await fetch(`http://127.0.0.1:${port}/anmelden`);
    assert.equal(anmelden.status, 200);
    const seite = await anmelden.text();
    assert.match(seite, /<form id="code-anmeldung"/);
    assert.match(seite, /<meta name="merici-code-fach" content="informatik" \/>/);
    assert.equal((await fetch(`http://127.0.0.1:${port}/code.js`)).status, 200);
    v.kind.kill("SIGTERM");
    assert.equal(await v.ende, 0, v.log());
    const namen = kontoTabellen(dir);
    assert.ok(namen.includes("konto__sitzung") && namen.includes("konto__person"), namen.join(","));
    assert.ok(namen.every((n) => n.startsWith("konto__")), `kein Fach-Präfix vor konto__: ${namen.join(",")}`);
    assert.equal(namen.filter((n) => n === "konto__sitzung").length, 1);
    // der nächste Start darauf ist ganz normal (art: starten) und ändert nichts
    const w = verteiler(dir, port, { FAECHER: faecher });
    assert.equal((await warteGesund(port, "musik")).musik, true, w.log());
    w.kind.kill("SIGTERM");
    assert.equal(await w.ende, 0, w.log());
    assert.deepEqual(kontoTabellen(dir), namen, "Start ohne Schalter lässt vorhandene Konto-Tabellen unberührt");
  }
});

test("Demo-Deploy setzt KONTO_SCHICHT=aus ausdrücklich (Demo hat Gesamtdatei mit mehreren Fächern, aber kein gemeinsames Konto)", () => {
  const skript = fs.readFileSync(path.join(ROOT, "scripts/deploy-demo.sh"), "utf8");
  assert.match(skript, /echo 'KONTO_SCHICHT=aus'/);
  assert.match(skript, /grep -v '\^KONTO_SCHICHT='/, "ein früher eingetragener anderer Wert wird ersetzt");
});

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Fachübergreifende Ansichten (Paket 11) im echten Verteiler mit vier Fach-Workern (Threads), einer Gesamtdatei und echten Aufrufen über Loopback:
// Koordinator mit drei Runden, Teilausfall eines Fachs (Testhaken KONTO_TEST_AUSFALL), Fach-Cookie allein genügt nie, Kind-Sitzung 403, fremde Klasse 404,
// Zusammenführen (Kind in mehreren Fächern, Kind ohne Verknüpfung), Zugriffsprotokoll, interne Routen nie für Browser erreichbar.
// Die Saat (uebersicht-saat.ts) läuft je Fach mit dem echten openDatabase der App. Jeder Verteiler bekommt einen eigenen Block interner Fach-Ports
// (FACH_PORT_BASIS aus fach-ports.ts, abgeleitet vom Port des Verteilers), damit Testdateien parallel laufen können.
const UE_FAECHER = ["mathe", "physik", "informatik", "musik"];
const UE_ADMIN_UUID = "aaaaaaaa-1111-2222-3333-444444444444";

interface UeSaat {
  KEY: { a5: string; b5: string };
  p: Record<"anna" | "ben" | "cleo" | "lena" | "lars" | "ada" | "dora", string>;
  cookie: Record<"lena" | "lars" | "ada" | "anna", string>;
  /** eine echte Fach-Sitzung von Lena im letzten Fach (Musik), nur das Cookie */
  fachCookie: string;
  fachCookieName: string;
}

const ueUmgebung = (port: number, extra: Record<string, string> = {}): Record<string, string> => ({
  FAECHER: UE_FAECHER.join(","), KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", KONTO_UEBERSICHT: "an", KONTO_ADMIN_UUIDS: UE_ADMIN_UUID, KONTO_CODE_GEHEIMNIS: "u".repeat(40),
  PUBLIC_URL: `http://localhost:${port}`, ...fachPortsUmgebung(port), ...extra,
});

/** Legt die Gesamtdatei an und füllt sie fachweise mit dem echten openDatabase der jeweiligen App (ein Prozess je Fach) */
function ueSaeen(dir: string, port: number): UeSaat {
  let aus = "";
  UE_FAECHER.forEach((fach, i) => {
    const letztes = i === UE_FAECHER.length - 1;
    const r = spawnSync(path.join(ROOT, "node_modules/.bin/tsx"), [path.join(ROOT, "packages/kern/server/tests/uebersicht-saat.ts"), path.join(dir, "merici.sqlite"), fach, ...(letztes ? ["letztes"] : [])], {
      cwd: path.join(ROOT, `apps/merici-${fach}`),
      env: { ...process.env, ...ueUmgebung(port), MERICI_TEST_PRAEFIX: "" },
      encoding: "utf8",
    });
    assert.equal(r.status, 0, `Saat ${fach}: ${r.stderr}`);
    if (letztes) aus = r.stdout;
  });
  return JSON.parse(aus.split("\n").filter((z) => z.startsWith("{")).at(-1)!) as UeSaat;
}

function ueVerteiler(dir: string, port: number, extra: Record<string, string> = {}) {
  const kind = spawn(process.execPath, [path.join(ALLE_DIR, "verteiler.mjs")], {
    cwd: ALLE_DIR,
    env: { ...process.env, DATA_DIR: dir, PORT: String(port), TRUST_PROXY_HOPS: "0", MERICI_TEST_PRAEFIX: "", NODE_ENV: "production", ...ueUmgebung(port), ...extra },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  kind.stdout.on("data", (d) => (log += d));
  kind.stderr.on("data", (d) => (log += d));
  const ende = new Promise<number | null>((r) => kind.once("exit", (code) => r(code)));
  return { kind, ende, log: () => log };
}

async function ueWarteAlleGesund(port: number, v: ReturnType<typeof ueVerteiler>) {
  let gesund: Record<string, unknown> = {};
  for (let i = 0; i < 480 && !UE_FAECHER.every((f) => gesund[f] === true); i++) {
    await new Promise((r) => setTimeout(r, 250));
    try { gesund = (await (await fetch(`http://127.0.0.1:${port}/healthz`)).json()) as Record<string, unknown>; } catch { /* noch nicht offen */ }
  }
  assert.ok(UE_FAECHER.every((f) => gesund[f] === true), v.log());
}

const ueJson = async (r: Response) => (await r.json()) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function ueMitVerteiler(port: number, extra: Record<string, string>, f: (s: UeSaat, ruf: (fach: string, pfad: string, o?: { cookie?: string; methode?: string; body?: unknown }) => Promise<Response>, dir: string) => Promise<void>) {
  const dir = tmp();
  const saat = ueSaeen(dir, port);
  const v = ueVerteiler(dir, port, extra);
  try {
    await ueWarteAlleGesund(port, v);
    const einmal = (fach: string, pfad: string, o: { cookie?: string; methode?: string; body?: unknown } = {}) =>
      fetch(`http://127.0.0.1:${port}/${fach}/api/konto/uebersicht${pfad}`, {
        method: o.methode ?? "GET",
        headers: { ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.body !== undefined ? { "content-type": "application/json", origin: `http://localhost:${port}` } : {}) },
        body: o.body !== undefined ? JSON.stringify(o.body) : undefined,
      });
    // Auf einem langsamen Rechner reicht die Teilfrist der ersten Berechnung nicht immer: Dann steht ein Fach auf „wird-gerechnet“. Wie die Oberfläche
    // mit ?nachfrage=1 nachfragen (zählt nicht im Protokoll), bis alle Fächer fertig sind
    const ruf = async (fach: string, pfad: string, o: { cookie?: string; methode?: string; body?: unknown } = {}) => {
      let r = await einmal(fach, pfad, o);
      if (o.methode || !/^\/(klasse|kind|kind-fach)\//.test(pfad)) return r;
      for (let i = 0; i < 30 && r.status === 200; i++) {
        const { faecher } = (await r.clone().json()) as { faecher?: { status: string }[] };
        if (!faecher?.some((x) => x.status === "wird-gerechnet")) break;
        await new Promise((fertig) => setTimeout(fertig, 500));
        r = await einmal(fach, pfad.includes("?") ? pfad : `${pfad}?nachfrage=1`, o);
      }
      return r;
    };
    await f(saat, ruf, dir);
  } finally {
    v.kind.kill("SIGTERM");
    await v.ende;
  }
}

const ueZugriffe = (dir: string) => {
  const db = new DatabaseSync(path.join(dir, "merici.sqlite"), { readOnly: true });
  const z = db.prepare("SELECT art, gegenstand, zaehler FROM konto__zugriff ORDER BY gegenstand, art").all() as { art: string; gegenstand: string; zaehler: number }[];
  db.close();
  return z;
};

test("Übersicht mit vier Fach-Workern: Klasse aus jedem Fach als Koordinator, Zusammenführen, Rechte, Protokoll, interne Routen zu", async () => {
  await ueMitVerteiler(18830, {}, async (s, ruf, dir) => {
    // ohne Konto-Cookie 403 mit Code (nicht 401: der Browser meldet sich im Fach nicht ab), JSON
    for (const fach of UE_FAECHER) {
      const r = await ruf(fach, `/klasse/${encodeURIComponent(s.KEY.a5)}`);
      assert.equal(r.status, 403, fach);
      assert.equal((await ueJson(r)).code, "konto-anmeldung");
    }
    // eine ECHTE Fach-Sitzung (Lena ist in Musik angemeldet, die Zeile steht in der Datenbank) genügt für die Ansichten nie: nur die Konto-Sitzung zählt
    {
      assert.equal(s.fachCookieName, "mu_session");
      const id = s.fachCookie.slice(s.fachCookie.indexOf("=") + 1);
      const roh = new DatabaseSync(path.join(dir, "merici.sqlite"), { readOnly: true });
      const da = roh.prepare("SELECT count(*) AS n FROM musik__sessions WHERE id_hash = ?").get(crypto.createHash("sha256").update(id).digest("hex")) as { n: number };
      roh.close();
      assert.equal(da.n, 1, "die Fach-Sitzung ist echt");
      for (const fach of UE_FAECHER) {
        for (const pfad of [`/klasse/${encodeURIComponent(s.KEY.a5)}`, "/meine"]) {
          const r = await ruf(fach, pfad, { cookie: s.fachCookie });
          assert.equal(r.status, 403, `${fach}${pfad}`);
          assert.equal((await ueJson(r)).code, "konto-anmeldung");
        }
      }
      // mit beiden Cookies zählt nur das Konto-Cookie (die Ansicht läuft, das Fach-Cookie ändert nichts)
      assert.equal((await ruf("musik", "/meine", { cookie: `${s.fachCookie}; ${s.cookie.lena}` })).status, 200);
    }
    // erfundene Fach-Cookie-Namen mit Zufallswerten: ebenfalls 403
    for (const name of ["mm_session", "ae_session", "nutrotto_session", "mu_session"]) {
      const r = await ruf("mathe", `/klasse/${encodeURIComponent(s.KEY.a5)}`, { cookie: `${name}=${"x".repeat(40)}` });
      assert.equal(r.status, 403, name);
      assert.equal((await ueJson(r)).code, "konto-anmeldung");
    }
    // Kind-Sitzung 403
    {
      const r = await ruf("mathe", "/meine", { cookie: s.cookie.anna });
      assert.equal(r.status, 403);
      assert.equal((await ueJson(r)).code, "keine-berechtigung");
    }
    // meine: Klasse 5a mit Name, alle vier Fächer
    {
      const r = await ruf("physik", "/meine", { cookie: s.cookie.lena });
      assert.equal(r.status, 200);
      const m = await ueJson(r);
      assert.deepEqual(m.klassen.map((k: { name: string }) => k.name), ["Klasse 5a"]);
      assert.deepEqual(m.faecher, UE_FAECHER);
      assert.equal(m.admin, false);
    }
    // die Klasse als Koordinator jedes Fachs: gleiches Ergebnis (keine Rekursion, jedes Fach kann Koordinator sein)
    let erste: Record<string, any> | null = null; // eslint-disable-line @typescript-eslint/no-explicit-any
    for (const fach of UE_FAECHER) {
      const r = await ruf(fach, `/klasse/${encodeURIComponent(s.KEY.a5)}`, { cookie: s.cookie.lena });
      assert.equal(r.status, 200, `${fach}: ${JSON.stringify(await r.clone().json())}`);
      assert.match(r.headers.get("cache-control") ?? "", /no-store/);
      const k = await ueJson(r);
      assert.deepEqual(k.faecher.map((f: { fach: string }) => f.fach), UE_FAECHER);
      assert.ok(k.faecher.every((f: { status: string }) => f.status === "ok"), JSON.stringify(k.faecher));
      // Anna ist verknüpft und in allen vier Fächern, Ben in Mathe und Physik, Cleo nur in Mathe: je eine Zeile
      const namen = k.zeilen.map((z: { name: string }) => z.name).sort();
      assert.deepEqual(namen, ["anna", "ben", "cleo"], `${fach}: ${namen}`);
      const anna = k.zeilen.find((z: { name: string }) => z.name === "anna");
      assert.equal(anna.zellen.filter((c: unknown) => c !== null).length, 4);
      assert.equal(k.zeilen.find((z: { name: string }) => z.name === "ben").zellen.filter((c: unknown) => c !== null).length, 2);
      // Ulf ohne Konto-Zuordnung: je Fach eine eigene Zeile „nur dieses Fach“, nie zusammengeführt
      assert.deepEqual(k.ohneKonto.map((z: { nurFach: { fach: string } }) => z.nurFach.fach), ["mathe", "physik"]);
      assert.ok(k.ohneKonto.every((z: { personId: unknown }) => z.personId === null));
      assert.match(k.ohneKonto[0].evtlDasselbe, /physik/);
      // „bekannte Kinder“: größte Zahl eines Fachs (Mathe: Anna, Ben, Cleo, Ulf = 4), nicht die Summe der Zeilen
      assert.equal(k.bekannteKinder, 4);
      // kein Rang, keine Namen von Fach-Cookies im Ergebnis
      assert.doesNotMatch(JSON.stringify(k), /rang|rank|prozentrang/i);
      assert.doesNotMatch(r.headers.get("set-cookie") ?? "", /session/, "es entsteht nie eine Fach-Sitzung");
      if (erste) assert.deepEqual(k.zeilen.map((z: { name: string }) => z.name), erste.zeilen.map((z: { name: string }) => z.name));
      erste = k;
    }
    // Protokoll: eine Zeile je Lehrkraft, Art, Gegenstand und Tag, der Zähler wächst mit jeder geöffneten Ansicht (4 Aufrufe)
    assert.deepEqual(ueZugriffe(dir).filter((z) => z.art === "klasse").map((z) => [z.gegenstand, z.zaehler]), [[`klasse:${s.KEY.a5}`, 4]]);
    // ?nachfrage=1 ohne vorherige Antwort „wird-gerechnet“ ist keine Nachfrage, sondern eine normale Ansicht: Sie steht im Protokoll (kein Weg an ihm vorbei)
    await ruf("mathe", `/klasse/${encodeURIComponent(s.KEY.a5)}?nachfrage=1`, { cookie: s.cookie.lena });
    assert.deepEqual(ueZugriffe(dir).filter((z) => z.art === "klasse").map((z) => [z.gegenstand, z.zaehler]), [[`klasse:${s.KEY.a5}`, 5]]);

    // fremde Klasse: 404 wie „gibt es nicht“
    {
      const r = await ruf("mathe", `/klasse/${encodeURIComponent(s.KEY.b5)}`, { cookie: s.cookie.lena });
      assert.equal(r.status, 404);
      assert.equal((await ueJson(r)).code, "nicht-gefunden");
    }
    // Kind über alle Fächer: Anna als Lehrkraft der Klasse 5a; Lars darf sie nicht sehen
    {
      const r = await ruf("informatik", `/kind/${s.p.anna}`, { cookie: s.cookie.lena });
      assert.equal(r.status, 200, JSON.stringify(await r.clone().json()));
      const g = await ueJson(r);
      assert.equal(g.name, "anna");
      assert.equal(g.faecher.filter((f: { kennzahlen: unknown }) => f.kennzahlen).length, 4);
      assert.equal(g.vollstaendig, true);
      assert.equal((await ruf("mathe", `/kind/${s.p.anna}`, { cookie: s.cookie.lars })).status, 404);
      assert.equal((await ruf("mathe", `/kind/${s.p.dora}`, { cookie: s.cookie.lena })).status, 404);
    }
    // Plattform-Admin sieht jede Klasse und jedes Kind ohne Anker
    {
      assert.equal((await ruf("musik", `/klasse/${encodeURIComponent(s.KEY.b5)}`, { cookie: s.cookie.ada })).status, 200);
      assert.equal((await ruf("musik", `/kind/${s.p.dora}`, { cookie: s.cookie.ada })).status, 200);
      const m = await ueJson(await ruf("musik", "/meine", { cookie: s.cookie.ada }));
      assert.equal(m.admin, true);
      assert.ok(m.klassen.length >= 2);
    }
    // Kind ohne Konto-Zuordnung: nur dieses Fach (Ulf in Mathe), erreichbar über die Zeile der Klasse
    {
      const k = await ueJson(await ruf("physik", `/klasse/${encodeURIComponent(s.KEY.a5)}`, { cookie: s.cookie.lena }));
      const z = k.ohneKonto.find((x: { nurFach: { fach: string } }) => x.nurFach.fach === "mathe");
      const r = await ruf("physik", `/kind-fach/${z.nurFach.fach}/${encodeURIComponent(z.nurFach.kindId)}`, { cookie: s.cookie.lena });
      assert.equal(r.status, 200, JSON.stringify(await r.clone().json()));
      const g = await ueJson(r);
      assert.equal(g.personId, null);
      assert.equal(g.nurFach.fach, "mathe");
      assert.equal(g.faecher.length, 1);
      // fremdes Kind ohne Konto-Zuordnung (Lars ist nicht Lehrkraft der Klasse 5a): 404
      assert.equal((await ruf("physik", `/kind-fach/${z.nurFach.fach}/${encodeURIComponent(z.nurFach.kindId)}`, { cookie: s.cookie.lars })).status, 404);
      // Verknüpfung vorschlagen: ein Antrag, ein zweiter gleicher wird nicht doppelt angelegt
      const v = await ruf("physik", "/vorschlag", { cookie: s.cookie.lena, methode: "POST", body: { gruppenKey: s.KEY.a5, fach: "mathe", kindId: z.nurFach.kindId, text: "gehört zu Ulf in Physik" } });
      assert.equal(v.status, 200, JSON.stringify(await v.clone().json()));
      const v2 = await ruf("physik", "/vorschlag", { cookie: s.cookie.lena, methode: "POST", body: { gruppenKey: s.KEY.a5, fach: "mathe", kindId: z.nurFach.kindId } });
      assert.equal(v2.status, 200);
      const db = new DatabaseSync(path.join(dir, "merici.sqlite"), { readOnly: true });
      const n = (db.prepare("SELECT count(*) AS n FROM konto__antrag WHERE status = 'offen'").get() as { n: number }).n;
      db.close();
      assert.equal(n, 1, "kein doppelter Antrag");
      // für ein fremdes Kind kein Antrag
      assert.equal((await ruf("physik", "/vorschlag", { cookie: s.cookie.lars, methode: "POST", body: { gruppenKey: s.KEY.a5, fach: "mathe", kindId: z.nurFach.kindId } })).status, 404);
    }
    // die internen Routen sind für Browser nie erreichbar, auch nicht verkleidet
    for (const pfad of ["api/konto/kennzahlen/schule", "api/konto/Kennzahlen/schule", "api%2Fkonto/kennzahlen/schule"]) {
      const r = await fetch(`http://127.0.0.1:18830/mathe/${pfad}`, { headers: { cookie: s.cookie.ada } });
      assert.equal(r.status, 404, pfad);
    }
    // ohne Geheimnis direkt am Worker (Loopback-Port): 404
    // der Port muss wirklich antworten: ein Tippfehler im Port-Block oder ein nicht gestarteter Worker darf den Test nicht leer laufen lassen
    for (const port of UE_FAECHER.map((_, i) => fachPort(18830, i))) {
      const r = await fetch(`http://127.0.0.1:${port}/api/konto/kennzahlen/schule`, { headers: { cookie: s.cookie.ada } });
      assert.equal(r.status, 404, `Worker auf ${port}`);
    }
  });
});

test("Übersicht: fällt ein Fach aus (Testhaken), bleibt der Rest sichtbar mit Teilstatus; Ansicht, Protokoll einmal je Tag", async () => {
  await ueMitVerteiler(18831, { TESTSYSTEM_HINWEIS: "Testsystem", KONTO_TEST_AUSFALL: "physik" }, async (s, ruf, dir) => {
    for (const koordinator of ["mathe", "physik", "musik"]) {
      const r = await ruf(koordinator, `/klasse/${encodeURIComponent(s.KEY.a5)}`, { cookie: s.cookie.lena });
      // auch der Worker des ausgefallenen Fachs ist als Koordinator erreichbar: Das Testhaken wirkt auf seine internen Routen, also steht sein eigenes Fach
      // als „nicht erreichbar“, die übrigen bleiben sichtbar (Teilstatus statt Totalausfall)
      assert.equal(r.status, 200, `${koordinator}: ${JSON.stringify(await r.clone().json())}`);
      const k = await ueJson(r);
      const status = Object.fromEntries(k.faecher.map((f: { fach: string; status: string }) => [f.fach, f.status]));
      assert.equal(status.physik, "nicht-erreichbar", koordinator);
      assert.equal(status.mathe, "ok", koordinator);
      assert.equal(status.informatik, "ok", koordinator);
      assert.equal(status.musik, "ok", koordinator);
      // Zwischenstand und Ausfall: keine Hinweise, die alle Fächer brauchen, keine Reichweite
      assert.equal(k.hinweiseUnvollstaendig, true, koordinator);
      assert.equal(k.reichweite, null, koordinator);
      assert.deepEqual(k.hinweise.filter((h: { regel: string }) => ["A1", "A2", "A5", "A6", "A8"].includes(h.regel)), [], koordinator);
      assert.equal(k.zeilen.find((z: { name: string }) => z.name === "anna").zellen[1], null, "das ausgefallene Fach hat keine Zelle");
      assert.equal(k.zeilen.length, 3, "Anna, Ben, Cleo bleiben sichtbar");
    }
    // Kind: ebenso Teilstatus
    const g = await ueJson(await ruf("mathe", `/kind/${s.p.anna}`, { cookie: s.cookie.lena }));
    assert.equal(g.faecher.find((f: { fach: string }) => f.fach === "physik").status, "nicht-erreichbar");
    assert.equal(g.faecher.find((f: { fach: string }) => f.fach === "mathe").status, "ok");
    // Zugriffsprotokoll: eine Zeile je Lehrkraft, Art, Gegenstand und Tag mit Zähler; Zähler je Ansicht
    const vorher = ueZugriffe(dir);
    const klasse = vorher.filter((z) => z.art === "klasse");
    assert.equal(klasse.length, 1, "eine Zeile je Lehrkraft, Art, Gegenstand und Tag");
    assert.equal(klasse[0]!.gegenstand, `klasse:${s.KEY.a5}`);
    // Ohne Antwort „wird-gerechnet“ ist ?nachfrage=1 keine Nachfrage: Die Ansicht steht im Protokoll (der Zähler wächst, es bleibt eine Zeile)
    await ruf("mathe", `/klasse/${encodeURIComponent(s.KEY.a5)}?nachfrage=1`, { cookie: s.cookie.lena });
    const nachher = ueZugriffe(dir).filter((z) => z.art === "klasse");
    assert.deepEqual(nachher.map((z) => [z.gegenstand, z.zaehler]), [[klasse[0]!.gegenstand, klasse[0]!.zaehler + 1]]);
  });
});


// Verwaltung an der Wurzel (Plan einheitliche Anmeldung, Paket 17): /verwaltung → 301, /verwaltung/… an das Wurzel-Fach ohne das Präfix,
// index.html mit dem Manifest der Merici-App und der Marke, Referer-Rückfall, interne Routen zu. Ohne KONTO_VERWALTUNG wie vorher (404).
const VERWALTUNG_ENV = {
  FAECHER: "informatik,musik", KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", SESSION_SECRET: "verwaltung-test-geheimnis-0123456789",
} as const;

async function warteBeide(port: number) {
  let gesund: Record<string, unknown> = {};
  for (let i = 0; i < 240 && !(gesund.informatik === true && gesund.musik === true); i++) {
    await new Promise((r) => setTimeout(r, 250));
    try { gesund = (await (await fetch(`http://127.0.0.1:${port}/healthz`)).json()) as Record<string, unknown>; } catch { /* noch nicht offen */ }
  }
  return gesund;
}

test("Verwaltung an der Wurzel: Umleitung, Wurzel-Fach ohne Präfix, Manifest und Marke in der Seite, Referer-Rückfall, interne Routen zu", { timeout: 240_000 }, async () => {
  const dir = tmp();
  const port = 18801;
  const v = verteiler(dir, port, { ...VERWALTUNG_ENV, KONTO_VERWALTUNG: "an", KONTO_UEBERSICHT: "an" });
  const gesund = await warteBeide(port);
  try {
    assert.deepEqual([gesund.informatik, gesund.musik], [true, true], v.log());
    const hole = (pfad: string, kopf: Record<string, string> = {}) => fetch(`http://127.0.0.1:${port}${pfad}`, { redirect: "manual", headers: kopf });

    const um = await hole("/verwaltung");
    assert.equal(um.status, 301);
    assert.equal(um.headers.get("location"), "/verwaltung/");
    assert.equal((await hole("/verwaltung?von=start")).headers.get("location"), "/verwaltung/?von=start", "Abfrage bleibt erhalten");

    // die Seite: index.html des Wurzel-Fachs (Standardfach Informatik, Musik im Aufbau), nur wenn die Oberfläche gebaut ist
    if (fs.existsSync(path.join(ROOT, "apps/merici-informatik/dist/index.html"))) {
      const seite = await hole("/verwaltung/", { "Accept-Encoding": "br, gzip" });
      assert.equal(seite.status, 200);
      assert.equal(seite.headers.get("content-encoding"), null, "unkomprimiert, damit der Verteiler sie ändern kann");
      const html = await seite.text();
      assert.match(html, /<meta name="merici-verwaltung" content="an" \/>/);
      assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest" \/>/);
      assert.equal((html.match(/rel="manifest"/g) ?? []).length, 1, "nur das Manifest der Merici-App");
      assert.match(html, /<title>Merici Verwaltung<\/title>/);
      assert.doesNotMatch(html.slice(0, html.indexOf("</head>")), /Merici Informatik|icon\.svg" type="image\/svg\+xml" \/>[\s\S]*icon\.svg"/, "keine Kennzeichen des Fachs");
      assert.equal(Number(seite.headers.get("content-length") ?? Buffer.byteLength(html)), Buffer.byteLength(html), "Länge passt zur geänderten Seite");
    }

    // Abmelden nach Inaktivität (Paket 19): Skript und Stil der Startseite, der Ablauf kommt aus dem Kern
    for (const [name, art, inhalt] of [["sitzung.js", "text/javascript", /starteWaechter/], ["leerlauf-kern.js", "text/javascript", /export function starteWaechter/], ["leerlauf.css", "text/css", /leerlauf-frage/]] as const) {
      const r = await hole(`/${name}`);
      assert.equal(r.status, 200, name);
      assert.ok(r.headers.get("content-type")!.startsWith(art), name);
      assert.match(await r.text(), inhalt);
    }

    // /verwaltung/api/… geht ohne das Präfix an das Wurzel-Fach
    const config = await hole("/verwaltung/api/config");
    assert.equal(config.status, 200);
    assert.match(((await config.json()) as { schoolName: string }).schoolName, /Informatik/);
    // ein absoluter Pfad aus der Verwaltung (Referer unter /verwaltung/) zählt als Wurzel-Fach
    const rueckfall = await hole("/api/config", { Referer: `http://127.0.0.1:${port}/verwaltung/#/konten` });
    assert.equal(rueckfall.status, 200);
    assert.match(((await rueckfall.json()) as { schoolName: string }).schoolName, /Informatik/);
    // die Symbole kommen von der Startseite, auch aus einer Seite der Verwaltung heraus, nie vom Wurzel-Fach
    const herkunft = { Referer: `http://127.0.0.1:${port}/verwaltung/` };
    for (const [pfad, datei, art] of [["/verwaltung/merici-icon.svg", "merici-icon.svg", "image/svg+xml"], ["/verwaltung/merici-touch-icon.png", "apple-touch-icon.png", "image/png"]] as const) {
      const r = await hole(pfad, herkunft);
      assert.equal(r.status, 200, pfad);
      assert.ok(r.headers.get("content-type")!.startsWith(art), pfad);
      assert.ok(Buffer.from(await r.arrayBuffer()).equals(fs.readFileSync(path.join(ROOT, "apps/merici-alle/start", datei))), `${pfad} ist das Merici-Zeichen`);
    }
    // ohne Konto-Sitzung antwortet jede Route mit 401 oder 403, auch die Übersichten
    for (const p of ["ich", "konto/admin/status", "konto/fach/informatik/zuordnungen", "rollen", "einstellungen", "mcp/schluessel", "version", "uebersicht/meine", "uebersicht/schule"]) {
      const r = await hole(`/verwaltung/api/verwaltung/${p}`, { Cookie: "informatik_session=irgendwas" });
      assert.ok(r.status === 401 || r.status === 403, `${p}: ${r.status} ${await r.text()}`);
    }
    // unbekannte Seiten unter /verwaltung/ liefern nicht die Fach-App, sondern 404
    assert.equal((await hole("/verwaltung/foo")).status, 404);
    // interne Routen nie, auch nicht mit erratenem Kopf
    for (const p of ["/verwaltung/api/konto/intern/verwaltung/rollen-der-person", "/verwaltung/api/konto/kennzahlen/schule", "/informatik/api/konto/intern/verwaltung/rollen-der-person"]) {
      assert.equal((await hole(p, { "x-konto-intern": "geraten" })).status, 404, p);
    }
  } finally {
    v.kind.kill("SIGTERM");
    await v.ende;
  }
});

test("Verwaltung an der Wurzel: ohne KONTO_VERWALTUNG bleibt /verwaltung wie vorher (404), die Routen der Fächer antworten mit 404", { timeout: 240_000 }, async () => {
  const dir = tmp();
  const port = 18802;
  const v = verteiler(dir, port, { ...VERWALTUNG_ENV });
  const gesund = await warteBeide(port);
  try {
    assert.deepEqual([gesund.informatik, gesund.musik], [true, true], v.log());
    const hole = (pfad: string) => fetch(`http://127.0.0.1:${port}${pfad}`, { redirect: "manual" });
    assert.equal((await hole("/verwaltung")).status, 404);
    assert.equal((await hole("/verwaltung/")).status, 404);
    const ich = await hole("/informatik/api/verwaltung/ich");
    assert.equal(ich.status, 404);
    assert.equal(((await ich.json()) as { code?: string }).code, "verwaltung-aus");
  } finally {
    v.kind.kill("SIGTERM");
    await v.ende;
  }
});
