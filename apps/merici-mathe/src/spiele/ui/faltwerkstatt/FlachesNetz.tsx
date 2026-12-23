// Flache Fassung ohne WebGL: das Netz als SVG, gefaltet wird in einer schrägen Parallelansicht. Voll spielbar.
import type { PointerEvent } from "react";
import { falte, mitte, punkt3, raumEcken, type P2, type P3 } from "../../faltwerkstatt";
import { FARBEN, marken, type Ansichtsdaten } from "./marken";

export function FlachesNetz({ daten, label, onPunkt }: { daten: Ansichtsdaten; label: string; onPunkt: (p: P2) => void }) {
  const { aufgabe, falt, netz } = daten;
  const a = 0.6 * falt, k = 0.95 * falt;
  const bild = ([x, y, z]: P3): P2 => [x * Math.cos(a) - z * Math.sin(a), (x * Math.sin(a) + z * Math.cos(a)) * Math.cos(k) - y * Math.sin(k)];
  const tiefe = ([x, y, z]: P3) => (x * Math.sin(a) + z * Math.cos(a)) * Math.sin(k) + y * Math.cos(k);
  const lagen = falte(netz, falt);
  const ecken = raumEcken(netz, falt);
  const reihe = ecken.map((ps, i) => ({ i, t: ps.reduce((s, p) => s + tiefe(p), 0) / ps.length })).sort((x, y) => x.t - y.t);
  const flach = [...netz.flaechen, ...(aufgabe.plaetze ?? [])].flatMap((f) => f.pts);
  // fertig gefaltet darf der Körper das ganze Bild füllen
  const alle = falt > 0.97 ? ecken.flat().map(bild) : [...flach, ...ecken.flat().map(bild)];
  const x0 = Math.min(...alle.map((p) => p[0])) - 0.3, x1 = Math.max(...alle.map((p) => p[0])) + 0.3;
  const y0 = Math.min(...alle.map((p) => p[1])) - 0.3, y1 = Math.max(...alle.map((p) => p[1])) + 0.3;
  const m = marken(daten);
  const loch = m.loch && falt > 0.97 ? raumEcken({ ...netz, flaechen: [...netz.flaechen, m.loch] }, falt)[netz.flaechen.length].map(bild) : null;
  const auf = (i: number, p: P2) => bild(punkt3(lagen[i], p));
  const tipp = (e: PointerEvent<SVGSVGElement>) => {
    const ctm = e.currentTarget.getScreenCTM();
    if (!ctm || falt > 0.01) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    onPunkt([p.x, p.y]);
  };
  return (
    <svg className="fw-flach" viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} role="img" aria-label={label} onPointerUp={tipp}>
      <defs>
        <pattern id="fw-streifen" width="0.36" height="0.36" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="0.36" height="0.36" fill="#6b2fa0" />
          <rect width="0.12" height="0.36" fill="#ffffff" />
        </pattern>
      </defs>
      {m.plaetze.map((f, n) => {
        const c = mitte(f.pts);
        return (
          <g key={"p" + n}>
            <polygon points={f.pts.map((p) => p.join(",")).join(" ")} fill="#fffdf6" fillOpacity="0.55" stroke="#33261a" strokeWidth="0.05" strokeDasharray="0.16 0.12" />
            <text x={c[0]} y={c[1]} fontSize="0.6" fontWeight="800" textAnchor="middle" dominantBaseline="central" fill="#2b1d10">+</text>
          </g>
        );
      })}
      {reihe.map(({ i }) => {
        const f = netz.flaechen[i];
        const s = mitte(ecken[i].map(bild));
        const rahmen = m.rahmen.find((r) => r.flaeche === i);
        // Gegenfläche aufgedeckt: die anderen Flächen werden zu Glas, damit man beide sieht
        const glas = daten.gezeigt && aufgabe.art === "flaeche" && !rahmen;
        return (
          <g key={i}>
            <polygon points={ecken[i].map((p) => bild(p).join(",")).join(" ")} fill={m.doppelt.includes(i) ? "url(#fw-streifen)" : m.kaputt === i ? "#e0473a" : FARBEN[i % FARBEN.length]}
              fillOpacity={glas ? 0.15 : falt > 0.5 ? (aufgabe.art === "flaeche" ? 0.6 : 0.9) : 1} stroke="#33261a" strokeWidth="0.03" strokeLinejoin="round" />
            {rahmen && <polygon points={f.pts.map((p) => { const c = mitte(f.pts); return auf(i, [p[0] + (c[0] - p[0]) * 0.09, p[1] + (c[1] - p[1]) * 0.09]).join(","); }).join(" ")} fill="none" stroke={rahmen.farbe} strokeWidth="0.1" strokeLinejoin="round" />}
            <text x={s[0]} y={s[1]} opacity={glas ? 0 : 1} fontSize="0.42" fontWeight="800" textAnchor="middle" dominantBaseline="central" fill="#2b1d10">{"ABCDEF"[i]}</text>
            {m.striche.filter((st) => st.flaeche === i).map((st, n) => {
              const p = auf(i, st.a), q = auf(i, st.b);
              return <line key={n} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={st.farbe} strokeWidth={st.dick} strokeLinecap="round" />;
            })}
          </g>
        );
      })}
      {loch && <polygon points={loch.map((p) => p.join(",")).join(" ")} fill="none" stroke="#d62f25" strokeWidth="0.11" strokeDasharray="0.22 0.14" strokeLinejoin="round" />}
      {m.punkte.map((q, n) => {
        const p = auf(q.flaeche, q.p);
        return q.hof
          ? <circle key={n} cx={p[0]} cy={p[1]} r={q.r * 1.8} fill={q.farbe} fillOpacity="0.45" stroke={q.farbe} strokeWidth="0.06" />
          : <circle key={n} cx={p[0]} cy={p[1]} r={q.r} fill={q.farbe} stroke="#33261a" strokeWidth="0.03" />;
      })}
    </svg>
  );
}
