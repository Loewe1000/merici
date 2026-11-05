// Regeln des Lernstands (KONZEPT 4.1 und 5.1) als reine Funktionen – ohne Datenbank, damit sie einzeln getestet werden.
//
// Grundbegriffe: „ohne Lösungsweg“ = 1. oder 2. Versuch richtig. Aufgaben werden immer in zeitlicher Reihenfolge übergeben.

import { isSchoolDay } from "../src/shared/schoolcalendar.ts";
import type { Level } from "@app/src/content/types.ts";
import type { RoundMistake } from "@app/src/content/progress.ts";
import type { ClassTrio, ClassTrioLevel, LsStatus, Trio } from "@app/src/shared/lernstand.ts";
import { levelStatus, levelStatusIn, okCount, SURE_RULES, strongLastRound, type LsItem } from "@app/src/shared/sure.ts";

// „sicher“ je Stufe: eine Funktion für Server und Client (src/shared/sure.ts)
export { levelStatus, levelStatusIn, strongLastRound };

export type { LsItem };

/** Regelwerte an einer Stelle (Konzept 4.1) */
export const RULES = {
  ...SURE_RULES,
  /** sichere Übung so viele Tage nicht geübt → „auffrischen?“ (kein Rückfall im Stand) */
  refreshDays: 42,
  /** Kapitel sicher: Anteil sicherer Übungen (aufgerundet) */
  chapterSure: 2 / 3,
  /** Kapitel noch schwierig: Anteil der geübten Übungen */
  chapterHelp: 1 / 3,
  /** Kapitel/Abschnitt „sicher“ braucht Mindestumfang: Anteil der verteilten Übungen, der geübt sein muss (aufgerundet) */
  coverageMin: 1 / 2,
  /** Fortschritt: Prozentpunkte, Mindestaufgaben je Seite */
  upPoints: 25,
  upMinTasks: 10,
  /** wiederkehrender Fehler: in mindestens 3 der letzten 4 Runden */
  errRounds: 4,
  errMin: 3,
  /** Problemstelle: mindestens so viele Kinder und dieser Anteil der Kinder, die die Übung geübt haben */
  problemKids: 3,
  problemShare: 0.3,
  /** Pause: mehr als so viele Schultage nicht geübt */
  pauseSchoolDays: 7,
  /** Loben „viel geübt“: in den letzten 7 Tagen an so vielen Tagen … */
  praiseDays: 5,
  /** … oder mit so vielen Aufgaben */
  praiseTasks: 100,
  /** Vorschlag „mittel noch einmal“: so viele Tage nicht geübt */
  staleDays: 14,
} as const;

/** Stufen, die für „Übung sicher“ zählen: mittel und schwer (hat eine Übung nur leicht, dann leicht) */
export function sureLevels(levels: readonly Level[]): Level[] {
  const high = levels.filter((level) => level >= 2);
  return high.length ? high : levels.length ? [Math.max(...levels) as Level] : [2];
}

/**
 * Stand eines Kindes in einer Übung (Konzept 4.1):
 * - sicher: Stufe mittel oder schwer sicher (levelStatus). Die „gemeistert“-Stufe aus dem Üben zählt nur noch, wenn im
 *   letzten Jahr keine Aufgabe gespeichert ist (Altbestand) – sonst gälte eine einzige Runde mit 3 Aufgaben für immer.
 * - noch schwierig: mindestens 5 Aufgaben und in den letzten 10 Aufgaben (leicht/mittel) unter 50 % ohne Lösungsweg
 * - auf dem Weg: geübt, sonst (auch „gerade begonnen“)
 * - noch nicht geübt: keine Aufgabe
 */
export function blockStatus(items: readonly LsItem[], levels: readonly Level[], mastered = 0): LsStatus {
  const sure = sureLevels(levels);
  if (items.length === 0) return mastered > 0 && mastered >= Math.min(...sure) ? "sicher" : "offen";
  for (const level of sure) {
    if (levelStatus(items.filter((item) => item.level === level)) === "sicher") return "sicher";
  }
  const easy = items.filter((item) => item.level <= 2).slice(-RULES.window);
  if (items.length >= RULES.helpMin && easy.length > 0 && okCount(easy) / easy.length < RULES.helpShare) return "hilfe";
  return "weg";
}

/** Sichere Übung länger als 42 Tage nicht geübt → „auffrischen?“ (lastAt = letzte Aufgabe, ISO) */
export const needsRefresh = (status: LsStatus, lastAt: string | null | undefined, now: Date) =>
  status === "sicher" && !!lastAt && now.getTime() - new Date(lastAt).getTime() > RULES.refreshDays * 86_400_000;

/** Mindestzahl sicherer Übungen für ein sicheres Kapitel (2/3, aufgerundet: 3 von 4, 4 von 5, 16 von 24) */
export const sureNeeded = (count: number) => Math.ceil(count * RULES.chapterSure - 1e-9);

/** Mindestzahl geübter Übungen für „sicher“: die Hälfte der verteilten, aufgerundet (3 von 5, 15 von 30) */
export const coverageNeeded = (total: number) => Math.ceil(total * RULES.coverageMin - 1e-9);

/** Abdeckung: Übungen je Stand (die Bezugsmenge sind alle verteilten Übungen, auch die noch nicht geübten) */
export interface Coverage { sicher: number; weg: number; hilfe: number; offen: number; total: number; practiced: number }

export function coverageOf(statuses: readonly LsStatus[]): Coverage {
  const c = { sicher: 0, weg: 0, hilfe: 0, offen: 0 };
  for (const status of statuses) c[status]++;
  return { ...c, total: statuses.length, practiced: statuses.length - c.offen };
}

/**
 * Stand über mehrere (verteilte) Übungen – Kapitel, Abschnitt oder eine Stufe davon (die Übergabe enthält auch die noch
 * nicht geübten, „offen“):
 * - sicher: mindestens 2/3 der GEÜBTEN sicher, keine mit „noch schwierig“ UND mindestens die Hälfte aller
 *   verteilten Übungen geübt (Mindestumfang; sonst reichte „6 von 30 angefasst“). Im Abschnitt (all): jede geübte sicher.
 * - noch schwierig: mindestens 1/3 der geübten;
 * - noch nicht geübt: keine geübt; sonst auf dem Weg.
 * `partial` = nach der Qualität sicher, aber der Mindestumfang fehlt („sicher im Geübten“, Stand bleibt „auf dem Weg“).
 */
export function groupStatusDetail(statuses: readonly LsStatus[], options: { all?: boolean } = {}): { status: LsStatus; partial: boolean } {
  const { sicher: sure, hilfe: help, practiced, total } = coverageOf(statuses);
  if (practiced === 0) return { status: "offen", partial: false };
  if (sure >= (options.all ? practiced : sureNeeded(practiced)) && help === 0) {
    return practiced >= coverageNeeded(total) ? { status: "sicher", partial: false } : { status: "weg", partial: true };
  }
  if (help > 0 && help >= practiced * RULES.chapterHelp - 1e-9) return { status: "hilfe", partial: false };
  return { status: "weg", partial: false };
}

export const groupStatus = (statuses: readonly LsStatus[], options: { all?: boolean } = {}): LsStatus => groupStatusDetail(statuses, options).status;

/** Einzel-Trio einer Übung: je Stufe Aufgaben, ohne Lösungsweg, sicher (Regel; „mastered“ ist veraltet und immer false) */
export function blockTrio(items: readonly LsItem[], levels: readonly Level[], mastered: number, state: readonly LsItem[] = items): Trio {
  // Länge aus dem Zeitraum (items), „sicher“ als Zustand über alle gespeicherten Runden (state) – wie überall in der App
  const trio: Trio = {};
  for (const level of levels) {
    const own = items.filter((item) => item.level === level);
    trio[level] = { tasks: own.length, solved: okCount(own), sure: levelStatusIn(state, level, levels, mastered) === "sicher", mastered: false };
  }
  return trio;
}

/** Einzel-Trio über mehrere Übungen (Kapitel, Abschnitt): Aufgaben summiert, „sicher“ je Stufe nach groupStatus */
export function groupTrio(blocks: readonly { items: readonly LsItem[]; levels: readonly Level[]; mastered?: number; state?: readonly LsItem[] }[]): Trio {
  const trio: Trio = {};
  for (const level of [1, 2, 3] as Level[]) {
    const withLevel = blocks.filter((block) => block.levels.includes(level));
    if (!withLevel.length) continue;
    let tasks = 0, solved = 0;
    const statuses: LsStatus[] = [];
    for (const block of withLevel) {
      const own = block.items.filter((item) => item.level === level);
      tasks += own.length;
      solved += okCount(own);
      const state = block.state ?? block.items;
      statuses.push(state.length || (block.mastered ?? 0) >= level ? levelStatusIn(state, level, block.levels, block.mastered ?? 0) : "offen");
    }
    trio[level] = { tasks, solved, sure: groupStatus(statuses) === "sicher", mastered: false };
  }
  return trio;
}

const emptyCount = (): ClassTrioLevel => ({ sicher: 0, weg: 0, hilfe: 0, offen: 0 });

/**
 * Klassen-Trio: je Stufe die Kinder nach Stand – Regel wie beim Kapitel, auf die eine Stufe bezogen (levelStatusIn je
 * verteilter Übung, dann groupStatus). kids: je Kind die Aufgaben je Übung im Zeitraum (items), alle gespeicherten
 * Aufgaben (state) und die gemeisterte Stufe je Übung. Wie beim Kind: der Zeitraum entscheidet nur, OB ein Kind die Übung
 * geübt hat (sonst „noch nicht geübt“); der Stand selbst ist der Stand heute (state) – so zeigt das Klassen-Trio dasselbe
 * „sicher“ wie die Zeile des Kindes. Gemeistert zählt auch ohne Aufgabe im Zeitraum (die Stufen-Punkte bleiben).
 */
export function classTrio(kids: readonly { items: Map<string, readonly LsItem[]>; state?: Map<string, readonly LsItem[]>; mastered?: ReadonlyMap<string, number> }[], blocks: readonly { id: string; levels: readonly Level[] }[]): ClassTrio {
  const trio: ClassTrio = {};
  for (const level of [1, 2, 3] as Level[]) {
    const withLevel = blocks.filter((block) => block.levels.includes(level));
    if (!withLevel.length) continue;
    const count = emptyCount();
    for (const kid of kids) {
      const statuses = withLevel.map((block) => {
        const items = kid.items.get(block.id) ?? [];
        const mastered = kid.mastered?.get(block.id) ?? 0;
        return items.length || mastered >= level ? levelStatusIn(kid.state?.get(block.id) ?? items, level, block.levels, mastered) : "offen";
      });
      count[groupStatus(statuses)]++;
    }
    trio[level] = count;
  }
  return trio;
}

// ---------------------------------------------------------------------------
// Problemstellen

export interface ProblemInput {
  /** je Kind die Aufgaben dieser Übung */
  kids: { id: string; items: readonly LsItem[]; mistakes: readonly RoundMistake[][] }[];
  levels: readonly Level[];
}

export interface ProblemResult {
  /** betroffene Kinder (unter 50 % auf einer Stufe oder wiederkehrender Fehlercode) */
  kids: Set<string>;
  /** Stufe mit den meisten Kindern unter 50 % */
  level: Level;
  low: number;
}

/**
 * Problemstelle (Konzept 3, verschärft nach Kritik): auf einer Stufe liegen mindestens 3 Kinder und mindestens 30 % der
 * Kinder, die sie geübt haben, unter 50 % ohne Lösungsweg (letzte 10 Aufgaben der Stufe, ab 5 Aufgaben) – oder derselbe
 * Fehlercode kehrt bei ebenso vielen Kindern wieder (in mindestens 2 der letzten Runden). null = keine Problemstelle.
 */
export function problemOf(input: ProblemInput): ProblemResult | null {
  const practiced = input.kids.filter((kid) => kid.items.length > 0).length;
  if (practiced === 0) return null;
  // mindestens 3 Kinder UND mindestens 30 % der Kinder, die die Übung geübt haben (sonst trifft es fast jede Übung)
  const enough = (n: number) => n >= RULES.problemKids && n >= practiced * RULES.problemShare - 1e-9;
  let best: { level: Level; ids: string[] } | null = null;
  for (const level of input.levels) {
    const ids = input.kids.filter((kid) => {
      const own = kid.items.filter((item) => item.level === level);
      const last = own.slice(-RULES.window);
      return own.length >= RULES.helpMin && okCount(last) / last.length < RULES.helpShare;
    }).map((kid) => kid.id);
    if (enough(ids.length) && (!best || ids.length > best.ids.length)) best = { level, ids };
  }
  const byCode = new Map<string, Set<string>>();
  for (const kid of input.kids) {
    const rounds = new Map<string, number>();
    for (const round of kid.mistakes) for (const code of new Set(round.map((m) => m.code))) rounds.set(code, (rounds.get(code) ?? 0) + 1);
    for (const [code, n] of rounds) if (n >= 2) (byCode.get(code) ?? byCode.set(code, new Set()).get(code)!).add(kid.id);
  }
  const codeKids = [...byCode.values()].filter((set) => enough(set.size));
  if (!best && !codeKids.length) return null;
  const kids = new Set<string>(best?.ids ?? []);
  for (const set of codeKids) for (const id of set) kids.add(id);
  return { kids, level: best?.level ?? (input.levels.includes(2) ? 2 : input.levels[0] ?? 1), low: best?.ids.length ?? 0 };
}

// ---------------------------------------------------------------------------
// „Das fällt auf“

export interface RoundSummary {
  run: number;
  at: string;
  level: Level;
  tasks: number;
  ok: number;
  /** im 1. Versuch richtig */
  first?: number;
}

export interface UpResult { level: Level; k: number; first: RoundSummary[]; last: RoundSummary[]; before: { ok: number; tasks: number }; now: { ok: number; tasks: number }; delta: number }

const sum = (rounds: readonly RoundSummary[]) => rounds.reduce((acc, r) => ({ ok: acc.ok + r.ok, tasks: acc.tasks + r.tasks }), { ok: 0, tasks: 0 });

/**
 * Fortschritt an einer Übung und Stufe: die letzten 3 Runden mindestens 25 Prozentpunkte besser als die ersten 3 (je
 * mindestens 10 Aufgaben). Bei weniger als 6 Runden je 2 (erste und letzte überschneiden sich nie).
 */
export function progressOf(rounds: readonly RoundSummary[]): UpResult | null {
  const k = Math.min(3, Math.floor(rounds.length / 2));
  if (k < 2) return null;
  const first = rounds.slice(0, k);
  const last = rounds.slice(-k);
  const before = sum(first), now = sum(last);
  if (before.tasks < RULES.upMinTasks || now.tasks < RULES.upMinTasks) return null;
  const delta = (now.ok / now.tasks - before.ok / before.tasks) * 100;
  if (delta < RULES.upPoints - 1e-9) return null;
  return { level: rounds[0].level, k, first, last, before, now, delta };
}

export interface ErrResult { code: string; tag: string; rule: string | null; rounds: number; of: number; n: number; fixed: number; last: string; level: Level }

/** Wiederkehrender Fehler: derselbe Fehlercode in mindestens 3 der letzten 4 Runden einer Übung (Runden zeitlich sortiert) */
export function recurringError(rounds: readonly { at: string; level: Level; mistakes: readonly RoundMistake[] }[]): ErrResult | null {
  const last = rounds.slice(-RULES.errRounds);
  if (last.length < RULES.errMin) return null;
  const byCode = new Map<string, ErrResult>();
  for (const round of last) {
    for (const mistake of round.mistakes) {
      const entry = byCode.get(mistake.code) ?? { code: mistake.code, tag: mistake.tag, rule: mistake.rule ?? null, rounds: 0, of: last.length, n: 0, fixed: 0, last: round.at, level: round.level };
      entry.rounds++;
      entry.n += mistake.n;
      entry.fixed += mistake.fixed ?? 0;
      entry.last = round.at;
      entry.level = round.level;
      if (!entry.rule && mistake.rule) entry.rule = mistake.rule;
      byCode.set(mistake.code, entry);
    }
  }
  const hits = [...byCode.values()].filter((entry) => entry.rounds >= RULES.errMin).sort((a, b) => b.rounds - a.rounds || b.n - a.n);
  return hits[0] ?? null;
}

/** Schultage (Mo–Fr ohne Ferien und Feiertage in Niedersachsen) nach `lastDay` bis einschließlich `today` (JJJJ-MM-TT) */
export function schoolDaysBetween(lastDay: string, today: string): number {
  const start = new Date(lastDay + "T12:00:00Z");
  const end = new Date(today + "T12:00:00Z");
  let n = 0;
  for (const d = new Date(start.getTime() + 86400000); d <= end; d.setUTCDate(d.getUTCDate() + 1)) if (isSchoolDay(d.toISOString().slice(0, 10))) n++;
  return n;
}

/** Median (ganze Zahl, bei gerader Anzahl gerundetes Mittel der beiden mittleren) */
export function median(values: readonly number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/** Wortstufen für Kinder (Konzept 6.3): fast keine < 20 % ≤ etwa ein Viertel < 40 % ≤ ungefähr die Hälfte < 65 % ≤ die meisten < 85 % ≤ fast alle */
export function shareWords(pct: number): string {
  if (pct < 20) return "fast keine";
  if (pct < 40) return "etwa ein Viertel";
  if (pct < 65) return "ungefähr die Hälfte";
  if (pct < 85) return "die meisten";
  return "fast alle";
}
