// Die Codierwerkstatt als Buch und als Übungen: Stationen = Kapitel, Kompetenzen = Abschnitte, Katalogeinträge = Übungen.
// Jede Übung ist ein Generator aus katalog.ts (Seed → Aufgabe); die Aufgabe steht unverändert in `data`.
import type { Aufgabe, Format } from "./aufgaben";
import { KATALOG, KATALOG_THEMEN, reihenfolgeSchluessel, type Katalogeintrag } from "./katalog";
import { kodierSummary } from "./zusammenfassung";
import { liesCodebuch } from "./unbekannteHilfen";
import type { BlockDef, BlockInfo, Book, Chapter, Section } from "../types";
import { dataKey } from "../registry";

export const KODIER_KIND = "kodier";
export const KODIER_BOOK_ID = "codier";

const FORMAT_BESCHREIBUNG: Record<Format, string> = {
  Z: "Karten einander zuordnen.",
  E: "Ein Gerät so einstellen, dass es das Ziel zeigt.",
  T: "Die Antwort selbst eintippen.",
  F: "Die falsche Stelle finden.",
  S: "Aus mehreren Antworten die richtige wählen.",
  R: "Den Rechenweg Zeile für Zeile ausfüllen.",
  B: "Einen Lückentext aus einer Wortliste ergänzen.",
  P: "Ein kleines Programm schreiben und ausprobieren.",
};

/** Alle Katalogeinträge, auch Format P (Programmieren; die Prüfung läuft im Browser mit der Kurs-Engine) */
export const KODIER_EINTRAEGE: readonly Katalogeintrag[] = KATALOG;

/**
 * Felder, die NICHT in den Fingerabdruck (taskKey) eingehen: reine Text- und Darstellungsfelder, auch verschachtelt
 * (Optionen, Zeilen, Anzeigen, Eingabefeld). Regel der Lehrkraft: Eine reine Text- oder Darstellungsänderung ändert den
 * Fingerabdruck nie, eine Inhaltsänderung (andere Zahl, anderes Wort, andere Optionen oder Fehlerstelle) immer.
 *
 * Weggelassen, weil sie nur erklären oder anzeigen:
 * - station, kompetenz, titel: Einordnung und Überschrift, keine Aufgabe.
 * - auftrag, regel, tipps, erklaerung, hinweis (auch je Option): Text für das Kind.
 * - tafel, tafelOffen: Nachschlagehilfe neben der Aufgabe, ändert nicht, was gefragt ist.
 * - ohneBuehne, huelle, quotientModus, zeigeZahlen: Anzeige-Schalter und Gerüst (wie viel Rechenweg vorgegeben ist, Eingabeweise).
 * - name, zielName: Farbnamen als Etikett; die Farbe steckt in rgb/zielRgb.
 * - label, platzhalter: Beschriftung des Eingabefelds (die Eingabeart `art` bleibt).
 *
 * Bleibt (Inhalt): id, format, seed (Teil der Aufgabe-Identität: Die Vielfalt-Tests und die Wiederholungssperre rechnen mit
 * einem Schlüssel je Seed; wer gleichen Inhalt aus verschiedenen Seeds gleichsetzen will, nimmt seed hier mit auf), alle Zahlen, Wörter, Codes, Karten samt ids, Lösungen, Optionen (anzeige, text, fehlercode),
 * Fehlerstelle (fehlerIndex, fehlerCode, tokens, richtig, richtigeZeile …), Eingabeart, zielVerdeckt/toleranz/zahlAbfrage/summe
 * (ändern, was das Kind tun muss), das Codebuch (hilfeText, wenn es ein Codebuch ist) und das Programm samt setup (P).
 * Die Reihenfolge von Karten und Optionen bleibt im Schlüssel, sie ist Teil der erzeugten Aufgabe.
 */
export const KODIER_KEY_OHNE: ReadonlySet<string> = new Set([
  "station", "kompetenz", "titel",
  "auftrag", "regel", "tipps", "erklaerung", "hinweis",
  "tafel", "tafelOffen",
  "ohneBuehne", "huelle", "quotientModus", "zeigeZahlen",
  "name", "zielName",
  "label", "platzhalter",
]);

function ohneDarstellung(wert: unknown): unknown {
  if (Array.isArray(wert)) return wert.map(ohneDarstellung);
  if (wert && typeof wert === "object") {
    return Object.fromEntries(
      Object.entries(wert as Record<string, unknown>)
        .filter(([schluessel]) => !KODIER_KEY_OHNE.has(schluessel))
        // das Programm-setup (Format P) gehört ganz zum Inhalt
        .map(([schluessel, v]) => [schluessel, schluessel === "setup" ? v : ohneDarstellung(v)]),
    );
  }
  return wert;
}

/** Fingerabdruck-Nutzlast einer Kodier-Aufgabe: nur Inhalt (siehe KODIER_KEY_OHNE) */
export function kodierKeyOf(aufgabe: Aufgabe): unknown {
  const kopie = ohneDarstellung(aufgabe) as Record<string, unknown>;
  // hilfeText ist Inhalt, wenn es ein Codebuch ist, sonst ein erklärender Satz
  if (aufgabe.format === "Z" && aufgabe.hilfeText && liesCodebuch(aufgabe.hilfeText)) kopie.hilfeText = aufgabe.hilfeText;
  else delete kopie.hilfeText;
  return kopie;
}

/**
 * Inhalt einer Kodier-Aufgabe NUR für die Wiederholungssperre (contentKey): wie kodierKeyOf, aber ohne Seed und ohne die
 * Mischreihenfolge von Wortliste, Optionen und Karten. Zwei Seeds, die nur anders mischen, gelten so als dieselbe Aufgabe.
 */
export function kodierInhaltOf(aufgabe: Aufgabe): unknown {
  const kopie = kodierKeyOf(aufgabe) as Record<string, unknown>;
  delete kopie.seed;
  type MitId = { id: string };
  const ohneId = ({ id: _id, ...rest }: MitId) => JSON.stringify(rest);
  if (aufgabe.format === "B") kopie.wortliste = [...aufgabe.wortliste].sort();
  if (aufgabe.format === "S") {
    const optionen = kopie.optionen as MitId[];
    kopie.optionen = optionen.map(ohneId).sort();
    const richtig = optionen.find((o) => o.id === aufgabe.richtig);
    kopie.richtig = richtig ? ohneId(richtig) : aufgabe.richtig;
  }
  if (aufgabe.format === "Z") {
    const links = kopie.links as MitId[];
    const rechts = kopie.rechts as MitId[];
    const karte = new Map([...links, ...rechts].map((k) => [k.id, ohneId(k)]));
    kopie.links = links.map(ohneId).sort();
    kopie.rechts = rechts.map(ohneId).sort();
    kopie.loesung = Object.entries(aufgabe.loesung).map(([l, r]) => JSON.stringify([karte.get(l) ?? l, karte.get(r) ?? r])).sort();
  }
  return kopie;
}

export function kodierDef(eintrag: Katalogeintrag): BlockDef {
  return {
    id: eintrag.id,
    kind: KODIER_KIND,
    // Die Generatoren kennen keine Schwierigkeitsstufen: eine Stufe, jedes Mal eine neue Aufgabe
    levels: [1],
    generate(_level, _rng, seed) {
      const aufgabe: Aufgabe = eintrag.generator(seed);
      return { data: aufgabe, title: eintrag.titel };
    },
    keyOf: (data) => kodierKeyOf(data as Aufgabe),
    contentKey: (task) => dataKey(task.kind, kodierInhaltOf(task.data as Aufgabe)),
    summarize(task, log) {
      return kodierSummary(task.data as Aufgabe, log);
    },
  };
}

export const kodierBlocks: BlockDef[] = KODIER_EINTRAEGE.map(kodierDef);

function kodierInfo(eintrag: Katalogeintrag, kompetenzTitel: string): BlockInfo {
  return {
    id: eintrag.id,
    title: eintrag.titel,
    description: `${kompetenzTitel}. ${FORMAT_BESCHREIBUNG[eintrag.format]}`,
    // nur eine Stufe: Der Text erscheint nirgends als Stufenwahl (siehe LevelChoice), hält aber Katalog und Übung im Gleichschritt
    levels: { 1: "Jedes Mal eine neue Aufgabe." },
  };
}

/**
 * Gliederung nach Inhalt (Wunsch Lehrkraft 31.10.): ein Kapitel „Kodierungen“, Unterkapitel je Kodierung. Innerhalb eines
 * Unterkapitels stehen die Übungen in der Reihenfolge der Kompetenzen (z. B. BI1 → BI3), je Kompetenz von geführt nach frei (siehe FORMAT_REIHENFOLGE; einzelne Übungen können `reihenfolge` setzen).
 */
const KODIER_ABSCHNITTE: readonly { title: string; passt: (e: Katalogeintrag) => boolean }[] = [
  { title: "Morsecode", passt: (e) => e.id.includes("morse") },
  { title: "Winkeralphabet", passt: (e) => e.id.includes("winker") },
  { title: "Brailleschrift", passt: (e) => e.id.includes("braille") },
  { title: "Binärkodierung", passt: (e) => e.kompetenz.startsWith("BI") },
  { title: "Hexadezimalkodierung", passt: (e) => e.kompetenz.startsWith("HX") },
  { title: "Farbkodierung (RGB und Hex-Farbcodes)", passt: (e) => e.kompetenz.startsWith("RG") },
  // CK3 (ASCII) und CK4 (Fehler erkennen) haben eigene Unterkapitel, die Unbekannten Kodierungen sind CK1 und CK2
  { title: "Unbekannte Kodierungen anwenden", passt: (e) => e.kompetenz === "CK1" || e.kompetenz === "CK2" },
  { title: "ASCII", passt: (e) => e.kompetenz === "CK3" || e.id.includes("ascii") },
  { title: "Fehler erkennen", passt: (e) => e.kompetenz === "CK4" },
  // Bildkodierung (1.10) steht ganz am Ende. Reihenfolge und Nummern bestehender Unterkapitel nie ändern.
  { title: "Bildkodierung", passt: (e) => e.kompetenz.startsWith("BK") },
];

/** Unterkapitel einer Übung (für die Kopfzeile der Aufgabe: „Kodierungen › Morsecode“) */
export function kodierAbschnitt(eintrag: Pick<Katalogeintrag, "id" | "kompetenz">): string {
  return KODIER_ABSCHNITTE[abschnittIndex(eintrag)]?.title ?? "Kodierungen";
}

/** Index des Unterkapitels: erste Passung gewinnt (-1, wenn keins passt) */
function abschnittIndex(eintrag: Pick<Katalogeintrag, "id" | "kompetenz">): number {
  return KODIER_ABSCHNITTE.findIndex((abschnitt) => abschnitt.passt(eintrag as Katalogeintrag));
}

const KOMPETENZ_TITEL = new Map(KATALOG_THEMEN.flatMap((thema) => thema.kompetenzen.map((k) => [k.id, k.titel] as const)));
const KOMPETENZ_ORDER = KATALOG_THEMEN.flatMap((thema) => thema.kompetenzen.map((k) => k.id));

export const kodierBook: Book = {
  id: KODIER_BOOK_ID,
  title: "Übungen",
  chapters: [{
    id: "codier-1",
    number: "1",
    title: "Kodierungen",
    // Nummer und id folgen der Stelle in KODIER_ABSCHNITTE (nicht der Stelle unter den angezeigten): Ein Unterkapitel ohne
    // Übung wird nicht gezeigt, die anderen behalten ihre Nummer. Jede Übung steht im ersten passenden Unterkapitel.
    sections: KODIER_ABSCHNITTE.map((abschnitt, index): Section => ({
      id: `codier-1-${index + 1}`,
      number: `1.${index + 1}`,
      title: abschnitt.title,
      blocks: KODIER_EINTRAEGE.filter((e) => abschnittIndex(e) === index)
        .sort((a, b) => KOMPETENZ_ORDER.indexOf(a.kompetenz) - KOMPETENZ_ORDER.indexOf(b.kompetenz) || reihenfolgeSchluessel(a) - reihenfolgeSchluessel(b))
        .map((e) => kodierInfo(e, KOMPETENZ_TITEL.get(e.kompetenz) ?? e.kompetenz)),
    })).filter((section) => section.blocks.length > 0),
  } satisfies Chapter],
};
