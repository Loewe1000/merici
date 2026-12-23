// Physik-Kern von Linienspektren und Gitterspektrometer (S17), ohne Grafik. Wellenlängen in m (Listen in nm), Winkel in Grad, Energien in eV.
//
// Aufbau: Spaltlampe, Kollimator, Strichgitter mit g = 1/(Linien je mm), Fernrohr auf einem Drehtisch mit Winkelskala. Hauptmaxima: g·sin(α) = k·λ.
// Lampen: Wasserstoff (Balmer-Serie, aus dem Bohrschen Niveauschema), Helium, Natrium, Quecksilber, Neon (Listen der stärksten sichtbaren Linien) und eine
// Glühlampe mit kontinuierlichem Spektrum. Dazu Leuchtstoffröhre (Quecksilberlinien und Leuchtstoff-Banden), weiße LED (blauer Chip und gelber Leuchtstoff),
// eine unbeschriftete Gasröhre, Sternlicht (Kontinuum mit dunklen Linien) und eine Entladung mit einfach ionisiertem Helium (He⁺, wasserstoffähnlich).
// Natriumdampf im Strahlengang schluckt die Resonanzlinie (589 nm) aus dem Licht (Schattenversuch).
// Linien, die näher zusammenliegen als das Fernrohr trennt (Natrium-D-Linien 589,0 und 589,6 nm: nur mit dem Gitter mit 1200 Linien je mm), erscheinen als eine.
import { C_LICHT, E_LADUNG, H_PLANCK } from "../kern/welle";

export const EV = E_LADUNG;
/** Rydberg-Konstante des Wasserstoffs in 1/m (mit der Mitbewegung des Kerns) */
export const R_H = 1.0967758e7;
/** Energie des Grundzustands von Wasserstoff in eV */
export const E_H = (H_PLANCK * C_LICHT * R_H) / EV;

/** Photonenenergie in eV zur Wellenlänge in nm */
export const energieEv = (nm: number): number => (H_PLANCK * C_LICHT) / (nm * 1e-9 * EV);
/** Wellenlänge in nm zur Energie in eV */
export const wellenlaenge = (ev: number): number => (H_PLANCK * C_LICHT) / (ev * EV) * 1e9;

export interface Niveau {
  id: string;
  /** Name im Schema ("n = 3", "3p") */
  name: string;
  /** Energie in eV über dem Grundzustand */
  e: number;
}

export interface Linie {
  nm: number;
  /** relative Helligkeit 0 bis 1 */
  hell: number;
  /** Übergang im Termschema (obere und untere Niveau-Id) */
  von?: string;
  nach?: string;
}

export interface Lampe {
  id: number;
  name: string;
  symbol: string;
  niveaus: Niveau[];
  linien: Linie[];
  /** kontinuierliches Spektrum (Glühlampe, Sternlicht) */
  kontinuum?: boolean;
  /** breite Banden (Leuchtstoffe): Gaußprofile mit Mitte und Breite (Standardabweichung) in nm */
  baender?: { nm: number; sigma: number; hell: number }[];
  /** dunkle Linien im Kontinuum (Absorption auf dem Weg, z. B. in der Sternhülle), Wellenlängen in nm */
  dunkel?: number[];
}

/** Wasserstoff: Niveaus n = 1 bis 6 nach Bohr/Rydberg, Linien der Balmer-Serie (n → 2) für n = 3 bis 6 sichtbar */
const wasserstoff = (): Lampe => {
  const niveaus: Niveau[] = [1, 2, 3, 4, 5, 6].map((n) => ({ id: `n${n}`, name: `n = ${n}`, e: E_H * (1 - 1 / (n * n)) }));
  const hell = [1, 0.55, 0.3, 0.2];
  const linien: Linie[] = [3, 4, 5, 6].map((n, i) => ({ nm: wellenlaenge(E_H * (1 / 4 - 1 / (n * n))), hell: hell[i]!, von: `n${n}`, nach: "n2" }));
  return { id: 0, name: "Wasserstoff", symbol: "H", niveaus, linien };
};

// Quellen der Termwerte und Linien: NIST Atomic Spectra Database. Natrium: 3s, 3p (589,3 nm), 4d (568,8 nm), 5s (616,1 nm), 5d (498,3 nm) mit den
// Energien 0, 2,10, 4,28, 4,12 und 4,59 eV. Quecksilber: 6³P₀ 4,667 eV, 6³P₁ 4,887 eV, 6³P₂ 5,461 eV, 7³S₁ 7,730 eV (Linien 404,7, 435,8, 546,1 nm und die
// UV-Resonanzlinie 253,7 nm). Helium und Neon: Luftwellenlängen der stärksten sichtbaren Linien.
const natrium = (): Lampe => {
  const e3s = 0, e3p = energieEv(589.3);
  const niveaus: Niveau[] = [
    { id: "3s", name: "3s", e: e3s },
    { id: "3p", name: "3p", e: e3p },
    { id: "5d", name: "5d", e: e3p + energieEv(498.3) },
    { id: "4d", name: "4d", e: e3p + energieEv(568.8) },
    { id: "5s", name: "5s", e: e3p + energieEv(616.1) },
  ];
  const linien: Linie[] = [
    { nm: 589.0, hell: 1, von: "3p", nach: "3s" },
    { nm: 589.6, hell: 0.5 },
    { nm: 568.8, hell: 0.12, von: "4d", nach: "3p" },
    { nm: 616.1, hell: 0.1, von: "5s", nach: "3p" },
    { nm: 498.3, hell: 0.1, von: "5d", nach: "3p" },
  ];
  return { id: 2, name: "Natrium", symbol: "Na", niveaus, linien };
};

const quecksilber = (): Lampe => {
  const niveaus: Niveau[] = [
    { id: "gs", name: "6¹S₀", e: 0 },
    { id: "p0", name: "6³P₀", e: 4.667 },
    { id: "p1", name: "6³P₁", e: 4.887 },
    { id: "p2", name: "6³P₂", e: 5.461 },
    { id: "s1", name: "7³S₁", e: 4.667 + energieEv(404.7) },
  ];
  const linien: Linie[] = [
    { nm: 404.7, hell: 0.5, von: "s1", nach: "p0" },
    { nm: 435.8, hell: 0.9, von: "s1", nach: "p1" },
    { nm: 546.1, hell: 1, von: "s1", nach: "p2" },
    { nm: 577.0, hell: 0.45 },
    { nm: 579.1, hell: 0.45 },
    { nm: 253.7, hell: 1, von: "p1", nach: "gs" },
  ];
  return { id: 3, name: "Quecksilber", symbol: "Hg", niveaus, linien };
};

/** Rydberg-Konstante für He⁺ (mit der Mitbewegung des Heliumkerns) in 1/m */
export const R_HE = 1.0972227e7;
/** He⁺: Energieniveaus wie beim Wasserstoff, mit Kernladungszahl 2; sichtbar sind die Sprünge auf n = 4 und der Sprung 4 nach 3 */
const heliumIon = (): Lampe => {
  const e1 = (H_PLANCK * C_LICHT * R_HE * 4) / EV;
  const niveaus: Niveau[] = [3, 4, 6, 7, 8, 9].map((n) => ({ id: `n${n}`, name: `n = ${n}`, e: e1 * (1 - 1 / (n * n)) }));
  const nm = (n: number, m: number) => 1e9 / (R_HE * 4 * (1 / (m * m) - 1 / (n * n)));
  const linien: Linie[] = [6, 7, 8, 9].map((n, i) => ({ nm: nm(n, 4), hell: [0.8, 0.65, 0.5, 0.35][i]!, von: `n${n}`, nach: "n4" }));
  linien.push({ nm: nm(4, 3), hell: 1, von: "n4", nach: "n3" });
  return { id: 10, name: "Helium-Ionen", symbol: "He⁺", niveaus, linien };
};

const HELIUM_LINIEN: Linie[] = [{ nm: 447.1, hell: 0.5 }, { nm: 471.3, hell: 0.25 }, { nm: 492.2, hell: 0.3 }, { nm: 501.6, hell: 0.6 }, { nm: 587.6, hell: 1 }, { nm: 667.8, hell: 0.45 }, { nm: 706.5, hell: 0.3 }];

export const LAMPEN: readonly Lampe[] = [
  wasserstoff(),
  {
    id: 1, name: "Helium", symbol: "He", niveaus: [],
    linien: HELIUM_LINIEN,
  },
  natrium(),
  quecksilber(),
  {
    id: 4, name: "Neon", symbol: "Ne", niveaus: [],
    linien: [{ nm: 585.2, hell: 0.9 }, { nm: 588.2, hell: 0.5 }, { nm: 603.0, hell: 0.4 }, { nm: 607.4, hell: 0.7 }, { nm: 614.3, hell: 0.8 }, { nm: 626.6, hell: 0.5 }, { nm: 633.4, hell: 0.6 }, { nm: 640.2, hell: 1 }, { nm: 650.7, hell: 0.7 }, { nm: 692.9, hell: 0.6 }, { nm: 703.2, hell: 0.5 }],
  },
  { id: 5, name: "Glühlampe", symbol: "", niveaus: [], linien: [], kontinuum: true },
  {
    id: 6, name: "Leuchtstoffröhre", symbol: "", niveaus: [],
    linien: [{ nm: 404.7, hell: 0.25 }, { nm: 435.8, hell: 0.7 }, { nm: 546.1, hell: 0.9 }, { nm: 577.0, hell: 0.3 }, { nm: 579.1, hell: 0.3 }],
    baender: [{ nm: 450, sigma: 14, hell: 0.3 }, { nm: 544, sigma: 8, hell: 0.45 }, { nm: 611, sigma: 9, hell: 0.85 }, { nm: 580, sigma: 40, hell: 0.15 }],
  },
  { id: 7, name: "Weiße LED", symbol: "", niveaus: [], linien: [], baender: [{ nm: 450, sigma: 11, hell: 1 }, { nm: 565, sigma: 55, hell: 0.65 }] },
  { id: 8, name: "Röhre X", symbol: "?", niveaus: [], linien: HELIUM_LINIEN },
  { id: 9, name: "Sternlicht", symbol: "", niveaus: [], linien: [], kontinuum: true, dunkel: [410.3, 434.2, 486.3, 589.3, 656.5] },
  heliumIon(),
];

export const K = {
  /** Gitter: Linien je mm */
  gitter: [300, 600, 1200] as const,
  winkelMax: 60,
  /** Gesichtsfeld des Fernrohrs: halbe Breite in Grad */
  feld: 1.0,
  /** Fadenkreuz trifft eine Linie, wenn sie näher als so viel Grad liegt */
  fadenTol: 0.04,
  /** Breite der Linien im Fernrohr (Standardabweichung in Grad) */
  linienBreite: 0.045,
  /** Linien, die in dieser Winkelbreite (Grad) zusammenfallen, sieht man als eine; die Natrium-D-Linien (Abstand 0,6 nm) liegen nur bei 1200 Linien je mm weiter auseinander (etwa 0,058°) */
  aufloesung: 0.05,
  /** Natrium-Resonanzlinie, vom Dampf geschluckt (nm) und Durchlass in der Linie */
  resonanz: 589.3,
  durchlass: 0.04,
  /** sichtbarer Bereich des Fernrohrs in nm */
  sichtbar: [380, 780] as const,
  ablese: 0.01,
  /** höchste Ordnung, die berechnet wird; wirklich da sind nur die mit |sin(α)| ≤ 1 (bei 300 Linien je mm und 434 nm bis k = 7) */
  ordnungMax: 8,
} as const;

/** Alle Ordnungen 1 bis ordnungMax (sichtLinien lässt die aus, die es physikalisch nicht gibt) */
export const ORDNUNGEN: readonly number[] = Array.from({ length: K.ordnungMax }, (_, i) => i + 1);

export type SpektroZustand = {
  /** Lampe (Index in LAMPEN) */
  lampe: number;
  /** Gitter: Linien je mm */
  gitter: number;
  /** Fernrohr: grobe Einstellung in Grad und Feintrieb in Grad */
  winkel: number;
  fein: number;
  /** Natriumdampf im Strahlengang */
  dampf: boolean;
  ablesefehler: boolean;
  /** 1: Den Winkel liest das Kind am Nonius ab (keine Zahl am Teilkreis) */
  ablesen: number;
  /** Wellenlängen im Termschema und im Übersichtsspektrum anzeigen */
  lambdaZeigen: boolean;
};

export const START: SpektroZustand = { lampe: 3, gitter: 600, winkel: 0, fein: 0, dampf: false, ablesefehler: false, ablesen: 0, lambdaZeigen: true };

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const raster = (v: number, s: number) => Number((Math.round(v / s) * s).toFixed(6));
const zahl = (v: unknown, std: number) => (typeof v === "number" && Number.isFinite(v) ? v : std);

export function normalisiere(z: Partial<Record<string, number | boolean>>): SpektroZustand {
  const g = zahl(z.gitter, START.gitter);
  // Teilkreis von 0 bis 60°: Grob- plus Feintrieb bleiben darin
  const w = raster(grenze(zahl(z.winkel, START.winkel), 0, K.winkelMax), 0.5);
  return {
    lampe: Math.round(grenze(zahl(z.lampe, START.lampe), 0, LAMPEN.length - 1)),
    gitter: K.gitter.reduce((b, x) => (Math.abs(x - g) < Math.abs(b - g) ? x : b), K.gitter[0] as number),
    winkel: w,
    fein: raster(grenze(zahl(z.fein, START.fein), Math.max(-1, -w), Math.min(1, K.winkelMax - w)), 0.01),
    dampf: typeof z.dampf === "boolean" ? z.dampf : START.dampf,
    ablesefehler: typeof z.ablesefehler === "boolean" ? z.ablesefehler : START.ablesefehler,
    ablesen: zahl(z.ablesen, START.ablesen) >= 0.5 ? 1 : 0,
    lambdaZeigen: typeof z.lambdaZeigen === "boolean" ? z.lambdaZeigen : START.lambdaZeigen,
  };
}

export const lampeVon = (z: SpektroZustand): Lampe => LAMPEN[z.lampe]!;
/** Gitterkonstante in m */
export const gitterKonstante = (z: Pick<SpektroZustand, "gitter">): number => 1e-3 / z.gitter;
/** Winkel des Fernrohrs in Grad */
export const alpha = (z: SpektroZustand): number => Number((z.winkel + z.fein).toFixed(4));

/** Winkel der Linie der Ordnung k in Grad (null: gibt es nicht) */
export function linienWinkel(z: Pick<SpektroZustand, "gitter">, nm: number, k: number): number | null {
  const s = (k * nm * 1e-9) / gitterKonstante(z);
  return Math.abs(s) < 1 ? (Math.asin(s) * 180) / Math.PI : null;
}
/** Wellenlänge in nm aus Winkel (Grad), Ordnung und Gitter */
export const wellenlaengeAusWinkel = (z: Pick<SpektroZustand, "gitter">, alphaGrad: number, k: number): number => (gitterKonstante(z) * Math.sin((alphaGrad * Math.PI) / 180) * 1e9) / k;

export interface SichtLinie {
  nm: number;
  hell: number;
  /** Winkel in Grad */
  winkel: number;
  ordnung: number;
  /** Quell-Linien, die hier zusammenfallen */
  anzahl: number;
  von?: string;
  nach?: string;
}

/** Die Linien einer Lampe in der Ordnung k, wie sie das Fernrohr trennt (nahe Linien werden eine); Natriumdampf schwächt die Resonanzlinie */
export function sichtLinien(z: SpektroZustand, k: number): SichtLinie[] {
  const lampe = lampeVon(z);
  const roh: SichtLinie[] = [];
  for (const l of lampe.linien) {
    if (l.nm < K.sichtbar[0] || l.nm > K.sichtbar[1]) continue;
    const w = linienWinkel(z, l.nm, k);
    if (w === null) continue;
    const schlucken = z.dampf && Math.abs(l.nm - K.resonanz) < 1.2 ? K.durchlass : 1;
    roh.push({ nm: l.nm, hell: l.hell * schlucken, winkel: w, ordnung: k, anzahl: 1, von: l.von, nach: l.nach });
  }
  roh.sort((a, b) => a.winkel - b.winkel);
  const out: SichtLinie[] = [];
  for (const l of roh) {
    const vor = out[out.length - 1];
    if (vor && l.winkel - vor.winkel < K.aufloesung) {
      const summe = vor.hell + l.hell;
      vor.nm = (vor.nm * vor.hell + l.nm * l.hell) / summe;
      vor.winkel = (vor.winkel * vor.hell + l.winkel * l.hell) / summe;
      vor.hell = Math.min(1, summe);
      vor.anzahl++;
    } else out.push({ ...l });
  }
  return out;
}

/** Dunkle Linien im Kontinuum in der Ordnung k (Sternlicht; Natriumdampf vor einem Kontinuum) */
export function dunkleLinien(z: SpektroZustand, k: number): SichtLinie[] {
  const lampe = lampeVon(z);
  if (!lampe.kontinuum) return [];
  const nm = [...(lampe.dunkel ?? [])];
  if (z.dampf && !nm.some((x) => Math.abs(x - K.resonanz) < 1.2)) nm.push(K.resonanz);
  return nm.flatMap((l) => {
    const w = l >= K.sichtbar[0] && l <= K.sichtbar[1] ? linienWinkel(z, l, k) : null;
    return w === null ? [] : [{ nm: l, hell: 1, winkel: w, ordnung: k, anzahl: 1 }];
  });
}

/** Linie, die mit dem Fadenkreuz getroffen wird (alle Ordnungen, die es gibt), sonst null */
export function imFadenkreuz(z: SpektroZustand): SichtLinie | null {
  const a = alpha(z);
  for (const k of ORDNUNGEN) {
    const treffer = [...sichtLinien(z, k), ...dunkleLinien(z, k)].filter((l) => l.hell > 0.05 && Math.abs(l.winkel - a) <= K.fadenTol).sort((x, y) => Math.abs(x.winkel - a) - Math.abs(y.winkel - a))[0];
    if (treffer) return treffer;
  }
  return null;
}

/** Helligkeit (0 bis 1) des breiten Anteils bei der Wellenlänge nm: Kontinuum oder Leuchtstoff-Banden, ohne Linien */
export function breiteHelligkeit(lampe: Lampe, nm: number): number {
  if (lampe.kontinuum) return 1;
  return Math.min(1, (lampe.baender ?? []).reduce((s, b) => s + b.hell * Math.exp(-((nm - b.nm) ** 2) / (2 * b.sigma ** 2)), 0));
}
/** hat die Lampe einen breiten Anteil (Kontinuum oder Banden)? */
export const hatBreit = (lampe: Lampe): boolean => lampe.kontinuum === true || lampe.baender !== undefined;

/** Helligkeit des breiten Spektrums im Gesichtsfeld des Fernrohrs bei der Winkelstellung `a` (mit dunklen Linien) */
export function kontinuumHell(z: SpektroZustand, a: number, k: number): { nm: number; hell: number } | null {
  const s = (gitterKonstante(z) * Math.sin((a * Math.PI) / 180)) / k;
  const nm = s * 1e9;
  if (nm < K.sichtbar[0] || nm > K.sichtbar[1]) return null;
  let hell = breiteHelligkeit(lampeVon(z), nm);
  for (const d of dunkleLinien(z, k)) hell *= 1 - (1 - K.durchlass) * Math.exp(-((a - d.winkel) ** 2) / (2 * (K.linienBreite * 1.4) ** 2));
  return { nm, hell };
}

const streu = (x: number): number => { const t = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return (t - Math.floor(t)) * 2 - 1; };
/** abgelesener Winkel in Grad (auf 0,01°; mit Ablesefehler bis ±0,02°) */
export function winkelAblesen(z: SpektroZustand): number {
  // fester Ablesefehler je Grobstellung (und Aufbau): der Feintrieb verschiebt die Anzeige gleichmäßig, bei gleicher Stellung bleibt die Abweichung gleich
  const fehler = z.ablesefehler ? streu(z.winkel * 3.7 + z.lampe * 1.3 + z.gitter * 0.011) * 0.02 : 0;
  return Number(raster(alpha(z) + fehler, K.ablese).toFixed(2));
}

/** Niveau-Id → Niveau der Lampe */
export const niveau = (lampe: Lampe, id: string): Niveau => lampe.niveaus.find((n) => n.id === id)!;

/** Hauptquantenzahl des oberen Niveaus einer Wasserstofflinie (sonst 0) */
export function balmerN(z: SpektroZustand, l: SichtLinie): number {
  if ((z.lampe !== 0 && z.lampe !== 10) || !l.von) return 0;
  return Number(l.von.slice(1));
}

export function kennzahlen(z: SpektroZustand): Record<string, number | string | boolean> {
  const l = imFadenkreuz(z);
  const lampe = lampeVon(z);
  return {
    lampe: lampe.name,
    gitter: z.gitter,
    alpha: alpha(z),
    linieImFadenkreuz: l !== null,
    lambdaImFadenkreuz: l ? Number(l.nm.toFixed(2)) : 0,
    ordnungImFadenkreuz: l ? l.ordnung : 0,
    dunkelImFadenkreuz: lampe.kontinuum === true && (kontinuumHell(z, alpha(z), 1)?.hell ?? 1) < 0.5,
    /** Wellenlänge und Helligkeit des breiten Spektrums am Fadenkreuz (1. Ordnung, 0: dort ist keine) */
    wellenlaengeFeld: hatBreit(lampe) ? Number((kontinuumHell(z, alpha(z), 1)?.nm ?? 0).toFixed(1)) : 0,
    hellFeld: hatBreit(lampe) ? Number((kontinuumHell(z, alpha(z), 1)?.hell ?? 0).toFixed(3)) : 0,
    dunkleLinie: z.dampf,
    zahlLinien: sichtLinien(z, 1).length,
  };
}

/** Hinweis, wenn der Teilkreis am Ende steht (0° oder 60°): Eine Eingabe darüber hinaus hält der Feintrieb am Ende an und ist nicht der eingetippte Wert */
export function teilkreisHinweis(z: SpektroZustand): string {
  const a = alpha(z);
  if (a >= K.winkelMax - 1e-6) return `Der Teilkreis endet bei ${K.winkelMax}°. Weiter lässt sich das Fernrohr nicht drehen; eine größere Eingabe bleibt hier stehen.`;
  if (a <= 1e-6 && z.winkel > 0) return "Der Teilkreis beginnt bei 0°. Weiter lässt sich das Fernrohr nicht drehen; eine kleinere Eingabe bleibt hier stehen.";
  return "";
}

/** Nonius: Teilung der Hauptskala und Ablesegenauigkeit in Grad */
export const NONIUS = { haupt: 0.5, teile: 10, schritt: 0.05 } as const;
/** Winkel, wie ihn der Nonius zeigt (auf 0,05°) */
export const noniusWinkel = (z: SpektroZustand): number => Number((Math.round(winkelAblesen(z) / NONIUS.schritt) * NONIUS.schritt).toFixed(2));

export const WINKEL_STELLEN = 2;
