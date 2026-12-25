// Bauteile der Szene „Coulomb-Kraft“: Kugeln auf Acrylstielen, Profilschiene mit Reiter, Sensorkopf, Hochspannungsanschluss, Berührstab, Messlöffel.
// Maße in m. Nur Darstellung: Lage und Größe mit Bedeutung legt szene.ts fest.
import {
  CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Shape, SphereGeometry, Vector3,
  type BufferGeometry, type Material,
} from "three";
import { drehkoerper, rundQuader, verbinde, type Bausatz, type Profil } from "../ui/bausatz";
import { glasMaterial, glasStil } from "../ui/glas";
import { drehteilZ, kordelschraube, schrauben } from "../ui/laborteile";
import { materialSatz } from "../ui/material";

const netz = (bs: Bausatz, schluessel: string, teile: () => BufferGeometry[], material: Material): Mesh =>
  new Mesh(bs.geometrie(`co:${schluessel}`, () => verbinde(teile())), material);
/** Drehteil mit Achse +y */
const dreh = (bs: Bausatz, profil: Profil, seg = 24) => drehkoerper(profil, bs.seg(seg));

/** Metallisierte Kugel: verchromt, leicht matt */
export function kugel(bs: Bausatz, r: number): Mesh {
  const mat = bs.material("co-kugelmetall", () => new MeshStandardMaterial({ color: 0xe9edf2, metalness: 0.85, roughness: 0.36, envMapIntensity: 2.1 }));
  return new Mesh(bs.geometrie("co-kugel", () => new SphereGeometry(r, bs.seg(40, 24), bs.seg(28, 16))), mat);
}

/** Reine Dekoration: Die Szene blendet Teile mit diesem Namen im Schema aus */
export const DEKO = "deko";
const alsDeko = <T extends Mesh>(m: T): T => { m.name = DEKO; return m; };

/** Isolierstiel von `unten` bis `oben` (Unterseite der Kugel): Acrylstab, unten schwarze Fassung, oben Metallhülse an der Kugel */
export function isolierstiel(bs: Bausatz, ziel: Group, x: number, unten: number, oben: number): void {
  const ms = materialSatz(bs), l = oben - unten, g = new Group();
  const acryl = bs.material("co-acryl", () => new MeshStandardMaterial({ color: 0x9fd4ff, emissive: 0x1d5f96, emissiveIntensity: 0.5, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.52, envMapIntensity: 2.2, depthWrite: false }));
  // Glas erkennt man am hellen Rand und am schmalen Glanzstreifen
  const randMat = glasMaterial(bs, "co-acryl-rand");
  glasStil(randMat, { deckkraft: 0.04, rand: 0.85, farbe: 0xd6efff });
  const rand = new Mesh(bs.geometrie(`co:acryl-rand:${l.toFixed(4)}`, () => new CylinderGeometry(0.0042, 0.0042, l, bs.seg(20, 12), 1, true).translate(0, l / 2, 0)), randMat);
  const glanz = new Mesh(
    bs.geometrie(`co:acryl-glanz:${l.toFixed(4)}`, () => new CylinderGeometry(0.00435, 0.00435, l, 3, 1, true, -0.55, 0.36).translate(0, l / 2, 0)),
    bs.material("co-acryl-glanz", () => new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false })),
  );
  rand.renderOrder = 5;
  glanz.renderOrder = 6;
  g.add(rand, glanz,
    new Mesh(bs.geometrie(`co:acryl:${l.toFixed(4)}`, () => new CylinderGeometry(0.004, 0.004, l, bs.seg(20, 12)).translate(0, l / 2, 0)), acryl),
    netz(bs, "stiel-fassung", () => [dreh(bs, [[0.0075, 0], [0.0075, 0.007], [0.0064, 0.009], [0.0052, 0.009], [0.0052, 0.012], [0.0042, 0.012]])], ms.kunststoffSchwarz),
    netz(bs, `stiel-huelse:${l.toFixed(4)}`, () => [dreh(bs, [[0.0042, -0.011], [0.0052, -0.01], [0.0052, -0.004], [0.0066, -0.002], [0.0072, 0.0008]]).translate(0, l, 0)], ms.chrom),
  );
  g.position.set(x, unten, 0);
  ziel.add(g);
}

/** Eigenes, gleichmäßig mattes Aluminium ohne Bürstspuren für Profil und Maßbandträger */
export const profilAlu = (bs: Bausatz) => bs.material("co-profilalu", () => new MeshStandardMaterial({ color: 0xb9c0c9, metalness: 0.72, roughness: 0.46, envMapIntensity: 1.4 }));

/** Profilschiene längs x (Mitte bei x = 0, Unterseite y = 0) mit Nut oben und seitlich, schwarze Endkappen mit Schrauben */
export function schiene(bs: Bausatz, laenge: number): Group {
  const ms = materialSatz(bs), gr = new Group();
  const b = 0.035 / 2, h = 0.012;
  const profil = bs.geometrie(`co:profil:${laenge}`, () => {
    const s = new Shape(), k = 0.0008;
    s.moveTo(-b, 0); s.lineTo(b, 0); s.lineTo(b, 0.004); s.lineTo(b - 0.003, 0.0048); s.lineTo(b - 0.003, 0.0072); s.lineTo(b, 0.008); s.lineTo(b, h);
    s.lineTo(0.004, h); s.lineTo(0.004, h - 0.002); s.lineTo(0.0065, h - 0.002); s.lineTo(0.0065, h - 0.0055); s.lineTo(-0.0065, h - 0.0055); s.lineTo(-0.0065, h - 0.002); s.lineTo(-0.004, h - 0.002); s.lineTo(-0.004, h);
    s.lineTo(-b, h); s.lineTo(-b, 0.008); s.lineTo(-b + 0.003, 0.0072); s.lineTo(-b + 0.003, 0.0048); s.lineTo(-b, 0.004); s.lineTo(-b, 0);
    return new ExtrudeGeometry(s, { depth: laenge - 2 * k, bevelThickness: k, bevelSize: k, bevelOffset: -k, bevelSegments: 1 }).translate(0, 0, -laenge / 2 + k).rotateY(Math.PI / 2);
  });
  const kappen = netz(bs, `kappen:${laenge}`, () => [-1, 1].map((v) => rundQuader(0.007, 0.0135, 0.038, 0.0018, 2).translate(v * (laenge / 2 + 0.0025), 0.00675, 0)), ms.kunststoffSchwarz);
  const kopf = alsDeko(schrauben(bs, `co-kappen:${laenge}`, [-1, 1].map((v) => [v * (laenge / 2 + 0.006), 0.0065, 0] as const), 0.0024, "x"));
  const alu = profilAlu(bs); // der Nutgrund liegt dunkel darin
  const grund = new Mesh(bs.geometrie(`co:nutgrund:${laenge}`, () => new PlaneGeometry(laenge - 0.001, 0.0126).rotateX(-Math.PI / 2).translate(0, h - 0.0054, 0)),
    bs.material("co-nutgrund", () => new MeshStandardMaterial({ color: 0x232830, metalness: 0.3, roughness: 0.7 })));
  gr.add(new Mesh(profil, alu), grund, kappen, kopf);
  return gr;
}

/**
 * Reiter auf der Profilschiene mit Säule (Ursprung: Oberseite der Schiene, Mitte). Klemmschraube hinten, damit die Skala vorn frei bleibt.
 * Die rote Ablesemarke reicht nach vorn bis z = 0,044.
 */
export function schlittenReiter(bs: Bausatz, saeule: number): Group {
  const ms = materialSatz(bs), gr = new Group();
  const koerper = netz(bs, "reiter", () => [
    rundQuader(0.032, 0.012, 0.044, 0.0022, 2).translate(0, 0.0062, 0),
    ...[-1, 1].map((v) => rundQuader(0.032, 0.0085, 0.0042, 0.001, 1).translate(0, -0.0035, v * 0.0201)),
  ], bs.material("co-eloxal", () => new MeshStandardMaterial({ color: 0x39414d, metalness: 0.65, roughness: 0.38 })));
  const saeulenTeil = netz(bs, `saeule:${saeule}`, () => [dreh(bs, [[0.0105, 0.012], [0.0105, 0.017], [0.009, 0.019], [0.0065, 0.019], [0.0065, saeule - 0.001], [0.0055, saeule], [0, saeule]])], ms.chrom);
  const schraube = kordelschraube(bs, 0.0065, 0.008);
  schraube.rotation.y = Math.PI;
  schraube.position.set(0, -0.002, -0.022);
  // Zeiger abgekröpft: oben am Reiter befestigt, vor der Schiene senkrecht nach unten, dann dicht über dem Maßband (keine Parallaxe).
  // Höhen relativ zur Schienenoberseite, das Band liegt 10,2 mm darunter.
  const zeiger = netz(bs, "zeiger", () => {
    const spitze = new Shape(); // in der Ebene (x, −z)
    spitze.moveTo(-0.0016, -0.0236); spitze.lineTo(0.0016, -0.0236); spitze.lineTo(0.0016, -0.037); spitze.lineTo(0, -0.044); spitze.lineTo(-0.0016, -0.037); spitze.lineTo(-0.0016, -0.0236);
    return [
      rundQuader(0.0064, 0.0014, 0.009, 0.0004, 1).translate(0, 0.0127, 0.0191),
      rundQuader(0.0048, 0.023, 0.0014, 0.0004, 1).translate(0, 0.0019, 0.0231),
      new ExtrudeGeometry(spitze, { depth: 0.0006, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.0101, 0),
    ];
  }, ms.blech(0xd32f2f));
  const kopf = alsDeko(schrauben(bs, "co-zeiger", [[-0.009, 0.0122, 0.012], [0.009, 0.0122, 0.012]], 0.0024, "y"));
  gr.add(koerper, saeulenTeil, schraube, zeiger, kopf);
  return gr;
}

/** Messkopf oben auf dem Kraftsensor: Flansch mit drei Schrauben, Klemmfassung und seitliche Rändelschraube (Ursprung: Oberseite des Gehäuses) */
export function sensorKopf(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group();
  const flansch = netz(bs, "sensor-flansch", () => [dreh(bs, [[0.0135, 0], [0.0135, 0.0025], [0.012, 0.0036], [0.0085, 0.0036]], 32)], ms.alu);
  const fassung = netz(bs, "sensor-fassung", () => [dreh(bs, [[0.0085, 0.0036], [0.0085, 0.011], [0.0072, 0.0125], [0.0044, 0.0125]])], ms.chrom);
  const kopf = schrauben(bs, "co-sensor", [0, 1, 2].map((i) => [0.0108 * Math.sin(i * 2.094 + 0.5), 0.0036, 0.0108 * Math.cos(i * 2.094 + 0.5)] as const), 0.0018, "y");
  const schraube = kordelschraube(bs, 0.0045, 0.008);
  schraube.rotation.y = Math.PI / 2;
  schraube.position.set(0.006, 0.0075, 0);
  gr.add(flansch, fassung, kopf, schraube);
  return gr;
}

/** Warnzeichen Hochspannung: gelbes Dreieck mit schwarzem Blitz */
function warnDreieck(bs: Bausatz, breite: number): Mesh {
  const tex = bs.textur("co-warnung", () => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.lineJoin = "round";
    g.beginPath(); g.moveTo(64, 10); g.lineTo(120, 112); g.lineTo(8, 112); g.closePath();
    g.fillStyle = "#f4c81c"; g.fill(); g.lineWidth = 9; g.strokeStyle = "#141414"; g.stroke();
    g.beginPath();
    for (const [i, [x, y]] of ([[70, 38], [50, 74], [63, 74], [54, 104], [80, 64], [66, 64], [78, 38]] as const).entries()) if (i) g.lineTo(x, y); else g.moveTo(x, y);
    g.closePath(); g.fillStyle = "#141414"; g.fill();
    return materialSatz(bs).canvasTextur(c, { farbe: true });
  });
  return new Mesh(bs.geometrie(`co:warnflaeche:${breite}`, () => new PlaneGeometry(breite, breite)), bs.material("co-warnung", () => new MeshBasicMaterial({ map: tex, transparent: true })));
}

/** Frontteile des Hochspannungsnetzgeräts: geriffelter Isolieranschluss bei `buchseX`, Warnpunkt, Warnzeichen. Ursprung wie das Gerät */
export function hochspannungsFront(bs: Bausatz, buchseX: number, y: number, vorn: number): Group {
  const ms = materialSatz(bs), gr = new Group();
  const isolator = new Mesh(drehteilZ(bs, "co-hv-isolator", [[0.0088, 0], [0.0088, 0.0025], [0.0058, 0.0035], [0.0058, 0.0055], [0.0078, 0.0065], [0.0078, 0.0085], [0.0055, 0.0095], [0.0055, 0.0115], [0.0068, 0.0125], [0.0068, 0.0145], [0.0046, 0.016], [0, 0.016]], 24), ms.blech(0xc4271f));
  isolator.position.set(buchseX, y, vorn);
  // Stecker des Hochspannungskabels mit Knickschutz
  const tuelle = new Mesh(drehteilZ(bs, "co-hv-tuelle", [[0.0052, 0.016], [0.0052, 0.024], [0.0044, 0.025], [0.0048, 0.027], [0.0038, 0.028], [0.0042, 0.03], [0.0028, 0.033]], 20), ms.kunststoffSchwarz);
  tuelle.position.copy(isolator.position);
  const fassung = new Mesh(drehteilZ(bs, "co-hv-lampe-ring", [[0.0036, 0], [0.0036, 0.0018], [0.0027, 0.0024]], 20), ms.chrom);
  fassung.position.set(0.004, y, vorn);
  const punkt = new Mesh(bs.geometrie("co:warnpunkt", () => new SphereGeometry(0.0026, 14, 10)), bs.material("co-warnpunkt", () => new MeshBasicMaterial({ color: 0xff3b30 })));
  punkt.position.set(0.004, y, vorn + 0.0022);
  const zeichen = warnDreieck(bs, 0.017);
  zeichen.position.set(0.019, y + 0.001, vorn + 0.0006);
  gr.add(isolator, tuelle, alsDeko(fassung), alsDeko(punkt), alsDeko(zeichen));
  return gr;
}

/**
 * Berührstab, liegt längs x auf seinem Schutzteller (Ursprung: Ende am Kabel, Stab zeigt nach −x, Länge `laenge`):
 * Griff mit Rillen, Schutzteller, Acrylschaft, Metallstab mit Kugelspitze.
 */
export function beruehrstab(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group();
  const liegend = (p: Profil, seg = 20) => dreh(bs, p, seg).rotateZ(Math.PI / 2); // y → −x
  const griff = netz(bs, "stab-griff", () => [liegend([[0.0032, -0.004], [0.0048, 0], [0.0052, 0.007], [0.0076, 0.01], [0.0076, 0.015], [0.0066, 0.017], [0.0066, 0.022], [0.0074, 0.024], [0.0066, 0.026], [0.0074, 0.028], [0.0066, 0.03], [0.0074, 0.032], [0.0066, 0.034], [0.0068, 0.056]])], ms.kunststoffSchwarz);
  const teller = netz(bs, "stab-teller", () => [liegend([[0.0068, 0.056], [0.0098, 0.058], [0.0098, 0.0615], [0.0052, 0.063]], 28)], ms.blech(0xc4271f));
  const schaft = netz(bs, "stab-schaft", () => [liegend([[0.0052, 0.063], [0.0045, 0.064], [0.0045, 0.074], [0.0034, 0.075]])], bs.material("co-acryl-stab", () => new MeshStandardMaterial({ color: 0xbfe0f2, roughness: 0.06, metalness: 0.2, envMapIntensity: 2 })));
  const spitze = netz(bs, "stab-spitze", () => [
    liegend([[0.0036, 0.074], [0.0036, 0.079], [0.0021, 0.08], [0.0021, 0.102]]),
    new SphereGeometry(0.0042, bs.seg(18, 12), bs.seg(12, 8)).translate(-0.104, 0, 0),
  ], ms.chrom);
  gr.add(griff, teller, schaft, spitze);
  return gr;
}

/** Messlöffel am Eingang des Verstärkers: Metallschale auf Acrylstütze und Sockel. `anschluss`: Buchse des Sockels nach −x */
export function messloeffel(bs: Bausatz): { gruppe: Group; anschluss: Vector3 } {
  const ms = materialSatz(bs), gr = new Group();
  const sockel = netz(bs, "loeffel-sockel", () => [
    dreh(bs, [[0.013, 0], [0.013, 0.008], [0.0115, 0.01], [0.004, 0.01]], 28),
    new CylinderGeometry(0.0042, 0.0042, 0.006, 16).rotateZ(Math.PI / 2).translate(-0.0145, 0.0058, 0),
  ], ms.kunststoffSchwarz);
  const stuetze = netz(bs, "loeffel-stuetze", () => [new CylinderGeometry(0.0032, 0.0032, 0.005, 12).translate(0, 0.012, 0)], bs.material("co-acryl-stab", () => new MeshStandardMaterial({ color: 0xbfe0f2, roughness: 0.06, metalness: 0.2, envMapIntensity: 2 })));
  const schale = netz(bs, "loeffel-schale", () => [dreh(bs, [[0.003, 0.0135], [0.01, 0.0145], [0.0145, 0.0175], [0.016, 0.0205], [0.015, 0.021], [0.0133, 0.0188], [0.0095, 0.017], [0, 0.0165]], 32)], ms.chrom);
  gr.add(sockel, stuetze, schale);
  return { gruppe: gr, anschluss: new Vector3(-0.0175, 0.0058, 0) };
}
