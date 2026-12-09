// Sammlung ohne eigene Seite: Jedes Abzeichen schaltet ein Detail der Spielszene frei (anderer Himmel, anderes Kostüm, anderes
// Boot, andere Lok, anderer Vorhang). Diese Datei liest nur die Abzeichen (abzeichen.ts) und sagt, was freigeschaltet ist.
// Die Szene des Spiels entscheidet, wie das Detail aussieht; hier stehen nur Id und Name. Kein eigener Speicher, kein Server.
import { ABZEICHEN_STUFEN, abzeichenStufen, type AbzeichenSpeicher, type AbzeichenStufe } from "./abzeichen";

export interface Freischaltung {
  spielId: string;
  stufe: AbzeichenStufe;
  /** Id des Details, z. B. "notenfang:2" (die Szene wählt danach ihr Aussehen) */
  id: string;
  /** Name für die Endkarte („Neu freigeschaltet: Abendhimmel“) */
  name: string;
}

/** Namen der drei Freischaltungen je Spiel (Stufe 1, 2, 3); jedes Spiel meldet seine an */
const NAMEN: Record<string, readonly [string, string, string]> = {};

export function registriereSammlung(spielId: string, namen: readonly [string, string, string]): void {
  NAMEN[spielId] = namen;
}

export const freischaltungId = (spielId: string, stufe: number): string => `${spielId}:${stufe}`;

/** Freischaltungen aus einer Menge von Abzeichen-Stufen (ohne angemeldete Namen: nichts) */
export function freischaltungenAus(spielId: string, stufen: readonly number[]): Freischaltung[] {
  const namen = NAMEN[spielId];
  if (!namen) return [];
  return ABZEICHEN_STUFEN.filter((stufe) => stufen.includes(stufe)).map((stufe) => ({ spielId, stufe, id: freischaltungId(spielId, stufe), name: namen[stufe - 1] }));
}

/** Freischaltungen der Person in diesem Spiel (gelesen aus den Abzeichen) */
export function freischaltungen(userId: string | null, spielId: string, speicher?: AbzeichenSpeicher | null): Freischaltung[] {
  return freischaltungenAus(spielId, speicher === undefined ? abzeichenStufen(userId, spielId) : abzeichenStufen(userId, spielId, speicher));
}

/** Was nach dem neuen Abzeichen dazugekommen ist („Neu freigeschaltet“ der Endkarte) */
export function neueFreischaltungen(vorher: readonly Freischaltung[], nachher: readonly Freischaltung[]): Freischaltung[] {
  const alt = new Set(vorher.map((f) => f.id));
  return nachher.filter((f) => !alt.has(f.id));
}

/** Ist das Detail freigeschaltet? (für die Szene) */
export const istFrei = (liste: readonly Freischaltung[], stufe: number): boolean => liste.some((f) => f.stufe === stufe);
