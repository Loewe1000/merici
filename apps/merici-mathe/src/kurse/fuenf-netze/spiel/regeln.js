// Spielregeln ohne DOM und three.js: Vierecke auf Gitterpunkten prüfen, Würfe ausführen, Tiere fangen. Neue Nächte kommen aus naechte.js.
// Punkte sind [x, y], Ecken laufen gegen den Uhrzeigersinn: A, B, C, D.

export const NETZE = {
  quadrat: { name: "Quadrat", ein: "ein Quadrat", netz: "Quadratnetz",
    regel: "Alle vier Seiten sind gleich lang und alle Winkel sind rechte Winkel." },
  rechteck: { name: "Rechteck", ein: "ein Rechteck", netz: "Rechtecknetz", regel: "Alle vier Winkel sind rechte Winkel." },
  raute: { name: "Raute", ein: "eine Raute", netz: "Rautennetz", regel: "Alle vier Seiten sind gleich lang." },
  parallelogramm: { name: "Parallelogramm", ein: "ein Parallelogramm", netz: "Parallelogrammnetz",
    regel: "Gegenüberliegende Seiten sind parallel." },
  drachen: { name: "Drachen", ein: "ein Drachen", netz: "Drachennetz", regel: "Zwei Paare von Nachbarseiten sind gleich lang." },
  trapez: { name: "Trapez", ein: "ein Trapez", netz: "Trapeznetz", regel: "Zwei Seiten sind parallel." },
};
export const FADEN = 3;
export const ECKE = ["A", "B", "C", "D"];

const minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
const kreuz = (u, v) => u[0] * v[1] - u[1] * v[0];
const umgekehrt = (u) => [0 - u[0], 0 - u[1]];
const punkt = (u, v) => u[0] * v[0] + u[1] * v[1];
const lang = (u) => u[0] ** 2 + u[1] ** 2;
export const alsPunkt = (p) => `(${p[0]}|${p[1]})`;

/** „3 nach rechts und 1 nach oben“ */
export function schritte([x, y]) {
  const t = [];
  if (x) t.push(`${Math.abs(x)} nach ${x > 0 ? "rechts" : "links"}`);
  if (y) t.push(`${Math.abs(y)} nach ${y > 0 ? "oben" : "unten"}`);
  return t.join(" und ") || "0 Schritte";
}

/** Pfosten gegen den Uhrzeigersinn, der erste bleibt A */
export function ordne(punkte) {
  if (punkte.length < 3) return [...punkte];
  const m = [0, 1].map((i) => punkte.reduce((s, p) => s + p[i], 0) / punkte.length),
    w = (p) => Math.atan2(p[1] - m[1], p[0] - m[0]),
    a = w(punkte[0]);
  return [...punkte].sort((p, q) => ((w(p) - a + 4 * Math.PI) % (2 * Math.PI)) - ((w(q) - a + 4 * Math.PI) % (2 * Math.PI)));
}

/** Warum die vier Pfosten kein Viereck aufspannen, sonst null */
export function keinViereck(punkte) {
  if (punkte.length < 4) return { art: "zuwenig" };
  for (let i = 0; i < 4; i++) {
    const [a, b, c] = punkte.filter((_, j) => j !== i);
    if (kreuz(minus(b, a), minus(c, a)) === 0) return { art: "reihe", punkte: [a, b, c] };
  }
  const e = ordne(punkte);
  for (let i = 0; i < 4; i++)
    if (kreuz(minus(e[i], e[(i + 3) % 4]), minus(e[(i + 1) % 4], e[i])) < 0) return { art: "innen", punkte: [e[i]] };
  return null;
}

/** Liegt p im Viereck? 2 = innen, 1 = auf dem Rand, 0 = draußen */
export function drin(ecken, p) {
  let rand = false;
  for (let i = 0; i < 4; i++) {
    const k = kreuz(minus(ecken[(i + 1) % 4], ecken[i]), minus(p, ecken[i]));
    if (k < 0) return 0;
    if (k === 0) rand = true;
  }
  return rand ? 1 : 2;
}
/** Gefangen ist nur, was wirklich im Netz liegt: Der Rand und die Pfosten zählen nicht, weder für Würmchen noch für Igel */
export const imNetz = (ecken, p) => drin(ecken, p) === 2;
/** Näher an der Schnur berührt sie den Körper eines Tiers, auch wenn der Gitterpunkt noch daneben liegt (in Kästchen) */
export const NAH = 0.4;
/** Abstand des Punkts zur Schnur */
export function abstand(ecken, p) {
  let nah = Infinity;
  for (let i = 0; i < 4; i++) {
    const u = minus(ecken[(i + 1) % 4], ecken[i]), v = minus(p, ecken[i]), t = Math.min(1, Math.max(0, punkt(u, v) / lang(u)));
    nah = Math.min(nah, Math.hypot(v[0] - t * u[0], v[1] - t * u[1]));
  }
  return nah;
}

const seite = (e, i) => minus(e[(i + 1) % 4], e[i]);
export const parallel = (e, i, j) => kreuz(seite(e, i), seite(e, j)) === 0;
export const gleichLang = (e, i, j) => lang(seite(e, i)) === lang(seite(e, j));
export const rechterWinkel = (e, i) => punkt(seite(e, i), seite(e, (i + 3) % 4)) === 0;

/** Wie weit liegt Ecke i + 3 vom Spiegelbild der Ecke i + 1 an der Achse durch i und i + 2? */
function schief(e, i) {
  const a = e[i], u = minus(e[i + 2], a), v = minus(e[i + 1], a), t = (2 * punkt(u, v)) / lang(u);
  return lang(minus(minus(e[(i + 3) % 4], a), [t * u[0] - v[0], t * u[1] - v[1]]));
}
/** Bei Gleichstand zählt die steilere Achse (so zeichnet man Drachen), dann die mit der Ecke weiter links */
function frueher(e, i, j) {
  const steil = (k) => Math.abs(e[k + 2][0] - e[k][0]) - Math.abs(e[k + 2][1] - e[k][1]),
    links = (k) => Math.min(e[k][0] * 100 + e[k][1], e[k + 2][0] * 100 + e[k + 2][1]);
  return (steil(i) - steil(j) || links(i) - links(j)) < 0;
}

/**
 * Passt das Viereck in dieses Netz? null = ja. Sonst der erste Grund:
 * { art: "laenge" | "parallel" | "winkel", seiten: [[von, nach], [von, nach]] (Nummern der Ecken), ecke }
 * Bei Längen und Parallelen laufen beide Seiten in dieselbe Richtung, beim Winkel beide von der Ecke weg.
 */
export function pruefe(art, e) {
  const laenge = (i, j) => ({ art: "laenge", seiten: j === (i + 1) % 4 ? [[j, i], [j, (j + 1) % 4]] : [[i, (i + 1) % 4], [i, (i + 3) % 4]] });
  const nichtParallel = (i) => ({ art: "parallel", seiten: [[i, (i + 1) % 4], [(i + 3) % 4, (i + 2) % 4]] });
  const winkel = () => {
    const i = [0, 1, 2, 3].find((k) => !rechterWinkel(e, k));
    return i === undefined ? null : { art: "winkel", ecke: i, seiten: [[i, (i + 3) % 4], [i, (i + 1) % 4]] };
  };
  const seiten = () => {
    const i = [0, 1, 2, 3].find((k) => !gleichLang(e, k, (k + 1) % 4));
    return i === undefined ? null : laenge(i, (i + 1) % 4);
  };
  if (art === "quadrat") return seiten() ?? winkel();
  if (art === "rechteck") return winkel();
  if (art === "raute") return seiten();
  if (art === "parallelogramm") return !parallel(e, 0, 2) ? nichtParallel(0) : !parallel(e, 1, 3) ? nichtParallel(1) : null;
  if (art === "trapez") return parallel(e, 0, 2) || parallel(e, 1, 3) ? null : { ...nichtParallel(0), auch: nichtParallel(1).seiten };
  // Drachen: Spitzen A und C (Seiten 3 und 0, 1 und 2) oder B und D (Seiten 0 und 1, 2 und 3)
  const falsch = [[[0, 3], [1, 2]], [[0, 1], [2, 3]]].map((paare) => paare.filter(([i, j]) => !gleichLang(e, i, j)));
  if (falsch.some((f) => !f.length)) return null;
  // Gemeint ist die Achse, an der sich die beiden anderen Ecken am ehesten spiegeln. So ist egal, welcher Pfosten zuerst stand
  const [ac, bd] = [0, 1].map((i) => schief(e, i));
  return laenge(...falsch[ac < bd || (ac === bd && frueher(e, 0, 1)) ? 0 : 1][0]);
}

/** Grund in Worten, wahr und mit Schritten. e: Ecken */
export function grundText(g, e) {
  const name = ([a, b]) => ECKE[a] + ECKE[b],
    weg = ([a, b]) => schritte(minus(e[b], e[a])),
    [s, t] = g.seiten;
  if (g.art === "winkel") return `Bei ${ECKE[g.ecke]} ist kein rechter Winkel. Von dort geht es ${weg(s)}, auf der anderen Seite ${weg(t)}.`;
  const womit = `${name(s)} geht ${weg(s)}, ${name(t)} geht ${weg(t)}.`;
  if (g.art === "laenge") return `${name(s)} und ${name(t)} sind verschieden lang. ${womit}`;
  if (g.auch) return `Keine zwei Seiten sind parallel. ${womit}`;
  return `${name(s)} und ${name(t)} sind nicht parallel. ${womit}`;
}

/** Genauester Name der Figur, null für ein allgemeines Viereck */
export const figur = (e) => ["quadrat", "rechteck", "raute", "parallelogramm", "drachen", "trapez"].find((a) => !pruefe(a, e)) ?? null;

// ---------------------------------------------------------------- Partie
/**
 * Lage: { feld: [X, Y], netze, ziel, wuermer: [[x, y, schwarm?]], igel: [[x, y]], versteckt: [[x, y]], pfeile: je Schwarm eine Liste [[dx, dy], …] }
 */
export function neuePartie(lage) {
  return {
    lage,
    wuermer: lage.wuermer.map(([x, y, s = 0], nr) => ({ nr, s, ort: [x, y], weg: false })),
    igel: [...lage.igel.map((ort) => ({ ort, versteckt: false })), ...(lage.versteckt ?? []).map((ort) => ({ ort, versteckt: true }))],
    netze: lage.netze.map((art) => ({ art, fang: null })),
    faden: FADEN,
    zug: 0,
    gefangen: 0,
  };
}
/** Pfeil eines Schwarms vor dem nächsten Fang */
export const pfeil = (pa, s = 0, zug = pa.zug) => pa.lage.pfeile?.[s]?.[zug % pa.lage.pfeile[s].length] ?? [0, 0];
export const fertig = (pa) => pa.faden <= 0 || pa.netze.every((n) => n.fang !== null) || pa.gefangen === pa.wuermer.length;

/**
 * Netz auswerfen. Ergebnis: { art: "kein", … } (kostet nichts), { art: "form", grund, ecken } und { art: "igel", igel } (kosten Faden)
 * oder { art: "fang", nummern, rand, knapp, vorher, ecken, figur }. rand = saßen genau auf der Schnur, knapp = dicht daneben draußen, beide bleiben frei.
 * Der Schwarm ist dann schon weitergezogen. vorher = so viele saßen davor im Netz.
 */
export function wirf(pa, netzNr, punkte) {
  const kein = keinViereck(punkte),
    netz = pa.netze[netzNr];
  if (kein || !netz || netz.fang !== null || pa.faden <= 0) return { art: "kein", ...(kein ? { warum: kein } : {}) };
  const ecken = ordne(punkte),
    grund = pruefe(netz.art, ecken);
  if (grund) return pa.faden--, { art: "form", grund, ecken };
  const igel = pa.igel.filter((g) => imNetz(ecken, g.ort));
  if (igel.length) {
    pa.faden--;
    for (const g of igel) g.versteckt = false;
    return { art: "igel", igel, ecken };
  }
  const vorher = pa.wuermer.filter((w) => !w.weg && imNetz(ecken, w.ort)).length;
  for (const w of pa.wuermer) w.ort = plus(w.ort, pfeil(pa, w.s));
  const bei = (wo) => pa.wuermer.filter((w) => !w.weg && drin(ecken, w.ort) === wo).map((w) => w.nr),
    nummern = bei(2),
    rand = bei(1),
    knapp = bei(0).filter((n) => abstand(ecken, pa.wuermer[n].ort) < NAH);
  for (const n of nummern) pa.wuermer[n].weg = true;
  netz.fang = nummern.length;
  pa.gefangen += nummern.length;
  pa.zug++;
  return { art: "fang", nummern, rand, knapp, vorher, ecken, figur: figur(ecken) };
}

export function gitter(feld) {
  const l = [];
  for (let x = 0; x <= feld[0]; x++) for (let y = 0; y <= feld[1]; y++) l.push([x, y]);
  return l;
}
export const alleIgel = (lage) => [...lage.igel, ...(lage.versteckt ?? [])];
