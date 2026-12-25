// Bauteile für Optikversuche (Säule mit Klemmfuß, Spiegelfassung, Ringe, Leitungen) und ein Sammler, der Teile je Werkstoff zusammenfasst.
import { BufferGeometry, CatmullRomCurve3, CylinderGeometry, Group, Mesh, TubeGeometry, type Material, type Vector3 } from "three";
import { drehkoerper, rundQuader, verbinde, type Bausatz } from "./bausatz";
import { raendel } from "./laborteile";

type Drei = readonly [number, number, number];

/** Netz, dessen hintere Eckpunkte Kleinteile sind: im Schema wird nur bis `ohne` gezeichnet (kein zusätzlicher Draw Call) */
export interface Kleinteil { geo: BufferGeometry; ohne: number }

/** Sammelt Teile je Werkstoff. `name` muss je Sammler einer Szene verschieden sein. `klein` sind Teile, die nur die Realansicht zeigt */
export function sammler(bs: Bausatz, name: string, merker: Kleinteil[]) {
  const korb = new Map<Material, [BufferGeometry[], BufferGeometry[]]>();
  const lege = (art: 0 | 1, m: Material, g: BufferGeometry, ort: Drei, dreh: Drei) => {
    if (dreh[0]) g.rotateX(dreh[0]);
    if (dreh[1]) g.rotateY(dreh[1]);
    if (dreh[2]) g.rotateZ(dreh[2]);
    g.translate(ort[0], ort[1], ort[2]);
    let l = korb.get(m);
    if (!l) korb.set(m, (l = [[], []]));
    l[art].push(g);
  };
  return {
    teil(m: Material, g: BufferGeometry, ort: Drei = [0, 0, 0], dreh: Drei = [0, 0, 0]) { lege(0, m, g, ort, dreh); },
    klein(m: Material, g: BufferGeometry, ort: Drei = [0, 0, 0], dreh: Drei = [0, 0, 0]) { lege(1, m, g, ort, dreh); },
    fertig(ziel: Group): Group {
      let i = 0;
      for (const [m, [gross, fein]] of korb) {
        const alle = [...gross, ...fein];
        const geo = bs.geometrie(`mi:${name}:${i++}`, () => verbinde(alle));
        if (fein.length) merker.push({ geo, ohne: gross.reduce((n, g) => n + (g.index ?? g.getAttribute("position")).count, 0) });
        ziel.add(new Mesh(geo, m));
        for (const g of alle) g.dispose();
      }
      korb.clear();
      return ziel;
    },
  };
}
export type Sammler = ReturnType<typeof sammler>;

/** Kabel oder Schlauch als runde Röhre, die ohne Zwischenpunkte weich durch die Stützpunkte läuft */
export function leitung(bs: Bausatz, name: string, punkte: Vector3[], mat: Material, radius = 0.0016): Mesh {
  return new Mesh(bs.geometrie(`mi:leitung:${name}`, () => new TubeGeometry(new CatmullRomCurve3(punkte, false, "centripetal"), bs.seg(64, 36), radius, 8, false)), mat);
}

export const walze = (r: number, h: number, seg = 20) => new CylinderGeometry(r, r, h, seg);
export const kasten = (b: number, h: number, t: number, r = 0.0016) => rundQuader(b, h, t, r, 1);

/** Ring mit gefasten Außenkanten, Achse +y, Mitte im Ursprung (Fassung) */
export function ring(ri: number, ra: number, d: number, seg = 36): BufferGeometry {
  const f = Math.min((ra - ri) * 0.25, d * 0.2), h = d / 2;
  return drehkoerper([[ri, -h], [ra - f, -h], [ra, -h + f], [ra, h - f], [ra - f, h], [ri, h], [ri, -h]], seg);
}

export interface Werkstoffe { schwarz: Material; chrom: Material; alu: Material; messing: Material }

/**
 * Säule mit Klemmfuß: Gabel mit Langloch und Innensechskantschraube auf der Lochplatte, Säulenhalter mit Klemmschraube, polierte Säule bis `oben`.
 * `richtung`: Winkel um y, in den die Gabel zeigt (0: +x)
 */
export function saeule(s: Sammler, w: Werkstoffe, x: number, z: number, boden: number, oben: number, richtung = 0): void {
  const c = Math.cos(richtung), n = -Math.sin(richtung);
  const bei = (l: number, y: number): Drei => [x + c * l, y, z + n * l];
  // Fuß: runder Sockel und Gabel
  s.teil(w.schwarz, walze(0.0155, 0.007, 24), [x, boden + 0.0035, z]);
  for (const q of [-1, 1]) s.klein(w.schwarz, kasten(0.03, 0.006, 0.0065), [x + c * 0.025 - n * q * 0.0075, boden + 0.003, z + n * 0.025 + c * q * 0.0075], [0, richtung, 0]);
  s.klein(w.schwarz, kasten(0.007, 0.006, 0.0215), bei(0.042, boden + 0.003), [0, richtung, 0]);
  s.klein(w.chrom, walze(0.0085, 0.0015, 18), bei(0.028, boden + 0.00675));
  s.klein(w.chrom, walze(0.0055, 0.005, 14), bei(0.028, boden + 0.0095));
  s.klein(w.schwarz, walze(0.0025, 0.0054, 6), bei(0.028, boden + 0.0096));
  // Halter mit Bund und Säule
  const h = Math.max(0.008, Math.min(0.026, (oben - boden) * 0.6));
  s.teil(w.schwarz, walze(0.01, h, 22), [x, boden + 0.007 + h / 2, z]);
  s.klein(w.alu, walze(0.0108, 0.003, 22), [x, boden + 0.007 + h, z]);
  const unten = boden + 0.007 + h;
  if (oben > unten) s.teil(w.chrom, walze(0.0058, oben - unten, 18), [x, (oben + unten) / 2, z]);
  // Klemmschraube des Halters, gegenüber der Gabel
  s.klein(w.chrom, walze(0.0022, 0.006, 8), bei(-0.012, boden + 0.007 + h * 0.6), [0, richtung, Math.PI / 2]);
  s.klein(w.messing, raendel(0.005, 0.0055, 14).rotateZ(Math.PI / 2), bei(-0.0145, boden + 0.007 + h * 0.6), [0, richtung, 0]);
}

/**
 * Spiegel in runder Fassung mit Rückplatte und drei Justierschrauben. Spiegelfläche bei z = +0,004, sie zeigt nach +z, Mitte im Ursprung.
 * Unten ein Steg, unter dem die Säule bei z = −0,012 sitzt (Unterkante y = −0,037).
 */
export function spiegelFassung(s: Sammler, w: Werkstoffe, spiegel: Material): void {
  const q = Math.PI / 2;
  s.teil(spiegel, walze(0.025, 0.004, 40), [0, 0, 0.002], [q, 0, 0]);
  s.teil(w.alu, ring(0.025, 0.031, 0.013, 40), [0, 0, -0.0015], [q, 0, 0]);
  s.teil(w.schwarz, walze(0.0262, 0.004, 36), [0, 0, -0.0042], [q, 0, 0]);
  s.klein(w.schwarz, kasten(0.059, 0.059, 0.006, 0.0025), [0, 0, -0.016]);
  s.teil(w.schwarz, kasten(0.04, 0.009, 0.027), [0, -0.0325, -0.0078]);
  for (const [dx, dy] of [[-0.022, 0.022], [0.022, -0.022], [-0.022, -0.022]] as const) {
    s.klein(w.messing, walze(0.0042, 0.003, 14), [dx, dy, -0.0115], [q, 0, 0]);
    s.klein(w.chrom, walze(0.0024, 0.01, 10), [dx, dy, -0.022], [q, 0, 0]);
    s.klein(w.chrom, raendel(0.0062, 0.0055, 18).rotateX(-q), [dx, dy, -0.0238]);
  }
  // Zugfeder zwischen den Platten
  for (let i = 0; i < 4; i++) s.klein(w.chrom, ring(0.0028, 0.0046, 0.0008, 14), [0.02, 0.02, -0.0085 - i * 0.0015], [q, 0, 0]);
}
