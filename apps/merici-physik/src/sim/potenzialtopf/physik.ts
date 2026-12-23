// Physik-Kern des Potenzialtopfs (S19), ohne Grafik. Modell eines Elektrons im eindimensionalen Topf mit unendlich hohen Wänden der Breite L.
//   Energieniveaus:     E_n = n²·h² / (8·m·L²)
//   Wellenfunktionen:   ψ_n(x) = √(2/L) · sin(n·π·x / L),  |ψ_n|² ist die Aufenthaltswahrscheinlichkeitsdichte
//   Übergang n_i → n_f: Photon mit E = |E_i − E_f| und λ = h·c / E (Emission, wenn n_i > n_f, sonst Absorption)
// Farbstoffkette (Elektronengasmodell nach Kuhn): Nur für Cyanin-Farbstoffe mit durchgehender Kette aus Kohlenstoff- und Stickstoffatomen sinnvoll (Beispiel
// (CH₃)₂N–(CH=CH)ₖ–CH=N⁺(CH₃)₂ mit Z = k + 2). Die Kette hat b = 2·Z π-Elektronen (2·k aus den Doppelbindungen der Kette, 2 aus C=N⁺, 2 vom freien
// Elektronenpaar am anderen N). Der Topf reicht von N zu N und an jedem Ende eine Bindung weiter: L = b·0,139 nm. Jedes Niveau fasst zwei Elektronen: Die Niveaus 1 bis Z sind besetzt, die Lichtabsorption hebt ein Elektron von Z nach Z + 1.
// Das Modell ist eine grobe Näherung: Gegen die Literaturwerte (LITERATUR_CYANIN) liegt es bei Z = 3 bis 6 (k = 1 bis 4) um etwa 6 bis 14 % zu hoch. Für Polyene (Hexatrien,
// β-Carotin) passt es nicht. Bei Z ≥ 7 liegt die Absorption im Infrarot: Der Stoff ist für das Auge farblos, wie die Rechnung es zeigt, aber nicht genau vorhersagbar.
import { C_LICHT, E_LADUNG, H_PLANCK, M_ELEKTRON, spektralRgb } from "../kern/welle";

export const K = {
  /** Länge einer Bindung in der Kette in m */
  bindung: 0.139e-9,
  lMin: 0.2e-9, lMax: 2.0e-9,
  zMin: 2, zMax: 10,
  nMax: 5,
  /** Ablesegenauigkeit der Wellenlänge in der Messtabelle (4 gültige Ziffern) */
  ziffern: 4,
  trefferMax: 3000,
  /** Fotometer: Bereich des Monochromators in nm, Halbwertsbreite der Absorptionsbande (Gauß, Standardabweichung in nm), größte Extinktion */
  lamMin: 250, lamMax: 750, bandSigma: 30, eMax: 0.85,
  /** Streuung der Anzeige (Extinktion, ganze Spanne) und kleinste Extinktion, bei der ein Messwert übernommen wird */
  streuung: 0.008, eNennenswert: 0.1,
  /** größte Quantenzahl im Würfel */
  qMax: 3,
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
  /** Was das Bild im Versuch „Topf“ zeigt: 0 nur die Welle, 1 auch die Energien, 2 auch den Übergang mit Photon */
  zeig: number;
  /** |ψ|² als Kurve und Umschalter zeigen (0 oder 1) */
  dichte: number;
  /** Karte „Nachweise“ zeigen (0 oder 1) */
  nachweis: number;
  /** Zahl der Nachweise (Elektronen nacheinander) */
  treffer: number;
  /** Karte „Unbestimmtheit“ zeigen (0 oder 1) */
  unbest: number;
  /** Fotometer: Farbstoff (Zahl der Elektronenpaare Z, 3 bis 6) und eingestellte Wellenlänge in nm */
  farbstoff: number;
  lamP: number;
  /** Wasserstoff: 0 = 1s, 1 = 2s, 2 = 2p; Schnitt durch den Kern (0 oder 1) */
  orbital: number;
  schnitt: number;
  /** Würfel: Quantenzahlen 1 bis 3 */
  nx: number;
  ny: number;
  nz: number;
};

// Startbreite 0,8 nm: Der Übergang 2 → 1 liegt dann bei etwa 700 nm (rot, sichtbar). Bei 1,0 nm wäre es Infrarot (etwa 1100 nm).
export const START: TopfZustand = {
  versuch: 0, L: 0.8e-9, Z: 3, n: 2, von: 2, nach: 1, zeig: 2, dichte: 1, nachweis: 0, treffer: 0, unbest: 0, farbstoff: 3, lamP: 500, orbital: 0, schnitt: 0, nx: 1, ny: 1, nz: 1,
};

/** Gemessene Absorptionswellenlängen (nm, gerundet) von Cyaninen (CH₃)₂N–(CH=CH)ₖ–CH=N⁺(CH₃)₂ mit k = Z − 2 = 1 bis 4 (6, 8, 10 und 12 π-Elektronen), zum Vergleich mit dem Modell */
export const LITERATUR_CYANIN: Readonly<Record<number, number>> = { 3: 310, 4: 410, 5: 510, 6: 625 };
export const FARBSTOFFE = [3, 4, 5, 6] as const;
export const literaturLambda = (Z: number): number | null => LITERATUR_CYANIN[Z] ?? null;

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const raster = (v: number, s: number) => Number((Math.round(v / s) * s).toPrecision(8));
const zahl = (v: unknown, std: number) => (typeof v === "number" && Number.isFinite(v) ? v : std);

export function normalisiere(z: Partial<Record<string, number | boolean>>): TopfZustand {
  const ganz = (k: keyof TopfZustand, lo: number, hi: number) => Math.round(grenze(zahl(z[k], START[k]), lo, hi));
  const versuch = ganz("versuch", 0, 4);
  const Z = ganz("Z", K.zMin, K.zMax);
  // Kette: der Übergang ist immer vom höchsten besetzten Niveau Z zum nächsten Niveau Z + 1 (Absorption, Licht hebt das Elektron); gezeigt wird das obere Niveau
  const kette = versuch === 1;
  return {
    versuch,
    L: raster(grenze(zahl(z.L, START.L), K.lMin, K.lMax), 1e-11),
    Z,
    n: kette ? Z + 1 : ganz("n", 1, K.nMax),
    von: kette ? Z : ganz("von", 1, K.nMax),
    nach: kette ? Z + 1 : ganz("nach", 1, K.nMax),
    zeig: ganz("zeig", 0, 2),
    dichte: ganz("dichte", 0, 1),
    nachweis: ganz("nachweis", 0, 1),
    treffer: ganz("treffer", 0, K.trefferMax),
    unbest: ganz("unbest", 0, 1),
    farbstoff: ganz("farbstoff", 3, 6),
    lamP: ganz("lamP", K.lamMin, K.lamMax),
    orbital: ganz("orbital", 0, 2),
    schnitt: ganz("schnitt", 0, 1),
    nx: ganz("nx", 1, K.qMax),
    ny: ganz("ny", 1, K.qMax),
    nz: ganz("nz", 1, K.qMax),
  };
}

/** Zahl der π-Elektronen der Kette */
export const elektronenZahl = (z: Pick<TopfZustand, "Z">): number => 2 * z.Z;
/** Breite des Topfes: gewählter Wert oder Länge der Kette */
export const breite = (z: TopfZustand): number => (z.versuch === 1 ? elektronenZahl(z) * K.bindung : z.L);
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
    n: z.n,
    lambdaENm: lambdaElektron(z.n, L) * 1e9,
    // negativ, damit eine Bedingung „höchstens“ als „mindestens“ formuliert werden kann (Rückmeldung mit Richtung)
    minusLambdaENm: -lambdaElektron(z.n, L) * 1e9,
    minusLambdaNm: lam === null ? 0 : -lam * 1e9,
    treffer: z.treffer,
    orbital: z.orbital,
    wuerfelE: quadratSumme(z),
    wuerfelZustand: `${z.nx}${z.ny}${z.nz}`,
  };
}

// --------------------------------------------------------------------------- Elektron als Welle

/** Wellenlänge des Elektrons im Zustand n: n halbe Wellenlängen passen in den Topf */
export const lambdaElektron = (n: number, L: number): number => (2 * L) / n;
/** Ort und Impuls im Zustand n: Standardabweichungen (Ort in m, Impuls in kg·m/s) */
export const deltaX = (n: number, L: number): number => L * Math.sqrt(1 / 12 - 1 / (2 * n * n * Math.PI * Math.PI));
export const deltaP = (n: number, L: number): number => (n * H_PLANCK) / (2 * L);

// --------------------------------------------------------------------------- Fotometer

/** Extinktion einer verdünnten Lösung des Farbstoffs bei der Wellenlänge lam (nm): eine breite Bande um den gemessenen Wert, mit kleiner Streuung der Anzeige */
export const extinktion = (farbstoff: number, lam: number): number => {
  const d = (lam - LITERATUR_CYANIN[farbstoff]!) / K.bandSigma;
  return Math.max(0, K.eMax * Math.exp(-0.5 * d * d) + 0.012 + (zufall(Math.round(lam), 500 + farbstoff) - 0.5) * K.streuung);
};
/** Länge der Kette in Bindungslängen (gleich der Zahl der π-Elektronen) */
export const bindungsZahl = (farbstoff: number): number => 2 * farbstoff;
/** Bindungslänge d aus der Steigung (m je Bindung) der Geraden λ gegen b. Im Modell ist λ = (8·m·c·d²/h)·b²/(b+1), für b von 6 bis 12 wächst das je Bindung fast um 8·m·c·d²/h */
export const bindungAusSteigung = (s: number): number => Math.sqrt((s * H_PLANCK) / (8 * M_ELEKTRON * C_LICHT));
/** Ergebnis der gemessenen Wellenlängen (Ausgleichsgerade über alle vier Farbstoffe) */
export const bindungGemessen = (): number => {
  const xs = FARBSTOFFE.map(bindungsZahl), ys = FARBSTOFFE.map((z) => LITERATUR_CYANIN[z]! * 1e-9);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let sxy = 0, sxx = 0;
  xs.forEach((x, i) => { sxy += (x - mx) * (ys[i]! - my); sxx += (x - mx) ** 2; });
  return bindungAusSteigung(sxy / sxx);
};

// --------------------------------------------------------------------------- Nachweise (Zufall mit festem Keim, damit das Bild beim Neuzeichnen gleich bleibt)

export function zufall(i: number, keim: number): number {
  let t = (Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(keim + 7, 0x85ebca6b)) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Ort (als Bruchteil der Breite) des i-ten Nachweises im Zustand n: Umkehrung der Verteilungsfunktion von sin²(n·π·x) */
export function nachweisOrt(n: number, i: number, keim = n): number {
  const u = zufall(i, keim);
  let lo = 0, hi = 1;
  for (let k = 0; k < 30; k++) {
    const m = (lo + hi) / 2;
    if (m - Math.sin(2 * Math.PI * n * m) / (2 * Math.PI * n) < u) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}

/** Häufigkeiten der ersten `anzahl` Nachweise in `klassen` gleich breiten Abschnitten */
export function nachweisKlassen(n: number, anzahl: number, klassen: number): number[] {
  const h = new Array<number>(klassen).fill(0);
  for (let i = 0; i < anzahl; i++) h[Math.min(klassen - 1, Math.floor(nachweisOrt(n, i) * klassen))]! += 1;
  return h;
}

// --------------------------------------------------------------------------- Wasserstoff bis n = 2 (Längen in Bohr-Radien a₀)

export const ORBITALE = [
  { name: "1s", n: 1, rMax: 8 },
  { name: "2s", n: 2, rMax: 16 },
  { name: "2p", n: 2, rMax: 16 },
] as const;
/** Energie des Niveaus n im Wasserstoffatom in eV */
export const energieWasserstoff = (n: number): number => -13.6 / (n * n);
/** Wahrscheinlichkeitsdichte über dem Abstand r vom Kern (in 1/a₀), normiert */
export function radialDichte(orbital: number, r: number): number {
  if (orbital === 0) return 4 * r * r * Math.exp(-2 * r);
  if (orbital === 1) return (r * r * (2 - r) ** 2 * Math.exp(-r)) / 8;
  return (r ** 4 * Math.exp(-r)) / 24;
}

const CDF_SCHRITTE = 1200, CDF_ENDE = 30;
const cdfSpeicher: number[][] = [];
function cdf(orbital: number): number[] {
  let c = cdfSpeicher[orbital];
  if (!c) {
    c = [0];
    const d = CDF_ENDE / CDF_SCHRITTE;
    for (let i = 1; i <= CDF_SCHRITTE; i++) c.push(c[i - 1]! + radialDichte(orbital, (i - 0.5) * d) * d);
    const s = c[CDF_SCHRITTE]!;
    c = c.map((v) => v / s);
    cdfSpeicher[orbital] = c;
  }
  return c;
}

/** i-ter Nachweis im Atom: Ort in Einheiten von a₀ (z ist die Achse der 2p-Keule) */
export function atomPunkt(orbital: number, i: number): [number, number, number] {
  const c = cdf(orbital), u = zufall(i, 100 + orbital);
  let lo = 0, hi = CDF_SCHRITTE;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m]! < u) lo = m; else hi = m; }
  const d = CDF_ENDE / CDF_SCHRITTE;
  const r = (lo + (u - c[lo]!) / Math.max(1e-12, c[hi]! - c[lo]!)) * d;
  const w = 2 * zufall(i, 200 + orbital) - 1;
  const ct = orbital === 2 ? Math.cbrt(w) : w;
  const st = Math.sqrt(Math.max(0, 1 - ct * ct));
  const phi = 2 * Math.PI * zufall(i, 300 + orbital);
  return [r * st * Math.cos(phi), r * st * Math.sin(phi), r * ct];
}

// --------------------------------------------------------------------------- Würfel (dreidimensionaler Topf)

export const quadratSumme = (z: { nx: number; ny: number; nz: number }): number => z.nx * z.nx + z.ny * z.ny + z.nz * z.nz;
export const energieWuerfel = (z: { nx: number; ny: number; nz: number }, L: number): number => energieEv(1, L) * quadratSumme(z);
/** alle Zustände mit derselben Energie (Quantenzahlen bis qMax) */
export function gleicheEnergie(summe: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let a = 1; a <= K.qMax; a++) for (let b = 1; b <= K.qMax; b++) for (let c = 1; c <= K.qMax; c++) if (a * a + b * b + c * c === summe) out.push([a, b, c]);
  return out;
}
/** i-ter Nachweis im Würfel: Ort als Bruchteile der Kantenlänge (0 bis 1) */
export const wuerfelPunkt = (z: { nx: number; ny: number; nz: number }, i: number): [number, number, number] =>
  [nachweisOrt(z.nx, i, 11 + z.nx), nachweisOrt(z.ny, i, 23 + z.ny), nachweisOrt(z.nz, i, 37 + z.nz)];
