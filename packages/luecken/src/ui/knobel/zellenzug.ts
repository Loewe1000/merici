// Tippen, Wischen und Pfeiltasten auf einem Feld aus Kästchen: aus Zeigerbewegungen werden Kästchen, beim schnellen Wischen auch die dazwischen,
// immer von Seite zu Seite. Für Teppich, Schatzkarte, Bezirke und Drachengold; was ein Kästchen bedeutet, entscheidet das Brett.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useZiel } from "./useZiel";

/** Einheiten der Zeichnung je Kästchen: Schrift unter einem Pixel zeichnet Safari nicht */
export const E = 100;

export interface ZellenAngaben {
  spalten: number;
  zeilen: number;
  spielt: boolean;
  /** Kästchen an dieser Stelle der Zeichnung (zieht = beim Wischen); ohne Angabe: Kästchen zu je 100 Einheiten ab (0|0) */
  wo?(x: number, y: number, zieht: boolean): number | null;
  /** beim Wischen nur die berührten Kästchen melden, nicht die dazwischen */
  direkt?: boolean;
  /** Kästchen, das die Tabulatortaste zuerst trifft */
  erstes?: number;
  /** Finger setzt auf (auch Leertaste); false = nichts zu tun, kein Wischen */
  beginn(i: number, taste: boolean): boolean | void;
  /** nächstes Kästchen beim Wischen */
  weiter?(i: number): void;
  /** Finger hebt ab; gewischt = mindestens ein anderes Kästchen berührt */
  ende?(gewischt: boolean): void;
}

export function useZellen({ spalten, zeilen, spielt, wo, direkt, erstes = 0, beginn, weiter, ende }: ZellenAngaben) {
  const svg = useRef<SVGSVGElement>(null), ziel = useZiel(svg);
  const [zeiger, setZeiger] = useState(erstes);
  const zug = useRef<{ letzte: number; gewischt: boolean } | null>(null);
  const stelle = (e: PointerEvent, zieht = false): number | null => {
    const p = ziel(e);
    if (!p) return null;
    if (wo) return wo(p.x, p.y, zieht);
    const x = Math.floor(p.x / E), y = Math.floor(p.y / E);
    return x < 0 || y < 0 || x >= spalten || y >= zeilen ? null : y * spalten + x;
  };
  const auf = () => { const z = zug.current; zug.current = null; if (z) ende?.(z.gewischt); };
  return {
    svg,
    zeiger: {
      onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
        const i = spielt && e.button === 0 ? stelle(e) : null;
        if (i === null) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setZeiger(i);
        zug.current = beginn(i, false) === false ? null : { letzte: i, gewischt: false };
      },
      onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
        const z = zug.current, i = z && weiter ? stelle(e, true) : null;
        if (!z || i === null || i === z.letzte) return;
        const zx = i % spalten, zy = Math.floor(i / spalten);
        let x = z.letzte % spalten, y = Math.floor(z.letzte / spalten);
        zug.current = { letzte: i, gewischt: true };
        if (direkt) { weiter!(i); return; }
        while (x !== zx || y !== zy) { if (Math.abs(zx - x) >= Math.abs(zy - y)) x += Math.sign(zx - x); else y += Math.sign(zy - y); weiter!(y * spalten + x); }
      },
      onPointerUp: auf,
      onPointerCancel: auf,
    },
    /** Eigenschaften eines Kästchens zum Bedienen mit der Tastatur */
    feld: (i: number) => (!spielt ? { role: "img" as const } : {
      role: "button" as const, tabIndex: zeiger === i ? 0 : -1, "data-feld": i,
      onKeyDown: (e: KeyboardEvent) => {
        const schritt = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
        if (schritt) {
          e.preventDefault();
          // Lücken im Feld überspringen
          for (let x = (i % spalten) + schritt[0], y = Math.floor(i / spalten) + schritt[1]; x >= 0 && y >= 0 && x < spalten && y < zeilen; x += schritt[0], y += schritt[1]) {
            const da = svg.current?.querySelector<SVGElement>(`[data-feld="${y * spalten + x}"]`);
            if (da) { setZeiger(y * spalten + x); da.focus(); break; }
          }
        } else if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (beginn(i, true) !== false) ende?.(false); }
      },
    }),
  };
}
