// Zufalls-Detektiv (Klasse 7, Kapitel 6): Ein Kugeldieb hat sein Säckchen am Tatort liegen lassen. Jede verdächtige Figur
// besitzt ein Säckchen mit bekannter Mischung, aber nur eine Mischung steckt im Fundstück. Das Kind zieht Kugeln (mit
// Zurücklegen, jede Kugel kostet eine Münze), rechnet die relativen Häufigkeiten selbst aus, vergleicht sie mit den
// Mischungen und klagt an. Ab Fall 3 gibt es einen Komplizen mit sehr ähnlicher Mischung: dann braucht es mehr Kugeln.
// Alle 5 Fälle teilen sich EINE Münzkasse, auch falsche Anklagen kosten daraus. Gewonnen wird mit 5 richtigen Anklagen.
// Die Punkte (Bestwert) belohnen vor allem die Beweislage: wie sicher die gezogenen Kugeln wirklich auf die angeklagte
// Figur zeigen. Wenig ziehen und raten spart zwar Münzen, bringt aber keinen Sicherheitsbonus.
import type { Rnd } from "./zufallslabor";

export type DetektivStufe = 1 | 2 | 3;

export type Farbe = "rot" | "blau" | "gelb";

export interface Verdaechtig {
  /** Kennung des Gesichts (Zeichnung in der Oberfläche) */
  figur: Figur;
  name: string;
  /** Kugeln im Säckchen je Farbe (gleiche Reihenfolge wie DetektivFall.farben) */
  kugeln: number[];
}

export interface DetektivFall {
  farben: Farbe[];
  verdaechtige: Verdaechtig[];
  /** Index des Täters */
  taeter: number;
  /** so werden die Mischungen gezeigt: in Prozent oder als Kugelzahlen (dann rechnet das Kind die Anteile selbst) */
  zeige: "prozent" | "anzahl";
  /** so viele Kugeln mindestens, bevor angeklagt werden darf */
  minKugeln: number;
  /** Fall mit Komplize: zwei Säckchen mit sehr ähnlicher Mischung */
  komplize: [number, number] | null;
  titel: string;
  /** letzter Fall: eine verdächtige Figur mehr (Stufe 1 und 2) */
  gross: boolean;
}

export const DETEKTIV_FAELLE = 5;
export const DETEKTIV_FEHLER = 2;
/** so viele Kugeln braucht jeder Fall mindestens; wer mit weniger Münzen in einen neuen Fall geht, ist pleite */
export const DETEKTIV_MINDEST: Record<DetektivStufe, number> = { 1: 10, 2: 10, 3: 15 };
/** Münzkasse für alle 5 Fälle zusammen (eine Kugel = eine Münze) */
export const DETEKTIV_KASSE: Record<DetektivStufe, number> = { 1: 200, 2: 200, 3: 360 };
/** so viele Münzen kostet eine falsche Anklage zusätzlich */
export const DETEKTIV_STRAFE: Record<DetektivStufe, number> = { 1: 20, 2: 30, 3: 40 };
/** so viele Münzen gibt es für jeden richtig ausgerechneten Anteil zurück */
export const BEWEIS_MUENZEN = 3;

export const nachStrafe = (stufe: DetektivStufe, kasse: number) => Math.max(0, kasse - DETEKTIV_STRAFE[stufe]);
/** reicht die Kasse, um einen neuen Fall zu beginnen? */
export const reichtFuerFall = (stufe: DetektivStufe, kasse: number) => kasse >= DETEKTIV_MINDEST[stufe];

export const FALL_TITEL = ["Der Murmelraub beim Bäcker", "Nachts im Museum", "Die Zwillinge vom Hafen", "Alarm in der Schule", "Der große Coup"];
/** ab diesem Fall (Zählung ab 0) gibt es einen Komplizen */
export const KOMPLIZE_AB = 2;

export const FIGUREN = ["fuchs", "dachs", "eule", "kater", "biber", "igel", "frosch", "baer"] as const;
export type Figur = (typeof FIGUREN)[number];
export const FIGUR_NAMEN: Record<Figur, string> = {
  fuchs: "Frau Fuchs", dachs: "Herr Dachs", eule: "Eule Erna", kater: "Kater Karl",
  biber: "Herr Biber", igel: "Frau Igel", frosch: "Frosch Fred", baer: "Bär Bruno",
};

function gemischt<T>(rnd: Rnd, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const summe = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
/** Anteile (0 bis 1) einer Mischung */
export const anteile = (kugeln: readonly number[]) => kugeln.map((k) => k / summe(kugeln));
export const prozentText = (anteil: number) => `${Math.round(anteil * 100)} %`;

/** größter Unterschied zweier Mischungen in einer Farbe (Anteil) */
export const abstand = (a: readonly number[], b: readonly number[]) => {
  const x = anteile(a), y = anteile(b);
  return Math.max(...x.map((v, i) => Math.abs(v - y[i])));
};

interface Art {
  farben: number;
  /** mögliche Größen der Säckchen */
  groessen: number[];
  /** Raster der Anteile in Prozent */
  raster: number;
  min: number;
  max: number;
  /** Mindestabstand zweier Verdächtiger (Anteil in einer Farbe) */
  abstand: number;
  /** größter Unterschied zwischen Täter-Paar im Fall mit Komplize: von bis */
  zwilling: [number, number];
  verdaechtige: number;
  zeige: "prozent" | "anzahl";
}

const ART: Record<DetektivStufe, Art> = {
  1: { farben: 2, groessen: [10], raster: 10, min: 10, max: 90, abstand: 0.3, zwilling: [0.2, 0.2], verdaechtige: 3, zeige: "prozent" },
  2: { farben: 3, groessen: [10], raster: 10, min: 10, max: 70, abstand: 0.3, zwilling: [0.2, 0.2], verdaechtige: 3, zeige: "anzahl" },
  3: { farben: 3, groessen: [8, 10, 20, 25], raster: 1, min: 8, max: 68, abstand: 0.2, zwilling: [0.12, 0.18], verdaechtige: 4, zeige: "anzahl" },
};

/** ein Säckchen: Kugelzahlen je Farbe */
function saeckchen(art: Art, rnd: Rnd): number[] {
  for (;;) {
    const n = art.groessen[Math.floor(rnd() * art.groessen.length)];
    const teile: number[] = [];
    let rest = n;
    for (let i = 0; i < art.farben - 1; i++) { const k = 1 + Math.floor(rnd() * (rest - 1)); teile.push(k); rest -= k; if (rest < 1) break; }
    teile.push(rest);
    if (teile.length !== art.farben) continue;
    const p = teile.map((k) => (k / n) * 100);
    if (p.every((x) => x >= art.min - 1e-9 && x <= art.max + 1e-9 && (art.raster === 1 || Math.abs(x / art.raster - Math.round(x / art.raster)) < 1e-9))) return teile;
  }
}

export function detektivFall(stufe: DetektivStufe, rnd: Rnd, nr = 0): DetektivFall {
  const art = ART[stufe];
  const gross = nr === DETEKTIV_FAELLE - 1;
  const zwillinge = nr >= KOMPLIZE_AB;
  // der große Fall hat eine verdächtige Figur mehr
  const anzahl = art.verdaechtige + (gross && stufe < 3 ? 1 : 0);
  // bei vier Figuren in Stufe 1 ist für 30 Punkte Abstand kein Platz: dann reichen 20
  const mindest = stufe === 1 && anzahl > 3 ? 0.2 : art.abstand;
  let mischungen: number[][] = [];
  for (let versuch = 0; mischungen.length < anzahl; versuch++) {
    if (versuch % 600 === 599) mischungen = [];
    const m = saeckchen(art, rnd);
    // die zweite Mischung ist im Komplizen-Fall der ersten sehr ähnlich, alle anderen halten Abstand
    if (zwillinge && mischungen.length === 1) {
      const d = abstand(mischungen[0], m);
      if (d >= art.zwilling[0] - 1e-9 && d <= art.zwilling[1] + 1e-9) mischungen.push(m);
    } else if (mischungen.every((x) => abstand(x, m) >= mindest - 1e-9)) mischungen.push(m);
  }
  const figuren = gemischt(rnd, FIGUREN).slice(0, anzahl);
  const farben = (["rot", "blau", "gelb"] as Farbe[]).slice(0, art.farben);
  // Reihenfolge der Karten mischen, damit die Zwillinge nicht immer nebeneinander vorne liegen
  const platz = gemischt(rnd, Array.from({ length: anzahl }, (_, i) => i));
  const karten = platz.map((i) => mischungen[i]);
  const paar: [number, number] | null = zwillinge ? [platz.indexOf(0), platz.indexOf(1)] : null;
  // meist steckt einer der beiden Zwillinge dahinter, aber nicht immer
  let taeter = Math.floor(rnd() * anzahl);
  if (paar && rnd() < 0.75) taeter = paar[rnd() < 0.5 ? 0 : 1];
  return {
    farben,
    verdaechtige: figuren.map((f, i) => ({ figur: f, name: FIGUR_NAMEN[f], kugeln: karten[i] })),
    taeter,
    zeige: art.zeige,
    minKugeln: DETEKTIV_MINDEST[stufe],
    komplize: paar,
    titel: FALL_TITEL[nr] ?? FALL_TITEL[0],
    gross,
  };
}

export const detektivFaelle = (stufe: DetektivStufe, rnd: Rnd, anzahl = DETEKTIV_FAELLE): DetektivFall[] =>
  Array.from({ length: anzahl }, (_, i) => detektivFall(stufe, rnd, i));

/** k Kugeln aus dem gefundenen Säckchen (Farbnummern) */
export function zieheKugeln(f: DetektivFall, k: number, rnd: Rnd): number[] {
  const m = f.verdaechtige[f.taeter].kugeln;
  const n = summe(m);
  return Array.from({ length: k }, () => {
    let x = rnd() * n;
    for (let i = 0; i < m.length; i++) { x -= m[i]; if (x < 0) return i; }
    return m.length - 1;
  });
}

export const haeufigkeiten = (farben: number, folge: readonly number[]) => {
  const h: number[] = new Array(farben).fill(0);
  for (const i of folge) h[i]++;
  return h;
};

/** die Farbe, in der eine Mischung am stärksten von den Spuren abweicht */
export function groessteAbweichung(kugeln: readonly number[], haeuf: readonly number[]): { farbe: number; abstand: number } {
  const n = summe(haeuf);
  const p = anteile(kugeln);
  let farbe = 0, a = -1;
  p.forEach((v, i) => { const d = n ? Math.abs(v - haeuf[i] / n) : 0; if (d > a) { a = d; farbe = i; } });
  return { farbe, abstand: a };
}

/** Rückmeldung nach falscher Anklage; verrät den Täter nicht und rechnet den Anteil nicht vor */
export function anklageHinweis(f: DetektivFall, angeklagt: number, haeuf: readonly number[]): string {
  const v = f.verdaechtige[angeklagt];
  const n = summe(haeuf);
  const { farbe, abstand: a } = groessteAbweichung(v.kugeln, haeuf);
  const name = f.farben[farbe];
  if (a >= 0.1) {
    const soll = f.zeige === "prozent" ? `${prozentText(anteile(v.kugeln)[farbe])} der Kugeln ${name}` : `${v.kugeln[farbe]} von ${summe(v.kugeln)} Kugeln ${name}`;
    return `${v.name} war es nicht. In diesem Säckchen sind ${soll}. Du hast ${haeuf[farbe]} von ${n} ${name} gezogen. Vergleiche die Anteile.`;
  }
  return `${v.name} war es nicht. Deine ${n} Kugeln passen zufällig auch zu dieser Mischung. Ziehe mehr, dann schwankt der Anteil weniger.`;
}

/** Wie sicher zeigen die Spuren auf Figur `i`? Wahrscheinlichkeit unter allen Figuren ohne Alibi (vorher alle gleich). */
export function sicherheit(f: DetektivFall, haeuf: readonly number[], i: number, ohne: readonly number[] = []): number {
  const logs = f.verdaechtige.map((v) => anteile(v.kugeln).reduce((s, p, k) => s + (haeuf[k] ? haeuf[k] * Math.log(p) : 0), 0));
  const max = Math.max(...logs.filter((_, j) => !ohne.includes(j)));
  const w = logs.map((l, j) => (ohne.includes(j) ? 0 : Math.exp(l - max)));
  return w[i] / summe(w);
}

export type Beweislage = "wasserdicht" | "gut" | "duenn";
export const beweislage = (p: number): Beweislage => (p >= 0.95 ? "wasserdicht" : p >= 0.8 ? "gut" : "duenn");
export const BEWEIS_NAME: Record<Beweislage, string> = { wasserdicht: "wasserdicht", gut: "gut", duenn: "dünn" };

export const PUNKTE_GELOEST = 100;
export const PUNKTE_NACH_FEHLER = 40;
export const PUNKTE_BEWEIS: Record<Beweislage, number> = { wasserdicht: 100, gut: 50, duenn: 0 };
/** je ausgerechnetem Anteil: beim ersten Versuch, beim zweiten */
export const PUNKTE_RECHNEN = [30, 10];

/** Punkte für einen gelösten Fall (ohne Rechenpunkte); der große Fall zählt doppelt */
export function fallPunkte(lage: Beweislage, nachFehler: boolean, gross: boolean): number {
  return (nachFehler ? PUNKTE_NACH_FEHLER : PUNKTE_GELOEST + PUNKTE_BEWEIS[lage]) * (gross ? 2 : 1);
}

/** übrige Münzen am Ende: je 2 Münzen ein Punkt */
export const restPunkte = (kasse: number) => Math.floor(kasse / 2);
export const rang = (punkte: number) => (punkte >= 1400 ? "Meisterdetektiv" : punkte >= 1100 ? "Kommissar" : "Spurensucher");

/** die Farbe, die der Beweis ausrechnet: dort unterscheiden sich die Mischungen am stärksten */
export function beweisFarbe(f: DetektivFall, haeuf: readonly number[]): number {
  let beste = 0, wert = -1;
  f.farben.forEach((_, k) => {
    const xs = f.verdaechtige.map((v) => anteile(v.kugeln)[k]);
    const w = (Math.max(...xs) - Math.min(...xs)) * 1000 + haeuf[k];
    if (haeuf[k] > 0 && w > wert) { wert = w; beste = k; }
  });
  return beste;
}

/** Anteil k von n mit dem richtigen Zeichen: „=“ nur für den genauen Wert (höchstens eine Nachkommastelle), sonst „≈“ */
export function anteilText(k: number, n: number): string {
  if ((k * 100) % n === 0) return `= ${(k * 100) / n} %`;
  if ((k * 1000) % n === 0) return `= ${String((k * 1000) / n / 10).replace(".", ",")} %`;
  return `≈ ${Math.round((k * 100) / n)} %`;
}

/** Eingabe in Prozent: richtig, wenn höchstens auf ganze Prozent gerundet */
export const prozentStimmt = (k: number, n: number, eingabe: number) => Math.abs(eingabe - (k * 100) / n) <= 0.5 + 1e-9;

/** Wahrscheinlichste Figur bei diesen Spuren (Kind-Strategie für Tests) */
export function besteWahl(f: DetektivFall, haeuf: readonly number[], ohne: readonly number[] = []): number {
  let beste = -1, wert = -Infinity;
  f.verdaechtige.forEach((v, i) => {
    if (ohne.includes(i)) return;
    const w = anteile(v.kugeln).reduce((s, p, k) => s + (haeuf[k] ? haeuf[k] * Math.log(p) : 0), 0);
    if (w > wert) { wert = w; beste = i; }
  });
  return beste;
}
