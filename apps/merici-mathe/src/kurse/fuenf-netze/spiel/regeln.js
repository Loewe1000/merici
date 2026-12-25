// Spielregeln ohne DOM und three.js: Vierecke auf Gitterpunkten prüfen, Würfe ausführen, Lagen erzeugen, Vergleichsspieler.
// Punkte sind [x, y], Ecken laufen gegen den Uhrzeigersinn: A, B, C, D.
import { wuerfel } from "../../spielwerk/zufall.js";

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
const gleich = (a, b) => a[0] === b[0] && a[1] === b[1];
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
 * oder { art: "fang", nummern, vorher, ecken, figur }. Erst danach ist der Schwarm weitergezogen; vorher = so viele saßen bis dahin im Netz.
 */
export function wirf(pa, netzNr, punkte) {
  const kein = keinViereck(punkte),
    netz = pa.netze[netzNr];
  if (kein || !netz || netz.fang !== null || pa.faden <= 0) return { art: "kein", ...(kein ? { warum: kein } : {}) };
  const ecken = ordne(punkte),
    grund = pruefe(netz.art, ecken);
  if (grund) return pa.faden--, { art: "form", grund, ecken };
  const igel = pa.igel.filter((g) => drin(ecken, g.ort));
  if (igel.length) {
    pa.faden--;
    for (const g of igel) g.versteckt = false;
    return { art: "igel", igel, rand: drin(ecken, igel[0].ort) === 1, ecken };
  }
  const vorher = pa.wuermer.filter((w) => !w.weg && drin(ecken, w.ort)).length;
  for (const w of pa.wuermer) w.ort = plus(w.ort, pfeil(pa, w.s));
  const nummern = pa.wuermer.filter((w) => !w.weg && drin(ecken, w.ort)).map((w) => w.nr);
  for (const n of nummern) pa.wuermer[n].weg = true;
  netz.fang = nummern.length;
  pa.gefangen += nummern.length;
  pa.zug++;
  return { art: "fang", nummern, vorher, ecken, figur: figur(ecken) };
}

// ---------------------------------------------------------------- Erzeuger
const imFeld = (feld, p) => p[0] >= 0 && p[1] >= 0 && p[0] <= feld[0] && p[1] <= feld[1];
const flaeche = (e) => Math.abs(kreuz(minus(e[2], e[0]), minus(e[3], e[1]))) / 2;
const gerade = (e) => [0, 1, 2, 3].every((i) => seite(e, i).includes(0));
export function gitter(feld) {
  const l = [];
  for (let x = 0; x <= feld[0]; x++) for (let y = 0; y <= feld[1]; y++) l.push([x, y]);
  return l;
}
/** Zufällige Figur, deren genauester Name `art` ist, schräg, im Feld */
function wuerfleFigur(w, art, feld, [klein, gross]) {
  for (let versuch = 0; versuch < 4000; versuch++) {
    const z = (n) => w.ganz(-n, n),
      a = [w.ganz(0, feld[0]), w.ganz(0, feld[1])],
      u = [z(4), z(4)];
    let e;
    if (art === "quadrat") e = [a, plus(a, u), plus(plus(a, u), [-u[1], u[0]]), plus(a, [-u[1], u[0]])];
    else if (art === "drachen") {
      // Spiegelachse waagerecht, senkrecht oder diagonal
      const [d, q] = w.wahl([[[0, 1], [1, 0]], [[1, 0], [0, 1]], [[1, 1], [1, -1]], [[1, -1], [1, 1]]]),
        lot = w.ganz(1, 3), halb = w.ganz(1, 2 * lot), ganz = w.ganz(2, 7);
      const m = plus(a, [d[0] * halb, d[1] * halb]);
      e = [a, plus(m, [q[0] * lot, q[1] * lot]), plus(a, [d[0] * ganz, d[1] * ganz]), plus(m, [-q[0] * lot, -q[1] * lot])];
    } else {
      const v = art === "raute" ? w.wahl([[u[1], u[0]], [-u[0], u[1]], [u[0], -u[1]], [-u[1], -u[0]]]) : [z(4), z(4)],
        k = art === "trapez" ? w.wahl([0.5, 2, 1 / 3, 1.5]) : 1;
      e = [a, plus(a, u), plus(plus(a, v), [u[0] * k, u[1] * k]), plus(a, v)];
    }
    if (!e.every((p) => Number.isInteger(p[0]) && Number.isInteger(p[1]) && imFeld(feld, p)) || keinViereck(e)) continue;
    e = ordne(e);
    const f = flaeche(e);
    if (f < klein || f > gross || gerade(e) || figur(e) !== art) continue;
    if (Math.min(...[0, 1, 2, 3].map((i) => lang(seite(e, i)))) < 2) continue;
    return e;
  }
  return null;
}

/** Alle achsenparallelen Rechtecke: damit spielt, wer Vierecke nur gerade kennt */
export function geradeRechtecke(feld) {
  const l = [];
  for (let x = 0; x < feld[0]; x++) for (let X = x + 1; X <= feld[0]; X++)
    for (let y = 0; y < feld[1]; y++) for (let Y = y + 1; Y <= feld[1]; Y++) l.push({ x, X, y, Y, quadrat: X - x === Y - y });
  return l;
}
const NUR_QUADRAT = new Set(["quadrat", "raute", "drachen"]);
const imKasten = (r, p) => p[0] >= r.x && p[0] <= r.X && p[1] >= r.y && p[1] <= r.Y;

const bits = (n) => {
  let z = 0;
  for (; n; n &= n - 1) z++;
  return z;
};
/** Je geradem Rechteck: welche Würmchen liegen vor Fang 1, 3, 5 (m[0]) und vor Fang 2, 4 (m[1]) nach dem Weiterziehen darin? */
function kaesten({ feld, wuermer, pfeile }) {
  const ort = (zug) => wuermer.map(([x, y, s = 0]) => (pfeile && !(zug % 2) ? plus([x, y], pfeile[s][0]) : [x, y])),
    orte = [ort(0), ort(1)];
  return geradeRechtecke(feld).map((r) => ({ r, quadrat: r.quadrat,
    m: orte.map((o) => o.reduce((b, p, i) => b | (imKasten(r, p) ? 1 << i : 0), 0)) }));
}
/** Vergleichsspieler: nur gerade Rechtecke und Quadrate, aber jedes Mal das beste. Gibt die Zahl gefangener Würmchen zurück. */
function gierig(liste, netze) {
  let eng = netze.filter((n) => NUR_QUADRAT.has(n)).length,
    breit = netze.length - eng,
    da = 0;
  for (let zug = 0; zug < netze.length; zug++) {
    let best = 0, maske = 0, quadrat = false;
    for (const k of liste) {
      if (!(k.quadrat && eng) && !breit) continue;
      const neu = k.m[zug % 2] & ~da;
      if (!neu) continue;
      const z = bits(neu) + (k.quadrat && eng ? 0.5 : 0); // das engere Netz zuerst opfern
      if (z > best) (best = z), (maske = neu), (quadrat = k.quadrat && eng > 0);
    }
    if (quadrat) eng--;
    else breit--;
    da |= maske;
  }
  return bits(da);
}
export const alleIgel = (lage) => [...lage.igel, ...(lage.versteckt ?? [])];
export const spieleGerade = (lage) => gierig(kaesten(lage).filter((k) => !alleIgel(lage).some((g) => imKasten(k.r, g))), lage.netze);

/**
 * Lage würfeln: Erst liegen die schrägen Figuren fest, dann kommen Würmchen hinein und Igel dorthin, wo sie gerade Rechtecke stören.
 * Darum sind immer alle Würmchen zu fangen (muster). v: { feld, netze, je: [min, max] Würmchen je Netz, igel, versteckt, schwaerme, weite, groesse,
 * anteil }
 */
export function erzeuge(saat, v) {
  const w = wuerfel(saat),
    { feld, netze, je = [3, 4], igel = 8, versteckt = 0, schwaerme = 0, weite = 2, groesse = [4, 13], anteil = 0.7 } = v,
    alle = gitter(feld);
  let beste = null,
    quote = 9;
  for (let runde = 0; runde < (v.runden ?? 25) || (quote > 0.77 && runde < 150); runde++) {
    // Jeder Schwarm zieht hin und wieder zurück. So bleibt er im Feld, und man kann vorausplanen
    const pfeile = [];
    while (pfeile.length < schwaerme) {
      const p = [w.ganz(-weite, weite), v.nurQuer ? 0 : w.ganz(-weite, weite)];
      if ((!p[0] && !p[1]) || (v.nurSchraeg && !(p[0] && p[1])) || pfeile.some(([q]) => gleich(p, q) || gleich(p, umgekehrt(q)))) continue;
      pfeile.push([p, umgekehrt(p)]);
    }
    const nach = (s, t) => (pfeile[s] && t % 2 ? pfeile[s][0] : [0, 0]),
      reihe = w.mische(netze),
      muster = [],
      vergeben = new Set();
    // Die Figuren liegen fast nebeneinander: höchstens ein Gitterpunkt gemeinsam mit den bisherigen
    for (const art of reihe)
      for (let i = 0; i < 60; i++) {
        const ecken = wuerfleFigur(w, art, feld, groesse),
          punkte = ecken ? alle.filter((p) => drin(ecken, p)) : [];
        if (punkte.length < je[1] + 1 || punkte.filter((p) => vergeben.has(String(p))).length > 1) continue;
        punkte.forEach((p) => vergeben.add(String(p)));
        muster.push({ art, ecken });
        break;
      }
    if (muster.length < netze.length) continue;
    // Würmchen: je Netz einige Gitterpunkte seiner Figur, zurückgerechnet auf den Anfang
    const wuermer = [],
      belegt = new Set(),
      orte = (p, s) => (pfeile[s] ? [p, plus(p, pfeile[s][0])] : [p]);
    for (const [i, m] of muster.entries()) {
      let soll = w.ganz(...je);
      const genommen = [],
        kandidaten = w.mische(alle.filter((q) => drin(m.ecken, q)));
      while (soll && kandidaten.length) {
        // weit auseinander, damit die ganze Figur gebraucht wird
        const weit = (q) => (genommen.length ? Math.min(...genommen.map((g) => lang(minus(g, q)))) : 0);
        const p = kandidaten.splice(kandidaten.reduce((b, q, i) => (weit(q) > weit(kandidaten[b]) ? i : b), 0), 1)[0];
        const s = schwaerme > 1 ? (wuermer.length + i) % schwaerme : 0,
          start = minus(p, nach(s, i + 1)),
          weg = orte(start, s);
        if (!weg.every((q) => imFeld(feld, q)) || weg.some((q, t) => belegt.has(t + ":" + q))) continue;
        weg.forEach((q, t) => belegt.add(t + ":" + q));
        wuermer.push([...start, s]);
        genommen.push(p);
        soll--;
      }
    }
    if (wuermer.length < netze.length * je[0]) continue;
    // Igel: nie in einer Musterfigur, nie unter einem Würmchen, und immer da, wo sie den geraden Rechtecken am meisten wehtun
    const lage = { feld, netze, wuermer: wuermer.map(([x, y, s]) => (schwaerme > 1 ? [x, y, s] : [x, y])), igel: [],
      ...(schwaerme ? { pfeile } : {}), muster };
    const besucht = new Set(wuermer.flatMap(([x, y, s]) => orte([x, y], s).map(String))),
      plaetze = alle.filter((p) => p[0] && p[1] && !besucht.has(String(p)) && !muster.some((m) => drin(m.ecken, p)));
    let liste = kaesten(lage).filter((k) => k.m[0] || k.m[1]);
    while (lage.igel.length < igel + versteckt && plaetze.length) {
      let best = null;
      plaetze.forEach((p, i) => {
        const rest = liste.filter((k) => !imKasten(k.r, p)),
          z = gierig(rest, netze) + rest.reduce((s, k) => s + bits(k.m[0]) ** 3 + bits(k.m[1]) ** 3, 0) * 1e-4 * (0.9 + 0.2 * w.zahl());
        if (!best || z < best.z) best = { z, rest, i };
      });
      lage.igel.push(...plaetze.splice(best.i, 1));
      liste = best.rest;
    }
    if (lage.igel.length < (igel + versteckt) * 0.7) continue;
    if (versteckt) lage.versteckt = lage.igel.splice(0, versteckt);
    lage.ziel = Math.round(wuermer.length * anteil);
    const g = spieleGerade(lage),
      soll = lage.ziel,
      q = g / wuermer.length;
    lage.ziel = Math.min(wuermer.length - 2, Math.max(lage.ziel, g + 1));
    if (q < quote) (beste = lage), (quote = q);
    if (g <= soll * (v.streng ?? 0.92)) break;
  }
  return beste ?? erzeuge(saat + 1, v);
}
