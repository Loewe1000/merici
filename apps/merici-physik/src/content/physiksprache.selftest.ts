// Sprachprüfung der Physik-Übungen (von selftest.ts aufgerufen): In keinem erzeugten Text eines Physik-Blocks (alle Stufen, viele Seeds:
// Anweisung, Tipp, Lösungsweg, Fehlerhinweise, Auswahl-Optionen, Diagramme) stehen Wörter, die wir im Unterricht nicht benutzen
// („Lichtenergie“, „Lageenergie“, „Wärmeenergie“, „Elektroenergie“, „Energie geht verloren“, „verbraucht“, „Wärme steigt auf“ …).
// Einzige Ausnahme: Sprechblasen im Klassenchat („wer-hat-recht“, Textknoten mit bubble: true) dürfen Alltagswörter enthalten, sonst nirgends.
import { collectGaps, type AnyGap } from "./check";
import { blockDefs, books } from "./index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import { isBubble } from "./energie.selftest";
import type { Task } from "./types";

type Fail = (where: string, message: string) => void;

const FORBIDDEN = /Lichtenergie|Lageenergie|Wärmeenergie|Elektroenergie|Elektroenergie|geht verloren|gehen verloren|verloren gegangen|verbraucht|Wärme steigt|Wärme steigen|Verlust|verlier|Energieverlust|Stromenergie|Klangenergie|Federenergie|Nahrungsenergie|Hitzeenergie|Fallenergie|Brennenergie|Dehnenergie|Lautenergie|Sonnenenergie/i;
/** Blöcke, die Alltagswörter zum Richtigstellen nennen dürfen (derzeit keine) */
const QUOTING = new Set<string>();
/** Physik-Bücher des Katalogs */
const PHYSIK_BOOKS = new Set(["physik-7"]);

function strings(node: unknown, out: string[] = []): string[] {
  if (typeof node === "string") out.push(node);
  else if (Array.isArray(node)) node.forEach((item) => strings(item, out));
  else if (isBubble(node)) return out; // Sprechblase im Klassenchat („Wer hat recht?“): dort sind Alltagswörter erlaubt
  else if (node && typeof node === "object") Object.values(node).forEach((item) => strings(item, out));
  return out;
}

/** richtige Antworten einer Lücke als Texte */
function answersOf(gap: AnyGap): string[] {
  if ("gap" in gap) return gap.gap === "select" ? [gap.options[gap.answer]] : [];
  if (gap.t === "choice") return gap.answer.map((i) => gap.options[i]);
  if (gap.t === "match") return gap.answer.map((i) => gap.right[i]);
  return [];
}

export function runPhysikSpracheSelftest(fail: Fail, seeds = 40) {
  const ids = new Set<string>();
  for (const book of books) if (PHYSIK_BOOKS.has(book.id)) for (const chapter of book.chapters) for (const section of chapter.sections) for (const block of section.blocks) ids.add(block.id);
  let checked = 0;
  for (const def of blockDefs) {
    if (!ids.has(def.id)) continue;
    for (const level of def.levels) for (let seed = 1; seed <= seeds; seed++) {
      const where = `Sprache ${def.id} L${level} seed ${seed}`;
      let task: Task;
      try { task = generateTask(def, level, createRng(seed * 104729 + level)); } catch (error) { fail(where, "Exception: " + (error as Error).message); continue; }
      checked++;
      if (!QUOTING.has(def.id)) {
        const bad = strings([task.intro, task.steps]).find((text) => FORBIDDEN.test(text));
        if (bad) fail(where, `unerlaubtes Wort: „${bad.slice(0, 100)}“`);
        continue;
      }
      // Alltagswörter nur als Auswahl/Frage: richtige Antworten, Erklärung, Tipp und Lösungsweg bleiben sauber
      for (const [index, stepItem] of task.steps.entries()) {
        const at = `${where} Schritt ${index + 1}`;
        for (const gap of collectGaps(stepItem)) for (const answer of answersOf(gap)) if (FORBIDDEN.test(answer)) fail(at, `richtige Antwort mit unerlaubtem Wort: „${answer}“`);
        // Erklärung darf Paare „Alltagswort → Fachwort“ zeigen
        const clean = strings([stepItem.hint, stepItem.explanation.includes("→") ? "" : stepItem.explanation, (stepItem.worked ?? []).map((w) => w.show)]).find((text) => FORBIDDEN.test(text));
        if (clean) fail(at, `Tipp/Erklärung mit unerlaubtem Wort: „${clean.slice(0, 100)}“`);
        for (const line of stepItem.worked ?? []) {
          // Lösungsweg: Alltagswörter nur im Satz „… sagt man im Alltag“
          if (FORBIDDEN.test(line.text) && !/sagt man im Alltag|nicht mehr|sagen wir nicht/.test(line.text)) fail(at, `Lösungsweg mit unerlaubtem Wort: „${line.text.slice(0, 100)}“`);
        }
      }
    }
  }
  if (!checked) fail("Sprache", "keine Physik-Blöcke gefunden");
}
