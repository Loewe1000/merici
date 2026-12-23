import * as THREE from "three";
import { Bau, FARBE, misch, verlauf } from "../welt";
import type { Kunst } from "./automatArt";

/** Was eine Maschine über den gerade gemachten Schritt weiß. */
export interface Takt {
  /** Gelesenes Zeichen, "" am Anfang und bei ε */
  zeichen: string;
  /** Zeichen unter dem Lesekopf. Im Programm kommt die Ausgabe erst nach dem Lesen: `zeichen` ist dann schon wieder leer. */
  imKopf: string;
  ausgabe: string;
  /** Name und Platz des Zustands nach dem Schritt */
  name: string;
  nummer: number;
  endzustand: boolean;
  /** Bisher gelesener Teil des Worts */
  gelesen: string;
  /** Erste Haltung eines Worts: ohne Bewegung */
  anfang: boolean;
}
export interface Maschine {
  gruppe: THREE.Group;
  /** Legt die nächste Haltung fest; `bild(0 … 1)` fährt von der jetzigen dorthin. */
  takt(t: Takt): void;
  bild(u: number): void;
}
export interface Werkzeug {
  kunst: Kunst;
  alphabet: string[];
  /** Bedeutung der Zeichen („m“: Münze einwerfen) */
  bedeutung: Record<string, string>;
}
export type Haltung = Record<string, number>;

/**
 * Gerüst aller Maschinen: Eine Haltung ist eine Handvoll Zahlen (Winkel, Höhen, an/aus). `ziel` nennt die Haltung nach dem Takt,
 * `zeige` stellt die Teile. `stoss` läuft in jeder Bewegung 0, 1, 0 (Tastendruck, Münze, Ruck). Mitten in der Fahrt darf ein
 * neuer Takt kommen: Die Maschine fährt von dort weiter, wo sie gerade steht.
 */
export class Modell<H extends Haltung> implements Maschine {
  readonly gruppe = new THREE.Group();
  private von: H;
  private nach: H;
  private jetzt: H;
  private letzter: Takt = { zeichen: "", imKopf: "", ausgabe: "", name: "", nummer: 0, endzustand: false, gelesen: "", anfang: true };
  constructor(
    private start: H,
    private ziel: (t: Takt, alt: H) => Partial<H>,
    private zeige: (h: H, stoss: number, t: Takt, u: number) => void,
  ) {
    this.von = this.nach = this.jetzt = { ...start };
  }
  takt(t: Takt): void {
    this.letzter = t;
    const alt = t.anfang ? this.start : this.nach;
    this.von = { ...this.jetzt };
    this.nach = { ...alt, ...this.ziel(t, alt) };
    if (t.anfang) this.von = { ...this.nach };
  }
  bild(u: number): void {
    const k = verlauf.weich(u);
    const h = {} as Haltung;
    for (const name of Object.keys(this.nach)) h[name] = misch(this.von[name], this.nach[name], k);
    this.jetzt = h as H;
    this.zeige(this.jetzt, u >= 1 ? 0 : Math.sin(Math.PI * u), this.letzter, u);
  }
}

/** Sockel aus dunklem Holz mit Messingfüßen; Oberkante y = 0,16 */
export function sockel(b: Bau, breite: number, tiefe: number, z = 0): void {
  b.quader(breite, 0.12, tiefe, FARBE.holzDunkel, { p: [0, 0.1, z] }, 0.04).quader(breite - 0.16, 0.05, tiefe - 0.12, FARBE.holz, { p: [0, 0.165, z] }, 0.02);
  for (const x of [-1, 1]) b.rohr(0.07, 0.09, 0.06, FARBE.messing, { p: [x * (breite / 2 - 0.18), 0.03, z + tiefe / 2 - 0.16] }, 12);
}
/** Vier Schrauben an den Ecken einer Platte (Mitte x, y; halbe Maße b, h) */
export function schrauben(b: Bau, x: number, y: number, z: number, breit: number, hoch: number, farbe: string = FARBE.messing): void {
  for (const i of [-1, 1]) for (const k of [-1, 1]) b.kugel(0.035, farbe, { p: [x + i * breit, y + k * hoch, z], s: [1, 1, 0.5] }, 8);
}
/** Fassung einer Lampe an einer Front */
export function fassung(b: Bau, x: number, y: number, z: number, r: number): void {
  b.ring(r * 1.25, r * 0.26, FARBE.messing, { p: [x, y, z] });
}
export const netz = (kunst: Kunst, gruppe: THREE.Object3D, bau: Bau, ort: [number, number, number] = [0, 0, 0]): THREE.Mesh => {
  const m = bau.netz(kunst.mat);
  m.position.set(...ort);
  gruppe.add(m);
  return m;
};
/** Durchsichtige Scheibe (Fenster, Türglas) */
export function glas(geo: THREE.BufferGeometry, deckkraft = 0.22, farbe = "#dff3f7"): THREE.Mesh {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: farbe, transparent: true, opacity: deckkraft, roughness: 0.08, depthWrite: false, side: THREE.DoubleSide }));
  m.renderOrder = 3;
  return m;
}
export const GRUEN = "#45c46a";
export const ROT = "#f0513a";
export const GELB = "#ffbf2e";
/** Erste Zahl in einem Zustandsnamen, sonst null */
export const zahlIn = (name: string): number | null => {
  const m = /\d+/.exec(name);
  return m ? Number(m[0]) : null;
};
