import type { Wuerfelfarbe } from "../../content/knobel/bild-duell";
/** Zeichen der drei Würfel in einem Feld von −7 bis 7: Kreis, Quadrat, Dreieck */
export const DUELLZEICHEN: Record<Wuerfelfarbe, string> = { rot: "M0 -6A6 6 0 1 1 -.01 -6Z", blau: "M-5.4 -5.4H5.4V5.4H-5.4Z", gruen: "M0 -7L6.8 5H-6.8Z" };
