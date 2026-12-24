// Kurse: reine Ableitungen für die Übersichten (Welten, Kapitel, Level-Kacheln, „Weiter im Kurs“).
// Läuft im Browser aus der schlanken Kartei (GET /api/course?summary=1) und dem Stand (GET /api/course/progress);
// importiert absichtlich weder course.ts noch tasks.ts (sonst käme die ganze Levelliste in den Browser).
import { mitBasis } from "@schule/kern/src/basis";
import { bereichVonKapitel, vertiefenThemaVon, type Bereich } from "../../course/areas";
import { isPrerequisite, nextCoreTask } from "../../course/access";
import { isPlayable } from "../../course/playable";
import type { Chapter } from "../../course/course";
import type { CourseAccessView, CourseCatalog, CourseProgressEntry, CourseTaskSummary } from "../../shared/course-types";
import type { Program } from "../../course/engine";

export { isPlayable };

export interface WorldMeta {
  title: string;
  tagline: string;
  image: string;
  /** Name des Zählers über der Welt: Standard „Befehle“; „Schritte“ im Garten; null = kein Zähler (ein Dokument, keine Befehlsfolge). */
  zaehler?: "Schritte" | null;
  /** Worin ein Programm mehrfach geprüft wird, wenn es keine „Welten“ sind (nach „mit“, Mehrzahl). */
  geprueftMit?: string;
}

const META: Record<string, WorldMeta> = {
  garten: { title: "Nutrottos Garten", tagline: "Der Hauptkurs: vom ersten Befehl bis zu Listen.", image: "garten", zaehler: "Schritte" },
  rakete: { title: "Raketenflug", tagline: "Mit jedem Befehl steigt die Rakete eine Reihe. Plane ihren Weg durchs Asteroidenfeld zur Station.", image: "rakete" },
  turtle: { title: "Zeichenschildkröte", tagline: "Eine Schildkröte zieht mit dem Stift Linien: Figuren aus Strecken und Winkeln.", image: "turtle" },
  pixel: { title: "Malroboter", tagline: "Ein Roboter malt Muster und Diagramme auf eine Leinwand aus Feldern.", image: "pixel" },
  musik: { title: "Musikwerkstatt", tagline: "Nutrottos Spieluhr: Setze Töne und Trommelschläge auf die Notenrolle und spiele eine Melodie.", image: "musik" },
  lager: { title: "Greifarm-Lager", tagline: "Ein Greifarm sortiert nummerierte Kisten: Listenalgorithmen zum Anfassen.", image: "lager" },
  archiv: { title: "Datenarchiv", tagline: "Frage das Archiv einer Naturstation mit SQL ab: filtern, sortieren, zählen, verknüpfen.", image: "archiv", zaehler: null, geprueftMit: "Datenständen" },
  automat: { title: "Automatenwerkstatt", tagline: "Baue Automaten für Drehkreuz, Codeschloss, Ampel und Getränkeautomat.", image: "automat", zaehler: null, geprueftMit: "Bändern" },
  haus: { title: "Smarthaus", tagline: "Sensoren messen, Aktoren schalten: Programmiere die Steuerung eines Hauses.", image: "haus" },
  netz: { title: "Netzwerkzentrale", tagline: "Pakete, Adressen und Router: Bring Nachrichten sicher durchs Netz.", image: "netz" },
  ki: { title: "KI-Labor", tagline: "Daten auswerten, Regeln finden und ein Perzeptron trainieren.", image: "ki" },
  kueche: { title: "Nutrottos Küche", tagline: "Während der Topf kocht, geht noch etwas anderes: Abläufe planen.", image: "kueche" },
  treibgut: { title: "Treibgut", tagline: "Freies Spiel für Profis: Programme fischen Treibgut, daraus wächst eine Werft.", image: "treibgut" },
  burg: { title: "Crypto-Castle", tagline: "Ein Escape-Spiel in 3D: Entschlüssle dich durch eine alte Burg bis zum Schatz.", image: "burg", zaehler: null },
  fraktale: { title: "Fraktale", tagline: "Figuren, die aus sich selbst entstehen: Rekursion mit der Schildkröte.", image: "fraktale" },
  funk: { title: "Funk und Codes", tagline: "Funksprüche auswerten, Texte codieren und wieder decodieren.", image: "funk" },
  dunkel: { title: "Im Dunkeln", tagline: "Nur Nutrottos Sicht: Programme mit Sensoren, die in jeder Welt zum Ziel kommen.", image: "dunkel", zaehler: "Schritte" },
};
export const worldMeta = (id: string): WorldMeta => META[id] ?? { title: id, tagline: "", image: "garten" };
/** Zähler der ausgeführten Befehle in Ein- und Mehrzahl; null: die Welt zeigt keinen. */
export function zaehlerName(universe: string | undefined): [string, string] | null {
  const name = worldMeta(universe ?? "garten").zaehler;
  if (name === null) return null;
  return name === "Schritte" ? ["Schritt", "Schritte"] : ["Befehl", "Befehle"];
}

/** Hinweis an der Aufgabe, wenn ein Programm mehrfach geprüft wird. */
export function pruefText(universe: string | undefined, anzahl: number): string {
  const womit = worldMeta(universe ?? "garten").geprueftMit;
  return womit ? `Geprüft mit ${anzahl} ${womit}` : `Geprüft in ${anzahl} Welten`;
}

/** In wie vielen Welten ein Programm geprüft wird: die Zahl vom Server, sonst unbekannt (undefined). */
export const pruefWelten = (round: object): number | undefined => (round as { rounds?: number }).rounds;

const ohneIds = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(ohneIds)
    : value && typeof value === "object"
      ? Object.fromEntries(Object.entries(value).filter(([key]) => key !== "id").map(([key, v]) => [key, ohneIds(v)]))
      : value;
function abstand(a: unknown, b: unknown): number {
  if (JSON.stringify(a) === JSON.stringify(b)) return 0;
  if (Array.isArray(a) && Array.isArray(b)) {
    const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + abstand(a[i - 1], b[j - 1]));
    return rows[a.length][b.length];
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const x = a as Record<string, unknown>, y = b as Record<string, unknown>;
    if (x.type !== y.type) return 1;
    return [...new Set([...Object.keys(x), ...Object.keys(y)])].reduce((sum, key) => sum + abstand(x[key], y[key]), 0);
  }
  return 1;
}
/** Geänderte Stellen gegenüber dem Startprogramm, gezählt wie bei der Prüfung (`requirements.editLimit`, engine.ts). */
export const aenderungen = (starter: Program, program: Program) => abstand(ohneIds(starter), ohneIds(program));

/** Bildadresse mit Basispfad (die App kann unter /informatik/ liegen) */
export const worldImage = (id: string) => mitBasis(`/welten/${worldMeta(id).image}.webp`);

/** Die Welt (Karte) eines Kapitels: Garten · Anwenden-Welt · Vertiefen-Thema. */
export function cardIdOfChapter(chapter: Pick<Chapter, "id" | "universe">): string {
  const area = bereichVonKapitel(chapter.id, chapter.universe);
  if (area === "erarbeiten") return "garten";
  if (area === "vertiefen") return vertiefenThemaVon({ chapterId: chapter.id, universe: chapter.universe }) ?? chapter.universe ?? "garten";
  return chapter.universe ?? "garten";
}

export const isPflicht = (task: Pick<CourseTaskSummary, "role" | "knobel">) => isPrerequisite(task);

export interface Standing { progress: CourseProgressEntry[]; access: CourseAccessView }

/** Erledigte Level (nur wenn die gespeicherte Fassung zur aktuellen passt). */
export function completedIds(tasks: readonly CourseTaskSummary[], progress: readonly CourseProgressEntry[]): Set<string> {
  const version = new Map(tasks.map((task) => [task.id, task.version]));
  return new Set(progress.filter((row) => row.completed && version.get(row.taskId) === row.version).map((row) => row.taskId));
}

export type LevelState =
  | { kind: "done" }
  | { kind: "open" }
  | { kind: "locked"; reason: "not_released" | "sequence"; text: string }
  | { kind: "soon" };

export interface LevelTile {
  task: CourseTaskSummary;
  /** Nummer im Kapitel (1-basiert) */
  number: number;
  pflicht: boolean;
  state: LevelState;
  /** nur Lehrkraft: In keiner ihrer Klassen dabei, die Kinder sehen es nicht */
  abgewaehlt?: boolean;
}

export interface ChapterRow {
  chapter: Chapter;
  /** Nummer in der Welt (1-basiert) */
  number: number;
  tiles: LevelTile[];
  pflicht: number;
  pflichtDone: number;
  total: number;
  done: number;
  /** mindestens ein Level ist freigegeben */
  released: boolean;
  /** mindestens ein Level kann jetzt geöffnet werden */
  open: boolean;
  playable: boolean;
}

export interface WorldCard {
  id: string;
  title: string;
  tagline: string;
  image: string;
  area: Bereich;
  chapters: ChapterRow[];
  pflicht: number;
  pflichtDone: number;
  total: number;
  done: number;
  released: boolean;
  open: boolean;
  playable: boolean;
}

/** Warum ein Level zu ist, in Worten für Kinder. */
export function lockedText(task: CourseTaskSummary, reason: "not_released" | "sequence"): string {
  if (reason === "not_released") return "Noch nicht freigegeben";
  if (task.anwendenNach !== undefined && task.universe) return `Schaffe zuerst die Pflicht-Level von Kapitel ${task.anwendenNach} im Garten`;
  return isPflicht(task) ? "Löse zuerst die Pflicht-Level davor" : "Löse zuerst die Pflicht-Level des Kapitels";
}

export function levelState(task: CourseTaskSummary, done: ReadonlySet<string>, access: CourseAccessView): LevelState {
  if (!isPlayable(task)) return { kind: "soon" };
  if (done.has(task.id)) return { kind: "done" };
  if (access.unlockedTaskIds.includes(task.id)) return { kind: "open" };
  const reason = access.locked[task.id] ?? "sequence";
  return { kind: "locked", reason, text: lockedText(task, reason) };
}

/** Alle Welten, die dieses Konto sehen darf (mindestens ein Level freigegeben), nach Bereich geordnet. */
export function worldCards(catalog: CourseCatalog, standing: Standing): WorldCard[] {
  const done = completedIds(catalog.tasks, standing.progress);
  const released = new Set(standing.access.releasedTaskIds);
  const unlocked = new Set(standing.access.unlockedTaskIds);
  const aus = new Set(standing.access.abgewaehlt), lehrkraft = standing.access.openBy === "teacher";
  const byChapter = new Map<string, CourseTaskSummary[]>();
  for (const task of catalog.tasks) {
    if (!task.chapterId || (!lehrkraft && aus.has(task.id))) continue;
    const list = byChapter.get(task.chapterId) ?? [];
    list.push(task);
    byChapter.set(task.chapterId, list);
  }
  const order: string[] = [];
  const grouped = new Map<string, Chapter[]>();
  for (const chapter of catalog.chapters) {
    if (!byChapter.has(chapter.id)) continue;
    const id = cardIdOfChapter(chapter);
    if (!grouped.has(id)) { grouped.set(id, []); order.push(id); }
    grouped.get(id)!.push(chapter);
  }
  const cards: WorldCard[] = order.map((id) => {
    const list = grouped.get(id)!;
    const chapters: ChapterRow[] = list.map((chapter, index) => {
      const tasks = byChapter.get(chapter.id)!;
      const tiles: LevelTile[] = tasks.map((task, i) => ({ task, number: i + 1, pflicht: isPflicht(task), state: levelState(task, done, standing.access), ...(aus.has(task.id) ? { abgewaehlt: true } : {}) }));
      const pflicht = tasks.filter(isPflicht);
      return {
        chapter,
        number: index + 1,
        tiles,
        pflicht: pflicht.length,
        pflichtDone: pflicht.filter((task) => done.has(task.id)).length,
        total: tasks.length,
        done: tasks.filter((task) => done.has(task.id)).length,
        released: tasks.some((task) => released.has(task.id)),
        open: tasks.some((task) => unlocked.has(task.id) && isPlayable(task)),
        playable: tasks.every(isPlayable),
      };
    });
    const visible = chapters.filter((row) => row.released);
    const area = bereichVonKapitel(list[0].id, list[0].universe);
    const meta = worldMeta(id);
    return {
      id,
      ...meta,
      image: worldImage(id),
      area,
      chapters: visible,
      pflicht: visible.reduce((sum, row) => sum + row.pflicht, 0),
      pflichtDone: visible.reduce((sum, row) => sum + row.pflichtDone, 0),
      total: visible.reduce((sum, row) => sum + row.total, 0),
      done: visible.reduce((sum, row) => sum + row.done, 0),
      released: visible.length > 0,
      open: visible.some((row) => row.open),
      playable: visible.every((row) => row.playable),
    };
  });
  return cards.filter((card) => card.released);
}

/** Welten eines Bereichs in der Reihenfolge der Kapitelliste. */
export const cardsOfArea = (cards: readonly WorldCard[], area: Bereich) => cards.filter((card) => card.area === area);

/** Level, das als Nächstes dran ist (Pflicht, offen, nicht erledigt, spielbar): Garten zuerst, dann der Reihe nach. */
export function nextOpenLevel(catalog: CourseCatalog, standing: Standing): CourseTaskSummary | undefined {
  const done = completedIds(catalog.tasks, standing.progress);
  const unlocked = new Set(standing.access.unlockedTaskIds);
  return catalog.tasks.find((task) => isPlayable(task) && isPflicht(task) && !done.has(task.id) && unlocked.has(task.id) && task.area !== "anwenden");
}

/** „Weiter“ nach einem Level: das nächste offene Pflicht-Level derselben Welt (nie in eine andere Welt). */
export function nextLevelAfter(catalog: CourseCatalog, current: CourseTaskSummary, standing: Standing): CourseTaskSummary | undefined {
  const done = completedIds(catalog.tasks, standing.progress);
  const next = nextCoreTask(catalog.tasks.filter(isPlayable), current, done, new Set(standing.access.unlockedTaskIds));
  return next && isPlayable(next) ? next : undefined;
}

export interface Position { number: number; total: number; chapter?: Chapter }
export function positionOf(catalog: CourseCatalog, task: CourseTaskSummary): Position {
  const group = catalog.tasks.filter((item) => item.chapterId === task.chapterId);
  return {
    number: group.findIndex((item) => item.id === task.id) + 1,
    total: group.length,
    chapter: catalog.chapters.find((chapter) => chapter.id === task.chapterId),
  };
}

/** Karte eines Levels (Welt-ID), z. B. für Rücksprünge. */
export function cardIdOfTask(catalog: CourseCatalog, task: Pick<CourseTaskSummary, "chapterId" | "universe">): string {
  const chapter = catalog.chapters.find((item) => item.id === task.chapterId);
  return chapter ? cardIdOfChapter(chapter) : task.universe ?? "garten";
}

/** Kapitelname für Kopfzeilen: „Kapitel 3 · Titel“ im Garten, sonst der Titel. */
export function chapterLabel(chapter: Chapter | undefined): string {
  if (!chapter) return "";
  return bereichVonKapitel(chapter.id, chapter.universe) === "erarbeiten" ? `Kapitel ${chapter.number} · ${chapter.title}` : chapter.title;
}
