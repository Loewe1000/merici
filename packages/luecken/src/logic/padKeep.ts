// Alles, was ein Tipp bedienen darf, ohne dass das Tastenfeld zugeht.


/** Erklärung zur Rückmeldung: bevorzugt die des aktiven Felds, sonst die erste falsche/angemerkte Lücke mit why */
/** Alles, was ein Tipp bedienen darf, ohne dass das Tastenfeld zugeht: Felder, Knöpfe, Auswahl, Figuren, Tastenfeld, Dialoge */
export const PAD_KEEP = [
  "[data-gap]", "[data-keep-pad]", "input", "textarea", "select", "button", "a", "label", "summary", "dialog", "svg", "canvas", "video", "audio",
  "[role=button]", "[role=option]", "[role=radio]", "[role=checkbox]", "[role=switch]", "[role=slider]", "[role=menu]", "[role=menuitem]", "[role=listbox]", "[role=radiogroup]", "[role=dialog]",
  "[tabindex]", "[draggable=true]", "[contenteditable=true]", ".pop", ".player-dock", ".pad-float", ".pad-float-pill", ".tpad", ".number-pad", ".dock-bar", ".player-top", ".gap", ".ct-eqchain", ".ct-match", ".sl-row",
].join(",");
