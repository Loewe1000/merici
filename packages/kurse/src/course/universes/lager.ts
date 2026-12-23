import type { Value } from "../engine.ts";
import { gruppe, UniverseError, type Universe } from "./types.ts";

/**
 * Greifarm-Lager: a gantry crane above a row of slots. Every slot holds at most
 * one numbered crate (0 = empty). The row is a physical list: grabbing, swapping
 * and dropping make list algorithms such as maximum search and sorting visible.
 *
 * Optional building blocks (all off unless the setup asks for them, so the
 * first chapter behaves exactly as before):
 *  - Stapelplatz (`stacks`): a slot takes crates on top of each other (LIFO).
 *  - Förderband (`belt`): a slot is a queue; `drop` appends, `grab` takes the
 *    front crate (FIFO). Crates still to come arrive at the back, one per grab.
 *  - Hilfsregal (`auxSlots`): a second row behind the shelf, reached with
 *    armBack()/armFront(). The camera reads it with auxAt(i).
 *  - Sortierturm (`tower`): a binary tree of node platforms in heap order
 *    (root 0, children 2i+1 and 2i+2). The gripper enters at the root and moves
 *    along the edges; crates are placed on empty nodes.
 *  - Zähler: `crateAt`, `auxAt`, `nodeAt` and `nodeValue` count as looks (one look per
 *    position, repeated looks at the same position are free until a crate
 *    moves). `maxLooks` limits them, `maxTravel` limits arm travel.
 */
export type LagerAnswer =
  | "max"
  | "position"
  | "found"
  | "moves"
  | "brackets"
  | "inorder"
  | "preorder"
  | "prepost"
  | "height"
  | "tree"
  | "trace"
  | "inventory"
  | "report"
  | "count"
  | "minpos"
  | "contains"
  | "linearLooks"
  | "sortedFlag"
  | "binarySteps"
  | "lowerBound"
  | "lastPosition"
  | "firstPosition"
  | "bubbleEnds"
  | "pairs"
  | "inversions"
  | "swapCompare"
  | "popOrder"
  | "stackMax"
  | "sum"
  | "hanoiMoves"
  | "hanoiLog"
  | "rootInfo"
  | "treeMin"
  | "towerHeight"
  | "leaves"
  | "visited"
  | "armValue"
  | "pairReverse"
  | "reverseRow"
  | "gaps"
  | "firstGap"
  | "bubblePasses";

export type LagerRandomKind =
  | "selectionDup"
  | "search"
  | "sortedSearch"
  | "reverse"
  | "parity"
  | "band"
  | "rangier"
  | "brackets"
  | "insertRow"
  | "tags"
  | "nearlySorted"
  | "insertion"
  | "mergesort"
  | "quicksort"
  | "selection"
  | "tree"
  | "treeSearch"
  | "insertTree"
  | "chain"
  | "inventory"
  | "reports"
  | "flip"
  | "sortedLinear"
  | "sortedCheck"
  | "searchDup"
  | "sortedDup"
  | "beltRotate"
  | "beltReverse"
  | "stackMax"
  | "flipRec"
  | "firstGap";

export interface LagerBelt {
  slot: number;
  /** All crates the belt brings, in order of arrival. */
  incoming: number[];
  /** How many of them already lie on the belt at the start (default 1). */
  onBelt?: number;
}
export interface LagerTower {
  /** Number of levels; the tower has 2^depth − 1 nodes. */
  depth: number;
  /** Heap order, 0 = empty node. */
  values?: number[];
}
export interface LagerSetup {
  crates: number[];
  arm?: number;
  /** Exact final arrangement. */
  target?: number[];
  /** Final row must be ascending (ignoring empty slots). */
  sorted?: boolean;
  /** The largest crate must stand in the last occupied slot. */
  maxLast?: boolean;
  /** The arm must not hold a crate at the end (default true). */
  emptyHand?: boolean;
  /** The program must write this property of the row. */
  expectOutput?: "max";
  /** Upper bound for grab/drop/swap operations. */
  maxHandling?: number;
  /** Random rounds: number of crates and value range. */
  random?: {
    min: number;
    max: number;
    values: [number, number];
    empty?: number;
    /** Layout-specific generator; without it the legacy row is generated. */
    kind?: LagerRandomKind;
  };
  /** Mark of each crate (colour); equal numbers stay distinguishable. */
  tags?: number[];
  /** Equal numbers must keep their original order (ascending marks). */
  stable?: boolean;
  /** Slot indices that are stacks. */
  stacks?: number[];
  /** Start content of stacks, bottom to top. */
  stackCrates?: Record<string, number[]>;
  /** Highest stack (default 8). */
  stackMax?: number;
  /** Hanoi rule: a crate may not be put on a smaller one. */
  noBiggerOnSmaller?: boolean;
  belt?: LagerBelt;
  /** Number of slots of the second row behind the shelf. */
  auxSlots?: number;
  tower?: LagerTower;
  /** read() values of the round. */
  inputs?: Value[];
  /** The program must write the expected values of this property. */
  answer?: LagerAnswer;
  /** Exact stack contents at the end, bottom to top. */
  targetStacks?: Record<string, number[]>;
  /** Belt queue at the end, front first. */
  targetBelt?: number[];
  /** Stack contents at the end, order ignored. */
  stackContents?: Record<string, number[]>;
  /** At most this many different looks. */
  maxLooks?: number;
  /** Show the look counter even without a limit. */
  countLooks?: boolean;
  /** At most this many arm moves. */
  maxTravel?: number;
  /** The arm must end over this slot. */
  armEnd?: number;
  /** Swapping is only allowed with the direct neighbour of the held crate's origin. */
  swapNeighbourOnly?: boolean;
  /** Status line label for a list in inputs[0], e.g. „Soll-Reihenfolge“. */
  showInput?: string;
  /** Mergesort: no swaps, and each range is put down on the auxiliary shelf. */
  merge?: boolean;
  /** Quicksort: at some moment the last crate stands on its final place, the smaller ones still unsorted before it. */
  pivotFirst?: boolean;
  /** A crate reaches the shelf only by way of the stack, after the belt is empty. */
  viaStack?: boolean;
  /** The shelf (all other places) is filled from left to right and nothing leaves it. */
  fillInOrder?: boolean;
  /** The gripper may only drive down to a node which holds a crate. */
  occupiedOnly?: boolean;
}

export interface LagerTowerState {
  depth: number;
  nodes: number[];
  /** Node of the gripper; −1 while the gripper is outside. */
  at: number;
}
export interface LagerState {
  arm: number;
  slots: number[];
  held: number;
  handling: number;
  travel: number;
  tags?: number[];
  heldTag?: number;
  stacks?: number[];
  /** Stack contents per slot, bottom to top; slots[i] mirrors the top. */
  piles?: number[][];
  /** Belt queue (front first); slots[slot] mirrors the front crate. */
  belt?: { slot: number; queue: number[]; coming: number[] };
  /** Second row behind the shelf. */
  aux?: number[];
  row?: 0 | 1;
  tower?: LagerTowerState;
  looks?: number;
  seen?: string[];
  /** Crates put down on the auxiliary shelf (merge). */
  auxDrops?: number;
  /** The quicksort partition has been seen (pivotFirst). */
  partitioned?: boolean;
  /** Crates which have lain on a stack (viaStack). */
  stacked?: number[];
  /** Slot from which the held crate was lifted (for swapNeighbourOnly). */
  heldFrom?: number;
  farSwaps?: number;
}

const index = (value: Value, length: number): number => {
  if (typeof value === "number" && !Number.isInteger(value))
    throw new UniverseError(
      "Ein Lagerplatz braucht eine ganze Zahl. Teilen mit / liefert Kommazahlen. Nutze „Mitte von … und …“.",
      "type",
    );
  if (typeof value !== "number")
    throw new UniverseError("Ein Lagerplatz braucht eine ganze Zahl.", "type");
  if (value < 0 || value >= length)
    throw new UniverseError(
      `Platz ${value} gibt es nicht. Die Plätze heißen 0 bis ${length - 1}.`,
      "index",
    );
  return value;
};

// ---------------------------------------------------------------- trees

/** Heap-ordered node list of a tower setup (0 = empty). */
export const towerNodes = (tower: LagerTower): number[] => {
  const nodes: number[] = Array(2 ** tower.depth - 1).fill(0);
  (tower.values ?? []).forEach((value, i) => {
    if (i < nodes.length) nodes[i] = value;
  });
  return nodes;
};
const level = (i: number) => Math.floor(Math.log2(i + 1)) + 1;
const walk = (
  nodes: number[],
  order: "in" | "pre" | "post",
  i = 0,
): number[] => {
  if (i >= nodes.length || !nodes[i]) return [];
  const left = walk(nodes, order, 2 * i + 1),
    right = walk(nodes, order, 2 * i + 2);
  return order === "in"
    ? [...left, nodes[i], ...right]
    : order === "pre"
      ? [nodes[i], ...left, ...right]
      : [...left, ...right, nodes[i]];
};
/** Binary search tree insertion into a heap array; false when the tower is too low. */
export const heapInsert = (nodes: number[], value: number): boolean => {
  let i = 0;
  while (i < nodes.length && nodes[i])
    i = value < nodes[i] ? 2 * i + 1 : 2 * i + 2;
  if (i >= nodes.length) return false;
  nodes[i] = value;
  return true;
};
export const heapHeight = (nodes: number[]): number =>
  nodes.reduce(
    (height, value, i) => (value ? Math.max(height, level(i)) : height),
    0,
  );

const balanced = (sorted: number[]): number[] => {
  if (!sorted.length) return [];
  const mid = Math.floor(sorted.length / 2);
  return [
    sorted[mid],
    ...balanced(sorted.slice(0, mid)),
    ...balanced(sorted.slice(mid + 1)),
  ];
};
/** Insertion order which fills the tower breadth-first: always fits. */
export const levelOrder = (sorted: number[]): number[] => {
  const queue = [sorted],
    order: number[] = [];
  while (queue.length) {
    const part = queue.shift()!;
    if (!part.length) continue;
    const mid = Math.floor(part.length / 2);
    order.push(part[mid]);
    queue.push(part.slice(0, mid), part.slice(mid + 1));
  }
  return order;
};

const balancedBrackets = (sequence: number[]): boolean => {
  const stack: number[] = [];
  for (const crate of sequence) {
    if (crate <= 3) stack.push(crate);
    else if (stack.pop() !== crate - 3) return false;
  }
  return stack.length === 0;
};

/** The numbers the program has to write for `setup.answer`. */
export function answerOf(setup: LagerSetup): number[] | undefined {
  const tower = setup.tower ? towerNodes(setup.tower) : [];
  switch (setup.answer) {
    case "max":
      return [Math.max(...setup.crates)];
    case "position":
      return [setup.crates.indexOf(setup.inputs?.[0] as number)];
    case "found":
      return [tower.includes(setup.inputs?.[0] as number) ? 1 : 0];
    case "moves": {
      const fresh = setup.belt?.incoming[0] ?? 0;
      return [setup.crates.filter((crate) => crate > fresh).length];
    }
    case "brackets":
      return [balancedBrackets(setup.belt?.incoming ?? []) ? 1 : 0];
    case "inorder":
      return walk(tower, "in");
    case "preorder":
      return walk(tower, "pre");
    case "prepost":
      return [...walk(tower, "pre"), ...walk(tower, "post")];
    case "height": {
      const nodes = [...tower];
      for (const crate of setup.belt?.incoming ?? []) heapInsert(nodes, crate);
      return [heapHeight(nodes)];
    }
    case "trace": {
      // Running total after each slot (empty slots add 0).
      let total = 0;
      return setup.crates.map((crate) => (total += crate));
    }
    case "inventory":
      return [
        setup.crates.reduce((sum, crate) => sum + crate, 0),
        setup.crates.filter((crate) => !crate).length,
        ...[...setup.crates].reverse(),
      ];
    case "report":
      // Sum and maximum of every list the program reads.
      return (setup.inputs ?? []).flatMap((entry) => {
        const values = Array.isArray(entry) ? (entry as number[]) : [];
        return [
          values.reduce((sum, value) => sum + value, 0),
          Math.max(...values),
        ];
      });
    case "count":
      return [setup.crates.filter(Boolean).length];
    case "minpos": {
      const smallest = Math.min(...setup.crates);
      return [smallest, setup.crates.indexOf(smallest)];
    }
    case "contains":
      return [setup.crates.includes(setup.inputs?.[0] as number) ? 1 : 0];
    case "linearLooks": {
      const at = setup.crates.indexOf(setup.inputs?.[0] as number);
      return [at >= 0 ? at + 1 : setup.crates.length];
    }
    case "sortedFlag":
      return [
        setup.crates.every((crate, i) => !i || setup.crates[i - 1] <= crate)
          ? 1
          : 0,
      ];
    case "binarySteps": {
      const key = setup.inputs?.[0] as number;
      let left = 0,
        right = setup.crates.length - 1,
        steps = 0;
      while (left <= right) {
        const middle = Math.floor((left + right) / 2);
        steps++;
        if (setup.crates[middle] === key) break;
        if (setup.crates[middle] < key) left = middle + 1;
        else right = middle - 1;
      }
      return [steps];
    }
    case "lowerBound":
      return [
        setup.crates.filter((crate) => crate < (setup.inputs?.[0] as number))
          .length,
      ];
    case "lastPosition":
      return [setup.crates.lastIndexOf(setup.inputs?.[0] as number)];
    case "firstPosition":
      return [setup.crates.indexOf(setup.inputs?.[0] as number)];
    case "bubbleEnds": {
      // After every pass: the crate which is now finished, then the crate on place 0.
      const row = [...setup.crates];
      const out: number[] = [];
      for (let end = row.length - 1; end > 0; end--) {
        for (let i = 0; i < end; i++)
          if (row[i] > row[i + 1]) [row[i], row[i + 1]] = [row[i + 1], row[i]];
        out.push(row[end], row[0]);
      }
      return out;
    }
    case "bubblePasses":
      return [bubblePasses(setup.crates)];
    case "pairs":
      return [(setup.crates.length * (setup.crates.length - 1)) / 2];
    case "inversions": {
      let inversions = 0;
      setup.crates.forEach((crate, i) => {
        for (let j = i + 1; j < setup.crates.length; j++)
          if (crate > setup.crates[j]) inversions++;
      });
      return [inversions];
    }
    case "swapCompare": {
      // Swaps of bubble sort (one per inversion), then swaps of selection sort (first smallest crate).
      let inversions = 0;
      setup.crates.forEach((crate, i) => {
        for (let j = i + 1; j < setup.crates.length; j++)
          if (crate > setup.crates[j]) inversions++;
      });
      const row = [...setup.crates];
      let selectionSwaps = 0;
      for (let start = 0; start < row.length - 1; start++) {
        let smallest = start;
        for (let i = start + 1; i < row.length; i++)
          if (row[i] < row[smallest]) smallest = i;
        if (smallest !== start) {
          [row[start], row[smallest]] = [row[smallest], row[start]];
          selectionSwaps++;
        }
      }
      return [inversions, selectionSwaps];
    }
    case "popOrder":
      return [...(setup.stackCrates?.[0] ?? [])].reverse();
    case "stackMax":
      return [Math.max(...(setup.stackCrates?.[0] ?? [0]))];
    case "sum":
      return [setup.crates.reduce((sum, crate) => sum + crate, 0)];
    case "hanoiMoves":
      return [2 ** (setup.stackCrates?.[0]?.length ?? 0) - 1];
    case "hanoiLog": {
      // Tower from place 0 to place 1 with place 2 as the helper.
      const log: number[] = [];
      const move = (n: number, from: number, to: number, helper: number) => {
        if (!n) return;
        move(n - 1, from, helper, to);
        log.push(from, to);
        move(n - 1, helper, to, from);
      };
      move(setup.stackCrates?.[0]?.length ?? 0, 0, 1, 2);
      return log;
    }
    case "rootInfo":
      return [tower[0] ?? 0, tower[1] ?? 0, tower[2] ?? 0];
    case "treeMin":
      return [Math.min(...tower.filter(Boolean))];
    case "towerHeight":
      return [heapHeight(tower)];
    case "leaves":
      return [
        tower.filter(
          (value, i) => value && !tower[2 * i + 1] && !tower[2 * i + 2],
        ).length,
      ];
    case "visited": {
      const key = setup.inputs?.[0] as number;
      let i = 0,
        seen = 0;
      while (i < tower.length && tower[i]) {
        seen++;
        if (tower[i] === key) break;
        i = key < tower[i] ? 2 * i + 1 : 2 * i + 2;
      }
      return [seen];
    }
    case "armValue":
      return [setup.crates[setup.arm ?? 0] ?? 0];
    case "pairReverse":
      return [setup.crates[1] ?? 0, setup.crates[0] ?? 0];
    case "reverseRow":
      return [...setup.crates].reverse();
    case "gaps":
      return [setup.crates.filter((crate) => !crate).length];
    case "firstGap":
      return [setup.crates.indexOf(0)];
    default:
      return undefined;
  }
}

/** Tower after inserting all incoming crates in belt order (for answer "tree"). */
const expectedTower = (setup: LagerSetup): number[] | undefined => {
  const built =
    setup.answer === "tree" || (setup.answer === "height" && !!setup.belt);
  if (!built || !setup.tower) return undefined;
  const nodes = towerNodes(setup.tower);
  for (const crate of setup.belt?.incoming ?? []) heapInsert(nodes, crate);
  return nodes;
};

// ---------------------------------------------------------------- state helpers

const tracking = (setup: LagerSetup) =>
  setup.maxLooks !== undefined || !!setup.countLooks;
const isStack = (state: LagerState, i: number) => !!state.stacks?.includes(i);
const isBelt = (state: LagerState, i: number) => state.belt?.slot === i;
const mirror = (state: LagerState, i: number) => {
  if (state.piles && isStack(state, i))
    state.slots[i] = state.piles[i].at(-1) ?? 0;
  if (state.belt && state.belt.slot === i)
    state.slots[i] = state.belt.queue[0] ?? 0;
};
/** Crates under the arm in its current row. */
const below = (state: LagerState) =>
  state.row === 1 ? (state.aux?.[state.arm] ?? 0) : state.slots[state.arm];
/** Every crate in the world once (mirrors of stacks and belt are skipped). */
function allCrates(state: LagerState): number[] {
  const crates: number[] = [state.held];
  state.slots.forEach((crate, i) => {
    if (!isStack(state, i) && !isBelt(state, i)) crates.push(crate);
  });
  for (const pile of state.piles ?? []) crates.push(...pile);
  if (state.belt) crates.push(...state.belt.queue, ...state.belt.coming);
  crates.push(...(state.aux ?? []), ...(state.tower?.nodes ?? []));
  return crates.filter(Boolean).sort((a, b) => a - b);
}
const list = (values: number[]) => `[${values.join(", ")}]`;

function look(state: LagerState, setup: LagerSetup, key: string) {
  if (!state.seen || state.seen.includes(key)) return;
  if (setup.maxLooks !== undefined && state.looks! >= setup.maxLooks)
    throw new UniverseError(
      setup.maxLooks === 0
        ? "Die Kamera ist hier aus. Lies jeden Platz mit „Zahl unter dem Arm“ und merke dir die Zahlen."
        : setup.answer === "linearLooks"
          ? "Du siehst dir mehr Plätze an als nötig. Höre auf zu suchen, sobald du die Zahl gefunden hast."
          : setup.merge
            ? "Zu viele Blicke ins Hilfsregal. Vergleiche beim Zusammenführen immer nur die vordersten Kisten der beiden Hälften."
            : setup.sorted
        ? `Das wäre der ${state.looks! + 1}. Blick auf einen Platz. Erlaubt sind ${setup.maxLooks}. Vergleiche nur dort, wo es nötig ist: Ein Verfahren, das jedes Paar immer wieder ansieht, ist hier zu aufwendig.`
        : `Das wäre der ${state.looks! + 1}. verschiedene Blick. Erlaubt sind ${setup.maxLooks}. Schau dir weniger Plätze an: Jeder Blick soll möglichst viele Kisten ausschließen.`,
      "too_many_looks",
    );
  state.seen.push(key);
  state.looks!++;
}
/** Crates moved: the same position may be looked at again at full price. */
const changed = (state: LagerState) => {
  if (state.seen) state.seen = [];
};

const inTower = (state: LagerState) => !!state.tower && state.tower.at >= 0;
const needTower = (state: LagerState): LagerTowerState => {
  if (!state.tower)
    throw new UniverseError(
      "In dieser Aufgabe gibt es keinen Sortierturm.",
      "no_tower",
    );
  if (state.tower.at < 0)
    throw new UniverseError(
      "Der Greifer ist nicht im Turm. Fahre zuerst mit „In den Turm einfahren“ hinein.",
      "outside_tower",
    );
  return state.tower;
};

const of = (used: number, limit: number | undefined) =>
  limit === undefined ? String(used) : `${used} von ${limit}`;

export const lager: Universe<LagerState, LagerSetup> = {
  id: "lager",
  title: "Greifarm-Lager",
  tagline:
    "Ein Greifarm sortiert nummerierte Kisten: Listenalgorithmen zum Anfassen.",
  colour: "#b7791f",
  gruppen: [
    gruppe("Fahren", "motion", "armLeft", "armRight", "armBack", "armFront"),
    gruppe("Greifen", "action", "grab", "drop", "swap"),
    gruppe("Turm", "extra", "towerEnter", "towerLeft", "towerRight", "towerUp", "placeNode", "towerExit"),
  ],
  commands: [
    {
      name: "armLeft",
      block: "Arm nach links",
      tooltip: "Fährt den Greifarm einen Platz nach links.",
    },
    {
      name: "armRight",
      block: "Arm nach rechts",
      tooltip: "Fährt den Greifarm einen Platz nach rechts.",
    },
    {
      name: "grab",
      block: "Kiste greifen",
      tooltip:
        "Hebt die Kiste unter dem Arm hoch. Auf einem Stapel ist es die oberste, am Band die vorderste. Der Arm muss leer sein.",
    },
    {
      name: "drop",
      block: "Kiste absetzen",
      tooltip:
        "Setzt die gehaltene Kiste auf den leeren Platz unter dem Arm. Auf einen Stapel kommt sie oben drauf, am Band hinten an.",
    },
    {
      name: "swap",
      block: "Kisten tauschen",
      tooltip:
        "Setzt die gehaltene Kiste ab und nimmt gleichzeitig die Kiste darunter hoch.",
    },
    {
      name: "armBack",
      block: "Arm zum Hilfsregal",
      tooltip:
        "Schwenkt den Arm in die hintere Reihe (Hilfsregal) hinter demselben Platz.",
    },
    {
      name: "armFront",
      block: "Arm zum Regal",
      tooltip: "Schwenkt den Arm zurück in die vordere Reihe.",
    },
    {
      name: "towerEnter",
      block: "In den Turm einfahren",
      tooltip:
        "Der Greifer fährt an die Wurzel des Sortierturms. Eine gehaltene Kiste nimmt er mit.",
    },
    {
      name: "towerLeft",
      block: "Turm: nach links unten",
      tooltip: "Fährt vom Knoten zum linken Kind darunter.",
    },
    {
      name: "towerRight",
      block: "Turm: nach rechts unten",
      tooltip: "Fährt vom Knoten zum rechten Kind darunter.",
    },
    {
      name: "towerUp",
      block: "Turm: nach oben",
      tooltip: "Fährt vom Knoten zu seinem Elternknoten.",
    },
    {
      name: "placeNode",
      block: "Kiste im Knoten ablegen",
      tooltip:
        "Legt die gehaltene Kiste auf den leeren Knoten, an dem der Greifer steht.",
    },
    {
      name: "towerExit",
      block: "Turm verlassen",
      tooltip: "Der Greifer fährt aus dem Turm zurück über sein Regal.",
    },
  ],
  queries: [
    {
      name: "crateValue",
      block: "Zahl unter dem Arm",
      returns: "number",
      tooltip:
        "Zahl der Kiste unter dem Arm, 0 bei leerem Platz. Bei einem Stapel die oberste.",
    },
    {
      name: "slotEmpty",
      block: "Platz leer?",
      returns: "boolean",
      tooltip: "Wahr, wenn unter dem Arm keine Kiste steht.",
    },
    {
      name: "heldValue",
      block: "Zahl im Greifer",
      returns: "number",
      tooltip: "Zahl der gehaltenen Kiste, 0 wenn der Greifer leer ist.",
    },
    {
      name: "armPosition",
      block: "Armposition",
      returns: "number",
      tooltip: "Nummer des Platzes unter dem Arm (ab 0).",
    },
    {
      name: "slotCount",
      block: "Anzahl Plätze",
      returns: "number",
      tooltip: "Wie viele Plätze das Regal hat.",
    },
    {
      name: "crateAt",
      block: "Zahl auf Platz %1",
      params: [{ label: "Platz", type: "number", default: 0 }],
      returns: "number",
      tooltip:
        "Die Kamera liest die Zahl auf einem beliebigen Platz der vorderen Reihe, 0 bei leerem Platz. Bei einem Stapel die oberste, am Band die vorderste.",
    },
    {
      name: "stackHeight",
      block: "Kisten auf dem Stapel",
      returns: "number",
      tooltip:
        "Wie viele Kisten auf dem Platz unter dem Arm liegen (am Band: in der Schlange).",
    },
    {
      name: "stackTop",
      block: "Oberste Zahl",
      returns: "number",
      tooltip:
        "Zahl der obersten Kiste auf dem Platz unter dem Arm, 0 wenn nichts dort liegt.",
    },
    {
      name: "beltFront",
      block: "Vorderste Zahl am Band",
      returns: "number",
      tooltip:
        "Zahl der Kiste, die am Förderband als Nächste dran ist. 0 bei leerem Band.",
    },
    {
      name: "beltLength",
      block: "Kisten auf dem Band",
      returns: "number",
      tooltip: "Wie viele Kisten gerade auf dem Förderband liegen.",
    },
    {
      name: "armRow",
      block: "Reihe des Arms",
      returns: "number",
      tooltip: "0 in der vorderen Reihe, 1 am Hilfsregal.",
    },
    {
      name: "auxAt",
      block: "Zahl hinten auf Platz %1",
      params: [{ label: "Platz", type: "number", default: 0 }],
      returns: "number",
      tooltip:
        "Die Kamera liest die Zahl auf einem Platz des Hilfsregals, 0 bei leerem Platz.",
    },
    {
      name: "crateTag",
      block: "Kennung der Kiste",
      returns: "number",
      tooltip:
        "Die Kennung (Farbe) der Kiste unter dem Arm. Gleiche Zahlen können verschiedene Kennungen haben. 0 bei leerem Platz.",
    },
    {
      name: "nodeValue",
      block: "Zahl im Knoten",
      returns: "number",
      tooltip:
        "Zahl der Kiste auf dem Turmknoten, an dem der Greifer steht. 0 bei leerem Knoten.",
    },
    {
      name: "nodeAt",
      block: "Zahl in Knoten %1",
      params: [{ label: "Knoten", type: "number", default: 0 }],
      returns: "number",
      tooltip:
        "Die Kamera liest die Zahl auf dem Turmknoten mit diesem Index, ohne dass der Greifer fährt. 0 bei leerem Knoten oder wenn es den Knoten nicht gibt. Knoten 0 ist die Wurzel, die Kinder von Knoten i sind die Knoten 2·i+1 (links) und 2·i+2 (rechts).",
    },
    {
      name: "hasLeft",
      block: "Linkes Kind belegt?",
      returns: "boolean",
      tooltip: "Wahr, wenn unter dem Knoten links schon eine Kiste liegt.",
    },
    {
      name: "hasRight",
      block: "Rechtes Kind belegt?",
      returns: "boolean",
      tooltip: "Wahr, wenn unter dem Knoten rechts schon eine Kiste liegt.",
    },
    {
      name: "atRoot",
      block: "An der Wurzel?",
      returns: "boolean",
      tooltip: "Wahr, wenn der Greifer am obersten Knoten des Turms steht.",
    },
    {
      name: "slotMiddle",
      block: "Mitte von %1 und %2",
      params: [
        { label: "von", type: "number", default: 0 },
        { label: "bis", type: "number", default: 0 },
      ],
      returns: "number",
      tooltip: "Der Platz in der Mitte zwischen zwei Plätzen, abgerundet.",
    },
  ],
  create: (setup) => {
    const state: LagerState = {
      arm: setup.arm ?? 0,
      slots: [...setup.crates],
      held: 0,
      handling: 0,
      travel: 0,
    };
    if (setup.tags) {
      state.tags = state.slots.map((_, i) => setup.tags![i] ?? 0);
      state.heldTag = 0;
    }
    if (setup.stacks) {
      state.stacks = [...setup.stacks];
      state.piles = state.slots.map((_, i) =>
        setup.stacks!.includes(i) ? [...(setup.stackCrates?.[i] ?? [])] : [],
      );
      for (const i of setup.stacks) mirror(state, i);
    }
    if (setup.belt) {
      const ready = setup.belt.onBelt ?? 1;
      state.belt = {
        slot: setup.belt.slot,
        queue: setup.belt.incoming.slice(0, ready),
        coming: setup.belt.incoming.slice(ready),
      };
      mirror(state, setup.belt.slot);
    }
    if (setup.auxSlots) {
      state.aux = Array(setup.auxSlots).fill(0);
      state.row = 0;
    }
    if (setup.tower)
      state.tower = {
        depth: setup.tower.depth,
        nodes: towerNodes(setup.tower),
        at: -1,
      };
    if (tracking(setup)) {
      state.looks = 0;
      state.seen = [];
    }
    return state;
  },
  run(state, name, _args, setup) {
    const here = state.slots[state.arm];
    const back = state.row === 1;
    if (name === "armLeft" || name === "armRight") {
      if (inTower(state))
        throw new UniverseError(
          "Der Greifer steckt im Turm. Verlasse ihn zuerst mit „Turm verlassen“.",
          "in_tower",
        );
      const next = state.arm + (name === "armLeft" ? -1 : 1);
      const length = back ? state.aux!.length : state.slots.length;
      if (next < 0 || next >= length)
        throw new UniverseError(
          `Der Arm steht schon am ${name === "armLeft" ? "linken" : "rechten"} Ende der Schiene.`,
          "rail_end",
        );
      state.arm = next;
      state.travel++;
      return `Der Arm steht über Platz ${next}.`;
    }
    if (name === "armBack" || name === "armFront") {
      if (!state.aux)
        throw new UniverseError(
          "In dieser Aufgabe gibt es kein Hilfsregal.",
          "no_aux",
        );
      if (inTower(state))
        throw new UniverseError(
          "Der Greifer steckt im Turm. Verlasse ihn zuerst mit „Turm verlassen“.",
          "in_tower",
        );
      if (name === "armBack") {
        if (back)
          throw new UniverseError(
            "Der Arm steht schon hinten am Hilfsregal.",
            "row",
          );
        if (state.arm >= state.aux.length)
          throw new UniverseError(
            `Hinter Platz ${state.arm} gibt es kein Hilfsregal. Es hat nur die Plätze 0 bis ${state.aux.length - 1}.`,
            "no_aux_slot",
          );
        state.row = 1;
      } else {
        if (!back)
          throw new UniverseError("Der Arm steht schon vorn am Regal.", "row");
        state.row = 0;
      }
      state.travel++;
      return state.row === 1
        ? "Der Arm steht über dem Hilfsregal."
        : "Der Arm steht über dem Regal.";
    }
    if (name === "grab" || name === "drop" || name === "swap") {
      if (inTower(state))
        throw new UniverseError(
          "Im Turm legst du Kisten mit „Kiste im Knoten ablegen“ ab. Verlasse ihn mit „Turm verlassen“, wenn du greifen willst.",
          "in_tower",
        );
    }
    const onShelf = !back && !isStack(state, state.arm) && !isBelt(state, state.arm);
    if (setup.fillInOrder && onShelf && here && (name === "grab" || name === "swap"))
      throw new UniverseError(
        "Was im Regal steht, bleibt stehen. Lagere Kisten auf dem Stapel oder am Band zwischen.",
        "shelf_fixed",
      );
    if (name === "drop" && onShelf && state.held) {
      if (setup.fillInOrder) {
        const next = state.slots.findIndex(
          (crate, i) => !crate && !isStack(state, i) && !isBelt(state, i),
        );
        if (state.arm !== next)
          throw new UniverseError(
            `Das Regal füllst du der Reihe nach. Die nächste Kiste gehört auf Platz ${next}.`,
            "shelf_order",
          );
      }
      if (setup.viaStack) {
        if (state.belt?.queue.length || state.belt?.coming.length)
          throw new UniverseError(
            "Auf dem Band liegen noch Kisten. Setze erst alle auf den Stapel bei Platz 1.",
            "belt_not_empty",
          );
        if (!state.stacked?.includes(state.held))
          throw new UniverseError(
            `Kiste ${state.held} lag noch nicht auf dem Stapel bei Platz 1.`,
            "not_stacked",
          );
      }
    }
    if (name === "grab") {
      if (state.held)
        throw new UniverseError(
          "Der Greifer hält schon eine Kiste. Setze sie zuerst ab.",
          "hand_full",
        );
      if (back) {
        const crate = state.aux![state.arm];
        if (!crate)
          throw new UniverseError(
            `Auf dem Hilfsregal steht auf Platz ${state.arm} keine Kiste.`,
            "slot_empty",
          );
        state.held = crate;
        state.aux![state.arm] = 0;
        state.handling++;
        changed(state);
        return `Kiste ${crate} vom Hilfsregal gegriffen.`;
      }
      if (isStack(state, state.arm)) {
        const pile = state.piles![state.arm];
        if (!pile.length)
          throw new UniverseError(
            `Der Stapel auf Platz ${state.arm} ist leer.`,
            "stack_empty",
          );
        state.held = pile.pop()!;
        mirror(state, state.arm);
        state.handling++;
        changed(state);
        return `Oberste Kiste ${state.held} vom Stapel genommen.`;
      }
      if (isBelt(state, state.arm)) {
        const belt = state.belt!;
        if (!belt.queue.length)
          throw new UniverseError(
            "Auf dem Band liegt gerade keine Kiste.",
            "belt_empty",
          );
        state.held = belt.queue.shift()!;
        // The belt runs on: the next crate in line arrives at the back.
        if (belt.coming.length) belt.queue.push(belt.coming.shift()!);
        mirror(state, state.arm);
        state.handling++;
        changed(state);
        return `Vorderste Kiste ${state.held} vom Band genommen.`;
      }
      if (!here)
        throw new UniverseError(
          "Unter dem Arm steht keine Kiste.",
          "slot_empty",
        );
      state.held = here;
      state.heldFrom = state.arm;
      state.slots[state.arm] = 0;
      if (state.tags) {
        state.heldTag = state.tags[state.arm];
        state.tags[state.arm] = 0;
      }
      state.handling++;
      changed(state);
      return `Kiste ${here} gegriffen.`;
    }
    if (name === "drop") {
      if (!state.held)
        throw new UniverseError("Der Greifer ist leer.", "hand_empty");
      if (back) {
        if (state.aux![state.arm])
          throw new UniverseError(
            `Platz ${state.arm} des Hilfsregals ist belegt. Nutze einen leeren Platz.`,
            "slot_full",
          );
        state.aux![state.arm] = state.held;
        state.held = 0;
        if (setup.merge) state.auxDrops = (state.auxDrops ?? 0) + 1;
        state.handling++;
        changed(state);
        return `Kiste auf Platz ${state.arm} des Hilfsregals abgesetzt.`;
      }
      if (isStack(state, state.arm)) {
        const pile = state.piles![state.arm];
        const limit = setup.stackMax ?? 8;
        if (pile.length >= limit)
          throw new UniverseError(
            `Der Stapel ist voll: mehr als ${limit} Kisten passen nicht.`,
            "stack_full",
          );
        const top = pile.at(-1);
        if (setup.noBiggerOnSmaller && top !== undefined && state.held > top)
          throw new UniverseError(
            `Regel verletzt: Die große Kiste ${state.held} darf nicht auf die kleinere Kiste ${top}.`,
            "bigger_on_smaller",
          );
        pile.push(state.held);
        if (setup.viaStack) (state.stacked ??= []).push(state.held);
        state.held = 0;
        mirror(state, state.arm);
        state.handling++;
        changed(state);
        return `Kiste oben auf den Stapel gelegt.`;
      }
      if (isBelt(state, state.arm)) {
        const belt = state.belt!;
        if (belt.queue.length >= 12)
          throw new UniverseError(
            "Das Band ist voll: mehr als 12 Kisten passen nicht darauf.",
            "belt_full",
          );
        belt.queue.push(state.held);
        state.held = 0;
        mirror(state, state.arm);
        state.handling++;
        changed(state);
        return "Kiste hinten aufs Band gelegt.";
      }
      if (here)
        throw new UniverseError(
          `Platz ${state.arm} ist belegt. Eine Kiste kann nur auf einen leeren Platz.`,
          "slot_full",
        );
      state.slots[state.arm] = state.held;
      if (state.tags) {
        state.tags[state.arm] = state.heldTag ?? 0;
        state.heldTag = 0;
      }
      state.held = 0;
      state.handling++;
      changed(state);
      if (setup.pivotFirst && pivotSettled(state.slots, setup.crates))
        state.partitioned = true;
      return `Kiste auf Platz ${state.arm} abgesetzt.`;
    }
    if (name === "swap") {
      if (setup.merge)
        throw new UniverseError(
          "Beim Mergesort wird nicht getauscht. Führe die Hälften über das Hilfsregal zusammen.",
          "no_swap",
        );
      if (!state.held)
        throw new UniverseError(
          "Zum Tauschen muss der Greifer eine Kiste halten.",
          "hand_empty",
        );
      if (isStack(state, state.arm) || isBelt(state, state.arm))
        throw new UniverseError(
          "Auf einem Stapel oder am Band gibt es kein Tauschen. Nutze „absetzen“ und „greifen“.",
          "no_swap",
        );
      if (back) {
        const crate = state.aux![state.arm];
        if (!crate)
          throw new UniverseError(
            "Auf dem Hilfsregal steht hier keine Kiste zum Tauschen. Nutze „absetzen“.",
            "slot_empty",
          );
        state.aux![state.arm] = state.held;
        state.held = crate;
        state.handling++;
        changed(state);
        return `Getauscht: Kiste ${crate} ist jetzt im Greifer.`;
      }
      if (!here && state.heldFrom === state.arm)
        throw new UniverseError(
          "Du tauschst einen Platz mit sich selbst. Prüfe vorher, ob beide Plätze verschieden sind.",
          "swap_self",
        );
      if (!here)
        throw new UniverseError(
          "Unter dem Arm steht keine Kiste zum Tauschen. Nutze „absetzen“.",
          "slot_empty",
        );
      if (
        setup.swapNeighbourOnly &&
        Math.abs(state.arm - (state.heldFrom ?? state.arm)) !== 1
      )
        state.farSwaps = (state.farSwaps ?? 0) + 1;
      state.heldFrom = state.arm;
      state.slots[state.arm] = state.held;
      state.held = here;
      if (state.tags) {
        const mark = state.tags[state.arm];
        state.tags[state.arm] = state.heldTag ?? 0;
        state.heldTag = mark;
      }
      state.handling++;
      changed(state);
      return `Getauscht: Kiste ${here} ist jetzt im Greifer.`;
    }
    if (name === "towerEnter") {
      if (!state.tower)
        throw new UniverseError(
          "In dieser Aufgabe gibt es keinen Sortierturm.",
          "no_tower",
        );
      if (inTower(state))
        throw new UniverseError("Der Greifer ist schon im Turm.", "in_tower");
      if (state.row === 1)
        throw new UniverseError(
          "Schwenke den Arm zuerst mit „Arm zum Regal“ nach vorn.",
          "row",
        );
      state.tower.at = 0;
      state.travel++;
      return "Der Greifer steht an der Wurzel des Turms.";
    }
    if (name === "towerLeft" || name === "towerRight") {
      const tower = needTower(state);
      if (!tower.nodes[tower.at])
        throw new UniverseError(
          "Dieser Knoten ist leer, darunter gibt es nichts. Lege hier eine Kiste ab oder fahre nach oben.",
          "node_empty",
        );
      const child = 2 * tower.at + (name === "towerLeft" ? 1 : 2);
      if (child >= tower.nodes.length)
        throw new UniverseError(
          `Der Turm hat nur ${tower.depth} Ebenen. Weiter unten gibt es keinen Knoten.`,
          "tower_bottom",
        );
      if (setup.occupiedOnly && !tower.nodes[child])
        throw new UniverseError(
          `${name === "towerLeft" ? "Links" : "Rechts"} darunter liegt keine Kiste. Prüfe vorher mit „${name === "towerLeft" ? "Linkes" : "Rechtes"} Kind belegt?“.`,
          "child_empty",
        );
      tower.at = child;
      state.travel++;
      return `Der Greifer steht am ${name === "towerLeft" ? "linken" : "rechten"} Kind.`;
    }
    if (name === "towerUp") {
      const tower = needTower(state);
      if (tower.at === 0)
        throw new UniverseError(
          "Der Greifer steht schon an der Wurzel. Weiter oben ist nichts.",
          "tower_top",
        );
      tower.at = Math.floor((tower.at - 1) / 2);
      state.travel++;
      return "Der Greifer steht beim Elternknoten.";
    }
    if (name === "placeNode") {
      const tower = needTower(state);
      if (!state.held)
        throw new UniverseError(
          "Der Greifer ist leer. Es gibt nichts abzulegen.",
          "hand_empty",
        );
      if (tower.nodes[tower.at])
        throw new UniverseError(
          `Dieser Knoten ist schon belegt (Kiste ${tower.nodes[tower.at]}). Fahre nach links oder rechts weiter.`,
          "node_full",
        );
      tower.nodes[tower.at] = state.held;
      state.held = 0;
      state.handling++;
      changed(state);
      return "Kiste im Knoten abgelegt.";
    }
    if (name === "towerExit") {
      const tower = needTower(state);
      tower.at = -1;
      state.travel++;
      return "Der Greifer ist aus dem Turm herausgefahren.";
    }
    throw new UniverseError("Diesen Lagerbefehl gibt es nicht.");
  },
  ask(state, name, args, setup) {
    // Merge: reading the auxiliary shelf from below the arm costs a look as well.
    if (setup.merge && state.row === 1 && (name === "crateValue" || name === "stackTop"))
      look(state, setup, `a${state.arm}`);
    if (name === "crateValue") return below(state);
    if (name === "heldValue") return state.held;
    if (name === "slotEmpty") return below(state) === 0;
    if (name === "armPosition") return state.arm;
    if (name === "slotCount") return state.slots.length;
    if (name === "crateAt") {
      const i = index(args[0], state.slots.length);
      look(state, setup, `f${i}`);
      return state.slots[i];
    }
    if (name === "auxAt") {
      if (!state.aux)
        throw new UniverseError(
          "In dieser Aufgabe gibt es kein Hilfsregal.",
          "no_aux",
        );
      const i = index(args[0], state.aux.length);
      look(state, setup, `a${i}`);
      return state.aux[i];
    }
    if (name === "stackHeight") {
      if (state.row === 1) return state.aux![state.arm] ? 1 : 0;
      if (isStack(state, state.arm)) return state.piles![state.arm].length;
      if (isBelt(state, state.arm)) return state.belt!.queue.length;
      return state.slots[state.arm] ? 1 : 0;
    }
    if (name === "stackTop") return below(state);
    if (name === "beltFront" || name === "beltLength") {
      if (!state.belt)
        throw new UniverseError(
          "In dieser Aufgabe gibt es kein Förderband.",
          "no_belt",
        );
      return name === "beltFront"
        ? (state.belt.queue[0] ?? 0)
        : state.belt.queue.length;
    }
    if (name === "armRow") return state.row ?? 0;
    if (name === "crateTag") {
      if (!state.tags) return 0;
      return state.row === 1 ? 0 : (state.tags[state.arm] ?? 0);
    }
    if (name === "slotMiddle") {
      const a = index(args[0], state.slots.length),
        b = index(args[1], state.slots.length);
      return Math.floor((a + b) / 2);
    }
    if (name === "nodeAt") {
      if (!state.tower)
        throw new UniverseError(
          "In dieser Aufgabe gibt es keinen Sortierturm.",
          "no_tower",
        );
      const node = args[0];
      if (typeof node !== "number" || !Number.isInteger(node))
        throw new UniverseError(
          "Ein Knoten braucht eine ganze Zahl als Index.",
          "type",
        );
      if (node < 0)
        throw new UniverseError(
          `Knoten ${node} gibt es nicht. Die Knoten beginnen bei 0 an der Wurzel.`,
          "index",
        );
      if (node >= state.tower.nodes.length) return 0;
      look(state, setup, `n${node}`);
      return state.tower.nodes[node];
    }
    if (
      name === "nodeValue" ||
      name === "hasLeft" ||
      name === "hasRight" ||
      name === "atRoot"
    ) {
      const tower = needTower(state);
      if (name === "nodeValue") {
        look(state, setup, `n${tower.at}`);
        return tower.nodes[tower.at];
      }
      if (name === "atRoot") return tower.at === 0;
      const child = 2 * tower.at + (name === "hasLeft" ? 1 : 2);
      return child < tower.nodes.length && !!tower.nodes[child];
    }
    throw new UniverseError("Diesen Lagersensor gibt es nicht.");
  },
  goal(state, setup, run) {
    const errors: string[] = [];
    if (setup.expectOutput === "max") {
      const expected = Math.max(...setup.crates);
      if (run.output.length !== 1 || run.output[0] !== expected) {
        if (!run.output.length)
          errors.push("Gib die größte Zahl mit „gib … aus“ aus.");
        else if (run.output.length > 1)
          errors.push(
            `Ausgegeben wurde ${run.output.map(String).join(", ")}. Gesucht ist genau eine Zahl: die größte Zahl.`,
          );
        else if (!setup.crates.includes(run.output[0] as number))
          errors.push(
            `Ausgegeben wurde ${run.output[0]}, aber keine Kiste im Regal trägt diese Zahl.`,
          );
        else
          errors.push(
            `Ausgegeben wurde ${run.output[0]}. Die größte Zahl im Regal ist größer.`,
          );
      }
    }
    const expectedOutput = answerOf(setup);
    if (expectedOutput) {
      const same =
        run.output.length === expectedOutput.length &&
        run.output.every((value, i) => value === expectedOutput[i]);
      if (!same)
        errors.push(
          run.output.length
            ? `Ausgegeben wurde ${run.output.map(String).join(", ")}, erwartet ist ${expectedOutput.join(", ")}. Prüfe Ergebnis, Reihenfolge und Anzahl der Ausgaben.`
            : `Gib das Ergebnis mit „gib … aus“ aus. Erwartet ist: ${expectedOutput.join(", ")}.`,
        );
    }
    if ((setup.emptyHand ?? true) && state.held)
      errors.push(`Der Greifer hält noch Kiste ${state.held}. Setze sie ab.`);
    const all = allCrates(state);
    const original = allCrates(lager.create(setup));
    if (all.join() !== original.join())
      errors.push("Kisten sind verloren gegangen oder doppelt.");
    if (setup.target && state.slots.join() !== setup.target.join())
      errors.push(
        `Die Kisten stehen noch nicht wie verlangt: [${state.slots.join(", ")}] statt [${setup.target.join(", ")}].`,
      );
    const row = state.slots.filter(Boolean);
    if (setup.sorted && row.some((value, i) => i > 0 && row[i - 1] > value))
      errors.push(
        `Die Reihe ist noch nicht aufsteigend sortiert: [${state.slots.join(", ")}].`,
      );
    if (setup.stable && state.tags) {
      const marks = state.slots
        .map((value, i) => ({ value, mark: state.tags![i] }))
        .filter((item) => item.value);
      const bad = marks.find(
        (item, i) =>
          i > 0 &&
          marks[i - 1].value === item.value &&
          marks[i - 1].mark > item.mark,
      );
      if (bad)
        errors.push(
          `Die Reihe ist nicht stabil: Zwei Kisten mit der Zahl ${bad.value} haben ihre ursprüngliche Reihenfolge getauscht (Kennungen ${marks[marks.indexOf(bad) - 1].mark} und ${bad.mark}).`,
        );
    }
    if (setup.maxLast && row.length && row[row.length - 1] !== Math.max(...row))
      errors.push("Die größte Kiste steht noch nicht ganz rechts.");
    if (setup.merge) {
      const { halves, copies } = mergeCost(setup.crates);
      const drops = state.auxDrops ?? 0;
      if (drops < halves || drops > copies)
        errors.push(
          `Ins Hilfsregal hast du ${drops}-mal eine Kiste gelegt, beim Mergesort sind es hier ${halves === copies ? copies : `${halves} bis ${copies}`}-mal. Teile den Bereich in Hälften und führe jedes Paar über das Hilfsregal zusammen.`,
        );
    }
    if (setup.pivotFirst && !state.partitioned)
      errors.push(
        "Das war kein Quicksort: Zuerst muss die letzte Kiste als Pivot auf ihren Endplatz, mit allen kleineren davor und allen größeren dahinter.",
      );
    if (setup.maxHandling !== undefined && state.handling > setup.maxHandling)
      errors.push(
        `Der Greifer hat ${state.handling}-mal gegriffen, getauscht oder abgesetzt. Erlaubt sind ${setup.maxHandling}.`,
      );
    for (const [slot, expected] of Object.entries(setup.targetStacks ?? {})) {
      const pile = state.piles?.[Number(slot)] ?? [];
      if (pile.join() !== expected.join())
        errors.push(
          `Auf dem Stapel bei Platz ${slot} liegt ${list(pile)} (unten → oben) statt ${list(expected)}.`,
        );
    }
    if (
      setup.targetBelt &&
      state.belt &&
      state.belt.queue.join() !== setup.targetBelt.join()
    )
      errors.push(
        `Auf dem Band liegt ${list(state.belt.queue)} (vorn → hinten) statt ${list(setup.targetBelt)}.`,
      );
    for (const [slot, expected] of Object.entries(setup.stackContents ?? {})) {
      const pile = [...(state.piles?.[Number(slot)] ?? [])].sort(
        (a, b) => a - b,
      );
      const wanted = [...expected].sort((a, b) => a - b);
      if (pile.join() !== wanted.join())
        errors.push(
          `Auf dem Stapel bei Platz ${slot} liegen ${list(pile)}, dort sollen genau diese Kisten liegen: ${list(wanted)}.`,
        );
    }
    const wantedTower = expectedTower(setup);
    if (
      wantedTower &&
      state.tower &&
      state.tower.nodes.join() !== wantedTower.join()
    )
      errors.push(
        "Der Turm sieht noch nicht richtig aus. Jede Kiste muss links liegen, wenn sie kleiner ist als der Knoten, sonst rechts. Die Kisten kommen in der Reihenfolge des Bandes.",
      );
    if (state.farSwaps)
      errors.push(
        "Hier darfst du nur mit dem Nachbarn tauschen. Lass die Kiste Platz für Platz wandern.",
      );
    if (setup.maxLooks !== undefined && (state.looks ?? 0) > setup.maxLooks)
      errors.push(
        `Du hast dir ${state.looks} Plätze angesehen. Erlaubt sind ${setup.maxLooks}.`,
      );
    if (setup.maxTravel !== undefined && state.travel > setup.maxTravel)
      errors.push(
        `Der Arm ist ${state.travel}-mal gefahren. Erlaubt sind ${setup.maxTravel}. ${
          setup.maxTravel === 0
            ? "Er soll stehen bleiben."
            : setup.maxTravel === 1
              ? "Fahre nicht zurück, merke dir die Zahl."
              : setup.answer === "inventory"
                ? "Fahre nur nach rechts, nicht zurück."
                : setup.swapNeighbourOnly
                  ? "Lass nur die neue Kiste nach links wandern und fahre nicht jedes Mal an den Anfang."
                  : "Höre auf, sobald nichts mehr zu tun ist."
        }`,
      );
    if (setup.armEnd !== undefined && state.arm !== setup.armEnd)
      errors.push(
        `Der Arm steht über Platz ${state.arm}, er soll am Ende über Platz ${setup.armEnd} stehen.`,
      );
    if (state.aux?.some(Boolean))
      errors.push("Auf dem Hilfsregal stehen noch Kisten. Räume es auf.");
    if (inTower(state))
      errors.push(
        "Der Greifer steckt noch im Turm. Verlasse ihn mit „Turm verlassen“.",
      );
    return errors;
  },
  vary(setup, random) {
    if (!setup.random) return setup;
    const { min, max, values, empty = 0, kind } = setup.random;
    const int = (lo: number, hi: number) =>
      lo + Math.floor(random() * (hi - lo + 1));
    const count = int(min, max);
    if (!kind) {
      const crates = Array.from({ length: count }, () =>
        int(values[0], values[1]),
      );
      return { ...setup, crates: [...crates, ...Array(empty).fill(0)] };
    }
    const shuffle = <T>(items: T[]): T[] => {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = int(0, i);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };
    const span = Array.from(
      { length: values[1] - values[0] + 1 },
      (_, i) => values[0] + i,
    );
    const distinct = (n: number) => shuffle(span).slice(0, n);
    const zeros = (n: number) => Array<number>(n).fill(0);
    const asc = (a: number, b: number) => a - b;
    /** A key which is in the row (about half of the rounds, so both outcomes occur) or not. */
    const keyFor = (row: number[], present = 0.5) => {
      const absent = span.filter((value) => !row.includes(value));
      return random() < present || !absent.length
        ? row[int(0, row.length - 1)]
        : absent[int(0, absent.length - 1)];
    };
    /** Distinct values which a tower with `depth` levels accepts, in insertion order. */
    const treeOrder = (n: number, depth: number): number[] => {
      for (let attempt = 0; attempt < 40; attempt++) {
        const order = distinct(n);
        const nodes: number[] = Array(2 ** depth - 1).fill(0);
        if (order.every((value) => heapInsert(nodes, value))) return order;
      }
      return levelOrder(distinct(n).sort(asc));
    };
    switch (kind) {
      case "search": {
        const crates = distinct(count);
        const next = { ...setup, crates, inputs: [keyFor(crates, 0.55)] };
        return setup.answer === "linearLooks"
          ? { ...next, maxLooks: answerOf(next)![0], maxTravel: 0 }
          : next;
      }
      case "sortedSearch": {
        const crates = distinct(count).sort(asc);
        return {
          ...setup,
          crates,
          inputs: [keyFor(crates, 0.55)],
          maxLooks: Math.floor(Math.log2(count)) + 1,
        };
      }
      case "reverse": {
        const pile = Array.from({ length: count }, () =>
          int(values[0], values[1]),
        );
        return {
          ...setup,
          stackCrates: { 0: pile },
          targetStacks: { 1: [...pile].reverse() },
        };
      }
      case "inventory": {
        // Scattered gaps: at least one empty slot and at least one crate.
        const crates = Array.from({ length: count }, () =>
          random() < 0.35 ? 0 : int(values[0], values[1]),
        );
        if (!crates.includes(0)) crates[int(0, count - 1)] = 0;
        if (crates.every((crate) => !crate))
          crates[int(0, count - 1)] = int(values[0], values[1]);
        return setup.answer === "inventory"
          ? { ...setup, crates, maxTravel: count - 1 }
          : { ...setup, crates };
      }
      case "reports": {
        const lists = Array.from({ length: 3 }, () =>
          Array.from({ length: int(min, max) }, () =>
            int(values[0], values[1]),
          ),
        );
        return { ...setup, inputs: lists };
      }
      case "flip": {
        const crates = Array.from({ length: count }, () =>
          int(values[0], values[1]),
        );
        return {
          ...setup,
          crates,
          target: [...crates].reverse(),
          maxTravel: reverseBudget(count),
          maxHandling: reverseHandling(count),
        };
      }
      case "parity": {
        const pile = Array.from({ length: count }, () =>
          int(values[0], values[1]),
        );
        return {
          ...setup,
          stackCrates: { 0: pile },
          stackContents: {
            1: pile.filter((value) => value % 2 === 0),
            2: pile.filter((value) => value % 2 === 1),
          },
        };
      }
      case "band": {
        const incoming = distinct(count);
        return {
          ...setup,
          crates: zeros(count + 1),
          belt: { slot: 0, incoming, onBelt: 1 },
          target: [0, ...incoming],
        };
      }
      case "rangier": {
        const incoming = distinct(count);
        let output = incoming;
        for (
          let attempt = 0;
          attempt < 30 && output.join() === incoming.join();
          attempt++
        ) {
          const stack: number[] = [],
            result: number[] = [];
          let next = 0;
          while (result.length < count) {
            if (next < count && (!stack.length || random() < 0.55))
              stack.push(incoming[next++]);
            else result.push(stack.pop()!);
          }
          output = result;
        }
        return {
          ...setup,
          crates: zeros(count + 2),
          belt: { slot: 0, incoming, onBelt: count },
          inputs: [output],
          target: [0, 0, ...output],
        };
      }
      case "brackets": {
        // Open with 1–3, close with 4–6 (type + 3). Balanced in about half of the rounds.
        const pairs = Math.floor(count / 2);
        const sequence: number[] = [];
        const open: number[] = [];
        let opened = 0;
        while (sequence.length < pairs * 2) {
          if (opened < pairs && (!open.length || random() < 0.55)) {
            const type = int(1, 3);
            sequence.push(type);
            open.push(type);
            opened++;
          } else sequence.push(open.pop()! + 3);
        }
        if (random() < 0.5) {
          // One wrong crate can never leave the sequence balanced.
          const where = int(0, sequence.length - 1);
          const others = [1, 2, 3, 4, 5, 6].filter(
            (value) => value !== sequence[where],
          );
          sequence[where] = others[int(0, others.length - 1)];
        }
        return {
          ...setup,
          crates: zeros(3),
          belt: { slot: 0, incoming: sequence, onBelt: sequence.length },
        };
      }
      case "insertRow": {
        const row = distinct(count + 1);
        const fresh = row.pop()!;
        row.sort(asc);
        const result = [...row, fresh].sort(asc);
        return {
          ...setup,
          crates: [0, ...row, 0],
          belt: { slot: 0, incoming: [fresh], onBelt: 1 },
          target: [0, ...result],
        };
      }
      case "tags": {
        // The given far-swapping selection sort mixes up equal numbers, and the stable selection sort is clearly shorter than bubble sort.
        let crates: number[] = [];
        for (let attempt = 0; attempt < 60; attempt++) {
          crates = Array.from({ length: count }, () =>
            int(values[0], values[1]),
          );
          if (
            !farSelectionIsStable(crates) &&
            bubbleTravel(crates) - stableSelectionTravel(crates) >=
              STABLE_SLACK + 2
          )
            break;
        }
        return {
          ...setup,
          crates,
          tags: crates.map((_, i) => i + 1),
          maxTravel: stableSelectionTravel(crates) + STABLE_SLACK,
        };
      }
      case "insertion": {
        // Almost sorted: one or two crates stand a few places off.
        let crates: number[] = [];
        for (let attempt = 0; attempt < 60; attempt++) {
          crates = distinct(count).sort(asc);
          // One small crate stands at least three places right of its goal.
          const target = int(0, count - 4);
          crates.splice(target + int(3, 4), 0, ...crates.splice(target, 1));
          if (random() < 0.5) {
            const from = int(0, count - 1),
              to = Math.max(0, Math.min(count - 1, from + int(-2, 2)));
            crates.splice(to, 0, ...crates.splice(from, 1));
          }
          const sortedRow = [...crates].sort(asc);
          if (!crates.some((crate, i) => i - sortedRow.indexOf(crate) >= 3))
            continue;
          if (
            bubbleTravel(crates) - insertionTravel(crates) >=
              INSERTION_SLACK + 3 &&
            bubbleLooks(crates) > insertionLookBudget(crates) + 3
          )
            break;
        }
        if (bubbleLooks(crates) <= insertionLookBudget(crates) + 3)
          // A crate which stands at the far end needs many bubble passes.
          crates = [...distinct(count).sort(asc)].map((_, i, row) =>
            i === count - 1 ? row[0] : row[i + 1],
          );
        return {
          ...setup,
          crates,
          maxTravel: insertionTravel(crates) + INSERTION_SLACK,
          maxLooks: insertionLookBudget(crates),
        };
      }
      case "nearlySorted": {
        const crates = distinct(count).sort(asc);
        // A third is sorted, a third needs at least three passes, a third has one or two stray neighbours.
        const mode = int(0, 2);
        if (mode === 1) {
          const [smallest] = crates.splice(0, 1);
          crates.splice(int(3, count - 1), 0, smallest);
        } else if (mode === 2)
          for (let swaps = int(1, 2); swaps > 0; swaps--) {
            const i = int(0, count - 2);
            [crates[i], crates[i + 1]] = [crates[i + 1], crates[i]];
          }
        return {
          ...setup,
          crates,
          maxTravel: bubbleTravel(crates) + count - 1,
        };
      }
      case "mergesort": {
        const crates = Array.from({ length: count }, () =>
          int(values[0], values[1]),
        );
        return {
          ...setup,
          crates,
          auxSlots: count,
          maxLooks: mergeCost(crates).looks,
        };
      }
      case "selection": {
        const crates = distinct(count);
        return { ...setup, crates, maxHandling: 3 * (count - 1) };
      }
      case "selectionDup": {
        // At least one number occurs twice, so "larger" and "larger or equal" differ.
        const crates = distinct(count - 1);
        crates.splice(
          int(0, crates.length),
          0,
          crates[int(0, crates.length - 1)],
        );
        return { ...setup, crates, maxHandling: 3 * (count - 1) };
      }
      case "quicksort": {
        // Bubble sort needs clearly more handlings than quicksort, and no simple method passes the pivot state.
        let crates: number[] = [];
        for (let attempt = 0; attempt < 400; attempt++) {
          crates = distinct(count);
          if (fitsQuicksort(crates)) break;
        }
        if (!fitsQuicksort(crates)) crates = [...QUICKSORT_FALLBACK];
        return {
          ...setup,
          crates,
          maxHandling: quicksortHandling(crates) + QUICKSORT_SLACK,
        };
      }
      case "tree": {
        const order = treeOrder(count, setup.tower?.depth ?? 3);
        const nodes: number[] = Array(2 ** (setup.tower?.depth ?? 3) - 1).fill(
          0,
        );
        order.forEach((value) => heapInsert(nodes, value));
        return {
          ...setup,
          tower: { depth: setup.tower?.depth ?? 3, values: nodes },
        };
      }
      case "treeSearch": {
        const depth = setup.tower?.depth ?? 4;
        const order = treeOrder(count, depth);
        const nodes: number[] = Array(2 ** depth - 1).fill(0);
        order.forEach((value) => heapInsert(nodes, value));
        return {
          ...setup,
          tower: { depth, values: nodes },
          inputs: [keyFor(order)],
          maxLooks: depth,
        };
      }
      case "insertTree": {
        const depth = setup.tower?.depth ?? 3;
        const incoming = treeOrder(count, depth);
        return {
          ...setup,
          tower: { depth, values: [] },
          belt: { slot: 0, incoming, onBelt: incoming.length },
        };
      }
      case "sortedLinear": {
        const crates = distinct(count).sort(asc);
        const key = keyFor(crates, 0.5);
        return {
          ...setup,
          crates,
          inputs: [key],
          maxLooks: Math.min(
            count,
            crates.filter((crate) => crate < key).length + 1,
          ),
        };
      }
      case "sortedCheck": {
        const crates = distinct(count).sort(asc);
        // A quarter of the rows are sorted, in the others two neighbours are swapped (anywhere, first, last).
        const mode = int(0, 3);
        const at = mode === 1 ? int(0, count - 2) : mode === 2 ? 0 : count - 2;
        if (mode) [crates[at], crates[at + 1]] = [crates[at + 1], crates[at]];
        return { ...setup, crates };
      }
      case "searchDup": {
        const crates = Array.from({ length: count }, () =>
          int(values[0], values[1]),
        );
        const repeated = () =>
          [...new Set(crates)].filter(
            (v) => crates.filter((c) => c === v).length > 1,
          );
        if (!repeated().length) crates[int(1, count - 1)] = crates[0];
        const twice = repeated();
        const key =
          random() < 0.65
            ? twice[int(0, twice.length - 1)]
            : keyFor(crates, 0.5);
        return { ...setup, crates, inputs: [key] };
      }
      case "sortedDup": {
        const crates = Array.from({ length: count }, () =>
          int(values[0], values[1]),
        ).sort(asc);
        const key =
          random() < 0.7 ? crates[int(0, count - 1)] : keyFor(crates, 0);
        return {
          ...setup,
          crates,
          inputs: [key],
          maxLooks: Math.floor(Math.log2(count)) + 2,
        };
      }
      case "beltRotate": {
        const incoming = distinct(count);
        const top = Math.max(...incoming);
        // The largest crate is rarely in front already.
        if (incoming[0] === top && random() < 0.85) {
          const k = int(1, count - 1);
          [incoming[0], incoming[k]] = [incoming[k], incoming[0]];
        }
        const at = incoming.indexOf(top);
        return {
          ...setup,
          crates: [0],
          belt: { slot: 0, incoming, onBelt: count },
          targetBelt: [...incoming.slice(at), ...incoming.slice(0, at)],
        };
      }
      case "beltReverse": {
        const incoming = distinct(count);
        return {
          ...setup,
          crates: zeros(count + 2),
          belt: { slot: 0, incoming, onBelt: count },
          target: [0, 0, ...[...incoming].reverse()],
        };
      }
      case "stackMax": {
        const pile = Array.from({ length: count }, () =>
          int(values[0], values[1]),
        );
        return {
          ...setup,
          stackCrates: { 0: pile },
          targetStacks: { 0: pile },
        };
      }
      case "flipRec": {
        const crates = distinct(count);
        return {
          ...setup,
          crates,
          target: [...crates].reverse(),
          maxHandling: 3 * Math.floor(count / 2),
        };
      }
      case "firstGap": {
        // Crates up to a gap, behind it anything.
        const gap = int(1, count - 1);
        const crates = Array.from({ length: count }, (_, i) =>
          i < gap || random() < 0.6 ? int(values[0], values[1]) : 0,
        );
        crates[gap] = 0;
        return { ...setup, crates };
      }
      case "chain": {
        const ascending = distinct(count).sort(asc);
        const incoming = random() < 0.5 ? ascending : ascending.reverse();
        return {
          ...setup,
          belt: { slot: 0, incoming, onBelt: incoming.length },
        };
      }
    }
    return setup;
  },
  stats: (state, setup) => {
    const rows = [
      { label: "Greifer", value: state.held ? `Kiste ${state.held}` : "leer" },
      { label: "Handgriffe", value: of(state.handling, setup.maxHandling) },
      { label: "Fahrwege", value: of(state.travel, setup.maxTravel) },
    ];
    // Without a camera (limit 0) there is nothing to count.
    if (state.looks !== undefined && setup.maxLooks !== 0)
      rows.push({
        label: "Blicke",
        // Here the limit is the answer itself and must not be shown.
        value: of(
          state.looks,
          setup.answer === "linearLooks" ? undefined : setup.maxLooks,
        ),
      });
    if (state.belt)
      rows.push({ label: "Band", value: `${state.belt.queue.length} Kisten` });
    if (state.row !== undefined)
      rows.push({ label: "Reihe", value: state.row === 1 ? "hinten" : "vorn" });
    if (setup.showInput && Array.isArray(setup.inputs?.[0]))
      rows.push({
        label: setup.showInput,
        value: (setup.inputs![0] as Value[]).join(", "),
      });
    return rows;
  },
};

/** Passes of bubble sort up to and including the first one without a swap. */
export function bubblePasses(crates: number[]): number {
  const row = [...crates];
  for (let pass = 1; ; pass++) {
    let swapped = false;
    for (let i = 0; i < row.length - 1; i++)
      if (row[i] > row[i + 1]) {
        [row[i], row[i + 1]] = [row[i + 1], row[i]];
        swapped = true;
      }
    if (!swapped) return pass;
  }
}

/**
 * Reference mergesort (left half gets the extra crate): crates copied to the
 * auxiliary shelf when whole ranges or only left halves are copied, and the look
 * budget (two looks per comparison, one per other crate, two spare).
 */
export function mergeCost(crates: number[]) {
  let compares = 0,
    copies = 0,
    halves = 0;
  const sort = (row: number[]): number[] => {
    if (row.length < 2) return row;
    const mid = Math.ceil(row.length / 2);
    const left = sort(row.slice(0, mid)),
      right = sort(row.slice(mid));
    copies += row.length;
    halves += Math.floor(row.length / 2);
    const out: number[] = [];
    while (left.length && right.length) {
      compares++;
      out.push(left[0] <= right[0] ? left.shift()! : right.shift()!);
    }
    return [...out, ...left, ...right];
  };
  sort(crates.filter(Boolean));
  return { copies, halves, looks: compares + copies + 2 };
}

/** The last crate of `start` stands on its final place, the smaller ones unsorted before it. */
export function pivotSettled(row: number[], start: number[]): boolean {
  const pivot = start[start.length - 1];
  const at = start.filter((crate) => crate < pivot).length;
  const left = row.slice(0, at);
  return (
    row[at] === pivot &&
    left.every((crate) => crate > 0 && crate < pivot) &&
    row.slice(at + 1).every((crate) => crate > pivot) &&
    left.some((crate, i) => i > 0 && left[i - 1] > crate)
  );
}

/** Whether a simple sorting method runs through the pivot state by chance. */
function simpleSortSettles(start: number[]): boolean {
  let hit = false;
  const check = (row: number[]) => {
    hit ||= pivotSettled(row, start);
  };
  const run = (sort: (row: number[]) => void) => sort([...start]);
  const swap = (row: number[], a: number, b: number) => {
    [row[a], row[b]] = [row[b], row[a]];
    check(row);
  };
  const smallest = (row: number[], from: number) => {
    let at = from;
    for (let i = from + 1; i < row.length; i++) if (row[i] < row[at]) at = i;
    return at;
  };
  run((row) => {
    for (let i = 0; i < row.length - 1; i++) swap(row, i, smallest(row, i));
  });
  run((row) => {
    for (let i = 0; i < row.length - 1; i++) {
      row.splice(i, 0, ...row.splice(smallest(row, i), 1));
      check(row);
    }
  });
  run((row) => {
    for (let end = row.length - 1; end > 0; end--)
      for (let i = 0; i < end; i++)
        if (row[i] > row[i + 1]) swap(row, i, i + 1);
  });
  run((row) => {
    for (let i = 1; i < row.length; i++)
      for (let at = i; at > 0 && row[at - 1] > row[at]; at--)
        swap(row, at - 1, at);
  });
  return hit;
}

/**
 * A row for the quicksort level: the pivot splits it, the smaller crates stay
 * unsorted after the usual partitions and no simple method passes the pivot state.
 */
export function fitsQuicksort(crates: number[]): boolean {
  const pivot = crates[crates.length - 1];
  const smaller = crates.filter((crate) => crate < pivot);
  const unsorted = (row: number[]) =>
    row.some((crate, i) => i > 0 && row[i - 1] > crate);
  if (smaller.length < 2 || smaller.length > crates.length - 2) return false;
  // Order of the smaller ones kept, or swapped to the front one by one (Lomuto).
  const front = [...crates];
  let border = 0;
  for (let j = 0; j < front.length - 1; j++)
    if (front[j] < pivot) {
      [front[border], front[j]] = [front[j], front[border]];
      border++;
    }
  return (
    unsorted(smaller) &&
    unsorted(front.slice(0, smaller.length)) &&
    !simpleSortSettles(crates)
  );
}
export const QUICKSORT_FALLBACK = [6, 2, 7, 1, 5, 3, 4];

/** Arm travel of the reference bubble sort with early exit (used for the budget). */
export function bubbleTravel(crates: number[]): number {
  const row = [...crates];
  let travel = 0;
  for (let pass = 0; ; pass++) {
    let swapped = false;
    if (pass) travel += row.length - 1;
    for (let i = 0; i < row.length - 1; i++) {
      if (row[i] > row[i + 1]) {
        [row[i], row[i + 1]] = [row[i + 1], row[i]];
        travel += 2;
        swapped = true;
      }
      travel++;
    }
    if (!swapped) return travel;
  }
}

/** Arm travel of the reference reversal: per pair there and back, then one step on. */
export function reverseTravel(slots: number): number {
  let travel = 0;
  for (let k = 0; k < Math.floor(slots / 2); k++)
    travel += 2 * (slots - 1 - 2 * k) + 1;
  return travel;
}
/** Travel budget of the reversal: the reference route plus one spare step per slot. */
export const reverseBudget = (slots: number): number =>
  reverseTravel(slots) + slots;
/** Grab, swap and drop per pair. */
export const reverseHandling = (slots: number): number =>
  3 * Math.floor(slots / 2);

/** Spare handlings / travel which a correct solution may use beyond the reference. */
export const QUICKSORT_SLACK = 8;
export const INSERTION_SLACK = 3;
export const STABLE_SLACK = 13;

/** Grab, swap and drop per far swap of the reference quicksort (last crate as pivot). */
export function quicksortHandling(crates: number[]): number {
  const row = [...crates];
  let swaps = 0;
  const swap = (a: number, b: number) => {
    if (a === b) return;
    [row[a], row[b]] = [row[b], row[a]];
    swaps++;
  };
  const sort = (left: number, right: number) => {
    if (left >= right) return;
    const pivot = row[right];
    let border = left;
    for (let j = left; j < right; j++) if (row[j] < pivot) swap(border++, j);
    swap(border, right);
    sort(left, border - 1);
    sort(border + 1, right);
  };
  sort(0, row.length - 1);
  return 3 * swaps;
}
/** Grab, swap and drop per inversion: what bubble sort needs. */
export function inversionHandling(crates: number[]): number {
  let inversions = 0;
  crates.forEach((crate, i) => {
    for (let j = i + 1; j < crates.length; j++)
      if (crate > crates[j]) inversions++;
  });
  return 3 * inversions;
}
/** Arm travel of the reference insertion sort (one crate wanders left at a time). */
export function insertionTravel(crates: number[]): number {
  const row = [...crates];
  let arm = 0,
    travel = 0;
  for (let i = 1; i < row.length; i++) {
    travel += Math.abs(arm - i);
    arm = i;
    while (arm > 0 && row[arm - 1] > row[arm]) {
      [row[arm - 1], row[arm]] = [row[arm], row[arm - 1]];
      travel += 3;
      arm--;
    }
  }
  return travel;
}
/**
 * Comparisons of the reference insertion sort: every crate is compared with its left
 * neighbour once per step it wanders, plus once for the neighbour which stops it.
 */
export function insertionChecks(crates: number[]): number {
  const row = [...crates];
  let checks = 0;
  for (let i = 1; i < row.length; i++) {
    let at = i;
    while (at > 0) {
      checks++;
      if (row[at - 1] <= row[at]) break;
      [row[at - 1], row[at]] = [row[at], row[at - 1]];
      at--;
    }
  }
  return checks;
}
/** Looks an insertion sort may use: two per comparison and one more per crate for the edge test, so sloppy but sound variants pass. */
export const insertionLookBudget = (crates: number[]): number =>
  2 * insertionChecks(crates) + crates.length;
/**
 * Looks of a bubble sort which stops after the first pass without a swap. Looks at
 * the same spot are free until a swap changes the row.
 */
export function bubbleLooks(crates: number[]): number {
  const row = [...crates];
  let looks = 0,
    seen = new Set<number>();
  const look = (i: number) => {
    if (!seen.has(i)) {
      seen.add(i);
      looks++;
    }
  };
  for (let swapped = true; swapped;) {
    swapped = false;
    for (let i = 0; i < row.length - 1; i++) {
      look(i);
      look(i + 1);
      if (row[i] > row[i + 1]) {
        [row[i], row[i + 1]] = [row[i + 1], row[i]];
        swapped = true;
        seen = new Set();
      }
    }
  }
  return looks;
}
/** Arm travel of the reference stable selection sort: the smallest crate is carried forward. */
export function stableSelectionTravel(crates: number[]): number {
  const row = [...crates];
  let arm = 0,
    travel = 0;
  for (let start = 0; start < row.length - 1; start++) {
    let smallest = start;
    for (let i = start + 1; i < row.length; i++)
      if (row[i] < row[smallest]) smallest = i;
    if (smallest === start) continue;
    travel += Math.abs(arm - smallest) + 2 * (smallest - start);
    arm = smallest;
    row.splice(start, 0, ...row.splice(smallest, 1));
  }
  return travel;
}
/** Whether selection sort with one far swap per pass keeps equal numbers in order. */
export function farSelectionIsStable(crates: number[]): boolean {
  const row = crates.map((value, i) => ({ value, tag: i }));
  for (let start = 0; start < row.length - 1; start++) {
    let smallest = start;
    for (let i = start + 1; i < row.length; i++)
      if (row[i].value < row[smallest].value) smallest = i;
    [row[start], row[smallest]] = [row[smallest], row[start]];
  }
  return row.every(
    (item, i) =>
      i === 0 || row[i - 1].value !== item.value || row[i - 1].tag < item.tag,
  );
}
