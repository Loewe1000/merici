import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createState } from "../../../course/engine";
import { DEFAULT_PALETTE, markedAt, startColour, numberAt, targetOf, type PixelSetup, type PixelState } from "../../../course/universes/pixel";
import type { UniverseViewProps } from "./UniverseView";
import PixelFigur, { FIGUR_2D } from "./PixelFigur";
import PixelZettel from "./PixelZettel";
import { helleZahl, LEER, MARKE, pixelFill } from "./pixelFarben";
import { figurPlatz, frischesGedaechtnis, merkeFalsche, reaktionFuer, type Gedaechtnis, type Reaktion } from "./pixelReaktion";
import "./pixel.css";

/** Feldgröße der gezeichneten Leinwand, Breite der Rahmenleiste mit den Nummern (oben, links) und der schmalen Kante (rechts, unten) */
const U = 40;
const MARGIN = 0.68 * U;
const KANTE = 0.28 * U;

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

type Shown = { from: PixelState | null; to: PixelState; t: number };
/** Fahrtrichtung in Grad, 0 = nach unten (wie in der 3D-Ansicht zu Beginn) */
const richtung = (dx: number, dy: number) => (Math.atan2(-dx, dy) * 180) / Math.PI;

/** Vier Winkel in den Ecken eines Felds */
const ecken = (x: number, y: number) =>
  [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => { const [ex, ey] = [x + (i ? U - 5 : 5), y + (j ? U - 5 : 5)]; return `M ${ex + (i ? -5 : 5)} ${ey} H ${ex} V ${ey + (j ? -5 : 5)}`; }).join(" ");

function Preview({ setup }: { setup: PixelSetup }) {
  const target = useMemo(() => targetOf(setup), [setup]);
  const size = 12;
  return (
    <svg
      className="pixel-preview"
      viewBox={`0 0 ${setup.width * size} ${setup.height * size}`}
      style={{ aspectRatio: `${setup.width} / ${setup.height}` }}
      role="img"
      aria-label="Zielbild"
    >
      <rect width={setup.width * size} height={setup.height * size} fill={LEER} />
      {target.map((line, row) =>
        line.map((colour, col) => (
          <rect
            key={`${col}-${row}`}
            x={col * size}
            y={row * size}
            width={size}
            height={size}
            fill={colour ? pixelFill[colour] : "none"}
            stroke="rgba(120,104,84,.5)"
            strokeWidth={0.6}
          />
        )),
      )}
    </svg>
  );
}

export default function Pixel2D({ task, state, speed, onAnimationBusyChange, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as PixelSetup;
  const uid = useId().replace(/:/g, "");
  const initial = useMemo(() => createState(task).universe as PixelState, [task]);
  const current = (state.universe ?? initial) as PixelState;
  const [shown, setShown] = useState<Shown>({ from: null, to: current, t: 1 });
  const last = useRef<PixelState | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const memory = useRef<Gedaechtnis>(frischesGedaechtnis());
  const blick = useRef(0);
  const falsche = useRef(new Set<number>());
  const [reaction, setReaction] = useState<Reaktion>(null);
  const [platz, setPlatz] = useState<ReturnType<typeof figurPlatz>>("rechts");
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    onReady?.(true);
    return () => onReady?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // New round: show the fresh canvas without animation.
  useEffect(() => {
    last.current = null;
    memory.current = frischesGedaechtnis();
    falsche.current.clear();
    blick.current = 0;
    setReaction(null);
  }, [task]);

  // Platz für die Figur am Rand: rechts neben der Leinwand, darunter oder (zu klein) gar nicht.
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    const measure = () => setPlatz(figurPlatz(element.clientWidth, element.clientHeight));
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const from = last.current;
    const to = current;
    // Reaktion der Figur: Nicken/schiefer Kopf beim Malen, Applaus kurz nach dem fertigen Bild; ohne Bewegung bleibt sie stehen.
    const reduced0 = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const wanted = state.steps === 0 ? null : reaktionFuer(last.current, to, setup, memory.current);
    if (state.steps === 0) {
      memory.current = frischesGedaechtnis();
      falsche.current.clear();
      blick.current = 0;
    } else if (from) {
      merkeFalsche(falsche.current, from, to, setup);
      if (from.x !== to.x || from.y !== to.y) blick.current = richtung(to.x - from.x, to.y - from.y);
    }
    let reactionTimer = 0;
    let clearTimer = 0;
    const react = (kind: Reaktion) => {
      setReaction(kind);
      window.clearTimeout(clearTimer);
      if (kind && !reduced0) clearTimer = window.setTimeout(() => setReaction(null), kind === "applaus" ? 2400 : 1200);
    };
    setReaction(null);
    if (wanted === "nicken" || wanted === "schief") react(wanted);
    const finish = () => {
      last.current = structuredClone(to);
      setShown({ from: null, to, t: 1 });
      if (wanted === "applaus") reactionTimer = window.setTimeout(() => react("applaus"), 350);
    };
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const changed =
      !!from &&
      (from.x !== to.x ||
        from.y !== to.y ||
        from.paints !== to.paints ||
        from.cells.join("|") !== to.cells.join("|"));
    if (!from || reduced || state.steps === 0 || !changed || from.cols !== to.cols || from.rows !== to.rows) {
      finish();
      return () => {
        window.clearTimeout(reactionTimer);
        window.clearTimeout(clearTimer);
      };
    }
    const painting = from.paints !== to.paints;
    const duration = (painting ? 400 : 270) / Math.max(speedRef.current, 0.25);
    const start = performance.now();
    let frame = 0;
    onAnimationBusyChange(true);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      if (t < 1) {
        setShown({ from, to, t });
        frame = requestAnimationFrame(tick);
      } else {
        finish();
        onAnimationBusyChange(false);
      }
    };
    setShown({ from, to, t: 0 });
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      onAnimationBusyChange(false);
      window.clearTimeout(reactionTimer);
      window.clearTimeout(clearTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, task]);

  const { from, to, t } = shown;
  const e = ease(t);
  const boardW = to.cols * U + MARGIN + KANTE;
  const boardH = to.rows * U + MARGIN + KANTE;
  // Rand für die Figur: rechts neben oder unter der Leinwand (nie darüber)
  const FS = 0.85;
  const width = boardW + (platz === "rechts" ? FIGUR_2D.width * FS : 0);
  const height = boardH + (platz === "unten" ? FIGUR_2D.height * FS : 0);
  const figX = platz === "rechts" ? boardW + 4 : boardW - FIGUR_2D.width * FS;
  const figY = platz === "rechts" ? boardH - FIGUR_2D.height * FS : boardH + 2;
  const robotX = from ? from.x + (to.x - from.x) * e : to.x;
  const robotY = from ? from.y + (to.y - from.y) * e : to.y;
  const painting = !!from && from.paints !== to.paints;
  // Colour on the brush: the newest colour of the field below the robot.
  const brush = to.cells[to.y]?.[to.x] || "";
  const palette = setup.palette ?? DEFAULT_PALETTE;
  const fill = (col: number, row: number) => {
    const old = from?.cells[row]?.[col] ?? "";
    const next = to.cells[row][col];
    return { old, next, flowing: !!from && t < 1 && old !== next };
  };

  return (
    <div className="pixel-view w-voll">
      <div className="pixel-head">
        <figure className="pixel-goal">
          <figcaption>Zielbild</figcaption>
          <Preview setup={setup} />
        </figure>
        <PixelZettel setup={setup} />
      </div>
      <svg
        ref={svg}
        className="pixel-canvas"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Leinwand mit ${to.cols} mal ${to.rows} Feldern, Roboter auf Spalte ${to.x}, Zeile ${to.y}`}
      >
        <defs>
          <pattern id={`${uid}-hatch`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            {/* heller Saum unter den Streifen, damit sie auch auf blauen Feldern zu sehen sind */}
            <line x1="4" y1="0" x2="4" y2="8" stroke={LEER} strokeWidth="5" />
            <line x1="4" y1="0" x2="4" y2="8" stroke={MARKE} strokeWidth="2.4" opacity="0.8" />
          </pattern>
        </defs>
        <rect className="pixel-rahmen" x={1} y={1} width={boardW - 2} height={boardH - 2} rx="7" />
        <rect className="pixel-kante" x={MARGIN - 2.5} y={MARGIN - 2.5} width={to.cols * U + 5} height={to.rows * U + 5} rx="2" />
        <circle className="pixel-marke" cx={MARGIN + (to.x + 0.5) * U} cy={MARGIN / 2 - 1} r="10" />
        <circle className="pixel-marke" cx={MARGIN / 2 - 1} cy={MARGIN + (to.y + 0.5) * U} r="10" />
        <g transform={`translate(${MARGIN} ${MARGIN})`}>
          <rect width={to.cols * U} height={to.rows * U} fill={LEER} />
          {Array.from({ length: to.cols }, (_, col) => (
            <text key={`c${col}`} className={`pixel-axis ${col === to.x ? "ist-hier" : ""}`} x={col * U + U / 2} y={-MARGIN / 2 + 4} textAnchor="middle">
              {col}
            </text>
          ))}
          {Array.from({ length: to.rows }, (_, row) => (
            <text key={`r${row}`} className={`pixel-axis ${row === to.y ? "ist-hier" : ""}`} x={-MARGIN / 2 - 1} y={row * U + U / 2 + 5} textAnchor="middle">
              {row}
            </text>
          ))}
          {to.cells.map((line, row) =>
            line.map((_, col) => {
              const x = col * U,
                y = row * U;
              const { old, next, flowing } = fill(col, row);
              const number = numberAt(setup, col, row);
              const shownColour = flowing && e > 0.55 ? next : flowing ? old : next;
              const marked = markedAt(setup, col, row);
              return (
                <g key={`${col}-${row}`}>
                  <rect x={x} y={y} width={U} height={U} fill={old && flowing ? pixelFill[old] : "none"} />
                  {!flowing && next && <rect x={x} y={y} width={U} height={U} fill={pixelFill[next]} />}
                  {flowing && next && (
                    <>
                      <clipPath id={`${uid}-${col}-${row}`}>
                        <rect x={x} y={y} width={U} height={U} />
                      </clipPath>
                      <circle
                        cx={x + U / 2}
                        cy={y + U / 2}
                        r={e * U * 0.78}
                        fill={pixelFill[next]}
                        clipPath={`url(#${uid}-${col}-${row})`}
                      />
                    </>
                  )}
                  {flowing && !next && <rect x={x} y={y} width={U} height={U} fill={LEER} opacity={e} />}
                  {marked &&
                    (shownColour === startColour(setup, col, row) ? (
                      <rect x={x} y={y} width={U} height={U} fill={`url(#${uid}-hatch)`} stroke={MARKE} strokeWidth="1.6" />
                    ) : (
                      // Schon bemalt: nur kleine Eckwinkel, damit die Farbe unverfälscht bleibt.
                      <path className="pixel-ecken" d={ecken(x, y)} stroke={MARKE} />
                    ))}
                  {number > 0 && (
                    <text
                      className="pixel-number"
                      x={x + U / 2}
                      y={y + U / 2 + 6}
                      textAnchor="middle"
                      fill={helleZahl(shownColour) ? "#fff" : "#4a3421"}
                    >
                      {number}
                    </text>
                  )}
                </g>
              );
            }),
          )}
          {Array.from({ length: to.cols + 1 }, (_, i) => (
            <line key={`vx${i}`} x1={i * U} y1={0} x2={i * U} y2={to.rows * U} className="pixel-grid" />
          ))}
          {Array.from({ length: to.rows + 1 }, (_, i) => (
            <line key={`hz${i}`} x1={0} y1={i * U} x2={to.cols * U} y2={i * U} className="pixel-grid" />
          ))}
          {/* Falsch bemalte Felder bleiben markiert, bis sie richtig übermalt sind */}
          {[...falsche.current].filter((f) => !(painting && f === to.y * to.cols + to.x)).map((f) => {
            const [x, y] = [(f % to.cols) * U + 5, Math.floor(f / to.cols) * U + 5];
            return (
              <g key={`f${f}`} className="pixel-falsch">
                <rect x={x} y={y} width={U - 10} height={U - 10} rx="3" />
                <rect x={x} y={y} width={U - 10} height={U - 10} rx="3" />
              </g>
            );
          })}
          <g
            className="pixel-robot"
            transform={`translate(${(robotX + 0.5) * U} ${(robotY + 0.5) * U})`}
            aria-hidden="true"
          >
            <rect x={-U / 2 + 1.5} y={-U / 2 + 1.5} width={U - 3} height={U - 3} rx="4" className="pixel-aim" />
            <g transform={`rotate(${blick.current}) translate(0 ${painting ? Math.sin(e * Math.PI) * 3 : 0}) scale(0.92)`}>
              {/* von oben: Ketten, Blechkörper, Tank hinten, Augen und Walze vorn */}
              {[-1, 1].map((s) => (
                <rect key={s} x={s * 10.5 - 2.5} y={-11} width="5" height="20" rx="2.4" fill="#33363d" />
              ))}
              <path d="M -10 7 L -10 12 M 10 7 L 10 12" stroke="#a7b4bd" strokeWidth="1.6" />
              <rect x={-8.5} y={-10} width="17" height="19" rx="4" fill="#74d3ca" stroke="#2d8f92" strokeWidth="1.2" />
              <rect x={-8} y={-9} width="16" height="7" rx="2.6" fill={brush ? pixelFill[brush] : "#e4f1ee"} stroke="#e5ab35" strokeWidth="1.4" />
              <rect x={-7} y={0} width="14" height="7.6" rx="3" fill="#fdf1d8" />
              {[-1, 1].map((s) => (
                <g key={s}>
                  <circle cx={s * 3.4} cy={4.6} r="3" fill="#fff" stroke="#2d8f92" strokeWidth="0.8" />
                  <circle cx={s * 3.4} cy={5.6} r="1.5" fill="#1d2330" />
                </g>
              ))}
              <rect x={-10} y={11} width="20" height="5" rx="2.4" fill={brush ? pixelFill[brush] : "#e4f1ee"} stroke="#6c7a86" strokeWidth="0.9" />
            </g>
          </g>
        </g>
        {platz !== "aus" && (
          <g transform={`translate(${figX} ${figY}) scale(${FS})`}>
            <PixelFigur
              reaction={reaction}
              palette={palette.map((colour) => (colour ? pixelFill[colour] : ""))}
              brush={brush ? pixelFill[brush] : "#ffffff"}
            />
          </g>
        )}
      </svg>
    </div>
  );
}
