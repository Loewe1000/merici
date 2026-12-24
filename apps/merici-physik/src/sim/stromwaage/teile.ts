// Bauteile der Szene „Kraft auf Ströme“: Hufeisenmagnete als Bügel, Gestell der Leiterschaukel, Klemmen, Stecker, Drehteller, Kraftsensor.
// Maße in m, Szenenkoordinaten wie in szene.ts.
import { CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, Mesh, Path, Shape, TubeGeometry, Vector3, type BufferGeometry, type Material } from "three";
import { buchse, drehkoerper, muffe, rundQuader, stecker, verbinde, type Bausatz } from "../ui/bausatz";
import { anzeigeRahmen, raendel, schrauben } from "../ui/laborteile";
import { isolierfarbe, materialSatz, type IsolierFarbe } from "../ui/material";
import { ziffernfeld, type Ziffernfeld } from "../ui/messgeraete3d";

const netz = (bs: Bausatz, schluessel: string, teile: () => BufferGeometry[], material: Material): Mesh =>
  new Mesh(bs.geometrie(`sw:${schluessel}`, () => verbinde(teile())), material);
const walze = (r: number, l: number, seg = 16) => new CylinderGeometry(r, r, l, seg);
const entlangX = (g: BufferGeometry) => g.rotateZ(Math.PI / 2);
const entlangZ = (g: BufferGeometry) => g.rotateX(Math.PI / 2);

/** Experimentierkabel als glatter Schlauch durch die Punkte (ohne Stecker, die sitzen getrennt in den Buchsen) */
export function leitungsRohr(bs: Bausatz, punkte: Vector3[], farbe: IsolierFarbe, boden: number): Mesh {
  // die glatte Kurve schwingt an den Übergängen nach unten aus: auf Tischhöhe halten, sonst taucht das Kabel in die Platte
  const glatt = new CatmullRomCurve3(punkte, false, "centripetal").getSpacedPoints(64);
  for (const p of glatt) p.y = Math.max(p.y, boden);
  const kurve = new CatmullRomCurve3(glatt, false, "centripetal");
  const geo = bs.geometrie(`sw:leitung:${farbe}:${punkte.map((p) => p.toArray().map((w) => w.toFixed(4)).join(",")).join(";")}`, () => new TubeGeometry(kurve, bs.seg(72, 36), 0.0018, 8, false));
  return new Mesh(geo, materialSatz(bs).isolierung(isolierfarbe(farbe)));
}

/** Flachstahl mit gerundeten Kanten: Umriss in der x-y-Ebene, Tiefe entlang z (Mitte bei z = 0), Außenmaße bleiben die des Umrisses */
function buegel(bs: Bausatz, schluessel: string, tiefe: number, zeichne: (s: Path) => void): BufferGeometry {
  return bs.geometrie(`sw:buegel:${schluessel}`, () => {
    const s = new Shape(), k = 0.0028;
    zeichne(s);
    return new ExtrudeGeometry(s, { depth: tiefe - 2 * k, bevelThickness: k, bevelSize: k, bevelOffset: -k, bevelSegments: 3, curveSegments: bs.seg(10, 6) }).translate(0, 0, -tiefe / 2 + k);
  });
}

/** Liegendes Hufeisen: Rücken links, Öffnung nach rechts, Schenkel 24 mm dick bei y = mitte ± 50 mm */
export function hufeisenLiegend(bs: Bausatz, ziel: Group, mitte: number, farbeOben: Material, farbeUnten: Material): { oben: Mesh; unten: Mesh } {
  const ms = materialSatz(bs);
  const haelfte = (v: 1 | -1) => buegel(bs, `liegend:${v}`, 0.075, (s) => {
    s.moveTo(0.043, v * 0.038);
    s.lineTo(0.043, v * 0.062);
    s.lineTo(-0.044, v * 0.062);
    s.quadraticCurveTo(-0.078, v * 0.062, -0.078, v * 0.028);
    s.lineTo(-0.078, 0);
    s.lineTo(-0.05, 0);
    s.lineTo(-0.05, v * 0.024);
    s.quadraticCurveTo(-0.05, v * 0.038, -0.036, v * 0.038);
    s.lineTo(0.043, v * 0.038);
  });
  const oben = new Mesh(haelfte(1), farbeOben), unten = new Mesh(haelfte(-1), farbeUnten);
  oben.position.y = unten.position.y = mitte;
  const schuhe = netz(bs, "schuhe-liegend", () => [-1, 1].map((v) => rundQuader(0.0175, 0.0242, 0.0752, 0.0022, 2).translate(0.0515, mitte + v * 0.05, 0)), ms.alu);
  const kopf = schrauben(bs, "sw-schuh-liegend", [-0.022, 0.022].map((z) => [0.0515, mitte + 0.062, z] as const), 0.0032, "y");
  ziel.add(oben, unten, schuhe, kopf);
  return { oben, unten };
}

/** Stehendes Hufeisen der Stromwaage: nach oben offen, Schenkel 22 mm dick bei x = ±arm, 100 mm hoch */
export function hufeisenStehend(bs: Bausatz, ziel: Group, fuss: number, arm: number, farbeLinks: Material, farbeRechts: Material): { links: Mesh; rechts: Mesh } {
  const ms = materialSatz(bs), a = arm + 0.011, i = arm - 0.011;
  const haelfte = (v: 1 | -1) => buegel(bs, `stehend:${v}`, 0.1, (s) => {
    s.moveTo(0, 0);
    s.lineTo(v * (a - 0.024), 0);
    s.quadraticCurveTo(v * a, 0, v * a, 0.024);
    s.lineTo(v * a, 0.083);
    s.lineTo(v * i, 0.083);
    s.lineTo(v * i, 0.034);
    s.quadraticCurveTo(v * i, 0.022, v * (i - 0.012), 0.022);
    s.lineTo(0, 0.022);
    s.lineTo(0, 0);
  });
  const links = new Mesh(haelfte(-1), farbeLinks), rechts = new Mesh(haelfte(1), farbeRechts);
  links.position.y = rechts.position.y = fuss;
  const schuhe = netz(bs, "schuhe-stehend", () => [-1, 1].map((v) => rundQuader(0.0222, 0.0175, 0.1002, 0.0022, 2).translate(v * arm, fuss + 0.0915, 0)), ms.alu);
  const kopf = schrauben(bs, "sw-schuh-stehend", [-1, 1].flatMap((v) => [-0.03, 0.03].map((z) => [v * arm, fuss + 0.1, z] as const)), 0.0032, "y");
  ziel.add(links, rechts, schuhe, kopf);
  return { links, rechts };
}

/** Anschlussklemme am Ende eines Leiters: Isolierblock mit Rändelschraube oben und Buchse nach +x */
export const klemme = {
  block(bs: Bausatz): Group {
    const ms = materialSatz(bs), g = new Group();
    const b = buchse(bs, "schwarz");
    b.scale.setScalar(0.72);
    b.rotation.y = Math.PI / 2;
    b.position.x = 0.005;
    g.add(
      netz(bs, "klemme", () => [rundQuader(0.013, 0.012, 0.0105, 0.0022, 2)], ms.kunststoffSchwarz),
      netz(bs, "klemme-schraube", () => [walze(0.0017, 0.006, 10).translate(0, 0.008, 0), raendel(0.0046, 0.004, 14).translate(0, 0.0095, 0)], ms.messing),
      b,
    );
    return g;
  },
  /** Bananenstecker, der in der Buchse der Klemme bei (0, y, z) steckt */
  stecker(bs: Bausatz, farbe: IsolierFarbe, y: number, z: number): Group {
    const s = stecker(bs, farbe);
    s.scale.setScalar(0.72);
    s.rotation.y = -Math.PI / 2;
    s.position.set(0.0222, y, z);
    return s;
  },
};

/** Stecker in den Frontbuchsen des Netzgeräts (`digitalGeraet` mit dieser Breite; Plus links, Minus rechts) */
export function netzStecker(bs: Bausatz, geraet: Group, breite: number) {
  const hoehe = breite * 0.55, vorn = breite * 0.25 + Math.min(hoehe, breite * 0.5) * 0.008;
  const n = new Vector3(0, 0, 1).applyQuaternion(geraet.quaternion);
  const pol = (x: number) => {
    const mund = geraet.localToWorld(new Vector3(x * breite, hoehe * 0.22, vorn));
    const sitz = mund.clone().addScaledVector(n, 0.018);
    const start = sitz.clone().addScaledVector(n, 0.003);
    // nach vorn aus dem Stecker, in weichem Bogen auf den Tisch und zur Seite
    const vor = sitz.clone().addScaledVector(n, 0.006);
    // Minus rechts: schneller zur Seite, damit die Schlaufe nicht unten aus dem Bild reicht
    vor.x += x < 0 ? -0.012 : 0.022;
    if (x > 0) vor.z -= 0.003;
    vor.y = geraet.position.y + 0.005;
    return { sitz, start, vor };
  };
  const plus = pol(-0.2), minus = pol(0.2);
  // die Minusbuchse des Geräts ist schwarz, hier steckt das blaue Kabel: blaue Buchse knapp davor
  const blau = buchse(bs, "blau");
  blau.scale.setScalar((breite / 0.14) * 0.97);
  blau.position.set(0.2 * breite, hoehe * 0.22, vorn + 0.0003);
  geraet.add(blau);
  return {
    plus,
    minus,
    stecker(welcher: "plus" | "minus", farbe: IsolierFarbe): Group {
      const s = stecker(bs, farbe);
      s.scale.setScalar(0.75);
      s.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), n.clone().negate());
      s.position.copy(welcher === "plus" ? plus.sitz : minus.sitz);
      return s;
    },
  };
}

/** Gestell der Leiterschaukel: zwei Metallstäbe, zwei Isolierstäbe (sonst wären die Zuleitungen kurzgeschlossen), Verbinder, Muffe am Stativ, Klemmen */
export function schaukelGestell(bs: Bausatz, ziel: Group, y: number, laenge: number) {
  const ms = materialSatz(bs), h = laenge / 2;
  ziel.add(
    netz(bs, "gestell-metall", () => [-h, h].map((z) => entlangX(walze(0.004, 0.156)).translate(-0.075, y, z)), ms.chrom),
    netz(bs, "gestell-isoliert", () => [-0.15, -0.014].map((x) => entlangZ(walze(0.004, laenge + 0.008)).translate(x, y, 0)), ms.kunststoffSchwarz),
    netz(bs, "gestell-verbinder", () => [-0.15, -0.014].flatMap((x) => [-h, h].map((z) => rundQuader(0.014, 0.012, 0.012, 0.0025, 2).translate(x, y, z))), ms.guss),
    schrauben(bs, "sw-gestell", [-0.15, -0.014].flatMap((x) => [-h, h].map((z) => [x, y + 0.006, z] as const)), 0.0032, "y"),
  );
  const m = muffe(bs);
  m.position.set(-0.15, y, 0);
  m.rotation.y = -Math.PI / 2;
  ziel.add(m);
  for (const z of [-h, h]) {
    const k = klemme.block(bs);
    k.position.set(0, y, z);
    ziel.add(k);
  }
}

/** Messingklemmen, die den Leiterstab an den dünnen Zuleitungen halten */
export function stabKlemmen(bs: Bausatz, ziel: Group, y: number, halb: number) {
  const ms = materialSatz(bs);
  ziel.add(netz(bs, "stabklemmen", () => [-halb, halb].flatMap((z) => [
    entlangZ(walze(0.0064, 0.009, 20)).translate(0, y, z),
    walze(0.0028, 0.007, 12).translate(0, y + 0.008, z),
    raendel(0.0042, 0.0032, 14).translate(0, y + 0.0105, z),
  ]), ms.messing));
}

/** Feststehender Fuß des Drehtellers mit Zeigermarke vorn */
export function drehtellerFuss(bs: Bausatz, ziel: Group, unten: number, oben: number) {
  const ms = materialSatz(bs), h = oben - unten;
  const fuss = new Mesh(bs.geometrie("sw:tellerfuss", () => drehkoerper([[0.094, 0], [0.096, 0.002], [0.096, h - 0.002], [0.093, h], [0, h]], bs.seg(48, 28))), ms.guss);
  fuss.position.y = unten;
  ziel.add(fuss, netz(bs, "tellermarke", () => [rundQuader(0.004, 0.009, 0.009, 0.001, 1).translate(0, oben + 0.001, 0.0915)], ms.messing));
}

/** Drehbare Scheibe, Oberseite 12 mm über `unten`, mit Teilstrichen am Rand (alle 10 Grad) */
export function drehtellerScheibe(bs: Bausatz, ziel: Group, unten: number) {
  const ms = materialSatz(bs);
  const scheibe = new Mesh(bs.geometrie("sw:teller", () => drehkoerper([[0.086, 0.0004], [0.087, 0.0015], [0.087, 0.0105], [0.085, 0.012], [0, 0.012]], bs.seg(56, 32))), ms.kunststoffSchwarz);
  scheibe.position.y = unten;
  ziel.add(scheibe, netz(bs, "teilstriche", () => Array.from({ length: 36 }, (_, i) =>
    rundQuader(0.0009, i % 3 === 0 ? 0.008 : 0.0045, 0.0008, 0.0003, 1).translate(0, unten + 0.006, 0.0872).rotateY((i * Math.PI) / 18)), ms.alu));
}

/** Kraftsensor: flaches Messgehäuse mit Digitalanzeige, Messbolzen unten und Nulltaste. Unterseite im Ursprung, Anzeige nach +z */
export function kraftsensor(bs: Bausatz, breite: number): { gruppe: Group; anzeige: Ziffernfeld } {
  const ms = materialSatz(bs), gruppe = new Group();
  const h = breite * 0.55, t = breite * 0.5, vorn = t / 2 + 0.0006;
  const anzeige = ziffernfeld(bs, "sensor", breite * 0.8, h * 0.4);
  anzeige.mesh.position.set(0, h * 0.67, vorn + 0.0008);
  const rahmen = anzeigeRahmen(bs, breite * 0.8, h * 0.4, breite * 0.018);
  rahmen.position.set(0, h * 0.67, vorn - 0.0002);
  gruppe.add(
    netz(bs, "sensor-kasten", () => [rundQuader(breite, h - 0.002, t, 0.004, 3).translate(0, h / 2 + 0.001, 0)], ms.blech(0xd6d0bf)),
    netz(bs, "sensor-front", () => [rundQuader(breite - 0.007, h - 0.009, 0.002, 0.0008, 2).translate(0, h / 2, t / 2 - 0.0004)], ms.blech(0xe9e6dc)),
    netz(bs, "sensor-taste", () => [rundQuader(breite * 0.17, h * 0.15, 0.0022, 0.001, 2).translate(0.32 * breite, h * 0.22, vorn)], ms.blech(0xd97706)),
    netz(bs, "sensor-bolzen", () => [walze(0.008, 0.003, 20).translate(0, 0.0005, 0), walze(0.0045, 0.009, 16).translate(0, -0.0035, 0)], ms.chrom),
    schrauben(bs, "sw-sensor", [-1, 1].flatMap((x) => [0.009, h - 0.009].map((y) => [x * (breite / 2 - 0.007), y, vorn] as const)), 0.0018),
    rahmen, anzeige.mesh,
  );
  return { gruppe, anzeige };
}

/** Klemmhülse mit Rändelschraube: hält den oberen Steg des Rahmens am Messbolzen. Ursprung in der Stegmitte */
export function rahmenKlemme(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  g.add(netz(bs, "rahmenklemme", () => [
    entlangZ(walze(0.0062, 0.009, 20)),
    walze(0.0035, 0.007, 14).translate(0, 0.0085, 0),
    entlangX(walze(0.0016, 0.007, 10)).translate(-0.008, 0, 0),
    entlangX(raendel(0.0042, 0.0032, 14)).translate(-0.0125, 0, 0),
  ], ms.messing));
  return g;
}

/** Haltestange des Sensors am Stativ: Muffe, Querstange, Winkelstück und kurzer Stab in die Rückseite */
export function waageHalter(bs: Bausatz, ziel: Group, y: number) {
  const ms = materialSatz(bs);
  ziel.add(
    netz(bs, "halter-stange", () => [entlangX(walze(0.004, 0.17)).translate(-0.085, y, -0.06), entlangZ(walze(0.004, 0.038)).translate(-0.004, y, -0.043)], ms.chrom),
    netz(bs, "halter-winkel", () => [rundQuader(0.015, 0.013, 0.013, 0.0028, 2).translate(-0.004, y, -0.06), entlangZ(walze(0.007, 0.004)).translate(-0.004, y, -0.026)], ms.guss),
  );
  const m = muffe(bs);
  m.position.set(-0.17, y, -0.06);
  ziel.add(m);
}
