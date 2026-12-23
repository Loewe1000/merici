// Die drei Domino-Spiele als Einzelspiele (Angaben: ../domino-spiele.ts, Baustein: ./Domino.tsx).
import { dominoSolo } from "./Domino";
import { EINHEITEN_DOMINO } from "../einheitenDomino";
import { TERM_DOMINO } from "../termDomino";
import { WURZEL_DOMINO } from "../wurzelDomino";

export { EinheitenVorschau, TermVorschau, WurzelVorschau } from "./DominoBilder";
export const EinheitenDomino = dominoSolo(EINHEITEN_DOMINO, "glocke");
export const TermDomino = dominoSolo(TERM_DOMINO, "rakete");
export const WurzelDomino = dominoSolo(WURZEL_DOMINO, "baum");
