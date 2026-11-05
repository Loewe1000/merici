// Sicherung vor dem Zeichnen: Darstellungen mit riesigen Maßen (Millionen Markierungen/Kästchen) oder Schrittweite ≤ 0 würden
// den Tab hängen. Dieselbe Logik wie die Werkstatt-Prüfung (src/content/workshop/limits.ts), nur mit großzügigen Grenzen
// (eingebaute Aufgaben liegen weit darunter); gezeichnet wird auch alles, was die strenge Werkstatt-Grenze überschreitet.
import { DRAW_LIMITS, limitsProblem } from "@app/src/content/workshop/limits";

/** Meldung (für die Werkstatt), wenn die Darstellung nicht gezeichnet werden soll; sonst null */
export function drawProblem(node: { t: string } & Record<string, any>): string | null {
  // fehlende Angaben nimmt die Zeichnung selbst als Vorgabe: nur Angegebenes wird begrenzt
  if (node.t === "coord" && node.xMax === undefined) return null;
  if (node.t === "bars" && node.axisStep === undefined) return null;
  if (node.t === "hist" && (node.yStep === undefined || node.yMax === undefined)) return null;
  // Verteilung/Geräte/Pfeildiagramm: fehlen die Listen, fängt die Fehlerkapsel der Darstellung das ab (kein Maß zu prüfen)
  if ((node.t === "chance" && !Array.isArray(node.devices)) || (node.t === "dist" && !Array.isArray(node.series)) || (node.t === "arrowdiag" && !(Array.isArray(node.left) && Array.isArray(node.right) && Array.isArray(node.arrows)))) return null;
  return limitsProblem(node, DRAW_LIMITS);
}
