// Jahrgang 12/13 · Kapitel 4.2 (eA): Sinus-Modelle (exakt, π-Vielfache als Brüche): Helfer für modfkt-sinus-modell und modfkt-sinus-sachkontext.
// a·sin(b·t + c) + d mit b = 2π/p, c = π/2 − b·t_H reduziert auf (−π; π].

import { equivalentTerms, evaluateTerm, parseTerm } from "@schule/luecken/src/content/term";
import { tx, cl } from "./util-k12-k2c";
import { Qn, qAdd, qDiv, qMul, qSub, qVal, qEq, Q0, type Q } from "./util-k12-k3c";

/** Vielfaches k·π als Term-Feld-Text: pi/6, 5pi/31, -2pi/31, 3pi, 0 */
export function piInp(k: Q): string {
  if (k.n === 0) return "0";
  const a = Math.abs(k.n);
  return `${k.n < 0 ? "-" : ""}${a === 1 ? "" : a}π${k.d === 1 ? "" : `/${k.d}`}`;
}
/** Vielfaches k·π als TeX */
export function piTex(k: Q): string {
  if (k.n === 0) return "0";
  const a = Math.abs(k.n);
  const top = `${a === 1 ? "" : a}\\pi`;
  return `${k.n < 0 ? "-" : ""}${k.d === 1 ? `${top} ` : `\\frac{${top}}{${k.d}}`}`;
}
/** Vielfaches k·π im Fließtext */
export function piText(k: Q): string {
  if (k.n === 0) return "0";
  const a = Math.abs(k.n);
  return `${k.n < 0 ? "−" : ""}${a === 1 ? "" : a}π${k.d === 1 ? "" : `/${k.d}`}`;
}
/** auf (−1; 1] reduzieren */
export function redPi(k: Q): Q {
  let v = k;
  while (qVal(v) > 1 + 1e-12) v = qSub(v, Qn(2));
  while (qVal(v) <= -1 + 1e-12) v = qAdd(v, Qn(2));
  return v;
}

export interface SinModel {
  a: number; d: number;
  /** Periode und Hochpunkt (Q: Stunden, Monate …) */
  p: Q; tH: Q;
  /** b/π und c/π (c reduziert) */
  bk: Q; ck: Q;
  /** c vor der Reduktion (Vielfaches von π) */
  ckRaw: Q;
}
/** Modell aus Periode und Hochpunktzeit */
export function sinModel(a: number, d: number, p: Q, tH: Q): SinModel {
  const bk = qDiv(Qn(2), p);
  const ckRaw = qSub(Qn(1, 2), qMul(bk, tH));
  return { a, d, p, tH, bk, ck: redPi(ckRaw), ckRaw };
}
/** Modell aus Periode und Tiefpunktzeit tT: c = 3π/2 − b·tT */
export function sinModelLow(a: number, d: number, p: Q, tT: Q): SinModel {
  const bk = qDiv(Qn(2), p);
  const ckRaw = qSub(Qn(3, 2), qMul(bk, tT));
  const tH = qAdd(tT, qDiv(p, Qn(2)));
  return { a, d, p, tH, bk, ck: redPi(ckRaw), ckRaw };
}
export const sinVal = (m: SinModel, t: number): number => m.a * Math.sin(qVal(m.bk) * Math.PI * t + qVal(m.ck) * Math.PI) + m.d;
const num = (v: number) => (v === 1 ? "" : tx(v));
const numI = (v: number) => (v === 1 ? "" : String(cl(v)));
/** TeX: 2\sin\left(\frac{\pi}{6}t+\frac{\pi}{2}\right)+3{,}2 (Variable v) */
export function sinTex(m: SinModel, name = "f", v = "t"): string {
  const b = `${piTex(m.bk)}${v}`;
  const c = m.ck.n === 0 ? "" : `${m.ck.n < 0 ? "" : "+"}${piTex(m.ck)}`;
  const d = m.d === 0 ? "" : `${m.d < 0 ? "" : "+"}${tx(m.d)}`;
  return `${name}(${v})=${num(m.a)}\\sin\\left(${b}${c}\\right)${d}`;
}
/** Term-Feld-Text von a·sin(b t + c) + d */
export function sinInp(m: SinModel, v = "t"): string {
  const b = `${piInp(m.bk)}*${v}`;
  const c = m.ck.n === 0 ? "" : `${m.ck.n < 0 ? "" : "+"}${piInp(m.ck)}`;
  const d = m.d === 0 ? "" : `${m.d < 0 ? "" : "+"}${String(cl(m.d))}`;
  return `${numI(m.a)}sin(${b}${c})${d}`;
}
/** wie sinInp, aber mit anderem c (Vielfaches von π) – für Fehlerterme */
export function sinInpC(m: SinModel, ck: Q, v = "t"): string {
  const b = `${piInp(m.bk)}*${v}`;
  const c = ck.n === 0 ? "" : `${ck.n < 0 ? "" : "+"}${piInp(ck)}`;
  const d = m.d === 0 ? "" : `${m.d < 0 ? "" : "+"}${String(cl(m.d))}`;
  return `${numI(m.a)}sin(${b}${c})${d}`;
}
/** Sicherheitsnetz im Generator: der Term-Feld-Text rechnet wie das Modell (an mehreren Stellen) */
export function assertSin(m: SinModel, inp: string, v = "t"): void {
  const node = parseTerm(inp, { exp: false, ln: false });
  if (!node.ok) throw new Error("sinInp nicht lesbar: " + inp);
  for (const t of [0.7, 1.3, 2.9, 5.1, 9.4, 17.3]) {
    const got = evaluateTerm(node.node, { [v]: t });
    if (Math.abs(got - sinVal(m, t)) > 1e-9) throw new Error(`sinInp ${inp}: ${got} ≠ ${sinVal(m, t)} bei ${t}`);
  }
  void equivalentTerms; void qEq; void Q0;
}
/** Zeit in Stunden als Uhrzeit: 3,5 → „3:30 Uhr“ */
export function clockText(h: number): string {
  const total = Math.round(h * 60);
  const hh = Math.floor(total / 60) % 24, mm = total % 60;
  return `${hh}:${String(mm).padStart(2, "0")} Uhr`;
}
/** Dauer in Stunden und Minuten: 6,2 → „6 h 12 min“ */
export function durText(h: number): string {
  const total = Math.round(h * 60);
  const hh = Math.floor(total / 60), mm = total % 60;
  return mm === 0 ? `${hh} h` : hh === 0 ? `${mm} min` : `${hh} h ${mm} min`;
}
