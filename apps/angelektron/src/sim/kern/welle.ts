// Wellenoptik-Kern (ohne Grafik, SI): Beugung und Interferenz am Mehrfachspalt, Zeigerkette, Spektralfarben, Schirmbild als Farbzeile.
// Gemeinsam für die Interferenz (S3), die Elektronenbeugung (S2) und später Michelson (S13), Quantenobjekte am Doppelspalt (S15),
// Mach-Zehnder (S16) und Gitterspektrometer (S17).
//   Spaltfunktion:  sinc²(β)  mit β = π·b·sin(α)/λ           (Beugung am einzelnen Spalt der Breite b)
//   Gitterfunktion: (sin(N·δ/2) / (N·sin(δ/2)))²  mit δ = 2π·g·sin(α)/λ   (Interferenz von N Spalten im Abstand g)
//   Gesamt:         I(α) / I₀ = sinc²(β) · Gitterfunktion; Hauptmaxima bei g·sin(α_k) = k·λ (Gittergleichung)
export const H_PLANCK = 6.62607015e-34;
export const C_LICHT = 299792458;
export const E_LADUNG = 1.602176634e-19;
export const M_ELEKTRON = 9.1093837015e-31;

export const sinc = (x: number): number => (Math.abs(x) < 1e-8 ? 1 : Math.sin(x) / x);

/** (sin(N·δ/2) / (N·sin(δ/2)))²; bei δ = 2π·k (Hauptmaximum) genau 1 */
export function gitterFunktion(N: number, delta: number): number {
  const h = delta / 2;
  const s = Math.sin(h);
  if (Math.abs(s) < 1e-9) return 1;
  const r = Math.sin(N * h) / (N * s);
  return r * r;
}

export interface Struktur {
  /** Zahl der Spalte (1 = Einzelspalt) */
  N: number;
  /** Spaltabstand (Gitterkonstante) in m; bei N = 1 ohne Bedeutung */
  g: number;
  /** Spaltbreite in m */
  b: number;
}

/** relative Intensität I/I₀ bei sin(α) und Wellenlänge lam (m) */
export function intensitaet(st: Struktur, lam: number, sinA: number): number {
  const beta = (Math.PI * st.b * sinA) / lam;
  const delta = (2 * Math.PI * st.g * sinA) / lam;
  const sp = sinc(beta);
  return sp * sp * (st.N <= 1 ? 1 : gitterFunktion(st.N, delta));
}

/** sin(α) für einen Punkt im Abstand s von der Mitte des Schirms im Abstand a (exakt, keine Kleinwinkelnäherung) */
export const sinWinkel = (s: number, a: number): number => s / Math.hypot(s, a);
/** Punkt auf dem Schirm (Abstand von der Mitte) für sin(α) */
export const schirmLage = (sinA: number, a: number): number => (Math.abs(sinA) >= 1 ? Infinity : (a * sinA) / Math.sqrt(1 - sinA * sinA));

/** sin(α_k) des Hauptmaximums k-ter Ordnung am Gitter: sin(α_k) = k·λ/g; null, wenn es das Maximum nicht gibt (≥ 90°) */
export const hauptmaximumSin = (g: number, lam: number, k: number): number | null => (Math.abs((k * lam) / g) < 1 ? (k * lam) / g : null);

/** Zeigerkette der N Teilwellen an einem Schirmpunkt: Punkte der Kette (Länge je Zeiger sinc(β)/N), der resultierende Zeiger ist der Weg vom Anfang zum Ende */
export function zeigerKette(st: Struktur, lam: number, sinA: number): { punkte: [number, number][]; ende: [number, number]; betrag2: number; delta: number; laenge: number } {
  const beta = (Math.PI * st.b * sinA) / lam;
  const delta = st.N <= 1 ? 0 : (2 * Math.PI * st.g * sinA) / lam;
  const laenge = sinc(beta) / st.N;
  const punkte: [number, number][] = [[0, 0]];
  let x = 0, y = 0;
  for (let i = 0; i < st.N; i++) {
    x += laenge * Math.cos(i * delta);
    y += laenge * Math.sin(i * delta);
    punkte.push([x, y]);
  }
  return { punkte, ende: [x, y], betrag2: x * x + y * y, delta, laenge };
}

// ---------------------------------------------------------------------------
// Farben

/** sichtbares Licht: Wellenlänge in m → lineare Anzeigefarbe (0 bis 1 je Kanal, größter Kanal 1) */
export function spektralRgb(lam: number): [number, number, number] {
  const nm = lam * 1e9;
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = (645 - nm) / 65; }
  else r = 1;
  // Sehschärfe an den Rändern des Spektrums
  const f = nm < 420 ? 0.35 + (0.65 * (nm - 380)) / 40 : nm > 700 ? 0.35 + (0.65 * (780 - nm)) / 80 : 1;
  const m = Math.max(r, g, b, 1e-6);
  return [(r / m) * Math.max(0.15, f), (g / m) * Math.max(0.15, f), (b / m) * Math.max(0.15, f)];
}

/** Wellenlängen (m) des Weißlichts für die Rechnung: gleichmäßig von 400 bis 700 nm */
export const WEISSLICHT: readonly number[] = Array.from({ length: 25 }, (_, i) => (400 + i * 12.5) * 1e-9);

const WEISS_SUMME = WEISSLICHT.reduce<[number, number, number]>((s, l) => { const c = spektralRgb(l); return [s[0] + c[0], s[1] + c[1], s[2] + c[2]]; }, [0, 0, 0]);

export interface SchirmOpts {
  struktur: Struktur;
  /** Wellenlängen (m): ein Laser oder das Weißlicht-Spektrum */
  lam: readonly number[];
  /** Farbe je Wellenlänge, wenn sie nicht aus dem Spektrum kommt (z. B. ein gewählter Laser); sonst spektralRgb */
  farbe?: readonly [number, number, number];
  /** Abstand Spalt–Schirm in m */
  a: number;
  /** halbe Breite des gezeigten Ausschnitts in m */
  halb: number;
  /** Zahl der Bildpunkte (von −halb bis +halb) */
  n: number;
  /** Teilproben je Bildpunkt (schmale Maxima des Gitters gehen sonst verloren) */
  proben?: number;
}

/**
 * Schirmbild als Farbzeile: n Bildpunkte, je drei Werte (R, G, B, 0 bis 1, mit „Augenkennlinie“ √I). Laser: Farbe × Intensität.
 * Weißlicht: jede Wellenlänge liefert ihre Spektralfarbe, in der Mitte (α = 0) addiert sich alles zu Weiß.
 */
export function schirmFarben(o: SchirmOpts): Float32Array {
  const out = new Float32Array(o.n * 3);
  const proben = o.proben ?? 6;
  const weiss = o.lam.length > 1;
  const farben = o.lam.map((l) => (weiss ? spektralRgb(l) : (o.farbe ?? spektralRgb(l))));
  for (let i = 0; i < o.n; i++) {
    let r = 0, g = 0, b = 0, rM = 0, gM = 0, bM = 0;
    for (let p = 0; p < proben; p++) {
      const s = -o.halb + ((i + (p + 0.5) / proben) / o.n) * 2 * o.halb;
      const sinA = sinWinkel(s, o.a);
      let pr = 0, pg = 0, pb = 0;
      for (let j = 0; j < o.lam.length; j++) {
        const I = intensitaet(o.struktur, o.lam[j]!, sinA);
        const c = farben[j]!;
        pr += I * c[0]; pg += I * c[1]; pb += I * c[2];
      }
      if (weiss) { pr /= WEISS_SUMME[0]; pg /= WEISS_SUMME[1]; pb /= WEISS_SUMME[2]; }
      r += pr; g += pg; b += pb;
      rM = Math.max(rM, pr); gM = Math.max(gM, pg); bM = Math.max(bM, pb);
    }
    // Mittelwert und Spitze mischen: schmale Maxima bleiben als Linien sichtbar
    out[i * 3] = Math.sqrt(Math.min(1, 0.55 * (r / proben) + 0.45 * rM));
    out[i * 3 + 1] = Math.sqrt(Math.min(1, 0.55 * (g / proben) + 0.45 * gM));
    out[i * 3 + 2] = Math.sqrt(Math.min(1, 0.55 * (b / proben) + 0.45 * bM));
  }
  return out;
}

/** Intensitätskurve I/I₀ über dem Schirm (n Werte von −halb bis +halb) für eine Wellenlänge */
export function intensitaetsKurve(st: Struktur, lam: number, a: number, halb: number, n: number): Float32Array {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = intensitaet(st, lam, sinWinkel(-halb + ((i + 0.5) / n) * 2 * halb, a));
  return out;
}

// ---------------------------------------------------------------------------
// Bragg und de Broglie (Beugung von Elektronen und Röntgenstrahlung am Kristall)

/** de-Broglie-Wellenlänge von Elektronen nach der Beschleunigungsspannung U: λ = h/√(2·m·e·U); mit relativistischer Korrektur λ = h/√(2·m·e·U·(1 + e·U/(2·m·c²))) */
export function deBroglieElektron(U: number, relativistisch = false): number {
  const korr = relativistisch ? 1 + (E_LADUNG * U) / (2 * M_ELEKTRON * C_LICHT * C_LICHT) : 1;
  return H_PLANCK / Math.sqrt(2 * M_ELEKTRON * E_LADUNG * U * korr);
}

/** Glanzwinkel θ der Bragg-Bedingung 2·d·sin(θ) = n·λ (Bogenmaß); null, wenn es die Reflexion nicht gibt */
export const braggWinkel = (d: number, lam: number, n = 1): number | null => (Math.abs((n * lam) / (2 * d)) < 1 ? Math.asin((n * lam) / (2 * d)) : null);
