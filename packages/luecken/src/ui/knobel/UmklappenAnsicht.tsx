// Ansicht der Brettart „umklappen“: Graph der gegebenen Nullstellen, neue setzt man auf die Achse. Nach „Prüfen“ entsteht der Graph mit allen, eine Kopie klappt um
// die Achse in der Mitte oder dreht sich um den Punkt in der Mitte. Die Höhe ist gestaucht gezeichnet, das erhält Nullstellen, Berühren und jede Symmetrie.
import { useId, useMemo } from "react";
import { MEISTENS, mitte2, type UmklappenBrett } from "../../content/knobel/art-umklappen";
import { mitteText } from "../../content/knobel/nullstellen";
import { zahl } from "../../content/knobel/profil";
import { Achse, achseX, AW, kurvenPfad, Steckkoepfe, useAchse, Achszahlen } from "./AchseTeile";
import { FUSS, MitFuss } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./umklappen.css";

const H = 292, Y0 = 146, HALB = 112;
/** gestauchte Höhe in px: Jeder Faktor (x − a) wird zu (x − a) : √(w² + (x − a)²), außerhalb der Nullstellen wächst das Ganze wieder. So bleiben Vorzeichen,
 *  Schneiden, rundes Berühren und jede Symmetrie, und auch flache Bögen sind zu sehen. */
function gestaucht(l: readonly number[]): (x: number) => number {
  const a = Math.min(...l), b = Math.max(...l), roh = (x: number) => l.reduce((p, n) => (p * (x - n)) / Math.hypot(1.2, x - n), 1) * (1 + 2.5 * Math.max(0, a - x, x - b) ** 2);
  const k = (HALB * 0.72) / (Math.max(...Array.from({ length: 81 }, (_, i) => Math.abs(roh(a + ((b - a) * i) / 80)))) || 1);
  return (x) => roh(x) * k;
}

export default function UmklappenAnsicht({ brett, stand, onStand, stellen }: BrettProps<UmklappenBrett>) {
  const { gegeben } = brett, { neu } = stand, spielt = !!onStand, id = useId(), t = useAblauf(), { ablauf } = useLage(), alle = useMemo(() => [...gegeben, ...neu], [gegeben, neu]);
  const achse = useAchse({ spielt, eigene: neu, hoechstens: MEISTENS, gib: (l, mit) => onStand?.({ art: "umklappen", neu: l }, mit), voll: "Mehr als acht neue passen nicht aufs Brett." });
  const f0 = useMemo(() => gestaucht(gegeben), [gegeben]), f1 = useMemo(() => gestaucht(alle), [alle]);
  const zeit = t ?? 0, m = mitte2(alle) / 2, punkt = alle.length % 2 === 1, da = t === null ? 0 : teil(zeit, 0, 0.3), dreh = teil(zeit, 0.38, 0.84), stimmt = ablauf?.status === "ok" || ablauf?.status === "mehr", fertig = teil(zeit, 0.86, 1);
  const graph = t === null ? "" : kurvenPfad(f1, Y0), px = achseX(m), [a, p] = stellen?.[0] ?? [], fehlt = t !== null && zeit > 0.86 && a !== undefined;
  const farbe = `M${achseX(a ?? 0)},${Y0 - 12}Q${(achseX(a ?? 0) + achseX(p ?? 0)) / 2},${Y0 - 70} ${achseX(p ?? 0)},${Y0 - 14}`;
  return (
    <MitFuss
      klasse="knb-umklappen" spielt={spielt} hinweis={achse.hinweis} mehr={achse.leiste ?? <p className="uk-neu">neu: {neu.length}</p>}
      feld={
        <div className="knb" style={masse(AW / 40, H / 40, FUSS)}>
          <svg ref={achse.svg} {...achse.griff} className="knb-svg" viewBox={`0 0 ${AW} ${H}`} role="group" aria-label={`Graph mit den Nullstellen ${[...new Set(gegeben)].map((x) => zahl(x) + (gegeben.filter((y) => y === x).length > 1 ? " (dort berührt er die Achse)" : "")).join(", ")}. Neu: ${neu.map(zahl).join(", ") || "noch keine"}.`}>
            <clipPath id={id}><rect x={2} y={2} width={AW - 4} height={H - 4} rx={13} /></clipPath>
            <rect className="blatt" x={1} y={1} width={AW - 2} height={H - 2} rx={14} />
            <Achse y0={Y0} oben={10} unten={H - 10} />
            <g clipPath={`url(#${id})`}>
              <path className={"gegeben" + (neu.length ? " blass" : "")} opacity={1 - da} d={kurvenPfad(f0, Y0)} />
              {t !== null && zeit > 0.36 && (punkt ? <circle className="mitte" cx={px} cy={Y0} r={13} /> : <path className="mitte" d={`M${px},6V${H - 6}`} />)}
              {t !== null && <path className={"graph" + (stimmt && fertig > 0.5 ? " gut" : "")} opacity={da} d={graph} />}
              {t !== null && zeit > 0.36 && <path className={"kopie" + (stimmt && fertig > 0.5 ? " gut" : "")} opacity={stimmt ? 1 - fertig * 0.6 : 1} d={graph} transform={punkt ? `rotate(${180 * dreh} ${px} ${Y0})` : `translate(${px} 0) scale(${Math.cos(Math.PI * dreh).toFixed(4)} 1) translate(${-px} 0)`} />}
            </g>
            <Achszahlen y0={Y0} />
            {t !== null && zeit > 0.36 && <g className="mittename" transform={`translate(${Math.max(40, Math.min(AW - 40, px))} ${H - 20})`}><rect x={-34} y={-12} width={68} height={24} rx={8} /><text>{punkt ? `(${mitteText(mitte2(alle), 2)} | 0)` : `x = ${mitteText(mitte2(alle), 2)}`}</text></g>}
            {[...new Set(gegeben)].map((x) => <circle key={x} className="da" cx={achseX(x)} cy={Y0} r={6.5} />)}
            <Steckkoepfe eigene={neu} schon={gegeben} y0={Y0} wahl={achse.wahl} zieht={achse.zieht} />
            {fehlt && <g className="fehlt"><path d={farbe} /><circle cx={achseX(a!)} cy={Y0} r={11} /><circle className="hin" cx={achseX(p!)} cy={Y0} r={11} /></g>}
          </svg>
        </div>
      }
    />
  );
}
