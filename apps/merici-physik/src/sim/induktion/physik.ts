// Physik-Kern der Induktion (S10): fünf Versuche in einer Simulation.
//   0  Leiterschleife wird mit konstanter Geschwindigkeit in ein begrenztes Magnetfeld gezogen und wieder heraus (A(t) linear, dann konstant, dann linear)
//   1  Feldspule mit linear steigendem Strom, darin eine Induktionsspule (B(t) linear)
//   2  Drehende Spule im Magnetfeld (Generator, Φ(t) und U(t) sinusförmig)
//   3  Thomson-Ring: Beim Einschalten springt der geschlossene Ring (Lenzsche Regel)
//   4  Selbstinduktion (erhöhtes Niveau): Ein- und Ausschalten einer Spule mit Widerstand, τ = L/R
// Das Induktionsgesetz lautet U_ind = −N·dΦ/dt; Φ ist der Fluss durch eine Windung. Die Kurven sind geschlossene Funktionen der Zeit: Szene und Panel lesen
// sie an der Uhr der Simulation ab. Alles in SI.
import { MU0, rlAus, rlEin } from "../kern/schaltung";
import { induktivitaet } from "../schwingkreis/physik";

export const K = {
  /** Versuch 0: Länge des Magnetfeldes in Bewegungsrichtung, Schleife (Länge a in Bewegungsrichtung, Breite b quer dazu), Anlauf vor und nach dem Feld */
  feldLaenge: 0.12, a: 0.06, b: 0.04, rand: 0.03,
  bMin: 0.1, bMax: 1, bX: 0.37, vMin: 0.01, vMax: 0.2,
  windungenSchleife: [1, 2, 4, 8],
  /** Versuch 1: Feldspule (n_s Windungen, Länge l_s), Induktionsspule mit Querschnitt A_i; der Strom steigt 2 s und bleibt dann 1 s konstant */
  nS: 3000, lS: 0.3, aI: Math.PI * 0.025 * 0.025, rampe: 2, haltezeit: 1,
  windungenInduktion: [100, 200, 500, 1000],
  idMin: 0.2, idMax: 2,
  /** Versuch 2: Generatorspule Fläche, Windungen, Frequenz */
  aG: 0.06 * 0.04,
  windungenGenerator: [50, 100, 200, 400],
  fMin: 0.5, fMax: 5,
  /** Versuch 3: Sprunggeschwindigkeit des geschlossenen Rings (m/s) bei der Bezugsspannung uRing (V), Fallbeschleunigung, Zeitlupe */
  vSprung: 1.5, uRing: 6, g: 9.81, zeitlupe: 0.15, ringDauer: 0.5,
  /** Versuch 4: Spule (Windungen wie im Schwingkreis), Gesamtwiderstand */
  rMin: 10, rMax: 200, uMin: 2, uMax: 12,
  windungenSpule: [250, 500, 1000, 2000],
  versuche: [0, 1, 2, 3, 4],
} as const;

export const VERSUCHE = ["Leiterschleife im Feld", "Feldspule", "Generator", "Thomson-Ring", "Selbstinduktion"] as const;

export type InduktionZustand = {
  versuch: number;
  /** magnetische Flussdichte B in T (Versuche 0 und 2) */
  B: number;
  /** 0 = Feld einstellbar, 1 = unbekannter Magnet X (Flussdichte verborgen) */
  magnet: number;
  /** Geschwindigkeit der Schleife in m/s (Versuch 0) */
  v: number;
  /** Windungen der Schleife (Versuch 0) */
  N: number;
  /** Stromänderung der Feldspule in A/s (Versuch 1) */
  Idot: number;
  /** Windungen der Induktionsspule (Versuch 1) */
  Ni: number;
  /** Frequenz in Hz (Versuch 2) */
  f: number;
  /** Windungen der Generatorspule (Versuch 2) */
  Ng: number;
  /** Spule eingeschaltet (Versuche 3 und 4) */
  an: boolean;
  /** Versuch 3: 0 = geschlossener Ring, 1 = aufgeschnittener Ring */
  ring: number;
  /** Versuch 4: Windungen, Eisenkern, Gesamtwiderstand, Spannung */
  n: number;
  kern: boolean;
  Rv: number;
  U0: number;
  /** Messen (Versuch 0): 0 = „Messwert übernehmen“ trägt |U| selbst ein, 1 = |U| im Oszilloskopbild ablesen (mit Hilfslinie), 2 = ablesen ohne Hilfslinie (das Level legt es fest, Standard 0) */
  ablesen: number;
  /** 1 = Achsen und Zeitlupe bleiben beim Verstellen gleich (Maßstab der größten Einstellung), damit man Kurven vergleichen kann; das Level legt es fest */
  fest?: number;
  /** 1 = keine Zahl und keine Marken zur Zeitkonstante (noch nicht eingeführt oder selbst abzulesen) */
  ohneTau?: number;
};

// Selbstinduktion: 2000 Windungen mit Kern und 10 Ω ergeben τ ≈ 24 ms, einen Einschaltvorgang, den man sieht
export const START: InduktionZustand = { versuch: 0, B: 0.5, magnet: 0, v: 0.05, N: 4, Idot: 1, Ni: 500, f: 2, Ng: 100, an: false, ring: 0, n: 2000, kern: true, Rv: 10, U0: 6, ablesen: 0 };

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const runde = (v: number, schritt: number) => Number((Math.round(v / schritt) * schritt).toPrecision(10));
const naechster = (v: number, liste: readonly number[]) => liste.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), liste[0]!);
const zahl = (v: unknown, std: number) => (typeof v === "number" && Number.isFinite(v) ? v : std);

export function normalisiere(z: Partial<Record<string, number | boolean>>): InduktionZustand {
  return {
    versuch: naechster(zahl(z.versuch, START.versuch), K.versuche),
    B: runde(grenze(zahl(z.B, START.B), K.bMin, K.bMax), 0.05),
    magnet: zahl(z.magnet, START.magnet) >= 0.5 ? 1 : 0,
    v: runde(grenze(zahl(z.v, START.v), K.vMin, K.vMax), 0.01),
    N: naechster(zahl(z.N, START.N), K.windungenSchleife),
    Idot: runde(grenze(zahl(z.Idot, START.Idot), K.idMin, K.idMax), 0.2),
    Ni: naechster(zahl(z.Ni, START.Ni), K.windungenInduktion),
    f: runde(grenze(zahl(z.f, START.f), K.fMin, K.fMax), 0.5),
    Ng: naechster(zahl(z.Ng, START.Ng), K.windungenGenerator),
    an: z.an === undefined ? START.an : !!z.an,
    ring: zahl(z.ring, START.ring) >= 0.5 ? 1 : 0,
    n: naechster(zahl(z.n, START.n), K.windungenSpule),
    kern: z.kern === undefined ? START.kern : !!z.kern,
    Rv: runde(grenze(zahl(z.Rv, START.Rv), K.rMin, K.rMax), 5),
    U0: runde(grenze(zahl(z.U0, START.U0), K.uMin, K.uMax), 1),
    ablesen: Math.round(grenze(zahl(z.ablesen, 0), 0, 2)),
    // nur wenn gesetzt, damit Zustände ohne diese Angaben unverändert bleiben
    ...(zahl(z.fest, 0) >= 0.5 ? { fest: 1 } : {}),
    ...(zahl(z.ohneTau, 0) >= 0.5 ? { ohneTau: 1 } : {}),
  };
}

/** Zustand, nach dem sich Achsen und Zeitlupe richten: mit `fest` die größte Einstellung der Größe, die das Level verstellen lässt, sonst der Zustand selbst */
export function massstab(z: InduktionZustand): InduktionZustand {
  if (!z.fest) return z;
  if (z.versuch === 0) return { ...z, N: Math.max(...K.windungenSchleife) };
  if (z.versuch === 1) return { ...z, Idot: K.idMax };
  if (z.versuch === 4) return { ...z, kern: true };
  return z;
}

/** wirksame Flussdichte (der unbekannte Magnet X hat einen festen Wert) */
export const bFeld = (z: InduktionZustand): number => (z.magnet === 1 ? K.bX : z.B);

// ---------- Versuch 0: Schleife und Feld ----------

/** Ort der Vorderkante der Schleife (Feld von x = 0 bis x = Länge); Start vor dem Feld */
export const vorderkante = (z: InduktionZustand, t: number): number => -K.rand + z.v * t;
/** Zeit eines Durchlaufs: von der Randlage vor dem Feld bis zur Randlage dahinter */
export const dauerSchleife = (z: InduktionZustand): number => (K.feldLaenge + K.a + 2 * K.rand) / z.v;
/** Länge der Schleife im Feld */
export const eintauchlaenge = (z: InduktionZustand, t: number): number => {
  const xf = vorderkante(z, t);
  const vorn = grenze(xf, 0, K.feldLaenge), hinten = grenze(xf - K.a, 0, K.feldLaenge);
  return vorn - hinten;
};
/** Fläche der Schleife im Feld, A(t) */
export const flaecheSchleife = (z: InduktionZustand, t: number): number => K.b * eintauchlaenge(z, t);

// ---------- Versuch 1: Feldspule ----------

/** Strom der Feldspule I(t) = Idot·t während der Rampe, danach konstant */
export const stromFeld = (z: InduktionZustand, t: number): number => z.Idot * Math.min(t, K.rampe);
/** Feld in der Feldspule B = µ0·n_s·I/l_s */
export const feldSpule = (z: InduktionZustand, t: number): number => (MU0 * K.nS * stromFeld(z, t)) / K.lS;

// ---------- Versuch 2: Generator ----------

export const omega = (z: InduktionZustand): number => 2 * Math.PI * z.f;

// ---------- Versuch 4: Selbstinduktion ----------

export const spuleL = (z: InduktionZustand): number => induktivitaet(z.n, z.kern);
export const tauSpule = (z: InduktionZustand): number => spuleL(z) / z.Rv;
export const stromEndwert = (z: InduktionZustand): number => z.U0 / z.Rv;
/** Strom nach dem Einschalten bzw. dem Ausschalten (freies Abklingen über denselben Widerstand) */
export const stromSpule = (z: InduktionZustand, t: number): number => (z.an ? rlEin(z.U0, z.Rv, tauSpule(z), t) : rlAus(stromEndwert(z), tauSpule(z), t));
/** Spannung an der Spule U_L = L·dI/dt (Maschenregel beim Einschalten: U_L + R·I = U_0) */
export const spannungSpule = (z: InduktionZustand, t: number): number => (z.an ? z.U0 * Math.exp(-t / tauSpule(z)) : -z.U0 * Math.exp(-t / tauSpule(z)));

/** Induktionsspannung der Spule U_ind = −L·dI/dt, in Stromrichtung gezählt: beim Einschalten negativ (Gegenspannung, −U_0 am Anfang), beim Ausschalten positiv */
export const spannungIndSpule = (z: InduktionZustand, t: number): number => -spannungSpule(z, t);

// ---------- Fluss Φ(t) durch eine Windung und Induktionsspannung U(t) je Versuch ----------

/** Fluss durch eine Windung zur Zeit t */
export function fluss(z: InduktionZustand, t: number): number {
  switch (z.versuch) {
    case 0: return bFeld(z) * flaecheSchleife(z, t);
    case 1: return feldSpule(z, t) * K.aI;
    case 2: return bFeld(z) * K.aG * Math.cos(omega(z) * t);
    default: return 0;
  }
}
/** Windungszahl der Spule, in der induziert wird */
export const windungen = (z: InduktionZustand): number => (z.versuch === 0 ? z.N : z.versuch === 1 ? z.Ni : z.versuch === 2 ? z.Ng : 1);

/** Ableitung dΦ/dt (geschlossen) */
export function flussAenderung(z: InduktionZustand, t: number): number {
  switch (z.versuch) {
    case 0: {
      const xf = vorderkante(z, t);
      const ein = xf > 0 && xf < K.feldLaenge ? 1 : 0, aus = xf - K.a > 0 && xf - K.a < K.feldLaenge ? 1 : 0;
      return bFeld(z) * K.b * z.v * (ein - aus);
    }
    case 1: return t < K.rampe ? ((MU0 * K.nS * z.Idot) / K.lS) * K.aI : 0;
    case 2: return -bFeld(z) * K.aG * omega(z) * Math.sin(omega(z) * t);
    default: return 0;
  }
}
/** Induktionsspannung U_ind = −N·dΦ/dt (Selbstinduktion: −L·dI/dt) */
export const spannungInd = (z: InduktionZustand, t: number): number => (z.versuch === 4 ? spannungIndSpule(z, t) : -windungen(z) * flussAenderung(z, t));

/** Anfangsgeschwindigkeit des springenden Rings (Modell): Je größer die Spannung der Quelle, desto größer Strom und Kraft, die Höhe wächst mit U0 (v ~ √U0) */
export const sprungGeschwindigkeit = (z: InduktionZustand): number => K.vSprung * Math.sqrt(z.U0 / K.uRing);
/** Höhe des Rings über der Ruhelage beim Thomson-Ring (t seit dem Einschalten, Wurf mit der Anfangsgeschwindigkeit) */
export function ringHoehe(z: InduktionZustand, t: number): number {
  if (!z.an || z.ring !== 0) return 0;
  return Math.max(0, sprungGeschwindigkeit(z) * t - 0.5 * K.g * t * t);
}
export const sprungHoehe = (z: InduktionZustand): number => sprungGeschwindigkeit(z) ** 2 / (2 * K.g);

/** Ein Wert der Spannung am Plateau (Versuch 0) und die Spitzenspannung (Versuch 2) */
export const plateauSpannung = (z: InduktionZustand): number => z.N * bFeld(z) * K.b * z.v;
export const spitzenSpannung = (z: InduktionZustand): number => z.Ng * bFeld(z) * K.aG * omega(z);
/** Spannung beim Anstieg der Feldspule (Versuch 1) */
export const spannungFeldspule = (z: InduktionZustand): number => (z.Ni * MU0 * K.nS * z.Idot * K.aI) / K.lS;

/** Dauer eines Durchlaufs */
export function dauer(z: InduktionZustand): number {
  switch (z.versuch) {
    case 0: return dauerSchleife(z);
    case 1: return K.rampe + K.haltezeit;
    case 2: return Infinity;
    case 3: return K.ringDauer;
    default: return 6 * tauSpule(z);
  }
}

export function kennzahlen(z: InduktionZustand): Record<string, number | string | boolean> {
  return {
    versuch: z.versuch,
    plateau: plateauSpannung(z),
    spitze: spitzenSpannung(z),
    feldspule: spannungFeldspule(z),
    ringSpringt: z.versuch === 3 && z.an && z.ring === 0,
    sprungHoehe: z.versuch === 3 && z.an && z.ring === 0 ? sprungHoehe(z) : 0,
    tau: tauSpule(z),
    L: spuleL(z),
    periode: 1 / z.f,
    an: z.an,
  };
}

/** Auf drei Stellen gerundet ablesen (Spannungsmessgerät) */
export const ablesen = (v: number, stellen = 3): number => Number(v.toPrecision(stellen));
