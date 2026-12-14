// Just-in-time-Provisioning beim IServ-Login: Claims → Benutzer, Rolle, Klassen, Mitgliedschaften.
//
// Belegtes Format (IServ, Scope iserv:groups): Claim "groups" als Objekt, Schlüssel = numerische Gruppen-ID,
//   { "10006": { "id": 10006, "uuid": "…", "act": "schueler", "name": "Schüler" }, … }
// Manche Clients berichten den Claim unter "iserv:groups". Das Format der Rollen (Scope iserv:roles) ist
// nicht öffentlich dokumentiert – deshalb werden hier Strings, Objekt-Arrays und Objekt-Maps akzeptiert.
// Gemeinsam für alle Apps. Einziger Unterschied: das Kursniveau (eA/gA) gibt es nur, wo das Profil `kursniveau` setzt (Mathe, Physik).

import { parseGrade, parseLevel } from "../src/shared/kurs-namen.ts";
import crypto from "node:crypto";
import { normalizeName } from "@app/server/config.ts";
import type { Niveau } from "../src/content/niveau.ts";
import { hasNiveau } from "../src/shared/grades.ts";
import { get, all, run, newId, nowIso, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { beforeLeavingClass } from "./challenge/leave.ts";
import { classKey } from "../src/shared/roster-types.ts";
import { serverProfil } from "./profil.ts";

export interface IServGroup {
  /** stabiler Schlüssel: UUID, sonst Accountname, sonst Name */
  key: string;
  act: string | null;
  name: string;
}

export interface ProvisioningOptions {
  teacherRoles: readonly string[]; // bereits normalisiert (normalizeName)
  teacherGroups: readonly string[]; // bereits normalisiert
  classPattern: RegExp | null;
  classAllowlist: readonly string[]; // bereits normalisiert
  /** Geheimnis für den E-Mail-HMAC (Verknüpfung mit CSV-Importen) */
  secret: string;
}

export interface ParsedClaims {
  sub: string;
  uuid: string | null;
  account: string | null;
  name: string;
  email: string | null;
  /** null = Claim fehlt (Scope nicht freigegeben) → vorhandene Mitgliedschaften nicht anfassen */
  groups: IServGroup[] | null;
  /** null = Claim fehlt */
  roles: string[] | null;
}

type Claims = Record<string, unknown>;

function asString(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number") return String(value);
  return null;
}

function values(claim: unknown): unknown[] {
  if (Array.isArray(claim)) return claim;
  if (claim && typeof claim === "object") return Object.values(claim);
  if (typeof claim === "string") return claim.split(/[,\s]+/).filter(Boolean);
  return [];
}

export function parseGroups(claim: unknown): IServGroup[] | null {
  if (claim === undefined || claim === null) return null;
  const groups: IServGroup[] = [];
  for (const item of values(claim)) {
    if (typeof item === "string") {
      groups.push({ key: "act:" + item.toLowerCase(), act: item, name: item });
    } else if (item && typeof item === "object") {
      const g = item as Record<string, unknown>;
      const act = asString(g.act) ?? asString(g.account);
      const name = asString(g.name) ?? asString(g.displayName) ?? act;
      const uuid = asString(g.uuid);
      const id = asString(g.id);
      if (!name) continue;
      const key = uuid ? "uuid:" + uuid : act ? "act:" + act.toLowerCase() : id ? "id:" + id : "name:" + name.toLowerCase();
      groups.push({ key, act, name });
    }
  }
  return groups;
}

export function parseRoles(claim: unknown): string[] | null {
  if (claim === undefined || claim === null) return null;
  const out: string[] = [];
  for (const item of values(claim)) {
    if (typeof item === "string") out.push(item);
    else if (item && typeof item === "object") {
      const r = item as Record<string, unknown>;
      for (const key of ["id", "role", "name", "displayName", "act"]) {
        const value = asString(r[key]);
        if (value) out.push(value);
      }
    }
  }
  return [...new Set(out)];
}

export function parseClaims(claims: Claims): ParsedClaims {
  const sub = asString(claims.sub);
  if (!sub) throw new Error("Claim 'sub' fehlt");
  const given = asString(claims.given_name);
  const family = asString(claims.family_name);
  const account = asString(claims.preferred_username)?.toLowerCase() ?? null;
  const name = asString(claims.name) ?? ([given, family].filter(Boolean).join(" ") || null) ?? account ?? "Unbekannt";
  return {
    sub,
    uuid: asString(claims["iserv:uuid"]) ?? asString(claims.uuid),
    account,
    name,
    email: asString(claims.email)?.toLowerCase() ?? null,
    groups: parseGroups(claims.groups ?? claims["iserv:groups"]),
    roles: parseRoles(claims.roles ?? claims["iserv:roles"]),
  };
}

export function isTeacher(parsed: Pick<ParsedClaims, "roles" | "groups">, options: ProvisioningOptions): boolean {
  const roles = (parsed.roles ?? []).map(normalizeName);
  if (roles.some((role) => options.teacherRoles.includes(role))) return true;
  for (const group of parsed.groups ?? []) {
    if (options.teacherGroups.includes(normalizeName(group.name))) return true;
    if (group.act && options.teacherGroups.includes(normalizeName(group.act))) return true;
  }
  return false;
}

export interface ClassCandidate {
  key: string;
  name: string;
  grade: number | null;
  /** Kursniveau aus dem Gruppennamen/-account (nur Jahrgang 12/13), sonst null */
  level: Niveau | null;
}

/** Welche Gruppen gelten als Klasse/Kurs? (Muster ODER Allowlist, geprüft an Name und Accountname) */
export function selectClassGroups(groups: IServGroup[], options: Pick<ProvisioningOptions, "classPattern" | "classAllowlist">): ClassCandidate[] {
  const out: ClassCandidate[] = [];
  for (const group of groups) {
    const texts = [group.name, group.act].filter((t): t is string => Boolean(t));
    const allowed = texts.some((t) => options.classAllowlist.includes(normalizeName(t)));
    const matchText = options.classPattern ? texts.find((t) => options.classPattern!.test(t)) : undefined;
    if (!allowed && !matchText) continue;
    const grade = parseGrade(matchText ?? group.name, options.classPattern);
    const level = serverProfil.kursniveau && hasNiveau(grade) ? texts.map(parseLevel).find((l): l is Niveau => l !== null) ?? null : null;
    out.push({ key: group.key, name: group.name, grade, level });
  }
  return out;
}

export function hashEmail(email: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(email.trim().toLowerCase()).digest("hex");
}

export interface ProvisionResult {
  user: UserRow;
  classIds: string[];
  linkedImport: boolean;
  warnings: string[];
}

/** Legt die Person an bzw. aktualisiert sie und gleicht Klassen/Mitgliedschaften ab. */
export function provisionUser(db: Db, claims: Claims, options: ProvisioningOptions): ProvisionResult {
  const parsed = parseClaims(claims);
  const warnings: string[] = [];
  if (parsed.groups === null) warnings.push("Gruppen-Claim fehlt (Scope iserv:groups nicht freigegeben?). Klassen werden nicht abgeglichen.");
  if (parsed.roles === null && parsed.groups === null) warnings.push("Weder Rollen- noch Gruppen-Claim vorhanden. Person wird als Schüler:in behandelt.");
  const role = isTeacher(parsed, options) ? "teacher" : "student";
  const now = nowIso();

  return transaction(db, () => {
    let linkedImport = false;
    let user =
      get<UserRow>(db, "SELECT * FROM users WHERE sub = ?", parsed.sub) ??
      (parsed.uuid ? get<UserRow>(db, "SELECT * FROM users WHERE iserv_uuid = ?", parsed.uuid) : undefined);

    if (!user && parsed.account) {
      user = get<UserRow>(db, "SELECT * FROM users WHERE sub IS NULL AND origin = 'csv' AND account = ? ORDER BY created_at LIMIT 1", parsed.account);
      if (user) linkedImport = true;
    }
    if (!user && parsed.email) {
      user = get<UserRow>(db, "SELECT * FROM users WHERE sub IS NULL AND origin = 'csv' AND email_hash = ? ORDER BY created_at LIMIT 1", hashEmail(parsed.email, options.secret));
      if (user) linkedImport = true;
    }

    if (user) {
      run(
        db,
        `UPDATE users SET sub = ?, iserv_uuid = COALESCE(?, iserv_uuid), account = COALESCE(?, account), email_hash = NULL,
           name = ?, role = ?, has_logged_in = 1, last_login_at = ? WHERE id = ?`,
        parsed.sub, parsed.uuid, parsed.account, parsed.name, role, now, user.id,
      );
    } else {
      const id = newId();
      run(
        db,
        `INSERT INTO users (id, sub, iserv_uuid, account, name, role, origin, has_logged_in, created_at, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, 'iserv', 1, ?, ?)`,
        id, parsed.sub, parsed.uuid, parsed.account, parsed.name, role, now, now,
      );
      user = { id } as UserRow;
    }
    const userId = user.id;

    if (parsed.groups !== null) {
      const candidates = selectClassGroups(parsed.groups, options);
      const keep = new Set<string>();
      // Tabelle erst ab Schema 41 (ältere Stände in Migrations-Tests)
      const removals = !!get<{ x: number }>(db, "SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = 'class_removals'");
      // Spalte owner_id erst ab Schema 7 (ältere Stände in Migrations-Tests)
      const hasOwner = !!get<{ x: number }>(db, "SELECT 1 AS x FROM pragma_table_info('classes') WHERE name = 'owner_id'");
      for (const candidate of candidates) {
        let cls = get<{ id: string }>(db, "SELECT id FROM classes WHERE iserv_key = ?", candidate.key);
        // per Schul-Import (CSV) angelegte, gleichnamige Klasse übernehmen statt eine zweite anzulegen (kern/server/roster-admin.ts)
        if (!cls && hasOwner) {
          const key = classKey(candidate.name);
          const adopted = all<{ id: string; name: string }>(db, "SELECT id, name FROM classes WHERE source = 'manual' AND iserv_key IS NULL AND owner_id IS NULL ORDER BY created_at").find((row) => classKey(row.name) === key);
          if (adopted) {
            run(db, "UPDATE classes SET iserv_key = ?, source = 'iserv' WHERE id = ?", candidate.key, adopted.id);
            cls = { id: adopted.id };
          }
        }
        if (cls) {
          run(db, "UPDATE classes SET name = ?, grade = COALESCE(?, grade) WHERE id = ?", candidate.name, candidate.grade, cls.id);
        } else {
          cls = { id: newId() };
          run(db, "INSERT INTO classes (id, name, grade, source, iserv_key, created_at) VALUES (?, ?, ?, 'iserv', ?, ?)", cls.id, candidate.name, candidate.grade, candidate.key, now);
        }
        // Kursniveau (Schema 27) nur schreiben, wenn erkannt (bleibt sonst unberührt; level_override nie)
        if (candidate.level) run(db, "UPDATE classes SET level = ? WHERE id = ?", candidate.level, cls.id);
        keep.add(cls.id);
        // von der Lehrkraft aus der Klasse genommen: nicht wieder aufnehmen (class_removals, Schema 41)
        if (removals && get<{ x: number }>(db, "SELECT 1 AS x FROM class_removals WHERE class_id = ? AND user_id = ?", cls.id, userId)) continue;
        const existing = get<{ source: string; role: string }>(db, "SELECT source, role FROM memberships WHERE class_id = ? AND user_id = ?", cls.id, userId);
        if (!existing) {
          run(db, "INSERT INTO memberships (class_id, user_id, role, source, created_at) VALUES (?, ?, ?, 'iserv', ?)", cls.id, userId, role, now);
        } else if (existing.role !== role) {
          run(db, "UPDATE memberships SET role = ? WHERE class_id = ? AND user_id = ?", role, cls.id, userId);
        }
      }
      // IServ-Mitgliedschaften, deren Gruppe nicht mehr im Token steht, entfernen (manuelle/CSV bleiben).
      for (const m of all<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ? AND source = 'iserv'", userId)) {
        if (!keep.has(m.class_id)) {
          beforeLeavingClass(db, m.class_id, userId);   // Challenges: abgeschlossene Tage festschreiben, Kind fällt heraus
          run(db, "DELETE FROM memberships WHERE class_id = ? AND user_id = ?", m.class_id, userId);
        }
      }
      if (candidates.length === 0 && parsed.groups.length > 0) {
        warnings.push(`Keine der ${parsed.groups.length} Gruppen passt zu CLASS_GROUP_PATTERN/CLASS_GROUP_ALLOWLIST.`);
      }
    }

    // Rolle in bestehenden Mitgliedschaften nachziehen (z. B. CSV-Import als Schüler:in, tatsächlich Lehrkraft).
    run(db, "UPDATE memberships SET role = ? WHERE user_id = ? AND role <> ?", role, userId, role);

    const finalUser = get<UserRow>(db, "SELECT * FROM users WHERE id = ?", userId)!;
    const classIds = all<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ?", userId).map((r) => r.class_id);
    return { user: finalUser, classIds, linkedImport, warnings };
  });
}
