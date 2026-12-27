// Drachengold: Tabelle Drachen × Jahre, je Jahr einen Drachen antippen oder über mehrere Jahre wischen. Nach „Prüfen“ läuft das Gold Jahr für Jahr
// durch die gewählten Felder, darunter steht, wie viel es am Jahresende ist.
import { useRef } from "react";
import { DRACHEN, goldVerlauf, wechselVon, prozentText, type DrachenBrett } from "../../content/knobel/art-drachen";
import { formatNumber } from "../../content/check";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { E, useZellen } from "./zellenzug";
import "./drachen.css";

/** Höhen in Einheiten: Jahre, Name des Drachen, Feld, Lücke, Gold */
const JAHRE = 30, NAME = 38, FELD = 78, LUECKE = 8, GOLD = 62, ZEILE = NAME + FELD + LUECKE;

const Drache = ({ i }: { i: number }) => (
  <g className={`drache d${i + 1}`} transform={`translate(21 ${NAME / 2 + 1})`}>
    <path className="fluegel" d="M-6 -2L-20 -15L-17 -4L-22 2L-14 3L-10 10Z" />
    <path className="kopf" d="M-11 11Q-13 -8 0 -10L-2 -17L5 -11Q18 -9 21 0Q21 6 13 6L4 7Q3 13 -3 14Z" />
    <circle className="auge" cx={5} cy={-3} r={3.2} /><circle className="pupille" cx={6} cy={-3} r={1.5} /><circle className="pupille" cx={17} cy={-1} r={1.4} />
  </g>
);

export default function DrachenAnsicht({ brett, stand, onStand, imSpiel, zettel }: BrettProps<DrachenBrett>) {
  const t = useAblauf(), spielt = !!onStand, jahre = brett.tabelle[0].length, zeilen = brett.tabelle.length;
  const malt = useRef<number[]>([]), zuletzt = useRef<[number, number]>([0, 0]), wechsel = wechselVon(stand.wahl);
  const waehle = (i: number, mit: boolean) => {
    const jahr = i % jahre, d = Math.floor(i / jahre) + 1;
    if (malt.current[jahr] === d) return;
    malt.current = malt.current.map((q, j) => (j === jahr ? d : q));
    onStand?.({ art: "drachen", wahl: malt.current }, mit);
  };
  const { svg, zeiger, feld } = useZellen({
    spalten: jahre, zeilen, spielt,
    // die Zeile mit dem Namen gehört zum Feld darunter; beim Wischen zählt nur die Mitte, sonst verstellt ein schräger Zug das Jahr davor
    direkt: true,
    wo: (x, y, zieht) => { const s = Math.floor(x / E), z = Math.floor((y - JAHRE) / ZEILE); return s < 0 || s >= jahre || z < 0 || z >= zeilen || (zieht && Math.abs(x - (s + 0.5) * E) > 30) ? null : z * jahre + s; },
    beginn: (i) => { malt.current = stand.wahl; zuletzt.current = [i % jahre, Math.floor(i / jahre)]; waehle(i, false); },
    weiter: (i) => {
      // schnell gewischt: übersprungene Jahre auf der geraden Linie ergänzen
      const [a, von] = zuletzt.current, b = i % jahre, bis = Math.floor(i / jahre), n = Math.abs(b - a);
      for (let k = 1; k < n; k++) waehle(Math.round(von + ((bis - von) * k) / n) * jahre + a + Math.sign(b - a) * k, true);
      zuletzt.current = [b, bis]; waehle(i, true);
    },
  });
  const mitte = (jahr: number, d: number): [number, number] => [(jahr + 0.5) * E, JAHRE + (d - 1) * ZEILE + NAME + FELD / 2];
  const gold = t === null ? [] : goldVerlauf(brett, stand.wahl), bis = t === null ? 0 : Math.min(1, t / 0.88) * gold.length, hoehe = JAHRE + zeilen * ZEILE + GOLD;
  const weg = stand.wahl.slice(1).flatMap((d, j) => (d && stand.wahl[j] ? [[mitte(j, stand.wahl[j]), mitte(j + 1, d)]] : []));
  // Münzhaufen unterwegs: zwischen dem laufenden Jahr und dem nächsten
  const lauf = t !== null && t < 0.88 && gold.length ? Math.min(gold.length - 1, Math.floor(bis)) : null, rest = lauf === null ? 0 : bis - lauf;
  const hier = lauf === null ? null : (() => { const a = mitte(lauf, stand.wahl[lauf]), b = lauf + 1 < gold.length ? mitte(lauf + 1, stand.wahl[lauf + 1]) : a, s = Math.max(0, (rest - 0.55) / 0.45); return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]; })();
  return (
    <div className="knb knb-drachen" style={masse(jahre + 0.06, hoehe / E, spielt || imSpiel ? 54 : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`-3 0 ${jahre * E + 6} ${hoehe}`} role="group" aria-label={`${zeilen} Drachen, ${jahre} Jahre`} {...zeiger}>
        {Array.from({ length: jahre }, (_, j) => <text key={j} className="jahr" x={(j + 0.5) * E} y={21}>{j + 1}. Jahr</text>)}
        {brett.tabelle.map((zeile, i) => (
          <g key={i} className={`zeile d${i + 1}`} transform={`translate(0 ${JAHRE + i * ZEILE})`}>
            <rect className="band" x={0} y={2} width={jahre * E} height={ZEILE - 4} rx={14} />
            {zeile.map((p, j) => {
              const an = stand.wahl[j] === i + 1;
              return (
                <g key={j} {...feld(i * jahre + j)} className={"wahlfeld" + (an ? " an" : "") + (p < 0 ? " frisst" : "")} aria-label={`${j + 1}. Jahr, ${DRACHEN[i]}: ${prozentText(p)}${an ? ", gewählt" : ""}`}>
                  <rect className="treffer" x={j * E} y={0} width={E} height={ZEILE} />
                  <rect className="kasten" x={j * E + 6} y={NAME} width={E - 12} height={FELD - 4} rx={12} />
                  {p < 0 ? <><text className="klein" x={(j + 0.5) * E} y={NAME + 27}>frisst</text><text className="zahl" x={(j + 0.5) * E} y={NAME + 58}>{-p}{"\u202f"}%</text></> : <text className={"zahl" + (p >= 100 ? " lang" : "")} x={(j + 0.5) * E} y={NAME + 46}>{p > 0 ? "+" : ""}{p}{"\u202f"}%</text>}
                </g>
              );
            })}
          </g>
        ))}
        {weg.map(([a, b], i) => {
          // von Rand zu Rand der Felder und beim Wechsel in der Lücke zwischen den Jahren, damit weder Zahlen noch Namen verdeckt werden
          return <path key={i} className="weg" d={`M${a[0] + 40} ${a[1]}H${(a[0] + b[0]) / 2}V${b[1]}H${b[0] - 40}`} />;
        })}
        {brett.tabelle.map((_, i) => <g key={`n${i}`} className={`d${i + 1}`} transform={`translate(0 ${JAHRE + i * ZEILE})`}><Drache i={i} /><text className="name" x={44} y={NAME / 2 + 10}>{DRACHEN[i]}</text></g>)}
        {hier && <g className="haufen" transform={`translate(${hier[0]} ${hier[1] - 34})`}><ellipse cx={0} cy={9} rx={17} ry={7} /><ellipse cx={0} cy={2} rx={17} ry={7} /><ellipse cx={0} cy={-5} rx={17} ry={7} /></g>}
        <g transform={`translate(0 ${JAHRE + zeilen * ZEILE})`}>
          <rect className="goldzeile" x={0} y={4} width={jahre * E} height={GOLD - 6} rx={14} />
          {gold.length === 0 && <text className="goldwort" x={(jahre * E) / 2} y={41}>Am Anfang: {formatNumber(brett.start)} Taler</text>}
          {gold.map((g, j) => bis >= j + 0.55 && <text key={j} className={"gold" + (j === gold.length - 1 ? " ende" : "")} x={(j + 0.5) * E} y={42}>{formatNumber(g)}</text>)}
        </g>
      </svg>
      {(spielt || imSpiel) && (
        <div className="geprueft">
          <p className={wechsel > brett.wechsel ? "zuviel" : ""}>Wechsel: <b>{wechsel} von {brett.wechsel}</b></p>
          <p>{zettel?.zeilen.length ? <>{zettel.titel}: <b>{zettel.zeilen.join(" · ")}</b></> : stand.wahl.includes(0) ? "Wähle für jedes Jahr einen Drachen." : "\u00a0"}</p>
        </div>
      )}
    </div>
  );
}
