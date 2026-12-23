import * as THREE from "three";
import { FARBE } from "../welt/farben";
import { mesh, type Kit } from "./kit";

/**
 * Das Seil der Riegelrübe: ein straffes Bastseil aus geraden Stücken (kein Durchhängen) von der Platte über den Pfosten
 * zur Rübe. Beim Reißen peitscht das freie Ende zurück und hängt kurz durch. Alle Punkte in einem Raum (dem der Welt).
 */
export const ROPE_RADIUS = 0.022;
/** Abstand der Gabelmulde (Ansatz der Zinken) unter der Seilmitte, für Torpfosten und Pfosten hinter der Rübe */
const STEP = 0.07;

const up = new THREE.Vector3(0, 1, 0);



// ------------------------------------------------------------------------------------------------ Bogen um Umlenkpunkte

/** Halbmesser des Bogens, über den das Seil an einer Gabel läuft (Mittellinie): Mulde plus Seilradius */
export const ARC_RADIUS = 0.04;
const ARC_STEPS = 8;

/**
 * Rundet die Ecke `vertex` zwischen `prev` und `next` mit einem Kreisbogen vom Halbmesser `radius`, tangential zu beiden Strecken
 * (in der Ebene beider Richtungen). Gibt Tangentenpunkte und Bogenpunkte zurück (ohne `vertex`); fast gerade Ecken bleiben Ecken.
 */
export function arcAround(prev: THREE.Vector3, vertex: THREE.Vector3, next: THREE.Vector3, radius = ARC_RADIUS, steps = ARC_STEPS): THREE.Vector3[] {
  const u1 = new THREE.Vector3().subVectors(prev, vertex), u2 = new THREE.Vector3().subVectors(next, vertex);
  const l1 = u1.length(), l2 = u2.length();
  if (l1 < 1e-6 || l2 < 1e-6) return [vertex.clone()];
  u1.divideScalar(l1);
  u2.divideScalar(l2);
  const alpha = Math.acos(THREE.MathUtils.clamp(u1.dot(u2), -1, 1));
  if (alpha > Math.PI - 0.02 || alpha < 0.02) return [vertex.clone()];
  const reach = Math.min(radius / Math.tan(alpha / 2), l1 * 0.45, l2 * 0.45);
  const r = reach * Math.tan(alpha / 2);
  const t1 = vertex.clone().addScaledVector(u1, reach), t2 = vertex.clone().addScaledVector(u2, reach);
  const centre = vertex.clone().add(u1.clone().add(u2).normalize().multiplyScalar(r / Math.sin(alpha / 2)));
  const a = t1.clone().sub(centre), b = t2.clone().sub(centre);
  const sweep = Math.acos(THREE.MathUtils.clamp(a.clone().normalize().dot(b.clone().normalize()), -1, 1));
  const axis = new THREE.Vector3().crossVectors(a, b).normalize();
  const out: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) out.push(centre.clone().add(a.clone().applyAxisAngle(axis, (sweep * i) / steps)));
  return out;
}

/** Streckenzug mit gerundeten Ecken (alle inneren Punkte); Anfang und Ende bleiben */
export function roundedPath(points: THREE.Vector3[], radius: number | number[] = ARC_RADIUS): THREE.Vector3[] {
  const out = [points[0].clone()];
  for (let i = 1; i + 1 < points.length; i++) out.push(...arcAround(points[i - 1], points[i], points[i + 1], Array.isArray(radius) ? radius[i - 1] ?? ARC_RADIUS : radius));
  out.push(points[points.length - 1].clone());
  return out;
}

// ------------------------------------------------------------------------------------------------ Pfosten mit Öse

type Vec3 = THREE.Vector3;
/** Öse: Innenhalbmesser des Rings (0,033 = Durchmesser 0,066; bei starken Knicken des Seils wächst der Ring stufenweise, damit das Seil hindurchpasst) */
export const EYE_SIZES = [0.033, 0.038, 0.043, 0.048];
/** Röhre des Rings im Verhältnis zum Halbmesser seiner Mittellinie */
const EYE_THICK = 0.16;
/** Halbmesser der Mittellinie und Röhrendicke eines Rings mit Innenhalbmesser `inner` */
export const eyeRing = (inner: number) => {
  const centre = inner / (1 - EYE_THICK);
  return { centre, tube: centre * EYE_THICK };
};
const PIN_RADIUS = 0.009;
/** Luft (m) zwischen Seilunterkante und Ring an der Auflage: minimal negativ, die Seilröhre drückt 0,5 mm in den Ring, es scheint keine Lücke durch */
const EYE_AIR = -0.0005;
const METAL = "#8d929b";

/** Kreisbogen um die Ecke: Mittelpunkt, Halbmesser, Mittelrichtung der Schenkel und Tangentenpunkte (undefined bei fast gerader Ecke) */
function arcInfo(prev: Vec3, vertex: Vec3, next: Vec3, radius = ARC_RADIUS) {
  const u1 = new THREE.Vector3().subVectors(prev, vertex), u2 = new THREE.Vector3().subVectors(next, vertex);
  const l1 = u1.length(), l2 = u2.length();
  if (l1 < 1e-6 || l2 < 1e-6) return undefined;
  u1.divideScalar(l1);
  u2.divideScalar(l2);
  const alpha = Math.acos(THREE.MathUtils.clamp(u1.dot(u2), -1, 1));
  if (alpha > Math.PI - 0.02 || alpha < 0.02) return undefined;
  const reach = Math.min(radius / Math.tan(alpha / 2), l1 * 0.45, l2 * 0.45);
  const r = reach * Math.tan(alpha / 2);
  const b = u1.clone().add(u2).normalize();
  return { u1, u2, alpha, reach, r, b, centre: vertex.clone().addScaledVector(b, r / Math.sin(alpha / 2)) };
}

/**
 * Drehwinkel (um y) der Öse: Ihre Ebene steht senkrecht zur mittleren Richtung des Seils (waagerecht, Bisektor von ankommender und
 * abgehender Richtung), das Seil läuft also durch den Ring. Lokal z zeigt in diese Richtung, lokal x liegt in der Ringebene.
 */
export function eyeYaw(at: Vec3, from: Vec3, to: Vec3) {
  // waagerechte Anteile der Einheitsrichtungen: ein fast senkrechter Schenkel zählt kaum
  const inDir = new THREE.Vector3().subVectors(at, from).normalize(), outDir = new THREE.Vector3().subVectors(to, at).normalize();
  const x = inDir.x + outDir.x, z = inDir.z + outDir.z;
  return Math.hypot(x, z) < 1e-6 ? Math.atan2(inDir.x, inDir.z) : Math.atan2(x, z);
}

/** Lage eines Pfostens mit Öse (im Raum der Seilpunkte): Fuß, Drehung, Höhe des Kopfes und Abstand des Rings vom Pfosten */
export type EyeLayout = {
  foot: Vec3;
  yaw: number;
  /** Höhe des Pfostenkopfes über dem Fuß (= Höhe der Ringmitte) */
  head: number;
  /** Abstand der Ringmitte von der Pfostenachse (in lokal x) */
  off: number;
  centre: Vec3;
  trunkRadius: number;
  /** Innenhalbmesser des Rings */
  inner: number;
  /** Halbmesser des Seilbogens um die Ringröhre (Mittellinie des Seils) */
  arc: number;
  prev: Vec3;
  vertex: Vec3;
  next: Vec3;
};

const localOf = (l: Pick<EyeLayout, "foot" | "yaw">, p: Vec3) => p.clone().sub(l.foot).applyAxisAngle(up, -l.yaw);

/**
 * Kleinster Abstand der Seilröhre (Achse: Strecken und Bogen um `vertex`) von Ring, Stamm samt Kopf und Querstift (negativ: Schnitt).
 * `ring` ist der Abstand zur Röhre des Rings; liegt der Seilpunkt in der Ringebene innerhalb des Rings, ist `inside` kleiner als 0.
 */
export function eyeGap(l: EyeLayout, r = ROPE_RADIUS) {
  const path = roundedPath([l.prev, l.vertex, l.next], l.arc).map((p) => localOf(l, p));
  const centre = new THREE.Vector3(l.off, l.head, 0);
  const { centre: rc, tube } = eyeRing(l.inner);
  let ring = Infinity, trunk = Infinity, pin = Infinity;
  const p = new THREE.Vector3();
  const sample = () => {
    // Ring: Kreis um `centre` in der xy-Ebene
    const qx = p.x - centre.x, qy = p.y - centre.y;
    ring = Math.min(ring, Math.hypot(Math.hypot(qx, qy) - rc, p.z) - tube - r);
    // Stamm (senkrechter Zylinder bis zum Kopf, oben gerundet)
    const rho = Math.hypot(p.x, p.z);
    const dy = Math.max(0, p.y - l.head);
    const side = rho - l.trunkRadius;
    trunk = Math.min(trunk, (dy > 0 ? Math.hypot(Math.max(side, 0), dy) : side) - r);
    // Querstift vom Kopf (x = 0) zur Ringseite (x = off − Ringradius) auf Höhe des Kopfes
    const t = THREE.MathUtils.clamp(p.x / Math.max(1e-6, l.off - rc), 0, 1);
    pin = Math.min(pin, Math.hypot(p.x - t * (l.off - rc), p.y - l.head, p.z) - PIN_RADIUS - r);
  };
  for (let i = 0; i + 1 < path.length; i++) {
    const length = path[i].distanceTo(path[i + 1]);
    for (let d = 0; d <= length; d += 0.004) {
      p.copy(path[i]).lerp(path[i + 1], length > 0 ? d / length : 0);
      if (Math.hypot(p.x - centre.x, p.y - centre.y, p.z) > 0.6) continue;
      sample();
    }
  }
  // Das Seil durchquert die Ringebene innerhalb des Rings (Abstand der Seilmitte von der Ringmitte)
  let cross = Infinity;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1];
    if (a.z * b.z < 0 && true) {
      const t = a.z / (a.z - b.z);
      cross = Math.min(cross, Math.hypot(a.x + (b.x - a.x) * t - centre.x, a.y + (b.y - a.y) * t - centre.y));
    }
  }
  // Abstand der Bogenpunkte (Mitte des Seils) von der Ringröhre, ohne Seildicke: Auflage 0 mm, positiv = Luft
  const arcPoints = roundedPath([l.prev, l.vertex, l.next], l.arc).slice(1, -1).map((q) => localOf(l, q));
  const arc = arcPoints.map((q) => Math.hypot(Math.hypot(q.x - centre.x, q.y - centre.y) - rc, q.z) - tube - r);
  return { ring, trunk, pin, cross, arc };
}

/** Kleinster Abstand der Seilröhre (Punkte `path` im Raum der Seilpunkte) von der Röhre eines Rings um `centre` mit Achse in Richtung `yaw` */
function ringGapAt(path: Vec3[], yaw: number, centre: Vec3, inner: number, r = ROPE_RADIUS) {
  const { centre: rc, tube } = eyeRing(inner);
  const x = new THREE.Vector3(1, 0, 0).applyAxisAngle(up, yaw), z = new THREE.Vector3(0, 0, 1).applyAxisAngle(up, yaw);
  const q = new THREE.Vector3(), p = new THREE.Vector3();
  let gap = Infinity;
  for (let i = 0; i + 1 < path.length; i++) {
    const length = path[i].distanceTo(path[i + 1]);
    for (let d = 0; d <= length; d += 0.004) {
      p.copy(path[i]).lerp(path[i + 1], length > 0 ? d / length : 0);
      q.subVectors(p, centre);
      if (q.lengthSq() > 0.36) continue;
      gap = Math.min(gap, Math.hypot(Math.hypot(q.dot(x), q.y) - rc, q.dot(z)) - tube - r);
    }
  }
  return gap;
}

/** Kleinster Abstand der Stellen, an denen das Seil die Ringebene durchquert, von der Ringmitte (Infinity: durchquert sie nicht) */
function crossAt(path: Vec3[], yaw: number, centre: Vec3) {
  const z = new THREE.Vector3(0, 0, 1).applyAxisAngle(up, yaw);
  let best = Infinity;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i].clone().sub(centre), b = path[i + 1].clone().sub(centre);
    const da = a.dot(z), db = b.dot(z);
    if (da * db < 0) best = Math.min(best, a.lerp(b, da / (da - db)).length());
  }
  return best;
}

/**
 * Pfosten mit Öse. Der Ring (Innendurchmesser 0,066, bei starkem Knick des Seils stufenweise bis 0,096) steht senkrecht zum Seil (Drehung nur um die Hochachse) und das Seil läuft im Bogen durch ihn:
 * Der Bogen liegt mit seiner Unterseite innen auf der Ringröhre auf (Luft `EYE_AIR`). Die Ringmitte wird dafür in der Ringebene
 * so gesetzt, dass der Ring das Seil nirgends schneidet (bei starken Knicken rückt sie etwas zu den Schenkeln hin).
 * Der Pfosten steht seitlich neben dem Ring (in der Ringebene), ein kurzer Querstift trägt den Ring am Pfostenkopf.
 */
export function layoutEye(prev: Vec3, vertex: Vec3, next: Vec3, groundY: number, trunkRadius: number): EyeLayout {
  const yaw0 = eyeYaw(vertex, prev, next);
  const xDir = new THREE.Vector3(1, 0, 0).applyAxisAngle(up, yaw0);
  let fallback: { centre: Vec3; inner: number; gap: number; arc: number } | undefined;
  let fitted: { centre: Vec3; inner: number; arc: number; spread: number } | undefined;
  // Alle Ringweiten und Bogenhalbmesser (konzentrisch um die Ringröhre oder etwas weiter) probieren; der Bogen, der am besten aufliegt, gewinnt
  const tries = [0, 0.012, 0.024].flatMap((extra) => EYE_SIZES.map((inner) => ({ inner, extra })));
  for (const { inner, extra } of tries) {
    const { centre: rc, tube } = eyeRing(inner);
    // Der Seilbogen liegt konzentrisch um die Ringröhre unten im Ring: Halbmesser Röhre plus Seildicke, Mittelpunkt auf der Röhrenmitte
    const arcRadius = tube + ROPE_RADIUS + EYE_AIR + extra;
    const arc = arcInfo(prev, vertex, next, arcRadius);
    const path = roundedPath([prev, vertex, next], arcRadius);
    // Ausgangspunkt: Mitte der Röhre dort, wo sie das Seil trägt
    const contact = arc ? arc.centre.clone().addScaledVector(arc.b, -(arc.r - (ROPE_RADIUS + tube + EYE_AIR))) : vertex.clone().addScaledVector(up, -(ROPE_RADIUS + tube + EYE_AIR));
    // Ringmitte in der Ringebene verschieben (cx entlang x), Höhe so wählen, dass die untere Röhre das Seil berührt
    for (const cx of [0, 0.01, -0.01, 0.02, -0.02, 0.03, -0.03, 0.04, -0.04, 0.05, -0.05, 0.06, -0.06]) {
      const base = contact.clone().addScaledVector(xDir, cx);
      const centreAt = (h: number) => base.clone().addScaledVector(up, h);
      const gapAt = (h: number) => ringGapAt(path, yaw0, centreAt(h), inner);
      const throughAt = (h: number) => crossAt(path, yaw0, centreAt(h)) <= inner - 0.012;
      const freeAt = (h: number) => gapAt(h) >= EYE_AIR && throughAt(h);
      // Der Ring steigt von unten: erst frei (Seil im Ring, ohne Berührung), dann berührt seine untere Röhre das Seil (je höher, desto kleiner der Abstand)
      let touch: number | undefined;
      for (let h = rc - 0.05, free = false; h <= rc + 0.03; h += 0.002) {
        const ok = freeAt(h);
        if (free && !ok) {
          let lo = h - 0.002, hi = h;
          for (let i = 0; i < 12; i++) {
            const mid = (lo + hi) / 2;
            if (freeAt(mid)) lo = mid;
            else hi = mid;
          }
          touch = lo;
          break;
        }
        free = ok;
      }
      if (touch !== undefined) {
        const centreHere = centreAt(touch);
        // Der Bogen soll möglichst auf ganzer Länge aufliegen: je Verschiebung der mittlere Abstand der Bogenpunkte, der beste gewinnt
        const interior = path.slice(1, -1);
        const spread = interior.reduce((sum, point) => sum + Math.max(0, ringGapAt([point, point], yaw0, centreHere, inner) - EYE_AIR), 0) / Math.max(1, interior.length);
        // bei (fast) gleichem Abstand gewinnt der kleinere Ring und der engere Bogen
        const score = spread + (inner - EYE_SIZES[0]) * 0.06 + extra * 0.03;
        if (!fitted || score < fitted.spread) fitted = { centre: centreHere, inner, arc: arcRadius, spread: score };
      }
    }
  }
  const last = EYE_SIZES[EYE_SIZES.length - 1];
  const pick = fitted ?? { centre: fallback?.centre ?? vertex.clone(), inner: fallback?.inner ?? last, arc: fallback?.arc ?? eyeRing(last).tube + ROPE_RADIUS + EYE_AIR };
  const { centre: rc } = eyeRing(pick.inner);
  // Pfosten seitlich neben dem Ring (beide Seiten und drei Abstände), mit Luft zum Seil
  let best: EyeLayout | undefined, bestScore = -Infinity;
  for (const extra of [0.05, 0.07, 0.1])
    for (const flip of [0, Math.PI]) {
      const off = rc + extra;
      const yaw = yaw0 + flip;
      const xd = new THREE.Vector3(1, 0, 0).applyAxisAngle(up, yaw);
      const foot = new THREE.Vector3(pick.centre.x - xd.x * off, groundY, pick.centre.z - xd.z * off);
      const layout: EyeLayout = { foot, yaw, head: pick.centre.y - groundY, off, centre: pick.centre, trunkRadius, inner: pick.inner, arc: pick.arc, prev, vertex, next };
      const g = eyeGap(layout);
      const score = Math.min(g.trunk, g.pin) - off * 0.01;
      if (score > bestScore) {
        best = layout;
        bestScore = score;
      }
      if (g.trunk >= 0.004 && g.pin >= 0.004) return layout;
    }
  return best!;
}

export type EyeHandle = { radius: number; set: (head: number, off: number, inner?: number) => void };

/**
 * Baut Pfosten, Kopf, Querstift und Ring in `post` (Ursprung am Fuß, Ringebene = lokal xy, das Seil läuft entlang lokal z). Höhe des
 * Kopfes und Abstand des Rings setzt `set` (siehe `layoutEye`).
 */
export function buildEyePost(kit: Kit, post: THREE.Group, o: { radius: number; trunk: string }, head = 1.3): EyeHandle {
  const trunk = mesh(kit.geo(`eyeTrunk|${o.radius}`, () => new THREE.CylinderGeometry(o.radius * 0.85, o.radius * 1.15, 1, 8)), kit.mat(o.trunk, { roughness: 1 }));
  trunk.name = "eye-trunk";
  const cap = mesh(kit.geo("eyeCap", () => new THREE.SphereGeometry(1, 8, 6)), kit.mat(o.trunk, { roughness: 1 }), [0, 0, 0], [o.radius * 0.85, o.radius * 0.55, o.radius * 0.85]);
  cap.name = "eye-cap";
  const metal = kit.mat(METAL, { roughness: 0.45, metalness: 0.5 });
  const pin = mesh(kit.geo("eyePin", () => new THREE.CylinderGeometry(PIN_RADIUS, PIN_RADIUS, 1, 6)), metal, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
  pin.name = "eye-pin";
  const ring = mesh(kit.geo("eyeRing", () => new THREE.TorusGeometry(1, EYE_THICK, 6, 24)), metal);
  ring.name = "eye-ring";
  post.add(trunk, cap, pin, ring);
  const handle: EyeHandle = {
    radius: o.radius,
    set(h, off, inner = EYE_SIZES[0]) {
      const { centre: rc } = eyeRing(inner);
      trunk.position.y = h / 2;
      trunk.scale.y = h;
      cap.position.y = h;
      const length = Math.max(0.01, off - rc + 0.012);
      pin.scale.set(1, length, 1);
      pin.position.set(length / 2 - 0.004, h, 0);
      ring.position.set(off, h, 0);
      ring.scale.setScalar(rc);
    },
  };
  handle.set(head, 0.1);
  post.userData.eye = handle;
  return handle;
}

/** Setzt Fuß, Drehung und Maße des Pfostens (Eltern- und Layoutraum sind gleich) */
export function placeEye(post: THREE.Object3D, layout: EyeLayout) {
  post.position.copy(layout.foot);
  post.rotation.y = layout.yaw;
  (post.userData.eye as EyeHandle).set(layout.head, layout.off, layout.inner);
}

/** Strohgelber Bast mit dunklem Drall: hebt sich von Wiese, Wasser und Platten ab (das Seil zeigt, welche Rübe welches Tor hält). */
export function ropeMaterials(kit: Kit) {
  return [kit.mat("#ffdf86", { roughness: 0.9 }), kit.mat("#8a5a22", { roughness: 0.9 })];
}
const segmentGeometry = (kit: Kit) => kit.geo("ropeSegment", () => new THREE.CylinderGeometry(ROPE_RADIUS, ROPE_RADIUS, 1, 6, 1));

/** Setzt ein Zylinderstück zwischen zwei Punkte. */
export function place(item: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, overlap = 1.06) {
  const d = new THREE.Vector3().subVectors(b, a);
  const length = d.length();
  item.position.copy(a).addScaledVector(d, 0.5);
  if (length > 1e-6) item.quaternion.setFromUnitVectors(up, d.divideScalar(length));
  item.scale.set(1, Math.max(1e-4, length * overlap), 1);
}

/** Starres Seil (Pfosten-Vorschau in der Galerie, kurzes Ende an der Rübe). */
export function ropePieces(kit: Kit, input: THREE.Vector3[], radius: number | number[] = ARC_RADIUS) {
  const points = roundedPath(input, radius);
  const group = new THREE.Group();
  group.name = "rope";
  const [light, dark] = ropeMaterials(kit);
  const geometry = segmentGeometry(kit);
  let k = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const length = points[i].distanceTo(points[i + 1]);
    const count = Math.max(1, Math.round(length / STEP));
    for (let j = 0; j < count; j++, k++) {
      const piece = mesh(geometry, k % 2 ? dark : light);
      piece.castShadow = false;
      place(piece, points[i].clone().lerp(points[i + 1], j / count), points[i].clone().lerp(points[i + 1], (j + 1) / count));
      group.add(piece);
    }
  }
  return group;
}

export type Rope = {
  group: THREE.Group;
  /** `end` ist der Ansatz an der Rübe (folgt ihr beim Fressen), `ring` die Schlinge dort; `snap` 0 straff bis 1 weg */
  update: (end: THREE.Vector3, ring: { centre: THREE.Vector3; radius: number } | undefined, snap: number, coil?: THREE.Object3D) => void;
  length: number;
};

/** `radii`: Bogenhalbmesser je fester Ecke (`fixed[1…]`), ohne Angabe `ARC_RADIUS` */
export function buildRope(kit: Kit, fixed: THREE.Vector3[], end: THREE.Vector3, radii?: number[]): Rope {
  const group = new THREE.Group();
  group.name = "rope";
  // Streckenzug mit Bogen an jeder Gabel (die Bögen folgen dem Ende, wenn die Rübe sinkt)
  const raw = [...fixed.map((p) => p.clone()), end.clone()];
  const points = roundedPath(raw, radii);
  const cumulative = new Array<number>(points.length).fill(0);
  const measure = () => {
    for (let i = 1; i < points.length; i++) cumulative[i] = cumulative[i - 1] + points[i].distanceTo(points[i - 1]);
    return cumulative[points.length - 1];
  };
  const length = measure();
  // Stücke je Teilstrecke, damit an jeder Gabel ein Stückende genau auf dem Knickpunkt liegt (kein Abschneiden der Ecke)
  const per = points.slice(1).map((_, i) => Math.max(1, Math.ceil(((cumulative[i + 1] - cumulative[i]) * 1.3) / STEP)));
  const count = per.reduce((a, b) => a + b, 0);
  const grid = new Array<number>(count + 1).fill(0);
  const [light, dark] = ropeMaterials(kit);
  const geometry = segmentGeometry(kit);
  const pieces = Array.from({ length: count }, (_, k) => {
    const piece = mesh(geometry, k % 2 ? dark : light);
    piece.castShadow = false;
    group.add(piece);
    return piece;
  });
  // runde Übergänge zwischen den Stücken
  const joints = points.slice(1, -1).map((p) => {
    const joint = mesh(kit.geo("ropeJoint", () => new THREE.SphereGeometry(ROPE_RADIUS, 8, 6)), light, [p.x, p.y, p.z]);
    joint.castShadow = false;
    group.add(joint);
    return joint;
  });
  const ringMesh = mesh(kit.geo("ropeLoop", () => new THREE.TorusGeometry(1, 0.1, 6, 24)), light);
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.castShadow = false;
  group.add(ringMesh);
  const knot = mesh(kit.geo("ropeKnot", () => new THREE.SphereGeometry(1, 8, 6)), dark, [0, 0, 0], [0.03, 0.026, 0.03]);
  knot.castShadow = false;
  group.add(knot);

  const at = (distance: number, out: THREE.Vector3) => {
    const total = cumulative[points.length - 1];
    const d = THREE.MathUtils.clamp(distance, 0, total);
    let i = 1;
    while (i < points.length - 1 && cumulative[i] < d) i++;
    const span = cumulative[i] - cumulative[i - 1];
    return out.copy(points[i - 1]).lerp(points[i], span > 0 ? (d - cumulative[i - 1]) / span : 0);
  };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), side = new THREE.Vector3(), chord = new THREE.Vector3();
  const sample = (u: number, snap: number, total: number, out: THREE.Vector3) => {
    // Das freie Ende läuft den Weg zurück (über die Gabel) zur Platte: erst ein kurzer Peitschenschlag, dann zieht sich das Seil
    // gleichmäßig ein, die Dicke bleibt gleich.
    const retract = THREE.MathUtils.smoothstep(snap, 0.12, 0.96);
    at(u * (1 - retract) * total, out);
    if (snap > 0) {
      const swing = Math.sin(Math.min(1, snap * 1.15) * Math.PI) * (1 - retract * 0.7);
      out.addScaledVector(side, Math.sin(u * 9 + snap * 22) * 0.12 * swing * u * (1 - retract));
      out.y = Math.max(0.03, out.y + Math.sin(u * 6 - snap * 18) * 0.05 * swing * u - u * u * swing * 0.16 * (1 - retract));
    }
    return out;
  };
  return {
    group,
    length,
    update(endPoint, ring, snap, coil) {
      // Aufgerollt bleibt das Seil an der Platte (sie fällt mit ihm um)
      if (coil) coil.visible = snap > 0.9;
      group.visible = snap < 0.97;
      if (!group.visible) return;
      raw[raw.length - 1].copy(endPoint);
      const rounded = roundedPath(raw, radii);
      if (rounded.length === points.length) rounded.forEach((p, i) => points[i].copy(p));
      else points[points.length - 1].copy(endPoint);
      const total = measure();
      chord.subVectors(points[points.length - 1], points[0]);
      side.set(-chord.z, 0, chord.x).normalize();
      let k = 0;
      for (let i = 0; i < per.length; i++)
        for (let j = 0; j < per[i]; j++) grid[k++] = (cumulative[i] + ((cumulative[i + 1] - cumulative[i]) * j) / per[i]) / Math.max(total, 1e-6);
      grid[count] = 1;
      for (let k2 = 0; k2 < count; k2++) {
        sample(grid[k2], snap, total, a);
        sample(grid[k2 + 1], snap, total, b);
        place(pieces[k2], a, b);
      }
      joints.forEach((joint, i) => {
        joint.visible = snap < 0.05;
        joint.position.copy(points[i + 1]);
      });
      ringMesh.visible = knot.visible = !!ring && snap < 0.5;
      if (ring) {
        ringMesh.position.copy(ring.centre);
        ringMesh.scale.setScalar(ring.radius);
        knot.position.copy(endPoint);
      }
    },
  };
}

// ------------------------------------------------------------------------------------------------ Verlauf in der Welt

/** Höhe, unter der kein Seil über begehbaren Feldern hängen darf (Nutrotto samt Ohren etwa 1,12) */
export const CLEARANCE = 1.2;
/** Höhe des Seilpunkts am Pfosten hinter der Rübe, falls das Seil nicht von außen herankommt */
export const STAKE_HEIGHT = 1.25;

type Vec = THREE.Vector3;
type Connect = {
  rig: { group: THREE.Group; baseRadius: number; tether: THREE.Group; tie: (bite: number, out: Vec) => number; eat?: (amount: number) => void };
  gate: { group: THREE.Group; coil?: THREE.Object3D; ropeAnchor: Vec; postTop: () => Vec; setPostSide: (side: 1 | -1) => void; stub: THREE.Group };
  /** Richtung vom Feld zur Rübe, wie `VEC` */
  dir: readonly [number, number];
  /** Begehbar (Wegfeld, Brücke, Tor) an Weltpunkt (x, z) im Raum von `group` */
  walkable: (x: number, z: number) => boolean;
  ground: number;
  /** Höhe der Ebene unter dem Weltpunkt (x, z) im Raum von `group` (Höhen im Garten); ohne Angabe 0 */
  groundAt?: (x: number, z: number) => number;
};

/**
 * Verbindet Rübe und Steintor mit einem straffen Seil: Platte, Pfosten, (Pfosten hinter der Rübe,) Rübenhals.
 * Die Öse am Pfosten liegt hoch über Nutrottos Kopf; kommt die Gerade zur Rübe unten über begehbare Felder, hält ein
 * zweiter Pfosten hinter der Rübe (außerhalb der Felder, auf ihrem Steg) das Seil oben, bis es steil zur Rübe fällt.
 * Das Seil läuft im Bogen durch die Öse und liegt innen auf deren Unterseite auf (siehe `layoutEye`).
 */
export function connectTurnip(kit: Kit, group: THREE.Group, o: Connect) {
  group.updateMatrixWorld(true);
  const toGroup = (object: THREE.Object3D, local: Vec) => {
    const v = group.worldToLocal(object.localToWorld(local.clone()));
    v.y -= o.ground;
    return v;
  };
  const origin = toGroup(o.rig.group, new THREE.Vector3());
  const end0 = new THREE.Vector3();
  const radius0 = o.rig.tie(0, end0);
  const centre0 = origin.clone().add(end0);
  const end = centre0.clone().add(new THREE.Vector3(o.dir[0] * radius0, 0, o.dir[1] * radius0));
  // Pfosten auf der Seite der Rübe
  const yaw = o.gate.group.rotation.y;
  const lateral = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const gateAt = toGroup(o.gate.group, new THREE.Vector3());
  const side = new THREE.Vector3().subVectors(end, gateAt).dot(lateral) >= 0 ? 1 : -1;
  o.gate.setPostSide(side);
  const anchor = toGroup(o.gate.group, o.gate.ropeAnchor);
  const post = toGroup(o.gate.group, o.gate.postTop());
  // Zu tief über begehbaren Feldern?
  const low = (from: Vec, to: Vec) => {
    for (let t = 0; t <= 1; t += 0.02) {
      const x = from.x + (to.x - from.x) * t, z = from.z + (to.z - from.z) * t, y = from.y + (to.y - from.y) * t;
      if (y - (o.groundAt?.(x, z) ?? 0) < CLEARANCE && o.walkable(x, z)) return true;
    }
    return false;
  };
  const fixed = [anchor, post];
  const eyes: (EyeLayout & { kind: "stake" | "gate" })[] = [];
  if (low(post, end)) {
    const behind = o.rig.baseRadius * 0.75 + 0.04;
    const stake = new THREE.Vector3(origin.x + o.dir[0] * behind, STAKE_HEIGHT + origin.y, origin.z + o.dir[1] * behind);
    fixed.push(stake);
    const pole = new THREE.Group();
    pole.name = "stake";
    buildEyePost(kit, pole, { radius: 0.031, trunk: FARBE.holz });
    const layout = layoutEye(post, stake, end, origin.y, 0.031);
    placeEye(pole, layout);
    pole.position.y += o.ground;
    eyes.push({ ...layout, kind: "stake" });
    group.add(pole);
  }
  // Torpfosten: die Öse steht quer zum Seil (Pfosten hängt am Tor, das selbst gedreht ist)
  const gatePost = o.gate.group.getObjectByName("gate-post");
  if (gatePost?.userData.eye) {
    const layout = layoutEye(anchor, post, fixed[2] ?? end, gateAt.y, (gatePost.userData.eye as EyeHandle).radius);
    (gatePost.userData.eye as EyeHandle).set(layout.head, layout.off, layout.inner);
    o.gate.group.updateMatrix();
    const gateInverse = o.gate.group.matrix.clone().invert();
    gatePost.position.copy(layout.foot).add(new THREE.Vector3(0, o.ground, 0)).applyMatrix4(gateInverse);
    gatePost.rotation.set(0, layout.yaw - o.gate.group.rotation.y, 0);
    eyes.push({ ...layout, kind: "gate" });
  }
  const rope = buildRope(kit, fixed, end, [eyes.find((e) => e.kind === "gate")?.arc ?? ARC_RADIUS, eyes.find((e) => e.kind === "stake")?.arc ?? ARC_RADIUS]);
  rope.group.position.y = o.ground;
  rope.group.userData.eyes = eyes;
  rope.group.userData.tieAt = centre0.clone();
  group.add(rope.group);
  o.gate.stub.visible = false;
  o.rig.tether.visible = false;
  const centre = new THREE.Vector3(), tip = new THREE.Vector3();
  const vine = {
    rope,
    update(bite: number, snap: number) {
      const r = o.rig.tie(bite, centre);
      centre.add(origin);
      tip.copy(centre);
      tip.x += o.dir[0] * r;
      tip.z += o.dir[1] * r;
      rope.update(tip, { centre, radius: r }, snap, o.gate.coil);
    },
  };
  rope.group.userData.vine = vine;
  rope.group.userData.eat = (bite: number) => o.rig.eat?.(bite);
  return vine;
}
