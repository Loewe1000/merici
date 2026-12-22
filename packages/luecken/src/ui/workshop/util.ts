// Gemeinsame Kleinigkeiten der Werkstatt-Oberfläche: Status-Texte, Ort im Katalog, Beispiel-Vorlage zum Start.
import { books } from "@app/src/content";
import { type Book, type Chapter, type Section } from "../../content/types";
import type { WorkshopTemplate } from "../../content/workshop/template";
import type { WorkshopStatus } from "@app/src/shared/api-types";
import prozentwert from "../../content/workshop/examples/prozentwert.json";
import energie from "../../content/workshop/examples/energie.json";
import { profil } from "@schule/kern/src/shared/profil";

export const STATUS_LABEL: Record<WorkshopStatus, string> = {
  draft: "Entwurf",
  submitted: "Zur Freigabe eingereicht",
  published: "Freigegeben",
  archived: "Zurückgezogen",
};

export interface SectionPlace { book: Book; chapter: Chapter; section: Section }

/** Abschnitt im Katalog zu einer Section-ID */
export function findSection(sectionId: string | null | undefined): SectionPlace | null {
  if (!sectionId) return null;
  for (const book of books) for (const chapter of book.chapters) for (const section of chapter.sections) if (section.id === sectionId) return { book, chapter, section };
  return null;
}

/** Katalogtitel enthalten teils „ – “ („Natürliche Zahlen – große Zahlen“): Anzeige mit Komma wie im Lernstand */
const titleText = (title: string) => title.replace(/\s[–—]\s/g, ", ");
export const sectionName = (section: Section) => (section.number ? `${section.number} ${titleText(section.title)}` : titleText(section.title));
export const chapterName = (chapter: Chapter) => (chapter.number ? `${chapter.number} ${titleText(chapter.title)}` : titleText(chapter.title));
export const bookName = (book: Book) => (book.grade ? `Klasse ${book.grade === 12 ? "12/13" : book.grade}` : book.title);

/** „Klasse 6 · Kapitel 3 Prozente · 3.2 Prozentwert“ */
export function placeText(sectionId: string | null | undefined): string {
  const place = findSection(sectionId);
  if (!place) return sectionId ? `Abschnitt ${sectionId}` : "kein Platz im Katalog";
  return `${bookName(place.book)} · ${chapterName(place.chapter)} · ${sectionName(place.section)}`;
}

/** Texte zum Beispiel der Werkstatt (Profil der App; ohne Eintrag das Mathe-Beispiel „Prozentwerte“) */
export const exampleTexts = {
  name: profil.werkstatt?.beispielName ?? "Prozentwerte",
  title: profil.werkstatt?.titel ?? "Prozentwerte im Alltag berechnen",
  description: profil.werkstatt?.beschreibung ?? "Aus Grundwert und Prozentsatz den Prozentwert berechnen.",
  search: profil.werkstatt?.suche ?? "Baumdiagramm oder Prozent",
};

/** Beispielübung der Werkstatt (Profil: „Prozentwerte“, src/content/workshop/FORMAT.md, oder „Energie eines Geräts“) mit eigenem Titel */
export function exampleTemplate(title: string): WorkshopTemplate {
  const copy = JSON.parse(JSON.stringify(profil.werkstatt?.vorlage === "energie" ? energie : prozentwert)) as WorkshopTemplate;
  if (title.trim()) copy.title = title.trim();
  return copy;
}

/** Zeitpunkt für Listen: „heute 14:05“ / „03.10.“ */
export function whenText(iso: string): string {
  const date = new Date(iso.includes("T") || iso.includes("Z") ? iso : iso.replace(" ", "T") + "Z");
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const time = date.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  if (date.toDateString() === now.toDateString()) return `heute ${time}`;
  return date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) });
}

/** „Version 3“ · bei neuerer Fassung als der freigegebenen „Version 3 (Entwurf) – freigegeben ist Version 2“ */
export function versionText(item: { version: number; publishedVersion: number | null; status: WorkshopStatus }): string {
  if (item.publishedVersion === null || item.publishedVersion === item.version) return `Version ${item.version}`;
  const state = item.status === "submitted" ? "eingereicht" : "Entwurf";
  return `Version ${item.version} (${state}), freigegeben ist Version ${item.publishedVersion}`;
}

const words = (text: string) => text.toLowerCase().replace(/[^a-zäöüß0-9 ]+/g, " ").split(/\s+/).filter((word) => word.length > 2);

/** Titel im Abschnitt, die dem gewählten Titel sehr ähneln (gleiche Wörter) – gegen doppelte Übungen */
export function similarTitles(title: string, sectionId: string | null, extra: readonly string[] = []): string[] {
  const mine = new Set(words(title));
  const place = findSection(sectionId);
  if (!place) return [];
  const titles = [...place.section.blocks.map((block) => block.title), ...extra];
  // genau derselbe Titel (auch einzelnes Wort) fällt immer auf
  const same = (other: string) => other.trim().toLowerCase() === title.trim().toLowerCase() && title.trim().length > 0;
  if (mine.size < 2) return [...new Set(titles)].filter(same).slice(0, 3);
  return [...new Set(titles)].filter((other) => {
    if (same(other)) return true;
    const theirs = new Set(words(other));
    if (!theirs.size) return false;
    let common = 0;
    for (const word of mine) if (theirs.has(word)) common += 1;
    return common / Math.min(mine.size, theirs.size) >= 0.75 && common / Math.max(mine.size, theirs.size) >= 0.5;
  }).slice(0, 3);
}
