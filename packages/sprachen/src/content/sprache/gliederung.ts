/**
 * Gliederung der Übungen nach Büchern, Kapiteln und Unterkapiteln. Reine Daten. Die ids sind stabil und werden
 * gespeichert: nie umbenennen, nie neu nummerieren, nur Unterkapitel am Ende eines Kapitels und Kapitel am Ende eines
 * Buchs anhängen.
 *
 * Ein Katalogeintrag gehört mit seinem Feld `ort` (id eines Unterkapitels, z. B. `en6-1-2`) hierher. Eintragslisten
 * stehen je Kapitel in der App (`src/kapitel/`). Unterkapitel ohne Übung und Bücher ohne Übung zeigt die Oberfläche nicht.
 */

import { fach } from "@fach/src/kapitel/index";

export interface GliederungUnterkapitel {
  id: string;
  nummer: string;
  titel: string;
}

export interface GliederungKapitel {
  id: string;
  nummer: string;
  titel: string;
  unterkapitel: readonly GliederungUnterkapitel[];
}

export interface GliederungBuch {
  id: string;
  titel: string;
  grade: number;
  kapitel: readonly GliederungKapitel[];
}

/** Bücher und Kapitel dieser App (apps/merici-<fach>/src/kapitel/index.ts) */
export const GLIEDERUNG: readonly GliederungBuch[] = fach.gliederung;

export interface Ort {
  buch: GliederungBuch;
  kapitel: GliederungKapitel;
  unterkapitel: GliederungUnterkapitel;
}

const ORTE = new Map<string, Ort>();
for (const buch of GLIEDERUNG) for (const k of buch.kapitel) for (const u of k.unterkapitel) ORTE.set(u.id, { buch, kapitel: k, unterkapitel: u });

/** Buch, Kapitel und Unterkapitel zu einer Unterkapitel-id */
export const ortVon = (id: string | undefined): Ort | undefined => (id ? ORTE.get(id) : undefined);
