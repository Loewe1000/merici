// Tastenfeld „Schwebend am Feld“: Karte direkt unter der aktiven Lücke (passt sie unten nicht hin, darüber), verschiebbar und
// einklappbar. Sie verdeckt die aktive Lücke nie: reicht der Platz weder unten noch oben, wird die Aufgabe ein Stück hochgescrollt
// (unter der Aufgabe gibt es dafür Platz, .player.pad-floating). Auf kleinen Bildschirmen (Handy) benutzt der Player diese Karte nicht,
// dort steht der Block unten angedockt (siehe useFloatingPad).
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, GripHorizontal, Keyboard } from "lucide-react";
import { useMediaQuery } from "./autoFit";

/** Schweben lohnt erst ab Tablet-Größe (in beiden Richtungen); darunter fällt die Wahl auf den unten angedockten Block zurück. */
export const FLOAT_QUERY = "(min-width: 600px) and (min-height: 600px)";
export const useFloatingPad = () => useMediaQuery(FLOAT_QUERY);

const GAP = 10;
const EDGE = 8;

let openMemory = true;

export function FloatingPad({ anchor, anchorKey, settings, children }: {
  /** die aktive Lücke (DOM-Element); null, solange sie nicht da ist */
  anchor: () => Element | null;
  /** ändert sich mit der aktiven Lücke: Verschiebung zurücksetzen */
  anchorKey: string | number;
  /** kleiner Knopf „Tastenfeld ändern“ in der Kopfzeile der Karte */
  settings?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpenState] = useState(openMemory);
  const setOpen = (value: boolean) => { openMemory = value; setOpenState(value); };
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const start = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const scrolled = useRef("");

  useEffect(() => { setDrag({ x: 0, y: 0 }); scrolled.current = ""; }, [anchorKey]);

  const place = useCallback(() => {
    const card = cardRef.current;
    const field = anchor();
    if (!card) return;
    const view = window.visualViewport;
    const vw = view?.width ?? window.innerWidth;
    const vh = view?.height ?? window.innerHeight;
    // ohne Lücke (noch nicht im Bild): Karte mittig im unteren Drittel, nie unsichtbar außerhalb des Bildschirms
    const rect = field ? field.getBoundingClientRect() : new DOMRect(Math.max(EDGE, (vw - 440) / 2), vh * 0.6 - GAP, 0, 0);
    const w = card.offsetWidth;
    const h = card.offsetHeight;
    let top = rect.bottom + GAP;
    if (top + h > vh - EDGE) {
      const above = rect.top - GAP - h;
      if (above >= EDGE) top = above;
      else {
        // weder unten noch oben Platz: Aufgabe hochscrollen (einmal je Lücke), damit die Karte unten Platz bekommt
        const need = top + h - (vh - EDGE);
        const token = String(anchorKey);
        if (scrolled.current !== token) {
          scrolled.current = token;
          let scroller: HTMLElement | null = field?.parentElement ?? null;
          while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
          if (field && scroller) { scroller.scrollBy({ top: need }); window.requestAnimationFrame(place); }
        }
        top = Math.min(top, Math.max(EDGE, vh - h - EDGE));
      }
    }
    const left = Math.max(EDGE, Math.min(rect.left, vw - w - EDGE));
    // Verschiebung durch Ziehen, im sichtbaren Bereich gehalten
    const x = Math.max(EDGE - left, Math.min(drag.x, vw - w - EDGE - left));
    const y = Math.max(EDGE - top, Math.min(drag.y, vh - h - EDGE - top));
    setPos((old) => (old && Math.abs(old.left - (left + x)) < 0.5 && Math.abs(old.top - (top + y)) < 0.5 ? old : { left: left + x, top: top + y }));
  }, [anchor, anchorKey, drag.x, drag.y]);

  // nach jedem Zeichnen neu ausrichten (Lücke wächst beim Tippen, Aufgabe scrollt, Fenster ändert sich)
  useLayoutEffect(() => { place(); });
  useEffect(() => {
    const again = () => place();
    window.addEventListener("resize", again);
    window.addEventListener("scroll", again, true);
    window.visualViewport?.addEventListener("resize", again);
    window.visualViewport?.addEventListener("scroll", again);
    const timer = window.setInterval(again, 400);
    return () => {
      window.removeEventListener("resize", again);
      window.removeEventListener("scroll", again, true);
      window.visualViewport?.removeEventListener("resize", again);
      window.visualViewport?.removeEventListener("scroll", again);
      window.clearInterval(timer);
    };
  }, [place]);

  const down = (event: React.PointerEvent) => {
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    start.current = { px: event.clientX, py: event.clientY, x: drag.x, y: drag.y };
  };
  const move = (event: React.PointerEvent) => {
    const from = start.current;
    if (from) setDrag({ x: from.x + event.clientX - from.px, y: from.y + event.clientY - from.py });
  };

  const style = pos ? { left: pos.left, top: pos.top } : { left: EDGE, top: -9999 };
  return createPortal(
    open ? (
      <div ref={cardRef} className="pad-float" style={{ ...style, width: "min(440px, calc(100vw - 16px))" }} role="group" aria-label="Tastenfeld am Feld">
        <div className="pad-float-bar">
          <span className="pad-float-grip" onPointerDown={down} onPointerMove={move} onPointerUp={() => { start.current = null; }} onPointerCancel={() => { start.current = null; }} aria-label="Tastenfeld verschieben" role="img"><GripHorizontal size={22} aria-hidden="true" /></span>
          {settings}
          <button type="button" className="pad-float-mini" onClick={() => setOpen(false)} aria-label="Tastenfeld einklappen" data-keep-enter><ChevronDown size={22} aria-hidden="true" /></button>
        </div>
        {children}
      </div>
    ) : (
      <button ref={cardRef as never} type="button" className="pad-float-pill" style={style} onClick={() => setOpen(true)} data-keep-enter><Keyboard size={18} aria-hidden="true" /> Tastenfeld</button>
    ),
    document.body,
  );
}
