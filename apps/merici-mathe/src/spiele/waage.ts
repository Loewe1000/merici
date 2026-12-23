// „Waagenmeister“ (Kl. 7, Kap. 7 Gleichungen): Eine Waage im Gleichgewicht. Links und rechts liegen Kisten (alle gleich
// schwer, x) und Gewichte (je 1). Erlaubt ist nur, was das Gleichgewicht erhält: auf beiden Seiten gleich viel dazulegen
// oder wegnehmen, beide Seiten teilen. Ziel: eine Kiste allein, auf der anderen Seite nur Gewichte. Das sind die
// Äquivalenzumformungen. Rein rechnerisch, Oberfläche: ui/Waage.tsx. Test: waage.test.ts.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export interface WaageStand { kl: number; gl: number; kr: number; gr: number }

export type WaageZug =
  | { art: "gewichte"; n: number }   // n > 0 dazu, n < 0 weg (auf beiden Seiten)
  | { art: "kisten"; n: number }
  | { art: "teilen"; n: number };

export const MAX_GEWICHTE = 30;

/** was in diesem Zug schon von den Schalen genommen wurde (je Seite) */
export interface Genommen { kl: number; gl: number; kr: number; gr: number }
export const NICHTS: Genommen = { kl: 0, gl: 0, kr: 0, gr: 0 };

/** Im Gleichgewicht bleibt die Waage nur, wenn auf beiden Seiten dasselbe weg ist (x ist ja unbekannt). */
export const imLot = (w: Genommen) => w.kl === w.kr && w.gl === w.gr;

/** Neigung in Grad: positiv = links unten. Gerechnet mit einer Kiste, die nie zufällig ganze Gewichte aufwiegt. */
export function neigung(w: Genommen, x: number): number {
  if (imLot(w)) return 0;
  const d = (w.kr - w.kl) * (x + 0.37) + (w.gr - w.gl);
  return Math.sign(d) * Math.min(13, 5 + Math.abs(d) * 0.8);
}

/** Gewichte auf einer Schale als Fünferstapel und einzelne (höchstens 9 einzelne, damit man jede Zahl wegnehmen kann) */
export function stapel(g: number): { fuenfer: number; einer: number } {
  const fuenfer = g <= 9 ? 0 : Math.floor((g - 5) / 5);
  return { fuenfer, einer: g - 5 * fuenfer };
}

export const gleich = (a: WaageStand, b: WaageStand) => a.kl === b.kl && a.gl === b.gl && a.kr === b.kr && a.gr === b.gr;
export const geloest = (s: WaageStand) => (s.kl === 1 && s.kr === 0 && s.gl === 0) || (s.kr === 1 && s.kl === 0 && s.gr === 0);

/** Zug ausführen: neuer Stand oder ein Satz, warum es nicht geht (kein Verrat der Lösung) */
export function zugAnwenden(s: WaageStand, z: WaageZug): WaageStand | string {
  if (!Number.isInteger(z.n) || z.n === 0) return "Wähle eine Anzahl größer als 0.";
  if (z.art === "gewichte") {
    if (z.n < 0) {
      const m = -z.n;
      if (s.gl < m || s.gr < m) return `Du kannst nur Gewichte wegnehmen, die auf beiden Seiten liegen. Links liegen ${s.gl}, rechts ${s.gr}.`;
      return { ...s, gl: s.gl - m, gr: s.gr - m };
    }
    if (s.gl + z.n > MAX_GEWICHTE || s.gr + z.n > MAX_GEWICHTE) return "Die Waage wird zu voll. Nimm lieber Gewichte weg.";
    return { ...s, gl: s.gl + z.n, gr: s.gr + z.n };
  }
  if (z.art === "kisten") {
    if (z.n < 0) {
      const m = -z.n;
      if (s.kl < m || s.kr < m) return `Du kannst nur Kisten wegnehmen, die auf beiden Seiten stehen. Links stehen ${s.kl}, rechts ${s.kr}.`;
      return { ...s, kl: s.kl - m, kr: s.kr - m };
    }
    if (s.kl + z.n > 6 || s.kr + z.n > 6) return "So viele Kisten passen nicht auf die Waage.";
    return { ...s, kl: s.kl + z.n, kr: s.kr + z.n };
  }
  const d = z.n;
  if (d < 2) return "Teile durch eine Zahl ab 2.";
  const gehtAuf = (v: number) => v % d === 0;
  if (!(gehtAuf(s.kl) && gehtAuf(s.gl) && gehtAuf(s.kr) && gehtAuf(s.gr))) {
    return `Das geht nicht auf. Beim Teilen durch ${d} muss jede Gruppe auf beiden Seiten gleichmäßig aufgehen, auch die Gewichte.`;
  }
  return { kl: s.kl / d, gl: s.gl / d, kr: s.kr / d, gr: s.gr / d };
}

/** Gleichung als Text („2x + 3 = x + 8“) */
export function gleichungsText(s: WaageStand): string {
  const seite = (k: number, g: number) => {
    const teile: string[] = [];
    if (k > 0) teile.push(k === 1 ? "x" : `${k}x`);
    if (g > 0 || k === 0) teile.push(String(g));
    return teile.join(" + ");
  };
  return `${seite(s.kl, s.gl)} = ${seite(s.kr, s.gr)}`;
}

export function zugText(z: WaageZug): string {
  if (z.art === "teilen") return `Beide Seiten durch ${z.n} teilen`;
  const m = Math.abs(z.n);
  const was = z.art === "gewichte" ? (m === 1 ? "Gewicht" : "Gewichte") : (m === 1 ? "Kiste" : "Kisten");
  return z.n < 0 ? `Auf beiden Seiten ${m} ${was} wegnehmen` : `Auf beiden Seiten ${m} ${was} dazulegen`;
}

/** Die Umformung in Schulschreibweise, z. B. „− 7“, „− 2x“, „: 3“ */
export function umformung(z: WaageZug): string {
  if (z.art === "teilen") return `: ${z.n}`;
  const m = Math.abs(z.n);
  return `${z.n < 0 ? "−" : "+"} ${z.art === "kisten" ? (m === 1 ? "x" : `${m}x`) : m}`;
}

/** Was passiert, wenn man mehr wegnehmen will, als auf einer Seite liegt: jede Seite verliert, was sie hat (die Waage kippt) */
export function kippt(s: WaageStand, z: WaageZug): Genommen | null {
  if (z.art === "teilen" || z.n >= 0) return null;
  const m = -z.n;
  const w = z.art === "gewichte"
    ? { ...NICHTS, gl: Math.min(s.gl, m), gr: Math.min(s.gr, m) }
    : { ...NICHTS, kl: Math.min(s.kl, m), kr: Math.min(s.kr, m) };
  return imLot(w) ? null : w;
}

export const MUENZEN_JE_WAAGE = 30;
export const SERIENBONUS = 10;

/** Münzen für eine gelöste Waage: der Meisterweg ohne Fehler bringt die volle Zahl, jeder Umweg kostet */
export function muenzenFuer(par: number, zuege: number, neu: number, fehler: number): number {
  return Math.max(5, MUENZEN_JE_WAAGE - 5 * Math.max(0, zuege - par) - 10 * neu - 10 * fehler);
}

export const sterne = (par: number, zuege: number, neu: number, fehler: number) => (neu || fehler ? (zuege <= par ? 2 : 1) : zuege <= par ? 3 : zuege === par + 1 ? 2 : 1);

const key = (s: WaageStand) => `${s.kl},${s.gl},${s.kr},${s.gr}`;

/** Kürzester Weg (nur Wegnehmen und Teilen; Dazulegen bringt nie etwas): die Züge des Meisters */
export function meisterWeg(start: WaageStand): WaageZug[] | null {
  const vor = new Map<string, { von: string | null; zug: WaageZug | null; s: WaageStand }>();
  vor.set(key(start), { von: null, zug: null, s: start });
  let rand = [start];
  while (rand.length) {
    const neu: WaageStand[] = [];
    for (const s of rand) {
      if (geloest(s)) {
        const weg: WaageZug[] = [];
        let k: string | null = key(s);
        while (k) { const e: { von: string | null; zug: WaageZug | null; s: WaageStand } = vor.get(k)!; if (e.zug) weg.unshift(e.zug); k = e.von; }
        return weg;
      }
      const zuege: WaageZug[] = [];
      for (let n = 1; n <= Math.max(s.gl, s.gr, s.kl, s.kr); n++) {
        zuege.push({ art: "gewichte", n: -n }, { art: "kisten", n: -n });
        if (n >= 2) zuege.push({ art: "teilen", n });
      }
      for (const z of zuege) {
        const r = zugAnwenden(s, z);
        if (typeof r === "string" || vor.has(key(r))) continue;
        vor.set(key(r), { von: key(s), zug: z, s: r });
        neu.push(r);
      }
    }
    rand = neu;
  }
  return null;
}

export interface WaageRunde { start: WaageStand; x: number; weg: WaageZug[]; par: number }

export const WAAGE_SPEZ: Record<GegnerStufe, { runden: number; fehler: number; extraZuege: number }> = {
  1: { runden: 4, fehler: 3, extraZuege: 2 },
  2: { runden: 4, fehler: 3, extraZuege: 2 },
  3: { runden: 4, fehler: 3, extraZuege: 2 },
};

const ganz = (rnd: () => number, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));

/** `nr` (0 bis 3): Die erste Waage übt den Grundweg, spätere verlangen Teilen, die vierte lässt mehrere Wege zu (Fallenwaage) */
export function erzeugeWaage(stufe: GegnerStufe, rnd: () => number, nr = 0): WaageRunde {
  let s: WaageStand;
  let x: number;
  const tausche = () => { if (rnd() < 0.5) s = { kl: s.kr, gl: s.gr, kr: s.kl, gr: s.gl }; };
  if (stufe === 1 && nr === 1) {
    const a = ganz(rnd, 2, 3), b = ganz(rnd, 1, 8);
    x = ganz(rnd, 2, 6);
    s = { kl: a, gl: b, kr: 0, gr: a * x + b };
    tausche();
  } else if (stufe === 1 && nr === 2) {
    const c = ganz(rnd, 1, 2), b = ganz(rnd, 1, 7);
    x = ganz(rnd, 2, 7);
    s = { kl: c + 2, gl: b, kr: c, gr: 2 * x + b };
    tausche();
  } else if (stufe === 1 && nr === 3) {
    const b = 2 * ganz(rnd, 1, 4);
    x = ganz(rnd, 2, 6);
    s = { kl: 4, gl: b, kr: 2, gr: 2 * x + b };
    tausche();
  } else if (stufe === 1) {
    x = ganz(rnd, 2, 9);
    const b = ganz(rnd, 2, 9);
    // ohne Teilen, aber immer zwei Züge (Gewichte und Kisten wegnehmen): k + 1 Kisten links, k Kisten rechts
    const k = ganz(rnd, 1, 3);
    s = { kl: k + 1, gl: b, kr: k, gr: x + b };
    tausche();
  } else if (stufe === 2 && nr === 2) {
    // gemeinsamer Teiler: erst teilen oder erst wegnehmen
    const a = ganz(rnd, 2, 3), m = ganz(rnd, 1, 4);
    x = ganz(rnd, 2, 6);
    s = { kl: a, gl: a * m, kr: 0, gr: a * (x + m) };
    tausche();
  } else if (stufe === 2 && nr === 3) {
    const a = ganz(rnd, 3, 4), b = ganz(rnd, 1, 8);
    x = ganz(rnd, 2, 6);
    s = { kl: a, gl: b, kr: 1, gr: (a - 1) * x + b };
    tausche();
  } else if (stufe === 2) {
    const a = ganz(rnd, 2, 5), b = ganz(rnd, 1, 9);
    x = ganz(rnd, 2, Math.floor((26 - b) / a));
    s = { kl: a, gl: b, kr: 0, gr: a * x + b };
    if (rnd() < 0.3) s = { kl: a, gl: 0, kr: 0, gr: a * x };
  } else if (nr === 3) {
    const kl = 2 * ganz(rnd, 2, 3), b = 2 * ganz(rnd, 1, 4);
    x = ganz(rnd, 2, 5);
    s = { kl, gl: b, kr: 2, gr: (kl - 2) * x + b };
    tausche();
  } else {
    x = ganz(rnd, 2, 7);
    const c = ganz(rnd, 1, 2), a = c + ganz(rnd, 2, 3), b = ganz(rnd, 1, 7);
    s = { kl: a, gl: b, kr: c, gr: (a - c) * x + b };
    tausche();
  }
  const weg = meisterWeg(s)!;
  return { start: s, x, weg, par: weg.length };
}

/** Wette vor dem ersten Zug: Wie schwer ist eine Kiste? Richtig gibt Münzen dazu, daneben kostet ein paar */
export const WETTE = { gewinn: 20, verlust: 5 };
