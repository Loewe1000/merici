// Fehlerbuch der Spiele: zählt Fehler nach Schlüssel, jeder Eintrag bringt seinen Erklärsatz mit. Die Endkarte eines Spiels zeigt
// daraus „Das hast du dir gemerkt“ (die häufigsten Fehler). Rein, ohne Speicher: gilt nur für eine Runde.

export interface FehlerEintrag {
  schluessel: string;
  /** ein kurzer Satz, der das Richtige sagt (nicht die Lösung der einzelnen Aufgabe) */
  erklaerung: string;
  anzahl: number;
  /** Reihenfolge des ersten Fehlers (bei gleicher Anzahl zuerst) */
  zuerst: number;
}

export type Fehlerbuch = Readonly<Record<string, FehlerEintrag>>;

export const LEERES_FEHLERBUCH: Fehlerbuch = {};

/** Einen Fehler eintragen (neues Buch, das alte bleibt unverändert) */
export function fehlerEintragen(buch: Fehlerbuch, schluessel: string, erklaerung: string): Fehlerbuch {
  const alt = buch[schluessel];
  const zuerst = alt ? alt.zuerst : Object.keys(buch).length;
  return { ...buch, [schluessel]: { schluessel, erklaerung, anzahl: (alt?.anzahl ?? 0) + 1, zuerst } };
}

/** Die häufigsten Fehler, absteigend; bei Gleichstand der früher gemachte zuerst */
export function haeufigste(buch: Fehlerbuch, n = 3): FehlerEintrag[] {
  return Object.values(buch).sort((a, b) => b.anzahl - a.anzahl || a.zuerst - b.zuerst).slice(0, n);
}

export const fehlerSumme = (buch: Fehlerbuch): number => Object.values(buch).reduce((summe, e) => summe + e.anzahl, 0);
