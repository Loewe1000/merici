// Physik-Kern des elektromagnetischen Schwingkreises (S4): Zustand, Gerätedaten (Spule mit Windungszahl und Eisenkern), Perioden- und Dämpfungsgrößen,
// erzwungene Schwingung. Der Zeitverlauf selbst kommt vom ODE-Löser (kern/schaltung.ts, im Panel); hier stehen die Größen, die sich aus dem Zustand
// ergeben (L, T, δ, Resonanz). Alles in SI.
import { MU0, erzwungen, iFrei, schwingung, thomson, uCFrei, type Erzwungen, type Rlc, type Schwingung } from "../kern/schaltung";

export const K = {
  /** Spule: Querschnitt, Länge; der Eisenkern wirkt wie ein Faktor µ_r (offener Kern, vereinfacht) */
  A: 6e-4,
  l: 0.1,
  muKern: 8,
  windungen: [250, 500, 1000, 2000],
  cMin: 1e-7, cMax: 1e-5, cSchritt: 1e-7,
  rMax: 1000,
  uMin: 1, uMax: 12,
  /** Frequenz des Generators in drei Bereichen mit feinen Schritten: Die schärfste Resonanz (Q bis etwa 300, Halbwertsbreite ab etwa 3 Hz bei 1 kHz) bleibt mit 1 Hz Schritt einstellbar, die breiteren bei höheren Frequenzen mit gröberem Schritt */
  fBaender: [
    { min: 100, max: 2000, schritt: 1, name: "100 Hz bis 2 kHz" },
    { min: 2000, max: 6000, schritt: 5, name: "2 kHz bis 6 kHz" },
    { min: 6000, max: 25000, schritt: 50, name: "6 kHz bis 25 kHz" },
  ],
  /** kleinste und größte Frequenz über alle Bereiche */
  fMin: 100, fMax: 25000,
  /** Zeitbasis (s pro Kästchen), 10 Kästchen nebeneinander */
  zeitbasen: [2e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3, 2e-3],
  /** Zeitdehnung: Der Vorgang läuft so viel langsamer als in Wirklichkeit */
  dehnungen: [100, 1000, 10000],
  kaesten: 10,
  /** Frequenzmessung: höchstens so viele Schwingungen auf einmal */
  anzahlMax: 8,
  /** kleinster Widerstand bei erzwungener Schwingung (jede Spule hat etwas Widerstand) */
  rMinErzwungen: 5,
  /** fester Zeitschritt der Rechnung */
  ds: 1e-6,
  /** Ablesen von T am Standbild des Oszilloskops (Kästchen der Zeitachse): im Einstieg ein Fünftel Kästchen, sonst ein Zehntel, höchstens aber 2 % der Periodendauer (dafür liest man über mehrere Perioden ab und teilt) */
  ableseTol: { einstieg: 0.3, ohne: 0.1, relMax: 0.02 },
} as const;

export type SchwingZustand = {
  /** Kapazität in F */
  C: number;
  /** Windungszahl der Spule */
  n: number;
  /** Eisenkern in der Spule */
  kern: boolean;
  /** Widerstand in Ω */
  R: number;
  /** Spannung des Netzgeräts in V */
  U0: number;
  /** Umschalter: false = Laden, true = Schwingen */
  schwingen: boolean;
  /** 0 = freie Schwingung, 1 = erzwungene Schwingung (Generator) */
  betrieb: number;
  /** Frequenzbereich des Generators: Nummer in K.fBaender (0 = 100 Hz bis 2 kHz, 1 = 2 bis 6 kHz, 2 = 6 bis 25 kHz) */
  fBand: number;
  /** Frequenz des Generators in Hz */
  fG: number;
  /** Amplitude des Generators in V */
  UG: number;
  zeitbasis: number;
  dehnung: number;
  /** Einzelschuss: der Schirm hält nach einem Durchlauf an */
  einzel: boolean;
  /** Messen: 0 = „Messwert übernehmen“ trägt T selbst ein, 1 = T am Standbild ablesen (mit Maxima-Linien, großzügigere Toleranz), 2 = ablesen ohne Hilfslinien, 3 = die Dauer mehrerer Schwingungen ablesen (Frequenzmessung) (das Level legt es fest, Standard 0) */
  ablesen: number;
  /** nur bei ablesen 3: Zahl der Schwingungen, deren Dauer abgelesen wird */
  anzahl: number;
  /** Kernfaktor: um so viel vergrößert der Eisenkern die Induktivität (Standard K.muKern; ein Messauftrag nimmt einen unbekannten Kern) */
  mu: number;
  /** 1 = schlichte Ansicht für den Kurs: ohne Zeitdehnung, Einzelschuss und ohne Periodendauer als Zahl in der Schaltung */
  schlicht: number;
  /** Vergleich mit dem Feder-Masse-Pendel anbieten (im Kurs erst, wenn er eingeführt ist) */
  pendel: boolean;
};

export const START: SchwingZustand = {
  C: 2e-6, n: 1000, kern: false, R: 0, U0: 6, schwingen: false, betrieb: 0, fBand: 0, fG: 1300, UG: 4, zeitbasis: 1e-4, dehnung: 1000, einzel: false, ablesen: 0, anzahl: 1, mu: K.muKern, schlicht: 0, pendel: true,
};

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const runde = (v: number, schritt: number) => Number((Math.round(v / schritt) * schritt).toPrecision(10));
const naechster = (v: number, liste: readonly number[]) => liste.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), liste[0]!);
const zahl = (v: unknown, std: number) => (typeof v === "number" && Number.isFinite(v) ? v : std);

/** Grenzen und Schritt des Generator-Reglers im gewählten Frequenzbereich */
export const fBereich = (band: number): { min: number; max: number; schritt: number; name: string } =>
  K.fBaender[Math.min(K.fBaender.length - 1, Math.max(0, Math.round(band)))]!;
/** Nummer des Frequenzbereichs, in dem f liegt (bei Grenzwerten der tiefere); außerhalb aller Bereiche null */
export const bandVon = (f: number): number | null => { const k = K.fBaender.findIndex((b) => f >= b.min && f <= b.max); return k < 0 ? null : k; };

export function normalisiere(z: Partial<Record<string, number | boolean>>): SchwingZustand {
  const betrieb = zahl(z.betrieb, START.betrieb) >= 0.5 ? 1 : 0;
  const fBand = Math.min(K.fBaender.length - 1, Math.max(0, Math.round(zahl(z.fBand, START.fBand))));
  const fb = fBereich(fBand);
  const rMin = betrieb === 1 ? K.rMinErzwungen : 0;
  return {
    C: runde(grenze(zahl(z.C, START.C), K.cMin, K.cMax), K.cSchritt),
    n: naechster(zahl(z.n, START.n), K.windungen),
    kern: z.kern === undefined ? START.kern : !!z.kern,
    R: grenze(runde(zahl(z.R, START.R), 1), rMin, K.rMax),
    U0: runde(grenze(zahl(z.U0, START.U0), K.uMin, K.uMax), 0.5),
    schwingen: z.schwingen === undefined ? START.schwingen : !!z.schwingen,
    betrieb,
    fBand,
    fG: runde(grenze(zahl(z.fG, START.fG), fb.min, fb.max), fb.schritt),
    UG: runde(grenze(zahl(z.UG, START.UG), K.uMin, K.uMax), 0.5),
    zeitbasis: naechster(zahl(z.zeitbasis, START.zeitbasis), K.zeitbasen),
    dehnung: naechster(zahl(z.dehnung, START.dehnung), K.dehnungen),
    einzel: z.einzel === undefined ? START.einzel : !!z.einzel,
    ablesen: Math.min(3, Math.max(0, Math.round(zahl(z.ablesen, START.ablesen)))),
    anzahl: grenze(Math.round(zahl(z.anzahl, START.anzahl)), 1, K.anzahlMax),
    mu: grenze(zahl(z.mu, START.mu), 2, 20),
    schlicht: zahl(z.schlicht, START.schlicht) >= 0.5 ? 1 : 0,
    pendel: z.pendel === undefined ? START.pendel : !!z.pendel,
  };
}

/** Induktivität der Spule L = µ0·µr·n²·A/l */
export const induktivitaet = (n: number, kern: boolean, mu: number = K.muKern): number => MU0 * (kern ? mu : 1) * n * n * K.A / K.l;

export const kreis = (z: SchwingZustand): Rlc => ({ R: z.R, L: induktivitaet(z.n, z.kern, z.mu), C: z.C });
export const eigenschaften = (z: SchwingZustand): Schwingung => schwingung(kreis(z));
/** Periodendauer der freien Schwingung (mit Dämpfung); Infinity, wenn der Kreis nicht schwingt */
export const periode = (z: SchwingZustand): number => eigenschaften(z).T;
export const periodeThomson = (z: SchwingZustand): number => thomson(induktivitaet(z.n, z.kern, z.mu), z.C);
/** Größter Widerstand, bei dem die gedämpfte Periode höchstens 1 % länger ist als nach Thomson (R = rKrit · √(1 − 1/1,01²)) */
export const rGrenzeThomson = (z: SchwingZustand): number => eigenschaften(z).rKrit * Math.sqrt(1 - 1 / 1.01 ** 2);
export const resonanzfrequenz = (z: SchwingZustand): number => 1 / (2 * Math.PI * Math.sqrt(induktivitaet(z.n, z.kern, z.mu) * z.C));
export const erzwungenAmplitude = (z: SchwingZustand, f = z.fG): Erzwungen => erzwungen(kreis(z), z.UG, f);

/** Das Fenster des Schirms in s */
export const fenster = (z: SchwingZustand): number => z.zeitbasis * K.kaesten;
/** Strom, den der Schirm zeigt (A): die Stromstärke ist am Schirm als Spannung über einem kleinen Messwiderstand zu sehen */
export const stromMax = (z: SchwingZustand): number => {
  const p = kreis(z);
  return z.betrieb === 1 ? erzwungenAmplitude(z).iAmp : z.U0 * Math.sqrt(p.C / p.L);
};

/** schöne Stufe (1, 2, 5 mal Zehnerpotenz), die mindestens `v` beträgt */
export function niceStufe(v: number): number {
  if (!(v > 0)) return 1;
  const e = Math.floor(Math.log10(v));
  const f = v / 10 ** e;
  const s = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return s * 10 ** e;
}
/** Spannung je Kästchen (V) und Strom je Kästchen (A) so, dass die Kurve höchstens drei Kästchen hoch ausschlägt */
export const voltProKasten = (z: SchwingZustand): number => niceStufe((z.betrieb === 1 ? Math.max(z.UG, erzwungenAmplitude(z).uCAmp) : z.U0) / 3);
export const ampereProKasten = (z: SchwingZustand): number => niceStufe(stromMax(z) / 3);

export function kennzahlen(z: SchwingZustand): Record<string, number | string | boolean> {
  const e = eigenschaften(z);
  const L = induktivitaet(z.n, z.kern, z.mu);
  return {
    L, C: z.C, R: z.R, U0: z.U0, T: e.T, f: e.T === Infinity ? 0 : 1 / e.T, delta: e.delta, rKrit: e.rKrit,
    /** Zahl der Schwingungen, die auf den Schirm passen (Schirmdauer durch Periodendauer) */
    perioden: e.T === Infinity ? 0 : fenster(z) / e.T,
    schwingt: z.betrieb === 0 && z.schwingen && e.wd > 0,
    laedt: z.betrieb === 0 && !z.schwingen,
    aperiodisch: e.wd === 0,
    erzwungen: z.betrieb === 1,
    f0: resonanzfrequenz(z),
    verhaeltnis: erzwungenAmplitude(z).verhaeltnis,
    abstandResonanz: z.betrieb === 1 ? Math.abs(z.fG - resonanzfrequenz(z)) / resonanzfrequenz(z) : 9,
    energie: 0.5 * z.C * z.U0 * z.U0,
  };
}

/** Auf drei Stellen gerundet ablesen (Oszilloskop) */
export const ablesen = (v: number, stellen = 3): number => Number(v.toPrecision(stellen));

/** Toleranz der Ablesung von T in s (Standbild des Oszilloskops): Kästchen mal Zeitbasis, ab Stufe 2 höchstens `relMax` der Periodendauer */
export const ableseToleranz = (z: SchwingZustand): number => {
  const roh = (z.ablesen === 1 ? K.ableseTol.einstieg : K.ableseTol.ohne) * z.zeitbasis;
  return z.ablesen === 1 ? roh : Math.min(roh, K.ableseTol.relMax * periode(z));
};

/** Toleranz beim Ablesen der Dauer von `anzahl` Schwingungen in s: ein Zehntel Kästchen, höchstens `relMax` der Dauer */
export const dauerToleranz = (z: SchwingZustand): number => Math.min(K.ableseTol.ohne * z.zeitbasis, K.ableseTol.relMax * z.anzahl * periode(z));

/** Spannung am Kondensator und Strom der freien Schwingung zur Zeit t (geschlossene Lösung, für das Standbild) */
export const standbildKurve = (z: SchwingZustand, t: number): { uC: number; i: number } => ({ uC: uCFrei(kreis(z), z.U0, t), i: iFrei(kreis(z), z.U0, t) });

/** Zeiten der Maxima von U_C im Fenster des Schirms in Kästchen (0, T, 2T, …); leer, wenn der Kreis nicht schwingt */
export const maximaInKaesten = (z: SchwingZustand): number[] => {
  const T = periode(z);
  if (!Number.isFinite(T)) return [];
  const out: number[] = [];
  for (let k = 0; k * T <= fenster(z) * (1 + 1e-9) && k < 400; k++) out.push((k * T) / z.zeitbasis);
  return out;
};
