// Regeln von „Riese, Zwerg, Riese“ ohne DOM und Szene: Bögen, Garten, Lauf, Löser, Erzeuger, gedachte Kinder.
// Alle Größen sind genaue Brüche [Zähler, Nenner], damit „bis 0,2 m“ auch bei 0,2 noch gilt.
import { wuerfel } from "../../spielwerk/zufall.js";

export const LAEUFE = 3;

// ---- Brüche
const ggt = (a, b) => (b ? ggt(b, a % b) : a);
export const bruch = (z, n = 1) => ((t) => [z / t, n / t])(ggt(z, n));
/** "0.25", "3/4", "1 1/2" oder "12" */
export function lies(text) {
  const g = /^(\d+) (\d+)\/(\d+)$/.exec(text);
  if (g) return bruch(+g[1] * +g[3] + +g[2], +g[3]);
  if (text.includes("/")) return bruch(...text.split("/").map(Number));
  const nach = (text.split(".")[1] ?? "").length;
  return bruch(Math.round(Number(text) * 10 ** nach), 10 ** nach);
}
export const wert = ([z, n]) => z / n;
export const vergleiche = (a, b) => Math.sign(a[0] * b[1] - b[0] * a[1]);
const gleich = (a, b) => vergleiche(a, b) === 0;
/** Nachkommastellen, null wenn die Dezimalzahl nicht abbricht */
export function stellen([, n]) {
  let zwei = 0,
    fuenf = 0;
  while (n % 2 === 0) ((n /= 2), zwei++);
  while (n % 5 === 0) ((n /= 5), fuenf++);
  return n === 1 ? Math.max(zwei, fuenf) : null;
}

// ---- Bögen: "*3/4" oder ":0.1"
const bogenSpeicher = new Map();
export function bogen(text) {
  if (!bogenSpeicher.has(text)) {
    const durch = text[0] === ":",
      zahl = lies(text.slice(1)),
      mal = durch ? [zahl[1], zahl[0]] : zahl; // geteilt durch einen Bruch heißt mal Kehrwert
    bogenSpeicher.set(text, { text, durch, zahl, mal, schreib: text.slice(1), waechst: mal[0] > mal[1] });
  }
  return bogenSpeicher.get(text);
}
/** „Geteilt macht größer, mal macht kleiner“ stimmt nur bei Zahlen unter 1. Bögen mit größeren Zahlen widerlegen das */
export const ueberEins = (text) => bogen(text).durch !== bogen(text).waechst;
export const wirke = (h, text) => ((m) => bruch(h[0] * m[0], h[1] * m[1]))(bogen(text).mal);

// ---- Garten: { start: ["1.5"], stationen: [["mauer", "10"], ["loch", "0.2"], ["teich", "0.25", "0.4"], ["kirsche", "3"]], boegen: [":0.1", …] }
/** Was ist mit einem Wichtel der Größe h an dieser Station? null = kommt durch, sonst "klein" oder "gross" */
export function hindert([art, a, b], h) {
  const unten = art === "loch" ? null : lies(a),
    oben = art === "mauer" ? null : lies(art === "teich" ? b : a);
  if (unten && vergleiche(h, unten) < 0) return "klein";
  if (oben && vergleiche(h, oben) > 0) return "gross";
  return null;
}
/**
 * Läuft mit der Folge von Bögen (Text oder null) durch den Garten.
 * schritte: [{ bogen, vorher: [h…], groessen: [h…], grund: null | "klein" | "gross", wer: Nummer des Wichtels, kirsche: Boolean }]
 * Hindernisse halten an, eine verpasste Kirsche nicht.
 */
export function laufe(garten, folge) {
  let hs = garten.start.map(lies);
  const schritte = [];
  let offen = null;
  for (let i = 0; i < garten.stationen.length; i++) {
    const st = garten.stationen[i];
    if (!folge[i]) return { schritte, ziel: false, halt: i, verpasst: offen };
    const vorher = hs;
    hs = hs.map((h) => wirke(h, folge[i]));
    let grund = null,
      wer = 0;
    hs.forEach((h, k) => {
      const g = hindert(st, h);
      if (g && !grund) ((grund = g), (wer = k));
    });
    schritte.push({ bogen: folge[i], vorher, groessen: hs, grund, wer });
    if (grund && st[0] !== "kirsche") return { schritte, ziel: false, halt: i, verpasst: offen };
    if (grund) offen ??= i;
  }
  return { schritte, ziel: offen === null, halt: null, verpasst: offen };
}

/** alle Folgen, die ans Ziel führen */
export function loesungen(garten) {
  const aus = [],
    n = garten.stationen.length;
  const suche = (hs, rest, folge) => {
    if (folge.length === n) return void aus.push(folge);
    rest.forEach((b, i) => {
      if (rest.indexOf(b) !== i) return; // zwei gleiche Bögen nur einmal
      const neu = hs.map((h) => wirke(h, b));
      if (neu.every((h) => !hindert(garten.stationen[folge.length], h))) suche(neu, rest.toSpliced(i, 1), [...folge, b]);
    });
  };
  suche(garten.start.map(lies), garten.boegen, []);
  return aus;
}
/** Bögen, mit denen es nach dem richtigen Anfang noch passt, aber nicht mehr weitergeht */
export function sackgassen(garten) {
  const gut = new Set(loesungen(garten).map((f) => f[0]));
  return [...new Set(garten.boegen)].filter((b) => !gut.has(b) && garten.start.every((s) => !hindert(garten.stationen[0], wirke(lies(s), b))));
}
/** alle Größen, die in irgendeinem Lauf vorkommen können */
export function alleGroessen(garten) {
  const aus = new Map(),
    n = garten.stationen.length;
  const suche = (h, rest, t) => {
    if (t === n) return;
    rest.forEach((b, i) => {
      const neu = wirke(h, b);
      aus.set(neu.join("/"), neu);
      suche(neu, rest.toSpliced(i, 1), t + 1);
    });
  };
  garten.start.forEach((s) => suche(lies(s), garten.boegen, 0));
  return [...aus.values()];
}

// ---- Erzeuger
const VORRAT = {
  dezimal: [
    "*0.1",
    "*0.01",
    ":0.1",
    ":0.01",
    ":10",
    "*10",
    "*2.5",
    ":2.5",
    "*0.4",
    ":0.4",
    "*0.5",
    ":0.5",
    "*0.2",
    ":0.2",
    ":4",
    "*5",
    ":0.25",
    "*1.5",
  ],
  gemischt: [
    "*0.1",
    ":0.1",
    "*0.01",
    ":0.01",
    ":1/2",
    ":1/4",
    "*3/4",
    ":2/5",
    "*2/5",
    "*5/2",
    "*1/5",
    ":1/5",
    "*0.3",
    "*2.5",
    ":0.5",
    "*0.2",
    ":0.4",
    ":5",
    "*3/2",
    ":4",
    "*4",
    ":2.5",
    ":10",
    "*3",
  ],
};
const START = { dezimal: ["1.5", "0.6", "1.2", "2", "0.8", "3"], gemischt: ["1.2", "0.6", "2", "0.8", "3", "2.4"] };
/** glatte Zahlen für die Schilder */
const GLATT = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8]
  .flatMap((x) => [-3, -2, -1, 0, 1, 2, 3].map((e) => +(x * 10 ** e).toPrecision(3)))
  .filter((x) => x >= 0.005 && x <= 2000)
  .sort((a, b) => a - b);
const glatt = (h, richtung, w) => {
  const passend = richtung > 0 ? GLATT.filter((x) => x >= h * 1.0001 && x <= h * 1.9) : GLATT.filter((x) => x <= h * 0.9999 && x >= h / 1.9);
  return passend.length ? String(w.wahl(passend)) : null;
};
const alsText = (h) => String(+wert(h).toPrecision(8));
/**
 * Würfelt einen Garten: n Stationen aus m Bögen. kirsche: Anteil der Gärten mit Kirsche. zwei: Anteil mit zwei Wichteln.
 * Bedingungen: mindestens zwei Bögen mit Zahlen über 1, höchstens `loesungenBis` Lösungen,
 * mindestens ein passender erster Bogen führt in die Sackgasse, alle Größen lesbar.
 */
export function wuerfleGarten(saat, { n = 4, m = 6, art = "gemischt", kirsche = 0.5, zwei = 0.3, loesungenBis = 3 } = {}) {
  const w = wuerfel(saat),
    mitZwei = w.zahl() < zwei,
    mitKirsche = !mitZwei && w.zahl() < kirsche,
    ueberImWeg = w.zahl() < 0.6; // dann braucht jede Lösung einen Bogen mit einer Zahl über 1
  for (let versuch = 0; versuch < 4000; versuch++) {
    const boegen = w.mische(VORRAT[art]).slice(0, m),
      wirkung = new Set(boegen.map((b) => bogen(b).mal.join()));
    if (wirkung.size < m || boegen.filter(ueberEins).length < 2) continue;
    const klein = w.wahl(START[art]),
      start = mitZwei ? [String(+(+klein * 2).toPrecision(4)), klein] : [klein],
      loesung = boegen.slice(0, n),
      auf = loesung.filter((b) => bogen(b).waechst).length;
    if (auf < 1 || auf === n) continue;
    // Stationen um die geplanten Größen herum
    let hs = start.map(lies);
    const kirscheAn = mitKirsche ? w.ganz(1, n - 1) : -1,
      stationen = [];
    for (let i = 0; i < n; i++) {
      hs = hs.map((h) => wirke(h, loesung[i]));
      const gr = wert(hs[0]),
        kl = wert(hs.at(-1));
      if (i === kirscheAn) stationen.push(["kirsche", alsText(hs[0])]);
      else if (!mitZwei && w.zahl() < 0.25) stationen.push(["teich", glatt(kl, -1, w), glatt(gr, 1, w)]);
      else if (bogen(loesung[i]).waechst !== w.zahl() < 0.12) stationen.push(["mauer", glatt(kl, -1, w)]);
      else stationen.push(["loch", glatt(gr, 1, w)]);
    }
    const garten = { start, stationen, boegen: w.mische(boegen) };
    if (brauchbar(garten, loesungenBis) && (!ueberImWeg || loesungen(garten).every((f) => f.some(ueberEins)))) return { ...garten, saat };
  }
  throw new Error("kein Garten zur Saat " + saat);
}
const ziffern = (text) => text.replace(".", "").replace(/^0+|0+$/g, "").length;
export function brauchbar(garten, loesungenBis = 3) {
  const s = garten.stationen;
  if (s.some((x) => x.slice(1).some((t) => t === null))) return false;
  if (new Set(s.map((x) => x[0])).size < 2 || s.some((x, i) => i > 1 && x[0] === s[i - 1][0] && x[0] === s[i - 2][0])) return false;
  if (s.some((x) => x[0] === "kirsche" && ziffern(x[1]) > 2)) return false; // 0,144 m ist keine Höhe zum Planen
  const l = loesungen(garten);
  if (!l.length || l.length > loesungenBis || !sackgassen(garten).length) return false;
  if (alleGroessen(garten).some((h) => stellen(h) === null || stellen(h) > 4 || wert(h) < 0.002 || wert(h) > 3000)) return false;
  return l.every((f) => laufe(garten, f).schritte.every((x) => x.groessen.every((h) => stellen(h) <= 3 && wert(h) >= 0.02)));
}

// ---- Gedachte Kinder für die Messung: spielen eine Runde (bis zu drei Läufe), geben zurück, im wievielten Lauf es klappt (0 = nie)
export const KINDER = {
  /** ohne Mathematik, aber klug: behält, was geklappt hat, und tauscht den Bogen, an dem es hakte */
  probiert: (garten, w) => probiere(garten, w, (frei) => w.wahl(frei)),
  /** „Mal macht größer, geteilt macht kleiner“ */
  irrt: (garten, w) => nachRegel(garten, w, (b) => !b.durch),
  /** die umgekehrte falsche Regel: „Geteilt macht größer, mal macht kleiner“ */
  umgekehrt: (garten, w) => nachRegel(garten, w, (b) => b.durch),
  /** weiß bei jedem Bogen, ob er größer oder kleiner macht, rechnet aber nicht aus, wie viel */
  schaetzt: (garten, w) => nachRegel(garten, w, (b) => b.waechst),
  /** rechnet jeden Schritt richtig, plant nicht voraus */
  rechnet(garten, w) {
    const tot = new Set();
    for (let l = 1; l <= LAEUFE; l++) {
      let hs = garten.start.map(lies);
      const rest = [...garten.boegen],
        folge = [];
      for (const st of garten.stationen) {
        const passt = rest.filter((b) => hs.every((h) => !hindert(st, wirke(h, b))) && !tot.has([...folge, b].join(" "))),
          b = passt.length ? w.wahl(passt) : rest[0];
        rest.splice(rest.indexOf(b), 1);
        folge.push(b);
        hs = hs.map((h) => wirke(h, b));
      }
      const e = laufe(garten, folge);
      if (e.ziel) return l;
      // merkt sich: dieser Anfang führte in die Sackgasse
      const bis = e.halt ?? e.verpasst;
      if (bis > 0) tot.add(folge.slice(0, bis).join(" "));
    }
    return 0;
  },
};
const ziel = ([art, a, b], h) => (art === "teich" ? (h < wert(lies(a)) ? wert(lies(a)) : wert(lies(b))) : wert(lies(a)));
/** wählt Bögen in der vermuteten Richtung. waechst(bogen) ist die Vermutung */
const nachRegel = (garten, w, waechst) =>
  probiere(garten, w, (frei, h, st) => {
    const auf = ziel(st, h) >= h,
      passt = frei.filter((b) => waechst(bogen(b)) === auf);
    return w.wahl(passt.length ? passt : frei);
  });
function probiere(garten, w, waehle) {
  const gesehen = new Set(); // Anfänge, die schon gescheitert sind
  let fest = []; // Anfang, der im letzten Lauf klappte
  for (let l = 1; l <= LAEUFE; l++) {
    const folge = [...fest],
      rest = [...garten.boegen];
    for (const b of folge) rest.splice(rest.indexOf(b), 1);
    let h = folge.reduce((x, b) => wirke(x, b), lies(garten.start[0]));
    while (folge.length < garten.stationen.length) {
      const frei = rest.filter((b) => !gesehen.has([...folge, b].join(" ")));
      if (!frei.length) {
        // alles probiert: einen Schritt zurück
        if (!folge.length) return 0;
        gesehen.add(folge.join(" "));
        rest.push(folge.pop());
        h = folge.reduce((x, b) => wirke(x, b), lies(garten.start[0]));
        continue;
      }
      const b = waehle(frei, wert(h), garten.stationen[folge.length]);
      rest.splice(rest.indexOf(b), 1);
      folge.push(b);
      h = wirke(h, b);
    }
    const e = laufe(garten, folge);
    if (e.ziel) return l;
    const bis = e.verpasst !== null && (e.halt === null || e.verpasst < e.halt) ? e.verpasst : e.halt;
    gesehen.add(folge.slice(0, bis + 1).join(" "));
    fest = folge.slice(0, bis);
  }
  return 0;
}
/** Anteil der Runden, die das Kind mit höchstens drei Läufen schafft, und im ersten Lauf */
export function messe(garten, kind, runden = 2000, saat = 7) {
  const w = wuerfel(saat);
  let in3 = 0,
    in1 = 0;
  for (let i = 0; i < runden; i++) {
    const l = KINDER[kind](garten, w);
    if (l) in3++;
    if (l === 1) in1++;
  }
  return { in3: in3 / runden, in1: in1 / runden };
}
