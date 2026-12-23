// Überlagerungen (Anleitung, Finale) halten den Fokus fest: alles andere auf der Seite ist solange „inert“ (nicht antippbar,
// nicht mit Tab erreichbar), Tab läuft im Dialog im Kreis, Escape schließt. Danach geht der Fokus zurück.
import { useEffect, useRef, type RefObject } from "react";

export function useDialog(decke: RefObject<HTMLElement | null>, offen: boolean, onEscape: () => void, zurueck?: () => HTMLElement | null | undefined) {
  const esc = useRef(onEscape);
  esc.current = onEscape;
  const ziel = useRef(zurueck);
  ziel.current = zurueck;
  useEffect(() => {
    const el = decke.current;
    if (!offen || !el) return;
    const gesperrt = [...document.body.children].filter((k): k is HTMLElement => k instanceof HTMLElement && k !== el && !k.inert);
    gesperrt.forEach((k) => { k.inert = true; });
    const erreichbar = () => [...el.querySelectorAll<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter((k) => !k.matches(":disabled"));
    if (!el.contains(document.activeElement)) (el.querySelector<HTMLElement>("[tabindex='-1']") ?? erreichbar()[0])?.focus();
    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); esc.current(); return; }
      if (e.key !== "Tab") return;
      const k = erreichbar();
      if (!k.length) return;
      e.preventDefault();
      const i = k.indexOf(document.activeElement as HTMLElement);
      k[i < 0 ? (e.shiftKey ? k.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + k.length) % k.length].focus();
    };
    document.addEventListener("keydown", taste, true);
    return () => {
      document.removeEventListener("keydown", taste, true);
      gesperrt.forEach((k) => { k.inert = false; });
      ziel.current?.()?.focus({ preventScroll: true });
    };
  }, [decke, offen]);
}
