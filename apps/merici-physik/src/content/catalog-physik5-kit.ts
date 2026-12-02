// Bausteine der Kataloge Physik 5 (catalog-physik5*.ts): Block mit drei Stufen, Abschnitt.
import type { BlockInfo, Section } from "./types";

/** Block (Übung) mit drei Stufen; Stand „new“, digital „gut“ */
export const b = (id: string, title: string, description: string, levels: [string, string, string], typeHint: string): BlockInfo => ({
  id, title, description, coverage: "new", levels: { 1: levels[0], 2: levels[1], 3: levels[2] }, typeHint, digital: "gut",
});
/** Abschnitt */
export const s = (id: string, number: string, title: string, blocks: BlockInfo[]): Section => ({ id, number, title, blocks });

