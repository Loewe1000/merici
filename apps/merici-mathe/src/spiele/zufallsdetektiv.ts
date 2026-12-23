// Zufalls-Detektiv (Klasse 7, Kapitel 6): Ein Säckchen mit verdeckter Aufteilung in Farben. Das Kind darf in jeder Runde
// höchstens `budget` Mal ziehen (mit Zurücklegen), schätzt dann die Anteile und bekommt sie erst bei richtiger Antwort
// enthüllt. Wertung: Die Schätzung muss nahe an der wahren Aufteilung liegen (Toleranz in Prozentpunkten), unabhängig
// davon, was die Strichliste zufällig ergeben hat. Wer sparsam und richtig liegt, bekommt einen Sparsam-Stern.
import { folge, schaetzungOk, type Geraet, type Rnd } from "./zufallslabor";

export type DetektivStufe = 1 | 2 | 3;

export interface DetektivRunde {
  /** Gewichte = Prozent, Summe 100 */
  klassen: { name: string; gewicht: number }[];
  budget: number;
  /** Toleranz je Farbe in Prozentpunkten */
  toleranz: number;
  /** so viele Versuche mindestens, bevor das Kind melden darf */
  minVersuche: number;
  /** Raster der Anteile (Hinweis an das Kind: „volle Zehner“) */
  raster: 5 | 10;
}

export const DETEKTIV_RUNDEN = 5;
export const DETEKTIV_FEHLER = 2;
/** darunter heißt es „ziehe mehr“ (liegt bewusst unter der Sparsam-Grenze) */
export const DETEKTIV_WENIG = 100;

const NAMEN = ["rot", "blau", "gelb", "grün"];

const einer = (rnd: Rnd, xs: readonly number[][]) => xs[Math.floor(rnd() * xs.length)];
function mischenKopie<T>(rnd: Rnd, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** alle Aufteilungen in `k` Farben mit Schritt `raster`, jede Farbe zwischen `min` und `max`, größter Abstand mindestens `spanne` */
function aufteilungen(k: number, raster: number, min: number, max: number, spanne: number): number[][] {
  const aus: number[][] = [];
  const rek = (rest: number, teil: number[]) => {
    if (teil.length === k - 1) {
      if (rest >= min && rest <= max && rest % raster === 0) {
        const v = [...teil, rest];
        if (v.every((x, i) => i === 0 || x >= v[i - 1]) && Math.max(...v) - Math.min(...v) >= spanne) aus.push(v);
      }
      return;
    }
    for (let x = min; x <= max; x += raster) if (rest - x >= min) rek(rest - x, [...teil, x]);
  };
  rek(100, []);
  return aus;
}

const AUFTEILUNGEN: Record<DetektivStufe, number[][]> = {
  // zwei Farben, volle Zehner, gut zu unterscheiden
  1: [[10, 90], [20, 80], [30, 70], [40, 60], [50, 50], [60, 40], [70, 30], [80, 20], [90, 10]],
  // drei Farben, volle Zehner, deutlich verschieden
  2: aufteilungen(3, 10, 10, 70, 30),
  // drei Farben, volle Fünfer, etwas näher beieinander, aber kein „fast gleich“ zum Raten
  3: aufteilungen(3, 5, 10, 60, 30),
};

const BUDGET: Record<DetektivStufe, number> = { 1: 400, 2: 500, 3: 500 };
const TOLERANZ: Record<DetektivStufe, number> = { 1: 5, 2: 5, 3: 5 };

export function detektivRunde(stufe: DetektivStufe, rnd: Rnd): DetektivRunde {
  const anteile = mischenKopie(rnd, einer(rnd, AUFTEILUNGEN[stufe]));
  const namen = mischenKopie(rnd, NAMEN).slice(0, anteile.length);
  return {
    klassen: anteile.map((g, i) => ({ name: namen[i], gewicht: g })),
    budget: BUDGET[stufe],
    toleranz: TOLERANZ[stufe],
    minVersuche: 10,
    raster: stufe === 3 ? 5 : 10,
  };
}

/** fünf Runden ohne gleiche Aufteilung */
export const detektivFolge = (stufe: DetektivStufe, rnd: Rnd, anzahl = DETEKTIV_RUNDEN): DetektivRunde[] =>
  folge(anzahl, () => detektivRunde(stufe, rnd), (r) => (stufe === 1 ? r.klassen.map((k) => k.gewicht) : r.klassen.map((k) => k.gewicht).sort()).join("-"));

export const detektivGeraet = (r: DetektivRunde): Geraet => ({ art: "saeckchen", klassen: r.klassen });

/** Die letzte Farbe ist der Rest bis 100 */
export const mitRest = (schaetzOhneRest: number[]) => [...schaetzOhneRest, 100 - schaetzOhneRest.reduce((a, b) => a + b, 0)];

export function detektivPruefe(r: DetektivRunde, schaetzProzent: number[]): boolean {
  return schaetzungOk(r.klassen.map((k) => k.gewicht), schaetzProzent, r.toleranz);
}

/**
 * Rückmeldung bei falscher Schätzung; verrät die Aufteilung nicht.
 * „info“ = zu wenig Versuche, um der Strichliste zu trauen: kein Fehler, kein Herz weniger
 * (die Oberfläche gewährt das nur einmal je Säckchen).
 */
export function detektivHinweis(r: DetektivRunde, schaetzProzent: number[], haeuf: number[]): { art: "info" | "falsch"; text: string } {
  const n = haeuf.reduce((a, b) => a + b, 0);
  if (n === 0) return { art: "info", text: "Du hast noch gar nicht gezogen. Ziehe erst, dann schätze." };
  if (n < DETEKTIV_WENIG) return { art: "info", text: `Mit nur ${n} Versuchen schwankt die Strichliste stark. Ziehe mehr, bevor du ihr traust.` };
  let schlimmste = -1, abstand = 0;
  haeuf.forEach((h, i) => {
    const a = Math.abs((h / n) * 100 - schaetzProzent[i]);
    if (a > abstand) { abstand = a; schlimmste = i; }
  });
  if (abstand > 7 && schlimmste >= 0) {
    const name = r.klassen[schlimmste].name;
    return { art: "falsch", text: `Deine Schätzung passt nicht zur Strichliste. Bei ${name} sind ${haeuf[schlimmste]} von ${n} gezogen. Welcher Anteil in Prozent ist das?` };
  }
  return { art: "falsch", text: `Deine Schätzung passt zur Strichliste. Aber auch ${n} Versuche schwanken noch. Die Anteile sind volle ${r.raster === 10 ? "Zehner" : "Fünfer"} in Prozent.` };
}

/** Sparsam: richtig mit höchstens der Hälfte der erlaubten Versuche */
export const sparGrenze = (r: DetektivRunde) => r.budget / 2;
export const sparsam = (r: DetektivRunde, versuche: number) => versuche <= sparGrenze(r);

/** Kind-Strategie für Tests: Versuche nutzen, Anteile auf das Raster der Aufgabe runden, letzte Farbe als Rest */
export function vernuenftigerSpieler(r: DetektivRunde, rnd: Rnd, versuche = r.budget): number[] {
  const g = detektivGeraet(r);
  if (g.art !== "saeckchen") throw new Error("Säckchen erwartet");
  const sum = g.klassen.reduce((a, k) => a + k.gewicht, 0);
  const h = new Array(g.klassen.length).fill(0);
  for (let i = 0; i < versuche; i++) {
    let x = rnd() * sum;
    for (let j = 0; j < g.klassen.length; j++) { x -= g.klassen[j].gewicht; if (x < 0) { h[j]++; break; } }
  }
  const schritt = r.raster;
  const ohneRest = h.slice(0, -1).map((c) => Math.round(((c / versuche) * 100) / schritt) * schritt);
  return mitRest(ohneRest);
}
