// Texte und kleine Entscheidungen der Verwaltung des Kontos (AdminKonten.tsx, KontoAntrag.tsx), ohne React und ohne Browser, damit sie in
// Node getestet werden können. Texte an Lehrkräfte: sachlich, ohne Anrede, nie „du“ (Plan, Standardabnahme „Neue Texte“).
// Einheitliche Begriffe (Kritikrunden): „Verbinden“ (nicht „verknüpfen“) für zwei Fach-Personen, „Nicht dieselbe Person“ für das Ablehnen eines
// Zweifelsfalls, „Konto“ statt „Konto-Person“, „Vorgang“ statt „Operation“, „Kennung“ statt „Identität“; Datum immer mit vierstelligem Jahr.
import { FACH_NAMEN, fachName } from "../shared/konto-types";
import type { AntragZeile, AuskunftTabelle, FachSuchZeile, FreigabeZeile, KontoAdminStatus, PersonZeile, VorschlagSeite, ZuordnungZeile, ZusammenVorpruefung } from "../shared/konto-admin-types";

/** Feste Beschriftungen der Knöpfe an einem Zweifelsfall (dieselben Wörter in Liste, Dialog und Rückmeldung) */
export const KNOPF_VERBINDEN = "Verbinden";
export const KNOPF_NICHT_DIESELBE = "Nicht dieselbe Person";

export const ROLLE_TEXT: Record<string, string> = { teacher: "Lehrkraft", student: "Schüler:in" };
export const rolleText = (rolle: string): string => ROLLE_TEXT[rolle] ?? rolle;

/** Warum ein Zweifelsfall entstand (Grund des Vorschlags aus der Konto-Datenbank) */
export const GRUND_TEXT: Record<string, string> = {
  "mehrere-personen": "Mehrere Konten passen zu derselben Kennung.",
  rolle: "Die Rolle ist verschieden (Lehrkraft in einem, Schüler:in im anderen Fach).",
  "doppelt-im-fach": "Zwei Personen im selben Fach tragen dieselbe Kennung.",
  "kennung-konflikt": "Die Kennung gehört schon zu einer anderen Fach-Person.",
};
export const grundText = (grund: string): string => GRUND_TEXT[grund] ?? "Unklarer Fall.";

/** Beschriftung der Zähler der Konto-Seite einer Auskunft */
export const KONTO_ZAEHLER_TEXT: Record<string, string> = {
  identitaeten: "Kennungen je Fach",
  sitzungen: "Konto-Sitzungen",
  anmeldecodes: "Anmeldecodes (für alle Fächer)",
  pushAbos: "Geräte mit Mitteilungen der Merici-App",
  benachrichtigungen: "Einstellungen der Benachrichtigungen",
  einstellungen: "Einstellungen für alle Fächer",
  mcpSchluessel: "MCP-Schlüssel für alle Fächer (auch widerrufene)",
  abmeldeMarke: "Abmelde-Marke",
  zweifelsfaelleUndSperrliste: "Zweifelsfälle und Sperrliste",
  antraege: "Anträge",
  freigaben: "Zweitbestätigungen",
  rechte: "Rechte",
  klassenlehrkraft: "Klassenlehrkraft-Zuordnungen",
  einzelkindRechte: "Einzelkind-Rechte",
  zugriffe: "Zugriffe auf Übersichten",
  audit: "Audit-Einträge",
};

/** Was beim Löschen der Fach-Zeile mit Zeilen einer Tabelle geschähe (Fremdschlüssel-Aktion aus der Auskunft) */
export function aktionText(aktion: string): string {
  switch (aktion) {
    case "Zeile selbst": return "Fach-Zeile";
    case "CASCADE": return "würde mitgelöscht";
    case "SET NULL": return "bliebe ohne Besitzer";
    default: return "bliebe unverändert";
  }
}

export const tabellenText = (t: AuskunftTabelle): string => `${t.tabelle} (${t.spalte}): ${t.zeilen} ${t.zeilen === 1 ? "Zeile" : "Zeilen"}, ${aktionText(t.aktion)}`;

/** Name einer Zuordnung für Listen: „Name, Mathe, Schüler:in“; ohne Namen (Fach-Zeile fehlt) ein Hinweis statt einer leeren Stelle */
export const zuordnungText = (z: ZuordnungZeile): string => `${z.name || "ohne Namen"}, ${fachName(z.fach)}, ${rolleText(z.rolle)}`;
export const personText = (p: PersonZeile): string => p.zuordnungen.map((z) => `${z.name || "ohne Namen"} (${fachName(z.fach)})`).join(" und ") || "ohne Zuordnung";

/** „auch in: Physik“ für eine Fach-Person: die übrigen Fächer ihres Kontos */
export function auchIn(p: PersonZeile, fach: string): string[] {
  return [...new Set(p.zuordnungen.map((z) => z.fach).filter((f) => f !== fach))].map(fachName);
}

/** Auswahl für „Zusammenführen“: höchstens zwei Personen; eine dritte verdrängt die älteste Wahl */
export function auswahlUmschalten(auswahl: string[], id: string): string[] {
  if (auswahl.includes(id)) return auswahl.filter((x) => x !== id);
  return [...auswahl, id].slice(-2);
}

/** Der Server lehnte einen Vorgang (Zusammenführen, Verbinden) mit einem Code ab, den eine ausdrückliche Bestätigung aufhebt: Name des Schalters und Knopfbeschriftung */
export interface Ausnahme { schalter: "rollenAusnahme" | "kinderRechteBestaetigt" | "trotzSperrliste"; knopf: string }
export function ausnahmeFuerCode(code: string | undefined): Ausnahme | null {
  switch (code) {
    case "rollen": return { schalter: "rollenAusnahme", knopf: "Trotz verschiedener Rollen zusammenführen" };
    case "kinderrechte": return { schalter: "kinderRechteBestaetigt", knopf: "Einzelkind-Rechte übernehmen und zusammenführen" };
    case "sperrliste": return { schalter: "trotzSperrliste", knopf: "Trotz Sperrliste zusammenführen" };
    default: return null;
  }
}

/**
 * Die Punkte einer Zusammenführung, die ausdrücklich bestätigt werden müssen (Plan 2.9), aus der Vorprüfung des Servers.
 * Jeder Punkt gehört zu genau einem Schalter, den der Server beim Zusammenführen verlangt.
 */
export interface ZusammenPunkt { schalter: Ausnahme["schalter"]; text: string }
export function zusammenPunkte(v: Pick<ZusammenVorpruefung, "rollenVerschieden" | "sperrlistePaare" | "einzelkindRechte">): ZusammenPunkt[] {
  const punkte: ZusammenPunkt[] = [];
  if (v.rollenVerschieden) {
    punkte.push({ schalter: "rollenAusnahme", text: "Die Rollen sind verschieden (Lehrkraft in einem, Schüler:in im anderen Fach). Es ist dieselbe Person. Die Rolle bleibt je Fach." });
  }
  if (v.einzelkindRechte > 0) {
    punkte.push({ schalter: "kinderRechteBestaetigt", text: `${v.einzelkindRechte} Einzelkind-${v.einzelkindRechte === 1 ? "Recht geht" : "Rechte gehen"} auf die Zielperson über und ${v.einzelkindRechte === 1 ? "umfasst" : "umfassen"} dann deren Fächer.` });
  }
  if (v.sperrlistePaare > 0) {
    punkte.push({ schalter: "trotzSperrliste", text: `${v.sperrlistePaare} ${v.sperrlistePaare === 1 ? "Paar steht" : "Paare stehen"} auf der Sperrliste (abgelehnt oder getrennt). Die Zusammenführung ist trotzdem gewollt, die Sperrliste gilt danach für dieses Paar nicht mehr.` });
  }
  return punkte;
}

/** Angaben für die Anfrage: nur die Schalter, die zu einem Punkt gehören und ausdrücklich bestätigt wurden */
export function zusammenAngaben(a: string, b: string, punkte: ZusammenPunkt[], bestaetigt: readonly string[]): { a: string; b: string; rollenAusnahme?: boolean; kinderRechteBestaetigt?: boolean; trotzSperrliste?: boolean } {
  const angaben: { a: string; b: string; rollenAusnahme?: boolean; kinderRechteBestaetigt?: boolean; trotzSperrliste?: boolean } = { a, b };
  for (const p of punkte) if (bestaetigt.includes(p.schalter)) angaben[p.schalter] = true;
  return angaben;
}

/** Sind alle Punkte bestätigt? (Erst dann lässt sich zusammenführen.) */
export const alleBestaetigt = (punkte: ZusammenPunkt[], bestaetigt: readonly string[]): boolean => punkte.every((p) => bestaetigt.includes(p.schalter));

/** Hinweis, wenn der Server eine Liste gekürzt hat (er liefert höchstens eine Seite je Anfrage); null, wenn alles da ist */
export function kuerzungText(gezeigt: number, gesamt: number, was: string): string | null {
  if (gesamt <= gezeigt) return null;
  return `Liste gekürzt: Gezeigt werden ${gezeigt} von ${gesamt} ${was}.`;
}

/** Fehler der API: Meldung, Code (aus dem JSON-Body) und ob eine frische Anmeldung fehlt. Ohne Abhängigkeit von ApiError (Duck-Typing). */
export interface FehlerSicht { text: string; code?: string; frisch: boolean }
export function fehlerSicht(err: unknown, standard = "Das hat nicht geklappt."): FehlerSicht {
  const e = err as { message?: unknown; body?: { code?: unknown } } | null;
  const text = e && typeof e.message === "string" && e.message ? e.message : standard;
  const code = e?.body && typeof e.body.code === "string" ? e.body.code : undefined;
  return { text, code, frisch: code === "konto-frisch" || code === "fach-frisch" };
}

/** Zwei Plattform-Admins nötig? Bei einer Person entfällt die zweite Bestätigung ausdrücklich (Audit-Eintrag); die Oberfläche sagt es. */
export const zweitHinweis = (status: Pick<KontoAdminStatus, "zweitbestaetigung">): string =>
  status.zweitbestaetigung
    ? "Heikle Vorgänge (Zusammenführen mit Lehrkräften, über Rollen hinweg, mit Einzelkind-Rechten oder gegen die Sperrliste, sowie Entsperren) wirken erst, wenn eine zweite Plattform-Admin-Person sie bestätigt."
    : "Es ist nur eine Plattform-Admin-Person eingetragen. Die zweite Bestätigung entfällt, jeder heikle Vorgang wird im Audit vermerkt. Empfohlen sind zwei Personen.";

export const FRISCH_HINWEIS = "Für Zusammenführen, Trennen, Sperren, Entsperren und Bestätigen ist eine Anmeldung nötig, die höchstens 15 Minuten zurückliegt. Bitte abmelden, erneut mit IServ anmelden und den Vorgang wiederholen.";

/** Eine Freigabe lief beim Bestätigen in eine Regel mit ausdrücklicher Bestätigung: Die Freigabe trägt sie nicht, ein neuer Antrag aus der Personenliste schon */
export const FREIGABE_NEU_ANFRAGEN = "Die Anfrage enthält die dafür nötige ausdrückliche Bestätigung nicht. Bitte die Anfrage ablehnen. Die anfragende Person kann den Vorgang dann in der Personenliste neu anfragen und dort die Bestätigung geben.";

export const freigabeArtText = (f: Pick<FreigabeZeile, "art">): string =>
  f.art === "zusammenfuehren" ? "Zusammenführen zweier Konten" : f.art === "verknuepfen" ? "Zwei Fach-Personen von Hand verbinden" : f.art === "recht-vergeben" ? "Recht für die fachübergreifenden Ansichten vergeben" : f.art === "rolle-vergeben" ? "Rolle in einem Fach vergeben" : "Entsperren einer Person";

/** Kurzer Satz zu einem Antrag der Lehrkraft: „Kind X (Mathe) hat auch Zugang in Physik“ */
export const antragText = (a: Pick<AntragZeile, "kind" | "fach" | "zielFach">): string =>
  `${a.kind.name || "Ein Kind"} (${fachName(a.fach)}) hat auch Zugang${a.zielFach ? ` in ${fachName(a.zielFach)}` : " in einem anderen Fach"}.`;

/** Tag und Uhrzeit für Listen (Zeitangaben des Servers sind ISO): „10.12.2026, 09:00“, das Jahr immer vierstellig */
export function zeitText(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Wer die Reiter „Konten“ sieht: nur bei laufender Konto-Schicht, als Fach-Admin oder Plattform-Admin */
export const kontenTabSichtbar = (s: KontoAdminStatus | null | undefined): boolean => !!s && s.schicht && (s.fachAdmin || s.plattformAdmin);

/** Fächer, die immer zur Wahl stehen; weitere nur, wenn der Server sie als laufend nennt (KontoMe.laufend) */
const ANTRAG_FAECHER_FEST = ["mathe", "physik", "informatik", "musik"];

/** Fächer, in die ein Antrag zielen darf: alle außer dem eigenen (der Server lehnt ein nicht laufendes Fach ab) */
export const antragZielFaecher = (eigenes: string, laufend: readonly string[] = []): string[] =>
  Object.keys(FACH_NAMEN).filter((f) => f !== eigenes && (ANTRAG_FAECHER_FEST.includes(f) || laufend.includes(f)));
export const ANTRAG_MAX_ZEICHEN = 500;

// ---- Fach-Personen von Hand verbinden (Paket 13)

/** Herkunft einer Fach-Person in der Auswahl: woher sie sich anmeldet (und ob sich damit überhaupt eine Konto-Sitzung ergäbe) */
export const HERKUNFT_TEXT: Record<FachSuchZeile["herkunft"], string> = {
  umgebung: "IServ",
  verwaltung: "anderer Anbieter",
  lokal: "lokales Konto oder Einladung",
  "ohne-kennung": "Anmeldecode oder ohne Kennung",
};

/** Zeile der Auswahl: „Name, Schüler:in, IServ, auch in Physik“ (ohne Namen ein Hinweis statt einer leeren Stelle) */
export function fachSuchText(p: FachSuchZeile): string {
  const auch = p.auchIn.length ? `, auch in ${p.auchIn.map(fachName).join(" und ")}` : "";
  return `${p.name || "ohne Namen"}, ${rolleText(p.rolle)}, ${HERKUNFT_TEXT[p.herkunft]}${p.konto ? "" : ", noch ohne Konto"}${auch}`;
}

/** Kurze Beschriftung einer gewählten Fach-Person: „Name (Mathe)“ */
export const fachPersonKurz = (p: { name: string; fach: string }): string => `${p.name || "ohne Namen"} (${fachName(p.fach)})`;

/** Mindestlänge der Suche (wie im Server), danach erst fragt die Auswahl nach */
export const FACHSUCHE_MIN = 2;

/** Beim Verbinden von Hand: wo erst ein Konto entsteht (Hinweis im Dialog); null, wenn beide schon eins haben */
export function neuePersonenText(neuePersonen: number): string | null {
  if (neuePersonen <= 0) return null;
  return neuePersonen === 1
    ? "Für eine der beiden Fach-Personen entsteht dabei erst ein Konto."
    : "Für beide Fach-Personen entsteht dabei erst ein Konto.";
}

/** Namen der Fach-Personen einer Freigabe zum Verbinden von Hand, sonst null */
export const freigabeFachPersonenText = (f: Pick<FreigabeZeile, "fachPersonen">): string | null =>
  f.fachPersonen.length ? f.fachPersonen.map(fachPersonKurz).join(" und ") : null;

// ---- Zweifelsfälle

/** Kurzangabe einer Klasse: „Klasse 7c“ (auch aus „7c“ und „Klasse7c“), sonst der Name; mit Jahrgang nur, wenn der Name ihn nicht nennt */
export function klasseKurz(k: { name: string; jahrgang: number | null }): string {
  const n = k.name.trim().replace(/^Klasse\s*/i, "");
  if (/^\d{1,2}[a-z]?$/i.test(n)) return `Klasse ${n}`;
  return k.jahrgang != null && !n.includes(String(k.jahrgang)) ? `${n} (Jahrgang ${k.jahrgang})` : n;
}

/** Eine Seite eines Zweifelsfalls zum Unterscheiden: „Mathe: Schüler:in, Klasse 7c“; ohne Fach-Zeile „Mathe: nicht mehr vorhanden“ */
export function vorschlagSeiteText(s: Pick<VorschlagSeite, "fach" | "rolle" | "klassen" | "userId">): string {
  if (!s.userId || !s.rolle) return `${fachName(s.fach)}: nicht mehr vorhanden`;
  const klassen = s.klassen.map(klasseKurz).join(", ");
  return `${fachName(s.fach)}: ${rolleText(s.rolle)}${klassen ? `, ${klassen}` : ", ohne Klasse"}`;
}
