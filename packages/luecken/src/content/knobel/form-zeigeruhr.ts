// Form „zeigeruhr“ des Zahlenbretts: zwei Felder (Stunde 1 bis 12, Minute 0 bis 59), dazu eine Uhr mit Zeigern. Auf Wunsch liegt daneben eine
// verdrehte Uhr ohne Zahlen. Winkel in halben Grad, damit alles ganze Zahlen sind.
import { knobelForm } from "./arten";
import { knobelMessung, knobelRegel } from "./regeln";
import type { Stand } from "./typen";

export interface ZeigeruhrAngabe { /** gefundene Uhr: Winkel der Zeiger in halben Grad ab oben, im Uhrzeigersinn (Stunde, Minute), Verdrehung schon enthalten */ gefunden?: [number, number]; /** beide Zeiger gleich lang */ gleich?: true; /** nach „Prüfen“ den Winkel zwischen den Zeigern zeigen */ winkel?: true }
declare module "./typen" {
  interface ZahlenFormen { zeigeruhr: true }
  interface ZahlenBrett { zeigeruhr?: ZeigeruhrAngabe }
}

export type Uhrzeit = { stunde: number; minute: number };
export const zeitVon = (stand: Stand): Uhrzeit => (stand.art === "zahlen" ? { stunde: Number(stand.texte[0]) || 12, minute: Number(stand.texte[1]) || 0 } : { stunde: 12, minute: 0 });
export const zeitText = ({ stunde, minute }: Uhrzeit): string => `${stunde}:${String(minute).padStart(2, "0")}`;
/** Winkel der Zeiger in halben Grad ab der 12: [Stunde, Minute] */
export const zeigerVon = ({ stunde, minute }: Uhrzeit): [number, number] => [(stunde % 12) * 60 + minute, minute * 12];
/** Drehung vom Stunden- zum Minutenzeiger im Uhrzeigersinn, 0 bis 719 halbe Grad */
export const drehung = ([h, m]: readonly [number, number]): number => (((m - h) % 720) + 720) % 720;
/** Winkel zwischen den Zeigern in halben Grad, höchstens 360 */
export const zwischenwinkel = (zeiger: readonly [number, number]): number => { const d = drehung(zeiger); return Math.min(d, 720 - d); };
export const gradText = (halbe: number): string => `${Math.floor(halbe / 2)}${halbe % 2 ? ",5" : ""}°`;

knobelForm("zahlen", "zeigeruhr", {
  brettText: ({ zeigeruhr: u }) => `Uhr mit Stunde und Minute einstellen.${u?.gefunden ? ` Gefundene Uhr ohne Zahlen, verdreht: Der Winkel vom Stunden- zum Minutenzeiger ist im Uhrzeigersinn ${gradText(drehung(u.gefunden))}.${u.gleich ? " Beide Zeiger sind gleich lang." : ""}` : ""}`,
  standText: (_, s) => `${zeitText(zeitVon(s))} Uhr`,
  maengel: (brett) => (brett.felder.length === 2 && brett.zeigeruhr ? [] : ["Zeigeruhr: zwei Felder, Stunde und Minute"]),
});

/** Die Zeiger stehen zueinander wie auf der gefundenen Uhr */
knobelRegel("zeigeruhr.wieGefunden", (v) => {
  if (v.brett.art !== "zahlen" || !v.brett.zeigeruhr?.gefunden) return null;
  const zeit = zeitVon(v.stand), ist = drehung(zeigerVon(zeit)), soll = drehung(v.brett.zeigeruhr.gefunden);
  if (ist === soll) return null;
  if (ist === (720 - soll) % 720) return `Um ${zeitText(zeit)} Uhr ist der Winkel gleich groß, aber ${v.brett.zeigeruhr.gleich ? "andersherum" : "der große Zeiger steht auf der anderen Seite"}.`;
  return `Um ${zeitText(zeit)} Uhr stehen die Zeiger anders zueinander als auf der gefundenen Uhr.`;
});
/** Winkel zwischen den Zeigern genau so groß. Daten: grad (ganze Zahl) */
knobelRegel("zeigeruhr.winkel", (v, d) => {
  const zeit = zeitVon(v.stand), ist = zwischenwinkel(zeigerVon(zeit)), soll = Number(d.grad) * 2;
  return ist === soll ? null : `Um ${zeitText(zeit)} Uhr ${ist === 2 ? "ist" : "sind"} es ${gradText(ist)}. Gesucht ${soll === 2 ? "ist" : "sind"} ${gradText(soll)}.`;
});
/** Zeile für den Zettel: „4:20 Uhr, 10°“ */
knobelMessung("zeigeruhr.zeile", (v) => { const zeit = zeitVon(v.stand); return `${zeitText(zeit)} Uhr, ${gradText(zwischenwinkel(zeigerVon(zeit)))}`; });
