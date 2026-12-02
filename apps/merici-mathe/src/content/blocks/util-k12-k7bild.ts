// Jahrgang 12/13 · Kapitel 7 (Kugelgeometrie, Schnittwinkel): Abbildungen für Aufgabe, Tipp und Lösungsweg – Phase 2, Paket P12b.
// Bilder in der Aufgabe zählen nicht zum Fingerabdruck (keyless bzw. keyLike); Bilder im Lösungsweg/Tipp sowieso nicht.
// Keine Winkelwerte im Bild (nur Namen wie α), keine gesuchten Punkte/Radien als Zahl.

import type { Solid3Content } from "../types";
import { spherePoint } from "@schule/luecken/src/content/solid3geom";
import { squareAt, type P3 } from "./util-k12-k6-skizze";
import { projFromView } from "@schule/luecken/src/content/solid3proj";

const EPS = 1e-9;
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a: readonly number[], b: readonly number[]): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: readonly number[], b: readonly number[]): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: readonly number[], k: number): P3 => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a: readonly number[]): P3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return mul(a, 1 / l); };
const cross = (a: readonly number[], b: readonly number[]): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const r2 = (p: readonly number[]): P3 => p.map((x) => Math.round(x * 100) / 100) as P3;
const rad = (deg: number) => (deg * Math.PI) / 180;
const NV = "$\\vec{n}$";

// ===========================================================================
// Kugel

/** Kugel (Radius 3 im Bild) mit Mittelpunkt M und Ebene im Abstand a (Kugelradius R) mit Normalenrichtung n; Abstand als gestrichelte Strecke d */
export function sphereCutFig(R: number, a: number, n: readonly number[]): Solid3Content {
  const rd = 3, ad = (rd * a) / R;
  const nh = unit(n);
  const F = r2(mul(nh, ad));
  const M: P3 = [0, 0, 0];
  const inside = ad < rd - 1e-6;
  // Kleinkreis: rechtwinkliges Dreieck M-Q-P (Q Mittelpunkt des Schnittkreises, P auf dem Kreis); Seiten nur mit Namen
  const tri = inside && ad > 1e-6;
  const w0 = cross(nh, Math.abs(nh[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]);
  const P = r2(add(F, mul(unit(w0), Math.sqrt(Math.max(0, rd * rd - ad * ad)))));
  return {
    t: "solid3d", parts: [{ shape: "sphere", r: rd }], view: { az: 25, el: 20 },
    ...(inside ? { cuts: [{ p: F, n: [...nh] as P3, label: "E" }] } : { planes: [squareAt(F, nh, rd * 1.1, { label: "E", color: "coral" })] }),
    // M unter dem Mittelpunkt: d steht an der Strecke M–Q, nicht neben M
    points: [{ at: M, label: "M", place: "s" as const }, ...(ad > 1e-6 ? [{ at: F, label: "Q" }] : []), ...(tri ? [{ at: P, label: "P" }] : [])],
    ...(ad > 1e-6 ? { segments: [{ from: M, to: F, dashed: true, color: "g3" as const, label: "d" }, ...(tri ? [{ from: M, to: P, color: "g1" as const, label: "R" }, { from: F, to: P, color: "coral" as const, label: "r" }] : [])] } : {}),
    ...(tri ? { rights: [{ at: F, a: M, b: P }] } : {}),
  };
}

/** Kugel mit Schnittkreis im Abstand a vom Mittelpunkt und rechtwinkligem Dreieck M-S-P (Seiten R, a, r nur als Namen, nicht maßstäblich) */
export function sphereTriFig(R: number, a: number): Solid3Content {
  // nicht maßstäblich: Abstand zwischen 0,35 R und 0,7 R, damit das Dreieck lesbar bleibt
  // höchstens 0,6 R: das Dreieck bleibt breit genug für die Namen R und r an seinen Seiten
  // Verhältnis a : r wie in der Aufgabe (zwischen 0,35 R und 0,8 R maßstäblich; sonst begrenzt, die Reihenfolge a ≶ r bleibt)
  const rd = 3, ad = rd * Math.min(0.8, Math.max(0.35, a / R)), rr = Math.sqrt(rd * rd - ad * ad);
  // P quer zur Blickrichtung (az 20°): das Dreieck M-S-P liegt fast in der Bildebene, R und a stehen an getrennten Seiten
  const az = rad(20);
  const M: P3 = [0, 0, 0], S: P3 = r2([0, 0, ad]), P: P3 = r2([-rr * Math.cos(az), -rr * Math.sin(az), ad]);
  return {
    t: "solid3d", parts: [{ shape: "sphere", r: rd }], cuts: [{ p: S, n: [0, 0, 1] }], view: { az: 20, el: 24 },
    // M unten rechts (nicht an der Kante der Schnittebene)
    points: [{ at: M, label: "M", place: "se" }, { at: S, label: "S" }, { at: P, label: "P" }],
    // R außen an der Hypotenuse (vom rechten Winkel weg), nicht im Dreieck neben der Winkelmarke
    segments: [{ from: M, to: P, label: "R", color: "g1", labelDir: r2([P[0] / 2 - S[0], P[1] / 2 - S[1], P[2] / 2 - S[2]]) }, { from: M, to: S, label: "a", color: "g1" }, { from: S, to: P, label: "r", color: "coral" }],
    rights: [{ at: S, a: M, b: P }],
  };
}

/**
 * Erdkugel mit Gradnetz (30°) und Polen; Äquator und Breitenkreis 30° N in derselben Farbe, nur 30° N beschriftet (der Name
 * „Äquator“ verriete die Antwort auf die Frage nach dem Großkreis unter den Breitenkreisen)
 * (keine Hervorhebung, die verriete, welche Kreise Großkreise sind; der Äquator ist nicht dicker als die anderen Linien)
 */
export const globeFig = (): Solid3Content => ({ t: "solid3d", parts: [{ shape: "sphere", r: 3, globe: { grid: 30, poles: true, equator: false, circles: [{ lat: 0, color: "g1" }, { lat: 30, label: "30° N", color: "g1" }] } }] });

/** Äquator als hervorgehobener Kreis (globe.equator wirkt nur mit Gradnetz) */
const EQ = { lat: 0, color: "g3" as const };

/** Kugel mit Äquator, einem Längenkreis (Großkreise, schneiden sich in zwei Gegenpunkten) und einem Kleinkreis – ohne Namen */
export const circlesFig = (): Solid3Content => ({
  t: "solid3d", parts: [{ shape: "sphere", r: 3, globe: { grid: false, center: "M", circles: [{ lat: 0, color: "g1" }, { lon: 35, full: true, color: "g1" }, { lat: 50, color: "coral" }] } }], view: { az: 30, el: 24 },
});

/**
 * Breitenkreis φ (Vorzeichen: Süd negativ) mit Querschnitt: Radius R zum Punkt P auf dem Breitenkreis, Radius r des Breitenkreises
 * (Ankathete), Winkel φ am Mittelpunkt; nur Namen, keine Zahlen. φ = 0: nur der Äquator.
 */
export function latFig(phi: number): Solid3Content {
  const R = 3;
  if (phi === 0) return { t: "solid3d", parts: [{ shape: "sphere", r: R, globe: { grid: false, poles: true, center: "M", circles: [EQ] } }], view: { az: 20, el: 24 } };
  const P = r2(spherePoint(R, phi, 0)), Q = r2(spherePoint(R, 0, 0)), Z: P3 = [0, 0, P[2]], M: P3 = [0, 0, 0];
  return {
    // ohne Namen M am Mittelpunkt: dort stehen schon φ und R (sonst drängen sich drei Namen)
    t: "solid3d", parts: [{ shape: "sphere", r: R, globe: { grid: false, poles: true, circles: [EQ, { lat: phi, color: "coral" }] } }],
    // Blick senkrecht auf die Meridianebene von P (Länge 0°): Äquatorradius, R und r liegen sichtbar in einer Schnittebene
    view: { az: 90, el: phi > 0 ? 16 : -20 },
    // R an der äußeren Hälfte von M–P (zwei Stücke, eine Linie): weit weg von φ am Mittelpunkt, nicht übereinander im Winkelfeld
    segments: [{ from: M, to: Q, color: "g3" }, { from: M, to: r2(mul(P, 0.45)), color: "g1" }, { from: r2(mul(P, 0.45)), to: P, label: "R", color: "g1" }, { from: Z, to: P, label: "r", color: "coral" }, { from: M, to: Z, dashed: true, color: "g3" }],
    rights: [{ at: Z, a: M, b: P }],
    angles: [{ at: M, a: Q, b: P, label: "φ" }],
  };
}

/**
 * Orte A (Breite latA, Länge lonA) und B auf Gegenmeridianen: kürzester Weg über den Pol (Großkreis, durchgezogen) und, wenn
 * parallel, der Weg entlang des Breitenkreises (gestrichelt). Blick von schräg über dem Pol, quer zur Meridianebene.
 */
export function poleRouteFig(latA: number, latB: number, lonA: number, parallel: boolean): Solid3Content {
  const lonB = lonA - 180;
  const north = latA > 0;
  return {
    t: "solid3d",
    parts: [{ shape: "sphere", r: 3, globe: {
      // Äquator beschriftet, die beiden Gegenmeridiane grau; Wege mit Namen, wenn es zwei sind
      grid: false, poles: true, circles: [{ ...EQ, label: "Äquator" }, { lon: lonA, color: "aux" }, { lon: lonB, color: "aux" }],
      points: [{ lat: latA, lon: lonA, label: "A" }, { lat: latB, lon: lonB, label: "B" }],
      arcs: [{ from: [latA, lonA], to: [latB, lonB], kind: "great", color: "coral", ...(parallel ? { label: "über den Pol" } : {}) }, ...(parallel ? [{ from: [latA, lonA] as [number, number], to: [latB, lonB] as [number, number], kind: "parallel" as const, color: "g1" as const, dashed: true, label: "Breitenkreis" }] : [])],
    } }],
    // steiler Blick auf den Pol: der Bogen über den Pol liegt sichtbar auf der Kugel, nicht am Rand
    view: { az: lonA - 90, el: north ? 40 : -40 },
  };
}

// ===========================================================================
// Schnittwinkel: Gerade und Ebene, zwei Ebenen, zwei Geraden

/**
 * Gerade (Richtung u) trifft eine Ebene (Normalenvektor n) – Skizze ohne Achsen und ohne Koordinaten: Die Ebene wird waagerecht
 * gezeichnet, die Gerade steigt unter dem richtigen Winkel α an (Lage im Raum gedreht, Winkel echt). Ebenenstück, Geradenstück,
 * Normalenvektor, senkrechte Projektion von g in E (gestrichelt) und Winkel α (ohne Wert); senkrechte Gerade: rechter Winkel.
 * null, wenn g ∥ E.
 */
export function lineAngleFig(u: readonly number[], n: readonly number[], o: { g?: string; E?: string; alpha?: string } = {}): Solid3Content | null {
  const sn = Math.abs(dot(u, n)) / (Math.hypot(u[0], u[1], u[2]) * Math.hypot(n[0], n[1], n[2]));
  if (sn < 1e-9) return null;
  const al = Math.asin(Math.min(1, sn));
  const h: P3 = [0.55, 0.83, 0];
  const uh: P3 = r2([h[0] * Math.cos(al), h[1] * Math.cos(al), Math.sin(al)]);
  const D: P3 = [0, 0, 0];
  const sq: P3[] = [[-2.4, -2.6, 0], [2.4, -2.6, 0], [2.4, 2.6, 0], [-2.4, 2.6, 0]];
  const base: Solid3Content = {
    t: "solid3d", view: { az: 25, el: 20 },
    planes: [{ points: sq, label: o.E ?? "E", color: "accent" }],
    lines: [{ p: D, u: uh, range: [-2, 2.4], label: o.g ?? "g", color: "coral" }],
    // Pfeil so lang, dass sein Name (an der Mitte) über der hinteren Kante des Ebenenstücks steht
    vectors: [{ at: D, v: [0, 0, 2.5], label: NV, color: "g3" }],
    points: [{ at: D }],
  };
  if (Math.cos(al) < 0.02) return { ...base, lines: [{ p: D, u: [0, 0, 1], range: [-1.6, 2.6], label: o.g ?? "g", color: "coral" }], rights: [{ at: D, a: [0, 0, 1], b: h }] };
  return {
    ...base,
    segments: [{ from: D, to: mul(h, 2.2), dashed: true, color: "aux" }],
    // Bogen groß (auch bei kleinem α und am Handy steht der Name im Winkelraum zwischen g und der Projektion)
    angles: [{ at: D, a: mul(uh, 2), b: mul(h, 2), label: o.alpha ?? "α", r: 1.6 }],
  };
}

/** allgemeine Lage Gerade/Ebene (für die Formelwahl): waagerechtes Ebenenstück E, Gerade g schräg hindurch, Normalenvektor, Winkel α */
export const geGenericFig = (): Solid3Content => lineAngleFig([0.8, 1.2, 1.4], [0, 0, 1])!;

/**
 * Zwei Ebenenstücke mit gemeinsamer Kante und ihren Normalenvektoren n₁, n₂ (nach außen, am Fuß ein kleiner rechter Winkel);
 * b = Winkel zwischen den Normalenvektoren (Öffnung der Flächen 180° − b). kind "roof": waagerechte Kante (First, Dachflächen
 * fallen nach beiden Seiten ab); "wall": senkrechte Kante (Wände). Ohne Achsen, kein Winkelwert im Bild.
 */
export function bookFig(b: number, names: [string, string] = ["E₁", "E₂"], kind: "roof" | "wall" = "roof"): Solid3Content {
  // Öffnung immer ≥ 90° (gut lesbar): spitzes b → Öffnung 180° − b, beide Normalenvektoren nach außen; stumpfes b → Öffnung b,
  // n₂ nach innen. In beiden Fällen schließen die gezeichneten Normalenvektoren den Winkel b ein.
  const h = rad(b <= 90 ? 180 - b : b) / 2, L = 2.6, K = 1.7, in2 = b > 90;
  // Dach-Lage: First entlang x, Flächen fallen in Richtung w₁, w₂ ab; Wand-Lage: dieselbe Figur gedreht (Kante senkrecht)
  const T = (p: readonly number[]): P3 => (kind === "roof" ? [p[0], p[1], p[2]] : [-p[2], p[1], p[0]]);
  const Tp = (p: readonly number[]): P3 => r2(kind === "roof" ? add(T(p), [0, 0, 2.2]) : add(T(p), [0, 0, K]));
  const w1: P3 = [0, -Math.sin(h), -Math.cos(h)], w2: P3 = [0, Math.sin(h), -Math.cos(h)];
  const n1: P3 = [0, -Math.cos(h), Math.sin(h)], n2: P3 = mul([0, Math.cos(h), Math.sin(h)], in2 ? -1 : 1);
  const e0: P3 = [-K, 0, 0], e1: P3 = [K, 0, 0];
  const q1 = [e0, e1, add(e1, mul(w1, L)), add(e0, mul(w1, L))].map(Tp), q2 = [e0, e1, add(e1, mul(w2, L)), add(e0, mul(w2, L))].map(Tp);
  // Fuß der Normalenvektoren neben der Mitte (dort steht der Name der Fläche)
  const f1 = Tp(add([0.95, 0, 0], mul(w1, L * 0.5))), f2 = Tp(add([0.95, 0, 0], mul(w2, L * 0.5)));
  const N1 = T(n1), N2 = T(n2), W1 = T(w1), W2 = T(w2), E = T([1, 0, 0]);
  // Blick: beide Flächen deutlich flächig, Normalenvektoren kaum verkürzt, Kante im Bild etwa waagerecht (Dach) bzw. senkrecht (Wand)
  let view = { az: 30, el: 22 }, best = -Infinity;
  // Dach: beide Flächen von oben (außen) gesehen – dann überdecken sie sich im Bild nicht, beide Fußpunkte sind sichtbar
  const O1 = T([0, -Math.cos(h), Math.sin(h)]), O2 = T([0, Math.cos(h), Math.sin(h)]);
  // Dach: Normalenvektoren möglichst wenig verkürzt (erst streng, sonst etwas lockerer)
  for (const lim of kind === "roof" ? [0.8, 0.9] : [0.82]) if (best === -Infinity) for (let el = 12; el <= (kind === "roof" ? 60 : 50); el += 2) for (let az = -180; az < 180; az += 5) {
    const a = rad(az), e = rad(el);
    const V = [Math.cos(e) * Math.sin(a), -Math.cos(e) * Math.cos(a), Math.sin(e)];
    const R = [Math.cos(a), Math.sin(a), 0], U = [-Math.sin(e) * Math.sin(a), Math.sin(e) * Math.cos(a), Math.cos(e)];
    const c1 = Math.abs(dot(V, N1)), c2 = Math.abs(dot(V, N2));
    if (Math.max(c1, c2) > lim) continue;
    if (kind === "roof" && (dot(V, O1) < 0.25 || dot(V, O2) < 0.25)) continue;
    const ex = Math.abs(dot(E, R)), ey = Math.abs(dot(E, U)), tilt = Math.atan2(kind === "roof" ? ey : ex, kind === "roof" ? ex : ey);
    if (tilt > rad(kind === "roof" ? 45 : 70)) continue;
    // nach außen gerichtete Normalenvektoren zeigen im Bild nach oben (Dach)
    if (kind === "roof" && (dot(N1, U) < 0.1 || (!in2 && dot(N2, U) < 0.1))) continue;
    // Wände: flacher Blick, waagerechte Normalenvektoren zeigen im Bild kaum nach unten
    if (kind === "wall" && (el > 24 || dot(N1, U) < -0.35 || (!in2 && dot(N2, U) < -0.35))) continue;
    // die Flächen liegen im Bild nebeneinander, nicht übereinander
    const m1 = q1.reduce((t, p) => add(t, p), [0, 0, 0] as P3), m2 = q2.reduce((t, p) => add(t, p), [0, 0, 0] as P3);
    const dm = sub(m1, m2);
    if (Math.hypot(dot(dm, R), dot(dm, U)) / 4 < 1.1) continue;
    // etwas entlang der Kante blicken: der Knick zwischen den Flächen ist sichtbar
    // Dach: Flächen deutlich flächig und Normalenvektoren deutlich lang (beides um 0,55); Wände wie bisher
    const sc = (kind === "roof" ? -(Math.abs(c1 - 0.55) + Math.abs(c2 - 0.55)) : Math.min(c1, c2)) + 0.35 * Math.abs(dot(V, E)) - tilt * 0.1;
    if (sc > best) { best = sc; view = { az, el }; }
  }
  return {
    t: "solid3d", view,
    planes: [{ points: q1, label: names[0], color: "accent" }, { points: q2, label: names[1], color: "coral" }],
    // zweiter Schenkel der rechten Winkel: kurze Linie in der Fläche (Fallinie) vom Fußpunkt aus
    segments: [{ from: Tp(e0), to: Tp(e1), color: "g3" }, { from: r2(add(f1, mul(O1, 0.03))), to: r2(add(add(f1, mul(W1, 0.7)), mul(O1, 0.03))), color: "muted" }, { from: r2(add(f2, mul(O2, 0.03))), to: r2(add(add(f2, mul(W2, 0.7)), mul(O2, 0.03))), color: "muted" }],
    vectors: [{ at: f1, v: r2(mul(N1, 1.6)), label: "$\\vec{n}_1$", color: "g1" }, { at: f2, v: r2(mul(N2, 1.6)), label: "$\\vec{n}_2$", color: "g2" }],
    rights: [{ at: f1, a: r2(add(f1, N1)), b: r2(add(f1, W1)) }, { at: f2, a: r2(add(f2, N2)), b: r2(add(f2, W2)) }],
  };
}

/** Zwei Geraden g, h schneiden sich in S; Richtungsvektoren u, v als Pfeile, Schnittwinkel α (ohne Wert) – ohne Achsen */
export function crossLinesFig(): Solid3Content {
  const S: P3 = [0, 0, 0];
  // fast in der Bildebene (Blick az 20°, el 22°), Winkel etwa 56°
  const u: P3 = [1.8, 0.9, 0.56], v: P3 = [0.32, 0.87, 1.76];
  return {
    t: "solid3d", view: { az: 20, el: 22 },
    lines: [{ p: S, u, range: [-1, 1.4], label: "g", color: "g1" }, { p: S, u: v, range: [-1, 1.4], label: "h", color: "g2" }],
    vectors: [{ at: S, v: u, label: "$\\vec{u}$", color: "g1" }, { at: S, v, label: "$\\vec{v}$", color: "g2" }],
    points: [{ at: S }],
    angles: [{ at: S, a: u, b: v, label: "α" }],
  };
}

/** flacher Blick (az, el), bei dem das Ebenenstück mit Normalenrichtung n schräg (nicht von der Kante, nicht von oben) gesehen wird – Senkrechte bleiben als Senkrechte erkennbar */
function viewFor(n: readonly number[], ok: (V: number[], R: number[], U: number[]) => boolean = () => true): { az: number; el: number } {
  const nh = unit(n);
  for (const el of [14, 20, 26]) for (const az of [28, 50, 10, 70, -15, 100, 130, -40, 160, 200, 250, 300]) {
    const a = rad(az), e = rad(el);
    const V = [Math.cos(e) * Math.sin(a), -Math.cos(e) * Math.cos(a), Math.sin(e)];
    const R = [Math.cos(a), Math.sin(a), 0], U = [-Math.sin(e) * Math.sin(a), Math.sin(e) * Math.cos(a), Math.cos(e)];
    const c = Math.abs(dot(V, nh));
    if (c >= 0.3 && c <= 0.85 && ok(V, R, U)) return { az, el };
  }
  return { az: 28, el: 20 };
}

/** Ebene E schneidet eine waagerecht gezeichnete Ebene (z. B. Koordinatenebene) unter dem Winkel deg: Schnittgerade, Winkel mit Wert (gegeben) */
export function planesAngleFig(deg: number, names: [string, string], second?: string): Solid3Content {
  const a = rad(deg), d: P3 = [Math.cos(a), 0, Math.sin(a)];
  // Grundstück ohne Namen im Bild (er stand stets an der Schnittgeraden bzw. auf E; die Bildunterschrift nennt es), schräges
  // Stück weit nach oben (sein Name im Inneren über der Schnittgeraden)
  const base: P3[] = [[-3.4, -2.6, 0], [1.6, -2.6, 0], [1.6, 2.6, 0], [-3.4, 2.6, 0]];
  const at = (t: number, y: number): P3 => r2([d[0] * t, y, d[2] * t]);
  const tilt = [at(-0.6, -2.2), at(3.8, -2.2), at(3.8, 2.2), at(-0.6, 2.2)];
  // Blick: beide Stücke flächig, das schräge Stück steigt im Bild deutlich quer zur Schnittgeraden an (sonst steht der Name E
  // auf der Schnittgeraden), der Winkel zwischen schrägem Stück und Grundstück ist offen zu sehen
  const nt = [-Math.sin(a), 0, Math.cos(a)];
  // mit gespiegelter zweiter Ebene (Lösungsweg) bleibt der bewährte feste Blick
  let view = { az: 30, el: 18 }, vs = second ? Infinity : -Infinity;
  if (!second) for (let el = 15; el <= 35; el += 5) for (let az = 0; az < 360; az += 10) {
    const pr = projFromView({ az, el });
    const S2 = (v: readonly number[]) => [dot(pr.R, v), dot(pr.U, v)];
    const ly = S2([0, 1, 0]), dd = S2(d), dx = S2([1, 0, 0]);
    const nrm = (v: number[]) => Math.hypot(v[0], v[1]) || 1;
    const sinS = (p: number[], q: number[]) => Math.abs(p[0] * q[1] - p[1] * q[0]) / (nrm(p) * nrm(q));
    // auch der Winkelbogen (Ebene quer zur Schnittgeraden) nicht von der Kante gesehen
    const sc = Math.min(sinS(dd, ly) * nrm(dd), Math.abs(dot(pr.V, nt)), Math.abs(pr.V[2]), sinS(dd, dx), 0.8 * nrm(ly), 1.3 * Math.abs(pr.V[1])) - Math.abs(el - 20) / 400;
    if (sc > vs) { vs = sc; view = { az, el }; }
  }
  // Winkelbogen an der dem Betrachter zugewandten Kante der Schnittgeraden
  const Q: P3 = [0, projFromView(view).V[1] > 0 ? 1.9 : -1.9, 0];
  return {
    t: "solid3d", view,
    // second: gespiegelte Ebene (anderes Vorzeichen des Parameters, gleicher Winkel) gestrichelt
    planes: [{ points: base, color: "aux" }, { points: tilt, label: names[0], color: "accent" }, ...(second ? [{ points: tilt.map((q) => r2([-q[0], q[1], q[2]])), label: second, color: "coral" as const, dashed: true }] : [])],
    segments: [{ from: [0, -2.6, 0], to: [0, 2.6, 0], color: "g3" }],
    angles: [{ at: Q, a: add(Q, mul(d, 1.6)), b: add(Q, [1.6, 0, 0]), label: `${deg}°`, r: 1.1 }],
  };
}

// ===========================================================================
// Sachskizzen (Koordinaten in m) – ohne Achsen, Lage wie in der Aufgabe

/**
 * Hang E: n·x = d als Ebenenstück, senkrechter Mast vom Fußpunkt F (auf E unter S) bis zur Spitze S, Seile von S zu den
 * Ankerpunkten. Keine Winkel, keine Maße. null, wenn E senkrecht steht.
 */
export function hangFig(E: { n: readonly number[]; d: number }, S: readonly number[], anchors: { at: readonly number[]; label: string }[]): Solid3Content | null {
  if (Math.abs(E.n[2]) < EPS) return null;
  const F: P3 = r2([S[0], S[1], (E.d - E.n[0] * S[0] - E.n[1] * S[1]) / E.n[2]]);
  const on = [F, ...anchors.map((a) => [...a.at] as P3)];
  const c = mul(on.reduce((s, p) => add(s, p), [0, 0, 0] as P3), 1 / on.length);
  const h = Math.max(...on.map((p) => Math.hypot(...sub(p, c)))) + 1.5;
  const Sp = [...S] as P3;
  return {
    // Seile im Bild nicht (fast) auf dem Mast: Bildrichtung jedes Seils mindestens 12° gegen die Senkrechte
    t: "solid3d", view: viewFor(E.n, (_V, R, U) => anchors.every((an) => { const w = sub(an.at, Sp); const x = dot(w, R), y = dot(w, U); return Math.abs(Math.atan2(x, -y)) > rad(12); })),
    planes: [squareAt(c, E.n, h, { color: "accent", label: "E" })],
    points: [{ at: Sp, label: "S" }, { at: F, hollow: true }, ...anchors.map((a) => ({ at: [...a.at] as P3, label: a.label }))],
    segments: [{ from: F, to: Sp, color: "g3", label: "Mast" }, ...anchors.map((a) => ({ from: Sp, to: [...a.at] as P3, color: "coral" as const }))],
  };
}

/**
 * Boden als Ebenenstück, Strecke A → B (Rampe, Kabelkanal …), Höhe von B als Lot, Winkel α an A zur Waagerechten. Höhe
 * überhöht (Faktor k ≥ 1, sodass der Winkel im Bild etwa 25° hat) – dann mit Hinweis „nicht maßstäblich“.
 */
export function rampFigs(A: readonly number[], B: readonly number[]): { fig: Solid3Content; scaled: boolean } {
  const dx = Math.hypot(B[0] - A[0], B[1] - A[1]), dz = B[2] - A[2];
  const k = Math.max(1, Math.min(3, Math.tan(rad(25)) * dx / Math.max(dz, 1e-6)));
  const Ap: P3 = [A[0], A[1], A[2] * k], Bp: P3 = r2([B[0], B[1], B[2] * k]), Bf: P3 = [B[0], B[1], 0];
  // Boden zur Seite hin größer: Sein Name in der Mitte liegt nicht auf der Strecke A–Fußpunkt
  const px = B[1] - A[1], py = -(B[0] - A[0]), pl = Math.hypot(px, py) || 1;
  const xs = [A[0], B[0], A[0] + (5 * px) / pl, B[0] + (5 * px) / pl], ys = [A[1], B[1], A[1] + (5 * py) / pl, B[1] + (5 * py) / pl];
  const lo = [Math.min(...xs) - 1.5, Math.min(...ys) - 1.5], hi = [Math.max(...xs) + 1.5, Math.max(...ys) + 1.5];
  const ground: P3[] = [[lo[0], lo[1], 0], [hi[0], lo[1], 0], [hi[0], hi[1], 0], [lo[0], hi[1], 0]];
  return {
    scaled: k > 1.05,
    fig: {
      t: "solid3d", view: { az: 28, el: 18 },
      planes: [{ points: ground, color: "aux" }],
      points: [{ at: Ap, label: "A", place: "w" as const }, { at: Bp, label: "B" }],
      segments: [{ from: Ap, to: Bp, color: "coral" }, { from: Bp, to: Bf, dashed: true, color: "g3", label: "Höhe" }, { from: Ap, to: Bf, dashed: true, color: "g3" }],
      // Bogen etwa ein Drittel der waagerechten Strecke: auch am Handy gut zu sehen; größer nicht (sonst steht α bei kleinen
      // Winkeln nicht mehr im Winkelraum, sondern unter der Waagerechten)
      angles: [{ at: Ap, a: Bp, b: Bf, label: "α", r: Math.round(dx * 0.32 * 100) / 100 }],
      rights: [{ at: Bf, a: Bp, b: Ap }],
    },
  };
}
