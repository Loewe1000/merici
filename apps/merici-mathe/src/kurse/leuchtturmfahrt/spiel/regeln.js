// Regeln der Leuchtturmfahrt, ohne DOM und three.js. Längen in Kästchen, Punkte [x, y] auf Gitterpunkten, y nach oben.

export const FELD = { b: 11, h: 7 };
/** Rand des Wassers, bis dort fährt das Boot */
export const RAND = 0.6;
/** Gefangen wird nur, was genau auf dem Weg liegt. Auf dem Gitter liegt jede andere Flasche mindestens 1/26 daneben */
export const FANG = 0.03;
/** So nah am Mittelpunkt läuft das Boot auf Land */
export const LAND = 0.62;

/** Kürzer darf die Kette nicht sein, sonst hängt das Boot am Ufer der eigenen Insel */
export const KURZ = 1.3;

const EPS = 1e-9;
export const abstand = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const quadrat = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
const punkt = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t];
export const gleich = (p, q) => p[0] === q[0] && p[1] === q[1];
/** Im Hafen, unten links, liegt das Boot */
export const HAFEN = [-RAND, -RAND];

/** Teil der Geraden p + t·d im Feld: [t0, t1] oder null */
function imFeld(p, d) {
  let a = -1e9,
    b = 1e9;
  for (const [i, lang] of [[0, FELD.b], [1, FELD.h]]) {
    const u = -RAND,
      o = lang + RAND;
    if (Math.abs(d[i]) < EPS) {
      if (p[i] < u || p[i] > o) return null;
      continue;
    }
    const x = (u - p[i]) / d[i],
      y = (o - p[i]) / d[i];
    a = Math.max(a, Math.min(x, y));
    b = Math.min(b, Math.max(x, y));
  }
  return b - a > EPS ? [a, b] : null;
}
/** Gerade, auf der alle Punkte von A und B gleich weit weg sind: Mitte und Richtung (Länge 1) */
export function mittelsenkrechte(A, B) {
  const l = abstand(A, B);
  return { p: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], d: [-(B[1] - A[1]) / l, (B[0] - A[0]) / l] };
}
/** Stück der Mittelsenkrechten von A und B im Feld, auf dem C nicht näher ist: [von, bis, gabelt] mit bis an der Gabelung */
function stueck(A, B, C) {
  const { p, d } = mittelsenkrechte(A, B),
    f = imFeld(p, d);
  if (!f) return null;
  if (!C) return { von: punkt(p, d, f[0]), bis: punkt(p, d, f[1]), gabelt: false };
  // |PC|² − |PA|² ist entlang der Geraden linear: a + t·m
  const a = quadrat(p, C) - quadrat(p, A),
    m = quadrat(punkt(p, d, 1), C) - quadrat(punkt(p, d, 1), A) - a;
  if (Math.abs(m) < EPS) return a >= 0 ? { von: punkt(p, d, f[0]), bis: punkt(p, d, f[1]), gabelt: false } : null;
  const t = -a / m, // dort ist auch C gleich nah
    aussen = m > 0 ? f[1] : f[0];
  if (m > 0 ? t >= f[1] - EPS : t <= f[0] + EPS) return null;
  const innen = m > 0 ? Math.max(t, f[0]) : Math.min(t, f[1]);
  return { von: punkt(p, d, aussen), bis: punkt(p, d, innen), gabelt: innen === t };
}

/** Entlang der Strecke von → bis: bis zum ersten Land, mit allen Flaschen darauf. frei = Flaschen, die noch da sind (Nummern) */
function strecke(lage, von, bis, frei, hindernisse = [...lage.inseln, ...lage.felsen]) {
  const l = abstand(von, bis),
    d = l < EPS ? [1, 0] : [(bis[0] - von[0]) / l, (bis[1] - von[1]) / l],
    lage2 = (q) => ({ t: (q[0] - von[0]) * d[0] + (q[1] - von[1]) * d[1], quer: Math.abs((q[0] - von[0]) * d[1] - (q[1] - von[1]) * d[0]) });
  let ende = l,
    land = null;
  for (const q of hindernisse) {
    const { t, quer } = lage2(q);
    if (quer >= LAND - EPS) continue;
    const s = t - Math.sqrt(LAND ** 2 - quer ** 2);
    if (s < ende && t + LAND > 0) (ende = Math.max(0, s)), (land = q);
  }
  const fang = [];
  for (const i of frei) {
    const { t, quer } = lage2(lage.flaschen[i]);
    if (quer <= FANG + EPS && t >= -FANG && t <= ende + EPS + (land ? 0 : FANG)) fang.push({ i, t: Math.max(0, Math.min(ende, t)) });
  }
  fang.sort((a, b) => a.t - b.t);
  return { von, bis: punkt(von, d, ende), ganz: bis, fang, land };
}

/** Wie der Weg ohne Land verläuft: { erstes: { von, bis }, zweige: [{ von, bis, paar }] } oder null, wenn dort kein Weg ist */
function wege(lage, tuerme) {
  const [A, B, C] = tuerme.map((i) => lage.inseln[i]),
    s = stueck(A, B, C);
  if (!s) return null;
  // Zu zweit vom Hafen her, zu dritt immer von außen zur Gabelung
  if (!s.gabelt && abstand(s.bis, HAFEN) < abstand(s.von, HAFEN) - 1e-6) [s.von, s.bis] = [s.bis, s.von];
  const zweige = !s.gabelt ? [] : [[0, 2, B], [1, 2, A]].map(([a, c, dritter]) => {
    const x = stueck(lage.inseln[tuerme[a]], C, dritter);
    return x && { von: s.bis, bis: x.von, paar: [a, c] };
  }).filter(Boolean);
  return { erstes: s, zweige };
}
/**
 * Fahrt zwischen Türmen: Türme sind Nummern von Inseln, der erste und der zweite geben den Anfang vor.
 * → { teile: [{ von, bis, ganz, fang: [{ i, t }], land, paar }], gabel: { ort, wahl: [teil, teil] } | null } oder null, wenn dort kein Weg ist
 */
export function fahrt(lage, tuerme, frei = lage.flaschen.map((_, i) => i)) {
  const x = wege(lage, tuerme);
  if (!x) return null;
  const erstes = { ...strecke(lage, x.erstes.von, x.erstes.bis, frei), paar: [0, 1] };
  if (!x.zweige.length || erstes.land) return { teile: [erstes], gabel: null };
  const weg = erstes.fang.map((f) => f.i),
    rest = frei.filter((i) => !weg.includes(i));
  return { teile: [erstes], gabel: { ort: x.erstes.bis, wahl: x.zweige.map((z) => ({ ...strecke(lage, z.von, z.bis, rest), paar: z.paar })) } };
}
/** Gefangene Flaschen einer Fahrt, wenn an der Gabelung Zweig k genommen wird */
export const beute = (f, k = 0) => [...f.teile, ...(f.gabel ? [f.gabel.wahl[k]] : [])].flatMap((t) => t.fang.map((x) => x.i));

/**
 * Fahrt an der Kette um den Turm auf Insel `turm`, Start bei p. Erst links herum, an Land oder Rand zurück und andersherum.
 * → { mitte, r, start (Winkel), links, rechts (Bogenmaß, wie weit), rund, fang: [{ i, w (Winkel vom Start aus) }] }
 */
export function kette(lage, turm, p, frei = lage.flaschen.map((_, i) => i)) {
  const M = lage.inseln[turm],
    r = abstand(M, p),
    start = Math.atan2(p[1] - M[1], p[0] - M[0]);
  if (r < KURZ) return null;
  // gesperrte Bögen: Mitte und halbe Weite, vom Start aus gemessen
  const zu = [];
  for (const q of [...lage.inseln.filter((x) => x !== M), ...lage.felsen]) {
    const l = abstand(M, q);
    if (Math.abs(l - r) < LAND - EPS) zu.push([Math.atan2(q[1] - M[1], q[0] - M[0]), Math.acos((r * r + l * l - LAND * LAND) / (2 * r * l))]);
  }
  for (const [weit, w] of [[FELD.b + RAND - M[0], 0], [FELD.h + RAND - M[1], Math.PI / 2], [M[0] + RAND, Math.PI], [M[1] + RAND, -Math.PI / 2]])
    if (weit < r) zu.push([w, Math.acos(weit / r)]);
  const voll = 2 * Math.PI,
    rest = (w) => ((w % voll) + voll) % voll;
  if (zu.some(([w, h]) => Math.min(rest(w - start), rest(start - w)) < h - EPS)) return null; // dort liegt kein Wasser
  const rund = !zu.length,
    links = rund ? voll : Math.min(...zu.map(([w, h]) => rest(w - h - start))),
    rechts = rund ? 0 : Math.min(...zu.map(([w, h]) => rest(start - w - h))),
    fang = [];
  for (const i of frei) {
    const q = lage.flaschen[i];
    if (Math.abs(abstand(M, q) - r) > FANG + EPS) continue;
    let w = rest(Math.atan2(q[1] - M[1], q[0] - M[0]) - start);
    if (w > voll - 1e-6) w = 0;
    const spiel = FANG / r;
    if (w <= links + (rund ? 0 : spiel)) fang.push({ i, w: Math.min(w, links) });
    else if (voll - w <= rechts + spiel) fang.push({ i, w: Math.max(w - voll, -rechts) });
  }
  fang.sort((a, b) => (a.w < 0) - (b.w < 0) || Math.abs(a.w) - Math.abs(b.w));
  return { mitte: M, r, start, links, rechts, rund, fang };
}

// ---------- Alle Möglichkeiten, Bestwert
const ketten = new WeakMap(); // je Lage nur einmal rechnen
/** Alle Kettenfahrten mit wenigstens einer Flasche: { turm, p, fang }, gleiche nur einmal */
function alleKetten(lage) {
  if (!ketten.has(lage)) {
    const da = [];
    lage.inseln.forEach((_, turm) => lage.flaschen.forEach((p, i) => {
      if (da.some((k) => k.turm === turm && k.fang.includes(i))) return; // von jeder Flasche eines Bogens aus holt man dieselben
      const fang = kette(lage, turm, p)?.fang.map((f) => f.i);
      if (fang?.length) da.push({ turm, p, fang });
    }));
    ketten.set(lage, da);
  }
  return ketten.get(lage);
}
/** Alle Aufstellungen für eine Fahrt: { art, tuerme, zweig | p, fang }. vorher: Türme der letzten Fahrt */
export function zuege(lage, plan, frei, vorher = null) {
  if (plan.art === "kette") {
    const da = new Set(frei);
    return alleKetten(lage).map((k) => ({ art: "kette", tuerme: [k.turm], p: k.p,
      fang: k.fang.filter((i) => da.has(i)) })).filter((k) => k.fang.length);
  }
  const aus = [],
    n = lage.inseln.length;
  const dazu = (tuerme) => {
    if (vorher && plan.umsetzen && tuerme.filter((t) => vorher.includes(t)).length !== tuerme.length - 1) return;
    const f = fahrt(lage, tuerme, frei);
    if (!f) return;
    if (!f.gabel) return aus.push({ art: "tuerme", tuerme, zweig: 0, fang: beute(f) });
    f.gabel.wahl.forEach((_, k) => aus.push({ art: "tuerme", tuerme, zweig: k, fang: beute(f, k) }));
  };
  const fest = plan.fest ?? [],
    [r, g] = fest; // feste Türme stehen vorn, sonst ist die Reihenfolge der ersten beiden gleichgültig
  for (let a = r ?? 0; a <= (r ?? n - 1); a++) for (let b = g ?? (fest.length ? 0 : a + 1); b <= (g ?? n - 1); b++) {
    if (a === b) continue;
    if (plan.tuerme === 2) dazu([a, b]);
    else for (let c = 0; c < n; c++) if (c !== a && c !== b) dazu([a, b, c]);
  }
  return aus;
}
/** Meiste Flaschen an der Kette, schneller als bestes */
export const besteKette = (lage, frei) => alleKetten(lage).reduce((b, k) => Math.max(b, k.fang.reduce((n, i) => n + frei.includes(i), 0)), 0);
/** Bestwert ab der Fahrt nr: { wert, zuege } */
export function bestes(lage, nr = 0, frei = lage.flaschen.map((_, i) => i), vorher = null) {
  if (nr >= lage.fahrten.length || !frei.length) return { wert: 0, zuege: [] };
  let best = { wert: -1, zuege: [] };
  for (const z of zuege(lage, lage.fahrten[nr], frei, vorher)) {
    const danach = bestes(lage, nr + 1, frei.filter((i) => !z.fang.includes(i)), z.tuerme),
      wert = z.fang.length + danach.wert;
    if (wert > best.wert) best = { wert, zuege: [z, ...danach.zuege] };
  }
  return best.wert < 0 ? { wert: 0, zuege: [] } : best;
}

// ---------- Rückmeldung
/** Verfehlte Flasche, die dem gefahrenen Weg am nächsten lag: { i, quer, teil, a, b (Abstände zu den beiden Türmen) } oder null */
export function knappste(lage, tuerme, teile, frei) {
  let best = null;
  for (const teil of teile) {
    const l = abstand(teil.von, teil.bis),
      d = l < EPS ? [0, 0] : [(teil.bis[0] - teil.von[0]) / l, (teil.bis[1] - teil.von[1]) / l],
      [A, B] = teil.paar.map((k) => lage.inseln[tuerme[k]]);
    for (const i of frei) {
      const q = lage.flaschen[i],
        t = Math.max(0, Math.min(l, (q[0] - teil.von[0]) * d[0] + (q[1] - teil.von[1]) * d[1])),
        quer = abstand(q, punkt(teil.von, d, t)),
        [a, b] = [abstand(q, A), abstand(q, B)];
      if (Math.abs(a - b) < 1e-6) continue; // läge auf der Linie, nur nicht auf diesem Stück
      if (!best || quer < best.quer - 1e-9) best = { i, quer, teil, a, b };
    }
  }
  return best;
}
/**
 * Warum es nicht mehr Flaschen wurden. zweig = genommene Seite, frei = Flaschen vor der Fahrt, fest = so viele Türme sind vorgegeben.
 * { art: "seite", teil, flaschen, mehr }: die andere Seite der Gabelung hätte mehr gebracht, dort lägen diese Flaschen
 * { art: "land", teil, land, flaschen }: hinter dem Land geht der Weg weiter und dort liegen diese Flaschen
 * { art: "flasche", i, quer, teil, a, b }: die nächste verfehlte Flasche, ein Turm steht ihr näher
 */
export function warum(lage, tuerme, zweig = 0, frei = lage.flaschen.map((_, i) => i), fest = 0) {
  const f = fahrt(lage, tuerme, frei),
    teile = [...f.teile, ...(f.gabel ? [f.gabel.wahl[zweig]] : [])],
    weg = beute(f, zweig),
    rest = frei.filter((i) => !weg.includes(i)),
    andere = f.gabel?.wahl[1 - zweig],
    letzter = teile.at(-1),
    nummern = (t) => t.fang.map((x) => x.i);
  if (andere && andere.fang.length > f.gabel.wahl[zweig].fang.length)
    return { art: "seite", teil: andere, flaschen: nummern(andere), mehr: andere.fang.length - f.gabel.wahl[zweig].fang.length };
  if (letzter.land) {
    const dahinter = nummern(strecke(lage, letzter.bis, letzter.ganz, rest, []));
    if (teile.length === 1) {
      const zweige = wege(lage, tuerme).zweige.map((z) => nummern(strecke(lage, z.von, z.bis, rest.filter((i) => !dahinter.includes(i)))));
      dahinter.push(...zweige.reduce((a, b) => (b.length > a.length ? b : a), []));
    }
    if (dahinter.length) return { art: "land", teil: letzter, land: letzter.land, flaschen: dahinter };
  }
  // Wo beide Türme vorgegeben sind, kann das Kind nichts ändern
  const eigene = teile.filter((t) => t.paar.some((k) => k >= fest)),
    x = knappste(lage, tuerme, eigene.length ? eigene : teile, rest);
  return x && { art: "flasche", ...x };
}

// ---------- Tipps
/**
 * Ein guter nächster Schritt ab diesem Stand { nr, frei, vorher, geholt } oder null, wenn das Ziel nicht mehr zu schaffen ist.
 * flaschen: ein oder zwei Flaschen, die auf einem Stück Weg liegen. Dazu bei Türmen { k, insel }: dieser Turm steht dort,
 * beim Umsetzen { k, bleibt }: dieser Turm wechselt, der andere bleibt, an der Kette { r }: ihre Länge
 */
export function rat(lage, { nr, frei, vorher, geholt }) {
  const b = bestes(lage, nr, frei, vorher),
    z = b.zuege[0];
  if (!z || geholt + b.wert < lage.ziel) return null;
  const enden = (l) => (l.length > 1 ? [l[0], l.at(-1)] : l),
    plan = lage.fahrten[nr];
  if (plan.art === "kette") return { flaschen: enden(z.fang), r: abstand(lage.inseln[z.tuerme[0]], z.p) };
  const f = fahrt(lage, z.tuerme, frei),
    teil = [...f.teile, ...(f.gabel ? [f.gabel.wahl[z.zweig]] : [])].reduce((a, t) => (t.fang.length > a.fang.length ? t : a)),
    da = enden(teil.fang.map((x) => x.i));
  if (plan.umsetzen) {
    const bleibt = vorher.findIndex((i) => z.tuerme.includes(i));
    return { flaschen: da, bleibt, k: 1 - bleibt };
  }
  const k = teil.paar.find((x) => x >= (plan.fest?.length ?? 0));
  return { flaschen: da, k, insel: z.tuerme[k] };
}
