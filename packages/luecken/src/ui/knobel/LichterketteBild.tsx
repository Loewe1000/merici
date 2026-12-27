// Lichterkette von −7 bis 7. Ringe zeigen, welche Lampen leuchten sollen. Darunter je Ungleichung ein Streifen: gefüllt, wo die Zahl sie erfüllt.
// Sind beide Zeilen voll, leuchtet, was in beiden Streifen gefüllt ist. Nach dem Lösen läuft das Licht einmal durch die Kette.
import { erfuellt, LAMPEN, zeileVon } from "../../content/knobel/bild-lichterkette";
import type { KartenBildProps } from "./ansichten";
import { teil, useAblauf, useLage } from "./lage";
import "./lichterkette.css";

export default function LichterketteBild({ bild, b, h, ort, v }: KartenBildProps<"lichterkette">) {
  const { ablauf } = useLage(), t = useAblauf(), zeilen = [zeileVon(v, 0, bild.jeZeile), zeileVon(v, 1, bild.jeZeile)], [z1, z2] = zeilen, links = 0.52, s = (b - links - 0.1) / 15, x = (i: number) => links + (i + 0.5) * s;
  const an = LAMPEN.map((n) => !!z1 && !!z2 && erfuellt(z1, n) && erfuellt(z2, n)), laeuft = ablauf?.status === "ok" && t !== null && t < 1, welle = laeuft ? teil(t, 0, 0.7) * 19 - 2 : null, blinkt = laeuft && t > 0.72 ? 1 + 0.16 * Math.sin((t - 0.72) * 60) : 1;
  /** Draht: hängt zwischen den Lampen ein wenig durch */
  const hang = 0.36, lampe = 1.0, r = s * 0.36;
  /** so viele Lampen rechts daneben sollen auch leuchten: sie bekommen einen gemeinsamen Rahmen */
  const folge = (n: number): number => (bild.ziel.includes(n + 1) ? 1 + folge(n + 1) : 0);
  return (
    <svg className="knb-kbild kb-lichterkette" style={ort} viewBox={`0 0 ${b} ${h}`} role="img" aria-label={`Lampen von −7 bis 7. ${z1 && z2 ? `Es leuchten: ${LAMPEN.filter((_, i) => an[i]).join(", ").replace(/-/g, "−") || "keine"}.` : "Noch leuchtet nichts."} Leuchten sollen: ${bild.ziel.join(", ").replace(/-/g, "−")}.`}>
      <path className="draht" d={`M${links - 0.2},${hang - 0.16}${LAMPEN.map((_, i) => `Q${x(i) - s / 2},${hang + 0.1} ${x(i)},${hang}`).join("")}Q${b - 0.12},${hang + 0.08} ${b - 0.02},${hang - 0.16}`} />
      {LAMPEN.map((n, i) => {
        const soll = bild.ziel.includes(n), hell = welle !== null && t! < 0.72 ? Math.abs(welle - i) < 1.3 : an[i];
        return (
          <g key={n} className={"lampe" + (hell ? " an" : "") + (soll ? " soll" : "")}>
            <g transform={`translate(${x(i)} ${lampe}) scale(${hell && welle !== null && an[i] ? blinkt : 1})`}>
              {hell && <circle className="schein" r={r * 1.75} />}
              <path className="fassung" d={`M0,${-lampe + hang}V${-r * 1.5}M${-r * 0.42},${-r * 1.55}h${r * 0.84}v${r * 0.65}h${-r * 0.84}Z`} />
              <path className="birne" d={`M${-r * 0.42},${-r * 0.9}C${-r * 1.15},${-r * 0.3} ${-r},${r} 0,${r}S${r * 1.15},${-r * 0.3} ${r * 0.42},${-r * 0.9}Z`} />
              {hell && <path className="strahl" d={`M0,${r * 1.35}v${r * 0.5}M${r * 1.25},${r * 0.6}l${r * 0.4},${r * 0.3}M${-r * 1.25},${r * 0.6}l${-r * 0.4},${r * 0.3}`} />}
            </g>
            {soll && !bild.ziel.includes(n - 1) && <rect className="ring" x={x(i) - s * 0.47} y={0.5} width={s * (0.94 + folge(n))} height={1.26} rx={s * 0.3} />}
            <g transform={`translate(${x(i)} 1.58) scale(.01)`}><text fontSize={Math.min(30, s * 62)}>{String(n).replace("-", "−")}</text></g>
          </g>
        );
      })}
      {zeilen.map((z, k) => { const y = 1.98 + k * 0.37; return (
        <g key={k} className={`streifen s${k}`}>
          <g transform={`translate(${links - 0.24} ${y + 0.13}) scale(.01)`}><circle r={15} className="nummer" /><text fontSize={22}>{k + 1}</text></g>
          {LAMPEN.map((n, i) => <rect key={n} className={z ? (erfuellt(z, n) ? "ja" : "nein") : "offen"} x={x(i) - s * 0.42} y={y + (z && erfuellt(z, n) ? 0 : 0.09)} width={s * 0.84} height={z && erfuellt(z, n) ? 0.26 : 0.08} rx={0.04} />)}
        </g>
      ); })}
    </svg>
  );
}
