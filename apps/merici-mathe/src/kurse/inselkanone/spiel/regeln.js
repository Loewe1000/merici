// Regeln der Inselkanone und die Spielweisen der Piratin. Kein DOM, kein three.js.
//
// Eine Legung ist { platz: [Ziffern oder null], weg: Ziffer oder null }. Platz 0 ist die größte Stelle.
// Ort platz.length heißt „für den Hai“. Bei n Kisten kommen n + 1 Karten, der Zahlenstrahl geht von 0 bis 10 hoch n.
import { wuerfel } from "../../spielwerk/zufall.js";

/** So viele gewonnene Schüsse braucht eine Partie */
export const SIEGE = 2;
export const NAMEN = ["E", "Z", "H", "T", "ZT", "HT", "M"];
export const WORTE = ["Einern", "Zehnern", "Hundertern", "Tausendern", "Zehntausendern", "Hunderttausendern", "Millionen"];
/** Stellenname für Kiste i von n */
export const name = (i, n) => NAMEN[n - 1 - i];
/** „bei den Tausendern“ oder „beim Hai“ */
export const bei = (i, n) => (i === n ? "beim Hai" : `bei den ${WORTE[n - 1 - i]}`);
const wertigkeit = (i, n) => 10 ** (n - 1 - i);

export const leer = (n) => ({ platz: Array(n).fill(null), weg: null });
export const inhalt = (l, i) => (i === l.platz.length ? l.weg : l.platz[i]);
export const frei = (l) => [...l.platz.keys(), l.platz.length].filter((i) => inhalt(l, i) === null);
/** Neue Legung oder null, wenn dort schon etwas liegt */
export function lege(l, ort, ziffer) {
  if (!frei(l).includes(ort)) return null;
  const neu = { platz: [...l.platz], weg: l.weg };
  if (ort === l.platz.length) neu.weg = ziffer;
  else neu.platz[ort] = ziffer;
  return neu;
}
export const zahlVon = (l) => l.platz.reduce((s, z) => s * 10 + (z ?? 0), 0);
export const abstand = (l, ziel) => Math.abs(zahlVon(l) - ziel);

/** Kleinste und größte Zahl, die noch möglich ist. rest = Ziffern, die noch kommen können. */
export function bereich(l, rest) {
  const auf = [...rest].sort((a, b) => a - b),
    ab = [...auf].reverse(),
    fuelle = (vorrat) => {
      let k = 0;
      return zahlVon({ platz: l.platz.map((z) => z ?? vorrat[k++] ?? 0) });
    };
  return [fuelle(auf), fuelle(ab)];
}

export const mische = (zufall) => {
  const s = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = 9; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [s[i], s[j]] = [s[j], s[i]];
  }
  return s;
};
/** 1: die erste Legung liegt näher am Schiff, -1: die zweite, 0: gleich weit */
export const wertung = (ich, sie, ziel) => Math.sign(abstand(sie, ziel) - abstand(ich, ziel));

/** Ist vorn alles entschieden? Dann dürfen die letzten Karten schnell gehen (höchstens drei Kisten, keine davon unter den ersten zwei). */
export const nurNochHinten = (l) => {
  const f = frei(l).filter((i) => i < l.platz.length);
  return f.length <= 3 && !f.includes(0) && !f.includes(1);
};

/** Welcher Tausch von zwei Karten hätte am meisten geholfen? { a, b, x, y, d } (Orte, Ziffern darin, neuer Abstand) oder null */
export function besterTausch(l, ziel, darf = () => true) {
  const n = l.platz.length;
  let best = null;
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b <= n; b++) {
      const platz = [...l.platz],
        x = platz[a],
        y = inhalt(l, b);
      if (!darf(x, y)) continue;
      platz[a] = y;
      if (b < n) platz[b] = x;
      const d = abstand({ platz }, ziel);
      if (d < (best?.d ?? abstand(l, ziel))) best = { a, b, x, y, d };
    }
  return best;
}
/** Beste Legung dieser Karten: { d (kleinster möglicher Abstand), orte (Ort je Karte) } */
export function besteLegung(ziffern, ziel, n) {
  let best = { d: Infinity, wahl: [] };
  const geh = (zahl, wahl, offen) => {
    const k = wahl.length;
    if (k === n) {
      const d = Math.abs(zahl - ziel);
      if (d < best.d) best = { d, wahl };
      return;
    }
    const e = 10 ** (n - k);
    if (zahl * e - ziel >= best.d || ziel - (zahl + 1) * e >= best.d) return; // von hier aus wird es nicht mehr besser
    for (const i of offen)
      geh(
        zahl * 10 + ziffern[i],
        [...wahl, i],
        offen.filter((q) => q !== i),
      );
  };
  geh(0, [], [...ziffern.keys()]);
  return { d: best.d, orte: ziffern.map((_, i) => (best.wahl.includes(i) ? best.wahl.indexOf(i) : n)) };
}

/**
 * Woran lag es? Nennt nur, was das Kind beim Legen schon wissen konnte:
 * { art: "nah", best }      kaum besser möglich
 * { art: "tausch", ... }    die bessere Karte kam zuerst. ihr = Abstand der Piratin
 * { art: "stelle", i, z, d, ueber, zuletzt, hinten }  diese Ziffer allein macht d Abstand (ueber: mehr als d, sonst mindestens d)
 * { art: "moeglich", best } keins davon
 */
export function ursache(l, andere, karten, ziel) {
  const n = l.platz.length,
    hand = karten.slice(0, n + 1),
    wann = (z) => hand.indexOf(z),
    d = abstand(l, ziel),
    best = besteLegung(hand, ziel, n).d;
  if (d <= best * 1.25) return { art: "nah", best };
  const t = besterTausch(l, ziel, (x, y) => wann(y) < wann(x));
  if (t && t.d <= d * 0.7) return { art: "tausch", ...t, ihr: abstand(andere, ziel) };
  let davor = 0;
  for (let i = 0; i < n; i++) {
    const w = wertigkeit(i, n),
      z = l.platz[i];
    davor += z * w;
    const ueber = ziel > davor,
      fehlt = ueber ? ziel - davor - w : davor - ziel;
    if (fehlt >= d / 2) {
      const k = wann(z),
        spaeter = [...l.platz.slice(i + 1), l.weg].some((q) => wann(q) > k);
      return { art: "stelle", i, z, d: fehlt, ueber, zuletzt: k === n, hinten: spaeter };
    }
  }
  return { art: "moeglich", best };
}

// ---------- Spielweisen: (legung, ziffer, rest, ziel, zufall, andere) -> Ort ----------

export const zufaellig = (l, _z, _rest, _ziel, zufall) => {
  const f = frei(l);
  return f[Math.floor(zufall() * f.length)];
};
/** immer die vorderste freie Kiste */
export const derReiheNach = (l) => frei(l)[0];
/** Nur Ähnlichkeit: dorthin, wo die Zahl des Schiffs die ähnlichste Ziffer hat, egal wie viel die Stelle wert ist */
export function aehnlich(l, z, _rest, ziel, _zufall, _andere, verguckt = () => 0) {
  const n = l.platz.length;
  let ort = n,
    best = 99;
  for (const i of frei(l)) {
    if (i === n) continue;
    const d = Math.abs((Math.floor(ziel / wertigkeit(i, n)) % 10) - z) + verguckt();
    if (d < best) ((best = d), (ort = i));
  }
  return best >= 4 && l.weg === null ? n : ort;
}

/** Wie gut passt z in Kiste i, wenn davor schon „davor“ steht? 0 ist genau richtig. */
export const guete = (z, i, n, davor, ziel) => Math.abs(davor + (z + 0.5) * wertigkeit(i, n) - ziel) / wertigkeit(i, n);
function chanceBesser(z, i, n, davor, rest, zuege, ziel) {
  const g = guete(z, i, n, davor, ziel),
    m = rest.length,
    besser = rest.filter((r) => guete(r, i, n, davor, ziel) < g - 1e-9).length;
  let keine = 1;
  for (let k = 0; k < Math.min(zuege, m); k++) keine *= Math.max(0, m - besser - k) / (m - k);
  return 1 - keine;
}
/** Vorn legen, wenn wohl nichts Besseres mehr kommt, sonst hinten ablegen: dort schadet es kaum. */
export function faustregel(l, z, rest, ziel, _zufall, _andere, mut = 0.3) {
  const n = l.platz.length,
    f = frei(l);
  if (f.length === 1) return f[0];
  let davor = 0;
  for (let i = 0; i < Math.min(3, n - 1); i++) {
    if (l.platz[i] !== null) {
      davor += l.platz[i] * wertigkeit(i, n);
      continue;
    }
    const offen = f.some((k) => k > i && k < Math.min(3, n - 1)) ? 1 : 0; // eine weitere wichtige Kiste wartet auch noch
    if (chanceBesser(z, i, n, davor, rest, f.length - 1 - offen, ziel) <= (i === 0 ? mut : mut * 0.8)) return i;
    const wunsch = rest.reduce((b, r) => (guete(r, i, n, davor, ziel) < guete(b, i, n, davor, ziel) ? r : b), rest[0]);
    davor += wunsch * wertigkeit(i, n);
  }
  const hinten = [n - 1, n - 2, n, ...Array.from({ length: n - 2 }, (_, k) => n - 3 - k)];
  return hinten.find((i) => f.includes(i));
}

const ziehe = (rest, m, zufall) => {
  const s = [...rest];
  for (let i = 0; i < m; i++) {
    const j = i + Math.floor(zufall() * (s.length - i));
    [s[i], s[j]] = [s[j], s[i]];
  }
  return s;
};
const zuEnde = (l, folge, m, ziel) => {
  for (let k = 0; k < m; k++) l = lege(l, faustregel(l, folge[k], folge.slice(k + 1), ziel), folge[k]);
  return l;
};
/**
 * Bewertet jeden freien Ort: Rest zufällig ziehen, beide Seiten nach Faustregel zu Ende legen lassen, Siege zählen.
 * → [{ ort, wert, chance (Anteil der Proben, in denen die andere nicht näher liegt) }], der beste zuerst
 */
export function bewerte(l, z, rest, ziel, zufall, andere, proben = 50) {
  const orte = frei(l),
    m = orte.length - 1,
    wert = orte.map(() => 0),
    offen = orte.map(() => 0),
    g = andere ?? l,
    weit = 10 ** l.platz.length * 0.15;
  for (let p = 0; p < proben; p++) {
    const folge = ziehe(rest, m, zufall),
      b = zuEnde(lege(g, faustregel(g, z, rest, ziel), z), folge, m, ziel);
    orte.forEach((ort, i) => {
      const a = zuEnde(lege(l, ort, z), folge, m, ziel);
      const w = wertung(a, b, ziel);
      if (w >= 0) offen[i]++;
      wert[i] += (w - abstand(a, ziel) / weit) / proben;
    });
  }
  return orte.map((ort, i) => ({ ort, wert: wert[i], chance: offen[i] / proben })).sort((a, b) => b.wert - a.wert);
}
export const vorausschauend = (l, z, rest, ziel, zufall, andere) =>
  frei(l).length === 1 ? frei(l)[0] : bewerte(l, z, rest, ziel, zufall, andere)[0].ort;

/** Wie die Piratin spielt: 1 nach Ähnlichkeit, 2 meist nach Faustregel, 3 rechnet dazu jeden fünften Zug voraus */
export const GEGNERIN = {
  1: (l, z, rest, ziel, zufall) =>
    zufall() < 0.1 ? zufaellig(l, z, rest, ziel, zufall) : aehnlich(l, z, rest, ziel, zufall, null, () => 2.2 * zufall()),
  2: (l, z, rest, ziel, zufall) => (zufall() < 0.25 ? aehnlich(l, z, rest, ziel) : faustregel(l, z, rest, ziel, zufall, null, 0.2 + 0.25 * zufall())),
  3: (l, z, rest, ziel, zufall, andere) =>
    zufall() < 0.2 ? vorausschauend(l, z, rest, ziel, zufall, andere) : GEGNERIN[2](l, z, rest, ziel, zufall),
};

/** Spielweise zur Angabe im Level, auch dazwischen: 1.75 spielt drei von vier Zügen wie 2 und einen wie 1 */
export function spielweise(staerke) {
  const unten = Math.floor(staerke),
    mehr = staerke - unten;
  if (!mehr) return GEGNERIN[unten];
  return (l, z, rest, ziel, zufall, andere) => GEGNERIN[unten + (zufall() < mehr ? 1 : 0)](l, z, rest, ziel, zufall, andere);
}

// ---------- Partie ----------

/**
 * Lagen einer Partie: { ziel, karten } je Schuss. Feste Level haben feste Schiffslagen (level.ziele, in Prozent des Strahls),
 * die Kartenfolge hängt nur an der Saat. nr = Schuss ab 0.
 */
export function lage(level, saat, nr) {
  const w = wuerfel(saat * 31 + nr * 1009),
    ende = 10 ** level.stellen;
  let p = level.ziele?.[nr % level.ziele.length];
  if (p === undefined)
    do p = w.ganz(4, 96);
    while (p % 10 === 0);
  return { ziel: Math.round((p / 100) * ende), karten: mische(w.zahl) };
}
/** Zufallslevel: wechselnder Strahl, wenige Bojen beschriftet, Schiff ohne Zahl */
export function zufallslevel(level, saat) {
  const w = wuerfel(saat),
    a = w.ganz(1, 7);
  return {
    ...level,
    stellen: w.ganz(4, 7),
    gegnerin: w.ganz(2, 3),
    schilder: w.wahl([
      [0, 5, 10],
      [0, 10],
      [a, a + 2],
      [a + 1, a + 2],
      [0, 2],
    ]),
  };
}
/** Eine Partie ohne Bild, für Tests und Messungen. ich und sie: Spielweisen */
export function spiele(level, saat, ich, sie = spielweise(level.gegnerin)) {
  const zufall = wuerfel(saat ^ 0x5bd1e995).zahl;
  let a = 0,
    b = 0,
    nr = 0,
    gleich = 0;
  while (a < SIEGE && b < SIEGE && nr < 60) {
    const { ziel, karten } = lage(level, saat, nr++);
    let i = leer(level.stellen),
      s = i;
    for (let k = 0; k <= level.stellen; k++) {
      const z = karten[k],
        rest = karten.slice(k + 1),
        o = ich(i, z, rest, ziel, zufall, s),
        q = sie(s, z, rest, ziel, zufall, i);
      i = lege(i, o, z);
      s = lege(s, q, z);
    }
    const w = wertung(i, s, ziel);
    if (w > 0) a++;
    else if (w < 0) b++;
    else gleich++;
  }
  return { sieg: a > b, a, b, schuesse: nr, gleich };
}
