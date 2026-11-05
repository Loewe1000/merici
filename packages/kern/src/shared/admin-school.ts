// Schulüberblick (Verwaltung → „Schulüberblick“, nur Admins): nur Zahlen, nie Namen von Kindern. Lehrkraftnamen stehen nur in
// der Klassentabelle. Rechenweg: server/admin-school.ts.

/** Abschnitte der Seite (stabile Kennungen; der Admin kann sie einzeln ausblenden) */
export const SCHOOL_SECTIONS = ["zahlen", "verlauf", "klassen", "inhalte", "rekorde"] as const;
export type SchoolSection = (typeof SCHOOL_SECTIONS)[number];

export const SCHOOL_SECTION_LABEL: Record<SchoolSection, string> = {
  zahlen: "Diese Woche",
  verlauf: "Verlauf im Schuljahr",
  klassen: "Klassen",
  inhalte: "Übungen",
  rekorde: "Seit Schuljahresbeginn",
};

/** Wert dieser Woche (Montag bis heute) und der ganzen Vorwoche */
export interface SchoolPair { now: number; before: number }

export interface SchoolWeekBar {
  /** Montag der Woche (JJJJ-MM-TT) */
  from: string;
  tasks: number;
  kids: number;
  /** in Kursen gelöste Level dieser Woche (ohne Namen) */
  levels?: number;
  /** Name der Ferien, wenn die ganze Schulwoche (Mo–Fr) frei ist */
  ferien: string | null;
  current: boolean;
}

export interface SchoolClassRow {
  classId: string;
  name: string;
  /** Lehrkraft (Besitzer:in der Klasse); null = keine eingetragen */
  teacher: string | null;
  students: number;
  active: number;
  /** Aufgaben pro Kind dieser Woche (eine Nachkommastelle) */
  tasksPerKid: number;
  /** Hausaufgaben mit Termin heute oder später */
  openHomework: number;
  /** Tag der letzten Runde der Klasse; null = noch nie geübt */
  lastActive: string | null;
  /** seit so vielen Kalendertagen keine Runde (nur gesetzt ab 14) */
  quietDays: number | null;
}

export interface SchoolPractice { blockId: string; title: string; tasks: number; kids: number }
export interface SchoolTricky extends SchoolPractice {
  /** Anteil der Aufgaben, die nicht im ersten Versuch gelöst wurden (ganze Prozent) */
  share: number;
}

export interface SchoolOverview {
  /** heute und Montag dieser sowie der letzten Woche */
  today: string;
  weekFrom: string;
  lastWeekFrom: string;
  yearFrom: string;
  zahlen: {
    tasks: SchoolPair;
    rounds: SchoolPair;
    /** Kinder mit mindestens einer Runde; kidsTotal = Kinder, die sich schon angemeldet haben */
    activeKids: SchoolPair;
    kidsTotal: number;
    activeTeachers: SchoolPair;
    teachersTotal: number;
    /** Übungen, die (summiert über alle Kinder) nach der Lernstand-Regel neu sicher wurden */
    newSure: SchoolPair;
    /** in Kursen gelöste Level (Schule, ohne Namen) */
    levels?: SchoolPair;
  };
  verlauf: {
    weeks: SchoolWeekBar[];
    /** Aufgaben im Schuljahr nach Tageszeit */
    times: { morning: number; afternoon: number; evening: number; free: number };
  };
  klassen: SchoolClassRow[];
  inhalte: { popular: SchoolPractice[]; tricky: SchoolTricky[] };
  rekorde: {
    tasks: number;
    rounds: number;
    kids: number;
    /** in Kursen gelöste Level im Schuljahr */
    levels?: number;
    praiseSent: number;
    praiseOpened: number;
    /** Hausaufgaben, die fällig waren (Kind × Hausaufgabe), davon pünktlich erledigt */
    homeworkDue: number;
    homeworkOnTime: number;
  };
}

export interface SchoolView { hidden: SchoolSection[] }

/** Klassenübersicht oben: „Seit Schuljahresbeginn“ (GET /api/classes/:id/jahr) */
export interface ClassYearStats {
  /** Schuljahresbeginn (1.8.) */
  from: string;
  tasks: number;
  /** Kind × Übung sicher geworden */
  sure: number;
  homework: { due: number; onTime: number };
}
