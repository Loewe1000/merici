// Radioaktivität messen: reine Rechnung (SI), ohne Grafik. Vier Aufbauten auf einem Tisch:
//   0 Messschiene (Präparat, Absorber, Zählrohr), 1 Ablenkung im Magnetfeld, 2 Zerfall eines Präparats aus dem Generator, 3 Halbleiterdetektor mit Impulshöhenspektrum.
// Die Zählraten sind Schulwerte (einige 10 bis 1000 je Sekunde), die Streuung ist echte Zählstatistik (Poisson), fest aus (lauf, Einstellung) bestimmt.
import { impulse, ZAEHLROHR } from "../kern/geraete";
import { poisson } from "../kern/zufall";
import type { SimZustand } from "../kern/typen";

export interface RaZustand extends Record<string, number | boolean> {
  labor: number; versuch: number; praep: number; d: number; s: number; x: number; tor: number; theta: number; feld: number;
  nuk: number; tempo: number; abzug: number; quelle: number; kanal: number; lauf: number; netto: number;
  /** 1: Präparat noch nicht abgefüllt, die Uhr wartet */
  warten: number;
  /** richtig gesetzte Schritte der Zerfallsreihe (Radium-Präparat) */
  kette: number;
}

export const START: RaZustand = { labor: 1, versuch: 0, praep: 2, d: 0.05, s: 0, x: 0.005, tor: 10, theta: 0, feld: 0, nuk: 0, tempo: 5, abzug: 0, quelle: 0, kanal: 500, lauf: 1, netto: 1, warten: 0, kette: 0 };

export const K = {
  dMin: 0.02, dMax: 0.3, xMin: 0.0005, xMax: 0.03, thetaMax: 60,
  /** Reichweite der α-Strahlung in Luft (m) */
  alphaLuft: 0.04,
  /** Halbwertsdicke der γ-Strahlung (Cs-137) in Blei und Aluminium (m) */
  dhBlei: 0.006, dhAlu: 0.035,
  /** Ablenkwinkel der β-Strahlung im Magnetfeld (Grad) */
  betaWinkel: 28,
  /** Torzeit beim Zerfall (s) und Länge eines Versuchs (s) */
  gatter: 10, dauer: 600,
  /** Zählzeit der Nullmessung (s) */
  nullDauer: 100,
  /** Energie je Kanal im Spektrum (MeV) */
  jeKanal: 0.0095, kanaele: 1000,
};

export const PRAEPARATE = [
  { wert: 0, name: "keines", kurz: "kein Präparat" },
  { wert: 1, name: "A (Americium-241)", kurz: "A" },
  { wert: 2, name: "B (Strontium-90)", kurz: "B" },
  { wert: 3, name: "C (Cäsium-137, Kapsel)", kurz: "C" },
  { wert: 4, name: "X (unbekannt)", kurz: "X" },
] as const;

export const STOFFE = ["kein Absorber", "Papier", "Aluminium", "Blei"] as const;

/** Halbwertszeiten (s) der Präparate im Generator: Protactinium-234m und das unbekannte Präparat */
export const NUKLIDE = [{ name: "Protactinium-Generator", T: 70, rate0: 60 }, { name: "Präparat Y", T: 153, rate0: 30 }] as const;

/** Linien der α-Strahler (MeV): das Dreinuklid-Präparat zum Kalibrieren und ein unbekanntes Präparat */
export const DREINUKLID = [{ name: "Pu-239", E: 5.155 }, { name: "Am-241", E: 5.486 }, { name: "Cm-244", E: 5.805 }] as const;
export const UNBEKANNT_E = 7.687;
/** α-Linien eines lange gelagerten Radium-226-Präparats: Radium und seine α-strahlenden Folgekerne (MeV) */
export const RADIUMREIHE = [{ name: "Ra-226", E: 4.784 }, { name: "Rn-222", E: 5.49 }, { name: "Po-218", E: 6.002 }, { name: "Po-214", E: 7.687 }] as const;

export function normalisiere(z: Partial<SimZustand>): RaZustand {
  const zahl = (id: keyof typeof START, lo: number, hi: number, schritt: number) => {
    const v = z[id as string];
    const w = typeof v === "number" && Number.isFinite(v) ? v : (START[id] as number);
    return Number((Math.round(Math.min(hi, Math.max(lo, w)) / schritt) * schritt).toPrecision(10));
  };
  return {
    labor: zahl("labor", 0, 1, 1), versuch: zahl("versuch", 0, 3, 1), praep: zahl("praep", 0, 4, 1), d: zahl("d", K.dMin, K.dMax, 0.005),
    s: zahl("s", 0, 3, 1), x: zahl("x", K.xMin, K.xMax, 0.0005), tor: zahl("tor", 10, 100, 10), theta: zahl("theta", -K.thetaMax, K.thetaMax, 2),
    feld: zahl("feld", -1, 1, 1), nuk: zahl("nuk", 0, 1, 1), tempo: zahl("tempo", 1, 10, 1), abzug: zahl("abzug", 0, 1, 0.01),
    quelle: zahl("quelle", 0, 2, 1), kanal: zahl("kanal", 0, K.kanaele, 1), lauf: zahl("lauf", 1, 1e6, 1), netto: zahl("netto", 0, 1, 1), warten: zahl("warten", 0, 1, 1),
    kette: zahl("kette", 0, 6, 1),
  };
}

// ---------------------------------------------------------------- Absorption und Abstand

/** Durchgelassener Anteil je Strahlungsart */
export function durchlass(art: "alpha" | "beta" | "gamma", s: number, x: number): number {
  if (s === 0) return 1;
  if (art === "alpha") return 0;
  if (art === "beta") {
    if (s === 1) return 0.85;
    // Bremsung im Stoff: bei Aluminium Reichweite etwa 4 mm, bei Blei unter 1 mm
    const reichweite = s === 2 ? 0.0045 : 0.0009;
    return x >= reichweite ? 0 : Math.exp(-x / (reichweite / 5)) * (1 - x / reichweite);
  }
  if (s === 1) return 1;
  return 2 ** (-x / (s === 3 ? K.dhBlei : K.dhAlu));
}

/** Anteil, der von der α-Strahlung nach d Metern Luft noch ankommt */
export const alphaLuft = (d: number): number => (d <= K.alphaLuft - 0.005 ? 1 : d >= K.alphaLuft + 0.003 ? 0 : (K.alphaLuft + 0.003 - d) / 0.008);

/** Zählrate des Präparats am Zählrohr (ohne Nulleffekt) auf der Messschiene, je Sekunde */
export function rateSchiene(z: RaZustand): number {
  const g = (0.05 / z.d) ** 2;
  const a = 40 * (0.05 / z.d) ** 2 * alphaLuft(z.d) * durchlass("alpha", z.s, z.x) * 5;
  const b = (s: number) => s * g * durchlass("beta", z.s, z.x);
  const c = (s: number) => s * g * durchlass("gamma", z.s, z.x);
  switch (z.praep) {
    case 1: return a;
    case 2: return b(150);
    case 3: return c(80);
    case 4: return b(100) + c(40);
    default: return 0;
  }
}

const glocke = (w: number, mitte: number, breite: number) => Math.exp(-(((w - mitte) / breite) ** 2));

/** Zählrate am schwenkbaren Zählrohr hinter dem Magneten, je Sekunde. Winkel positiv: in Flugrichtung nach rechts */
export function rateMagnet(z: RaZustand): number {
  switch (z.praep) {
    case 1: return 120 * glocke(z.theta, 0.6 * z.feld, 8);
    case 2: return z.feld === 0 ? 90 * glocke(z.theta, 0, 11) : 60 * glocke(z.theta, K.betaWinkel * z.feld, 15);
    case 3: return 40 * glocke(z.theta, 0, 9);
    case 4: return 40 * glocke(z.theta, 0, 9) + (z.feld === 0 ? 70 * glocke(z.theta, 0, 11) : 45 * glocke(z.theta, K.betaWinkel * z.feld, 15));
    default: return 0;
  }
}

export const rate = (z: RaZustand): number => (z.versuch === 1 ? rateMagnet(z) : rateSchiene(z));

/** feste Kennzahl der Einstellung: gleiche Einstellung im gleichen Lauf zeigt denselben Zählwert */
const schluessel = (z: RaZustand): number => {
  const t = `${z.versuch}|${z.praep}|${z.d}|${z.s}|${z.s > 1 ? z.x : 0}|${z.tor}|${z.versuch === 1 ? `${z.theta}|${z.feld}` : ""}`;
  let h = 7;
  for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) >>> 0;
  return h % 100000;
};

/** Impulse einer Torzeit auf der Schiene oder hinter dem Magneten */
export const zaehlung = (z: RaZustand): number => impulse(rate(z), z.tor, z.lauf, schluessel(z));

/** Nullmessung: Impulse ohne Präparat in 100 s */
export const nullmessung = (lauf: number): number => impulse(0, K.nullDauer, lauf, 4711);

// ---------------------------------------------------------------- Zerfall

/** erwartete Impulse im Zeitfenster [t1, t2] (Sekunden nach dem Abfüllen), mit Nulleffekt */
export const erwartetZerfall = (nuk: number, t1: number, t2: number): number => {
  const n = NUKLIDE[nuk]!;
  return (n.rate0 * n.T / Math.LN2) * (2 ** (-t1 / n.T) - 2 ** (-t2 / n.T)) + ZAEHLROHR.nulleffekt * (t2 - t1);
};

/** Zahl der abgeschlossenen Torzeiten zur Zeit t */
export const fensterZahl = (t: number): number => Math.floor((t + 1e-6) / K.gatter);

export interface Fenster { k: number; /** Mitte des Fensters (s) */ t: number; N: number }
export const fenster = (z: RaZustand, k: number): Fenster => ({
  k, t: (k - 0.5) * K.gatter, N: poisson(erwartetZerfall(z.nuk, (k - 1) * K.gatter, k * K.gatter), z.lauf + 911 + z.nuk * 13, k),
});

// ---------------------------------------------------------------- Spektrum

export interface Linie { E: number; kanal: number; hoehe: number; bekannt: boolean; name: string }

export const linien = (quelle: number): Linie[] =>
  quelle === 0
    ? DREINUKLID.map((n) => ({ E: n.E, kanal: n.E / K.jeKanal, hoehe: 260, bekannt: true, name: n.name }))
    : quelle === 1
      ? [{ E: UNBEKANNT_E, kanal: UNBEKANNT_E / K.jeKanal, hoehe: 240, bekannt: false, name: "X" }]
      : RADIUMREIHE.map((n) => ({ E: n.E, kanal: n.E / K.jeKanal, hoehe: 220, bekannt: false, name: n.name }));

/** Impulse je Kanal nach fester Messzeit */
export function spektrum(quelle: number, lauf = 1): number[] {
  const ls = linien(quelle);
  return Array.from({ length: K.kanaele + 1 }, (_, i) => {
    let m = 0.3;
    for (const l of ls) m += l.hoehe * Math.exp(-(((i - l.kanal) / 4) ** 2)) + (i < l.kanal ? 4 * Math.exp((i - l.kanal) / 40) : 0);
    return poisson(m, lauf + 555 + quelle * 29, i);
  });
}

/** Linie unter dem Cursor (höchstens 8 Kanäle daneben) */
export const linieBei = (quelle: number, kanal: number): Linie | null =>
  linien(quelle).find((l) => Math.abs(l.kanal - kanal) <= 8) ?? null;

export function kennzahlen(z: RaZustand): Record<string, number> {
  return { versuch: z.versuch, praep: z.praep, s: z.s, theta: z.theta, feld: z.feld, d: z.d, kette: z.kette };
}
