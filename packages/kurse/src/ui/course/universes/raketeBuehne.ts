/** Gemeinsames Handwerkszeug des Raketenflugs: Farben des Weltraums, fester Zufall, gemalte Flächen, Fahrten mit sauberem Abbruch. */
import * as THREE from "three";
import { verlauf, type Regie } from "../welt";

/** Farben des Weltraums (gilt am Tag wie am Abend: Der Himmel bleibt dunkel) */
export const RAUM = {
  tief: "#0a1236",
  nacht: "#17296a",
  petrol: "#12627c",
  tuerkis: "#5fd9d3",
  flieder: "#a48be0",
  rosa: "#ec9cbc",
  bahn: "#9fe9ec",
  gold: "#ffd15c",
  gefahr: "#ff8a5c",
  creme: "#fff4dc",
  kontur: "#0b1638",
} as const;
export const SCHRIFT = '"DM Sans Variable", system-ui, sans-serif';

/** Fester Zufall je Zelle: Felsen und Sterne sehen immer gleich aus. */
export const hash = (a: number, b: number, c = 0) => {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 3, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Gemalte Textur; `zeichne` bekommt Fläche, Breite und Höhe in Bildpunkten */
export function gemalt(breite: number, hoehe: number, zeichne: (g: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = Math.round(breite);
  c.height = Math.round(hoehe);
  zeichne(c.getContext("2d")!, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** Runder Verlauf aus Farbstufen [Ort, Farbe] */
export function rund(g: CanvasRenderingContext2D, x: number, y: number, r: number, stufen: [number, string][]): CanvasGradient {
  const v = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [ort, farbe] of stufen) v?.addColorStop(ort, farbe);
  return v;
}
/** Gerader Verlauf aus Farbstufen */
export function gerade(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, stufen: [number, string][]): CanvasGradient {
  const v = g.createLinearGradient(x0, y0, x1, y1);
  for (const [ort, farbe] of stufen) v?.addColorStop(ort, farbe);
  return v;
}
/** `#rrggbb` mit Deckkraft */
export const deckend = (farbe: string, a: number) => {
  const n = parseInt(farbe.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

/** Weicher Lichtfleck */
export const glanzTextur = (innen = "#fff3cf", aussen = "#ffb830") =>
  gemalt(64, 64, (g, w) => {
    g.fillStyle = rund(g, w / 2, w / 2, w / 2, [[0, deckend(innen, 1)], [0.28, deckend(aussen, 0.55)], [1, deckend(aussen, 0)]]);
    g.fillRect(0, 0, w, w);
  });
/** Vierzackiges Funkeln */
export const funkelTextur = () =>
  gemalt(64, 64, (g, w) => {
    g.fillStyle = rund(g, w / 2, w / 2, w * 0.2, [[0, "rgba(255,255,255,1)"], [1, "rgba(255,255,255,0)"]]);
    g.fillRect(0, 0, w, w);
    g.translate(w / 2, w / 2);
    for (let k = 0; k < 2; k++) {
      g.rotate(Math.PI / 2);
      g.fillStyle = gerade(g, -w / 2, 0, w / 2, 0, [[0, "rgba(255,255,255,0)"], [0.5, "rgba(255,255,255,1)"], [1, "rgba(255,255,255,0)"]]);
      g.beginPath();
      g.ellipse(0, 0, w / 2, 2.6, 0, 0, Math.PI * 2);
      g.fill();
    }
  });

/** Leuchtende Fläche, die zur Kamera zeigt */
export function lichtfleck(groesse: number, deckkraft: number, textur = glanzTextur()): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textur, transparent: true, opacity: deckkraft, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.scale.setScalar(groesse);
  s.renderOrder = 4;
  return s;
}

/**
 * Fahrt über `ms` (`bild` bekommt 0 bis 1, gleichmäßig). `fertig` kommt genau einmal: am Ende oder sofort beim Abbruch mit der
 * gelieferten Funktion (`abbruch`). Danach zeichnet die Fahrt nicht mehr.
 */
export function fahrt(regie: Regie, name: string, ms: number, bild: (t: number) => void, fertig: (abbruch: boolean) => void): () => void {
  let offen = true;
  const ende = (abbruch: boolean) => {
    if (!offen) return;
    offen = false;
    fertig(abbruch);
  };
  void regie.fahre(ms, (t) => { if (offen) bild(t); }, { name, kurve: verlauf.gleich }).then(() => ende(false));
  return () => {
    if (!offen) return;
    ende(true);
    void regie.fahre(0, () => {}, { name });
  };
}

/**
 * Hält auf einer randlosen Bühne oben Platz für die Leiste mit dem Stand UND die Hinweiszeile der Rakete (`zeile`), indem es
 * `--w-oben` an der Zeichenfläche setzt. Vor `createStage` rufen, damit die Bühne den neuen Wert liest.
 */
export function haltePlatz(flaeche: HTMLElement, zeile: HTMLElement | null): () => void {
  const setze = () => {
    const oben = parseFloat(getComputedStyle(flaeche.parentElement!).getPropertyValue("--w-oben")) || 58;
    flaeche.style.setProperty("--w-oben", `${oben + (zeile?.offsetHeight ?? 0)}px`);
  };
  setze();
  window.addEventListener("weltrand", setze);
  const beobachter = new ResizeObserver(() => window.dispatchEvent(new Event("weltrand")));
  if (zeile) beobachter.observe(zeile);
  return () => {
    window.removeEventListener("weltrand", setze);
    beobachter.disconnect();
  };
}
