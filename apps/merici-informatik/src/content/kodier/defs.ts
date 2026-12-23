// Die Codierwerkstatt als Buch und als Übungen: Stationen = Kapitel, Kompetenzen = Abschnitte, Katalogeinträge = Übungen.
// Jede Übung ist ein Generator aus katalog.ts (Seed → Aufgabe); luecken.ts bringt die Aufgabe ins gemeinsame Aufgabenformat.
import type { Aufgabe, Format } from "./aufgaben";
import { KATALOG, KATALOG_THEMEN, reihenfolgeSchluessel, type Katalogeintrag } from "./katalog";
import { kodierSummary } from "./zusammenfassung";
import { liesCodebuch } from "./unbekannteHilfen";
import { GLIEDERUNG, ortVon, type GliederungKapitel } from "./gliederung";
import type { BlockDef, BlockInfo, Book, Chapter, Section } from "../types";
import { dataKey, taskKey } from "../registry";
import type { Task } from "@schule/kern/src/content/exercise";
import { LUECKEN_KIND } from "@schule/luecken/src/adapter";
import { lueckenKurztext } from "@schule/luecken/src/logic/textfassung";
import { alsKodierLog, alsLuecken, istFruehere, KODIER_KIND } from "./luecken";

export { KODIER_KIND };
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
  O: "Karten in die richtige Reihenfolge bringen.",
  K: "Eine Tabelle ausfüllen.",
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
 * - genaueLaenge: Prüfregel (führende Nullen mitschreiben), die gestellte Aufgabe und ihre Lösung bleiben gleich.
 *
 * Seit den Bausteinen der Welle 0 ebenfalls weggelassen:
 * - info: Erarbeitung (Info-Kasten) über dem Auftrag, nur Text und Bild zum Lesen.
 * - sprache, zeilennummern: Einfärbung und Zeilennummern der Anzeige „code“ (der Programmtext selbst ist Inhalt).
 * - unterschrift: Beschriftung unter Tabelle, Graph und Struktogramm.
 * - markeAnfang, markeEnde: Beschriftung über und unter der Kartenreihe (Format O).
 *
 * Seit der Anzeige „programm“ ebenfalls weggelassen:
 * - darstellung, koordinaten: Blöcke oder Python, Feldnummern an der Welt. Das Programm (`programm`) und die Karte (`welt`) sind Inhalt.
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
  "label", "platzhalter", "genaueLaenge",
  "info", "sprache", "zeilennummern", "unterschrift", "markeAnfang", "markeEnde",
  "darstellung", "koordinaten",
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
    if (aufgabe.richtigMehrere) {
      const inhalt = (id: string) => { const o = optionen.find((x) => x.id === id); return o ? ohneId(o) : id; };
      kopie.richtigMehrere = aufgabe.richtigMehrere.map(inhalt).sort();
    }
  }
  if (aufgabe.format === "O") {
    // Gleiche Karten in gleicher richtiger Reihenfolge sind dieselbe Aufgabe, gleich wie sie gemischt sind
    const karten = kopie.karten as MitId[];
    const karte = new Map(karten.map((k) => [k.id, ohneId(k)]));
    kopie.karten = karten.map(ohneId).sort();
    kopie.loesung = aufgabe.loesung.map((id) => karte.get(id) ?? id);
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

/** alle Übungen nach Kennung (Katalog und die der Tests), von kodierDef gefüllt */
const eintraege = new Map<string, Katalogeintrag>();
/** zuletzt erzeugte Aufgaben in der Form der Generatoren (Textfassung und Wiederholungssperre fragen sie gleich nach dem Erzeugen ab) */
const zuletzt = new Map<string, Aufgabe>();
function erzeuge(eintrag: Katalogeintrag, seed: number): Aufgabe {
  const schluessel = `${eintrag.id}|${seed}`;
  let a = zuletzt.get(schluessel);
  if (!a) {
    a = eintrag.generator(seed);
    if (zuletzt.size >= 200) zuletzt.delete(zuletzt.keys().next().value!);
    zuletzt.set(schluessel, a);
  }
  return a;
}

/** Fingerabdruck wie vor der Umstellung auf das gemeinsame Format (Art „kodier“ und Inhalt der Generator-Form): Statistik und Lernstand bleiben */
const fingerabdruck = (a: Aufgabe): string => taskKey({ kind: KODIER_KIND, data: a as unknown }, { keyOf: (data) => kodierKeyOf(data as Aufgabe) });

/**
 * Die Kodier-Aufgabe zu einer Aufgabe der Runde: aus einer früheren Speicherung direkt, sonst aus dem Seed neu erzeugt.
 * null, wenn der Generator dazu heute etwas anderes liefert (Fingerabdruck anders) oder es die Übung nicht mehr gibt.
 */
export function kodierAufgabeVon(task: Pick<Task, "blockId" | "kind" | "seed" | "data"> & { key?: string }): Aufgabe | null {
  if (istFruehere(task)) return task.data as Aufgabe;
  const eintrag = eintraege.get(task.blockId);
  if (!eintrag) return null;
  try {
    const a = erzeuge(eintrag, task.seed);
    return !task.key || fingerabdruck(a) === task.key ? a : null;
  } catch {
    return null;
  }
}

export function kodierDef(eintrag: Katalogeintrag): BlockDef {
  eintraege.set(eintrag.id, eintrag);
  return {
    id: eintrag.id,
    kind: LUECKEN_KIND,
    // Die Generatoren kennen keine Schwierigkeitsstufen: eine Stufe, jedes Mal eine neue Aufgabe
    levels: [1],
    generate(_level, _rng, seed) {
      const a = erzeuge(eintrag, seed);
      return { data: alsLuecken(a), title: eintrag.titel, key: fingerabdruck(a) };
    },
    keyFn: (task) => {
      const a = kodierAufgabeVon(task as Task);
      return a ? fingerabdruck(a) : dataKey(task.kind, task.data);
    },
    contentKey: (task) => {
      const a = kodierAufgabeVon(task as Task);
      return a ? dataKey(KODIER_KIND, kodierInhaltOf(a)) : dataKey(task.kind, task.data);
    },
    summarize(task, log) {
      const a = kodierAufgabeVon(task);
      return a ? kodierSummary(a, alsKodierLog(a, log)) : lueckenKurztext(task, log);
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
  return kodierKopf(eintrag).unterkapitel;
}

/** Unterkapitel-id der Einträge, die über `ort` einsortiert sind (Aufgaben tragen nur id und Kompetenz, nicht den Ort) */
const ORT_NACH_ID: ReadonlyMap<string, string> = new Map(KODIER_EINTRAEGE.filter((e) => e.ort).map((e) => [e.id, e.ort!]));

/**
 * Kapitel und Unterkapitel einer Übung für die Kopfzeile der Aufgabe („Informatiksysteme › Hardware und ihre Aufgaben“).
 * Einträge ohne `ort` sind die ursprünglichen Kodierungen: „Kodierungen › <Unterkapitel nach KODIER_ABSCHNITTE>“.
 */
export function kodierKopf(eintrag: Pick<Katalogeintrag, "id" | "kompetenz">): { kapitel: string; unterkapitel: string } {
  const ort = ortVon(ORT_NACH_ID.get(eintrag.id)) ?? ortVon(eintrag.kompetenz);
  if (ort) return { kapitel: ort.kapitel.titel, unterkapitel: ort.unterkapitel.titel };
  return { kapitel: "Kodierungen", unterkapitel: KODIER_ABSCHNITTE[abschnittIndex(eintrag)]?.title ?? "Kodierungen" };
}

/** Index des Unterkapitels: erste Passung gewinnt (-1, wenn keins passt) */
function abschnittIndex(eintrag: Pick<Katalogeintrag, "id" | "kompetenz">): number {
  return KODIER_ABSCHNITTE.findIndex((abschnitt) => abschnitt.passt(eintrag as Katalogeintrag));
}

const KOMPETENZ_TITEL = new Map(KATALOG_THEMEN.flatMap((thema) => thema.kompetenzen.map((k) => [k.id, k.titel] as const)));
const KOMPETENZ_ORDER = KATALOG_THEMEN.flatMap((thema) => thema.kompetenzen.map((k) => k.id));

/** Unterkapitel der neuen Bücher: die Übungen mit diesem `ort`, in der Reihenfolge ihrer Kapiteldatei (Erarbeitung zuerst, geführt vor frei) */
const eintraegeAn = (ort: string): Katalogeintrag[] => KODIER_EINTRAEGE.filter((e) => e.ort === ort);

function kapitelAusGliederung(kapitel: GliederungKapitel): Chapter {
  return {
    id: kapitel.id,
    number: kapitel.nummer,
    title: kapitel.titel,
    sections: kapitel.unterkapitel
      .map((u): Section => ({ id: u.id, number: u.nummer, title: u.titel, blocks: eintraegeAn(u.id).map((e) => kodierInfo(e, u.titel)) }))
      .filter((section) => section.blocks.length > 0),
  };
}

/** Kapitel 1 „Kodierungen“ der Einführungsphase (Buch `codier`): die zehn ursprünglichen Unterkapitel, dahinter die neuen aus der Gliederung */
function kodierungenKapitel(): Chapter {
  const neu = kapitelAusGliederung(GLIEDERUNG.find((b) => b.id === KODIER_BOOK_ID)!.kapitel.find((k) => k.id === "codier-1")!);
  return {
    id: "codier-1",
    number: "1",
    title: "Kodierungen",
    // Nummer und id folgen der Stelle in KODIER_ABSCHNITTE (nicht der Stelle unter den angezeigten): Ein Unterkapitel ohne
    // Übung wird nicht gezeigt, die anderen behalten ihre Nummer. Jede Übung steht im ersten passenden Unterkapitel.
    sections: [
      ...KODIER_ABSCHNITTE.map((abschnitt, index): Section => ({
        id: `codier-1-${index + 1}`,
        number: `1.${index + 1}`,
        title: abschnitt.title,
        blocks: KODIER_EINTRAEGE.filter((e) => !e.ort && abschnittIndex(e) === index)
          .sort((a, b) => KOMPETENZ_ORDER.indexOf(a.kompetenz) - KOMPETENZ_ORDER.indexOf(b.kompetenz) || reihenfolgeSchluessel(a) - reihenfolgeSchluessel(b))
          .map((e) => kodierInfo(e, KOMPETENZ_TITEL.get(e.kompetenz) ?? e.kompetenz)),
      })).filter((section) => section.blocks.length > 0),
      ...neu.sections,
    ],
  };
}

function buchAusGliederung(id: string): Book {
  const buch = GLIEDERUNG.find((b) => b.id === id)!;
  return {
    id: buch.id,
    title: buch.titel,
    grade: buch.grade,
    chapters: buch.kapitel
      .map((k) => (k.id === "codier-1" ? kodierungenKapitel() : kapitelAusGliederung(k)))
      .filter((kapitel) => kapitel.sections.length > 0),
  };
}

/** Die Einführungsphase (Buch `codier`, Jahrgang 11): Kapitel 1 Kodierungen unverändert, dahinter neue Unterkapitel und Kapitel */
export const kodierBook: Book = buchAusGliederung(KODIER_BOOK_ID);

/**
 * Alle Bücher der Übungen in der Reihenfolge der Jahrgänge. Bücher ohne Übung, Kapitel ohne Übung und Unterkapitel ohne
 * Übung fehlen: Sie erscheinen von selbst, sobald ein Katalogeintrag sie über `ort` füllt.
 */
export const kodierBuecher: Book[] = GLIEDERUNG.map((buch) => (buch.id === KODIER_BOOK_ID ? kodierBook : buchAusGliederung(buch.id))).filter((buch) =>
  buch.chapters.some((kapitel) => kapitel.sections.some((section) => section.blocks.length > 0)),
);
