// Karten mit Brüchen und Termen: mathematisch gesetzt (form „term“), mit genauem Wert für die Regeln „genau…“.
import { alsZahl, bruch, type Bruch } from "./bruch";
import type { Karte } from "./typen";

/** bruchKarte(5, 12) zeigt 5/12 mit waagerechtem Strich. Der Aufdruck bleibt, wie er ist (6/8 wird nicht gekürzt), der Wert ist genau. */
export function bruchKarte(zaehler: number, nenner = 1): Karte {
  const wert = bruch(zaehler, nenner), betrag = Math.abs(zaehler);
  return { text: `${wert[0] < 0 ? "−" : ""}${nenner === 1 ? betrag : `${betrag}/${Math.abs(nenner)}`}`, form: "term", bruch: [wert[0], wert[1]], wert: alsZahl(wert) };
}
/** termKarte("3x − 5"), termKarte("+ 2/3", bruch(2, 3)): wert nur, wenn die Karte für eine Zahl steht */
export const termKarte = (text: string, wert?: Bruch): Karte => ({ text, form: "term", ...(wert ? { bruch: [wert[0], wert[1]], wert: alsZahl(wert) } : {}) });
