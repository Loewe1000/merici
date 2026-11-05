// Ist eine Eingabe leer? (Art ohne „leer“: null)
import { type GapInput } from "@app/src/content";
import { chainEmpty } from "@app/src/content/eqchain";
import { lueckenNodes } from "../registry";

/** ist die Eingabe leer? (Text leer, Punkt/Säule/Wahl nicht gesetzt); null = Art ohne „leer“ (Sortieren, Zuordnen …) */
export function inputEmpty(input: GapInput | undefined): boolean | null {
  if (!input) return true;
  switch (input.kind) {
    case "number": case "term": case "equation": case "interval": return !input.text.trim();
    case "select": return input.index === null;
    case "point": case "bar": case "gridpoint": case "angle": return input.value === null;
    case "curve": return input.points.length === 0;
    case "slider": case "unitpoint": return input.value === null;
    case "hist": return input.values.every((v) => v === null);
    case "boxplot": return input.values === null;
    case "choice": return input.indices.length === 0;
    case "eqchain": return chainEmpty(input);
    default: return lueckenNodes().inputEmpty?.(input) ?? null;
  }
}
