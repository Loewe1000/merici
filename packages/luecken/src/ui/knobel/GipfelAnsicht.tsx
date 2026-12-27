// Ansicht der Brettart „gipfel“: Der Graph wächst mit jeder Karte, Hoch- und Tiefpunkte sind markiert, darunter steht der Term. Nach „Prüfen“ entsteht der
// Graph noch einmal Karte für Karte aus y = x; „hoch 2“ klappt dabei erst nach oben, was unter der x-Achse liegt. Auf jeden Gipfel kommt am Ende eine Fahne.
import { useId } from "react";
import { anwenden, extrema, gerundet, karteTex, termTexVon, wertVon, type GipfelBrett, type GipfelStand } from "../../content/knobel/art-gipfel";
import { MathView } from "../content/MathView";
import { useGleiten } from "./gleiten";
import { em, useKartenreihe } from "./kartenreihe";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./gipfel.css";

const WEIT = 366, HOCH = 200, TERM = 40, VIELE = 300;
/** Fenster [halbe Breite, unten, oben], so gewählt, dass alle Hoch- und Tiefpunkte zu sehen sind */
function fenster(reihe: readonly string[]): [number, number, number] {
  const p = extrema(reihe).filter((q) => Math.abs(q.y) < 1e9), ys = p.map((q) => q.y), breit = Math.min(8, Math.max(4, ...p.map((q) => Math.abs(q.x) + 1.1)));
  if (!p.length) return [breit, -3.4, 3.4];
  const lo = Math.min(...ys, 0), hi = Math.max(...ys, 0), fehlt = Math.max(0, (p.length === 1 ? 4.4 : 1) - (hi - lo)), offen = p.length === 1 && !p[0].hoch, zu = p.length === 1 && p[0].hoch;
  const h = hi - lo + fehlt;
  return [breit, lo - h * (zu ? 0.7 : 0.16), hi + h * (offen ? 0.8 : 0.34)];
}
const schritt = (h: number) => { const roh = h / 3.4, z = 10 ** Math.floor(Math.log10(roh)), m = roh / z; return z * (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10); };

export default function GipfelAnsicht({ brett, stand, onStand }: BrettProps<GipfelBrett>) {
  const { karten, hoehen } = brett, folge = stand.faecher[0], reihe = folge.map((k) => karten[k]), n = reihe.length, t = useAblauf(), kappe = useId(), laeuft = t !== null && t < 1;
  // ---- Ablauf: Karte nr wirkt gerade, u = wie weit ----
  const weg = laeuft ? Math.min(n - 1e-6, (t! / 0.84) * n) : n, nr = laeuft ? Math.floor(weg) : n, u = laeuft ? weg - nr : 0, jetzt = reihe.slice(0, nr), karte = laeuft ? reihe[nr] : undefined, quadrat = karte === "hoch 2";
  const f0 = fenster(jetzt), f1 = karte ? fenster(reihe.slice(0, nr + 1)) : f0, s = teil(u, quadrat ? 0.45 : 0.05, 0.95), ziel = f0.map((a, i) => a + (f1[i] - a) * s), weich = useGleiten(f0, laeuft ? 0 : 0.35), [halb, unten, oben] = laeuft ? ziel : weich;
  const X = (x: number) => WEIT / 2 + (x / halb) * (WEIT / 2 - 4), Y = (y: number) => HOCH - 4 - ((y - unten) / (oben - unten)) * (HOCH - 8), grenze = (y: number) => Math.max(-300, Math.min(HOCH + 300, Y(y)));
  const wert = (x: number) => {
    const y = wertVon(jetzt, x);
    if (!karte) return y;
    if (!quadrat) return y + (anwenden(karte, y) - y) * s;
    const auf = y < 0 ? y * (1 - 2 * teil(u, 0.05, 0.45)) : y;
    return auf + (y * y - auf) * s;
  };
  const kurve = Array.from({ length: VIELE + 1 }, (_, i) => -halb + (2 * halb * i) / VIELE).concat(laeuft ? [] : extrema(jetzt).map((p) => p.x)).sort((a, b) => a - b).map((x, i) => { const y = wert(x); return `${i ? "L" : "M"}${X(x).toFixed(1)},${grenze(Number.isFinite(y) ? y : 1e300).toFixed(1)}`; }).join("");
  const punkte = laeuft ? [] : extrema(reihe), gipfel = punkte.filter((p) => p.hoch), fertig = t === 1, teilung = schritt(oben - unten), zahl = (y: number) => String(Number(y.toPrecision(6))).replace("-", "−").replace(".", ",");
  const leiste = useKartenreihe({
    folge, karten: karten.length, plaetze: karten.length, onFolge: onStand && ((neu) => onStand({ art: "gipfel", faecher: [neu] } satisfies GipfelStand)),
    bild: (k) => <MathView tex={karteTex(karten[k])} inline big />, name: (k) => karten[k].replace("·", "mal").replace(":", "geteilt durch").replace(/−/g, "minus").replace("+", "plus"),
  });
  const tex = termTexVon(laeuft ? reihe.slice(0, nr + (u > 0.5 ? 1 : 0)) : reihe), lang = tex.replace(/\\left|\\right|\\tfrac|\\cdot|[{}^ ]/g, "").length;
  return (
    <div className={"knb knb-gipfel" + (karten.length > 6 ? " sieben" : "")} style={masse(WEIT / 40, (HOCH + TERM + 46 + 10 + 46) / 40)}>
      <svg className="knb-svg" viewBox={`0 0 ${WEIT} ${HOCH}`} style={{ width: em(WEIT), height: em(HOCH) }} role="img" aria-label={`Graph mit ${gipfel.length} Gipfeln und ${punkte.length - gipfel.length} Tiefpunkten.`}>
        <rect className="grund" x={1} y={1} width={WEIT - 2} height={HOCH - 2} rx={12} />
        <clipPath id={kappe}><rect x={2} y={2} width={WEIT - 4} height={HOCH - 4} rx={11} /></clipPath>
        <g clipPath={`url(#${kappe})`}>
          <g className="gitter">
            {Array.from({ length: 2 * Math.ceil(halb) + 1 }, (_, i) => i - Math.ceil(halb)).map((x) => <path key={x} d={`M${X(x)},0V${HOCH}`} />)}
            {Array.from({ length: 12 }, (_, i) => (Math.ceil(unten / teilung) + i) * teilung).filter((y) => y < oben).map((y) => <path key={zahl(y)} d={`M0,${Y(y)}H${WEIT}`} />)}
          </g>
          <path className="achse" d={`M0,${Y(0)}H${WEIT}M${X(0)},0V${HOCH}`} />
          {Array.from({ length: 2 * Math.ceil(halb) + 1 }, (_, i) => i - Math.ceil(halb)).map((x) => x !== 0 && Math.abs(x) < halb - 0.2 && <text key={x} className="zahl" x={X(x)} y={Math.min(HOCH - 10, Math.max(12, Y(0) + 11))}>{zahl(x)}</text>)}
          {Array.from({ length: 12 }, (_, i) => (Math.ceil(unten / teilung) + i) * teilung).filter((y) => y < oben && Math.abs(y) > teilung / 2 && Y(y) > 10 && Y(y) < HOCH - 8).map((y) => <text key={zahl(y)} className="zahl hoch" x={30} y={Y(y)}>{zahl(y)}</text>)}
          <path className="kurve" d={kurve} />
          {punkte.map((p) => (p.hoch
            ? <g key={p.x} className="gipfel" transform={`translate(${X(p.x)} ${grenze(p.y)})`}><path className="fahne" d={fertig ? "M0,0V-31M0,-31L17,-25L0,-19Z" : "M0,-3L-6,-13H6Z"} /><circle r={3.6} />{hoehen && <text y={fertig ? -39 : -22}>{gerundet(p.y)}</text>}</g>
            : <circle key={p.x} className="tal" cx={X(p.x)} cy={grenze(p.y)} r={3.6} />))}
        </g>
      </svg>
      <div className="gpf-zeile" style={{ height: em(TERM), width: em(WEIT) }}>
        <span className="gpf-term" style={{ fontSize: em(Math.min(tex.includes("e^{") && lang > 9 ? 14.5 : tex.split("\\left(").length > 3 ? 14 : 17, 440 / Math.max(18, lang))) }}><MathView tex={`f(x) = ${tex}`} inline big /></span>
        <span className="gpf-zahl">Gipfel: <b>{laeuft ? "" : gipfel.length}</b></span>
      </div>
      {leiste.reihe({ klasse: (_, i) => (laeuft && i === nr ? "jetzt" : "") })}
      {leiste.vorrat(karten.length)}
    </div>
  );
}
