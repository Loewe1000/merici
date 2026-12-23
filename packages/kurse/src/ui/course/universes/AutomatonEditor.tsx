import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { Task } from "../../../course/engine";
import type {
  AutomatonDef,
  AutomatonTransition,
} from "../../../course/universes/automatTypes";
import {
  CANVAS_H,
  CANVAS_W,
  STATE_R,
  addState,
  blockers,
  clearCell,
  edgeGeometry,
  findCell,
  groupEdges,
  loopSide,
  type LoopSide,
  moveState,
  nameLines,
  parseValue,
  pushHistory,
  type EditorSetup,
  readSetup,
  removeEdge,
  removeState,
  removeTransition,
  renameState,
  segmentsCross,
  serialize,
  setCell,
  setStart,
  setTransition,
  stateName,
  toggleAccepting,
  transitionLabel,
  usedSymbols,
} from "./automatonModel";
import GrammarEditor from "./GrammarEditor";
import { onTrace, sendDef, type TraceDetail } from "./automatBus";
import "./automat.css";

/**
 * Editor of the "automaton" language: the value is the automaton as JSON
 * (`AutomatonDef`, see lib/universes/automatTypes.ts). Two views on the same
 * data: an SVG state graph and a transition table.
 *
 * Graph: states are circles (accepting = double circle, start = incoming arrow).
 * Drag a state to move it. "Übergang" (or the handle of the selected state)
 * connects a source with a target; the label is then picked as chips below.
 * Keyboard: Tab through states and arrows, Enter selects, N adds a state,
 * Entf deletes, E toggles accepting, S sets start, T starts a transition,
 * arrow keys move, Strg/Cmd+Z undoes.
 */
export interface AutomatonEditorProps {
  task: Task;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

type Selection =
  | { kind: "state"; id: string }
  | { kind: "edge"; from: string; to: string }
  | null;

/** Font size that keeps a state name (in one or two lines) inside its circle. */
const nameSize = (lines: string[]) =>
  Math.max(
    12,
    Math.min(
      lines.length > 1 ? 15 : 22,
      Math.round((2 * STATE_R - 8) / (Math.max(1, ...lines.map((l) => l.length)) * 0.58)),
    ),
  );
const squeeze = (line: string, size: number) =>
  line.length * size * 0.58 > 2 * STATE_R - 6
    ? { textLength: 2 * STATE_R - 8, lengthAdjust: "spacingAndGlyphs" as const }
    : {};

const KIND_LABEL = {
  dea: "DEA",
  mealy: "Mealy-Automat",
  keller: "Kellerautomat",
} as const;

/** Grammar tasks (document kind "grammatik") get the grammar form, all others the graph editor. */
export default function AutomatonEditor(props: AutomatonEditorProps) {
  const grammar = useMemo(
    () => !!readSetup(props.task.universeSetup).grammar,
    [props.task.universeSetup],
  );
  return grammar ? <GrammarEditor {...props} /> : <GraphEditor {...props} />;
}

function GraphEditor({
  task,
  value,
  disabled,
  onChange,
}: AutomatonEditorProps) {
  const setup = useMemo(
    () => readSetup(task.universeSetup),
    [task.universeSetup],
  );
  const initial = useMemo(() => parseValue(value, setup), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [def, setDefState] = useState<AutomatonDef>(initial.def);
  const defRef = useRef(def);
  const [history, setHistory] = useState<AutomatonDef[]>([]);
  const lastEmitted = useRef(initial.valid ? value : serialize(initial.def));
  const [view, setView] = useState<"graph" | "table" | "definition">("graph");
  const [trace, setTrace] = useState<TraceDetail | null>(null);
  const [aspect, setAspect] = useState(CANVAS_W / CANVAS_H);
  const [completing, setCompleting] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const [low, setLow] = useState(false);
  const [help, setHelp] = useState<boolean | null>(null);
  const [selection, setSelection] = useState<Selection>(null);
  const [connect, setConnect] = useState<{ from: string | null } | null>(null);
  const [preview, setPreview] = useState<{
    from: string;
    x: number;
    y: number;
  } | null>(null);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const svg = useRef<SVGSVGElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const focusId = useRef<string | null>(null);

  const setDef = (next: AutomatonDef) => {
    defRef.current = next;
    setDefState(next);
  };
  const emit = (next: AutomatonDef) => {
    const text = serialize(next);
    lastEmitted.current = text;
    onChange(text);
  };
  /** Applies a change, records the previous version for undo and tells the parent. */
  const commit = (
    next: AutomatonDef,
    before: AutomatonDef = defRef.current,
  ) => {
    if (next === before) return;
    setHistory((stack) => pushHistory(stack, before));
    setDef(next);
    emit(next);
  };
  const undo = () => {
    if (disabled || !history.length) return;
    const previous = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setDef(previous);
    emit(previous);
    setSelection(null);
    setConnect(null);
    say("Rückgängig gemacht");
  };
  const say = (text: string) => setMessage(text);

  // First mount with empty or invalid value: hand the start automaton to the parent.
  useEffect(() => {
    if (!initial.valid) onChange(lastEmitted.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The parent replaced the text (reset, loading another draft).
  useEffect(() => {
    if (value === lastEmitted.current) return;
    const parsed = parseValue(value, setup);
    setDef(parsed.def);
    setHistory([]);
    setSelection(null);
    setConnect(null);
    lastEmitted.current = parsed.valid ? value : serialize(parsed.def);
    if (!parsed.valid) onChange(lastEmitted.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    if (!focusId.current) return;
    const target = root.current?.querySelector<SVGGElement>(
      `[data-state="${CSS.escape(focusId.current)}"]`,
    );
    focusId.current = null;
    target?.focus();
  });

  // Locked and squeezed (next to the question): only the graph, so it stays fully visible.
  const compact = disabled && low;
  const shownView = compact ? "graph" : view;
  useEffect(() => {
    const element = root.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() =>
      setLow(element.clientHeight > 0 && element.clientHeight < 420),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => onTrace(setTrace), []);
  useEffect(() => {
    sendDef(def);
  }, [def]);
  useEffect(() => () => sendDef(null), []);
  useEffect(() => setTrace(null), [def]);
  useEffect(() => {
    const element = wrap.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const { clientWidth, clientHeight } = element;
      if (clientWidth > 40 && clientHeight > 40) {
        const next = Math.round((clientWidth / clientHeight) * 20) / 20;
        setAspect((old) => (old === next ? old : next));
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [shownView]);

  const symbols = useMemo(() => {
    const list = [...setup.alphabet];
    for (const used of usedSymbols(def))
      if (!list.includes(used)) list.push(used);
    return list;
  }, [setup.alphabet, def]);

  const edges = useMemo(() => groupEdges(def), [def]);
  const describe = (symbol: string) =>
    setup.labels[symbol] ? `${symbol} (${setup.labels[symbol]})` : symbol;
  const position = (id: string) => def.states.find((state) => state.id === id);

  const selectedState =
    selection?.kind === "state" ? position(selection.id) : undefined;

  // ---- editing actions ------------------------------------------------------
  const addAt = (at?: { x: number; y: number }) => {
    if (disabled) return;
    if (setup.maxStates && defRef.current.states.length >= setup.maxStates) {
      setNotice(`Höchstens ${setup.maxStates} Zustände erlaubt.`);
      say(`Höchstens ${setup.maxStates} Zustände erlaubt`);
      return;
    }
    setNotice("");
    const result = addState(defRef.current, at);
    commit(result.def);
    setSelection({ kind: "state", id: result.id });
    focusId.current = result.id;
    say(`Zustand ${result.id} hinzugefügt`);
  };
  const deleteSelection = () => {
    if (disabled || !selection) return;
    if (selection.kind === "state") {
      if (defRef.current.states.length <= 1) {
        say("Der letzte Zustand bleibt erhalten");
        setNotice("Ein Automat braucht mindestens einen Zustand.");
        return;
      }
      const name = stateName(defRef.current, selection.id);
      commit(removeState(defRef.current, selection.id));
      say(`Zustand ${name} gelöscht`);
    } else {
      commit(removeEdge(defRef.current, selection.from, selection.to));
      say("Übergang gelöscht");
    }
    setNotice("");
    setSelection(null);
  };
  const rename = (id: string, name: string) => {
    const next = renameState(defRef.current, id, name);
    if (!next) {
      setNotice(
        name.trim()
          ? "Diesen Namen gibt es schon."
          : "Ein Zustand braucht einen Namen.",
      );
      return false;
    }
    setNotice("");
    commit(next);
    return true;
  };
  const beginConnect = (from: string | null) => {
    if (disabled) return;
    setConnect({ from });
    say(from ? "Ziel anklicken" : "Quelle anklicken");
  };
  /** A state was clicked/activated. */
  const activate = (id: string) => {
    if (connect) {
      if (!connect.from) {
        setConnect({ from: id });
        setSelection({ kind: "state", id });
        say("Ziel anklicken");
      } else {
        setConnect(null);
        setSelection({ kind: "edge", from: connect.from, to: id });
        say(
          `Übergang von ${stateName(defRef.current, connect.from)} nach ${stateName(defRef.current, id)}: Beschriftung wählen`,
        );
      }
      return;
    }
    setSelection({ kind: "state", id });
  };

  // ---- pointer handling -------------------------------------------------------
  const toCanvas = (clientX: number, clientY: number) => {
    const element = svg.current;
    const matrix = element?.getScreenCTM();
    if (!element || !matrix) return { x: 0, y: 0 };
    const point = element.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const mapped = point.matrixTransform(matrix.inverse());
    return { x: mapped.x, y: mapped.y };
  };
  const drag = useRef<{
    id: string;
    clientX: number;
    clientY: number;
    offsetX: number;
    offsetY: number;
    before: AutomatonDef;
    moved: boolean;
  } | null>(null);

  const stateDown = (event: ReactPointerEvent<SVGGElement>, id: string) => {
    event.stopPropagation();
    const state = position(id);
    if (!state) return;
    const point = toCanvas(event.clientX, event.clientY);
    drag.current = {
      id,
      clientX: event.clientX,
      clientY: event.clientY,
      offsetX: point.x - state.x,
      offsetY: point.y - state.y,
      before: defRef.current,
      moved: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const stateMove = (event: ReactPointerEvent<SVGGElement>) => {
    const current = drag.current;
    if (!current || disabled) return;
    if (
      !current.moved &&
      Math.hypot(
        event.clientX - current.clientX,
        event.clientY - current.clientY,
      ) < 5
    )
      return;
    current.moved = true;
    const point = toCanvas(event.clientX, event.clientY);
    setDef(
      moveState(
        defRef.current,
        current.id,
        point.x - current.offsetX,
        point.y - current.offsetY,
      ),
    );
  };
  const stateUp = (event: ReactPointerEvent<SVGGElement>, id: string) => {
    const current = drag.current;
    drag.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    if (!current) return;
    if (current.moved && !disabled) {
      const next = defRef.current;
      setDef(current.before);
      commit(next, current.before);
      setSelection({ kind: "state", id });
    } else activate(id);
  };

  const handleDrag = useRef<{
    from: string;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);
  const viewBox = useRef(`0 0 ${CANVAS_W} ${CANVAS_H}`);
  const handleDown = (event: ReactPointerEvent<SVGGElement>, id: string) => {
    event.stopPropagation();
    if (disabled) return;
    handleDrag.current = {
      from: id,
      x: event.clientX,
      y: event.clientY,
      moved: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const handleMove = (event: ReactPointerEvent<SVGGElement>) => {
    const current = handleDrag.current;
    if (!current) return;
    if (
      !current.moved &&
      Math.hypot(event.clientX - current.x, event.clientY - current.y) < 6
    )
      return;
    current.moved = true;
    const point = toCanvas(event.clientX, event.clientY);
    setPreview({ from: current.from, ...point });
  };
  const handleUp = (event: ReactPointerEvent<SVGGElement>) => {
    const current = handleDrag.current;
    handleDrag.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    setPreview(null);
    if (!current) return;
    if (!current.moved) {
      beginConnect(current.from);
      return;
    }
    const point = toCanvas(event.clientX, event.clientY);
    let target: string | null = null;
    let best = STATE_R + 12;
    for (const state of defRef.current.states) {
      const distance = Math.hypot(state.x - point.x, state.y - point.y);
      if (distance < best) {
        best = distance;
        target = state.id;
      }
    }
    if (target) {
      setSelection({ kind: "edge", from: current.from, to: target });
      say("Beschriftung wählen");
    }
  };

  // On touch screens the click that follows a tap is hit-tested again, after the
  // canvas may have been resized. Only trust where the pointer went down.
  const pressed = useRef<EventTarget | null>(null);
  const backgroundDoubleClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (disabled || event.target !== event.currentTarget) return;
    if (pressed.current !== event.currentTarget) return;
    addAt(toCanvas(event.clientX, event.clientY));
  };
  const backgroundClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (event.target !== event.currentTarget) return;
    if (pressed.current !== event.currentTarget) return;
    if (connect) setConnect(null);
    setSelection(null);
  };

  // ---- keyboard ----------------------------------------------------------------
  const isField = (target: EventTarget) =>
    target instanceof HTMLElement &&
    ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName);
  const rootKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (isField(event.target)) return;
    if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "z" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      undo();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || disabled) return;
    if (event.key === "Escape") {
      setConnect(null);
      setSelection(null);
    } else if (event.key === "Delete" || event.key === "Backspace") {
      if (selection) {
        event.preventDefault();
        deleteSelection();
      }
    } else if (event.key.toLowerCase() === "n" && view === "graph") {
      event.preventDefault();
      addAt();
    }
  };
  const stateKey = (event: ReactKeyboardEvent<SVGGElement>, id: string) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    const handled = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    if (key === "enter" || key === " ") {
      handled();
      activate(id);
      return;
    }
    if (disabled) return;
    if (key === "e" && def.kind !== "mealy") {
      handled();
      commit(toggleAccepting(defRef.current, id));
      say(
        `${stateName(def, id)} ${position(id)?.accepting ? "ist kein Endzustand mehr" : "ist Endzustand"}`,
      );
    } else if (key === "s") {
      handled();
      commit(setStart(defRef.current, id));
      say(`${stateName(def, id)} ist Startzustand`);
    } else if (key === "t") {
      handled();
      setSelection({ kind: "state", id });
      beginConnect(id);
    } else if (key.startsWith("arrow")) {
      handled();
      const state = position(id);
      if (!state) return;
      const step = event.shiftKey ? 10 : 25;
      const dx = key === "arrowleft" ? -step : key === "arrowright" ? step : 0;
      const dy = key === "arrowup" ? -step : key === "arrowdown" ? step : 0;
      commit(moveState(defRef.current, id, state.x + dx, state.y + dy));
    }
  };

  // ---- rendering helpers ---------------------------------------------------------
  const drafts =
    selection?.kind === "edge" &&
    !edges.some(
      (edge) => edge.from === selection.from && edge.to === selection.to,
    )
      ? [selection]
      : [];
  const edgeKey = (from: string, to: string) => `${from}\u0000${to}`;
  const edgeSet = new Set(edges.map((edge) => edgeKey(edge.from, edge.to)));

  const loopSides = new Map<string, LoopSide>();
  const obstacle = (state: AutomatonDef["states"][number]) => ({
    x: state.x,
    y: state.y,
    loop:
      edgeSet.has(edgeKey(state.id, state.id)) &&
      (loopSides.get(state.id) ?? "top") === "top",
  });
  const straight = edges.filter(
    ({ from, to }) =>
      from !== to &&
      !edgeSet.has(edgeKey(to, from)) &&
      !blockers(
        position(from)!,
        position(to)!,
        def.states.filter((s) => s.id !== from && s.id !== to),
      ).length,
  );
  const geometry = (from: string, to: string, lines: string[], curved: boolean) => {
    const a = position(from)!,
      b = position(to)!;
    const crosses =
      straight.some((e) => e.from === from && e.to === to) &&
      straight.some((e) =>
        segmentsCross(a, b, position(e.from)!, position(e.to)!),
      );
    return edgeGeometry(
      obstacle(a),
      obstacle(b),
      from === to,
      curved,
      STATE_R,
      def.states.filter((s) => s.id !== from && s.id !== to).map(obstacle),
      crosses ? 0.3 : 0.5,
      lines.length,
      Math.max(1, ...lines.map((line) => line.length)),
      loopSides.get(from),
    );
  };

  // Each loop goes to a side that no arrow arrives at or leaves from. Chosen one by
  // one, so that arcs already know which loops stay on top.
  for (const state of def.states) {
    if (
      !edgeSet.has(edgeKey(state.id, state.id)) &&
      !drafts.some((d) => d.from === state.id && d.to === state.id)
    )
      continue;
    const ports = [...edges, ...drafts].flatMap(({ from, to }) => {
      if (from === to || (from !== state.id && to !== state.id)) return [];
      const curved = edgeSet.has(edgeKey(to, from));
      return [geometry(from, to, [""], curved).ports![from === state.id ? 0 : 1]];
    });
    if (def.start === state.id) ports.push({ x: -1, y: 0 });
    loopSides.set(
      state.id,
      loopSide(state, ports, def.states.filter((s) => s.id !== state.id)),
    );
  }

  const renderEdge = (
    from: string,
    to: string,
    lines: string[],
    draft = false,
  ) => {
    const a = position(from),
      b = position(to);
    if (!a || !b) return null;
    const loop = from === to;
    const curved =
      !loop &&
      (edgeSet.has(edgeKey(to, from)) ||
        (draft && edgeSet.has(edgeKey(to, from))));
    const geo = geometry(from, to, lines, curved);
    const selected =
      selection?.kind === "edge" &&
      selection.from === from &&
      selection.to === to;
    const text = lines.join("; ") || "noch ohne Beschriftung";
    const label = `Übergang von ${a.name} nach ${b.name}: ${text}`;
    const active = trace?.state === to && trace.previous === from;
    const open = () => {
      if (connect) return;
      setSelection({ kind: "edge", from, to });
    };
    return (
      <g
        key={`${draft ? "d" : "e"}-${from}-${to}`}
        className={`automat-edge ${selected ? "is-selected" : ""} ${draft ? "is-draft" : ""} ${active ? "is-active" : ""}`}
        role="button"
        tabIndex={0}
        aria-label={label}
        aria-pressed={selected}
        onClick={(event) => {
          event.stopPropagation();
          const down = pressed.current;
          if (down && !event.currentTarget.contains(down as Node)) return;
          open();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            event.stopPropagation();
            open();
          }
        }}
      >
        <path d={geo.d} className="automat-edge-hit" />
        {active && <path d={geo.d} className="automat-edge-glow" />}
        <path
          d={geo.d}
          className="automat-edge-line"
          markerEnd={
            selected || active
              ? "url(#automat-arrow-sel)"
              : "url(#automat-arrow)"
          }
        />
        {lines.length > 0 && (
          <text
            x={geo.labelX}
            y={geo.labelY}
            className="automat-edge-label"
            textAnchor={geo.anchor}
          >
            {lines.map((line, i) => (
              <tspan key={i} x={geo.labelX} dy={i === 0 ? 0 : 22}>
                {line}
              </tspan>
            ))}
          </text>
        )}
      </g>
    );
  };

  // Fit the states to the box the canvas really has (it fills the editor column): the
  // view is frozen while dragging to avoid jumps. The top gets extra room for loop labels.
  if (!drag.current && !handleDrag.current) {
    if (!def.states.length) viewBox.current = `0 0 ${CANVAS_W} ${CANVAS_H}`;
    else {
      const xs = def.states.map((state) => state.x),
        ys = def.states.map((state) => state.y);
      // Rand um die Kreise: links Platz für den Startpfeil, sonst nur für Griff und Leuchten, damit der Graph groß bleibt.
      const pad = 72;
      let left = Math.min(...def.states.map((state) => state.x - (state.id === def.start ? 95 : pad))),
        top = Math.min(...ys) - pad,
        right = Math.max(...xs) + pad,
        bottom = Math.max(...ys) + pad;
      // Arcs around states and stacked loop labels may reach further.
      for (const edge of edges) {
        const curved = edge.from !== edge.to && edgeSet.has(edgeKey(edge.to, edge.from));
        const geo = geometry(edge.from, edge.to, edge.lines, curved);
        const loop = edge.from === edge.to;
        left = Math.min(left, geo.apex.x - 50);
        right = Math.max(right, geo.apex.x + 50);
        top = Math.min(top, geo.labelY - (loop ? 30 : 40));
        if (loop) {
          const wide = Math.max(1, ...edge.lines.map((line) => line.length)) * 12;
          if (geo.anchor === "end") left = Math.min(left, geo.labelX - wide);
          if (geo.anchor === "start") right = Math.max(right, geo.labelX + wide);
        }
        bottom = Math.max(bottom, geo.labelY + edge.lines.length * 22 + 8, geo.apex.y + 30);
      }
      let width = right - left,
        height = bottom - top;
      const targetWidth = Math.max(width, height * aspect, 480);
      const targetHeight = targetWidth / aspect;
      left -= (targetWidth - width) / 2;
      top -= (targetHeight - height) / 2;
      viewBox.current = `${Math.round(left)} ${Math.round(top)} ${Math.round(targetWidth)} ${Math.round(targetHeight)}`;
    }
  }
  const renderGraph = () => (
    <div className="automat-canvas-wrap" ref={wrap}>
      <svg
        ref={svg}
        className="automat-canvas"
        viewBox={viewBox.current}
        role="group"
        aria-label={`Zustandsgraph mit ${def.states.length} Zuständen. Taste N fügt einen Zustand hinzu.`}
        onPointerDownCapture={(event) => (pressed.current = event.target)}
        onDoubleClick={backgroundDoubleClick}
        onClick={backgroundClick}
      >
        <defs>
          <marker
            id="automat-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerUnits="userSpaceOnUse"
            markerWidth="21"
            markerHeight="21"
            orient="auto-start-reverse"
          >
            <path d="M 0 0.6 L 10 5 L 0 9.4 L 2.4 5 z" className="automat-tip" />
          </marker>
          <marker
            id="automat-arrow-sel"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerUnits="userSpaceOnUse"
            markerWidth="21"
            markerHeight="21"
            orient="auto-start-reverse"
          >
            <path d="M 0 0.6 L 10 5 L 0 9.4 L 2.4 5 z" className="automat-tip is-sel" />
          </marker>
          <pattern
            id="automat-grid"
            width="50"
            height="50"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="25" cy="25" r="2.2" className="automat-dot" />
          </pattern>
          <radialGradient id="automat-ball" cx="0.38" cy="0.3" r="0.85">
            <stop offset="0" className="automat-ball-1" />
            <stop offset="1" className="automat-ball-2" />
          </radialGradient>
          <radialGradient id="automat-glow" cx="0.42" cy="0.36" r="0.8">
            <stop offset="0" className="automat-glow-1" />
            <stop offset="1" className="automat-glow-2" />
          </radialGradient>
        </defs>
        <rect
          x={-2 * CANVAS_W}
          y={-2 * CANVAS_H}
          width={5 * CANVAS_W}
          height={5 * CANVAS_H}
          fill="url(#automat-grid)"
          pointerEvents="none"
        />
        {edges.map((edge) => renderEdge(edge.from, edge.to, edge.lines))}
        {drafts.map((draft) => renderEdge(draft.from, draft.to, [], true))}
        {def.states.map((state) => {
          const isStart = def.start === state.id;
          const selected =
            selection?.kind === "state" && selection.id === state.id;
          const sourcing = connect?.from === state.id;
          const accepting = def.kind !== "mealy" && !!state.accepting;
          const description = [
            `Zustand ${state.name}`,
            isStart ? "Startzustand" : "",
            accepting ? "Endzustand" : "",
          ]
            .filter(Boolean)
            .join(", ");
          return (
            <g
              key={state.id}
              data-state={state.id}
              className={`automat-state ${selected ? "is-selected" : ""} ${sourcing ? "is-source" : ""} ${connect ? "is-connecting" : ""} ${trace?.state === state.id ? "is-active" : ""}`}
              transform={`translate(${state.x} ${state.y})`}
              role="button"
              tabIndex={0}
              aria-label={description}
              aria-pressed={selected}
              onPointerDown={(event) => stateDown(event, state.id)}
              onPointerMove={stateMove}
              onPointerUp={(event) => stateUp(event, state.id)}
              onPointerCancel={() => (drag.current = null)}
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => stateKey(event, state.id)}
            >
              {isStart && (
                <line
                  x1={-STATE_R - 52}
                  y1={0}
                  x2={-STATE_R - 3}
                  y2={0}
                  className="automat-start"
                  markerEnd="url(#automat-arrow)"
                />
              )}
              {trace?.state === state.id && <circle r={STATE_R + 13} className="automat-halo" />}
              <ellipse cx={3} cy={6} rx={STATE_R + 2} ry={STATE_R + 1} className="automat-shade" />
              <circle
                r={STATE_R}
                className="automat-circle"
              />
              {accepting && <circle r={STATE_R - 7} className="automat-ring" />}
              {((lines) => {
                const size = nameSize(lines);
                return (
                  <text
                    className="automat-name"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={size}
                  >
                    {lines.map((line, i) => (
                      <tspan
                        key={i}
                        x={0}
                        y={(i - (lines.length - 1) / 2) * (size + 2)}
                        {...squeeze(line, size)}
                      >
                        {line}
                      </tspan>
                    ))}
                  </text>
                );
              })(nameLines(state.name))}
            </g>
          );
        })}
        {selectedState && !disabled && !connect && (
          <g
            className="automat-handle"
            transform={`translate(${selectedState.x + STATE_R + 16} ${selectedState.y})`}
            role="button"
            aria-label={`Übergang von ${selectedState.name} ziehen`}
            onPointerDown={(event) => handleDown(event, selectedState.id)}
            onPointerMove={handleMove}
            onPointerUp={handleUp}
            onClick={(event) => event.stopPropagation()}
          >
            <circle r={17} className="automat-handle-hit" />
            <circle r={9} className="automat-handle-dot" />
            <path
              d="M -4 0 H 4 M 1 -3 L 4 0 L 1 3"
              className="automat-handle-arrow"
            />
          </g>
        )}
        {preview && position(preview.from) && (
          <line
            x1={position(preview.from)!.x}
            y1={position(preview.from)!.y}
            x2={preview.x}
            y2={preview.y}
            className="automat-preview"
            markerEnd="url(#automat-arrow-sel)"
          />
        )}
      </svg>
    </div>
  );

  // ---- inspector -------------------------------------------------------------------
  const renderInspector = () => {
    if (connect)
      return (
        <div className="automat-inspector" role="status">
          <span>
            {connect.from
              ? `Von ${stateName(def, connect.from)}: Zielzustand anklicken.`
              : "Quellzustand anklicken."}
          </span>
          <button
            type="button"
            className="automat-btn"
            onClick={() => setConnect(null)}
          >
            Abbrechen
          </button>
        </div>
      );
    if (selection?.kind === "state" && selectedState)
      return (
        <div className="automat-inspector">
          <StateName
            key={selectedState.id + selectedState.name}
            name={selectedState.name}
            disabled={disabled}
            onCommit={(name) => rename(selectedState.id, name)}
          />
          <button
            type="button"
            className="automat-btn"
            aria-pressed={def.start === selectedState.id}
            disabled={disabled || def.start === selectedState.id}
            onClick={() => commit(setStart(def, selectedState.id))}
          >
            {def.start === selectedState.id ? "Startzustand" : "Als Start"}
          </button>
          {def.kind !== "mealy" && (
            <button
              type="button"
              className="automat-btn"
              aria-pressed={!!selectedState.accepting}
              disabled={disabled}
              onClick={() => commit(toggleAccepting(def, selectedState.id))}
            >
              Endzustand
            </button>
          )}
          <button
            type="button"
            className="automat-btn"
            disabled={disabled}
            onClick={() => beginConnect(selectedState.id)}
          >
            Übergang von hier
          </button>
          <button
            type="button"
            className="automat-btn is-danger"
            disabled={disabled}
            onClick={deleteSelection}
          >
            Löschen
          </button>
        </div>
      );
    if (selection?.kind === "edge") {
      const { from, to } = selection;
      return (
        <div className="automat-inspector is-edge">
          <div className="automat-edge-head">
            <strong>
              {stateName(def, from)} → {stateName(def, to)}
            </strong>
            <button
              type="button"
              className="automat-btn is-danger"
              disabled={
                disabled || !edges.some((e) => e.from === from && e.to === to)
              }
              onClick={deleteSelection}
            >
              Übergang löschen
            </button>
            <button
              type="button"
              className="automat-btn"
              onClick={() => setSelection(null)}
            >
              Fertig
            </button>
          </div>
          <EdgeEditor
            def={def}
            from={from}
            to={to}
            symbols={symbols}
            setup={setup}
            disabled={disabled}
            commit={commit}
          />
        </div>
      );
    }
    // Die Bedienung steht als kurze Schritte über dem Graphen (renderHowTo).
    return null;
  };

  // Die Anleitung liegt in der festen Fläche unter dem Graphen: Dort steht sie, bis etwas ausgewählt ist, oder auf Wunsch („?“).
  const inspector = renderInspector();
  const howToShown = disabled ? !inspector : (help ?? !inspector);
  const renderHowTo = () =>
    disabled ? (
      <div className="automat-howto" role="note">
        Im Lauf leuchten der aktuelle Zustand und der letzte Übergang.
      </div>
    ) : (
      <div className="automat-howto" role="note">
        Doppelt tippen oder „+ Zustand“: neuer Zustand. „Übergang“: erst Start,
        dann Ziel antippen.
        {def.kind !== "mealy" && " Zustand antippen, dann „Endzustand“ (Doppelkreis)."}
      </div>
    );

  // ---- "Fehlerzustand ergänzen" (DEA only) ---------------------------------------------
  const missing =
    def.kind === "dea"
      ? def.states.flatMap((state) =>
          setup.alphabet
            .filter((symbol) => !def.transitions.some((t) => t.from === state.id && t.read === symbol))
            .map((symbol) => ({ from: state.id, read: symbol })),
        )
      : [];
  const completeAutomaton = () => {
    let next = def;
    let trap = def.states.find((state) => state.name === "Fehler")?.id;
    if (!trap) {
      if (setup.maxStates && def.states.length >= setup.maxStates) {
        setNotice(`Höchstens ${setup.maxStates} Zustände erlaubt, für den Fehlerzustand ist kein Platz.`);
        setCompleting(false);
        return;
      }
      const added = addState(next);
      trap = added.id;
      next = renameState(added.def, trap, "Fehler") ?? added.def;
    }
    for (const { from, read } of missing) next = setTransition(next, { from, read, to: trap });
    for (const read of setup.alphabet)
      if (!next.transitions.some((t) => t.from === trap && t.read === read))
        next = setTransition(next, { from: trap, read, to: trap });
    setNotice("");
    setCompleting(false);
    commit(next);
    say(`${missing.length} fehlende Übergänge führen jetzt in den Fehlerzustand`);
  };

  const toolbar = (
    <div className="automat-toolbar" role="toolbar" aria-label="Werkzeuge">
      <div className="automat-switch" role="tablist" aria-label="Ansicht">
        {(["graph", "table", "definition"] as const).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={view === item}
            className={view === item ? "is-on" : ""}
            onClick={() => setView(item)}
          >
            {item === "graph" ? "Graph" : item === "table" ? "Tabelle" : "Definition"}
          </button>
        ))}
      </div>
      {view === "graph" && (
        <>
          <button
            type="button"
            className="automat-btn"
            disabled={disabled}
            onClick={() => addAt()}
            title="Zustand hinzufügen (Taste N)"
          >
            + Zustand
          </button>
          <button
            type="button"
            className={`automat-btn ${connect ? "is-on" : ""}`}
            aria-pressed={!!connect}
            disabled={disabled}
            onClick={() =>
              connect
                ? setConnect(null)
                : beginConnect(
                    selection?.kind === "state" ? selection.id : null,
                  )
            }
            title="Übergang zeichnen (Taste T)"
          >
            Übergang
          </button>
          <button
            type="button"
            className="automat-btn is-danger"
            disabled={disabled || !selection}
            onClick={deleteSelection}
            title="Auswahl löschen (Entf)"
          >
            Löschen
          </button>
        </>
      )}
      {missing.length > 0 && !setup.complete && !disabled && view !== "definition" && (
        <button
          type="button"
          className={`automat-btn ${completing ? "is-on" : ""}`}
          aria-expanded={completing}
          title="Legt einen Zustand „Fehler“ an, der alle fehlenden Zeichen auffängt, damit jedes Zeichen einen Pfeil hat."
          onClick={() => setCompleting((on) => !on)}
        >
          Fehlerzustand ergänzen
        </button>
      )}
      <button
        type="button"
        className="automat-btn"
        disabled={disabled || !history.length}
        onClick={undo}
        title="Rückgängig (Strg/Cmd+Z)"
      >
        ↶ Rückgängig
      </button>
      {view === "graph" && !disabled && (
        <button
          type="button"
          className="automat-btn"
          aria-expanded={howToShown}
          aria-label="Hilfe zur Bedienung"
          onClick={() => setHelp(!howToShown)}
        >
          ?
        </button>
      )}
    </div>
  );

  return (
    <div
      className="automat-editor"
      ref={root}
      onKeyDown={rootKey}
      data-kind={def.kind}
      data-compact={compact || undefined}
      data-low={low || undefined}
    >
      <div className="automat-head">
        <strong
          title={
            def.kind === "dea"
              ? "DEA = deterministischer endlicher Automat: Für jedes Zeichen gibt es in jedem Zustand genau einen Weg."
              : def.kind === "mealy"
                ? "Mealy-Automat: Er gibt bei jedem Übergang ein Zeichen aus."
                : "Kellerautomat: Er hat zusätzlich einen Stapel (Keller), in den er Zeichen legt und wieder liest."
          }
        >
          {KIND_LABEL[def.kind]}
        </strong>
        <span className="automat-alphabet is-detail">
          Eingabe: {setup.alphabet.map(describe).join("  ")}
          {def.kind === "mealy" &&
            ` · Ausgabe: ${setup.outputs.map(describe).join("  ")}`}
          {def.kind === "keller" &&
            ` · Keller: ${setup.stackAlphabet.join(" ")} (unten: ${setup.startStack})`}
        </span>
        {setup.maxStates && (
          <span className="automat-alphabet is-detail">
            höchstens {setup.maxStates} Zustände
          </span>
        )}
        {setup.complete && (
          <span className="automat-alphabet is-detail">
            vollständig: für jedes Zeichen ein Pfeil
          </span>
        )}
        {disabled && <span className="automat-lock">nicht änderbar</span>}
      </div>
      {!compact && toolbar}
      {completing && !setup.complete && !compact && missing.length > 0 && (
        <div className="automat-complete" role="group" aria-label="Fehlende Übergänge ergänzen">
          <p>
            Es fehlen {missing.length} {missing.length === 1 ? "Übergang" : "Übergänge"}:{" "}
            {missing
              .slice(0, 6)
              .map((item) => `${stateName(def, item.from)} bei ${item.read}`)
              .join(", ")}
            {missing.length > 6 ? " …" : ""}. Ohne Pfeil bleibt der Automat stecken und lehnt das Wort ab. „Ergänzen“ legt
            einen Zustand „Fehler“ an, der alle fehlenden Zeichen auffängt und nie akzeptiert. Das ändert die Sprache
            des Automaten nicht.
          </p>
          <div className="automat-complete-actions">
            <button type="button" className="automat-btn is-primary" onClick={completeAutomaton}>
              Ergänzen
            </button>
            <button type="button" className="automat-btn" onClick={() => setCompleting(false)}>
              Abbrechen
            </button>
          </div>
        </div>
      )}
      {shownView === "graph" ? (
        <>
          {renderGraph()}
          {!compact && (
            <div className="automat-slot">
              {howToShown && renderHowTo()}
              {inspector}
            </div>
          )}
        </>
      ) : shownView === "definition" ? (
        <DefinitionView def={def} setup={setup} />
      ) : (
        <TableView
          def={def}
          symbols={symbols}
          setup={setup}
          disabled={disabled}
          commit={commit}
          rename={rename}
        />
      )}
      {notice && (
        <p className="automat-notice" role="alert">
          {notice}
        </p>
      )}
      <p className="automat-sr" role="status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}

/** The automaton as a formal tuple, for the upper school. */
function DefinitionView({ def, setup }: { def: AutomatonDef; setup: EditorSetup }) {
  const names = (ids: string[]) => ids.map((id) => stateName(def, id)).join(", ");
  const accepting = def.states.filter((state) => state.accepting).map((state) => state.id);
  const rows = def.transitions.map((t) => {
    const from = stateName(def, t.from);
    const to = stateName(def, t.to);
    if (def.kind === "mealy") return `δ(${from}, ${t.read || "ε"}) = (${to}, ${t.output || "ε"})`;
    if (def.kind === "keller")
      return `δ(${from}, ${t.read || "ε"}, ${t.pop || "ε"}) = (${to}, ${t.push || "ε"})`;
    return `δ(${from}, ${t.read}) = ${to}`;
  });
  const tuple =
    def.kind === "mealy" ? "A = (Z, Σ, Λ, δ, z₀)" : def.kind === "keller" ? "A = (Z, Σ, Γ, δ, z₀, #, F)" : "A = (Z, Σ, δ, z₀, F)";
  return (
    <div className="automat-definition">
      <p className="automat-definition-tuple">{tuple}</p>
      <dl>
        <dt>Zustände Z</dt>
        <dd>{`{ ${names(def.states.map((state) => state.id))} }`}</dd>
        <dt>Eingabealphabet Σ</dt>
        <dd>{`{ ${setup.alphabet.join(", ")} }`}</dd>
        {def.kind === "mealy" && (
          <>
            <dt>Ausgabealphabet Λ</dt>
            <dd>{`{ ${setup.outputs.join(", ")} }`}</dd>
          </>
        )}
        {def.kind === "keller" && (
          <>
            <dt>Kelleralphabet Γ</dt>
            <dd>{`{ ${[setup.startStack, ...setup.stackAlphabet].join(", ")} }`}</dd>
          </>
        )}
        <dt>Startzustand z₀</dt>
        <dd>{stateName(def, def.start)}</dd>
        {def.kind !== "mealy" && (
          <>
            <dt>Endzustände F</dt>
            <dd>{`{ ${names(accepting)} }`}</dd>
          </>
        )}
        <dt>Übergänge δ</dt>
        <dd>
          {rows.length ? (
            <ul>
              {rows.map((row) => (
                <li key={row}>{row}</li>
              ))}
            </ul>
          ) : (
            "noch keine"
          )}
        </dd>
      </dl>
    </div>
  );
}

/** Name field committing on Enter or blur. */
function StateName({
  name,
  disabled,
  onCommit,
}: {
  name: string;
  disabled: boolean;
  onCommit: (name: string) => boolean;
}) {
  const [text, setText] = useState(name);
  const finish = () => {
    if (text === name) return;
    if (!onCommit(text)) setText(name);
  };
  return (
    <label className="automat-name-field">
      <span>Name</span>
      <input
        value={text}
        maxLength={12}
        disabled={disabled}
        onChange={(event) => setText(event.target.value)}
        onBlur={finish}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            finish();
          } else if (event.key === "Escape") setText(name);
        }}
        aria-label="Name des Zustands"
      />
    </label>
  );
}

interface EditorShared {
  def: AutomatonDef;
  symbols: string[];
  setup: ReturnType<typeof readSetup>;
  disabled: boolean;
  commit: (next: AutomatonDef) => void;
}

/** Labels of the transitions between two states (chips for DEA/Mealy, rows for Keller). */
function EdgeEditor({
  def,
  from,
  to,
  symbols,
  setup,
  disabled,
  commit,
}: EditorShared & { from: string; to: string }) {
  const own = def.transitions.filter((t) => t.from === from && t.to === to);
  if (def.kind === "keller") {
    const add = () =>
      commit(
        setTransition(def, {
          from,
          to,
          read:
            setup.alphabet.find(
              (s) => !own.some((t) => t.read === s && !t.pop && !t.push),
            ) ?? "",
          pop: "",
          push: "",
        }),
      );
    return (
      <div className="automat-rows">
        {own.map((t, i) => (
          <KellerRow
            key={`${i}:${t.read}:${t.pop}:${t.push}`}
            def={def}
            t={t}
            symbols={symbols}
            setup={setup}
            disabled={disabled}
            commit={commit}
          />
        ))}
        <button
          type="button"
          className="automat-btn"
          disabled={disabled}
          onClick={add}
        >
          + Übergang (lesen, entnehmen, ablegen)
        </button>
      </div>
    );
  }
  return (
    <div className="automat-rows">
      <div
        className="automat-chips"
        role="group"
        aria-label="Eingabesymbole dieser Kante"
      >
        {symbols.map((symbol) => {
          const existing = findCell(def, from, symbol);
          const on = existing?.to === to;
          const other = existing && !on ? stateName(def, existing.to) : "";
          return (
            <button
              key={symbol}
              type="button"
              className={`automat-chip ${on ? "is-on" : ""} ${other ? "is-other" : ""}`}
              aria-pressed={on}
              disabled={disabled}
              title={
                other
                  ? `${symbol} führt bisher nach ${other}; Klick leitet um`
                  : setup.labels[symbol]
              }
              onClick={() =>
                commit(
                  on
                    ? clearCell(def, from, symbol)
                    : setTransition(def, {
                        from,
                        to,
                        read: symbol,
                        output: existing?.output ?? setup.outputs[0] ?? "",
                      }),
                )
              }
            >
              {symbol}
              {other && <small> → {other}</small>}
            </button>
          );
        })}
      </div>
      {def.kind === "mealy" &&
        own.map((t) => (
          <div key={t.read} className="automat-outrow">
            <span className="automat-outlabel">
              {t.read} <i aria-hidden="true">/</i> Ausgabe
            </span>
            <div
              className="automat-chips"
              role="group"
              aria-label={`Ausgabe bei ${t.read}`}
            >
              {setup.outputs.map((out) => (
                <button
                  key={out}
                  type="button"
                  className={`automat-chip ${t.output === out ? "is-on" : ""}`}
                  aria-pressed={t.output === out}
                  disabled={disabled}
                  onClick={() =>
                    commit(setTransition(def, { ...t, output: out }))
                  }
                >
                  {out}
                </button>
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}

function KellerRow({
  def,
  t,
  symbols,
  setup,
  disabled,
  commit,
}: EditorShared & { t: AutomatonTransition }) {
  const replace = (patch: Partial<AutomatonTransition>) =>
    commit(setTransition(removeTransition(def, t), { ...t, ...patch }));
  const stack = [
    ...new Set([
      ...setup.stackAlphabet,
      setup.startStack,
      ...(t.pop ? [t.pop] : []),
    ]),
  ];
  return (
    <div className="automat-keller-row">
      <label>
        <span>lesen</span>
        <select
          value={t.read}
          disabled={disabled}
          onChange={(event) => replace({ read: event.target.value })}
        >
          <option value="">ε</option>
          {symbols.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>entnehmen</span>
        <select
          value={t.pop ?? ""}
          disabled={disabled}
          onChange={(event) => replace({ pop: event.target.value })}
        >
          <option value="">ε</option>
          {stack.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <PushField
        value={t.push ?? ""}
        disabled={disabled}
        onCommit={(push) => replace({ push })}
      />
      <button
        type="button"
        className="automat-btn is-danger"
        disabled={disabled}
        aria-label={`Übergang ${transitionLabel(def, t)} entfernen`}
        onClick={() => commit(removeTransition(def, t))}
      >
        ×
      </button>
    </div>
  );
}

function PushField({
  value,
  disabled,
  onCommit,
}: {
  value: string;
  disabled: boolean;
  onCommit: (value: string) => void;
}) {
  const [text, setText] = useState(value);
  const finish = () => {
    if (text !== value) onCommit(text.trim());
  };
  return (
    <label>
      <span>ablegen</span>
      <input
        className="automat-push"
        value={text}
        maxLength={8}
        placeholder="ε"
        disabled={disabled}
        onChange={(event) => setText(event.target.value)}
        onBlur={finish}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            finish();
          }
        }}
        aria-label="Zu legende Kellersymbole, links liegt oben"
      />
    </label>
  );
}

/** Table view: states as rows, symbols as columns (Keller: states plus a list of transitions). */
function TableView({
  def,
  symbols,
  setup,
  disabled,
  commit,
  rename,
}: EditorShared & { rename: (id: string, name: string) => boolean }) {
  const callback = useCallback((next: AutomatonDef) => commit(next), [commit]);
  const addRow = () => {
    if (setup.maxStates && def.states.length >= setup.maxStates) return;
    const result = addState(def);
    callback(result.def);
  };
  const stateColumns = (state: AutomatonDef["states"][number]) => (
    <>
      <th scope="row" className="automat-rowhead">
        <label className="automat-start-radio" title="Startzustand">
          <input
            type="radio"
            name="automat-start"
            checked={def.start === state.id}
            disabled={disabled}
            onChange={() => callback(setStart(def, state.id))}
            aria-label={`${state.name} als Startzustand`}
          />
          <span aria-hidden="true">{def.start === state.id ? "→" : ""}</span>
        </label>
        <TableName
          key={state.id + state.name}
          name={state.name}
          disabled={disabled}
          onCommit={(name) => rename(state.id, name)}
        />
      </th>
      {def.kind !== "mealy" && (
        <td className="automat-cell-check">
          <input
            type="checkbox"
            checked={!!state.accepting}
            disabled={disabled}
            onChange={() => callback(toggleAccepting(def, state.id))}
            aria-label={`${state.name} ist Endzustand`}
          />
        </td>
      )}
    </>
  );
  const remove = (state: AutomatonDef["states"][number]) => (
    <td>
      <button
        type="button"
        className="automat-btn is-danger"
        disabled={disabled || def.states.length <= 1}
        aria-label={`Zustand ${state.name} löschen`}
        onClick={() => callback(removeState(def, state.id))}
      >
        ×
      </button>
    </td>
  );
  return (
    <div className="automat-table-wrap">
      <table className="automat-table">
        <thead>
          <tr>
            <th scope="col">Zustand</th>
            {def.kind !== "mealy" && <th scope="col">Ende</th>}
            {def.kind !== "keller" &&
              symbols.map((s) => (
                <th key={s} scope="col" className="automat-symbol">
                  {s}
                </th>
              ))}
            <th scope="col">
              <span className="automat-sr">Löschen</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {def.states.map((state) => (
            <tr key={state.id}>
              {stateColumns(state)}
              {def.kind !== "keller" &&
                symbols.map((s) => {
                  const cell = findCell(def, state.id, s);
                  return (
                    <td key={s} className="automat-cell">
                      <select
                        aria-label={`${state.name} bei ${s}: Zielzustand`}
                        value={cell?.to ?? ""}
                        disabled={disabled}
                        onChange={(event) =>
                          callback(
                            setCell(
                              def,
                              state.id,
                              s,
                              { to: event.target.value },
                              setup.outputs[0] ?? "",
                            ),
                          )
                        }
                      >
                        <option value="">–</option>
                        {def.states.map((target) => (
                          <option key={target.id} value={target.id}>
                            {target.name}
                          </option>
                        ))}
                      </select>
                      {def.kind === "mealy" && cell && (
                        <select
                          className="automat-out"
                          aria-label={`${state.name} bei ${s}: Ausgabe`}
                          value={cell.output ?? ""}
                          disabled={disabled}
                          onChange={(event) =>
                            callback(
                              setCell(def, state.id, s, {
                                output: event.target.value,
                              }),
                            )
                          }
                        >
                          {setup.outputs.map((out) => (
                            <option key={out} value={out}>
                              / {out}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                  );
                })}
              {remove(state)}
            </tr>
          ))}
        </tbody>
      </table>
      <button
        type="button"
        className="automat-btn"
        disabled={
          disabled ||
          (!!setup.maxStates && def.states.length >= setup.maxStates)
        }
        onClick={addRow}
      >
        + Zustand
      </button>
      {def.kind === "keller" && (
        <div className="automat-keller-list">
          <h4>Übergänge</h4>
          {def.transitions.length === 0 && (
            <p className="automat-empty">Noch keine Übergänge.</p>
          )}
          {def.transitions.map((t, i) => (
            <KellerTableRow
              key={`${i}:${t.from}:${t.to}:${t.read}:${t.pop}:${t.push}`}
              def={def}
              t={t}
              symbols={symbols}
              setup={setup}
              disabled={disabled}
              commit={callback}
            />
          ))}
          <button
            type="button"
            className="automat-btn"
            disabled={disabled}
            onClick={() => {
              const base = def.states[0].id;
              callback(
                setTransition(def, {
                  from: base,
                  to: base,
                  read: setup.alphabet[0] ?? "",
                  pop: "",
                  push: "",
                }),
              );
            }}
          >
            + Übergang
          </button>
        </div>
      )}
    </div>
  );
}

function TableName({
  name,
  disabled,
  onCommit,
}: {
  name: string;
  disabled: boolean;
  onCommit: (name: string) => boolean;
}) {
  const [text, setText] = useState(name);
  const finish = () => {
    if (text !== name && !onCommit(text)) setText(name);
  };
  return (
    <input
      className="automat-table-name"
      value={text}
      maxLength={12}
      disabled={disabled}
      aria-label={`Name von Zustand ${name}`}
      onChange={(event) => setText(event.target.value)}
      onBlur={finish}
      onKeyDown={(event) => {
        if (event.key === "Enter") finish();
      }}
    />
  );
}

function KellerTableRow({
  def,
  t,
  symbols,
  setup,
  disabled,
  commit,
}: EditorShared & { t: AutomatonTransition }) {
  const replace = (patch: Partial<AutomatonTransition>) =>
    commit(setTransition(removeTransition(def, t), { ...t, ...patch }));
  const stateSelect = (label: string, current: string, key: "from" | "to") => (
    <label>
      <span>{label}</span>
      <select
        value={current}
        disabled={disabled}
        onChange={(event) => replace({ [key]: event.target.value })}
      >
        {def.states.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </label>
  );
  const stack = [
    ...new Set([
      ...setup.stackAlphabet,
      setup.startStack,
      ...(t.pop ? [t.pop] : []),
    ]),
  ];
  return (
    <div className="automat-keller-row">
      {stateSelect("von", t.from, "from")}
      <label>
        <span>lesen</span>
        <select
          value={t.read}
          disabled={disabled}
          onChange={(event) => replace({ read: event.target.value })}
        >
          <option value="">ε</option>
          {symbols.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>entnehmen</span>
        <select
          value={t.pop ?? ""}
          disabled={disabled}
          onChange={(event) => replace({ pop: event.target.value })}
        >
          <option value="">ε</option>
          {stack.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <PushField
        value={t.push ?? ""}
        disabled={disabled}
        onCommit={(push) => replace({ push })}
      />
      {stateSelect("nach", t.to, "to")}
      <button
        type="button"
        className="automat-btn is-danger"
        disabled={disabled}
        aria-label="Übergang entfernen"
        onClick={() => commit(removeTransition(def, t))}
      >
        ×
      </button>
    </div>
  );
}
