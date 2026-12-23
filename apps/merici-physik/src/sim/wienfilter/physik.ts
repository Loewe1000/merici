// Physik-Kern zu Wien-Filter und Massenspektrometer, ohne Grafik. Alles in SI, außer wo der Name es anders sagt.
//
// Versuch 0, Ablenkröhre: Elektronen fliegen in +x. Im Bereich 0 ≤ x ≤ L liegen ein Kondensatorfeld E in +y (untere Platte positiv,
//   die elektrische Kraft auf Elektronen zeigt also nach unten) und ein Magnetfeld B in +z (zum Betrachter, die Lorentzkraft zeigt nach oben):
//   F_y = e · (v · B − E). Geradeaus genau für v = E / B. Danach Blende (wahlweise) und Ende des Leuchtschirms bei x = xs.
// Versuch 1, Massenspektrometer: einfach positiv geladene Ionen aller Geschwindigkeiten, Geschwindigkeitsfilter v = E / B, danach
//   Halbkreis im selben Magnetfeld: r = m · v / (e · B). Die Ionen treffen den Detektor im Abstand x = 2r = 2 · m · U / (e · d · B²) vom Spalt.
import { E_LADUNG, M_ELEKTRON, MU0, integriere, type FeldFn } from "../kern/teilchen";

export const U_ATOM = 1.6605390666e-27;

export const K = {
  e: E_LADUNG,
  m: M_ELEKTRON,
  /** Ablenkröhre: Plattenabstand, Länge des Feldbereichs, Blende und Schirmende (m) */
  d: 0.05,
  L: 0.1,
  xBlende: 0.12,
  blendeHalb: 0.002,
  xs: 0.2,
  schirmHalb: 0.045,
  /** Helmholtzspulen der Ablenkröhre */
  spule: { n: 320, R: 0.068 },
  /** gemischte Quelle: Geschwindigkeiten der drei Elektronensorten */
  gemischt: [2.0e7, 2.5e7, 3.0e7],
  /** verdeckte Beschleunigungsspannung im Messauftrag */
  geheimUB: 2350,
  /** Massenspektrometer: Plattenabstand des Filters und Detektorbereich (m) */
  d2: 0.01,
  detMin: 0.02,
  detMax: 0.4,
  /** Breite (Standardabweichung) eines Peaks am Detektor */
  sigma: 0.0012,
};

export interface Isotop { massenzahl: number; u: number; anteil: number }
/** 0: Neon, 1: unbekannte Probe (Magnesium) */
export const PROBEN: { name: string; isotope: Isotop[] }[] = [
  { name: "Neon", isotope: [{ massenzahl: 20, u: 19.992, anteil: 0.905 }, { massenzahl: 21, u: 20.994, anteil: 0.003 }, { massenzahl: 22, u: 21.991, anteil: 0.092 }] },
  { name: "unbekannt", isotope: [{ massenzahl: 24, u: 23.985, anteil: 0.79 }, { massenzahl: 25, u: 24.986, anteil: 0.1 }, { massenzahl: 26, u: 25.983, anteil: 0.11 }] },
];

export type WienZustand = {
  versuch: number;
  /** Ablenkröhre */
  UB: number; UK: number; I: number; blende: boolean; quelle: number; geheim: number;
  /** Massenspektrometer: Filterspannung in V, Magnetfeld in mT, Probe */
  U2: number; Bm: number; probe: number;
};

export const START: WienZustand = { versuch: 0, UB: 2000, UK: 0, I: 0, blende: false, quelle: 0, geheim: 0, U2: 400, Bm: 300, probe: 0 };

export function normalisiere(z: Partial<Record<string, number | boolean>>): WienZustand {
  const zahl = (k: keyof WienZustand, lo: number, hi: number, schritt: number) => {
    const v = z[k];
    const x = typeof v === "number" && Number.isFinite(v) ? v : (START[k] as number);
    return Number((Math.round(Math.min(hi, Math.max(lo, x)) / schritt) * schritt).toFixed(6));
  };
  return {
    versuch: zahl("versuch", 0, 1, 1), UB: zahl("UB", 1000, 4000, 50), UK: zahl("UK", 0, 5000, 10), I: zahl("I", 0, 1, 0.01),
    blende: typeof z.blende === "boolean" ? z.blende : START.blende, quelle: zahl("quelle", 0, 1, 1), geheim: zahl("geheim", 0, 1, 1),
    U2: zahl("U2", 100, 1000, 10), Bm: zahl("Bm", 200, 500, 5), probe: zahl("probe", 0, 1, 1),
  };
}

/** Magnetfeld der Spulen der Ablenkröhre (T) */
export const spulenB = (I: number) => (Math.pow(0.8, 1.5) * MU0 * K.spule.n * I) / K.spule.R;
export const tempo = (UB: number) => Math.sqrt((2 * K.e * UB) / K.m);
export const tempoVon = (z: WienZustand) => tempo(z.geheim ? K.geheimUB : z.UB);
export const feldE = (UK: number) => UK / K.d;

export interface Spur {
  v: number;
  /** x, y, z hintereinander */
  punkte: number[];
  ende: "platte" | "blende" | "schirm" | "vorbei";
  /** Ablenkung am Schirmende in m (nur ende „schirm“) */
  y: number | null;
}

/** Bahn eines Elektrons mit der Startgeschwindigkeit v durch die Ablenkröhre */
export function spur(v: number, UK: number, I: number, blende: boolean): Spur {
  const E = feldE(UK), B = spulenB(I);
  const feld: FeldFn = (x, _y, _z, out) => {
    const drin = x >= 0 && x <= K.L;
    out.E[0] = 0; out.E[1] = drin ? E : 0; out.E[2] = 0;
    out.B[0] = 0; out.B[1] = 0; out.B[2] = drin ? B : 0;
  };
  let y: number | null = null;
  const dt = K.L / v / 250;
  // Der Integrator setzt die Geschwindigkeit nur für das Magnetfeld um einen halben Schritt zurück: Den Anteil des E-Felds ziehen wir hier selbst ab
  const b = integriere({
    ladung: -K.e, masse: K.m, ort: [0, 0, 0], v: [v, ((K.e * E) / K.m) * (dt / 2), 0], feld, dt, maxSchritte: 1500, jeder: 5,
    stopp: (x, yy, _z, xa, ya) => {
      const bei = (grenze: number) => (grenze - xa) / (x - xa);
      if (x <= K.L + 1e-9 && Math.abs(yy) > K.d / 2) return { grund: "platte", t: (Math.sign(yy) * K.d / 2 - ya) / (yy - ya) };
      if (blende && xa < K.xBlende && x >= K.xBlende && Math.abs(ya + (yy - ya) * bei(K.xBlende)) > K.blendeHalb) return { grund: "blende", t: bei(K.xBlende) };
      if (x >= K.xs) { const yEnde = ya + (yy - ya) * bei(K.xs); if (Math.abs(yEnde) <= K.schirmHalb) y = yEnde; return { grund: y === null ? "vorbei" : "schirm", t: bei(K.xs) }; }
      return null;
    },
  });
  const ende = (["platte", "blende", "schirm"].includes(b.ende) ? b.ende : "vorbei") as Spur["ende"];
  return { v, punkte: b.punkte, ende, y };
}

/** Alle Spuren des Zustands: eine (Glühkathode) oder drei (gemischte Quelle). Ohne Ablenkröhre leer. */
export function spuren(z: WienZustand): Spur[] {
  if (z.versuch !== 0) return [];
  return (z.quelle === 1 ? K.gemischt : [tempoVon(z)]).map((v) => spur(v, z.UK, z.I, z.blende));
}

// ---------------------------------------------------------------------------
// Massenspektrometer

/** Geschwindigkeit, die der Filter durchlässt (m/s) */
export const filterTempo = (z: WienZustand) => z.U2 / K.d2 / (z.Bm / 1000);
/** Auftreffort auf dem Detektor, gemessen vom Spalt (m) */
export const trefferOrt = (u: number, z: WienZustand) => (2 * u * U_ATOM * filterTempo(z)) / (K.e * (z.Bm / 1000));

export interface Peak extends Isotop { x: number; sichtbar: boolean }
export const peaks = (z: WienZustand): Peak[] => PROBEN[z.probe]!.isotope.map((i) => {
  const x = trefferOrt(i.u, z);
  return { ...i, x, sichtbar: x >= K.detMin && x <= K.detMax };
});
/** häufigstes Isotop, falls es den Detektor trifft */
export const hauptPeak = (z: WienZustand): Peak | null => {
  const p = [...peaks(z)].sort((a, b) => b.anteil - a.anteil)[0]!;
  return p.sichtbar ? p : null;
};
/** Signal des Detektors am Ort x (m): 1 = Höhe eines Peaks mit Anteil 100 %, dazu ein schwacher Untergrund */
export function signal(x: number, ps: readonly Peak[]): number {
  let s = 0.006 * (1.4 + Math.sin(x * 2310) + Math.sin(x * 5170 + 1.3) * 0.6);
  for (const p of ps) s += p.anteil * Math.exp(-((x - p.x) ** 2) / (2 * K.sigma ** 2));
  return s;
}
