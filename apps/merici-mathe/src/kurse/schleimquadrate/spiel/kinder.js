// Gedachte Kinder: Wie weit kommt man ohne die Mathematik? Für Erzeuger, Prüfungen und Notiz, nicht für das Spiel selbst.
import { anfang, loese, laenge, nachbarn, passt, PLOPPS, schluessel, seite, zuege, zug } from "./regeln.js";

/**
 * Plant mit dem, was es für passend hält, und merkt sich jedes Steckenbleiben. Rückgängig ist frei, darum sucht es nach jedem Irrtum
 * den besten Weg vom Anfang oder vom jetzigen Stand. Gibt die Zahl der Plopps zurück (Infinity: gibt auf)
 */
export function plane(lab, meinung, grenze) {
  const steckt = lab.spalten.map(() => Infinity).concat(Infinity), // je Spalt die kleinste Fläche, die schon stecken blieb
    ging = steckt.map(() => 0); // größte Fläche, die schon hindurchkam
  const glaube = (a, breite, nr) => (a >= steckt[nr] ? false : a <= ging[nr] ? true : meinung(a, breite, nr));
  let st = anfang(lab),
    n = 0,
    plopps = 0;
  for (let t = 0; t < 80; t++) {
    let weg = loese(lab, st, { glaube, grenze: grenze - n });
    if (!weg) ((st = anfang(lab)), (n = 0), (weg = loese(lab, st, { glaube, grenze })));
    if (!weg) {
      // hält alles für zu eng: probiert den Spalt, der am ehesten passen könnte
      let best = null;
      for (const [v, x] of zuege(lab, st)) {
        const w = nachbarn(lab, v).find((y) => y.nach === x);
        if (glaube(st.f[v], w.breite, w.nr) || st.f[v] >= steckt[w.nr] || zug(lab, st, v, x).art === "zu") continue;
        const d = laenge(w.breite) - seite(st.f[v]);
        if (!best || d > best.d) best = { d, z: [v, x] };
      }
      if (!best) return Infinity;
      weg = [best.z];
    }
    const w = nachbarn(lab, weg[0][0]).find((y) => y.nach === weg[0][1]),
      e = zug(lab, st, ...weg[0]);
    if (e.art === "steckt") {
      plopps++;
      steckt[w.nr] = Math.min(steckt[w.nr], e.a);
      continue;
    }
    ging[w.nr] = Math.max(ging[w.nr], e.a);
    st = e.st;
    n++;
    if (st.raus) return plopps;
  }
  return Infinity;
}
const normal = (w) => Math.sqrt(-2 * Math.log(1 - w.zahl())) * Math.cos(2 * Math.PI * w.zahl());
/** Meinung, die für dieselbe Frage gleich bleibt */
const fest = (tu) => {
  const m = new Map();
  return (a, b, nr) => {
    const k = a + "/" + nr;
    if (!m.has(k)) m.set(k, tu(a, b));
    return m.get(k);
  };
};
export const KINDER = {
  /** hält alles für passend */
  drauflos: () => () => true,
  /** wirft bei jeder Frage eine Münze */
  raet: (w) => fest(() => w.zahl() < 0.5),
  /** vergleicht nach Augenmaß, etwa 4 % Fehler */
  augenmass: (w) => fest((a, b) => seite(a) * (1 + 0.04 * normal(w)) <= laenge(b)),
  /** nimmt die halbe Fläche als Seite, wenn es wurzeln soll */
  halbiert: () => (a, b) => a / 2 <= laenge(b),
  /** rechnet, irrt sich bei jeder zwölften Frage */
  rechnet: (w) => fest((a, b) => passt(a, b) !== w.zahl() < 0.08),
};
export const gewinnt = (lab, kind, w, grenze) => plane(lab, KINDER[kind](w), grenze) < PLOPPS;

/**
 * Rechnet richtig, denkt aber nur bis zum nächsten Etappenziel: erst irgendwie die Platte, dann irgendwie hinaus. Sieht es, dass es so nicht
 * weitergeht, nimmt es alles zurück. Gibt die Zahl der Anläufe zurück (Infinity: mehr als `geduld`)
 */
export function inEtappen(lab, w, grenze, geduld = 8) {
  for (let t = 1; t <= geduld; t++) {
    let st = anfang(lab),
      n = 0;
    while (st && !st.raus) {
      const e = etappe(lab, st, w, grenze - n);
      if (!e) break;
      n += e.n;
      st = e.st;
    }
    if (st?.raus) return t;
  }
  return Infinity;
}
/** Zufälliger Stand, in dem eben eine Platte einrastete oder ein Schleim hinauskam, höchstens einen Zug länger als nötig */
function etappe(lab, st, w, grenze) {
  const da = new Set([schluessel(st)]),
    ziele = [];
  let schicht = [st],
    bis = grenze;
  for (let n = 1; n <= bis && schicht.length; n++) {
    const neu = [];
    for (const s of w.mische(schicht))
      for (const [v, x] of w.mische(zuege(lab, s))) {
        const e = zug(lab, s, v, x);
        if (e.art !== "zug" || da.has(schluessel(e.st))) continue;
        da.add(schluessel(e.st));
        if (e.st.raus || e.platte !== null) {
          ziele.push({ st: e.st, n });
          bis = Math.min(bis, n + 1);
        } else neu.push(e.st);
      }
    schicht = neu;
  }
  return ziele.length ? w.wahl(ziele) : null;
}
/** Anteil der Partien in Prozent */
export function quote(lab, kind, w, grenze, n = 60) {
  let g = 0;
  for (let i = 0; i < n; i++)
    g +=
      kind === "etappen"
        ? inEtappen(lab, w, grenze, 1) === 1
        : kind === "etappen3"
          ? inEtappen(lab, w, grenze, 3) <= 3
          : gewinnt(lab, kind, w, grenze);
  return Math.round((100 * g) / n);
}
/** Glaubt, beim Verschmelzen addieren sich die Seiten. Findet es einen Weg? */
export const seitenPlan = (lab, grenze) => loese(lab, anfang(lab), { grenze, zusammen: (a, b) => (seite(a) + seite(b)) ** 2 });
