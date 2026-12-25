// Bausatz für realistischere 3D-Szenen, Bausteine B3, B4, B5, B7.
// Zwei Teile: 1. Der Bausatz je Bühne teilt Geometrien, Materialien und Texturen über Schlüssel und räumt alles beim Entsorgen der Bühne auf.
// 2. Wiederverwendbare Bauteile (Spule mit Spulenkörper und Kupferwicklung, Bananenbuchse, Kabel, Grundplatte mit Fase und Füßen,
// Kontaktschatten, Stativstange, Reiter). Alle Maße in Metern, Szenenkoordinaten wie in den Szenen (y nach oben).
// Regeln: Detail kommt aus Textur (Bump) und aus Zusammenführen, nicht aus Dreiecken; geworfene Schatten nur über labor.ts; keine Texturen aus dem Netz.
// Reine Dekoration hängt in einer Gruppe `detail`: Im Schema (heller Grund, klares Lehrbild) wird `detail.visible = false` gesetzt.
import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, Float32BufferAttribute, Group, InstancedMesh, Material, Matrix4, Mesh,
  MeshStandardMaterial, PlaneGeometry, Texture, TubeGeometry, Vector3, type Object3D,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Buehne } from "./buehne";
import { isolierfarbe, materialSatz, type IsolierFarbe } from "./material";

// ---------------------------------------------------------------------------------------------------------------------------------------
// 1. Bausatz je Bühne
// ---------------------------------------------------------------------------------------------------------------------------------------

/**
 * Teilt Geometrien, Materialien und Texturen einer Bühne. Jedes Ding entsteht einmal je Schlüssel (`geometrie("spule:0.15", () => …)`), die Fabrik
 * läuft nur beim ersten Aufruf. `dispose()` gibt alles frei; `bausatzVon(buehne)` hängt das automatisch an das Entsorgen der Bühne.
 * Der Satz lebt je Bühne und nie global: Das Entsorgen einer Szene zerstört sonst die Texturen der nächsten.
 */
export class Bausatz {
  private readonly geos = new Map<string, BufferGeometry>();
  private readonly mats = new Map<string, Material>();
  private readonly texs = new Map<string, Texture>();
  private weg = false;
  constructor(private readonly buehne: Pick<Buehne, "leicht">) {}
  /** schwaches Gerät erkannt: Szenen sparen Bump, Kabel und Segmente (Spule 64 → 40) */
  get leicht(): boolean { return this.buehne.leicht; }
  /** Segmentzahl für runde Bauteile: normal oder bei schwachem Gerät etwas weniger */
  seg(normal: number, schwach = Math.round(normal * 0.62)): number { return this.leicht ? schwach : normal; }
  geometrie<T extends BufferGeometry>(key: string, fabrik: () => T): T {
    let g = this.geos.get(key);
    if (!g) { g = fabrik(); this.geos.set(key, g); }
    return g as T;
  }
  material<T extends Material>(key: string, fabrik: () => T): T {
    let m = this.mats.get(key);
    if (!m) { m = fabrik(); this.mats.set(key, m); }
    return m as T;
  }
  textur<T extends Texture>(key: string, fabrik: () => T): T {
    let t = this.texs.get(key);
    if (!t) { t = fabrik(); this.texs.set(key, t); }
    return t as T;
  }
  /** Zahl der geteilten Dinge (für Tests und die Testseite) */
  get anzahl() { return { geometrien: this.geos.size, materialien: this.mats.size, texturen: this.texs.size }; }
  dispose() {
    if (this.weg) return;
    this.weg = true;
    for (const g of this.geos.values()) g.dispose();
    for (const m of this.mats.values()) {
      // alle Texturplätze des Materials (map, bumpMap, normalMap, alphaMap, roughnessMap, metalnessMap, envMap, emissiveMap …)
      for (const wert of Object.values(m)) { const t = wert as Texture | null; if (t && t.isTexture) t.dispose(); }
      m.dispose();
    }
    for (const t of this.texs.values()) t.dispose();
    this.geos.clear(); this.mats.clear(); this.texs.clear();
  }
}

const SAETZE = new WeakMap<object, Bausatz>();
/** Der Bausatz dieser Bühne (beim ersten Aufruf angelegt, mit dem Entsorgen der Bühne aufgeräumt) */
export function bausatzVon(buehne: Pick<Buehne, "leicht" | "beiEntsorgen">): Bausatz {
  let b = SAETZE.get(buehne);
  if (!b) {
    b = new Bausatz(buehne);
    const satz = b;
    buehne.beiEntsorgen(() => { satz.dispose(); SAETZE.delete(buehne); });
    SAETZE.set(buehne, b);
  }
  return b;
}

/** Kosten eines Teils: Draw Calls (sichtbare Meshes, Instanzen zählen nicht einzeln), Dreiecke (mit Instanzen), verschiedene Geometrien, Materialien, Texturen */
export interface Kosten { aufrufe: number; dreiecke: number; geometrien: number; materialien: number; texturen: number }
export function kosten(wurzel: Object3D): Kosten {
  const geos = new Set<BufferGeometry>(), mats = new Set<Material>(), texs = new Set<Texture>();
  let aufrufe = 0, dreiecke = 0;
  wurzel.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || !visibleChain(o)) return;
    aufrufe++;
    const g = m.geometry;
    geos.add(g);
    const n = (g.index ? g.index.count : (g.attributes.position?.count ?? 0)) / 3;
    dreiecke += n * ((m as InstancedMesh).isInstancedMesh ? (m as InstancedMesh).count : 1);
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      mats.add(mat);
      for (const w of Object.values(mat)) { const t = w as Texture | null; if (t && t.isTexture) texs.add(t); }
    }
  });
  return { aufrufe, dreiecke: Math.round(dreiecke), geometrien: geos.size, materialien: mats.size, texturen: texs.size };
}
function visibleChain(o: Object3D): boolean {
  for (let p: Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// 2. Drehkörper mit Profil (eigener Lathe: harte oder glatte Kanten, Texturkoordinaten in Metern)
// ---------------------------------------------------------------------------------------------------------------------------------------

/** Profil als Folge von [Radius, Höhe] um die y-Achse. Laufrichtung so, dass die Außenseite rechts der Laufrichtung liegt (aufsteigend bei r > 0 = außen) */
export type Profil = ReadonlyArray<readonly [number, number]>;
export interface DrehOpt {
  /** true: jede Profilstrecke hat eigene Normalen (scharfe Kanten, Standard); false: Normalen werden an den Profilpunkten gemittelt (rund) */
  hart?: boolean;
  /** Größe einer Texturkachel in m [entlang des Umfangs, entlang des Profils]: Die Wiederholung folgt dem Maß, ohne Naht am Umfang. Ohne Angabe 0..1 */
  kachel?: readonly [number, number];
}

/** Drehkörper um die y-Achse (x = r·sin φ, z = r·cos φ). Dreiecke: (Profilstrecken) × segmente × 2 */
export function drehkoerper(profil: Profil, segmente: number, opt: DrehOpt = {}): BufferGeometry {
  const hart = opt.hart ?? true;
  const n = profil.length;
  // Normalen der Profilstrecken (r- und y-Anteil) und Bogenlänge
  const sn: [number, number][] = [];
  const bogen: number[] = [0];
  for (let k = 0; k < n - 1; k++) {
    const dr = profil[k + 1]![0] - profil[k]![0], dy = profil[k + 1]![1] - profil[k]![1];
    const l = Math.hypot(dr, dy) || 1;
    sn.push([dy / l, -dr / l]);
    bogen.push(bogen[k]! + Math.hypot(dr, dy));
  }
  const rMax = Math.max(...profil.map((p) => p[0]));
  const nU = opt.kachel ? Math.max(1, Math.round((2 * Math.PI * rMax) / opt.kachel[0])) : 1;
  const vMass = opt.kachel ? opt.kachel[1] : (bogen[n - 1] || 1);
  // Zeilen (Ringe aus Punkten): hart = zwei je Strecke, glatt = einer je Profilpunkt
  interface Zeile { r: number; y: number; nr: number; ny: number; s: number }
  const zeilen: Zeile[] = [];
  const strips: number[] = [];
  if (hart) {
    for (let k = 0; k < n - 1; k++) {
      strips.push(zeilen.length);
      zeilen.push({ r: profil[k]![0], y: profil[k]![1], nr: sn[k]![0], ny: sn[k]![1], s: bogen[k]! });
      zeilen.push({ r: profil[k + 1]![0], y: profil[k + 1]![1], nr: sn[k]![0], ny: sn[k]![1], s: bogen[k + 1]! });
    }
  } else {
    for (let k = 0; k < n; k++) {
      const a = sn[k - 1], b = sn[k];
      let nr = (a?.[0] ?? 0) + (b?.[0] ?? 0), ny = (a?.[1] ?? 0) + (b?.[1] ?? 0);
      const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      zeilen.push({ r: profil[k]![0], y: profil[k]![1], nr, ny, s: bogen[k]! });
      if (k < n - 1) strips.push(k);
    }
  }
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const ring = segmente + 1;
  for (const z of zeilen) {
    for (let i = 0; i <= segmente; i++) {
      const phi = (i / segmente) * Math.PI * 2, sn_ = Math.sin(phi), cs = Math.cos(phi);
      pos.push(z.r * sn_, z.y, z.r * cs);
      nor.push(z.nr * sn_, z.ny, z.nr * cs);
      uv.push((i / segmente) * nU, z.s / vMass);
    }
  }
  for (const a of strips) {
    const b = a + 1;
    for (let i = 0; i < segmente; i++) {
      const a0 = a * ring + i, a1 = a0 + 1, b0 = b * ring + i, b1 = b0 + 1;
      idx.push(a0, a1, b0, a1, b1, b0);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Zusammenführen starrer Teile: ExtrudeGeometry ist nicht indiziert, Zylinder sind es, mergeGeometries verlangt gleiche Art, daher alles nicht indiziert */
export function verbinde(teile: BufferGeometry[]): BufferGeometry {
  return mergeGeometries(teile.map((g) => (g.index ? g.toNonIndexed() : g)))!;
}

/** Quader mit gerundeten Kanten und weichem Glanz darauf, Mitte im Ursprung, UV in Metern. `stufen` 1 (Kleinteile) bis 3 (große, nahe Teile) */
export function rundQuader(b: number, h: number, t: number, radius: number, stufen = 2): BufferGeometry {
  const r = Math.max(1e-5, Math.min(radius, b / 2 - 1e-4, h / 2 - 1e-4, t / 2 - 1e-4));
  const g: BufferGeometry = new RoundedBoxGeometry(b, h, t, stufen, r);
  const p = g.getAttribute("position")!, n = p.count, uv = new Float32Array(n * 2), a = new Vector3(), v = new Vector3(), c = new Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); v.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); v.cross(c);
    const x = Math.abs(v.x), y = Math.abs(v.y), z = Math.abs(v.z);
    for (let k = i; k < i + 3; k++) {
      const px = p.getX(k), py = p.getY(k), pz = p.getZ(k);
      uv[k * 2] = y >= x && y >= z ? px : x >= z ? pz : px;
      uv[k * 2 + 1] = y >= x && y >= z ? pz : py;
    }
  }
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.clearGroups();
  return g;
}

/** Quader mit weicher Kante (Name aus der Zeit der Fase), Mitte im Ursprung. 300 Dreiecke, Kleinteile 108 */
export function fasenQuader(b: number, h: number, t: number, fase: number): BufferGeometry {
  return rundQuader(b, h, t, fase, Math.max(b, h, t) < 0.02 ? 1 : 2);
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// 3. Spule (B3): schwarzer Spulenkörper mit Flanschen, Kupferlackdraht in Lagen (Textur und Bump), Isolierband, Drahtenden, Anschlussblock
// ---------------------------------------------------------------------------------------------------------------------------------------

export interface SpulenOpt {
  /** mittlerer Radius der Wicklung in m (Helmholtz-Spule im Fadenstrahlrohr 0,15) */
  radius: number;
  /** Breite der Wicklung entlang der Achse in m (Standard 0,026) */
  breite?: number;
  /** radiale Dicke der Wicklung in m (Standard 0,03) */
  tiefe?: number;
  /** Abstand der Drähte in m: bestimmt, wie viele Drähte nebeneinander und übereinander erscheinen (Standard 0,0018) */
  draht?: number;
  /** Isolierband um die Mitte: true (gelb), eine Farbe oder false (Standard true) */
  band?: boolean | number;
  /** Anschlussblock mit zwei Buchsen am tiefsten Punkt der Spule samt Drahtenden (Standard true; im Schema mit `detail` ausgeblendet) */
  anschluss?: boolean;
  /** Lage des Anschlussblocks am Rand der Spule als Winkel in Grad in der Ebene der Spule (0 = +x, 90 = oben, −90 = unten, Standard −90).
   *  Die Buchsen zeigen vom Mittelpunkt weg nach außen, die zwei Buchsen sitzen entlang des Randes übereinander (an der Seite also senkrecht untereinander) */
  anschlussWinkel?: number;
  /** Farbe der Buchsen (Standard rot und schwarz) */
  buchsen?: readonly [IsolierFarbe, IsolierFarbe];
}
export interface SpulenTeile {
  /** Spule mit Achse entlang z, Mitte im Ursprung */
  gruppe: Group;
  /** Spulenkörper (schwarz) und Wickelblock (Kupferlack) */
  koerper: Mesh;
  wicklung: Mesh;
  /** Isolierband, Drahtenden, Anschlussblock und Buchsen: reine Dekoration, im Schema ausblenden */
  detail: Group;
  /** Lage der beiden Buchsenmündungen (Koordinaten der Gruppe) */
  buchsenPunkte: [Vector3, Vector3];
}

const FLANSCH = { ueberstand: 0.0025, dicke: 0.002, wand: 0.0015 };

/**
 * Spule mit Wickelkörper. Die Achse liegt entlang z. Beide Helmholtz-Spulen teilen Geometrie und Material (gleiche Maße, gleicher Schlüssel),
 * nur die Position unterscheidet sich. Kupfer ist ein einziges Material (`materialSatz(bs).kupfer`): Wer die Spulen ausblendet, setzt dort `opacity`.
 * Kosten bei Radius 0,15 und 40 Segmenten: Körper etwa 1 000, Wicklung 400, Band 240 Dreiecke, Anschluss etwa 300 (Plan: rund 4 000).
 * Beispiel: `const s = spule(bs, { radius: 0.15 }); s.gruppe.position.z = 0.075; szene.add(s.gruppe);`
 */
export function spule(bs: Bausatz, opt: SpulenOpt): SpulenTeile {
  const ms = materialSatz(bs);
  const R = opt.radius, b = opt.breite ?? 0.026, t = opt.tiefe ?? Math.min(0.03, R * 0.8), draht = opt.draht ?? 0.0018;
  const seg = bs.seg(40, 28);
  const hw = b / 2, rI = R - t / 2, rA = R + t / 2;
  const { ueberstand: fh, dicke: ft, wand: w } = FLANSCH;
  const schluessel = `${R.toFixed(4)}:${b.toFixed(4)}:${t.toFixed(4)}:${seg}`;

  // Spulenkörper: Hülse mit schmalen Wangen innen, schmale Randringe außen (ragen nur wenig über die Wicklung hinaus) und je vier Speichen dazwischen.
  // Die Stirnflächen der Wicklung bleiben zwischen den Speichen sichtbar (Kupfer von vorn), wie bei Lehrmittel-Spulen mit offenem Wickelraum.
  const ci = 0.006, co = Math.min(0.004, t * 0.2);
  const koerperGeo = bs.geometrie(`spulenkoerper:${schluessel}`, () => {
    const teile: BufferGeometry[] = [];
    teile.push(drehkoerper([
      [rI - w, -(hw + ft)], [rI + ci, -(hw + ft)], [rI + ci, -hw], [rI, -hw], [rI, hw], [rI + ci, hw], [rI + ci, hw + ft], [rI - w, hw + ft], [rI - w, -(hw + ft)],
    ], seg));
    for (const sg of [-1, 1]) {
      const y0 = sg < 0 ? -(hw + ft) : hw, y1 = sg < 0 ? -hw : hw + ft;
      // Randring: außen Überstand fh über die Wicklung, innen co breit; Laufrichtung so, dass die Normalen nach außen zeigen
      // drei Flächen genügen (die zur Wicklung zeigende liegt an ihr an und bleibt weg)
      teile.push(drehkoerper(sg < 0 ? [[rA - co, y1], [rA - co, y0], [rA + fh, y0], [rA + fh, y1]] : [[rA + fh, y0], [rA + fh, y1], [rA - co, y1], [rA - co, y0]], seg));
      const l = (rA - co) - (rI + ci) + 0.002, rm = (rI + ci + rA - co) / 2;
      for (let k = 0; k < 4; k++) {
        const bx = new BoxGeometry(l, ft, 0.007);
        bx.translate(rm, (y0 + y1) / 2, 0);
        bx.rotateY(Math.PI / 4 + (k * Math.PI) / 2);
        teile.push(bx);
      }
    }
    return verbinde(teile);
  });
  // Wickelblock: leicht gefaste Ecken, Textur in Metern (acht Drähte je Kachel entlang des Profils, Draht läuft um den Umfang)
  const c = Math.min(0.0015, t / 4), e = 0.0004;
  const wickGeo = bs.geometrie(`wicklung:${schluessel}:${draht}`, () => drehkoerper([
    [rI + 0.0002, -hw + e], [rA - c, -hw + e], [rA, -hw + e + c], [rA, hw - e - c], [rA - c, hw - e], [rI + 0.0002, hw - e],
  ], seg, { kachel: [0.05, draht * 8] }));
  const koerper = new Mesh(koerperGeo, ms.kunststoffSchwarz);
  const wicklung = new Mesh(wickGeo, ms.kupfer);

  // Lathe läuft um y, die Spule soll um z laufen
  const achse = new Group();
  achse.rotation.x = Math.PI / 2; // y → z; φ = 0 zeigt dann nach unten (−y), φ = π nach oben
  achse.add(koerper, wicklung);
  const gruppe = new Group();
  gruppe.add(achse);

  const detail = new Group();
  detail.name = "detail";
  gruppe.add(detail);
  if (opt.band !== false) {
    const bw = Math.min(0.0035, b * 0.15), th = 0.0006;
    const bandGeo = bs.geometrie(`band:${schluessel}`, () => drehkoerper([[rA - 0.0002, -bw], [rA + th, -bw], [rA + th, bw], [rA - 0.0002, bw]], seg));
    const band = new Mesh(bandGeo, ms.isolierung(typeof opt.band === "number" ? opt.band : isolierfarbe("gelb")));
    band.rotation.x = Math.PI / 2;
    detail.add(band);
  }
  const buchsenPunkte: [Vector3, Vector3] = [new Vector3(), new Vector3()];
  if (opt.anschluss !== false) {
    // Anschlussblock am Rand der Spule (Standard unten, an der Seite −25° usw.), die Buchsen zeigen radial nach außen
    const phi = ((opt.anschlussWinkel ?? -90) * Math.PI) / 180;
    const n = new Vector3(Math.cos(phi), Math.sin(phi), 0), tang = new Vector3(-Math.sin(phi), Math.cos(phi), 0);
    const bl = { x: 0.012, y: 0.034, z: b + 2 * ft }; // x: Tiefe radial, y: Länge am Rand, z: Breite entlang der Achse
    const rRand = rA + fh;
    const blockGeo = bs.geometrie(`block:${bl.x}:${bl.y}:${bl.z}`, () => fasenQuader(bl.x, bl.y, bl.z, 0.0015));
    const block = new Mesh(blockGeo, ms.kunststoffSchwarz);
    // Block liegt mit seiner Tiefe (x) radial: lokale x-Achse = n, lokale y-Achse = tang
    block.position.copy(n).multiplyScalar(rRand + bl.x / 2 - 0.0008);
    block.rotation.z = phi;
    detail.add(block);
    const [f1, f2] = opt.buchsen ?? ["rot", "schwarz"];
    const mund = new Vector3(0, 0, 1);
    // die erste Buchse sitzt auf der Seite der positiven Tangente (bei 0° oben, bei −90° rechts), die zweite gegenüber
    [[0.01, f1], [-0.01, f2]].forEach(([d, f], i) => {
      const bu = buchse(bs, f as IsolierFarbe);
      bu.quaternion.setFromUnitVectors(mund, n); // Mündung (+z) nach außen
      const fuss = n.clone().multiplyScalar(rRand + bl.x - 0.0008).addScaledVector(tang, d as number);
      bu.position.copy(fuss);
      detail.add(bu);
      buchsenPunkte[i]!.copy(fuss).addScaledVector(n, 0.0066);
      // Drahtende: kurzer Bogen aus dem Wickelblock (zwischen den Flanschen) radial zum Block
      const zz = (i ? 1 : -1) * hw * 0.5;
      const von = n.clone().multiplyScalar(rA - 0.0006).addScaledVector(tang, (d as number) * 0.9); von.z = zz;
      const mitte = n.clone().multiplyScalar(rA + 0.0016).addScaledVector(tang, (d as number) * 0.95); mitte.z = zz;
      const bis = n.clone().multiplyScalar(rRand + 0.0004).addScaledVector(tang, d as number); bis.z = zz * 0.8;
      const endGeo = bs.geometrie(`drahtende:${schluessel}:${opt.anschlussWinkel ?? -90}:${i}`, () => new TubeGeometry(new CatmullRomCurve3([von, mitte, bis]), 4, 0.0007, 5, false));
      detail.add(new Mesh(endGeo, ms.kupfer));
    });
  }
  return { gruppe, koerper, wicklung, detail, buchsenPunkte };
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// 4. Bananenbuchse, Stecker, Kabel (B4)
// ---------------------------------------------------------------------------------------------------------------------------------------

/**
 * Bananenbuchse (4 mm): farbiger Isolierkragen und Messingring mit Mulde. Mündung zeigt nach +z, Ursprung am Fuß. Etwa 130 Dreiecke, 2 Draw Calls.
 * Beispiel: `const b = buchse(bs, "rot"); b.position.set(0.1, 0, 0); b.rotation.y = Math.PI / 2;`
 */
export function buchse(bs: Bausatz, farbe: IsolierFarbe): Group {
  const ms = materialSatz(bs);
  const seg = bs.seg(20, 12);
  const kragen = bs.geometrie(`buchse-kragen:${seg}`, () => {
    const g = drehkoerper([[0, 0], [0.0075, 0], [0.0075, 0.0042], [0.0066, 0.0052], [0.0049, 0.0052]], seg);
    g.rotateX(Math.PI / 2); // y → z
    return g;
  });
  const ring = bs.geometrie(`buchse-ring:${seg}`, () => {
    const g = drehkoerper([[0.0049, 0.0052], [0.0049, 0.0064], [0.004, 0.0066], [0.0023, 0.0066], [0.0023, 0.003], [0, 0.003]], seg);
    g.rotateX(Math.PI / 2);
    return g;
  });
  const gr = new Group();
  gr.add(new Mesh(kragen, ms.isolierung(isolierfarbe(farbe))), new Mesh(ring, ms.messing));
  return gr;
}

/** Mehrere gleichfarbige Buchsen als zwei InstancedMesh (Draw Calls unabhängig von der Zahl). `matrizen`: Lage je Buchse (Mündung +z) */
export function buchsenSatz(bs: Bausatz, farbe: IsolierFarbe, matrizen: readonly Matrix4[]): Group {
  const proto = buchse(bs, farbe);
  const gr = new Group();
  for (const kind of proto.children) {
    const m = kind as Mesh;
    const inst = new InstancedMesh(m.geometry, m.material, matrizen.length);
    matrizen.forEach((mat, i) => inst.setMatrixAt(i, mat));
    inst.instanceMatrix.needsUpdate = true;
    gr.add(inst);
  }
  return gr;
}

/** Bananenstecker (Hülse mit Stift), Ursprung am Kabelende, Stift zeigt nach +z. Etwa 90 Dreiecke, 2 Draw Calls */
export function stecker(bs: Bausatz, farbe: IsolierFarbe): Group {
  const ms = materialSatz(bs);
  const seg = bs.seg(16, 10);
  const huelse = bs.geometrie(`stecker-huelse:${seg}`, () => {
    const g = drehkoerper([[0, -0.006], [0.0021, -0.006], [0.0026, -0.001], [0.0044, 0.0005], [0.0052, 0.002], [0.0052, 0.006], [0.0047, 0.0068], [0.0047, 0.0078], [0.0054, 0.0086], [0.0054, 0.0165], [0.0042, 0.019], [0, 0.019]], seg);
    g.rotateX(Math.PI / 2);
    return g;
  });
  const stift = bs.geometrie(`stecker-stift:${seg}`, () => {
    const g = drehkoerper([[0.0019, 0.019], [0.0019, 0.031], [0.0012, 0.0325], [0, 0.0325]], seg);
    g.rotateX(Math.PI / 2);
    return g;
  });
  const gr = new Group();
  gr.add(new Mesh(huelse, ms.isolierung(isolierfarbe(farbe))), new Mesh(stift, ms.messing));
  return gr;
}

export interface KabelOpt {
  /** Durchhang in m in der Mitte (Standard 5 % der Länge) */
  durchhang?: number;
  /** Zwischenpunkte, durch die das Kabel läuft (z. B. um Geräte herum nach hinten) */
  via?: readonly Vector3[];
  /** Radius des Kabels in m (Standard 0,0016) */
  radius?: number;
  /** Höhe der Tischplatte: Das Kabel liegt darauf auf und taucht nie darunter */
  boden?: number;
  /** weiche Kurve nur durch Enden und `via` (ohne die eingeschobenen Durchhangpunkte, die bei vielen Zwischenpunkten Knicke geben) */
  glatt?: boolean;
  /** Stecker an den Enden (Standard true) */
  stecker?: boolean;
}

/**
 * Kabel als Röhre entlang einer Kurve mit leichtem Durchhang, Stecker in Kabelfarbe an beiden Enden. 288 Dreiecke (24 × 6 × 2) + Stecker.
 * Farbregel: rot Plus, blau oder schwarz Minus, grün Erde. Kabel laufen nach hinten oder zur Seite und nie durch Strahl, Skala oder Schilder.
 * Beispiel: `szene.add(kabel(bs, new Vector3(0, 0, 0), new Vector3(0.3, 0, -0.2), "rot", { durchhang: 0.03 }))` (Gruppe `detail` verwenden).
 */
export function kabel(bs: Bausatz, von: Vector3, nach: Vector3, farbe: IsolierFarbe, opt: KabelOpt = {}): Group {
  const ms = materialSatz(bs);
  const laenge = von.distanceTo(nach);
  const dh = opt.durchhang ?? laenge * 0.05;
  const punkte = [von.clone(), ...(opt.via ?? []).map((v) => v.clone()), nach.clone()];
  // Durchhang: Zwischenpunkte zwischen allen Nachbarn, in der Mitte am tiefsten (Parabel)
  const dicht: Vector3[] = [];
  for (let i = 0; i < punkte.length - 1; i++) {
    const a = punkte[i]!, c = punkte[i + 1]!;
    dicht.push(a);
    if (!opt.glatt) for (const f of [0.33, 0.66]) {
      const p = a.clone().lerp(c, f);
      p.y -= dh * 4 * f * (1 - f) * (a.distanceTo(c) / Math.max(laenge, 1e-6));
      dicht.push(p);
    }
  }
  dicht.push(punkte[punkte.length - 1]!);
  if (opt.boden !== undefined) for (const p of dicht.slice(1, -1)) p.y = Math.max(p.y, opt.boden + (opt.radius ?? 0.0016));
  const kurve = new CatmullRomCurve3(dicht, false, "centripetal");
  const gr = new Group();
  const geo = new TubeGeometry(kurve, bs.seg(48, 24), opt.radius ?? 0.0016, 8, false);
  gr.add(new Mesh(geo, ms.isolierung(isolierfarbe(farbe))));
  if (opt.stecker !== false) {
    const z = new Vector3(0, 0, 1);
    const anfang = stecker(bs, farbe), ende = stecker(bs, farbe);
    anfang.position.copy(von); anfang.quaternion.setFromUnitVectors(z, kurve.getTangent(0).negate());
    ende.position.copy(nach); ende.quaternion.setFromUnitVectors(z, kurve.getTangent(1));
    gr.add(anfang, ende);
  }
  return gr;
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// 5. Grundplatte, Kontaktschatten, Stativstange, Reiter (B5)
// ---------------------------------------------------------------------------------------------------------------------------------------

export interface PlattenOpt {
  /** Dicke der Platte in m (Standard 0,012) */
  hoehe?: number;
  /** Fase in m (Standard 0,002) */
  fase?: number;
  /** vier Gummifüße (Standard true), Höhe 6 mm */
  fuesse?: boolean;
  /** Material der Platte (Standard lackiertes Blech, dunkel) */
  material?: Material;
}
export interface Platte {
  /** Ursprung auf dem Boden (Unterkante der Füße), Mitte der Platte bei x = z = 0 */
  gruppe: Group;
  /** Höhe der Oberseite über dem Boden in m */
  oberseite: number;
}

/**
 * Grundplatte mit Fase und vier Gummifüßen statt eines rohen Quaders. Rund 190 Dreiecke, 2 Draw Calls (Platte, Füße zusammengeführt).
 * Beispiel: `const p = grundplatte(bs, 0.4, 0.25); geraet.position.y = p.oberseite; szene.add(p.gruppe);`
 */
export function grundplatte(bs: Bausatz, breite: number, tiefe: number, opt: PlattenOpt = {}): Platte {
  const ms = materialSatz(bs);
  const h = opt.hoehe ?? 0.012, fase = opt.fase ?? 0.002, fuss = opt.fuesse !== false;
  const fh = fuss ? 0.006 : 0;
  const gr = new Group();
  const geo = bs.geometrie(`platte:${breite}:${tiefe}:${h}:${fase}`, () => fasenQuader(breite, h, tiefe, fase));
  const platte = new Mesh(geo, opt.material ?? ms.blech(0x23262d));
  platte.position.y = fh + h / 2;
  gr.add(platte);
  if (fuss) {
    const fussGeo = bs.geometrie(`fuesse:${breite}:${tiefe}`, () => {
      const teile: BufferGeometry[] = [];
      const ix = breite / 2 - 0.025, iz = tiefe / 2 - 0.025;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const c = new CylinderGeometry(0.009, 0.0105, fh, 10, 1);
        c.translate(sx * ix, fh / 2, sz * iz);
        teile.push(c);
      }
      return verbinde(teile);
    });
    gr.add(new Mesh(fussGeo, ms.gummi));
  }
  return { gruppe: gr, oberseite: fh + h };
}

/**
 * Kontaktschatten: Quad mit weichem Verlauf unter dem Gerät, ersetzt Echtzeitschatten. Ein Draw Calls, Textur und Material je Bühne einmal.
 * breite und tiefe: Maße des Geräts; das Quad ist etwas größer. Legt sich knapp über den Boden (y = 0,0004), zeichnet vor den anderen Durchsichtigen.
 * Beispiel: `const s = kontaktschatten(bs, 0.4, 0.25); szene.add(s);`
 */
export function kontaktschatten(bs: Bausatz, breite: number, tiefe: number, staerke = 0.6): Mesh {
  const tex = bs.textur("kontaktschatten", () => {
    const n = 128, c = document.createElement("canvas");
    c.width = c.height = n;
    const g = c.getContext("2d")!;
    const bild = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1;
      const d = Math.pow(Math.pow(Math.abs(u), 4) + Math.pow(Math.abs(v), 4), 0.25); // abgerundetes Rechteck
      const k = Math.min(1, Math.max(0, (1 - d) / 0.6));
      const a = k * k * (3 - 2 * k);
      const i = (y * n + x) * 4;
      bild.data[i] = bild.data[i + 1] = bild.data[i + 2] = 0; bild.data[i + 3] = Math.round(255 * a);
    }
    g.putImageData(bild, 0, 0);
    return materialSatz(bs).canvasTextur(c, { farbe: false, mipmaps: false });
  });
  const mat = bs.material(`kontaktschatten:${staerke}`, () => materialSatz(bs).schattenMaterial(tex, staerke));
  const geo = bs.geometrie("kontaktschatten", () => { const g = new PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; });
  const m = new Mesh(geo, mat);
  m.scale.set(breite * 1.3, 1, tiefe * 1.3);
  m.position.y = 0.0004;
  m.renderOrder = -10;
  return m;
}

export interface StativOpt {
  hoehe: number;
  /** Radius der Stange in m (Standard 0,005) */
  radius?: number;
  /** runder Standfuß mit Gummiauflage (Standard true) */
  fuss?: boolean;
}

/** Stativstange (Zylinder, Stahl) mit optionalem Standfuß. Ursprung auf dem Boden. Etwa 90 Dreiecke, 2 bis 3 Draw Calls */
export function stativstange(bs: Bausatz, opt: StativOpt): Group {
  const ms = materialSatz(bs);
  const r = opt.radius ?? 0.005;
  const gr = new Group();
  const stange = bs.geometrie(`stange:${opt.hoehe}:${r}`, () => { const y0 = opt.fuss === false ? 0 : 0.014; return drehkoerper([[r, y0], [r, y0 + opt.hoehe - r * 0.4], [r * 0.6, y0 + opt.hoehe], [0, y0 + opt.hoehe]], bs.seg(20, 12)); });
  gr.add(new Mesh(stange, ms.chrom));
  if (opt.fuss !== false) {
    const platte = bs.geometrie("stativfuss", () => drehkoerper([[0.058, 0.004], [0.06, 0.006], [0.06, 0.011], [0.057, 0.0145], [0.03, 0.018], [0.013, 0.022], [0.0115, 0.032], [0.0095, 0.034], [0, 0.034]], bs.seg(40, 24)));
    const gummi = bs.geometrie("stativfuss-gummi", () => new CylinderGeometry(0.052, 0.05, 0.006, bs.seg(24, 14), 1).translate(0, 0.003, 0));
    gr.add(new Mesh(platte, ms.guss), new Mesh(gummi, ms.gummi));
  }
  return gr;
}

/** Griff einer Klemmschraube: Nabe mit zwei runden Flügeln, Achse z */
const fluegel = (z: number): BufferGeometry => verbinde([
  new CylinderGeometry(0.0045, 0.005, 0.008, 16, 1).rotateX(Math.PI / 2).translate(0, 0, z),
  rundQuader(0.021, 0.0065, 0.0042, 0.002, 2).translate(0, 0, z + 0.001),
]);

/** Muffe: Klemmblock mit Rändelschraube, die auf einer Stativstange sitzt (Stange entlang y, Querstab entlang +x). Etwa 100 Dreiecke, 2 Draw Calls */
export function muffe(bs: Bausatz): Group {
  const ms = materialSatz(bs);
  const block = bs.geometrie("muffe-block", () => verbinde([rundQuader(0.03, 0.022, 0.024, 0.004, 3), new CylinderGeometry(0.0065, 0.0065, 0.004, 18).rotateX(Math.PI / 2).translate(0, 0, 0.0128)]));
  const schraube = bs.geometrie("muffe-schraube", () => {
    const teile = [
      new CylinderGeometry(0.0028, 0.0028, 0.016, 8, 1).rotateX(Math.PI / 2).translate(0, 0, 0.018),
      fluegel(0.0265),
    ];
    return verbinde(teile);
  });
  const gr = new Group();
  gr.add(new Mesh(block, ms.guss), new Mesh(schraube, ms.kunststoffSchwarz));
  return gr;
}

export interface ReiterOpt {
  /** Länge des Fußes entlang der Schiene (x) in m (Standard 0,06) */
  laenge?: number;
  /** Breite quer zur Schiene (z) in m (Standard 0,05) */
  breite?: number;
  /** Höhe des Stiels über dem Fuß in m (Standard 0,06) */
  stiel?: number;
}

/**
 * Reiter für die optische Bank: Fuß mit Fase, Klemmschraube mit Rändelkopf und Stiel. Ursprung an der Unterseite des Fußes, Stiel nach +y.
 * Gleiche Maße teilen Geometrie. Etwa 130 Dreiecke, 2 Draw Calls (Alu, Schraube).
 * Beispiel: `const r = reiter(bs, { stiel: 0.07 }); r.position.set(0.2, schiene.oberseite, 0);`
 */
export function reiter(bs: Bausatz, opt: ReiterOpt = {}): Group {
  const ms = materialSatz(bs);
  const L = opt.laenge ?? 0.06, B = opt.breite ?? 0.05, S = opt.stiel ?? 0.06;
  const alu = bs.geometrie(`reiter-alu:${L}:${B}:${S}`, () => {
    const fuss = rundQuader(L, 0.014, B, 0.0028, 3).translate(0, 0.007, 0);
    const stiel = drehkoerper([[0.0105, 0.0138], [0.0105, 0.021], [0.0095, 0.0225], [0.0065, 0.0225], [0.0065, 0.014 + S], [0, 0.014 + S]], bs.seg(22, 12));
    return verbinde([fuss, stiel]);
  });
  const schraube = bs.geometrie(`reiter-schraube:${B}`, () => {
    const teile = [
      new CylinderGeometry(0.0035, 0.0035, 0.018, 8, 1).rotateX(Math.PI / 2).translate(0, 0.008, B / 2 + 0.006),
      fluegel(B / 2 + 0.018).translate(0, 0.008, 0),
    ];
    return verbinde(teile);
  });
  const gr = new Group();
  gr.add(new Mesh(alu, ms.alu), new Mesh(schraube, ms.kunststoffSchwarz));
  return gr;
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// 6. Zusammenfassen mit Eckenfarben (spart Draw Calls)
// ---------------------------------------------------------------------------------------------------------------------------------------

/**
 * Fasst alle Meshes unterhalb von `wurzel` (Lage relativ zur Wurzel) zu EINEM Mesh zusammen. Die Farbe jedes Teils (Farbe seines Materials) wird als
 * Eckenfarbe übernommen, das Ergebnis nutzt ein gemeinsames Material mit Eckenfarben (mäßig glänzend). Gedacht für reine Dekoration aus vielen
 * kleinen Teilen (Buchsen, Stecker, Kabel, Band): ein Draw Call statt Dutzender. Die Geometrie wird unter `schluessel` im Bausatz geteilt.
 * Die Eingangs-Meshes werden nicht verändert, der Aufrufer entfernt sie danach aus der Wurzel.
 */
export function verschmelzeFarbig(bs: Bausatz, wurzel: Object3D, schluessel: string): Mesh {
  const geo = bs.geometrie(`farbig:${schluessel}`, () => {
    wurzel.updateWorldMatrix(true, true);
    const zurueck = new Matrix4().copy(wurzel.matrixWorld).invert();
    const teile: BufferGeometry[] = [];
    wurzel.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as MeshStandardMaterial;
      const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone());
      for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal" && name !== "uv") g.deleteAttribute(name);
      g.applyMatrix4(new Matrix4().multiplyMatrices(zurueck, m.matrixWorld));
      const n = g.attributes.position!.count, c = mat.color ?? { r: 1, g: 1, b: 1 };
      const farben = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { farben[i * 3] = c.r; farben[i * 3 + 1] = c.g; farben[i * 3 + 2] = c.b; }
      g.setAttribute("color", new Float32BufferAttribute(farben, 3));
      teile.push(g);
    });
    const ergebnis = mergeGeometries(teile)!;
    for (const t of teile) t.dispose();
    return ergebnis;
  });
  const mat = bs.material("eckenfarben", () => new MeshStandardMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.45 }));
  return new Mesh(geo, mat);
}
