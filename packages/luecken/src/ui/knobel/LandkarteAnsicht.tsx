// Ansicht der Brettart „landkarte“: große und kleine Karte sind dieselbe Zeichnung. Nadel antippen oder ziehen bzw. (steckt die Nadel schon) die kleine
// Karte ziehen, drehen und wenden. Nach „Prüfen“ zeigt ein Ring, welcher Ort auf der kleinen Karte unter der Nadel liegt. Gelöst: Auf der kleinen Karte
// erscheint eine noch kleinere und darauf wieder eine, alle ziehen sich um die Nadel zusammen.
import { useRef, type KeyboardEvent } from "react";
import { FlipHorizontal2, RotateCcw } from "lucide-react";
import { gleicherPunkt, type Punkt } from "../../content/knobel";
import { ablesen, aufKarte, ecken, gedreht, gewendet, hinaus, karteVon, lageText, matrix, nadelVon, type KleineKarte, type LandkarteBrett, type LandkarteStand, type OrtArt } from "../../content/knobel/art-landkarte";
import { alsPunkte, Ebene } from "./Ebene";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { Ort } from "./PunkteTeile";
import { Achsen } from "./SetzenBilder";
import type { BrettProps } from "./typen";
import "./landkarte.css";

const RAND = 0.74, GR = 1.42;
const BILD = { Turm: "turm", Mühle: "muehle", Brunnen: "brunnen", Eiche: "eiche" } as const;
const Zeichen = ({ art }: { art: OrtArt }) => (art === "Haus" || art === "Zelt" ? (
  <g className="knb-ort"><circle className="platz" r={0.44} />{art === "Haus" ? <><path className="hauswand" d="M-.2 .3V-.02H.2V.3Z" /><path className="dach" d="M-.29 .01L0 -.28L.29 .01Z" /><path className="holz" d="M-.055 .3V.1H.055V.3Z" /><path className="wasser" d="M-.155 .07h.075v.08h-.075zM.085 .07h.075v.08h-.075z" /></> : <><path className="plane" d="M-.33 .27L0 -.27L.33 .27Z" /><path className="eingang" d="M-.12 .27L0 -.05L.12 .27Z" /><path className="stange" d="M0 -.27V-.35" /></>}</g>
) : <Ort bild={BILD[art]} />);

/** weicher Weg durch Punkte */
const kurve = (p: readonly Punkt[]) => p.map(([x, y], i) => { if (!i) return `M${x} ${-y}`; const [a, b] = p[i - 1], q = i % 2 ? 0.55 : -0.55; return `Q${(a + x) / 2 + q} ${-(b + y) / 2 - q * 0.6} ${x} ${-y}`; }).join("");
/** ganze Karte in Kästchen, y nach unten */
function Inhalt({ brett }: { brett: LandkarteBrett }) {
  const { breit: B, hoch: H, orte, bach } = brett, bei = (a: OrtArt) => orte.find((o) => o.art === a)!.bei, unten = B - bach;
  return (
    <>
      <rect className="land" x={0} y={-H} width={B} height={H} />
      <path className="bach" d={`M${bach} ${-H}C${bach - 1.6} ${-H * 0.66} ${unten + 1.6} ${-H * 0.34} ${unten} 0`} />
      <path className="weg" d={kurve([bei("Haus"), bei("Mühle"), bei("Zelt")])} />
      <path className="gitter" d={Array.from({ length: B - 1 }, (_, i) => `M${i + 1} 0V${-H}`).join("") + Array.from({ length: H - 1 }, (_, i) => `M0 ${-i - 1}H${B}`).join("")} />
      {orte.map((o) => <g key={o.art} transform={`translate(${o.bei[0]} ${-o.bei[1]}) scale(${GR})`}><Zeichen art={o.art} /></g>)}
      <rect className="rahmen" x={0} y={-H} width={B} height={H} />
    </>
  );
}
/** kleine Karte als SVG-Transformation der großen */
const lege = (b: LandkarteBrett, k: KleineKarte) => { const [a, c, d, e] = matrix(k.lage, b.faktor), [x, y] = hinaus(b, k, [0, 0]); return `matrix(${a} ${-d} ${-c} ${e} ${x} ${-y})`; };

export default function LandkarteAnsicht({ brett, stand, onStand }: BrettProps<LandkarteBrett>) {
  const { breit, hoch, orte, frei = [] } = brett, spielt = !!onStand, t = useAblauf(), { ablauf, geprueft } = useLage(), legt = !!brett.nadel, karte = karteVon(brett, stand), nadel = nadelVon(brett, stand), [hinweis, sag] = useHinweis(JSON.stringify(stand));
  const zug = useRef<{ mitte: Punkt | null; von: Punkt; gemeldet: boolean } | null>(null), ok = ablauf?.status === "ok" && t !== null;
  const gib = (neu: Partial<LandkarteStand>, mit = false) => onStand?.({ ...stand, ...neu }, mit);
  const schiebe = (mitte: Punkt, mit = false) => { const m: Punkt = [Math.max(0, Math.min(breit, mitte[0])), Math.max(0, Math.min(hoch, mitte[1]))]; if (gleicherPunkt(m, karte.mitte)) return false; gib({ karte: { ...karte, mitte: m } }, mit); return true; };
  const drin = (p: Punkt) => aufKarte(brett, ablesen(brett, karte, p));
  const tippe = (p: Punkt) => { if (!legt) { if (!gleicherPunkt(p, nadel)) gib({ nadel: p }); } else if (drin(p)) sag("Zieh die kleine Karte an ihren Platz."); else schiebe(p); };
  const ziehe = (von: Punkt, nach: Punkt, fertig: boolean) => {
    const z = zug.current ?? { mitte: legt && drin(von) ? karte.mitte : null, von, gemeldet: false };
    zug.current = fertig ? null : z;
    if (!legt) { if (!gleicherPunkt(nach, nadel)) { gib({ nadel: nach }, z.gemeldet); z.gemeldet = true; } return; }
    if (z.mitte && schiebe([z.mitte[0] + nach[0] - von[0], z.mitte[1] + nach[1] - von[1]], z.gemeldet)) z.gemeldet = true;
  };
  const taste = (e: KeyboardEvent) => {
    const r = ({ ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, 0.5], ArrowDown: [0, -0.5] } as Record<string, Punkt>)[e.key];
    if (!legt || !spielt || !r || (e.target as Element).closest("button")) return;
    e.preventDefault(); e.stopPropagation(); schiebe([karte.mitte[0] + r[0], karte.mitte[1] + r[1]]);
  };
  // was der letzte geprüfte Versuch ergab: Ort auf der großen und Ort auf der kleinen Karte
  const alt = t === null && geprueft?.art === "landkarte" ? (geprueft as LandkarteStand) : null, vom = t !== null ? stand : alt, p = vom && nadelVon(brett, vom), q = p && ablesen(brett, karteVon(brett, vom!), p), paar = p && q && aufKarte(brett, q) && !gleicherPunkt(p, q) ? [p, q] : null;
  const weit = t === null ? 1 : teil(t, 0.15, 0.6), tiefe = ok ? 5 * t! : 0, trafo = lege(brett, karte);
  const kleinere = (n: number): React.ReactNode => (n > 5 || tiefe < n - 1 ? null : <g transform={trafo} opacity={Math.min(1, tiefe - n + 1)}><rect className="saum" x={-0.18} y={-hoch - 0.18} width={breit + 0.36} height={hoch + 0.36} /><Inhalt brett={brett} />{kleinere(n + 1)}</g>);
  const [ea, eb, ec, ed] = ecken(brett, karte);
  return (
    <div className="knb-landkartenfeld" onKeyDownCapture={taste}>
      <MitFuss
        klasse={"knb-landkarte" + (legt ? " legt" : "")} spielt={spielt} hinweis={hinweis}
        mehr={legt ? <>
          <button type="button" className="knb-wahl" onClick={() => gib({ karte: { ...karte, lage: gedreht(karte.lage) } })} data-keep-enter><RotateCcw size={20} aria-hidden="true" />Drehen</button>
          <button type="button" className="knb-wahl" onClick={() => gib({ karte: { ...karte, lage: gewendet(karte.lage) } })} data-keep-enter><FlipHorizontal2 size={20} aria-hidden="true" />Wenden</button>
        </> : <p className="knb-noch">{paar ? "Der Ort von der kleinen Karte liegt auf der großen beim Ring." : nadel ? "Du kannst die Nadel auch ziehen." : "Tippe an, wo du einstichst."}</p>}
        feld={
          <Ebene
            flaeche={{ xMin: 0, xMax: breit, yMin: 0, yMax: hoch, rand: RAND }} erlaubt={{ gitter: 0.5 }} spielt={spielt} fuss={FUSS}
            name={`Landkarte mit ${orte.map((o) => `${o.art} bei ${o.bei.join(" | ")}`).join(", ")}. Die kleine Karte liegt ${lageText(karte.lage)}, Mitte ${karte.mitte.join(" | ")}. Nadel: ${nadel?.join(" | ") ?? "noch keine"}.${legt ? " Pfeiltasten verschieben die kleine Karte." : ""}`}
            onTipp={tippe} onAufziehen={ziehe}
          >
            {({ px }) => {
              const s = Math.max(1, px / 40) / px;
              return (
                <>
                  <Inhalt brett={brett} />
                  <Achsen xMax={breit} yMax={hoch} px={px} />
                  <polygon className="schatten" points={alsPunkte([ea, eb, ec, ed])} transform={`translate(${3.5 / px} ${4.5 / px})`} strokeWidth={5 / px} />
                  <g className="klein">
                    <g transform={trafo}><rect className="saum" x={-0.18} y={-hoch - 0.18} width={breit + 0.36} height={hoch + 0.36} /><Inhalt brett={brett} />{ok && kleinere(2)}</g>
                  </g>
                  {frei.map((i) => <circle key={i} className="muss" cx={orte[i].bei[0]} cy={-orte[i].bei[1]} r={0.74} strokeWidth={3.4 / px} strokeDasharray={`${7 / px} ${4 / px}`} />)}
                  {paar && (
                    <g className={"befund" + (alt ? " alt" : "")}>
                      <line x1={paar[0][0]} y1={-paar[0][1]} x2={paar[0][0] + (paar[1][0] - paar[0][0]) * weit} y2={-paar[0][1] - (paar[1][1] - paar[0][1]) * weit} strokeWidth={2.6 / px} strokeDasharray={`${6 / px} ${5 / px}`} />
                      {alt && !gleicherPunkt(paar[0], nadel) && <circle className="stich" cx={paar[0][0]} cy={-paar[0][1]} r={4 / px} />}
                      {weit >= 1 && <circle className="ring" cx={paar[1][0]} cy={-paar[1][1]} r={9 * s} strokeWidth={3.4 / px} />}
                    </g>
                  )}
                  {nadel && <g className="nadel" transform={`translate(${nadel[0]} ${-nadel[1]}) scale(${s}) translate(0 ${t !== null && t < 0.15 ? -5 * Math.sin((t / 0.15) * Math.PI) : 0})`}><circle className="spitze" r={2.4} /><path className="hell" d="M0 0L7-19" /><path d="M0 0L7-19" /><circle className="knauf" cx={8.6} cy={-23.5} r={6.2} /><circle className="glanz" cx={6.8} cy={-25.5} r={1.8} /></g>}
                </>
              );
            }}
          </Ebene>
        }
      />
    </div>
  );
}
