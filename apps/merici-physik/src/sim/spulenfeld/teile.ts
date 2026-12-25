// Bauteile der Szene des Magnetfeld-Labors: Experimentierplatte, Kompass, Leiter, Spulenwendel, Messschiene, Laborhebebühne,
// Spulenflansche mit Anschlussfuß, geblätterter Eisenkern und Führung der Sonde. Maße in m, Koordinaten wie in szene.ts.
import {
  CatmullRomCurve3, CircleGeometry, Curve, CurvePath, CylinderGeometry, ExtrudeGeometry, Group, LineCurve3, Mesh, MeshStandardMaterial, Path, PlaneGeometry, QuadraticBezierCurve3, Shape,
  TorusGeometry, TubeGeometry, Vector3, type BufferGeometry, type Material,
} from "three";
import { drehkoerper, rundQuader, stecker, verbinde, type Bausatz } from "../ui/bausatz";
import { raendel } from "../ui/laborteile";
import { isolierfarbe, materialSatz, type IsolierFarbe } from "../ui/material";

const netz = (bs: Bausatz, schluessel: string, material: Material, teile: () => BufferGeometry[]): Mesh =>
  new Mesh(bs.geometrie(`spf:${schluessel}`, () => verbinde(teile())), material);
/** reine Dekoration: verschwindet im Schema, wirft keinen Schatten (spart Dreiecke) */
const deko = (m: Mesh): Mesh => { m.userData.nurReal = m.userData.ohneSchatten = true; return m; };
const walze = (r: number, l: number, seg = 16) => new CylinderGeometry(r, r, l, seg);

/** Bananenstecker, der in einer Buchse steckt: `mund` ist die Mündung, `aussen` zeigt aus der Buchse heraus. `ende` ist der Kabelanfang */
export function eingesteckt(bs: Bausatz, farbe: IsolierFarbe, mund: Vector3, aussen: Vector3, mass = 0.75): { gruppe: Group; ende: Vector3 } {
  const gruppe = stecker(bs, farbe), ende = mund.clone().addScaledVector(aussen, 0.019 * mass);
  gruppe.scale.setScalar(mass);
  gruppe.position.copy(ende);
  gruppe.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), aussen.clone().negate());
  return { gruppe, ende };
}

/** Schrauben in den Ecken und Säulenfüße der Experimentierplatte (Platte von y = −dicke bis 0, Tisch bei `tisch`) */
export function plattenFuesse(bs: Bausatz, halbX: number, halbZ: number, dicke: number, tisch: number): Group {
  const ms = materialSatz(bs), g = new Group();
  const ecken = [-1, 1].flatMap((x) => [-1, 1].map((z) => [x * (halbX - 0.008), z * (halbZ - 0.008)] as const));
  const h = -dicke - tisch;
  g.add(
    netz(bs, "platte-saeulen", ms.alu, () => ecken.map(([x, z]) => walze(0.0055, h - 0.004, 16).translate(x, tisch + 0.004 + (h - 0.004) / 2, z))),
    netz(bs, "platte-gummi", ms.gummi, () => ecken.map(([x, z]) => walze(0.008, 0.004, 16).translate(x, tisch + 0.002, z))),
    netz(bs, "platte-schrauben", ms.chrom, () => ecken.map(([x, z]) => drehkoerper([[0.0038, 0], [0.0036, 0.0008], [0.0024, 0.0014], [0, 0.0014]], 16).translate(x, 0, z))),
  );
  return g;
}

/** Kompass: Messingdose mit Rand, gemalter Stern mit Teilstrichen und Nadellager. Die Nadel selbst dreht in `nadel` */
export function kompassDose(bs: Bausatz): { gruppe: Group; nadel: Group } {
  const ms = materialSatz(bs), gruppe = new Group(), nadel = new Group();
  const skala = bs.material("spf:windrose", () => {
    const map = bs.textur("spf:windrose", () => {
      const n = 256, m = n / 2, c = document.createElement("canvas");
      c.width = c.height = n;
      const g = c.getContext("2d")!;
      g.fillStyle = "#f6f2e6"; g.fillRect(0, 0, n, n);
      // Stern der Windrose, blass, damit die Nadel klar bleibt
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4, l = i % 2 ? 46 : 78;
        g.fillStyle = i % 2 ? "#ddd3b8" : "#cdbf99";
        g.beginPath(); g.moveTo(m + l * Math.sin(a), m - l * Math.cos(a));
        g.lineTo(m + 15 * Math.sin(a + 0.8), m - 15 * Math.cos(a + 0.8)); g.lineTo(m, m); g.lineTo(m + 15 * Math.sin(a - 0.8), m - 15 * Math.cos(a - 0.8)); g.fill();
      }
      g.strokeStyle = "#4a4436";
      for (let i = 0; i < 72; i++) {
        const a = (i * Math.PI) / 36, l = i % 6 === 0 ? 14 : 7;
        g.lineWidth = i % 6 === 0 ? 3 : 1.5;
        g.beginPath(); g.moveTo(m + 124 * Math.sin(a), m - 124 * Math.cos(a)); g.lineTo(m + (124 - l) * Math.sin(a), m - (124 - l) * Math.cos(a)); g.stroke();
      }
      return ms.canvasTextur(c, { farbe: true });
    });
    return new MeshStandardMaterial({ map, roughness: 0.7, metalness: 0 });
  });
  const blatt = new Mesh(bs.geometrie("spf:windrose", () => new CircleGeometry(0.0146, 40).rotateX(-Math.PI / 2)), skala);
  blatt.position.y = 0.0064;
  gruppe.add(
    netz(bs, "dose", ms.messing, () => [drehkoerper([[0.0152, 0], [0.0164, 0.001], [0.0164, 0.0054], [0.0172, 0.0062], [0.0172, 0.0088], [0.0164, 0.0097], [0.0153, 0.0097], [0.0147, 0.0088], [0.0146, 0.0062], [0, 0.0062]], bs.seg(40, 28))]),
    blatt,
  );
  const haelfte = (farbe: number, s: number) => {
    const m = new Mesh(bs.geometrie("spf:nadel", () => new CylinderGeometry(0, 0.0034, 0.014, 4)), ms.isolierung(farbe));
    m.rotation.z = (-s * Math.PI) / 2;
    m.scale.z = 0.35;
    m.position.x = s * 0.007;
    return m;
  };
  nadel.add(haelfte(0xd22f27, 1), haelfte(0x7d8591, -1), netz(bs, "lager", ms.messing, () => [walze(0.0018, 0.0028, 14), walze(0.0006, 0.004, 8).translate(0, 0.0004, 0)]));
  nadel.position.y = 0.0095;
  gruppe.add(nadel);
  return { gruppe, nadel };
}

/** Gerader Leiter als ein gebogener Rundstab: unten aus der Platte, oben nach hinten und an der Stange wieder herunter */
export function leiterBuegel(bs: Bausatz, r: number, unten: number, oben: number, hinten: number): Mesh {
  const ms = materialSatz(bs);
  const geo = bs.geometrie("spf:leiter", () => {
    const k = 0.012, v = (y: number, z: number) => new Vector3(0, y, z), weg = new CurvePath<Vector3>();
    weg.add(new LineCurve3(v(unten, 0), v(oben - k, 0)));
    weg.add(new QuadraticBezierCurve3(v(oben - k, 0), v(oben, 0), v(oben, -k)));
    weg.add(new LineCurve3(v(oben, -k), v(oben, hinten + k)));
    weg.add(new QuadraticBezierCurve3(v(oben, hinten + k), v(oben, hinten), v(oben - k, hinten)));
    weg.add(new LineCurve3(v(oben - k, hinten), v(unten, hinten)));
    return new TubeGeometry(weg, bs.seg(200, 120), r, bs.seg(16, 12), false);
  });
  return new Mesh(geo, ms.kupferBlank);
}

class Wendel extends Curve<Vector3> {
  constructor(private readonly l: number, private readonly R: number, private readonly n: number) { super(); }
  getPoint(t: number, ziel = new Vector3()) {
    const a = -Math.PI / 2 + 2 * Math.PI * this.n * t;
    // rechtsgängig um +x: passt zur Stromrichtung in physik.ts (Nordende rechts, wenn der Strom links eintritt)
    return ziel.set(-this.l / 2 + this.l * t, this.R * Math.cos(a), this.R * Math.sin(a));
  }
}
/** Spule als eine durchgehende Wendel, die durch die Platte gewickelt ist. Beide Enden hinten in Plattenhöhe */
export function wendel(bs: Bausatz, laenge: number, radius: number, windungen: number): Mesh {
  const geo = bs.geometrie("spf:wendel", () => new TubeGeometry(new Wendel(laenge, radius, windungen), windungen * bs.seg(30, 22), 0.0019, 8, false));
  return new Mesh(geo, materialSatz(bs).kupferBlank);
}
/** Dunkle Durchführungen in der Platte, dort wo die Wendel hindurchläuft */
export function durchfuehrungen(bs: Bausatz, laenge: number, radius: number, windungen: number): Mesh {
  return netz(bs, "durchfuehrungen", materialSatz(bs).gummi, () => {
    const teile: BufferGeometry[] = [];
    for (let i = 0; i <= windungen * 2; i++) {
      const x = -laenge / 2 + (laenge * i) / (windungen * 2), z = i % 2 ? radius : -radius;
      teile.push(walze(0.0029, 0.0006, 12).translate(x, 0.0001, z));
    }
    return teile;
  });
}

/** Messschiene: dunkel eloxiertes Profil mit zwei Nuten, Endkappen und Stellfüßen. Oberseite bei `oben`, Füße reichen 18 mm darunter */
export function schiene(bs: Bausatz, mitte: number, laenge: number, tiefe: number, oben: number): Group {
  const ms = materialSatz(bs), g = new Group();
  const enden = [-1, 1].map((s) => mitte + s * (laenge / 2));
  g.add(
    netz(bs, "schiene", ms.blech(0x596069), () => [rundQuader(laenge, 0.012, tiefe, 0.0025, 2).translate(mitte, oben - 0.006, 0)]),
    netz(bs, "schiene-nut", ms.gummi, () => [-0.045, 0.036].map((z) => rundQuader(laenge - 0.006, 0.0004, 0.006, 0.0001, 1).translate(mitte, oben, z))),
    deko(netz(bs, "schiene-kappen", ms.kunststoffSchwarz, () => enden.map((x) => rundQuader(0.014, 0.0135, tiefe + 0.003, 0.002, 2).translate(x, oben - 0.0064, 0)))),
    deko(netz(bs, "schiene-fuesse", ms.chrom, () => enden.flatMap((x) => [-1, 1].map((s) => walze(0.006, 0.004, 14).translate(x - Math.sign(x - mitte) * 0.03, oben - 0.014, s * (tiefe / 2 - 0.02)))))),
    deko(netz(bs, "schiene-teller", ms.gummi, () => enden.flatMap((x) => [-1, 1].map((s) => walze(0.011, 0.004, 18).translate(x - Math.sign(x - mitte) * 0.03, oben - 0.016, s * (tiefe / 2 - 0.02)))))),
  );
  return g;
}

/** Laborhebebühne (Scherengestell) mit Deckplatte, Oberseite bei `oben`, Fuß bei `tisch` */
export function hebebuehne(bs: Bausatz, breite: number, tiefe: number, tisch: number, oben: number): Group {
  const ms = materialSatz(bs), g = new Group(), id = `${breite}`;
  const y0 = tisch + 0.012, y1 = oben - 0.01, w = breite * 0.72, hoch = y1 - y0, l = Math.hypot(w, hoch), a = Math.atan2(hoch, w), mitte = (y0 + y1) / 2;
  g.add(
    netz(bs, `hub-platten:${id}`, ms.alu, () => [
      rundQuader(breite, 0.01, tiefe, 0.002, 2).translate(0, oben - 0.005, 0),
      rundQuader(breite * 0.9, 0.012, tiefe * 0.95, 0.002, 2).translate(0, tisch + 0.006, 0),
    ]),
    deko(netz(bs, `hub-schere:${id}`, ms.guss, () => [-1, 1].flatMap((z) => [-1, 1].map((s) =>
      rundQuader(l, 0.011, 0.004, 0.0015, 1).rotateZ(s * a).translate(0, mitte, z * (tiefe * 0.36) + s * 0.0022))))),
    deko(netz(bs, `hub-bolzen:${id}`, ms.chrom, () => [
      walze(0.0045, tiefe * 0.86, 12).rotateX(Math.PI / 2).translate(0, mitte, 0),
      ...[-1, 1].flatMap((x) => [y0, y1].map((y) => walze(0.0035, tiefe * 0.82, 10).rotateX(Math.PI / 2).translate((x * w) / 2, y, 0))),
      walze(0.0025, breite * 0.2, 10).rotateZ(Math.PI / 2).translate(w / 2 + breite * 0.1, y0, tiefe * 0.2),
    ])),
    deko(netz(bs, `hub-knopf:${id}`, ms.kunststoffSchwarz, () => [raendel(0.011, 0.012, 18).rotateZ(-Math.PI / 2).translate(w / 2 + breite * 0.19, y0, tiefe * 0.2)])),
  );
  const saeule = netz(bs, `hub-saeule:${id}`, ms.alu, () => [rundQuader(0.02, hoch, 0.02, 0.002, 1).translate(0, mitte, 0)]);
  saeule.userData.nurSchema = true;
  g.add(saeule);
  return g;
}

/**
 * Stirnseite der langen Spule: durchsichtiger Flansch (nichts wird verdeckt) auf einem Anschlussfuß mit Buchse nach hinten.
 * Ursprung in der Achse bei x = 0, die Flanschfläche reicht von 0 bis `aus` · 3,6 mm.
 */
export function flansch(bs: Bausatz, aus: 1 | -1, H: number, R: number, unten: number, farbe: IsolierFarbe): Group {
  const ms = materialSatz(bs), g = new Group(), dick = 0.0036;
  const acryl = bs.material("spf:acryl", () => new MeshStandardMaterial({ color: 0xcfe4f5, transparent: true, opacity: 0.36, roughness: 0.08, depthWrite: false }));
  const platte = netz(bs, "flansch", acryl, () => {
    const s = new Shape(), a = 0.031, k = 0.01, u = -R - 0.006;
    s.moveTo(-a, u); s.lineTo(a, u); s.lineTo(a, a - k); s.quadraticCurveTo(a, a, a - k, a); s.lineTo(-a + k, a); s.quadraticCurveTo(-a, a, -a, a - k); s.lineTo(-a, u);
    const loch = new Path(); loch.absarc(0, 0, R - 0.001, 0, Math.PI * 2, true); s.holes.push(loch);
    return [new ExtrudeGeometry(s, { depth: dick, bevelEnabled: false, curveSegments: bs.seg(20, 12) }).rotateY(Math.PI / 2)];
  });
  platte.position.set(aus > 0 ? 0 : -dick, H, 0);
  // Rand um die Bohrung, damit man die Öffnung erkennt
  const rand = new Mesh(bs.geometrie("spf:flanschrand", () => new TorusGeometry(R, 0.0014, 8, bs.seg(36, 24)).rotateY(Math.PI / 2)), ms.kunststoffSchwarz);
  rand.position.set((aus * dick) / 2, H, 0);
  const oben = H - R - 0.004, hoch = oben - unten;
  const fuss = netz(bs, `spulenfuss:${aus}`, ms.kunststoffGrau, () => [
    rundQuader(0.009, hoch - 0.006, 0.02, 0.002, 1).translate(-aus * 0.0045, unten + 0.006 + (hoch - 0.006) / 2, 0),
    rundQuader(0.03, 0.007, 0.07, 0.002, 1).translate(-aus * 0.0045, unten + 0.0035, 0),
    // Sattel unter der Spule und Anschlusskasten für die Buchse
    rundQuader(0.012, 0.006, 0.036, 0.0015, 1).translate(-aus * 0.0045, oben - 0.003, 0),
    rundQuader(0.015, 0.02, 0.024, 0.002, 1).translate(-aus * 0.0045, H - 0.05, -0.011),
  ]);
  const schrauben = netz(bs, `spulenfuss-schrauben:${aus}`, ms.chrom, () => [-1, 1].map((z) =>
    drehkoerper([[0.0045, 0], [0.0042, 0.0014], [0.0026, 0.0024], [0, 0.0024]], 10).translate(-aus * 0.0045, unten + 0.007, z * 0.025)));
  schrauben.userData.ohneSchatten = true;
  const kante = netz(bs, "flansch-kante", ms.blech(0xdbe9f4), () => {
    const form = (a: number, k: number, u: number, P: Shape | Path) => {
      P.moveTo(-a, u); P.lineTo(a, u); P.lineTo(a, a - k); P.quadraticCurveTo(a, a, a - k, a); P.lineTo(-a + k, a); P.quadraticCurveTo(-a, a, -a, a - k); P.lineTo(-a, u);
      return P;
    };
    const s = form(0.0312, 0.01, -R - 0.0062, new Shape()) as Shape;
    s.holes.push(form(0.0298, 0.009, -R - 0.0048, new Path()));
    return [new ExtrudeGeometry(s, { depth: dick + 0.0002, bevelEnabled: false, curveSegments: 5 }).rotateY(Math.PI / 2)];
  });
  kante.position.set(aus > 0 ? -0.0001 : -dick - 0.0001, H, 0);
  const buchse = new Group();
  buchse.add(
    netz(bs, "fussbuchse-kragen", ms.isolierung(isolierfarbe(farbe)), () => [walze(0.0068, 0.005, 18).rotateX(Math.PI / 2)]),
    netz(bs, "fussbuchse-ring", ms.messing, () => [new TorusGeometry(0.0034, 0.0012, 8, 18).translate(0, 0, -0.0028)]),
  );
  buchse.position.set(-aus * 0.0045, H - 0.05, -0.0235);
  g.add(platte, kante, rand, fuss, schrauben, buchse);
  return g;
}

/** Eisenkern aus geblätterten Blechen mit gestuftem Querschnitt, Länge 1 entlang x (wird gestreckt) */
export function blechkern(bs: Bausatz, r: number): Group {
  const ms = materialSatz(bs), g = new Group(), n = 9, d = (2 * r * 0.94) / n;
  const bleche = (rest: number) => () => Array.from({ length: n }, (_, i) => i).filter((i) => i % 2 === rest).map((i) => {
    const z = (i - (n - 1) / 2) * d, h = 2 * Math.sqrt(Math.max(0, r * r - z * z));
    return rundQuader(1, h, d * 0.88, 0.0003, 1).translate(0, 0, z);
  });
  g.add(
    netz(bs, "kern-a", ms.blech(0x8d949e), bleche(0)),
    netz(bs, "kern-b", ms.blech(0x565c66), bleche(1)),
  );
  return g;
}

/** Führungshülse der Sondenstange mit Klemmschraube, Mitte im Ursprung, Stange entlang x */
export function fuehrung(bs: Bausatz): Group {
  const ms = materialSatz(bs), g = new Group();
  g.add(
    netz(bs, "fuehrung", ms.alu, () => [drehkoerper([[0.0032, -0.012], [0.008, -0.012], [0.009, -0.01], [0.009, 0.01], [0.008, 0.012], [0.0032, 0.012]], 20).rotateZ(Math.PI / 2)]),
    netz(bs, "fuehrung-schraube", ms.kunststoffSchwarz, () => [walze(0.0018, 0.008, 8).translate(0, 0.012, 0), raendel(0.0055, 0.005, 14).translate(0, 0.015, 0)]),
  );
  return g;
}

/** Gelbes Band mit Teilstrichen je cm, länger bei 5 und 10. Ohne Zahlen: Die Werte stehen auf den Schildern. Anfang im Ursprung */
export function skalenband(bs: Bausatz, laenge: number): Mesh {
  const cm = Math.round(laenge * 100), breite = 0.024;
  const mat = bs.material("spf:skalenband", () => {
    const map = bs.textur("spf:skalenband", () => {
      const c = document.createElement("canvas");
      c.width = cm * 16; c.height = 96;
      const g = c.getContext("2d")!;
      g.fillStyle = "#f2d34a"; g.fillRect(0, 0, c.width, c.height);
      g.strokeStyle = "#141414";
      for (let i = 0; i <= cm; i++) {
        const x = (i / cm) * (c.width - 4) + 2;
        g.lineWidth = i % 10 === 0 ? 5 : 2;
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, i % 10 === 0 ? 60 : i % 5 === 0 ? 44 : 26); g.stroke();
      }
      return materialSatz(bs).canvasTextur(c, { farbe: true });
    });
    map.anisotropy = 8;
    return new MeshStandardMaterial({ map, roughness: 0.6, metalness: 0 });
  });
  return new Mesh(bs.geometrie(`spf:skalenband:${cm}`, () => new PlaneGeometry(laenge, breite).rotateX(-Math.PI / 2).translate(laenge / 2, 0.0008, 0)), mat);
}

/** Kurve eines Kabels, das nie unter `boden` taucht (die weiche Kurve schwingt sonst zwischen den Punkten über) */
class UeberBoden extends CatmullRomCurve3 {
  constructor(punkte: Vector3[], private readonly boden: number) { super(punkte, false, "centripetal"); }
  override getPoint(t: number, ziel = new Vector3()) {
    super.getPoint(t, ziel);
    ziel.y = Math.max(ziel.y, this.boden);
    return ziel;
  }
}
/** Kabel durch die Punkte, das auf dem Tisch (Höhe `tisch`) aufliegt. Geometrie je Name nur einmal */
export function tischkabel(bs: Bausatz, name: string, punkte: Vector3[], material: Material, r: number, tisch: number): Mesh {
  return new Mesh(bs.geometrie(`spf:kabel:${name}`, () => new TubeGeometry(new UeberBoden(punkte, tisch + r + 0.0002), bs.seg(56, 32), r, 6, false)), material);
}
