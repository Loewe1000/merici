import * as THREE from "three";
import { material, mesh } from "./stage3d";
import { WeltFigur, type WeltFigurOptions } from "./weltFigur";

/**
 * Turtle model in low-poly style. Local axes: the head looks to -z (scene "north",
 * i.e. paper "up"), +y is up, the pen tip hangs at the origin (the drawing point).
 */
export interface TurtleModel {
  group: THREE.Group;
  /** Holder for the pen; its y position lifts the pen. */
  pen: THREE.Group;
  /** Material of the pen's coloured tip and ring. */
  penColour: THREE.MeshStandardMaterial;
}

/** Height of the pen tip above the paper: down / lifted. */
export const PEN_DOWN = 0.8;
export const PEN_UP = 6.2;
/** Länge des weißen Stiftschafts über der Spitze */
export const PEN_LENGTH = 10;

export function buildTurtle(): TurtleModel {
  const group = new THREE.Group();
  const teal = material("#13a3a3", { flatShading: true });
  const plate = material("#0d7f7f", { flatShading: true });
  const skin = material("#7cc9a0", { flatShading: true });
  const belly = material("#e9dcae");
  const dark = material("#16233a");

  // Shell: half sphere (flattened) with six plates and a centre plate.
  const R = 7.4,
    RY = 4.4;
  const shell = mesh(new THREE.SphereGeometry(R, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), teal, [0, 1.6, 0]);
  shell.scale.y = RY / R;
  group.add(shell);
  const plateGeo = new THREE.CylinderGeometry(2.5, 2.9, 0.5, 6);
  const place = (x: number, z: number) => {
    const y = Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (R * R))) * RY;
    const normal = new THREE.Vector3(x / (R * R), y / (RY * RY), z / (R * R)).normalize();
    const p = mesh(plateGeo, plate, [x, 1.6 + y + 0.05, z]);
    p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
    group.add(p);
  };
  place(0, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    place(Math.sin(a) * 4.6, -Math.cos(a) * 4.6);
  }
  // Underside, head, tail, legs.
  group.add(mesh(new THREE.CylinderGeometry(6.8, 7, 1.4, 14), belly, [0, 1.1, 0]));
  const head = mesh(new THREE.SphereGeometry(2.5, 10, 8), skin, [0, 3.2, -9.3]);
  head.scale.set(1, 0.9, 1.15);
  group.add(head);
  const eyeGeo = new THREE.SphereGeometry(0.5, 6, 5);
  for (const s of [-1, 1]) group.add(mesh(eyeGeo, dark, [s * 1.1, 4, -11]));
  const tail = mesh(new THREE.ConeGeometry(1.2, 3, 6), skin, [0, 1.4, 8.7]);
  tail.rotation.x = Math.PI / 2;
  group.add(tail);
  const legGeo = new THREE.SphereGeometry(2.1, 8, 6);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const leg = mesh(legGeo, skin, [sx * 6.3, 1.2, sz * 4.6]);
      leg.scale.set(1, 0.65, 1.25);
      group.add(leg);
    }

  // Pen: thin rod through the shell centre, coloured tip at the bottom.
  const pen = new THREE.Group();
  const penColour = material("#1f2a44", { roughness: 0.5 });
  const tip = mesh(new THREE.ConeGeometry(0.9, 2.4, 8), penColour, [0, 1.2, 0]);
  tip.rotation.x = Math.PI;
  tip.castShadow = false;
  const rod = mesh(new THREE.CylinderGeometry(0.75, 0.75, PEN_LENGTH, 8), material("#e8483a", { roughness: 0.45 }), [0, 1.4 + PEN_LENGTH / 2, 0]);
  const cap = mesh(new THREE.CylinderGeometry(0.85, 0.85, 3, 8), penColour, [0, 1.4 + PEN_LENGTH + 1.5, 0]);
  pen.add(tip, rod, cap);
  pen.position.y = PEN_DOWN - 0.4;
  group.add(pen);
  return { group, pen, penColour };
}

/**
 * Reiter: Nutrotto/Nutrina sitzt hinten auf dem Panzer (hinter dem Stiftpunkt, im Umriss des Panzers) und hält den Stift
 * mit einer Pfote; die andere Pfote liegt vorn auf dem Panzerrand ("Zügel"). Die Figur dreht sich mit der Schildkröte.
 */
export const RIDER = {
  /** Maßstab der Figur (Garten: Figur ~1,2 hoch) und Lage der Füße im Raum der Schildkröte (tief im Panzer versenkt) */
  scale: 7.5,
  x: -2,
  z: 2,
  y: 4,
  /** Neigung des Körpers: leicht über den Stift gebeugt */
  lean: -0.15,
  /** Schaft des Stifts: Griffhöhe über der Spitze bei gesenktem und gehobenem Stift */
  gripDown: 7.2,
  gripUp: 3.2,
  /** Lage der Pfote links (Zügel) im Raum der Schildkröte */
  rein: new THREE.Vector3(-5.2, 5.6, 0.6),
  elbow: 0.55,
};

export interface Rider {
  figur: WeltFigur;
  /** Stifthöhe (0 = unten, 1 = oben) an die Figur geben: sie hebt/senkt den Stift. Rückgabe: Abstand der Pfote zum Stift. */
  holdPen(lift: number): number;
  /** Drehen: nach innen lehnen (Anteil -1 … 1) und Blick zur Kamera hin (Blickrichtung in Grad). */
  steer(lean: number, heading: number): void;
}

/** Sterne beim Jubel: steigen über dem Kopf auf, drehen sich und werden kleiner; bei reduzierter Bewegung stehen sie still. */
function buildSparks() {
  const group = new THREE.Group();
  group.visible = false;
  const gold = new THREE.MeshStandardMaterial({ color: "#ffd23f", emissive: "#e8a400", emissiveIntensity: 0.6, roughness: 0.4, flatShading: true });
  // Fünfzackiger Stern, flach, mit der Fläche nach oben (zur Kamera)
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? 0.55 : 1.5;
    if (i) shape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else shape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: false });
  geometry.translate(0, 0, -0.17);
  geometry.rotateX(-Math.PI / 2);
  const stars = Array.from({ length: 7 }, (_, i) => {
    const star = new THREE.Mesh(geometry, gold);
    star.castShadow = false;
    group.add(star);
    return { star, angle: (i / 7) * Math.PI * 2 + 0.4 };
  });
  return {
    group,
    show(t: number, held: boolean) {
      group.visible = true;
      const k = held ? 0.5 : Math.min(1, t / 2.2);
      for (const { star, angle } of stars) {
        const a = angle + (held ? 0 : t * 1.2);
        const r = 5.2 + k * 3;
        star.position.set(Math.cos(a) * r, 2 + k * 5 + Math.sin(angle * 3) * 0.8, Math.sin(a) * r);
        star.rotation.y = a * 2;
        star.scale.setScalar(held ? 1 : Math.max(0.15, Math.sin(Math.min(1, k * 1.15) * Math.PI) * 1.1));
      }
    },
    hide() {
      group.visible = false;
    },
  };
}

export function buildRider(turtle: TurtleModel, options: WeltFigurOptions = {}): Rider {
  const sparks = buildSparks();
  const figur = new WeltFigur({
    ...options,
    onGeste: (kind) => {
      options.onGeste?.(kind);
      if (kind === null) sparks.hide();
    },
    onTick: (kind, t, held) => {
      options.onTick?.(kind, t, held);
      if (kind === "jubel") sparks.show(t, held);
    },
  });
  sparks.group.position.set(RIDER.x, RIDER.y + 9, RIDER.z);
  turtle.group.add(sparks.group);
  const { group } = figur;
  group.scale.setScalar(RIDER.scale);
  group.position.set(RIDER.x, RIDER.y, RIDER.z);
  turtle.group.add(group);
  figur.setBase({ lean: RIDER.lean, headPitch: -0.1 });
  let lastLift = NaN;
  let lastMiss = 0;
  let reined = false;
  const grip = new THREE.Vector3();
  return {
    figur,
    holdPen(lift) {
      if (lift === lastLift) return lastMiss;
      if (!reined) {
        figur.reach(0, RIDER.rein, 0.5, turtle.group);
        reined = true;
      }
      const penY = PEN_DOWN - 0.4 + lift * (PEN_UP - PEN_DOWN);
      const handY = penY + RIDER.gripDown + (RIDER.gripUp - RIDER.gripDown) * lift;
      grip.set(0, handY, 0);
      const miss = figur.reach(1, grip, RIDER.elbow, turtle.group);
      lastLift = lift;
      lastMiss = miss;
      return miss;
    },
    steer(lean, heading) {
      // Der Reiter schaut zur Kamera (vorn unten im Bild), soweit Körper und Hals es erlauben: Kurs Süden = Gesicht zur Kamera,
      // Osten/Westen = über die Schulter; genau nach Norden (Rücken zur Kamera) geradeaus, sanft übergeblendet.
      const hd = ((((heading % 360) + 540) % 360) - 180) as number; // (-180, 180]
      let w = Math.PI + (hd * Math.PI) / 180;
      if (w > Math.PI) w -= 2 * Math.PI;
      const g = Math.min(1, Math.abs(hd) / 25);
      const psi = Math.max(-2, Math.min(2, w)) * g;
      figur.setBase({
        roll: -lean * 0.4,
        headRoll: -lean * 0.3,
        yaw: psi * 0.45 + 0.35 * (1 - g) - lean * 0.2,
        headYaw: psi * 0.55 - lean * 0.35,
      });
    },
  };
}
