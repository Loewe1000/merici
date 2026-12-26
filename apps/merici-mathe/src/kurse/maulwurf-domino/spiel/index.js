// Einstieg in „Maulwurf-Domino“: Steine mit Wurzeltermen anlegen, wo der Wert gleich ist (Quadratwurzeln, Klasse 9)
import { starteDomino } from "./motor.js";
import { THEMA } from "./wurzeln.js";

export const starteSpiel = (element, optionen) => starteDomino(THEMA, element, optionen);
