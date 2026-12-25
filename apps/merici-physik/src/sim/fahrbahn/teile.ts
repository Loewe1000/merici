// Geräteteile der Fahrbahn: Luftkissenschiene, Stellfüße, Gebläse, Gleiter, Haltemagnet, Umlenkrolle, Gabel-Lichtschranke mit Kabel, Laborboy.
// Nur Aussehen: Maße mit Bedeutung (Fahne, Strahlhöhe, Fadenpunkte) setzt die Szene. Gleiches Material ist je Baugruppe zusammengefasst.
import {
  BufferGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, SphereGeometry,
  TorusGeometry, TubeGeometry, Vector3, type Material,
} from "three";
import { drehkoerper, rundQuader, verbinde, type Bausatz } from "../ui/bausatz";
import { drehknopf, gehaeuse, raendel } from "../ui/laborteile";
import { koernung, materialSatz } from "../ui/material";

const quader = (b: number, h: number, t: number, x = 0, y = 0, z = 0, r = 0.0015) => rundQuader(b, h, t, r, 1).translate(x, y, z) as BufferGeometry;
const walzeX = (r: number, l: number, x = 0, y = 0, z = 0, seg = 14) => new CylinderGeometry(r, r, l, seg).rotateZ(Math.PI / 2).translate(x, y, z);
const walzeY = (r: number, l: number, x = 0, y = 0, z = 0, seg = 14) => new CylinderGeometry(r, r, l, seg).translate(x, y, z);
const walzeZ = (r: number, l: number, x = 0, y = 0, z = 0, seg = 14) => new CylinderGeometry(r, r, l, seg).rotateX(Math.PI / 2).translate(x, y, z);

/** Ein Mesh aus mehreren Teilen eines Materials, Geometrie je Schlüssel nur einmal */
const block = (bs: Bausatz, key: string, mat: Material, teile: () => BufferGeometry[]) => new Mesh(bs.geometrie(`fb:${key}`, () => verbinde(teile())), mat);

/** Strangprofil entlang x von x0 bis x0 + laenge. Querschnitt als Punkte [z, y] */
function profil(punkte: readonly (readonly [number, number])[], x0: number, laenge: number): BufferGeometry {
  const s = new Shape();
  punkte.forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y)));
  return new ExtrudeGeometry(s, { depth: laenge, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x0, 0, 0);
}

// ----------------------------------------------------------------------------------------------------------------- Luftkissenschiene

/** Schiene mit Fahrfläche bei y = 0, von x0 bis x0 + 1,53: Alu-Hohlprofil mit Nut, Luftlöchern, Endkappen und Prallgummis */
export function schiene(bs: Bausatz, x0: number): Group {
  const ms = materialSatz(bs), g = new Group(), L = 1.53, x1 = x0 + L;
  // eloxiertes Profil: etwas matter als blankes Alu, damit die Stirnseite nicht den dunklen Boden spiegelt
  const eloxal = bs.material("fb:eloxal", () => koernung(new MeshStandardMaterial({ color: 0xb4bcc6, metalness: 0.55, roughness: 0.4 }), { rau: 0.08, ton: 0.03 }));
  g.add(block(bs, "schiene", eloxal, () => [profil([
    [-0.025, -0.035], [0.025, -0.035], [0.025, -0.004], [0.021, 0], [-0.021, 0], [-0.025, -0.004],
  ], x0, L)]));
  // Nut über dem Maßband und Endkappen
  g.add(block(bs, "schiene-schwarz", ms.kunststoffSchwarz, () => [
    quader(L - 0.02, 0.0016, 0.0006, x0 + L / 2, -0.0046, 0.0251, 0.0002),
    quader(0.012, 0.04, 0.056, x0 - 0.004, -0.0185, 0, 0.003),
    quader(0.012, 0.04, 0.056, x1 + 0.006, -0.0185, 0, 0.003),
    // Prallgummis am Ende, unter dem Faden
    ...[-0.014, 0.014].map((z) => walzeX(0.0045, 0.009, x1 - 0.006, 0.008, z)),
  ]));
  g.add(block(bs, "schiene-chrom", ms.chrom, () => [
    ...[-0.014, 0.014].map((z) => quader(0.004, 0.012, 0.006, x1 + 0.0005, 0.006, z, 0.001)),
    ...[-0.016, 0.016].map((z) => walzeX(0.003, 0.0016, x0 - 0.0105, -0.026, z, 10)),
  ]));
  // Luftlöcher
  const loch = new InstancedMesh(bs.geometrie("fb:loch", () => new CylinderGeometry(0.0016, 0.0016, 0.0006, 8)), ms.kunststoffSchwarz, 126);
  const m = new Matrix4();
  for (let i = 0; i < 63; i++) [-0.012, 0.012].forEach((z, k) => loch.setMatrixAt(2 * i + k, m.makeTranslation(x0 + 0.02 + i * 0.024, 0.0003, z)));
  loch.userData.ohneSchatten = true;
  g.add(loch);
  return g;
}

/**
 * Zwei gegossene Stellfüße mit Rändelschrauben. `hoehe`: Unterseite der Schiene über dem Tisch.
 * `setEnde(y)`: Die Säule am Ende folgt der Neigung der Schiene.
 */
export function stellfuesse(bs: Bausatz, xStart: number, xEnde: number, hoehe: number): { gruppe: Group; setEnde(y: number): void } {
  const ms = materialSatz(bs), gruppe = new Group(), unten = 0.03;
  const schraubOrte: [number, number][] = [[xStart, -0.072], [xStart, 0.072], [xEnde, 0]];
  gruppe.add(block(bs, "fuss-guss", ms.guss, () => [
    quader(0.036, 0.013, 0.172, xStart, 0.0235, 0, 0.005),
    quader(0.044, hoehe - unten, 0.04, xStart, (hoehe + unten) / 2, 0, 0.004),
    quader(0.05, 0.013, 0.09, xEnde, 0.0235, 0, 0.005),
  ]));
  gruppe.add(block(bs, "fuss-chrom", ms.chrom, () => schraubOrte.map(([x, z]) => walzeY(0.0035, 0.034, x, 0.021, z, 10))));
  gruppe.add(block(bs, "fuss-schraube", ms.kunststoffSchwarz, () => [
    ...schraubOrte.flatMap(([x, z]) => [
      raendel(0.013, 0.008, 18).translate(x, 0.006, z),
      walzeY(0.009, 0.006, x, 0.003, z, 16),
    ]),
    // Klemmschraube der Säule
    raendel(0.008, 0.006, 16).rotateX(Math.PI / 2).translate(xStart, 0.048, 0.021),
  ]));
  const saeule = new Mesh(bs.geometrie("fb:fuss-saeule", () => rundQuader(0.036, 1, 0.038, 0.004, 1).translate(0, 0.5, 0)), ms.guss);
  saeule.position.set(xEnde, unten, 0);
  gruppe.add(saeule);
  return { gruppe, setEnde(y) { saeule.scale.y = Math.max(0.004, y - unten); } };
}

/** Gebläse mit Drehknopf und Wellschlauch zur Rückseite der Schiene. Ursprung: Tisch unter der Mitte des Gehäuses (z = −0,17) */
export function geblaese(bs: Bausatz, schlauchHoehe: number): Group {
  const ms = materialSatz(bs), g = new Group(), stutzen = 0.044;
  const { gruppe: kasten } = gehaeuse(bs, { breite: 0.12, hoehe: 0.08, tiefe: 0.1, farbe: 0x55688a, front: null });
  const knopf = drehknopf(bs, 0.011);
  knopf.position.set(0.03, 0.042, 0.05);
  knopf.rotation.z = -0.8;
  kasten.add(knopf);
  g.add(kasten);
  g.add(block(bs, "stutzen", ms.kunststoffGrau, () => [
    walzeZ(0.022, 0.012, -0.012, stutzen, 0.055, 24),
    walzeZ(0.018, 0.012, 0, schlauchHoehe, 0.141, 20),
  ]));
  const schlauch = new Mesh(bs.geometrie("fb:schlauch", () => {
    const kurve = new CatmullRomCurve3([
      new Vector3(-0.012, stutzen, 0.058), new Vector3(-0.012, stutzen + 0.002, 0.078),
      new Vector3(-0.005, (stutzen + schlauchHoehe) / 2, 0.101), new Vector3(0, schlauchHoehe - 0.001, 0.124), new Vector3(0, schlauchHoehe, 0.146),
    ]);
    const n = 72, seg = 12, rohr = new TubeGeometry(kurve, n, 0.014, seg, false), p = rohr.getAttribute("position")!, v = new Vector3(), c = new Vector3();
    // Wellen des Schlauchs
    for (let i = 0; i <= n; i++) {
      kurve.getPointAt(i / n, c);
      const k = 1 + 0.11 * Math.cos((i * Math.PI) / 2);
      for (let j = 0; j <= seg; j++) {
        const q = i * (seg + 1) + j;
        v.fromBufferAttribute(p, q).sub(c).multiplyScalar(k).add(c);
        p.setXYZ(q, v.x, v.y, v.z);
      }
    }
    rohr.computeVertexNormals();
    return rohr;
  }), ms.gummi);
  g.add(schlauch);
  return g;
}

// ----------------------------------------------------------------------------------------------------------------- Gleiter und Aufsätze

/** Reiter des Gleiters: Vorderkante bei x = 0, Rücken bei x = −laenge, Oberseite bei y = 0,036. Die Schürzen enden über dem Maßband */
export function gleiterKoerper(bs: Bausatz, laenge: number, fahne: number): Group {
  const ms = materialSatz(bs), g = new Group();
  g.add(block(bs, "gleiter", ms.blech(0x2f6db5), () => [profil([
    [-0.033, -0.003], [-0.029, -0.003], [-0.02, 0.009], [0.02, 0.009], [0.029, -0.003], [0.033, -0.003],
    [0.033, 0.008], [0.019, 0.036], [-0.019, 0.036], [-0.033, 0.008],
  ], -laenge + 0.004, laenge - 0.008)]));
  g.add(block(bs, "gleiter-chrom", ms.chrom, () => [
    // Stirnplatten mit Haltern für das Prallband und Öse für den Faden
    ...[-laenge + 0.0025, -0.0025].map((x) => quader(0.005, 0.022, 0.03, x, 0.022, 0, 0.0015)),
    new TorusGeometry(0.003, 0.0009, 6, 14).rotateX(Math.PI / 2).translate(-0.0035, 0.0345, 0),
    ...[-0.012, 0.012].map((z) => walzeX(0.0022, 0.004, -0.002, 0.024, z, 8)),
    // Schrauben auf dem Rücken
    ...[-laenge + 0.014, -0.046].flatMap((x) => [-0.012, 0.012].map((z) => walzeY(0.0028, 0.0016, x, 0.0366, z, 10))),
  ]));
  g.add(block(bs, "gleiter-schwarz", ms.kunststoffSchwarz, () => [
    // Fuß der Fahne mit Klemmschraube
    quader(fahne + 0.004, 0.006, 0.012, -fahne / 2, 0.038, 0, 0.0015),
    raendel(0.0045, 0.004, 14).rotateX(Math.PI / 2).translate(-fahne / 2, 0.038, 0.006),
    // Rillen in den Schürzen
    ...[-0.0332, 0.0332].map((z) => quader(laenge - 0.03, 0.0016, 0.0006, -laenge / 2, 0.004, z, 0.0002)),
  ]));
  return g;
}

/** Stapel aus Schlitzgewichten auf einem Stift: `setze(n)` zeigt n Scheiben. Scheibe i liegt mit ihrer Mitte bei y0 + i·teilung */
export function scheibenStapel(bs: Bausatz, key: string, r: number, dicke: number, teilung: number, y0: number, max: number): { gruppe: Group; setze(n: number): void } {
  const ms = materialSatz(bs), gruppe = new Group(), h = dicke / 2;
  const scheiben = new InstancedMesh(bs.geometrie(`fb:scheibe:${key}`, () => drehkoerper(
    [[0.003, -h], [r - 0.0009, -h], [r, -h + 0.0009], [r, h - 0.0009], [r - 0.0009, h], [r * 0.55, h], [r * 0.5, h - 0.0004], [0.003, h - 0.0004]], 28,
  )), ms.messing, max);
  // die Zahl wächst zur Laufzeit, die Hüllkugel wird aber nur einmal berechnet
  scheiben.frustumCulled = false;
  const m = new Matrix4();
  for (let i = 0; i < max; i++) scheiben.setMatrixAt(i, m.makeTranslation(0, y0 + i * teilung, 0));
  const stift = new Mesh(bs.geometrie("fb:stift", () => walzeY(0.0024, 1, 0, 0.5, 0, 10)), ms.chrom);
  stift.position.y = y0 - h - 0.001;
  gruppe.add(scheiben, stift);
  return {
    gruppe,
    setze(n) {
      const k = Math.min(max, Math.max(0, n));
      gruppe.visible = k > 0;
      scheiben.count = k;
      stift.scale.y = k * teilung + 0.004;
    },
  };
}

/** Holzklotz mit Ringschraube, Mitte im Ursprung (50 × 35 × 45 mm) */
export function holzklotz(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  g.add(new Mesh(bs.geometrie("fb:klotz", () => rundQuader(0.05, 0.035, 0.045, 0.003, 2)), ms.holz));
  g.add(block(bs, "klotz-oese", ms.chrom, () => [walzeX(0.0012, 0.006, 0.027, 0, 0, 8), new TorusGeometry(0.0045, 0.0011, 6, 16).translate(0.033, 0, 0)]));
  return g;
}

/** Kraftsensor: Gehäuse mit Haken, Buchse und Leuchtpunkt, Mitte im Ursprung (30 × 22 × 34 mm) */
export function kraftsensor(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  g.add(block(bs, "sensor", ms.blech(0x59636f), () => [quader(0.03, 0.022, 0.034, 0, 0, 0, 0.004)]));
  g.add(block(bs, "sensor-chrom", ms.chrom, () => [
    // Haken vorn am Gehäuse, seitlich stünde er in der Fahne
    walzeZ(0.0017, 0.005, 0, 0.0005, 0.0185, 10),
    new TorusGeometry(0.0042, 0.001, 6, 16, Math.PI * 1.55).rotateZ(-Math.PI * 1.05).translate(0, -0.0037, 0.0208),
    ...[-0.01, 0.01].map((x) => walzeZ(0.0018, 0.0012, x, -0.006, 0.0174, 10)),
  ]));
  g.add(block(bs, "sensor-schwarz", ms.kunststoffSchwarz, () => [quader(0.022, 0.009, 0.001, 0, 0.003, 0.0171, 0.0002), walzeY(0.0042, 0.005, -0.006, 0.013, 0, 12)]));
  return g;
}

// ----------------------------------------------------------------------------------------------------------------- Start und Ende der Bahn

/** Haltemagnet im Winkelhalter, Polschuh bei x = +0,015, Mitte der Spule bei y = 0 */
export function haltemagnet(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  g.add(block(bs, "magnet-halter", ms.blech(0x2f5d8a), () => [
    quader(0.007, 0.046, 0.04, -0.0115, -0.001, 0, 0.0015),
    quader(0.03, 0.007, 0.04, 0, -0.0215, 0, 0.0015),
  ]));
  g.add(block(bs, "magnet-spule", ms.kupfer, () => [walzeX(0.0135, 0.015, 0.001, 0, 0, 24)]));
  g.add(block(bs, "magnet-kern", ms.chrom, () => [walzeX(0.0065, 0.008, 0.011, 0, 0, 18), walzeX(0.003, 0.002, -0.0155, 0, 0, 10)]));
  g.add(block(bs, "magnet-flansch", ms.kunststoffSchwarz, () => [
    walzeX(0.0165, 0.003, -0.0065, 0, 0, 24), walzeX(0.0165, 0.003, 0.0085, 0, 0, 24),
    raendel(0.006, 0.006, 14).translate(-0.0115, 0.025, 0),
  ]));
  return g;
}

/** Speichenrad mit Rille (Fadenlauf im Radius 20,5 mm) im Gabelhalter. Ursprung: Achse der Rolle; der Winkelarm sitzt mit zwei Schrauben an der Stirnplatte (x = −0,028) */
export function umlenkrolle(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  g.add(block(bs, "rolle", ms.alu, () => [
    drehkoerper([
      [0.0158, -0.0032], [0.0245, -0.0032], [0.0245, -0.0018], [0.0196, -0.0006], [0.0196, 0.0006], [0.0245, 0.0018], [0.0245, 0.0032], [0.0158, 0.0032], [0.0158, -0.0032],
    ], 36).rotateX(Math.PI / 2),
    ...Array.from({ length: 5 }, (_, i) => quader(0.0032, 0.0125, 0.0024, 0, 0.0104, 0, 0.0008).rotateZ((i * 2 * Math.PI) / 5)),
    walzeZ(0.0052, 0.0075, 0, 0, 0, 18),
  ]));
  g.add(block(bs, "rolle-achse", ms.chrom, () => [walzeZ(0.0018, 0.019, 0, 0, 0, 10), ...[-0.01, 0.01].map((z) => walzeZ(0.0033, 0.002, 0, 0, z, 6)),
    // Schrauben der Halteplatte
    ...[-0.012, 0.012].map((z) => walzeX(0.0034, 0.0022, -0.0245, -0.028, z, 8)),
  ]));
  g.add(block(bs, "rolle-gabel", ms.kunststoffSchwarz, () => [
    ...[-0.0075, 0.0075].map((z) => rundQuader(0.031, 0.008, 0.0026, 0.001, 1).rotateZ(Math.atan2(0.01, 0.027)).translate(-0.0125, -0.0046, z) as BufferGeometry),
    quader(0.0028, 0.033, 0.034, -0.0267, -0.0215, 0, 0.001),
  ]));
  return g;
}

// ----------------------------------------------------------------------------------------------------------------- Lichtschranke

/** Gabel-Lichtschranke auf zwei dünnen Stativstäben, Strahl quer zur Bahn bei `strahl`; die Lampe auf dem vorderen Kopf zeigt die Unterbrechung */
export function gabelschranke(bs: Bausatz, strahl: number): { gruppe: Group; setUnterbrochen(b: boolean): void } {
  const ms = materialSatz(bs), gruppe = new Group(), z0 = 0.035, arm = 0.028, id = strahl.toFixed(4);
  gruppe.add(block(bs, `schranke-guss:${id}`, ms.guss, () => [quader(0.036, 0.01, 0.1, 0, 0.005, 0, 0.004)]));
  gruppe.add(block(bs, `schranke-chrom:${id}`, ms.chrom, () => [-z0, z0].flatMap((z) => [
    walzeY(0.0042, strahl - arm / 2, 0, (strahl - arm / 2) / 2, z),
    walzeY(0.0068, 0.008, 0, 0.013, z),
    walzeY(0.0062, 0.007, 0, strahl - arm / 2 - 0.0035, z),
  ])));
  gruppe.add(block(bs, `schranke-kopf:${id}`, ms.kunststoffSchwarz, () => [
    ...[-z0, z0].map((z) => quader(0.019, arm, 0.016, 0, strahl, z, 0.0035)),
    // Blenden an den Innenseiten und Klemmschraube hinten
    ...[-1, 1].map((s) => walzeZ(0.0045, 0.003, 0, strahl, s * (z0 - 0.009), 14)),
    raendel(0.0065, 0.005, 14).rotateX(-Math.PI / 2).translate(0, strahl, -z0 - 0.008),
    walzeZ(0.0046, 0.008, 0, 0.0055, -0.053, 12),
  ]));
  const strahlMat = bs.material("fb:strahl", () => new MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.6 }));
  const lichtstrahl = new Mesh(bs.geometrie("fb:strahl", () => walzeZ(0.0009, 0.054, 0, 0, 0, 6)), strahlMat);
  lichtstrahl.position.y = strahl;
  const lampe = (farbe: number) => bs.material(`fb:lampe:${farbe}`, () => new MeshBasicMaterial({ color: farbe }));
  const aus = lampe(0x223322), an = lampe(0xff5040);
  const led = new Mesh(bs.geometrie("fb:led", () => new SphereGeometry(0.0038, 10, 8)), aus);
  led.position.set(0, strahl + arm / 2 + 0.001, z0);
  gruppe.add(lichtstrahl, led);
  return { gruppe, setUnterbrochen(b) { lichtstrahl.visible = !b; led.material = b ? an : aus; } };
}

/**
 * Kabel von der Rückseite des Schrankenfußes (bei x) über den Tisch in eine Buchse auf der Rückseite des Zeitmessgeräts (`ziel`).
 * Je Ort einmal gebaut; um den Laborboy unter dem Gerät (Mitte `boyX`, 20 cm breit) läuft es seitlich herum.
 */
export function schrankenKabel(bs: Bausatz, x: number, ziel: Vector3, boyX: number): BufferGeometry {
  return bs.geometrie(`fb:kabel:${x.toFixed(3)}:${ziel.x.toFixed(3)}`, () => {
    const herum = Math.abs(x - boyX) < 0.2, links = x < boyX, seite = boyX + (links ? -0.135 : 0.135);
    // die beiden Kabel laufen hinten hintereinander
    const hinten = ziel.x < boyX ? -0.305 : -0.285;
    const boden = (bx: number, bz: number) => new Vector3(bx, 0.0035, bz);
    const weg = herum
      ? [boden((x + seite) / 2, -0.09), boden(seite, -0.125), boden(seite, -0.2), boden(seite, -0.262), boden((seite + ziel.x) / 2, hinten)]
      : [boden(x, -0.082), boden(x, -0.115), boden((x + ziel.x) / 2, -0.27)];
    const kurve = new CatmullRomCurve3([
      new Vector3(x, 0.0055, -0.057), ...weg, new Vector3(ziel.x, 0.006, hinten),
      new Vector3(ziel.x, ziel.y * 0.55, -0.284), new Vector3(ziel.x, ziel.y, ziel.z - 0.028), new Vector3(ziel.x, ziel.y, ziel.z - 0.012),
    ], false, "centripetal");
    const rohr = new TubeGeometry(kurve, 96, 0.0026, 6, false), p = rohr.getAttribute("position")!;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.0006) p.setY(i, 0.0006);
    return verbinde([rohr, walzeZ(0.0048, 0.014, ziel.x, ziel.y, ziel.z - 0.007, 12)]);
  });
}

/** Einbaubuchsen (Chromring mit Kragen) auf der Geräterückwand, `orte` auf der Wand, Mündung nach −z */
export function rueckBuchsen(bs: Bausatz, orte: readonly Vector3[]): Mesh {
  return block(bs, "rueckbuchsen", materialSatz(bs).chrom, () => orte.flatMap((o) => [
    walzeZ(0.0085, 0.002, o.x, o.y, o.z - 0.001, 20),
    new TorusGeometry(0.0062, 0.0016, 8, 20).translate(o.x, o.y, o.z - 0.0028),
  ]));
}

// ----------------------------------------------------------------------------------------------------------------- Zugstück und Untersatz

/** Drahthaken des Gewichtshalters, Ursprung am oberen Fadenende */
export function haken(bs: Bausatz): Mesh {
  return block(bs, "haken", materialSatz(bs).chrom, () => [
    new TorusGeometry(0.0034, 0.001, 6, 16, Math.PI * 1.6).rotateZ(-0.3).translate(0, -0.0034, 0),
    walzeY(0.0013, 0.006, 0, -0.0095, 0, 8),
  ]);
}

/** Laborboy (Scherenhubtisch), Unterseite im Ursprung */
export function laborboy(bs: Bausatz, breite: number, hoehe: number, tiefe: number): Group {
  const ms = materialSatz(bs), g = new Group(), d = 0.008;
  const innen = hoehe - 2 * d, weit = breite * 0.66, lang = Math.hypot(weit, innen), w = Math.atan2(innen, weit);
  g.add(block(bs, "boy-platten", ms.alu, () => [quader(breite, d, tiefe, 0, d / 2, 0, 0.002), quader(breite, d, tiefe, 0, hoehe - d / 2, 0, 0.002)]));
  g.add(block(bs, "boy-schere", ms.guss, () => [-1, 1].flatMap((s) => [-1, 1].map((r) =>
    rundQuader(lang, 0.009, 0.004, 0.001, 1).rotateZ(r * w).translate(0, hoehe / 2, s * (tiefe / 2 - 0.012) + r * 0.0022) as BufferGeometry))));
  g.add(block(bs, "boy-chrom", ms.chrom, () => [
    walzeZ(0.004, tiefe - 0.012, 0, hoehe / 2, 0, 10),
    ...[-1, 1].map((s) => walzeZ(0.0032, tiefe - 0.012, s * weit / 2, hoehe / 2, 0, 10)),
    walzeX(0.0028, 0.03, weit / 2 + 0.015, hoehe / 2, tiefe / 2 - 0.012, 8),
  ]));
  g.add(block(bs, "boy-knopf", ms.kunststoffSchwarz, () => [raendel(0.012, 0.01, 18).rotateZ(-Math.PI / 2).translate(weit / 2 + 0.03, hoehe / 2, tiefe / 2 - 0.012)]));
  return g;
}
