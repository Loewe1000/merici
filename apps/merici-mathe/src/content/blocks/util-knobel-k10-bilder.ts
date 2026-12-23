// Bilder und die Vermutungsfrage für die Knobelaufgaben der Klasse 10 (knobel-k10-k4 bis k7).
// Alle Bilder sind reine Darstellung (keyAs: []), sie zählen nicht zum Fingerabdruck.
// Koordinaten in Kästchen, y nach unten (wie bei t: "figure").

import type { Content, FigureItem, Pt, Rng, Step } from "../types";
import { arcPts, fitFig } from "./util-k10-k4";
import { step } from "./util-k10-k3";
import { shuffle, text, wl } from "./util-knobel-k10";

const pure = (items: FigureItem[]): Content => ({ ...fitFig(items), keyAs: [] });

/** Vermutung ohne Wertung: jede Wahl ist richtig. „Lösung zeigen“ trägt `shown` ein. */
export function guess(rng: Rng, question: string, options: string[], shown: number, before: Content[] = []): Step {
  const mixed = shuffle(rng, options);
  return {
    ...step(`Vermute zuerst: ${question}`, [...before, { t: "choice", options: mixed, answer: [mixed.indexOf(options[shown])], free: true }],
      "Hier gibt es kein richtig oder falsch. Wähle, was dir am wahrscheinlichsten vorkommt.",
      "Die Rechnung in den nächsten Schritten zeigt, was wirklich passiert.",
      [wl("Vermutung", "Jede Wahl ist in Ordnung. Rechne weiter und vergleiche mit deiner Vermutung.")]),
    hintRetry: "Stell dir die Situation genau vor. Entscheide dich einfach.",
  };
}

/** Erzählender Einstieg als eigener Absatz */
export const story = (s: string): Content => text(s);

// ---------------------------------------------------------------------------
// Kreise

/** Erde (bzw. Ball) mit Seil, das ringsum absteht (übertrieben gezeichnet) */
export function ropeFig(body: string): Content {
  const c: Pt = [0, 0];
  return pure([
    { k: "circle", center: c, r: 3.6, fill: true },
    { k: "circle", center: c, r: 5, color: "coral" },
    { k: "segment", from: [0, -3.6], to: [0, -5], label: "Abstand", color: "coral" },
    { k: "text", at: [0, 0.3], text: body },
    { k: "text", at: [0, 5.7], text: "Seil" },
  ]);
}

/** Quadratische Erde mit Seil: eckig (Ecken spitz) oder mit Viertelkreisen um die Ecken */
export function squareRopeFig(rounded: boolean): Content {
  const s = 3.5, x = 1.3;
  const earth: Pt[] = [[-s, -s], [s, -s], [s, s], [-s, s]];
  const rope: Pt[] = rounded
    ? [...arcPts([s, -s], x, 0, 90), ...arcPts([-s, -s], x, 90, 90), ...arcPts([-s, s], x, 180, 90), ...arcPts([s, s], x, 270, 90)]
    : [[-s - x, -s - x], [s + x, -s - x], [s + x, s + x], [-s - x, s + x]];
  return pure([
    { k: "polygon", points: earth, fill: true },
    { k: "polygon", points: rope, fill: false, color: "coral" },
    { k: "segment", from: [s, 0], to: [s + x, 0], label: "x", color: "coral" },
    { k: "text", at: [0, 0.3], text: "Erde" },
  ]);
}

/** Pizzen maßstäblich: `small` kleine nebeneinander, darunter eine große (mit `big` als eigener Beschriftung) */
export function pizzaFig(d1: number, d2: number, small: number, big = `${d2} cm`): Content {
  const k = 5.5 / Math.max(d1 * small, d2);
  const r1 = (d1 / 2) * k * 1.6, r2 = (d2 / 2) * k * 1.6;
  const items: FigureItem[] = [];
  for (let i = 0; i < small; i++) {
    const x = (i - (small - 1) / 2) * (2 * r1 + 0.6);
    items.push({ k: "circle", center: [x, 0], r: r1, fill: true }, { k: "text", at: [x, 0.3], text: `${d1} cm` });
  }
  const y = r1 + r2 + 0.8;
  items.push({ k: "circle", center: [0, y], r: r2, color: "coral" }, { k: "text", at: [0, y + 0.3], text: big });
  return pure(items);
}

/** Zwei gleich große Kartons mit n1 × n1 und n2 × n2 Münzen im Quadratraster */
export function boxesFig(n1: number, n2: number, labels = [`${n1 * n1} Münzen`, `${n2 * n2} Münzen`]): Content {
  const s = 6;
  const items: FigureItem[] = [];
  [n1, n2].forEach((n, i) => {
    const x0 = i * (s + 1.2);
    items.push({ k: "polygon", points: [[x0, 0], [x0 + s, 0], [x0 + s, s], [x0, s]], fill: false });
    const r = s / (2 * n);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) items.push({ k: "circle", center: [x0 + r * (2 * a + 1), r * (2 * b + 1)], r, fill: true });
    items.push({ k: "text", at: [x0 + s / 2, s + 0.9], text: labels[i] });
  });
  return pure(items);
}

/** Eine Zelle des Quadratrasters und eine Zelle der versetzten Packung (Münzdurchmesser d) */
export function cellsFig(): Content {
  const d = 5, r = d / 2, h = (d * Math.sqrt(3)) / 2;
  const items: FigureItem[] = [
    { k: "polygon", points: [[0, 0], [d, 0], [d, d], [0, d]], fill: false },
    { k: "arc", center: [0, 0], r, from: 270, to: 360 },
    { k: "arc", center: [d, 0], r, from: 180, to: 270 },
    { k: "arc", center: [d, d], r, from: 90, to: 180 },
    { k: "arc", center: [0, d], r, from: 0, to: 90 },
    { k: "text", at: [r, d + 1], text: "Quadratraster" },
  ];
  const x0 = d + 3, y0 = d;
  items.push(
    { k: "polygon", points: [[x0, y0], [x0 + d, y0], [x0 + r, y0 - h]], fill: false },
    { k: "arc", center: [x0, y0], r, from: 0, to: 60 },
    { k: "arc", center: [x0 + d, y0], r, from: 120, to: 180 },
    { k: "arc", center: [x0 + r, y0 - h], r, from: 240, to: 300 },
    { k: "text", at: [x0 + r, y0 + 1], text: "versetzt" },
  );
  return pure(items);
}

/**
 * Möndchen des Hippokrates: rechtwinkliges Dreieck mit den Katheten a (an A) und b (an B), Hypotenuse unten.
 * Halbkreise über den Katheten nach außen, über der Hypotenuse auf der Seite des Dreiecks.
 */
export function moonsFig(a: number, b: number, labelA: string, labelB: string): Content {
  const c = 10, R = c / 2;
  const h = Math.hypot(a, b);
  // Lage der Ecke C (Mathe-Koordinaten, y nach oben), A = (0,0), B = (c,0)
  const cx = (a * a) / (h * h) * c, cy = (a * b) / (h * h) * c;
  const A: Pt = [0, 0], B: Pt = [c, 0], C: Pt = [cx, cy];
  const O: Pt = [R, 0];
  const flip = (p: Pt): Pt => [p[0], -p[1]];
  const ang = (m: Pt, p: Pt) => (Math.atan2(p[1] - m[1], p[0] - m[0]) * 180) / Math.PI;
  const around = (m: Pt, r: number, from: number, sweep: number): Pt[] =>
    Array.from({ length: 46 }, (_, i) => { const t = ((from + (sweep * i) / 45) * Math.PI) / 180; return [m[0] + r * Math.cos(t), m[1] + r * Math.sin(t)] as Pt; });
  const moon = (P: Pt, Q: Pt, other: Pt): Pt[] => {
    const m: Pt = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
    const r = Math.hypot(P[0] - Q[0], P[1] - Q[1]) / 2;
    const from = ang(m, P);
    // Drehsinn so wählen, dass der Bogen von der dritten Ecke weg zeigt
    const probe = around(m, r, from, 180)[22];
    const sweep = Math.hypot(probe[0] - other[0], probe[1] - other[1]) > Math.hypot(m[0] - other[0], m[1] - other[1]) ? 180 : -180;
    const outer = around(m, r, from, sweep);
    const q = ang(O, Q), p = ang(O, P);
    let back = p - q;
    while (back > 180) back -= 360;
    while (back < -180) back += 360;
    return [...outer, ...around(O, R, q, back)];
  };
  return pure([
    { k: "polygon", points: moon(A, C, B).map(flip), fill: "coral" },
    { k: "polygon", points: moon(C, B, A).map(flip), fill: "coral" },
    { k: "arc", center: O, r: R, from: 0, to: 180 },
    { k: "segment", from: A, to: B, label: "c" },
    { k: "segment", from: A, to: flip(C), label: labelA },
    { k: "segment", from: flip(C), to: B, label: labelB },
    { k: "right-angle", at: flip(C), a: A, b: B },
  ]);
}

// ---------------------------------------------------------------------------
// Kegelglas (Querschnitt, Spitze unten), Flüssigkeit bis zum Anteil f der Höhe

export function glassFig(f: number, label: string): Content {
  const H = 8, W = 3.5;
  const y = H - H * f;
  return pure([
    { k: "polygon", points: [[0, H], [-W * f, y], [W * f, y]], fill: true },
    { k: "segment", from: [-W, 0], to: [0, H] },
    { k: "segment", from: [W, 0], to: [0, H] },
    { k: "segment", from: [-W, 0], to: [W, 0], dashed: true },
    { k: "segment", from: [W + 0.8, H], to: [W + 0.8, y], label, color: "coral" },
    { k: "segment", from: [-W - 0.8, H], to: [-W - 0.8, 0], label: "h" },
  ]);
}

// ---------------------------------------------------------------------------
// Riesenrad mit waagerechter Linie in der Höhe p · R über der Mitte

export function wheelFig(p: number, lineLabel: string): Content {
  const R = 4.5;
  const items: FigureItem[] = [{ k: "circle", center: [0, 0], r: R }];
  for (let i = 0; i < 12; i++) {
    const t = (i * Math.PI) / 6;
    items.push({ k: "segment", from: [0, 0], to: [R * Math.cos(t), R * Math.sin(t)], color: "muted" });
    items.push({ k: "circle", center: [R * Math.cos(t), R * Math.sin(t)], r: 0.35, fill: true });
  }
  items.push(
    { k: "segment", from: [-R - 1.2, -p * R], to: [R + 1.2, -p * R], dashed: true, color: "coral" },
    { k: "text", at: [R + 2.4, -p * R + 0.25], text: lineLabel },
    { k: "segment", from: [-R - 1.2, R + 0.9], to: [R + 1.2, R + 0.9], label: "Boden" },
    { k: "point", at: [0, 0] },
    { k: "text", at: [-0.8, 0.9], text: "M" },
  );
  return pure(items);
}

// ---------------------------------------------------------------------------
// Zahlenstrahl mit den Etappen von Achilles (erste drei Etappen maßstäblich, danach immer dichter)

export function stretchFig(s0: number, q: number, total: number): Content {
  const k = 12 / total;
  const marks = [0, s0, s0 * (1 + q), s0 * (1 + q + q * q)];
  const items: FigureItem[] = [{ k: "segment", from: [0, 0], to: [12, 0] }];
  marks.forEach((m) => items.push({ k: "segment", from: [m * k, -0.5], to: [m * k, 0.5] }));
  items.push(
    { k: "text", at: [(s0 / 2) * k, -0.9], text: "Etappe 1" },
    { k: "text", at: [(s0 + (s0 * q) / 2) * k, 1.4], text: "2" },
    { k: "segment", from: [12, -0.5], to: [12, 0.5], color: "coral" },
    { k: "text", at: [12, -0.9], text: "?" },
    { k: "text", at: [0, 1.4], text: "Start" },
  );
  return pure(items);
}

// ---------------------------------------------------------------------------
// Kochsche Schneeflocke, Schritte 0 bis 3 nebeneinander

function kochPoints(n: number, size: number): Pt[] {
  const h = (size * Math.sqrt(3)) / 2;
  let pts: Pt[] = [[0, 0], [size, 0], [size / 2, h]];
  for (let s = 0; s < n; s++) {
    const next: Pt[] = [];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const dx = (q[0] - p[0]) / 3, dy = (q[1] - p[1]) / 3;
      const a: Pt = [p[0] + dx, p[1] + dy], b: Pt = [p[0] + 2 * dx, p[1] + 2 * dy];
      // Zacke nach außen (Ecken laufen im Bild im Uhrzeigersinn, y nach unten)
      const tip: Pt = [a[0] + dx / 2 + (dy * Math.sqrt(3)) / 2, a[1] + dy / 2 - (dx * Math.sqrt(3)) / 2];
      next.push(p, a, tip, b);
    });
    pts = next;
  }
  return pts;
}

export function kochFig(): Content {
  const size = 4.2;
  const items: FigureItem[] = [];
  [0, 1, 2, 3].forEach((n) => {
    const x0 = (n % 2) * (size + 1.6), y0 = Math.floor(n / 2) * (size + 2);
    items.push({ k: "polygon", points: kochPoints(n, size).map((p) => [p[0] + x0, p[1] + y0] as Pt), fill: true });
    items.push({ k: "text", at: [x0 + size / 2, y0 + size + 0.7], text: `Schritt ${n}` });
  });
  return pure(items);
}
