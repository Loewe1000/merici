// Form „steinwaage“ des Zahlenbretts: Gewichte Ziffer für Ziffer mit Pfeilen einstellen. Nach „Prüfen“ legt die Waage alle Wiegungen nacheinander
// auf, neben jeder Anzeige des Zettels steht dann die eigene. Vorher läuft nichts mit.
import { ChevronDown, ChevronUp } from "lucide-react";
import type { ZahlenBrett } from "../../content/knobel";
import { kannStellen } from "../../content/knobel";
import { gewichte, wiegungenVon, zehntelText, zeigtAn } from "../../content/knobel/form-steinwaage";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { Halteknopf, useFeldwahl, Zeichnung } from "./ZahlenPult";
import "./steinwaage.css";

/** Kugel, Würfel oder Kegel; Mitte unten bei (x, y), Breite g */
function Stein({ art, x, y, g }: { art: number; x: number; y: number; g: number }) {
  return (
    <g className={`stein s${art}`} transform={`translate(${x} ${y}) scale(${g / 40})`}>
      {art === 0 ? <><circle cx={0} cy={-19} r={18} /><path className="glanz" d="M-10 -25A12 12 0 0 1 -2 -32" /></>
        : art === 1 ? <><path d="M-18 -26H10V0H-18Z" /><path className="oben" d="M-18 -26L-9 -35H18L10 -26Z" /><path className="seite" d="M10 -26L18 -35V-9L10 0Z" /></>
          : <><path d="M0 -40L18 -4C14 2 -14 2 -18 -4Z" /><path className="glanz" d="M-11 -8L-2 -28" /></>}
    </g>
  );
}
const Bild = ({ art, g }: { art: number; g: number }) => <svg className="knb-steinbild" width={g} height={g} viewBox="-20 -41 40 44" aria-hidden="true"><Stein art={art} x={0} y={0} g={40} /></svg>;
const steinListe = (steine: readonly number[]) => steine.flatMap((n, i) => Array.from({ length: n }, () => i));

export default function SteinwaageAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), lage = useLage(), wahl = useFeldwahl(brett, stand, onStand), alle = wiegungenVon(brett), einzeln = brett.steinwaage!.allein?.length ?? 0;
  // eigene Anzeigen gehören zum zuletzt geprüften Versuch und werden grau, sobald sich etwas ändert
  // (während die Waage läuft, steht der gerade geprüfte Versuch noch nicht in der Lage: dann gilt das Brett)
  const geprueft = t === null ? lage.geprueft : stand, alt = t === null && lage.alt, g = geprueft ? gewichte(geprueft) : [], eigene = g.length && g.every((x) => x !== null) ? alle.map((w) => zeigtAn(w.steine, g as number[])) : null;
  const schritt = 0.94 / alle.length, jetzt = t === null ? -1 : t >= 1 ? alle.length : Math.min(alle.length - 1, Math.floor(t / schritt)), falsch = eigene ? eigene.findIndex((e, i) => e !== alle[i].soll) : -1;
  /** Wiegung, die auf der Waage zu sehen ist: während des Ablaufs die laufende, danach die gemeldete */
  const zeigt = t === null || !eigene ? -1 : jetzt < alle.length ? jetzt : falsch >= 0 ? falsch : alle.length - 1, phase = t === null || jetzt >= alle.length ? 1 : (t - jetzt * schritt) / schritt;
  const da = (i: number) => !!eigene && (t === null || i < jetzt || (i === jetzt && phase > 0.55));
  const text = zeigt >= 0 && phase > 0.55 ? zehntelText(eigene![zeigt]) : "0,0", spielt = !!onStand, knoepfe = spielt || !!imSpiel;
  const eigen = (i: number) => (
    <span className={"eigen" + (da(i) ? (eigene![i] === alle[i].soll ? " passt" : " daneben") : "") + (alt ? " alt" : "")} aria-label={da(i) ? `bei dir ${zehntelText(eigene![i])}` : undefined}>
      {da(i) && <>{zehntelText(eigene![i])}<svg viewBox="0 0 12 12" aria-hidden="true"><path d={eigene![i] === alle[i].soll ? "M1.5 6.5L4.5 9.5L10.5 2.5" : "M2 2L10 10M10 2L2 10"} /></svg></>}
    </span>
  );
  return (
    <div className="knb knb-mitpult knb-steinwaage" style={{ "--steine": brett.felder.length } as React.CSSProperties}>
      <div className="knb-wiegen">
        <Zeichnung lesen={150} start={{ b: 150, h: 160 }} klasse="knb-waagenbild" name={zeigt >= 0 ? `Auf der Waage: ${alle[zeigt].name}. Anzeige ${text} kg` : "Leere Waage"}>
          {({ b, h }) => {
            const m = b / 2, w = Math.min(b * 0.94, h * 1.15), unten = h - Math.max(2, (h - w * 0.95) / 2), kasten = w * 0.34, platte = unten - kasten - w * 0.05, liste = zeigt >= 0 ? steinListe(alle[zeigt].steine) : [], s = Math.min(w * 0.31, 74);
            return (
              <>
                {liste.map((art, i) => { const p = teil(phase, i * 0.1, 0.28 + i * 0.1); return <g key={`${zeigt}-${i}`} opacity={Math.min(1, p * 2)}><Stein art={art} x={m + (i - (liste.length - 1) / 2) * s * 1.02} y={platte - 1 - (1 - p) * w * 0.25} g={s} /></g>; })}
                <rect className="platte" x={m - w / 2} y={platte} width={w} height={w * 0.05} rx={w * 0.02} />
                <path className="kasten" d={`M${m - w * 0.4} ${platte + w * 0.05}H${m + w * 0.4}L${m + w * 0.46} ${unten}H${m - w * 0.46}Z`} />
                <rect className="fenster" x={m - w * 0.27} y={platte + w * 0.1} width={w * 0.54} height={kasten * 0.68} rx={w * 0.025} />
                <text className="anzeige" x={m} y={platte + w * 0.16 + kasten * 0.36} fontSize={w * 0.17} textAnchor="middle">{text}<tspan fontSize={w * 0.1}> kg</tspan></text>
              </>
            );
          }}
        </Zeichnung>
        <table className="knb-wiegezettel">
          <thead><tr><th scope="col">Zettel</th><th scope="col">Anzeige</th><th scope="col">bei dir</th></tr></thead>
          <tbody>{alle.map((w, i) => !w.allein && (
            <tr key={i} className={(zeigt === i ? "dran" : "")}>
              <td aria-label={w.name}><span className="steine">{steinListe(w.steine).map((art, k) => <Bild key={k} art={art} g={26} />)}</span></td>
              <td className="soll">{zehntelText(w.soll)}<small> kg</small></td><td>{eigen(i)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="knb-steine">
        {brett.felder.map((f, i) => {
          const hundertstel = gewichte(stand)[i] ?? 0, kann = (um: number) => spielt && kannStellen(brett, stand, i, (hundertstel + um) / 100), name = f.titel ?? f.name;
          const pfeil = (um: number) => knoepfe && <Halteknopf name={`${name} ${um > 0 ? "plus" : "minus"} ${Math.abs(um) === 10 ? "0,1" : "0,01"}`} aus={!kann(um)} klasse={"knb-stufe" + (spielt ? "" : " unsichtbar")} tun={() => { if (kann(um)) wahl.stelle(i, (hundertstel + um) / 100); }}>{um > 0 ? <ChevronUp size={26} strokeWidth={2.6} aria-hidden="true" /> : <ChevronDown size={26} strokeWidth={2.6} aria-hidden="true" />}</Halteknopf>;
          return (
            <div key={i} className="knb-steinfeld" role="group" aria-label={name}>
              <span className="kopf"><Bild art={i} g={34} /><b>{name}</b></span>
              <span className="null">0,</span>{pfeil(10)}{pfeil(1)}
              <span className="z z1" aria-label={`${name}: ${stand.texte[i]} kg`}>{Math.floor(hundertstel / 10)}</span><span className="z z2" aria-hidden="true">{hundertstel % 10}</span><small className="kg">kg</small>
              <span className="unten" />{pfeil(-10)}{pfeil(-1)}
              {i < einzeln && <span className={"allein" + (zeigt === i ? " dran" : "")}>allein: <b>{zehntelText(alle[i].soll)}</b>{eigen(i)}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
