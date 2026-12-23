import { archiv } from "./archiv.ts";
import { automat } from "./automat.ts";
import { burg } from "./burg.ts";
import { haus } from "./haus.ts";
import { ki } from "./ki.ts";
import { kueche } from "./kueche.ts";
import { treibgut } from "./treibgut.ts";
import { netz } from "./netz.ts";
import { kodier } from "./kodier.ts";
import { werkstatt } from "./werkstatt.ts";
import { lager } from "./lager.ts";
import { musik } from "./musik.ts";
import { pixel } from "./pixel.ts";
import { rakete } from "./rakete.ts";
import { turtle } from "./turtle.ts";
import {
  pythonName,
  type Universe,
  type UniverseCommandSpec,
  type UniverseId,
  type UniverseQuerySpec,
} from "./types.ts";

export * from "./types.ts";

/** All worlds besides Nutrotto's garden, in the order of the world picker. */
export const UNIVERSES: Universe[] = [
  lager,
  rakete,
  turtle,
  pixel,
  musik,
  kodier,
  werkstatt,
  archiv,
  automat,
  haus,
  netz,
  ki,
  kueche,
  treibgut,
  burg,
];

export const getUniverse = (id: string | undefined): Universe | undefined =>
  id && id !== "garten" ? UNIVERSES.find((item) => item.id === id) : undefined;

export function universeCommand(
  universe: Universe | undefined,
  name: string,
): UniverseCommandSpec | undefined {
  return universe?.commands.find((item) => item.name === name);
}
export function universeQuery(
  universe: Universe | undefined,
  name: string,
): UniverseQuerySpec | undefined {
  return universe?.queries.find((item) => item.name === name);
}

/** Every world name in either spelling, mapped to its canonical camelCase name. */
export function universeVocabulary(universes: (Universe | undefined)[]) {
  const commands = new Map<string, string>(),
    queries = new Map<string, string>();
  for (const universe of universes) {
    for (const item of universe?.commands ?? []) {
      commands.set(item.name, item.name);
      commands.set(pythonName(item.name), item.name);
    }
    for (const item of universe?.queries ?? []) {
      queries.set(item.name, item.name);
      queries.set(pythonName(item.name), item.name);
    }
  }
  return { commands, queries };
}

/** All world command and sensor names across worlds (for name reservation). */
export const universeNames = new Set(
  UNIVERSES.flatMap((universe) =>
    [...universe.commands, ...universe.queries].flatMap((item) => [
      item.name,
      pythonName(item.name),
    ]),
  ),
);

export const universeIds: UniverseId[] = [
  "garten",
  ...UNIVERSES.map((u) => u.id),
];
