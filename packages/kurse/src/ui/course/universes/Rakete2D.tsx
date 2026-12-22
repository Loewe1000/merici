import { useEffect, useMemo, useRef, useState } from "react";
import { createState } from "../../../course/engine";
import { getFigur, type Figur } from "../../../course/figur";
import {
  funkInputs,
  HUFFMAN_LETTERS,
  type RaketeSetup,
  type RaketeState,
} from "../../../course/universes/rakete";
import type { UniverseViewProps } from "./UniverseView";
import "./rakete.css";

const LABEL = 20;
const MAX_CELL = 120;
/** So viele Reihen sollen im mitfahrenden Ausschnitt mindestens zu sehen sein. */
const AHEAD = 7;

/** Pose, die pro Bild gezeichnet wird: Position in Reihen/Spuren, Neigung, Sternen-Blende. */
interface Pose {
  lane: number;
  row: number;
  tilt: number;
}

const chars = (state: RaketeState, row: number, lane: number) =>
  state.field[state.field.length - 1 - row]?.[lane] ?? ".";

/** Stabile Pseudozufallszahl pro Feld, damit Asteroiden nicht flimmern. */
const hash = (a: number, b: number, c = 0) => {
  let h =
    Math.imul(a + 1, 374761393) ^
    Math.imul(b + 7, 668265263) ^
    Math.imul(c + 3, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

function drawAsteroid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  row: number,
  lane: number,
) {
  const points = 11;
  const rim: [number, number][] = [];
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const radius = size * (0.33 + hash(row, lane, i) * 0.15);
    rim.push([x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]);
  }
  ctx.beginPath();
  rim.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
  const fill = ctx.createRadialGradient(
    x - size * 0.12,
    y - size * 0.14,
    size * 0.05,
    x,
    y,
    size * 0.5,
  );
  fill.addColorStop(0, "#b3a9c9");
  fill.addColorStop(1, "#6d6488");
  ctx.fillStyle = fill;
  ctx.fill();
  // Facetten: Dreiecke vom Rand zur leicht verschobenen Mitte, hell oben links, dunkel unten rechts.
  const hub: [number, number] = [x - size * 0.05, y - size * 0.04];
  ctx.save();
  ctx.clip();
  for (let i = 0; i < points; i++) {
    const [ax, ay] = rim[i];
    const [bx, by] = rim[(i + 1) % points];
    const light = Math.cos(((i + 0.5) / points) * Math.PI * 2 + (3 * Math.PI) / 4);
    ctx.beginPath();
    ctx.moveTo(hub[0], hub[1]);
    ctx.lineTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.closePath();
    ctx.fillStyle =
      light > 0
        ? `rgba(255,255,255,${(light * 0.16).toFixed(3)})`
        : `rgba(20,14,50,${(-light * 0.22).toFixed(3)})`;
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(20,16,50,.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  rim.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = "rgba(40,32,80,.28)";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(
      x + (hash(row, lane, 20 + i) - 0.5) * size * 0.4,
      y + (hash(row, lane, 30 + i) - 0.5) * size * 0.4,
      size * (0.04 + hash(row, lane, 40 + i) * 0.05),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number,
  spin: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  // Schein
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.55);
  glow.addColorStop(0, "rgba(255,214,107,.55)");
  glow.addColorStop(1, "rgba(255,184,48,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-size, -size, size * 2, size * 2);
  ctx.rotate(spin);
  // Kristall: Doppelspitz mit Facetten
  const h = size * 0.34;
  const wd = size * 0.17;
  ctx.beginPath();
  ctx.moveTo(0, -h * 1.2);
  ctx.lineTo(wd, -h * 0.25);
  ctx.lineTo(wd, h * 0.3);
  ctx.lineTo(0, h);
  ctx.lineTo(-wd, h * 0.3);
  ctx.lineTo(-wd, -h * 0.25);
  ctx.closePath();
  ctx.fillStyle = "#ffd66b";
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.5)";
  ctx.beginPath();
  ctx.moveTo(0, -h * 1.2);
  ctx.lineTo(-wd, -h * 0.25);
  ctx.lineTo(-wd * 0.1, -h * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(190,110,10,.35)";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(wd, h * 0.3);
  ctx.lineTo(wd * 0.1, -h * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(160,95,10,.5)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-wd, -h * 0.25);
  ctx.lineTo(wd, -h * 0.25);
  ctx.moveTo(-wd, h * 0.3);
  ctx.lineTo(wd, h * 0.3);
  ctx.moveTo(0, -h * 1.2);
  ctx.lineTo(0, h);
  ctx.stroke();
  // Glanzpunkt
  ctx.rotate(-spin);
  ctx.strokeStyle = "rgba(255,255,255,.9)";
  ctx.lineWidth = 1.4;
  const g = size * 0.1;
  ctx.beginPath();
  ctx.moveTo(wd * 0.5 - g, -h * 0.6);
  ctx.lineTo(wd * 0.5 + g, -h * 0.6);
  ctx.moveTo(wd * 0.5, -h * 0.6 - g);
  ctx.lineTo(wd * 0.5, -h * 0.6 + g);
  ctx.stroke();
  ctx.restore();
}

/** Reihen über der obersten Reihe, die die Station (Wand und Wohnmodul) braucht. */
const STATION_ROWS = 2.4;

/**
 * Station über der obersten Reihe: Andockwand mit einer Luke je Spur (goldener Ring auf der Zielspur),
 * darüber das Wohnmodul mit Bändern und Fenstern und seitlich Solarflügel mit Zellraster.
 * `y` ist die Mitte der obersten Reihe.
 */
function drawStation(
  ctx: CanvasRenderingContext2D,
  left: number,
  cell: number,
  lanes: number,
  y: number,
  marked: number | undefined,
  now: number,
) {
  const width = cell * lanes;
  const wallBottom = y - cell / 2;
  const wallHeight = cell * 0.62;
  const wallTop = wallBottom - wallHeight;
  const hubHeight = cell * 1.3;
  const hubTop = wallTop - hubHeight * 0.78;
  const pulse = 0.5 + 0.5 * Math.sin(now / 380);
  // Deck der obersten Reihe
  ctx.fillStyle = "rgba(91,79,196,.35)";
  ctx.fillRect(left, y - cell / 2, width, cell);
  // Solarflügel (hinter dem Wohnmodul)
  const panelH = cell * 1.25;
  const panelW = cell * 1.1;
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? left - panelW * 0.85 : left + width - panelW * 0.15;
    const top = hubTop + (hubHeight - panelH) / 2;
    const fill = ctx.createLinearGradient(x0, top, x0 + panelW, top + panelH);
    fill.addColorStop(0, "#1b3a86");
    fill.addColorStop(0.5, "#2f64c9");
    fill.addColorStop(1, "#1a3278");
    ctx.fillStyle = fill;
    ctx.fillRect(x0, top, panelW, panelH);
    ctx.strokeStyle = "rgba(190,214,255,.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < 6; i++) {
      ctx.moveTo(x0 + (panelW * i) / 6, top);
      ctx.lineTo(x0 + (panelW * i) / 6, top + panelH);
    }
    for (let i = 1; i < 8; i++) {
      ctx.moveTo(x0, top + (panelH * i) / 8);
      ctx.lineTo(x0 + panelW, top + (panelH * i) / 8);
    }
    ctx.stroke();
    ctx.strokeStyle = "rgba(220,232,255,.75)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x0 + 1, top + 1, panelW - 2, panelH - 2);
  }
  // Wohnmodul
  const hubLeft = left - cell * 0.15;
  const hubWidth = width + cell * 0.3;
  const hubFill = ctx.createLinearGradient(0, hubTop, 0, hubTop + hubHeight);
  hubFill.addColorStop(0, "#f1f3fb");
  hubFill.addColorStop(0.55, "#cdd3ea");
  hubFill.addColorStop(1, "#8f97c2");
  ctx.beginPath();
  ctx.roundRect(hubLeft, hubTop, hubWidth, hubHeight, hubHeight * 0.42);
  ctx.fillStyle = hubFill;
  ctx.fill();
  ctx.strokeStyle = "#6870a6";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "rgba(104,112,166,.55)";
  for (let l = 1; l < lanes; l++)
    ctx.fillRect(left + l * cell - 1.5, hubTop + 3, 3, hubHeight - 6);
  ctx.fillStyle = "#ffd9a0";
  for (let l = 0; l < lanes; l++)
    for (const dx of [-0.2, 0.2]) {
      ctx.beginPath();
      ctx.roundRect(
        left + (l + 0.5 + dx) * cell - cell * 0.07,
        hubTop + hubHeight * 0.3,
        cell * 0.14,
        cell * 0.09,
        2,
      );
      ctx.fill();
    }
  // Antenne mit blinkendem Licht
  ctx.strokeStyle = "#6870a6";
  ctx.lineWidth = 2;
  const mast = left + width * 0.7;
  ctx.beginPath();
  ctx.moveTo(mast, hubTop + 2);
  ctx.lineTo(mast, hubTop - cell * 0.32);
  ctx.stroke();
  ctx.fillStyle = Math.sin(now / 300) > 0.4 ? "#ff6b6b" : "#4a1c26";
  ctx.beginPath();
  ctx.arc(mast, hubTop - cell * 0.34, Math.max(2, cell * 0.04), 0, Math.PI * 2);
  ctx.fill();
  // Andockwand mit Luken
  const wallFill = ctx.createLinearGradient(0, wallTop, 0, wallBottom);
  wallFill.addColorStop(0, "#d6dbef");
  wallFill.addColorStop(1, "#9aa2cb");
  ctx.fillStyle = wallFill;
  ctx.fillRect(left, wallTop, width, wallHeight);
  ctx.fillStyle = "#6870a6";
  ctx.fillRect(left, wallBottom - 3, width, 3);
  for (let l = 0; l < lanes; l++) {
    const cx = left + (l + 0.5) * cell;
    const cy = wallTop + wallHeight * 0.5;
    const r = Math.min(cell * 0.27, wallHeight * 0.44);
    const open = marked === undefined || marked === l;
    if (open) {
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2.6);
      glow.addColorStop(0, `rgba(255,214,107,${0.3 + pulse * 0.25})`);
      glow.addColorStop(1, "rgba(255,184,48,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(cx - r * 3, cy - r * 3, r * 6, r * 6);
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = open ? "#0c0a22" : "#8f97c2";
    ctx.fill();
    ctx.lineWidth = open ? Math.max(2.5, cell * 0.05) : 2;
    ctx.strokeStyle = open ? "#ffd66b" : "#6870a6";
    ctx.stroke();
    if (!open) {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.7, cy);
      ctx.lineTo(cx + r * 0.7, cy);
      ctx.moveTo(cx, cy - r * 0.7);
      ctx.lineTo(cx, cy + r * 0.7);
      ctx.stroke();
    }
  }
}

/** Kleines Gesicht im Bullauge (Figur-abhängig), blinzelt; froh: Augen zu, erschrocken: große Augen. */
function drawPilot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  { figur, mood, now }: { figur: Figur; mood: "idle" | "happy" | "scared"; now: number },
) {
  const fur = figur === "nutrina" ? "#a8805f" : "#98765a";
  const muzzle = figur === "nutrina" ? "#e7d0ae" : "#dfc4a0";
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const t = (now / 1000) % 20.4;
  const blink = [2.7, 6.6, 6.89, 11.5, 16.1].some((b) => t > b && t < b + 0.16);
  // Kopf, Ohren
  ctx.fillStyle = fur;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + side * r * 0.62, cy - r * 0.55, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.1, r * 0.78, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = muzzle;
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.33, r * 0.42, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Augen
  const eyeY = cy - r * 0.08;
  const closed = mood === "happy" || blink;
  for (const side of [-1, 1]) {
    const ex = cx + side * r * 0.3;
    if (closed) {
      ctx.strokeStyle = "#1c1612";
      ctx.lineWidth = Math.max(1, r * 0.1);
      ctx.beginPath();
      if (mood === "happy") ctx.arc(ex, eyeY + r * 0.06, r * 0.13, Math.PI * 1.1, Math.PI * 1.9);
      else {
        ctx.moveTo(ex - r * 0.13, eyeY);
        ctx.lineTo(ex + r * 0.13, eyeY);
      }
      ctx.stroke();
    } else {
      const big = mood === "scared" ? 1.25 : 1;
      ctx.fillStyle = "#fffaf0";
      ctx.beginPath();
      ctx.arc(ex, eyeY, r * 0.17 * big, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1c1612";
      ctx.beginPath();
      ctx.arc(ex, eyeY, r * (mood === "scared" ? 0.07 : 0.11), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Nase, Zähne
  ctx.fillStyle = "#1c1612";
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.27, r * 0.1, r * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e8b64c";
  ctx.fillRect(cx - r * 0.09, cy + r * 0.38, r * 0.08, r * 0.12);
  ctx.fillRect(cx + r * 0.01, cy + r * 0.38, r * 0.08, r * 0.12);
  if (figur === "nutrina") {
    ctx.fillStyle = "#d4524a";
    ctx.beginPath();
    ctx.arc(cx - r * 0.62, cy - r * 0.72, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRocket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  tilt: number,
  flame: number,
  pilot: { figur: Figur; mood: "idle" | "happy" | "scared"; now: number },
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  const s = size * 0.5;
  // Flamme: Schein, außen rot-orange, Mitte gelb, Kern weiß; die Länge flackert mit `flame` (0 … 1).
  const flameTop = s * 0.6;
  const flameLength = s * (0.75 + flame * 0.55);
  const halo = ctx.createRadialGradient(0, flameTop + flameLength * 0.3, 0, 0, flameTop + flameLength * 0.3, flameLength);
  halo.addColorStop(0, "rgba(255,150,60,.45)");
  halo.addColorStop(1, "rgba(255,90,30,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(-flameLength, flameTop - flameLength * 0.4, flameLength * 2, flameLength * 2);
  for (const [colour, width, length] of [
    ["rgba(255,70,25,.85)", 0.24, 1],
    ["rgba(255,160,50,.95)", 0.16, 0.72],
    ["rgba(255,245,190,1)", 0.08, 0.45],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(-s * width, flameTop);
    ctx.quadraticCurveTo(-s * width * 0.9, flameTop + flameLength * length * 0.55, 0, flameTop + flameLength * length);
    ctx.quadraticCurveTo(s * width * 0.9, flameTop + flameLength * length * 0.55, s * width, flameTop);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
  }
  // Flossen
  ctx.fillStyle = "#5b4fc4";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * s * 0.22, s * 0.1);
    ctx.lineTo(side * s * 0.52, s * 0.62);
    ctx.lineTo(side * s * 0.2, s * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  // Rumpf
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.95);
  ctx.bezierCurveTo(s * 0.42, -s * 0.5, s * 0.34, s * 0.3, s * 0.22, s * 0.62);
  ctx.lineTo(-s * 0.22, s * 0.62);
  ctx.bezierCurveTo(-s * 0.34, s * 0.3, -s * 0.42, -s * 0.5, 0, -s * 0.95);
  ctx.closePath();
  ctx.fillStyle = "#f1f3f7";
  ctx.fill();
  ctx.strokeStyle = "#96b3df";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Spitze und Fenster
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.95);
  ctx.bezierCurveTo(s * 0.2, -s * 0.72, s * 0.28, -s * 0.5, s * 0.3, -s * 0.38);
  ctx.lineTo(-s * 0.3, -s * 0.38);
  ctx.bezierCurveTo(-s * 0.28, -s * 0.5, -s * 0.2, -s * 0.72, 0, -s * 0.95);
  ctx.fillStyle = "#5b4fc4";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -s * 0.08, s * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = "#1b2540";
  ctx.fill();
  drawPilot(ctx, 0, -s * 0.08, s * 0.2, pilot);
  ctx.strokeStyle = "#aab4cf";
  ctx.lineWidth = Math.max(1.5, s * 0.04);
  ctx.beginPath();
  ctx.arc(0, -s * 0.08, s * 0.2, 0, Math.PI * 2);
  ctx.stroke();
  // Glanzlicht auf dem Glas
  ctx.fillStyle = "rgba(255,255,255,.55)";
  ctx.beginPath();
  ctx.ellipse(-s * 0.09, -s * 0.17, s * 0.035, s * 0.07, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Ersatzansicht ohne WebGL: im Funkraum Eingang und Ausgang als Text, sonst der Korridor. */
export default function Rakete2D(props: UniverseViewProps) {
  return (props.task.universeSetup as RaketeSetup).funk ? (
    <Funk2D {...props} />
  ) : (
    <Flug2D {...props} />
  );
}

function Funk2D({ task, state, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as RaketeSetup;
  const funk = setup.funk!;
  const inputs = setup.inputs ?? funkInputs(funk);
  useEffect(() => {
    onReady?.(true);
    return () => onReady?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);
  const label = (index: number) => {
    if (funk.kind === "huffTree" || funk.kind === "huffLengths")
      return `Häufigkeit von ${HUFFMAN_LETTERS[index]}`;
    if (index < inputs.length - 1) {
      if (funk.kind === "find") return "Gesuchter Buchstabe";
      if (funk.kind === "vigenere" || funk.kind === "vigenereDecrypt")
        return "Schlüsselwort";
      if (funk.kind === "known") return "Bekannter Klartext";
      return "Schlüssel";
    }
    return funk.kind === "known" ? "Geheimtext" : "Funkspruch";
  };
  return (
    <div
      className="rakete-view rakete-funk2d"
      role="img"
      aria-label="Funkraum: Eingang und Ausgang"
    >
      <section>
        <h4>Eingang</h4>
        {inputs.map((value, index) => (
          <p key={index} className={index < state.inputIndex ? "is-read" : ""}>
            <small>{label(index)}</small>
            <span>
              {funk.kind === "hammingMessage"
                ? String(value).match(/.{7}/g)!.join(" ")
                : String(value)}
            </span>
          </p>
        ))}
      </section>
      <section>
        <h4>Ausgang</h4>
        {state.output.length ? (
          state.output.map((value, index) => (
            <p key={index} className="is-sent">
              <span>
                {Array.isArray(value) ? JSON.stringify(value) : String(value)}
              </span>
            </p>
          ))
        ) : (
          <p>
            <small>noch nichts gesendet</small>
          </p>
        )}
      </section>
    </div>
  );
}

function Flug2D({
  task,
  state,
  speed,
  onAnimationBusyChange,
  onReady,
}: UniverseViewProps) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const draw = useRef<
    (
      pose: Pose,
      from: RaketeState | null,
      to: RaketeState,
      fade: number,
    ) => void
  >(() => {});
  const shown = useRef<RaketeState | null>(null);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const [overview, setOverview] = useState(false);
  const overviewRef = useRef(overview);
  overviewRef.current = overview;
  const redraw = useRef<() => void>(() => {});
  useEffect(() => redraw.current(), [overview]);
  const initial = useMemo(
    () => createState(task).universe as RaketeState,
    [task],
  );
  const setup = task.universeSetup as RaketeSetup;
  const current = (state.universe ?? initial) as RaketeState;
  const lanes = setup.field[0]?.length ?? 1;
  const top = setup.field.length - 1;

  // Zeichenfunktion und Größenanpassung je Aufgabenrunde.
  useEffect(() => {
    const element = host.current;
    const surface = canvas.current;
    if (!element || !surface) return;
    const ctx = surface.getContext("2d");
    let size = { w: 0, h: 0 };
    let last: {
      pose: Pose;
      from: RaketeState | null;
      to: RaketeState;
      fade: number;
    } | null = null;

    const render = (
      pose: Pose,
      from: RaketeState | null,
      to: RaketeState,
      fade: number,
      now = performance.now(),
    ) => {
      last = { pose, from, to, fade };
      if (!ctx || !size.w || !size.h) return;
      const { w, h } = size;
      const availH = h - LABEL;
      // Zellgröße: nach Breite, im Hochformat zusätzlich so, dass etwa AHEAD Reihen zu sehen sind. Passt das
      // ganze Feld samt Station auf diese Größe oder ist die Übersicht gewählt, zeigt der Rahmen das ganze Feld.
      const rows = top + 1 + STATION_ROWS;
      const across = w / (lanes + 0.8);
      const wholeCell = Math.min(MAX_CELL, across, availH / rows);
      const followCell = Math.max(30, Math.min(MAX_CELL, across, availH / AHEAD));
      const whole = overviewRef.current || wholeCell >= followCell * 0.7;
      const cell = whole ? wholeCell : followCell;
      const visible = availH / cell;
      const cam = whole
        ? (rows - visible) / 2
        : Math.min(
            Math.max(0, top + 1 + STATION_ROWS - visible),
            Math.max(0, pose.row - 2.2),
          );
      const left = (w - cell * lanes) / 2;
      const bottom = availH;
      const px = (lane: number) => left + (lane + 0.5) * cell;
      const py = (row: number) => bottom - (row - cam + 0.5) * cell;

      // Weltraum und ferne Sterne (Parallaxe)
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#14122e");
      sky.addColorStop(1, "#2a2660");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      for (const [nx, ny, nr, rgba] of [
        [0.15, 0.3, 0.55, "rgba(120,70,200,.22)"],
        [0.85, 0.15, 0.5, "rgba(40,120,200,.16)"],
        [0.6, 0.8, 0.45, "rgba(200,80,150,.1)"],
      ] as const) {
        const blob = ctx.createRadialGradient(nx * w, ny * h, 0, nx * w, ny * h, nr * Math.max(w, h) * 0.6);
        blob.addColorStop(0, rgba);
        blob.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = blob;
        ctx.fillRect(0, 0, w, h);
      }
      for (let i = 0; i < 70; i++) {
        const depth = 0.15 + hash(i, 1) * 0.35;
        const x = hash(i, 2) * w;
        const span = h + 40;
        const y =
          (((hash(i, 3) * span + cam * cell * depth) % span) + span) % span;
        ctx.fillStyle = `rgba(255,255,255,${0.15 + hash(i, 4) * 0.4})`;
        ctx.fillRect(x, h - y, 1 + hash(i, 5) * 1.4, 1 + hash(i, 5) * 1.4);
      }

      // Korridor
      ctx.fillStyle = "rgba(150,179,223,.07)";
      ctx.fillRect(left, 0, cell * lanes, bottom);
      ctx.strokeStyle = "rgba(150,179,223,.22)";
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 7]);
      for (let l = 0; l <= lanes; l++) {
        ctx.beginPath();
        ctx.moveTo(left + l * cell, 0);
        ctx.lineTo(left + l * cell, bottom);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      // Reihenmarken im Takt
      ctx.strokeStyle = "rgba(150,179,223,.08)";
      for (let r = Math.floor(cam); r <= cam + visible + 1; r++) {
        const y = py(r) + cell / 2;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(left + cell * lanes, y);
        ctx.stroke();
      }

      // Station in der obersten Reihe
      const stationY = py(top);
      if (stationY > -cell * (STATION_ROWS + 1))
        drawStation(ctx, left, cell, lanes, stationY, setup.station, now);

      // Asteroiden und Sterne
      for (let row = 1; row < top; row++) {
        const y = py(row);
        if (y < -cell || y > availH + cell) continue;
        for (let lane = 0; lane < lanes; lane++) {
          const x = px(lane);
          if (chars(to, row, lane) === "#") {
            const hit = to.crash?.row === row && to.crash.lane === lane;
            ctx.fillStyle = hit ? "rgba(255,77,109,.5)" : "rgba(154,58,106,.28)";
            ctx.fillRect(x - cell / 2 + 1, y - cell / 2 + 1, cell - 2, cell - 2);
            drawAsteroid(ctx, x, y, cell, row, lane);
          }
          const star = chars(to, row, lane) === "*";
          const wasStar = !!from && chars(from, row, lane) === "*";
          if (star || wasStar) {
            const alpha = star ? 1 : 1 - fade;
            const pulse = 1 + Math.sin(now / 420 + lane + row) * 0.06;
            drawStar(
              ctx,
              x,
              y,
              cell * (star ? 1 : 1 + fade * 0.6) * pulse,
              alpha,
              star ? 0 : fade * 1.2,
            );
          }
        }
      }
      // Sterne in der Stationsreihe (selten)
      for (let lane = 0; lane < lanes; lane++) {
        const star = chars(to, top, lane) === "*";
        const wasStar = !!from && chars(from, top, lane) === "*";
        if (star || wasStar)
          drawStar(ctx, px(lane), py(top), cell, star ? 1 : 1 - fade, 0);
      }

      // Rakete: bleibt auf dem Bildschirm etwa gleich hoch, die Welt scrollt
      drawRocket(
        ctx,
        px(pose.lane),
        py(pose.row),
        cell * 0.9,
        pose.tilt,
        0.5 + 0.5 * Math.sin(now / 70),
        {
          figur: getFigur(),
          mood: to.crash ? "scared" : to.docked ? "happy" : "idle",
          now,
        },
      );

      // Spurnummern
      ctx.fillStyle = "#96b3df";
      ctx.font = `600 12px DM Sans Variable, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      for (let l = 0; l < lanes; l++) ctx.fillText(String(l), px(l), h - 5);
    };
    draw.current = render;
    redraw.current = () => {
      if (last) render(last.pose, last.from, last.to, last.fade);
    };

    const resize = () => {
      const { clientWidth, clientHeight } = element;
      if (!clientWidth || !clientHeight) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      surface.width = Math.round(clientWidth * ratio);
      surface.height = Math.round(clientHeight * ratio);
      ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
      size = { w: clientWidth, h: clientHeight };
      const shownState = shown.current ?? initial;
      if (last) render(last.pose, last.from, last.to, last.fade);
      else
        render(
          { lane: shownState.lane, row: shownState.row, tilt: 0 },
          null,
          shownState,
          0,
        );
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    shown.current = null;
    resize();
    onReady?.(true);
    return () => {
      observer.disconnect();
      draw.current = () => {};
      redraw.current = () => {};
      onReady?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  // Vom gezeigten zum neuen Zustand fliegen.
  useEffect(() => {
    const from = shown.current;
    const to = current;
    const rest = (value: RaketeState) => {
      draw.current(
        { lane: value.lane, row: value.row, tilt: 0 },
        null,
        value,
        0,
      );
      shown.current = structuredClone(value);
    };
    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const advanced =
      !!from && to.row === from.row + 1 && Math.abs(to.lane - from.lane) <= 1;
    if (!from || reduced || state.steps === 0 || !advanced) {
      rest(to);
      return;
    }
    const duration = 380 / Math.max(speedRef.current, 0.25);
    const start = performance.now();
    const direction = to.lane - from.lane;
    let frame = 0;
    onAnimationBusyChange(true);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      draw.current(
        {
          lane: from.lane + direction * ease,
          row: from.row + ease,
          tilt: direction * 0.42 * Math.sin(Math.PI * t),
        },
        from,
        to,
        t,
      );
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        rest(to);
        onAnimationBusyChange(false);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      onAnimationBusyChange(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, task]);

  const setup2 = setup;
  const starTotal = initial.field.join("").split("*").length - 1;
  const starNeed =
    setup2.stars === undefined
      ? 0
      : setup2.stars === "all"
        ? starTotal
        : setup2.stars;
  return (
    <div className="rakete-view rakete-flug3d">
      <div className="rakete-flug-bar">
        <div className="rakete-flug-chips" aria-hidden="true">
          {setup2.station !== undefined && (
            <span className="is-goal">Station: Spur {setup2.station}</span>
          )}
          {starNeed > 0 && (
            <span>
              Sterne {current.stars} / {starNeed}
            </span>
          )}
        </div>
        <button
          type="button"
          className="rakete3d-overview"
          aria-pressed={overview}
          onClick={() => setOverview((value) => !value)}
        >
          {overview ? "Mitfliegen" : "Ganzes Feld"}
        </button>
      </div>
      <div
        ref={host}
        className="rakete2d-canvas"
        role="img"
        aria-label={`Raketenflug: Spur ${current.lane}, Reihe ${current.row} von ${top}, ${current.stars} Sterne${current.docked ? ", angedockt" : ""}`}
      >
        <canvas ref={canvas} />
      </div>
    </div>
  );
}
