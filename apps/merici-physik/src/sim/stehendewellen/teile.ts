// Bauteile des Wellen-Versuchs: Wandler, Schiene, Reiter, Umlenkrolle, Gewicht, biegsame Messleitung. Maße in Metern.
import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, TorusGeometry, Vector3, type Material,
} from "three";
import { drehkoerper, stecker, type Bausatz, type Profil } from "../ui/bausatz";
import { raendel } from "../ui/laborteile";
import { materialSatz, type IsolierFarbe } from "../ui/material";
import { kasten, walze, type Sammler } from "../ui/optikteile";

const Q = Math.PI / 2;

export function werkstoffe(bs: Bausatz) {
  const ms = materialSatz(bs);
  return {
    alu: ms.alu, chrom: ms.chrom, messing: ms.messing, guss: ms.guss, gummi: ms.gummi, schwarz: ms.kunststoffSchwarz, grau: ms.kunststoffGrau,
    dunkelLack: ms.blech(0x2c3038), blau: ms.blech(0x2456b8), skala: ms.blech(0x33373e), marke: ms.blech(0xf4f1e6), strich: ms.blech(0x1b1d20),
    /** matte Metallplatte: hell, auch wenn sie den dunklen Raum spiegelt */
    platte: bs.material("sw-platte", () => new MeshStandardMaterial({ color: 0xd3d9e0, metalness: 0.45, roughness: 0.5 })), platine: ms.blech(0x2f6b4a), filz: ms.blech(0x3a3d44),
  };
}
export type Werk = ReturnType<typeof werkstoffe>;

/** Drehteil mit Achse entlang +x */
const drehX = (profil: Profil, seg = 28) => drehkoerper(profil, seg).rotateZ(-Q);

/** Ultraschallwandler als Metalltopf mit Frontring, Schutzgitter und Kabeltülle. Vorderseite bei x = 0, Blick nach +x (vorn = 1) oder -x (vorn = -1).
 * `tief` staucht Topf und Tülle hinter der Vorderseite (bei 1 endet die Tülle 18,5 mm dahinter) */
export function wandlerKopf(s: Sammler, w: Werk, vorn: 1 | -1, tief = 1, x = 0, y = 0, z = 0) {
  const hinten = (profil: Profil): Profil => profil.map(([r, h]) => [r, h < 0 ? h * tief : h]);
  const dreh = vorn === 1 ? 0 : Math.PI;
  const lege = (m: Material, g: BufferGeometry) => { if (dreh) g.rotateY(dreh); s.teil(m, g, [x, y, z]); };
  lege(w.alu, drehX(hinten([[0.0102, -0.0136], [0.012, -0.0122], [0.012, -0.0018], [0.0127, -0.0012], [0.0127, 0.0012], [0.012, 0.0018], [0.0104, 0.0018], [0.0096, -0.0004]])));
  lege(w.schwarz, drehX(hinten([[0, -0.0185], [0.0045, -0.0185], [0.0052, -0.0165], [0.0085, -0.0155], [0.0104, -0.0136]])));
  lege(w.strich, drehX([[0.0097, -0.0004], [0.005, -0.0002], [0.0022, 0.0006], [0, 0.0006]]));
  for (let i = -2; i <= 2; i++) {
    const h = 2 * Math.sqrt(0.0098 ** 2 - (i * 0.0036) ** 2);
    lege(w.chrom, new BoxGeometry(0.0005, h, 0.0006).translate(0.0012, 0, i * 0.0036));
    lege(w.chrom, new BoxGeometry(0.0005, 0.0006, h).translate(0.0012, i * 0.0036, 0));
  }
}

/** Stiel mit Klemmhülse unter einem Kopf, von `unten` bis `oben` */
export function stiel(s: Sammler, w: Werk, x: number, unten: number, oben: number, z = 0) {
  s.teil(w.chrom, walze(0.003, oben - unten, 14), [x, (oben + unten) / 2, z]);
  s.teil(w.schwarz, walze(0.0045, 0.006, 16), [x, oben - 0.002, z]);
  s.teil(w.alu, walze(0.0052, 0.005, 16), [x, unten + 0.0025, z]);
}

/** Reiter auf der Schiene: Fuß mit Rändelschraube nach hinten. Unterseite bei y */
export function reiterFuss(s: Sammler, w: Werk, x: number, y: number, lx: number, bz: number, z = 0, mat: Material = w.dunkelLack) {
  s.teil(mat, kasten(lx, 0.012, bz, 0.0022), [x, y + 0.006, z]);
  s.teil(w.chrom, walze(0.0018, 0.006, 10), [x, y + 0.006, z - bz / 2 - 0.002], [Q, 0, 0]);
  s.teil(w.schwarz, raendel(0.0048, 0.0045, 14), [x, y + 0.006, z - bz / 2 - 0.0085], [Q, 0, 0]);
}

/** Aluminiumprofil mit Nuten und Endfüßen. Oberseite bei y = 0,018. Skala (falls `ticks`) wie abgelesen: Striche alle 10 mm, lange alle 50 mm */
export function schieneBauen(s: Sammler, w: Werk, von: number, bis: number, z: number, ticks: boolean) {
  const l = bis - von + 0.02, m = (von + bis) / 2;
  s.teil(w.alu, kasten(l, 0.0118, 0.03, 0.0018), [m, 0.012, z]);
  for (const k of [-1, 1]) s.teil(w.strich, new BoxGeometry(l - 0.002, 0.0025, 0.0006), [m, 0.012, z + k * 0.01505]);
  s.teil(w.strich, new BoxGeometry(l - 0.002, 0.0004, 0.004), [m, 0.01805, z - 0.007]);
  for (const x of [von, bis]) {
    s.teil(w.dunkelLack, kasten(0.022, 0.009, 0.062, 0.003), [x, 0.0062, z]);
    for (const k of [-1, 1]) {
      s.teil(w.gummi, walze(0.006, 0.003, 14), [x, 0.0015, z + k * 0.023]);
      s.teil(w.chrom, walze(0.0025, 0.0014, 10), [x, 0.011, z + k * 0.023]);
    }
  }
  for (const [x, k] of [[von - 0.01, -1], [bis + 0.01, 1]] as const) s.teil(w.schwarz, kasten(0.004, 0.013, 0.031, 0.0012), [x + k * 0.001, 0.012, z]);
  if (!ticks) return;
  s.teil(w.skala, new BoxGeometry(bis - von, 0.002, 0.016), [m, 0.019, z + 0.022]);
  for (let mm = Math.round(von * 100) * 10; mm <= Math.round(bis * 1000); mm += 10) {
    s.teil(w.marke, new BoxGeometry(mm % 50 === 0 ? 0.0012 : 0.0007, 0.001, mm % 50 === 0 ? 0.014 : 0.008), [mm / 1000, 0.0202, z + 0.022]);
  }
}

/** Umlenkrolle mit Rille, Achse z, Mitte im Ursprung. Die Schnur läuft im Radius 0,019 */
export const rollenRad = () => drehkoerper([[0.004, -0.0042], [0.012, -0.0042], [0.013, -0.0028], [0.021, -0.0028], [0.0232, -0.0034], [0.0232, -0.0022], [0.0182, -0.0006], [0.0182, 0.0006], [0.0232, 0.0022], [0.0232, 0.0034], [0.021, 0.0028], [0.013, 0.0028], [0.012, 0.0042], [0.004, 0.0042]], 40).rotateX(Q);
/** Viertelbogen der Schnur über der Rolle, von oben nach rechts */
export const schnurBogen = (r: number, dick: number) => new TorusGeometry(r, dick, 8, 12, Q);

/** Hakengewicht: Messingkörper mit Rillen und Haken, Mitte im Ursprung, Höhe 0,03, Radius 0,018 */
export function hakenGewicht(s: Sammler, w: Werk) {
  s.teil(w.messing, drehkoerper([[0, -0.015], [0.0165, -0.015], [0.018, -0.0135], [0.018, -0.0052], [0.0168, -0.0046], [0.018, -0.004], [0.018, 0.0046], [0.0168, 0.0052], [0.018, 0.0058], [0.018, 0.0115], [0.0155, 0.014], [0.005, 0.0145], [0.0035, 0.0175], [0, 0.0175]], 32));
  s.teil(w.chrom, new TorusGeometry(0.0032, 0.0009, 8, 18), [0, 0.0197, 0]);
}

/** Runder Standfuß aus Guss mit Gummiring, Unterseite bei y = 0 */
export function standFuss(s: Sammler, w: Werk, x: number, z: number, r: number) {
  s.teil(w.gummi, walze(r * 0.9, 0.003, 28), [x, 0.0015, z]);
  s.teil(w.guss, drehkoerper([[r, 0.003], [r, 0.008], [r * 0.9, 0.0105], [r * 0.42, 0.014], [0.009, 0.019], [0.008, 0.026], [0, 0.026]], 32), [x, 0, z]);
}

/** Rändelschraube, Achse +z, Kopf außen */
export function knebel(s: Sammler, w: Werk, x: number, y: number, z: number, r = 0.006) {
  s.teil(w.chrom, walze(r * 0.35, 0.009, 10), [x, y, z + 0.0045], [Q, 0, 0]);
  s.teil(w.schwarz, raendel(r, r * 0.8, 16), [x, y, z + 0.008], [Q, 0, 0]);
}

/** Stecker so setzen, dass das Kabel bei `ende` ankommt und der Stift gegen die Richtung `raus` in der Buchse steckt */
export function steck(bs: Bausatz, ziel: Group, ende: Vector3, raus: Vector3, farbe: IsolierFarbe): Group {
  const st = stecker(bs, farbe);
  st.position.copy(ende);
  st.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), raus.clone().negate());
  ziel.add(st);
  return st;
}

/** Leitung, die einem bewegten Teil folgt: feste Zahl von Abschnitten, beim Verschieben nur neu gelegt. Kurve und Stützpunkte entstehen nur
 * beim ersten Legen, danach werden ihre Werte überschrieben. Die Leitung liegt höchstens auf der Tischplatte (y = 0) auf, nie darin. */
export function schleppKabel(bs: Bausatz, ziel: Group, mat: Material, radius = 0.0016) {
  const N = 48;
  const netz = new InstancedMesh(bs.geometrie(`sw-schlepp:${radius}`, () => new CylinderGeometry(radius, radius, 1, 8, 1, true)), mat, N);
  netz.frustumCulled = false;
  ziel.add(netz);
  const kurve = new CatmullRomCurve3([], false, "centripetal");
  const m4 = new Matrix4(), q = new Quaternion(), achse = new Vector3(0, 1, 0), a = new Vector3(), b = new Vector3(), d = new Vector3(), mitte = new Vector3(), skala = new Vector3();
  const punkt = (t: number, in_: Vector3) => { kurve.getPoint(t, in_); in_.y = Math.max(in_.y, radius); };
  return (punkte: readonly Vector3[]) => {
    punkte.forEach((p, i) => (kurve.points[i] ??= new Vector3()).copy(p));
    punkt(0, a);
    for (let i = 0; i < N; i++) {
      punkt((i + 1) / N, b);
      d.subVectors(b, a);
      const l = d.length() || 1e-6;
      q.setFromUnitVectors(achse, d.divideScalar(l));
      netz.setMatrixAt(i, m4.compose(mitte.addVectors(a, b).multiplyScalar(0.5), q, skala.set(1, l * 1.08, 1)));
      a.copy(b);
    }
    netz.instanceMatrix.needsUpdate = true;
  };
}

/** BNC-Stecker eines Koaxkabels, Achse +z: Chromhülse mit Bajonettring ab z (Frontfläche der Buchse), dahinter die Knickschutztülle. Das Kabel beginnt bei z + 0,02 */
export function bncStecker(s: Sammler, w: Werk, x: number, y: number, z: number) {
  s.teil(w.chrom, walze(0.0046, 0.009, 16), [x, y, z + 0.0035], [Q, 0, 0]);
  s.teil(w.chrom, raendel(0.0052, 0.0045, 18), [x, y, z + 0.004], [Q, 0, 0]);
  for (const k of [-1, 1]) s.teil(w.strich, new BoxGeometry(0.0012, 0.0012, 0.0035), [x + k * 0.0052, y, z + 0.004]);
  s.teil(w.schwarz, walze(0.0038, 0.007, 14), [x, y, z + 0.0115], [Q, 0, 0]);
  s.teil(w.schwarz, walze(0.0028, 0.006, 12), [x, y, z + 0.0175], [Q, 0, 0]);
}

/** Netz aus dem Bausatz an einen Ort setzen */
export function netz(bs: Bausatz, ziel: Group, name: string, geo: () => BufferGeometry, mat: Material, x = 0, y = 0, z = 0): Mesh {
  const m = new Mesh(bs.geometrie(name, geo), mat);
  m.position.set(x, y, z);
  ziel.add(m);
  return m;
}
