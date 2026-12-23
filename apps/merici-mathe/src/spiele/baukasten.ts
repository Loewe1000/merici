// Funktionsbaukasten (Q Kapitel 2): aus Bausteinen (+c, ·a, e^, ln, ², −) eine Kette bauen, deren Graph dem Zielgraphen gleicht.
// Reine Logik ohne React (Oberfläche: ui/Baukasten.tsx). Gewertet wird die Funktion, nicht die Kette: jede Kette mit
// demselben Graphen zählt (gleiche Werte an den Prüfstellen, gleicher Definitionsbereich).

export type BStufe = 1 | 2 | 3;
export type Rnd = () => number;
export type Baustein =
  | { art: "plus"; c: number }
  | { art: "mal"; a: number }
  | { art: "exp" }
  | { art: "ln" }
  | { art: "quad" }
  | { art: "neg" };
export type Kette = Baustein[];

export interface BaukastenRunde {
  stufe: BStufe;
  /** die Kette, aus der das Ziel entstanden ist (zeigt man nicht) */
  geheim: Kette;
  /** größte erlaubte Kettenlänge (je Stufe fest, verrät die Länge der geheimen Kette nicht) */
  limit: number;
}

export const BAUKASTEN_STUFEN: Record<BStufe, { runden: number; fehler: number }> = {
  1: { runden: 4, fehler: 2 },
  2: { runden: 4, fehler: 2 },
  3: { runden: 4, fehler: 2 },
};

export const BAUKASTEN_LIMIT: Record<BStufe, number> = { 1: 3, 2: 4, 3: 4 };

export const FENSTER = { x0: -4, x1: 6, y0: -4, y1: 6 };
export const PLUS_WERTE = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
export const MAL_WERTE = [-3, -2, 0.5, 2, 3];

const ganz = (rnd: Rnd, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const pick = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

/** Wert nach einem Baustein; NaN = nicht definiert. Sehr große Werte bleiben stehen (auch Infinity), sie sind definiert */
export function schritt(b: Baustein, v: number): number {
  if (Number.isNaN(v)) return NaN;
  let y: number;
  switch (b.art) {
    case "plus": y = v + b.c; break;
    case "mal": y = v * b.a; break;
    case "exp": y = Math.exp(v); break;
    case "ln": y = v > 0 ? Math.log(v) : NaN; break;
    case "quad": y = v * v; break;
    case "neg": y = -v; break;
  }
  return y;
}

export function wertKette(k: Kette, x: number): number {
  let v = x;
  for (const b of k) v = schritt(b, v);
  return v;
}

/** Prüfstellen: dichtes Gitter im Fenster plus krumme Stellen */
export const STELLEN: number[] = (() => {
  const a: number[] = [];
  for (let i = 0; i <= 200; i++) a.push(FENSTER.x0 + (i * (FENSTER.x1 - FENSTER.x0)) / 200 + 0.0137);
  return a;
})();

const NAH = 1e-6;
export function gleicheFunktion(a: Kette, b: Kette): boolean {
  return erstesAbweichen(a, b) === null;
}

/** erste ganzzahlige Stelle (sonst erste Prüfstelle), an der sich die Ketten unterscheiden; null = gleich */
export function erstesAbweichen(a: Kette, b: Kette): number | null {
  const ganzeStellen = [0, 1, -1, 2, -2, 3, -3, 4, 5, 6, -4];
  for (const x of [...ganzeStellen, ...STELLEN]) {
    const ya = wertKette(a, x), yb = wertKette(b, x);
    if (Number.isNaN(ya) !== Number.isNaN(yb)) return x;
    if (Number.isNaN(ya) || ya === yb) continue;
    if (!Number.isFinite(ya) || !Number.isFinite(yb) || Math.abs(ya - yb) > NAH * Math.max(1, Math.abs(ya))) return x;
  }
  return null;
}

/** Text für die Rückmeldung: wo liegt das Kind daneben (ohne die Lösung zu nennen) */
export function baukastenHinweis(ziel: Kette, meine: Kette): string {
  if (erstesAbweichen(ziel, meine) === null) return "";
  // auffälligste ganzzahlige Stelle: erst Definitionsunterschied, sonst größter Abstand
  let x = erstesAbweichen(ziel, meine)!;
  // verschiedene Definitionsbereiche: auf die senkrechte Grenze hinweisen statt auf irgendeine Randstelle
  const bereichAnders = STELLEN.some((s) => Number.isNaN(wertKette(ziel, s)) !== Number.isNaN(wertKette(meine, s)));
  if (bereichAnders) return "Dein Graph ist nicht für dieselben x definiert wie das Ziel. Vergleiche, wo die beiden Graphen senkrecht abbrechen und zu welcher Seite sie weiterlaufen.";
  // größter im Fenster sichtbarer Abstand
  const imBild = (y: number) => Math.max(FENSTER.y0, Math.min(FENSTER.y1, y));
  let best = 1e-6;
  for (let k = FENSTER.x0; k <= FENSTER.x1; k++) {
    const a = wertKette(ziel, k), b = wertKette(meine, k);
    if (Number.isNaN(a)) continue;
    const d = Math.abs(imBild(a) - imBild(b));
    if (d > best) { best = d; x = k; }
  }
  const xt = zahlText(Math.abs(x - Math.round(x)) < 0.05 ? Math.round(x) : Math.round(x * 10) / 10);
  const yz = wertKette(ziel, x), ym = wertKette(meine, x);
  return `Bei x = ${xt} liegt dein Graph ${ym > yz ? "über" : "unter"} dem Ziel.`;
}

export function zahlText(n: number): string {
  const s = String(Math.round(n * 100) / 100);
  return (n < 0 ? "−" : "") + s.replace("-", "").replace(".", ",");
}

// ---------- Anzeige als Term (TeX) ----------

type Teil = { tex: string; art: "x" | "atom" | "summe" | "produkt" };
const kl = (t: Teil, wenn: Teil["art"][]) => (wenn.includes(t.art) ? `\\left(${t.tex}\\right)` : t.tex);
const num = (n: number) => zahlText(n).replace(",", "{,}");

export function teilTerm(k: Kette): Teil {
  let t: Teil = { tex: "x", art: "x" };
  for (const b of k) {
    switch (b.art) {
      case "plus": t = { tex: b.c < 0 ? `${t.tex} - ${num(-b.c)}` : `${t.tex} + ${num(b.c)}`, art: "summe" }; break;
      case "mal": t = { tex: `${num(b.a)}\\cdot ${t.art === "summe" || /^[-−]/.test(t.tex) ? `\\left(${t.tex}\\right)` : t.tex}`, art: "produkt" }; break;
      case "exp": t = { tex: `e^{${t.tex}}`, art: "atom" }; break;
      case "ln": t = { tex: `\\ln\\left(${t.tex}\\right)`, art: "atom" }; break;
      case "quad": t = { tex: `${kl(t, ["summe", "produkt", "atom"])}^{2}`, art: "atom" }; break;
      case "neg": t = { tex: `-${t.art === "summe" || /^[-−]/.test(t.tex) ? `\\left(${t.tex}\\right)` : t.tex}`, art: "produkt" }; break;
    }
  }
  return t;
}
export const kettenTex = (k: Kette): string => `f(x) = ${teilTerm(k).tex}`;

/** Beschriftung eines Bausteins im Knopf (Unicode) */
export function bausteinText(b: Baustein): string {
  switch (b.art) {
    case "plus": return b.c < 0 ? `− ${zahlText(-b.c)}` : `+ ${zahlText(b.c)}`;
    case "mal": return `· ${zahlText(b.a)}`;
    case "exp": return "eˣ";
    case "ln": return "ln";
    case "quad": return "x²";
    case "neg": return "−x";
  }
}

// ---------- Runden ----------

function plus(rnd: Rnd): Baustein { return { art: "plus", c: pick(rnd, PLUS_WERTE.filter((c) => Math.abs(c) <= 3)) }; }
function mal(rnd: Rnd): Baustein { return { art: "mal", a: pick(rnd, MAL_WERTE) }; }

function geheimeKette(stufe: BStufe, rnd: Rnd): Kette {
  const f = (): Baustein => pick(rnd, [{ art: "exp" }, { art: "ln" }, { art: "quad" }] as Baustein[]);
  if (stufe === 1) {
    const vorn = rnd() < 0.5 ? [plus(rnd)] : [];
    const hinten = vorn.length ? (rnd() < 0.5 ? [] : [plus(rnd)]) : [pick(rnd, [plus, mal])(rnd)];
    return [...vorn, f(), ...hinten];
  }
  if (stufe === 2) {
    const vorn = pick(rnd, [[], [plus(rnd)], [mal(rnd)]]);
    const hinten = pick(rnd, [[mal(rnd)], [plus(rnd)], [mal(rnd), plus(rnd)]]);
    return [...vorn, f(), ...hinten];
  }
  // Stufe 3: Spiegelung, zwei Funktionsbausteine, ln mit Streckung
  const vorlagen: (() => Kette)[] = [
    () => [mal(rnd), { art: "exp" }, { art: "neg" }, plus(rnd)],
    () => [plus(rnd), { art: "ln" }, mal(rnd), plus(rnd)],
    () => [{ art: "neg" }, { art: "exp" }, mal(rnd)],
    () => [plus(rnd), { art: "quad" }, { art: "neg" }, plus(rnd)],
    () => [mal(rnd), { art: "ln" }, plus(rnd)],
    () => [mal(rnd), { art: "ln" }, { art: "neg" }, plus(rnd)],
    () => [plus(rnd), { art: "exp" }, mal(rnd), plus(rnd)],
  ];
  return pick(rnd, vorlagen)();
}

/** Das Ziel ist im Fenster gut zu sehen (genug definierte, sichtbare Stellen, nicht flach) */
export function gutSichtbar(k: Kette): boolean {
  const F = FENSTER;
  let sichtbar = 0, lo = Infinity, hi = -Infinity;
  const n = 100;
  for (let i = 0; i <= n; i++) {
    const x = F.x0 + ((F.x1 - F.x0) * i) / n;
    const y = wertKette(k, x);
    if (Number.isNaN(y) || y < F.y0 || y > F.y1) continue;
    sichtbar++;
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  return sichtbar >= 45 && hi - lo >= 2;
}

export function baukastenRunde(stufe: BStufe, rnd: Rnd): BaukastenRunde {
  for (let v = 0; v < 500; v++) {
    const k = geheimeKette(stufe, rnd);
    if (!gutSichtbar(k)) continue;
    // jedes Weglassen eines Bausteins ändert den Graphen (keine überflüssigen Bausteine)
    if (k.some((_, i) => gleicheFunktion(k, k.filter((__, j) => j !== i)))) continue;
    return { stufe, geheim: k, limit: BAUKASTEN_LIMIT[stufe] };
  }
  throw new Error("Baukasten-Runde nicht erzeugt");
}

export function baukastenRunden(stufe: BStufe, rnd: Rnd): BaukastenRunde[] {
  const out: BaukastenRunde[] = [];
  const gesehen = new Set<string>();
  while (out.length < BAUKASTEN_STUFEN[stufe].runden) {
    const r = baukastenRunde(stufe, rnd);
    const schluessel = kettenTex(r.geheim);
    if (gesehen.has(schluessel)) continue;
    gesehen.add(schluessel);
    out.push(r);
  }
  return out;
}

void ganz;
