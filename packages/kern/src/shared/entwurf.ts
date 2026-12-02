// Entwürfe: Kapitel und Übungen, die im Code mit `entwurf: true` stehen, sind erst nach der Veröffentlichung für alle da
// (Mathe, Physik, Informatik). Dazu Kurse und Kurskapitel des Kurs-Pakets (packages/kurse): Der Katalog der App nennt, welche
// davon Entwurf sind. Dieser Teil ist reine Logik und Verträge, ohne Datenbank und ohne Oberfläche; Server und Browser
// benutzen dieselbe Regel.
//
// Regel „wirksam Entwurf“:
// - Kapitel: `entwurf` im Code und nicht veröffentlicht.
// - Übung: ihr Kapitel ist wirksam Entwurf ODER (`entwurf` an der Übung und nicht veröffentlicht).
// - Kurs-Level: sein Kurs ist Entwurf und nicht veröffentlicht ODER sein Kurskapitel ist Entwurf und nicht veröffentlicht.
// Ohne `entwurf` im Code ändert sich nichts. Die Liste der Veröffentlichten liegt in der Datenbank (Tabelle content_published)
// und kommt öffentlich über GET /api/content/published (kleine Liste ohne Geheimnisse).

export type EntwurfKind = "chapter" | "block" | "course" | "courseChapter";
export const ENTWURF_KINDS: readonly EntwurfKind[] = ["chapter", "block", "course", "courseChapter"];
export const isEntwurfKind = (value: unknown): value is EntwurfKind => (ENTWURF_KINDS as readonly unknown[]).includes(value);

/** Adresse der öffentlichen Liste (für alle, auch ohne Anmeldung) */
export const PUBLISHED_API_PATH = "/api/content/published";

/** Antwort von GET /api/content/published (Kurse und Kurskapitel fehlen bei älteren Servern) */
export interface PublishedList { chapters: string[]; blocks: string[]; courses?: string[]; courseChapters?: string[] }

export interface PublishedSet {
  chapters: ReadonlySet<string>;
  blocks: ReadonlySet<string>;
  courses: ReadonlySet<string>;
  courseChapters: ReadonlySet<string>;
}
/** Nichts veröffentlicht (Standard, solange die Liste fehlt: Entwürfe bleiben verborgen) */
export const NO_PUBLISHED: PublishedSet = { chapters: new Set(), blocks: new Set(), courses: new Set(), courseChapters: new Set() };

const idsOf = (value: unknown): Set<string> => new Set(Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []);
export const publishedSetOf = (list: Partial<PublishedList> | null | undefined): PublishedSet => ({
  chapters: idsOf(list?.chapters),
  blocks: idsOf(list?.blocks),
  courses: idsOf(list?.courses),
  courseChapters: idsOf(list?.courseChapters),
});
/** Liste fürs Netz; Kurse und Kurskapitel nur, wenn es welche gibt (Antwort wie bisher bei Apps ohne Kurs-Entwürfe) */
export const publishedListOf = (set: PublishedSet): PublishedList => ({
  chapters: [...set.chapters].sort(),
  blocks: [...set.blocks].sort(),
  ...(set.courses.size ? { courses: [...set.courses].sort() } : {}),
  ...(set.courseChapters.size ? { courseChapters: [...set.courseChapters].sort() } : {}),
});
/** Die Menge der Veröffentlichten zu einer Art */
export const publishedOfKind = (set: PublishedSet, kind: EntwurfKind): ReadonlySet<string> =>
  kind === "chapter" ? set.chapters : kind === "block" ? set.blocks : kind === "course" ? set.courses : set.courseChapters;
/** Gleiche Listen? (alle vier Arten) */
export const samePublished = (a: PublishedSet, b: PublishedSet): boolean =>
  ENTWURF_KINDS.every((kind) => {
    const x = publishedOfKind(a, kind);
    const y = publishedOfKind(b, kind);
    return x.size === y.size && [...x].every((id) => y.has(id));
  });

// ---------------------------------------------------------------------------
// Kurse (packages/kurse): Kurs und Kurskapitel als Entwurf. Welche es sind, sagt der Katalog der App (im Code).

export interface CourseDraftFlags {
  /** Kurs-IDs, die im Code Entwurf sind (z. B. „haus“) */
  courses?: ReadonlySet<string>;
  /** Kurskapitel-IDs, die im Code Entwurf sind */
  chapters?: ReadonlySet<string>;
}
export const isDraftCourse = (flags: CourseDraftFlags | undefined, courseId: string, published: PublishedSet): boolean =>
  !!flags?.courses?.has(courseId) && !published.courses.has(courseId);
export const isDraftCourseChapter = (flags: CourseDraftFlags | undefined, chapterId: string | undefined, published: PublishedSet): boolean =>
  !!chapterId && !!flags?.chapters?.has(chapterId) && !published.courseChapters.has(chapterId);
/** Kurs-Level im Entwurf? (sein Kurs oder sein Kurskapitel) */
export const isDraftCourseLevel = (flags: CourseDraftFlags | undefined, level: { courseId: string; chapterId?: string }, published: PublishedSet): boolean =>
  isDraftCourse(flags, level.courseId, published) || isDraftCourseChapter(flags, level.chapterId, published);

/** Was die Regel von einem Kapitel braucht (die Kapitel-ID; fehlt sie, gilt die Nummer) */
export interface DraftChapterLike { id?: string; number?: string; entwurf?: boolean }
export interface DraftBlockLike { id: string; entwurf?: boolean }
export const chapterKey = (chapter: DraftChapterLike): string => chapter.id ?? chapter.number ?? "";

/** Kapitel im Entwurf (im Code markiert und noch nicht veröffentlicht)? */
export const isDraftChapter = (chapter: DraftChapterLike, published: PublishedSet): boolean =>
  chapter.entwurf === true && !published.chapters.has(chapterKey(chapter));

/** Übung im Entwurf? Ein Entwurfs-Kapitel zieht alle seine Übungen mit. */
export const isDraftBlock = (chapter: DraftChapterLike, block: DraftBlockLike, published: PublishedSet): boolean =>
  isDraftChapter(chapter, published) || (block.entwurf === true && !published.blocks.has(block.id));

// ---------------------------------------------------------------------------
// Wer Entwürfe sehen und testen darf: Admins und Lehrkräfte mit dem Recht „review“ (Aufgaben prüfen)

export const canSeeDraftsOf = (user: { role?: string; isAdmin?: boolean; rights?: readonly string[] } | null | undefined): boolean =>
  !!user && user.role === "teacher" && (user.isAdmin === true || user.rights?.includes("review") === true);

// ---------------------------------------------------------------------------
// Prüfstand (aus der Prüfung der Aufgaben): Stufen einer oder mehrerer Übungen

export interface Pruefstand {
  /** Stufen insgesamt (Übung × Stufe, nur Übungen mit Aufgaben) */
  total: number;
  geprueft: number;
  problem: number;
  /** seit der Prüfung geändert */
  geaendert: number;
}

/** „7 von 9 Stufen geprüft, 1 Problem“ (ohne Prüfstand, z. B. in Apps ohne Prüfung: leer) */
export function pruefstandText(stand: Pruefstand | undefined): string {
  if (!stand) return "";
  if (stand.total === 0) return "noch keine Aufgaben";
  const parts = [`${stand.geprueft} von ${stand.total} ${stand.total === 1 ? "Stufe" : "Stufen"} geprüft`];
  if (stand.problem > 0) parts.push(`${stand.problem} ${stand.problem === 1 ? "Problem" : "Probleme"}`);
  if (stand.geaendert > 0) parts.push(`${stand.geaendert} geändert`);
  return parts.join(", ");
}

// ---------------------------------------------------------------------------
// Verträge der Verwaltung

/** Eine Zeile der Entwurfsliste: Kapitel, Übung, Kurs oder Kurskapitel, im Code als Entwurf markiert (bei Kursen: `chapter` leer, `chapterTitle` = Kurs) */
export interface EntwurfEintrag {
  kind: EntwurfKind;
  id: string;
  title: string;
  /** Jahrgang des Buchs */
  grade: number | null;
  /** Nummer des Kapitels (bei Übungen: das Kapitel, zu dem sie gehört) */
  chapter: string;
  chapterId: string;
  chapterTitle: string;
  /** Unterkapitel einer Übung mit Nummer und Titel, z. B. „1.13 Strichcodes und QR-Codes“ (fehlt bei Kapiteln, Kursen und älteren Servern) */
  section?: string;
  /** bereits veröffentlicht (dann nur noch „Zurückziehen“)? */
  published: boolean;
  /** die Übung gehört zu einem Kapitel, das selbst noch Entwurf ist: sie erscheint erst mit dem Kapitel */
  inDraftChapter: boolean;
  /** Zahl der Übungen mit Aufgaben (bei Kapiteln) */
  blocks: number;
  /** Prüfstand (nur Apps mit Prüfung der Aufgaben, sonst fehlt er) */
  pruefstand?: Pruefstand;
}

/** Antwort GET /api/admin/content/drafts (Admins und Lehrkräfte mit Recht „Aufgaben prüfen“) */
export interface EntwurfListe {
  /** darf die Person veröffentlichen und zurückziehen (nur Admins)? */
  canPublish: boolean;
  entries: EntwurfEintrag[];
}

/** Anfrage POST /api/admin/content/publish und /unpublish */
export interface EntwurfRequest { kind: EntwurfKind; id: string }

/** Antwort der beiden: die neue Liste der Veröffentlichten */
export interface EntwurfResult { ok: true; published: PublishedList }

// ---------------------------------------------------------------------------
// Weichen für die Oberfläche (reine Funktionen; der Browser-Zustand steht in content/entwurf.ts)

/** „übbar“ für Kinder, Zuweisen, Pläne, Serien, Challenges …: Entwürfe nie, auch nicht für Berechtigte */
export const isReadyWith = (hasGenerator: boolean, draft: boolean): boolean => hasGenerator && !draft;

/** „ansehen und testen“ (Übung öffnen, Runde als Lehrkraft): Entwürfe nur für Berechtigte */
export const isViewableWith = (hasGenerator: boolean, draft: boolean, canSee: boolean): boolean => hasGenerator && (!draft || canSee);

/**
 * Entwürfe in Listen zeigen (Kapitel-Kacheln, Kapitelseite)? Nur Berechtigte in der Lehrkraft-Ansicht; in der Kindersicht der
 * Lehrkraft (Rolle „student“) sieht alles aus wie bei einem Kind.
 */
export const showsDrafts = (canSee: boolean, asTeacher: boolean): boolean => canSee && asTeacher;
