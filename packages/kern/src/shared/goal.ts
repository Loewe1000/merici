// Ziel „sicher“ für Kinder: Zielstufe, Punkteleiste der letzten 5 Aufgaben, „Noch N richtige Aufgaben“ (Wort aus dem Profil) und die Texte dazu,
// dazu die Bausteine der Runde „bis ich sicher bin“ (Aufgaben der Zielstufe, Stoppbedingung, Text am Rundenende).
// Reine Funktionen für Client UND Server-Tests, für alle Apps gleich (Kern). Die Regel selbst steht NUR in sure.ts (levelStatus);
// hier wird sie nie nachgebaut, sondern mit den Aufgaben der Zielstufe aufgerufen. So rechnet der Server nach dem Speichern
// denselben Stand. Das Wort für „Aufgabe geklappt“ („ohne Lösungsweg“, Informatik „nicht gescheitert“) kommt aus dem Profil
// (`geklappt`), nie aus einem Vergleich mit dem App-Namen.
// Die Apps reichen die Namen aus src/shared/goal.ts weiter (export * from "@schule/kern/src/shared/goal").

import type { Level } from "../content/exercise";
import { LEVEL_NAME } from "@app/src/shared/lernstand";
import { levelStatus, type LsItem } from "./sure";
import { geklapptWorte } from "./leicht";

export { geklapptWorte };

/** Eine Aufgabe einer Stufe für die Regel „sicher“: geklappt (ok)? und in welcher Runde (Kennung der gespeicherten Runde) */
export interface RecentItem { ok: boolean; run: number }

/** Punkte der Leiste = die letzten so vielen Aufgaben der Zielstufe */
export const GOAL_DOTS = 5;
/** Der Server liefert je Stufe höchstens so viele letzte Aufgaben (mehr braucht levelStatus nicht: Fenster 10, Runde bis 5 zurück) */
export const RECENT_PER_LEVEL = 10;
/** Runde „bis ich sicher bin“: höchstens so viele Aufgaben */
export const UNTIL_SURE_MAX = 15;
/** Bleibt das Kind unterhalb des Ziels, kommt die Karte „Weiter auf mittel?“ frühestens nach so vielen weiteren Aufgaben erneut (Vorgabe: frühestens 4; 6, damit es nicht wie Druck wirkt) */
export const GOAL_CARD_GAP = 6;

export type RecentByLevel = Partial<Record<Level, readonly RecentItem[]>>;

/** Zielstufe: ab ihr zählt eine Übung als sicher (mittel; bei nur leicht diese; ohne mittel schwer). Wie sureLevels im Server. */
export const goalLevel = (levels: readonly Level[]): Level => {
  const high = levels.filter((level) => level >= 2);
  return (high.length ? Math.min(...high) : levels.length ? Math.max(...levels) : 2) as Level;
};

/** Stufen über dem Ziel („Extra“, bei mittel als Ziel: schwer) */
export const extraLevels = (levels: readonly Level[]): Level[] => levels.filter((level) => level > goalLevel(levels));

/** Gibt es ein Ziel zum Zeigen? Nur bei mehr als einer Stufe. */
export const hasGoal = (levels: readonly Level[]): boolean => levels.length > 1;

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Aufgaben einer Stufe als Lernstand-Aufgaben (älteste zuerst) */
export const lsItemsOf = (items: readonly RecentItem[] | undefined, level: Level): LsItem[] => (items ?? []).map((item) => ({ level, ok: item.ok, at: "", run: item.run }));

/** Neue Rundenkennung: größer als jede bisherige (der Server vergibt später die Kennung der gespeicherten Runde, ebenfalls größer) */
export function nextRun(recent: RecentByLevel | undefined): number {
  let max = 0;
  for (const items of Object.values(recent ?? {})) for (const item of items ?? []) if (item.run > max) max = item.run;
  return max + 1;
}

/**
 * Aufgaben einer Stufe: die bisherigen plus die der laufenden Runde (eigene Kennung `run`; nur Aufgaben dieser Stufe,
 * ohne ähnliche Aufgaben, die stehen nie in den Ergebnissen).
 */
export function levelItemsWith(recent: RecentByLevel | undefined, level: Level, round: readonly { level: Level; ok: boolean }[], run: number): LsItem[] {
  return [
    ...lsItemsOf(recent?.[level], level),
    ...round.filter((item) => item.level === level).map((item): LsItem => ({ level, ok: item.ok, at: "", run })),
  ];
}

/** Ist die Stufe nach den bisherigen Aufgaben sicher (levelStatus)? */
export const levelSureIn = (recent: RecentByLevel | undefined, level: Level): boolean => levelStatus(lsItemsOf(recent?.[level], level)) === "sicher";

/**
 * Wie viele weitere richtige Aufgaben (ohne Lösungsweg) fehlen, bis die Regel „sicher“ ergibt? 0 = schon sicher.
 * Mit levelStatus selbst gerechnet: richtige Aufgaben werden angehängt, bis die Stufe sicher ist (höchstens 12, nach 5 richtigen
 * einer neuen Runde sind die letzten 5 alle richtig). Eine einzige Quelle der Regel, keine zweite Zählung.
 * `run` = Kennung, die die angehängten Aufgaben tragen: in einer laufenden Runde die der Runde (es geht in derselben Runde weiter,
 * für die „letzte Runde ab 80 %“ zählt dann die ganze Runde), sonst eine neue Runde (Standard).
 */
export function needMore(items: readonly LsItem[], run?: number): number {
  if (levelStatus(items) === "sicher") return 0;
  const level = items[0]?.level ?? 2;
  const runOf = run ?? items.reduce((max, item) => Math.max(max, item.run), 0) + 1;
  const list = [...items];
  for (let n = 1; n <= 12; n++) {
    list.push({ level, ok: true, at: "", run: runOf });
    if (levelStatus(list) === "sicher") return n;
  }
  return 12;
}

export type GoalDot = "ok" | "miss" | "open";

/**
 * Die Punkte: letzte Aufgaben der Zielstufe (voll = geklappt, miss = nicht geklappt), der Rest noch offen.
 * `show` = so viele Punkte (Standard 5). In einer langen Runde „bis ich sicher bin“ zählt die Regel (strongLastRound) die GANZE
 * Runde, nicht nur die letzten 5: dort zeigt die Leiste alle Aufgaben der Runde auf der Zielstufe (höchstens UNTIL_SURE_MAX).
 */
export function goalDots(items: readonly { ok: boolean }[], show: number = GOAL_DOTS): GoalDot[] {
  const last = items.slice(-show).map((item): GoalDot => (item.ok ? "ok" : "miss"));
  return [...last, ...Array.from({ length: Math.max(0, show - last.length) }, (): GoalDot => "open")];
}

/** Wie viele Punkte? Mehr als 5 nur, wenn die laufende Runde mehr als 5 Aufgaben auf der Zielstufe hat. */
export const dotCount = (roundGoalItems: number): number => Math.min(UNTIL_SURE_MAX, Math.max(GOAL_DOTS, roundGoalItems));

export interface GoalBarModel {
  level: Level;
  /** Name der Zielstufe (LEVEL_NAME) */
  name: string;
  dots: GoalDot[];
  /** Zielstufe schon sicher */
  sure: boolean;
  /** weitere richtige Aufgaben bis sicher (0 = sicher) */
  need: number;
  /** noch nichts auf der Zielstufe geübt */
  untouched: boolean;
  /** der Hauptsatz */
  main: string;
  /** zweite, kleine Zeile (leer, wenn die Zielstufe schon sicher ist) */
  sub: string | null;
  /** in einer langen Runde zählt die ganze Runde (mehr als 5 Punkte) */
  wholeRound: boolean;
}

/** Die Sätze der Leiste: alle Texte an einer Stelle, Stufennamen aus LEVEL_NAME */
export function goalTexts(args: { level: Level; need: number; sure: boolean; untouched: boolean; extra?: Level; wholeRound?: boolean }, words = geklapptWorte()): { main: string; sub: string | null } {
  const name = LEVEL_NAME[args.level];
  if (args.sure) return { main: args.extra ? `Auf ${name} bist du sicher. ${cap(LEVEL_NAME[args.extra])} ist dein Extra.` : `Auf ${name} bist du sicher.`, sub: null };
  // Wortlaut der Regel: wie in strongLastRound (ganze Runde mit mindestens 80 %, also mindestens 4 von 5), nie eine feste Fehlerzahl
  const rule = args.wholeRound
    ? `Sicher: Alle Punkte dieser Runde zählen, höchstens 1 von 5 darf ${words.miss} sein. Auch der 2. Versuch zählt.`
    : `Sicher: 4 der letzten 5 Aufgaben auf ${name} ${words.ok}. Auch der 2. Versuch zählt.`;
  if (args.untouched) return { main: `Schaffe 4 von 5 Aufgaben auf ${name}, dann bist du sicher.`, sub: rule };
  return { main: `Noch ${args.need} ${words.gut} ${args.need === 1 ? "Aufgabe" : "Aufgaben"} auf ${name}, dann bist du sicher.`, sub: rule };
}

/**
 * Modell der Leiste unter der Stufenwahl und in der Runde. null bei Übungen mit nur einer Stufe.
 * sureLevel = höchste sichere Stufe laut Server (zählt mit: ist schwer sicher, gilt auch mittel als sicher);
 * roundItems = Aufgaben der laufenden Runde (in der Runde „bis ich sicher bin“; sonst leer), run = deren Kennung.
 */
export function goalBar(args: { levels: readonly Level[]; recent?: RecentByLevel; sureLevel?: number; roundItems?: readonly { level: Level; ok: boolean }[]; run?: number }): GoalBarModel | null {
  if (!hasGoal(args.levels)) return null;
  const level = goalLevel(args.levels);
  const run = args.run ?? nextRun(args.recent);
  const items = levelItemsWith(args.recent, level, args.roundItems ?? [], run);
  // wie im Lernstand (levelStatusIn): ist eine höhere Stufe sicher, gilt auch die Zielstufe als sicher
  const sure = (args.sureLevel ?? 0) >= level || args.levels.some((one) => one >= level && levelStatus(levelItemsWith(args.recent, one, args.roundItems ?? [], run)) === "sicher");
  const roundGoal = (args.roundItems ?? []).filter((item) => item.level === level).length;
  const shown = dotCount(roundGoal);
  // in der Runde geht es in derselben Runde weiter (Kennung der Runde), auf der Startseite beginnt eine neue
  const need = sure ? 0 : needMore(items, args.roundItems ? args.run : undefined);
  const untouched = items.length === 0;
  const extra = extraLevels(args.levels)[0];
  const wholeRound = shown > GOAL_DOTS;
  return { level, name: LEVEL_NAME[level], dots: goalDots(items, shown), sure, need, untouched, wholeRound, ...goalTexts({ level, need, sure, untouched, extra, wholeRound }) };
}

/**
 * Zielstufe schon sicher? Dann gibt es „bis ich sicher bin“ nicht. Der Server-Stand (sureLevel, mit höheren Stufen und
 * Altbestand) und die letzten Aufgaben (levelStatus) entscheiden gemeinsam; fehlen beide Angaben, ist sie es nicht.
 */
export function goalSure(levels: readonly Level[], progress: { sureLevel?: number; recent?: RecentByLevel } | null | undefined): boolean {
  const level = goalLevel(levels);
  return (progress?.sureLevel ?? 0) >= level || levels.some((one) => one >= level && levelSureIn(progress?.recent, one));
}

/** Wird „bis ich sicher bin“ angeboten? Nur bei mehreren Stufen und solange die Zielstufe noch nicht sicher ist. */
export const untilSureOffered = (levels: readonly Level[], progress: { sureLevel?: number; recent?: RecentByLevel } | null | undefined): boolean =>
  hasGoal(levels) && !goalSure(levels, progress);

// ---------------------------------------------------------------------------
// Runde „bis ich sicher bin“

/** Knopf in der Anzahl-Auswahl */
export const UNTIL_SURE_LABEL = "bis ich sicher bin";

/** Frage, wenn die gestartete Stufe sicher ist, das Ziel aber höher liegt: genau diese Texte */
export function goalCardText(from: Level, goal: Level): { question: string; yes: string; no: string } {
  const low = LEVEL_NAME[from];
  const high = LEVEL_NAME[goal];
  return { question: `${cap(low)} klappt schon! Sicher wirst du nur auf ${high}. Weiter auf ${high}?`, yes: `Auf ${high} weiter`, no: `Noch auf ${low} üben` };
}

export type UntilSureEnd = { kind: "sure" | "near" | "below"; text: string };

/**
 * Satz am Ende einer Runde „bis ich sicher bin“:
 * sure = Zielstufe sicher geworden; below = Zielstufe nicht erreicht, das Kind blieb auf einer sicheren niedrigeren Stufe;
 * near = Ziel nicht erreicht: auf der Zielstufe (Punkte zeigen, wie nah) oder unten geblieben, ohne dass die Stufe dort sicher wäre (eigener Satz).
 */
export function untilSureEnding(args: { goal: Level; finalLevel: Level; goalIsSure: boolean; finalIsSure: boolean }): UntilSureEnd {
  const goalName = LEVEL_NAME[args.goal];
  if (args.goalIsSure) return { kind: "sure", text: `Geschafft! Auf ${goalName} bist du jetzt sicher.` };
  if (args.finalLevel < args.goal && args.finalIsSure) {
    return { kind: "below", text: `Auf ${LEVEL_NAME[args.finalLevel]} bist du jetzt sicher. Für „sicher“ fehlt noch ${goalName}, probier es beim nächsten Mal dort.` };
  }
  if (args.finalLevel < args.goal) {
    return { kind: "near", text: `Auf ${LEVEL_NAME[args.finalLevel]} bist du noch nicht sicher. Für „sicher“ fehlt noch ${goalName}, probier es beim nächsten Mal dort.` };
  }
  return { kind: "near", text: "Noch nicht ganz sicher, aber die Punkte zeigen, wie nah du dran bist. Mach beim nächsten Mal weiter." };
}

/** „Aufgabe 3 · höchstens 15“ in der Kopfzeile einer offenen Runde */
export const openRoundText = (index: number, max: number) => `Aufgabe ${index} · höchstens ${max}`;

/**
 * Pausierte Runde „bis ich sicher bin“ (Snapshot der Sitzung): offen = true; fertig, wenn die Obergrenze erreicht ist oder das Ziel
 * erreicht wurde (wie BlockSession.untilSureReached). Für die Pausenkarte („höchstens 15“, „Runde fertig“); null bei festen Runden.
 */
export function untilPauseInfo(session: unknown): { finished: boolean; done: number } | null {
  const snap = session as { until?: { goal: Level; recent?: RecentByLevel; max: number; run: number }; items?: { level: Level; outcome?: string }[] } | null | undefined;
  const until = snap?.until;
  if (!snap || !until || !Array.isArray(snap.items)) return null;
  const round = snap.items.map((item) => ({ level: item.level, ok: item.outcome !== "failed" }));
  const reached = ([1, 2, 3] as Level[]).some((level) => level >= until.goal && levelStatus(levelItemsWith(until.recent, level, round, until.run)) === "sicher");
  return { finished: round.length >= until.max || (round.length > 0 && reached), done: round.length };
}

// ---------------------------------------------------------------------------
// Bausteine für Stufenwahl, Stand und Start (alle Apps gleich)

/** Der Server liefert je Stufe höchstens so viele letzte Aufgaben: siehe RECENT_PER_LEVEL */
/**
 * Die Aufgaben einer Runde in die letzten Aufgaben je Stufe einrechnen (Stand lokal fortschreiben, wenn der Server-Stand fehlt):
 * je Stufe die alten plus die neuen, höchstens RECENT_PER_LEVEL, älteste zuerst.
 */
export function recentAfter(before: RecentByLevel | undefined, round: readonly { level: Level; ok: boolean }[], run: number): Partial<Record<Level, RecentItem[]>> {
  const out: Partial<Record<Level, RecentItem[]>> = {};
  for (const level of [1, 2, 3] as Level[]) {
    const old = before?.[level] ?? [];
    const added = round.filter((item) => item.level === level).map((item): RecentItem => ({ ok: item.ok, run }));
    if (old.length || added.length) out[level] = [...old, ...added].slice(-RECENT_PER_LEVEL);
  }
  return out;
}

/**
 * Marke am Rand einer Stufe in der Stufenwahl: Zielstufe = „goal“ (ZIEL), die Stufen darüber „extra“ (EXTRA), darunter keine.
 * Nur bei Übungen mit Ziel (hasGoal); sonst überall null.
 */
export function levelTag(level: Level, levels: readonly Level[], withGoal: boolean = hasGoal(levels)): "goal" | "extra" | null {
  if (!withGoal) return null;
  const goal = goalLevel(levels);
  return level === goal ? "goal" : level > goal ? "extra" : null;
}

/** Marke an einer Stufe: „sicher“ ab der Zielstufe, darunter „geschafft“ („auf leicht geschafft“); null = noch nicht. Eine Quelle für Stufenwahl und Karten. */
export function stageMark(level: Level, levels: readonly Level[], top: number): { kind: "sicher" | "geschafft"; text: string } | null {
  if (top < level) return null;
  return level >= goalLevel(levels) ? { kind: "sicher", text: "sicher" } : { kind: "geschafft", text: `auf ${LEVEL_NAME[level]} geschafft` };
}
