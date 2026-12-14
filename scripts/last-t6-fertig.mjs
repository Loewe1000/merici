// Prüfung „alle Teile da“ für das Lastskript T6 (eigene Datei, damit sie ohne Netz getestet werden kann).
// Fertig heißt: Kein Fach meldet in Stufe 1 (`status`) oder in Stufe 2 (`stufe2`) noch `wird-gerechnet`.
// Fächer, die `nicht-erreichbar`, `keine-daten` oder `keine-berechtigung` melden, rechnen nichts mehr und halten die Messung nicht auf.
export const fertig = (j) => !!j && Array.isArray(j.faecher)
  && j.faecher.every((f) => f && f.status !== "wird-gerechnet" && f.stufe2 !== "wird-gerechnet");
