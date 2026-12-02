// Tipp auf einer Zeichenfläche: gewertet wird nur, wenn der Finger zwischen Aufsetzen und Loslassen höchstens 12 px wandert
// (kein Auslösen beim Scrollen). Statt onClick die Rückgabe auf das Element streuen: {...tippen(() => ...)}.
import type { PointerEvent } from "react";

const MAX_WEG = 12;
let start: { x: number; y: number; ziel: EventTarget } | null = null;

export function tippen(aktion: () => void) {
  return {
    onPointerDown: (e: PointerEvent) => { start = { x: e.clientX, y: e.clientY, ziel: e.currentTarget }; },
    onPointerUp: (e: PointerEvent) => {
      const s = start;
      start = null;
      if (s && s.ziel === e.currentTarget && Math.hypot(e.clientX - s.x, e.clientY - s.y) <= MAX_WEG) aktion();
    },
    onPointerCancel: () => { start = null; },
  };
}
