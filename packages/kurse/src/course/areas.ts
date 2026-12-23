/**
 * Die vier Bereiche des Kurses (docs/KURSARCHITEKTUR.md, Abschnitt 2) und die eine Stelle,
 * an der jedes Kapitel und jede Welt einem Bereich zugeordnet wird.
 *
 * - erarbeiten: Nutrottos Garten (kapitel-1 … kapitel-11), jedes Konzept wird hier eingeführt.
 * - anwenden:   Raketenflug, Zeichenschildkröte, Malroboter, Musikwerkstatt; dasselbe Konzept in anderem Bild.
 * - vertiefen:  Themenwelten mit eigenem Lernpfad (Lager, Archiv, Automat, Fraktale, Funk/Krypto).
 * (Der frühere Bereich „Spielplatz“ – Drohnenhof, Küche – und die archivierten Welten Farm und Backstube gibt es in Nutrotto-neu nicht.)
 *
 * Reine Daten ohne Import von Aufgaben, damit Client, Server und Tests sie überall nutzen können.
 */

export type Bereich = "erarbeiten" | "anwenden" | "vertiefen";

export interface BereichInfo {
  id: Bereich;
  label: string;
  /** Ein Satz für Karten und Überschriften. */
  kurz: string;
  /** Zwei bis drei Sätze, wofür der Bereich da ist und wer ihn steuert. */
  beschreibung: string;
}

/** Reihenfolge = Reihenfolge in der Oberfläche. */
export const BEREICHE: readonly BereichInfo[] = [
  {
    id: "erarbeiten",
    label: "Erarbeiten",
    kurz: "Im Garten lernst du jede neue Idee kennen.",
    beschreibung:
      "Nutrottos Garten führt Kapitel für Kapitel durch alle Ideen des Programmierens. Deine Lehrkraft gibt die Kapitel frei.",
  },
  {
    id: "anwenden",
    label: "Anwenden",
    kurz: "Probiere das Gelernte in einer anderen Welt aus.",
    beschreibung:
      "Nach jedem Gartenkapitel kannst du dieselbe Idee in einer anderen Welt benutzen: Raketenflug, Zeichenschildkröte, Malroboter oder Musikwerkstatt. Du wählst, wo.",
  },
  {
    id: "vertiefen",
    label: "Vertiefen",
    kurz: "Eigene Themen für alle, die mehr wissen wollen.",
    beschreibung:
      "Themenwelten wie Greifarm-Lager, Datenarchiv, Automatenwerkstatt, Fraktale und Funk mit Codes. Jede Welt hat ihren eigenen Weg.",
  },
] as const;

export const bereichInfo = (id: Bereich): BereichInfo =>
  BEREICHE.find((entry) => entry.id === id)!;

/** Welten, in denen Gartenkapitel angewandt werden (Welt-ID wie `Task.universe`). */
export const ANWENDEN_WELTEN = ["rakete", "turtle", "pixel", "musik"] as const;
export type AnwendenWelt = (typeof ANWENDEN_WELTEN)[number];

/** Bereich einer Welt als Ganzes; Rakete und Turtle haben auch Vertiefen-Kapitel (siehe unten). */
const WELT_BEREICH: Record<string, Bereich> = {
  garten: "erarbeiten",
  rakete: "anwenden",
  turtle: "anwenden",
  pixel: "anwenden",
  musik: "anwenden",
  lager: "vertiefen",
  archiv: "vertiefen",
  automat: "vertiefen",
  haus: "vertiefen",
  netz: "vertiefen",
  ki: "vertiefen",
  kueche: "vertiefen",
  treibgut: "vertiefen",
  burg: "vertiefen",
  kodier: "vertiefen",
  werkstatt: "vertiefen",
};

/** Kapitel, die vom Bereich ihrer Welt abweichen. */
const KAPITEL_AUSNAHMEN: Record<string, Bereich> = {
  "welt-turtle-fraktale": "vertiefen",
  "welt-rakete-funk": "vertiefen",
  "welt-rakete-krypto": "vertiefen",
  "welt-rakete-sicher": "vertiefen",
  // Im Dunkeln: Garten-Level, in denen man nur Nutrottos Sicht sieht (gardenNutria/dunkel.ts)
  "welt-garten-dunkel": "vertiefen",
};

/** Die vorherrschende Rolle einer Welt (`undefined` zählt als Garten). */
export function bereichVonWelt(universe: string | undefined): Bereich {
  return WELT_BEREICH[universe ?? "garten"] ?? "vertiefen";
}

/** Bereich eines Kapitels, genau (Fraktale, Funk und Krypto sind Vertiefen). */
export function bereichVonKapitel(
  chapterId: string | undefined,
  universe?: string,
): Bereich {
  if (chapterId && KAPITEL_AUSNAHMEN[chapterId]) return KAPITEL_AUSNAHMEN[chapterId];
  if (!universe && chapterId && /^welt-(\w+)/.test(chapterId))
    universe = /^welt-([a-z]+)/.exec(chapterId)![1];
  return bereichVonWelt(universe);
}

/** Bereich einer Aufgabe: Kapitel entscheidet vor Welt. */
export function bereichVon(task: {
  universe?: string;
  chapterId?: string;
}): Bereich {
  return bereichVonKapitel(task.chapterId, task.universe);
}

export const istAnwenden = (task: { universe?: string; chapterId?: string }) =>
  bereichVon(task) === "anwenden";

/** Kapitel-ID des Gartenkapitels n (1 bis 12). */
export const gartenKapitelId = (n: number) => `kapitel-${n}`;
/** Nummer eines Gartenkapitels aus seiner ID, sonst `undefined`. */
export function gartenKapitelNummer(chapterId: string | undefined) {
  const match = /^kapitel-(\d+)$/.exec(chapterId ?? "");
  return match ? Number(match[1]) : undefined;
}
export const GARTEN_KAPITEL = 11;

// ---------------------------------------------------------------- Vertiefen-Themenwelten

/**
 * Themenwelten im Bereich Vertiefen. Sie sind die Einheit der Freigabe („Welt“-Ebene in den
 * Zugangsregeln, `scope: "welt"`): Die Lehrkraft schaltet sie je Klasse frei.
 */
export const VERTIEFEN_THEMEN = [
  { id: "lager", label: "Greifarm-Lager" },
  { id: "archiv", label: "Datenarchiv" },
  { id: "automat", label: "Automatenwerkstatt" },
  { id: "haus", label: "Smarthaus" },
  { id: "netz", label: "Netzwerkzentrale" },
  { id: "ki", label: "KI-Labor" },
  { id: "kueche", label: "Nutrottos Küche" },
  { id: "treibgut", label: "Treibgut" },
  { id: "burg", label: "Crypto-Castle" },
  { id: "kodier", label: "Codierwerkstatt" },
  { id: "fraktale", label: "Fraktale" },
  { id: "funk", label: "Funk und Codes" },
  { id: "dunkel", label: "Im Dunkeln" },
] as const;
export type VertiefenThema = (typeof VERTIEFEN_THEMEN)[number]["id"];

/** Kapitel, die zu einem Thema gehören, obwohl ihre Welt mehr umfasst (Rakete: Funk, Krypto). */
const THEMA_NACH_KAPITEL: Record<string, VertiefenThema> = {
  "welt-turtle-fraktale": "fraktale",
  "welt-rakete-funk": "funk",
  "welt-rakete-krypto": "funk",
  "welt-rakete-sicher": "funk",
  "welt-garten-dunkel": "dunkel",
};

/** Hinweis, den Kinder statt einer Freigabe sehen (Freies Üben, Karte der Welt). */
export const VERTIEFEN_HINWEIS = "Für die Oberstufe";

export const vertiefenLabel = (id: string) =>
  VERTIEFEN_THEMEN.find((thema) => thema.id === id)?.label ?? id;
export const istVertiefenThema = (id: unknown): id is VertiefenThema =>
  VERTIEFEN_THEMEN.some((thema) => thema.id === id);

/**
 * Thema einer Aufgabe oder eines Kapitels im Bereich Vertiefen, sonst `undefined`
 * (Garten, Anwenden und Spielplatz kennen keine Welt-Freigabe).
 */
export function vertiefenThemaVon(task: {
  universe?: string;
  chapterId?: string;
}): VertiefenThema | undefined {
  if (bereichVon(task) !== "vertiefen") return undefined;
  const byChapter = task.chapterId ? THEMA_NACH_KAPITEL[task.chapterId] : undefined;
  if (byChapter) return byChapter;
  const world = task.universe ?? (task.chapterId ? /^welt-([a-z]+)/.exec(task.chapterId)?.[1] : undefined);
  return istVertiefenThema(world) ? world : undefined;
}
