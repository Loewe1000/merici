import * as THREE from "three";

/**
 * Nutrottos Schwanz als ein glattes Stück: eine runde Röhre entlang einer CatmullRom-Kurve durch die Gelenke,
 * zur Spitze hin schlanker und vorne abgerundet. Die Gelenke (Groups) bleiben das Skelett der Animation; nach jeder
 * Bewegung schreibt `update()` Positionen und Normalen in dieselbe Geometrie (keine Allokation je Bild).
 * Das Mesh hängt am ersten Gelenk, alle Punkte liegen in dessen Raum.
 */
const SEGMENT = 0.15; // Länge eines Gelenks (wie bisher)
const MAIN = 44; // Ringe entlang der Kurve
const AROUND = 10; // Ecken je Ring
const ROOT = 0.036; // Radius am Körper (geht in den Rücken über)
const TIP = 0.0105; // Radius kurz vor der Spitzenkuppe
const START_CAP = [75, 50, 25]; // Winkel der Kuppen (Grad); vorne in den Körper versenkt
const END_CAP = [25, 50, 72, 90];

type Row = { t: number; angle: number; side: -1 | 0 | 1 };

export function buildSmoothTail(joints: THREE.Group[], surface: THREE.Material) {
  const rows: Row[] = [
    ...START_CAP.map((angle) => ({ t: 0, angle, side: -1 as const })),
    ...Array.from({ length: MAIN + 1 }, (_, k) => ({ t: k / MAIN, angle: 0, side: 0 as const })),
    ...END_CAP.map((angle) => ({ t: 1, angle, side: 1 as const })),
  ];
  const count = rows.length * AROUND;
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const normal = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const colour = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const index: number[] = [];
  for (let r = 0; r < rows.length - 1; r++)
    for (let a = 0; a < AROUND; a++) {
      const i = r * AROUND + a, j = r * AROUND + ((a + 1) % AROUND);
      const k = i + AROUND, l = j + AROUND;
      index.push(i, j, k, j, l, k);
    }
  // zarte Ringe wie bei einem Nutriaschwanz: Länge in Bändern leicht heller/dunkler (weich überblendet)
  rows.forEach((row, r) => {
    const band = 0.93 + 0.07 * Math.cos((row.t * MAIN * Math.PI) / 1.5);
    for (let a = 0; a < AROUND; a++) colour.setXYZ(r * AROUND + a, band, band, band);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("normal", normal);
  geometry.setAttribute("color", colour);
  geometry.setIndex(index);
  (surface as THREE.MeshStandardMaterial).vertexColors = true;
  const mesh = new THREE.Mesh(geometry, surface);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.name = "Schwanz";

  const spine = Array.from({ length: MAIN + 1 }, () => new THREE.Vector3());
  const radii = new Float32Array(MAIN + 1);
  geometry.userData.tube = { points: spine, radii };

  const knots = Array.from({ length: joints.length + 1 }, () => new THREE.Vector3());
  const curve = new THREE.CatmullRomCurve3(knots, false, "centripetal");
  const matrix = new THREE.Matrix4();
  const end = new THREE.Vector3(0, 0, SEGMENT);
  const tangent = new THREE.Vector3(), normalAxis = new THREE.Vector3(), binormal = new THREE.Vector3();
  const ahead = new THREE.Vector3(), behind = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const frames = Array.from({ length: MAIN + 1 }, () => ({ t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3() }));
  const radius = (t: number) => (t < 0.12 ? ROOT * (1 + 0.1 * (1 - t / 0.12)) : ROOT + (TIP - ROOT) * Math.pow((t - 0.12) / 0.88, 0.85));

  function update() {
    // Gelenkkette: Knoten 0 = Ursprung des ersten Gelenks, danach das Ende jedes Segments
    matrix.identity();
    knots[0].set(0, 0, 0);
    joints.forEach((joint, i) => {
      if (i > 0) {
        joint.updateMatrix();
        matrix.multiply(joint.matrix);
      }
      // das Ende des letzten Segments ist so lang wie dieses Segment (zieht die Animation es zusammen, schrumpft die Spitze mit)
      end.z = i === joints.length - 1 ? Math.min(SEGMENT, joint.position.z || SEGMENT) : SEGMENT;
      knots[i + 1].copy(end).applyMatrix4(matrix);
    });
    // verlängerter Anfang nach hinten in den Körper, damit die Wurzel ohne Kante im Fell steckt
    for (let k = 0; k <= MAIN; k++) {
      const t = k / MAIN;
      curve.getPoint(t, spine[k]);
      radii[k] = radius(t);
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
        const c = Math.cos(phi), d = Math.sin(phi);
        normalAxis.copy(f.n).multiplyScalar(c).addScaledVector(f.b, d);
        const i = r * AROUND + s;
        position.setXYZ(i, centre.x + normalAxis.x * rad * scale, centre.y + normalAxis.y * rad * scale, centre.z + normalAxis.z * rad * scale);
        tangent.copy(normalAxis).multiplyScalar(scale).addScaledVector(f.t, lift);
        binormal.copy(tangent).normalize();
        normal.setXYZ(i, binormal.x, binormal.y, binormal.z);
      }
    });
    position.needsUpdate = true;
    normal.needsUpdate = true;
    geometry.computeBoundingBox();
  }
  update();
  return { mesh, update };
}
