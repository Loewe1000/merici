// Ansicht der Brettart „zitterwaage“: je Wägung eine Balkenwaage. Jeder Gegenstand hat links und rechts einen eigenen Platz, ein Tipp legt ihn dorthin, noch
// einer nimmt ihn weg. Nach „Prüfen“ zittern die Waagen, dann steht unten je Gegenstand die Formel und seine Glocke vor der grauen vom Einzelnwiegen.
import type { KeyboardEvent } from "react";
import { DING, formelText, genauGenug, ROEMISCH, schaetzungen, sigmaText, zeileVon, type Seite, type ZitterwaageBrett, type ZitterwaageStand } from "../../content/knobel/art-zitterwaage";
import { teil, useAblauf, useLage } from "./lage";
import { Schloss } from "./ProfilTeile";
import { masse, type BrettProps } from "./typen";
import "./zitterwaage.css";

const W = 366, TITEL = 22;
/** Höhe einer Wägung und einer Ergebniszeile */
const masseVon = (b: ZitterwaageBrett) => ({ zeile: b.waegungen > 3 ? 60 : 72, ergebnis: b.gegenstaende > 3 ? 32 : 38 });
/** Umrisse der Gegenstände, Boden bei 0, 34 hoch */
const FORM = ["M-15,0V-28a3,3 0 0 1 3,-3H12a3,3 0 0 1 3,3V0Z", "M0,0a16,16 0 1 1 .01,0Z", "M-17,0L-6,-28Q0,-37 6,-28L17,0Z", "M-15,0C-19,-14 -12,-20 -9,-24V-31H9V-24C12,-20 19,-14 15,0Z"];
/** nur fürs Bild: so schwer sind A bis D, damit sich die Waage neigt */
const SCHWER = [3, 5, 4, 2];

export default function ZitterwaageAnsicht({ brett, stand, onStand }: BrettProps<ZitterwaageBrett>) {
  const { gegenstaende: n, waegungen: m, fest } = brett, { lage } = stand, { zeile, ergebnis } = masseVon(brett), H = m * zeile + TITEL + n * ergebnis + 6, t = useAblauf(), { geprueft } = useLage();
  const S = n > 3 ? 44 : 56, RECHTS = W - 4 - n * S, X = (g: number, s: Seite) => (s > 0 ? 4 : RECHTS) + (g + 0.5) * S, istFest = (w: number, g: number) => fest.some(([a, b]) => a === w && b === g);
  const lege = (w: number, g: number, s: Seite) => { if (!istFest(w, g)) onStand?.({ art: "zitterwaage", lage: lage.map((x, k) => (k === w * n + g ? (x === s ? 0 : s) : x)) } satisfies ZitterwaageStand); };
  const alt = t === null && geprueft?.art === "zitterwaage" ? geprueft.lage : null, werte = t !== null ? schaetzungen(brett, lage) : alt ? schaetzungen(brett, alt) : null;
  const AB = m * zeile, MITTE = 270, G = 13;
  const glocke = (sigma: number, boden: number, hoch: number) => { const p = Array.from({ length: 49 }, (_, i) => { const x = (i / 24 - 1) * 2.7; return `${(MITTE + x * G).toFixed(1)},${(boden - (hoch / sigma) * Math.exp(-(x * x) / (2 * sigma * sigma))).toFixed(1)}`; }); return `M${p.join("L")}`; };

  return (
    <div className="knb knb-zitterwaage" style={masse(W / 40, H / 40)}>
      <svg className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`${m} Wägungen mit ${n} Gegenständen.${werte && t !== null && t >= 1 ? ` ${werte.map((s, i) => `${DING[i]}: ${s ? `${sigmaText(s.varianz)} g` : "nicht zu berechnen"}`).join(", ")}.` : ""}`}>
        {Array.from({ length: m }, (_, w) => {
          const z = zeileVon(brett, lage, w), y = w * zeile, tisch = y + zeile - 19, schwer = z.reduce((s: number, x, g) => s - x * SCHWER[g], 0), ziel = Math.max(-1.5, Math.min(1.5, schwer * 0.4));
          // links schwerer = links tiefer: gegen den Uhrzeiger
          const winkel = t === null ? 0 : ziel * teil(t, 0, 0.24) + Math.sin(t * 95 + w * 1.7) * 1.7 * (1 - teil(t, 0.05, 0.32)) * teil(t, 0, 0.04);
          return (
            <g key={w}>
              <rect className="zw-grund" x={1} y={y + 1} width={W - 2} height={zeile - 4} rx={11} />
              <path className="zw-fuss" d={`M${W / 2 - 13},${y + zeile - 5}L${W / 2},${tisch + 3}L${W / 2 + 13},${y + zeile - 5}Z`} />
              <g transform={`rotate(${winkel.toFixed(3)} ${W / 2} ${tisch})`}>
                <path className="zw-balken" d={`M${4 + (n * S) / 2},${tisch + 4}H${W - 4 - (n * S) / 2}`} />
                {([1, -1] as Seite[]).map((s) => {
                  const x0 = s > 0 ? 6 : RECHTS + 2, x1 = x0 + n * S - 4;
                  return <path key={s} className="zw-schale" d={`M${x0},${tisch - 2}H${x1}Q${x1 - 4},${tisch + 5} ${x1 - 14},${tisch + 5}H${x0 + 14}Q${x0 + 4},${tisch + 5} ${x0},${tisch - 2}Z`} />;
                })}
                {z.flatMap((lagert, g) => ([1, -1] as Seite[]).map((s) => {
                  const da = lagert === s, zu = istFest(w, g), wo = s > 0 ? "links" : "rechts", x = X(g, s);
                  if (zu && !da && lagert !== 0) return null;
                  const tun = () => lege(w, g, s);
                  return (
                    <g
                      key={`${g}${s}`} className={`zw-platz d${g}` + (da ? " da" : "") + (zu ? " fest" : "") + (lagert !== 0 && !da ? " drueben" : "")} role="button" aria-pressed={da} aria-disabled={zu} tabIndex={onStand && !zu ? 0 : undefined}
                      aria-label={`Wägung ${ROEMISCH[w]}, ${DING[g]} ${wo}${zu ? `, vorgegeben${lagert === 0 ? ": nicht auf der Waage" : ""}` : ""}`} onClick={tun}
                      onKeyDown={(e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); tun(); } }}
                    >
                      <rect className="flaeche" x={x - S / 2} y={y} width={S} height={zeile} />
                      {!(zu && lagert === 0) && <path className="ding" d={FORM[g]} transform={`translate(${x} ${tisch - 3})`} />}
                      <text x={x} y={tisch - 17}>{DING[g]}</text>
                      {zu && lagert === 0 && <path className="nicht" d={`M${x - 9},${tisch - 8}L${x + 9},${tisch - 26}`} />}
                      {zu && <Schloss x={x + 14} y={Math.max(y + 11, tisch - 34)} />}
                    </g>
                  );
                }))}
              </g>
              <circle className="zw-nummer" cx={W / 2} cy={tisch + 6} r={10.5} /><text className="zw-nr" x={W / 2} y={tisch + 6.5}>{ROEMISCH[w]}</text>
            </g>
          );
        })}

        <text className="zw-klein" x={8} y={AB + 11}>So genau kennst du jedes Gewicht</text><path className="zw-grau" d={`M${W - 92},${AB + 11}h14`} /><text className="zw-klein rechts" x={W - 6} y={AB + 11}>einzeln: 1 g</text>
        {Array.from({ length: n }, (_, g) => {
          const y = AB + TITEL + g * ergebnis, boden = y + ergebnis - 5, hoch = (ergebnis - 7) / 2, da = t === null ? (werte ? 1 : 0) : teil(t, 0.34 + (g * 0.6) / n, 0.34 + ((g + 0.85) * 0.6) / n), s = werte?.[g] ?? null, sigma = s ? Math.sqrt(s.varianz[0] / s.varianz[1]) : 9, gut = genauGenug(brett, s), text = s ? formelText(s) : "nicht zu berechnen", mitte = y + ergebnis / 2;
          return (
            <g key={g} className={`zw-ergebnis d${g}` + (alt ? " alt" : "")}>
              <path className="zw-linie" d={`M4,${y}H${W - 4}`} />
              <path className="ding" d={FORM[g]} transform={`translate(18 ${mitte + 12.5}) scale(.74)`} /><text className="name" x={18} y={mitte + 0.5}>{DING[g]}</text>
              <path className="zw-vorlage" d={glocke(1, boden, hoch)} />
              {da > 0 ? (
                <>
                  <path className="zw-glocke" d={glocke(1 + (sigma - 1) * da, boden, hoch)} style={{ opacity: Math.min(1, da * 3) }} />
                  <g style={{ opacity: da }}>
                    <text className={s ? "formel" : "zw-klein"} x={36} y={mitte + 0.5} fontSize={s ? Math.min(14.5, 194 / (text.length * 0.38)) : undefined}>{s ? `= ${text}` : text}</text>
                    {s && <text className="sigma" x={W - 24} y={mitte + 0.5}>{sigmaText(s.varianz)} g</text>}
                    <path className={gut ? "gut" : "schlecht"} d={gut ? `M${W - 18},${mitte + 0.5}l4,4.4l7,-9` : `M${W - 17},${mitte - 4}l8.4,8.4m0,-8.4l-8.4,8.4`} />
                  </g>
                </>
              ) : <text className="zw-klein" x={36} y={mitte + 0.5}>?</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
