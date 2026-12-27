// Feld aus Lämpchen: jedes ist ein gleich wahrscheinlicher Fall. Antippen, Darüberwischen oder Pfeiltasten wählen einen; was er bedeutet, zeigt das Brett.
import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { useZiel } from "./useZiel";
import "./lampenfeld.css";

export interface Lampe { /** Klasse der Farbe: „gut“, „aus“, „k1“ … */ art: string; /** Buchstabe darin; „haken“ zeichnet einen Haken */ zeichen?: string; /** zum Vorlesen */ name: string }

/** breite, hoehe in Einheiten der Zeichnung; einheit = CSS-Länge einer Einheit; lauf = so viele leuchten schon; lesbar = man darf wählen */
export function Lampenfeld({ lampen, je, breite, hoehe, einheit, lauf, lesbar, gewaehlt, onWahl, name }: {
  lampen: readonly Lampe[]; je: number; breite: number; hoehe: number; einheit: string; lauf: number; lesbar: boolean; gewaehlt: number | null; onWahl: (nr: number) => void; name: string;
}) {
  const svg = useRef<SVGSVGElement>(null), ziel = useZiel(svg), zieht = useRef(false), reihen = Math.ceil(lampen.length / je), sx = (breite - 8) / je, sy = (hoehe - 8) / reihen, r = Math.min(sx, sy) * 0.4;
  const zeige = (e: PointerEvent) => { const p = ziel(e); if (!p) return; const x = Math.max(0, Math.min(je - 1, Math.floor((p.x - 4) / sx))), y = Math.max(0, Math.min(reihen - 1, Math.floor((p.y - 4) / sy))), nr = y * je + x; if (nr < lampen.length && nr !== gewaehlt) onWahl(nr); };
  const taste = (e: KeyboardEvent) => { const s = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -je, ArrowDown: je } as Record<string, number>)[e.key]; if (!s) return; e.preventDefault(); onWahl(Math.max(0, Math.min(lampen.length - 1, (gewaehlt ?? -1) + s))); };
  return (
    <svg
      ref={svg} className={"knb-svg knb-lampenfeld" + (lesbar ? " lesbar" : "")} viewBox={`0 0 ${breite} ${hoehe}`} style={{ width: `calc(${einheit} * ${breite})`, height: `calc(${einheit} * ${hoehe})` }}
      {...(lesbar ? { role: "slider", tabIndex: 0, "aria-valuemin": 1, "aria-valuemax": lampen.length, "aria-valuenow": (gewaehlt ?? 0) + 1, "aria-valuetext": gewaehlt === null ? "kein Fall gewählt" : lampen[gewaehlt].name, onKeyDown: taste } : { role: "img" })}
      aria-label={name}
      onPointerDown={(e) => { if (!lesbar || e.button !== 0) return; zieht.current = true; e.currentTarget.setPointerCapture(e.pointerId); zeige(e); }} onPointerMove={(e) => { if (zieht.current) zeige(e); }} onPointerUp={() => { zieht.current = false; }} onPointerCancel={() => { zieht.current = false; }}
    >
      <rect className="grund" x={1} y={1} width={breite - 2} height={hoehe - 2} rx={10} strokeWidth={1.5} />
      {lampen.map((l, i) => {
        const x = 4 + ((i % je) + 0.5) * sx, y = 4 + (Math.floor(i / je) + 0.5) * sy, an = i < lauf, gross = i === gewaehlt ? 1.18 : 1;
        return (
          <g key={i} className={"lampe" + (an ? ` ${l.art}` : "")} transform={`translate(${x} ${y}) scale(${gross})`}>
            <circle r={r} strokeWidth={1.4} />
            {an && l.zeichen === "haken" ? <path d={`M${-r * 0.45} 0l${r * 0.33} ${r * 0.38}l${r * 0.6} ${-r * 0.75}`} strokeWidth={r * 0.24} /> : an && l.zeichen && <text fontSize={r * (l.zeichen.length > 1 ? 1 : 1.25)}>{l.zeichen}</text>}
            {i === gewaehlt && <circle className="reif" r={r + 2.5} strokeWidth={3} />}
          </g>
        );
      })}
    </svg>
  );
}
/** Ablauf für viele Fälle: erst einzeln (zeigen = so viele Fälle, in der ersten Hälfte), dann laufen die übrigen Lämpchen durch */
export function fallLauf(t: number | null, n: number, zeigen: number, teilZeit = 0.6): { fall: number | null; weit: number; lauf: number } {
  if (t === null) return { fall: null, weit: 0, lauf: 0 };
  if (t >= 1) return { fall: null, weit: 1, lauf: n };
  if (t < teilZeit) { const x = (t / teilZeit) * zeigen, fall = Math.floor(x); return { fall, weit: x - fall, lauf: fall + (x - fall > 0.7 ? 1 : 0) }; }
  return { fall: null, weit: 1, lauf: Math.round(zeigen + ((t - teilZeit) / (0.97 - teilZeit)) * (n - zeigen)) };
}
