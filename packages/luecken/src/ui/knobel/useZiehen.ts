// Stücke ziehen oder antippen, für Bretter mit Fächern (Krüge, Münzen, Steine). Ein Ziel ist jedes Element mit data-fach="Nummer".
// Antippen bleibt der normale Klick des Knopfs; ab 7 px ist es Ziehen, der Klick danach zählt nicht.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

interface Zug { stueck: number; x: number; y: number; dx: number; dy: number; laeuft: boolean; fach: number | null }
/** Ort beim Loslassen: Fach (null = daneben) und Zeiger, damit das Brett die Stelle im Fach ausrechnen kann */
export interface Ablage { stueck: number; fach: number | null; x: number; y: number }

const fachUnter = (x: number, y: number, brett: Element | null): number | null => {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement | SVGElement>("[data-fach]");
  return el && brett?.contains(el) ? Number(el.dataset.fach) : null;
};

export function useZiehen(spielt: boolean, ablegen: (ablage: Ablage) => void) {
  const [zug, setZug] = useState<Zug | null>(null), jetzt = useRef<Zug | null>(null), gezogen = useRef(false);
  const merke = (z: Zug | null) => { jetzt.current = z; setZug(z); };
  useEffect(() => { if (!spielt) merke(null); }, [spielt]);
  return {
    /** Stück, das gerade gezogen wird, und Fach unter dem Finger */
    zug: zug?.laeuft ? zug : null,
    greife: (stueck: number) => ({
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
        gezogen.current = false;
        if (!spielt || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        merke({ stueck, x: e.clientX, y: e.clientY, dx: 0, dy: 0, laeuft: false, fach: null });
      },
      onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
        const z = jetzt.current;
        if (!z) return;
        const dx = e.clientX - z.x, dy = e.clientY - z.y;
        if (z.laeuft || Math.hypot(dx, dy) >= 7) merke({ ...z, dx, dy, laeuft: true, fach: fachUnter(e.clientX, e.clientY, e.currentTarget.closest(".knb")) });
      },
      onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
        const z = jetzt.current;
        merke(null);
        if (!z?.laeuft) return;
        gezogen.current = true;
        ablegen({ stueck: z.stueck, fach: z.fach, x: e.clientX, y: e.clientY });
      },
      onPointerCancel: () => merke(null),
    }),
    klick: (tun: () => void) => () => { if (gezogen.current) { gezogen.current = false; return; } tun(); },
    stil: (stueck: number): CSSProperties | undefined => (zug?.laeuft && zug.stueck === stueck ? { transform: `translate(${zug.dx}px, ${zug.dy}px)`, transition: "none", animation: "none", zIndex: 8, pointerEvents: "none" } : undefined),
  };
}

/** Tasten für ein Brett, solange gespielt wird; nicht mit gedrückter Befehlstaste und nicht über einem Fenster */
export function useTasten(spielt: boolean, tun: (taste: string) => boolean): void {
  const neu = useRef(tun);
  neu.current = tun;
  useEffect(() => {
    if (!spielt) return;
    const hoere = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey && !document.querySelector("[role=dialog]") && neu.current(e.key)) e.preventDefault(); };
    window.addEventListener("keydown", hoere);
    return () => window.removeEventListener("keydown", hoere);
  }, [spielt]);
}
