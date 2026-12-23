// Zielschuss, Winkel-Bühne: Nacht auf dem Meer. Der Leuchtturm steht im Scheitelpunkt, der feste Schenkel ist der Steg, der
// bewegliche der Lichtstrahl. Nach dem Schuss taucht das Schiff beim richtigen Winkel auf und ein Winkelmesser zählt bis dorthin.
import { wirksam, type ZielRunde } from "../zielschuss";
import type { Schussbild } from "./ZielschussSzene";

export const WB = 600, CX = 300, CY = 300;
const ARM = 205, BOGEN = 68, KREIS = 270;
const RAD = Math.PI / 180;

export function WinkelSzene({ r, wert, erg, t, da, gold }: { r: ZielRunde; wert: number | null; erg: Schussbild | null; t: number; da: boolean; gold: boolean }) {
  const basis = r.basis ?? 0;
  const dreh = r.drehsinn ?? 1;
  const pt = (w: number, rad: number, d: 1 | -1 = dreh) => ({ x: CX + rad * Math.cos((basis + d * w) * RAD), y: CY - rad * Math.sin((basis + d * w) * RAD) });
  const sektor = (w: number, rad: number, d: 1 | -1) => {
    if (w >= 359.5) return `M ${CX - rad} ${CY} a ${rad} ${rad} 0 1 0 ${2 * rad} 0 a ${rad} ${rad} 0 1 0 ${-2 * rad} 0 Z`;
    const a = pt(0, rad, d), b = pt(w, rad, d);
    return `M ${CX} ${CY} L ${a.x} ${a.y} A ${rad} ${rad} 0 ${w > 180 ? 1 : 0} ${d === 1 ? 0 : 1} ${b.x} ${b.y} Z`;
  };
  // Liegt der Schenkel bei „spiegel“ auf der anderen Seite, wird dort gemessen
  const gespiegelt = !!r.spiegel && wert != null && wert > 180;
  const d: 1 | -1 = gespiegelt ? (dreh === 1 ? -1 : 1) : dreh;
  const winkel = wert == null ? null : gespiegelt ? 360 - wert : wert;
  const licht = wert == null ? null : pt(wert, ARM + 45);
  const l1 = wert == null ? null : pt(wert - 3.5, ARM + 55), l2 = wert == null ? null : pt(wert + 3.5, ARM + 55);
  const fest = pt(0, ARM);
  const zaehl = erg ? (da ? r.ziel : Math.round(r.ziel * t)) : 0;
  const naehe = erg ? (() => { const a = Math.abs(wirksam(r, erg.tipp) - r.ziel); return a <= r.toleranz[0] ? 3 : a <= r.toleranz[1] ? 2 : a <= r.toleranz[2] ? 1 : 0; })() : 0;
  const schiff = pt(r.ziel, ARM + 4, d);
  const abw = da && winkel != null ? winkel - r.ziel : 0;
  return (
    <>
      <defs>
        <radialGradient id="zs-see" cx="50%" cy="50%" r="65%"><stop offset="0" stopColor="#1d5f86" /><stop offset="1" stopColor="#0b2740" /></radialGradient>
        <radialGradient id="zs-licht" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={ARM + 55}><stop offset="0" stopColor="#fff6b0" stopOpacity=".95" /><stop offset="1" stopColor="#fff6b0" stopOpacity=".18" /></radialGradient>
      </defs>
      <rect width={WB} height={WB} fill="url(#zs-see)" />
      <g fill="none" stroke="#8fc6e0" strokeWidth={2.5} opacity=".28" className="zsch-wellen">
        {[40, 118, 196, 410, 490, 562].map((y, i) => <path key={y} d={`M ${-40 + i * 23} ${y} ${"q15 -8 30 0 t30 0 ".repeat(11)}`} />)}
      </g>

      {(r.hilfslinien ?? []).map((h) => {
        const e = pt(h.wert, ARM + 8), b = pt(h.wert, ARM + 34);
        return (
          <g key={h.wert} className="zsch-hilfslinie">
            <line x1={CX} y1={CY} x2={e.x} y2={e.y} />
            {!erg && <text x={b.x} y={b.y} textAnchor="middle" dominantBaseline="middle">{h.text}</text>}
          </g>
        );
      })}

      {/* Winkelmesser: erst nach dem Schuss */}
      {erg && (
        <g className="zsch-messer">
          <circle cx={CX} cy={CY} r={KREIS} />
          {Array.from({ length: 36 }, (_, i) => i * 10).map((g) => {
            const gross = g % 30 === 0, a = pt(g, KREIS, d), b = pt(g, KREIS - (gross ? 15 : 8), d), s = pt(g, KREIS - 30, d);
            return (
              <g key={g}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
                {gross && <text x={s.x} y={s.y} textAnchor="middle" dominantBaseline="middle">{g}°</text>}
              </g>
            );
          })}
        </g>
      )}

      {/* Lichtkegel und Winkel */}
      {l1 && l2 && <path className={"zsch-kegel" + (gold ? " gold" : "")} d={`M ${CX} ${CY} L ${l1.x} ${l1.y} L ${l2.x} ${l2.y} Z`} fill="url(#zs-licht)" />}
      {winkel != null && winkel > 0 && <path className="zsch-sektor" d={sektor(winkel, BOGEN, d)} />}
      {erg && zaehl > 0 && <path className="zsch-zielbogen" d={sektor(zaehl, BOGEN + 20, d)} />}
      {da && winkel != null && Math.abs(abw) >= 1 && (
        <path className="zsch-fehlkeil" d={(() => {
          const a = pt(Math.min(winkel, r.ziel), 160, d), b = pt(Math.max(winkel, r.ziel), 160, d);
          return `M ${CX} ${CY} L ${a.x} ${a.y} A 160 160 0 ${Math.abs(abw) > 180 ? 1 : 0} ${d === 1 ? 0 : 1} ${b.x} ${b.y} Z`;
        })()} />
      )}

      {/* Steg (fester Schenkel) */}
      <line className="zsch-steg" x1={CX} y1={CY} x2={fest.x} y2={fest.y} />
      <line className="zsch-steg-bretter" x1={CX} y1={CY} x2={fest.x} y2={fest.y} />

      {licht && (
        <g className="zsch-marker">
          <line className="zsch-strahl" x1={CX} y1={CY} x2={pt(wert as number, ARM).x} y2={pt(wert as number, ARM).y} />
          {!erg && <><circle cx={pt(wert as number, ARM).x} cy={pt(wert as number, ARM).y} r={24} /><circle className="punkt" cx={pt(wert as number, ARM).x} cy={pt(wert as number, ARM).y} r={7} /></>}
        </g>
      )}

      {da && (
        <g className="zsch-ziel">
          <line className="zsch-zielschenkel" x1={CX} y1={CY} x2={schiff.x} y2={schiff.y} />
          <g transform={`translate(${schiff.x} ${schiff.y})`}>
            <g className={"zsch-schiff" + (naehe >= 2 ? " gerettet" : "")}>
              {naehe >= 2 && <circle className="schein" r={40} />}
              <path d="M-30 4 H30 L20 20 H-20 Z" fill="#c8553d" stroke="#fff" strokeWidth={2.5} />
              <path d="M2 -30 V2 H24 Z" fill="#fff" /><path d="M-3 -24 V2 H-20 Z" fill="#ffe9a8" />
            </g>
          </g>
        </g>
      )}

      {/* Leuchtturm im Scheitelpunkt */}
      <circle cx={CX} cy={CY} r={22} fill="#6b7280" />
      <circle cx={CX} cy={CY} r={15} fill="#fff" />
      <circle cx={CX} cy={CY} r={10} fill="#d9483b" />
      <circle cx={CX} cy={CY} r={5} fill="#ffe36b" />

      {erg && (
        <g className={`zsch-anzeige p${da ? naehe : 4}`}>
          <rect x={12} y={12} width={158} height={64} rx={14} />
          <text x={91} y={34} className="klein">Richtig sind</text>
          <text x={91} y={64}>{zaehl}°</text>
        </g>
      )}
      {da && (
        <g transform={`translate(${WB - 96} ${WB - 34})`}>
          <g className={`zsch-stempel p${naehe}`}>
            <rect x={-88} y={-26} width={176} height={48} rx={14} />
            <text y={7}>{["Im Nebel", "Knapp dran", "Gerettet!", "Volltreffer!"][naehe]}</text>
          </g>
        </g>
      )}
    </>
  );
}
