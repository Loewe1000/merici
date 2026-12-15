// Seite „Schuljahr“ (Paket 18.5): aus den Punkten des Servers je ein Satz und das Ziel des Links. Ohne React, testbar. Texte an die Verwaltung: sachlich, ohne Anrede.
import type { SchuljahrPunkt, SchuljahrSchluessel, SchuljahrStand } from "../../shared/verwaltung-types";
import { verwaltungHref } from "./adressen";

/** „2026/27“ */
export const schuljahrName = (beginn: number): string => `${beginn}/${String((beginn + 1) % 100).padStart(2, "0")}`;

export const PUNKT_TITEL: Record<SchuljahrSchluessel, string> = {
  "ferien-laufend": "Ferien im laufenden Schuljahr",
  "ferien-naechstes": "Ferien im nächsten Schuljahr",
  antraege: "Anträge auf Klassenleitung",
  "klassenleitung-endet": "Klassenleitungen, die bald enden",
  "klassen-ohne-leitung": "Klassen ohne Klassenleitung",
  "einzelkind-endet": "Rechte für einzelne Kinder, die bald enden",
  "ohne-anmeldung": "Konten ohne Anmeldung",
};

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

const einsViele = (n: number, eins: string, viele: string) => `${n} ${n === 1 ? eins : viele}`;

/** Ein Satz zum Stand eines Punkts */
export function punktSatz(p: SchuljahrPunkt, s: Pick<SchuljahrStand, "schuljahr" | "vorlaufTage">): string {
  const n = p.zahl ?? 0;
  if (p.stand === "nicht-pruefbar") {
    return p.grund === "keine-klassen"
      ? "Noch nicht prüfbar: In diesem Schuljahr ist noch keine Klasse bekannt. Klassen erscheinen, sobald sich ihre Lehrkräfte anmelden."
      : "Dieser Punkt lässt sich gerade nicht prüfen.";
  }
  const jahr = schuljahrName(p.schuljahr ?? s.schuljahr);
  const seit = `seit dem 01.08.${s.schuljahr}`;
  switch (p.schluessel) {
    case "ferien-laufend":
    case "ferien-naechstes":
      return n > 0 ? `Die Ferien für ${jahr} fehlen oder sind unvollständig.` : `Die Ferien für ${jahr} sind eingetragen.`;
    case "antraege": {
      if (n === 0) return "Kein Antrag wartet auf eine Entscheidung.";
      const v = p.verlaengerungen ?? 0;
      return `${einsViele(n, "Antrag wartet", "Anträge warten")} auf eine Entscheidung${v > 0 ? `, davon ${einsViele(v, "Verlängerung", "Verlängerungen")}` : ""}.`;
    }
    case "klassenleitung-endet":
      return n > 0 ? `${einsViele(n, "Klassenleitung endet", "Klassenleitungen enden")} in den nächsten ${s.vorlaufTage} Tagen. Verlängern kann sie die Lehrkraft mit einem neuen Antrag in „Mein Konto“.` : `In den nächsten ${s.vorlaufTage} Tagen endet keine Klassenleitung.`;
    case "klassen-ohne-leitung":
      return n > 0 ? `${einsViele(n, "Klasse hat", "Klassen haben")} keine eingetragene Klassenleitung.` : "Jede bekannte Klasse hat eine Klassenleitung.";
    case "einzelkind-endet":
      return n > 0 ? `${einsViele(n, "Recht endet", "Rechte enden")} in den nächsten ${s.vorlaufTage} Tagen.` : `In den nächsten ${s.vorlaufTage} Tagen endet kein solches Recht.`;
    case "ohne-anmeldung": {
      if (n === 0) return `Alle Personen waren ${seit} angemeldet.`;
      const r = p.rollen ?? { lehrkraefte: 0, kinder: 0 };
      const teile = [...(r.lehrkraefte > 0 ? [einsViele(r.lehrkraefte, "Lehrkraft", "Lehrkräfte")] : []), ...(r.kinder > 0 ? [einsViele(r.kinder, "Kind", "Kinder")] : [])];
      return `${teile.join(" und ")} ${n === 1 ? "war" : "waren"} ${seit} nicht angemeldet. Das ist nur ein Problem, wenn jemand die Schule verlassen hat oder sich nicht anmelden kann.`;
    }
  }
}

const RANG: Record<SchuljahrPunkt["stand"], number> = { offen: 0, "nicht-pruefbar": 1, erledigt: 2 };
/** Offenes zuerst, dann nicht Prüfbares, dann Erledigtes; innerhalb in der Reihenfolge des Servers */
export const geordnet = (punkte: readonly SchuljahrPunkt[]): SchuljahrPunkt[] => [...punkte].sort((a, b) => RANG[a.stand] - RANG[b.stand]);
export const STAND_TEXT: Record<SchuljahrPunkt["stand"], string> = { offen: "offen", "nicht-pruefbar": "nicht prüfbar", erledigt: "erledigt" };
