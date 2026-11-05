// Felder in waagerecht scrollenden Rahmen (Baum, Tafeln, Tabellen) beim Fokus in die Mitte holen:
// Sonst springt das Tastenfeld/„→“ in ein Feld außerhalb des Sichtbereichs, und das Kind tippt blind.

function scrollParentX(el: Element): HTMLElement | null {
  for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
    const overflowX = getComputedStyle(node).overflowX;
    if ((overflowX === "auto" || overflowX === "scroll") && node.scrollWidth > node.clientWidth + 1) return node;
  }
  return null;
}

/** Gibt eine Aufräum-Funktion zurück (Hot-Reload: sonst stapeln sich die Zuhörer) */
export function installScrollFocus(): () => void {
  const onFocus = (event: FocusEvent) => {
    const target = event.target;
    // nur Eingabefelder: Knöpfe und tabindex-Elemente (Zeilen, Karten) sollen die Seite nicht verschieben
    if (!(target instanceof HTMLElement) || !target.matches("input, textarea, [contenteditable], [role='textbox']")) return;
    if (target.closest(".wv-menu-list, .wv-pop, .pop-layer")) return; // frei schwebende Fenster
    const box = scrollParentX(target);
    if (!box) return;
    const a = target.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (a.left >= b.left + 8 && a.right <= b.right - 8) return; // schon gut sichtbar
    // Mindest-Überstand: Wer nur wenige Pixel herausragt, wird nicht verschoben (kein Ruckeln beim Antippen)
    const over = Math.max(b.left - a.left, a.right - b.right);
    if (over < 24) return;
    target.scrollIntoView({ inline: "center", block: "nearest" });
  };
  document.addEventListener("focusin", onFocus);
  return () => document.removeEventListener("focusin", onFocus);
}
