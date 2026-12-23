// Kapitel fr6-1 „Artikel, être und Verben auf -er“: Übungen und Stichwörter der Fehlercodes.
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { EINTRAEGE_1 } from "./fr6-1-1";
import { EINTRAEGE_2 } from "./fr6-1-2";
import { EINTRAEGE_3 } from "./fr6-1-3";
import { EINTRAEGE_4 } from "./fr6-1-4";

export const EINTRAEGE: readonly Katalogeintrag[] = [...EINTRAEGE_1, ...EINTRAEGE_2, ...EINTRAEGE_3, ...EINTRAEGE_4];

export const TAGS: Readonly<Record<string, string>> = {
  "genus-verwechselt": "Genus verwechselt",
  "elision-fehlt": "Elision (l’, j’) vergessen",
  "elision-zu-viel": "Apostroph vor Mitlaut",
  "mehrzahl-uebersehen": "Mehrzahl übersehen",
  "einzahl-als-mehrzahl": "Einzahl und Mehrzahl verwechselt",
  "genus-hinter-apostroph": "Genus hinter l’",
  "bestimmt-statt-unbestimmt": "Bestimmter statt unbestimmter Artikel",
  "unbestimmt-statt-bestimmt": "Unbestimmter statt bestimmter Artikel",
  "deutsches-wort": "Deutsches Wort geschrieben",
  "form-unvollstaendig": "Form unvollständig",
  "mehrzahl-s-fehlt": "Mehrzahl-s fehlt",
  "artikelart-gewechselt": "Artikelart gewechselt",
  "artikel-fehlt": "Artikel fehlt",
  "artikel-nicht-angepasst": "Artikel nicht in der Mehrzahl",
  "artikel-doppelt": "Artikel doppelt",
  "nomen-fehlt": "Nomen fehlt",
  "etre-person": "Falsche Form von être",
  "etre-endung": "es und est verwechselt",
  "grundform-statt-form": "Grundform statt Verbform",
  "subjekt-doppelt": "Subjekt doppelt geschrieben",
  "cest-zahl": "C’est und Ce sont verwechselt",
  "cest-form": "Schreibweise von C’est",
  "cest-begleiter": "Begleiter passt nicht zur Anzahl",
  "pronomen-fehlt": "Pronomen fehlt",
  "verb-fehlt": "Verb fehlt",
  "pronomen-falsch": "Falsches Pronomen",
  "er-endung": "Falsche Verbendung",
  "endung-fehlt": "Verbendung fehlt",
  "verneinung-fehlt": "Verneinung fehlt",
  "ne-fehlt": "ne vergessen",
  "pas-fehlt": "pas vergessen",
  "ne-apostroph": "ne oder n’",
  "ne-hinter-verb": "ne hinter dem Verb",
  "pas-vor-verb": "pas vor dem Verb",
  "verneinung-am-ende": "Verneinung am Satzende",
  "teile-vertauscht": "ne und pas vertauscht",
  "verwandtschaft-verwechselt": "Verwandtschaft verwechselt",
  "wort-verwechselt": "Wort verwechselt",
  "englisches-wort": "Englisches Wort geschrieben",
  "schreibweise-falsch": "Schreibweise im Französischen",
  "thema-verwechselt": "Wortfeld verwechselt",
};
