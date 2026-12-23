// Merici-App als Ganzes gegen die echte App (Plan einheitliche Anmeldung, Paket 16 und Ergänzung): Versand an die Geräte der Konto-Person mit
// Fach vorn im Titel und Ziel /<fach>/#/…, nur gewählte Fächer, Sperre und Abmeldung vor dem Versand, Benachrichtigungen für alle Fächer vor
// push_prefs, Routen /api/konto/push (Startseite, nur Konto-Sitzung) und /api/mail/konto. Ohne KONTO_SITZUNG wie vorher.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/konto-push.test.ts   (in einer App; läuft in allen vieren)

import { ALLE_MIT_EIGENEM } from "./eigenes-fach.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Hono } from "hono";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config } from "@app/server/config.ts";
import { all, nowIso, openDatabase, run, type Db } from "@app/server/db.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { kontoNachLogin } from "../../konto/personen.ts";
import { abmeldeMarke, sperren } from "../../konto/operationen.ts";
import { legeKontoSitzungAn } from "../../konto/sitzung.ts";
import { probeErlaubt } from "../../konto/routen.ts";
import { kontoVapid, setzeBenachrichtigung, speichereKontoAbo } from "../../konto/push-konto.ts";
import { enqueuePush, processPushQueue, pushEnabled, setPushPref } from "../../push/store.ts";
import { generateVapidKeys, type PushMessage, type PushOutcome, type VapidKeys } from "../../push/webpush.ts";
import { fachName } from "../../../src/shared/konto-types.ts";
import { offeneHausaufgaben, setzeOffenKatalog } from "../../push/offen.ts";
import { activities, registerActivity } from "../../activity-registry.ts";

const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: [{ id: "a", title: "Übung a", coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } }] }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));
const GEHEIM = "push-app-test-geheimnis-0123456789abcdef";
const FAECHER = ALLE_MIT_EIGENEM;
const MIT = { MERICI_TEST_PRAEFIX: "1", KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", KONTO_SITZUNG_FAECHER: FAECHER, FAECHER, KONTO_CODE_GEHEIMNIS: GEHEIM };
const OHNE_SITZUNG = { ...MIT, KONTO_SITZUNG: undefined };
const TAG = new Date("2026-12-04T10:00:00Z");   // 11 Uhr Berlin, keine Ruhezeit
const FACH_KEYS: VapidKeys = { ...generateVapidKeys(), subject: "mailto:test@example.org" };

async function mitUmgebung<T>(env: Record<string, string | undefined>, f: () => Promise<T> | T): Promise<T> {
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { alt[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { return await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}
type Roh = { prepare(s: string): { all(...p: unknown[]): Record<string, unknown>[]; get(...p: unknown[]): Record<string, unknown> | undefined; run(...p: unknown[]): unknown }; exec(s: string): void };
const roh = (db: Db) => (db as unknown as { roh(): Roh }).roh();
const eigenesFach = (db: Db) => (db as unknown as { fach: string }).fach;
const anderesFach = (db: Db) => (eigenesFach(db) === "physik" ? "mathe" : "physik");
const geraet = (n: number) => ({ endpoint: `https://web.push.apple.com/merici-${n}`, p256dh: crypto.createECDH("prime256v1").generateKeys().toString("base64url"), auth: crypto.randomBytes(16).toString("base64url") });

/** Kind „k1“ im Fach der App, verknüpft mit einer Fach-Person in einem anderen Fach (nur Konto-Zeilen) */
function welt() {
  const db = openDatabase(":memory:");
  run(db, "INSERT INTO users (id, sub, name, role, origin, created_at) VALUES ('k1', 'sub-k1', 'Anna', 'student', 'iserv', ?)", nowIso());
  kontoNachLogin(db, { userId: "k1", rolle: "student", sub: "sub-k1", uuid: "uuid-k1" });
  const person = roh(db).prepare("SELECT person_id FROM konto__zuordnung WHERE user_id = 'k1'").get()!.person_id as string;
  roh(db).prepare("INSERT INTO konto__zuordnung (fach, user_id, person_id, quelle, rolle, stand, created_at) VALUES (?, 'k1p', ?, 'auto', 'student', 'x', ?)").run(anderesFach(db), person, nowIso());
  const gesendet: { endpoint: string; message: PushMessage; keys: VapidKeys }[] = [];
  const senden = async (sub: { endpoint: string }, message: PushMessage, keys: VapidKeys): Promise<PushOutcome> => { gesendet.push({ endpoint: sub.endpoint, message, keys }); return { ok: true }; };
  const kind = { id: "k1", role: "student" as const };
  const nachricht = (fach: string) => ({ title: "Erinnerung: Hausaufgabe bis morgen", body: "Noch offen.", url: `https://merici.example/${fach}/#/hausaufgaben`, tag: "hausaufgaben" });
  const einreihen = () => enqueuePush(db, { userId: "k1", kind: "hausaufgaben", message: nachricht(eigenesFach(db)) }, TAG);
  const queue = () => all<{ state: string }>(db, "SELECT state FROM push_queue ORDER BY created_at, rowid");
  return { db, person, gesendet, senden, kind, einreihen, queue, abos: () => Number(roh(db).prepare("SELECT count(*) AS n FROM konto__push_abo").get()!.n) };
}

test("Mitteilung erreicht das Gerät der Merici-App: Fach vorn im Titel, Ziel /<fach>/#/…, Schlüssel für alle Fächer, offene Hausaufgaben", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const fach = eigenesFach(w.db);
    speichereKontoAbo(roh(w.db) as never, w.person, geraet(1), [fach]);
    setzeBenachrichtigung(roh(w.db) as never, w.person, "hausaufgaben", null, "an");
    assert.equal(w.einreihen(), "eingereiht", "ohne Gerät im Fach, aber mit Gerät der Merici-App");
    assert.equal(await processPushQueue(w.db, FACH_KEYS, TAG, 30, w.senden), 1);
    assert.equal(w.gesendet.length, 1);
    const [g] = w.gesendet;
    assert.equal(g.endpoint, geraet(1).endpoint);
    assert.equal(g.message.title, `${fachName(fach)}: Erinnerung: Hausaufgabe bis morgen`);
    assert.equal(g.message.url, `/${fach}/#/hausaufgaben`);
    assert.equal(g.message.fach, fach);
    assert.equal(g.message.offen, 0, "keine offenen Hausaufgaben");
    assert.equal(g.keys.publicKey, kontoVapid()!.publicKey, "Schlüssel der Merici-App, nicht der des Fachs");
    assert.ok(roh(w.db).prepare("SELECT last_ok_at FROM konto__push_abo").get()!.last_ok_at, "Zustellung vermerkt");
  });
});

test("Zähler am Symbol: offene Hausaufgaben ohne zurückgezogene Übungen, dazu die offenen Hausaufgaben weiterer Arten (Kurse)", () => mitUmgebung(MIT, () => {
  const w = welt();
  const jetzt = new Date("2026-12-04T10:00:00Z");
  run(w.db, "INSERT INTO classes (id, name, source, created_at) VALUES ('c1', '5a', 'manual', ?)", nowIso());
  run(w.db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES ('c1', 'k1', 'student', 'manual', ?)", nowIso());
  const zuweisung = (id: string, block: string, frist: string) =>
    run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, created_at) VALUES (?, 'c1', 'block', ?, 1, 6, ?, ?)", id, block, frist, nowIso());
  zuweisung("h1", "a", "2026-12-05");
  zuweisung("h2", "weg", "2026-12-06");
  zuweisung("h3", "a", "2026-12-01");   // Termin vorbei: zählt nicht
  const vorher = [...activities()];
  try {
    setzeOffenKatalog(null);
    assert.equal(offeneHausaufgaben(w.db, "k1", jetzt), 2, "ohne Katalog zählt die zurückgezogene mit");
    setzeOffenKatalog(new Map([["a", { withdrawn: false }], ["weg", { withdrawn: true }]]));
    assert.equal(offeneHausaufgaben(w.db, "k1", jetzt), 1, "zurückgezogen zählt nicht");
    registerActivity({ id: "test-offen", offeneHausaufgaben: (_db, kind, heute) => (kind === "k1" && heute === "2026-12-04" ? 3 : 0) });
    assert.equal(offeneHausaufgaben(w.db, "k1", jetzt), 4, "Kurs-Hausaufgaben kommen dazu");
  } finally {
    setzeOffenKatalog(null);
    const i = (activities() as unknown[]).findIndex((a) => (a as { id: string }).id === "test-offen");
    if (i >= 0) (activities() as unknown[]).splice(i, 1);
    assert.equal(activities().length, vorher.length);
  }
}));

test("Ein Fach, das auf dem Gerät nicht gewählt ist, schickt nichts dorthin", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    speichereKontoAbo(roh(w.db) as never, w.person, geraet(2), [anderesFach(w.db)]);
    setzeBenachrichtigung(roh(w.db) as never, w.person, "hausaufgaben", null, "an");
    assert.equal(w.einreihen(), "ohne-geraet");
    // mit einem Gerät im Fach: nur dorthin
    run(w.db, "INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth, created_at) VALUES ('f1', 'k1', 'https://fcm.googleapis.com/fcm/send/fach', ?, ?, ?)", geraet(3).p256dh, geraet(3).auth, nowIso());
    assert.equal(w.einreihen(), "eingereiht");
    await processPushQueue(w.db, FACH_KEYS, TAG, 30, w.senden);
    assert.deepEqual(w.gesendet.map((g) => g.endpoint), ["https://fcm.googleapis.com/fcm/send/fach"]);
    assert.equal(w.gesendet[0].message.title, "Erinnerung: Hausaufgabe bis morgen", "Fach-App: Titel wie bisher");
    assert.equal(w.gesendet[0].keys.publicKey, FACH_KEYS.publicKey);
  });
});

test("Benachrichtigungen für alle Fächer: global aus und Fach an, global an und Fach aus, ohne Konto-Eintrag push_prefs", async () => {
  await mitUmgebung(MIT, () => {
    const w = welt();
    const fach = eigenesFach(w.db);
    const r = roh(w.db) as never;
    assert.equal(pushEnabled(w.db, w.kind, "hausaufgaben"), false, "Standard: aus");
    setPushPref(w.db, w.kind, "hausaufgaben", true);
    assert.equal(pushEnabled(w.db, w.kind, "hausaufgaben"), true, "ohne Konto-Eintrag gilt push_prefs");
    setzeBenachrichtigung(r, w.person, "hausaufgaben", null, "aus");
    assert.equal(pushEnabled(w.db, w.kind, "hausaufgaben"), false, "alle Fächer aus schlägt push_prefs");
    setzeBenachrichtigung(r, w.person, "hausaufgaben", fach, "an");
    assert.equal(pushEnabled(w.db, w.kind, "hausaufgaben"), true, "global aus, dieses Fach an");
    setzeBenachrichtigung(r, w.person, "hausaufgaben", null, "an");
    setzeBenachrichtigung(r, w.person, "hausaufgaben", fach, "aus");
    assert.equal(pushEnabled(w.db, w.kind, "hausaufgaben"), false, "global an, dieses Fach aus");
    setzeBenachrichtigung(r, w.person, "hausaufgaben", fach, "wie-alle");
    assert.equal(pushEnabled(w.db, w.kind, "hausaufgaben"), true, "wie alle: an");
    assert.equal(all(w.db, "SELECT * FROM push_prefs WHERE user_id = 'k1'").length, 1, "push_prefs bleibt stehen (Rückfallstufe)");
  });
});

test("Sperre und Abmeldung schlagen alles: nichts wird gesendet, die Geräte fallen weg", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const fach = eigenesFach(w.db);
    speichereKontoAbo(roh(w.db) as never, w.person, geraet(4), [fach], "2026-12-01T08:00:00.000Z");
    setzeBenachrichtigung(roh(w.db) as never, w.person, "hausaufgaben", null, "an");
    assert.equal(w.einreihen(), "eingereiht");
    abmeldeMarke(roh(w.db) as never, w.person, "2026-12-02T08:00:00.000Z");
    await processPushQueue(w.db, FACH_KEYS, TAG, 30, w.senden);
    assert.equal(w.gesendet.length, 0, "Gerät von vor der Abmeldung bekommt nichts");
    assert.deepEqual(w.queue().map((q) => q.state), ["uebersprungen"]);
    assert.equal(w.abos(), 0);

    speichereKontoAbo(roh(w.db) as never, w.person, geraet(5), [fach]);
    assert.equal(w.einreihen(), "eingereiht");
    sperren(roh(w.db) as never, w.person);
    speichereKontoAbo(roh(w.db) as never, w.person, geraet(6), [fach]);
    await processPushQueue(w.db, FACH_KEYS, TAG, 30, w.senden);
    assert.equal(w.gesendet.length, 0, "gesperrt: nichts");
    assert.equal(w.queue()[1].state, "uebersprungen");
    assert.equal(w.abos(), 0, "auch das später angemeldete Gerät ist weg");
  });
});

test("Kein Versand an Geräte der Merici-App, wenn KONTO_SITZUNG aus ist; die Fach-Einstellung gilt wieder", async () => {
  const w = await mitUmgebung(MIT, () => {
    const w = welt();
    speichereKontoAbo(roh(w.db) as never, w.person, geraet(7), [eigenesFach(w.db)]);
    setzeBenachrichtigung(roh(w.db) as never, w.person, "hausaufgaben", null, "an");
    return w;
  });
  await mitUmgebung(OHNE_SITZUNG, async () => {
    assert.equal(pushEnabled(w.db, w.kind, "hausaufgaben"), false, "Konto-Eintrag gilt nicht, push_prefs fehlt");
    setPushPref(w.db, w.kind, "hausaufgaben", true);
    assert.equal(w.einreihen(), "ohne-geraet");
    run(w.db, "INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth, created_at) VALUES ('f2', 'k1', 'https://fcm.googleapis.com/fcm/send/f2', ?, ?, ?)", geraet(8).p256dh, geraet(8).auth, nowIso());
    assert.equal(w.einreihen(), "eingereiht");
    await processPushQueue(w.db, FACH_KEYS, TAG, 30, w.senden);
    assert.deepEqual(w.gesendet.map((g) => g.endpoint), ["https://fcm.googleapis.com/fcm/send/f2"]);
  });
});

function bauen(db: Db) {
  return createApp({ db, config: { ...config, logRequests: false, publicUrl: "http://localhost:3000" }, secret: "geheimnis", catalog });
}
const kopf = (cookie: string) => ({ cookie, "content-type": "application/json", origin: "http://localhost:3000", "sec-fetch-site": "same-origin" });

test("Startseite: /api/konto/push mit Konto-Sitzung ohne Fach-Cookie meldet an, wählt Fächer, meldet ab; ohne Konto-Sitzung nicht verfügbar", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const fach = eigenesFach(w.db);
    roh(w.db).prepare("UPDATE konto__zuordnung SET claims_stand = '2020-01-01T00:00:00.000Z'").run();
    const hilfe = new Hono();
    hilfe.get("/", (c) => c.json({ ok: legeKontoSitzungAn(w.db, c, w.person, { secure: config.cookieSecure }) }));
    const cookie = (await hilfe.request("/")).headers.getSetCookie().map((s) => s.split(";")[0]).join("; ");
    const app = bauen(w.db);
    const stand = await (await app.request("/api/konto/push", { headers: kopf(cookie) })).json();
    assert.equal(stand.verfuegbar, true);
    assert.equal(stand.publicKey, kontoVapid()!.publicKey);
    assert.deepEqual(stand.faecher.map((f: { fach: string }) => f.fach).sort(), [fach, anderesFach(w.db)].sort());
    const g = geraet(9);
    const body = { endpoint: g.endpoint, keys: { p256dh: g.p256dh, auth: g.auth }, device: "iPad, Merici-App", faecher: [fach, "musik", "x"] };
    const res = await app.request("/api/konto/push/abo", { method: "POST", headers: kopf(cookie), body: JSON.stringify(body) });
    assert.equal(res.status, 200);
    assert.deepEqual((await res.json()).abo.faecher, [fach], "nur Fächer der Person");
    assert.equal((await app.request("/api/konto/push/abo", { method: "POST", headers: kopf(cookie), body: JSON.stringify({ ...body, endpoint: "https://boese.example/x" }) })).status, 400);
    const s = await (await app.request("/api/konto/push/stand", { method: "POST", headers: kopf(cookie), body: JSON.stringify({ endpoint: g.endpoint }) })).json();
    assert.deepEqual(s.abo.faecher, [fach]);
    // Test-Mitteilung gedrosselt (fünf in zehn Minuten je Person): die fünf erlaubten hier ohne Versand verbraucht, die sechste kommt nie beim
    // Push-Dienst an
    for (let i = 0; i < 5; i++) probeErlaubt(w.person);
    assert.equal((await app.request("/api/konto/push/probe", { method: "POST", headers: kopf(cookie), body: JSON.stringify({ endpoint: g.endpoint }) })).status, 429);
    const weg = await (await app.request("/api/konto/push/abo", { method: "DELETE", headers: kopf(cookie), body: JSON.stringify({ endpoint: g.endpoint }) })).json();
    assert.equal(weg.entfernt, true, "der Browser darf kündigen");
    assert.equal(w.abos(), 0);
    // ohne Anmeldung
    assert.equal((await (await app.request("/api/konto/push")).json()).verfuegbar, false);
  });
  await mitUmgebung(OHNE_SITZUNG, async () => {
    const app = bauen(openDatabase(":memory:"));
    const stand = await (await app.request("/api/konto/push")).json();
    assert.deepEqual(stand, { verfuegbar: false, publicKey: null, faecher: [] });
  });
});

test("Abmelden in einem Fach ohne Konto-Sitzung: DELETE /api/konto/push/abo lässt das Abo stehen und sagt dem Browser, nicht zu kündigen", async () => {
  const w = await mitUmgebung(MIT, () => {
    const w = welt();
    speichereKontoAbo(roh(w.db) as never, w.person, geraet(10), [eigenesFach(w.db)]);
    return w;
  });
  await mitUmgebung(OHNE_SITZUNG, async () => {
    const app = bauen(w.db);
    const id = crypto.randomBytes(32).toString("base64url");
    run(w.db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, 'k1', ?, '2999-01-01T00:00:00.000Z', ?)", crypto.createHash("sha256").update(id).digest("hex"), nowIso(), nowIso());
    const antwort = await (await app.request("/api/konto/push/abo", { method: "DELETE", headers: kopf(`${SESSION_COOKIE}=${id}`), body: JSON.stringify({ endpoint: geraet(10).endpoint }) })).json();
    assert.equal(antwort.entfernt, false);
    assert.equal(w.abos(), 1, "Abo bleibt auf dem Server");
  });
});

test("Versand streng: Ist die Einstellung des Kontos nicht lesbar, bleibt die Mitteilung liegen statt nach push_prefs zu gehen", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    setPushPref(w.db, w.kind, "hausaufgaben", true);
    setzeBenachrichtigung(roh(w.db) as never, w.person, "hausaufgaben", null, "aus");
    run(w.db, "INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth, created_at) VALUES ('f3', 'k1', 'https://fcm.googleapis.com/fcm/send/f3', ?, ?, ?)", geraet(11).p256dh, geraet(11).auth, nowIso());
    run(w.db, "INSERT INTO push_queue (id, user_id, kind, message_json, created_at, next_try_at) VALUES ('q1', 'k1', 'hausaufgaben', ?, ?, ?)", JSON.stringify({ title: "x", body: "y" }), TAG.toISOString(), TAG.toISOString());
    // Konto-Ebene kaputt (steht hier für „Datenbank besetzt“ o. ä.): kontoBenachrichtigung wirft
    roh(w.db).exec("ALTER TABLE konto__benachrichtigung RENAME TO konto__benachrichtigung_weg");
    try {
      assert.equal(pushEnabled(w.db, w.kind, "hausaufgaben"), true, "Anzeige: Rückfall auf push_prefs");
      assert.equal(await processPushQueue(w.db, FACH_KEYS, TAG, 30, w.senden), 0);
      assert.equal(w.gesendet.length, 0, "nichts gesendet");
      assert.deepEqual(w.queue().map((q) => q.state), ["wartet"], "liegt für den nächsten Lauf");
    } finally {
      roh(w.db).exec("ALTER TABLE konto__benachrichtigung_weg RENAME TO konto__benachrichtigung");
    }
    await processPushQueue(w.db, FACH_KEYS, TAG, 30, w.senden);
    assert.equal(w.gesendet.length, 0, "lesbar: „alle Fächer aus“ gilt");
    assert.deepEqual(w.queue().map((q) => q.state), ["uebersprungen"]);
  });
});

test("/api/mail/konto: Liste je Art mit „In allen Fächern“ und je Fach; /api/mail zeigt die Zeile dieses Fachs; ohne Konto 404", async () => {
  const keys = generateVapidKeys();
  await mitUmgebung({ ...MIT, VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey }, async () => {
    const w = welt();
    const fach = eigenesFach(w.db);
    const app = bauen(w.db);
    const id = crypto.randomBytes(32).toString("base64url");
    run(w.db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, 'k1', ?, '2999-01-01T00:00:00.000Z', ?)", crypto.createHash("sha256").update(id).digest("hex"), nowIso(), nowIso());
    const cookie = `${SESSION_COOKIE}=${id}`;
    let liste = await (await app.request("/api/mail/konto", { headers: kopf(cookie) })).json();
    const ha = liste.arten.find((a: { art: string }) => a.art === "hausaufgaben");
    assert.equal(ha.alle, null);
    assert.deepEqual(Object.keys(ha.faecher).sort(), [fach, anderesFach(w.db)].sort());
    assert.equal(ha.faecher[fach], "wie-alle");
    // „Immer bei Hausaufgaben“ ist ein Klick
    liste = await (await app.request("/api/mail/konto", { method: "PUT", headers: kopf(cookie), body: JSON.stringify({ art: "hausaufgaben", fach: null, wert: "an" }) })).json();
    assert.equal(liste.arten.find((a: { art: string }) => a.art === "hausaufgaben").alle, true);
    assert.equal(pushEnabled(w.db, w.kind, "hausaufgaben"), true);
    assert.equal((await app.request("/api/mail/konto", { method: "PUT", headers: kopf(cookie), body: JSON.stringify({ art: "meldungen", fach: null, wert: "an" }) })).status, 400, "Art gibt es für das Kind nicht");
    for (const unsinn of ["constructor", "toString", "__proto__", "hasOwnProperty"]) {
      assert.equal((await app.request("/api/mail/konto", { method: "PUT", headers: kopf(cookie), body: JSON.stringify({ art: "hausaufgaben", fach: unsinn, wert: "aus" }) })).status, 400, unsinn);
    }
    const fremd = FAECHER.split(",").find((f) => f !== fach && f !== anderesFach(w.db))!;
    assert.equal((await app.request("/api/mail/konto", { method: "PUT", headers: kopf(cookie), body: JSON.stringify({ art: "hausaufgaben", fach: fremd, wert: "aus" }) })).status, 400, "Fach ohne Zuordnung");
    assert.equal(Number(roh(w.db).prepare("SELECT count(*) AS n FROM konto__benachrichtigung WHERE fach = ?").get(fremd)!.n), 0);
    // im Fach: Zeile nur für dieses Fach
    let mail = await (await app.request("/api/mail", { headers: kopf(cookie) })).json();
    assert.equal(mail.konto.fach, fach);
    assert.equal(mail.konto.kinds.hausaufgaben, "wie-alle");
    assert.equal(mail.konto.alle.hausaufgaben, true);
    assert.equal(mail.kinds.find((k: { kind: string }) => k.kind === "hausaufgaben").push, true);
    mail = await (await app.request("/api/mail", { method: "PUT", headers: kopf(cookie), body: JSON.stringify({ kind: "hausaufgaben", pushFach: "aus" }) })).json();
    assert.equal(mail.konto.kinds.hausaufgaben, "aus");
    assert.equal(mail.kinds.find((k: { kind: string }) => k.kind === "hausaufgaben").push, false);
  });
  // gemischt: das andere Fach nimmt keine Konto-Sitzung an, steht also nur als Hinweis da und lässt sich nicht einstellen
  await mitUmgebung({ ...MIT, VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey, KONTO_SITZUNG_FAECHER: "" }, async () => {
    const w = welt();
    const fach = eigenesFach(w.db);
    process.env.KONTO_SITZUNG_FAECHER = fach;   // nur das Fach dieser App (mitUmgebung stellt den Wert danach zurück)
    const app = bauen(w.db);
    const id = crypto.randomBytes(32).toString("base64url");
    run(w.db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, 'k1', ?, '2999-01-01T00:00:00.000Z', ?)", crypto.createHash("sha256").update(id).digest("hex"), nowIso(), nowIso());
    const cookie = `${SESSION_COOKIE}=${id}`;
    const liste = await (await app.request("/api/mail/konto", { headers: kopf(cookie) })).json();
    assert.deepEqual(liste.faecher.map((f: { fach: string }) => f.fach), [fach]);
    assert.deepEqual(liste.ohneKonto.map((f: { fach: string }) => f.fach), [anderesFach(w.db)]);
    assert.equal((await app.request("/api/mail/konto", { method: "PUT", headers: kopf(cookie), body: JSON.stringify({ art: "hausaufgaben", fach: anderesFach(w.db), wert: "aus" }) })).status, 400);
    assert.equal(Number(roh(w.db).prepare("SELECT count(*) AS n FROM konto__benachrichtigung").get()!.n), 0);
  });
  await mitUmgebung({ ...OHNE_SITZUNG, VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey }, async () => {
    const w = welt();
    const app = bauen(w.db);
    const id = crypto.randomBytes(32).toString("base64url");
    run(w.db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, 'k1', ?, '2999-01-01T00:00:00.000Z', ?)", crypto.createHash("sha256").update(id).digest("hex"), nowIso(), nowIso());
    const cookie = `${SESSION_COOKIE}=${id}`;
    assert.equal((await app.request("/api/mail/konto", { headers: kopf(cookie) })).status, 404);
    assert.equal("konto" in await (await app.request("/api/mail", { headers: kopf(cookie) })).json(), false);
  });
});

test("Abmelden, neu anmelden, auffrischen über /api/konto/push/abo: die nächste Mitteilung kommt auf dem Gerät der Merici-App an", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const fach = eigenesFach(w.db);
    const g = geraet(7);
    speichereKontoAbo(roh(w.db) as never, w.person, g, [fach], "2026-12-01T08:00:00.000Z");
    setzeBenachrichtigung(roh(w.db) as never, w.person, "hausaufgaben", null, "an");
    // normales Abmelden in einem Fach setzt die Abmelde-Marke
    abmeldeMarke(roh(w.db) as never, w.person, "2026-12-02T08:00:00.000Z");
    // neu angemeldet (frische Fach-Sitzung), die Startseite frischt das Abo auf (ohne Liste: Fächer bleiben)
    const app = bauen(w.db);
    const id = crypto.randomBytes(32).toString("base64url");
    run(w.db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, 'k1', ?, '2999-01-01T00:00:00.000Z', ?)", crypto.createHash("sha256").update(id).digest("hex"), nowIso(), nowIso());
    const cookie = `${SESSION_COOKIE}=${id}`;
    const stand = await (await app.request("/api/konto/push/stand", { method: "POST", headers: kopf(cookie), body: JSON.stringify({ endpoint: g.endpoint }) })).json();
    assert.deepEqual(stand.abo.faecher, [fach]);
    const res = await app.request("/api/konto/push/abo", { method: "POST", headers: kopf(cookie), body: JSON.stringify({ endpoint: g.endpoint, keys: { p256dh: g.p256dh, auth: g.auth }, faecher: stand.abo.faecher }) });
    assert.equal(res.status, 200);
    assert.equal(w.einreihen(), "eingereiht");
    assert.equal(await processPushQueue(w.db, FACH_KEYS, TAG, 30, w.senden), 1);
    assert.deepEqual(w.gesendet.map((x) => x.endpoint), [g.endpoint], "das Gerät ist nach der Marke nicht gelöscht");
    assert.equal(w.abos(), 1);
  });
});

test("/api/konto/push: gesperrte Person meldet kein Gerät an; Mitteilungen im Fach aus: nicht verfügbar", async () => {
  await mitUmgebung(MIT, async () => {
    const w = welt();
    const app = bauen(w.db);
    const id = crypto.randomBytes(32).toString("base64url");
    run(w.db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, 'k1', ?, '2999-01-01T00:00:00.000Z', ?)", crypto.createHash("sha256").update(id).digest("hex"), nowIso(), nowIso());
    const cookie = `${SESSION_COOKIE}=${id}`;
    assert.equal((await (await app.request("/api/konto/push", { headers: kopf(cookie) })).json()).verfuegbar, true);
    run(w.db, "INSERT INTO meta (key, value) VALUES ('push_enabled', '0') ON CONFLICT(key) DO UPDATE SET value = excluded.value");
    const aus = await (await app.request("/api/konto/push", { headers: kopf(cookie) })).json();
    assert.equal(aus.verfuegbar, false);
    assert.equal(aus.publicKey, null);
    const g = geraet(8);
    const body = JSON.stringify({ endpoint: g.endpoint, keys: { p256dh: g.p256dh, auth: g.auth }, faecher: [eigenesFach(w.db)] });
    assert.equal((await app.request("/api/konto/push/abo", { method: "POST", headers: kopf(cookie), body })).status, 409);
    run(w.db, "UPDATE meta SET value = '1' WHERE key = 'push_enabled'");
    roh(w.db).prepare("UPDATE konto__person SET state = 'gesperrt' WHERE id = ?").run(w.person);
    assert.equal((await (await app.request("/api/konto/push", { headers: kopf(cookie) })).json()).verfuegbar, false, "gesperrt");
    assert.equal(w.abos(), 0);
  });
});

