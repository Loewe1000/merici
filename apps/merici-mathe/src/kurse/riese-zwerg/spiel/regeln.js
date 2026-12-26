// Regeln von „Riese, Zwerg, Riese“ ohne DOM und Szene: Bögen, Garten, Lauf, Löser, Erzeuger, gedachte Kinder.
// Alle Größen sind genaue Brüche [Zähler, Nenner], damit „bis 0,2 m“ auch bei 0,2 noch gilt.
import { wuerfel } from "../../spielwerk/zufall.js";

/** So viele Fehlversuche verträgt ein Garten, beim letzten ist er verbraucht */
export const VERSUCHE = 3;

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
/** Was macht dieser Bogen vor der Station Nummer i? → { bogen, vorher: [h…], groessen: [h…], grund: null | "klein" | "gross", wer: Nummer des Wichtels } */
export function schritt(garten, i, vorher, text) {
  const groessen = vorher.map((h) => wirke(h, text)),
    gruende = groessen.map((h) => hindert(garten.stationen[i], h)),
    wer = gruende.findIndex((g) => g);
  return { bogen: text, vorher, groessen, grund: gruende[wer] ?? null, wer: Math.max(0, wer) };
}
/** Geht mit der Folge von Bögen durch den Garten, bis einer nicht passt oder die Folge zu Ende ist. halt: Nummer der Station oder null */
export function laufe(garten, folge) {
  let hs = garten.start.map(lies);
  const schritte = [];
  for (const [i, b] of folge.entries()) {
    const x = schritt(garten, i, hs, b);
    schritte.push(x);
    if (x.grund) return { schritte, ziel: false, halt: i };
    hs = x.groessen;
  }
  return { schritte, ziel: folge.length === garten.stationen.length, halt: null };
}
/** Wo steht der Wichtel nach dieser Folge? { i: nächste Station, hs: Größen, rest: übrige Bögen } */
export function lage(garten, folge) {
  const rest = [...garten.boegen];
  for (const b of folge) rest.splice(rest.indexOf(b), 1);
  return { i: folge.length, hs: folge.reduce((hs, b) => hs.map((h) => wirke(h, b)), garten.start.map(lies)), rest };
}
/** Bögen, mit denen er die nächste Station schafft */
export function passende(garten, folge) {
  const { i, hs, rest } = lage(garten, folge);
  return i < garten.stationen.length ? rest.filter((b) => !schritt(garten, i, hs, b).grund) : [];
}

/** alle Folgen, die ans Ziel führen. anfang: schon gegangen */
export function loesungen(garten, anfang = []) {
  const aus = [],
    n = garten.stationen.length;
  const suche = (folge) => {
    if (folge.length === n) return void aus.push(folge);
    for (const b of new Set(passende(garten, folge))) suche([...folge, b]); // zwei gleiche Bögen nur einmal
  };
  suche(anfang);
  return aus;
}
/** Anfänge, mit denen jede Station bisher klappte, von denen aus es aber nicht mehr ans Ziel geht (nur die erste falsche Wahl) */
export function sackgassen(garten) {
  const aus = [],
    n = garten.stationen.length;
  const suche = (folge) => {
    if (!loesungen(garten, folge).length) return void aus.push(folge);
    if (folge.length < n) for (const b of new Set(passende(garten, folge))) suche([...folge, b]);
  };
  suche([]);
  return aus;
}
/** alle Schritte, die ein Kind in diesem Garten zu sehen bekommen kann: jeder übrige Bogen an jeder erreichbaren Station */
export function alleSchritte(garten) {
  const aus = [];
  const suche = (folge) => {
    const { i, hs, rest } = lage(garten, folge);
    if (i === garten.stationen.length) return;
    for (const b of new Set(rest)) {
      const x = schritt(garten, i, hs, b);
      aus.push({ ...x, i });
      if (!x.grund) suche([...folge, b]);
    }
  };
  suche([]);
  return aus;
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
 * eine bis drei Sackgassen, alle Größen lesbar.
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
  const k = l.length && l.length <= loesungenBis ? sackgassen(garten).length : 0;
  if (!k || k > 3) return false;
  const alle = alleSchritte(garten);
  if (alle.flatMap((x) => x.groessen).some((h) => stellen(h) === null || stellen(h) > 4 || wert(h) < 0.002 || wert(h) > 3000)) return false;
  // was klappt, hat eine Zahl mit höchstens zwei Ziffern: Mit ihr wird im Kopf weitergerechnet
  return alle.every((x) => x.grund || x.groessen.every((h) => ziffern(alsText(h)) <= 2 && stellen(h) <= 3 && wert(h) >= 0.02 && wert(h) <= 600));
}

// ---- Gedachte Kinder für die Messung: spielen einen Garten in Etappen, geben zurück, mit wie vielen Fehlversuchen es klappt (-1 = nie)
const mische = (liste, w) => w.mische([...liste]);
/** „Größer“ oder „kleiner“? 1, -1 oder 0 (passt schon) */
const richtung = (st, hs) => {
  const g = hs.map((h) => hindert(st, h)).find((x) => x);
  return g === "klein" ? 1 : g === "gross" ? -1 : 0;
};
/** wählt nach einer vermuteten Wirkung: waechst(Bogen) */
const nachRegel = (waechst) => (l, w) => {
  const soll = richtung(l.st, l.hs),
    gut = soll ? l.frei.filter((b) => waechst(bogen(b)) === soll > 0) : l.frei;
  return w.wahl(gut.length ? gut : l.frei);
};
/** rechnet die Bögen einen nach dem anderen aus und nimmt den ersten, der nach seiner Rechnung passt. fehler: Anteil falscher Rechnungen */
const rechner = (fehler) => (l, w) => {
  for (const b of mische(l.frei, w)) {
    let hs = l.hs.map((h) => wirke(h, b));
    if (w.zahl() < fehler) hs = w.zahl() < 0.5 ? l.hs.map((h) => wirke(h, (b[0] === ":" ? "*" : ":") + b.slice(1))) : hs.map((h) => wirke(h, w.wahl([":10", "*10", ":2", "*2"])));
    if (hs.every((h) => !hindert(l.st, h))) return b;
  }
  return null; // nichts passt: eine Etappe zurück, am Anfang noch einmal rechnen
};
export const KINDER = {
  /** ohne Mathematik: irgendeinen, den es hier noch nicht versucht hat */
  raet: (l, w) => w.wahl(l.frei),
  /** „Mal macht größer, geteilt macht kleiner“ */
  irrt: nachRegel((b) => !b.durch),
  /** die umgekehrte falsche Regel: „Geteilt macht größer, mal macht kleiner“ */
  umgekehrt: nachRegel((b) => b.durch),
  /** weiß bei jedem Bogen, ob er größer oder kleiner macht, rechnet aber nicht aus, wie viel */
  schaetzt: nachRegel((b) => b.waechst),
  /** behält nur die jetzige Größe, rechnet jede achte Rechnung falsch, plant nicht voraus */
  einzeln: rechner(1 / 8),
  /** rechnet jeden Schritt richtig, plant nicht voraus */
  rechnet: rechner(0),
};
export function spiele(garten, kind, w, versuche = VERSUCHE) {
  const n = garten.stationen.length,
    tot = new Set(), // Anfänge, die gescheitert sind oder in eine Sackgasse führten
    glaubt = new Set(), // von hier fand es selbst keinen Weg
    unsicher = new Set(); // hier fand es keinen Bogen und rechnet erst noch einmal nach
  let folge = [],
    fehl = 0;
  for (let zug = 0; zug < 200; zug++) {
    if (folge.length === n) return fehl;
    const { i, hs, rest } = lage(garten, folge),
      offen = [...new Set(rest)].filter((b) => !tot.has([...folge, b].join(" "))),
      frei = offen.filter((b) => !glaubt.has([...folge, b].join(" ")));
    if (!i && !frei.length) {
      glaubt.clear(); // muss sich verrechnet haben: von vorn
      if (offen.length) continue;
    }
    let b = frei.length ? KINDER[kind]({ frei, hs, st: garten.stationen[i], i }, w) : null;
    if (b === null && i) {
      const da = folge.join(" ");
      if (kind === "einzeln" && !unsicher.has(da)) {
        unsicher.add(da);
        continue;
      }
      unsicher.delete(da);
      glaubt.add(da);
      folge = folge.slice(0, -1);
      continue;
    }
    b ??= w.wahl(frei.length ? frei : rest);
    if (!schritt(garten, i, hs, b).grund) folge = [...folge, b];
    else {
      tot.add([...folge, b].join(" "));
      if (++fehl >= versuche) return -1;
      if (!passende(garten, folge).length && i) (tot.add(folge.join(" ")), (folge = folge.slice(0, -1))); // das sagt das Spiel nach dem Fehler
    }
  }
  return -1;
}
/** Anteil der Gärten, die das Kind schafft (gut) und ohne Fehlversuch schafft (glatt) */
export function messe(garten, kind, runden = 2000, saat = 7, versuche = VERSUCHE) {
  const w = wuerfel(saat);
  let gut = 0,
    glatt = 0;
  for (let i = 0; i < runden; i++) {
    const f = spiele(garten, kind, w, versuche);
    if (f >= 0) gut++;
    if (f === 0) glatt++;
  }
  return { gut: gut / runden, glatt: glatt / runden };
}
