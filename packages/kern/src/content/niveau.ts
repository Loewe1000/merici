// Anforderungsniveau (Qualifikationsphase, Jahrgang 12/13): gA = grundlegend, eA = erhöht. Für alle Fächer gleich (Schritt 7, Ziel B).
// Die Kataloge der Apps kennzeichnen Kapitel, Abschnitte und Übungen mit `level: "eA"`; ohne Kennzeichen gilt ein Inhalt für beide Niveaus.

/** Anforderungsniveau eines Kurses */
export type Niveau = "gA" | "eA";
/** Kennzeichnung im Katalog: fehlt = gA und eA, "eA" = nur erhöhtes Anforderungsniveau */
export type ContentLevel = "eA";

/** Ist der Block nur im erhöhten Niveau (eA)? Kapitel → Abschnitt → Block erben. */
export const isEaOnly = (
  chapter: { level?: ContentLevel },
  section: { level?: ContentLevel },
  block: { level?: ContentLevel },
): boolean => chapter.level === "eA" || section.level === "eA" || block.level === "eA";

/**
 * Gehört ein Inhalt zum Kurs mit diesem Niveau? Nur "gA" blendet eA-Inhalte aus.
 * null/undefined (Jahrgang ohne Niveau oder Klasse ohne Einstellung) sieht alles – EINE Stelle für diese Regel
 * (vorläufige Entscheidung, hier änderbar).
 */
export const inNiveau = (eaOnly: boolean, niveau: Niveau | null | undefined): boolean => niveau !== "gA" || !eaOnly;
