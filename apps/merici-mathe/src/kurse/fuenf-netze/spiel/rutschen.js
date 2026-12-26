// Beim Spannen rückt jedes Tier neben der Schnur sichtbar auf seine Seite: gefangene hinein, alle anderen hinaus. Kennt weder DOM noch Szene.
import { drin } from "./regeln.js";

// Halbe Breite und Höhe der Körper im Bild, in Kästchen und mit etwas Luft
const TIER = [[0.25, 0.39], [0.37, 0.39]], // Würmchen, Falter
  IGEL = [0.38, 0.42],
  RUND = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)]),
  WEGE = [[0, 0]];
for (let r = 0.05; r < 0.62; r += 0.05) for (const [c, s] of RUND) WEGE.push([c * r, s * r]);

/** Anteil des Körpers, der auf der richtigen Seite der Schnur liegt: 1 = die Schnur geht nirgends hindurch */
function klar(ecken, [x, y], [b, h], innen) {
  const passt = (p) => drin(ecken, p) === (innen ? 2 : 0);
  if (!passt([x, y])) return 0;
  if (!innen && ecken.some((e) => ((e[0] - x) / b) ** 2 + ((e[1] - y) / h) ** 2 < 1)) return 0.4;
  return RUND.filter(([c, s]) => passt([x + c * b, y + s * h])).length / 16;
}
const stoesst = (p, a, q, b) => ((p[0] - q[0]) / (a[0] + b[0])) ** 2 + ((p[1] - q[1]) / (a[1] + b[1])) ** 2 < 0.8;

/**
 * tiere: [{ nr, s (Schwarm), ort, innen }], igel: [Gitterpunkt]. Gibt nur die zurück, die rücken: [{ nr, ort, gross }].
 * In sehr schmalen Netzen machen sie sich klein (gross unter 1).
 */
export function rutsche(ecken, tiere, igel = []) {
  const fest = igel.map((ort) => ({ ort, leib: IGEL })),
    offen = [],
    aus = [];
  for (const t of tiere) {
    const leib = TIER[t.s] ?? TIER[0];
    if (klar(ecken, t.ort, leib, t.innen) === 1) fest.push({ ort: t.ort, leib });
    else offen.push({ ...t, leib });
  }
  for (const t of offen) {
    let best = null;
    for (const gross of t.innen ? [1, 0.85, 0.7, 0.55] : [1]) {
      const leib = t.leib.map((z) => z * gross);
      for (const [dx, dy] of WEGE) {
        const ort = [t.ort[0] + dx, t.ort[1] + dy], k = klar(ecken, ort, leib, t.innen);
        if (!k) continue;
        const note = 4 * (1 - k) + Math.hypot(dx, dy) + (1 - gross) + (fest.some((f) => stoesst(ort, leib, f.ort, f.leib)) ? 1 : 0);
        if (!best || note < best.note) best = { note, ort, gross, leib };
      }
    }
    if (!best) continue;
    fest.push(best);
    aus.push({ nr: t.nr, ort: best.ort, gross: best.gross });
  }
  return aus;
}
