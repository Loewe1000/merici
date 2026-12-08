/**
 * Gliederung der Übungen nach Büchern, Kapiteln und Unterkapiteln. Reine Daten. Die ids sind stabil und werden
 * gespeichert: nie umbenennen, nie neu nummerieren, nur Unterkapitel am Ende eines Kapitels und Kapitel am Ende eines
 * Buchs anhängen.
 *
 * Ein Katalogeintrag gehört mit seinem Feld `ort` (id eines Unterkapitels, z. B. `jg5-2-2`) hierher. Eintragslisten
 * stehen je Kapitel in `kapitel/`. Unterkapitel ohne Übung und Bücher ohne Übung zeigt die Oberfläche nicht.
 */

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

function kapitel(id: string, nummer: string, titel: string, unterkapitel: readonly string[]): GliederungKapitel {
  return { id, nummer, titel, unterkapitel: unterkapitel.map((t, i) => ({ id: `${id}-${i + 1}`, nummer: `${nummer}.${i + 1}`, titel: t })) };
}

export const GLIEDERUNG: readonly GliederungBuch[] = [
  {
    id: "jg5",
    titel: "Jahrgang 5",
    grade: 5,
    kapitel: [
      kapitel("jg5-1", "1", "Rhythmus", ["Metrum, Takt und Rhythmus", "Notenwerte und Pausen", "Taktarten"]),
      kapitel("jg5-2", "2", "Tonhöhe", ["Notenlinien", "Notennamen im Violinschlüssel", "Die Klaviatur"]),
    ],
  },
  {
    id: "jg6",
    titel: "Jahrgang 6",
    grade: 6,
    kapitel: [
      kapitel("jg6-1", "1", "Bassschlüssel und Vorzeichen", ["Notennamen im Bassschlüssel", "Vorzeichen"]),
      kapitel("jg6-2", "2", "Tonleitern", ["Aufbau der Dur-Tonleiter", "Dur-Tonleitern bilden", "Tonart und Vorzeichen"]),
    ],
  },
];

export interface Ort {
  buch: GliederungBuch;
  kapitel: GliederungKapitel;
  unterkapitel: GliederungUnterkapitel;
}

const ORTE = new Map<string, Ort>();
for (const buch of GLIEDERUNG) for (const k of buch.kapitel) for (const u of k.unterkapitel) ORTE.set(u.id, { buch, kapitel: k, unterkapitel: u });

/** Buch, Kapitel und Unterkapitel zu einer Unterkapitel-id */
export const ortVon = (id: string | undefined): Ort | undefined => (id ? ORTE.get(id) : undefined);
