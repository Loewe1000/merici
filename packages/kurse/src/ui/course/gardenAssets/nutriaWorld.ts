import * as THREE from "three";
import type { Point, Task, WorldState } from "../../../course/engine";
import { usesNutriaLook } from "../../../course/nutriaCell";
import { STEP_HEIGHT, heightAt, rampDirection } from "../../../course/heights";
import type { AnimationFrame, AnimationOptions, NutrottoRig } from "../NutrottoAnimation";
import { GROUND, type Kit } from "./kit";
import { ASSETS } from "./registry";
import { NEST_SEAT, nestSlot } from "./nest";
import { MEADOW_DROP, VEC, freeSide, placeAtEdge, type Side } from "./placement";
import { START_CAMERA, startQuarter } from "../../../course/worldFraming";
import { sideLandTiles } from "./sideLand";
import { connectTurnip } from "./turnipRope";
import type { AssetDef } from "./types";
import { BABY_SIZE, BABY_TURN, RIDER_TURN, markerOffset, turnBackToCamera, type BabyRig } from "./baby";
import type { NestRig } from "./nest";
import { SINK_TOTAL, type ReedBridgeRig } from "./reedbridge";

/**
 * Die Dinge der Nutria-Mechaniken in der Welt (docs/NUTRIA_MECHANIKEN.md): Jungtiere, Nest, Bau, Riegelrüben mit Ranke und
 * Steintor sowie die Schilfbrücken. Dieses Modul stellt sie auf die Felder, wählt für Nest und Rübe die freie Seite (Steg),
 * und richtet sich bei jedem Bild nach dem Bild der Animation (`AnimationFrame` aus NutrottoAnimation): Jungtiere weichen
 * aus, hüpfen auf den Rücken und einzeln ins Nest, Nutrotto taucht in den Bau (Erdbrocken), die Rübe wird gefressen, die Ranke
 * reißt, das Tor kippt, und die Schilfmatte rollt über das Wasser.
 */
export type Build = <P, R extends { group: THREE.Object3D }>(asset: AssetDef<P, R>) => (kit: Kit, params: P) => R;

export type NutriaRig = {
  group: THREE.Group;
  update: (frame: AnimationFrame, blend: number, time: number) => void;
  /** Angaben für NutrottoAnimation: Eis, Seite der Rübe und des Nests, Dauer des Brückenbaus */
  options: AnimationOptions;
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (t: number) => {
  const p = clamp01(t);
  return p * p * (3 - 2 * p);
};
const phase = (p: number, a: number, b: number) => ease((p - a) / (b - a));
const angleBetween = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Platz der Jungtiere auf Nutrottos Rücken (lokal in seiner Gruppe): zwei unten, eines obendrauf. Füße bei y. */
export const BACK_SLOTS = [
  { x: -0.13, y: 0.3, z: 0.455 },
  { x: 0.13, y: 0.3, z: 0.455 },
  { x: 0, y: 0.56, z: 0.48 },
] as const;
/** Maßstab von Nutrottos Gruppe (die Jungtiere auf seinem Rücken gleichen ihn aus: ihre Größe ändert sich nie) */
const RIDER_PARENT_SCALE = 0.9;
/** Abstand eines sitzenden Jungtiers von der Feldmitte und wie weit es ausweicht, wenn Nutrotto naht */
export const BABY_HOME = 0.4;
export const BABY_SCOOT = 0.31;
const dirName = (side: Side) => -side * (Math.PI / 2);

const same = (a: Point, b: Point) => a.x === b.x && a.z === b.z;
const isLand = (task: Task, x: number, z: number) => {
  const tile = task.world[z]?.[x];
  return tile === "." || tile === "i";
};

/** Das Tor steht quer zum Weg: Laufrichtung ist die Achse, an der Land (oder Brückenplatz) liegt. */
export function gateTravelAxis(task: Task, gate: Point): "x" | "z" {
  const z = isLand(task, gate.x, gate.z - 1) || isLand(task, gate.x, gate.z + 1);
  const x = isLand(task, gate.x - 1, gate.z) || isLand(task, gate.x + 1, gate.z);
  return z && !x ? "z" : "x";
}
/** Drehung des Steintors um die Hochachse: Es kippt nach Norden (Laufrichtung z) beziehungsweise Westen (x). */
export const gateYaw = (axis: "x" | "z") => (axis === "z" ? Math.PI : -Math.PI / 2);

/** Weg der Ranke von der Rübe zum Tor: bevorzugt über Land, notfalls über Wasser; als Feldmitten. */
export function vineTiles(task: Task, from: Point, to: Point): Point[] {
  const rows = task.world.length;
  const columns = Math.max(...task.world.map((row) => row.length));
  const cost = (x: number, z: number) => {
    const tile = task.world[z]?.[x];
    return tile === undefined || tile === "#" ? Infinity : tile === "~" ? 3 : 1;
  };
  const key = (p: Point) => p.z * columns + p.x;
  const best = new Map<number, number>([[key(from), 0]]);
  const prev = new Map<number, Point>();
  const open: Point[] = [from];
  while (open.length) {
    open.sort((a, b) => best.get(key(a))! - best.get(key(b))!);
    const current = open.shift()!;
    if (same(current, to)) break;
    for (const [dx, dz] of VEC) {
      const next = { x: current.x + dx, z: current.z + dz };
      if (next.x < 0 || next.z < 0 || next.x >= columns || next.z >= rows) continue;
      const step = cost(next.x, next.z);
      if (!Number.isFinite(step) && !same(next, to)) continue;
      const total = best.get(key(current))! + (Number.isFinite(step) ? step : 1);
      if (total < (best.get(key(next)) ?? Infinity)) {
        best.set(key(next), total);
        prev.set(key(next), current);
        open.push(next);
      }
    }
  }
  if (!prev.has(key(to)) && !same(from, to)) return [from, to];
  const path: Point[] = [to];
  while (!same(path[0], from)) path.unshift(prev.get(key(path[0]))!);
  return path;
}

export function buildNutriaThings(
  kit: Kit,
  task: Task,
  offset: { x: number; z: number },
  nutria: NutrottoRig,
  build: Build,
): NutriaRig {
  const group = new THREE.Group();
  group.name = "nutria-things";
  /** Höhe der Ebene eines Feldes in Metern (Höhen im Garten, docs/HOEHEN_KONZEPT.md) */
  const lift = (point: Point) => heightAt(task, point) * STEP_HEIGHT;
  const at = (point: Point, y = GROUND) => new THREE.Vector3(point.x - offset.x, y + lift(point), point.z - offset.z);
  const bridges = task.bridges ?? [];
  // Seiten am Feldrand aus der gemeinsamen Planung (sideLand.ts)
  const plan = sideLandTiles(task);
  const planned = (kind: "nest" | "turnip", id = "") => plan.find((spot) => spot.kind === kind && spot.id === id)?.side as Side;

  // ----------------------------------------------------------------------------------------------- Nest
  let nest: { rig: NestRig; side: Side; centre: { x: number; z: number } } | undefined;
  if (task.nest) {
    const rig = build(ASSETS.nest)(kit, {});
    const side = planned("nest");
    const { centre } = placeAtEdge(kit, group, rig, task.nest, offset, side, GROUND + lift(task.nest));
    nest = { rig, side, centre: { x: task.nest.x + centre.x, z: task.nest.z + centre.z } };
  }

  // ----------------------------------------------------------------------------------------------- Bau
  const pairIds = [...new Set((task.burrows ?? []).map((item) => item.id))];
  const burrows = (task.burrows ?? []).map((item) => {
    const rig = build(ASSETS.burrow)(kit, { pair: pairIds.indexOf(item.id) });
    // Die Öffnung zeigt in die Richtung des Eingangs (ohne Angabe: zur freien Seite wie früher)
    const side: Side = (item.direction as Side | undefined) ?? freeSide(task.world, item.position, new Set(), bridges, undefined, task.heights) ?? 0;
    rig.group.position.copy(at(item.position));
    rig.group.rotation.y = dirName(side);
    group.add(rig.group);
    return { rig, tile: item.position };
  });

  // ----------------------------------------------------------------------------------------------- Rüben, Ranken, Tore
  const turnips = (task.turnips ?? []).map((item) => {
    const rig = build(ASSETS.turnip)(kit, {});
    const side = planned("turnip", item.id);
    placeAtEdge(kit, group, rig, item.position, offset, side, GROUND + lift(item.position));
    const gate = build(ASSETS.stonegate)(kit, {});
    // Steht das Tor eine Stufe unter einer Wand, kippt es als Rampe dorthin (sonst nach Norden bzw. Westen)
    const ramp = rampDirection(task, item.gate);
    const axis = gateTravelAxis(task, item.gate);
    gate.group.position.copy(at(item.gate));
    gate.group.rotation.y = ramp === undefined ? gateYaw(axis) : Math.atan2(VEC[ramp][0], VEC[ramp][1]);
    if (ramp !== undefined) gate.setRamp(true);
    gate.setOverWater(task.world[item.gate.z]?.[item.gate.x] === "~");
    group.add(gate.group);
    // Straffes Seil von der Platte über den Pfosten zur Rübe (siehe turnipRope.ts)
    group.updateMatrixWorld(true);
    const walkable = (x: number, z: number) => {
      const tx = Math.round(x + offset.x), tz = Math.round(z + offset.z);
      return isLand(task, tx, tz) || bridges.some((b) => b.x === tx && b.z === tz) || same({ x: tx, z: tz }, item.gate);
    };
    const vine = connectTurnip(kit, group, { rig, gate, dir: VEC[side], walkable, ground: GROUND, groundAt: (x, z) => lift({ x: Math.round(x + offset.x), z: Math.round(z + offset.z) }) });
    return { item, rig, side, gate, vine, ramp };
  });

  // ----------------------------------------------------------------------------------------------- Jungtiere
  type Baby = {
    number: number;
    rig: BabyRig;
    /** Lage am Feldrand (Welt) und Ausweichrichtung */
    home: THREE.Vector3;
    out: THREE.Vector2;
    yaw: number;
    /** Blickrichtung zur Feldmitte (der Kopf schaut dorthin, auch wenn der Körper zur Kamera gedreht ist) */
    faceCentre: number;
    tile: Point;
    side: Side | undefined;
  };
  let [kameraX, kameraZ] = [START_CAMERA.x, START_CAMERA.z];
  for (let k = startQuarter(task); k > 0; k--) [kameraX, kameraZ] = [-kameraZ, kameraX];
  /** Seite eines Jungtiers (ohne freie Seite: schräg in die Ecke) */
  const outOf = (number: number) => {
    const side = plan.find((spot) => spot.kind === "baby" && spot.id === String(number))?.side;
    return { side, out: side === undefined ? new THREE.Vector2(-0.7071, -0.7071) : new THREE.Vector2(VEC[side][0], VEC[side][1]) };
  };
  const babies: Baby[] = (task.babies ?? []).map((item) => {
    const rig = build(ASSETS.baby)(kit, { number: item.number });
    const { side, out } = outOf(item.number);
    const center = at(item.position);
    const home = center.clone().add(new THREE.Vector3(out.x * BABY_HOME, 0, out.y * BABY_HOME));
    // Das Tier sitzt zur Feldmitte gewandt.
    const faceCentre = Math.atan2(out.x, out.y);
    // Es wendet der Kamera den Rücken zu (Trikotnummer), soweit es dabei noch halbwegs zur Feldmitte schaut.
    const yaw = turnBackToCamera(faceCentre, BABY_TURN);
    rig.group.position.copy(home);
    rig.group.rotation.y = yaw;
    group.add(rig.group);
    // Das Nummernschild bleibt am Platz (auch wenn das Jungtier abgeholt ist), nah am eigenen Tier.
    const hier = item.position;
    const fremd = (task.babies ?? [])
      .filter((other) => other.number !== item.number)
      .map((other) => {
        const { out: dort } = outOf(other.number);
        return { x: other.position.x + dort.x * BABY_HOME - hier.x, z: other.position.z + dort.y * BABY_HOME - hier.z };
      });
    const nestMitte = nest && { x: nest.centre.x - hier.x, z: nest.centre.z - hier.z };
    const platz = (weit: number) => ({ x: out.x * weit, z: out.y * weit });
    const [markerX, markerZ] = markerOffset(
      { out, heim: platz(BABY_HOME), weg: platz(BABY_HOME + BABY_SCOOT), kamera: { x: kameraX, y: START_CAMERA.y, z: kameraZ }, fremd, nest: nestMitte },
      (dx, dz) => {
        const tile = { x: Math.round(hier.x + dx), z: Math.round(hier.z + dz) };
        return same(tile, hier) ? 0.5 : isLand(task, tile.x, tile.z) || bridges.some((b) => same(b, tile)) ? 1 : 0;
      },
    );
    rig.marker.position.set(center.x + markerX, center.y - MEADOW_DROP, center.z + markerZ);
    group.add(rig.marker);
    return { number: item.number, rig, home, out, yaw, faceCentre, tile: item.position, side };
  });

  // ----------------------------------------------------------------------------------------------- Hilfen
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  const backWorld = (slot: number, target: THREE.Vector3) => {
    const s = BACK_SLOTS[Math.min(slot, BACK_SLOTS.length - 1)];
    nutria.group.localToWorld(target.set(s.x, s.y, s.z));
    return group.worldToLocal(target);
  };
  const nestWorld = (index: number, target: THREE.Vector3) => {
    const slot = nestSlot(index);
    nest!.rig.group.localToWorld(target.set(slot.x, NEST_SEAT, slot.z));
    return group.worldToLocal(target);
  };

  const put = (baby: Baby, parent: THREE.Object3D) => {
    if (baby.rig.group.parent !== parent) parent.add(baby.rig.group);
  };
  const flying = (baby: Baby, value: boolean) => {
    baby.rig.group.userData.flying = value;
  };

  /**
   * Mehrere kleine Sprünge von `a` nach `b` (u von 0 bis 1): je Sprung erst ein Einduck-Hocken (Anlauf), dann der Bogen, dann
   * Landestauchen. Gibt Ort, Streckung in der Luft und Stauchung zurück.
   */
  const hopAlong = (u: number, count: number, a: THREE.Vector3, b: THREE.Vector3, heights: number[], target: THREE.Vector3) => {
    const seg = Math.min(count - 1, Math.floor(clamp01(u) * count));
    const x = clamp01(u) * count - seg;
    const air = clamp01((x - 0.3) / 0.58);
    const flying = x > 0.3 && x < 0.88;
    const squat = x < 0.3 ? Math.sin(Math.PI * clamp01(x / 0.3)) : x > 0.88 ? Math.sin(Math.PI * clamp01((x - 0.88) / 0.12)) * 0.9 : 0;
    const t = (seg + ease(air)) / count;
    target.lerpVectors(a, b, t);
    target.y += Math.sin(Math.PI * air) * heights[Math.min(seg, heights.length - 1)];
    return { stretch: flying ? Math.sin(Math.PI * air) : 0, squat };
  };

  const updateBabies = (frame: AnimationFrame, time: number) => {
    const s = frame.state;
    const m = frame.motion;
    const back = s.back ?? [];
    const inNest = s.inNest ?? [];
    const riderScale = BABY_SIZE / RIDER_PARENT_SCALE;
    for (const baby of babies) {
      const n = baby.number;
      const rig = baby.rig;
      const onBack = back.indexOf(n);
      const inNestAt = inNest.indexOf(n);
      const up = m?.newBack.indexOf(n) ?? -1;
      const down = m?.newNest.indexOf(n) ?? -1;
      const breathe = Math.sin(time * 2.1 + n) * 0.5 + 0.5;
      rig.tail.rotation.y = Math.sin(time * 2.6 + n * 1.7) * 0.25;
      flying(baby, false);
      // Entfernung zu Nutrotto → Ausweichen und Hinschauen
      const nx = nutria.group.position.x,
        nz = nutria.group.position.z;
      const dx = nx - baby.home.x,
        dz = nz - baby.home.z;
      const centre = at(baby.tile);
      const distance = Math.hypot(nx - centre.x, nz - centre.z);
      const scoot = 1 - phase(distance, 0.35, 0.9);
      const watch = clamp01(1 - (distance - 0.4) / 1.6);
      const faceYaw = Math.atan2(-dx, -dz);
      const look = THREE.MathUtils.clamp(angleBetween(baby.yaw, baby.faceCentre) * (1 - watch) + angleBetween(baby.yaw, faceYaw) * watch, -0.9, 0.9);
      /** Drehung auf Nutrottos Rücken: so, dass der Rücken (mit Nummer) zur Kamera zeigt, soweit möglich */
      const riderYaw = () => turnBackToCamera(nutria.group.rotation.y, RIDER_TURN);
      // Das Nummernschild bleibt am Platz: matt und schief, sobald das Jungtier abgeholt ist.
      rig.setMarker(onBack >= 0 || inNestAt >= 0 || (up >= 0 && m?.kind === "pickup" && m.progress > 0.2) ? 1 : 0, time);
      const groundSpot = (target: THREE.Vector3) => {
        const out = BABY_HOME + BABY_SCOOT * scoot;
        // jenseits der Feldkante steht es auf dem Rasen des Nachbarfeldes (etwas tiefer als das Wegfeld)
        return target.set(centre.x + baby.out.x * out, centre.y - MEADOW_DROP * THREE.MathUtils.smoothstep(out, 0.47, 0.56), centre.z + baby.out.y * out);
      };
      const groundPose = () => {
        put(baby, group);
        groundSpot(rig.group.position);
        rig.group.rotation.y = baby.yaw;
        rig.group.scale.setScalar(BABY_SIZE);
        rig.setPose({ look, cuddle: 0.0 + breathe * 0.04, time });
      };
      const backPose = (slot: number) => {
        put(baby, nutria.group);
        const p = BACK_SLOTS[Math.min(slot, BACK_SLOTS.length - 1)];
        rig.group.position.set(p.x, p.y, p.z);
        rig.group.rotation.y = riderYaw() - nutria.group.rotation.y;
        // Dieselbe Größe wie am Boden und im Nest (Nutrottos Gruppe ist etwas kleiner, das gleicht der Maßstab aus).
        rig.group.scale.setScalar(riderScale);
        rig.setPose({ cuddle: 0.35 + breathe * 0.05, look: Math.sin(time * 0.7 + n) * 0.25, time });
      };
      const nestPose = (index: number, settled = 1, wiggle = 0) => {
        put(baby, group);
        nestWorld(index, v);
        rig.group.position.copy(v);
        rig.group.rotation.y = turnBackToCamera(nestSlot(index).yaw, BABY_TURN);
        rig.group.scale.setScalar(BABY_SIZE);
        rig.setPose({ cuddle: settled * (0.85 + breathe * 0.08) + wiggle, look: 0.25, time });
      };
      if (down >= 0 && m && m.kind === "putdown") {
        // vom Rücken ins Nest, eines nach dem anderen in der Reihenfolge des Aufsammelns: Anlauf-Hocken, Bogen, Landestauchen,
        // dann kurzes Zurechtrücken
        const clock = m.progress * m.duration;
        const start = 0.3 + 0.55 * down;
        const length = 0.8;
        const u = clamp01((clock - start) / length);
        const slotIndex = Math.max(0, onBack);
        const nestIndex = inNest.length + down;
        if (clock <= start) backPose(slotIndex);
        else if (u >= 1) {
          const t = clock - start - length;
          nestPose(nestIndex, ease(t / 0.35), Math.sin(t * 26) * Math.exp(-t * 6.5) * 0.09 * (t < 0.7 ? 1 : 0));
        } else {
          put(baby, group);
          flying(baby, true);
          backWorld(slotIndex, v);
          nestWorld(nestIndex, w);
          const motion = hopAlong(u, 1, v, w, [0.2], rig.group.position);
          const e = ease(u);
          rig.group.rotation.y = riderYaw() + angleBetween(riderYaw(), turnBackToCamera(nestSlot(nestIndex).yaw, BABY_TURN)) * e;
          rig.group.scale.setScalar(BABY_SIZE);
          rig.setPose({ hop: motion.stretch, cuddle: Math.max(0.35 * (1 - e), motion.squat * 0.9), time });
        }
      } else if (up >= 0 && m && m.kind === "pickup") {
        // vom Feldrand auf den Rücken in drei kleinen Sprüngen: Nutrotto hat sich mit dem Rücken zum Tier geduckt.
        const slotIndex = Math.max(0, (m.to.back ?? []).indexOf(n));
        const u = clamp01((m.progress - 0.2) / 0.6);
        if (m.progress <= 0.2 && u <= 0) groundPose();
        else if (u >= 1) backPose(slotIndex);
        else {
          put(baby, group);
          flying(baby, true);
          backWorld(slotIndex, w);
          groundSpot(v);
          const motion = hopAlong(u, 3, v, w, [0.05, 0.06, 0.12], rig.group.position);
          const e = ease(u);
          rig.group.rotation.y = baby.yaw + angleBetween(baby.yaw, riderYaw()) * e;
          rig.group.scale.setScalar(BABY_SIZE);
          rig.setPose({ hop: motion.stretch, cuddle: Math.max(0.0, motion.squat * 0.9), look: look * (1 - e), time });
        }
      } else if (onBack >= 0) backPose(onBack);
      else if (inNestAt >= 0 && nest) nestPose(inNestAt);
      else groundPose();
    }
  };

  const updateBurrows = (frame: AnimationFrame) => {
    const leg = frame.motion?.kind === "route" ? frame.motion.leg : undefined;
    for (const { rig, tile } of burrows) {
      const active = leg && (leg.kind === "dive" || leg.kind === "emerge") && same(leg.at, tile);
      rig.spray(active ? leg.progress : 0);
    }
  };

  const updateTurnips = (frame: AnimationFrame) => {
    const s = frame.state;
    const m = frame.motion;
    for (const { item, rig, gate, vine } of turnips) {
      const eatenNow = (s.eaten ?? []).includes(item.id);
      let bite = eatenNow ? 1 : 0;
      let snap = eatenNow ? 1 : 0;
      let tip = eatenNow ? 1 : 0;
      let thud = 0;
      if (m?.kind === "eat" && m.eaten === item.id) {
        bite = phase(m.progress, 0.26, 0.58);
        snap = phase(m.progress, 0.58, 0.72);
        tip = clamp01((m.progress - 0.7) / 0.27);
        thud = clamp01((m.progress - 0.9) / 0.1);
      }
      rig.eat(bite);
      rig.group.userData.contact = bite > 0 && bite < 1;
      vine.update(bite, snap);
      gate.tip(tip);
      // das aufgerollte Seil fällt mit der Platte mit und verschwindet, bevor sie flach liegt (Nutrotto geht darüber)
      gate.coil.visible = gate.coil.visible && tip < 0.45;
      gate.thud(thud);
    }
  };

  const updateAll = (frame: AnimationFrame, _blend: number, time: number) => {
    group.updateWorldMatrix(true, false);
    nutria.group.updateWorldMatrix(true, false);
    nest?.rig.group.updateWorldMatrix(true, false);
    updateBabies(frame, time);
    updateBurrows(frame);
    updateTurnips(frame);
  };

  const options: AnimationOptions = {
    isIce: (x, z) => task.world[z]?.[x] === "i",
    heightOf: (x, z) => lift({ x, z }),
    ramps: turnips.flatMap((t) => (t.ramp === undefined ? [] : [{ x: t.item.gate.x, z: t.item.gate.z, direction: t.ramp, id: t.item.id }])),
    turnipSide: (id) => turnips.find((t) => t.item.id === id)?.side,
    burrowOpening: (x, z) => task.burrows?.find((b) => b.position.x === x && b.position.z === z)?.direction,
    nestSide: () => nest?.side,
    babySide: (number) => babies.find((baby) => baby.number === number)?.side,
    reedBuild: usesReeds(task),
  };
  return { group, update: updateAll, options };
}

/** Brückenplätze sind Schilfstellen (Schilfbrücke statt Holzsteg), sobald die Aufgabe eine Nutria-Mechanik hat. */
export const usesReeds = (task: Task) => (task.bridges?.length ?? 0) > 0 && usesNutriaLook(task);

// ------------------------------------------------------------------------------------------------ Schilfbrücken

export type ReedBridges = {
  group: THREE.Group;
  /** Schilf zum Wiegen im Wind (WorldWind) */
  reeds: THREE.Group[];
  /** `time` = Sekunden der Szene (mit Zeitlupe), `reduced` = reduzierte Bewegung: gesunkene Brücken verschwinden sofort */
  update: (frame: AnimationFrame, blend: number, time?: number, reduced?: boolean) => void;
};

/** Zustand für die Darstellung: `standing` sind die gerade stehenden Brücken (`built` der Engine). */
export type DrawnState = WorldState & { standing?: string[] };
/** Trenner zwischen Feldschlüssel und Nummer des Baus in den Marken von `animationState`. */
const BUILD_MARK = "~";
const baseKey = (mark?: string) => mark?.split(BUILD_MARK)[0];
/**
 * Zustand, den `NutrottoAnimation` bekommt. Dort gilt „mehr Brücken als zuvor“ als Bauen. Weil Schilfbrücken wieder
 * sinken, wird `built` hier zum Protokoll aller Bauten (jeder Bau eine eigene Marke „x,z~Nummer“), das nie schrumpft;
 * die wirklich stehenden Brücken stehen in `standing`. Ohne Schilfbrücken bleibt der Zustand unverändert.
 */
export function animationState(task: Task, state: WorldState): WorldState {
  if (!usesReeds(task)) return state;
  const log = state.builds ?? state.built ?? [];
  return {
    ...state,
    built: log.map((key, index) => `${key}${BUILD_MARK}${index}`),
    standing: state.built ?? [],
  } as DrawnState;
}

const probeBox = new THREE.Box3();
/**
 * Messpunkt für die Browser-Tests: höchster sichtbarer Punkt der Schilfstelle und Zahl der sichtbaren Mattenteile während
 * des Bauens (`window.__nutrottoReedBuild`). Dient nur dem Prüfen; es wird nichts gelesen.
 */
function probeReedBuild(root: THREE.Object3D, amount: number) {
  if (typeof window === "undefined") return;
  root.updateWorldMatrix(true, true);
  let peak = -Infinity;
  let pieces = 0;
  root.traverseVisible((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    if (object.parent?.name === "reed-deck") pieces++;
    if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
    probeBox.copy(object.geometry.boundingBox!).applyMatrix4(object.matrixWorld);
    peak = Math.max(peak, probeBox.max.y);
  });
  (window as unknown as { __nutrottoReedBuild?: unknown }).__nutrottoReedBuild = { amount, peak, pieces, time: performance.now() };
}

/** Schilfstellen und Schilfbrücken an den Brückenplätzen der Aufgabe; Nutrotto zieht die Garben und rollt die Matte aus. */
export function buildReedBridges(
  kit: Kit,
  task: Task,
  offset: { x: number; z: number },
  build: Build,
): ReedBridges {
  const group = new THREE.Group();
  group.name = "reed-bridges";
  const reeds: THREE.Group[] = [];
  const entries = (task.bridges ?? []).map(({ x, z }) => {
    const rig: ReedBridgeRig = build(ASSETS.reedbridge)(kit, {});
    const walkable = (px: number, pz: number) =>
      task.world[pz]?.[px] === "." ||
      task.world[pz]?.[px] === "i" ||
      !!task.bridges?.some((site) => site.x === px && site.z === pz);
    const alongX = (walkable(x - 1, z) || walkable(x + 1, z)) && !(walkable(x, z - 1) || walkable(x, z + 1));
    rig.group.position.set(x - offset.x, GROUND + heightAt(task, { x, z }) * STEP_HEIGHT, z - offset.z);
    rig.group.rotation.y = alongX ? Math.PI / 2 : 0;
    group.add(rig.group);
    reeds.push(...rig.reeds);
    return { rig, key: `${x},${z}`, x, z, alongX, sinkStart: undefined as number | undefined, up: false };
  });
  return {
    group,
    reeds,
    update(frame, _blend, time = 0, reduced = false) {
      const s = frame.state as DrawnState;
      const m = frame.motion;
      const standing = (state: DrawnState) => state.standing ?? state.built ?? [];
      for (const entry of entries) {
        const building = m?.kind === "build" && baseKey(m.builtKey) === entry.key;
        // Nutrotto hat das Brückenfeld verlassen, sobald der Schritt vom Feld weg ist: die Brücke gehört dann zum Sinken.
        let leaving = false;
        if (m && !building && standing(m.from as DrawnState).includes(entry.key) && !standing(m.to as DrawnState).includes(entry.key))
          leaving = m.leg ? !(m.leg.at.x === entry.x && m.leg.at.z === entry.z) : m.progress >= 0.7;
        const up = standing(s).includes(entry.key) && !leaving;
        let amount = up ? 1 : 0;
        let near: -1 | 1 = -1;
        if (building) {
          amount = clamp01((m!.progress - 0.08) / 0.84);
          const from = m!.from;
          near = (entry.alongX ? from.x < entry.x : from.z < entry.z) ? -1 : 1;
          entry.sinkStart = undefined;
          entry.up = false;
          entry.rig.setSink(undefined);
          entry.rig.setProgress(amount, near);
          probeReedBuild(entry.rig.group, amount);
          continue;
        }
        if (up) {
          // fertige Brücke: die Matte reicht von der Seite her, die beim Bauen galt (gleichgültig, sie ist voll ausgerollt)
          entry.sinkStart = undefined;
          entry.up = true;
          entry.rig.setSink(undefined);
          entry.rig.setProgress(1, -1);
          continue;
        }
        if (entry.up) {
          // gerade verlassen: weich versinken (bei reduzierter Bewegung verschwindet sie sofort)
          entry.up = false;
          if (!reduced) entry.sinkStart = time;
        }
        if (reduced) entry.sinkStart = undefined;
        if (entry.sinkStart !== undefined && time - entry.sinkStart < SINK_TOTAL) {
          entry.rig.setSink(time - entry.sinkStart);
        } else {
          entry.sinkStart = undefined;
          entry.rig.setSink(undefined);
          entry.rig.setProgress(0, near);
        }
        void amount;
      }
    },
  };
}
