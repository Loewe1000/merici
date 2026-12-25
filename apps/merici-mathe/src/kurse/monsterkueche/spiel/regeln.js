// Spiellogik: Wer frisst welche Zahl? Ohne DOM und three.js.
// Eine Regel ist ein Text: "6" = teilbar durch 6, "3-9" = teilbar durch 3, aber nicht durch 9.
import { wuerfel } from "../../spielwerk/zufall.js";

/** So viele Portionen kostet ein falscher Tipp */
export const STRAFE = 3;
export const HAND = 5;

const teile = (regel) => regel.split("-").map(Number);
/** Frisst ein Monster mit dieser Regel die Zahl? */
export function passt(regel, zahl) {
  const [ja, nein] = teile(regel);
  return zahl % ja === 0 && !(nein && zahl % nein === 0);
}
/** „durch 3, aber nicht durch 9“ */
export function regelWort(regel) {
  const [ja, nein] = teile(regel);
  return nein ? `durch ${ja}, aber nicht durch ${nein}` : `durch ${ja}`;
}
export const zahlAus = (karten) => Number(karten.map((k) => k.z).join(""));

/** Regeln, die zu allem passen, was der Gast bisher gefressen und ausgespuckt hat */
export const moeglich = (gast, regeln) =>
  regeln.filter((r) => gast.gefressen.every((n) => passt(r, n)) && gast.ausgespuckt.every((n) => !passt(r, n)));
/** Wie moeglich, aber mit dem Wissen, dass jede Regel nur einmal vorkommt: Auch für die anderen Gäste muss eine Regel bleiben */
export function offen(p, gast) {
  const andere = p.gaeste.filter((g) => g !== gast).map((g) => (g.satt ? [g.regel] : moeglich(g, p.regeln)));
  const geht = (i, weg) => i === andere.length || andere[i].some((r) => !weg.includes(r) && geht(i + 1, [...weg, r]));
  return moeglich(gast, p.regeln).filter((r) => geht(0, [r]));
}

// ---------- Belege ----------
const ziffern = (n) => [...String(n)].map(Number);
const quer = (n) => ziffern(n).reduce((a, b) => a + b, 0);
const summe = (n) => `Quersumme ${ziffern(n).join(" + ")} = ${quer(n)}`;
/** Warum passt die Zahl zur Regel, warum nicht? Ein bis zwei kurze Sätze mit Schluss, der erste beginnt mit der Zahl. */
export function begruende(regel, n) {
  const [ja, nein] = teile(regel);
  if (!nein || n % ja) return einzeln(ja, n);
  if (n % nein === 0) return einzeln(nein, n, "auch ");
  if (regel === "5-10") return `${n} endet auf 5 und ist darum durch 5 teilbar, aber nicht durch 10.`;
  if (regel === "2-3") return `${n} ist gerade, und die ${summe(n)} ist nicht durch 3 teilbar.`;
  if (regel === "3-2") return `${n} ist ungerade, und die ${summe(n)} ist durch 3 teilbar.`;
  const rest = (kern) => `${kern} ist durch ${ja} teilbar, durch ${nein} nicht.`;
  if (ja === 2) return n < 100 ? rest(n) : `${n} endet auf ${String(n).slice(-2)}. ${rest(n % 100)}`; // für die 4 zählen die letzten zwei Ziffern
  return `${n} hat die ${summe(n)}. ${rest(quer(n))}`;
}
function einzeln(t, n, auch = "") {
  const geht = n % t === 0,
    durch = `${geht ? auch : "nicht "}durch ${t} teilbar.`;
  if (t === 2 || t === 5 || t === 10) return `${n} endet auf ${n % 10} und ist darum ${durch}`;
  if (t === 6) {
    if (n % 2) return `${n} ist ungerade und darum nicht durch 6 teilbar.`;
    if (geht) return `${n} ist gerade, und die ${summe(n)} ist durch 3 teilbar.`;
    return `${n} hat die ${summe(n)} und ist darum weder durch 3 noch durch 6 teilbar.`;
  }
  if (t === 4) {
    if (n < 100) return geht ? `${n} ist ${n / 4} · 4 und darum ${durch}` : `${n} ist ${durch}`;
    if (n % 100 === 0) return `${n} endet auf 00 und ist darum ${durch}`;
    return `${n} endet auf ${String(n).slice(-2)}, und ${n % 100} ist ${durch}`;
  }
  return auch && geht ? `${n} hat die ${summe(n)} und ist darum ${durch}` : `${n} hat die ${summe(n)}, und ${quer(n)} ist ${durch}`;
}

// ---------- Partie ----------
/**
 * Neue Kekse für die gebrauchten: gerade und ungerade Ziffern, nichts dreifach, höchstens eine 0. Gebacken wird so, dass sich möglichst
 * für jeden hungrigen Gast eine Zahl legen lässt, die seine möglichen Regeln trennt. Welche das ist, muss das Kind selbst finden.
 */
function backe(p) {
  const fehlt = p.hand.filter((k) => !k).length,
    fest = p.hand.filter(Boolean).map((k) => k.z),
    raetsel = p.gaeste.filter((g) => !g.satt).map((g) => [g, offen(p, g)]).filter(([, m]) => m.length > 1);
  let best = null;
  for (let v = 0; v < 250; v++) {
    const neu = Array.from({ length: fehlt }, () => p.w.ganz(0, 9)),
      alle = [...fest, ...neu],
      zahl = (f) => alle.filter(f).length;
    if (zahl((z) => z === 0) > 1 || alle.some((z) => zahl((y) => y === z) > 2)) continue;
    if (zahl((z) => z % 2) < 1 || zahl((z) => z && z % 2 === 0) < 1) continue;
    const zahlen = alleZuege({ stellen: p.stellen, hand: alle.map((z) => ({ z })) }).map(zahlAus),
      gut = raetsel.filter(([g, m]) =>
        zahlen.some((n) => !g.gefressen.includes(n) && !g.ausgespuckt.includes(n) && m.some((r) => passt(r, n)) && m.some((r) => !passt(r, n))),
      ).length;
    if (!best || gut > best.gut) best = { neu, gut };
    if (gut === raetsel.length) break;
  }
  p.hand = p.hand.map((k) => k ?? { id: p.nr++, z: best.neu.shift() });
}
/**
 * Neue Partie. Level: { gaeste: [Monster], regeln, portionen, stellen }. Andere Saat, andere Regeln und Kekse.
 * einstieg = die feste Lage für die Einführung (level.fest, level.hand)
 */
export function neuePartie(level, saat = 1, einstieg = false) {
  const w = wuerfel(saat * 7919 + 13),
    regeln = level.regelZahl ? waehleRegeln(level, w) : [...level.regeln],
    geheim = einstieg ? [...level.fest] : w.mische(regeln).slice(0, level.gaeste.length);
  const p = {
    regeln,
    stellen: level.stellen,
    portionen: level.portionen,
    start: level.portionen,
    nr: 0,
    hand: [],
    w,
    gaeste: level.gaeste.map((monster, i) => ({
      monster, regel: geheim[i], gefressen: [], ausgespuckt: [], gestrichen: [], widerlegt: [], satt: false,
    })),
  };
  p.hand = Array.from({ length: HAND }, (_, i) => (einstieg ? { id: p.nr++, z: level.hand[i] } : null));
  backe(p);
  return p;
}
/** Für den Zufall: regelZahl Regeln aus dem Vorrat, immer einfache und doppelte */
function waehleRegeln(level, w) {
  const doppelt = level.regeln.filter((r) => r.includes("-")),
    einfach = level.regeln.filter((r) => !r.includes("-")),
    n = Math.min(3, doppelt.length),
    wahl = new Set([...w.mische(doppelt).slice(0, n), ...w.mische(einfach).slice(0, level.regelZahl - n)]);
  return level.regeln.filter((r) => wahl.has(r));
}
export const alleSatt = (p) => p.gaeste.every((g) => g.satt);
/** Was spricht gegen diesen Wurf? null = geht */
export function hindernis(p, gast, karten) {
  if (!karten.length) return "leer";
  if (karten[0].z === 0) return "null";
  if (gast.satt) return "satt";
  if (karten.length < p.stellen) return "kurz";
  const n = zahlAus(karten);
  if (gast.gefressen.includes(n) || gast.ausgespuckt.includes(n)) return "doppelt";
  if (p.portionen < 1) return "alle";
  return null;
}
/** Wirft die Zahl ins Maul, füllt die Hand auf: { zahl, frisst } */
export function wirf(p, gast, karten) {
  if (hindernis(p, gast, karten)) return null;
  const zahl = zahlAus(karten),
    frisst = passt(gast.regel, zahl);
  p.portionen--;
  (frisst ? gast.gefressen : gast.ausgespuckt).push(zahl);
  p.hand = p.hand.map((k) => (karten.some((x) => x.id === k.id) ? null : k));
  backe(p);
  return { zahl, frisst };
}
/** Regel streichen oder zurückholen */
export function streiche(gast, regel) {
  const i = gast.gestrichen.indexOf(regel);
  if (i < 0) gast.gestrichen.push(regel);
  else gast.gestrichen.splice(i, 1);
}
/** Die eine Regel, die noch nicht gestrichen ist, sonst null */
export function letzteRegel(p, gast) {
  const l = p.regeln.filter((r) => !gast.gestrichen.includes(r));
  return l.length === 1 ? l[0] : null;
}
/** Kleinste Zahl mit so vielen Stellen, bei der Tipp und Regel verschieden antworten: leicht nachzurechnen */
export function gegenbeispiel(tipp, regel, bekannt = [], stellen = 3) {
  for (let n = 10 ** (stellen - 1); n < 10 ** stellen; n++) if (!bekannt.includes(n) && passt(tipp, n) !== passt(regel, n)) return n;
  return null;
}
/**
 * Tipp prüfen. Richtig: { richtig: true }. Falsch: { richtig: false, tipp, zahl, frisst, bekannt, hatte, aus }.
 * zahl widerlegt den Tipp: am liebsten eine, die schon auf dem Zettel steht (bekannt), sonst holt das Monster selbst eine.
 * hatte = Portionen vor dem Tipp. aus = danach ist keine Portion mehr da, verloren.
 */
export function tippe(p, gast, tipp) {
  if (tipp === gast.regel) {
    gast.satt = true;
    return { richtig: true };
  }
  const probiert = [...gast.gefressen, ...gast.ausgespuckt];
  let zahl = probiert.find((n) => passt(tipp, n) !== passt(gast.regel, n));
  const bekannt = zahl !== undefined;
  if (!bekannt) zahl = gegenbeispiel(tipp, gast.regel, probiert, p.stellen);
  const frisst = passt(gast.regel, zahl);
  if (!bekannt) (frisst ? gast.gefressen : gast.ausgespuckt).push(zahl);
  gast.widerlegt.push(tipp);
  const hatte = p.portionen;
  p.portionen = Math.max(0, p.portionen - STRAFE);
  return { richtig: false, tipp, zahl, frisst, bekannt, hatte, aus: hatte <= STRAFE };
}
/** Nach einem falschen Tipp wertet das Kind neu aus: Gestrichen bleibt nur, was widerlegt ist oder schon einem satten Gast gehört */
export function oeffne(p, gast) {
  const vergeben = p.gaeste.filter((g) => g.satt).map((g) => g.regel);
  gast.gestrichen = p.regeln.filter((r) => gast.widerlegt.includes(r) || (gast.gestrichen.includes(r) && vergeben.includes(r)));
}

// ---------- Mitspieler für Tests und Vorführung ----------
/** Alle Zahlen mit der richtigen Stellenzahl, die sich aus der Hand legen lassen: [Karten] */
export function alleZuege(p) {
  const aus = [],
    da = new Set();
  const lege = (karten) => {
    if (karten.length === p.stellen) {
      const s = karten.map((k) => k.z).join("");
      if (!da.has(s)) da.add(s), aus.push(karten);
    }
    if (karten.length < p.stellen) for (const k of p.hand) if (!karten.includes(k) && (karten.length || k.z)) lege([...karten, k]);
  };
  lege([]);
  return aus;
}
/** Bester Zug: { art: "tipp", gast, regel } oder { art: "wurf", gast, karten } mit der Zahl, die die Regeln am besten trennt */
export function denkzug(p) {
  let best = null;
  for (const gast of p.gaeste) {
    if (gast.satt) continue;
    const m = offen(p, gast);
    if (m.length === 1) return { art: "tipp", gast, regel: m[0] };
    if (p.portionen < 1) return { art: "tipp", gast, regel: m[0] };
    for (const karten of alleZuege(p)) {
      if (hindernis(p, gast, karten)) continue;
      const n = zahlAus(karten),
        ja = m.filter((r) => passt(r, n)).length,
        wert = Math.min(ja, m.length - ja) / m.length;
      if (!best || wert > best.wert) best = { art: "wurf", gast, karten, wert };
    }
  }
  return best;
}
/** Spielt zu Ende, zug(p, w) liefert Züge wie denkzug. Gewonnen? */
export function spieleZuEnde(p, zug, w) {
  for (let i = 0; i < 80 && !alleSatt(p); i++) {
    const z = zug(p, w);
    if (!z) return false;
    if (z.art === "wurf") {
      if (!wirf(p, z.gast, z.karten)) return false;
      continue;
    }
    const e = tippe(p, z.gast, z.regel);
    if (e.aus) return false;
    if (!e.richtig) oeffne(p, z.gast);
  }
  return alleSatt(p);
}
