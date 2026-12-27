// Kommaflöhe: eine Rechnung ohne Kommas. Antippen einer Ziffer setzt einen Floh dahinter. Nach „Prüfen“ steht unter jeder Seite ihr Wert,
// und eine kleine Waage kippt zur schwereren Seite.
import { useState, type CSSProperties } from "react";
import { kommaText } from "../../content/knobel";
import { mitKomma, rechnungMitKommas, seiten, setzeKomma, type KommaBrett } from "../../content/knobel/art-komma";
import { NULL, vergleiche } from "../../content/knobel/bruch";
import { gesprochen } from "./Gesetzt";
import { teil, useAblauf, wenigerBewegung } from "./lage";
import type { BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./komma.css";

/** Floh in Form eines Kommas: runder Leib, geschwungenes Bein */
const Floh = () => <svg className="kf-floh" viewBox="0 0 28 40" aria-hidden="true"><path className="leib" d="M14,3C6,3 2,9 2,15C2,21 7,26 13,26C14,31 11,35 6,38C17,36 26,28 26,15C26,8 21,3 14,3Z" /><path className="bein" d="M22,25l5,5M24,20l4,2M4,23l-3,4" /><circle className="auge" cx="10" cy="12" r="3.6" /><circle className="auge" cx="19" cy="12" r="3.6" /><circle className="blick" cx="10.8" cy="12.6" r="1.6" /><circle className="blick" cx="19.8" cy="12.6" r="1.6" /></svg>;

export default function KommaAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<KommaBrett>) {
  const spielt = !!onStand, t = useAblauf(), ist = brett.zeichen.indexOf("="), n = brett.zahlen.length;
  /** Ziffer unter den Pfeiltasten: Zahl und Stelle */
  const [cursor, setCursor] = useState<[number, number] | null>(null);
  const setze = (zahl: number, vor: number) => { const neu = setzeKomma(brett, stand, zahl, vor); if (neu !== stand) onStand?.(neu); };
  useTasten(spielt, (taste) => {
    const alle = brett.zahlen.flatMap((z, i) => [...z].slice(1).map((_, k): [number, number] => [i, k + 1])), bei = cursor ? alle.findIndex(([i, k]) => i === cursor[0] && k === cursor[1]) : -1;
    if (taste === "ArrowRight" || taste === "ArrowLeft") { setCursor(alle[(bei + (taste === "ArrowRight" ? 1 : alle.length - (bei < 0 ? 0 : 1))) % alle.length]); return true; }
    if ((taste === "," || taste === "." || taste === " ") && cursor) { setze(...cursor); return true; }
    return false;
  });
  const [links, rechts] = seiten(brett, stand.vor), werte = [links, rechts].map((w) => (vergleiche(w, NULL) < 0 ? "geht nicht" : kommaText(w)));
  const kipp = t === null || vergleiche(links, NULL) < 0 || vergleiche(rechts, NULL) < 0 ? 0 : vergleiche(rechts, links);
  const weit = t === null ? 0 : wenigerBewegung() ? 1 : teil(t, 0, 0.55) + Math.sin(Math.max(0, t - 0.55) * 14) * 0.18 * (1 - t);
  const gruppe = (i: number) => (
    <span key={i} className="kf-gruppe">
      {i > 0 && brett.zeichen[i - 1] !== "=" && <span className="kf-zeichen">{brett.zeichen[i - 1]}</span>}
      <span className="kf-zahl" role="group" aria-label={mitKomma(brett.zahlen[i], stand.vor[i])}>
        {[...brett.zahlen[i]].map((z, k) => {
          const floh = stand.vor[i] === k + 1, letzte = k === brett.zahlen[i].length - 1, inhalt = <>{z}{floh && <Floh />}</>;
          const klasse = "kf-ziffer" + (cursor?.[0] === i && cursor[1] === k + 1 && spielt ? " cursor" : "");
          return spielt && !letzte
            ? <button key={k} type="button" className={klasse} data-keep-enter aria-pressed={floh} aria-label={`${z}, Komma dahinter ${floh ? "wegnehmen" : "setzen"}`} onClick={() => { setCursor(null); setze(i, k + 1); }}>{inhalt}</button>
            : <span key={k} className={klasse + (letzte ? " letzte" : "")}>{inhalt}</span>;
        })}
      </span>
    </span>
  );
  const reihe = (von: number, bis: number) => brett.zahlen.map((_, i) => i).slice(von, bis).map(gruppe);
  const ziffern = brett.zahlen.join("").length, ziffernBis = brett.zahlen.slice(0, brett.zeichen.indexOf("=") + 1).join("").length;
  return (
    <div className={"knb knb-komma" + (ziffern > 10 ? " lang" : "")} style={{ "--ziffern": ziffern, "--zeichen": n - 1, "--seite": Math.max(ziffernBis, ziffern - ziffernBis) } as CSSProperties}>
      <p className="kf-vorlesen">{gesprochen(rechnungMitKommas(brett, stand.vor))}</p>
      <div className="kf-rechnung">
        {[[0, ist + 1], [ist + 1, n]].map(([von, bis], s) => (
          <div key={s} className={"kf-seite" + (s ? " rechts" : "")}>
            <div className="kf-zeile">{s === 1 && <span className="kf-zeichen gleich">=</span>}{reihe(von, bis)}</div>
            <p className={"kf-wert" + (t === null ? " offen" : "")} aria-label={`${s ? "Rechte" : "Linke"} Seite: ${t === null ? "noch nicht geprüft" : werte[s]}`}><span>{t === null ? "" : werte[s]}</span></p>
          </div>
        ))}
      </div>
      <div className="kf-unten">
        {(imSpiel || spielt) && <div className={"kf-schar" + (spielt ? "" : " aus")} aria-hidden="true">{Array.from({ length: n - stand.vor.filter(Boolean).length }, (_, i) => <Floh key={i} />)}</div>}
        <svg className={"kf-waage" + (t === null ? " offen" : "")} viewBox="0 0 160 84" role="img" aria-label={t === null ? "Waage, noch nicht geprüft" : kipp === 0 ? "Waage im Gleichgewicht" : `Waage kippt nach ${kipp < 0 ? "links" : "rechts"}`}>
          <path className="fuss" d="M80,24V74M58,78H102" />
          <g style={{ transform: `rotate(${(kipp * weit * 11).toFixed(2)}deg)`, transformOrigin: "80px 24px" }}>
            <path className="balken" d="M20,24H140" />
            {[20, 140].map((x) => <g key={x} style={{ transform: `rotate(${(-kipp * weit * 11).toFixed(2)}deg)`, transformOrigin: `${x}px 24px` }}><path className="faden" d={`M${x},24L${x - 16},50M${x},24L${x + 16},50`} /><path className="schale" d={`M${x - 20},50H${x + 20}Q${x + 14},62 ${x},62Q${x - 14},62 ${x - 20},50Z`} /></g>)}
          </g>
          <circle className="knauf" cx="80" cy="24" r="5" />
        </svg>
      </div>
    </div>
  );
}
