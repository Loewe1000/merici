// Einstellungen je Person und Art, Adressen aus dem IServ-Login.
//
// Vorgaben: Lehrkräfte bekommen nur Mails zu Klasse gegen Klasse (abschaltbar). Im gemeinsamen Container mit Konto-Schicht und KONTO_VERWALTUNG legt
// die Verwaltung die Vorgabe je Art fest (Schuleinstellung „email-standard“, Paket 17.3; standardFor). Die Übersicht über neue Rückmeldungen
// (Meldungen zu Aufgaben, Feedback, Vorschläge) bekommen nur Admins (isAdmin der App), die sie auch bearbeiten. Schüler:innen
// bekommen nichts, bis sie selbst etwas einschalten. Die Adresse eines Kindes wird nur gespeichert, solange es mindestens eine Art eingeschaltet hat; schaltet
// es alles aus, wird sie gelöscht. Beim Einschalten ohne gespeicherte Adresse kommt sie mit der nächsten Anmeldung.

import { all, get, nowIso, run, type Db, type UserRow } from "@app/server/db.ts";
import { isAdmin } from "../sessions.ts";
import { SSO_ADMIN_SQL } from "../sso-admins.ts";
import type { MailKind, MailRhythm, MailSettings } from "../../src/shared/mail-types.ts";
import { artStandard, istKinderMailArt } from "../konto/schul-einstellung.ts";
import type { StandardArt } from "../../src/shared/verwaltung-types.ts";

export type { MailKind, MailRhythm, MailSettings };

export const MAIL_KINDS: readonly MailKind[] = ["meldungen", "duelle", "duellverlauf", "antworten", "hausaufgaben", "uebung"];
export const isMailKind = (value: unknown): value is MailKind => MAIL_KINDS.includes(value as MailKind);

type Role = "teacher" | "student";
/** Admins (gemeinsames isAdmin der App: ADMIN_ACCOUNTS, lokales Admin-Konto, Admin-Gruppe eines Anbieters); Arten mit Vorgabe für „admin“ gibt es nur für sie */
type Audience = Role | "admin";

/** Person, wie die Einstellungen sie brauchen: account, admin_role, sso_admin nur für die Admin-Erkennung (MAIL_USER_SQL) */
export interface MailUser { id: string; role: Role; account?: string | null; admin_role?: number; sso_admin?: number }
type AdminProbe = Pick<MailUser, "role" | "account" | "admin_role" | "sso_admin">;

/** Spalten für MailUser aus users (als „u“), mit den Admin-Merkmalen wie beim Laden der Sitzung */
export const MAIL_USER_SQL = `u.id, u.role, u.account, EXISTS (SELECT 1 FROM user_roles ar WHERE ar.user_id = u.id AND ar.role = 'admin') AS admin_role, ${SSO_ADMIN_SQL} AS sso_admin`;

let adminAccounts: readonly string[] = [];
/** Admin-Konten setzen (startMail und mailApiRoutes, aus config.adminAccounts) */
export function setMailAdmins(accounts: readonly string[]): void {
  adminAccounts = accounts.map((account) => account.toLowerCase());
}
/** Admin laut gemeinsamem isAdmin (apps/<app>/server/sessions.ts); die Demo-Lehrkraft bekommt keine Mails */
export const isMailAdmin = (user: AdminProbe): boolean =>
  isAdmin({ id: "", origin: "iserv", ...user } as unknown as UserRow, { adminAccounts, demoMode: false });

export interface MailKindInfo {
  label: string;
  /** Erklärung je Rolle (Einstellungen in der App) */
  text: Partial<Record<Audience, string>>;
  /** Vorgabe je Rolle; fehlt die Rolle, gibt es die Art für sie nicht. „admin“: nur für Admins (dann gilt nicht teacher) */
  defaults: Partial<Record<Audience, boolean>>;
  /** nur tägliche Arten: wählbare Uhrzeiten (volle Stunde, Berlin) und die Vorgabe */
  hours?: readonly { hour: number; label: string }[];
  defaultHour?: number;
  /** nur Übersichten: wählbarer Rhythmus und die Vorgabe */
  rhythms?: readonly { value: MailRhythm; label: string }[];
  defaultRhythm?: MailRhythm;
  /** frei wählbare Uhrzeit in Minuten nach Mitternacht (Berlin): erlaubter Bereich und Vorgabe */
  clock?: { min: number; max: number; default: number };
  /** Mitteilungen kommen anders als die Mail (z. B. sofort statt als Übersicht): Hinweis in den Einstellungen */
  pushText?: string;
}

export const MAIL_KIND_INFO: Record<MailKind, MailKindInfo> = {
  meldungen: {
    label: "Neue Rückmeldungen",
    text: { admin: "Eine Übersicht über neue Meldungen zu Aufgaben, Feedback zur App und Vorschläge. Nur wenn es Neues gibt." },
    defaults: { admin: true },
    hours: [{ hour: 7, label: "7 Uhr" }, { hour: 12, label: "12 Uhr" }, { hour: 16, label: "16 Uhr" }, { hour: 18, label: "18 Uhr" }],
    defaultHour: 16,
    rhythms: [{ value: "taeglich", label: "Jeden Tag" }, { value: "schultage", label: "Nur Schultage" }, { value: "freitags", label: "Freitags" }],
    defaultRhythm: "schultage",
    pushText: "Mitteilungen kommen sofort, mehrere zusammengefasst, nicht zwischen 21 und 7 Uhr. Uhrzeit und Rhythmus gelten nur für die E-Mail.",
  },
  duelle: {
    label: "Klasse gegen Klasse: Einladungen",
    text: { teacher: "Einladungen an deine Klassen, Zusagen und Absagen. Erinnerung, wenn eine Einladung zwei Tage offen ist." },
    defaults: { teacher: true },
  },
  duellverlauf: {
    label: "Klasse gegen Klasse: Start und Ergebnis",
    text: { teacher: "Wenn ein Duell deiner Klassen beginnt und wenn es vorbei ist, mit Ergebnis." },
    defaults: { teacher: true },
  },
  antworten: {
    label: "Antworten auf Rückmeldungen",
    text: { student: "Wenn deine Lehrkraft auf deine Rückmeldung oder Frage antwortet." },
    defaults: { student: false },
  },
  hausaufgaben: {
    label: "Erinnerung an Hausaufgaben",
    text: { student: "Am Tag vor der Abgabe, wenn die Hausaufgabe noch nicht erledigt ist. Die Uhrzeit wählst du selbst." },
    defaults: { student: false },
    hours: [{ hour: 13, label: "13 Uhr" }, { hour: 15, label: "15 Uhr" }, { hour: 17, label: "17 Uhr" }, { hour: 19, label: "19 Uhr" }],
    defaultHour: 15,
  },
  // Rückmeldung eines Kindes (04.12.2026): „jeden Tag um eine ausgewählte Zeit fragen, ob man üben möchte“
  uebung: {
    label: "Erinnerung zum Üben",
    text: { student: "Zu deiner Uhrzeit, wenn du an dem Tag noch nicht geübt hast." },
    defaults: { student: false },
    clock: { min: 7 * 60, max: 20 * 60 + 45, default: 17 * 60 },
    // „Bis zum Wochenziel“: nur solange das Ziel der Woche offen ist (auch am Wochenende, nicht in Ferienwochen); ohne Ziel wie „Nur Schultage“
    rhythms: [{ value: "wochenziel", label: "Bis zum Wochenziel" }, { value: "schultage", label: "Schultage" }, { value: "taeglich", label: "Jeden Tag" }],
    defaultRhythm: "wochenziel",
  },
};

/** Vorgabe der Art für die Person laut Code; undefined = die Art gibt es für sie nicht */
export function defaultFor(kind: MailKind, user: AdminProbe): boolean | undefined {
  const defaults = MAIL_KIND_INFO[kind].defaults;
  if (defaults.admin !== undefined) return isMailAdmin(user) ? defaults.admin : undefined;
  return defaults[user.role];
}

/**
 * Vorgabe der Art für Personen ohne eigene Wahl: Schuleinstellung „email-standard“ (Fach vor alle Fächer, Paket 17.3, nur mit Konto-Schicht,
 * Konto-Sitzung und KONTO_VERWALTUNG), sonst die Vorgabe im Code. undefined = die Art gibt es für die Person nicht (daran ändert die Schuleinstellung
 * nichts). Kinder bekommen nie E-Mails ohne eigene Zustimmung: Für sie zählt die Schuleinstellung nur, wenn sie „aus“ sagt (die Prüfung beim Speichern
 * lässt „an“ für Kinder-Arten ohnehin nicht zu, das hier ist die zweite Sicherung).
 */
export function standardFor(db: Db, kind: MailKind, user: AdminProbe, schule: boolean | undefined = artStandard(db, "email-standard", kind)): boolean | undefined {
  const code = defaultFor(kind, user);
  if (code === undefined) return undefined;
  if (user.role === "student" || istKinderMailArt(kind)) return schule === false ? false : code;
  return schule ?? code;
}

const textFor = (kind: MailKind, user: MailUser): string => {
  const text = MAIL_KIND_INFO[kind].text;
  return (isMailAdmin(user) ? text.admin : undefined) ?? text[user.role] ?? "";
};

/** Gewählte Uhrzeit einer täglichen Art (sonst die Vorgabe); undefined bei Arten ohne Uhrzeit */
export function mailHour(db: Db, userId: string, kind: MailKind): number | undefined {
  const info = MAIL_KIND_INFO[kind];
  if (info.defaultHour === undefined) return undefined;
  const row = get<{ hour: number }>(db, "SELECT hour FROM mail_times WHERE user_id = ? AND kind = ?", userId, kind);
  return row && info.hours?.some((h) => h.hour === row.hour) ? row.hour : info.defaultHour;
}

export function setMailHour(db: Db, user: MailUser, kind: MailKind, hour: number): void {
  const info = MAIL_KIND_INFO[kind];
  if (defaultFor(kind, user) === undefined || !info.hours?.some((h) => h.hour === hour)) throw new Error("Diese Uhrzeit gibt es hier nicht.");
  run(
    db,
    "INSERT INTO mail_times (user_id, kind, hour, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, kind) DO UPDATE SET hour = excluded.hour, updated_at = excluded.updated_at",
    user.id, kind, hour, nowIso(),
  );
}

export const clockText = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
/** „17:30“ → 1050; null bei falschem Format */
export function parseClock(value: unknown): number | null {
  const m = typeof value === "string" ? /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value) : null;
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Frei gewählte Uhrzeit (Minuten nach Mitternacht, Berlin), sonst die Vorgabe; undefined bei Arten ohne freie Uhrzeit */
export function mailClock(db: Db, userId: string, kind: MailKind): number | undefined {
  const clock = MAIL_KIND_INFO[kind].clock;
  if (!clock) return undefined;
  const row = get<{ minutes: number }>(db, "SELECT minutes FROM mail_clock WHERE user_id = ? AND kind = ?", userId, kind);
  return row && row.minutes >= clock.min && row.minutes <= clock.max ? row.minutes : clock.default;
}

export function setMailClock(db: Db, user: MailUser, kind: MailKind, minutes: number): void {
  const clock = MAIL_KIND_INFO[kind].clock;
  if (defaultFor(kind, user) === undefined || !clock) throw new Error("Hier gibt es keine freie Uhrzeit.");
  if (minutes < clock.min || minutes > clock.max) throw new Error(`Wähle eine Uhrzeit zwischen ${clockText(clock.min)} und ${clockText(clock.max)} Uhr.`);
  run(
    db,
    "INSERT INTO mail_clock (user_id, kind, minutes, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, kind) DO UPDATE SET minutes = excluded.minutes, updated_at = excluded.updated_at",
    user.id, kind, minutes, nowIso(),
  );
}

/** Gewählter Rhythmus einer Übersicht (sonst die Vorgabe); undefined bei Arten ohne Rhythmus */
export function mailRhythm(db: Db, userId: string, kind: MailKind): MailRhythm | undefined {
  const info = MAIL_KIND_INFO[kind];
  if (!info.defaultRhythm) return undefined;
  const row = get<{ rhythm: string }>(db, "SELECT rhythm FROM mail_rhythm WHERE user_id = ? AND kind = ?", userId, kind);
  return info.rhythms?.find((r) => r.value === row?.rhythm)?.value ?? info.defaultRhythm;
}

export function setMailRhythm(db: Db, user: MailUser, kind: MailKind, rhythm: string): void {
  const info = MAIL_KIND_INFO[kind];
  if (defaultFor(kind, user) === undefined || !info.rhythms?.some((r) => r.value === rhythm)) throw new Error("Diesen Rhythmus gibt es hier nicht.");
  run(
    db,
    "INSERT INTO mail_rhythm (user_id, kind, rhythm, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, kind) DO UPDATE SET rhythm = excluded.rhythm, updated_at = excluded.updated_at",
    user.id, kind, rhythm, nowIso(),
  );
}

export const kindsFor = (user: AdminProbe): MailKind[] => MAIL_KINDS.filter((kind) => defaultFor(kind, user) !== undefined);

/** Ist die Art für die Person eingeschaltet? (Arten, die es für die Rolle nicht gibt: nein) */
export function mailEnabled(db: Db, user: MailUser, kind: MailKind): boolean {
  const fallback = standardFor(db, kind, user);
  if (fallback === undefined) return false;
  const row = get<{ enabled: number }>(db, "SELECT enabled FROM mail_prefs WHERE user_id = ? AND kind = ?", user.id, kind);
  return row ? row.enabled === 1 : fallback;
}

export function anyEnabled(db: Db, user: MailUser): boolean {
  return kindsFor(user).some((kind) => mailEnabled(db, user, kind));
}

export function addressOf(db: Db, userId: string): string | null {
  return get<{ email: string }>(db, "SELECT email FROM mail_addresses WHERE user_id = ?", userId)?.email ?? null;
}

const EMAIL = /^[^\s@<>()",;]+@[^\s@<>()",;]+\.[^\s@<>()",;]+$/;
export const validAddress = (value: unknown): value is string => typeof value === "string" && value.length <= 254 && EMAIL.test(value);

/**
 * Beim Login (IServ-Claim „email“): Adresse merken bzw. löschen. Lehrkräfte immer, Kinder nur mit eingeschalteter Benachrichtigung.
 * Ohne Claim bleibt eine vorhandene Adresse stehen (der Scope kann kurz fehlen), außer das Kind hat alles aus.
 */
export function rememberAddress(db: Db, user: MailUser, email: unknown): void {
  const keep = user.role === "teacher" || anyEnabled(db, user);
  if (!keep) { run(db, "DELETE FROM mail_addresses WHERE user_id = ?", user.id); return; }
  if (!validAddress(email)) return;
  const addr = email.trim().toLowerCase();
  run(
    db,
    "INSERT INTO mail_addresses (user_id, email, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET email = excluded.email, updated_at = excluded.updated_at",
    user.id, addr, nowIso(),
  );
}

export function setMailPref(db: Db, user: MailUser, kind: MailKind, enabled: boolean): void {
  if (defaultFor(kind, user) === undefined) throw new Error("Diese Benachrichtigung gibt es für dich nicht.");
  run(
    db,
    "INSERT INTO mail_prefs (user_id, kind, enabled, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, kind) DO UPDATE SET enabled = excluded.enabled, updated_at = excluded.updated_at",
    user.id, kind, enabled ? 1 : 0, nowIso(),
  );
  // Kind schaltet alles aus: Adresse nicht länger speichern
  if (user.role === "student" && !anyEnabled(db, user)) run(db, "DELETE FROM mail_addresses WHERE user_id = ?", user.id);
}

/** Einstellungen für die App; `push` = Mitteilungen auf diesem Server (Schlüssel, Geräte, Schalter je Art), null = nicht eingerichtet */
export function mailSettings(db: Db, user: MailUser, live: boolean, push: { publicKey: string; devices: number; enabled: (kind: MailKind) => boolean } | null = null): MailSettings {
  return {
    address: addressOf(db, user.id),
    live,
    push: push ? { publicKey: push.publicKey, devices: push.devices } : null,
    kinds: kindsFor(user).map((kind) => {
      const info = MAIL_KIND_INFO[kind];
      return {
        kind, label: info.label, text: textFor(kind, user), enabled: mailEnabled(db, user, kind), push: push ? push.enabled(kind) : false,
        ...(info.pushText ? { pushText: info.pushText } : {}),
        ...(info.hours ? { hour: mailHour(db, user.id, kind), hours: [...info.hours] } : {}),
        ...(info.rhythms ? { rhythm: mailRhythm(db, user.id, kind), rhythms: [...info.rhythms] } : {}),
        ...(info.clock ? { time: clockText(mailClock(db, user.id, kind)!), timeMin: clockText(info.clock.min), timeMax: clockText(info.clock.max) } : {}),
      };
    }),
  };
}

/** Personen mit eingeschalteter Art (und Adresse), für die Tagesjobs; `hour`/`rhythm` = gewählt bzw. Vorgabe */
export function recipientsWith(db: Db, role: Role, kind: MailKind): { id: string; name: string; account: string | null; email: string; hour: number; rhythm: MailRhythm }[] {
  const info = MAIL_KIND_INFO[kind];
  const allowed = new Set(info.hours?.map((h) => h.hour) ?? []);
  const schule = artStandard(db, "email-standard", kind);
  return all<{ id: string; role: Role; name: string; account: string | null; admin_role: number; sso_admin: number; email: string; enabled: number | null; hour: number | null; rhythm: string | null }>(
    db,
    `SELECT ${MAIL_USER_SQL}, u.name, a.email, p.enabled, t.hour, r.rhythm FROM users u JOIN mail_addresses a ON a.user_id = u.id
     LEFT JOIN mail_prefs p ON p.user_id = u.id AND p.kind = ?
     LEFT JOIN mail_times t ON t.user_id = u.id AND t.kind = ?
     LEFT JOIN mail_rhythm r ON r.user_id = u.id AND r.kind = ?
     WHERE u.role = ?`,
    kind, kind, kind, role,
  ).filter((row) => {
    const fallback = standardFor(db, kind, { role, account: row.account, admin_role: row.admin_role, sso_admin: row.sso_admin }, schule);
    return fallback !== undefined && (row.enabled === null ? fallback : row.enabled === 1);
  }).map(({ enabled: _enabled, admin_role: _adminRole, sso_admin: _ssoAdmin, role: _role, ...row }) => ({
    ...row,
    hour: row.hour !== null && allowed.has(row.hour) ? row.hour : info.defaultHour ?? 0,
    rhythm: info.rhythms?.find((x) => x.value === row.rhythm)?.value ?? info.defaultRhythm ?? "taeglich",
  }));
}

/**
 * Arten für die Schuleinstellungen der Verwaltung (Paket 17.3): Name, für wen, Vorgabe der E-Mail im Code (Mitteilungen sind im Code immer aus). Die
 * Tabellen lassen die Kinder-Arten weg (einstellungen-routen.ts artenDerTabelle): E-Mails und Mitteilungen an Kinder schalten nur die Kinder selbst ein.
 */
export function standardArten(): StandardArt[] {
  return MAIL_KINDS.map((kind) => {
    const d = MAIL_KIND_INFO[kind].defaults;
    const fuer: StandardArt["fuer"] = d.admin !== undefined ? "Admins" : d.teacher !== undefined ? "Lehrkräfte" : "Kinder";
    return { art: kind, label: MAIL_KIND_INFO[kind].label, fuer, email: (d.admin ?? d.teacher ?? d.student) === true };
  });
}
