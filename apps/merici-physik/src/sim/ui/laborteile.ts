// Kleinteile, die Geräte echt aussehen lassen: Gerätegehäuse mit Frontplatte, Drehknopf, Kippschalter, Schrauben, Kordelschraube, Rohrfuß, Kugelgriff,
// Hufeisenmagnet mit Lack, Seil. Alle Maße in Metern, Teile werden je Bühne geteilt (Bausatz). Gleichfarbiges ist zusammengefasst (wenige Draw Calls).
import { BufferGeometry, CylinderGeometry, Group, Matrix4, Mesh, TorusGeometry, Vector3, type Material } from "three";
import { drehkoerper, rundQuader, verbinde, type Bausatz, type Profil } from "./bausatz";
import { materialSatz } from "./material";

/** Drehkörper mit Achse entlang +z (Vorderseite zur Kamera), Fuß bei z = 0 */
export const drehteilZ = (bs: Bausatz, schluessel: string, profil: Profil, seg = 24): BufferGeometry =>
  bs.geometrie(`drehz:${schluessel}`, () => { const g = drehkoerper(profil, bs.seg(seg)); g.rotateX(Math.PI / 2); return g; });

/** Gerändelter Rand: Zylinder mit Rillen, Achse +y, Unterseite bei y = 0 */
export function raendel(r: number, h: number, rillen = 28): BufferGeometry {
  const g = new CylinderGeometry(r, r, h, rillen * 2, 1).translate(0, h / 2, 0);
  const p = g.getAttribute("position")!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z);
    if (d < r * 0.5) continue;
    const k = Math.round((Math.atan2(x, z) / Math.PI) * rillen) % 2 === 0 ? 1 : 0.94;
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  const n = g.toNonIndexed();
  g.dispose();
  n.computeVertexNormals();
  return n;
}

/** Drehknopf mit Rändelrand, Alukappe und Zeigerstrich, Achse +z, Fuß bei z = 0. 3 Draw Calls */
export function drehknopf(bs: Bausatz, r = 0.009): Group {
  const ms = materialSatz(bs), gr = new Group();
  gr.add(
    new Mesh(bs.geometrie(`knopf:${r}`, () => verbinde([raendel(r, r * 0.95, 20), new CylinderGeometry(r * 1.22, r * 1.28, r * 0.16, 28).translate(0, r * 0.08, 0)]).rotateX(Math.PI / 2)), ms.kunststoffSchwarz),
    new Mesh(bs.geometrie(`knopf-kappe:${r}`, () => new CylinderGeometry(r * 0.72, r * 0.8, r * 0.1, 24).rotateX(Math.PI / 2).translate(0, 0, r * 0.99)), ms.alu),
    new Mesh(bs.geometrie(`knopf-strich:${r}`, () => rundQuader(r * 0.12, r * 0.62, r * 0.05, r * 0.02, 1).translate(0, r * 0.4, r * 1.05)), ms.isolierung(0xf3f3f0)),
  );
  return gr;
}

/** Kippschalter mit Sechskantmutter, Hebel nach oben (an) oder unten, Achse +z. `setAn` legt um */
export function kippschalter(bs: Bausatz, groesse = 0.01): { gruppe: Group; setAn(an: boolean): void } {
  const ms = materialSatz(bs), gruppe = new Group(), r = groesse / 2;
  gruppe.add(new Mesh(bs.geometrie(`kipp-mutter:${r}`, () => verbinde([new CylinderGeometry(r, r, r * 0.5, 6).translate(0, r * 0.25, 0), new CylinderGeometry(r * 0.62, r * 0.62, r * 0.9, 16).translate(0, r * 0.45, 0)]).rotateX(Math.PI / 2)), ms.chrom));
  const hebel = new Mesh(bs.geometrie(`kipp-hebel:${r}`, () => new CylinderGeometry(r * 0.42, r * 0.24, r * 2.6, 14).rotateX(Math.PI / 2).translate(0, 0, r * 1.7)), ms.chrom);
  gruppe.add(hebel);
  const setAn = (an: boolean) => { hebel.rotation.x = an ? -0.42 : 0.42; };
  setAn(true);
  return { gruppe, setAn };
}

/** Kopf einer Innensechskant- oder Linsenschraube, Achse +z, Auflage bei z = 0 */
export function schraubenGeometrie(bs: Bausatz, r = 0.0028): BufferGeometry {
  return drehteilZ(bs, `schraube:${r}`, [[r, 0], [r, r * 0.75], [r * 0.86, r * 0.95], [r * 0.5, r * 0.95], [r * 0.46, r * 0.4], [0, r * 0.4]], 14);
}
/** Mehrere Schrauben als ein Mesh. Lage je Schraube [x, y, z], alle zeigen nach `richtung` (Standard +z) */
export function schrauben(bs: Bausatz, schluessel: string, orte: readonly (readonly [number, number, number])[], r = 0.0028, richtung: "x" | "y" | "z" = "z"): Mesh {
  const geo = bs.geometrie(`schrauben:${schluessel}`, () => verbinde(orte.map(([x, y, z]) => {
    const g = schraubenGeometrie(bs, r).clone();
    if (richtung === "y") g.rotateX(-Math.PI / 2);
    if (richtung === "x") g.rotateY(Math.PI / 2);
    return g.translate(x, y, z);
  })));
  return new Mesh(geo, materialSatz(bs).chrom);
}

export interface GehaeuseOpt {
  breite: number;
  hoehe: number;
  tiefe: number;
  /** Lack des Gehäuses (Standard dunkles Blaugrau) */
  farbe?: number;
  /** Farbe der Frontplatte (Standard helles Grau) oder null: ohne eigene Frontplatte */
  front?: number | null;
  /** Lüftungsschlitze in der Oberseite (Standard true) */
  schlitze?: boolean;
  /** Tragegriff oben (Standard false; ragt 0,2 der Breite über das Gerät) */
  griff?: boolean;
}
/**
 * Gerätegehäuse wie bei Netzgeräten und Messverstärkern: Blechhaube mit runden Kanten, eingesetzte Frontplatte mit Schrauben, Gummifüße, Lüftungsschlitze.
 * Unterseite im Ursprung, Vorderseite zeigt nach +z. `vorn`: z der Frontplatte (Anzeigen, Knöpfe und Buchsen dort aufsetzen). 4 bis 5 Draw Calls.
 */
export function gehaeuse(bs: Bausatz, o: GehaeuseOpt): { gruppe: Group; vorn: number } {
  const ms = materialSatz(bs), { breite: b, hoehe: h, tiefe: t } = o, m = Math.min(b, h, t);
  const fuss = Math.min(0.005, h * 0.06), gruppe = new Group(), id = `${b}:${h}:${t}`;
  gruppe.add(new Mesh(bs.geometrie(`gh:${id}`, () => rundQuader(b, h - fuss, t, m * 0.07, 3).translate(0, fuss + (h - fuss) / 2, 0)), ms.blech(o.farbe ?? 0x3d4856)));
  const rand = m * 0.06, vorn = t / 2 + (o.front === null ? 0 : m * 0.008);
  if (o.front !== null) {
    gruppe.add(new Mesh(bs.geometrie(`gh-front:${id}`, () => rundQuader(b - 2 * rand, h - fuss - 2 * rand, m * 0.03, m * 0.012, 2).translate(0, fuss + (h - fuss) / 2, t / 2 - m * 0.007)), ms.blech(o.front ?? 0xb9bfc6)));
    const r = m * 0.022, ex = b / 2 - rand - r * 2.2, ey = (h - fuss) / 2 - rand - r * 2.2, my = fuss + (h - fuss) / 2;
    gruppe.add(schrauben(bs, `gh:${id}`, [-1, 1].flatMap((x) => [-1, 1].map((y) => [x * ex, my + y * ey, vorn] as const)), r));
  }
  gruppe.add(new Mesh(bs.geometrie(`gh-fuss:${id}:${o.schlitze !== false}`, () => {
    const teile: BufferGeometry[] = [];
    for (const x of [-1, 1]) for (const z of [-1, 1]) teile.push(new CylinderGeometry(m * 0.07, m * 0.08, fuss * 1.3, 16).translate(x * (b / 2 - m * 0.14), fuss * 0.65, z * (t / 2 - m * 0.14)));
    if (o.schlitze !== false) for (let i = 0; i < 7; i++) teile.push(rundQuader(b * 0.028, 0.0008, t * 0.5, 0.0003, 1).translate((i - 3) * b * 0.075, h + 0.0001, -t * 0.08));
    return verbinde(teile);
  }), ms.gummi));
  if (o.griff) {
    const g = new Mesh(bs.geometrie(`gh-griff:${id}`, () => {
      const r = b * 0.018, w = b * 0.24;
      const bogen = new TorusGeometry(w, r, 10, 28, Math.PI).applyMatrix4(new Matrix4().makeScale(1, 0.55, 1)).translate(0, h, 0);
      return verbinde([bogen, ...[-1, 1].map((x) => new CylinderGeometry(r * 1.9, r * 2.1, r * 1.4, 16).translate(x * w, h + r * 0.6, 0))]);
    }), ms.kunststoffSchwarz);
    gruppe.add(g);
  }
  return { gruppe, vorn };
}

/** Schwarzer Rahmen um eine Anzeige oder ein Instrument, liegt bei z = 0 auf der Frontplatte auf und steht `tiefe` vor */
export function anzeigeRahmen(bs: Bausatz, breite: number, hoehe: number, tiefe = 0.003): Mesh {
  const k = Math.min(breite, hoehe) * 0.09;
  return new Mesh(bs.geometrie(`rahmen:${breite}:${hoehe}:${tiefe}`, () => verbinde([
    rundQuader(breite + 2 * k, k, tiefe, k * 0.3, 1).translate(0, hoehe / 2 + k / 2, tiefe / 2),
    rundQuader(breite + 2 * k, k, tiefe, k * 0.3, 1).translate(0, -hoehe / 2 - k / 2, tiefe / 2),
    rundQuader(k, hoehe + k, tiefe, k * 0.3, 1).translate(-breite / 2 - k / 2, 0, tiefe / 2),
    rundQuader(k, hoehe + k, tiefe, k * 0.3, 1).translate(breite / 2 + k / 2, 0, tiefe / 2),
  ])), materialSatz(bs).kunststoffSchwarz);
}

/** Kordelschraube (Klemmschraube) mit Gewindestift, Achse +z, Kopf außen, Stift beginnt bei z = 0. 2 Draw Calls */
export function kordelschraube(bs: Bausatz, r = 0.007, stift = 0.012): Group {
  const ms = materialSatz(bs), gr = new Group();
  gr.add(
    new Mesh(bs.geometrie(`kordel-stift:${r}:${stift}`, () => new CylinderGeometry(r * 0.36, r * 0.36, stift, 12).rotateX(Math.PI / 2).translate(0, 0, stift / 2)), ms.chrom),
    new Mesh(bs.geometrie(`kordel-kopf:${r}:${stift}`, () => verbinde([raendel(r, r * 0.8, 18).rotateX(Math.PI / 2).translate(0, 0, stift), new CylinderGeometry(r * 0.62, r * 0.62, r * 0.4, 16).rotateX(Math.PI / 2).translate(0, 0, stift - r * 0.15)])), ms.kunststoffSchwarz),
  );
  return gr;
}

/** Stab zwischen zwei Punkten (Stange, Draht, Faden) */
export function stab(bs: Bausatz, von: Vector3, nach: Vector3, r: number, material: Material, seg = 14): Mesh {
  const l = von.distanceTo(nach);
  const m = new Mesh(bs.geometrie(`stab:${r}:${seg}`, () => new CylinderGeometry(r, r, 1, bs.seg(seg, 8))), material);
  m.scale.y = l;
  m.position.copy(von).add(nach).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), nach.clone().sub(von).normalize());
  return m;
}
