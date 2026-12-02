// Elektronenkanone für die 3D-Szenen (Plan: docs/physik/plan/3D-REALISMUS.md, Baustein B2).
// Aufbau von vorn nach hinten: Anode (Becher mit Lochscheibe, das Loch liegt am Strahlaustritt), Wehnelt-Becher mit Loch, Kathodenhülse,
// Glühwendel. Drei dünne Zuleitungen (Anode, Wehnelt, Wendel) laufen nach unten zu einem Kugelgelenk, darunter steht der feste Stiel
// (Draht) bis zum Quetschfuß im Hals. Die Kanone dreht sich mit dem Winkel zwischen v und B um die senkrechte Achse durch den Austritt,
// der Stiel steht genau auf dieser Achse und bleibt fest: Das Kugelgelenk erklärt, warum sich die Kanone drehen kann.
// Koordinaten der Gruppe: Ursprung am Strahlaustritt (Anodenloch), Strahl nach +x, die Kanone liegt in −x. Maße in m (Bezug ρ = 0,01).
// Nach Material zusammengeführt: Metall, Hülse, Wendel (drei Draw Calls) plus der feste Stiel. Unter 1 100 Dreiecke.
import {
  BufferGeometry, CatmullRomCurve3, CircleGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TubeGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { drehkoerper, type Bausatz, type Profil } from "./bausatz";

export interface KanonenOpt {
  /** Maßstab gegenüber dem Fadenstrahlrohr (ρ = 1 cm): Elektronenbeugung kleiner, z. B. 0,6 (Standard 1) */
  massstab?: number;
  /** Wehnelt-Becher (Standard true; die Kanone der Elektronenbeugung hat keinen) */
  wehnelt?: boolean;
  /** Länge des festen Stiels vom Austritt nach unten in m (Standard 0,088, bis zum Quetschfuß im Fadenstrahlrohr; 0 = kein Stiel) */
  stiel?: number;
}
export interface Kanone {
  /** drehende Gruppe: Ursprung am Austritt, Strahl nach +x. In die Szene hängen und an den Austritt setzen */
  gruppe: Group;
  /** fester Stiel (Draht), Ursprung am Austritt, unter dem Kugelgelenk. In die feste Gruppe (Träger, nur Realansicht) hängen und an den Austritt setzen */
  stiel: Group;
  /** Glühwendel glühen lassen (orange) oder aus (dunkel) */
  heizen(an: boolean): void;
}

/** Profil (Radius r, Tiefe a hinter dem Austritt) als Drehkörper um die x-Achse, Tiefe a liegt in −x */
function achsig(profil: Profil, seg: number): BufferGeometry {
  return drehkoerper(profil, seg, { hart: true }).rotateZ(Math.PI / 2);
}
function verbinde(teile: BufferGeometry[]): BufferGeometry {
  return mergeGeometries(teile.map((g) => (g.index ? g.toNonIndexed() : g)))!;
}
/** dünner Draht entlang einer Kurve durch die Punkte (x = −Tiefe) */
function draht(punkte: [number, number, number][], r: number): BufferGeometry {
  return new TubeGeometry(new CatmullRomCurve3(punkte.map((p) => new Vector3(...p))), 10, r, 4, false);
}

/**
 * Elektronenkanone mit Anode, Wehnelt-Becher, Kathodenhülse und Glühwendel. Alle Teile hängen zusammengeführt in einer Gruppe.
 * Beispiel: `const k = kanone(bs); k.gruppe.position.set(...K.austritt); k.stiel.position.set(...K.austritt); k.heizen(z.heizung);`
 */
export function kanone(bs: Bausatz, opt: KanonenOpt = {}): Kanone {
  const m = opt.massstab ?? 1, wehnelt = opt.wehnelt !== false, stielL = opt.stiel ?? 0.088;
  const seg = bs.seg(18, 12);
  const stahl = bs.material("stahl", () => new MeshStandardMaterial({ color: 0xe2e6ec, metalness: 0.85, roughness: 0.3 }));
  const oxid = bs.material("kathodenoxid", () => new MeshStandardMaterial({ color: 0x3a2418, metalness: 0.1, roughness: 0.85 }));
  const wendelMat = bs.material("wendel", () => new MeshBasicMaterial({ color: 0x5a4a40 }));
  const KN = `${wehnelt ? "w" : "o"}:${seg}`;

  // ---- Metall: Anode, Wehnelt-Becher, Kugelgelenk, Arm und Zuleitungen
  const metall = bs.geometrie(`kanone-metall:${KN}`, () => {
    const teile: BufferGeometry[] = [];
    // Anode: Becher, vorn die Lochscheibe (Loch 1,2 mm Radius am Austritt), dahinter kurze Hülse (Radius 9,5 mm, bleibt in ρ = 1 cm)
    teile.push(achsig([[0.0012, 0], [0.0095, 0], [0.0095, 0.0055], [0.0089, 0.0055], [0.0089, 0.0016], [0.0012, 0.0016], [0.0012, 0]], seg));
    if (wehnelt) {
      // Wehnelt-Becher: Boden mit Loch (0,9 mm) zur Anode hin, hinten offen, Blech 0,6 mm
      teile.push(achsig([[0.0009, 0.0075], [0.0065, 0.0075], [0.0065, 0.0155], [0.0059, 0.0155], [0.0059, 0.0081], [0.0009, 0.0081], [0.0009, 0.0075]], seg));
    }
    // Arm von der Anode zum Kugelgelenk (8 mm) genau unter dem Austritt
    teile.push(new CylinderGeometry(0.0014, 0.0014, 0.0045, 8, 1).translate(0, -0.0105, 0));
    teile.push(new SphereGeometry(0.004, 10, 6).translate(0, -0.015, 0));
    // Zuleitungen: Wehnelt (z leicht vor) und Wendel (z leicht hinter) laufen unter der Kanone zum Kugelgelenk
    if (wehnelt) teile.push(draht([[-0.0152, -0.0062, 0.0012], [-0.0130, -0.0106, 0.0012], [-0.0070, -0.0136, 0.0012], [-0.0020, -0.0142, 0.0008]], 0.00045));
    teile.push(draht([[-0.0265, 0, 0.0020], [-0.0278, -0.0070, -0.0006], [-0.0200, -0.0122, -0.0012], [-0.0100, -0.0140, -0.0010], [-0.0025, -0.0150, -0.0006]], 0.00045));
    return verbinde(teile);
  });
  // ---- Kathodenhülse (matt dunkelbraun, Oxidschicht), sitzt im Wehnelt-Becher
  const huelse = bs.geometrie(`kanone-huelse:${KN}`, () => achsig([[0, 0.0092], [0.003, 0.0092], [0.003, 0.0185], [0, 0.0185]], seg));
  // ---- Glühwendel: zwei Windungen hinter der Hülse, dazu ein glühendes Scheibchen hinter dem Wehnelt-Loch
  const wendel = bs.geometrie("kanone-wendel", () => {
    const pts: Vector3[] = [];
    const n = 24, turns = 3, a0 = 0.0185, a1 = 0.0265, rw = 0.0022;
    for (let i = 0; i <= n; i++) { const t = i / n, w = t * turns * Math.PI * 2; pts.push(new Vector3(-(a0 + (a1 - a0) * t), rw * Math.sin(w), rw * Math.cos(w))); }
    const rohr = new TubeGeometry(new CatmullRomCurve3(pts), 36, 0.0005, 4, false);
    const scheibe = new CylinderGeometry(0.0008, 0.0008, 0.0004, 10, 1).rotateZ(Math.PI / 2).translate(-0.0091, 0, 0);
    return verbinde([rohr, scheibe]);
  });

  const gruppe = new Group();
  gruppe.add(new Mesh(metall, stahl), new Mesh(huelse, oxid), new Mesh(wendel, wendelMat));
  gruppe.scale.setScalar(m);

  // ---- fester Stiel: Draht von der Unterseite des Kugelgelenks bis zum Quetschfuß, auf der Drehachse
  const stiel = new Group();
  if (stielL > 0.02) {
    const geo = bs.geometrie(`kanone-stiel:${stielL}:${m}`, () => {
      const top = 0.0175 * m, l = stielL - top;
      return new CylinderGeometry(0.0013, 0.0013, l, 8, 1).translate(0, -(top + l / 2), 0);
    });
    stiel.add(new Mesh(geo, stahl));
  }
  return {
    gruppe, stiel,
    heizen(an) { wendelMat.color.setHex(an ? 0xff9a4a : 0x5a4a40); },
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Kathode einer Röhre (Franck-Hertz): Nickelhülse mit glühender Oxidfläche vorn und Glühwendel dahinter. Teile der Kanone, ohne Wehnelt und Anode.
// ---------------------------------------------------------------------------------------------------------------------------------------

export interface KathodeOpt {
  /** Radius der Hülse in m (Standard 0,009) */
  radius?: number;
  /** Länge der Hülse in m (Standard 0,010) */
  huelse?: number;
}
export interface Kathode {
  /** Ursprung in der Mitte der Emissionsfläche, die Fläche zeigt nach +x, die Hülse liegt in −x */
  gruppe: Group;
  /** Heizung an (Wendel und Fläche glühen) oder aus */
  heizen(an: boolean): void;
}

/** Kathode mit Hülse (Stahl), glühender Oxidfläche und Glühwendel (zwei bis drei Windungen). Rund 330 Dreiecke, 3 Draw Calls */
export function kathode(bs: Bausatz, opt: KathodeOpt = {}): Kathode {
  const r = opt.radius ?? 0.009, l = opt.huelse ?? 0.010;
  const seg = bs.seg(20, 12);
  const stahl = bs.material("stahl", () => new MeshStandardMaterial({ color: 0xe2e6ec, metalness: 0.85, roughness: 0.3 }));
  const wendelMat = bs.material("wendel", () => new MeshBasicMaterial({ color: 0x5a4a40 }));
  const flaeche = bs.material("kathode-flaeche", () => new MeshBasicMaterial({ color: 0x663311, side: DoubleSide }));
  const huelse = bs.geometrie(`kathode-huelse:${r}:${l}:${seg}`, () => achsig([[0, 0], [r, 0], [r, l], [0.0035, l], [0.0035, l + 0.0005], [0, l + 0.0005]], seg));
  const wendel = bs.geometrie(`kathode-wendel:${r}:${l}`, () => {
    const pts: Vector3[] = [];
    const n = 28, turns = 2.5, a0 = l + 0.0012, a1 = l + 0.0072, rw = r * 0.46;
    for (let i = 0; i <= n; i++) { const t = i / n, w = t * turns * Math.PI * 2; pts.push(new Vector3(-(a0 + (a1 - a0) * t), rw * Math.sin(w), rw * Math.cos(w))); }
    return new TubeGeometry(new CatmullRomCurve3(pts), 40, 0.00055, 4, false);
  });
  const scheibe = bs.geometrie(`kathode-flaeche:${r}:${seg}`, () => new CircleGeometry(r * 0.94, seg));
  const gruppe = new Group();
  gruppe.add(new Mesh(huelse, stahl), new Mesh(wendel, wendelMat));
  const glut = new Mesh(scheibe, flaeche);
  glut.rotation.y = Math.PI / 2;
  glut.position.x = 0.0004;
  gruppe.add(glut);
  return {
    gruppe,
    heizen(an) { flaeche.color.setHex(an ? 0xff7a2a : 0x663311); wendelMat.color.setHex(an ? 0xff9a4a : 0x5a4a40); },
  };
}
