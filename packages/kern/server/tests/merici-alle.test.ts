// Gemeinsamer Container in einem Prozess (apps/merici-alle): Startentscheidung fail-closed, Umgebung je Fach-Thread, echter Start und Stopp.
// npx tsx --test packages/kern/server/tests/merici-alle.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { MERICI_ANWENDUNG, MERICI_LAYOUT_VERSION } from "../fach-db/fach-database.ts";
import { dateiStand } from "../merge/dateien.ts";
import { FAECHER, quellDatei } from "../merge/faecher.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const ALLE_DIR = path.join(ROOT, "apps/merici-alle");
const { startentscheidung, legeGesamtdateiAn, MERICI_ANWENDUNG: A2, MERICI_LAYOUT_VERSION: L2 } = (await import(path.join(ALLE_DIR, "startentscheidung.mjs"))) as {
  startentscheidung: (dir: string, env?: Record<string, string>) => { art: string; grund?: string; hinweise: string[] };
  legeGesamtdateiAn: (dir: string) => void;
  MERICI_ANWENDUNG: number;
  MERICI_LAYOUT_VERSION: number;
};
const { fachUmgebung, einzelDatei, kontoSchalterFehler, istKennzahlenPfad } = (await import(path.join(ALLE_DIR, "faecher.mjs"))) as {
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
  assert.deepEqual(kontoSchalterFehler({ KONTO_SCHICHT: "an" }), []);
  assert.deepEqual(kontoSchalterFehler({ MATHE__KONTO_SCHICHT: "an", MUSIK__KONTO_SCHICHT: "aus" }), ["MATHE__KONTO_SCHICHT", "MUSIK__KONTO_SCHICHT"]);
  // KONTO_ADMIN_UUIDS ist ebenso global: in jeder Fach-Umgebung gleich, mit Fach-Präfix ein Fehler, nie überschrieben
  assert.deepEqual(kontoSchalterFehler({ KONTO_ADMIN_UUIDS: "aaaa-bbbb" }), []);
  assert.deepEqual(kontoSchalterFehler({ PHYSIK__KONTO_ADMIN_UUIDS: "aaaa-bbbb" }), ["PHYSIK__KONTO_ADMIN_UUIDS"]);
  for (const f of faecher) assert.equal(fachUmgebung(f, { KONTO_ADMIN_UUIDS: "aaaa-bbbb", [`${f.toUpperCase()}__KONTO_ADMIN_UUIDS`]: "fremd" }, { ...o, faecher }).KONTO_ADMIN_UUIDS, "aaaa-bbbb", `${f}: globale Liste`);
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

test("istKennzahlenPfad: die internen Routen sind für Browser nie erreichbar, auch nicht verkleidet (Fach-Präfix, Groß-/Kleinschreibung, Kodierung, Punkt-Segmente, Rückwärts-Schrägstrich)", () => {
  for (const p of [
    "/api/konto/kennzahlen", "/api/konto/kennzahlen/schule", "/mathe/api/konto/kennzahlen/schule", "/informatik/api/konto/kennzahlen/klasse/uuid:x",
    "/mathe/api/konto/Kennzahlen/x", "/MATHE/API/KONTO/KENNZAHLEN/x", "/mathe/api%2Fkonto/kennzahlen/x", "/mathe/api/konto%2fkennzahlen/x",
    "/mathe//api//konto/kennzahlen/x", "/mathe/api/./konto/kennzahlen/x", "/mathe/api/konto/x/../kennzahlen/y", "/mathe/api\\konto\\kennzahlen",
    "/mathe/api/konto/kennzahlen%252fschule", "/mathe/%61pi/konto/kennzahlen/x", "/%E0%A4%A/kennzahlen",
  ]) assert.equal(istKennzahlenPfad(p), true, p);
  for (const p of ["/", "/mathe/", "/mathe/api/me", "/mathe/api/konto/me", "/mathe/api/konto/uebersicht/klasse/x", "/mathe/api/konto/kennzahlen-x", "/mathe/api/konto/kennzahlenx/y", "/mathe/kennzahlen", "/mathe/api/kennzahlen/x", "/bilder/x.webp"]) {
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
    env: { ...process.env, DATA_DIR: dir, FAECHER: "musik", PORT: String(port), PUBLIC_URL: `http://localhost:${port}`, TRUST_PROXY_HOPS: "0", MERICI_TEST_PRAEFIX: "", NODE_ENV: "production", ...extra },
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

async function startseite(extra: Record<string, string>, port: number) {
  const v = verteiler(tmp(), port, extra);
  try {
    assert.equal((await warteGesund(port, "musik")).musik, true, v.log());
    return await (await fetch(`http://127.0.0.1:${port}/`)).text();
  } finally {
    v.kind.kill("SIGTERM");
    await v.ende;
  }
}

test("Startseite: Musik als Fach im Aufbau (Standard) nur klein im Fuß, nicht als Kachel", async () => {
  const start = await startseite({}, 18797);
  assert.doesNotMatch(start, /<li data-fach=/);
  assert.match(start, /<footer class="aufbau">Im Aufbau: <a href="musik\/"><img src="musik\/icon.svg" alt="" \/>Musik<\/a><\/footer>/);
  assert.doesNotMatch(start, /\{\{/);
});

test("Startseite: FAECHER_IM_AUFBAU leer zeigt Musik als Kachel und keinen Fuß", async () => {
  const start = await startseite({ FAECHER_IM_AUFBAU: "" }, 18798);
  assert.match(start, /<li data-fach="musik"><a class="fach" href="musik\/">/);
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
    v.kind.kill("SIGTERM");
    assert.equal(await v.ende, 0, v.log());
    assert.deepEqual(kontoTabellen(dir), []);
  }
  // an mit zwei Fächern: ein Satz, kein Fach-Präfix davor
  {
    const dir = tmp();
    const port = 18800;
    const v = verteiler(dir, port, { FAECHER: faecher, KONTO_SCHICHT: "an" });
    assert.equal((await warteGesund(port, "musik")).musik, true, v.log());
    assert.equal((await warteGesund(port, "informatik")).informatik, true, v.log());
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
