// Funkpeilung (Klasse 9 · Kapitel 5 Trigonometrie): Ein Schiff in Seenot ist hinter Nebel verborgen. Zwei Leuchttürme A und B
// peilen es an. Das Kind berechnet mit dem Sinussatz die Entfernung zum Schiff und schickt das Rettungsboot los.
// Reine Logik ohne React (Oberfläche: ui/Funkpeilung.tsx).
//
// Koordinaten: A = (0 | 0), B = (d | 0), Norden ist oben. Das Schiff liegt nördlich der Grundlinie.
// Stufe 1: Winkel an der Grundlinie, alle spitz, Türme 8, 10 oder 12 km auseinander.  Stufe 2: ein stumpfer Winkel, auch von B aus gefragt.
// Stufe 3: Peilungen als Kompasskurs (von Norden im Uhrzeigersinn) statt Winkel an der Grundlinie.

export type Stufe = 1 | 2 | 3;

export interface FRunde {
  stufe: Stufe;
  /** Abstand der Türme in km */
  d: number;
  /** Winkel an A und B zwischen Grundlinie und Peilstrahl, in Grad */
  alpha: number;
  beta: number;
  /** nur Stufe 3: Peilungen als Kompasskurs */
  peilA?: number;
  peilB?: number;
  /** Von welchem Turm aus wird die Entfernung gefragt? */
  von: "A" | "B";
  loesung: number;
  /** Entfernung von A bzw. B zum Schiff */
  rA: number;
  rB: number;
  ort: { x: number; y: number };
  /** erlaubte Abweichung in km */
  tol: number;
}

export const RUNDEN_PEILUNG = 5;
export const FEHLER_PEILUNG = 3;

type Rnd = () => number;
const ganz = (rnd: Rnd, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const rad = (g: number) => (g * Math.PI) / 180;
const runde1 = (x: number) => Math.round(x * 10) / 10;

export function dreieck(d: number, alpha: number, beta: number) {
  const g = rad(alpha + beta);
  const rA = (d * Math.sin(rad(beta))) / Math.sin(g);
  const rB = (d * Math.sin(rad(alpha))) / Math.sin(g);
  return { rA, rB, ort: { x: rA * Math.cos(rad(alpha)), y: rA * Math.sin(rad(alpha)) } };
}

/** Peilung (Kompasskurs von Norden im Uhrzeigersinn) aus dem Winkel an der Grundlinie, Schiff nördlich */
export const peilungVonA = (alpha: number) => (alpha <= 90 ? 90 - alpha : 450 - alpha);
export const peilungVonB = (beta: number) => (beta <= 90 ? 270 + beta : beta - 90);

export function peilRunde(stufe: Stufe, rnd: Rnd): FRunde {
  for (let versuch = 0; versuch < 2000; versuch++) {
    let d: number, alpha: number, beta: number;
    if (stufe === 1) {
      d = [8, 10, 12][ganz(rnd, 0, 2)];
      alpha = ganz(rnd, 30, 75);
      beta = ganz(rnd, 30, 75);
    } else if (stufe === 2) {
      d = [6, 8, 12, 15][ganz(rnd, 0, 3)];
      const stumpf = ganz(rnd, 100, 135);
      const spitz = ganz(rnd, 20, 40);
      [alpha, beta] = rnd() < 0.5 ? [stumpf, spitz] : [spitz, stumpf];
    } else {
      d = [7.5, 12, 12.5, 15][ganz(rnd, 0, 3)];
      alpha = ganz(rnd, 25, 80);
      beta = ganz(rnd, 25, 80);
      if (rnd() < 0.4) { if (rnd() < 0.5) alpha = ganz(rnd, 100, 125); else beta = ganz(rnd, 100, 125); }
    }
    if (alpha + beta > 160 || alpha + beta < 55) continue;
    const t = dreieck(d, alpha, beta);
    if (t.rA < 3 || t.rB < 3 || t.rA > 24 || t.rB > 24) continue;
    if (Math.abs(t.rA - t.rB) < 1.5) continue;
    const von: "A" | "B" = rnd() < 0.5 ? "A" : "B";
    const loesung = von === "A" ? t.rA : t.rB;
    return {
      stufe, d, alpha, beta, von, loesung, rA: t.rA, rB: t.rB, ort: t.ort, tol: Math.max(0.3, 0.02 * loesung),
      ...(stufe === 3 ? { peilA: peilungVonA(alpha), peilB: peilungVonB(beta) } : {}),
    };
  }
  throw new Error("Keine Runde gefunden");
}

export const istRichtig = (r: FRunde, eingabe: number) => Math.abs(eingabe - r.loesung) <= r.tol;

export interface Urteil { ok: boolean; hinweis: string; /** Bootsweg in km, auch bei falscher Antwort */ weg: number }

export function pruefeAntwort(r: FRunde, eingabe: number, fehlerBisher: number): Urteil {
  if (istRichtig(r, eingabe)) return { ok: true, hinweis: "", weg: r.loesung };
  const andere = r.von === "A" ? r.rB : r.rA;
  const tauschwinkel = (r.d * Math.sin(rad(r.von === "A" ? r.beta : r.alpha))) / Math.sin(rad(r.von === "A" ? r.alpha : r.beta));
  let hinweis: string;
  const falschWinkel = r.stufe === 3 && r.peilA != null && r.peilB != null && r.peilA + r.peilB < 180
    ? (r.d * Math.sin(rad(r.von === "A" ? r.peilB : r.peilA))) / Math.sin(rad(r.peilA + r.peilB))
    : null;
  if (falschWinkel != null && Math.abs(eingabe - falschWinkel) <= r.tol) {
    hinweis = "Die Peilung zählt von Norden, im Dreieck brauchst du aber die Winkel zur Grundlinie AB. Rechne die Peilungen erst in Dreieckswinkel um.";
  } else if (Math.abs(eingabe - andere) <= r.tol) {
    hinweis = `Das ist die Entfernung vom anderen Turm. Gefragt ist die Entfernung von Turm ${r.von}.`;
  } else if (Math.abs(eingabe - tauschwinkel) <= r.tol) {
    hinweis = "Die Strecke AB liegt dem Winkel am Schiff gegenüber. Welchen Winkel brauchst du dort, und wie bekommst du ihn?";
  } else if (eingabe < r.loesung) {
    hinweis = `Dein Boot hält ${r.loesung - eingabe > 3 ? "weit " : ""}vor dem Schiff an.`;
  } else {
    hinweis = `Dein Boot fährt ${eingabe - r.loesung > 3 ? "weit " : ""}am Schiff vorbei.`;
  }
  if (fehlerBisher >= 1) hinweis += ` Den Winkel am Schiff bekommst du aus der Winkelsumme.`;
  return { ok: false, hinweis, weg: eingabe };
}

/** Text zur Aufgabe */
export function aufgabeText(r: FRunde, zahl: (n: number) => string): string {
  const grund = r.stufe === 3
    ? `Turm B steht ${zahl(r.d)} km östlich von Turm A. Peilung von A: ${r.peilA}°, von B: ${r.peilB}°.`
    : `Die Türme A und B stehen ${zahl(r.d)} km auseinander. Von A wird das Schiff unter ${r.alpha}° gepeilt, von B unter ${r.beta}°.`;
  return `${grund} Wie weit ist das Schiff von Turm ${r.von} entfernt? Gib die Entfernung in km an, auf eine Stelle nach dem Komma.`;
}

export { runde1 };
