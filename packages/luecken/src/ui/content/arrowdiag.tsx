// Pfeildiagramm: zwei Mengen als Ovale mit ihren Elementen, Pfeile von links nach rechts (Zuordnung/Relation). Nur Anzeige.
// Alle Pfeile sehen gleich aus – doppelte Pfeile oder fehlende Zuordnungen werden nicht hervorgehoben.
import type { ArrowDiagContent } from "../../content/types";
import { useId } from "react";
import { textWidth, useWidth } from "./geometry";
import { svgName } from "./mathName";

export function ArrowDiagView({ node }: { node: ArrowDiagContent }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const ovals = node.ovals !== false;
  const markId = "ad" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const rowH = 38;
  const labelW = (items: string[]) => Math.max(0, ...items.map((s) => textWidth(s, 17)));
  const lw = labelW(node.left), rw = labelW(node.right);
  const rows = Math.max(node.left.length, node.right.length, 1);
  const ry = (rows * rowH) / 2 + 34;
  // Breite des Ovals auf Höhe der äußersten Zeile (Anteil von rx): so breit, dass dort Punkt und Name hineinpassen
  const sMin = Math.sqrt(1 - (((rows - 1) * rowH) / 2 / ry) ** 2);
  const boxL = Math.max(92, (lw + 40) / sMin), boxR = Math.max(92, (rw + 48) / sMin);
  const W = Math.max(Math.min(Math.max(280, measured), 520), boxL + boxR + 90);  // Mindestabstand der Ovale: Pfeile bleiben auch auf dem Handy lang genug
  const names = node.leftName || node.rightName ? 26 : 0;
  const H = names + rows * rowH + 74;
  const cxL = 6 + boxL / 2, cxR = W - 6 - boxR / 2, cy = names + 36 + (rows * rowH) / 2;
  // Elementhöhen: mittig im Oval verteilt
  const yOf = (i: number, n: number) => names + 36 + ((rows - n) * rowH) / 2 + i * rowH + rowH / 2;
  // Punkte folgen dem Ovalrand: rechts so weit innen, dass die ganze Pfeilspitze im Oval liegt (nicht auf dem Rand)
  const half = (rx: number, y: number) => rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2));
  const dotL = (y: number) => cxL + half(boxL / 2, y) - 22;
  const dotR = (y: number) => cxR - half(boxR / 2, y) + 30;
  const bad = (a: number, b: number) => !(a >= 0 && a < node.left.length && b >= 0 && b < node.right.length);
  const pairs = node.arrows.filter(([a, b]) => !bad(a, b));
  const description = `Pfeildiagramm von ${node.leftName ?? "links"} nach ${node.rightName ?? "rechts"}: ` + pairs.map(([a, b]) => `${node.left[a]} → ${node.right[b]}`).join("; ");
  return (
    <div className="ct-arrowdiag" ref={ref}>
      <svg className="ct-svg arrowdiag" viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ maxWidth: `min(${W}px, 100%)` }} role="img" aria-label={description}>
        <defs>
          <marker id={markId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" className="vt-head" />
          </marker>
        </defs>
        {ovals && <ellipse className="vt-oval" cx={cxL} cy={cy} rx={boxL / 2} ry={ry} />}
        {ovals && <ellipse className="vt-oval" cx={cxR} cy={cy} rx={boxR / 2} ry={ry} />}
        {node.leftName && <text className="vt-name" x={cxL} y={14} textAnchor="middle">{node.leftName}</text>}
        {node.rightName && <text className="vt-name" x={cxR} y={14} textAnchor="middle">{node.rightName}</text>}
        {pairs.map(([a, b], i) => {
          const y1 = yOf(a, node.left.length), y2 = yOf(b, node.right.length);
          const x1 = dotL(y1), x2 = dotR(y2);
          // mehrere Pfeile zum selben Punkt: Enden leicht nach oben/unten gefächert, damit die Spitzen nicht übereinanderliegen;
          // die Reihenfolge folgt der Lage des Anfangs (keine Kreuzung am Punkt)
          const into = pairs.map((p, j) => [p, j] as const).filter(([p]) => p[1] === b).sort((u, v) => u[0][0] - v[0][0]).map(([, j]) => j);
          const m = into.length, e2 = m < 2 ? 0 : (into.indexOf(i) - (m - 1) / 2) * Math.min(12, 26 / (m - 1)), e1 = 0;
          const dx = x2 - x1, dy = (y2 + e2) - (y1 + e1), len = Math.hypot(dx, dy) || 1;
          // Pfeil beginnt und endet etwas vor den Punkten (die Spitze berührt den Zielpunkt nicht)
          return <line key={i} className="vt-arrow" x1={x1 + (dx / len) * 9} y1={y1 + e1 + (dy / len) * 9} x2={x2 - (dx / len) * 16} y2={y2 + e2 - (dy / len) * 16} markerEnd={`url(#${markId})`} />;
        })}
        {node.left.map((item, i) => (
          <g key={"l" + i}>
            <text className="vt-item" x={dotL(yOf(i, node.left.length)) - 12} y={yOf(i, node.left.length)} textAnchor="end" dominantBaseline="central">{svgName(item)}</text>
            <circle className="vt-dot" cx={dotL(yOf(i, node.left.length))} cy={yOf(i, node.left.length)} r={4} />
          </g>
        ))}
        {node.right.map((item, i) => (
          <g key={"r" + i}>
            <circle className="vt-dot" cx={dotR(yOf(i, node.right.length))} cy={yOf(i, node.right.length)} r={4} />
            <text className="vt-item" x={dotR(yOf(i, node.right.length)) + 12} y={yOf(i, node.right.length)} textAnchor="start" dominantBaseline="central">{svgName(item)}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
