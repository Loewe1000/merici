// Klartext der Änderungen an Konten und Rechten (Verwaltung an der Wurzel → Protokolle → Änderungen, Paket 18.6), ohne React und ohne Browser.
// Der Record erzwingt für jede Art in AENDERUNGS_ARTEN einen Text. Das Protokoll trägt keine Inhalte, deshalb nennt auch „Einzelheit“ nur Zahlen, Rollen,
// Rechte und Namen von Einstellungen.
import { fachName } from "../shared/konto-types";
import { AENDERUNGS_ARTEN, type AenderungsArt } from "../shared/konto-audit-arten";
import type { AenderungsZeile } from "../shared/konto-admin-types";
import { rollenName } from "../shared/verwaltung-types";

const mal = (n: number | null, eins: string, viele: string): string => (n === null ? "" : `${n} ${n === 1 ? eins : viele}`);
const RECHT_TEXT: Record<string, string> = { "ansicht-admin": "Einblick in alle Klassen", schulzahlen: "Zahlen der ganzen Schule" };
const EINSTELLUNG_TEXT: Record<string, string> = { schulname: "Schulname", ferien: "Ferien", "mitteilungen-standard": "Mitteilungen", "email-standard": "E-Mails" };

type Angaben = Pick<AenderungsZeile, "fach" | "zahl" | "rolle">;
const recht = (z: Angaben) => (z.fach ? RECHT_TEXT[z.fach] ?? z.fach : "");
const rolle = (z: Angaben) => (z.rolle ? rollenName(z.rolle) : "");
/** Name der Klasse (steht in der Spalte rolle) */
const klasse = (z: Angaben) => z.rolle ?? "";

/** Vorgang und, wo der Eintrag mehr weiß, eine Einzelheit */
export const AENDERUNG_TEXT: Record<AenderungsArt, { text: string; einzelheit?: (z: Angaben) => string }> = {
  "kennung-geaendert": { text: "Kennung aus dem Schulkonto übernommen", einzelheit: (z) => mal(z.zahl, "Angabe", "Angaben") },
  "zuordnung-ersetzt": { text: "Neue Fach-Person übernommen" },
  zusammengefuehrt: { text: "Konten zusammengeführt", einzelheit: (z) => (z.zahl ? mal(z.zahl, "Fach-Person übernommen", "Fach-Personen übernommen") : "") },
  getrennt: { text: "Konto getrennt" },
  gesperrt: { text: "Konto gesperrt", einzelheit: (z) => (z.zahl ? `in ${mal(z.zahl, "Fach", "Fächern")}` : "") },
  entsperrt: { text: "Konto entsperrt", einzelheit: (z) => (z.zahl ? `in ${mal(z.zahl, "Fach", "Fächern")}` : "") },
  "zusammengefuehrt-rollenausnahme": { text: "Trotz verschiedener Rollen zusammengeführt" },
  "manuell-verknuepft": { text: "Von Hand verbunden", einzelheit: (z) => mal(z.zahl, "Konto neu angelegt", "Konten neu angelegt") },
  bereinigt: { text: "Verbindungen inaktiver oder gelöschter Konten entfernt", einzelheit: (z) => mal(z.zahl, "Verbindung", "Verbindungen") },
  "einzelkind-rechte-umgehaengt": { text: "Rechte für einzelne Kinder übernommen", einzelheit: (z) => mal(z.zahl, "Recht", "Rechte") },
  "fach-person-geloescht": { text: "Kind in einem Fach gelöscht" },
  "zweitbestaetigung-entfallen": { text: "Ohne zweite Bestätigung ausgeführt", einzelheit: () => "nur eine Person in der Plattform-Administration" },
  "vorschlag-abgelehnt": { text: "Zweifelsfall abgelehnt", einzelheit: () => "nicht dieselbe Person" },
  "person-geloescht": { text: "Person in allen Fächern gelöscht", einzelheit: (z) => mal(z.zahl, "Fach", "Fächer") },
  "konten-import": { text: "Entscheidungen aus einer Exportdatei übernommen", einzelheit: (z) => mal(z.zahl, "Person wiedergefunden", "Personen wiedergefunden") },
  "klassenlehrkraft-bestaetigt": { text: "Klassenleitung bestätigt" },
  "klassenlehrkraft-kette": { text: "Klassenleitung durch eine Klassenlehrkraft bestätigt" },
  "klassenlehrkraft-eingetragen": { text: "Klassenleitung eingetragen" },
  "klassenlehrkraft-abgelehnt": { text: "Antrag auf Klassenleitung abgelehnt" },
  "klassenlehrkraft-beendet": { text: "Klassenleitung selbst beendet" },
  "klassenlehrkraft-widerrufen": { text: "Klassenleitung widerrufen" },
  "einzelkind-recht-bestaetigt": { text: "Recht für ein einzelnes Kind bestätigt" },
  "einzelkind-recht-abgelehnt": { text: "Recht für ein einzelnes Kind abgelehnt" },
  "einzelkind-recht-beendet": { text: "Recht für ein einzelnes Kind beendet" },
  "recht-vergeben": { text: "Recht für die Übersichten vergeben", einzelheit: recht },
  "recht-widerrufen": { text: "Recht für die Übersichten widerrufen", einzelheit: recht },
  "codes-zurueckgezogen": { text: "Anmeldecodes zurückgezogen", einzelheit: (z) => mal(z.zahl, "Code", "Codes") },
  "rolle-vergeben": { text: "Rolle im Fach vergeben", einzelheit: rolle },
  "rolle-entzogen": { text: "Rolle im Fach entzogen", einzelheit: rolle },
  "schuleinstellung-geaendert": { text: "Schuleinstellung geändert", einzelheit: (z) => (z.rolle ? EINSTELLUNG_TEXT[z.rolle] ?? z.rolle : "") },
  "klasse-uebergeben": { text: "Klasse an Lehrkraft übergeben", einzelheit: klasse },
  "klasse-abgenommen": { text: "Betreuung einer Klasse beendet", einzelheit: klasse },
  "klasse-geteilt": { text: "Klasse mit Lehrkraft geteilt", einzelheit: klasse },
  "klasse-teilen-beendet": { text: "Klasse nicht mehr mit Lehrkraft geteilt", einzelheit: klasse },
};

const eintrag = (art: string) => (Object.prototype.hasOwnProperty.call(AENDERUNG_TEXT, art) ? AENDERUNG_TEXT[art as AenderungsArt] : undefined);

/** Vorgang im Klartext; eine Art, die diese Fassung der Seite noch nicht kennt, zeigt ihren Schlüssel */
export const vorgangText = (art: string): string => eintrag(art)?.text ?? art;
export const einzelheitText = (z: AenderungsZeile): string => eintrag(z.art)?.einzelheit?.(z) ?? "";

/** Fach eines Eintrags: Die Spalte trägt bei den Rechten für die Übersichten das Recht (siehe Einzelheit); Schuleinstellungen ohne Fach gelten für alle */
export function fachText(z: AenderungsZeile): string {
  if (z.art === "recht-vergeben" || z.art === "recht-widerrufen") return "";
  if (z.fach) return fachName(z.fach);
  return z.art === "schuleinstellung-geaendert" ? "alle Fächer" : "";
}

/** Vorgänge, die nie eine Person betreffen: Dort steht nicht „gelöschte Person“ */
const OHNE_PERSON: readonly string[] = ["schuleinstellung-geaendert", "bereinigt", "konten-import"] satisfies AenderungsArt[];
/** Klasse durch einen Admin geteilt oder übergeben: Die Lehrkraft kann ohne Konto-Person sein (Einladungskonto), dann steht ihr Name im Protokoll des Fachs */
const KLASSEN_ARTEN: readonly string[] = ["klasse-uebergeben", "klasse-abgenommen", "klasse-geteilt", "klasse-teilen-beendet"] satisfies AenderungsArt[];
/**
 * Betroffene Person oder warum keine dasteht: „ohne Person“ (der Vorgang betrifft nie eine) oder „gelöschte Person“ (die Löschkette leert den Verweis). Ein
 * abgelehnter Zweifelsfall kann schon beim Eintragen ohne Konto-Person gewesen sein: „nicht erfasst“.
 */
export const betroffenText = (z: Pick<AenderungsZeile, "art" | "person">): string =>
  z.person ? z.person.name || "Person ohne Namen" : OHNE_PERSON.includes(z.art) ? "ohne Person" : z.art === "vorschlag-abgelehnt" ? "nicht erfasst"
    : KLASSEN_ARTEN.includes(z.art) ? "ohne Konto oder gelöscht" : "gelöschte Person";

/** Eine Spalte für Fach und Einzelheit: allein wäre die Spalte „Fach“ meist leer */
export const mehrText = (z: AenderungsZeile): string => [fachText(z), einzelheitText(z)].filter(Boolean).join(", ");

/** Wer gehandelt hat: Name, „automatisch“ (Lauf oder Werkzeug des Betreibers) oder „nicht erfasst“ */
export const werText = (z: Pick<AenderungsZeile, "von">): string =>
  z.von.art === "system" ? "automatisch" : z.von.art === "person" ? z.von.name || "Person ohne Namen" : "nicht erfasst";

/** Auswahl der Arten für den Filter, nach dem Alphabet */
export const AENDERUNG_OPTIONEN: { value: string; label: string }[] = [
  { value: "", label: "alle Vorgänge" },
  ...AENDERUNGS_ARTEN.map((art) => ({ value: art as string, label: AENDERUNG_TEXT[art].text })).sort((a, b) => a.label.localeCompare(b.label, "de")),
];
