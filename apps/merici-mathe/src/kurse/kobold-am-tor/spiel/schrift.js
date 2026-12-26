// Zahlen und Rechenzeichen: als Bild für die Szene und als HTML für das Bedienfeld. Brüche immer mit waagerechtem Strich.
import * as THREE from "three";
import { leinwand } from "../../spielwerk/welt.js";
import { bruch as bruchstrich, op, zahl } from "../../spielwerk/satz.js";
import { faktor, wert } from "./regeln.js";

/** Bedeuten in Szene und Bedienfeld dasselbe */
export const FARBEN = {
  tinte: "#2b1d3d",
  creme: "#fff3dc",
  kristall: "#43247a",
  mal: "#6cc9c4",
  geteilt: "#f0b45c",
  wahl: "#fffdf2",
  dein: "#ff6f61",
  kobold: "#9ad860",
};
const MATHE = '"Mathe", sans-serif',
  JOST = "Jost, system-ui, sans-serif";

// ---------- HTML ----------
let unecht = false;
/** Einzige Stelle für Zahlen über 1: 15/2 oder 7 1/2 (spielwerk/schreibweise.js) */
export const schreibeUnecht = (ja) => (unecht = ja);
/** Ganze Zahl, Bruch oder gemischte Zahl als Stücke: Text oder { z, n } */
export function stuecke(b) {
  if (b.n === 1) return [zahl(b.z)];
  const g = unecht ? 0 : Math.floor(b.z / b.n);
  return g ? [zahl(g), { z: b.z - g * b.n, n: b.n }] : [{ z: b.z, n: b.n }];
}
const html = (t) => (typeof t === "string" ? t : bruchstrich(t.z, t.n));
export const zahlHTML = (b) => `<span class="mathe eng">${stuecke(b).map(html).join("")}</span>`;
const zeichen = (art) => op(art === "mal" ? "·" : ":"),
  roh = (b) => (b.n === 1 ? String(b.z) : bruchstrich(b.z, b.n)); // auf Platten 3/2, nie 1 1/2
export const platteHTML = (p) => `<span class="mathe eng platte ${p.art}">${zeichen(p.art)}${p.dez ?? roh(p)}</span>`;
/** 6 : 1/2 = 6 · 2 = 12, mit dem Zwischenschritt, der hier hilft. Ohne nachher fehlt das Ergebnis */
export function kette(vorher, p, nachher) {
  const a = stuecke(vorher).map(html).join(""),
    schritte = [`${a}<span class="${p.art}">${zeichen(p.art)}${p.dez ?? roh(p)}</span>`];
  if (p.dez && p.z < p.n) schritte.push(`${a}${zeichen(p.art)}${roh(p)}`);
  if (p.art === "geteilt" && p.n > 1) {
    if (p.dez && p.z > p.n) schritte.push(`${a}${zeichen("geteilt")}${roh(p)}`);
    schritte.push(`${a}${zeichen("mal")}${roh(faktor(p))}`);
  } else if (p.art === "mal" && p.z === 1 && p.n > 1 && !p.dez) schritte.push(`${a}${zeichen("geteilt")}${p.n}`);
  if (nachher) schritte.push(`<b>${stuecke(nachher).map(html).join("")}</b>`);
  return schritte.map((s, i) => `<span class="eng">${i ? op("=") : ""}${s}</span>`).join(" ");
}

/** 6 : 3 · 2, zwei Züge hintereinander, ohne Ergebnis */
export const zweiZuege = (zahl, p, q) =>
  `<span class="eng">${stuecke(zahl).map(html).join("")}${[p, q].map((x) => `<span class="${x.art}">${zeichen(x.art)}${x.dez ?? roh(x)}</span>`).join("")}</span>`;

// ---------- Bilder ----------
/** Stücke mittig in ein Feld zeichnen und die Größe anpassen. { zeichen: art } ist ein Malpunkt oder Doppelpunkt */
function male(x, teile, cx, cy, breite, gross, farbe, schrift = MATHE, dick = 0.022) {
  const setze = (g) => (x.font = `${schrift === MATHE ? "" : "700 "}${g}px ${schrift}`),
    plan = (g) => {
      let w = 0;
      const r = teile.map((t, i) => {
        let b = g * 0.24;
        if (typeof t === "string") b = (setze(g), x.measureText(t).width);
        else if (!t.zeichen) b = (setze(g * 0.7), Math.max(x.measureText(t.z).width, x.measureText(t.n).width) + g * 0.12);
        if (i) w += g * (teile[i - 1].zeichen ? (typeof t === "string" && t.length > 2 ? 0.1 : 0.2) : 0.09);
        w += b;
        return [w - b, b];
      });
      return { w, r };
    };
  let g = gross,
    pl = plan(g);
  if (pl.w > breite) pl = plan((g *= breite / pl.w));
  x.textAlign = "center";
  x.textBaseline = "alphabetic";
  x.lineCap = x.lineJoin = "round";
  x.strokeStyle = x.fillStyle = farbe;
  teile.forEach((t, i) => {
    const m = cx - pl.w / 2 + pl.r[i][0] + pl.r[i][1] / 2,
      b = pl.r[i][1],
      text = (s, gr, y) => {
        setze(gr);
        x.fillText(s, m, y);
        x.lineWidth = g * dick; // etwas kräftiger, damit es auch schräg und klein lesbar bleibt
        if (dick) x.strokeText(s, m, y);
      },
      punkt = (y, d) => (x.beginPath(), x.arc(m, y, g * d, 0, 7), x.fill());
    if (typeof t === "string") text(t, g, cy + g * (schrift === MATHE ? 0.32 : 0.35));
    else if (t.zeichen === "mal") punkt(cy, 0.1);
    else if (t.zeichen) for (const y of [-0.17, 0.17]) punkt(cy + y * g, 0.088);
    else {
      text(String(t.z), g * 0.7, cy - g * 0.13);
      text(String(t.n), g * 0.7, cy + g * 0.59);
      x.lineWidth = g * 0.055;
      x.beginPath();
      x.moveTo(m - b / 2, cy);
      x.lineTo(m + b / 2, cy);
      x.stroke();
    }
  });
}
const platteStuecke = (p) => [{ zeichen: p.art }, p.dez ?? (p.n === 1 ? String(p.z) : { z: p.z, n: p.n })];

/** Bilder je Spielstart: beim Beenden räumt die Bühne ihre Texturen weg, ein gemeinsames Lager wäre dann leer */
export function baueBilder() {
  const lager = new Map(),
    einmal = (k, b, h, tu) => {
      if (!lager.has(k)) lager.set(k, leinwand(b, h, tu));
      return lager.get(k);
    };
  return {
    platte: (p) =>
      einmal(p.art + p.z + "/" + p.n + p.dez, 384, 384, (x) => male(x, platteStuecke(p), 192, 192, p.dez ? 352 : 318, 262, FARBEN.tinte)),
    /** Schlüsselloch auf der letzten Platte */
    schloss: () =>
      einmal("schloss", 320, 320, (x) => {
        x.fillStyle = "#fff0b8";
        x.beginPath();
        x.arc(160, 160, 112, 0, 7);
        x.fill();
        x.fillStyle = "#6a3a24";
        x.beginPath();
        x.arc(160, 132, 36, 0, 7);
        x.fill();
        x.fill(new Path2D("M146 146h28l18 80h-64z"));
      }),
    /** Hierhin kann danach der Kobold */
    koboldkopf: () =>
      einmal("kopf", 128, 128, (x) => {
        x.fillStyle = FARBEN.tinte;
        x.beginPath();
        x.arc(64, 64, 62, 0, 7);
        x.fill();
        x.translate(8, 6);
        x.scale(112 / 60, 112 / 60);
        for (const [d, f] of KOPF) {
          x.fillStyle = f;
          x.fill(new Path2D(d));
        }
      }),
    /** Drehzeichen für umgedrehte Platten, wie auf dem Knopf */
    drehzeichen: () =>
      einmal("dreh", 128, 128, (x) => {
        x.strokeStyle = x.fillStyle = FARBEN.tinte;
        x.lineWidth = 13;
        x.lineCap = "round";
        for (const w of [0, Math.PI]) {
          x.save();
          x.translate(64, 64);
          x.scale(1.45, 1.45);
          x.rotate(w);
          x.beginPath();
          x.arc(0, 0, 30, Math.PI * 1.08, Math.PI * 1.78);
          x.stroke();
          x.fill(new Path2D("M38 -4L10 -14L36 -33z"));
          x.restore();
        }
      }),
  };
}

// ---------- Kristalltafel: dieselbe für den Steinling und für das Tor ----------
const achteck = (b, h, c) =>
  new THREE.Shape(
    [
      [-b + c, -h],
      [b - c, -h],
      [b, -h + c],
      [b, h - c],
      [b - c, h],
      [-b + c, h],
      [-b, h - c],
      [-b, -h + c],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
/** wort: kleine Zeile über der Zahl, dann ist die Tafel höher. Die Ziffern sind in beiden gleich groß */
export function zahlTafel(breite, wort = "") {
  const b = breite / 2,
    h = breite * (wort ? 0.38 : 0.29),
    W = 512,
    H = Math.round((W * h) / b),
    g = new THREE.Group(),
    mat = new THREE.MeshLambertMaterial({ color: "#8a55d8", emissive: "#4a1f96", emissiveIntensity: 0.55, flatShading: true, fog: false }),
    form = { depth: 0.16, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.12, bevelSegments: 1 },
    koerper = new THREE.Mesh(new THREE.ExtrudeGeometry(achteck(b, h, breite * 0.13), form).translate(0, 0, -0.29), mat),
    front = new THREE.Mesh(new THREE.PlaneGeometry(b * 2, h * 2), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false })),
    q = new THREE.Quaternion();
  front.position.z = 0.012;
  front.renderOrder = 12;
  g.add(koerper, front);
  return Object.assign(g, {
    mat,
    halb: { x: b + 0.1, y: h + 0.1 },
    zeige(z, grund = FARBEN.kristall) {
      front.material.map?.dispose();
      front.material.map = leinwand(W, H, (x) => {
        const c = W * 0.13;
        x.fillStyle = grund;
        x.beginPath();
        for (const [i, j] of [
          [c, 0],
          [W - c, 0],
          [W, c],
          [W, H - c],
          [W - c, H],
          [c, H],
          [0, H - c],
          [0, c],
        ])
          x.lineTo(i, j);
        x.fill();
        if (wort) {
          x.font = `500 82px ${JOST}`;
          x.textAlign = "center";
          x.fillStyle = FARBEN.creme;
          x.fillText(wort, W / 2, 92);
        }
        male(x, stuecke(z), W / 2, wort ? H * 0.63 : H / 2, W * 0.82, 236, FARBEN.creme, JOST, 0);
      });
      front.material.needsUpdate = true;
    },
    /** Immer frontal zur Kamera, damit beide Zahlen gleich gut zu lesen sind */
    schau(kamera) {
      g.parent.getWorldQuaternion(q).invert().multiply(kamera.quaternion);
      g.quaternion.copy(q);
    },
  });
}
export const vergleich = (a, b) => Math.sign(Math.round((wert(a) - wert(b)) * 1e6));

// ---------- Zeichen für das Bedienfeld ----------
const kreis = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const KOPF = [
  ["M1 25l18 4-3 10zM59 25l-18 4 3 10z", "#76b944"],
  [kreis(30, 36, 17), "#9ad860"],
  ["M12 29Q30 21 48 29L32 3z", "#a24fc0"],
  [kreis(23, 36, 3.6) + kreis(37, 36, 3.6), "#2b1d3d"],
  ["M21 43q9 7 18 0q-9 3-18 0z", "#2b1d3d"],
];
const KIND = [
  [kreis(30, 35, 17), "#f2bd92"],
  ["M11 31a19 19 0 0 1 38 0l4 3H7z", "#ffd23f"],
  [kreis(30, 21, 6), "#59607a"],
  [kreis(30, 21, 3.6), "#fffbd0"],
  [kreis(23, 39, 3) + kreis(37, 39, 3), "#2b1d3d"],
  ["M23 45q7 6 14 0q-7 3-14 0z", "#a8543c"],
];
const bild = (teile) => `<svg viewBox="0 0 60 56" aria-hidden="true">${teile.map(([d, f]) => `<path d="${d}" fill="${f}"/>`).join("")}</svg>`;
export const koboldSVG = bild(KOPF),
  kindSVG = bild(KIND);
/** zustand: auf, zu, offen (noch nicht gespielt) */
export const torSVG = (zustand) => {
  const auf = zustand === "auf",
    tuer = "M12 50V25a12 12 0 0 1 24 0v25z";
  return (
    `<svg viewBox="0 0 48 52" class="tor ${zustand}" aria-hidden="true">` +
    `<path d="M4 50V24a20 20 0 0 1 40 0v26z" fill="${auf ? "#f2b84b" : "#a08fb8"}"/>` +
    `<path d="${tuer}" fill="${auf ? "#fff0b8" : "#6b4434"}"/>` +
    (zustand === "zu" ? '<path d="M17 27l14 14m0-14L17 41" stroke="#ff9d90" stroke-width="5" stroke-linecap="round"/>' : "") +
    "</svg>"
  );
};
