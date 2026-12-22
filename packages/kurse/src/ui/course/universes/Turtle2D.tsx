import { useEffect, useMemo, useRef } from "react";
import { createState } from "../../../course/engine";
import {
  HALF,
  TURTLE_COLOURS,
  worldTarget,
  type TurtleSeg,
  type TurtleSetup,
  type TurtleState,
} from "../../../course/universes/turtle";
import { turtle as turtleWorld } from "../../../course/universes/turtle";
import type { UniverseViewProps } from "./UniverseView";
import { LOOK_COLORS, pageLook } from "../gardenAssets/nutrottoLook";
import "./turtle.css";

type Pose = { x: number; y: number; heading: number };
type Frame = { lines: TurtleSeg[]; pose: Pose; pen: boolean; cheer?: boolean };

const colourOf = (name?: string) =>
  TURTLE_COLOURS[name ?? "black"] ?? TURTLE_COLOURS.black;

/**
 * Reiter von oben gesehen (2D-Rückfall, im Raum der Schildkröte: Blickrichtung = -y): Nutrotto/Nutrina sitzt hinten links
 * auf dem Panzer. Man sieht den Körper mit kräftigem Schal-Kragen, den Kopf mit kleinen runden Ohren, Schnauze mit
 * Nagezähnen und Schnurrhaaren, den dünnen langen Schwanz und die Pfote am Stift (rot). Nutrina trägt die Blüte am Ohr.
 * Mit dunkler Kontur wie die 3D-Figur, damit sie sich vom Panzer abhebt.
 */
function drawRider(ctx: CanvasRenderingContext2D, r: number, penDown: boolean, ink: string, cheer = false) {
  const look = pageLook();
  const c = LOOK_COLORS[look];
  const line = "#2b2218";
  const bx = -0.34 * r,
    by = 0.3 * r;
  const lift = penDown ? 0 : 0.3 * r;
  const px = -lift * 0.35,
    py = -lift * 0.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const oval = (x: number, y: number, rx: number, ry: number, fill: string, stroke = true) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = r * 0.06;
      ctx.strokeStyle = line;
      ctx.stroke();
    }
  };
  if (cheer) {
    // Jubel: Arme hoch in V-Form (lange Arme mit Pfoten über dem Kopf), Sterne ringsum, Figur etwas angehoben
    for (const [rx, ry, size] of [[-1.05, -1.0, 0.2], [1.05, -0.95, 0.17], [-0.2, -1.45, 0.2], [0.7, -1.35, 0.15], [-1.1, 0.3, 0.14], [1.15, 0.4, 0.15]]) {
      ctx.fillStyle = "#ffd23f";
      ctx.strokeStyle = line;
      ctx.lineWidth = r * 0.03;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = (i % 2 ? 0.45 : 1) * size * r;
        ctx.lineTo(rx * r + Math.cos(a) * rad, ry * r + Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.translate(0, -r * 0.08);
    for (const side of [-1, 1]) {
      for (const [w, colour] of [
        [r * 0.26, line],
        [r * 0.17, c.fur],
      ] as const) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(bx + side * r * 0.3, by - r * 0.1);
        ctx.lineTo(bx + side * r * 0.85, by - r * 0.95);
        ctx.stroke();
      }
      oval(bx + side * r * 0.85, by - r * 1.0, r * 0.14, r * 0.14, c.furDark);
    }
  }
  if (!penDown) {
    ctx.fillStyle = "rgba(20,30,50,0.4)";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Schwanz: dünn, lang, nach hinten geschwungen
  ctx.strokeStyle = line;
  ctx.lineWidth = r * 0.14;
  ctx.beginPath();
  ctx.moveTo(bx + r * 0.05, by + r * 0.38);
  ctx.bezierCurveTo(bx + r * 0.3, by + r * 0.85, bx - r * 0.25, by + r * 0.95, bx + r * 0.1, by + r * 1.15);
  ctx.stroke();
  ctx.strokeStyle = c.furDark;
  ctx.lineWidth = r * 0.07;
  ctx.stroke();
  // Arm zum Stift (mit Kontur)
  if (!cheer)
  for (const [w, colour] of [
    [r * 0.26, line],
    [r * 0.17, c.fur],
  ] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(bx + r * 0.25, by - r * 0.05);
    ctx.lineTo(px - r * 0.1, py + r * 0.05);
    ctx.stroke();
  }
  oval(bx, by, r * 0.36, r * 0.42, c.fur);
  oval(bx, by + r * 0.06, r * 0.2, r * 0.26, c.muzzle, false);
  // Kopf: Ohren (rund, klein), Kopf, Schnauze mit Nagezähnen, Schnurrhaare
  const hx = bx,
    hy = by - r * 0.4;
  oval(hx - r * 0.25, hy - r * 0.02, r * 0.11, r * 0.11, c.furDark);
  oval(hx + r * 0.25, hy - r * 0.02, r * 0.11, r * 0.11, c.furDark);
  if (look === "nutrina") {
    oval(hx - r * 0.25, hy - r * 0.04, r * 0.14, r * 0.14, "#d4524a");
    oval(hx - r * 0.25, hy - r * 0.04, r * 0.055, r * 0.055, "#f2c53d", false);
  }
  oval(hx, hy, r * 0.29, r * 0.27, c.fur);
  oval(hx, hy - r * 0.2, r * 0.15, r * 0.12, c.muzzle);
  oval(hx, hy - r * 0.29, r * 0.05, r * 0.035, "#1d1a17", false);
  ctx.fillStyle = "#f08a24";
  ctx.fillRect(hx - r * 0.05, hy - r * 0.2, r * 0.045, r * 0.09);
  ctx.fillRect(hx + r * 0.005, hy - r * 0.2, r * 0.045, r * 0.09);
  ctx.strokeStyle = "rgba(43,34,24,0.8)";
  ctx.lineWidth = r * 0.03;
  for (const s of [-1, 1])
    for (const d of [-0.07, 0.03]) {
      ctx.beginPath();
      ctx.moveTo(hx + s * r * 0.12, hy - r * 0.2 + d * r);
      ctx.lineTo(hx + s * r * 0.42, hy - r * 0.26 + d * r * 2);
      ctx.stroke();
    }
  // Schal-Kragen um den Hals, so breit wie der Kopf
  ctx.strokeStyle = line;
  ctx.lineWidth = r * 0.22;
  ctx.beginPath();
  ctx.ellipse(bx, by - r * 0.17, r * 0.28, r * 0.1, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = c.scarf;
  ctx.lineWidth = r * 0.15;
  ctx.stroke();
  // Stift (rot) in der Pfote; bei gehobenem Stift versetzt
  oval(px, py, r * 0.16, r * 0.16, "#e8483a");
  oval(px, py, r * 0.08, r * 0.08, ink, false);
  oval(px - r * 0.12, py + r * 0.1, r * 0.1, r * 0.09, c.furDark);
}

/** Zeichnet Papier, Raster, Zielfigur, eigene Linien und die Schildkröte. */
function paint(
  canvas: HTMLCanvasElement,
  frame: Frame,
  target: TurtleSeg[],
  coloured: boolean,
  fence?: number,
) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  if (!width || !height) return;
  if (
    canvas.width !== Math.round(width * ratio) ||
    canvas.height !== Math.round(height * ratio)
  ) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  // Zoom on the figure: target, own lines and turtle, with a margin; never beyond the paper.
  const xs = [
    frame.pose.x,
    ...[...target, ...frame.lines].flatMap((l) => [l.x1, l.x2]),
    ...(fence === undefined ? [] : [-fence, fence]),
  ];
  const ys = [
    frame.pose.y,
    ...[...target, ...frame.lines].flatMap((l) => [l.y1, l.y2]),
    ...(fence === undefined ? [] : [-fence, fence]),
  ];
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const spanX = Math.min(2 * HALF, Math.max(110, (maxX - minX) * 1.3));
  const spanY = Math.min(2 * HALF, Math.max(110, (maxY - minY) * 1.3));
  const cx = Math.max(
    -HALF + spanX / 2,
    Math.min(HALF - spanX / 2, (minX + maxX) / 2),
  );
  const cy = Math.max(
    -HALF + spanY / 2,
    Math.min(HALF - spanY / 2, (minY + maxY) / 2),
  );
  const margin = 16;
  const scale = Math.min(
    (width - 2 * margin) / spanX,
    (height - 2 * margin) / spanY,
  );
  const ox = width / 2 - cx * scale,
    oy = height / 2 + cy * scale;
  const sx = (x: number) => ox + x * scale,
    sy = (y: number) => oy - y * scale;
  ctx.clearRect(0, 0, width, height);
  // Raster alle 50 Einheiten, Achsen kräftiger.
  ctx.lineWidth = 1;
  for (let v = -HALF; v <= HALF; v += 50) {
    ctx.strokeStyle = v === 0 ? "#b7bdc8" : "#e3e8f0";
    ctx.beginPath();
    ctx.moveTo(sx(v), sy(-HALF));
    ctx.lineTo(sx(v), sy(HALF));
    ctx.moveTo(sx(-HALF), sy(v));
    ctx.lineTo(sx(HALF), sy(v));
    ctx.stroke();
  }
  ctx.strokeStyle = "#c9d3e4";
  ctx.strokeRect(sx(-HALF), sy(HALF), 2 * HALF * scale, 2 * HALF * scale);
  ctx.fillStyle = "#8a97b0";
  ctx.font = "10px system-ui, sans-serif";
  ctx.textAlign = "center";
  const labelStep = Math.max(spanX, spanY) > 240 ? 100 : 50;
  for (let v = -HALF; v <= HALF; v += labelStep) {
    if (!v) continue;
    // Nur Zahlen, die vollständig auf der Fläche liegen.
    const half = ctx.measureText(String(v)).width / 2;
    const fits = (x: number, y: number) =>
      x - half >= 0 && x + half <= width && y - 8 >= 0 && y + 2 <= height;
    if (fits(sx(v), sy(0) + 12)) ctx.fillText(String(v), sx(v), sy(0) + 12);
    if (fits(sx(0) + 14, sy(v) + 3)) ctx.fillText(String(v), sx(0) + 14, sy(v) + 3);
  }
  // Zaun: durchgezogener grauer Rahmen mit Pfosten, deutlich vom Ziel getrennt.
  if (fence !== undefined) {
    ctx.save();
    ctx.strokeStyle = "#6f7d94";
    ctx.lineWidth = 3;
    ctx.strokeRect(sx(-fence), sy(fence), 2 * fence * scale, 2 * fence * scale);
    ctx.fillStyle = "#6f7d94";
    const post = Math.max(2, Math.min(4, 2.2 * scale));
    for (let v = -fence; v <= fence + 1e-6; v += 50) {
      ctx.fillRect(sx(v) - post / 2, sy(fence) - post, post, post * 2);
      ctx.fillRect(sx(v) - post / 2, sy(-fence) - post, post, post * 2);
      ctx.fillRect(sx(-fence) - post, sy(v) - post / 2, post * 2, post);
      ctx.fillRect(sx(fence) - post, sy(v) - post / 2, post * 2, post);
    }
    ctx.restore();
  }
  // Eigene Linien.
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const s of frame.lines) {
    ctx.strokeStyle = colourOf(s.colour);
    ctx.beginPath();
    ctx.moveTo(sx(s.x1), sy(s.y1));
    ctx.lineTo(sx(s.x2), sy(s.y2));
    ctx.stroke();
  }
  // Schildkröte: Panzer, Kopf, Beine; der Kopf zeigt in Blickrichtung.
  const { x, y, heading } = frame.pose;
  ctx.save();
  ctx.translate(sx(x), sy(y));
  ctx.rotate((heading * Math.PI) / 180);
  ctx.globalAlpha = frame.pen ? 1 : 0.55;
  const r = Math.max(12, Math.min(30, 0.065 * Math.min(width, height)));
  // Dieselbe Kontur wie beim Reiter (dunkel, gleich dick), damit Schildkröte und Figur ein Stil sind.
  const outline = "#2b2218";
  ctx.lineWidth = r * 0.06;
  ctx.strokeStyle = outline;
  ctx.lineJoin = "round";
  ctx.fillStyle = "#0f8a8a";
  for (const [dx, dy] of [
    [-0.8, -0.65],
    [0.8, -0.65],
    [-0.8, 0.65],
    [0.8, 0.65],
  ]) {
    ctx.beginPath();
    ctx.arc(dx * r, dy * r, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, -r * 1.1, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.85, r, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#13a3a3";
  ctx.fill();
  ctx.lineWidth = r * 0.06;
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.lineWidth = r * 0.04;
  ctx.strokeStyle = "#0b5f5f";
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.6);
  ctx.lineTo(0, r * 0.6);
  ctx.moveTo(-r * 0.5, 0);
  ctx.lineTo(r * 0.5, 0);
  ctx.stroke();
  ctx.restore();
  // Zielfigur: gestrichelt, über dem Panzer, damit die Vorlage lesbar bleibt.
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const s of target) {
    ctx.strokeStyle = coloured ? colourOf(s.colour) : "#27509b";
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(sx(s.x1), sy(s.y1));
    ctx.lineTo(sx(s.x2), sy(s.y2));
    ctx.stroke();
  }
  ctx.restore();
  // Eigene Linien liegen über dem Panzer (bis zum Stiftpunkt lesbar), der Reiter darüber.
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const s of frame.lines) {
    ctx.strokeStyle = colourOf(s.colour);
    ctx.beginPath();
    ctx.moveTo(sx(s.x1), sy(s.y1));
    ctx.lineTo(sx(s.x2), sy(s.y2));
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(sx(x), sy(y));
  ctx.rotate((heading * Math.PI) / 180);
  drawRider(ctx, r, frame.pen, colourOf(frame.lines[frame.lines.length - 1]?.colour), !!frame.cheer);
  ctx.restore();
  // Stiftspitze an der Position.
  if (frame.pen) {
    ctx.fillStyle = colourOf(frame.lines[frame.lines.length - 1]?.colour);
    ctx.beginPath();
    ctx.arc(sx(x), sy(y), 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

const frameOf = (state: TurtleState): Frame => ({
  lines: state.lines,
  pose: { x: state.x, y: state.y, heading: state.heading },
  pen: state.pen,
});

export default function Turtle2D({
  task,
  state,
  speed,
  onAnimationBusyChange,
  onReady,
}: UniverseViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useRef<TurtleState | null>(null);
  const latest = useRef<Frame | null>(null);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const setup = task.universeSetup as TurtleSetup;
  const target = useMemo(() => worldTarget(setup), [setup]);
  const initial = useMemo(
    () => createState(task).universe as TurtleState,
    [task],
  );
  const current = (state.universe ?? initial) as TurtleState;
  const targetRef = useRef({ target, coloured: !!setup.colours, fence: setup.fence });
  targetRef.current = { target, coloured: !!setup.colours, fence: setup.fence };

  const draw = (frame: Frame) => {
    latest.current = frame;
    if (canvas.current)
      paint(
        canvas.current,
        frame,
        targetRef.current.target,
        targetRef.current.coloured,
        targetRef.current.fence,
      );
  };

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const observer = new ResizeObserver(
      () => latest.current && draw(latest.current),
    );
    observer.observe(element);
    onReady?.(true);
    return () => {
      observer.disconnect();
      onReady?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    shown.current = null;
  }, [task]);

  const cheerTimer = useRef(0);
  useEffect(() => {
    const from = shown.current;
    const to = current;
    window.clearTimeout(cheerTimer.current);
    // Jubel, wenn das Bild stimmt: kurz nach dem letzten Schritt; 2,4 s lang (bei reduzierter Bewegung bis zum nächsten Schritt).
    const cheerLater = () => {
      if (!from || state.steps === 0 || !to.lines.length) return;
      if (turtleWorld.goal(to, setup, { output: [], variables: {}, steps: 0 }).length) return;
      cheerTimer.current = window.setTimeout(() => {
        draw({ ...frameOf(to), cheer: true });
        if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
          cheerTimer.current = window.setTimeout(() => draw(frameOf(to)), 2400);
      }, 450);
    };
    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const kind = to.last.kind;
    if (
      !from ||
      reduced ||
      state.steps === 0 ||
      (kind !== "move" && kind !== "turn")
    ) {
      draw(frameOf(to));
      shown.current = structuredClone(to);
      cheerLater();
      return () => window.clearTimeout(cheerTimer.current);
    }
    const amount = Math.abs(to.last.amount);
    const base =
      kind === "move"
        ? 250 + Math.min(amount, 200)
        : 250 + Math.min(amount, 180) / 1.8;
    const duration = Math.min(450, base) / Math.max(speedRef.current, 0.25);
    const grew = to.lines.length > from.lines.length;
    const settled = to.lines.slice(0, grew ? -1 : undefined);
    const start = performance.now();
    let frame = 0;
    onAnimationBusyChange(true);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const x = from.x + (to.x - from.x) * ease,
        y = from.y + (to.y - from.y) * ease;
      const heading =
        from.heading + to.last.amount * (kind === "turn" ? ease : 0);
      const lines = grew
        ? [...settled, { ...to.lines[to.lines.length - 1], x2: x, y2: y }]
        : settled;
      draw({ lines, pose: { x, y, heading }, pen: to.pen });
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        draw(frameOf(to));
        shown.current = structuredClone(to);
        onAnimationBusyChange(false);
        cheerLater();
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      window.clearTimeout(cheerTimer.current);
      cancelAnimationFrame(frame);
      onAnimationBusyChange(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, task]);

  return (
    <div className="turtle-stage">
      <canvas
        ref={canvas}
        role="img"
        aria-label="Zeichenfläche der Schildkröte"
      />
    </div>
  );
}
