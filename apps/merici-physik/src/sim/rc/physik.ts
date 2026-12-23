// Physik-Kern des RC-Kreises (S5, zweiter Teil): Laden und Entladen eines Kondensators über einen Widerstand. Die Kurven kommen aus dem ODE-Löser
// (kern/schaltung.ts, im Panel); hier stehen Zustand, τ = R·C und die geschlossenen Lösungen für das Ablesen und die Prüfung. Alles in SI.
import { rcEntladenI, rcEntladenU, rcLadenI, rcLadenU } from "../kern/schaltung";

export const K = {
  rMin: 1e3, rMax: 1e5,
  cMin: 1e-5, cMax: 4.7e-4,
  uMin: 2, uMax: 12,
  tempi: [1, 2, 5],
  /** der Durchlauf endet nach so vielen Zeitkonstanten */
  laufTau: 6,
  /** Rechenschritte pro Zeitkonstante */
  schritteProTau: 500,
  /** Messauftrag „unbekannter Kondensator“: seine Kapazität in F */
  cX: 2.7e-4,
  /** dort läuft die Stoppuhr in Echtzeit bis so viele Sekunden (nicht bis 6τ, das verriete τ) */
  laufX: 120,
} as const;

export type RcZustand = {
  /** Widerstand in Ω */
  R: number;
  /** Kapazität in F */
  C: number;
  /** Spannung der Quelle in V */
  U0: number;
  /** false = Laden aus der Quelle, true = Entladen über den Widerstand */
  entladen: boolean;
  /** Ablaufgeschwindigkeit (1 = Grundtempo, in dem 5 Zeitkonstanten gut 10 Sekunden dauern) */
  tempo: number;
  /** Messen: 0 = „Messwert übernehmen“ trägt I selbst ein, 1 = I am Strommesser ablesen (Toleranz ein Teilstrich), 2 = ablesen (halber Teilstrich); das Level legt es fest, Standard 0 */
  ablesen: number;
  /** 1 = die Kapazität ist unbekannt (fester Wert, nirgends angezeigt), die Stoppuhr läuft in Echtzeit; das Level legt es fest, Standard 0 */
  unbekannt: number;
  /** Zeitachse in s: fest, die Uhr läuft dann in Echtzeit (Level, in denen man Aufbauten vergleicht). Fehlt sie, reicht die Achse bis 6τ. */
  fenster?: number;
  /** 1 = keine Hilfen, die etwas vorwegnehmen (τ-Zeile, Markierungen, Halbwertszeit, ln-Diagramm) */
  neutral?: number;
  /** Spannungsmesser statt Strommesser (nur mit `ablesen`): 1 = U_C ablesen, 2 = Zeit bis zur halben Startspannung messen */
  volt?: number;
};

export const START: RcZustand = { R: 1e4, C: 1e-4, U0: 6, entladen: false, tempo: 1, ablesen: 0, unbekannt: 0 };

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const runde = (v: number, schritt: number) => Number((Math.round(v / schritt) * schritt).toPrecision(10));
const naechster = (v: number, liste: readonly number[]) => liste.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), liste[0]!);
const zahl = (v: unknown, std: number) => (typeof v === "number" && Number.isFinite(v) ? v : std);

export function normalisiere(z: Partial<Record<string, number | boolean>>): RcZustand {
  const unbekannt = Math.min(1, Math.max(0, Math.round(zahl(z.unbekannt, START.unbekannt))));
  return {
    R: runde(grenze(zahl(z.R, START.R), K.rMin, K.rMax), 500),
    C: unbekannt ? K.cX : runde(grenze(zahl(z.C, START.C), K.cMin, K.cMax), 1e-5),
    U0: runde(grenze(zahl(z.U0, START.U0), K.uMin, K.uMax), 1),
    entladen: z.entladen === undefined ? START.entladen : !!z.entladen,
    tempo: naechster(zahl(z.tempo, START.tempo), K.tempi),
    ablesen: Math.min(2, Math.max(0, Math.round(zahl(z.ablesen, START.ablesen)))),
    unbekannt,
    ...(zahl(z.fenster, 0) > 0 ? { fenster: grenze(zahl(z.fenster, 0), 1, 120) } : {}),
    ...(zahl(z.neutral, 0) > 0 ? { neutral: 1 } : {}),
    ...(zahl(z.volt, 0) > 0 ? { volt: Math.min(2, Math.round(zahl(z.volt, 0))) } : {}),
  };
}

export const tau = (z: RcZustand): number => z.R * z.C;
/** Anfangsstrom U0/R */
export const strom0 = (z: RcZustand): number => z.U0 / z.R;
/** Spannung am Kondensator zur Zeit t */
export const uC = (z: RcZustand, t: number): number => (z.entladen ? rcEntladenU(z.U0, tau(z), t) : rcLadenU(z.U0, tau(z), t));
/** Betrag des Stroms zur Zeit t */
export const strom = (z: RcZustand, t: number): number => (z.entladen ? rcEntladenI(z.U0, z.R, tau(z), t) : rcLadenI(z.U0, z.R, tau(z), t));
/** Halbwertszeit des Stroms (und der Spannung beim Entladen) T½ = τ·ln(2) */
export const halbwert = (z: RcZustand): number => tau(z) * Math.LN2;
export const laufDauer = (z: RcZustand): number => (z.unbekannt ? K.laufX : z.fenster ?? K.laufTau * tau(z));

/** Simulationssekunden je echter Sekunde: Wo gemessen wird (Ablesen, feste Zeitachse), zeigt „normal“ Echtzeit, sonst dauert jeder Durchlauf etwa gleich lang.
 *  Beim Messen mit gedehnter oder geraffter Zeit sähe die Halbwertszeit bei jedem Aufbau gleich lang aus. */
export const zeitRate = (z: RcZustand): number => (z.unbekannt || z.fenster || z.ablesen ? z.tempo : (z.tempo * tau(z)) / 2);

/** Länge eines Einzelschritts in s. Beim Ablesen eine glatte Zahl (1, 2 oder 5 mal Zehnerpotenz), damit sich glatte Zeiten treffen lassen;
 *  bei der Halbwertsmessung höchstens 0,05 τ, damit kein Schritt das erlaubte Spannungsfenster (etwa 0,067 τ) überspringt. */
export function einzelSchritt(z: RcZustand): number {
  if (z.unbekannt) return 1;
  const grob = laufDauer(z) / (z.volt === 2 ? 120 : 60);
  if (!z.ablesen) return grob;
  const p = 10 ** Math.floor(Math.log10(grob));
  return Number(((grob >= 5 * p * 0.999 ? 5 : grob >= 2 * p * 0.999 ? 2 : 1) * p).toPrecision(6));
}

/** Rechenschritt der Uhr in s: höchstens τ/500 (bei fester Zeitachse höchstens etwa 3000 je Durchlauf, nie gröber als τ/20) und immer
 *  ein ganzer Teil des Einzelschritts, damit die angezeigte Zeit nach Einzelschritten glatt ist. Beim unbekannten Kondensator 1 ms. */
export function uhrSchritt(z: RcZustand): number {
  if (z.unbekannt) return 1e-3;
  const fein = z.fenster ? Math.min(tau(z) / 20, Math.max(tau(z) / K.schritteProTau, z.fenster / 3000)) : tau(z) / K.schritteProTau;
  const s = einzelSchritt(z);
  return s / Math.ceil(s / fein - 1e-6);
}

/** Halbwertsmessung: so nah muss der Spannungsmesser beim Anhalten an der halben Startspannung stehen (V) */
export const HALB_TOL = 0.1;
/** Ablesetoleranz am Spannungsmesser in V: ein halber Teilstrich im Bereich 10 V */
export const VOLT_TOL = 0.1;
/** Ladung, die insgesamt fließt: Q = C·U0 */
export const ladung = (z: RcZustand): number => z.C * z.U0;

export function kennzahlen(z: RcZustand): Record<string, number | string | boolean> {
  return { tau: tau(z), R: z.R, C: z.C, I0: strom0(z), halbwert: halbwert(z), Q: ladung(z), entladen: z.entladen };
}

export const ablesen = (v: number, stellen = 3): number => Number(v.toPrecision(stellen));

/** Nachkommastellen für Zeiten in s: unter 1 s drei, unter 10 s zwei, sonst eine */
export const zeitStellen = (v: number): number => (v < 1 ? 3 : v < 10 ? 2 : 1);

/** Mindestabstand zweier Messzeiten in Einheiten von τ: Sechs Zeiten decken so mindestens 2τ ab (5 · 0,4 τ) */
export const MESS_ABSTAND_TAU = 0.4;
