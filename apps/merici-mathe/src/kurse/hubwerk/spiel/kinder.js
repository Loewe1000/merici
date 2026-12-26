// Gedachte Kinder zum Messen der Level (nur für Tests und Messungen, nicht im Spiel).
import * as R from "./regeln.js";

const frei = (fest) => R.WERTE.filter((k) => !(k in fest));
const zufaellig = (w, s) => {
  for (;;) {
    const e = Object.fromEntries(R.WERTE.map((k) => [k, k in s.fest ? s.fest[k] : w.wahl(R.WAHL[k])]));
    if (!R.anschlag(e)) return e;
  }
};
const spiele = (l, w, plan) => {
  const p = R.neuePartie(l);
  while (p.stand === "spielt") R.zug(p, plan(p, w));
  return p;
};
/** eine Fahrt, die jetzt viele Räder holt: höchstens `luft` weniger als die beste */
function gute(p, w, luft) {
  const l = p.alle.map((f) => ({ f, n: R.zaehl(f.maske & p.da) })),
    best = Math.max(...l.map((x) => x.n)),
    wahl = w.wahl(l.filter((x) => x.n >= Math.max(1, best - luft)));
  return w.wahl(wahl.f.e);
}
const verdreht = (tu) => (p, w) => gute(p, w, 1).map((s, i) => ({ ...tu(s, w), ...p.lage.schienen[i].fest }));
const naechster = (liste, x) => liste.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));

/**
 * Eine Welle, die ein Kind selbst findet: Es wählt b, legt mit c einen Hoch- oder Tiefpunkt auf ein Rad und stellt a und d so,
 * dass die Schiene durch ein zweites Rad geht und am Ende an der Tür ist. Rechnet richtig, kennt den Löser nicht
 */
function welle(p, w) {
  const s = p.lage.schienen.at(-1),
    { T, tuer } = p.lage,
    da = p.lage.raeder.filter((r) => p.da & (1 << r.nr) && r.t >= s.von);
  for (let i = 0; da.length && i < 200; i++) {
    const n = s.fest.n ?? w.wahl(R.WAHL.n),
      c = s.fest.c ?? (w.wahl(da).t + w.wahl([-1, 1]) * (n / 2) + 4 * n) % (2 * n);
    if (!R.WAHL.c.includes(c)) continue;
    const q = w.wahl(da),
      sinus = (t) => Math.sin((Math.PI / n) * (t - c)),
      u = sinus(T) - sinus(q.t),
      genau = (tuer - q.h) / u;
    if (Math.abs(u) < 1e-6 ? Math.abs(q.h - tuer) > R.STUFE : genau < 0.7) continue;
    const a = Math.abs(u) < 1e-6 ? w.wahl(R.WAHL.a) : naechster(R.WAHL.a, genau),
      x = { a, n, c, d: naechster(R.WAHL.d, tuer - a * sinus(T)) };
    if (!R.anschlag(x)) return x;
  }
  return null;
}
/** prüft je Roboter k selbst gefundene Wellen und nimmt die beste */
const sucht = (k) => (p, w) => {
  const da = new Set(p.lage.raeder.filter((r) => p.da & (1 << r.nr)).map((r) => r.nr)),
    erste = p.lage.schienen.length > 1 ? p.lage.schienen[0] : null;
  let best = { n: -1, e: p.lage.schienen.map((s) => s.start) };
  for (let i = 0; i < k; i++) {
    const x = welle(p, w);
    if (!x) break;
    const davor = erste
      ? R.einstellungen(erste.fest)
          .filter((s) => Math.abs(R.hoehe(s, erste.bis) - R.hoehe(x, erste.bis)) <= R.STUFE)
          .map((s) => [s])
      : [[]];
    for (const v of davor) {
      const f = R.fahre(p.lage, [...v, x], da),
        n = f.raeder.length + (f.ende.art === "tuer" ? 100 : 0);
      if (n > best.n) best = { n, e: [...v, x] };
    }
  }
  return best.e;
};

export const KINDER = {
  /** stellt irgendetwas ein */
  raet: (p, w) => p.lage.schienen.map((s) => zufaellig(w, s)),
  /** ändert nach jeder Fahrt einen Wert und behält, was besser war */
  probiert(p, w) {
    p.gut ??= { punkte: -1, e: p.lage.schienen.map((s) => ({ ...s.start })) };
    const f = p.fahrten.at(-1);
    if (f) {
      const punkte = f.raeder.length + f.ende.t / p.lage.T + (f.ende.art === "tuer" ? 1 : 0);
      if (punkte >= p.gut.punkte) p.gut = { punkte, e: f.e };
    }
    const e = p.gut.e.map((s) => ({ ...s })),
      i = w.ganz(0, e.length - 1),
      k = w.wahl(frei(p.lage.schienen[i].fest).concat(frei(p.lage.schienen[i].fest).length ? [] : ["a"]));
    if (!(k in p.lage.schienen[i].fest)) e[i][k] = w.wahl(R.WAHL[k]);
    return e;
  },
  /** liest Höhen richtig ab, weiß aber nichts über die Zeit: b und c geraten */
  nurHoehen: verdreht((s, w) => ({ ...s, n: w.wahl(R.WAHL.n), c: w.wahl(R.WAHL.c) })),
  /** hält die Amplitude für den ganzen Abstand von unten nach oben */
  doppelt: verdreht((s) => ({ ...s, a: naechster(R.WAHL.a, 2 * s.a) })),
  /** liest b = π/4 als Periode 4 */
  periode: verdreht((s, w) => ({ ...s, n: R.WAHL.n.includes(2 * s.n) ? 2 * s.n : w.wahl(R.WAHL.n) })),
  /** glaubt, c ist der höchste Punkt */
  hoch: verdreht((s) => ({ ...s, c: Math.round(s.c + s.n / 2) % 12 })),
  /** rechnet richtig, nimmt irgendeine gute Welle, ohne vorauszuschauen */
  rechnet: (p, w) => gute(p, w, 1),
  /** findet jedes Mal irgendeine Welle durch mindestens drei Räder (sonst die beste), nicht die ergiebigste */
  findet(p, w) {
    const l = p.alle.filter((f) => R.zaehl(f.maske & p.da) >= 3);
    return l.length ? w.wahl(w.wahl(l).e) : gute(p, w, 0);
  },
  /** rechnet richtig und verrechnet sich in jeder vierten Fahrt bei einem Wert */
  wackelt(p, w) {
    const e = gute(p, w, 1).map((s) => ({ ...s }));
    if (w.zahl() < 0.25) {
      const i = w.ganz(0, e.length - 1),
        k = w.wahl(frei(p.lage.schienen[i].fest).concat("x"));
      if (k !== "x") e[i][k] = w.wahl(R.WAHL[k]);
    }
    return e;
  },
  /** wie weit kommt, wer die Wellen selbst suchen muss: eine oder drei je Roboter */
  sucht1: sucht(1),
  sucht3: sucht(3),
  /** rechnet und teilt die Räder auf die Roboter auf */
  plant(p) {
    return R.besterPlan(p.alle, p.da, p.uebrig).plan[0]?.e[0] ?? p.lage.schienen.map((s) => s.start);
  },
};
/**
 * Blindes Tippen: Nach jeder Fahrt wird derselbe Wert um eine Stufe verändert, ausgehend von `von` (a und d zum Beispiel aus dem Level davor).
 * → größte Zahl an Rädern, die so zusammenkommt
 */
export function getippt(l, von = {}) {
  let best = 0;
  for (const i of l.schienen.keys())
    for (const k of frei(l.schienen[i].fest ?? {}))
      for (const um of [-1, 1]) {
        const p = R.neuePartie(l),
          e = p.lage.schienen.map((s) => ({ ...s.start, ...von, ...s.fest }));
        while (p.stand === "spielt") {
          R.zug(
            p,
            e.map((s) => ({ ...s })),
          );
          const j = R.WAHL[k].indexOf(e[i][k]) + um;
          if (!(j in R.WAHL[k])) break;
          e[i][k] = R.WAHL[k][j];
        }
        best = Math.max(best, p.geholt);
      }
  return best;
}
export function miss(l, kind, w, n = 200) {
  let siege = 0;
  for (let i = 0; i < n; i++) siege += spiele(typeof l === "function" ? l(i) : l, w, KINDER[kind]).stand === "gewonnen";
  return Math.round((100 * siege) / n);
}
