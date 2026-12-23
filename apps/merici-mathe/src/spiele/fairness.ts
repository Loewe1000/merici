// Fairness-Labor (Q Kapitel 8, Erwartungswert): Ein Pausenspiel mit Gewinnen und Verlusten ist vorgegeben, das Kind setzt
// eine oder zwei Auszahlungen so, dass das Spiel fair wird (Erwartungswert 0). Gewertet wird die Rechnung (exakt in Cent),
// die Simulation danach mit 1000 Spielen ist nur Anschauung („Gesetz der großen Zahlen“), nie die Entscheidung.
// Gewinne sind „netto“ aus Sicht des Kindes: negativ = Verlust (Einsatz schon abgezogen).
import type { Rnd } from "./zufallslabor";

export type FStufe = 1 | 2 | 3;

export interface FFall {
  /** Name des Falls („Rotes Feld“, „Summe 7“, „2 rote“) */
  name: string;
  /** Anzahl günstiger Möglichkeiten von `nenner` gleich wahrscheinlichen */
  k: number;
  /** Auszahlung in Euro (netto); null = das Kind setzt sie */
  wert: number | null;
}

export interface FRunde {
  stufe: FStufe;
  /** Geschichte in einem bis zwei Sätzen */
  geschichte: string;
  nenner: number;
  faelle: FFall[];
  /** Indizes der freien Fälle (in dieser Reihenfolge trägt das Kind ein) */
  frei: number[];
  /** Erwartungswert beim Einstellen live zeigen */
  live: boolean;
  /** Wahrscheinlichkeiten k/n anzeigen (Stufe 3: das Kind rechnet sie selbst) */
  zeigeP: boolean;
  /** freie Auszahlungen müssen Gewinne sein (nicht negativ) */
  nichtNegativ: boolean;
  /** Zusatzbedingung Stufe 2: der zweite freie Gewinn ist das `verhaeltnis`-Fache des ersten */
  verhaeltnis?: number;
  /** Beispiel einer richtigen Eingabe (für Tests und „Lösungsweg“) */
  loesung: number[];
}

export const FAIR_RUNDEN = 4;
export const FAIR_FEHLER = 2;
export const FAIR_SPIELE = 1000;

const ganz = (rnd: Rnd, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const waehle = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
const cent = (x: number) => Math.round(x * 100);
const istCent = (x: number) => Number.isFinite(x) && Math.abs(x * 100 - Math.round(x * 100)) < 1e-6;

/** Summe k · Auszahlung in Cent; `werte` sind die Eingaben für die freien Fälle */
export function summeCent(r: FRunde, werte: readonly number[]): number {
  let s = 0;
  r.faelle.forEach((f, i) => {
    const slot = r.frei.indexOf(i);
    const w = slot >= 0 ? werte[slot] : f.wert ?? 0;
    s += f.k * cent(w);
  });
  return s;
}

/** Erwartungswert in Euro je Spiel */
export const erwartung = (r: FRunde, werte: readonly number[]) => summeCent(r, werte) / r.nenner / 100;

export type FPruefung = { art: "ok" } | { art: "cent" | "negativ" | "leer" | "verhaeltnis" } | { art: "zuwenig" | "zuviel"; ev: number };

export function pruefe(r: FRunde, werte: readonly (number | null)[]): FPruefung {
  if (werte.length < r.frei.length || werte.some((w) => w == null || !Number.isFinite(w))) return { art: "leer" };
  const w = werte as number[];
  if (w.some((x) => !istCent(x))) return { art: "cent" };
  if (r.nichtNegativ && w.some((x) => x < 0)) return { art: "negativ" };
  if (r.verhaeltnis != null && cent(w[1]) !== r.verhaeltnis * cent(w[0])) return { art: "verhaeltnis" };
  const s = summeCent(r, w);
  if (s === 0) return { art: "ok" };
  return { art: s < 0 ? "zuwenig" : "zuviel", ev: s / r.nenner / 100 };
}

/** Rückmeldung zu einer falschen Eingabe; nennt weder die Lösung noch den genauen Erwartungswert (nur die Richtung) */
export function fairHinweis(r: FRunde, p: FPruefung): string {
  switch (p.art) {
    case "leer": return r.frei.length > 1 ? "Trage beide Auszahlungen als Zahl ein." : "Trage die Auszahlung als Zahl ein.";
    case "cent": return "Auszahlungen gehen nur auf Cent genau, also höchstens zwei Nachkommastellen.";
    case "verhaeltnis": return "Die beiden Gewinne müssen zueinander passen, wie es im Text steht. Erst das Verhältnis herstellen, dann den Erwartungswert prüfen.";
    case "negativ": return "Das sind Gewinne für dich. Die gesuchten Auszahlungen dürfen nicht negativ sein.";
    case "zuwenig": return "Noch nicht fair: Auf Dauer verlierst du bei diesem Spiel Geld. Erwartungswert = Summe aus Wahrscheinlichkeit mal Gewinn. Was muss größer werden?";
    case "zuviel": return "Noch nicht fair: Auf Dauer gewinnst du bei diesem Spiel Geld, die Bank zahlt drauf. Erwartungswert = Summe aus Wahrscheinlichkeit mal Gewinn. Was muss kleiner werden?";
    default: return "";
  }
}

/** Wie weit der Durchschnitt nach n fairen Spielen durch Zufall meist höchstens von 0 abweicht (2σ/√n, etwa 95 % der Durchläufe) */
export function streuGrenze(r: FRunde, werte: readonly number[], n: number): number {
  const ev = erwartung(r, werte);
  let varianz = 0;
  r.faelle.forEach((f, i) => {
    const slot = r.frei.indexOf(i);
    const w = slot >= 0 ? werte[slot] : f.wert ?? 0;
    varianz += (f.k / r.nenner) * (w - ev) ** 2;
  });
  return 2 * Math.sqrt(varianz / n);
}

/** Beitrag eines Falls (Wahrscheinlichkeit mal Gewinn) exakt: auf Cent genau als Dezimalzahl, sonst als gekürzter Bruch */
export function beitragText(k: number, nenner: number, g: number): string {
  const teile = k * cent(g);
  const betrag = Math.abs(teile);
  const vz = teile < 0 ? "−" : "";
  if (betrag % nenner === 0) {
    const c = betrag / nenner;
    return vz + (c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2).replace(".", ",")) + " €";
  }
  const ggt = (a: number, b: number): number => (b === 0 ? a : ggt(b, a % b));
  const t = ggt(betrag, nenner * 100);
  return `${vz}${betrag / t}/${(nenner * 100) / t} €`;
}

/** Ein Durchlauf aus n Spielen: laufender Durchschnittsgewinn nach jedem Spiel */
export function simuliere(r: FRunde, werte: readonly number[], n: number, rnd: Rnd): number[] {
  const verlauf: number[] = [];
  let summe = 0;
  const gewinne = r.faelle.map((f, i) => {
    const slot = r.frei.indexOf(i);
    return slot >= 0 ? werte[slot] : f.wert ?? 0;
  });
  for (let i = 1; i <= n; i++) {
    let x = Math.floor(rnd() * r.nenner);
    let idx = 0;
    for (; idx < r.faelle.length - 1; idx++) {
      if (x < r.faelle[idx].k) break;
      x -= r.faelle[idx].k;
    }
    summe += gewinne[idx];
    verlauf.push(summe / i);
  }
  return verlauf;
}

// ---------------------------------------------------------------------------------------------------------------
// Runden bauen
// ---------------------------------------------------------------------------------------------------------------

const RAEDER: { nenner: number; ks: [number, number, number][] }[] = [
  { nenner: 10, ks: [[5, 3, 2], [4, 4, 2], [6, 3, 1], [5, 4, 1], [3, 5, 2]] },
  { nenner: 8, ks: [[4, 3, 1], [4, 2, 2], [5, 2, 1], [3, 3, 2]] },
  { nenner: 12, ks: [[6, 4, 2], [8, 3, 1], [6, 5, 1], [5, 4, 3]] },
];

function stufe1(rnd: Rnd): FRunde {
  const { nenner, ks } = waehle(rnd, RAEDER);
  for (let versuch = 0; versuch < 500; versuch++) {
    const [k1, k2, k3] = waehle(rnd, ks);
    const g3 = -ganz(rnd, 1, 6);
    const g1 = ganz(rnd, 1, 8);
    const rest = -k3 * g3 - k1 * g1;
    if (rest % k2 !== 0) continue;
    const g2 = rest / k2;
    if (g2 === g1 || g2 === 0 || Math.abs(g2) > 12) continue;
    return {
      stufe: 1,
      geschichte: `Am Glücksrad der Klasse gibt es ${nenner} gleich große Felder. Du drehst einmal. Die Zahlen zeigen deinen Gewinn in Euro, Minus heißt Verlust. Setze den Gewinn für das blaue Feld so, dass das Spiel fair ist.`,
      nenner,
      faelle: [
        { name: "Rotes Feld", k: k1, wert: g1 },
        { name: "Gelbes Feld", k: k2, wert: g2 },
        { name: "Blaues Feld", k: k3, wert: null },
      ],
      frei: [2],
      live: true,
      zeigeP: true,
      nichtNegativ: false,
      loesung: [g3],
    };
  }
  throw new Error("fairness stufe 1: keine Runde gefunden");
}

const WUERFEL_VORLAGEN: { gruppen: { name: string; summen: number[] }[]; frei: number[] }[] = [
  {
    gruppen: [
      { name: "Summe 2 bis 6", summen: [2, 3, 4, 5, 6] },
      { name: "Summe 7", summen: [7] },
      { name: "Summe 8 bis 11", summen: [8, 9, 10, 11] },
      { name: "Summe 12", summen: [12] },
    ],
    frei: [1, 3],
  },
  {
    gruppen: [
      { name: "Summe 2 bis 4", summen: [2, 3, 4] },
      { name: "Summe 5 oder 6", summen: [5, 6] },
      { name: "Summe 7", summen: [7] },
      { name: "Summe 8 bis 11", summen: [8, 9, 10, 11] },
      { name: "Summe 12", summen: [12] },
    ],
    frei: [2, 4],
  },
];

const wege = (s: number) => 6 - Math.abs(s - 7);

function stufe2(rnd: Rnd): FRunde {
  const v = waehle(rnd, WUERFEL_VORLAGEN);
  const ks = v.gruppen.map((g) => g.summen.reduce((a, s) => a + wege(s), 0));
  const kB = ks[v.frei[0]], kD = ks[v.frei[1]];
  for (let versuch = 0; versuch < 2000; versuch++) {
    const werte = v.gruppen.map((_, i) => (v.frei.includes(i) ? null : -ganz(rnd, 1, 4)));
    const rest = -ks.reduce((a, k, i) => a + (werte[i] == null ? 0 : k * (werte[i] as number)), 0);
    const faktor = waehle(rnd, [2, 3, 4, 5]);
    const nenner = kB + faktor * kD;
    if (rest <= 0 || rest % nenner !== 0) continue;
    const gb = rest / nenner;
    if (gb < 1 || gb > 8) continue;
    return {
      stufe: 2,
      geschichte: `Pausenspiel mit zwei Würfeln. Die Zahlen sind dein Gewinn in Euro, Minus heißt Verlust. Lege beide Gewinne so fest, dass das Spiel fair ist. Der Gewinn für Summe 12 ist ${faktor}-mal so groß wie für Summe 7.`,
      nenner: 36,
      faelle: v.gruppen.map((g, i) => ({ name: g.name, k: ks[i], wert: werte[i] })),
      frei: v.frei,
      live: false,
      zeigeP: true,
      nichtNegativ: true,
      verhaeltnis: faktor,
      loesung: [gb, faktor * gb],
    };
  }
  throw new Error("fairness stufe 2: keine Runde gefunden");
}

const URNEN: [number, number][] = [[2, 4], [3, 3], [2, 5], [3, 4], [4, 3], [2, 6]];

function stufe3(rnd: Rnd): FRunde {
  const [rot, weiss] = waehle(rnd, URNEN);
  const N = rot + weiss;
  const nenner = N * (N - 1);
  const k0 = weiss * (weiss - 1), k1 = 2 * rot * weiss, k2 = rot * (rot - 1);
  for (let versuch = 0; versuch < 1000; versuch++) {
    const g0 = -ganz(rnd, 1, 4);
    const g1 = ganz(rnd, 1, 5) * (rnd() < 0.5 ? 1 : -1);
    const g2 = -(k0 * g0 + k1 * g1) / k2;
    if (!Number.isFinite(g2) || g2 <= 0 || g2 > 40 || Math.abs(g2 * 10 - Math.round(g2 * 10)) > 1e-9) continue;
    return {
      stufe: 3,
      geschichte: `In einer Urne liegen ${rot} rote und ${weiss} weiße Kugeln. Du ziehst zwei Kugeln nacheinander ohne Zurücklegen. Die Zahlen zeigen deinen Gewinn in Euro, Minus heißt Verlust. Wie hoch muss der Gewinn für zwei rote Kugeln sein, damit das Spiel fair ist?`,
      nenner,
      faelle: [
        { name: "0 rote Kugeln", k: k0, wert: g0 },
        { name: "1 rote Kugel", k: k1, wert: g1 },
        { name: "2 rote Kugeln", k: k2, wert: null },
      ].filter((f) => f.k > 0 || f.wert === null),
      frei: [2],
      live: false,
      zeigeP: false,
      nichtNegativ: false,
      loesung: [Math.round(g2 * 100) / 100],
    };
  }
  throw new Error("fairness stufe 3: keine Runde gefunden");
}

export function fairRunde(stufe: FStufe, rnd: Rnd): FRunde {
  return stufe === 1 ? stufe1(rnd) : stufe === 2 ? stufe2(rnd) : stufe3(rnd);
}

/** Die rote-Kugel-Fälle der Stufe 3 als Pfadregel: Hinweis zum Aufschreiben (ohne Zahlen der Lösung) */
export const PFAD_TIPP = "Zeichne den Baum mit den Wahrscheinlichkeiten für beide Züge. Beim zweiten Zug fehlt die erste Kugel.";
