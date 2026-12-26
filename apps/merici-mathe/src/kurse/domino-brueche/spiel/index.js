// Einstieg in „Maulwurf-Domino: Brüche“: Steine mit Brüchen, Dezimalzahlen, Prozenten und Quotienten (Klasse 6)
import { starteDomino } from "../../maulwurf-domino/spiel/motor.js";
import { THEMA } from "./thema.js";

export const starteSpiel = (element, optionen) => starteDomino(THEMA, element, optionen);
