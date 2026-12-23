// Ersatz ohne 3D: Draufsicht (x₁, x₂) und Seitenansicht (x₁, x₃) als SVG, mit demselben Spielstand wie die 3D-Szene.
import { NAH, abstand, befund, flugEnde, ort1, ort2, zahlT, type Vec } from "../../kollision";
import type { SzenenDaten } from "./szene";

const W = 340, H = 300, R = { l: 30, r: 12, t: 12, b: 26 };

function Ansicht({ d, hoch, titel }: { d: SzenenDaten; hoch: 1 | 2; titel: string }) {
  const r = d.runde;
  const ende = flugEnde(r, d.bahn);
  // Ausschnitt wächst mit, falls ein eingestellter Start außerhalb liegt
  const punkte = [r.A, ort1(r, ende), d.start2, ...(d.bahn ? [d.bahn.B, ort2(d.bahn, ende)] : [])];
  const x0 = Math.min(0, ...punkte.map((p) => Math.floor(p[0]))), y0 = Math.min(0, ...punkte.map((p) => Math.floor(p[hoch])));
  const nX = Math.max(12, ...punkte.map((p) => Math.ceil(p[0]))), nY = Math.max(hoch === 1 ? 12 : 9, ...punkte.map((p) => Math.ceil(p[hoch])));
  const px = (x: number) => R.l + ((x - x0) / (nX - x0)) * (W - R.l - R.r);
  const py = (y: number) => H - R.b - ((y - y0) / (nY - y0)) * (H - R.t - R.b);
  const P = (p: Vec): [number, number] => [px(p[0]), py(p[hoch])];
  const treff = d.bahn ? befund(r, d.bahn, ende).treff : null;
  const gekracht = treff !== null && d.tau >= treff - 1e-6;
  const tau = gekracht ? treff : d.tau;
  const bahn = d.bahn;
  const q1 = P(ort1(r, tau)), q2 = P(bahn ? ort2(bahn, tau) : d.start2);
  const linie = (a: Vec, b: Vec, klasse: string) => { const p = P(a), q = P(b); return <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} className={klasse} />; };
  const nah = !!bahn && d.tau > 0.05 && !gekracht && abstand(ort1(r, tau), ort2(bahn, tau)) < NAH;
  return (
    <figure className="kk-fig">
      <figcaption>{titel}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${titel} der beiden Drohnen`}>
        {Array.from({ length: nX - x0 + 1 }, (_, i) => x0 + i).map((x) => <g key={"x" + x}><line x1={px(x)} x2={px(x)} y1={py(y0)} y2={py(nY)} className="kk-gitter" />{x % 2 === 0 && <text x={px(x)} y={H - 10} textAnchor="middle" className="kk-tick">{zahlT(x)}</text>}</g>)}
        {Array.from({ length: nY - y0 + 1 }, (_, i) => y0 + i).map((y) => <g key={"y" + y}><line x1={px(x0)} x2={px(nX)} y1={py(y)} y2={py(y)} className="kk-gitter" />{y % 2 === 0 && <text x={R.l - 7} y={py(y) + 4} textAnchor="end" className="kk-tick">{zahlT(y)}</text>}</g>)}
        {d.linie1 && linie(r.A, ort1(r, ende), "kk-bahn k1")}
        {bahn && d.linie2 && linie(bahn.B, ort2(bahn, ende), "kk-bahn k2")}
        {!d.linie1 && linie(r.A, ort1(r, 0.7), "kk-spur k1")}
        {bahn && !d.linie2 && linie(bahn.B, ort2(bahn, bahn.d + 0.7), "kk-spur k2")}
        {d.tau > 0 && linie(r.A, ort1(r, tau), "kk-spur k1")}
        {d.tau > 0 && bahn && linie(bahn.B, ort2(bahn, tau), "kk-spur k2")}
        {d.zeigeS && <circle cx={P(r.S)[0]} cy={P(r.S)[1]} r={13} className="kk-s" />}
        {nah && <line x1={q1[0]} y1={q1[1]} x2={q2[0]} y2={q2[1]} className="kk-nahlinie" />}
        {[q1, q2].map((q, i) => <g key={i}><circle cx={q[0]} cy={q[1]} r={11} className={`kk-punkt k${i + 1}`} /><text x={q[0]} y={q[1] + 4} textAnchor="middle" className="kk-nr">{i + 1}</text></g>)}
        {gekracht && <circle cx={q1[0]} cy={q1[1]} r={20} className="kk-netz" />}
      </svg>
    </figure>
  );
}

export function Plan2D({ d }: { d: SzenenDaten }) {
  return (
    <div className="kk-plan">
      <Ansicht d={d} hoch={1} titel="Draufsicht (x₁ und x₂)" />
      <Ansicht d={d} hoch={2} titel="Seitenansicht (x₁ und x₃)" />
    </div>
  );
}
