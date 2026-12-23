// Gemeinsame Werte für alle Weltdateien
export const PI = Math.PI, N = PI, S = 0, EAST = PI / 2, W = -PI / 2; // Blickrichtung einer Fläche (Normale): S = zeigt nach +z
export const FLATX = -PI / 2; // flach auf einer Oberfläche liegend
export const TOWER = { x: 0, z: -42.5, ro: 10.5, ri: 9.3, y: 9 };
// fester Zufall: die Burg sieht bei jedem Laden gleich aus
let sd = 20261; export const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
// Spielgrenze am Meer: eine Kette runder Sperren dort, wo der Boden unter `tief` fällt. Man bleibt am Wassersaum stehen und watet nicht ins Meer
export function wassersaum(E, x0, x1, z0, hoehe, tief = -1.25) {
  const r = 1.6; for (let x = x0; x <= x1; x += 0.8) { let z = z0; while (z < z0 + 40 && hoehe(x, z) > tief) z += 0.1; E.colliderC(x, z + r, r); }
}
