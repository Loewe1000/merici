// Punkte setzen (GridPointGap) – gemeinsam für Koordinatensystem (coord) und Kästchenpapier (grid):
// Namen wählen (Chips), auf einen Rasterpunkt tippen oder ziehen – rastet ein. Am gesetzten Punkt steht nur der Name.
// Optional werden die gesetzten Punkte der Reihe nach verbunden (Bildfigur).
import { SvgFlag, flagOf } from "./svgFlag";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { GapInput, GridPointGap, Pt } from "../../content/types";
import { useGap, type GapView } from "./gaps";

type XY = [number, number];
type GridPointInput = Extract<GapInput, { kind: "gridpoint" }>;

export interface PlaceGeometry {
  /** Achsen-/Gitterwert → Pixel im SVG */
  toPx: (p: Pt) => XY;
  /** Pixel im SVG → eingerasteter, begrenzter Wert (null = außerhalb) */
  fromPx: (xy: XY) => Pt | null;
  /** Pfeiltaste → nächster Rasterpunkt (null = keine Bewegungstaste) */
  step: (p: Pt, key: string) => Pt | null;
  /** Startpunkt für Pfeiltasten, solange der Punkt noch nicht gesetzt ist */
  start: Pt;
  VW: number;
  VH: number;
}

const samePt = (a: readonly number[] | null, b: readonly number[]) => !!a && Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;

export function usePlace(place: readonly GridPointGap[], geometry: PlaceGeometry) {
  // feste Anzahl je Knoten → die Reihenfolge der Hooks bleibt stabil
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const views = place.map((gap) => useGap(gap, { kind: "gridpoint", value: null } as GridPointInput));
  const [selected, setSelected] = useState(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<number | null>(null);
  const editable = views.some((view) => view.editable);
  const current = views[selected];

  const pointAt = (clientX: number, clientY: number): Pt | null => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return null;
    return geometry.fromPx([((clientX - rect.left) / rect.width) * geometry.VW, ((clientY - rect.top) / rect.height) * geometry.VH]);
  };
  const setPoint = (index: number, value: Pt) => {
    const view = views[index];
    if (!samePt(view.input.value, value)) view.set({ kind: "gridpoint", value });
  };

  const handlers = {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      if (!editable || !current) return;
      const at = pointAt(event.clientX, event.clientY);
      if (!at) return;
      event.preventDefault();
      // Tippen auf einen schon gesetzten Punkt wählt ihn aus (zum Verschieben) – aber nur, wenn der gewählte Punkt
      // schon gesetzt ist; sonst wird der gewählte Punkt dorthin gesetzt (zwei Punkte dürfen zusammenfallen, z. B. P″ auf P′)
      const hit = current.input.value === null ? -1 : views.findIndex((view, i) => i !== selected && view.editable && samePt(view.input.value, at));
      const index = hit >= 0 ? hit : selected;
      if (index !== selected) setSelected(index);
      drag.current = index;
      try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* ohne Capture weiter */ }
      setPoint(index, at);
    },
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      if (drag.current === null) return;
      const at = pointAt(event.clientX, event.clientY);
      if (at) setPoint(drag.current, at);
    },
    onPointerUp: () => {
      if (drag.current === null) return;
      const index = drag.current;
      drag.current = null;
      // nach dem Setzen zum nächsten noch offenen Punkt
      const open = views.findIndex((view, i) => i !== index && view.input.value === null);
      if (open >= 0) setSelected(open);
    },
    onPointerCancel: () => { drag.current = null; },
    onKeyDown: (event: KeyboardEvent<SVGSVGElement>) => {
      if (!editable || !current) return;
      const next = geometry.step(current.input.value ?? geometry.start, event.key);
      if (!next) return;
      event.preventDefault();
      setPoint(selected, next);
    },
  };

  // Auswahl gültig halten (z. B. neue Aufgabe mit weniger Punkten)
  useEffect(() => { if (selected >= views.length) setSelected(0); }, [selected, views.length]);
  // nach dem Prüfen: den ersten falschen Punkt zum Verschieben auswählen
  const marksKey = views.map((view) => view.mark ?? "").join(",");
  useEffect(() => {
    const wrong = views.findIndex((view) => view.mark === "error");
    if (wrong >= 0) setSelected(wrong);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marksKey]);

  return { views, selected, setSelected, editable, current, svgRef, handlers };
}

export type PlaceState = ReturnType<typeof usePlace>;

const stateOf = (view: GapView<GridPointInput>) => {
  if (view.mode === "done" || (view.mode === "solution" && view.ownCorrect)) return "is-ok";
  if (view.mode === "solution") return "is-own-wrong";
  return view.mark === "error" ? "is-error" : "";
};

function Cross({ x, y, className, size = 7 }: { x: number; y: number; className: string; size?: number }) {
  return <path className={className} d={`M ${x - size} ${y - size} L ${x + size} ${y + size} M ${x + size} ${y - size} L ${x - size} ${y + size}`} />;
}

/** Gesetzte Punkte (und im Lösungsmodus die richtigen) samt Verbindungslinien */
export function PlaceLayer({ place, state, toPx, connect }: { place: readonly GridPointGap[]; state: PlaceState; toPx: (p: Pt) => XY; connect?: "open" | "closed" }) {
  const { views, selected } = state;
  const solutionMode = views.some((view) => view.mode === "solution");
  const own = views.map((view) => view.input.value);
  const line = (pts: (Pt | null)[], className: string) => {
    // nur zusammenhängende gesetzte Punkte verbinden
    const segments: string[] = [];
    const n = pts.length;
    const pairs = connect === "closed" && pts.every(Boolean) && n > 2 ? n : n - 1;
    for (let i = 0; i < pairs; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      if (!a || !b) continue;
      const [ax, ay] = toPx(a);
      const [bx, by] = toPx(b);
      segments.push(`M ${ax} ${ay} L ${bx} ${by}`);
    }
    return segments.length ? <path className={className} d={segments.join(" ")} /> : null;
  };
  return (
    <g className="place-layer">
      {connect && solutionMode && views.some((view) => !view.ownCorrect) && line(place.map((gap) => gap.answer), "place-link solution")}
      {connect && line(own, "place-link" + (views.every((view) => view.mode === "done" || (view.mode === "solution" && view.ownCorrect)) ? " is-ok" : solutionMode ? " is-own-wrong" : ""))}
      {place.map((gap, index) => {
        const view = views[index];
        const value = view.input.value;
        const showSolution = view.mode === "solution" && !view.ownCorrect;
        const [sx, sy] = toPx(gap.answer);
        const at = value ? toPx(value) : null;
        // mehrere Punkte an derselben Stelle: Namen nebeneinander
        const before = value ? views.slice(0, index).filter((other) => samePt(other.input.value, value)).map((_, k) => k) : [];
        const shift = before.reduce((sum, k) => sum + (place[k]?.label.length ?? 1) * 11 + 10, 0);
        return (
          <g key={index}>
            {showSolution && (
              <g className="coord-placed is-ok">
                <Cross x={sx} y={sy} className="coord-cross placed" size={8} />
                <SvgFlag x={sx - 15} y={sy - 15} kind="ok" />
                <text className="coord-label placed" x={sx + 10} y={sy - 14}>{gap.label}</text>
              </g>
            )}
            {at && (
              <g className={"coord-placed " + stateOf(view) + (view.editable && selected === index && views.length > 1 ? " selected" : "")}>
                {view.editable && selected === index && <circle className="coord-halo" cx={at[0]} cy={at[1]} r={16} />}
                <Cross x={at[0]} y={at[1]} className="coord-cross placed" size={8} />
                <SvgFlag x={at[0] - 15} y={at[1] - 15} kind={view.index >= 0 ? flagOf(stateOf(view)) : null} />
                <text className="coord-label placed" x={at[0] + 10 + shift} y={at[1] - 14}>{gap.label}</text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Auswahl des Punkts (bei mehreren) */
export function PlaceChips({ place, state }: { place: readonly GridPointGap[]; state: PlaceState }) {
  const { views, selected, setSelected, editable } = state;
  if (!editable || views.length < 2) return null;
  return (
    <div className="coord-chips" role="radiogroup" aria-label="Welchen Punkt setzt du?">
      <span className="coord-chips-label">Punkt:</span>
      {place.map((gap, index) => (
        <button
          key={index}
          type="button"
          role="radio"
          aria-checked={selected === index}
          className={"coord-chip" + (selected === index ? " selected" : "") + (views[index].input.value ? " placed" : "") + (views[index].mark === "error" ? " is-error" : "")}
          onClick={() => setSelected(index)}
          data-keep-enter
        >
          {gap.label}
        </button>
      ))}
    </div>
  );
}

export function PlaceNote({ place, state }: { place: readonly GridPointGap[]; state: PlaceState }) {
  const { editable, current, selected, views } = state;
  if (!editable || !current) return null;
  const many = views.length > 1;
  const anyPlaced = views.some((view) => view.editable && view.input.value !== null);
  if (current.input.value === null) {
    return (
      <>
        <p className="ct-note coord-note">Tippe auf den Gitterpunkt für {place[selected].label}.</p>
        {anyPlaced && <p className="ct-note coord-note place-hint"><span>Schon gesetzten Punkt ändern: oben seinen Namen antippen.</span></p>}
      </>
    );
  }
  return (
    <p className="ct-note coord-note place-hint">
      <span>{many ? `${place[selected].label} ist gewählt: ` : ""}Zum Verschieben ziehen oder eine andere Stelle antippen.{many ? " Anderen Punkt: oben den Namen antippen." : ""}</span>
      <button
        type="button"
        className="place-remove"
        aria-label={`Punkt ${place[selected].label} entfernen`}
        onClick={() => { current.set({ kind: "gridpoint", value: null }); }}
        data-keep-enter
      >
        ✕ {place[selected].label} entfernen
      </button>
    </p>
  );
}
