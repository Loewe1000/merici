// Bauteile für den realistischen Aufbau der Ablenkröhre (nur Darstellung): Röhrenständer mit Fassung und Anschlussfeld, Durchführungen der
// Ablenkplatten, Glimmerplatte, Netzgeräte, Leitungen mit Steckern. Koordinaten wie in szene.ts. Starres wird je Werkstoff zusammengefasst.
import {
  BufferGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, SphereGeometry, SRGBColorSpace, TubeGeometry, Vector3, type Material,
} from "three";
import { buchse, drehkoerper, kabel, rundQuader, stecker, verbinde, type Bausatz, type Profil } from "../ui/bausatz";
import { anzeigeRahmen, drehknopf, gehaeuse, kordelschraube, schrauben, stab } from "../ui/laborteile";
import { glasteil } from "../ui/glas";
import { materialSatz, type IsolierFarbe } from "../ui/material";
import { ziffernfeld, type Ziffernfeld } from "../ui/messgeraete3d";

const Z = new Vector3(0, 0, 1);

/** Alle Meshes unter `wurzel` je Werkstoff zu einem Mesh zusammenfassen */
export function buendle(bs: Bausatz, name: string, wurzel: Group): Group {
  wurzel.updateWorldMatrix(true, true);
  const korb = new Map<Material, BufferGeometry[]>();
  wurzel.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    const mat = m.material as Material;
    let l = korb.get(mat);
    if (!l) korb.set(mat, (l = []));
    l.push(g);
  });
  const ziel = new Group();
  let i = 0;
  for (const [mat, teile] of korb) {
    ziel.add(new Mesh(bs.geometrie(`${name}:${i++}`, () => verbinde(teile)), mat));
    for (const g of teile) g.dispose();
  }
  return ziel;
}

/** Drehteil mit Achse längs +x, Profil [Radius, Strecke längs x] */
function achsX(bs: Bausatz, name: string, profil: Profil, seg = 32): BufferGeometry {
  return bs.geometrie(`ablenk:${name}`, () => drehkoerper(profil, bs.seg(seg, 18)).rotateZ(-Math.PI / 2));
}
function teil(ziel: Group, geo: BufferGeometry, mat: Material, x = 0, y = 0, z = 0): Mesh {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  ziel.add(m);
  return m;
}
const quader = (bs: Bausatz, b: number, h: number, t: number, r = 0.0015) =>
  bs.geometrie(`ablenk:quader:${b}:${h}:${t}:${r}`, () => rundQuader(b, h, t, r, 2));
const walze = (bs: Bausatz, r: number, h: number, seg = 18) => bs.geometrie(`ablenk:walze:${r}:${h}`, () => new CylinderGeometry(r, r, h, bs.seg(seg, 10)));

// ---- Buchsen und Stecker (verkleinert)
const BUCHSE = 0.65, STECKER = 0.7;

/** Buchse, deren Fuß in `fuss` sitzt und deren Mündung nach `n` zeigt. Gibt das Kabelende des eingesteckten Steckers zurück */
function buchseBei(bs: Bausatz, ziel: Group, farbe: IsolierFarbe, fuss: Vector3, n: Vector3): Anschluss {
  const b = buchse(bs, farbe);
  b.scale.setScalar(BUCHSE);
  b.position.copy(fuss);
  b.quaternion.setFromUnitVectors(Z, n);
  const s = stecker(bs, farbe);
  s.scale.setScalar(STECKER);
  s.position.copy(fuss).addScaledVector(n, 0.0064 * BUCHSE + 0.019 * STECKER);
  s.quaternion.setFromUnitVectors(Z, n.clone().negate());
  ziel.add(b, s);
  return { ende: s.position.clone().addScaledVector(n, 0.003), n: n.clone(), farbe };
}
export interface Anschluss { ende: Vector3; n: Vector3; farbe: IsolierFarbe }

/** Messleitung von Stecker zu Stecker, liegt auf dem Tisch auf */
export function messleitung(bs: Bausatz, ziel: Group, von: Anschluss, nach: Anschluss, via: Vector3[], boden: number) {
  ziel.add(kabel(bs, von.ende, nach.ende, von.farbe, {
    via: [von.ende.clone().addScaledVector(von.n, 0.008), ...via, nach.ende.clone().addScaledVector(nach.n, 0.008)],
    glatt: true, boden, stecker: false, radius: 0.0017,
  }));
}

/** Netzkabel mit Knickschutz an der Geräterückseite, läuft hinten vom Tisch */
export function netzkabel(bs: Bausatz, ziel: Group, punkte: Vector3[]) {
  const ms = materialSatz(bs);
  const tuelle = teil(ziel, bs.geometrie("ablenk:tuelle", () => new CylinderGeometry(0.0034, 0.0048, 0.01, 14).rotateX(-Math.PI / 2)), ms.gummi);
  tuelle.position.copy(punkte[0]!);
  ziel.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(punkte, false, "centripetal"), bs.seg(40, 24), 0.0024, 7, false), ms.gummi));
}

// ---- Netzgerät
export interface Netzgeraet { anzeige: Ziffernfeld; anschluesse: Anschluss[] }
/** Netzgerät mit Unterseite in `ort`, Front nach +z. Maße und Lage der Anzeige wie beim allgemeinen Digitalgerät */
export function netzgeraet(bs: Bausatz, starr: Group, anzeigen: Group, name: string, ort: Vector3, breite: number, buchsen: readonly (readonly [number, IsolierFarbe])[]): Netzgeraet {
  const h = breite * 0.55, t = breite * 0.5;
  const g = new Group();
  g.position.copy(ort);
  const { gruppe: kasten, vorn } = gehaeuse(bs, { breite, hoehe: h, tiefe: t, farbe: 0x56636f, schlitze: false });
  const rahmen = anzeigeRahmen(bs, breite * 0.8, h * 0.4, breite * 0.018);
  rahmen.position.set(0, h * 0.67, vorn - 0.0002);
  const knopf = drehknopf(bs, breite * 0.05);
  knopf.position.set(0.36 * breite, h * 0.23, vorn);
  knopf.rotation.z = -0.7;
  g.add(kasten, rahmen, knopf);
  teil(g, bs.geometrie("ablenk:led", () => new SphereGeometry(breite * 0.013, 10, 8)), bs.material("ablenk:led", () => new MeshBasicMaterial({ color: 0x5dff9a })), -0.41 * breite, h * 0.23, vorn);
  starr.add(g);
  const anzeige = ziffernfeld(bs, name, breite * 0.8, h * 0.4);
  anzeige.mesh.position.set(ort.x, ort.y + h * 0.67, ort.z + vorn + 0.0008);
  anzeigen.add(anzeige.mesh);
  const anschluesse = buchsen.map(([x, farbe]) => buchseBei(bs, starr, farbe, new Vector3(ort.x + x * breite, ort.y + h * 0.22, ort.z + vorn), Z));
  return { anzeige, anschluesse };
}

/** Warnschild Hochspannung (Dreieck mit Blitz, ohne Text), Fläche zeigt nach +x */
export function warnschild(bs: Bausatz): Mesh {
  const tex = bs.textur("ablenk:warn", () => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f2c417"; g.strokeStyle = "#15161a"; g.lineWidth = 10; g.lineJoin = "round";
    g.beginPath(); g.moveTo(64, 10); g.lineTo(120, 112); g.lineTo(8, 112); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#15161a";
    g.beginPath(); g.moveTo(70, 40); g.lineTo(50, 76); g.lineTo(63, 76); g.lineTo(55, 102); g.lineTo(80, 66); g.lineTo(66, 66); g.lineTo(78, 40); g.closePath(); g.fill();
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  });
  const m = new Mesh(bs.geometrie("ablenk:warnflaeche", () => new PlaneGeometry(0.022, 0.022).rotateY(Math.PI / 2)),
    bs.material("ablenk:warn", () => new MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, roughness: 0.6 })));
  return m;
}

// ---- Röhrenständer
export interface Staender { heizung: [Anschluss, Anschluss]; kathode: Anschluss; anode: Anschluss }
/**
 * Fußschiene mit zwei Säulen: links die Fassung, in der der Röhrensockel mit seinen Kontaktstiften steckt (davor das Anschlussfeld),
 * rechts die Gabel, in der die Metallkappe des Kolbens liegt. `x0` = Ende des Halses, `x1` = Ende der Pumpspitze, `boden` = Tischhöhe.
 */
export function staender(bs: Bausatz, ziel: Group, x0: number, x1: number, boden: number): Staender {
  const ms = materialSatz(bs);
  const lack = ms.blech(0x66717d), schwarz = ms.kunststoffSchwarz;
  const xs = x0 - 0.014, xr = x1 - 0.003, links = xs - 0.018, rechts = xr + 0.022;
  // Fußschiene mit Gummifüßen, Sockelflansche der Säulen
  teil(ziel, quader(bs, rechts - links, 0.016, 0.062, 0.004), lack, (links + rechts) / 2, boden + 0.012, -0.004);
  for (const x of [links + 0.016, rechts - 0.016]) for (const z of [-0.026, 0.018]) teil(ziel, walze(bs, 0.007, 0.005), ms.gummi, x, boden + 0.0025, z);
  const oben = boden + 0.02;
  const saeulenMat = bs.material("ablenk:saeule", () => new MeshStandardMaterial({ color: 0xc4cbd4, metalness: 0.75, roughness: 0.48 }));
  const saeule = (x: number, ende: number) => {
    teil(ziel, bs.geometrie("ablenk:flansch", () => drehkoerper([[0, 0], [0.017, 0], [0.017, 0.005], [0.011, 0.008], [0.0095, 0.018], [0, 0.018]], bs.seg(24, 16))), schwarz, x, oben, 0);
    ziel.add(stab(bs, new Vector3(x, oben, 0), new Vector3(x, ende, 0), 0.0065, saeulenMat, 28));
    // Klemmschraube am Säulenfuß
    const k = kordelschraube(bs, 0.0048, 0.007);
    k.position.set(x, oben + 0.0125, 0.0085);
    ziel.add(k);
  };
  saeule(xs, -0.02);
  saeule(xr, -0.01);
  // Fassung: Scheibe mit Bund, auf der Säule
  teil(ziel, achsX(bs, "fassung", [[0, 0], [0.026, 0], [0.028, 0.002], [0.028, 0.009], [0.025, 0.011], [0, 0.011]]), schwarz, xs - 0.0055, 0, 0);
  // Röhrensockel: Kappe mit Griffrillen über dem Halsende
  teil(ziel, achsX(bs, "kappe", [
    [0, 0], [0.0255, 0], [0.0272, 0.0025], [0.0272, 0.008], [0.0255, 0.009], [0.0272, 0.010], [0.0272, 0.015], [0.0255, 0.016], [0.0272, 0.017],
    [0.0272, 0.026], [0.0252, 0.030], [0.0236, 0.030],
  ]), schwarz, x0 - 0.0085, 0, 0);
  // Anschlussfeld an der linken Säule
  const py = -0.052, vorn = 0.018;
  teil(ziel, quader(bs, 0.062, 0.026, 0.018, 0.003), lack, xs, py, vorn - 0.009);
  ziel.add(schrauben(bs, "ablenk:feld", [[xs - 0.026, py + 0.008, vorn], [xs + 0.026, py + 0.008, vorn], [xs - 0.026, py - 0.008, vorn], [xs + 0.026, py - 0.008, vorn]], 0.0018));
  const an = (i: number, farbe: IsolierFarbe) => buchseBei(bs, ziel, farbe, new Vector3(xs + (i - 1.5) * 0.0125, py, vorn), Z);
  const erg: Staender = { heizung: [an(0, "gelb"), an(1, "gelb")], kathode: an(2, "schwarz"), anode: an(3, "rot") };
  // rechts: Metallkappe des Kolbens in einem Klemmring, Kordelschraube hinten
  teil(ziel, achsX(bs, "polkappe", [[0.0085, 0], [0.0085, 0.009], [0.0065, 0.014], [0, 0.014]], 24), ms.alu, x1 - 0.011, 0, 0);
  teil(ziel, achsX(bs, "polring", [[0.0086, 0], [0.012, 0], [0.012, 0.008], [0.0086, 0.008], [0.0086, 0]], 24), schwarz, xr - 0.004, 0, 0);
  // Muffe mit Schraube trägt den Klemmring, Kordelschraube hinten spannt ihn
  teil(ziel, quader(bs, 0.017, 0.017, 0.019, 0.003), schwarz, xr, -0.0195, 0);
  const muffe = kordelschraube(bs, 0.0048, 0.007);
  muffe.position.set(xr, -0.02, 0.0085);
  const spann = kordelschraube(bs, 0.0058, 0.008);
  spann.position.set(xr, 0, -0.011);
  spann.rotation.y = Math.PI;
  ziel.add(muffe, spann);
  return erg;
}

/**
 * Durchführung am Kolben: kurzer Glasstutzen (in `glas`), darauf eine isolierende Kappe mit Buchse in Richtung `n`, innen der Haltedraht zur
 * Platte (`platte` = Punkt an ihrer Rückkante). `mitte`, `radius` beschreiben den Kolben.
 */
export function durchfuehrung(bs: Bausatz, ziel: Group, glas: Group, mitte: Vector3, radius: number, n: Vector3, farbe: IsolierFarbe, platte: Vector3): Anschluss {
  const ms = materialSatz(bs);
  const richtung = n.clone().normalize();
  const auf = mitte.clone().addScaledVector(richtung, radius - 0.001);
  const hals = glasteil(bs, [[0.0135, -0.001], [0.0095, 0.0015], [0.0082, 0.004], [0.0082, 0.009]], { schluessel: "ablenk-stutzen", segmente: bs.seg(24, 16) });
  hals.position.copy(auf);
  hals.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), richtung);
  glas.add(hals);
  const kappe = new Group();
  kappe.position.copy(auf).addScaledVector(richtung, 0.007);
  kappe.quaternion.setFromUnitVectors(Z, richtung);
  kappe.add(new Mesh(bs.geometrie("ablenk:stutzen", () => drehkoerper(
    [[0, 0], [0.0092, 0], [0.0092, 0.002], [0.007, 0.0035], [0.007, 0.01], [0.0058, 0.0115], [0, 0.0115]], bs.seg(20, 12)).rotateX(Math.PI / 2)), ms.kunststoffSchwarz));
  ziel.add(kappe);
  const knick = new Vector3(platte.x, platte.y * 1.35, -0.014);
  ziel.add(stab(bs, platte, knick, 0.00075, ms.chrom, 8), stab(bs, knick, auf.clone().addScaledVector(richtung, 0.008), 0.00075, ms.chrom, 8));
  return buchseBei(bs, ziel, farbe, mitte.clone().addScaledVector(richtung, radius + 0.017), richtung);
}

/** Quetschfuß-Drähte, Glimmerplatte hinter dem Schirm mit Klammern und Haltestäben zur rechten Polkappe */
export function glimmer(bs: Bausatz, ziel: Group, bild: { x0: number; x1: number; y0: number; y1: number }, polX: number) {
  const ms = materialSatz(bs);
  const rand = 0.0018, b = bild.x1 - bild.x0, h = bild.y1 - bild.y0, mx = (bild.x0 + bild.x1) / 2, my = (bild.y0 + bild.y1) / 2;
  const mat = bs.material("ablenk:glimmer", () => new MeshStandardMaterial({ color: 0xcfc8b4, transparent: true, opacity: 0.28, metalness: 0.02, roughness: 0.4, depthWrite: false, side: DoubleSide }));
  const streifen = bs.geometrie("ablenk:glimmer", () => verbinde([
    new PlaneGeometry(b + 2 * rand, rand).translate(0, h / 2 + rand / 2, 0),
    new PlaneGeometry(b + 2 * rand, rand).translate(0, -h / 2 - rand / 2, 0),
    new PlaneGeometry(rand, h).translate(-b / 2 - rand / 2, 0, 0),
    new PlaneGeometry(rand, h).translate(b / 2 + rand / 2, 0, 0),
  ]));
  const rahmen = new Mesh(streifen, mat);
  rahmen.position.set(mx, my, -0.0013);
  const halter = new Group();
  // Klammern und Haltestäbe nur zur rechten Polkappe
  for (const y of [bild.y0 + 0.017, bild.y1 - 0.015]) teil(halter, quader(bs, 0.0042, 0.006, 0.003, 0.0008), ms.chrom, bild.x1 + rand, y, -0.0012);
  for (const y of [bild.y0 + 0.017, bild.y1 - 0.015]) halter.add(stab(bs, new Vector3(bild.x1 + rand, y, -0.0022), new Vector3(polX, 0, -0.002), 0.0008, ms.chrom, 8));
  ziel.add(halter);
  return rahmen;
}

