// Physik 7, Abschnitt 1.8 Energie im Haushalt. Generatoren nach docs/physik/plan/KATALOG-JG07-08.md; Katalogeinträge in catalog-physik7-haus.ts.
// Bausteine (Energieflussbild des Hauses, Auswahl mit Gründen) in phy7-haus-kit.ts, Übungen in phy7-haus-*.ts.
import type { BlockDef } from "../types";
import { hausEnergietraeger } from "./phy7-haus-traeger";
import { hausSankeyLesen, hausVerteilungSchaetzen } from "./phy7-haus-sankey";
import { hausVerbrauchFachsprache } from "./phy7-haus-sprache";
import { hausSparen } from "./phy7-haus-sparen";

export * from "./phy7-haus-kit";

export const phy7HausBlocks: BlockDef[] = [hausEnergietraeger, hausSankeyLesen, hausVerteilungSchaetzen, hausVerbrauchFachsprache, hausSparen];
