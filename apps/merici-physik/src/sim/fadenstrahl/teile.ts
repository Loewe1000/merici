// Geräteteile des Fadenstrahlrohrs für die Realansicht: Pultsockel mit Buchsenfeld, Spulenhalter, Abstandsstangen, Klemmring am Röhrensockel,
// zwei Netzgeräte und die Leitungen. Reine Darstellung: Lage von Kolben, Strahl, Skala und Spulen bleibt in szene.ts.
import {
  CatmullRomCurve3, CircleGeometry, Curve, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, PlaneGeometry, Quaternion, Shape, SRGBColorSpace, CanvasTexture, TubeGeometry, Vector3,
  type BufferGeometry,
} from "three";
import { buchse, drehkoerper, rundQuader, stecker, verbinde, verschmelzeFarbig, type Bausatz } from "../ui/bausatz";
import { standschatten } from "../ui/labor";
import { drehknopf, kordelschraube, raendel, schrauben } from "../ui/laborteile";
import { isolierfarbe, materialSatz } from "../ui/material";
import { digitalGeraet } from "../ui/messgeraete3d";

/** Oberkante des Pultsockels (dort stehen Spulenhalter und Röhrensockel) und Tischhöhe in m */
export const Y_PULT = -0.194;
export const Y_TISCH = -0.232;

/** Halbe Außenmaße der Spule (Radius außen am Flansch) */
const R_AUSSEN = 0.1628;
const PULT = { links: -0.255, rechts: 0.205, hinten: -0.115, vorn: 0.118, kante: 0.1 };

/** Bedruckte Platte: heller Aufdruck auf dunklem Grund. `felder`: Texte mit Mitte als Anteil der Breite */
function aufdruck(bs: Bausatz, schluessel: string, breite: number, hoehe: number, felder: readonly (readonly [string, number])[]): Mesh {
  const mat = bs.material(`fs-aufdruck:${schluessel}`, () => {
    const tex = bs.textur(`fs-aufdruck:${schluessel}`, () => {
      const c = document.createElement("canvas");
      c.width = 1024; c.height = Math.round((1024 * hoehe) / breite);
      const g = c.getContext("2d")!;
      g.fillStyle = "#b4bac1"; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = "#1b222c"; g.textAlign = "center"; g.textBaseline = "middle";
      // Vorzeichen (ein Zeichen) deutlich größer als die Wörter
      for (const [t, x] of felder) {
        g.font = `700 ${Math.round(c.height * (t.length === 1 ? 0.86 : 0.54))}px -apple-system, BlinkMacSystemFont, system-ui, sans-serif`;
        g.fillText(t, x * c.width, c.height * 0.54);
      }
      const t = new CanvasTexture(c);
      t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
      return t;
    });
    return new MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.2 });
  });
  return new Mesh(bs.geometrie(`fs-aufdruck:${breite}:${hoehe}`, () => new PlaneGeometry(breite, hoehe)), mat);
}

/** Pultsockel mit schräger Front, Gummifüßen, Alublende, Knopf und Heizungslampe */
function pult(bs: Bausatz): { gruppe: Group; lampe: MeshBasicMaterial } {
  const ms = materialSatz(bs), gr = new Group();
  const b = PULT.rechts - PULT.links, mx = (PULT.rechts + PULT.links) / 2;
  const unten = Y_TISCH + 0.004, knick = unten + 0.01;
  const koerper = bs.geometrie("fs-pult", () => {
    // Profil in (−z, y), entlang x gezogen
    const s = new Shape();
    const f = 0.0025;
    s.moveTo(-PULT.vorn + f, unten + f);
    s.lineTo(-PULT.hinten - f, unten + f);
    s.lineTo(-PULT.hinten - f, Y_PULT - f);
    s.lineTo(-PULT.kante + f, Y_PULT - f);
    s.lineTo(-PULT.vorn + f, knick);
    const g = new ExtrudeGeometry(s, { depth: b - 2 * f, bevelThickness: f, bevelSize: f, bevelSegments: 2 });
    g.rotateY(Math.PI / 2).translate(PULT.links + f, 0, 0);
    return g;
  });
  gr.add(new Mesh(koerper, ms.blech(0x353c46)));
  gr.add(new Mesh(bs.geometrie("fs-pult-fuesse", () => verbinde([-1, 1].flatMap((x) => [-1, 1].map((z) =>
    new CylinderGeometry(0.008, 0.009, 0.005, 16).translate(mx + x * (b / 2 - 0.022), Y_TISCH + 0.0025, z * 0.092))))), ms.gummi));
  // Schräge Front: Neigung und Mitte
  const dy = Y_PULT - knick, dz = PULT.vorn - PULT.kante, neig = Math.atan2(dz, dy);
  const schraeg = new Group();
  schraeg.position.set(mx, knick + dy / 2, PULT.vorn - dz / 2);
  schraeg.rotation.x = -neig;
  const l = Math.hypot(dy, dz);
  const schild = new Mesh(bs.geometrie("fs-front", () => rundQuader(b - 0.008, l * 0.82, 0.0012, 0.0005, 1)), ms.blech(0x737b85));
  const knopf = drehknopf(bs, 0.0085);
  knopf.position.set(0.11 - mx, 0, 0.0006);
  knopf.rotation.z = -0.8;
  const lampe = bs.material("fs-lampe", () => new MeshBasicMaterial({ color: 0x3a2a20 }));
  const led = new Mesh(bs.geometrie("fs-led", () => new CircleGeometry(0.0045, 18)), lampe);
  led.position.set(0.155 - mx, 0, 0.0016);
  schraeg.add(schild, knopf, led, schrauben(bs, "fs-pult-front", [[-b / 2 + 0.012, 0, 0.0007], [b / 2 - 0.012, 0, 0.0007]], 0.0035));
  gr.add(schraeg);
  return { gruppe: gr, lampe };
}

/** Vier Sattelfüße: Flansch mit zwei Schrauben auf dem Pult, darüber ein Steg mit Fenster und eine Klemmbacke, die die Spule umfasst */
function spulenhalter(bs: Bausatz, zSpule: number): Group {
  const ms = materialSatz(bs), gr = new Group();
  const tief = 0.03, flansch = 0.0045;
  // Helles, mattes Alu, damit die Form auch im gedimmten Licht lesbar bleibt
  const alu = bs.material("fs-halter-alu", () => { const m = ms.alu.clone(); m.color.setHex(0x9aa1aa); m.metalness = 0.4; m.roughness = 0.58; return m; });
  const y = (x: number) => -Math.sqrt(R_AUSSEN * R_AUSSEN - x * x);
  const koerper = bs.geometrie("fs-halter", () => verbinde([-1, 1].flatMap((sz) => [-1, 1].flatMap((sx) => {
    const s = new Shape(), x0 = 0.052, x1 = 0.1, n = 8;
    s.moveTo(x0, Y_PULT + flansch);
    s.lineTo(x1, Y_PULT + flansch);
    for (let i = 0; i <= n; i++) { const x = x1 + ((x0 - x1) * i) / n; s.lineTo(x, y(x)); }
    const fenster = new Path();
    fenster.moveTo(0.062, Y_PULT + 0.011);
    fenster.lineTo(0.062, y(0.062) - 0.008);
    fenster.lineTo(0.088, Y_PULT + 0.011);
    s.holes.push(fenster);
    const steg: BufferGeometry = new ExtrudeGeometry(s, { depth: tief - 0.003, bevelThickness: 0.0015, bevelSize: 0.0015, bevelOffset: -0.0015, bevelSegments: 1 });
    steg.translate(0, 0, -(tief - 0.003) / 2);
    // Klemmbacke: gefaste Leiste entlang der Spulenrundung
    const xa = 0.056, xb = 0.104, w = Math.atan2(y(xb) - y(xa), xb - xa);
    const backe = rundQuader(Math.hypot(xb - xa, y(xb) - y(xa)), 0.011, 0.044, 0.0022, 1).rotateZ(w).translate((xa + xb) / 2, (y(xa) + y(xb)) / 2 - 0.003, 0);
    const fuss = rundQuader(0.076, flansch, 0.038, 0.0012, 1).translate(0.078, Y_PULT + flansch / 2, 0);
    return [steg, backe, fuss].map((g) => {
      const h = g.index ? g.toNonIndexed() : g;
      if (sx < 0) h.rotateY(Math.PI);
      return h.translate(0, 0, sz * zSpule);
    });
  }))));
  gr.add(new Mesh(koerper, alu));
  const orte = [-1, 1].flatMap((sz) => [-0.11, -0.046, 0.046, 0.11].map((x) => [x, sz * zSpule] as const));
  gr.add(new Mesh(bs.geometrie("fs-halter-schrauben", () => verbinde(orte.map(([x, z]) =>
    new CylinderGeometry(0.0038, 0.0042, 0.0032, 14).translate(x, Y_PULT + flansch + 0.0016, z)))), ms.chrom));
  gr.add(new Mesh(bs.geometrie("fs-halter-schlitze", () => verbinde(orte.map(([x, z]) =>
    new CylinderGeometry(0.0016, 0.0016, 0.0004, 6).translate(x, Y_PULT + flansch + 0.0033, z)))), ms.kunststoffSchwarz));
  return gr;
}

/** Zwei Abstandsstangen oben zwischen den Spulen mit Ösen am Spulenrand und gerändelten Muttern */
function abstandshalter(bs: Bausatz, zSpule: number): Group {
  const ms = materialSatz(bs), gr = new Group();
  const orte = [-1, 1].map((s) => [s * 0.098, 0.14] as const);
  gr.add(new Mesh(bs.geometrie("fs-stangen", () => verbinde(orte.map(([x, y]) => new CylinderGeometry(0.0035, 0.0035, 2 * zSpule + 0.05, 14).rotateX(Math.PI / 2).translate(x, y, 0)))), ms.chrom));
  gr.add(new Mesh(bs.geometrie("fs-oesen", () => verbinde(orte.flatMap(([x, y]) => [-1, 1].map((sz) => {
    const w = Math.atan2(y, x);
    return rundQuader(0.016, 0.015, 0.02, 0.003, 1).rotateZ(w).translate(x - Math.cos(w) * 0.004, y - Math.sin(w) * 0.004, sz * zSpule);
  })))), ms.kunststoffSchwarz));
  gr.add(new Mesh(bs.geometrie("fs-muttern", () => verbinde(orte.flatMap(([x, y]) => [-1, 1].map((sz) =>
    raendel(0.0065, 0.007, 14).translate(0, -0.0035, 0).rotateX(Math.PI / 2).translate(x, y, sz * (zSpule + 0.026)))))), ms.kunststoffSchwarz));
  return gr;
}

export interface FadenGeraete {
  gruppe: Group;
  /** Netzgeräte, Heizungslampe an den Zustand anpassen */
  zeige(U: number, I: number, heizung: boolean): void;
}

/** Leitungsradius in m */
const DICK = 0.0018;

/** Weiche Kurve durch die Stützpunkte, punktweise auf die Tischplatte geklemmt: Zwischen den Punkten schwingt nichts darunter */
class AufTisch extends Curve<Vector3> {
  private readonly kurve: CatmullRomCurve3;
  constructor(punkte: Vector3[], private readonly boden: number) {
    super();
    this.kurve = new CatmullRomCurve3(punkte, false, "centripetal");
  }
  override getPoint(t: number, ziel = new Vector3()): Vector3 {
    this.kurve.getPoint(t, ziel);
    ziel.y = Math.max(ziel.y, this.boden);
    return ziel;
  }
}

/** Alles unter und neben dem Aufbau. `spulenBuchsen`: Mündungen [hinten rot, hinten schwarz, vorn rot, vorn schwarz], `radial` ihre Richtung */
export function geraete(bs: Bausatz, zSpule: number, spulenBuchsen: readonly Vector3[], radial: Vector3): FadenGeraete {
  const ms = materialSatz(bs), gr = new Group();
  const p = pult(bs);
  gr.add(p.gruppe, spulenhalter(bs, zSpule), abstandshalter(bs, zSpule));
  // Klemmring am Röhrensockel mit Klemmschraube
  const ring = new Mesh(bs.geometrie("fs-klemmring", () => drehkoerper([[0.0262, -0.167], [0.0285, -0.167], [0.0285, -0.162], [0.027, -0.1592], [0.021, -0.1592]], 32)), ms.guss);
  const klemme = kordelschraube(bs, 0.0065, 0.012);
  klemme.position.set(0.02, -0.163, 0.02);
  klemme.rotation.y = Math.PI / 4;
  gr.add(ring, klemme);
  gr.add(standschatten(bs, 0.46, 0.24, Y_TISCH, 0.6).translateX(-0.025));

  // Netzgeräte: links Anodenspannung, rechts Spulenstrom
  const netz = (name: string, x: number, z: number, dreh: number) => {
    const g = digitalGeraet(bs, name, 0.12);
    g.gruppe.position.set(x, Y_TISCH, z);
    g.gruppe.rotation.y = dreh;
    g.gruppe.updateMatrix();
    const schatten = standschatten(bs, 0.12, 0.06, Y_TISCH);
    schatten.position.x = x; schatten.position.z = z;
    gr.add(g.gruppe, schatten);
    const n = new Vector3(Math.sin(dreh), 0, Math.cos(dreh));
    return { matrix: g.gruppe.matrix, anzeige: g.anzeige, n, ort: new Vector3(x, Y_TISCH, z), rot: g.buchsen.rot.applyMatrix4(g.gruppe.matrix), schwarz: g.buchsen.schwarz.applyMatrix4(g.gruppe.matrix) };
  };
  const nU = netz("fs-netz-u", -0.375, -0.06, 0.5);
  const nI = netz("fs-netz-i", 0.228, -0.2, -0.12);

  // Leitungen, Stecker und Buchsenfeld: alles zu einem Mesh
  const bund = new Group();
  const Z = new Vector3(0, 0, 1), HOCH = new Vector3(0, 1, 0);
  const LANG = 0.019;
  const vor = (q: Vector3, n: Vector3, l: number) => q.clone().addScaledVector(n, l);
  const steckerAn = (farbe: "rot" | "schwarz" | "blau" | "gelb", muendung: Vector3, n: Vector3) => {
    const s = stecker(bs, farbe);
    s.position.copy(vor(muendung, n, LANG));
    s.quaternion.copy(new Quaternion().setFromUnitVectors(Z, n.clone().negate()));
    bund.add(s);
    return s.position.clone();
  };
  const leitung = (farbe: "rot" | "schwarz" | "blau" | "gelb", von: Vector3, via: Vector3[], nach: Vector3) =>
    bund.add(new Mesh(new TubeGeometry(new AufTisch([von, ...via, nach], Y_TISCH + DICK), bs.seg(56, 32), DICK, 8, false), ms.isolierung(isolierfarbe(farbe))));
  const boden = Y_TISCH + 0.002;

  const [hRot, hSchwarz, vRot, vSchwarz] = spulenBuchsen as [Vector3, Vector3, Vector3, Vector3];
  // Brücke zwischen den Spulen (Reihenschaltung)
  {
    const a = steckerAn("blau", vSchwarz, radial), b = steckerAn("blau", hRot, radial);
    leitung("blau", a, [vor(a, radial, 0.022), new Vector3(0.19, -0.19, 0.035), new Vector3(0.19, -0.19, -0.035), vor(b, radial, 0.022)], b);
  }
  // Spulenstrom: vorn rot und hinten schwarz zum rechten Netzgerät
  for (const [farbe, spuleB, ziel, via] of [
    ["rot", vRot, nI.rot, [new Vector3(0.224, -0.188, 0.07), new Vector3(0.232, boden, 0.04), new Vector3(0.228, boden, 0.02), new Vector3(0.218, boden, -0.08)]],
    ["schwarz", hSchwarz, nI.schwarz, [new Vector3(0.224, -0.188, -0.082), new Vector3(0.242, boden, -0.095)]],
  ] as const) {
    const a = steckerAn(farbe, spuleB, radial), b = steckerAn(farbe, ziel, nI.n);
    leitung(farbe, a, [vor(a, radial, 0.028), ...via, vor(b, nI.n, 0.022).setY(boden)], b);
  }
  // Buchsenfeld links auf dem Pult: Heizung (gelb) und Anodenspannung
  const feld = (farbe: "rot" | "schwarz" | "gelb", z: number) => {
    const q = new Vector3(-0.222, Y_PULT, z);
    const bu = buchse(bs, farbe);
    bu.quaternion.setFromUnitVectors(Z, HOCH);
    bu.position.copy(q);
    bund.add(bu);
    return q.clone().setY(Y_PULT + 0.0066);
  };
  const h1 = feld("gelb", -0.085), h2 = feld("gelb", -0.052), minus = feld("schwarz", 0.012), plus = feld("rot", 0.052);
  /** Weg über die linke Pultkante: erst auf Pulthöhe hinaus, dann steil hinunter und flach auf dem Tisch auslaufen */
  const ueberKante = (z: number) => [new Vector3(PULT.links - 0.008, Y_PULT + 0.008, z), new Vector3(PULT.links - 0.022, boden + 0.008, z), new Vector3(PULT.links - 0.032, boden, z)];
  for (const [farbe, q, ziel, z] of [["rot", plus, nU.rot, 0.052], ["schwarz", minus, nU.schwarz, 0.016]] as const) {
    const a = steckerAn(farbe, q, HOCH), b = steckerAn(farbe, ziel, nU.n);
    leitung(farbe, a, [vor(a, HOCH, 0.016), ...ueberKante(z), vor(b, nU.n, 0.03).setY(boden)], b);
  }
  // Heizleitungen: zwei gelbe Buchsen an der Rückseite des linken Netzgeräts
  const hinten = nU.n.clone().negate();
  [h1, h2].forEach((q, i) => {
    const muendung = new Vector3(i ? -0.012 : 0.012, 0.024, -0.03).applyMatrix4(nU.matrix);
    const bu = buchse(bs, "gelb");
    bu.quaternion.setFromUnitVectors(Z, hinten);
    bu.position.copy(muendung);
    bund.add(bu);
    const a = steckerAn("gelb", q, HOCH), b = steckerAn("gelb", vor(muendung, hinten, 0.0066), hinten);
    const z = -0.085 + i * 0.025;
    leitung("gelb", a, [vor(a, HOCH, 0.014), ...ueberKante(z), new Vector3(-0.3 - i * 0.008, boden, -0.135 + i * 0.008), vor(b, hinten, 0.028).setY(boden)], b);
  });
  gr.add(bund);
  const mesh = verschmelzeFarbig(bs, bund, "fadenstrahl-leitungen");
  gr.remove(bund);
  gr.add(mesh);
  // Beschriftung des Buchsenfelds: steht in Aufbau und Seitenblick aufrecht (Schrift läuft in −z), Plus und Minus genau auf Höhe ihrer Buchsen
  for (const [schluessel, z, b, felder] of [
    ["heizung", -0.0685, 0.044, [["6,3 V", 0.5]]],
    ["anode", 0.032, 0.066, [["+", (0.065 - 0.052) / 0.066], ["Anode", 0.5], ["−", (0.065 - 0.012) / 0.066]]],
  ] as const) {
    const s = aufdruck(bs, schluessel, b, 0.019, felder);
    s.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    s.position.set(-0.1945, Y_PULT + 0.0004, z);
    gr.add(s);
  }

  return {
    gruppe: gr,
    zeige(U, I, heizung) {
      nU.anzeige.zeige(U.toFixed(0), "V");
      nI.anzeige.zeige(I.toFixed(2).replace(".", ","), "A");
      p.lampe.color.setHex(heizung ? 0xff8a2a : 0x3a2a20);
    },
  };
}
