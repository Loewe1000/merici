// Alle Regeln der Feuersuppe, ohne DOM und three.js. Chili wird in Hundertstel ml gerechnet (ml · Prozentsatz), dann bleibt alles ganzzahlig.
import { wuerfel } from "../../spielwerk/zufall.js";

/**
 * Lage: { kelle (ml je Schöpfen), ziel (so viele Gäste müssen zufrieden sein), toepfe: [{ p, ml, rezept? }], gaeste: [gast] }
 * Gast: { art, ml, von, bis (Prozent), drin?: { ml, p } (schon in der Schüssel),
   chili? (genau so viel ml Chili; ml ist dann nur das Fassungsvermögen) }
 */
export const neueSchicht = (l) => ({
  kelle: l.kelle, ziel: l.ziel, gaeste: l.gaeste, i: 0, zufrieden: 0, ergebnisse: [], serviert: false,
  toepfe: l.toepfe.map((t) => ({ ...t, rest: t.ml })),
  mix: l.toepfe.map(() => 0), // Kellen je Topf in der Schüssel
  folge: [], // Töpfe in der Reihenfolge des Schöpfens
});
/** Der k-te Abend dieses Levels. Nach der letzten Fassung kommt wieder die erste */
export function abend(l, k = 0) {
  const n = 1 + (l.fassungen?.length ?? 0), i = k % n;
  return i ? { ...l, ...l.fassungen[i - 1] } : l;
}
export const abende = (l) => Array.from({ length: 1 + (l.fassungen?.length ?? 0) }, (_, k) => abend(l, k));
export const dran = (s) => s.gaeste[s.i] ?? null;
const summe = (l) => l.reduce((a, b) => a + b, 0);
/** ml in der Schüssel, mit dem, was der Gast mitgebracht hat */
export const inhalt = (s, mix = s.mix, g = dran(s)) => summe(mix) * s.kelle + (g?.drin?.ml ?? 0);
export const platz = (s) => dran(s).ml - inhalt(s);
export const darfSchoepfen = (s, t) => !s.serviert && !!dran(s) && s.toepfe[t]?.rest >= s.kelle && platz(s) >= s.kelle;
export function schoepfe(s, t) {
  if (!darfSchoepfen(s, t)) return false;
  s.toepfe[t].rest -= s.kelle;
  s.mix[t]++;
  s.folge.push(t);
  return true;
}
/** Eine Kelle zurück in ihren Topf. Ohne t die letzte */
export function zurueck(s, t = s.folge.at(-1)) {
  if (s.serviert || !s.mix[t]) return false;
  s.toepfe[t].rest += s.kelle;
  s.mix[t]--;
  s.folge.splice(s.folge.lastIndexOf(t), 1);
  return true;
}
/** Voll, oder beim Gast mit fester Chilimenge irgendetwas drin */
export const kannServieren = (s) => !s.serviert && !!dran(s) && (dran(s).chili ? summe(s.mix) > 0 : platz(s) === 0);

/** Bewertet eine Mischung: { ml, teile: [{ t, ml, p }], h (Hundertstel ml), chili, prozent, urteil: "gut" | "scharf" | "mild" | "viel" | "wenig" } */
export function bewerte(s, mix = s.mix, g = dran(s)) {
  const teile = mix.map((n, t) => ({ t, ml: n * s.kelle, p: s.toepfe[t].p })).filter((x) => x.ml);
  if (g.drin) teile.unshift({ t: -1, ...g.drin });
  const ml = summe(teile.map((x) => x.ml)), h = summe(teile.map((x) => x.ml * x.p));
  let urteil = h > g.bis * ml ? "scharf" : h < g.von * ml ? "mild" : "gut";
  if (urteil === "gut" && g.chili && h !== g.chili * 100) urteil = h > g.chili * 100 ? "viel" : "wenig";
  return { ml, teile, h, chili: h / 100, prozent: h / ml, urteil };
}
export function serviere(s) {
  if (!kannServieren(s)) return null;
  const e = { ...bewerte(s), gast: dran(s) };
  s.serviert = true;
  s.ergebnisse.push(e);
  if (e.urteil === "gut") s.zufrieden++;
  return e;
}
/** Der nächste Gast setzt sich. Was in der Schüssel war, ist gegessen */
export function naechster(s) {
  if (!s.serviert) return false;
  s.i++;
  s.serviert = false;
  s.mix = s.mix.map(() => 0);
  s.folge = [];
  return true;
}
/** Gäste, die noch zufrieden werden können */
export const offen = (s) => s.gaeste.length - s.ergebnisse.length;
/** "laeuft", "gewonnen" (erst nach dem letzten Gast) oder "verloren" (das Ziel ist nicht mehr zu schaffen) */
export const stand = (s) => (s.zufrieden + offen(s) < s.ziel ? "verloren" : offen(s) ? "laeuft" : "gewonnen");

// ---------- Mischungen und Plan ----------
/** Alle Mischungen (Kellen je Topf), die der Rest in den Töpfen für diesen Gast erlaubt. reste in Kellen */
export function mischungen(s, g, reste) {
  const n = (g.ml - (g.drin?.ml ?? 0)) / s.kelle, aus = [], mix = reste.map(() => 0);
  (function weiter(t, frei) {
    if (t === reste.length - 1) {
      for (let k = g.chili ? 0 : frei; k <= Math.min(frei, reste[t]); k++) {
        mix[t] = k;
        if (summe(mix)) aus.push([...mix]);
      }
      return;
    }
    for (let k = 0; k <= Math.min(frei, reste[t]); k++) {
      mix[t] = k;
      weiter(t + 1, frei - k);
    }
    mix[t] = 0;
  })(0, n);
  return aus;
}
export const reste = (s) => s.toepfe.map((t) => t.rest / s.kelle);
export const passende = (s, g = dran(s), r = reste(s)) => mischungen(s, g, r).filter((m) => bewerte(s, m, g).urteil === "gut");
const heissester = (s) => s.toepfe.reduce((b, t, i) => (t.p > s.toepfe[b].p ? i : b), 0);

/**
 * Bester Plan ab dem Gast, der gerade dran ist (Schüssel leer gedacht): { zufrieden, uebrig (Kellen im schärfsten Topf), mix }.
 * bisGast: so weit reicht der Blick voraus.
 */
export function plane(s, bisGast = s.gaeste.length) {
  const merk = new Map(), heiss = heissester(s), ab = s.i,
    alle = s.gaeste.map((g) => new Map()), // Mischungen je Gast ohne Blick auf den Rest
    voll = s.toepfe.map((t) => t.ml / s.kelle);
  for (let i = ab; i < bisGast; i++) {
    const m = mischungen(s, s.gaeste[i], voll);
    alle[i] = { gut: m.filter((x) => bewerte(s, x, s.gaeste[i]).urteil === "gut"), alle: m };
  }
  const geht = (m, r) => m.every((k, t) => k <= r[t]);
  function wert(i, r) {
    if (i >= bisGast) return { w: r[heiss], mix: null };
    const key = i + ":" + r.join(), da = merk.get(key);
    if (da) return da;
    let best = { w: -1, mix: null };
    const nimm = (liste, plus) => {
      for (const m of liste) {
        if (!geht(m, r)) continue;
        const w = plus + wert(i + 1, r.map((x, t) => x - m[t])).w;
        if (w > best.w) best = { w, mix: m };
      }
    };
    nimm(alle[i].gut, 1000);
    if (best.w < (bisGast - i) * 1000) nimm(alle[i].alle, 0); // einen Gast opfern
    merk.set(key, best);
    return best;
  }
  const r = reste(s).map((x, t) => x + (s.serviert ? 0 : s.mix[t])), b = wert(ab, r);
  return { zufrieden: Math.floor(b.w / 1000), uebrig: (b.w % 1000) * s.kelle, mix: b.mix };
}
/** Was mit dieser Lage möglich ist: { zufrieden, uebrig (ml im schärfsten Topf) } */
export const bestwert = (lage) => plane(neueSchicht(lage));

// ---------- Gedachte Kinder: bekommen Schicht und Würfel, geben eine Mischung ----------
const teileAuf = (s, g, r, paar, w, gerade) => { // n Kellen auf die Töpfe in paar verteilen
  const voll = (g.ml - (g.drin?.ml ?? 0)) / s.kelle, n = g.chili ? w.ganz(2, voll) : voll, mix = r.map(() => 0);
  for (let k = 0; k < n; k++) {
    let l = paar.filter((t) => mix[t] < r[t]);
    if (!l.length) l = r.map((_, t) => t).filter((t) => mix[t] < r[t]);
    if (!l.length) break;
    const t = gerade ? l.reduce((a, b) => (mix[b] < mix[a] ? b : a)) : w.wahl(l);
    mix[t]++;
  }
  return mix;
};
const mitte = (g) => (g.bis === 100 ? g.von + 5 : g.von === 0 ? g.bis / 2 : (g.von + g.bis) / 2);
const nahe = (g, x) => (x < g.von ? g.von - x : x > g.bis ? x - g.bis : 0);
const beste = (liste, note, w) => {
  const n = liste.map(note), min = Math.min(...n);
  return w.wahl(liste.filter((_, i) => n[i] <= min + 1e-9));
};
export const KINDER = {
  /** schöpft irgendwas */
  raet: (s, w) => w.wahl(mischungen(s, dran(s), reste(s))),
  /** nimmt alles aus dem Topf, der dem Wunsch am nächsten kommt */
  einTopf(s, w) {
    const g = dran(s), r = reste(s), t = beste(r.map((_, i) => i).filter((i) => r[i]), (i) => Math.abs(s.toepfe[i].p - mitte(g)), w);
    return teileAuf(s, g, r, [t], w, true);
  },
  /** mittelt die Prozentsätze zweier Töpfe, die Mengen hält es für egal */
  mittelt: (s, w) => mittel(s, w, false),
  /** mittelt und nimmt von beiden möglichst gleich viel */
  halbiert: (s, w) => mittel(s, w, true),
  /** zählt die ml Chili zusammen und hält sie für Prozent */
  mlStattProzent: (s, w) => beste(mischungen(s, dran(s), reste(s)), (m) => nahe(dran(s), bewerte(s, m).chili), w),
  /** Augenmaß: irrt sich je Mischung um bis zu 15 Prozentpunkte */
  schaetzt: (s, w) => beste(mischungen(s, dran(s), reste(s)),
    (m) => Math.abs(bewerte(s, m).prozent + (w.zahl() + w.zahl() - 1) * 15 - mitte(dran(s))), w),
  /** rechnet richtig, nimmt aber die erstbeste Mischung */
  rechnet(s, w) {
    const l = passende(s);
    return l.length ? w.wahl(l) : w.wahl(mischungen(s, dran(s), reste(s)));
  },
  /** rechnet und denkt an die sichtbaren Gäste */
  plant: (s) => plane(s, Math.min(s.gaeste.length, s.i + 3)).mix,
};
function mittel(s, w, gerade) {
  const g = dran(s), r = reste(s), da = r.map((_, t) => t).filter((t) => r[t]), paare = [];
  for (const a of da) for (const b of da) if (a < b) paare.push([a, b]);
  if (!paare.length) return KINDER.raet(s, w);
  return teileAuf(s, g, r, beste(paare, ([a, b]) => nahe(g, (s.toepfe[a].p + s.toepfe[b].p) / 2), w), w, gerade);
}
/** Mischung wie mit dem Finger schöpfen */
export const fuelle = (s, mix) => mix.forEach((n, t) => { for (let k = 0; k < n; k++) schoepfe(s, t); });
/** Anteil der Partien, in denen das Kind das Ziel erreicht, und zufriedene Gäste im Mittel */
export function messe(lage, kind, n = 60, saat = 1) {
  let siege = 0, gut = 0;
  for (let k = 0; k < n; k++) {
    const s = neueSchicht(lage), w = wuerfel(saat * 7919 + k * 31);
    for (;;) {
      fuelle(s, KINDER[kind](s, w));
      serviere(s);
      if (!offen(s)) break;
      naechster(s);
    }
    gut += s.zufrieden;
    if (s.zufrieden >= s.ziel) siege++;
  }
  return { quote: siege / n, gut: gut / n };
}

// ---------- Zufallsabend ----------
/** Wie scharf es die Gäste mögen, in Prozent */
const GESCHMACK = { schnecke: [2, 20], maus: [5, 25], yeti: [5, 30], frosch: [20, 45], igel: [30, 55], huhn: [35, 60], drache: [50, 75] };
const TOEPFE = [[0, 20, 50, 80], [0, 20, 40, 70], [0, 10, 40, 90], [0, 20, 60, 90], [0, 30, 50, 80], [0, 10, 50, 70], [0, 30, 60, 80]];
/** Wünscht sich, was eine zufällige Mischung ergibt. Gibt { g, mix } oder null */
function wunsch(art, form, p, kelle, w) {
  const [von, bis] = GESCHMACK[art], drin = form === "drin" ? { ml: w.wahl([50, 100]), p: w.wahl([10, 20, 30, 40, 60]) } : undefined,
    lage = { kelle, toepfe: p.map((x) => ({ p: x })) };
  for (let v = 0; v < 120; v++) {
    const ml = w.wahl([150, 200, 250, 300]), n = (ml - (drin?.ml ?? 0)) / kelle, mix = p.map(() => 0),
      aus = w.mische(p.map((_, i) => i)).slice(0, w.ganz(2, 3));
    if (n < 3) continue;
    for (let k = 0; k < n; k++) mix[w.wahl(aus)]++;
    const e = bewerte(lage, mix, { von: 0, bis: 100, drin });
    if (e.prozent < von || e.prozent > bis) continue;
    if (form === "chili") {
      if (e.prozent % 5 || e.chili % 10 || e.chili < 40 || p.includes(e.prozent)) continue;
      return { g: { art, ml: 400, von: e.prozent, bis: e.prozent, chili: e.chili }, mix };
    }
    const u = Math.max(5, 5 * Math.floor((e.prozent - w.zahl() * 10) / 5)), o = u + 10;
    if (e.prozent < u || e.prozent > o || p.some((x) => x >= u && x <= o)) continue; // ein Topf allein soll nicht reichen
    return { g: { art, ml, von: u, bis: o, ...(drin ? { drin } : {}) }, mix };
  }
  return null;
}
function entwurf(w) {
  const p = w.wahl(TOEPFE), kelle = 50, arten = w.mische(Object.keys(GESCHMACK)).slice(0, 6), braucht = p.map(() => 0),
    formen = w.mische(["chili", "drin", w.wahl(["", "drin"]), "", "", ""]), gaeste = [];
  for (const [i, art] of arten.entries()) {
    const z = wunsch(art, art === "schnecke" || art === "maus" ? "" : formen[i], p, kelle, w);
    if (!z || gaeste.filter((x) => x.von === z.g.von).length > 1) return null;
    gaeste.push(z.g);
    z.mix.forEach((n, t) => (braucht[t] += n));
  }
  const rezept = w.ganz(1, 3), ml = p.map((_, t) => (Math.max(2, braucht[t]) + w.ganz(0, t ? 1 : 2)) * kelle),
    fehlt = summe(gaeste.map((g) => g.ml - (g.drin?.ml ?? 0))) - summe(ml);
  if (fehlt > 0) ml[0] += fehlt;
  if (w.zahl() < 0.6) ml[rezept] = Math.ceil(ml[rezept] / 100) * 100; // glatte Rezepte
  else return { kelle, ziel: 5, gaeste, toepfe: p.map((x, t) => ({ p: x, ml: ml[t], rezept: false })) };
  return { kelle, ziel: 5, gaeste, toepfe: p.map((x, t) => ({ p: x, ml: ml[t], rezept: t === rezept })) };
}
/** Immer schaffbar, mit Rechnen gut zu gewinnen, mit Schätzen selten */
export function zufallsabend(saat) {
  const w = wuerfel(saat);
  for (let v = 0; ; v++) {
    const l = entwurf(w);
    if (!l) continue;
    if (v < 4000) {
      if (messe(l, "halbiert", 12, saat).quote > 0.2 || messe(l, "schaetzt", 12, saat).quote > 0.2) continue;
      const q = messe(l, "rechnet", 16, saat).quote;
      if (q < 0.45 || q > 0.9 || messe(l, "plant", 1).quote < 1) continue;
    }
    if (bestwert(l).zufrieden === l.gaeste.length) return l;
  }
}
