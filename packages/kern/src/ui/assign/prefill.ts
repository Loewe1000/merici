// Aus einer Auswahl im Katalog Trainingsplan-Einträge machen (Sammelleiste „Zu Trainingsplan hinzufügen“): je Kapitel
// eine Überschrift; ein ganz gewählter Abschnitt wird EIN Eintrag (Aufgaben gemischt), sonst je Übung ein Eintrag.
// (Aufgabenserien aus der Auswahl stellt der Serien-Editor zusammen, siehe editor/seriesModel.ts.)
import { locateBlock } from "@app/src/content";
import type { SheetSection } from "@app/src/shared/api-types";
import { inBookOrder, readySectionIds, sectionName } from "@app/src/ui/assign/catalog";

export function planSectionsFromBlocks(ids: readonly string[], perSection = 40, mixSections = true): SheetSection[] {
  const chosen = new Set(ids);
  const sections: SheetSection[] = [];
  const doneSections = new Set<string>();
  for (const id of inBookOrder(ids)) {
    const location = locateBlock(id);
    if (!location) continue;
    const title = `Kapitel ${location.chapter.number}: ${location.chapter.title}`;
    let section = sections.at(-1);
    if (!section || section.title !== title || section.items.length >= perSection) {
      section = { title, items: [] };
      sections.push(section);
    }
    const sectionIds = readySectionIds(location.section);
    if (mixSections && sectionIds.length > 1 && sectionIds.every((other) => chosen.has(other))) {
      if (doneSections.has(location.section.id)) continue;
      doneSections.add(location.section.id);
      section.items.push({ text: sectionName(location.section), blockIds: sectionIds, mix: true });
      continue;
    }
    section.items.push({ text: location.block.title, blockIds: [id] });
  }
  return sections;
}
