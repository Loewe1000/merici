// Physik-Kern des Potenzialtopfs (S19), ohne Grafik. Modell eines Elektrons im eindimensionalen Topf mit unendlich hohen Wänden der Breite L.
//   Energieniveaus:     E_n = n²·h² / (8·m·L²)
//   Wellenfunktionen:   ψ_n(x) = √(2/L) · sin(n·π·x / L),  |ψ_n|² ist die Aufenthaltswahrscheinlichkeitsdichte
//   Übergang n_i → n_f: Photon mit E = |E_i − E_f| und λ = h·c / E (Emission, wenn n_i > n_f, sonst Absorption)
// Farbstoffkette (Elektronengasmodell nach Kuhn): Nur für Cyanin-Farbstoffe mit durchgehender Kette aus Kohlenstoff- und Stickstoffatomen sinnvoll (Beispiel
// (CH₃)₂N–(CH=CH)ₖ–CH=N⁺(CH₃)₂ mit Z = k + 2). Die Kette hat N = 2·Z π-Elektronen, die sich frei entlang der Kette bewegen; sie ist
// L = (N + 1)·0,139 nm lang. Jedes Niveau fasst zwei Elektronen: Die Niveaus 1 bis Z sind besetzt, die Lichtabsorption hebt ein Elektron von Z nach Z + 1.
// Das Modell ist eine grobe Näherung: Gegen die Literaturwerte (LITERATUR_CYANIN) liegt es bei Z = 2 bis 5 um etwa 3 bis 12 % zu hoch. Für Polyene (Hexatrien,
// β-Carotin) passt es nicht. Bei Z ≥ 6 liegt die Absorption im Infrarot: Der Stoff ist für das Auge farblos, wie die Rechnung es zeigt, aber nicht genau vorhersagbar.
import { C_LICHT, E_LADUNG, H_PLANCK, M_ELEKTRON, spektralRgb } from "../kern/welle";

export const K = {
  /** Länge einer Bindung in der Kette in m */
  bindung: 0.139e-9,
  lMin: 0.2e-9, lMax: 2.0e-9,
  zMin: 2, zMax: 10,
  nMax: 5,
  /** Ablesegenauigkeit der Wellenlänge in der Messtabelle (4 gültige Ziffern) */
  ziffern: 4,
} as const;

export type TopfZustand = {
  /** 0 = Elektron im Topf, 1 = Farbstoffkette */
  versuch: number;
  /** Breite des Topfes in m (nur Versuch 0) */
  L: number;
  /** Zahl der Doppelbindungen der Kette (nur Versuch 1) */
  Z: number;
  /** angezeigter Zustand n */
  n: number;
  /** Übergang von Niveau von nach Niveau nach */
  von: number;
  nach: number;
};

// Startbreite 0,8 nm: Der Übergang 2 → 1 liegt dann bei etwa 700 nm (rot, sichtbar). Bei 1,0 nm wäre es Infrarot (etwa 1100 nm).
export const START: TopfZustand = { versuch: 0, L: 0.8e-9, Z: 3, n: 2, von: 2, nach: 1 };

/** Gemessene Absorptionswellenlängen (nm, gerundet) von Cyaninen (CH₃)₂N–(CH=CH)ₖ–CH=N⁺(CH₃)₂ mit k = Z − 2, zum Vergleich mit dem Modell */
export const LITERATUR_CYANIN: Readonly<Record<number, number>> = { 2: 310, 3: 410, 4: 510, 5: 625 };
export const literaturLambda = (Z: number): number | null => LITERATUR_CYANIN[Z] ?? null;

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const raster = (v: number, s: number) => Number((Math.round(v / s) * s).toPrecision(8));
const zahl = (v: unknown, std: number) => (typeof v === "number" && Number.isFinite(v) ? v : std);

export function normalisiere(z: Partial<Record<string, number | boolean>>): TopfZustand {
  const versuch = Math.round(grenze(zahl(z.versuch, START.versuch), 0, 1));
  const Z = Math.round(grenze(zahl(z.Z, START.Z), K.zMin, K.zMax));
  // Kette: der Übergang ist immer vom höchsten besetzten Niveau Z zum nächsten Niveau Z + 1 (Absorption, Licht hebt das Elektron); gezeigt wird das obere Niveau
  const kette = versuch === 1;
  return {
    versuch,
    L: raster(grenze(zahl(z.L, START.L), K.lMin, K.lMax), 1e-11),
    Z,
    n: kette ? Z + 1 : Math.round(grenze(zahl(z.n, START.n), 1, K.nMax)),
    von: kette ? Z : Math.round(grenze(zahl(z.von, START.von), 1, K.nMax)),
    nach: kette ? Z + 1 : Math.round(grenze(zahl(z.nach, START.nach), 1, K.nMax)),
  };
}

/** Zahl der π-Elektronen der Kette */
export const elektronenZahl = (z: Pick<TopfZustand, "Z">): number => 2 * z.Z;
/** Breite des Topfes: gewählter Wert oder Länge der Kette */
export const breite = (z: TopfZustand): number => (z.versuch === 1 ? (elektronenZahl(z) + 1) * K.bindung : z.L);
/** Zahl der gezeichneten Niveaus */
export const niveauZahl = (z: TopfZustand): number => (z.versuch === 1 ? z.Z + 2 : K.nMax);

/** Energie des n-ten Niveaus in J */
export const energie = (n: number, L: number): number => (n * n * H_PLANCK * H_PLANCK) / (8 * M_ELEKTRON * L * L);
export const energieEv = (n: number, L: number): number => energie(n, L) / E_LADUNG;
/** Wellenfunktion ψ_n(x) in 1/√m */
export const psi = (n: number, L: number, x: number): number => Math.sqrt(2 / L) * Math.sin((n * Math.PI * x) / L);
/** Aufenthaltswahrscheinlichkeitsdichte |ψ_n(x)|² in 1/m */
export const dichte = (n: number, L: number, x: number): number => (2 / L) * Math.sin((n * Math.PI * x) / L) ** 2;

/** Energie des Photons beim Übergang in J (immer positiv) */
export const photonEnergie = (von: number, nach: number, L: number): number => Math.abs(energie(von, L) - energie(nach, L));
/** Wellenlänge des Photons in m (null, wenn von = nach) */
export const photonLambda = (von: number, nach: number, L: number): number | null => (von === nach ? null : (H_PLANCK * C_LICHT) / photonEnergie(von, nach, L));
export const emission = (z: TopfZustand): boolean => z.von > z.nach;

/** Übergang der Kette, bei dem Licht absorbiert wird: Niveau Z nach Z + 1 */
export const kettenUebergang = (z: TopfZustand): { von: number; nach: number } => ({ von: z.Z, nach: z.Z + 1 });
/** Wellenlänge der Absorption der Kette in m */
export const kettenLambda = (z: TopfZustand): number => photonLambda(z.Z + 1, z.Z, breite(z))!;

/** angezeigte Wellenlänge des gewählten Übergangs in nm (4 gültige Ziffern) */
export const lambdaAblesen = (z: TopfZustand): number | null => {
  const l = photonLambda(z.von, z.nach, breite(z));
  return l === null ? null : Number((l * 1e9).toPrecision(K.ziffern));
};

/** Farbe des Lichts als Name; Ultraviolett und Infrarot ohne Farbe */
export function bereich(lam: number): "uv" | "sichtbar" | "ir" { const nm = lam * 1e9; return nm < 380 ? "uv" : nm > 780 ? "ir" : "sichtbar"; }
/** Farbe des Stoffs: Ergänzungsfarbe zum absorbierten Licht (null: farblos) */
export function stoffFarbe(lam: number): [number, number, number] | null {
  if (bereich(lam) !== "sichtbar") return null;
  const c = spektralRgb(lam);
  return [1 - 0.85 * c[0], 1 - 0.85 * c[1], 1 - 0.85 * c[2]];
}

export function kennzahlen(z: TopfZustand): Record<string, number | string | boolean> {
  const L = breite(z);
  const lam = photonLambda(z.von, z.nach, L);
  return {
    versuch: z.versuch,
    L: L * 1e9,
    E1: energieEv(1, L),
    En: energieEv(z.n, L),
    knoten: z.n - 1,
    uebergangEv: photonEnergie(z.von, z.nach, L) / E_LADUNG,
    lambdaNm: lam === null ? 0 : lam * 1e9,
    emission: emission(z),
    kettenLambdaNm: kettenLambda(z) * 1e9,
    elektronen: elektronenZahl(z),
  };
}
