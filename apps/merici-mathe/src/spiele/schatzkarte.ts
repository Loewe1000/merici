// „Schatzkarte-Rallye“ (Kl. 7, Kap. 5 Geometrische Konstruktionen): Hinweise wie „gleich weit von der Eiche und vom
// Brunnen“ sind geometrische Orte. Das Kind wählt zu jedem Hinweis den passenden Ort (Mittelsenkrechte, Winkelhalbierende,
// Kreis), legt ihn auf die Karte und gräbt am Schnittpunkt. Rein rechnerisch, Oberfläche: ui/Schatzkarte.tsx.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export type Pt = [number, number];
export const GITTER = 12;

/** Gerade durch p mit Richtung d; halb = nur der Strahl von p aus in Richtung d */
export type Ort =
  | { typ: "gerade"; p: Pt; d: Pt; halb?: boolean }
  | { typ: "kreis"; m: Pt; r: number };

export type Art = "mittelsenkrechte" | "winkelhalbierende" | "kreis";

export interface Objekt { id: string; name: string; von: string; pt: Pt }
export interface Option { text: string; ort: Ort; richtig: boolean; /** was der gewählte Ort ist (für die Rückmeldung bei falscher Wahl) */ ist: string }
export interface Hinweis { art: Art; text: string; optionen: Option[] }

export interface SchatzRunde {
  objekte: Objekt[];
  /** Kreuzung der Wege und die Richtungen der beiden Wege (Strahlen), falls ein Hinweis die Wege braucht */
  wege: { q: Pt; d1: Pt; d2: Pt } | null;
  schatz: Pt;
  hinweise: Hinweis[];
}

export const SCHATZ_SPEZ: Record<GegnerStufe, { runden: number; fehler: number; arten: (rnd: () => number) => Art[] }> = {
  1: { runden: 3, fehler: 3, arten: () => ["mittelsenkrechte", "kreis"] },
  2: { runden: 3, fehler: 3, arten: (rnd) => (rnd() < 0.5 ? ["winkelhalbierende", "kreis"] : ["mittelsenkrechte", "winkelhalbierende"]) },
  3: { runden: 3, fehler: 4, arten: (rnd) => mischenKlein(rnd, ["mittelsenkrechte", "winkelhalbierende", "kreis"] as Art[]) },
};

function mischenKlein<T>(rnd: () => number, xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const ganz = (rnd: () => number, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const waehle = <T,>(rnd: () => number, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

// ---------------------------------------------------------------------------------------------------------------
// Geometrie

const skal = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
const diff = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const norm = (a: Pt) => Math.hypot(a[0], a[1]);

export function liegtAuf(o: Ort, p: Pt, tol = 0.05): boolean {
  if (o.typ === "kreis") return Math.abs(norm(diff(p, o.m)) - o.r) <= tol;
  const v = diff(p, o.p);
  const abstand = Math.abs(v[0] * o.d[1] - v[1] * o.d[0]) / norm(o.d);
  if (abstand > tol) return false;
  return !o.halb || skal(v, o.d) / norm(o.d) >= -tol;
}

/** Schnittpunkte zweier Orte (Strahlen werden beachtet) */
export function schnittpunkte(a: Ort, b: Ort): Pt[] {
  let kand: Pt[] = [];
  if (a.typ === "gerade" && b.typ === "gerade") {
    const det = a.d[0] * b.d[1] - a.d[1] * b.d[0];
    if (Math.abs(det) < 1e-9) return [];
    const w = diff(b.p, a.p);
    const t = (w[0] * b.d[1] - w[1] * b.d[0]) / det;
    kand = [[a.p[0] + t * a.d[0], a.p[1] + t * a.d[1]]];
  } else if (a.typ === "kreis" && b.typ === "kreis") {
    const d = norm(diff(b.m, a.m));
    if (d < 1e-9 || d > a.r + b.r || d < Math.abs(a.r - b.r)) return [];
    const x = (d * d + a.r * a.r - b.r * b.r) / (2 * d);
    const h = Math.sqrt(Math.max(0, a.r * a.r - x * x));
    const ex: Pt = [(b.m[0] - a.m[0]) / d, (b.m[1] - a.m[1]) / d];
    kand = [[a.m[0] + x * ex[0] - h * ex[1], a.m[1] + x * ex[1] + h * ex[0]], [a.m[0] + x * ex[0] + h * ex[1], a.m[1] + x * ex[1] - h * ex[0]]];
  } else {
    const g = (a.typ === "gerade" ? a : b) as Extract<Ort, { typ: "gerade" }>;
    const k = (a.typ === "kreis" ? a : b) as Extract<Ort, { typ: "kreis" }>;
    const dn = norm(g.d), u: Pt = [g.d[0] / dn, g.d[1] / dn];
    const w = diff(g.p, k.m);
    const bb = skal(w, u), cc = skal(w, w) - k.r * k.r;
    const disk = bb * bb - cc;
    if (disk < -1e-9) return [];
    const s = Math.sqrt(Math.max(0, disk));
    kand = [-bb - s, -bb + s].map((t) => [g.p[0] + t * u[0], g.p[1] + t * u[1]] as Pt);
  }
  return kand.filter((p) => liegtAuf(a, p, 1e-6) && liegtAuf(b, p, 1e-6));
}

/** Stimmt die Grabung? Der Punkt muss ein Schnittpunkt aller gelegten Orte sein (Abstand höchstens `tol` Kästchen). */
export function pruefeGrabung(gelegt: Ort[], p: Pt, tol = 0.7): boolean {
  if (gelegt.length < 2) return false;
  const kand = schnittpunkte(gelegt[0], gelegt[1]).filter((c) => gelegt.slice(2).every((o) => liegtAuf(o, c, 0.2)));
  return kand.some((c) => norm(diff(c, p)) <= tol);
}

// ---------------------------------------------------------------------------------------------------------------
// Runden

const NAMEN: { id: string; name: string; von: string }[] = [
  { id: "eiche", name: "Eiche", von: "von der Eiche" },
  { id: "brunnen", name: "Brunnen", von: "vom Brunnen" },
  { id: "huette", name: "Hütte", von: "von der Hütte" },
];

/** Vektoren (dx|dy) mit gleicher Länge: Mittelsenkrechte-Paare */
const GLEICH: Pt[][] = (() => {
  const m = new Map<number, Pt[]>();
  for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) {
    const n = x * x + y * y;
    if (n < 9 || n > 50) continue;
    if (!m.has(n)) m.set(n, []);
    m.get(n)!.push([x, y]);
  }
  return [...m.values()].filter((g) => g.length >= 2);
})();

/** Vektoren mit ganzzahliger Länge */
const GANZ: { v: Pt; d: number }[] = [[3, 4], [4, 3], [5, 0], [0, 5], [3, 0], [0, 3], [4, 0], [0, 4], [6, 0], [0, 6]].flatMap(([x, y]) =>
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sy]) => ({ v: [x * sx, y * sy] as Pt, d: Math.hypot(x, y) })));

/** Wegpaare: Richtungen zweier Wege, ihre Winkelhalbierende (Schrittvektor), Winkel unter 180° */
const WEGE: { d1: Pt; d2: Pt; w: Pt }[] = (() => {
  const basis: { d1: Pt; d2: Pt; w: Pt }[] = [
    { d1: [3, 4], d2: [3, -4], w: [1, 0] },
    { d1: [4, 3], d2: [4, -3], w: [1, 0] },
    { d1: [3, 4], d2: [4, 3], w: [1, 1] },
    { d1: [5, 12], d2: [12, 5], w: [1, 1] },
  ];
  const sym: ((p: Pt) => Pt)[] = [(p) => p, (p) => [-p[1], p[0]], (p) => [-p[0], -p[1]], (p) => [p[1], -p[0]], (p) => [p[0], -p[1]], (p) => [-p[0], p[1]], (p) => [p[1], p[0]], (p) => [-p[1], -p[0]]];
  return basis.flatMap((b) => sym.map((f) => ({ d1: f(b.d1), d2: f(b.d2), w: f(b.w) })));
})();

const strahlRichtung = (d: Pt, w: Pt): Pt => (d[0] * w[0] + d[1] * w[1] < 0 ? [-d[0], -d[1]] : d);
const imGitter = (p: Pt, rand = 1) => p[0] >= rand && p[0] <= GITTER - rand && p[1] >= rand && p[1] <= GITTER - rand;
const nahe = (a: Pt, b: Pt, abstand: number) => norm(diff(a, b)) < abstand;

export function erzeugeSchatzRunde(stufe: GegnerStufe, rnd: () => number): SchatzRunde {
  const arten = SCHATZ_SPEZ[stufe].arten(rnd);
  for (let versuch = 0; versuch < 4000; versuch++) {
    const P: Pt = [ganz(rnd, 3, 9), ganz(rnd, 3, 9)];
    const sp = (v: Pt, s = 1): Pt => [P[0] + s * v[0], P[1] + s * v[1]];
    // zwei Objekte gleich weit von P
    const grp = waehle(rnd, GLEICH);
    const v1 = waehle(rnd, grp);
    const v2 = waehle(rnd, grp.filter((v) => v !== v1));
    const o1 = sp(v1), o2 = sp(v2);
    const kr = waehle(rnd, GANZ);
    const o3 = sp(kr.v);
    const pts = [o1, o2, o3];
    if (!pts.every((p) => imGitter(p)) || pts.some((p) => nahe(p, P, 2))) continue;
    if (nahe(o1, o2, 2) || nahe(o1, o3, 2) || nahe(o2, o3, 2)) continue;
    // Wege
    const wp = waehle(rnd, WEGE);
    const k = ganz(rnd, 2, 5);
    const q: Pt = [P[0] - k * wp.w[0], P[1] - k * wp.w[1]];
    const brauchtWege = arten.includes("winkelhalbierende");
    if (brauchtWege && (!imGitter(q, 0) || nahe(q, o1, 1.5) || nahe(q, o2, 1.5) || nahe(q, o3, 1.5))) continue;

    const mischen = mischenKlein(rnd, NAMEN);
    const objekte: Objekt[] = mischen.map((n, i) => ({ ...n, pt: pts[i] }));
    const [A, B, C] = objekte;

    const msenk = (x: Objekt, y: Objekt): Ort => ({ typ: "gerade", p: [(x.pt[0] + y.pt[0]) / 2, (x.pt[1] + y.pt[1]) / 2], d: [-(y.pt[1] - x.pt[1]), y.pt[0] - x.pt[0]] });
    const hinweise: Hinweis[] = arten.map((art): Hinweis => {
      if (art === "mittelsenkrechte") {
        // Alle vier Möglichkeiten nennen dieselben zwei Orte: entscheidend ist, welche Linie „gleich weit“ bedeutet.
        const paar = `${A.name} und ${B.name}`;
        const zwischen = msenk(A, B) as Extract<Ort, { typ: "gerade" }>;
        const optionen: Option[] = [
          { text: `Mittelsenkrechte der Strecke ${A.name}–${B.name}`, ort: zwischen, richtig: true, ist: `die Mittelsenkrechte von ${paar}. Ihre Punkte sind gleich weit von ${paar}` },
          { text: `Gerade durch ${paar}`, ort: { typ: "gerade", p: A.pt, d: diff(B.pt, A.pt) }, richtig: false, ist: `die Gerade durch ${paar}. Sie verbindet die beiden Orte, sie steht nicht senkrecht auf der Strecke` },
          { text: `Kreis mit der Strecke ${A.name}–${B.name} als Durchmesser`, ort: { typ: "kreis", m: zwischen.p, r: norm(diff(B.pt, A.pt)) / 2 }, richtig: false, ist: `der Kreis über der Strecke. Nur seine Mitte ist sicher gleich weit von ${paar} entfernt` },
          { text: `Kreis um ${A.name} durch ${B.name}`, ort: { typ: "kreis", m: A.pt, r: norm(diff(B.pt, A.pt)) }, richtig: false, ist: `der Kreis um ${A.name} durch ${B.name}. Seine Punkte sind gleich weit von ${A.name}, der Abstand zum anderen Ort ändert sich` },
        ];
        return { art, text: `Der Schatz ist gleich weit ${A.von} und ${B.von} entfernt.`, optionen };
      }
      if (art === "winkelhalbierende") {
        const senk = (d: Pt): Pt => [-d[1], d[0]];
        const opts: Option[] = [
          { text: "Winkelhalbierende des Winkels zwischen den Wegen", ort: { typ: "gerade", p: q, d: wp.w, halb: true }, richtig: true, ist: "die Winkelhalbierende" },
          { text: "Senkrechte zu Weg 1 durch die Kreuzung", ort: { typ: "gerade", p: q, d: strahlRichtung(senk(wp.d1), wp.w), halb: true }, richtig: false, ist: "die Senkrechte zu Weg 1, sie teilt den Winkel nicht" },
          { text: "Senkrechte zu Weg 2 durch die Kreuzung", ort: { typ: "gerade", p: q, d: strahlRichtung(senk(wp.d2), wp.w), halb: true }, richtig: false, ist: "die Senkrechte zu Weg 2, sie teilt den Winkel nicht" },
          { text: "Winkelhalbierende des Nebenwinkels", ort: { typ: "gerade", p: q, d: senk(wp.w), halb: true }, richtig: false, ist: "die Winkelhalbierende des Nebenwinkels. Sie liegt außerhalb des Winkels zwischen den Wegen" },
        ];
        return { art, text: "Der Schatz ist gleich weit von beiden Wegen und liegt zwischen ihnen.", optionen: opts };
      }
      // Kreis: Radius, Durchmesser und zwei Geraden mit „genau r Kästchen“ bei einem Punkt
      const r = kr.d;
      const kreis = (radius: number, text: string, richtig: boolean): Option => ({ text, ort: { typ: "kreis", m: C.pt, r: radius }, richtig, ist: `der Kreis um ${C.name} mit Radius ${String(radius).replace(".", ",")}. Alle seine Punkte sind ${String(radius).replace(".", ",")} Kästchen von ${C.name} entfernt` });
      // die Geraden liegen auf der Seite, auf der der Schatz nicht liegt
      const dy = P[1] > C.pt[1] ? -r : r, dx = P[0] > C.pt[0] ? -r : r;
      return { art, text: `Der Schatz ist genau ${r} Kästchen ${C.von} entfernt.`, optionen: [
        kreis(r, `Kreis um ${C.name} mit Radius ${r}`, true),
        kreis(r / 2, `Kreis um ${C.name} mit Durchmesser ${r}`, false),
        { text: `Waagerechte Gerade ${r} Kästchen ${dy < 0 ? "unter" : "über"} ${C.name}`, ort: { typ: "gerade", p: [C.pt[0], C.pt[1] + dy], d: [1, 0] }, richtig: false, ist: `eine Gerade. Nur ein Punkt auf ihr ist genau ${r} Kästchen von ${C.name} entfernt` },
        { text: `Senkrechte Gerade ${r} Kästchen ${dx < 0 ? "links" : "rechts"} von ${C.name}`, ort: { typ: "gerade", p: [C.pt[0] + dx, C.pt[1]], d: [0, 1] }, richtig: false, ist: `eine Gerade. Nur ein Punkt auf ihr ist genau ${r} Kästchen von ${C.name} entfernt` },
      ] };
    });

    // Prüfung: jede falsche Option verfehlt den Schatz, die richtigen gehen durch ihn
    let gut = true;
    for (const h of hinweise) for (const o of h.optionen) {
      if (liegtAuf(o.ort, P, 0.05) !== o.richtig) gut = false;
    }
    if (!gut) continue;
    // Schnittpunkte der ersten beiden Orte: mindestens 1,5 Kästchen auseinander, sonst wäre die Grabung zu ungenau
    const richtige = hinweise.map((h) => h.optionen.find((o) => o.richtig)!.ort);
    const sc = schnittpunkte(richtige[0], richtige[1]);
    if (sc.length === 0 || sc.some((c, i) => sc.slice(i + 1).some((d) => nahe(c, d, 1.5)))) continue;
    if (sc.some((c) => !imGitter(c, 0))) {
      // ein Schnittpunkt außerhalb der Karte ist harmlos, aber der Schatz muss auf der Karte liegen
      if (!imGitter(P, 0)) continue;
    }
    for (const h of hinweise) h.optionen = mischenKlein(rnd, h.optionen);
    return { objekte, wege: brauchtWege ? { q, d1: wp.d1, d2: wp.d2 } : null, schatz: P, hinweise };
  }
  throw new Error("Keine passende Schatzkarte gefunden");
}

/** Auf welchen der gelegten Orte liegt der Punkt (Abstand höchstens tol)? Für die Rückmeldung bei falscher Grabung. */
export function aufOrten(gelegt: Ort[], p: Pt, tol = 0.7): boolean[] {
  return gelegt.map((o) => liegtAuf(o, p, tol));
}

/** Schnittpunkte der ersten beiden gelegten Orte, die auf der Karte liegen und auch auf allen weiteren Orten */
export function schnittpunkteAufKarte(gelegt: Ort[]): Pt[] {
  if (gelegt.length < 2) return [];
  return schnittpunkte(gelegt[0], gelegt[1]).filter((c) => c[0] >= 0 && c[0] <= GITTER && c[1] >= 0 && c[1] <= GITTER && gelegt.slice(2).every((o) => liegtAuf(o, c, 0.2)));
}
