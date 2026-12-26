// Kästchen färben: tippen oder wischen. Das erste Kästchen entscheidet, ob gefärbt oder gelöscht wird.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { faerbe, istFest, istFrei, randstrecken, type FaerbenBrett, type Zelle } from "../../content/knobel";
import { figurenZellen } from "../../content/knobel/zellen";
import { masse, type BrettProps } from "./typen";
import { useZiel } from "./useZiel";

const FARBNAMEN = ["leer", "gefärbt", "gefärbt"];
const FARBNAMEN2 = ["leer", "blau", "orange"];

export function FaerbenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<FaerbenBrett>) {
  const svg = useRef<SVGSVGElement>(null);
  const [farbe, setFarbe] = useState<1 | 2>(1);
  const [zeiger, setZeiger] = useState<Zelle>([0, 0]);
  const wisch = useRef<{ farbe: number; letzte: Zelle; stand: typeof stand } | null>(null);
  const ziel = useZiel(svg);
  const spielt = !!onStand;
  const namen = brett.farben === 1 ? FARBNAMEN : FARBNAMEN2;
  const rand = 0.06;

  const zelle = (e: PointerEvent): Zelle | null => {
    const p = ziel(e);
    if (!p) return null;
    const x = Math.floor(p.x), y = Math.floor(p.y);
    return x < 0 || y < 0 || x >= brett.spalten || y >= brett.zeilen ? null : [x, y];
  };
  const male = (neu: Zelle, mit: boolean) => {
    const w = wisch.current!;
    // schnelles Wischen überspringt Kästchen: die Strecke dazwischen mitfärben
    const n = Math.max(Math.abs(neu[0] - w.letzte[0]), Math.abs(neu[1] - w.letzte[1]), 1);
    let naechster = w.stand;
    for (let i = mit ? 1 : 0; i <= n; i++) naechster = faerbe(brett, naechster, Math.round(w.letzte[0] + ((neu[0] - w.letzte[0]) * i) / n), Math.round(w.letzte[1] + ((neu[1] - w.letzte[1]) * i) / n), w.farbe);
    const geaendert = naechster !== w.stand;
    wisch.current = { ...w, letzte: neu, stand: naechster };
    if (geaendert) onStand?.(naechster, mit);
  };
  const runter = (e: PointerEvent<SVGSVGElement>) => {
    if (!spielt || e.button !== 0) return;
    const z = zelle(e);
    if (!z) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const jetzt = stand.farben[z[1] * brett.spalten + z[0]];
    wisch.current = { farbe: jetzt === farbe ? 0 : farbe, letzte: z, stand };
    setZeiger(z);
    male(z, false);
  };
  const bewegt = (e: PointerEvent) => {
    if (!wisch.current) return;
    const z = zelle(e);
    if (z && (z[0] !== wisch.current.letzte[0] || z[1] !== wisch.current.letzte[1])) male(z, true);
  };
  const tasten = (e: KeyboardEvent, [x, y]: Zelle) => {
    const schritt = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, Zelle>)[e.key];
    if (schritt) {
      e.preventDefault();
      const neu: Zelle = [Math.max(0, Math.min(brett.spalten - 1, x + schritt[0])), Math.max(0, Math.min(brett.zeilen - 1, y + schritt[1]))];
      setZeiger(neu);
      svg.current?.querySelector<SVGElement>(`[data-zelle="${neu.join("-")}"]`)?.focus();
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      onStand?.(faerbe(brett, stand, x, y, stand.farben[y * brett.spalten + x] === farbe ? 0 : farbe));
    }
  };

  const zellen = Array.from({ length: brett.spalten * brett.zeilen }, (_, i): Zelle => [i % brett.spalten, Math.floor(i / brett.spalten)]);
  return (
    <div className="knb knb-faerben" style={masse(brett.spalten + 2 * rand, brett.zeilen + 2 * rand, (spielt || imSpiel) && brett.farben === 2 ? 64 : 0)}>
      <svg
        ref={svg} className="knb-svg" viewBox={`${-rand} ${-rand} ${brett.spalten + 2 * rand} ${brett.zeilen + 2 * rand}`} role="group"
        aria-label={`Feld mit ${brett.spalten} Spalten und ${brett.zeilen} Zeilen`} onPointerDown={runter} onPointerMove={bewegt}
        onPointerUp={() => { wisch.current = null; }} onPointerCancel={() => { wisch.current = null; }}
      >
        {zellen.map(([x, y], i) => {
          if (istFrei(brett, x, y)) return null;
          const f = stand.farben[i], fest = istFest(brett, x, y), text = brett.texte?.[i];
          return (
            <g
              key={i} data-zelle={`${x}-${y}`} className={"knb-zelle" + (f ? ` f${f}` : "") + (fest ? " fest" : "")}
              {...(spielt && !fest
                ? { role: "checkbox", "aria-checked": f > 0, tabIndex: zeiger[0] === x && zeiger[1] === y ? 0 : -1, onKeyDown: (e: KeyboardEvent) => tasten(e, [x, y]) }
                : { role: "img" })}
              aria-label={`${text ? text + ", " : ""}Zeile ${y + 1}, Spalte ${x + 1}, ${namen[f]}${fest ? ", fest" : ""}`}
            >
              <rect className="knb-grund" x={x} y={y} width={1} height={1} />
              {f > 0 && <rect className="knb-farbe" x={x + 0.04} y={y + 0.04} width={0.92} height={0.92} rx={0.1} />}
              {f === 2 && <circle className="knb-marke" cx={x + (text ? 0.82 : 0.5)} cy={y + (text ? 0.82 : 0.5)} r={text ? 0.08 : 0.13} />}
              {fest && <circle className="knb-niete" cx={x + 0.16} cy={y + 0.16} r={0.06} />}
              {text && <text x={x + 0.5} y={y + 0.52} className="knb-schrift">{text}</text>}
            </g>
          );
        })}
        {brett.linien?.map(([a, b], i) => <line key={`l${i}`} className="knb-teiler" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />)}
        {brett.rand && randstrecken(figurenZellen(stand.farben, brett.spalten)).map(([a, b]) => <line key={`${a}${b}`} className="knb-rand" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />)}
      </svg>
      {(spielt || imSpiel) && brett.farben === 2 && (
        <div className={"knb-fuss" + (spielt ? "" : " aus")} role="group" aria-label="Farbe">
          {([1, 2] as const).map((f) => (
            <button key={f} type="button" className={"knb-wahl" + (farbe === f ? " an" : "")} aria-pressed={farbe === f} onClick={() => setFarbe(f)} data-keep-enter>
              <i className={`knb-tupfer f${f}`} aria-hidden="true" />{f === 1 ? "Blau" : "Orange"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
