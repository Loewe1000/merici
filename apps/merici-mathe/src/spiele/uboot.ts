// U-Boot-Jagd (Q · Kapitel 5 Vektoren, Geraden im Raum): Ein U-Boot liegt verborgen in einem Quader unter Wasser. Vom
// Sonarschiff an der Oberfläche (x₃ = 6) schickt das Kind eine Sonar-Gerade g: x = p + t·v. Das Echo sagt etwas über den
// kürzesten Abstand. Reine Logik ohne React (Oberfläche: ui/uboot/).
//
// Eine Jagd ist eine Flotte aus 3 U-Booten mit EINEM gemeinsamen Sonar-Vorrat: gesparte Peilungen helfen später.
// Stufe 1: Das Kind vermutet einen Punkt U, rechnet v = U − P selbst aus und pingt. Das Echo nennt den Lotfußpunkt F
// seiner Geraden und d²: das U-Boot U erfüllt (U − F) · v = 0 und |U − F|² = d². Getroffen wird nur bei d = 0.
// Stufe 2: nur der Abstand (auch d = 0 ist nur ein Echo). Das Kind gibt am Ende die Position selbst an.
// Stufe 3: Das U-Boot fährt auf h: x = a + s·w. Boot 1: Stelle zur Minute s. Boot 2: Minute aus einer Koordinate.
// Boot 3: Der Torpedo braucht selbst Zeit (x = p + t·v mit t in Minuten) und muss zur Minute s dort sein.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export type Stufe = 1 | 2 | 3;
export type V = [number, number, number];
type Rnd = () => number;

/** Kantenlängen des Meeres: x₁, x₂ von 0 bis 8, x₃ von 0 (Grund) bis 6 (Oberfläche) */
export const MEER: V = [8, 8, 6];
export const RUNDEN_UBOOT = 3;
/** falsche Bergungen (nur Stufe 2), die erlaubt sind */
export const FEHLER_UBOOT = 2;
/** Sonar-Peilungen für die ganze Flotte */
export const VORRAT: Record<Stufe, number> = { 1: 10, 2: 13, 3: 6 };
/** mit so wenigen Peilungen für die ganze Flotte gibt es das Sonar-Abzeichen */
export const MEISTER: Record<Stufe, number> = { 1: 7, 2: 10, 3: 3 };
export const BOOTE = ["Seepferd", "Tintenfisch", "Hai"];
/** Grenzen der Eingaben: Startpunkt auf dem Wasser, Richtung nach unten */
export const P_MIN = 0;
export const P_MAX = 8;
export const V_GRENZEN: [number, number][] = [[-8, 8], [-8, 8], [-6, -1]];

export interface Bahn { a: V; w: V; /** zweite Sichtung nach 2 Minuten */ b: V; /** Minute, in der getroffen werden soll */ s: number }
export type Art = "suche" | "abstand" | "minute" | "ort" | "torpedo";
export interface Runde {
  stufe: Stufe; art: Art; ziel: V;
  /** Standort des Sonarschiffs; in Stufe 2 nur der Anfang, dort fährt das Kind selbst */
  p: V;
  bahn?: Bahn;
  /** nur Art „ort“: das U-Boot soll getroffen werden, wo diese Koordinate diesen Wert hat */
  frage?: { achse: 0 | 1 | 2; wert: number };
}

export const plus = (a: V, b: V, k = 1): V => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
export const minus = (a: V, b: V): V => plus(a, b, -1);
export const skalar = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const kreuz = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : Math.abs(a));

/** Lotfußpunkt und kürzester Abstand von u zur Geraden p + t·v (ganze Zahlen: d² als gekürzter Bruch) */
export function lot(u: V, p: V, v: V) {
  const w = minus(u, p);
  const vv = skalar(v, v);
  const t = skalar(w, v) / vv;
  const F = plus(p, v, t);
  const n = kreuz(w, v);
  const zaehler = skalar(n, n);
  const g = ggt(zaehler, vv) || 1;
  const wv = skalar(w, v), h = ggt(wv, vv) || 1;
  return { t, F, d: Math.sqrt(zaehler / vv), d2: [zaehler / g, vv / g] as [number, number], tb: [wv / h, vv / h] as [number, number] };
}

/** kürzester Abstand der Geraden p + t·v und a + s·w */
export function abstandGeraden(p: V, v: V, a: V, w: V): number {
  const n = kreuz(v, w);
  const nn = skalar(n, n);
  if (nn === 0) return lot(a, p, v).d;
  return Math.abs(skalar(minus(a, p), n)) / Math.sqrt(nn);
}

const ganz = (rnd: Rnd, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const imMeer = (x: V, tief = 4) => x[0] >= 1 && x[0] <= 7 && x[1] >= 1 && x[1] <= 7 && x[2] >= 1 && x[2] <= tief;

const SCHIFFE: V[] = [[4, 4, 6], [1, 7, 6], [7, 1, 6]];

/** nr = 0, 1, 2: das wievielte Boot der Flotte */
export function neueRunde(stufe: Stufe, nr: number, rnd: Rnd): Runde {
  const p: V = [...SCHIFFE[nr % 3]];
  if (stufe === 1) return { stufe, art: "suche", p, ziel: [ganz(rnd, 1, 7), ganz(rnd, 1, 7), ganz(rnd, 1, 4)] };
  if (stufe === 2) return { stufe, art: "abstand", p: [4, 4, 6], ziel: [ganz(rnd, 1, 7), ganz(rnd, 1, 7), ganz(rnd, 1, nr === 0 ? 3 : 5)] };
  const art: Art = (["minute", "ort", "torpedo"] as const)[nr % 3];
  for (let i = 0; i < 5000; i++) {
    const w: V = [ganz(rnd, -2, 2), ganz(rnd, -2, 2), ganz(rnd, -1, 1)];
    // das U-Boot soll wirklich quer durchs Meer fahren
    if (Math.abs(w[0]) + Math.abs(w[1]) < 2) continue;
    const s = art === "torpedo" ? ganz(rnd, 3, 4) : ganz(rnd, 3, 5);
    let a: V, ziel: V;
    if (art === "torpedo") {
      // Torpedo mit ganzzahligem v: nach s Minuten ist er bei P + s·v
      ziel = plus(p, [ganz(rnd, -2, 2), ganz(rnd, -2, 2), -1], s);
      a = plus(ziel, w, -s);
    } else {
      a = [ganz(rnd, 1, 7), ganz(rnd, 1, 7), ganz(rnd, 1, 4)];
      ziel = plus(a, w, s);
    }
    const b = plus(a, w, 2);
    if (!imMeer(a) || !imMeer(b) || !imMeer(ziel)) continue;
    const r: Runde = { stufe, art, p, ziel, bahn: { a, w, b, s } };
    if (art === "ort") {
      const achse = w[2] !== 0 ? 2 : w[0] !== 0 ? 0 : 1;
      r.frage = { achse, wert: ziel[achse] };
    }
    return r;
  }
  return { stufe, art: "minute", p, ziel: [5, 5, 2], bahn: { a: [1, 1, 2], w: [1, 1, 0], b: [3, 3, 2], s: 4 } };
}

/** Teil der Geraden im Meer (für die Zeichnung): Anfangs- und Endpunkt, null wenn sie es nicht berührt */
export function ausschnitt(p: V, v: V): [V, V] | null {
  let von = -Infinity, bis = Infinity;
  for (let i = 0; i < 3; i++) {
    if (v[i] === 0) { if (p[i] < 0 || p[i] > MEER[i]) return null; continue; }
    const t1 = -p[i] / v[i], t2 = (MEER[i] - p[i]) / v[i];
    von = Math.max(von, Math.min(t1, t2));
    bis = Math.min(bis, Math.max(t1, t2));
  }
  return von < bis && Number.isFinite(von) ? [plus(p, v, von), plus(p, v, bis)] : null;
}

export function pruefeGerade(p: V, v: V): string | null {
  if (v.every((x) => x === 0)) return "Der Richtungsvektor darf nicht der Nullvektor sein.";
  if (v[2] >= 0) return "Das Sonar muss nach unten zeigen: v₃ ist negativ.";
  if (p[2] !== MEER[2]) return "Das Sonarschiff schwimmt an der Oberfläche.";
  return null;
}

export interface Echo {
  p: V; v: V;
  d: number; d2: [number, number];
  F: V;
  /** t des Lotfußpunkts als gekürzter Bruch: F = P + t·v */
  tb: [number, number];
  treffer: boolean;
  /** nur Stufe 1: der vermutete Punkt */
  u?: V;
  /** nur Stufe 3: Abstand der Sonar-Geraden zur Bahn des U-Boots */
  dBahn?: number;
  /** nur Torpedo: die Gerade geht zwar durch die richtige Stelle, aber zur falschen Zeit */
  zeitFalsch?: boolean;
}

/** Stufe 1: Passt v zur Vermutung U? Sonst ein Hinweis (kostet keine Peilung). */
export function pruefeRichtung(p: V, u: V, v: V): string | null {
  const pu = minus(u, p);
  if (kreuz(v, pu).every((x) => x === 0) && skalar(v, pu) > 0) return null;
  return "Dein v führt nicht von P zu deinem Punkt U. Rechne noch einmal U minus P.";
}

export function peile(r: Runde, p: V, v: V, u?: V): Echo {
  const l = lot(r.ziel, p, v);
  // in Stufe 2 zählt nur das Bergen
  const e: Echo = { p: [...p], v: [...v], d: l.d, d2: l.d2, F: l.F, tb: l.tb, treffer: r.stufe !== 2 && l.d2[0] === 0 };
  if (r.stufe === 1 && u) e.u = [...u];
  if (r.bahn) e.dBahn = abstandGeraden(p, v, r.bahn.a, r.bahn.w);
  if (r.art === "torpedo") {
    // hier zählt nicht die Gerade, sondern der Ort des Torpedos zur Minute s
    const abstand = minus(r.ziel, plus(p, v, r.bahn!.s));
    const q = skalar(abstand, abstand);
    e.zeitFalsch = e.treffer && q > 0;
    e.treffer = q === 0;
    e.d = Math.sqrt(q);
    e.d2 = [q, 1];
  }
  return e;
}

/** Zahl für Kinder: Komma, Minuszeichen, höchstens zwei Stellen */
export const zeige = (n: number) => String(Math.round(n * 100) / 100 || 0).replace("-", "−").replace(".", ",");
export const punkt = (x: V) => `(${x.map(zeige).join(" | ")})`;
/** d² als „5“ oder „50/9“ */
export const bruch = ([z, n]: [number, number]) => (n === 1 ? String(z) : `${z}/${n}`);

/** ganze oder auf zwei Stellen genaue Koordinaten mit „=“, sonst „≈“ */
export const gleich = (x: V) => (x.every((k) => Math.abs(k * 100 - Math.round(k * 100)) < 1e-6) ? "=" : "≈");

/** Punkt, der in einer Rechenzeile nicht umbricht */
const fest = (x: V) => punkt(x).replace(/ \| /g, "\u00a0|\u2060\u00a0");

/** „F = P + 9/10 · v = (…)“ */
export function fussText(e: Echo): string {
  const [z, n] = e.tb;
  const t = `${z < 0 ? "−" : ""}${bruch([Math.abs(z), n])}`;
  return `F = P + ${t} · v ${gleich(e.F)} ${fest(e.F)}`;
}

/** Klammern um negative Zahlen in Rechnungen */
const kl = (n: number) => (n < 0 ? `(${zeige(n)})` : zeige(n));
/** „(x₁ − 4)² + (x₂ − 4)² = 5“: alle Stellen, die zu einer senkrechten Peilung passen */
export function kreisgleichung(e: Echo): string | null {
  if (e.v[0] !== 0 || e.v[1] !== 0) return null;
  const q = (i: 0 | 1) => (e.p[i] === 0 ? `x${"₁₂"[i]}²` : `(x${"₁₂"[i]} − ${kl(e.p[i])})²`);
  return `${q(0)} + ${q(1)} = ${bruch(e.d2)}`;
}

/** Probe für das gefundene U-Boot: Skalarprodukt (U − F) · v und |U − F|² = d² */
export function probeText(u: V, e: Echo): string {
  const fu = minus(u, e.F);
  if (e.d2[0] === 0) return "U liegt auf der Geraden, d = 0.";
  return `(U − F) · v ${gleich(e.F)} ${fest(fu)} · ${fest(e.v)} ${gleich(e.F)} 0\n|U − F|² = d² = ${bruch(e.d2)}`;
}

/** Bonus: das Schatzwrack liegt dort, wo die Gerade h = A + t·w den Meeresgrund (x₃ = 0) erreicht */
export interface Schatz { a: V; w: V; b: V; ziel: V }
export function neuerSchatz(rnd: Rnd): Schatz {
  for (let i = 0; i < 500; i++) {
    const ziel: V = [ganz(rnd, 1, 7), ganz(rnd, 1, 7), 0];
    const w: V = [ganz(rnd, -2, 2), ganz(rnd, -2, 2), -ganz(rnd, 1, 2)];
    if (w[0] === 0 && w[1] === 0) continue;
    const t = ganz(rnd, 2, 3);
    const a = plus(ziel, w, -t), b = plus(a, w);
    if (a.every((k, j) => k >= 0 && k <= MEER[j])) return { a, w, b, ziel };
  }
  return { a: [1, 1, 4], w: [1, 1, -2], b: [2, 2, 2], ziel: [3, 3, 0] };
}

/** Punkte einer Partie: je Boot 100, je gesparter Peilung 20 (nur bei Sieg), mal Stufe; der Schatz zählt 200 dazu */
export function punkteFuer(stufe: Stufe, boote: number, rest: number): number {
  return (boote * 100 + (boote === RUNDEN_UBOOT ? rest * 20 : 0)) * stufe;
}
export const SCHATZ_PUNKTE = 200;
export const RAENGE: [number, string][] = [[0, "Matrose"], [600, "Maat"], [1800, "Bootsmann"], [4000, "Steuermann"], [8000, "Kapitän"]];
export function rang(punkte: number): { name: string; naechster?: string; bis?: number; von: number } {
  let i = 0;
  while (i + 1 < RAENGE.length && punkte >= RAENGE[i + 1][0]) i++;
  return { name: RAENGE[i][1], von: RAENGE[i][0], naechster: RAENGE[i + 1]?.[1], bis: RAENGE[i + 1]?.[0] };
}

/** Rückmeldung nach einem Fehlschuss (ein Treffer wird von der Oberfläche gemeldet) */
export function echoText(r: Runde, e: Echo): string {
  if (r.stufe === 1) return `Daneben. Am nächsten kommt deine Gerade dem U-Boot bei F${punkt(e.F)}. Dort ist d² = ${bruch(e.d2)}.`;
  if (r.stufe === 2) {
    if (e.d2[0] === 0) return "Echo: d = 0, das Boot liegt auf deiner Geraden.";
    return `Das Echo meldet d ≈ ${zeige(e.d)}, also d² = ${bruch(e.d2)}.`;
  }
  const s = r.bahn!.s;
  if (r.art === "torpedo") {
    const t = punkt(plus(e.p, e.v, s));
    const zusatz = e.zeitFalsch ? " Deine Gerade geht durch die richtige Stelle, nur die Geschwindigkeit passt nicht." : "";
    return `Daneben. Nach ${s} Minuten ist dein Torpedo bei T${t}. Bis zum U-Boot fehlen ${zeige(e.d)}.${zusatz}`;
  }
  const bahn = (e.dBahn ?? 0) < 0.005 ? "Deine Gerade schneidet die Bahn, aber an der falschen Stelle." : `Abstand zur Bahn h: ${zeige(e.dBahn ?? 0)}.`;
  return `${bahn} Bis zum U-Boot fehlen ${zeige(e.d)}.`;
}

/** Stufe 2: Das Kind gibt die Position an. Falsch: die erste Peilung nennen, die nicht dazu passt. */
export function pruefeBergung(r: Runde, x: V, echos: Echo[]): { ok: boolean; text: string } {
  if (x.every((k, i) => k === r.ziel[i])) return { ok: true, text: "" };
  const i = echos.findIndex((e) => { const l = lot(x, e.p, e.v); return l.d2[0] * e.d2[1] !== e.d2[0] * l.d2[1]; });
  if (i >= 0) {
    const l = lot(x, echos[i].p, echos[i].v);
    return { ok: false, text: `Bei ${punkt(x)} ist es nicht. Peilung ${i + 1} passt nicht: Von dort wäre d² = ${bruch(l.d2)}, das Echo sagt d² = ${bruch(echos[i].d2)}.` };
  }
  return { ok: false, text: `Bei ${punkt(x)} ist es nicht. Alle Echos passen, aber es gibt mehrere solche Stellen. Peile noch aus einer anderen Richtung.` };
}

export const UBOOT_SPIELE: SpielAnmeldung[] = [
  {
    block: "spiel-uboot-jagd",
    solo: {
      id: "uboot-jagd",
      titel: "U-Boot-Jagd",
      kurz: "Unter Wasser liegt ein U-Boot, das du nicht siehst. Lege eine Sonar-Gerade durch den Raum und finde es mit den Echos.",
      stufen: {
        1: "Ziele auf einen Punkt U. Das Echo nennt den Lotfußpunkt F, damit rechnest du weiter.",
        2: "Das Echo nennt nur den Abstand. Berechne die Koordinaten.",
        3: "Das U-Boot fährt. Berechne Ort und Zeit, am Ende braucht sogar dein Torpedo Zeit.",
      },
      ziel: "Finde alle 3 U-Boote, bevor der Sonar-Vorrat leer ist.",
      anleitung: "Alle drei U-Boote teilen sich einen Vorrat an Peilungen. Wer sparsam peilt, bekommt das Sonar-Abzeichen, steigt im Rang und darf ein Schatzwrack heben. Stelle die Zahlen mit − und + ein und drehe das Bild mit dem Finger.",
    },
  },
];
