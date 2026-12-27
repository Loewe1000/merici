// Preisschild: Prozentkarten antippen, sie hängen sich der Reihe nach ans Schild; bei zwei Schildern an das gewählte (Schild antippen oder ziehen).
// Nach „Prüfen“ klappt der Preis Karte für Karte um, danach steht auf jeder Karte der Preis, der nach ihr galt.
import { useEffect, useState, type CSSProperties } from "react";
import { euro, preise, type PreisschildBrett, type PreisschildStand, prozentText } from "../../content/knobel/art-preisschild";
import { ausFach, draussen, fachVon, insFach } from "../../content/knobel/verteilen";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten, useZiehen } from "./useZiehen";
import "./preisschild.css";

const VORRAT = 9;

export default function PreisschildAnsicht({ brett, stand, onStand }: BrettProps<PreisschildBrett>) {
  const spielt = !!onStand, t = useAblauf(), { geloest } = useLage(), zwei = brett.schilder.length > 1, [wahl, setWahl] = useState(0), leer = stand.faecher.every((f) => !f.length), hoechstens = brett.genau ?? 99;
  useEffect(() => { if (leer) setWahl(0); }, [leer]);
  const lege = (k: number, fach: number) => { const neu = insFach(stand, k, fach, hoechstens); if (neu !== stand) onStand?.(neu satisfies PreisschildStand); }, nimm = (k: number) => onStand?.(ausFach(stand, k));
  const { zug, greife, klick, stil } = useZiehen(spielt, ({ stueck, fach }) => { if (fach === null || fach === VORRAT) { if (fachVon(stand, stueck) >= 0) nimm(stueck); } else lege(stueck, fach); });
  const frei = draussen(stand, brett.karten.length);
  useTasten(spielt, (taste) => {
    if (/^[1-9]$/.test(taste)) { const k = frei[Number(taste) - 1]; if (k !== undefined) lege(k, wahl); return true; }
    if (zwei && /^Arrow(Up|Down)$/.test(taste)) { setWahl(1 - wahl); return true; }
    if (taste === "Backspace" || taste === "Delete") { const k = stand.faecher[wahl].at(-1); if (k !== undefined) nimm(k); return true; }
    return false;
  });
  const meisten = Math.max(1, ...stand.faecher.map((f) => f.length));
  return (
    <div className={"knb knb-preisschild" + (zwei ? " zwei" : "") + (brett.genau ? " kurz" : "")} style={masse(6, 6)}>
      <div className="ps-schilder">
        {stand.faecher.map((fach, i) => {
          const folge = preise(brett, i, fach), weit = t === null ? 0 : t === 1 ? fach.length : Math.min(fach.length, t * 1.12 * meisten), nr = Math.floor(weit), kippt = weit - nr, p = euro(folge[Math.min(fach.length, kippt > 0.5 ? nr + 1 : nr)]), dran = t !== null && t < 1 && nr < fach.length ? nr : -1;
          const { was, preis } = brett.schilder[i], leere = brett.genau ? brett.genau - fach.length : 0;
          return (
            <div key={i} className={"ps-reihe" + (zwei && spielt && wahl === i ? " gewaehlt" : "") + (zug && zug.fach === i ? " ziel" : "")} data-fach={i} role="group" aria-label={was} onClick={zwei && spielt ? klick(() => setWahl(i)) : undefined}>
              <div className="ps-schild">
                <Schild was={was} />
                <span className="ps-was">{was}</span>
                <span className={"ps-preis" + (t === 1 && geloest ? " gut" : "") + (p.text.length > 6 ? " lang" : "")} style={dran >= 0 ? { transform: `scaleY(${Math.abs(Math.cos(kippt * Math.PI)).toFixed(3)})` } : undefined}>{p.genau ? "" : "≈ "}{p.text}</span>
                {brett.ziel !== undefined && <span className="ps-ziel">Ziel: <b>{brett.ziel} €</b></span>}
                {zwei && spielt && <button type="button" className="ps-waehle" data-keep-enter aria-pressed={wahl === i} aria-label={`${was}: neue Karten hierher`} onClick={(e) => { e.stopPropagation(); setWahl(i); }} />}
              </div>
              <div className="ps-kette">
                {fach.map((k, j) => {
                  const danach = t !== null && weit >= j + 0.5 ? euro(folge[j + 1]) : null, text = prozentText(brett.karten[k]), inhalt = <><b>{text}</b><small className={danach ? "" : "leer"}>{danach ? `${danach.genau ? "" : "≈ "}${danach.text}` : " "}</small></>, klasse = "knb-karte ps-karte" + (dran === j ? " dran" : "") + (brett.karten[k] < 0 ? " runter" : "");
                  return spielt
                    ? <button key={k} type="button" className={klasse} data-keep-enter aria-label={`${text}, ${was}, zurücknehmen`} style={stil(k)} {...greife(k)} onClick={(e) => { e.stopPropagation(); klick(() => { nimm(k); if (zwei) setWahl(i); })(); }}>{inhalt}</button>
                    : <span key={k} className={klasse} role="img" aria-label={`${text}${danach ? `, danach ${danach.text}` : ""}`}>{inhalt}</span>;
                })}
                {Array.from({ length: leere }, (_, j) => <span key={`leer${j}`} className={"ps-leer" + (spielt && j === 0 ? " gewaehlt" : "")} aria-hidden="true" />)}
                {!brett.genau && !fach.length && <span className="ps-hinweis">{zwei ? "noch keine Karte" : "Karten antippen"}</span>}
              </div>
              <span className="knb-sr">{`Startpreis ${preis} €`}</span>
            </div>
          );
        })}
      </div>
      <div className="ps-vorrat" data-fach={VORRAT} role="group" aria-label="Preisänderungen" style={{ "--je": brett.karten.length === 8 ? 4 : 5 } as CSSProperties}>
        {brett.karten.map((p, k) => <span key={k} className="ps-fach">{frei.includes(k) && (spielt
          ? <button type="button" className={"knb-karte ps-karte" + (p < 0 ? " runter" : "")} data-keep-enter aria-label={prozentText(p)} style={stil(k)} {...greife(k)} onClick={klick(() => lege(k, wahl))}><b>{prozentText(p)}</b></button>
          : <span className={"knb-karte ps-karte" + (p < 0 ? " runter" : "")} role="img" aria-label={prozentText(p)}><b>{prozentText(p)}</b></span>)}</span>)}
      </div>
    </div>
  );
}

/** Anhänger aus Pappe mit Loch und Faden, darauf klein, was er kostet */
const Schild = ({ was }: { was: string }) => (
  <svg className="ps-pappe" viewBox="0 0 120 84" preserveAspectRatio="none" aria-hidden="true">
    <path className="faden" d="M18 42C4 30 6 10 26 2" />
    <path className="pappe" d="M30 6H112a6 6 0 0 1 6 6V72a6 6 0 0 1 -6 6H30L6 52V32Z" />
    <circle className="loch" cx="18" cy="42" r="5" />
    {was === "Mütze" ? <path className="ding" d="M84 29a13 12 0 0 1 26 0M82 29H112V35H82ZM97 17a3 3 0 1 1 .1 0" /> : <path className="ding" d="M90 13L82 19L86 27L90 25V37H106V25L110 27L114 19L106 13C103 17 93 17 90 13Z" />}
  </svg>
);
