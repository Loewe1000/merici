// Kurse, deren Level im Browser geprüft werden (Kinderseite): Form eines Kurses, Fortschritt und Freigaben.
// Reine Logik ohne React und ohne App. Jede App bringt ihre Kurse als Liste `KinderKurs[]` mit; Kapitel- und Level-ids
// sind über alle Kurse einer App eindeutig (Fortschritt und Freigaben kennen nur diese ids).
import type { KursEinstellung, KursWerte } from "../../shared/kurs-einstellung.ts";

export interface KinderLevel { id: string; titel: string; /** freiwillig: zählt nicht für den Fortschritt */ zusatz?: boolean }
export interface KinderKapitel { id: string; titel: string; /** ein Satz unter der Überschrift */ frage?: string; level: readonly KinderLevel[] }
export interface KinderKurs {
  id: string;
  titel: string;
  beschreibung?: string;
  jahrgang: number;
  /** Themengebiet: Zwischenüberschrift auf der Kursseite der Lehrkraft */
  gebiet: string;
  /** id des Kapitels im Aufgaben-Katalog, an dessen Ende der Kurs steht */
  thema?: string;
  /** Vorschaubild (16 : 10) */
  bild?: string;
  /** legt die Lehrkraft je Klasse fest, sonst wählt das Kind */
  einstellungen?: readonly KursEinstellung[];
  kapitel: readonly KinderKapitel[];
}

export interface LevelStand {
  geschafft: boolean;
  versuche: number;
  /** höchste benutzte Tippstufe (0 bis 3) */
  tipps: number;
  verstanden?: boolean;
}
/** Level-id → Stand */
export type KursStand = ReadonlyMap<string, LevelStand>;

/** Freigaben des Kindes (Form wie CourseAccess in server/course-access.ts) */
export interface KursZugang {
  mode: "all" | "released";
  releasedTaskIds: string[];
  unlockedTaskIds: string[];
  visibleCourseIds: string[];
  locked: Record<string, "not_released" | "sequence">;
  /** von der Lehrkraft festgelegte Einstellungen; fehlt, wenn nichts festgelegt ist (oder beim alten Server) */
  settings?: KursWerte;
}

export const leererStand = (): LevelStand => ({ geschafft: false, versuche: 0, tipps: 0 });

/** Das Weitere von beiden, wie auf dem Server: Geschafft bleibt geschafft, Zähler nehmen das Maximum */
export function vereinige(a: LevelStand | undefined, b: LevelStand): LevelStand {
  if (!a) return b;
  const verstanden = a.verstanden || b.verstanden ? true : b.verstanden ?? a.verstanden;
  return { geschafft: a.geschafft || b.geschafft, versuche: Math.max(a.versuche, b.versuche), tipps: Math.max(a.tipps, b.tipps), ...(verstanden === undefined ? {} : { verstanden }) };
}
export const gleich = (a: LevelStand | undefined, b: LevelStand): boolean =>
  !!a && a.geschafft === b.geschafft && a.versuche === b.versuche && a.tipps === b.tipps && a.verstanden === b.verstanden;

// ---- Freigaben. `null` = keine (Gast, Server nicht erreichbar): dann ist alles offen ----

export const GESPERRT_TEXT = "Deine Lehrkraft hat das noch nicht freigegeben.";
export const FOLGE_TEXT = "Löse zuerst die Level davor.";

const alles = (z: KursZugang | null): z is null => !z || z.mode === "all";
export const levelFreigegeben = (z: KursZugang | null, id: string): boolean => alles(z) || z.releasedTaskIds.includes(id);
export const levelOffen = (z: KursZugang | null, id: string): boolean => alles(z) || z.unlockedTaskIds.includes(id);
export const sperrText = (z: KursZugang | null, id: string): string => (z?.locked[id] === "sequence" ? FOLGE_TEXT : GESPERRT_TEXT);

const nurLevel = (kurs: KinderKurs, passt: (id: string) => boolean): KinderKapitel[] =>
  kurs.kapitel.map((k) => ({ ...k, level: k.level.filter((l) => passt(l.id)) })).filter((k) => k.level.length > 0);
/** Kapitel mit den freigegebenen Leveln */
export const sichtbareKapitel = (z: KursZugang | null, kurs: KinderKurs): KinderKapitel[] => nurLevel(kurs, (id) => levelFreigegeben(z, id));
/** Kapitel mit den Leveln, die jetzt offen sind */
export const offeneKapitel = (z: KursZugang | null, kurs: KinderKurs): KinderKapitel[] => nurLevel(kurs, (id) => levelOffen(z, id));

/**
 * Kurse in der Liste eines Kindes: freigegebene, auch aus anderen Jahrgängen. Ist ohnehin alles offen, nur die des eigenen Jahrgangs;
 * `jahrgaenge` null oder leer (Lehrkraft, Gast, Kind ohne Klasse): alle.
 */
export function sichtbareKurse(z: KursZugang | null, kurse: readonly KinderKurs[], jahrgaenge: readonly number[] | null): KinderKurs[] {
  if (!alles(z)) return kurse.filter((k) => z.visibleCourseIds.includes(k.id) && sichtbareKapitel(z, k).length > 0);
  return kurse.filter((k) => !jahrgaenge?.length || jahrgaenge.includes(k.jahrgang));
}

// ---- Fortschritt ----

const pflicht = (level: readonly KinderLevel[]): readonly KinderLevel[] => { const p = level.filter((l) => !l.zusatz); return p.length ? p : level; };
export const pflichtLevel = (kapitel: readonly KinderKapitel[]): KinderLevel[] => kapitel.flatMap((k) => pflicht(k.level));
export function fortschritt(kapitel: readonly KinderKapitel[], stand: KursStand): { geschafft: number; gesamt: number } {
  const level = pflichtLevel(kapitel);
  return { geschafft: level.filter((l) => stand.get(l.id)?.geschafft).length, gesamt: level.length };
}
/** erstes Level, das noch nicht geschafft ist */
export const naechstesOffenes = (kapitel: readonly KinderKapitel[], stand: KursStand): string | null =>
  pflichtLevel(kapitel).find((l) => !stand.get(l.id)?.geschafft)?.id ?? null;
/** Level nach `levelId` (auch über Kapitelgrenzen, ohne freiwillige) oder null am Ende */
export function folgeLevel(kapitel: readonly KinderKapitel[], levelId: string): string | null {
  const level = kapitel.flatMap((k) => k.level);
  const i = level.findIndex((l) => l.id === levelId);
  return i < 0 ? null : level.slice(i + 1).find((l) => !l.zusatz)?.id ?? null;
}
