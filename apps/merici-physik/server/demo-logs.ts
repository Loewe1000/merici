// Plausible Lösungsprotokolle für Demo-Runden: echte Aufgabe aus dem Generator, bei „second“/„failed“
// eine simulierte falsche Eingabe (typischer Fehler aus `mistakes`, sonst knapp daneben). Die Bewertung
// jeder Prüfung kommt aus checkStep – das Protokoll ist also in sich stimmig.
// Wird nur dynamisch geladen (index.ts), weil es die Aufgaben-Generatoren braucht.

import type { GapInput, Level, Rng, Step, Task } from "../src/content/types.ts";
import type { Outcome } from "../src/content/progress.ts";
import { mistakeCode } from "../src/content/progress.ts";
import type { CheckLog, StepLog, TaskLog } from "../src/shared/api-types.ts";
import { checkStep, collectGaps, formatInput, solutionInput, type AnyGap } from "../src/content/check.ts";
import { getBlockDef } from "../src/content/blocks/index.ts";
import { generateTask } from "../src/content/blocks/registry.ts";
import { comboKey, resolveMethods, type CalcMethodPrefs } from "@schule/luecken/src/content/methods.ts";

/** Aufgabe in der Fassung des Kindes, wie der Player sie protokolliert: ohne alt, mit verfahren */
function shownTask(task: Task, methods: CalcMethodPrefs | undefined): Task {
  const { alt: _alt, ...shown } = resolveMethods(task, methods ?? {});
  return shown;
}

/** methods = Verfahrenswahl des Kindes (fehlt = noch nicht gefragt → Standard), wie im Browser über resolveMethods */
export type DemoLogger = (blockId: string, level: Level, outcome: Outcome, rng: Rng, at: string, methods?: CalcMethodPrefs) => TaskLog | null;

/** Eine falsche Eingabe für eine Lücke (so falsch wie ein Kind es typischerweise macht). */
function wrongInput(gap: AnyGap, rng: Rng): GapInput {
  const correct = solutionInput(gap);
  const off = rng() < 0.5 ? -1 : 1;
  if ("gap" in gap) {
    switch (gap.gap) {
      case "number": {
        const typical = gap.mistakes?.length ? gap.mistakes[Math.floor(rng() * gap.mistakes.length)].value : null;
        const step = gap.decimal ? 0.1 : Math.max(1, 10 ** Math.max(0, String(Math.round(Math.abs(gap.answer))).length - 2));
        return { kind: "number", text: formatInput(typical ?? Math.round((gap.answer + off * step) * 1000) / 1000) };
      }
      case "select": return { kind: "select", index: (gap.answer + 1) % Math.max(2, gap.options.length) };
      case "bar": return { kind: "bar", value: gap.answer + off * (gap.snap ?? 1) };
      case "point": return { kind: "point", value: gap.answer + off * (gap.tolerance * 3 + 1) };
      case "shade": return { kind: "shade", cells: gap.cells.slice(0, Math.max(0, gap.answer - 1)) };
      case "gridpoint": return { kind: "gridpoint", value: [gap.answer[0] + 1, gap.answer[1]] };
      case "term": return { kind: "term", text: gap.mistakes?.[0]?.term ?? `(${gap.answer})+1` };
      case "equation": return { kind: "equation", text: gap.mistakes?.[0]?.equation ?? gap.answer.replace("=", "+1=") };
      case "interval": return { kind: "interval", text: gap.mistakes?.[0]?.interval ?? "[0; 1]" };
      case "angle": return { kind: "angle", value: (gap.answer + off * 10 + 360) % 360 };
      case "circle": return { kind: "circle", value: { center: gap.center, r: gap.r + (gap.tolerance ?? 0.2) * 3 + 0.4 } };
      case "slider": return { kind: "slider", value: gap.answer + off * gap.step * 2 };
      case "unitpoint": return { kind: "unitpoint", value: (gap.answer + 30) % 360 };
      case "hist": return { kind: "hist", values: gap.answer.map((h, i) => (i === 0 ? h + (gap.snap ?? 1) : h)) };
      case "konten": return { kind: "konten", values: gap.answer.map((h, i) => (i === 0 ? h + (gap.snap ?? 1) : h)) };
      case "kaestchen": return { kind: "kaestchen", cells: Array.from({ length: gap.n }, () => (gap.answer.strahlung === gap.n ? 2 : 1)) };
      case "freitext": return { kind: "freitext", text: "Pizza", ruling: { v: "falsch", src: "vorfilter", text: "Das ist kein Gerät." } };
      case "kisatz": return { kind: "kisatz", text: "Das weiß ich nicht.", ruling: { v: "falsch", src: "ki", text: "Das passt noch nicht zur Aufgabe." } };
      case "umstellen": return { kind: "umstellen", text: "x" };
      case "kraftpfeile": return correct.kind === "kraftpfeile" ? { kind: "kraftpfeile", pfeile: correct.pfeile.map((p, i) => (p && i === 0 ? [p[0], p[1], p[0] - (p[2] - p[0]), p[1] - (p[3] - p[1])] : p)), wahl: correct.wahl.slice(1) } : correct;
      case "zeiger": return correct.kind === "zeiger" ? { kind: "zeiger", pfeile: correct.pfeile.map((p, i) => (p && i === 0 ? [p[0], p[1], p[0] - (p[2] - p[0]), p[1] - (p[3] - p[1])] : p)) } : correct;
      case "feldlinien": return correct.kind === "feldlinien" ? { kind: "feldlinien", index: correct.index === null ? null : ((correct.index + 1) % Math.max(2, gap.bilder?.length ?? 2)), richtung: correct.richtung.map((r) => (r === 0 ? 0 : ((-r) as 1 | -1))), winkel: correct.winkel.map((w) => (w === null ? null : (w + 180) % 360)) } : correct;
      case "schaltplan": return correct.kind === "schaltplan" ? { kind: "schaltplan", teile: correct.teile, drahte: correct.drahte.slice(1), wahl: correct.wahl[0] === -1 ? [0] : correct.wahl.length > 1 ? correct.wahl.slice(1) : correct.wahl.length ? [-1] : [], umgelegt: correct.umgelegt.slice(1) } : correct;
      case "strahlengang": return correct.kind === "strahlengang" ? { kind: "strahlengang", wege: correct.wege.map((w, i) => (i === 0 ? w.map((p, k) => (k === w.length - 1 ? [p[0], p[1] + 3] as [number, number] : p)) : w)), punkte: correct.punkte.map((p) => (p ? [p[0] + 3, p[1]] as [number, number] : p)) } : correct;
      case "dreifinger": return correct.kind === "dreifinger" ? { kind: "dreifinger", wahl: correct.wahl.map((w) => (w === null ? null : w % 2 === 0 ? w + 1 : w - 1)) } : correct;
      case "magnete": return correct.kind === "magnete" ? { kind: "magnete", dreh: correct.dreh.map((d, i) => (i === 0 ? !d : d)), pole: correct.pole.map((p, i) => (i === 0 ? (p === 1 ? 2 : 1) : p)), wirkung: correct.wirkung.map((w, i) => (i === 0 ? (w === 1 ? 2 : 1) : w)) } : correct;
      case "schatten": return correct.kind === "schatten" ? { kind: "schatten", marken: correct.marken.map((m, i) => (i === 0 ? m + 2 : m)), lampe: correct.lampe === null ? null : correct.lampe + 2 } : correct;
      case "optikbank": return correct.kind === "optikbank" ? { kind: "optikbank", g: correct.g === null ? null : correct.g + 1.5, s: correct.s === null ? null : correct.s + 1.5, loch: correct.loch === null ? null : correct.loch + 0.4 } : correct;
      case "elektromagnet": return correct.kind === "elektromagnet" ? { kind: "elektromagnet", windungen: correct.windungen, batterien: correct.batterien === null ? null : Math.max(1, correct.batterien - 1), kern: correct.kern === null ? null : !correct.kern, an: correct.an, antwort: correct.antwort === null ? null : correct.antwort + 2 } : correct;
      case "sankey": return correct.kind === "sankey" ? (gap.modus === "zahl" ? { kind: "sankey", wahl: [], zahl: String((Number(correct.zahl.replace(",", ".")) || 0) + 5) } : { kind: "sankey", wahl: correct.wahl.length ? correct.wahl.map((i) => (i + 1) % Math.max(2, gap.bild.baender.length)) : [0], zahl: "" }) : correct;
      case "ladung": return correct.kind === "ladung" ? { kind: "ladung", striche: correct.striche > 0 ? correct.striche + 2 : 0, richtung: correct.richtung === 0 ? 0 : correct.richtung === 1 ? 2 : 1, wirkung: correct.wirkung.map((w, i) => (i === 0 ? (w === 1 ? 2 : 1) : w)), zeichen: correct.zeichen.map((z, i) => (i === 0 && z !== 0 ? (z === 1 ? 2 : 1) : z)) } : correct;
      case "elektronenkreis": return correct.kind === "elektronenkreis" ? { kind: "elektronenkreis", pfeile: correct.pfeile.map((p) => (p === 0 ? 2 : p === 1 ? 2 : 1) as 0 | 1 | 2) } : correct;
      case "mond": return correct.kind === "mond" ? { kind: "mond", pos: correct.pos === null ? null : (correct.pos + 1) % 8 } : correct;
      case "groesse": return { kind: "groesse", value: String(gap.answer * 1000).replace(".", ","), unit: gap.unit };
      case "kettenbau": { const slots = [...gap.answer.slots].reverse(); const same = slots.every((id, i) => id === gap.answer.slots[i]); return { kind: "kettenbau", slots: same ? slots.map(() => null) : slots, arrows: [...gap.answer.arrows] }; }
      case "boxplot": { const a = gap.answer; return { kind: "boxplot", values: [a.min, a.median, a.q1, a.q3, a.max] }; }
      case "curve": { const own = correct.kind === "curve" ? correct : { points: [], level: null }; return { kind: "curve", points: own.points.map(([x, y], i) => [x, y + (i === 0 ? off : 0)] as [number, number]), level: own.level }; }
      case "pie": case "strip": {
        const snap = gap.snap ?? 5;
        const values = [...gap.answer];
        const from = values.findIndex((value) => value >= snap);
        values[from] -= snap;
        values[(from + 1) % values.length] += snap;
        return { kind: gap.gap, values } as GapInput;
      }
    }
  }
  if (correct.kind === "choice" && gap.t === "choice") {
    const wrong = gap.options.map((_, i) => i).find((i) => !gap.answer.includes(i)) ?? 0;
    return { kind: "choice", indices: [wrong] };
  }
  if (correct.kind === "sort") return { kind: "sort", order: [...correct.order].reverse() };
  if (correct.kind === "match") return { kind: "match", pairs: [...correct.pairs.slice(1), correct.pairs[0]] };
  return correct;
}

function check(step: Pick<Step, "content">, inputs: GapInput[], at: string): CheckLog {
  return { inputs, status: checkStep(step, inputs).map((v) => v.status), at };
}

export function createDemoLogger(): DemoLogger {
  return (blockId, level, outcome, rng, at, methods) => {
    const def = getBlockDef(blockId);
    if (!def) return null;
    const task = shownTask(generateTask(def, level, rng), methods);
    let t = Date.parse(at);
    const stamp = () => new Date((t += 20_000 + Math.floor(rng() * 40_000))).toISOString();
    // Welcher Schritt ging schief? (bei mehreren Schritten meist der letzte)
    const troubleStep = task.steps.length - 1;
    const steps: StepLog[] = task.steps.map((step, index) => {
      const gaps = collectGaps(step);
      const right = gaps.map(solutionInput);
      const wrong = () => {
        // Eine Lücke falsch, die anderen richtig
        const pick = Math.floor(rng() * Math.max(1, gaps.length));
        return gaps.map((gap, i) => (i === pick ? wrongInput(gap, rng) : right[i]));
      };
      if (outcome === "first" || index !== troubleStep || gaps.length === 0) {
        return { checks: [check(step, right, stamp())], hintOpened: false, solutionShown: false };
      }
      if (outcome === "second") {
        return { checks: [check(step, wrong(), stamp()), check(step, right, stamp())], hintOpened: rng() < 0.2, solutionShown: false };
      }
      // zwei verschiedene falsche Versuche (ein Kind wiederholt selten exakt dieselbe Eingabe)
      const firstTry = wrong();
      let secondTry = wrong();
      for (let i = 0; i < 4 && JSON.stringify(secondTry) === JSON.stringify(firstTry); i++) secondTry = wrong();
      return { checks: [check(step, firstTry, stamp()), check(step, secondTry, stamp())], hintOpened: rng() < 0.3, solutionShown: true };
    });
    return { task, outcome, steps };
  };
}

/** Fehlerarten einer Übung und Stufe, wie sie der Generator vorsieht (Code, Stichwort, Regel) – für Demo-Runden */
export type DemoMistakes = (blockId: string, level: Level, methods?: CalcMethodPrefs) => { code: string; tag: string; rule?: string }[];

export function createDemoMistakes(): DemoMistakes {
  const cache = new Map<string, { code: string; tag: string; rule?: string }[]>();
  // je Verfahrenswahl eigene Liste: Fehlerarten (und Stichwörter) der Fassung, die das Kind sieht – auch solche, die es
  // nur in einem Verfahren gibt
  return (blockId, level, methods) => {
    const key = blockId + "|" + level + "|" + comboKey(methods ?? {});
    const hit = cache.get(key);
    if (hit) return hit;
    const found = new Map<string, { code: string; tag: string; rule?: string }>();
    const def = getBlockDef(blockId);
    if (def) {
      let seed = 7;
      const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
      for (let i = 0; i < 12 && found.size < 4; i++) {
        let task;
        try { task = shownTask(generateTask(def, level, rng), methods); } catch { continue; }
        for (const step of task.steps) {
          for (const gap of collectGaps(step)) {
            for (const m of ((gap as { mistakes?: { code?: string; tag?: string; rule?: string }[] }).mistakes ?? [])) {
              const code = mistakeCode(m);
              if (code && m.tag && !found.has(code)) found.set(code, { code, tag: m.tag.slice(0, 60), ...(m.rule ? { rule: m.rule } : {}) });
            }
          }
        }
      }
    }
    const list = [...found.values()];
    cache.set(key, list);
    return list;
  };
}
