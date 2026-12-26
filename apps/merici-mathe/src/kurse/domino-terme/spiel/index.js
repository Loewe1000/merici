import { starteDomino } from "../../maulwurf-domino/spiel/motor.js";
import { THEMA } from "./thema.js";

export const starteSpiel = (element, optionen) => starteDomino(THEMA, element, optionen);
