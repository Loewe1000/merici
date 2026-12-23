/** Gegenstände, die in mehreren Welten vorkommen: Dielen, Wände, Kisten, Fässer, Laternen, Zäune, Eimer, Zahnräder. */
import { Bau, Q, zufall, type V3 } from "./bau";
import { FARBE } from "./farben";

/** Holzboden aus Dielen längs x, Oberkante y = 0, Mitte (x, z) */
export function dielen(b: Bau, breite: number, tiefe: number, { x = 0, y = 0, z = 0, brett = 0.5, farben = [FARBE.holz, "#c2874e", "#cf965c"] as string[] } = {}): void {
  const n = Math.max(1, Math.round(tiefe / brett));
  const t = tiefe / n;
  for (let i = 0; i < n; i++) {
    const stoss = (zufall(i * 3 + 1) - 0.5) * breite * 0.6;
    const [links, rechts] = [breite / 2 + stoss, breite / 2 - stoss];
    b.quader(links - 0.015 * t, 0.1 * t + 0.02, t * 0.96, farben[i % farben.length], { p: [x - breite / 2 + links / 2, y - 0.05 * t - 0.01, z - tiefe / 2 + (i + 0.5) * t] }, 0.012)
      .quader(rechts - 0.015 * t, 0.1 * t + 0.02, t * 0.96, farben[(i + 1) % farben.length], { p: [x + breite / 2 - rechts / 2, y - 0.05 * t - 0.01, z - tiefe / 2 + (i + 0.5) * t] }, 0.012);
  }
  b.quader(breite, 0.05, tiefe, FARBE.holzDunkel, { p: [x, y - 0.1 * t - 0.03, z] }, 0);
}
/** Bretterwand (blickt nach +z), Unterkante y */
export function bretterwand(b: Bau, breite: number, hoehe: number, { x = 0, y = 0, z = 0, brett = 0.44, farben = [FARBE.creme, FARBE.cremeDunkel] as string[], pfosten = true } = {}): void {
  const n = Math.max(1, Math.round(breite / brett));
  const w = breite / n;
  for (let i = 0; i < n; i++) b.quader(w * 0.985, hoehe, 0.1, farben[i % farben.length], { p: [x - breite / 2 + (i + 0.5) * w, y + hoehe / 2, z] }, 0.02);
  if (pfosten) for (const s of [-1, 1]) b.quader(0.16, hoehe + 0.16, 0.18, FARBE.holzDunkel, { p: [x + (s * breite) / 2, y + (hoehe + 0.16) / 2, z + 0.03] }, 0.03);
}
/** Holzkiste mit Leisten, Kantenlänge etwa `s`, Unterkante y */
export function kiste(b: Bau, x: number, y: number, z: number, s = 0.6, farbe: string = FARBE.holzHell, leiste: string = FARBE.holzDunkel): void {
  b.quader(s, s * 0.84, s * 0.92, farbe, { p: [x, y + s * 0.42, z] }, 0.04 * s);
  for (const h of [0.08, 0.76]) b.quader(s * 1.06, s * 0.13, s * 0.98, leiste, { p: [x, y + s * h, z] }, 0.02 * s);
  for (const q of [-1, 1]) b.quader(s * 0.13, s * 0.84, s * 0.98, leiste, { p: [x + q * s * 0.46, y + s * 0.42, z] }, 0.02 * s);
}
export function fass(b: Bau, x: number, y: number, z: number, s = 1): void {
  b.profil([[0, 0], [0.23, 0], [0.3, 0.24], [0.3, 0.48], [0.23, 0.72], [0, 0.72]].map(([a, h]) => [a * s, h * s] as [number, number]), FARBE.holz, { p: [x, y, z] }, 16);
  for (const h of [0.12, 0.6]) b.ring(0.276 * s, 0.03 * s, FARBE.metall, { p: [x, y + h * s, z], r: [Q, 0, 0] });
}
/** Laterne auf einem Pfahl; der Schirm sitzt bei y + 1,5·s. Licht (Schein, PointLight) setzt die Welt selbst dazu. */
export function laterne(b: Bau, x: number, y: number, z: number, s = 1): V3 {
  b.rohr(0.045 * s, 0.06 * s, 1.35 * s, FARBE.holzDunkel, { p: [x, y + 0.67 * s, z] }, 8).rohr(0.13 * s, 0.13 * s, 0.05 * s, FARBE.dunkel, { p: [x, y + 1.36 * s, z] }, 10)
    .rohr(0.1 * s, 0.1 * s, 0.24 * s, FARBE.lampe, { p: [x, y + 1.5 * s, z] }, 10).kegel(0.18 * s, 0.14 * s, FARBE.rotDunkel, { p: [x, y + 1.69 * s, z] }, 10);
  return [x, y + 1.5 * s, z];
}
/** Lattenzaun von a nach b am Boden y */
export function zaun(b: Bau, a: [number, number], c: [number, number], y = 0, s = 1, farbe: string = FARBE.creme): void {
  const [dx, dz] = [c[0] - a[0], c[1] - a[1]];
  const l = Math.hypot(dx, dz);
  const w = -Math.atan2(dz, dx);
  const n = Math.max(1, Math.round(l / (0.34 * s)));
  for (const h of [0.22, 0.44]) b.quader(l, 0.05 * s, 0.04 * s, FARBE.holzHell, { p: [(a[0] + c[0]) / 2, y + h * s, (a[1] + c[1]) / 2], r: [0, w, 0] }, 0);
  for (let i = 0; i <= n; i++) b.quader(0.1 * s, 0.6 * s, 0.05 * s, farbe, { p: [a[0] + (dx * i) / n, y + 0.3 * s, a[1] + (dz * i) / n], r: [0, w, 0] }, 0.02 * s);
}
/** Farbeimer mit Henkel; `farbe` ist der Inhalt */
export function eimer(b: Bau, x: number, y: number, z: number, farbe: string, s = 1): void {
  b.rohr(0.2 * s, 0.16 * s, 0.32 * s, FARBE.metallHell, { p: [x, y + 0.16 * s, z] }, 16).rohr(0.175 * s, 0.175 * s, 0.02 * s, farbe, { p: [x, y + 0.325 * s, z] }, 16).ring(0.2 * s, 0.018 * s, FARBE.metall, { p: [x, y + 0.32 * s, z], r: [Q, 0, 0] })
    .quader(0.09 * s, 0.14 * s, 0.02 * s, farbe, { p: [x + 0.05 * s, y + 0.24 * s, z + 0.187 * s] }, 0.008 * s);
}
/** Zahnrad in der xy-Ebene, Mitte im Ursprung der Lage */
export function zahnrad(b: Bau, r: number, zaehne: number, farbe: string, p: V3, dick = 0.12, rot: V3 = [0, 0, 0]): void {
  const punkte: [number, number][] = [];
  for (let i = 0; i < zaehne * 4; i++) {
    const w = (i / (zaehne * 4)) * Math.PI * 2;
    const q = i % 4 < 2 ? r * 1.13 : r * 0.9;
    punkte.push([Math.cos(w) * q, Math.sin(w) * q]);
  }
  b.platte(punkte, dick, farbe, { p, r: rot }).rohr(r * 0.22, r * 0.22, dick * 1.5, FARBE.messing, { p, r: [rot[0] + Q, rot[1], rot[2]] }, 12);
}
/** Wimpel oder Fahne an einem Mast, Fuß bei (x, y, z) */
export function fahne(b: Bau, x: number, y: number, z: number, farbe: string = FARBE.rot, s = 1): void {
  b.rohr(0.03 * s, 0.045 * s, 1.7 * s, FARBE.holzHell, { p: [x, y + 0.85 * s, z] }, 8).kugel(0.07 * s, FARBE.messing, { p: [x, y + 1.72 * s, z] }, 10).platte([[0, 0], [0.72 * s, -0.2 * s], [0, -0.42 * s]], 0.02 * s, farbe, { p: [x + 0.03 * s, y + 1.62 * s, z] });
}
