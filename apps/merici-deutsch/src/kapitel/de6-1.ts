/**
 * Kapitel de6-1 „Wortarten, Zeitformen und Satzglieder“ (Jahrgang 6, nur Grammatik).
 * Unterkapitel: de6-1-1 Wortarten bestimmen, de6-1-2 Zeitformen des Verbs, de6-1-3 Satzglieder bestimmen.
 */
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import * as wortarten from "./de6-1-1";
import * as zeitformen from "./de6-1-2";
import * as satzglieder from "./de6-1-3";

export const EINTRAEGE: readonly Katalogeintrag[] = [...wortarten.EINTRAEGE, ...zeitformen.EINTRAEGE, ...satzglieder.EINTRAEGE];

export const TAGS: Readonly<Record<string, string>> = { ...wortarten.TAGS, ...zeitformen.TAGS, ...satzglieder.TAGS };
