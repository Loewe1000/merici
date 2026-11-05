// Ins Bild holen (DOM).


/**
 * Ziel unter der Aufgabe (Fehlerkarte, Lösungsweg) ins Bild holen: nach unten scrollen, bis es (bzw. seine ersten
 * `peek` Pixel) sichtbar ist – aber nie so weit, dass `keep` (Feld bzw. Anweisung) oben aus dem Bild rutscht.
 */
export function revealBelow(main: HTMLElement, target: Element, keep: Element | null, peek = Infinity) {
  const m = main.getBoundingClientRect();
  const t = target.getBoundingClientRect();
  const visBottom = Math.min(m.bottom, window.visualViewport?.height ?? window.innerHeight) - 16;
  const want = Math.min(t.bottom, t.top + peek) - visBottom;
  if (want <= 0) return;
  const limit = keep ? keep.getBoundingClientRect().top - m.top - 12 : want;
  const delta = Math.min(want, Math.max(0, limit));
  if (delta > 0) main.scrollTo({ top: main.scrollTop + delta, behavior: "smooth" });
}
