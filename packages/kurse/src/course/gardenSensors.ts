import type { Program } from "./engine.ts";
import { repeat, sourceBlocks } from "./courseMaps.ts";
import {
  commandsOf,
  lay,
  opposite,
  product,
  range,
  rep,
  word,
  type Ctx,
  type Generator,
} from "./gardenRounds.ts";

/**
 * Kapitel 6–7: Sensor-Level. Länge, Ecken und die Lage von Karotten, Stationen
 * und Wasser wechseln; die allgemeine Regel der Musterlösung bleibt dieselbe,
 * nur ihre Zahlen (Durchläufe) gehören zur Welt.
 */
const cmds = commandsOf;
type Cond = "path" | "carrot" | "carrotHere" | "goal" | "water" | "switch" | "station";
export const when = (
  condition: Cond,
  then: Program,
  otherwise: Program = [],
): Program[number] =>
  ({ type: "if", condition, then, otherwise }) as Program[number];
export const until = (condition: Cond, body: Program, negate = false): Program[number] =>
  ({
    type: "while",
    condition,
    body,
    ...(negate ? { negate } : {}),
  }) as Program[number];
const move = cmds("F");
const collect = cmds("c");
const interact = cmds("b");
const build = cmds("w");
const plural = (n: number, one: string, many: string) =>
  `${word(n)} ${n === 1 ? one : many}`;

/** Zufällige Teilmenge von 0..n-1 mit mindestens min und höchstens max Elementen. */
export function subset(c: Ctx, n: number, min: number, max: number): number[] {
  const size = c.int(min, Math.min(max, n));
  const pool = range(0, n - 1);
  const picked: number[] = [];
  while (picked.length < size) {
    const i = c.int(0, pool.length - 1);
    picked.push(pool.splice(i, 1)[0]);
  }
  return picked.sort((a, b) => a - b);
}

/** Gerader Weg aus n Feldern; auf den genannten Feldern liegt etwas (token), sonst nichts. */
export const lane = (n: number, at: number[], token: string) =>
  range(0, n - 1)
    .map((i) => (at.includes(i) ? token : "") + "F")
    .join("");

// ---------------------------------------------------------------- Kapitel 6

const guarded: Program = [when("carrot", collect), ...move];

const nurWennVorhanden: Generator = (c) => {
  const n = c.sweep(range(4, 10));
  const round = lay(lane(n, subset(c, n, 1, n - 1), "c"), {
    solution: [repeat(n, guarded)],
  });
  return {
    ...round,
    starter: [repeat(n, move)],
    description: `Sammle auf dem ${word(n)} Felder langen Weg alle Karotten und erreiche die Fahne. Prüfe nach jedem Schritt mit einer Wenn-Bedingung, ob hier eine Karotte liegt.`,
  };
};

const freierWeg: Generator = (c) => {
  const [a, ahead] = c.sweep(product(range(0, 5), [true, false]));
  const solution = [
    ...cmds(rep("F", a)),
    when("path", move, [...cmds("L"), ...move]),
  ];
  return {
    ...lay(rep("F", a) + (ahead ? "F" : "LF"), { solution }),
    starter: [...cmds(rep("F", a)), when("path", move)],
    description:
      (a
        ? `Erreiche die Fahne. Gehe zuerst ${plural(a, "Feld", "Felder")} geradeaus. Dann gilt: `
        : "Erreiche die Fahne: ") +
      "Ist vorne frei, gehe ein Feld. Sonst drehe links und gehe ein Feld. Nutze Wenn/Dann/Sonst.",
  };
};

const sichererWeg: Generator = (c) => {
  const [a, b, cLeg] = c.sweep(
    product(range(2, 4), range(2, 4), [0, 2, 3, 4]),
  );
  const route =
    rep("F", a) + "L" + rep("F", b) + (cLeg ? "L" + rep("F", cLeg) : "");
  const moves = a + b + cLeg;
  return lay(route, {
    solution: [
      repeat(moves, [when("path", move, [...cmds("L"), ...move])]),
    ],
  });
};

const bauenWennWasser: Generator = (c) => {
  const n = c.int(3, 9);
  const water = subset(c, n - 1, 1, 3);
  const round = lay(lane(n, water, "w"), {
    solution: [repeat(n, [when("water", build), ...move])],
  });
  return round;
};

const wechselndeKarotten: Generator = (c) => {
  const n = c.sweep(range(4, 9));
  const carrots = subset(c, n, 1, n - 1);
  return {
    ...lay(lane(n, carrots, "c"), { solution: [repeat(n, guarded)] }),
    starter: [repeat(n, [])],
    description: `Sammle alle Karotten auf dem ${word(n)} Felder langen Weg. Ein unverändertes Programm muss jede Verteilung der Karotten lösen, auch wenn nur wenige oder sehr späte Felder belegt sind.`,
  };
};

const zweiEntscheidungen: Generator = (c) => {
  const n = c.int(5, 9);
  const corners = subset(c, n - 1, 1, 2).map((i) => i + 1);
  let route = "";
  for (let i = 0; i < n; i++)
    route += corners.includes(i)
      ? "LF"
      : (c.chance(0.4) ? "c" : "") + "F";
  const step = [
    when("carrot", collect),
    when("path", move, [...cmds("L"), ...move]),
  ];
  return {
    ...lay(route, { solution: [repeat(n, step)] }),
    description: `Sammle alle Karotten und erreiche die Fahne nach ${word(n)} Schritten. Prüfe Karotte und freien Weg getrennt. Ist vorne blockiert, drehe links und gehe weiter.`,
  };
};

const expeditionSchleusentor: Generator = (c) => {
  const [j, e, t] = c.sweep(product(range(1, 3), range(0, 2), range(0, 1)));
  const k = 1 + j + e;
  const round = lay(rep("F", k) + "cF" + rep("F", t));
  const at = (offset: number) => ({
    x: round.start.x + offset,
    z: round.start.z,
  });
  return {
    ...round,
    solution: [
      when("switch", interact),
      repeat(k, move),
      ...collect,
      ...move,
      ...cmds(rep("F", t)),
    ],
    switches: [{ id: "schalter", position: at(1), gates: [at(1 + j)] }],
    expected: { ...round.expected, activated: "all" },
  };
};

// ---------------------------------------------------------------- Kapitel 7

const bisZumUfer: Generator = (c) => {
  const n = c.sweep(range(1, 12));
  return lay(rep("F", n), {
    flagAtStart: true,
    solution: [until("path", move)],
  });
};

const fahneFinden: Generator = (c) => {
  const n = c.sweep(range(1, 12));
  const round = lay(rep("F", n + 2), { solution: [until("goal", move, true)] });
  const goal = { x: round.start.x + n, z: round.start.z };
  return { ...round, goal, expected: { ...round.expected, position: goal } };
};

const brueckenBisZumZiel: Generator = (c) => {
  const n = c.int(3, 10);
  const water = subset(c, n - 1, 1, Math.min(5, n - 1));
  return lay(lane(n, water, "w"), {
    solution: [until("goal", [when("water", build), ...move], true)],
  });
};

const postOhneFesteLaenge: Generator = (c) => {
  const n = c.sweep(range(3, 13));
  return lay("p" + "F" + rep("dF", n - 1), {
    solution: [until("station", [...interact, ...move])],
  });
};

const bisZumZiel: Generator = (c) => {
  const turns = c.chance(0.35) ? 1 : 2;
  const legs = [c.int(2, 5), c.int(2, 4), c.int(2, 4)].slice(0, turns + 1);
  let route = "";
  legs.forEach((leg, index) => {
    if (index) route += "R";
    for (let i = 0; i < leg; i++) route += (c.chance(0.35) ? "c" : "") + "F";
  });
  if (!route.includes("c")) route = "c" + route;
  return lay(route, {
    solution: [
      until(
        "goal",
        [when("path", [when("carrot", collect), ...move], cmds("R"))],
        true,
      ),
    ],
  });
};

const dreiWeglaengen: Generator = (c) => {
  const n = c.sweep(range(2, 9));
  const carrots = c.chance(0.2) ? [] : subset(c, n, 1, n - 1);
  return {
    ...lay(lane(n, carrots, "c"), {
      solution: [until("goal", guarded, true)],
    }),
    starter: [until("goal", [], true)],
  };
};

const labyrinthRegel: Generator = (c) => {
  const [a, b, third] = c.sweep(product(range(2, 5), range(2, 4), [0, 2, 3]));
  const route = rep("F", a) + "R" + rep("F", b) + (third ? "R" + rep("F", third) : "");
  return {
    ...lay(route, {
      solution: [until("goal", [when("path", move, cmds("R"))], true)],
    }),
    description:
      "Erreiche die Fahne in deinem Gang: Gehe geradeaus, wenn vorne frei ist; drehe sonst rechts. Nutze Solange und Wenn. Diese Regel ist für diesen Gang gedacht, nicht für jedes Labyrinth.",
  };
};

export const sensorGenerators: Record<string, Generator> = {
  "nur-wenn-vorhanden": nurWennVorhanden,
  "freier-weg": freierWeg,
  "sicherer-weg": sichererWeg,
  "bauen-wenn-wasser": bauenWennWasser,
  "wechselnde-karotten": wechselndeKarotten,
  "zwei-entscheidungen": zweiEntscheidungen,
  "expedition-schleusentor": expeditionSchleusentor,
  "bis-zum-ufer": bisZumUfer,
  "fahne-finden": fahneFinden,
  "bruecken-bis-zum-ziel": brueckenBisZumZiel,
  "post-ohne-feste-laenge": postOhneFesteLaenge,
  "bis-zum-ziel": bisZumZiel,
  "drei-weglangen": dreiWeglaengen,
  "labyrinth-regel": labyrinthRegel,
};
export { sourceBlocks, opposite };
