import * as THREE from "three";

/**
 * Nutrottos Arm als ein glattes Stück: ein weicher Fellschlauch von der Schulter (im Körper versenkt) über den Ellbogen
 * bis zum Handgelenk, am Oberarm dicker, zum Handgelenk schlanker. Die Gruppen `arm` (Schulter) und `elbow` bleiben das
 * Skelett der Animation; nach jeder Bewegung schreibt `update()` Positionen und Normalen in dieselbe Geometrie
 * (keine Allokation je Bild). Das Mesh hängt am Schulter-Gelenk, alle Punkte liegen in dessen Raum.
 * Die Pfote (dunkel, mit Krallen) bleibt ein eigenes Teil am Ellbogen und sitzt bündig am Ende des Schlauchs.
 */
const MAIN = 24; // Ringe entlang der Kurve
const AROUND = 12; // Ecken je Ring
/** Radien an den Knoten: versenkte Schulter, Oberarm, Ellbogen, Handgelenk */
const RADII = [0.042, 0.05, 0.056, 0.047];
const START_CAP = [75, 50, 25]; // Winkel der Kuppen (Grad); an der Schulter in den Körper versenkt
const END_CAP = [25, 50, 72, 90];
/** Punkte des Skeletts: Mitte des Oberarms im Raum der Schulter; Handgelenk im Raum des Ellbogens (kurz vor der Pfote) */
const UPPER = { x: 0.0, y: -0.085 };
/** Versatz der Röhrenmitte nach außen (Richtung `side`), damit der Arm außen am Rumpf anliegt statt im Fell zu stecken */
const OUT_ELBOW = 0.02;
/** Anfang: rückwärtige Verlängerung der Oberarm-Achse in den Rumpf (so bleibt die Röhre eine gerade Fortsetzung des Oberarms); liegt dieser Punkt außerhalb des Rumpfs (Arm hängt), wird er zur Rumpfmitte hin zurückgezogen */
const ROOT = { depth: 0.1, limit: 0.4, c: [0, 0.1, 0.055], r: [0.3, 0.37, 0.255] };
const WRIST = { x: 0.02, y: -0.108, z: -0.042 };
/** Die Pfote sitzt um denselben Versatz außen am Handgelenk (siehe nutrotto.ts) */
export const PAW_OUT = WRIST.x;

type Row = { t: number; angle: number; side: -1 | 0 | 1 };

const smooth = (x: number) => x * x * (3 - 2 * x);
/** Radius entlang der Kurve (t = 0 … 1, Knoten liegen bei k/3), zwischen den Knoten weich übergeblendet */
function radiusAt(t: number) {
  const span = Math.min(RADII.length - 2, Math.floor(t * (RADII.length - 1)));
  const u = t * (RADII.length - 1) - span;
  return RADII[span] + (RADII[span + 1] - RADII[span]) * smooth(Math.min(1, Math.max(0, u)));
}

export function buildSmoothArm(arm: THREE.Group, elbow: THREE.Group, side: number, surface: THREE.Material) {
  const rows: Row[] = [
    ...START_CAP.map((angle) => ({ t: 0, angle, side: -1 as const })),
    ...Array.from({ length: MAIN + 1 }, (_, k) => ({ t: k / MAIN, angle: 0, side: 0 as const })),
    ...END_CAP.map((angle) => ({ t: 1, angle, side: 1 as const })),
  ];
  const count = rows.length * AROUND;
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const normal = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const index: number[] = [];
  for (let r = 0; r < rows.length - 1; r++)
    for (let a = 0; a < AROUND; a++) {
      const i = r * AROUND + a, j = r * AROUND + ((a + 1) % AROUND);
      const k = i + AROUND, l = j + AROUND;
      index.push(i, j, k, j, l, k);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("normal", normal);
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, surface);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.name = "Arm";

  const spine = Array.from({ length: MAIN + 1 }, () => new THREE.Vector3());
  const radii = new Float32Array(MAIN + 1);
  geometry.userData.tube = { points: spine, radii };

  const knots = Array.from({ length: 4 }, () => new THREE.Vector3());
  const curve = new THREE.CatmullRomCurve3(knots, false, "centripetal");
  const inverse = new THREE.Matrix4();
  const direction = new THREE.Vector3(), root = new THREE.Vector3();
  const ahead = new THREE.Vector3(), behind = new THREE.Vector3();
  const axis = new THREE.Vector3(), tangent = new THREE.Vector3(), centre = new THREE.Vector3();
  const frames = Array.from({ length: MAIN + 1 }, () => ({ t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3() }));

  function update() {
    // Knoten im Raum der Schulter: in den Körper versenkter Anfang, Oberarm, Ellbogen, Handgelenk (Ellbogenraum → Schulterraum)
    elbow.updateMatrix();
    // Anfang: Schulterpunkt minus Oberarmrichtung mal Tiefe (Körperraum), bei Bedarf zur Rumpfmitte hin begrenzt
    arm.updateMatrix();
    inverse.copy(arm.matrix).invert();
    direction.set(0, -1, 0).transformDirection(arm.matrix);
    root.copy(arm.position).addScaledVector(direction, -ROOT.depth);
    root.x -= side * 0.05;
    root.y += -0.04;
    const inside = ((root.x - ROOT.c[0]) / ROOT.r[0]) ** 2 + ((root.y - ROOT.c[1]) / ROOT.r[1]) ** 2 + ((root.z - ROOT.c[2]) / ROOT.r[2]) ** 2;
    if (inside > ROOT.limit) {
      const f = Math.sqrt(ROOT.limit / inside);
      root.set(ROOT.c[0] + (root.x - ROOT.c[0]) * f, ROOT.c[1] + (root.y - ROOT.c[1]) * f, ROOT.c[2] + (root.z - ROOT.c[2]) * f);
    }
    knots[0].copy(root).applyMatrix4(inverse);
    knots[1].set(side * UPPER.x, UPPER.y, 0);
    knots[2].copy(elbow.position);
    knots[2].x += side * OUT_ELBOW;
    knots[3].set(side * WRIST.x, WRIST.y, WRIST.z).applyMatrix4(elbow.matrix);
    for (let k = 0; k <= MAIN; k++) {
      const t = k / MAIN;
      curve.getPoint(t, spine[k]);
      radii[k] = radiusAt(t);
      curve.getPoint(Math.min(1, t + 0.004), ahead);
      curve.getPoint(Math.max(0, t - 0.004), behind);
      const f = frames[k];
      f.t.copy(ahead).sub(behind).normalize();
      if (k === 0) f.n.set(1, 0, 0).addScaledVector(f.t, -f.t.x).normalize();
      else f.n.copy(frames[k - 1].n).addScaledVector(f.t, -frames[k - 1].n.dot(f.t)).normalize();
      f.b.crossVectors(f.t, f.n);
    }
    rows.forEach((row, r) => {
      const k = row.side < 0 ? 0 : row.side > 0 ? MAIN : Math.round(row.t * MAIN);
      const f = frames[k];
      const rad = radii[k];
      const a = (row.angle * Math.PI) / 180;
      const scale = Math.cos(a), lift = Math.sin(a) * row.side;
      centre.copy(spine[k]).addScaledVector(f.t, lift * rad);
      for (let s = 0; s < AROUND; s++) {
        const phi = (s / AROUND) * Math.PI * 2;
        axis.copy(f.n).multiplyScalar(Math.cos(phi)).addScaledVector(f.b, Math.sin(phi));
        const i = r * AROUND + s;
        position.setXYZ(i, centre.x + axis.x * rad * scale, centre.y + axis.y * rad * scale, centre.z + axis.z * rad * scale);
        tangent.copy(axis).multiplyScalar(scale).addScaledVector(f.t, lift).normalize();
        normal.setXYZ(i, tangent.x, tangent.y, tangent.z);
      }
    });
    position.needsUpdate = true;
    normal.needsUpdate = true;
    geometry.computeBoundingBox();
  }
  update();
  arm.add(mesh);
  return { mesh, update };
}
