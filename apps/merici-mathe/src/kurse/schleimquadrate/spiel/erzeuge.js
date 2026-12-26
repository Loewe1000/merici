// Erzeuger: baut aus einer Saat ein Labor und wirft alles weg, was langweilig, unlösbar oder ohne Rechnen zu schaffen ist.
import { anfang, hinUndHer, laenge, loese, PLOPPS, quadrat, schluessel, spiele, zuege, zug } from "./regeln.js";
import { KINDER, plane } from "./kinder.js";
import { wuerfel } from "../../spielwerk/zufall.js";

// # Kammer, X draußen, R Wachroboter, . Technik
const PLAENE = {
  4: ["##X/##R", "X##/R##", "##R/##X"],
  5: ["###X/##.R", "###R/.##X", "##.R/###X", "X###/R.##"],
  6: ["###X/###R", "###R/###X", "X###/R###", "R###/X###"],
  7: ["###X/###R/.#..", ".##X/###R/##..", "###./###X/R#..", "X###/.###/R#.."],
  8: ["###X/###R/##..", ".##X/####/##.R", "R###/###./X##.", "X###/.###/R##."],
};
/** Größte Seite, die eine Kammer fasst */
export const GROESSTE = 8;

function grundriss(w, n, dichte) {
  const zeilen = w.wahl(PLAENE[n]).split("/"),
    ort = [],
    lab = { gitter: [zeilen[0].length, zeilen.length], ort, spalten: [], aus: null, platten: [], geraete: [], schleime: [], robo: null };
  let x = null;
  zeilen.forEach((z, r) =>
    [...z].forEach((c, s) => {
      if (c === "#") ort.push([s, r]);
      if (c === "R") lab.robo = [s, r];
      if (c === "X") x = [s, r];
    }),
  );
  const neben = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1,
    kanten = [];
  ort.forEach((p, a) => ort.forEach((q, b) => a < b && neben(p, q) && kanten.push({ a, b })));
  // Gerüst, das alle Kammern verbindet, dazu einige Kanten für Umwege
  const teil = ort.map((_, i) => i),
    uebrig = [];
  for (const k of w.mische(kanten)) {
    if (teil[k.a] === teil[k.b]) {
      uebrig.push(k);
      continue;
    }
    const alt = teil[k.b];
    teil.forEach((t, i) => t === alt && (teil[i] = teil[k.a]));
    lab.spalten.push(k);
  }
  if (new Set(teil).size > 1) return null;
  for (const k of uebrig) if (w.zahl() < dichte) lab.spalten.push(k);
  const tueren = ort.map((_, i) => i).filter((i) => neben(ort[i], x));
  lab.aus = { k: w.wahl(tueren), ort: x };
  return lab;
}
/** Neben Platte oder Gerät muss in beiden Lagen des iPads eine Wand für das Schild frei sein */
export function wandFrei(lab, k) {
  const [s, r] = lab.ort[k],
    da = new Set();
  for (const x of zuegeOrte(lab, k)) da.add(x[0] - s + "," + (x[1] - r));
  return !(da.has("0,-1") && da.has("0,1")) && !(da.has("-1,0") && da.has("1,0"));
}
const zuegeOrte = (lab, k) => [
  ...lab.spalten.filter((x) => x.a === k || x.b === k).map((x) => lab.ort[x.a === k ? x.b : x.a]),
  ...(lab.aus.k === k ? [lab.aus.ort] : []),
];

const TERME = [];
for (const b of [2, 3, 5, 6, 7]) for (let a = 2; a <= 5; a++) if (a * a * b >= 9 && a * a * b <= 58) TERME.push([a, b]);

/** Breite knapp neben der Seite eines Schleims mit Fläche q. drueber: er passt gerade noch */
function breiteBei(w, q, art, drueber) {
  const s = Math.sqrt(q);
  if (art === "ganz") return drueber ? Math.floor(s) + 1 : Math.ceil(s) - 1;
  if (art === "term") {
    const l = TERME.filter((t) => (drueber ? quadrat(t) > q : quadrat(t) < q)).sort((x, y) => Math.abs(quadrat(x) - q) - Math.abs(quadrat(y) - q));
    return w.wahl(l.slice(0, 2)) ?? 6;
  }
  const z = drueber ? Math.floor(s * 10 + 1e-9) + 1 : Math.ceil(s * 10 - 1e-9) - 1;
  return (z + (w.zahl() < 0.35 ? (drueber ? 1 : -1) : 0)) / 10;
}
/** Flächen, an denen sich die Breiten ausrichten */
function flaechen(lab) {
  let l = new Set([0]);
  for (const s of lab.schleime) l = new Set([...l].flatMap((x) => [x, x + s.a]));
  l.delete(0);
  const p = lab.geraete.some((g) => g.art === "pumpe"),
    m = lab.geraete.some((g) => g.art === "messer");
  const alle = new Set(l);
  if (m) for (const x of l) alle.add(x / 2);
  if (p) for (const x of [...alle]) alle.add(x * 4);
  if (m) for (const x of [...alle]) alle.add(x / 2);
  return [...alle];
}

/**
 * o: { kammern, schleime: [von, bis], platten, geraete: ["pumpe", …],
 *   art: "ganz" | "zehntel" | "term" | "gemischt", flaechen: [von, bis], zuege: [von, bis], dichte }
 */
export function wuerfle(w, o) {
  const lab = grundriss(w, typeof o.kammern === "number" ? o.kammern : w.ganz(...o.kammern), o.dichte ?? 0.45);
  if (!lab) return null;
  const n = lab.ort.length,
    plaetze = w.mische(lab.ort.map((_, i) => i)),
    fest = [];
  for (let i = 0; i < o.platten + (o.geraete?.length ?? 0); i++) {
    const j = plaetze.findIndex((k) => wandFrei(lab, k));
    if (j < 0) return null;
    fest.push(plaetze.splice(j, 1)[0]);
  }
  const zahl = w.ganz(...o.schleime);
  if (zahl > plaetze.length || zahl + fest.length > n) return null;
  lab.schleime = plaetze.slice(0, zahl).map((k) => ({ k, a: 0 }));
  lab.platten = fest.slice(0, o.platten).map((k) => ({ k, seite: 0 }));
  lab.geraete = (o.geraete ?? []).map((art, i) => ({ k: fest[o.platten + i], art }));
  return zahlen(w, lab, o);
}
/** Dieselben Räume mit neuen Flächen und Breiten (oder null, wenn es nicht aufgeht) */
export function zahlen(w, vorlage, o) {
  const lab = { ...vorlage, schleime: [], spalten: vorlage.spalten.map((s) => ({ ...s })), aus: { ...vorlage.aus } };
  let rest = o.summe ?? 60;
  for (const { k } of vorlage.schleime) {
    const a = w.ganz(o.flaechen[0], Math.min(o.flaechen[1], rest));
    rest -= a;
    if (rest < 0) return null;
    lab.schleime.push({ k, a });
  }
  if (new Set(lab.schleime.map((s) => s.a)).size < lab.schleime.length) return null;
  const q = flaechen(lab).filter((x) => x <= GROESSTE ** 2),
    art = () => (o.art === "gemischt" ? w.wahl(["zehntel", "zehntel", "term"]) : o.art),
    max = GROESSTE - 0.4;
  const nimm = (drueber) => {
    const b = breiteBei(w, w.wahl(q), art(), drueber);
    return laenge(b) < 2.9 || laenge(b) > max ? null : b;
  };
  lab.platten = vorlage.platten.map(({ k }) => ({ k, seite: nimm(false) }));
  if (lab.platten.some((p) => p.seite === null)) return null;
  for (const s of [...lab.spalten, lab.aus]) if ((s.breite = nimm(w.zahl() < 0.6)) === null) return null;
  return lab;
}
/** Gründe, ein Labor zu verwerfen, oder { weg } */
export function pruefe(lab, o) {
  const st = anfang(lab);
  // Das Kind soll nicht sofort steckenbleiben müssen
  if (zuege(lab, st).filter(([v, n]) => zug(lab, st, v, n).art === "zug").length < 2) return null;
  const weg = loese(lab, st, { grenze: o.zuege[1] });
  if (!weg || weg.length < o.zuege[0] || hinUndHer(lab, weg)) return null;
  const l = spiele(lab, weg);
  if (!l.some((e) => e.dazu) && lab.schleime.length > 1) return null;
  if (l.some((e) => e.danach > GROESSTE ** 2)) return null;
  if ((o.geraete?.length ?? 0) && l.filter((e) => e.geraet !== null && e.geraet !== undefined).length < o.geraete.length) return null;
  // Kein Schleim ist genau so breit wie ein Spalt (Platten dürfen genau bedeckt sein), keiner sprengt eine Kammer
  const q = erreichbar(lab);
  if (q.some((a) => a > GROESSTE ** 2 || [...lab.spalten, lab.aus].some((s) => Math.abs(a - quadrat(s.breite)) < 1e-6))) return null;
  const grenze = weg.length + (o.puffer ?? 2);
  if (plane(lab, KINDER.drauflos(), grenze) < PLOPPS) return null;
  // Wer nach Augenmaß spielt, soll oft genug auffliegen
  if (o.auge) {
    const w = wuerfel(9);
    let g = 0;
    for (let i = 0; i < 20; i++) if ((g += plane(lab, KINDER.augenmass(w), grenze) < PLOPPS) > o.auge / 5) return null;
  }
  return { weg, grenze };
}
/** Alle Flächen, die in diesem Labor wirklich entstehen können */
export function erreichbar(lab) {
  const da = new Set(),
    q = new Set(lab.schleime.map((s) => s.a)),
    l = [anfang(lab)];
  while (l.length) {
    const st = l.pop();
    for (const [v, n] of zuege(lab, st)) {
      const e = zug(lab, st, v, n);
      if (e.art !== "zug" || e.st.raus || da.has(schluessel(e.st))) continue;
      da.add(schluessel(e.st));
      q.add(e.danach);
      if (e.danach > GROESSTE ** 2) return [...q];
      l.push(e.st);
    }
  }
  return [...q];
}
/** Erstes brauchbares Labor ab dieser Saat: { lab, weg, grenze, saat } */
export function erzeuge(saat, o, versuche = 20000) {
  for (let i = 0; i < versuche; i++) {
    const s = (saat + i * 7919) | 0,
      lab = wuerfle(wuerfel(s), o),
      p = lab && pruefe(lab, o);
    if (p) return { lab, saat: s, ...p };
  }
  return null;
}
