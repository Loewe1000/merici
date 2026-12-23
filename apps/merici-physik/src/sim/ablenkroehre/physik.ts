// Physik-Kern der Ablenkröhre (rein, SI-Einheiten, ohne Grafik). Elektronen werden mit U_B beschleunigt und laufen dann längs der x-Achse
// zwischen zwei waagerechte Platten (Abstand d, Länge l, Ablenkspannung U_y, oben positiv bei U_y > 0). Der Leuchtschirm mit Zentimeterraster
// liegt in der Bahnebene und reicht von x = 0 bis 10 cm. Klassische Rechnung (bei 5 kV ist v etwa 0,14·c).
//   im Feld:  y = U_y·x² / (4·d·U_B)            (e und m kürzen sich)
//   dahinter: gerade weiter in Richtung der Geschwindigkeit am Plattenende
import type { SimZustand } from "../kern/typen";

export const K = {
  e: 1.602176634e-19,
  m: 9.1093837015e-31,
  /** Plattenabstand der Standardröhre in m */
  d: 0.054,
  /** Plattenabstand der zweiten Röhre („Plattenabstand unbekannt“) in m */
  dUnbekannt: 0.045,
  lLang: 0.1,
  lKurz: 0.05,
  /** Breite des Rasterschirms in m und halbe Höhe */
  breite: 0.1,
  hoehe: 0.03,
  /** Abstand Kanonenaustritt vor dem Plattenanfang in m (nur Zeichnung) */
  vorlauf: 0.006,
  uBMax: 5000,
  uAMax: 5000,
  /** ab dieser Beschleunigungsspannung leuchtet die Spur auf dem Schirm sichtbar */
  uBSicht: 1000,
} as const;

export interface AblenkZustand extends SimZustand {
  heizung: boolean;
  UB: number;
  UA: number;
  /** 0 lange Platten (10 cm), 1 kurze Platten (5 cm) */
  platten: number;
  /** 0 alles bekannt, 1 U_B unbekannt (Netzgerät ohne Anzeige), 2 zweite Röhre mit unbekanntem Plattenabstand */
  unbekannt: number;
  /** 0 Werte werden eingetragen, 1 ablesen mit Hilfslinie, 2 ablesen */
  ablesen: number;
  /** Messstelle auf dem Raster in cm (1 bis 10) */
  xm: number;
  /** Vergleichskurve gestrichelt (0 = keine): Ablenk- und Beschleunigungsspannung */
  refA: number;
  refB: number;
  /** Zielkreuz auf dem Schirm in cm (0 = keines) */
  zielX: number;
  zielY: number;
}

export const START: AblenkZustand = { heizung: true, UB: 2500, UA: 0, platten: 0, unbekannt: 0, ablesen: 0, xm: 10, refA: 0, refB: 0, zielX: 0, zielY: 0 };

const zahl = (v: unknown, standard: number, min: number, max: number, schritt: number): number => {
  const n = typeof v === "number" && Number.isFinite(v) ? v : standard;
  const g = Math.min(max, Math.max(min, n));
  return schritt > 0 ? Number((Math.round(g / schritt) * schritt).toFixed(6)) : g;
};

export function normalisiere(z: Partial<SimZustand>): AblenkZustand {
  return {
    heizung: typeof z.heizung === "boolean" ? z.heizung : START.heizung,
    UB: zahl(z.UB, START.UB, 0, K.uBMax, 100),
    UA: zahl(z.UA, START.UA, -K.uAMax, K.uAMax, 100),
    platten: zahl(z.platten, 0, 0, 1, 1),
    unbekannt: zahl(z.unbekannt, 0, 0, 2, 1),
    ablesen: zahl(z.ablesen, 0, 0, 2, 1),
    xm: zahl(z.xm, START.xm, 1, 10, 1),
    refA: zahl(z.refA, 0, -K.uAMax, K.uAMax, 100),
    refB: zahl(z.refB, 0, 0, K.uBMax, 100),
    zielX: zahl(z.zielX, 0, 0, 10, 0),
    zielY: zahl(z.zielY, 0, -3, 3, 0),
  };
}

/** Geschwindigkeit nach Durchlaufen der Beschleunigungsspannung: ½·m·v² = e·U_B */
export const geschwindigkeit = (UB: number): number => Math.sqrt((2 * K.e * Math.max(0, UB)) / K.m);

export const plattenLaenge = (z: AblenkZustand): number => (z.platten === 1 ? K.lKurz : K.lLang);
export const plattenAbstand = (z: AblenkZustand): number => (z.unbekannt === 2 ? K.dUnbekannt : K.d);

/** Faktor k(x) in y = k(x)·U_y / (d·U_B): im Feld x²/4, dahinter l·(x − l/2)/2 */
export const kFaktor = (x: number, l: number): number => (x <= l ? (x * x) / 4 : (l * (x - l / 2)) / 2);

export interface Feld { l: number; d: number; UA: number; UB: number }
export const feldVon = (z: AblenkZustand, UA = z.UA, UB = z.UB): Feld => ({ l: plattenLaenge(z), d: plattenAbstand(z), UA, UB });

/** Auslenkung an der Stelle x in m (ohne Platten- oder Schirmgrenze) */
export const auslenkung = (f: Feld, x: number): number => (f.UB > 0 ? (kFaktor(Math.max(0, x), f.l) * f.UA) / (f.d * f.UB) : 0);

export interface Bahn {
  sichtbar: boolean;
  /** Punkte (x, y) in m auf dem Schirm, x von 0 bis zum Ende */
  punkte: [number, number][];
  /** wo die Spur endet: am rechten Rand des Schirms, an einer Platte oder am oberen oder unteren Schirmrand */
  ende: "rand" | "platte" | "kante";
  xEnde: number;
  yEnde: number;
}

const N = 100;

/** Bahn auf dem Schirm für einen Zustand (oder die Vergleichsspannungen) */
export function bahn(z: AblenkZustand, UA = z.UA, UB = z.UB): Bahn {
  const sichtbar = z.heizung && UB >= K.uBSicht;
  const f = feldVon(z, UA, UB);
  const punkte: [number, number][] = [];
  let ende: Bahn["ende"] = "rand";
  if (sichtbar) {
    let vx = 0, vy = 0;
    for (let i = 0; i <= N; i++) {
      const x = (K.breite * i) / N, y = auslenkung(f, x);
      const grenze = x <= f.l + 1e-12 ? f.d / 2 : K.hoehe;
      const art: Bahn["ende"] = x <= f.l + 1e-12 ? "platte" : "kante";
      if (Math.abs(y) > grenze) {
        // bis zur Grenze verlängern (linear zwischen den letzten beiden Punkten)
        const t = (Math.sign(y) * grenze - vy) / (y - vy);
        punkte.push([vx + t * (x - vx), Math.sign(y) * grenze]);
        ende = art;
        break;
      }
      punkte.push([x, y]);
      vx = x; vy = y;
    }
  }
  const letzter = punkte.at(-1) ?? [0, 0];
  return { sichtbar, punkte, ende, xEnde: letzter[0], yEnde: letzter[1] };
}

/** Auslenkung an der Messstelle: nur, wenn die Spur diese Stelle erreicht und auf dem Schirm liegt */
export function messwert(z: AblenkZustand): { ok: true; y: number } | { ok: false; grund: string } {
  if (!z.heizung) return { ok: false, grund: "Die Heizung ist aus." };
  if (z.UB < K.uBSicht) return { ok: false, grund: "Auf dem Schirm ist keine Spur zu sehen." };
  const b = bahn(z);
  const x = z.xm / 100;
  if (x > b.xEnde + 1e-9) return { ok: false, grund: b.ende === "platte" ? "Der Strahl trifft vorher auf eine Platte." : "Der Strahl verlässt vorher den Schirm." };
  const y = auslenkung(feldVon(z), x);
  if (Math.abs(y) > K.hoehe) return { ok: false, grund: "Die Spur liegt an dieser Stelle außerhalb des Rasters." };
  return { ok: true, y: z.ablesen === 2 ? y + streuung(y, z.xm) : y };
}

/** Streuung der Spur beim freien Ablesen (höchstens 0,4 mm): je Einstellung gleich, stetig und so flach, dass die Spur mit der Spannung nie zurückspringt */
export const streuung = (y: number, xm: number): number => 0.0004 * Math.sin((2 * Math.PI * y) / 0.004 + 2.1 * xm) * Math.min(1, Math.abs(y) / 0.002);

/** Toleranz beim Ablesen: 1 mm */
export const ABLESE_TOL = 0.001;
