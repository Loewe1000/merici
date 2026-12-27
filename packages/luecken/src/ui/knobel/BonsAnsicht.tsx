// Kassenbons an der Leine: Antippen hängt einen Bon auf oder ab. Unten die Preistafel: vor dem Prüfen lauter Fragezeichen. Danach steht dort, was sicher
// ist, oder es stehen zwei Preislisten untereinander, die beide zu den hängenden Bons passen. „?“ = offen, auch wenn beide Listen dort gleich sind.
import type { CSSProperties } from "react";
import { bestimmt, bonName, bonSumme, bonText, euro, preislisten, SACHEN, type BonsBrett } from "../../content/knobel/art-bons";
import { useHinweis } from "./EbenenTeile";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./bons.css";

/** Eis, Waffel, Saft, Keks; Zeichenfläche 40 × 40 */
export const Sache = ({ nr }: { nr: number }) => (
  <svg className={`bo-sache s${nr}`} viewBox="0 0 40 40" aria-hidden="true">
    {nr === 0 && <><path className="tuete" d="M11,19L20,38L29,19Z" /><path className="kratzer" d="M15,20l8,11M25,20l-8,11" /><path className="kugel" d="M9,19Q8,4 20,4Q32,4 31,19Q28,23 25,19Q22,23 20,19Q17,23 14,19Q11,22 9,19Z" /></>}
    {nr === 1 && <><circle className="waffel" cx={20} cy={20} r={15.5} /><path className="rillen" d="M10,13L29,31M15,7L34,25M6,20L21,34M30,13L11,31M25,7L6,25M34,20L19,34" /></>}
    {nr === 2 && <><path className="halm" d="M23,14L27,3h6" /><path className="glas" d="M9,11H31L28,37H12Z" /><path className="saft" d="M10.4,18H29.6L27.6,35.4H12.4Z" /></>}
    {nr === 3 && <><circle className="keks" cx={20} cy={20} r={15.5} />{[[13, 14], [25, 12], [21, 21], [12, 25], [27, 27]].map(([x, y]) => <circle key={x} className="stueck" cx={x} cy={y} r={2.7} />)}</>}
  </svg>
);

export default function BonsAnsicht({ brett, stand, onStand }: BrettProps<BonsBrett>) {
  const spielt = !!onStand, n = brett.preise.length, hangen = stand.bons, [hinweis, sage] = useHinweis(JSON.stringify(hangen)), t = useAblauf(), lauft = t !== null && t < 1;
  const tippe = (i: number) => {
    if (hangen.includes(i)) onStand?.({ art: "bons", bons: hangen.filter((b) => b !== i) });
    else if (brett.genau !== undefined && hangen.length >= brett.genau) sage(`Es hängen schon ${hangen.length} Bons. Nimm erst einen ab.`);
    else onStand?.({ art: "bons", bons: [...hangen, i].sort((a, b) => a - b) });
  };
  const p = t === null ? null : preislisten(brett, hangen), zwei = p !== null && "eine" in p, preis = (cent: number) => `${euro(cent)} €`;
  // Ablauf: Bons leuchten der Reihe nach, dann füllt sich die Tafel
  const dran = lauft ? Math.floor((t / 0.4) * hangen.length) : -1, da = (ab: number) => (t === null ? 0 : teil(t, ab, ab + 0.12)), stil = (o: number): CSSProperties => ({ opacity: o, transform: `translateY(${(1 - o) * -8}px)` });
  return (
    <div className="knb knb-bons" style={masse(6.1, 6, 0)}>
      <div className="bo-bons">
        {brett.bons.map((b, i) => {
          const an = hangen.includes(i), klasse = "bo-bon" + (an ? " an" : "") + (dran >= 0 && hangen[dran] === i ? " jetzt" : "");
          const inhalt = (
            <>
              <i className="bo-leine" aria-hidden="true" />{an && <svg className="bo-klammer" viewBox="0 0 14 30" aria-hidden="true"><path d="M2,2h4l1,12l1,-12h4l-2,26h-2l-1,-9l-1,9h-2Z" /></svg>}
              <span className="bo-papier">
                <span className="bo-kopf"><b>{bonName(i)}</b><span>{preis(bonSumme(brett, i))}</span></span>
                <span className="bo-zeile" style={{ "--n": n } as CSSProperties}>{b.map((zahl, k) => <span key={k} className={zahl ? "" : "nichts"}>{zahl > 0 && <><em>{zahl}</em><Sache nr={k} /></>}</span>)}</span>
              </span>
            </>
          );
          const name = `Bon ${bonName(i)}: ${bonText(b)}, zusammen ${preis(bonSumme(brett, i))}`;
          return spielt ? <button key={i} type="button" className={klasse} data-keep-enter aria-pressed={an} aria-label={name} onClick={() => tippe(i)}>{inhalt}</button> : <span key={i} className={klasse} role="img" aria-label={`${name}${an ? ", hängt" : ""}`}>{inhalt}</span>;
        })}
      </div>
      <div className="bo-unten">
        <div className={"bo-stand" + (hinweis ? " hinweis" : "")} role="status">{hinweis ? hinweis.text : `${hangen.length === 1 ? "1 Bon hängt" : `${hangen.length || "Keine"} Bons hängen`}`}</div>
        <div className="bo-tafel" style={{ "--n": n } as CSSProperties} role="img" aria-label={p === null ? "Preistafel, noch leer" : zwei ? `Zwei passende Preislisten: ${[p.eine, p.andere].map((l) => l.map((c, k) => `${SACHEN[k][0]} ${preis(c)}`).join(", ")).join(" oder ")}` : `Sicher ist: ${p.sicher.map((c, k) => `${SACHEN[k][0]} ${c === null ? "offen" : preis(c)}`).join(", ")}`}>
          {brett.preise.map((_, k) => {
            const offen = p === null, eins = zwei ? (p.eine[k] !== p.andere[k] || bestimmt(hangen.map((i) => brett.bons[i]), k) ? p.eine[k] : null) : p && "sicher" in p ? p.sicher[k] : null;
            return (
              <span key={k} className={"bo-preis" + (k === 0 ? " eis" : "") + (zwei && k === 0 && t === 1 ? " streit" : "") + (!zwei && eins !== null && k === 0 && t === 1 ? " klar" : "") + (!zwei && eins !== null && k > 0 && t === 1 ? " zuviel" : "")}>
                <Sache nr={k} />
                <span className="bo-werte">
                  {offen || eins === null ? <b className="frage">?</b> : <><b style={stil(da(0.42 + k * 0.05))}>{preis(eins)}</b>{zwei && p.andere[k] !== eins && <><i style={stil(da(0.66))}>oder</i><b style={stil(da(0.7 + k * 0.05))}>{preis(p.andere[k])}</b></>}</>}
                </span>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
