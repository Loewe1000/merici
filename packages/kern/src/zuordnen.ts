/**
 * Prüflogik für Zuordnungsaufgaben („Zuordnen“: linke Karten zu rechten Karten), ohne Oberfläche.
 * Die Oberfläche steht in `ui/Zuordnen.tsx`. Beide Seiten kennen nur Karten-ids: Was auf den Karten steht, ist Sache der App.
 */

/** Ergebnis einer Prüfung: je linker Karte, ob ihr Paar stimmt */
export interface ZuordnungsErgebnis {
  /** alle linken Karten haben ein Paar */
  vollstaendig: boolean;
  /** alle Paare stimmen */
  richtig: boolean;
  /** linke Karten ohne Paar */
  fehlend: string[];
  /** je linke Karte (in der Reihenfolge der linken Karten): stimmt das gewählte Paar */
  stand: { links: string; richtig: boolean }[];
  /** linke Karten, deren Paar nicht stimmt (ohne die fehlenden) */
  falsch: string[];
}

/**
 * Prüft die Paare gegen die Lösung.
 * @param linksIds ids der linken Karten in gezeigter Reihenfolge
 * @param loesung linke id → rechte id
 * @param paare gewählte Paare (linke id → rechte id)
 */
export function pruefeZuordnung(linksIds: readonly string[], loesung: Readonly<Record<string, string>>, paare: Readonly<Record<string, string>>): ZuordnungsErgebnis {
  const fehlend = linksIds.filter((id) => !paare[id]);
  const stand = linksIds.map((id) => ({ links: id, richtig: paare[id] !== undefined && paare[id] === loesung[id] }));
  const falsch = stand.filter((s) => !s.richtig && paare[s.links] !== undefined).map((s) => s.links);
  return { vollstaendig: fehlend.length === 0, richtig: fehlend.length === 0 && falsch.length === 0, fehlend, stand, falsch };
}

/** Marke einer linken Karte (A, B, C …): Die Zuordnung steht als Buchstabe da, nie nur als Farbe */
export const ZUORDNUNGS_MARKEN = "ABCDEFGHIJKLMNOP";
export const zuordnungsMarke = (index: number) => ZUORDNUNGS_MARKEN[index] ?? String(index + 1);

/**
 * Prüft eine Lösung auf Wohlgeformtheit (für Selbsttests): jede linke Karte hat genau ein Paar, jede rechte Karte höchstens eins,
 * alle ids sind verschieden. Gibt die Befunde als Texte zurück (leer = in Ordnung).
 */
export function zuordnungsFehler(linksIds: readonly string[], rechtsIds: readonly string[], loesung: Readonly<Record<string, string>>): string[] {
  const out: string[] = [];
  if (new Set(linksIds).size !== linksIds.length) out.push("linke ids doppelt");
  if (new Set(rechtsIds).size !== rechtsIds.length) out.push("rechte ids doppelt");
  for (const l of linksIds) {
    if (!loesung[l]) out.push(`linke Karte ${l} ohne Lösung`);
    else if (!rechtsIds.includes(loesung[l])) out.push(`Lösung von ${l} verweist auf unbekannte rechte Karte`);
  }
  const ziele = linksIds.map((l) => loesung[l]).filter(Boolean);
  if (new Set(ziele).size !== ziele.length) out.push("zwei linke Karten haben dieselbe rechte Karte");
  return out;
}
