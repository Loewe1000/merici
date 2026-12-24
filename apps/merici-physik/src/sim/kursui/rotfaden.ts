// Reine Logik (ohne React) für den roten Faden eines Kurses: Was ist geschafft, was steht am Ende eines Kapitels, wohin führt „Selbst messen“
// und welche Fragen kommen beim Wiederholen. Getestet in ../kurse.selftest.ts.
import { istErklaer, istVersuch, pflichtLevel, type Auswahl, type KursKapitel } from "../kern/kurs";
import type { KursStand } from "./fortschritt";

export const kapitelGeschafft = (kapitel: KursKapitel, stand: KursStand): boolean => kapitel.level.length > 0 && pflichtLevel(kapitel.level).every((l) => stand[l.id]?.geschafft);

/** Kapitel, die für die Antwort auf die Leitfrage nötig sind: alle ohne „eA“ (gibt es nur eA-Kapitel, alle) */
const pflichtKapitel = (kapitel: KursKapitel[]): KursKapitel[] => {
  const g = kapitel.filter((k) => k.niveau !== "eA");
  return g.length ? g : kapitel;
};

/** Ist die Leitfrage beantwortet? Zusatz-Kapitel für erhöhtes Niveau braucht es dafür nicht */
export const kursGeschafft = (kapitel: KursKapitel[], stand: KursStand): boolean => kapitel.length > 0 && pflichtKapitel(kapitel).every((k) => kapitelGeschafft(k, stand));

export interface KapitelSchluss {
  fazit?: string;
  /** nach dem letzten Level des Kurses (und nach dem letzten Kapitel für alle) steht die Antwort auf die Leitfrage */
  antwort: boolean;
  naechste?: { frage: string; erhoeht: boolean };
}

/** Was nach diesem Level steht, wenn es das letzte Pflicht-Level seines Kapitels ist; sonst null. `kapitel`: alle Kapitel des Kurses */
export function kapitelSchluss(kapitel: KursKapitel[], levelId: string): KapitelSchluss | null {
  const i = kapitel.findIndex((k) => pflichtLevel(k.level).at(-1)?.id === levelId);
  if (i < 0) return null;
  const k = kapitel[i]!;
  const nach = kapitel[i + 1];
  return {
    ...(k.fazit ? { fazit: k.fazit } : {}),
    antwort: !nach || k === pflichtKapitel(kapitel).at(-1),
    ...(nach?.frage ? { naechste: { frage: nach.frage, erhoeht: nach.niveau === "eA" } } : {}),
  };
}

/** Erstes Level mit Messauftrag */
export const ersterMessauftrag = (kapitel: KursKapitel[]): string | null => kapitel.flatMap((k) => k.level).find((l) => istVersuch(l) && l.messauftrag)?.id ?? null;

export interface WiederholFrage {
  /** eindeutig je Kurs */
  key: string;
  kapitelId: string;
  levelId: string;
  levelTitel: string;
  frage: Auswahl;
}

/** Alle Fragen zum Selbsttest: Abschlussfragen der Erklär-Level und Verständnisfragen der Versuchs-Level */
export function wiederholFragen(kapitel: KursKapitel[]): WiederholFrage[] {
  return kapitel.flatMap((k) => k.level.flatMap((l) => (istErklaer(l) ? l.fragen : istVersuch(l) && l.verstaendnis ? [l.verstaendnis] : [])
    .map((frage, i) => ({ key: `${l.id}:${i}`, kapitelId: k.id, levelId: l.id, levelTitel: l.titel, frage }))));
}

/** Reihenfolge der Antworten: feste Mischung aus einer Saat (id oder Fragetext). Eintrag = ursprünglicher Index */
export function mischung(anzahl: number, saat: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < saat.length; i++) { h ^= saat.charCodeAt(i); h = Math.imul(h, 16777619); }
  const zufall = () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const reihe = Array.from({ length: anzahl }, (_, i) => i);
  for (let i = anzahl - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [reihe[i], reihe[j]] = [reihe[j]!, reihe[i]!]; }
  return reihe;
}

/** Fragen eines Durchgangs (Indizes in den Vorrat): gemischt, in einem Durchgang keine doppelt, und erst wenn alle dran waren, kommt eine wieder */
export function frageRunde(anzahl: number, saat: string, runde: number, groesse = 5): number[] {
  const n = Math.min(groesse, anzahl);
  if (n <= 0) return [];
  let topf: number[] = [];
  let zug: number[] = [];
  let neu = 0;
  for (let r = 0; r <= runde; r++) {
    zug = topf.splice(0, n);
    if (zug.length < n) {
      // Vorrat leer: neu mischen; was in diesem Durchgang schon dran ist, kommt ans Ende
      const frisch = mischung(anzahl, `${saat}:${neu++}`);
      const vorn = frisch.filter((i) => !zug.includes(i));
      const fehlt = vorn.splice(0, n - zug.length);
      topf = [...vorn, ...frisch.filter((i) => zug.includes(i))];
      zug = [...zug, ...fehlt];
    }
  }
  return zug;
}

/** Wörter eines Textes; eine Formel $…$ zählt als ein Wort */
export const woerter = (text: string): number => text.replace(/\$[^$]*\$/g, "x").split(/\s+/).filter(Boolean).length;
