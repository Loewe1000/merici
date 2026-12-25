// Datenmodell des Plan-Editors: eine flache Gliederung aus Überschriften, Hinweisen und Einträgen. Gespeichert wird
// sie als Abschnitte (Überschrift → Zeilen); Zeilen vor der ersten Überschrift stehen in einem Abschnitt ohne Titel.
import { isReady, locateBlock, type Level } from "@app/src/content";
import {
  entryRules, LEGACY_PLAN_RULES, PLAN_DEFAULTS,
  type EntryRules, type NewPracticeSheet, type PracticeSheet, type SheetItem, type SheetSection,
} from "@app/src/shared/api-types";
import { plural, readyChapterIds, readySectionIds } from "@app/src/ui/assign/catalog";
import { rowKey } from "./ui";

export type PlanRow =
  | { key: string; kind: "head"; text: string }
  | { key: string; kind: "note"; text: string }
  | { key: string; kind: "entry"; item: SheetItem };

export interface PlanDraft {
  /** "" = noch ohne Titel (der Editor bietet einen Vorschlag aus Überschriften/Einträgen an) */
  title: string;
  subtitle: string;
  intro: string;
  rules: EntryRules;
  /** ältere Pläne ohne Vorgabe: erst gespeichert, wenn die Lehrkraft sie ändert (sonst bleibt alles wie bisher) */
  rulesSaved: boolean;
  rows: PlanRow[];
  slug: string;
  published: boolean;
}

export const LIMITS = { sections: 30, items: 40, blocks: 6, mixBlocks: 80 };

export function fromSections(sections: readonly SheetSection[]): PlanRow[] {
  const rows: PlanRow[] = [];
  for (const section of sections) {
    if (section.title) rows.push({ key: rowKey(), kind: "head", text: section.title });
    for (const item of section.items) {
      if (item.kind === "note") rows.push({ key: rowKey(), kind: "note", text: item.text });
      else rows.push({ key: rowKey(), kind: "entry", item: { ...item } });
    }
  }
  return rows;
}

export function toSections(rows: readonly PlanRow[]): SheetSection[] {
  const sections: SheetSection[] = [];
  let current: SheetSection | null = null;
  for (const row of rows) {
    if (row.kind === "head") {
      current = { title: row.text.trim(), items: [] };
      sections.push(current);
      continue;
    }
    if (!current) { current = { title: "", items: [] }; sections.push(current); }
    if (row.kind === "note") {
      if (row.text.trim()) current.items.push({ kind: "note", text: row.text.trim(), blockIds: [] });
      continue;
    }
    const { worksheetTitle: _t, worksheetCount: _c, worksheetBlocks: _b, kursInfo: _k, ...item } = row.item;
    const out: SheetItem = { ...item, text: item.text.trim() || (row.item.worksheetTitle ?? "Eintrag") };
    if (out.worksheetId) out.blockIds = [];
    if (!out.note?.trim()) delete out.note;
    current.items.push(out);
  }
  // leere Überschriften ohne Titel weg
  return sections.filter((section) => section.title || section.items.length);
}

export const fromSheet = (sheet: Pick<PracticeSheet, "title" | "subtitle" | "intro" | "rules" | "sections" | "slug" | "published">): PlanDraft => ({
  title: sheet.title,
  subtitle: sheet.subtitle ?? "",
  intro: sheet.intro ?? "",
  // ältere Pläne: so, wie sie bisher galten (Anzahl vorgegeben, Kind wählt die Stufe)
  rules: sheet.rules ?? LEGACY_PLAN_RULES,
  rulesSaved: !!sheet.rules,
  rows: fromSections(sheet.sections),
  slug: sheet.slug,
  published: sheet.published,
});

export function toSheet(draft: PlanDraft): NewPracticeSheet {
  const sheet: NewPracticeSheet = {
    slug: draft.slug.trim(),
    title: draft.title.trim(),
    sections: toSections(draft.rows),
    published: draft.published,
  };
  if (draft.rulesSaved) sheet.rules = draft.rules;
  if (draft.subtitle.trim()) sheet.subtitle = draft.subtitle.trim();
  if (draft.intro.trim()) sheet.intro = draft.intro.trim();
  return sheet;
}

export const emptyPlan = (slug: string): PlanDraft => ({
  title: "", subtitle: "", intro: "", rules: PLAN_DEFAULTS, rulesSaved: true, rows: [], slug, published: false,
});

/** Regeln eines Eintrags (mit Vorgabe) */
export const rulesOf = (draft: Pick<PlanDraft, "rules">, item: SheetItem) => entryRules({ rules: draft.rules }, item);

/** Eintrag, dessen Übungen es gerade nicht gibt (zurückgezogene Werkstatt-Übung) */
export const entryGone = (item: SheetItem): boolean => !item.worksheetId && !item.kurs && item.blockIds.length > 0 && !item.blockIds.some(isReady);

/** Gemischter Eintrag, bei dem nur ein Teil der Übungen fehlt (zurückgezogen): die Schüler:innen üben mit dem Rest */
export const entryPartlyGone = (item: SheetItem): boolean => !item.worksheetId && item.blockIds.some(isReady) && item.blockIds.some((id) => !isReady(id));

/** Kurs-Eintrag, dessen Ziel es nicht (mehr) gibt */
export const kursGone = (item: SheetItem): boolean => !!item.kurs && !item.kursInfo;

/** „ganzer Kurs · 14 Level“, „Kapitel aus dem Kurs Fahrbahn · 5 Level“, „Level aus dem Kurs Fahrbahn“ */
export function kursMeta({ kurs, kursInfo }: Pick<SheetItem, "kurs" | "kursInfo">): string {
  if (!kurs || !kursInfo) return "Kurs gerade nicht verfügbar";
  if (kurs.art === "level") return `Level aus dem Kurs ${kursInfo.kursTitel}`;
  return `${kurs.art === "kurs" ? "ganzer Kurs" : `Kapitel aus dem Kurs ${kursInfo.kursTitel}`} · ${kursInfo.levelIds.length} Level`;
}

/** Unterzeile eines Eintrags: „Abschnitt 1.3 · Runden“, „ganzer Abschnitt, gemischt · 6 Übungen“, „Aufgabenserie · 6 Aufgaben“ */
export function entryMeta(item: SheetItem): string {
  if (item.kurs) return kursMeta(item);
  if (item.worksheetId) return `Aufgabenserie · ${plural(item.worksheetCount ?? 0, "Aufgabe", "Aufgaben")}`;
  const ids = item.blockIds.filter(isReady);
  if (item.mix && ids.length > 1) {
    const where = locateBlock(ids[0]);
    const same = (list: string[]) => list.length === ids.length && list.every((id) => ids.includes(id));
    if (where && same(readyChapterIds(where.chapter))) return `ganzes Kapitel, gemischt · ${plural(ids.length, "Übung", "Übungen")}`;
    if (where && same(readySectionIds(where.section))) return `ganzer Abschnitt, gemischt · ${plural(ids.length, "Übung", "Übungen")}`;
    return `gemischt · ${plural(ids.length, "Übung", "Übungen")}`;
  }
  if (ids.length === 1) {
    const where = locateBlock(ids[0]);
    return where ? `Abschnitt ${where.section.number ? `${where.section.number} · ${where.section.title}` : where.section.title}` : "Übung";
  }
  // Übungen, die es gerade nicht gibt (zurückgezogene Werkstatt-Übung): nicht „ohne Übung“ (der Editor zeigt dafür eine Warnzeile)
  if (!ids.length && item.blockIds.length) return "Übung gerade nicht verfügbar";
  // ältere Einträge: die Schüler:innen sehen je Übung eine Zeile
  return ids.length ? `${plural(ids.length, "Übung", "Übungen")}, je eine Zeile` : "noch ohne Übung";
}

/** Titel aus den Überschriften bzw. Einträgen */
export function autoPlanTitle(rows: readonly PlanRow[]): string {
  const heads = rows.filter((row) => row.kind === "head").map((row) => row.text.trim()).filter(Boolean);
  const entries = rows.flatMap((row) => (row.kind === "entry" ? [row.item.text.trim()] : [])).filter(Boolean);
  const names = heads.length ? heads : entries;
  return names.slice(0, 3).join(", ").slice(0, 110);
}

/** zulässige Anzahlen im Plan */
export const COUNT_CHOICES = [3, 4, 5, 6, 8, 10, 12, 15, 20];

export const startOf = (rules: EntryRules, item: SheetItem): Level => rulesOf({ rules }, item).startLevel;
