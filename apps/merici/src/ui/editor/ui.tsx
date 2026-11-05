// Kleine Bausteine der Editoren für Aufgabenserien und Trainingspläne: Stufen-Punkte (dezent, Abweichung grün),
// „Für alle“ (Regeln für alle Zeilen), Einleitung, „+ Überschrift/+ Hinweis“ am Listenende, Rückmeldung unten mit
// „Rückgängig“ und freies Ziehen zum Umsortieren. (Aufklapp-Menü: ../layout.tsx)
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type TextareaHTMLAttributes } from "react";
import { ChevronDown, GripVertical, Info, MessageSquareText, Plus, SlidersHorizontal, Undo2, X } from "lucide-react";
import { LEVEL_LABELS, type Level } from "../../content";
import type { LevelBy } from "../../shared/api-types";
import { Pop } from "@schule/kern/src/ui/layout";
import { FormulaHint } from "../content/TeacherText";

/** Stufe in Klartext: „Kind wählt die Stufe (Start mittel)“ bzw. „Stufe fest: mittel“ */
export const levelRuleText = (levelBy: LevelBy, startLevel: Level) =>
  levelBy === "child" ? `Kind wählt die Stufe (Start ${LEVEL_LABELS[startLevel]})` : `Stufe fest: ${LEVEL_LABELS[startLevel]}`;

/** Knopf „Für alle: …“ über der Zusammenstellung – die Beschriftung fasst die Regeln in Klartext zusammen */
export function ForAll({ summary, prefix = "Für alle", children }: { summary: string; prefix?: string; children: (close: () => void) => ReactNode }) {
  return (
    <Pop
      label={`${prefix}: ${summary}`}
      className="ed-forall"
      button={<><SlidersHorizontal size={18} aria-hidden="true" /><span className="ed-forall-text"><strong>{prefix}:</strong> {summary}</span><ChevronDown size={16} aria-hidden="true" /></>}
    >
      {(close) => (
        <div className="ed-forall-body">
          {children(close)}
          <p className="hint"><Info size={16} aria-hidden="true" /><span className="hint-text">Einzelne Zeilen können abweichen (über ⋯ an der Zeile). Dann steht es an der Zeile.</span></p>
        </div>
      )}
    </Pop>
  );
}

/** Einleitung für die Schüler:innen: erst eine schlichte Zeile zum Antippen, dann ein neutrales Textfeld */
export function IntroField({ value, maxLength, placeholder, onChange }: { value: string; maxLength: number; placeholder: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  if (!value && !open) {
    return (
      <button type="button" className="ed-intro-add" onClick={() => setOpen(true)}>
        <MessageSquareText size={18} aria-hidden="true" /> <span>Einleitung für die Schüler:innen hinzufügen</span> <span className="ed-intro-opt">optional</span>
      </button>
    );
  }
  return (
    <label className="ed-intro">
      <span className="ed-intro-label"><MessageSquareText size={16} aria-hidden="true" /> Einleitung für die Schüler:innen</span>
      <AutoText maxLength={maxLength} value={value} placeholder={placeholder} autoFocus={open && !value} onBlur={() => setOpen(false)} onChange={(event) => onChange(event.target.value)} />
      <FormulaHint text={value} />
    </label>
  );
}

/** „+ Überschrift“ und „+ Hinweis“ am Ende der Liste – dort wird eingefügt */
export function ListEnd({ onAdd }: { onAdd: (kind: "head" | "note") => void }) {
  return (
    <div className="ed-list-end">
      <button type="button" className="button ghost small" onClick={() => onAdd("head")}><Plus size={16} aria-hidden="true" /> Überschrift</button>
      <button type="button" className="button ghost small" onClick={() => onAdd("note")}><Plus size={16} aria-hidden="true" /> Hinweis</button>
    </div>
  );
}

/** ●●○ – drei kleine Punkte; `off` = weicht von „Für alle“ ab (grün hervorgehoben) */
export function LevelDots({ level, off = false, title }: { level: Level; off?: boolean; title?: string }) {
  // title "" = Teil einer Spanne (dort trägt die Spanne die Beschriftung)
  if (title === "") {
    return (
      <span className={"ed-dots" + (off ? " off" : "")} aria-hidden="true">
        {[1, 2, 3].map((n) => <i key={n} className={n <= level ? "on" : ""} />)}
      </span>
    );
  }
  return (
    <span className={"ed-dots" + (off ? " off" : "")} role="img" aria-label={title ?? `Stufe ${LEVEL_LABELS[level]}`}>
      {[1, 2, 3].map((n) => <i key={n} className={n <= level ? "on" : ""} />)}
    </span>
  );
}

/** Stufe wählen: ●○○ leicht · ●●○ mittel · ●●● schwer (nur die Stufen, die es gibt) */
export function LevelOptions({ value, levels = [1, 2, 3], onPick }: { value: Level | null; levels?: readonly Level[]; onPick: (level: Level) => void }) {
  return (
    <div className="ed-level-options" role="radiogroup" aria-label="Stufe">
      {levels.map((level) => (
        <button key={level} type="button" role="radio" aria-checked={value === level} className={"ed-level-option" + (value === level ? " on" : "")} onClick={() => onPick(level)}>
          <LevelDots level={level} /> {LEVEL_LABELS[level]}
        </button>
      ))}
    </div>
  );
}

export interface EditorToast {
  key: number;
  text: string;
  undo?: () => void;
  action?: { label: string; run: () => void };
  /** zweite, leisere Aktion (z. B. „Verwerfen“) */
  second?: { label: string; run: () => void };
}

/** Rückmeldung unten (verschwindet nach ein paar Sekunden), optional mit „Rückgängig“ oder einer Aktion */
export function useEditorToast() {
  const [toast, setToast] = useState<EditorToast | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const show = (next: Omit<EditorToast, "key">, ms = 6000) => {
    window.clearTimeout(timer.current);
    setToast({ ...next, key: Date.now() });
    timer.current = window.setTimeout(() => setToast(null), ms);
  };
  const element = toast && (
    <div className="as-toast ed-toast" role="status" key={toast.key}>
      <span>{toast.text}</span>
      {toast.undo && (
        <button type="button" className="button small ghost" onClick={() => { const run = toast.undo!; setToast(null); run(); }}>
          <Undo2 size={16} aria-hidden="true" /> Rückgängig
        </button>
      )}
      {toast.action && (
        <button type="button" className="button small ghost" onClick={() => { const run = toast.action!.run; setToast(null); run(); }}>{toast.action.label}</button>
      )}
      {toast.second && (
        <button type="button" className="button small ghost" onClick={() => { const run = toast.second!.run; setToast(null); run(); }}>{toast.second.label}</button>
      )}
      <button type="button" className="icon-button small" aria-label="Meldung schließen" onClick={() => setToast(null)}><X size={18} /></button>
    </div>
  );
  return { show, element, hide: () => setToast(null) };
}

/** Was beim Ziehen aus dem Katalog als schwebende Kopie erscheint */
export interface DragLabel { title: string; sub?: string; badge?: string }

/** Ziehen aus dem Katalog: `payload` landet beim Loslassen über der Liste an der Einfügestelle */
export type StartExternalDrag<P> = (payload: P, at: { pointerId: number; clientX: number; clientY: number }, label: DragLabel) => void;

/**
 * Freies Ziehen am Griff (Maus, Finger, Stift – Pointer Events): eine schwebende Kopie der Zeile folgt dem Zeiger (auch
 * seitlich), abgelegt wird nur zwischen zwei Zeilen bzw. ganz oben/unten – eine Einfügelinie zeigt, wo. Am oberen und
 * unteren Rand scrollt die Seite mit. Esc bricht ab. `onMove(from, to)` verschiebt erst beim Loslassen.
 * Zeilen tragen data-drag-index (in Listenreihenfolge); der Griff ruft start(index, event) auf.
 * Mit `external` auch aus dem Katalog in die Liste: startExternal(payload, …) – abgelegt wird nur über `zone` (rechte
 * Spalte; leere Liste: die ganze Fläche), sonst bricht es ab. `onDrop(payload, slot)` mit slot 0 … Anzahl Zeilen.
 */
export function useDragSort<P = never>(
  container: React.RefObject<HTMLElement | null>,
  onMove: (from: number, to: number) => void,
  external?: { zone: React.RefObject<HTMLElement | null>; onDrop: (payload: P, slot: number) => void },
) {
  const [dragging, setDragging] = useState<number | "external" | null>(null);
  const state = useRef<{
    /** null = aus dem Katalog */
    index: number | null; payload?: P; pointer: number; dx: number; dy: number; x: number; y: number; slot: number | null;
    ghost: HTMLElement; line: HTMLElement; frame: number; zone: HTMLElement | null;
  } | null>(null);
  const move = useRef(onMove);
  move.current = onMove;
  const drop = useRef(external?.onDrop);
  drop.current = external?.onDrop;
  const zoneRef = external?.zone;

  const stop = (commit: boolean) => {
    const current = state.current;
    if (!current) return;
    state.current = null;
    cancelAnimationFrame(current.frame);
    current.ghost.remove();
    current.line.remove();
    current.zone?.classList.remove("drop-over");
    document.body.classList.remove("drag-active");
    setDragging(null);
    const { index, slot } = current;
    if (!commit || slot === null) return;
    if (index === null) { drop.current?.(current.payload as P, slot); return; }
    if (slot !== index && slot !== index + 1) move.current(index, slot > index ? slot - 1 : slot);
  };

  /** Einfügestelle (0 … Anzahl Zeilen, null = außerhalb) und Linie dazu */
  const place = () => {
    const current = state.current;
    if (!current) return;
    current.ghost.style.transform = `translate(${current.x - current.dx}px, ${current.y - current.dy}px)`;
    const list = container.current;
    const fromCatalog = current.index === null;
    if (fromCatalog) {
      // nur über der rechten Spalte ablegen (etwas Spielraum)
      const box = current.zone?.getBoundingClientRect();
      const inside = !!box && current.x >= box.left - 24 && current.x <= box.right + 24 && current.y >= Math.max(box.top, 0) - 24 && current.y <= box.bottom + 24;
      current.ghost.classList.toggle("no-drop", !inside);
      if (!inside) {
        current.slot = null;
        current.line.style.display = "none";
        current.zone?.classList.remove("drop-over");
        return;
      }
    }
    const rows = list ? [...list.querySelectorAll<HTMLElement>("[data-drag-index]")] : [];
    if (!rows.length || !list) {
      // leere Liste: die ganze Fläche nimmt auf
      current.slot = fromCatalog ? 0 : null;
      current.line.style.display = "none";
      current.zone?.classList.toggle("drop-over", fromCatalog);
      return;
    }
    current.zone?.classList.remove("drop-over");
    current.line.style.display = "";
    const boxes = rows.map((row) => row.getBoundingClientRect());
    let slot = rows.length;
    for (let i = 0; i < rows.length; i++) if (current.y < boxes[i].top + boxes[i].height / 2) { slot = i; break; }
    current.slot = slot;
    const listBox = list.getBoundingClientRect();
    const y = slot === 0 ? boxes[0].top - 4
      : slot === rows.length ? boxes[rows.length - 1].bottom + 4
      : (boxes[slot - 1].bottom + boxes[slot].top) / 2;
    const idle = current.index !== null && (slot === current.index || slot === current.index + 1);
    current.line.style.transform = `translate(${listBox.left}px, ${y - 2}px)`;
    current.line.style.width = `${listBox.width}px`;
    current.line.classList.toggle("idle", idle);
  };

  /** gemeinsamer Start: Kopie und Linie anhängen, Mitscrollen am Rand */
  const begin = (init: Omit<NonNullable<typeof state.current>, "line" | "frame" | "zone">) => {
    const line = document.createElement("div");
    line.className = "drag-line" + (init.index === null ? "" : " idle");
    line.setAttribute("aria-hidden", "true");
    document.body.append(init.ghost, line);
    document.body.classList.add("drag-active");
    const zone = zoneRef?.current ?? null;
    state.current = { ...init, line, frame: 0, zone: zone?.closest<HTMLElement>(".ed-right") ?? zone };
    place();
    // am Rand mitscrollen (oben unter dem klebenden Kopf)
    const tick = () => {
      const current = state.current;
      if (!current) return;
      const head = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ed-head")) || 0;
      const top = Math.max(0, Math.min(head, window.innerHeight / 3)) + 60;
      const bottom = window.innerHeight - 60;
      let speed = 0;
      if (current.y < top) speed = -Math.ceil(((top - current.y) / 60) * 16);
      else if (current.y > bottom) speed = Math.ceil(((current.y - bottom) / 60) * 16);
      // aus dem Katalog: nur über der rechten Spalte mitscrollen (die linke Spalte bleibt stehen)
      if (speed && current.index === null && current.slot === null) speed = 0;
      if (speed) { window.scrollBy(0, Math.max(-24, Math.min(24, speed))); place(); }
      current.frame = requestAnimationFrame(tick);
    };
    state.current.frame = requestAnimationFrame(tick);
    setDragging(init.index ?? "external");
  };

  const start = (index: number, event: React.PointerEvent) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const handle = event.currentTarget as HTMLElement;
    const row = handle.closest<HTMLElement>("[data-drag-index]");
    const list = container.current;
    if (!row || !list || state.current) return;
    event.preventDefault();
    handle.setPointerCapture?.(event.pointerId);
    const box = row.getBoundingClientRect();
    // schwebende Kopie (in einer leeren Kopie der Liste, damit die Listen-Stile greifen); Eingaben mit ihrem Text
    const ghost = list.cloneNode(false) as HTMLElement;
    ghost.removeAttribute("id");
    ghost.classList.add("drag-ghost");
    ghost.setAttribute("aria-hidden", "true");
    ghost.style.width = `${box.width}px`;
    const copy = row.cloneNode(true) as HTMLElement;
    copy.classList.remove("selected", "flash", "dragging");
    const from = row.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>("textarea, input");
    copy.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>("textarea, input").forEach((field, i) => { field.value = from[i]?.value ?? ""; });
    ghost.append(copy);
    begin({ index, pointer: event.pointerId, dx: event.clientX - box.left, dy: event.clientY - box.top, x: event.clientX, y: event.clientY, slot: index, ghost });
  };

  /** Ziehen aus dem Katalog: schwebende Karte mit Titel (und „+1“), Einfügelinie in der Liste */
  const startExternal: StartExternalDrag<P> = (payload, at, label) => {
    if (state.current || !zoneRef) return;
    const ghost = document.createElement("div");
    ghost.className = "drag-ghost drag-pick";
    ghost.setAttribute("aria-hidden", "true");
    const card = document.createElement("div");
    card.className = "ed-row";
    if (label.badge) {
      const badge = document.createElement("span");
      badge.className = "drag-pick-n";
      badge.textContent = label.badge;
      card.append(badge);
    }
    const text = document.createElement("span");
    text.className = "ed-row-text";
    const title = document.createElement("span");
    title.className = "ed-row-title";
    title.textContent = label.title;
    text.append(title);
    if (label.sub) {
      const sub = document.createElement("span");
      sub.className = "ed-row-sub";
      sub.textContent = label.sub;
      text.append(sub);
    }
    card.append(text);
    ghost.append(card);
    begin({ index: null, payload, pointer: at.pointerId, dx: 28, dy: 26, x: at.clientX, y: at.clientY, slot: null, ghost });
  };

  useEffect(() => {
    if (dragging === null) return;
    const onPointerMove = (event: PointerEvent) => {
      const current = state.current;
      if (!current || event.pointerId !== current.pointer) return;
      event.preventDefault();
      current.x = event.clientX;
      current.y = event.clientY;
      place();
    };
    const onUp = (event: PointerEvent) => { if (state.current?.pointer === event.pointerId) stop(true); };
    const onCancel = (event: PointerEvent) => { if (state.current?.pointer === event.pointerId) stop(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") stop(false); };
    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragging]);
  useEffect(() => {
    // Finger: während des Ziehens scrollt die Seite nicht von selbst (gleich ab dem Start, nicht erst nach dem Rendern)
    const onTouchMove = (event: TouchEvent) => { if (state.current && event.cancelable) event.preventDefault(); };
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      window.removeEventListener("touchmove", onTouchMove);
      stop(false); // beim Verlassen der Seite aufräumen
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return { dragging: typeof dragging === "number" ? dragging : null, start, startExternal };
}

// ---------------------------------------------------------------------------
// Katalog-Zeilen: Tippen/Klicken, gedrückt halten (Finger) und Ziehen in die Liste

const DRAG_SLOP_MOUSE = 6;
const TOUCH_SLOP = 8;
const LONG_PRESS_MS = 350;

/** den nächsten Klick schlucken (nach Ziehen oder Gedrückthalten soll nichts „angetippt“ werden) */
let swallowUntil = 0;
if (typeof window !== "undefined") {
  window.addEventListener("click", (event) => {
    if (performance.now() < swallowUntil) { event.stopPropagation(); event.preventDefault(); swallowUntil = 0; }
  }, true);
}
const swallowNextClick = () => { swallowUntil = performance.now() + 600; };

export interface PressHandlers {
  /** Ziehen in die Liste beginnen (undefined = nicht ziehbar, z. B. schmal mit Reitern) */
  drag?: (at: { pointerId: number; clientX: number; clientY: number }) => void;
  /** Finger/Stift: gedrückt gehalten (ohne Bewegung) – z. B. Vorschau öffnen */
  onLongPress?: (element: HTMLElement) => void;
}

/**
 * Gesten an Katalog-Zeilen. Klick/Tippen bleibt ein normales click (Tastatur: Enter/Leertaste). Maus: nach ~6 px
 * Bewegung beginnt das Ziehen. Finger/Stift: nach ~350 ms Gedrückthalten `onLongPress` (kurzes Vibrieren) – wird danach
 * bewegt, beginnt das Ziehen; vorher bewegt = Scrollen der Spalte (bricht ab). Nach Ziehen/Gedrückthalten zählt der
 * folgende Klick nicht. Liefert `press(handlers)` → Props für die Zeile.
 */
export function usePress() {
  const active = useRef<{ cleanup: () => void } | null>(null);
  /** true, solange ein Finger nach dem Gedrückthalten liegt (Seite soll dann nicht scrollen) */
  const holding = useRef(false);
  useEffect(() => {
    const onTouchMove = (event: TouchEvent) => { if (holding.current && event.cancelable) event.preventDefault(); };
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => { window.removeEventListener("touchmove", onTouchMove); active.current?.cleanup(); };
  }, []);

  return (handlers: PressHandlers) => ({
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (!handlers.drag && !handlers.onLongPress) return;
      active.current?.cleanup();
      const element = event.currentTarget;
      const { pointerId, pointerType } = event;
      const x0 = event.clientX;
      const y0 = event.clientY;
      const touchLike = pointerType !== "mouse";
      let long = false;
      let timer: number | undefined;
      const cleanup = () => {
        window.clearTimeout(timer);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onEnd);
        window.removeEventListener("pointercancel", onEnd);
        element.classList.remove("pressing");
        holding.current = false;
        if (active.current?.cleanup === cleanup) active.current = null;
      };
      const startDrag = (clientX: number, clientY: number) => {
        cleanup();
        swallowNextClick();
        handlers.drag?.({ pointerId, clientX, clientY });
      };
      const onMove = (move: PointerEvent) => {
        if (move.pointerId !== pointerId) return;
        const distance = Math.hypot(move.clientX - x0, move.clientY - y0);
        if (!touchLike) {
          if (distance >= DRAG_SLOP_MOUSE && handlers.drag) startDrag(move.clientX, move.clientY);
          return;
        }
        if (!long) { if (distance > TOUCH_SLOP) cleanup(); return; } // Scrollen
        if (distance > TOUCH_SLOP && handlers.drag) startDrag(move.clientX, move.clientY);
      };
      const onEnd = (end: PointerEvent) => { if (end.pointerId === pointerId) cleanup(); };
      if (touchLike) {
        timer = window.setTimeout(() => {
          long = true;
          holding.current = true;
          swallowNextClick();
          navigator.vibrate?.(12);
          element.classList.add("pressing");
          handlers.onLongPress?.(element);
        }, LONG_PRESS_MS);
      }
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onEnd);
      window.addEventListener("pointercancel", onEnd);
      active.current = { cleanup };
    },
    // Finger: kein Kontextmenü/keine Lupe beim Gedrückthalten
    onContextMenu: (event: React.MouseEvent) => {
      const type = (event.nativeEvent as PointerEvent).pointerType;
      if ((type === "touch" || type === "pen") && (handlers.drag || handlers.onLongPress)) event.preventDefault();
    },
  });
}

/** Griff zum Ziehen; Pfeiltasten verschieben um eine Zeile */
export function DragGrip({ index, count, drag, onStep, label = "Ziehen zum Verschieben (oder Pfeiltasten)" }: {
  index: number;
  count: number;
  drag: { start: (index: number, event: React.PointerEvent) => void };
  onStep: (index: number, direction: -1 | 1) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      className="ed-grip"
      aria-label={label}
      title="Ziehen zum Verschieben"
      onPointerDown={(event) => drag.start(index, event)}
      onKeyDown={(event) => {
        const direction = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
        if (!direction) return;
        event.preventDefault();
        const target = index + direction;
        if (target < 0 || target >= count) return;
        const grip = event.currentTarget;
        const list = grip.closest("ol, ul");
        onStep(index, direction);
        // Fokus bleibt am Griff der verschobenen Zeile
        window.setTimeout(() => list?.querySelector<HTMLElement>(`[data-drag-index="${target}"] .ed-grip`)?.focus(), 0);
      }}
    >
      <GripVertical size={18} />
    </button>
  );
}

/** Schmale Bildschirme (iPad hoch, Handy): Spalten als Reiter */
export function useNarrow(query = "(max-width: 999px)"): boolean {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const onChange = () => setMatch(list.matches);
    list.addEventListener("change", onChange);
    return () => list.removeEventListener("change", onChange);
  }, [query]);
  return match;
}

/** Verschiebt ein Element in einer Liste */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

let keySeq = 0;
/** eindeutiger Schlüssel für Zeilen im Editor */
export const rowKey = () => `r${++keySeq}`;

/** Dauer grob schätzen: ~1,5 Minuten je Aufgabe, auf 5 Minuten gerundet */
export const minutesFor = (tasks: number) => Math.max(5, Math.round((tasks * 1.5) / 5) * 5);

/** Textfeld, das mit dem Inhalt wächst (Hinweise, Einleitung) – einzeilig, solange es passt */
export function AutoText({ singleLine = false, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string; /** Eingabetaste bricht nicht um */ singleLine?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  });
  return <textarea ref={ref} rows={1} {...props} onKeyDown={singleLine ? (event) => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } } : props.onKeyDown} />;
}
