// Physik-Kern der Interferenz am Spalt, Mehrfachspalt und Gitter (S3), ohne Grafik, SI-Einheiten.
//
// Aufbau: Lichtquelle (Laser rot, grün, blau, unbekannter Laser X oder Weißlicht), Blendenrad mit Mehrfachspalten, Gittern und einem Einzelspalt,
// Schirm im Abstand a. Alles rechnet die Wellenoptik des Kerns (kern/welle.ts): I = Spaltfunktion × Gitterfunktion, exakte Winkel (sin α = s/√(s²+a²)).
//   Hauptmaxima:    g · sin(α_k) = k · λ                     Einzelspalt-Minima: b · sin(α_k) = k · λ
//   Schirmpunkt:    s_k = a · tan(α_k)
// Der Schirm ist 1,0 m breit (±0,5 m von der Mitte); Maxima weiter außen sind nicht zu sehen.
import { hauptmaximumSin, intensitaet, schirmLage, sinWinkel, WEISSLICHT, type Struktur } from "../kern/welle";

export const K = {
  /** halbe Breite des Schirms in m */
  schirmHalb: 0.5,
  aMin: 0.5,
  aMax: 5,
  /** Ablesegenauigkeit des Messwerkzeugs in m (0,5 mm) */
  ablese: 0.0001,
  /** Toleranz einer Ablesung von d_k an der Lupe in m: mit Hilfslinie 1,5 mm, ohne 1,0 mm (der Maßstab der Lupe ist 1 mm) */
  ableseTol: { hilfe: 0.0015, ohne: 0.001 },
  /** Wellenlängen der Laser in m */
  lam: { rot: 650e-9, gruen: 532e-9, blau: 445e-9 },
  lamXStandard: 488e-9,
  /** Spaltbreiten zur Wahl in m */
  breiten: [50e-6, 100e-6, 200e-6],
  spaltzahlen: [2, 3, 5, 10, 100],
};

export interface Blende {
  id: string;
  name: string;
  art: "spalte" | "gitter" | "einzel";
  /** Spaltabstand bzw. Gitterkonstante in m (Einzelspalt: 0) */
  g: number;
  /** Linien je mm (nur Gitter) */
  linien?: number;
}

/** Silberscheibe als Reflexionsgitter (kein Teil des Blendenrads): Der Laser läuft durch ein Loch im Schirm, die Scheibe wirft die Maxima zurück */
export const SCHEIBE: Blende & { b: number } = { id: "scheibe", name: "Silberscheibe", art: "gitter", g: 1.6e-6, b: 0.5e-6 };

/** Blendenrad: sechs Stellungen */
export const BLENDEN: readonly Blende[] = [
  { id: "mehr-025", name: "Mehrfachspalt 0,25 mm", art: "spalte", g: 250e-6 },
  { id: "mehr-050", name: "Mehrfachspalt 0,50 mm", art: "spalte", g: 500e-6 },
  { id: "gitter-80", name: "Gitter 80 Linien/mm", art: "gitter", g: 1e-3 / 80, linien: 80 },
  { id: "gitter-300", name: "Gitter 300 Linien/mm", art: "gitter", g: 1e-3 / 300, linien: 300 },
  { id: "gitter-600", name: "Gitter 600 Linien/mm", art: "gitter", g: 1e-3 / 600, linien: 600 },
  { id: "einzel", name: "Einzelspalt", art: "einzel", g: 0 },
];

export const LICHT_NAMEN = ["rotes Laserlicht", "grünes Laserlicht", "blaues Laserlicht", "Weißlicht", "Laser X"] as const;

export type InterferenzZustand = {
  /** 0 rot, 1 grün, 2 blau, 3 Weißlicht, 4 Laser X */
  licht: number;
  /** Wellenlänge von Laser X in m (dem Kind unbekannt) */
  lambdaX: number;
  /** Stellung des Blendenrads (Index in BLENDEN) */
  blende: number;
  /** Zahl der Spalte (beleuchtet) */
  N: number;
  /** Spaltbreite in m (Mehrfachspalte und Einzelspalt; beim Gitter ein Viertel der Gitterkonstante) */
  b: number;
  /** Abstand Blende–Schirm in m */
  a: number;
  /** Messpunkt (Zeiger, Messmarke) auf dem Schirm: Abstand von der Mitte in m, nach rechts positiv */
  s: number;
  /** Intensitätskurve im Schirmbild zeigen */
  kurve: boolean;
  ablesefehler: boolean;
  /** Messen: 0 = „Messwert übernehmen“ trägt k und d_k selbst ein, 1 = k zählen und d_k an der Lupe ablesen (mit Hilfslinie), 2 = ablesen ohne Hilfslinie (das Level legt es fest, Standard 0) */
  ablesen: number;
  /** 0 = Blendenrad (Durchlicht), 1 = Silberscheibe in Reflexion (das Level legt es fest, Standard 0) */
  scheibe: number;
  /** 1 = Messpunkt nur von Hand schieben: keine Sprungknöpfe, keine Ordnungsmarken (das Level legt es fest, Standard 0; beim Ablesen ohne Hilfslinie gilt das immer) */
  freihand: number;
  /** halbe Breite des Ausschnitts im Schirmbild in m, bleibt beim Verstellen gleich (das Level legt sie fest); 0 = auf das Muster zugeschnitten */
  halb: number;
};

export const START: InterferenzZustand = { licht: 0, lambdaX: K.lamXStandard, blende: 0, N: 2, b: 50e-6, a: 2, s: 0, kurve: true, ablesefehler: false, ablesen: 0, scheibe: 0, freihand: 0, halb: 0 };

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const raster = (v: number, schritt: number) => Math.round(v / schritt) * schritt;
const naechster = (v: number, liste: readonly number[]) => liste.reduce((best, x) => (Math.abs(x - v) < Math.abs(best - v) ? x : best), liste[0]!);

export function normalisiere(z: Partial<Record<string, number | boolean>>): InterferenzZustand {
  const zahl = (k: keyof InterferenzZustand): number => { const v = z[k]; return typeof v === "number" && Number.isFinite(v) ? v : (START[k] as number); };
  const schalter = (k: keyof InterferenzZustand) => (typeof z[k] === "boolean" ? (z[k] as boolean) : (START[k] as boolean));
  return {
    licht: Math.round(grenze(zahl("licht"), 0, 4)),
    lambdaX: Number((raster(grenze(zahl("lambdaX"), 380e-9, 780e-9), 1e-9)).toFixed(10)),
    blende: Math.round(grenze(zahl("blende"), 0, BLENDEN.length - 1)),
    N: naechster(zahl("N"), K.spaltzahlen),
    b: naechster(zahl("b"), K.breiten),
    a: Number(raster(grenze(zahl("a"), K.aMin, K.aMax), 0.05).toFixed(6)),
    s: Number(raster(grenze(zahl("s"), -K.schirmHalb, K.schirmHalb), 0.0001).toFixed(6)),
    kurve: schalter("kurve"),
    ablesefehler: schalter("ablesefehler"),
    ablesen: Math.round(grenze(zahl("ablesen"), 0, 2)),
    scheibe: Math.round(grenze(zahl("scheibe"), 0, 1)),
    freihand: Math.round(grenze(zahl("freihand"), 0, 1)),
    halb: Number(raster(grenze(zahl("halb"), 0, K.schirmHalb), 0.001).toFixed(4)),
  };
}

// ---------------------------------------------------------------------------
// Abgeleitete Größen

export interface Aufbau {
  blende: Blende;
  struktur: Struktur;
  /** Spaltabstand bzw. beim Einzelspalt die Spaltbreite (die „Strukturgröße“ der Auswertung) in m */
  gMass: number;
  weiss: boolean;
  /** Wellenlängen der Rechnung in m */
  lam: readonly number[];
  /** die eine Wellenlänge (Laser); bei Weißlicht 0 */
  lam1: number;
  lichtName: string;
}

export function aufbau(zs: InterferenzZustand): Aufbau {
  const reflex = zs.scheibe === 1;
  const bl = reflex ? SCHEIBE : BLENDEN[zs.blende]!;
  const b = reflex ? SCHEIBE.b : bl.art === "gitter" ? bl.g / 4 : zs.b;
  const struktur: Struktur = bl.art === "einzel" ? { N: 1, g: 0, b } : { N: reflex ? 100 : zs.N, g: bl.g, b };
  const weiss = zs.licht === 3;
  const lam1 = weiss ? 0 : zs.licht === 0 ? K.lam.rot : zs.licht === 1 ? K.lam.gruen : zs.licht === 2 ? K.lam.blau : zs.lambdaX;
  return { blende: bl, struktur, gMass: bl.art === "einzel" ? b : bl.g, weiss, lam: weiss ? WEISS : [lam1], lam1, lichtName: LICHT_NAMEN[zs.licht]! };
}

const WEISS = WEISSLICHT;

/**
 * Ordnungen k ≥ 1 (eine Schirmseite), die auf den Schirm passen: sichtbar mit Marke oder fehlend. Beim Gitter und Mehrfachspalt fehlt eine Ordnung,
 * wenn ihr Hauptmaximum genau auf ein Minimum der Spaltfunktion fällt (Intensität unter 0,2 % der Mitte); beim Gitter mit b = g/4 ist das jede vierte Ordnung.
 */
export function ordnungen(zs: InterferenzZustand): { marken: { art: "maximum" | "minimum"; k: number; s: number }[]; fehlend: number[]; schwach: number[] } {
  const A = aufbau(zs);
  const out: { art: "maximum" | "minimum"; k: number; s: number }[] = [];
  const fehlend: number[] = [];
  /** Ordnungen, die nicht genau ausfallen, aber unter der Schwelle liegen */
  const schwach: number[] = [];
  if (A.weiss) return { marken: out, fehlend, schwach };
  const einzel = A.blende.art === "einzel";
  // Gezählt wird, was das Schirmbild zeigt (der Ausschnitt), nicht der ganze 1-m-Schirm: Die Zahl im Erklärtext passt so zum Bild
  const grenze = Math.min(K.schirmHalb, ausschnittHalb(zs) + 5e-5);
  for (let k = 1; k < 60; k++) {
    const sinA = hauptmaximumSin(A.gMass, A.lam1, k);
    if (sinA === null) break;
    const s = schirmLage(sinA, zs.a);
    if (s > grenze) break;
    // ohne Licht keine Marke
    if (!einzel && intensitaet(A.struktur, A.lam1, sinA) < SCHWELLE) {
      // genau ausgefallen: Das Maximum k fällt auf das Minimum m der Spaltfunktion (k·b/g = m); sonst nur zu schwach
      const m = (k * A.struktur.b) / A.gMass;
      if (Math.abs(m - Math.round(m)) < 1e-6 && Math.round(m) >= 1) fehlend.push(k);
      else schwach.push(k);
      continue;
    }
    out.push({ art: einzel ? "minimum" : "maximum", k, s });
  }
  // fehlende Ordnungen hinter der letzten sichtbaren zählen nicht (dort ist der Schirm zu Ende oder die Helligkeit längst abgefallen)
  const letzte = out.length ? out[out.length - 1]!.k : 0;
  return { marken: out, fehlend: fehlend.filter((k) => k < letzte), schwach: schwach.filter((k) => k < letzte) };
}

/** Schwelle „sichtbar“: Anteil der Helligkeit in der Mitte */
export const SCHWELLE = 0.002;

/** Hauptmaxima bzw. beim Einzelspalt die Minima (k ≥ 1) auf der rechten Schirmseite, die auf den Schirm passen: Ordnung und Lage in m */
export function marken(zs: InterferenzZustand): { art: "maximum" | "minimum"; k: number; s: number }[] {
  return ordnungen(zs).marken;
}

/** Lage des k-ten Maximums (m) ohne Rücksicht auf den Schirmrand; null, wenn es das Maximum nicht gibt */
export function hauptmaximumLage(zs: InterferenzZustand, k: number): number | null {
  const A = aufbau(zs);
  if (A.weiss) return null;
  const sinA = hauptmaximumSin(A.gMass, A.lam1, k);
  return sinA === null ? null : schirmLage(sinA, zs.a);
}

/** relative Intensität am Messpunkt (Laser) bzw. mittlere über das Spektrum (Weißlicht) */
export function intensitaetAm(zs: InterferenzZustand, s = zs.s): number {
  const A = aufbau(zs);
  const sinA = sinWinkel(s, zs.a);
  return A.lam.reduce((sum, l) => sum + intensitaet(A.struktur, l, sinA), 0) / A.lam.length;
}

/** halbe Breite des gezeigten Ausschnitts im Schirmbild (m): der festgelegte Ausschnitt, sonst auf das Muster zugeschnitten */
export function ausschnittHalb(zs: InterferenzZustand): number {
  return zs.halb > 0 && zs.scheibe !== 1 ? zs.halb : ausschnittPassend(zs);
}

/** Ausschnitt, der auf das Muster zugeschnitten ist (m): Hauptmaxima bis zur 6. Ordnung, bei Beugung am Spalt bis zum 5. Minimum, höchstens der Schirm */
export function ausschnittPassend(zs: InterferenzZustand): number {
  // Scheibe: große Winkel, der ganze Schirm
  if (zs.scheibe === 1) return K.schirmHalb;
  const A = aufbau(zs);
  // Weißlicht und der unbekannte Laser X: feste Bezugswellenlänge, damit die Schirmskala die gesuchte Wellenlänge nicht verrät
  const lam = A.weiss || zs.licht === 4 ? 550e-9 : A.lam1;
  const einzel = A.blende.art === "einzel";
  const sinKlein = Math.min(0.97, einzel ? (5.5 * lam) / A.struktur.b : Math.min((6.5 * lam) / A.gMass, (2.5 * lam) / A.struktur.b));
  const halb = schirmLage(sinKlein, zs.a);
  return Math.max(0.004, Math.min(K.schirmHalb, halb * 1.05));
}

/** Zeiger-Messwert am Schirmpunkt: Ordnung des nächsten Hauptmaximums/Minimums innerhalb der Toleranz, sonst −1 */
export function naechsteMarke(zs: InterferenzZustand, s = zs.s, teiler = 6): number {
  const m = marken(zs);
  if (m.length === 0) return -1;
  const x = Math.abs(s);
  let best = -1, bestAbst = Infinity;
  for (const e of m) { const d = Math.abs(e.s - x); if (d < bestAbst) { bestAbst = d; best = e.k; } }
  const k = m.find((e) => e.k === best)!;
  const links = m.find((e) => e.k === best - 1)?.s ?? 0;
  const rechts = m.find((e) => e.k === best + 1)?.s;
  const abstand = Math.min(k.s - links, rechts === undefined ? Infinity : rechts - k.s);
  // Toleranz: ein Sechstel des Abstands zum Nachbarn (beim Ablesen genauer, siehe `teiler`), mindestens 0,4 mm (ein Zeigerpunkt der Schirmauflösung)
  return bestAbst <= Math.max(0.0004, abstand / teiler) ? best : -1;
}

/** wiederholbarer „Zufall“ zwischen −1 und 1 aus einem Wert (Ablesefehler gleich bei gleicher Einstellung) */
const streu = (x: number): number => { const t = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return (t - Math.floor(t)) * 2 - 1; };

/** abgelesener Abstand d_k von der Mitte in m: auf 0,1 mm gerundet, mit Ablesefehler bis ±1 mm */
export function abstandAblesen(zs: InterferenzZustand, s = zs.s): number {
  const fehler = zs.ablesefehler ? streu(Math.abs(s) * 1e4 + zs.a * 7 + zs.licht) * 0.001 : 0;
  return Math.max(0, Number((raster(Math.abs(s) + fehler, K.ablese)).toFixed(6)));
}

/**
 * Sollwert der Ablesung: Ordnung und wahre Lage (m, ohne Rundung, ohne Vorzeichen) des Maximums (beim Einzelspalt: Minimums), auf dem der Messpunkt steht;
 * null, wenn er auf keinem steht. Das Kind sieht den Wert nie, es zählt k und liest d_k an der Lupe ab.
 */
export function ableseSoll(zs: InterferenzZustand): { k: number; d: number } | null {
  const k = naechsteMarke(zs);
  if (k < 1) return null;
  const d = hauptmaximumLage(zs, k);
  return d === null ? null : { k, d };
}

/** Toleranz einer Ablesung von d_k in m (Ablesen mit Hilfslinie ist großzügiger) */
export const ableseToleranz = (zs: InterferenzZustand): number => (zs.ablesen === 1 ? K.ableseTol.hilfe : K.ableseTol.ohne);

/** Kennzahlen für Kurs-Ziele */
export function kennzahlen(zs: InterferenzZustand): Record<string, number | string | boolean> {
  const A = aufbau(zs);
  const m = marken(zs);
  const k1 = hauptmaximumLage(zs, 1);
  const naehe = naechsteMarke(zs);
  // Drehung von Zeiger 2 gegen Zeiger 1 in Grad (0 in der Mitte, 360 im 1. Maximum); ohne eine einzelne Wellenlänge oder ohne Nachbarspalt 0
  const drehung = A.lam1 > 0 && A.struktur.g > 0 ? (360 * A.struktur.g * Math.abs(sinWinkel(zs.s, zs.a))) / A.lam1 : 0;
  return {
    licht: A.lichtName,
    weiss: A.weiss,
    lambda: A.lam1,
    g: A.gMass,
    N: A.struktur.N,
    einzel: A.blende.art === "einzel",
    // Abstand des ersten Hauptmaximums von der Mitte in m (0, wenn es nicht auf den Schirm passt oder nicht existiert)
    d1: k1 !== null && k1 <= K.schirmHalb ? k1 : 0,
    // wie viele Ordnungen (je Seite) auf dem Schirm zu sehen sind
    ordnungen: m.length,
    markeK: naehe,
    zeigerDrehung: drehung,
    // Kurs-Bedingungen kennen nur Untergrenzen: die Obergrenze läuft über den negativen Wert
    zeigerDrehungNeg: -drehung,
    intensitaet: intensitaetAm(zs),
  };
}
