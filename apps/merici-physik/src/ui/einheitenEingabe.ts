// Größe mit Einheit: welche Eingabe gilt, wann an die Einheit erinnert wird und wie „Deine Angabe“ gesetzt wird. Rein, ohne Ansicht.
import { parseNumber, parseUnit, unitToLatex } from "@schule/luecken/src/content/si";
import { splitGroesse } from "../content/physik/groessecheck";
import type { GroesseGap } from "../content/types";

/** bis zu diesem Jahrgang der ÜBUNG (Katalog) wird die Einheit ausgewählt, darüber geschrieben */
export const AUSWAHL_BIS_JAHRGANG = 8;

/**
 * „auswahl“: Zahl eingeben und Einheit antippen. „schreiben“: die ganze Größe mit der Einheitentastatur schreiben.
 * jahrgang = Buch der Übung, nicht die Klasse des Kindes. Ohne Einheitenliste gibt es nichts zu wählen; ist der Jahrgang
 * unbekannt, entscheidet allein die Liste. (Felder mit fester Einheit, unitMode "exact", fragen hier nicht.)
 */
export function einheitenEingabe(jahrgang: number | null | undefined, units: readonly string[] | undefined): "auswahl" | "schreiben" {
  if (!units?.length) return "schreiben";
  return jahrgang == null || jahrgang <= AUSWAHL_BIS_JAHRGANG ? "auswahl" : "schreiben";
}

/** Zahl steht da, die Einheit fehlt, obwohl die Lösung eine hat: dann nachfragen, statt einen Versuch zu zählen */
export function einheitFehlt(gap: Pick<GroesseGap, "unit" | "unitMode">, value: string, unit: string): boolean {
  return gap.unitMode !== "exact" && !!gap.unit.trim() && !unit.trim() && parseNumber(value) !== null;
}

const HOCH = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/** die eigene Angabe für die Rückmeldung, als Formel mit echtem Bruch (nie „m/s“) */
export function angabeText(value: string, unit: string): string {
  const q = splitGroesse(value, unit);
  const zahl = q.value.trim().replace(/[$\\]/g, "");
  const einheit = q.unit.trim().replace(/[$\\]/g, "");
  if (!einheit) return zahl;
  // Unbekanntes bleibt, wie es geschrieben wurde; nur ein Schrägstrich wird auch dann zum Bruch
  if (!parseUnit(einheit) && !einheit.includes("/")) return `${zahl} ${einheit}`.trim();
  const tex = unitToLatex(einheit);
  if (parseNumber(zahl) === null) return `${zahl} $${tex}$`.trim();
  const zahlTex = zahl
    .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => "^" + [...m].map((c) => (c === "⁻" ? "-" : String(HOCH.indexOf(c)))).join(""))
    .replace(/−/g, "-")
    .replace(/,/g, "{,}")
    .replace(/\s*[·*⋅x×]\s*10\s*\^\s*\(?(-?\d+)\)?$/, "\\cdot 10^{$1}");
  return `$${zahlTex}\\,${tex}$`;
}
