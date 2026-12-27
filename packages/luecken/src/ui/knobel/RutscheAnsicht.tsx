// Ansicht der Brettart „rutsche“: eine x-Achse, jede Karte ist eine Leiter bis zum Graphen und eine Rutsche auf der Tangente hinunter. Alle Rutschen sind
// gleich hoch gezeichnet, dafür ist der Graph in der Höhe gestreckt; die Landestellen stimmen genau. Nach „Prüfen“ wird die ganze Reihe gerutscht.
import { useId } from "react";
import { RUTSCHEN, stellen, stelleText, type RutscheBrett, type RutscheStand } from "../../content/knobel/art-rutsche";
import { MathView } from "../content/MathView";
import { useGleiten } from "./gleiten";
import { em, useKartenreihe } from "./kartenreihe";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./rutsche.css";

const WEIT = 366, HOCH = 196, BODEN = 158, H = 104;
export default function RutscheAnsicht({ brett, stand, onStand }: BrettProps<RutscheBrett>) {
  const { karten, start, namen } = brett, folge = stand.faecher[0], t = useAblauf(), kappe = useId(), zwei = start.length > 1, kurz = (i: number) => namen[i].slice(0, zwei && namen[0][0] === namen[1][0] ? 2 : 1);
  const laeufe = start.map((a) => stellen(brett, a, folge)), stopp = Math.min(...laeufe.map((l) => l.length - 1)), haengt = stopp < folge.length, zahl = (b: readonly number[]) => b[0] / b[1];
  const x = laeufe.map((l) => l.map(zahl)), ziele = brett.ziel.map(zahl);
  // ---- Ausschnitt: Start, Ziel, 0 und alle Landestellen, er wandert weich mit ----
  const alle = [0, ...start, ...ziele, ...x.flat()], von = Math.min(...alle) - 1.3, bis = Math.max(...alle) + 1.3, fehlt = Math.max(0, 11 - (bis - von)) / 2, [lo, hi] = useGleiten([von - fehlt, bis + fehlt], 0.35);
  const S = WEIT / (hi - lo), X = (a: number) => (a - lo) * S;
  // ---- Ablauf: je Karte erst die Leiter hoch, dann hinunter ----
  const schritte = stopp + (haengt ? 0.4 : 0), weg = t === null ? null : Math.min(1, t / 0.94) * schritte, nr = weg === null ? stopp : Math.min(stopp - (haengt ? 0 : 1), Math.floor(weg)), rest = weg === null ? 0 : weg - nr, fertig = t === null || t === 1;
  const vorn = fertig ? (haengt ? stopp : stopp - 1) : nr;
  const reihe = useKartenreihe({
    folge, karten: karten.length, plaetze: brett.plaetze, onFolge: onStand && ((neu) => onStand({ art: "rutsche", faecher: [neu] } satisfies RutscheStand)),
    bild: (k) => <MathView tex={RUTSCHEN[karten[k]].tex} inline big className={/^1/.test(karten[k]) ? "rts-bruch" : "rts-term"} />, name: (k) => karten[k].replace(/−/g, "minus ").replace("e^", "e hoch "),
  });
  const unter = zwei ? 40 : 23;
  const kind = (i: number) => {
    const da = x[i], a = da[Math.min(vorn, da.length - 1)] ?? da[0], b = da[vorn + 1];
    if (fertig || vorn < 0) return { x: da[da.length - 1], y: 0, dreh: 0, haltung: t === 1 && !haengt ? (Math.abs(da[da.length - 1] - ziele[i]) < 1e-9 ? "jubelt" : "steht") : "steht" };
    const hoch = teil(rest, 0, 0.36), ab = teil(rest, 0.4, 1);
    if (b === undefined) return { x: a, y: 0, dreh: 0, haltung: "steht" };
    return ab > 0 && ab < 1 ? { x: a + (b - a) * ab, y: H * (1 - ab), dreh: (Math.atan2(H, (b - a) * S) * 180) / Math.PI, haltung: "rutscht" } : { x: ab >= 1 ? b : a, y: ab >= 1 ? 0 : H * hoch, dreh: 0, haltung: hoch < 1 && hoch > 0 ? "klettert" : "steht" };
  };
  return (
    <div className={"knb knb-rutsche" + (zwei ? " zwei" : "")} style={masse(WEIT / 40, (HOCH + 8 + 46 + unter + 8 + 46) / 40)}>
      <svg className="knb-svg" viewBox={`0 0 ${WEIT} ${HOCH}`} style={{ width: em(WEIT), height: em(HOCH) }} role="img" aria-label={`x-Achse. ${namen.map((n, i) => `${n}: ${laeufe[i].map(stelleText).join(", ")}, Ziel ${stelleText(brett.ziel[i])}`).join(". ")}.`}>
        <rect className="grund" x={1} y={1} width={WEIT - 2} height={HOCH - 2} rx={12} />
        <clipPath id={kappe}><rect x={2} y={2} width={WEIT - 4} height={HOCH - 4} rx={11} /></clipPath>
        <g clipPath={`url(#${kappe})`}>
          <path className="hoehe" d={`M${X(0)},6V${BODEN}`} />
          {ziele.map((z, i) => <Kissen key={i} x={X(z)} nr={i} text={zwei ? kurz(i) : ""} weg={zwei ? Math.sign(z - ziele[1 - i]) * Math.max(0, 19 - Math.abs(X(z) - X(ziele[1 - i])) / 2) : 0} />)}
          <path className="achse" d={`M0,${BODEN}H${WEIT}`} />
          {Array.from({ length: Math.ceil(hi - lo) + 1 }, (_, i) => Math.ceil(lo) + i).map((n) => <g key={n} className="strich"><path d={`M${X(n)},${BODEN - 3}v6`} />{n % (S > 23 ? 1 : S > 13.5 ? 2 : S > 6 ? 5 : 10) === 0 && X(n) > 9 && X(n) < WEIT - 9 && <text x={X(n)} y={BODEN + 15}>{String(n).replace("-", "−")}</text>}</g>)}
          {folge.slice(0, Math.min(stopp, vorn + 1)).map((_, i) => i !== vorn && x.map((l, p) => <Bahn key={`${i}-${p}`} a={X(l[i])} b={X(l[i + 1])} nr={p} alt />))}
          {vorn >= 0 && vorn < stopp && x.map((l, p) => <g key={p}>{p === 0 || zwei ? <path className={`graph k${p}`} d={graph(karten[folge[vorn]], l[vorn], lo, hi, X)} /> : null}<Bahn a={X(l[vorn])} b={X(l[vorn + 1])} nr={p} /></g>)}
          {haengt && vorn === stopp && x.map((l, p) => l.length - 1 === stopp && <path key={p} className="kreuz" d={`M${X(l[stopp]) - 9},${BODEN - 61}l18,18m0,-18l-18,18`} />)}
          {!folge.length || vorn > 0 ? start.map((a, i) => <circle key={i} className={`anfang k${i}`} cx={X(a)} cy={BODEN} r={4.5} />) : null}
          {x.map((_, i) => { const k = kind(i); return <Kind key={i} x={X(k.x)} y={BODEN - k.y} dreh={k.dreh} haltung={k.haltung} nr={i} text={kurz(i)} />; })}
        </g>
      </svg>
      {reihe.reihe({
        klasse: (_, i) => (t === 1 && haengt && i === stopp ? "gemeldet" : t !== null && t < 1 && i === vorn ? "jetzt" : ""), sagt: (i) => laeufe.map((l, p) => (l[i + 1] ? `${namen[p]} dann bei ${stelleText(l[i + 1])}` : "keine Rutsche")).join(", "),
        unter: (_, i) => <span className="rts-orte" style={{ height: em(unter) }}>{laeufe.map((l, p) => <span key={p} className={`k${p}`}>{i !== null && (l[i + 1] ? stelleText(l[i + 1]) : i === l.length - 1 ? "✕" : "")}</span>)}</span>,
      })}
      {reihe.vorrat(karten.length)}
    </div>
  );
}
/** Graph durch die Spitze der Leiter, in der Höhe gestreckt */
function graph(karte: string, a: number, lo: number, hi: number, X: (x: number) => number): string {
  const { f, nur } = RUTSCHEN[karte], oben = f(a), von = nur === "rechts" || (nur && a > 0) ? Math.max(lo, 0.001) : lo, bis = nur === "nicht0" && a < 0 ? Math.min(hi, -0.001) : hi, n = 140;
  const ganz = karte === "x²" || karte === "x³" ? [lo, hi] : [von, bis];
  return Array.from({ length: n + 1 }, (_, i) => { const x = ganz[0] + ((ganz[1] - ganz[0]) * i) / n, y = BODEN - Math.max(-60, Math.min(400, (f(x) / oben) * H)); return `${i ? "L" : "M"}${X(x).toFixed(1)},${y.toFixed(1)}`; }).join("");
}
/** Leiter bei a, Rutsche nach b */
function Bahn({ a, b, nr, alt }: { a: number; b: number; nr: number; alt?: boolean }) {
  const s = Math.sign(b - a) || 1, oben = BODEN - H;
  return (
    <g className={`bahn k${nr}` + (alt ? " alt" : "")}>
      {!alt && <path className="leiter" d={`M${a},${BODEN}V${oben}M${a - s * 8},${BODEN}V${oben + 6}${Array.from({ length: 8 }, (_, i) => `M${a},${BODEN - 9 - i * 12}h${-s * 8}`).join("")}`} />}
      <path className="rinne" d={`M${a},${oben}L${b},${BODEN}`} />
      {!alt && <circle className="spitze" cx={a} cy={oben} r={3.6} />}
    </g>
  );
}
const Kissen = ({ x, nr, text, weg }: { x: number; nr: number; text: string; weg: number }) => <g className={`kissen k${nr}`} transform={`translate(${x} ${BODEN})`}><path d="M-15,8Q-18,4 -15,-1Q-16,-7 -11,-6Q0,-3.5 11,-6Q16,-7 15,-1Q18,4 15,8Z" /><text x={weg} y={27}>{text ? `Ziel ${text}` : "Ziel"}</text></g>;
function Kind({ x, y, dreh, haltung, nr, text }: { x: number; y: number; dreh: number; haltung: string; nr: number; text: string }) {
  const rutscht = haltung === "rutscht";
  return (
    <g className={`kind k${nr}`} transform={`translate(${x} ${y})${rutscht ? ` rotate(${dreh > 90 ? dreh - 180 : dreh}) scale(${dreh > 90 ? -1 : 1} 1)` : ""}`}>
      {rutscht ? <path className="glied" d="M-2,-4H13M2,-13L11,-18" /> : <path className="glied" d={haltung === "jubelt" ? "M-3,-8V0M3,-8V0M-5,-19L-12,-29M5,-19L12,-29" : haltung === "klettert" ? "M-3,-8L-4,-1M3,-8L4,-4M-5,-18L-3,-28M5,-18L4,-25" : "M-3,-8V0M3,-8V0M-6,-18L-9,-10M6,-18L9,-10"} />}
      <g transform={rutscht ? "translate(-3 4) rotate(-14)" : undefined}><path className="kleid" d="M-5,-20H5L7.5,-7H-7.5Z" /><circle className="kopf" cy={-26} r={6.2} /><path className="haar" d="M-6.3,-26.6A6.4,6.4 0 0 1 6.3,-26.6Q0,-30 -6.3,-26.6Z" />
        <text transform={rutscht && dreh > 90 ? "scale(-1 1)" : undefined} y={-12.6}>{text}</text></g>
    </g>
  );
}
