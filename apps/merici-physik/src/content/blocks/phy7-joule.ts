// Physik 7, Abschnitt 1.6 Energie messen: Einheit Joule. Generatoren nach docs/physik/plan/KATALOG-JG07-08.md; Katalogeinträge in catalog-physik7-joule.ts.
// Übungen: joule-einheit und joule-umrechnen (phy7-joule-einheit.ts), joule-groessenordnung und joule-schaetzen (phy7-joule-groesse.ts),
// joule-vergleichen-kette (phy7-joule-kette.ts); Bausteine in phy7-joule-kit.ts.
import type { BlockDef } from "../types";
import { jouleEinheit, jouleUmrechnen } from "./phy7-joule-einheit";
import { jouleGroessenordnung, jouleSchaetzen } from "./phy7-joule-groesse";
import { jouleVergleichenKette } from "./phy7-joule-kette";

export const phy7JouleBlocks: BlockDef[] = [jouleEinheit, jouleUmrechnen, jouleGroessenordnung, jouleSchaetzen, jouleVergleichenKette];
