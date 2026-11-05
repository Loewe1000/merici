// Ziehen von Karten und Chips (Pointer Events, Maus und Finger) für Übungen mit Vorrat und Plätzen, zuerst für „Baue eine Energiekette“
// (kettenbau.tsx). Die Mechanik ist die des Wortspeichers im Energieflussdiagramm (flow.tsx): Der Zug beginnt nach 8 px Bewegung,
// ein Ghost folgt dem Finger, die Seite scrollt am oberen und unteren Rand mit, ein Klick, der nur das Ende eines Zugs war, wird verschluckt.
// Antippen bleibt die Hauptbedienung; wer nicht zieht, löst nur onClick aus.
import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Ablageziel nach Überlappung: unter den Elementen mit Attribut `attr` das annehmende, dessen Fläche vom gezogenen Chip (Ghost) am stärksten
    überdeckt wird, mindestens 30 % der Chip-Fläche. Gilt, wenn unter dem Zeiger selbst kein passendes Ziel liegt (Chip liegt über der Lücke, der Finger daneben). */
export function overlapTarget(ghost: HTMLElement | null, attr: string, accepts: (key: string) => boolean): string | null {
  const chip = (ghost?.firstElementChild ?? ghost)?.getBoundingClientRect();
  if (!chip || chip.width < 1 || chip.height < 1) return null;
  const area = chip.width * chip.height;
  let best: string | null = null, bestShare = 0.3;
  for (const el of document.querySelectorAll<HTMLElement>(`[${attr}]`)) {
    const key = el.getAttribute(attr);
    if (key === null || !accepts(key)) continue;
    const box = el.getBoundingClientRect();
    const w = Math.min(chip.right, box.right) - Math.max(chip.left, box.left), h = Math.min(chip.bottom, box.bottom) - Math.max(chip.top, box.top);
    if (w <= 0 || h <= 0) continue;
    const share = (w * h) / area;
    if (share >= bestShare) { best = key; bestShare = share; }
  }
  return best;
}

export interface DragOptions<P> {
  /** Zug erlaubt (Bearbeiten, nicht gesperrt) */
  enabled: boolean;
  /** Ziel unter dem Finger: Wert des Attributs data-drop des Elements unter (x, y), geprüft von accepts; null = kein Ziel */
  accepts: (payload: P, target: string) => boolean;
  /** Zug beendet: target ist das Ziel unter dem Finger (oder null: losgelassen im Leeren) */
  onDrop: (payload: P, target: string | null) => void;
  /** Losgelassen auf einem Ziel, das die Sache nicht annimmt (z. B. Speicher auf einem Einzelplatz): Rückmeldung geben */
  onReject?: (payload: P, target: string) => void;
  /** Zug beginnt (z. B. gehaltene Auswahl aufheben) */
  onStart?: (payload: P) => void;
  /** Bild des Ghosts */
  ghost: (payload: P) => ReactNode;
  /** Klassen des Ghost-Behälters (für die Farben des Bereichs) */
  ghostClass?: string;
}

export interface DragState<P> {
  /** Was gerade gezogen wird (oder null) */
  payload: P | null;
  /** Ziel unter dem Finger (Wert von data-drop) */
  over: string | null;
  /** an onPointerDown eines ziehbaren Elements */
  down: (event: ReactPointerEvent<HTMLElement>, payload: P) => void;
  /** wahr, wenn der Klick das Ende eines Zugs ist (dann nichts tun) */
  consumed: () => boolean;
  /** Ghost, am Ende der Darstellung einsetzen */
  ghostNode: ReactNode;
}

export function useDragDrop<P>(options: DragOptions<P>): DragState<P> {
  const opts = useRef(options);
  opts.current = options;
  const [drag, setDrag] = useState<{ payload: P; over: string | null } | null>(null);
  const ghostPos = useRef({ x: 0, y: 0 });
  const ghost = useRef<HTMLDivElement>(null);
  const justDragged = useRef(false);

  const down = (event: ReactPointerEvent<HTMLElement>, payload: P) => {
    const o = opts.current;
    if (!o.enabled || (event.pointerType === "mouse" && event.button !== 0)) return;
    const id = event.pointerId;
    const from = { x: event.clientX, y: event.clientY };
    let moved = false, frame = 0, over: string | null = null;
    ghostPos.current = { ...from };
    let refused: string | null = null;
    const targetAt = (x: number, y: number): string | null => {
      refused = null;
      for (const element of document.elementsFromPoint(x, y)) {
        const hit = element.closest("[data-drop]");
        if (!hit) continue;
        const name = hit.getAttribute("data-drop");
        if (name && opts.current.accepts(payload, name)) return name;
        if (name && refused === null) refused = name; // überlappende Fläche eines Nachbarn: weitersuchen
      }
      // kein passendes Ziel unter dem Zeiger: die passende Lücke, die der gezogene Chip am meisten überdeckt
      const byChip = overlapTarget(ghost.current, "data-drop", (key) => opts.current.accepts(payload, key));
      if (byChip) { refused = null; return byChip; }
      return null;
    };
    // Seite mitscrollen, wenn der Finger nah am oberen oder unteren Rand ist (Kette und Vorrat passen nicht immer zusammen auf den Schirm)
    const scrollLoop = () => {
      if (!moved) return;
      const { y } = ghostPos.current;
      const scroller = document.querySelector<HTMLElement>(".player-main");
      const step = (amount: number) => { if (scroller && scroller.scrollHeight > scroller.clientHeight) scroller.scrollBy(0, amount); else window.scrollBy(0, amount); };
      const box = scroller?.getBoundingClientRect();
      const top = Math.max(box?.top ?? 0, 0) + 70, bottom = Math.min(box?.bottom ?? window.innerHeight, window.innerHeight) - 90;
      if (y > bottom) step(12);
      else if (y < top) step(-12);
      frame = requestAnimationFrame(scrollLoop);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      ghostPos.current = { x: e.clientX, y: e.clientY };
      if (!moved) {
        if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8) return;
        moved = true;
        justDragged.current = true;
        opts.current.onStart?.(payload);
        setDrag({ payload, over: null });
        frame = requestAnimationFrame(scrollLoop);
      }
      e.preventDefault();
      if (ghost.current) ghost.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      const target = targetAt(e.clientX, e.clientY);
      if (target !== over) { over = target; setDrag((now) => (now ? { ...now, over } : now)); }
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      cancelAnimationFrame(frame);
      if (!moved) return;
      if (e.type === "pointerup") {
        const target = targetAt(e.clientX, e.clientY);
        if (!target && refused) opts.current.onReject?.(payload, refused);
        opts.current.onDrop(payload, target);
      }
      setDrag(null);
      setTimeout(() => { justDragged.current = false; }, 60);
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const ghostNode = drag
    ? createPortal(
        <div className={"ct-flow kb-ghost " + (options.ghostClass ?? "")} ref={ghost} style={{ transform: `translate(${ghostPos.current.x}px, ${ghostPos.current.y}px)` }} aria-hidden="true">
          {options.ghost(drag.payload)}
        </div>,
        document.body,
      )
    : null;

  return { payload: drag?.payload ?? null, over: drag?.over ?? null, down, consumed: () => justDragged.current, ghostNode };
}
