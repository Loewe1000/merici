// Leitungswege beim Schaltungsbau (Format „schaltplan“, Modus „bauen“): Wegsuche im Raster statt fester Z-Form.
// Dijkstra auf halben Rasterpunkten, Zustand = Punkt und Richtung, damit jeder Knick etwas kostet. Regeln:
// nie durch ein Bauteil, nicht über fremde Klemmen, fremde Leitungen weder berühren noch an ihnen entlang (sähe verbunden aus),
// Leitungen im eigenen Netz dürfen mitlaufen (Abzweig mit Punkt), aber sich nicht kreuzen (sähe getrennt aus).
// Reine Zahlenfunktionen (Node-testbar). Nur Darstellung: Bewertung und Fingerabdrücke hängen nicht davon ab.
import type { SchaltArt, SchaltPlatz } from "../types";
import { drahtPfad, klemmenPunkte, type Pkt } from "./schaltgeo";

/** Bauteil als Rechteck [x0, x1, y0, y1] in Rasterpunkten; das Innere ist gesperrt, die Klemmen liegen auf dem Rand */
export type Rechteck = [number, number, number, number];
export interface WegKlemme { p: Pkt; netz: number }
export interface Gelegt { pfad: Pkt[]; netz: number }

/** halbe Breite eines Bauteils quer zur Achse (Schalterhebel, Lampenkreis); etwas mehr als ein halber Rasterpunkt */
const BREITE = 0.55;

export function teilRechteck(art: SchaltArt, platz: SchaltPlatz): Rechteck | null {
  if (art === "knoten") return null;
  const ks = klemmenPunkte(art, platz);
  const xs = ks.map((k) => k[0]), ys = ks.map((k) => k[1]);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (y0 === y1) { y0 -= BREITE; y1 += BREITE; }
  if (x0 === x1) { x0 -= BREITE; x1 += BREITE; }
  return [x0, x1, y0, y1];
}

const DIRS: Pkt[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const KNICK = 0.6, SEITLICH = 0.4, RUECKWAERTS = 500, DURCH_TEIL = 1000, FREMDE_KLEMME = 800, EIGENE_KLEMME = 40;
const FREMD_GLEICHLAUF = 150, FREMD_BERUEHRT = 800, FREMD_KREUZ = 3, EIGEN_KREUZ = 6, EIGEN_GLEICHLAUF = 0.25;

const gleich = (p: Pkt, q: Pkt) => Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6;

/** gerade Stücke zusammenfassen, doppelte Punkte weg */
function vereinfache(pfad: Pkt[]): Pkt[] {
  const r: Pkt[] = [];
  for (const p of pfad) {
    if (r.length && gleich(r[r.length - 1]!, p)) continue;
    if (r.length >= 2) {
      const a = r[r.length - 2]!, b = r[r.length - 1]!;
      if ((a[0] === b[0] && b[0] === p[0]) || (a[1] === b[1] && b[1] === p[1])) { r[r.length - 1] = p; continue; }
    }
    r.push(p);
  }
  return r;
}

const kantenSchluessel = (k1: string, k2: string) => (k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`);
const pk = (x: number, y: number) => `${x},${y}`;

/** gelegte Leitungen in kleine Kanten (halbe Rasterpunkte, ganzzahlig) zerlegen */
function zerlege(gelegt: Gelegt[]) {
  const kante = new Map<string, Set<number>>();
  const anPunkt = new Map<string, Map<number, Set<string>>>(); // Punkt -> Netz -> Seiten (l, r, o, u)
  const seite = (m: string, n: number, s: string) => {
    const mm = anPunkt.get(m) ?? new Map<number, Set<string>>(); anPunkt.set(m, mm);
    const ss = mm.get(n) ?? new Set<string>(); mm.set(n, ss); ss.add(s);
  };
  for (const g of gelegt) for (let t = 0; t + 1 < g.pfad.length; t++) {
    const p = [Math.round(g.pfad[t]![0] * 2), Math.round(g.pfad[t]![1] * 2)] as const;
    const q = [Math.round(g.pfad[t + 1]![0] * 2), Math.round(g.pfad[t + 1]![1] * 2)] as const;
    const dx = Math.sign(q[0] - p[0]), dy = Math.sign(q[1] - p[1]), n = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
    for (let i = 0; i < n; i++) {
      const ux = p[0] + dx * i, uy = p[1] + dy * i, k1 = pk(ux, uy), k2 = pk(ux + dx, uy + dy);
      const s = kante.get(kantenSchluessel(k1, k2)) ?? new Set<number>(); kante.set(kantenSchluessel(k1, k2), s); s.add(g.netz);
      seite(k1, g.netz, dx > 0 ? "r" : dx < 0 ? "l" : dy > 0 ? "u" : "o");
      seite(k2, g.netz, dx > 0 ? "l" : dx < 0 ? "r" : dy > 0 ? "o" : "u");
    }
  }
  return { kante, anPunkt };
}

/**
 * Weg einer Leitung von Klemme a nach Klemme b (Rasterpunkte, rechtwinklig).
 * aAus/bAus: Richtung, in der die Leitung die Klemme verlässt (null bei Knoten). netz: Netz dieser Leitung.
 * rechtecke: alle Bauteile; klemmen: alle Klemmen mit Netz; gelegt: schon verlegte Leitungen (Reihenfolge zählt).
 */
export function leitungsWeg(a: Pkt, aAus: Pkt | null, b: Pkt, bAus: Pkt | null, netz: number, rechtecke: Rechteck[], klemmen: WegKlemme[], gelegt: Gelegt[]): Pkt[] {
  if (gleich(a, b)) return [a, b];
  const A = [Math.round(a[0] * 2), Math.round(a[1] * 2)] as const, Bz = [Math.round(b[0] * 2), Math.round(b[1] * 2)] as const;
  const RAND = 6;
  const x0 = Math.min(A[0], Bz[0]) - RAND, x1 = Math.max(A[0], Bz[0]) + RAND, y0 = Math.min(A[1], Bz[1]) - RAND, y1 = Math.max(A[1], Bz[1]) + RAND;
  const W = x1 - x0 + 1, H = y1 - y0 + 1;
  const { kante, anPunkt } = zerlege(gelegt);
  const klemmeAn = new Map<string, number>();
  for (const k of klemmen) klemmeAn.set(pk(Math.round(k.p[0] * 2), Math.round(k.p[1] * 2)), k.netz);
  const imTeil = (ux: number, uy: number, vx: number, vy: number) => {
    const mx = (ux + vx) / 4, my = (uy + vy) / 4;
    return rechtecke.some((r) => mx > r[0] + 1e-6 && mx < r[1] - 1e-6 && my > r[2] + 1e-6 && my < r[3] - 1e-6);
  };
  const richtung = (v: Pkt | null) => (v ? DIRS.findIndex((d) => d[0] === v[0] && d[1] === v[1]) : -1);
  const aI = richtung(aAus), bI = richtung(bAus);
  const startKosten = (d: number) => (aI < 0 || d === aI ? 0 : DIRS[d]![0] === -DIRS[aI]![0] && DIRS[d]![1] === -DIRS[aI]![1] ? RUECKWAERTS : SEITLICH);
  const endKosten = (d: number) => {
    if (bI < 0) return 0;
    const dot = -DIRS[d]![0] * DIRS[bI]![0] - DIRS[d]![1] * DIRS[bI]![1];
    return dot < 0 ? RUECKWAERTS : dot === 0 ? SEITLICH : 0;
  };
  const punktKosten = (vx: number, vy: number, din: number, dout: number) => {
    const k = pk(vx, vy);
    let c = 0;
    const kl = klemmeAn.get(k);
    if (kl !== undefined) c += kl === netz ? EIGENE_KLEMME : FREMDE_KLEMME;
    const mm = anPunkt.get(k);
    if (mm) for (const [n, seiten] of mm) {
      const quer = DIRS[din]![0] !== 0 ? ["o", "u"] : ["l", "r"];
      const kreuzt = din === dout && seiten.size === 2 && quer.every((x) => seiten.has(x));
      if (n !== netz) c += kreuzt ? FREMD_KREUZ : FREMD_BERUEHRT;
      else if (kreuzt) c += EIGEN_KREUZ;
    }
    return c;
  };
  const kantenKosten = (ux: number, uy: number, vx: number, vy: number) => {
    let c = 0.5;
    if (imTeil(ux, uy, vx, vy)) c += DURCH_TEIL;
    const nz = kante.get(kantenSchluessel(pk(ux, uy), pk(vx, vy)));
    if (nz) { if ([...nz].some((n) => n !== netz)) c += FREMD_GLEICHLAUF; else c += EIGEN_GLEICHLAUF - 0.5; }
    return c;
  };
  const dist = new Float64Array(W * H * 4).fill(Infinity), vor = new Int32Array(W * H * 4).fill(-1);
  const idx = (x: number, y: number, d: number) => ((y - y0) * W + (x - x0)) * 4 + d;
  const heap: [number, number][] = [];
  const push = (k: number, i: number) => {
    heap.push([k, i]);
    let j = heap.length - 1;
    while (j > 0) { const p = (j - 1) >> 1; if (heap[p]![0] <= heap[j]![0]) break; [heap[p], heap[j]] = [heap[j]!, heap[p]!]; j = p; }
  };
  const pop = (): [number, number] => {
    const top = heap[0]!, last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let j = 0;
      for (;;) {
        const l = 2 * j + 1, r = l + 1;
        let m = j;
        if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l;
        if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r;
        if (m === j) break;
        [heap[m], heap[j]] = [heap[j]!, heap[m]!]; j = m;
      }
    }
    return top;
  };
  for (let d = 0; d < 4; d++) {
    const vx = A[0] + DIRS[d]![0], vy = A[1] + DIRS[d]![1];
    const c = startKosten(d) + kantenKosten(A[0], A[1], vx, vy), i = idx(vx, vy, d);
    if (c < dist[i]!) { dist[i] = c; vor[i] = -1; push(c, i); }
  }
  let ziel = -1, zielK = Infinity;
  while (heap.length) {
    const [c, i] = pop();
    if (c > dist[i]!) continue;
    if (c >= zielK) break;
    const d = i % 4, zelle = (i - d) / 4, x = (zelle % W) + x0, y = Math.floor(zelle / W) + y0;
    if (x === Bz[0] && y === Bz[1]) { const t = c + endKosten(d); if (t < zielK) { zielK = t; ziel = i; } continue; }
    for (let e = 0; e < 4; e++) {
      if (DIRS[e]![0] === -DIRS[d]![0] && DIRS[e]![1] === -DIRS[d]![1]) continue;
      const nx = x + DIRS[e]![0], ny = y + DIRS[e]![1];
      if (nx < x0 || nx > x1 || ny < y0 || ny > y1) continue;
      const nc = c + (e !== d ? KNICK : 0) + punktKosten(x, y, d, e) + kantenKosten(x, y, nx, ny), j = idx(nx, ny, e);
      if (nc < dist[j]!) { dist[j] = nc; vor[j] = i; push(nc, j); }
    }
  }
  if (ziel < 0) return drahtPfad(a, b, aAus ? aAus[0] !== 0 : true);
  const pts: Pkt[] = [];
  for (let i = ziel; ; ) {
    const d = i % 4, zelle = (i - d) / 4;
    pts.push([((zelle % W) + x0) / 2, (Math.floor(zelle / W) + y0) / 2]);
    if (vor[i]! < 0) break;
    i = vor[i]!;
  }
  pts.push(a);
  return vereinfache(pts.reverse());
}

/** Abzweigpunkte: Stellen ohne Klemme, an denen sich Leitungen desselben Netzes in drei oder vier Richtungen treffen */
export function abzweige(gelegt: Gelegt[], klemmen: WegKlemme[]): Pkt[] {
  const { anPunkt } = zerlege(gelegt);
  const frei = new Set(klemmen.map((k) => pk(Math.round(k.p[0] * 2), Math.round(k.p[1] * 2))));
  const out: Pkt[] = [];
  for (const [k, mm] of anPunkt) {
    if (frei.has(k)) continue;
    for (const seiten of mm.values()) if (seiten.size >= 3) { const [x, y] = k.split(",").map(Number); out.push([x! / 2, y! / 2]); break; }
  }
  return out;
}
