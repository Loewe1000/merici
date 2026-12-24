// E-Mail-Benachrichtigungen (kern/server/mail; Mitteilungen: push-jobs.test.ts): Warteschlange mit Wiederholung, Opt-in der Kinder, Adressen aus dem Login,
// Tagesübersicht der Meldungen, Hausaufgaben-Erinnerung, Duelle, Antworten, Abmelden per Link. Versand über einen Test-Transport.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/mail.test.ts   (in einer App; läuft in allen dreien)

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createApp } from "@app/server/app.ts";
import { buildCatalog } from "@app/server/blocks.ts";
import { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { all, get, openDatabase, run, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { SESSION_COOKIE } from "@app/server/sessions.ts";
import { registerActivity } from "../../activity-registry.ts";
import { berlinDay } from "../../weekgoal.ts";
import { MAX_ATTEMPTS, enqueueMail, processQueue } from "../../mail/queue.ts";
import { addressOf, mailEnabled, mailHour, mailRhythm, recipientsWith, rememberAddress, setMailAdmins, setMailHour, setMailPref, setMailRhythm } from "../../mail/prefs.ts";
import { dailyJobs, homeworkReminders, reportsDigest, scanEvents, type MailContext } from "../../mail/jobs.ts";
import { dryRunTransport, memoryTransport } from "../../mail/transport.ts";
import { appIconAttachments } from "../../mail/appicon.ts";
import { render } from "../../mail/templates.ts";
import { unsubscribeToken, verifyUnsubscribe } from "../../mail/token.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const block = (id: string) => ({ id, title: `Übung ${id}`, coverage: "taught", levels: { 1: "x", 2: "y", 3: "z" } });
const catalog = buildCatalog({ grade: 5, chapters: [{ number: "1", title: "Zahlen", sections: [{ number: "1.1", title: "Daten", blocks: ["a", "b"].map(block) }] }] }, () => ({ levels: [1, 2, 3] as (1 | 2 | 3)[] }));
const DASH = /—| – /;

function sessionFor(db: Db, userId: string): string {
  const id = crypto.randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)", crypto.createHash("sha256").update(id).digest("hex"), userId, now, "2999-01-01T00:00:00.000Z", now);
  return `${SESSION_COOKIE}=${id}`;
}

/** Schule mit Admin, zwei Lehrkräften (5a, 6a) und Kindern; alle Lehrkräfte mit Adresse aus dem Login */
function world(start = "2026-11-02T08:00:00.000Z") {
  const db = openDatabase(":memory:");
  const app = createApp({ db, config: { ...config, demoMode: false, logRequests: false }, secret: "geheim", catalog });
  setMailAdmins(["admin"]);   // wie ADMIN_ACCOUNTS=admin
  const g5a = { "1": { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" } };
  const g6a = { "2": { id: 2, uuid: "u6a", act: "klasse.6a", name: "Klasse 6a" } };
  const mk = (sub: string, name: string, teacher: boolean, groups: object) => {
    const user = provisionUser(db, { sub, name, preferred_username: sub, ...(teacher ? { roles: ["Lehrer"] } : {}), groups }, options).user;
    rememberAddress(db, user, `${sub}@schule.example`);
    return user.id;
  };
  const ids = {
    admin: mk("admin", "Ada Admin", true, {}),
    t: mk("t", "Lena Lehrer", true, g5a), t2: mk("t2", "Tom Zweit", true, g6a),
    kid: mk("kid", "Anna Eins", false, g5a), kid2: mk("kid2", "Ben Zwei", false, g5a), kid6: mk("kid6", "Cem Drei", false, g6a),
  };
  const cls = (name: string) => get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", `Klasse ${name}`)!.id;
  const k = { a: cls("5a"), c: cls("6a") };
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t, k.a);
  run(db, "UPDATE classes SET owner_id = ? WHERE id = ?", ids.t2, k.c);
  // Startpunkt des Mail-Moduls: alles danach zählt
  run(db, "INSERT INTO meta (key, value) VALUES ('mail_started_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", start);
  const ctx: MailContext = { db, secret: "geheim", publicUrl: "https://app.example", appName: "Test-App", catalog };
  const cookie = (id: string) => sessionFor(db, id);
  const queue = () => all<{ user_id: string; kind: string; to_addr: string; subject: string; body_text: string; body_html: string; state: string; headers_json: string | null }>(db, "SELECT * FROM mail_queue ORDER BY created_at, rowid");
  return { db, app, ids, k, ctx, cookie, queue };
}

test("Adressen: Lehrkräfte immer, Kinder nur mit eingeschalteter Benachrichtigung; Vorgaben je Rolle (Lehrkräfte nur Challenges, Rückmeldungen nur Admins)", () => {
  const w = world();
  assert.equal(addressOf(w.db, w.ids.t), "t@schule.example");
  assert.equal(addressOf(w.db, w.ids.kid), null, "Kind ohne Opt-in: keine Adresse gespeichert");
  const kid = { id: w.ids.kid, role: "student" as const };
  const teacher = { id: w.ids.t, role: "teacher" as const };
  const admin = { id: w.ids.admin, role: "teacher" as const, account: "admin" };
  assert.equal(mailEnabled(w.db, teacher, "duelle"), true, "Lehrkraft: Challenges Vorgabe an");
  assert.equal(mailEnabled(w.db, teacher, "duellverlauf"), true);
  assert.equal(mailEnabled(w.db, teacher, "meldungen"), false, "Übersicht der Rückmeldungen nur für Admins");
  assert.equal(mailEnabled(w.db, teacher, "antworten"), false, "Antworten gibt es für Lehrkräfte nicht");
  assert.throws(() => setMailPref(w.db, teacher, "meldungen", true), "Lehrkraft kann die Admin-Übersicht nicht einschalten");
  assert.equal(mailEnabled(w.db, admin, "meldungen"), true, "Admin: Übersicht Vorgabe an");
  assert.equal(mailEnabled(w.db, admin, "duelle"), true, "Admin ist auch Lehrkraft");
  // Admins laut gemeinsamem isAdmin: auch lokales Admin-Konto (Rolle admin) und Admin-Gruppe eines Anbieters, wie beim Laden aus der Datenbank
  run(w.db, "INSERT INTO user_roles (user_id, role, granted_by, granted_at) VALUES (?, 'admin', NULL, ?)", w.ids.t2, new Date().toISOString());
  assert.deepEqual(recipientsWith(w.db, "teacher", "meldungen").map((r) => r.id).sort(), [w.ids.admin, w.ids.t2].sort(), "lokaler Admin bekommt die Übersicht");
  assert.equal(enqueueMail(w.db, { userId: w.ids.t2, kind: "meldungen", subject: "x", text: "x", html: "x" }), "eingereiht");
  assert.equal(mailEnabled(w.db, { ...teacher, sso_admin: 1 }, "meldungen"), true, "Admin über Gruppe");
  run(w.db, "DELETE FROM user_roles WHERE user_id = ? AND role = 'admin'", w.ids.t2);
  assert.equal(mailEnabled(w.db, kid, "antworten"), false, "Kind: Vorgabe aus");
  assert.equal(mailEnabled(w.db, kid, "meldungen"), false, "Art gibt es für Kinder nicht");
  assert.throws(() => setMailPref(w.db, kid, "duelle", true));

  setMailPref(w.db, kid, "hausaufgaben", true);
  rememberAddress(w.db, kid, "Kid@Schule.example");
  assert.equal(addressOf(w.db, w.ids.kid), "kid@schule.example", "nach Opt-in und Anmeldung gespeichert (klein geschrieben)");
  rememberAddress(w.db, kid, undefined);
  assert.equal(addressOf(w.db, w.ids.kid), "kid@schule.example", "fehlender Claim löscht nichts");
  setMailPref(w.db, kid, "hausaufgaben", false);
  assert.equal(addressOf(w.db, w.ids.kid), null, "alles aus: Adresse gelöscht");
  rememberAddress(w.db, teacher, "keine-adresse");
  assert.equal(addressOf(w.db, w.ids.t), "t@schule.example", "ungültige Adresse wird ignoriert");
});

test("Warteschlange: Opt-in, doppelte Merker, Wiederholung nach Fehlern, abbestellt = übersprungen, Probelauf", async () => {
  const w = world();
  const t0 = new Date("2026-11-03T09:00:00.000Z");
  const mail = (userId: string, keys?: string[], kind: "duelle" | "antworten" = "duelle") => enqueueMail(w.db, { userId, kind, subject: "S", text: "T", html: "<p>T</p>", keys }, t0);
  assert.equal(mail(w.ids.kid, undefined, "antworten"), "aus", "Kind ohne Opt-in bekommt nichts");
  assert.equal(mail(w.ids.t, ["k0"], "antworten"), "aus", "Antworten gibt es für Lehrkräfte nicht");
  assert.equal(mail(w.ids.t, ["k1"]), "eingereiht");
  assert.equal(mail(w.ids.t, ["k1"]), "doppelt");
  setMailPref(w.db, { id: w.ids.kid, role: "student" }, "antworten", true);
  assert.equal(mail(w.ids.kid, undefined, "antworten"), "ohne-adresse", "eingeschaltet, aber noch keine Adresse");

  const t = memoryTransport();
  t.failNext = 1;
  const now = new Date("2026-11-03T10:00:00.000Z");
  assert.equal(await processQueue(w.db, t, now), 0, "erster Versuch scheitert");
  assert.equal(w.queue()[0]!.state, "wartet");
  assert.equal(await processQueue(w.db, t, now), 0, "noch nicht fällig");
  assert.equal(await processQueue(w.db, t, new Date(now.getTime() + 5 * 60_000)), 1, "nach 5 Minuten neuer Versuch");
  assert.equal(t.sent[0]!.to, "t@schule.example");
  assert.equal(w.queue()[0]!.state, "gesendet");
  assert.equal(t.sent[0]!.attachments, undefined, "ohne Icon im HTML kein Anhang");

  // dauerhaft kaputt: nach MAX_ATTEMPTS aufgegeben, der Server läuft weiter
  mail(w.ids.t2, ["k2"]);
  t.failNext = 99;
  let at = now.getTime();
  for (let i = 0; i < MAX_ATTEMPTS; i += 1) { await processQueue(w.db, t, new Date(at)); at += 24 * 60 * 60_000; }
  assert.equal(get<{ state: string }>(w.db, "SELECT state FROM mail_queue WHERE user_id = ?", w.ids.t2)!.state, "fehler");

  // nach dem Einreihen abbestellt: wird übersprungen
  t.failNext = 0;
  mail(w.ids.admin, ["k3"]);
  setMailPref(w.db, { id: w.ids.admin, role: "teacher" }, "duelle", false);
  await processQueue(w.db, t, new Date(at));
  assert.equal(get<{ state: string }>(w.db, "SELECT state FROM mail_queue WHERE user_id = ?", w.ids.admin)!.state, "uebersprungen");

  // Probelauf: nur protokolliert
  const lines: string[] = [];
  mail(w.ids.t, ["k4"]);
  await processQueue(w.db, dryRunTransport((line) => lines.push(line)), new Date(at));
  assert.equal(get<{ state: string }>(w.db, "SELECT state FROM mail_queue WHERE id = (SELECT id FROM mail_queue ORDER BY rowid DESC LIMIT 1)")!.state, "probelauf");
  assert.match(lines[0]!, /Probelauf/);
  assert.doesNotMatch(lines[0]!, /t@schule\.example/, "Adresse im Protokoll gekürzt");
});

test("Tagesübersicht Rückmeldungen: nur Admins, alles nach Art gezählt, nur wenn es Neues gibt; Lehrkräfte bekommen keine", () => {
  const w = world();
  const admin = { id: w.ids.admin, role: "teacher" as const, account: "admin" };
  const report = (userId: string, role: string, kind: string, at: string, blockId: string | null = "a") =>
    run(w.db, "INSERT INTO reports (id, created_at, user_id, role, kind, category, comment, status, block_id) VALUES (?, ?, ?, ?, ?, ?, 'x', 'neu', ?)", crypto.randomUUID(), at, userId, role, kind, kind === "report" ? "task" : "other", blockId);
  report(w.ids.kid, "student", "report", "2026-11-02T15:00:00.000Z");
  report(w.ids.kid2, "student", "report", "2026-11-02T16:00:00.000Z", "b");
  report(w.ids.t, "teacher", "feedback", "2026-11-02T17:00:00.000Z", null);
  report(w.ids.kid, "student", "report", "2026-11-01T10:00:00.000Z");   // vor dem Start des Mail-Moduls
  // schon bearbeitet: zählt nicht, ob von der Verwaltung oder von einer Lehrkraft erledigt
  for (const [id, set] of [["done-admin", "status = 'erledigt'"], ["done-plan", "status = 'geplant'"], ["done-teacher", "teacher_status = 'erledigt'"]] as const) {
    run(w.db, "INSERT INTO reports (id, created_at, user_id, role, kind, category, comment, status, block_id) VALUES (?, '2026-11-02T18:00:00.000Z', ?, 'student', 'report', 'task', 'x', 'neu', 'a')", id, w.ids.kid);
    run(w.db, `UPDATE reports SET ${set} WHERE id = ?`, id);
  }
  // eine alte Einstellung „an“ aus der Zeit, als Lehrkräfte die Übersicht bekamen, zählt nicht mehr
  run(w.db, "INSERT INTO mail_prefs (user_id, kind, enabled, updated_at) VALUES (?, 'meldungen', 1, '2026-10-01T00:00:00.000Z')", w.ids.t);

  dailyJobs(w.ctx, new Date("2026-11-03T06:30:00.000Z"));   // 7:30 Uhr in Berlin: Vorgabe ist 16 Uhr
  assert.equal(w.queue().length, 0, "vor der gewählten Uhrzeit nichts");
  dailyJobs(w.ctx, new Date("2026-11-03T15:30:00.000Z"));   // 16:30 Uhr in Berlin
  const q = w.queue();
  assert.deepEqual(q.map((m) => m.to_addr), ["admin@schule.example"], "nur der Admin, keine Lehrkraft");
  const mail = q[0]!;
  assert.match(mail.body_text, /2 Meldungen zu Aufgaben/);
  assert.match(mail.body_text, /1 Feedback zur App/);
  assert.match(mail.body_text, /#\/lehrkraft\/verwaltung\/meldungen/);
  assert.doesNotMatch(mail.body_text + mail.body_html, /\bAnna\b|\bBen\b/, "keine Kindernamen");
  assert.doesNotMatch(mail.subject + mail.body_text, DASH, "keine Gedankenstriche");
  assert.match(mail.body_text, /Abbestellen: https:\/\/app\.example\/mail\/abmelden\?t=/);
  assert.match(mail.body_html, /<a href="https:\/\/app\.example\/mail\/abmelden\?t=/);
  assert.match(mail.headers_json!, /List-Unsubscribe-Post/);

  dailyJobs(w.ctx, new Date("2026-11-03T17:00:00.000Z"));
  assert.equal(w.queue().length, 1, "am selben Tag nur einmal");
  assert.equal(reportsDigest(w.ctx, new Date("2026-11-04T15:30:00.000Z")), 0, "nichts Neues: keine Mail");

  // eigene Uhrzeit: der Admin will die Übersicht morgens um 7
  setMailHour(w.db, admin, "meldungen", 7);
  assert.equal(mailHour(w.db, w.ids.admin, "meldungen"), 7);
  assert.throws(() => setMailHour(w.db, admin, "meldungen", 9), "nur angebotene Uhrzeiten");
  assert.throws(() => setMailHour(w.db, admin, "duelle", 7), "Duelle kommen sofort, ohne Uhrzeit");
  assert.throws(() => setMailHour(w.db, { id: w.ids.t, role: "teacher" }, "meldungen", 7), "Lehrkraft hat die Übersicht nicht");
  report(w.ids.kid6, "student", "report", "2026-11-04T16:00:00.000Z");
  assert.equal(reportsDigest(w.ctx, new Date("2026-11-05T06:30:00.000Z")), 1, "um 7:30 Uhr");
  assert.match(w.queue().at(-1)!.body_text, /1 Meldung zu einer Aufgabe/, "nur was seit der letzten Übersicht kam");

  // abgeschaltet: nichts mehr
  setMailPref(w.db, admin, "meldungen", false);
  report(w.ids.kid, "student", "report", "2026-11-05T17:00:00.000Z");
  assert.equal(reportsDigest(w.ctx, new Date("2026-11-06T15:30:00.000Z")), 0);
});

test("Rhythmus der Übersicht: Vorgabe nur Schultage, jeden Tag, freitags; Ausgelassenes kommt in der nächsten mit", () => {
  const w = world();
  const report = (userId: string, at: string) =>
    run(w.db, "INSERT INTO reports (id, created_at, user_id, role, kind, category, comment, status, block_id) VALUES (?, ?, ?, 'student', 'report', 'task', 'x', 'neu', 'a')", crypto.randomUUID(), at, userId);
  const admin = { id: w.ids.admin, role: "teacher" as const, account: "admin" };
  assert.equal(mailRhythm(w.db, w.ids.admin, "meldungen"), "schultage");
  assert.equal(mailRhythm(w.db, w.ids.t, "duelle"), undefined, "Duelle ohne Rhythmus");

  report(w.ids.kid, "2026-11-06T17:00:00.000Z");   // Freitagabend
  assert.equal(reportsDigest(w.ctx, new Date("2026-11-07T15:30:00.000Z")), 0, "Samstag: nichts");
  assert.equal(reportsDigest(w.ctx, new Date("2026-11-08T15:30:00.000Z")), 0, "Sonntag: nichts");
  assert.equal(reportsDigest(w.ctx, new Date("2026-11-09T15:30:00.000Z")), 1, "Montag: der Admin, mit der Meldung vom Freitag");

  // jeden Tag
  setMailRhythm(w.db, admin, "meldungen", "taeglich");
  assert.throws(() => setMailRhythm(w.db, admin, "meldungen", "stuendlich"));
  report(w.ids.kid, "2026-11-14T10:00:00.000Z");   // Samstag
  assert.equal(reportsDigest(w.ctx, new Date("2026-11-14T15:30:00.000Z")), 1, "Samstag: jeden Tag");
  // nur freitags
  setMailRhythm(w.db, admin, "meldungen", "freitags");
  report(w.ids.kid, "2026-11-16T10:00:00.000Z");   // Montag
  report(w.ids.kid2, "2026-11-18T10:00:00.000Z");   // Mittwoch
  assert.equal(reportsDigest(w.ctx, new Date("2026-11-18T15:30:00.000Z")), 0, "Mittwoch: noch nicht");
  assert.equal(reportsDigest(w.ctx, new Date("2026-11-20T15:30:00.000Z")), 1, "Freitag");
  assert.match(w.queue().at(-1)!.body_text, /2 Meldungen zu Aufgaben/, "freitags: alles seit Samstag");
});

test("Klasse gegen Klasse getrennt: Einladungen bleiben, Start und Ergebnis abschaltbar", () => {
  const w = world();
  const t0 = new Date("2026-11-02T10:00:00.000Z");
  run(w.db, "INSERT INTO duels (id, kind, title, settings_json, state, starts_on, ends_on, created_by, created_at) VALUES ('d2', 'practice', 'Wer übt mehr?', '{\"practice\":{}}', 'invited', '2026-11-02', '2026-11-08', ?, ?)", w.ids.t, t0.toISOString());
  run(w.db, "INSERT INTO duel_classes (duel_id, class_id, invited_at, accepted_at, accepted_by) VALUES ('d2', ?, ?, ?, ?)", w.k.a, t0.toISOString(), t0.toISOString(), w.ids.t);
  run(w.db, "INSERT INTO duel_classes (duel_id, class_id, invited_at) VALUES ('d2', ?, ?)", w.k.c, t0.toISOString());
  setMailPref(w.db, { id: w.ids.t2, role: "teacher" }, "duellverlauf", false);
  scanEvents(w.ctx, new Date("2026-11-02T10:05:00.000Z"));
  assert.equal(w.queue().filter((m) => m.user_id === w.ids.t2 && m.kind === "duelle").length, 1, "Einladung kommt trotzdem");
  run(w.db, "UPDATE duel_classes SET accepted_at = ?, accepted_by = ? WHERE duel_id = 'd2' AND class_id = ?", "2026-11-02T11:00:00.000Z", w.ids.t2, w.k.c);
  run(w.db, "UPDATE duels SET state = 'running' WHERE id = 'd2'");
  scanEvents(w.ctx, new Date("2026-11-02T11:05:00.000Z"));
  const starts = w.queue().filter((m) => m.subject.startsWith("Los geht"));
  assert.deepEqual(starts.map((m) => m.user_id), [w.ids.t], "Start nur an Lena; Tom hat Start und Ergebnis aus");
  assert.equal(starts[0]!.kind, "duellverlauf");
  assert.match(starts[0]!.body_text, /Start und Ergebnis/, "Fußzeile nennt die richtige Art");
});

test("Hausaufgaben-Erinnerung: nur mit Opt-in, am Abend vorher, nur wenn noch offen", () => {
  const w = world();
  const due = "2026-11-04";
  run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, created_by, created_at) VALUES ('h1', ?, 'block', 'a', 1, 6, ?, ?, ?)", w.k.a, due, w.ids.t, "2026-11-02T09:00:00.000Z");
  run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, created_by, created_at) VALUES ('h2', ?, 'block', 'b', 1, 6, ?, ?, ?)", w.k.a, due, w.ids.t, "2026-11-02T09:00:00.000Z");
  const evening = new Date("2026-11-03T16:30:00.000Z");   // 17:30 Uhr in Berlin (Vorgabe 15 Uhr)
  assert.equal(berlinDay(evening), "2026-11-03");
  assert.equal(homeworkReminders(w.ctx, evening), 0, "ohne Opt-in nichts");

  for (const id of [w.ids.kid, w.ids.kid2]) {
    setMailPref(w.db, { id, role: "student" }, "hausaufgaben", true);
    rememberAddress(w.db, { id, role: "student" }, `${id}@schule.example`);
  }
  // kid2 hat beide erledigt, kid nur h1
  for (const [user, a] of [[w.ids.kid2, "h1"], [w.ids.kid2, "h2"], [w.ids.kid, "h1"]] as const) {
    run(w.db, "INSERT INTO results (user_id, kind, block_id, level, assignment_id, correct, total, score, created_at, items_json) VALUES (?, 'block', ?, 1, ?, 6, 6, 100, ?, '[]')", user, a === "h1" ? "a" : "b", a, "2026-11-03T10:00:00.000Z");
  }
  dailyJobs(w.ctx, new Date("2026-11-03T12:00:00.000Z"));
  assert.equal(w.queue().filter((m) => m.kind === "hausaufgaben").length, 0, "vor 15 Uhr nichts");
  dailyJobs(w.ctx, evening);
  const q = w.queue().filter((m) => m.kind === "hausaufgaben");
  assert.equal(q.length, 1);
  assert.equal(q[0]!.user_id, w.ids.kid);
  assert.match(q[0]!.body_text, /^Hallo Anna,/);
  assert.match(q[0]!.body_text, /Übung b/);
  assert.doesNotMatch(q[0]!.body_text, /Übung a/, "erledigte Hausaufgabe nicht genannt");
  assert.doesNotMatch(q[0]!.body_text, DASH);
  assert.equal(homeworkReminders(w.ctx, evening), 0, "nicht doppelt");

  // eigene Uhrzeit: Anna will erst um 19 Uhr erinnert werden
  run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, created_by, created_at) VALUES ('h3', ?, 'block', 'a', 1, 6, '2026-11-05', ?, ?)", w.k.a, w.ids.t, "2026-11-04T08:00:00.000Z");
  setMailHour(w.db, { id: w.ids.kid, role: "student" }, "hausaufgaben", 19);
  const annas = () => w.queue().filter((m) => m.kind === "hausaufgaben" && m.user_id === w.ids.kid).length;
  homeworkReminders(w.ctx, new Date("2026-11-04T16:30:00.000Z"));
  assert.equal(annas(), 1, "17:30 Uhr: Ben (Vorgabe 15 Uhr) ja, Anna noch nicht");
  assert.equal(w.queue().at(-1)!.user_id, w.ids.kid2);
  homeworkReminders(w.ctx, new Date("2026-11-04T18:30:00.000Z"));
  assert.equal(annas(), 2, "19:30 Uhr: jetzt Anna");
});

test("Hausaufgaben-Erinnerung: weitere Arten zu üben (Aktivitäten-Registry) in derselben Nachricht, auch ohne normale Hausaufgabe", () => {
  const w = world();
  const due = "2026-11-04";
  run(w.db, "INSERT INTO assignments (id, class_id, kind, block_id, level, count, due_date, created_by, created_at) VALUES ('h1', ?, 'block', 'a', 1, 6, ?, ?, ?)", w.k.a, due, w.ids.t, "2026-11-02T09:00:00.000Z");
  for (const id of [w.ids.kid, w.ids.kid6]) {
    setMailPref(w.db, { id, role: "student" }, "hausaufgaben", true);
    rememberAddress(w.db, { id, role: "student" }, `${id}@schule.example`);
  }
  // kid hat beides, kid6 (andere Klasse) nur die weitere Art
  registerActivity({ id: "test-erinnerung", offeneHausaufgabenTitel: (_db, kind, tag) => (tag === due && (kind === w.ids.kid || kind === w.ids.kid6) ? ["Kurs Schleifen"] : []) });
  try {
    const evening = new Date("2026-11-03T16:30:00.000Z");
    assert.equal(homeworkReminders(w.ctx, evening), 2);
    const q = w.queue().filter((m) => m.kind === "hausaufgaben");
    const anna = q.filter((m) => m.user_id === w.ids.kid);
    assert.equal(anna.length, 1, "eine Nachricht für beide Arten");
    assert.match(anna[0]!.body_text, /Übung a/);
    assert.match(anna[0]!.body_text, /Kurs Schleifen/);
    const cem = q.filter((m) => m.user_id === w.ids.kid6);
    assert.equal(cem.length, 1, "auch ohne normale Hausaufgabe");
    assert.match(cem[0]!.body_text, /Kurs Schleifen/);
    assert.equal(homeworkReminders(w.ctx, evening), 0, "nicht doppelt");
  } finally {
    registerActivity({ id: "test-erinnerung" });
  }
});

test("Duelle: Einladung, Erinnerung nach 2 Tagen, Zusage, Start und Ergebnis; Antworten auf Rückmeldungen", () => {
  const w = world();
  const t0 = new Date("2026-11-02T10:00:00.000Z");
  run(w.db, "INSERT INTO duels (id, kind, title, settings_json, state, starts_on, ends_on, created_by, created_at) VALUES ('d1', 'practice', 'Wer übt mehr?', '{\"practice\":{}}', 'invited', '2026-11-03', '2026-11-09', ?, ?)", w.ids.t, t0.toISOString());
  run(w.db, "INSERT INTO duel_classes (duel_id, class_id, invited_at, accepted_at, accepted_by) VALUES ('d1', ?, ?, ?, ?)", w.k.a, t0.toISOString(), t0.toISOString(), w.ids.t);
  run(w.db, "INSERT INTO duel_classes (duel_id, class_id, invited_at) VALUES ('d1', ?, ?)", w.k.c, t0.toISOString());

  scanEvents(w.ctx, new Date("2026-11-02T10:05:00.000Z"));
  let q = w.queue();
  assert.equal(q.length, 1, "nur die Lehrkraft der eingeladenen Klasse");
  assert.equal(q[0]!.user_id, w.ids.t2);
  assert.match(q[0]!.body_text, /Lena Lehrer lädt deine Klasse 6a zu „Wer übt mehr\?“ ein/);
  assert.match(q[0]!.body_text, /https:\/\/app\.example\/#\/lehrkraft\/challenges\/klassen\/d1/);
  scanEvents(w.ctx, new Date("2026-11-03T10:05:00.000Z"));
  assert.equal(w.queue().length, 1, "nach einem Tag noch keine Erinnerung");
  scanEvents(w.ctx, new Date("2026-11-04T10:05:00.000Z"));
  q = w.queue();
  assert.equal(q.length, 2);
  assert.match(q[1]!.subject, /Erinnerung/);
  scanEvents(w.ctx, new Date("2026-11-04T10:10:00.000Z"));
  assert.equal(w.queue().length, 2, "Erinnerung nur einmal");

  // Zusage: Mail an die einladende Lehrkraft, Start an beide
  const acceptAt = "2026-11-04T11:00:00.000Z";
  run(w.db, "UPDATE duel_classes SET accepted_at = ?, accepted_by = ? WHERE duel_id = 'd1' AND class_id = ?", acceptAt, w.ids.t2, w.k.c);
  run(w.db, "UPDATE duels SET state = 'running' WHERE id = 'd1'");
  scanEvents(w.ctx, new Date("2026-11-04T11:05:00.000Z"));
  q = w.queue().slice(2);
  const accept = q.find((m) => m.subject.startsWith("Zusage"))!;
  assert.equal(accept.user_id, w.ids.t);
  assert.match(accept.body_text, /Die 6a macht bei „Wer übt mehr\?“ mit/);
  assert.deepEqual(q.filter((m) => m.subject.startsWith("Los geht")).map((m) => m.user_id).sort(), [w.ids.t, w.ids.t2].sort());

  // Ende mit Ergebnis (5a hat geübt)
  run(w.db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', 'a', 1, 6, 6, 100, ?, '[]')", w.ids.kid, "2026-11-05T10:00:00.000Z");
  scanEvents(w.ctx, new Date("2026-11-10T10:00:00.000Z"));   // nach dem letzten Tag: das Duell wird beendet
  const ends = w.queue().filter((m) => m.subject.startsWith("Ergebnis"));
  assert.equal(ends.length, 2);
  assert.match(ends[0]!.body_text, /ist vorbei/);
  assert.match(ends[0]!.body_text, /5a: .*Punkte je Kind/);
  for (const m of w.queue()) assert.doesNotMatch(m.subject + m.body_text, DASH);

  // Antwort auf eine Rückmeldung: nur Kinder, erst nach Opt-in
  const rep = (id: string, userId: string) => run(w.db, "INSERT INTO reports (id, created_at, user_id, role, kind, category, comment, status, block_id) VALUES (?, ?, ?, 'student', 'report', 'task', 'x', 'neu', 'a')", id, "2026-11-10T09:00:00.000Z", userId);
  const reply = (id: string, reportId: string, at: string) => run(w.db, "INSERT INTO report_messages (id, report_id, created_at, side, kind, author_id, author_name, text) VALUES (?, ?, ?, 'staff', 'reply', ?, 'Lena Lehrer', 'Danke!')", id, reportId, at, w.ids.t);
  rep("r1", w.ids.kid);
  reply("m1", "r1", "2026-11-10T10:00:00.000Z");
  const before = w.queue().length;
  scanEvents(w.ctx, new Date("2026-11-10T10:05:00.000Z"));
  assert.equal(w.queue().length, before, "Kind ohne Opt-in: keine Mail");
  setMailPref(w.db, { id: w.ids.kid, role: "student" }, "antworten", true);
  rememberAddress(w.db, { id: w.ids.kid, role: "student" }, "kid@schule.example");
  reply("m2", "r1", "2026-11-10T11:00:00.000Z");
  scanEvents(w.ctx, new Date("2026-11-10T11:05:00.000Z"));
  const answer = w.queue().at(-1)!;
  assert.equal(answer.kind, "antworten");
  assert.match(answer.body_text, /Antwort auf deine Rückmeldung zu „Übung a“/);
  assert.doesNotMatch(answer.body_text, /Danke!/, "der Text der Antwort steht nicht in der Mail");
});

test("Abmelden: signiertes Token, GET bestellt nichts ab, POST schon, One-Click, falsche Signatur", async () => {
  const w = world();
  const token = unsubscribeToken("geheim", w.ids.t, "duelle");
  assert.deepEqual(verifyUnsubscribe("geheim", token), { userId: w.ids.t, kind: "duelle" });
  assert.equal(verifyUnsubscribe("anders", token), null);
  assert.equal(verifyUnsubscribe("geheim", token.slice(0, -1) + (token.endsWith("A") ? "B" : "A")), null);
  const teacher = { id: w.ids.t, role: "teacher" as const };

  const page = await w.app.request(`/mail/abmelden?t=${encodeURIComponent(token)}`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Klasse gegen Klasse/);
  assert.equal(mailEnabled(w.db, teacher, "duelle"), true, "GET (z. B. Virenscanner) ändert nichts");

  const done = await w.app.request(`/mail/abmelden?t=${encodeURIComponent(token)}`, { method: "POST", body: new URLSearchParams({ was: "diese" }) });
  assert.equal(done.status, 200);
  assert.equal(mailEnabled(w.db, teacher, "duelle"), false);
  assert.equal(mailEnabled(w.db, teacher, "duellverlauf"), true, "nur diese Art");

  const admin = { id: w.ids.admin, role: "teacher" as const, account: "admin" };
  const oneClick = await w.app.request(`/mail/abmelden?t=${encodeURIComponent(unsubscribeToken("geheim", w.ids.admin, "meldungen"))}`, { method: "POST", body: new URLSearchParams({ "List-Unsubscribe": "One-Click" }) });
  assert.equal(await oneClick.text(), "Abbestellt.");
  assert.equal(mailEnabled(w.db, admin, "meldungen"), false, "Admin: Übersicht per One-Click abbestellt");
  assert.equal(mailEnabled(w.db, admin, "duelle"), true);

  const all = await w.app.request(`/mail/abmelden?t=${encodeURIComponent(unsubscribeToken("geheim", w.ids.t, "duellverlauf"))}`, { method: "POST", body: new URLSearchParams({ was: "alle" }) });
  assert.equal(all.status, 200);
  assert.equal(mailEnabled(w.db, teacher, "duellverlauf"), false);

  const bad = await w.app.request("/mail/abmelden?t=kaputt", { method: "POST" });
  assert.equal(bad.status, 400);

  // Einstellungen in der App
  const cookie = w.cookie(w.ids.kid);
  const settings = await (await w.app.request("/api/mail", { headers: { Cookie: cookie } })).json() as { address: string | null; kinds: { kind: string; enabled: boolean }[] };
  assert.equal(settings.address, null);
  assert.deepEqual(settings.kinds.map((k) => [k.kind, k.enabled]), [["antworten", false], ["hausaufgaben", false], ["uebung", false]]);
  const put = await w.app.request("/api/mail", { method: "PUT", headers: { Cookie: cookie, "Content-Type": "application/json", Origin: config.publicUrl }, body: JSON.stringify({ kind: "hausaufgaben", enabled: true }) });
  assert.equal(put.status, 200);
  assert.equal(mailEnabled(w.db, { id: w.ids.kid, role: "student" }, "hausaufgaben"), true);
  const wrong = await w.app.request("/api/mail", { method: "PUT", headers: { Cookie: cookie, "Content-Type": "application/json", Origin: config.publicUrl }, body: JSON.stringify({ kind: "meldungen", enabled: true }) });
  assert.equal(wrong.status, 400, "Art für Admins kann ein Kind nicht einschalten");
  const hourPut = await w.app.request("/api/mail", { method: "PUT", headers: { Cookie: cookie, "Content-Type": "application/json", Origin: config.publicUrl }, body: JSON.stringify({ kind: "hausaufgaben", hour: 13 }) });
  const after = await hourPut.json() as { kinds: { kind: string; hour?: number; hours?: { hour: number }[] }[] };
  assert.equal(after.kinds.find((k) => k.kind === "hausaufgaben")!.hour, 13);
  assert.deepEqual(after.kinds.find((k) => k.kind === "hausaufgaben")!.hours!.map((h) => h.hour), [13, 15, 17, 19]);
  assert.equal(after.kinds.find((k) => k.kind === "antworten")!.hour, undefined, "Antworten ohne Uhrzeit");
  const tCookie = w.cookie(w.ids.t);
  const tSettings = await (await w.app.request("/api/mail", { headers: { Cookie: tCookie } })).json() as { kinds: { kind: string }[] };
  assert.deepEqual(tSettings.kinds.map((k) => k.kind), ["duelle", "duellverlauf"], "Lehrkraft: nur Klasse gegen Klasse");
  const tWrong = await w.app.request("/api/mail", { method: "PUT", headers: { Cookie: tCookie, "Content-Type": "application/json", Origin: config.publicUrl }, body: JSON.stringify({ kind: "meldungen", enabled: true }) });
  assert.equal(tWrong.status, 400, "Lehrkraft kann die Admin-Übersicht nicht einschalten");
  const aCookie = w.cookie(w.ids.admin);
  const rhythmPut = await w.app.request("/api/mail", { method: "PUT", headers: { Cookie: aCookie, "Content-Type": "application/json", Origin: config.publicUrl }, body: JSON.stringify({ kind: "meldungen", rhythm: "freitags" }) });
  const aSettings = await rhythmPut.json() as { kinds: { kind: string; rhythm?: string; text: string }[] };
  assert.equal(aSettings.kinds.find((k) => k.kind === "meldungen")!.rhythm, "freitags");
  assert.deepEqual(aSettings.kinds.map((k) => k.kind), ["meldungen", "duelle", "duellverlauf"], "Admin: Übersicht und Klasse gegen Klasse");
  assert.match(aSettings.kinds.find((k) => k.kind === "meldungen")!.text, /Feedback zur App/);
  const badRhythm = await w.app.request("/api/mail", { method: "PUT", headers: { Cookie: tCookie, "Content-Type": "application/json", Origin: config.publicUrl }, body: JSON.stringify({ kind: "duelle", rhythm: "freitags" }) });
  assert.equal(badRhythm.status, 400, "Duelle haben keinen Rhythmus");
  const badHour = await w.app.request("/api/mail", { method: "PUT", headers: { Cookie: cookie, "Content-Type": "application/json", Origin: config.publicUrl }, body: JSON.stringify({ kind: "hausaufgaben", hour: 3 }) });
  assert.equal(badHour.status, 400);
});

test("Mail: App-Icon steht eingebettet im Kopf und wird beim Versand angehängt", async () => {
  const body = render("Betreff", { appName: "App", greeting: "Hallo Max", icon: "inbox", headline: "Kopf", paragraphs: ["Text"], kind: "meldungen", unsubscribeUrl: "https://app.example/x" });
  assert.match(body.html, /<img src="cid:app-icon@merici"/);
  assert.doesNotMatch(body.html, /src="https?:/, "nichts wird von außen geladen");
  const [icon] = appIconAttachments(body.html)!;
  assert.equal(icon!.cid, "app-icon@merici");
  assert.ok(icon!.content.length > 500);
  assert.equal(appIconAttachments("<p>ohne</p>"), undefined);
});
