// Physik zum freien Fall und zum waagerechten Wurf (SI-Einheiten). Fall mit Luftwiderstand F = k·m·v² (geschlossene Lösung), Wurf der
// Stahlkugel ohne Luftwiderstand. Alle Messstreuungen sind fest aus (lauf, Einstellung) bestimmt.
import type { SimZustand, Wert } from "../kern/typen";
import { normal } from "../kern/zufall";

export const ORTE = [{ name: "Erde", g: 9.81 }, { name: "Himmelskörper X", g: 3.71 }];
export interface Koerper { name: string; masse: number; radius: number; /** Flächenfaktor k in 1/m: Verzögerung durch die Luft = k·v² */ k: number }
const k = (cw: number, flaeche: number, masse: number) => (cw * 1.2 * flaeche) / (2 * masse);
export const KOERPER: Koerper[] = [
  { name: "Stahlkugel (64 g)", masse: 0.064, radius: 0.0125, k: k(0.45, 4.9e-4, 0.064) },
  { name: "Holzkugel (6 g)", masse: 0.006, radius: 0.0125, k: k(0.45, 4.9e-4, 0.006) },
  { name: "Styroporkugel (1,5 g)", masse: 0.0015, radius: 0.025, k: k(0.45, 1.96e-3, 0.0015) },
  { name: "Papierblatt, flach (5 g)", masse: 0.005, radius: 0.105, k: k(1.2, 0.0624, 0.005) },
  { name: "Papierblatt, geknüllt (5 g)", masse: 0.005, radius: 0.025, k: k(0.45, 1.96e-3, 0.005) },
];
/** Abwurfgeschwindigkeiten der drei Federstufen (m/s); Stufe 3 steht auf keinem Schild */
export const STUFEN: Record<number, number> = { 1: 1.6, 2: 2.4, 3: 3.1 };
/** Zeit zwischen zwei Einzelbildern der Videoaufnahme (s) */
export const BILDABSTAND = 0.05;

export interface FallZustand extends Record<string, Wert> {
  /** 0 Fallapparat, 1 Abschussgerät (waagerechter Wurf) */
  versuch: number;
  /** eingestellte Fallhöhe am Fallapparat (m) */
  s: number;
  koerper: number;
  /** 1 mit Luft, 0 Fallröhre leer gepumpt */
  luft: number;
  ort: number;
  /** Abwurfhöhe des Abschussgeräts (m) */
  h: number;
  stufe: number;
  /** zweite Kugel fällt gleichzeitig mit dem Abschuss */
  partner: number;
  /** 0: noch nicht. Sonst losgelassen bzw. abgeschossen: Kennung der Einstellung dabei (gesetzt wird 1, `normalisiere` macht daraus die Kennung) */
  los: number;
  /** Nummer des Versuchsdurchgangs (für die Streuung) */
  lauf: number;
  /** Uhr: 1 echt, 0,1 zehnfach langsamer */
  zl: number;
  /** 1: Fallhöhe an der Skala ablesen */
  ablesen: number;
  /** Videoaufnahme auswerten: 1 Weg nach rechts, 2 Weg nach unten ablesen; `bild` wählt das Einzelbild */
  video: number;
  bild: number;
  /** 1: kein Abschuss (erst rechnen), dafür steht ein Becher auf dem Tisch */
  sperre: number;
  /** Entfernung des Bechers vom Abschussgerät (m) */
  becher: number;
  /** Merker, was schon gefallen ist: 1 Stahlkugel, 2 Holzkugel, 4 Stahlkugel aus 40 cm, 8 Stahlkugel aus 160 cm */
  gesehen: number;
}

export const START: FallZustand = { versuch: 0, s: 1.5, koerper: 0, luft: 1, ort: 0, h: 0.8, stufe: 2, partner: 0, los: 0, lauf: 0, zl: 1, ablesen: 0, video: 0, bild: 1, sperre: 0, becher: 0.3, gesehen: 0 };

const zahl = (v: unknown, min: number, max: number, schritt: number, std: number) => {
  const x = typeof v === "number" && Number.isFinite(v) ? v : std;
  return Number((Math.round(Math.max(min, Math.min(max, x)) / schritt) * schritt).toFixed(6));
};
const eins = (v: unknown, erlaubt: readonly number[], std: number) => (typeof v === "number" && erlaubt.includes(v) ? v : std);

/** Kennung der Einstellung, mit der losgelassen wurde (nie 0 oder 1) */
const kennung = (z: FallZustand): number =>
  2 + z.partner + 2 * (z.stufe + 4 * (Math.round(z.h * 20) + 30 * (Math.round(z.s * 100) + 256 * (z.luft + 2 * (z.koerper + 5 * (z.ort + 2 * z.versuch))))));

export function normalisiere(z: Partial<SimZustand>): FallZustand {
  const h = zahl(z.h, 0.2, 1.2, 0.05, START.h), stufe = eins(z.stufe, [1, 2, 3], START.stufe);
  const r: FallZustand = {
    versuch: eins(z.versuch, [0, 1], 0),
    s: zahl(z.s, 0.2, 2, 0.01, START.s),
    koerper: eins(z.koerper, [0, 1, 2, 3, 4], 0),
    luft: eins(z.luft, [0, 1], 1),
    ort: eins(z.ort, [0, 1], 0),
    h, stufe,
    partner: eins(z.partner, [0, 1], 0),
    los: 0,
    lauf: zahl(z.lauf, 0, 10000, 1, 0),
    zl: eins(z.zl, [1, 0.1], 1),
    ablesen: eins(z.ablesen, [0, 1], 0),
    video: eins(z.video, [0, 1, 2], 0),
    bild: zahl(z.bild, 0, Math.floor(Math.sqrt((2 * h) / ORTE[0]!.g) / BILDABSTAND), 1, 1),
    sperre: eins(z.sperre, [0, 1], 0),
    becher: zahl(z.becher, 0.2, 1.5, 0.01, START.becher),
    gesehen: zahl(z.gesehen, 0, 15, 1, 0),
  };
  // Nach jedem Umstellen hängt die Kugel wieder: Ein alter Abwurf gilt nur für seine Einstellung
  if (z.los === 1 || z.los === kennung(r)) r.los = kennung(r);
  return r;
}

export const gOrt = (z: FallZustand): number => ORTE[z.ort]!.g;

/** Fallstrecke: Beim Ablesen sitzt der Auslöser nie genau auf einem Zentimeterstrich */
export const fallhoehe = (z: FallZustand): number => (z.ablesen ? Number((z.s + 0.004 * Math.sin(z.s * 137)).toFixed(3)) : z.s);

const luftK = (z: FallZustand): number => (z.luft ? KOERPER[z.koerper]!.k : 0);

/** Fallzeit aus der Ruhe über die Strecke s bei der Verzögerung k·v² */
export function zeitFuer(s: number, g: number, kk: number): number {
  if (kk < 1e-9) return Math.sqrt((2 * s) / g);
  const u = kk * s;
  // acosh(e^u) = u + ln(1 + √(1 − e^(−2u))), bleibt auch für große u endlich
  return (u + Math.log(1 + Math.sqrt(1 - Math.exp(-2 * u)))) / Math.sqrt(g * kk);
}
/** gefallene Strecke nach der Zeit t */
export function wegNach(t: number, g: number, kk: number): number {
  if (kk < 1e-9) return 0.5 * g * t * t;
  const a = Math.sqrt(g * kk) * t;
  return (a + Math.log((1 + Math.exp(-2 * a)) / 2)) / kk;
}

/** wahre Dauer bis zum Aufprall (s) */
export const dauer = (z: FallZustand): number => (z.versuch === 0 ? zeitFuer(fallhoehe(z), gOrt(z), luftK(z)) : Math.sqrt((2 * z.h) / gOrt(z)));

/** Anzeige des Kurzzeitmessers: Auflösung 1 ms, der Auslöser lässt nicht immer gleich schnell los */
export const gemessen = (z: FallZustand): number => Number((dauer(z) + 0.0008 * normal(101, z.lauf * 977 + Math.round((z.versuch ? z.h : z.s) * 100))).toFixed(3));

/** Lage der fallenden Kugel: Höhe über der Auftreffstelle zur Zeit t */
export const hoeheFall = (z: FallZustand, t: number): number => (z.los ? Math.max(0, fallhoehe(z) - wegNach(t, gOrt(z), luftK(z))) : fallhoehe(z));

/** Lage der geworfenen Kugel zur Zeit t */
export function wurfOrt(z: FallZustand, t: number): { x: number; y: number } {
  const tt = Math.min(Math.max(0, t), dauer(z));
  return { x: STUFEN[z.stufe]! * tt, y: Math.max(0, z.h - 0.5 * gOrt(z) * tt * tt) };
}

/** Abdruck auf dem Kohlepapier: Wurfweite dieses Schusses mit kleiner Streuung */
export const wurfweite = (z: FallZustand): number => Number((STUFEN[z.stufe]! * dauer(z) + 0.004 * normal(113, z.lauf * 977 + Math.round(z.h * 100) + z.stufe * 7)).toFixed(3));

/** Lage im Einzelbild `bild` (x nach rechts, y gefallene Strecke), wie man sie im Video anklickt */
export function bildOrt(z: FallZustand, bild: number): { t: number; x: number; y: number } {
  const t = Number((bild * BILDABSTAND).toFixed(2));
  const fest = (salz: number) => (bild === 0 ? 0 : 0.003 * normal(salz, bild * 31 + z.stufe + Math.round(z.h * 100)));
  return { t, x: Number((STUFEN[z.stufe]! * t + fest(127)).toFixed(3)), y: Number((0.5 * gOrt(z) * t * t + fest(131)).toFixed(3)) };
}

/** Merker (siehe `gesehen`), die der gerade beendete Fall setzt */
export const merker = (z: FallZustand): number =>
  z.versuch !== 0 ? 0 : (z.koerper === 0 ? 1 | (Math.abs(z.s - 0.4) < 0.011 ? 4 : 0) | (Math.abs(z.s - 1.6) < 0.011 ? 8 : 0) : z.koerper === 1 ? 2 : 0);

export const gefallen = (z: FallZustand, t: number): boolean => z.los > 0 && t >= dauer(z);
