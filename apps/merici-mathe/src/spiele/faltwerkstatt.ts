// Faltwerkstatt (Kl. 5 · 3 Grundbegriffe der Geometrie, Körpernetze): Regeln ohne React und ohne three.js.
// Ein Netz wird aus dem Körper selbst aufgeklappt (Spannbaum über die Flächen), dadurch stimmt es immer. Dieselbe Rechnung
// faltet es wieder zu (falte), prüft, ob sich der Körper schließt, und liefert, welche Flächen, Ecken und Kanten sich treffen.
// Netzkoordinaten [u, v]: u nach rechts, v nach unten; im Raum (u, 0, v), gefaltet wird nach oben (y).
// Oberfläche: ui/faltwerkstatt/.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export type P2 = [number, number];
export type P3 = [number, number, number];
export type Form = "rechteck" | "grund" | "seite" | "dreieck";
export type Koerper = "wuerfel" | "quader" | "pyramide" | "prisma";
export type Stufe = 1 | 2 | 3;

export interface Flaeche {
  pts: P2[];
  form: Form;
  /** Fläche, an der diese hängt (−1 = liegt fest auf dem Tisch) */
  eltern: number;
  /** Faltkante (gemeinsame Kante mit der Elternfläche) */
  kante: [P2, P2] | null;
  /** Faltwinkel vom flachen Netz bis zum Körper (Bogenmaß) */
  winkel: number;
}
export interface Netz {
  koerper: Koerper;
  flaechen: Flaeche[];
  /** Figur, die nicht zugeht oder noch unfertig ist: so hinge die letzte Fläche richtig (dort bleibt sonst das Loch) */
  loch?: Flaeche;
}

export const RUNDEN = 6;
export const FEHLER = 2;

/** bauen: eine Fläche fehlt, repariere: eine Fläche hängt falsch. Beide Male wählt das Kind den Platz. */
export type Art = "netz" | "flaeche" | "ecke" | "kante" | "bauen" | "repariere" | "frei";
export interface Aufgabe {
  art: Art;
  netz: Netz;
  /** art "netz": ist es ein Netz? */
  istNetz: boolean;
  /** markierte Fläche (flaeche), Ecke (ecke) oder Kante (kante), als Nummer */
  marke: number;
  /** richtige Antworten als Nummern (Flächen, Ecken, Kanten oder Plätze) */
  richtig: number[];
  /** art "bauen"/"repariere": mögliche Plätze für die Fläche */
  plaetze?: Flaeche[];
}

type Rnd = () => number;
const wahl = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
function mische<T>(rnd: Rnd, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// --- Vektoren ---------------------------------------------------------------
const minus = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a: P3, b: P3): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mal = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k];
const skalar = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kreuz = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const einheit = (a: P3): P3 => mal(a, 1 / (Math.hypot(...a) || 1));
const mitte3 = (ps: P3[]): P3 => mal(ps.reduce(plus, [0, 0, 0] as P3), 1 / ps.length);
export const mitte = (ps: P2[]): P2 => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length];
const abstand = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const gleich2 = (a: P2, b: P2) => abstand(a, b) < 1e-6;
const rund = (x: number) => Math.round(x * 1000) / 1000 + 0;
const k3 = (p: P3) => p.map(rund).join(",");

// --- Körper -----------------------------------------------------------------
interface Vielflach { ecken: P3[]; flaechen: { ids: number[]; form: Form }[] }

function quaderForm(a: number, b: number, c: number): Vielflach {
  const ecken: P3[] = [];
  for (let i = 0; i < 8; i++) ecken.push([i & 1 ? a : 0, i & 2 ? b : 0, i & 4 ? c : 0]);
  const f = (ids: number[]) => ({ ids, form: "rechteck" as Form });
  return { ecken, flaechen: [f([0, 1, 3, 2]), f([4, 5, 7, 6]), f([0, 1, 5, 4]), f([2, 3, 7, 6]), f([0, 2, 6, 4]), f([1, 3, 7, 5])] };
}
function pyramidenForm(s: number, h: number): Vielflach {
  const ecken: P3[] = [[0, 0, 0], [s, 0, 0], [s, 0, s], [0, 0, s], [s / 2, h, s / 2]];
  return { ecken, flaechen: [{ ids: [0, 1, 2, 3], form: "grund" }, ...[0, 1, 2, 3].map((i) => ({ ids: [i, (i + 1) % 4, 4], form: "seite" as Form }))] };
}
function prismaForm(s: number, l: number): Vielflach {
  const h = (s * Math.sqrt(3)) / 2;
  const ecken: P3[] = [[0, 0, 0], [s, 0, 0], [s / 2, h, 0], [0, 0, l], [s, 0, l], [s / 2, h, l]];
  return {
    ecken,
    flaechen: [
      { ids: [0, 1, 2], form: "dreieck" }, { ids: [3, 4, 5], form: "dreieck" },
      { ids: [0, 1, 4, 3], form: "rechteck" }, { ids: [1, 2, 5, 4], form: "rechteck" }, { ids: [2, 0, 3, 5], form: "rechteck" },
    ],
  };
}

/** Flächen mit Außennormale und gegen den Uhrzeigersinn (von außen gesehen) sortiert, dazu ihre 2D-Form */
function vermessen(v: Vielflach) {
  const zentrum = mitte3(v.ecken);
  return v.flaechen.map((f) => {
    let ids = f.ids;
    const pts = ids.map((i) => v.ecken[i]);
    let n = einheit(kreuz(minus(pts[1], pts[0]), minus(pts[2], pts[0])));
    if (skalar(n, minus(mitte3(pts), zentrum)) < 0) { n = mal(n, -1); ids = [...ids].reverse(); }
    const o = v.ecken[ids[0]];
    const e1 = einheit(minus(v.ecken[ids[1]], o)), e2 = kreuz(n, e1);
    const flach = ids.map((i) => { const d = minus(v.ecken[i], o); return [skalar(d, e1), skalar(d, e2)] as P2; });
    return { ids, n, flach, form: f.form };
  });
}

/** starre Bewegung in der Ebene, die a→x und b→y abbildet */
function starr(a: P2, b: P2, x: P2, y: P2): (p: P2) => P2 {
  const w = Math.atan2(y[1] - x[1], y[0] - x[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
  const c = Math.cos(w), s = Math.sin(w);
  return (p) => [x[0] + c * (p[0] - a[0]) - s * (p[1] - a[1]), x[1] + s * (p[0] - a[0]) + c * (p[1] - a[1])];
}

/** überlappen sich zwei konvexe Vielecke mit Fläche? (Berühren zählt nicht) */
function ueberlappt(a: P2[], b: P2[]): boolean {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const n: P2 = [p[1] - q[1], q[0] - p[0]];
      const l = Math.hypot(...n) || 1;
      const lauf = (ps: P2[]) => ps.map((r) => (r[0] * n[0] + r[1] * n[1]) / l);
      const A = lauf(a), B = lauf(b);
      if (Math.max(...A) <= Math.min(...B) + 1e-4 || Math.max(...B) <= Math.min(...A) + 1e-4) return false;
    }
  }
  return true;
}

export const kantenVon = (f: Flaeche): [P2, P2][] => f.pts.map((p, i) => [p, f.pts[(i + 1) % f.pts.length]]);
const selbe = (a: [P2, P2], b: [P2, P2]) => (gleich2(a[0], b[0]) && gleich2(a[1], b[1])) || (gleich2(a[0], b[1]) && gleich2(a[1], b[0]));

/** liegt sauber flach: nichts übereinander, gemeinsame Kanten sind immer Faltkanten */
function sauber(fl: Flaeche[]): boolean {
  for (let i = 0; i < fl.length; i++) {
    for (let j = i + 1; j < fl.length; j++) {
      if (ueberlappt(fl[i].pts, fl[j].pts)) return false;
      const gemeinsam = kantenVon(fl[i]).some((a) => kantenVon(fl[j]).some((b) => selbe(a, b)));
      if (gemeinsam && fl[j].eltern !== i && fl[i].eltern !== j) return false;
    }
  }
  return true;
}

/** Netz aus dem Körper: zufälliger Spannbaum über die Flächen; null, wenn sich beim Ausklappen etwas überdeckt */
function klappeAuf(v: Vielflach, koerper: Koerper, rnd: Rnd): Netz | null {
  const fs = vermessen(v);
  const wurzel = Math.floor(rnd() * fs.length);
  const fl: Flaeche[] = [{ pts: fs[wurzel].flach, form: fs[wurzel].form, eltern: -1, kante: null, winkel: 0 }];
  const drin = [wurzel];
  while (drin.length < fs.length) {
    const rand: { e: number; neu: number; ids: [number, number] }[] = [];
    drin.forEach((orig, e) => {
      fs.forEach((g, neu) => {
        if (drin.includes(neu)) return;
        const gemeinsam = fs[orig].ids.filter((i) => g.ids.includes(i));
        if (gemeinsam.length === 2) rand.push({ e, neu, ids: gemeinsam as [number, number] });
      });
    });
    const k = wahl(rnd, rand);
    const eltern = fs[drin[k.e]], kind = fs[k.neu];
    const x = fl[k.e].pts[eltern.ids.indexOf(k.ids[0])], y = fl[k.e].pts[eltern.ids.indexOf(k.ids[1])];
    const t = starr(kind.flach[kind.ids.indexOf(k.ids[0])], kind.flach[kind.ids.indexOf(k.ids[1])], x, y);
    const winkel = Math.acos(Math.max(-1, Math.min(1, skalar(eltern.n, kind.n))));
    fl.push({ pts: kind.flach.map(t), form: kind.form, eltern: k.e, kante: [x, y], winkel });
    drin.push(k.neu);
  }
  return sauber(fl) ? { koerper, flaechen: fl } : null;
}

// --- Falten -----------------------------------------------------------------
type Abb = (p: P3) => P3;

/** Drehung um die Achse durch a mit Richtung d um den Winkel w */
function drehung(a: P3, d: P3, w: number): Abb {
  const c = Math.cos(w), s = Math.sin(w);
  return (p) => {
    const r = minus(p, a);
    return plus(a, plus(plus(mal(r, c), mal(kreuz(d, r), s)), mal(d, skalar(d, r) * (1 - c))));
  };
}

/** Lage jeder Fläche beim Faltstand t (0 flach, 1 Körper): Abbildung von Netzraum (u, y, v) in den Raum */
export function falte(netz: Netz, t: number): Abb[] {
  const fl = netz.flaechen;
  const abb: (Abb | undefined)[] = [];
  const lage = (i: number): Abb => {
    const da = abb[i];
    if (da) return da;
    const f = fl[i];
    if (f.eltern < 0 || !f.kante) return (abb[i] = (p) => p);
    const eltern = lage(f.eltern);
    const a: P3 = [f.kante[0][0], 0, f.kante[0][1]];
    const d = einheit([f.kante[1][0] - f.kante[0][0], 0, f.kante[1][1] - f.kante[0][1]]);
    const m = mitte(f.pts);
    // Drehsinn so, dass die Fläche nach oben klappt
    const sinn = kreuz(d, minus([m[0], 0, m[1]], a))[1] >= 0 ? 1 : -1;
    const dreh = drehung(a, d, sinn * f.winkel * t);
    return (abb[i] = (p) => eltern(dreh(p)));
  };
  return fl.map((_, i) => lage(i));
}

export const punkt3 = (abb: Abb, p: P2, hoch = 0): P3 => abb([p[0], hoch, p[1]]);

/** alle Ecken im Raum beim Faltstand t, je Fläche */
export function raumEcken(netz: Netz, t: number): P3[][] {
  const lagen = falte(netz, t);
  return netz.flaechen.map((f, i) => f.pts.map((p) => punkt3(lagen[i], p)));
}

/** Schließt sich der Körper? Dann liegt an jeder Kante im Raum genau eine zweite. */
export function schliesst(netz: Netz): boolean {
  const zahl = new Map<string, number>();
  for (const pts of raumEcken(netz, 1)) {
    pts.forEach((p, i) => {
      const s = [k3(p), k3(pts[(i + 1) % pts.length])].sort().join("|");
      zahl.set(s, (zahl.get(s) ?? 0) + 1);
    });
  }
  return [...zahl.values()].every((n) => n === 2);
}

/** Paare von Flächen, die gefaltet in derselben Ebene liegen und sich ganz oder teilweise überdecken */
export function ueberdeckungen(netz: Netz): [number, number][] {
  const ecken = raumEcken(netz, 1);
  const normalen = ecken.map((ps) => einheit(kreuz(minus(ps[1], ps[0]), minus(ps[2], ps[0]))));
  const aus: [number, number][] = [];
  for (let i = 0; i < ecken.length; i++) {
    for (let j = i + 1; j < ecken.length; j++) {
      const n = normalen[i], o = ecken[i][0];
      if (Math.hypot(...kreuz(n, normalen[j])) > 1e-4 || ecken[j].some((p) => Math.abs(skalar(n, minus(p, o))) > 1e-4)) continue;
      const e1 = einheit(minus(ecken[i][1], o)), e2 = kreuz(n, e1);
      const flach = (p: P3): P2 => [skalar(minus(p, o), e1), skalar(minus(p, o), e2)];
      if (ueberlappt(ecken[i].map(flach), ecken[j].map(flach))) aus.push([i, j]);
    }
  }
  return aus;
}

/** Flächen, die gefaltet (auch nur teilweise) aufeinander liegen */
export function doppelte(netz: Netz): number[] {
  return [...new Set(ueberdeckungen(netz).flat())].sort((a, b) => a - b);
}

/** Fläche gegenüber (parallel und an anderer Stelle); −1, wenn es keine gibt */
export function gegenueber(netz: Netz, i: number): number {
  const ecken = raumEcken(netz, 1);
  const normale = (ps: P3[]) => einheit(kreuz(minus(ps[1], ps[0]), minus(ps[2], ps[0])));
  const n = normale(ecken[i]), m = mitte3(ecken[i]);
  return ecken.findIndex((ps, j) => j !== i && Math.hypot(...kreuz(n, normale(ps))) < 1e-4 && Math.abs(skalar(n, minus(mitte3(ps), m))) > 0.1);
}

// --- Ecken und Kanten am Rand des Netzes ------------------------------------
export interface Ecke { p: P2; flaeche: number; ort: string }
export interface Kante { a: P2; b: P2; flaeche: number; ort: string }

export function randKanten(netz: Netz): Kante[] {
  const lagen = falte(netz, 1);
  const alle = netz.flaechen.flatMap((f, flaeche) => kantenVon(f).map(([a, b]) => ({ a, b, flaeche })));
  return alle
    .filter((k) => alle.filter((l) => selbe([k.a, k.b], [l.a, l.b])).length === 1)
    .map((k) => ({ ...k, ort: [k3(punkt3(lagen[k.flaeche], k.a)), k3(punkt3(lagen[k.flaeche], k.b))].sort().join("|") }));
}

export function netzEcken(netz: Netz): Ecke[] {
  const lagen = falte(netz, 1);
  const aus: Ecke[] = [];
  netz.flaechen.forEach((f, flaeche) => {
    for (const p of f.pts) if (!aus.some((e) => gleich2(e.p, p))) aus.push({ p, flaeche, ort: k3(punkt3(lagen[flaeche], p)) });
  });
  return aus;
}

/** jede Netzecke landet eindeutig an einer Stelle (sonst wäre „welche Ecke trifft sich“ unklar) */
function eindeutig(netz: Netz): boolean {
  const lagen = falte(netz, 1);
  const ecken = netzEcken(netz);
  return netz.flaechen.every((f, i) => f.pts.every((p) => ecken.find((e) => gleich2(e.p, p))!.ort === k3(punkt3(lagen[i], p))));
}

// --- Netze erzeugen ---------------------------------------------------------
const rund4 = (x: number) => Math.round(x * 1e8) / 1e8 + 0;

/** Netz drehen und spiegeln, dann mittig auf den Tisch legen (mit Loch und möglichen Plätzen) */
function legeHin(netz: Netz, rnd: Rnd, plaetze: Flaeche[] = []): { netz: Netz; plaetze: Flaeche[] } {
  const drehungen = Math.floor(rnd() * 4), spiegeln = rnd() < 0.5;
  const dreh = (p: P2): P2 => {
    let [x, y] = p;
    for (let i = 0; i < drehungen; i++) [x, y] = [-y, x];
    return [spiegeln ? -x : x, y];
  };
  const mach = (fn: (p: P2) => P2, fl: Flaeche[]): Flaeche[] =>
    fl.map((f) => ({ ...f, pts: f.pts.map(fn), kante: f.kante && [fn(f.kante[0]), fn(f.kante[1])] }));
  const anzahl = netz.flaechen.length;
  let fl = mach(dreh, [...netz.flaechen, ...plaetze, ...(netz.loch ? [netz.loch] : [])]);
  const box = () => {
    const pts = fl.slice(0, anzahl + plaetze.length).flatMap((g) => g.pts);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  };
  // Querformat: die längere Seite liegt waagerecht
  let b = box();
  if (b.y1 - b.y0 > b.x1 - b.x0 + 1e-6) { fl = mach(([x, y]) => [y, -x], fl); b = box(); }
  const mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
  fl = mach(([x, y]) => [rund4(x - mx), rund4(y - my)], fl);
  return {
    netz: { koerper: netz.koerper, flaechen: fl.slice(0, anzahl), loch: netz.loch && fl[anzahl + plaetze.length] },
    plaetze: fl.slice(anzahl, anzahl + plaetze.length),
  };
}

function vielflach(koerper: Koerper, rnd: Rnd): Vielflach {
  if (koerper === "wuerfel") return quaderForm(1.4, 1.4, 1.4);
  if (koerper === "quader") {
    const [a, b, c] = mische(rnd, wahl(rnd, [[2, 1.4, 0.9], [2.2, 1.5, 1], [1.8, 1.8, 0.9]]));
    return quaderForm(a, b, c);
  }
  if (koerper === "pyramide") return pyramidenForm(1.8, wahl(rnd, [1.3, 1.6]));
  return prismaForm(1.6, wahl(rnd, [2.2, 2.6]));
}

/** ein sauberes Netz dieses Körpers, noch nicht hingelegt */
function rohNetz(v: Vielflach, koerper: Koerper, rnd: Rnd): Netz {
  for (let i = 0; i < 400; i++) {
    const n = klappeAuf(v, koerper, rnd);
    if (n && eindeutig(n)) return n;
  }
  throw new Error("kein Netz gefunden");
}

export function neuesNetz(koerper: Koerper, rnd: Rnd): Netz {
  return legeHin(rohNetz(vielflach(koerper, rnd), koerper, rnd), rnd).netz;
}

/**
 * Nimmt einem Netz eine außen hängende Fläche weg und sucht alle Plätze, an denen sie flach sauber liegen kann.
 * gut: dort schließt sich der Körper. „stoert“ sind weitere Flächen, die im Weg liegen (beim Reparieren die falsch hängende).
 */
function abnehmen(v: Vielflach, netz: Netz, rnd: Rnd) {
  const fl = netz.flaechen;
  // Faltwinkel je Paar von Formen, am selben Körper abgelesen
  const vf = vermessen(v);
  const winkel = new Map<string, number>();
  vf.forEach((a) => vf.forEach((b) => {
    if (a !== b && a.ids.filter((i) => b.ids.includes(i)).length === 2) winkel.set(a.form + b.form, Math.acos(Math.max(-1, Math.min(1, skalar(a.n, b.n)))));
  }));
  const blaetter = fl.map((_, i) => i).filter((i) => fl[i].eltern >= 0 && !fl.some((f) => f.eltern === i));
  const l = wahl(rnd, blaetter);
  const um = (i: number) => (i > l ? i - 1 : i);
  const basis = fl.filter((_, i) => i !== l).map((f) => ({ ...f, eltern: um(f.eltern) }));
  const loch: Flaeche = { ...fl[l], eltern: um(fl[l].eltern) };
  const plaetze = (stoert: Flaeche[] = []) => {
    const aus: { platz: Flaeche; gut: boolean }[] = [];
    basis.forEach((f, i) => {
      const w = winkel.get(f.form + loch.form);
      if (w === undefined) return;
      for (const k of kantenVon(f)) {
        if (basis.some((g, j) => j !== i && kantenVon(g).some((x) => selbe(x, k)))) continue;
        if (f.kante && selbe(f.kante, k)) continue;
        for (const [a, b] of kantenVon(loch).filter(([a, b]) => Math.abs(abstand(a, b) - abstand(...k)) < 1e-4)) {
          const t = starr(a, b, k[1], k[0]);
          const platz: Flaeche = { pts: loch.pts.map(t).map(([x, y]) => [rund4(x), rund4(y)] as P2), form: loch.form, eltern: i, kante: k, winkel: w };
          if (!sauber([...basis, platz]) || stoert.some((s) => ueberlappt(s.pts, platz.pts) || kantenVon(s).some((x) => kantenVon(platz).some((y) => selbe(x, y))))) continue;
          if (!aus.some((o) => gleich2(mitte(o.platz.pts), mitte(platz.pts)) && o.platz.eltern === i)) aus.push({ platz, gut: schliesst({ koerper: netz.koerper, flaechen: [...basis, platz] }) });
        }
      }
    });
    return aus;
  };
  return { basis, loch, plaetze };
}

/** Figur, die kein Netz ist: eine außen hängende Fläche (dann die letzte) an eine andere Kante versetzen */
export function neuesNichtNetz(koerper: Koerper, rnd: Rnd): Netz {
  for (let versuch = 0; versuch < 400; versuch++) {
    const v = vielflach(koerper, rnd);
    const { basis, loch, plaetze } = abnehmen(v, rohNetz(v, koerper, rnd), rnd);
    for (const { platz, gut } of mische(rnd, plaetze())) {
      const probe: Netz = { koerper, flaechen: [...basis, platz], loch };
      if (!gut && eindeutig(probe)) return legeHin(probe, rnd).netz;
    }
  }
  throw new Error("keine Gegenfigur gefunden");
}

/** bauen oder reparieren: Netz ohne (bzw. mit falsch hängender) Fläche und dazu die Plätze zur Wahl */
function neuerUmbau(art: "bauen" | "repariere", koerper: Koerper, rnd: Rnd): Aufgabe {
  for (let versuch = 0; versuch < 400; versuch++) {
    const v = vielflach(koerper, rnd);
    const { basis, loch, plaetze } = abnehmen(v, rohNetz(v, koerper, rnd), rnd);
    let falsch: Flaeche | null = null;
    if (art === "repariere") {
      const schlechte = plaetze().filter((p) => !p.gut);
      if (!schlechte.length) continue;
      falsch = wahl(rnd, schlechte).platz;
    }
    const alle = mische(rnd, plaetze(falsch ? [falsch] : []));
    const gute = alle.filter((p) => p.gut), schlechte = alle.filter((p) => !p.gut);
    // abwechselnd nehmen; die Plätze dürfen sich nicht überdecken, sonst kann man sie nicht antippen
    const wahlen: typeof alle = [];
    for (const p of [gute[0], schlechte[0], schlechte[1], gute[1], schlechte[2], ...schlechte.slice(3), ...gute.slice(2)]) {
      if (!p || wahlen.length >= 4 || wahlen.filter((o) => o.gut === p.gut).length >= (p.gut ? 2 : 3)) continue;
      if (!wahlen.some((o) => ueberlappt(o.platz.pts, p.platz.pts))) wahlen.push(p);
    }
    if (!wahlen.some((p) => p.gut) || wahlen.filter((p) => !p.gut).length < (versuch < 200 ? 2 : 1)) continue;
    const gemischt = mische(rnd, wahlen);
    const hin = legeHin({ koerper, flaechen: falsch ? [...basis, falsch] : basis, loch }, rnd, gemischt.map((p) => p.platz));
    return {
      art, netz: hin.netz, plaetze: hin.plaetze, istNetz: false, marke: -1,
      richtig: gemischt.map((p, i) => (p.gut ? i : -1)).filter((i) => i >= 0),
    };
  }
  throw new Error("keine Bauaufgabe gefunden");
}

/** die Figur, wie sie nach der Wahl eines Platzes auf dem Tisch liegt (die gesetzte Fläche ist die letzte) */
export function gebaut(a: Aufgabe, wahlNr: number | null): Netz {
  if (!a.plaetze || wahlNr === null) return a.netz;
  const basis = a.art === "repariere" ? a.netz.flaechen.slice(0, -1) : a.netz.flaechen;
  return { koerper: a.netz.koerper, flaechen: [...basis, a.plaetze[wahlNr]], loch: a.richtig.includes(wahlNr) ? undefined : a.netz.loch };
}

// --- Sammelheft der Würfelnetze ----------------------------------------------
export type Feld = [number, number];

/** Form eines Würfelnetzes als Kästchen, gleich für jede Lage (gedreht, gespiegelt, verschoben) */
export function wuerfelForm(netz: Netz): string {
  const s = abstand(netz.flaechen[0].pts[0], netz.flaechen[0].pts[1]);
  const z = netz.flaechen.map((f) => mitte(f.pts));
  const x0 = Math.min(...z.map((p) => p[0])), y0 = Math.min(...z.map((p) => p[1]));
  const felder = z.map(([x, y]) => [Math.round((x - x0) / s), Math.round((y - y0) / s)]);
  const lagen = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
    const t = felder.map(([x, y]) => { let p = [x, y]; for (let i = 0; i < k % 4; i++) p = [-p[1], p[0]]; return k > 3 ? [-p[0], p[1]] : p; });
    const ax = Math.min(...t.map((p) => p[0])), ay = Math.min(...t.map((p) => p[1]));
    const u = t.map((p) => [p[0] - ax, p[1] - ay]);
    const breit = Math.max(...u.map((p) => p[0])) >= Math.max(...u.map((p) => p[1]));
    return { breit, text: u.map((p) => `${p[0]}:${p[1]}`).sort().join(" ") };
  });
  // im Heft liegen alle Netze quer
  return lagen.filter((l) => l.breit).map((l) => l.text).sort()[0];
}
export const felderVon = (form: string): Feld[] => form.split(" ").map((p) => p.split(":").map(Number) as Feld);

let heftListe: string[] | null = null;
/** die 11 Würfelnetze (immer in derselben Reihenfolge) */
export function alleWuerfelNetze(): string[] {
  if (heftListe) return heftListe;
  let a = 1;
  const rnd = () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
  const formen = new Set<string>();
  const v = quaderForm(1.4, 1.4, 1.4);
  for (let i = 0; i < 3000 && formen.size < 11; i++) formen.add(wuerfelForm(rohNetz(v, "wuerfel", rnd)));
  return (heftListe = [...formen].sort());
}

// --- Freies Bauen -----------------------------------------------------------
/** Seitenlänge des Würfels */
const KANTE = 1.4;

/** Kästchen ab dem ersten, jeweils mit dem Vorgänger, an dem es hängt (nur die zusammenhängenden) */
function reihenfolge(felder: Feld[]): { feld: Feld; eltern: number }[] {
  if (!felder.length) return [];
  const aus = [{ feld: felder[0], eltern: -1 }];
  for (let i = 0; i < aus.length; i++) {
    const [x, y] = aus[i].feld;
    for (const f of felder) {
      if (Math.abs(f[0] - x) + Math.abs(f[1] - y) === 1 && !aus.some((o) => o.feld[0] === f[0] && o.feld[1] === f[1])) aus.push({ feld: f, eltern: i });
    }
  }
  return aus;
}

/** hängen alle gewählten Kästchen über ganze Kanten zusammen? */
export function zusammen(felder: Feld[]): boolean {
  return reihenfolge(felder).length === felder.length;
}

/** die Figur aus sechs selbst gelegten Quadraten; null, solange es nicht sechs zusammenhängende sind */
export function netzAusFeldern(felder: Feld[]): Netz | null {
  const reihe = reihenfolge(felder);
  if (felder.length !== 6 || reihe.length !== 6) return null;
  const xs = felder.map((f) => f[0]), ys = felder.map((f) => f[1]);
  const mx = (Math.min(...xs) + Math.max(...xs) + 1) / 2, my = (Math.min(...ys) + Math.max(...ys) + 1) / 2;
  const punkt = (x: number, y: number): P2 => [rund4((x - mx) * KANTE), rund4((y - my) * KANTE)];
  const flaechen: Flaeche[] = reihe.map(({ feld: [x, y] }) => ({
    pts: [punkt(x, y), punkt(x + 1, y), punkt(x + 1, y + 1), punkt(x, y + 1)],
    form: "rechteck", eltern: -1, kante: null, winkel: 0,
  }));
  reihe.forEach(({ eltern }, i) => {
    if (eltern < 0) return;
    const kante = kantenVon(flaechen[i]).find((a) => kantenVon(flaechen[eltern]).some((b) => selbe(a, b)))!;
    Object.assign(flaechen[i], { eltern, kante, winkel: Math.PI / 2 });
  });
  const netz: Netz = { koerper: "wuerfel", flaechen };
  if (!schliesst(netz)) netz.loch = offeneSeite(netz);
  return netz;
}

/** ein Quadrat, das an der richtigen Kante eine fehlende Würfelseite schließen würde */
function offeneSeite(netz: Netz): Flaeche | undefined {
  const belegt = new Set(raumEcken(netz, 1).map((ps) => k3(mitte3(ps))));
  for (let i = 0; i < netz.flaechen.length; i++) {
    const f = netz.flaechen[i], m = mitte(f.pts);
    for (const kante of kantenVon(f)) {
      const k = mitte(kante);
      const neu: Flaeche = {
        pts: f.pts.map(([x, y]) => [rund4(x + 2 * (k[0] - m[0])), rund4(y + 2 * (k[1] - m[1]))] as P2),
        form: "rechteck", eltern: i, kante, winkel: Math.PI / 2,
      };
      const probe = raumEcken({ koerper: netz.koerper, flaechen: [...netz.flaechen, neu] }, 1)[netz.flaechen.length];
      if (!belegt.has(k3(mitte3(probe)))) return neu;
    }
  }
  return undefined;
}

// --- Aufgaben ---------------------------------------------------------------
interface Plan { art: Art; koerper: Koerper; istNetz?: boolean }

/** Ablauf einer Stufe: sechs Runden, erst ansehen und vorhersagen, dann selbst bauen und reparieren */
export function plan(stufe: Stufe, rnd: Rnd): Plan[] {
  const jaNein = mische(rnd, [true, false]);
  let j = 0;
  const netz = (koerper: Koerper): Plan => ({ art: "netz", koerper, istNetz: jaNein[j++] });
  const p = (art: Art, koerper: Koerper): Plan => ({ art, koerper });
  if (stufe === 1) return [p("flaeche", "wuerfel"), netz("wuerfel"), p("bauen", "wuerfel"), netz("wuerfel"), p("repariere", "wuerfel"), p("frei", "wuerfel")];
  if (stufe === 2) return [p("flaeche", "quader"), netz("quader"), p("ecke", "quader"), p("bauen", "quader"), p("kante", "quader"), p("repariere", "quader")];
  return [p("ecke", "pyramide"), netz("pyramide"), p("bauen", "pyramide"), p("kante", "prisma"), netz("prisma"), p("repariere", "prisma")];
}

export function neueAufgabe(vorgabe: Plan, rnd: Rnd): Aufgabe {
  const { art, koerper } = vorgabe;
  // das Netz legt das Kind erst selbst (netzAusFeldern)
  if (art === "frei") return { art, netz: { koerper, flaechen: [] }, istNetz: false, marke: -1, richtig: [] };
  if (art === "bauen" || art === "repariere") return neuerUmbau(art, koerper, rnd);
  if (art === "netz") {
    const istNetz = vorgabe.istNetz ?? rnd() < 0.5;
    return { art, istNetz, netz: istNetz ? neuesNetz(koerper, rnd) : neuesNichtNetz(koerper, rnd), marke: -1, richtig: [] };
  }
  for (let i = 0; i < 100; i++) {
    const netz = neuesNetz(koerper, rnd);
    if (art === "flaeche") {
      const marke = Math.floor(rnd() * netz.flaechen.length);
      const g = gegenueber(netz, marke);
      if (g >= 0) return { art, netz, istNetz: true, marke, richtig: [g] };
    } else if (art === "ecke") {
      const ecken = netzEcken(netz);
      const rand = randKanten(netz);
      const nachbarn = (a: P2, b: P2) => rand.some((k) => selbe([k.a, k.b], [a, b]));
      // Ecken, deren Partner nicht gleich um die Ecke liegen (nicht nur zwei Kanten weiter)
      const kandidaten = ecken.map((_, m) => m).filter((m) => {
        const partner = ecken.filter((e, j) => j !== m && e.ort === ecken[m].ort);
        return partner.length > 0 && partner.every((q) => !ecken.some((z) => nachbarn(z.p, q.p) && nachbarn(z.p, ecken[m].p)));
      });
      if (kandidaten.length) {
        const marke = wahl(rnd, kandidaten);
        return { art, netz, istNetz: true, marke, richtig: ecken.map((_, j) => j).filter((j) => j !== marke && ecken[j].ort === ecken[marke].ort) };
      }
    } else {
      const k = randKanten(netz);
      const kandidaten = k.map((_, m) => m).filter((m) =>
        k.some((o, j) => j !== m && o.ort === k[m].ort && ![o.a, o.b].some((p) => gleich2(p, k[m].a) || gleich2(p, k[m].b))));
      if (kandidaten.length) {
        const marke = wahl(rnd, kandidaten);
        return { art, netz, istNetz: true, marke, richtig: k.map((_, j) => j).filter((j) => j !== marke && k[j].ort === k[marke].ort) };
      }
    }
  }
  throw new Error("keine Aufgabe gefunden");
}

// --- Tippen -----------------------------------------------------------------
function inVieleck(p: P2, ps: P2[]): boolean {
  let drin = false;
  for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) {
    if (ps[i][1] > p[1] !== ps[j][1] > p[1] && p[0] < ((ps[j][0] - ps[i][0]) * (p[1] - ps[i][1])) / (ps[j][1] - ps[i][1]) + ps[i][0]) drin = !drin;
  }
  return drin;
}
function bisStrecke(p: P2, a: P2, b: P2): number {
  const d: P2 = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1])));
  return Math.hypot(p[0] - a[0] - t * d[0], p[1] - a[1] - t * d[1]);
}

/** Was wurde bei dieser Aufgabe angetippt? Nummer der Fläche, Ecke oder Kante; null = nichts (oder die Markierung selbst) */
export function getroffen(a: Aufgabe, p: P2): number | null {
  if (a.plaetze) {
    const i = a.plaetze.findIndex((f) => inVieleck(p, f.pts));
    return i >= 0 ? i : null;
  }
  if (a.art === "flaeche") {
    const i = a.netz.flaechen.findIndex((f) => inVieleck(p, f.pts));
    return i >= 0 && i !== a.marke ? i : null;
  }
  const liste = a.art === "ecke" ? netzEcken(a.netz).map((e) => abstand(p, e.p)) : a.art === "kante" ? randKanten(a.netz).map((k) => bisStrecke(p, k.a, k.b)) : [];
  let best = -1;
  liste.forEach((d, i) => { if (i !== a.marke && d < (best < 0 ? (a.art === "ecke" ? 0.55 : 0.45) : liste[best])) best = i; });
  return best >= 0 ? best : null;
}

export const NAMEN = ["A", "B", "C", "D", "E", "F"];
export const KOERPER_NAME: Record<Koerper, { netz: string; der: string }> = {
  wuerfel: { netz: "Würfelnetz", der: "Würfel" },
  quader: { netz: "Quadernetz", der: "Quader" },
  pyramide: { netz: "Netz einer Pyramide", der: "Pyramide" },
  prisma: { netz: "Netz eines Prismas", der: "Prisma" },
};

export function frage(a: Aufgabe): string {
  if (a.art === "frei") return "Leg selbst ein Würfelnetz aus 6 Quadraten.";
  if (a.art === "netz") return `Ist das ein ${KOERPER_NAME[a.netz.koerper].netz}?`;
  if (a.art === "bauen") return "Eine Fläche fehlt. Wo muss sie hin?";
  if (a.art === "repariere") return "Die rote Fläche hängt falsch. Wo muss sie hin?";
  if (a.art === "flaeche") return `Welche Fläche liegt gegenüber von ${NAMEN[a.marke]}?`;
  if (a.art === "ecke") return "Welche Ecke trifft beim Falten den roten Punkt?";
  return "Welche Kante trifft beim Falten die rote Kante?";
}

/** Rückmeldung nach dem Falten */
export function urteil(a: Aufgabe, antwort: number | boolean): { gut: boolean; text: string } {
  if (a.art === "netz") {
    const gut = antwort === a.istNetz;
    const warum = a.istNetz ? "Alle Flächen passen, der Körper ist ganz zu." : warumOffen(a.netz);
    return { gut, text: `${gut ? "Richtig!" : "Nicht ganz."} ${a.istNetz ? "Es ist ein Netz." : "Es ist kein Netz."} ${warum}` };
  }
  if (a.art === "frei") {
    const gut = schliesst(a.netz);
    return { gut, text: gut ? "Richtig! Dein Netz ist ein Würfelnetz." : `Noch kein Würfelnetz. ${warumOffen(a.netz)}` };
  }
  if (a.plaetze) {
    const gut = a.richtig.includes(antwort as number);
    return { gut, text: gut ? "Richtig! Jetzt geht der Körper ganz zu." : `Nicht ganz. ${warumOffen(gebaut(a, antwort as number))}` };
  }
  const gut = a.richtig.includes(antwort as number);
  if (a.art === "flaeche") {
    const g = a.richtig[0];
    return { gut, text: gut ? `Richtig! ${NAMEN[a.marke]} und ${NAMEN[g]} liegen gegenüber.` : `Nicht ganz. Gegenüber von ${NAMEN[a.marke]} liegt ${NAMEN[g]}.` };
  }
  if (a.art === "ecke") return { gut, text: gut ? "Richtig! Diese Ecken treffen sich." : a.richtig.length === 1 ? "Nicht ganz. Der grüne Punkt trifft den roten." : "Nicht ganz. Die grünen Punkte treffen den roten." };
  return { gut, text: gut ? "Richtig! Diese Kanten kleben zusammen." : "Nicht ganz. Die grüne Kante trifft die rote." };
}

function warumOffen(netz: Netz): string {
  return doppelte(netz).length
    ? "Die gestreiften Flächen liegen übereinander. Die rot gestrichelte Seite bleibt offen."
    : "Die gestreifte Fläche steht über. Die rot gestrichelte Seite bleibt offen.";
}

export const FALTWERKSTATT: SpielAnmeldung = {
  block: "spiel-faltwerkstatt", // Kl. 5 · 3 Grundbegriffe der Geometrie
  solo: {
    id: "faltwerkstatt",
    titel: "Faltwerkstatt",
    kurz: "Sag voraus, was passiert, und falte selbst. Baue eigene Netze und sammle alle 11 Würfelnetze.",
    stufen: {
      1: "Würfel: Gegenfläche, Netze erkennen und reparieren, zuletzt ein eigenes Netz",
      2: "Quader: dazu Ecken und Kanten, die sich treffen",
      3: "Pyramide und Prisma: Ecken, Kanten, Netze bauen und reparieren",
    },
    ziel: `Löse ${RUNDEN} Aufgaben mit höchstens ${FEHLER} Fehlern.`,
    anleitung: "Überleg erst, wie sich das Netz faltet, und tippe deine Antwort an. Dann ziehst du den Regler nach rechts und faltest selbst. Beim Bauen tippst du einen gestrichelten Platz an. Danach kannst du den Körper drehen.",
  },
};
