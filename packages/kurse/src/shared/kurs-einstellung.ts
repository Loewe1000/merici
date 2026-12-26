// Einstellungen, die ein Kurs anmeldet (KinderKurs.einstellungen, CourseCatalog.settings): Die Lehrkraft legt je Klasse einen Wert
// fest (Tabelle course_settings, server/course-settings.ts). Ohne Festlegung wählt das Kind selbst, gespeichert ist dann nichts.
export interface KursEinstellung {
  /** steht in der Datenbank: nie ändern */
  id: string;
  titel: string;
  werte: readonly { id: string; titel: string; /** kurzes Beispiel, Brüche als „4/3“ oder „1 1/3“ */ beispiel?: string }[];
}
/** Festgelegte Werte: Kurs-id → Einstellung → Wert */
export type KursWerte = Record<string, Record<string, string>>;
