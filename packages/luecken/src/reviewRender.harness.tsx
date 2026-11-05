// Prüfansicht ohne Browser: je Übung × Stufe mehrere Beispiele (feste Seeds wie in ReviewScreen) so rendern wie die Prüfseite
// (Aufgabe, Lösung und Lösungsweg, Tipps und Rückmeldungen) und Abstürze melden. Abgefangene Darstellungsfehler (ErrorBoundary meldet sie über fetch an
// /api/client-error) werden hier mit Text und Stack gesammelt; auch die Fehleranzeigen im Markup zählen.
// Aufruf: apps/<app>/scripts/pruefansicht.mts (startet Vite im Server-Modus).
import { act } from "react";
import { createRoot } from "react-dom/client";
import { createRng } from "@schule/kern/src/content/rng";
import { generateTask, getBlockDef } from "@app/src/content";
import { reviewSeed } from "./shared/review";
import type { Level, Task } from "@app/src/content";
import { ReviewPanels } from "./ui/review/ReviewScreen";
import { gapOptionLists } from "./ui/review/gapOptions";
import { collectGaps } from "@app/src/content";

const BROKEN = /ct-broken|notice-error|Diese Darstellung lässt sich|Diese Aufgabe lässt sich/;

export async function main(blockIds: string[], args: string[]): Promise<boolean> {
  const samples = Number(args[0]) > 0 ? Number(args[0]) : 3;
  const only = args[1];
  const errors: string[] = [];
  (globalThis as unknown as { fetch: unknown }).fetch = async (_url: string, init?: { body?: string }) => {
    try { const body = JSON.parse(init?.body ?? "{}"); errors.push(`${body.message} | ${String(body.stack).split("\n").slice(1, 4).join(" / ")}`); } catch { /* egal */ }
    return { ok: true };
  };
  const render = async (node: React.ReactElement) => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => { root.render(node); });
    const out = container.innerHTML;
    await act(async () => { root.unmount(); });
    container.remove();
    return out;
  };
  let units = 0, bodies = 0, wrong = 0, gapsWithoutList = 0, selectGaps = 0;
  const problems: string[] = [];
  for (const id of blockIds) {
    if (only && id !== only) continue;
    const def = getBlockDef(id);
    if (!def) { problems.push(`${id}: kein Generator`); wrong++; continue; }
    for (const level of [1, 2, 3] as Level[]) {
      units++;
      for (let sample = 0; sample < samples; sample++) {
        let task: Task;
        try { task = generateTask(def, level, createRng(reviewSeed(sample))); } catch (error) { problems.push(`${id} S${level} Bsp ${sample + 1}: Erzeugen scheitert: ${(error as Error).message}`); wrong++; continue; }
        let shownMarkup = "";
        const variants: [string, React.ReactElement][] = [["Prüfansicht", <ReviewPanels key="a" task={structuredClone(task)} />]];
        for (const [name, node] of variants) {
          errors.length = 0;
          let markup = "";
          try { markup = await render(node); } catch (error) { markup = "ct-broken " + (error as Error).message; }
          bodies++;
          shownMarkup = markup;
          if (markup.length < 40 || BROKEN.test(markup) || errors.length) { wrong++; problems.push(`${id} Stufe ${level} Bsp ${sample + 1} ${name}: ${errors[0] ?? "leer oder Fehleranzeige"}`); }
        }
        // jede Auswahl-Lücke braucht in der Prüfansicht ihre Optionsliste (mit der richtigen Antwort markiert)
        for (const step of task.steps) {
          const selects = collectGaps(step).filter((gap) => (gap as { gap?: string }).gap === "select") as unknown as { options: string[]; answer: number }[];
          const lists = gapOptionLists(step);
          selectGaps += selects.length;
          if (lists.length !== selects.length || (selects.length > 0 && !shownMarkup.includes("rv-option")) || lists.some((list, i) => list.options.length !== selects[i].options.length || !list.options[selects[i].answer]?.answer)) { gapsWithoutList++; problems.push(`${id} Stufe ${level} Bsp ${sample + 1}: Auswahl-Lücke ohne vollständige Optionsliste`); }
        }
      }
    }
  }
  console.log(`Prüfansicht: ${units} Einheiten, ${bodies} Darstellungen, Abstürze/leer ${wrong}, Auswahl-Lücken ${selectGaps}, davon ohne Liste ${gapsWithoutList}`);
  for (const line of problems.slice(0, 40)) console.log(line);
  return wrong + gapsWithoutList === 0;
}
