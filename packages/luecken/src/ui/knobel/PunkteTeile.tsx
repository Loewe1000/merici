// Bausteine der Punktebretter: Orte und Schatz auf der Karte, Wege auf den Linien, Bilder der gesuchten Vierecke.
import { Check } from "lucide-react";
import { VIERECKE, weglaenge, type OrtBild, type PunkteBrett, type Viereck, type Zelle } from "../../content/knobel";

/** Ort auf der Karte, Mitte bei (0, 0), Platz etwa 0,9 × 0,9 */
export function Ort({ bild }: { bild: OrtBild }) {
  return (
    <g className="knb-ort">
      <circle className="platz" r={0.44} />
      {bild === "turm" && <><path className="stein" d="M-.17 .32l.03 -.5h.28l.03 .5z" /><path className="stein" d="M-.2 -.18v-.18h.09v.08h.06v-.08h.1v.08h.06v-.08h.09v.18z" /><path className="dunkel" d="M-.05 .32v-.13q.05 -.07 .1 0v.13zM-.03 -.09h.06v.12h-.06z" /></>}
      {bild === "eiche" && <><path className="holz" d="M-.06 .33l.02 -.28h.08l.02 .28z" /><g className="laub"><circle cx={0} cy={-0.17} r={0.19} /><circle cx={-0.16} cy={-0.03} r={0.14} /><circle cx={0.16} cy={-0.03} r={0.14} /></g></>}
      {bild === "brunnen" && <><path className="holz" d="M-.2 .1v-.27h.05v.27zM.15 .1v-.27h.05v.27z" /><path className="dach" d="M-.29 -.15l.29 -.19l.29 .19z" /><path className="dunkel" d="M-.012 -.15h.024v.16h-.024z" /><path className="stein" d="M-.24 .08h.48l-.03 .24h-.42z" /><path className="wasser" d="M-.24 .08h.48v.05h-.48z" /></>}
      {bild === "muehle" && <><path className="stein" d="M-.13 .33l.05 -.38h.16l.05 .38z" /><path className="dach" d="M-.1 -.05l.1 -.11l.1 .11z" /><g className="fluegel"><path d="M0 -.04l.27 -.27M0 -.04l-.27 -.27M0 -.04l.24 .22M0 -.04l-.24 .22" /></g><circle className="dunkel" cy={-0.04} r={0.035} /></>}
    </g>
  );
}

/** Schatzkiste */
export const Schatz = () => (
  <g className="knb-schatz">
    <circle className="platz" r={0.42} />
    <path className="deckel" d="M-.26 -.03v-.07q0 -.16 .16 -.16h.2q.16 0 .16 .16v.07z" /><rect className="kiste" x={-0.26} y={-0.01} width={0.52} height={0.26} rx={0.03} />
    <path className="band" d="M-.17 -.25v.5M.17 -.25v.5" /><rect className="schloss" x={-0.055} y={-0.07} width={0.11} height={0.14} rx={0.025} />
  </g>
);

/** kürzeste Wege zum Schatz: je Ort eine andere Strichart, leicht versetzt, damit man alle sieht */
export function Wege({ brett, schatz, hoch, gestrichen }: { brett: PunkteBrett; schatz: Zelle; hoch: number; gestrichen: readonly number[] }) {
  return (
    <g className="knb-wege" aria-hidden="true">
      {(brett.fest ?? []).map((ort, i) => {
        if (gestrichen.includes(i)) return null;
        const d = (i - ((brett.fest?.length ?? 1) - 1) / 2) * 0.09, [ax, ay] = ort.bei, [bx, by] = schatz;
        return <path key={i} className={`w${i}`} d={i % 2 ? `M${ax + d} ${hoch - ay}V${hoch - by + d}H${bx}` : `M${ax} ${hoch - ay + d}H${bx + d}V${hoch - by}`} />;
      })}
    </g>
  );
}

/** je Ort eine Zeile: Kästchen auf der Karte und Meter aus dem Rätsel */
export function Wegzeilen({ brett, schatz, gestrichen, onStreiche }: { brett: PunkteBrett; schatz: Zelle | undefined; gestrichen: readonly number[]; onStreiche?: (ort: number) => void }) {
  return (
    <div className="knb-wegzeilen" role="group" aria-label="Wege zum Schatz">
      {(brett.fest ?? []).map((ort, i) => {
        const k = schatz ? weglaenge(ort.bei, schatz) : null, weg = gestrichen.includes(i);
        const inhalt = (
          <>
            <svg className="knb-ortbild" viewBox="-.46 -.46 .92 .92" aria-hidden="true">{ort.bild && <Ort bild={ort.bild} />}</svg>
            <svg className="knb-strichart knb-wege" viewBox="0 0 .5 .3" aria-hidden="true"><path className={`w${i}`} d="M.03 .15h.44" /></svg>
            <span className="knb-kaestchen">{k ?? "?"} Kästchen</span><span className="knb-meter">{brett.wege!.meter[i]}{"\u202f"}m</span>
          </>
        );
        const text = `${ort.name ?? "Ort"}: ${k === null ? "noch offen" : `${k} Kästchen`}, ${brett.wege!.meter[i]} Meter`;
        return brett.wege!.streichen
          ? <button key={i} type="button" className={"knb-wegzeile" + (weg ? " gestrichen" : "")} aria-pressed={weg} aria-label={`${text}${weg ? ", durchgestrichen" : ""}`} disabled={!onStreiche} onClick={() => onStreiche?.(i)} data-keep-enter>{inhalt}</button>
          : <div key={i} className="knb-wegzeile" role="img" aria-label={text}>{inhalt}</div>;
      })}
    </div>
  );
}

const FORM: Readonly<Record<Viereck, string>> = {
  quadrat: "4,2 20,2 20,18 4,18", rechteck: "1,5 27,5 27,16 1,16", raute: "14,1 25,10 14,19 3,10", parallelogramm: "8,4 27,4 20,17 1,17", trapez: "9,4 18,4 27,17 2,17", drachen: "14,1 22,7 14,19 6,7",
};
/** gesuchte Formen mit Bild und Name; gefundene lassen sich antippen */
export function Formen({ sucht, gefunden, gewaehlt, onWahl }: { sucht: readonly Viereck[]; gefunden: ReadonlySet<Viereck>; gewaehlt: Viereck | null; onWahl: (name: Viereck | null) => void }) {
  return (
    <div className="knb-formen" role="group" aria-label="Gesuchte Vierecke" style={{ "--n": sucht.length > 4 ? 3 : sucht.length === 4 ? 2 : sucht.length } as React.CSSProperties}>
      {sucht.map((name) => {
        const da = gefunden.has(name);
        return (
          <button key={name} type="button" className={"knb-form" + (da ? " da" : "") + (gewaehlt === name ? " an" : "")} disabled={!da} aria-pressed={gewaehlt === name} aria-label={`${VIERECKE[name].name}: ${da ? "steckt darin, antippen zeigt es" : "fehlt noch"}`} onClick={() => onWahl(gewaehlt === name ? null : name)} data-keep-enter>
            <svg viewBox="0 0 28 20" aria-hidden="true"><polygon points={FORM[name]} /></svg>
            <span className="knb-formname">{VIERECKE[name].name}</span>
            <span className="knb-formstand">{da ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : null}</span>
          </button>
        );
      })}
    </div>
  );
}
