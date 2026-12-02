// Schul-Import der Admins (kern/server/roster-admin.ts): Ergebnis von Vorschau und Übernehmen

export interface SchoolRosterClass {
  name: string;
  /** Klasse gab es noch nicht und wird (bzw. wurde) angelegt */
  isNew: boolean;
  rows: number;
  /** neu in die Klasse aufgenommen */
  added: number;
  /** davon neu angelegte Kinderkonten */
  createdUsers: number;
  /** schon in der Klasse */
  alreadyMembers: number;
  /** Lehrkräfte in der Liste (werden nicht aufgenommen) */
  teachers: number;
}

export interface SchoolRosterResult {
  rows: number;
  /** Zeilen ohne Klasse (übersprungen) */
  withoutClass: number;
  classes: SchoolRosterClass[];
  newClasses: number;
  added: number;
  createdUsers: number;
  alreadyMembers: number;
  /** Namen von Lehrkräften in der Liste (höchstens 20) */
  skippedTeachers: string[];
  /** false = Vorschau, nichts gespeichert */
  applied: boolean;
}

/** Vergleichsform eines Klassennamens („5a“, „Klasse 5a“, „5 A“ gleich): klein, ohne „Klasse“, ohne Leer- und Trennzeichen */
export function classKey(name: string): string {
  return name.toLowerCase().replace(/^\s*klasse\s*/, "").replace(/[\s._-]+/g, "");
}
