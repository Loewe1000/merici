// „Schatzkarten-Rallye“ (Kl. 7, Kap. 5 Geometrische Konstruktionen): Hinweise wie „vom Brunnen genauso weit wie von der
// Eiche“ sind geometrische Orte. Das Kind konstruiert sie selbst auf der Karte: Werkzeug wählen (Kreis, Mittelsenkrechte,
// Winkelhalbierende, Gerade) und die passenden Orte antippen, beim Kreis den Radius einstellen. Gegraben wird am Schnitt.
// Gibt es zwei Schnittpunkte, entscheidet eine Flaschenpost („näher an A als an B“).
// Rein rechnerisch, Oberfläche: ui/Schatzkarte.tsx. Test: schatzkarte.test.ts.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export type Pt = [number, number];
export const GITTER = 12;

/** Gerade durch p mit Richtung d; halb = nur der Strahl von p aus in Richtung d */
export type Ort =
  | { typ: "gerade"; p: Pt; d: Pt; halb?: boolean }
  | { typ: "kreis"; m: Pt; r: number };

export type Art = "mittelsenkrechte" | "winkelhalbierende" | "kreis";
export type Werkzeug = Art | "gerade";
export type ObjektId = "eiche" | "brunnen" | "huette";

/** was das Kind gebaut hat */
export type Bau =
  | { werkzeug: "kreis"; m: ObjektId; r: number }
  | { werkzeug: "mittelsenkrechte" | "gerade"; a: ObjektId; b: ObjektId }
  | { werkzeug: "winkelhalbierende" };

export interface Objekt { id: ObjektId; name: string; von: string; an: string; zu: string; pt: Pt }
export interface Hinweis { art: Art; text: string; loesung: Bau }
export interface Wege { q: Pt; d1: Pt; d2: Pt; w: Pt }

export interface SchatzRunde {
  objekte: Objekt[];
  /** Kreuzung zweier Wege (ab Stufe 2 immer auf der Karte), w = Richtung der Winkelhalbierenden */
  wege: Wege | null;
  schatz: Pt;
  hinweise: Hinweis[];
  /** Flaschenpost, falls sich die Orte zweimal auf der Karte schneiden */
  zusatz: { naeher: ObjektId; als: ObjektId; text: string } | null;
}

export const SCHATZ_SPEZ: Record<GegnerStufe, { runden: number; fehler: number; muster: Art[][] }> = {
  1: { runden: 3, fehler: 3, muster: [["mittelsenkrechte", "kreis"], ["kreis", "kreis"], ["mittelsenkrechte", "mittelsenkrechte"]] },
  2: { runden: 3, fehler: 3, muster: [["winkelhalbierende", "kreis"], ["winkelhalbierende", "mittelsenkrechte"], ["kreis", "kreis"]] },
  // nur eine gerade Linie je Karte: so lässt jedes Paar von Hinweisen zwei Stellen offen, erst der dritte entscheidet
  3: { runden: 3, fehler: 4, muster: [["kreis", "kreis", "mittelsenkrechte"], ["kreis", "kreis", "winkelhalbierende"], ["kreis", "kreis", "mittelsenkrechte"]] },
};

/** Münzen: je gehobenem Schatz, und je Linie, die man beim frühen Graben nicht mehr zeichnen musste */
export const SCHATZ_MUENZEN = { schatz: 20, frueh: 30 };

/** Münzen für die vorher gesetzte Fahne: je näher am Schatz (Abstand in Kästchen), desto mehr */
export const fahnenMuenzen = (d: number) => (d <= 0.7 ? 30 : d <= 1.5 ? 20 : d <= 3 ? 10 : 0);

/** Frühes Graben, bevor alle Linien liegen: nur ganz nah am Schatz zählt */
export const fruehTreffer = (r: SchatzRunde, p: Pt) => abstand(p, r.schatz) <= 0.6;

/** Die Hinweisarten aller Runden eines Spiels: jedes Muster der Stufe, Karten und Hinweise gemischt */
export function rundenArten(stufe: GegnerStufe, rnd: () => number): Art[][] {
  return mischenKlein(rnd, SCHATZ_SPEZ[stufe].muster).map((m) => mischenKlein(rnd, m));
}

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
export const abstand = (a: Pt, b: Pt) => norm(diff(a, b));

export function liegtAuf(o: Ort, p: Pt, tol = 0.05): boolean {
  if (o.typ === "kreis") return Math.abs(norm(diff(p, o.m)) - o.r) <= tol;
  const v = diff(p, o.p);
  const weit = Math.abs(v[0] * o.d[1] - v[1] * o.d[0]) / norm(o.d);
  if (weit > tol) return false;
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

export const objekt = (r: SchatzRunde, id: ObjektId) => r.objekte.find((o) => o.id === id)!;

/** der geometrische Ort, den ein Bau auf die Karte legt */
export function ortAus(r: SchatzRunde, b: Bau): Ort {
  if (b.werkzeug === "kreis") return { typ: "kreis", m: objekt(r, b.m).pt, r: b.r };
  if (b.werkzeug === "winkelhalbierende") return { typ: "gerade", p: r.wege!.q, d: r.wege!.w, halb: true };
  const x = objekt(r, b.a).pt, y = objekt(r, b.b).pt;
  if (b.werkzeug === "gerade") return { typ: "gerade", p: x, d: diff(y, x) };
  return { typ: "gerade", p: [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2], d: [-(y[1] - x[1]), y[0] - x[0]] };
}

/** Messschnur: ein Punkt und die Stellen, zu denen von ihm aus gemessen wird */
export interface Messung { p: Pt; zu: { pt: Pt; laenge: number }[] }

export const komma = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace(/,0$|\.0$/, "").replace(".", ",");

function lotfuss(p: Pt, q: Pt, d: Pt): Pt {
  const t = skal(diff(p, q), d) / skal(d, d);
  return [q[0] + Math.max(0, t) * d[0], q[1] + Math.max(0, t) * d[1]];
}

/** Ein Punkt des gebauten Ortes (auf der Karte), an dem man sieht, dass er den Hinweis nicht erfüllt */
function gegenbeispiel(r: SchatzRunde, h: Hinweis, ort: Ort): { m: Messung; werte: number[] } | null {
  const kand: Pt[] = [];
  if (ort.typ === "kreis") for (let i = 0; i < 24; i++) kand.push([ort.m[0] + ort.r * Math.cos((i / 24) * 2 * Math.PI), ort.m[1] + ort.r * Math.sin((i / 24) * 2 * Math.PI)]);
  else { const l = norm(ort.d); for (let t = -12; t <= 12; t += 1) if (!ort.halb || t > 0) kand.push([ort.p[0] + (t * ort.d[0]) / l, ort.p[1] + (t * ort.d[1]) / l]); }
  let best: { m: Messung; werte: number[]; guete: number } | null = null;
  for (const p of kand) {
    if (p[0] < 1 || p[0] > GITTER - 1 || p[1] < 1 || p[1] > GITTER - 1) continue;
    let ziele: Pt[];
    if (h.loesung.werkzeug === "kreis") ziele = [objekt(r, h.loesung.m).pt];
    else if (h.loesung.werkzeug === "winkelhalbierende") ziele = [lotfuss(p, r.wege!.q, r.wege!.d1), lotfuss(p, r.wege!.q, r.wege!.d2)];
    else ziele = [objekt(r, h.loesung.a).pt, objekt(r, h.loesung.b).pt];
    const werte = ziele.map((z) => abstand(p, z));
    if (werte.some((w) => w < 0.8)) continue;
    const guete = h.loesung.werkzeug === "kreis" ? Math.abs(werte[0] - h.loesung.r) : Math.abs(werte[0] - werte[1]);
    if (guete > 0.5 && (!best || guete > best.guete)) best = { m: { p, zu: ziele.map((pt, i) => ({ pt, laenge: werte[i] })) }, werte, guete };
  }
  return best;
}

/** Passt der Bau zum Hinweis? Sonst: warum nicht, und wenn möglich eine Messung als Beweis im Bild */
export function pruefeBau(r: SchatzRunde, i: number, b: Bau): { ok: boolean; text: string; messung?: Messung } {
  const h = r.hinweise[i], l = h.loesung;
  const paarGleich = (x: { a: ObjektId; b: ObjektId }, y: { a: ObjektId; b: ObjektId }) => (x.a === y.a && x.b === y.b) || (x.a === y.b && x.b === y.a);
  if (b.werkzeug === l.werkzeug) {
    if (b.werkzeug === "winkelhalbierende") return { ok: true, text: "Passt: Alle Punkte der Winkelhalbierenden sind von beiden Wegen gleich weit entfernt." };
    if (b.werkzeug === "kreis" && l.werkzeug === "kreis") {
      if (b.m === l.m && b.r === l.r) return { ok: true, text: `Passt: Alle Punkte dieses Kreises sind ${komma(b.r)} Kästchen ${objekt(r, b.m).von} entfernt.` };
      if (b.m !== l.m) return { ok: false, text: `Die Mitte stimmt nicht. Der Hinweis misst ${objekt(r, l.m).von} aus.` };
      return { ok: false, text: `Alle Punkte deines Kreises sind ${komma(b.r)} Kästchen ${objekt(r, b.m).von} entfernt. Der Hinweis verlangt eine andere Entfernung.` };
    }
    if (b.werkzeug === "mittelsenkrechte" && l.werkzeug === "mittelsenkrechte") {
      if (paarGleich(b, l)) return { ok: true, text: `Passt: Jeder Punkt der Mittelsenkrechten ist ${objekt(r, b.a).von} genauso weit wie ${objekt(r, b.b).von}.` };
    }
  }
  const g = gegenbeispiel(r, h, ortAus(r, b));
  if (l.werkzeug === "kreis") {
    return { ok: false, messung: g?.m, text: g ? `Schau auf die Messschnur: Dieser Punkt deiner Linie ist ${komma(g.werte[0])} Kästchen ${objekt(r, l.m).von} entfernt, nicht wie im Hinweis. Welche Figur hat überall denselben Abstand von einem Punkt?` : "Dieser Ort passt nicht zum Hinweis." };
  }
  const namen = l.werkzeug === "winkelhalbierende" ? ["von Weg 1", "von Weg 2"] : [objekt(r, (l as { a: ObjektId }).a).von, objekt(r, (l as { b: ObjektId }).b).von];
  return { ok: false, messung: g?.m, text: g ? `Schau auf die Messschnur: Dieser Punkt deiner Linie ist ${komma(g.werte[0])} Kästchen ${namen[0]} und ${komma(g.werte[1])} Kästchen ${namen[1]} entfernt. Das ist nicht gleich weit.` : "Dieser Ort passt nicht zum Hinweis." };
}

/** Erfüllt der Punkt die Flaschenpost (mit etwas Spielraum beim Tippen)? */
export function pruefeZusatz(r: SchatzRunde, p: Pt): boolean {
  return !r.zusatz || abstand(p, objekt(r, r.zusatz.naeher).pt) < abstand(p, objekt(r, r.zusatz.als).pt);
}

/** Stimmt die Grabung? Der Punkt muss ein Schnittpunkt aller gelegten Orte sein (Abstand höchstens `tol` Kästchen). */
export function pruefeGrabung(gelegt: Ort[], p: Pt, tol = 0.6): boolean {
  return schnittpunkteAufKarte(gelegt).some((c) => norm(diff(c, p)) <= tol);
}

// ---------------------------------------------------------------------------------------------------------------
// Runden

const NAMEN: { id: ObjektId; name: string; von: string; an: string; zu: string }[] = [
  { id: "eiche", name: "Eiche", von: "von der Eiche", an: "an der Eiche", zu: "zur Eiche" },
  { id: "brunnen", name: "Brunnen", von: "vom Brunnen", an: "am Brunnen", zu: "zum Brunnen" },
  { id: "huette", name: "Hütte", von: "von der Hütte", an: "an der Hütte", zu: "zur Hütte" },
];

const gross = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Die Hinweise sind absichtlich verschieden formuliert, damit kein Stichwort das Werkzeug verrät */
const SATZ_GLEICH: ((a: Objekt, b: Objekt) => string)[] = [
  (a, b) => `Der Schatz ist ${a.von} genauso weit entfernt wie ${b.von}.`,
  (a, b) => `Zwei Piraten starten ${a.an} und ${b.an}. Beide laufen geradeaus, gleich schnell, und sind gleichzeitig beim Schatz.`,
  (a, b) => `Vom Schatz aus ist der Weg ${a.zu} nicht länger und nicht kürzer als der Weg ${b.zu}.`,
];
const SATZ_WEGE = [
  "Der Schatz ist von Weg 1 genauso weit weg wie von Weg 2 und liegt zwischen ihnen.",
  "Zwischen den beiden Wegen vergraben. Keiner der Wege ist näher als der andere.",
  "Ein Pirat läuft vom Schatz auf kürzestem Weg zu Weg 1 oder zu Weg 2. Beides dauert gleich lang. Er bleibt dabei zwischen den Wegen.",
];
const SATZ_ABSTAND: ((c: Objekt, r: number) => string)[] = [
  (c, r) => `Der Schatz ist genau ${r} Kästchen ${c.von} entfernt.`,
  (c, r) => `Ein ${r} Kästchen langes Seil, ${c.an} festgebunden, reicht straff genau bis zum Schatz.`,
  (c, r) => `${gross(c.von)} aus sind es Luftlinie ${r} Kästchen bis zum Schatz.`,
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

const imGitter = (p: Pt, rand = 1) => p[0] >= rand && p[0] <= GITTER - rand && p[1] >= rand && p[1] <= GITTER - rand;
const nahe = (a: Pt, b: Pt, weit: number) => norm(diff(a, b)) < weit;

const aufKarte = (a: Ort, b: Ort) => schnittpunkte(a, b).filter((c) => c[0] >= 0 && c[0] <= GITTER && c[1] >= 0 && c[1] <= GITTER);

/** Braucht man wirklich jeden der drei Hinweise? Jedes Paar muss eine zweite Stelle offen lassen, die erst der dritte ausschließt. */
export function jederNoetig(orte: Ort[], schatz: Pt): boolean {
  return orte.every((dritter, k) => {
    const [a, b] = orte.filter((_, i) => i !== k);
    return aufKarte(a, b).some((c) => !nahe(c, schatz, 1.5) && !liegtAuf(dritter, c, 0.6));
  });
}

export function erzeugeSchatzRunde(stufe: GegnerStufe, rnd: () => number, arten: Art[] = rundenArten(stufe, rnd)[0]): SchatzRunde {
  const kreise = arten.filter((a) => a === "kreis").length;
  const senk = arten.filter((a) => a === "mittelsenkrechte").length;
  for (let versuch = 0; versuch < 20000; versuch++) {
    const P: Pt = [ganz(rnd, 3, 9), ganz(rnd, 3, 9)];
    const sp = (v: Pt): Pt => [P[0] + v[0], P[1] + v[1]];
    let v: [Pt, Pt, Pt];
    let r0 = 0, r2 = 0;
    if (senk === 2) {
      // alle drei Orte gleich weit vom Schatz
      const grp = waehle(rnd, GLEICH.filter((g) => g.length >= 3));
      const [a, b, c] = mischenKlein(rnd, grp);
      v = [a, b, c];
    } else {
      // Orte für Kreise brauchen eine ganze Entfernung, Orte für die Mittelsenkrechte zweimal dieselbe
      const k2 = waehle(rnd, GANZ);
      let v0: Pt, v1: Pt;
      if (kreise === 2) {
        const k0 = waehle(rnd, GANZ);
        v0 = k0.v; r0 = k0.d;
        v1 = waehle(rnd, GANZ.filter((g) => g.v !== k0.v && (senk === 0 || g.d === k0.d))).v;
      } else {
        const grp = waehle(rnd, GLEICH);
        v0 = waehle(rnd, grp);
        v1 = waehle(rnd, grp.filter((x) => x !== v0));
      }
      v = [v0, v1, k2.v]; r2 = k2.d;
    }
    const pts = v.map(sp);
    if (!pts.every((p) => imGitter(p)) || pts.some((p) => nahe(p, P, 2))) continue;
    if (nahe(pts[0], pts[1], 2.5) || nahe(pts[0], pts[2], 2.5) || nahe(pts[1], pts[2], 2.5)) continue;
    // Wege (ab Stufe 2 immer zu sehen, auch wenn kein Hinweis sie braucht)
    let wege: Wege | null = null;
    if (stufe >= 2) {
      const wp = waehle(rnd, WEGE);
      const k = ganz(rnd, 2, 5);
      const q: Pt = [P[0] - k * wp.w[0], P[1] - k * wp.w[1]];
      if (!imGitter(q, 0) || pts.some((p) => nahe(p, q, 1.5))) continue;
      wege = { q, d1: wp.d1, d2: wp.d2, w: wp.w };
    }

    const objekte: Objekt[] = mischenKlein(rnd, NAMEN).map((n, i) => ({ ...n, pt: pts[i] }));
    const [A, B, C] = objekte;
    let nKreis = 0, nSenk = 0;
    const hinweise: Hinweis[] = arten.map((art): Hinweis => {
      if (art === "mittelsenkrechte") {
        const [x, y] = nSenk++ === 0 ? [A, B] : [B, C];
        return { art, text: waehle(rnd, SATZ_GLEICH)(x, y), loesung: { werkzeug: "mittelsenkrechte", a: x.id, b: y.id } };
      }
      if (art === "winkelhalbierende") return { art, text: waehle(rnd, SATZ_WEGE), loesung: { werkzeug: "winkelhalbierende" } };
      const erster = nKreis++ === 0;
      const m = erster ? C : A, r = erster ? r2 : r0;
      const text = stufe === 3 && erster
        ? `Der Schatz liegt auf einem Kreis um ${m.id === "brunnen" ? "den" : "die"} ${m.name} mit dem Durchmesser ${2 * r} Kästchen.`
        : waehle(rnd, SATZ_ABSTAND)(m, r);
      return { art, text, loesung: { werkzeug: "kreis", m: m.id, r } };
    });
    const runde: SchatzRunde = { objekte, wege, schatz: P, hinweise, zusatz: null };
    const orte = hinweise.map((h) => ortAus(runde, h.loesung));
    if (!orte.every((o) => liegtAuf(o, P, 0.05))) continue;
    // zwei Hinweise dürfen nicht dieselbe Linie ergeben
    const linien = orte.filter((o) => o.typ === "gerade");
    if (linien.length === 2 && Math.abs(linien[0].d[0] * linien[1].d[1] - linien[0].d[1] * linien[1].d[0]) < 1e-9) continue;
    const sc = schnittpunkteAufKarte(orte);
    if (sc.length === 0 || !sc.some((c) => nahe(c, P, 0.05))) continue;
    if (sc.some((c, i) => sc.slice(i + 1).some((d) => nahe(c, d, 1.5)))) continue;
    if (orte.length === 3 && (sc.length !== 1 || !jederNoetig(orte, P))) continue;
    const andere = sc.filter((c) => !nahe(c, P, 0.05));
    // zwei Kreise: immer zwei Stellen, die Flaschenpost entscheidet
    if (orte.length === 2 && kreise === 2 && !andere.length) continue;
    if (andere.length) {
      const paare = mischenKlein(rnd, objekte.flatMap((x) => objekte.filter((y) => y !== x).map((y) => [x, y] as const)));
      const paar = paare.find(([x, y]) => abstand(P, x.pt) + 1.2 < abstand(P, y.pt) && andere.every((c) => abstand(c, x.pt) > abstand(c, y.pt) + 1.2));
      if (!paar) continue;
      runde.zusatz = { naeher: paar[0].id, als: paar[1].id, text: `Er liegt näher ${paar[0].an} als ${paar[1].an}.` };
    }
    return runde;
  }
  throw new Error("Keine passende Schatzkarte gefunden");
}

/** Auf welchen der gelegten Orte liegt der Punkt (Abstand höchstens tol)? Für die Rückmeldung bei falscher Grabung. */
export function aufOrten(gelegt: Ort[], p: Pt, tol = 0.6): boolean[] {
  return gelegt.map((o) => liegtAuf(o, p, tol));
}

/** Schnittpunkte der ersten beiden gelegten Orte, die auf der Karte liegen und auch auf allen weiteren Orten */
export function schnittpunkteAufKarte(gelegt: Ort[]): Pt[] {
  if (gelegt.length < 2) return [];
  return schnittpunkte(gelegt[0], gelegt[1]).filter((c) => c[0] >= 0 && c[0] <= GITTER && c[1] >= 0 && c[1] <= GITTER && gelegt.slice(2).every((o) => liegtAuf(o, c, 0.2)));
}
