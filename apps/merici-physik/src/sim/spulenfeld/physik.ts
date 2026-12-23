// Physik des Magnetfeld-Labors (rein, SI): Felder auf dem Tisch (Stabmagnet, gerader Leiter, Spule mit Erdfeld) und auf der Messbank
// (lange Spule, Hallsonde auf der Schiene, Eisenkern, Teslameter mit Nullpunktfehler).
// Tischkoordinaten: x nach rechts, z nach vorn (zum Betrachter), y nach oben. Norden auf dem Tisch ist −z.
import { digital, teslaBereichFuer, teslameter } from "../kern/geraete";
import type { SimZustand } from "../kern/typen";
import { zufallszahl } from "../kern/zufall";

export const MU0 = 4e-7 * Math.PI;

export const K = {
  /** Horizontalkomponente des Erdfelds */
  erdfeld: 19e-6,
  magnet: { laenge: 0.1, breite: 0.02, pol: 0.045, staerke: 5e-6 },
  /** gerader Leiter senkrecht durch den Tisch */
  leiter: { strom: 20, radius: 0.004 },
  /** Spule auf dem Tisch: Achse in x, die Wicklung geht durch die Tischplatte */
  tischspule: { laenge: 0.12, radius: 0.03, windungen: 16, strom: 8 },
  tisch: { x: 0.16, z: 0.105 },
  /** Messbank: Radius der langen Spulen, Reichweite der Sonde, Nullpunktfehler der Sonde */
  radius: 0.02,
  xMax: 0.35,
  iMax: 5,
  nullpunkt: 0.00037,
  /** Eisenkern: Verstärkung am Spulenende und Sättigung */
  kern: { faktor: 12, saettigung: 0.15 },
  /** unbekannte Spule X */
  spuleX: { N: 420, l: 0.4 },
} as const;

export interface SpulenfeldZustand extends SimZustand {
  /** 0 Feldbilder auf dem Tisch, 1 Messbank */
  versuch: number;
  /** 0 Stabmagnet, 1 gerader Leiter, 2 Spule */
  quelle: number;
  strom: boolean;
  umgepolt: boolean;
  kx: number;
  kz: number;
  spaene: boolean;
  /** 0 Versuchsspule, 1 Spule X (Windungszahl unbekannt) */
  spule: number;
  N: number;
  l: number;
  I: number;
  x: number;
  winkel: number;
  kern: boolean;
  /** beim Nullabgleich gespeicherter Wert in T */
  tara: number;
  /** Teslameter angeschlossen */
  tesla: boolean;
  ablesen: number;
  /** nachträglich angeschlossenes Teslameter: Einstellung, bei der es angeschlossen wurde (0: nicht) */
  nach: number;
  /** 1: Die Gerätedaten nennen die Feldkonstante nicht (sie wird gemessen) */
  ohneMu0: number;
}

export const WINDUNGEN = [100, 200, 300] as const;
export const LAENGEN = [0.2, 0.3, 0.4, 0.6] as const;

/** Anzeige ohne Strom vor jedem Abgleich: Nullpunktfehler der Sonde */
export const TARA0 = teslameter(K.nullpunkt, 1, 0)!;

export const START: SpulenfeldZustand = {
  versuch: 0, quelle: 0, strom: false, umgepolt: false, kx: 0.1, kz: 0, spaene: false,
  spule: 0, N: 300, l: 0.4, I: 0, x: 0, winkel: 0, kern: false, tara: TARA0, tesla: true, ablesen: 0, nach: 0, ohneMu0: 0,
};

const zahl = (v: unknown, standard: number) => (typeof v === "number" && Number.isFinite(v) ? v : standard);
const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const raste = (v: number, schritt: number) => Number((Math.round(v / schritt) * schritt).toFixed(6)) + 0;
const nahe = (v: number, liste: readonly number[]) => liste.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));

/** Die Kompassnadel kann nicht dort liegen, wo ein Gerät steht: Sie rückt an den Rand */
function kompassPlatz(quelle: number, x: number, z: number): [number, number] {
  const s = z < 0 ? -1 : 1;
  if (quelle === 0 && Math.abs(x) < K.magnet.laenge / 2 + 0.015 && Math.abs(z) < 0.025) {
    return Math.abs(z) < 0.012 && Math.abs(x) > K.magnet.laenge / 2 - 0.005 ? [(x < 0 ? -1 : 1) * (K.magnet.laenge / 2 + 0.015), z] : [x, s * 0.025];
  }
  if (quelle === 1 && Math.hypot(x, z) < 0.02) {
    return Math.hypot(x, z) < 1e-9 ? [0, 0.02] : [raste((x * 0.02) / Math.hypot(x, z), 0.005), raste((z * 0.02) / Math.hypot(x, z), 0.005)];
  }
  if (quelle === 2 && Math.abs(x) < K.tischspule.laenge / 2 + 0.01 && Math.abs(z) > 0.015 && Math.abs(z) < 0.045) return [x, s * (Math.abs(z) < 0.03 ? 0.015 : 0.045)];
  return [x, z];
}

export function normalisiere(roh: Partial<SimZustand>): SpulenfeldZustand {
  const e = { ...START, ...roh } as SpulenfeldZustand;
  const versuch = e.versuch === 1 ? 1 : 0;
  const quelle = grenze(Math.round(zahl(e.quelle, 0)), 0, 2);
  const [kx, kz] = kompassPlatz(quelle, raste(grenze(zahl(e.kx, START.kx), -K.tisch.x, K.tisch.x), 0.005), raste(grenze(zahl(e.kz, 0), -K.tisch.z, K.tisch.z), 0.005));
  const spule = e.spule === 1 ? 1 : 0;
  const l = spule === 1 ? K.spuleX.l : nahe(zahl(e.l, START.l), LAENGEN);
  const kern = e.kern === true;
  let x = raste(grenze(zahl(e.x, 0), -K.xMax, K.xMax), 0.005);
  // Mit Eisenkern kommt die Sonde nicht in die Spule: Sie misst vor einer Stirnseite
  const ende = raste(l / 2 + 0.005, 0.005);
  if (kern && Math.abs(x) < ende) x = x < 0 ? -ende : ende;
  return {
    versuch, quelle, strom: e.strom === true, umgepolt: e.umgepolt === true, kx, kz, spaene: e.spaene === true,
    spule, N: nahe(zahl(e.N, START.N), WINDUNGEN), l,
    I: raste(grenze(zahl(e.I, 0), 0, K.iMax), 0.05), x, winkel: Math.round(grenze(zahl(e.winkel, 0), 0, 90)),
    kern, tara: grenze(zahl(e.tara, START.tara), -2, 2), tesla: e.tesla !== false, ablesen: grenze(Math.round(zahl(e.ablesen, 0)), 0, 1),
    nach: Math.max(0, Math.round(zahl(e.nach, 0))), ohneMu0: e.ohneMu0 === 1 ? 1 : 0,
  };
}

// ---------------------------------------------------------------- Messbank

/** wirkliche Windungszahl der eingesetzten Spule (bei Spule X für das Kind unbekannt) */
export const windungen = (z: SpulenfeldZustand): number => (z.spule === 1 ? K.spuleX.N : z.N);

/** Flussdichte auf der Achse einer Spule endlicher Länge an der Stelle x (0 = Mitte) */
export function spuleB(N: number, l: number, I: number, x: number, R = K.radius): number {
  const a = x + l / 2, b = x - l / 2;
  return ((MU0 * N * I) / (2 * l)) * (a / Math.hypot(a, R) - b / Math.hypot(b, R));
}

/** Näherung für die lange Spule */
export const langeSpule = (N: number, l: number, I: number): number => (MU0 * N * I) / l;

/** Flussdichte entlang der Achse an der Stelle der Sonde */
export function feldAmOrt(z: SpulenfeldZustand, x = z.x): number {
  const B = spuleB(windungen(z), z.l, z.I, x);
  return z.kern ? K.kern.saettigung * Math.tanh((K.kern.faktor * B) / K.kern.saettigung) : B;
}

/** Was die Sonde ohne Abgleich liefert: Anteil senkrecht zum Plättchen und Nullpunktfehler */
export function rohwert(z: SpulenfeldZustand): number | null {
  const b = feldAmOrt(z) * Math.cos((z.winkel * Math.PI) / 180) + K.nullpunkt;
  return teslameter(b, 1, Math.round(z.I * 2));
}

/** Kennung der Einstellung aus Spule und Strom: Ändert sich eine davon, ist das nachträglich angeschlossene Teslameter wieder ab */
export const einstellungsKennung = (z: Pick<SpulenfeldZustand, "N" | "l" | "I">): number => z.N * 1e5 + Math.round(z.l * 100) * 1000 + Math.round(z.I * 100);
export const nachgemessen = (z: SpulenfeldZustand): boolean => z.nach === einstellungsKennung(z);
export const angeschlossen = (z: SpulenfeldZustand): boolean => z.tesla || nachgemessen(z);

/** War die Sonde richtig eingesetzt? Abgeglichen und an einem Ort und in einer Lage, wo sie (auf 3 %) das Feld der Spulenmitte zeigt */
export function sondeRichtig(z: SpulenfeldZustand): boolean {
  if (!abgeglichen(z)) return false;
  const mitte = feldAmOrt(z, 0);
  return mitte === 0 || (feldAmOrt(z) * Math.cos((z.winkel * Math.PI) / 180)) / mitte >= 0.97;
}

/** Anzeige des Teslameters nach dem Abgleich; null: nicht angeschlossen oder Bereich überschritten */
export function anzeige(z: SpulenfeldZustand): { wert: number; aufloesung: number } | null {
  if (!angeschlossen(z)) return null;
  const roh = rohwert(z);
  if (roh === null) return null;
  const aufloesung = teslaBereichFuer(roh).aufloesung;
  return { wert: digital(roh - z.tara, aufloesung), aufloesung };
}

/** Passt der Nullabgleich? (höchstens drei Stellen daneben) */
export const abgeglichen = (z: SpulenfeldZustand): boolean => Math.abs(z.tara - TARA0) <= 3e-5;

// ---------------------------------------------------------------- Tisch

/** Feld der Quelle in der Tischebene [Bx, Bz], ohne Erdfeld */
export function quellenFeld(z: Pick<SpulenfeldZustand, "quelle" | "strom" | "umgepolt">, x: number, zz: number): [number, number] {
  if (z.quelle === 0) {
    let bx = 0, bz = 0;
    // Nordpol rechts (+x), Südpol links
    for (const s of [1, -1]) {
      const dx = x - s * K.magnet.pol, r3 = Math.max(1e-6, Math.hypot(dx, zz) ** 3);
      bx += (s * K.magnet.staerke * dx) / r3; bz += (s * K.magnet.staerke * zz) / r3;
    }
    return [bx, bz];
  }
  if (!z.strom) return [0, 0];
  const vz = z.umgepolt ? -1 : 1;
  if (z.quelle === 1) {
    // Strom nach oben: von oben gesehen gegen den Uhrzeigersinn
    const r2 = Math.max(K.leiter.radius ** 2, x * x + zz * zz);
    const f = (vz * MU0 * K.leiter.strom) / (2 * Math.PI * r2);
    return [f * zz, -f * x];
  }
  const { laenge, radius, windungen: w, strom } = K.tischspule;
  const SEG = 24;
  let bx = 0, bz = 0;
  for (let i = 0; i < w; i++) {
    const xi = -laenge / 2 + (laenge * (i + 0.5)) / w;
    for (let k = 0; k < SEG; k++) {
      const t = (2 * Math.PI * (k + 0.5)) / SEG, c = Math.cos(t), s = Math.sin(t);
      // Leiterstück dl = (0, −s, c)·R·dt, Abstandsvektor r = P − Q
      const rx = x - xi, ry = -radius * c, rz = zz - radius * s;
      const r3 = Math.max(1e-7, Math.hypot(rx, ry, rz) ** 3);
      const dly = -radius * s, dlz = radius * c;
      bx += (dly * rz - dlz * ry) / r3;
      bz += (-dly * rx) / r3;
    }
  }
  // Nordende rechts (+x), wenn nicht umgepolt
  const f = (vz * MU0 * strom * (2 * Math.PI)) / (SEG * 4 * Math.PI);
  return [f * bx, f * bz];
}

/** Richtung der Nordspitze in der Tischebene (Einheitsvektor [x, z]): Feld der Quelle und Erdfeld */
export function nadel(z: Pick<SpulenfeldZustand, "quelle" | "strom" | "umgepolt">, x: number, zz: number): [number, number] {
  const [bx, bz] = quellenFeld(z, x, zz);
  const tz = bz - K.erdfeld, n = Math.hypot(bx, tz) || 1;
  return [bx / n, tz / n];
}

export interface Span { x: number; z: number; rx: number; rz: number }
/** Steht an dieser Stelle ein Gerät? (dort liegen keine Späne) */
export const belegt = (quelle: number, x: number, z: number): boolean =>
  quelle === 0 ? Math.abs(x) < K.magnet.laenge / 2 + 0.003 && Math.abs(z) < K.magnet.breite / 2 + 0.003
    : quelle === 1 ? Math.hypot(x, z) < 0.01
      : Math.abs(x) < K.tischspule.laenge / 2 + 0.003 && Math.abs(Math.abs(z) - K.tischspule.radius) < 0.007;

/** Eisenfeilspäne: feste Streuorte; im starken Feld längs des Feldes, sonst zufällig */
export function spaene(z: Pick<SpulenfeldZustand, "quelle" | "strom" | "umgepolt">): Span[] {
  const liste: Span[] = [];
  const nx = 34, nz = 24;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const k = i * nz + j;
    const x = -K.tisch.x + (2 * K.tisch.x * (i + 0.15 + 0.7 * zufallszahl(5, k))) / nx;
    const y = -K.tisch.z + (2 * K.tisch.z * (j + 0.15 + 0.7 * zufallszahl(9, k))) / nz;
    if (belegt(z.quelle, x, y)) continue;
    const [bx, bz] = quellenFeld(z, x, y);
    const b = Math.hypot(bx, bz);
    const a = b > 4e-5 ? Math.atan2(bz, bx) + 0.15 * (zufallszahl(13, k) - 0.5) : 2 * Math.PI * zufallszahl(17, k);
    liste.push({ x, z: y, rx: Math.cos(a), rz: Math.sin(a) });
  }
  return liste;
}

/** Feldlinie ab (x, z) in Feldrichtung (vorzeichen −1: rückwärts), bis sie den Rand, einen Pol oder ihren Anfang erreicht */
export function feldlinie(z: Pick<SpulenfeldZustand, "quelle" | "strom" | "umgepolt">, x: number, y: number, vorzeichen = 1, schritt = 0.003, max = 400, rand: { x: number; z: number } = K.tisch): [number, number][] {
  const pfad: [number, number][] = [[x, y]];
  const richtung = (px: number, py: number): [number, number] => { const [a, b] = quellenFeld(z, px, py); const n = Math.hypot(a, b) || 1; return [(vorzeichen * a) / n, (vorzeichen * b) / n]; };
  let px = x, py = y;
  for (let i = 0; i < max; i++) {
    const [ax, ay] = richtung(px, py);
    const [bx, by] = richtung(px + (ax * schritt) / 2, py + (ay * schritt) / 2);
    px += bx * schritt; py += by * schritt;
    if (Math.abs(px) > rand.x || Math.abs(py) > rand.z) break;
    pfad.push([px, py]);
    if (z.quelle === 0 && Math.abs(px) < K.magnet.laenge / 2 && Math.abs(py) < K.magnet.breite / 2) break;
    if (i > 20 && Math.hypot(px - x, py - y) < schritt) { pfad.push([x, y]); break; }
  }
  return pfad;
}

/** Ausschnitt für das Spulenbild: so weit, dass sich die Linien außen herum schließen */
export const SPULE_WEIT = { x: 0.15, z: 0.135 };
/** Spulenfeld mit geschlossenen Linien: eine gerade durch die Mitte, je eine oben und unten außen herum zurück */
export function spulenLinien(z: Pick<SpulenfeldZustand, "quelle" | "strom" | "umgepolt">): [number, number][][] {
  const durch = (y: number) => [...feldlinie(z, 0, y, -1, 0.0015, 800, SPULE_WEIT).reverse(), ...feldlinie(z, 0, y, 1, 0.0015, 800, SPULE_WEIT).slice(1)];
  return [durch(0), ...[-0.021, -0.012, 0.012, 0.021].map((y) => (Math.abs(y) > 0.02 ? feldlinie(z, 0, y, 1, 0.0015, 800, SPULE_WEIT) : durch(y)))];
}

/** Feldlinien für das Schema und die Erklär-Bilder */
export function feldlinien(z: Pick<SpulenfeldZustand, "quelle" | "strom" | "umgepolt">): [number, number][][] {
  if (z.quelle !== 0 && !z.strom) return [];
  if (z.quelle === 1) {
    return [0.018, 0.033, 0.053, 0.08].map((r) => Array.from({ length: 73 }, (_, i) => {
      const t = ((z.umgepolt ? 1 : -1) * 2 * Math.PI * i) / 72;
      return [r * Math.cos(t), r * Math.sin(t)] as [number, number];
    }));
  }
  if (z.quelle === 0) {
    const winkel = [20, 50, 85, 120, 150];
    const linien = winkel.flatMap((g) => [1, -1].map((s) => feldlinie(z, K.magnet.pol + 0.014 * Math.cos((g * Math.PI) / 180), s * 0.014 * Math.sin((g * Math.PI) / 180))));
    // die weit ausholenden Linien auch vom Südpol her (rückwärts verfolgt, dann in Feldrichtung gedreht)
    const sued = [20, 50].flatMap((g) => [1, -1].map((s) => feldlinie(z, -K.magnet.pol - 0.014 * Math.cos((g * Math.PI) / 180), s * 0.014 * Math.sin((g * Math.PI) / 180), -1).reverse()));
    return [...linien, ...sued];
  }
  return [-0.02, -0.011, 0, 0.011, 0.02].map((y) => [...feldlinie(z, 0, y, -1).reverse(), ...feldlinie(z, 0, y, 1).slice(1)]);
}

export type KompassOrt = "innen" | "ende" | "seite" | "fern";
export function kompassOrt(z: SpulenfeldZustand): KompassOrt {
  if (z.quelle === 2 && Math.abs(z.kx) < K.tischspule.laenge / 2 - 0.01 && Math.abs(z.kz) <= 0.015) return "innen";
  if (Math.abs(z.kz) <= 0.02 && Math.abs(z.kx) > 0.05) return "ende";
  return Math.abs(z.kx) <= 0.03 ? "seite" : "fern";
}
