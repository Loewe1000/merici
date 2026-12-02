// Automatischer Prüfbericht für einen Block: npx tsx scripts/audit-block.ts <blockId> [seeds] [dump]
// Prüft je Stufe deterministisch:
// - Musterlösung wird als richtig erkannt (checkStep)
// - jeder hinterlegte Fehlerwert erzeugt eine Fehlermeldung (und ob der gezielte Text ankommt)
// - Fehlerwerte, die nicht eingebbar sind (Kommazahl ohne decimal/money)
// - Kollisionen: Fehlerwert trifft die Antwort einer anderen Lücke
// - Antwort-Leaks: why/rule/next/nextShow (hart) und short/message (weich) nennen andere Lösungen
// - unerreichbare Auswahl-Antworten, Zeilenanker außerhalb, doppelte Aufgaben
// Dump: npx tsx scripts/dump-tasks.ts <blockId> <dump> <level>

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { lintFigures } from "@schule/luecken/src/content/lint.selftest";
import { blockDefs, checkGap, checkStep, collectGaps, createRng, generateTask, locateBlock, solutionInput, stepStatus, type AnyGap, type Level, type Task } from "../src/content/index";

declare const process: { argv: string[]; env: Record<string, string | undefined>; exit(code: number): never; cwd(): string };

const [id, seedsArg = "10000", dumpArg = "0"] = process.argv.slice(2);
const def = blockDefs.find((block) => block.id === id);
if (!def) {
  console.error(`Unbekannte Block-ID „${id}“ – kein Generator registriert.`);
  process.exit(1);
}
const SEEDS = Math.max(1, Number(seedsArg) || 10000);
const DUMP = Math.max(0, Number(dumpArg) || 0);
const OUT = join(process.env.MM_AUDIT_OUT ?? join(tmpdir(), "merici-physik-audit"), id);
mkdirSync(OUT, { recursive: true });

type Example = { seed: number; step: number; gap: number; detail: string };
class Counter {
  count = 0;
  examples: Example[] = [];
  add(item: Example) {
    this.count++;
    if (this.examples.length < 5) this.examples.push(item);
  }
  render(name: string): string | null {
    if (!this.count) return null;
    return `${name}: ${this.count}\n    ${this.examples.map((item) => `S${item.seed}/Schritt${item.step >= 0 ? item.step + 1 : item.step}/Lücke${item.gap >= 0 ? item.gap + 1 : item.gap} ${item.detail}`).join("\n    ")}`;
  }
}

function formatValue(value: number): string {
  return String(value).replace(".", ",");
}

/** Enthält der Text die Zahl als eigenes Wort? (wie im Selbsttest) */
function mentionsNumber(text: string, value: number): boolean {
  const spaces = /[\u202f\u00a0\u2009]/g;
  const variants = [...new Set([
    formatValue(value).replace(spaces, " "),
    formatValue(value).replace(spaces, "").replace(/ /g, ""),
    String(value).replace(".", ","),
  ])];
  const clean = text.replace(spaces, " ");
  return variants.some((item) => new RegExp(`(^|[^\\d,])${item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[ ]?")}(?![\\d]|,\\d)`).test(clean));
}

function textsOf(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((item) => textsOf(item, out));
  else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) if (key !== "worked" && key !== "mistakes") textsOf(item, out);
  }
  return out;
}

function answersOf(gaps: AnyGap[]): (number | null)[] {
  return gaps.map((gap) => {
    if ("gap" in gap && gap.gap === "number") return gap.answer;
    if ("gap" in gap && gap.gap === "bar") return gap.answer;
    if ("gap" in gap && gap.gap === "point") return gap.answer;
    if ("gap" in gap && gap.gap === "angle") return gap.answer;
    return null;
  });
}

function wrongInput(gap: AnyGap, mistake: Record<string, unknown>): unknown | null {
  if ("gap" in gap) {
    switch (gap.gap) {
      case "number": {
        const value = mistake.value as number;
        return { kind: "number", text: gap.money ? value.toFixed(2).replace(".", ",") : formatValue(value) };
      }
      case "select": return { kind: "select", index: mistake.option as number };
      case "bar": return { kind: "bar", value: mistake.value as number };
      case "point": return { kind: "point", value: mistake.value as number };
      case "gridpoint": return { kind: "gridpoint", value: mistake.at as [number, number] };
      case "term": return { kind: "term", text: mistake.term as string };
      case "equation": return { kind: "equation", text: mistake.equation as string };
      case "interval": return { kind: "interval", text: mistake.interval as string };
      default: return null;
    }
  }
  switch (gap.t) {
    case "choice": {
      const option = mistake.option as number;
      if (gap.answer.includes(option)) return { kind: "choice", indices: gap.answer.filter((item) => item !== option) };
      return { kind: "choice", indices: [option] };
    }
    case "sort": return { kind: "sort", order: mistake.order as number[] };
    case "match": {
      const pairs = [...gap.answer];
      pairs[mistake.left as number] = mistake.right as number;
      return { kind: "match", pairs };
    }
  }
}

const lines: string[] = [];

for (const level of def.levels) {
  const exceptions = new Counter();
  const solutionFail = new Counter();
  const missingMessage = new Counter();
  /** Fehlerwert ist (auf die getippten Stellen) eine gröbere Rundung/Toleranzlage der Lösung: Rundungs-Anmerkung statt Fehler – so gewollt */
  const roundingRemark = new Counter();
  const figureIssues = new Counter();
  const wrongMessage = new Counter();
  const nonEnterable = new Counter();
  const collisions = new Counter();
  const hardLeaks = new Counter();
  const softLeaks = new Counter();
  const rowOut = new Counter();
  const choiceCorrect = new Map<string, Map<number, number>>();
  const answerValues = new Map<string, Set<string>>();
  const keys = new Set<string>();
  let tasks = 0;
  let steps = 0;
  let stepsOk = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    let task: Task;
    try {
      task = generateTask(def, level as Level, createRng(seed * 7919 + level));
    } catch (error) {
      exceptions.add({ seed, step: -1, gap: -1, detail: (error as Error).message });
      continue;
    }
    tasks++;
    keys.add(task.key);
    lintFigures(id, task, (_block, message) => figureIssues.add({ seed, step: -1, gap: -1, detail: message }));
    task.steps.forEach((step, stepIndex) => {
      const gaps = collectGaps(step);
      steps++;
      const verdicts = checkStep(step, gaps.map(solutionInput));
      if (stepStatus(verdicts) === "ok") stepsOk++;
      else solutionFail.add({ seed, step: stepIndex, gap: -1, detail: JSON.stringify(verdicts.map((v) => v.status)) });
      const answers = answersOf(gaps);
      gaps.forEach((gap, gapIndex) => {
        const mistakeList = (gap as { mistakes?: Record<string, unknown>[] }).mistakes ?? [];
        const hasWorked = (step.worked?.length ?? 0) > 0;
        if ("gap" in gap && gap.gap === "number") {
          const key = `S${stepIndex}.L${gapIndex}`;
          const list = answerValues.get(key) ?? new Set<string>();
          list.add(formatValue(gap.answer));
          answerValues.set(key, list);
        }
        if (!("gap" in gap) && gap.t === "choice") {
          const map = choiceCorrect.get(`S${stepIndex}.L${gapIndex}`) ?? new Map<number, number>();
          for (const index of gap.answer) map.set(index, (map.get(index) ?? 0) + 1);
          choiceCorrect.set(`S${stepIndex}.L${gapIndex}`, map);
        }
        for (const mistake of mistakeList) {
          if (mistake.remark === true) continue;
          const input = wrongInput(gap, mistake);
          if (input) {
            const verdict = checkGap(gap, input as never);
            const code = "code" in verdict ? String(verdict.code ?? "") : "";
            if (verdict.status === "remark" && (code.startsWith("rund.") || verdict.message === mistake.message)) {
              roundingRemark.add({ seed, step: stepIndex, gap: gapIndex, detail: `${code || "Anmerkung (Toleranz)"} input=${JSON.stringify(input)}` });
            } else if (verdict.status !== "error") {
              missingMessage.add({ seed, step: stepIndex, gap: gapIndex, detail: `status=${verdict.status} input=${JSON.stringify(input)}` });
            } else if ("message" in verdict && typeof verdict.message === "string" && verdict.message.trim() && verdict.message !== mistake.message) {
              wrongMessage.add({ seed, step: stepIndex, gap: gapIndex, detail: `erwartet „${String(mistake.message).slice(0, 55)}“ – erhalten „${verdict.message.slice(0, 55)}“` });
            }
          }
          if (hasWorked && mistake.why !== undefined) {
            const row = mistake.row;
            const max = (step.worked?.length ?? 1) - 1;
            if (typeof row !== "number" || !Number.isInteger(row) || row < 0 || row > max) {
              rowOut.add({ seed, step: stepIndex, gap: gapIndex, detail: `row=${String(row)} (0…${max})` });
            }
          }
          if ("gap" in gap && gap.gap === "number" && !gap.decimal && !gap.money) {
            const value = mistake.value as number;
            if (typeof value === "number" && !Number.isInteger(value)) {
              nonEnterable.add({ seed, step: stepIndex, gap: gapIndex, detail: `Fehlerwert ${formatValue(value)} ohne decimal/money` });
            }
          }
          if ("gap" in gap && gap.gap === "number") {
            const value = mistake.value as number;
            if (typeof value === "number") {
              answers.forEach((answer, otherIndex) => {
                if (otherIndex === gapIndex || answer === null || Math.abs(value - answer) > 1e-9) return;
                collisions.add({ seed, step: stepIndex, gap: gapIndex, detail: `Fehlerwert ${formatValue(value)} = Antwort von Lücke ${otherIndex + 1}` });
              });
            }
          }
          const ownAnswer = "gap" in gap && gap.gap === "number" ? gap.answer : null;
          const fields: { name: string; texts: string[]; hard: boolean }[] = [];
          for (const key of ["why", "rule", "next"] as const) {
            const value = mistake[key];
            if (typeof value === "string" && value.trim()) fields.push({ name: key, texts: [value], hard: true });
          }
          if (Array.isArray(mistake.nextShow)) fields.push({ name: "nextShow", texts: textsOf(mistake.nextShow), hard: true });
          for (const key of ["message", "short"] as const) {
            const value = mistake[key];
            if (typeof value === "string" && value.trim()) fields.push({ name: key, texts: [value], hard: false });
          }
          for (const field of fields) {
            for (const text of field.texts) {
              answers.forEach((answer, otherIndex) => {
                if (otherIndex === gapIndex || answer === null) return;
                if (ownAnswer !== null && Math.abs(answer - ownAnswer) < 1e-9) return;
                if (!mentionsNumber(text, answer)) return;
                const detail = `${field.name} nennt Antwort ${formatValue(answer)} von Lücke ${otherIndex + 1}: „${text.slice(0, 70)}…“`;
                (field.hard ? hardLeaks : softLeaks).add({ seed, step: stepIndex, gap: gapIndex, detail });
              });
            }
          }
        }
      });
    });
  }
  lines.push(`\n=== ${id} · Stufe ${level} · ${SEEDS} Seeds ===`);
  lines.push(`Aufgaben: ${tasks}, verschiedene Fingerabdrücke: ${keys.size}`);
  lines.push(`Schritte mit richtiger Musterlösung: ${stepsOk}/${steps}`);
  for (const [name, counter] of [
    ["Exceptions", exceptions], ["Musterlösung falsch", solutionFail], ["Fehler ohne Meldung", missingMessage],
    ["falscher Meldungstext", wrongMessage], ["nicht eingebbare Fehlerwerte", nonEnterable], ["Kollision Fehlerwert↔andere Antwort", collisions],
    ["harte Leaks (why/rule/next/nextShow↔andere Antwort)", hardLeaks], ["weiche Leaks (message/short↔andere Antwort)", softLeaks],
    ["Zeilenanker außerhalb", rowOut], ["Fehlerwert = Rundungs-/Toleranz-Anmerkung (gewollt, kein Fehler)", roundingRemark], ["Figuren-Lint (560/340 px)", figureIssues],
  ] as const) {
    const rendered = counter.render(name);
    if (rendered) lines.push(rendered);
  }
  for (const [key, map] of choiceCorrect) {
    const options = [...map.keys()].sort((a, b) => a - b);
    lines.push(`${key} richtige Optionen: ${options.join(",") || "keine"} (Häufigkeit ${options.map((option) => map.get(option)).join("/")})`);
  }
  for (const [key, values] of [...answerValues.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    lines.push(`${key} Antwortwerte: ${values.size} verschiedene`);
  }
  if (DUMP > 0) {
    const file = `${OUT}/${id}-L${level}.txt`;
    try {
      const text = execFileSync("npx", ["tsx", "scripts/dump-tasks.ts", id, String(DUMP), String(level)], { cwd: process.cwd(), encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
      writeFileSync(file, text);
      lines.push(`Dump: ${file} (${DUMP} Varianten)`);
    } catch (error) {
      lines.push(`Dump fehlgeschlagen: ${(error as Error).message}`);
    }
  }
}

const location = locateBlock(id);
lines.push(`\nKatalog: ${location ? `${location.book.title} · ${location.chapter.title} · ${location.section.title} · ${location.block.title}` : "nicht im Katalog"}`);
writeFileSync(`${OUT}/report.txt`, lines.join("\n"));
console.log(lines.join("\n"));
