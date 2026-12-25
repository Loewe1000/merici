// Bauteile zum Fallversuch: Stativfuß, Maßstab, Auslösemagnet, Gabellichtschranke, Auffangschale, Vakuumpumpe, Fallkörper, Abschussgerät.
// Maße in m, Szenenkoordinaten wie in szene.ts. Gleiches Material ist zusammengefasst.
import {
  CatmullRomCurve3, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, TorusGeometry, TubeGeometry, Vector3,
  type BufferGeometry, type Material,
} from "three";
import { buchse, drehkoerper, muffe, rundQuader, stecker, verbinde, type Bausatz, type Profil } from "../ui/bausatz";
import { raendel, schrauben, stab } from "../ui/laborteile";
import { isolierfarbe, materialSatz, zufall, type IsolierFarbe } from "../ui/material";

const netz = (bs: Bausatz, schluessel: string, teile: () => BufferGeometry[], material: Material): Mesh =>
  new Mesh(bs.geometrie(`fall:${schluessel}`, () => verbinde(teile())), material);
const walze = (r: number, l: number, seg = 20, r2 = r) => new CylinderGeometry(r, r2, l, seg);
const dreh = (bs: Bausatz, profil: Profil, seg = 32) => drehkoerper(profil, bs.seg(seg));

/** Leitung als glatter Schlauch durch die Punkte, nie unter `boden` */
export function leitung(bs: Bausatz, punkte: Vector3[], farbe: IsolierFarbe, boden = -Infinity, r = 0.0022): Mesh {
  const glatt = new CatmullRomCurve3(punkte, false, "centripetal").getSpacedPoints(64);
  for (const p of glatt) p.y = Math.max(p.y, boden);
  const geo = bs.geometrie(`fall:leitung:${farbe}:${punkte.map((p) => p.toArray().map((w) => w.toFixed(3)).join(",")).join(";")}`,
    () => new TubeGeometry(new CatmullRomCurve3(glatt, false, "centripetal"), bs.seg(64, 36), r, 6, false));
  return new Mesh(geo, materialSatz(bs).isolierung(isolierfarbe(farbe)));
}

/** Stecker, der von vorn in einer Buchse steckt; Rückgabe: Punkt, an dem die Leitung beginnt */
export function steckerVorn(bs: Bausatz, ziel: Group, muendung: Vector3, farbe: IsolierFarbe): Vector3 {
  const s = stecker(bs, farbe);
  s.rotation.y = Math.PI;
  s.position.copy(muendung).z += 0.019;
  ziel.add(s);
  return s.position.clone();
}

/** Buchse auf einer senkrechten Fläche (Blickrichtung `dreh` um die y-Achse, 0 = +z) mit eingestecktem Stecker; Rückgabe: Punkt, an dem die Leitung beginnt */
export function buchseMitStecker(bs: Bausatz, ziel: Group, flaeche: Vector3, farbe: IsolierFarbe, dreh: number): Vector3 {
  const nach = new Vector3(Math.sin(dreh), 0, Math.cos(dreh));
  const b = buchse(bs, farbe), s = stecker(bs, farbe);
  b.position.copy(flaeche);
  b.rotation.y = dreh;
  s.position.copy(flaeche).addScaledVector(nach, 0.0066 + 0.019);
  s.rotation.y = dreh + Math.PI;
  for (const teil of [...b.children, ...s.children]) teil.userData.ohneSchatten = true;
  ziel.add(b, s);
  return s.position.clone();
}

/** Schwerer Gussfuß in V-Form mit Stellfüßen und Klemmschraube; Ursprung auf dem Tisch in der Achse der Stange */
export function stativfuss(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group();
  const bein = (w: number) => rundQuader(0.17, 0.022, 0.034, 0.008, 2).translate(0.075, 0.019, 0).rotateY(w);
  const ende = (w: number, y: number, g: BufferGeometry) => g.translate(Math.cos(w) * 0.142, y, -Math.sin(w) * 0.142);
  // beide Beine zeigen von der Fallröhre weg
  const winkel = [Math.PI * 0.75, Math.PI * 1.25];
  gr.add(
    netz(bs, "fuss-guss", () => [...winkel.map(bein), dreh(bs, [[0.032, 0.008], [0.032, 0.03], [0.026, 0.038], [0.017, 0.042], [0.015, 0.062], [0.0095, 0.064]])], ms.guss),
    netz(bs, "fuss-gummi", () => winkel.map((w) => ende(w, 0.0045, walze(0.015, 0.009, 18, 0.017))), ms.gummi),
    netz(bs, "fuss-chrom", () => [...winkel.map((w) => ende(w, 0.034, walze(0.006, 0.012, 14))), walze(0.0035, 0.02, 10).rotateX(Math.PI / 2).translate(0, 0.05, 0.022)], ms.chrom),
    netz(bs, "fuss-knopf", () => [raendel(0.009, 0.008, 16).rotateX(Math.PI / 2).translate(0, 0.05, 0.028)], ms.kunststoffSchwarz),
  );
  return gr;
}

/** Aufgemalter Maßstab 0 bis 208 cm: Zentimeterteilung an der rechten Kante, lange Striche alle 20 cm, mittlere alle 10 cm */
function massstabMaterial(bs: Bausatz): MeshStandardMaterial {
  return bs.material("fall:massstab", () => {
    const tex = bs.textur("fall:massstab", () => {
      const b = 128, h = 4096, c = document.createElement("canvas");
      c.width = b; c.height = h;
      const g = c.getContext("2d")!;
      g.fillStyle = "#f4f0df"; g.fillRect(0, 0, b, h);
      g.fillStyle = "#c9c2a6"; g.fillRect(0, 0, 4, h); g.fillRect(b - 3, 0, 3, h);
      g.fillStyle = "#141a26";
      for (let cm = 0; cm <= 208; cm++) {
        const lang = cm % 20 === 0 ? 0.72 : cm % 10 === 0 ? 0.52 : cm % 5 === 0 ? 0.34 : 0.2;
        const dick = cm % 10 === 0 ? 9 : cm % 5 === 0 ? 6 : 4;
        const y = h - (cm / 208) * h;
        g.fillRect(b - b * lang, Math.min(h - dick, y - dick / 2), b * lang, dick);
      }
      const t = materialSatz(bs).canvasTextur(c, { farbe: true });
      t.anisotropy = 8;
      return t;
    });
    return new MeshStandardMaterial({ map: tex, roughness: 0.6 });
  });
}

/** Maßstab (Vorderseite bei z + 4,5 mm) mit Fuß auf dem Tisch und zwei Haltern an der Stativstange (getrennt, sie entfallen in der Fallröhre) */
export function massstab(bs: Bausatz, x: number, z: number, stange: Vector3, tisch: number): { gruppe: Group; halter: Group } {
  const ms = materialSatz(bs), gr = new Group(), halter = new Group();
  const leiste = netz(bs, "leiste", () => [rundQuader(0.05, 2.08, 0.008, 0.001, 1)], ms.alu);
  leiste.position.set(x, 1.04, z);
  const teilung = new Mesh(bs.geometrie("fall:teilung", () => new PlaneGeometry(0.05, 2.08)), massstabMaterial(bs));
  teilung.position.set(x, 1.04, z + 0.0045);
  const fuss = netz(bs, "leiste-fuss", () => [
    rundQuader(0.056, -tisch - 0.006, 0.018, 0.003, 2).translate(x, (tisch - 0.006) / 2 + 0.003, z),
    rundQuader(0.075, 0.007, 0.042, 0.003, 2).translate(x, tisch + 0.0035, z),
  ], ms.guss);
  gr.add(leiste, teilung, fuss);
  for (const y of [0.22, 1.9]) {
    const m = muffe(bs);
    m.position.set(stange.x, y, stange.z);
    m.rotation.y = Math.PI;
    const hinten = new Vector3(x, y, z - 0.008);
    const klammer = netz(bs, "klammer", () => [rundQuader(0.056, 0.016, 0.007, 0.002, 1)], ms.guss);
    klammer.position.copy(hinten);
    halter.add(m, stab(bs, new Vector3(stange.x, y, stange.z), hinten, 0.004, ms.chrom), klammer);
  }
  gr.add(halter);
  return { gruppe: gr, halter };
}

/** Elektromagnet als Auslöser: Polschuh unten (Spitze bei y = 0), Kupferwicklung zwischen roten Flanschen, Anschlusskappe oben */
export function magnet(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group();
  gr.add(
    netz(bs, "magnet-pol", () => [dreh(bs, [[0, 0], [0.006, 0], [0.012, 0.009], [0.012, 0.011]], 24)], ms.chrom),
    netz(bs, "magnet-flansch", () => [walze(0.024, 0.006, 28).translate(0, 0.014, 0), walze(0.024, 0.006, 28).translate(0, 0.042, 0)], ms.blech(0x9c2f2a)),
    new Mesh(bs.geometrie("fall:magnet-wicklung", () => drehkoerper([[0.0205, 0.017], [0.021, 0.028], [0.0205, 0.039]], bs.seg(28), { kachel: [0.016, 0.012] })), ms.kupfer),
    netz(bs, "magnet-kappe", () => [dreh(bs, [[0.017, 0.045], [0.017, 0.054], [0.013, 0.058], [0, 0.058]], 24)], ms.kunststoffSchwarz),
    netz(bs, "magnet-buchsen", () => [-1, 1].map((s) => walze(0.004, 0.006, 10).translate(s * 0.007, 0.059, -0.004)), ms.messing),
  );
  return gr;
}

/** Gabellichtschranke: zwei Köpfe bei x = ±0,09 mit Linsen auf Strahlhöhe y = 0, hinten durch eine Schiene auf dem Tisch verbunden */
export function gabelSchranke(bs: Bausatz, tisch: number): Group {
  const ms = materialSatz(bs), gr = new Group();
  const hinten = -0.088;
  gr.add(
    netz(bs, "schranke-kopf", () => [-1, 1].map((s) => rundQuader(0.026, 0.038, 0.034, 0.005, 3).translate(s * 0.092, 0.001, 0)), ms.blech(0x2f5d8a)),
    netz(bs, "schranke-gestell", () => [
      ...[-1, 1].flatMap((s) => [
        rundQuader(0.018, -tisch - 0.018, 0.018, 0.003, 1).translate(s * 0.094, (tisch - 0.018) / 2, 0),
        rundQuader(0.018, 0.012, -hinten + 0.009, 0.003, 1).translate(s * 0.094, tisch + 0.006, hinten / 2),
      ]),
      rundQuader(0.206, 0.016, 0.022, 0.004, 2).translate(0, tisch + 0.008, hinten),
    ], ms.kunststoffSchwarz),
    netz(bs, "schranke-linse", () => [-1, 1].map((s) => walze(0.006, 0.004, 16).rotateZ(Math.PI / 2).translate(s * 0.078, 0, 0)), ms.chrom),
    schrauben(bs, "fall-schranke", [-1, 1].map((s) => [s * 0.092, 0.0205, 0] as const), 0.0035, "y"),
  );
  return gr;
}

/** Runde Auffangschale aus Alu mit Filzeinlage; Oberseite des Filzes knapp unter y = 0 */
export function auffangschale(bs: Bausatz, tisch: number): Group {
  const ms = materialSatz(bs), gr = new Group();
  const filz = bs.material("fall:filz", () => new MeshStandardMaterial({ color: 0x2e5d45, roughness: 1 }));
  gr.add(
    netz(bs, "schale", () => [dreh(bs, [[0, tisch], [0.056, tisch], [0.058, tisch + 0.006], [0.046, tisch + 0.014], [0.07, -0.009], [0.073, 0], [0.0715, 0.001], [0.068, -0.002], [0.065, -0.003], [0, -0.003]], 48)], ms.alu),
    netz(bs, "filz", () => [walze(0.065, 0.002, 40).translate(0, -0.0018, 0)], filz),
  );
  return gr;
}

/** Drehschieberpumpe: Motor mit Kühlrippen, Pumpenblock mit Ölschauglas, Griff und Grundblech. Ursprung auf dem Tisch */
export function pumpe(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group();
  const quer = (g: BufferGeometry, x: number, y = 0.056) => g.rotateZ(Math.PI / 2).translate(x, y, 0);
  gr.add(
    netz(bs, "pumpe-blech", () => [rundQuader(0.175, 0.01, 0.11, 0.003, 1).translate(0, 0.011, 0)], ms.kunststoffSchwarz),
    netz(bs, "pumpe-gummi", () => [-1, 1].flatMap((x) => [-1, 1].map((z) => walze(0.008, 0.007, 12).translate(x * 0.07, 0.0035, z * 0.04))), ms.gummi),
    netz(bs, "pumpe-motor", () => [
      quer(walze(0.033, 0.082, 28), 0.034),
      ...Array.from({ length: 7 }, (_, i) => quer(walze(0.039, 0.0035, 28), 0.006 + i * 0.0095)),
      quer(walze(0.036, 0.012, 28), 0.079),
    ], ms.blech(0x4a5566)),
    netz(bs, "pumpe-kopf", () => [rundQuader(0.07, 0.076, 0.078, 0.01, 3).translate(-0.043, 0.054, 0), rundQuader(0.044, 0.016, 0.042, 0.005, 2).translate(0.03, 0.022, 0)], ms.blech(0x2f5d8a)),
    netz(bs, "pumpe-metall", () => [
      walze(0.008, 0.014, 14).translate(-0.06, 0.098, 0), walze(0.011, 0.006, 6).translate(-0.06, 0.103, 0),
      new TorusGeometry(0.012, 0.002, 8, 24).translate(-0.043, 0.046, 0.04),
    ], ms.chrom),
    netz(bs, "pumpe-oel", () => [walze(0.011, 0.002, 24).rotateX(Math.PI / 2).translate(-0.043, 0.046, 0.0395)], bs.material("fall:oel", () => new MeshStandardMaterial({ color: 0xc58a1e, roughness: 0.15 }))),
    netz(bs, "pumpe-griff", () => [new TorusGeometry(0.03, 0.004, 8, 24, Math.PI).scale(1, 0.55, 1).translate(0.035, 0.09, 0)], ms.kunststoffSchwarz),
  );
  return gr;
}

/** Vakuumteller mit Fußflansch und geschlossener Deckel der Fallröhre (Radius 0,16), oben ein Belüftungsventil */
export function roehrenFlansche(bs: Bausatz, tisch: number, oben: number): Group {
  const ms = materialSatz(bs), gr = new Group();
  const ventil = (g: BufferGeometry, y: number) => g.translate(0.06, oben + y, 0.05);
  gr.add(
    netz(bs, "flansch-alu", () => [
      dreh(bs, [[0, tisch], [0.154, tisch], [0.178, tisch], [0.178, tisch + 0.012], [0.174, tisch + 0.015], [0.166, tisch + 0.015], [0.166, tisch + 0.008], [0.154, tisch + 0.008], [0.154, tisch + 0.003], [0, tisch + 0.003]], 64),
      dreh(bs, [[0, oben + 0.01], [0.154, oben + 0.01], [0.154, oben], [0.167, oben], [0.167, oben + 0.016], [0.162, oben + 0.019], [0, oben + 0.019]], 64),
    ], ms.alu),
    netz(bs, "flansch-dichtung", () => [new TorusGeometry(0.161, 0.004, 8, 64).rotateX(Math.PI / 2).translate(0, tisch + 0.016, 0), new TorusGeometry(0.161, 0.004, 8, 64).rotateX(Math.PI / 2).translate(0, oben - 0.001, 0)], ms.gummi),
    netz(bs, "ventil", () => [ventil(walze(0.012, 0.012, 16), 0.025), ventil(walze(0.006, 0.014, 12), 0.036)], ms.messing),
    netz(bs, "ventil-knopf", () => [ventil(raendel(0.013, 0.01, 16), 0.047)], ms.kunststoffSchwarz),
  );
  return gr;
}

/** Radial aus dem Fußflansch ragender Saugstutzen (`dreh` um die y-Achse, 0 = +z) */
export function saugstutzen(bs: Bausatz, tisch: number, winkel: number): Group {
  const ms = materialSatz(bs), gr = new Group();
  const radial = (g: BufferGeometry, r: number) => g.rotateX(Math.PI / 2).translate(0, tisch + 0.012, r);
  gr.add(netz(bs, "stutzen", () => [radial(walze(0.0095, 0.03, 16), 0.186), radial(walze(0.0125, 0.009, 6), 0.198)], ms.messing));
  gr.rotation.y = winkel;
  return gr;
}

/** Vakuumdurchführung auf dem Fußflansch: Block von innen nach außen, die Buchsen sitzen auf der Außenfläche bei Radius 0,1925 */
export function durchfuehrungsBlock(bs: Bausatz, tisch: number, winkel: number): Group {
  const ms = materialSatz(bs), gr = new Group();
  gr.add(netz(bs, "durchfuehrungsblock", () => [rundQuader(0.048, 0.024, 0.045, 0.004, 2).translate(0, tisch + 0.012, 0.17)], ms.alu));
  gr.rotation.y = winkel;
  return gr;
}

const bild = (bs: Bausatz, schluessel: string, b: number, h: number, malen: (g: CanvasRenderingContext2D, z: () => number) => void) =>
  bs.textur(schluessel, () => {
    const c = document.createElement("canvas");
    c.width = b; c.height = h;
    malen(c.getContext("2d")!, zufall(23));
    return materialSatz(bs).canvasTextur(c, { farbe: true, wiederholen: true });
  });

/** Werkstoffe der Fallkörper: Holz mit Maserung, Styropor mit Körnung, Papier */
export function koerperStoffe(bs: Bausatz) {
  const holz = bs.material("fall:holzkugel", () => new MeshStandardMaterial({ roughness: 0.45, map: bild(bs, "fall:maser", 512, 256, (g, z) => {
    g.fillStyle = "#c08a52"; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 34; i++) {
      const y = i * 8 + z() * 6, a = 4 + z() * 8, p = z() * 6;
      g.strokeStyle = `rgba(105,62,26,${0.25 + z() * 0.45})`; g.lineWidth = 1 + z() * 3.5;
      g.beginPath();
      for (let x = 0; x <= 512; x += 16) { const yy = y + a * Math.sin((2 * Math.PI * x) / 512 + p) + 3 * Math.sin((6 * Math.PI * x) / 512 + i * 0.3); if (x) g.lineTo(x, yy); else g.moveTo(x, yy); }
      g.stroke();
    }
    g.fillStyle = "rgba(80,45,18,0.3)";
    for (let i = 0; i < 700; i++) g.fillRect(z() * 512, z() * 256, 3 + z() * 6, 1);
  }) }));
  const styropor = bs.material("fall:styropor", () => {
    const map = bild(bs, "fall:perlen", 512, 256, (g, z) => {
      g.fillStyle = "#d9d9d4"; g.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 1500; i++) {
        const x = z() * 512, y = z() * 256, r = 4 + z() * 6, t = Math.round(232 + z() * 23);
        g.fillStyle = `rgb(${t},${t},${t - 4})`; g.strokeStyle = "rgba(120,120,112,0.35)"; g.lineWidth = 1.2;
        g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
      }
    });
    return new MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: 1 });
  });
  const papier = bs.material("fall:papier", () => new MeshStandardMaterial({ roughness: 0.95, map: bild(bs, "fall:papierfaser", 256, 362, (g, z) => {
    g.fillStyle = "#f4f3ee"; g.fillRect(0, 0, 256, 362);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(110,108,96,${z() * 0.09})`; g.fillRect(z() * 256, z() * 362, 1 + z() * 4, 1); }
  }) }));
  const knaeuel = bs.material("fall:knaeuel", () => new MeshStandardMaterial({ color: 0xf1f0ea, roughness: 0.9, flatShading: true }));
  return { holz, styropor, papier, knaeuel };
}

/** Geknülltes Papier: Kugel vom Radius etwa 1 mit Knicken, tiefster Punkt genau bei y = −1 */
export function knaeuelGeometrie(bs: Bausatz): BufferGeometry {
  return bs.geometrie("fall:knaeuel", () => {
    const g = new IcosahedronGeometry(1, 3), p = g.getAttribute("position")!, v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      // gleiche Ecke, gleicher Wert: Die Flächen bleiben geschlossen
      const r = zufall(Math.round((v.x + 2) * 977) * 7919 + Math.round((v.y + 2) * 977) * 131 + Math.round((v.z + 2) * 977))();
      v.multiplyScalar(0.76 + r * 0.34);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    let min = 0;
    for (let i = 0; i < p.count; i++) min = Math.min(min, p.getY(i));
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (-1 / min));
    g.computeVertexNormals();
    return g;
  });
}

/** Abschussgerät: Federrohr zwischen zwei Wangen, Messingmündung bis x = −30 mm (dort berührt sie die Kugel), Spannknopf mit drei Rasten hinten, Auslösehebel. Ursprung wie die Kugelmitte */
export function werfer(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group();
  const quer = (g: BufferGeometry, x: number, y = 0) => g.rotateZ(Math.PI / 2).translate(x, y, 0);
  gr.add(
    netz(bs, "werfer-wangen", () => [
      ...[-1, 1].map((s) => rundQuader(0.13, 0.062, 0.008, 0.003, 2).translate(-0.115, -0.008, s * 0.03)),
      rundQuader(0.13, 0.012, 0.056, 0.003, 1).translate(-0.115, -0.033, 0),
    ], ms.blech(0x2f5d8a)),
    netz(bs, "werfer-rohr", () => [quer(walze(0.0215, 0.12, 28), -0.1175)], ms.alu),
    netz(bs, "werfer-muendung", () => [dreh(bs, [[0.0215, 0], [0.027, 0], [0.027, 0.026], [0.024, 0.029], [0.019, 0.029], [0.017, 0.012], [0, 0.012]], 28).rotateZ(-Math.PI / 2).translate(-0.059, 0, 0)], ms.messing),
    netz(bs, "werfer-stange", () => [quer(walze(0.006, 0.05, 14), -0.2), ...[0, 1, 2].map((i) => quer(walze(0.0085, 0.003, 14), -0.19 - i * 0.01)), walze(0.003, 0.03, 8).translate(-0.085, 0.032, 0)], ms.chrom),
    netz(bs, "werfer-griff", () => [quer(raendel(0.017, 0.016, 20), -0.224 + 0.008), walze(0.0065, 0.012, 14).translate(-0.085, 0.049, 0)], ms.kunststoffSchwarz),
    schrauben(bs, "fall-werfer", [-0.166, -0.064].flatMap((x) => [-0.028, 0.012].map((y) => [x, y, 0.034] as const)), 0.0038),
  );
  return gr;
}

/** Schwerer Fuß des Abschussgeräts: Gussblock mit Gummiauflage und Klemmschraube; Ursprung auf dem Tisch in der Achse der Säule */
export function werferFuss(bs: Bausatz): Group {
  const ms = materialSatz(bs), gr = new Group();
  gr.add(
    netz(bs, "wfuss-guss", () => [rundQuader(0.11, 0.028, 0.13, 0.008, 3).translate(-0.01, 0.019, 0), dreh(bs, [[0.024, 0.03], [0.022, 0.04], [0.018, 0.044], [0.017, 0.056], [0.012, 0.058]], 24)], ms.guss),
    netz(bs, "wfuss-gummi", () => [rundQuader(0.1, 0.006, 0.12, 0.002, 1).translate(-0.01, 0.003, 0)], ms.gummi),
    netz(bs, "wfuss-knopf", () => [raendel(0.009, 0.009, 16).rotateX(Math.PI / 2).translate(0, 0.047, 0.026), walze(0.0035, 0.012, 8).rotateX(Math.PI / 2).translate(0, 0.047, 0.022)], ms.kunststoffSchwarz),
    schrauben(bs, "fall-wfuss", [-0.05, 0.03].flatMap((x) => [-0.05, 0.05].map((z) => [x, 0.033, z] as const)), 0.0045, "y"),
  );
  return gr;
}

/** Becher mit Wandstärke und Randwulst, Boden bei y = 0 */
export function becherGeometrie(bs: Bausatz): BufferGeometry {
  return bs.geometrie("fall:becher", () => dreh(bs, [
    [0, 0], [0.034, 0], [0.035, 0.002], [0.0397, 0.0425], [0.0413, 0.0435], [0.0413, 0.046], [0.0385, 0.046], [0.0375, 0.043], [0.033, 0.005], [0, 0.005],
  ], 32));
}
