// Physik des Polarisationsversuchs (rein, ohne Darstellung). Winkel in Grad, gemessen gegen die Senkrechte; im Uhrzeigersinn von der Lichtquelle aus gesehen.
// Versuch 0: Glühlampe oder Laser, bis zu drei Filter, Luxmeter. Versuch 1: Reflexion an einer Glasplatte. Versuch 2: einzelne Photonen mit zwei Zählern.
import type { SimZustand } from "../kern/typen";
import { digital } from "../kern/geraete";
import { normal, zufallszahl } from "../kern/zufall";

export const K = {
  /** Beleuchtungsstärke am Sensor ohne Filter (lx) */
  lampe: 800,
  laser: 600,
  /** Glasplatte: kräftiger beleuchtet */
  lampeGlas: 1600,
  /** Restlicht im abgedunkelten Raum (lx) */
  untergrund: 2,
  /** Anteil, den das erste Filter von unpolarisiertem Licht durchlässt */
  anteilUnpolarisiert: 0.4,
  /** Anteil bei passend polarisiertem Licht und Rest bei gekreuzter Stellung */
  durchParallel: 0.8,
  durchQuer: 0.0004,
  /** Schwingungsrichtung des Laserlichts (Grad) */
  laserRichtung: 60,
  /** Skalenstellung, bei der Filter X das senkrechte Licht am besten durchlässt */
  xVersatz: 35,
  brechzahl: 1.5,
  /** Detektoren: Fehlzuordnungen (Anteil) */
  leck: 0.005,
};

export interface PolZustand {
  versuch: number; lampe: number;
  f1: boolean; f2: boolean; f3: boolean;
  a1: number; a2: number; a3: number;
  /** Filter 2 ist das unbekannte Filter X */
  x: boolean;
  theta: number;
  /** Luxmeter angeschlossen; sonst erst nach „Nachmessen“ (nach = Kennung der Einstellung) */
  messer: boolean; nach: number;
  ablesen: number;
  /** Zeigerbild der Feldstärke zeigen (erst nach der Erklärung) */
  zeiger: boolean;
  quelle: number; n: number; lauf: number;
  /** Kennung der zuletzt gezählten Einstellung; protokoll: Bit 1 = 45°-Zustand bei 45° gezählt, Bit 2 = Gemisch bei 45° */
  gez: number; protokoll: number;
}

export const START: PolZustand = {
  versuch: 0, lampe: 0, f1: true, f2: false, f3: true, a1: 0, a2: 45, a3: 0, x: false, theta: 56, messer: true, nach: 0, ablesen: 0, zeiger: false,
  quelle: 0, n: 100, lauf: 1, gez: 0, protokoll: 0,
};

const zahl = (v: unknown, d: number, min: number, max: number, schritt = 1) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v / schritt) * schritt)) : d;
const ja = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);

export function normalisiere(roh: Partial<SimZustand> | PolZustand): PolZustand & SimZustand {
  const r = roh as Record<string, unknown>;
  const s = START;
  const versuch = zahl(r.versuch, s.versuch, 0, 2);
  const quelle = zahl(r.quelle, s.quelle, 0, 1);
  const z: PolZustand = {
    versuch, lampe: zahl(r.lampe, s.lampe, 0, 1),
    f1: ja(r.f1, s.f1), f2: ja(r.f2, s.f2), f3: ja(r.f3, s.f3),
    a1: zahl(r.a1, s.a1, 0, 180), a2: zahl(r.a2, s.a2, 0, 180), a3: zahl(r.a3, s.a3, 0, 180),
    x: ja(r.x, s.x), theta: zahl(r.theta, s.theta, 20, 80), messer: ja(r.messer, s.messer), nach: zahl(r.nach, 0, 0, 1e12),
    ablesen: zahl(r.ablesen, 0, 0, 1), zeiger: ja(r.zeiger, s.zeiger),
    quelle, n: r.n === 1000 ? 1000 : 100, lauf: zahl(r.lauf, 1, 1, 90), gez: zahl(r.gez, 0, 0, 1e12), protokoll: zahl(r.protokoll, 0, 0, 3),
  };
  if (versuch === 2) { z.f1 = quelle === 0; z.f2 = false; z.f3 = true; }
  if (versuch === 1) { z.f1 = false; z.f2 = false; }
  return z as PolZustand & SimZustand;
}

const RAD = Math.PI / 180;
/** cos² des Winkels zwischen zwei Richtungen (Grad) */
export const cos2 = (grad: number) => Math.cos(grad * RAD) ** 2;

export interface Licht {
  /** Beleuchtungsstärke (lx), ohne Restlicht */
  i: number;
  /** Schwingungsrichtung in Grad; null: alle Richtungen gemischt */
  richtung: number | null;
}

/** Ein Filter mit Durchlassrichtung `achse` */
export function durchFilter(l: Licht, achse: number): Licht {
  if (l.richtung === null) return { i: l.i * K.anteilUnpolarisiert, richtung: achse };
  const c = cos2(achse - l.richtung);
  return { i: l.i * (K.durchParallel * c + K.durchQuer * (1 - c)), richtung: achse };
}

/** Durchlassrichtung von Filter 2: Beim unbekannten Filter X ist sie gegen die Skala versetzt */
export const achseZwei = (z: PolZustand) => (z.x ? z.a3 - K.xVersatz : z.a3);

/** Fresnel-Reflexion an Glas aus Luft: s (quer zur Einfallsebene, hier waagerecht) und p (in der Einfallsebene) */
export function reflexion(theta: number, n = K.brechzahl): { s: number; p: number } {
  const t = theta * RAD, b = Math.asin(Math.sin(t) / n);
  const s = (Math.sin(t - b) / Math.sin(t + b)) ** 2;
  const p = (Math.tan(t - b) / Math.tan(t + b)) ** 2;
  return { s, p };
}

/** Licht nach jedem Element: [Quelle, nach Filter 1, nach Mittelfilter, nach Filter 2] (nicht eingesetzte Filter ändern nichts) */
export function abschnitte(z: PolZustand): Licht[] {
  let l: Licht = z.lampe === 1 ? { i: K.laser, richtung: K.laserRichtung } : { i: K.lampe, richtung: null };
  const out = [l];
  for (const [drin, achse] of [[z.f1, z.a1], [z.f2, z.a2], [z.f3, achseZwei(z)]] as const) {
    if (drin) l = durchFilter(l, achse);
    out.push(l);
  }
  return out;
}

/** Wahres Licht am Sensor (lx), ohne Restlicht */
export function amSensor(z: PolZustand): number {
  if (z.versuch === 1) {
    const r = reflexion(z.theta);
    // unpolarisiertes Licht: je die Hälfte s (waagerecht, 90°) und p (in der Einfallsebene, 0°)
    const is = (K.lampeGlas / 2) * r.s, ip = (K.lampeGlas / 2) * r.p;
    if (!z.f3) return is + ip;
    return K.durchParallel * (is * cos2(z.a3 - 90) + ip * cos2(z.a3));
  }
  return abschnitte(z)[3]!.i;
}

/** Luxmeter (Auflösung 1 lx): Restlicht, kleine feste Streuung je Einstellung */
export function anzeigeLux(z: PolZustand): number {
  const wahr = amSensor(z) + K.untergrund;
  const saat = z.versuch * 1e7 + z.lampe * 1e6 + (z.f1 ? 1 : 0) * 1e5 + z.a1 * 1000 + z.a2 * 300 + z.a3 * 7 + (z.f2 ? 2 : 0) + (z.f3 ? 4 : 0) + z.theta;
  return Math.max(0, digital(wahr * (1 + 0.002 * normal(5, saat)) + 0.2 * normal(9, saat), 1));
}

export const einstellungsKennung = (z: PolZustand): number =>
  1 + z.a1 * 1e8 + z.a2 * 1e5 + z.a3 * 100 + (z.f1 ? 8 : 0) + (z.f2 ? 16 : 0) + (z.f3 ? 32 : 0) + z.lampe * 2;
export const angeschlossen = (z: PolZustand) => z.messer || z.nach === einstellungsKennung(z);

// ---------------------------------------------------------------- einzelne Photonen

/** Kennung der Einstellung samt Laufnummer: Nach jedem Verstellen ist neu zu zählen */
export const zaehlKennung = (z: PolZustand, lauf = z.lauf): number => 1 + (z.quelle === 0 ? z.a1 : 0) * 1e7 + z.a3 * 1e4 + z.quelle * 2000 + (z.n === 1000 ? 1000 : 0) + lauf;
export const gezaehlt = (z: PolZustand) => z.versuch === 2 && z.gez === zaehlKennung(z);

/** Wahrscheinlichkeit für Detektor 1 bei einem Photon mit der Richtung `pol` */
export const pDetektor1 = (pol: number, achse: number) => K.leck + (1 - 2 * K.leck) * cos2(achse - pol);

export interface Zaehlung {
  n1: number; n2: number;
  /** die ersten zwölf Photonen: welcher Detektor (1 oder 2) */
  folge: number[];
}

/** Zählt n Photonen einzeln (fester Zufall aus Lauf und Einstellung) */
export function zaehlung(z: PolZustand): Zaehlung {
  const saat = Math.round(zaehlKennung(z) % 100000) + 13 * z.lauf;
  let n1 = 0;
  const folge: number[] = [];
  for (let i = 0; i < z.n; i++) {
    // Gemisch: jedes Photon ist schon vorher entweder senkrecht oder waagerecht
    const pol = z.quelle === 0 ? z.a1 : zufallszahl(saat + 401, i) < 0.5 ? 0 : 90;
    const eins = zufallszahl(saat, i) < pDetektor1(pol, z.a3);
    if (eins) n1++;
    if (folge.length < 12) folge.push(eins ? 1 : 2);
  }
  return { n1, n2: z.n - n1, folge };
}

/** Eintrag ins Protokoll, wenn jetzt gezählt wird */
export const protokollNach = (z: PolZustand): number =>
  z.protokoll | (z.quelle === 0 && z.a1 === 45 && z.a3 === 45 ? 1 : 0) | (z.quelle === 1 && z.a3 === 45 ? 2 : 0);

// ---------------------------------------------------------------- Auswertung

/**
 * Beste Richtung α_0 (Grad, 0 bis 180) für I = a + b · cos²(α − α_0): kleinste Quadrate über I = c0 + c1 · cos(2α) + c2 · sin(2α).
 * null: zu wenige verschiedene Winkel oder keine Abhängigkeit.
 */
export function besteRichtung(punkte: readonly (readonly [number, number])[]): number | null {
  const m = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  for (const [a, y] of punkte) {
    const v = [1, Math.cos(2 * a * RAD), Math.sin(2 * a * RAD)];
    for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) m[i]![j]! += v[i]! * v[j]!; m[i]![3]! += v[i]! * y; }
  }
  for (let s = 0; s < 3; s++) {
    let p = s;
    for (let r = s + 1; r < 3; r++) if (Math.abs(m[r]![s]!) > Math.abs(m[p]![s]!)) p = r;
    if (Math.abs(m[p]![s]!) < 1e-6) return null;
    [m[s], m[p]] = [m[p]!, m[s]!];
    for (let r = 0; r < 3; r++) if (r !== s) { const f = m[r]![s]! / m[s]![s]!; for (let k = s; k < 4; k++) m[r]![k]! -= f * m[s]![k]!; }
  }
  const b = m[1]![3]! / m[1]![1]!, c = m[2]![3]! / m[2]![2]!;
  if (Math.hypot(b, c) < 3) return null;
  const grad = (0.5 * Math.atan2(c, b)) / RAD;
  return (grad + 180) % 180;
}
