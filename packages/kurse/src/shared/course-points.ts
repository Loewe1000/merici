// Challenges und Klasse gegen Klasse für Kurse: Konstanten für Server (server/course-points.ts) und Oberfläche.

/** Punkte für ein erstmals gelöstes Kurs-Level (so viel wie eine Übungsrunde aus 3 Aufgaben der Stufe 2) */
export const COURSE_LEVEL_POINTS = 6;
/** Wert eines erstmals gelösten Kurs-Levels in der Zählart „Aufgaben“ */
export const COURSE_LEVEL_TASKS = 3;
/** Buch-Schlüssel der Kurs-Themen in DuelTopic.book */
export const COURSE_TOPIC_BOOK = "kurse";
/** Kurs-IDs, die keine Kurse sind (die Codierwerkstatt ist ein Übungsformat, siehe Katalog von Nutrotto); sie zählen nicht als Kurs-Level */
export const HIDDEN_COURSE_IDS: ReadonlySet<string> = new Set(["kodier", "werkstatt"]);
