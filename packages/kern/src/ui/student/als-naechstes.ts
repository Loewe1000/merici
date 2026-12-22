// Zeile „Als Nächstes“ der Startseite (alle Fächer): Welche offene Hausaufgabe steht dort?
// 1. Termin heute oder vorbei, sonst 2. Termin morgen (nächster Kalendertag), sonst 3. angefangen. Je Gruppe die früheste.

export interface NaechstesAngaben {
  /** Termin (JJJJ-MM-TT), null = ohne Termin */
  due: string | null;
  /** Runde begonnen, aber noch nicht erledigt */
  angefangen: boolean;
}

function morgenVon(heute: string): string {
  const [y, m, d] = heute.split("-").map(Number);
  const date = new Date(y!, m! - 1, d! + 1, 12);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
}

/** `offen`: nur nicht erledigte Hausaufgaben; `heute` als JJJJ-MM-TT. null = keine Zeile. */
export function alsNaechstes<T>(offen: readonly T[], angaben: (item: T) => NaechstesAngaben, heute: string): T | null {
  const morgen = morgenVon(heute);
  const liste = offen.map((item) => ({ item, ...angaben(item) })).sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  const treffer = liste.find((x) => !!x.due && x.due <= heute)
    ?? liste.find((x) => x.due === morgen)
    ?? liste.find((x) => x.angefangen);
  return treffer ? treffer.item : null;
}
