// Zeitung mit Meldungen. Nach „Prüfen“ steht bei jeder, was mit den eigenen Namen wirklich gilt (blass, sobald sich etwas ändert). Ist das Rätsel gelöst, fliegt zu jeder erfundenen Meldung eine Ente und streicht sie durch.
import { versuch } from "../../content/knobel";
import { falsche, hoehen, istText, vergleichText } from "../../content/knobel/bild-ente";
import type { KartenBildProps } from "./ansichten";
import { useAblauf, useLage } from "./lage";
import "./ente.css";

export default function EntenblattBild({ bild, b, h, ort, v, brett }: KartenBildProps<"entenblatt">) {
  const { ablauf, geprueft, geloest, alt } = useLage(), t = useAblauf(), enten = ablauf?.status === "ok" && t !== null ? falsche(v, bild.meldungen, bild.saeulen) : [], kopf = 0.5, zeile = (h - kopf - 0.1) / bild.meldungen.length, daneben = b > 6, g = Math.min(0.33, zeile * 0.62, (b - 0.75) / 13.2);
  // eigener Versuch: erscheint Meldung für Meldung
  const mein = geloest || ablauf?.status === "ok" ? null : t !== null ? hoehen(v, bild.saeulen) : geprueft && hoehen(versuch(brett, geprueft), bild.saeulen), schon = t === null || t >= 0.92 ? bild.meldungen.length : Math.floor((t / 0.92) * bild.meldungen.length);
  const gilt = (i: number) => { const m = bild.meldungen[i], x = mein?.get(m[0]), y = mein?.get(m[1]); return x && y && i < schon ? istText(m, x, y).replace(" %", "\u202f%") : null; };
  // eine Ente nach der anderen, jede fliegt eine Zeile entlang
  const flug = (i: number) => { const k = enten.indexOf(i), je = 0.9 / Math.max(1, enten.length); return k < 0 ? -1 : Math.max(0, Math.min(1, ((t ?? 0) - 0.05 - k * je) / je)); };
  return (
    <svg className="knb-kbild kb-entenblatt" style={ort} viewBox={`0 0 ${b} ${h}`} role="img" aria-label={`Meldungen: ${bild.meldungen.map((m, i) => `${m[0]}, ${vergleichText(m)}${enten.includes(i) && t === 1 ? " (erfunden)" : gilt(i) ? ` (bei dir ${gilt(i)})` : ""}`).join(". ")}`}>
      <path className="blatt" d={`M.02,.02H${b - 0.02}V${h - 0.02}H.02Z`} />
      <path className="kopf" d={`M.18,${kopf - 0.06}H${b - 0.18}M.18,${kopf - 0.01}H${b - 0.18}`} />
      <Schrift x={b / 2} y={0.25} g={0.27} klasse="titel">Die Zeitung meldet</Schrift>
      {daneben && mein && <g className={alt ? "mein alt" : "mein"} transform={`translate(${b - 0.2} .27) scale(.01)`}><text fontSize={24}>bei dir</text></g>}
      {bild.meldungen.map((m, i) => {
        const y = kopf + (i + (daneben ? 0.5 : 0.32)) * zeile + 0.03, f = flug(i), bis = b - 0.5, x = 0.1 + (bis - 0.1) * f;
        return (
          <g key={i} className={f >= 1 ? "falsch" : undefined}>
            <g transform={`translate(.24 ${y}) scale(.01)`}><text className="links" fontSize={g * 100}><tspan className="name">{m[0]}:</tspan><tspan>{` ${vergleichText(m).replace(" %", "\u202f%")}`}</tspan></text></g>
            {gilt(i) && (daneben
              ? <g className={alt ? "mein alt" : "mein"} transform={`translate(${b - 0.2} ${y}) scale(.01)`}><text fontSize={g * 92}>{gilt(i)}</text></g>
              : <g className={alt ? "mein unten alt" : "mein unten"} transform={`translate(.5 ${y + zeile * 0.43}) scale(.01)`}><text fontSize={g * 88}>bei dir {gilt(i)}</text></g>)}
            {f > 0 && <path className="strich" d={`M.2,${y}H${Math.max(0.2, x - 0.3)}`} />}
            {f > 0 && <g transform={`translate(${x} ${y - (f < 1 ? 0.06 + 0.07 * Math.sin(f * 26) : 0.02)}) scale(${Math.min(0.62, zeile * 1.12)})`}><Ente schlag={f < 1 ? Math.sin(f * 40) : -0.6} /></g>}
          </g>
        );
      })}
    </svg>
  );
}
/** Ente von der Seite, etwa 1 breit, Blick nach rechts; schlag = Stellung des Flügels von −1 bis 1 */
const Ente = ({ schlag }: { schlag: number }) => (
  <g className="ente">
    <path className="rumpf" d="M-.5,-.12C-.42,-.02 -.32,-.02 -.2,-.05C-.05,-.09 .08,-.04 .12,-.14C.07,-.3 .16,-.44 .29,-.43C.42,-.42 .47,-.3 .42,-.2C.38,-.1 .36,-.06 .36,.04C.36,.22 .18,.3 -.06,.3C-.32,.3 -.46,.16 -.5,-.12Z" />
    <path className="schnabel" d="M.43,-.32L.6,-.25L.43,-.21Z" />
    <circle className="auge" cx={0.32} cy={-0.3} r={0.032} />
    <path className="fluegel" transform={`rotate(${schlag * 34} .08 .06)`} d="M.1,.04C.02,-.06 -.2,-.06 -.36,.02C-.26,.2 -.02,.22 .1,.04Z" />
  </g>
);
const Schrift = ({ x, y, g, klasse, children }: { x: number; y: number; g: number; klasse?: string; children: string }) => <g transform={`translate(${x} ${y}) scale(.01)`}><text className={klasse} fontSize={g * 100}>{children}</text></g>;
