// Welche Mails wann entstehen. Alles läuft über Abfragen auf vorhandene Daten (keine Haken in den Routen): Der Zeitgeber
// (index.ts) ruft regelmäßig `scanEvents` (Duelle, Antworten) und einmal am Tag die Übersichten auf. Merker (mail_keys)
// verhindern doppelten Versand; Ereignisse vor dem ersten Start des Mail-Moduls (meta „mail_started_at“) lösen nichts aus.
//
// Zeiten nach Europe/Berlin, je Person selbst gewählt (mail_times): Meldungen Vorgabe 16 Uhr (7, 12, 16 oder 18 Uhr) und
// nur an Schultagen (mail_rhythm: jeden Tag, nur Schultage oder freitags),
// Hausaufgaben-Erinnerung am Tag vor der Abgabe, Vorgabe 15 Uhr (13, 15, 17 oder 19 Uhr).
//
// Bewusst NICHT: ein Annehmen/Ablehnen-Link ohne Anmeldung in der Einladung. Mail-Programme und Virenscanner öffnen Links
// automatisch, ein Klick-Link würde dann von selbst zustimmen. Der Link führt zum Duell in der App, dort entscheidet die
// angemeldete Lehrkraft der Klasse (nur sie darf das).

import { all, get, run, type Db } from "@app/server/db.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import { berlinDay, practiceDays, weekGoal } from "../weekgoal.ts";
import { isSchoolDay } from "../../src/shared/schoolcalendar.ts";
import { activities } from "../activity-registry.ts";
import { visibleSql } from "../audience.ts";
import { assignmentTitle, partDone, partWithdrawn, parseOptions } from "../domain.ts";
import { duelStanding, settleDuels } from "../challenge/duels.ts";
import { enqueueMail, keyTaken, type EnqueueResult } from "./queue.ts";
import { mailClock, mailHour, mailRhythm, recipientsWith, type MailKind, type MailRhythm } from "./prefs.ts";
import { enqueuePush, pushRecipients, quietHour } from "../push/store.ts";
import { greetingFor, longDate, plural, render, type Block, type Layout } from "./templates.ts";
import { unsubscribeUrl } from "./token.ts";

export interface MailContext {
  db: Db;
  secret: string;
  publicUrl: string;
  appName: string;
  /** Katalog der App (Übungstitel, zurückgezogene Übungen, Duell-Stand); ohne ihn fehlen nur Titel und Werte */
  catalog?: BlockCatalog;
}

const DAY = 24 * 60 * 60 * 1000;
/** Ereignisse, die älter sind, lösen keine Mail mehr aus (z. B. nach längerem Stillstand des Servers) */
const RECENT_DAYS = 10;
const REMIND_AFTER_MS = 2 * DAY;
/** Hausaufgaben-Erinnerung nicht später als 21 Uhr */
const LATEST_HOUR = 21;

const getMetaValue = (db: Db, key: string) => get<{ value: string }>(db, "SELECT value FROM meta WHERE key = ?", key)?.value;
const setMetaValue = (db: Db, key: string, value: string) =>
  run(db, "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);

/** Startzeitpunkt des Mail-Moduls (beim ersten Aufruf gesetzt): ältere Ereignisse lösen keine Mail aus */
export function mailWatermark(db: Db, now = new Date()): string {
  const found = getMetaValue(db, "mail_started_at");
  if (found) return found;
  const at = now.toISOString();
  setMetaValue(db, "mail_started_at", at);
  return at;
}

const addDays = (day: string, n: number) => { const d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const hourFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Berlin" });
export const berlinHour = (d: Date) => Number(hourFormat.formatToParts(d).find((p) => p.type === "hour")?.value ?? 0);
const later = (a: string, b: string) => (a > b ? a : b);
/** „Klasse 7c“ → „7c“ */
const className = (name: string) => name.replace(/^Klasse\s*(?=\d)/i, "").trim() || name;
const kindLabel = (kind: string) => (kind === "mastery" ? "Wer ist zuerst sicher?" : kind === "together" ? "Alle zusammen" : "Wer übt mehr?");
/** „Alle zusammen“ liegt in der Tabelle duels als kind 'practice' mit settings_json.together (der CHECK lässt nur practice und mastery zu) */
const duelKindOf = (db: Db, d: { id: string; kind: string }): string => {
  if (d.kind !== "practice") return d.kind;
  try { return (JSON.parse(get<{ s: string }>(db, "SELECT settings_json AS s FROM duels WHERE id = ?", d.id)?.s ?? "{}") as { together?: unknown }).together ? "together" : "practice"; }
  catch { return "practice"; }
};
const span = (from: string, to: string) => (from === to ? longDate(from) : `${longDate(from)} bis ${longDate(to)}`);

interface Person { id: string; name: string; role: "teacher" | "student" }
const person = (db: Db, id: string) => get<Person>(db, "SELECT id, name, role FROM users WHERE id = ?", id);

/** Text einer Mitteilung aus dem ersten Absatz der Mail (groß anfangen); endet er mit Doppelpunkt, folgt die Liste der Mail */
const pushBody = (body: Pick<Layout, "paragraphs" | "blocks">) => {
  let text = (body.paragraphs[0] ?? "").trim();
  const list = body.blocks?.find((b): b is Extract<Block, { type: "liste" }> => b.type === "liste");
  if (text.endsWith(":")) text = list ? `${text} ${list.rows.join(", ")}` : text.replace(/:$/, ".");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/**
 * Benachrichtigung an eine Person: als Mail (Abmelde-Link und List-Unsubscribe je Art) und als Mitteilung auf ihren Geräten,
 * je nachdem, was sie für die Art eingeschaltet hat. `push: false` = nur Mail (z. B. die Übersicht, deren Mitteilungen sofort kommen).
 */
function send(ctx: MailContext, to: Person, kind: MailKind, subject: string, body: Omit<Layout, "appName" | "greeting" | "kind" | "unsubscribeUrl">, keys: string[], now: Date, push = true): EnqueueResult {
  const unsub = unsubscribeUrl(ctx.publicUrl, ctx.secret, to.id, kind);
  const mail = render(subject, { ...body, appName: ctx.appName, greeting: greetingFor(to.name), kind, unsubscribeUrl: unsub });
  const mailed = enqueueMail(ctx.db, {
    userId: to.id, kind, ...mail, keys,
    headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  }, now);
  const pushed = push
    ? enqueuePush(ctx.db, { userId: to.id, kind, keys, message: { title: subject, body: pushBody(body), url: body.action?.url, tag: kind } }, now)
    : "aus";
  return pushed === "eingereiht" ? "eingereiht" : mailed;
}

const link = (ctx: MailContext, hash: string) => `${ctx.publicUrl}/${hash}`;
const blockTitle = (ctx: MailContext, id: string | null | undefined) => (id ? ctx.catalog?.get(id)?.title : undefined);

/** Lehrkräfte, die für eine Klasse entscheiden (Owner, Freigabe mit Bearbeiten) */
const deciders = (db: Db, classId: string) => all<{ id: string }>(
  db,
  `SELECT owner_id AS id FROM classes WHERE id = ? AND owner_id IS NOT NULL
   UNION SELECT teacher_id AS id FROM class_shares WHERE class_id = ? AND access = 'edit'`,
  classId, classId,
).map((r) => r.id);

// ---------------------------------------------------------------------------
// 1. Neue Meldungen: tägliche Übersicht

/** Ist heute ein Tag für die Übersicht? Ausgelassene Tage kommen in der nächsten Übersicht mit (seit der letzten). */
const rhythmDay = (rhythm: MailRhythm, day: string) =>
  rhythm === "taeglich" ? true : rhythm === "freitags" ? new Date(day + "T12:00:00Z").getUTCDay() === 5 : isSchoolDay(day);

/** Letzte Übersicht einer Person (mail_digest) */
const lastDigest = (db: Db, userId: string, kind: MailKind) => get<{ last_at: string }>(db, "SELECT last_at FROM mail_digest WHERE user_id = ? AND kind = ?", userId, kind)?.last_at;
const setLastDigest = (db: Db, userId: string, kind: MailKind, at: string) =>
  run(db, "INSERT INTO mail_digest (user_id, kind, last_at) VALUES (?, ?, ?) ON CONFLICT(user_id, kind) DO UPDATE SET last_at = excluded.last_at", userId, kind, at);

/**
 * Übersicht der Rückmeldungen seit der letzten Übersicht, nur für Admins (Lehrkräfte sehen Meldungen ihrer Klassen nur in der App).
 * Jede Person zu ihrer Uhrzeit (mail_times, Vorgabe 16 Uhr), höchstens einmal am Tag; nur wenn es Neues gibt.
 */
export function reportsDigest(ctx: MailContext, now = new Date()): number {
  const { db } = ctx;
  const watermark = mailWatermark(db, now);
  const until = now.toISOString();
  const day = berlinDay(now);
  const hour = berlinHour(now);
  let queued = 0;
  // nur Admins (recipientsWith liefert für „meldungen“ nur Admins laut isAdmin: ADMIN_ACCOUNTS, lokales Admin-Konto, Admin-Gruppe)
  for (const teacher of recipientsWith(db, "teacher", "meldungen")) {
    if (hour < teacher.hour || !rhythmDay(teacher.rhythm, day)) continue;
    const last = lastDigest(db, teacher.id, "meldungen");
    if (last && berlinDay(last) === day) continue;   // heute schon dran gewesen
    // erste Übersicht (neu eingeschaltet oder neue Lehrkraft): höchstens die letzten 3 Tage, freitags die letzte Woche
    const since = last ?? later(watermark, new Date(now.getTime() - (teacher.rhythm === "freitags" ? 7 : 3) * DAY).toISOString());
    setLastDigest(db, teacher.id, "meldungen", until);
    const reports = all<{ kind: string }>(
      db, "SELECT kind FROM reports WHERE created_at > ? AND created_at <= ? AND (user_id IS NULL OR user_id <> ?) AND status = 'neu' AND teacher_status <> 'erledigt'", since, until, teacher.id,
    );
    if (!reports.length) continue;
    const to: Person = { id: teacher.id, name: teacher.name, role: "teacher" };
    const key = [`meldungen:${teacher.id}:${day}`];

    // alles noch Offene (außer den eigenen), nach Art gezählt; schon Bearbeitetes zählt nicht
    const count = (kind: string) => reports.filter((r) => r.kind === kind).length;
    const row = (kind: string, one: string, many: string) => ({ count: count(kind), label: count(kind) === 1 ? one : many });
    const rows = [
      row("report", "Meldung zu einer Aufgabe", "Meldungen zu Aufgaben"),
      row("feedback", "Feedback zur App", "Feedbacks zur App"),
      row("suggestion", "Vorschlag für einen Aufgabentyp", "Vorschläge für Aufgabentypen"),
    ].filter((r) => r.count > 0);
    if (!rows.length) continue;
    if (send(ctx, to, "meldungen", `${ctx.appName}: ${plural(reports.length, "neue Rückmeldung", "neue Rückmeldungen")}`, {
      icon: "inbox", headline: plural(reports.length, "neue Rückmeldung", "neue Rückmeldungen"),
      paragraphs: ["seit der letzten Übersicht ist Neues eingegangen:"],
      blocks: [{ type: "zahlen", rows }],
      action: { label: "Rückmeldungen ansehen", url: link(ctx, "#/lehrkraft/verwaltung/meldungen") },
    }, key, now, false) === "eingereiht") queued += 1;
  }
  return queued;
}

// ---------------------------------------------------------------------------
// 2. Hausaufgaben-Erinnerung (nur Kinder, die sie selbst eingeschaltet haben)

interface HomeworkRow {
  id: string; kind: "block" | "worksheet"; block_id: string | null; count: number; options_json: string | null; group_id: string | null;
  ws_title: string | null; g_title: string | null;
}

/**
 * Am Tag vor der Abgabe: offene Hausaufgaben mit Termin morgen, zur selbst gewählten Uhrzeit (Vorgabe 15 Uhr). Kommt danach
 * am selben Tag noch eine Hausaufgabe für morgen dazu, erinnert ein späterer Lauf daran (bis 21 Uhr), höchstens eine Mail je Tag.
 * Hausaufgaben weiterer Arten zu üben (Aktivitäten-Registry, z. B. Kurs-Hausaufgaben) stehen in derselben Liste.
 */
export function homeworkReminders(ctx: MailContext, now = new Date()): number {
  const { db } = ctx;
  const tomorrow = addDays(berlinDay(now), 1);
  const withdrawn = (id: string) => ctx.catalog?.get(id)?.withdrawn === true;
  let queued = 0;
  const hour = berlinHour(now);
  // Kinder mit Mail (Adresse) oder Mitteilung (Gerät); send() entscheidet je Weg
  const kids = new Map(recipientsWith(db, "student", "hausaufgaben").map((k) => [k.id, { id: k.id, name: k.name, hour: k.hour }]));
  for (const u of pushRecipients(db, "hausaufgaben", "student")) {
    const p = kids.has(u.id) ? null : person(db, u.id);
    if (p) kids.set(u.id, { id: p.id, name: p.name, hour: mailHour(db, u.id, "hausaufgaben") ?? 15 });
  }
  for (const kid of kids.values()) {
    if (hour < kid.hour || hour > LATEST_HOUR || keyTaken(db, `hausaufgaben:${kid.id}:${tomorrow}`)) continue;
    const rows = all<HomeworkRow>(
      db,
      `SELECT a.id, a.kind, a.block_id, a.count, a.options_json, a.group_id, w.title AS ws_title, g.title AS g_title
       FROM assignments a JOIN memberships m ON m.class_id = a.class_id AND m.user_id = ? AND m.role = 'student'
       LEFT JOIN worksheets w ON w.id = a.worksheet_id LEFT JOIN assignment_groups g ON g.id = a.group_id
       WHERE a.due_date = ? AND ${visibleSql("a", "?")}
       ORDER BY a.created_at`,
      kid.id, tomorrow, kid.id,
    ).filter((row) => row.kind !== "block" || !partWithdrawn(withdrawn, row.block_id, row.options_json));
    const extra = activities().flatMap((a) => a.offeneHausaufgabenTitel?.(db, kid.id, tomorrow) ?? []);
    if (!rows.length && !extra.length) continue;
    const stats = new Map<string, { rounds: number; tasks: number }>();
    if (rows.length) for (const s of all<{ assignment_id: string; rounds: number; tasks: number }>(
      db,
      `SELECT assignment_id, COUNT(*) AS rounds, SUM(total) AS tasks FROM results WHERE user_id = ? AND assignment_id IN (${rows.map(() => "?").join(",")}) GROUP BY assignment_id`,
      kid.id, ...rows.map((r) => r.id),
    )) stats.set(s.assignment_id, { rounds: Number(s.rounds), tasks: Number(s.tasks ?? 0) });
    // Einheiten: Einzel-Hausaufgabe oder Gruppe (Serie, Plan, mehrere Übungen); offen, solange ein Teil nicht erledigt ist
    const units = new Map<string, { title: string; open: boolean }>();
    for (const row of rows) {
      const key = row.group_id ? "g:" + row.group_id : "a:" + row.id;
      const unit = units.get(key) ?? { title: row.group_id && row.g_title ? row.g_title : assignmentTitle(row, (id) => blockTitle(ctx, id)), open: false };
      const s = stats.get(row.id);
      if (!partDone({ ...parseOptions(row.options_json), count: row.count }, s?.rounds ?? 0, s?.tasks ?? 0)) unit.open = true;
      units.set(key, unit);
    }
    const open = [...[...units.values()].filter((u) => u.open).map((u) => u.title), ...extra];
    if (!open.length) continue;
    if (send(ctx, { ...kid, role: "student" }, "hausaufgaben", open.length === 1 ? "Erinnerung: Hausaufgabe bis morgen" : "Erinnerung: Hausaufgaben bis morgen", {
      icon: "clipboard-list", headline: open.length === 1 ? "Hausaufgabe bis morgen" : "Hausaufgaben bis morgen",
      paragraphs: [`morgen (${longDate(tomorrow)}) ist Abgabe. ${open.length === 1 ? "Diese Hausaufgabe ist noch offen:" : "Diese Hausaufgaben sind noch offen:"}`],
      blocks: [{ type: "liste", rows: open }],
      action: { label: `Zu ${ctx.appName}`, url: link(ctx, "#/") },
    }, [`hausaufgaben:${kid.id}:${tomorrow}`], now) === "eingereiht") queued += 1;
  }
  return queued;
}

// ---------------------------------------------------------------------------
// 3. Klasse gegen Klasse

interface DuelInfo { id: string; kind: string; title: string; state: string; starts_on: string; ends_on: string; created_by: string | null; ended_at: string | null }

function duelMails(ctx: MailContext, now: Date, from: string): number {
  const { db } = ctx;
  let queued = 0;
  const ok = (r: EnqueueResult) => { if (r === "eingereiht") queued += 1; };
  const today = berlinDay(now);
  const duelLink = (id: string) => link(ctx, `#/lehrkraft/challenges/klassen/${encodeURIComponent(id)}`);
  const duel = (id: string) => get<DuelInfo>(db, "SELECT id, kind, title, state, starts_on, ends_on, created_by, ended_at FROM duels WHERE id = ?", id)!;

  // a) Einladung an die Lehrkraft der eingeladenen Klasse, nach zwei Tagen ohne Entscheidung eine Erinnerung
  const invites = all<{ duel_id: string; class_id: string; at: string; class_name: string }>(
    db,
    `SELECT dc.duel_id, dc.class_id, COALESCE(dc.added_at, dc.invited_at) AS at, c.name AS class_name
     FROM duel_classes dc JOIN duels d ON d.id = dc.duel_id JOIN classes c ON c.id = dc.class_id
     WHERE dc.accepted_at IS NULL AND dc.declined_at IS NULL AND d.state IN ('invited', 'running') AND COALESCE(dc.added_at, dc.invited_at) > ?`,
    from,
  );
  for (const inv of invites) {
    const d = duel(inv.duel_id);
    const creator = d.created_by ? person(db, d.created_by) : undefined;
    const who = creator ? creator.name : "Eine Lehrkraft";
    for (const teacherId of deciders(db, inv.class_id)) {
      if (teacherId === d.created_by) continue;
      const to = person(db, teacherId);
      if (!to) continue;
      const inviteKey = `duel-einladung:${d.id}:${inv.class_id}:${teacherId}`;
      const remindKey = `duel-erinnerung:${d.id}:${inv.class_id}:${teacherId}`;
      const old = now.getTime() - Date.parse(inv.at) >= REMIND_AFTER_MS;
      const facts: Block[] = [{ type: "fakten", rows: [{ label: "Art", value: kindLabel(duelKindOf(db, d)) }, { label: "Zeitraum", value: span(d.starts_on, d.ends_on) }] }];
      if (!keyTaken(db, inviteKey)) {
        // erst entdeckt, als die Einladung schon alt war: nur eine Mail, keine Erinnerung gleich hinterher
        ok(send(ctx, to, "duelle", `Einladung: ${className(inv.class_name)} gegen andere Klassen`, {
          icon: "handshake", headline: `Einladung für die ${className(inv.class_name)}`,
          paragraphs: [`${who} lädt deine Klasse ${className(inv.class_name)} zu „${d.title}“ ein.`, "Ob ihr mitmacht, entscheidest du in der App. Es geht los, sobald zwei Klassen dabei sind. Sagt ihr später zu, steigt ihr noch ein."],
          blocks: facts,
          action: { label: "Einladung ansehen", url: duelLink(d.id) },
        }, old ? [inviteKey, remindKey] : [inviteKey], now));
      } else if (old && !keyTaken(db, remindKey)) {
        ok(send(ctx, to, "duelle", `Erinnerung: Einladung für ${className(inv.class_name)} ist noch offen`, {
          icon: "alarm-clock", headline: "Einladung noch offen",
          paragraphs: [`Die Einladung von ${who} zu „${d.title}“ wartet noch auf deine Entscheidung.`, "Sag kurz zu oder ab, dann wissen die anderen Klassen Bescheid."],
          blocks: facts,
          action: { label: "Jetzt entscheiden", url: duelLink(d.id) },
        }, [remindKey], now));
      }
    }
  }

  // b) Zusage oder Absage an die einladende Lehrkraft (nicht für die eigenen Klassen, denen sie selbst zugestimmt hat)
  const decisions = all<{ duel_id: string; class_id: string; accepted_at: string | null; declined_at: string | null; class_name: string }>(
    db,
    `SELECT dc.duel_id, dc.class_id, dc.accepted_at, dc.declined_at, c.name AS class_name
     FROM duel_classes dc JOIN duels d ON d.id = dc.duel_id JOIN classes c ON c.id = dc.class_id
     WHERE d.created_by IS NOT NULL
       AND ((dc.declined_at IS NOT NULL AND dc.declined_at > ?) OR (dc.declined_at IS NULL AND dc.accepted_at > ? AND (dc.accepted_by IS NULL OR dc.accepted_by <> d.created_by)))`,
    from, from,
  );
  for (const dec of decisions) {
    const d = duel(dec.duel_id);
    const to = person(db, d.created_by!);
    if (!to) continue;
    const name = className(dec.class_name);
    const yes = dec.declined_at === null;
    const extra = yes
      ? d.state === "running" ? "Damit sind mindestens zwei Klassen dabei, es kann losgehen." : "Sobald zwei Klassen dabei sind, geht es los."
      : d.state === "declined" ? "Damit sind weniger als zwei Klassen übrig, das Duell findet nicht statt." : "Die anderen Klassen bleiben dabei.";
    ok(send(ctx, to, "duelle", yes ? `Zusage: ${name} macht mit` : `Absage: ${name} macht nicht mit`, {
      icon: yes ? "circle-check" : "circle-x", headline: yes ? `Zusage von der ${name}` : `Absage von der ${name}`,
      paragraphs: [yes ? `Die ${name} macht bei „${d.title}“ mit.` : `Die ${name} macht bei „${d.title}“ nicht mit.`],
      blocks: [{ type: "banner", icon: yes ? (d.state === "running" ? "flag" : "hourglass") : (d.state === "declined" ? "ban" : "thumbs-up"), text: extra }],
      action: { label: "Zum Duell", url: duelLink(d.id) },
    }, [`duel-entscheidung:${d.id}:${dec.class_id}`], now));
  }

  // Lehrkräfte aller Klassen, die mitmachen, und die einladende Lehrkraft
  const participants = (d: DuelInfo) => {
    const classes = all<{ class_id: string; name: string; accepted_at: string; added_at: string | null }>(
      db,
      "SELECT dc.class_id, c.name, dc.accepted_at, dc.added_at FROM duel_classes dc JOIN classes c ON c.id = dc.class_id WHERE dc.duel_id = ? AND dc.declined_at IS NULL AND dc.accepted_at IS NOT NULL ORDER BY c.name",
      d.id,
    );
    const ids = new Set<string>(classes.flatMap((c) => deciders(db, c.class_id)));
    if (d.created_by) ids.add(d.created_by);
    return { classes, people: [...ids].map((id) => person(db, id)).filter((p): p is Person => !!p && p.role === "teacher") };
  };

  // c) Start: alle haben zugestimmt und der erste Tag ist erreicht
  for (const d of all<DuelInfo>(db, "SELECT id, kind, title, state, starts_on, ends_on, created_by, ended_at FROM duels WHERE state = 'running' AND starts_on <= ?", today)) {
    const { classes, people } = participants(d);
    const lastAccept = classes.filter((c) => !c.added_at).map((c) => c.accepted_at).sort().pop();
    if (!lastAccept) continue;
    // Startzeitpunkt: letzte Zustimmung bzw. der erste Tag (Mitternacht in Berlin, grob als 00:00 UTC des Tages)
    const startedAt = later(lastAccept, d.starts_on + "T00:00:00.000Z");
    if (startedAt <= from) continue;
    for (const to of people) {
      ok(send(ctx, to, "duellverlauf", `Los geht's: ${d.title}`, {
        icon: "flag", headline: "Los geht's!",
        paragraphs: [`„${d.title}“ hat begonnen.`],
        blocks: [{ type: "fakten", rows: [{ label: "Dabei", value: classes.map((c) => className(c.name)).join(", ") }, { label: "Letzter Tag", value: longDate(d.ends_on) }] }],
        action: { label: "Zum Stand", url: duelLink(d.id) },
      }, [`duel-start:${d.id}:${to.id}`], now));
    }
  }

  // d) Ende mit Ergebnis. Mit geheimer Phase erst nach der Auflösung (bis zu 36 h nach dem Ende nachsehen; die Schlüssel verhindern doppelte Mails)
  const endedSince = new Date(Math.min(Date.parse(from), now.getTime() - 36 * 3600_000)).toISOString();
  for (const d of all<DuelInfo>(db, "SELECT id, kind, title, state, starts_on, ends_on, created_by, ended_at FROM duels WHERE state = 'ended' AND ended_at > ?", endedSince)) {
    const { classes, people } = participants(d);
    if (classes.length < 2) continue;   // nie richtig gestartet
    const standing = ctx.catalog ? safe(() => duelStanding(db, ctx.catalog!, d.id, now)) : null;
    if (standing?.secret) continue;   // noch nicht aufgelöst: die Lehrkräfte erfahren das Ergebnis zusammen mit der Klasse
    const nameOf = new Map(classes.map((c) => [c.class_id, className(c.name)]));
    if (duelKindOf(db, d) === "together") {
      // „Alle zusammen“: kein Sieger, das Ergebnis heißt geschafft oder nicht geschafft; nur Klassenwerte
      const tg = standing?.together;
      const word = standing?.duel.settings.together?.unit === "tasks" ? "Aufgaben" : "Punkte";
      const count = (n: number) => `${Math.round(n).toLocaleString("de-DE")} ${word}`;
      const text = !tg ? "Das Ergebnis steht in der App."
        : tg.reached ? "Geschafft! Alle Klassen zusammen haben das gemeinsame Ziel erreicht. Herzlichen Glückwunsch!"
        : `Das Ziel war diesmal nicht ganz erreicht: ${count(tg.total)} von ${count(tg.totalGoal)}. Das ist trotzdem eine starke Leistung.`;
      const share: Block[] = standing && tg
        ? [{ type: "fakten", rows: [{ label: "Gemeinsam", value: `${count(tg.total)} von ${count(tg.totalGoal)}` }, ...classes.map((c) => ({ label: className(c.name), value: count(standing.values[c.class_id] ?? 0) }))] }]
        : [];
      for (const to of people) {
        ok(send(ctx, to, "duellverlauf", `Ergebnis: ${d.title}`, {
          icon: "trophy", headline: d.title,
          paragraphs: [`„${d.title}“ ist vorbei.`],
          blocks: [{ type: "banner", icon: tg?.reached ? "party-popper" : "handshake", text }, ...share],
          action: { label: "Ergebnis ansehen", url: duelLink(d.id) },
        }, [`duel-ende:${d.id}:${to.id}`], now));
      }
      continue;
    }
    const winnerId = standing ? standing.winner?.classId ?? null : (() => { try { const w = JSON.parse(get<{ w: string | null }>(db, "SELECT winner_json AS w FROM duels WHERE id = ?", d.id)?.w ?? "null"); return w?.classId ?? null; } catch { return null; } })();
    const result = winnerId && nameOf.has(winnerId) ? `Gewonnen hat die ${nameOf.get(winnerId)}. Herzlichen Glückwunsch!` : "Diesmal gibt es keinen Sieger.";
    const unit = d.kind === "mastery" ? (v: number) => `${Math.round(v)} % sicher` : (v: number) => `${v.toLocaleString("de-DE", { maximumFractionDigits: 1 })} Punkte je Kind`;
    // Tageswertung: Tagessiege zuerst, dann der Gesamtwert
    const dayWins = standing?.dayWins;
    const wins = (id: string) => dayWins?.[id] ?? 0;
    const ranking: Block[] = standing
      ? [{ type: "rangliste", rows: classes.map((c) => ({ id: c.class_id, name: className(c.name), v: standing.values[c.class_id] ?? 0 })).sort((a, b) => wins(b.id) - wins(a.id) || b.v - a.v).map((x) => ({ name: x.name, value: dayWins ? `${wins(x.id)} ${wins(x.id) === 1 ? "Tagessieg" : "Tagessiege"}, ${unit(x.v)}` : unit(x.v), winner: x.id === winnerId })) }]
      : [];
    for (const to of people) {
      ok(send(ctx, to, "duellverlauf", `Ergebnis: ${d.title}`, {
        icon: "trophy", headline: d.title,
        paragraphs: [`„${d.title}“ ist vorbei.`],
        blocks: [{ type: "banner", icon: winnerId && nameOf.has(winnerId) ? "party-popper" : "handshake", text: result }, ...ranking],
        action: { label: "Ergebnis ansehen", url: duelLink(d.id) },
      }, [`duel-ende:${d.id}:${to.id}`], now));
    }
  }
  return queued;
}

function safe<T>(fn: () => T): T | null {
  try { return fn(); } catch (error) { console.error("[mail] Duell-Stand nicht berechenbar:", (error as Error).message); return null; }
}

// ---------------------------------------------------------------------------
// 4. Antworten auf Rückmeldungen (nur Kinder, nur mit Einschalten; für Lehrkräfte gibt es die Art nicht)

function replyMails(ctx: MailContext, now: Date, from: string): number {
  const { db } = ctx;
  const rows = all<{ id: string; report_id: string; user_id: string; kind: string; block_id: string | null }>(
    db,
    `SELECT m.id, m.report_id, r.user_id, r.kind, r.block_id FROM report_messages m JOIN reports r ON r.id = m.report_id
     WHERE m.side = 'staff' AND m.kind = 'reply' AND m.created_at > ? AND r.user_id IS NOT NULL AND (m.author_id IS NULL OR m.author_id <> r.user_id)
     ORDER BY m.created_at`,
    from,
  );
  const byUser = new Map<string, typeof rows>();
  for (const row of rows) byUser.set(row.user_id, [...(byUser.get(row.user_id) ?? []), row]);
  let queued = 0;
  for (const [userId, list] of byUser) {
    const fresh = list.filter((r) => !keyTaken(db, `antwort:${r.id}`));
    if (!fresh.length) continue;
    const to = person(db, userId);
    if (!to) continue;
    const reportIds = new Set(fresh.map((r) => r.report_id));
    const first = fresh[0]!;
    const about = first.kind === "feedback" ? "zur App" : first.kind === "suggestion" ? "zu deinem Vorschlag" : blockTitle(ctx, first.block_id) ? `zu „${blockTitle(ctx, first.block_id)}“` : "";
    const text = reportIds.size === 1
      ? `Du hast eine Antwort auf deine Rückmeldung${about ? " " + about : ""}.`
      : `Du hast Antworten auf ${reportIds.size} deiner Rückmeldungen.`;
    if (send(ctx, to, "antworten", fresh.length === 1 ? "Neue Antwort auf deine Rückmeldung" : "Neue Antworten auf deine Rückmeldungen", {
      icon: "message-circle", headline: fresh.length === 1 ? "Neue Antwort" : "Neue Antworten",
      paragraphs: [text, "Lesen kannst du sie in der App unter „Meine Nachrichten“."],
      action: { label: "Antwort lesen", url: link(ctx, "#/rueckmeldungen") },
    }, fresh.map((r) => `antwort:${r.id}`), now) === "eingereiht") queued += 1;
  }
  return queued;
}

// ---------------------------------------------------------------------------
// 5. Neue Rückmeldungen als Mitteilung: sofort statt als Übersicht (nur Admins mit eingeschalteter Mitteilung)

/** Merker je Admin in mail_digest unter einer eigenen Art (nicht MailKind), damit die Mail-Übersicht unabhängig bleibt */
const LIVE_REPORTS = "meldungen-sofort" as MailKind;

/**
 * Alle paar Minuten: Was seit der letzten Mitteilung neu eingegangen ist, kommt als eine Mitteilung („2 neue Rückmeldungen“).
 * In der Ruhezeit (21 bis 7 Uhr) wird gesammelt; um 7 Uhr kommt eine Mitteilung für alles. Eigene Meldungen zählen nicht.
 */
export function liveReportPushes(ctx: MailContext, now = new Date()): number {
  const { db } = ctx;
  if (quietHour(now)) return 0;
  const until = now.toISOString();
  let queued = 0;
  for (const admin of pushRecipients(db, "meldungen", "teacher")) {
    const last = lastDigest(db, admin.id, LIVE_REPORTS);
    setLastDigest(db, admin.id, LIVE_REPORTS, until);
    if (!last) continue;   // gerade eingeschaltet: ab jetzt
    const reports = all<{ kind: string }>(
      db, "SELECT kind FROM reports WHERE created_at > ? AND created_at <= ? AND (user_id IS NULL OR user_id <> ?) AND status = 'neu'", last, until, admin.id,
    );
    if (!reports.length) continue;
    const count = (kind: string) => reports.filter((r) => r.kind === kind).length;
    const parts = [
      count("report") ? plural(count("report"), "zu einer Aufgabe", "zu Aufgaben") : "",
      count("feedback") ? plural(count("feedback"), "zur App", "zur App") : "",
      count("suggestion") ? plural(count("suggestion"), "Vorschlag", "Vorschläge") : "",
    ].filter(Boolean);
    if (enqueuePush(db, {
      userId: admin.id, kind: "meldungen",
      message: { title: plural(reports.length, "neue Rückmeldung", "neue Rückmeldungen"), body: parts.join(", "), url: link(ctx, "#/lehrkraft/verwaltung/meldungen"), tag: "meldungen" },
    }, now) === "eingereiht") queued += 1;
  }
  return queued;
}

// ---------------------------------------------------------------------------
// 6. Erinnerung zum Üben (nur Kinder, selbst eingeschaltet; Rückmeldung eines Kindes vom 04.12.2026)

const minuteFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Berlin" });
/** Minuten nach Mitternacht in Berlin */
const berlinMinutes = (d: Date) => { const parts = minuteFormat.formatToParts(d); const v = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0); return v("hour") * 60 + v("minute"); };

/**
 * Jede Minute: Kinder, deren Uhrzeit erreicht ist und die an dem Tag noch nicht geübt haben; höchstens eine je Tag, nicht nach 21 Uhr.
 * Rhythmus „Bis zum Wochenziel“ (Vorgabe): nur solange das Ziel der Woche offen ist, dann auch am Wochenende; in Ferienwochen
 * (Ziel 0) nicht; ohne gewähltes Ziel wie „Schultage“. Der Text nennt den Stand beim Wochenziel.
 */
export function practiceReminders(ctx: MailContext, now = new Date()): number {
  const { db } = ctx;
  const day = berlinDay(now);
  const minutes = berlinMinutes(now);
  if (minutes >= LATEST_HOUR * 60) return 0;
  const ids = new Set([...recipientsWith(db, "student", "uebung").map((r) => r.id), ...pushRecipients(db, "uebung", "student").map((u) => u.id)]);
  let queued = 0;
  for (const id of ids) {
    if (minutes < (mailClock(db, id, "uebung") ?? 17 * 60)) continue;
    const key = `uebung:${id}:${day}`;
    if (keyTaken(db, key) || keyTaken(db, `push:${key}`)) continue;
    const rhythm = mailRhythm(db, id, "uebung") ?? "wochenziel";
    const goal = safe(() => weekGoal(db, id, now));
    const open = goal && goal.goal > 0 && goal.target > 0 && !goal.reached;
    if (rhythm === "wochenziel" ? (goal && goal.goal > 0 ? !open : !isSchoolDay(day)) : !rhythmDay(rhythm, day)) continue;
    if (practiceDays(db, id, day).has(day)) continue;
    const to = person(db, id);
    if (!to) continue;
    const left = open ? goal.target - goal.done : 0;
    const text = open
      ? `Noch ${plural(left, "Tag", "Tage")} bis zu deinem Wochenziel (${goal.done} von ${goal.target} geschafft). Ein paar Aufgaben reichen schon.`
      : goal?.reached
        ? "Dein Wochenziel hast du schon geschafft. Lust auf eine Extrarunde?"
        : "Hast du heute schon geübt? Ein paar Aufgaben reichen schon.";
    if (send(ctx, to, "uebung", "Zeit zum Üben", {
      icon: "alarm-clock", headline: "Zeit zum Üben",
      paragraphs: [text],
      action: { label: "Jetzt üben", url: link(ctx, "#/") },
    }, [key], now) === "eingereiht") queued += 1;
  }
  return queued;
}

/** Laufende Ereignisse (alle paar Minuten): Duelle, Antworten, Rückmeldungen als Mitteilung */
export function scanEvents(ctx: MailContext, now = new Date()): number {
  const from = later(mailWatermark(ctx.db, now), new Date(now.getTime() - RECENT_DAYS * DAY).toISOString());
  let queued = 0;
  // Duelle enden sonst erst beim nächsten Abruf; so kommt die Ergebnis-Mail auch, wenn niemand hinschaut
  if (ctx.catalog) { try { settleDuels(ctx.db, ctx.catalog, now); } catch (error) { console.error("[mail] Duelle beenden fehlgeschlagen:", (error as Error).message); } }
  try { queued += duelMails(ctx, now, from); } catch (error) { console.error("[mail] Duell-Mails fehlgeschlagen:", error); }
  try { queued += replyMails(ctx, now, from); } catch (error) { console.error("[mail] Antwort-Mails fehlgeschlagen:", error); }
  try { queued += liveReportPushes(ctx, now); } catch (error) { console.error("[push] Rückmeldungen als Mitteilung fehlgeschlagen:", error); }
  return queued;
}

/** Tagesjobs: einmal je Stunde (Berlin) prüfen, wer jetzt dran ist; jede Person zu ihrer Uhrzeit, höchstens einmal am Tag */
export function dailyJobs(ctx: MailContext, now = new Date()): void {
  const slot = `${berlinDay(now)} ${berlinHour(now)}`;
  if (getMetaValue(ctx.db, "mail_stunde") === slot) return;
  setMetaValue(ctx.db, "mail_stunde", slot);
  try { reportsDigest(ctx, now); } catch (error) { console.error("[mail] Meldungs-Übersicht fehlgeschlagen:", error); }
  try { homeworkReminders(ctx, now); } catch (error) { console.error("[mail] Hausaufgaben-Erinnerung fehlgeschlagen:", error); }
}
