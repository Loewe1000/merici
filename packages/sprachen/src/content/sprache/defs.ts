// Die Sprach-Übungen als Bücher und als Übungen: Kapitel und Unterkapitel aus gliederung.ts, Katalogeinträge = Übungen.
// Jede Übung ist ein Generator aus katalog.ts (Seed und Stufe → Aufgabe); die Aufgabe steht unverändert in `data`.
import type { Aufgabe, Schritt } from "./aufgaben";
import { KATALOG, type Katalogeintrag } from "./katalog";
import { spracheSummary } from "./zusammenfassung";
import { GLIEDERUNG, type GliederungKapitel } from "./gliederung";
import type { BlockDef, BlockInfo, Book, Chapter, Level, Section } from "../types";
import { dataKey, taskKey } from "../registry";
import type { Task } from "@schule/kern/src/content/exercise";
import { LUECKEN_KIND } from "@schule/luecken/src/adapter";
import { lueckenKurztext } from "@schule/luecken/src/logic/textfassung";
import { alsLuecken, alsSpracheLog, istFruehere, SPRACHE_KIND } from "./luecken";

export { SPRACHE_KIND };
/** Erstes Buch (Pilot Jahrgang 6) */
export const SPRACHE_BOOK_ID = "jg6";

/**
 * Felder, die NICHT in den Fingerabdruck (taskKey) eingehen: reine Text- und Darstellungsfelder, auch verschachtelt.
 * Eine reine Text- oder Darstellungsänderung ändert den Fingerabdruck nie, eine Inhaltsänderung (anderer Satz, andere Optionen,
 * andere Lösung) immer.
 * - station, kompetenz, titel: Einordnung und Überschrift.
 * - auftrag, info, regel, tipps, erklaerung, hinweis (auch je Option): Text für das Kind.
 * - falsch, hinweise, hinweiseRechts, koepfe, richtung: Rückmeldung und Beschriftung.
 * - inhalt (Name der Kette für die Wiederholungssperre), vor, nach (Kurztext am Wortfeld): nur Darstellung.
 * Bleibt: id, format, seed, Sätze (reiz), Optionen samt ids, Karten, Kärtchen, Lösungen, Sprache und die Prüfregeln (gross, ohneAkzente).
 */
export const SPRACHE_KEY_OHNE: ReadonlySet<string> = new Set([
  "station", "kompetenz", "titel",
  "auftrag", "info", "regel", "tipps", "erklaerung", "hinweis",
  "falsch", "hinweise", "hinweiseRechts", "koepfe", "richtung",
  "inhalt", "vor", "nach",
]);

function ohneDarstellung(wert: unknown): unknown {
  if (Array.isArray(wert)) return wert.map(ohneDarstellung);
  if (wert && typeof wert === "object") {
    return Object.fromEntries(
      Object.entries(wert as Record<string, unknown>)
        .filter(([schluessel]) => !SPRACHE_KEY_OHNE.has(schluessel))
        .map(([schluessel, v]) => [schluessel, ohneDarstellung(v)]),
    );
  }
  return wert;
}

/** Fingerabdruck-Nutzlast einer Sprach-Aufgabe: nur Inhalt (siehe SPRACHE_KEY_OHNE) */
export const spracheKeyOf = (aufgabe: Aufgabe): unknown => ohneDarstellung(aufgabe);

/**
 * Inhalt NUR für die Wiederholungssperre (contentKey): wie spracheKeyOf, aber ohne Seed und ohne die Mischreihenfolge der
 * Optionen. Zwei Seeds, die nur anders mischen, gelten so als dieselbe Aufgabe.
 */
export function spracheInhaltOf(aufgabe: Aufgabe): unknown {
  const kopie = spracheKeyOf(aufgabe) as Record<string, unknown>;
  delete kopie.seed;
  if (aufgabe.format === "S") {
    ordneOptionen(kopie, aufgabe.richtig);
  }
  if (aufgabe.format === "C") {
    // Kette: dieselbe Aufgabe ist dasselbe Wort oder derselbe Satz (inhalt, sonst Erklärung und Lösungen der Schritte), egal mit welchen
    // Ablenkern oder in welcher Mischreihenfolge. Sonst kommt in einer Runde zweimal dasselbe Wort.
    if (aufgabe.inhalt) return { id: aufgabe.id, inhalt: aufgabe.inhalt };
    const schritte = aufgabe.schritte as readonly Schritt[];
    return {
      id: aufgabe.id,
      inhalt: aufgabe.erklaerung,
      schritte: schritte.map((s) => (s.format === "S" ? (s.optionen.find((o) => o.id === s.richtig)?.text ?? s.richtig) : s.format === "W" ? s.loesungen[0] : s.titel)),
    };
  }
  if (aufgabe.format === "Z") {
    // Zuordnen: Reihenfolge der Karten und ihre ids zählen nicht, nur welche Paare es gibt
    const rechtsVon = (id: string) => aufgabe.rechts.find((k) => k.id === aufgabe.loesung[id]);
    delete kopie.links;
    kopie.rechts = aufgabe.rechts.map((k) => k.text).sort();
    delete kopie.loesung;
    kopie.paare = aufgabe.links.map((l) => `${l.text}=>${rechtsVon(l.id)?.text ?? ""}`).sort();
  }
  if (aufgabe.format === "R") {
    // Reihenfolge: die Mischreihenfolge der Kärtchen zählt nicht, nur der Satz
    delete kopie.teile;
    const satz = (reihe: readonly number[]) => reihe.map((i) => aufgabe.teile[i]);
    kopie.loesung = satz(aufgabe.loesung);
    if (aufgabe.auchRichtig) kopie.auchRichtig = aufgabe.auchRichtig.map(satz).sort((x, y) => x.join("\n").localeCompare(y.join("\n")));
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

/** alle Übungen nach Kennung (Katalog und die der Tests), von spracheDef gefüllt */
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

/** Fingerabdruck wie vor der Umstellung auf das gemeinsame Format (Art „sprache“ und Inhalt der Generator-Form): Statistik und Lernstand bleiben */
const fingerabdruck = (a: Aufgabe): string => taskKey({ kind: SPRACHE_KIND, data: a as unknown }, { keyOf: (data) => spracheKeyOf(data as Aufgabe) });

/**
 * Die Sprach-Aufgabe zu einer Aufgabe der Runde: aus einer früheren Speicherung direkt, sonst aus Seed und Stufe neu erzeugt.
 * null, wenn der Generator dazu heute etwas anderes liefert (Fingerabdruck anders) oder es die Übung nicht mehr gibt.
 */
export function spracheAufgabeVon(task: Pick<Task, "blockId" | "kind" | "level" | "seed" | "data"> & { key?: string }): Aufgabe | null {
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

export function spracheDef(eintrag: Katalogeintrag): BlockDef {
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
      const a = spracheAufgabeVon(task as Task);
      return a ? fingerabdruck(a) : dataKey(task.kind, task.data);
    },
    contentKey: (task) => {
      const a = spracheAufgabeVon(task as Task);
      return a ? dataKey(SPRACHE_KIND, spracheInhaltOf(a)) : dataKey(task.kind, task.data);
    },
    summarize(task, log) {
      const a = spracheAufgabeVon(task);
      return a ? spracheSummary(a, alsSpracheLog(a, log)) : lueckenKurztext(task, log);
    },
  };
}

export const spracheBlocks: BlockDef[] = KATALOG.map(spracheDef);

function spracheInfo(eintrag: Katalogeintrag): BlockInfo {
  return {
    id: eintrag.id,
    title: eintrag.titel,
    description: eintrag.beschreibung,
    levels: eintrag.stufen,
  };
}

function kapitelAusGliederung(kapitel: GliederungKapitel): Chapter {
  return {
    id: kapitel.id,
    number: kapitel.nummer,
    title: kapitel.titel,
    sections: [
      ...kapitel.unterkapitel
        .map((u): Section => ({ id: u.id, number: u.nummer, title: u.titel, blocks: KATALOG.filter((e) => e.ort === u.id).map(spracheInfo) }))
        .filter((section) => section.blocks.length > 0),
    ],
  };
}

/** Alle Bücher in der Reihenfolge der Jahrgänge; Bücher, Kapitel und Unterkapitel ohne Übung fehlen */
export const spracheBuecher: Book[] = GLIEDERUNG.map((buch): Book => ({
  id: buch.id,
  title: buch.titel,
  grade: buch.grade,
  chapters: buch.kapitel.map(kapitelAusGliederung).filter((k) => k.sections.length > 0),
})).filter((buch) => buch.chapters.length > 0);
