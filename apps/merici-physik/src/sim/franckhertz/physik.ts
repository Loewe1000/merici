// Physik-Kern des Franck-Hertz-Versuchs (S7), ohne Grafik. Spannungen in V, Energien der Elektronen in eV (Zahlenwert = Spannung), Längen in m.
//
// Aufbau: Glühkathode K, Gitter G im Abstand d, Auffänger A kurz hinter dem Gitter. Zwischen K und G liegt die Beschleunigungsspannung U₁, zwischen G und A
// die kleine Gegenspannung U₂. Die Elektronen gewinnen auf dem Weg x die Energie e·(U₁ − U_K)·x/d (U_K: Kontaktspannung) und stoßen mit den Gasatomen. Ab der
// Energie E_a regen sie ein Atom an und verlieren dabei genau E_a (unelastischer Stoß); darunter bleibt die Energie erhalten (elastische Stöße ändern sie kaum).
// Die Kontaktspannung ist so gewählt, dass die ganze Kennlinie wie am echten Gerät gut 2 V nach rechts verschoben ist: Das erste Maximum liegt nicht bei E_a.
// Modell: Wahrscheinlichkeitsverteilung über die Zahl j der Anregungen entlang des Wegs (Schritt für Schritt, ohne Zufall); die Anfangsenergie der
// Elektronen streut mit 0,4 eV. Am Gitter kommt ein Elektron mit E = E₀ + e·(U₁ − U_K) − j·E_a an und erreicht den Auffänger, wenn E größer als e·U₂ ist.
// Der Auffängerstrom ist I_A = I_E(U₁) · (Anteil der Elektronen, die ankommen); I_E wächst wie U₁^1,5 (Raumladung). So entstehen die Maxima im Abstand E_a.
//   Neon:        E_a = 18,7 eV, feste Dichte, Abstand K–G 5 cm
//   Quecksilber: E_a = 4,9 eV, Dampfdruck aus der Ofentemperatur T, Abstand K–G 1 cm
//   Gas X:       unbekanntes Edelgas für den Messauftrag, Aufbau wie Neon
import { C_LICHT, E_LADUNG, H_PLANCK } from "../kern/welle";

export const KB = 1.380649e-23;

export const K = {
  kontakt: 3.5,
  /** Streuung der Anfangsenergie der Elektronen in eV */
  sigmaE0: 0.4,
  /** Schritte zwischen Kathode und Gitter im Modell */
  schritte: 240,
  /** Raster der Kennlinie in V */
  rasterU: 0.1,
  u2Max: 10,
  tMin: 140, tMax: 200,
  /** Wirkungsquerschnitt der Anregung von Quecksilber in m² */
  sigmaHg: 4.3e-20,
  /** mittlere freie Weglänge der Anregung in Neon in m */
  lNeon: 1.2e-3,
  /** Strom an der Kathode bei der größten Spannung in nA */
  iMax: { neon: 20, hg: 40 },
  /** Auffänger erreicht von allen Elektronen höchstens so viele (elastische Streuung) */
  ausbeute: 0.8,
  /** Untergrund: Anteil des Stroms, der auch in den Minima fließt (Streuung, Ionen, Licht am Auffänger) */
  untergrund: 0.08,
  /** Maxima-Erkennung: Spitze muss sich um diesen Anteil ihres Stroms von den Tälern abheben (bei 140 °C sind die Stufen nur etwa 1 % hoch) */
  prominenz: 0.01,
  /** Abweichung beim Ablesen (Fehlerquelle) in V */
  ablese: 0.15,
} as const;

export interface Gas {
  id: "neon" | "hg" | "x";
  name: string;
  symbol: string;
  /** Anregungsenergie in eV */
  Ea: number;
  /** Abstand Kathode–Gitter in m */
  d: number;
  /** größte Spannung U₁ in V */
  u1Max: number;
}

export const GASE: readonly Gas[] = [
  { id: "neon", name: "Neon", symbol: "Ne", Ea: 18.7, d: 0.05, u1Max: 80 },
  { id: "hg", name: "Quecksilber", symbol: "Hg", Ea: 4.9, d: 0.01, u1Max: 30 },
  // unbekanntes Edelgas für den Messauftrag (Werte wie bei Argon), Aufbau und Weglänge wie bei Neon
  { id: "x", name: "Gas X", symbol: "X", Ea: 11.6, d: 0.05, u1Max: 60 },
];

export type FhZustand = {
  /** 0 = Neon, 1 = Quecksilber, 2 = unbekanntes Gas X */
  gas: number;
  /** Beschleunigungsspannung bei Neon in V */
  U1: number;
  /** Beschleunigungsspannung bei Quecksilber in V */
  U1h: number;
  /** Gegenspannung bei Neon in V */
  U2: number;
  /** Gegenspannung bei Quecksilber in V */
  U2h: number;
  /** Temperatur des Ofens in °C (nur Quecksilber) */
  T: number;
  ablesefehler: boolean;
  /** Beschleunigungs- und Gegenspannung beim Gas X in V */
  U1x: number;
  U2x: number;
  /** 1: U₁ wird am Zeigerinstrument abgelesen (keine Zahl am Regler, Ablese-Spalte in der Tabelle) */
  ablesen: number;
  /** Elektronen-Ansicht: 0 = keine, 1 = ohne Energiebalken, 2 = vollständig */
  innen: number;
  /** Diagramm: 0 = Strom über U₁, 1 = Strom über der Gegenspannung, 2 = über U₁ ohne automatische Aufnahme */
  kurve: number;
};

export const START: FhZustand = { gas: 1, U1: 0, U1h: 0, U2: 6, U2h: 1.5, T: 180, ablesefehler: false, U1x: 0, U2x: 4, ablesen: 0, innen: 2, kurve: 0 };

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const raster = (v: number, s: number) => Number((Math.round(v / s) * s).toFixed(6));
const zahl = (v: unknown, std: number) => (typeof v === "number" && Number.isFinite(v) ? v : std);

export function normalisiere(z: Partial<Record<string, number | boolean>>): FhZustand {
  return {
    gas: Math.round(grenze(zahl(z.gas, START.gas), 0, 2)),
    U1: raster(grenze(zahl(z.U1, START.U1), 0, GASE[0]!.u1Max), 0.1),
    U1h: raster(grenze(zahl(z.U1h, START.U1h), 0, GASE[1]!.u1Max), 0.1),
    U2: raster(grenze(zahl(z.U2, START.U2), 0, K.u2Max), 0.1),
    U2h: raster(grenze(zahl(z.U2h, START.U2h), 0, K.u2Max), 0.1),
    T: raster(grenze(zahl(z.T, START.T), K.tMin, K.tMax), 5),
    ablesefehler: z.ablesefehler === undefined ? START.ablesefehler : !!z.ablesefehler,
    U1x: raster(grenze(zahl(z.U1x, START.U1x), 0, GASE[2]!.u1Max), 0.1),
    U2x: raster(grenze(zahl(z.U2x, START.U2x), 0, K.u2Max), 0.1),
    ablesen: Math.round(grenze(zahl(z.ablesen, START.ablesen), 0, 1)),
    innen: Math.round(grenze(zahl(z.innen, START.innen), 0, 2)),
    kurve: Math.round(grenze(zahl(z.kurve, START.kurve), 0, 3)),
  };
}

export const gasVon = (z: FhZustand): Gas => GASE[z.gas]!;
/** die eingestellte Beschleunigungsspannung U₁ (je nach Gas der passende Regler) */
export const u1 = (z: FhZustand): number => (z.gas === 0 ? z.U1 : z.gas === 1 ? z.U1h : z.U1x);
/** die eingestellte Gegenspannung U₂ */
export const u2 = (z: FhZustand): number => (z.gas === 0 ? z.U2 : z.gas === 1 ? z.U2h : z.U2x);

/** Dampfdruck von Quecksilber in Pa bei der Temperatur T in °C */
export const dampfdruck = (tC: number): number => 10 ** (10.122 - 3190 / (tC + 273.15));
/** mittlere freie Weglänge der Anregung in m */
export function freieWeglaenge(z: FhZustand): number {
  if (z.gas !== 1) return K.lNeon;
  const n = dampfdruck(z.T) / (KB * (z.T + 273.15));
  return 1 / (n * K.sigmaHg);
}

// ---------------------------------------------------------------------------
// Verteilung über die Zahl der Anregungen

const KNOTEN = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2];
const GEWICHT = (() => { const w = KNOTEN.map((k) => Math.exp(-0.5 * k * k)); const s = w.reduce((a, b) => a + b, 0); return w.map((x) => x / s); })();

export interface Verteilung {
  /** Wahrscheinlichkeit für j Anregungen am Gitter (gewichtet über die Anfangsenergien), Index j */
  pj: number[];
  /** Anteil der Elektronen, die den Auffänger erreichen */
  durchlass: number;
  /** Zahl der Anregungen je Elektron in Schritten entlang des Wegs (Länge K.schritte) */
  anregung: number[];
}

/** Verteilung für die Spannung U1 (V), die Gegenspannung U2 (V) und das Gas; l: freie Weglänge in m */
export function verteilung(gas: Gas, l: number, U1: number, U2: number): Verteilung {
  const N = K.schritte;
  const ueff = Math.max(0, U1 - K.kontakt);
  const jMax = Math.min(9, Math.floor((ueff + 2) / gas.Ea) + 1);
  const q = 1 - Math.exp(-(gas.d / N) / l);
  const pj = new Array<number>(jMax + 1).fill(0);
  const anregung = new Array<number>(N).fill(0);
  let durchlass = 0;
  for (let k = 0; k < KNOTEN.length; k++) {
    const e0 = Math.max(0, K.sigmaE0 * KNOTEN[k]! + 0.8);
    let p = new Array<number>(jMax + 1).fill(0);
    p[0] = 1;
    for (let i = 0; i < N; i++) {
      const phi = (ueff * (i + 0.5)) / N;
      const neu = new Array<number>(jMax + 1).fill(0);
      for (let j = 0; j <= jMax; j++) {
        const pr = p[j]!;
        if (pr === 0) continue;
        const e = e0 + phi - j * gas.Ea;
        if (e >= gas.Ea && j < jMax) {
          neu[j + 1]! += pr * q;
          neu[j]! += pr * (1 - q);
          anregung[i]! += GEWICHT[k]! * pr * q;
        } else neu[j]! += pr;
      }
      p = neu;
    }
    for (let j = 0; j <= jMax; j++) {
      pj[j]! += GEWICHT[k]! * p[j]!;
      const eg = e0 + ueff - j * gas.Ea;
      durchlass += GEWICHT[k]! * p[j]! / (1 + Math.exp(-(eg - U2) / 0.12));
    }
  }
  return { pj, durchlass, anregung };
}

/** Strom an der Kathode in nA (Raumladungsgesetz: wächst mit U₁^1,5) */
export const emission = (gas: Gas, U1: number): number => (gas.id === "hg" ? K.iMax.hg : K.iMax.neon) * (U1 / gas.u1Max) ** 1.5;

/** Auffängerstrom in nA */
export function auffaengerStrom(z: FhZustand, U1: number = u1(z)): number {
  const gas = gasVon(z);
  if (U1 <= 0) return 0;
  const d = verteilung(gas, freieWeglaenge(z), U1, u2(z)).durchlass;
  return emission(gas, U1) * K.ausbeute * (K.untergrund + (1 - K.untergrund) * d);
}

// Kennlinie mit Zwischenspeicher (das Panel fragt sie bei jedem Bild ab)
const speicher = new Map<string, Float64Array>();

/** Kennlinie I_A(U₁) in nA im Raster K.rasterU von 0 bis zur größten Spannung des Gases (Index i gehört zu U₁ = i·rasterU) */
export function kennlinie(z: FhZustand): Float64Array {
  const gas = gasVon(z);
  const key = `${z.gas}|${u2(z)}|${z.gas === 1 ? z.T : 0}`;
  const alt = speicher.get(key);
  if (alt) return alt;
  const n = Math.round(gas.u1Max / K.rasterU) + 1;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = auffaengerStrom(z, i * K.rasterU);
  if (speicher.size > 40) speicher.clear();
  speicher.set(key, out);
  return out;
}

/** Spannungen der Maxima der Kennlinie in V (auf 0,01 V, Parabel durch die drei Punkte am Gipfel). Die Kennlinie wird über ±0,2 V geglättet (das Modell
 *  rechnet mit Schritten im Rohr und zackt etwas). Jede Spitze zählt, die sich von den Tälern beiderseits um mindestens 1 % ihres Stroms abhebt
 *  (Prominenz; auch die flachen Stufen bei 140 °C und kleiner Gegenspannung); ein festes Fenster würde kleine Spitzen neben höheren verschlucken. */
export function maxima(z: FhZustand): number[] {
  const R = kennlinie(z);
  const n = R.length;
  const I = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0, c = 0;
    for (let k = Math.max(0, i - 2); k <= Math.min(n - 1, i + 2); k++) { s += R[k]!; c++; }
    I[i] = s / c;
  }
  const out: { u: number; v: number }[] = [];
  for (let i = 1; i < n - 1; i++) {
    const v = I[i]!;
    if (!(v > I[i - 1]! && v >= I[i + 1]!)) continue;
    // linke und rechte Talsohle bis zum nächsten höheren Punkt
    let links = v, rechts = v;
    for (let k = i - 1; k >= 0 && I[k]! <= v; k--) links = Math.min(links, I[k]!);
    for (let k = i + 1; k < n && I[k]! <= v; k++) rechts = Math.min(rechts, I[k]!);
    if (v - Math.max(links, rechts) < K.prominenz * v) continue;
    const a = I[i - 1]!, b = v, c = I[i + 1]!;
    const nenner = a - 2 * b + c;
    const versatz = nenner === 0 ? 0 : (0.5 * (a - c)) / nenner;
    const u = Number(((i + versatz) * K.rasterU).toFixed(2));
    // Schulter oder Zacke dicht neben einem Maximum (näher als 40 % von E_a): nur die höhere Spitze zählt
    const letzte = out[out.length - 1];
    if (letzte && u - letzte.u < 0.4 * gasVon(z).Ea) { if (v > letzte.v) { letzte.u = u; letzte.v = v; } continue; }
    out.push({ u, v });
  }
  return out.map((m) => m.u);
}

/** Nummer des Maximums (ab 1), das höchstens `tol` V von U₁ entfernt liegt, sonst 0 */
/** Bei den Gasen mit weiten Abständen (Neon, X) sind die Spitzen breit: 0,6 V Spielraum, bei Quecksilber 0,25 V */
export function maximumNummer(z: FhZustand, tol = z.gas === 1 ? 0.25 : 0.6): number {
  const m = maxima(z);
  const u = u1(z);
  for (let i = 0; i < m.length; i++) if (Math.abs(m[i]! - u) <= tol) return i + 1;
  return 0;
}

/** Nummer des nächstliegenden Maximums (ab 1), ohne Maximum 0 */
export function naechstesMaximum(z: FhZustand): number {
  const m = maxima(z);
  const u = u1(z);
  let n = 0;
  for (let i = 0; i < m.length; i++) if (n === 0 || Math.abs(m[i]! - u) < Math.abs(m[n - 1]! - u)) n = i + 1;
  return n;
}

/** Zahl der Leuchtschichten: Orte im Rohr, an denen die Elektronen die Energie E_a erreichen (je 1 pro ganzem E_a der Spannung) */
export const schichtenZahl = (z: FhZustand): number => Math.max(0, Math.floor(Math.max(0, u1(z) - K.kontakt + 0.8) / gasVon(z).Ea));
/** Ort der ersten Leuchtschicht (die der Kathode am nächsten liegt) von 0 (Kathode) bis 1 (Gitter); ohne Schicht 2 */
export const schichtOrt = (z: FhZustand): number => (schichtenZahl(z) === 0 ? 2 : (gasVon(z).Ea - 0.8) / (u1(z) - K.kontakt));

/** Profil der Anregungen entlang des Rohrs in `n` Abschnitten, größter Wert 1 (für das Leuchten); helligkeit: 0 bis 1 insgesamt */
export function leuchtProfil(z: FhZustand, n = 48): { profil: number[]; helligkeit: number } {
  const U = u1(z);
  const gas = gasVon(z);
  if (U <= K.kontakt) return { profil: new Array<number>(n).fill(0), helligkeit: 0 };
  const v = verteilung(gas, freieWeglaenge(z), U, u2(z));
  const profil = new Array<number>(n).fill(0);
  const pro = K.schritte / n;
  for (let i = 0; i < K.schritte; i++) profil[Math.min(n - 1, Math.floor(i / pro))]! += v.anregung[i]!;
  const m = Math.max(...profil, 1e-12);
  const summe = v.anregung.reduce((a, b) => a + b, 0);
  return { profil: profil.map((x) => x / m), helligkeit: Math.min(1, (summe / 3) * (emission(gas, U) / emission(gas, gas.u1Max)) ** 0.5 * 1.2) };
}

/** Wellenlänge des Lichts beim Rückfall in den Grundzustand λ = h·c / E_a in m */
export const wellenlaengeRueckfall = (Ea: number): number => (H_PLANCK * C_LICHT) / (Ea * E_LADUNG);

const streu = (x: number): number => { const t = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return (t - Math.floor(t)) * 2 - 1; };

/** abgelesene Spannung U₁ (auf 0,1 V; mit Ablesefehler bis ±0,15 V) */
export function u1Ablesen(z: FhZustand): number {
  const roh = u1(z);
  const fehler = z.ablesefehler ? streu(roh * 7.31 + u2(z) + z.gas) * K.ablese : 0;
  return Number(raster(Math.max(0, roh + fehler), 0.1).toFixed(1));
}

export const stromAblesen = (nA: number): number => Number(nA.toPrecision(3));

export function kennzahlen(z: FhZustand): Record<string, number | string | boolean> {
  const gas = gasVon(z);
  const m = maxima(z);
  return {
    gas: gas.id,
    Ea: gas.Ea,
    U1: u1(z),
    U2: u2(z),
    T: z.T,
    strom: auffaengerStrom(z),
    maximumNr: maximumNummer(z),
    maximaZahl: m.length,
    abstand: m.length >= 2 ? (m[m.length - 1]! - m[0]!) / (m.length - 1) : 0,
    schichten: schichtenZahl(z),
    schichtOrt: schichtOrt(z),
    // Abstand der ersten Schicht zur Kathode und zum Gitter (für Rückmeldungen mit Richtung)
    vorKathode: schichtOrt(z),
    vorGitter: 1 - schichtOrt(z),
    // Spielraum zum zweiten Maximum: negativ heißt „noch davor“ (abZweitem) oder „schon dahinter“ (bisZweitem)
    abZweitem: m.length > 1 ? u1(z) - (m[1]! - 0.25) : -1,
    bisZweitem: m.length > 1 ? m[1]! + 0.25 - u1(z) : -1,
    lambdaRueckfall: wellenlaengeRueckfall(gas.Ea),
    weglaenge: freieWeglaenge(z),
  };
}

// ---------------------------------------------------------------------------
// Elektronen-Ansicht: einzelne Elektronen mit festem Zeitschritt und Zufall (Zufallszahlen aus einem festen Startwert)

export interface Elektron {
  /** Ort 0 (Kathode) bis 1 (Gitter) */
  x: number;
  /** Zahl der Anregungen bisher */
  j: number;
  /** Anfangsenergie in eV */
  e0: number;
  /** Restzeit des Aufleuchtens nach einer Anregung (s) */
  blitz: number;
}

export function zufall(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Energie eines Elektrons in eV am Ort x */
export const elektronEnergie = (z: FhZustand, el: Elektron): number => el.e0 + Math.max(0, u1(z) - K.kontakt) * el.x - el.j * gasVon(z).Ea;

export class ElektronenLauf {
  readonly elektronen: Elektron[] = [];
  /** Elektronen, die am Gitter angekommen sind, und davon die, die den Auffänger erreichen */
  gesamt = 0;
  anode = 0;
  /** Anregungen insgesamt */
  stoesse = 0;
  private readonly rng: () => number;
  private readonly gas: Gas;
  private readonly lNorm: number;
  private ueff: number;
  private readonly c: number;

  constructor(public z: FhZustand, n = 10, seed = 1) {
    this.rng = zufall(seed);
    this.gas = gasVon(z);
    this.lNorm = freieWeglaenge(z) / this.gas.d;
    this.ueff = Math.max(0, u1(z) - K.kontakt);
    this.c = 0.7 / Math.sqrt(this.gas.Ea);
    for (let i = 0; i < n; i++) this.elektronen.push({ x: (i / n) * 0.9, j: 0, e0: this.neueEnergie(), blitz: 0 });
  }

  /** Spannung nachführen, ohne die Elektronen neu zu starten (U₁ ändert sich z. B. während der Aufnahme der Kennlinie); Gas, U₂ und Temperatur bleiben gleich */
  setzeZustand(z: FhZustand): void {
    this.z = z;
    this.ueff = Math.max(0, u1(z) - K.kontakt);
  }

  private neueEnergie(): number {
    const u1_ = this.rng(), u2_ = this.rng();
    const g = Math.sqrt(-2 * Math.log(1 - u1_)) * Math.cos(2 * Math.PI * u2_);
    return Math.max(0, 0.8 + K.sigmaE0 * Math.max(-2, Math.min(2, g)));
  }

  schritt(ds: number): void {
    for (const el of this.elektronen) {
      el.blitz = Math.max(0, el.blitz - ds);
      const e = elektronEnergie(this.z, el);
      const v = this.c * Math.sqrt(Math.max(e, 0.6));
      const weg = v * ds;
      // feine Teilschritte: die freie Weglänge ist oft kürzer als der Weg in einem Zeitschritt
      const teile = Math.max(1, Math.ceil(weg / (0.25 * this.lNorm)));
      for (let t = 0; t < teile && el.x < 1; t++) {
        const eT = elektronEnergie(this.z, el);
        if (eT >= this.gas.Ea && this.rng() < 1 - Math.exp(-weg / teile / this.lNorm)) { el.j++; el.blitz = 0.3; this.stoesse++; }
        el.x += weg / teile;
      }
      if (el.x >= 1) {
        this.gesamt++;
        if (this.e(el, 1) > u2(this.z)) this.anode++;
        el.x = 0; el.j = 0; el.e0 = this.neueEnergie(); el.blitz = 0;
      }
    }
  }

  private e(el: Elektron, x: number): number { return el.e0 + this.ueff * x - el.j * this.gas.Ea; }
}

/** Id des Reglers für die Beschleunigungsspannung je Gas */
export const u1Id = (z: FhZustand): "U1" | "U1h" | "U1x" => (z.gas === 0 ? "U1" : z.gas === 1 ? "U1h" : "U1x");
