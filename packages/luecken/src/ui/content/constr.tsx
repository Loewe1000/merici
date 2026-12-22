// Konstruktion mit Zirkel und Lineal als Bild bzw. Bildfolge (t: "constr"): je Schritt ein kleines Bild, das Neue betont (Akzentfarbe),
// Früheres grau – oder nur der Schritt selbst (Sortierkarten). Alle Punkte, Bögen und Geraden kommen aus constrResolve (berechnet).
import type { ReactNode } from "react";
import { svgName } from "./mathName";
import { constrResolve, constrStepText, type RItem } from "../../content/constr";
import { formatNumber } from "../../content/check";
import { type ConstrAt, type ConstrContent } from "../../content/types";

type Node = ConstrContent;
type Style = "prior" | "given" | "new" | "end";
type XY = [number, number];

const W = 220, H = 165, PAD = 28, CLIP = 5;
const COMPASS: Record<ConstrAt, XY> = { n: [0, -1], ne: [0.7, -0.7], e: [1, 0], se: [0.7, 0.7], s: [0, 1], sw: [-0.7, 0.7], w: [-1, 0], nw: [-0.7, -0.7] };
const RANK: Record<Style, number> = { prior: 0, given: 1, end: 1, new: 2 };

interface Frame { s: number; cx: number; cy: number }
interface Drawn { item: RItem; style: Style }
/** Rechteck einer Beschriftung (Bildpixel): links, oben, rechts, unten */
type Box = [number, number, number, number];

const px = (f: Frame, p: readonly number[]): XY => [W / 2 + (p[0] - f.cx) * f.s, H / 2 - (p[1] - f.cy) * f.s];

/** Umfang der Elemente (Weltkoordinaten); Geraden zählen nur mit ihrem Aufpunkt, Strahlen mit ihrer Länge */
function extent(items: readonly RItem[]): [number, number, number, number] | null {
  const pts: number[][] = [];
  for (const item of items) {
    switch (item.kind) {
      case "pt": pts.push(item.p); break;
      case "seg": pts.push(item.a, item.b); break;
      case "line": pts.push(item.a); break;
      case "ray": pts.push(item.a); if (item.len) pts.push([item.a[0] + item.u[0] * item.len, item.a[1] + item.u[1] * item.len]); break;
      case "poly": pts.push(...item.pts); break;
      case "angle": pts.push(item.at); break;
      case "circle": {
        const [a0, a1] = item.arc ?? [0, 2 * Math.PI];
        for (let k = 0; k <= 48; k++) { const a = a0 + ((a1 - a0) * k) / 48; pts.push([item.c[0] + item.r * Math.cos(a), item.c[1] + item.r * Math.sin(a)]); }
        break;
      }
    }
  }
  if (!pts.length) return null;
  return [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
}

function frameFor(items: readonly RItem[], pad = PAD): Frame {
  const e = extent(items) ?? [-1, -1, 1, 1];
  const w = e[2] - e[0], h = e[3] - e[1];
  const s = Math.min(w > 1e-9 ? (W - 2 * pad) / w : Infinity, h > 1e-9 ? (H - 2 * pad) / h : Infinity);
  return { s: Number.isFinite(s) ? s : 40, cx: (e[0] + e[2]) / 2, cy: (e[1] + e[3]) / 2 };
}

/** Teil [t0, t1] von p + t·d (Pixel), der im Bild liegt */
function clip(p: XY, d: XY, t0: number, t1: number): [number, number] | null {
  let lo = t0, hi = t1;
  for (const [pos, dir, min, max] of [[p[0], d[0], CLIP, W - CLIP], [p[1], d[1], CLIP, H - CLIP]] as const) {
    if (Math.abs(dir) < 1e-12) { if (pos < min || pos > max) return null; continue; }
    const a = (min - pos) / dir, b = (max - pos) / dir;
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
  }
  return lo < hi ? [lo, hi] : null;
}

const f2 = (v: number) => String(Math.round(v * 100) / 100);

/**
 * Beschriftung bei Punkt p in Richtung dir: Textanker und Grundlinie je nach Richtung; fs = Schriftgröße (Bildpixel).
 * Die Schrift bleibt ganz im Bild (nichts am Rand abgeschnitten).
 */
function put(p: XY, dir: XY, gap: number, text: string, cls: string, key: string, fs: number, boxes?: Box[]): ReactNode {
  let x = p[0] + dir[0] * gap, y = p[1] + dir[1] * gap;
  const anchor = dir[0] > 0.35 ? "start" : dir[0] < -0.35 ? "end" : "middle";
  y += dir[1] > 0.35 ? fs * 0.75 : dir[1] < -0.35 ? -fs * 0.2 : fs * 0.36;
  const w = text.length * fs * 0.58;
  const left = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
  x += Math.max(0, 3 - left) - Math.max(0, left + w - (W - 3));
  y = Math.min(Math.max(y, fs * 0.85), H - 4);
  if (boxes) { const l = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2; boxes.push([l, y - fs * 0.8, l + w, y + fs * 0.2]); }
  return <text key={key} className={cls} x={f2(x)} y={f2(y)} textAnchor={anchor}>{svgName(text)}</text>;
}

const DIRS: XY[] = Object.values(COMPASS).map(([x, y]) => { const n = Math.hypot(x, y); return [x / n, y / n]; });

/** Richtungen (Bildpixel, Einheitsvektoren), in die von p aus Linien oder Bögen laufen – dort soll keine Beschriftung stehen */
function busyDirs(p: XY, drawn: readonly Drawn[], f: Frame): XY[] {
  const out: XY[] = [];
  const add = (v: XY) => { const n = Math.hypot(v[0], v[1]); if (n > 1e-9) out.push([v[0] / n, v[1] / n]); };
  for (const { item } of drawn) {
    if (item.kind === "seg" || item.kind === "line" || item.kind === "ray") {
      const a = px(f, item.a);
      const d: XY = item.kind === "seg" ? [px(f, item.b)[0] - a[0], px(f, item.b)[1] - a[1]] : [item.u[0], -item.u[1]];
      const len = Math.hypot(d[0], d[1]) || 1, u: XY = [d[0] / len, d[1] / len];
      const t = (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1];
      const dist = Math.abs((p[0] - a[0]) * u[1] - (p[1] - a[1]) * u[0]);
      if (dist > 2) continue;
      const lo = item.kind === "line" ? -Infinity : 0, hi = item.kind === "seg" ? len : item.kind === "ray" && item.len ? item.len * f.s : Infinity;
      if (t < lo - 2 || t > hi + 2) continue;
      if (t > lo + 2) add([-u[0], -u[1]]);
      if (t < hi - 2) add(u);
    } else if (item.kind === "circle") {
      const c = px(f, item.c), r = item.r * f.s, dx = p[0] - c[0], dy = p[1] - c[1];
      if (Math.abs(Math.hypot(dx, dy) - r) > 2) continue;
      add([-dy, dx]); add([dy, -dx]);
    } else if (item.kind === "poly") {
      const ps = item.pts.map((q) => px(f, q));
      ps.forEach((q, k) => { if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 2) { const m = ps[(k + 1) % ps.length], l = ps[(k + ps.length - 1) % ps.length]; add([m[0] - p[0], m[1] - p[1]]); add([l[0] - p[0], l[1] - p[1]]); } });
    } else if (item.kind === "angle") {
      const at = px(f, item.at);
      if (Math.hypot(at[0] - p[0], at[1] - p[1]) < 2) { const m = item.a0 + item.sweep / 2; add([Math.cos(m), -Math.sin(m)]); }
    }
  }
  return out;
}

/** freieste der acht Richtungen um p (weg von Linien, möglichst nach außen, im Bild) */
function freeDir(p: XY, drawn: readonly Drawn[], f: Frame, centroid: XY): XY {
  const busy = busyDirs(p, drawn, f);
  const ox = p[0] - centroid[0], oy = p[1] - centroid[1], on = Math.hypot(ox, oy);
  const out: XY = on < 6 ? [0.7, -0.7] : [ox / on, oy / on];
  let best = DIRS[1], score = -Infinity;
  for (const d of DIRS) {
    const clear = busy.length ? Math.min(...busy.map((b) => Math.acos(Math.max(-1, Math.min(1, d[0] * b[0] + d[1] * b[1]))))) : Math.PI;
    const q: XY = [p[0] + d[0] * 18, p[1] + d[1] * 18];
    const inside = q[0] > 4 && q[0] < W - 4 && q[1] > 6 && q[1] < H - 4 ? 0 : -0.6;
    const sc = Math.min(clear, 1.2) + 0.45 * (d[0] * out[0] + d[1] * out[1]) + inside;
    if (sc > score + 1e-9) { score = sc; best = d; }
  }
  return best;
}

function niceStep(range: number, parts = 6): number {
  const raw = range / parts, mag = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 5, 10].map((m) => m * mag).find((v) => v >= raw - 1e-9)) ?? mag * 10;
}

/** Bildhöhen (Pixel) der waagerechten Linien, Strahlen und Strecken – dort keine y-Zahl */
function flatYs(drawn: readonly Drawn[], f: Frame): number[] {
  const out: number[] = [];
  for (const { item } of drawn) {
    if (item.kind === "seg" && Math.abs(item.a[1] - item.b[1]) < 1e-6) out.push(px(f, item.a)[1]);
    if ((item.kind === "line" || item.kind === "ray") && Math.abs(item.u[1]) < 1e-6) out.push(px(f, item.a)[1]);
  }
  return out;
}

function Axes({ f, small, flat, avoid }: { f: Frame; small?: boolean; flat: readonly number[]; avoid: readonly Box[] }) {
  const x0 = f.cx - W / 2 / f.s, x1 = f.cx + W / 2 / f.s, y0 = f.cy - H / 2 / f.s, y1 = f.cy + H / 2 / f.s;
  const step = niceStep(Math.max(x1 - x0, y1 - y0), small ? 8 : 6);
  const ticks = (a: number, b: number) => { const out: number[] = []; for (let k = Math.ceil(a / step - 1e-9); k * step <= b + 1e-9; k++) out.push(Math.round(k * step * 1e6) / 1e6); return out; };
  const xs = ticks(x0 + 0.5 * step, x1 - 0.5 * step), ys = ticks(y0 + 0.5 * step, y1 - 0.5 * step);
  // x-Zahlen nur an jeder zweiten Linie, wenn das Bild klein ist (sonst zu eng); die 0 nicht doppelt
  const fs = small ? 20 : 10;
  // keine Achsenzahl, die eine Punktbeschriftung berührt (z. B. „4“ neben P₁)
  const free = (x: number, y: number, w: number) => !avoid.some((b) => x - w / 2 < b[2] + 3 && x + w / 2 > b[0] - 3 && y - fs * 0.8 < b[3] + 3 && y + fs * 0.2 > b[1] - 3);
  const numW = (v: number) => formatNumber(v).length * fs * 0.6;
  const every = (v: number) => !small || step * f.s >= 34 || Math.round(v / step) % 2 === 0;
  const everyY = (v: number) => step * f.s >= fs * 1.5 || Math.round(v / step) % 2 === 0;
  // y-Zahlen am linken Rand, mittig zur Linie – nicht in der Zeile der x-Zahlen und nicht auf einer waagerechten Linie der Zeichnung
  const yOk = (y: number) => { const py = px(f, [0, y])[1]; return py < H - fs * 1.6 && py > fs * 0.6 && !flat.some((q) => Math.abs(q - py) < fs * 0.6); };
  return (
    <g className="cs-axes" aria-hidden="true">
      {xs.map((x) => <line key={"gx" + x} className={x === 0 ? "cs-axis" : "cs-grid"} x1={f2(px(f, [x, 0])[0])} x2={f2(px(f, [x, 0])[0])} y1={0} y2={H} />)}
      {ys.map((y) => <line key={"gy" + y} className={y === 0 ? "cs-axis" : "cs-grid"} y1={f2(px(f, [0, y])[1])} y2={f2(px(f, [0, y])[1])} x1={0} x2={W} />)}
      {xs.filter((x) => every(x) && free(px(f, [x, 0])[0], H - 3, numW(x))).map((x) => <text key={"nx" + x} className="cs-num" x={f2(px(f, [x, 0])[0])} y={H - 3} textAnchor="middle">{formatNumber(x)}</text>)}
      {ys.filter((y) => everyY(y) && y !== 0 && yOk(y) && free(3 + numW(y) / 2, px(f, [0, y])[1] + fs * 0.35, numW(y))).map((y) => <text key={"ny" + y} className="cs-num" x={3} y={f2(px(f, [0, y])[1] + fs * 0.35)}>{formatNumber(y)}</text>)}
    </g>
  );
}

/** Ein Bild: die Elemente `drawn` in einem Rahmen `f` */
function Tile({ drawn, f, axes, label, small }: { drawn: readonly Drawn[]; f: Frame; axes?: boolean; label: string; small?: boolean }) {
  // kleine Bilder (Karten, Bildfolge) werden verkleinert angezeigt: Schrift und Abstände im Bild größer, damit sie lesbar bleiben
  const fsPt = small ? 21 : 14, fsSide = small ? 19 : 13, gap = small ? 15 : 11;
  const pts = drawn.filter((d) => d.item.kind === "pt").map((d) => px(f, (d.item as Extract<RItem, { kind: "pt" }>).p));
  const centroid: XY = pts.length ? [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length] : [W / 2, H / 2];
  const ordered = [...drawn].sort((m, n) => RANK[m.style] - RANK[n.style]);
  const nodes: ReactNode[] = [];
  const texts: ReactNode[] = [];
  const boxes: Box[] = [];
  // Ring um neue Schnittpunkte – bei vielen (z. B. vier abgetragene Abschnitte) verdecken die Ringe die Zirkelbögen
  const rings = drawn.filter((d) => d.style === "new" && d.item.kind === "pt" && d.item.cut && d.item.dot).length <= 2;
  ordered.forEach(({ item, style }, k) => {
    const cls = (base: string) => `${base} cs-s-${style}${"dashed" in item && item.dashed ? " dashed" : ""}`;
    const key = String(k);
    switch (item.kind) {
      case "seg": {
        const a = px(f, item.a), b = px(f, item.b);
        nodes.push(<line key={key} className={cls("cs-line")} x1={f2(a[0])} y1={f2(a[1])} x2={f2(b[0])} y2={f2(b[1])} />);
        if (item.label && style !== "prior") {
          const mid: XY = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          let n: XY = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
          const away = (mid[0] + n[0] - centroid[0]) ** 2 + (mid[1] + n[1] - centroid[1]) ** 2 >= (mid[0] - n[0] - centroid[0]) ** 2 + (mid[1] - n[1] - centroid[1]) ** 2;
          if (!away) n = [-n[0], -n[1]];
          texts.push(put(mid, n, gap, item.label, `cs-label side cs-t-${style}`, "t" + key, fsSide));
        }
        break;
      }
      case "line": case "ray": {
        const p = px(f, item.a), d: XY = [item.u[0], -item.u[1]];
        const r = clip(p, d, item.kind === "ray" ? 0 : -Infinity, item.kind === "ray" ? (item.len ? item.len * f.s : Infinity) : Infinity);
        if (r) nodes.push(<line key={key} className={cls("cs-line")} x1={f2(p[0] + d[0] * r[0])} y1={f2(p[1] + d[1] * r[0])} x2={f2(p[0] + d[0] * r[1])} y2={f2(p[1] + d[1] * r[1])} />);
        if (item.label && r && style !== "prior") texts.push(put([p[0] + d[0] * r[1], p[1] + d[1] * r[1]], [d[0] > 0 ? -0.7 : 0.7, d[1] < -0.01 ? 0.7 : -0.7], gap - 1, item.label, `cs-label side cs-t-${style}`, "t" + key, fsSide));
        break;
      }
      case "circle": {
        const c = px(f, item.c), r = item.r * f.s;
        if (!item.arc) nodes.push(<circle key={key} className={cls("cs-line")} cx={f2(c[0])} cy={f2(c[1])} r={f2(r)} />);
        else {
          const [a0, a1] = item.arc;
          const at = (a: number) => `${f2(c[0] + r * Math.cos(a))} ${f2(c[1] - r * Math.sin(a))}`;
          nodes.push(<path key={key} className={cls("cs-line")} d={`M ${at(a0)} A ${f2(r)} ${f2(r)} 0 ${a1 - a0 > Math.PI ? 1 : 0} 0 ${at(a1)}`} />);
        }
        if (item.label && style !== "prior") {
          const a = item.arc ? (item.arc[0] + item.arc[1]) / 2 : Math.PI / 4;
          if (item.arc) {
            // Bogen mit Namen: gestrichelter Radius vom Mittelpunkt zum Bogen, der Name daneben – so sieht man, um welchen Punkt
            // und mit welchem Radius gezeichnet wurde
            const e: XY = [c[0] + r * Math.cos(a), c[1] - r * Math.sin(a)], mid: XY = [(c[0] + e[0]) / 2, (c[1] + e[1]) / 2];
            nodes.push(<line key={key + "r"} className={`cs-line cs-radius cs-s-${style}`} x1={f2(c[0])} y1={f2(c[1])} x2={f2(e[0])} y2={f2(e[1])} />);
            let n: XY = [-Math.sin(a), -Math.cos(a)];
            if (item.labelAt) { const want = COMPASS[item.labelAt]; if (n[0] * want[0] + n[1] * want[1] < 0) n = [-n[0], -n[1]]; }
            else if ((mid[0] + n[0] - centroid[0]) ** 2 + (mid[1] + n[1] - centroid[1]) ** 2 < (mid[0] - n[0] - centroid[0]) ** 2 + (mid[1] - n[1] - centroid[1]) ** 2) n = [-n[0], -n[1]];
            texts.push(put(mid, n, gap - 4, item.label, `cs-label side cs-t-${style}`, "t" + key, fsSide));
          } else {
            const dir: XY = item.labelAt ? COMPASS[item.labelAt] : [Math.cos(a), -Math.sin(a)];
            texts.push(put([c[0] + r * Math.cos(a), c[1] - r * Math.sin(a)], dir, gap - 1, item.label, `cs-label side cs-t-${style}`, "t" + key, fsSide));
          }
        }
        break;
      }
      case "poly": nodes.push(<polygon key={key} className={cls("cs-poly") + (item.fill ? " filled" : "")} points={item.pts.map((p) => px(f, p).map(f2).join(",")).join(" ")} />); break;
      case "angle": {
        const at = px(f, item.at), R = (item.right ? 13 : 22) * (small ? 1.2 : 1);
        const dir = (a: number): XY => [Math.cos(a), -Math.sin(a)];
        const u = dir(item.a0), v = dir(item.a0 + item.sweep);
        if (item.right) nodes.push(<polyline key={key} className={cls("cs-mark")} points={[[u[0] * R, u[1] * R], [(u[0] + v[0]) * R, (u[1] + v[1]) * R], [v[0] * R, v[1] * R]].map((q) => `${f2(at[0] + q[0])},${f2(at[1] + q[1])}`).join(" ")} />);
        else {
          const e: XY = [at[0] + v[0] * R, at[1] + v[1] * R], s: XY = [at[0] + u[0] * R, at[1] + u[1] * R];
          nodes.push(<path key={key} className={cls("cs-mark filled")} d={`M ${f2(at[0])} ${f2(at[1])} L ${f2(s[0])} ${f2(s[1])} A ${R} ${R} 0 0 ${item.sweep > 0 ? 0 : 1} ${f2(e[0])} ${f2(e[1])} Z`} />);
        }
        if (item.label && style !== "prior") { const mid = dir(item.a0 + item.sweep / 2); texts.push(put(at, mid, R + (small ? 7 : 4), item.label, `cs-label side cs-t-${style}`, "t" + key, fsSide)); }
        break;
      }
      case "pt": {
        const p = px(f, item.p);
        if (item.dot) {
          if (style === "new" && item.cut && rings) nodes.push(<circle key={key + "r"} className="cs-ring" cx={f2(p[0])} cy={f2(p[1])} r={small ? 10 : 8} />);
          nodes.push(<circle key={key} className={`cs-dot cs-s-${style}`} cx={f2(p[0])} cy={f2(p[1])} r={(style === "new" ? 4.5 : 3.5) * (small ? 1.25 : 1)} />);
        }
        if (item.label) {
          const dir: XY = item.labelAt ? COMPASS[item.labelAt] : freeDir(p, drawn, f, centroid);
          // Ring um den Punkt: Beschriftung etwas weiter weg, sonst berührt sie Ring und Linien
          const ringed = item.dot && style === "new" && item.cut && rings;
          texts.push(put(p, dir, item.dot ? gap + (ringed ? 4 : 0) : 4, item.label, `cs-label point cs-t-${style}`, "t" + key, fsPt, boxes));
        }
        break;
      }
    }
  });
  return (
    <svg className={"ct-svg cs" + (small ? " small" : "")} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {axes && <Axes f={f} small={small} flat={flatYs(drawn, f)} avoid={boxes} />}
      {nodes}
      {texts}
    </svg>
  );
}

/**
 * Welche Elemente kommen in Bild i (und in welchem Stil)?
 * Karte (prior "none"): nur der Schritt, dazu grau die Grundfigur (given, ohne given der erste Schritt – in jeder Karte gleich)
 * und das, worauf der Schritt sich bezieht: Punkte und Formen, die er benutzt (mit ihren Punkten), und die Linie, auf der ein
 * benutzter Schnittpunkt liegt. Mehr nicht – sonst ließe sich die Reihenfolge an der Menge des Grauen abzählen.
 */
function drawnFor(items: readonly RItem[], node: Node, i: number): Drawn[] {
  const out: Drawn[] = items.filter((item) => item.step === -1).map((item) => ({ item, style: "given" as const }));
  if (node.show === "end") return items.filter((item) => item.step !== -1).map((item) => ({ item, style: "end" as const })).concat(out.map((d) => ({ ...d, style: "end" as const })));
  const mine = items.filter((item) => item.step === i);
  if ((node.prior ?? "grey") === "grey") {
    for (const item of items) if (item.step >= 0 && item.step < i) out.push({ item, style: "prior" });
  } else {
    const byId = new Map(items.filter((item) => item.id !== undefined).map((item) => [item.id as string, item]));
    const ids = new Set(mine.flatMap((item) => item.deps));
    const pointsOf = (id: string) => { const it = byId.get(id); if (it && it.kind !== "pt") for (const d of it.deps) if (byId.get(d)?.kind === "pt") ids.add(d); };
    for (const id of [...ids]) {
      const it = byId.get(id);
      if (it?.kind === "pt" && it.cut) for (const d of it.deps) { const sh = byId.get(d); if (sh && (sh.kind === "seg" || sh.kind === "line" || sh.kind === "ray")) ids.add(d); }
    }
    for (const id of [...ids]) pointsOf(id);
    const base = (node.given?.length ?? 0) === 0 && i !== 0;
    for (const item of items) {
      if (item.step < 0 || item.step === i) continue;
      if ((base && item.step === 0) || (item.id !== undefined && ids.has(item.id))) out.push({ item, style: "prior" });
    }
  }
  for (const item of mine) out.push({ item, style: "new" });
  return out;
}

export function ConstrView({ node }: { node: Node }) {
  const items = constrResolve(node);
  const n = node.steps.length;
  const show = node.show ?? "strip";
  // gleicher Ausschnitt (Maßstab) für alle Bilder einer Folge und alle Karten einer Konstruktion
  // klein angezeigt: Bildfolge und Karten (prior "none")
  const small = show === "strip" || node.prior === "none";
  const f = frameFor(items, small ? PAD + 2 : PAD);
  const tile = (i: number) => {
    const drawn = drawnFor(items, node, i);
    const text = constrStepText(node.steps[i] ?? { add: [] });
    return <Tile drawn={drawn} f={f} axes={node.axes} small={small} label={show === "end" ? (node.alt ?? "Fertige Konstruktion") : node.alt ?? `Konstruktion, Schritt ${i + 1} von ${n}: ${text}`} />;
  };
  if (show === "end") return <div className="ct-constr">{tile(n - 1)}</div>;
  if (typeof show === "number") return <div className="ct-constr">{tile(show)}</div>;
  return (
    <div className="ct-constr-cq">
    <ol className={"ct-constr-strip" + (n === 4 ? " four" : "")} aria-label={node.alt ?? "Konstruktionsschritte"}>
      {node.steps.map((step, i) => (
        <li key={i} className="cs-tile">
          {tile(i)}
          <span className="cs-cap"><span className="cs-n" aria-hidden="true">{i + 1}</span>{step.text && <span>{step.text}</span>}</span>
        </li>
      ))}
    </ol>
    </div>
  );
}
