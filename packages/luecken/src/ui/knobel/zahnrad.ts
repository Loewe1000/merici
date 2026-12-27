// Umriss eines Zahnrads um den Ursprung, ein Zahn bei Winkel 0. modul = Teilkreisradius je Zahn: Räder mit gleichem modul greifen ineinander.
export function zahnradPfad(zaehne: number, modul: number): string {
  const r = zaehne * modul, aussen = r + modul * 1.5, innen = r - modul * 1.8, schritt = (2 * Math.PI) / zaehne, p = (rad: number, w: number) => `${(rad * Math.cos(w)).toFixed(4)} ${(rad * Math.sin(w)).toFixed(4)}`;
  return `${Array.from({ length: zaehne }, (_, k) => { const m = k * schritt; return `${k ? "L" : "M"}${p(innen, m - schritt * 0.31)}L${p(aussen, m - schritt * 0.14)}L${p(aussen, m + schritt * 0.14)}L${p(innen, m + schritt * 0.31)}`; }).join("")}Z`;
}
/** Anfangsdrehung des Nachbarn (Bogenmaß), damit Zahn auf Lücke trifft. richtung = vom ersten zum zweiten Mittelpunkt, dreh = Drehung des ersten */
export const eingriff = (dreh: number, z: number, zNachbar: number, richtung: number): number => richtung + Math.PI - (Math.PI - (richtung - dreh) * z) / zNachbar;
