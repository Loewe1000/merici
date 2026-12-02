// CSV-Import von Klassenlisten (z. B. Benutzerexport aus IServ: Verwaltung → Benutzer → Exportieren).
// Spalten werden tolerant erkannt; Trennzeichen ; , oder Tab.

import { hashEmail } from "@app/server/provisioning.ts";
import { all, get, run, newId, nowIso, transaction, type Db } from "@app/server/db.ts";

export interface RosterEntry {
  name: string;
  account: string | null;
  email: string | null;
  /** Klasse aus der Spalte „Klasse“ (nur beim Schul-Import der Admins genutzt; null ohne Spalte oder leer) */
  className?: string | null;
}

export const MAX_ROSTER_ROWS = 500;

function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]/g, "");
}

const HEADERS = {
  first: ["vorname", "vornamen", "rufname", "firstname", "givenname", "first"],
  last: ["nachname", "familienname", "lastname", "surname", "familyname", "last"],
  full: ["name", "vollername", "anzeigename", "displayname", "schueler", "schuelerin", "schuelerinnen", "person", "fullname"],
  account: ["account", "accountname", "benutzername", "benutzer", "username", "login", "loginname", "kennung", "iservaccount", "nutzername", "user"],
  email: ["email", "emailadresse", "mail", "mailadresse", "iservemail"],
  className: ["klasse", "klassen", "klassenname", "lerngruppe", "class", "classname", "gruppe", "kurs"],
} as const;

type Field = keyof typeof HEADERS;

function detectDelimiter(firstLine: string): string {
  const counts = [";", ",", "\t"].map((d) => [d, firstLine.split(d).length - 1] as const);
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ";";
}

/** Minimaler CSV-Parser mit Anführungszeichen ("…", "" als Escape). */
export function parseCsv(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const firstLine = input.split("\n").find((line) => line.trim()) ?? "";
  const delimiter = detectDelimiter(firstLine);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"') {
        if (input[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell.trim() === "") {
      quoted = true;
      cell = "";
    } else if (ch === delimiter) {
      row.push(cell.trim()); cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim()); cell = "";
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell.trim());
  if (row.some((c) => c !== "")) rows.push(row);
  return rows;
}

const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const looksLikeAccount = (value: string) => /^[a-z0-9][a-z0-9._-]*\.[a-z0-9._-]+$/.test(value);

export function parseRoster(text: string): RosterEntry[] {
  const rows = parseCsv(text);
  if (rows.length === 0) return [];

  const header = rows[0].map(normalizeHeader);
  const columns: Partial<Record<Field, number>> = {};
  for (const field of Object.keys(HEADERS) as Field[]) {
    const index = header.findIndex((h) => (HEADERS[field] as readonly string[]).includes(h));
    if (index >= 0) columns[field] = index;
  }
  const hasHeader = Object.keys(columns).length > 0;
  // „Name“ neben „Vorname“ ist in der Regel der Nachname (so auch im IServ-Export).
  if (columns.full !== undefined && columns.first !== undefined && columns.last === undefined) {
    columns.last = columns.full;
    delete columns.full;
  }

  const entries: RosterEntry[] = [];
  for (const cells of hasHeader ? rows.slice(1) : rows) {
    let name: string;
    let account: string | null;
    let email: string | null;
    let entryClass: string | null = null;
    if (hasHeader) {
      const at = (field: Field) => (columns[field] !== undefined ? cells[columns[field]!]?.trim() ?? "" : "");
      name = at("full") || [at("first"), at("last")].filter(Boolean).join(" ");
      account = at("account").toLowerCase() || null;
      email = at("email").toLowerCase() || null;
      entryClass = at("className").replace(/\s+/g, " ").slice(0, 60) || null;
      if (account && looksLikeEmail(account) && !email) { email = account; account = null; }
    } else {
      // Ohne Kopfzeile: E-Mail und Accountnamen erkennen, der Rest ergibt den Namen.
      email = cells.find(looksLikeEmail)?.toLowerCase() ?? null;
      account = cells.find((c) => c !== email && looksLikeAccount(c.toLowerCase()) && !c.includes(" "))?.toLowerCase() ?? null;
      name = cells.filter((c) => c && c.toLowerCase() !== email && c.toLowerCase() !== account).join(" ");
    }
    if (email && !looksLikeEmail(email)) email = null;
    name = name.replace(/\s+/g, " ").trim().slice(0, 80);
    if (!name && account) name = account;
    if (!name) continue;
    entries.push({ name, account, email, ...(columns.className !== undefined ? { className: entryClass } : {}) });
  }
  return entries;
}

/** Fügt die Einträge der Klasse hinzu. Gibt die Zahl neu hinzugefügter Mitgliedschaften zurück. */
export function importRoster(db: Db, classId: string, entries: RosterEntry[], secret: string): number {
  return transaction(db, () => addRosterEntries(db, classId, entries, secret).added);
}

export interface RosterAddResult {
  /** neu hinzugefügte Mitgliedschaften */
  added: number;
  /** neu angelegte Kinderkonten */
  createdUsers: number;
  /** schon in der Klasse */
  alreadyMembers: number;
  /** Lehrkräfte (werden per CSV nie in Klassen aufgenommen) */
  skippedTeachers: string[];
}

/** Wie importRoster, aber ohne eigene Transaktion (der Aufrufer hält sie) und mit Zählern für die Vorschau */
export function addRosterEntries(db: Db, classId: string, entries: RosterEntry[], secret: string): RosterAddResult {
  {
    const now = nowIso();
    let added = 0;
    let createdUsers = 0;
    let alreadyMembers = 0;
    const skippedTeachers: string[] = [];
    const classMembers = all<{ id: string; name: string }>(
      db,
      "SELECT u.id, u.name FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.class_id = ?",
      classId,
    );
    for (const entry of entries) {
      const emailHash = entry.email ? hashEmail(entry.email, secret) : null;
      let user: { id: string; role?: string } | undefined =
        (entry.account ? get<{ id: string; role: string }>(db, "SELECT id, role FROM users WHERE account = ? AND origin <> 'demo' ORDER BY has_logged_in DESC LIMIT 1", entry.account) : undefined) ??
        (emailHash ? get<{ id: string; role: string }>(db, "SELECT id, role FROM users WHERE email_hash = ? LIMIT 1", emailHash) : undefined);
      // Lehrkräfte werden per CSV nicht in Klassen aufgenommen (sonst könnte man Kolleg:innen Zugriff geben).
      if (user?.role === "teacher") { skippedTeachers.push(entry.name); continue; }
      // Ohne Account/E-Mail: gleichnamige Person in dieser Klasse nicht doppelt anlegen.
      if (!user && !entry.account && !emailHash) {
        user = classMembers.find((m) => m.name.toLowerCase() === entry.name.toLowerCase());
      }
      if (!user) {
        user = { id: newId() };
        run(
          db,
          `INSERT INTO users (id, account, email_hash, name, role, origin, has_logged_in, created_at)
           VALUES (?, ?, ?, ?, 'student', 'csv', 0, ?)`,
          user.id, entry.account, entry.account ? null : emailHash, entry.name, now,
        );
        classMembers.push({ id: user.id, name: entry.name });
        createdUsers++;
      }
      const result = run(
        db,
        "INSERT OR IGNORE INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, 'student', 'csv', ?)",
        classId, user.id, now,
      );
      if (Number(result.changes) > 0) added++;
      else alreadyMembers++;
    }
    return { added, createdUsers, alreadyMembers, skippedTeachers };
  }
}
