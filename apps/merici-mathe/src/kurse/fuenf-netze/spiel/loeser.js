// Zählt alle Figuren eines Felds auf: für die Prüfungen und für die Frage, ob das Ziel mit den letzten Netzen noch zu schaffen ist.
import { alleIgel, drin, gitter, keinViereck, ordne, pruefe } from "./regeln.js";

const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
/** Alle Figuren je Netz, die ganz im Feld liegen: { art: [Ecken, …] } */
export function alleFiguren(feld, arten) {
  const g = gitter(feld),
    im = (p) => p[0] >= 0 && p[1] >= 0 && p[0] <= feld[0] && p[1] <= feld[1],
    aus = Object.fromEntries(arten.map((a) => [a, new Map()]));
  const nimm = (e) => {
    if (!e.every((p) => Number.isInteger(p[0]) && Number.isInteger(p[1]) && im(p)) || keinViereck(e)) return;
    const o = ordne(e), name = [...o].map(String).sort().join(" ");
    for (const a of arten) if (!aus[a].has(name) && !pruefe(a, o)) aus[a].set(name, o);
  };
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
  for (const a of g)
    for (const b of g) {
      if (a === b) continue;
      const u = minus(b, a);
      for (const d of g) {
        const v = minus(d, a);
        if (u[0] * v[1] - u[1] * v[0] <= 0) continue;
        if (b[0] > a[0] || (b[0] === a[0] && b[1] > a[1])) nimm([a, b, plus(b, v), d]);
        if (arten.includes("trapez")) for (const k of [2, 3, 0.5, 1.5]) nimm([a, b, plus(d, [u[0] * k, u[1] * k]), d]);
        if (arten.includes("drachen") && (b[0] > a[0] || (b[0] === a[0] && b[1] > a[1]))) {
          // d an der Achse a b spiegeln
          const t = (u[0] * v[0] + u[1] * v[1]) / (u[0] ** 2 + u[1] ** 2);
          nimm([a, d, b, plus(a, [2 * t * u[0] - v[0], 2 * t * u[1] - v[1]]).map((z) => Math.round(z * 1e6) / 1e6)]);
        }
      }
    }
  return Object.fromEntries(arten.map((a) => [a, [...aus[a].values()]]));
}
const bits = (n) => { let z = 0; for (; n; n &= n - 1) z++; return z; };
/** Brauchbare Würfe je Netz: { m: [Maske vor Fang 1, 3, 5, Maske vor Fang 2, 4], ecken } ohne Igel, gleiche nur einmal */
export function wuerfe(lage, figuren = alleFiguren(lage.feld, lage.netze)) {
  const igel = alleIgel(lage),
    ort = (zug) => lage.wuermer.map(([x, y, s = 0]) => (lage.pfeile && !(zug % 2) ? plus([x, y], lage.pfeile[s][0]) : [x, y])),
    orte = [ort(0), ort(1)];
  return lage.netze.map((art) => {
    const m = new Map();
    for (const e of figuren[art]) {
      if (igel.some((g) => drin(e, g))) continue;
      const k = orte.map((o) => o.reduce((b, p, i) => b | (drin(e, p) ? 1 << i : 0), 0));
      if (k[0] | k[1]) m.set(k.join(), { m: k, ecken: e });
    }
    return [...m.values()];
  });
}
const vorrat = new Map(); // je Feld und Netz einmal aufgezählt
/** Ist das Ziel mit den letzten (höchstens zwei) Netzen dieser Partie noch zu schaffen? */
export function gehtNoch(pa) {
  const { lage } = pa,
    weg = pa.wuermer.reduce((b, w) => b | (w.weg ? 1 << w.nr : 0), 0),
    listen = pa.netze.filter((n) => n.fang === null).map(({ art }) => {
      const name = lage.feld + art;
      if (!vorrat.has(name)) vorrat.set(name, alleFiguren(lage.feld, [art]));
      const l = wuerfe({ ...lage, netze: [art] }, vorrat.get(name))[0];
      return [0, 1].map((z) => [...new Set(l.map((k) => k.m[z] & ~weg))]);
    }),
    geh = (zug, da, offen) => pa.gefangen + bits(da) >= lage.ziel
      || offen.some((l, i) => l[zug % 2].some((m) => geh(zug + 1, da | m, offen.filter((_, j) => j !== i))));
  return geh(pa.zug, 0, listen);
}
/** Nimmt jedes Mal den ergiebigsten Wurf. anteil < 1: sieht davon nur einen Teil (zufall liefert 0 bis 1) */
export function spiele(liste, { anteil = 1, zufall = Math.random, daneben = false } = {}) {
  const offen = new Set(liste.keys());
  let da = 0;
  for (let zug = 0; offen.size; zug++) {
    let best = { z: 0, maske: 0, nr: [...offen][0] };
    for (const nr of offen)
      for (const k of liste[nr]) {
        if (anteil < 1 && zufall() > anteil) continue;
        // daneben: zielt auf die Würmchen, wo sie jetzt sitzen, und vergisst den Pfeil
        const neu = k.m[(zug + (daneben ? 1 : 0)) % 2] & ~da, z = bits(neu);
        if (z > best.z) best = { z, maske: k.m[zug % 2] & ~da, nr };
      }
    offen.delete(best.nr);
    da |= best.maske;
  }
  return bits(da);
}
