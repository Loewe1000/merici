// Ansicht der Brettart „scanner“: ein Koffer mit Fächern. Antippen nimmt eine Kugel heraus oder legt eine hinein. Am Rand steht je Strahl ein Lämpchen, es
// leuchtet und zeigt den Unterschied, sobald der Strahl etwas anderes zählt. Lämpchen antippen zeigt den Strahl. Nach „Prüfen“ läuft der Scanner durch.
import { useState } from "react";
import { geaendert, stoerung, strahlen, zaehlung, type ScannerBrett, type Strahl } from "../../content/knobel/art-scanner";
import { useFinger, type Stelle } from "./finger";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./scanner.css";

const FUSS = 40, WORT: Record<string, string> = { z: "Zeile", s: "Spalte", d: "schräg nach rechts unten", e: "schräg nach rechts oben" };

export default function ScannerAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<ScannerBrett>) {
  const n = brett.spalten, hoch = brett.kugeln.length / n, schraeg = /[de]/.test(brett.richtungen), spielt = !!onStand, alle = strahlen(brett), ab = stoerung(brett, stand), t = useAblauf(), [zeigt, setZeigt] = useState<number | null>(null);
  const C = n > 5 ? 48 : schraeg ? 54 : 57, links = schraeg ? 51 : 36, rechts = schraeg ? 25 : 8, oben = 35, unten = schraeg ? 25 : 8, WEIT = links + n * C + rechts, HOCH = oben + hoch * C + unten;
  const X = (x: number) => links + x * C, Y = (y: number) => oben + y * C, mitte = (i: number) => [X((i % n) + 0.5), Y(Math.floor(i / n) + 0.5)];
  /** Strecke des Strahls durch den Koffer und Ort des Lämpchens */
  const lage = ({ r, faecher }: Strahl) => {
    const [x, y] = mitte(faecher[0]), [u, v] = mitte(faecher.at(-1)!), h = C / 2;
    if (r === "z") return { von: [x - h, y], bis: [u + h, v], lampe: [links - (schraeg ? 35 : 20), y] };
    if (r === "s") return { von: [x, y - h], bis: [u, v + h], lampe: [x, oben - 19] };
    const s = r === "d" ? 1 : -1;
    return { von: [x - s * h, y - h], bis: [u + s * h, v + h], lampe: [u + s * (h + 11.5), v + h + 11.5] };
  };
  const orte = alle.map(lage), tippe = (i: number) => onStand?.({ art: "scanner", kugeln: stand.kugeln.map((k, j) => (j === i ? 1 - k : k)) });
  const fach = (p: Stelle) => { const x = Math.floor((p.x - links) / C), y = Math.floor((p.y - oben) / C); return x >= 0 && y >= 0 && x < n && y < hoch ? y * n + x : -1; };
  const { svg, griff } = useFinger(spielt, {
    runter: () => {},
    hoch: (p) => {
      const i = fach(p);
      if (i >= 0) { setZeigt(null); tippe(i); return; }
      const k = orte.map((o, j) => ({ j, d: Math.hypot(o.lampe[0] - p.x, o.lampe[1] - p.y) })).sort((a, b) => a.d - b.d)[0];
      setZeigt(k.d < 24 && k.j !== zeigt ? k.j : null);
    },
  });
  // Ablauf: ein Strahl nach dem anderen
  const dran = t === null || t >= 0.96 ? alle.length : (t / 0.96) * alle.length, jetzt = t !== null && dran < alle.length ? Math.floor(dran) : null, gestoert = ab.filter((d) => d !== 0).length, neu = geaendert(brett, stand);
  return (
    <div className="knb knb-scanner" style={masse(WEIT / 40, (HOCH + FUSS) / 40)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${HOCH}`} style={{ width: `calc(var(--u) * ${WEIT / 40})`, height: `calc(var(--u) * ${HOCH / 40})` }} role="group" aria-label="Koffer mit Kugeln" {...griff}>
        <rect className="koffer" x={links - 4} y={oben - 4} width={n * C + 8} height={hoch * C + 8} rx={10} />
        {stand.kugeln.map((k, i) => {
          const [x, y] = mitte(i), rot = brett.rot.includes(i), war = brett.kugeln[i], h = C / 2 - 1.6;
          return (
            <g key={i} className={"fach" + (rot ? " rot" : "") + (k !== war ? " anders" : "")} transform={`translate(${x} ${y})`} {...(spielt ? { role: "button", tabIndex: 0, "aria-label": `Zeile ${Math.floor(i / n) + 1}, Spalte ${(i % n) + 1}${rot ? ", rotes Fach" : ""}: ${k ? "Kugel" : "leer"}${k !== war ? ", geändert" : ""}`, onKeyDown: (e) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); setZeigt(null); tippe(i); } } : {})}>
              <rect x={-h} y={-h} width={2 * h} height={2 * h} rx={6} />
              {rot && <path className="schraffur" d={schraffur(h - 3)} />}
              {k !== war && <path className="ecke" d={`M${h - 13},${-h + 1.5}H${h - 5}Q${h - 1.5},${-h + 1.5} ${h - 1.5},${-h + 5}V${-h + 13}Z`} />}
              {k ? <g className={"kugel" + (war ? "" : " neu")}><circle r={C * 0.3} /><circle className="glanz" cx={-C * 0.1} cy={-C * 0.11} r={C * 0.075} /></g> : war ? <circle className="weg" r={C * 0.27} /> : null}
            </g>
          );
        })}
        {alle.map((s, i) => { const o = orte[i], bis = s.r === "z" || s.r === "s" ? o.bis : o.lampe; return t === null && (ab[i] !== 0 || zeigt === i) && <line key={i} className={"strahl" + (zeigt === i ? " zeigt" : ab[i] > 0 ? " mehr" : " weniger")} x1={o.von[0]} y1={o.von[1]} x2={bis[0]} y2={bis[1]} />; })}
        {jetzt !== null && <line className="scan" x1={orte[jetzt].von[0]} y1={orte[jetzt].von[1]} x2={orte[jetzt].bis[0]} y2={orte[jetzt].bis[1]} />}
        {alle.map((s, i) => {
          const [x, y] = orte[i].lampe, d = ab[i], schon = t !== null && i < dran, an = d !== 0 && (t === null || schon), gerade = s.r === "z" || s.r === "s", r = gerade ? 13.5 : an || schon ? 10 : 4.6;
          return (
            <g key={i} className={"lampe" + (an ? (d > 0 ? " mehr" : " weniger") : schon ? " still" : "") + (zeigt === i ? " zeigt" : "")} transform={`translate(${x} ${y})`}>
              <title>{`${WORT[s.r]}: ${zaehlung(brett, s)}`}</title>
              <circle r={r} />
              {an ? <text className={gerade ? "" : "klein"}>{d > 0 ? `+${d}` : `−${-d}`}</text> : schon && !gerade ? <path d="M-4,.2L-1.2,3L4,-2.8" /> : gerade && <text>{zaehlung(brett, s)}</text>}
            </g>
          );
        })}
      </svg>
      <p className={"sc-text" + (spielt || !imSpiel || t !== null ? "" : " ruht")} style={{ height: `calc(var(--u) * ${FUSS / 40})` }}>
        <span>{neu === 1 ? "1 Fach" : `${neu} Fächer`} geändert</span><span>{gestoert === 1 ? "1 Strahl" : `${gestoert} Strahlen`} gestört</span>
      </p>
    </div>
  );
}
/** drei schräge Striche in einem Quadrat mit halber Seite h */
const schraffur = (h: number) => [-h * 0.9, 0, h * 0.9].map((c) => { const x1 = Math.max(-h, c - h), x2 = Math.min(h, c + h); return x2 - x1 < 1 ? "" : `M${x1},${c - x1}L${x2},${c - x2}`; }).join("");
