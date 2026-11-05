import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { NutrottoAnimation, RUN_UP_SPEED } from "../../src/ui/course/NutrottoAnimation.ts";
import { ICE_TURN_DURATION } from "../../src/ui/course/nutrottoSlide.ts";
import { CHEER_AGAIN, CHEER_DURATION, CHEER_PERIOD, CHEER_SMALL, cheerPose } from "../../src/ui/course/nutrottoCheer.ts";
import {
  ASSETS,
  GROUND,
  buildNutrotto,
  buildNutriaThings,
  buildReedBridges,
  createKit,
  variantOf,
  type AnyAsset,
  type VariantId,
} from "../../src/ui/course/gardenAssets/index.ts";
import { bodiesOf, worstOverlap } from "../../src/ui/course/gardenAssets/collision.ts";
import { FLAG_W } from "../../src/ui/course/gardenAssets/baby.ts";
import { nestSlot } from "../../src/ui/course/gardenAssets/nest.ts";
import { GATE_LEAN, gateAngle } from "../../src/ui/course/gardenAssets/stonegate.ts";
import { DEFAULT_FACE, FACE_IDS, type FaceId } from "../../src/ui/course/gardenAssets/nutrottoFace.ts";
import { keepSnoutClear, scarfClearance } from "../../src/ui/course/gardenAssets/nutrottoScarf.ts";
import type { Task, WorldState } from "../../src/course/engine.ts";

/**
 * Nutria-Mechaniken, Darstellung: Nutrotto durchdringt in keiner Pose und keiner Animation ein Ding der Welt (Jungtiere am
 * Feldrand und auf seinem Rücken, Nest, Bau, Rübe, Ranke, Steintor, Schilfstelle, Karotte auf dem eigenen Feld).
 * Ausgenommen sind nur die Augenblicke, in denen die Berührung der Zweck ist: das Jungtier im Sprung, die Rübe beim Biss und
 * das Ziehen der Schilfgarben (Eigenschaften `flying` und `contact`, Bauphase).
 */

/**
 * Halstuch gegen Zähne und Schnauze: Von jeder Animation in dieser Datei wird jedes zweite Bild gemessen, wie weit Zähne, Nase
 * und Mund vom Tuch (Band, Knoten, Spitze) entfernt sind (Dreiecksnetz des Tuchs, mit Innen-Außen-Prüfung, im Raum des Körpers).
 * Der letzte Test dieser Datei wertet die kleinsten Abstände je Gesicht und Bewegungsart aus (Abstand > 0).
 */
type Probe = { points: THREE.Vector3[]; band: THREE.Triangle[] };
const probes = new WeakMap<object, Probe>();
const scarfWatch = new Map<string, number>();
const scarfSeen = { frames: 0, lowestHead: 0, widestYaw: 0 };
function triangles(mesh: THREE.Mesh, matrix: THREE.Matrix4, keep: (t: THREE.Triangle) => boolean = () => true) {
  const position = mesh.geometry.getAttribute("position");
  const index = mesh.geometry.index!;
  const out: THREE.Triangle[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const v = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(position, index.getX(i + k)).applyMatrix4(matrix));
    const t = new THREE.Triangle(v[0], v[1], v[2]);
    if (keep(t)) out.push(t);
  }
  return out;
}
function scarfMeshes(rig: ReturnType<typeof buildNutrotto>) {
  const found: THREE.Mesh[] = [];
  rig.body.traverse((o) => { if (o instanceof THREE.Mesh && o.geometry.userData.surface) found.push(o); });
  return found;
}
const toBody = (rig: ReturnType<typeof buildNutrotto>, object: THREE.Object3D) => {
  const matrix = new THREE.Matrix4();
  for (let o: THREE.Object3D | null = object; o && o !== rig.body; o = o.parent) { o.updateMatrix(); matrix.premultiply(o.matrix); }
  return matrix;
};
function probeOf(rig: ReturnType<typeof buildNutrotto>): Probe {
  let probe = probes.get(rig);
  if (probe) return probe;
  // Punkte der Schnauze im Kopfraum: alle Ecken der Zähne, vordere Hälfte von Nase und Mund
  const points: THREE.Vector3[] = [];
  rig.head.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.userData.snout) return;
    const position = o.geometry.getAttribute("position");
    const box = o.geometry.type === "BoxGeometry";
    const local = new THREE.Matrix4();
    for (let k: THREE.Object3D | null = o; k && k !== rig.head; k = k.parent) { k.updateMatrix(); local.premultiply(k.matrix); }
    for (let i = 0; i < position.count; i += box ? 1 : 3) {
      const p = new THREE.Vector3().fromBufferAttribute(position, i);
      if (!box && p.z > 0.2) continue;
      points.push(p.applyMatrix4(local));
    }
  });
  // Band vorn (hintere Hälfte wird für die Innen-Außen-Prüfung nicht gebraucht)
  const band = scarfMeshes(rig)
    .filter((m) => m.parent === rig.body)
    .flatMap((m) => triangles(m, toBody(rig, m), (t) => t.a.z + t.b.z + t.c.z < -0.15));
  probe = { points, band };
  probes.set(rig, probe);
  return probe;
}
const ray = new THREE.Ray();
const hitPoint = new THREE.Vector3();
const closest = new THREE.Vector3();
/** Vorzeichenbehafteter Abstand (negativ im Tuch) eines Punktes im Raum des Körpers zum Tuch. */
function exactClearance(p: THREE.Vector3, band: THREE.Triangle[], tip: THREE.Triangle[]) {
  let d = Infinity;
  for (const t of band) { t.closestPointToPoint(p, closest); d = Math.min(d, closest.distanceTo(p)); }
  ray.origin.copy(p);
  ray.direction.set(0.1, 1, 0.07).normalize();
  let hits = 0;
  for (const t of band) if (ray.intersectTriangle(t.a, t.b, t.c, false, hitPoint)) hits++;
  const signed = hits % 2 ? -d : d;
  let dTip = Infinity;
  for (const t of tip) { t.closestPointToPoint(p, closest); dTip = Math.min(dTip, closest.distanceTo(p)); }
  return Math.min(signed, dTip - 0.001);
}
function measureScarf(rig: ReturnType<typeof buildNutrotto>) {
  const probe = probeOf(rig);
  rig.head.updateMatrix();
  rig.scarf.updateMatrix();
  let tip: THREE.Triangle[] | undefined;
  let worst = Infinity;
  const p = new THREE.Vector3();
  for (const local of probe.points) {
    p.copy(local).applyMatrix4(rig.head.matrix);
    if (p.y > 0.4 || p.z > -0.1 || scarfClearance(p) > 0.03) continue;
    tip ??= scarfMeshes(rig).filter((m) => m.parent === rig.scarf && m.geometry.userData.surface).flatMap((m) => triangles(m, toBody(rig, m)));
    const e = exactClearance(p, probe.band, tip);
    if (process.env.DEBUG_SCARF2 && e < 0) console.log(p.toArray().map((v) => v.toFixed(3)).join(","), e.toFixed(4), scarfClearance(p).toFixed(4), probe.band.length, tip.length);
    worst = Math.min(worst, e);
  }
  return worst;
}
const watchProto = NutrottoAnimation.prototype as unknown as { update: (...args: unknown[]) => unknown };
const watchedUpdate = watchProto.update;
watchProto.update = function (this: { rig: ReturnType<typeof buildNutrotto>; frame: NutrottoAnimation["frame"] }, ...args: unknown[]) {
  const result = watchedUpdate.apply(this, args);
  if (++scarfSeen.frames % 2 === 0) {
    const key = `${this.rig.head.userData.face ?? "current"} / ${this.frame.motion?.kind ?? "steht"}`;
    const clearance = measureScarf(this.rig);
    if (clearance < (scarfWatch.get(key) ?? Infinity)) scarfWatch.set(key, clearance);
    scarfSeen.lowestHead = Math.min(scarfSeen.lowestHead, this.rig.head.rotation.x);
    scarfSeen.widestYaw = Math.max(scarfSeen.widestYaw, Math.abs(this.rig.head.rotation.y));
  }
  return result;
};
const TOL = 0.012;
const DT = 0.04;
const base = (extra: Partial<WorldState> = {}): WorldState =>
  ({
    x: 1, z: 1, direction: 1, collected: [], crushed: [], built: [], activated: [], serviced: [], cargo: 0,
    back: [], inNest: [], eaten: [], steps: 0, status: "running", message: "", variables: {}, output: [], inputIndex: 0, visited: [],
    ...extra,
  }) as WorldState;

const FLAT = new Set(["PlaneGeometry", "RingGeometry", "CircleGeometry", "ShapeGeometry"]);
function skipped(object: THREE.Mesh) {
  if (FLAT.has(object.geometry.type) || object.geometry.type === "TubeGeometry") return true;
  if ((object.material as THREE.Material).transparent) return true;
  for (let o: THREE.Object3D | null = object; o; o = o.parent) if (o.userData.flying || o.userData.contact || o.name === "vine") return true;
  return false;
}
const tag = (rig: ReturnType<typeof buildNutrotto>) => {
  const paint = (root: THREE.Object3D, name: string) => root.traverse((o) => { if (o instanceof THREE.Mesh) o.name = name; });
  paint(rig.body, "Körper");
  paint(rig.head, "Kopf");
  rig.arms.forEach((arm) => paint(arm, "Arm"));
  rig.legs.forEach((leg) => paint(leg, "Bein"));
  paint(rig.tail[0].joint, "Schwanz");
};

type Harness = {
  nutrotto: ReturnType<typeof buildNutrotto>;
  animation: NutrottoAnimation;
  things: ReturnType<typeof buildNutriaThings>;
  root: THREE.Group;
  hits: Map<string, string>;
  carrots?: Map<string, THREE.Group>;
  hook?: (frame: NutrottoAnimation["frame"]) => void;
  offset: { x: number; z: number };
};
const task = (extra: Partial<Task>): Task =>
  ({ id: "t", title: "t", subtitle: "", description: "", concept: "", difficulty: 1, available: [], carrots: [], start: { x: 1, z: 1, direction: 1 }, goal: { x: 1, z: 1 }, ...extra }) as Task;

function harness(t: Task, variant: VariantId, carrots = new Map<string, THREE.Group>(), extraSolids: THREE.Object3D[] = [], face: FaceId = DEFAULT_FACE): Harness {
  const kit = createKit();
  const nutrotto = buildNutrotto(face);
  tag(nutrotto);
  const columns = Math.max(...t.world.map((r) => r.length));
  const offset = { x: (columns - 1) / 2, z: (t.world.length - 1) / 2 };
  const build = ((asset: AnyAsset) => variantOf(asset, variant).build) as never;
  const things = buildNutriaThings(kit, t, offset, nutrotto, build);
  const root = new THREE.Group();
  root.add(things.group, nutrotto.group, ...extraSolids);
  carrots.forEach((c) => root.add(c));
  const animation = new NutrottoAnimation(nutrotto, carrots, new THREE.Group(), offset.x, offset.z, base({ x: t.start.x, z: t.start.z, status: "ready" }), false, () => {}, { ...things.options, carrotStance: true });
  return { nutrotto, animation, things, root, hits: new Map(), carrots, offset };
}

/** Eine Folge von Zuständen abspielen; nach jedem Bild Nutrotto gegen alles Feste prüfen. */
function play(h: Harness, steps: Partial<WorldState>[], label: string, solids: () => THREE.Object3D[], blocked: (frame: NutrottoAnimation["frame"]) => boolean = () => false, skipBody: (mesh: THREE.Mesh, frame: NutrottoAnimation["frame"]) => boolean = () => false) {
  let time = 0;
  const tailPoint = new THREE.Vector3();
  /** Schwanz im eigenen Feld: alle Segmente (und die Spitze) innerhalb des Feldes bzw. beider Felder bei einem Schritt, mit 0,04 Feld Abstand. */
  const checkTail = (pose: string) => {
    const frame = h.animation.frame;
    const s = frame.state;
    const m = frame.motion;
    // mit Jungtieren auf dem Rücken sitzen sie über der Schwanzwurzel: dort bleibt der Schwanz, wie er ist
    if ((s.back?.length ?? 0) > 0 || (m?.to.back?.length ?? 0) > 0 || (m?.from.back?.length ?? 0) > 0) return;
    const cells = m ? [m.from, m.to, ...(m.kind === "route" ? (m.to.trail ?? []) : [])] : [s];
    const here = h.nutrotto.group.position;
    const low = { x: Math.min(here.x, ...cells.map((c) => c.x - h.offset.x)) - 0.5 + 0.04, z: Math.min(here.z, ...cells.map((c) => c.z - h.offset.z)) - 0.5 + 0.04 };
    const high = { x: Math.max(here.x, ...cells.map((c) => c.x - h.offset.x)) + 0.5 - 0.04, z: Math.max(here.z, ...cells.map((c) => c.z - h.offset.z)) + 0.5 - 0.04 };
    h.root.updateMatrixWorld(true);
    const tail = h.nutrotto.tail;
    const points: THREE.Vector3[] = tail.map(({ joint }) => joint.getWorldPosition(new THREE.Vector3()));
    points.push(tailPoint.set(0, 0, tail[tail.length - 1].joint.position.z).applyMatrix4(tail[tail.length - 1].joint.matrixWorld).clone());
    const tol = 0.012;
    if (process.env.DEBUG_TAIL && pose.includes(process.env.DEBUG_TAIL)) console.log(pose, points.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`).join(" "), tail.map((t) => t.joint.position.z.toFixed(3)).join(" "), here.x.toFixed(2));
    for (const p of points)
      if (p.x < low.x - tol || p.x > high.x + tol || p.z < low.z - tol || p.z > high.z + tol)
        h.hits.set(`schwanz|${pose}`, `${label} ${pose}: Schwanz verlässt das Feld bei (${p.x.toFixed(2)}, ${p.z.toFixed(2)}), erlaubt x ${low.x.toFixed(2)}…${high.x.toFixed(2)}, z ${low.z.toFixed(2)}…${high.z.toFixed(2)}`);
  };
  const check = (pose: string) => {
    checkTail(pose);
    if (blocked(h.animation.frame)) return;
    h.root.updateMatrixWorld(true);
    const body = bodiesOf(h.nutrotto.group, (mesh) => mesh.geometry.type === "TubeGeometry" || isRider(mesh) || skipBody(mesh, h.animation.frame));
    const stuff = solids().flatMap((object) => bodiesOf(object, skipped)).filter((b) => b.box.max.y > GROUND + 0.006);
    const hit = worstOverlap(body, stuff, TOL);
    if (hit && process.env.DEBUG_HIT && pose.includes(process.env.DEBUG_HIT)) console.log(pose, hit.a, hit.b, JSON.stringify(stuff.filter((b) => b.box.containsPoint(hit.at)).slice(0, 2).map((b) => { const chain: string[] = []; for (let o: THREE.Object3D | null = b.mesh; o; o = o.parent) chain.push(o.name || o.type); return chain.join('<') + JSON.stringify(b.box.min.toArray().map((n) => +n.toFixed(2))) + JSON.stringify(b.box.max.toArray().map((n) => +n.toFixed(2))); })), stuff.filter((b) => b.label === hit.b || b.label === hit.a).slice(0, 3).map((b) => { const chain: string[] = []; for (let o: THREE.Object3D | null = b.mesh; o; o = o.parent) chain.push(o.name || o.type); return chain.join('<'); }));
    // Der Wimpel am Platz eines Jungtiers bleibt auch beim Ausweichen frei vom Tier (Körper- und Kopfhalbmesser 0,16).
    for (const marker of h.things.group.children.filter((o) => o.name.startsWith("wimpel-"))) {
      const baby = h.things.group.getObjectByName(`baby-${marker.name.slice(7)}`);
      if (!baby || baby.parent !== h.things.group || baby.userData.flying || Math.abs(baby.position.y - GROUND) > 0.005) continue;
      const gap = Math.hypot(marker.position.x - baby.position.x, marker.position.z - baby.position.z) - FLAG_W - 0.16;
      if (gap < 0.02) h.hits.set(`${marker.name}/${baby.name}`, `${label} ${pose}: ${marker.name} zu nah an ${baby.name} (${gap.toFixed(3)})`);
    }
    if (hit) h.hits.set(`${hit.a}/${hit.b}`, `${label} ${pose}: ${hit.a} ↔ ${hit.b} (${hit.depth.toFixed(3)}) bei (${h.nutrotto.group.position.x.toFixed(2)}, ${h.nutrotto.group.position.z.toFixed(2)}) an (${hit.at.x.toFixed(2)}, ${hit.at.y.toFixed(2)}, ${hit.at.z.toFixed(2)})`);
  };
  const isRider = (mesh: THREE.Mesh) => {
    for (let o: THREE.Object3D | null = mesh; o && o !== h.nutrotto.group; o = o.parent) if (o.name.startsWith("baby-")) return true;
    return false;
  };
  const idle = (name: string) => {
    for (let i = 0; i < 6; i++) {
      time += 1.9;
      h.animation.update(0.1, time, 1);
      h.things.update(h.animation.frame, 1, time);
      h.hook?.(h.animation.frame);
      check(name);
    }
  };
  let current = base({ ...steps[0], status: "ready" });
  h.animation.observe(current);
  h.animation.update(0, time, 1);
  h.things.update(h.animation.frame, 1, time);
  idle("steht");
  steps.slice(1).forEach((next, index) => {
    current = { ...current, ...next, status: "running" };
    h.animation.observe(current);
    for (let i = 0; i < 600 && h.animation.isBusy; i++) {
      time += DT;
      h.animation.update(DT, time, 1);
      h.things.update(h.animation.frame, 1, time);
      h.hook?.(h.animation.frame);
      check(`Schritt ${index + 1} (${h.animation.frame.motion?.kind ?? "-"})`);
    }
    idle(`nach Schritt ${index + 1}`);
  });
  return current;
}
const turns = (from: number, to: number) => { const out: Partial<WorldState>[] = []; let c = from; while (c !== to) { c = (c + 1) % 4; out.push({ direction: c as 0 | 1 | 2 | 3 }); } return out; };
const solidsOf = (h: Harness) => () => {
  const riders: THREE.Object3D[] = [];
  h.nutrotto.group.traverse((o) => { if (o.name.startsWith("baby-")) riders.push(o); });
  return [h.things.group, ...riders];
};

/**
 * Karotte vom eigenen Feld ziehen. Rübe und Blätter sind in jedem Bild fest: Körper, Beine und Kopf dürfen sie nie berühren.
 * Nur die Pfoten dürfen beim Greifen (Bewegungsart `pull`) die Blätter berühren, die Rübe (Drehkörper, Rillen) nie.
 */
function pullPlay(h: Harness, carrot: { group: THREE.Group; hole: THREE.Group }, steps: Partial<WorldState>[], label: string) {
  const arms = h.nutrotto.arms;
  const isArm = (mesh: THREE.Mesh) => {
    for (let o: THREE.Object3D | null = mesh; o; o = o.parent) if (arms.includes(o as never)) return true;
    return false;
  };
  const isRoot = (mesh: THREE.Mesh) => mesh.geometry.type === "LatheGeometry" || mesh.geometry.type === "TorusGeometry";
  h.hook = () => {
    if (!carrot.group.visible) return;
    h.root.updateMatrixWorld(true);
    const hands = bodiesOf(h.nutrotto.group, (mesh) => !isArm(mesh) || mesh.geometry.type === "TubeGeometry");
    const roots = bodiesOf(carrot.group, (mesh) => !isRoot(mesh) || skipped(mesh)).filter((b) => b.box.max.y > GROUND + 0.006);
    const hit = worstOverlap(hands, roots, TOL);
    if (hit) h.hits.set(`pfote/${hit.b}`, `${label}: Pfote ↔ Rübe (${hit.depth.toFixed(3)}) bei Fortschritt ${h.animation.frame.motion?.progress.toFixed(2)}`);
    const leaves = bodiesOf(carrot.group, (mesh) => isRoot(mesh) || skipped(mesh)).filter((b) => b.box.max.y > GROUND + 0.006);
    const touch = worstOverlap(hands, leaves, TOL);
    if (touch && h.animation.frame.motion?.kind !== "pull") h.hits.set("pfote/blatt", `${label}: Pfote ↔ Blatt außerhalb des Greifens (${touch.depth.toFixed(3)}, ${h.animation.frame.motion?.kind ?? "steht"})`);
  };
  play(h, steps, label, () => [carrot.group], () => false, (mesh, frame) => isArm(mesh) && frame.motion?.kind === "pull");
}

const VARIANTS: VariantId[] = ["a", "b", "c"];

for (const v of VARIANTS) {
  test(`Jungtiere, Nest, Bau, Rübe, Ranke und Steintor ${v.toUpperCase()}: Nutrotto durchdringt nichts`, { timeout: 300_000 }, () => {
    const t = task({
      world: ["~~~~~~~~~~~", "~.........~", "~~~~~~~.~~~", "~~~~~~~~~~~"],
      babies: [{ number: 1, position: { x: 2, z: 1 } }, { number: 2, position: { x: 3, z: 1 } }],
      nest: { x: 4, z: 1 },
      burrows: [{ id: "a", position: { x: 5, z: 1 }, direction: 3 }, { id: "a", position: { x: 7, z: 1 }, direction: 1 }],
      turnips: [{ id: "t", position: { x: 7, z: 2 }, gate: { x: 8, z: 1 } }],
    });
    const h = harness(t, v);
    const trail = (...p: [number, number][]) => p.map(([x, z]) => ({ x, z }));
    play(h, [
      { x: 1, z: 1, direction: 1 },
      ...turns(1, 0), ...turns(0, 2), ...turns(2, 1),
      { x: 2, z: 1, trail: trail([1, 1], [2, 1]) },
      ...turns(1, 0), ...turns(0, 1),
      { back: [1] },
      { x: 3, z: 1, trail: trail([2, 1], [3, 1]) },
      ...turns(1, 2), ...turns(2, 3), ...turns(3, 0), ...turns(0, 1),
      { back: [1, 2] },
      { x: 4, z: 1, trail: trail([3, 1], [4, 1]) },
      ...turns(1, 0), ...turns(0, 2), ...turns(2, 1),
      { back: [], inNest: [1, 2] },
      { x: 7, z: 1, trail: trail([4, 1], [5, 1], [7, 1]) },
      ...turns(1, 2),
      { x: 7, z: 2, trail: trail([7, 1], [7, 2]) },
      ...turns(2, 3), ...turns(3, 2),
      { eaten: ["t"] },
      ...turns(2, 0),
      { x: 7, z: 1, trail: trail([7, 2], [7, 1]) },
      ...turns(0, 1),
      { x: 8, z: 1, trail: trail([7, 1], [8, 1]) },
      { x: 9, z: 1, trail: trail([8, 1], [9, 1]) },
    ] as Partial<WorldState>[], `A${v}`, solidsOf(h), (frame) => frame.motion?.leg?.kind === "dive" || frame.motion?.leg?.kind === "emerge");
    assert.deepEqual([...h.hits.values()].slice(0, 20), []);
  });

  test(`Eis ${v.toUpperCase()}: Rutschen mit Ausrutschen berührt nichts`, { timeout: 120_000 }, () => {
    const t = task({ world: ["~~~~~~~~", "~.iii#~~", "~~~~~~~~"] });
    const h = harness(t, v);
    const trail = (...p: [number, number][]) => p.map(([x, z]) => ({ x, z }));
    play(h, [
      { x: 1, z: 1, direction: 1 },
      { x: 4, z: 1, trail: trail([1, 1], [2, 1], [3, 1], [4, 1]) },
    ] as Partial<WorldState>[], `Eis ${v}`, solidsOf(h));
    assert.deepEqual([...h.hits.values()].slice(0, 20), []);
    assert.ok(Math.abs(h.nutrotto.group.position.x - (4 - 3.5)) < 1e-6, "steht am Ende des Eises");
  });

  test(`Karotte ${v.toUpperCase()} auf dem eigenen Feld: Nutrotto steht davor, zieht an den Blättern, nichts durchdringt sich`, { timeout: 120_000 }, () => {
    const carrot = variantOf(ASSETS.carrot as AnyAsset, v).build(createKit(), {});
    const t = task({ world: ["~~~~~", "~...~", "~~~~~"], carrots: [{ x: 2, z: 1 }] });
    const carrots = new Map([["2,1", carrot.group]]);
    carrot.group.position.set(2 - 2, 0, 1 - 1);
    const h = harness(t, v, carrots, [carrot.hole]);
    const steps: Partial<WorldState>[] = [
      { x: 1, z: 1, direction: 1 },
      { x: 2, z: 1 },
      ...turns(1, 2), ...turns(2, 1),
      { collected: ["2,1"] },
      { x: 3, z: 1 },
    ];
    pullPlay(h, carrot, steps, `Karotte ${v}`);
    assert.deepEqual([...h.hits.values()].slice(0, 20), []);
    assert.equal(carrot.group.visible, false, "die gezogene Karotte ist weg");
  });

  for (const dir of [0, 1, 2, 3] as const) {
    test(`Karotte ${v.toUpperCase()} ziehen, Blickrichtung ${dir}: Körper, Beine und Kopf berühren Rübe und Blätter nie, die Pfoten nur die Blätter`, { timeout: 120_000 }, () => {
      const carrot = variantOf(ASSETS.carrot as AnyAsset, v).build(createKit(), {});
      const t = task({ world: ["~~~~~", "~...~", "~...~", "~...~", "~~~~~"], carrots: [{ x: 2, z: 2 }] });
      const carrots = new Map([["2,2", carrot.group]]);
      carrot.group.position.set(0, 0, 0);
      const h = harness(t, v, carrots, [carrot.hole]);
      const ahead = [[0, -1], [1, 0], [0, 1], [-1, 0]][dir];
      const steps: Partial<WorldState>[] = [
        { x: 2 - ahead[0], z: 2 - ahead[1], direction: dir },
        { x: 2, z: 2 },
        { collected: ["2,2"] },
        { x: 2 + ahead[0], z: 2 + ahead[1] },
      ];
      pullPlay(h, carrot, steps, `Karotte ${v} ${dir}`);
      assert.deepEqual([...h.hits.values()].slice(0, 20), []);
    });
  }

  for (const turn of [{ name: "links", direction: 0 }, { name: "rechts", direction: 2 }]) {
    test(`Karotte ${v.toUpperCase()} ziehen, dann nach ${turn.name} drehen und gehen: Nutrotto steht nach dem Ziehen auf der Feldmitte und läuft gerade entlang der Feldachse`, { timeout: 120_000 }, () => {
      const carrot = variantOf(ASSETS.carrot as AnyAsset, v).build(createKit(), {});
      const t = task({ world: ["~~~~~", "~...~", "~...~", "~...~", "~~~~~"], carrots: [{ x: 2, z: 2 }] });
      const carrots = new Map([["2,2", carrot.group]]);
      carrot.group.position.set(0, 0, 0);
      const h = harness(t, v, carrots, [carrot.hole]);
      const centre = (x: number, z: number) => ({ x: x - 2, z: z - 2 });
      let worstSide = 0;
      let worstRest = 0;
      let walked = 0;
      let lastX = Infinity;
      h.hook = (frame) => {
        const m = frame.motion;
        const g = h.nutrotto.group.position;
        if (m?.kind === "walk" && m.from.x === 2 && m.from.z === 2) {
          // Querabweichung zur Linie Feldmitte (2,2) → Zielfeld (2,1) bzw. (2,3)
          worstSide = Math.max(worstSide, Math.abs(g.x - centre(2, 2).x));
          walked++;
          assert.ok(Math.abs(g.z - centre(2, 2).z) <= 1.0001, "bleibt auf dem Weg zwischen den Feldern");
        }
        if (m?.kind === "turn" && m.from.x === 2 && m.from.z === 2 && m.from.collected.includes("2,2")) worstRest = Math.max(worstRest, Math.hypot(g.x, g.z));
        lastX = g.x;
      };
      play(h, [
        { x: 1, z: 2, direction: 1 },
        { x: 2, z: 2 },
        { collected: ["2,2"] },
        { direction: turn.direction as 0 | 2 },
        { x: 2, z: turn.direction === 0 ? 1 : 3 },
      ], `Karotte ${v} ${turn.name}`, () => [carrot.group]);
      void lastX;
      assert.ok(walked > 5, "der Schritt wurde gemessen");
      assert.ok(worstSide < 0.005, `Querabweichung beim Gehen nach dem Ziehen: ${worstSide.toFixed(3)}`);
      assert.ok(worstRest < 0.005, `beim Drehen nach dem Ziehen steht er auf der Feldmitte: Abweichung ${worstRest.toFixed(3)}`);
    });
  }

  test(`Schilfstelle und Schilfbrücke ${v.toUpperCase()}: Nutrotto durchdringt nichts`, { timeout: 120_000 }, () => {
    const t = task({ world: ["~~~~~", "~.~.~", "~~~~~"], bridges: [{ x: 2, z: 1 }], babies: [] , nest: undefined });
    t.nest = { x: 1, z: 1 };
    const kit = createKit();
    const columns = 5;
    const offset = { x: (columns - 1) / 2, z: 1 };
    const build = ((asset: AnyAsset) => variantOf(asset, v).build) as never;
    const bridges = buildReedBridges(kit, t, offset, build);
    const h = harness(t, v, new Map(), [bridges.group]);
    h.hook = (frame) => bridges.update(frame, 1);
    play(h, [
      { x: 1, z: 1, direction: 1 },
      ...turns(1, 2), ...turns(2, 1),
      { built: ["2,1"] },
      { x: 2, z: 1 },
      { x: 3, z: 1 },
    ] as Partial<WorldState>[], `Schilf ${v}`, () => [bridges.group, h.things.group].filter(Boolean) as THREE.Object3D[], (frame) => frame.motion?.kind === "build");
    assert.deepEqual([...h.hits.values()].slice(0, 20), []);
  });
}

test("Schilfbrücke bauen: Nutrotto beugt sich in allen vier Blickrichtungen nach vorn (nie nach hinten) und trägt ein Bündel im Maul", () => {
  const world = ["~~~~~", "~~.~~", "~...~", "~~.~~", "~~~~~"];
  const cases = [
    { name: "Süden", at: { x: 2, z: 1 }, direction: 2 },
    { name: "Westen", at: { x: 3, z: 2 }, direction: 3 },
    { name: "Norden", at: { x: 2, z: 3 }, direction: 0 },
    { name: "Osten", at: { x: 1, z: 2 }, direction: 1 },
  ];
  for (const c of cases) {
    const t = task({ world, bridges: [{ x: 2, z: 2 }], babies: [], start: { x: c.at.x, z: c.at.z, direction: c.direction as 0 | 1 | 2 | 3 } });
    const kit = createKit();
    const offset = { x: 2, z: 2 };
    const build = ((asset: AnyAsset) => variantOf(asset, "a").build) as never;
    const bridges = buildReedBridges(kit, t, offset, build);
    const h = harness(t, "a", new Map(), [bridges.group]);
    const state = { x: c.at.x, z: c.at.z, direction: c.direction as 0 | 1 | 2 | 3 };
    h.animation.observe(base({ ...state, status: "ready" }));
    h.animation.update(0, 0, 1);
    h.animation.observe(base({ ...state, built: ["2,2"] }));
    const front = new THREE.Vector3(), head = new THREE.Vector3(), hip = new THREE.Vector3(), eye = new THREE.Vector3();
    const leans: number[] = [];
    const held: number[] = [];
    let carried = 0, time = 0;
    for (let i = 0; i < 400 && h.animation.isBusy; i++) {
      time += DT;
      h.animation.update(DT, time, 1);
      h.things.update(h.animation.frame, 1, time);
      bridges.update(h.animation.frame, 1);
      if (h.animation.frame.motion?.kind !== "build") continue;
      h.root.updateMatrixWorld(true);
      h.nutrotto.head.getWorldPosition(head);
      h.nutrotto.body.getWorldPosition(hip);
      h.nutrotto.eyes[0].getWorldPosition(eye);
      front.set(eye.x - head.x, 0, eye.z - head.z);
      const yaw = h.nutrotto.group.rotation.y;
      // Blickrichtung des Körpers aus der Drehung (−z lokal), nicht aus dem Auge (das sitzt seitlich)
      front.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      const lean = (head.x - hip.x) * front.x + (head.z - hip.z) * front.z;
      leans.push(lean);
      const progress = h.animation.frame.motion!.progress;
      if (progress > 0.15 && progress < 0.85) held.push(lean);
      if (h.nutrotto.head.getObjectByName("mouth-bundle")?.visible) carried++;
    }
    assert.ok(leans.length > 20, `${c.name}: Bauen läuft`);
    assert.ok(Math.min(...leans) > -0.03, `${c.name}: nie nach hinten gelehnt (${Math.min(...leans).toFixed(3)})`);
    assert.ok(Math.max(...leans) > 0.08, `${c.name}: beugt sich deutlich nach vorn (${Math.max(...leans).toFixed(3)})`);
    assert.ok(Math.min(...held) > 0.1, `${c.name}: bleibt während der ganzen Arbeit tief vorn (${Math.min(...held).toFixed(3)})`);
    assert.ok(Math.max(...held) - Math.min(...held) < 0.12, `${c.name}: kein Vor und Zurück, nur kleine Kopfbewegungen (${(Math.max(...held) - Math.min(...held)).toFixed(3)})`);
    assert.ok(carried > 10, `${c.name}: trägt ein Bündel im Maul`);
  }
});

test("Füße: nie tiefer als die Feldoberfläche (Weg, Wende, Aufnehmen, Eis, Nest, Schilfbrücke)", { timeout: 120_000 }, () => {
  const t = task({
    world: ["~~~~~~~~~~~", "~..iii...~.", "~~~~~~~~~~~"],
    bridges: [{ x: 8, z: 1 }],
    babies: [{ number: 1, position: { x: 2, z: 1 } }],
    nest: { x: 7, z: 1 },
  });
  const kit = createKit();
  const offset = { x: 5, z: 1 };
  const build = ((asset: AnyAsset) => variantOf(asset, "a").build) as never;
  const bridges = buildReedBridges(kit, t, offset, build);
  const h = harness(t, "a", new Map(), [bridges.group]);
  const trail = (...xs: number[]) => xs.map((x) => ({ x, z: 1 }));
  const steps: Partial<WorldState>[] = [
    { x: 1, z: 1, direction: 1 },
    { x: 2, z: 1, trail: trail(1, 2) },
    { direction: 2 }, { direction: 1 },
    { back: [1] },
    { x: 6, z: 1, trail: trail(2, 3, 4, 5, 6) },
    { x: 7, z: 1, trail: trail(6, 7) },
    { back: [], inNest: [1] },
    { built: ["8,1"] },
    { x: 8, z: 1, trail: trail(7, 8) },
    { x: 9, z: 1, trail: trail(8, 9) },
  ];
  let current = base({ ...steps[0], status: "ready" });
  h.animation.observe(current);
  h.animation.update(0, 0, 1);
  let time = 0, worst = Infinity, where = "";
  const sample = (label: string) => {
    h.root.updateMatrixWorld(true);
    for (const leg of h.nutrotto.legs)
      leg.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.geometry.type !== "SphereGeometry") return;
        const m = o.matrixWorld.elements;
        const low = m[13] - Math.hypot(m[1], m[5], m[9]);
        const tile = t.world[1][Math.round(m[12] + offset.x)];
        const surface = tile === "i" ? 0.151 : GROUND;
        if (low - surface < worst) {
          worst = low - surface;
          where = `${label} bei x=${m[12].toFixed(2)}`;
        }
      });
  };
  for (const next of steps.slice(1)) {
    current = { ...current, ...next, status: "running" };
    h.animation.observe(current);
    for (let i = 0; i < 700 && h.animation.isBusy; i++) {
      time += DT;
      h.animation.update(DT, time, 1);
      h.things.update(h.animation.frame, 1, time);
      bridges.update(h.animation.frame, 1);
      sample(String(h.animation.frame.motion?.kind));
    }
  }
  assert.ok(worst > -0.002, `Fuß unter der Oberfläche: ${(worst * 1000).toFixed(1)} mm (${where})`);
});

test("Steintor kippt: Winkel steigt von 0 auf 90 Grad, Nachfedern am Ende, danach flach", () => {
  assert.ok(gateAngle(0) === GATE_LEAN && GATE_LEAN > 0.05 && GATE_LEAN < 0.2, "die Platte steht leicht zum Weg geneigt");
  assert.ok(Math.abs(gateAngle(1) - Math.PI / 2) < 1e-9);
  let max = 0;
  for (let a = 0; a <= 1; a += 0.01) max = Math.max(max, gateAngle(a));
  assert.ok(max <= Math.PI / 2 + 1e-9, "die Platte kippt nie über flach hinaus");
  assert.ok(gateAngle(0.5) > 0 && gateAngle(0.5) < Math.PI / 2);
});

test("Nestplätze liegen im Nest und überlappen sich nicht", () => {
  for (let i = 0; i < 6; i++)
    for (let j = i + 1; j < 6; j++) {
      const a = nestSlot(i), b = nestSlot(j);
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.1, `Platz ${i} und ${j}`);
    }
  for (let i = 0; i < 6; i++) assert.ok(Math.hypot(nestSlot(i).x, nestSlot(i).z) < 0.25);
});

for (const v of VARIANTS) {
  test(`Riegelrübe ${v.toUpperCase()}: das Seil hängt nirgends unter Kopfhöhe über einem begehbaren Feld und ist aus geraden Stücken`, () => {
    const maps = [
      { world: ["~~~~~~~~~~", "~........~", "~~~.~~~~~~", "~~~~~~~~~~"], turnips: [{ id: "t", position: { x: 3, z: 2 }, gate: { x: 6, z: 1 } }] },
      { world: ["~~~~~~~~~~", "~........~", "~~~.~~.~~~", "~~~~~~~~~~"], turnips: [{ id: "t", position: { x: 3, z: 2 }, gate: { x: 4, z: 1 } }, { id: "u", position: { x: 6, z: 2 }, gate: { x: 7, z: 1 } }] },
      { world: ["~~~~~", "~.~.~", "~.~.~", "~~~~~"], turnips: [{ id: "t", position: { x: 1, z: 2 }, gate: { x: 2, z: 1 } }] },
    ];
    for (const map of maps) {
      const t = task({ world: map.world, turnips: map.turnips });
      const h = harness(t, v);
      h.things.group.updateMatrixWorld(true);
      const columns = map.world[0].length;
      const offset = { x: (columns - 1) / 2, z: (map.world.length - 1) / 2 };
      let pieces = 0;
      h.things.group.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.geometry.type !== "CylinderGeometry") return;
        for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return;
        if (!(o.parent?.name === "rope")) return;
        pieces++;
        const at = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
        const tx = Math.round(at.x + offset.x), tz = Math.round(at.z + offset.z);
        if (map.world[tz]?.[tx] === ".") assert.ok(at.y - GROUND >= 1.15, `Seil bei Feld ${tx},${tz} nur ${(at.y - GROUND).toFixed(2)} hoch (${v})`);
      });
      assert.ok(pieces > 10, "das Seil ist da");
    }
  });
}

/** Knochenkanäle für die Stetigkeitsprüfungen */
function channelsOf(nutrotto: ReturnType<typeof buildNutrotto>, withTurn = false) {
  return {
    "Oberkörper nicken": () => nutrotto.body.rotation.x,
    "Oberkörper neigen": () => nutrotto.body.rotation.z,
    "Oberkörper Höhe": () => nutrotto.body.position.y,
    "Drehung": () => nutrotto.group.rotation.y,
    "Kopf": () => nutrotto.head.rotation.x,
    "Oberkörper drehen": () => nutrotto.body.rotation.y,
    ...Object.fromEntries(
      [0, 1].flatMap((i) => [
        [`Arm ${i} vor`, () => nutrotto.arms[i].rotation.x],
        [`Arm ${i} seitlich`, () => nutrotto.arms[i].rotation.z],
        [`Ellbogen ${i}`, () => nutrotto.elbows[i].rotation.x],
        [`Bein ${i} vor`, () => nutrotto.legs[i].rotation.x],
        [`Bein ${i} seitlich`, () => nutrotto.legs[i].rotation.z],
        [`Fuß ${i} drehen`, () => nutrotto.legs[i].rotation.y],
        [`Fuß ${i} Höhe`, () => nutrotto.legs[i].position.y],
        [`Fuß ${i} Lage x`, () => nutrotto.legs[i].position.x],
        [`Fuß ${i} Lage z`, () => nutrotto.legs[i].position.z],
      ]),
    ),
    ...(withTurn ? { "Kopf drehen": () => nutrotto.head.rotation.y } : {}),
    ...Object.fromEntries(nutrotto.tail.map((t, i) => [`Schwanz ${i}`, () => t.joint.rotation.y])),
  } as Record<string, () => number>;
}
/**
 * Rutschen auf dem Eis, Bild für Bild (60 Bilder/s): Stand → Weg → Stand (→ Drehen). `start`/`end` legen fest, ob das
 * Anfangs- bzw. Zielfeld Eis ist (Weg x = 1 … 1 + fields in Zeile 1). Gemessen werden die Knochenwinkel, die Füße (Abstand zur
 * Oberfläche und Weltlage) und der Anteil der Gleit-Haltung.
 */
function slideSeries(fields: number, opts: { reduced?: boolean; start?: "erde" | "eis"; end?: "erde" | "eis"; turn?: boolean } = {}) {
  const { reduced = false, start = "erde", end = "eis", turn = false } = opts;
  const nutrotto = buildNutrotto();
  const ice = (x: number, z: number) => z === 1 && x >= (start === "eis" ? 1 : 2) && x <= (end === "eis" ? 1 + fields : fields);
  const animation = new NutrottoAnimation(nutrotto, new Map(), new THREE.Group(), 0, 0, base({ status: "ready" }), reduced, () => {}, { isIce: ice });
  const channels = channelsOf(nutrotto);
  type Row = { t: number; phase: string; leg?: string; x: number; slide: number; values: Record<string, number>; lifted: number[]; feetX: number[] };
  const rows: Row[] = [];
  // tiefster Punkt jedes Fußes: Abstand über der Feldoberfläche (Eis 0,151, sonst GROUND) und Weltlage x (vorderster Punkt)
  const feet = () => {
    nutrotto.group.updateMatrixWorld(true);
    return nutrotto.legs.map((leg) => {
      let low = Infinity,
        x = 0,
        front = -Infinity;
      leg.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.geometry.type !== "SphereGeometry") return;
        const m = o.matrixWorld.elements;
        const y = m[13] - Math.hypot(m[1], m[5], m[9]);
        front = Math.max(front, m[12] + Math.hypot(m[0], m[4], m[8]));
        if (y < low) {
          low = y;
          x = m[12];
        }
      });
      return { clear: low - (ice(Math.round(x), 1) ? 0.151 : GROUND), front };
    });
  };
  const DT60 = 1 / 60;
  let time = 0;
  const run = (phase: string, frames: number, untilIdle = false) => {
    for (let i = 0; i < (untilIdle ? 2000 : frames) && (!untilIdle || animation.isBusy); i++) {
      time += DT60;
      animation.update(DT60, time, 1);
      const f = feet();
      rows.push({
        t: time,
        phase,
        leg: animation.frame.motion?.leg?.kind,
        x: nutrotto.group.position.x,
        slide: animation.slideWeight,
        values: Object.fromEntries(Object.entries(channels).map(([k, fn]) => [k, fn()])),
        lifted: f.map((item) => item.clear),
        feetX: f.map((item) => item.front),
      });
    }
  };
  let state = base({ status: "ready" });
  animation.observe(state);
  run("Stand", 40);
  state = base({ x: 1 + fields, trail: Array.from({ length: fields + 1 }, (_, i) => ({ x: 1 + i, z: 1 })) });
  animation.observe(state);
  run("Rutschen", 0, true);
  run("Stand danach", turn ? 30 : 60);
  if (turn) {
    animation.observe(base({ ...state, direction: 2 }));
    run("Drehen", 0, true);
    run("Stand nach Drehen", 30);
  }
  return { rows, nutrotto, animation, channels: Object.keys(channels) };
}
const SCENARIOS = [
  ...[1, 2, 3, 5].map((fields) => ({ fields, start: "erde" as const, end: "eis" as const })),
  ...[1, 2, 5].map((fields) => ({ fields, start: "eis" as const, end: "eis" as const })),
  ...[1, 2, 5].map((fields) => ({ fields, start: "eis" as const, end: "erde" as const })),
  { fields: 3, start: "erde" as const, end: "erde" as const },
];

for (const sc of SCENARIOS) {
  test(`Rutschen ${sc.fields} Feld(er) von ${sc.start} nach ${sc.end}, dann Drehen: stetig, ohne Sprung und ohne Zittern, Füße am Boden`, () => {
    const { rows, nutrotto, channels } = slideSeries(sc.fields, { start: sc.start, end: sc.end, turn: true });
    assert.ok(Math.abs(nutrotto.group.position.x - (1 + sc.fields)) < 1e-6, "kommt auf dem Zielfeld an");
    const first = rows.findIndex((r) => r.phase === "Rutschen");
    const last = rows.findLastIndex((r) => r.phase === "Rutschen");
    const turnFirst = rows.findIndex((r) => r.phase === "Drehen");
    const turnLast = rows.findLastIndex((r) => r.phase === "Drehen");
    const problems: string[] = [];
    for (const ch of channels) {
      const v = rows.map((r) => r.values[ch]);
      // 1) Übergänge Stand → Weg, Weg → Stand, Stand → Drehen, Drehen → Stand: fast keine Änderung je Bild
      //    (die Drehung selbst ist die bisherige und beginnt mit etwas Geschwindigkeit, daher dort 0,05)
      for (const at of [first, first + 1, last, last + 1, last + 2, turnFirst, turnFirst + 1, turnLast + 1, turnLast + 2]) {
        const d = Math.abs(v[at] - v[at - 1]);
        if (d > (at >= turnFirst ? 0.05 : 0.02) && ch !== "Drehung") problems.push(`${ch}: Sprung ${d.toFixed(3)} beim Übergang (${rows[at - 1].phase} → ${rows[at].phase})`);
      }
      // 2) überall: Lage je Bild höchstens 0,2, Geschwindigkeit ändert sich je Bild höchstens um 0,11 (vorher sprangen Arme um
      //    bis zu 1,2 und Geschwindigkeiten um bis zu 0,37 je Bild; normales Gehen erreicht 0,05)
      for (let i = 2; i < rows.length; i++) {
        const d = Math.abs(v[i] - v[i - 1]);
        const a = Math.abs(v[i] - 2 * v[i - 1] + v[i - 2]);
        if (d > 0.2) problems.push(`${ch}: Änderung ${d.toFixed(3)} je Bild bei ${rows[i].t.toFixed(2)} s (${rows[i].leg ?? rows[i].phase})`);
        if (a > 0.11) problems.push(`${ch}: Ruck ${a.toFixed(3)} je Bild² bei ${rows[i].t.toFixed(2)} s (${rows[i].leg ?? rows[i].phase})`);
      }
      // 3) letzte 0,55 s der Bewegung (ab dem Gleiten, nicht die Laufschritte davor) und eine halbe Sekunde Stand: höchstens
      //    drei Umkehrpunkte nennenswerter Weite (kein Schütteln)
      //    (endet er auf festem Boden, zählen die gewollten Bremsschritte nicht mit: erst ab der Ankunft auf der Feldmitte)
      const arrived = sc.end === "erde" ? rows.findIndex((r) => r.phase === "Rutschen" && r.x >= 1 + sc.fields - 1e-4) : -1;
      const tail = v.slice(Math.max(last - 33, rows.findIndex((r) => r.slide > 0.3), arrived), last + 30);
      let turns = 0,
        lastExtreme = tail[0];
      for (let i = 1; i < tail.length - 1; i++) {
        const extreme = (tail[i] - tail[i - 1]) * (tail[i + 1] - tail[i]) < 0;
        if (extreme && Math.abs(tail[i] - lastExtreme) > 0.03) {
          turns++;
          lastExtreme = tail[i];
        }
      }
      if (turns > 3) problems.push(`${ch}: ${turns} Umkehrpunkte beim Abbremsen (Schütteln)`);
      // 4) im Stand danach ruhig (auf Eis langsames Balancieren und gelegentliches Trippeln, sonst nur Atmen und Umschauen)
      for (let i = last + 2; i < turnFirst; i++)
        if (Math.abs(v[i] - v[i - 1]) > 0.02) problems.push(`${ch}: bewegt sich im Stand danach zu schnell (${Math.abs(v[i] - v[i - 1]).toFixed(3)})`);
    }
    // Geschwindigkeit über Grund: höchstens 2,4 Felder/s, Beschleunigung höchstens 5 Felder/s² (lang und gleichmäßig)
    const route = rows.filter((r) => r.phase === "Rutschen");
    const speed = route.map((r, i) => (i ? (r.x - route[i - 1].x) * 60 : 0));
    if (Math.max(...speed) > 2.4) problems.push(`zu schnell: ${Math.max(...speed).toFixed(2)} Felder/s`);
    for (let i = 2; i < speed.length; i++)
      if (Math.abs(speed[i] - speed[i - 1]) * 60 > 5) problems.push(`Beschleunigung ${(Math.abs(speed[i] - speed[i - 1]) * 60).toFixed(1)} Felder/s² bei ${route[i].t.toFixed(2)} s`);
    // Füße: nie unter der Oberfläche; auf dem Eis höchstens einer zugleich angehoben (> 5 mm). Laufschritte auf festem Boden
    // (Anlauf auf dem Erdfeld, Bremsschritte auf dem Zielfeld) sind wie gewöhnliches Gehen ausgenommen.
    for (const r of rows) {
      if (Math.min(...r.lifted) < -0.002) problems.push(`Fuß unter der Oberfläche bei ${r.t.toFixed(2)} s`);
      const walkingOnEarth =
        r.phase === "Rutschen" && ((sc.start === "erde" && r.x < 1.6) || (sc.end === "erde" && r.x > 1 + sc.fields - 0.7));
      if (!walkingOnEarth && Math.min(...r.lifted) > 0.005) problems.push(`beide Füße in der Luft bei ${r.t.toFixed(2)} s (${r.leg ?? r.phase})`);
    }
    assert.deepEqual([...new Set(problems)].slice(0, 12), []);
  });
}

test("Anlauf vom festen Boden aufs Eis: Laufschritte, Gleiten erst mit einem Fuß auf dem Eis, Gehtempo über die Kante, dann sanft schneller", () => {
  for (const fields of [1, 2, 3, 5]) {
    const { rows } = slideSeries(fields);
    const route = rows.filter((r) => r.phase === "Rutschen");
    // Gleitanteil 0, solange beide Füße (vorderster Punkt) auf dem Erdfeld sind (Feldkante bei x = 1,5)
    for (const r of route)
      if (Math.max(...r.feetX) < 1.5) assert.equal(r.slide, 0, `${fields} Felder: gleitet bei ${r.t.toFixed(2)} s, obwohl beide Füße auf der Erde sind`);
    // und erst, wenn die Körpermitte die Kante überschritten hat
    for (const r of route) if (r.x < 1.5) assert.equal(r.slide, 0, `${fields} Felder: gleitet vor der Feldkante (x = ${r.x.toFixed(2)})`);
    // auf dem Erdfeld Pfoten im Wechsel: beide Beine schwingen gegenläufig deutlich
    const onEarth = route.filter((r) => r.x < 1.45);
    const swing = (i: number) => Math.max(...onEarth.map((r) => Math.abs(r.values[`Bein ${i} vor`])));
    assert.ok(swing(0) > 0.12 && swing(1) > 0.12, `${fields} Felder: Laufschritte auf dem Erdfeld (${swing(0).toFixed(2)}, ${swing(1).toFixed(2)})`);
    assert.ok(onEarth.some((r) => r.values["Bein 0 vor"] * r.values["Bein 1 vor"] < -0.01), "Beine im Wechsel");
    // Geschwindigkeit über Grund: Gehtempo bis über die Kante, dann lang und gleichmäßig schneller, zuletzt sanft gebremst.
    // Zwischen dem Anfahren (0,5 s) und dem Beginn des Bremsens nie unter 95 % des Gehtempos und nie fallend (kein Stocken auf
    // dem Eis), höchstens 2,4 Felder/s und keine Beschleunigungsspitze (|dv/dt| höchstens 5 Felder/s²).
    const speed = route.map((r, i) => (i ? (r.x - route[i - 1].x) * 60 : 0));
    const peak = speed.indexOf(Math.max(...speed));
    const started = route.findIndex((r) => r.t - route[0].t >= 0.51);
    for (let i = started; i <= peak; i++) {
      assert.ok(speed[i] >= RUN_UP_SPEED * 0.95, `${fields} Felder: zu langsam bei ${(route[i].t - route[0].t).toFixed(2)} s (${speed[i].toFixed(2)} Felder/s)`);
      assert.ok(speed[i] >= speed[i - 1] - 1e-3, `${fields} Felder: Geschwindigkeit fällt vor dem Bremsen (${(route[i].t - route[0].t).toFixed(2)} s)`);
    }
    const edge = route.findIndex((r) => r.x >= 1.5);
    assert.ok(Math.abs(speed[edge] - RUN_UP_SPEED) < 0.1, `${fields} Felder: an der Kante im Gehtempo (${speed[edge].toFixed(2)})`);
    for (let i = 2; i < speed.length; i++) {
      const accel = Math.abs(speed[i] - speed[i - 1]) * 60;
      assert.ok(accel <= 5, `${fields} Felder: Beschleunigungsspitze ${accel.toFixed(1)} Felder/s² bei ${(route[i].t - route[0].t).toFixed(2)} s`);
    }
    assert.ok(speed[peak] <= 2.4, `${fields} Felder: höchstens 2,4 Felder/s (${speed[peak].toFixed(2)})`);
    if (fields >= 2) assert.ok(speed[peak] > 1.9, `${fields} Felder: auf dem Eis schneller als beim Gehen (${speed[peak].toFixed(2)})`);
    // Ankunft vor dem Ende der Bewegung, Stillstand am Ende
    assert.ok(Math.abs(speed[speed.length - 1]) < 0.01, "steht am Ende still");
  }
});

test("Rutschen startet auf dem Eis: vorsichtiger Anlauf mit Trippelschritten, dann Abstoßen und Gleiten; Tempo steigt stetig von 0", () => {
  for (const fields of [1, 2, 3, 5]) {
    for (const end of ["eis", "erde"] as const) {
      const { rows } = slideSeries(fields, { start: "eis", end });
      const route = rows.filter((r) => r.phase === "Rutschen");
      const label = `${fields} Felder bis ${end}`;
      // Fußanhebungen (ein Fuß mehr als 5 mm über dem Eis) zählen, bis das Gleiten beginnt
      const glide = route.findIndex((r) => r.slide > 0);
      assert.ok(glide > 0, `${label}: gleitet erst nach dem Trippeln`);
      const lifts: { foot: number; at: number }[] = [];
      const up = [false, false];
      route.forEach((r, i) =>
        r.lifted.forEach((clear, foot) => {
          const lifted = clear > 0.005;
          if (lifted && !up[foot]) lifts.push({ foot, at: i });
          up[foot] = lifted;
        }),
      );
      const before = lifts.filter((item) => item.at < glide);
      assert.ok(before.length >= 2, `${label}: mindestens zwei Trippelschritte vor dem Gleiten (${before.length})`);
      assert.ok(before.every((item, k) => !k || item.foot !== before[k - 1].foot), `${label}: Füße im Wechsel`);
      // Gleitanteil 0 während der ersten beiden Fußanhebungen
      for (let i = 0; i <= before[1].at + 10; i++) assert.equal(route[i].slide, 0, `${label}: gleitet schon beim Trippeln (Bild ${i})`);
      // auf dem Eis nie beide Füße in der Luft (die Bremsschritte auf festem Boden sind gewöhnliches Gehen)
      const onIce = route.filter((r) => end === "eis" || r.x < 1 + fields - 0.7);
      assert.ok(onIce.every((r) => Math.min(...r.lifted) <= 0.005), `${label}: beide Füße in der Luft`);
      // Geschwindigkeit: von 0 an stetig und monoton steigend bis zur Spitze, höchstens 5 Felder/s², höchstens 2,4 Felder/s
      const speed = route.map((r, i) => (i ? (r.x - route[i - 1].x) * 60 : 0));
      const peak = speed.indexOf(Math.max(...speed));
      for (let i = 1; i <= peak; i++) assert.ok(speed[i] >= speed[i - 1] - 1e-3, `${label}: Stocken bei Bild ${i}`);
      for (let i = 2; i < speed.length; i++) assert.ok(Math.abs(speed[i] - speed[i - 1]) * 60 <= 5, `${label}: Beschleunigung zu groß bei Bild ${i}`);
      assert.ok(speed[peak] <= (fields <= 1 ? 1.05 : 2.4), `${label}: Spitze ${speed[peak].toFixed(2)}`);
      // das Trippeln ist langsam (am Ende höchstens etwa Schritttempo), erst danach wird er schneller
      assert.ok(speed[glide] <= 0.8, `${label}: beim Trippeln langsam (${speed[glide].toFixed(2)})`);
      // Abstoßen: ein Fuß drückt nach hinten, bald nachdem das Gleiten beginnt
      const push = Math.min(...route.slice(glide, glide + 30).flatMap((r) => [r.values["Bein 0 vor"], r.values["Bein 1 vor"]]));
      assert.ok(push < -0.15, `${label}: stößt sich ab (${push.toFixed(2)})`);
    }
  }
});

test("Ende einer Rutschpartie je nach Endfeld: auf Eis wackelig mit Rudern und Trippeln, auf festem Boden Fast-Stolpern nach vorn", () => {
  const measure = (end: "eis" | "erde") => {
    const { rows } = slideSeries(3, { start: "eis", end });
    const route = rows.filter((r) => r.phase === "Rutschen");
    const tail = route.slice(-75);
    const after = rows.filter((r) => r.phase === "Stand danach");
    return {
      forward: Math.min(...tail.map((r) => r.values["Oberkörper nicken"])),
      paddle: Math.max(...tail.map((r) => Math.abs(r.values["Arm 0 vor"] - r.values["Arm 1 vor"]))),
      armsOut: Math.min(...after.map((r) => -r.values["Arm 0 seitlich"])),
    };
  };
  const ice = measure("eis"),
    ground = measure("erde");
  const text = `Eis: ${JSON.stringify(ice)}, Boden: ${JSON.stringify(ground)}`;
  assert.ok(ground.forward < -0.25, `auf festem Boden kippt er nach vorn (${text})`);
  assert.ok(ice.forward > ground.forward + 0.08, `auf dem Eis kein Stolpern nach vorn (${text})`);
  assert.ok(ice.paddle > ground.paddle + 0.2, `auf dem Eis rudert er mit beiden Armen gegeneinander (${text})`);
  assert.ok(ice.armsOut > 0.3, `auf dem Eis bleiben die Arme danach etwas abgespreizt (${text})`);
  assert.ok(ground.armsOut < 0.22, `auf festem Boden hängen die Arme danach in Ruhe (${text})`);
  // auf dem Eis setzt er im Stand ab und zu einen Fuß neu (Trippeln), auf festem Boden nicht
  const lifts = (end: "eis" | "erde") => {
    const { animation, nutrotto } = slideSeries(2, { start: "eis", end });
    let top = 0;
    for (let i = 0, t = 50; i < 400; i++, t += 1 / 60) {
      animation.update(1 / 60, t, 1);
      top = Math.max(top, ...nutrotto.legs.map((leg) => leg.position.y - 0.32));
    }
    return top;
  };
  assert.ok(lifts("eis") > 0.012, `Trippeln im Stand auf dem Eis (${lifts("eis").toFixed(3)})`);
  assert.ok(lifts("erde") < 0.006, `fester Stand auf dem Boden (nur groundFeet-Ausgleich, ${lifts("erde").toFixed(3)})`);
});

test("Drehen auf dem Eis: lange Dauer, zögern, vier kleine Schritte mit Pausen, höchstens etwa 2 rad/s, geduckt, Blick nach unten, kleine Schritte (Füße etwa 1 cm angehoben, versetzt)", () => {
  const { rows } = slideSeries(2, { start: "eis", end: "eis", turn: true });
  const turn = rows.filter((r) => r.phase === "Drehen");
  const seconds = turn.length / 60;
  assert.ok(seconds >= ICE_TURN_DURATION - 0.05 && ICE_TURN_DURATION >= 1.4, `Drehung auf dem Eis dauert ${seconds.toFixed(2)} s`);
  const yaw = turn.map((r) => r.values["Drehung"]);
  const total = Math.abs(yaw[yaw.length - 1] - yaw[0]);
  assert.ok(Math.abs(total - Math.PI / 2) < 1e-6, "Vierteldrehung");
  const rate = yaw.map((y, i) => (i ? Math.abs(y - yaw[i - 1]) * 60 : 0));
  const peak = Math.max(...rate);
  assert.ok(peak <= 2.3, `höchstens etwa 2 rad/s (${peak.toFixed(2)})`);
  // Zögern: im ersten Sechstel dreht er sich (fast) nicht
  assert.ok(Math.abs(yaw[Math.floor(turn.length / 6)] - yaw[0]) / total < 0.01, "zögert zuerst");
  // mehrere Teilschritte: deutliche Täler der Drehgeschwindigkeit zwischen den Schritten
  let slowdowns = 0;
  for (let i = 2; i < rate.length - 2; i++) if (rate[i] < rate[i - 1] && rate[i] <= rate[i + 1] && rate[i] < peak * 0.6) slowdowns++;
  assert.ok(slowdowns >= 3, `mindestens vier Teilschritte (${slowdowns} Pausen)`);
  // geduckt, Blick nach unten, Arme leicht aus, Füße kaum angehoben und nie beide in der Luft
  const restY = rows[rows.findIndex((r) => r.phase === "Drehen") - 1].values["Oberkörper Höhe"];
  assert.ok(Math.min(...turn.map((r) => r.values["Oberkörper Höhe"])) < restY - 0.04, "geduckt, Schwerpunkt tief");
  assert.ok(Math.min(...turn.slice(30, -30).map((r) => r.values["Kopf"])) < -0.05, `Blick nach unten ${Math.min(...turn.slice(30, -30).map((r) => r.values["Kopf"])).toFixed(3)}`);
  assert.ok(Math.min(...turn.slice(30, -30).map((r) => -r.values["Arm 0 seitlich"])) > 0.45, "Arme leicht ausgebreitet");
  const lift = Math.max(...turn.flatMap((r) => r.lifted));
  assert.ok(lift > 0.006 && lift < 0.015, `Füße etwa 1 cm angehoben (${lift.toFixed(4)})`);
  assert.equal(turn.filter((r) => Math.min(...r.lifted) > 0.005).length, 0, "nie beide Füße in der Luft");
});

test("Vom Eis auf festen Boden: auf der Erde kein Gleiten, Bremsschritte, genau auf der Feldmitte ohne Überschießen", () => {
  for (const fields of [1, 2, 3, 5]) {
    for (const start of ["eis", "erde"] as const) {
      if (start === "erde" && fields < 2) continue;
      const { rows } = slideSeries(fields, { start, end: "erde" });
      const route = rows.filter((r) => r.phase === "Rutschen");
      const target = 1 + fields,
        edge = target - 0.5;
      const label = `${fields} Felder ab ${start}`;
      for (const r of route) {
        assert.ok(r.x <= target + 1e-6, `${label}: schießt über die Feldmitte hinaus (x = ${r.x.toFixed(4)})`);
        if (r.x >= edge) assert.equal(r.slide, 0, `${label}: gleitet auf der Erde (x = ${r.x.toFixed(2)}, Anteil ${r.slide.toFixed(2)})`);
      }
      assert.ok(Math.abs(route[route.length - 1].x - target) < 1e-6, `${label}: endet genau auf der Feldmitte`);
      // auf der Erde: ein bis zwei Bremsschritte (Beine im Wechsel) und deutliches Abbremsen
      const onEarth = route.filter((r) => r.x >= edge);
      assert.ok(onEarth.some((r) => r.values["Bein 0 vor"] * r.values["Bein 1 vor"] < -0.004), `${label}: Bremsschritte im Wechsel`);
      const speed = route.map((r, i) => (i ? (r.x - route[i - 1].x) * 60 : 0));
      const atEdge = route.findIndex((r) => r.x >= edge);
      assert.ok(speed[atEdge] <= 3.2, `${label}: kommt nicht mit voller Fahrt an die Kante (${speed[atEdge].toFixed(2)})`);
      for (let i = atEdge + 1; i < speed.length; i++) assert.ok(speed[i] <= speed[i - 1] + 1e-3, `${label}: wird auf der Erde nicht schneller`);
      // Fast-Stolpern nach vorn
      assert.ok(Math.min(...onEarth.map((r) => r.values["Oberkörper nicken"])) < -0.2, `${label}: kippt beim Greifen nach vorn`);
    }
  }
});

/**
 * Gehen → Drehen → Gehen auf festem Boden, Bild für Bild (60 Bilder/s). `from` → `to` sind die Blickrichtungen (eine
 * Vierteldrehung links oder rechts). Je Bild: Knochenwinkel, Fußhöhe über dem Boden und Weltlage des tiefsten Punktes jedes Fußes.
 */
function turnSeries(from: 0 | 1 | 2 | 3, to: 0 | 1 | 2 | 3) {
  const nutrotto = buildNutrotto();
  const animation = new NutrottoAnimation(nutrotto, new Map(), new THREE.Group(), 0, 0, base({ status: "ready", direction: from }), false, () => {}, { isIce: () => false });
  const channels = channelsOf(nutrotto, true);
  type Row = { t: number; phase: string; yaw: number; values: Record<string, number>; clear: number[]; at: { x: number; z: number }[] };
  const rows: Row[] = [];
  const feet = () => {
    nutrotto.group.updateMatrixWorld(true);
    return nutrotto.legs.map((leg) => {
      let low = Infinity,
        at = { x: 0, z: 0 };
      leg.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.geometry.type !== "SphereGeometry") return;
        const m = o.matrixWorld.elements;
        const y = m[13] - Math.hypot(m[1], m[5], m[9]);
        if (y < low) {
          low = y;
          at = { x: m[12], z: m[14] };
        }
      });
      return { clear: low - GROUND, at };
    });
  };
  const DT60 = 1 / 60;
  let time = 0;
  const run = (phase: string, frames: number, untilIdle = false) => {
    for (let i = 0; i < (untilIdle ? 2000 : frames) && (!untilIdle || animation.isBusy); i++) {
      time += DT60;
      animation.update(DT60, time, 1);
      const f = feet();
      rows.push({
        t: time,
        phase,
        yaw: nutrotto.group.rotation.y,
        values: Object.fromEntries(Object.entries(channels).map(([k, fn]) => [k, fn()])),
        clear: f.map((item) => item.clear),
        at: f.map((item) => item.at),
      });
    }
  };
  let state = base({ status: "ready", direction: from });
  animation.observe(state);
  run("Stand", 40);
  state = base({ ...state, status: "running", x: 2 });
  animation.observe(state);
  run("Gehen", 0, true);
  run("Stand danach", 20);
  state = base({ ...state, direction: to });
  animation.observe(state);
  run("Drehen", 0, true);
  run("Stand nach Drehen", 20);
  state = base({ ...state, z: 2 });
  animation.observe(state);
  run("Gehen danach", 0, true);
  run("Stand am Ende", 30);
  return { rows, nutrotto, channels: Object.keys(channels) };
}
const TURNS: [string, 0 | 1 | 2 | 3, 0 | 1 | 2 | 3][] = [["rechts", 1, 2], ["links", 1, 0], ["rechts über 3 → 0", 3, 0], ["links über 0 → 3", 0, 3]];

for (const [name, from, to] of TURNS) {
  test(`Drehen auf festem Boden (${name}): Gehen → Drehen → Gehen stetig, ohne Sprung, ohne Zittern (auch Fußspitzen-Drehung)`, () => {
    const { rows, channels } = turnSeries(from, to);
    const turnFirst = rows.findIndex((r) => r.phase === "Drehen");
    const turnLast = rows.findLastIndex((r) => r.phase === "Drehen");
    const walkFirst = rows.findIndex((r) => r.phase === "Gehen");
    const walkLast = rows.findLastIndex((r) => r.phase === "Gehen");
    const againFirst = rows.findIndex((r) => r.phase === "Gehen danach");
    const problems: string[] = [];
    // „Kopf drehen“ enthält das Umschauen im Stand (blendet beim Losgehen aus), das gibt es schon lange; nur Kopf-Vorausdrehen unten prüfen
    for (const ch of channels.filter((c) => c !== "Kopf drehen")) {
      let v = rows.map((r) => r.values[ch]);
      // die Blickrichtung springt beim Umlauf 3 ↔ 0 um 2π (gleiche Ausrichtung): hier aufgerollt vergleichen
      if (ch === "Drehung") v = v.map((y) => y - 2 * Math.PI * Math.round((y - v[0]) / (2 * Math.PI)));
      for (const at of [walkFirst, walkLast + 1, turnFirst, turnFirst + 1, turnLast + 1, turnLast + 2, againFirst, againFirst + 1]) {
        const d = Math.abs(v[at] - v[at - 1]);
        if (d > 0.05 && ch !== "Drehung") problems.push(`${ch}: Sprung ${d.toFixed(3)} beim Übergang (${rows[at - 1].phase} → ${rows[at].phase})`);
      }
      // überall: gleiche Grenzen wie beim Rutschen (Lage je Bild höchstens 0,2, Ruck höchstens 0,11)
      for (let i = 2; i < rows.length; i++) {
        const d = Math.abs(v[i] - v[i - 1]);
        const a = Math.abs(v[i] - 2 * v[i - 1] + v[i - 2]);
        if (d > 0.2) problems.push(`${ch}: Änderung ${d.toFixed(3)} je Bild bei ${rows[i].t.toFixed(2)} s (${rows[i].phase})`);
        if (a > 0.11) problems.push(`${ch}: Ruck ${a.toFixed(3)} je Bild² bei ${rows[i].t.toFixed(2)} s (${rows[i].phase})`);
      }
      for (let i = turnLast + 2; i < againFirst - 1; i++)
        if (Math.abs(v[i] - v[i - 1]) > 0.02) problems.push(`${ch}: bewegt sich im Stand nach dem Drehen (${Math.abs(v[i] - v[i - 1]).toFixed(3)})`);
    }
    // Fußspitzen-Drehung läuft weich ein und aus: Ruck höchstens 0,08 und am Anfang und Ende der Drehung kein Anstoß
    for (const i of [0, 1]) {
      const v = rows.map((r) => r.values[`Fuß ${i} drehen`]);
      let worst = 0;
      for (let k = turnFirst; k <= turnLast + 2; k++) worst = Math.max(worst, Math.abs(v[k] - 2 * v[k - 1] + v[k - 2]));
      if (worst > 0.08) problems.push(`Fuß ${i} drehen: Ruck ${worst.toFixed(3)} je Bild² (Grenze 0,08)`);
    }
    assert.deepEqual([...new Set(problems)].slice(0, 12), []);
  });
}

test("Drehen auf festem Boden: tapsende Pfoten im Wechsel, nie beide in der Luft, stehender Fuß rutscht nicht, nie unter dem Boden", () => {
  for (const [name, from, to] of TURNS) {
    const { rows } = turnSeries(from, to);
    const turn = rows.filter((r) => r.phase === "Drehen");
    const yaw = turn.map((r) => r.yaw);
    const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
    const total = wrap(yaw[yaw.length - 1] - yaw[0]);
    assert.ok(Math.abs(Math.abs(total) - Math.PI / 2) < 0.02, `${name}: Vierteldrehung (${total.toFixed(3)})`);
    const lifts = [0, 1].map((i) => {
      let n = 0;
      turn.forEach((r, k) => {
        if (r.clear[i] > 0.005 && (k === 0 || turn[k - 1].clear[i] <= 0.005)) n++;
      });
      return n;
    });
    assert.ok(lifts[0] + lifts[1] >= 2, `${name}: mindestens zwei Fußanhebungen (${lifts})`);
    assert.ok(lifts[0] >= 1 && lifts[1] >= 1, `${name}: beide Pfoten treten (${lifts})`);
    assert.ok(lifts[0] + lifts[1] <= 6, `${name}: nur kleine Tapser, kein Gezappel (${lifts})`);
    assert.ok(Math.max(...turn.flatMap((r) => r.clear)) < 0.05, `${name}: Tapser bleiben klein`);
    for (const r of rows) {
      assert.ok(Math.min(...r.clear) > -0.002, `${name}: Fuß unter dem Boden bei ${r.t.toFixed(2)} s (${r.phase})`);
      if (r.phase === "Drehen") assert.ok(Math.min(...r.clear) <= 0.005, `${name}: beide Füße in der Luft bei ${r.t.toFixed(2)} s`);
    }
    // Ein stehender Fuß (unter 4 mm angehoben) bleibt in Weltkoordinaten fest: je zusammenhängender Standphase höchstens 3 mm
    for (const i of [0, 1]) {
      let anchor: { x: number; z: number } | undefined;
      let worst = 0;
      rows.forEach((r) => {
        const standing = r.clear[i] < 0.004 && r.phase !== "Gehen" && r.phase !== "Gehen danach";
        if (!standing) {
          anchor = undefined;
          return;
        }
        anchor ??= r.at[i];
        worst = Math.max(worst, Math.hypot(r.at[i].x - anchor.x, r.at[i].z - anchor.z));
      });
      assert.ok(worst < 0.003, `${name}: Fuß ${i} rutscht im Stehen um ${(worst * 1000).toFixed(1)} mm`);
    }
    const sign = Math.sign(total);
    assert.ok(turn.some((r) => sign * r.values["Kopf drehen"] > 0.1), `${name}: Kopf dreht voraus`);
    assert.ok(turn.some((r) => sign * r.values["Oberkörper drehen"] > 0.05), `${name}: Oberkörper dreht voraus`);
    const rest = rows[0].values;
    assert.ok(Math.min(...turn.map((r) => r.values["Oberkörper Höhe"])) > rest["Oberkörper Höhe"] - 0.012, `${name}: nicht geduckt`);
    assert.ok(Math.max(...turn.map((r) => Math.abs(r.values["Arm 0 seitlich"] - rest["Arm 0 seitlich"]))) < 0.08, `${name}: keine Balancier-Arme`);
    assert.ok(turn.some((r) => Math.abs(r.values["Schwanz 0"] - turn[0].values["Schwanz 0"]) > 0.1), `${name}: Schwanz schwingt mit`);
  }
});

test("Drehen auf festem Boden: der Schwanz bleibt beim Nachschwingen eine weiche Kurve (größter Knickwinkel benachbarter Segmente wächst höchstens um 0,05 rad gegenüber der Ruhe)", () => {
  for (const [name, from, to] of TURNS) {
    const nutrotto = buildNutrotto();
    const animation = new NutrottoAnimation(nutrotto, new Map(), new THREE.Group(), 0, 0, base({ status: "ready", direction: from }), false, () => {}, { isIce: () => false });
    // Richtung der Segmente (Gelenk → nächstes Gelenk, das letzte bis zur Spitze) in Weltkoordinaten
    const bends = () => {
      nutrotto.group.updateMatrixWorld(true);
      const points = nutrotto.tail.map((t) => t.joint.getWorldPosition(new THREE.Vector3()));
      points.push(new THREE.Vector3(0, 0, 0.15).applyMatrix4(nutrotto.tail[nutrotto.tail.length - 1].joint.matrixWorld));
      const dirs = points.slice(1).map((p, i) => p.clone().sub(points[i]).normalize());
      return dirs.slice(1).map((d, i) => Math.acos(Math.min(1, d.dot(dirs[i]))));
    };
    let time = 0;
    const step = (n: number, each?: () => void) => {
      for (let i = 0; i < n; i++) {
        time += 1 / 60;
        animation.update(1 / 60, time, 1);
        each?.();
      }
    };
    step(30);
    const rest = Math.max(...bends());
    animation.observe(base({ direction: to }));
    let worst = 0,
      swing = 0;
    const yaw0 = nutrotto.tail[0].joint.rotation.y;
    step(1);
    while (animation.isBusy)
      step(1, () => {
        worst = Math.max(worst, ...bends());
        swing = Math.max(swing, Math.abs(nutrotto.tail[0].joint.rotation.y - yaw0));
      });
    assert.ok(worst <= rest + 0.05, `${name}: größter Knick ${worst.toFixed(3)} rad, in Ruhe ${rest.toFixed(3)} rad`);
    assert.ok(swing > 0.15, `${name}: der Schwanz schwingt nach (${swing.toFixed(2)} rad)`);
  }
});

test("Drehen auf festem Boden: bei reduzierter Bewegung dreht er sofort, ohne Tapser", () => {
  const nutrotto = buildNutrotto();
  const animation = new NutrottoAnimation(nutrotto, new Map(), new THREE.Group(), 0, 0, base({ status: "ready", direction: 1 }), true, () => {}, { isIce: () => false });
  animation.observe(base({ direction: 2 }));
  assert.equal(animation.isBusy, false);
  animation.update(1 / 60, 1, 1);
  const yaw = nutrotto.group.rotation.y;
  animation.update(1 / 60, 2, 1);
  assert.equal(nutrotto.group.rotation.y, yaw);
  nutrotto.legs.forEach((leg) => assert.ok(Math.abs(leg.position.y - 0.32) < 0.01 && Math.abs(leg.position.z - 0.035) < 1e-9 && Math.abs(leg.rotation.y) < 1e-9));
});

test("Drehen auf dem Eis läuft weiter über den Eis-Pfad (nicht über die Bodendrehung): keine Fußverschiebung, kein Vorausdrehen des Oberkörpers", () => {
  const { rows } = slideSeries(2, { start: "eis", end: "eis", turn: true });
  const turn = rows.filter((r) => r.phase === "Drehen");
  assert.ok(turn.length > 20);
  for (const r of turn) {
    assert.equal(r.values["Oberkörper drehen"], 0);
    assert.equal(r.values["Fuß 0 Lage x"], -0.16);
    assert.equal(r.values["Fuß 1 Lage x"], 0.16);
    assert.equal(r.values["Fuß 0 Lage z"], 0.035);
  }
});

test("Vorsichtiger Einzelschritt aufs Eis (dahinter ein Hindernis): erst Schritt, dann Halt wie auf dem Eis", () => {
  const { rows } = slideSeries(1);
  const route = rows.filter((r) => r.phase === "Rutschen");
  const arrive = route.findIndex((r) => r.x >= 2 - 1e-4);
  assert.ok(arrive > 0 && route[arrive].t - route[0].t > 0.55, `kommt behutsam an (nach ${(route[arrive].t - route[0].t).toFixed(2)} s)`);
  const speed = route.map((r, i) => (i ? (r.x - route[i - 1].x) * 60 : 0));
  assert.ok(Math.max(...speed) < 2.4, `nicht schneller als gewöhnliches Gehen (${Math.max(...speed).toFixed(2)})`);
  assert.ok(Math.min(...route.slice(-30).map((r) => r.values["Oberkörper nicken"])) > -0.25, "kein Stolpern nach vorn");
});

test("Rutschen: lange Strecken zeigen mehr Tollpatschigkeit (Missgeschick mit Ausrutschen eines Fußes) als kurze", () => {
  const peaks = (fields: number) => {
    const { rows } = slideSeries(fields, { start: "eis" });
    const sliding = rows.filter((r) => r.phase === "Rutschen");
    return {
      foot: Math.max(...sliding.map((r) => Math.max(r.values["Bein 0 vor"], r.values["Bein 1 vor"]))),
      back: Math.max(...sliding.map((r) => r.values["Oberkörper nicken"])),
    };
  };
  const long = peaks(5),
    short = peaks(2);
  const text = `5 Felder: Fuß ${long.foot.toFixed(2)}, nach hinten ${long.back.toFixed(2)}; 2 Felder: ${short.foot.toFixed(2)}, ${short.back.toFixed(2)}`;
  assert.ok(long.foot > 0.4 && long.foot > short.foot + 0.1, `auf langen Strecken rutscht ein Fuß deutlich weiter weg (${text})`);
  assert.ok(long.back > short.back + 0.05, `auf langen Strecken kippt er deutlicher nach hinten (${text})`);
});

test("Rutschen bei reduzierter Bewegung: sofort am Ziel, keine Schlittschuh-Pose, kein Wackeln auf dem Eis", () => {
  const { rows, nutrotto } = slideSeries(4, { reduced: true });
  assert.ok(Math.abs(nutrotto.group.position.x - 5) < 1e-6, "sofort auf dem Zielfeld");
  assert.equal(rows.filter((r) => r.phase === "Rutschen").length, 0, "keine Bewegung abzuspielen");
  for (const r of rows) {
    assert.ok(Math.abs(r.values["Arm 0 seitlich"] + 0.18) < 0.03, "Arme hängen in Ruhe");
    assert.ok(Math.abs(r.values["Fuß 0 Höhe"] - 0.32) < 0.03 && r.slide === 0, "kein Trippeln, keine Gleit-Haltung");
  }
});

// ------------------------------------------------------------------------------------------------ Jubel an der Fahne

/** Nutrotto kommt an (Erfolg) und jubelt; je Bild (60/s) alle Knochenwinkel, Höhe der Figur und Bodenfreiheit der Füße. */
function cheerSeries(reduced: boolean, seconds: number) {
  const nutrotto = buildNutrotto();
  const animation = new NutrottoAnimation(nutrotto, new Map(), new THREE.Group(), 0, 0, base({ status: "ready" }), reduced, () => {}, { isIce: () => false });
  const channels: Record<string, () => number> = { ...channelsOf(nutrotto, true), "Figur Höhe": () => nutrotto.group.position.y };
  const lowest = () => {
    nutrotto.group.updateMatrixWorld(true);
    return Math.min(
      ...nutrotto.legs.map((leg) => {
        let low = Infinity;
        leg.traverse((o) => {
          if (!(o instanceof THREE.Mesh) || o.geometry.type !== "SphereGeometry") return;
          const m = o.matrixWorld.elements;
          low = Math.min(low, m[13] - Math.hypot(m[1], m[5], m[9]));
        });
        return low;
      }),
    );
  };
  const rows: { t: number; values: Record<string, number>; clear: number }[] = [];
  const DT60 = 1 / 60;
  let time = 0;
  // erst ruhig stehen, dann Erfolg melden (wie am Ende eines Programms)
  for (let i = 0; i < 30; i++) animation.update(DT60, (time += DT60), 1);
  animation.observe(base({ status: "success" }));
  const arrive = time;
  for (let i = 0; i < seconds * 60; i++) {
    animation.update(DT60, (time += DT60), 1);
    rows.push({ t: time - arrive, values: Object.fromEntries(Object.entries(channels).map(([k, f]) => [k, f()])), clear: lowest() - GROUND });
  }
  return { rows, nutrotto, animation, time };
}

test("Jubel: Kanäle stetig, an Anfang und Ende genau 0, ab dem Ende Ruhe bis zum nächsten kleinen Freuen", () => {
  const keys = Object.keys(cheerPose(0)) as (keyof ReturnType<typeof cheerPose>)[];
  for (const key of keys) assert.equal(cheerPose(0)[key], 0, key);
  let previous = cheerPose(0);
  for (let t = 0.001; t < CHEER_AGAIN + 3 * CHEER_PERIOD; t += 0.001) {
    const pose = cheerPose(t);
    for (const key of keys) {
      // Höhe höchstens 1,5 mm je Millisekunde (Absprung), Winkel höchstens 0,03 rad je Millisekunde
      const limit = key === "lift" || key === "drop" || key === "legTuck" ? 0.0015 : 0.03;
      assert.ok(Math.abs(pose[key] - previous[key]) <= limit, `${key} springt bei ${t.toFixed(3)} s`);
    }
    if ((t >= CHEER_DURATION && t < CHEER_AGAIN) || (t >= CHEER_AGAIN && (t - CHEER_AGAIN) % CHEER_PERIOD >= CHEER_SMALL))
      for (const key of keys) assert.equal(pose[key], 0, `${key} bei ${t.toFixed(3)} s nicht in Ruhe`);
    if (t >= CHEER_DURATION) assert.equal(pose.lift, 0, "nach dem großen Jubel keine Hüpfer mehr");
    previous = pose;
  }
  // zwei Hüpfer, Arme hoch, Schwanz wackelt
  const samples = Array.from({ length: 2400 }, (_, i) => cheerPose(i / 1000));
  const peaks = samples.filter((p, i) => i > 0 && i < samples.length - 1 && p.lift > samples[i - 1].lift && p.lift >= samples[i + 1].lift && p.lift > 0.05);
  assert.equal(peaks.length, 2, "zwei Hüpfer");
  assert.ok(Math.max(...samples.map((p) => p.armUp)) > 2.3, "Arme hochgerissen");
  assert.ok(Math.max(...samples.map((p) => Math.abs(p.tailWag))) > 0.25, "Schwanzwackeln");
  // bei reduzierter Bewegung: Ruhe
  for (let t = 0; t < 10; t += 0.05) for (const key of keys) assert.equal(cheerPose(t, true)[key], 0, key);
});

test("Jubel in der Animation: stetig, Füße nie unter dem Boden, Hüpfer in der Luft, endet genau in der Ruhe-Pose", () => {
  const { rows, nutrotto, time } = cheerSeries(false, CHEER_DURATION + 1);
  for (let i = 1; i < rows.length; i++)
    for (const [key, value] of Object.entries(rows[i].values)) {
      const jump = Math.abs(value - rows[i - 1].values[key]);
      const limit = key.includes("Höhe") || key.includes("Lage") ? 0.03 : 0.5;
      assert.ok(jump <= limit, `${key} springt bei ${rows[i].t.toFixed(2)} s um ${jump.toFixed(3)}`);
    }
  for (const row of rows) assert.ok(row.clear >= -0.002, `Fuß ${(row.clear * 1000).toFixed(1)} mm unter dem Boden bei ${row.t.toFixed(2)} s`);
  assert.ok(Math.max(...rows.map((r) => r.clear)) > 0.07, `die Füße verlassen beim Hüpfen den Boden (${Math.max(...rows.map((r) => r.clear))})`);
  // nach dem Jubel: dieselbe Pose wie ein gleich lange ruhig stehender Nutrotto ohne Erfolg
  const calm = buildNutrotto();
  const reference = new NutrottoAnimation(calm, new Map(), new THREE.Group(), 0, 0, base({ status: "ready" }), false, () => {}, { isIce: () => false });
  reference.observe(base());
  for (let t = 0; t <= time + 1e-9; t += 1 / 60) reference.update(1 / 60, t, 1);
  reference.update(0, time, 1);
  const mine: Record<string, () => number> = { ...channelsOf(nutrotto, true), "Figur Höhe": () => nutrotto.group.position.y };
  const theirs: Record<string, () => number> = { ...channelsOf(calm, true), "Figur Höhe": () => calm.group.position.y };
  for (const key of Object.keys(mine)) assert.ok(Math.abs(mine[key]() - theirs[key]()) < 1e-6, `${key} nach dem Jubel nicht in Ruhe`);
});

test("Jubel bei reduzierter Bewegung: keine Hüpfer, Nutrotto steht still", () => {
  const { rows } = cheerSeries(true, CHEER_DURATION);
  const heights = rows.map((r) => r.values["Figur Höhe"]);
  assert.ok(Math.max(...heights) - Math.min(...heights) < 1e-9, "die Figur bleibt auf der Stelle");
  for (const row of rows) assert.ok(row.clear >= -0.002);
});

// ------------------------------------------------------------------------------------------------ Zähne und Halstuch

for (const face of FACE_IDS.filter((f) => f !== "current")) {
  test(`Gesicht ${face.toUpperCase()}: Rübe fressen, Nest, Eis, Drehen und Karotte ziehen laufen durch (Halstuch-Abstand wird mitgemessen)`, { timeout: 300_000 }, () => {
    const trail = (...p: [number, number][]) => p.map(([x, z]) => ({ x, z }));
    const t = task({
      world: ["~~~~~~~~~~~", "~.........~", "~~~~~~~.~~~", "~~~~~~~~~~~"],
      babies: [{ number: 1, position: { x: 2, z: 1 } }],
      nest: { x: 4, z: 1 },
      turnips: [{ id: "t", position: { x: 7, z: 2 }, gate: { x: 8, z: 1 } }],
    });
    const h = harness(t, "a", new Map(), [], face);
    play(h, [
      { x: 1, z: 1, direction: 1 },
      ...turns(1, 0), ...turns(0, 2), ...turns(2, 1),
      { x: 2, z: 1, trail: trail([1, 1], [2, 1]) },
      { back: [1] },
      { x: 4, z: 1, trail: trail([2, 1], [3, 1], [4, 1]) },
      { back: [], inNest: [1] },
      { x: 7, z: 1, trail: trail([4, 1], [5, 1], [7, 1]) },
      ...turns(1, 2),
      { x: 7, z: 2, trail: trail([7, 1], [7, 2]) },
      { eaten: ["t"] },
    ] as Partial<WorldState>[], `Gesicht ${face}`, () => [], () => true);
    const ice = harness(task({ world: ["~~~~~~~~", "~.iii#~~", "~~~~~~~~"] }), "a", new Map(), [], face);
    play(ice, [{ x: 1, z: 1, direction: 1 }, { x: 4, z: 1, trail: trail([1, 1], [2, 1], [3, 1], [4, 1]) }, ...turns(1, 2)] as Partial<WorldState>[], `Eis ${face}`, () => [], () => true);
    const carrot = variantOf(ASSETS.carrot as AnyAsset, "a").build(createKit(), {});
    const field = task({ world: ["~~~~~", "~...~", "~...~", "~...~", "~~~~~"], carrots: [{ x: 2, z: 2 }] });
    carrot.group.position.set(0, 0, 0);
    const ground = harness(field, "a", new Map([["2,2", carrot.group]]), [carrot.hole], face);
    play(ground, [{ x: 1, z: 2, direction: 1 }, { x: 2, z: 2 }, { collected: ["2,2"] }, ...turns(1, 2), { x: 2, z: 3 }] as Partial<WorldState>[], `Karotte ${face}`, () => [], () => true);
  });
}

test("Zähne und Schnauze durchdringen das Halstuch nie: alle Gesichter, Kopfneigung, Drehung und Seitenneigung im ganzen Bereich", () => {
  for (const face of FACE_IDS) {
    const rig = buildNutrotto(face);
    const probe = probeOf(rig);
    assert.ok(probe.points.length > 40, `${face}: Schnauzenpunkte vorhanden`);
    let worst = Infinity, lowest = 0, where = "";
    for (const yaw of [-0.6, -0.3, 0, 0.3, 0.6])
      for (const roll of [-0.25, 0, 0.25]) {
        let previous: number | undefined;
        for (let pitch = 0.5; pitch >= -1.3; pitch -= 0.02) {
          rig.head.rotation.set(pitch, yaw, roll);
          keepSnoutClear(rig.head);
          const clear = measureScarf(rig);
          if (clear < worst) { worst = clear; where = `Neigung ${pitch.toFixed(2)}, Drehung ${yaw}, Rollen ${roll}`; }
          if (yaw === 0 && roll === 0) lowest = Math.min(lowest, rig.head.rotation.x);
          // stetig: die begrenzte Neigung springt nie
          if (previous !== undefined) assert.ok(Math.abs(rig.head.rotation.x - previous) < 0.06, `${face}: Neigung springt bei ${pitch.toFixed(2)} (${yaw}, ${roll})`);
          previous = rig.head.rotation.x;
        }
      }
    assert.ok(worst > 0, `${face}: Abstand zum Halstuch ${(worst * 1000).toFixed(1)} mm bei ${where}`);
    if (face !== "current") assert.ok(lowest < -0.2, `${face}: der Kopf darf sich merklich senken (bis ${lowest.toFixed(2)} rad)`);
  }
});

test("Zähne und Schnauze durchdringen das Halstuch in keiner Animation dieser Datei (je Gesicht und Bewegungsart, Abstand > 0)", () => {
  assert.ok(scarfSeen.frames > 3000, `Bilder gemessen: ${scarfSeen.frames}`);
  const rows = [...scarfWatch.entries()].sort((a, b) => a[1] - b[1]);
  assert.ok(rows.some(([key]) => key.startsWith(DEFAULT_FACE)) && rows.some(([key]) => key.startsWith("b")), "mehrere Gesichter gemessen");
  const bad = rows.filter(([, clear]) => !(clear > 0));
  assert.deepEqual(bad.map(([key, clear]) => `${key}: ${(clear * 1000).toFixed(1)} mm`), []);
  if (process.env.DEBUG_SCARF) console.log(rows.slice(0, 12).map(([k, c]) => `${k}: ${(c * 1000).toFixed(1)} mm`).join("\n"), "tiefster Kopf", scarfSeen.lowestHead.toFixed(2), "größte Drehung", scarfSeen.widestYaw.toFixed(2));
});

// ------------------------------------------------------------------------------------------------ Höhen im Garten
// Hüpfer hinunter, Klettern über die Rampe, Hinabgehen, Anstoßen, Zögern: stetig, Füße nie unter dem Boden, nichts durchdringt
// Rampe und Ranken (außer den Pfoten beim Greifen), und das Tor ohne Rampe kippt wie bisher.

import { RAMP_TIP, rampHeight } from "../../src/ui/course/gardenAssets/stonegate.ts";
import { HOP_DURATION } from "../../src/ui/course/nutrottoHop.ts";
import { STEP_HEIGHT } from "../../src/course/heights.ts";

const hoehenTask = (world: string[], heights: number[][], extra: Partial<Task> = {}) => task({ world, heights, ...extra });
const levelIn = (t: Task, x: number, z: number) => (t.heights?.[z]?.[x] ?? 0) * STEP_HEIGHT;

/** Tiefster Punkt jedes Fußes (Kugelhüllen) in Weltkoordinaten der Szene samt Ort. */
function feetOf(h: Harness) {
  h.root.updateMatrixWorld(true);
  return h.nutrotto.legs.map((leg) => {
    let low = Infinity, x = 0, z = 0;
    leg.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || object.geometry.type !== "SphereGeometry") return;
      const m = object.matrixWorld.elements;
      const bottom = m[13] - Math.hypot(m[1], m[5], m[9]);
      if (bottom < low) [low, x, z] = [bottom, m[12], m[14]];
    });
    return { low, x, z };
  });
}

/** Spielt Zustände ab und prüft jedes Bild: Füße über dem Boden, Stetigkeit. `ground(x, z)`: Bodenhöhe in Feldkoordinaten. */
function heightRun(h: Harness, _t: Task, steps: Partial<WorldState>[], ground: (x: number, z: number, h: Harness) => number, label: string) {
  const problems: string[] = [];
  let previous: { pos: THREE.Vector3; rot: number[] } | undefined;
  const joints = () => [h.nutrotto.body.rotation.x, h.nutrotto.head.rotation.x, h.nutrotto.head.rotation.y, ...h.nutrotto.legs.map((l) => l.rotation.x), ...h.nutrotto.arms.map((a) => a.rotation.x), h.nutrotto.group.rotation.x];
  h.hook = (frame) => {
    const feet = feetOf(h);
    for (const foot of feet) {
      const surface = GROUND + ground(foot.x + h.offset.x, foot.z + h.offset.z, h);
      if (foot.low < surface - 0.014) problems.push(`${label}: Fuß ${(surface - foot.low).toFixed(3)} unter dem Boden bei (${foot.x.toFixed(2)}, ${foot.z.toFixed(2)}) in ${frame.motion?.kind ?? "Ruhe"} ${(frame.motion?.progress ?? 0).toFixed(2)}`);
    }
    const pos = h.nutrotto.group.position.clone();
    const rot = joints();
    if (previous && frame.motion) {
      if (pos.distanceTo(previous.pos) > 0.13) problems.push(`${label}: Sprung ${pos.distanceTo(previous.pos).toFixed(3)} in ${frame.motion.kind} ${frame.motion.progress.toFixed(2)}`);
      rot.forEach((value, i) => {
        if (Math.abs(value - previous!.rot[i]) > 0.45) problems.push(`${label}: Gelenk ${i} springt um ${(value - previous!.rot[i]).toFixed(2)} in ${frame.motion!.kind} ${frame.motion!.progress.toFixed(2)}`);
      });
    }
    previous = { pos, rot };
  };
  play(h, steps, label, () => [], () => true);
  h.hook = undefined;
  return problems;
}

test("Hüpfer hinunter: stetig, Füße nie unter dem Boden, Landung genau eine Stufe tiefer", () => {
  const t = hoehenTask(["~~~~~", "~...~", "~~~~~"], [[0, 0, 0, 0, 0], [0, 1, 0, 0, 0], [0, 0, 0, 0, 0]]);
  for (const variant of ["a", "b", "c"] as VariantId[]) {
    const h = harness(t, variant);
    const ground = (x: number, z: number) => levelIn(t, Math.round(x), Math.round(z));
    const problems = heightRun(h, t, [{ x: 1, z: 1, direction: 1 }, { x: 2, z: 1, trail: [{ x: 1, z: 1 }, { x: 2, z: 1 }], trailKinds: ["hop"] } as never, { x: 3, z: 1, trail: [{ x: 2, z: 1 }, { x: 3, z: 1 }], trailKinds: ["walk"] } as never], ground, `Hüpfer ${variant}`);
    assert.deepEqual(problems.slice(0, 8), []);
    assert.ok(Math.abs(h.nutrotto.group.position.y - 0.115) < 0.01, "nach dem Hüpfen steht er auf der tieferen Ebene");
  }
});

test("Hüpfer: Dauer, Flug in einer Parabel über der Kante, kein Eintauchen in den Sockel (Körper über der Oberkante der höheren Ebene, bis er über die Kante ist)", () => {
  const t = hoehenTask(["~~~~~", "~...~", "~~~~~"], [[0, 0, 0, 0, 0], [0, 1, 0, 0, 0], [0, 0, 0, 0, 0]]);
  const h = harness(t, "a");
  const sockel = new THREE.Mesh(new THREE.BoxGeometry(1, 3, 1), new THREE.MeshStandardMaterial());
  // Sockel des Feldes (1,1): Oberkante auf der Höhe seiner Ebene, Mitte bei Feld 1 − Versatz
  sockel.position.set(1 - h.offset.x, STEP_HEIGHT + GROUND - 1.5, 1 - h.offset.z);
  const root = h.root;
  root.add(sockel);
  const worst: string[] = [];
  h.hook = (frame) => {
    if (frame.motion?.kind !== "hop") return;
    root.updateMatrixWorld(true);
    const body = bodiesOf(h.nutrotto.group, (mesh) => mesh.geometry.type === "TubeGeometry");
    const hit = worstOverlap(body, bodiesOf(sockel), 0.03);
    if (hit) worst.push(`${frame.motion.progress.toFixed(2)}: ${hit.a} (${hit.depth.toFixed(3)})`);
    if (process.env.DEBUG_HOP && hit) console.log(frame.motion.progress.toFixed(2), 'körper', h.nutrotto.group.position.toArray().map((n) => n.toFixed(2)).join(','), h.nutrotto.tail.map(({ joint }) => joint.getWorldPosition(new THREE.Vector3()).toArray().map((n) => n.toFixed(2)).join(',')).join(' | '), 'at', hit.at.toArray().map((n) => n.toFixed(2)).join(','), 'sockel x', (1 - h.offset.x - 0.5).toFixed(2), (1 - h.offset.x + 0.5).toFixed(2), 'top', (STEP_HEIGHT + GROUND).toFixed(3));
  };
  play(h, [{ x: 1, z: 1, direction: 1 }, { x: 2, z: 1, trail: [{ x: 1, z: 1 }, { x: 2, z: 1 }], trailKinds: ["hop"] } as never], "Hüpfer-Sockel", () => [], () => true);
  assert.deepEqual(worst.slice(0, 5), []);
  assert.ok(HOP_DURATION > 1.2 && HOP_DURATION < 2.4);
});

test("Rampe: hinauf klettern und hinunter gehen stetig, Füße auf der Platte, Körper und Ranken durchdringen sich nicht (nur die Pfoten greifen)", () => {
  const world = ["~~~~~~", "~~r~~~", "~....~", "~~~~~~"];
  const heights = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 1, 1, 0], [0, 0, 0, 0, 0, 0]];
  const t = hoehenTask(world, heights, { turnips: [{ id: "r", position: { x: 2, z: 1 }, gate: { x: 2, z: 2 } }] as never });
  for (const variant of ["a", "b", "c"] as VariantId[]) {
    const h = harness(t, variant);
    const gate = h.things.group.getObjectByName("stone-gate")!;
    const plate = (point: THREE.Vector3) => point;
    void plate;
    const ground = (x: number, z: number) => {
      const tx = Math.round(x), tz = Math.round(z);
      if (tx === 2 && tz === 2) {
        const s = x - 2;
        return levelIn(t, 2, 2) + (s >= -0.5 && s <= 0.5 ? rampHeight(s) : 0);
      }
      return levelIn(t, tx, tz);
    };
    const hits: string[] = [];
    const base = h.hook;
    void base;
    const trail = (...p: [number, number][]) => p.map(([x, z]) => ({ x, z }));
    const problems = heightRun(h, t, [
      { x: 1, z: 2, direction: 1 },
      { eaten: ["r"] },
      { x: 2, z: 2, trail: trail([1, 2], [2, 2]), trailKinds: ["walk"] } as never,
      { x: 3, z: 2, trail: trail([2, 2], [3, 2]), trailKinds: ["ramp"] } as never,
      ...turns(1, 3),
      { x: 2, z: 2, trail: trail([3, 2], [2, 2]), trailKinds: ["ramp"] } as never,
      { x: 1, z: 2, trail: trail([2, 2], [1, 2]), trailKinds: ["walk"] } as never,
    ], ground, `Rampe ${variant}`);
    // Durchdringung: Körper (ohne Arme) gegen Platte und Ranken
    const frames: string[] = [];
    h.hook = (frame) => {
      if (!frame.state.eaten?.includes("r")) return;
      gate.updateMatrixWorld(true);
      const parts = bodiesOf(gate, (mesh) => mesh.parent?.name === "gate-post" || mesh.name === "tail-skin" || mesh.parent?.name === "rope-coil" || mesh.parent?.name === "rope");
      const body = bodiesOf(h.nutrotto.group, (mesh) => mesh.name === "Arm" || mesh.geometry.type === "TubeGeometry" || mesh.name === "Schwanz");
      const hit = worstOverlap(body, parts, 0.02);
      if (hit) frames.push(`${hit.a} ↔ ${hit.b} (${hit.depth.toFixed(3)}) ${frame.motion?.kind ?? ""} ${(frame.motion?.progress ?? 0).toFixed(2)}`);
    };
    void hits;
    play(h, [
      { x: 1, z: 2, direction: 1, eaten: ["r"] },
      { x: 2, z: 2, trail: trail([1, 2], [2, 2]), trailKinds: ["walk"] } as never,
      { x: 3, z: 2, trail: trail([2, 2], [3, 2]), trailKinds: ["ramp"] } as never,
    ], `Rampe-Durchdringung ${variant}`, () => [], () => true);
    assert.deepEqual(problems.slice(0, 6), []);
    assert.deepEqual(frames.slice(0, 6), []);
  }
});

test("Anstoßen an der Wand und Zögern an der zu tiefen Kante: stetig, er bleibt auf seinem Feld und am Ende in Ruhe", () => {
  const t = hoehenTask(["~~~~~", "~...~", "~~~~~"], [[0, 0, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 0, 0]]);
  for (const code of ["height_wall", "ramp_side", "too_deep"]) {
    const h = harness(t, "a");
    const ground = (x: number, z: number) => levelIn(t, Math.round(x), Math.round(z));
    const problems: string[] = [];
    const start = base({ x: 1, z: 1, direction: 1, status: "ready" });
    h.animation.observe(start);
    h.animation.update(0, 0, 1);
    h.animation.observe({ ...start, status: "error", error: { code, message: "" } } as never);
    let previous: THREE.Vector3 | undefined;
    for (let i = 0; i < 400 && h.animation.isBusy; i++) {
      h.animation.update(DT, i * DT, 1);
      h.things.update(h.animation.frame, 1, i * DT);
      const pos = h.nutrotto.group.position;
      if (previous && pos.distanceTo(previous) > 0.1) problems.push(`${code}: Sprung ${pos.distanceTo(previous).toFixed(3)}`);
      previous = pos.clone();
      for (const foot of feetOf(h)) if (foot.low < GROUND + ground(foot.x + h.offset.x, foot.z + h.offset.z) - 0.014) problems.push(`${code}: Fuß unter dem Boden`);
      assert.ok(Math.abs(pos.x - (1 - h.offset.x)) < 0.4, "bleibt auf seinem Feld");
    }
    assert.ok(!h.animation.isBusy, `${code}: endet`);
    assert.deepEqual(problems.slice(0, 5), []);
    assert.ok(Math.abs(h.nutrotto.group.position.x - (1 - h.offset.x)) < 1e-3 && Math.abs(h.nutrotto.group.position.z - (1 - h.offset.z)) < 1e-3, `${code}: zurück in der Mitte`);
  }
});

test("Steintor ohne Rampe kippt wie bisher flach (90 Grad, am Rand des Feldes), mit Rampe lehnt es an der Wand (Oberkante auf der Wandkante)", () => {
  const flat = task({ world: ["~~~~~", "~r~~~", "~...~", "~~~~~"], turnips: [{ id: "r", position: { x: 1, z: 1 }, gate: { x: 2, z: 2 } }] as never });
  const ramp = hoehenTask(["~~~~~~", "~~r~~~", "~....~", "~~~~~~"], [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 1, 1, 0], [0, 0, 0, 0, 0, 0]], { turnips: [{ id: "r", position: { x: 2, z: 1 }, gate: { x: 2, z: 2 } }] as never });
  for (const variant of ["a", "b", "c"] as VariantId[]) {
    for (const [t, expected, z] of [[flat, Math.PI / 2, -0.5], [ramp, RAMP_TIP, undefined]] as const) {
      const h = harness(t, variant);
      h.things.update({ state: base({ eaten: ["r"] }) }, 1, 0);
      const gate = h.things.group.getObjectByName("stone-gate")!;
      const pivot = gate.children[0];
      assert.ok(Math.abs(pivot.rotation.x - expected) < 1e-6, `Kippwinkel ${variant}: ${pivot.rotation.x} statt ${expected}`);
      if (z !== undefined) assert.ok(Math.abs(pivot.position.z - z) < 1e-9, "Drehpunkt am Feldrand wie bisher");
      else {
        // Oberkante der Platte (Länge 0,96 entlang der Fläche) liegt auf der Wandkante: 0,5 über dem Boden, an der Kante des Torfeldes
        const top = new THREE.Vector3(0, 0.96, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(pivot.rotation.x)).add(pivot.position);
        assert.ok(Math.abs(top.y - STEP_HEIGHT) < 1e-6 && Math.abs(top.z - 0.5) < 1e-6, `Oberkante auf der Wandkante: y ${top.y.toFixed(3)}, z ${top.z.toFixed(3)}`);
      }
    }
  }
});
