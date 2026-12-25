// Bauteile der Szene „Zentralkraftgerät“: Motoreinheit, Alu-Profilarm, Kraftsensor, Wagen, Gegengewicht, Lichtschranke am Stativ, Luftkissentisch.
// Maße in m. Gleiches Material ist zusammengefasst, damit wenige Draw Calls entstehen.
import {
  CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, SphereGeometry,
  TorusGeometry, TubeGeometry, Vector3,
  type BufferGeometry, type Material, type Object3D,
} from "three";
import { buchse, drehkoerper, kabel, rundQuader, stativstange, verbinde, type Bausatz, type Profil } from "../ui/bausatz";
import { gehaeuse, kippschalter, kordelschraube, raendel, schrauben } from "../ui/laborteile";
import { materialSatz } from "../ui/material";

/** ein Mesh aus mehreren Teilen gleichen Materials */
const netz = (bs: Bausatz, schluessel: string, material: Material, teile: () => BufferGeometry[]): Mesh =>
  new Mesh(bs.geometrie(`kr:${schluessel}`, () => verbinde(teile())), material);
const walze = (r: number, l: number, seg = 24) => new CylinderGeometry(r, r, l, seg);
const dreh = (profil: Profil, seg = 32) => drehkoerper(profil, seg);
const quer = (g: BufferGeometry) => g.rotateX(Math.PI / 2);
const laengs = (g: BufferGeometry) => g.rotateZ(Math.PI / 2);
const ecken = (x: number, z: number) => [-1, 1].flatMap((a) => [-1, 1].map((b) => [a * x, b * z] as const));

/** ruhiges, gleichmäßiges Alu (stranggepresstes, eloxiertes Profil) ohne Flecken */
const profilAlu = (bs: Bausatz) => bs.material("kr:profil-alu", () => new MeshStandardMaterial({ color: 0xc3c8cf, metalness: 0.82, roughness: 0.4 }));

/**
 * Unbewegte Teile unter `wurzel` je Werkstoff zu einem Netz zusammenfassen (viel weniger Draw Calls). Teile mit `userData.lebt`
 * (sie werden später umgeschaltet) und Beschriftungen bleiben, wie sie sind.
 */
export function fasse(bs: Bausatz, wurzel: Group, name: string) {
  wurzel.updateWorldMatrix(true, true);
  const zurueck = new Matrix4().copy(wurzel.matrixWorld).invert();
  const koerbe = new Map<Material, Mesh[]>();
  wurzel.traverse((o: Object3D) => {
    const m = o as Mesh;
    if (!m.isMesh || (m as InstancedMesh).isInstancedMesh || m.userData.lebt) return;
    const mat = m.material as Material;
    const korb = koerbe.get(mat);
    if (korb) korb.push(m); else koerbe.set(mat, [m]);
  });
  let i = 0;
  for (const [mat, meshes] of koerbe) {
    const nr = i++;
    if (meshes.length < 2) continue;
    const eins = new Mesh(bs.geometrie(`kr:fest:${name}:${nr}`, () => {
      const teile = meshes.map((m) => {
        const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        return g.applyMatrix4(new Matrix4().multiplyMatrices(zurueck, m.matrixWorld));
      });
      const ganz = verbinde(teile);
      for (const g of teile) g.dispose();
      return ganz;
    }), mat);
    eins.renderOrder = meshes[0]!.renderOrder;
    for (const m of meshes) m.removeFromParent();
    wurzel.add(eins);
  }
}

/** Motoreinheit: Gusssockel auf Gummifüßen, Motor mit Kühlrippen, Lagerflansch, Schleifringe, Welle bis unter den Arm */
export function motorEinheit(bs: Bausatz, ziel: Group) {
  const ms = materialSatz(bs);
  const lack = ms.blech(0x34405a);
  const rippen: [number, number][] = [[0.04, 0.033], [0.052, 0.033], [0.052, 0.038]];
  for (let y = 0.038; y < 0.062; y += 0.006) rippen.push([0.042, y], [0.042, y + 0.002], [0.051, y + 0.003], [0.051, y + 0.005], [0.042, y + 0.006]);
  rippen.push([0.046, 0.062], [0.046, 0.068], [0.043, 0.07], [0, 0.07]);
  ziel.add(
    netz(bs, "motor", lack, () => [rundQuader(0.17, 0.028, 0.17, 0.008, 3).translate(0, 0.019, 0), dreh(rippen, 36)]),
    netz(bs, "motor-fuss", ms.gummi, () => ecken(0.066, 0.066).map(([x, z]) => walze(0.011, 0.007, 16).translate(x, 0.0035, z))),
    netz(bs, "motor-flansch", ms.alu, () => [dreh([[0.034, 0.07], [0.034, 0.074], [0.031, 0.076], [0.014, 0.076], [0.014, 0.079], [0, 0.079]])]),
    netz(bs, "motor-isolator", ms.kunststoffSchwarz, () => [walze(0.015, 0.009).translate(0, 0.0825, 0)]),
    netz(bs, "motor-ringe", ms.messing, () => [0.0808, 0.0846].map((y) => walze(0.0158, 0.0022).translate(0, y, 0))),
    netz(bs, "motor-welle", ms.chrom, () => [walze(0.008, 0.012, 18).translate(0, 0.089, 0)]),
    schrauben(bs, "kr-motor", ecken(0.019, 0.019).map(([x, z]) => [x, 0.076, z] as const), 0.0032, "y"),
    schrauben(bs, "kr-sockel", ecken(0.068, 0.068).map(([x, z]) => [x, 0.033, z] as const), 0.004, "y"),
  );
  // Bürstenhalter vorn auf dem Flansch: zwei Federn liegen an den Schleifringen an
  ziel.add(
    netz(bs, "buerstenhalter", ms.kunststoffSchwarz, () => [rundQuader(0.022, 0.0064, 0.007, 0.0015, 1).translate(0, 0.0788, 0.0285)]),
    netz(bs, "buersten", ms.messing, () => [0.0808, 0.0846].flatMap((y) => [-0.0075, 0.0075].map((x) => rundQuader(0.0032, 0.0018, 0.018, 0.0005, 1).translate(x, y, 0.0222)))),
  );
  // Buchsen links für das Netzgerät, Durchführung vorn für die Messleitung des Kraftsensors
  for (const [z, farbe] of [[-0.045, "rot"], [-0.015, "schwarz"]] as const) {
    const b = buchse(bs, farbe);
    b.rotation.y = -Math.PI / 2;
    b.position.set(-0.085, 0.019, z);
    ziel.add(b);
  }
  ziel.add(netz(bs, "motor-tuelle", ms.gummi, () => [quer(walze(0.0065, 0.01, 16)).translate(-0.04, 0.019, 0.089), quer(walze(0.004, 0.008, 12)).translate(-0.04, 0.019, 0.097)]));
}

/** Drehbarer Arm: stranggepresstes Alu-Profil mit Nuten, Endkappen, Nabe mit Klemmschraube. Oberseite bei y = 0 */
export function armProfil(bs: Bausatz, arm: Group) {
  const ms = materialSatz(bs);
  arm.add(
    netz(bs, "arm", profilAlu(bs), () => [
      rundQuader(0.91, 0.005, 0.05, 0.0012, 1).translate(0, -0.0025, 0),
      rundQuader(0.906, 0.0064, 0.036, 0.0005, 1).translate(0, -0.008, 0),
      rundQuader(0.91, 0.005, 0.05, 0.0012, 1).translate(0, -0.0135, 0),
    ]),
    // Längsnut auf der freien Hälfte der Oberseite (gegenüber dem Maßband)
    netz(bs, "arm-nut", ms.kunststoffSchwarz, () => [rundQuader(0.902, 0.0006, 0.0055, 0.0002, 1).translate(0, 0.0001, -0.0135)]),
    netz(bs, "arm-kappen", ms.kunststoffSchwarz, () => [-1, 1].map((s) => rundQuader(0.01, 0.022, 0.054, 0.003, 2).translate(s * 0.457, -0.006, 0))),
    netz(bs, "arm-nabe", ms.guss, () => [walze(0.024, 0.009, 32).translate(0, -0.0205, 0), rundQuader(0.07, 0.003, 0.046, 0.001, 1).translate(0, -0.0172, 0)]),
    // Fuß der Fahne an der Endkappe
    netz(bs, "fahnenfuss", ms.alu, () => [rundQuader(0.008, 0.006, 0.022, 0.0012, 1).translate(0.45, 0.003, 0)]),
  );
}

/** Kraftsensor in der Achse: Montageplatte, eloxierter Block, schwarzer Deckel, Öse für den Faden (Höhe 2,6 cm) */
export function kraftSensor(bs: Bausatz, arm: Group) {
  const ms = materialSatz(bs);
  arm.add(
    netz(bs, "sensor-platte", ms.alu, () => [rundQuader(0.058, 0.004, 0.05, 0.001, 1).translate(0, 0.002, 0)]),
    netz(bs, "sensor", ms.blech(0x8a2f3b), () => [rundQuader(0.046, 0.031, 0.044, 0.005, 3).translate(0, 0.019, 0)]),
    netz(bs, "sensor-deckel", ms.kunststoffSchwarz, () => [rundQuader(0.038, 0.006, 0.036, 0.002, 2).translate(0, 0.037, 0), walze(0.006, 0.006, 16).translate(-0.008, 0.042, 0)]),
    netz(bs, "sensor-oese", ms.chrom, () => [
      laengs(walze(0.0032, 0.006, 12)).translate(0.025, 0.026, 0),
      new TorusGeometry(0.0036, 0.0011, 8, 16).translate(0.0305, 0.026, 0),
    ]),
    schrauben(bs, "kr-sensor", ecken(0.025, 0.02).map(([x, z]) => [x, 0.004, z] as const), 0.0024, "y"),
  );
}

/** Messwagen: Fahrgestell, Deck, vier Räder mit Naben, Öse zur Achse hin, weißer Strich in der Mitte (dort liest man r ab) */
export function messWagen(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  const blau = ms.blech(0x2f6db5);
  const raeder = [-0.022, 0.022].flatMap((x) => [-0.0245, 0.0245].map((z) => [x, z] as const));
  g.add(
    netz(bs, "wagen", blau, () => [
      rundQuader(0.064, 0.016, 0.034, 0.003, 2).translate(0, 0.021, 0),
      rundQuader(0.07, 0.0065, 0.044, 0.0024, 2).translate(0, 0.0318, 0),
    ]),
    // Aufnahme für den Haltestift der Scheiben und zwei Schrauben im Deck
    netz(bs, "wagen-bund", ms.messing, () => [dreh([[0.0064, 0.035], [0.0064, 0.0359], [0.0053, 0.0364], [0.0034, 0.0364], [0.0034, 0.0353], [0, 0.0353]], 24)]),
    schrauben(bs, "kr-wagen", [-1, 1].map((s) => [s * 0.027, 0.035, 0] as const), 0.003, "y"),
    netz(bs, "wagen-puffer", ms.gummi, () => [-1, 1].map((s) => rundQuader(0.005, 0.009, 0.03, 0.002, 1).translate(s * 0.0335, 0.019, 0))),
    netz(bs, "wagen-reifen", ms.kunststoffSchwarz, () => raeder.map(([x, z]) => quer(dreh([[0.006, -0.0032], [0.0088, -0.0032], [0.01, -0.0018], [0.01, 0.0018], [0.0088, 0.0032], [0.006, 0.0032]], 24)).translate(x, 0.01, z))),
    netz(bs, "wagen-naben", ms.chrom, () => [
      ...raeder.map(([x, z]) => quer(dreh([[0, -0.0036], [0.0028, -0.0036], [0.0032, -0.0026], [0.0064, -0.0026], [0.0064, 0.0026], [0.0032, 0.0026], [0.0028, 0.0036], [0, 0.0036]], 20)).translate(x, 0.01, z)),
      new TorusGeometry(0.0034, 0.001, 8, 14).translate(-0.0355, 0.026, 0),
    ]),
    netz(bs, "wagen-marke", ms.isolierung(0xf4f4ee), () => [-1, 1].flatMap((s) => [
      rundQuader(0.0018, 0.015, 0.0008, 0.0002, 1).translate(0, 0.021, s * 0.0172),
      rundQuader(0.0018, 0.0064, 0.0008, 0.0002, 1).translate(0, 0.0318, s * 0.0222),
    ])),
  );
  return g;
}

/** Geschlitzte Massescheibe aus Messing, Mitte im Ursprung (7 mm hoch) */
export const scheibenGeometrie = (bs: Bausatz): BufferGeometry =>
  bs.geometrie("kr:scheibe", () => dreh([[0, -0.0035], [0.0176, -0.0035], [0.019, -0.0022], [0.019, 0.0022], [0.0176, 0.0035], [0.0075, 0.0035], [0.0065, 0.0022], [0, 0.0022]], 32));

/** Haltestift für die Scheiben, mit Kopf */
export const stiftGeometrie = (bs: Bausatz): BufferGeometry =>
  bs.geometrie("kr:stift", () => dreh([[0.0038, 0.034], [0.0038, 0.0745], [0.0056, 0.076], [0.0056, 0.079], [0.0042, 0.0808], [0, 0.0808]], 18));

/** Körper unbekannter Masse: lackierter Zylinder mit Messingkopf */
export function unbekannterKoerper(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  g.add(
    netz(bs, "x", ms.blech(0x8a2f3b), () => [dreh([[0, 0.0352], [0.0205, 0.0352], [0.023, 0.0378], [0.023, 0.0645], [0.0205, 0.067], [0, 0.067]], 36)]),
    netz(bs, "x-kopf", ms.messing, () => [dreh([[0.007, 0.067], [0.0055, 0.07], [0.0085, 0.0715], [0.0085, 0.0755], [0.0065, 0.077], [0, 0.077]], 20)]),
  );
  return g;
}

/** Gegengewicht: Messingblock, der die Schiene seitlich umfasst, mit Klemmschraube von oben */
export function gegenGewicht(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  const klemme = kordelschraube(bs, 0.008, 0.007);
  klemme.rotation.x = -Math.PI / 2;
  klemme.position.y = 0.028;
  g.add(
    netz(bs, "gegen", ms.messing, () => [
      rundQuader(0.04, 0.027, 0.05, 0.004, 3).translate(0, 0.0148, 0),
      ...[-1, 1].map((s) => rundQuader(0.04, 0.022, 0.005, 0.0015, 1).translate(0, -0.004, s * 0.028)),
    ]),
    klemme,
  );
  return g;
}

/** U-förmige Brücke in der z-y-Ebene mit runden Ecken, 12 mm breit: Schenkel bei `z0` und `z1`, unten offen */
function uProfil(z0: number, z1: number, unten: number, oben: number): BufferGeometry {
  const d = 0.0035, breite = 0.012, ra = 0.008, ri = 0.004;
  const f = new Shape();
  f.moveTo(z0 - d, unten);
  f.lineTo(z0 - d, oben + 0.006 - ra);
  f.quadraticCurveTo(z0 - d, oben + 0.006, z0 - d + ra, oben + 0.006);
  f.lineTo(z1 + d - ra, oben + 0.006);
  f.quadraticCurveTo(z1 + d, oben + 0.006, z1 + d, oben + 0.006 - ra);
  f.lineTo(z1 + d, unten);
  f.lineTo(z1 - d, unten);
  f.lineTo(z1 - d, oben - 0.006 - ri);
  f.quadraticCurveTo(z1 - d, oben - 0.006, z1 - d - ri, oben - 0.006);
  f.lineTo(z0 + d + ri, oben - 0.006);
  f.quadraticCurveTo(z0 + d, oben - 0.006, z0 + d, oben - 0.006 - ri);
  f.lineTo(z0 + d, unten);
  const g = new ExtrudeGeometry(f, { depth: breite - 0.002, bevelThickness: 0.001, bevelSize: 0.0007, bevelOffset: -0.0007, bevelSegments: 1, curveSegments: 6 });
  return g.rotateY(-Math.PI / 2).translate(breite / 2 - 0.001, 0, 0);
}

/**
 * Lichtschranke als Gabel am Stativ, Ursprung auf dem Tisch unter dem Strahl (Strahl längs z bei `h`). Zwei flache Köpfe mit Linsentubus
 * an einer seitlichen U-Brücke, damit die Fahne am Armende hindurchläuft. Der kleine Klemmfuß steht außerhalb des Drehkreises.
 */
export function gabelSchranke(bs: Bausatz, h: number): { gruppe: Group; setUnterbrochen(b: boolean): void; ausgang: Vector3 } {
  const ms = materialSatz(bs), gruppe = new Group();
  const innen = -0.009, aussen = 0.037, oben = h + 0.04, kopf = 0.015, sx = -0.055, sz = 0.07;
  // Die Brücke sitzt seitlich an den Köpfen, damit man von vorn in die Gabel auf den Strahl sieht
  const bx = -0.0165;
  const stativ = stativstange(bs, { hoehe: oben + 0.008, radius: 0.0036, fuss: false });
  stativ.position.set(sx, 0, sz);
  const klemmschraube = kordelschraube(bs, 0.0048, 0.006);
  klemmschraube.rotation.y = -Math.PI / 2;
  klemmschraube.position.set(sx - 0.008, oben, sz);
  gruppe.add(
    stativ,
    klemmschraube,
    netz(bs, "ls-fuss", ms.guss, () => [rundQuader(0.04, 0.011, 0.058, 0.004, 2).translate(sx, 0.0055, sz), walze(0.008, 0.008, 18).translate(sx, 0.0145, sz)]),
    schrauben(bs, "kr-ls-fuss", [-1, 1].map((s) => [sx, 0.011, sz + s * 0.019] as const), 0.0035, "y"),
    netz(bs, "ls-koepfe", ms.kunststoffSchwarz, () => [
      rundQuader(0.024, kopf, 0.008, 0.0025, 2).translate(0, h, innen),
      rundQuader(0.024, kopf, 0.012, 0.003, 2).translate(0, h, aussen),
      // Linsentuben, zueinander gerichtet
      quer(walze(0.0046, 0.0028, 16)).translate(0, h, innen + 0.0054),
      quer(walze(0.0046, 0.0028, 16)).translate(0, h, aussen - 0.0074),
      laengs(walze(0.0038, 0.008, 12)).translate(0.014, h, aussen),
    ]),
    netz(bs, "ls-buegel", ms.kunststoffGrau, () => [uProfil(innen, aussen, h - kopf / 2 + 0.002, oben).translate(bx, 0, 0)]),
    netz(bs, "ls-querstab", ms.chrom, () => {
      const von = new Vector3(sx, oben, sz), nach = new Vector3(bx, oben, aussen), l = von.distanceTo(nach);
      const stab = laengs(walze(0.0028, l, 12));
      stab.rotateY(Math.atan2(von.z - nach.z, nach.x - von.x));
      return [stab.translate((von.x + nach.x) / 2, oben, (von.z + nach.z) / 2)];
    }),
    netz(bs, "ls-muffe", ms.guss, () => [rundQuader(0.015, 0.015, 0.015, 0.003, 2).translate(sx, oben, sz)]),
  );
  const strahl = new Mesh(
    bs.geometrie("kr:ls-strahl", () => quer(walze(0.0019, aussen - innen - 0.013, 8)).translate(0, 0, (innen + aussen) / 2 - 0.001)),
    bs.material("schranke:strahl", () => new MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.85 })),
  );
  strahl.position.y = h;
  const lampe = (farbe: number) => bs.material(`schranke:lampe:${farbe}`, () => new MeshBasicMaterial({ color: farbe }));
  const led = new Mesh(bs.geometrie("kr:ls-led", () => new SphereGeometry(0.0042, 12, 8)), lampe(0x223322));
  led.position.set(bx, oben + 0.0065, (innen + aussen) / 2);
  strahl.userData.lebt = led.userData.lebt = true;
  gruppe.add(strahl, led);
  return {
    gruppe,
    ausgang: new Vector3(0.009, h, aussen),
    setUnterbrochen(b) { strahl.visible = !b; led.material = lampe(b ? 0xff5040 : 0x223322); },
  };
}

/** Sensorstecker (graue Hülse mit Knickschutz), Ursprung am Geräteanschluss, Kabel kommt aus −z */
export function sensorStecker(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  g.add(
    netz(bs, "stecker-flansch", ms.chrom, () => [quer(walze(0.0102, 0.003, 24)).translate(0, 0, -0.0015)]),
    netz(bs, "stecker-huelse", ms.kunststoffGrau, () => [quer(walze(0.0075, 0.016, 20)).translate(0, 0, -0.008)]),
    netz(bs, "stecker-knick", ms.gummi, () => [quer(new CylinderGeometry(0.0056, 0.0032, 0.014, 16)).translate(0, 0, -0.023)]),
  );
  return g;
}

/** Luftkissentisch: gelochte Platte (Oberseite 5 cm) im Alurahmen auf Stellfüßen, Gebläse mit Schlauch, Haltezapfen für den Faden */
export function luftTisch(bs: Bausatz, luft: Group) {
  const ms = materialSatz(bs);
  luft.add(
    netz(bs, "luft", ms.blech(0x3b4a63), () => [rundQuader(0.98, 0.032, 0.98, 0.003, 2).translate(0, 0.034, 0)]),
    netz(bs, "luft-rahmen", profilAlu(bs), () => [
      ...[-1, 1].map((s) => rundQuader(1.012, 0.038, 0.018, 0.004, 2).translate(0, 0.037, s * 0.497)),
      ...[-1, 1].map((s) => rundQuader(0.018, 0.038, 0.978, 0.004, 2).translate(s * 0.497, 0.037, 0)),
    ]),
    netz(bs, "luft-stellfuss", ms.chrom, () => ecken(0.45, 0.45).map(([x, z]) => walze(0.007, 0.016, 12).translate(x, 0.012, z))),
    netz(bs, "luft-teller", ms.gummi, () => ecken(0.45, 0.45).map(([x, z]) => dreh([[0.026, 0], [0.028, 0.003], [0.024, 0.008], [0, 0.008]], 24).translate(x, 0, z))),
    netz(bs, "zapfen", ms.chrom, () => [dreh([[0.02, 0.05], [0.02, 0.0535], [0.012, 0.0555], [0.0085, 0.057], [0.0085, 0.063], [0.012, 0.064], [0.012, 0.0675], [0.009, 0.069], [0.009, 0.076], [0.007, 0.079], [0, 0.079]], 28)]),
    schrauben(bs, "kr-luft", ecken(0.497, 0.497).map(([x, z]) => [x, 0.056, z] as const), 0.0045, "y"),
  );
  const loecher = new InstancedMesh(bs.geometrie("kr:loch", () => walze(0.0028, 0.001, 8)), ms.kunststoffSchwarz, 13 * 13);
  const m = new Matrix4();
  for (let i = 0; i < 13 * 13; i++) loecher.setMatrixAt(i, m.makeTranslation((Math.floor(i / 13) - 6) * 0.072, 0.0501, ((i % 13) - 6) * 0.072));
  loecher.userData.ohneSchatten = true;
  luft.add(loecher);
  // Gebläse links hinten, Schlauch zum Stutzen an der Seite
  const { gruppe: blaeser, vorn } = gehaeuse(bs, { breite: 0.14, hoehe: 0.09, tiefe: 0.14, farbe: 0x4d5a6b });
  blaeser.position.set(-0.64, 0, -0.33);
  const schalter = kippschalter(bs, 0.024);
  schalter.gruppe.position.set(0.047, 0.045, vorn + 0.003);
  blaeser.add(schalter.gruppe, netz(bs, "schalterfeld", ms.kunststoffSchwarz, () => [rundQuader(0.028, 0.05, 0.003, 0.001, 1).translate(0.047, 0.045, vorn + 0.0015)]));
  // Stutzen an der Frontplatte und Netzkabel von der Rückseite über den Tisch nach hinten
  luft.add(
    netz(bs, "stutzen", ms.chrom, () => [quer(walze(0.027, 0.006, 28)).translate(-0.64, 0.045, -0.33 + vorn + 0.003)]),
    netz(bs, "tuelle", ms.gummi, () => [quer(new CylinderGeometry(0.0075, 0.005, 0.022, 14)).translate(-0.66, 0.025, -0.41)]),
    kabel(bs, new Vector3(-0.66, 0.025, -0.405), new Vector3(-0.69, -0.06, -0.635), "schwarz", {
      via: [[-0.662, 0.018, -0.445], [-0.668, 0.005, -0.5], [-0.69, 0.005, -0.57], [-0.69, 0.004, -0.625]].map(([x, y, z]) => new Vector3(x, y, z)),
      glatt: true, radius: 0.0038, stecker: false,
    }),
  );
  const weg = new CatmullRomCurve3([[-0.64, 0.045, -0.26], [-0.64, 0.03, -0.2], [-0.6, 0.022, -0.13], [-0.54, 0.035, -0.11], [-0.505, 0.035, -0.11]].map(([x, y, z]) => new Vector3(x, y, z)), false, "centripetal");
  luft.add(
    blaeser,
    new Mesh(bs.geometrie("kr:schlauch", () => new TubeGeometry(weg, 48, 0.017, 14)), ms.kunststoffGrau),
    netz(bs, "schellen", ms.gummi, () => [
      quer(walze(0.021, 0.016, 20)).translate(-0.64, 0.045, -0.255),
      laengs(walze(0.021, 0.016, 20)).translate(-0.512, 0.035, -0.11),
    ]),
  );
}

/** Gleitscheibe: gedrehter Körper mit Gummiring und Messingnabe, Mitte im Ursprung (22 mm hoch, Radius 35 mm) */
export function gleitScheibe(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  g.add(
    netz(bs, "puck", ms.blech(0x2f6db5), () => [dreh([[0, -0.011], [0.032, -0.011], [0.035, -0.008], [0.035, 0.008], [0.032, 0.011], [0.026, 0.011], [0.023, 0.008], [0, 0.008]], 40)]),
    netz(bs, "puck-ring", ms.gummi, () => [quer(new TorusGeometry(0.035, 0.0028, 8, 40)).translate(0, -0.003, 0)]),
    netz(bs, "puck-nabe", ms.messing, () => [raendel(0.009, 0.006, 16).translate(0, 0.008, 0), walze(0.004, 0.004, 12).translate(0, 0.016, 0)]),
  );
  return g;
}
