// Eckenjäger (Klasse 5, Kapitel 3 „Grundbegriffe der Geometrie“). Rein rechnerisch, ohne React; Oberfläche: ui/Eckenjaeger.tsx.
//
// Im Koordinatensystem (erster Quadrant) sind drei Ecken A, B und C eines Vierecks gegeben. Das Kind setzt die vierte Ecke D
// so, dass ein Rechteck, ein Parallelogramm, eine Raute oder ein Drachen entsteht. Die App prüft die Eigenschaften
// (parallel, senkrecht, gleich lang) am gesetzten Punkt, nicht gegen eine feste Lösung: Jeder Punkt, der passt, zählt.
//   Stufe 1: Rechteck und Quadrat mit Seiten parallel zu den Achsen, Ecken und Seiten gezeichnet.
//   Stufe 2: Parallelogramme (mehrere Lösungen) und schräge Rechtecke, nur die drei Punkte.
//   Stufe 3: schräges Quadrat, Raute, Drachen und „Finde alle drei Möglichkeiten“ beim Parallelogramm.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export type Pt = readonly [number, number];
export type Figur = "Quadrat" | "Rechteck" | "Raute" | "Parallelogramm" | "Drachen";
export type Art = Figur | "Trapez" | "Viereck";

export interface Zufall { (): number }
const ganz = (rnd: Zufall, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const waehle = <T,>(rnd: Zufall, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
function mischen<T>(rnd: Zufall, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const kreuz = (a: Pt, b: Pt) => a[0] * b[1] - a[1] * b[0];
const punkt = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
const laenge2 = (a: Pt) => a[0] * a[0] + a[1] * a[1];
const gleich = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];

/** Ecken eines konvexen Vierecks in Umlaufreihenfolge; null, wenn die vier Punkte kein Viereck mit vier Ecken bilden */
export function viereck(punkte: readonly Pt[]): Pt[] | null {
  if (punkte.length !== 4) return null;
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (gleich(punkte[i], punkte[j])) return null;
  const p = [...punkte].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const halb = (xs: Pt[]): Pt[] => {
    const h: Pt[] = [];
    for (const q of xs) {
      while (h.length >= 2 && kreuz(sub(h[h.length - 1], h[h.length - 2]), sub(q, h[h.length - 1])) <= 0) h.pop();
      h.push(q);
    }
    return h;
  };
  const unten = halb(p), oben = halb([...p].reverse());
  const huelle = [...unten.slice(0, -1), ...oben.slice(0, -1)];
  return huelle.length === 4 ? huelle : null;
}

/** Wie heißt das Viereck? (Reihenfolge von „besonders“ nach „allgemein“) */
export function nenne(q: readonly Pt[]): Art {
  const [p0, p1, p2, p3] = q;
  const parA = kreuz(sub(p1, p0), sub(p2, p3)) === 0;
  const parB = kreuz(sub(p2, p1), sub(p3, p0)) === 0;
  if (parA && parB) {
    const recht = punkt(sub(p1, p0), sub(p3, p0)) === 0;
    const gl = laenge2(sub(p1, p0)) === laenge2(sub(p3, p0));
    if (recht && gl) return "Quadrat";
    if (recht) return "Rechteck";
    if (gl) return "Raute";
    return "Parallelogramm";
  }
  const s = (a: Pt, b: Pt) => laenge2(sub(a, b));
  if ((s(p0, p1) === s(p0, p3) && s(p2, p1) === s(p2, p3)) || (s(p1, p0) === s(p1, p2) && s(p3, p0) === s(p3, p2))) return "Drachen";
  if (parA || parB) return "Trapez";
  return "Viereck";
}

/** Erfüllt das Viereck die Eigenschaften der gesuchten Figur? (Quadrat ist auch Rechteck, Raute und Parallelogramm usw.) */
export function istFigur(ziel: Figur, art: Art): boolean {
  switch (ziel) {
    case "Quadrat": return art === "Quadrat";
    case "Rechteck": return art === "Quadrat" || art === "Rechteck";
    case "Raute": return art === "Quadrat" || art === "Raute";
    case "Parallelogramm": return art === "Quadrat" || art === "Rechteck" || art === "Raute" || art === "Parallelogramm";
    case "Drachen": return art === "Quadrat" || art === "Raute" || art === "Drachen";
  }
}

const MIT_ARTIKEL: Record<Art, string> = {
  Quadrat: "ein Quadrat", Rechteck: "ein Rechteck", Raute: "eine Raute", Parallelogramm: "ein Parallelogramm",
  Drachen: "ein Drachen", Trapez: "ein Trapez", Viereck: "ein Viereck ohne besondere Form",
};
const GESUCHT: Record<Figur, string> = {
  Quadrat: "ein Quadrat", Rechteck: "ein Rechteck", Raute: "eine Raute", Parallelogramm: "ein Parallelogramm", Drachen: "ein Drachen",
};
const MERKSATZ: Record<Figur, string> = {
  Quadrat: "Ein Quadrat hat vier gleich lange Seiten und vier rechte Winkel.",
  Rechteck: "Ein Rechteck hat vier rechte Winkel.",
  Raute: "Bei einer Raute sind alle vier Seiten gleich lang.",
  Parallelogramm: "Bei einem Parallelogramm sind gegenüberliegende Seiten parallel.",
  Drachen: "Ein Drachen hat zwei Paare gleich langer Nachbarseiten.",
};

/** Nach „ergibt …“ (Akkusativ): „einen Drachen“ */
export const artAkkusativ = (art: Art): string => (art === "Drachen" ? "einen Drachen" : MIT_ARTIKEL[art]);

/** „ein Rechteck“, „eine Raute“ … */
export const artMitArtikel = (art: Art): string => MIT_ARTIKEL[art];

export const punktText = (p: Pt) => `(${p[0]}|${p[1]})`;

export interface EckenRunde {
  stufe: GegnerStufe;
  figur: Figur;
  /** Gitter von 0 bis n */
  n: number;
  /** die drei gegebenen Ecken A, B, C */
  gegeben: [Pt, Pt, Pt];
  /** wie viele verschiedene richtige Punkte das Kind finden muss (Stufe 3 Parallelogramm: alle) */
  verlangt: number;
  /** Seiten A–B und B–C einzeichnen */
  seiten: boolean;
  /** alle richtigen Punkte (nur für Tests und die Auswertung) */
  loesungen: Pt[];
}

/** Alle Gitterpunkte, die mit den drei gegebenen Ecken ein Viereck der gesuchten Figur ergeben */
export function findeLoesungen(figur: Figur, n: number, gegeben: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let x = 0; x <= n; x++) for (let y = 0; y <= n; y++) {
    const d: Pt = [x, y];
    const q = viereck([...gegeben, d]);
    if (q && istFigur(figur, nenne(q))) out.push(d);
  }
  return out;
}

export type Pruefung =
  | { ok: true; art: Art }
  | { ok: false; hinweis: string; art: Art | null; /** Tippfehler: ein Hinweis, kein Fehlversuch */ ohneHerz?: boolean };

/** Punkt D setzen: passt er? Der Hinweis nennt, was entstanden ist, und die gesuchte Eigenschaft, nie die Lösung. */
export function pruefeEcke(r: EckenRunde, d: Pt): Pruefung {
  if (r.gegeben.some((g) => gleich(g, d))) return { ok: false, hinweis: "Dort steht schon eine Ecke. Setze D auf einen freien Gitterpunkt.", art: null, ohneHerz: true };
  const q = viereck([...r.gegeben, d]);
  if (!q) {
    const kollinear = r.gegeben.some((a, i) => r.gegeben.some((b, j) => j > i && kreuz(sub(b, a), sub(d, a)) === 0));
    if (kollinear) return { ok: false, art: null, ohneHerz: true, hinweis: "Mit diesem Punkt liegen drei Ecken auf einer Geraden. So entsteht kein Viereck." };
    const [a0, b0, c0] = r.gegeben;
    const imDreieck = (p: Pt, x: Pt, y: Pt, z: Pt) => {
      const s1 = kreuz(sub(y, x), sub(p, x)), s2 = kreuz(sub(z, y), sub(p, y)), s3 = kreuz(sub(x, z), sub(p, z));
      return (s1 > 0 && s2 > 0 && s3 > 0) || (s1 < 0 && s2 < 0 && s3 < 0);
    };
    return { ok: false, art: null, hinweis: imDreieck(d, a0, b0, c0)
      ? "D liegt innerhalb des Dreiecks ABC. So entsteht kein Viereck."
      : "Bei diesem Punkt liegt eine Ecke innen. Wähle D so, dass alle vier Ecken außen liegen." };
  }
  const art = nenne(q);
  if (istFigur(r.figur, art)) return { ok: true, art };
  return { ok: false, art, hinweis: `Dein Viereck ist ${MIT_ARTIKEL[art]}. Gesucht ist ${GESUCHT[r.figur]}. ${MERKSATZ[r.figur]}` };
}

// ---------------------------------------------------------------------------------------------------------------
// Erzeugen

const innen = (n: number, ps: readonly Pt[]) => ps.every(([x, y]) => x >= 0 && y >= 0 && x <= n && y <= n);

/** Vier Ecken einer Runde zufällig bauen; null, wenn etwas nicht ins Gitter passt */
type Bauer = (rnd: Zufall, n: number) => Pt[] | null;

const achsenRechteck = (quadrat: boolean): Bauer => (rnd, n) => {
  const b = ganz(rnd, 2, Math.min(6, n)), h = quadrat ? b : ganz(rnd, 2, Math.min(5, n));
  if (!quadrat && b === h) return null;
  const x = ganz(rnd, 0, n - b), y = ganz(rnd, 0, n - h);
  return [[x, y], [x + b, y], [x + b, y + h], [x, y + h]];
};

const parallelogramm: Bauer = (rnd, n) => {
  const u: Pt = [ganz(rnd, 2, 5), ganz(rnd, -2, 2)], v: Pt = [ganz(rnd, -2, 3), ganz(rnd, 2, 4)];
  if (kreuz(u, v) === 0 || punkt(u, v) === 0 || laenge2(u) === laenge2(v)) return null;
  const a: Pt = [ganz(rnd, 0, n), ganz(rnd, 0, n)];
  const ps: Pt[] = [a, [a[0] + u[0], a[1] + u[1]], [a[0] + u[0] + v[0], a[1] + u[1] + v[1]], [a[0] + v[0], a[1] + v[1]]];
  return innen(n, ps) ? ps : null;
};

const schiefesRechteck = (quadrat: boolean): Bauer => (rnd, n) => {
  const a = ganz(rnd, 1, 3), b = ganz(rnd, 1, 3);
  if (a === b && quadrat === false) return null;
  const p = quadrat ? 1 : ganz(rnd, 1, 2), q = quadrat ? 1 : ganz(rnd, 1, 2);
  if (!quadrat && p === q) return null;
  const u: Pt = [a * p, b * p], v: Pt = [-b * q, a * q];
  if (u[0] * u[1] === 0) return null;
  const s: Pt = [ganz(rnd, 0, n), ganz(rnd, 0, n)];
  const ps: Pt[] = [s, [s[0] + u[0], s[1] + u[1]], [s[0] + u[0] + v[0], s[1] + u[1] + v[1]], [s[0] + v[0], s[1] + v[1]]];
  return innen(n, ps) ? ps : null;
};

const raute: Bauer = (rnd, n) => {
  const u: Pt = [ganz(rnd, 1, 4), ganz(rnd, -3, 3)];
  if (u[1] === 0 || u[0] === u[1] || u[0] === -u[1]) return null;
  const v: Pt = waehle(rnd, [[u[1], u[0]], [u[0], -u[1]], [-u[1], u[0]]] as Pt[]);
  if (kreuz(u, v) === 0 || punkt(u, v) === 0) return null;
  const a: Pt = [ganz(rnd, 0, n), ganz(rnd, 0, n)];
  const ps: Pt[] = [a, [a[0] + u[0], a[1] + u[1]], [a[0] + u[0] + v[0], a[1] + u[1] + v[1]], [a[0] + v[0], a[1] + v[1]]];
  return innen(n, ps) ? ps : null;
};

const drachen: Bauer = (rnd, n) => {
  const e: Pt = waehle(rnd, [[1, 0], [0, 1], [1, 1], [1, -1], [2, 1], [1, 2]] as Pt[]);
  const nn: Pt = [-e[1], e[0]];
  const a = ganz(rnd, 1, 4), c = ganz(rnd, 1, 4), k = ganz(rnd, 1, 3);
  if (a === c) return null;
  const m: Pt = [ganz(rnd, 0, n), ganz(rnd, 0, n)];
  const A: Pt = [m[0] + a * e[0], m[1] + a * e[1]], C: Pt = [m[0] - c * e[0], m[1] - c * e[1]];
  const B: Pt = [m[0] + k * nn[0], m[1] + k * nn[1]], D: Pt = [m[0] - k * nn[0], m[1] - k * nn[1]];
  const ps = [A, B, C, D];
  return innen(n, ps) ? ps : null;
};

interface RundeSpez { figur: Figur; bauer: Bauer; seiten: boolean; alle?: boolean; maxLoesungen: number; minLoesungen?: number; entfernbar?: number[] }

function baueRunde(stufe: GegnerStufe, n: number, s: RundeSpez, rnd: Zufall): EckenRunde {
  for (let versuch = 0; versuch < 6000; versuch++) {
    const ps = s.bauer(rnd, n);
    if (!ps) continue;
    const q = viereck(ps);
    if (!q || !istFigur(s.figur, nenne(q))) continue;
    // eine Ecke weglassen: bei Drachen nur eine der beiden gespiegelten (Index 1 oder 3)
    const weg = waehle(rnd, s.entfernbar ?? [0, 1, 2, 3]);
    const rest = [1, 2, 3].map((k) => ps[(weg + k) % 4]); // drei aufeinanderfolgende Ecken: A–B und B–C sind Seiten
    const gegeben: [Pt, Pt, Pt] = [rest[0], rest[1], rest[2]];
    const sol = findeLoesungen(s.figur, n, gegeben);
    if (!sol.some((d) => gleich(d, ps[weg]))) continue;
    if (sol.length > s.maxLoesungen || sol.length < (s.minLoesungen ?? 1)) continue;
    return { stufe, figur: s.figur, n, gegeben, verlangt: s.alle ? sol.length : 1, seiten: s.seiten, loesungen: sol };
  }
  throw new Error(`Eckenjäger Stufe ${stufe} ${s.figur}: keine Runde gefunden`);
}

export const ECKENJAEGER_RUNDEN: Record<GegnerStufe, { runden: number; fehler: number }> = {
  1: { runden: 4, fehler: 3 },
  2: { runden: 4, fehler: 3 },
  3: { runden: 4, fehler: 3 },
};

export function erzeugeEckenRunden(stufe: GegnerStufe, rnd: Zufall): EckenRunde[] {
  if (stufe === 1) {
    const n = 8;
    const f: RundeSpez[] = mischen(rnd, [
      { figur: "Rechteck" as Figur, bauer: achsenRechteck(false), seiten: true, maxLoesungen: 1 },
      { figur: "Quadrat" as Figur, bauer: achsenRechteck(true), seiten: true, maxLoesungen: 1 },
      { figur: "Rechteck" as Figur, bauer: achsenRechteck(false), seiten: true, maxLoesungen: 1 },
      { figur: "Quadrat" as Figur, bauer: achsenRechteck(true), seiten: true, maxLoesungen: 1 },
    ]);
    return f.map((s) => baueRunde(1, n, s, rnd));
  }
  if (stufe === 2) {
    const n = 10;
    const f: RundeSpez[] = mischen(rnd, [
      { figur: "Parallelogramm" as Figur, bauer: parallelogramm, seiten: false, maxLoesungen: 3, minLoesungen: 2 },
      { figur: "Rechteck" as Figur, bauer: schiefesRechteck(false), seiten: false, maxLoesungen: 1 },
      { figur: "Parallelogramm" as Figur, bauer: parallelogramm, seiten: false, maxLoesungen: 3, minLoesungen: 2 },
      { figur: "Rechteck" as Figur, bauer: schiefesRechteck(false), seiten: false, maxLoesungen: 1 },
    ]);
    return f.map((s) => baueRunde(2, n, s, rnd));
  }
  const n = 10;
  return [
    baueRunde(3, n, { figur: "Quadrat", bauer: schiefesRechteck(true), seiten: false, maxLoesungen: 1 }, rnd),
    baueRunde(3, n, { figur: "Raute", bauer: raute, seiten: false, maxLoesungen: 1 }, rnd),
    baueRunde(3, n, { figur: "Drachen", bauer: drachen, seiten: false, maxLoesungen: 3, entfernbar: [1, 3] }, rnd),
    baueRunde(3, n, { figur: "Parallelogramm", bauer: parallelogramm, seiten: false, alle: true, maxLoesungen: 3, minLoesungen: 3 }, rnd),
  ];
}

/** Liegen A, B, C, D in dieser Reihenfolge rund um das Viereck (egal in welcher Drehrichtung)? */
export function inReihenfolge(gegeben: readonly Pt[], d: Pt): boolean {
  const q = viereck([...gegeben, d]);
  if (!q) return false;
  const i = [...gegeben, d].map((p) => q.findIndex((e) => gleich(e, p)));
  const schritt = (i[1] - i[0] + 4) % 4;
  return (schritt === 1 || schritt === 3) && i.every((x, k) => x === (i[0] + k * schritt) % 4);
}

/** Anleitung für die Runde (Aufgabentext) */
export function aufgabeText(r: EckenRunde): string {
  const ziel = GESUCHT[r.figur];
  const allein = `Setze die vierte Ecke D so, dass ${ziel} entsteht.`;
  // Liegt bei einer Lösung D nicht in der Reihenfolge A, B, C, D, sagt der Auftrag das dazu
  const egal = r.loesungen.some((d) => !inReihenfolge(r.gegeben, d)) ? " Die Ecken müssen nicht der Reihe nach liegen." : "";
  return r.verlangt > 1 ? `${allein} Finde alle Möglichkeiten.${egal}` : `${allein}${egal}`;
}
