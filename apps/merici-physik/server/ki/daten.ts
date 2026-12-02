// Datenhaltung des KI-Freitexts: Einstellungen (app_settings, Schlüssel verschlüsselt wie in workshop-ai), Wissensbasis
// ki_verdicts, Antworten der Kinder ki_answers, Zähler ki_calls, Mitteilungen kid_notices, Pause je Klasse.
// Die Wissensbasis hat keinen Nutzer; ki_answers hängt am Ergebnis (mit dem Protokoll gelöscht).
import { createHash } from "node:crypto";
import type { FreitextQuelle, FreitextUrteil, GeraeteFrage, KiAnbieterWahl, KiAdminEinstellungen, KiAnweisungArt, KiErsatzWahl } from "../../src/shared/api-types.ts";
import { KI_ANBIETER_WAHL, KI_ANWEISUNG_ARTEN, KI_ZEIT_MAX_S, KI_ZEIT_MIN_S, KI_ZEIT_OPENROUTER_S, KI_ZEIT_SCHUL_S, OPENROUTER_STANDARD_URL, KI_MODELLE_MAX, kiModelleAusText } from "../../src/shared/api-types.ts";
import { ENERGIEN, ENERGY_FORMS } from "../../src/content/physik/energie.ts";
import { bereinige } from "../../src/content/physik/freitext-vorfilter.ts";
import { normalisiere } from "../../src/content/physik/geraete-wissen.ts";
import type { EnergyForm } from "../../src/content/types.ts";
import { all, get, newId, nowIso, run, transaction, type Db } from "../db.ts";
import { decryptKey, encryptKey } from "@schule/luecken/server/workshop-ai.ts";
import { OPENROUTER_STANDARD_MODELL } from "./openrouter.ts";

// ---------------------------------------------------------------------------
// Zeit (Europe/Berlin)

export function berlinDay(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${pick("year")}-${pick("month")}-${pick("day")}`;
}
export const berlinMonthOf = (day: string): string => day.slice(0, 7);

// ---------------------------------------------------------------------------
// Fragen

const istForm = (x: unknown): x is EnergyForm => typeof x === "string" && (ENERGY_FORMS as string[]).includes(x);

/** prüft die Frage aus einer Anfrage (nie dem Client trauen) */
export function frageGueltig(x: unknown): GeraeteFrage | null {
  if (!x || typeof x !== "object") return null;
  const f = x as Record<string, unknown>;
  if (f.art === "umwandlung" && istForm(f.eingang) && istForm(f.ziel)) return { art: "umwandlung", eingang: f.eingang, ziel: f.ziel };
  if (f.art === "speicher" && istForm(f.energie)) return { art: "speicher", energie: f.energie };
  return null;
}

export const frageSchluessel = (f: GeraeteFrage): string => (f.art === "umwandlung" ? `u:${f.eingang}>${f.ziel}` : `s:${f.energie}`);

/** Frage als Satz für die Lehrkraft */
export function frageSatz(f: GeraeteFrage): string {
  return f.art === "umwandlung"
    ? `Gerät: ${ENERGIEN[f.eingang].name} hinein, ${ENERGIEN[f.ziel].name} erwünscht`
    : `Speicher für ${ENERGIEN[f.energie].name}`;
}

// ---------------------------------------------------------------------------
// Einstellungen

const setting = (db: Db, key: string): string | null => get<{ value: string }>(db, "SELECT value FROM app_settings WHERE key = ?", key)?.value ?? null;
function saveSetting(db: Db, key: string, value: string, userId: string | null) {
  run(db, "INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at", key, value, userId, nowIso());
}

export type KiEinstellungenOhneSchluessel = Omit<KiAdminEinstellungen, "schluessel">;
export const STANDARD_URL = "http://schul-ki:8080";

interface Gespeichert { anbieter?: KiAnbieterWahl; ersatz?: KiErsatzWahl; modell?: string; url?: string; openrouterUrl?: string; zeitSchul?: number; zeitOpenrouter?: number; monatslimitJeKind?: number; tageslimit?: number }

const env = (name: string): string | undefined => process.env[name]?.trim() || undefined;

/** Zeitlimit in Sekunden: gespeichert vor .env vor Standard, immer in den Grenzen */
function zeitS(gespeichert: number | undefined, envText: string | undefined, standard: number): number {
  const roh = Number.isFinite(gespeichert) ? gespeichert! : envText && /^\d{1,3}$/.test(envText) ? Number(envText) : standard;
  return Math.min(KI_ZEIT_MAX_S, Math.max(KI_ZEIT_MIN_S, Math.round(roh)));
}

/** Einstellungen: gespeicherte Werte vor .env (KI_ANBIETER, SCHUL_KI_URL, OPENROUTER_MODELL) vor den Standards */
export function leseEinstellungen(db: Db): KiEinstellungenOhneSchluessel {
  let s: Gespeichert = {};
  try { s = JSON.parse(setting(db, "ki.config") ?? "{}") as Gespeichert; } catch { /* Standard */ }
  const envAnbieter = env("KI_ANBIETER")?.toLowerCase();
  const anbieter = s.anbieter && KI_ANBIETER_WAHL.includes(s.anbieter) ? s.anbieter
    : envAnbieter && KI_ANBIETER_WAHL.includes(envAnbieter as KiAnbieterWahl) ? (envAnbieter as KiAnbieterWahl) : "schul";
  return {
    anbieter,
    // Altwert mit einem Modell = Liste mit einem Eintrag; OPENROUTER_MODELL darf eine Komma-Liste sein
    modell: kiModelleAusText(s.modell || env("OPENROUTER_MODELL")).slice(0, KI_MODELLE_MAX).join(",") || OPENROUTER_STANDARD_MODELL,
    ersatz: s.ersatz === "schul" || s.ersatz === "openrouter" ? (s.ersatz === anbieter ? "kein" : s.ersatz) : "kein",
    url: s.url || env("SCHUL_KI_URL") || STANDARD_URL,
    openrouterUrl: s.openrouterUrl || env("OPENROUTER_URL") || OPENROUTER_STANDARD_URL,
    zeitSchul: zeitS(s.zeitSchul, env("SCHUL_KI_ZEIT_S"), KI_ZEIT_SCHUL_S),
    zeitOpenrouter: zeitS(s.zeitOpenrouter, env("OPENROUTER_ZEIT_S"), KI_ZEIT_OPENROUTER_S),
    monatslimitJeKind: Number.isInteger(s.monatslimitJeKind) ? s.monatslimitJeKind! : 0,
    tageslimit: Number.isInteger(s.tageslimit) ? s.tageslimit! : 2000,
  };
}

export function speichereEinstellungen(db: Db, userId: string, next: KiEinstellungenOhneSchluessel) {
  const { anbieter, ersatz, modell, url, openrouterUrl, zeitSchul, zeitOpenrouter, monatslimitJeKind, tageslimit } = next;
  saveSetting(db, "ki.config", JSON.stringify({ anbieter, ersatz, modell, url, openrouterUrl, zeitSchul, zeitOpenrouter, monatslimitJeKind, tageslimit } satisfies Gespeichert), userId);
}

// Anweisungen an die KI: eigene Fassungen des änderbaren Teils je Aufgabe (leer = Standard)

const istAnweisungArt = (x: string): x is KiAnweisungArt => (KI_ANWEISUNG_ARTEN as readonly string[]).includes(x);

/** eigene Fassungen (nur die gesetzten) */
export function leseEigeneAnweisungen(db: Db): Partial<Record<KiAnweisungArt, string>> {
  let roh: Record<string, unknown> = {};
  try { roh = JSON.parse(setting(db, "ki.anweisungen") ?? "{}") as Record<string, unknown>; } catch { /* Standard */ }
  const aus: Partial<Record<KiAnweisungArt, string>> = {};
  for (const [art, text] of Object.entries(roh)) if (istAnweisungArt(art) && typeof text === "string" && text.trim()) aus[art] = text;
  return aus;
}

export function speichereEigeneAnweisungen(db: Db, userId: string, eigene: Partial<Record<KiAnweisungArt, string>>) {
  saveSetting(db, "ki.anweisungen", JSON.stringify(eigene), userId);
}

/** kurzer Fingerabdruck einer Anweisung (für den Zwischenspeicher früherer Einordnungen) */
export const anweisungsAbdruck = (text: string): string => createHash("sha256").update(text).digest("hex").slice(0, 12);

export type SchluesselArt = "schul" | "openrouter";
const keyName = (art: SchluesselArt) => `ki.key.${art}`;
const hintName = (art: SchluesselArt) => `ki.hint.${art}`;
const ENV_KEY: Record<SchluesselArt, string> = { schul: "SCHUL_KI_KEY", openrouter: "OPENROUTER_KEY" };

/** Schlüssel im Klartext (nur für den Aufruf beim Anbieter): gespeichert vor .env */
export function leseSchluessel(db: Db, secret: string, art: SchluesselArt): string | null {
  const stored = setting(db, keyName(art));
  const own = stored ? decryptKey(secret, stored) : null;
  return own ?? env(ENV_KEY[art]) ?? null;
}

export function schluesselInfo(db: Db, secret: string, art: SchluesselArt): { gesetzt: boolean; hinweis: string | null } {
  const key = leseSchluessel(db, secret, art);
  if (!key) return { gesetzt: false, hinweis: null };
  return { gesetzt: true, hinweis: setting(db, keyName(art)) ? setting(db, hintName(art)) : "aus der Umgebung (.env)" };
}

export function speichereSchluessel(db: Db, secret: string, userId: string, art: SchluesselArt, klartext: string | null) {
  if (!klartext) {
    run(db, "DELETE FROM app_settings WHERE key IN (?, ?)", keyName(art), hintName(art));
    return;
  }
  saveSetting(db, keyName(art), encryptKey(secret, klartext), userId);
  saveSetting(db, hintName(art), `…${klartext.slice(-4)}`, userId);
}

// ---------------------------------------------------------------------------
// Zähler (ki_calls)

export function notiereAufruf(db: Db, userId: string, quelle: string, ms: number) {
  run(db, "INSERT INTO ki_calls (user_id, day, source, ms, created_at) VALUES (?, ?, ?, ?, ?)", userId, berlinDay(), quelle, Math.max(0, Math.round(ms)), nowIso());
}

export function aufrufeHeute(db: Db, day = berlinDay()): number {
  return get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM ki_calls WHERE day = ?", day)?.n ?? 0;
}
export function aufrufeMonat(db: Db, userId: string, month = berlinMonthOf(berlinDay())): number {
  return get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM ki_calls WHERE user_id = ? AND day >= ? AND day < ?", userId, `${month}-01`, `${month}-32`)?.n ?? 0;
}
export function zaehlerMonat(db: Db, month = berlinMonthOf(berlinDay())): { monat: number; kinder: number; meist: number } {
  const rows = all<{ n: number }>(db, "SELECT COUNT(*) AS n FROM ki_calls WHERE day >= ? AND day < ? GROUP BY user_id", `${month}-01`, `${month}-32`);
  return { monat: rows.reduce((sum, r) => sum + r.n, 0), kinder: rows.length, meist: rows.reduce((max, r) => Math.max(max, r.n), 0) };
}

// ---------------------------------------------------------------------------
// Pause je Klasse („KI-Freitext heute aus“)

export function pauseHeute(db: Db, classId: string): boolean {
  return !!get(db, "SELECT 1 FROM ki_class_pause WHERE class_id = ? AND day = ?", classId, berlinDay());
}
export function setzePause(db: Db, classId: string, userId: string, heute: boolean) {
  if (heute) run(db, "INSERT OR IGNORE INTO ki_class_pause (class_id, day, set_by, created_at) VALUES (?, ?, ?, ?)", classId, berlinDay(), userId, nowIso());
  else run(db, "DELETE FROM ki_class_pause WHERE class_id = ? AND day = ?", classId, berlinDay());
}
/** hat eine Klasse des Kindes heute den Freitext ausgeschaltet? */
export function klassePausiert(db: Db, userId: string): boolean {
  return !!get(db, "SELECT 1 FROM ki_class_pause p JOIN memberships m ON m.class_id = p.class_id WHERE m.user_id = ? AND p.day = ?", userId, berlinDay());
}

// ---------------------------------------------------------------------------
// Wissensbasis

export interface VerdictRow {
  id: string;
  text_norm: string;
  text_raw: string;
  frage_key: string;
  frage_json: string;
  kennung: string | null;
  einordnung_json: string | null;
  sicher: number;
  sicherheit: number | null;
  quelle: FreitextQuelle;
  modell: string | null;
  v: FreitextUrteil;
  v_text: string | null;
  status: "offen" | "bestaetigt" | "korrigiert";
  /** Urteil und Quelle vor der ersten Entscheidung der Lehrkraft (fehlt bei alten Zeilen und solange nicht entschieden) */
  v_ki?: FreitextUrteil | null;
  quelle_ki?: FreitextQuelle | null;
  decided_by: string | null;
  decided_at: string | null;
  created_at: string;
}

export interface Einordnung { istGeraet: boolean; eingang: EnergyForm | null; ziel: EnergyForm[]; umgebung: EnergyForm[]; speicher?: EnergyForm; sicher: boolean; modell: string; anbieter?: string; /** Fingerabdruck der Anweisung, mit der die KI gefragt wurde */ anweisung?: string }

export const MAX_TEXT = 40;

/** Text wie er gespeichert wird: bereinigt, höchstens 40 Zeichen */
export const kurzText = (text: string): string => bereinige(text).slice(0, MAX_TEXT);

export const entschieden = (row: Pick<VerdictRow, "status">): boolean => row.status !== "offen";

export function findeUrteil(db: Db, textNorm: string, frage: GeraeteFrage): VerdictRow | undefined {
  return get<VerdictRow>(db, "SELECT * FROM ki_verdicts WHERE text_norm = ? AND frage_key = ?", textNorm, frageSchluessel(frage));
}

/** legt den Eintrag an, falls es ihn noch nicht gibt (v offen) */
export function sichereUrteil(db: Db, text: string, frage: GeraeteFrage): VerdictRow {
  const norm = normalisiere(text).slice(0, 80);
  const have = findeUrteil(db, norm, frage);
  if (have) return have;
  run(db, "INSERT OR IGNORE INTO ki_verdicts (id, text_norm, text_raw, frage_key, frage_json, quelle, v, status, created_at) VALUES (?, ?, ?, ?, ?, 'ki', 'offen', 'offen', ?)", newId(), norm, kurzText(text), frageSchluessel(frage), JSON.stringify(frage), nowIso());
  return findeUrteil(db, norm, frage)!;
}

export interface UrteilErgebnis { v: FreitextUrteil; text?: string; einordnung?: { status: string; istGeraet?: boolean; eingang?: EnergyForm; ziel?: EnergyForm[]; umgebung?: EnergyForm[]; speicher?: EnergyForm; sicher: boolean; sicherheit?: number; modell: string; anbieter?: string }; kennung?: string; /** Fingerabdruck der Anweisung */ anweisung?: string }

/** schreibt das Ergebnis eines KI-Aufrufs (bzw. „offen“) in den Eintrag, solange die Lehrkraft noch nicht entschieden hat */
export function merkeKiErgebnis(db: Db, text: string, frage: GeraeteFrage, e: UrteilErgebnis): VerdictRow {
  const row = sichereUrteil(db, text, frage);
  if (entschieden(row)) return row;
  const ein = e.einordnung;
  const brauchbar = ein?.status === "ok" && ein.istGeraet !== undefined;
  run(
    db,
    "UPDATE ki_verdicts SET v = ?, v_text = ?, einordnung_json = COALESCE(?, einordnung_json), sicher = ?, sicherheit = ?, modell = COALESCE(?, modell), kennung = COALESCE(?, kennung) WHERE id = ?",
    e.v, e.text ?? null,
    brauchbar ? JSON.stringify({ istGeraet: ein!.istGeraet === true, eingang: ein!.eingang ?? null, ziel: ein!.ziel ?? [], umgebung: ein!.umgebung ?? [], ...(ein!.speicher ? { speicher: ein!.speicher } : {}), sicher: ein!.sicher, modell: ein!.modell, ...(ein!.anbieter ? { anbieter: ein!.anbieter } : {}), ...(e.anweisung ? { anweisung: e.anweisung } : {}) } satisfies Einordnung) : null,
    brauchbar && ein!.sicher ? 1 : 0, ein?.sicherheit ?? null, ein?.modell ?? null, e.kennung ?? null, row.id,
  );
  return get<VerdictRow>(db, "SELECT * FROM ki_verdicts WHERE id = ?", row.id)!;
}

export const leseEinordnung = (row: Pick<VerdictRow, "einordnung_json">): Einordnung | null => {
  if (!row.einordnung_json) return null;
  try { return JSON.parse(row.einordnung_json) as Einordnung; } catch { return null; }
};

/** sichere Einordnung der KI zu diesem Namen aus einer früheren Anfrage mit derselben Anweisung (spart den Modellaufruf).
 *  Nach einer Änderung der Anweisung fragt die KI neu; ohne `anweisung` zählt jede frühere Einordnung. */
export function sichereEinordnung(db: Db, textNorm: string, anweisung?: string): Einordnung | null {
  const rows = all<Pick<VerdictRow, "einordnung_json">>(db, "SELECT einordnung_json FROM ki_verdicts k WHERE text_norm = ? AND einordnung_json IS NOT NULL AND sicher = 1 AND NOT EXISTS (SELECT 1 FROM ki_verdicts k2 WHERE k2.text_norm = k.text_norm AND k2.status = 'korrigiert') ORDER BY created_at DESC LIMIT 20", textNorm);
  for (const row of rows) {
    const e = leseEinordnung(row);
    if (e && (anweisung === undefined || e.anweisung === anweisung)) return e;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Antworten der Kinder (aus dem Protokoll von POST /results)

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => !!x && typeof x === "object" && !Array.isArray(x);

/** alle Lücken der Art „freitext“ eines Schritts in Lesereihenfolge (Tiefensuche über den Inhalt) */
function freitextLuecken(node: unknown, out: GeraeteFrage[] = [], depth = 0): GeraeteFrage[] {
  if (depth > 12 || node === null || typeof node !== "object") return out;
  if (Array.isArray(node)) { for (const item of node) freitextLuecken(item, out, depth + 1); return out; }
  const o = node as Obj;
  if (o.gap === "freitext") {
    const f = frageGueltig(o.frage);
    if (f) out.push(f);
    return out;
  }
  for (const value of Object.values(o)) freitextLuecken(value, out, depth + 1);
  return out;
}

const MAX_ANTWORTEN_JE_RUNDE = 12;

export interface ErfasstesUrteil { verdictId: string; answerId: string }

/**
 * Trägt aus dem (geprüften) Protokoll einer Runde die Freitext-Antworten ein, die offen oder von der KI beurteilt waren.
 * Je Aufgabe, Lücke und Text höchstens einmal. Gibt die Zahl der neuen Zeilen zurück.
 */
export function erfasseKiAntworten(db: Db, userId: string, resultId: number, log: unknown, now = nowIso()): number {
  if (!Array.isArray(log) || resultId <= 0) return 0;
  const seen = new Set<string>();
  let n = 0;
  transaction(db, () => {
    for (const [taskNo, entry] of log.entries()) {
      if (!isObj(entry) || !isObj(entry.task) || !Array.isArray(entry.task.steps) || !Array.isArray(entry.steps)) continue;
      for (const [stepNo, step] of entry.steps.entries()) {
        const luecken = freitextLuecken((entry.task.steps as unknown[])[stepNo]);
        if (!luecken.length || !isObj(step) || !Array.isArray(step.checks)) continue;
        for (const check of step.checks) {
          if (!isObj(check) || !Array.isArray(check.inputs)) continue;
          let k = 0;
          for (const input of check.inputs) {
            if (!isObj(input) || input.kind !== "freitext") continue;
            const frage = luecken[k++];
            if (!frage || typeof input.text !== "string" || !isObj(input.ruling)) continue;
            const v = input.ruling.v;
            const src = input.ruling.src;
            if (v !== "richtig" && v !== "falsch" && v !== "offen") continue;
            if (typeof src !== "string" || (src !== "ki" && v !== "offen")) continue;
            const text = kurzText(input.text);
            const norm = normalisiere(text);
            if (!norm) continue;
            const key = `${taskNo}|${stepNo}|${k}|${norm}`;
            if (seen.has(key) || n >= MAX_ANTWORTEN_JE_RUNDE) continue;
            seen.add(key);
            const verdict = sichereUrteil(db, text, frage);
            run(db, "INSERT INTO ki_answers (id, user_id, result_id, task_no, gap_no, text, verdict_id, v, src, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", newId(), userId, resultId, taskNo, k - 1, text, verdict.id, v, src, now);
            n += 1;
            // schon entschieden und anders gesehen als das Kind: gleich mitteilen
            if (entschieden(verdict) && verdict.v !== v) benachrichtige(db, verdict.id);
          }
        }
      }
    }
  });
  return n;
}

// ---------------------------------------------------------------------------
// Mitteilungen an Kinder

export const AUFGABE_NAME = "Nenne ein Gerät";

export function mitteilungsText(text: string, v: "richtig" | "falsch", begruendung: string | null): string {
  const kopf = `Deine Antwort ‚${text}‘ bei ‚${AUFGABE_NAME}‘ wurde nachgeprüft:`;
  if (v === "richtig") return `${kopf} richtig.`;
  const grund = begruendung?.trim().replace(/[.!\s]+$/, "");
  return grund ? `${kopf} Sie passt nicht, weil ${grund}.` : `${kopf} Sie passt nicht.`;
}

/** legt für jede Antwort, die noch nicht über die aktuelle Entscheidung informiert wurde, eine Mitteilung an; gibt die Zahl zurück */
export function benachrichtige(db: Db, verdictId: string): number {
  const row = get<VerdictRow>(db, "SELECT * FROM ki_verdicts WHERE id = ?", verdictId);
  if (!row || !entschieden(row) || (row.v !== "richtig" && row.v !== "falsch")) return 0;
  // wie bei den Sätzen: nur Kinder, für die sich das Urteil ändert (gegenüber dem, was sie zuletzt gesehen haben: Mitteilung, sonst das Urteil beim Antworten);
  // mit Begründung der Lehrkraft alle, die diese Entscheidung noch nicht mitgeteilt bekommen haben
  const todo = row.v_text
    ? all<{ id: string; user_id: string; text: string }>(db, "SELECT id, user_id, text FROM ki_answers WHERE verdict_id = ? AND (notified_v IS NULL OR notified_v <> ?)", verdictId, row.v)
    : all<{ id: string; user_id: string; text: string }>(db, "SELECT id, user_id, text FROM ki_answers WHERE verdict_id = ? AND COALESCE(notified_v, v) <> ?", verdictId, row.v);
  const now = nowIso();
  for (const a of todo) {
    run(db, "INSERT INTO kid_notices (id, user_id, kind, ref, text, created_at) VALUES (?, ?, 'ki', ?, ?, ?)", newId(), a.user_id, verdictId, mitteilungsText(a.text, row.v, row.v_text), now);
    run(db, "UPDATE ki_answers SET notified_v = ? WHERE id = ?", row.v, a.id);
  }
  return todo.length;
}

export function offeneMitteilungen(db: Db, userId: string, limit = 10): { id: string; text: string; createdAt: string }[] {
  return all<{ id: string; text: string; created_at: string }>(db, "SELECT id, text, created_at FROM kid_notices WHERE user_id = ? AND seen_at IS NULL ORDER BY created_at DESC, rowid DESC LIMIT ?", userId, limit)
    .map((r) => ({ id: r.id, text: r.text, createdAt: r.created_at }));
}

export function mitteilungGesehen(db: Db, userId: string, id: string): boolean {
  const r = run(db, "UPDATE kid_notices SET seen_at = COALESCE(seen_at, ?) WHERE id = ? AND user_id = ?", nowIso(), id, userId);
  return Number(r.changes) > 0;
}

/** Spalten v_ki/quelle_ki an ki_verdicts (rein additiv, beim ersten Zugriff): was die KI (oder Liste/Wissen) sagte, bevor die Lehrkraft entschied */
const verdictSpaltenBereit = new WeakSet<Db>();
export function sorgeFuerVerdictSpalten(db: Db) {
  if (verdictSpaltenBereit.has(db)) return;
  const spalten = new Set(all<{ name: string }>(db, "PRAGMA table_info(ki_verdicts)").map((c) => c.name));
  if (spalten.size) {
    if (!spalten.has("v_ki")) db.exec("ALTER TABLE ki_verdicts ADD COLUMN v_ki TEXT");
    if (!spalten.has("quelle_ki")) db.exec("ALTER TABLE ki_verdicts ADD COLUMN quelle_ki TEXT");
    verdictSpaltenBereit.add(db);
  }
}
