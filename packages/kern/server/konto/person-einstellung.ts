// Einstellungen der Person für alle Fächer, je Fach abweichend (Plan einheitliche Anmeldung, Paket 17.5). Tabelle konto__person_einstellung
// (person_id, schluessel, fach, wert, updated_at) mit fach '' für „alle Fächer“.
//
// Schlüssel: pad_layout, text_font, math_font, formula_notation, ton (PERSON_EINSTELLUNGEN) und für Lehrkräfte tours_seen (Liste, nur fach '').
// Bleiben je Fach: calc_methods, week_goal, onboarding_tour und alles andere in user_prefs.
//
// Lesen im Fach, erster Treffer: Zeile dieses Fachs, Zeile für alle Fächer, user_prefs des Fachs, Standard. Gesehene Touren: Vereinigung der Liste
// für alle Fächer mit der Liste in user_prefs (Tour-ids mit Fach-Kennung „<fach>-…“ stehen nur dort und bleiben je Fach).
// Schreiben aus dem Fach: Zeile für alle Fächer, außer es gibt eine Zeile dieses Fachs, dann diese. user_prefs schreibt das Fach immer selbst mit
// (Rückfall, Rückweg). Abweichungen je Fach entstehen nur in „Mein Konto“ (GET/PUT /api/konto/einstellungen, konto/routen.ts).
// Erstbefüllung: beim ersten Lesen mit Zuordnung je Einstellung der Wert aus dem zuletzt geänderten user_prefs (updated_at) aller Fächer der Person,
// die Touren vereinigt. Die anderen Fächer antworten über die interne Route /api/konto/intern/verwaltung/prefs-der-person (verwaltung-recht.ts).
// Gefragt werden nur Fächer der Person mit Konto-Sitzung (wirksameFaecher), also solche, die die interne Route kennen. Danach steht die Merkzeile
// „erstbefuellt“. Antwortet ein Fach nicht, bleibt sie weg; der nächste Versuch kommt frühestens nach WARTEN_NACH_FEHLER_MS (im Prozess gemerkt,
// damit nicht jedes GET /api/me alle Fächer abfragt), und nach MAX_FEHLVERSUCHE Fehlschlägen wird ohne die fehlenden Fächer befüllt.
//
// Wirksam nur mit laufender Konto-Schicht, Konto-Sitzung im Fach und KONTO_VERWALTUNG (wie die Schuleinstellungen, schul-einstellung.ts), mit
// Zuordnung der Fach-Person und nur für Personen, die nicht gesperrt sind. Sonst liefern alle Funktionen null bzw. false, und das Fach liest wie
// vorher nur user_prefs. Eine Sperre lässt die Zeilen stehen (Entsperren macht sie wieder wirksam), die Löschkette nimmt sie mit.
// Mitschreiben ohne Wirkung: Läuft die Konto-Schicht mit Konto-Sitzung im Fach und hat die Fach-Person eine Zuordnung, schreibt das Fach eine Wahl
// (PUT /api/me/prefs, PUT /api/me/tours-seen) auch bei KONTO_VERWALTUNG aus oder einer Sperre in die Konto-Zeile (nur schreiben, nicht lesen; ein
// Fehler dabei wird nur gemeldet). Ein Fach mit KONTO_SITZUNG aus schreibt nichts mit. Sonst gewänne nach dem Wiedereinschalten oder Entsperren still der alte Konto-Wert über die neuere Wahl.
// Nach konten-import (Rückweg): Die Zeilen aus der Datei sind älter als jede Wahl, die bis zum Import nur in user_prefs ging. Der Import setzt
// deshalb je Person die Merkzeile „nach-import“; die nächste Erstbefüllung ersetzt dann eine Zeile, wenn user_prefs eines Fachs jünger ist
// (Zeile des Fachs: dessen user_prefs; Zeile für alle Fächer: das jüngste user_prefs der Fächer ohne eigene Zeile). Sonst füllt die Erstbefüllung
// nur Einstellungen ohne Zeile. Grenze: user_prefs hat nur einen Zeitstempel je Person, eine jüngere andere Spalte (etwa calc_methods) zählt mit.
//
// Ohne Laufzeit-Import von @app. Konto-Tabellen nur über roh() derselben Verbindung (Wächterregel), Fach-Tabellen über die Fach-Verbindung.

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { alle, eine, inTransaktion, schreibe, type KontoRoh } from "./db.ts";
import { TOUREN, fachPrefsSpalten, gueltigerWert, liesFachPrefs, tourenAusText, type FachPrefs } from "./fach-prefs.ts";
import { personDerFachPerson } from "./personen.ts";
import { faecherListe, kontoVerwaltungAn } from "./schalter.ts";
import { kontoKontext, kontoPruefung, type KontoKontext } from "./sitzung.ts";
import { faecherMitRolle, wirksameFaecher } from "./push-konto.ts";
import { BELEG_KOPF } from "../kennzahlen/intern.ts";
import { TEILFRIST_MS, type FachTor } from "../kennzahlen/koordinator.ts";
import { ART_KOPF, PERSON_KOPF, bildeVerwaltungsBeleg, verwaltungsTor } from "./verwaltung-recht.ts";
import { FACH_NAMEN, fachName } from "../../src/shared/konto-types.ts";
import {
  FELD_DER_EINSTELLUNG, NAME_DER_EINSTELLUNG, NAMEN_DER_WERTE, PERSON_EINSTELLUNGEN, STANDARD_DER_EINSTELLUNG, WERTE_DER_EINSTELLUNG, einstellungImFach,
  istPersonEinstellung, type KontoEinstellungen, type PersonEinstellung,
} from "../../src/shared/person-einstellung-types.ts";

type Umgebung = Record<string, string | undefined>;
type Rolle = "teacher" | "student";

export { TOUREN };
/** Merkzeile: die Erstbefüllung ist gelaufen (fach '', wert = Zeitpunkt) */
export const ERSTBEFUELLT = "erstbefuellt";
/** Merkzeile: Zeilen kamen mit konten-import zurück, die nächste Erstbefüllung vergleicht sie mit user_prefs (fach '', wert = Zeitpunkt) */
export const NACH_IMPORT = "nach-import";
/** Merkzeilen stehen nicht im Export */
export const MERKZEILEN: readonly string[] = [ERSTBEFUELLT, NACH_IMPORT];

const FACH = /^[a-z]{2,20}$/;
const ALLE = "";

export interface EinstellungsZeile { schluessel: string; fach: string; wert: string | null }

/** Die Person einer Fach-Person, wenn die Einstellungen für alle Fächer hier gelten; sonst null (Verhalten wie vorher) */
export interface EinstellungsPerson { k: KontoKontext; person: string; userId: string; rolle: Rolle }

// ---------------------------------------------------------------------------------------------------------------------------------
// Zusammenhang

/**
 * Gelten die Einstellungen für alle Fächer für diese Fach-Person? Konto-Schicht, Konto-Sitzung im Fach, KONTO_VERWALTUNG, Zuordnung und die Person
 * nicht gesperrt. Wirft bei einem Fehler der Datenbank (Aufrufer: kontoPruefung).
 */
export function einstellungsPerson(db: DatabaseSync, userId: string, env: Umgebung = process.env): EinstellungsPerson | null {
  if (!kontoVerwaltungAn(env)) return null;
  const k = kontoKontext(db, true, env);
  if (!k || !k.sitzungAn) return null;
  const person = personDerFachPerson(k.roh, k.fach, userId);
  if (!person) return null;
  if (eine<{ state: string }>(k.roh, "SELECT state FROM konto__person WHERE id = ?", person)?.state !== "aktiv") return null;
  const role = (db.prepare("SELECT role FROM users WHERE id = ?").get(userId) as { role?: string } | undefined)?.role;
  return { k, person, userId, rolle: role === "teacher" ? "teacher" : "student" };
}

/**
 * Die Person einer Fach-Person zum Mitschreiben ohne Wirkung: laufende Konto-Schicht, Konto-Sitzung im Fach und Zuordnung (KONTO_VERWALTUNG und Sperre
 * egal). Ohne Konto-Sitzung schreibt das Fach nichts in die Konto-Ebene: es bleibt bei seinen eigenen Werten, und eine Wahl dort darf die anderen Fächer
 * nicht verändern. Wirft bei einem Fehler der Datenbank.
 */
function mitschreibPerson(db: DatabaseSync, userId: string, env: Umgebung): EinstellungsPerson | null {
  const k = kontoKontext(db, true, env);
  if (!k || !k.sitzungAn) return null;
  const person = personDerFachPerson(k.roh, k.fach, userId);
  if (!person) return null;
  const role = (db.prepare("SELECT role FROM users WHERE id = ?").get(userId) as { role?: string } | undefined)?.role;
  return { k, person, userId, rolle: role === "teacher" ? "teacher" : "student" };
}

/** Kennung der Person für das Gerät (Marke „noch nicht gesendet“ der Werte für alle Fächer, geraetPrefs.ts): Hash, nicht die Person selbst */
export const geraetKennung = (person: string): string => crypto.createHash("sha256").update(`prefs:${person}`).digest("hex").slice(0, 16);

/**
 * Wirksam: in der Prüfung der Anmeldung (Fehler = 503) über `schreib` schreiben und true. Nicht wirksam: mit Zuordnung trotzdem in die Konto-Zeile
 * mitschreiben (Fehler nur melden, die Anfrage läuft wie vorher) und false.
 */
function schreibeMit<T>(db: DatabaseSync, userId: string, env: Umgebung, schreib: (p: EinstellungsPerson) => T): { wirksam: boolean; ergebnis: T | null } {
  const p = kontoPruefung(() => einstellungsPerson(db, userId, env));
  if (p) return { wirksam: true, ergebnis: kontoPruefung(() => schreib(p)) };
  try {
    const q = mitschreibPerson(db, userId, env);
    if (q) schreib(q);
  } catch (fehler) {
    console.error(`[konto] Einstellung nicht mitgeschrieben: ${(fehler as Error).message}`);
  }
  return { wirksam: false, ergebnis: null };
}

export function zeilenDerPerson(roh: KontoRoh, person: string): EinstellungsZeile[] {
  return alle<EinstellungsZeile>(roh, "SELECT schluessel, fach, wert FROM konto__person_einstellung WHERE person_id = ? ORDER BY schluessel, fach", person);
}

const zeile = (zeilen: readonly EinstellungsZeile[], s: string, fach: string) => zeilen.find((z) => z.schluessel === s && z.fach === fach);

/** Tour-id mit Fach-Kennung („physik-…“): bleibt je Fach */
export function istFachTour(id: string, env: Umgebung = process.env): boolean {
  const faecher = new Set([...Object.keys(FACH_NAMEN), ...faecherListe(env)]);
  const vorn = id.split("-")[0] ?? "";
  return id.includes("-") && faecher.has(vorn);
}

/** Wert einer Zeile, nur wenn gültig */
const gueltig = (s: PersonEinstellung, z: EinstellungsZeile | undefined): string | null => (z && gueltigerWert(s, z.wert) ? z.wert : null);

// ---------------------------------------------------------------------------------------------------------------------------------
// Lesen

export interface WirksameEinstellungen {
  /** Wert der Konto-Ebene je Einstellung (Zeile des Fachs, sonst für alle Fächer); fehlt ein Schlüssel, gilt user_prefs des Fachs */
  werte: Partial<Record<PersonEinstellung, string>>;
  /** Einstellungen dieses Fachs ohne eigene Zeile: Schreiben aus dem Fach trifft alle Fächer */
  global: PersonEinstellung[];
  /** gesehene Touren für alle Fächer (nur Lehrkräfte, sonst leer) */
  touren: string[];
}

/** Reine Regel: Zeile des Fachs, sonst Zeile für alle Fächer; global = keine Zeile des Fachs. Nur Einstellungen, die es im Fach für die Rolle gibt. */
export function wirksam(zeilen: readonly EinstellungsZeile[], fach: string, rolle: Rolle): WirksameEinstellungen {
  const werte: Partial<Record<PersonEinstellung, string>> = {};
  const global: PersonEinstellung[] = [];
  for (const s of PERSON_EINSTELLUNGEN) {
    if (!einstellungImFach(s, fach, rolle)) continue;
    const eigen = gueltig(s, zeile(zeilen, s, fach));
    const wert = eigen ?? gueltig(s, zeile(zeilen, s, ALLE));
    if (wert !== null) werte[s] = wert;
    if (eigen === null) global.push(s);
  }
  const touren = rolle === "teacher" ? tourenAusText(zeile(zeilen, TOUREN, ALLE)?.wert) : [];
  return { werte, global, touren };
}

/**
 * Gibt es die Einstellung in mehr als einem Fach der Person mit Konto-Sitzung? Nur dann heißt sie im Fach „für alle Fächer“ (prefsGlobal: Hinweis
 * in den Einstellungen des Fachs, Schlüssel ohne Fach-Präfix auf dem Gerät). Gespeichert wird trotzdem in der Zeile für alle Fächer, damit ein später
 * verbundenes Fach den Wert übernimmt.
 */
export const inMehrerenFaechern = (faecher: readonly { fach: string; rolle: Rolle }[], s: PersonEinstellung): boolean =>
  faecher.filter((f) => einstellungImFach(s, f.fach, f.rolle)).length > 1;

/** Antwortfelder für /api/me/prefs und /api/me: Werte unter den Feldnamen (padLayout …), Feldnamen der globalen Einstellungen, Touren */
export interface KontoPrefs {
  werte: Partial<Record<"padLayout" | "textFont" | "mathFont" | "formulaNotation" | "ton", string>>;
  prefsGlobal: string[];
  toursSeen: string[];
  /** Kennung der Person für das Gerät (geraetKennung), am User als prefsKennung */
  kennung: string;
}

/**
 * Einstellungen der Konto-Ebene für eine Fach-Person in diesem Fach (GET /api/me/prefs, /api/me), oder null ohne Zuordnung oder mit Schaltern aus (dann
 * gilt nur user_prefs wie vorher). Fail-closed: Scheitert die Abfrage, 503.
 */
export function kontoPrefs(db: DatabaseSync, userId: string, env: Umgebung = process.env): KontoPrefs | null {
  return kontoPruefung(() => {
    const p = einstellungsPerson(db, userId, env);
    if (!p) return null;
    const w = wirksam(zeilenDerPerson(p.k.roh, p.person), p.k.fach, p.rolle);
    const werte: KontoPrefs["werte"] = {};
    for (const [s, wert] of Object.entries(w.werte) as [PersonEinstellung, string][]) werte[FELD_DER_EINSTELLUNG[s] as keyof KontoPrefs["werte"]] = wert;
    const faecher = wirksameFaecher(p.k, p.person, env);
    return { werte, prefsGlobal: w.global.filter((s) => inMehrerenFaechern(faecher, s)).map((s) => FELD_DER_EINSTELLUNG[s]), toursSeen: w.touren, kennung: geraetKennung(p.person) };
  });
}

/** Gesehene Touren für /api/me: Liste des Fachs vereinigt mit der Liste für alle Fächer (ohne Konto-Ebene nur die des Fachs) */
export const vereinigt = (fach: readonly string[], konto: readonly string[] | undefined): string[] => [...new Set([...fach, ...(konto ?? [])])];

// ---------------------------------------------------------------------------------------------------------------------------------
// Schreiben aus dem Fach

function upsert(roh: KontoRoh, person: string, s: string, fach: string, wert: string | null, jetzt: string) {
  schreibe(
    roh,
    "INSERT INTO konto__person_einstellung (person_id, schluessel, fach, wert, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(person_id, schluessel, fach) DO UPDATE SET wert = excluded.wert, updated_at = excluded.updated_at",
    person, s, fach, wert, jetzt,
  );
}

/**
 * Einstellungen aus dem Fach (PUT /api/me/prefs) auf der Konto-Ebene merken: Zeile dieses Fachs, wenn es eine gibt, sonst die Zeile für alle Fächer.
 * Felder unter den Spaltennamen (pad_layout …); Ungültiges und Einstellungen, die es im Fach nicht gibt, fallen weg. user_prefs schreibt das Fach
 * selbst. false ohne Zuordnung oder mit Schaltern aus bzw. Sperre (dann mit Zuordnung nur mitgeschrieben, siehe Kopf).
 */
export function schreibeKontoPrefs(db: DatabaseSync, userId: string, werte: Partial<Record<PersonEinstellung, string>>, env: Umgebung = process.env, jetzt = new Date().toISOString()): boolean {
  return schreibeMit(db, userId, env, (p) => {
    inTransaktion(p.k.roh, () => {
      const zeilen = zeilenDerPerson(p.k.roh, p.person);
      for (const [s, wert] of Object.entries(werte) as [string, unknown][]) {
        if (!istPersonEinstellung(s) || !gueltigerWert(s, wert) || !einstellungImFach(s, p.k.fach, p.rolle)) continue;
        upsert(p.k.roh, p.person, s, zeile(zeilen, s, p.k.fach) ? p.k.fach : ALLE, wert, jetzt);
      }
    });
  }).wirksam;
}

/**
 * Gesehene Tour (PUT /api/me/tours-seen) auf der Konto-Ebene merken: nur Lehrkräfte, nur Touren ohne Fach-Kennung. Liefert die Liste für alle Fächer,
 * oder null ohne Zuordnung, mit Schaltern aus bzw. Sperre (dann mit Zuordnung nur mitgeschrieben, siehe Kopf) oder für Kinder.
 */
export function merkeKontoTour(db: DatabaseSync, userId: string, id: string, env: Umgebung = process.env, jetzt = new Date().toISOString()): string[] | null {
  return schreibeMit(db, userId, env, (p): string[] | null => {
    if (p.rolle !== "teacher") return null;
    return inTransaktion(p.k.roh, () => {
      const liste = tourenAusText(eine<{ wert: string | null }>(p.k.roh, "SELECT wert FROM konto__person_einstellung WHERE person_id = ? AND schluessel = ? AND fach = ''", p.person, TOUREN)?.wert);
      if (!istFachTour(id, env) && !liste.includes(id)) {
        liste.push(id);
        upsert(p.k.roh, p.person, TOUREN, ALLE, JSON.stringify(liste), jetzt);
      }
      return liste;
    });
  }).ergebnis;
}

/** Zusammenführen (operationen.ts): Touren beider Personen in die Zeile der Zielperson, vor dem Umhängen der übrigen Zeilen. In der Transaktion des Aufrufers. */
export function vereinigeTouren(roh: KontoRoh, ziel: string, weg: string, jetzt = new Date().toISOString()): void {
  const liste = (p: string) => tourenAusText(eine<{ wert: string | null }>(roh, "SELECT wert FROM konto__person_einstellung WHERE person_id = ? AND schluessel = ? AND fach = ''", p, TOUREN)?.wert);
  const b = liste(weg);
  if (!b.length) return;
  upsert(roh, ziel, TOUREN, ALLE, JSON.stringify(vereinigt(liste(ziel), b)), jetzt);
  schreibe(roh, "DELETE FROM konto__person_einstellung WHERE person_id = ? AND schluessel = ?", weg, TOUREN);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Erstbefüllung

/** Antwort der internen Route eines Fachs (GET /api/konto/intern/verwaltung/prefs-der-person) */
export interface PrefsDerPerson { fach: string; prefs: FachPrefs | null }

/** laufende Erstbefüllung je Person: GET /api/me und GET /api/me/prefs beim Laden fragen die Fächer nur einmal */
const laufend = new Map<string, Promise<boolean>>();
/** Fehlschläge der Erstbefüllung je Person in diesem Prozess: Anzahl und frühester nächster Versuch */
const fehlversuche = new Map<string, { anzahl: number; ab: number }>();
export const WARTEN_NACH_FEHLER_MS = 10 * 60_000;
export const MAX_FEHLVERSUCHE = 3;

/** Antwort eines Fachs lesen: nur gültige Werte; null bei Unlesbarem */
function liesAntwort(fach: string, body: Record<string, unknown> | null): FachPrefs | null | "fehler" {
  if (!body || body.fach !== fach) return "fehler";
  const p = body.prefs as Record<string, unknown> | null | undefined;
  if (p === null) return null;
  if (!p || typeof p !== "object") return "fehler";
  const werte: Partial<Record<PersonEinstellung, string>> = {};
  const roh = (p.werte ?? {}) as Record<string, unknown>;
  for (const s of PERSON_EINSTELLUNGEN) if (gueltigerWert(s, roh[s])) werte[s] = roh[s] as string;
  const touren = Array.isArray(p.touren) ? tourenAusText(JSON.stringify(p.touren)) : [];
  return { werte, touren, updatedAt: typeof p.updatedAt === "string" && p.updatedAt.length <= 40 ? p.updatedAt : null };
}

/** Reine Regel: je Einstellung der Wert aus dem zuletzt geänderten user_prefs, das ihn hat; Touren vereinigt (ohne Fach-Kennung) */
export function ersteWerte(quellen: readonly FachPrefs[], env: Umgebung = process.env): { werte: Partial<Record<PersonEinstellung, string>>; touren: string[] } {
  const sortiert = [...quellen].sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
  const werte: Partial<Record<PersonEinstellung, string>> = {};
  for (const s of PERSON_EINSTELLUNGEN) {
    const treffer = sortiert.find((q) => q.werte[s] !== undefined);
    if (treffer) werte[s] = treffer.werte[s]!;
  }
  const touren = [...new Set(quellen.flatMap((q) => q.touren))].filter((id) => !istFachTour(id, env)).sort();
  return { werte, touren };
}

/** Je Einstellung die Quelle mit dem jüngsten user_prefs, die einen Wert hat (null ohne) */
const juengste = (quellen: readonly FachPrefs[], s: PersonEinstellung): FachPrefs | null =>
  [...quellen].sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "")).find((q) => q.werte[s] !== undefined) ?? null;

/**
 * Erstbefüllung beim ersten Lesen (GET /api/me, GET /api/me/prefs): liest user_prefs dieses Fachs direkt und die der anderen Fächer der Person über das
 * Tor, schreibt je Einstellung den jüngsten Wert in die Zeile für alle Fächer (nur, wo noch keine steht; nach konten-import auch über ältere Zeilen,
 * siehe Kopf) und die Merkzeile. Antwortet ein Fach nicht, bleibt alles ungeschrieben (der nächste Aufruf versucht es neu). Gleichzeitige Aufrufe für
 * dieselbe Person teilen sich einen Lauf. Wirft nie; liefert, ob die Befüllung jetzt erledigt ist.
 */
export async function erstbefuellung(db: DatabaseSync, userId: string, opt: { env?: Umgebung; tor?: FachTor; jetzt?: number } = {}): Promise<boolean> {
  const env = opt.env ?? process.env;
  let p: EinstellungsPerson | null;
  try {
    p = einstellungsPerson(db, userId, env);
  } catch (fehler) {
    console.error(`[konto] Erstbefüllung der Einstellungen nicht möglich: ${(fehler as Error).message}`);
    return false;
  }
  if (!p) return false;
  const schon = laufend.get(p.person);
  if (schon) return schon;
  const lauf = befuelle(db, p, env, opt).finally(() => laufend.delete(p.person));
  laufend.set(p.person, lauf);
  return lauf;
}

async function befuelle(db: DatabaseSync, p: EinstellungsPerson, env: Umgebung, opt: { tor?: FachTor; jetzt?: number }): Promise<boolean> {
  const userId = p.userId;
  try {
    const merk = (m: string) => !!eine(p.k.roh, "SELECT 1 AS x FROM konto__person_einstellung WHERE person_id = ? AND schluessel = ? AND fach = ''", p.person, m);
    // jedes Mal aus der Tabelle, nicht aus einem Merker des Prozesses: Zusammenführen (Werkzeug oder anderes Fach) löscht die Merkzeile
    if (merk(ERSTBEFUELLT)) return true;
    const jetztMs = opt.jetzt ?? Date.now();
    const fehler = fehlversuche.get(p.person);
    if (fehler && jetztMs < fehler.ab) return false;
    // nach MAX_FEHLVERSUCHE Fehlschlägen ohne die Fächer befüllen, die nicht antworten
    const ohneFehlende = !!fehler && fehler.anzahl >= MAX_FEHLVERSUCHE;
    const quellen: (FachPrefs & { fach: string })[] = [];
    const eigene = liesFachPrefs(db, userId);
    if (eigene) quellen.push({ ...eigene, fach: p.k.fach });
    const andere = wirksameFaecher(p.k, p.person, env).map((f) => f.fach).filter((f) => f !== p.k.fach && FACH.test(f));
    if (andere.length) {
      const tor = opt.tor ?? verwaltungsTor({ eigenesFach: p.k.fach, eigeneRouten: null, env });
      const antworten = await Promise.all(andere.map(async (fach) => {
        const beleg = bildeVerwaltungsBeleg({ person: p.person, art: "prefs", ziel: fach }, env, opt.jetzt);
        if (!beleg) return { fach, a: "fehler" as const };
        const r = await tor(fach, { methode: "GET", pfad: "/prefs-der-person", header: { [BELEG_KOPF]: beleg, [PERSON_KOPF]: p.person, [ART_KOPF]: "prefs" }, fristMs: TEILFRIST_MS });
        return { fach, a: r.ok ? liesAntwort(fach, r.body) : ("fehler" as const) };
      }));
      if (antworten.some((x) => x.a === "fehler") && !ohneFehlende) {
        fehlversuche.set(p.person, { anzahl: (fehler?.anzahl ?? 0) + 1, ab: jetztMs + WARTEN_NACH_FEHLER_MS });
        return false;
      }
      for (const { fach, a } of antworten) if (a && a !== "fehler") quellen.push({ ...a, fach });
    }
    const erst = ersteWerte(quellen, env);
    const jetzt = new Date(jetztMs).toISOString();
    // in der Zwischenzeit kann die Person gesperrt worden sein: dann nichts schreiben
    if (!einstellungsPerson(db, userId, env)) return false;
    inTransaktion(p.k.roh, () => {
      const nachImport = merk(NACH_IMPORT);
      const vorhanden = alle<{ schluessel: string; fach: string; updated_at: string }>(p.k.roh, "SELECT schluessel, fach, updated_at FROM konto__person_einstellung WHERE person_id = ?", p.person);
      const stand = (s: string, fach: string) => vorhanden.find((z) => z.schluessel === s && z.fach === fach);
      for (const s of PERSON_EINSTELLUNGEN) {
        if (nachImport) {
          // Zeilen aus der Exportdatei: ein jüngeres user_prefs des Fachs gewinnt (die Wahl ging bis zum Import nur dorthin)
          for (const q of quellen) {
            const z = stand(s, q.fach);
            if (z && q.werte[s] !== undefined && (q.updatedAt ?? "") > z.updated_at) upsert(p.k.roh, p.person, s, q.fach, q.werte[s]!, jetzt);
          }
          const q = juengste(quellen.filter((x) => !stand(s, x.fach)), s);
          const z = stand(s, ALLE);
          if (q && z && (q.updatedAt ?? "") > z.updated_at) upsert(p.k.roh, p.person, s, ALLE, q.werte[s]!, jetzt);
        }
        const wert = erst.werte[s];
        if (wert !== undefined) schreibe(p.k.roh, "INSERT OR IGNORE INTO konto__person_einstellung (person_id, schluessel, fach, wert, updated_at) VALUES (?, ?, '', ?, ?)", p.person, s, wert, jetzt);
      }
      if (p.rolle === "teacher" || faecherMitRolle(p.k.roh, p.person, env).some((f) => f.rolle === "teacher")) {
        const touren = vereinigt(tourenAusText(eine<{ wert: string | null }>(p.k.roh, "SELECT wert FROM konto__person_einstellung WHERE person_id = ? AND schluessel = ? AND fach = ''", p.person, TOUREN)?.wert), erst.touren);
        if (touren.length) upsert(p.k.roh, p.person, TOUREN, ALLE, JSON.stringify(touren), jetzt);
      }
      schreibe(p.k.roh, "DELETE FROM konto__person_einstellung WHERE person_id = ? AND schluessel = ? AND fach = ''", p.person, NACH_IMPORT);
      schreibe(p.k.roh, "INSERT OR IGNORE INTO konto__person_einstellung (person_id, schluessel, fach, wert, updated_at) VALUES (?, ?, '', ?, ?)", p.person, ERSTBEFUELLT, jetzt, jetzt);
    });
    fehlversuche.delete(p.person);
    return true;
  } catch (fehler) {
    console.error(`[konto] Erstbefüllung der Einstellungen nicht möglich: ${(fehler as Error).message}`);
    return false;
  }
}

/** Nur für Tests: Merker der Erstbefüllung leeren */
export function vergissErstbefuellung(): void {
  fehlversuche.clear();
  laufend.clear();
}

/**
 * Zusammenführen (operationen.ts), in der Transaktion des Aufrufers, vor dem Umhängen der Zeilen: Ist die weggeführte Person noch nicht erstbefüllt,
 * die Zielperson aber schon, fällt die Merkzeile der Zielperson weg. Sonst flössen user_prefs aus Fächern, die nur die weggeführte Person hatte, nie in
 * die Zeilen für alle Fächer ein. Die nächste Erstbefüllung füllt nur Einstellungen ohne Zeile (INSERT OR IGNORE), vorhandene Werte bleiben.
 * Die Erstbefüllung liest die Merkzeile bei jedem Aufruf aus der Tabelle, das Löschen wirkt also sofort in allen Fächern, auch aus dem Werkzeug
 * (konten-zusammenfuehren). Nur die Wartezeit nach einem Fehlschlag merkt sich jeder Prozess selbst; sie wird hier für diesen Prozess geleert.
 */
export function erstbefuellungNachZusammenfuehren(roh: KontoRoh, ziel: string, weg: string): void {
  const merk = (p: string) => !!eine(roh, "SELECT 1 AS x FROM konto__person_einstellung WHERE person_id = ? AND schluessel = ? AND fach = ''", p, ERSTBEFUELLT);
  if (merk(weg) || !merk(ziel)) return;
  schreibe(roh, "DELETE FROM konto__person_einstellung WHERE person_id = ? AND schluessel = ? AND fach = ''", ziel, ERSTBEFUELLT);
  fehlversuche.delete(ziel);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// „Mein Konto“

/** Wirksamer Wert im Fach (Zeile des Fachs, alle Fächer, user_prefs, Standard) */
function imFach(zeilen: readonly EinstellungsZeile[], s: PersonEinstellung, fach: string, fachWert: string | undefined): string {
  return gueltig(s, zeile(zeilen, s, fach)) ?? gueltig(s, zeile(zeilen, s, ALLE)) ?? fachWert ?? STANDARD_DER_EINSTELLUNG[s];
}

/**
 * Stand für „Mein Konto“ (GET /api/konto/einstellungen): Fächer der Person mit Konto-Sitzung, je Einstellung der Wert für alle Fächer, die Abweichungen
 * und die wirksamen Werte in diesem Fach. Null ohne Zuordnung oder mit Schaltern aus. Wirft bei einem Fehler.
 */
export function kontoEinstellungsLage(db: DatabaseSync, userId: string, env: Umgebung = process.env): KontoEinstellungen | null {
  const p = einstellungsPerson(db, userId, env);
  if (!p) return null;
  const faecher = wirksameFaecher(p.k, p.person, env);
  const ohneKonto = faecherMitRolle(p.k.roh, p.person, env).filter((f) => !faecher.some((x) => x.fach === f.fach));
  const zeilen = zeilenDerPerson(p.k.roh, p.person);
  const eigene = liesFachPrefs(db, userId)?.werte ?? {};
  const lage: KontoEinstellungen = {
    faecher: faecher.map((f) => ({ fach: f.fach, name: fachName(f.fach), hier: f.fach === p.k.fach })),
    ohneKonto: ohneKonto.map((f) => ({ fach: f.fach, name: fachName(f.fach) })),
    zeilen: [],
    hier: { werte: {}, global: [] },
  };
  for (const s of PERSON_EINSTELLUNGEN) {
    const mitFach = faecher.filter((f) => einstellungImFach(s, f.fach, f.rolle));
    if (!mitFach.length) continue;
    const namen = NAMEN_DER_WERTE[s];
    lage.zeilen.push({
      schluessel: s,
      label: NAME_DER_EINSTELLUNG[s],
      werte: WERTE_DER_EINSTELLUNG[s].map((value) => ({ value, label: namen[value] ?? value })),
      alle: gueltig(s, zeile(zeilen, s, ALLE)),
      // wirksamer Wert im antwortenden Fach (eine Abweichung dieses Fachs zählt mit), sonst der Standard
      standard: einstellungImFach(s, p.k.fach, p.rolle) ? imFach(zeilen, s, p.k.fach, eigene[s]) : STANDARD_DER_EINSTELLUNG[s],
      faecher: Object.fromEntries(faecher.map((f) => [f.fach, einstellungImFach(s, f.fach, f.rolle) ? (gueltig(s, zeile(zeilen, s, f.fach)) ?? "wie-alle") : null])),
    });
    if (einstellungImFach(s, p.k.fach, p.rolle)) {
      lage.hier.werte[s] = imFach(zeilen, s, p.k.fach, eigene[s]);
      if (!zeile(zeilen, s, p.k.fach) && mitFach.length > 1) lage.hier.global.push(s);
    }
  }
  return lage;
}

export class EinstellungFehler extends Error {
  constructor(readonly status: 400 | 403, text: string) { super(text); }
}

/**
 * Einstellung in „Mein Konto“ setzen (PUT /api/konto/einstellungen): `fach` null = alle Fächer. „wie-alle“ entfernt die Zeile (für alle Fächer: zurück zur
 * Einstellung in den Fächern). Ein Fach nur, wenn es zur Person gehört, Konto-Sitzungen annimmt und die Einstellung dort gibt. Schreibt den neuen wirksamen
 * Wert in user_prefs dieses Fachs mit (Rückfall), die anderen Fächer übernehmen ihn beim nächsten Lesen. false ohne Zuordnung oder mit Schaltern aus.
 */
export function setzeKontoEinstellung(db: DatabaseSync, userId: string, s: unknown, fach: unknown, wert: unknown, env: Umgebung = process.env, jetzt = new Date().toISOString()): boolean {
  if (!istPersonEinstellung(s)) throw new EinstellungFehler(400, "Diese Einstellung gibt es nicht.");
  if (fach !== null && (typeof fach !== "string" || !FACH.test(fach))) throw new EinstellungFehler(400, "Unbekanntes Fach.");
  if (wert !== "wie-alle" && !gueltigerWert(s, wert)) throw new EinstellungFehler(400, "Ungültiger Wert.");
  const p = einstellungsPerson(db, userId, env);
  if (!p) return false;
  const faecher = wirksameFaecher(p.k, p.person, env);
  if (fach !== null) {
    const f = faecher.find((x) => x.fach === fach);
    if (!f) throw new EinstellungFehler(403, "Dieses Fach gehört nicht zu deinem Konto.");
    if (!einstellungImFach(s, fach, f.rolle)) throw new EinstellungFehler(400, "Diese Einstellung gibt es in diesem Fach nicht.");
  } else if (!faecher.some((f) => einstellungImFach(s, f.fach, f.rolle))) {
    // für alle Fächer nur, wenn es die Einstellung in mindestens einem Fach der Person (mit ihrer Rolle dort) gibt: sonst entstünden tote Zeilen
    throw new EinstellungFehler(400, "Diese Einstellung gibt es in deinen Fächern nicht.");
  }
  const ziel = fach ?? ALLE;
  inTransaktion(p.k.roh, () => {
    if (wert === "wie-alle") schreibe(p.k.roh, "DELETE FROM konto__person_einstellung WHERE person_id = ? AND schluessel = ? AND fach = ?", p.person, s, ziel);
    else upsert(p.k.roh, p.person, s, ziel, wert as string, jetzt);
  });
  // user_prefs dieses Fachs mitschreiben, wenn es die Spalte gibt (Rückfall und Rückweg)
  if (einstellungImFach(s, p.k.fach, p.rolle) && fachPrefsSpalten(db).has(s)) {
    const zeilen = zeilenDerPerson(p.k.roh, p.person);
    const neu = gueltig(s, zeile(zeilen, s, p.k.fach)) ?? gueltig(s, zeile(zeilen, s, ALLE));
    if (neu !== null) {
      db.prepare("INSERT INTO user_prefs (user_id, updated_at) VALUES (?, ?) ON CONFLICT(user_id) DO NOTHING").run(userId, jetzt);
      db.prepare(`UPDATE user_prefs SET ${s} = ?, updated_at = ? WHERE user_id = ?`).run(neu, jetzt, userId);
    }
  }
  return true;
}
