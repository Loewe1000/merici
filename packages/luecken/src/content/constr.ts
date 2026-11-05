// Konstruktionen mit Zirkel und Lineal (t: "constr"): aus den Elementen werden Punkte, Bögen und Geraden berechnet (Schnittpunkte,
// Lote, Parallelen) – nichts wird von Hand geschätzt. Reine Rechnung ohne React; gezeichnet wird in ui/content/constr.tsx.
import type { ConstrAt, ConstrContent, ConstrElem, ConstrStep, Pt } from "@app/src/content/types";

interface Base { step: number; id?: string; deps: string[] }
/** Berechnetes Element; step −1 = von Anfang an gegeben */
export type RItem = Base & (
  | { kind: "pt"; p: Pt; label?: string; labelAt?: ConstrAt; dot: boolean; cut: boolean }
  | { kind: "seg"; a: Pt; b: Pt; label?: string; dashed?: boolean }
  | { kind: "line"; a: Pt; u: Pt; label?: string; dashed?: boolean }
  | { kind: "ray"; a: Pt; u: Pt; len?: number; label?: string; dashed?: boolean }
  /** arc = [von, bis] im Bogenmaß, gegen den Uhrzeigersinn (bis > von); ohne arc ganzer Kreis */
  | { kind: "circle"; c: Pt; r: number; arc?: [number, number]; label?: string; labelAt?: ConstrAt; dashed?: boolean }
  /** Winkelbogen: ab Richtung a0 um sweep (Bogenmaß, vorzeichenbehaftet) */
  | { kind: "angle"; at: Pt; a0: number; sweep: number; label?: string; right?: boolean }
  | { kind: "poly"; pts: Pt[]; fill?: boolean }
);

const EPS = 1e-9;
const rad = (deg: number) => (deg * Math.PI) / 180;
const norm = (v: Pt): Pt => { const n = Math.hypot(v[0], v[1]); return [v[0] / n, v[1] / n]; };
/** Winkel in (−π, π] */
const wrap = (a: number) => { let x = a % (2 * Math.PI); if (x > Math.PI) x -= 2 * Math.PI; if (x <= -Math.PI) x += 2 * Math.PI; return x; };

/** Gerade/Strahl/Strecke als Parameterform p = a + t·d mit Bereich [t0, t1] */
interface Lin { a: Pt; d: Pt; t0: number; t1: number }

const linOf = (item: RItem): Lin | null => {
  if (item.kind === "seg") return { a: item.a, d: [item.b[0] - item.a[0], item.b[1] - item.a[1]], t0: 0, t1: 1 };
  if (item.kind === "line") return { a: item.a, d: item.u, t0: -Infinity, t1: Infinity };
  if (item.kind === "ray") return { a: item.a, d: item.u, t0: 0, t1: item.len ?? Infinity };
  return null;
};

const circleCircle = (a: { c: Pt; r: number }, b: { c: Pt; r: number }): Pt[] => {
  const dx = b.c[0] - a.c[0], dy = b.c[1] - a.c[1], d = Math.hypot(dx, dy);
  if (d < EPS || d > a.r + b.r + EPS || d < Math.abs(a.r - b.r) - EPS) return [];
  const x = (d * d + a.r * a.r - b.r * b.r) / (2 * d);
  const h = Math.sqrt(Math.max(0, a.r * a.r - x * x));
  const ux = dx / d, uy = dy / d, px = a.c[0] + ux * x, py = a.c[1] + uy * x;
  return h < 1e-7 ? [[px, py]] : [[px - uy * h, py + ux * h], [px + uy * h, py - ux * h]];
};

const circleLin = (c: { c: Pt; r: number }, l: Lin): Pt[] => {
  const fx = l.a[0] - c.c[0], fy = l.a[1] - c.c[1];
  const A = l.d[0] ** 2 + l.d[1] ** 2, B = 2 * (fx * l.d[0] + fy * l.d[1]), C = fx * fx + fy * fy - c.r * c.r;
  const disc = B * B - 4 * A * C;
  if (A < EPS || disc < -EPS) return [];
  const root = Math.sqrt(Math.max(0, disc));
  const ts = root < 1e-7 ? [-B / (2 * A)] : [(-B - root) / (2 * A), (-B + root) / (2 * A)];
  return ts.filter((t) => t >= l.t0 - EPS && t <= l.t1 + EPS).map((t) => [l.a[0] + t * l.d[0], l.a[1] + t * l.d[1]] as Pt);
};

const linLin = (m: Lin, n: Lin): Pt[] => {
  const den = m.d[0] * n.d[1] - m.d[1] * n.d[0];
  if (Math.abs(den) < EPS) return [];
  const t = ((n.a[0] - m.a[0]) * n.d[1] - (n.a[1] - m.a[1]) * n.d[0]) / den;
  const u = ((n.a[0] - m.a[0]) * m.d[1] - (n.a[1] - m.a[1]) * m.d[0]) / den;
  if (t < m.t0 - EPS || t > m.t1 + EPS || u < n.t0 - EPS || u > n.t1 + EPS) return [];
  return [[m.a[0] + t * m.d[0], m.a[1] + t * m.d[1]]];
};

/** Alle Elemente (gegeben + Schritte) in Reihenfolge berechnen; wirft Error mit deutscher Meldung bei Unsinn */
export function constrResolve(node: Pick<ConstrContent, "steps" | "given">): RItem[] {
  const items: RItem[] = [];
  const byId = new Map<string, RItem>();
  const later: (() => void)[] = [];
  const pt = (id: string): Extract<RItem, { kind: "pt" }> => {
    const item = byId.get(id);
    if (!item || item.kind !== "pt") throw new Error(`Punkt „${id}“ ist unbekannt (erst definieren)`);
    return item;
  };
  const shape = (id: string): RItem => {
    const item = byId.get(id);
    if (!item || item.kind === "pt") throw new Error(`Form „${id}“ ist unbekannt (erst definieren)`);
    return item;
  };
  const add = (item: RItem) => {
    if (item.id !== undefined) {
      if (byId.has(item.id)) throw new Error(`Id „${item.id}“ doppelt`);
      byId.set(item.id, item);
    }
    items.push(item);
    return item;
  };
  const dirOf = (id: string): Pt => {
    const lin = linOf(shape(id));
    if (!lin) throw new Error(`„${id}“ hat keine Richtung (Strecke, Gerade oder Strahl nötig)`);
    return norm(lin.d);
  };

  const one = (step: number, e: ConstrElem) => {
    switch (e.k) {
      case "pt": {
        let p: Pt, deps: string[] = [], cut = false;
        if (e.at) p = [e.at[0], e.at[1]];
        else if (e.mid) { const a = pt(e.mid[0]).p, b = pt(e.mid[1]).p; p = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; deps = [...e.mid]; }
        else if (e.cut) {
          const [x, y] = [shape(e.cut[0]), shape(e.cut[1])];
          const cx = x.kind === "circle" ? { c: x.c, r: x.r } : null, cy = y.kind === "circle" ? { c: y.c, r: y.r } : null;
          const lx = linOf(x), ly = linOf(y);
          let hits: Pt[];
          if (cx && cy) hits = circleCircle(cx, cy);
          else if (cx && ly) hits = circleLin(cx, ly);
          else if (cy && lx) hits = circleLin(cy, lx);
          else if (lx && ly) hits = linLin(lx, ly);
          else throw new Error(`Schnitt von „${e.cut[0]}“ und „${e.cut[1]}“ nicht möglich`);
          if (!hits.length) throw new Error(`„${e.cut[0]}“ und „${e.cut[1]}“ schneiden sich nicht`);
          let pick = e.pick;
          if (hits.length > 1 && pick === undefined) throw new Error(`„${e.cut[0]}“ und „${e.cut[1]}“ schneiden sich zweimal – pick angeben`);
          pick ??= 0;
          const sorted = typeof pick === "number" ? hits : [...hits].sort((m, n) => (pick === "up" ? n[1] - m[1] : pick === "down" ? m[1] - n[1] : pick === "left" ? m[0] - n[0] : n[0] - m[0]));
          p = sorted[typeof pick === "number" ? Math.min(pick, sorted.length - 1) : 0];
          deps = [...e.cut]; cut = true;
        } else throw new Error(`Punkt „${e.id}“ braucht at, cut oder mid`);
        add({ kind: "pt", step, id: e.id, deps, p, label: e.label, labelAt: e.labelAt, dot: e.dot !== false, cut });
        return;
      }
      case "seg": add({ kind: "seg", step, id: e.id, deps: [e.from, e.to], a: pt(e.from).p, b: pt(e.to).p, label: e.label, dashed: e.dashed }); return;
      case "line": {
        let a: Pt, u: Pt, deps: string[];
        if (e.through) { a = pt(e.through[0]).p; const b = pt(e.through[1]).p; u = norm([b[0] - a[0], b[1] - a[1]]); deps = [...e.through]; }
        else if (e.at !== undefined) {
          a = pt(e.at).p; deps = [e.at];
          if (e.dir !== undefined) u = [Math.cos(rad(e.dir)), Math.sin(rad(e.dir))];
          else if (e.perpTo) { const d = dirOf(e.perpTo); u = [-d[1], d[0]]; deps.push(e.perpTo); }
          else if (e.parallelTo) { u = dirOf(e.parallelTo); deps.push(e.parallelTo); }
          else throw new Error("Gerade durch Punkt braucht dir, perpTo oder parallelTo");
        } else throw new Error("Gerade braucht through oder at");
        if (!(Math.hypot(u[0], u[1]) > EPS)) throw new Error("Gerade ohne Richtung (zwei gleiche Punkte?)");
        add({ kind: "line", step, id: e.id, deps, a, u, label: e.label, dashed: e.dashed });
        return;
      }
      case "ray": {
        const a = pt(e.from).p; let u: Pt, deps = [e.from];
        if (e.to !== undefined) { const b = pt(e.to).p; u = norm([b[0] - a[0], b[1] - a[1]]); deps.push(e.to); }
        else if (e.angle !== undefined) u = [Math.cos(rad(e.angle)), Math.sin(rad(e.angle))];
        else throw new Error("Strahl braucht to oder angle");
        add({ kind: "ray", step, id: e.id, deps, a, u, len: e.len, label: e.label, dashed: e.dashed });
        return;
      }
      case "circle": {
        const c = pt(e.center).p, deps = [e.center];
        let r: number;
        if (e.r !== undefined) r = e.r;
        else if (e.through) { const q = pt(e.through).p; r = Math.hypot(q[0] - c[0], q[1] - c[1]); deps.push(e.through); }
        else throw new Error("Kreis braucht r oder through");
        if (!(r > 0)) throw new Error("Kreis mit Radius 0");
        const item = add({ kind: "circle", step, id: e.id, deps, c, r, label: e.label, labelAt: e.labelAt, dashed: e.dashed });
        const arc = e.arc;
        if (arc) {
          // erst wenn alle Punkte berechnet sind (der Bogen führt oft zu Schnittpunkten, die später entstehen)
          later.push(() => {
            if (item.kind !== "circle") return;
            if (arc.from !== undefined && arc.to !== undefined) {
              let a1 = rad(arc.to); const a0 = rad(arc.from);
              while (a1 <= a0) a1 += 2 * Math.PI;
              item.arc = [a0, a1];
              return;
            }
            const ids = arc.around === undefined ? [] : Array.isArray(arc.around) ? arc.around : [arc.around];
            if (!ids.length) throw new Error("Bogen braucht around oder from und to");
            const angles = ids.map((id) => { const q = pt(id).p; return Math.atan2(q[1] - c[1], q[0] - c[0]); });
            const sx = angles.reduce((s, a) => s + Math.cos(a), 0), sy = angles.reduce((s, a) => s + Math.sin(a), 0);
            if (Math.hypot(sx, sy) < 1e-6) throw new Error("Bogen: die Punkte um den Kreis liegen gegenüber – from und to angeben");
            const mid = Math.atan2(sy, sx);
            const half = Math.max(Math.max(...angles.map((a) => Math.abs(wrap(a - mid)))) + rad(14), rad((arc.span ?? 44) / 2));
            item.arc = [mid - half, mid + half];
          });
        }
        return;
      }
      case "angle": {
        const at = pt(e.at).p, deps = [e.at];
        const dir = (v: string | number) => {
          if (typeof v === "number") return rad(v);
          const q = pt(v).p; deps.push(v);
          return Math.atan2(q[1] - at[1], q[0] - at[0]);
        };
        const a0 = dir(e.from), a1 = dir(e.to);
        add({ kind: "angle", step, deps, at, a0, sweep: wrap(a1 - a0), label: e.label, right: e.right });
        return;
      }
      case "poly": add({ kind: "poly", step, id: e.id, deps: [...e.pts], pts: e.pts.map((id) => pt(id).p), fill: e.fill }); return;
    }
  };

  for (const e of node.given ?? []) one(-1, e);
  node.steps.forEach((s, i) => { for (const e of s.add) one(i, e); });
  for (const f of later) f();
  return items;
}

/** Prüfmeldungen für die Selbstprüfung (leer = in Ordnung) */
export function constrLint(node: ConstrContent): string[] {
  const out: string[] = [];
  if (!node.steps.length) out.push("Konstruktion: keine Schritte");
  node.steps.forEach((s, i) => { if (!s.add.length) out.push(`Konstruktion: Schritt ${i + 1} ohne Elemente`); });
  if (typeof node.show === "number" && !(Number.isInteger(node.show) && node.show >= 0 && node.show < node.steps.length)) out.push(`Konstruktion: show ${node.show} ist kein Schritt`);
  try {
    const items = constrResolve(node);
    for (const item of items) {
      const nums = item.kind === "pt" ? item.p : item.kind === "circle" ? [...item.c, item.r] : item.kind === "seg" || item.kind === "line" || item.kind === "ray" ? item.a : [];
      if (!nums.every(Number.isFinite)) out.push("Konstruktion: Koordinate nicht endlich");
    }
    // ein Schritt ohne eigene Zeichnung (nur Hilfspunkte ohne Punkt) ist ein leeres Bild
    node.steps.forEach((_, i) => {
      const mine = items.filter((item) => item.step === i);
      if (mine.length && mine.every((item) => item.kind === "pt" && !item.dot && !item.label)) out.push(`Konstruktion: Schritt ${i + 1} zeigt nichts`);
    });
  } catch (error) {
    out.push("Konstruktion: " + (error instanceof Error ? error.message : String(error)));
  }
  return out;
}

const AT = (a: number) => String(Math.round(a * 100) / 100).replace(".", ",");

/** Kurze deutsche Beschreibung eines Elements (Textausgabe, Vorlesen) */
export function constrDescribe(e: ConstrElem): string {
  switch (e.k) {
    case "pt": {
      const label = e.label ?? e.id;
      if (e.cut) return `Schnittpunkt ${label} von ${e.cut[0]} und ${e.cut[1]}`;
      if (e.mid) return `Mitte ${label} von ${e.mid[0]}${e.mid[1]}`;
      return `Punkt ${label}${e.at ? `(${AT(e.at[0])} | ${AT(e.at[1])})` : ""}`;
    }
    case "seg": return `Strecke ${e.from}${e.to}${e.label ? ` (${e.label})` : ""}`;
    case "line": return e.through ? `Gerade durch ${e.through[0]} und ${e.through[1]}` : `Gerade durch ${e.at}${e.perpTo ? ` senkrecht zu ${e.perpTo}` : e.parallelTo ? ` parallel zu ${e.parallelTo}` : e.dir !== undefined ? ` unter ${AT(e.dir)}°` : ""}`;
    case "ray": return `Strahl von ${e.from}${e.to ? ` durch ${e.to}` : ` unter ${AT(e.angle ?? 0)}°`}`;
    case "circle": {
      const arc = e.arc ? "bogen" : "";
      const around = e.arc?.around !== undefined ? ` (bei ${[e.arc.around].flat().join(", ")})` : "";
      return `Kreis${arc} um ${e.center} mit ${e.r !== undefined ? `r = ${AT(e.r)}` : `Radius ${e.center}${e.through}`}${around}`;
    }
    case "angle": return `${e.right ? "Rechter Winkel" : "Winkel"}${e.label ? " " + e.label : ""} bei ${e.at}`;
    case "poly": return `Vieleck ${e.pts.join("")}`;
  }
}

/** Beschreibung eines Schritts: text, sonst aus den Elementen */
export const constrStepText = (step: ConstrStep): string => step.text ?? step.add.map((e) => constrDescribe(e)).join("; ");

/** Textausgabe des Knotens (dump-tasks, MCP): Schritte der Reihe nach, mit Hinweis, was gezeigt wird */
export function constrText(node: ConstrContent): string {
  const n = node.steps.length;
  const how = typeof node.show === "number" ? `Bild zu Schritt ${node.show + 1} von ${n}${node.prior === "none" ? ", nur dieser Schritt" : ", frühere Schritte grau"}` : node.show === "end" ? "fertige Konstruktion" : `Bildfolge aus ${n} Schritten`;
  const given = node.given?.length ? ` Gegeben: ${node.given.map((e) => constrDescribe(e)).join("; ")}.` : "";
  const list = typeof node.show === "number" ? constrStepText(node.steps[node.show] ?? { add: [] }) : node.steps.map((s, i) => `${i + 1}. ${constrStepText(s)}`).join(" ");
  return `Konstruktion (${how}):${given} ${list}`;
}

/**
 * Sortierkarten zu einer Konstruktion: je Schritt ein Bild nur dieses Schritts (prior "none"), in Schrittreihenfolge –
 * die Reihenfolge mischt der Aufruf über items/answer (cards[i] gehört zu items[i]). Alle Karten haben denselben Maßstab;
 * grau dazu die Grundfigur (given, ohne given der erste Schritt) und nur das, worauf der Schritt sich direkt bezieht.
 * Kurze Beschriftungen wählen („a“, „r = b“, „β“) – die Maße stehen in der Aufgabe; benannte Bögen bekommen einen Radius.
 */
export function constrCards(node: Pick<ConstrContent, "steps" | "given" | "axes">, order: readonly number[] = node.steps.map((_, i) => i)): ConstrContent[] {
  return order.map((i) => ({ t: "constr" as const, steps: node.steps, given: node.given, axes: node.axes, show: i, prior: "none" as const }));
}
