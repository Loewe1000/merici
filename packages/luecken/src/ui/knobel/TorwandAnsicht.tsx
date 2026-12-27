// Torwand: ein Feld je Schuss, Tippen macht Treffer oder daneben. Darunter zeigt die Tafel den Anteil der Treffer bis dahin; ein passendes
// Schild hängt sich an. Nach dem Lösen fliegen die Bälle der Reihe nach.
import type { KeyboardEvent } from "react";
import { quoten, schildOrte, type TorwandBrett } from "../../content/knobel/art-torwand";
import { SvgTerm, gesprochen } from "./Gesetzt";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./torwand.css";

const Ball = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g className="ball" transform={`translate(${x} ${y}) scale(${r})`}>
    <circle r={1} />
    <path className="flicken" d="M0 -.42L.4 -.13L.25 .34H-.25L-.4 -.13Z" />
    <path className="naht" d="M0 -.42V-.98M.4 -.13L.92 -.32M.25 .34L.57 .8M-.25 .34L-.57 .8M-.4 -.13L-.92 -.32" />
  </g>
);

export default function TorwandAnsicht({ brett, stand, onStand, stellen }: BrettProps<TorwandBrett>) {
  const t = useAblauf(), spielt = !!onStand, n = brett.schuesse, je = Math.ceil(n / 2), breite = Math.max(je, 4.6), rand = (breite - je) / 2;
  const laeuft = t !== null && t < 1 && t > 0, dran = laeuft ? Math.min(n - 1, Math.floor(t * n)) : n, flug = laeuft ? Math.min(1, (t * n - dran) * 1.5) : 1;
  /** Schuss i ist schon gefallen */
  const da = (i: number) => i < dran || (i === dran && flug >= 1);
  const tafel = quoten(stand.treffer), orte = schildOrte(brett, stand.treffer), alle = [...brett.schilder.map((text, k) => ({ text, ort: orte[k], tabu: false })), ...(brett.verboten ? [{ text: brett.verboten, ort: tafel.indexOf(brett.verboten), tabu: true }] : [])];
  const HOCH = 1.86, oben = 1.12, h = oben + 2 * HOCH, schildB = Math.min(0.86, breite / alle.length);
  const wechsle = (i: number) => onStand?.({ art: "torwand", treffer: stand.treffer.map((q, j) => (j === i ? 1 - q : q)) });
  const taste = (e: KeyboardEvent, i: number) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); wechsle(i); };
  return (
    <div className="knb knb-torwand" style={masse(breite, h)}>
      <svg className="knb-svg" viewBox={`0 0 ${breite} ${h}`} role="group" aria-label={`Torwand mit ${n} Schüssen`}>
        <g>
          <line className="leine" x1={0.1} x2={breite - 0.1} y1={0.1} y2={0.1} />
          {alle.map(({ text, ort, tabu }, k) => {
            const x = breite / 2 + (k - (alle.length - 1) / 2) * schildB, haengt = !tabu && ort >= 0 && da(ort);
            return (
              <g key={k} className={"schild" + (haengt ? " weg" : "") + (tabu ? " tabu" : "")} role="img" aria-label={`Schild ${gesprochen(text)}${tabu ? ", verboten" : haengt ? `, hängt an Schuss ${ort + 1}` : ""}`}>
                <path className="faden" d={`M${x} .1V.2`} />
                <rect x={x - 0.36} y={0.2} width={0.72} height={0.78} rx={0.1} />
                <SvgTerm text={text} x={x} y={0.59} g={0.28} />
                {tabu && <line className="strich" x1={x - 0.31} y1={0.92} x2={x + 0.31} y2={0.26} />}
                {haengt && <path className="haken" d={`M${x + 0.13} .28l.08 .09l.15 -.2`} />}
              </g>
            );
          })}
        </g>
        {stand.treffer.map((trifft, i) => {
          const x = rand + (i % je), y = oben + Math.floor(i / je) * HOCH, tabu = tafel[i] === brett.verboten, schild = alle.some((s) => !s.tabu && s.ort === i), sichtbar = da(i);
          const ziel = trifft ? { x: x + 0.5, y: y + 0.42, r: 0.215 } : { x: x + 0.79, y: y + 0.76, r: 0.13 };
          const los = { x: x + 0.5, y: y + 1.5, r: 0.34 }, p = i === dran ? flug : 1, bogen = Math.sin(p * Math.PI) * 0.25;
          return (
            <g key={i}>
              <g
                className={"schuss" + (trifft ? " treffer" : "")} data-schuss={i}
                {...(spielt ? { role: "button", tabIndex: 0, "aria-pressed": !!trifft, onClick: () => wechsle(i), onKeyDown: (e: KeyboardEvent) => taste(e, i) } : { role: "img" })}
                aria-label={`Schuss ${i + 1}, ${trifft ? "Treffer" : "daneben"}`}
              >
                <rect className="wand" x={x + 0.035} y={y + 0.02} width={0.93} height={0.94} rx={0.1} />
                <circle className="loch" cx={x + 0.5} cy={y + 0.42} r={0.29} />
                <text className="nr" x={x + (i > 8 ? 0.19 : 0.13)} y={y + 0.83}>{i + 1}</text>
                {i <= dran && <Ball x={los.x + (ziel.x - los.x) * p} y={los.y + (ziel.y - los.y) * p - bogen} r={los.r + (ziel.r - los.r) * p} />}
              </g>
              {sichtbar && (
                <g className={"tafel" + (tabu ? " tabu" : schild ? " schild" : "") + (stellen?.some(([s]) => s === i) ? " markiert" : "")}>
                  <rect x={x + 0.14} y={y + 1.02} width={0.72} height={0.76} rx={0.1} />
                  <SvgTerm key={tafel[i]} text={tafel[i]} x={x + 0.5} y={y + 1.4} g={tafel[i].length > 4 ? 0.25 : 0.28} />
                  {tabu && <line className="strich" x1={x + 0.19} y1={y + 1.73} x2={x + 0.81} y2={y + 1.07} />}
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
