// Säulen ohne Namen, maßstäblich ab null, die Zahl steht darüber. Die Namen legt man als Karten darunter.
import type { KartenBildProps } from "./ansichten";
import "./ente.css";

export default function BesucherBild({ bild, b, h, ort, v }: KartenBildProps<"besucher">) {
  const n = bild.saeulen.length, oben = 0.78, gross = Math.max(...bild.saeulen), breit = (b / n) * 0.52, y = (s: number) => h - (s / gross) * (h - oben);
  return (
    <svg className="knb-kbild kb-besucher" style={ort} viewBox={`0 0 ${b} ${h}`} role="img" aria-label={`Besucher heute: ${bild.saeulen.map((s, i) => `${v.text(i) ?? `Säule ${i + 1}`} ${s}`).join(", ")}`}>
      <g transform={`translate(${b / 2} .2) scale(.01)`}><text className="titel" fontSize={28}>Besucher heute</text></g>
      {bild.saeulen.map((s, i) => { const x = ((i + 0.5) * b) / n; return (
        <g key={i} className={v.text(i) ? "benannt" : undefined}>
          <rect x={x - breit / 2} y={y(s)} width={breit} height={h - y(s)} />
          <g transform={`translate(${x} ${y(s) - 0.2}) scale(.01)`}><text fontSize={34}>{s}</text></g>
        </g>
      ); })}
      <path className="boden" d={`M.1,${h}H${b - 0.1}`} />
    </svg>
  );
}
