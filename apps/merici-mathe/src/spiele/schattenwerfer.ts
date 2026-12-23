// Schattenwerfer (Klasse 9 · Kapitel 4 Ähnlichkeit): Eine Lampe Z wirft das Dreieck ABC auf die Zielfigur A′B′C′. Das Kind tippt
// auf den Gitterpunkt, an dem die Lampe (das Streckzentrum) stehen muss. Die App zeichnet zu jedem Versuch den Schatten und die
// Strahlen. Reine Logik ohne React (Oberfläche: ui/Schattenwerfer.tsx).
//
// Zentrische Streckung mit Zentrum Z und Faktor k = n/d:  P′ = Z + k·(P − Z).
// Bei gegebenem Faktor (und bei Stufe 3 aus den Seitenlängen) gibt es genau ein Zentrum, das passt.

export type Stufe = 1 | 2 | 3;
export interface Pt { x: number; y: number }

/** Spielfeld: Gitterpunkte 0 bis BREITE und 0 bis HOEHE */
export const BREITE = 14;
export const HOEHE = 10;

export interface SRunde {
  stufe: Stufe;
  dreieck: Pt[];
  ziel: Pt[];
  z: Pt;
  n: number;
  d: number;
  /** Faktor als Zahl für die Anzeige im Aufgabentext (nur Stufe 1 und 2) */
  faktorGezeigt: boolean;
}

export const ROUNDS_SCHATTEN = 5;
export const FEHLER_SCHATTEN = 5;

type Rnd = () => number;
const ganz = (rnd: Rnd, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const wahl = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
const innen = (p: Pt) => p.x >= 0 && p.x <= BREITE && p.y >= 0 && p.y <= HOEHE;
const gleich = (a: Pt, b: Pt) => a.x === b.x && a.y === b.y;

/** Faktoren je Stufe als [Zähler, Nenner] */
const FAKTOREN: Record<Stufe, [number, number][]> = {
  1: [[2, 1], [3, 1]],
  2: [[1, 2], [1, 3], [-1, 1], [-2, 1]],
  3: [[2, 1], [3, 1], [3, 2], [1, 2], [2, 3], [-1, 1], [-2, 1], [-1, 2]],
};

/** Bild eines Punktes bei Streckung mit Zentrum z und Faktor n/d */
export function strecke(p: Pt, z: Pt, n: number, d: number): Pt {
  return { x: z.x + (n * (p.x - z.x)) / d, y: z.y + (n * (p.y - z.y)) / d };
}

export function faktorText(n: number, d: number): string {
  if (d === 1) return n < 0 ? `−${-n}` : String(n);
  return `${n < 0 ? "−" : ""}${Math.abs(n)}/${d}`;
}

const flaeche2 = (t: Pt[]) => (t[1].x - t[0].x) * (t[2].y - t[0].y) - (t[2].x - t[0].x) * (t[1].y - t[0].y);
const seite = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

export function schattenRunde(stufe: Stufe, rnd: Rnd): SRunde {
  const [n, d] = wahl(rnd, FAKTOREN[stufe]);
  for (let versuch = 0; versuch < 5000; versuch++) {
    const z = { x: ganz(rnd, 1, BREITE - 1), y: ganz(rnd, 1, HOEHE - 1) };
    // Vektoren vom Zentrum zu den Ecken: d · u, damit auch das Bild auf Gitterpunkten liegt
    const dreieck: Pt[] = [];
    const bild: Pt[] = [];
    for (let i = 0; i < 3; i++) {
      const u = { x: ganz(rnd, -4, 4), y: ganz(rnd, -3, 3) };
      const p = { x: z.x + d * u.x, y: z.y + d * u.y };
      dreieck.push(p);
      bild.push({ x: z.x + n * u.x, y: z.y + n * u.y });
    }
    if (dreieck.some((p) => gleich(p, z))) continue;
    if (![...dreieck, ...bild].every(innen)) continue;
    if (Math.abs(flaeche2(dreieck)) < 4) continue;
    // Original und Bild dürfen nicht übereinander liegen, die Kanten sollen lesbar sein
    if (bild.some((p, i) => gleich(p, dreieck[i]))) continue;
    const kleinste = Math.min(...[0, 1, 2].map((i) => seite(bild[i], bild[(i + 1) % 3])), ...[0, 1, 2].map((i) => seite(dreieck[i], dreieck[(i + 1) % 3])));
    if (kleinste < 1.4) continue;
    if (d > 1 && n > 0 && n < d && Math.abs(flaeche2(bild)) < 2) continue;
    // das Zentrum liegt nicht auf einem Gitterpunkt, der auch ein Eckpunkt ist, und die Eckpunkte sind verschieden
    const alle = [...dreieck, ...bild];
    if (alle.some((p, i) => alle.some((q, j) => i !== j && gleich(p, q)))) continue;
    return { stufe, dreieck, ziel: bild, z, n, d, faktorGezeigt: stufe !== 3 };
  }
  throw new Error("Keine Runde gefunden");
}

export interface Tipp { richtig: boolean; bild: Pt[]; hinweis: string }

const Richtung = (dx: number, dy: number): string => {
  const t: string[] = [];
  if (Math.abs(dx) > 1e-9) t.push(dx > 0 ? "rechts" : "links");
  if (Math.abs(dy) > 1e-9) t.push(dy > 0 ? "oben" : "unten");
  return t.length === 2 ? `zu weit ${t[0]} und zu weit ${t[1]}` : `zu weit ${t[0]}`;
};

/** Auswertung eines Tipps; `fehlerBisher` = wie oft in dieser Runde schon falsch getippt wurde */
export function pruefeTipp(r: SRunde, tipp: Pt, fehlerBisher: number): Tipp {
  const bild = r.dreieck.map((p) => strecke(p, tipp, r.n, r.d));
  const richtig = gleich(tipp, r.z);
  if (richtig) return { richtig, bild, hinweis: "" };
  const dx = bild[0].x - r.ziel[0].x;
  const dy = bild[0].y - r.ziel[0].y;
  let hinweis = `Dein Schatten liegt ${Richtung(dx, dy)}.`;
  // warum der Schatten so wandert: P′ = (1 − k)·Z + k·P, für k > 1 läuft er der Lampe entgegen
  hinweis += r.n > r.d
    ? " Bei diesem Faktor wandert der Schatten entgegen der Lampe: Schiebst du sie nach rechts, geht er nach links."
    : " Bei diesem Faktor wandert der Schatten mit der Lampe: Schiebst du sie nach rechts, geht er auch nach rechts.";
  if (fehlerBisher >= 1) hinweis += " Die Lampe steht auf der Geraden durch A und A′.";
  if (fehlerBisher >= 2) hinweis += " Auch die Gerade durch B und B′ geht durch die Lampe.";
  return { richtig, bild, hinweis };
}

/** Text nach der richtigen Lösung: Faktor und Seitenverhältnis (die Lösung ist dann schon gezeigt) */
export function loesungsText(r: SRunde): string {
  const k = faktorText(r.n, r.d);
  const orient = r.n < 0 ? " Weil der Faktor negativ ist, liegt der Schatten auf der anderen Seite der Lampe und steht auf dem Kopf." : "";
  return `Richtig! Die Lampe steht bei (${r.z.x}|${r.z.y}). Der Streckfaktor ist k = ${k}.${orient}`;
}

/** Die Faktoren, unter denen das Kind in Stufe 3 wählt */
export const faktorWahl = (): [number, number][] => FAKTOREN[3];

/** Prüfung der Faktorwahl in Stufe 3; null = richtig, sonst ein Hinweis ohne die Lösung */
export function pruefeFaktor(r: SRunde, n: number, d: number): string | null {
  if (n * r.d === r.n * d) return null;
  const betragGleich = Math.abs(n) * r.d === Math.abs(r.n) * d;
  if (betragGleich) return "Die Seitenlängen passen zu deinem Betrag. Prüfe, ob die Zielfigur auf dem Kopf steht: Dann ist der Faktor negativ, sonst positiv.";
  const gross = Math.abs(n) / d;
  const echt = seite(r.ziel[0], r.ziel[1]) / seite(r.dreieck[0], r.dreieck[1]);
  return gross > echt
    ? "Dein Faktor macht die Figur zu groß. Miss eine Seite von A′B′C′ in Kästchen und vergleiche sie mit der Seite von ABC."
    : "Dein Faktor macht die Figur zu klein. Miss eine Seite von A′B′C′ in Kästchen und vergleiche sie mit der Seite von ABC.";
}
