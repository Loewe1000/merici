// Stücke aus einem Vorrat auf Plätze legen, alles in EINER Zeichnung (SVG): erst Stück, dann Platz antippen oder umgekehrt, oder ziehen.
// Ein liegendes Stück antippen wählt es, noch einmal antippen legt es zurück. Für Räderwerk und Fliesenkranz.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

export type Stelle = { von: "vorrat"; sorte: number } | { von: "platz"; nr: number };
export const gleicheStelle = (a: Stelle | null, b: Stelle | null): boolean => !!a && !!b && (a.von === "vorrat" ? b.von === "vorrat" && a.sorte === b.sorte : b.von === "platz" && a.nr === b.nr);

export interface GreifAngaben {
  spielt: boolean;
  /** Stelle des Zeigers in der Zeichnung */
  ziel(e: { clientX: number; clientY: number }): { x: number; y: number } | null;
  /** Was liegt hier? Vorrat (nur mit Stücken), liegendes Stück oder leerer Platz */
  was(x: number, y: number): Stelle | null;
  /** Platz, auf den ein losgelassenes Stück fällt */
  platz(x: number, y: number): number | null;
  belegt(nr: number): boolean;
  /** Stück aus dem Vorrat auf einen Platz (was dort lag, geht zurück) */
  lege(sorte: number, nr: number): void;
  tausche(a: number, b: number): void;
  nimm(nr: number): void;
  /** Antippen im Vorrat ohne gewählten Platz legt gleich hierhin; null = Stück nur wählen */
  gleich?(sorte: number): number | null;
}

export function useGreifen(a: GreifAngaben) {
  const [gewaehlt, setGewaehlt] = useState<Stelle | null>(null);
  const [zug, setZug] = useState<{ stelle: Stelle; x: number; y: number; ueber: number | null } | null>(null);
  const start = useRef<{ stelle: Stelle | null; x: number; y: number; zieht: boolean } | null>(null);
  useEffect(() => { if (!a.spielt) { setGewaehlt(null); setZug(null); start.current = null; } }, [a.spielt]);

  const tippe = (s: Stelle | null) => {
    const w = gewaehlt;
    if (!a.spielt) return;
    if (!s) { setGewaehlt(null); return; }
    const hin = !w && s.von === "vorrat" ? a.gleich?.(s.sorte) ?? null : null;
    if (hin !== null && s.von === "vorrat") { a.lege(s.sorte, hin); return; }
    if (!w) { setGewaehlt(s); return; }
    if (gleicheStelle(w, s)) { if (s.von === "platz" && a.belegt(s.nr)) a.nimm(s.nr); setGewaehlt(null); return; }
    if (w.von === "vorrat") { if (s.von === "vorrat") setGewaehlt(s); else { a.lege(w.sorte, s.nr); setGewaehlt(null); } return; }
    if (s.von === "vorrat") { a.lege(s.sorte, w.nr); setGewaehlt(null); return; }
    if (a.belegt(w.nr)) { a.tausche(w.nr, s.nr); setGewaehlt(null); } else setGewaehlt(s);
  };
  const greifbar = (s: Stelle | null): s is Stelle => !!s && (s.von === "vorrat" || a.belegt(s.nr));

  const zeiger = {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
      const p = a.spielt && e.button === 0 ? a.ziel(e) : null;
      if (!p) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current = { stelle: a.was(p.x, p.y), x: e.clientX, y: e.clientY, zieht: false };
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      const s = start.current;
      if (!s || !greifbar(s.stelle) || (!s.zieht && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 8)) return;
      const p = a.ziel(e);
      s.zieht = true;
      if (p) { setGewaehlt(null); setZug({ stelle: s.stelle, ...p, ueber: a.platz(p.x, p.y) }); }
    },
    onPointerUp: (e: PointerEvent<SVGSVGElement>) => {
      const s = start.current, p = a.ziel(e);
      start.current = null;
      setZug(null);
      if (!s || !p) return;
      if (!s.zieht) { tippe(s.stelle); return; }
      const nr = a.platz(p.x, p.y), von = s.stelle!;
      if (von.von === "vorrat") { if (nr !== null) a.lege(von.sorte, nr); } else if (nr === null) a.nimm(von.nr); else if (nr !== von.nr) a.tausche(von.nr, nr);
    },
    onPointerCancel: () => { start.current = null; setZug(null); },
  };
  /** Eigenschaften eines Stücks oder Platzes für Tastatur und Vorlesen */
  const knopf = (s: Stelle, name: string) => (a.spielt
    ? { role: "button", tabIndex: 0, "aria-label": name, "aria-pressed": gleicheStelle(gewaehlt, s), onKeyDown: (e: KeyboardEvent) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); tippe(s); } }
    : { role: "img", "aria-label": name });
  return { gewaehlt, zug, zeiger, knopf };
}
