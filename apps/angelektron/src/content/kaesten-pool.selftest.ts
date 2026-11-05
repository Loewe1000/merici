// Selbsttest „Kästchen-Lücken und Wortspeicher“, von selftest.ts aufgerufen:
//  Der Wortspeicher zeigt die Karten aller Kästchen-Lücken eines Diagramms. Darum gilt in jedem Diagramm mit Kästchen-Lücken:
//  1. jede Karte des Wortspeichers steht in jeder Kästchen-Lücke zur Auswahl (sonst: „Das passt hier nicht.“ für eine Karte, die man sieht)
//  2. jede Karte mit demselben Ein- und Ausgang wie das gesuchte Gerät gilt als richtig (Glühlampe und LED, Herdplatte und Heizplatte),
//     jede andere ist falsch
import { checkGap, collectGaps, type AnyGap } from "./check";
import { blockDefs, books } from "./index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import { IO } from "./blocks/util-energie";
import type { Level, SelectGap, Task } from "./types";

type Fail = (where: string, message: string) => void;

const isSelect = (x: unknown): x is SelectGap => !!x && typeof x === "object" && (x as { gap?: string }).gap === "select" && Array.isArray((x as SelectGap).options);

/** Kästchen-Lücken (Wandler-Auswahl) je Diagramm eines Schritts */
function kaestenJeDiagramm(task: Task): SelectGap[][] {
  const out: SelectGap[][] = [];
  for (const step of task.steps) for (const node of step.content) {
    if (node.t !== "flow") continue;
    const gaps: SelectGap[] = [];
    node.chain.forEach((link, pos) => {
      if (pos % 2 === 1 && link && typeof link === "object" && !Array.isArray(link) && "name" in link && isSelect(link.name)) gaps.push(link.name);
    });
    if (gaps.length) out.push(gaps);
  }
  return out;
}

export function runKaestenPoolSelftest(fail: Fail, seeds = 80) {
  const sig = (name: string) => (IO[name] ? `${IO[name].in}>${IO[name].out}` : `#${name}`);
  let diagramme = 0;
  for (const id of ["pfeile-beschriften", "welcher-wandler", "kette-fehlersuche"]) {
    const def = blockDefs.find((d) => d.id === id);
    if (!def) { fail("Kästchen-Pool", `Übung ${id} fehlt`); continue; }
    for (const level of def.levels as readonly Level[]) {
      for (let seed = 1; seed <= seeds; seed++) {
        const where = `Kästchen-Pool ${id} L${level} #${seed}`;
        let task: Task;
        try { task = generateTask(def, level, createRng(level * 1000 + seed)); } catch (error) { fail(where, `Aufgabe nicht erzeugt: ${(error as Error).message}`); continue; }
        for (const gaps of kaestenJeDiagramm(task)) {
          diagramme++;
          const pool = [...new Set(gaps.flatMap((g) => g.options))];
          gaps.forEach((gap, i) => {
            const answer = gap.options[gap.answer];
            for (const card of pool) {
              const index = gap.options.indexOf(card);
              if (index < 0) { fail(where, `Kästchen ${i + 1}: Karte „${card}“ steht im Wortspeicher, aber nicht zur Auswahl`); continue; }
              const verdict = checkGap(gap as AnyGap, { kind: "select", index }).status;
              const shouldBeOk = card === answer || sig(card) === sig(answer);
              if (shouldBeOk && verdict !== "ok") fail(where, `Kästchen ${i + 1}: „${card}“ passt wie „${answer}“, wird aber abgelehnt`);
              if (!shouldBeOk && verdict === "ok") fail(where, `Kästchen ${i + 1}: „${card}“ passt nicht wie „${answer}“, gilt aber als richtig`);
            }
          });
        }
      }
    }
  }
  if (diagramme === 0) fail("Kästchen-Pool", "keine Diagramme mit Kästchen-Lücken gefunden");
}

/**
 * Rückmeldung und Tipp („So kommst du weiter“) sind nie wortgleich: Die erste Rückmeldung nach einem Fehler wiederholt nicht den Tipp,
 * den das Kind schon vor dem Versuch lesen kann.
 */
export function runRueckmeldungTippSelftest(fail: Fail, seeds = 30) {
  const ids = new Set<string>();
  for (const book of books) if (book.id === "physik-7") for (const chapter of book.chapters) for (const section of chapter.sections) for (const block of section.blocks) ids.add(block.id);
  const norm = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();
  for (const def of blockDefs) {
    if (!ids.has(def.id)) continue;
    for (const level of def.levels as readonly Level[]) for (let seed = 1; seed <= seeds; seed++) {
      const where = `Rückmeldung/Tipp ${def.id} L${level} #${seed}`;
      let task: Task;
      try { task = generateTask(def, level, createRng(level * 1000 + seed)); } catch { continue; }
      for (const [index, step] of task.steps.entries()) {
        const tipp = norm(step.hint ?? "");
        if (!tipp) continue;
        for (const gap of collectGaps(step)) {
          const mistakes = (gap as { mistakes?: { message?: string }[] }).mistakes ?? [];
          for (const mistake of mistakes) if (mistake.message && norm(mistake.message) === tipp) fail(where, `Schritt ${index + 1}: Rückmeldung ist wortgleich mit dem Tipp: „${mistake.message.slice(0, 80)}“`);
        }
      }
    }
  }
}
