// Schulüberblick (Verwaltung → „Schulüberblick“, nur Admins): nur Zahlen, nie Namen von Kindern. Lehrkraftnamen stehen nur in
// der Klassentabelle. Rechenweg: server/admin-school.ts.

/** Abschnitte der Seite (stabile Kennungen; der Admin kann sie einzeln ausblenden) */
export const SCHOOL_SECTIONS = ["jetzt", "zahlen", "klassen", "inhalte", "rekorde"] as const;
export type SchoolSection = (typeof SCHOOL_SECTIONS)[number];

export const SCHOOL_SECTION_LABEL: Record<SchoolSection, string> = {
  jetzt: "Aktivität",
  zahlen: "Diese Woche",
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

/** Ein Tag der letzten Wochen (Ortszeit), ohne Namen */
export interface SchoolDayBar {
  /** JJJJ-MM-TT */
  date: string;
  tasks: number;
  kids: number;
  levels?: number;
  /** kein Schultag: „Wochenende“, Name der Ferien oder „Feiertag“; null = Schultag */
  free: string | null;
  /** heute */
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
    /** Tage der laufenden und der vier Wochen davor (Montag bis heute) */
    days: SchoolDayBar[];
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

/** Eine Stunde der letzten 24 Stunden (Ortszeit Europe/Berlin), ohne Namen */
export interface SchoolHourBar {
  /** Beginn der Stunde (ISO-Zeitpunkt) */
  from: string;
  /** Kalendertag dieser Stunde (JJJJ-MM-TT, Ortszeit) */
  date: string;
  /** volle Stunde, 0 bis 23 (Ortszeit) */
  hour: number;
  tasks: number;
  /** verschiedene Schüler:innen, die in dieser Stunde geübt haben */
  kids: number;
  /** in Kursen gelöste Level (nur wenn es welche gab) */
  levels?: number;
  /** die laufende Stunde */
  current: boolean;
}

/** „Letzte Aktivität“ (GET /api/admin/schule/live): nur Zahlen. Dieselbe Regel wie „Gerade aktiv“ der Lehrkräfte (server/live.ts). */
export interface SchoolLive {
  at: string;
  /** so viele Minuten zählt eine Sicherung bzw. fertige Runde noch als „gerade“ */
  minutes: number;
  /** heute (JJJJ-MM-TT, Ortszeit) */
  today: string;
  /** Schüler:innen, die gerade üben (laufende Runde), ganze Schule, jede:r einmal */
  practicing: number;
  /** eben fertig (online), ohne die, die gerade üben */
  online: number;
  /** nur Klassen, in denen gerade jemand übt oder eben fertig wurde */
  classes: { classId: string; practicing: number; online: number }[];
  /** 24 Stunden bis zur laufenden, älteste zuerst */
  hours: SchoolHourBar[];
}
