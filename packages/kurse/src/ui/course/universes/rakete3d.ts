import * as THREE from "three";
import type { Value } from "../../../course/engine";
import { ALPHABET, type FunkKind } from "../../../course/universes/rakete";
import { animate, ease, material, mesh, reducedMotion, type Stage } from "./stage3d";
import { buildNutrotto } from "../gardenAssets/nutrotto";

/** Stable pseudo random number per cell, so rocks keep their shape. */
export const hash = (a: number, b: number, c = 0) => {
  let h =
    Math.imul(a + 1, 374761393) ^
    Math.imul(b + 7, 668265263) ^
    Math.imul(c + 3, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * Asteroiden: Ikosaeder mit 80 Flächen, gemeinsame Ecken verschoben (kantig, nie gleich),
 * dazu eine flache Delle als Krater. Die Geometrien teilen sich alle Felsen.
 */
export function rockGeometries(count = 6): THREE.BufferGeometry[] {
  return Array.from({ length: count }, (_, variant) => {
    const geometry = new THREE.IcosahedronGeometry(0.4, 1);
    const position = geometry.getAttribute("position");
    const crater = new THREE.Vector3(
      hash(variant, 1, 40) - 0.5,
      hash(variant, 2, 40) - 0.5,
      hash(variant, 3, 40) - 0.5,
    ).normalize();
    const moved = new Map<string, THREE.Vector3>();
    for (let i = 0; i < position.count; i++) {
      const point = new THREE.Vector3().fromBufferAttribute(position, i);
      const key = `${point.x.toFixed(3)},${point.y.toFixed(3)},${point.z.toFixed(3)}`;
      let result = moved.get(key);
      if (!result) {
        let s =
          0.74 +
          hash(
            variant,
            0,
            Math.round(point.x * 100 + point.y * 31 + point.z * 17),
          ) *
            0.42;
        // Delle: Ecken nahe der Kraterrichtung sinken ein.
        const near = point.clone().normalize().dot(crater);
        if (near > 0.78) s *= 1 - 0.2 * Math.min(1, (near - 0.78) / 0.14);
        result = point.clone().multiplyScalar(s);
        moved.set(key, result);
      }
      position.setXYZ(i, result.x, result.y, result.z);
    }
    geometry.computeVertexNormals();
    return geometry;
  });
}

/** Rocket pointing to -z (flight direction). `flame` flickers in the idle loop. */
export function buildRocket() {
  const outer = new THREE.Group();
  outer.scale.setScalar(1.2); // das Bullauge soll mit der Figur dahinter lesbar sein
  const model = new THREE.Group();
  model.rotation.x = -Math.PI / 2; // local +y (nose) becomes -z
  outer.add(model);
  const white = material("#f1f3f7", { roughness: 0.45, metalness: 0.15 });
  const violet = material("#5b4fc4", { roughness: 0.5 });
  const body = mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.62, 16), white);
  const nose = mesh(
    new THREE.ConeGeometry(0.17, 0.38, 16),
    violet,
    [0, 0.5, 0],
  );
  const band = mesh(
    new THREE.CylinderGeometry(0.182, 0.187, 0.06, 16),
    violet,
    [0, -0.1, 0],
  );
  const nozzle = mesh(
    new THREE.CylinderGeometry(0.1, 0.14, 0.12, 12),
    material("#374766", { metalness: 0.4, roughness: 0.5 }),
    [0, -0.36, 0],
  );
  model.add(body, nose, band, nozzle);
  const pilot = buildPilot(model);
  const finGeometry = new THREE.BoxGeometry(0.24, 0.3, 0.035);
  for (let i = 0; i < 4; i++) {
    // Flossen diagonal (X), damit keine über dem Bullauge steht und die Sicht von hinten verdeckt
    const angle = ((i + 0.5) * Math.PI) / 2;
    const fin = mesh(finGeometry, violet, [
      Math.cos(angle) * 0.2,
      -0.24,
      Math.sin(angle) * 0.2,
    ]);
    fin.rotation.y = -angle;
    model.add(fin);
  }
  // Triebwerksflamme: drei ineinander liegende, additiv gemischte Tropfenkörper (außen rot-orange,
  // Mitte orange-gelb, Kern weiß-gelb), deren Helligkeit zur Spitze hin ausläuft, dazu ein Schein
  // an der Düse. Länge und Breite flackern in der Dauer-Animation (RaketeView).
  const flame = new THREE.Group();
  const fade = canvasTexture(8, 64, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.35, "#aaaaaa");
    g.addColorStop(1, "#000000");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  fade.colorSpace = THREE.NoColorSpace;
  const profile: THREE.Vector2[] = [];
  const length = 0.62;
  for (let i = 0; i <= 12; i++) {
    const u = i / 12; // 0 = Spitze, 1 = Düse
    profile.push(
      new THREE.Vector2(
        0.001 + 0.105 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5) ** 1.3 * (1 - 0.25 * u * u),
        -length * (1 - u),
      ),
    );
  }
  const drop = new THREE.LatheGeometry(profile, 16);
  const layers: [string, number, number][] = [
    ["#ff3d12", 1, 1],
    ["#ff9a2e", 0.68, 0.82],
    ["#fff0b0", 0.38, 0.62],
  ];
  for (const [colour, width, size] of layers) {
    const surface = new THREE.MeshBasicMaterial({
      color: colour,
      map: fade,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    const body = new THREE.Mesh(drop, surface);
    body.scale.set(width, size, width);
    flame.add(body);
  }
  const nozzleGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture("255,240,200", "255,120,30"),
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  nozzleGlow.scale.setScalar(0.62);
  nozzleGlow.position.y = -0.05;
  flame.add(nozzleGlow);
  flame.position.y = -0.42;
  model.add(flame);
  return { group: outer, flame, pilot };
}

export type PilotMood = "idle" | "happy" | "scared";
export type Pilot = {
  group: THREE.Group;
  /** Kurze Reaktion (nach `delay` Sekunden); bei reduzierter Bewegung steht sie ohne Hüpfen, bis die nächste kommt. */
  react: (mood: PilotMood, delay?: number) => void;
  /** Pro Bild aufrufen (Zeit in Sekunden). */
  tick: (seconds: number) => void;
};

/** Gleiche Pausenfolge wie das Blinzeln der Figur in der Animation (ungleichmäßig, einmal doppelt). */
function blinkAt(time: number) {
  const t = Math.max(0, time) % 20.4;
  let closure = 0;
  for (const start of [2.7, 6.6, 6.89, 11.5, 16.1]) {
    const p = (t - start) / 0.18;
    if (p > 0 && p < 1) closure = Math.max(closure, Math.sin(p * Math.PI));
  }
  return 1 - closure * 0.96;
}

/**
 * Bullauge mit der gewählten Figur dahinter: nur der Kopf (aus buildNutrotto, mit Nutrinas Blüte und Wimpern),
 * klein vor einer dunklen Kabinenwand, darüber eine Glaskuppel, die leicht spiegelt. Der Kopf sitzt in der
 * Kuppel; was hinter der Wand läge, verdeckt die Wand, so ragt nichts durch die Hülle.
 * Im Leerlauf blinzelt die Figur und schaut sich um; bei Erfolg freut sie sich (Augen zu, kurzer Hüpfer),
 * beim Aufprall erschrickt sie kurz.
 */
export function buildPilot(model: THREE.Group): Pilot {
  const group = new THREE.Group();
  // Die Hülle ist hier ~0,178 von der Achse entfernt (z).
  group.position.set(0, 0.14, 0);
  const rig = buildNutrotto();
  const head = rig.head;
  const frame = new THREE.Group();
  frame.position.set(0, 0, 0.19);
  frame.rotation.x = 0.4; // Gesicht etwas zur Kamera (hinten oben) geneigt
  frame.scale.setScalar(0.19);
  head.position.set(0, -0.03, 0);
  head.rotation.y = Math.PI; // Gesicht (-z im Kopf) nach außen (+z in der Rakete)
  frame.add(head);
  const wall = new THREE.Mesh(
    new THREE.CircleGeometry(0.105, 28),
    new THREE.MeshStandardMaterial({ color: "#1b2540", roughness: 0.9, emissive: "#101a33", emissiveIntensity: 0.6 }),
  );
  wall.position.z = 0.185;
  const rim = mesh(
    new THREE.TorusGeometry(0.106, 0.011, 8, 36),
    material("#aab4cf", { metalness: 0.5, roughness: 0.3 }),
    [0, 0, 0.17],
  );
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      color: "#bcd6ff",
      transparent: true,
      opacity: 0.26,
      roughness: 0.04,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      depthWrite: false,
    }),
  );
  glass.rotation.x = Math.PI / 2; // Pol der Halbkugel nach +z
  glass.position.z = 0.17;
  glass.renderOrder = 2;
  const glare = new THREE.Mesh(
    new THREE.CircleGeometry(1, 16),
    new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8, depthWrite: false, fog: false }),
  );
  glare.scale.set(0.014, 0.034, 1);
  const normal = new THREE.Vector3(-0.55, 0.3, 0.78).normalize();
  glare.position.copy(normal).multiplyScalar(0.101).add(new THREE.Vector3(0, 0, 0.17));
  glare.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  glare.rotateZ(0.6);
  glare.renderOrder = 3;
  group.add(wall, frame, rim, glass, glare);
  group.traverse((o) => {
    o.castShadow = false;
    o.receiveShadow = false;
  });
  model.add(group);

  const [leftEye, rightEye] = rig.eyes;
  let mood: PilotMood = "idle";
  let startAt = Infinity;
  let pending: PilotMood = "idle";
  let wait = 0;
  let requested = false;
  let still: PilotMood = "idle"; // bei reduzierter Bewegung: stehende Reaktion
  const LENGTH: Record<PilotMood, number> = { idle: 1, happy: 1.25, scared: 0.9 };

  const pose = (t: number, kind: PilotMood, p: number, calm: boolean) => {
    // p: Fortschritt der Reaktion 0 … 1
    const env = Math.sin(Math.min(1, p) * Math.PI);
    const hold = Math.min(1, Math.min(p * 6, (1 - p) * 6));
    let blink = calm ? 1 : blinkAt(t);
    let eyeScale = 1;
    let pupilScale = 1;
    let hop = 0;
    let shiver = 0;
    let yaw = calm ? 0 : Math.sin(t * 0.55) * 0.35 + Math.sin(t * 1.3) * 0.08;
    let pitch = calm ? 0 : Math.sin(t * 0.8 + 1) * 0.06;
    let roll = calm ? 0 : Math.sin(t * 0.7) * 0.05;
    let earBack = 0;
    if (kind === "happy") {
      blink = 1 - 0.78 * hold; // fröhlich zugekniffene Augen
      hop = calm ? 0 : Math.abs(Math.sin(p * Math.PI * 2.5)) * (1 - p) * 0.02;
      yaw *= 1 - hold;
      pitch = -0.1 * hold;
      roll = calm ? 0 : Math.sin(p * Math.PI * 4) * 0.08 * hold;
    } else if (kind === "scared") {
      eyeScale = 1 + 0.22 * hold;
      pupilScale = 1 - 0.4 * hold;
      blink = 1;
      shiver = calm ? 0 : Math.sin(t * 70) * 0.012 * hold;
      yaw *= 1 - hold;
      pitch = 0.1 * hold;
      earBack = 0.4 * hold;
      hop = calm ? 0 : env * 0.008;
    }
    leftEye.scale.set(eyeScale, blink * eyeScale, 1);
    rightEye.scale.set(eyeScale, blink * eyeScale, 1);
    for (const pupil of rig.pupils) {
      pupil.scale.set(pupilScale, pupilScale, 1);
      pupil.position.set(calm ? 0 : Math.sin(t * 0.55 + 0.4) * 0.016 * (1 - hold), 0, 0);
    }
    rig.ears.forEach((ear, i) => {
      ear.rotation.z = (i ? 1 : -1) * earBack;
    });
    frame.position.set(shiver, hop, 0.19);
    head.rotation.set(pitch, Math.PI + yaw, roll);
  };

  return {
    group,
    react(next, delay = 0) {
      if (reducedMotion()) {
        still = next;
        mood = "idle";
        return;
      }
      pending = next;
      wait = delay;
      requested = true;
    },
    tick(t) {
      if (reducedMotion()) {
        pose(0, still === "idle" ? "idle" : still, 0.5, true);
        return;
      }
      if (requested) {
        requested = false;
        startAt = t + wait;
      }
      if (mood === "idle" && pending !== "idle" && t >= startAt) {
        mood = pending;
        pending = "idle";
        startAt = t;
      }
      if (mood !== "idle") {
        const p = (t - startAt) / LENGTH[mood];
        if (p < 1) return pose(t, mood, p, false);
        mood = "idle";
      }
      pose(t, "idle", 0, false);
    },
  };
}

/**
 * Abgasfahne: ein fester Vorrat weicher Teilchen (ein Points-Objekt, ein Material), die hinter der Rakete
 * entstehen, im Raum stehen bleiben, nach hinten wegtreiben und zu Schwarz verblassen (additiv gemischt).
 */
export function buildExhaust(count = 56) {
  const positions = new Float32Array(count * 3);
  const colours = new Float32Array(count * 3);
  const age = new Float32Array(count).fill(99);
  const velocity = new Float32Array(count * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size: 0.42,
      map: glowTexture("255,235,210", "200,150,130"),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: false,
    }),
  );
  points.frustumCulled = false;
  const hot = new THREE.Color("#ffb066");
  const cool = new THREE.Color("#7d7aa8");
  const tint = new THREE.Color();
  let next = 0;
  let carry = 0;
  const LIFE = 0.9;
  return {
    points,
    /** `rate` Teilchen je Sekunde an `origin` (Weltposition der Düse); `dt` in Sekunden. */
    update(dt: number, origin: THREE.Vector3 | null, rate: number) {
      if (origin) {
        carry += dt * rate;
        while (carry >= 1) {
          carry -= 1;
          const i = next++ % count;
          age[i] = 0;
          positions.set(
            [
              origin.x + (Math.random() - 0.5) * 0.08,
              origin.y + (Math.random() - 0.5) * 0.08,
              origin.z + 0.1,
            ],
            i * 3,
          );
          velocity.set(
            [(Math.random() - 0.5) * 0.25, 0.1 + Math.random() * 0.2, 0.5 + Math.random() * 0.5],
            i * 3,
          );
        }
      }
      for (let i = 0; i < count; i++) {
        if (age[i] >= LIFE) {
          colours.fill(0, i * 3, i * 3 + 3);
          continue;
        }
        age[i] += dt;
        const k = Math.min(1, age[i] / LIFE);
        for (let c = 0; c < 3; c++) positions[i * 3 + c] += velocity[i * 3 + c] * dt;
        tint.copy(hot).lerp(cool, Math.min(1, k * 1.6)).multiplyScalar((1 - k) ** 1.3 * 1.3);
        colours.set([tint.r, tint.g, tint.b], i * 3);
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
    },
  };
}

const canvasTexture = (
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};

/** Weicher, runder Lichtfleck (für Leuchten und Sterne), additiv zu mischen. */
export const glowTexture = (inner = "255,236,170", outer = "255,184,48") =>
  canvasTexture(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, `rgba(${inner},1)`);
    g.addColorStop(0.28, `rgba(${outer},0.55)`);
    g.addColorStop(1, `rgba(${outer},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });

/** Vierzackiger Glanzpunkt. */
export const glintTexture = () =>
  canvasTexture(64, 64, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2);
    for (const angle of [0, Math.PI / 2]) {
      ctx.save();
      ctx.rotate(angle);
      const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, "rgba(255,255,255,0.95)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });

/** Ein Kristall: sechsseitiges Doppelspitz mit leicht eingezogenen Flächen. */
export const crystalGeometry = () =>
  new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0001, -0.36),
      new THREE.Vector2(0.17, -0.1),
      new THREE.Vector2(0.17, 0.1),
      new THREE.Vector2(0.0001, 0.42),
    ],
    6,
  );

/** Ein leuchtender Kristall mit weichem Schein und Glanzpunkt (beide folgen der Kamera). */
export function buildStar(
  crystal: THREE.BufferGeometry,
  crystalMaterial: THREE.Material,
  glowMaterial: THREE.SpriteMaterial,
  glintMaterial: THREE.SpriteMaterial,
) {
  const group = new THREE.Group();
  const gem = new THREE.Mesh(crystal, crystalMaterial);
  gem.scale.set(1, 1.15, 1);
  gem.castShadow = true;
  const glow = new THREE.Sprite(glowMaterial);
  glow.scale.setScalar(1.35);
  const glint = new THREE.Sprite(glintMaterial);
  glint.scale.setScalar(0.46);
  glint.position.set(0.1, 0.18, 0.12);
  glint.name = "glint";
  group.add(glow, gem, glint);
  return group;
}

export interface StationBuild {
  group: THREE.Group;
  /** Blinklichter und Andockschein; sparsam, nur im Dauerlauf. */
  tick(seconds: number): void;
}

/**
 * Station: lokal z = 0 ist die oberste Reihe. Davor die Andockwand mit einer Luke je Spur
 * (offener, goldener Andockring auf der Zielspur, geschlossene Luken sonst), dahinter ein
 * Wohnmodul (Zylinder mit Kuppeln, Fensterreihen, Bändern), Antenne und zwei Solarflügel
 * mit feinem Zellraster. Alle Teile teilen sich wenige Geometrien und Materialien.
 */
export function buildStation(
  lanes: number,
  target: number | undefined,
): StationBuild {
  const group = new THREE.Group();
  const centre = (lanes - 1) / 2;
  const length = lanes + 0.6;
  const hubY = 1.15;
  const hubZ = -2.1;
  const radius = 0.85;
  const hull = material("#cdd3ea", { roughness: 0.42, metalness: 0.35 });
  const trim = material("#6870a6", { roughness: 0.5, metalness: 0.4 });
  const dark = material("#2a2760", { roughness: 0.6, metalness: 0.25 });
  const gold = material("#ffd66b", {
    emissive: "#ffb830",
    emissiveIntensity: 0.9,
    roughness: 0.35,
  });
  const windowGlow = material("#201a10", {
    emissive: "#ffd9a0",
    emissiveIntensity: 1,
    roughness: 0.4,
  });

  // Deck und Andockwand
  group.add(
    mesh(new THREE.BoxGeometry(length - 0.3, 0.16, 0.9), dark, [centre, 0.08, 0]),
  );
  group.add(
    mesh(new THREE.BoxGeometry(length - 0.3, 1.3, 0.4), hull, [
      centre,
      0.65,
      -0.95,
    ]),
  );
  group.add(
    mesh(new THREE.BoxGeometry(length - 0.3, 0.07, 0.46), trim, [
      centre,
      1.32,
      -0.95,
    ]),
  );

  // Luken
  const ring = new THREE.TorusGeometry(0.46, 0.055, 12, 40);
  const flange = new THREE.TorusGeometry(0.6, 0.035, 8, 40);
  const hole = new THREE.CircleGeometry(0.42, 32);
  const hatch = new THREE.CylinderGeometry(0.5, 0.5, 0.06, 28);
    const openingMaterial = new THREE.MeshBasicMaterial({ color: "#0c0a22" });
  const glowMaterial = new THREE.SpriteMaterial({
    map: glowTexture(),
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glows: THREE.Sprite[] = [];
  for (let lane = 0; lane < lanes; lane++) {
    const open = target === undefined || target === lane;
    const rim = mesh(flange, trim, [lane, 0.62, -0.74]);
    group.add(rim);
    if (!open) {
      const door = mesh(hatch, trim, [lane, 0.62, -0.775]);
      door.rotation.x = Math.PI / 2;
      group.add(door);
      continue;
    }
    group.add(mesh(ring, gold, [lane, 0.62, -0.7]));
    // Dunkle, undurchsichtige Öffnung leicht vor der Wand (Wandfront liegt bei z = -0.75): keine gemeinsame Fläche.
    const dock = new THREE.Mesh(hole, openingMaterial);
    dock.position.set(lane, 0.62, -0.735);
    dock.renderOrder = 1;
    group.add(dock);
    const glow = new THREE.Sprite(glowMaterial);
    glow.scale.setScalar(2.4);
    glow.position.set(lane, 0.62, -0.62);
    glow.renderOrder = 2;
    glows.push(glow);
    group.add(glow);
  }

  // Wohnmodul
  const hub = mesh(
    new THREE.CylinderGeometry(radius, radius, length, 32),
    hull,
    [centre, hubY, hubZ],
  );
  hub.rotation.z = Math.PI / 2;
  group.add(hub);
  const cap = new THREE.SphereGeometry(radius, 28, 14);
  for (const side of [-1, 1])
    group.add(mesh(cap, hull, [centre + (side * length) / 2, hubY, hubZ]));
  const band = new THREE.TorusGeometry(radius + 0.02, 0.045, 8, 36);
  for (let i = 0; i <= lanes; i++) {
    const x = i === 0 ? centre - length / 2 + 0.2 : i === lanes ? centre + length / 2 - 0.2 : i - 0.5;
    const b = mesh(band, trim, [x, hubY, hubZ]);
    b.rotation.y = Math.PI / 2;
    group.add(b);
  }
  // Fensterreihen auf der Vorderseite
  const windowGeometry = new THREE.BoxGeometry(0.2, 0.09, 0.03);
  const rows = [0.3, 0.55];
  const windows = new THREE.InstancedMesh(windowGeometry, windowGlow, lanes * rows.length);
  const dummy = new THREE.Object3D();
  let index = 0;
  for (const dy of rows)
    for (let lane = 0; lane < lanes; lane++) {
      dummy.position.set(lane, hubY + dy, hubZ + Math.sqrt(radius * radius - dy * dy) + 0.005);
      dummy.rotation.set(-Math.asin(dy / radius), 0, 0);
      dummy.updateMatrix();
      windows.setMatrixAt(index++, dummy.matrix);
    }
  windows.instanceMatrix.needsUpdate = true;
  group.add(windows);
  // Kuppel und Antenne
  group.add(
    mesh(new THREE.SphereGeometry(0.34, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), trim, [
      centre - length * 0.22,
      hubY + radius - 0.04,
      hubZ,
    ]),
  );
  const mastX = centre + length * 0.2;
  group.add(
    mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.9, 8), trim, [
      mastX,
      hubY + radius + 0.4,
      hubZ,
    ]),
  );
  const beacon = new THREE.MeshBasicMaterial({ color: "#ff6b6b" });
  const beaconLamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), beacon);
  beaconLamp.position.set(mastX, hubY + radius + 0.88, hubZ);
  group.add(beaconLamp);
  const dish = mesh(
    new THREE.SphereGeometry(0.3, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    hull,
    [mastX, hubY + radius + 0.62, hubZ],
  );
  dish.rotation.x = Math.PI * 0.72;
  dish.scale.set(1, 0.6, 1);
  group.add(dish);

  // Solarflügel
  const cells = canvasTexture(128, 192, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#1b3a86");
    g.addColorStop(0.5, "#2f64c9");
    g.addColorStop(1, "#1a3278");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(190,214,255,0.22)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += w / 8) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += h / 12) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(220,232,255,0.7)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();
    ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
    const sheen = ctx.createLinearGradient(0, 0, w, h * 0.6);
    sheen.addColorStop(0.25, "rgba(255,255,255,0)");
    sheen.addColorStop(0.45, "rgba(255,255,255,0.2)");
    sheen.addColorStop(0.65, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
  });
  const panelMaterial = material("#ffffff", {
    map: cells,
    emissive: "#1c3c80",
    emissiveMap: cells,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.4,
  });
  const panel = new THREE.BoxGeometry(1.1, 1.7, 0.03);
  const boom = new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8);
  const mast = new THREE.BoxGeometry(0.05, 2, 0.05);
  for (const side of [-1, 1]) {
    const edge = centre + side * (length / 2 + radius);
    const bar = mesh(boom, trim, [edge + side * 0.2, hubY, hubZ]);
    bar.rotation.z = Math.PI / 2;
    group.add(bar);
    group.add(mesh(mast, trim, [edge + side * 0.45, hubY, hubZ]));
    for (let k = 0; k < 2; k++)
      group.add(
        mesh(panel, panelMaterial, [edge + side * (1.03 + k * 1.15), hubY, hubZ]),
      );
  }

  // Positionslichter
  const red = new THREE.MeshBasicMaterial({ color: "#ff5c5c" });
  const green = new THREE.MeshBasicMaterial({ color: "#5cff9d" });
  const navLamp = new THREE.SphereGeometry(0.06, 8, 6);
  const left = new THREE.Mesh(navLamp, red);
  left.position.set(centre - length / 2 - 0.2, hubY + 0.72, hubZ);
  const right = new THREE.Mesh(navLamp, green);
  right.position.set(centre + length / 2 + 0.2, hubY + 0.72, hubZ);
  group.add(left, right);

  return {
    group,
    tick(t) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
      glowMaterial.opacity = 0.2 + pulse * 0.2;
      beacon.color.set(Math.sin(t * 3) > 0.55 ? "#ff6b6b" : "#4a1c26");
      red.color.set(Math.sin(t * 1.7) > 0 ? "#ff5c5c" : "#5a2530");
      green.color.set(Math.sin(t * 1.7 + 2) > 0 ? "#5cff9d" : "#1e5a3a");
    },
  };
}

// ---------------------------------------------------------------------------
// Weltraum: Verlaufshimmel mit Nebel (fest am Bild), drei Sternenschichten im Raum
// (Parallaxe beim Mitfahren) und ein ferner Ringplanet. Alles dezent und ohne Schatten.
// ---------------------------------------------------------------------------

export const SKY_FOG = "#16133a";

/**
 * Himmel als Bildhintergrund, in genau dem Seitenverhältnis des Rahmens gezeichnet (nichts wird gedehnt):
 * Verlauf von dunkel nach violett und EIN sanftes Band (Milchstraße), immer im gleichen Winkel.
 */
function skyTexture(aspect: number) {
  const width = 640;
  const height = Math.round(Math.min(1400, Math.max(160, width / Math.max(0.2, aspect))));
  return canvasTexture(width, height, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#05041a");
    g.addColorStop(0.45, "#0d0b2b");
    g.addColorStop(1, "#1b1747");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const reach = Math.hypot(w, h) * 0.62;
    const band = (thickness: number, rgba: string) => {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(-0.42);
      ctx.scale(1, thickness);
      const b = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
      b.addColorStop(0, rgba);
      b.addColorStop(0.55, rgba.replace(/[\d.]+\)$/, "0.03)"));
      b.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = b;
      ctx.fillRect(-reach, -reach / thickness, reach * 2, (reach * 2) / thickness);
      ctx.restore();
    };
    band(0.2, "rgba(130,100,210,0.16)");
    band(0.06, "rgba(235,200,200,0.07)");
  });
}

function planetTexture() {
  return canvasTexture(256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    const bands = ["#6b5aa8", "#8a6fb5", "#5a4a94", "#a07fb8", "#6a5aa6", "#4d3f86", "#7d68b0"];
    bands.forEach((c, i) => g.addColorStop(i / (bands.length - 1), c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(${hash(i, 1) > 0.5 ? "255,220,240" : "30,20,70"},${0.06 + hash(i, 2) * 0.1})`;
      ctx.fillRect(0, hash(i, 3) * h, w, 1 + hash(i, 4) * 5);
    }
  });
}

export interface Backdrop {
  /** Himmel in das Seitenverhältnis des Rahmens neu zeichnen (nichts wird gedehnt). */
  setAspect(aspect: number): void;
  /** Dauer-Animation: Funkeln der hellen Sterne. */
  tick(seconds: number): void;
}

/**
 * Hängt Himmel, Sterne und Planet an die Szene. Die Sterne stehen im Raum dort, wo die
 * Verfolgerkamera (schräg nach vorn unten) hinschaut, und laufen beim Mitfahren mit
 * Parallaxe vorbei. Punktgrößen sind in Bildpunkten, nahe Sterne werden also nie zu Klecksen.
 */
export function buildBackdrop(
  scene: THREE.Scene,
  centre: number,
  top: number,
): Backdrop {
  let sky = skyTexture(1.4);
  scene.background = sky;
  scene.fog = new THREE.Fog(SKY_FOG, 14, 52);
  const layer = (
    count: number,
    seed: number,
    reach: number,
    size: number,
    opacity: number,
    near = 30,
  ) => {
    const data = new Float32Array(count * 3);
    const colours = new Float32Array(count * 3);
    const tint = new THREE.Color();
    for (let i = 0; i < count; i++) {
      // Gleichmäßig in alle Richtungen nach vorn und unten gestreut (kein Muster, keine Streifen).
      const azimuth = (hash(i, seed, 1) - 0.5) * 2.5;
      const sinElevation = -0.95 + hash(i, seed, 2) * 1.12;
      const cosElevation = Math.sqrt(1 - sinElevation * sinElevation);
      const d = near + hash(i, seed, 5) * (reach - near);
      data[i * 3] = centre + Math.sin(azimuth) * cosElevation * d;
      data[i * 3 + 1] = 6 + sinElevation * d;
      data[i * 3 + 2] = 8 - Math.cos(azimuth) * cosElevation * d;
      const warm = hash(i, seed, 4);
      tint.set(warm > 0.8 ? "#ffe1b8" : warm < 0.3 ? "#b8d0ff" : "#ffffff");
      colours.set([tint.r, tint.g, tint.b], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(data, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
    const surface = new THREE.PointsMaterial({
      size,
      vertexColors: true,
      transparent: true,
      opacity,
      sizeAttenuation: false,
      depthWrite: false,
      fog: false,
    });
    const points = new THREE.Points(geometry, surface);
    points.frustumCulled = false;
    scene.add(points);
    return surface;
  };
  layer(520, 1, 240, 1.2, 0.65, 100);
  layer(200, 2, 100, 1.9, 0.8, 26);
  const twinkle = layer(46, 3, 170, 2.8, 0.9, 40);

  // Ferner Ringplanet links unten im Bild, groß und gedämpft.
  const planet = new THREE.Group();
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(8, 32, 20),
    new THREE.MeshBasicMaterial({ map: planetTexture(), fog: false }),
  );
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: "#c9b6ec",
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(11, 15.5, 64), ringMaterial);
  ring.rotation.x = -Math.PI / 2 + 0.35;
  ring.rotation.y = 0.3;
  // Abendseite: dunkler Schleier, damit der Planet nicht mit der Bahn konkurriert.
  const shade = new THREE.Mesh(
    new THREE.SphereGeometry(8.05, 32, 20),
    new THREE.MeshBasicMaterial({
      color: "#05041a",
      transparent: true,
      opacity: 0.5,
      fog: false,
    }),
  );
  planet.add(globe, ring, shade);
  planet.position.set(centre - 46, -22, -(top + 90));
  scene.add(planet);

  return {
    setAspect(aspect) {
      const next = skyTexture(aspect);
      scene.background = next;
      sky.dispose();
      sky = next;
    },
    tick(t) {
      twinkle.opacity = 0.6 + Math.sin(t * 1.7) * 0.3;
      planet.rotation.y = t * 0.02;
    },
  };
}

// ---------------------------------------------------------------------------
// Funkraum: Pult mit Lochstreifen, Caesar-Drehscheibe, Lautsprecher und Antenne.
//
// Abbildung Welt -> Szene
//   Das ganze Pult ist eine Tafel (`board`), die um die Blickhöhe der Kamera nach hinten
//   gekippt ist. Dadurch schaut man in der Grundansicht senkrecht auf die Tafel; die lokalen
//   Achsen der Tafel sind: x nach rechts, y nach oben (Bildschirm), z zum Betrachter (Relief).
//   Von oben nach unten: Eingang (Lochstreifen) -> Ausgang (Leuchtschrift). Lautsprecher und
//   Antenne stehen daneben, Caesar-Scheiben in eigener Spalte, damit die Tafel breit bleibt. Zeichen i des Funkspruchs steht in Zeile floor(i / Zeilenlänge)
//   (Wörter werden nicht getrennt), Zeichen der Ausgabe erscheinen von links nach rechts.
//   Scheibe: Stelle k des Alphabets sitzt im Winkel 90° - k * 360°/26 (im Uhrzeigersinn,
//   A oben). Der innere Ring dreht sich um den Schlüssel *gegen* den Uhrzeigersinn
//   (rotation.z = +Schlüssel * 360°/26): Unter dem Klartextbuchstaben p steht dann p + Schlüssel.
// ---------------------------------------------------------------------------

export const FUNK_VIEW = new THREE.Vector3(0, 1.1, 1);
const FUNK_ELEVATION = Math.atan2(
  FUNK_VIEW.y,
  Math.hypot(FUNK_VIEW.x, FUNK_VIEW.z),
);
const PER_ROW = 14;
const BOARD_W = 13.4;
/** Breite der Spalte mit der Caesar-Scheibe neben Eingang und Ausgang. */
const DISK_W = 7.8;
/** Breite je Randspalte (Lautsprecher links, Antenne rechts), wenn es keine Scheibe gibt. */
const SIDE_W = 2.6;
const HAMMING_ROLES = ["p1", "p2", "d1", "p4", "d2", "d3", "d4"];
const STEP = (Math.PI * 2) / 26;
const FONT = '"DM Sans Variable", system-ui, sans-serif';
const INK = "#1b2347";
const GOLD = "#ffcf4d";

export interface FunkView {
  /** Wie viele read()-Aufrufe schon erfolgt sind. */
  read: number;
  output: Value[];
}
export interface FunkConfig {
  kind: FunkKind;
  inputs: Value[];
}
export interface Funkraum {
  board: THREE.Group;
  /** Zustand sofort zeigen. */
  show(view: FunkView): void;
  /** Vom gezeigten zum neuen Zustand überblenden; `done` kommt am Ende (auch beim Abbruch). */
  play(
    from: FunkView,
    to: FunkView,
    speed: number,
    done: () => void,
  ): () => void;
  /** Sparsame Dauer-Animation (Antennenlampe, Pegel). */
  idle(seconds: number): void;
  /** Gezeigter Zustand in Zahlen (Scheibenwinkel in Schritten, Ausgabezeilen, gelesene Zeichen). */
  snapshot(): { steps: number; lines: string[]; read: number; marks: string[] };
}

export interface TextRow {
  start: number;
  text: string;
}

/** Bricht einen Text in Zeilen (Wörter bleiben ganz); `start` ist der Index des ersten Zeichens. */
export function wrapText(text: string, perRow: number): TextRow[] {
  const balanced = (chunk: string, offset: number): TextRow[] => {
    const rows = Math.ceil(chunk.length / perRow);
    const per = Math.ceil(chunk.length / rows);
    return Array.from({ length: rows }, (_, i) => ({
      start: offset + i * per,
      text: chunk.slice(i * per, (i + 1) * per),
    }));
  };
  if (text.length <= perRow) return [{ start: 0, text }];
  if (!text.includes(" ")) return balanced(text, 0);
  const rows: TextRow[] = [];
  let line: TextRow | null = null;
  let cursor = 0;
  for (const word of text.split(" ")) {
    if (word.length > perRow) {
      if (line) rows.push(line);
      line = null;
      rows.push(...balanced(word, cursor));
    } else if (line && line.text.length + 1 + word.length <= perRow) {
      line.text += ` ${word}`;
    } else {
      if (line) rows.push(line);
      line = { start: cursor, text: word };
    }
    cursor += word.length + 1;
  }
  if (line) rows.push(line);
  return rows;
}

const mixColour = (a: string, b: string, amount: number) =>
  `#${new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, amount))).getHexString()}`;

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

interface Panel {
  mesh: THREE.Mesh;
  redraw(): void;
}

/** Eine Fläche mit Canvas-Textur, die sich neu zeichnen lässt. */
function canvasPanel(
  width: number,
  height: number,
  pxPerUnit: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): Panel {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * pxPerUnit);
  canvas.height = Math.round(height * pxPerUnit);
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true }),
  );
  return {
    mesh: surface,
    redraw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      draw(ctx, canvas.width, canvas.height);
      texture.needsUpdate = true;
    },
  };
}

const tag = (text: string, width: number) =>
  canvasPanel(width, 0.5, 120, (ctx, w, h) => {
    ctx.fillStyle = "rgba(150,179,223,0.18)";
    roundedRect(ctx, 0, 0, w, h, h / 2);
    ctx.fill();
    ctx.fillStyle = "#dbe7ff";
    ctx.font = `800 ${Math.round(h * 0.56)}px ${FONT}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, h * 0.45, h * 0.54);
  });

const shortText = (value: Value): string =>
  typeof value === "string"
    ? value
    : typeof value === "boolean"
      ? value
        ? "WAHR"
        : "FALSCH"
      : Array.isArray(value)
        ? JSON.stringify(value)
        : String(value);

interface OutputLine {
  text: string;
  /** Zahlen werden am Stück gezeichnet, Texte Zeichen für Zeichen im Raster. */
  numbers: boolean;
}

/** Zeilen der Leuchtschrift: Zahlen stehen nebeneinander, Texte beginnen eine neue Zeile. */
function outputLines(output: Value[], typed: number): OutputLine[] {
  const lines: OutputLine[] = [];
  output.forEach((value, i) => {
    let text = shortText(value);
    if (i === output.length - 1) text = text.slice(0, typed);
    if (typeof value === "number") {
      const last = lines.at(-1);
      if (last?.numbers) last.text += ` · ${text}`;
      else lines.push({ text, numbers: true });
    } else {
      for (const row of wrapText(text, PER_ROW))
        lines.push({ text: row.text, numbers: false });
    }
  });
  return lines;
}

/** Lochstreifen: Häufigkeiten mit ihren Buchstaben, Hamming-Nachrichten je Block eine Zeile. */
function stripRows(
  kind: FunkKind,
  inputs: Value[],
): { message: string; rows: TextRow[] } {
  if (kind === "huffTree" || kind === "huffLengths") {
    const [e, n, a, t] = inputs.map(String);
    const rows = [`E ${e} · N ${n}`, `A ${a} · T ${t}`];
    return {
      message: rows.join(" · "),
      rows: [
        { start: 0, text: rows[0] },
        { start: rows[0].length + 3, text: rows[1] },
      ],
    };
  }
  const message = String(inputs.at(-1) ?? "");
  if (kind === "hammingMessage")
    return {
      message,
      rows: [0, 7, 14].map((start) => ({
        start,
        text: message.slice(start, start + 7),
      })),
    };
  return { message, rows: wrapText(message, PER_ROW) };
}

/** Beschriftung unter jedem Bit der Hamming-Aufgaben: Position und Rolle. */
function bitLabel(kind: FunkKind, index: number): string {
  if (kind === "hammingEncode") return `d${index + 1}`;
  if (
    kind === "hammingSyndrome" ||
    kind === "hammingFix" ||
    kind === "hammingMessage"
  )
    return `${(index % 7) + 1} ${HAMMING_ROLES[index % 7]}`;
  return "";
}

/** Ring aus Beschriftungen auf einer runden Scheibe (Radius 1 = Rand der Textur). */
function drawRing(
  ctx: CanvasRenderingContext2D,
  size: number,
  labels: string[],
  radius: number,
  fontSize: number,
  colour: string,
  highlight: Set<number> = new Set(),
) {
  const centre = size / 2;
  labels.forEach((label, i) => {
    const angle = Math.PI / 2 - i * STEP;
    const x = centre + Math.cos(angle) * radius * centre;
    const y = centre - Math.sin(angle) * radius * centre;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 2 - angle);
    if (highlight.has(i)) {
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(0, 0, fontSize * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = highlight.has(i) ? INK : colour;
    ctx.font = `800 ${Math.round(fontSize * centre)}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 0, fontSize * 0.04 * centre);
    ctx.restore();
  });
}

/**
 * Baut den Funkraum auf `stage.scene`. Die Zeichen zeigen Eingang, Scheibe und
 * Ausgang; alle Texte sind flache Leuchtflächen und deshalb bei jedem Winkel lesbar.
 */
export function buildFunkraum(stage: Stage, config: FunkConfig): Funkraum {
  const { kind, inputs } = config;
  const { message, rows } = stripRows(kind, inputs);
  const rowsIn = rows.length;
  // Die Hamming-Nachricht antwortet mit einem Wort: eine Ausgangszeile, damit die Bits groß bleiben.
  const rowsOut =
    kind === "hammingMessage" ? 1 : Math.min(3, Math.max(1, rowsIn));
  // Caesar-Aufgaben mit Schlüssel als erster Eingabe: die Scheibe dreht sich auf den Schlüssel.
  const keyed =
    kind === "caesar" || kind === "encrypt" || kind === "shiftLetter";
  const hasDisk =
    keyed ||
    kind === "crack" ||
    kind === "position" ||
    kind === "brute" ||
    kind === "known" ||
    kind === "crackFull";
  const turns = keyed || kind === "crack";
  const keyOf = (view: FunkView): number => {
    if (keyed)
      return view.read >= 1 && typeof inputs[0] === "number" ? inputs[0] : 0;
    if (
      kind === "crack" &&
      typeof view.output[0] === "number" &&
      Number.isFinite(view.output[0])
    )
      return ((view.output[0] % 26) + 26) % 26;
    return 0;
  };

  // Aufteilung der Tafel: Eingang und Ausgang untereinander, alles Weitere daneben.
  const margin = 0.7;
  const gap = 0.45;
  const frameIn = 1.3 * rowsIn + 0.95;
  const frameOut = 1.3 * rowsOut + 0.95;
  const column = margin * 2 + frameIn + frameOut + gap * 2;
  // Ab zwei Zeilen entfällt bei Scheibenaufgaben das Mittelfeld (Zierrat), damit die Tafel breit bleibt.
  const compact = hasDisk && rowsIn > 1;
  const height = !hasDisk
    ? column - gap
    : compact
      ? column - gap
      : Math.max(9, column + 2.2);
  const width = BOARD_W + (hasDisk ? DISK_W : 2 * SIDE_W - 0.8);
  const x0 = hasDisk ? (BOARD_W - width) / 2 : 0;
  const xDisk = width / 2 - DISK_W / 2 - 0.2;
  const yIn = height / 2 - margin - frameIn / 2;
  const yOut = -height / 2 + margin + frameOut / 2;
  const frameMid = hasDisk && !compact ? height - column : 0;
  const yMid = yIn - frameIn / 2 - gap - frameMid / 2;

  const board = new THREE.Group();
  board.rotation.x = -FUNK_ELEVATION;
  stage.scene.add(board);
  const backplate = mesh(
    new THREE.BoxGeometry(width, height, 0.3),
    material("#16213f", { roughness: 0.9 }),
    [0, 0, -0.15],
  );
  backplate.castShadow = false;
  board.add(backplate);
  const bolt = new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10);
  const boltMaterial = material("#96b3df", { metalness: 0.5, roughness: 0.4 });
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const screw = mesh(bolt, boltMaterial, [
        sx * (width / 2 - 0.3),
        sy * (height / 2 - 0.3),
        0.05,
      ]);
      screw.rotation.x = Math.PI / 2;
      board.add(screw);
    }
  const frameMaterial = material("#243a6e", { roughness: 0.7 });
  const frame = (y: number, h: number) => {
    const piece = mesh(
      new THREE.BoxGeometry(BOARD_W - 0.8, h, 0.22),
      frameMaterial,
      [x0, y, 0.11],
    );
    board.add(piece);
  };
  frame(yIn, frameIn);
  frame(yOut, frameOut);
  if (hasDisk) {
    const midMaterial = material("#1b2c55", { roughness: 0.8 });
    if (!compact)
      board.add(
        mesh(
          new THREE.BoxGeometry(BOARD_W - 0.8, frameMid, 0.16),
          midMaterial,
          [x0, yMid, 0.08],
        ),
      );
    board.add(
      mesh(
        new THREE.BoxGeometry(DISK_W - 0.4, height - margin * 2, 0.16),
        midMaterial,
        [xDisk, 0, 0.08],
      ),
    );
  }

  // --- Eingang: Lochstreifen --------------------------------------------------
  const stripW = BOARD_W - 1.6;
  const stripH = 1.3 * rowsIn;
  const lit = new Float32Array(message.length);
  const marks: string[] = Array.from({ length: message.length }, (_, i) =>
    bitLabel(kind, i),
  );
  // Hamming-Blöcke haben nur 7 Zeichen je Zeile: breitere Felder, größere Beschriftung.
  const perRow = kind === "hammingMessage" ? 10 : PER_ROW;
  const cell = stripW / perRow;
  const strip = canvasPanel(stripW, stripH, 140, (ctx, w, h) => {
    const unit = w / stripW;
    ctx.fillStyle = "#efe3c2";
    roundedRect(ctx, 0, 0, w, h, 14);
    ctx.fill();
    // Führungslöcher am Rand jeder Zeile.
    ctx.fillStyle = "rgba(60,48,30,0.35)";
    const rowH = h / rowsIn;
    for (let r = 0; r < rowsIn; r++)
      for (let x = 0.3 * unit; x < w; x += 0.62 * unit) {
        ctx.beginPath();
        ctx.arc(x, r * rowH + 0.1 * unit, 0.045 * unit, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, (r + 1) * rowH - 0.1 * unit, 0.045 * unit, 0, Math.PI * 2);
        ctx.fill();
      }
    rows.forEach((row, r) => {
      const left = ((perRow - row.text.length) / 2) * cell * unit;
      if (kind === "hammingMessage") {
        ctx.fillStyle = "#5a4a2a";
        ctx.font = `800 ${Math.round(0.3 * cell * unit)}px ${FONT}`;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(`Block ${r}`, left - 0.15 * unit, r * rowH + rowH * 0.5);
      }
      [...row.text].forEach((char, c) => {
        const index = row.start + c;
        const x = left + c * cell * unit;
        const y = r * rowH;
        const glow = lit[index];
        ctx.fillStyle =
          glow > 0.02 ? mixColour("#efe3c2", GOLD, glow) : "#efe3c2";
        roundedRect(
          ctx,
          x + 0.04 * unit,
          y + 0.2 * unit,
          cell * unit - 0.08 * unit,
          rowH - 0.4 * unit,
          0.1 * unit,
        );
        ctx.fill();
        if (glow > 0.02) {
          ctx.strokeStyle = mixColour("#c9a64a", "#ff9d3d", glow);
          ctx.lineWidth = 0.03 * unit;
          ctx.stroke();
        }
        if (char === " ") return;
        ctx.fillStyle = INK;
        ctx.font = `800 ${Math.round(0.66 * cell * unit)}px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(char, x + (cell * unit) / 2, y + rowH * 0.46);
        // Unter dem Buchstaben: Antwort (falls vorhanden) oder Lochmuster des Alphabet-Index.
        if (marks[index]) {
          ctx.fillStyle = "#8a3b00";
          const size = kind === "hammingMessage" ? 0.36 : 0.3;
          ctx.font = `800 ${Math.round(size * cell * unit)}px ${FONT}`;
          ctx.fillText(marks[index], x + (cell * unit) / 2, y + rowH * 0.8);
        } else {
          const bits = ALPHABET.indexOf(char) + 1;
          for (let b = 0; b < 5; b++) {
            ctx.fillStyle =
              bits & (16 >> b) ? "#2a2f4d" : "rgba(60,48,30,0.18)";
            ctx.beginPath();
            ctx.arc(
              x + cell * unit * (0.2 + 0.15 * b),
              y + rowH * 0.8,
              0.032 * unit,
              0,
              Math.PI * 2,
            );
            ctx.fill();
          }
        }
      });
    });
  });
  strip.mesh.position.set(x0, yIn - 0.2, 0.25);
  board.add(strip.mesh);
  const labelIn = tag("FUNKSPRUCH · EINGANG", 5.6);
  labelIn.mesh.position.set(
    x0 - BOARD_W / 2 + 0.4 + 2.8,
    yIn + frameIn / 2 - 0.3,
    0.25,
  );
  board.add(labelIn.mesh);

  // --- Ausgang: Leuchtschrift ----------------------------------------------------
  const outW = BOARD_W - 1.6;
  const outH = 1.3 * rowsOut;
  let outputShown: OutputLine[] = [];
  const display = canvasPanel(outW, outH, 140, (ctx, w, h) => {
    const unit = w / outW;
    ctx.fillStyle = "#0a1220";
    roundedRect(ctx, 0, 0, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = "rgba(150,179,223,0.35)";
    ctx.lineWidth = 0.04 * unit;
    ctx.stroke();
    const rowH = h / rowsOut;
    const shown = outputShown.slice(-rowsOut);
    shown.forEach(({ text: line, numbers }, r) => {
      let size = 0.74 * cell * unit;
      ctx.font = `800 ${Math.round(size)}px ${FONT}`;
      const natural =
        Math.max(1, line.length) * cell * unit * (numbers ? 0.6 : 0.98);
      const available = w - 0.6 * unit;
      if (natural > available) size *= available / natural;
      ctx.font = `800 ${Math.round(size)}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "#ff9d3d";
      ctx.shadowBlur = 0.18 * unit;
      ctx.fillStyle = "#ffd26a";
      // Einzelne Zeichen im Raster, damit die Schrift wie eine Anzeige wirkt.
      if (!numbers && !/\s\s/.test(line) && natural <= available) {
        const left = (w - line.length * cell * unit) / 2;
        [...line].forEach((char, c) => {
          ctx.fillText(
            char,
            left + (c + 0.5) * cell * unit,
            r * rowH + rowH * 0.52,
          );
        });
      } else ctx.fillText(line, w / 2, r * rowH + rowH * 0.52);
      ctx.shadowBlur = 0;
    });
    if (!shown.length) {
      ctx.fillStyle = "rgba(255,210,106,0.25)";
      ctx.font = `800 ${Math.round(0.5 * cell * unit)}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("· · · ·", w / 2, rowH * 0.52);
    }
  });
  display.mesh.position.set(x0, yOut - 0.2, 0.25);
  board.add(display.mesh);
  const labelOut = tag("ANTWORT · AUSGANG", 5.0);
  labelOut.mesh.position.set(
    x0 - BOARD_W / 2 + 0.4 + 2.5,
    yOut + frameOut / 2 - 0.3,
    0.25,
  );
  board.add(labelOut.mesh);

  // --- Mitte: Scheibe -----------------------------------------------------------
  const letters = [...ALPHABET];
  const numbers = letters.map((_, i) => String(i));
  const highlight = new Set<number>();
  if (kind === "crack" || kind === "crackFull") highlight.add(4); // E: häufigster Buchstabe im Deutschen
  const diskR = 3.2;
  const innerR = 2.1;
  let diskOuter: Panel | null = null;
  let diskHub: Panel | null = null;
  let inner: THREE.Group | null = null;
  let hubText = ["", ""];
  if (hasDisk) {
    const disk = new THREE.Group();
    disk.position.set(xDisk, -0.15, 0.16);
    board.add(disk);
    const rim = mesh(
      new THREE.CylinderGeometry(diskR + 0.12, diskR + 0.12, 0.2, 48),
      material("#0f1b3d", { metalness: 0.3 }),
      [0, 0, 0.05],
    );
    rim.rotation.x = Math.PI / 2;
    disk.add(rim);
    diskOuter = canvasPanel(diskR * 2, diskR * 2, 150, (ctx, w) => {
      const c = w / 2;
      ctx.fillStyle = "#27509b";
      ctx.beginPath();
      ctx.arc(c, c, c, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(219,231,255,0.5)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(c, c, c * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      drawRing(ctx, w, letters, 0.84, 0.15, "#f1f3f7", highlight);
    });
    diskOuter.mesh.position.z = 0.16;
    disk.add(diskOuter.mesh);
    inner = new THREE.Group();
    inner.position.z = 0.2;
    disk.add(inner);
    const innerDisk = mesh(
      new THREE.CylinderGeometry(innerR, innerR, 0.12, 48),
      material("#dbe7ff", { roughness: 0.6 }),
      [0, 0, 0],
    );
    innerDisk.rotation.x = Math.PI / 2;
    inner.add(innerDisk);
    const innerFace = canvasPanel(innerR * 2, innerR * 2, 150, (ctx, w) => {
      const c = w / 2;
      ctx.fillStyle = "#dbe7ff";
      ctx.beginPath();
      ctx.arc(c, c, c, 0, Math.PI * 2);
      ctx.fill();
      drawRing(
        ctx,
        w,
        turns ? letters : numbers,
        0.74,
        turns ? 0.17 : 0.15,
        INK,
      );
      // Strich am Buchstaben A (zeigt die Verschiebung).
      ctx.strokeStyle = "#c2410c";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(c, c - c * 0.93);
      ctx.lineTo(c, c - c * 0.9 + 14);
      ctx.stroke();
    });
    innerFace.mesh.position.z = 0.075;
    inner.add(innerFace.mesh);
    innerFace.redraw();
    diskHub = canvasPanel(2.1, 2.1, 130, (ctx, w) => {
      const c = w / 2;
      ctx.fillStyle = "#0f1b3d";
      ctx.beginPath();
      ctx.arc(c, c, c, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#96b3df";
      ctx.font = `800 ${Math.round(w * 0.12)}px ${FONT}`;
      ctx.fillText(hubText[0], c, c - w * 0.22);
      ctx.fillStyle = GOLD;
      ctx.font = `800 ${Math.round(w * (hubText[1].length > 3 ? 0.26 : 0.4))}px ${FONT}`;
      ctx.fillText(hubText[1], c, c + w * 0.08);
    });
    diskHub.mesh.position.z = 0.4;
    disk.add(diskHub.mesh);
    // Zeiger auf Stelle 0 (A) am äußeren Ring.
    const pointer = mesh(
      new THREE.ConeGeometry(0.28, 0.55, 3),
      material(GOLD, { emissive: "#ffb830", emissiveIntensity: 0.7 }),
      [0, diskR + 0.42, 0.25],
    );
    pointer.rotation.z = Math.PI;
    disk.add(pointer);
  }

  // --- Lautsprecher, Antenne, Pegelanzeige --------------------------------------
  const sideX = hasDisk ? 3.9 : width / 2 - SIDE_W / 2;
  const steel = material("#4b6fb5", { metalness: 0.4, roughness: 0.4 });
  const dark = material("#0f1830", { roughness: 0.6 });
  const speaker = new THREE.Group();
  speaker.position.set(x0 - sideX, hasDisk ? yMid : height / 2 - 2, 0.16);
  speaker.scale.setScalar(hasDisk ? Math.min(1, frameMid / 3.2) : 0.95);
  speaker.visible = !compact;
  board.add(speaker);
  speaker.add(
    mesh(
      new THREE.BoxGeometry(2.0, 2.9, 0.7),
      material("#2f4a8a", { roughness: 0.6 }),
      [0, 0, 0.35],
    ),
  );
  const cone = new THREE.Group();
  cone.position.z = 0.72;
  speaker.add(cone);
  // Hochtöner oben, Tieftöner unten: je zwei Ringe und eine Kappe.
  (
    [
      [0, 0.85, 0.36],
      [0, -0.5, 0.78],
    ] as const
  ).forEach(([cx, cy, radius]) => {
    const outer = mesh(
      new THREE.CylinderGeometry(radius, radius, 0.1, 28),
      dark,
      [cx, cy, 0],
    );
    outer.rotation.x = Math.PI / 2;
    const middle = mesh(
      new THREE.CylinderGeometry(radius * 0.7, radius * 0.7, 0.1, 28),
      steel,
      [cx, cy, 0.05],
    );
    middle.rotation.x = Math.PI / 2;
    const dome = mesh(
      new THREE.SphereGeometry(radius * 0.32, 12, 8),
      material("#dbe7ff"),
      [cx, cy, 0.1],
    );
    cone.add(outer, middle, dome);
  });

  const antenna = new THREE.Group();
  antenna.position.set(x0 + sideX, hasDisk ? yMid - 0.2 : -0.2, 0.16);
  antenna.scale.setScalar(hasDisk ? Math.min(0.75, frameMid / 4.2) : 0.75);
  antenna.visible = !compact;
  board.add(antenna);
  antenna.add(
    mesh(
      new THREE.BoxGeometry(1.5, 0.5, 0.7),
      material("#2f4a8a"),
      [0, -1.4, 0.35],
    ),
  );
  antenna.add(
    mesh(
      new THREE.CylinderGeometry(0.07, 0.09, 2.6, 10),
      steel,
      [0, -0.1, 0.4],
    ),
  );
  const dish = new THREE.Group();
  dish.position.set(0, 1.2, 0.5);
  antenna.add(dish);
  const dishShell = mesh(
    new THREE.SphereGeometry(0.95, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.3),
    new THREE.MeshStandardMaterial({
      color: "#dbe7ff",
      roughness: 0.45,
      metalness: 0.25,
      side: THREE.DoubleSide,
    }),
  );
  dishShell.rotation.x = -Math.PI / 2;
  dish.add(dishShell);
  const lampMaterial = new THREE.MeshStandardMaterial({
    color: "#ff6b4a",
    emissive: "#ff3d1f",
    emissiveIntensity: 0.8,
  });
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 8),
    lampMaterial,
  );
  lamp.position.set(0, 0, 0.6);
  dish.add(lamp);
  const waveGeometry = new THREE.TorusGeometry(0.5, 0.045, 6, 32);
  const waves = [0, 1, 2].map(() => {
    const wave = new THREE.Mesh(
      waveGeometry,
      new THREE.MeshBasicMaterial({
        color: "#ffd66b",
        transparent: true,
        opacity: 0,
      }),
    );
    wave.position.set(0, 1.2, 1.15);
    antenna.add(wave);
    return wave;
  });
  const setWaves = (progress: number, outgoing: boolean) => {
    waves.forEach((wave, k) => {
      const local = (progress * 1.6 - k * 0.25) % 1.6;
      const t = Math.min(1, Math.max(0, local / 1.2));
      const size = outgoing ? 0.4 + t * 2.0 : 2.4 - t * 2.0;
      wave.scale.setScalar(progress > 0 && progress < 1 ? size : 0.001);
      (wave.material as THREE.MeshBasicMaterial).opacity =
        progress > 0 && progress < 1 ? 0.8 * (1 - t) : 0;
    });
  };

  const bars: THREE.Mesh[] = [];
  const yBars = -height / 2 + 1.3;
  if (!hasDisk) {
    const barMaterial = material("#96b3df", {
      emissive: "#5b84c4",
      emissiveIntensity: 0.5,
    });
    const barGeometry = new THREE.BoxGeometry(0.12, 1, 0.3);
    for (let i = 0; i < 12; i++) {
      const bar = mesh(barGeometry, barMaterial, [
        -sideX + (i - 5.5) * 0.17,
        yBars,
        0.3,
      ]);
      bar.scale.y = 0.2;
      board.add(bar);
      bars.push(bar);
    }
  }
  const setLevel = (level: number, time: number) => {
    bars.forEach((bar, i) => {
      const height =
        0.2 +
        level * (0.35 + 0.65 * Math.abs(Math.sin(time * 13 + i * 1.7))) * 1.9;
      bar.scale.y = height;
      bar.position.y = yBars - 0.5 + height / 2;
    });
    const pulse = 1 + level * 0.6 * Math.abs(Math.sin(time * 22));
    cone.scale.set(1, 1, pulse);
  };
  setLevel(0, 0);

  // --- Zustände ---------------------------------------------------------------------
  let angle = 0;
  const applyAngle = (steps: number) => {
    angle = steps;
    if (inner) inner.rotation.z = steps * STEP;
  };
  const setHub = (view: FunkView) => {
    if (keyed)
      hubText = ["SCHLÜSSEL", view.read >= 1 ? String(inputs[0]) : "?"];
    else if (kind === "crack")
      hubText = [
        "SCHLÜSSEL",
        typeof view.output[0] === "number" ? String(view.output[0]) : "?",
      ];
    else hubText = ["STELLE", "A = 0"];
    diskHub?.redraw();
  };
  /** Aufgabe „position“: Antworten stehen unter den Buchstaben und leuchten auf der Scheibe. */
  let answered = -1;
  const showAnswers = (view: FunkView, upto: number) => {
    if (kind !== "position" || upto === answered) return;
    answered = upto;
    marks.fill("");
    highlight.clear();
    view.output.slice(0, upto).forEach((value, i) => {
      if (typeof value !== "number") return;
      if (value >= 0 && value < 26) highlight.add(value);
      if (i < marks.length) marks[i] = String(value);
    });
    strip.redraw();
    diskOuter?.redraw();
  };
  const sweep = (progress: number) => {
    const head = progress * (message.length + 4);
    for (let i = 0; i < message.length; i++)
      lit[i] = i < head ? Math.max(0.4, 1 - (head - i) / 4) : 0;
    strip.redraw();
  };
  const setOutput = (view: FunkView, typed: number) => {
    outputShown = outputLines(view.output, typed);
    display.redraw();
  };
  const textRead = (view: FunkView) => view.read >= inputs.length;
  const lastLength = (view: FunkView) =>
    view.output.length ? shortText(view.output.at(-1)!).length : 0;

  const show = (view: FunkView) => {
    sweep(textRead(view) ? 1 : 0);
    answered = -1;
    showAnswers(view, view.output.length);
    applyAngle(keyOf(view));
    setHub(view);
    setOutput(view, lastLength(view));
    setWaves(0, true);
    setLevel(0, 0);
    stage.render();
  };

  const play = (
    from: FunkView,
    to: FunkView,
    speed: number,
    done: () => void,
  ) => {
    const rate = 1 / Math.max(speed, 0.25);
    const sweeping = !textRead(from) && textRead(to);
    const dSweep = sweeping
      ? Math.min(1500, 520 + 45 * message.length) * rate
      : 0;
    const fromKey = keyOf(from);
    const toKey = keyOf(to);
    const turning = fromKey !== toKey;
    const dTurn = turning ? 700 * rate : 0;
    const added = to.output.length > from.output.length;
    const dType = added ? Math.min(1100, 380 + 40 * lastLength(to)) * rate : 0;
    const total = Math.max(dSweep, dTurn, dType, 1);
    const delta = ((toKey - fromKey + 39) % 26) - 13; // kürzester Drehweg
    let hubDone = false;
    return animate(
      stage,
      total,
      (_t, raw) => {
        const time = raw * total;
        if (sweeping) sweep(Math.min(1, time / dSweep));
        if (turning)
          applyAngle(fromKey + delta * ease(Math.min(1, time / dTurn)));
        if (turning && !hubDone && time >= dTurn * 0.5) {
          hubDone = true;
          setHub(to);
        }
        if (added) {
          const progress = Math.min(1, time / dType);
          setOutput(to, Math.ceil(progress * lastLength(to)));
          showAnswers(
            to,
            progress > 0.6 ? to.output.length : to.output.length - 1,
          );
        }
        const busy =
          raw < 1
            ? Math.min(
                1,
                (sweeping ? 1 : 0) + (added ? 1 : 0) + (turning ? 0.5 : 0),
              )
            : 0;
        setLevel(busy, time / 1000);
        setWaves(
          added
            ? Math.min(0.999, time / dType)
            : sweeping
              ? Math.min(0.999, time / dSweep)
              : 0,
          added,
        );
      },
      () => {
        show(to);
        done();
      },
    );
  };

  const idle = (seconds: number) => {
    lampMaterial.emissiveIntensity = 0.55 + 0.45 * Math.sin(seconds * 3.2);
    dish.rotation.z = Math.sin(seconds * 0.5) * 0.18;
  };

  // Schrift erst nach dem Laden der Schriftart sauber zeichnen.
  strip.redraw();
  labelIn.redraw();
  labelOut.redraw();
  diskOuter?.redraw();
  diskHub?.redraw();
  display.redraw();
  document.fonts?.ready.then(() => {
    [strip, labelIn, labelOut, display, diskOuter, diskHub].forEach((panel) =>
      panel?.redraw(),
    );
    stage.render();
  });
  const snapshot = () => ({
    steps: angle,
    lines: outputShown.map((line) => line.text),
    read: [...lit].filter((value) => value > 0).length,
    marks: [...marks],
  });
  return { board, show, play, idle, snapshot };
}
