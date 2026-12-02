// Gemeinsame Helfer für Generatoren mit Diagrammen (steigung-flaeche, diagramm-umwandeln): Achsenbeschriftung und Einheiten.
// Beschriftungen an den Achsen sind SVG-Text: Zeichen kursiv zwischen Dollarzeichen (svgName), Einheiten aufrecht und OHNE Schrägstrich
// (m·s⁻¹ statt m/s). Ein Bruch lässt sich im SVG-Text nicht setzen; in Aufgabentexten und Feldern steht die Einheit weiter als Bruch.
import { parseUnit } from "@schule/luecken/src/content/si";
import { achsenZeichen } from "./messreihe";

const HOCH: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const hochMinus = (n: string) => "⁻" + [...n].map((c) => HOCH[c] ?? c).join("");

/** "m/s" → "m·s⁻¹", "m/s²" → "m·s⁻²", "1/s" → "s⁻¹"; Einheiten ohne Schrägstrich bleiben */
export function achsenEinheit(einheit: string): string {
  const at = einheit.indexOf("/");
  if (at < 0) return einheit;
  const oben = einheit.slice(0, at).trim(), unten = einheit.slice(at + 1).trim().replace(/^\(|\)$/g, "");
  const m = /^([^²³⁴\d]+)([²³⁴]|\d)?$/u.exec(unten);
  if (!m) throw new Error(`diagramm: Nenner „${unten}“ nicht darstellbar`);
  const pot = m[2] ? ({ "²": "2", "³": "3", "⁴": "4" } as Record<string, string>)[m[2]] ?? m[2] : "1";
  const nenner = `${m[1]}${hochMinus(pot)}`;
  return oben === "1" ? nenner : `${oben}·${nenner}`;
}

/** Achsenname: „$t$ in s“, „$v$ in m·s⁻¹“ */
/** Index-Buchstaben (U_ind) fallen weg: Achsen tragen nur das Grundzeichen */
export const achsenName = (symbol: string, einheit: string) => `${achsenZeichen(symbol.replace(/_.*$/, ""))} in ${achsenEinheit(einheit)}`;

/** Faktor, mit dem ein Zahlenwert in a mal ein Zahlenwert in b zum Zahlenwert in der Einheit c wird (a · b = c); wirft, wenn die Dimensionen nicht passen */
export function produktFaktor(a: string, b: string, c: string, wo: string): number {
  const ua = parseUnit(a), ub = parseUnit(b), uc = parseUnit(c);
  if (!ua || !ub || !uc) throw new Error(`${wo}: Einheit „${[a, b, c].find((u) => !parseUnit(u))}“ unbekannt`);
  if (ua.d.some((v, i) => v + ub.d[i]! !== uc.d[i])) throw new Error(`${wo}: ${a} mal ${b} ergibt nicht ${c}`);
  return (ua.f * ub.f) / uc.f;
}
/** Faktor für a durch b gleich c */
export function quotientFaktor(a: string, b: string, c: string, wo: string): number {
  const ua = parseUnit(a), ub = parseUnit(b), uc = parseUnit(c);
  if (!ua || !ub || !uc) throw new Error(`${wo}: Einheit „${[a, b, c].find((u) => !parseUnit(u))}“ unbekannt`);
  if (ua.d.some((v, i) => v - ub.d[i]! !== uc.d[i])) throw new Error(`${wo}: ${a} durch ${b} ergibt nicht ${c}`);
  return ua.f / ub.f / uc.f;
}

/** Zahl ohne Gleitkommareste */
export const sauber = (v: number) => Number(v.toPrecision(10));
