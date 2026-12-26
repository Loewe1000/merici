// Gleichungen und Punkte im Formelsatz.
import { MINUS, bruch, op, v } from "../../spielwerk/satz.js";
import { kuerze } from "./regeln.js";

const ganz = (n) => (n < 0 ? MINUS : "") + Math.abs(n);
/** Bruch oder ganze Zahl. Das Minus steht in normaler Größe vor dem Bruch */
export const wert = ({ z, n }) => (n === 1 ? ganz(z) : (z < 0 ? MINUS : "") + bruch(Math.abs(z), n));
/** y = 2x − 1, gekürzt geschrieben */
export function gleichung(z, nenner, b) {
  const q = kuerze(z, nenner),
    m = q.n === 1 && Math.abs(q.z) === 1 ? (q.z < 0 ? MINUS : "") : wert(q);
  const teile = q.z ? m + v("x") + (b ? op(b < 0 ? MINUS : "+") + Math.abs(b) : "") : ganz(b);
  return `<span class="mathe eng">${v("y")}${op("=")}${teile}</span>`;
}
export const punkt = (x, y) => `<span class="mathe eng">(${ganz(x)}<span class="strich">|</span>${ganz(y)})</span>`;
/** 1 + 2 + 4 = 7 Punkte. Im doppelten Schuss 2 · (1 + 2 + 4) = 14 Punkte, Minensteine kosten auch dort nur 10 */
export function rechnung({ kristalle, minen, mal, punkte }) {
  const kette = Array.from({ length: kristalle }, (_, i) => 2 ** i).join(op("+")),
    doppelt = mal > 1 && kristalle ? `2${op("·")}${kristalle > 1 ? `(${kette})` : kette}` : kette,
    weg = kristalle ? `${op(MINUS)}10`.repeat(minen) : `${MINUS}10${`${op(MINUS)}10`.repeat(Math.max(0, minen - 1))}`,
    wort = Math.abs(punkte) === 1 ? "Punkt" : "Punkte";
  if (kristalle + minen < 2 && !(mal > 1 && kristalle)) return `<span class="eng">${ganz(punkte)} ${wort}</span>`;
  return `<span class="mathe">${doppelt}${weg}${op("=")}${ganz(punkte)}</span> <span class="eng">${wort}</span>`;
}
