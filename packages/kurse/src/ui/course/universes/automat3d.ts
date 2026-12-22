import * as THREE from "three";
import type { AutomatonDef, AutomatonKind, AutomatonRun } from "../../../course/universes/automatTypes";
import { material, mesh, type Stage } from "./stage3d";
import { nameLines } from "./automatonModel";
import { WORKSHOP_VIEW as ART_VIEW, createArt, type Art } from "./automatArt";

/**
 * 3D workshop of the Automatenwerkstatt.
 *
 * Mapping automaton -> scene (x to the right, y up, z towards the viewer):
 *  - the machine stands in the middle at z = -0.6 (front face towards +z);
 *  - the input tape lies in front of it along x (z = TAPE_Z). Cells are read at the
 *    gate x = 0 and slide to the left (consumed cells turn grey), the unread
 *    ones wait on the right;
 *  - the state board hangs on the back wall, one lamp per state in rows of six;
 *    the current state glows orange, accepting states have a ring;
 *  - Mealy outputs land in a tray on the right (x = 0.7 .. 6, z = TRAY_Z), the
 *    Keller stack stacks up in a transparent tube at x = STACK_X;
 *  - the verdict sign stands on the left (x = -3.75).
 *
 * Look: rounded boxes, few deliberate details per machine, lamps with a halo, a soft
 * contact shadow and sharp labels (see automatArt.ts for the text technique).
 */

type Step = AutomatonRun["steps"][number];

export type MachineKind = "drehkreuz" | "codeschloss" | "ampel" | "getraenke" | "klammer" | "generic";

export const MACHINE_KINDS: MachineKind[] = ["drehkreuz", "codeschloss", "ampel", "getraenke", "klammer", "generic"];

export function machineKind(raw: unknown): MachineKind {
  const text = typeof raw === "string" ? raw.toLowerCase() : "";
  if (/dreh|tourniquet|turnstile/.test(text)) return "drehkreuz";
  if (/codeschloss|schloss|lock|safe|tresor/.test(text)) return "codeschloss";
  if (/ampel|traffic/.test(text)) return "ampel";
  if (/getr|drink|automat$|vending/.test(text)) return "getraenke";
  if (/klammer|bracket|paren/.test(text)) return "klammer";
  return "generic";
}

export type VerdictState = "ok" | "wrong" | "stuck" | "plain";
export interface Verdict {
  state: VerdictState;
  /** What the machine produced, as text. */
  got: string;
  /** What the task expected, as text ("" if the task gives no expectation). */
  expected: string;
}

export const wordText = (word: string) => (word === "" ? "ε" : word);

/** Compares one run with the expectation of the task. */
export function verdictOf(run: AutomatonRun, kind: AutomatonKind): Verdict {
  const base = rawVerdict(run, kind);
  if (run.extra) return { ...base, state: "plain" };
  // The world decides (a stuck DEA counts as rejection); otherwise compare here.
  if (run.ok === true) return { ...base, state: "ok" };
  if (run.ok === false) return { ...base, state: run.stuck ? "stuck" : "wrong" };
  return base;
}

function rawVerdict(run: AutomatonRun, kind: AutomatonKind): Verdict {
  if (kind === "mealy") {
    const got = run.output ?? "";
    const expected = run.expectedOutput;
    if (run.stuck) return { state: "stuck", got: got || "–", expected: expected === undefined ? "" : wordText(expected) };
    return {
      state: expected === undefined ? "plain" : got === expected ? "ok" : "wrong",
      got: wordText(got),
      expected: expected === undefined ? "" : wordText(expected),
    };
  }
  const expected =
    run.expectedAccepted === undefined ? "" : run.expectedAccepted ? "akzeptiert" : "abgelehnt";
  if (run.stuck || run.accepted === undefined) return { state: "stuck", got: "steckt fest", expected };
  const got = run.accepted ? "akzeptiert" : "abgelehnt";
  return {
    state: run.expectedAccepted === undefined ? "plain" : run.accepted === run.expectedAccepted ? "ok" : "wrong",
    got,
    expected,
  };
}

// ---- small helpers -----------------------------------------------------------------

const ORANGE = "#c06a2b";
const BLUE = "#27509b";
const LIGHT = "#96b3df";
const NAVY = "#2c3a55";
const CREAM = "#f0e6d6";
const GREEN = "#3aa35c";
const RED = "#d0433a";
const AMBER = "#e8b923";

/** Orthographic view of the workshop: from the front, from above. */
export const WORKSHOP_VIEW = ART_VIEW.clone();
/** Whole workshop: tape, machine, board, verdict sign, tray and stack tube. */
export const WORKSHOP_BOX = new THREE.Box3(new THREE.Vector3(-4.9, 0, -2.9), new THREE.Vector3(4.9, 4.85, 2.8));
/** Small screens: machine, gate, board and sign; the tape slides through anyway. */
export const WORKSHOP_BOX_COMPACT = new THREE.Box3(new THREE.Vector3(-4.9, 0, -2.9), new THREE.Vector3(4.9, 4.85, 2.8));

const WALL_Z = -2.6; // front face of the back wall
const TAPE_Z = 2.0; // the tape runs along x at this depth
const TRAY_Z = 0.85;
const MACHINE_SCALE: Record<MachineKind, number> = { drehkreuz: 1.12, codeschloss: 1, ampel: 0.92, getraenke: 1, klammer: 1.12, generic: 1.12 };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function hashHue(text: string) {
  let h = 0;
  for (const char of text) h = (h * 31 + char.charCodeAt(0)) % 360;
  return h;
}

const solid = (color: THREE.ColorRepresentation, options: THREE.MeshStandardMaterialParameters = {}) =>
  material(color, { roughness: 0.55, ...options });

// ---- machines ----------------------------------------------------------------------

export interface MachineInfo {
  accepting: boolean;
  stateName: string;
  stateIndex: number;
}

interface Machine {
  group: THREE.Group;
  reset(): void;
  /** The machine has taken a step (static pose after the step). */
  enter(step: Step, info: MachineInfo): void;
  /** Transient motion during the step, t from 0 to 1. */
  tick(t: number, step: Step): void;
  /** Static pose of the start state before any word (only where the pose shows the state name). */
  idle?(stateName: string): void;
}

function buildMachine(kind: MachineKind, art: Art): Machine {
  const group = new THREE.Group();
  const rb = (w: number, h: number, d: number, r?: number) => art.rbox(w, h, d, r);
  const metal = solid("#c3cad6", { metalness: 0.25, roughness: 0.38 });
  const dark = solid(NAVY);
  const ink = solid("#121a2b", { roughness: 0.4 });
  const setLamp = art.setLamp.bind(art);
  const addBase = (width: number, depth: number, round = false) => {
    const shadow = art.blob(width + 1, depth + 1, 0.32);
    shadow.position.y = 0.012;
    const plinth = round
      ? mesh(new THREE.CylinderGeometry(width / 2 - 0.08, width / 2, 0.18, 32), solid("#d9cab6"), [0, 0.09, 0])
      : mesh(rb(width, 0.18, depth, 0.08), solid("#d9cab6"), [0, 0.09, 0]);
    group.add(shadow, plinth);
  };
  /** A lamp with a bezel ring, standing on a front face. */
  const bezelLamp = (x: number, y: number, z: number, radius: number) => {
    const lens = art.lamp(radius);
    lens.position.set(x, y, z);
    const ring = mesh(new THREE.TorusGeometry(radius * 1.32, radius * 0.24, 10, 28), metal, [x, y, z]);
    group.add(ring, lens);
    return lens;
  };

  if (kind === "drehkreuz") {
    addBase(3.0, 2.0);
    const orange = solid(ORANGE, { roughness: 0.5 });
    const plaque = art.label("Münze", 0.82, 0.28, { background: CREAM, colour: "#8a4a1a", radius: 0.32, weight: 800 });
    plaque.position.set(0, 1.4, 0.645);
    const slotFrame = mesh(rb(0.46, 0.24, 0.06, 0.04), metal, [0, 0.64, 0.645]);
    const slot = mesh(rb(0.26, 0.05, 0.07, 0.02), ink, [0, 0.64, 0.665]);
    const lamp = bezelLamp(0, 1.0, 0.645, 0.15);
    group.add(
      mesh(rb(1.3, 1.75, 1.15, 0.14), orange, [0, 1.055, 0]),
      mesh(rb(1.44, 0.12, 1.29, 0.05), solid("#9d531c"), [0, 1.99, 0]),
      mesh(rb(0.94, 1.2, 0.07, 0.05), dark, [0, 1.0, 0.6]),
      mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.4, 20), metal, [0, 2.25, 0]),
      mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 24), metal, [0, 2.5, 0]),
      plaque,
      slotFrame,
      slot,
    );
    const arms = new THREE.Group();
    arms.position.y = 2.22;
    const armGeometry = new THREE.CylinderGeometry(0.065, 0.065, 1.3, 12);
    const tipGeometry = new THREE.SphereGeometry(0.11, 14, 10);
    const collarGeometry = new THREE.CylinderGeometry(0.12, 0.12, 0.18, 14);
    const tipBlue = solid(BLUE);
    for (let i = 0; i < 3; i++) {
      const holder = new THREE.Group();
      holder.rotation.y = (i * 2 * Math.PI) / 3;
      const arm = mesh(armGeometry, metal, [0.85, 0, 0]);
      arm.rotation.z = Math.PI / 2;
      const collar = mesh(collarGeometry, metal, [0.3, 0, 0]);
      collar.rotation.z = Math.PI / 2;
      holder.add(arm, collar, mesh(tipGeometry, i === 0 ? tipBlue : metal, [1.5, 0, 0]));
      arms.add(holder);
    }
    group.add(arms);
    let from = 0;
    let to = 0;
    return {
      group,
      reset() {
        from = to = 0;
        arms.rotation.y = 0;
        setLamp(lamp, RED, true);
      },
      enter(step, info) {
        from = to;
        if (step.symbol && (info.accepting || step.output)) to += (2 * Math.PI) / 3;
        setLamp(lamp, info.accepting || step.output ? GREEN : RED, true);
      },
      tick(t) {
        arms.rotation.y = lerp(from, to, t);
      },
    };
  }

  if (kind === "codeschloss") {
    addBase(2.8, 1.6);
    const body = mesh(rb(2.0, 2.5, 0.9, 0.15), solid("#3a62a8", { roughness: 0.5 }), [0, 1.43, 0]);
    const plate = mesh(rb(1.7, 1.68, 0.05, 0.07), solid("#1f2c49"), [0, 1.2, 0.465]);
    const bezel = mesh(rb(1.3, 0.46, 0.05, 0.07), solid("#16203a"), [-0.2, 2.3, 0.465]);
    const display = art.display(1.14, 0.34, {
      text: "CODE",
      colour: "#6f7d99",
      background: "#0b1120",
      radius: 0.25,
      weight: 800,
      font: 0.62,
      tracking: 0.1,
    });
    display.mesh.position.set(-0.2, 2.3, 0.495);
    const lamp = bezelLamp(0.68, 2.3, 0.5, 0.17);
    const shackle = new THREE.Group();
    const legGeometry = new THREE.CylinderGeometry(0.075, 0.075, 0.62, 12);
    shackle.add(
      mesh(legGeometry, metal, [-0.42, 2.69, 0]),
      mesh(legGeometry, metal, [0.42, 2.69, 0]),
      mesh(new THREE.TorusGeometry(0.42, 0.075, 12, 28, Math.PI), metal, [0, 3.0, 0]),
    );
    group.add(body, plate, bezel, display.mesh, shackle);
    const keyMaterial = solid("#f4f6fb", { roughness: 0.35 });
    const pressedMaterial = solid("#ffd7a8", { roughness: 0.35 });
    const keyGeometry = rb(0.46, 0.32, 0.14, 0.07);
    const keys: { key: THREE.Mesh; char: string }[] = [];
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].forEach((char, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const key = mesh(keyGeometry, keyMaterial, [(col - 1) * 0.55, 1.82 - row * 0.38, 0.535]);
      const face = art.label(char, 0.3, 0.26, { colour: BLUE, weight: 800, font: 0.8, margin: 0 });
      face.position.z = 0.073;
      key.add(face);
      keys.push({ key, char });
      group.add(key);
    });
    let pressed: THREE.Mesh | null = null;
    let typed = "";
    let open = 0;
    let openFrom = 0;
    const show = (accepting: boolean) => {
      if (accepting) display.set("OFFEN", "#6ee7a0");
      else if (typed) display.set(typed.slice(-6), "#f2c14e");
      else display.set("CODE", "#6f7d99");
    };
    return {
      group,
      reset() {
        open = openFrom = 0;
        pressed = null;
        typed = "";
        shackle.position.y = 0;
        setLamp(lamp, RED, true);
        keys.forEach(({ key }) => ((key.position.z = 0.535), (key.material = keyMaterial)));
        show(false);
      },
      enter(step, info) {
        pressed = keys.find((item) => item.char === step.symbol)?.key ?? null;
        if (step.symbol) typed += step.symbol;
        openFrom = open;
        open = info.accepting ? 1 : 0;
        setLamp(lamp, info.accepting ? GREEN : RED, true);
        show(info.accepting);
      },
      tick(t) {
        keys.forEach(({ key }) => {
          key.position.z = 0.535;
          key.material = keyMaterial;
        });
        if (pressed) {
          pressed.position.z = 0.535 - 0.085 * Math.sin(Math.PI * t);
          pressed.material = pressedMaterial;
        }
        shackle.position.y = lerp(openFrom, open, t) * 0.38;
      },
    };
  }

  if (kind === "ampel") {
    addBase(1.4, 1.4, true);
    const housingMaterial = solid("#262f43");
    const visorMaterial = solid("#1a2133", { side: THREE.DoubleSide });
    const visorGeometry = new THREE.CylinderGeometry(0.35, 0.35, 0.4, 22, 1, true, Math.PI / 2, Math.PI);
    group.add(
      mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.25, 16), metal, [0, 0.8, 0]),
      mesh(rb(1.2, 2.66, 0.06, 0.14), solid("#f2ede2"), [0, 2.5, -0.35]),
      mesh(rb(0.98, 2.44, 0.7, 0.17), housingMaterial, [0, 2.5, 0]),
      mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 16), metal, [0, 3.78, 0]),
    );
    const lamps = [
      { color: RED, y: 3.2 },
      { color: AMBER, y: 2.5 },
      { color: GREEN, y: 1.8 },
    ].map(({ color, y }) => {
      const lens = art.lamp(0.27);
      lens.position.set(0, y, 0.34);
      const visor = mesh(visorGeometry, visorMaterial, [0, y, 0.54]);
      visor.rotation.x = Math.PI / 2;
      visor.castShadow = false;
      group.add(lens, visor);
      return { lamp: lens, color };
    });
    const show = (index: number) => lamps.forEach(({ lamp, color }, i) => setLamp(lamp, color, i === index));
    const enter = (step: Step, info: MachineInfo) => {
      const text = `${step.output ?? ""} ${info.stateName}`.toLowerCase();
      if (/gelb|yellow/.test(text)) show(1);
      else if (/gr[uü]n|green|frei/.test(text) || (info.accepting && !/rot|red/.test(text))) show(2);
      else if (/rot|red/.test(text)) show(0);
      else show(info.stateIndex % 3);
    };
    return {
      group,
      reset: () => show(0),
      enter,
      idle: (stateName) => enter({ state: "", symbol: "" }, { accepting: false, stateName, stateIndex: 0 }),
      tick() {},
    };
  }

  if (kind === "getraenke") {
    addBase(3.0, 2.0);
    const header = art.label("GETRÄNKE", 2.0, 0.36, {
      background: "#f6efe2",
      colour: "#a3352c",
      weight: 800,
      radius: 0.3,
      tracking: 0.1,
    });
    header.position.set(0, 3.02, 0.665);
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 1.62),
      new THREE.MeshStandardMaterial({ color: "#d6e8f7", transparent: true, opacity: 0.17, roughness: 0.05, depthWrite: false }),
    );
    glass.position.set(-0.37, 1.95, 0.75);
    glass.renderOrder = 3;
    const streakMaterial = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.28, depthWrite: false });
    for (const [x, w] of [
      [-0.18, 0.12],
      [0.0, 0.05],
    ] as const) {
      const streak = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.1), streakMaterial);
      streak.rotation.z = 0.42;
      streak.position.set(-0.37 + x - 0.25, 1.98, 0.755);
      streak.renderOrder = 3;
      group.add(streak);
    }
    group.add(
      mesh(rb(2.5, 3.1, 1.3, 0.14), solid("#c4473d", { roughness: 0.45 }), [0, 1.73, 0]),
      header,
      mesh(rb(1.58, 1.78, 0.06, 0.07), solid("#232d45"), [-0.37, 1.95, 0.665]),
      mesh(rb(1.42, 1.62, 0.03, 0.04), solid("#eef2f8", { roughness: 0.9 }), [-0.37, 1.95, 0.7]),
      mesh(rb(0.64, 1.8, 0.05, 0.06), solid("#2a3753"), [0.88, 1.9, 0.665]),
      mesh(rb(1.58, 0.62, 0.08, 0.07), solid("#232d45"), [-0.37, 0.62, 0.665]),
      mesh(rb(1.3, 0.38, 0.04, 0.05), ink, [-0.37, 0.6, 0.7]),
      mesh(rb(0.4, 0.2, 0.05, 0.04), metal, [0.88, 2.12, 0.695]),
      mesh(rb(0.22, 0.04, 0.06, 0.02), ink, [0.88, 2.12, 0.715]),
      glass,
    );
    // shelves with cans
    const shelfGeometry = rb(1.4, 0.05, 0.34, 0.02);
    const canGeometry = new THREE.CylinderGeometry(0.15, 0.15, 0.46, 16);
    const lidGeometry = new THREE.CylinderGeometry(0.125, 0.125, 0.05, 16);
    const lidMaterial = solid("#d9dfe9", { metalness: 0.3, roughness: 0.35 });
    const canColors = ["#e8892b", "#3a8fd1", "#4fae5c", "#d8486a"];
    const canMaterials = canColors.map((color) => solid(color, { roughness: 0.4, metalness: 0.1 }));
    for (let r = 0; r < 2; r++) {
      const shelfY = 1.275 + r * 0.75;
      group.add(mesh(shelfGeometry, solid("#b9c3d4"), [-0.37, shelfY, 0.88]));
      for (let c = 0; c < 4; c++) {
        const x = -0.895 + c * 0.35;
        const can = mesh(canGeometry, canMaterials[(c + r * 2) % 4], [x, shelfY + 0.025 + 0.23, 0.88]);
        can.add(mesh(lidGeometry, lidMaterial, [0, 0.255, 0]));
        group.add(can);
      }
    }
    // keypad buttons
    const buttonGeometry = new THREE.CylinderGeometry(0.07, 0.07, 0.05, 14);
    const buttonMaterial = solid("#e9eef7", { roughness: 0.35 });
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 2; c++) {
        const button = mesh(buttonGeometry, buttonMaterial, [0.88 + (c - 0.5) * 0.28, 1.78 - r * 0.26, 0.7]);
        button.rotation.x = Math.PI / 2;
        group.add(button);
      }
    const lamp = bezelLamp(0.88, 2.56, 0.7, 0.11);
    const coin = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 20), solid("#e5b73b", { metalness: 0.4, roughness: 0.3 }), [0.88, 2.75, 0.76]);
    coin.rotation.x = Math.PI / 2;
    coin.visible = false;
    group.add(coin);
    return {
      group,
      reset() {
        coin.visible = false;
        setLamp(lamp, RED, true);
      },
      enter(step, info) {
        setLamp(lamp, info.accepting || step.output ? GREEN : RED, true);
      },
      tick(t, step) {
        coin.visible = !!step.symbol && t < 0.95;
        coin.position.y = lerp(2.78, 2.12, t);
        coin.rotation.z = t * Math.PI * 3;
      },
    };
  }

  if (kind === "klammer") {
    addBase(3.0, 2.0);
    const screen = art.label("( )", 1.6, 0.62, { background: "#14203a", colour: "#cfe3ff", radius: 0.22, weight: 800, font: 0.72, tracking: 0.06 });
    screen.position.set(0, 1.85, 0.713);
    const knobGeometry = new THREE.CylinderGeometry(0.12, 0.12, 0.12, 18);
    const knobs = [-0.9, 0.9].map((x) => {
      const knob = mesh(knobGeometry, metal, [x, 0.82, 0.68]);
      knob.rotation.x = Math.PI / 2;
      return knob;
    });
    const recess = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 28), solid("#161e33"), [0, 0.82, 0.675]);
    recess.rotation.x = Math.PI / 2;
    const eye = bezelLamp(0, 0.82, 0.7, 0.28);
    group.add(
      mesh(rb(2.4, 2.1, 1.3, 0.17), solid("#6f86b3", { roughness: 0.5 }), [0, 1.23, 0]),
      mesh(rb(1.78, 0.8, 0.05, 0.07), solid("#d6deec"), [0, 1.85, 0.675]),
      screen,
      mesh(rb(1.0, 0.04, 0.18, 0.015), ink, [0, 2.285, 0.2]),
      recess,
      ...knobs,
    );
    return {
      group,
      reset: () => setLamp(eye, LIGHT, false),
      enter(step, info) {
        setLamp(eye, info.accepting ? GREEN : step.symbol ? AMBER : LIGHT, true);
      },
      tick(t) {
        const s = 1 + 0.22 * Math.sin(Math.PI * t);
        eye.scale.set(s, s, 0.7 * s);
      },
    };
  }

  // generic machine: housing, panel with a lamp and a gear that turns with every step
  addBase(3.0, 2.0);
  const gear = new THREE.Group();
  gear.position.y = 2.42;
  const gearMaterial = solid(ORANGE, { roughness: 0.45 });
  gear.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 28), gearMaterial, [0, 0, 0]), mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 16), ink, [0, 0, 0]));
  const toothGeometry = rb(0.2, 0.2, 0.2, 0.04);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const tooth = mesh(toothGeometry, gearMaterial, [Math.cos(angle) * 0.5, 0, Math.sin(angle) * 0.5]);
    tooth.rotation.y = -angle;
    gear.add(tooth);
  }
  const lamp = bezelLamp(0, 1.52, 0.7, 0.2);
  const ventGeometry = rb(1.0, 0.06, 0.05, 0.02);
  group.add(
    mesh(rb(2.4, 2.0, 1.3, 0.17), solid(CREAM, { roughness: 0.5 }), [0, 1.18, 0]),
    mesh(rb(1.5, 0.92, 0.05, 0.07), dark, [0, 1.52, 0.675]),
    mesh(ventGeometry, ink, [0, 0.78, 0.665]),
    mesh(ventGeometry, ink, [0, 0.63, 0.665]),
    mesh(ventGeometry, ink, [0, 0.48, 0.665]),
    mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 16), metal, [0, 2.28, 0]),
    gear,
  );
  let angle = 0;
  let next = 0;
  return {
    group,
    reset() {
      angle = next = 0;
      gear.rotation.y = 0;
      setLamp(lamp, LIGHT, false);
    },
    enter(_step, info) {
      angle = next;
      next += Math.PI / 4;
      setLamp(lamp, info.accepting ? GREEN : AMBER, true);
    },
    tick(t) {
      gear.rotation.y = lerp(angle, next, t);
    },
  };
}

// ---- the workshop -----------------------------------------------------------------

export interface Workshop {
  /** Rebuild the state lamps for this automaton (undefined hides the board). */
  setBoard(def: AutomatonDef | undefined): void;
  /** Put a new word on the tape and reset machine, stack and outputs. */
  loadWord(run: AutomatonRun, def: AutomatonDef | undefined): void;
  /** Frame function that animates the transition into step `index` of the loaded run. */
  stepFrame(index: number): (t: number) => void;
  /** Show or hide the verdict sign; t pops it in. */
  verdict(state: VerdictState | null): (t: number) => void;
  /** Clear everything (no word, start state lit). */
  reset(def: AutomatonDef | undefined, startName?: string): void;
  /** Idle tape: the word waits on the belt; `progress` cells have passed the gate. */
  showTape(word: string, progress: number): void;
  /**
   * Program mode: the head stands on cell `head` (the symbol nextSymbol() reads next),
   * `verdict` is the answer of accept()/reject(), `emitted` the outputs given with emit().
   * Returns the frame function for the transition from the previously shown head.
   */
  program(tape: string, head: number, verdict: "accept" | "reject" | undefined, emitted: string[]): (t: number) => void;
  dispose(): void;
}

const CELL = 1;
const MAX_TILES = 10;
/** The tape shows a window of 7 cells around the gate; "…" marks cells beyond it. */
const WINDOW = 3.6;
const STACK_X = 3.85;

export function buildWorkshop(stage: Stage, machineName: MachineKind, automatonKind: AutomatonKind, startStack = "#"): Workshop {
  const scene = stage.scene;
  const art = createArt(stage.renderer);
  art.onRedraw = () => stage.render();
  const rb = (w: number, h: number, d: number, r?: number) => art.rbox(w, h, d, r);
  const root = new THREE.Group();
  scene.add(root);

  // Softer, cleaner shadows than the stage default: a finer map and a small bias.
  scene.traverse((object) => {
    const sun = object as THREE.DirectionalLight;
    if (!sun.isDirectionalLight || !sun.castShadow) return;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  });

  // A soft fill from the camera side keeps upright faces and labels bright.
  const fill = new THREE.DirectionalLight("#ffffff", 0.7);
  fill.position.set(-2, 4, 9);
  root.add(fill);

  // floor (tiles), back wall with a skirting and a panelled lower part
  const floorMaterial = solid("#ffffff", { map: art.floorTexture(), roughness: 0.9 });
  const floor = mesh(rb(60, 0.3, 5.9, 0.06), floorMaterial, [0, -0.15, -0.1]);
  floor.castShadow = false;
  const wall = mesh(rb(60, 5.2, 0.3, 0.05), solid("#dbe6f6"), [0, 2.5, WALL_Z - 0.15]);
  wall.castShadow = false;
  const panel = mesh(rb(60, 1.0, 0.08, 0.03), solid("#c8d8f0"), [0, 0.7, WALL_Z + 0.03]);
  panel.castShadow = false;
  const beam = mesh(rb(60, 0.2, 0.14, 0.04), solid(ORANGE), [0, 0.1, WALL_Z + 0.07]);
  root.add(floor, wall, panel, beam);

  // machine
  const machine = buildMachine(machineName, art);
  // Machines are drawn for a 3 x 2 plinth; the traffic light is tall and a little smaller.
  machine.group.scale.setScalar(MACHINE_SCALE[machineName]);
  machine.group.position.set(0, 0, -0.75);
  root.add(machine.group);

  // tape belt with the reading gate
  const railMaterial = solid("#7d8aa6");
  const beltShadow = art.blob(10.4, 2.1, 0.25);
  beltShadow.position.set(0, 0.012, TAPE_Z);
  const belt = mesh(rb(9.6, 0.22, 1.3, 0.06), solid("#4d5a74"), [0, 0.11, TAPE_Z]);
  const rails = [-0.62, 0.62].map((z) => mesh(rb(9.6, 0.09, 0.07, 0.03), railMaterial, [0, 0.22, TAPE_Z + z]));
  const ends = [-4.9, 4.9].map((x) => mesh(rb(0.3, 0.26, 1.36, 0.08), railMaterial, [x, 0.13, TAPE_Z]));
  // Reading window: a glowing frame floats over the cell that is being read.
  const gate = new THREE.Group();
  gate.position.set(0, 0.5, TAPE_Z);
  const gateMaterial = solid(ORANGE, { roughness: 0.4, emissive: new THREE.Color(ORANGE), emissiveIntensity: 0.55 });
  for (const z of [-0.51, 0.51]) {
    gate.add(mesh(rb(1.18, 0.07, 0.07, 0.025), gateMaterial, [0, 0, z]));
    for (const x of [-0.55, 0.55]) gate.add(mesh(rb(0.07, 0.3, 0.07, 0.025), gateMaterial, [x, -0.14, z]));
  }
  for (const x of [-0.55, 0.55]) gate.add(mesh(rb(0.07, 0.07, 1.01, 0.025), gateMaterial, [x, 0, 0]));
  const cable = mesh(rb(0.12, 0.06, 0.95, 0.03), solid(NAVY), [0, 0.04, 0.88]);
  cable.castShadow = false;
  root.add(beltShadow, belt, ...rails, ...ends, gate, cable);

  // dynamic parts
  let tape: THREE.Group | null = null;
  let cells: { group: THREE.Group; box: THREE.Mesh }[] = [];
  const cellGeometry = rb(CELL * 0.92, 0.16, 0.9, 0.05);
  const cellMaterials = {
    wait: art.share(solid("#ffffff", { roughness: 0.5 })),
    read: art.share(solid("#fbd7b2", { roughness: 0.5, emissive: new THREE.Color("#f0a35e"), emissiveIntensity: 0.25 })),
    done: art.share(solid("#c9ced8", { roughness: 0.6 })),
  };
  let board: { group: THREE.Group; lamps: Map<string, THREE.Mesh>; ids: string[] } | null = null;
  let tray: THREE.Group | null = null;
  let stackGroup: THREE.Group | null = null;
  let sign: THREE.Object3D | null = null;
  let current: AutomatonRun | null = null;
  let stateIds: string[] = [];
  let names = new Map<string, string>();
  let accepting = new Map<string, boolean>();
  let tiles = 0;
  let consumed: number[] = [];
  let boardDef: AutomatonDef | undefined;
  let tapeWord = "";
  let lastHead = 0;

  const trash = (object: THREE.Object3D | null) => art.discard(object);

  // stack tube (Keller only)
  const diskMaterials = new Map<string, THREE.MeshStandardMaterial>();
  const diskMaterial = (char: string) => {
    let surface = diskMaterials.get(char);
    if (!surface) {
      surface = art.share(solid(`hsl(${hashHue(char)}, 55%, 56%)`, { roughness: 0.45 }));
      diskMaterials.set(char, surface);
    }
    return surface;
  };
  if (automatonKind === "keller") {
    const tube = new THREE.Group();
    tube.position.set(STACK_X, 0, 0.6);
    const glass = mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 3.6, 28, 1, true),
      new THREE.MeshStandardMaterial({ color: "#cfe3f5", transparent: true, opacity: 0.25, side: THREE.DoubleSide, roughness: 0.15, depthWrite: false }),
      [0, 1.96, 0],
    );
    glass.castShadow = false;
    glass.renderOrder = 3;
    const ringGeometry = new THREE.TorusGeometry(0.76, 0.05, 10, 36);
    const top = mesh(ringGeometry, solid("#c3cad6", { metalness: 0.25, roughness: 0.38 }), [0, 3.76, 0]);
    top.rotation.x = Math.PI / 2;
    top.castShadow = false;
    const bottom = mesh(new THREE.CylinderGeometry(0.86, 0.9, 0.16, 32), solid(BLUE), [0, 0.08, 0]);
    const caption = art.label("KELLER", 1.4, 0.36, { background: CREAM, colour: "#8a4a1a", radius: 0.32, weight: 800, tracking: 0.08 });
    caption.position.set(0, 4.12, 0);
    tube.add(art.blob(2.6, 2.6, 0.3), glass, top, bottom, caption);
    tube.children[0].position.y = 0.012;
    root.add(tube);
  }
  // output tray
  const trayBase = new THREE.Group();
  trayBase.add(
    mesh(rb(4.8, 0.12, 1.0, 0.04), solid("#59657d"), [2.9, 0.06, TRAY_Z]),
    mesh(rb(4.8, 0.22, 0.07, 0.03), railMaterial, [2.9, 0.11, TRAY_Z - 0.5]),
    mesh(rb(4.8, 0.22, 0.07, 0.03), railMaterial, [2.9, 0.11, TRAY_Z + 0.5]),
  );
  if (automatonKind === "mealy") root.add(trayBase);

  const setBoardLamp = (id: string | undefined, mode: "on" | "stuck") => {
    if (!board) return;
    board.lamps.forEach((lamp) => art.setLamp(lamp, ORANGE, false));
    if (!id) return;
    const lamp = board.lamps.get(id);
    if (lamp) art.setLamp(lamp, mode === "stuck" ? RED : ORANGE, true);
  };

  const setBoard = (def: AutomatonDef | undefined) => {
    boardDef = def;
    trash(board?.group ?? null);
    board = null;
    names = new Map(def?.states.map((s) => [s.id, s.name]));
    accepting = new Map(def?.states.map((s) => [s.id, def.kind !== "mealy" && !!s.accepting]));
    stateIds = def?.states.map((s) => s.id) ?? [];
    if (!def || !def.states.length) return;
    const group = new THREE.Group();
    const columns = Math.min(6, def.states.length);
    const rows = Math.ceil(def.states.length / columns);
    const width = columns * 1.5 + 0.5;
    const height = 0.72 + rows * 1.45;
    const top = 4.7;
    const z = WALL_Z + 0.1;
    group.add(
      mesh(rb(width + 0.16, height + 0.16, 0.12, 0.12), solid("#8795b3", { metalness: 0.15 }), [0, top - height / 2, z - 0.05]),
      mesh(rb(width, height, 0.14, 0.1), solid(NAVY), [0, top - height / 2, z]),
    );
    const title = art.label("ZUSTÄNDE", 1.9, 0.3, { colour: LIGHT, weight: 800, tracking: 0.14, font: 0.62 });
    title.position.set(0, top - 0.3, z + 0.075);
    group.add(title);
    const lamps = new Map<string, THREE.Mesh>();
    const ringGeometry = new THREE.TorusGeometry(0.42, 0.045, 8, 28);
    const ringMaterial = art.share(solid("#e7edf8"));
    const arrowGeometry = new THREE.ConeGeometry(0.14, 0.3, 3);
    def.states.forEach((state, i) => {
      const col = i % columns;
      const row = Math.floor(i / columns);
      const x = (col - (columns - 1) / 2) * 1.5;
      const y = top - 0.62 - 0.4 - row * 1.45;
      const lamp = art.lamp(0.28);
      lamp.position.set(x, y, z + 0.1);
      art.setLamp(lamp, ORANGE, false);
      group.add(lamp);
      lamps.set(state.id, lamp);
      if (def.kind !== "mealy" && state.accepting) group.add(mesh(ringGeometry, ringMaterial, [x, y, z + 0.08]));
      if (def.start === state.id) {
        const arrow = mesh(arrowGeometry, ringMaterial, [x - 0.62, y, z + 0.08]);
        arrow.rotation.z = -Math.PI / 2;
        group.add(arrow);
      }
      const lines = nameLines(state.name);
      lines.forEach((line, row) => {
        const two = lines.length > 1;
        const tag = art.label(line, 1.46, two ? 0.32 : 0.5, { background: "#3b4c70", colour: "#ffffff", radius: 0.3, weight: 700, font: two ? 0.86 : 0.72, margin: 0.1 });
        tag.position.set(x, y - (two ? 0.58 + row * 0.32 : 0.7), z + 0.075);
        group.add(tag);
      });
    });
    root.add(group);
    board = { group, lamps, ids: stateIds };
  };

  const buildTape = (word: string) => {
    trash(tape);
    cells = [];
    tape = new THREE.Group();
    tape.position.z = TAPE_Z;
    [...word].forEach((char, i) => {
      const group = new THREE.Group();
      const box = mesh(cellGeometry, cellMaterials.wait, [0, 0.3, 0]);
      const glyph = art.label(char, 0.68, 0.68, { colour: BLUE, weight: 800, font: 0.74, margin: 0, orient: "floor" });
      glyph.rotation.x = -Math.PI / 2;
      glyph.position.set(0, 0.385, 0);
      group.add(box, glyph);
      group.userData.index = i;
      tape!.add(group);
      cells.push({ group, box });
    });
    root.add(tape);
  };

  const more = [-1, 1].map((side) => {
    const dots = art.label("…", 0.7, 0.5, { colour: "#e7edf8", weight: 800, font: 0.9, margin: 0, orient: "floor" });
    dots.rotation.x = -Math.PI / 2;
    dots.position.set(side * (WINDOW + 0.55), 0.24, TAPE_Z);
    dots.visible = false;
    root.add(dots);
    return dots;
  });
  const placeTape = (progress: number) => {
    let before = false;
    let after = false;
    cells.forEach(({ group, box }, i) => {
      const x = (i - progress + 1) * CELL;
      group.position.x = x;
      group.visible = Math.abs(x) < WINDOW;
      if (x <= -WINDOW) before = true;
      if (x >= WINDOW) after = true;
      const phase = Math.abs(x) < 0.5 ? "read" : x < 0 ? "done" : "wait";
      if (box.material !== cellMaterials[phase]) box.material = cellMaterials[phase];
    });
    more[0].visible = before;
    more[1].visible = after;
  };

  const rebuildStack = (stack: string | undefined, animateTop: boolean, t = 1) => {
    if (automatonKind !== "keller") return;
    trash(stackGroup);
    stackGroup = new THREE.Group();
    stackGroup.position.set(STACK_X, 0.16, 0.6);
    const text = stack ?? "";
    const count = text.length;
    const height = Math.min(0.3, 3.2 / Math.max(1, count));
    // The leftmost symbol is on top, so the string is drawn from the bottom up in reverse.
    [...text].reverse().forEach((char, i) => {
      const disk = mesh(new THREE.CylinderGeometry(0.6, 0.62, height * 0.9, 28), diskMaterial(char), [0, height * (i + 0.5), 0]);
      const face = art.label(char, 0.7, 0.7, { colour: "#ffffff", weight: 800, font: 0.74, margin: 0, orient: "floor" });
      face.rotation.x = -Math.PI / 2;
      face.position.set(0, height * 0.46 + 0.004, 0);
      disk.add(face);
      if (animateTop && i === count - 1) disk.position.y += (1 - t) * 1.6;
      stackGroup!.add(disk);
    });
    root.add(stackGroup);
  };

  const canGeometry = new THREE.CylinderGeometry(0.19, 0.19, 0.5, 16);
  const canLidGeometry = new THREE.CylinderGeometry(0.15, 0.15, 0.04, 16);
  const canLid = art.share(solid("#d9dfe9", { metalness: 0.3, roughness: 0.35 }));
  const tileGeometry = rb(0.36, 0.14, 0.36, 0.05);
  const tileMaterial = art.share(solid("#fbd7b2", { roughness: 0.5 }));
  const canMaterials = new Map<number, THREE.MeshStandardMaterial>();
  const addTile = (output: string) => {
    if (automatonKind !== "mealy" || tiles >= MAX_TILES) return null;
    tray ??= (() => {
      const group = new THREE.Group();
      root.add(group);
      return group;
    })();
    const x = 0.7 + tiles * 0.4;
    tiles++;
    const item = new THREE.Group();
    item.position.set(x, 0.12, TRAY_Z);
    if (machineName === "getraenke") {
      const hue = hashHue(output);
      let paint = canMaterials.get(hue);
      if (!paint) {
        paint = art.share(solid(`hsl(${hue}, 62%, 52%)`, { roughness: 0.4, metalness: 0.1 }));
        canMaterials.set(hue, paint);
      }
      const can = mesh(canGeometry, paint, [0, 0.25, 0]);
      can.add(mesh(canLidGeometry, canLid, [0, 0.27, 0]));
      item.add(can);
    } else {
      const tile = mesh(tileGeometry, tileMaterial, [0, 0.07, 0]);
      const face = art.label(output, 0.32, 0.32, { colour: ORANGE, weight: 800, font: 0.74, margin: 0, orient: "floor" });
      face.rotation.x = -Math.PI / 2;
      face.position.y = 0.145;
      item.add(tile, face);
    }
    tray.add(item);
    return item;
  };

  const info = (step: Step): MachineInfo => ({
    accepting: accepting.get(step.state) ?? false,
    stateName: names.get(step.state) ?? step.state,
    stateIndex: Math.max(0, stateIds.indexOf(step.state)),
  });

  const clearSign = () => {
    trash(sign);
    sign = null;
  };

  const resetDynamic = () => {
    trash(tray);
    tray = null;
    tiles = 0;
    trash(stackGroup);
    stackGroup = null;
    clearSign();
    machine.reset();
  };

  const computeConsumed = (run: AutomatonRun) => {
    // steps with a symbol advance the tape, ε steps and the initial configuration do not
    consumed = [];
    let count = 0;
    run.steps.forEach((step) => {
      if (step.symbol && step.symbol !== "⇒") count++;
      consumed.push(count);
    });
  };

  machine.reset();
  placeTape(0);

  const workshop: Workshop = {
    setBoard,
    loadWord(run, def) {
      if (def !== boardDef && JSON.stringify(def?.states) !== JSON.stringify(boardDef?.states)) setBoard(def);
      current = run;
      computeConsumed(run);
      resetDynamic();
      buildTape(run.word);
      placeTape(0);
      const first = run.steps[0];
      setBoardLamp(first?.state ?? def?.start, "on");
      if (first) {
        machine.enter({ ...first, symbol: "" }, info(first));
        machine.tick(1, { ...first, symbol: "" });
      }
      rebuildStack(first?.stack, false);
    },
    stepFrame(index) {
      const run = current;
      const step = run?.steps[index];
      if (!run || !step) return () => {};
      const before = consumed[Math.max(0, index - 1)] ?? 0;
      const after = consumed[index] ?? before;
      let entered = false;
      let item: THREE.Object3D | null = null;
      return (t) => {
        placeTape(lerp(before, after, t));
        if (t >= 0.5 && !entered) {
          entered = true;
          setBoardLamp(step.state, "on");
          machine.enter(step, info(step));
          if (step.output) item = addTile(step.output);
          if (step.stack !== undefined) rebuildStack(step.stack, true, 0);
        }
        if (entered) {
          const local = Math.min(1, (t - 0.5) * 2);
          if (item) item.scale.setScalar(Math.max(0.01, local));
          if (item && t >= 1) item.scale.setScalar(1);
          if (step.stack !== undefined && stackGroup && stackGroup.children.length) {
            const top = stackGroup.children[stackGroup.children.length - 1];
            const stackLength = step.stack.length;
            const height = Math.min(0.3, 3.2 / Math.max(1, stackLength));
            top.position.y = height * (stackLength - 0.5) + (1 - local) * 1.6 * (stackLength > (run.steps[index - 1]?.stack?.length ?? 0) ? 1 : 0);
          }
        }
        machine.tick(t, step);
      };
    },
    showTape(word, progress) {
      buildTape(word);
      tapeWord = word;
      lastHead = Math.max(0, progress - 1);
      placeTape(progress);
    },
    program(tapeText, head, answer, emitted) {
      if (tapeText !== tapeWord) {
        buildTape(tapeText);
        tapeWord = tapeText;
        lastHead = 0;
      }
      const from = lastHead;
      lastHead = head;
      if (emitted.length < tiles) {
        trash(tray);
        tray = null;
        tiles = 0;
      }
      const items: (THREE.Object3D | null)[] = [];
      for (let i = tiles; i < emitted.length; i++) items.push(addTile(emitted[i]));
      clearSign();
      const signFrame = answer ? workshop.verdict(answer === "accept" ? "ok" : "wrong") : () => {};
      return (t) => {
        placeTape(lerp(from, head, t) + 1);
        items.forEach((item) => item?.scale.setScalar(Math.max(0.01, t)));
        signFrame(t);
        machine.tick(t, { state: "", symbol: tapeText[head - 1] ?? "" });
      };
    },
    verdict(state) {
      clearSign();
      if (!state) return () => {};
      if (state === "stuck") setBoardLamp(current?.steps[current.steps.length - 1]?.state, "stuck");
      const spec = {
        ok: { color: "#2f9b55", dark: "#1f7a3f" },
        wrong: { color: "#d0433a", dark: "#a82e27" },
        stuck: { color: ORANGE, dark: "#9a5120" },
        plain: { color: BLUE, dark: "#1d3b75" },
      }[state];
      const group = new THREE.Group();
      const frame = mesh(rb(1.7, 1.7, 0.16, 0.16), solid(spec.dark), [0, 0, 0]);
      const face = mesh(rb(1.46, 1.46, 0.08, 0.12), solid(spec.color, { roughness: 0.45 }), [0, 0, 0.06]);
      const icon = art.icon(state, 1.2, "#ffffff");
      icon.position.z = 0.112;
      const post = mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 12), solid("#59657d"), [0, -1.5, -0.02]);
      const foot = mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.1, 24), solid("#59657d"), [0, -2.15, -0.02]);
      group.add(frame, face, icon, post, foot);
      group.position.set(-3.75, 2.2, 0.5);
      root.add(group);
      sign = group;
      return (t) => {
        group.scale.setScalar(Math.max(0.01, t));
      };
    },
    reset(def, startName) {
      current = null;
      consumed = [];
      tapeWord = "";
      lastHead = 0;
      if (def !== boardDef) setBoard(def);
      resetDynamic();
      trash(tape);
      tape = null;
      cells = [];
      setBoardLamp(def?.start, "on");
      const start = def?.states.find((s) => s.id === def.start)?.name ?? startName;
      if (start) machine.idle?.(start);
      rebuildStack(startStack, false);
    },
    dispose() {
      art.discard(root);
      art.dispose();
    },
  };
  return workshop;
}
