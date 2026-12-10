// Die Musik-Übungen als Bücher und als Übungen: Kapitel und Unterkapitel aus gliederung.ts, Katalogeinträge = Übungen.
// Jede Übung ist ein Generator aus katalog.ts (Seed und Stufe → Aufgabe); die Aufgabe steht unverändert in `data`.
import type { Aufgabe, Schritt } from "./aufgaben";
import { KATALOG, type Katalogeintrag } from "./katalog";
import { musikSummary } from "./zusammenfassung";
import { GLIEDERUNG, type GliederungKapitel } from "./gliederung";
import { spielAbschnittFuer } from "./spielkatalog";
import type { BlockDef, BlockInfo, Book, Chapter, Level, Section } from "../types";
import { dataKey } from "../registry";

export const MUSIK_KIND = "musik";
/** Erstes Buch (Jahrgang 5); weitere Bücher kommen über gliederung.ts dazu */
export const MUSIK_BOOK_ID = "jg5";

/**
 * Felder, die NICHT in den Fingerabdruck (taskKey) eingehen: reine Text- und Darstellungsfelder, auch verschachtelt.
 * Eine reine Text- oder Darstellungsänderung ändert den Fingerabdruck nie, eine Inhaltsänderung (andere Note, andere
 * Optionen, anderer Rhythmus) immer.
 * - station, kompetenz, titel: Einordnung und Überschrift.
 * - auftrag, info, regel, tipps, erklaerung, hinweis (auch je Option): Text für das Kind.
 * - beschriftung, taktartZeigen, ohneLinie, namen, stil: Darstellung der Bilder (stil: Schriftstil eines Textes, z. B. Dynamikzeichen).
 * - falsch (gezielte Rückmeldung bei K, N und Z), hinweise und hinweiseRechts (je Karte bei Z), koepfe (Spaltenüberschriften bei Z): Rückmeldung und Beschriftung.
 * - loesungsbild (Bild im Lösungsweg einer Kette), zaehlweg (Nummern auf der Klaviatur im Lösungsweg), inhalt (Name der Kette für die Wiederholungssperre): nur Darstellung.
 *   Titel, Auftrag, Tipps und Erklärung der Schritte einer Kette zählen wie die der Aufgabe nicht.
 * Zum Inhalt zählen dagegen vorzeichnung, name (Überschrift eines Akkords), auftakt, zeichen (staccato, akzent, fermate) und richtung (Gabel).
 * Bleibt: id, format, seed, Töne, Rhythmen, Taktarten, Tastenbereich, Optionen (Bild, Text, Fehlercode) samt ids, Lösung.
 */
export const MUSIK_KEY_OHNE: ReadonlySet<string> = new Set([
  "station", "kompetenz", "titel",
  "auftrag", "info", "regel", "tipps", "erklaerung", "hinweis",
  "beschriftung", "taktartZeigen", "ohneLinie", "namen", "stil",
  "falsch", "hinweise", "hinweiseRechts", "koepfe",
  "loesungsbild", "zaehlweg", "inhalt",
]);

function ohneDarstellung(wert: unknown): unknown {
  if (Array.isArray(wert)) return wert.map(ohneDarstellung);
  if (wert && typeof wert === "object") {
    return Object.fromEntries(
      Object.entries(wert as Record<string, unknown>)
        .filter(([schluessel]) => !MUSIK_KEY_OHNE.has(schluessel))
        .map(([schluessel, v]) => [schluessel, ohneDarstellung(v)]),
    );
  }
  return wert;
}

/** Fingerabdruck-Nutzlast einer Musik-Aufgabe: nur Inhalt (siehe MUSIK_KEY_OHNE) */
export const musikKeyOf = (aufgabe: Aufgabe): unknown => ohneDarstellung(aufgabe);

/**
 * Inhalt NUR für die Wiederholungssperre (contentKey): wie musikKeyOf, aber ohne Seed und ohne die Mischreihenfolge der
 * Optionen. Zwei Seeds, die nur anders mischen, gelten so als dieselbe Aufgabe.
 */
export function musikInhaltOf(aufgabe: Aufgabe): unknown {
  const kopie = musikKeyOf(aufgabe) as Record<string, unknown>;
  delete kopie.seed;
  if (aufgabe.format === "S") {
    ordneOptionen(kopie, aufgabe.richtig);
  }
  if (aufgabe.format === "C") {
    // Kette: dieselbe Aufgabe ist dieselbe Tonart oder dasselbe Notenpaar (Erklärung, Lösungen der Auswahl-Schritte), egal in welchem
    // Schlüssel, mit welchen Ablenkern oder in welcher Mischreihenfolge. Sonst kommt in einer Runde zweimal dieselbe Tonart.
    if (aufgabe.inhalt) return { id: aufgabe.id, inhalt: aufgabe.inhalt };
    const schritte = aufgabe.schritte as readonly Schritt[];
    return {
      id: aufgabe.id,
      inhalt: aufgabe.erklaerung,
      schritte: schritte.map((s) => (s.format === "S" ? (s.optionen.find((o) => o.id === s.richtig)?.text ?? s.richtig) : s.titel)),
    };
  }
  if (aufgabe.format === "Z") {
    // Zuordnen: Reihenfolge der Karten und ihre ids zählen nicht, nur welche Paare es gibt
    const text = (k: { anzeige: unknown; text: string }) => JSON.stringify([k.text, k.anzeige]);
    const rechtsVon = (id: string) => aufgabe.rechts.find((k) => k.id === aufgabe.loesung[id]);
    delete kopie.links;
    kopie.rechts = aufgabe.rechts.map((k) => text(ohneDarstellung(k) as { anzeige: unknown; text: string })).sort();
    delete kopie.loesung;
    kopie.paare = aufgabe.links.map((l) => `${text(ohneDarstellung(l) as { anzeige: unknown; text: string })}=>${rechtsVon(l.id) ? text(ohneDarstellung(rechtsVon(l.id)) as { anzeige: unknown; text: string }) : ""}`).sort();
  }
  return kopie;
}

/** Auswahl (S): Optionen ohne ids und Mischreihenfolge, die Lösung als Inhalt der richtigen Option */
function ordneOptionen(kopie: Record<string, unknown>, richtig: string) {
  type MitId = { id: string };
  const ohneId = ({ id: _id, ...rest }: MitId) => JSON.stringify(rest);
  const roh = kopie.optionen as MitId[];
  kopie.optionen = roh.map(ohneId).sort();
  const gefunden = roh.find((o) => o.id === richtig);
  kopie.richtig = gefunden ? ohneId(gefunden) : richtig;
}

export function musikDef(eintrag: Katalogeintrag): BlockDef {
  const levels = (Object.keys(eintrag.stufen).map(Number) as Level[]).sort();
  return {
    id: eintrag.id,
    kind: MUSIK_KIND,
    levels,
    generate(level, _rng, seed) {
      return { data: eintrag.generator(seed, level), title: eintrag.titel };
    },
    keyOf: (data) => musikKeyOf(data as Aufgabe),
    contentKey: (task) => dataKey(task.kind, musikInhaltOf(task.data as Aufgabe)),
    summarize(task, log) {
      return musikSummary(task.data as Aufgabe, log);
    },
  };
}

export const musikBlocks: BlockDef[] = KATALOG.map(musikDef);

function musikInfo(eintrag: Katalogeintrag): BlockInfo {
  return {
    id: eintrag.id,
    title: eintrag.titel,
    description: eintrag.beschreibung,
    levels: eintrag.stufen,
  };
}

function kapitelAusGliederung(kapitel: GliederungKapitel): Chapter {
  const spiele = spielAbschnittFuer(kapitel.id);
  return {
    id: kapitel.id,
    number: kapitel.nummer,
    title: kapitel.titel,
    sections: [
      ...kapitel.unterkapitel
        .map((u): Section => ({ id: u.id, number: u.nummer, title: u.titel, blocks: KATALOG.filter((e) => e.ort === u.id).map(musikInfo) }))
        .filter((section) => section.blocks.length > 0),
      // „Knobeln und Spielen“ steht am Ende des Kapitels (spielkatalog.ts)
      ...(spiele ? [spiele] : []),
    ],
  };
}

/** Alle Bücher in der Reihenfolge der Jahrgänge; Bücher, Kapitel und Unterkapitel ohne Übung fehlen */
export const musikBuecher: Book[] = GLIEDERUNG.map((buch): Book => ({
  id: buch.id,
  title: buch.titel,
  grade: buch.grade,
  chapters: buch.kapitel.map(kapitelAusGliederung).filter((k) => k.sections.length > 0),
})).filter((buch) => buch.chapters.length > 0);
