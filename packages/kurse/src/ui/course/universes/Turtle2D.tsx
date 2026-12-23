import { useEffect, useMemo, useRef } from "react";
import { createState } from "../../../course/engine";
import {
  turtle as turtleWorld,
  worldTarget,
  type TurtleSetup,
  type TurtleState,
} from "../../../course/universes/turtle";
import type { UniverseViewProps } from "./UniverseView";
import { beiThemaWechsel } from "../welt";
import { male, type Bild2d } from "./turtleBild2d";
import "./turtle.css";

const frameOf = (state: TurtleState): Bild2d => ({
  lines: state.lines,
  pose: { x: state.x, y: state.y, heading: state.heading },
  pen: state.pen,
  colour: state.colour,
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
  const latest = useRef<Bild2d | null>(null);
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

  const draw = (frame: Bild2d) => {
    latest.current = frame;
    if (canvas.current)
      male(
        canvas.current,
        frame,
        targetRef.current.target,
        targetRef.current.coloured,
        targetRef.current.fence,
        parseFloat(getComputedStyle(canvas.current).getPropertyValue("--w-oben")) || 0,
      );
  };

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const neu = () => void (latest.current && draw(latest.current));
    const observer = new ResizeObserver(neu);
    observer.observe(element);
    window.addEventListener("weltrand", neu);
    const abmelden = beiThemaWechsel(neu);
    onReady?.(true);
    return () => {
      observer.disconnect();
      window.removeEventListener("weltrand", neu);
      abmelden();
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
      draw({ lines, pose: { x, y, heading }, pen: to.pen, colour: to.colour });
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
    <div className="turtle-stage w-voll">
      <canvas
        ref={canvas}
        role="img"
        aria-label={`Zeichenfläche der Schildkröte: ${current.lines.length} Linien gezeichnet, Schildkröte bei x = ${Math.round(current.x)}, y = ${Math.round(current.y)}, Blickrichtung ${Math.round(current.heading)} Grad, Stift ${current.pen ? "unten" : "oben"}`}
      />
    </div>
  );
}
