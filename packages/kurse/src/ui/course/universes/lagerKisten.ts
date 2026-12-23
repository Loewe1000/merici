/**
 * Greifarm-Lager: die Kisten (und die Scheiben für die Türme von Hanoi). Jede Kiste ist EIN Netz: Bretter in der Farbe des Werts, dunkle
 * Leisten, vorn ein helles Zahlenschild. Alle Zahlen liegen in einem gemeinsamen Bild, also kostet eine Kiste einen Zeichenaufruf.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Bau, FARBE, klemme, Q, weltMaterial, zufall } from "../welt";
import { crateColour, crateHeight, crateWidth, type LagerLayout } from "./lagerLayout";

const SCHRIFT = '"DM Sans Variable", system-ui, sans-serif';
const SCHILD = "#fffbee";
const TINTE = "#33241a";
/** Schilder leuchten etwas heller als ihre Umgebung (Farbe je Ecke über 1), damit Zahlen auch im Schatten klar bleiben. */
const HELLER = 1.24;
/** Farben der Kennungen auf den Deckeln (gleich in der Ersatzansicht, lager.css) */
const TAG_COLOURS = ["#e4572e", "#2a9d8f", "#e9c46a", "#6a4c93", "#3a86ff", "#f4a261", "#8d99ae", "#06a77d"];
const DUNKLE_SCHRIFT = [3, 6];

const FELD = { b: 512, h: 256, spalten: 4 };
/** Schriftgröße im Feld und die Maße der Ziffern darin (Anteile der Schriftgröße) */
const EM = 262;
const ZIFFER = { breite: 0.61, hoehe: 0.71 };

/** Bild mit allen Zahlen (dunkel auf Schildfarbe) und Kennungen; ein weißer Streifen unten färbt den Rest der Kiste nicht um. */
class Zahlenbild {
  readonly textur: THREE.CanvasTexture;
  private platz = new Map<string, number>();
  private leinwand = document.createElement("canvas");
  constructor(zahlen: number[], kennungen: number[]) {
    for (const z of [...new Set(zahlen)]) this.platz.set(`z${z}`, this.platz.size);
    for (const k of [...new Set(kennungen)]) this.platz.set(`k${k}`, this.platz.size);
    this.leinwand.width = FELD.b * FELD.spalten;
    this.leinwand.height = FELD.h * Math.max(1, Math.ceil(this.platz.size / FELD.spalten)) + 16;
    this.textur = new THREE.CanvasTexture(this.leinwand);
    this.textur.colorSpace = THREE.SRGBColorSpace;
    this.male();
  }
  male() {
    const g = this.leinwand.getContext("2d")!;
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, this.leinwand.width, this.leinwand.height);
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.font = `800 ${EM}px ${SCHRIFT}`;
    for (const [schluessel, i] of this.platz) {
      const [x, y] = [(i % FELD.spalten) * FELD.b, Math.floor(i / FELD.spalten) * FELD.h];
      const nr = Number(schluessel.slice(1));
      const kennung = schluessel[0] === "k";
      g.fillStyle = kennung ? TAG_COLOURS[(nr - 1) % TAG_COLOURS.length] : SCHILD;
      g.fillRect(x, y, FELD.b, FELD.h);
      g.fillStyle = kennung && !DUNKLE_SCHRIFT.includes(nr) ? "#ffffff" : TINTE;
      g.fillText(String(nr), x + FELD.b / 2, y + FELD.h / 2 + (EM * ZIFFER.hoehe) / 2);
    }
    this.textur.needsUpdate = true;
  }
  weiss(): [number, number] {
    return [0.5, 6 / this.leinwand.height];
  }
  /** Fläche b × h (Blick nach +z) mit der Zahl so groß wie möglich; `rand` = Anteil der Höhe für die Ziffern */
  flaeche(schluessel: string, b: number, h: number, rand: number): THREE.BufferGeometry {
    const i = this.platz.get(schluessel) ?? 0;
    const stellen = schluessel.length - 1;
    const s = Math.min((h * rand) / (EM * ZIFFER.hoehe), (b * 0.94) / (EM * ZIFFER.breite * stellen));
    const [fb, fh] = [Math.min(b, FELD.b * s), Math.min(h, FELD.h * s)];
    const g = new THREE.PlaneGeometry(fb, fh);
    const [mx, my] = [((i % FELD.spalten) + 0.5) * FELD.b, (Math.floor(i / FELD.spalten) + 0.5) * FELD.h];
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (mx + ((uv.getX(k) - 0.5) * fb) / s) / this.leinwand.width, 1 - (my - ((uv.getY(k) - 0.5) * fh) / s) / this.leinwand.height);
    const n = g.toNonIndexed();
    g.dispose();
    n.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 3).fill(HELLER), 3));
    return n;
  }
  dispose() {
    this.textur.dispose();
  }
}

const ton = (hex: string, k: number, zu = "#000000") => `#${new THREE.Color(hex).lerp(new THREE.Color(zu), k).getHexString()}`;

export interface Kiste {
  netz: THREE.Mesh;
  hoehe: number;
  breite: number;
}
export class Kisten {
  readonly material: THREE.MeshStandardMaterial;
  private bild: Zahlenbild;
  private formen = new Map<string, THREE.BufferGeometry>();
  constructor(private L: LagerLayout, werte: number[], kennungen: number[], neu: () => void) {
    this.bild = new Zahlenbild(werte, kennungen);
    this.bild.textur.anisotropy = 8;
    this.material = weltMaterial({ map: this.bild.textur });
    // Ist die Schrift erst nach dem Aufbau geladen, wird das Bild einmal neu gemalt.
    if (document.fonts && !document.fonts.check(`800 20px ${SCHRIFT}`))
      void document.fonts.load(`800 20px ${SCHRIFT}`).then(() => {
        this.bild.male();
        neu();
      });
  }
  /** Kiste (oder Scheibe) mit dem Boden bei y = 0; Form und Material werden geteilt. */
  neu(wert: number, kennung = 0): Kiste {
    const schluessel = `${wert}/${kennung}`;
    let form = this.formen.get(schluessel);
    if (!form) this.formen.set(schluessel, (form = this.L.discs ? this.scheibe(wert) : this.kiste(wert, kennung)));
    const netz = new THREE.Mesh(form, this.material);
    netz.castShadow = netz.receiveShadow = true;
    return { netz, hoehe: crateHeight(this.L, wert), breite: crateWidth(this.L, wert) };
  }
  private kiste(wert: number, kennung: number): THREE.BufferGeometry {
    const [w, h] = [crateWidth(this.L, wert), crateHeight(this.L, wert)];
    const farbe = crateColour(wert, this.L.maxValue);
    const leiste = ton(farbe, 0.52, "#2e1a10");
    const b = new Bau();
    const kern = w - 0.07;
    // Bretter: rundum Lagen, oben Deckelbretter, jedes in einem etwas anderen Ton
    const lagen = Math.max(2, Math.round(h / 0.23));
    for (let i = 0; i < lagen; i++) {
      const t = h / lagen;
      b.quader(kern, t * 0.94, kern, ton(farbe, 0.02 + zufall(wert * 7 + i) * 0.12, i % 2 ? "#ffffff" : "#3a2414"), { p: [0, (i + 0.5) * t - 0.012, 0] }, 0);
    }
    for (let i = 0; i < 4; i++) b.quader(kern - 0.02, 0.04, (kern / 4) * 0.93, ton(farbe, 0.1 + zufall(wert * 3 + i) * 0.14, "#ffffff"), { p: [0, h - 0.03, (i - 1.5) * (kern / 4)] }, 0.014);
    // Leisten: vier Ecken, dazu Rahmen unten und oben
    const e = w / 2 - 0.045;
    for (const x of [-e, e]) for (const z of [-e, e]) b.quader(0.1, h, 0.1, leiste, { p: [x, h / 2, z] }, 0.02);
    for (const y of [0.045, h - 0.045]) {
      for (const z of [-e, e]) b.quader(w - 0.12, 0.09, 0.075, leiste, { p: [0, y, z] }, 0.015);
      for (const x of [-e, e]) b.quader(0.075, 0.09, w - 0.12, leiste, { p: [x, y, 0] }, 0.015);
    }
    const stellen = String(wert).length;
    // Auch die kleinste Zahl muss groß bleiben: Bei niedrigen Kisten reicht das Schild bis an die Kanten, unten bleibt es über der Bohlenkante.
    const ph = Math.min(h - 0.07, 0.82);
    const py = Math.max(h / 2, 0.055 + ph / 2);
    const pb = stellen > 1 ? w - 0.05 : Math.max(0.56, ph * 0.92);
    this.schild(b, pb, ph, py, w / 2 + 0.022);
    const flaechen = [this.bild.flaeche(`z${wert}`, pb - 0.03, ph - 0.03, klemme(1.25 - 0.5 * ph, 0.84, 0.94)).translate(0, py + 0.006, w / 2 + 0.0465)];
    if (kennung) {
      // Farbiger Deckel mit der Kennung (bei gleichen Zahlen)
      b.quader(w - 0.1, 0.06, w - 0.1, TAG_COLOURS[(kennung - 1) % TAG_COLOURS.length], { p: [0, h + 0.022, 0] }, 0.02);
      flaechen.push(this.bild.flaeche(`k${kennung}`, w - 0.24, w - 0.24, 0.86).rotateX(-Q).translate(0, h + 0.054, 0));
    }
    return this.fertig(b, flaechen);
  }
  /** Schild mit Rand und zwei Nägeln */
  private schild(b: Bau, breite: number, hoehe: number, y: number, z: number) {
    b.quader(breite + 0.035, hoehe + 0.035, 0.03, "#7a5232", { p: [0, y, z - 0.004] }, 0.012).quader(breite, hoehe, 0.04, SCHILD, { p: [0, y, z] }, 0.016);
  }
  private scheibe(wert: number): THREE.BufferGeometry {
    const [w, h] = [crateWidth(this.L, wert), crateHeight(this.L, wert)];
    const r = w / 2;
    const farbe = crateColour(wert, Math.max(this.L.discMax, 3));
    const leiste = ton(farbe, 0.45, "#2e1a10");
    const b = new Bau();
    b.profil([[0.075, 0.01], [r - 0.03, 0.01], [r, 0.05], [r, h - 0.05], [r - 0.03, h - 0.01], [0.075, h - 0.01]], farbe, {}, 40);
    for (const y of [0.05, h - 0.05]) b.ring(r - 0.012, 0.026, leiste, { p: [0, y, 0], r: [Q, 0, 0] });
    b.ring(0.1, 0.03, leiste, { p: [0, h - 0.012, 0], r: [Q, 0, 0] });
    const [pb, ph] = [Math.min(0.44, w * 0.86), h - 0.05];
    this.schild(b, pb, ph, h / 2, r + 0.012);
    return this.fertig(b, [this.bild.flaeche(`z${wert}`, pb - 0.02, ph - 0.02, 0.92).translate(0, h / 2, r + 0.0365)]);
  }
  /** Fügt Bauteile und Zahlenflächen zusammen; alles ohne Zahl zeigt auf den weißen Fleck des Bilds. */
  private fertig(b: Bau, flaechen: THREE.BufferGeometry[]): THREE.BufferGeometry {
    const g = b.geometrie();
    const uv = new Float32Array(g.attributes.position.count * 2);
    const [u, v] = this.bild.weiss();
    for (let i = 0; i < uv.length; i += 2) uv.set([u, v], i);
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    const farbe = g.attributes.color;
    const schild = new THREE.Color(SCHILD);
    for (let i = 0; i < farbe.count; i++) if (Math.abs(farbe.getX(i) - schild.r) + Math.abs(farbe.getY(i) - schild.g) + Math.abs(farbe.getZ(i) - schild.b) < 1e-3) farbe.setXYZ(i, schild.r * HELLER, schild.g * HELLER, schild.b * HELLER);
    const ganz = mergeGeometries([g, ...flaechen])!;
    [g, ...flaechen].forEach((teil) => teil.dispose());
    return ganz;
  }
  dispose() {
    for (const form of this.formen.values()) form.dispose();
    this.bild.dispose();
    this.material.dispose();
  }
}

/** Geschwärztes Brett mit heller Schrift: Nummern der Plätze, „Stapel“, „Band“. Ein Bild für die ganze Leiste. */
export interface Wort {
  text: string;
  /** Ort längs der Leiste (Weltmaß, Mitte der Leiste = 0) */
  x: number;
  /** Wort statt Nummer: Schriftgröße als Anteil der Leistenhöhe (Platz für Unterlängen bleibt) */
  wort?: number;
  /** `x` ist der linke oder rechte Rand des Texts statt seiner Mitte */
  rand?: "left" | "right";
}
export function beschriftung(worte: Wort[], breite: number, hoehe: number, renderer: THREE.WebGLRenderer, neu: () => void): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const dichte = Math.min(320, 4096 / breite);
  const c = document.createElement("canvas");
  c.width = Math.ceil(breite * dichte);
  c.height = Math.ceil(hoehe * dichte);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const male = () => {
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, c.width, c.height);
    g.textBaseline = "alphabetic";
    g.fillStyle = "#fff3d2";
    for (const w of worte) {
      const em = hoehe * dichte * (w.wort ?? 1.12);
      g.font = `${w.wort ? 700 : 800} ${em}px ${SCHRIFT}`;
      g.textAlign = w.rand ?? "center";
      g.fillText(w.text, (w.x + breite / 2) * dichte, c.height / 2 + em * (w.wort ? 0.27 : 0.355));
    }
    map.needsUpdate = true;
  };
  male();
  if (document.fonts && !document.fonts.check(`800 20px ${SCHRIFT}`)) void document.fonts.load(`800 20px ${SCHRIFT}`).then(() => { male(); neu(); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(breite, hoehe), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  m.renderOrder = 1;
  return m;
}
export const HOLZDUNKEL = ton(FARBE.holzDunkel, 0.42, "#20120a");
