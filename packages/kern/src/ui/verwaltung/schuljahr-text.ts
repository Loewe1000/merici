// Seite „Schuljahr“ (Paket 18.5): das Ziel des Links je Punkt; Titel und Sätze stehen in schuljahr-saetze.ts. Ohne React, testbar.
import type { SchuljahrPunkt, SchuljahrSchluessel } from "../../shared/verwaltung-types";
import { verwaltungHref } from "./adressen";
import { einsViele } from "./schuljahr-saetze";

export * from "./schuljahr-saetze";

const KALENDER = { href: verwaltungHref.einstellungen("kalender"), label: "Zum Schulkalender" };
const KLASSENLEITUNG = { href: verwaltungHref.klassenleitung(), label: "Zur Klassenleitung" };
export const PUNKT_ZIEL: Record<SchuljahrSchluessel, { href: string; label: string }> = {
  "ferien-laufend": KALENDER,
  "ferien-naechstes": KALENDER,
  antraege: KLASSENLEITUNG,
  "klassenleitung-endet": KLASSENLEITUNG,
  "klassen-ohne-leitung": KLASSENLEITUNG,
  "einzelkind-endet": KLASSENLEITUNG,
  "ohne-anmeldung": { href: verwaltungHref.konten(), label: "Zu den Konten" },
};

/**
 * Beschriftung des Links: bei einem offenen Punkt die Handlung mit ihrer Zahl („2 Anträge entscheiden“) oder der einen Klasse, sonst nur der Weg zur Seite
 */
export function linkText(p: SchuljahrPunkt): string {
  const n = p.zahl ?? 0;
  if (p.stand !== "offen") return PUNKT_ZIEL[p.schluessel].label;
  const leitung = (tun: string) => (n === 1 && p.klassen?.length === 1 ? `Klassenleitung für ${p.klassen[0]!.replace(/^Klasse\s*/i, "")} ${tun}` : `${einsViele(n, "Klassenleitung", "Klassenleitungen")} ${tun}`);
  switch (p.schluessel) {
    case "ferien-laufend": case "ferien-naechstes": return "Ferien eintragen";
    case "antraege": return `${einsViele(n, "Antrag", "Anträge")} entscheiden`;
    case "klassenleitung-endet": return leitung("prüfen");
    case "klassen-ohne-leitung": return leitung("eintragen");
    case "einzelkind-endet": return `${einsViele(n, "Recht", "Rechte")} prüfen`;
    case "ohne-anmeldung": return `${(p.rollen?.lehrkraefte ?? 1) === 0 ? einsViele(n, "Kind", "Kinder") : einsViele(n, "Konto", "Konten")} ansehen`;
  }
}
