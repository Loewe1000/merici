/**
 * Welle 3, Brailleschrift: Rückmeldungen für „Welche Punkte sind das?“ (Zellen den Punktnummern zuordnen) und für den
 * Lückentext „Wie viele Muster hat eine Zelle?“. Ob eine Antwort richtig ist, entscheiden pruefen.ts. Die Funktionen
 * ersetzen nur Fehlercode und Hinweis einer falschen Antwort.
 */
import type { AufgabeB, AufgabeZ, Pruefung } from "./aufgaben";
import { punktNummern, type BraillePunkte } from "./codes";
import { pruefeZ } from "./pruefen";

/** Die Kennungen der Übungen dieser Datei */
export const BRAILLE_NUMMERN_ZUORDNEN = "zc2-braille-nummern-zuordnen";
export const BRAILLE_MUSTER = "kodier-luecken-braille-muster";

/** „Punkte 1 4 5“ → [1, 4, 5] */
const nummernAus = (text: string): number[] => (text.match(/\d/g) ?? []).map(Number);

/** Die Nummern, die entstehen, wenn man Reihe für Reihe zählt (links oben 1, rechts oben 2, links Mitte 3 …) */
export const nummernReiheFuerReihe = (zelle: BraillePunkte): number[] => zelle.flatMap((p, i) => (p ? [i + 1] : []));

const gleichListe = (x: readonly number[], y: readonly number[]) => x.length === y.length && x.every((n, i) => n === y[i]);

/** Z (Welche Punkte sind das?): erkennt Reihe-für-Reihe-Zählen und falsche Punktzahl. */
export function pruefeBrailleNummernZuordnen(a: AufgabeZ, paare: Readonly<Record<string, string>>): Pruefung {
  const roh = pruefeZ(a, paare);
  if (roh.richtig || roh.fehlercode !== "paar-falsch") return roh;
  const falsche = a.links.filter((k) => paare[k.id] !== a.loesung[k.id]);
  const gewaehlt = (id: string) => {
    const anzeige = a.rechts.find((r) => r.id === paare[id])?.anzeige;
    return anzeige?.art === "text" ? nummernAus(anzeige.text) : [];
  };
  const zelle = (k: (typeof a.links)[number]): BraillePunkte | undefined =>
    k.anzeige.art === "braille" && k.anzeige.folge.length === 1 ? k.anzeige.folge[0] : undefined;
  const richtige = a.links.length - falsche.length;
  const stand = `${richtige} von ${a.links.length} Zuordnungen stimmen.`;
  if (falsche.every((k) => { const z = zelle(k); return z && gleichListe(gewaehlt(k.id), nummernReiheFuerReihe(z)); }))
    return {
      richtig: false,
      fehlercode: "braille-nummern-zeilenweise",
      hinweis: `${stand} Die Nummern laufen nicht Reihe für Reihe. Zähle zuerst die linke Spalte von oben nach unten, dann die rechte.`,
    };
  if (falsche.every((k) => { const z = zelle(k); return z && gewaehlt(k.id).length !== punktNummern(z).length; }))
    return {
      richtig: false,
      fehlercode: "braille-punktzahl-falsch",
      hinweis: `${stand} Bei einer Zuordnung stimmt schon die Zahl der erhöhten Punkte nicht. Zähle sie bei jeder Zelle nach.`,
    };
  return roh;
}

/** B (Wie viele Muster hat eine Zelle?): typische Denkfehler der vier Lücken. Lücke 1 Punktzahl, 2 Möglichkeiten, 3 Muster, 4 Zeichen. */
export function pruefeBrailleMuster(a: AufgabeB, antworten: readonly string[], basis: Pruefung): Pruefung {
  if (a.id !== BRAILLE_MUSTER || basis.richtig || basis.fehlercode === "unvollstaendig") return basis;
  const n = Number(a.loesung[0]);
  const ist = antworten.map(Number);
  const falsch = (fehlercode: string, hinweis: string): Pruefung => ({ richtig: false, fehlercode, hinweis });
  if (ist[2] !== Number(a.loesung[2])) {
    if (ist[2] === n * n) return falsch("quadriert", `Lücke 3: Ein Punkt hat nur 2 Möglichkeiten, nicht ${n}. Verdopple Punkt für Punkt.`);
    if (ist[2] === 2 * n) return falsch("mal-statt-hoch", `Lücke 3: Nicht 2 mal ${n}. Jeder Punkt verdoppelt die Zahl der Muster, einer nach dem anderen.`);
    if (ist[2] === Number(a.loesung[2]) / 2) return falsch("einmal-zu-selten", "Lücke 3: Du hast einmal zu selten verdoppelt. Zähle die Zweien noch einmal.");
    if (ist[2] === Number(a.loesung[2]) * 2) return falsch("einmal-zu-oft", "Lücke 3: Du hast einmal zu oft verdoppelt. Zähle die Zweien noch einmal.");
  }
  if (ist[3] === Number(a.loesung[2]) && ist[2] === Number(a.loesung[2]))
    return falsch("braille-leer-mitgezaehlt", "Lücke 4: Das Muster ohne erhöhten Punkt ist das Leerzeichen. Es hat keinen erhöhten Punkt und fehlt in dieser Zahl.");
  if (ist[3] === Number(a.loesung[2]) + 1 || ist[3] === Number(a.loesung[2]) - 2)
    return falsch("eins-zu-viel", "Lücke 4: Nimm von allen Mustern genau eines weg, das ohne erhöhten Punkt.");
  if (ist[1] !== Number(a.loesung[1]))
    return falsch("braille-zwei-moeglichkeiten", "Lücke 2: Ein einzelner Punkt ist erhöht oder flach. Wie viele Möglichkeiten sind das?");
  return basis;
}
