import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createState } from "../../../course/engine";
import {
  DEFAULT_PALETTE,
  PIXEL_COLOUR_NAMES,
  markedAt,
  startColour,
  numberAt,
  targetOf,
  type PixelSetup,
  type PixelState,
} from "../../../course/universes/pixel";
import type { UniverseViewProps } from "./UniverseView";
import PixelFigur, { FIGUR_2D } from "./PixelFigur";
import { figurPlatz, frischesGedaechtnis, reaktionFuer, type Gedaechtnis, type Reaktion } from "./pixelReaktion";
import "./pixel.css";

const U = 40;
const MARGIN = 0.7 * U;

/** Paint colours, soft enough to read numbers and grid lines on top. */
export const pixelFill: Record<string, string> = {
  black: "#2b3140",
  red: "#d9534f",
  blue: "#3a74d6",
  yellow: "#f2c53d",
  green: "#3f9b62",
};
const dark = new Set(["black", "red", "blue", "green"]);

const ruleNote = (setup: PixelSetup): string => {
  switch (setup.rule) {
    case "marked":
      return "Schraffierte Felder werden gemalt.";
    case "checker":
      return "Felder mit gerader Summe aus Spalte und Zeile werden gemalt.";
    case "towers":
      return "Die Zahl ist die Höhe der Säule.";
    case "squares":
      return "Die Zahl ist die Seitenlänge des Quadrats.";
    case "picture":
      return setup.output
        ? "Das Bild bleibt unverändert. Die gesuchten Werte gibst du mit „gib … aus“ aus."
        : setup.inputs?.length
          ? "Das Zielbild entsteht aus den Eingaben, die du mit „nächste Eingabe“ liest."
          : "";
    case "bars":
      return "Die Eingaben bestimmen die Größe der Balken.";
    default:
      return "";
  }
};

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

type Shown = { from: PixelState | null; to: PixelState; t: number };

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
      <rect width={setup.width * size} height={setup.height * size} fill="#fff" />
      {target.map((line, row) =>
        line.map((colour, col) => (
          <rect
            key={`${col}-${row}`}
            x={col * size}
            y={row * size}
            width={size}
            height={size}
            fill={colour ? pixelFill[colour] : "none"}
            stroke="#d5dbe6"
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
    if (state.steps === 0) memory.current = frischesGedaechtnis();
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
  const boardW = to.cols * U + MARGIN;
  const boardH = to.rows * U + MARGIN;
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
    <div className="pixel-view">
      <div className="pixel-head">
        <figure className="pixel-goal">
          <Preview setup={setup} />
          <figcaption>Zielbild</figcaption>
        </figure>
        <div className="pixel-legend">
          {setup.rule === "numbers" ? (
            <ul aria-label="Legende">
              {palette.slice(1).map((colour, i) => (
                <li key={colour}>
                  <span className="pixel-swatch" style={{ background: pixelFill[colour] }} />
                  {i + 1} = {PIXEL_COLOUR_NAMES[colour]}
                </li>
              ))}
            </ul>
          ) : (
            ruleNote(setup) && <p>{ruleNote(setup)}</p>
          )}
        </div>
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
            <line x1="0" y1="0" x2="0" y2="8" stroke="#c2477a" strokeWidth="2.2" opacity="0.38" />
          </pattern>
        </defs>
        <g transform={`translate(${MARGIN} ${MARGIN})`}>
          <rect width={to.cols * U} height={to.rows * U} rx="4" fill="#fff" />
          {Array.from({ length: to.cols }, (_, col) => (
            <text key={`c${col}`} className="pixel-axis" x={col * U + U / 2} y={-8} textAnchor="middle">
              {col}
            </text>
          ))}
          {Array.from({ length: to.rows }, (_, row) => (
            <text key={`r${row}`} className="pixel-axis" x={-8} y={row * U + U / 2 + 4} textAnchor="end">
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
                  {flowing && !next && <rect x={x} y={y} width={U} height={U} fill="#fff" opacity={e} />}
                  {marked &&
                    (shownColour === startColour(setup, col, row) ? (
                      <rect x={x} y={y} width={U} height={U} fill={`url(#${uid}-hatch)`} />
                    ) : (
                      // Schon bemalt: nur ein dünner Rand, damit die Farbe unverfälscht bleibt.
                      <rect x={x + 2} y={y + 2} width={U - 4} height={U - 4} fill="none" stroke="#c2477a" strokeWidth="1.5" />
                    ))}
                  {number > 0 && (
                    <text
                      className="pixel-number"
                      x={x + U / 2}
                      y={y + U / 2 + 6}
                      textAnchor="middle"
                      fill={shownColour && dark.has(shownColour) ? "#fff" : "#4a5670"}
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
          <g
            className="pixel-robot"
            transform={`translate(${(robotX + 0.5) * U} ${(robotY + 0.5) * U})`}
            aria-hidden="true"
          >
            <rect x={-U / 2 + 2} y={-U / 2 + 2} width={U - 4} height={U - 4} rx="5" className="pixel-aim" />
            <g transform={`translate(0 ${painting ? Math.sin(e * Math.PI) * 3 : 0})`}>
              <line x1={0} y1={-U * 0.74} x2={0} y2={-U * 0.62} stroke="#27509b" strokeWidth="2" />
              <circle cx={0} cy={-U * 0.78} r="3" fill="#c2477a" />
              <rect x={-U * 0.3} y={-U * 0.62} width={U * 0.6} height={U * 0.4} rx="7" fill="#27509b" />
              <circle cx={-U * 0.11} cy={-U * 0.43} r="3.6" fill="#fff" />
              <circle cx={U * 0.11} cy={-U * 0.43} r="3.6" fill="#fff" />
              <circle cx={-U * 0.11} cy={-U * 0.43} r="1.5" fill="#27509b" />
              <circle cx={U * 0.11} cy={-U * 0.43} r="1.5" fill="#27509b" />
              <path d={`M ${U * 0.04} ${-U * 0.22} L 0 ${U * 0.04}`} stroke="#96b3df" strokeWidth="4" strokeLinecap="round" />
              <circle cx={0} cy={U * 0.06} r="4.4" fill={brush ? pixelFill[brush] : "#fff"} stroke="#27509b" strokeWidth="1.6" />
            </g>
          </g>
        </g>
        {platz !== "aus" && (
          <g transform={`translate(${figX} ${figY}) scale(${FS})`}>
            <PixelFigur
              reaction={reaction}
              palette={palette.map((colour) => (colour ? pixelFill[colour] ?? "" : ""))}
              brush={brush ? pixelFill[brush] : "#ffffff"}
            />
          </g>
        )}
      </svg>
    </div>
  );
}
