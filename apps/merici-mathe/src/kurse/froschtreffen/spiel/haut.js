// Weiche Körper aus einem Guss: Kegel und Eier verschmelzen zu einer Haut (Abstandsfunktion, Netz nach „surface nets“).
import * as THREE from "three";

const klemme = (x, a, b) => Math.max(a, Math.min(b, x));
/** Kegel mit runden Enden von a (Radius r) nach b (Radius s) */
export const kegel = (a, b, r, s = r) => {
  const d = b.map((x, i) => x - a[i]),
    l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2],
      t = klemme((px * d[0] + py * d[1] + pz * d[2]) / l, 0, 1);
    return Math.hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - (r + (s - r) * t);
  };
};
/** Ei mit Mitte m und Halbmessern r, um dz (z-Achse) und dx (x-Achse) gedreht */
export const ei = (m, r, dz = 0, dx = 0) => {
  const c = Math.cos(-dz), s = Math.sin(-dz), c2 = Math.cos(-dx), s2 = Math.sin(-dx), k = Math.min(...r);
  return (x, y, z) => {
    let px = x - m[0], py = y - m[1], pz = z - m[2];
    [px, py] = [px * c - py * s, px * s + py * c];
    [py, pz] = [py * c2 - pz * s2, py * s2 + pz * c2];
    const q = Math.hypot(px / r[0], py / r[1], pz / r[2]);
    return (q - 1) * Math.max(k, q > 1 ? k : 0);
  };
};
const weich = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/**
 * teile: Abstandsfunktionen, k: Weichheit der Übergänge, kasten: [[x0, y0, z0], [x1, y1, z1]], schritt: Maschenweite.
 * beule(x, y, z): kleiner Zuschlag für Federn und Falten. Rückgabe: { geo, punkte, normalen }
 */
export function haut(teile, { k = 0.16, kasten, schritt = 0.055, beule = null }) {
  const f = (x, y, z) => {
    let d = teile[0](x, y, z);
    for (let i = 1; i < teile.length; i++) d = weich(d, teile[i](x, y, z), k);
    return beule ? d + beule(x, y, z) : d;
  };
  const [von, bis] = kasten,
    n = von.map((v, i) => Math.ceil((bis[i] - v) / schritt) + 1),
    w = new Float32Array(n[0] * n[1] * n[2]),
    nr = (i, j, l) => i + n[0] * (j + n[1] * l);
  for (let l = 0; l < n[2]; l++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++) w[nr(i, j, l)] = f(von[0] + i * schritt, von[1] + j * schritt, von[2] + l * schritt);
  const punkte = [], normalen = [], ecken = [], platz = new Int32Array(w.length).fill(-1);
  const KANTEN = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let l = 0; l < n[2] - 1; l++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        const v = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => w[nr(i + (q & 1), j + ((q >> 1) & 1), l + (q >> 2))]),
          drin = v.filter((x) => x < 0).length;
        if (!drin || drin === 8) continue;
        const s = [0, 0, 0];
        let m = 0;
        for (const [a, b] of KANTEN) {
          if (v[a] < 0 === v[b] < 0) continue;
          const t = v[a] / (v[a] - v[b]);
          s[0] += (a & 1) + ((b & 1) - (a & 1)) * t;
          s[1] += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
          s[2] += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
          m++;
        }
        const p = [i, j, l].map((c, q) => von[q] + (c + s[q] / m) * schritt),
          e = schritt * 0.5,
          g = [0, 1, 2].map((q) => f(p[0] + (q === 0 ? e : 0), p[1] + (q === 1 ? e : 0), p[2] + (q === 2 ? e : 0))
            - f(p[0] - (q === 0 ? e : 0), p[1] - (q === 1 ? e : 0), p[2] - (q === 2 ? e : 0))),
          L = Math.hypot(...g) || 1;
        platz[nr(i, j, l)] = punkte.length / 3;
        punkte.push(...p);
        normalen.push(...g.map((x) => x / L));
      }
  const vier = (a, b, c, d, um) => ecken.push(...(um ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
  for (let l = 1; l < n[2] - 1; l++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++) {
        const a = w[nr(i, j, l)] < 0;
        if (a !== w[nr(i + 1, j, l)] < 0)
          vier(platz[nr(i, j - 1, l - 1)], platz[nr(i, j, l - 1)], platz[nr(i, j, l)], platz[nr(i, j - 1, l)], a);
        if (a !== w[nr(i, j + 1, l)] < 0)
          vier(platz[nr(i - 1, j, l - 1)], platz[nr(i - 1, j, l)], platz[nr(i, j, l)], platz[nr(i, j, l - 1)], a);
        if (a !== w[nr(i, j, l + 1)] < 0)
          vier(platz[nr(i - 1, j - 1, l)], platz[nr(i, j - 1, l)], platz[nr(i, j, l)], platz[nr(i - 1, j, l)], a);
      }
  return { punkte: new THREE.Float32BufferAttribute(punkte, 3), normalen: new THREE.Float32BufferAttribute(normalen, 3), ecken };
}
/** Haut einfärben: farbe(c, x, y, z, nx, ny, nz) setzt c. Punkte und Normalen werden geteilt */
export function faerbe(h, farbe) {
  const n = h.punkte.count, col = new Float32Array(n * 3), c = new THREE.Color(), p = h.punkte, q = h.normalen;
  for (let i = 0; i < n; i++) {
    farbe(c, p.getX(i), p.getY(i), p.getZ(i), q.getX(i), q.getY(i), q.getZ(i));
    c.toArray(col, i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", p);
  g.setAttribute("normal", q);
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(h.ecken);
  return g;
}
