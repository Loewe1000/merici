// Die Musik-Übungen als Bücher und als Übungen: Kapitel und Unterkapitel aus gliederung.ts, Katalogeinträge = Übungen.
// Jede Übung ist ein Generator aus katalog.ts (Seed und Stufe → Aufgabe); die Aufgabe steht unverändert in `data`.
import type { Aufgabe, Schritt } from "./aufgaben";
import { KATALOG, type Katalogeintrag } from "./katalog";
import { musikSummary } from "./zusammenfassung";
import { GLIEDERUNG, type GliederungKapitel } from "./gliederung";
import { spielAbschnittFuer } from "./spielkatalog";
import type { BlockDef, BlockInfo, Book, Chapter, Level, Section } from "../types";
import { dataKey, taskKey } from "../registry";
import type { Task } from "@schule/kern/src/content/exercise";
import { LUECKEN_KIND } from "@schule/luecken/src/adapter";
import { lueckenKurztext } from "@schule/luecken/src/logic/textfassung";
import { alsLuecken, alsMusikLog, istFruehere, MUSIK_KIND } from "./luecken";

export { MUSIK_KIND };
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

/** alle Übungen nach Kennung (Katalog und die der Tests), von musikDef gefüllt */
const eintraege = new Map<string, Katalogeintrag>();
/** zuletzt erzeugte Aufgaben in der Form der Generatoren (Textfassung und Wiederholungssperre fragen sie gleich nach dem Erzeugen ab) */
const zuletzt = new Map<string, Aufgabe>();
function erzeuge(eintrag: Katalogeintrag, seed: number, level: Level): Aufgabe {
  const schluessel = `${eintrag.id}|${level}|${seed}`;
  let a = zuletzt.get(schluessel);
  if (!a) {
    a = eintrag.generator(seed, level);
    if (zuletzt.size >= 200) zuletzt.delete(zuletzt.keys().next().value!);
    zuletzt.set(schluessel, a);
  }
  return a;
}

/** Fingerabdruck wie vor der Umstellung auf das gemeinsame Format (Art „musik“ und Inhalt der Generator-Form): Statistik und Lernstand bleiben */
const fingerabdruck = (a: Aufgabe): string => taskKey({ kind: MUSIK_KIND, data: a as unknown }, { keyOf: (data) => musikKeyOf(data as Aufgabe) });

/**
 * Die Musik-Aufgabe zu einer Aufgabe der Runde: aus einer früheren Speicherung direkt, sonst aus Seed und Stufe neu erzeugt.
 * null, wenn der Generator dazu heute etwas anderes liefert (Fingerabdruck anders) oder es die Übung nicht mehr gibt.
 */
export function musikAufgabeVon(task: Pick<Task, "blockId" | "kind" | "level" | "seed" | "data"> & { key?: string }): Aufgabe | null {
  if (istFruehere(task)) return task.data as Aufgabe;
  const eintrag = eintraege.get(task.blockId);
  if (!eintrag) return null;
  try {
    const a = erzeuge(eintrag, task.seed, task.level);
    return !task.key || fingerabdruck(a) === task.key ? a : null;
  } catch {
    return null;
  }
}

export function musikDef(eintrag: Katalogeintrag): BlockDef {
  eintraege.set(eintrag.id, eintrag);
  const levels = (Object.keys(eintrag.stufen).map(Number) as Level[]).sort();
  return {
    id: eintrag.id,
    kind: LUECKEN_KIND,
    levels,
    generate(level, _rng, seed) {
      const a = erzeuge(eintrag, seed, level);
      return { data: alsLuecken(a), title: eintrag.titel, key: fingerabdruck(a) };
    },
    keyFn: (task) => {
      const a = musikAufgabeVon(task as Task);
      return a ? fingerabdruck(a) : dataKey(task.kind, task.data);
    },
    contentKey: (task) => {
      const a = musikAufgabeVon(task as Task);
      return a ? dataKey(MUSIK_KIND, musikInhaltOf(a)) : dataKey(task.kind, task.data);
    },
    summarize(task, log) {
      const a = musikAufgabeVon(task);
      return a ? musikSummary(a, alsMusikLog(a, log)) : lueckenKurztext(task, log);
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
