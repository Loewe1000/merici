// Zahlen einer Rechenreihe als Säulen über und unter der Null, die Zahl am Ende jeder Säule. Dazu die Marke des Computers und auf Wunsch eine Decke.
// Säulen über den Rand hinaus sind abgeschnitten gezeichnet. Nach dem Lösen baut sich die Reihe noch einmal auf.
import { gelegt, rechenlauf } from "../../content/knobel/bild-rechenreihe";
import { alsZahl, bruchText } from "../../content/knobel/bruch";
import type { KartenBildProps } from "./ansichten";
import { teil, useAblauf, useLage } from "./lage";
import "./rechenreihe.css";

const text = (n: number) => String(n).replace("-", "−");
export default function SaeulenketteBild({ bild, b, h, ort, v }: KartenBildProps<"saeulenkette">) {
  const { ablauf } = useLage(), t = useAblauf(), n = v.plaetze, lauf = rechenlauf(bild.start, gelegt(v)), s = 1.08, x = (i: number) => (i === 0 ? 0.6 : 1.2 + (i - 0.5) * s), breit = 0.56;
  const oben = 0.5, unten = h - 0.42, nullY = oben + (bild.hoch / (bild.hoch - bild.tief)) * (unten - oben), y = (z: number) => Math.max(oben - 0.1, Math.min(unten + 0.06, oben + ((bild.hoch - z) / (bild.hoch - bild.tief)) * (unten - oben)));
  const spielt = ablauf?.status === "ok" && t !== null && t < 1, weit = spielt ? t * (lauf.length + 0.6) : 99, cy = y(bild.computer), fertig = lauf.length === n + 1, rechts = bild.decke === undefined, ende = rechts ? b - 1.15 : b;
  return (
    <svg className="knb-kbild kb-saeulenkette" style={ort} viewBox={`0 0 ${b} ${h}`} role="img" aria-label={`Zahlen: ${lauf.map((z) => bruchText(z)).join(", ")}. Der Computer landet bei ${text(bild.computer)}.${bild.decke === undefined ? "" : ` Höchstens ${bild.decke}.`}`}>
      {bild.decke !== undefined && <g className="decke"><rect x={0} y={y(bild.decke) - 0.16} width={b} height={0.16} /><path d={`M0,${y(bild.decke)}H${b}`} /><Schrift x={0.08} y={y(bild.decke) - 0.32} g={0.25} klasse="links">{`höchstens ${bild.decke}`}</Schrift></g>}
      <g className="computer"><path d={`M0,${cy}H${ende}`} />{rechts ? <><Schrift x={ende + 0.06} y={cy - 0.15} g={0.24} klasse="links">Computer</Schrift><Schrift x={ende + 0.06} y={cy + 0.17} g={0.34} klasse="links zahl">{text(bild.computer)}</Schrift></> : <Schrift x={0.08} y={cy + (cy > h - 0.45 ? -0.17 : 0.19)} g={0.25} klasse="links">{`Computer ${text(bild.computer)}`}</Schrift>}</g>
      {lauf.map((z, i) => {
        const w = alsZahl(z), auf = teil(weit, i * 1, i * 1 + 0.9), q = nullY + (y(w) - nullY) * auf, hoch = Math.min(q, nullY), lang = Math.abs(q - nullY), ueber = w > bild.hoch || w < bild.tief, verboten = bild.decke !== undefined && w > bild.decke;
        const ty = w > 0 ? Math.max(0.17, q - 0.2) : w < 0 ? Math.min(h - 0.17, q + 0.21) : nullY - 0.2, letzte = i === n && fertig;
        return (
          <g key={i} className={"saeule" + (w < 0 ? " minus" : " plus") + (verboten ? " verboten" : "") + (letzte ? " ende" : "") + (i === 0 ? " start" : "")}>
            <rect x={x(i) - breit / 2} y={hoch} width={breit} height={Math.max(0.02, lang)} rx={0.05} />
            {ueber && auf === 1 && <path className="bruchlinie" d={`M${x(i) - breit / 2 - 0.06},${q + (w > 0 ? 0.34 : -0.26)}l.17,-.1 .17,.1 .17,-.1 .17,.1`} />}
            {auf > 0 && <Schrift x={x(i)} y={ty} g={bruchText(z).length > 4 ? 0.31 : 0.36} klasse="wert">{bruchText(z)}</Schrift>}
          </g>
        );
      })}
      <path className="null" d={`M0,${nullY}H${ende}`} />
      {rechts && Math.abs(cy - nullY) > 0.55 && <Schrift x={ende + 0.06} y={nullY} g={0.28} klasse="links zahl">0</Schrift>}
    </svg>
  );
}
const Schrift = ({ x, y, g, klasse, children }: { x: number; y: number; g: number; klasse?: string; children: string }) => <g transform={`translate(${x} ${y}) scale(.01)`}><text className={klasse} fontSize={g * 100}>{children}</text></g>;
