// Form „zeigeruhr“ des Zahlenbretts: eigene Uhr mit Zahlen, Zeiger ziehen oder − und +. Daneben auf Wunsch die gefundene Uhr ohne Zahlen: Antippen
// dreht sie um einen großen Strich (nur Ansicht). Nach „Prüfen“ dreht sich ihr Zeigerpaar als Schatten über die eigene Uhr.
import { useRef, useState, type PointerEvent } from "react";
import { Minus, Plus, RotateCw } from "lucide-react";
import { type StandVon, type ZahlenBrett } from "../../content/knobel";
import { drehung, gradText, zeigerVon, zeitText, zeitVon, zwischenwinkel } from "../../content/knobel/form-zeigeruhr";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { Halteknopf, useFeldwahl, Zettel } from "./ZahlenPult";
import "./zeigeruhr.css";

const punkt = (r: number, halbe: number): string => { const w = (halbe * Math.PI) / 360; return `${(r * Math.sin(w)).toFixed(2)} ${(-r * Math.cos(w)).toFixed(2)}`; };
const Zeiger = ({ r, halbe, klasse }: { r: number; halbe: number; klasse: string }) => <path className={`zeiger ${klasse}`} d={`M${punkt(-r * 0.12, halbe)}L${punkt(r, halbe)}`} strokeWidth={klasse.includes("stunde") ? 7 : 5} />;

/** Uhr mit Radius 100 um (0, 0) */
function Zifferblatt({ zahlen, gedreht = 0 }: { zahlen: boolean; gedreht?: number }) {
  return (
    <>
      <circle className="blatt" r={98} />
      <g transform={`rotate(${gedreht})`}>{Array.from({ length: 60 }, (_, i) => <path key={i} className={i % 5 ? "klein" : "gross"} d={`M${punkt(94, i * 12)}L${punkt(i % 5 ? 88 : 80, i * 12)}`} />)}</g>
      {zahlen && Array.from({ length: 12 }, (_, i) => { const [x, y] = punkt(67, (i + 1) * 60).split(" ").map(Number); return <text key={i} x={x} y={y} fontSize={17} textAnchor="middle" dominantBaseline="central">{i + 1}</text>; })}
    </>
  );
}

export default function ZeigeruhrAnsicht({ brett, stand, onStand, imSpiel, zettel }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), { ablauf } = useLage(), wahl = useFeldwahl(brett, stand, onStand), { gefunden, gleich, winkel } = brett.zeigeruhr!;
  const zeit = zeitVon(stand), [sw, mw] = zeigerVon(zeit), lang = 80, kurz = gleich ? 80 : 50, spielt = !!onStand;
  const [gedreht, setGedreht] = useState(0);
  const setze = (minuten: number, mit?: boolean) => { const m = ((minuten % 720) + 720) % 720; const neu: StandVon<ZahlenBrett> = { art: "zahlen", texte: [String(Math.floor(m / 60) || 12), String(m % 60)] }; if (neu.texte.join() !== stand.texte.join()) onStand?.(neu, mit); };
  const gesamt = (zeit.stunde % 12) * 60 + zeit.minute;
  // Ziehen: der Finger dreht den Zeiger, dem er am nächsten ist, um den Winkel, den er selbst zurücklegt
  const zug = useRef<{ w: number; rest: number; stunde: boolean; min: number; mit: boolean } | null>(null);
  const ort = (e: PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return { w: (Math.atan2(x, -y) * 360) / Math.PI, r: Math.hypot(x, y) / (r.width / 2) }; };
  const ab = (a: number, b: number) => ((((a - b) % 720) + 1080) % 720) - 360;
  const runter = (e: PointerEvent<SVGCircleElement>) => {
    if (!spielt || e.button !== 0) return;
    const p = ort(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    zug.current = { w: p.w, rest: 0, stunde: Math.abs(ab(p.w, sw)) < Math.abs(ab(p.w, mw)) && (gleich ? true : p.r < 0.66), min: gesamt, mit: false };
  };
  const bewegt = (e: PointerEvent<SVGCircleElement>) => {
    const z = zug.current;
    if (!z) return;
    const p = ort(e);
    z.rest += ab(p.w, z.w); z.w = p.w;
    const schritte = Math.trunc(z.rest / (z.stunde ? 60 : 12));
    if (!schritte) return;
    z.rest -= schritte * (z.stunde ? 60 : 12); z.min += schritte * (z.stunde ? 60 : 1);
    setze(z.min, z.mit); z.mit = true;
  };
  // Schatten der gefundenen Zeiger: dreht sich in großen Strichen weiter, bis er passt, sonst einmal ganz herum
  const passt = ablauf?.status === "ok", ziel = gefunden ? (passt ? (((sw - gefunden[0]) % 720) + 720) % 720 || 720 : 720) : 0, weit = t === null ? 0 : ziel * teil(t, 0.08, 0.85), schatten = gefunden && t !== null && (t < 0.98 || passt);
  const w = zwischenwinkel([sw, mw]), vonW = drehung([sw, mw]) <= 360 ? sw : mw, tipp = () => setGedreht((g) => g + 30);
  return (
    <div className={"knb knb-mitpult knb-zeigeruhr" + (gefunden ? " zwei" : " eine")}>
      <div className="knb-uhren">
        {gefunden && (
          <button type="button" className="knb-uhr gefunden" onClick={tipp} disabled={!spielt} aria-label={`Gefundene Uhr ohne Zahlen${gleich ? ", beide Zeiger gleich lang" : ""}. Vom ${gleich ? "einen" : "kleinen"} zum ${gleich ? "anderen" : "großen"} Zeiger sind es im Uhrzeigersinn ${gradText(drehung(gefunden))}. Antippen dreht sie.`} data-keep-enter>
            <svg viewBox="-104 -104 208 208" aria-hidden="true"><g className="dreht" style={{ transform: `rotate(${gedreht}deg)` }}><Zifferblatt zahlen={false} /><Zeiger r={kurz} halbe={gefunden[0]} klasse={gleich ? "" : "stunde"} /><Zeiger r={lang} halbe={gefunden[1]} klasse="" /><circle className="achse" r={6} /></g></svg>
            <span className="knb-uhrname">Gefundene Uhr{(spielt || imSpiel) && <RotateCw size={17} strokeWidth={2.4} aria-hidden="true" />}</span>
          </button>
        )}
        <div className="knb-uhr eigen">
          <svg viewBox="-104 -104 208 208" role="img" aria-label={`Deine Uhr zeigt ${zeitText(zeit)} Uhr`}>
            <Zifferblatt zahlen />
            {winkel && t !== null && <path className="bogen" opacity={teil(t, 0.1, 0.5)} d={w === 0 ? "" : `M0 0L${punkt(40, vonW)}A40 40 0 0 1 ${punkt(40, vonW + w * Math.max(0.02, teil(t, 0.1, 0.8)))}Z`} />}
            <g className="s"><Zeiger r={kurz} halbe={sw} klasse="stunde" /></g><g className="m"><Zeiger r={lang} halbe={mw} klasse="minute" /></g>
            {schatten && <g className="schatten" transform={`rotate(${weit / 2})`}><Zeiger r={kurz} halbe={gefunden[0]} klasse={gleich ? "" : "stunde"} /><Zeiger r={lang} halbe={gefunden[1]} klasse="" /></g>}
            <circle className="achse" r={6} />
            {/* Schild neben den Zahlen: im weiten Winkel, bei einem engen auf der freien Seite gegenüber */}
            {winkel && t !== null && t > 0.75 && <g transform={`translate(${punkt(w < 180 ? -31 : 31, vonW + w / 2)})`}><rect className="gradschild" x={-5 - gradText(w).length * 4.6} y={-12} width={10 + gradText(w).length * 9.2} height={24} rx={7} /><text y={1} fontSize={17} textAnchor="middle" dominantBaseline="central">{gradText(w)}</text></g>}
            {spielt && <circle className="greif" r={102} onPointerDown={runter} onPointerMove={bewegt} onPointerUp={() => { zug.current = null; }} onPointerCancel={() => { zug.current = null; }} />}
          </svg>
          {gefunden && <span className="knb-uhrname">Deine Uhr</span>}
        </div>
      </div>
      <div className="knb-zeitfelder">
        {brett.felder.map((f, i) => {
          const um = i ? 1 : 60, wert = i ? String(zeit.minute).padStart(2, "0") : String(zeit.stunde);
          return (
            <div key={i} className={"knb-zeitfeld " + (i ? "m" : "s")} role="group" aria-label={f.titel}>
              <span className="titel"><i />{f.titel}</span>
              <div className={"knb-stufen" + (spielt ? "" : imSpiel ? " aus" : " ohne")}>
                <Halteknopf name={`${f.titel} weniger`} aus={!spielt} tun={() => { wahl.waehle(i); setze(gesamt - um); }}><Minus size={20} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
                <b>{wert}</b>
                <Halteknopf name={`${f.titel} mehr`} aus={!spielt} tun={() => { wahl.waehle(i); setze(gesamt + um); }}><Plus size={20} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
              </div>
            </div>
          );
        })}
      </div>
      {zettel && <Zettel zettel={zettel} spalten={2} reihen={2} />}
    </div>
  );
}
