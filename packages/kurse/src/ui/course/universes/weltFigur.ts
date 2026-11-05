import * as THREE from "three";
import { buildNutrotto } from "../gardenAssets/nutrotto";
import { keepSnoutClear } from "../gardenAssets/nutrottoScarf";
import { LOOK_COLORS } from "../gardenAssets/nutrottoLook";
import type { NutrottoRig } from "../NutrottoAnimation";

/**
 * Nutrotto bzw. Nutrina als kleine Begleitfigur in einer Anwendungswelt (Schildkröte: reitet auf dem Panzer, Malroboter:
 * steht am Rand der Leinwand). Dieselbe Figur wie im Garten (`buildNutrotto`, Aussehen nach Adresse/Konto), hier nur mit
 * eigener Haltung: Arme, Kopf, Neigung und kurze Gesten. Es läuft keine Dauerschleife: gezeichnet wird nur während einer
 * Geste (und wenn die Ansicht selbst zeichnet). Bei reduzierter Bewegung gibt es keine Bewegung, nur Zustandswechsel:
 * eine Geste setzt ihre gehaltene Endhaltung, bis die nächste kommt.
 */

export type ArmPose = { x: number; out: number; elbow: number };
export interface FigurPose {
  /** Neigung des ganzen Körpers: positiv = nach hinten (weg von der Blickrichtung), das Gesicht hebt sich zur Kamera */
  lean: number;
  /** Seitliche Neigung (Drehen: nach innen lehnen) */
  roll: number;
  /** Körper um die Hochachse gegen die Grundrichtung */
  yaw: number;
  headPitch: number;
  headYaw: number;
  headRoll: number;
  /** 0 = Augen offen, 1 = fröhlich zugekniffen */
  squint: number;
  tailWag: number;
  /** Anheben der ganzen Figur (Hüpfer), in Figurenlängen (1 = Körperhöhe der Figur im Garten) */
  hop: number;
  arms: [ArmPose, ArmPose];
}

/** Ruhe: Arme hängen locker, Kopf geradeaus. */
export const restPose = (): FigurPose => ({
  lean: 0,
  roll: 0,
  yaw: 0,
  headPitch: 0,
  headYaw: 0,
  headRoll: 0,
  squint: 0,
  tailWag: 0,
  hop: 0,
  arms: [
    { x: 0.05, out: 0.18, elbow: 0.08 },
    { x: 0.05, out: 0.18, elbow: 0.08 },
  ],
});

export type Geste = "nicken" | "schief" | "applaus" | "jubel";
/** Dauer der Gesten in Sekunden */
export const GESTE_DAUER: Record<Geste, number> = { nicken: 0.9, schief: 1.1, applaus: 2.2, jubel: 2.2 };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number, a: number, b: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
/** Weiche Glocke: 0 bis a, steigt bis b, hält bis c, fällt bis d */
const bell = (t: number, a: number, b: number, c: number, d: number) => smooth(t, a, b) * (1 - smooth(t, c, d));

/** Wirkung einer Geste zur Zeit `t`: Zusätze zur Haltung und der Anteil (0 bis 1), mit dem `arms` die Haltung der Arme ersetzt. */
export interface GesteWirkung {
  headPitch: number;
  headRoll: number;
  squint: number;
  tailWag: number;
  hop: number;
  armWeight: number;
  arms: [ArmPose, ArmPose];
}
const keineWirkung = (): GesteWirkung => ({
  headPitch: 0,
  headRoll: 0,
  squint: 0,
  tailWag: 0,
  hop: 0,
  armWeight: 0,
  arms: [
    { x: 0, out: 0, elbow: 0 },
    { x: 0, out: 0, elbow: 0 },
  ],
});

/**
 * `reduced`: keine Bewegung, die Geste steht in ihrer gehaltenen Endhaltung (nicken: Kopf leicht gesenkt, schief: Kopf
 * geneigt, applaus/jubel: Arme oben, Augen zu).
 */
export function gesteWirkung(kind: Geste, t: number, reduced = false): GesteWirkung {
  const w = keineWirkung();
  const dauer = GESTE_DAUER[kind];
  if (!reduced && (t <= 0 || t >= dauer)) return w;
  const u = reduced ? 0.5 : t / dauer;
  if (kind === "nicken") {
    // zweimal kurz zunicken, das zweite Mal schon leiser
    const dip = reduced ? 1 : Math.abs(Math.sin(2 * Math.PI * u)) * (1 - 0.3 * u);
    w.headPitch = 0.6 * dip;
    w.squint = 0.85 * dip;
    return w;
  }
  if (kind === "schief") {
    const k = reduced ? 1 : bell(u, 0, 0.25, 0.7, 1);
    w.headRoll = 0.42 * k;
    w.headPitch = -0.05 * k;
    w.squint = 0.35 * k;
    return w;
  }
  // Applaus (am Rand der Leinwand) und Jubel (auf dem Panzer): Arme vor der Brust bzw. hoch, Augen fröhlich zu
  const k = reduced ? 1 : bell(u, 0, 0.12, 0.85, 1);
  w.armWeight = k;
  w.squint = 0.75 * k;
  w.headPitch = -0.14 * k;
  if (kind === "applaus") {
    // die Pfoten treffen sich vor der Brust; dreieinhalb Mal pro Sekunde
    const clap = reduced ? 0 : 0.5 + 0.5 * Math.cos(2 * Math.PI * 3.5 * t);
    const arm = { x: 1.45, out: -(0.4 + 0.2 * clap), elbow: 0.95 };
    w.arms = [arm, { ...arm }];
    w.tailWag = reduced ? 0 : Math.sin(t * 17) * 0.3 * k;
  } else {
    const hop = reduced ? 0 : Math.max(0, Math.sin(t * 2 * Math.PI * 1.6)) * 0.12 * k;
    // Arme in V-Form nach oben außen (von schräg oben gut zu sehen), Kopf im Nacken
    const arm = { x: 1.25, out: 1.4, elbow: -0.1 };
    w.arms = [arm, { ...arm }];
    w.headPitch = -0.3 * k;
    w.hop = hop;
    w.tailWag = reduced ? 0 : Math.sin(t * 17) * 0.3 * k;
  }
  return w;
}

const prefersReduced = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export interface WeltFigurOptions {
  /** Neu zeichnen (die Ansicht ruft ihr `stage.render()`) */
  render?: () => void;
  /** Wird gerufen, wenn eine Geste beginnt (Art) oder endet/gelöscht wird (null), z. B. um Zubehör umzuschalten */
  onGeste?: (kind: Geste | null) => void;
  /** Pro gezeichnetem Bild einer Geste (Zeit in s, bei gehaltener Endhaltung 0 mit `held`), z. B. für Sterne */
  onTick?: (kind: Geste, t: number, held: boolean) => void;
  /** Bewegung vermeiden; Standard: Einstellung des Browsers */
  reduced?: () => boolean;
}

/** Punkt der Pfote im Raum des Ellbogens (siehe nutrotto.ts: Pfote sitzt dort) */
const PAW_POINT = new THREE.Vector3(0.02, -0.145 - 0.0, -0.09);

export class WeltFigur {
  readonly rig: NutrottoRig;
  /** Wird von der Ansicht platziert und skaliert; darin liegt die Figur, deren Füße im Ursprung stehen. */
  readonly group = new THREE.Group();
  /** Neigung und Drehung des Körpers um die Füße */
  readonly tilt = new THREE.Group();
  readonly base: FigurPose = restPose();
  /** Zuletzt gespielte Geste: `at` = Beginn (ms), bleibt bei reduzierter Bewegung stehen */
  private gesture: { kind: Geste; start: number; held: boolean } | null = null;
  private frame = 0;
  private readonly render: () => void;
  private readonly isReduced: () => boolean;
  private readonly onTick?: (kind: Geste, t: number, held: boolean) => void;
  private readonly onGeste?: (kind: Geste | null) => void;
  private tailBase: { x: number; y: number }[];

  constructor(options: WeltFigurOptions = {}) {
    this.render = options.render ?? (() => {});
    this.isReduced = options.reduced ?? prefersReduced;
    this.onGeste = options.onGeste;
    this.onTick = options.onTick;
    this.rig = buildNutrotto();
    this.tilt.add(this.rig.group);
    this.group.add(this.tilt);
    this.rig.group.traverse((o) => {
      o.castShadow = true;
    });
    this.dress();
    this.tailBase = this.rig.tail.map(({ x, y }) => ({ x, y }));
    this.apply();
  }

  /**
   * Für die kleine Darstellung: ein kräftiger Schal-Kragen in der Farbe der Figur (blau bzw. korallenrot) um den Hals und,
   * bei Nutrina, die Ohrblüte größer. So sind beide Figuren auch klein am Schal und an der Blüte zu unterscheiden.
   */
  private dress() {
    const look = this.rig.head.userData.look as "nutrotto" | "nutrina" | undefined;
    const colour = LOOK_COLORS[look ?? "nutrotto"].scarf;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.062, 10, 28), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.6 }));
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(1.12, 1, 0.9);
    collar.position.set(0, 0.5, 0.0);
    collar.castShadow = true;
    this.rig.body.add(collar);
    const flower = this.rig.head.getObjectByName("Ohrblüte");
    if (flower) flower.scale.setScalar(2.1);
    this.rig.head.traverse((o) => {
      if (o.name === "Wimper") (o as THREE.Mesh).scale.setScalar(1.5);
    });
  }

  /** Grundhaltung ändern (Arme, Neigung, Blick); zeichnet nicht selbst. */
  setBase(p: Partial<Omit<FigurPose, "arms">> & { arms?: Partial<[ArmPose, ArmPose]> }) {
    const { arms, ...rest } = p;
    Object.assign(this.base, rest);
    if (arms?.[0]) this.base.arms[0] = arms[0];
    if (arms?.[1]) this.base.arms[1] = arms[1];
    this.apply();
  }

  /** Geste starten (ersetzt eine laufende). Bei reduzierter Bewegung steht sie gleich in der Endhaltung. */
  play(kind: Geste) {
    this.stopLoop();
    this.onGeste?.(kind);
    if (this.isReduced()) {
      this.gesture = { kind, start: 0, held: true };
      this.apply();
      this.render();
      return;
    }
    this.gesture = { kind, start: performance.now(), held: false };
    const tick = (now: number) => {
      const g = this.gesture;
      if (!g || g.held) return;
      const t = (now - g.start) / 1000;
      if (t >= GESTE_DAUER[g.kind]) {
        this.gesture = null;
        this.frame = 0;
        this.onGeste?.(null);
        this.apply();
        this.render();
        return;
      }
      this.apply();
      this.render();
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  /** Geste beenden und zur Grundhaltung zurück (neue Aufgabe, nächster Schritt bei reduzierter Bewegung). */
  clear() {
    this.stopLoop();
    if (!this.gesture) return;
    this.gesture = null;
    this.onGeste?.(null);
    this.apply();
  }

  get playing() {
    return !!this.gesture && !this.gesture.held;
  }

  private stopLoop() {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  dispose() {
    this.stopLoop();
    this.gesture = null;
  }

  /** Haltung der aktuellen Zeit (Grundhaltung plus Geste) auf das Gerüst schreiben. */
  apply(now = performance.now()) {
    const g = this.gesture;
    const wirkung = g
      ? gesteWirkung(g.kind, g.held ? 0 : (now - g.start) / 1000, g.held)
      : keineWirkung();
    if (g) this.onTick?.(g.kind, g.held ? 0 : (now - g.start) / 1000, g.held);
    const p = this.base;
    const { rig } = this;
    this.tilt.rotation.set(p.lean, p.yaw, p.roll);
    this.tilt.position.y = wirkung.hop;
    rig.head.rotation.set(p.headPitch + wirkung.headPitch, p.headYaw, p.headRoll + wirkung.headRoll);
    keepSnoutClear(rig.head);
    const eyes = 1 - 0.85 * Math.max(p.squint, wirkung.squint);
    for (const eye of rig.eyes) eye.scale.y = eyes;
    rig.arms.forEach((arm, i) => {
      const side = i ? 1 : -1;
      const mixed = {
        x: p.arms[i].x + (wirkung.arms[i].x - p.arms[i].x) * wirkung.armWeight,
        out: p.arms[i].out + (wirkung.arms[i].out - p.arms[i].out) * wirkung.armWeight,
        elbow: p.arms[i].elbow + (wirkung.arms[i].elbow - p.arms[i].elbow) * wirkung.armWeight,
      };
      arm.rotation.x = mixed.x;
      arm.rotation.z = side * mixed.out;
      rig.elbows[i].rotation.x = mixed.elbow;
    });
    rig.armSkins?.forEach((skin) => skin.update());
    if (p.tailWag || wirkung.tailWag) {
      rig.tail.forEach(({ joint }, i) => {
        joint.rotation.y = this.tailBase[i].y + (p.tailWag + wirkung.tailWag) * (i ? 0.35 : 1);
      });
      rig.tailSkin?.update();
    }
  }

  /** Pfotenspitze (Punkt der Pfote) im Raum von `space` (Standard: Elternraum der Figur). */
  pawAt(arm: 0 | 1, space?: THREE.Object3D, out = new THREE.Vector3()) {
    const target = space ?? this.group.parent;
    this.group.updateWorldMatrix(true, true);
    this.rig.elbows[arm].localToWorld(out.set(arm ? PAW_POINT.x : -PAW_POINT.x, PAW_POINT.y, PAW_POINT.z));
    if (target) {
      target.updateWorldMatrix(true, false);
      target.worldToLocal(out);
    }
    return out;
  }

  /**
   * Arm so stellen, dass die Pfote bei `target` (im Raum von `space`) liegt: Schulterwinkel nach vorn und zur Seite werden
   * numerisch gesucht (Gauss-Newton, Ellbogen fest). Gibt den verbleibenden Abstand zurück.
   */
  reach(arm: 0 | 1, target: THREE.Vector3, elbow: number, space?: THREE.Object3D) {
    const side = arm ? 1 : -1;
    const cur = { ...this.base.arms[arm], elbow };
    const here = new THREE.Vector3();
    const probe = new THREE.Vector3();
    const measure = (x: number, out: number, into: THREE.Vector3) => {
      this.rig.arms[arm].rotation.x = x;
      this.rig.arms[arm].rotation.z = side * out;
      this.rig.elbows[arm].rotation.x = elbow;
      return this.pawAt(arm, space, into);
    };
    // Start in der Mitte des Stellbereichs, damit die Suche nicht in der Beuge hängen bleibt
    let { x, out } = { x: Math.max(0.3, cur.x), out: cur.out };
    const h = 1e-3;
    let dist = Infinity;
    for (let i = 0; i < 24; i++) {
      measure(x, out, here);
      const error = target.clone().sub(here);
      dist = error.length();
      if (dist < 1e-4) break;
      const dx = measure(x + h, out, probe).clone().sub(here).divideScalar(h);
      const dout = measure(x, out + h, probe).clone().sub(here).divideScalar(h);
      // kleinste Quadrate für zwei Unbekannte: [dx dout] * [a b]^T = error
      const a11 = dx.dot(dx) + 1e-6,
        a12 = dx.dot(dout),
        a22 = dout.dot(dout) + 1e-6;
      const b1 = dx.dot(error),
        b2 = dout.dot(error);
      const det = a11 * a22 - a12 * a12;
      if (Math.abs(det) < 1e-12) break;
      const step = { x: (b1 * a22 - b2 * a12) / det, out: (a11 * b2 - a12 * b1) / det };
      const size = Math.max(Math.abs(step.x), Math.abs(step.out));
      const k = size > 0.5 ? 0.5 / size : 1;
      x = Math.max(-0.2, Math.min(3, x + step.x * k));
      out = Math.max(-0.9, Math.min(0.9, out + step.out * k));
    }
    measure(x, out, here);
    dist = target.distanceTo(here);
    this.base.arms[arm] = { x, out, elbow };
    this.apply();
    return dist;
  }
}
