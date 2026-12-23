import { useEffect, useMemo, useRef, useState } from "react";
import type { LagerSetup, LagerState } from "../../../course/universes/lager";
import { createState } from "../../../course/engine";
import { createStage, reducedMotion } from "./stage3d";
import { LagerScene, crateColour, layoutFor } from "./lager3d";
import type { UniverseViewProps } from "./UniverseView";
import "./lager.css";

/**
 * Greifarm-Lager: Hafenlager in 3D (lager3d.ts), randlos im Rahmen der Welt. Ohne WebGL zeigt dieselbe Ansicht den Stand als einfache
 * Zeichnung: Reihe, Stapel, Band, Hilfsregal und Suchbaum.
 */
export default function LagerView({
  task,
  state,
  speed,
  onAnimationBusyChange,
  onReady,
}: UniverseViewProps) {
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<LagerScene | null>(null);
  const shown = useRef<LagerState | null>(null);
  const speedRef = useRef(speed);
  const [fallback, setFallback] = useState(false);
  speedRef.current = speed;
  const setup = task.universeSetup as LagerSetup;
  const initial = useMemo(
    () => createState(task).universe as LagerState,
    [task],
  );
  const current = (state.universe ?? initial) as LagerState;

  // Szene einmal je Aufgabe und Welt aufbauen
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const stage = createStage(element, {
      background: "#cfeaf0",
      rotate: "limited",
      randlos: true,
    });
    if (!stage) {
      setFallback(true);
      onReady?.(true);
      return () => onReady?.(false);
    }
    setFallback(false);
    const scene = new LagerScene(
      stage,
      setup,
      initial,
      {
        nummern: task.available.includes("nodeAt"),
        tauschplatz: task.available.includes("swap"),
      },
    );
    world.current = scene;
    shown.current = null;
    onReady?.(true);
    return () => {
      scene.dispose();
      world.current = null;
      onReady?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  // Vom gezeigten Stand zum neuen bewegen
  useEffect(() => {
    const scene = world.current;
    if (!scene) return;
    const from = shown.current;
    const to = current;
    const still =
      !!from &&
      from.handling === to.handling &&
      from.arm === to.arm &&
      from.row === to.row &&
      from.tower?.at === to.tower?.at;
    if (!from || state.steps === 0 || still || reducedMotion()) {
      if (state.steps === 0) scene.zurueck(to);
      else scene.show(to);
      shown.current = structuredClone(to);
      return;
    }
    const duration =
      scene.durationFor(from, to) / Math.max(speedRef.current, 0.25);
    onAnimationBusyChange(true);
    const cancel = scene.transition(from, to, duration, () => {
      if (world.current !== scene) return;
      shown.current = structuredClone(to);
      onAnimationBusyChange(false);
    });
    return () => {
      cancel();
      onAnimationBusyChange(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, task]);

  // Ende des Laufs: Die Figur in der Kabine jubelt oder legt den Kopf schief.
  const { status } = state;
  useEffect(() => {
    if (status === "success" || status === "error") world.current?.ende(status === "success");
  }, [status, task]);

  if (fallback) return <Lager2D state={current} setup={setup} />;
  return (
    <div
      ref={host}
      className="universe-canvas w-voll"
      role="img"
      aria-label={label(current)}
    />
  );
}

/** Kurze Beschreibung für Vorleseprogramme */
function label(state: LagerState) {
  const parts = ["Greifarm-Lager in 3D"];
  parts.push(`Regal mit ${state.slots.length} Plätzen`);
  if (state.stacks?.length) parts.push(`${state.stacks.length} Stapelplätze`);
  if (state.belt) parts.push("Förderband");
  if (state.aux) parts.push("Hilfsregal");
  if (state.tower) parts.push(`Sortierturm mit ${state.tower.depth} Ebenen`);
  return parts.join(", ");
}

// ------------------------------------------------------------------ Ersatzansicht ohne WebGL

function Lager2D({ state, setup }: { state: LagerState; setup: LagerSetup }) {
  const layout = layoutFor(setup, state);
  const seen = new Set(state.seen ?? []);
  const max = layout.maxValue;
  const crate = (value: number, key: string | number, tag?: number) => (
    <span
      key={key}
      className="lager-crate"
      style={{
        background: crateColour(value, max),
        height: `${layout.uniform ? 26 : 28 + 36 * Math.min(1, value / max)}px`,
      }}
    >
      <b>{value}</b>
      {tag ? (
        <i className="lager-tag" data-tag={tag}>
          {tag}
        </i>
      ) : null}
    </span>
  );
  const row = (back: boolean) => {
    const length = back ? (state.aux?.length ?? 0) : state.slots.length;
    return Array.from({ length }, (_, i) => {
      const here =
        (state.row === 1) === back &&
        state.arm === i &&
        !(state.tower && state.tower.at >= 0);
      let content: React.ReactNode = null;
      if (back) content = state.aux![i] ? crate(state.aux![i], "c") : null;
      else if (state.piles && state.stacks?.includes(i))
        content = state.piles[i].map((value, k) => crate(value, k));
      else if (state.belt?.slot === i)
        content = (
          <span className="lager-belt-queue" aria-label="Band">
            {state.belt.queue.map((value, k) => crate(value, k))}
          </span>
        );
      else
        content = state.slots[i]
          ? crate(state.slots[i], "c", state.tags?.[i])
          : null;
      return (
        <div
          key={i}
          className={`lager-slot ${here ? "is-arm" : ""} ${state.belt?.slot === i ? "lager-slot-belt" : ""} ${seen.has(`${back ? "a" : "f"}${i}`) ? "is-seen" : ""}`}
        >
          {here && <span className="lager-held">{state.held || "leer"}</span>}
          <div className="lager-pile">{content}</div>
          <small>
            {state.belt?.slot === i
              ? "Band"
              : state.stacks?.includes(i)
                ? `${i} (Stapel)`
                : i}
          </small>
        </div>
      );
    });
  };
  const levels = state.tower
    ? Array.from({ length: state.tower.depth }, (_, level) =>
        Array.from({ length: 2 ** level }, (_, k) => 2 ** level - 1 + k),
      )
    : [];
  return (
    <div className="lager-2d" aria-label="Lager in 2D">
      {state.tower && (
        <div className="lager-tower" aria-label="Sortierturm">
          {levels.map((nodes, level) => (
            <div key={level} className="lager-tower-row">
              {nodes.map((i) => (
                <span
                  key={i}
                  className={`lager-node ${state.tower!.at === i ? "is-arm" : ""} ${state.tower!.nodes[i] ? "is-full" : ""} ${seen.has(`n${i}`) ? "is-seen" : ""}`}
                  style={
                    state.tower!.nodes[i]
                      ? { background: crateColour(state.tower!.nodes[i], max) }
                      : undefined
                  }
                >
                  {state.tower!.nodes[i] ? <b>{state.tower!.nodes[i]}</b> : null}
                </span>
              ))}
            </div>
          ))}
          {state.tower.at >= 0 && (
            <small>Im Turm{state.held ? ` mit Kiste ${state.held}` : ""}</small>
          )}
        </div>
      )}
      <div className="lager-fallback">{row(false)}</div>
      {state.aux && (
        <>
          <small className="lager-row-name">Hilfsregal</small>
          <div className="lager-fallback">{row(true)}</div>
        </>
      )}
    </div>
  );
}
