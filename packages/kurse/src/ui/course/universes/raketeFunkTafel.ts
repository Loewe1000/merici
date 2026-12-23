/** Gemalte Tafeln des Funkraums: Flächen, deren Bild sich neu zeichnen lässt, und das Messingschild. */
import * as THREE from "three";
import { gerade, SCHRIFT } from "./raketeBuehne";

export const TINTE = "#2f2115";
export const GOLD = "#ffc84a";

export interface Tafel { mesh: THREE.Mesh; redraw(): void }
/** Fläche mit Bild, das sich neu zeichnen lässt; `zeichne` rechnet in Einheiten der Tafel (Ursprung oben links) */
export function tafel(breite: number, hoehe: number, punkte: number, zeichne: (g: CanvasRenderingContext2D, w: number, h: number) => void): Tafel {
  const c = document.createElement("canvas");
  c.width = Math.round(breite * punkte);
  c.height = Math.round(hoehe * punkte);
  const g = c.getContext("2d")!;
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return {
    mesh: new THREE.Mesh(new THREE.PlaneGeometry(breite, hoehe), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false })),
    redraw() {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      g.scale(punkte, punkte);
      zeichne(g, breite, hoehe);
      map.needsUpdate = true;
    },
  };
}
export const eckig = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
export const text = (g: CanvasRenderingContext2D, wort: string, x: number, y: number, groesse: number, farbe: string, lage: CanvasTextAlign = "center") => {
  g.font = `800 ${groesse}px ${SCHRIFT}`;
  g.textAlign = lage;
  g.textBaseline = "middle";
  g.fillStyle = farbe;
  g.fillText(wort, x, y);
};
/** Graviertes Messingschild, höchstens `platz` breit */
export const messingschild = (wort: string, platz: number): Tafel & { breite: number } => {
  const groesse = Math.min(0.46, (platz - 0.5) / (wort.length * 0.7));
  const breite = wort.length * 0.7 * groesse + 0.5;
  const schild = tafel(breite, 0.62, 120, (g, w, h) => {
    eckig(g, 0.02, 0.02, w - 0.04, h - 0.04, 0.12);
    g.fillStyle = gerade(g, 0, 0, 0, h, [[0, "#f6cf72"], [1, "#d99c2c"]]) ?? GOLD;
    g.fill();
    g.strokeStyle = "#8a5a14";
    g.lineWidth = 0.03;
    g.stroke();
    for (const x of [0.17, w - 0.17]) { g.beginPath(); g.arc(x, h / 2, 0.055, 0, Math.PI * 2); g.fillStyle = "#8a5a14"; g.fill(); }
    text(g, wort, w / 2, h * 0.54, groesse, "#3a2408");
  });
  return { ...schild, breite };
};
