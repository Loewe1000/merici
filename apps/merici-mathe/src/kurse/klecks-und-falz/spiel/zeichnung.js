// Alles, was auf Leinwand gemalt wird: Vorder- und Rückseite des Blattes, Schatten zwischen den Lagen, Falzlinie, Ring, Kreuze, Symmetrie.
import { wuerfel } from "../../spielwerk/zufall.js";
import { N, nr, seite, text } from "./regeln.js";

export const S = 176, // Pixel je Kästchen auf dem Blatt
  Z = 150, // Pixel je Kästchen auf der Zeichenebene
  RAND = 1, // die Zeichenebene ragt so weit über das Blatt
  LOCH = 0.36;
/** Farben mit fester Bedeutung: g und h sind die Falze, falsch markiert Fehler */
export const FARBE = { g: "#c2185b", h: "#00695c", falsch: "#c62828", stift: "#22262e", ring: "#c2185b", tipp: "#00695c" };
export const RUECKEN = [
  ["#f0aa6b", "#f7c08a"],
  ["#7cb8d4", "#97cbe2"],
  ["#dd9aa8", "#ebb3be"],
];

const flaeche = (b, h = b) => Object.assign(document.createElement("canvas"), { width: b, height: h });
const kreis = (g, x, y, r) => (g.beginPath(), g.arc(x, y, r, 0, 7));

function klecks(g, x, y, saat) {
  const w = wuerfel(saat * 97 + 5),
    n = 11,
    r = Array.from({ length: n }, () => 0.265 + w.zahl() * 0.07),
    P = (i) => {
      const a = (i / n) * Math.PI * 2 + saat,
        k = r[((i % n) + n) % n] * S;
      return [x + Math.cos(a) * k, y + Math.sin(a) * k];
    };
  const farbe = g.createRadialGradient(x - 0.08 * S, y - 0.1 * S, 0.02 * S, x, y, 0.34 * S);
  farbe.addColorStop(0, "#4a50b8");
  farbe.addColorStop(0.55, "#2b2f86");
  farbe.addColorStop(1, "#1b1e5e");
  g.fillStyle = farbe;
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const [a, b] = [P(i), P(i + 1)],
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (i) g.quadraticCurveTo(a[0], a[1], m[0], m[1]);
    else g.moveTo(m[0], m[1]);
  }
  g.fill();
  for (let i = 0; i < 4; i++) {
    const a = w.zahl() * 7,
      k = 0.028 + w.zahl() * 0.022;
    kreis(g, x + Math.cos(a) * (0.345 - k) * S, y + Math.sin(a) * (0.345 - k) * S, k * S);
    g.fill();
  }
  g.fillStyle = "#ffffffb0";
  g.beginPath();
  g.ellipse(x - 0.09 * S, y - 0.11 * S, 0.055 * S, 0.03 * S, -0.7, 0, 7);
  g.fill();
}
function stern(g, x, y) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = (i % 2 ? 0.2 : 0.42) * S,
      a = (i / 5) * Math.PI - Math.PI / 2;
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r + 0.02 * S);
  }
  g.closePath();
  const f = g.createLinearGradient(x, y - 0.4 * S, x, y + 0.4 * S);
  f.addColorStop(0, "#ffd34d");
  f.addColorStop(1, "#f0a010");
  g.fillStyle = f;
  g.strokeStyle = "#9a6203";
  g.lineWidth = 0.035 * S;
  g.lineJoin = "round";
  g.fill();
  g.stroke();
}
function raster(g, farbe) {
  g.strokeStyle = farbe;
  g.lineWidth = 6.5;
  g.beginPath();
  for (let i = 1; i < N; i++) (g.moveTo(i * S, 0), g.lineTo(i * S, N * S), g.moveTo(0, i * S), g.lineTo(N * S, i * S));
  g.stroke();
}
/** Mitte des Kästchens auf dem Blatt */
const M = ([x, y]) => [(x - 0.5) * S, (N - y + 0.5) * S];

const P = 64; // Pixel je Kästchen für das Papier im Durchlicht
/**
 * Vorder- und Rückseite, dazu für den Leuchttisch, was durch jede Lage scheint: tinte (Kleckse und Sterne) und papier (je Lage etwas dunkler, Löcher hell).
 * male({ kleckse, sterne, loecher (Set), knicke [[a, b]], ruecken, licht })
 */
export function baueSeiten() {
  const vorn = flaeche(N * S),
    hinten = flaeche(N * S),
    tinte = flaeche(N * S),
    papier = flaeche(N * P),
    faser = flaeche(256);
  const f = faser.getContext("2d"),
    w = wuerfel(3);
  for (let i = 0; i < 500; i++) {
    f.strokeStyle = w.zahl() < 0.5 ? "#7a5a2009" : "#ffffff30";
    f.beginPath();
    const x = w.zahl() * 256,
      y = w.zahl() * 256,
      a = w.zahl() * 7;
    f.moveTo(x, y);
    f.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14);
    f.stroke();
  }
  const fasern = (g) => {
    g.fillStyle = g.createPattern(faser, "repeat");
    g.fillRect(0, 0, N * S, N * S);
  };
  function fertig(g, { loecher, knicke }) {
    for (const [a, b] of knicke)
      for (const [dx, farbe] of [
        [-2, "#00000026"],
        [2, "#ffffffa0"],
      ]) {
        g.strokeStyle = farbe;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo((a[0] - 0.5) * S + dx, (N - a[1] + 0.5) * S + dx);
        g.lineTo((b[0] - 0.5) * S + dx, (N - b[1] + 0.5) * S + dx);
        g.stroke();
      }
    for (const i of loecher) {
      const [x, y] = M([(i % N) + 1, Math.floor(i / N) + 1]);
      g.strokeStyle = "#5b432355";
      g.lineWidth = 0.05 * S;
      kreis(g, x, y, (LOCH + 0.005) * S);
      g.stroke();
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = "#000";
      kreis(g, x, y, LOCH * S);
      g.fill();
      g.globalCompositeOperation = "source-over";
    }
  }
  function durchlicht({ kleckse, sterne, loecher }) {
    let g = tinte.getContext("2d");
    g.clearRect(0, 0, N * S, N * S);
    for (const p of kleckse) if (!loecher.has(nr(p))) klecks(g, ...M(p), nr(p) + 1);
    for (const p of sterne) if (!loecher.has(nr(p))) stern(g, ...M(p));
    g = papier.getContext("2d");
    g.clearRect(0, 0, N * P, N * P);
    g.fillStyle = "#5e4a48";
    g.globalAlpha = 0.09;
    g.fillRect(0, 0, N * P, N * P);
    g.globalAlpha = 0.62;
    g.fillStyle = "#fffef2";
    for (const i of loecher) {
      const x = ((i % N) + 0.5) * P,
        y = (N - 0.5 - Math.floor(i / N)) * P;
      g.globalCompositeOperation = "destination-out";
      g.globalAlpha = 1;
      kreis(g, x, y, LOCH * P);
      g.fill();
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 0.62;
      g.fill();
    }
    g.globalAlpha = 1;
  }
  return {
    vorn,
    hinten,
    tinte,
    papier,
    male(o) {
      let g = vorn.getContext("2d");
      g.globalCompositeOperation = "source-over";
      g.fillStyle = "#fdf7e6";
      g.fillRect(0, 0, N * S, N * S);
      fasern(g);
      raster(g, "#6f8dab");
      o.kleckse.forEach((p) => klecks(g, ...M(p), nr(p) + 1));
      o.sterne.forEach((p) => stern(g, ...M(p)));
      fertig(g, o);
      g = hinten.getContext("2d");
      g.fillStyle = o.ruecken[0];
      g.fillRect(0, 0, N * S, N * S);
      g.fillStyle = o.ruecken[1];
      for (let y = 0; y < N * 2; y++) for (let x = 0; x < N * 2; x++) (kreis(g, (x + 0.5) * S * 0.5, (y + 0.5) * S * 0.5, 0.045 * S), g.fill());
      fasern(g);
      raster(g, "#ffffffa0");
      fertig(g, o);
      if (o.licht) durchlicht(o);
    },
  };
}

/** Kantenschatten einer Lage: dreiecke [[p, p, p]] in Kästchenkoordinaten. Der Schatten liegt außen um das Stück */
export function lagenschatten(dreiecke, weich = 0.2, dunkel = 0.6) {
  const z = 48,
    c = flaeche((N + 2) * z),
    g = c.getContext("2d");
  g.shadowColor = `rgba(40,24,8,${dunkel})`;
  g.shadowBlur = weich * z;
  g.shadowOffsetX = 4000 + 0.05 * z;
  g.shadowOffsetY = 0.07 * z;
  const form = (dx) => {
    g.beginPath();
    for (const d of dreiecke) {
      // alle gleich herum, sonst löschen sich benachbarte Dreiecke aus
      const [a, b, e] = d,
        um = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]) < 0 ? [a, e, b] : d;
      um.forEach((p, i) => g[i ? "lineTo" : "moveTo"]((p[0] + 0.5) * z + dx, (N + 1.5 - p[1]) * z));
      g.closePath();
    }
    g.fill();
  };
  form(-4000);
  // unter dem Stück selbst bleibt es hell, sonst wären die Löcher schwarz
  g.shadowColor = "transparent";
  g.globalCompositeOperation = "destination-out";
  form(0);
  form(0); // zweimal, sonst bleiben an den Kanten der Dreiecke feine Linien
  return c;
}

// ------------------------------------------------------------ Zeichenebene über dem Blatt
const X = (x) => (x - 0.5 + RAND) * Z,
  Y = (y) => (N - y + 0.5 + RAND) * Z;
export const ZEICHEN = (N + 2 * RAND) * Z;
export const baueEbene = () => flaeche(ZEICHEN);

function linie(g, a, b, farbe, dick, strich = []) {
  g.strokeStyle = farbe;
  g.lineWidth = dick * Z;
  g.lineCap = "round";
  g.setLineDash(strich.map((s) => s * Z));
  g.beginPath();
  g.moveTo(X(a[0]), Y(a[1]));
  g.lineTo(X(b[0]), Y(b[1]));
  g.stroke();
  g.setLineDash([]);
}
/** Buchstabe mit hellem Grund, damit er auf jeder Farbe lesbar bleibt */
function buchstabe(g, t, p, farbe, gross = 0.52, lage = "italic ") {
  g.font = `${lage}${gross * Z}px Mathe`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const b = Math.max(0.5, g.measureText(t).width / Z + 0.2) * Z,
    h = (gross + 0.1) * Z;
  g.fillStyle = "#fffdf4ee";
  g.beginPath();
  g.roundRect(X(p[0]) - b / 2, Y(p[1]) - h / 2, b, h, 0.12 * Z);
  g.fill();
  g.fillStyle = farbe;
  g.fillText(t, X(p[0]), Y(p[1]) + 0.03 * Z);
}
const spitze = (g, a, b, farbe) => {
  const w = Math.atan2(Y(b[1]) - Y(a[1]), X(b[0]) - X(a[0])),
    k = 0.3 * Z;
  g.fillStyle = farbe;
  g.beginPath();
  g.moveTo(X(b[0]) + Math.cos(w) * k * 0.4, Y(b[1]) + Math.sin(w) * k * 0.4);
  for (const d of [2.6, -2.6]) g.lineTo(X(b[0]) + Math.cos(w + d) * k, Y(b[1]) + Math.sin(w + d) * k);
  g.fill();
};

/** Falzwahl: Linie, umklappender Teil getönt, Pfeil zur anderen Seite */
export function maleFalz(g, f, klappt, teile, name) {
  const da = teile.filter((d) => Math.sign(seite(f, d.mitte)) === klappt),
    hilf = (maleFalz.hilf ??= flaeche(ZEICHEN)),
    h = hilf.getContext("2d");
  h.clearRect(0, 0, ZEICHEN, ZEICHEN);
  h.fillStyle = h.strokeStyle = FARBE[name];
  h.lineWidth = 2;
  h.beginPath();
  for (const d of da) (d.ecken.forEach((p, i) => h[i ? "lineTo" : "moveTo"](X(p[0]), Y(p[1]))), h.closePath());
  h.fill();
  h.stroke();
  g.globalAlpha = 0.16;
  g.drawImage(hilf, 0, 0);
  g.globalAlpha = 1;
  // nur so lang wie der Packen, dazu ein kurzes Stück darüber hinaus
  const auf = teile
      .flatMap((d) => d.ecken)
      .filter((p) => Math.abs(seite(f, p)) < 1e-6)
      .sort((p, q) => p[0] - q[0] || p[1] - q[1]),
    [p0, p1] = [auf[0], auf.at(-1)],
    lang = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]),
    v0 = [((p1[0] - p0[0]) / lang) * 0.32, ((p1[1] - p0[1]) / lang) * 0.32],
    a = [p0[0] - v0[0], p0[1] - v0[1]],
    b = [p1[0] + v0[0], p1[1] + v0[1]];
  linie(g, a, b, "#fffdf4", 0.13);
  linie(g, a, b, FARBE[name], 0.07, [0.26, 0.17]);
  // Pfeil: von der Mitte des Stücks über den Falz
  const m = [0, 1].map((k) => da.reduce((s, d) => s + d.mitte[k], 0) / da.length),
    n = f.art === "s" ? [1, 0] : f.art === "w" ? [0, 1] : f.art === "d" ? [-Math.SQRT1_2, Math.SQRT1_2] : [Math.SQRT1_2, Math.SQRT1_2],
    ab = f.art === "s" ? m[0] - f.c - 0.5 : f.art === "w" ? m[1] - f.c - 0.5 : seite(f, m) / Math.SQRT2,
    fuss = [m[0] - n[0] * ab, m[1] - n[1] * ab],
    v = Math.min(1.1, Math.max(0.6, Math.abs(ab))) * Math.sign(ab),
    A = [fuss[0] + n[0] * v, fuss[1] + n[1] * v],
    B = [fuss[0] - n[0] * v, fuss[1] - n[1] * v];
  linie(g, A, B, "#fffdf4", 0.2);
  linie(g, A, B, FARBE[name], 0.1);
  spitze(g, A, B, FARBE[name]);
}
/** Ring um das Kästchen, das gelocht werden soll, dazu seine Zahlen am Rand der Matte */
export function maleRing(g, [x, y]) {
  g.lineWidth = 0.15 * Z;
  g.strokeStyle = "#fffdf4";
  kreis(g, X(x), Y(y), LOCH * Z);
  g.stroke();
  g.lineWidth = 0.08 * Z;
  g.strokeStyle = FARBE.ring;
  g.stroke();
  g.font = `700 ${0.42 * Z}px Jost`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const [t, a, b] of [
    [x, X(x), Y(0.12)],
    [y, X(0.12), Y(y)],
  ]) {
    g.fillStyle = "#fff3c4";
    kreis(g, a, b, 0.3 * Z);
    g.fill();
    g.fillStyle = "#23443c";
    g.fillText(t, a, b + 0.03 * Z);
  }
}
/** Leuchttisch: Was an einer Stelle übereinanderliegt. n Kleckse genau aufeinander bekommen ihre Zahl, ein Stern liegt sichtbar obenauf */
export function maleStapel(g, { q: [x, y], n, stern: auchStern }) {
  if (auchStern) {
    g.fillStyle = "#fffdf4";
    g.strokeStyle = FARBE.falsch;
    g.lineWidth = 0.05 * Z;
    kreis(g, X(x), Y(y), 0.45 * Z);
    g.fill();
    g.stroke();
    for (const [male, k] of [
      [klecks, 0.98],
      [stern, 0.58],
    ]) {
      g.save();
      g.translate(X(x), Y(y));
      g.scale((k * Z) / S, (k * Z) / S);
      male(g, 0, 0, 5);
      g.restore();
    }
    return;
  }
  g.font = `700 ${0.36 * Z}px Mathe`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff";
  g.fillText(n, X(x), Y(y) + 0.02 * Z);
}
/** Bleistift: Kreuz für einen Klecks, kleiner Stern für „hier nicht lochen“ */
export function maleKreuz(g, [x, y, auchStern]) {
  const k = 0.21;
  for (const [farbe, dick] of [
    ["#fffdf4", 0.17],
    [FARBE.stift, 0.09],
  ]) {
    if (!auchStern) {
      linie(g, [x - k, y - k], [x + k, y + k], farbe, dick);
      linie(g, [x - k, y + k], [x + k, y - k], farbe, dick);
      continue;
    }
    g.strokeStyle = farbe;
    g.lineWidth = dick * 0.85 * Z;
    g.lineJoin = "round";
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = (i % 2 ? 0.14 : 0.31) * Z,
        a = (i / 5) * Math.PI - Math.PI / 2;
      g.lineTo(X(x) + Math.cos(a) * r, Y(y) + Math.sin(a) * r);
    }
    g.closePath();
    g.stroke();
  }
}
/** Markierung zu einem Tipp */
export function maleHinweis(g, [x, y]) {
  for (const [farbe, dick] of [
    ["#fffdf4", 0.17],
    [FARBE.tipp, 0.09],
  ]) {
    g.strokeStyle = farbe;
    g.lineWidth = dick * Z;
    kreis(g, X(x), Y(y), 0.46 * Z);
    g.stroke();
  }
}
/** Abstand eines Punktes zum Falz: gestrichelte Strecke, die Zahl steht bei ort */
export function maleMass(g, { a, b, t, ort }) {
  linie(g, a, b, "#fffdf4", 0.14);
  linie(g, a, b, FARBE.falsch, 0.065, [0.17, 0.13]);
  buchstabe(g, t, ort, FARBE.falsch, 0.5, "");
}
export const maleFehler = (g, [x, y]) => {
  g.lineWidth = 0.09 * Z;
  g.strokeStyle = FARBE.falsch;
  kreis(g, X(x), Y(y), 0.47 * Z);
  g.stroke();
};
/** Falzlinien auf dem offenen Blatt mit Namen. strecken: [{ name, teile: [[a, b]], ort }] */
export function maleAchsen(g, strecken) {
  for (const s of strecken) for (const [a, b] of s.teile) linie(g, a, b, FARBE[s.name[0]], 0.055);
  for (const s of strecken) buchstabe(g, s.name, s.ort, FARBE[s.name[0]]);
}
/** Punkt und Bildpunkt: gestrichelte Strecke mit rechtem Winkel. Striche für „gleich lang“ kennen die Kinder nicht */
export function malePaar(g, { a, b, namen }, farbe, [na, nb]) {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    q = [-u[1], u[0]];
  const bei = (s, t) => [m[0] + u[0] * s + q[0] * t, m[1] + u[1] * s + q[1] * t];
  linie(g, a, b, farbe, 0.055, [0.17, 0.13]);
  const w = 0.3,
    ecke = [bei(w, 0), bei(w, w), bei(0, w)];
  g.strokeStyle = farbe;
  g.lineWidth = 0.05 * Z;
  g.beginPath();
  ecke.forEach((p, i) => g[i ? "lineTo" : "moveTo"](X(p[0]), Y(p[1])));
  g.stroke();
  g.fillStyle = farbe;
  kreis(g, X(bei(w / 2, w / 2)[0]), Y(bei(w / 2, w / 2)[1]), 0.045 * Z);
  g.fill();
  for (const p of [a, b]) {
    g.fillStyle = farbe;
    kreis(g, X(p[0]), Y(p[1]), 0.085 * Z);
    g.fill();
  }
  if (namen) (buchstabe(g, na, namen[0], farbe, 0.46), buchstabe(g, nb, namen[1], farbe, 0.46));
}
export const malePunkt = (g, t, p, farbe, ort) => {
  g.fillStyle = farbe;
  kreis(g, X(p[0]), Y(p[1]), 0.1 * Z);
  g.fill();
  buchstabe(g, t, ort, farbe, 0.46);
};
export { linie as maleLinie, spitze as maleSpitze, text };
