// Gerätebau zu Wien-Filter und Massenspektrometer: Röhrensockel und -halter, Spulenstützen, Durchführungen, Edelstahlkammer mit Flanschen,
// Ionenquelle, Pumpschlauch und Sonde. Alles je Werkstoff zusammengefasst (wenige Draw Calls). Maße in m, Koordinaten wie in szene.ts.
import {
  CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Path, Shape, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry,
  type InstancedMesh, type Material, type Object3D,
} from "three";
import { drehkoerper, rundQuader, stecker, verbinde, type Bausatz } from "../ui/bausatz";
import { schraubenGeometrie } from "../ui/laborteile";
import { materialSatz, type IsolierFarbe } from "../ui/material";
import { sammler } from "../ui/optikteile";
import { K } from "./physik";

const walze = (r: number, h: number, seg = 24) => new CylinderGeometry(r, r, h, seg);
const QUER: [number, number, number] = [0, 0, Math.PI / 2];
const VOR: [number, number, number] = [Math.PI / 2, 0, 0];

export function werkstoffe(bs: Bausatz) {
  const ms = materialSatz(bs);
  return {
    ms,
    edelstahl: bs.material("wf-edelstahl", () => new MeshStandardMaterial({ color: 0xaab1ba, metalness: 0.82, roughness: 0.38 })),
    keramik: bs.material("wf-keramik", () => new MeshStandardMaterial({ color: 0xe9e4d8, metalness: 0, roughness: 0.45 })),
  };
}

/** Schalenförmiger Halter unter der Röhre: flaches Band (innen ri, außen ra, Breite entlang der Röhrenachse) als Kreisbogen quer zur Achse */
function schale(ri: number, ra: number, breite: number, bogen: number) {
  const a0 = 1.5 * Math.PI - bogen / 2, a1 = 1.5 * Math.PI + bogen / 2;
  const form = new Shape();
  form.absarc(0, 0, ra, a0, a1, false);
  form.lineTo(Math.cos(a1) * ri, Math.sin(a1) * ri);
  const innen = new Path();
  innen.absarc(0, 0, ri, a1, a0, true);
  form.curves.push(...innen.curves);
  form.closePath();
  return new ExtrudeGeometry(form, { depth: breite, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -breite / 2).rotateY(Math.PI / 2);
}

/** Leitung als Schlauch durch die Punkte (erster und letzter Punkt sind die Kabelenden), auf Wunsch mit Bananensteckern in Richtung der Enden */
export function zug(bs: Bausatz, punkte: readonly Vector3[], farbe: IsolierFarbe, mitStecker = true, boden?: (p: Vector3) => number): Group {
  const { ms } = werkstoffe(bs);
  const kurve = new CatmullRomCurve3(punkte.map((p) => p.clone()), false, "centripetal");
  // Die weiche Kurve schwingt an Knicken etwas unter die Auflage: dort anheben, damit nichts in Tisch oder Grundbrett taucht
  if (boden) {
    const roh = kurve.getPoint.bind(kurve);
    kurve.getPoint = (u: number, ziel?: Vector3) => {
      const p = roh(u, ziel);
      p.y = Math.max(p.y, boden(p));
      return p;
    };
  }
  const gr = new Group();
  const isoliert = ms.isolierung(farbe === "rot" ? 0xc0392b : farbe === "blau" ? 0x2563c9 : 0x1c1e22);
  gr.add(new Mesh(new TubeGeometry(kurve, Math.min(80, 16 + Math.round(kurve.getLength() * 120)), 0.0016, 6, false), isoliert));
  if (!mitStecker) return gr;
  const z = new Vector3(0, 0, 1);
  const anfang = stecker(bs, farbe), ende = stecker(bs, farbe);
  anfang.position.copy(punkte[0]!);
  anfang.quaternion.setFromUnitVectors(z, kurve.getTangent(0).negate());
  ende.position.copy(punkte[punkte.length - 1]!);
  ende.quaternion.setFromUnitVectors(z, kurve.getTangent(1));
  gr.add(anfang, ende);
  return gr;
}

/** Ablenkröhre: Sockel am Hals, Glasdurchführungen, Plattenträger, Schirmstäbe */
export function roehrenTeile(bs: Bausatz): { fest: Group; deko: Group } {
  const { ms, edelstahl, keramik } = werkstoffe(bs);
  const s = sammler(bs, "wf-rohr", []), d = sammler(bs, "wf-rohr-deko", []);
  // Sockel des Halses: Kunststoffkappe mit Griffrillen und Metallkragen zum Glas
  s.teil(ms.kunststoffSchwarz, drehkoerper([[0, -0.135], [0.0245, -0.135], [0.027, -0.132], [0.027, -0.11], [0.0255, -0.108], [0.027, -0.106], [0.027, -0.1], [0.0235, -0.096], [0, -0.096]], 32), [0, 0, 0], [0, 0, -Math.PI / 2]);
  s.teil(ms.alu, drehkoerper([[0.0222, -0.097], [0.0245, -0.097], [0.0245, -0.089], [0.0222, -0.089]], 32), [0, 0, 0], [0, 0, -Math.PI / 2]);
  for (const a of [-1, 1]) {
    // Zuführungen der Platten durch den Kolben
    s.teil(ms.chrom, walze(0.0012, 0.0355, 10), [0.018, a * 0.0428, 0.012]);
    s.teil(ms.kunststoffSchwarz, drehkoerper([[0, -0.006], [0.0095, -0.006], [0.0095, -0.002], [0.0075, 0.001], [0, 0.001]], 24), [0.018, a * 0.06, 0.012], [a > 0 ? 0 : Math.PI, 0, 0]);
    // Tragstäbe des Leuchtschirms (außerhalb des Rasters)
    s.teil(ms.alu, walze(0.0009, 0.19, 8), [0.11, a * 0.0462, -0.0056], QUER);
    // Bügel von den Tragstäben zum Quetschfuß im Hals
    d.teil(edelstahl, new TubeGeometry(new CatmullRomCurve3([new Vector3(-0.042, a * 0.0195, -0.0056), new Vector3(-0.016, a * 0.0255, -0.0056), new Vector3(0.016, a * 0.0462, -0.0056)], false, "centripetal"), 12, 0.0009, 6, false), [0, 0, 0]);
    // rechtes Ende: Stütze mit Keramikpuffer an der Glaswand
    d.teil(ms.alu, walze(0.0009, 0.011, 8), [0.204, a * 0.0515, -0.0056]);
    d.teil(keramik, walze(0.0028, 0.0025, 12), [0.204, a * 0.0575, -0.0056]);
  }
  // Ring des Quetschfußes im Hals, an ihm hängen die Bügel
  d.teil(edelstahl, new TorusGeometry(0.0198, 0.001, 6, 24).rotateY(Math.PI / 2), [-0.042, 0, 0]);
  return { fest: s.fertig(new Group()), deko: d.fertig(new Group()) };
}

/** Grundbrett der Röhre mit zwei Säulen und Halbschalen (bleibt im Schema) sowie Spulenstützen (nur Realansicht). tisch: Höhe der Tischplatte */
export function roehrenStaender(bs: Bausatz, tisch: number): { fest: Group; deko: Group } {
  const { ms, edelstahl } = werkstoffe(bs);
  const s = sammler(bs, "wf-staender", []), d = sammler(bs, "wf-stuetzen", []);
  const oben = tisch + 0.01;
  s.teil(bs.material("wf-brett", () => new MeshStandardMaterial({ color: 0x343c49, metalness: 0.25, roughness: 0.5 })), rundQuader(0.37, 0.008, 0.2, 0.003, 2), [0.04, tisch + 0.006, -0.003]);
  for (const x of [-0.128, 0.208]) for (const z of [-0.087, 0.081]) s.teil(ms.gummi, walze(0.007, 0.0025, 14), [x, tisch + 0.00125, z]);
  for (const [x, r, bogen] of [[-0.115, 0.0292, 2.2], [0.2, 0.0618, 1.3]] as const) {
    const sattel = -r - 0.004;
    s.teil(ms.guss, drehkoerper([[0, 0], [0.02, 0], [0.02, 0.006], [0.011, 0.012], [0.009, 0.018], [0, 0.018]], 24), [x, oben, 0]);
    s.teil(edelstahl, walze(0.0055, sattel - oben, 18), [x, (sattel + oben) / 2, 0]);
    s.teil(ms.kunststoffSchwarz, rundQuader(0.018, 0.009, 0.022, 0.002, 2), [x, sattel - 0.001, 0]);
    s.teil(ms.alu, schale(r + 0.0012, r + 0.0048, 0.011, bogen), [x, 0, 0]);
    s.teil(ms.gummi, schale(r - 0.0012, r + 0.0012, 0.013, bogen), [x, 0, 0]);
    d.teil(ms.kunststoffSchwarz, walze(0.0045, 0.012, 14), [x, oben + 0.045, 0.009], VOR);
  }
  // Spulen: je zwei Säulen mit Klemmbacke am Spulenrand
  const rand = -Math.sqrt(0.0895 ** 2 - 0.055 ** 2);
  for (const z of [-0.082, 0.082]) for (const x of [-0.005, 0.105]) {
    d.teil(ms.guss, walze(0.008, 0.006, 20), [x, oben + 0.003, z]);
    d.teil(edelstahl, walze(0.0038, rand - oben, 14), [x, (rand + oben) / 2, z]);
    d.teil(ms.kunststoffSchwarz, rundQuader(0.014, 0.013, 0.019, 0.002, 2), [x, rand, z]);
    d.teil(ms.chrom, schraubenGeometrie(bs, 0.0026).clone(), [x, rand, z + 0.0095]);
  }
  return { fest: s.fertig(new Group()), deko: d.fertig(new Group()) };
}

/** Edelstahlkammer: Rahmen (bleibt im Schema), Flanschleiste mit Schrauben, Stutzen, Pumpschlauch, Füße und Sonde (nur Realansicht) */
export function kammer(bs: Bausatz, tisch: number): { fest: Group; deko: Group } {
  const { ms, edelstahl } = werkstoffe(bs);
  const s = sammler(bs, "wf-kammer", []), d = sammler(bs, "wf-flansche", []);
  const kopf = () => schraubenGeometrie(bs, 0.0042).clone();
  for (const [x, y, b, h] of [[0.19, 0.245, 0.544, 0.014], [0.19, -0.135, 0.544, 0.014], [-0.075, 0.055, 0.014, 0.366], [0.455, 0.055, 0.014, 0.366]] as const) {
    s.teil(edelstahl, rundQuader(b, h, 0.046, 0.002, 2), [x, y, -0.002]);
    s.teil(edelstahl, rundQuader(b > h ? b + 0.008 : 0.02, b > h ? 0.02 : h - 0.006, 0.006, 0.0015, 1), [x, y, 0.024]);
  }
  for (let i = 0; i <= 8; i++) for (const y of [-0.135, 0.245]) d.teil(ms.chrom, kopf(), [-0.075 + (i * 0.53) / 8, y, 0.027]);
  for (let i = 1; i < 6; i++) for (const x of [-0.075, 0.455]) d.teil(ms.chrom, kopf(), [x, -0.135 + (i * 0.38) / 6, 0.027]);

  /** Rohrstutzen mit Flansch, entlang +y gebaut und dann gedreht */
  const stutzen = (ort: [number, number, number], dreh: [number, number, number], r: number, l: number) => {
    const teile = [
      [edelstahl, drehkoerper([[r, 0], [r, l], [r * 1.55, l], [r * 1.55, l + 0.005], [r * 1.5, l + 0.006], [0, l + 0.006]], 28)],
      [edelstahl, drehkoerper([[r * 1.55, l + 0.007], [r * 1.55, l + 0.012], [r * 1.48, l + 0.013], [0, l + 0.013]], 28)],
      [ms.kupferBlank, drehkoerper([[r * 1.35, l + 0.005], [r * 1.35, l + 0.008]], 28)],
    ] as const;
    for (const [m, g] of teile) d.teil(m, g, ort, dreh);
    const [, , rz] = dreh;
    for (let i = 0; i < 6; i++) {
      const w = (i / 6) * Math.PI * 2, g = schraubenGeometrie(bs, 0.0028).clone().rotateX(-Math.PI / 2);
      g.translate(Math.cos(w) * r * 1.25, l + 0.013, Math.sin(w) * r * 1.25);
      d.teil(ms.chrom, g, ort, [0, 0, rz]);
    }
  };
  // Messröhre oben links, Blindflansch oben rechts, Pumpanschluss an der Seite
  stutzen([0.02, 0.252, -0.002], [0, 0, 0], 0.014, 0.012);
  stutzen([0.3, 0.252, -0.002], [0, 0, 0], 0.014, 0.004);
  stutzen([0.462, 0.1, -0.002], [0, 0, -Math.PI / 2], 0.016, 0.014);
  // Messröhrenkopf: Zylinder mit Bund und Steckerbuchse, die Messleitung läuft hinter der Kammer zur Pumpe
  d.teil(ms.alu, drehkoerper([[0, 0], [0.0135, 0], [0.0135, 0.004], [0.0105, 0.005], [0.0105, 0.03], [0.0095, 0.032], [0, 0.032]], 20), [0.02, 0.271, -0.002]);
  d.teil(ms.kunststoffSchwarz, drehkoerper([[0, 0], [0.0062, 0], [0.0062, 0.008], [0.004, 0.011], [0.0025, 0.016], [0, 0.016]], 16), [0.02, 0.303, -0.002]);
  // Pumpe auf dem Tisch hinter dem Seitenstutzen: Gehäuse mit Motor und Saugflansch
  const px = 0.5, pz = -0.15;
  d.teil(ms.blech(0x3d4856), rundQuader(0.085, 0.052, 0.07, 0.008, 2), [px, tisch + 0.032, pz]);
  d.teil(ms.kunststoffSchwarz, walze(0.024, 0.045, 20), [px - 0.064, tisch + 0.032, pz], QUER);
  for (const x of [-0.03, 0.03]) d.teil(ms.gummi, rundQuader(0.012, 0.008, 0.066, 0.002, 1), [px + x, tisch + 0.004, pz]);
  d.teil(edelstahl, drehkoerper([[0, 0], [0.018, 0], [0.018, 0.005], [0.012, 0.006], [0.012, 0.018], [0, 0.018]], 20), [px, tisch + 0.058, pz]);
  const messleitung = [[0.02, 0.318, -0.002], [0.02, 0.332, -0.009], [0.02, 0.333, -0.026], [0.02, 0.316, -0.041], [0.021, 0.27, -0.047], [0.025, 0.02, -0.055], [0.05, tisch + 0.02, -0.09], [0.1, tisch + 0.003, -0.15], [0.3, tisch + 0.003, -0.19], [0.415, tisch + 0.02, -0.165], [0.46, tisch + 0.035, -0.15]];
  d.teil(ms.kunststoffSchwarz, new TubeGeometry(new CatmullRomCurve3(messleitung.map((p) => new Vector3(...(p as [number, number, number]))), false, "centripetal"), 96, 0.0022, 6, false), [0, 0, 0]);
  // Wellschlauch vom Seitenstutzen in den Saugflansch der Pumpe
  const weg = new CatmullRomCurve3([new Vector3(0.49, 0.1, -0.002), new Vector3(0.528, 0.095, -0.012), new Vector3(0.545, 0.035, -0.06), new Vector3(0.525, -0.055, -0.125), new Vector3(px, tisch + 0.1, pz), new Vector3(px, tisch + 0.072, pz)], false, "centripetal");
  d.teil(edelstahl, new TubeGeometry(weg, 32, 0.0085, 8, false), [0, 0, 0]);
  for (let i = 1; i < 36; i++) {
    const t = i / 36, ring = new TorusGeometry(0.009, 0.0018, 4, 12);
    const p = weg.getPointAt(t), richtung = weg.getTangentAt(t);
    ring.lookAt(richtung);
    d.teil(edelstahl, ring, [p.x, p.y, p.z]);
  }
  // Füße aus Aluprofil mit Grundplatte
  const unten = -0.142 - 0.007;
  for (const [x, breite] of [[-0.07, 0.034], [0.44, 0.05]] as const) {
    d.teil(ms.guss, rundQuader(breite, 0.008, 0.1, 0.0025, 1), [x, tisch + 0.004, -0.002]);
    d.teil(ms.alu, rundQuader(0.022, unten - tisch - 0.008, 0.036, 0.002, 1), [x, (unten + tisch + 0.008) / 2, -0.002]);
    for (const z of [-0.04, 0.036]) d.teil(ms.chrom, kopf().rotateX(-Math.PI / 2), [x, tisch + 0.008, z]);
  }
  // Durchführungen am Boden: Spannung für den Filter, Hallsonde
  for (const x of [-0.03, 0.03]) d.teil(ms.kunststoffSchwarz, walze(0.01, 0.004, 20), [x, unten - 0.0005, 0]);
  d.teil(edelstahl, walze(0.008, 0.012, 20), [0.4, unten - 0.006, -0.002]);
  d.teil(ms.kunststoffSchwarz, walze(0.0048, 0.014, 16), [0.4, unten - 0.018, -0.002]);
  return { fest: s.fertig(new Group()), deko: d.fertig(new Group()) };
}

/** Ionenquelle, Filterhalter, Spaltschrauben und Träger der Detektorleiste */
export function spektroEinbau(bs: Bausatz): { fest: Group; deko: Group } {
  const { ms, edelstahl, keramik } = werkstoffe(bs);
  const s = sammler(bs, "wf-einbau", []), d = sammler(bs, "wf-einbau-deko", []);
  // Ionenquelle: Blechkörper mit Deckel und Austrittsdüse, auf Keramikstützen
  s.teil(edelstahl, rundQuader(0.045, 0.024, 0.03, 0.003, 2), [0, -0.11, 0]);
  s.teil(ms.alu, rundQuader(0.047, 0.004, 0.032, 0.0012, 1), [0, -0.096, 0]);
  s.teil(ms.chrom, drehkoerper([[0.006, 0], [0.005, 0.003], [0.0018, 0.0035], [0, 0.0035]], 20), [0, -0.094, 0]);
  for (const x of [-0.014, 0.014]) {
    s.teil(keramik, walze(0.0045, 0.006, 16), [x, -0.125, 0]);
    d.teil(ms.chrom, schraubenGeometrie(bs, 0.0024).clone(), [x, -0.11, 0.015]);
  }
  // Keramikstützen der Filterplatten und Spaltbleche zur Rückwand
  for (const x of [-0.017, 0.017]) for (const y of [-0.074, -0.032]) d.teil(keramik, walze(0.0028, 0.008, 12), [x, y, -0.015], VOR);
  for (const a of [-1, 1]) {
    d.teil(keramik, walze(0.003, 0.009, 12), [a * 0.022, -0.006, -0.0155], VOR);
    d.teil(ms.chrom, schraubenGeometrie(bs, 0.0022).clone().rotateX(-Math.PI / 2), [a * 0.022, -0.003, 0.006]);
  }
  // Träger hinter der Detektorleiste
  s.teil(ms.alu, rundQuader(K.detMax - K.detMin + 0.014, 0.025, 0.004, 0.001, 1), [(K.detMax + K.detMin) / 2 + 0.003, -0.012, -0.001]);
  for (const x of [0.09, 0.2, 0.33]) d.teil(ms.alu, walze(0.0035, 0.016, 12), [x, -0.012, -0.011], VOR);
  d.teil(ms.chrom, schraubenGeometrie(bs, 0.0025).clone(), [K.detMax + 0.0065, -0.012, 0.001]);
  return { fest: s.fertig(new Group()), deko: d.fertig(new Group()) };
}

/**
 * Fasst alle unbewegten, undurchsichtigen Teile unter `wurzel` je Werkstoff zu einem Mesh zusammen (spart Draw Calls, auch im Schattendurchgang).
 * Anzeigen und Leuchten (MeshBasicMaterial) sowie alles unter `ausser` bleiben unverändert. Nur einmal nach dem Aufbau aufrufen.
 */
export function verschmelzen(bs: Bausatz, wurzel: Group, name: string, ausser: readonly Object3D[] = []) {
  wurzel.updateMatrixWorld(true);
  const zurueck = wurzel.matrixWorld.clone().invert();
  const korb = new Map<Material, { meshes: Mesh[]; geos: BufferGeometry[] }>();
  const gehe = (o: Object3D) => {
    if (ausser.includes(o)) return;
    const m = o as Mesh;
    if (m.isMesh && !(m as InstancedMesh).isInstancedMesh && (m.material as MeshStandardMaterial).isMeshStandardMaterial && !(m.material as Material).transparent) {
      let e = korb.get(m.material as Material);
      if (!e) korb.set(m.material as Material, (e = { meshes: [], geos: [] }));
      e.meshes.push(m);
      e.geos.push(m.geometry.clone().applyMatrix4(zurueck.clone().multiply(m.matrixWorld)));
    }
    o.children.forEach(gehe);
  };
  gehe(wurzel);
  let i = 0;
  for (const [material, { meshes, geos }] of korb) {
    const geo = bs.geometrie(`wf-block:${name}:${i++}`, () => verbinde(geos));
    for (const g of geos) g.dispose();
    for (const m of meshes) m.removeFromParent();
    wurzel.add(new Mesh(geo, material));
  }
}
