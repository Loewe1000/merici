// Schorle mischen: ganze Krüge in eine oder zwei Schüsseln kippen. In der Schüssel liegen Sirup und Wasser übereinander, ein Streifen je Glas.
// Nach „Prüfen“ wird umgerührt: aus den Schichten wird eine Farbe. Zwei Schüsseln schmecken gleich, wenn sie gleich aussehen.
import { useEffect, useId, useState, type CSSProperties } from "react";
import { mischung, type MischBrett } from "../../content/knobel/art-mischen";
import { ausFach, fachVon, insFach } from "../../content/knobel/verteilen";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useTasten, useZiehen } from "./useZiehen";
import "./mischen.css";

const SEITE = ["links", "rechts"];
const text = ([s, w]: readonly [number, number]) => `${s} Sirup, ${w} Wasser`;
/** Anteil Sirup in Prozent für die gerührte Farbe */
const anteil = ([s, w]: readonly [number, number]) => (s + w ? (s / (s + w)) * 100 : 0);
/** Gerührte Farbe: Abstände zum Rezept (oder zur Mischung aus allem) fünffach, sonst sähen 4 zu 5 und 1 zu 1 gleich aus */
const farbe = (menge: readonly [number, number], grund: number) => `${Math.max(6, Math.min(96, grund + (anteil(menge) - grund) * 5)).toFixed(1)}%`;

/** Schraffur für Sirup: nicht nur die Farbe unterscheidet. Dazu die Form des Gefäßes zum Beschneiden */
const Muster = ({ id, form }: { id: string; form: string }) => <defs><clipPath id={`${id}-form`}><path d={form} /></clipPath><pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect className="mi-sirup" width="5" height="5" /><path className="mi-schraffur" d="M0,0V5" /></pattern></defs>;

/** Schichten von unten: erst Sirup, dann Wasser, je Glas ein Streifen der Höhe h */
function Schichten({ menge: [s, w], x, b, boden, h, muster }: { menge: readonly [number, number]; x: number; b: number; boden: number; h: number; muster: string }) {
  return <>{Array.from({ length: s + w }, (_, i) => <g key={i}><rect x={x} y={boden - (i + 1) * h} width={b} height={h} fill={i < s ? `url(#${muster})` : undefined} className={i < s ? undefined : "mi-wasser"} /><path className="mi-strich" d={`M${x},${boden - (i + 1) * h}h${b}`} /></g>)}</>;
}

function Krug({ menge, leer, hoechstens }: { menge: readonly [number, number]; leer: boolean; hoechstens: number }) {
  const h = 52 / hoechstens, form = "M10,8H46V60q0,6 -6,6H16q-6,0 -6,-6Z", id = useId();
  return (
    <svg className="mi-krug" viewBox="0 0 64 70" aria-hidden="true">
      <Muster id={id} form={form} />
      <path className="mi-griff" d="M46,20h7q6,0 6,7v14q0,7 -6,7h-7" />
      <path className="mi-glas" d={form} />
      {!leer && <g clipPath={`url(#${id}-form)`}><Schichten menge={menge} x={10} b={36} boden={66} h={h} muster={id} /></g>}
      <path className="mi-rand" d="M6,5L10,9V60q0,6 6,6H40q6,0 6,-6V8" />
    </svg>
  );
}

const SCHALE = "M8,6H192C192,74 160,104 128,104H72C40,104 8,74 8,6Z";
function Schuessel({ menge, ganz, grund, t }: { menge: readonly [number, number]; ganz: number; grund: number; t: number | null }) {
  const id = useId(), h = 84 / ganz, hoch = (menge[0] + menge[1]) * h, geruehrt = t === null ? 0 : teil(t, 0.35, 0.9), dreht = t !== null && t < 1 && hoch > 0;
  const winkel = (t ?? 0) * Math.PI * 7, stab = { x: 100 + Math.cos(winkel) * 42, y: Math.sin(winkel) * 5 };
  return (
    <svg className="mi-schuessel" viewBox="0 0 200 118" aria-hidden="true">
      <Muster id={id} form={SCHALE} />
      <path className="mi-glas" d={SCHALE} />
      <g clipPath={`url(#${id}-form)`}>
        <Schichten menge={menge} x={0} b={200} boden={104} h={h} muster={id} />
        {geruehrt > 0 && <rect className="mi-misch" x={0} y={104 - hoch} width={200} height={hoch} style={{ opacity: geruehrt, "--sirup": farbe(menge, grund) } as CSSProperties} />}
      </g>
      {dreht && <g className="mi-loeffel"><path d={`M${stab.x + 26},${-14 + stab.y}L${stab.x},${78 + stab.y}`} /><ellipse cx={stab.x - 2} cy={84 + stab.y} rx={7} ry={11} /></g>}
      <path className="mi-rand" d={SCHALE} />
      <path className="mi-fuss" d="M66,110H134" />
    </svg>
  );
}

export default function MischenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<MischBrett>) {
  const id = useId(), spielt = !!onStand, zwei = brett.schuesseln === 2, [gewaehlt, setGewaehlt] = useState(0), t = useAblauf();
  useEffect(() => { if (stand.faecher.every((f) => !f.length)) setGewaehlt(0); }, [stand]);
  const ganz = brett.kruege.reduce((summe, [s, w]) => summe + s + w, 0), hoechstens = Math.max(...brett.kruege.map(([s, w]) => s + w));
  const setze = (neu: typeof stand) => { if (neu !== stand) onStand?.(neu); };
  /** in die gewählte Schüssel; liegt er schon dort, kommt er zurück */
  const tippe = (krug: number) => setze(fachVon(stand, krug) === gewaehlt ? ausFach(stand, krug) : insFach(stand, krug, gewaehlt));
  const { zug, greife, klick, stil } = useZiehen(spielt, ({ stueck, fach }) => { setze(fach === null ? ausFach(stand, stueck) : insFach(stand, stueck, fach)); if (fach !== null) setGewaehlt(fach); });
  useTasten(spielt, (taste) => {
    if (/^[1-9]$/.test(taste) && Number(taste) <= brett.kruege.length) { tippe(Number(taste) - 1); return true; }
    if (zwei && (taste === "ArrowLeft" || taste === "ArrowRight")) { setGewaehlt(taste === "ArrowLeft" ? 0 : 1); return true; }
    return false;
  });
  const rezept = brett.rezept, n = brett.kruege.length, grund = anteil(rezept ?? mischung(brett, brett.kruege.map((_, k) => k)));
  return (
    <div className={"knb knb-mischen" + (zwei ? " zwei" : "")}>
      <div className="mi-tisch">
        {stand.faecher.map((f, i) => {
          const menge = mischung(brett, f), name = `${zwei ? `Schüssel ${SEITE[i]}` : "Schüssel"}: ${f.length ? text(menge) : "leer"}`;
          const inhalt = <><Schuessel menge={menge} ganz={zwei ? Math.ceil(ganz * 0.8) : ganz} grund={grund} t={f.length ? t : null} /><span className="mi-menge">{f.length ? <><b>{menge[0]}</b> Sirup, <b>{menge[1]}</b> Wasser</> : <span className="mi-leer">leer</span>}</span></>;
          const klasse = "mi-platz" + (zwei && spielt && i === gewaehlt ? " gewaehlt" : "") + (zug?.fach === i ? " ziel" : "");
          return zwei && spielt
            ? <button key={i} type="button" className={klasse} data-fach={i} data-keep-enter aria-pressed={i === gewaehlt} aria-label={name} onClick={() => setGewaehlt(i)}>{inhalt}</button>
            : <div key={i} className={klasse} data-fach={i} role="img" aria-label={name}>{inhalt}</div>;
        })}
        {rezept && (
          <div className="mi-rezept" role="img" aria-label={`Rezept: auf ${rezept[0]} Sirup kommen ${rezept[1]} Wasser`}>
            <svg viewBox="0 0 60 84" aria-hidden="true">
              <Muster id={id} form="M8,6H52L47,78H13Z" />
              <g clipPath={`url(#${id}-form)`}><Schichten menge={rezept} x={0} b={60} boden={78} h={60 / (rezept[0] + rezept[1])} muster={id} />{t !== null && <rect className="mi-misch" x={0} y={18} width={60} height={60} style={{ opacity: teil(t, 0.35, 0.9), "--sirup": farbe(rezept, grund) } as CSSProperties} />}</g>
              <path className="mi-rand" d="M8,6L13,78H47L52,6" />
            </svg>
            <span>Rezept</span>
          </div>
        )}
      </div>
      <div className="mi-regal" role="group" aria-label="Krüge" style={{ "--je": n > 5 ? Math.ceil(n / 2) : n, "--alle": n } as CSSProperties}>
        {brett.kruege.map((menge, k) => {
          const in_ = fachVon(stand, k), leer = in_ >= 0, name = `Krug ${k + 1}: ${text(menge)}${leer ? `, ausgekippt${zwei ? ` ${SEITE[in_]}` : ""}` : ""}`;
          const inhalt = <><Krug menge={menge} leer={leer} hoechstens={hoechstens} /><span className="mi-zeile"><b>{menge[0]}</b> Sirup</span><span className="mi-zeile"><b>{menge[1]}</b> Wasser</span>{leer && zwei && <span className={`mi-seite s${in_}`}>{SEITE[in_]}</span>}</>;
          const klasse = "mi-karte" + (leer ? " leer" : "");
          return spielt
            ? <button key={k} type="button" className={klasse} data-keep-enter aria-pressed={leer} aria-label={name} style={stil(k)} onClick={klick(() => tippe(k))} {...greife(k)}>{inhalt}</button>
            : <div key={k} className={klasse} role="img" aria-label={name} style={imSpiel ? undefined : { pointerEvents: "none" }}>{inhalt}</div>;
        })}
      </div>
    </div>
  );
}
