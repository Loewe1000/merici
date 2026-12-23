// Bauplan-Baumeister (Klasse 5, Kapitel 5 „Volumen und Oberflächeninhalt“). Rein rechnerisch, ohne React; Oberfläche:
// ui/Bauplan.tsx.
//
// Auf einer Grundfläche aus 4 mal 4 Feldern baut das Kind Türme aus Würfeln (Höhe 0 bis 5 je Feld). Das Volumen ist die Zahl
// der Würfel. Die Oberfläche ist die Zahl aller Würfelflächen, die außen liegen: oben, unten und an allen Seiten, auch in
// Mulden und an der Unterseite.
//   Stufe 1: Volumen und Oberfläche werden live gezeigt. Auftrag: genau so viele Würfel und genau diese Oberfläche.
//   Stufe 2: Live-Anzeige. Auftrag: genau n Würfel mit der kleinsten möglichen Oberfläche (die App kennt das Minimum).
//   Stufe 3: Nur das Volumen wird live gezeigt, die Oberfläche muss das Kind selbst bestimmen und prüfen lassen. Ab dem
//            zweiten Fehlversuch nennt die Rückmeldung die Oberfläche des Baus, damit das Kind den Zählfehler findet.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export const GROESSE = 4;
export const MAX_HOEHE = 5;
export const MAX_WUERFEL = 30;
/** Stufe 1: so oft darf das Kind je Runde die Oberfläche messen lassen */
export const MESSUNGEN = 4;

/** Höhen je Feld, Zeile y von hinten nach vorn, Spalte x von links nach rechts */
export type Plan = number[][];

export const neuerPlan = (): Plan => Array.from({ length: GROESSE }, () => new Array<number>(GROESSE).fill(0));
export const kopie = (p: Plan): Plan => p.map((z) => [...z]);

export const volumen = (p: Plan): number => p.reduce((s, z) => s + z.reduce((a, b) => a + b, 0), 0);

/** Alle Außenflächen: oben und unten je Turm, dazu an jeder Seite der Höhenunterschied zum Nachbarn (außen: zur Höhe 0) */
export function oberflaeche(p: Plan): number {
  let o = 0;
  for (let y = 0; y < GROESSE; y++) for (let x = 0; x < GROESSE; x++) {
    const h = p[y][x];
    if (h > 0) o += 2;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, ny = y + dy;
      const n = nx < 0 || ny < 0 || nx >= GROESSE || ny >= GROESSE ? 0 : p[ny][nx];
      o += Math.max(0, h - n);
    }
  }
  return o;
}

/** Würfel auf das Feld setzen (+1) oder wegnehmen (−1); gleicher Plan, wenn es nicht geht */
export function aendere(p: Plan, x: number, y: number, delta: 1 | -1): Plan {
  const h = p[y][x] + delta;
  if (h < 0 || h > MAX_HOEHE) return p;
  if (delta === 1 && volumen(p) >= MAX_WUERFEL) return p;
  const q = kopie(p);
  q[y][x] = h;
  return q;
}

/** Kleinste Oberfläche für n Würfel auf dem 4 × 4-Feld mit Höhe bis 5 (Dynamische Programmierung über die Spalten) */
export function berechneMinimum(maxV: number): number[] {
  const zustaende: number[][] = [];
  const bau = (i: number, cur: number[]) => {
    if (i === GROESSE) { zustaende.push([...cur]); return; }
    for (let h = 0; h <= MAX_HOEHE; h++) { cur.push(h); bau(i + 1, cur); cur.pop(); }
  };
  bau(0, []);
  const vol = (s: number[]) => s.reduce((a, b) => a + b, 0);
  const innen = (s: number[]) => {
    let o = s[0] + s[GROESSE - 1];
    for (let i = 0; i < GROESSE; i++) { if (s[i] > 0) o += 2; if (i + 1 < GROESSE) o += Math.abs(s[i] - s[i + 1]); }
    return o;
  };
  const zwischen = (a: number[], b: number[]) => a.reduce((s, h, i) => s + Math.abs(h - b[i]), 0);
  let dp = zustaende.map((s) => { const a = new Array<number>(maxV + 1).fill(Infinity); if (vol(s) <= maxV) a[vol(s)] = innen(s) + vol(s); return a; });
  for (let c = 1; c < GROESSE; c++) {
    const nd = zustaende.map(() => new Array<number>(maxV + 1).fill(Infinity));
    zustaende.forEach((s, si) => {
      const vs = vol(s), is = innen(s);
      zustaende.forEach((p, pi) => {
        const z = zwischen(s, p), zeile = dp[pi], aus = nd[si];
        for (let v = 0; v + vs <= maxV; v++) { const x = zeile[v]; if (x === Infinity) continue; const y = x + is + z; if (y < aus[v + vs]) aus[v + vs] = y; }
      });
    });
    dp = nd;
  }
  const res = new Array<number>(maxV + 1).fill(Infinity);
  zustaende.forEach((s, si) => { for (let v = 0; v <= maxV; v++) { const x = dp[si][v] + vol(s); if (x < res[v]) res[v] = x; } });
  return res;
}

/** Kleinste Oberfläche für 0 bis 24 Würfel (mit berechneMinimum im Test geprüft) */
export const MIN_OBERFLAECHE: readonly number[] = [0, 6, 10, 14, 16, 20, 22, 24, 24, 28, 30, 32, 32, 36, 38, 40, 40, 42, 42, 46, 48, 50, 50, 52, 52];

// ---------------------------------------------------------------------------------------------------------------
// Aufträge

export type Auftrag =
  | { art: "genau"; v: number; o: number }
  | { art: "minimal"; v: number; min: number };

export interface BauRunde {
  stufe: GegnerStufe;
  auftrag: Auftrag;
  /** Oberfläche live zeigen */
  zeigeOberflaeche: boolean;
}

export interface Zufall { (): number }
const ganz = (rnd: Zufall, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));

/** zufälliger zusammenhängender Bau mit v Würfeln */
export function zufallsBau(rnd: Zufall, v: number): Plan {
  let p = neuerPlan();
  p = aendere(p, ganz(rnd, 0, GROESSE - 1), ganz(rnd, 0, GROESSE - 1), 1);
  while (volumen(p) < v) {
    const kandidaten: [number, number][] = [];
    for (let y = 0; y < GROESSE; y++) for (let x = 0; x < GROESSE; x++) {
      if (p[y][x] >= MAX_HOEHE) continue;
      const nachbarn = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (p[y + dy]?.[x + dx] ?? 0) > 0);
      if (p[y][x] > 0 || nachbarn) kandidaten.push([x, y]);
    }
    const [x, y] = kandidaten[Math.floor(rnd() * kandidaten.length)];
    p = aendere(p, x, y, 1);
  }
  return p;
}

const MINIMAL_N = [8, 12, 16, 18, 20, 24];

export const BAUPLAN_RUNDEN: Record<GegnerStufe, { runden: number; fehler: number }> = {
  1: { runden: 4, fehler: 3 },
  2: { runden: 3, fehler: 5 },
  3: { runden: 3, fehler: 3 },
};

function genauAuftrag(rnd: Zufall, vMin: number, vMax: number, schon: Set<string>): Auftrag {
  for (let i = 0; i < 500; i++) {
    const v = ganz(rnd, vMin, vMax);
    const o = oberflaeche(zufallsBau(rnd, v));
    // nicht gerade das Minimum (sonst ist der Auftrag eine Optimierungsaufgabe), nicht gleich einem früheren
    if (o < MIN_OBERFLAECHE[v] + 2 || o > MIN_OBERFLAECHE[v] + 14) continue;
    const key = `${v}/${o}`;
    if (schon.has(key)) continue;
    schon.add(key);
    return { art: "genau", v, o };
  }
  throw new Error("Bauplan: kein Auftrag gefunden");
}

export function erzeugeBauRunden(stufe: GegnerStufe, rnd: Zufall): BauRunde[] {
  const n = BAUPLAN_RUNDEN[stufe].runden;
  const schon = new Set<string>();
  if (stufe === 1) {
    return Array.from({ length: n }, (_, i) => ({ stufe, zeigeOberflaeche: true, auftrag: genauAuftrag(rnd, 4 + i, 7 + i, schon) }));
  }
  if (stufe === 2) {
    const ns = [...MINIMAL_N].sort(() => rnd() - 0.5).slice(0, n).sort((a, b) => a - b);
    return ns.map((v) => ({ stufe, zeigeOberflaeche: true, auftrag: { art: "minimal", v, min: MIN_OBERFLAECHE[v] } as Auftrag }));
  }
  return Array.from({ length: n }, (_, i) => ({ stufe, zeigeOberflaeche: false, auftrag: genauAuftrag(rnd, 6 + 2 * i, 9 + 2 * i, schon) }));
}

export function auftragText(r: BauRunde): string {
  const a = r.auftrag;
  if (a.art === "minimal") return `Baue genau ${a.v} Würfel. Die Oberfläche soll so klein wie möglich sein.`;
  if (r.stufe === 1) return `Baue genau ${a.v} Würfel mit der Oberfläche ${a.o}.`;
  return r.zeigeOberflaeche
    ? `Baue genau ${a.v} Würfel mit der Oberfläche ${a.o}.`
    : `Baue genau ${a.v} Würfel mit der Oberfläche ${a.o}. Bestimme die Oberfläche selbst, mit Unterseite.`;
}

export type Urteil = { ok: true; text: string } | { ok: false; hinweis: string };

/** Den Bau abgeben. Hinweise nennen nie einen Bau, der passt. */
export function beurteile(r: BauRunde, p: Plan, fehlversuche = 0): Urteil {
  const a = r.auftrag;
  const v = volumen(p), o = oberflaeche(p);
  if (v !== a.v) return { ok: false, hinweis: v === 0 ? `Du hast noch nichts gebaut. Gesucht sind ${a.v} Würfel.` : `Du hast ${v} Würfel gebaut, gesucht sind ${a.v}.` };
  if (a.art === "minimal") {
    if (o === a.min) return { ok: true, text: `Richtig. Mit ${a.v} Würfeln sind ${o} Außenflächen das Kleinste. Je mehr der Bau einem Würfel ähnelt, desto kleiner die Oberfläche.` };
    return { ok: false, hinweis: "Es geht mit weniger Außenflächen. Wo zwei Würfel aneinander stoßen, verschwinden zwei davon." };
  }
  if (o === a.o) return { ok: true, text: `Richtig. ${v} Würfel haben hier die Oberfläche ${o}.` };
  if (r.zeigeOberflaeche) {
    return { ok: false, hinweis: `Dein Bau hat die Oberfläche ${o}, gesucht ist ${a.o}. Lass die Würfel ${o < a.o ? "an weniger" : "an mehr"} Seiten aneinander stoßen.` };
  }
  if (fehlversuche >= 1) {
    return { ok: false, hinweis: `Dein Bau hat die Oberfläche ${o}, gesucht ist ${a.o}. Zähle nach und vergleiche. Dann baue um.` };
  }
  return {
    ok: false,
    hinweis: `Deine Oberfläche ist ${o < a.o ? "kleiner" : "größer"} als ${a.o}. Zähle noch einmal. Jeder Turm hat oben und unten je eine Fläche. Dazu kommen die Seiten.`,
  };
}
