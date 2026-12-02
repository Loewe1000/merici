// Ausschnitt einer echten Aufgabe (nur ansehen): gekürzt mit „ganz zeigen“ / „einklappen“, optional verkleinert
// (Karten auf „Aufgaben“, Vorschau im Katalog der Editoren). Aufgaben werden erst erzeugt, wenn die Karte in die Nähe
// des sichtbaren Bereichs kommt (IntersectionObserver) – ein Kapitel hat leicht 60 Übungen.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { clampLevel, createRng, generateTask, getBlockDef, type Level, type Task } from "../content";
import { TaskBodyView } from "@schule/luecken/src/ui/TaskBody";

/** true, sobald das Element (mit Vorlauf) sichtbar war – bleibt dann true */
export function useSeen(ref: RefObject<Element | null>, margin = "400px"): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (seen || !element) return;
    if (typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setSeen(true); observer.disconnect(); }
    }, { rootMargin: margin });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, seen, margin]);
  return seen;
}

/** Stufe für Beispiele: mittel, sonst die nächste vorhandene */
export const exampleLevel = (blockId: string, level: Level = 2): Level => clampLevel(level, getBlockDef(blockId)?.levels ?? [1, 2, 3]);

export function exampleTask(blockId: string, level?: Level): Task | null {
  const def = getBlockDef(blockId);
  if (!def) return null;
  try {
    return generateTask(def, exampleLevel(blockId, level), createRng(Math.floor(Math.random() * 2 ** 31)));
  } catch {
    return null;
  }
}

const MIN_ZOOM = 0.5;

/** Breite Tabellen & Co. nicht scrollen lassen, sondern die ganze Aufgabe so weit verkleinern, dass sie in die Karte passt. */
function fitWidth(box: HTMLElement) {
  const inner = box.querySelector<HTMLElement>(".preview-task");
  if (!inner) return;
  inner.style.zoom = "1";
  const width = box.clientWidth;
  let need = Math.max(width, inner.scrollWidth);
  inner.querySelectorAll<HTMLElement>("*").forEach((el) => {
    // scrollbare Figuren regeln ihre Breite selbst – mitzählen erzeugt ein Hin und Her (Zoom ↔ Scrollmodus)
    if (el.closest(".fig-scroller")) return;
    const overflow = el.scrollWidth - el.clientWidth;
    if (overflow > 1 && el.clientWidth > 0) need = Math.max(need, width + overflow);
  });
  inner.style.zoom = String(Math.max(MIN_ZOOM, Math.min(1, width / need)));
}

/** Aufgabe gekürzt; kurze Aufgaben ganz (ohne Knopf). mini = verkleinert (Karten, Katalog-Vorschau). */
export function TaskSnippet({ task, mini = false, tall = false }: { task: Task; mini?: boolean; tall?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const [fits, setFits] = useState(false);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const check = () => {
      fitWidth(box);
      if (!full) setFits(box.scrollHeight <= box.clientHeight + 4);
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(box);
    return () => observer.disconnect();
  }, [task, full]);
  const open = full || fits;
  return (
    <div className={"snip" + (mini ? " mini" : "") + (tall ? " tall" : "") + (open ? " full" : "")}>
      <div ref={ref} className="snip-box">
        <div className="preview-task"><TaskBodyView task={task} solution={false} /></div>
      </div>
      {!fits && !full && (
        <button type="button" className="snip-more" onClick={(event) => { event.stopPropagation(); setFull(true); }}>
          <ChevronDown size={16} aria-hidden="true" /> ganz zeigen
        </button>
      )}
      {full && !fits && (
        <button type="button" className="snip-more less" onClick={(event) => { event.stopPropagation(); setFull(false); }}>
          <ChevronUp size={16} aria-hidden="true" /> einklappen
        </button>
      )}
    </div>
  );
}

/** Beispielaufgabe einer Übung, erst erzeugt, wenn sichtbar */
export function BlockSnippet({ blockId, level, mini = true, tall = false, eager = false }: { blockId: string; level?: Level; mini?: boolean; tall?: boolean; eager?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const show = eager || seen;
  const task = useMemo(() => (show ? exampleTask(blockId, level) : null), [show, blockId, level]);
  return (
    <div ref={ref} className="snip-slot">
      {task
        ? <TaskSnippet task={task} mini={mini} tall={tall} />
        : <div className={"snip-wait" + (tall ? " tall" : "")} aria-hidden="true">{show && !getBlockDef(blockId) ? "Noch keine Aufgaben." : ""}</div>}
    </div>
  );
}
