import { targetOf, type PixelSetup, type PixelState } from "../../../course/universes/pixel";

/**
 * Wie Nutrotto/Nutrina am Rand der Leinwand auf das Malen reagiert (3D- wie 2D-Ansicht). Dezent: ein Nicken beim ersten
 * richtigen Feld und danach nur bei jedem dritten, ein schiefer Kopf bei jedem zweiten falschen Feld, Applaus, wenn das
 * Bild zuvor nicht stimmte und jetzt vollständig stimmt. Fahren und Schritte ohne Malen lösen nichts aus.
 */
export type Reaktion = "nicken" | "schief" | "applaus" | null;
export interface Gedaechtnis {
  treffer: number;
  fehler: number;
}
export const frischesGedaechtnis = (): Gedaechtnis => ({ treffer: 0, fehler: 0 });

const targets = new WeakMap<PixelSetup, string[][]>();
const targetFor = (setup: PixelSetup) => {
  let found = targets.get(setup);
  if (!found) targets.set(setup, (found = targetOf(setup)));
  return found;
};
/** Hat das Feld eine Farbe, die nicht zum Zielbild passt? */
export const istFalsch = (state: PixelState, setup: PixelSetup, col: number, row: number): boolean =>
  state.cells[row][col] !== (targetFor(setup)[row]?.[col] ?? "");
/**
 * Führt die falsch bemalten Felder (Nummer = Zeile mal Spaltenzahl plus Spalte) weiter: Ein Feld bleibt vermerkt, bis es richtig übermalt
 * wird. Gibt das neu falsch bemalte Feld zurück.
 */
export function merkeFalsche(falsche: Set<number>, von: PixelState, nach: PixelState, setup: PixelSetup): number | null {
  let neu: number | null = null;
  for (let row = 0; row < nach.rows; row++)
    for (let col = 0; col < nach.cols; col++) {
      if (von.cells[row]?.[col] === nach.cells[row][col]) continue;
      const nummer = row * nach.cols + col;
      if (istFalsch(nach, setup, col, row)) falsche.add((neu = nummer));
      else falsche.delete(nummer);
    }
  return neu;
}
const wrongCount = (state: PixelState, target: string[][]) => {
  let n = 0;
  for (let row = 0; row < state.rows; row++)
    for (let col = 0; col < state.cols; col++) if (state.cells[row]?.[col] !== target[row]?.[col]) n++;
  return n;
};

export function reaktionFuer(from: PixelState | null, to: PixelState, setup: PixelSetup, memory: Gedaechtnis): Reaktion {
  if (!from || from.cols !== to.cols || from.rows !== to.rows) return null;
  const target = targetFor(setup);
  let changed: { col: number; row: number } | null = null;
  for (let row = 0; row < to.rows && !changed; row++)
    for (let col = 0; col < to.cols; col++)
      if (from.cells[row][col] !== to.cells[row][col]) {
        changed = { col, row };
        break;
      }
  if (!changed) return null;
  if (wrongCount(from, target) > 0 && wrongCount(to, target) === 0) return "applaus";
  if (to.cells[changed.row][changed.col] === target[changed.row]?.[changed.col]) {
    memory.treffer++;
    return memory.treffer === 1 || memory.treffer % 3 === 0 ? "nicken" : null;
  }
  memory.fehler++;
  return memory.fehler % 2 === 1 ? "schief" : null;
}

/** Ob und wo die Figur Platz hat: rechts neben der Leinwand (breit), unter ihr (hoch) oder gar nicht (zu klein). */
export type FigurPlatz = "rechts" | "unten" | "aus";
export function figurPlatz(width: number, height: number): FigurPlatz {
  if (width < 300 || height < 210) return "aus";
  return width / height >= 1.5 ? "rechts" : "unten";
}
