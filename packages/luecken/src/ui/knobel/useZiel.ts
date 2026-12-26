import { useCallback, type RefObject } from "react";

/** Stelle eines Zeigers in den Einheiten der Zeichnung (viewBox) */
export function useZiel(svg: RefObject<SVGSVGElement | null>) {
  return useCallback((e: { clientX: number; clientY: number }): { x: number; y: number } | null => {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    return { x: p.x, y: p.y };
  }, [svg]);
}
