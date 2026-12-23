// Kollisionskurs (Q Kapitel 5): Zwei Drohnen fliegen auf Geraden im Raum. Schnittpunkt der Wege ist nicht dasselbe wie Treffpunkt
// der Drohnen: sie müssen zur selben Zeit am selben Ort sein. Reine Logik ohne React (Oberfläche: ui/Kollisionskurs.tsx).
//
// Drohne 1:  P1(τ) = A + τ·u.   Drohne 2:  P2(τ) = B + τ·w.   Je nach Stufe stellt das Kind etwas anderes ein:
//   Stufe 1  dritte Komponente a der Richtung von Drohne 2 (Wege sollen sich schneiden)
//   Stufe 2  Verschiebung k des Starts von Drohne 2 entlang ihres Weges (B = B0 + k·v), Schnittpunkt S ist gegeben
//   Stufe 3  Tempo-Faktor k von Drohne 2 (w = k·v), Schnittpunkt ist gesucht

export type KStufe = 1 | 2 | 3;
export type Rnd = () => number;
export type Vec = [number, number, number];

export interface KollisionsRunde {
  stufe: KStufe;
  A: Vec;
  u: Vec;
  /** Start von Drohne 2 bei Einstellwert 0 (Stufe 2) bzw. fest (Stufe 1, 3) */
  B0: Vec;
  /** Richtung von Drohne 2 (Stufe 1: dritte Komponente ist verdeckt, hier die richtige) */
  v: Vec;
  S: Vec;
  /** Zeit, zu der Drohne 1 in S ist */
  t0: number;
  /** richtiger Einstellwert */
  loesung: number;
  /** erlaubte Einstellwerte */
  werte: number[];
  start: number;
  /** Beobachtungszeit */
  T: number;
}

export const KOLLISION_STUFEN: Record<KStufe, { runden: number; fehler: number }> = {
  1: { runden: 4, fehler: 2 },
  2: { runden: 4, fehler: 2 },
  3: { runden: 4, fehler: 2 },
};

export const ZEIT_MAX = 8;
const NAH = 1e-9;

const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (k: number, a: Vec): Vec => [k * a[0], k * a[1], k * a[2]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kreuz = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const betrag = (a: Vec) => Math.sqrt(dot(a, a));

const ganz = (rnd: Rnd, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const pick = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

export const TEMPI = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];
export const GANZE = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];

/** Start und Richtung von Drohne 2 für einen Einstellwert */
export function drohne2(r: KollisionsRunde, wert: number): { B: Vec; w: Vec } {
  if (r.stufe === 1) return { B: r.B0, w: [r.v[0], r.v[1], wert] };
  if (r.stufe === 2) return { B: add(r.B0, mul(wert, r.v)), w: r.v };
  return { B: r.B0, w: mul(wert, r.v) };
}

export const ort = (A: Vec, u: Vec, tau: number): Vec => add(A, mul(tau, u));

export interface Befund {
  /** Wege schneiden sich in genau einem Punkt */
  schnitt: { t: number; s: number; punkt: Vec } | null;
  parallel: boolean;
  /** Abstand der beiden Geraden */
  abstandGeraden: number;
  /** Drohnen sind zur selben Zeit am selben Ort (τ ≥ 0) */
  trifft: boolean;
  /** kleinster Abstand der Drohnen für 0 ≤ τ ≤ T */
  minAbstand: number;
}

export function befund(r: KollisionsRunde, wert: number): Befund {
  const { B, w } = drohne2(r, wert);
  const n = kreuz(r.u, w);
  const nn = dot(n, n);
  const d = sub(B, r.A);
  let schnitt: Befund["schnitt"] = null;
  let parallel = false;
  let abstandGeraden: number;
  if (nn < NAH) {
    parallel = true;
    const q = kreuz(d, r.u);
    abstandGeraden = betrag(r.u) < NAH ? betrag(d) : betrag(q) / betrag(r.u);
  } else {
    abstandGeraden = Math.abs(dot(d, n)) / Math.sqrt(nn);
    if (abstandGeraden < 1e-7) {
      const t = dot(kreuz(d, w), n) / nn;
      const s = dot(kreuz(d, r.u), n) / nn;
      schnitt = { t, s, punkt: ort(r.A, r.u, t) };
    }
  }
  // Drohnen: Abstand(τ) = |(A − B) + τ(u − w)|
  const e = sub(r.A, B), g = sub(r.u, w);
  const gg = dot(g, g);
  const tauStern = gg < NAH ? 0 : Math.max(0, Math.min(r.T, -dot(e, g) / gg));
  const minAbstand = betrag(add(e, mul(tauStern, g)));
  return { schnitt, parallel, abstandGeraden, trifft: minAbstand < 1e-7, minAbstand };
}

export function geschafft(r: KollisionsRunde, wert: number): boolean {
  const b = befund(r, wert);
  return r.stufe === 1 ? b.schnitt !== null : b.trifft;
}

const rundeEine = (x: number) => (Math.round(x * 10) / 10).toString().replace(".", ",");

export function kollisionHinweis(r: KollisionsRunde, wert: number): string {
  const b = befund(r, wert);
  if (r.stufe === 1) {
    if (b.parallel) return "Die beiden Richtungen sind parallel. Die Wege laufen nebeneinander und treffen sich nie. Ändere a.";
    return `Die Wege verfehlen sich um etwa ${rundeEine(b.abstandGeraden)} Längeneinheiten. Setze die x- und y-Koordinaten gleich: Daraus folgen t und s. Mit beiden prüfst du, ob die z-Koordinaten übereinstimmen.`;
  }
  const kleinst = b.minAbstand < 2.5 ? "Die Drohnen kommen sich nah, treffen sich aber nicht." : "Die Drohnen bleiben weit auseinander.";
  if (r.stufe === 2) return `${kleinst} Beide Wege gehen durch S, aber nicht zur selben Zeit. Wann erreicht jede Drohne S? Verschiebe den Start von Drohne 2 so, dass die Zeiten gleich werden.`;
  return `${kleinst} Die Wege schneiden sich, aber nicht zur selben Zeit. Berechne t und s für den Schnittpunkt.`;
}

/** Erfolg in Stufe 1: die Wege schneiden sich; wann die Drohnen dort sind, erklärt, ob sie zusammenstoßen */
export function schnittText(r: KollisionsRunde, wert: number): string {
  const s = befund(r, wert).schnitt!;
  const wege = `Die Wege schneiden sich in S${vecText(s.punkt)}.`;
  return Math.abs(s.t - s.s) < 1e-7
    ? `${wege} Beide Drohnen sind dort zur Zeit ${zahlT(s.t)}, sie stoßen sogar zusammen.`
    : `${wege} Drohne 1 ist dort zur Zeit ${zahlT(s.t)}, Drohne 2 zur Zeit ${zahlT(s.s)}. Darum fliegen sie aneinander vorbei.`;
}

function vektor(rnd: Rnd): Vec {
  return [ganz(rnd, -2, 3), ganz(rnd, -2, 3), ganz(rnd, -2, 3)];
}

export function kollisionsRunde(stufe: KStufe, rnd: Rnd): KollisionsRunde {
  for (let versuch = 0; versuch < 2000; versuch++) {
    const u = vektor(rnd);
    const v = vektor(rnd);
    if (betrag(u) === 0 || betrag(v) === 0) continue;
    if (u[0] * v[1] - u[1] * v[0] === 0) continue; // Draufsicht: nicht parallel
    if (betrag(kreuz(u, v)) < 1) continue;
    const S: Vec = [ganz(rnd, 4, 10), ganz(rnd, 4, 10), ganz(rnd, 3, 8)];
    let t0: number, s0: number, loesung: number, werte: number[], start: number;
    if (stufe === 1) {
      if (v[2] === 0 || Math.abs(v[2]) > 4) continue;
      t0 = ganz(rnd, 1, 4); s0 = ganz(rnd, 1, 4);
      loesung = v[2]; werte = GANZE; start = 0;
    } else if (stufe === 2) {
      t0 = ganz(rnd, 1, 6); s0 = ganz(rnd, 1, 6);
      loesung = s0 - t0;
      if (loesung === 0 || Math.abs(loesung) > 4) continue;
      werte = GANZE; start = 0;
    } else {
      t0 = pick(rnd, [2, 4]);
      loesung = pick(rnd, [0.5, 1.5, 2, 2.5, 3]);
      s0 = loesung * t0;
      werte = TEMPI; start = 1;
    }
    const A = sub(S, mul(t0, u));
    const B0 = sub(S, mul(s0, v));
    const T = stufe === 3 ? t0 + 3 : Math.max(t0, s0) + 2;
    const runde: KollisionsRunde = { stufe, A, u, B0, v, S, t0, loesung, werte, start, T };
    // alle Orte im Luftraum (Höhe ≥ 0, nicht zu weit) für alle Einstellwerte und die Beobachtungszeit
    let ok = true;
    for (const w of [start, loesung]) {
      const { B, w: richt } = drohne2(runde, w);
      for (const tau of [0, T]) for (const p of [ort(A, u, tau), ort(B, richt, tau)]) {
        if (p.some((c) => c < -2 || c > 30) || p[2] < 0) ok = false;
      }
    }
    if (!ok) continue;
    // Start und Lösung: Der Anfangswert löst die Aufgabe nicht, die Lösung schon, sonst kein Wert
    if (geschafft(runde, start)) continue;
    if (!geschafft(runde, loesung)) continue;
    if (werte.filter((w) => geschafft(runde, w)).length !== 1) continue;
    return runde;
  }
  throw new Error("Kollisions-Runde nicht erzeugt");
}

export const vecText = (a: Vec): string => `(${a.map(zahlT).join(" | ")})`;
export function zahlT(n: number): string {
  const s = String(Math.round(n * 100) / 100);
  return (n < 0 ? "−" : "") + s.replace("-", "").replace(".", ",");
}
