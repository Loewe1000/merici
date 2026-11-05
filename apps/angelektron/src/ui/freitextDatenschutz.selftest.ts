// Datenschutz-Selbsttest, Teil Oberfläche (aufgerufen von src/content/freitext-datenschutz.selftest.ts): rendert JEDEN Knoten mit KI-Freitext
// (alle Übungen, alle Stufen, mehrere Startwerte) mit dem echten Baustein (Server-Rendering, Lücken-Kontext im Modus „edit“) und schlägt fehl,
// wenn der feste Hinweis über dem Eingabefeld fehlt. Liegt neben den Ansichten (nicht in src/content), weil der Server-Build kein DOM kennt.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GapContext, type GapState } from "@schule/luecken/src/ui/content/gapContext";
import { blockDefs } from "../content/index";
import { generateTask } from "../content/blocks/registry";
import { collectGaps, emptyInput } from "../content/check";
import { createRng } from "../content/rng";
import { KI_HINWEIS } from "../content/physik/freitext-datenschutz";
import type { Content, GapInput } from "../content/types";
import { NODE_VIEWS } from "./content/nodeViews.app";

type Fail = (where: string, message: string) => void;

/** Inhaltsknoten, die ein KI-Eingabefeld zeigen (neue Arten hier eintragen; der Test prüft, dass es zu jeder eine Ansicht gibt) */
export const KI_KNOTEN: readonly string[] = ["freitext", "kisatz"];

function rendere(node: Content, input: GapInput, mode: GapState["mode"]): string {
  const draw = (node as { draw: object }).draw;
  const View = NODE_VIEWS.get(node.t) as unknown as (props: { node: Content }) => unknown;
  const state: GapState = {
    indexOf: (gap) => (gap === draw ? 0 : -1),
    inputs: [input], set: () => {}, active: 0, activate: () => {}, marks: [null], mode,
  };
  return renderToStaticMarkup(createElement(GapContext.Provider, { value: state }, createElement(View as never, { node } as never)));
}

export function runDatenschutzUi(fail: Fail, seeds = 14): { knoten: number; bloecke: string[] } {
  const w = "Datenschutz-Hinweis";
  for (const art of KI_KNOTEN) if (!NODE_VIEWS.has(art)) fail(w, `Knotenart ${art} hat keine Ansicht`);
  const bloecke = new Set<string>();
  let knoten = 0;
  for (const def of blockDefs) {
    for (const level of def.levels) {
      for (let n = 1; n <= seeds; n++) {
        const task = generateTask(def, level, createRng(level * 7000 + n * 31 + 5));
        for (const [index, step] of task.steps.entries()) {
          const nodes: Content[] = [];
          const walk = (list: readonly Content[]) => { for (const c of list) { if (KI_KNOTEN.includes(c.t)) nodes.push(c); } };
          walk(step.content);
          for (const node of nodes) {
            knoten++;
            bloecke.add(def.id);
            const where = `${w}: ${def.id} Stufe ${level} Seed ${n} Schritt ${index + 1}`;
            const gap = collectGaps(step).find((g) => g === (node as { draw: object }).draw);
            if (!gap) { fail(where, "Lücke des Knotens nicht gefunden"); continue; }
            const html = rendere(node, emptyInput(gap), "edit");
            if (!html.includes(KI_HINWEIS)) fail(where, "der Datenschutz-Hinweis fehlt über dem Eingabefeld");
            if (!/<(input|textarea)\b/.test(html)) fail(where, "kein Eingabefeld gerendert (die Prüfung wäre wirkungslos)");
            if (html.indexOf(KI_HINWEIS) > html.search(/<(input|textarea)\b/)) fail(where, "der Hinweis steht nicht über dem Eingabefeld");
            if (/—|\s–\s/.test(html)) fail(where, "Gedankenstrich in der Darstellung");
          }
        }
      }
    }
  }
  return { knoten, bloecke: [...bloecke].sort() };
}
