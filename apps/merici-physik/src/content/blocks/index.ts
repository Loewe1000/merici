// Alle eingebauten Block-Generatoren. Der Katalog ist leer (noch keine Physik-Übungen); neue Themen-Dateien hier eintragen.
import type { BlockDef } from "../types";
import { energie1Blocks } from "./energie-1-arten";
import { energie2Blocks } from "./energie-2-wandler";
import { energie3Blocks } from "./energie-3-ketten";
import { builtinTemplates } from "@schule/luecken/src/content/workshop/builtin";
import { templateBlockDef, type WorkshopTemplate } from "@schule/luecken/src/content/workshop/template";

import { energie4Blocks } from "./energie-4-umgebung";
import { energie5Blocks } from "./energie-5-konten";
import { energie6NeuBlocks } from "./energie-6-neu";
import { energie8NennenBlocks } from "./energie-8-nennen";
import { energie9SaetzeBlocks } from "./energie-9-saetze";
import { energie7KettenbauBlocks } from "./energie-7-kettenbau";
import { phy11KinBlocks } from "./phy11-kin";
import { phy11DynBlocks } from "./phy11-dyn";
import { phy11EmechBlocks } from "./phy11-emech";
import { phy11AkustikABlocks } from "./phy11-akustik-a";
import { phy11AkustikBBlocks } from "./phy11-akustik-b";
import { phy11AkustikCBlocks } from "./phy11-akustik-c";
import { phy12Blocks } from "./jg12-index";
import { phy5MagnetBlocks } from "./phy5-magnete";
import { phy5StromBlocks } from "./phy5-strom";
import { phy5OptikBlocks } from "./phy5-optik";
import { phy5LampenBlocks } from "./phy5-lampen";
import { phy7JouleBlocks } from "./phy7-joule";
import { phy7NahrungBlocks } from "./phy7-nahrung";
import { phy7HausBlocks } from "./phy7-haus";
import { phy7LadungBlocks } from "./phy7-ladung";
import { phy7KreisBlocks } from "./phy7-kreis";
import { phy7StromstBlocks } from "./phy7-stromst";
import { phy8MechanikBlocks } from "./phy8-bewegung";
import { phy8KraftBlocks } from "./phy8-kraft";
import { phy8ElektrikBlocks } from "./phy8-elektrik";
import { phy8NeuMessenBlocks } from "./phy8-neu-messen";
import { phy8NeuMessreiheBlocks } from "./phy8-neu-messreihe";
import { phy8NeuTsBlocks } from "./phy8-neu-ts";
import { phy8NeuBeschlBlocks } from "./phy8-neu-beschl";
import { phy9EnergieBlocks } from "./phy9-energie";
import { phy10ElektrikBlocks } from "./phy10-elektrik";
import { phy10AtomBlocks } from "./phy10-atom";
import { phy10KreisBlocks } from "./phy10-kreis";

export const blockDefs: BlockDef[] = [
  ...energie1Blocks,
  ...energie2Blocks,
  ...energie3Blocks,
  ...energie4Blocks,
  ...energie5Blocks,
  ...energie6NeuBlocks,
  ...energie8NennenBlocks,
  ...energie9SaetzeBlocks,
  ...energie7KettenbauBlocks,
  ...phy11KinBlocks,
  ...phy11DynBlocks,
  ...phy11EmechBlocks,
  ...phy11AkustikABlocks,
  ...phy11AkustikBBlocks,
  ...phy11AkustikCBlocks,
  ...phy12Blocks,
  ...phy5MagnetBlocks,
  ...phy5StromBlocks,
  ...phy5OptikBlocks,
  ...phy5LampenBlocks,
  ...phy7JouleBlocks,
  ...phy7NahrungBlocks,
  ...phy7HausBlocks,
  ...phy7LadungBlocks,
  ...phy7KreisBlocks,
  ...phy7StromstBlocks,
  ...phy8MechanikBlocks,
  ...phy8KraftBlocks,
  ...phy8ElektrikBlocks,
  ...phy8NeuMessenBlocks,
  ...phy8NeuMessreiheBlocks,
  ...phy8NeuTsBlocks,
  ...phy8NeuBeschlBlocks,
  ...phy9EnergieBlocks,
  ...phy10ElektrikBlocks,
  ...phy10AtomBlocks,
  ...phy10KreisBlocks,
];

const byId = new Map<string, BlockDef>();
/** Hängt einen eingebauten Generator an (für neue Themen-Dateien; in Tests ein Prüfkatalog). */
export function registerBuiltinDef(def: BlockDef) {
  if (byId.has(def.id)) throw new Error("Block doppelt definiert: " + def.id);
  blockDefs.push(def);
  byId.set(def.id, def);
}
for (const def of [...blockDefs]) byId.set(def.id, def);

// Umgestellte eingebaute Übungen (JSON-Vorlagen in src/content/workshop/builtin): ersetzen den TypeScript-Generator gleicher ID.
// Der Generator bleibt für den Vergleich erreichbar (getGeneratorDef, scripts/check-builtin-templates.ts).
const generatorById = new Map<string, BlockDef>();
for (const [id, template] of Object.entries(builtinTemplates)) {
  const generator = byId.get(id);
  if (!generator) throw new Error("Vorlage ohne eingebaute Übung: " + id);
  generatorById.set(id, generator);
  const def = templateBlockDef(id, template);
  byId.set(id, def);
  blockDefs[blockDefs.indexOf(generator)] = def;
}
/** TypeScript-Generator einer umgestellten Übung (nur zum Vergleich mit der Vorlage) */
export function getGeneratorDef(id: string): BlockDef | undefined { return generatorById.get(id); }
/** JSON-Vorlage einer umgestellten eingebauten Übung */
export function getBuiltinTemplate(id: string): WorkshopTemplate | undefined { return builtinTemplates[id]; }

// Werkstatt-Übungen (Vorlagen aus der Datenbank, src/content/workshop): zur Laufzeit registriert, ohne Neubau.
// Eine Werkstatt-Übung mit derselben ID ersetzt den eingebauten Generator (Statistik und Zuweisungen bleiben).
const dynamic = new Map<string, BlockDef>();
export function registerDynamicDef(def: BlockDef) { dynamic.set(def.id, def); }
export function unregisterDynamicDef(id: string) { dynamic.delete(id); }
/** zur Laufzeit registrierte Werkstatt-Übungen (für exerciseDefs in exercise.ts) */
export function dynamicDefs(): BlockDef[] { return [...dynamic.values()]; }
/** eingebauter Generator (ohne Werkstatt-Ersatz) */
export function getBuiltinBlockDef(id: string): BlockDef | undefined {
  return byId.get(id);
}

export function getBlockDef(id: string): BlockDef | undefined {
  return dynamic.get(id) ?? byId.get(id);
}
