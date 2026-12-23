// Extremwert-Werkstatt (Kl. 11 · Kap. 5; Spiel-ID „extremwert-werkstatt“): Ein Extremwertproblem in drei Schritten, ohne Regler zum Probieren.
//   1. Zielfunktion aufstellen: aus vier Karten die richtige wählen (die falschen stehen für typische Fehler)
//   2. Extremstelle aus A′(x) = 0 berechnen und eintippen
//   3. (Stufe 3) Randbedingung: Liegt die Stelle im erlaubten Bereich? Sonst entscheidet der Rand.
// Danach zeigt die App Graph und Ableitung mit den Zahlen der Aufgabe; ein Regler dient nur der Anschauung.
//   Stufe 1: drei Gehege: an der Hauswand x·(L − 2x), mit Trennzaun x·(L − 3x), in der Hausecke x·(L − x)
//   Stufe 2: Norman-Fenster U·r − (2 + π/2)·r², Spielfeld in der Laufbahn U·r − 2π·r², Giebelfenster mit Dreieck
//   Stufe 3: Rechteck unter der Parabel y = c − x², mit Randbedingung x ≤ x_max (Rand oder Innenpunkt)
// Reine Logik ohne React (Oberfläche: ui/ExtremwertWerkstatt.tsx).

export type Stufe = 1 | 2 | 3;
export type Szenario = "gehege" | "trenn" | "ecke" | "fenster" | "bahn" | "giebel" | "parabel";

export interface Karte { tex: string; ok: boolean; warum: string }

export interface DRunde {
  stufe: Stufe;
  szenario: Szenario;
  /** Parameter: Zaunlänge L, Rahmenlänge U, Höhe der Parabel c */
  p: number;
  /** Stufe 1 und 2: A(v) = b·v − c·v² */
  b: number;
  c: number;
  /** die Stelle aus A′ = 0 als Schreibweise (TeX) */
  sternTex: string;
  /** Variablenname der Zielfunktion */
  v: "x" | "r";
  /** Randbedingung 0 < v ≤ xmax (nur Stufe 3) */
  xmax: number | null;
  karten: Karte[];
  /** Aufgabentext (mit $…$) */
  aufgabe: string;
  zielTex: string;
  ableitungTex: string;
  /** Stelle mit A′ = 0 */
  xStern: number;
  /** Ende des Definitionsbereichs (Höhe oder Breite wird null) */
  xEnde: number;
  /** erlaubte Abweichung der eingetippten Stelle */
  tol: number;
  /** Einheit der Länge */
  einheit: string;
}

export const RUNDEN = 3;
export const FEHLER: Record<Stufe, number> = { 1: 5, 2: 4, 3: 5 };

const z = (n: number) => String(Math.round(n * 1e6) / 1e6).replace("-", "−").replace(".", "{,}");
const zahlText = (n: number) => String(Math.round(n * 1e6) / 1e6).replace("-", "−").replace(".", ",");

export function A(r: DRunde, x: number): number {
  if (r.szenario === "parabel") return 2 * x * (r.p - x * x);
  return r.b * x - r.c * x * x;
}
export function dA(r: DRunde, x: number): number {
  if (r.szenario === "parabel") return 2 * r.p - 6 * x * x;
  return r.b - 2 * r.c * x;
}

/** Stelle, an der die Fläche am größten ist (mit Randbedingung) */
export const optimum = (r: DRunde): number => (r.xmax !== null ? Math.min(r.xStern, r.xmax) : r.xStern);
export const randFall = (r: DRunde): boolean => r.xmax !== null && r.xmax < r.xStern;

export interface Urteil { ok: boolean; text: string }

/** Schritt 1: Karte gewählt */
export function urteilKarte(k: Karte): Urteil {
  return k.ok ? { ok: true, text: "Richtig. Das ist die Zielfunktion." } : { ok: false, text: k.warum };
}

/** Schritt 2: eingetippte Stelle mit A′ = 0 */
export function urteilStelle(r: DRunde, x: number, versuch = 0): Urteil {
  if (Math.abs(x - r.xStern) <= r.tol + 1e-9) return { ok: true, text: "" };
  const v = r.v;
  if (x <= 0) return { ok: false, text: `Eine Länge ist positiv. Löse $A'(${v}) = 0$ und prüfe, welche Lösung zur Aufgabe passt.` };
  if (Math.abs(x - r.xStern) < 0.1 && r.stufe === 2) return { ok: false, text: "Fast. Gib die Stelle auf zwei Nachkommastellen genau an." };
  // Das Vorzeichen von A′ nennt erst der zweite Fehlversuch, sonst ließe sich die Stelle durch Halbieren finden.
  if (versuch === 0) return { ok: false, text: `Das ist nicht die Stelle. Leite $${r.zielTex}$ ab, setze $A'(${v}) = 0$ und löse nach $${v}$ auf.` };
  const d = dA(r, x);
  return { ok: false, text: d > 0
    ? `An der Stelle $${v} = ${zahlText(x)}$ ist $A'(${v})$ positiv. Dort wächst die Fläche noch, die Ableitung ist nicht null.`
    : `An der Stelle $${v} = ${zahlText(x)}$ ist $A'(${v})$ negativ. Dort fällt die Fläche schon, die Ableitung ist nicht null.` };
}

/** Schritt 3: die größte Fläche selbst (mit Randbedingung). Gefragt ist der Wert von A, nicht die Stelle: sonst bliebe nur die
 *  Wahl zwischen der eingetippten Stelle und dem Rand, der im Aufgabentext steht. */
export function urteilRand(r: DRunde, wert: number): Urteil {
  const nah = (x: number, y: number) => Math.abs(x - y) <= 0.05 + 1e-9;
  const opt = optimum(r);
  if (nah(wert, A(r, opt))) return { ok: true, text: "" };
  if (randFall(r) && nah(wert, A(r, r.xStern))) return { ok: false, text: `So groß wäre die Fläche an der Stelle mit $A' = 0$. Liegt diese Stelle im erlaubten Bereich $0 < ${r.v} \\le ${zahlText(r.xmax ?? 0)}$?` };
  if (!randFall(r) && r.xmax !== null && nah(wert, A(r, r.xmax))) return { ok: false, text: "Das ist die Fläche am Rand. Vergleiche sie mit der Fläche an der Stelle mit $A' = 0$." };
  if (Math.abs(wert - opt) <= r.tol + 1e-9) return { ok: false, text: `Gefragt ist die größte Fläche, nicht die Stelle. Setze die Stelle in $A(${r.v})$ ein.` };
  return { ok: false, text: `Das ist nicht die größte Fläche. Entscheide erst, an welcher Stelle $A$ am größten ist, und setze sie in $A(${r.v})$ ein.` };
}

// ---------- Erzeugen ----------

const GEHEGE = [24, 36, 48, 60];
const FENSTER = [4, 6, 8, 10, 12];
const PARABEL = [3, 12, 27, 48];

function mischen<T>(rnd: () => number, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** art: welches der drei Szenarien der Stufe 1 und 2 */
export function bauen(stufe: Stufe, p: number, rand: boolean, rnd: () => number, art = 0): DRunde {
  let r: DRunde;
  const karte = (tex: string, warum = ""): Karte => ({ tex, ok: warum === "", warum });
  const basis = (szenario: Szenario, b: number, c: number, v: "x" | "r", karten: Karte[], aufgabe: string, ableitung: string, xEnde: number, sternTex: string): DRunde => ({
    stufe, szenario, p: b, b, c, v, xmax: null, karten: mischen(rnd, karten), einheit: "m", aufgabe,
    zielTex: karten[0].tex, ableitungTex: ableitung, xStern: b / (2 * c), xEnde, tol: stufe === 1 ? 0.01 : 0.02, sternTex,
  });
  const runde2 = (n: number) => z(Math.round(n * 100) / 100);
  if (stufe === 1 && art === 1) {
    r = basis("trenn", p, 3, "x", [
      karte(`A(x) = x \\cdot (${p} - 3x)`),
      karte(`A(x) = x \\cdot (${p} - 2x)`, "Der Trennzaun braucht auch Zaun. Er ist so lang wie die Seiten."),
      karte(`A(x) = x \\cdot (${p} - x)`, "Es gibt drei Zaunstücke der Länge $x$."),
      karte(`A(x) = x + (${p} - 3x)`, "Das addiert zwei Längen. Eine Fläche ist ein Produkt."),
    ], `Du hast $${p}$ m Zaun. Ein Gehege liegt an einer Hauswand, die keinen Zaun braucht. Ein Trennzaun teilt es in zwei Teile. Die beiden Seiten und der Trennzaun sind je $x$ lang. Für welches $x$ wird die ganze Fläche am größten?`,
    `A'(x) = ${p} - 6x`, p / 3, `x = ${z(p / 6)}`);
  } else if (stufe === 1 && art === 2) {
    r = basis("ecke", p, 1, "x", [
      karte(`A(x) = x \\cdot (${p} - x)`),
      karte(`A(x) = x \\cdot (${p} - 2x)`, "Nur eine Seite der Länge $x$ braucht Zaun. Gegenüber steht die Wand."),
      karte(`A(x) = x \\cdot (${p / 2} - x)`, "Das gilt für Zaun an allen vier Seiten. Hier sind zwei Seiten Wände."),
      karte(`A(x) = x + (${p} - x)`, "Das addiert zwei Längen. Eine Fläche ist ein Produkt."),
    ], `Du hast $${p}$ m Zaun. Ein rechteckiges Gehege liegt in einer Hausecke, zwei Seiten sind Wände. Eine Zaunseite ist $x$ lang. Für welches $x$ wird die Fläche am größten?`,
    `A'(x) = ${p} - 2x`, p, `x = ${z(p / 2)}`);
  } else if (stufe === 1) {
    r = basis("gehege", p, 2, "x", [
      karte(`A(x) = x \\cdot (${p} - 2x)`),
      karte(`A(x) = x \\cdot (${p} - x)`, "Es gibt zwei Seiten der Breite $x$. Beide brauchen Zaun."),
      karte(`A(x) = x \\cdot (${p / 2} - x)`, "Das gilt für Zaun an allen vier Seiten. Hier ist eine Seite die Hauswand."),
      karte(`A(x) = x + (${p} - 2x)`, "Das addiert zwei Längen. Eine Fläche ist ein Produkt."),
    ], `Du hast $${p}$ m Zaun. Ein Gehege liegt an einer Hauswand, die keinen Zaun braucht. Wie breit ($x$) muss das Gehege sein, damit die Fläche am größten wird?`,
    `A'(x) = ${p} - 4x`, p / 2, `x = ${z(p / 4)}`);
  } else if (stufe === 2 && art === 1) {
    const u = p * 40;
    r = basis("bahn", u, 2 * Math.PI, "r", [
      karte(`A(r) = ${u}r - 2\\pi r^2`),
      karte(`A(r) = ${u}r - \\pi r^2`, "Prüfe die Länge der geraden Strecken: Die beiden Halbkreise brauchen zusammen einen ganzen Kreisumfang."),
      karte(`A(r) = ${u / 2}r - \\pi r^2`, "Die Breite des Spielfelds ist der Durchmesser $2r$, nicht $r$."),
      karte(`A(r) = ${2 * u}r - 4\\pi r^2`, "Von der Bahn bleibt nach den Bögen Länge für zwei Geraden. Jede ist nur halb so lang."),
    ], `Eine Laufbahn ist $${u}$ m lang. Sie besteht aus zwei Geraden und zwei Halbkreisen mit Radius $r$. Innen liegt ein rechteckiges Spielfeld, so lang wie eine Gerade und so breit wie $2r$. Für welches $r$ wird das Spielfeld am größten?`,
    `A'(r) = ${u} - 4\\pi r`, u / (2 * Math.PI), `r = \\dfrac{${u}}{4\\pi} \\approx ${runde2(u / (4 * Math.PI))}`);
  } else if (stufe === 2 && art === 2) {
    const h = z(p / 2);
    const w = "\\frac{\\sqrt{3}}{4}";
    r = basis("giebel", p / 2, 1.5 - Math.sqrt(3) / 4, "x", [
      karte(`A(x) = ${h}x - \\left(\\frac{3}{2} - ${w}\\right) x^2`),
      karte(`A(x) = ${h}x - \\frac{3}{2} x^2`, "Hier fehlt die Fläche des Dreiecks."),
      karte(`A(x) = ${h}x - \\left(1 - ${w}\\right) x^2`, "Die Unterseite gehört auch zum Rahmen. Zähle alle Rahmenstücke."),
      karte(`A(x) = ${p}x - \\left(3 - ${w}\\right) x^2`, "Die beiden senkrechten Seiten teilen sich die restliche Rahmenlänge. Jede bekommt nur die Hälfte."),
    ], `Ein Fenster besteht aus einem Rechteck mit einem gleichseitigen Dreieck darauf. Der äußere Rahmen ist $${p}$ m lang. Das Fenster ist $x$ breit. Für welches $x$ wird die Glasfläche am größten?`,
    `A'(x) = ${h} - \\left(3 - \\frac{\\sqrt{3}}{2}\\right) x`, p / 3, `x = \\dfrac{${p}}{6 - \\sqrt{3}} \\approx ${runde2(p / (6 - Math.sqrt(3)))}`);
    r.p = p;
  } else if (stufe === 2) {
    r = basis("fenster", p, 2 + Math.PI / 2, "r", [
      karte(`A(r) = ${p}r - \\left(2 + \\frac{\\pi}{2}\\right) r^2`),
      karte(`A(r) = ${p}r - (2 + \\pi) r^2`, "Hier fehlt die Fläche des Halbkreises."),
      karte(`A(r) = ${p}r - 2r^2`, "Der Halbkreisbogen gehört zur Rahmenlänge und der Halbkreis zur Fläche. Beides fehlt hier."),
      karte(`A(r) = ${p}r - \\left(1 + \\frac{\\pi}{2}\\right) r^2`, "Die Unterseite des Rechtecks ist $2r$ lang, nicht $r$. Prüfe, was alles zur Rahmenlänge gehört."),
    ], `Ein Norman-Fenster besteht aus einem Rechteck mit einem Halbkreis darauf. Der Rahmen ist $${p}$ m lang. Der Halbkreis hat den Radius $r$. Wie groß muss $r$ sein, damit die Glasfläche am größten wird?`,
    `A'(r) = ${p} - (4 + \\pi) r`, p / (2 + Math.PI), `r = \\dfrac{${p}}{4 + \\pi} \\approx ${runde2(p / (4 + Math.PI))}`);
  } else {
    const xs = Math.sqrt(p / 3);
    const xmax = rand ? Math.round((xs - (xs >= 2 ? 1 : 0.5)) * 10) / 10 : Math.round((xs + 0.5) * 10) / 10;
    const karten: Karte[] = [
      { tex: `A(x) = 2x \\cdot (${p} - x^2)`, ok: true, warum: "" },
      { tex: `A(x) = x \\cdot (${p} - x^2)`, ok: false, warum: "Das Rechteck reicht von $-x$ bis $x$. Seine Breite ist $2x$." },
      { tex: `A(x) = 2x \\cdot (${p} - x)`, ok: false, warum: `Die Höhe ist der Funktionswert $${p} - x^2$ der Parabel, nicht $${p} - x$.` },
      { tex: `A(x) = 2x + (${p} - x^2)`, ok: false, warum: "Das addiert Breite und Höhe. Eine Fläche ist Breite mal Höhe." },
    ];
    r = {
      stufe, szenario: "parabel", p, v: "x", xmax, karten: mischen(rnd, karten), einheit: "",
      aufgabe: `Unter der Parabel $y = ${p} - x^2$ liegt ein Rechteck. Es steht symmetrisch zur y-Achse, unten auf der x-Achse, oben auf der Parabel. Es gilt $0 < x \\le ${z(xmax)}$. Wo ist die Fläche am größten?`,
      zielTex: `A(x) = 2x \\cdot (${p} - x^2)`, ableitungTex: `A'(x) = ${2 * p} - 6x^2`,
      xStern: xs, xEnde: Math.sqrt(p), tol: 0.01, b: 0, c: 0, sternTex: `x = ${z(Math.round(xs * 100) / 100)}`,
    };
  }
  return r;
}

export function baueRunden(stufe: Stufe, anzahl: number, rnd: () => number): DRunde[] {
  const liste = mischen(rnd, stufe === 1 ? GEHEGE : stufe === 2 ? FENSTER : PARABEL).slice(0, anzahl);
  // Stufe 3: mindestens ein Randfall und ein Innenfall
  const raender = mischen(rnd, [true, false, rnd() < 0.5]);
  // Stufe 1 und 2: jede Runde ein anderes Szenario, sonst erkennt man ab Runde 2 nur wieder
  const arten = mischen(rnd, [0, 1, 2]);
  return liste.map((p, i) => bauen(stufe, p, raender[i], rnd, arten[i % 3]));
}

/** Selbstprüfung (für Tests): null = in Ordnung */
export function rundeFehler(r: DRunde): string | null {
  if (r.karten.length !== 4 || r.karten.filter((k) => k.ok).length !== 1) return "Karten";
  if (new Set(r.karten.map((k) => k.tex)).size !== 4) return "Karten doppelt";
  if (r.karten.some((k) => !k.ok && k.warum.length < 10)) return "Begründung fehlt";
  if (!r.karten.find((k) => k.ok)!.tex.startsWith(r.zielTex.slice(0, r.zielTex.indexOf("=")))) return "Zielfunktion";
  if (Math.abs(dA(r, r.xStern)) > 1e-9) return "A′ an xStern nicht 0";
  if (!(r.xStern > 0 && r.xStern < r.xEnde)) return "xStern außerhalb";
  // numerisches Maximum im erlaubten Bereich stimmt mit optimum() überein
  const bis = r.xmax !== null ? Math.min(r.xmax, r.xEnde) : r.xEnde;
  let best = 0, bx = 0;
  for (let i = 1; i <= 20000; i++) { const x = (bis * i) / 20000; const a = A(r, x); if (a > best) { best = a; bx = x; } }
  if (Math.abs(bx - optimum(r)) > 0.002) return `Optimum stimmt nicht (${bx} gegen ${optimum(r)})`;
  if (r.stufe === 3) {
    if (!(r.xmax! > 0 && r.xmax! < r.xEnde)) return "xmax außerhalb";
    if (randFall(r) && Math.abs(r.xmax! - r.xStern) < 0.4) return "Rand zu nah";
    if (!randFall(r) && r.xmax! - r.xStern < 0.4) return "Innenfall zu knapp";
  }
  // eine eingetippte, gerundete Lösung wird akzeptiert
  if (r.stufe === 2 && !urteilStelle(r, Math.round(r.xStern * 100) / 100).ok) return "zwei Stellen werden nicht akzeptiert";
  if (r.tol > 0.05) return "Toleranz";
  return null;
}
