// Kapitel es6-1 „Artikel, ser und Verben auf -ar“: ein Unterkapitel je Datei
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { TAGS_FORMEN } from "./es6-1-gemeinsam";
import { EINTRAEGE_1, TAGS_1 } from "./es6-1-1";
import { EINTRAEGE_2, TAGS_2 } from "./es6-1-2";
import { EINTRAEGE_3, TAGS_3 } from "./es6-1-3";
import { EINTRAEGE_4, TAGS_4 } from "./es6-1-4";

export const EINTRAEGE: readonly Katalogeintrag[] = [...EINTRAEGE_1, ...EINTRAEGE_2, ...EINTRAEGE_3, ...EINTRAEGE_4];
export const TAGS: Readonly<Record<string, string>> = { ...TAGS_FORMEN, ...TAGS_1, ...TAGS_2, ...TAGS_3, ...TAGS_4 };
