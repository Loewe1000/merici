// Zufallslabor: Baustein für Spiele, in denen das Kind Zufallsgeräte erforscht (Säckchen, Kugelbahn, Stichproben),
// Versuche durchführt und danach entscheidet oder vorhersagt. Nur Rechnung, kein React (Test: zufallslabor.test.ts).
// Grundsatz: Der Zufall ist Lernmaterial. Gewertet wird immer gegen die rechnerisch richtige Verteilung, nie gegen das,
// was die Versuche zufällig ergeben haben.

export type Rnd = () => number;

/** Ein Zufallsgerät mit verdeckter oder bekannter Verteilung */
export type Geraet =
  /** Säckchen mit Kugeln: Ziehen mit Zurücklegen, Klassen = Farben, Gewichte = Anteile (müssen nicht 1 ergeben) */
  | { art: "saeckchen"; klassen: { name: string; gewicht: number }[] }
  /** Kugelbahn (Galton-Brett): je Reihe die Wahrscheinlichkeit, links abzubiegen; Fach k = k-mal rechts */
  | { art: "bahn"; reihen: number[] }
  /** Stichprobe: n Versuche mit Trefferwahrscheinlichkeit p, Ergebnis = Trefferzahl (Binomialverteilung) */
  | { art: "stichprobe"; n: number; p: number };

export interface Ziehung {
  klasse: number;
  /** nur Kugelbahn: Weg der Kugel, 0 = links, 1 = rechts */
  pfad?: (0 | 1)[];
}

/** Anzahl der Klassen (Säckchen: Farben, Bahn: Fächer, Stichprobe: 0 bis n Treffer) */
export function klassenZahl(g: Geraet): number {
  if (g.art === "saeckchen") return g.klassen.length;
  if (g.art === "bahn") return g.reihen.length + 1;
  return g.n + 1;
}

export const FACH_NAMEN = ["A", "B", "C", "D", "E", "F"];

/** Binomialkoeffizient als Zahl (für n bis einige Hundert genau genug) */
function logFakultaet(n: number): number {
  let s = 0;
  for (let i = 2; i <= n; i++) s += Math.log(i);
  return s;
}

export function binomPmf(n: number, k: number, p: number): number {
  if (k < 0 || k > n) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  return Math.exp(logFakultaet(n) - logFakultaet(k) - logFakultaet(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

/** P(lo ≤ X ≤ hi) für X ~ B(n; p) */
export function binomBereich(n: number, p: number, lo: number, hi: number): number {
  let s = 0;
  const a = Math.max(0, Math.ceil(lo));
  const b = Math.min(n, Math.floor(hi));
  for (let k = a; k <= b; k++) s += binomPmf(n, k, p);
  return Math.min(1, s);
}

/** Verteilung des Geräts: Wahrscheinlichkeit je Klasse */
export function verteilung(g: Geraet): number[] {
  if (g.art === "saeckchen") {
    const sum = g.klassen.reduce((a, k) => a + k.gewicht, 0);
    return g.klassen.map((k) => k.gewicht / sum);
  }
  if (g.art === "bahn") {
    let v = [1];
    for (const pl of g.reihen) {
      const w = new Array(v.length + 1).fill(0);
      v.forEach((x, k) => { w[k] += x * pl; w[k + 1] += x * (1 - pl); });
      v = w;
    }
    return v;
  }
  return Array.from({ length: g.n + 1 }, (_, k) => binomPmf(g.n, k, g.p));
}

/** Ein Versuch */
export function ziehe(g: Geraet, rnd: Rnd): Ziehung {
  if (g.art === "saeckchen") {
    const sum = g.klassen.reduce((a, k) => a + k.gewicht, 0);
    let x = rnd() * sum;
    for (let i = 0; i < g.klassen.length; i++) {
      x -= g.klassen[i].gewicht;
      if (x < 0) return { klasse: i };
    }
    return { klasse: g.klassen.length - 1 };
  }
  if (g.art === "bahn") {
    const pfad: (0 | 1)[] = g.reihen.map((pl) => (rnd() < pl ? 0 : 1));
    return { klasse: pfad.reduce<number>((a, b) => a + b, 0), pfad };
  }
  let treffer = 0;
  for (let i = 0; i < g.n; i++) if (rnd() < g.p) treffer++;
  return { klasse: treffer };
}

/** k Versuche: Häufigkeiten je Klasse */
export function ziehungen(g: Geraet, k: number, rnd: Rnd): number[] {
  const h = new Array(klassenZahl(g)).fill(0);
  for (let i = 0; i < k; i++) h[ziehe(g, rnd).klasse]++;
  return h;
}

// ---------------------------------------------------------------------------------------------------------------
// Wertung (rechnerisch begründbar, nie vom Zufall abhängig)
// ---------------------------------------------------------------------------------------------------------------

/** Erwartungswert und Standardabweichung einer Binomialverteilung */
export const binomKenn = (n: number, p: number) => ({ mu: n * p, sigma: Math.sqrt(n * p * (1 - p)) });

/** Spielraum für Vorhersagen absoluter Häufigkeiten: etwa eine Standardabweichung, mindestens 3 */
export function prognoseToleranz(n: number, p: number): number {
  return Math.max(3, Math.floor(binomKenn(n, p).sigma));
}

/** Vorhersage „wie viele von n“ ist vertretbar, wenn sie nahe am Erwartungswert n · p liegt */
export function prognoseOk(antwort: number, n: number, p: number): boolean {
  return Math.abs(antwort - n * p) <= prognoseToleranz(n, p);
}

/** Anteilsschätzung (in Prozentpunkten) je Klasse nahe genug an der wahren Verteilung */
export function schaetzungOk(wahrProzent: number[], schaetzProzent: number[], toleranz: number): boolean {
  return wahrProzent.every((w, i) => Math.abs(w - schaetzProzent[i]) <= toleranz + 1e-9);
}

/** Wahrscheinlichkeit, dass eine Stichprobe (n, p) in der Zone [von, bis] liegt */
export const zoneAnteil = (n: number, p: number, von: number, bis: number) => binomBereich(n, p, von, bis);

/** Zeichnet Häufigkeitsanzeige: Anzahl in Prozent, ganzzahlig gerundet */
export const prozent = (anteil: number) => Math.round(anteil * 100);

/** Bruch (gekürzt) als Text „1/3“ aus Zähler und Nenner */
export function bruch(zaehler: number, nenner: number): string {
  const g = (a: number, b: number): number => (b === 0 ? a : g(b, a % b));
  const t = g(Math.abs(zaehler), Math.abs(nenner)) || 1;
  const z = zaehler / t, n = nenner / t;
  return n === 1 ? String(z) : `${z}/${n}`;
}

/** Klasse auf Fächer-Gruppen der Kugelbahn abbilden: Name „A“ usw. */
export const fachName = (k: number) => FACH_NAMEN[k] ?? String(k + 1);

/** Zufall mit Startwert (für Tests; die Oberfläche nimmt Math.random) */
export function seedRnd(seed: number): Rnd {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Spielraum für Rundung bei einer genau berechenbaren Anzahl: etwa 0,6 % von n, mindestens 1 */
export const rundungsToleranz = (n: number) => Math.max(1, Math.round(n * 0.006));

/** Bruch aus einer Wahrscheinlichkeit mit kleinem Nenner (für die Anzeige der Rechnung), z. B. 0,4444 → „4/9“ */
export function bruchVon(p: number): string {
  for (let nenner = 1; nenner <= 72; nenner++) {
    const z = Math.round(p * nenner);
    if (Math.abs(z / nenner - p) < 1e-9) return bruch(z, nenner);
  }
  return String(Math.round(p * 1000) / 1000).replace(".", ",");
}

/** Folge von Runden ohne Wiederholung (gleicher Schlüssel); nach vielen Versuchen wird zur Not doch wiederholt */
export function folge<T>(anzahl: number, erzeuge: () => T, schluessel: (t: T) => string): T[] {
  const aus: T[] = [];
  const benutzt = new Set<string>();
  for (let versuch = 0; aus.length < anzahl && versuch < 400; versuch++) {
    const t = erzeuge();
    const s = schluessel(t);
    if (benutzt.has(s) && versuch < 300) continue;
    benutzt.add(s);
    aus.push(t);
  }
  return aus;
}
