// Typenschild (t: "typenschild", Klasse 7, ohne Lücke): Daten und Beschreibung als Text (Vorlesehilfe, MCP, Aufgabenprotokoll).
// Die Leistungsangabe steht in W oder kW auf dem Schild; weitere Aufschriften (Spannung, Frequenz) sind bloßer Text und werden nie gerechnet.
import type { TypenschildContent } from "../types";

/** Leistung als Aufschrift, z. B. „2000 W“ oder „1,5 kW“ (Komma, schmales Leerzeichen vor der Einheit) */
export function leistungAufschrift(l: NonNullable<TypenschildContent["leistung"]>): string {
  const zahl = String(l.wert).replace(".", ",");
  return `${zahl} ${l.einheit}`;
}

/** Leistung in Watt */
export const leistungInWatt = (l: NonNullable<TypenschildContent["leistung"]>): number => (l.einheit === "kW" ? Math.round(l.wert * 1000) : l.wert);

export const PRUEFZEICHEN: Record<NonNullable<TypenschildContent["zeichen"]>[number], string> = {
  ce: "CE-Zeichen",
  isoliert: "Zeichen für doppelte Isolierung (Quadrat im Quadrat)",
  tonne: "durchgestrichene Mülltonne (nicht in den Hausmüll)",
};

export function typenschildText(c: TypenschildContent): string {
  const teile = [
    `Hersteller ${c.hersteller}`,
    c.modell ? `Modell ${c.modell}` : null,
    c.leistung ? `${c.wort ?? "Leistung"} ${leistungAufschrift(c.leistung)}` : null,
    ...(c.weitere ?? []).map(([k, v]) => `${k} ${v}`),
    ...(c.zeichen ?? []).map((z) => PRUEFZEICHEN[z]),
  ].filter((x): x is string => !!x);
  return `Typenschild „${c.geraet}“: ${teile.join(", ")}.`;
}
