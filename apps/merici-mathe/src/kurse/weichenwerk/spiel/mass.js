// Maße der Bretter in Weltlängen und die Bahnen der Kugeln. Nur Rechnen, ohne three.js.
import { NETZE } from "./regeln.js";

export const FACH = 2.3, // Breite eines Fachs
  BREIT = 2, // Weiche
  PLATTE = 1.06, // Höhe der Zahlentafel
  FIRST = 0.36, // so hoch ragt das Dach darüber
  REIHE = 1.98, // Abstand der Reihen
  UNTEN = 3.3, // Unterkante des Bretts, dort fallen die Kugeln heraus
  R = 0.095, // Kugel
  ABSTAND = 13, // von Brett zu Brett
  Z = 0.36, // Ebene, in der die Kugeln laufen
  LAGE = 0.15, // Höhe einer Lage im Hals, je Lage 5 Kugeln
  KORB = { b: 1.62, t: 0.78, h: 1.12 };
const G = 22;

/** Unterkante der Tafel und Mitte jedes Platzes, dazu die Höhe des Auslaufs unter dem Behälter */
export function masse(netz) {
  const N = NETZE[netz],
    y = (reihe) => UNTEN + 0.66 + (N.reihen - 1 - reihe) * REIHE;
  return {
    plaetze: N.knoten.map((k) => ({ x: k.x * FACH, y: y(k.reihe) })),
    faecher: N.faecher.map((f) => f * FACH),
    auslauf: y(0) + PLATTE + FIRST + 0.42,
    reihen: N.reihen,
  };
}
/** Mittellinie einer Bahn von der Dachkante bis zum Ziel: [[x, y, halbe Breite], …] */
export function rinne(netz, k, seite) {
  const m = masse(netz),
    p = m.plaetze[k],
    zu = NETZE[netz].knoten[k].zu[seite],
    x = p.x + (seite ? 1 : -1) * (BREIT / 2 + 0.17);
  if (zu.k === undefined)
    return [
      [x, p.y + PLATTE + 0.1, 0.17],
      [x, p.y + 0.1, 0.17],
      [m.faecher[zu.f], UNTEN + 0.16, 0.2],
      [m.faecher[zu.f], UNTEN, 0.2],
    ];
  const q = m.plaetze[zu.k];
  return [
    [x, p.y + PLATTE + 0.1, 0.17],
    [x, p.y + 0.12, 0.17],
    [q.x + (x - q.x) * 0.45, (p.y + q.y + PLATTE + FIRST) / 2 - 0.08, 0.36],
    [q.x, q.y + PLATTE + 0.16, 0.74],
  ];
}
/** Stifte, an denen die Kugeln abprallen, je Bahn */
export function stifte(netz, k, seite) {
  const r = rinne(netz, k, seite),
    zu = NETZE[netz].knoten[k].zu[seite],
    s = seite ? 1 : -1;
  if (zu.k === undefined) return [[(r[1][0] + r[2][0]) / 2 + s * 0.03, r[1][1] - (r[1][1] - r[2][1]) * 0.42]];
  return [
    [r[1][0] - s * 0.05, r[1][1] - 0.12],
    [r[2][0] + s * 0.12, r[2][1] + 0.02],
  ];
}
/** Höhe des Dachs an der Stelle x einer Weiche mit linkem Anteil a */
export function dach(platz, a, x) {
  const u = (x - platz.x) / BREIT + 0.5,
    k = u < a ? u / a : (1 - u) / (1 - a);
  return platz.y + PLATTE + FIRST * Math.max(0, Math.min(1, k));
}
/** Ort der n-ten Kugel in einem Hals mit Unterkante y */
export function imHals(n, x, y) {
  const lage = Math.floor(n / 5),
    w = ((n % 5) / 5 + (lage % 2) * 0.1 + 0.05) * Math.PI * 2;
  return [x + Math.cos(w) * 0.165, y + R + lage * LAGE, Z + Math.sin(w) * 0.165];
}
/** Ort der n-ten Kugel in einem Kasten mit Mitte x, Innenmaß b und t: volle Lagen, leicht gerüttelt */
export function imKasten(n, x, y, z, b, t) {
  const je = Math.floor(b / (2.06 * R)),
    tief = Math.floor(t / (2.06 * R)),
    lage = Math.floor(n / (je * tief)),
    m = n % (je * tief),
    wackel = Math.sin(n * 12.9898) * 0.014,
    i = (m * ([7, 5, 11, 13].find((f) => (je * tief) % f) ?? 1)) % (je * tief),
    s = i % je,
    q = Math.floor(i / je),
    v = (lage % 2 ? 1 : -1) * 0.02; // nicht Reihe für Reihe füllen
  return [x + (s - (je - 1) / 2) * (b / je) + v + wackel, y + R + lage * R * 1.72 + wackel * 0.6, z + (q - (tief - 1) / 2) * (t / tief) + wackel];
}
/** Was ein satter Vogel nicht mehr nimmt, bleibt vor seinen Füßen liegen */
export const amBoden = (n, x) => imKasten(n, x, 0, 0.92, 2.1, 0.62);
export const imKorb = (n, x, y) => imKasten(n, x, y, Z, KORB.b - 0.06, KORB.t - 0.06);

/** Sprung von a nach b: Dauer bei kleiner Hüpfhöhe */
const dauer = (h, b) => {
  const hoch = Math.max(b, 0.02 - h);
  return (Math.sqrt(2 * G * hoch) + Math.sqrt(2 * G * (hoch + h))) / G;
};
/**
 * Bahn einer Kugel als Liste von Aufschlägen { x, y, z, t, k?, s? }: k, s = Weiche und Seite bei der Berührung mit dem Dach.
 * anteil(k) = linker Anteil der Weiche, w() Zufall für das Aussehen (nicht für die Wege),
 * ziel: weitere Punkte unter dem Fach [[x, y, z, hüpf], …]
 */
export function bahn(netz, wege, fach, anteil, w, ziel) {
  const m = masse(netz),
    auf = [{ x: (w() - 0.5) * 0.3, y: m.auslauf, z: Z + (w() - 0.5) * 0.2, t: 0 }];
  const zu = (x, y, b, mehr) => {
    const a = auf.at(-1);
    auf.push({ x, y, z: mehr?.z ?? Z + (w() - 0.5) * 0.26, t: a.t + dauer(a.y - y, b), ...mehr });
  };
  for (const [k, s, u] of wege) {
    const p = m.plaetze[k],
      a = anteil(k),
      x = p.x + (Math.min(0.985, Math.max(0.015, u)) - 0.5) * BREIT,
      r = s ? 1 : -1,
      kante = p.x + r * (BREIT / 2 + 0.03),
      weg = Math.abs(kante - x);
    zu(x, dach(p, a, x) + R, 0.03, { k, s });
    if (weg > 0.75) {
      const q = x + (kante - x) * (0.45 + w() * 0.15);
      zu(q, dach(p, a, q) + R, 0.07 + w() * 0.05);
    }
    if (weg > 0.25) zu(kante, p.y + PLATTE + R, 0.05 + w() * 0.05);
    for (const [px, py] of stifte(netz, k, s)) zu(px + (w() - 0.5) * 0.13, py + R + 0.05, 0.02 + w() * 0.07);
  }
  zu(m.faecher[fach] + (w() - 0.5) * 0.16, UNTEN, 0.02);
  for (const [x, y, z, b = 0.02, mehr] of ziel) zu(x, y, b, { z, ...mehr });
  return auf;
}
/** Ort zur Zeit t auf der Bahn; schreibt in aus und gibt den Index des letzten Aufschlags zurück */
export function ort(b, t, i, aus) {
  while (i < b.length - 2 && t >= b[i + 1].t) i++;
  const p = b[i],
    q = b[i + 1],
    d = q.t - p.t,
    k = Math.min(1, (t - p.t) / d),
    s = Math.min(t - p.t, d),
    v = (q.y - p.y) / d + (G * d) / 2;
  aus[0] = p.x + (q.x - p.x) * k;
  aus[1] = p.y + v * s - (G / 2) * s * s;
  aus[2] = p.z + (q.z - p.z) * k;
  return i;
}
