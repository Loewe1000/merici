// „Frei üben“ je Klasse: Was Kinder ohne Zuweisung unter „Frei üben“ sehen und starten dürfen (Mathe, Physik).
// Einstellung der Klasse (Spalte classes.free_practice, JSON; NULL = nicht eingestellt = alle Jahrgänge):
//   „alle“        alle Jahrgänge (Standard, wie bisher)
//   „bis-eigener“ eigener und frühere Jahrgänge
//   „fruehere“    frühere Jahrgänge und ausgewählte Kapitel des eigenen Jahrgangs
// Der eigene Jahrgang ist der wirksame Jahrgang der Klasse (von Hand vor automatisch); er wandert beim Schuljahreswechsel
// mit. Jahrgang 12 und 13 teilen ein Buch (bookGradeOf). Kinder in mehreren Klassen: Es zählen nur Klassen mit einer
// Einstellung, die großzügigste gewinnt (Vereinigung); ohne eingestellte Klasse ist alles frei.
// Zugewiesenes (Hausaufgaben, Pläne, Serien, „Zum Üben“) bleibt immer erreichbar, das prüft der Server getrennt.
// Rein rechnerisch, läuft in Browser und Server.
import { bookGradeOf, gradeLabel } from "./grades";

export type FreiModus = "alle" | "bis-eigener" | "fruehere";

export interface FreiEinstellung {
  modus: FreiModus;
  /** nur bei „fruehere“: Kapitelschlüssel des eigenen Jahrgangs („Jahrgang-Kapitelnummer“, z. B. „6-3“) */
  kapitel?: string[];
  /**
   * „Knobeln und Spielen“ (Mathe): Kapitel, deren Abschnitt die Lehrkraft freigeschaltet hat (Kapitelschlüssel beliebiger
   * Bücher), in jedem Modus. Fehlt = nichts frei. Zugewiesenes bleibt wie immer erreichbar.
   */
  knobeln?: string[];
}

/** Wirksame Regel für ein Kind (am User-Objekt); fehlt sie, ist alles frei */
export interface FreiRegel {
  /** ganz freie Bücher (Buchjahrgang, 12 = 12/13) */
  buecher: number[];
  /** zusätzlich freie Kapitel („Jahrgang-Kapitelnummer“) */
  kapitel: string[];
}

export const FREI_MODI: readonly FreiModus[] = ["alle", "bis-eigener", "fruehere"];
export const FREI_KAPITEL_MAX = 60;
export const KNOBEL_KAPITEL_MAX = 150;

/** Kapitelschlüssel wie im Lernstand: „Jahrgang des Buchs-Kapitelnummer“ */
export const freiKapitelKey = (grade: number, chapterNumber: string): string => `${grade}-${chapterNumber}`;

/** Gespeicherten Wert lesen (kaputt oder unbekannt = nicht eingestellt) */
export function parseFreiEinstellung(raw: string | null | undefined): FreiEinstellung | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as unknown;
    return normalizeFreiEinstellung(value);
  } catch { return null; }
}

/** Eingabe prüfen und vereinheitlichen; null = ungültig */
export function normalizeFreiEinstellung(value: unknown): FreiEinstellung | null {
  if (!value || typeof value !== "object") return null;
  const { modus, kapitel } = value as { modus?: unknown; kapitel?: unknown };
  if (typeof modus !== "string" || !(FREI_MODI as readonly string[]).includes(modus)) return null;
  const { knobeln } = value as { knobeln?: unknown };
  if (knobeln !== undefined && !istSchluesselListe(knobeln, KNOBEL_KAPITEL_MAX)) return null;
  const extra = Array.isArray(knobeln) && knobeln.length ? { knobeln: [...new Set(knobeln as string[])].sort() } : {};
  if (modus !== "fruehere") return { modus: modus as FreiModus, ...extra };
  if (kapitel !== undefined && !istSchluesselListe(kapitel, FREI_KAPITEL_MAX)) return null;
  return { modus: "fruehere", kapitel: [...new Set((kapitel as string[] | undefined) ?? [])].sort(), ...extra };
}

const istSchluesselListe = (v: unknown, max: number) => Array.isArray(v) && v.length <= max && v.every((k) => typeof k === "string" && k.length > 0 && k.length <= 40);

/** Knobeln und Spielen: Kapitel (Schlüssel) eines Kindes, über alle Klassen vereinigt */
export function vereinigeKnobelKapitel(einstellungen: readonly (FreiEinstellung | null)[]): string[] {
  return [...new Set(einstellungen.flatMap((e) => e?.knobeln ?? []))].sort();
}

/** Ist „Knobeln und Spielen“ eines Kapitels frei? `liste` undefined = Lehrkraft (alles frei) */
export function knobelnFrei(liste: readonly string[] | null | undefined, grade: number, chapterNumber: string): boolean {
  if (!liste) return true;
  const book = bookGradeOf(grade) ?? grade;
  return liste.includes(freiKapitelKey(book, chapterNumber));
}

/**
 * Regel einer Klasse. `classGrade` = wirksamer Jahrgang der Klasse, `bookGrades` = Jahrgänge der vorhandenen Bücher.
 * null = alles frei (nicht eingestellt, „alle“ oder Klasse ohne Jahrgang).
 * „bis-eigener“ ist nie leer: Gibt es kein Buch bis zum eigenen Jahrgang, ist das erste Buch frei.
 */
export function freiRegelDerKlasse(einstellung: FreiEinstellung | null, classGrade: number | null, bookGrades: readonly number[]): FreiRegel | null {
  if (!einstellung || einstellung.modus === "alle") return null;
  const own = bookGradeOf(classGrade);
  if (own == null) return null;
  const books = [...new Set(bookGrades)].sort((a, b) => a - b);
  if (einstellung.modus === "bis-eigener") {
    const upTo = books.filter((g) => g <= own);
    return { buecher: upTo.length ? upTo : books.slice(0, 1), kapitel: [] };
  }
  // „früher“ heißt: Bücher vor dem eigenen Buch (Physik: Klasse 8 bis 10 lernen mit Physik 7, das ist ihr eigenes Buch)
  const ownBook = eigenesBuch(classGrade, books);
  if (ownBook == null) return { buecher: [], kapitel: [] };
  const prefix = `${ownBook}-`;
  return { buecher: books.filter((g) => g < ownBook), kapitel: (einstellung.kapitel ?? []).filter((k) => k.startsWith(prefix)) };
}

/** Buch, mit dem eine Klasse lernt: das letzte Buch bis zu ihrem Jahrgang (13 → 12/13; Physik 9 → Physik 7); null = keins */
export function eigenesBuch(classGrade: number | null, bookGrades: readonly number[]): number | null {
  const own = bookGradeOf(classGrade);
  if (own == null) return null;
  const upTo = bookGrades.filter((g) => g <= own);
  return upTo.length ? Math.max(...upTo) : null;
}

/** Mehrere Klassen: Vereinigung; eine Klasse mit „alles frei“ (null) macht alles frei. Leere Liste = keine Einstellung. */
export function vereinigeFreiRegeln(regeln: readonly (FreiRegel | null)[]): FreiRegel | null {
  if (!regeln.length || regeln.some((r) => r === null)) return null;
  const buecher = [...new Set(regeln.flatMap((r) => r!.buecher))].sort((a, b) => a - b);
  const kapitel = [...new Set(regeln.flatMap((r) => r!.kapitel))].sort();
  return { buecher, kapitel };
}

/** Darf eine Übung (Buchjahrgang, Kapitelnummer) frei geübt werden? Ohne Regel immer. */
export function freiErlaubt(regel: FreiRegel | null | undefined, grade: number, chapterNumber: string): boolean {
  if (!regel) return true;
  const book = bookGradeOf(grade) ?? grade;
  return regel.buecher.includes(book) || regel.kapitel.includes(freiKapitelKey(book, chapterNumber));
}

/** Ist ein Buch ganz oder teilweise frei? */
export function freiBuchSichtbar(regel: FreiRegel | null | undefined, grade: number): boolean {
  if (!regel) return true;
  const book = bookGradeOf(grade) ?? grade;
  return regel.buecher.includes(book) || regel.kapitel.some((k) => k.startsWith(`${book}-`));
}

/** „Klasse 5 und 6“, „Klasse 5, 6 und 7“ */
function klassenText(grades: readonly number[]): string {
  const labels = grades.map(gradeLabel);
  return labels.length <= 1 ? `Klasse ${labels[0] ?? ""}` : `Klasse ${labels.slice(0, -1).join(", ")} und ${labels[labels.length - 1]}`;
}

/** Ein Satz für die Lehrkraft, was die Kinder sehen; `kapitelNamen` übersetzt Schlüssel in „Kapitel 3“ o. ä. */
export function freiZusammenfassung(regel: FreiRegel | null, kapitelNamen: (key: string) => string = (key) => `Kapitel ${key.split("-").slice(1).join("-")}`): string {
  if (!regel) return "Kinder sehen alle Jahrgänge.";
  const parts: string[] = [];
  if (regel.buecher.length) parts.push(klassenText(regel.buecher));
  if (regel.kapitel.length) {
    const grade = Number(regel.kapitel[0]!.split("-")[0]);
    const names = regel.kapitel.map(kapitelNamen);
    parts.push(`aus Klasse ${gradeLabel(grade)} ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} und ${names[names.length - 1]}`}`);
  }
  if (!parts.length) return "Unter „Frei üben“ ist gerade nichts frei.";
  return `Kinder sehen ${parts.join(", dazu ")}.`;
}
