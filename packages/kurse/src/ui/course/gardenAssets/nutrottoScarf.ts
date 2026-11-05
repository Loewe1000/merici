import * as THREE from "three";
import { PALETTE, material } from "./kit";

/**
 * Nutrottos Halstuch: ein weiches Band um den Hals (vorne unter dem Kinn eingesenkt, ohne Lücke, außen an Kopf, Bauchfleck
 * und Rücken vorbei), ein kleiner Knoten leicht rechts von der Mitte und eine dreieckige Spitze, die der Brust folgt.
 * Alles im Raum des Körpers (Gruppe `body`). Die Spitze hängt am Knoten, `swing` dreht sie dort.
 */
const BODY = { c: [0, 0.1, 0.055], r: [0.3, 0.37, 0.255] };
const PATCH = { c: [0, 0.07, -0.167], r: [0.225, 0.255, 0.075] };

/** z der Vorderseite von Körper und Bauchfleck an (x, y), kleinster Wert gewinnt */
export function chestFront(x: number, y: number) {
  const front = (e: typeof BODY, sign: number) => {
    const s = 1 - ((x - e.c[0]) / e.r[0]) ** 2 - ((y - e.c[1]) / e.r[1]) ** 2;
    return s > 0 ? e.c[2] + sign * e.r[2] * Math.sqrt(s) : Infinity;
  };
  return Math.min(front(BODY, -1), front(PATCH, -1));
}

/** Wie `chestFront`, aber ohne Kante zwischen Rumpf und Bauchfleck (weiches Minimum); liegt nie hinter der echten Fläche */
export function chestSmooth(x: number, y: number) {
  const front = (e: typeof BODY) => {
    const s = 1 - ((x - e.c[0]) / e.r[0]) ** 2 - ((y - e.c[1]) / e.r[1]) ** 2;
    return e.c[2] - e.r[2] * Math.sqrt(Math.max(0, s));
  };
  const a = front(BODY), b = front(PATCH), k = 0.04;
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
}

const RING = 72;
const CROSS = 14;
/** Mittellinie des Bands; φ = 0 vorne, wächst zur rechten Seite (+x) */
export function bandPoint(phi: number, out = new THREE.Vector3()) {
  const front = Math.max(0, Math.cos(phi));
  const dip = 0.155 * front ** 1.4;
  const a = 0.248, b = 0.245;
  return out.set(a * Math.sin(phi), 0.372 - dip, 0.012 - b * Math.cos(phi) - 0.007 * front ** 4);
}

export function buildScarf(parent: THREE.Object3D, color: THREE.ColorRepresentation = PALETTE.accent) {
  const blue = material(color, { roughness: 0.85 });
  // Band
  const positions: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3(), q = new THREE.Vector3(), tan = new THREE.Vector3();
  const out = new THREE.Vector3();
  for (let i = 0; i < RING; i++) {
    const phi = (i / RING) * Math.PI * 2;
    bandPoint(phi, p);
    bandPoint(phi + 0.01, q);
    tan.copy(q).sub(p).normalize();
    out.crossVectors(new THREE.Vector3(0, 1, 0), tan).normalize(); // zeigt nach außen
    // Querschnitt: weich gerundetes Rechteck, etwas höher als dick; vorne unter dem Kinn schmaler
    const front = Math.max(0, Math.cos(phi));
    const hh = 0.034 - 0.005 * front, ht = 0.021;
    for (let j = 0; j < CROSS; j++) {
      const t = (j / CROSS) * Math.PI * 2;
      const c = Math.cos(t), s = Math.sin(t);
      const e = 0.55; // Superellipse
      const cy = Math.sign(s) * Math.abs(s) ** e, cn = Math.sign(c) * Math.abs(c) ** e;
      positions.push(p.x + out.x * ht * cn, p.y + hh * cy, p.z + out.z * ht * cn);
    }
  }
  for (let i = 0; i < RING; i++)
    for (let j = 0; j < CROSS; j++) {
      const a = i * CROSS + j, b = i * CROSS + ((j + 1) % CROSS);
      const c = ((i + 1) % RING) * CROSS + j, d = ((i + 1) % RING) * CROSS + ((j + 1) % CROSS);
      indices.push(a, b, c, b, d, c);
    }
  const bandGeometry = new THREE.BufferGeometry();
  bandGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  bandGeometry.setIndex(indices);
  bandGeometry.computeVertexNormals();
  bandGeometry.userData.surface = true;
  const band = new THREE.Mesh(bandGeometry, blue);
  band.castShadow = band.receiveShadow = true;
  band.name = "Halstuch";
  parent.add(band);

  // Knoten und Spitze: leicht rechts von der Mitte
  const knotPhi = KNOT_PHI;
  const knotAt = bandPoint(knotPhi);
  knotAt.x += 0.004;
  knotAt.z -= 0.022;
  const swing = new THREE.Group();
  swing.position.copy(knotAt);
  parent.add(swing);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), blue);
  knot.scale.set(0.048, 0.043, 0.034);
  knot.rotation.set(0.1, 0, -0.35);
  knot.castShadow = knot.receiveShadow = true;
  swing.add(knot);

  // Spitze: locker hängend, der Brust folgend, mit hellem Saum; unten abgerundet
  const COLS = 15, ROWS = TIP.rows;
  const tipPos: number[] = [], tipCol: number[] = [], tipIdx: number[] = [];
  const edge = new THREE.Color("#f4f1e8"), cloth = new THREE.Color(color);
  for (let r = 0; r <= ROWS; r++) {
    const v = r / ROWS;
    const centre = tipCentre(knotAt, v), half = tipHalf(v);
    for (let c = 0; c < COLS; c++) {
      const u = -1 + (2 * c) / (COLS - 1);
      const x = centre.x + u * half;
      // quer über die Breite folgt das Tuch der Wölbung der Brust, die Ränder heben sich leicht ab
      const z = chestSmooth(x, centre.y) - (0.016 + 0.014 * v) - 0.004 * u * u * Math.sin(v * Math.PI);
      tipPos.push(x - knotAt.x, centre.y - knotAt.y, z - knotAt.z);
      const rim = Math.abs(u) > 0.99 && v < 0.93 ? 0.9 : 0;
      const col = cloth.clone().lerp(edge, rim);
      tipCol.push(col.r, col.g, col.b);
    }
  }
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS - 1; c++) {
      const a = r * COLS + c, b = a + 1, d = a + COLS, e = d + 1;
      tipIdx.push(a, b, d, b, e, d);
    }
  const tipGeometry = new THREE.BufferGeometry();
  tipGeometry.setAttribute("position", new THREE.Float32BufferAttribute(tipPos, 3));
  tipGeometry.setAttribute("color", new THREE.Float32BufferAttribute(tipCol, 3));
  tipGeometry.setIndex(tipIdx);
  tipGeometry.computeVertexNormals();
  tipGeometry.userData.surface = true;
  const tip = new THREE.Mesh(tipGeometry, material("#ffffff", { roughness: 0.85, vertexColors: true, side: THREE.DoubleSide }));
  tip.castShadow = tip.receiveShadow = true;
  tip.name = "Halstuch";
  swing.add(tip);
  return swing;
}

// ------------------------------------------------------------------------------------------------ Abstand zur Schnauze

const KNOT_PHI = 0.62;
const HALF_THICK = 0.021;
const SLICE_STEP = 0.04;
type Slice = { c: THREE.Vector3; n: THREE.Vector3; t: THREE.Vector3; hh: number; half: number };
let slices: Slice[] | undefined;
function bandSlices() {
  if (slices) return slices;
  slices = [];
  for (let phi = -1.3; phi <= 1.3001; phi += SLICE_STEP) {
    const c = bandPoint(phi);
    const t = bandPoint(phi + 0.01).sub(c).normalize();
    const n = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), t).normalize();
    const arc = bandPoint(phi + SLICE_STEP).distanceTo(c);
    slices.push({ c, n, t, hh: 0.034 - 0.005 * Math.max(0, Math.cos(phi)), half: arc * 0.6 });
  }
  return slices;
}
const KNOT = { at: undefined as THREE.Vector3 | undefined, r: [0.048, 0.043, 0.034] };
const knotAt = () =>
  (KNOT.at ??= (() => {
    const at = bandPoint(KNOT_PHI);
    at.x += 0.004;
    at.z -= 0.022;
    return at;
  })());
const TIP = { rows: 26, length: 0.19, width: 0.054 };
/** Halbe Breite der Spitze: am Knoten zusammengerafft, nach unten breiter, am Ende rund */
const tipHalf = (v: number) => {
  const gather = 0.5 + 0.5 * Math.min(1, v / 0.3) ** 1.5;
  return TIP.width * gather * (1 + 0.25 * Math.sin(v * Math.PI)) * Math.sqrt(Math.max(0, 1 - v ** 3));
};
/** Mittellinie der Spitze: leichter Schwung zur Seite, sie hängt locker (wenige Millimeter Abstand zur Brust, nach unten mehr) */
const tipCentre = (k: { x: number; y: number }, v: number) => {
  const x = k.x + 0.012 * v + 0.01 * Math.sin(v * Math.PI * 1.1);
  const y = k.y - 0.014 - TIP.length * v;
  return { x, y, z: chestSmooth(x, y) - (0.016 + 0.014 * v) };
};
let tip: { x: number; y: number; z: number; half: number }[] | undefined;
/** Mittellinien der Spitze (Reihen quer über das Dreieck) im Raum des Körpers, Ruhelage */
function tipRows() {
  if (tip) return tip;
  const k = knotAt();
  tip = [];
  for (let r = 0; r <= TIP.rows; r++) {
    const v = r / TIP.rows;
    tip.push({ ...tipCentre(k, v), half: tipHalf(v) });
  }
  return tip;
}

/**
 * Abstand eines Punktes (im Raum des Körpers) zum Halstuch vorn: positiv außerhalb, negativ im Tuch. Gemessen wird gegen das
 * Band (Scheiben mit abgerundetem Querschnitt) und den Knoten; die Spitze liegt tiefer auf der Brust und bleibt außen vor.
 */
export function scarfClearance(p: THREE.Vector3): number {
  let best = Infinity;
  const e = 1 / 0.55;
  const all = bandSlices();
  // nur die Scheiben in der Nähe des Winkels des Punktes
  const phi = Math.atan2(p.x / 0.248, -(p.z - 0.012) / 0.245);
  const centre = Math.round((phi + 1.3) / SLICE_STEP);
  for (let i = Math.max(0, centre - 6); i <= Math.min(all.length - 1, centre + 6); i++) {
    const s = all[i];
    const dx = p.x - s.c.x, dy = p.y - s.c.y, dz = p.z - s.c.z;
    const along = Math.abs(dx * s.t.x + dy * s.t.y + dz * s.t.z) - s.half;
    const out = Math.abs(dx * s.n.x + dz * s.n.z);
    const r = (out / HALF_THICK) ** e + (Math.abs(dy) / s.hh) ** e;
    const across = (Math.pow(r, 1 / e) - 1) * HALF_THICK;
    const d = Math.max(across, along);
    if (d < best) best = d;
  }
  const k = knotAt();
  if (p.x > knotAt().x - 0.14 && p.y < knotAt().y + 0.05)
    for (const row of tipRows()) {
    const across = Math.max(0, Math.abs(p.x - row.x) - row.half);
    best = Math.min(best, Math.hypot(across, p.y - row.y, p.z - row.z) - 0.002);
  }
  const kn = Math.hypot((p.x - k.x) / KNOT.r[0], (p.y - k.y) / KNOT.r[1], (p.z - k.z) / KNOT.r[2]);
  return Math.min(best, (kn - 1) * KNOT.r[2]);
}

const GUARD_MARGIN = 0.005;
const euler = new THREE.Euler();
const point = new THREE.Vector3();
function snoutIsClear(head: THREE.Object3D, snout: THREE.Vector3[], pitch: number) {
  euler.set(pitch, head.rotation.y, head.rotation.z, head.rotation.order);
  for (const s of snout) {
    point.copy(s).applyEuler(euler).add(head.position);
    // grob ausschließen: nur Punkte in der Nähe des Tuchs genau messen
    if (point.y > 0.42 || point.z > -0.08) continue;
    if (scarfClearance(point) < GUARD_MARGIN) return false;
  }
  return true;
}

/**
 * Hält Zähne und Schnauze aus dem Halstuch: senkt Nutrotto den Kopf (rotation.x < 0) so weit, dass sie ins Tuch stießen,
 * bleibt der Kopf an der letzten freien Neigung stehen (der Körper beugt sich dabei ohnehin selbst). Stetig in Gier und Rollen.
 * Aufruf nach dem Setzen von `head.rotation`.
 */
export function keepSnoutClear(head: THREE.Object3D) {
  const snout = head.userData.snout as THREE.Vector3[] | undefined;
  const wanted = head.rotation.x;
  if (!snout || wanted > 0.4) return;
  const clear = (pitch: number) => snoutIsClear(head, snout, pitch);
  if (wanted > -0.02 && clear(wanted)) return;
  if (!clear(0)) {
    // schon in Ruhe im Tuch (stark zur Seite gedreht): der Kopf hebt sich gerade so weit, dass es frei ist
    let hi = 0.04;
    while (hi < 0.6 && !clear(hi)) hi += 0.04;
    let lo = hi - 0.04;
    for (let i = 0; i < 6; i++) {
      const mid = (lo + hi) / 2;
      if (clear(mid)) hi = mid;
      else lo = mid;
    }
    head.rotation.x = Math.max(wanted, hi);
    return;
  }
  // von der Ruhe nach unten: die erste Neigung mit Berührung begrenzt
  let free = 0;
  let blocked: number | undefined;
  for (let pitch = -0.03; pitch >= wanted - 1e-9; pitch -= 0.04) {
    if (!clear(pitch)) {
      blocked = pitch;
      break;
    }
    free = pitch;
  }
  if (blocked === undefined) {
    if (clear(wanted)) return;
    blocked = wanted;
  }
  let lo = blocked, hi = free;
  for (let i = 0; i < 6; i++) {
    const mid = (lo + hi) / 2;
    if (!clear(mid)) lo = mid;
    else hi = mid;
  }
  head.rotation.x = Math.max(wanted, hi);
}
