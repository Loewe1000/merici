// Blasenhöhle: alle Regeln ohne DOM und three.js. Längeneinheit = Durchmesser einer Blase, x = 0 in der Mitte, y = 0 an der Decke.
// Reihen abwechselnd mit 7 und 6 Plätzen. Platz = Reihe · 7 + Spalte.
// Zahlen stehen als Text im Feld („3/4“, „0,75“, „75%“), gerechnet wird in ganzen Teilen: ein Ganzes = 3600.
import { wuerfel } from "../../spielwerk/zufall.js";

export const GANZ = 3600;
export const HOEHE = Math.sqrt(3) / 2;
export const RAND = 3; // weiter nach außen kommt die Mitte einer Blase nicht
export const SCHRAEG = 1.36; // flachster Schuss (Bogenmaß gegen die Senkrechte)
const NAH = 0.88; // so nah darf eine fliegende Blase an einer hängenden vorbei

// ---------- Zahlen ----------
const ggt = (a, b) => (b ? ggt(b, a % b) : a);
/** Text → Teile eines Ganzen */
export function wertVon(form) {
  if (form.includes("/")) {
    const [z, n] = form.split("/").map(Number);
    return (z * GANZ) / n;
  }
  if (form.endsWith("%")) return (parseInt(form, 10) * GANZ) / 100;
  return Math.round(Number(form.replace(",", ".")) * GANZ);
}
/** vollständig gekürzt, ganze Zahlen ohne Nenner */
export function gekuerzt(wert) {
  const g = ggt(wert, GANZ);
  return GANZ / g === 1 ? String(wert / g) : `${wert / g}/${GANZ / g}`;
}
// Kugeln für die Kanone: Zahl = Nenner, „z“ = 0,□  „h“ = 0,□□  „p“ = □□ %  „d“ = □,□
const TEILE = { z: 10, h: 100, p: 100, d: 10 };
const teile = (kugel) => TEILE[kugel] ?? kugel;
/** größte Eingabe; bis = so viele Ganze sind im Level erlaubt */
export const hoechstens = (kugel, bis = 1) => (typeof kugel === "number" ? kugel * bis : kugel === "d" ? 29 : teile(kugel) - 1);
/** Eingabe, mit der die Kugel genau so groß wird, oder null */
export function passend(kugel, wert, bis = 1) {
  const z = (wert * teile(kugel)) / GANZ;
  return Number.isInteger(z) && z >= 1 && z <= hoechstens(kugel, bis) ? z : null;
}
export const formVon = (kugel, z) =>
  typeof kugel === "number"
    ? `${z}/${kugel}`
    : kugel === "p"
      ? z + "%"
      : kugel === "h"
        ? "0," + String(z).padStart(2, "0")
        : `${Math.floor(z / 10)},${z % 10}`;

// ---------- Gitter ----------
export const breite = (reihe) => 7 - (reihe % 2);
export const ort = (platz) => {
  const r = Math.floor(platz / 7);
  return { x: (platz % 7) - 3 + (r % 2) * 0.5, y: -0.5 - r * HOEHE };
};
export const kanoneY = (reihen) => -0.5 - (reihen - 1) * HOEHE - 1.45;
const nachbarListe = [];
/** Nachbarplätze, höchstens sechs */
export function nachbarn(platz) {
  if (nachbarListe[platz]) return nachbarListe[platz];
  const r = Math.floor(platz / 7),
    s = platz % 7,
    v = r % 2,
    aus = [];
  for (const [dr, ds] of [
    [0, -1],
    [0, 1],
    [-1, v - 1],
    [-1, v],
    [1, v - 1],
    [1, v],
  ]) {
    const R = r + dr,
      S = s + ds;
    if (R >= 0 && S >= 0 && S < breite(R)) aus.push(R * 7 + S);
  }
  return (nachbarListe[platz] = aus);
}
/** alle Plätze, die von `start` aus über passende Nachbarn erreichbar sind, mit Abstand: Map platz → Schritte */
function flute(feld, start, passt) {
  const da = new Map(start.map((p) => [p, 0]));
  for (const [p, d] of da) for (const q of nachbarn(p)) if (!da.has(q) && feld[q] && passt(feld[q])) da.set(q, d + 1);
  return da;
}

/**
 * Flugbahn aus der Kanone. winkel: 0 = senkrecht nach oben, positiv = nach rechts.
 * { punkte (Ecken der Bahn), platz (hier bleibt sie hängen, null = zu tief), an (getroffene Blase, -1 = Decke) }
 */
export function bahn(feld, reihen, winkel) {
  let x = 0,
    y = kanoneY(reihen),
    dx = Math.sin(winkel);
  const dy = Math.cos(winkel),
    punkte = [{ x, y }];
  for (let i = 0; i < 14; i++) {
    let t = (-0.5 - y) / dy,
      an = -1,
      wand = false;
    const tw = dx > 1e-9 ? (RAND - x) / dx : dx < -1e-9 ? (-RAND - x) / dx : Infinity;
    if (tw < t) ((t = tw), (wand = true));
    for (let p = 0; p < feld.length; p++) {
      if (!feld[p]) continue;
      const o = ort(p),
        ax = o.x - x,
        ay = o.y - y,
        l = ax * dx + ay * dy;
      if (l <= 0) continue;
      const q = NAH * NAH - (ax * ax + ay * ay - l * l);
      if (q <= 0) continue;
      const tt = l - Math.sqrt(q);
      if (tt < t && tt > -0.3) ((t = Math.max(0, tt)), (an = p), (wand = false));
    }
    x += dx * t;
    y += dy * t;
    punkte.push({ x, y });
    if (wand) {
      dx = -dx;
      continue;
    }
    let platz = null,
      nah = 1.1;
    for (let p = 0; p < feld.length; p++) {
      if (feld[p] || p % 7 >= breite(Math.floor(p / 7))) continue;
      if (p >= 7 && !nachbarn(p).some((n) => feld[n])) continue;
      const o = ort(p),
        d = Math.hypot(o.x - x, o.y - y);
      if (d < nah) ((nah = d), (platz = p));
    }
    if (platz !== null && platz >= reihen * 7) platz = null;
    return { punkte, platz, an };
  }
  return { punkte, platz: null, an: -1 };
}
/** alle Plätze, die ein Schuss erreicht: Map platz → { winkel, an }. Je Platz der mittlere von benachbarten Winkeln (am sichersten zu zielen) */
export function ziele(feld, reihen, fein = 170) {
  const folge = [],
    aus = new Map();
  for (let i = 0; i <= fein; i++) {
    const winkel = (-1 + (2 * i) / fein) * (SCHRAEG - 0.02),
      b = bahn(feld, reihen, winkel),
      l = folge.at(-1);
    if (l && l.platz === b.platz && l.an === b.an) l.bis = winkel;
    else folge.push({ platz: b.platz, an: b.an, von: winkel, bis: winkel });
  }
  for (const f of folge)
    if (f.platz !== null && f.bis - f.von > (aus.get(f.platz)?.weit ?? -1))
      aus.set(f.platz, { winkel: (f.von + f.bis) / 2, an: f.an, weit: f.bis - f.von });
  return aus;
}

// ---------- Partie ----------
/** Karte aus Buchstaben und ihre Schreibweisen → Feld. Gleich große Nachbarn stehen möglichst verschieden da. */
function fuelle(karte, werte, reihen, saat) {
  const w = wuerfel(saat),
    feld = Array(reihen * 7).fill(null);
  karte.forEach((zeile, r) =>
    [...zeile].forEach((b, s) => {
      if (b === "." || b === " ") return;
      const platz = r * 7 + s,
        um = nachbarn(platz).map((n) => feld[n]?.form),
        frei = werte[b].filter((f) => !um.includes(f)),
        form = w.wahl(frei.length ? frei : werte[b]);
      feld[platz] = { form, wert: wertVon(form), tier: w.ganz(0, 4) };
    }),
  );
  return feld;
}
/** Neue Partie aus einer Lage: { karte, werte, kanone (Kugeln), schuesse, reihen, saat, bis, erste (erste Kugeln) } */
export function neuePartie(lage) {
  const p = {
    feld: fuelle(lage.karte, lage.werte, lage.reihen, lage.saat),
    reihen: lage.reihen,
    kanone: lage.kanone,
    bis: lage.bis ?? 1,
    saat: lage.saat,
    schuesse: lage.schuesse,
    verschossen: 0,
    gezogen: 0,
    erste: lage.erste ?? [],
    jetzt: null,
    danach: null,
  };
  p.jetzt = ziehe(p, null);
  p.danach = ziehe(p, p.jetzt);
  return p;
}
export const haengend = (p) => p.feld.reduce((n, b) => n + (b ? 1 : 0), 0);
const trifftEtwas = (p, kugel) => p.feld.some((b) => b && passend(kugel, b.wert, p.bis) !== null);
/** Die nächste Kugel passt immer zu mindestens einer Zahl, die noch hängt, und ist möglichst eine andere als `nicht` */
function ziehe(p, nicht) {
  const nr = p.gezogen++;
  if (p.erste[nr]) return p.erste[nr];
  const gut = p.kanone.filter((k) => trifftEtwas(p, k)),
    andere = gut.filter((k) => k !== nicht);
  return wuerfel(p.saat * 131 + nr * 7919).wahl(andere.length ? andere : gut.length ? gut : p.kanone);
}
export function tausche(p) {
  [p.jetzt, p.danach] = [p.danach, p.jetzt];
}
export const kopie = (p) => ({ ...p, feld: p.feld.slice() });

/**
 * Schuss mit der Eingabe z auf den Platz. Ändert die Partie und erzählt, was geschah:
 * { platz, blase, gruppe (so viele gleich große hängen zusammen, mit der neuen),
 *   geplatzt: [[platz, schritt]], gestuerzt: [platz], weg: { platz → blase }, geraeumt,
 *   ersetzt (angekündigte Kugel, die nichts mehr trifft und darum ausgetauscht wurde, sonst null) }
 */
export function schiesse(p, z, platz) {
  const form = formVon(p.jetzt, z),
    blase = { form, wert: wertVon(form), tier: 5 },
    { feld } = p;
  feld[platz] = blase;
  p.verschossen++;
  const gleich = flute(feld, [platz], (b) => b.wert === blase.wert),
    aus = { platz, blase, gruppe: gleich.size, geplatzt: [], gestuerzt: [], weg: {}, geraeumt: false, ersetzt: null };
  if (gleich.size >= 3) {
    aus.geplatzt = [...gleich];
    for (const q of gleich.keys()) ((aus.weg[q] = feld[q]), (feld[q] = null));
    const oben = flute(
      feld,
      [0, 1, 2, 3, 4, 5, 6].filter((q) => feld[q]),
      () => true,
    );
    for (let q = 7; q < feld.length; q++) if (feld[q] && !oben.has(q)) ((aus.weg[q] = feld[q]), (feld[q] = null), aus.gestuerzt.push(q));
  }
  aus.geraeumt = !feld.some(Boolean);
  p.jetzt = p.danach;
  if (!aus.geraeumt) {
    if (!trifftEtwas(p, p.jetzt)) {
      const neu = ziehe(p, null);
      if (neu !== p.jetzt) ((aus.ersetzt = p.jetzt), (p.jetzt = neu));
    }
    p.danach = ziehe(p, p.jetzt);
  }
  return aus;
}
/** null = es geht weiter, „voll“ = die Blasen hängen bis vor die Kanone und kein Schuss findet mehr Platz */
export function vorbei(p) {
  if (!haengend(p)) return "geraeumt";
  if (p.verschossen >= p.schuesse) return "leer";
  return p.feld.slice(-7).some(Boolean) && !ziele(p.feld, p.reihen).size ? "voll" : null;
}
/** Warum blieb die Blase nur hängen? Vergleich mit der getroffenen Blase, sonst mit einer anderen Nachbarin.
 *  „woanders“: Die Zahl stimmt für eine Blase an einer anderen Stelle (`gleich`), nur gezielt wurde falsch. */
export function befund(p, zug, an) {
  if (zug.geplatzt.length) return { art: "geplatzt" };
  if (zug.gruppe === 2) return { art: "paar" };
  const um = nachbarn(zug.platz).filter((q) => p.feld[q]),
    n = p.feld[um.includes(an) ? an : um[0]];
  if (!n) return { art: "decke" };
  const gleich = p.feld.filter((b, q) => b && q !== zug.platz && b.wert === zug.blase.wert).map((b) => b.form);
  if (gleich.length) return { art: "woanders", nachbar: n.form, gleich: gleich.find((f) => f !== zug.blase.form) ?? gleich[0] };
  return { art: zug.blase.wert < n.wert ? "kleiner" : "groesser", nachbar: n.form };
}

// ---------- Löser ----------
/** Züge, die zu einer gleich großen Nachbarzahl führen (mit beiden Kugeln): [{ tausch, z, platz, winkel, wert }] */
export function sinnvolleZuege(p, fein = 90) {
  const aus = [];
  for (const [platz, { winkel }] of ziele(p.feld, p.reihen, fein)) {
    const werte = new Set();
    for (const n of nachbarn(platz)) if (p.feld[n]) werte.add(p.feld[n].wert);
    for (const wert of werte)
      for (const [tausch, kugel] of p.jetzt === p.danach
        ? [[false, p.jetzt]]
        : [
            [false, p.jetzt],
            [true, p.danach],
          ]) {
        const z = passend(kugel, wert, p.bis);
        if (z !== null) aus.push({ tausch, z, platz, winkel, wert });
      }
  }
  return aus;
}
export function ziehZug(p, zug) {
  if (zug.tausch) tausche(p);
  return schiesse(p, zug.z, zug.platz);
}
/** So viele Schüsse fehlen mindestens ungefähr: Gruppe ab zwei Blasen einer, einzelne zwei */
function schaetze(p) {
  const da = new Set();
  let n = 0;
  p.feld.forEach((b, q) => {
    if (!b || da.has(q)) return;
    const g = flute(p.feld, [q], (c) => c.wert === b.wert);
    for (const k of g.keys()) da.add(k);
    n += g.size > 1 ? 1 : 2;
  });
  return n;
}
/** Strahlsuche: kurze Folge von Zügen, die die Höhle räumt, oder null */
export function loese(partie, { strahl = 24, hoechstens: h = 26, fein = 90 } = {}) {
  let vorn = [{ p: kopie(partie), folge: [] }];
  for (let tiefe = 0; tiefe < h && vorn.length; tiefe++) {
    const neu = new Map();
    for (const k of vorn)
      for (const zug of sinnvolleZuege(k.p, fein)) {
        const p = kopie(k.p),
          e = ziehZug(p, zug),
          folge = [...k.folge, zug];
        if (e.geraeumt) return folge;
        const name = p.jetzt + "|" + p.danach + p.feld.map((b) => (b ? b.wert : 0)).join();
        if (!neu.has(name)) neu.set(name, { p, folge, note: schaetze(p) + haengend(p) * 0.12 });
      }
    vorn = [...neu.values()].sort((a, b) => a.note - b.note).slice(0, strahl);
  }
  return null;
}
/** Kind, das richtig erweitert, aber nur einen Schuss weit denkt: holt so viele wie möglich herunter.
 *  irgend: nimmt irgendeinen Treffer, bei dem etwas platzt. erlaubt(zug): lässt Züge weg */
export function gierig(p, w, { irgend = false, erlaubt = () => true } = {}) {
  const zuege = sinnvolleZuege(p).filter(erlaubt);
  let gut = [],
    best = -1;
  for (const zug of zuege) {
    const q = kopie(p),
      e = ziehZug(q, zug),
      n = irgend ? Math.sign(e.geplatzt.length) : e.geplatzt.length + e.gestuerzt.length;
    if (n > best) ((best = n), (gut = []));
    if (n === best) gut.push(zug);
  }
  return gut.length ? w.wahl(gut) : null;
}

// ---------- Erzeuger ----------
/** Zusammenhängende Flecken statt Rauschen: jede Zelle übernimmt oft den Wert eines Nachbarn. Alles hängt an der Decke. */
function wuerfleKarte(w, buchstaben, zeilen, klumpen) {
  const karte = [];
  for (let r = 0; r < zeilen; r++) {
    let z = "";
    for (let s = 0; s < breite(r); s++) {
      const um = nachbarn(r * 7 + s)
        .filter((n) => n < r * 7 + s)
        .map((n) => (n >= r * 7 ? z[n % 7] : karte[Math.floor(n / 7)][n % 7]))
        .filter((b) => b && b !== ".");
      const loch = r === zeilen - 1 && w.zahl() < 0.35,
        halt = r === 0 || nachbarn(r * 7 + s).some((n) => n < r * 7 && karte[r - 1][n % 7] !== ".");
      z += loch || !halt ? "." : um.length && w.zahl() < klumpen ? w.wahl(um) : w.wahl(buchstaben);
    }
    karte.push(z);
  }
  return karte;
}
/** Zufallslage aus einem Vorrat von Themen { werte, kanone, bis }: nur Höhlen, die der Löser räumt. `loesung` = Zahl seiner Schüsse. */
export function erzeuge(saat, themen, { zeilen = 5, reihen = 8, klumpen = 0.55, von = 6, bis = 11, reserve = 2 } = {}) {
  const w = wuerfel(saat);
  for (let i = 0; i < 60; i++) {
    const thema = w.wahl(themen),
      namen = w.mische(Object.keys(thema.werte)).slice(0, 5);
    const lage = {
      werte: thema.werte,
      kanone: thema.kanone,
      bis: thema.bis,
      karte: wuerfleKarte(w, namen, zeilen, klumpen),
      reihen,
      saat: w.ganz(1, 1e6),
      schuesse: 99,
    };
    const l = loese(neuePartie(lage), { strahl: 8, hoechstens: bis });
    if (l && l.length >= von) return { ...lage, loesung: l.length, schuesse: l.length + reserve };
  }
  throw new Error("keine Lage zur Saat " + saat);
}
