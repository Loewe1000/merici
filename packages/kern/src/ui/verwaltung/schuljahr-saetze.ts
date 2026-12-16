// Seite „Schuljahr“ (Paket 18.5): aus den Punkten des Servers je ein Titel und ein Satz, gleich am Bildschirm und im PDF (server/kennzahlen/druck-daten.ts). Ohne React und
// ohne Adressen, testbar. Texte an die Verwaltung: sachlich, ohne Anrede.
import type { SchuljahrPunkt, SchuljahrSchluessel, SchuljahrStand } from "../../shared/verwaltung-types";
import { klassenName } from "../uebersicht/text";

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

export const einsViele = (n: number, eins: string, viele: string) => `${n} ${n === 1 ? eins : viele}`;

/** „Klasse: 6b“, „Klassen: 5a, 5b“; leer ohne Klassen */
export const klassenZeile = (klassen: readonly string[]): string => (klassen.length === 0 ? "" : `${klassen.length === 1 ? "Klasse" : "Klassen"}: ${klassen.map(klassenName).join(", ")}`);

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
/** „4 Punkte sind offen.“ */
export function offenSatz(punkte: readonly SchuljahrPunkt[]): string {
  const offen = punkte.filter((p) => p.stand === "offen").length;
  return offen === 0 ? "Kein Punkt ist offen." : offen === 1 ? "Ein Punkt ist offen." : `${offen} Punkte sind offen.`;
}
export const SCHULKONTO_SATZ = "Klassen und Versetzung kommen aus dem Schulkonto, hier ist dafür nichts zu tun.";
