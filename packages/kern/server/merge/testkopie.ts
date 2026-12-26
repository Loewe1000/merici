// Testkopie der Gesamtdatei für das Testsystem (merici-daten testkopie): Aus einer Kopie der Produktionsdaten entfernt dieser
// Baustein alles, womit das Testsystem etwas nach außen schicken oder sich als Produktion ausgeben könnte (Push, Mail, KI,
// Sitzungen, Codes, Fremdanbieter-Geheimnisse, MCP-Schlüssel). Der Rest bleibt, damit die Kinderdaten wirklichkeitsnah sind.
//
// Grundsätze:
// - Positivliste (TABELLEN): Jede Tabelle jeder App ist einer Behandlung zugeordnet. Eine Tabelle ohne Eintrag bricht den Lauf ab
//   (fail-closed), ein Test (testkopie.test.ts) prüft die Liste gegen das echte Schema jeder App.
// - Schreibt nur, wenn im Datenordner die Frist-Datei .testkopie-ablauf mit einem Datum in der Zukunft liegt (ablauf.mjs). Ein
//   Produktionsordner hat sie nie, dort verweigert der Befehl.
// - Ausgaben enthalten nur Tabellen- und Schlüsselnamen und Zahlen, nie Inhalte.

import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ABLAUF_DATEI, pruefeAblauf } from "./ablauf.mjs";
import { FAECHER } from "./faecher.ts";

export type Behandlung = "behalten" | "leeren" | "bereinigen";

/** Alle Tabellen der Fächer (Name ohne Präfix) mit Behandlung und Grund. */
export const TABELLEN: Record<string, { art: Behandlung; grund: string }> = (() => {
  const t: Record<string, { art: Behandlung; grund: string }> = {};
  const setze = (art: Behandlung, grund: string, ...namen: string[]) => { for (const n of namen) t[n] = { art, grund }; };
  // geleert: Versand, Zugänge, Anmeldungen
  setze("leeren", "Push-Warteschlange: Versand an Geräte", "push_queue");
  setze("leeren", "Push-Abos: Adressen fremder Push-Dienste", "push_subscriptions");
  setze("leeren", "Mail-Warteschlange: Adressen und Texte", "mail_queue");
  setze("leeren", "Mail-Adressen der Nutzer", "mail_addresses");
  setze("leeren", "Mail-Schlüssel (Abmelde- und Bestätigungslinks)", "mail_keys");
  setze("leeren", "Zeitpunkt der letzten Sammelmail", "mail_digest");
  setze("leeren", "Sitzungen der Produktion", "sessions");
  setze("leeren", "Anmeldecodes (mit neuem Geheimnis ohnehin unbrauchbar)", "login_codes");
  setze("leeren", "Einladungen (mit neuem Geheimnis ohnehin unbrauchbar)", "invitations");
  setze("leeren", "offene Anmeldevorgänge (OIDC)", "oidc_flows");
  setze("leeren", "Rückgängig-Daten von MCP-Aktionen", "mcp_undo");
  setze("leeren", "Passwort-Hashes lokaler Konten (Testkonten werden neu angelegt)", "local_logins");
  // bereinigt
  setze("bereinigen", "meta: push_enabled aus, push_vapid und generated_secret weg", "meta");
  setze("bereinigen", "app_settings: KI-Konfiguration, Schlüssel, Adressen entfernt", "app_settings");
  setze("bereinigen", "sso_providers: Fremdanbieter-Geheimnis weg, Anbieter aus", "sso_providers");
  setze("bereinigen", "mcp_tokens: alle Schlüssel widerrufen", "mcp_tokens");
  // behalten: nur Daten im System, kein Versand
  setze("behalten", "nur im System sichtbar, kein Versand",
    "ai_usage", "ai_user_limits", "assignment_groups", "assignments", "auth_audit", "block_states", "builtin_text_fixes", "burg_auswahl", "burg_staende",
    "challenge_members", "challenge_teams", "challenges", "class_challenge_prefs", "class_hidden", "class_releases", "class_removals",
    "class_shares", "classes", "course_attempts", "course_drafts", "course_homework", "course_homework_recipients", "course_labs",
    "course_progress", "course_releases", "course_world_rounds", "duel_classes", "duels", "exam_attempts", "exams", "export_log",
    "folders", "homework_recipients", "homework_reminders", "input_errors", "ki_answers", "ki_calls", "ki_class_pause", "ki_verdicts",
    "kid_notices", "mail_clock", "mail_prefs", "mail_rhythm", "mail_times", "mcp_audit", "memberships", "onboarding_tour", "own_tests",
    "paused_rounds", "plan_done", "practice_sheets", "praise_cards", "praise_templates", "push_prefs", "report_attachments",
    "report_messages", "reports", "results", "school_holidays", "sheet_classes", "task_review_log", "task_review_samples", "treibgut_staende",
    "task_reviews", "teacher_rights", "user_identities", "user_prefs", "user_roles", "users", "worksheet_releases", "worksheets",
    "workshop_blocks", "workshop_comments", "workshop_images", "workshop_report_seen", "workshop_sections", "workshop_versions",
    // beim ersten Gebrauch angelegt, deshalb nicht in jedem Schema
    "admin_access_log", "content_published", "course_settings", "game_results", "ki_ergebnis_vorher", "ki_saetze");
  return t;
})();

/** Namen der Plattform ohne Fach-Präfix (merici_meta: Marke und Aufbau der Gesamtdatei) */
export const PLATTFORM_TABELLEN = ["merici_meta"];

/**
 * Spalten, deren Name auf Versand oder Zugang deutet. In einer Tabelle mit Behandlung „behalten“ muss jeder Treffer hier mit
 * Begründung stehen, sonst schlägt testkopie.test.ts fehl (neue Spalten müssen bewusst eingeordnet werden).
 */
export const VERSAND_SPALTEN = /endpoint|email|url|to_addr|secret|password|token_hash|access_token|refresh_token|^token$|^key$|p256dh|^auth$/i;
export const VERSAND_BEHALTEN: Record<string, string> = {
  "course_world_rounds.token": "Zufallsmarke einer Spielrunde mit Ablaufzeit, ohne Zugangsrecht",
  "users.email_hash": "Hash mit dem Geheimnis der Produktion, das Testsystem hat ein anderes: nicht umkehrbar, nicht zu einer Adresse auflösbar",
};

/** app_settings-Schlüssel, die entfernt werden: Namen mit key, url, endpoint oder config, dazu die KI-Hinweise (ai.hint.*, ki.hint.*) */
export const istSensiblerSchluessel = (key: string) => /key|url|endpoint|config/i.test(key) || /^(ai|ki)\.hint\./.test(key);

export interface TestkopieBericht {
  tabellen: { name: string; art: Behandlung; zeilenVorher: number; zeilenNachher: number }[];
  appSettingsEntfernt: number;
  metaEntfernt: string[];
}

const q = (n: string) => `"${n.replaceAll('"', '""')}"`;

/** Tabellen der Gesamtdatei als { fach, name, voll } */
function tabellenDerDatei(db: DatabaseSync): { fach: string | null; name: string; voll: string }[] {
  const alle = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY name").all() as { name: string }[]).map((r) => r.name);
  return alle.map((voll) => {
    const f = FAECHER.find((x) => voll.startsWith(`${x.fach}__`));
    return { fach: f?.fach ?? null, name: f ? voll.slice(f.fach.length + 2) : voll, voll };
  });
}

/** Wirft, wenn eine Tabelle keiner Behandlung zugeordnet ist (fail-closed). */
export function pruefeEinordnung(db: DatabaseSync): void {
  const offen: string[] = [];
  for (const t of tabellenDerDatei(db)) {
    if (t.fach === null ? !PLATTFORM_TABELLEN.includes(t.name) : !TABELLEN[t.name]) offen.push(t.voll);
  }
  if (offen.length) throw new Error(`Tabellen ohne Behandlung in testkopie.ts (nichts geändert): ${offen.join(", ")}`);
}

const zeilen = (db: DatabaseSync, voll: string) => (db.prepare(`SELECT count(*) AS n FROM ${q(voll)}`).get() as { n: number }).n;

/**
 * Bereinigt die Gesamtdatei in-place. Der Aufrufer sorgt für die Frist-Datei (siehe testkopieAusfuehren). Alles in einer Transaktion,
 * danach Checkpoint und VACUUM, damit gelöschte Inhalte nicht in freien Seiten oder im -wal übrig bleiben.
 */
export function testkopieBereinigen(gesamt: string): TestkopieBericht {
  const db = new DatabaseSync(gesamt);
  try {
    db.exec("PRAGMA busy_timeout = 10000");
    pruefeEinordnung(db);
    const bericht: TestkopieBericht = { tabellen: [], appSettingsEntfernt: 0, metaEntfernt: [] };
    db.exec("PRAGMA foreign_keys = OFF; BEGIN IMMEDIATE");
    try {
      const jetzt = new Date().toISOString();
      for (const t of tabellenDerDatei(db)) {
        if (t.fach === null) continue;
        const b = TABELLEN[t.name];
        const vorher = zeilen(db, t.voll);
        if (b.art === "leeren") db.exec(`DELETE FROM ${q(t.voll)}`);
        else if (b.art === "bereinigen") {
          if (t.name === "meta") {
            for (const k of ["push_vapid", "generated_secret"]) {
              const r = db.prepare(`DELETE FROM ${q(t.voll)} WHERE key = ?`).run(k);
              if (Number(r.changes)) bericht.metaEntfernt.push(`${t.fach}:${k}`);
            }
            db.prepare(`INSERT INTO ${q(t.voll)} (key, value) VALUES ('push_enabled', '0') ON CONFLICT(key) DO UPDATE SET value = '0'`).run();
          } else if (t.name === "app_settings") {
            const keys = (db.prepare(`SELECT key FROM ${q(t.voll)}`).all() as { key: string }[]).map((r) => r.key).filter(istSensiblerSchluessel);
            for (const k of keys) db.prepare(`DELETE FROM ${q(t.voll)} WHERE key = ?`).run(k);
            bericht.appSettingsEntfernt += keys.length;
          } else if (t.name === "sso_providers") {
            db.exec(`UPDATE ${q(t.voll)} SET secret_enc = NULL, enabled = 0`);
          } else if (t.name === "mcp_tokens") {
            db.prepare(`UPDATE ${q(t.voll)} SET revoked_at = coalesce(revoked_at, ?), token_hash = 'widerrufen:' || id`).run(jetzt);
          }
        }
        bericht.tabellen.push({ name: t.voll, art: b.art, zeilenVorher: vorher, zeilenNachher: zeilen(db, t.voll) });
      }
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    db.exec("PRAGMA foreign_keys = ON");
    // gelöschte Inhalte auch physisch weg: erst den -wal in die Hauptdatei, dann VACUUM, dann den -wal wieder leeren
    db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
    db.exec("VACUUM");
    db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
    return bericht;
  } finally {
    db.close();
  }
}

export interface Verstoss {
  tabelle: string;
  was: string;
  anzahl: number;
}

/**
 * Prüfung „leer“: Liest nur, meldet jede Abweichung als Verstoß (Tabelle, Art, Anzahl; keine Inhalte). Läuft auf der Kopie vor dem
 * ersten Containerstart. Ein leeres Ergebnis heißt: nichts mit Versandbezug ist mehr vorhanden.
 */
export function pruefeLeer(gesamt: string): Verstoss[] {
  const db = new DatabaseSync(gesamt, { readOnly: true });
  const v: Verstoss[] = [];
  try {
    for (const t of tabellenDerDatei(db)) {
      if (t.fach === null) continue;
      const b = TABELLEN[t.name];
      if (!b) { v.push({ tabelle: t.voll, was: "ohne Behandlung", anzahl: 1 }); continue; }
      if (b.art === "leeren") {
        const n = zeilen(db, t.voll);
        if (n) v.push({ tabelle: t.voll, was: "nicht leer", anzahl: n });
      } else if (t.name === "meta") {
        const rows = db.prepare(`SELECT key, value FROM ${q(t.voll)}`).all() as { key: string; value: string }[];
        const an = rows.find((r) => r.key === "push_enabled");
        if (an?.value !== "0") v.push({ tabelle: t.voll, was: "push_enabled nicht 0", anzahl: 1 });
        for (const k of ["push_vapid", "generated_secret"]) if (rows.some((r) => r.key === k)) v.push({ tabelle: t.voll, was: `Schlüssel ${k} vorhanden`, anzahl: 1 });
      } else if (t.name === "app_settings") {
        const bad = (db.prepare(`SELECT key FROM ${q(t.voll)}`).all() as { key: string }[]).filter((r) => istSensiblerSchluessel(r.key));
        // Namen sensibler Schlüssel sind Konfigurationsnamen aus dem Code (ai.key.chat), keine Nutzerinhalte
        for (const r of bad) v.push({ tabelle: t.voll, was: `Schlüssel ${r.key} vorhanden`, anzahl: 1 });
      } else if (t.name === "sso_providers") {
        const n = (db.prepare(`SELECT count(*) AS n FROM ${q(t.voll)} WHERE secret_enc IS NOT NULL OR enabled <> 0`).get() as { n: number }).n;
        if (n) v.push({ tabelle: t.voll, was: "Geheimnis oder aktiv", anzahl: n });
      } else if (t.name === "mcp_tokens") {
        const n = (db.prepare(`SELECT count(*) AS n FROM ${q(t.voll)} WHERE revoked_at IS NULL OR token_hash NOT LIKE 'widerrufen:%'`).get() as { n: number }).n;
        if (n) v.push({ tabelle: t.voll, was: "nicht widerrufen", anzahl: n });
      }
    }
  } finally {
    db.close();
  }
  return v;
}

/**
 * Der Befehl: verlangt die Frist-Datei (gültig, in der Zukunft), bereinigt, prüft danach „leer“. Bei Verstoß nach dem Lauf wirft er.
 * Ohne gültige Frist-Datei schreibt er nichts (Schutz vor einem Lauf im Produktionsordner).
 */
export function testkopieAusfuehren(ordner: string, gesamt: string, opt: { jetzt?: Date; uid?: number } = {}): TestkopieBericht {
  // Eigner-Prüfung (manipulierbar) gehört dem Container-Start; hier genügt: Datei da, Frist gültig
  const a = pruefeAblauf(ordner, { uid: -1, ...opt });
  if (a.art !== "gueltig") {
    throw new Error(`testkopie läuft nur in einem Testordner mit gültiger ${ABLAUF_DATEI} (gefunden: ${a.art}). Nichts geändert.`);
  }
  const bericht = testkopieBereinigen(gesamt);
  const verstoesse = pruefeLeer(gesamt);
  if (verstoesse.length) throw new Error(`Prüfung „leer“ nach dem Lauf rot: ${verstoesse.map((x) => `${x.tabelle} (${x.was})`).join(", ")}`);
  return bericht;
}

export const gesamtVon = (ordner: string) => path.join(ordner, "merici.sqlite");
