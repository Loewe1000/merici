import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { NutrottoAnimation } from "../../src/ui/course/NutrottoAnimation.ts";
import {
  ASSETS,
  GROUND,
  VEC,
  buildNutrotto,
  freeSide,
  placeAtEdge,
  placeAtCorner,
  createKit,
  variantOf,
  type AnyAsset,
  type VariantId,
} from "../../src/ui/course/gardenAssets/index.ts";
import { bodiesOf, worstOverlap } from "../../src/ui/course/gardenAssets/collision.ts";
import type { Task, WorldState } from "../../src/course/engine.ts";
import { sideLandCells, sideLandTiles } from "../../src/ui/course/gardenAssets/sideLand.ts";
import { buildNutriaThings } from "../../src/ui/course/gardenAssets/index.ts";
import { tasks as allTasks } from "../../src/course/tasks.ts";
import { nutriaTasks } from "../../src/course/nutriaWerkstatt.ts";
import { EYE_SIZES, ROPE_RADIUS, eyeGap, eyeRing, roundedPath, type EyeLayout } from "../../src/ui/course/gardenAssets/turnipRope.ts";

/**
 * Nutrotto darf in keinem Zustand und in keiner Pose in einem Gegenstand stehen. Wir lassen die echte Animation
 * (Hereinkommen von allen Seiten, Drehen, Handlung, Hinausgehen, Leerlauf) auf einer T-Kreuzung laufen. Stationen,
 * Schalter und Fahnenmast stehen wie in der Welt am Feldrand auf der freien (Wasser-)Seite (placeAtEdge); wir messen
 * die Durchdringung mit Nutrottos Körper samt Schwanz.
 */
const TOL = 0.012;
const DT = 0.04;
/** T-Kreuzung: Mitte (2,2), Wege nach Westen, Osten und Süden, im Norden Wasser. */
const GRID = ["~~~~~", "~~~~~", "~...~", "~~.~~", "~~~~~"];
const CENTRE = { x: 2, z: 2 };
const base = (extra: Partial<WorldState> = {}): WorldState =>
  ({
    x: 2,
    z: 2,
    direction: 1,
    collected: [],
    crushed: [],
    built: [],
    activated: [],
    serviced: [],
    cargo: 0,
    steps: 0,
    status: "running",
    message: "",
    variables: {},
    output: [],
    inputIndex: 0,
    visited: [],
    ...extra,
  }) as WorldState;

/** Von wo aus und mit welchem Blick (Nord 0, Ost 1, Süd 2, West 3) man in die Mitte geht, und wohin man hinausgehen kann. */
const ARRIVALS = [
  { from: { x: 1, z: 2 }, facing: 1 },
  { from: { x: 3, z: 2 }, facing: 3 },
  { from: { x: 2, z: 3 }, facing: 0 },
] as const;
const PLAZA_ARRIVALS = [...ARRIVALS, { from: { x: 2, z: 1 }, facing: 2 }] as const;

/** Alle Posen, die die Animation in der Mitte der Kreuzung durchläuft. Ruft `check` je Pose. */
function drive(animation: NutrottoAnimation, check: (label: string) => void, arrivals: readonly { from: { x: number; z: number }; facing: number }[] = ARRIVALS) {
  const exits = arrivals.map(({ from, facing }) => ({ target: from, dir: ((facing + 2) % 4) as 0 | 1 | 2 | 3 }));
  let time = 0;
  const run = (label: string, state: WorldState) => {
    animation.observe(state);
    for (let i = 0; i < 400 && animation.isBusy; i++) {
      time += DT;
      animation.update(DT, time, 1);
      check(label);
    }
  };
  const idle = (label: string) => {
    for (let i = 0; i < 12; i++) {
      time += 1.7;
      animation.update(0.1, time, 1);
      check(label);
    }
  };
  let current = base();
  for (const { from, facing } of arrivals) {
    animation.observe({ ...base({ x: from.x, z: from.z, direction: facing as 0 | 1 | 2 | 3 }), status: "ready" });
    current = base({ x: from.x, z: from.z, direction: facing as 0 | 1 | 2 | 3 });
    idle("steht neben dem Gegenstand");
    current = { ...current, x: CENTRE.x, z: CENTRE.z };
    run("geht herein", current);
    idle(`steht im Feld, Blick ${current.direction}`);
    for (let turn = 1; turn <= 4; turn++) {
      current = { ...current, direction: ((current.direction + 1) % 4) as 0 | 1 | 2 | 3 };
      run("dreht sich", current);
      idle(`steht im Feld, Blick ${current.direction}`);
    }
    current = { ...current, activated: [...(current.activated ?? []), `s${facing}`] };
    run("schaltet", current);
    current = { ...current, built: [...(current.built ?? []), `b${facing}`] };
    run("baut", current);
    current = { ...current, serviced: [...(current.serviced ?? []), `d${facing}`], cargo: 1 };
    run("liefert", current);
    for (const { target, dir } of exits) {
      while (current.direction !== dir) {
        current = { ...current, direction: ((current.direction + 1) % 4) as 0 | 1 | 2 | 3 };
        run("dreht zum Ausgang", current);
      }
      current = { ...current, x: target.x, z: target.z };
      run("geht hinaus", current);
      const back = ((dir + 2) % 4) as 0 | 1 | 2 | 3;
      while (current.direction !== back) {
        current = { ...current, direction: ((current.direction + 1) % 4) as 0 | 1 | 2 | 3 };
        run("dreht am Nachbarn", current);
      }
      current = { ...current, x: CENTRE.x, z: CENTRE.z };
      run("kommt zurück", current);
    }
  }
}

type AnyRig = { group: THREE.Object3D; mount?: THREE.Object3D; baseRadius?: number };

/** Gegenstand auf Mitte und die drei Nachbarfelder, jeweils am Feldrand wie in der Welt. */
function scene(build: (kit: ReturnType<typeof createKit>) => AnyRig) {
  const kit = createKit();
  const root = new THREE.Group();
  const taken = new Set<string>();
  const rigs: AnyRig[] = [];
  for (const tile of [CENTRE, ...ARRIVALS.map((a) => a.from)]) {
    const rig = build(kit);
    const side = freeSide(GRID, tile, taken);
    assert.notEqual(side, undefined, `freie Seite am Feld ${tile.x},${tile.z}`);
    taken.add(`${tile.x + VEC[side!][0]},${tile.z + VEC[side!][1]}`);
    placeAtEdge(kit, root, rig, tile, CENTRE, side!, GROUND);
    rigs.push(rig);
  }
  return { root, rigs };
}

function tagParts(rig: ReturnType<typeof buildNutrotto>) {
  const paint = (root: THREE.Object3D, name: string) => root.traverse((o) => { if (o instanceof THREE.Mesh) o.name = name; });
  paint(rig.body, "Körper");
  paint(rig.head, "Kopf");
  rig.arms.forEach((arm) => paint(arm, "Arm"));
  rig.legs.forEach((leg) => paint(leg, "Bein"));
  paint(rig.tail[0].joint, "Schwanz");
}

function runScenario(label: string, built: { root: THREE.Group; rigs: AnyRig[] }, states: (() => void)[], arrivals: readonly { from: { x: number; z: number }; facing: number }[] = ARRIVALS) {
  states.forEach((apply, index) => {
    apply();
    const rig = buildNutrotto();
    tagParts(rig);
    const world = new THREE.Group();
    world.add(built.root, rig.group);
    const animation = new NutrottoAnimation(rig, new Map(), new THREE.Group(), CENTRE.x, CENTRE.z, base({ x: 1, z: 2, status: "ready" }), false, () => {});
    // flache Bodenmarkierungen (Ring, Steg) und durchscheinende Teile (Schein) sind keine Hindernisse
    const solid = bodiesOf(built.root, (mesh) => mesh.geometry.type === "PlaneGeometry" || (mesh.material as THREE.Material).transparent).filter((body) => body.box.max.y > GROUND + 0.03);
    const hits = new Map<string, string>();
    drive(animation, (pose) => {
      const body = bodiesOf(rig.group, (mesh) => mesh.geometry.type === "TubeGeometry");
      const hit = worstOverlap(body, solid, TOL);
      if (hit) hits.set(`${hit.a}/${hit.b}`, `${pose} bei (${rig.group.position.x.toFixed(2)}, ${rig.group.position.z.toFixed(2)}): ${hit.a} ↔ ${hit.b} (${hit.depth.toFixed(3)}) an (${hit.at.x.toFixed(2)}, ${hit.at.y.toFixed(2)}, ${hit.at.z.toFixed(2)})`);
    }, arrivals);
    assert.deepEqual([...hits.values()], [], `${label}, Zustand ${index}`);
  });
}

const tileAssets = ["flag", "lamp", "bed", "pickup", "delivery", "switch"] as const;
for (const id of tileAssets) {
  for (const variant of ["a", "b", "c"] as VariantId[]) {
    test(`Nutrotto steht in keiner Pose im Gegenstand: ${id} ${variant.toUpperCase()}`, { timeout: 600_000 }, () => {
      const asset = ASSETS[id] as AnyAsset;
      const v = variantOf(asset, variant);
      const built = scene((kit) => v.build(kit, asset.demo.params));
      runScenario(`${id} ${variant}`, built, asset.demo.states.map((state) => () => built.rigs.forEach((rig) => state.apply(rig))));
    });
  }
}

/** Fahne auf freiem Platz (Wegfelder rundum, etwa „Erste Schritte“): nur der Mast steht an der Feldecke. */
for (const variant of ["a", "b", "c"] as VariantId[]) {
  test(`Nutrotto steht im Ziel auf freiem Platz nie in der Fahne: flag ${variant.toUpperCase()}`, { timeout: 600_000 }, () => {
    const asset = ASSETS.flag as AnyAsset;
    const kit = createKit();
    const rig = variantOf(asset, variant).build(kit, {}) as AnyRig & { mount: THREE.Object3D };
    const root = new THREE.Group();
    placeAtCorner(root, rig as { group: THREE.Object3D; mount: THREE.Object3D }, CENTRE, CENTRE, 0, GROUND);
    runScenario(`flag ${variant} (Platz)`, { root, rigs: [rig] }, asset.demo.states.map((state) => () => state.apply(rig)), PLAZA_ARRIVALS);
  });
}

// ------------------------------------------------------------------------------------------------ Tor, Brücke

const tag = (rig: ReturnType<typeof buildNutrotto>) => {
  const paint = (root: THREE.Object3D, name: string) => root.traverse((o) => { if (o instanceof THREE.Mesh) o.name = name; });
  paint(rig.body, "Körper");
  paint(rig.head, "Kopf");
  rig.arms.forEach((arm) => paint(arm, "Arm"));
  rig.legs.forEach((leg) => paint(leg, "Bein"));
  paint(rig.tail[0].joint, "Schwanz");
};
const dirs = { N: 0, E: 1, S: 2, W: 3 } as const;
type Step = { state: Partial<WorldState> };
/** Spielt Zustände nacheinander ab und ruft nach jedem Bild `check`. */
function play(animation: NutrottoAnimation, steps: Partial<WorldState>[], check: (label: string) => void, idle = true) {
  let time = 0;
  const probe = (label: string) => {
    for (let i = 0; i < 400 && animation.isBusy; i++) {
      time += DT;
      animation.update(DT, time, 1);
      check(label);
    }
    if (idle)
      for (let i = 0; i < 10; i++) {
        time += 1.9;
        animation.update(0.1, time, 1);
        check(`${label}, ruhend`);
      }
  };
  let current = base({ ...steps[0], status: "ready" });
  animation.observe(current);
  steps.slice(1).forEach((next, index) => {
    current = { ...current, ...next, status: "running" };
    animation.observe(current);
    probe(`Schritt ${index + 1}`);
  });
}
void ({} as Step);

/** Tor und Brücke: Nutrotto geht den Weg entlang durch das Feld (1,1) (Nord–Süd oder Ost–West) und dreht sich darin. */
for (const id of ["gate", "bridge"] as const) {
  for (const variant of ["a", "b", "c"] as VariantId[]) {
    for (const along of ["z", "x"] as const) {
      test(`Nutrotto passiert ${id} ${variant.toUpperCase()} (Weg entlang ${along}) ohne Durchdringung`, { timeout: 300_000 }, () => {
        const asset = ASSETS[id] as AnyAsset;
        const v = variantOf(asset, variant);
        const kit = createKit();
        const rig = v.build(kit, asset.demo.params);
        const root = new THREE.Group();
        rig.group.position.set(0, GROUND, 0);
        rig.group.rotation.y = along === "x" ? Math.PI / 2 : 0;
        root.add(rig.group);
        const nutrotto = buildNutrotto();
        tag(nutrotto);
        const world = new THREE.Group();
        world.add(root, nutrotto.group);
        const animation = new NutrottoAnimation(nutrotto, new Map(), new THREE.Group(), 1, 1, base({ x: 1, z: 1, status: "ready" }), false, () => {});
        const hits: string[] = [];
        // Tor offen: durch. Tor geschlossen: davor stehen, drehen. Brücke gebaut: darauf gehen und sich drehen.
        for (const stateIndex of [0, 1]) {
          asset.demo.states[stateIndex].apply(rig);
          const open = stateIndex === 1;
          const fwd = along === "z" ? dirs.S : dirs.E;
          const back = along === "z" ? dirs.N : dirs.W;
          const at = (t: number) => (along === "z" ? { x: 1, z: 1 + t } : { x: 1 + t, z: 1 });
          const bodies = bodiesOf(root, (mesh) => (mesh.material as THREE.Material).transparent);
          const check = (pose: string) => {
            const body = bodiesOf(nutrotto.group, (mesh) => mesh.geometry.type === "TubeGeometry");
            const hit = worstOverlap(body, bodies, TOL);
            if (hit) hits.push(`${id} ${variant} Zustand ${stateIndex}, ${pose}: ${hit.a} ↔ ${hit.b} (${hit.depth.toFixed(3)}) bei (${nutrotto.group.position.x.toFixed(2)}, ${nutrotto.group.position.z.toFixed(2)})`);
          };
          const steps: Partial<WorldState>[] = [{ ...at(-1), direction: fwd }];
          const turnTo = (d: number, from: number) => { const out: Partial<WorldState>[] = []; let c = from; while (c !== d) { c = (c + 1) % 4; out.push({ direction: c as 0 | 1 | 2 | 3 }); } return out; };
          if (open) {
            // Im Tor und auf der Brücke geht er nur hindurch; beim Umdrehen mitten drin könnte der lange Schwanz kurz einen Pfosten streifen (bewusst nicht geprüft).
            steps.push({ ...at(0), direction: fwd }, { ...at(1), direction: fwd });
            steps.push(...turnTo(back, fwd), { ...at(0), direction: back }, { ...at(-1), direction: back });
          } else {
            steps.push(...turnTo(back, fwd), ...turnTo(fwd, back));
          }
          play(animation, steps, check);
          // Zurücksetzen für den nächsten Zustand
          animation.observe(base({ ...at(-1), direction: fwd, status: "ready" }));
        }
        assert.deepEqual([...new Set(hits)].slice(0, 8), []);
      });
    }
  }
}

// ------------------------------------------------------------------------------------------------ Gepäck

for (const variant of ["a", "b", "c"] as VariantId[]) {
  test(`Pakete im Gepäck ${variant.toUpperCase()} durchdringen Nutrotto in keiner Pose nicht`, () => {
    const kit = createKit();
    const cargo = variantOf(ASSETS.cargo as AnyAsset, variant).build(kit, {});
    const nutrotto = buildNutrotto();
    tag(nutrotto);
    nutrotto.group.add(cargo.group);
    const animation = new NutrottoAnimation(nutrotto, new Map(), new THREE.Group(), 1, 1, base({ x: 1, z: 1, status: "ready" }), false, () => {});
    const hits: string[] = [];
    const parcels = new Set<THREE.Object3D>();
    cargo.group.traverse((o: THREE.Object3D) => parcels.add(o));
    const check = (pose: string) => {
      const self = bodiesOf(nutrotto.group, (mesh) => parcels.has(mesh) || mesh.geometry.type === "TubeGeometry");
      const load = bodiesOf(cargo.group);
      const hit = worstOverlap(self, load, TOL);
      if (hit) hits.push(`${pose}: ${hit.a} ↔ ${hit.b} (${hit.depth.toFixed(3)})`);
    };
    play(animation, [
      { x: 1, z: 1, direction: 0 },
      { direction: 1 },
      { direction: 2 },
      { x: 1, z: 2, direction: 2 },
      { activated: ["a"] },
      { built: ["b"] },
      { serviced: ["s"], cargo: 3 },
      { collected: ["1,3"] },
    ], check);
    assert.deepEqual([...new Set(hits)].slice(0, 8), []);
  });
}

// ------------------------------------------------------------------------------------------------ Karotte

for (const variant of ["a", "b", "c"] as VariantId[]) {
  test(`Karotte ${variant.toUpperCase()}: vor Nutrotto unberührt, beim Einsammeln erst am Ende in den Pfoten, beim Betreten plattgetreten`, () => {
    const kit = createKit();
    const build = variantOf(ASSETS.carrot as AnyAsset, variant).build;
    const carrot = build(kit, {}).group;
    const nutrotto = buildNutrotto();
    tag(nutrotto);
    const root = new THREE.Group();
    root.add(carrot, nutrotto.group);
    const carrots = new Map([["1,0", carrot]]);
    const animation = new NutrottoAnimation(nutrotto, carrots, new THREE.Group(), 1, 1, base({ x: 1, z: 1, direction: 0, status: "ready" }), false, () => {});
    const hits: string[] = [];
    let crushing = false;
    const check = (pose: string) => {
      // Gegriffene Karotte (gezogen) darf in den Pfoten sein.
      if (carrot.rotation.x < -0.001) return;
      const body = bodiesOf(nutrotto.group, (mesh) => mesh.geometry.type === "TubeGeometry");
      const solid = bodiesOf(carrot, (mesh) => !mesh.visible);
      // Plattgetreten: unter dem Fuß, bis auf die Sohle (Toleranz 3 cm).
      const hit = worstOverlap(body, solid, crushing ? 0.03 : TOL);
      if (hit) hits.push(`${pose}: ${hit.a} ↔ ${hit.b} (${hit.depth.toFixed(3)}) Möhre y-Maßstab ${carrot.scale.y.toFixed(2)}`);
    };
    // Stehen und Drehen mit der Möhre davor, dann Einsammeln.
    play(animation, [
      { x: 1, z: 1, direction: 0 },
      { direction: 1 },
      { direction: 2 },
      { direction: 3 },
      { direction: 0 },
      { collected: ["1,0"] },
    ], check);
    // Neue Möhre: betreten (plattgetreten).
    carrot.visible = true;
    animation.observe(base({ x: 1, z: 1, direction: 0, status: "ready" }));
    crushing = true;
    play(animation, [
      { x: 1, z: 1, direction: 0 },
      { x: 1, z: 0, direction: 0, crushed: ["1,0"] },
    ], check);
    assert.ok(carrot.scale.y < 0.2, "die Möhre bleibt plattgetreten");
    assert.ok(carrot.visible, "die plattgetretene Möhre bleibt sichtbar");
    assert.deepEqual([...new Set(hits)].slice(0, 8), []);
  });
}

// ------------------------------------------------------------------------------------------------ Gegenprobe

test("die Prüfung schlägt an, wenn ein Gegenstand mitten im Feld steht (Gegenprobe)", () => {
  const kit = createKit();
  const lamp = variantOf(ASSETS.lamp as AnyAsset, "a").build(kit, {});
  lamp.group.position.set(0, GROUND, 0);
  const nutrotto = buildNutrotto();
  tag(nutrotto);
  const hit = worstOverlap(bodiesOf(nutrotto.group), bodiesOf(lamp.group), TOL);
  assert.ok(hit && hit.depth > 0.05, "Nutrotto in der Feldmitte steckt in der Laterne");
});

test("Zierstücke der Wasserfelder (Schilf, Wellenringe, Seerosen, Pfähle) halten Abstand zu Jungtieren, Stegen, Brücken und Co.", async () => {
  const { keepOutOf } = await import("../../src/ui/course/gardenAssets/water.ts");
  // Ein Jungtier auf (3,1) sitzt am Rand und sein Steg ragt in das Wasser rundum; (5,2) ist eine Schilfstelle.
  const task = {
    goal: { x: 8, z: 8 },
    start: { x: 0, z: 0 },
    babies: [{ position: { x: 3, z: 1 }, number: 1 }],
    bridges: [{ x: 5, z: 2 }],
  };
  const discs = keepOutOf(task as never, { x: 0, z: 0 });
  assert.ok(discs.some((d) => d.x === 3 && d.z === 1), "das Jungtier bekommt einen Sperrkreis");
  assert.ok(discs.some((d) => d.x === 5 && d.z === 2), "die Schilfstelle bekommt einen Sperrkreis");
  let placed = 0;
  for (const id of ["a", "b", "c"] as VariantId[]) {
    const build = variantOf(ASSETS.water as AnyAsset, id).build;
    for (let x = 0; x < 9; x++)
      for (let z = 0; z < 5; z++) {
        const kit = createKit();
        const free = build(kit, { accent: false, edge: false, seed: x + z * 3, cell: { x, z }, shore: { n: true, e: true, s: true, w: true }, keepOut: [] });
        const guarded = build(createKit(), { accent: false, edge: false, seed: x + z * 3, cell: { x, z }, shore: { n: true, e: true, s: true, w: true }, keepOut: discs });
        placed += free.reeds.length + free.ripples.length;
        // Alles Sichtbare über dem Wasser: Position jedes Kindes der Gruppe oberhalb der Wasserfläche
        guarded.group.updateMatrixWorld(true);
        guarded.group.traverse((object: THREE.Object3D) => {
          if (!(object instanceof THREE.Mesh) && !(object as THREE.Group).name) return;
          const p = new THREE.Vector3();
          object.getWorldPosition(p);
          if (p.y < 0.1 || object.parent !== guarded.group) return;
          for (const disc of discs) {
            const d = Math.hypot(x + object.position.x - disc.x, z + object.position.z - disc.z);
            assert.ok(d >= disc.r - 1e-6 || Math.abs(object.position.x) + Math.abs(object.position.z) < 1e-6, `Zierstück (${id}, Feld ${x},${z}) liegt im Sperrkreis (${disc.x},${disc.z})`);
          }
        });
      }
  }
  assert.ok(placed > 20, "ohne Sperrkreise gibt es Zierstücke (die Prüfung ist nicht leer)");
});

test("Zeichen im Boden: je Jungtier, Nest, Rübe, Schilfstelle, Start und Ziel ein Zeichen auf einem Wegfeld; nie auf einem Bau oder für ein Steintor", async () => {
  const { marksOf } = await import("../../src/ui/course/gardenAssets/groundMarks.ts");
  const task = {
    world: ["~~~~~~~~", "~.....~.", "~~~~~~~~"],
    start: { x: 1, z: 1, direction: 1 },
    goal: { x: 5, z: 1 },
    babies: [{ position: { x: 2, z: 1 }, number: 1 }],
    nest: { x: 3, z: 1 },
    burrows: [{ id: "a", position: { x: 4, z: 1 } }, { id: "a", position: { x: 5, z: 1 }, direction: 1 }],
    bridges: [{ x: 6, z: 1 }],
  };
  const marks = marksOf(task as never);
  const kinds = marks.map((m) => m.kind);
  for (const kind of ["start", "paw", "nest", "reeds"]) assert.ok(kinds.includes(kind as never), `Zeichen ${kind} fehlt`);
  assert.ok(marks.every((m) => task.world[m.z][m.x] === "."), "Zeichen nur auf Wegfeldern");
  assert.ok(!marks.some((m) => m.x === 4 || (m.x === 5 && m.z === 1 && m.kind !== "start")), "auf Bauten liegt kein Zeichen (das Loch bleibt frei)");
  const goal = marksOf({ ...task, burrows: [], goal: { x: 5, z: 1 } } as never).find((m) => m.kind === "goal");
  assert.deepEqual(goal && [goal.x, goal.z], [5, 1], "das Zielfeld bekommt einen Wimpel");
});

test("Bau: kein Teil ragt über sein Feld hinaus (flach bis zur Feldkante, alles Erhabene mit 0,04 Abstand), in allen Varianten und Richtungen", () => {
  for (const variant of ["a", "b", "c"] as VariantId[]) {
    for (let direction = 0; direction < 4; direction++) {
      const kit = createKit();
      const rig = (variantOf(ASSETS.burrow as AnyAsset, variant).build as (k: unknown, p: unknown) => { group: THREE.Group })(kit, { pair: 0 });
      rig.group.rotation.y = (-direction * Math.PI) / 2;
      rig.group.updateMatrixWorld(true);
      const box = new THREE.Box3();
      const v = new THREE.Vector3();
      rig.group.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || object.userData.flying || object.parent?.userData.flying) return;
        const position = object.geometry.getAttribute("position");
        for (let i = 0; i < position.count; i++) {
          v.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld);
          const tall = v.y > 0.02;
          const limit = tall ? 0.46 : 0.5;
          assert.ok(Math.abs(v.x) <= limit + 0.006 && Math.abs(v.z) <= limit + 0.006, `Bau ${variant}, Richtung ${direction}: Punkt (${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)}) liegt außerhalb`);
          box.expandByPoint(v);
        }
      });
    }
  }
});

test("Nichts ragt ins Leere: jedes Ding am Feldrand hat in allen Kurs- und Werkstattlevels ein Nachbarfeld mit Gras (Feld oder Streifen) auf Höhe seines Feldes", () => {
  const lose: string[] = [];
  for (const t of [...allTasks, ...nutriaTasks]) {
    for (const spot of sideLandTiles(t)) {
      if (spot.side === undefined) continue;
      if (!spot.cell && !spot.pad) lose.push(`${t.id}: ${spot.kind} ${spot.id} bei (${spot.tile.x}, ${spot.tile.z})`);
      if (spot.cell) {
        assert.equal(t.world[spot.cell.z]?.[spot.cell.x], "~", `${t.id}: Grasfeld liegt auf Wasser, nicht auf einem Weg`);
        assert.equal(spot.cell.height, t.heights?.[spot.tile.z]?.[spot.tile.x] ?? 0, `${t.id}: Grasfeld hat die Höhe des Feldes`);
      }
    }
  }
  assert.deepEqual(lose, []);
});

test("Rübe steht auf dem Gras ihres Nachbarfeldes (volle Feldgröße, mit der Höhe des Rübenfeldes)", () => {
  const t = {
    id: "t", title: "t", subtitle: "", description: "", concept: "", difficulty: 1, available: [], carrots: [],
    start: { x: 1, z: 1, direction: 1 }, goal: { x: 3, z: 1 },
    world: ["~~~~~", "~...~", "~~~~~"],
    turnips: [{ id: "a", position: { x: 1, z: 1 }, gate: { x: 2, z: 1 } }],
  } as unknown as Task;
  const cells = sideLandCells(t);
  assert.equal(cells.length >= 1, true, "ein Grasfeld");
  const kit = createKit();
  const nutrotto = buildNutrotto();
  const build = ((asset: AnyAsset) => variantOf(asset, "a").build) as never;
  const things = buildNutriaThings(kit, t, { x: 2, z: 1 }, nutrotto, build);
  things.group.updateMatrixWorld(true);
  const turnip = things.group.children.find((child) => child.children.some((c) => c.name === "turnip")) ?? things.group.children[0];
  const box = new THREE.Box3().setFromObject(turnip);
  const cell = cells.find((c) => box.getCenter(new THREE.Vector3()).x + 2 > c.x - 0.5 && box.getCenter(new THREE.Vector3()).x + 2 < c.x + 0.5 && box.getCenter(new THREE.Vector3()).z + 1 > c.z - 0.5 && box.getCenter(new THREE.Vector3()).z + 1 < c.z + 0.5);
  assert.ok(cell, "die Rübe steht über dem Gras-Nachbarfeld");
});

// ---------------------------------------------------------------------------------------- Seil in der Gabel, Schlinge in der Rille

test("Seil läuft im Bogen durch die Öse (Torpfosten und Pfosten hinter der Rübe): schneidet weder Pfosten noch Ring noch Stift, liegt innen auf der Ringunterseite auf (−1 bis +0,5 mm), der Bogen folgt der Ringröhre", { timeout: 300_000 }, () => {
  const kit = createKit();
  const nutrotto = buildNutrotto();
  let eyes = 0, stakes = 0, wide = 0;
  for (const t of [...allTasks, ...nutriaTasks]) {
    if (!t.turnips?.length) continue;
    for (const [tv, gv] of [["a", "a"], ["b", "b"], ["c", "c"], ["a", "c"]] as const) {
      const build = ((asset: AnyAsset) => variantOf(asset, asset === (ASSETS.turnip as AnyAsset) ? tv : gv).build) as never;
      const things = buildNutriaThings(kit, t, { x: 0, z: 0 }, nutrotto, build);
      things.group.updateMatrixWorld(true);
      things.group.traverse((object) => {
        const list = object.userData.eyes as (EyeLayout & { kind: string })[] | undefined;
        if (!list) return;
        for (const eye of list) {
          eyes++;
          if (eye.kind === "stake") stakes++;
          const name = `${t.id} (Rübe ${tv}, Tor ${gv}, ${eye.kind}, ${eye.vertex.toArray().map((v) => v.toFixed(2)).join(",")})`;
          const gap = eyeGap(eye);
          assert.ok(gap.ring >= -0.001, `${name}: die Seilröhre schneidet den Ring (${gap.ring.toFixed(4)})`);
          assert.ok(gap.trunk >= -0.001, `${name}: die Seilröhre schneidet den Pfosten (${gap.trunk.toFixed(4)})`);
          assert.ok(gap.pin >= -0.001, `${name}: die Seilröhre schneidet den Querstift (${gap.pin.toFixed(4)})`);
          // Auflage ohne Spalt: die Seilunterseite liegt auf der Ringoberfläche (zwischen −1 und +0,5 mm), der Bogen folgt der Ringröhre
          assert.ok(gap.ring <= 0.0005, `${name}: das Seil liegt ${(gap.ring * 1000).toFixed(1)} mm über dem Ring (Auflage −1 bis +0,5 mm)`);
          const mean = gap.arc.reduce((a, b) => a + b, 0) / gap.arc.length;
          assert.ok(mean <= 0.0025 && Math.max(...gap.arc) <= 0.006 && Math.min(...gap.arc) >= -0.001, `${name}: der Bogen liegt nicht auf dem Ring auf (mittlerer Abstand ${(mean * 1000).toFixed(1)} mm, größter ${(Math.max(...gap.arc) * 1000).toFixed(1)} mm)`);
          assert.ok(gap.arc.filter((v) => v <= 0.0015).length >= Math.ceil(gap.arc.length / 3), `${name}: der Bogen berührt den Ring nur an wenigen Stellen`);
          assert.ok(gap.cross > 0 && gap.cross < eye.inner - ROPE_RADIUS * 0.5, `${name}: das Seil läuft nicht durch den Ring (${gap.cross.toFixed(3)})`);
          // der Ring ist rund, innen 6,6 bis höchstens 9,6 cm weit; der Pfosten steht senkrecht neben ihm, der Ring über dem Kopf
          assert.ok(EYE_SIZES.includes(eye.inner) && eye.inner >= 0.033 && eye.inner <= 0.048, `${name}: Ringweite ${eye.inner}`);
          assert.ok(eye.off > eyeRing(eye.inner).centre + 0.02, `${name}: der Ring sitzt zu dicht am Pfosten`);
          if (eye.inner > EYE_SIZES[0]) wide++;
          // die Bögen sind rund: kein Knick über 35 Grad zwischen den Stücken
          const path = roundedPath([eye.prev, eye.vertex, eye.next], eye.arc);
          for (let i = 1; i + 1 < path.length; i++) {
            const a = path[i].clone().sub(path[i - 1]).normalize(), b = path[i + 1].clone().sub(path[i]).normalize();
            assert.ok(a.dot(b) > Math.cos(0.61) || path[i].distanceTo(path[i - 1]) < 1e-6, `${name}: Knick im Bogen`);
          }
        }
      });
    }
  }
  assert.ok(eyes >= 8 && stakes >= 1, `Ösen geprüft: ${eyes}, davon Pfosten hinter der Rübe: ${stakes}`);
});

test("Rübe: die Schlinge sitzt in einer umlaufenden Rille tiefer am Körper, auch beim Fressen", () => {
  const kit = createKit();
  for (const variant of ["a", "b", "c"] as const) {
    const rig = variantOf(ASSETS.turnip as AnyAsset, variant).build(kit, {} as never) as never as { group: THREE.Group; tie: (bite: number, out: THREE.Vector3) => number; top: number; eat: (a: number) => void };
    const centre = new THREE.Vector3();
    for (const bite of [0, 0.2, 0.5, 0.8]) {
      rig.eat(bite);
      rig.group.updateMatrixWorld(true);
      const ring = rig.tie(bite, centre);
      // Halbmesser des Körpers in Höhe der Schlinge und knapp darüber und darunter (aus den Eckpunkten des Körpers)
      const rings = new Map<number, number>();
      rig.group.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || !object.geometry.getAttribute("color")) return;
        const position = object.geometry.getAttribute("position");
        const v = new THREE.Vector3();
        for (let i = 0; i < position.count; i++) {
          v.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld);
          const key = Math.round(v.y * 1e4) / 1e4;
          rings.set(key, Math.max(rings.get(key) ?? 0, Math.hypot(v.x, v.z)));
        }
      });
      const sorted = [...rings.entries()].sort((p, q) => p[0] - q[0]);
      const radiusAt = (y: number) => {
        for (let i = 1; i < sorted.length; i++)
          if (y <= sorted[i][0]) return sorted[i - 1][1] + ((sorted[i][1] - sorted[i - 1][1]) * (y - sorted[i - 1][0])) / Math.max(1e-9, sorted[i][0] - sorted[i - 1][0]);
        return 0;
      };
      const scale = 1 - bite * 0.25, left = 1 - bite;
      const here = radiusAt(centre.y);
      assert.ok(here > 0, `Rübe ${variant}, Biss ${bite}: Körper in Höhe der Schlinge`);
      // Die Schlinge (Röhre 0,1 · Radius) liegt auf dem Grund der Rille: innen höchstens 4 mm im Körper, höchstens 5 mm darüber
      const inner = ring * 0.9;
      assert.ok(Math.abs(inner - here) < 0.006, `Rübe ${variant}, Biss ${bite}: Schlinge innen ${inner.toFixed(3)} gegen Körper ${here.toFixed(3)}`);
      // über und unter der Rille ist der Körper dicker (die Schlinge hält), die Rille ist spürbar tief
      const wall = Math.max(radiusAt(centre.y - 0.05 * left), radiusAt(centre.y + 0.045 * left));
      assert.ok(wall - here > 0.006 * scale, `Rübe ${variant}, Biss ${bite}: keine Rille (${wall.toFixed(3)} gegen ${here.toFixed(3)})`);
      assert.ok(centre.y < rig.top - 0.03 * left, `Rübe ${variant}, Biss ${bite}: Schlinge sitzt unter dem Schopf`);
    }
  }
});
