// Münzen in Automaten werfen. Die Anzeige zählt mit; was zurückkommt, sieht man erst nach „Prüfen“: dann fällt es in die Schale.
import { useEffect, useState, type CSSProperties } from "react";
import { bezahlungen, euro, muenze, type MuenzBrett } from "../../content/knobel/art-muenzen";
import { ausFach, fachVon, insFach } from "../../content/knobel/verteilen";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useTasten, useZiehen } from "./useZiehen";
import "./muenzen.css";

/** Durchmesser im Vergleich zur größten Münze */
const GROSS: Record<number, number> = { 200: 1, 100: 0.93, 50: 0.96, 20: 0.9, 10: 0.84, 5: 0.86 };
const Muenze = ({ cent }: { cent: number }) => (
  <svg className={`mz-muenze m${cent}`} viewBox="-50 -50 100 100" aria-hidden="true">
    <g transform={`scale(${GROSS[cent]})`}>
      <circle className="rand" r="47" />
      {cent >= 100 ? <circle className="kern" r="34" /> : <circle className="riffel" r="41" />}
      <text className="wert" y={cent >= 100 ? 4 : -2}>{cent >= 100 ? cent / 100 : cent}</text>
      <text className="art" y={cent >= 100 ? 22 : 24}>{cent >= 100 ? "Euro" : "Cent"}</text>
    </g>
  </svg>
);

const Ware = ({ ware }: { ware: string }) => ware === "Saft"
  ? <svg className="mz-ware" viewBox="0 0 48 60" aria-hidden="true"><path className="halm" d="M27,16L31,3h8" /><path className="tuete" d="M8,20L13,13H35L40,20V56H8Z" /><path className="etikett" d="M8,30H40V48H8Z" /><circle className="frucht" cx="24" cy="39" r="7" /></svg>
  : <svg className="mz-ware" viewBox="0 0 60 60" aria-hidden="true"><path className="brezel" d="M20,50C2,42 2,16 17,15C32,14 34,40 47,49M40,50C58,42 58,16 43,15C28,14 26,40 13,49" /></svg>;

export default function MuenzenAnsicht({ brett, stand, onStand }: BrettProps<MuenzBrett>) {
  const spielt = !!onStand, zwei = brett.automaten.length > 1, [gewaehlt, setGewaehlt] = useState(0), t = useAblauf();
  useEffect(() => { if (stand.faecher.every((f) => !f.length)) setGewaehlt(0); }, [stand]);
  const setze = (neu: typeof stand) => { if (neu !== stand) onStand?.(neu); };
  const wirf = (stueck: number) => setze(insFach(stand, stueck, gewaehlt, brett.schlitze));
  const { zug, greife, klick, stil } = useZiehen(spielt, ({ stueck, fach }) => { setze(fach === null ? ausFach(stand, stueck) : insFach(stand, stueck, fach, brett.schlitze)); if (fach !== null) setGewaehlt(fach); });
  useTasten(spielt, (taste) => {
    if (/^[1-9]$/.test(taste) && Number(taste) <= brett.muenzen.length) { const k = Number(taste) - 1; if (fachVon(stand, k) < 0) wirf(k); else setze(ausFach(stand, k)); return true; }
    if (zwei && (taste === "ArrowLeft" || taste === "ArrowRight")) { setGewaehlt(taste === "ArrowLeft" ? 0 : 1); return true; }
    return false;
  });
  const zahlung = bezahlungen(brett, stand), voll = stand.faecher[gewaehlt].length >= brett.schlitze;
  return (
    <div className={"knb knb-muenzen" + (zwei ? " zwei" : "")}>
      <div className="mz-automaten">
        {brett.automaten.map((a, i) => {
          const { eingeworfen, zurueck } = zahlung[i], raus = t === null ? null : zurueck, name = `Automat mit ${a.ware}, Preis ${euro(a.preis)}, eingeworfen ${euro(eingeworfen)}`;
          return (
            <section key={i} className={"mz-automat" + (zwei && spielt && i === gewaehlt ? " gewaehlt" : "") + (zug?.fach === i ? " ziel" : "")} data-fach={i} aria-label={name}>
              {zwei && spielt && <button type="button" className="mz-waehlen" data-keep-enter aria-pressed={i === gewaehlt} aria-label={`${name}. Hier einwerfen`} onClick={() => setGewaehlt(i)} />}
              <div className="mz-kopf"><span className="mz-fenster"><Ware ware={a.ware} /></span><span className="mz-anzeige"><small>{a.ware}</small><b>{euro(a.preis)}</b><small>Eingeworfen</small><b className="mz-summe">{euro(eingeworfen)}</b></span></div>
              <div className="mz-schlitze" style={{ "--n": zwei ? 2 : brett.schlitze } as CSSProperties}>
                {Array.from({ length: brett.schlitze }, (_, s) => {
                  const k = stand.faecher[i][s];
                  if (k === undefined) return <span key={`leer${s}`} className="mz-schlitz" aria-hidden="true"><i /></span>;
                  const m = <Muenze cent={brett.muenzen[k]} />, was = muenze(brett.muenzen[k]);
                  return spielt
                    ? <button key={k} type="button" className="mz-schlitz belegt" data-keep-enter aria-label={`${was}, zurücknehmen`} style={stil(k)} onClick={klick(() => setze(ausFach(stand, k)))} {...greife(k)}>{m}</button>
                    : <span key={k} className="mz-schlitz belegt" role="img" aria-label={was}>{m}</span>;
                })}
              </div>
              <div className="mz-schale" role="img" aria-label={raus === null ? "Schale für das Wechselgeld" : raus.length ? `Zurück: ${raus.map(muenze).join(", ")}` : "Es kommt nichts zurück"}>
                {raus === null ? <span className="mz-hinweis">Rückgeld</span> : raus.length ? raus.map((cent, m) => {
                  // eine nach der anderen fällt aus dem Automaten und hüpft einmal nach
                  const ab = (m / Math.max(1, raus.length)) * 0.55, f = teil(t!, ab, ab + 0.25), nach = teil(t!, ab + 0.25, ab + 0.45);
                  return <span key={m} className="mz-faellt" style={{ transform: `translateY(${(-160 * (1 - f) * (1 - f) - Math.sin(nach * Math.PI) * 18).toFixed(1)}%)`, opacity: f > 0.02 ? 1 : 0 }}><Muenze cent={cent} /></span>;
                }) : <span className="mz-hinweis">nichts zurück</span>}
              </div>
            </section>
          );
        })}
      </div>
      <div className="mz-beutel" role="group" aria-label="Geldbeutel" style={{ "--je": Math.ceil(brett.muenzen.length / 2), "--alle": brett.muenzen.length } as CSSProperties}>
        {brett.muenzen.map((cent, k) => {
          const weg = fachVon(stand, k) >= 0;
          return (
            <span key={k} className={"mz-fach" + (weg ? " weg" : "")}>
              {!weg && (spielt
                ? <button type="button" className="mz-stueck" data-keep-enter aria-label={`${muenze(cent)} einwerfen${voll ? ", Automat ist voll" : ""}`} style={stil(k)} onClick={klick(() => wirf(k))} {...greife(k)}><Muenze cent={cent} /></button>
                : <span className="mz-stueck" role="img" aria-label={muenze(cent)}><Muenze cent={cent} /></span>)}
            </span>
          );
        })}
      </div>
    </div>
  );
}
