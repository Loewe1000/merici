// Gespielte Runden im Rahmen des Kerns ohne Browser: jsdom, gespielt wird über den Testzugriff window.__mmPlayer (nur Entwicklung: füllt
// Musterlösung bzw. eine falsche Eingabe, prüft, geht weiter). Die Ergebnisse müssen den Erwartungen entsprechen:
//   - Ergebnis je Spielweise: richtig = „first“, erst falsch dann richtig = „second“, zweimal falsch = „failed“,
//   - Protokoll je Aufgabe (Fingerabdruck, ein Eintrag je Schritt, Prüfungen) und Rundenergebnis (Ergebnis je Aufgabe, ähnliche Aufgabe),
//   - gesicherte Pausen-Stände sind Version 2 und tragen die Stelle; Fortsetzen aus v2 und aus einem v1-Stand (so schrieb ihn der frühere
//     Player) führt zum selben Ergebnis,
//   - Vorschau, Musterlösung und Rückschau (ExerciseBody) zeigen die Aufgabe.
// Aufruf: apps/<app>/scripts/frame-play.mts (startet Vite im Server-Modus), npm run test:frames.
import { act } from "react";
import { createRoot } from "react-dom/client";
import { createRng } from "@schule/kern/src/content/rng";
import { generateTask } from "@app/src/content/blocks/registry";
import { blockDefs } from "@app/src/content/blocks/index";
import { collectGaps, solutionInput } from "./content/check";
import { type GapInput, type Level, type Task } from "./content/types";
import { type Outcome } from "@app/src/content";
import type { TaskLog } from "@app/src/shared/api-types";
import { PracticeRound } from "./ui/PracticeRound";
import { ReviewBodyView, TaskBodyView } from "./ui/TaskBody";
import { FixedTaskSource, type PausePos, type PlayerSnapshot, type PlayerSnapshotV2, type RoundPause, type RoundRecord } from "./ui/round";
import { toV1 } from "./testkit/snapshotV1";

type Scenario = "right" | "wrong-right" | "wrong-wrong" | "wrong-wrong-twin";
interface Player {
  task: Task; stepIdx: number; mode: string; gaps: object[]; isTwin: boolean;
  fill(inputs: GapInput[]): void; solution(): GapInput[]; advance(): void; check(force?: boolean): void;
}
const player = () => (window as unknown as { __mmPlayer: Player }).__mmPlayer;
const flush = (fn: () => void) => act(async () => { fn(); await new Promise((resolve) => setTimeout(resolve, 0)); });

export interface Played { logs: TaskLog[]; finished: RoundRecord | null; saves: { snapshot: PlayerSnapshot; pos: PausePos }[]; steps: string[] }

/** Zeitstempel und zufälliges Lob ausblenden, Schlüssel sortieren */
export function normalize(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value, (key, item) => {
    if (key === "at" && typeof item === "string" && /^\d{4}-\d\d-\d\dT/.test(item)) return "T";
    if (key === "feedback" && item && typeof item === "object" && (item as { tone?: string }).tone === "good") return { ...(item as object), text: "Lob" };
    if (item && typeof item === "object" && !Array.isArray(item)) return Object.fromEntries(Object.entries(item).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
    return item;
  }));
}

/** erster Unterschied zweier Werte als Pfad (für die Ausgabe) */
export function firstDiff(a: unknown, b: unknown, path = ""): string | null {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)) {
    const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
    for (const key of keys) {
      const found = firstDiff((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], path + "." + key);
      if (found) return found;
    }
  }
  return `${path}: ${JSON.stringify(a)?.slice(0, 120)} ≠ ${JSON.stringify(b)?.slice(0, 120)}`;
}

/** Eingaben des Schritts aus der Musterlösung einer anderen Aufgabe derselben Übung; null, wenn sie zufällig auch für diese stimmen oder nicht passen */
function wrongFor(task: Task, wrongTask: Task | null, stepIdx: number): GapInput[] | null {
  const other = wrongTask?.steps[stepIdx];
  if (!other) return null;
  const mine = collectGaps(task.steps[stepIdx]);
  const theirs = collectGaps(other);
  if (mine.length !== theirs.length) return null;
  const wrong = theirs.map(solutionInput);
  return JSON.stringify(wrong) === JSON.stringify(mine.map(solutionInput)) ? null : wrong;
}

export async function play(task: Task, wrongTask: Task | null, twin: Task | null, scenario: Scenario, resumeFrom?: { snapshot: PlayerSnapshot; draft?: GapInput[] | null }): Promise<Played | null> {
  const out: Played = { logs: [], finished: null, saves: [], steps: [] };
  Math.random = () => 0.1;
  // Zugriff der vorigen Übung weg: Knobelrätsel haben eine eigene Ansicht ohne Testzugriff und werden hier übersprungen
  delete (window as unknown as { __mmPlayer?: Player }).__mmPlayer;
  let source = new FixedTaskSource([task]);
  // eine schon verbuchte Aufgabe (Stand nach dem Ergebnis) zählt die Quelle nicht noch einmal: wie die wiederhergestellte Sitzung der App
  if (resumeFrom?.snapshot.recorded) (source as unknown as { index: number }).index = 1;
  if (twin && scenario === "wrong-wrong-twin") source = Object.assign(source, { twin: () => structuredClone(twin) });
  const pause: RoundPause = {
    resume: resumeFrom?.snapshot ?? null,
    draft: resumeFrom?.draft ?? null,
    save: (snapshot, pos) => { out.saves.push({ snapshot: structuredClone(snapshot), pos }); },
    draftInputs: () => {}, onPause: () => {}, onDiscard: () => {}, begin: () => {}, watchStale: () => () => {},
  };
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(<PracticeRound source={source} title="Test" pause={pause} onQuit={() => {}} onFinish={(record) => { out.finished = record; }} onLog={(entry) => out.logs.push(structuredClone(entry))} examples={false} />);
  });
  let attempts = 0;
  let ok = true;
  for (let guard = 0; guard < 80 && !out.finished; guard++) {
    const p = player();
    if (!p) { ok = false; break; }
    if (p.mode === "edit") {
      const inputs = p.isTwin || scenario === "right" ? p.solution() : (scenario === "wrong-right" && attempts >= 1) ? p.solution() : wrongFor(p.task, wrongTask, p.stepIdx);
      if (!inputs) { ok = false; break; }
      if (!p.isTwin && scenario !== "right") attempts++;
      if (attempts > 6) { ok = false; break; }
      await flush(() => player().fill(inputs));
      await flush(() => player().check(true));
      out.steps.push(`check:${player().mode}`);
    } else {
      await flush(() => player().advance());
      out.steps.push("advance");
    }
  }
  await act(async () => { root.unmount(); });
  container.remove();
  return ok ? out : null;
}

function sampleTasks(limit: number) {
  const stride = Math.max(1, Math.floor(blockDefs.length / limit));
  const list: { id: string; level: Level; task: Task; wrong: Task; twin: Task }[] = [];
  blockDefs.forEach((def, index) => {
    if (index % stride) return;
    const level = def.levels[Math.min(1, def.levels.length - 1)];
    try {
      list.push({
        id: def.id, level,
        task: generateTask(def, level, createRng(level * 1000 + 1)),
        wrong: generateTask(def, level, createRng(level * 1000 + 7)),
        twin: generateTask(def, level, createRng(level * 1000 + 3)),
      });
    } catch { /* Generator wirft: überspringen */ }
  });
  return list;
}

const milder = { count: 0 };
const EXPECTED: Record<Scenario, Outcome> = { "right": "first", "wrong-right": "second", "wrong-wrong": "failed", "wrong-wrong-twin": "failed" };

/** Was ein gespielter Lauf nach außen gegeben haben muss (Fehlertext oder null) */
function expectations(sample: { task: Task }, scenario: Scenario, played: Played): string | null {
  const { task } = sample;
  const outcome = EXPECTED[scenario];
  if (!played.finished) return "Runde nicht beendet";
  if (played.logs.length !== 1) return `${played.logs.length} Protokolle statt 1`;
  const log = played.logs[0];
  // eine „falsche“ Eingabe, die das Prüfen doch gelten lässt (offene Bereiche, mehrere Lösungswege), ergibt ein milderes Ergebnis: nur zählen
  const rank: Record<Outcome, number> = { first: 0, second: 1, failed: 2 };
  if (log.outcome !== outcome && !(scenario !== "right" && rank[log.outcome] < rank[outcome])) return `Ergebnis ${log.outcome} statt ${outcome}`;
  if (log.outcome !== outcome) milder.count++;
  if (log.task.key !== task.key) return "Fingerabdruck im Protokoll weicht ab";
  if (log.steps.length !== task.steps.length) return `${log.steps.length} Schrittprotokolle statt ${task.steps.length}`;
  if (!log.steps.some((step) => step && step.checks.length > 0)) return "keine Prüfung protokolliert";
  if (JSON.stringify(played.finished.outcomes) !== JSON.stringify([log.outcome])) return `Rundenergebnis ${JSON.stringify(played.finished.outcomes)}`;
  if (!played.saves.length) return "kein Pausen-Stand gesichert";
  for (const save of played.saves) {
    if (save.snapshot.v !== 2) return `Pausen-Stand v${save.snapshot.v} statt v2`;
    if (save.pos.index !== 0) return "Stelle im Pausen-Stand";
  }
  return null;
}

export async function main(args: string[]) {
  // MathLive (Ersatz) gleich laden: ein Nachladen mitten im Lauf ließe den Modul-Lader des Servers warten
  await (await import("./ui/content/mathLive")).loadMathLive();
  const limit = Number(args[0] ?? 40);
  const only = args[1];
  let played = 0, skipped = 0, wrong = 0;
  const problems: string[] = [];
  for (const sample of sampleTasks(limit)) {
    if (only && sample.id !== only) continue;
    for (const scenario of ["right", "wrong-right", "wrong-wrong", "wrong-wrong-twin"] as Scenario[]) {
      const result = await play(structuredClone(sample.task), structuredClone(sample.wrong), sample.twin, scenario);
      if (!result) { skipped++; continue; }
      played++;
      const problem = expectations(sample, scenario, result);
      if (problem) { wrong++; problems.push(`${sample.id} ${scenario}: ${problem}`); }
    }
  }
  console.log(`Gespielt ${played} Läufe (übersprungen ${skipped}), Erwartung verfehlt ${wrong}, davon milder als erwartet (falsche Eingabe wurde angenommen) ${milder.count}`);

  // Pausieren und Fortsetzen: aus dem v2-Stand und aus dem v1-Stand (früherer Player) kommt dasselbe heraus
  let resumeRuns = 0, resumeWrong = 0;
  for (const sample of sampleTasks(Math.max(10, Math.floor(limit / 3)))) {
    if (only && sample.id !== only) continue;
    const first = await play(structuredClone(sample.task), structuredClone(sample.wrong), null, "wrong-right");
    if (!first || first.saves.length < 2) continue;
    const picks = [...new Set([1, Math.floor(first.saves.length / 2), first.saves.length - 1])].filter((i) => i >= 0 && i < first.saves.length);
    for (const index of picks) {
      const snapshot = first.saves[index].snapshot as PlayerSnapshotV2;
      const viaV2 = await play(structuredClone(sample.task), null, null, "right", { snapshot: structuredClone(snapshot) });
      const viaV1 = await play(structuredClone(sample.task), null, null, "right", { snapshot: toV1(structuredClone(snapshot)) });
      if (!viaV2 || !viaV1) { skipped++; continue; }
      resumeRuns++;
      const diff = firstDiff(normalize({ logs: viaV2.logs, finished: viaV2.finished }), normalize({ logs: viaV1.logs, finished: viaV1.finished }));
      if (diff) { resumeWrong++; problems.push(`${sample.id} Fortsetzen (Stand ${index}/${first.saves.length}): v1 weicht von v2 ab: ${diff}`); }
      else if (!viaV2.finished) { resumeWrong++; problems.push(`${sample.id} Fortsetzen (Stand ${index}): Runde nicht beendet`); }
      // ein schon gezählter Fehlversuch bleibt erhalten
      const fromErrors = (snapshot.view?.state as { runs?: { errors?: number }[] } | undefined)?.runs?.some((run) => (run?.errors ?? 0) > 0);
      if (fromErrors && viaV2.logs[0]?.outcome === "first") { resumeWrong++; problems.push(`${sample.id} Fortsetzen (Stand ${index}): Fehlversuch ging verloren`); }
    }
  }
  console.log(`Fortsetzen aus v2 und v1: ${resumeRuns} Läufe, Abweichungen ${resumeWrong}`);

  // Rückschau und Vorschau: die Aufgabe erscheint über ExerciseBody
  const html = async (node: React.ReactElement) => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => { root.render(node); });
    const out = container.innerHTML;
    await act(async () => { root.unmount(); });
    container.remove();
    return out;
  };
  let bodies = 0, bodiesWrong = 0;
  for (const sample of sampleTasks(Math.max(10, Math.floor(limit / 2)))) {
    if (only && sample.id !== only) continue;
    const playedOnce = await play(structuredClone(sample.task), structuredClone(sample.wrong), null, "wrong-right");
    const variants: [string, React.ReactElement][] = [
      ["Vorschau", <TaskBodyView key="a" task={structuredClone(sample.task)} solution={false} />],
      ["Lösung", <TaskBodyView key="b" task={structuredClone(sample.task)} solution />],
      ...(playedOnce?.logs[0] ? [["Rückschau", <ReviewBodyView key="c" task={structuredClone(playedOnce.logs[0].task)} steps={structuredClone(playedOnce.logs[0].steps)} />] as [string, React.ReactElement]] : []),
    ];
    for (const [name, node] of variants) {
      const markup = await html(node);
      bodies++;
      if (markup.length < 40 || /Diese Aufgabe (lässt sich gerade nicht|hat einen Fehler)/.test(markup)) { bodiesWrong++; problems.push(`${sample.id} ${name}: leer oder Fehleranzeige`); }
    }
  }
  console.log(`Rückschau/Vorschau (ExerciseBody): ${bodies} Darstellungen, leer oder fehlerhaft ${bodiesWrong}`);
  for (const line of problems.slice(0, 12)) console.log(line);
  return wrong + resumeWrong + bodiesWrong === 0 && played > 0 && milder.count <= Math.ceil(played / 20);
}
