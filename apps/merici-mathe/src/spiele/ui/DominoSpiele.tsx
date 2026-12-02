// Die vier Domino-Spiele als Einzelspiele (Angaben: ../domino-spiele.ts, Baustein: ./Domino.tsx).
import { dominoSolo } from "./Domino";
import { EINHEITEN_DOMINO } from "../einheitenDomino";
import { DEZIMAL_DOMINO } from "../dezimalDomino";
import { TERM_DOMINO } from "../termDomino";
import { WURZEL_DOMINO } from "../wurzelDomino";

export const EinheitenDomino = dominoSolo(EINHEITEN_DOMINO);
export const DezimalDomino = dominoSolo(DEZIMAL_DOMINO);
export const TermDomino = dominoSolo(TERM_DOMINO);
export const WurzelDomino = dominoSolo(WURZEL_DOMINO);
