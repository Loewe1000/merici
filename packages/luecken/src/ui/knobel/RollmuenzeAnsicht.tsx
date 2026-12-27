// Ansicht der Brettart „rollmuenze“: Münzen auf ein Tablett legen. Die lose Münze mit dem Gesicht wartet unten; nach „Prüfen“ rollt sie einmal außen
// herum und zieht ihre Spur. Jeder volle Umlauf ihres Kopfs zählt.
import { BREIT, drehText, haengtZusammen, innen, mitte, rolle, type RollmuenzeBrett } from "../../content/knobel/art-rollmuenze";
import { useHinweis } from "./EbenenTeile";
import { SvgTerm } from "./Gesetzt";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./rollmuenze.css";
import "./ebenenteile.css";

const FUSS = 46, R = 50, H = 6 * 50 * Math.sqrt(3) + 138, PLAETZE = Array.from({ length: BREIT * BREIT }, (_, i) => i).filter(innen);
const Schloss = () => <g className="schloss"><rect x={-10} y={-3} width={20} height={15} rx={3} /><path d="M-6-3v-4.5a6 6 0 0 1 12 0V-3" /></g>;
/** Königskopf, oben ist die Krone */
const Gesicht = () => <g className="gesicht"><circle className="rand" r={R - 2} /><circle className="innen" r={R - 9} /><path className="krone" d="M-21-9L-25-31L-12-20L0-36L12-20L25-31L21-9Z" /><circle className="kopf" cy={8} r={19} /><circle className="auge" cx={-7} cy={5} r={2.8} /><circle className="auge" cx={7} cy={5} r={2.8} /><path className="mund" d="M-8 14Q0 21 8 14" /></g>;

export default function RollmuenzeAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<RollmuenzeBrett>) {
  const { versatz, fest, kaugummi, dazu, tippfelder } = brett, spielt = !!onStand, t = useAblauf(), { tipps } = useLage(), [hinweis, sag] = useHinweis(JSON.stringify(stand.liegt)), belegt = (i: number) => fest.includes(i) || kaugummi.includes(i);
  const ort = (i: number): [number, number] => { const [x, y] = mitte(i, versatz); return [x * 100, y * 100]; };
  const { svg, zeiger, feld } = useZellen({
    spalten: BREIT, zeilen: BREIT, spielt, direkt: true, erstes: PLAETZE.find((i) => !belegt(i)),
    wo: (x, y) => PLAETZE.find((i) => { const [a, b] = ort(i); return Math.hypot(x - a, y - b) <= R + 2; }) ?? null,
    beginn: (i) => {
      if (!innen(i) || belegt(i)) return false;
      const da = stand.liegt.includes(i);
      if (!da && stand.liegt.length >= dazu) { sag("Alle Münzen liegen. Nimm zuerst eine weg."); return false; }
      onStand?.({ art: "rollmuenze", liegt: da ? stand.liegt.filter((j) => j !== i) : [...stand.liegt, i].sort((a, b) => a - b) });
      return false;
    },
  });
  const muenzen = [...fest, ...stand.liegt], rund = haengtZusammen(muenzen, versatz), lauf = rolle(muenzen, versatz, kaugummi), n = lauf.schritte.length;
  // die Münze läuft auf einem Bogen von 60° um eine liegende und dreht sich dabei um 120°
  const weit = t === null || !rund ? 0 : Math.min(1, t / 0.94) * n, k = Math.min(n - 1, Math.floor(weit)), s = weit - k, schritt = lauf.schritte[Math.max(0, k)];
  const lage = (() => {
    if (!schritt) { const [x, y] = ort(Math.max(...muenzen)); return [x - 50, y + 86.6]; }
    const w = Math.atan2(schritt.von[1] - schritt.um[1], schritt.von[0] - schritt.um[0]) - (s * Math.PI) / 3;
    return [(schritt.um[0] + Math.cos(w)) * 100, (schritt.um[1] + Math.sin(w)) * 100];
  })();
  const p = (q: [number, number]) => `${(q[0] * 100).toFixed(1)} ${(q[1] * 100).toFixed(1)}`, fertig = t !== null && t >= 0.94;
  const spur = t === null || !n || !rund ? "" : `M${p(lauf.schritte[0].von)}${lauf.schritte.slice(0, k).map((x) => `A100 100 0 0 0 ${p(x.bis)}`).join("")}A100 100 0 0 0 ${lage[0].toFixed(1)} ${lage[1].toFixed(1)}`, halt = fertig && rund && lauf.ende !== "rum";
  return (
    <div className="knb knb-rollmuenze" style={masse(7.5, H / 100, spielt || imSpiel ? FUSS : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`-50 -68 750 ${H}`} role="group" aria-label={`Fünf Reihen mit je fünf Plätzen. ${stand.liegt.length} von ${dazu} Münzen gelegt.`} {...zeiger}>
        <rect className="tuch" x={-48} y={-66} width={746} height={H - 4} rx={22} />
        {PLAETZE.map((i) => { const [x, y] = ort(i); return <circle key={i} {...(spielt && !belegt(i) ? feld(i) : {})} className={"platz" + ((tipps ?? 0) >= 3 && tippfelder?.includes(i) ? " tipp" : "")} cx={x} cy={y} r={R - 5} aria-label={`Reihe ${Math.floor(i / BREIT)}, Platz ${i % BREIT}, ${fest.includes(i) ? "feste Münze" : kaugummi.includes(i) ? "Kaugummi" : stand.liegt.includes(i) ? "Münze" : "frei"}`} />; })}
        {spur && <path className="spur" d={spur} />}
        {kaugummi.map((i) => { const [x, y] = ort(i); return <g key={i} className="kaugummi" transform={`translate(${x} ${y})`}><path d="M-35-8C-38-30-15-38 2-33C24-39 42-19 34 0C42 21 20 37 3 31C-16 40-42 22-35-8Z" /><path className="glanz" d="M-20-13Q-11-24 3-22" /></g>; })}
        {fest.map((i) => { const [x, y] = ort(i); return <g key={i} className="muenze fest" transform={`translate(${x} ${y})`}><circle className="rand" r={R - 2} /><circle className="innen" r={R - 9} /><Schloss /></g>; })}
        {stand.liegt.map((i) => { const [x, y] = ort(i); return <g key={i} className="muenze" transform={`translate(${x} ${y})`}><circle className="rand" r={R - 2} /><circle className="innen" r={R - 9} /><path className="zeichen" d="M0-20L6-7L20-6L9 4L13 18L0 10L-13 18L-9 4L-20-6L-6-7Z" /></g>; })}
        {(tipps ?? 0) >= 3 && spielt && tippfelder?.filter((i) => stand.liegt.includes(i)).map((i) => <circle key={i} className="tippring" cx={ort(i)[0]} cy={ort(i)[1]} r={R - 3} />)}
        <g className={"roller" + (halt ? " halt" : "")} transform={`translate(${lage[0].toFixed(2)} ${lage[1].toFixed(2)})`}><g transform={`rotate(${-120 * weit})`}><Gesicht /></g>{halt && <circle className="stopp" r={R + 3} />}</g>
      </svg>
      {(spielt || imSpiel) && (
        <div className={"knb-ebenenfuss" + (spielt || t !== null ? "" : " aus")} style={{ height: FUSS }}>
          {t !== null && rund ? <p className="knb-noch zaehler">Drehungen<svg viewBox="0 0 60 36" aria-label={drehText(Math.floor(weit + 1e-6))}><SvgTerm text={drehText(Math.floor(weit + 1e-6))} x={2} y={18} g={16.5} anker="links" /></svg></p>
            : hinweis ? <p key={hinweis.n} className="knb-einwand" role="status">{hinweis.text}</p> : <p className="knb-noch">{stand.liegt.length} von {dazu} Münzen gelegt</p>}
        </div>
      )}
    </div>
  );
}
