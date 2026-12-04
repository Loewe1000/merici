// Mitteilungen (Web-Push) neben den Mails: Gerät anmelden über /api/mail/geraet, Schalter je Art, Rückmeldungen sofort für Admins
// (gesammelt, Ruhezeit 21 bis 7 Uhr), Erinnerung zum Üben, Versand mit Wiederholung und Aufräumen abgemeldeter Geräte.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/push-jobs.test.ts   (in einer App)

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { generateVapidKeys, type PushOutcome } from "../../push/webpush.ts";

// Schlüssel aus der Umgebung (haben Vorrang vor denen in der Datenbank); der letzte Test prüft die Datenbank-Schlüssel
const keys = generateVapidKeys();
process.env.VAPID_PUBLIC_KEY = keys.publicKey;
process.env.VAPID_PRIVATE_KEY = keys.privateKey;

const { createApp } = await import("@app/server/app.ts");
const { buildCatalog } = await import("@app/server/blocks.ts");
const { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } = await import("@app/server/config.ts");
const { all, get, openDatabase, run } = await import("@app/server/db.ts");
const { provisionUser } = await import("@app/server/provisioning.ts");
const { SESSION_COOKIE } = await import("@app/server/sessions.ts");
const { setMailAdmins, setMailClock, setMailRhythm } = await import("../../mail/prefs.ts");
const { setGoal } = await import("../../weekgoal.ts");
const { liveReportPushes, practiceReminders, scanEvents } = await import("../../mail/jobs.ts");
const { processPushQueue, setPushPref } = await import("../../push/store.ts");
const { activePushKeys, resetPushKeyCache, vapidKeys } = await import("../../push/keys.ts");

const options = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));

function world() {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "geheim", catalog });
  setMailAdmins(["admin"]);
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => provisionUser(db, { sub, name, preferred_username: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user.id;
  const ids = { admin: mk("admin", "Ada Admin", true, {}), t: mk("t", "Lena Lehrer", true, g5a), kid: mk("kid", "Anna Eins", false, g5a) };
  run(db, "INSERT INTO meta (key, value) VALUES ('mail_started_at', '2026-11-01T00:00:00.000Z') ON CONFLICT(key) DO UPDATE SET value = excluded.value");
  const ctx = { db, secret: "geheim", publicUrl: "https://app.example", appName: "Test-App", catalog };
  const cookie = (userId: string) => {
    const id = crypto.randomBytes(32).toString("base64url");
    const now = new Date().toISOString();
    run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
    return `${SESSION_COOKIE}=${id}`;
  };
  const call = (userId: string, method: string, path: string, body?: unknown) => app.request(path, {
    method, headers: { cookie: cookie(userId), "content-type": "application/json", origin: config.publicUrl, "sec-fetch-site": "same-origin" }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const pushes = () => all<{ user_id: string; kind: string; message_json: string; state: string }>(db, "SELECT * FROM push_queue ORDER BY created_at, rowid");
  const pushKeys = () => activePushKeys(db, "geheim");
  return { db, app, ids, ctx, call, pushes, pushKeys };
}

const deviceBody = (n = 1) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/geraet${n}`, keys: { p256dh: crypto.createECDH("prime256v1").generateKeys().toString("base64url"), auth: crypto.randomBytes(16).toString("base64url") }, device: "iPad, Safari" });

test("Gerät anmelden: Einstellungen zeigen Schlüssel und Geräte; fremde Adressen werden abgelehnt; Schalter je Art", async () => {
  const w = world();
  assert.ok(w.pushKeys());
  let res = await w.call(w.ids.kid, "GET", "/api/mail");
  let s = await res.json() as { push: { publicKey: string; devices: number } | null; kinds: { kind: string; push: boolean; enabled: boolean }[] };
  assert.equal(s.push?.publicKey, keys.publicKey);
  assert.equal(s.push?.devices, 0);
  assert.ok(s.kinds.some((k) => k.kind === "uebung"), "Kind hat die Erinnerung zum Üben");
  assert.ok(s.kinds.every((k) => !k.push), "Mitteilungen sind vorab aus");
  res = await w.call(w.ids.kid, "POST", "/api/mail/geraet", { ...deviceBody(), endpoint: "https://evil.example/x" });
  assert.equal(res.status, 400);
  res = await w.call(w.ids.kid, "POST", "/api/mail/geraet", deviceBody());
  assert.equal(res.status, 200);
  assert.equal((await res.json() as { push: { devices: number } }).push.devices, 1);
  res = await w.call(w.ids.kid, "PUT", "/api/mail", { kind: "uebung", push: true });
  s = await res.json() as typeof s;
  assert.equal(s.kinds.find((k) => k.kind === "uebung")?.push, true);
  assert.equal(s.kinds.find((k) => k.kind === "uebung")?.enabled, false, "E-Mail bleibt unabhängig aus");
  const teacherKinds = (await (await w.call(w.ids.t, "GET", "/api/mail")).json() as typeof s).kinds.map((k) => k.kind);
  assert.ok(!teacherKinds.includes("uebung"), "Lehrkräfte haben keine Übungs-Erinnerung");
  // geteiltes iPad: dasselbe Gerät gehört danach der Lehrkraft
  await w.call(w.ids.t, "POST", "/api/mail/geraet", { ...deviceBody(), endpoint: deviceBody().endpoint });
  assert.equal(get<{ n: number }>(w.db, "SELECT COUNT(*) AS n FROM push_subscriptions WHERE user_id = ?", w.ids.kid)!.n, 0);
  res = await w.call(w.ids.t, "DELETE", "/api/mail/geraet", { endpoint: deviceBody().endpoint });
  assert.equal((await res.json() as { push: { devices: number } }).push.devices, 0);
});

test("Rückmeldungen sofort als Mitteilung: gesammelt, ohne eigene, nicht in der Ruhezeit; die Mail-Übersicht bleibt", async () => {
  const w = world();
  await w.call(w.ids.admin, "POST", "/api/mail/geraet", deviceBody(2));
  setPushPref(w.db, { id: w.ids.admin, role: "teacher", account: "admin" }, "meldungen", true);
  liveReportPushes(w.ctx, new Date("2026-12-04T08:00:00Z"));   // Start: ab jetzt
  const report = (userId: string, kind: string, at: string) => run(w.db, "INSERT INTO reports (id, created_at, user_id, role, kind, category, comment, status, block_id) VALUES (?, ?, ?, 'student', ?, 'task', 'x', 'neu', 'a')", crypto.randomUUID(), at, userId, kind);
  report(w.ids.kid, "report", "2026-12-04T08:01:00Z");
  report(w.ids.kid, "feedback", "2026-12-04T08:02:00Z");
  report(w.ids.admin, "feedback", "2026-12-04T08:03:00Z");
  assert.equal(liveReportPushes(w.ctx, new Date("2026-12-04T08:05:00Z")), 1);
  const msg = JSON.parse(w.pushes()[0]!.message_json);
  assert.equal(msg.title, "2 neue Rückmeldungen");
  assert.equal(msg.body, "1 zu einer Aufgabe, 1 zur App");
  assert.match(msg.url, /verwaltung\/meldungen/);
  assert.equal(liveReportPushes(w.ctx, new Date("2026-12-04T08:10:00Z")), 0, "nichts Neues");
  report(w.ids.kid, "report", "2026-12-04T21:30:00Z");
  assert.equal(liveReportPushes(w.ctx, new Date("2026-12-04T21:40:00Z")), 0, "22:40 Uhr Berlin: Ruhezeit");
  assert.equal(liveReportPushes(w.ctx, new Date("2026-12-05T06:05:00Z")), 1, "7:05 Uhr: gesammelt");
  // scanEvents ruft das mit auf
  report(w.ids.kid, "report", "2026-12-05T07:00:00Z");
  scanEvents(w.ctx, new Date("2026-12-05T07:10:00Z"));
  assert.equal(w.pushes().length, 3);
});

test("Erinnerung zum Üben: zur frei gewählten Uhrzeit, nur ohne Übung an dem Tag, einmal je Tag, als Mitteilung ohne Mail", async () => {
  const w = world();
  await w.call(w.ids.kid, "POST", "/api/mail/geraet", deviceBody(3));
  const kid = { id: w.ids.kid, role: "student" as const };
  setPushPref(w.db, kid, "uebung", true);
  // über die Einstellungen: „16:35“, außerhalb des Bereichs abgelehnt
  assert.equal((await w.call(w.ids.kid, "PUT", "/api/mail", { kind: "uebung", time: "22:00" })).status, 400);
  const res = await w.call(w.ids.kid, "PUT", "/api/mail", { kind: "uebung", time: "16:35" });
  assert.equal((await res.json() as { kinds: { kind: string; time?: string }[] }).kinds.find((k) => k.kind === "uebung")?.time, "16:35");
  assert.equal(practiceReminders(w.ctx, new Date("2026-12-04T15:34:00Z")), 0, "16:34 Uhr: zu früh");
  assert.equal(practiceReminders(w.ctx, new Date("2026-12-04T15:35:00Z")), 1, "16:35 Uhr");
  assert.equal(practiceReminders(w.ctx, new Date("2026-12-04T16:05:00Z")), 0, "nur einmal am Tag");
  const msg = JSON.parse(w.pushes()[0]!.message_json);
  assert.equal(msg.title, "Zeit zum Üben");
  assert.match(msg.body, /Noch 2 Tage bis zu deinem Wochenziel \(0 von 2 geschafft\)/);
  assert.equal(all(w.db, "SELECT * FROM mail_queue").length, 0, "keine Mail ohne eingeschaltete E-Mail");
  // am nächsten Tag schon geübt: keine Erinnerung
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', 'a', 1, 6, 6, 100, ?, NULL)", w.ids.kid, "2026-12-05T09:00:00.000Z");
  assert.equal(practiceReminders(w.ctx, new Date("2026-12-05T15:05:00Z")), 0);
  assert.equal(practiceReminders(w.ctx, new Date("2026-12-06T20:30:00Z")), 0, "21:30 Uhr: zu spät");
});

test("Versand: zugestellt, Gerät weg wird gelöscht, Ruhezeit wartet, ausgeschaltete Art wird übersprungen", async () => {
  const w = world();
  await w.call(w.ids.kid, "POST", "/api/mail/geraet", deviceBody(4));
  await w.call(w.ids.kid, "POST", "/api/mail/geraet", deviceBody(5));
  const kid = { id: w.ids.kid, role: "student" as const };
  setPushPref(w.db, kid, "uebung", true);
  practiceReminders(w.ctx, new Date("2026-12-04T16:05:00Z"));
  const calls: string[] = [];
  const fake = async (sub: { endpoint: string }): Promise<PushOutcome> => { calls.push(sub.endpoint); return sub.endpoint.endsWith("geraet4") ? { ok: false, gone: true, status: 410, message: "weg" } : { ok: true }; };
  assert.equal(await processPushQueue(w.db, w.pushKeys(), new Date("2026-12-04T21:00:00Z"), 30, fake), 0, "22 Uhr: Ruhezeit");
  assert.equal(calls.length, 0);
  assert.equal(await processPushQueue(w.db, w.pushKeys(), new Date("2026-12-04T16:10:00Z"), 30, fake), 1);
  assert.equal(calls.length, 2);
  assert.equal(w.pushes()[0]!.state, "gesendet");
  assert.deepEqual(all<{ endpoint: string }>(w.db, "SELECT endpoint FROM push_subscriptions").map((r) => r.endpoint), [deviceBody(5).endpoint]);
  practiceReminders(w.ctx, new Date("2026-12-05T16:05:00Z"));
  setPushPref(w.db, kid, "uebung", false);
  await processPushQueue(w.db, w.pushKeys(), new Date("2026-12-05T16:10:00Z"), 30, fake);
  assert.equal(w.pushes()[1]?.state, "uebersprungen", "inzwischen ausgeschaltet: wird nicht mehr verschickt");
});

test("Erinnerung zum Üben nach Wochenziel: am Wochenende nur bei offenem Ziel, nach erreichtem Ziel Ruhe; ohne Ziel nur Schultage", async () => {
  const w = world();
  await w.call(w.ids.kid, "POST", "/api/mail/geraet", deviceBody(6));
  const kid = { id: w.ids.kid, role: "student" as const };
  setPushPref(w.db, kid, "uebung", true);
  setMailClock(w.db, kid, "uebung", 10 * 60);
  const practiced = (iso: string) => run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', 'a', 1, 6, 6, 100, ?, NULL)", w.ids.kid, iso);
  // Woche ab Montag, 30.11.: Ziel 2 (Klasse 5); einmal geübt, Samstag noch offen
  practiced("2026-11-30T09:00:00.000Z");
  assert.equal(practiceReminders(w.ctx, new Date("2026-12-05T09:05:00Z")), 1, "Samstag: Ziel offen");
  assert.match(JSON.parse(w.pushes()[0]!.message_json).body, /Noch 1 Tag bis zu deinem Wochenziel \(1 von 2 geschafft\)/);
  practiced("2026-12-05T12:00:00.000Z");
  assert.equal(practiceReminders(w.ctx, new Date("2026-12-06T09:05:00Z")), 0, "Sonntag: Ziel erreicht");
  // „Jeden Tag“: auch nach erreichtem Ziel, mit anderem Text
  setMailRhythm(w.db, kid, "uebung", "taeglich");
  assert.equal(practiceReminders(w.ctx, new Date("2026-12-06T09:10:00Z")), 1);
  assert.match(JSON.parse(w.pushes()[1]!.message_json).body, /Wochenziel hast du schon geschafft/);
  // Wochenziel aus: wie „Schultage“
  setMailRhythm(w.db, kid, "uebung", "wochenziel");
  setGoal(w.db, w.ids.kid, 0);
  assert.equal(practiceReminders(w.ctx, new Date("2026-12-12T09:05:00Z")), 0, "Samstag ohne Ziel");
  assert.equal(practiceReminders(w.ctx, new Date("2026-12-14T09:05:00Z")), 1, "Montag ohne Ziel");
});

test("Verwaltung: nur Admins; Mitteilungen für die Schule aus heißt keine Schlüssel, keine Schalter, nichts eingereiht", async () => {
  const w = world();
  await w.call(w.ids.kid, "POST", "/api/mail/geraet", deviceBody(7));
  setPushPref(w.db, { id: w.ids.kid, role: "student" }, "uebung", true);
  assert.equal((await w.call(w.ids.t, "GET", "/api/mail/verwaltung")).status, 403);
  let res = await w.call(w.ids.admin, "GET", "/api/mail/verwaltung");
  let view = await res.json() as { push: { on: boolean; source: string; people: number; devices: number } };
  assert.deepEqual([view.push.on, view.push.source, view.push.people, view.push.devices], [true, "env", 1, 1]);
  assert.equal((await w.call(w.ids.t, "PUT", "/api/mail/verwaltung", { push: false })).status, 403);
  res = await w.call(w.ids.admin, "PUT", "/api/mail/verwaltung", { push: false });
  view = await res.json() as typeof view;
  assert.equal(view.push.on, false);
  assert.equal((await (await w.call(w.ids.kid, "GET", "/api/mail")).json() as { push: unknown }).push, null, "Einstellung ausgeblendet");
  assert.equal(w.pushKeys(), null);
  assert.equal(practiceReminders(w.ctx, new Date("2026-12-04T16:05:00Z")), 0);
  assert.equal(w.pushes().length, 0);
  await w.call(w.ids.admin, "PUT", "/api/mail/verwaltung", { push: true });
  assert.equal(practiceReminders(w.ctx, new Date("2026-12-04T16:10:00Z")), 1, "wieder an: Gerät ist noch da");
});

test("Schlüssel ohne .env: einmal erzeugt, verschlüsselt in der Datenbank, beim nächsten Start dieselben", () => {
  const saved = { pub: process.env.VAPID_PUBLIC_KEY, priv: process.env.VAPID_PRIVATE_KEY };
  delete process.env.VAPID_PUBLIC_KEY; delete process.env.VAPID_PRIVATE_KEY;
  try {
    const db = openDatabase(":memory:");
    resetPushKeyCache();
    const first = vapidKeys(db, "geheim");
    assert.equal(first.source, "datenbank");
    assert.ok(first.keys?.publicKey && first.keys.privateKey);
    const stored = get<{ value: string }>(db, "SELECT value FROM meta WHERE key = 'push_vapid'")!.value;
    assert.ok(!stored.includes(first.keys!.privateKey), "privater Schlüssel nicht im Klartext");
    resetPushKeyCache();
    assert.equal(vapidKeys(db, "geheim").keys?.publicKey, first.keys!.publicKey, "nach Neustart dieselben");
    resetPushKeyCache();
    assert.notEqual(vapidKeys(db, "anderes-geheimnis").keys?.publicKey, first.keys!.publicKey, "fremdes Geheimnis: neue Schlüssel");
  } finally {
    process.env.VAPID_PUBLIC_KEY = saved.pub; process.env.VAPID_PRIVATE_KEY = saved.priv;
    resetPushKeyCache();
  }
});
