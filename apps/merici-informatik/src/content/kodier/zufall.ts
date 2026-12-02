/**
 * Kleiner Zufallsgenerator mit Seed (mulberry32). Jede Aufgabe der Codierwerkstatt entsteht aus einem Seed:
 * Dieselbe Zahl liefert im Browser und auf dem Server dieselbe Aufgabe (docs/KODIERWELT.md, Prinzip 4).
 */
export interface Zufall {
  /** Gleichverteilt in [0, 1) */
  next(): number;
  /** Ganzzahl von `von` bis einschließlich `bis` */
  int(von: number, bis: number): number;
  pick<T>(liste: readonly T[]): T;
  /** Neue gemischte Liste (Fisher-Yates) */
  mischen<T>(liste: readonly T[]): T[];
  /** `anzahl` verschiedene Elemente */
  auswahl<T>(liste: readonly T[], anzahl: number): T[];
}

export function zufall(seed: number): Zufall {
  let a = seed >>> 0 || 0x9e3779b9;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (von: number, bis: number) => von + Math.floor(next() * (bis - von + 1));
  const pick = <T,>(liste: readonly T[]): T => liste[int(0, liste.length - 1)];
  const mischen = <T,>(liste: readonly T[]): T[] => {
    const kopie = [...liste];
    for (let i = kopie.length - 1; i > 0; i--) {
      const j = int(0, i);
      [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
    }
    return kopie;
  };
  const auswahl = <T,>(liste: readonly T[], anzahl: number): T[] => mischen(liste).slice(0, anzahl);
  return { next, int, pick, mischen, auswahl };
}
