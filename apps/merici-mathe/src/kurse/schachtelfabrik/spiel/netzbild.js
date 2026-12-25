// Kleine Zeichnung eines Netzes: gegenüberliegende Flächen in derselben Farbe, Fehler rot (zweites Paar violett), Griffe als Schlitz.
import { PAAR } from "./stoffe.js";

/** form: Punkte [x, y]. o: { paare, doppelt, block, griffe, buchstaben } */
export function netzbild(form, { paare = [], doppelt = [], block = [], griffe = [], buchstaben = true, name = "" } = {}) {
  const x0 = Math.min(...form.map((p) => p[0])),
    y0 = Math.min(...form.map((p) => p[1])),
    b = Math.max(...form.map((p) => p[0])) - x0 + 1,
    h = Math.max(...form.map((p) => p[1])) - y0 + 1;
  const felder = form.map(([x, y], i) => {
    const k = paare.findIndex((p) => p.includes(i)),
      u = (x - x0) * 20,
      o = (y - y0) * 20,
      falsch = doppelt.findIndex((g) => g.includes(i)),
      art = falsch >= 0 || block.includes(i) ? (falsch > 0 ? "rot zwei" : "rot") : k >= 0 ? "p" + k : "leer";
    const schrift = buchstaben && k >= 0,
      mitGriff = griffe.includes(i),
      schlitz = mitGriff ? `<path class="griff" d="M${u + 6} ${o + (schrift ? 16 : 10)}h8"/>` : "",
      wort = schrift ? `<text x="${u + 10}" y="${o + (mitGriff ? 11.5 : 14.4)}"${mitGriff ? ' class="klein"' : ""}>${PAAR[k].name}</text>` : "";
    return `<g class="${art}"><rect x="${u}" y="${o}" width="20" height="20"/>${schlitz}${wort}</g>`;
  });
  const rolle = name ? `role="img" aria-label="${name}"` : 'aria-hidden="true"';
  return `<svg class="netz" viewBox="-1 -1 ${b * 20 + 2} ${h * 20 + 2}" style="--nb:${b};--nh:${h}" ${rolle}>${felder.join("")}</svg>`;
}
