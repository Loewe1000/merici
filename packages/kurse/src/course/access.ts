import { vertiefenThemaVon, type VertiefenThema } from "./areas.ts";
export type AccessMode = "open" | "locked" | "auto";
export interface AccessRule {
  id?: string;
  teacherId?: string;
  /** `welt`: Freigabe einer Vertiefen-Themenwelt (scopeId = Thema, siehe `VERTIEFEN_THEMEN`). */
  scope: "task" | "chapter" | "welt";
  scopeId: string;
  mode: AccessMode;
  target: "all" | "class" | "student";
  targetId?: string;
  updatedAt?: string;
  revision?: number;
}
export interface AccessContext {
  studentId?: string;
  classIds?: string[];
  teacher?: boolean;
}
export interface CourseProgress {
  taskId: string;
  completed: boolean;
  version?: number;
}
type CourseTask = {
  id: string;
  chapterId?: string;
  role?: string;
  version?: number;
  universe?: string;
  /** Anwenden-Aufgabe: frei nach dem Gartenkapitel mit dieser Nummer (docs/KURSARCHITEKTUR.md). */
  anwendenNach?: number;
  /** Knobelaufgabe: freiwillig, nie Voraussetzung. */
  knobel?: boolean;
};

/** Nur Pflichtaufgaben, die keine Knobelaufgaben sind, sind Voraussetzung für andere. */
export const isPrerequisite = (task: { role?: string; knobel?: boolean }) =>
  (!task.role || task.role === "core") && !task.knobel;

const ruleApplies = (rule: AccessRule, context: AccessContext) =>
  rule.mode !== "auto" &&
  (rule.target === "all" ||
    (rule.target === "student" && rule.targetId === context.studentId) ||
    (rule.target === "class" &&
      Boolean(rule.targetId && context.classIds?.includes(rule.targetId))));
const scopePriority = { task: 10, chapter: 0 } as const;
const targetPriority = { all: 0, class: 1, student: 2 } as const;
const newestFirst = (a: AccessRule, b: AccessRule) =>
  (b.revision ?? 0) - (a.revision ?? 0) ||
  (b.updatedAt || "").localeCompare(a.updatedAt || "") ||
  (b.id || "").localeCompare(a.id || "");

/** Die maßgebliche Welt-Regel für eine Welt/Thema (Kind vor Klasse vor allen, dann die neueste). */
export const worldRuleFor = (
  thema: string,
  rules: readonly AccessRule[],
  context: AccessContext,
) =>
  rules
    .filter(
      (item) =>
        item.scope === "welt" &&
        item.scopeId === thema &&
        ruleApplies(item, context),
    )
    .sort(
      (a, b) =>
        targetPriority[b.target] - targetPriority[a.target] || newestFirst(a, b),
    )[0];

/**
 * The same priority decides both release and the reason shown for a pause.
 * Aufgabe und Kapitel entscheiden ganz („Offen“ ersetzt die Pflichtfolge). Eine Welt-Regel „gesperrt“ pausiert eine
 * Vertiefen-Welt; „offen“ gibt sie nur frei (siehe `vertiefenFreigegeben`), die Pflichtfolge gilt weiter.
 */
export function accessRuleForTask(
  task: CourseTask,
  rules: readonly AccessRule[],
  context: AccessContext,
): AccessRule | undefined {
  const applies = (rule: AccessRule) =>
    ruleApplies(rule, context) &&
    (rule.scope === "task"
      ? rule.scopeId === task.id
      : rule.scope === "chapter" && rule.scopeId === task.chapterId);
  const priority = (rule: AccessRule) =>
    scopePriority[rule.scope as "task" | "chapter"] +
    targetPriority[rule.target];
  const own = rules
    .filter(applies)
    .sort((a, b) => priority(b) - priority(a) || newestFirst(a, b))[0];
  if (own) return own;
  const thema = vertiefenThemaVon(task);
  const welt = thema ? worldRuleFor(thema, rules, context) : undefined;
  return welt?.mode === "locked" ? welt : undefined;
}

/**
 * Ist ein Kapitel sichtbar? Eine ausdrückliche Kapitel-Regel entscheidet (auch „gesperrt“).
 * Sonst zeigt eine freigegebene Welt alle ihre Kapitel; eine konkrete freigegebene oder
 * zugewiesene Aufgabe macht ihr Kapitel ebenfalls sichtbar.
 */
export function chapterVisible(
  chapter: { id: string; universe?: string; thema?: string },
  rules: readonly AccessRule[],
  context: AccessContext = {},
  hasUnlockedTask = false,
): boolean {
  if (context.teacher) return true;
  const rule = chapterRuleFor(chapter.id, rules, context);
  if (rule) return rule.mode === "open";
  return hasUnlockedTask || worldFreigegeben(chapter.universe ?? chapter.thema ?? "garten", rules, context);
}

/** Ist eine ganze Welt für dieses Konto freigegeben? Standard ist „nein“ (die Lehrkraft schaltet frei). */
export function worldFreigegeben(
  world: string,
  rules: readonly AccessRule[],
  context: AccessContext = {},
): boolean {
  if (context.teacher) return true;
  return worldRuleFor(world, rules, context)?.mode === "open";
}

/** Die maßgebliche Kapitel-Regel (Kind vor Klasse vor allen, dann die neueste). */
export function chapterRuleFor(
  chapterId: string,
  rules: readonly AccessRule[],
  context: AccessContext,
): AccessRule | undefined {
  return rules
    .filter(
      (rule) =>
        rule.scope === "chapter" &&
        rule.scopeId === chapterId &&
        ruleApplies(rule, context),
    )
    .sort((a, b) => targetPriority[b.target] - targetPriority[a.target] || newestFirst(a, b))[0];
}

/**
 * Ist eine Vertiefen-Themenwelt für dieses Konto freigegeben? Server und Oberfläche fragen dasselbe.
 *
 * Eine Regel mit `scope: "welt"` entscheidet (Kind vor Klasse vor allen). Ohne Regel gilt: Wer in keiner Klasse ist
 * (freies Konto, Gast) oder Lehrkraft ist, darf die Welt öffnen; wer in einer Klasse ist, braucht die Freigabe der
 * Lehrkraft. Ohne Freigabe ist die Welt im Freien Üben sichtbar, aber mit `VERTIEFEN_HINWEIS` markiert.
 */
export function vertiefenFreigegeben(
  thema: VertiefenThema | string,
  rules: readonly AccessRule[],
  context: AccessContext = {},
): boolean {
  if (context.teacher) return true;
  const rule = worldRuleFor(thema, rules, context);
  if (rule) return rule.mode === "open";
  return !context.classIds?.length;
}

/**
 * Zu welcher Reihenfolge eine Aufgabe gehört: die Welt, im Garten der Kurs. Garten-Level eines Vertiefen-Themas
 * („Im Dunkeln“) haben ihre eigene Pflichtfolge und hängen nicht an den zwölf Gartenkapiteln.
 */
const worldKey = (task: { universe?: string; chapterId?: string }) =>
  task.universe ?? (vertiefenThemaVon(task) ? `garten:${vertiefenThemaVon(task)}` : "garten");

/** One release rule for the UI and server; only the server supplies trusted context. */
export function isTaskUnlocked(
  taskId: string,
  progress: readonly CourseProgress[],
  rules: readonly AccessRule[] = [],
  context: AccessContext = {},
  tasks: readonly CourseTask[] = [],
): boolean {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) return false;
  if (context.teacher) return true;
  const override = accessRuleForTask(task, rules, context);
  if (override) return override.mode === "open";
  const completed = (item: CourseTask) =>
    progress.some(
      (row) =>
        row.taskId === item.id &&
        row.completed &&
        (row.version ?? 1) === (item.version ?? 1),
    );
  if (completed(task)) return true;
  // Vertiefen: Die Themenwelt muss für die Klasse freigegeben sein (Regel „welt“); danach gilt die Pflichtfolge.
  const thema = vertiefenThemaVon(task);
  if (thema && !vertiefenFreigegeben(thema, rules, context)) return false;
  // Anwenden: frei, sobald alle Pflichtaufgaben des Gartenkapitels gelöst sind, zu dem die
  // Aufgabe gehört. Untereinander ist die Reihenfolge frei (das Kind wählt Welt und Aufgabe).
  if (task.anwendenNach !== undefined && task.universe) {
    const garden = tasks.filter(
      (item) =>
        !item.universe &&
        item.chapterId === `kapitel-${task.anwendenNach}` &&
        isPrerequisite(item),
    );
    return garden.length > 0 && garden.every(completed);
  }
  // The garden is one continuous course. In the other worlds every chapter has
  // its own required sequence, since chapters there target different grades.
  const world = worldKey(task);
  const core = tasks.filter(
    (item) =>
      isPrerequisite(item) &&
      worldKey(item) === world &&
      (world === "garten" || item.chapterId === task.chapterId),
  );
  if (!isPrerequisite(task))
    return core
      .filter((item) => item.chapterId === task.chapterId)
      .every(completed);
  const index = core.findIndex((item) => item.id === task.id);
  return index >= 0 && core.slice(0, index).every(completed);
}

/**
 * The task behind „Weiter“: the next open core task of the same world after the
 * current one, else an earlier gap in that world. Never jumps to another world.
 */
export function nextCoreTask<
  T extends {
    id: string;
    role?: string;
    universe?: string;
    anwendenNach?: number;
    knobel?: boolean;
    chapterId?: string;
  },
>(
  tasks: T[],
  current: T,
  completed: ReadonlySet<string>,
  unlocked: ReadonlySet<string>,
): T | undefined {
  const world = (item: T) => worldKey(item);
  // Anwenden: „Weiter“ bleibt in derselben Welt und demselben Gartenkapitel und nimmt
  // jede offene Aufgabe (es gibt dort keine Pflichtfolge, nur eine Auswahl).
  const anwenden = current.anwendenNach !== undefined;
  const same = tasks.filter(
    (item) =>
      world(item) === world(current) &&
      // Anwenden-Aufgaben eines Kapitels bilden eine Gruppe; Vertiefen-Kapitel derselben Welt
      // (Fraktale, Funk) sind eine andere und werden nie vermischt.
      item.anwendenNach === current.anwendenNach,
  );
  const here = same.findIndex((item) => item.id === current.id);
  const open = (item: T) =>
    (anwenden ? !item.knobel : item.role === "core" && !item.knobel) &&
    item.id !== current.id &&
    !completed.has(item.id) &&
    unlocked.has(item.id);
  return same.slice(here + 1).find(open) ?? same.slice(0, here).find(open);
}
