// Bauteile der Realansicht des Plattenkondensators: Schiene mit Reitern und Isolierstützen, Gerätegehäuse, Schalter, Stativfuß, Leitungen.
// Maße in m (Szeneneinheiten). Ursprung der Teile auf der Tischfläche, soweit nicht anders angegeben.
import { CatmullRomCurve3, CylinderGeometry, Group, Mesh, TubeGeometry, Vector3, type BufferGeometry, type Material, type Object3D } from "three";
import { buchse, drehkoerper, rundQuader, stecker, verbinde, type Bausatz } from "../ui/bausatz";
import { anzeigeRahmen, drehknopf, gehaeuse, kippschalter, kordelschraube, raendel } from "../ui/laborteile";
import { isolierfarbe, materialSatz, type IsolierFarbe } from "../ui/material";

const netz = (bs: Bausatz, schluessel: string, material: Material, teile: () => BufferGeometry[]): Mesh =>
  new Mesh(bs.geometrie(`kond:${schluessel}`, () => verbinde(teile())), material);

/**
 * Feste Teile einer Gruppe je Werkstoff zu einem Mesh zusammenfassen (weniger Draw Calls). Schilder, Untergruppen in `ohne` und
 * durchsichtige Teile bleiben einzeln. Gibt die neu angelegten Geometrien zurück (der Aufrufer gibt sie frei).
 */
export function buendle(wurzel: Group, ohne: readonly Object3D[] = []): BufferGeometry[] {
  wurzel.updateMatrixWorld(true);
  const zurueck = wurzel.matrixWorld.clone().invert(), nach = new Map<Material, { teile: BufferGeometry[]; meshes: Mesh[] }>();
  const suche = (o: Object3D) => {
    if (ohne.includes(o)) return;
    const m = o as Mesh;
    if (m.isMesh && !(m.material as Material).transparent) {
      let e = nach.get(m.material as Material);
      if (!e) nach.set(m.material as Material, (e = { teile: [], meshes: [] }));
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal" && name !== "uv") g.deleteAttribute(name);
      e.teile.push(g.applyMatrix4(zurueck.clone().multiply(m.matrixWorld)));
      e.meshes.push(m);
    }
    for (const k of o.children) suche(k);
  };
  suche(wurzel);
  const neu: BufferGeometry[] = [];
  for (const [material, e] of nach) {
    const g = verbinde(e.teile);
    for (const teil of e.teile) teil.dispose();
    for (const m of e.meshes) m.removeFromParent();
    neu.push(g);
    wurzel.add(new Mesh(g, material));
  }
  return neu;
}

/** Höhen über dem Tisch: Oberkante der Schiene, Oberkante der Reiter */
export const SCHIENE_H = 0.02, REITER_OBEN = 0.032;
/** halbe Länge der Schiene: auch beim größten Plattenabstand stehen beide Reiter darauf, die Stativfüße stehen außerhalb */
export const SCHIENE_HALB = 0.235;

/** Dreikantschiene mit breitem Sockel, Laufleiste und schwarzen Endkappen */
export function schiene(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group(), l = 2 * SCHIENE_HALB;
  gr.add(
    netz(bs, "schiene", ms.alu, () => [
      rundQuader(l, 0.008, 0.05, 0.0025, 2).translate(0, 0.004, 0),
      rundQuader(l, 0.008, 0.02, 0.001, 1).translate(0, 0.01, 0),
      rundQuader(l, 0.007, 0.03, 0.002, 2).translate(0, SCHIENE_H - 0.0035, 0),
    ]),
    netz(bs, "schiene-kappen", ms.kunststoffSchwarz, () => [-1, 1].map((v) => rundQuader(0.007, SCHIENE_H + 0.001, 0.052, 0.002, 1).translate(v * (SCHIENE_HALB + 0.003), (SCHIENE_H + 0.001) / 2, 0))),
  );
  return gr;
}

/**
 * Reiter mit Isolierstütze. Die Stütze steht bei x = 0 (Mitte der Platte), der Reiter reicht nur nach `aussen` (−1 links, +1 rechts),
 * damit sich die zwei Reiter auch beim kleinsten Plattenabstand nicht durchdringen. `oben`: Höhe der Unterseite der Plattenklemme.
 */
export function reiterStuetze(bs: Bausatz, aussen: 1 | -1, oben: number, acryl: Material): Group {
  const ms = materialSatz(bs), gr = new Group(), mx = aussen * 0.016, y0 = REITER_OBEN;
  const guss = netz(bs, `reiter:${aussen}`, ms.kunststoffSchwarz, () => [
    rundQuader(0.04, REITER_OBEN - 0.011, 0.056, 0.003, 2).translate(mx, (REITER_OBEN + 0.011) / 2, 0),
    ...[-1, 1].map((v) => rundQuader(0.04, 0.012, 0.01, 0.002, 1).translate(mx, 0.012, v * 0.0245)),
  ]);
  const schraube = kordelschraube(bs, 0.0075, 0.006);
  schraube.position.set(aussen * 0.022, 0.022, 0.027);
  const fassung = netz(bs, "fassung", ms.alu, () => [
    new CylinderGeometry(0.0088, 0.0088, 0.008, 20).translate(0, y0 + 0.004, 0),
    new CylinderGeometry(0.0088, 0.0088, 0.007, 20).translate(0, oben - 0.0035, 0),
  ]);
  const stab = new Mesh(bs.geometrie(`kond:stuetze:${oben}`, () => new CylinderGeometry(0.0068, 0.0068, oben - y0, 18).translate(0, (oben + y0) / 2, 0)), acryl);
  stab.renderOrder = 2;
  gr.add(guss, schraube, fassung, stab);
  return gr;
}

/** Klemmbuchse auf der Plattenoberkante: gerändelte Messingmutter, darauf die Buchse. Ursprung auf der Plattenkante, Mündung bei y = h + 0,0066 */
export function klemmbuchse(bs: Bausatz, farbe: IsolierFarbe, h: number): Group {
  const ms = materialSatz(bs), gr = new Group();
  gr.add(netz(bs, `klemmbuchse:${h}`, ms.messing, () => [
    new CylinderGeometry(0.0038, 0.0038, h, 14).translate(0, h / 2, 0),
    raendel(0.0066, 0.005, 18).translate(0, h - 0.0062, 0),
    new CylinderGeometry(0.0052, 0.0052, 0.002, 18).translate(0, 0.0008, 0),
  ]));
  const bu = buchse(bs, farbe);
  bu.rotation.x = -Math.PI / 2;
  bu.position.y = h - 0.001;
  gr.add(bu);
  return gr;
}

/**
 * Netzgerät oder Messverstärker (0,12 × 0,07 × 0,06): Anzeige mit Rahmen, Drehknöpfe, Netzschalter, oben eine Buchse, hinten eine für die Rückleitung.
 * Die Anzeigefläche liegt bei y = 0,043, z = `vorn` (das Glas setzt die Szene).
 */
export function geraet(bs: Bausatz, farbe: IsolierFarbe, anzeige: Material): Group {
  const gr = new Group();
  const { gruppe, vorn } = gehaeuse(bs, { breite: 0.12, hoehe: 0.07, tiefe: 0.06, schlitze: false, farbe: 0x56616e });
  const glas = new Mesh(bs.geometrie("kond:anzeige", () => rundQuader(0.098, 0.033, 0.0008, 0.0002, 1)), anzeige);
  glas.position.set(0, 0.043, vorn);
  const rahmen = anzeigeRahmen(bs, 0.098, 0.033, 0.0025);
  rahmen.position.set(0, 0.043, vorn - 0.0002);
  gr.add(gruppe, rahmen, glas);
  for (const x of [0.018, 0.04]) {
    const k = drehknopf(bs, 0.0055);
    k.position.set(x, 0.0145, vorn);
    gr.add(k);
  }
  const ein = kippschalter(bs, 0.008);
  ein.gruppe.position.set(-0.04, 0.0145, vorn);
  gr.add(ein.gruppe);
  const oben = buchse(bs, farbe);
  oben.rotation.x = -Math.PI / 2;
  // Buchse in der äußeren hinteren Ecke, damit Stecker und Kabel neben dem Namensschild bleiben
  oben.position.set(farbe === "rot" ? -0.046 : 0.046, 0.0695, -0.014);
  const hinten = buchse(bs, "blau");
  hinten.rotation.y = Math.PI;
  hinten.position.set(0, 0.03, -0.03);
  gr.add(oben, hinten);
  return gr;
}

/** Messerschalter auf Isoliersockel: zwei Kontaktböcke mit Fuß und Schraube, mit Buchsen nach hinten, Schaltmesser mit Griff. Drehpunkt links, `messer.rotation.z` öffnet */
export function messerschalter(bs: Bausatz): { gruppe: Group; messer: Group } {
  const ms = materialSatz(bs), gruppe = new Group(), messer = new Group();
  gruppe.add(
    netz(bs, "schalter-sockel", ms.kunststoffSchwarz, () => [rundQuader(0.07, 0.018, 0.032, 0.0025, 2).translate(0, 0.009, 0)]),
    netz(bs, "schalter-boecke", ms.messing, () => [
      ...[-1, 1].flatMap((v) => [-1, 1].map((w) => rundQuader(0.009, 0.019, 0.0024, 0.0008, 1).translate(v * 0.022, 0.027, w * 0.0052))),
      new CylinderGeometry(0.0024, 0.0024, 0.016, 12).rotateX(Math.PI / 2).translate(-0.022, 0.033, 0),
      ...[-1, 1].map((v) => rundQuader(0.016, 0.0032, 0.019, 0.0008, 1).translate(v * 0.024, 0.0194, 0)),
    ]),
    netz(bs, "schalter-schrauben", ms.chrom, () => [-1, 1].map((v) => new CylinderGeometry(0.0024, 0.0028, 0.0022, 12).translate(v * 0.029, 0.022, 0))),
  );
  for (const x of [-0.022, 0.022]) {
    const bu = buchse(bs, "rot");
    bu.rotation.y = Math.PI;
    bu.position.set(x, 0.0095, -0.016);
    gruppe.add(bu);
  }
  messer.add(
    netz(bs, "schalter-messer", ms.kupferBlank, () => [rundQuader(0.05, 0.007, 0.0045, 0.001, 1).translate(0.025, 0, 0)]),
    netz(bs, "schalter-griff", ms.isolierung(isolierfarbe("rot")), () => [
      drehkoerper([[0, 0], [0.0052, 0], [0.0036, 0.007], [0.0068, 0.017], [0.0062, 0.024], [0, 0.0265]], 16, { hart: false }).translate(0.048, 0.002, 0),
    ]),
  );
  messer.position.set(-0.022, 0.033, 0);
  gruppe.add(messer);
  return { gruppe, messer };
}

/** Runder Stativfuß aus Guss mit Hals und Klemmschraube */
export function stativFuss(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group();
  gr.add(netz(bs, "stativfuss", ms.guss, () => [
    drehkoerper([[0, 0], [0.033, 0], [0.033, 0.006], [0.03, 0.009], [0.012, 0.013], [0.0085, 0.03], [0.006, 0.031], [0, 0.031]], 28),
  ]));
  const s = kordelschraube(bs, 0.006, 0.01);
  s.position.set(0, 0.022, 0.006);
  gr.add(s);
  return gr;
}

/** Experimentierleitung durch die Punkte, taucht nie unter `boden`. Die Geometrie gehört dem Aufrufer (dispose) */
export function leitung(bs: Bausatz, punkte: Vector3[], farbe: IsolierFarbe, boden: number): Mesh {
  const glatt = new CatmullRomCurve3(punkte, false, "centripetal").getSpacedPoints(64);
  for (const p of glatt) p.y = Math.max(p.y, boden);
  return new Mesh(new TubeGeometry(new CatmullRomCurve3(glatt, false, "centripetal"), bs.seg(72, 36), 0.0021, 8, false), materialSatz(bs).isolierung(isolierfarbe(farbe)));
}

/** Stecker am Kabelende `ort`, Stift in Richtung `richtung` */
export function steckerIn(bs: Bausatz, farbe: IsolierFarbe, ort: Vector3, richtung: Vector3): Group {
  const st = stecker(bs, farbe);
  st.position.copy(ort);
  st.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), richtung);
  return st;
}
