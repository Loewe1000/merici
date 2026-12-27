// Texte zu Rechen- und Termkarten: Kurzform der Listen („+6“, „-7“, „*-3“, „/2“, „x“ = − deine Zahl) und Terme als Formel in Sätzen
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { EIGENE } from "@schule/luecken/src/content/knobel/bild-rechenreihe";

export function kartenText(kurz: string): string {
  if (kurz === "x") return EIGENE;
  const zahl = kurz.slice(1), zeichen = { "+": "+", "-": "−", "*": "·", "/": ":" }[kurz[0]];
  return `${zeichen} ${zahl.startsWith("-") ? `(−${zahl.slice(1)})` : zahl}`;
}
/** Term oder Rechenkarte als Formel im Satz: „3x − 5“, „· (−3)“; Wörter und einzelne Zahlen bleiben Text */
export const formel = (term: string): string => (/[a-z]{2}|^\d+$/.test(term) ? term : `$${term.replace(/−/g, "-").replace(/^· /, "{\\cdot}").replace(/^: /, "{:}").replace(/· ?/g, "\\cdot ")}$`);
/** ein x mitten im Satz als Variable setzen; Anführungszeichen kommen mit in die Formel, sonst rutscht „“ in die nächste Zeile */
const mitX = <T extends string | undefined>(text: T): T => text?.replace(/„\$([+-]?)([^$]+)\$“/g, "$$\\text{„}{$1}$2\\text{“}$$").replace(/(?<=[a-zäöüß] )x(?= [a-zäöüß]|[.,?])/g, "$$x$$") as T;

/** knobelAufgabe mit gesetztem x in allen Sätzen außer der Frage */
export const termAufgabe: typeof knobelAufgabe = (a) => knobelAufgabe({
  ...a, regelzeile: mitX(a.regelzeile), ueberraschung: mitX(a.ueberraschung), tipps: a.tipps.map(mitX) as typeof a.tipps, weg: a.weg.map((s) => ({ ...s, text: mitX(s.text) })),
  ...(a.tippJeLoesung ? { tippJeLoesung: a.tippJeLoesung.map((l) => ({ ...l, tipp: mitX(l.tipp) })) } : {}),
});
