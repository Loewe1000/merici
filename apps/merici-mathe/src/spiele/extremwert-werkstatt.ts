// Extremwert-Werkstatt als Schachtelfabrik (Kl. 11 · Kap. 5; Spiel-ID „extremwert-werkstatt“): Aus einem Karton a × b werden an
// den vier Ecken Quadrate der Seite x ausgeschnitten, die Seiten hochgeklappt. Welches x fasst am meisten?
//   1. Zielfunktion aus vier Karten wählen (die falschen stehen für typische Fehler)
//   2. höchstens drei Probeschnitte: die Schachtel klappt hoch, das Volumen erscheint als Punkt im Diagramm
//   3. Meisterschnitt: x mit V′(x) = 0 berechnen; nur er bringt die Goldmarke
//   4. (Stufe 3) die Stanze schneidet höchstens xmax: größtes erlaubtes Volumen angeben (Rand oder Innenpunkt)
//   Stufe 1: quadratischer Karton, Stufe 2: rechteckiger Karton, Stufe 3: mit Randbedingung
// Reine Logik ohne React (Oberfläche: ui/ExtremwertWerkstatt.tsx).

export type Stufe = 1 | 2 | 3;

export interface Karte { tex: string; ok: boolean; warum: string }

export interface DRunde {
  stufe: Stufe;
  /** Seiten des Kartons in cm (a ≥ b) */
  a: number;
  b: number;
  /** Stufe 3: so tief kann die Stanze höchstens schneiden, sonst null */
  xmax: number | null;
  karten: Karte[];
  zielTex: string;
  ableitungTex: string;
  /** Stelle mit V′ = 0 (das Maximum) */
  xStern: number;
  /** ab hier bleibt kein Boden: b / 2 */
  xEnde: number;
  /** erlaubte Abweichung der eingetippten Stelle */
  tol: number;
}

export const RUNDEN = 3;
export const PROBEN = 3;
export const FEHLER: Record<Stufe, number> = { 1: 5, 2: 4, 3: 5 };

const zahlText = (n: number) => String(Math.round(n * 1e6) / 1e6).replace("-", "−").replace(".", ",");
const z = (n: number) => zahlText(n).replace(",", "{,}");

export const V = (r: Pick<DRunde, "a" | "b">, x: number) => x * (r.a - 2 * x) * (r.b - 2 * x);
export const dV = (r: Pick<DRunde, "a" | "b">, x: number) => 12 * x * x - 4 * (r.a + r.b) * x + r.a * r.b;

/** größtes erlaubtes Volumen wird an dieser Stelle erreicht */
export const optimum = (r: DRunde): number => (r.xmax !== null ? Math.min(r.xStern, r.xmax) : r.xStern);
export const randFall = (r: DRunde): boolean => r.xmax !== null && r.xmax < r.xStern;
/** So viel packt die Konkurrenz in ihre Schachtel (etwa 93 % des Besten): Wer mehr schafft, schlägt sie */
export const konkurrenz = (r: DRunde): number => Math.floor(0.93 * V(r, optimum(r)));

export interface Urteil { ok: boolean; text: string }

export function urteilKarte(k: Karte): Urteil {
  return k.ok ? { ok: true, text: "Richtig. Das ist die Zielfunktion." } : { ok: false, text: k.warum };
}

/** Meisterschnitt: die eingetippte Stelle mit V′ = 0 */
export function urteilStelle(r: DRunde, x: number, versuch = 0): Urteil {
  if (Math.abs(x - r.xStern) <= r.tol + 1e-9) return { ok: true, text: "" };
  if (x <= 0) return { ok: false, text: "Ein Schnitt hat eine positive Länge. Löse $V'(x) = 0$." };
  if (x >= r.xEnde) return { ok: false, text: `Bei $x = ${z(x)}$ bliebe kein Boden übrig, denn $2x$ ist mindestens so lang wie die kurze Seite. $V'(x) = 0$ hat zwei Lösungen, nur eine passt.` };
  if (Math.abs(x - r.xStern) < 0.1) return { ok: false, text: "Fast. Gib die Stelle auf zwei Nachkommastellen genau an." };
  // Das Vorzeichen von V′ nennt erst der zweite Fehlversuch, sonst ließe sich die Stelle durch Halbieren finden.
  if (versuch === 0) return { ok: false, text: `Das ist nicht der beste Schnitt. Multipliziere $${r.zielTex}$ aus, leite ab und löse $V'(x) = 0$.` };
  return { ok: false, text: dV(r, x) > 0
    ? `Bei $x = ${z(x)}$ ist $V'(x)$ positiv. Ein tieferer Schnitt bringt noch mehr Volumen.`
    : `Bei $x = ${z(x)}$ ist $V'(x)$ negativ. Hier schneidest du schon zu tief.` };
}

/** Stufe 3: das größte erlaubte Volumen (nicht die Stelle, sonst bliebe nur die Wahl zwischen zwei Zahlen) */
export function urteilRand(r: DRunde, wert: number): Urteil {
  const nah = (x: number, y: number) => Math.abs(x - y) <= Math.max(0.5, 0.002 * y);
  const opt = optimum(r);
  if (nah(wert, V(r, opt))) return { ok: true, text: "" };
  if (randFall(r) && nah(wert, V(r, r.xStern))) return { ok: false, text: `So viel gäbe es an der Stelle mit $V' = 0$. Schafft die Stanze diesen Schnitt, wenn sie höchstens $${z(r.xmax ?? 0)}$ cm tief schneidet?` };
  if (!randFall(r) && r.xmax !== null && nah(wert, V(r, r.xmax))) return { ok: false, text: "Das ist das Volumen beim tiefsten Schnitt. Vergleiche es mit dem Volumen an der Stelle mit $V' = 0$." };
  if (Math.abs(wert - opt) <= r.tol + 1e-9) return { ok: false, text: "Gefragt ist das größte Volumen, nicht die Stelle. Setze die Stelle in $V(x)$ ein." };
  return { ok: false, text: "Das ist nicht das größte Volumen. Entscheide erst, welcher Schnitt der beste erlaubte ist, und setze ihn in $V(x)$ ein." };
}

// ---------- Erzeugen ----------

const QUADRATE: [number, number][] = [[12, 12], [18, 18], [24, 24], [30, 30], [36, 36]];
/** Rechtecke, bei denen V′ = 0 eine glatte Lösung hat (a² − ab + b² ist eine Quadratzahl) */
const RECHTECKE: [number, number][] = [[8, 5], [16, 10], [15, 7], [21, 16], [24, 9], [30, 14], [40, 25]];
const STANZE: [number, number][] = [[16, 10], [21, 16], [24, 9], [30, 14], [40, 25], [15, 7]];

function mischen<T>(rnd: () => number, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function bauen(stufe: Stufe, [a, b]: [number, number], rand: boolean, rnd: () => number): DRunde {
  const xStern = (a + b - Math.sqrt(a * a - a * b + b * b)) / 6;
  const karte = (tex: string, warum = ""): Karte => ({ tex, ok: warum === "", warum });
  const karten = a === b ? [
    karte(`V(x) = x \\cdot (${a} - 2x)^2`),
    karte(`V(x) = x \\cdot (${a} - x)^2`, "An jeder Seite fallen zwei Ecken weg. Der Boden wird um $2x$ kürzer."),
    karte(`V(x) = x \\cdot ${a} \\cdot (${a} - 2x)`, "Beide Seiten des Bodens werden kürzer, nicht nur eine."),
    karte(`V(x) = (${a} - 2x)^2`, "Das ist nur die Bodenfläche. Die Höhe der Schachtel fehlt."),
  ] : [
    karte(`V(x) = x \\cdot (${a} - 2x) \\cdot (${b} - 2x)`),
    karte(`V(x) = x \\cdot (${a} - x) \\cdot (${b} - x)`, "An jeder Seite fallen zwei Ecken weg. Jede Bodenseite wird um $2x$ kürzer."),
    karte(`V(x) = x \\cdot (${a * b} - 4x^2)`, "So wird nur die Eckfläche abgezogen. Die hochgeklappten Seiten gehören aber auch nicht zum Boden."),
    karte(`V(x) = (${a} - 2x) \\cdot (${b} - 2x)`, "Das ist nur die Bodenfläche. Die Höhe der Schachtel fehlt."),
  ];
  return {
    stufe, a, b, karten: mischen(rnd, karten), zielTex: karten[0].tex,
    ableitungTex: `V'(x) = 12x^2 - ${4 * (a + b)}x + ${a * b}`,
    xStern, xEnde: b / 2, tol: 0.011,
    xmax: stufe !== 3 ? null : rand ? Math.floor((xStern - (xStern >= 2 ? 1 : 0.4)) * 2) / 2 : Math.ceil((xStern + 0.5) * 2) / 2,
  };
}

export function baueRunden(stufe: Stufe, anzahl: number, rnd: () => number): DRunde[] {
  const liste = mischen(rnd, stufe === 1 ? QUADRATE : stufe === 2 ? RECHTECKE : STANZE).slice(0, anzahl);
  // Stufe 3: mindestens ein Randfall und ein Innenfall
  const raender = mischen(rnd, [true, false, rnd() < 0.5]);
  return liste.map((p, i) => bauen(stufe, p, raender[i % 3], rnd));
}

/** Selbstprüfung (für Tests): null = in Ordnung */
export function rundeFehler(r: DRunde): string | null {
  if (r.karten.length !== 4 || r.karten.filter((k) => k.ok).length !== 1) return "Karten";
  if (new Set(r.karten.map((k) => k.tex)).size !== 4) return "Karten doppelt";
  if (r.karten.some((k) => !k.ok && k.warum.length < 10)) return "Begründung fehlt";
  if (Math.abs(dV(r, r.xStern)) > 1e-9) return "V′ an xStern nicht 0";
  if (!(r.xStern > 0 && r.xStern < r.xEnde)) return "xStern außerhalb";
  const bis = r.xmax !== null ? Math.min(r.xmax, r.xEnde) : r.xEnde;
  let best = 0, bx = 0;
  for (let i = 1; i <= 20000; i++) { const x = (bis * i) / 20000; if (V(r, x) > best) { best = V(r, x); bx = x; } }
  if (Math.abs(bx - optimum(r)) > 0.002) return `Optimum stimmt nicht (${bx} gegen ${optimum(r)})`;
  if (r.stufe === 3 && !(r.xmax! > 0 && r.xmax! < r.xEnde)) return "xmax außerhalb";
  if (!urteilStelle(r, Math.round(r.xStern * 100) / 100).ok) return "zwei Stellen werden nicht akzeptiert";
  return null;
}
