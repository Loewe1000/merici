// Ansicht der Brettart „halteplan“: Gitter aus Punkteständen, Rot führt nach rechts, Schwarz nach unten. Antippen setzt ein Stoppschild (Achteck). Nach
// „Prüfen“ läuft ein Strom durch das Gitter, teilt sich nach den Wahrscheinlichkeiten und sammelt sich an den Schildern; die Bombe zweigt überall etwas ab.
import { useId, useState } from "react";
import { alsZahl } from "../../content/knobel/bruch";
import { feldName, feldZahlen, type HalteplanBrett, letztesFeld, mitVorzeichen, punkteIn, strom } from "../../content/knobel/art-halteplan";
import { knapp } from "../../content/knobel/knapp";
import { useFinger } from "./finger";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./halteplan.css";

const W = 366, OBEN = 66;
const schritt = (b: HalteplanBrett) => ({ px: Math.min(68, 354 / (b.rot + 1)), py: b.schwarz > 4 ? 52 : 56 });
const halteplanHoehe = (b: HalteplanBrett): number => OBEN + (b.schwarz + 1) * schritt(b).py + 6;
const achteck = (x: number, y: number, w: number, h: number, e = 11) => `M${x - w / 2 + e},${y - h / 2}H${x + w / 2 - e}L${x + w / 2},${y - h / 2 + e}V${y + h / 2 - e}L${x + w / 2 - e},${y + h / 2}H${x - w / 2 + e}L${x - w / 2},${y + h / 2 - e}V${y - h / 2 + e}Z`;
const prozent = (p: number) => (p > 0 && p < 0.005 ? "<1\u202f%" : `${Math.round(100 * p)}\u202f%`);

export default function HalteplanAnsicht({ brett, stand, onStand }: BrettProps<HalteplanBrett>) {
  const { rot, schwarz, punkte, bombe } = brett, { stopp } = stand, spielt = !!onStand, t = useAblauf(), { geprueft } = useLage(), ende = letztesFeld(brett), H = halteplanHoehe(brett), { px, py } = schritt(brett);
  const id = useId().replace(/\W/g, ""), [zeiger, setZeiger] = useState<number | null>(null), x0 = (W - (rot + 1) * px) / 2 + px / 2, y0 = OBEN + py / 2, bw = Math.min(50, px - 13), bh = 38;
  const X = (f: number) => x0 + feldZahlen(brett, f)[0] * px, Y = (f: number) => y0 + feldZahlen(brett, f)[1] * py, felder = Array.from({ length: ende + 1 }, (_, f) => f), s = strom(brett, stopp), da = s.da.map(alsZahl), boom = s.bombe.map(alsZahl);
  const schalte = (f: number) => { if (f < ende) onStand?.({ art: "halteplan", stopp: stopp.includes(f) ? stopp.filter((x) => x !== f) : [...stopp, f].sort((p, q) => p - q) }); };
  const { svg, griff } = useFinger(spielt, {
    runter: () => {},
    hoch: (p) => {
      if (p.weit) return;
      const r = Math.floor((p.x - x0) / px + 0.5), z = Math.floor((p.y - y0) / py + 0.5);
      setZeiger(null);
      if (r >= 0 && r <= rot && z >= 0 && z <= schwarz) schalte(r + z * (rot + 1));
    },
  });
  useTasten(spielt, (taste) => {
    const um = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -(rot + 1), ArrowDown: rot + 1 }[taste], f = zeiger ?? 0;
    if (um !== undefined) { const neu = zeiger === null ? 0 : f + um; if (neu >= 0 && neu <= ende && (Math.abs(um) > 1 || Math.floor(neu / (rot + 1)) === Math.floor(f / (rot + 1)))) setZeiger(neu); return true; }
    if (taste === " " && zeiger !== null) { schalte(zeiger); return true; }
    return false;
  });

  // Strom: vorn = so viele Karten weit ist er; Breite der Linie = Wahrscheinlichkeit
  const vorn = t === null ? -1 : teil(t, 0, 0.8) * (rot + schwarz + 0.6), halt = (f: number) => f === ende || stopp.includes(f), tiefe = (f: number) => { const [r, z] = feldZahlen(brett, f); return r + z; };
  const fluss = (f: number) => Math.max(0, Math.min(1, vorn - tiefe(f))), voll = (f: number) => (t !== null && da[f] > 0 && halt(f) ? Math.max(0, Math.min(1, (vorn - tiefe(f) + 0.35) / 0.6)) : 0), breite = (p: number) => 1.5 + 13 * p;
  const zuletzt = t === null && geprueft?.art === "halteplan" ? geprueft : null, mittel = alsZahl(zuletzt ? strom(brett, zuletzt.stopp).mittel : s.mittel), fertig = t !== null && t >= 0.84, boomGanz = boom.reduce((a, p, f) => a + p * fluss(f), 0);
  const karte = (x: number, farbe: string, zahl: number, wert: string, pfeil: string) => (
    <g className={`karte ${farbe}`} transform={`translate(${x} 9)`}>
      <rect className="fach" x={-8} y={-5} width={90} height={56} rx={9} />
      <text className="mal" x={0} y={24}>{zahl} ×</text>
      <rect x={24} y={0} width={32} height={46} rx={5} /><path className="zeichen" d={farbe === "rot" ? "M40,6l5.4,7l-5.4,7l-5.4,-7z" : "M40,6c2,3.6 6,5.4 6,9a3.4,3.4 0 0 1 -5.2,2.6l1.2,3h-4l1.2,-3a3.4,3.4 0 0 1 -5.2,-2.6c0,-3.6 4,-5.4 6,-9z"} />
      <text className="wert" x={40} y={34}>{wert}</text>
      <path className="pfeil" d={pfeil} />
    </g>
  );
  return (
    <div className="knb-halteplan">
      <div className="knb" style={masse(W / 40, H / 40)}>
        <svg ref={svg} {...griff} className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Gitter, ${rot + 1} mal ${schwarz + 1} Felder. ${stopp.length ? `Stoppschild bei ${stopp.map((f) => feldName(brett, f)).join("; ")}` : "Kein Stoppschild"}.`}>
          <rect className="grund" x={1} y={1} width={W - 2} height={H - 2} rx={14} />
          {karte(14, "rot", rot, mitVorzeichen(punkte[0]), "M61,23H76M70,17l6,6l-6,6")}
          {karte(110, "schwarz", schwarz, mitVorzeichen(punkte[1]), "M68,14V32M62,26l6,6l6,-6")}
          {bombe && <g className="karte bombe" transform="translate(208 9)"><rect className="fach" x={-8} y={-5} width={48} height={56} rx={9} /><rect x={0} y={0} width={32} height={46} rx={5} /><circle cx={15} cy={27} r={9} /><path className="lunte" d="M21,20q4,-3 3,-9" /><path className="funke" d="M24,6v6M21,9h6" />{t !== null && <text className="anteil" x={45} y={24}>{prozent(boomGanz)}</text>}</g>}
          {(fertig || zuletzt) && <g className={"ergebnis" + (zuletzt ? " alt" : "")}><text className="wort" x={W - 12} y={18}>{zuletzt ? "zuletzt im Mittel" : "im Mittel"}</text><text className="zahl" x={W - 12} y={41}>{knapp(mittel)}</text></g>}

          {felder.map((f) => {
            const [r, z] = feldZahlen(brett, f), zu = halt(f), blass = !da[f] || zu, u = fluss(f), rest = rot - r + schwarz - z + (bombe ? 1 : 0), nachRechts = r < rot, nachUnten = z < schwarz;
            return (
              <g key={f}>
                {nachRechts && <path className={"weg rot" + (blass ? " blass" : "")} d={`M${X(f) + bw / 2 + 1},${Y(f)}h${px - bw - 4}m-4,-3.6l4,3.6l-4,3.6`} />}
                {nachUnten && <path className={"weg schwarz" + (blass ? " blass" : "")} d={`M${X(f)},${Y(f) + bh / 2 + 1}v${py - bh - 4}m-3.6,-4l3.6,4l3.6,-4`} />}
                {!blass && u > 0 && nachRechts && <path className="strom" strokeWidth={breite((da[f] * (rot - r)) / rest)} d={`M${X(f)},${Y(f)}h${px * u}`} />}
                {!blass && u > 0 && nachUnten && <path className="strom" strokeWidth={breite((da[f] * (schwarz - z)) / rest)} d={`M${X(f)},${Y(f)}v${py * u}`} />}
                {!blass && u > 0 && boom[f] > 0 && <path className="strom boom" strokeWidth={breite(boom[f])} d={`M${X(f)},${Y(f)}l${(bw / 2 + 5) * u},${(bh / 2 + 5) * u}`} />}
              </g>
            );
          })}
          {felder.map((f) => {
            const zu = halt(f), v = voll(f), wert = punkteIn(brett, f), umriss = zu ? achteck(X(f), Y(f), bw, bh) : undefined;
            return (
              <g key={f} className={"feld" + (zu ? " stopp" : "") + (f === ende ? " ende" : "") + (da[f] ? "" : " blass") + (f === zeiger && spielt ? " zeiger" : "")}>
                {umriss ? <path className="flaeche" d={umriss} /> : <rect className="flaeche" x={X(f) - bw / 2} y={Y(f) - bh / 2} width={bw} height={bh} rx={8} />}
                {v > 0 && <><clipPath id={`${id}-${f}`}><path d={achteck(X(f), Y(f), bw - 4, bh - 4, 9.5)} /></clipPath><rect className="pegel" clipPath={`url(#${id}-${f})`} x={X(f) - bw / 2} y={Y(f) + bh / 2 - 2 - (bh - 4) * v * Math.max(0.05, da[f])} width={bw} height={bh} /></>}
                <text className="stand" x={X(f)} y={Y(f) + (v > 0 ? -7 : 0.5)}>{mitVorzeichen(wert)}</text>
                {v > 0 && <text className="anteil" x={X(f)} y={Y(f) + 9.5} opacity={v}>{prozent(da[f])}</text>}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
