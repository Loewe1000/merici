import { useState, type CSSProperties } from "react";
import "./strichcode.css";

/** Zusammenhängende schwarze Module als Balken: [Start, Breite] */
function balken(module: string): [number, number][] {
  const liste: [number, number][] = [];
  for (let i = 0; i < module.length; ) {
    if (module[i] !== "1") {
      i++;
      continue;
    }
    let j = i;
    while (j < module.length && module[j] === "1") j++;
    liste.push([i, j - i]);
    i = j;
  }
  return liste;
}

/** Module von Start, Mitte und Ende einer EAN-8 (länger gezeichnet) */
const istRand = (i: number): boolean => i < 3 || (i >= 31 && i < 36) || i >= 64;
/** Anfang der acht Blöcke einer EAN-8 */
const BLOCK_START = [3, 10, 17, 24, 36, 43, 50, 57];

/**
 * Strichcode aus Modulen (schwarz 1, weiß 0). Bei 67 Modulen eine ganze EAN-8: Start, Mitte und Ende länger, unter jedem der
 * acht Blöcke eine Klammer (ohne Ziffern); auf Wunsch feine Linien zwischen den Modulen zum Zählen. Bei wenigen Modulen
 * (ein Block) groß, mit sichtbaren Modulgrenzen. Die Farben sind Inhalt und gelten im hellen und dunklen Schema gleich.
 */
export default function Strichcode({ module, klein }: { module: string; klein?: boolean }) {
  const [linien, setLinien] = useState(false);
  const n = module.length;
  if (n !== 67) {
    // Ein Block: Kästchen mit Modulgrenzen
    const stil = { "--sc-n": n } as CSSProperties;
    return (
      <span className={"kd-sc-block" + (klein ? " kd-sc-block--klein" : "")} style={stil} role="img" aria-label={`Block aus ${n} Modulen, von links: ${[...module].map((b) => (b === "1" ? "schwarz" : "weiß")).join(", ")}`}>
        {[...module].map((b, i) => (
          <span key={i} className="kd-sc-modul" data-wert={b} aria-hidden="true" />
        ))}
      </span>
    );
  }
  const ruhe = 3;
  const breite = n + 2 * ruhe;
  const hoch = 50;
  const lang = 56;
  const unten = 64;
  return (
    <figure className="kd-sc">
      <div className="kd-sc__rahmen">
        <svg className="kd-sc__bild" viewBox={`0 0 ${breite} ${unten}`} preserveAspectRatio="none" role="img" aria-label="Strichcode EAN-8 mit 67 Modulen, ohne Ziffern. Unter den acht Blöcken steht je eine Klammer.">
          <rect x={0} y={0} width={breite} height={unten} fill="#fff" />
          {balken(module).map(([start, b]) => (
            <rect key={start} x={ruhe + start} y={2} width={b} height={istRand(start) ? lang : hoch} fill="#000" shapeRendering="crispEdges" />
          ))}
          {linien &&
            Array.from({ length: n + 1 }, (_, i) => (
              <line key={i} x1={ruhe + i} x2={ruhe + i} y1={0} y2={hoch + 2} stroke="#d0342c" vectorEffect="non-scaling-stroke" strokeWidth={BLOCK_START.includes(i) || i === 31 || i === 36 || i === 3 || i === 64 ? 1.6 : 0.8} />
            ))}
          {BLOCK_START.map((s) => (
            <path key={s} d={`M ${ruhe + s + 0.4} ${hoch + 4} v 3 h ${6.2} v -3`} fill="none" stroke="#6b7280" vectorEffect="non-scaling-stroke" strokeWidth={1.5} />
          ))}
        </svg>
      </div>
      <figcaption className="kd-sc__leiste">
        <button type="button" className="kd-sc__knopf" aria-pressed={linien} onClick={() => setLinien((v) => !v)}>
          {linien ? "Modullinien ausblenden" : "Modullinien einblenden"}
        </button>
      </figcaption>
    </figure>
  );
}
