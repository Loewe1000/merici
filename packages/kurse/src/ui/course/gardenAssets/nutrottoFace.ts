import * as THREE from "three";
import { PALETTE, material, mesh } from "./kit";

/**
 * Nutrottos Gesicht in vier Fassungen: C ("Freundlich") ist seit Oktober 2026 der Standard; "current" ist das frühere Gesicht,
 * A und B sind die beiden anderen Entwürfe.
 * Gemeinsam bleibt: Nutria-Schnurrhaare, orange Nagezähne (klein, aber sichtbar), runde Ohren, keine rosa Bäckchen.
 * Alles im Raum des Kopfes (−z ist vorn). Augen (`eyes`) blinzeln über ihre y-Skalierung, Pupillen (`pupils`) folgen dem Blick,
 * Ohren (`ears`) zucken; Lichtpunkte sitzen in der Pupille und wandern mit.
 *
 *  A "Kulleraugen":  große, tief sitzende, glänzende Augen mit zwei Lichtpunkten, kleine runde Schnauze, kleine Zähne
 *  B "Pausbacken":   weiche, runde Wangen, kurze Stupsschnauze mit glänzender Nase, winzige Zähne
 *  C "Freundlich":   Augenbrauen und ein kleines Lächeln, große runde Ohren, kleine Zähne
 */
export type FaceId = "current" | "a" | "b" | "c";
export const FACE_IDS: FaceId[] = ["current", "a", "b", "c"];
export const FACE_LABELS: Record<FaceId, string> = {
  current: "Aktuell",
  a: "A · Kulleraugen",
  b: "B · Pausbacken",
  c: "C · Freundlich",
};

/** Standardgesicht im Spiel und in der Galerie. */
export const DEFAULT_FACE: FaceId = "c";
/** Gesicht aus der Adresse (?nutrotto=a|b|c|current); ohne oder mit unbekanntem Wert gilt das Standardgesicht. */
export function faceFromSearch(search: string): FaceId {
  const value = new URLSearchParams(search).get("nutrotto")?.toLowerCase();
  return value === "a" || value === "b" || value === "c" || value === "current" ? value : DEFAULT_FACE;
}
export function pageFace(): FaceId {
  try {
    return typeof location === "undefined" ? DEFAULT_FACE : faceFromSearch(location.search);
  } catch {
    return DEFAULT_FACE;
  }
}

type V3 = [number, number, number];
type Eye = {
  at: V3;
  /** Halbachsen des weißen Augapfels */
  white: V3;
  /** Pupille: Mitte relativ zum Auge, Halbachsen */
  pupil: { at: V3; r: V3 };
  /** Lichtpunkte (Mitte relativ zur Pupille in x-Richtung nach innen gespiegelt, Halbachsen) */
  shine: { at: V3; r: V3 }[];
  /** Augenlid-Ring: dunkler Rand (Wimpernkranz) hinter dem Augapfel */
  rim?: V3;
};
type Spec = {
  eye: Eye;
  ear: { at: V3; r: V3; inner: V3; innerR: V3 };
  puff: { at: V3; r: V3 };
  /** weiche Wangen: zusätzliche Fellkugeln seitlich der Schnauze */
  cheek?: { at: V3; r: V3 };
  tooth: { at: V3; size: V3; tilt: number; color: string };
  nose: { at: V3; r: V3; shine?: { at: V3; r: V3 } };
  mouth: { at: V3; r: V3 };
  smile?: { half: number; y: number; z: number; drop: number };
  brow?: { at: V3; length: number; lift: number; tilt: number; width: number };
  whisker: { from: V3; reach: number; spread: number };
};

const CURRENT: Spec = {
  eye: {
    at: [0.145, 0.035, -0.236],
    white: [0.078, 0.084, 0.042],
    pupil: { at: [0.005, -0.002, -0.035], r: [0.038, 0.047, 0.026] },
    shine: [{ at: [0.01, 0.015, -0.058], r: [0.012, 0.013, 0.007] }],
  },
  ear: { at: [0.235, 0.205, 0.015], r: [0.09, 0.1, 0.046], inner: [0.002, 0, -0.038], innerR: [0.059, 0.071, 0.025] },
  puff: { at: [0.105, -0.085, -0.26], r: [0.126, 0.101, 0.108] },
  tooth: { at: [0.031, -0.1855, -0.329], size: [0.053, 0.088, 0.043], tilt: 0.07, color: "#ffe1a0" },
  nose: { at: [0, -0.095, -0.369], r: [0.071, 0.045, 0.044] },
  mouth: { at: [0, -0.17, -0.277], r: [0.11, 0.073, 0.055] },
  whisker: { from: [0.15, -0.075, -0.326], reach: 0.28, spread: 0.07 },
};

const ORANGE = "#ffc971";

const SPECS: Record<Exclude<FaceId, "current">, Spec> = {
  // A: Kulleraugen
  a: {
    eye: {
      at: [0.138, -0.012, -0.226],
      white: [0.094, 0.104, 0.044],
      pupil: { at: [0.004, -0.003, -0.034], r: [0.074, 0.086, 0.03] },
      shine: [
        { at: [0.026, 0.034, -0.066], r: [0.022, 0.025, 0.01] },
        { at: [-0.024, -0.036, -0.062], r: [0.011, 0.012, 0.007] },
      ],
    },
    ear: { at: [0.236, 0.2, 0.012], r: [0.108, 0.116, 0.05], inner: [0.002, 0, -0.04], innerR: [0.07, 0.08, 0.027] },
    puff: { at: [0.092, -0.1, -0.252], r: [0.112, 0.092, 0.094] },
    tooth: { at: [0.026, -0.158, -0.322], size: [0.04, 0.056, 0.032], tilt: 0.06, color: ORANGE },
    nose: { at: [0, -0.1, -0.35], r: [0.05, 0.036, 0.034], shine: { at: [0.012, 0.014, -0.025], r: [0.013, 0.008, 0.007] } },
    mouth: { at: [0, -0.15, -0.267], r: [0.08, 0.05, 0.04] },
    whisker: { from: [0.13, -0.095, -0.318], reach: 0.27, spread: 0.07 },
  },
  // B: Pausbacken
  b: {
    eye: {
      at: [0.152, 0.016, -0.221],
      white: [0.08, 0.088, 0.04],
      pupil: { at: [0.004, -0.003, -0.032], r: [0.054, 0.066, 0.028] },
      shine: [
        { at: [0.02, 0.026, -0.058], r: [0.017, 0.019, 0.009] },
        { at: [-0.019, -0.027, -0.054], r: [0.008, 0.009, 0.006] },
      ],
    },
    ear: { at: [0.228, 0.2, 0.02], r: [0.1, 0.108, 0.05], inner: [0.002, 0, -0.04], innerR: [0.064, 0.075, 0.026] },
    puff: { at: [0.082, -0.092, -0.248], r: [0.105, 0.088, 0.088] },
    cheek: { at: [0.165, -0.1, -0.15], r: [0.135, 0.11, 0.13] },
    tooth: { at: [0.022, -0.152, -0.318], size: [0.034, 0.045, 0.03], tilt: 0.06, color: ORANGE },
    nose: { at: [0, -0.088, -0.342], r: [0.058, 0.042, 0.04], shine: { at: [0.014, 0.016, -0.03], r: [0.015, 0.009, 0.008] } },
    mouth: { at: [0, -0.146, -0.262], r: [0.07, 0.044, 0.038] },
    whisker: { from: [0.135, -0.085, -0.312], reach: 0.27, spread: 0.075 },
  },
  // C: Freundlich
  c: {
    eye: {
      at: [0.148, 0.03, -0.232],
      white: [0.086, 0.094, 0.042],
      pupil: { at: [0.004, -0.004, -0.033], r: [0.06, 0.074, 0.029] },
      shine: [
        { at: [0.02, 0.028, -0.062], r: [0.018, 0.02, 0.009] },
        { at: [-0.02, -0.03, -0.058], r: [0.009, 0.01, 0.006] },
      ],
    },
    ear: { at: [0.24, 0.205, 0.015], r: [0.112, 0.118, 0.05], inner: [0.002, 0, -0.04], innerR: [0.074, 0.082, 0.027] },
    puff: { at: [0.095, -0.09, -0.255], r: [0.118, 0.094, 0.098] },
    tooth: { at: [0.026, -0.166, -0.324], size: [0.04, 0.054, 0.032], tilt: 0.06, color: ORANGE },
    nose: { at: [0, -0.094, -0.355], r: [0.056, 0.039, 0.037], shine: { at: [0.013, 0.014, -0.027], r: [0.014, 0.008, 0.007] } },
    mouth: { at: [0, -0.158, -0.27], r: [0.084, 0.05, 0.04] },
    smile: { half: 0.085, y: -0.128, z: -0.34, drop: 0.026 },
    brow: { at: [0.15, 0.135, -0.205], length: 0.11, lift: 0.028, tilt: 0.12, width: 0.0085 },
    whisker: { from: [0.14, -0.082, -0.322], reach: 0.275, spread: 0.07 },
  },
};

export type FaceParts = {
  eyes: THREE.Group[];
  pupils: THREE.Group[];
  ears: THREE.Group[];
  /** Punkte der Schnauze (Zähne, Nase, Mund; die Schnauzenbacken liegen schon in Ruhe leicht im Tuch unter dem Kinn) im Raum des Kopfes; Grundlage der Halstuch-Abstandsprüfung */
  snout: THREE.Vector3[];
};

const sphereUnit = new THREE.SphereGeometry(1, 22, 16);

/** Stichprobenpunkte auf einer Fläche (Ellipsoid oder Quader) in Kopfkoordinaten. */
function samples(object: THREE.Mesh): THREE.Vector3[] {
  object.updateMatrix();
  const position = object.geometry.getAttribute("position");
  const box = object.geometry instanceof THREE.BoxGeometry;
  const out: THREE.Vector3[] = [];
  // Quader: alle Ecken; Ellipsoid: jeder dritte Eckpunkt der vorderen Hälfte (die hintere steckt im Kopf)
  for (let i = 0; i < position.count; i += box ? 1 : 3) {
    const p = new THREE.Vector3().fromBufferAttribute(position, i);
    if (!box && p.z > 0.2) continue;
    out.push(p.applyMatrix4(object.matrix));
  }
  return out;
}

/** Baut Ohren, Augen, Schnauze, Zähne, Nase und Schnurrhaare an den Kopf (die Kopfkugel selbst baut der Aufrufer). */
export function buildFace(
  head: THREE.Group,
  face: FaceId,
  colors: { fur: string; furDark: string; muzzle: string } = PALETTE,
): FaceParts {
  const spec = face === "current" ? CURRENT : SPECS[face];
  const fur = material(colors.fur);
  const darkFur = material(colors.furDark);
  const muzzle = material(colors.muzzle);
  const black = material(PALETTE.black);
  const white = material("#fffaf0");
  const tooth = material(spec.tooth.color);
  const shiny = face !== "current";
  const eyes: THREE.Group[] = [], pupils: THREE.Group[] = [], ears: THREE.Group[] = [];
  const snoutMeshes: THREE.Mesh[] = [];
  const keep = (m: THREE.Mesh) => {
    m.userData.snout = true;
    snoutMeshes.push(m);
    return m;
  };
  if (spec.cheek)
    for (const side of [-1, 1])
      head.add(mesh(sphereUnit, fur, [side * spec.cheek.at[0], spec.cheek.at[1], spec.cheek.at[2]], spec.cheek.r));

  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(side * spec.ear.at[0], spec.ear.at[1], spec.ear.at[2]);
    ear.add(mesh(sphereUnit, darkFur, [0, 0, 0], spec.ear.r));
    ear.add(mesh(sphereUnit, muzzle, [side * spec.ear.inner[0], spec.ear.inner[1], spec.ear.inner[2]], spec.ear.innerR));
    head.add(ear);
    ears.push(ear);

    const e = spec.eye;
    const eye = new THREE.Group();
    eye.position.set(side * e.at[0], e.at[1], e.at[2]);
    eye.add(mesh(sphereUnit, white, [0, 0, 0], e.white));
    const pupil = new THREE.Group();
    pupil.add(mesh(sphereUnit, black, [-side * e.pupil.at[0], e.pupil.at[1], e.pupil.at[2]], e.pupil.r));
    for (const s of e.shine) {
      const light = mesh(sphereUnit, white, [-side * (e.pupil.at[0] + s.at[0]), s.at[1], s.at[2]], s.r);
      light.castShadow = false;
      pupil.add(light);
    }
    eye.add(pupil);
    head.add(eye);
    eyes.push(eye);
    pupils.push(pupil);

    head.add(mesh(sphereUnit, muzzle, [side * spec.puff.at[0], spec.puff.at[1], spec.puff.at[2]], spec.puff.r));
    const incisor = keep(
      mesh(new THREE.BoxGeometry(...spec.tooth.size), tooth, [side * spec.tooth.at[0], spec.tooth.at[1], spec.tooth.at[2]]),
    );
    incisor.rotation.z = side * spec.tooth.tilt;
    incisor.name = "Zahn";
    head.add(incisor);

    const w = spec.whisker;
    for (let i = 0; i < 3; i++) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(side * w.from[0], w.from[1] - i * 0.023, w.from[2]),
        new THREE.Vector3(side * (w.from[0] + w.reach * 0.68), w.from[1] + 0.09 - i * w.spread, w.from[2] - 0.004),
        new THREE.Vector3(side * (w.from[0] + w.reach + i * 0.019), w.from[1] + 0.11 - i * (w.spread + 0.015), w.from[2] + 0.061),
      );
      const whisker = mesh(new THREE.TubeGeometry(curve, 10, 0.005, 4, false), darkFur);
      whisker.castShadow = false;
      head.add(whisker);
    }

    if (spec.brow) {
      const b = spec.brow;
      // leicht gewölbte Braue über dem Auge, außen etwas tiefer: wach und freundlich
      const brow = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-b.length / 2, -0.004, 0),
        new THREE.Vector3(0, b.lift, -0.006),
        new THREE.Vector3(b.length / 2, -b.tilt * 0.25, 0),
      );
      const m = mesh(new THREE.TubeGeometry(brow, 10, b.width, 6, false), darkFur, [side * b.at[0], b.at[1], b.at[2]]);
      m.rotation.z = side * -b.tilt;
      m.rotation.y = side * -0.5;
      m.castShadow = false;
      head.add(m);
    }
  }
  head.add(keep(mesh(sphereUnit, black, spec.nose.at, spec.nose.r)));
  if (spec.nose.shine) {
    const light = mesh(sphereUnit, white, [spec.nose.at[0] + spec.nose.shine.at[0], spec.nose.at[1] + spec.nose.shine.at[1], spec.nose.at[2] + spec.nose.shine.at[2]], spec.nose.shine.r);
    light.castShadow = false;
    head.add(light);
  }
  head.add(keep(mesh(sphereUnit, black, spec.mouth.at, spec.mouth.r)));
  if (spec.smile) {
    const s = spec.smile;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-s.half, s.y + s.drop * 0.15, s.z + 0.012),
      new THREE.Vector3(0, s.y - s.drop, s.z - 0.012),
      new THREE.Vector3(s.half, s.y + s.drop * 0.15, s.z + 0.012),
    );
    const line = mesh(new THREE.TubeGeometry(curve, 12, 0.0042, 5, false), black);
    line.castShadow = false;
    head.add(line);
  }
  void shiny;

  const snout: THREE.Vector3[] = [];
  for (const m of snoutMeshes) snout.push(...samples(m));
  return { eyes, pupils, ears, snout };
}
