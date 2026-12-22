// Jahrgang ↔ Katalog. Jahrgang 12 und 13 (Qualifikationsphase) bilden EINEN Katalog („Jahrgang 12/13“, Buch mit grade 12).
// Die Klasse behält ihren Wert (12 oder 13); nur beim Vergleich mit dem Katalog wird abgebildet.
// Ausnahme Informatik: eigene Bücher für 12 (Q1) und 13 (Q2). Die App meldet das in ihrer src/profil.app.ts an.

let eigenesBuch13 = false;
/** Fach mit eigenem Buch für Jahrgang 13 (Informatik); einmal beim Laden der profil.app.ts aufrufen */
export const jahrgang13HatEigenesBuch = (ja = true): void => { eigenesBuch13 = ja; };

/** Jahrgang des Katalogs (Buchs), den eine Klasse dieses Jahrgangs zeigt: 13 → 12 (außer mit eigenem Buch), sonst unverändert */
export const bookGradeOf = (grade: number | null | undefined): number | null => (grade == null ? null : grade === 13 && !eigenesBuch13 ? 12 : grade);

/** Gehört der Jahrgang zur Qualifikationsphase (12/13)? Nur dort gibt es Kursniveau (gA/eA). */
export const hasNiveau = (grade: number | null | undefined): boolean => grade === 12 || grade === 13;

/** Anzeigename des Jahrgangs: „12/13“ für den gemeinsamen Katalog, sonst die Zahl */
export const gradeLabel = (grade: number): string => ((grade === 12 || grade === 13) && !eigenesBuch13 ? "12/13" : String(grade));
