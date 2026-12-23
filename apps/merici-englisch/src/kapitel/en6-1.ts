// Kapitel en6-1 „Simple past“: bündelt die Unterkapitel.
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { EINTRAEGE_1, TAGS_1 } from "./en6-1-1";
import { EINTRAEGE_2, TAGS_2 } from "./en6-1-2";
import { EINTRAEGE_3, TAGS_3 } from "./en6-1-3";
import { EINTRAEGE_4, TAGS_4 } from "./en6-1-4";

export const EINTRAEGE: readonly Katalogeintrag[] = [...EINTRAEGE_1, ...EINTRAEGE_2, ...EINTRAEGE_3, ...EINTRAEGE_4];
export const TAGS: Readonly<Record<string, string>> = { ...TAGS_1, ...TAGS_2, ...TAGS_3, ...TAGS_4 };
