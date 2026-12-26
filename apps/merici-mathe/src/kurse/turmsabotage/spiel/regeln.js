// Spielregeln ohne Bild: drei Paare von Türmen, jeder Turm ist eine Potenz mit zwei Kästchen (Grundzahl, Hochzahl).
import { wuerfel } from "../../spielwerk/zufall.js";
import { GRUND, HOCH, istBruch, istMinus, potenz, vergleiche, zahlVon } from "./potenz.js";

export const DU = 0;
export const MARDER = 1;
export const PAARE = 3;
export const KAESTEN = 12;
/** Nummer eines Kästchens: Paar 0 bis 2, wer (DU, MARDER), teil (GRUND, HOCH) */
export const kasten = (paar, wer, teil) => paar * 4 + wer * 2 + teil;
export const paarVon = (k) => k >> 2;
export const werVon = (k) => (k >> 1) & 1;
export const teilVon = (k) => k & 1;

/**
 * Wohin eine Karte darf. o.minus und o.bruch: "oben" (nur Hochzahl), "unten" (nur Grundzahl) oder nichts (beides).
 * 0 steht nie unten: 0 hoch 0 und 0 hoch −2 sind nicht festgelegt. Minus unten und Bruch oben gibt es nie im selben Level.
 */
export function passt(o, karte, teil) {
  if (karte === "0") return teil === HOCH;
  const regel = istMinus(karte) ? o.minus : istBruch(karte) ? o.bruch : null;
  return !regel || (regel === "oben") === (teil === HOCH);
}

/** Unendlicher Stapel: immer wieder der gemischte Satz Karten des Levels */
export function baueStapel(karten, saat) {
  const w = wuerfel(saat),
    da = [];
  return (i) => {
    while (da.length <= i) da.push(...w.mische(karten));
    return da[i];
  };
}

/** lage: { karten (Satz), saat, minus, bruch, anfang (Karten von Hand, liegen oben auf dem Stapel) } */
export function neuesSpiel(lage) {
  const rest = baueStapel(lage.karten, lage.saat),
    a = lage.anfang ?? [],
    stapel = (i) => (i < a.length ? a[i] : rest(i - a.length));
  return { o: lage, stapel, felder: Array(KAESTEN).fill(null), offen: [stapel(0), stapel(1), stapel(2)], zieh: 3, dran: DU, zuege: [] };
}
/** Alle Lagen eines festen Levels: die erste und die mit neuen Karten */
export const lagen = (level) => [level.lage, ...(level.weitere ?? []).map((saat) => ({ ...level.lage, saat }))];
export const naechste = (s) => s.stapel(s.zieh);
export const fertig = (s) => s.zuege.length === KAESTEN;
export const darf = (s, platz, k) => !fertig(s) && s.felder[k] === null && passt(s.o, s.offen[platz], teilVon(k));
export function zuegeVon(s) {
  const aus = [];
  for (let p = 0; p < 3; p++) if (s.offen.indexOf(s.offen[p]) === p) for (let k = 0; k < KAESTEN; k++) if (darf(s, p, k)) aus.push({ platz: p, k });
  return aus;
}
/** Neuer Stand nach dem Zug. tausch: Plätze, deren Karte in kein freies Kästchen mehr passte und ersetzt wurde */
export function ziehe(s, platz, k) {
  if (!darf(s, platz, k)) return null;
  const felder = [...s.felder],
    offen = [...s.offen],
    karte = offen[platz];
  let zieh = s.zieh;
  felder[k] = karte;
  offen[platz] = s.stapel(zieh++);
  const frei = [GRUND, HOCH].filter((t) => felder.some((f, i) => f === null && teilVon(i) === t)),
    geht = (c) => frei.some((t) => passt(s.o, c, t)),
    tausch = [];
  if (frei.length)
    offen.forEach((c, i) => {
      if (geht(c)) return;
      if (i !== platz) tausch.push(i); // die gerade nachgelegte Karte hat noch niemand gesehen
      while (!geht(offen[i])) offen[i] = s.stapel(zieh++);
    });
  return { o: s.o, stapel: s.stapel, felder, offen, zieh, dran: 1 - s.dran, zuege: [...s.zuege, { wer: s.dran, platz, k, karte }], tausch };
}

/** Wert des Turms oder null, solange ein Kästchen leer ist */
export function turm(felder, paar, wer) {
  const g = felder[kasten(paar, wer, GRUND)],
    h = felder[kasten(paar, wer, HOCH)];
  return g === null || h === null ? null : potenz(g, h);
}
/** je Paar: 1 du liegst vorn, −1 der Marder, 0 gleich, null noch offen */
export const paarStand = (felder) =>
  Array.from({ length: PAARE }, (_, p) => {
    const a = turm(felder, p, DU),
      b = turm(felder, p, MARDER);
    return a && b ? vergleiche(a, b) : null;
  });
export function stand(felder) {
  const p = paarStand(felder);
  return { du: p.filter((x) => x === 1).length, marder: p.filter((x) => x === -1).length, offen: p.filter((x) => x === null).length, paare: p };
}

// ---------- Aussichten: Was wird aus einem Turm, wenn die leeren Kästchen zufällig gefüllt werden? ----------
const aussichten = new WeakMap();
function buch(o) {
  if (!aussichten.has(o.karten)) aussichten.set(o.karten, new Map());
  const jeSatz = aussichten.get(o.karten),
    art = `${o.minus}|${o.bruch}`;
  if (!jeSatz.has(art)) jeSatz.set(art, new Map());
  return jeSatz.get(art);
}
/** Verteilung [[Wert, Wahrscheinlichkeit]]; f: eigene Potenz (für gedachte Kinder mit Fehlvorstellung) */
function verteilung(o, g, h, f) {
  const wahl = (c, teil) => (c !== null ? [c] : o.karten.filter((x) => passt(o, x, teil))),
    G = wahl(g, GRUND),
    H = wahl(h, HOCH),
    aus = new Map();
  for (const a of G) for (const b of H) {
    const w = +f(a, b).toPrecision(10);
    aus.set(w, (aus.get(w) ?? 0) + 1 / (G.length * H.length));
  }
  return [...aus];
}
const echt = (a, b) => potenz(a, b).w;
/** [gewonnen, gleich] für DU in einem Paar */
function paarAussicht(o, felder, p, f = echt) {
  const m = buch(o),
    vier = felder.slice(p * 4, p * 4 + 4),
    s = (f === echt ? "" : f.name + "!") + vier.join();
  if (!m.has(s)) {
    let sieg = 0,
      gleich = 0;
    const B = verteilung(o, vier[2], vier[3], f);
    for (const [a, pa] of verteilung(o, vier[0], vier[1], f)) for (const [b, pb] of B) if (a > b) sieg += pa * pb;
    else if (a === b) gleich += pa * pb;
    m.set(s, [sieg, gleich]);
  }
  return m.get(s);
}
/** Aussicht für DU auf ein einzelnes Paar, 0 bis 1 */
export const paarChance = (o, felder, p) => paarAussicht(o, felder, p).reduce((s, g) => s + g / 2);
/** Aussicht für DU von 0 bis 1: mehr Paare gewinnen zählt 1, gleich viele 0,3 */
export function aussicht(o, felder, f = echt) {
  let d = { 0: 1 };
  for (let p = 0; p < PAARE; p++) {
    const [s, g] = paarAussicht(o, felder, p, f),
      neu = {};
    for (const [k, w] of Object.entries(d)) for (const [u, x] of [[1, s], [0, g], [-1, 1 - s - g]]) neu[+k + u] = (neu[+k + u] ?? 0) + w * x;
    d = neu;
  }
  let sum = 0;
  for (const [k, w] of Object.entries(d)) sum += w * (+k > 0 ? 1 : +k === 0 ? 0.3 : 0);
  return sum;
}

/**
 * Alle Züge mit ihrer Aussicht für den, der dran ist, beste zuerst. tiefe 1: nur dieser Zug, 2: die beste Antwort mitbedacht.
 * Bekannt sind nur die offenen Karten und die nächste, genau wie für das Kind.
 */
export function bewerte(s, tiefe = 1, f = echt) {
  const ich = s.dran;
  return zuegeVon(s)
    .map((z) => {
      const n = ziehe(s, z.platz, z.k);
      let a;
      if (tiefe > 1 && !fertig(n)) {
        a = ich === DU ? Infinity : -Infinity;
        for (const y of zuegeVon(n)) {
          const felder = [...n.felder];
          felder[y.k] = n.offen[y.platz];
          const x = aussicht(s.o, felder, f);
          a = ich === DU ? Math.min(a, x) : Math.max(a, x);
        }
      } else a = aussicht(s.o, n.felder, f);
      return { ...z, karte: s.offen[z.platz], a: ich === DU ? a : 1 - a };
    })
    .sort((x, y) => y.a - x.a);
}

const mische = (text) => [...text].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7);
/**
 * Zug des Marders. klug: { tiefe, patzer }. patzer ist die Wahrscheinlichkeit für einen Zug, der ihm gerade so einfällt.
 * In derselben Lage zieht er immer gleich, damit sich ein zweiter Versuch lohnt.
 */
export function marderZug(s, klug) {
  const w = wuerfel(mische(s.felder.join() + s.offen.join()) ^ s.o.saat),
    alle = bewerte(s, klug.tiefe ?? 1);
  if (w.zahl() < (klug.patzer ?? 0)) return w.wahl(alle);
  return alle[0];
}
/** erwartete Zahl gewonnener Paare für DU, jedes Paar für sich betrachtet */
export const paarSumme = (o, felder) =>
  Array.from({ length: PAARE }, (_, p) => paarAussicht(o, felder, p)).reduce((sum, [a, g]) => sum + a + g / 2, 0);

// ---------- Muster, Rückblick, Zufall ----------
const besser = (felder) => {
  const t = stand(felder);
  return t.du > t.marder;
};
const ARTEN = [
  (s) => bewerte(s, 1)[0],
  (s) =>
    bewerte(s, 1).reduce((a, b) => (summe(s, b) > summe(s, a) + 1e-9 ? b : a)),
  (s) => bewerte(s, 2)[0],
];
const summe = (s, z) => paarSumme(s.o, ziehe(s, z.platz, z.k).felder);
/** Spielt ab s gegen den Marder zu Ende. art: Funktion Stand → Zug für DU. Liefert den Endstand */
export function spieleAus(s, klug, art) {
  while (!fertig(s)) {
    const z = s.dran === DU ? art(s) : marderZug(s, klug);
    s = ziehe(s, z.platz, z.k);
  }
  return s;
}
/** Eine gewonnene Partie ab s (Endstand) oder null. Probiert erst gute Spielweisen, dann Abweichungen davon */
export function musterspiel(s, klug, versuche = 60) {
  for (const art of ARTEN) {
    const e = spieleAus(s, klug, art);
    if (besser(e.felder)) return e;
  }
  for (let i = 1; i <= versuche; i++) {
    const w = wuerfel(i * 7919),
      e = spieleAus(s, klug, (x) => {
        const l = bewerte(x, 1);
        return w.zahl() < 0.5 ? l[0] : w.wahl(l.slice(0, 8));
      });
    if (besser(e.felder)) return e;
  }
  return null;
}
/** Kann DU überhaupt noch gewinnen, egal welche Karten kommen? */
export function nochMoeglich(s) {
  let plus = 0;
  for (let p = 0; p < PAARE; p++) {
    const [g, u] = paarAussicht(s.o, s.felder, p);
    plus += g > 0 ? 1 : g + u > 1e-9 ? 0 : -1;
  }
  return plus > 0;
}
const DEUTLICH = 0.05; // ab diesem Unterschied der Aussichten ist ein Zug deutlich schlechter
/**
 * Was wäre am Ende anders, läge im Kästchen des Zugs b dessen Karte? { k, war, waere, gekippt }, war und waere: [Grundzahl, Hochzahl].
 * gekippt: Das Paar wäre dann besser für DU ausgegangen. null, wenn der Turm dadurch nicht besser für DU würde.
 */
function vergleichMit(ende, b) {
  const i = b.k >> 1,
    war = ende.slice(i * 2, i * 2 + 2),
    waere = [...war];
  waere[teilVon(b.k)] = b.karte;
  const [alt, neu, gegen] = [potenz(...war), potenz(...waere), turm(ende, i >> 1, 1 - (i & 1))],
    fuerDu = werVon(b.k) === DU ? 1 : -1;
  if (vergleiche(neu, alt) !== fuerDu) return null;
  return { k: b.k, war, waere, gegen: [vergleiche(alt, gegen), vergleiche(neu, gegen)], gekippt: vergleiche(neu, gegen) !== vergleiche(alt, gegen) };
}
/**
 * Rückblick auf eine nicht gewonnene Partie: der eigene Zug, der die Aussicht am meisten verschlechtert hat und an dessen Stelle ein besserer
 * noch zum Sieg geführt hätte. Ein fast so teurer Zug geht vor, wenn sich an ihm der Grund klarer zeigen lässt.
 * verlauf: Stand vor jedem Zug und am Ende.
 * Liefert { nr (1 bis 6), zug, verlust, statt: { karte, k }, grund (vergleichMit) } oder null, wenn kein Zug deutlich schlechter war als der beste.
 */
export function groessterFehler(verlauf, klug) {
  const ende = verlauf.at(-1),
    zuege = verlauf
      .filter((s) => s.dran === DU && !fertig(s))
      .map((s, i) => {
        const zug = ende.zuege[i * 2],
          alle = bewerte(s, 1),
          a = alle.find((z) => z.k === zug.k && z.karte === zug.karte).a;
        return { s, nr: i + 1, zug, alle, a, verlust: alle[0].a - a };
      })
      .filter((x) => x.verlust >= DEUTLICH)
      .sort((x, y) => y.verlust - x.verlust);
  let erster = null;
  for (const { s, nr, zug, alle, a, verlust } of zuege) {
    if (erster && verlust < 0.7 * erster.verlust) break;
    const gut = alle
      .filter((z) => z.a >= a + Math.max(DEUTLICH, verlust / 2))
      .map((z) => ({ z, grund: vergleichMit(ende.felder, z) }))
      .map((x) => ({ ...x, klar: !!x.grund && (x.grund.gekippt || x.z.k === zug.k) }))
      .map((x) => ({ ...x, rang: x.grund ? 1 + 3 * x.klar + (x.z.k === zug.k) + (s.felder[x.z.k ^ 1] !== null) : 0 }))
      .sort((x, y) => y.rang - x.rang)
      .slice(0, 9);
    for (const { z, grund, klar } of gut) {
      if (!besser(spieleAus(ziehe(s, z.platz, z.k), klug, ARTEN[0]).felder)) continue;
      const fund = { nr, zug, verlust, statt: { karte: z.karte, k: z.k }, grund };
      if (klar) return fund;
      erster ??= fund;
      break;
    }
  }
  return erster;
}
/** Lage für das Zufallslevel: Karten aus arten, und die Partie ist sicher zu gewinnen */
export function neueLage(saat, arten, klug) {
  const w = wuerfel(saat),
    art = w.wahl(arten);
  for (let i = 0; ; i++) {
    const lage = { ...art, saat: w.ganz(1, 2 ** 30) };
    if (i > 30 || besser(spieleAus(neuesSpiel(lage), klug, ARTEN[0]).felder)) return lage;
  }
}
