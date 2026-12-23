// Messgeräte, die mehrere Versuche brauchen: Was das Gerät anzeigt, wenn der wahre Wert `x` anliegt. Rein, ohne Darstellung, alles in SI.
// Jedes Gerät hat eine begrenzte Auflösung und streut so, wie ein echtes Schulgerät streut. Die Streuung ist fest aus (lauf, i) bestimmt:
// `lauf` zählt die Versuche (Neustart), `i` die Messungen oder die Einstellung. Darstellung: ui/messgeraete3d.ts und ui/DigitalAnzeige.tsx.
import { normal, poisson } from "./zufall";

/** auf die Auflösung des Geräts gerundet */
export const digital = (wert: number, aufloesung: number): number => Number((Math.round(wert / aufloesung) * aufloesung).toPrecision(12)) + 0;

/** Nachkommastellen, die zu einer Auflösung gehören (0,01 → 2) */
export const stellen = (aufloesung: number): number => Math.max(0, Math.ceil(-Math.log10(aufloesung) - 1e-9));

/** Text der Anzeige: feste Nachkommastellen, Dezimalkomma, echtes Minuszeichen. `faktor` rechnet in die Einheit des Geräts um (s → ms: 1000) */
export const anzeigeText = (wert: number, aufloesung: number, faktor = 1): string =>
  (digital(wert, aufloesung) * faktor).toFixed(stellen(aufloesung * faktor)).replace(".", ",").replace("-", "−");

// ---------------------------------------------------------------- Zeit

/** Handstoppuhr (Auflösung 0,01 s): Start und Stopp von Hand streuen zusammen um etwa 0,1 s. Darum misst man viele Perioden. */
export const STOPPUHR = { aufloesung: 0.01, streuung: 0.1 };
export const stoppuhr = (dauer: number, lauf: number, i: number): number =>
  digital(Math.max(0, dauer + STOPPUHR.streuung * normal(lauf + 11, i)), STOPPUHR.aufloesung);

/** Lichtschranke mit Zählgerät (Auflösung 0,1 ms): streut nur um wenige Zehntel Millisekunden */
export const LICHTSCHRANKE = { aufloesung: 1e-4, streuung: 1e-4 };
export const lichtschranke = (dauer: number, lauf: number, i: number): number =>
  digital(Math.max(0, dauer + LICHTSCHRANKE.streuung * normal(lauf + 23, i)), LICHTSCHRANKE.aufloesung);

/** Verdunkelungszeit einer Fahne der Breite `breite` (m), die mit der Geschwindigkeit v (m/s) durch die Schranke läuft; null: Sie steht */
export const dunkelzeit = (breite: number, v: number, lauf: number, i: number): number | null =>
  Math.abs(v) < 1e-6 ? null : lichtschranke(breite / Math.abs(v), lauf, i);

// ---------------------------------------------------------------- Kraft, Masse

export interface Federkraftmesser { max: number; teil: number }
/** übliche Federkraftmesser (Messbereich und Teilstrich in N) */
export const KRAFTMESSER: readonly Federkraftmesser[] = [
  { max: 1, teil: 0.02 }, { max: 2, teil: 0.05 }, { max: 5, teil: 0.1 }, { max: 10, teil: 0.2 }, { max: 20, teil: 0.5 },
];
export const kraftmesserFuer = (kraft: number): Federkraftmesser => KRAFTMESSER.find((k) => Math.abs(kraft) <= k.max) ?? KRAFTMESSER[KRAFTMESSER.length - 1]!;
/** Stellung des Zeigers (N): Reibung in der Hülse versetzt ihn um bis zu einem Drittel Teilstrich. Abgelesen wird vom Kind; null: überdehnt */
export function federZeiger(kraft: number, geraet: Federkraftmesser, lauf: number, i: number): number | null {
  if (kraft > geraet.max * 1.02) return null;
  return Math.max(0, kraft + (geraet.teil / 3) * Math.max(-1, Math.min(1, normal(lauf + 37, i) / 2)));
}

/** Laborwaage (Masse in kg): Anzeige auf 0,1 g, die letzte Stelle wackelt gelegentlich; null: überladen */
export const WAAGE = { aufloesung: 1e-4, max: 2.2 };
export const waage = (masse: number, lauf: number, i: number): number | null =>
  masse > WAAGE.max ? null : digital(masse + 0.4 * WAAGE.aufloesung * normal(lauf + 41, i), WAAGE.aufloesung);

// ---------------------------------------------------------------- Zählrohr

/** Zählrohr mit Torzeit: Nulleffekt (je Sekunde) und Totzeit (s) */
export const ZAEHLROHR = { nulleffekt: 0.4, totzeit: 1e-4 };
/** erwartete Zählrate (je Sekunde) bei der wahren Rate `rate` der Quelle am Rohr, mit Nulleffekt und Totzeit */
export const zaehlrate = (rate: number): number => {
  const r = Math.max(0, rate) + ZAEHLROHR.nulleffekt;
  return r / (1 + r * ZAEHLROHR.totzeit);
};
/** Impulse in einer Torzeit `tor` (s): Poisson-verteilt. Jede neue Messung braucht ein anderes i (oder einen anderen Lauf) */
export const impulse = (rate: number, tor: number, lauf: number, i: number): number => poisson(zaehlrate(rate) * tor, lauf + 53, i);

// ---------------------------------------------------------------- Magnetfeld

export interface Teslabereich { max: number; aufloesung: number }
/** Messbereiche des Teslameters (T): 20 mT, 200 mT, 2000 mT */
export const TESLAMETER: readonly Teslabereich[] = [{ max: 0.02, aufloesung: 1e-5 }, { max: 0.2, aufloesung: 1e-4 }, { max: 2, aufloesung: 1e-3 }];
export const teslaBereichFuer = (b: number): Teslabereich => TESLAMETER.find((r) => Math.abs(b) <= r.max) ?? TESLAMETER[TESLAMETER.length - 1]!;
/**
 * Anzeige der Hall-Sonde: nur die Komponente senkrecht zur Sonde (Winkel zwischen Feld und Sondennormale in Grad), Rauschen und Restversatz
 * von etwa einer Stelle. null: Messbereich überschritten.
 */
export function teslameter(b: number, lauf: number, i: number, opt: { winkel?: number; bereich?: Teslabereich } = {}): number | null {
  const bereich = opt.bereich ?? teslaBereichFuer(b);
  const senkrecht = b * Math.cos(((opt.winkel ?? 0) * Math.PI) / 180);
  if (Math.abs(senkrecht) > bereich.max) return null;
  return digital(senkrecht + bereich.aufloesung * (0.7 * normal(lauf + 61, i) + 0.3 * normal(lauf + 67, 0)) + senkrecht * 0.004 * normal(lauf + 71, 0), bereich.aufloesung);
}

// ---------------------------------------------------------------- Mikrofon und Oszilloskop

/** Messmikrofon mit Verstärker: Spannung (V) je Schalldruck (Pa) und Eigenrauschen (V) */
export const MIKROFON = { empfindlichkeit: 0.5, rauschen: 0.004 };
/** Spannungsverlauf am Mikrofon zu einem Schalldruckverlauf p(t) (Pa). Das Rauschen kommt erst im Oszilloskop dazu */
export const mikrofon = (druck: (t: number) => number) => (t: number): number => MIKROFON.empfindlichkeit * druck(t);

/** nächste Stufe eines Drehschalters mit den Stufen 1, 2, 5 mal Zehnerpotenz, die mindestens `wert` ist */
export function stufe125(wert: number): number {
  if (!(wert > 0)) return 1;
  const e = 10 ** Math.floor(Math.log10(wert));
  const f = wert / e;
  return Number(((f <= 1 + 1e-9 ? 1 : f <= 2 + 1e-9 ? 2 : f <= 5 + 1e-9 ? 5 : 10) * e).toPrecision(3));
}

export interface OsziOpt {
  /** Sekunden je Kästchen (10 Kästchen breit) */
  zeit: number;
  /** Volt je Kästchen (8 Kästchen hoch, Null in der Mitte) */
  spannung: number;
  /** Eigenrauschen in Volt (Standard: das des Mikrofonverstärkers) */
  rauschen?: number;
  /** Start bei steigendem Nulldurchgang, gesucht in den ersten `trigger` Sekunden (weglassen: Start bei t = 0) */
  trigger?: number;
  lauf?: number;
  punkte?: number;
}
/** Bild auf dem Schirm: Punkte in Kästchen (x 0 bis 10, y −4 bis 4), passend zu `<Kurvenbild oszi x={{min:0,max:10}} y={{min:-4,max:4}}>` */
export function oszillogramm(signal: (t: number) => number, opt: OsziOpt): [number, number][] {
  const n = opt.punkte ?? 500, lauf = opt.lauf ?? 1, rausch = opt.rauschen ?? MIKROFON.rauschen;
  let t0 = 0;
  if (opt.trigger) {
    const ds = opt.trigger / 2000;
    for (let t = ds; t <= opt.trigger; t += ds) if (signal(t - ds) < 0 && signal(t) >= 0) { t0 = t; break; }
  }
  return Array.from({ length: n + 1 }, (_, k) => {
    const x = (10 * k) / n;
    const u = signal(t0 + x * opt.zeit) + rausch * normal(lauf + 83, k);
    return [x, Math.max(-4, Math.min(4, u / opt.spannung))];
  });
}
