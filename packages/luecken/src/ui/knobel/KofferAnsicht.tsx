// Form „koffer“ des Zahlenbretts: Koffer mit Gewicht, dazu die Zettel für je zwei Koffer. Zettel haken sich beim Einstellen ab; welches Paar dazu gehört,
// steht nie da. Nach dem Lösen heben sich die Paare der Reihe nach, der passende Zettel leuchtet.
import { Lock } from "lucide-react";
import type { ZahlenBrett } from "../../content/knobel";
import { kofferReihen, type Zettelstand, zettelZeilen } from "../../content/knobel/form-koffer";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useFeldwahl, Ziffernpult } from "./ZahlenPult";
import "./koffer.css";

/** alle Paare einer Reihe, der Summe nach: so gehören sie zu den geordneten Zetteln */
const paare = (w: readonly (number | null)[]) => w.flatMap((a, i) => w.slice(i + 1).map((b, k) => ({ von: i, zu: i + 1 + k, kg: (a ?? 0) + (b ?? 0) }))).sort((p, q) => p.kg - q.kg);

function Zettelreihe({ zettel, zuviel, dran, plaetze, name }: { zettel: Zettelstand[]; zuviel: number[]; dran: number; plaetze: number; name: string }) {
  return (
    <ul className="knb-wiegezettel6" style={{ "--n": plaetze } as React.CSSProperties} aria-label={name}>
      {Array.from({ length: plaetze }, (_, i) => { const z = zettel[i]; return <li key={i} className={z ? (z.haken ? "passt" : "") + (dran === i ? " dran" : "") : "frei"} aria-label={z ? `${z.kg} kg${z.haken ? ", passt" : ""}` : undefined}>{z && <><b>{z.kg}</b><small>kg</small><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 6.5L4.5 9.5L10.5 2.5" /></svg></>}</li>; })}
      {zuviel.map((kg, i) => <li key={`z${i}`} className="zuviel" aria-label={`${kg} kg, dazu gibt es keinen Zettel`}><b>{kg}</b><small>kg</small></li>)}
    </ul>
  );
}

export default function KofferAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), wahl = useFeldwahl(brett, stand, onStand), reihen = kofferReihen(brett, stand), je = reihen[0].length, namen = brett.koffer!.reihen, zeilen = zettelZeilen(brett, stand), zeigt = !!onStand || !!imSpiel;
  const alle = reihen.map(paare), viele = alle[0].length, laeuft = t !== null && t > 0 && t < 1, dran = laeuft ? Math.min(viele - 1, Math.floor(t * viele)) : -1, hub = laeuft ? Math.sin(teil(t * viele - dran, 0, 1) * Math.PI) : 0;
  const koffer = (r: number) => (
    <div key={`k${r}`} className="knb-kofferreihe" role="group" aria-label={namen ? `Koffer von ${namen[r]}` : "Koffer"}>
      {namen && <span className="wer">{namen[r]}</span>}
      {reihen[r].map((kg, k) => {
        const i = r * je + k, f = brett.felder[i], fest = f.fest !== undefined, text = stand.texte[i], oben = dran >= 0 && (alle[r][dran].von === k || alle[r][dran].zu === k), gross = 0.8 + 0.2 * Math.min(1, Math.max(0, ((kg ?? 12) - 6) / 13));
        const inhalt = (
          <><svg viewBox="0 0 80 66" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g transform={`translate(40 64) scale(${gross}) translate(-40 -64)`}><path className="griff" d="M28 16V9Q28 4 33 4H47Q52 4 52 9V16" /><rect className="leder" x={4} y={15} width={72} height={49} rx={8} /><path className="riemen" d="M17 15V64M63 15V64" /></g></svg>
            <b className={text ? "" : "leer"}>{text || "?"}</b>{fest && <Lock aria-hidden="true" />}</>
        ), sagt = `${namen ? `${namen[r]}, ` : ""}Koffer ${k + 1}: ${text ? `${text} kg` : "leer"}${fest ? ", fest" : ""}`, stil = oben ? { transform: `translateY(${-12 * hub}px)` } : undefined, klasse = `knb-koffer${fest ? " fest" : ""}${oben ? " oben" : ""}`;
        return fest || !onStand ? <span key={k} className={klasse} style={stil} role="img" aria-label={sagt}>{inhalt}</span>
          : <button key={k} type="button" className={klasse + (wahl.aktiv === i ? " aktiv" : "")} aria-pressed={wahl.aktiv === i} aria-label={sagt} onClick={() => wahl.waehle(i)} data-keep-enter>{inhalt}</button>;
      })}
    </div>
  );
  const zettel = (r: number) => <Zettelreihe key={`z${r}`} {...zeilen[r]} dran={dran} plaetze={viele} name={namen ? `Zettel von ${namen[r]}` : "Zettel"} />;
  const feld = brett.felder[wahl.aktiv], name = namen ? `${namen[Math.floor(wahl.aktiv / je)]}, Koffer ${(wahl.aktiv % je) + 1}` : `Koffer ${wahl.aktiv + 1}`;
  return (
    <div className={"knb knb-mitpult knb-kofferbrett" + (namen ? " zwei" : je > 3 ? " vier" : "")} style={{ "--koffer": je } as React.CSSProperties}>
      {namen
        ? <>{koffer(0)}<div className="knb-zettelpaar"><span>{namen[0]}</span>{zettel(0)}<span>{namen[1]}</span>{zettel(1)}</div>{koffer(1)}</>
        : <><div className="knb-zettelplatz">{zettel(0)}<p>{zeilen[0].zuviel.length ? "Blass: Dazu gibt es keinen Zettel." : ""}</p></div>{koffer(0)}</>}
      {zeigt && <Ziffernpult wahl={wahl} aus={!onStand} name={feld ? name : ""} />}
    </div>
  );
}
