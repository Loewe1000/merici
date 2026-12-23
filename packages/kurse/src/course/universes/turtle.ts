import type { Value } from "../engine.ts";
import { gruppe, UniverseError, type Universe } from "./types.ts";

/**
 * Zeichenschildkröte: eine Schildkröte bewegt sich frei auf einer Zeichenfläche
 * (kein Gitter), dreht sich um beliebige Winkel und zieht mit dem Stift Linien.
 * Ziel ist eine Figur, kein Ort. Koordinaten: x nach rechts, y nach oben,
 * Blickrichtung in Grad im Uhrzeigersinn (0 = oben, 90 = rechts).
 */
export interface TurtleSeg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  colour?: string;
}
export interface TurtlePose {
  x: number;
  y: number;
  heading: number;
}
export interface TurtleSetup {
  /** Startposition und -richtung (Standard: Mitte, nach oben). */
  start?: TurtlePose;
  /** Anfangsfarbe des Stiftes (Standard: schwarz). */
  colour?: string;
  /** Zielfigur im Koordinatensystem der Schildkröte: Start = (0, 0), Blick nach oben, x nach rechts. */
  target: TurtleSeg[];
  /** Die Stiftfarben gehören zur Aufgabe und werden geprüft. */
  colours?: boolean;
  /** Zufällige Runden: Startposition (und Richtung), die Zielfigur wandert mit. */
  random?: { x: [number, number]; y: [number, number]; headings?: number[] };
  /**
   * Die Aufgabe legt die Drehrichtung nicht fest: Auch die Spiegelfigur (links und rechts vertauscht)
   * gilt als richtig.
   */
  mirrorOk?: boolean;
  /** Blickrichtung am Ende, gemessen ab der Startrichtung. Fehlt sie, ist sie frei. */
  endHeading?: number;
  /** Eingaben für „nächste Eingabe“ in dieser Runde; die Zielfigur gehört zu ihnen (z. B. Seitenlänge oder Liste). */
  inputs?: Value[];
  /** Zaun als Quadrat ±fence. Fehlt er, gilt die Zeichenfläche (±200). */
  fence?: number;
}
export interface TurtleState {
  x: number;
  y: number;
  heading: number;
  pen: boolean;
  colour: string;
  lines: TurtleSeg[];
  /** Letzter Befehl für die Animation. */
  last: { kind: "start" | "move" | "turn" | "pen"; amount: number };
}

export const HALF = 200;
export const MAX_LINES = 400;
const MAX_STEP = 400;
const MAX_TURN = 3600;
const TOL = 0.5;

export const TURTLE_COLOURS: Record<string, string> = {
  black: "#1f2a44",
  blue: "#27509b",
  red: "#d6453d",
  green: "#2e9e5b",
  yellow: "#e0a800",
};
export const colourName: Record<string, string> = {
  black: "schwarz",
  blue: "blau",
  red: "rot",
  green: "grün",
  yellow: "gelb",
};
const COLOUR_OPTIONS: [string, string][] = [
  ["schwarz", "black"],
  ["blau", "blue"],
  ["rot", "red"],
  ["grün", "green"],
  ["gelb", "yellow"],
];

/** Sinus/Kosinus mit exakten Werten für Vielfache von 90°. */
const trig = (degrees: number) => {
  const turns = degrees / 90;
  if (Number.isInteger(turns)) {
    const q = ((turns % 4) + 4) % 4;
    return { sin: [0, 1, 0, -1][q], cos: [1, 0, -1, 0][q] };
  }
  const r = (degrees * Math.PI) / 180;
  return { sin: Math.sin(r), cos: Math.cos(r) };
};
const norm = (heading: number) => ((heading % 360) + 360) % 360;
const round2 = (value: number) => Math.round(value * 100) / 100 + 0;

const finite = (value: Value, what: string): number => {
  if (typeof value !== "number" || !Number.isFinite(value))
    throw new UniverseError(`${what} braucht eine Zahl.`, "type");
  return value;
};

/** Zielfigur aus dem Koordinatensystem der Schildkröte in Zeichenflächen-Koordinaten. */
export function worldTarget(setup: TurtleSetup): TurtleSeg[] {
  const { x = 0, y = 0, heading = 0 } = setup.start ?? {};
  const { sin, cos } = trig(heading);
  const at = (u: number, v: number) => ({
    x: x + u * cos + v * sin,
    y: y - u * sin + v * cos,
  });
  return setup.target.map((seg) => {
    const a = at(seg.x1, seg.y1),
      b = at(seg.x2, seg.y2);
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y, colour: seg.colour };
  });
}

const key = (seg: TurtleSeg, byColour: boolean) =>
  byColour ? (seg.colour ?? "black") : "any";
const length = (s: TurtleSeg) => Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
const lineDistance = (s: TurtleSeg, x: number, y: number) => {
  const len = length(s);
  return (
    Math.abs((s.x2 - s.x1) * (y - s.y1) - (s.y2 - s.y1) * (x - s.x1)) / len
  );
};
const collinear = (a: TurtleSeg, b: TurtleSeg) =>
  lineDistance(a, b.x1, b.y1) <= TOL &&
  lineDistance(a, b.x2, b.y2) <= TOL &&
  lineDistance(b, a.x1, a.y1) <= TOL &&
  lineDistance(b, a.x2, a.y2) <= TOL;

/**
 * Verschmilzt kollineare, sich berührende oder überlappende Strecken gleicher
 * Farbe, unabhängig von Reihenfolge und Zeichenrichtung.
 */
export function mergeSegments(
  segs: TurtleSeg[],
  byColour: boolean,
): TurtleSeg[] {
  const groups = new Map<string, TurtleSeg[]>();
  for (const seg of segs) {
    if (length(seg) < 1e-6) continue;
    const k = key(seg, byColour);
    groups.set(k, [...(groups.get(k) ?? []), seg]);
  }
  const out: TurtleSeg[] = [];
  for (const [colour, list] of groups) {
    const parent = list.map((_, i) => i);
    const find = (i: number): number =>
      parent[i] === i ? i : (parent[i] = find(parent[i]));
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++)
        if (collinear(list[i], list[j])) parent[find(i)] = find(j);
    const clusters = new Map<number, TurtleSeg[]>();
    list.forEach((seg, i) => {
      const root = find(i);
      clusters.set(root, [...(clusters.get(root) ?? []), seg]);
    });
    for (const cluster of clusters.values()) {
      const rep = cluster.reduce((best, s) =>
        length(s) > length(best) ? s : best,
      );
      const len = length(rep);
      const dx = (rep.x2 - rep.x1) / len,
        dy = (rep.y2 - rep.y1) / len;
      const t = (x: number, y: number) => (x - rep.x1) * dx + (y - rep.y1) * dy;
      const spans = cluster
        .map((s) => {
          const a = t(s.x1, s.y1),
            b = t(s.x2, s.y2);
          return [Math.min(a, b), Math.max(a, b)] as [number, number];
        })
        .sort((p, q) => p[0] - q[0]);
      const merged: [number, number][] = [];
      for (const span of spans) {
        const last = merged[merged.length - 1];
        if (last && span[0] <= last[1] + TOL)
          last[1] = Math.max(last[1], span[1]);
        else merged.push([...span]);
      }
      for (const [from, to] of merged)
        out.push({
          x1: rep.x1 + dx * from,
          y1: rep.y1 + dy * from,
          x2: rep.x1 + dx * to,
          y2: rep.y1 + dy * to,
          colour: byColour ? colour : undefined,
        });
    }
  }
  return out;
}

const sameEnds = (a: TurtleSeg, b: TurtleSeg) => {
  const d = (px: number, py: number, qx: number, qy: number) =>
    Math.hypot(px - qx, py - qy);
  return (
    (d(a.x1, a.y1, b.x1, b.y1) <= TOL && d(a.x2, a.y2, b.x2, b.y2) <= TOL) ||
    (d(a.x1, a.y1, b.x2, b.y2) <= TOL && d(a.x2, a.y2, b.x1, b.y1) <= TOL)
  );
};

/** Anzahl übereinstimmender Strecken zweier bereits verschmolzener Figuren. */
function matches(drawn: TurtleSeg[], wanted: TurtleSeg[], byColour: boolean) {
  const used = new Set<number>();
  let count = 0;
  for (const want of wanted) {
    const index = drawn.findIndex(
      (seg, i) =>
        !used.has(i) &&
        (!byColour || (seg.colour ?? "black") === (want.colour ?? "black")) &&
        sameEnds(seg, want),
    );
    if (index >= 0) {
      used.add(index);
      count++;
    }
  }
  return count;
}

/** Gezeichnete und gewünschte Linien nach dem Verschmelzen, plus Treffer. */
export function compareFigures(
  drawn: TurtleSeg[],
  wanted: TurtleSeg[],
  byColour: boolean,
) {
  const d = mergeSegments(drawn, byColour),
    w = mergeSegments(wanted, byColour);
  return { drawn: d, wanted: w, matched: matches(d, w, byColour) };
}

/** Spiegelt eine Figur an der Achse durch den Start in Blickrichtung (links wird rechts). */
function mirrorFigure(figure: TurtleSeg[], setup: TurtleSetup): TurtleSeg[] {
  const { x = 0, y = 0, heading = 0 } = setup.start ?? {};
  const { sin, cos } = trig(heading);
  const flip = (px: number, py: number) => {
    const dx = px - x,
      dy = py - y;
    const u = dx * cos - dy * sin,
      v = dx * sin + dy * cos;
    return { x: x + -u * cos + v * sin, y: y - -u * sin + v * cos };
  };
  return figure.map((seg) => {
    const a = flip(seg.x1, seg.y1),
      b = flip(seg.x2, seg.y2);
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y, colour: seg.colour };
  });
}

/** Dreht eine Figur um den Punkt (cx, cy) um `degrees` Grad. */
function rotateFigure(
  figure: TurtleSeg[],
  cx: number,
  cy: number,
  degrees: number,
): TurtleSeg[] {
  const r = (degrees * Math.PI) / 180;
  const sin = Math.sin(r),
    cos = Math.cos(r);
  const turn = (px: number, py: number) => ({
    x: cx + (px - cx) * cos - (py - cy) * sin,
    y: cy + (px - cx) * sin + (py - cy) * cos,
  });
  return figure.map((seg) => {
    const a = turn(seg.x1, seg.y1),
      b = turn(seg.x2, seg.y2);
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y, colour: seg.colour };
  });
}

/**
 * Winkel in ganzen Grad, um den die gezeichnete Figur (um den Startpunkt) gedreht werden muss,
 * damit sie zur Zielfigur passt, oder null. Kandidaten sind die Richtungsunterschiede gleich langer Strecken.
 */
function rotationOf(
  drawn: TurtleSeg[],
  wanted: TurtleSeg[],
  setup: TurtleSetup,
  byColour: boolean,
): number | null {
  if (!drawn.length || drawn.length > 80) return null;
  const { x = 0, y = 0 } = setup.start ?? {};
  const direction = (seg: TurtleSeg) =>
    (Math.atan2(seg.y2 - seg.y1, seg.x2 - seg.x1) * 180) / Math.PI;
  const candidates = new Set<number>();
  for (const have of drawn)
    for (const want of wanted) {
      if (Math.abs(length(want) - length(have)) > TOL) continue;
      // Eine Strecke kann in beide Richtungen gezeichnet worden sein.
      for (const turn of [
        direction(want) - direction(have),
        direction(want) - direction(have) + 180,
      ]) {
        const angle = Math.round(((turn % 360) + 360) % 360) % 360;
        if (angle !== 0) candidates.add(angle);
      }
    }
  for (const angle of candidates)
    if (
      matches(rotateFigure(drawn, x, y, angle), wanted, byColour) ===
      wanted.length
    )
      return angle;
  return null;
}

/** Richtung einer Strecke in ganzen Grad (0 bis 179), unabhängig von der Zeichenrichtung. */
const lineAngle = (seg: TurtleSeg) =>
  Math.round(
    ((((Math.atan2(seg.y2 - seg.y1, seg.x2 - seg.x1) * 180) / Math.PI) % 180) +
      180) %
      180,
  ) % 180;

/**
 * Gleich viele Linien in denselben Richtungen, aber andere Längen: liefert
 * „kurz“ oder „lang“, wenn alle Seiten in dieselbe Richtung abweichen, sonst „anders“.
 */
function lengthMismatch(
  drawn: TurtleSeg[],
  wanted: TurtleSeg[],
): "kurz" | "lang" | "anders" | null {
  if (drawn.length !== wanted.length || !drawn.length) return null;
  const angles = (list: TurtleSeg[]) =>
    list
      .map(lineAngle)
      .sort((a, b) => a - b)
      .join(",");
  if (angles(drawn) !== angles(wanted)) return null;
  const byAngle = (list: TurtleSeg[]) =>
    [...list].sort(
      (a, b) => lineAngle(a) - lineAngle(b) || length(a) - length(b),
    );
  const d = byAngle(drawn),
    w = byAngle(wanted);
  const diffs = d.map((seg, i) => length(seg) - length(w[i]));
  if (diffs.every((diff) => Math.abs(diff) <= TOL)) return null;
  if (diffs.every((diff) => diff <= TOL)) return "kurz";
  if (diffs.every((diff) => diff >= -TOL)) return "lang";
  return "anders";
}

/** Beträge der Drehwinkel zwischen aufeinanderfolgenden Strecken, in Zeichenreihenfolge. */
function turnAngles(segs: TurtleSeg[]): Set<number> {
  const heading = (s: TurtleSeg) =>
    (Math.atan2(s.y2 - s.y1, s.x2 - s.x1) * 180) / Math.PI;
  const turns = new Set<number>();
  for (let i = 1; i < segs.length; i++) {
    const turn = Math.round(Math.abs(norm(heading(segs[i]) - heading(segs[i - 1]) + 180) - 180));
    if (turn) turns.add(turn);
  }
  return turns;
}

/** Wie viel der Zielfigur getroffen ist (0 bis 1) und wie lang die Striche daneben sind. */
function coverage(drawn: TurtleSeg[], wanted: TurtleSeg[], byColour: boolean) {
  const d = mergeSegments(drawn, byColour),
    w = mergeSegments(wanted, byColour);
  let total = 0,
    hit = 0;
  for (const want of w) {
    const len = length(want);
    total += len;
    for (const have of d) {
      if (key(have, byColour) !== key(want, byColour) || !collinear(have, want))
        continue;
      const t = (x: number, y: number) =>
        ((x - want.x1) * (want.x2 - want.x1) + (y - want.y1) * (want.y2 - want.y1)) / len;
      const a = t(have.x1, have.y1),
        b = t(have.x2, have.y2);
      hit += Math.max(0, Math.min(len, Math.max(a, b)) - Math.max(0, Math.min(a, b)));
    }
  }
  const ink = d.reduce((sum, s) => sum + length(s), 0);
  return { share: total ? Math.min(1, hit / total) : 0, missed: total - hit, outside: ink - hit };
}

/** Die erste Linie der Zielfigur, die in der falschen Farbe dasteht (gezählt in Zeichenreihenfolge). */
function wrongColour(drawn: TurtleSeg[], wanted: TurtleSeg[]): string | null {
  const distinct = wanted.filter(
    (seg, i) => !wanted.slice(0, i).some((other) => sameEnds(seg, other)),
  );
  for (const [i, want] of distinct.entries()) {
    const x = (want.x1 + want.x2) / 2,
      y = (want.y1 + want.y2) / 2;
    // Die zuletzt gezeichnete Linie ist die sichtbare.
    const top = [...drawn].reverse().find(
      (seg) =>
        collinear(seg, want) &&
        Math.hypot(seg.x1 - x, seg.y1 - y) + Math.hypot(seg.x2 - x, seg.y2 - y) <= length(seg) + TOL,
    );
    const colour = want.colour ?? "black";
    if (top && (top.colour ?? "black") !== colour)
      return `Die ${i ? `${i + 1}.` : "erste"} Linie soll ${colourName[colour]} sein.`;
  }
  return null;
}

const lines = (n: number) => (n === 1 ? "Linie" : "Linien");
const count = (n: number) => (n === 1 ? "Eine" : String(n));

export const turtle: Universe<TurtleState, TurtleSetup> = {
  id: "turtle",
  title: "Zeichenschildkröte",
  tagline:
    "Eine Schildkröte zieht mit dem Stift Linien: Figuren aus Strecken und Winkeln.",
  colour: "#0f8a8a",
  gruppen: [
    gruppe("Bewegen", "motion", "forward", "turnLeft", "turnRight"),
    gruppe("Zeichnen", "action", "penUp", "penDown", "penColor"),
  ],
  commands: [
    {
      name: "forward",
      block: "gehe %1 Schritte",
      params: [{ label: "Schritte", type: "number", default: 50 }],
      tooltip:
        "Die Schildkröte läuft in Blickrichtung. Ist der Stift unten, zieht sie dabei eine Linie.",
    },
    {
      name: "turnLeft",
      block: "drehe links um %1 Grad",
      params: [{ label: "Grad", type: "number", default: 90 }],
      tooltip: "Dreht die Schildkröte gegen den Uhrzeigersinn auf der Stelle.",
    },
    {
      name: "turnRight",
      block: "drehe rechts um %1 Grad",
      params: [{ label: "Grad", type: "number", default: 90 }],
      tooltip: "Dreht die Schildkröte im Uhrzeigersinn auf der Stelle.",
    },
    {
      name: "penUp",
      block: "Stift heben",
      tooltip: "Ab jetzt zeichnet die Schildkröte nicht mehr.",
    },
    {
      name: "penDown",
      block: "Stift senken",
      tooltip: "Ab jetzt zeichnet die Schildkröte wieder.",
    },
    {
      name: "penColor",
      block: "Stiftfarbe %1",
      params: [
        {
          label: "Farbe",
          type: "string",
          options: COLOUR_OPTIONS,
          default: "red",
        },
      ],
      tooltip: "Wählt die Farbe für die folgenden Linien.",
    },
  ],
  queries: [
    {
      name: "roomFor",
      block: "Platz für %1 Schritte?",
      params: [{ label: "Schritte", type: "number", default: 20 }],
      returns: "boolean",
      tooltip:
        "Wahr, wenn die Schildkröte nach so vielen Schritten geradeaus noch im Zaun steht. Sie schaut nur in Blickrichtung.",
    },
    {
      name: "heading",
      block: "Blickrichtung",
      returns: "number",
      tooltip:
        "Blickrichtung in Grad: 0 = oben, 90 = rechts, im Uhrzeigersinn.",
    },
    {
      name: "penIsDown",
      block: "Stift unten?",
      returns: "boolean",
      tooltip:
        "Wahr, wenn der Stift unten ist und die Schildkröte beim Gehen zeichnet.",
    },
    {
      name: "turtleX",
      block: "x-Position",
      returns: "number",
      tooltip:
        "Waagerechte Position, gerundet auf 0,01. In der Mitte ist x = 0.",
    },
    {
      name: "turtleY",
      block: "y-Position",
      returns: "number",
      tooltip:
        "Senkrechte Position, gerundet auf 0,01. In der Mitte ist y = 0, oben ist positiv.",
    },
  ],
  create(setup) {
    if (
      setup.fence !== undefined &&
      (!Number.isFinite(setup.fence) || setup.fence <= 0 || setup.fence > HALF)
    )
      throw new UniverseError(
        `Der Zaun muss eine positive Zahl bis ${HALF} sein.`,
        "fence",
      );
    const start = setup.start ?? { x: 0, y: 0, heading: 0 };
    return {
      x: start.x,
      y: start.y,
      heading: norm(start.heading),
      pen: true,
      colour: setup.colour ?? "black",
      lines: [],
      last: { kind: "start", amount: 0 },
    };
  },
  run(state, name, args, setup) {
    if (name === "forward") {
      const steps = finite(args[0], "„gehe“");
      if (Math.abs(steps) > MAX_STEP)
        throw new UniverseError(
          `${Math.abs(steps)} Schritte am Stück sind zu viel. Die Zeichenfläche ist nur ${2 * HALF} breit.`,
          "too_far",
        );
      const { sin, cos } = trig(state.heading);
      const x = state.x + steps * sin,
        y = state.y + steps * cos;
      const fence = setup.fence;
      if (
        fence !== undefined &&
        (Math.abs(x) > fence + 1e-6 || Math.abs(y) > fence + 1e-6)
      )
        throw new UniverseError(
          `Die Schildkröte würde durch den Zaun laufen (bei x = ${round2(x)}, y = ${round2(y)}). Frage vorher mit „Platz für … Schritte?“, ob der Weg frei ist.`,
          "fence",
        );
      if (Math.abs(x) > HALF + 1e-6 || Math.abs(y) > HALF + 1e-6)
        throw new UniverseError(
          `Die Schildkröte würde die Zeichenfläche verlassen (bei x = ${round2(x)}, y = ${round2(y)}). Sie reicht von −${HALF} bis ${HALF}. Gehe weniger weit oder drehe dich vorher.`,
          "off_canvas",
        );
      if (state.pen && steps !== 0) {
        if (state.lines.length >= MAX_LINES)
          throw new UniverseError(
            `Du hast schon ${MAX_LINES} Linien gezeichnet. Das ist zu viel. Prüfe, wie oft dein Programm zeichnet (Zahl der Durchläufe oder Tiefe).`,
            "too_many_lines",
          );
        state.lines.push({
          x1: state.x,
          y1: state.y,
          x2: x,
          y2: y,
          colour: state.colour,
        });
      }
      state.x = x;
      state.y = y;
      state.last = { kind: "move", amount: steps };
      return `Die Schildkröte ist ${steps} Schritte gegangen.`;
    }
    if (name === "turnLeft" || name === "turnRight") {
      const degrees = finite(args[0], "„drehe“");
      if (Math.abs(degrees) > MAX_TURN)
        throw new UniverseError(
          `${Math.abs(degrees)} Grad sind zu viel. Eine ganze Drehung hat 360 Grad.`,
          "too_much_turn",
        );
      const signed = name === "turnLeft" ? -degrees : degrees;
      state.heading = norm(state.heading + signed);
      state.last = { kind: "turn", amount: signed };
      return `Die Schildkröte schaut jetzt in Richtung ${round2(state.heading)}°.`;
    }
    if (name === "penUp" || name === "penDown") {
      state.pen = name === "penDown";
      state.last = { kind: "pen", amount: 0 };
      return state.pen ? "Der Stift ist unten." : "Der Stift ist oben.";
    }
    if (name === "penColor") {
      const colour = args[0];
      if (typeof colour !== "string" || !(colour in TURTLE_COLOURS))
        throw new UniverseError(
          "Diese Stiftfarbe gibt es nicht. Wähle schwarz, blau, rot, grün oder gelb.",
          "colour",
        );
      state.colour = colour;
      state.last = { kind: "pen", amount: 0 };
      return `Der Stift malt jetzt ${colourName[colour]}.`;
    }
    throw new UniverseError("Diesen Schildkrötenbefehl gibt es nicht.");
  },
  ask(state, name, args, setup) {
    if (name === "roomFor") {
      const steps = finite(args[0], "„Platz für … Schritte?“");
      if (steps < 0)
        throw new UniverseError(
          "„Platz für … Schritte?“ braucht eine Zahl ab 0.",
          "type",
        );
      const limit = setup.fence ?? HALF;
      const { sin, cos } = trig(state.heading);
      const x = state.x + steps * sin;
      const y = state.y + steps * cos;
      return Math.abs(x) <= limit + 1e-6 && Math.abs(y) <= limit + 1e-6;
    }
    if (name === "heading") return round2(state.heading);
    if (name === "penIsDown") return state.pen;
    if (name === "turtleX") return round2(state.x);
    if (name === "turtleY") return round2(state.y);
    throw new UniverseError("Diesen Schildkrötensensor gibt es nicht.");
  },
  goal(state, setup) {
    const wanted = worldTarget(setup);
    const byColour = !!setup.colours;
    const result = compareFigures(state.lines, wanted, byColour);
    if (!state.lines.length)
      return [
        state.pen
          ? "Es ist noch nichts gezeichnet. Die Schildkröte muss sich mit „gehe“ bewegen."
          : "Es ist noch nichts gezeichnet. Der Stift ist oben. Senke ihn mit „Stift senken“.",
      ];
    const missing = result.wanted.length - result.matched,
      extra = result.drawn.length - result.matched;
    if (!missing && !extra) {
      if (setup.endHeading === undefined) return [];
      const off = norm(state.heading - (setup.start?.heading ?? 0) - setup.endHeading);
      return Math.min(off, 360 - off) <= TOL
        ? []
        : ["Die Linien stimmen, aber die Schildkröte schaut am Ende noch nicht in die verlangte Richtung."];
    }
    if (setup.mirrorOk && state.lines.length) {
      const flipped = compareFigures(
        mirrorFigure(state.lines, setup),
        wanted,
        byColour,
      );
      if (
        flipped.matched === flipped.wanted.length &&
        flipped.drawn.length === flipped.matched
      )
        return [];
    }
    const errors: string[] = [];
    if (byColour) {
      const shape = compareFigures(state.lines, wanted, false);
      if (
        shape.wanted.length === shape.matched &&
        shape.drawn.length === shape.matched
      )
        return [
          `Die Form stimmt, aber nicht alle Linien haben die richtige Farbe. ${wrongColour(state.lines, wanted) ?? "Prüfe, wann du die Stiftfarbe wechselst."}`,
        ];
    }
    const gaps = setup.target.some(
      (seg, i) =>
        i > 0 &&
        Math.hypot(seg.x1 - setup.target[i - 1].x2, seg.y1 - setup.target[i - 1].y2) > TOL,
    );
    if (gaps) {
      const covered = coverage(state.lines, wanted, byColour);
      if (covered.missed <= TOL && covered.outside > TOL)
        return ["Du hast auch dort gezeichnet, wo Lücken sein sollen."];
    }
    if (result.drawn.length === result.wanted.length && missing) {
      const flipped = compareFigures(
        mirrorFigure(state.lines, setup),
        wanted,
        byColour,
      );
      if (
        flipped.matched === flipped.wanted.length &&
        flipped.drawn.length === flipped.matched
      )
        return [
          "Die Figur ist gespiegelt: Links und rechts sind vertauscht. Prüfe die Richtung deiner Drehungen.",
        ];
      // Erst drehen, dann gehen: die Form stimmt, ist aber um den Startpunkt gedreht.
      const turnedBy = rotationOf(result.drawn, result.wanted, setup, byColour);
      if (turnedBy !== null)
        return [
          "Die Form stimmt, aber sie ist gedreht. Fange mit „gehe“ an, bevor du dich drehst: Die erste Linie liegt in Blickrichtung.",
        ];
      const known = turnAngles(setup.target);
      if ([...turnAngles(state.lines)].some((turn) => !known.has(turn)))
        return ["Die Drehwinkel passen nicht zur Zielfigur."];
      const mismatch = lengthMismatch(result.drawn, result.wanted);
      if (mismatch === "kurz")
        return ["Die Winkel stimmen, aber die Seiten sind zu kurz."];
      if (mismatch === "lang")
        return ["Die Winkel stimmen, aber die Seiten sind zu lang."];
      if (mismatch === "anders")
        return [
          "Die Winkel stimmen, aber die Seitenlängen passen nicht zur Zielfigur.",
        ];
    }
    errors.push(
      `${result.matched} von ${result.wanted.length} ${lines(result.wanted.length)} stimmen.`,
    );
    if (missing)
      errors.push(
        `${count(missing)} ${lines(missing)} ${missing === 1 ? "fehlt" : "fehlen"} noch oder ${missing === 1 ? "liegt" : "liegen"} woanders.`,
      );
    if (extra)
      errors.push(
        `${count(extra)} ${lines(extra)} ${extra === 1 ? "ist" : "sind"} zu viel.`,
      );
    return [errors.join(" ")];
  },
  vary(setup, random) {
    if (!setup.random) return setup;
    const { x, y, headings } = setup.random;
    const pick = (range: [number, number]) =>
      range[0] + Math.floor(random() * (range[1] - range[0] + 1));
    for (let attempt = 0; attempt < 40; attempt++) {
      const start = {
        x: pick(x),
        y: pick(y),
        heading: headings?.length
          ? headings[Math.floor(random() * headings.length)]
          : 0,
      };
      const next = { ...setup, start };
      const fits = worldTarget(next).every(
        (s) =>
          Math.max(
            Math.abs(s.x1),
            Math.abs(s.y1),
            Math.abs(s.x2),
            Math.abs(s.y2),
          ) <=
          HALF - 25,
      );
      if (fits) return next;
    }
    return setup;
  },
  stats: (state, setup) => {
    const wanted = worldTarget(setup);
    let best = coverage(state.lines, wanted, !!setup.colours);
    if (setup.mirrorOk) {
      const flipped = coverage(mirrorFigure(state.lines, setup), wanted, !!setup.colours);
      if (flipped.share > best.share) best = flipped;
    }
    const percent = `${best.missed <= TOL ? 100 : Math.min(99, Math.floor(best.share * 100))} %`;
    return [
      { label: "Zielfigur", value: best.outside > TOL ? `${percent}, daneben` : percent },
      { label: "Richtung", value: `${round2(state.heading)}°` },
      { label: "Stift", value: state.pen ? colourName[state.colour] : "oben" },
    ];
  },
};

/** Hilfe zum Erstellen von Zielfiguren: zeichnet mit derselben Weltlogik vor. */
export interface FigurePen {
  forward(steps: number): void;
  left(degrees: number): void;
  right(degrees: number): void;
  up(): void;
  down(): void;
  colour(name: string): void;
}
/** Zielfigur ohne Zeichenflächen-Grenze (für Zäune bis 180 und lange Linien). */
export function localFigure(build: (pen: FigurePen) => void): TurtleSeg[] {
  let x = 0,
    y = 0,
    heading = 0,
    penDown = true,
    colour = "black";
  const lines: TurtleSeg[] = [];
  const turn = (degrees: number) => {
    heading = norm(heading + degrees);
  };
  build({
    forward: (steps) => {
      const { sin, cos } = trig(heading);
      const nx = x + steps * sin,
        ny = y + steps * cos;
      if (penDown && steps !== 0) lines.push({ x1: x, y1: y, x2: nx, y2: ny, colour });
      x = nx;
      y = ny;
    },
    left: (degrees) => turn(-degrees),
    right: (degrees) => turn(degrees),
    up: () => {
      penDown = false;
    },
    down: () => {
      penDown = true;
    },
    colour: (name) => {
      colour = name;
    },
  });
  return lines.map((s) => ({
    ...s,
    x1: round2(s.x1),
    y1: round2(s.y1),
    x2: round2(s.x2),
    y2: round2(s.y2),
  }));
}

export function drawFigure(build: (pen: FigurePen) => void): TurtleSeg[] {
  const setup: TurtleSetup = { target: [] };
  const state = turtle.create(setup);
  const call = (name: string, ...args: Value[]) =>
    turtle.run(state, name, args, setup);
  build({
    forward: (n) => call("forward", n),
    left: (d) => call("turnLeft", d),
    right: (d) => call("turnRight", d),
    up: () => call("penUp"),
    down: () => call("penDown"),
    colour: (c) => call("penColor", c),
  });
  return state.lines.map((s) => ({
    ...s,
    x1: round2(s.x1),
    y1: round2(s.y1),
    x2: round2(s.x2),
    y2: round2(s.y2),
  }));
}
