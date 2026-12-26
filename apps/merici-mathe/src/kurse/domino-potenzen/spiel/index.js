// Einstieg in „Maulwurf-Domino: Potenzen“ (Klasse 10). Regeln, Maulwurf, Höhle und Bedienung kommen aus dem Motor.
import { starteDomino } from "../../maulwurf-domino/spiel/motor.js";
import { THEMA } from "./thema.js";

export const starteSpiel = (element, optionen) => starteDomino(THEMA, element, optionen);
