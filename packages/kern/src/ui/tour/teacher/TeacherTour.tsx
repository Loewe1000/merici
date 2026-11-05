// Tour-Fenster der Lehrkräfte: Überschrift, ein bis zwei Sätze, darunter die animierte Szene. Am Rechner wird in einzelnen
// Schritten ein echtes Element der Kopfzeile umrandet (Spotlight); sonst gilt die Szene. Bedienung: Weiter/Zurück,
// Pfeiltasten, Esc = Überspringen, Punkte zeigen den Fortschritt; die Seite dahinter ist inert. Nichts wird angelegt.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import type { TourDef } from "@app/src/ui/tour/teacher/tours";
import { Stage } from "./stage";
import "../tour.css";
import "./teacher-tour.css";

interface Rect { left: number; top: number; width: number; height: number }

function useSpot(selector: string | undefined): Rect | null {
  const [rect, setRect] = useState<Rect | null>(null);
  useLayoutEffect(() => {
    if (!selector) { setRect(null); return; }
    const measure = () => {
      const wide = window.matchMedia("(min-width: 900px)").matches;
      const el = wide ? document.querySelector<HTMLElement>(selector) : null;
      const box = el?.getBoundingClientRect();
      setRect(box && box.width > 0 ? { left: box.left - 6, top: box.top - 6, width: box.width + 12, height: box.height + 12 } : null);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [selector]);
  return rect;
}

export function TeacherTour({ tour, onDone, onSkip, onGoto }: { tour: TourDef; onDone: () => void; onSkip: () => void; onGoto?: (href: string) => void }) {
  const [step, setStep] = useState(0);
  const layerRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const current = tour.steps[step];
  const last = step === tour.steps.length - 1;
  const spot = useSpot(current.spot);

  useEffect(() => {
    const root = document.getElementById("root");
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    root?.setAttribute("inert", "");
    document.body.style.overflow = "hidden";
    return () => {
      root?.removeAttribute("inert");
      document.body.style.overflow = overflow;
      before?.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => { (headingRef.current ?? layerRef.current)?.focus({ preventScroll: true }); }, [step]);

  const go = (delta: number) => setStep((value) => Math.min(tour.steps.length - 1, Math.max(0, value + delta)));
  const next = () => (last ? onDone() : go(1));
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape") { event.preventDefault(); onSkip(); }
      else if (event.key === "ArrowRight") { event.preventDefault(); next(); }
      else if (event.key === "ArrowLeft" && step > 0) { event.preventDefault(); go(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return createPortal(
    <div ref={layerRef} className={"tour-layer tt-layer" + (spot ? " spot" : "")} role="dialog" aria-modal="true" aria-labelledby="tt-title" tabIndex={-1}>
      {spot && <div className="tt-spot" style={spot} aria-hidden="true" />}
      <div className="tour-panel tt-panel">
        <header className="tour-head">
          <ol className="tour-dots" aria-label={`Schritt ${step + 1} von ${tour.steps.length}`}>
            {tour.steps.map((item, index) => (
              <li key={item.title} className={index === step ? "now" : index < step ? "past" : ""} aria-current={index === step ? "step" : undefined}>
                <button type="button" aria-label={`Zu Schritt ${index + 1}`} onClick={() => setStep(index)} tabIndex={-1} />
              </li>
            ))}
          </ol>
          <span className="tour-count" aria-hidden="true">{tour.title} · {step + 1} / {tour.steps.length}</span>
          <button type="button" className="tour-skip" onClick={onSkip}>{last ? "Schließen" : "Überspringen"} <X size={18} aria-hidden="true" /></button>
        </header>
        <div className="tour-body tt-body">
          <div className="tour-title">
            <span className="tour-ic" aria-hidden="true">{tour.icon}</span>
            <h2 id="tt-title" ref={headingRef} tabIndex={-1}>{current.title}</h2>
          </div>
          <p className="tour-lead">{current.text}</p>
          <Stage scene={current.scene} resetKey={tour.id + step} caption={spot ? "Das Umrandete ist die echte Seite" : "So sieht das aus (Beispieldaten)"} />
        </div>
        <footer className="tour-foot tt-foot">
          <button type="button" className="button secondary" onClick={() => go(-1)} disabled={step === 0}><ChevronLeft size={20} aria-hidden="true" /> Zurück</button>
          {last && tour.goto && onGoto && (
            <button type="button" className="button ghost" onClick={() => onGoto(tour.goto!.href)}>{tour.goto.label} <ExternalLink size={16} aria-hidden="true" /></button>
          )}
          <button type="button" className="button primary" onClick={next}>{last ? "Fertig" : "Weiter"} {!last && <ChevronRight size={20} aria-hidden="true" />}</button>
        </footer>
        <p className="visually-hidden" role="status" aria-live="polite">Schritt {step + 1} von {tour.steps.length}: {current.title}</p>
      </div>
    </div>,
    document.body,
  );
}
