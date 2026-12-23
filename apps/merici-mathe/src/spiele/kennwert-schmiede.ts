// Kennwert-Schmiede (Kl. 11 · Kap. 1): Das Kind verschiebt Punkte auf einem Zahlenstrahl, bis die Kennwerte (Mittelwert,
// Median, Spannweite, Quartile) die Zielwerte erreichen. Reine Logik ohne React (Oberfläche: ui/KennwertSchmiede.tsx).
// Jeder Auftrag wird aus einer versteckten Lösung gebaut, ist also lösbar. Es gibt viele Lösungen, geprüft werden nur die Kennwerte.

export type Stufe = 1 | 2 | 3;
export type KennwertName = "mittel" | "median" | "spanne" | "q1" | "q3";

export const KENNWERT_TEXT: Record<KennwertName, string> = {
  mittel: "Mittelwert",
  median: "Median",
  spanne: "Spannweite",
  q1: "unteres Quartil",
  q3: "oberes Quartil",
};

export interface Ziel { kennwert: KennwertName; wert: number }

export interface Auftrag {
  stufe: Stufe;
  start: number[];
  min: number;
  max: number;
  ziele: Ziel[];
  /** höchstens so viele Punkte dürfen vom Start abweichen (null: alle dürfen sich bewegen) */
  verschieben: number | null;
  /** jeder Wert höchstens einmal */
  verschieden: boolean;
  /** eine mögliche Lösung (nur für Tests und Prüfung der Lösbarkeit) */
  beispiel: number[];
}

export const ANZAHL: Record<Stufe, number> = { 1: 5, 2: 7, 3: 7 };
export const STRAHL: Record<Stufe, [number, number]> = { 1: [0, 20], 2: [0, 40], 3: [0, 60] };

const median = (s: number[]): number => {
  const n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};

/** Kennwerte (Quartile: Median der unteren und der oberen Hälfte, bei ungeradem n ohne den Median) */
export function kennwerte(punkte: readonly number[]): Record<KennwertName, number> {
  const s = [...punkte].sort((a, b) => a - b);
  const n = s.length;
  const unten = s.slice(0, Math.floor(n / 2));
  const oben = s.slice(Math.ceil(n / 2));
  return {
    mittel: s.reduce((a, b) => a + b, 0) / n,
    median: median(s),
    spanne: s[n - 1] - s[0],
    q1: median(unten),
    q3: median(oben),
  };
}

export interface Zeile { kennwert: KennwertName; ist: number; ziel: number; ok: boolean }
export interface Pruefung {
  zeilen: Zeile[];
  kennwerteOk: boolean;
  /** Anzahl Punkte, die vom Start abweichen */
  veraendert: number;
  veraendertOk: boolean;
  verschiedenOk: boolean;
  ok: boolean;
}

const gleich = (a: number, b: number) => Math.abs(a - b) < 1e-9;

export function pruefe(a: Auftrag, punkte: readonly number[]): Pruefung {
  const k = kennwerte(punkte);
  const zeilen = a.ziele.map((z) => ({ kennwert: z.kennwert, ist: k[z.kennwert], ziel: z.wert, ok: gleich(k[z.kennwert], z.wert) }));
  const veraendert = punkte.filter((p, i) => p !== a.start[i]).length;
  const kennwerteOk = zeilen.every((z) => z.ok);
  const veraendertOk = a.verschieben === null || veraendert <= a.verschieben;
  const verschiedenOk = !a.verschieden || new Set(punkte).size === punkte.length;
  return { zeilen, kennwerteOk, veraendert, veraendertOk, verschiedenOk, ok: kennwerteOk && veraendertOk && verschiedenOk };
}

const ganz = (rnd: () => number, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));

function zufallsWerte(rnd: () => number, n: number, von: number, bis: number, verschieden: boolean): number[] {
  const w: number[] = [];
  while (w.length < n) {
    const v = ganz(rnd, von, bis);
    if (verschieden && w.includes(v)) continue;
    w.push(v);
  }
  return w;
}

const summeGlatt = (w: number[]) => w.reduce((a, b) => a + b, 0) % w.length === 0;

/** Geht der Auftrag schon, wenn man nur einen Punkt bewegt? */
export function mitEinemPunkt(a: Auftrag): boolean {
  const p = [...a.start];
  for (let i = 0; i < p.length; i++) {
    for (let v = a.min; v <= a.max; v++) { p[i] = v; if (pruefe(a, p).kennwerteOk) return true; }
    p[i] = a.start[i];
  }
  return false;
}

/** Kennwert für die Anzeige: höchstens zwei Nachkommastellen, gerundet mit „≈“ */
export function wertText(x: number): string {
  const r = Math.round(x * 100) / 100;
  return (gleich(r, x) ? "" : "≈ ") + String(r).replace(".", ",").replace("-", "−");
}

/** Ein Auftrag. Stufe 1: fünf Punkte, drei Ziele, höchstens zwei Punkte bewegen. Stufe 2: sieben verschiedene Werte, vier Ziele. Stufe 3: höchstens zwei Punkte bewegen. */
export function baueAuftrag(stufe: Stufe, rnd: () => number): Auftrag {
  const n = ANZAHL[stufe];
  const [min, max] = STRAHL[stufe];
  for (let versuch = 0; versuch < 5000; versuch++) {
    if (stufe === 3) {
      const start = zufallsWerte(rnd, n, 5, max - 12, false);
      const ks = kennwerte(start);
      if (ks.spanne < 8 || ks.spanne > 40) continue;
      // zwei beliebige Punkte wandern: mal ändern sich nur die Ränder, mal auch Median oder Quartile
      const i = ganz(rnd, 0, n - 1);
      const j = (i + ganz(rnd, 1, n - 1)) % n;
      const lsg = [...start];
      lsg[i] = ganz(rnd, min, max);
      lsg[j] = ganz(rnd, min, max);
      if (lsg.filter((p, k) => p !== start[k]).length !== 2 || !summeGlatt(lsg)) continue;
      const kl = kennwerte(lsg);
      if (Math.abs(kl.mittel - ks.mittel) < 3) continue;
      // meist soll sich neben dem Mittelwert auch eine Lage in der Mitte ändern
      const mitte = !gleich(kl.median, ks.median) || !gleich(kl.q1, ks.q1) || !gleich(kl.q3, ks.q3);
      if (!mitte && (gleich(kl.spanne, ks.spanne) || rnd() < 0.7)) continue;
      const ziele: Ziel[] = [
        { kennwert: "mittel", wert: kl.mittel }, { kennwert: "spanne", wert: kl.spanne },
        { kennwert: "q1", wert: kl.q1 }, { kennwert: "median", wert: kl.median }, { kennwert: "q3", wert: kl.q3 },
      ];
      const a: Auftrag = { stufe, start, min, max, verschieben: 2, verschieden: false, beispiel: lsg, ziele };
      if (mitEinemPunkt(a)) continue;
      return a;
    }
    if (stufe === 1) {
      // Ziel nur mit zwei Punkten erreichbar: aus dem Start entsteht die Lösung durch zwei Verschiebungen
      const start = zufallsWerte(rnd, n, min + 2, max - 2, false);
      const i = ganz(rnd, 0, n - 1);
      const j = (i + ganz(rnd, 1, n - 1)) % n;
      const lsg = [...start];
      lsg[i] = ganz(rnd, min, max);
      lsg[j] = ganz(rnd, min, max);
      if (!summeGlatt(lsg) || lsg.filter((p, k) => p !== start[k]).length !== 2) continue;
      const kl = kennwerte(lsg);
      const ziele: Ziel[] = [{ kennwert: "mittel", wert: kl.mittel }, { kennwert: "median", wert: kl.median }, { kennwert: "spanne", wert: kl.spanne }];
      const a: Auftrag = { stufe, start, min, max, ziele, verschieben: 2, verschieden: false, beispiel: lsg };
      if (kl.spanne < 8 || pruefe(a, start).zeilen.some((z) => z.ok) || mitEinemPunkt(a)) continue;
      return a;
    }
    const verschieden = stufe === 2;
    const lsg = zufallsWerte(rnd, n, min, max, verschieden);
    if (!summeGlatt(lsg)) continue;
    const kl = kennwerte(lsg);
    if (kl.spanne < 20) continue;
    // Median und Mittelwert sollen verschieden sein, sonst ist der Auftrag zu leicht
    if (Math.abs(kl.mittel - kl.median) < 2) continue;
    const start = zufallsWerte(rnd, n, min, max, verschieden);
    const ziele: Ziel[] = [
      { kennwert: "mittel", wert: kl.mittel }, { kennwert: "median", wert: kl.median }, { kennwert: "spanne", wert: kl.spanne },
      { kennwert: "q1", wert: kl.q1 },
    ];
    const a: Auftrag = { stufe, start, min, max, ziele, verschieben: null, verschieden, beispiel: lsg };
    if (pruefe(a, start).zeilen.some((z) => z.ok)) continue;
    return a;
  }
  throw new Error("Kennwert-Schmiede: kein Auftrag gefunden");
}

export function baueAuftraege(stufe: Stufe, anzahl: number, rnd: () => number): Auftrag[] {
  return Array.from({ length: anzahl }, () => baueAuftrag(stufe, rnd));
}

/** Text für eine Zeile: nur die Richtung, nie die Lösung */
export function richtung(z: Zeile): string {
  if (z.ok) return "passt";
  return z.ist < z.ziel ? "noch zu klein" : "noch zu groß";
}

export const RUNDEN = 3;

/** Stufe 1: so viele Züge (neuer Punkt angefasst) hält die Glut, dann wird von vorn geheizt */
export const GLUT = 8;

/** Stufe 2 und 3: wie oft das Kind die Kennwerte prüfen darf (null: Anzeige immer live) */
export const PRUEFUNGEN: Record<Stufe, number | null> = { 1: null, 2: 6, 3: 4 };

export interface Vorhersage { frage: string; optionen: { text: string; richtig: boolean; warum: string }[] }

/** Stufe 3: Frage vor dem Schieben (Auswahl). Sie behandelt einen Einzelfall und sagt nichts über die Strategie des Auftrags. */
export const VORHERSAGE: Vorhersage = {
  // neutral: ein Einzelfall, der nicht verrät, welche Punkte im Auftrag zu bewegen sind
  frage: "Der rechteste Punkt wandert noch weiter nach rechts. Was passiert mit den Kennwerten?",
  optionen: [
    { text: "Mittelwert und Spannweite ändern sich. Median und Quartile bleiben.", richtig: true, warum: "" },
    { text: "Alle Kennwerte ändern sich.", richtig: false, warum: "Median und Quartile hängen davon ab, welcher Punkt in der Mitte liegt, nicht davon, wie weit außen die anderen liegen." },
    { text: "Nur der Mittelwert ändert sich.", richtig: false, warum: "Auch der rechteste Punkt bestimmt die Spannweite. Rückt er weiter hinaus, wird sie größer." },
  ],
};
