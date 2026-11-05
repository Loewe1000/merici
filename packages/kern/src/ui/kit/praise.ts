// Kurzes Lob bei richtiger Lösung: abwechselnd, nie zweimal hintereinander gleich (kein Personen-Lob).
export const PRAISE = ["Stimmt.", "Genau.", "Richtig.", "Passt."];

/** nächstes Lob; `last` merkt sich die Wahl der letzten Runde */
export function nextPraise(last: { current: number }): string {
  let pick = Math.floor(Math.random() * PRAISE.length);
  if (pick === last.current) pick = (pick + 1) % PRAISE.length;
  last.current = pick;
  return PRAISE[pick];
}
