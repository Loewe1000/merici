// Jahrgang ↔ Katalog. Jahrgang 12 und 13 (Qualifikationsphase) bilden EINEN Katalog („Jahrgang 12/13“, Buch mit grade 12).
// Die Klasse behält ihren Wert (12 oder 13); nur beim Vergleich mit dem Katalog wird abgebildet.

/** Jahrgang des Katalogs (Buchs), den eine Klasse dieses Jahrgangs zeigt: 13 → 12, sonst unverändert */
export const bookGradeOf = (grade: number | null | undefined): number | null => (grade == null ? null : grade === 13 ? 12 : grade);

/** Gehört der Jahrgang zur Qualifikationsphase (12/13)? Nur dort gibt es Kursniveau (gA/eA). */
export const hasNiveau = (grade: number | null | undefined): boolean => bookGradeOf(grade) === 12;

/** Anzeigename des Jahrgangs: „12/13“ für den gemeinsamen Katalog, sonst die Zahl */
export const gradeLabel = (grade: number): string => (grade === 12 || grade === 13 ? "12/13" : String(grade));
