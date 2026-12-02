// Rechteckspule für die 3D-Szenen (Plan: docs/physik/plan/3D-REALISMUS.md, Baustein B3, Punkt 3): Leiterschleife und Drehspule im Generator.
// Der Draht läuft als geschlossene, an den Ecken verrundete Kurve (CatmullRomCurve3, closed). Jede Windung ist ein TubeGeometry,
// alle Windungen zusammen werden zu einem einzigen Mesh zusammengeführt (ein Draw Call statt 4 × N Quader).
// Lage: Die Windungsebene ist die xz-Ebene (Seite `breite` entlang x, Seite `tiefe` entlang z), die Windungen liegen in Richtung y übereinander
// (Spulenachse = y). Wer die Achse woanders braucht, dreht die Gruppe.
import { CatmullRomCurve3, BufferGeometry, Mesh, MeshStandardMaterial, TubeGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Bausatz } from "./bausatz";

export interface RechteckSpulenOpt {
  /** Seitenlänge entlang x in m (Mitte des Drahts) */
  breite: number;
  /** Seitenlänge entlang z in m (Mitte des Drahts) */
  tiefe: number;
  /** Zahl der Windungen (jede ist eine eigene Röhre, sichtbar und zählbar) */
  windungen: number;
  /** Abstand der Windungen entlang y in m (Standard 0,0032) */
  abstand?: number;
  /** Drahtradius in m (Standard 0,0015) */
  draht?: number;
  /** Radius der verrundeten Ecken in m (Standard 0,006) */
  ecke?: number;
}

export interface RechteckSpule {
  /** Ein Mesh mit allen Windungen, Mitte im Ursprung (Windungen symmetrisch um y = 0) */
  mesh: Mesh;
  geometrie: BufferGeometry;
}

/** Zusammenführen starrer Teile: gemischt indizierte und nicht indizierte Geometrien vertragen sich nicht, daher alles nicht indiziert */
export function verbinde(teile: BufferGeometry[]): BufferGeometry {
  return mergeGeometries(teile.map((g) => (g.index ? g.toNonIndexed() : g)))!;
}

/** Punkte des abgerundeten Rechtecks in der xz-Ebene (y = 0): je Ecke ein Bogen, dazu die Mitte jeder geraden Seite */
function eckenPunkte(b: number, t: number, r: number): Vector3[] {
  const hx = b / 2, hz = t / 2;
  const rr = Math.min(r, hx * 0.9, hz * 0.9);
  const pts: Vector3[] = [];
  // Ecken gegen den Uhrzeigersinn von oben gesehen: (+x,+z), (−x,+z), (−x,−z), (+x,−z); Bogen von der einen zur anderen Seite
  const ecken: [number, number, number][] = [[hx - rr, hz - rr, 0], [-hx + rr, hz - rr, 90], [-hx + rr, -hz + rr, 180], [hx - rr, -hz + rr, 270]];
  ecken.forEach(([cx, cz, w0], i) => {
    for (let k = 0; k <= 4; k++) {
      const w = ((w0 + (k * 90) / 4) * Math.PI) / 180;
      pts.push(new Vector3(cx + rr * Math.cos(w), 0, cz + rr * Math.sin(w)));
    }
    // Mitte der geraden Seite bis zur nächsten Ecke (hält die Seite gerade)
    const [nx, nz] = ecken[(i + 1) % 4]!;
    const w1 = ((w0 + 90) * Math.PI) / 180;
    const ex = cx + rr * Math.cos(w1), ez = cz + rr * Math.sin(w1);
    const w2 = ((((i + 1) % 4) * 90) * Math.PI) / 180;
    const sx = nx + rr * Math.cos(w2), sz = nz + rr * Math.sin(w2);
    pts.push(new Vector3((ex + sx) / 2, 0, (ez + sz) / 2));
  });
  return pts;
}

/**
 * Rechteckspule aus N Drahtwindungen. Dreiecke: N × (Segmente × 6 × 2), bei 48 Segmenten 576 je Windung, bei schwachem Gerät 30 Segmente.
 * Geometrie je Maß und Windungszahl über den Bausatz geteilt (Schlüssel enthält alle Maße); wer die Windungszahl wechselt, gibt die alte
 * Geometrie auf der Grafikkarte mit `geometrie.dispose()` frei (der Bausatz räumt den Rest beim Entsorgen der Bühne ab).
 * Beispiel: `const s = rechteckspule(bs, { breite: 0.06, tiefe: 0.04, windungen: 4 }); schleife.add(s.mesh);`
 */
export function rechteckspule(bs: Bausatz, opt: RechteckSpulenOpt): RechteckSpule {
  const abstand = opt.abstand ?? 0.0032, rad = opt.draht ?? 0.0015, ecke = opt.ecke ?? 0.006;
  const seg = bs.seg(56, 32);
  const schluessel = `${opt.breite}:${opt.tiefe}:${abstand}:${rad}:${ecke}:${seg}`;
  const draht = bs.material("rechteckspule:draht", () => new MeshStandardMaterial({ color: 0xc8793a, metalness: 0.85, roughness: 0.3 }));
  const einzel = bs.geometrie(`rechteckwindung:${schluessel}`, () => new TubeGeometry(new CatmullRomCurve3(eckenPunkte(opt.breite, opt.tiefe, ecke), true, "centripetal"), seg, rad, 6, true));
  const n = Math.max(1, Math.round(opt.windungen));
  const geo = bs.geometrie(`rechteckspule:${schluessel}:${n}`, () => {
    const teile: BufferGeometry[] = [];
    for (let k = 0; k < n; k++) teile.push(einzel.clone().translate(0, (k - (n - 1) / 2) * abstand, 0));
    return verbinde(teile);
  });
  return { mesh: new Mesh(geo, draht), geometrie: geo };
}
