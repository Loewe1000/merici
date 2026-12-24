// Gerätebau der Elektronenbeugungsröhre (nur Darstellung): Röhrenhalter auf Grundschiene, Hochspannungsnetzgerät mit Kabeln, Innenteile der Röhre,
// Magnetgriff mit Stativ und Kleinteile des Magneten. Maße in m, Röhrenachse = +x, Folie im Ursprung.
import {
  BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Group, Mesh, MeshBasicMaterial,
  PlaneGeometry, Quaternion, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3,
} from "three";
import { buchse, drehkoerper, rundQuader, stecker, type Bausatz, type Profil } from "../ui/bausatz";
import { anzeigeRahmen, drehknopf, gehaeuse, kippschalter, kordelschraube } from "../ui/laborteile";
import { standschatten } from "../ui/labor";
import { isolierfarbe, materialSatz, type IsolierFarbe } from "../ui/material";
import { kasten, sammler, walze } from "../ui/optikteile";

/** Drehteil um die x-Achse: Profil als [Radius, x] mit aufsteigendem x */
const achsX = (profil: Profil, seg = 28): BufferGeometry => drehkoerper(profil, seg).rotateZ(-Math.PI / 2);
/** Ring um die x-Achse (Innenradius, Außenradius, Breite), Mitte im Ursprung, Kanten gefast */
const bandX = (ri: number, ra: number, breite: number, seg = 32): BufferGeometry => {
  const h = breite / 2, f = Math.min((ra - ri) * 0.3, breite * 0.2);
  return achsX([[ri, -h], [ra - f, -h], [ra, -h + f], [ra, h - f], [ra - f, h], [ri, h], [ri, -h]], seg);
};
/** Draht zwischen zwei Punkten */
const draht = (a: Vector3, b: Vector3, r: number, seg = 6): BufferGeometry => {
  const d = b.clone().sub(a), l = d.length();
  const g = walze(r, l, seg).translate(0, l / 2, 0);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()));
  return g.translate(a.x, a.y, a.z);
};

export interface HalterMasse {
  boden: number;
  halsR: number;
  /** x der Halsklemme und der Kolbenauflage */
  klemmeX: number;
  auflageX: number;
  ringY: number;
  /** Kippung der Auflage um z, damit der Ring rundum an der Kugel anliegt */
  neigung: number;
}

const SCHIENE_OBEN = 0.026; // Oberseite der Schiene über dem Tisch
const FASSUNG_X = -0.2235;
/** Buchsen der Röhrenfassung (Rückseite, zeigen nach −x): z je Buchse */
const FASSUNG_Z = [-0.018, 0, 0.018] as const;
const FASSUNG_RUECK = FASSUNG_X - 0.0155;

/** Röhrenhalter: Grundschiene auf Gummifüßen, drei Säulen (Fassung für den Sockel, Klemme am Hals, gepolsterte Auflage unter dem Kolben) */
export function roehrenhalter(bs: Bausatz, m: HalterMasse): Group {
  const ms = materialSatz(bs), gr = new Group(), s = sammler(bs, "beugung-halter", []);
  const lack = ms.blech(0x2f3947), alu = ms.alu, chrom = ms.chrom, schwarz = ms.kunststoffSchwarz, gummi = ms.gummi;
  const y0 = m.boden, oben = y0 + SCHIENE_OBEN;
  // Grundkörper und Profilschiene mit zwei Nuten
  const x1 = -0.245, x2 = 0.14, mitte = (x1 + x2) / 2, lang = x2 - x1;
  s.teil(lack, rundQuader(lang, 0.014, 0.074, 0.004, 3), [mitte, y0 + 0.013, 0]);
  for (const x of [x1 + 0.022, x2 - 0.022]) for (const z of [-0.025, 0.025]) s.teil(gummi, walze(0.008, 0.006, 14), [x, y0 + 0.003, z]);
  s.teil(alu, kasten(lang - 0.02, 0.006, 0.03, 0.001), [mitte, y0 + 0.023, 0]);
  for (const z of [-0.008, 0.008]) s.teil(schwarz, kasten(lang - 0.022, 0.0006, 0.0035, 0.0002), [mitte, oben + 0.0001, z]);
  for (const x of [x1 + 0.009, x2 - 0.009]) s.teil(schwarz, kasten(0.006, 0.009, 0.034, 0.0015), [x, y0 + 0.0238, 0]);

  // Säule: Reiter auf der Schiene, Stange mit Bund bis zur Höhe `bis`
  const saeule = (x: number, bis: number) => {
    s.teil(schwarz, kasten(0.03, 0.016, 0.046, 0.003), [x, oben + 0.007, 0]);
    s.teil(alu, drehkoerper([[0.0105, 0], [0.0105, 0.006], [0.0095, 0.008], [0.0062, 0.008], [0.0062, 0.012]], 22), [x, oben + 0.015, 0]);
    const h = bis - (oben + 0.015);
    s.teil(chrom, walze(0.0055, h, 18), [x, oben + 0.015 + h / 2, 0]);
    const schraube = kordelschraube(bs, 0.0065, 0.008);
    schraube.position.set(x, oben + 0.008, 0.022);
    gr.add(schraube);
  };

  // 1. Fassung: in den Block sind die Sockelstifte gesteckt, auf der Rückseite die Anschlussbuchsen
  saeule(FASSUNG_X, -0.028);
  s.teil(lack, kasten(0.03, 0.046, 0.062, 0.005), [FASSUNG_X, -0.006, 0]);
  const platte = ms.blech(0x9aa3ad);
  for (const z of [-1, 1]) {
    s.teil(platte, kasten(0.022, 0.036, 0.0014, 0.0005), [FASSUNG_X, -0.006, z * 0.0314]);
    for (const y of [-0.019, 0.007]) s.teil(chrom, walze(0.0024, 0.0012, 12), [FASSUNG_X, y, z * 0.0324], [Math.PI / 2, 0, 0]);
  }
  s.teil(alu, bandX(0.012, 0.027, 0.004), [FASSUNG_X + 0.0155, 0, 0]);
  s.teil(alu, kasten(0.016, 0.012, 0.018, 0.0015), [FASSUNG_X, -0.033, 0]);
  FASSUNG_Z.forEach((z, i) => {
    const b = buchse(bs, i === 2 ? "rot" : "schwarz");
    b.rotation.y = -Math.PI / 2;
    b.position.set(FASSUNG_RUECK, 0, z);
    gr.add(b);
  });

  // 2. Klemme am Hals: schmales, mattes Band mit Gummieinlage, kleine Laschen und Schraube
  const rk = m.halsR;
  saeule(m.klemmeX, -rk - 0.009);
  s.teil(gummi, bandX(rk + 0.0001, rk + 0.0014, 0.0075), [m.klemmeX, 0, 0]);
  s.teil(ms.guss, bandX(rk + 0.0012, rk + 0.0034, 0.006), [m.klemmeX, 0, 0]);
  s.teil(ms.guss, kasten(0.008, 0.008, 0.012, 0.0015), [m.klemmeX, -rk - 0.006, 0]);
  for (const z of [-0.0026, 0.0026]) s.teil(ms.guss, kasten(0.006, 0.007, 0.003, 0.0007), [m.klemmeX, rk + 0.0055, z]);
  s.teil(chrom, walze(0.0012, 0.013, 10), [m.klemmeX, rk + 0.006, 0.001], [Math.PI / 2, 0, 0]);
  s.teil(schwarz, walze(0.003, 0.003, 12), [m.klemmeX, rk + 0.006, 0.0085], [Math.PI / 2, 0, 0]);

  // 3. Auflage: matter Teller mit vertiefter Mitte und Korkring, gekippt wie die Kugelwand an dieser Stelle
  saeule(m.auflageX, m.ringY - 0.012);
  const teller = drehkoerper([[0, 0], [0.008, 0], [0.021, 0.006], [0.022, 0.0095], [0.019, 0.0095], [0.016, 0.0075], [0, 0.0075]], 32).translate(0, -0.0125, 0);
  s.teil(ms.guss, teller.rotateZ(m.neigung), [m.auflageX, m.ringY, 0]);
  s.teil(bs.material("beugung-kork", () => ms.isolierung(0x7a5533).clone()), new TorusGeometry(0.019, 0.0035, 10, 36).rotateX(Math.PI / 2).rotateZ(m.neigung), [m.auflageX, m.ringY, 0]);
  s.fertig(gr);
  return gr;
}

/** Sockel der Röhre (schwarzer Kunststoff mit Metallring) */
export function sockel(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group(), s = sammler(bs, "beugung-sockel", []);
  s.teil(ms.blech(0x596069), achsX([[0.0172, -0.207], [0.0225, -0.207], [0.0245, -0.205], [0.0245, -0.191], [0.0222, -0.187], [0.0208, -0.18], [0.0208, -0.166], [0.0162, -0.166]], 36));
  s.teil(ms.alu, bandX(0.0205, 0.0218, 0.004), [-0.1715, 0, 0]);
  s.teil(ms.alu, bandX(0.0243, 0.0252, 0.0025), [-0.198, 0, 0]);
  s.fertig(gr);
  return gr;
}

/** Teile im Glas, die im Schema entfallen: Anodenrohr, Haltestäbe mit Keramikscheiben, Zuleitungen, Schrauben der Folienfassung */
export function innenteile(bs: Bausatz, kanoneX: number, fussOben: number): Group {
  const ms = materialSatz(bs), gr = new Group(), s = sammler(bs, "beugung-innen", []);
  const metall = ms.chrom;
  const keramik = ms.isolierung(0xe9e6dc);
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
  // zwei Haltestäbe vom Quetschfuß unter der Kanone entlang, auf ihnen Keramikscheiben
  for (const z of [-0.0062, 0.0062]) s.teil(metall, draht(v(fussOben - 0.004, -0.0105, z), v(kanoneX + 0.004, -0.0105, z), 0.0006));
  for (const x of [kanoneX - 0.012, kanoneX + 0.0035]) s.teil(keramik, kasten(0.0022, 0.0035, 0.018, 0.0008), [x, -0.0112, 0]);
  // Zuleitungen zur Wendel, gebogen
  for (const z of [-0.004, 0.004]) {
    const a = v(fussOben - 0.004, z > 0 ? 0.006 : -0.004, z * 1.8), b = v(kanoneX - 0.024, z > 0 ? 0.004 : -0.002, z);
    s.teil(metall, draht(a, b, 0.00045));
    s.teil(metall, draht(b, v(kanoneX - 0.014, 0, z * 0.3), 0.00045));
  }
  // Anodenrohr vor der Lochscheibe
  s.teil(metall, achsX([[0.0046, 0], [0.0058, 0], [0.0058, 0.011], [0.0064, 0.011], [0.0064, 0.0125], [0.0046, 0.0125], [0.0046, 0]], 20), [kanoneX + 0.0004, 0, 0]);
  // Folienfassung: drei Schrauben und eine Lasche zum Haltedraht
  for (let i = 0; i < 3; i++) {
    const w = (i / 3) * Math.PI * 2 + Math.PI / 2;
    s.teil(ms.messing, walze(0.0012, 0.0014, 8), [0.0022, 0.0128 * Math.sin(w), 0.0128 * Math.cos(w)], [0, 0, Math.PI / 2]);
  }
  s.teil(metall, kasten(0.0026, 0.003, 0.006, 0.0006), [0, -0.0133, 0]);
  s.fertig(gr);
  return gr;
}

/** Fassung der Folie: flacher, gedrehter Ring (auch im Schema) */
export const folienFassung = (bs: Bausatz): BufferGeometry => bs.geometrie("beugung-fassung", () => bandX(0.0118, 0.0144, 0.0032, 36));

/** Trägernetz mit Graphitschicht für die Folie */
export function folienBild(): CanvasTexture {
  const n = 128, c = Object.assign(document.createElement("canvas"), { width: n, height: n }), g = c.getContext("2d")!;
  g.fillStyle = "rgba(190,196,205,0.75)";
  g.fillRect(0, 0, n, n);
  g.strokeStyle = "#ffffff";
  g.lineWidth = 1.6;
  g.beginPath();
  for (let i = 4; i < n; i += 9) { g.moveTo(i, 0); g.lineTo(i, n); g.moveTo(0, i); g.lineTo(n, i); }
  g.stroke();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export interface NetzMasse {
  x: number;
  z: number;
  dreh: number;
  boden: number;
  b: number;
  h: number;
  t: number;
}

/** Hochspannungsnetzgerät mit Anzeigefenster, Drehknopf, Schalter, Kontrolllampe, Warnzeichen und Ausgangsbuchsen; die Anzeige selbst kommt von der Szene */
export function netzgeraet(bs: Bausatz, m: NetzMasse, anzeige: Mesh): Group {
  const gr = new Group();
  const { gruppe, vorn } = gehaeuse(bs, { breite: m.b, hoehe: m.h, tiefe: m.t, farbe: 0x44607c });
  gr.add(gruppe);
  const ay = m.h - 0.025;
  anzeige.position.set(0, ay, vorn + 0.0008);
  const rahmen = anzeigeRahmen(bs, 0.08, 0.03, 0.0025);
  rahmen.position.set(0, ay, vorn);
  gr.add(anzeige, rahmen);
  const knopf = drehknopf(bs, 0.0095);
  knopf.position.set(-0.038, 0.021, vorn);
  knopf.rotation.z = 0.7;
  gr.add(knopf);
  const schalter = kippschalter(bs, 0.008);
  schalter.gruppe.position.set(-0.015, 0.017, vorn);
  gr.add(schalter.gruppe);
  const lampe = new Mesh(bs.geometrie("beugung-lampe", () => new CircleGeometry(0.0025, 16)), bs.material("beugung-lampe", () => new MeshBasicMaterial({ color: 0xff5a3c })));
  lampe.position.set(-0.015, 0.033, vorn + 0.0006);
  gr.add(lampe);
  NETZ_BUCHSEN.forEach((lx, i) => {
    const b = buchse(bs, NETZ_FARBEN[i]!);
    b.position.set(lx, 0.019, vorn);
    gr.add(b);
  });
  // Warnzeichen Hochspannung
  const warnTex = bs.textur("beugung-warnung", () => {
    const c = Object.assign(document.createElement("canvas"), { width: 64, height: 58 }), g = c.getContext("2d")!;
    g.fillStyle = "#f4c21f"; g.strokeStyle = "#111111"; g.lineWidth = 5; g.lineJoin = "round";
    g.beginPath(); g.moveTo(32, 4); g.lineTo(61, 54); g.lineTo(3, 54); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#111111";
    g.beginPath(); g.moveTo(36, 17); g.lineTo(25, 36); g.lineTo(31, 36); g.lineTo(27, 50); g.lineTo(40, 30); g.lineTo(33, 30); g.closePath(); g.fill();
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  });
  const warn = new Mesh(bs.geometrie("beugung-warnflaeche", () => new PlaneGeometry(0.013, 0.012)), bs.material("beugung-warnung", () => new MeshBasicMaterial({ map: warnTex, color: 0xb8b8b8, transparent: true })));
  warn.position.set(0.037, m.h + 0.0005, -0.004);
  warn.rotation.x = -Math.PI / 2;
  gr.add(warn);
  gr.position.set(m.x, m.boden, m.z);
  gr.rotation.y = m.dreh;
  gr.add(standschatten(bs, m.b, m.t));
  return gr;
}

const NETZ_BUCHSEN = [0.004, 0.022, 0.04] as const;
const NETZ_FARBEN: readonly IsolierFarbe[] = ["schwarz", "schwarz", "rot"];

/** Drei Kabel von den Buchsen des Netzgeräts über den Tisch zur Rückseite der Röhrenfassung (fein unterteilt, damit die langen Bögen rund bleiben) */
export function netzKabel(bs: Bausatz, m: NetzMasse): Group {
  const ms = materialSatz(bs), gr = new Group();
  const vorn = m.t / 2 + Math.min(m.b, m.h, m.t) * 0.008;
  const c = Math.cos(m.dreh), sn = Math.sin(m.dreh);
  const welt = (lx: number, y: number, lz: number) => new Vector3(m.x + lx * c + lz * sn, m.boden + y, m.z - lx * sn + lz * c);
  const tisch = (x: number, z: number) => new Vector3(x, m.boden + 0.0017, z);
  const zAchse = new Vector3(0, 0, 1);
  NETZ_BUCHSEN.forEach((lx, i) => {
    // innen = näher am Netzgerät: Die Kabel liegen auf dem Tisch nebeneinander
    const farbe = NETZ_FARBEN[i]!, ziel = FASSUNG_Z[i]!, innen = 2 - i, ecke = m.b / 2 + 0.022 - innen * 0.006, bahn = 0.0405 + innen * 0.0045;
    const von = welt(lx, 0.019, vorn + 0.0066), nach = new Vector3(FASSUNG_RUECK - 0.0066, 0, ziel);
    const kurve = new CatmullRomCurve3([
      von,
      welt(lx + 0.004, 0.009, vorn + 0.022),
      welt(ecke, 0.0017, 0.008),
      tisch(-0.146 - innen * 0.003, bahn),
      tisch(-0.215, bahn),
      new Vector3(-0.266 - innen * 0.006, m.boden + 0.008, 0.032 - innen * 0.012),
      new Vector3(-0.282 - innen * 0.004, -0.06, ziel + 0.004),
      new Vector3(FASSUNG_RUECK - 0.028, -0.002, ziel),
      nach,
    ], false, "centripetal");
    gr.add(new Mesh(bs.geometrie(`beugung-kabel:${i}`, () => new TubeGeometry(kurve, bs.seg(110, 64), 0.0016, 8, false)), ms.isolierung(isolierfarbe(farbe))));
    const a = stecker(bs, farbe), b = stecker(bs, farbe);
    a.position.copy(von);
    a.quaternion.setFromUnitVectors(zAchse, kurve.getTangent(0).negate());
    b.position.copy(nach);
    b.quaternion.setFromUnitVectors(zAchse, kurve.getTangent(1));
    gr.add(a, b);
  });
  return gr;
}

/**
 * Griff des Magneten mit Stativ: Zapfen am Joch (Rückseite, −z), Aluhülse, glatter Kunststoffgriff mit zwei Mulden, darunter eine flache Klemme auf einem Stativfuß.
 * Koordinaten der Magnetgruppe (Ursprung auf der Röhrenachse), fährt mit dem Magneten mit.
 */
export function magnetGriff(bs: Bausatz, boden: number): Group {
  const ms = materialSatz(bs), gr = new Group(), s = sammler(bs, "beugung-griff", []);
  const quer: [number, number, number] = [Math.PI / 2, 0, 0];
  const klemmZ = -0.072;
  s.teil(ms.chrom, walze(0.0045, 0.012, 14), [0, 0, -0.037], quer);
  s.teil(ms.alu, walze(0.0085, 0.009, 24), [0, 0, -0.0455], quer);
  s.teil(ms.kunststoffSchwarz, drehkoerper([
    [0, 0], [0.0088, 0], [0.0095, 0.004], [0.0095, 0.009], [0.0084, 0.014], [0.0095, 0.019], [0.0095, 0.027], [0.0084, 0.032], [0.0095, 0.037], [0.0095, 0.049], [0.0075, 0.053], [0, 0.054],
  ], 24), [0, 0, -0.049], [-Math.PI / 2, 0, 0]);
  // Klemme aus zwei flachen Backen mit zwei Schrauben, Stange, runder Fuß
  for (const y of [-0.0132, 0.0128]) s.teil(ms.guss, kasten(0.03, 0.0075, 0.01, 0.0012), [0, y, klemmZ]);
  for (const x of [-0.0122, 0.0122]) {
    s.teil(ms.chrom, walze(0.0016, 0.034, 10), [x, 0.0004, klemmZ]);
    s.teil(ms.kunststoffSchwarz, walze(0.0032, 0.0035, 12), [x, 0.018, klemmZ]);
  }
  const h = -0.016 - (boden + 0.014);
  s.teil(ms.chrom, walze(0.0048, h, 16), [0, boden + 0.014 + h / 2, klemmZ]);
  s.teil(ms.guss, drehkoerper([[0, 0.001], [0.03, 0.001], [0.031, 0.007], [0.027, 0.011], [0.011, 0.015], [0.0085, 0.024], [0, 0.024]], 32), [0, boden, klemmZ]);
  s.fertig(gr);
  const schatten = standschatten(bs, 0.052, 0.052, boden);
  schatten.position.z = klemmZ;
  gr.add(schatten);
  return gr;
}

/** Kleinteile des Magneten innerhalb seiner Maße: blanke Polschuhe an den Innenflächen, Schrauben auf der Rückseite des Jochs. Beide Pole gleich (Umpolen tauscht nur die Farben) */
export function magnetTeile(bs: Bausatz, poleY: number): Group {
  const ms = materialSatz(bs), gr = new Group(), s = sammler(bs, "beugung-magnet", []);
  for (const oben of [-1, 1]) {
    s.teil(ms.alu, kasten(0.0403, 0.0026, 0.0403, 0.0006), [0, oben * (poleY - 0.008 + 0.0011), 0]);
    for (const [x, y] of [[-0.011, 0.005], [0.011, 0.005], [0, -0.007]] as const) {
      const ort: [number, number, number] = [x, oben * (poleY + y), -0.0327];
      s.teil(ms.chrom, walze(0.0033, 0.0018, 14), ort, [Math.PI / 2, 0, 0]);
      s.teil(ms.kunststoffSchwarz, walze(0.0015, 0.0006, 6), [ort[0], ort[1], -0.0338], [Math.PI / 2, 0, 0]);
    }
  }
  s.fertig(gr);
  return gr;
}
