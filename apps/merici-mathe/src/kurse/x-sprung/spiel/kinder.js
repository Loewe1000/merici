// Gedachte Kinder zum Messen der Level (nur für Tests und Auswahl der Lagen, nicht im Spiel).
import { wuerfel } from "../../spielwerk/zufall.js";
import { alle, beginne, frei, fuelle, luecken, seite, springe, treffer } from "./regeln.js";

const ganz = (x) => x.art === "zahl" && x.n === 1;
/** wohin x führt, null: kein Stein */
function stein(lage, p, x) {
  if (!ganz(x)) return null;
  const s = p.stein + x.z;
  return s === p.stein || s < 0 || s >= lage.steine || (p.drache !== null && s <= p.drache + 1) ? null : s;
}
const zufallsWahl = (z, lage, p) => z.wahl(frei(lage, p));
/** Kind, das eine falsche Lösungsformel im Kopf hat und damit auf Edelsteine zielt */
const falsch = (formel) => (lage, p, z) => {
  const l = z.mische(alle(lage, p)).slice(0, 60),
    gut = l.find(({ plaetze }) => {
      const g = fuelle(lage.form, plaetze.map((i) => p.hand[i])),
        x = formel(...seite(g.l), ...seite(g.r));
      return p.edel.includes(p.stein + x);
    });
  return (gut ?? l[0]).plaetze;
};
/** rechnet richtig, prüft im Kopf aber nur `n` Legungen und denkt nicht an den nächsten Zug */
const rechnet = (n) => (lage, p, z) => {
  const l = z.mische(alle(lage, p)).slice(0, n),
    e = l.find(({ x }) => x.art === "alle" || p.edel.includes(stein(lage, p, x))),
    a = e ?? l.find(({ x }) => stein(lage, p, x) !== null) ?? l.find(({ x }) => x.art === "keine" || x.z === 0) ?? l[0];
  return a.plaetze;
};
/** legt nur links und rechts das Gleiche. Geht das nicht, wartet es mit gleichen Vorfaktoren auf neue Karten */
const paart = (lage, p, z) => {
  const l = z.mische(alle(lage, p));
  return (l.find(({ x }) => x.art === "alle") ?? l.find(({ x }) => x.art === "keine") ?? l[0]).plaetze;
};
/** teilt nie: legt nur Vorfaktoren mit Abstand 1, sieht dort aber jeden Sprung */
const eins = (lage, p, z) => {
  const l = z.mische(alle(lage, p)).filter(({ plaetze }) => {
      const g = fuelle(lage.form, plaetze.map((i) => p.hand[i]));
      return Math.abs(seite(g.l)[0] - seite(g.r)[0]) === 1;
    }),
    gut = l.filter(({ x }) => stein(lage, p, x) !== null),
    holt = gut.filter(({ x }) => p.edel.includes(p.stein + x.z)).sort((a, b) => a.x.z - b.x.z);
  return (holt[0] ?? gut[0] ?? l[0] ?? z.wahl(alle(lage, p))).plaetze;
};
function plant(lage, p, z) {
  // Edelsteine nah am Drachen zuerst, selbst nicht zu nah an ihm stehen bleiben, freie Zahl lieber als Lava
  const wert = (q, e) => {
    if (q.ende) return q.ende.sieg ? 1e6 : -1e6;
    let w = q.gesammelt * 100 + (e.wo === "stein" ? 20 : 0);
    for (const i of q.edel) w += 60 - Math.abs(i - q.stein) - (q.drache === null ? 0 : 90 / (i - q.drache));
    return w - (q.drache === null ? 0 : 60 / (q.stein - q.drache));
  };
  let best = null;
  const da = new Set();
  for (const { plaetze, x } of z.mische(alle(lage, p))) {
    const s = x.art + x.z + "/" + x.n;
    if (da.has(s)) continue;
    da.add(s);
    for (const w of x.art === "alle" ? frei(lage, p) : [null]) {
      const { p: q, e } = springe(lage, p, plaetze, w),
        v = wert(q, e);
      if (!best || v > best.v) best = { v, plaetze, w };
    }
  }
  return [best.plaetze, best.w];
}
export const KINDER = {
  /** legt irgendwas */
  raet: (lage, p, z) => z.wahl(alle(lage, p)).plaetze,
  /** große Karten zuerst: „viel hilft viel“ */
  gross: (lage, p) => {
    const l = p.hand.map((k, i) => [k, i]).sort((a, b) => b[0] - a[0]);
    return luecken(lage.form).map((_, i) => l[i][1]);
  },
  /** achtet nur auf die festen Zahlen */
  zahlen: falsch((a, b, c, d) => d - b),
  /** rechnet a + c statt a − c */
  summe: falsch((a, b, c, d) => (d - b) / (a + c)),
  /** vergisst den Vorzeichenwechsel bei der festen Zahl */
  zeichen: falsch((a, b, c, d) => (d + b) / (a - c)),
  paart,
  eins,
  /** rechnet, sieht aber oft den passenden Sprung nicht */
  rechnet10: rechnet(10),
  rechnet: rechnet(30),
  plant,
};
export function partie(lage, kind, z) {
  let p = beginne(lage);
  while (!p.ende) {
    const l = kind(lage, p, z),
      [plaetze, w] = Array.isArray(l[0]) ? l : [l, null];
    let a = springe(lage, p, plaetze, w);
    if (a.e.wo === "frei") {
      const guter = p.edel.length ? z.wahl(p.edel) : zufallsWahl(z, lage, p); // den Freisprung nutzt jedes Kind
      a = springe(lage, p, plaetze, guter);
    }
    p = a.p;
  }
  return p;
}
/** Anteil gewonnener Partien in Prozent */
export function misst(lage, kind, n = 300, saat = 5) {
  let s = 0;
  for (let i = 0; i < n; i++) s += partie(lage, KINDER[kind], wuerfel(saat + i * 77)).ende.sieg ? 1 : 0;
  return Math.round((s / n) * 100);
}
/** Was die Lagen taugen, die nur durch Edelsteinzüge entstehen: { n: Lagen, leer: ohne Treffer } */
export function wege(lage, tiefe = lage.ziel) {
  const gesehen = new Set(), aus = { n: 0, leer: 0 };
  let reihe = [beginne(lage)];
  for (let t = 0; t < tiefe; t++) {
    const neu = [];
    for (const p of reihe) {
      const l = treffer(lage, p);
      aus.n++;
      if (!l.length) aus.leer++;
      for (const { plaetze, x } of l) {
        const { p: q } = springe(lage, p, plaetze, x.art === "alle" ? p.edel[0] : null),
          s = [q.stein, q.edel, [...q.hand].sort()].join("|");
        if (!q.ende && !gesehen.has(s)) (gesehen.add(s), neu.push(q));
      }
    }
    reihe = neu;
  }
  return aus;
}
/** Anteil der ersten Legungen, die beim Drachen enden, in Prozent */
export const fallen = (lage) => {
  const p = beginne(lage), l = alle(lage, p);
  return Math.round((l.filter(({ plaetze }) => springe(lage, p, plaetze, 0).e.wo === "drache").length / l.length) * 100);
};
/** so viele verschiedene Edelsteine sind mit der ersten Hand zu erreichen */
export const amAnfang = (lage) => new Set(treffer(lage, beginne(lage)).map(({ x }) => x.z)).size;
