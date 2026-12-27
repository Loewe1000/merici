// Digitaluhr aus Balkenziffern: Ziffer antippen und tippen. Darunter dieselbe Zeichnung gespiegelt bzw. um eine halbe Drehung gedreht,
// wirklich so gezeichnet: was dort keine Ziffer mehr ist, sieht man als kaputtes Zeichen. Nach „Prüfen“ klappt bzw. dreht sich die Uhr noch einmal ins Bild.
import { useEffect, useRef, useState, type KeyboardEvent as Taste } from "react";
import { Delete } from "lucide-react";
import { tippe, type ZahlenBrett } from "../../content/knobel";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import "./uhr.css";

/** Balken: oben, rechts oben, rechts unten, unten, links unten, links oben, Mitte */
const BALKEN: Record<string, string> = { 0: "1111110", 1: "0110000", 2: "1101101", 3: "1111001", 4: "0110011", 5: "1011011", 6: "1011111", 7: "1110000", 8: "1111111", 9: "1111011" };
const quer = (x: number, y: number) => `M${x + 0.1} ${y}l.07 -.07h.46l.07 .07l-.07 .07h-.46Z`, hoch = (x: number, y: number) => `M${x} ${y + 0.1}l.07 .07v.46l-.07 .07l-.07 -.07v-.46Z`;
const FORM = [quer(0.1, 0.1), hoch(0.9, 0.1), hoch(0.9, 0.9), quer(0.1, 1.7), hoch(0.1, 0.9), hoch(0.1, 0.1), quer(0.1, 0.9)];
/** Ziffernfeld 1 breit (Zeichnung 0,1 bis 0,9), 1,8 hoch */
const Ziffer = ({ z }: { z: string }) => <>{FORM.map((d, i) => <path key={i} className={BALKEN[z]?.[i] === "1" ? "an" : "aus"} d={d} />)}</>;
const ORT = [0.35, 1.5, 3.0, 4.15], BREIT = 5.5, HOCH = 2.5;
/** Beim Drehen so weit verkleinern, dass die Uhr nie über ihr Bild ragt */
const passend = (um: number) => { const c = Math.abs(Math.cos(Math.PI * um)), s = Math.abs(Math.sin(Math.PI * um)); return Math.min(BREIT / (BREIT * c + HOCH * s), HOCH / (BREIT * s + HOCH * c)); };

function Uhr({ texte, dran, tippbar, waehle }: { texte: readonly string[]; dran?: number; tippbar?: boolean; waehle?: (i: number) => void }) {
  return (
    <>
      <rect className="gehaeuse" x={0.03} y={0.03} width={BREIT - 0.06} height={HOCH - 0.06} rx={0.32} />
      {texte.map((z, i) => (
        <g key={i} className={"ziffer" + (dran === i ? " dran" : "")} transform={`translate(${ORT[i]} .35)`} {...(tippbar ? { role: "button", tabIndex: 0, "aria-pressed": dran === i, "aria-label": `${i + 1}. Ziffer: ${z || "leer"}`, onClick: () => waehle!(i), onKeyDown: (e: Taste) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); waehle!(i); } } } : {})}>
          <rect className="feld" x={-0.07} y={-0.14} width={1.14} height={2.08} rx={0.16} /><Ziffer z={z} />
        </g>
      ))}
      <circle className="an" cx={BREIT / 2} cy={0.9} r={0.09} /><circle className="an" cx={BREIT / 2} cy={1.6} r={0.09} />
    </>
  );
}

export default function UhrAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<ZahlenBrett>) {
  const spielt = !!onStand, [dran, setDran] = useState(0), { texte } = stand, bilder = brett.uhrBilder ?? [], t = useAblauf(), um = t === null ? 1 : teil(t, 0.1, 0.8);
  const druecke = (z: string) => {
    if (!onStand) return;
    if (z === "weg") { const i = texte[dran] === "" && dran > 0 ? dran - 1 : dran; onStand({ art: "zahlen", texte: texte.map((q, j) => (j === i ? "" : q)) }); setDran(i); return; }
    onStand(tippe(brett, { art: "zahlen", texte: texte.map((q, j) => (j === dran ? "" : q)) }, dran, z));
    setDran((dran + 1) % 4);
  };
  const taste = useRef<(e: KeyboardEvent) => void>(() => {});
  taste.current = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("[role=dialog]")) return;
    if (/^\d$/.test(e.key)) druecke(e.key); else if (e.key === "Backspace") druecke("weg"); else if (e.key === "ArrowLeft") setDran((dran + 3) % 4); else if (e.key === "ArrowRight") setDran((dran + 1) % 4); else return;
    e.preventDefault();
  };
  useEffect(() => {
    if (!spielt) return;
    const hoere = (e: KeyboardEvent) => taste.current(e);
    window.addEventListener("keydown", hoere);
    return () => window.removeEventListener("keydown", hoere);
  }, [spielt]);
  return (
    <div className="knb knb-zahlen knb-uhr">
      <div className="knb-zahlenteil">
        <svg className="uhr" viewBox={`0 0 ${BREIT} ${HOCH}`} role="group" aria-label={`Uhr: ${texte.map((z) => z || "leer").join(" ")}`}><Uhr texte={texte} dran={spielt ? dran : undefined} tippbar={spielt} waehle={setDran} /></svg>
        <div className={`bilder n${bilder.length}`}>
          {bilder.map((b) => (
            <figure key={b} className={b}>
              <figcaption>{b === "spiegel" ? "im Spiegel" : "auf dem Kopf"}</figcaption>
              <svg viewBox={`-.12 -.12 ${BREIT + 0.24} ${HOCH + 0.24}`} role="img" aria-label={b === "spiegel" ? "Spiegelbild der Uhr" : "Die Uhr um eine halbe Drehung gedreht"}>
                {b === "spiegel" && <rect className="spiegelrahmen" x={-0.07} y={-0.07} width={BREIT + 0.14} height={HOCH + 0.14} rx={0.36} />}
                <g transform={b === "spiegel" ? `translate(${BREIT / 2} 0) scale(${Math.cos(Math.PI * um).toFixed(4)} 1) translate(${-BREIT / 2} 0)` : `translate(${BREIT / 2} ${HOCH / 2}) scale(${passend(um).toFixed(3)}) rotate(${(180 * um).toFixed(1)}) translate(${-BREIT / 2} ${-HOCH / 2})`}><Uhr texte={texte} /></g>
                {b === "spiegel" && <path className="glanz" d={`M.55 ${HOCH - 0.3}L1.75 .2M1.05 ${HOCH - 0.3}L2.25 .2`} />}
              </svg>
            </figure>
          ))}
        </div>
      </div>
      {(spielt || imSpiel) && (
        <div className="knb-rechts">
          <div className={"knb-tasten" + (spielt ? "" : " aus")} role="group" aria-label="Ziffern">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((z) => <button key={z} type="button" className={`knb-taste z${z}`} onClick={() => druecke(z)} data-keep-enter>{z}</button>)}
            <button type="button" className="knb-taste weg" aria-label="Ziffer löschen" onClick={() => druecke("weg")} data-keep-enter><Delete size={24} aria-hidden="true" /></button>
          </div>
        </div>
      )}
    </div>
  );
}
