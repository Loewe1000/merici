// Stufen für bahnpunkt.typ: Ort des Elektrons auf der Kreisbahn, Winkel seit dem Start von 0° bis 330° in Schritten von 30° (gegen den Uhrzeigersinn)
import type { Stufe } from "../../../../../../packages/kern/scripts/typst-bilder";

export const BAHNPUNKT_WINKEL = Array.from({ length: 12 }, (_, i) => 30 * i);
export const stufen: Stufe[] = BAHNPUNKT_WINKEL.map((phi) => ({ schluessel: String(phi), inputs: { phi: String(phi) } }));
