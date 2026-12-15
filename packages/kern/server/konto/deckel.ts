// Deckel für alte Fach-Sitzungen (Plan einheitliche Anmeldung, 2.3 Nr. 4, Paket 6, Frage 16). Fach-Sitzungen mit sliding=1 verlängern sich bei
// jeder Nutzung: Wer ein altes Fach-Cookie hat, meldete sich sonst nie neu über IServ an, bekäme nie eine Konto-Sitzung und wäre für
// „Abmelden überall“, Sperre und Entzug unerreichbar. Deshalb:
//
//   - Stichtag je Fach: `konto__meta.einschaltstichtag:<fach>`, geschrieben beim ersten Start des Fach-Workers mit KONTO_SITZUNG=an
//     (ensureKontoSchema), einmal, nie überschrieben (der Deckel rutscht nicht bei jedem Start weiter). Export und Import nehmen ihn mit.
//   - Gedeckelt wird eine Fach-Sitzung, wenn sie gleitend ist, VOR dem Stichtag des eigenen Fachs entstand, ihre Fach-Person keine Zuordnung hat
//     und eine Zuordnung bekommen könnte (Anmeldung über den Umgebungs-IServ: Kennung sub oder iserv_uuid, kein Verwaltungsanbieter, nicht lokal,
//     nicht Demo). Ihr Ablauf ist dann höchstens Stichtag plus 30 Tage; danach meldet sich die Person einmal neu an.
//   - Ausgenommen: feste Sitzungen (Code), Personen ohne Kennung (Code, Einladung), lokale Admins, Demo und Verwaltungsanbieter. Ihre
//     Sitzungen liefen sonst nach dem Stichtag sofort ab, ohne dass eine Neuanmeldung etwas brächte.
//   - Nur in Fächern mit KONTO_SITZUNG=an (ohne Konto-Sitzung brächte die Neuanmeldung nichts; ein Ausschalten lässt den Stichtag stehen,
//     der Deckel wirkt dann nicht mehr). Der Stichtag gilt je Fach, damit ein später eingeschaltetes Fach seine Sitzungen nicht sofort verliert.
//
// Ohne Laufzeit-Import von @app. Konto-Tabellen über roh(), Fach-Tabellen (users, user_identities) über die Fach-Verbindung.

import type { DatabaseSync } from "node:sqlite";
import { eine, schreibe, type KontoRoh } from "./db.ts";
import { personDerFachPerson } from "./personen.ts";
import type { KontoKontext } from "./sitzung.ts";

const TAG = 24 * 60 * 60 * 1000;
/** Deckel in Tagen ab dem Stichtag (Plan 2.3 Nr. 4, Frage 16) */
export const DECKEL_TAGE = 30;

const schluessel = (fach: string) => `einschaltstichtag:${fach}`;

/** Stichtag des Fachs (ISO-Zeit) oder null: KONTO_SITZUNG war in diesem Fach nie an */
export function einschaltstichtag(roh: KontoRoh, fach: string): string | null {
  return eine<{ value: string }>(roh, "SELECT value FROM konto__meta WHERE key = ?", schluessel(fach))?.value ?? null;
}

/** Schreibt den Stichtag des Fachs, wenn es noch keinen gibt (nie überschrieben). Liefert true, wenn er neu geschrieben wurde. */
export function merkeEinschaltstichtag(roh: KontoRoh, fach: string, jetzt: string = new Date().toISOString()): boolean {
  return Number(schreibe(roh, "INSERT OR IGNORE INTO konto__meta (key, value) VALUES (?, ?)", schluessel(fach), jetzt).changes) > 0;
}

/**
 * Tag, ab dem der Deckel im Fach greift (Stichtag plus 30 Tage), als JJJJ-MM-TT, solange er noch bevorsteht; sonst null (kein Stichtag, schon
 * vorbei). Für die Startzeile, damit der Betrieb die Lehrkräfte vorher erinnern kann: Wer dann noch eine alte Fach-Sitzung hat, wird ohne
 * Vorwarnung in der Oberfläche abgemeldet und verliert womöglich ungespeicherte Eingaben.
 */
export function deckelBevorstehend(roh: KontoRoh, fach: string, jetzt: number = Date.now()): string | null {
  const stichtag = einschaltstichtag(roh, fach);
  const t = stichtag ? Date.parse(stichtag) : NaN;
  if (!Number.isFinite(t)) return null;
  const ab = t + DECKEL_TAGE * TAG;
  return jetzt < ab ? new Date(ab).toISOString().slice(0, 10) : null;
}

const text = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v : null);

/**
 * Könnte diese Fach-Person über den Umgebungs-IServ eine Zuordnung bekommen? So wie konten-personen.ts (artVon „umgebung“): mit Kennung
 * (sub oder iserv_uuid), nicht Demo, nicht lokal, kein Verwaltungsanbieter (Zeile in user_identities oder sub mit „sso:“).
 */
export function zuordnungMoeglich(db: DatabaseSync, user: Record<string, unknown>): boolean {
  const id = String(user.id ?? "");
  const origin = text(user.origin);
  const sub = text(user.sub);
  if (origin === "demo" || id.startsWith("demo-") || origin === "local") return false;
  if (sub?.startsWith("sso:")) return false;
  if (!sub && !text(user.iserv_uuid)) return false;
  try {
    if (db.prepare("SELECT 1 AS x FROM user_identities WHERE user_id = ? LIMIT 1").get(id)) return false;
  } catch (fehler) {
    // ohne Tabelle (App ohne Verwaltungsanbieter) gibt es keinen; jeder andere Fehler zählt (fail-closed beim Aufrufer)
    if (!/no such table/i.test((fehler as Error).message)) throw fehler;
  }
  return true;
}

export interface DeckelZeile {
  userId: string;
  /** sessions.created_at */
  angelegt: string;
  /** sessions.sliding (0: feste Sitzung) */
  sliding: number;
  /** die Zeile aus users (u.*), für die Art der Fach-Person */
  user: Record<string, unknown>;
}

/** Ist diese Fach-Sitzung über den Deckel hinaus (dann löschen, die Person meldet sich einmal neu an)? */
export function fachSitzungGedeckelt(k: KontoKontext, zeile: DeckelZeile, jetzt: number = Date.now()): boolean {
  if (!k.sitzungAn || zeile.sliding === 0) return false;
  const stichtag = einschaltstichtag(k.roh, k.fach);
  const t = stichtag ? Date.parse(stichtag) : NaN;
  if (!Number.isFinite(t)) return false;
  const angelegt = Date.parse(zeile.angelegt);
  if (!(angelegt < t)) return false;
  if (jetzt < t + DECKEL_TAGE * TAG) return false;
  if (personDerFachPerson(k.roh, k.fach, zeile.userId)) return false;
  return zuordnungMoeglich(k.db, zeile.user);
}
