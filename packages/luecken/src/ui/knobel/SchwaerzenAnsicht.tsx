// Ansicht der Brettart „schwaerzen“: eine Tafel mit Summen. Geheime Zahlen sind schon schwarz, weitere schwärzt man durch Antippen. Nach „Prüfen“
// sucht der Spion mit der Lupe: Was er ausrechnen kann, liest er der Reihe nach vor; sonst steht da, was für die geheimen Zahlen noch möglich ist.
import { alleSchwarz, bereich, feldName, type SchwaerzenBrett, spion } from "../../content/knobel/art-schwaerzen";
import { useHinweis } from "./EbenenTeile";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./schwaerzen.css";
import "./ebenenteile.css";

const KOPF = 44, SP = 52, SUMME = 50, OBEN = 30, ZH = 48, FUSS = 46;

export default function SchwaerzenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<SchwaerzenBrett>) {
  const { zeilen, spalten, zahlen, geheim, dazu, spielraum } = brett, m = spalten.length, n = zeilen.length, spielt = !!onStand, t = useAblauf(), [hinweis, sag] = useHinweis(JSON.stringify(stand.schwarz));
  const B = KOPF + m * SP + SUMME, H = OBEN + n * ZH + ZH, schwarz = alleSchwarz(brett, stand), funde = t === null ? [] : spion(brett, schwarz), x = (i: number) => KOPF + (i % m) * SP, y = (i: number) => OBEN + Math.floor(i / m) * ZH;
  const { svg, zeiger, feld } = useZellen({
    spalten: m, zeilen: n, spielt, erstes: zahlen.findIndex((_, i) => !geheim.includes(i)),
    wo: (px, py) => { const a = Math.floor((px - KOPF) / SP), c = Math.floor((py - OBEN) / ZH); return a < 0 || c < 0 || a >= m || c >= n ? null : c * m + a; },
    beginn: (i) => {
      if (geheim.includes(i)) return false;
      const da = stand.schwarz.includes(i);
      if (!da && stand.schwarz.length >= dazu) { sag(`Du darfst nur ${dazu} Zahlen schwärzen.`); return false; }
      onStand?.({ art: "schwaerzen", schwarz: da ? stand.schwarz.filter((j) => j !== i) : [...stand.schwarz, i].sort((a, b) => a - b) });
      return false;
    },
  });
  // die Lupe fährt die Funde ab; findet der Spion nichts, sieht er bei den geheimen Zahlen nach
  const ziele = funde.length ? funde.map((f) => f.feld) : geheim, lauf = t === null ? 0 : Math.min(ziele.length, (t / 0.94) * ziele.length), k = Math.min(ziele.length - 1, Math.floor(lauf)), anteil = lauf - k, ort = (i: number): [number, number] => [x(i) + SP / 2, y(i) + ZH / 2];
  const vor = k > 0 ? ort(ziele[k - 1]) : [B - 24, H + 10], zu = ort(ziele[k]), w = teil(anteil, 0, 0.5), lupe = [vor[0] + (zu[0] - vor[0]) * w, vor[1] + (zu[1] - vor[1]) * w], fertig = t !== null && t >= 0.94;
  const gefunden = new Map(funde.map((f, j) => [f.feld, lauf >= j + 0.5])), besucht = (i: number) => { const j = geheim.indexOf(i); return j >= 0 && t !== null && !funde.length && lauf >= j + 0.5; };
  const zeigtBereich = spielraum !== undefined && fertig, jetzt = funde.length && !fertig && t !== null ? funde[k] : null;
  return (
    <div className="knb knb-schwaerzen" style={masse(B / 40, (H + 4) / 40, spielt || imSpiel ? FUSS : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${B} ${H + 4}`} role="group" aria-label={`Tafel mit ${n} Zeilen und ${m} Spalten, dazu die Summen.`} {...zeiger}>
        {spalten.map((s, i) => <text key={s} className="kopf" x={KOPF + (i + 0.5) * SP} y={16}>{s}</text>)}<text className="kopf" x={KOPF + m * SP + SUMME / 2} y={16}>Summe</text>
        {zeilen.map((z, i) => <text key={z} className="kopf" x={KOPF / 2 - 2} y={OBEN + (i + 0.5) * ZH}>{z}</text>)}
        <rect className="blatt" x={KOPF} y={OBEN} width={m * SP} height={n * ZH} />
        {zeilen.map((_, i) => <text key={i} className="summe" x={KOPF + m * SP + SUMME / 2} y={OBEN + (i + 0.5) * ZH}>{zahlen.slice(i * m, i * m + m).reduce((a, b) => a + b, 0)}</text>)}
        {spalten.map((_, i) => <text key={i} className="summe" x={KOPF + (i + 0.5) * SP} y={OBEN + (n + 0.5) * ZH}>{zahlen.reduce((a, b, j) => (j % m === i ? a + b : a), 0)}</text>)}
        <text className="summe" x={KOPF + m * SP + SUMME / 2} y={OBEN + (n + 0.5) * ZH}>{zahlen.reduce((a, b) => a + b, 0)}</text>
        <path className="linien" d={Array.from({ length: m + 1 }, (_, i) => `M${KOPF + i * SP} ${OBEN}V${OBEN + n * ZH}`).join("") + Array.from({ length: n + 1 }, (_, i) => `M${KOPF} ${OBEN + i * ZH}h${m * SP}`).join("")} />
        {zahlen.map((z, i) => {
          const zu = schwarz.includes(i), geh = geheim.includes(i), auf = gefunden.get(i) === true, offen = zeigtBereich && geh && !gefunden.has(i) ? bereich(brett, schwarz, i) : null;
          return (
            <g key={i} transform={`translate(${x(i)} ${y(i)})`} className={`fach${zu ? " zu" : ""}${geh ? " geheim" : ""}${auf ? " auf" : ""}`}>
              <rect {...(spielt && !geh ? feld(i) : {})} className="feld" x={2.5} y={2.5} width={SP - 5} height={ZH - 5} rx={5} aria-label={`${feldName(brett, i)}, ${zu ? (geh ? "geheim" : "geschwärzt") : z}`} />
              {geh && !auf && !offen && <g className="schloss" transform={`translate(${SP / 2} 11)`}><rect x={-5} y={-1} width={10} height={7.5} rx={1.6} /><path d="M-3-1v-2.2a3 3 0 0 1 6 0V-1" /></g>}
              {offen ? <><text className="offen" x={SP / 2} y={13}>{offen[0]}</text><text className="bis" x={SP / 2} y={24.5}>bis</text><text className="offen" x={SP / 2} y={36.5}>{offen[1]}</text></> : <text className="zahl" x={SP / 2} y={ZH / 2 + (geh && !auf ? 7 : 1)}>{z}</text>}
              {besucht(i) && !offen && <g className="frage" transform={`translate(${SP - 10} ${ZH - 11})`}><circle r={8} /><text y={0.5}>?</text></g>}
            </g>
          );
        })}
        {jetzt && <rect className="spur" {...(jetzt.in === "Zeile" ? { x: KOPF - 2, y: y(jetzt.feld) - 1, width: m * SP + SUMME + 1, height: ZH + 2 } : { x: x(jetzt.feld) - 1, y: OBEN - 1, width: SP + 2, height: (n + 1) * ZH })} rx={8} />}
        {t !== null && t < 0.94 && <g className="lupe" transform={`translate(${lupe[0]} ${lupe[1]})`}><path className="griff" d="M18 18L31 31" /><circle r={24} /></g>}
      </svg>
      {(spielt || imSpiel) && <div className={"knb-ebenenfuss" + (spielt ? "" : " aus")} style={{ height: FUSS }}>{hinweis && t === null ? <p key={hinweis.n} className="knb-einwand" role="status">{hinweis.text}</p> : <p className="knb-noch">{stand.schwarz.length} von {dazu} Zahlen geschwärzt</p>}</div>}
    </div>
  );
}
