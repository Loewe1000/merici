import * as THREE from "three";
import { FARBE, schein, weltMaterial } from "../welt";

/**
 * Schrift, Lampen und Speicher der Automatenwerkstatt. Alle Beschriftungen entstehen auf kleinen Leinwänden in echter
 * Bildschirmdichte, passen sich der Breite ihres Schilds an (nie abgeschnitten) und werden neu gemalt, sobald die
 * Schriftart geladen ist. Gleiche Schilder teilen sich ein Bild; `frei` löst einzelne Dinge, `dispose` alles.
 */

export const SCHRIFT = '"DM Sans Variable", "DM Sans", system-ui, sans-serif';

let schriftDa = typeof document === "undefined" || !document.fonts;
const wartende = new Set<() => void>();
if (!schriftDa) {
  const fertig = () => {
    schriftDa = true;
    wartende.forEach((male) => male());
    wartende.clear();
  };
  Promise.all(["700", "800"].map((g) => document.fonts.load(`${g} 48px "DM Sans Variable"`, "Münze ÄÖÜäöüß0123456789()#*"))).then(fertig, fertig);
}

export interface TextStil {
  farbe?: string;
  /** Grund des Schilds; ohne Angabe nur die Schrift */
  grund?: string;
  rand?: string;
  /** Eckenradius als Anteil der Höhe */
  rund?: number;
  gewicht?: number;
  /** Größte Schrifthöhe als Anteil der Schildhöhe */
  gross?: number;
  /** Freier Rand links und rechts als Anteil der Schildhöhe */
  luft?: number;
  /** Laufweite in em */
  weite?: number;
}

/** Malt ein Schild mit einer oder mehreren Zeilen in das Rechteck (x, y, b, h). */
export function maleText(g: CanvasRenderingContext2D, text: string | string[], x: number, y: number, b: number, h: number, stil: TextStil = {}): void {
  const zeilen = Array.isArray(text) ? text : [text];
  if (stil.grund) {
    const r = stil.rand ? h * 0.05 : 0;
    g.beginPath();
    g.roundRect(x + r / 2, y + r / 2, b - r, h - r, (stil.rund ?? 0.22) * h);
    g.fillStyle = stil.grund;
    g.fill();
    if (stil.rand) {
      g.lineWidth = r;
      g.strokeStyle = stil.rand;
      g.stroke();
    }
  }
  let s = (h * (stil.gross ?? 0.62)) / (zeilen.length > 1 ? zeilen.length * 0.74 : 1);
  const setze = () => {
    g.font = `${stil.gewicht ?? 700} ${s}px ${SCHRIFT}`;
    (g as unknown as { letterSpacing: string }).letterSpacing = `${((stil.weite ?? 0) * s).toFixed(2)}px`;
  };
  setze();
  const platz = b - 2 * h * (stil.luft ?? 0.18);
  const breite = Math.max(...zeilen.map((z) => g.measureText(z).width));
  if (breite > platz && breite > 0) {
    s *= platz / breite;
    setze();
  }
  g.fillStyle = stil.farbe ?? FARBE.tinte;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  zeilen.forEach((z, i) => g.fillText(z, x + b / 2 + ((stil.weite ?? 0) * s) / 2, y + h / 2 + s * 0.36 + (i - (zeilen.length - 1) / 2) * s * 1.08));
}

export interface Tafel {
  netz: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  /** Neu malen */
  neu(): void;
}
export interface Anzeige {
  netz: THREE.Mesh;
  setze(text: string, farbe?: string): void;
}

export class Kunst {
  /** Das eine Material aller Netze aus dem Baukasten */
  readonly mat = weltMaterial({ roughness: 0.68 });
  private bilder = new Map<string, THREE.MeshBasicMaterial>();
  private flaechen = new Map<string, THREE.PlaneGeometry>();
  private geteilt = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture>([this.mat]);
  private maler = new Set<() => void>();
  private kugeln = new Map<number, THREE.SphereGeometry>();
  private nachher = () => {
    this.maler.forEach((m) => m());
    this.bei();
  };

  /** `bei` wird gerufen, wenn Schilder nachträglich neu gemalt wurden (dann einmal zeichnen). */
  constructor(private bei: () => void) {
    if (!schriftDa) wartende.add(this.nachher);
  }

  private bild(b: number, h: number, male: (g: CanvasRenderingContext2D, b: number, h: number) => void) {
    const dichte = (window.devicePixelRatio || 1) >= 1.5 ? 210 : 150;
    const c = document.createElement("canvas");
    c.width = Math.max(16, Math.min(1024, Math.round(b * dichte)));
    c.height = Math.max(16, Math.min(1024, Math.round(h * dichte)));
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const neu = () => {
      const g = c.getContext("2d")!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      male(g, c.width, c.height);
      map.needsUpdate = true;
    };
    neu();
    if (!schriftDa) this.maler.add(neu);
    return { map, neu };
  }
  private flaeche(b: number, h: number): THREE.PlaneGeometry {
    const k = `${b}:${h}`;
    let f = this.flaechen.get(k);
    if (!f) this.flaechen.set(k, this.teile((f = new THREE.PlaneGeometry(b, h))));
    return f;
  }
  /** Fläche mit eigenem Bild, das sich ändern darf (Zustandstafel, Anzeigen) */
  tafel(b: number, h: number, male: (g: CanvasRenderingContext2D, b: number, h: number) => void): Tafel {
    const { map, neu } = this.bild(b, h, male);
    const netz = new THREE.Mesh(this.flaeche(b, h), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
    netz.renderOrder = 2;
    return { netz, neu };
  }
  /** Material eines festen Schilds (geteilt) */
  textMat(text: string, b: number, h: number, stil: TextStil = {}): THREE.MeshBasicMaterial {
    const k = JSON.stringify([text, b, h, stil]);
    let m = this.bilder.get(k);
    if (!m) {
      const { map } = this.bild(b, h, (g, w, ho) => maleText(g, text, 0, 0, w, ho, stil));
      m = this.teile(new THREE.MeshBasicMaterial({ map: this.teile(map), transparent: true, toneMapped: false }));
      this.bilder.set(k, m);
    }
    return m;
  }
  /** Festes Schild; `ort` ist die Mitte */
  text(text: string, b: number, h: number, stil?: TextStil, ort: [number, number, number] = [0, 0, 0]): THREE.Mesh {
    const m = new THREE.Mesh(this.flaeche(b, h), this.textMat(text, b, h, stil));
    m.renderOrder = 2;
    m.position.set(...ort);
    return m;
  }
  /** Anzeige, deren Text sich im Lauf ändert */
  anzeige(b: number, h: number, stil: TextStil, ort: [number, number, number]): Anzeige {
    let text = "";
    let farbe = stil.farbe;
    const { netz, neu } = this.tafel(b, h, (g, w, ho) => maleText(g, text, 0, 0, w, ho, { ...stil, farbe }));
    netz.position.set(...ort);
    return {
      netz,
      setze(t, f) {
        if (t === text && (f ?? stil.farbe) === farbe) return;
        text = t;
        farbe = f ?? stil.farbe;
        neu();
      },
    };
  }
  /** Glühlampe: Glas mit Schein, der nur an ist, wenn sie leuchtet */
  lampe(r: number, ort: [number, number, number] = [0, 0, 0]): THREE.Mesh {
    let k = this.kugeln.get(r);
    if (!k) this.kugeln.set(r, this.teile((k = new THREE.SphereGeometry(r, 18, 12))));
    const l = new THREE.Mesh(k, new THREE.MeshStandardMaterial({ roughness: 0.25 }));
    l.position.set(...ort);
    const s = schein("#ffffff", r * 2.6, 0.75);
    s.position.z = r * 0.7;
    l.add(s);
    l.userData.schein = s;
    this.stelle(l, FARBE.lampe, false);
    return l;
  }
  stelle(lampe: THREE.Mesh, farbe: string, an: boolean): void {
    const m = lampe.material as THREE.MeshStandardMaterial;
    m.color.set(an ? farbe : "#6b5a4c").lerp(new THREE.Color(farbe), an ? 0 : 0.28);
    m.emissive.set(farbe);
    m.emissiveIntensity = an ? 0.95 : 0;
    const s = lampe.userData.schein as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    s.visible = an;
    s.material.color.set(farbe);
  }
  /** Merkt etwas Geteiltes: `frei` lässt es stehen, erst `dispose` gibt es frei. */
  teile<T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(ding: T): T {
    this.geteilt.add(ding);
    return ding;
  }
  /** Nimmt ein Ding aus der Szene und gibt frei, was nur ihm gehört. */
  frei(ding: THREE.Object3D | null | undefined): void {
    if (!ding) return;
    ding.removeFromParent();
    ding.traverse((o) => {
      const n = o as THREE.Mesh;
      if (n.geometry && !this.geteilt.has(n.geometry)) n.geometry.dispose();
      for (const m of Array.isArray(n.material) ? n.material : n.material ? [n.material] : []) {
        if (this.geteilt.has(m)) continue;
        const map = (m as THREE.MeshBasicMaterial).map;
        if (map && !this.geteilt.has(map)) map.dispose();
        m.dispose();
      }
    });
  }
  dispose(): void {
    wartende.delete(this.nachher);
    this.maler.clear();
    this.geteilt.forEach((d) => d.dispose());
    this.geteilt.clear();
  }
}
