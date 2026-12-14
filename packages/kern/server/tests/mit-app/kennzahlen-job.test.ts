// Job-Umbau für Kennzahlen (Paket 10a, class-compute.ts, class-jobs.ts, class-worker.ts): eigene Bahn mit eigener Warteschlange und
// eigenem Timeout, kein Rückfall in den Haupt-Thread, 503-Fehler (KennzahlenBusy) statt Verwerfen, Priorität, Teilaufträge je Klasse,
// Ruhezeit der Bahn, normale Bahn unberührt - npx tsx --test ../../packages/kern/server/tests/mit-app/kennzahlen-job.test.ts (in einer App)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildCatalog } from "@app/server/blocks.ts";
import { DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { resolveRange } from "@app/server/lernstand.ts";
import { createClassCompute, MAX_OFFENE_TEILE, type ClassCompute } from "../../class-compute.ts";
import type { KennzahlenKlassenJob, KennzahlenListenJob } from "../../class-jobs.ts";
import { busyAntwort, istKennzahlenBusy, KennzahlenBusy } from "../../kennzahlen/fehler.ts";
import "./kennzahlen-test-rechner.ts"; // trägt den Rechner im Haupt-Thread ein (Vergleich mit dem Haupt-Thread)

const RECHNER = pathToFileURL(path.join(import.meta.dirname, "kennzahlen-test-rechner.ts")).href;
const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b", "c"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));
const range = resolveRange({ zeitraum: "jahr" }, new Date().toLocaleDateString("sv-SE"));

function welt(opts: { imSpeicher?: boolean; worker?: boolean } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kz-job-"));
  const db: Db = openDatabase(opts.imSpeicher ? ":memory:" : path.join(dir, "test.sqlite"));
  const g = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const kid = (sub: string) => provisionUser(db, { sub, name: sub, groups: g }, options).user.id;
  const ids = [kid("anna"), kid("ben")];
  run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', 'a', 2, 5, 6, 80, ?, '[]')", ids[0]!, new Date().toISOString());
  const classId = get<{ id: string }>(db, "SELECT id FROM classes WHERE name = 'Klasse 5a'")!.id;
  const compute = createClassCompute({ db, catalog, builtinSheets: [], useWorker: opts.worker ?? true, kennzahlenModul: RECHNER });
  const close = () => { compute.close(); db.close(); fs.rmSync(dir, { recursive: true, force: true }); };
  return { db, ids, classId, compute, close };
}

const liste = (userIds: string[], modus = "", ms = 0): KennzahlenListenJob => ({ kind: "kennzahlen-liste", userIds, gruppe: "g", range, optionen: { modus, ms } });
const klasse = (id: string): KennzahlenKlassenJob => ({ kind: "kennzahlen-klasse", classId: id, range });
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const gehtSchief = async (p: Promise<unknown>) => { try { await p; } catch (error) { return error; } assert.fail("sollte scheitern"); };

test("Kennzahlen laufen in der eigenen Bahn, Antworten byteweise wie im Haupt-Thread, normale Zähler unberührt", async () => {
  const w = welt();
  try {
    const l = liste(w.ids, "", 0);
    const imWorker = await w.compute.runKennzahlen(l);
    assert.equal(imWorker, w.compute.runInline(l));
    const inhalt = JSON.parse(imWorker) as { kinder: { id: string; name: string; runden: number }[] };
    assert.deepEqual(inhalt.kinder.map((k) => [k.name, k.runden]), [["anna", 1], ["ben", 0]]);
    const k = klasse(w.classId);
    assert.equal(await w.compute.runKennzahlen(k), w.compute.runInline(k));
    assert.deepEqual({ ...w.compute.stats }, { worker: 0, inline: 0, kennzahlen: 2 }, "zwei in der Bahn der Kennzahlen, nichts in der normalen");
    assert.equal(w.compute.kennzahlenZustand.laeuft, true);
  } finally { w.close(); }
});

test("kein Rückfall im Haupt-Thread: Zeitüberschreitung gibt KennzahlenBusy, die Startseite der Lehrkraft rechnet weiter im normalen Worker", async () => {
  const w = welt();
  try {
    w.compute.kennzahlenGrenzen.timeoutMs = 300;
    // normaler Worker ist schon warm und rechnet
    await w.compute.run({ kind: "overview", classId: w.classId, range });
    const normalVorher = w.compute.stats.worker;
    const fehler = await gehtSchief(w.compute.runKennzahlen(liste(w.ids, "schlafen", 3000)));
    assert.ok(istKennzahlenBusy(fehler), String(fehler));
    assert.equal((fehler as KennzahlenBusy).grund, "zeitueberschreitung");
    assert.equal(w.compute.stats.inline, 0, "nichts im Haupt-Thread nachgerechnet");
    // normale Bahn: nicht ausgefallen, rechnet weiter im Worker
    assert.equal(w.compute.normalDownUntil, 0);
    assert.equal(w.compute.usesWorker, true);
    await w.compute.run({ kind: "overview", classId: w.classId, range });
    assert.equal(w.compute.stats.worker, normalVorher + 1);
    assert.equal(w.compute.stats.inline, 0);
    // die Kennzahlen-Bahn pausiert (Ausfallzustand), antwortet sofort mit 503 statt zu rechnen
    const spaeter = await gehtSchief(w.compute.runKennzahlen(liste(w.ids)));
    assert.ok(istKennzahlenBusy(spaeter));
    assert.equal((spaeter as KennzahlenBusy).grund, "ausgefallen");
    assert.ok((spaeter as KennzahlenBusy).retryAfterSec >= 1);
    assert.equal(w.compute.stats.inline, 0);
    const antwort = busyAntwort(spaeter as KennzahlenBusy);
    assert.equal(antwort.status, 503);
    assert.match(antwort.headers["Retry-After"], /^\d+$/);
    assert.equal(antwort.body.code, "ueberlastet");
    assert.doesNotMatch(antwort.body.error, /[—–]/);
  } finally { w.close(); }
});

test("Absturz des Rechen-Threads: KennzahlenBusy, normale Bahn unberührt", async () => {
  const w = welt();
  try {
    const fehler = await gehtSchief(w.compute.runKennzahlen(liste(w.ids, "absturz")));
    assert.ok(istKennzahlenBusy(fehler), String(fehler));
    assert.equal(w.compute.normalDownUntil, 0);
    assert.equal(w.compute.stats.inline, 0);
    assert.equal(w.compute.kennzahlenZustand.verfuegbar, false);
  } finally { w.close(); }
});

test("Fehler im Rechner ist kein Ausfall: normaler Fehler, Bahn bleibt benutzbar", async () => {
  const w = welt();
  try {
    const fehler = await gehtSchief(w.compute.runKennzahlen(liste(w.ids, "fehler")));
    assert.ok(!istKennzahlenBusy(fehler));
    assert.match((fehler as Error).message, /Testfehler im Rechner/);
    assert.equal(w.compute.kennzahlenZustand.verfuegbar, true);
    assert.equal(JSON.parse(await w.compute.runKennzahlen(liste(w.ids))).art, "liste");
  } finally { w.close(); }
});

test("Warteschlange voll: KennzahlenBusy (503) statt Verwerfen oder Rechnen im Haupt-Thread, getrennt nach Priorität", async () => {
  const w = welt();
  try {
    w.compute.kennzahlenGrenzen.maxHigh = 2;
    w.compute.kennzahlenGrenzen.maxLow = 1;
    const laeuft = w.compute.runKennzahlen(liste(w.ids, "schlafen", 400));          // läuft
    const h1 = w.compute.runKennzahlen(liste(w.ids));                               // wartet
    const h2 = w.compute.runKennzahlen(liste(w.ids));                               // wartet
    const h3 = await gehtSchief(w.compute.runKennzahlen(liste(w.ids)));              // voll
    assert.ok(istKennzahlenBusy(h3));
    assert.equal((h3 as KennzahlenBusy).grund, "warteschlange-voll");
    const l1 = w.compute.runKennzahlen(klasse("test:schlafen:0"), { low: true });   // wartet (niedrig)
    const l2 = await gehtSchief(w.compute.runKennzahlen(klasse("test:schlafen:0"), { low: true }));
    assert.ok(istKennzahlenBusy(l2), "niedrige Priorität: auch 503, kein stilles Verwerfen");
    assert.equal(busyAntwort(l2 as KennzahlenBusy).status, 503);
    // alle angenommenen Aufträge werden gerechnet
    const alle = await Promise.all([laeuft, h1, h2, l1]);
    assert.equal(alle.length, 4);
    assert.equal(w.compute.stats.inline, 0);
    assert.equal(w.compute.stats.kennzahlen, 4);
  } finally { w.close(); }
});

test("Priorität: Ansichten (hoch) laufen vor Teilaufträgen der Schule (niedrig)", async () => {
  const w = welt();
  try {
    const reihenfolge: string[] = [];
    const merke = (name: string) => (text: string) => { reihenfolge.push(name); return text; };
    const erster = w.compute.runKennzahlen(klasse("test:schlafen:150"), { low: true }).then(merke("niedrig-1"));
    const zweiter = w.compute.runKennzahlen(klasse("test:schlafen:0"), { low: true }).then(merke("niedrig-2"));
    const hoch = w.compute.runKennzahlen(liste(w.ids)).then(merke("hoch"));
    await Promise.all([erster, zweiter, hoch]);
    assert.deepEqual(reihenfolge, ["niedrig-1", "hoch", "niedrig-2"]);
  } finally { w.close(); }
});

test("runTeile: höchstens drei Teilaufträge gleichzeitig offen, Ergebnis in der Reihenfolge der Klassen", async () => {
  const w = welt();
  try {
    const jobs = Array.from({ length: 10 }, (_, i) => klasse(`test:schlafen:${20 + i}`));
    let hoechstens = 0;
    const beobachter = setInterval(() => { hoechstens = Math.max(hoechstens, w.compute.kennzahlenZustand.wartend); }, 2);
    const ergebnis = await w.compute.runTeile(jobs);
    clearInterval(beobachter);
    assert.deepEqual(ergebnis.map((r) => r.classId), jobs.map((j) => j.classId));
    assert.deepEqual(ergebnis.map((r) => (JSON.parse(r.text) as { classId: string }).classId), jobs.map((j) => j.classId));
    assert.ok(hoechstens >= 1 && hoechstens <= MAX_OFFENE_TEILE, `offen höchstens ${MAX_OFFENE_TEILE}, gesehen ${hoechstens}`);
    assert.equal(w.compute.stats.kennzahlen, 10);
    assert.deepEqual(await w.compute.runTeile([]), []);
  } finally { w.close(); }
});

test("runTeile: ist die niedrige Warteschlange voll, bricht der Satz mit KennzahlenBusy ab (kein Teilergebnis)", async () => {
  const w = welt();
  try {
    w.compute.kennzahlenGrenzen.maxLow = 1;
    const jobs = Array.from({ length: 6 }, (_, i) => klasse(`test:schlafen:${150 + i}`));
    const fehler = await gehtSchief(w.compute.runTeile(jobs, { parallel: 3 }));
    assert.ok(istKennzahlenBusy(fehler));
    assert.equal(w.compute.stats.inline, 0);
  } finally { w.close(); }
});

test("Ruhezeit: die Bahn beendet ihren Thread ohne Aufträge und startet bei Bedarf neu (ohne Ausfallzustand)", async () => {
  const w = welt();
  try {
    w.compute.kennzahlenGrenzen.idleMs = 150;
    assert.equal(w.compute.kennzahlenZustand.laeuft, false, "ohne Nutzung kein Thread");
    await w.compute.runKennzahlen(liste(w.ids));
    assert.equal(w.compute.kennzahlenZustand.laeuft, true);
    await pause(500);
    assert.equal(w.compute.kennzahlenZustand.laeuft, false, "nach der Ruhezeit beendet");
    assert.equal(w.compute.kennzahlenZustand.verfuegbar, true, "kein Ausfall");
    assert.equal(JSON.parse(await w.compute.runKennzahlen(liste(w.ids))).art, "liste");
    assert.equal(w.compute.stats.kennzahlen, 2);
  } finally { w.close(); }
});

test("ohne Worker (Datenbank im Speicher oder CLASS_WORKER aus): 503 „kein-worker“; nur Tests und Entwicklung rechnen im Haupt-Thread", async () => {
  for (const opts of [{ imSpeicher: true }, { worker: false }]) {
    const w = welt(opts);
    try {
      const fehler = await gehtSchief(w.compute.runKennzahlen(liste(w.ids)));
      assert.ok(istKennzahlenBusy(fehler));
      assert.equal((fehler as KennzahlenBusy).grund, "kein-worker");
      assert.equal(w.compute.stats.inline, 0);
      (w.compute as ClassCompute).kennzahlenImHauptThread = true;
      assert.equal(JSON.parse(await w.compute.runKennzahlen(liste(w.ids))).art, "liste");
      assert.equal(w.compute.stats.inline, 1);
    } finally { w.close(); }
  }
});

test("beendetes Rechenhaus: wartende Kennzahlen-Aufträge enden als KennzahlenBusy, nichts bleibt hängen", async () => {
  const w = welt();
  try {
    const laeuft = w.compute.runKennzahlen(liste(w.ids, "schlafen", 300));
    const wartet = w.compute.runKennzahlen(liste(w.ids));
    w.compute.close();
    const [a, b] = await Promise.allSettled([laeuft, wartet]);
    assert.equal(a.status, "rejected");
    assert.equal(b.status, "rejected");
    assert.ok(istKennzahlenBusy((a as PromiseRejectedResult).reason) && istKennzahlenBusy((b as PromiseRejectedResult).reason));
    const danach = await gehtSchief(w.compute.runKennzahlen(liste(w.ids)));
    assert.equal((danach as KennzahlenBusy).grund, "beendet");
  } finally { w.close(); }
});
