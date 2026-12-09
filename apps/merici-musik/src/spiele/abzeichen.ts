// Abzeichen der Spiele: je Spiel und Stufe eines, lokal im Browser, mit der Benutzer-ID im Schlüssel. Ein anderes Kind am selben
// Gerät sieht die Abzeichen des ersten nie; ohne angemeldete Person wird nichts gespeichert und nichts gezeigt.
// Der Stern (Server, game_results) ist davon unabhängig. Das Abzeichen ist die Belohnung auf diesem Gerät (sammlung.ts macht
// daraus Freischaltungen der Szene).

/** Das, was vom Speicher gebraucht wird (localStorage passt; im Test ein Ersatz) */
export interface AbzeichenSpeicher {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const ABZEICHEN_STUFEN = [1, 2, 3] as const;
export type AbzeichenStufe = (typeof ABZEICHEN_STUFEN)[number];

const PRAEFIX = "spiel-abzeichen";

/** Schlüssel: `spiel-abzeichen:<userId>:<spielId>:<stufe>` */
export const abzeichenSchluessel = (userId: string, spielId: string, stufe: number): string => `${PRAEFIX}:${userId}:${spielId}:${stufe}`;

function standardSpeicher(): AbzeichenSpeicher | null {
  try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; }
}

const gueltig = (stufe: number): stufe is AbzeichenStufe => stufe === 1 || stufe === 2 || stufe === 3;

/** Abzeichen setzen (nur mit angemeldeter Person); liefert true, wenn es neu ist */
export function abzeichenSetzen(userId: string | null, spielId: string, stufe: number, speicher: AbzeichenSpeicher | null = standardSpeicher(), jetzt: Date = new Date()): boolean {
  if (!userId || !spielId || !gueltig(stufe) || !speicher) return false;
  const key = abzeichenSchluessel(userId, spielId, stufe);
  try {
    if (speicher.getItem(key) !== null) return false;
    speicher.setItem(key, jetzt.toISOString().slice(0, 10));
    return true;
  } catch { return false; }
}

/** Stufen, für die die Person in diesem Spiel ein Abzeichen hat (leer ohne Person) */
export function abzeichenStufen(userId: string | null, spielId: string, speicher: AbzeichenSpeicher | null = standardSpeicher()): AbzeichenStufe[] {
  if (!userId || !spielId || !speicher) return [];
  try { return ABZEICHEN_STUFEN.filter((stufe) => speicher.getItem(abzeichenSchluessel(userId, spielId, stufe)) !== null); } catch { return []; }
}
