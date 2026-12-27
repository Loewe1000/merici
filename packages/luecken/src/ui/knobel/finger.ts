// Ein Finger auf einer Zeichnung, die in „Handypixeln“ gezeichnet ist (viewBox 366 breit): aufsetzen, fahren, loslassen. Tippen oder Ziehen entscheidet
// weit (ab 7 px). Für Bretter, bei denen nicht das Gitter der Ebene, sondern eine Achse, eine Kurve oder ein Körper der Untergrund ist.
import { useEffect, useRef, type PointerEvent } from "react";
import { useZiel } from "./useZiel";

/** Stelle in Einheiten der Zeichnung; je = Einheiten für einen Bildschirmpunkt (22 * je = halbe Fingerbreite) */
export interface Stelle { x: number; y: number; je: number; weit: boolean; finger: boolean }

export function useFinger(spielt: boolean, tun: { runter: (p: Stelle) => void; fahr?: (p: Stelle) => void; hoch: (p: Stelle) => void; ab?: () => void }) {
  const svg = useRef<SVGSVGElement>(null), ziel = useZiel(svg), start = useRef<{ x: number; y: number; weit: boolean } | null>(null), neu = useRef(tun);
  neu.current = tun;
  useEffect(() => { if (!spielt && start.current) { start.current = null; neu.current.ab?.(); } }, [spielt]);
  const stelle = (e: PointerEvent): Stelle | null => {
    const p = ziel(e), a = svg.current?.getScreenCTM()?.a;
    return p && a ? { ...p, je: 1 / a, weit: !!start.current?.weit, finger: e.pointerType === "touch" } : null;
  };
  return {
    svg,
    griff: {
      onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
        if (!spielt || e.button !== 0 || start.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = { x: e.clientX, y: e.clientY, weit: false };
        const p = stelle(e);
        if (p) neu.current.runter(p);
      },
      onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
        const s = start.current;
        if (!s) return;
        s.weit ||= Math.hypot(e.clientX - s.x, e.clientY - s.y) >= 7;
        const p = stelle(e);
        if (p) neu.current.fahr?.(p);
      },
      onPointerUp: (e: PointerEvent<SVGSVGElement>) => { if (!start.current) return; const p = stelle(e); start.current = null; if (p) neu.current.hoch(p); else neu.current.ab?.(); },
      onPointerCancel: () => { if (start.current) { start.current = null; neu.current.ab?.(); } },
    },
  };
}
