// Ansicht der Brettart „saeulenspiel“: je Geldbetrag eine Säule aus Spielfiguren, das Ziel steht als graue Figuren dahinter. Ein Tipp auf eine Säule lässt sie
// spielen: Die linke Hälfte rückt nach links, die rechte nach rechts. Nach dem Lösen läuft die ganze Partie noch einmal ab.
import { useEffect, useRef, useState } from "react";
import { formatNumber } from "../../content/check";
import { anfang, bilder, einwandRunde, rundenText, varianz, varianzText, type Runde, type SaeulenspielBrett, type SaeulenspielStand } from "../../content/knobel/art-saeulenspiel";
import { FUSS, MitFuss, useHinweis, useZug } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./saeulenspiel.css";

const W = 366, KOPF = 50, ZAHL = 17, REIHEN = 200, UNTEN = 42, H = KOPF + ZAHL + REIHEN + UNTEN, BODEN = H - UNTEN;
/** Spielfigur, Füße bei 0, 0 und einen Schritt hoch */
const FIGUR = "M-.36,0C-.36,-.36 -.2,-.5 0,-.5S.36,-.36 .36,0ZM0,-.52a.215,.215 0 1 0 -.001,0Z";

export default function SaeulenspielAnsicht({ brett, stand, onStand, stellen }: BrettProps<SaeulenspielBrett>) {
  const { saeulen, leute, ziel, einsaetze, runden } = brett, { zuege } = stand, spielt = !!onStand, t = useAblauf(), { pruefung } = useLage(), schluessel = JSON.stringify(zuege);
  const D = W / saeulen, REIHE = REIHEN / (leute / 2), G = Math.min(REIHE * 1.02, D * 0.57), alle = bilder(brett, zuege) ?? [anfang(brett)];
  const [wahl, setWahl] = useState(0), [einsatz, setEinsatz] = useState(einsaetze[0]), [hinweis, sag] = useHinweis(`${schluessel}${einsatz}|${pruefung?.n ?? 0}`);
  // nur ein neuer Zug bewegt sich, „Zurück“ und „Leeren“ springen
  const vorher = useRef(zuege.length), vor = zuege.length === vorher.current + 1, zug = useZug(schluessel, 0.45, vor && spielt);
  useEffect(() => { vorher.current = zuege.length; }, [zuege.length]);
  const film = t !== null && t < 1 ? t * zuege.length : null, i = film === null ? Math.max(0, zuege.length - 1) : Math.min(zuege.length - 1, Math.floor(film)), u = film === null ? teil(zug, 0, 1) : teil(film - i, 0.08, 0.8);
  const bewegt = zuege.length > 0 && u < 1, vorBild = bewegt ? alle[i] : alle.at(film === null ? -1 : i + 1)!, [kz, ez] = bewegt ? zuege[i] : [-1, 0], fertigBild = alle[Math.min(alle.length - 1, film === null ? alle.length - 1 : i + 1)];
  const X = (k: number, platz: number) => (k + 0.5) * D + (platz % 2 ? 1 : -1) * Math.min(D * 0.23, G * 0.42), Y = (platz: number) => BODEN - Math.floor(platz / 2) * REIHE;

  const spiele = (k: number) => {
    if (!onStand) return;
    setWahl(k);
    const z: Runde = [k, einsatz];
    if (runden !== undefined && zuege.length >= runden) { sag(`Alle ${runden} Runden sind gespielt.`); return; }
    const nein = einwandRunde(brett, alle.at(-1)!, z);
    if (nein) sag(nein); else onStand({ art: "saeulenspiel", zuege: [...zuege, z] } satisfies SaeulenspielStand);
  };
  const [tasten, setTasten] = useState(false);
  useTasten(spielt, (taste) => {
    if (taste === "ArrowLeft" || taste === "ArrowRight") { setTasten(true); setWahl((w) => Math.max(0, Math.min(saeulen - 1, w + (taste === "ArrowLeft" ? -1 : 1)))); return true; }
    if (taste === " " && tasten) { spiele(wahl); return true; }
    if (einsaetze.includes(Number(taste)) && einsaetze.length > 1) { setEinsatz(Number(taste)); return true; }
    return false;
  });

  const v = varianz(brett, fertigBild), vZiel = varianz(brett, ziel), LINKS = 116, RECHTS = W - 84, breit = (x: number) => Math.min(1, x / (vZiel * 1.3)) * (RECHTS - LINKS), rest = zuege.slice(-7), runde = film === null ? zuege.length : i + 1;
  return (
    <MitFuss
      klasse="knb-saeulenspiel" spielt={spielt} hinweis={hinweis}
      mehr={einsaetze.length > 1 ? (
        <div className="sp-einsatz" role="group" aria-label="Einsatz"><span>Einsatz</span>{einsaetze.map((e) => <button key={e} type="button" data-keep-enter className={e === einsatz ? "an" : ""} aria-pressed={e === einsatz} onClick={() => setEinsatz(e)}>{e} €</button>)}</div>
      ) : <p className="sp-folge">{zuege.length ? <>Gespielt: {zuege.length > 7 ? "… " : ""}{rundenText(brett, rest)}</> : "Tippe eine Säule an."}</p>}
      feld={
        <div className="knb" style={masse(W / 40, H / 40, FUSS)}>
          <svg className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Mittelwert ${brett.start} €, Varianz ${varianzText(v)}, im Ziel ${varianzText(vZiel)}.`}>
            <rect className="sp-grund" x={1} y={1} width={W - 2} height={H - 2} rx={14} />
            <text className="sp-kopf" x={12} y={15}>Mittelwert {brett.start} €</text>{runden !== undefined && <text className="sp-kopf rechts" x={W - 12} y={15}>Runde {runde} von {runden}</text>}
            <text className="sp-kopf" x={12} y={35}>Varianz {varianzText(v)}</text><text className="sp-kopf rechts" x={W - 12} y={35}>Ziel {varianzText(vZiel)}</text>
            <rect className="sp-bahn" x={LINKS} y={30} width={RECHTS - LINKS} height={10} rx={5} /><rect className={"sp-stand" + (v > vZiel + 1e-9 ? " drueber" : "")} x={LINKS} y={30} width={Math.max(0.1, breit(v))} height={10} rx={5} /><path className="sp-marke" d={`M${LINKS + breit(vZiel)},26V44`} />
            {ziel.map((n, k) => {
              const jetzt = fertigBild[k], passt = jetzt === n && !bewegt, falsch = stellen?.some(([s]) => s === k);
              return (
                <g key={k} className={"sp-saeule" + (tasten && spielt && wahl === k ? " wahl" : "")} role="button" tabIndex={-1} aria-label={`Säule ${k} €: ${jetzt} Leute, im Ziel ${n}`} onClick={() => { setTasten(false); spiele(k); }}>
                  <rect className={"feld" + (falsch ? " falsch" : "")} x={k * D + 1.5} y={KOPF} width={D - 3} height={H - KOPF - 3} rx={8} />
                  {Array.from({ length: n }, (_, p) => <path key={p} className="ziel" d={FIGUR} transform={`translate(${X(k, p)} ${Y(p)}) scale(${G})`} />)}
                  <text className="euro" x={(k + 0.5) * D} y={BODEN + 13}>{k} €</text>
                  <text className={"soll" + (passt ? " passt" : "")} x={(k + 0.5) * D} y={BODEN + 30}>{passt ? `✓ ${n}` : `Ziel ${n}`}</text>
                </g>
              );
            })}
            <g className="sp-leute">
              {vorBild.map((n, k) => Array.from({ length: n }, (_, p) => {
                if (k !== kz) return <path key={`${k}-${p}`} d={FIGUR} transform={`translate(${X(k, p)} ${Y(p)}) scale(${G})`} />;
                const nach = p % 2 ? k + ez : k - ez, platz = vorBild[nach] + Math.floor(p / 2), x = X(k, p) + (X(nach, platz) - X(k, p)) * u, y = Y(p) + (Y(platz) - Y(p)) * u - Math.sin(Math.PI * u) * 9;
                return <path key={`${k}-${p}`} className={p % 2 ? "gewinnt" : "verliert"} d={FIGUR} transform={`translate(${x} ${y}) scale(${G})`} />;
              }))}
              {!bewegt && fertigBild.map((n, k) => n > 0 && <text key={k} x={(k + 0.5) * D} y={BODEN - Math.ceil(Math.max(n, ziel[k]) / 2) * REIHE - 9}>{formatNumber(n)}</text>)}
              {bewegt && [-1, 1].map((d) => <text key={d} className={d > 0 ? "gewinnt" : "verliert"} x={Math.max(17, Math.min(W - 17, (kz + 0.5 + d * ez * (0.35 + 0.65 * u)) * D))} y={KOPF + 9}>{d > 0 ? "+" : "−"}{ez} €</text>)}
            </g>
            <path className="sp-boden" d={`M8,${BODEN + 1}H${W - 8}`} />
          </svg>
        </div>
      }
    />
  );
}
