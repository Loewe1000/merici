// TEST: ein unten angedocktes Tastenfeld darf das Feld nicht verdecken. Im Player rollt nicht die Seite selbst, deshalb bekommt
// der nächste rollende Vorfahr des Felds (sonst body) unten Platz, und das Feld wird bis über das Tastenfeld gerollt.
import { useLayoutEffect, type RefObject } from "react";

function roller(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(p).overflowY)) return p;
  }
  return null;
}

/** anchor = Element, das sichtbar bleiben soll; pad = das Tastenfeld (position: fixed, bottom: 0) oder ein Selektor dafür; offen = ob es gerade da ist */
export function useTastenfeldPlatz(anchor: RefObject<HTMLElement | null>, pad: RefObject<HTMLElement | null> | string, offen: boolean) {
  useLayoutEffect(() => {
    const el = anchor.current;
    if (!offen || !el) return;
    const box = roller(el);
    const ziel = box ?? document.body;
    const vorher = ziel.style.paddingBottom;
    let beobachter: ResizeObserver | null = null;
    const passen = () => {
      const p = typeof pad === "string" ? document.querySelector<HTMLElement>(pad) : pad.current;
      if (!p) return;
      const oben = p.getBoundingClientRect().top;
      const unten = box ? box.getBoundingClientRect().bottom : window.innerHeight;
      ziel.style.paddingBottom = `${Math.max(0, unten - oben) + 24}px`;
      const fehlt = el.getBoundingClientRect().bottom + 12 - oben;
      if (fehlt > 0) (box ?? window).scrollBy({ top: fehlt, behavior: "smooth" });
    };
    // erst nach dem nächsten Bild: das Tastenfeld (Portal) ist dann da
    const bild = requestAnimationFrame(() => {
      const p = typeof pad === "string" ? document.querySelector<HTMLElement>(pad) : pad.current;
      if (p && typeof ResizeObserver !== "undefined") { beobachter = new ResizeObserver(passen); beobachter.observe(p); }
      passen();
    });
    window.addEventListener("resize", passen);
    return () => {
      cancelAnimationFrame(bild);
      beobachter?.disconnect();
      window.removeEventListener("resize", passen);
      ziel.style.paddingBottom = vorher;
    };
  }, [anchor, pad, offen]);
}
