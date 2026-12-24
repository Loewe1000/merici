// Crypto-Castle: Bereiche und Themen im Fenster der Lehrkraft an- und abwählen. Ohne die Aufgabenliste, damit sie nicht mit in den Browser muss.
import type { BurgTeil, BurgThema, BurgWahl } from "./stand.ts";

/** An: mit allem, was das Thema braucht. Aus: ohne alles, was darauf aufbaut */
export function schalteThema(alle: readonly BurgThema[], gewaehlt: readonly string[], id: string, an: boolean): string[] {
  const menge = new Set(gewaehlt), offen = [id];
  for (let jetzt = offen.pop(); jetzt; jetzt = offen.pop()) {
    if (an) menge.add(jetzt); else menge.delete(jetzt);
    offen.push(...(an ? alle.find((t) => t.id === jetzt)?.braucht ?? [] : alle.filter((t) => t.braucht?.includes(jetzt!)).map((t) => t.id)).filter((x) => menge.has(x) !== an));
  }
  return [...menge];
}

export const teilVon = (themaId: string) => themaId[0] as BurgTeil;
/** Turm, Burghof und Gruft, soweit sie dabei sind */
export const teileVon = (themen: readonly string[]): BurgTeil[] => (["c", "s", "a"] as const).filter((teil) => themen.some((id) => teilVon(id) === teil));

/** Turm, Burghof oder Gruft an- (mit den Themen zurueck) oder abwählen. Die Schatzhöhle stellt Aufgaben aus allen Bereichen, die dabei sind. */
export function schalteBereich(wahl: BurgWahl, teil: BurgTeil, an: boolean, zurueck: readonly string[]): BurgWahl {
  const themen = [...wahl.themen.filter((id) => teilVon(id) !== teil), ...(an ? zurueck.filter((id) => teilVon(id) === teil) : [])];
  return { themen, hoehle: wahl.hoehle.length ? teileVon(themen) : [] };
}
export const schalteHoehle = (wahl: BurgWahl, an: boolean): BurgWahl => ({ ...wahl, hoehle: an ? teileVon(wahl.themen) : [] });
