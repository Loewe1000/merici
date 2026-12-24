// Geräte zum Schallversuch: Stimmgabel auf Resonanzkasten, Lautsprecher, Flöte, Geige, Papier, Hände, Mikrofon, Oszilloskop,
// Startklappe, Stab, Hammer, Wasserrinne, Lager der Stange und Thermometer. Maße in Metern, y nach oben, Tisch bei y = 0.
import {
  BoxGeometry, BufferGeometry, type CanvasTexture, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group,
  IcosahedronGeometry, Material, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Shape, ShapeGeometry, SphereGeometry,
  TorusGeometry, TubeGeometry, Vector3,
} from "three";
import { drehkoerper, rundQuader, verbinde, type Bausatz, type Profil } from "../ui/bausatz";
import { drehknopf, gehaeuse, schrauben } from "../ui/laborteile";
import { koernung, materialSatz, zufall } from "../ui/material";

/** sammelt Geometrien je Material und macht daraus je Material ein Mesh */
class Sammler {
  private readonly teile = new Map<Material, BufferGeometry[]>();
  dazu(mat: Material, ...geos: BufferGeometry[]): void {
    const l = this.teile.get(mat) ?? [];
    l.push(...geos);
    this.teile.set(mat, l);
  }
  gruppe(bs: Bausatz, schluessel: string): Group {
    const gr = new Group();
    let i = 0;
    for (const [mat, geos] of this.teile) gr.add(new Mesh(bs.geometrie(`ak:${schluessel}:${i++}`, () => verbinde(geos)), mat));
    return gr;
  }
}

const quader = (b: number, h: number, t: number, x = 0, y = 0, z = 0, r = 0.002) => rundQuader(b, h, t, r, 1).translate(x, y, z);
const zylY = (r: number, l: number, x = 0, y = 0, z = 0, seg = 16, r2 = r) => new CylinderGeometry(r, r2, l, seg).translate(x, y, z);
const zylX = (r: number, l: number, x = 0, y = 0, z = 0, seg = 16) => new CylinderGeometry(r, r, l, seg).rotateZ(Math.PI / 2).translate(x, y, z);
const zylZ = (r: number, l: number, x = 0, y = 0, z = 0, seg = 16) => new CylinderGeometry(r, r, l, seg).rotateX(Math.PI / 2).translate(x, y, z);
const kugel = (r: number, x = 0, y = 0, z = 0, seg = 16) => new SphereGeometry(r, seg, Math.round(seg * 0.7)).translate(x, y, z);
/** Drehteil mit Achse entlang +x */
const drehX = (profil: Profil, seg = 24, hart = true) => drehkoerper(profil, seg, { hart }).rotateZ(-Math.PI / 2);
/** Stab zwischen zwei Punkten */
function strecke(von: Vector3, nach: Vector3, r: number, seg = 10): BufferGeometry {
  const kurve = new CatmullRomCurve3([von, nach]);
  return new TubeGeometry(kurve, 1, r, seg, false);
}
const v = (x: number, y: number, z = 0) => new Vector3(x, y, z);

function leinwand(bs: Bausatz, schluessel: string, b: number, h: number, malen: (g: CanvasRenderingContext2D) => void, wdh = false): CanvasTexture {
  return bs.textur(schluessel, () => {
    const c = document.createElement("canvas");
    c.width = b; c.height = h;
    malen(c.getContext("2d")!);
    return materialSatz(bs).canvasTextur(c, { farbe: true, wiederholen: wdh });
  });
}

/** helles Nadelholz mit Maserung (Resonanzkasten, Klappe); die Kachel ist 12 cm groß */
export function klangholz(bs: Bausatz): MeshStandardMaterial {
  return bs.material("ak:klangholz", () => {
    const map = leinwand(bs, "ak:klangholz", 256, 256, (g) => {
      const z = zufall(53);
      g.fillStyle = "#c58f55"; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 70; i++) {
        const y = z() * 256;
        g.strokeStyle = `rgba(${90 + z() * 40},${48 + z() * 20},18,${0.12 + z() * 0.3})`; g.lineWidth = 0.6 + z() * 2.4;
        g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 5 * z(), 170, y - 5 * z(), 256, y); g.stroke();
      }
    }, true);
    map.repeat.set(8, 8);
    return new MeshStandardMaterial({ map, roughness: 0.38, metalness: 0 });
  });
}

// ------------------------------------------------------------------------------------------------ Schallquellen

/** Stimmgabel aus poliertem Stahl auf dem Resonanzkasten (offene Seite nach +x, zum Mikrofon), davor der Anschlaghammer */
export function stimmgabel(bs: Bausatz): Group {
  const ms = materialSatz(bs), holz = klangholz(bs), s = new Sammler();
  const b = 0.16, h = 0.05, t = 0.07, y0 = 0.005, w = 0.006;
  s.dazu(holz,
    quader(b, w, t, 0, y0 + h - w / 2), quader(b, w, t, 0, y0 + w / 2),
    quader(b, h - 2 * w, w, 0, y0 + h / 2, t / 2 - w / 2), quader(b, h - 2 * w, w, 0, y0 + h / 2, -t / 2 + w / 2),
    quader(w, h - 2 * w, t - 2 * w, -b / 2 + w / 2, y0 + h / 2));
  // Innenraum dunkel, damit die offene Seite als Öffnung zu sehen ist
  s.dazu(bs.material("ak:innen", () => new MeshStandardMaterial({ color: 0x3a2414, roughness: 0.9 })), quader(0.004, h - 2 * w, t - 2 * w, -b / 2 + 0.03, y0 + h / 2));
  s.dazu(ms.gummi, quader(0.018, y0, t, -b / 2 + 0.025, y0 / 2), quader(0.018, y0, t, b / 2 - 0.025, y0 / 2));
  const oben = y0 + h;
  s.dazu(ms.messing, drehkoerper([[0.014, oben], [0.014, oben + 0.004], [0.009, oben + 0.006], [0.0075, oben + 0.016], [0.0055, oben + 0.018], [0, oben + 0.018]], 24));
  // Gabel: Stiel, U-Bogen und zwei runde Zinken
  const r = 0.0048, x = 0.013, bogenY = 0.106;
  s.dazu(ms.chrom,
    zylY(0.0052, bogenY - x - (oben + 0.014), 0, (bogenY - x + oben + 0.014) / 2),
    new TorusGeometry(x, r, 14, 24, Math.PI).rotateZ(Math.PI).translate(0, bogenY, 0),
    zylY(r, 0.114, -x, bogenY + 0.057), zylY(r, 0.114, x, bogenY + 0.057),
    kugel(r, -x, bogenY + 0.114), kugel(r, x, bogenY + 0.114),
    zylY(0.0068, 0.008, 0, bogenY - x - 0.004));
  // Anschlaghammer liegt vor dem Kasten
  s.dazu(holz, zylX(0.0042, 0.1, -0.01, 0.0095, 0.062));
  s.dazu(ms.gummi, drehX([[0, 0.04], [0.008, 0.042], [0.0095, 0.052], [0.008, 0.062], [0, 0.064]], 20, false).translate(0, 0.0095, 0.062));
  return s.gruppe(bs, "gabel");
}

/** Lautsprecherbox mit Membran nach +x (zum Mikrofon); Anschlüsse vorn an der Seite zum Betrachter */
export function lautsprecher(bs: Bausatz): { gruppe: Group; buchsen: { rot: Vector3; schwarz: Vector3 } } {
  const ms = materialSatz(bs), s = new Sammler(), x = 0.04;
  s.dazu(ms.blech(0x2f3440), rundQuader(0.09, 0.124, 0.08, 0.008, 3).translate(x, 0.068, 0));
  s.dazu(ms.gummi, ...[-1, 1].flatMap((a) => [-1, 1].map((c) => zylY(0.007, 0.007, x + a * 0.032, 0.0035, c * 0.027))));
  s.dazu(ms.alu,
    new TorusGeometry(0.035, 0.0035, 10, 40).rotateY(Math.PI / 2).translate(x + 0.046, 0.068, 0),
    drehX([[0.008, 0], [0.0075, 0.003], [0.004, 0.006], [0, 0.0068]], 24, false).translate(x + 0.046, 0.068, 0));
  s.dazu(ms.kunststoffGrau, drehX([[0.033, 0.0005], [0.022, 0.0012], [0.012, 0.0028], [0.008, 0.0042]], 32, false).translate(x + 0.045, 0.068, 0));
  s.dazu(ms.gummi, new TorusGeometry(0.029, 0.0032, 8, 36).rotateY(Math.PI / 2).translate(x + 0.0455, 0.068, 0));
  s.dazu(ms.chrom, ...[-1, 1].flatMap((a) => [-1, 1].map((c) => zylX(0.003, 0.003, x + 0.0455, 0.068 + a * 0.043, c * 0.028, 10))));
  s.dazu(ms.kunststoffSchwarz, quader(0.056, 0.026, 0.004, x, 0.03, 0.041));
  const gruppe = s.gruppe(bs, "box");
  const buchsen = { rot: v(x - 0.012, 0.03, 0.043), schwarz: v(x + 0.012, 0.03, 0.043) };
  const ring = (farbe: number) => new Mesh(bs.geometrie("ak:klemme", () => drehkoerper([[0.0065, 0], [0.0065, 0.005], [0.0048, 0.0064], [0.0025, 0.0064], [0.0025, 0.002], [0, 0.002]], 20).rotateX(Math.PI / 2)), ms.isolierung(farbe));
  const rot = ring(0xc4271f), schwarz = ring(0x17181b);
  rot.position.copy(buchsen.rot); schwarz.position.copy(buchsen.schwarz);
  gruppe.add(rot, schwarz);
  return { gruppe, buchsen: { rot: buchsen.rot.clone().setZ(0.0485), schwarz: buchsen.schwarz.clone().setZ(0.0485) } };
}

/** Blockflöte aus dunklem Holz mit Elfenbeinringen auf einem Halter; Mundstück links, Grifflöcher nach oben vorn */
export function floete(bs: Bausatz, hoehe: number): Group {
  const ms = materialSatz(bs), s = new Sammler(), dreh = new Sammler();
  const holz = bs.material("ak:floete", () => koernung(new MeshStandardMaterial({ color: 0x8a4a20, roughness: 0.3 }), { groesse: 0.004, ton: 0.18 }));
  const hell = bs.material("ak:elfenbein", () => new MeshStandardMaterial({ color: 0xece2c6, roughness: 0.35 }));
  // Profil entlang der Flöte: Schnabel, Kopf, Mittelstück, Fuß mit Schallbecher
  dreh.dazu(holz, drehX([[0, -0.12], [0.0062, -0.12], [0.0095, -0.104], [0.0128, -0.09], [0.0132, -0.072], [0.013, 0.09], [0.0118, 0.097], [0.0116, 0.103], [0.0165, 0.12], [0.011, 0.12], [0.009, 0.108]], 28, false));
  for (const x of [-0.07, 0.092]) dreh.dazu(hell, drehX([[0.013, -0.006], [0.0158, -0.004], [0.0158, 0.004], [0.013, 0.006]], 28).translate(x, 0, 0));
  dreh.dazu(hell, drehX([[0.0158, 0.117], [0.0172, 0.119], [0.0165, 0.121], [0.011, 0.121]], 28));
  dreh.dazu(ms.gummi,
    quader(0.011, 0.002, 0.011, -0.088, 0.0126, 0, 0.0008),
    ...[0, 1, 2, 3, 4, 5].map((i) => zylY(i > 3 ? 0.0036 : 0.0043, 0.0012, -0.05 + i * 0.025, 0.01295, 0, 14)));
  const floete = dreh.gruppe(bs, "floete");
  floete.position.set(-0.02, hoehe, 0);
  floete.rotation.x = 0.5;
  // Halter: Fuß, Stange und Gabel unter dem Rohr
  for (const x of [-0.07, 0.035]) {
    s.dazu(ms.chrom, zylY(0.0035, hoehe - 0.024, x, (hoehe - 0.024) / 2 + 0.006));
    s.dazu(ms.guss, drehkoerper([[0.026, 0], [0.027, 0.004], [0.022, 0.009], [0.006, 0.012], [0.005, 0.02], [0, 0.02]], 24).translate(x, 0, 0));
    s.dazu(ms.kunststoffSchwarz, new TorusGeometry(0.0155, 0.003, 8, 24, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2).translate(x, hoehe, 0), zylY(0.0055, 0.008, x, hoehe - 0.019, 0));
  }
  const gr = s.gruppe(bs, "floetenhalter");
  gr.add(floete);
  return gr;
}

/** Umriss des Geigenkorpus, unten bei y = 0,018 */
function geigenUmriss(): Shape {
  const f = new Shape(), y = 0.018;
  f.moveTo(0, y);
  f.bezierCurveTo(0.04, y, 0.06, y + 0.012, 0.06, y + 0.043);
  f.bezierCurveTo(0.06, y + 0.062, 0.052, y + 0.068, 0.045, y + 0.074);
  f.bezierCurveTo(0.03, y + 0.086, 0.028, y + 0.108, 0.046, y + 0.116);
  f.bezierCurveTo(0.054, y + 0.126, 0.049, y + 0.172, 0, y + 0.174);
  f.bezierCurveTo(-0.049, y + 0.172, -0.054, y + 0.126, -0.046, y + 0.116);
  f.bezierCurveTo(-0.028, y + 0.108, -0.03, y + 0.086, -0.045, y + 0.074);
  f.bezierCurveTo(-0.052, y + 0.068, -0.06, y + 0.062, -0.06, y + 0.043);
  f.bezierCurveTo(-0.06, y + 0.012, -0.04, y, 0, y);
  return f;
}

/** Geige im Ständer: gewölbter Korpus mit F-Löchern, Griffbrett, Steg, Saitenhalter, Schnecke und Wirbeln */
export function geige(bs: Bausatz): Group {
  const ms = materialSatz(bs), s = new Sammler();
  const lack = bs.material("ak:geige", () => koernung(new MeshStandardMaterial({ color: 0x8e3510, roughness: 0.22 }), { groesse: 0.02, ton: 0.12, rau: 0.05 }));
  const ebenholz = bs.material("ak:ebenholz", () => new MeshStandardMaterial({ color: 0x17110e, roughness: 0.3 }));
  const ahorn = bs.material("ak:ahorn", () => new MeshStandardMaterial({ color: 0xd9ad6c, roughness: 0.5 }));
  s.dazu(lack, new ExtrudeGeometry(geigenUmriss(), { depth: 0.024, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.0025, bevelOffset: -0.0015, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -0.012));
  // Decke: Lack mit Maserung, Randeinlage und F-Löchern
  const decke = new ShapeGeometry(geigenUmriss(), 14);
  const uv = decke.getAttribute("uv")!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 0.064) / 0.128, (uv.getY(i) - 0.014) / 0.182);
  const tex = leinwand(bs, "ak:geigendecke", 256, 364, (g) => {
    const px = (x: number) => (x + 0.064) * 2000, py = (y: number) => 364 - (y - 0.014) * 2000;
    const ver = g.createRadialGradient(128, 190, 20, 128, 190, 190);
    ver.addColorStop(0, "#c9661f"); ver.addColorStop(0.6, "#9c3f12"); ver.addColorStop(1, "#5a1f08");
    g.fillStyle = ver; g.fillRect(0, 0, 256, 364);
    g.strokeStyle = "rgba(60,20,4,0.22)";
    for (let x = 4; x < 256; x += 7) { g.lineWidth = 1 + (x % 3); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 364); g.stroke(); }
    // Randeinlage
    g.save(); g.translate(128, py(0.105)); g.scale(0.93, 0.95); g.translate(-128, -py(0.105));
    g.strokeStyle = "#2a0f04"; g.lineWidth = 2.5; g.beginPath();
    geigenUmriss().getPoints(14).forEach((p, i) => (i ? g.lineTo(px(p.x), py(p.y)) : g.moveTo(px(p.x), py(p.y))));
    g.closePath(); g.stroke(); g.restore();
    // F-Löcher
    g.strokeStyle = g.fillStyle = "#120603"; g.lineCap = "round";
    for (const m of [-1, 1]) {
      g.lineWidth = 4.5; g.beginPath();
      g.moveTo(px(m * 0.017), py(0.114));
      g.bezierCurveTo(px(m * 0.011), py(0.122), px(m * 0.02), py(0.098), px(m * 0.024), py(0.09));
      g.bezierCurveTo(px(m * 0.028), py(0.08), px(m * 0.036), py(0.066), px(m * 0.032), py(0.075));
      g.stroke();
      for (const [x, y] of [[0.017, 0.114], [0.032, 0.073]] as const) { g.beginPath(); g.arc(px(m * x), py(y), 5.5, 0, 7); g.fill(); }
      g.lineWidth = 2; g.beginPath(); g.moveTo(px(m * 0.018), py(0.094)); g.lineTo(px(m * 0.029), py(0.094)); g.stroke();
    }
  });
  s.dazu(bs.material("ak:deckenmat", () => new MeshStandardMaterial({ map: tex, roughness: 0.24 })), decke.translate(0, 0, 0.0164));
  // Hals, Wirbelkasten, Schnecke
  s.dazu(lack, quader(0.017, 0.085, 0.015, 0, 0.228, 0.014, 0.005), quader(0.016, 0.03, 0.017, 0, 0.283, 0.012, 0.004),
    new TorusGeometry(0.0075, 0.0045, 10, 24).rotateY(Math.PI / 2).translate(0, 0.304, 0.012), zylX(0.006, 0.014, 0, 0.304, 0.012));
  s.dazu(ebenholz,
    quader(0.02, 0.14, 0.006, 0, 0.19, 0.0245, 0.002), // Griffbrett
    quader(0.022, 0.004, 0.009, 0, 0.262, 0.0255, 0.001), // Obersattel
    new CylinderGeometry(0.014, 0.006, 0.046, 4).rotateY(Math.PI / 4).scale(1, 1, 0.22).translate(0, 0.05, 0.0235), // Saitenhalter
    kugel(0.004, 0, 0.0185, 0.012),
    ...[0.274, 0.29].flatMap((y) => [-1, 1].flatMap((m) => [zylX(0.0022, 0.016, m * 0.014, y, 0.012, 10), kugel(0.0045, m * 0.023, y, 0.012, 12)])));
  // Kinnhalter: flacher, gebogener Bügel am unteren Rand links neben dem Saitenhalter, mit zwei Metallklammern
  const buegel = [v(-0.044, 0.03, 0.02), v(-0.032, 0.022, 0.024), v(-0.015, 0.0215, 0.022)];
  s.dazu(ebenholz, new TubeGeometry(new CatmullRomCurve3(buegel), 16, 0.0036, 8, false), ...[buegel[0]!, buegel[2]!].map((p) => kugel(0.0036, p.x, p.y, p.z, 10)));
  s.dazu(ms.chrom, ...[-0.035, -0.022].map((x) => quader(0.0028, 0.009, 0.012, x, 0.0205, 0.016, 0.0008)));
  s.dazu(ahorn, quader(0.03, 0.004, 0.012, 0, 0.087, 0.023, 0.001), quader(0.022, 0.003, 0.005, 0, 0.087, 0.03, 0.001));
  for (let i = 0; i < 4; i++) {
    const a = -0.0075 + 0.005 * i, x = -0.006 + 0.004 * i;
    s.dazu(ms.chrom, strecke(v(a * 0.8, 0.068, 0.027), v(a, 0.087, 0.0335), 0.00055, 5), strecke(v(a, 0.087, 0.0335), v(x, 0.263, 0.0305), 0.00055, 5), strecke(v(x, 0.263, 0.0305), v(x * 1.6, 0.281, 0.022), 0.00055, 5));
  }
  // Ständer: zwei Füße, zwei gepolsterte Arme unter dem Korpus, Stange mit Gabel am Hals
  s.dazu(ms.guss, strecke(v(-0.06, 0.004, 0.03), v(0, 0.012, -0.03), 0.0045), strecke(v(0.06, 0.004, 0.03), v(0, 0.012, -0.03), 0.0045),
    strecke(v(0, 0.004, -0.075), v(0, 0.012, -0.03), 0.0045), zylY(0.004, 0.22, 0, 0.12, -0.03), strecke(v(0, 0.02, -0.03), v(-0.03, 0.02, 0.008), 0.004), strecke(v(0, 0.02, -0.03), v(0.03, 0.02, 0.008), 0.004));
  s.dazu(ms.gummi, kugel(0.006, -0.03, 0.021, 0.008), kugel(0.006, 0.03, 0.021, 0.008), kugel(0.0055, -0.06, 0.0055, 0.03), kugel(0.0055, 0.06, 0.0055, 0.03), kugel(0.0055, 0, 0.0055, -0.075),
    new TorusGeometry(0.0125, 0.0035, 8, 24, Math.PI * 1.3).rotateX(Math.PI / 2).rotateY(Math.PI * 0.85).translate(0, 0.228, 0.01),
    strecke(v(0, 0.228, -0.03), v(0, 0.228, -0.002), 0.004));
  return s.gruppe(bs, "geige");
}

/** zerknülltes Blatt Papier (unregelmäßiger Ball) neben einem halb zerknitterten Bogen */
export function papier(bs: Bausatz): Group {
  // liniertes Blatt, damit man es als Papier erkennt
  const linien = leinwand(bs, "ak:linien", 256, 192, (g) => {
    g.fillStyle = "#f3f1e8"; g.fillRect(0, 0, 256, 192);
    g.strokeStyle = "rgba(60,110,190,0.55)"; g.lineWidth = 2;
    for (let y = 30; y < 192; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    g.strokeStyle = "rgba(200,60,60,0.6)"; g.beginPath(); g.moveTo(34, 0); g.lineTo(34, 192); g.stroke();
  }, true);
  const mat = bs.material("ak:papiermat", () => new MeshStandardMaterial({ map: linien, roughness: 0.92, flatShading: true }));
  const ball = new IcosahedronGeometry(0.048, 4);
  const p = ball.getAttribute("position")!, a = new Vector3();
  // Falten: Verschiebung aus der Richtung, damit gemeinsame Ecken zusammenbleiben
  const z = zufall(67), falten = Array.from({ length: 22 }, () => [new Vector3(z() - 0.5, z() - 0.5, z() - 0.5).normalize(), 0.5 + z()] as const);
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i).normalize();
    let naechste = -1, zweite = -1;
    for (const [r, st] of falten) { const d = a.dot(r) * (0.9 + 0.1 * st); if (d > naechste) { zweite = naechste; naechste = d; } else if (d > zweite) zweite = d; }
    const r = 0.036 + Math.min(0.016, (naechste - zweite) * 0.07) + 0.002 * Math.sin(31 * a.x + 17 * a.y) * Math.sin(23 * a.z);
    p.setXYZ(i, a.x * r, a.y * r, a.z * r);
  }
  ball.computeVertexNormals();
  const bogen = new PlaneGeometry(0.13, 0.095, 9, 7).rotateX(-Math.PI / 2);
  const q = bogen.getAttribute("position")!, w = zufall(71);
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), zz = q.getZ(i);
    q.setY(i, 0.003 + w() * 0.009 + Math.abs(Math.sin(38 * x + 21 * zz)) * 0.01);
    q.setXYZ(i, x + (w() - 0.5) * 0.006, q.getY(i), zz + (w() - 0.5) * 0.006);
  }
  bogen.computeVertexNormals();
  const gr = new Group();
  const b = new Mesh(bs.geometrie("ak:papier", () => ball), mat);
  b.position.set(0, 0.043, 0);
  const n = new Mesh(bs.geometrie("ak:bogen", () => bogen), mat);
  n.position.set(-0.04, 0, 0.075);
  n.rotation.y = 0.35;
  gr.add(b, n);
  return gr;
}

/** Umriss einer flachen Hand von der Seite: x nach vorn (später z), y zu den Fingerspitzen */
function handUmriss(): Shape {
  const f = new Shape();
  f.moveTo(-0.016, -0.004);
  f.bezierCurveTo(-0.025, 0.012, -0.03, 0.035, -0.029, 0.056);
  // kleiner Finger, Ringfinger, Mittelfinger, Zeigefinger mit Kerben dazwischen
  for (const [x0, x1, spitze, kerbe] of [[-0.029, -0.017, 0.092, 0.063], [-0.017, -0.003, 0.104, 0.066], [-0.003, 0.011, 0.11, 0.066], [0.011, 0.025, 0.101, 0.05]] as const) {
    f.lineTo(x0 + 0.0005, spitze - 0.007);
    f.bezierCurveTo(x0 + 0.001, spitze + 0.002, x1 - 0.001, spitze + 0.002, x1 - 0.0005, spitze - 0.007);
    f.lineTo(x1, kerbe);
  }
  // Daumen, nach vorn abgespreizt
  f.bezierCurveTo(0.028, 0.048, 0.031, 0.056, 0.036, 0.07);
  f.bezierCurveTo(0.04, 0.08, 0.052, 0.077, 0.049, 0.064);
  f.bezierCurveTo(0.045, 0.044, 0.038, 0.022, 0.026, 0.012);
  f.bezierCurveTo(0.02, 0.006, 0.017, 0.001, 0.016, -0.004);
  f.closePath();
  return f;
}

/** zwei Hände beim Klatschen mit kurzen Ärmeln, die hinten auf dem Tisch aufliegen; schräg gedreht, damit man die Handform sieht */
export function haende(bs: Bausatz): Group {
  const haut = bs.material("ak:haut", () => koernung(new MeshStandardMaterial({ color: 0xd9a078, roughness: 0.62 }), { groesse: 0.008, ton: 0.05 }));
  const aermel = bs.material("ak:aermel", () => koernung(new MeshStandardMaterial({ color: 0x3f5f86, roughness: 0.9 }), { groesse: 0.003, ton: 0.2 }));
  const hemd = bs.material("ak:hemd", () => new MeshStandardMaterial({ color: 0xdfe3ea, roughness: 0.8 }));
  /** rundes, sich verjüngendes Stück zwischen zwei Punkten */
  const glied = (von: Vector3, nach: Vector3, r0: number, r1: number) => {
    const d = nach.clone().sub(von), g = new CylinderGeometry(r1, r0, d.length(), 18);
    g.applyQuaternion(new Mesh().quaternion.setFromUnitVectors(v(0, 1), d.clone().normalize()));
    return g.translate(von.x + d.x / 2, von.y + d.y / 2, von.z + d.z / 2);
  };
  const gr = new Group();
  for (const m of [-1, 1]) {
    const s = new Sammler();
    s.dazu(haut, new ExtrudeGeometry(handUmriss(), { depth: 0.006, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.004, bevelOffset: -0.0035, bevelSegments: 4, curveSegments: 8 })
      .translate(0, 0, -0.003).rotateY(-Math.PI / 2));
    // Handgelenk in einem Zug, Manschette und kurzer Ärmel; der flach abgeschnittene Ärmel liegt hinten auf dem Tisch auf
    const bund = v(m * 0.004, -0.036, -0.048), naht = v(m * 0.01, -0.047, -0.075), ende = v(m * 0.028, -0.064, -0.13);
    s.dazu(haut, glied(v(m * 0.003, -0.033, -0.042), v(0, 0.008, -0.002), 0.0155, 0.0132).scale(0.85, 1, 1));
    s.dazu(hemd, glied(naht, bund, 0.02, 0.0188));
    s.dazu(aermel, glied(ende, naht, 0.025, 0.022));
    const hand = s.gruppe(bs, `hand${m}`);
    hand.position.set(m * 0.02, 0.085, 0);
    hand.rotation.z = m * 0.08;
    gr.add(hand);
  }
  gr.rotation.y = 1.05;
  return gr;
}

// ------------------------------------------------------------------------------------------------ Mikrofon und Oszilloskop

/** Mikrofon mit Gitterkorb auf Stativ; die Kapsel liegt bei (0, hoehe, 0), das Kabel endet hinten bei x = 0,112. `hinten`: Fuß hinter dem Aufbau, Halter von oben */
export function mikrofon(bs: Bausatz, hoehe: number, hinten = false): Group {
  const ms = materialSatz(bs), s = new Sammler(), art = hinten ? "mh" : "mv";
  const lack = ms.blech(0x2b2f36);
  const innen = bs.material("ak:mikroinnen", () => new MeshStandardMaterial({ color: 0x20232a, roughness: 0.95 }));
  s.dazu(innen, kugel(0.0112, 0, hoehe, 0, 20));
  // Gitterkorb: Längs- und Querdrähte
  for (let i = 0; i < 7; i++) s.dazu(ms.chrom, new TorusGeometry(0.0138, 0.0006, 4, 28).rotateX((i * Math.PI) / 7).translate(0, hoehe, 0));
  for (const x of [-0.009, -0.0045, 0.0045, 0.009]) s.dazu(ms.chrom, new TorusGeometry(Math.sqrt(0.0138 ** 2 - x * x), 0.0006, 4, 28).rotateY(Math.PI / 2).translate(x, hoehe, 0));
  s.dazu(ms.chrom, new TorusGeometry(0.0139, 0.0015, 6, 32).rotateY(Math.PI / 2).translate(0, hoehe, 0),
    drehX([[0.0112, 0.009], [0.0122, 0.011], [0.0122, 0.016], [0.011, 0.018]], 24).translate(0, hoehe, 0),
    drehX([[0.0092, 0.096], [0.0095, 0.098], [0.0095, 0.108], [0.007, 0.11], [0.004, 0.11]], 24).translate(0, hoehe, 0));
  s.dazu(lack, drehX([[0.011, 0.018], [0.0105, 0.04], [0.0088, 0.096]], 28, false).translate(0, hoehe, 0));
  // Klemme am Griff und Stativ
  s.dazu(ms.kunststoffSchwarz, drehX([[0.0102, -0.011], [0.0128, -0.009], [0.0128, 0.009], [0.0102, 0.011]], 24).translate(0.072, hoehe, 0));
  if (!hinten) s.dazu(ms.kunststoffSchwarz, zylY(0.0058, 0.014, 0.075, hoehe - 0.016));
  const zf = hinten ? -0.095 : 0;
  const fuss = drehkoerper([[0.028, 0.002], [0.029, 0.006], [0.026, 0.01], [0.009, 0.013], [0.0065, 0.022], [0, 0.022]], 28).translate(0.075, 0, zf);
  s.dazu(ms.guss, fuss);
  s.dazu(ms.gummi, zylY(0.026, 0.003, 0.075, 0.0015, zf, 24));
  if (!hinten) s.dazu(ms.chrom, zylY(0.004, hoehe - 0.037, 0.075, (hoehe - 0.037) / 2 + 0.018));
  else {
    const oben = hoehe + 0.095;
    s.dazu(ms.chrom, zylY(0.004, oben - 0.012, 0.075, (oben - 0.012) / 2 + 0.018, zf), zylZ(0.0035, -zf + 0.012, 0.075, oben, zf / 2), zylY(0.0035, oben - hoehe + 0.012, 0.075, (oben + hoehe - 0.024) / 2 + 0.006));
    s.dazu(ms.guss, quader(0.016, 0.016, 0.016, 0.075, oben, zf), quader(0.012, 0.012, 0.012, 0.075, oben, 0));
    s.dazu(ms.kunststoffSchwarz, zylX(0.005, 0.012, 0.089, oben, zf, 12));
  }
  return s.gruppe(bs, art);
}

/** Oszilloskop mit Rahmen um den Schirm, Drehknöpfen mit Teilung, BNC-Buchsen, Netzschalter und Tragegriff */
export function oszilloskop(bs: Bausatz, schirm: Mesh): { gruppe: Group; buchse: Vector3 } {
  const ms = materialSatz(bs), gruppe = new Group();
  const { gruppe: kasten, vorn } = gehaeuse(bs, { breite: 0.26, hoehe: 0.17, tiefe: 0.12, farbe: 0x44536a, griff: true });
  gruppe.add(kasten);
  const s = new Sammler(), sx = -0.033, sy = 0.09, k = 0.0045;
  s.dazu(ms.kunststoffSchwarz,
    quader(0.17 + 2 * k, k, 0.004, sx, sy + 0.064 + k / 2, vorn + 0.002, 0.001), quader(0.17 + 2 * k, k, 0.004, sx, sy - 0.064 - k / 2, vorn + 0.002, 0.001),
    quader(k, 0.128, 0.004, sx - 0.085 - k / 2, sy, vorn + 0.002, 0.001), quader(k, 0.128, 0.004, sx + 0.085 + k / 2, sy, vorn + 0.002, 0.001));
  const bnc: [number, number][] = [[0.074, 0.033], [0.104, 0.033]];
  for (const [x, y] of bnc) {
    s.dazu(ms.chrom, drehkoerper([[0.0085, 0], [0.0085, 0.0025], [0.0052, 0.003], [0.0052, 0.011], [0.0038, 0.011], [0.0038, 0.004]], 20).rotateX(Math.PI / 2).translate(x, y, vorn),
      zylX(0.0012, 0.013, x, y, vorn + 0.007, 6));
    s.dazu(ms.kunststoffGrau, zylZ(0.0038, 0.002, x, y, vorn + 0.005), zylZ(0.001, 0.004, x, y, vorn + 0.008, 8));
  }
  gruppe.add(s.gruppe(bs, "oszi"));
  // Teilungen um die Knöpfe
  const b = 0.064, h = 0.14, mx = 0.089, my = 0.089;
  const tex = leinwand(bs, "ak:front", 256, 560, (g) => {
    const px = (x: number) => (x - mx + b / 2) * 4000, py = (y: number) => (my + h / 2 - y) * 4000;
    g.strokeStyle = "#2c333d"; g.lineCap = "round";
    const teilung = (x: number, y: number, r: number, n: number) => {
      for (let i = 0; i <= n; i++) {
        const w = Math.PI * (0.75 + (1.5 * i) / n), c = Math.cos(w), d = Math.sin(w);
        g.lineWidth = 3; g.beginPath(); g.moveTo(px(x) + c * r * 4000 * 1.28, py(y) + d * r * 4000 * 1.28); g.lineTo(px(x) + c * r * 4000 * 1.55, py(y) + d * r * 4000 * 1.55); g.stroke();
      }
    };
    teilung(0.089, 0.133, 0.011, 9); teilung(0.089, 0.097, 0.011, 9); teilung(0.074, 0.066, 0.0068, 6); teilung(0.104, 0.066, 0.0068, 6);
    g.lineWidth = 2.5; g.strokeStyle = "rgba(44,51,61,0.55)";
    for (const y of [0.115, 0.08, 0.05]) { g.beginPath(); g.moveTo(8, py(y)); g.lineTo(248, py(y)); g.stroke(); }
  });
  const front = new Mesh(bs.geometrie("ak:frontflaeche", () => new PlaneGeometry(b, h)), bs.material("ak:frontmat", () => new MeshBasicMaterial({ map: tex, transparent: true })));
  front.position.set(mx, my, vorn + 0.0003);
  gruppe.add(front);
  for (const [x, y, r, w] of [[0.089, 0.133, 0.011, -0.8], [0.089, 0.097, 0.011, 0.5], [0.074, 0.066, 0.0068, 1.2], [0.104, 0.066, 0.0068, -1.4]] as const) {
    const knopf = drehknopf(bs, r);
    knopf.position.set(x, y, vorn);
    knopf.rotation.z = w;
    gruppe.add(knopf);
  }
  const led = new Mesh(bs.geometrie("ak:led", () => new SphereGeometry(0.0028, 10, 8)), bs.material("ak:ledmat", () => new MeshBasicMaterial({ color: 0x5dff9a })));
  led.position.set(0.114, 0.152, vorn + 0.001);
  schirm.position.set(sx, sy, vorn + 0.0007);
  gruppe.add(led, schirm);
  return { gruppe, buchse: v(bnc[0]![0], bnc[0]![1], vorn + 0.011) };
}

/** BNC-Stecker mit Knickschutz: sitzt bei z = 0 auf der Buchse, Kabelende bei z = 0,028 */
export function bncStecker(bs: Bausatz): Group {
  const ms = materialSatz(bs), s = new Sammler();
  s.dazu(ms.chrom, drehkoerper([[0.0062, -0.007], [0.0072, -0.006], [0.0072, 0.005], [0.0055, 0.006], [0.0055, 0.012], [0.0045, 0.013]], 20).rotateX(Math.PI / 2));
  s.dazu(ms.gummi, drehkoerper([[0.005, 0.012], [0.0048, 0.018], [0.0022, 0.029], [0, 0.029]], 16).rotateX(Math.PI / 2));
  return s.gruppe(bs, "bnc");
}

// ------------------------------------------------------------------------------------------------ Laufzeit

/** Startklappe: zwei Bretter mit Messingscharnier, oberes Brett mit Griff; Scharnier rechts */
export function startklappe(bs: Bausatz): Group {
  const ms = materialSatz(bs), holz = klangholz(bs), gr = new Group();
  const unten = new Sammler(), oben = new Sammler();
  unten.dazu(holz, quader(0.17, 0.016, 0.06, 0, 0.008, 0, 0.003));
  unten.dazu(ms.messing, quader(0.022, 0.0016, 0.05, 0.066, 0.0166, 0, 0.0006), ...[-0.02, 0, 0.02].map((z) => zylZ(0.0058, 0.012, 0.078, 0.0185, z)));
  // Deckel: Ursprung auf der Scharnierachse, der Lappen reicht bis an die Rollen
  oben.dazu(holz, quader(0.152, 0.012, 0.06, -0.085));
  oben.dazu(ms.messing, quader(0.033, 0.0016, 0.05, -0.0155, 0.0064, 0, 0.0006));
  oben.dazu(ms.kunststoffSchwarz, drehkoerper([[0.006, 0.006], [0.0045, 0.012], [0.0095, 0.019], [0.008, 0.025], [0, 0.027]], 20, { hart: false }).translate(-0.136, 0, 0));
  const deckel = oben.gruppe(bs, "deckel");
  deckel.position.set(0.078, 0.0185, 0);
  deckel.rotation.z = -0.42;
  gr.add(unten.gruppe(bs, "klappe"), deckel,
    schrauben(bs, "ak:scharnier", [-0.016, 0.016].map((z) => [0.062, 0.0174, z] as const), 0.0032, "y"));
  return gr;
}

/** Metallstab im Wasser, von einem Stativ hinter der Rinne gehalten; Ursprung unter dem Stab auf dem Tisch */
export function stabHalter(bs: Bausatz): Group {
  const ms = materialSatz(bs), s = new Sammler(), z = -0.095, y = 0.198;
  s.dazu(ms.chrom, zylY(0.007, 0.17, 0, 0.14), zylY(0.0045, y, 0, y / 2 + 0.012, z), zylZ(0.004, -z, 0, y, z / 2));
  s.dazu(ms.guss, drehkoerper([[0.032, 0.002], [0.033, 0.007], [0.028, 0.012], [0.01, 0.016], [0.007, 0.026], [0, 0.026]], 28).translate(0, 0, z), quader(0.018, 0.02, 0.018, 0, y, z), quader(0.022, 0.014, 0.022, 0, y, 0));
  s.dazu(ms.kunststoffSchwarz, zylX(0.0055, 0.014, 0.017, y, 0, 12), zylX(0.0055, 0.014, -0.015, y, z, 12));
  s.dazu(ms.gummi, zylY(0.03, 0.003, 0, 0.0015, z, 24));
  return s.gruppe(bs, "stabhalter");
}

/** Hammer mit Stahlkopf (senkrecht) und Holzstiel nach links oben; Ursprung in der Kopfmitte */
export function hammer(bs: Bausatz): Group {
  const ms = materialSatz(bs), s = new Sammler();
  s.dazu(ms.guss, drehkoerper([[0, -0.0225], [0.0115, -0.0225], [0.014, -0.019], [0.014, -0.01], [0.0118, -0.006], [0.0118, 0.012], [0.009, 0.0225], [0, 0.0225]], 24));
  const d = v(-0.88, 0.48);
  s.dazu(klangholz(bs), strecke(v(0, 0.002), d.clone().multiplyScalar(0.102), 0.0048, 12));
  s.dazu(ms.gummi, strecke(d.clone().multiplyScalar(0.062), d.clone().multiplyScalar(0.104), 0.0066, 12), kugel(0.0066, d.x * 0.104, d.y * 0.104));
  return s.gruppe(bs, "hammer");
}

/** Wasserrinne aus Glas mit Metallrahmen; `setEnden` streckt sie und setzt Stirnwände und Auflagen an die Enden */
export function wasserrinne(bs: Bausatz): { gruppe: Group; setEnden(links: number, rechts: number): void } {
  const ms = materialSatz(bs), gruppe = new Group(), lang = new Group();
  const wasser = new Mesh(bs.geometrie("ak:wasser", () => new BoxGeometry(1, 0.082, 0.092)), bs.material("ak:wassermat", () => new MeshStandardMaterial({ color: 0x2f86d8, roughness: 0.08, transparent: true, opacity: 0.34, depthWrite: false })));
  wasser.position.y = 0.092;
  const spiegel = new Mesh(bs.geometrie("ak:spiegel", () => new PlaneGeometry(1, 0.092).rotateX(-Math.PI / 2)), bs.material("ak:spiegelmat", () => new MeshStandardMaterial({ color: 0x9fd2ff, roughness: 0.04, transparent: true, opacity: 0.35, depthWrite: false })));
  spiegel.position.y = 0.1335;
  const glas = new Mesh(bs.geometrie("ak:glas", () => new BoxGeometry(1, 0.128, 0.1)), ms.glas);
  glas.position.y = 0.11;
  const rahmen = new Mesh(bs.geometrie("ak:rahmen", () => verbinde([-1, 1].flatMap((z) => [
    new BoxGeometry(1, 0.006, 0.006).translate(0, 0.175, z * 0.05), new BoxGeometry(1, 0.008, 0.008).translate(0, 0.046, z * 0.05),
  ]).concat(new BoxGeometry(1, 0.004, 0.096).translate(0, 0.047, 0)))), ms.alu);
  lang.add(wasser, spiegel, glas, rahmen);
  const enden = [-1, 1].map((m) => {
    const s = new Sammler();
    s.dazu(ms.alu, quader(0.008, 0.134, 0.008, 0, 0.11, 0.05), quader(0.008, 0.134, 0.008, 0, 0.11, -0.05), quader(0.008, 0.007, 0.108, 0, 0.175, 0), quader(0.008, 0.009, 0.108, 0, 0.046, 0));
    s.dazu(ms.guss, quader(0.04, 0.034, 0.12, -m * 0.03, 0.025, 0, 0.004), quader(0.05, 0.008, 0.132, -m * 0.03, 0.004, 0, 0.003));
    return s.gruppe(bs, `rinnenende${m}`);
  });
  gruppe.add(lang, ...enden);
  return { gruppe, setEnden(links, rechts) { lang.scale.x = rechts - links; lang.position.x = (links + rechts) / 2; enden[0]!.position.x = links; enden[1]!.position.x = rechts; } };
}

/** Auflage für die Aluminiumstange: Fuß, Säule und Kerbe mit Gummieinlage; die Stange liegt bei `hoehe` */
export function stangenlager(bs: Bausatz, hoehe: number, r: number): Group {
  const ms = materialSatz(bs), s = new Sammler(), y = hoehe - r;
  s.dazu(ms.guss, quader(0.045, 0.01, 0.075, 0, 0.005, 0, 0.003), quader(0.018, y - 0.018, 0.024, 0, (y - 0.018) / 2 + 0.008, 0), quader(0.02, 0.012, 0.042, 0, y - 0.007, 0, 0.003),
    quader(0.02, 0.02, 0.008, 0, y + 0.006, r + 0.0045), quader(0.02, 0.02, 0.008, 0, y + 0.006, -r - 0.0045));
  s.dazu(ms.gummi, quader(0.022, 0.003, 0.028, 0, y - 0.0005, 0, 0.001));
  return s.gruppe(bs, "stangenlager");
}

/** Flüssigkeitsthermometer auf Skalenbrett mit Fuß. `saeule` wird in y gestreckt (beginnt bei 0,035); Teilstriche alle 2 °C von 0 bis 40 */
export function thermometer(bs: Bausatz): { gruppe: Group; saeule: Mesh } {
  const ms = materialSatz(bs), s = new Sammler();
  s.dazu(ms.blech(0xe9e7e0), quader(0.036, 0.19, 0.008, 0, 0.11, -0.01, 0.004));
  s.dazu(ms.guss, quader(0.056, 0.014, 0.038, 0, 0.007, -0.008, 0.005));
  s.dazu(ms.chrom, new TorusGeometry(0.0065, 0.0015, 8, 20).translate(0, 0.209, -0.01), ...[0.045, 0.19].map((y) => new TorusGeometry(0.0062, 0.0012, 6, 20).rotateX(Math.PI / 2).translate(0, y, 0)),
    ...[0.045, 0.19].map((y) => quader(0.016, 0.003, 0.006, 0, y, -0.005, 0.001)));
  const gruppe = s.gruppe(bs, "thermometer");
  const tex = leinwand(bs, "ak:thermoskala", 128, 640, (g) => {
    const py = (y: number) => (0.2 - y) * 3600;
    g.strokeStyle = "#1d232b";
    for (let t = 0; t <= 40; t += 2) {
      const y = py(0.065 + (t / 40) * 0.12), lang = t % 10 === 0;
      g.lineWidth = lang ? 5 : 2.5;
      g.beginPath(); g.moveTo(lang ? 8 : 22, y); g.lineTo(48, y); g.stroke();
      g.beginPath(); g.moveTo(80, y); g.lineTo(lang ? 120 : 106, y); g.stroke();
    }
  });
  const skala = new Mesh(bs.geometrie("ak:skalaflaeche", () => new PlaneGeometry(0.032, 0.178)), bs.material("ak:skalamat", () => new MeshBasicMaterial({ map: tex, transparent: true, color: 0xd8d8d8 })));
  skala.position.set(0, 0.111, -0.0057);
  const rot = bs.material("ak:rot", () => new MeshStandardMaterial({ color: 0xd62d20, roughness: 0.3, emissive: 0x3a0503 }));
  const saeule = new Mesh(bs.geometrie("ak:saeule", () => new CylinderGeometry(0.0032, 0.0032, 1, 10).translate(0, 0.5, 0)), rot);
  saeule.position.y = 0.035;
  const ball = new Mesh(bs.geometrie("ak:kugel", () => new SphereGeometry(0.0085, 14, 10)), rot);
  ball.position.y = 0.032;
  const rohr = new Mesh(bs.geometrie("ak:thermorohr", () => new CylinderGeometry(0.0055, 0.0055, 0.163, 16, 1, true).translate(0, 0.1195, 0)), ms.glas);
  gruppe.add(skala, saeule, ball, rohr);
  return { gruppe, saeule };
}

/** Gehäuse des Maßbands am Ende des Bandes */
export function bandrolle(bs: Bausatz): Group {
  const ms = materialSatz(bs), s = new Sammler();
  s.dazu(ms.blech(0x2b2f36), drehkoerper([[0, 0], [0.026, 0], [0.03, 0.004], [0.03, 0.014], [0.026, 0.018], [0, 0.018]], 32));
  s.dazu(ms.chrom, zylY(0.008, 0.003, 0, 0.0195), quader(0.022, 0.0025, 0.004, 0.006, 0.0215, 0, 0.001));
  return s.gruppe(bs, "bandrolle");
}
