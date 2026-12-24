// Kleine Figuren des Schattenlabors: Vampir, Eule, Sonnenblume, Chamäleon, Maus und Kater. `stelle(gut, t)`: gut = 1 fühlt sich wohl, 0 gar nicht.
// Alle stehen auf dem Boden, schauen nach +z (zur Kamera) und sind etwa 1 hoch.
import { ConeGeometry, CapsuleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector3, type Material } from "three";
import { matt, teil, type Stoffe } from "./requisiten";

export interface Figur { gruppe: Group; stelle(gut: number, t: number): void }

/** etwas Eigenleuchten, damit man die Figur auch im Schatten erkennt */
const stoff = (color: number, eigen = 0.16, roughness = 0.85) => new MeshStandardMaterial({ color, roughness, emissive: color, emissiveIntensity: eigen });
const weiss = () => new MeshBasicMaterial({ color: 0xfffbef });
const schwarz = () => new MeshBasicMaterial({ color: 0x17121f });

function augen(an: Group, x: number, y: number, z: number, r: number) {
  const w = weiss(), s = schwarz();
  const paar = [-x, x].map((px) => {
    const a = new Group();
    a.position.set(px, y, z);
    const p = new Mesh(new SphereGeometry(r * 0.5, 14, 10).scale(1, 1, 0.5), s);
    p.position.z = r * 0.42;
    a.add(new Mesh(new SphereGeometry(r, 18, 14).scale(1, 1, 0.5), w), p);
    an.add(a);
    return a;
  });
  return (offen: number, t: number) => { const zu = Math.sin(t * 1.6 + x * 40) > 0.98 ? 0.12 : 1; paar.forEach((a) => { a.scale.y = Math.max(0.1, offen * zu); }); };
}
function mund(an: Group, y: number, z: number, r: number) {
  const m = new Mesh(new TorusGeometry(r, r * 0.22, 8, 16, Math.PI), schwarz());
  m.position.set(0, y, z);
  an.add(m);
  return (froh: boolean) => { m.rotation.z = froh ? Math.PI : 0; };
}

export function vampir(): Figur {
  const gruppe = new Group(), k = new Group();
  gruppe.add(k);
  const umhang = stoff(0x3b2a63), haut = stoff(0xcfe0c8, 0.2), haar = stoff(0x1f1a2c), rot = stoff(0xc4283a);
  k.add(teil(new ConeGeometry(0.29, 0.66, 28), umhang, 0, 0.33, 0), teil(new SphereGeometry(0.23, 28, 20), haut, 0, 0.68, 0));
  const kragen = teil(new ConeGeometry(0.27, 0.22, 24, 1, true, Math.PI * 0.35, Math.PI * 1.3), rot, 0, 0.54, 0); kragen.rotation.x = Math.PI; kragen.material = Object.assign(rot, { side: 2 });
  const kappe = teil(new SphereGeometry(0.242, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), haar, 0, 0.69, -0.015);
  k.add(kragen, kappe);
  for (const x of [-0.22, 0.22]) { const o = teil(new ConeGeometry(0.05, 0.15, 12), haut, x, 0.74, 0); o.rotation.z = x > 0 ? -0.7 : 0.7; k.add(o); }
  for (const x of [-0.045, 0.045]) { const z = new Mesh(new ConeGeometry(0.017, 0.055, 8), weiss()); z.position.set(x, 0.575, 0.215); z.rotation.x = Math.PI; k.add(z); }
  const a = augen(k, 0.085, 0.7, 0.195, 0.06), m = mund(k, 0.605, 0.205, 0.055);
  return { gruppe, stelle(gut, t) { const wohl = gut >= 0.999; k.position.x = wohl ? 0 : 0.018 * Math.sin(t * 34) * (1 - gut * 0.6); k.rotation.y = wohl ? 0.25 * Math.sin(t * 1.4) : 0; k.position.y = wohl ? 0.03 * Math.abs(Math.sin(t * 3)) : 0; a(wohl ? 1 : 0.35, t); m(wohl); } };
}

export function eule(): Figur {
  const gruppe = new Group(), k = new Group();
  gruppe.add(k);
  const braun = stoff(0x8a5a34), hell = stoff(0xe3c08d), gelb = stoff(0xf2a71b);
  k.add(teil(new SphereGeometry(0.3, 32, 24).scale(1, 1.35, 0.9), braun, 0, 0.44, 0), teil(new SphereGeometry(0.22, 28, 20).scale(1, 1.25, 0.6), hell, 0, 0.36, 0.14));
  for (const x of [-1, 1]) {
    const o = teil(new ConeGeometry(0.075, 0.2, 14), braun, x * 0.17, 0.83, 0); o.rotation.z = -x * 0.35;
    const f = teil(new SphereGeometry(0.17, 20, 16).scale(0.35, 1.5, 0.9), braun, x * 0.3, 0.42, 0); f.rotation.z = x * 0.15;
    k.add(o, f, teil(new SphereGeometry(0.125, 24, 16).scale(1, 1, 0.4), hell, x * 0.11, 0.64, 0.2), teil(new SphereGeometry(0.06, 12, 8).scale(1, 0.5, 1.4), gelb, x * 0.1, 0.03, 0.12));
  }
  const s = teil(new ConeGeometry(0.045, 0.12, 12), gelb, 0, 0.55, 0.29); s.rotation.x = Math.PI * 0.85; k.add(s);
  const a = augen(k, 0.11, 0.65, 0.245, 0.09);
  return { gruppe, stelle(gut, t) { const wohl = gut >= 0.999; a(wohl ? 1 : 0.3, t); k.rotation.z = wohl ? 0.08 * Math.sin(t * 2) : 0; k.rotation.y = wohl ? 0.3 * Math.sin(t * 0.9) : 0; } };
}

export function sonnenblume(): Figur {
  const gruppe = new Group(), oben = new Group();
  const topf = stoff(0xb7603a, 0.1), gruen = stoff(0x3f8f3c), gelb = stoff(0xf7c21c), braun = stoff(0x5b3820);
  gruppe.add(teil(new CylinderGeometry(0.21, 0.15, 0.25, 28), topf, 0, 0.125, 0), teil(new CylinderGeometry(0.23, 0.23, 0.05, 28), topf, 0, 0.25, 0), oben);
  oben.position.y = 0.26;
  oben.add(teil(new CylinderGeometry(0.022, 0.026, 0.45, 10), gruen, 0, 0.2, 0));
  for (const x of [-1, 1]) { const b = teil(new SphereGeometry(0.1, 16, 10).scale(1.3, 0.22, 0.6), gruen, x * 0.12, 0.17, 0); b.rotation.z = x * 0.5; oben.add(b); }
  const kopf = new Group();
  kopf.position.set(0, 0.45, 0.03);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, p = teil(new SphereGeometry(0.1, 12, 8).scale(1.1, 0.5, 0.18), gelb, 0.2 * Math.cos(a), 0.2 * Math.sin(a), 0); p.rotation.z = a; kopf.add(p); }
  kopf.add(teil(new SphereGeometry(0.15, 28, 18).scale(1, 1, 0.45), braun, 0, 0, 0.02));
  oben.add(kopf);
  const a = augen(kopf, 0.055, 0.03, 0.08, 0.035), m = mund(kopf, -0.045, 0.085, 0.04);
  let l = 0;
  return { gruppe, stelle(gut, t) { const wohl = gut >= 0.999; l += ((wohl ? 1 : gut * 0.4) - l) * 0.1; kopf.rotation.x = 0.95 * (1 - l) - 0.25; kopf.position.y = 0.45 - 0.09 * (1 - l); oben.rotation.z = 0.06 * l * Math.sin(t * 2.2); a(wohl ? 1 : 0.4, t); m(wohl); } };
}

export function chamaeleon(): Figur {
  const gruppe = new Group(), k = new Group();
  gruppe.add(k);
  // rein weiß: Die Farbe kommt nur vom Licht
  const w: Material = matt(0xcfcfcf, 0.9);
  k.add(teil(new SphereGeometry(0.24, 32, 22).scale(1.25, 1, 0.8), w, 0, 0.36, 0), teil(new SphereGeometry(0.18, 28, 20), w, 0.26, 0.58, 0.08), teil(new ConeGeometry(0.13, 0.24, 20), w, 0.2, 0.76, 0.03));
  const schwanz = new CatmullRomCurve3(Array.from({ length: 22 }, (_, i) => { const a = i * 0.42, r = 0.2 * (1 - i / 26); return new Vector3(-0.36 - r * Math.sin(a), 0.36 - 0.2 + r * Math.cos(a), 0); }));
  k.add(teil(new TubeGeometry(schwanz, 80, 0.045, 12), w));
  for (const [x, z] of [[-0.16, 0.12], [0.16, 0.12], [-0.16, -0.12], [0.16, -0.12]] as const) k.add(teil(new CapsuleGeometry(0.045, 0.16, 6, 12), w, x, 0.12, z));
  const kopf = new Group(); kopf.position.set(0.26, 0.58, 0.08); k.add(kopf);
  const a = augen(kopf, 0.09, 0.04, 0.15, 0.06), m = mund(kopf, -0.055, 0.165, 0.055);
  return { gruppe, stelle(gut, t) { const wohl = gut >= 0.999; a(1, t); m(wohl); k.position.y = wohl ? 0.06 * Math.abs(Math.sin(t * 5)) : 0; kopf.rotation.y = 0.15 * Math.sin(t * 1.1); } };
}

/** Maus als Schattenspielerin: Kopf mit großen Ohren, Mitte des Kopfs auf y = 0.62 */
export function maus(): Group {
  const g = new Group(), grau = stoff(0x9aa0ad, 0.05), rosa = stoff(0xf0a5b5, 0.05);
  g.add(teil(new SphereGeometry(0.27, 32, 24).scale(1, 1.05, 0.9), grau, 0, 0.27, 0), teil(new SphereGeometry(0.24, 32, 24), grau, 0, 0.62, 0));
  for (const x of [-1, 1]) { const o = teil(new CylinderGeometry(0.17, 0.17, 0.05, 36).rotateX(Math.PI / 2), grau, x * 0.23, 0.84, 0); g.add(o, teil(new CylinderGeometry(0.12, 0.12, 0.055, 32).rotateX(Math.PI / 2), rosa, x * 0.23, 0.84, 0.004)); }
  g.add(teil(new SphereGeometry(0.04, 14, 10), rosa, 0, 0.6, 0.24), teil(new TubeGeometry(new CatmullRomCurve3([new Vector3(0.2, 0.1, -0.1), new Vector3(0.42, 0.06, -0.1), new Vector3(0.58, 0.2, -0.1), new Vector3(0.66, 0.42, -0.1)]), 30, 0.025, 10), rosa));
  augen(g, 0.09, 0.67, 0.215, 0.045)(1, 0);
  return g;
}

/** Kater, der auf der Bühne sitzt; gut = 1 gelassen, 0 erschrocken */
export function kater(s: Stoffe): Figur {
  const gruppe = new Group(), k = new Group(), fell = stoff(0xe08a35), hell = stoff(0xfbe3c0);
  gruppe.add(k);
  k.add(teil(new SphereGeometry(0.36, 32, 24).scale(1, 1.25, 0.85), fell, 0, 0.42, 0), teil(new SphereGeometry(0.21, 24, 18).scale(1, 1.4, 0.5), hell, 0, 0.36, 0.2), teil(new SphereGeometry(0.29, 32, 24), fell, 0, 1.0, 0.04), teil(new TorusGeometry(0.2, 0.035, 10, 32).rotateX(Math.PI / 2), s.rot, 0, 0.77, 0.02), teil(new SphereGeometry(0.05, 14, 10), s.messing, 0, 0.72, 0.24));
  for (const x of [-1, 1]) { const o = teil(new ConeGeometry(0.11, 0.24, 18), fell, x * 0.17, 1.29, 0.02); o.rotation.z = -x * 0.25; k.add(o, teil(new SphereGeometry(0.1, 16, 12).scale(1, 0.7, 1.4), hell, x * 0.16, 0.07, 0.24)); }
  k.add(teil(new TubeGeometry(new CatmullRomCurve3([new Vector3(0.28, 0.15, -0.15), new Vector3(0.62, 0.12, -0.1), new Vector3(0.75, 0.45, -0.1), new Vector3(0.62, 0.75, -0.1)]), 40, 0.06, 12), fell));
  const a = augen(k, 0.11, 1.04, 0.27, 0.07), m = mund(k, 0.88, 0.3, 0.05);
  return { gruppe, stelle(gut, t) { const sch = 1 - gut; a(0.55 + 0.75 * sch, sch > 0 ? 0 : t); m(gut > 0.5); k.position.y = sch * (0.35 * Math.abs(Math.sin(t * 4))); k.position.x = sch * 0.03 * Math.sin(t * 40); } };
}
