// Aufzug: links das Haus mit dem Schacht, rechts die Fahrten und darunter die Knöpfe. Jede Karte fährt sofort. Antippen einer Fahrt nimmt sie und
// alle danach zurück. Geht eine Fahrt nicht, bleibt der Aufzug stehen, die Fahrt ist umrandet. Nach dem Lösen fährt er alles noch einmal ab.
import { useId, type CSSProperties } from "react";
import { aufzugLauf, fahrtText, kannFahren, stockText, stockwerke, type AufzugBrett } from "../../content/knobel/art-aufzug";
import { Term } from "./Gesetzt";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./aufzug.css";

const DACH = 0.75, KELLER = 0.5, B = 4.1;

export default function AufzugAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<AufzugBrett>) {
  const schacht = useId(), spielt = !!onStand, { ablauf } = useLage(), t = useAblauf(), { halte, fehler } = aufzugLauf(brett, stand.fahrten), n = stockwerke(brett), h = n + DACH + KELLER;
  const zeile = (stock: number) => DACH + (brett.bis - stock), faehrt = ablauf?.status === "ok" && t !== null && t < 1, bei = faehrt ? t * (halte.length - 1) : halte.length - 1, k = Math.min(halte.length - 1, Math.floor(bei)), rest = teil(bei - k, 0.05, 0.8);
  const ort = zeile(halte[k]) + (k < halte.length - 1 ? (zeile(halte[k + 1]) - zeile(halte[k])) * rest : 0), dran = halte.slice(0, k + 1), setze = (fahrten: number[]) => onStand?.({ art: "aufzug", fahrten });
  const druecke = (f: number) => { if (spielt && kannFahren(brett, stand, f)) setze([...stand.fahrten, f]); };
  useTasten(spielt, (taste) => {
    if ((taste === "Backspace" || taste === "Delete") && stand.fahrten.length) { setze(stand.fahrten.slice(0, -1)); return true; }
    const f = /^[1-9]$/.test(taste) && !brett.einmal ? brett.knoepfe[Number(taste) - 1] : undefined;
    if (f !== undefined) { druecke(f); return true; }
    return false;
  });
  // jede Länge einmal: hinauf und hinunter in zwei Reihen untereinander, je vier Längen
  const laengen = brett.einmal ? [...new Set(brett.knoepfe.map(Math.abs))].sort((p, q) => p - q) : [], haelfte = Math.ceil(laengen.length / 2);
  const reihen = brett.einmal ? [laengen.slice(0, haelfte), laengen.slice(haelfte)].flatMap((l) => [l, l.map((x) => -x)]) : [brett.knoepfe];
  const knopf = (f: number) => (
    <button key={f} type="button" className={"knb-karte az-knopf" + (f < 0 ? " ab" : " auf")} data-keep-enter disabled={!spielt || !kannFahren(brett, stand, f)} onClick={() => druecke(f)} aria-label={`${Math.abs(f)} ${Math.abs(f) === 1 ? "Stockwerk" : "Stockwerke"} ${f > 0 ? "hinauf" : "hinunter"}`}>
      <svg viewBox="0 0 10 10" aria-hidden="true"><path d={f > 0 ? "M5 1.5L9 8H1Z" : "M5 8.5L9 2H1Z"} /></svg><Term text={fahrtText(f)} />
    </button>
  );
  return (
    <div className={"knb knb-aufzug" + (brett.einmal ? " einmal" : "")} style={{ "--weit": B, "--hoch": h } as CSSProperties}>
      <svg className="az-haus" viewBox={`0 0 ${B} ${h}`} role="img" aria-label={`Der Aufzug steht in ${stockText(halte[halte.length - 1])}. Gehalten hat er in ${halte.map(stockText).join(", ")}.${brett.ende === undefined ? "" : ` Zuletzt soll er in ${stockText(brett.ende)} halten.`}`}>
        {brett.von < 0 && <rect className="erde" x={0} y={zeile(-1)} width={B} height={h - zeile(-1)} rx={0.14} />}
        <path className="dach" d={`M.92,${DACH}L${(B + 0.92) / 2},.12L${B - 0.06},${DACH}Z`} />
        <rect className="wand" x={0.98} y={DACH} width={B - 1.1} height={n} />
        <rect className="schacht" x={1.08} y={DACH} width={1.2} height={n} />
        {Array.from({ length: n }, (_, i) => brett.bis - i).map((stock) => {
          const y = zeile(stock), nr = dran.indexOf(stock), falsch = fehler?.stock === stock && !faehrt;
          return (
            <g key={stock} className={"stock" + (nr >= 0 ? " an" : "") + (falsch ? " falsch" : "") + (stock === 0 ? " null" : "")}>
              <path className="boden" d={`M.98,${y + 1}H${B - 0.12}`} />
              <Schrift x={0.52} y={y + 0.5} g={0.62}>{stockText(stock)}</Schrift>
              <rect className="fenster" x={2.45} y={y + 0.16} width={1.38} height={0.68} rx={0.08} />
              {nr >= 0 ? <Schrift x={falsch ? 2.85 : 3.14} y={y + 0.5} g={0.44} klasse="nr">{`${nr + 1}.`}</Schrift> : null}
              {falsch && <path className="kreuz" d={`M3.3,${y + 0.32}l.36,.36m0,-.36l-.36,.36`} />}
              {brett.ende === stock && <g className="fahne" transform={`translate(${nr >= 0 ? 3.62 : 3.02} ${y + 0.16})`}><path d="M0,.62V-.1" /><path className="tuch" d={nr >= 0 ? "M0,-.12L-.34,.04L0,.2Z" : "M0,-.12L.44,.04L0,.2Z"} /></g>}
            </g>
          );
        })}
        {fehler?.was === "raus" && !faehrt && <g className="stock falsch" transform={`translate(1.68 ${fehler.stock > brett.bis ? DACH - 0.3 : h - KELLER / 2})`}><circle className="scheibe" r={0.23} /><path className="kreuz" d="M-.12,-.12l.24,.24m0,-.24l-.24,.24" /></g>}
        {/* das Seil hängt an der Kabine und wird am Dach abgeschnitten: so bleiben beide auch beim Fahren zusammen */}
        <clipPath id={schacht}><rect x={1} y={DACH} width={1.4} height={n} /></clipPath>
        <g clipPath={`url(#${schacht})`}><g className={"kabine" + (faehrt ? " sofort" : "")} style={{ transform: `translate(1.17px, ${ort.toFixed(3)}px)` }}><path className="seil" d={`M.51,.1V${-n}`} /><rect x={0} y={0.09} width={1.02} height={0.84} rx={0.08} /><path d="M.51,.09v.84" /><circle cx={0.4} cy={0.52} r={0.045} /><circle cx={0.62} cy={0.52} r={0.045} /></g></g>
        {brett.von < 0 && <path className="gras" d={`M0,${zeile(-1)}H.98M${B - 0.12},${zeile(-1)}H${B}`} />}
      </svg>
      <div className="az-pult">
        <div className="az-fahrten" role="group" aria-label="Fahrten">
          {Array.from({ length: n - 1 }, (_, i) => {
            const f = stand.fahrten[i], falsch = !!fehler && i === stand.fahrten.length - 1, klasse = "az-fahrt" + (f === undefined ? " leer" : f < 0 ? " ab" : " auf") + (falsch ? " falsch" : "") + (faehrt && k === i ? " jetzt" : "") + (i === stand.fahrten.length && spielt && !fehler ? " dran" : "");
            if (f === undefined) return <span key={i} className={klasse} aria-hidden="true" />;
            return spielt ? <button key={i} type="button" className={klasse} data-keep-enter onClick={() => setze(stand.fahrten.slice(0, i))} aria-label={`Fahrt ${i + 1}: ${fahrtText(f)}${falsch ? ", geht nicht" : ""}, zurücknehmen`}><Term text={fahrtText(f)} /></button> : <span key={i} className={klasse}><Term text={fahrtText(f)} /></span>;
          })}
        </div>
        {(spielt || imSpiel) && <div className={"az-knoepfe" + (spielt ? "" : " aus")} role="group" aria-label="Knöpfe" style={{ "--spalten": Math.max(...reihen.map((r) => r.length)) } as CSSProperties}>{reihen.map((r, i) => <div key={i} className="az-reihe">{r.map(knopf)}</div>)}</div>}
      </div>
    </div>
  );
}
const Schrift = ({ x, y, g, klasse, children }: { x: number; y: number; g: number; klasse?: string; children: string }) => <g transform={`translate(${x} ${y}) scale(.01)`}><text className={klasse} fontSize={g * 100}>{children}</text></g>;
