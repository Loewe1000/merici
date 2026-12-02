// Geometrie der Feldlinienbilder (Format „feldlinien“): Feldlinien und Feldrichtung für Stabmagnet, Hufeisenmagnet, Erde, Spule, geraden Leiter,
// Plattenkondensator und Punktladungen. Zeichenfläche 400 × 300 (x nach rechts, y nach UNTEN wie in SVG). Winkel in Grad zählen mathematisch
// (gegen den Uhrzeigersinn von rechts), die Rechnung steckt hier, damit Anzeige und Prüfung dieselben Zahlen haben.
// Magnete, Spule, Erde und Ladungen werden als Polpaare bzw. Punktladungen gerechnet (Feld = Summe q·r/|r|³), die Linien mit Runge-Kutta
// von den Polen aus verfolgt. Jede zweite Linie wird für die Aufgabe „Richtung ergänzen“ umgekehrt gespeichert (dir = −1).
import type { FeldQuelle } from "../types";

export type P = [number, number];
export const FELD_B = 400;
export const FELD_H = 300;

interface Ladung { x: number; y: number; q: number }

/** eine Linie als Punktfolge; dir = 1: gespeichert in Feldrichtung, −1: gegen die Feldrichtung gespeichert */
export interface FeldLinie { pts: P[]; dir: 1 | -1 }

/** Körper der Zeichnung (Anzeige): Rechtecke, Pole, Kreis usw. */
export interface FeldKoerper {
  art: FeldQuelle["art"];
  /** Rechtecke: [x, y, b, h, Beschriftung "N"/"S"/""] */
  rechtecke: { x: number; y: number; b: number; h: number; pol?: "N" | "S" | "+" | "-" }[];
  /** Pole und Ladungen als Punkte mit Beschriftung */
  punkte: { x: number; y: number; text: string }[];
  /** Hufeisen: Pfad der Mittellinie */
  huf?: P[];
  /** Erde: Mittelpunkt und Radius */
  kreis?: { x: number; y: number; r: number };
  /** Spule: Bereich der Windungen und Stromrichtung vorne ("oben"/"unten") */
  spule?: { x: number; y: number; b: number; h: number; vorne: "oben" | "unten" };
  /** Leiter: Strom hinein/heraus */
  leiter?: { x: number; y: number; strom: "hinein" | "heraus" };
}

const lade = (x: number, y: number, q: number): Ladung => ({ x, y, q });

function feldB(lad: readonly Ladung[], x: number, y: number): P {
  let bx = 0, by = 0;
  for (const l of lad) {
    const dx = x - l.x, dy = y - l.y, r2 = dx * dx + dy * dy + 1e-6, r3 = r2 * Math.sqrt(r2);
    bx += (l.q * dx) / r3; by += (l.q * dy) / r3;
  }
  return [bx, by];
}
const unit = (v: P): P => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };

/** Linie von p aus in (sign=1) oder gegen (sign=−1) die Feldrichtung verfolgen, bis Senke, Rand oder Sperrbereich */
function verfolge(lad: readonly Ladung[], start: P, sign: 1 | -1, stop: (x: number, y: number) => boolean, senke: readonly Ladung[], schritt = 3, max = 900): P[] {
  const pts: P[] = [start];
  let p = start;
  const f = (x: number, y: number): P => { const u = unit(feldB(lad, x, y)); return [u[0] * sign, u[1] * sign]; };
  for (let i = 0; i < max; i++) {
    const k1 = f(p[0], p[1]);
    const k2 = f(p[0] + (k1[0] * schritt) / 2, p[1] + (k1[1] * schritt) / 2);
    const k3 = f(p[0] + (k2[0] * schritt) / 2, p[1] + (k2[1] * schritt) / 2);
    const k4 = f(p[0] + k3[0] * schritt, p[1] + k3[1] * schritt);
    p = [p[0] + (schritt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), p[1] + (schritt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
    if (p[0] < 4 || p[0] > FELD_B - 4 || p[1] < 4 || p[1] > FELD_H - 4) { pts.push(p); break; }
    if (senke.some((s) => Math.hypot(p[0] - s.x, p[1] - s.y) < 8)) { pts.push(p); break; }
    if (stop(p[0], p[1])) break;
    pts.push(p);
  }
  return pts;
}

/** Linie endet im Bild (an einer Senke), nicht am Rand: nur solche Linien werden bei Quellen mit Plus und Minus gezeichnet (geschlossene Schleifen) */
const imBild = (pts: readonly P[]): boolean => { const e = pts[pts.length - 1]!; return e[0] > 6 && e[0] < FELD_B - 6 && e[1] > 6 && e[1] < FELD_H - 6; };
const rund = (pts: P[]): P[] => pts.map((p) => [Number(p[0].toFixed(1)), Number(p[1].toFixed(1))] as P);
const grad = (g: number) => (g * Math.PI) / 180;

/** Pole eines Magneten (Stab, Spule): N und S in Zeichenkoordinaten */
function magnetPole(art: "stab" | "spule" | "hufeisen", nord: "links" | "rechts"): { n: Ladung; s: Ladung } {
  const [xl, xr, y] = art === "stab" ? [132, 268, 150] : art === "spule" ? [124, 276, 150] : [155, 245, 104];
  return nord === "links" ? { n: lade(xl, y, 1), s: lade(xr, y, -1) } : { n: lade(xr, y, 1), s: lade(xl, y, -1) };
}

/** Nordseite der Spule aus der Stromrichtung in den vorderen Windungen (Rechte-Hand-Regel: Finger in Stromrichtung, Daumen zum Nordpol) */
export const spuleNord = (vorne: "oben" | "unten"): "links" | "rechts" => (vorne === "oben" ? "links" : "rechts");

/** Pole zweier Stabmagnete in einer Reihe, von links nach rechts: außen links, innen links, innen rechts, außen rechts */
const PAAR_X = [76, 174, 226, 324] as const;
function paarBuchstaben(mitte: "SN" | "NS" | "NN" | "SS"): ("N" | "S")[] {
  const a = mitte[0] as "N" | "S", b = mitte[1] as "N" | "S";
  const gegen = (p: "N" | "S"): "N" | "S" => (p === "N" ? "S" : "N");
  return [gegen(a), a, b, gegen(b)];
}
const paarPole = (mitte: "SN" | "NS" | "NN" | "SS"): Ladung[] => paarBuchstaben(mitte).map((p, i) => lade(PAAR_X[i]!, 150, p === "N" ? 1 : -1));

function ladungsPositionen(l: readonly ("+" | "-")[]): Ladung[] {
  const xs = l.length === 1 ? [200] : l.length === 2 ? [130, 270] : [90, 200, 310];
  return l.map((v, i) => lade(xs[i]!, 150, v === "+" ? 1 : -1));
}

export function feldKoerper(q: FeldQuelle): FeldKoerper {
  switch (q.art) {
    case "stab": {
      const { n } = magnetPole("stab", q.nord);
      const nordLinks = n.x < 200;
      return { art: "stab", rechtecke: [{ x: 120, y: 134, b: 80, h: 32, pol: nordLinks ? "N" : "S" }, { x: 200, y: 134, b: 80, h: 32, pol: nordLinks ? "S" : "N" }], punkte: [] };
    }
    case "spule": {
      return { art: "spule", rechtecke: [], punkte: [], spule: { x: 110, y: 122, b: 180, h: 56, vorne: q.vorne } };
    }
    case "hufeisen": {
      const { n } = magnetPole("hufeisen", q.nord);
      const nordLinks = n.x < 200;
      return {
        art: "hufeisen", rechtecke: [{ x: 140, y: 88, b: 30, h: 42, pol: nordLinks ? "N" : "S" }, { x: 230, y: 88, b: 30, h: 42, pol: nordLinks ? "S" : "N" }],
        punkte: [], huf: [[155, 130], [155, 190], [200, 216], [245, 190], [245, 130]],
      };
    }
    case "paar": {
      const b = paarBuchstaben(q.mitte);
      return {
        art: "paar", punkte: [],
        rechtecke: [{ x: 80, y: 134, b: 45, h: 32, pol: b[0] }, { x: 125, y: 134, b: 45, h: 32, pol: b[1] }, { x: 230, y: 134, b: 45, h: 32, pol: b[2] }, { x: 275, y: 134, b: 45, h: 32, pol: b[3] }],
      };
    }
    case "erde": return { art: "erde", rechtecke: [], punkte: [{ x: 200, y: 117, text: "N" }, { x: 200, y: 183, text: "S" }], kreis: { x: 200, y: 150, r: 62 } };
    case "leiter": return { art: "leiter", rechtecke: [], punkte: [], leiter: { x: 200, y: 150, strom: q.strom } };
    case "kondensator": {
      const oben = q.plus === "oben";
      return { art: "kondensator", rechtecke: [{ x: 90, y: 66, b: 220, h: 10, pol: oben ? "+" : "-" }, { x: 90, y: 224, b: 220, h: 10, pol: oben ? "-" : "+" }], punkte: [] };
    }
    case "ladungen": return { art: "ladungen", rechtecke: [], punkte: ladungsPositionen(q.ladungen).map((l) => ({ x: l.x, y: l.y, text: l.q > 0 ? "+" : "−" })) };
  }
}

/** kubische Bézierkurve p0, c1, c2, p3 in n Schritten (ohne den ersten Punkt) */
function bezier(p0: P, c1: P, c2: P, p3: P, n: number): P[] {
  const out: P[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1]]);
  }
  return out;
}

/** Feldlinie eines Stab- oder Spulenmagneten: verlässt die Nordfläche (x = xn) waagerecht, steigt (h > 0 nach oben, h < 0 nach unten im Bild) über die Mitte und tritt waagerecht in die Südfläche (x = xs) ein */
function schleife(xn: number, xs: number, y0: number, h: number): P[] {
  const xm = (xn + xs) / 2, a = Math.abs(h), ex = 26 + 0.35 * a, g = 46 + 0.4 * a, ya = y0 - h;
  const links = bezier([xn, y0], [xn - ex, y0], [xm - g, ya], [xm, ya], 20);
  const rechts = bezier([xm, ya], [xm + g, ya], [xs + ex, y0], [xs, y0], 20);
  return rund([[xn, y0], ...links, ...rechts]);
}

/** Bogen des Hufeisenmagneten: steigt senkrecht von der Nordfläche (x, y0) um h hoch und läuft zur gespiegelten Südfläche */
function huefBogen(x: number, y0: number, h: number): P[] {
  const xm = 200, ya = y0 - h, g = 0.55 * (xm - x);
  const links = bezier([x, y0], [x, y0 - 0.65 * h], [xm - g, ya], [xm, ya], 18);
  const rechts = bezier([xm, ya], [xm + g, ya], [400 - x, y0 - 0.65 * h], [400 - x, y0], 18);
  return rund([[x, y0], ...links, ...rechts]);
}

function linienDerQuelle(q: FeldQuelle): { pts: P[] }[] {
  switch (q.art) {
    case "stab": case "spule": case "hufeisen": {
      const nord = q.art === "spule" ? spuleNord(q.vorne) : q.nord;
      const spiegel = nord === "rechts"; // Bild für Nordpol links bauen, bei Nordpol rechts an x = 200 spiegeln
      const spg = (pts: P[]): P[] => (spiegel ? pts.map((p) => [400 - p[0], p[1]] as P) : pts);
      const aussen: { pts: P[] }[] = [];
      if (q.art === "hufeisen") {
        // Bögen von der Nordfläche (oben) über den Magneten zur Südfläche, innen gerade Linien zwischen den Polflächen
        for (const [x, h] of [[146, 76], [155, 54], [164, 32]] as const) aussen.push({ pts: spg(huefBogen(x, 86, h)) });
        for (const y of [96, 106, 116]) aussen.push({ pts: spg([[174, y], [226, y]]) });
        return aussen;
      }
      const [xn, xs, yc] = q.art === "stab" ? [117, 283, 150] : [107, 293, 150];
      for (const [d, h] of [[5, 52], [10, 82], [14, 112]] as const) {
        aussen.push({ pts: spg(schleife(xn, xs, yc - d, h)) });
        aussen.push({ pts: spg(schleife(xn, xs, yc + d, -h)) });
      }
      // Linien im Inneren: Südpol → Nordpol
      const ys = q.art === "stab" ? [143, 157] : [136, 150, 164];
      const innen: { pts: P[] }[] = ys.map((y) => ({ pts: spg([[xs - 8, y], [xn + 8, y]]) }));
      return [...aussen, ...innen];
    }
    case "paar": {
      const lad = paarPole(q.mitte), senken = lad.filter((l) => l.q < 0);
      const out: { pts: P[] }[] = [];
      lad.forEach((l, i) => {
        if (l.q < 0) return;
        const nachRechts = i === 1 || i === 3 ? 1 : -1; // vom Magneten weg
        for (const w of [-95, -55, 0, 55, 95]) {
          const a = grad(w);
          const pts = verfolge(lad, [l.x + 12 * Math.cos(a) * nachRechts, l.y - 12 * Math.sin(a)], 1, () => false, senken, 3);
          if (pts.length > 8) out.push({ pts: rund(pts) });
        }
      });
      // im Inneren der Magnete: Südpol → Nordpol
      for (const [i, j] of [[0, 1], [2, 3]] as const) {
        const nordIstRechts = lad[j]!.q > 0;
        const xs = nordIstRechts ? [PAAR_X[i]! + 8, PAAR_X[j]! - 8] : [PAAR_X[j]! - 8, PAAR_X[i]! + 8];
        for (const y of [143, 157]) out.push({ pts: [[xs[1]!, y], [xs[0]!, y]] as P[] });
      }
      return out;
    }
    case "erde": {
      // Dipolfeld: r = r0·sin²φ (φ von der Südachse nach unten gemessen); außen von Süden nach Norden, links und rechts
      const out: { pts: P[] }[] = [];
      for (const r0 of [84, 108, 138, 172]) {
        const phi0 = Math.asin(Math.sqrt(63 / r0));
        for (const seite of [1, -1]) {
          const pts: P[] = [];
          for (let i = 0; i <= 40; i++) {
            const phi = phi0 + ((Math.PI - 2 * phi0) * i) / 40;
            const r = r0 * Math.sin(phi) ** 2;
            pts.push([200 + seite * r * Math.sin(phi), 150 + r * Math.cos(phi)]);
          }
          out.push({ pts: rund(pts) });
        }
      }
      return out;
    }
    case "leiter": {
      const out: { pts: P[] }[] = [];
      const gegen = q.strom === "heraus"; // heraus: gegen den Uhrzeigersinn
      // jeder Kreis beginnt an anderer Stelle, damit die Richtungsmarken (in der Mitte der Linie) an verschiedenen Orten sitzen
      for (const [k, r] of ([38, 72, 106, 138] as const).entries()) {
        const pts: P[] = [];
        const w0 = -90 + [0, 120, 240, 60][k]!;
        for (let w = w0; w <= w0 + 360; w += 6) {
          const a = grad(gegen ? w : 180 - w); // hinein: im Uhrzeigersinn
          pts.push([Number((200 + r * Math.cos(a)).toFixed(1)), Number((150 - r * Math.sin(a)).toFixed(1))]);
        }
        out.push({ pts });
      }
      return out;
    }
    case "kondensator": {
      const nachUnten = q.plus === "oben";
      const out: { pts: P[] }[] = [];
      for (const x of [112, 142, 172, 202, 232, 262, 292]) {
        const pts: P[] = nachUnten ? [[x, 78], [x, 222]] : [[x, 222], [x, 78]];
        out.push({ pts });
      }
      // gebogene Randlinien
      for (const [x0, bog] of [[96, -18], [304, 18]] as [number, number][]) {
        const pts: P[] = [];
        for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([Number((x0 + bog * Math.sin(Math.PI * u)).toFixed(1)), Number((nachUnten ? 78 + 144 * u : 222 - 144 * u).toFixed(1))]); }
        out.push({ pts });
      }
      return out;
    }
    case "ladungen": {
      const lad = ladungsPositionen(q.ladungen);
      const plus = lad.filter((l) => l.q > 0), minus = lad.filter((l) => l.q < 0);
      const out: { pts: P[] }[] = [];
      const stop = () => false;
      if (plus.length) {
        const winkel = minus.length ? [-100, -75, -55, -35, -15, 15, 35, 55, 75, 100] : [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5];
        for (const l of plus) for (const w of winkel) {
          // bei Plus und Minus: vom Pluspol zum Minuspol hin geöffnet (Winkel 0 = zur Seite des anderen Pols)
          const nachMinus = minus.length ? (minus[0]!.x > l.x ? 1 : -1) : 1;
          const a = minus.length ? grad(w) : grad(w);
          const dx = Math.cos(a) * nachMinus, dy = -Math.sin(a);
          const pts = verfolge(lad, [l.x + 12 * dx, l.y + 12 * dy], 1, stop, minus, 3);
          if (pts.length > 8 && (!minus.length || imBild(pts))) out.push({ pts: rund(pts) });
        }
      } else {
        for (const l of minus) for (let k = 0; k < 8; k++) {
          const a = grad(22.5 + 45 * k);
          const pts = verfolge(lad, [l.x + 12 * Math.cos(a), l.y - 12 * Math.sin(a)], -1, stop, [], 3).reverse();
          if (pts.length > 8) out.push({ pts: rund(pts) });
        }
      }
      return out;
    }
  }
}

/** Feldlinien der Quelle; jede zweite ist gegen die Feldrichtung gespeichert (dir = −1), damit die Richtungsaufgabe nicht von der Zeichenrichtung abhängt */
export function feldLinien(q: FeldQuelle): FeldLinie[] {
  return linienDerQuelle(q).map((l, i) => (i % 2 === 1 ? { pts: [...l.pts].reverse(), dir: -1 as const } : { pts: l.pts, dir: 1 as const }));
}

/** Länge einer Linie */
export const linienLaenge = (pts: readonly P[]): number => pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1]) : 0), 0);

/** Marke einer Linie: Punkt in der Mitte der Länge und Einheitsvektor der gespeicherten Richtung */
export function linienMarke(pts: readonly P[]): { x: number; y: number; tx: number; ty: number } {
  const halb = linienLaenge(pts) / 2;
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (acc + d >= halb && d > 0) {
      const t = (halb - acc) / d;
      return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, tx: (b[0] - a[0]) / d, ty: (b[1] - a[1]) / d };
    }
    acc += d;
  }
  const a = pts[0]!, b = pts[pts.length - 1]!;
  const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, tx: (b[0] - a[0]) / n, ty: (b[1] - a[1]) / n };
}

/** Feldrichtung an einem Punkt in Grad (mathematisch, 0° nach rechts, 90° nach oben); für magnetische Quellen */
export function feldWinkel(q: FeldQuelle, x: number, y: number): number {
  let v: P;
  switch (q.art) {
    case "stab": case "spule": case "hufeisen": {
      const nord = q.art === "spule" ? spuleNord(q.vorne) : q.nord;
      const { n, s } = magnetPole(q.art, nord);
      const innenSpule = q.art === "spule" && x > 110 && x < 290 && y > 122 && y < 178;
      v = innenSpule ? [n.x - s.x, 0] : feldB([n, s], x, y);
      break;
    }
    case "erde": v = feldB([lade(200, 180, 1), lade(200, 120, -1)], x, y); break;
    case "paar": v = feldB(paarPole(q.mitte), x, y); break;
    case "leiter": {
      const dx = x - 200, dy = y - 150; // Strom heraus: Feldlinien gegen den Uhrzeigersinn (Tangente in SVG-Koordinaten (dy, −dx)), hinein: im Uhrzeigersinn
      v = q.strom === "heraus" ? [dy, -dx] : [-dy, dx];
      break;
    }
    case "kondensator": v = [0, q.plus === "oben" ? 1 : -1]; break;
    case "ladungen": v = feldB(ladungsPositionen(q.ladungen), x, y); break;
  }
  return ((Math.atan2(-v[1], v[0]) * 180) / Math.PI + 360) % 360;
}

/**
 * Prüfpunkte für Kompassnadeln: gute Stellen (Feld deutlich, nicht auf dem Magneten) je Quelle. Bei Stab, Hufeisen, Erde und Spule liegt jeder
 * Platz auf einer gezeichneten Feldlinie (höchstens 6 Einheiten daneben, Linienrichtung und Feldrichtung weichen höchstens 12° ab) und erfüllt die
 * Abstandsregeln der Eigenprüfung (zeichnen.selftest.ts: Rand, Abstand zu Magnet und Erde, Nadeln mindestens 70 auseinander). Beim Hufeisen liegt
 * die erste Nadel zwischen den Polflächen.
 */
export function nadelPlaetze(q: FeldQuelle): P[] {
  switch (q.art) {
    case "stab": return [[198, 58], [188, 202], [218, 270]];
    case "hufeisen": return [[200, 106], [154, 42], [246, 42]];
    case "erde": return [[94, 104], [306, 196], [354, 108], [46, 192]];
    case "paar": return q.mitte === "SN" || q.mitte === "NS" ? [[200, 150], [200, 70], [200, 232]] : [[200, 84], [200, 216], [110, 66]];
    case "spule": return [[200, 150], [200, 60], [200, 240]];
    case "leiter": return [[200, 90], [275, 150], [200, 210], [125, 150]];
    case "kondensator": return [[200, 150]];
    case "ladungen": return [[200, 60], [200, 240]];
  }
}
