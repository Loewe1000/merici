// Trainingsplan-Editor, linke Spalte: Kurse des gewählten Jahrgangs, aufklappbar bis zum einzelnen Level (gibt es dort keine: alle). „+“ nimmt den ganzen
// Kurs, ein Kapitel oder ein Level als einen Eintrag dazu. Die Suche geht über alle Jahrgänge.
import { useEffect, useMemo, useState, type HTMLAttributes } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { bookGradeOf } from "@schule/kern/src/shared/grades";
import { planEntryKey, type SheetItem } from "@app/src/shared/api-types";
import { teacherCatalog } from "@app/src/ui/course-catalog.app";
import "./plan-kurs-katalog.css";
import { courseTree, type TeacherCatalog, type TreeLevel, type TreeWorld } from "./tree";

/** Eintrag, wie ihn der Editor einfügt */
export type PlanKursPick = SheetItem & Required<Pick<SheetItem, "kurs" | "kursInfo">>;

const eintrag = (world: TreeWorld, art: PlanKursPick["kurs"]["art"], id: string, text: string, levels: readonly TreeLevel[]): PlanKursPick => {
  const pflicht = levels.filter((level) => level.pflicht);
  // die Adresse ergänzt der Server beim Anzeigen
  return { text, blockIds: [], kurs: { art, id }, kursInfo: { titel: text, kursId: world.id, kursTitel: world.title, adresse: "", levelIds: (pflicht.length ? pflicht : levels).map((level) => level.task.id) } };
};

export function PlanKursKatalog({ grade, query, used, onPick, ziehen }: {
  /** Jahrgang der Katalog-Spalte; ohne (Merici Informatik wählt Bücher) alle Kurse */
  grade?: number;
  query: string;
  /** Zeilenschlüssel (planEntryKey) der Kurse, die schon im Plan stehen */
  used?: ReadonlySet<string>;
  onPick: (pick: PlanKursPick) => void;
  ziehen: (pick: PlanKursPick) => HTMLAttributes<HTMLElement>;
}) {
  const [catalog, setCatalog] = useState<TeacherCatalog | null>(null);
  const [auf, setAuf] = useState(false);
  const [offen, setOffen] = useState<ReadonlySet<string>>(() => new Set());
  useEffect(() => { teacherCatalog.load().then(setCatalog).catch(() => setCatalog(null)); }, []);
  const worlds = useMemo(() => {
    if (!catalog) return [];
    const jahrgang = new Map(catalog.groups.map((group) => [group.id, group.grade]));
    return courseTree(catalog).filter((world) => !world.draft).map((world) => ({ world, grade: jahrgang.get(world.group) }));
  }, [catalog]);

  const q = query.trim().toLowerCase();
  const passt = (text: string) => text.toLowerCase().includes(q);
  const imJahrgang = worlds.filter(({ grade: g }) => g === undefined || grade === undefined || bookGradeOf(g) === grade);
  // Jahrgang ohne eigene Kurse: alle zeigen, sonst bliebe unklar, dass es Kurse gibt
  const alle = !!q || !imJahrgang.length;
  const jahrgangVon = new Map(worlds.map(({ world, grade: g }) => [world.id, g]));
  const kurse = (alle ? worlds : imJahrgang).flatMap(({ world }) => {
    if (!q) return [world];
    if (passt(world.title)) return [world];
    // Suche: nur Kapitel und Level mit Treffer
    const chapters = world.chapters.flatMap((chapter) => {
      if (passt(chapter.chapter.title)) return [chapter];
      const levels = chapter.levels.filter((level) => passt(level.task.title));
      return levels.length ? [{ ...chapter, levels }] : [];
    });
    return chapters.length ? [{ ...world, chapters }] : [];
  });
  if (!kurse.length) return null;

  const zeigen = q ? true : auf;
  const umschalten = (id: string) => setOffen((alt) => { const neu = new Set(alt); if (neu.has(id)) neu.delete(id); else neu.add(id); return neu; });
  const istOffen = (id: string, treffer: boolean) => offen.has(id) !== (!!q && treffer);
  const plus = (pick: PlanKursPick) => (
    <button type="button" className="ed-add mini" aria-label={`Als Eintrag hinzufügen: „${pick.text}“`} title="Als Eintrag hinzufügen" onClick={() => onPick(pick)}>
      <Plus size={16} strokeWidth={2.6} aria-hidden="true" />
    </button>
  );
  const zeile = (pick: PlanKursPick, zusatz: string, klapp?: { id: string; offen: boolean }) => {
    const imPlan = used?.has(planEntryKey(pick, null));
    const inhalt = <><span className="ed-cat-title">{pick.text}</span><span className="ed-cat-path ed-cat-nowrap">{[zusatz, pick.kurs.art === "level" ? "" : `${pick.kursInfo.levelIds.length} Level`, imPlan ? "im Plan" : ""].filter(Boolean).join(" · ")}</span></>;
    return (
      <div className={"pkk-zeile" + (imPlan ? " used" : "")} {...ziehen(pick)}>
        {klapp
          ? <button type="button" className="pkk-klapp" aria-expanded={klapp.offen} onClick={() => umschalten(klapp.id)}><ChevronRight size={18} aria-hidden="true" className={"fold-chevron" + (klapp.offen ? " open" : "")} />{inhalt}</button>
          : <span className="pkk-klapp">{inhalt}</span>}
        {plus(pick)}
      </div>
    );
  };
  // Nummern und Umfang immer aus dem ganzen Kurs, auch wenn die Suche nur einen Teil zeigt
  const ganz = new Map(worlds.map(({ world }) => [world.id, world]));

  return (
    <div className="ed-cat-series">
      <button type="button" className="ed-cat-series-head" aria-expanded={zeigen} onClick={() => setAuf(!auf)}>
        <ChevronRight size={18} aria-hidden="true" className={"fold-chevron" + (zeigen ? " open" : "")} />
        <span>Kurse</span>
        <span className="fold-count">{kurse.length}</span>
      </button>
      {zeigen && (
        <ul className="pkk-liste">
          {kurse.map((world) => {
            const voll = ganz.get(world.id)!;
            const kursOffen = istOffen(world.id, !passt(world.title));
            return (
              <li key={world.id}>
                {zeile(eintrag(voll, "kurs", world.id, world.title, voll.chapters.flatMap((chapter) => chapter.levels)), alle && jahrgangVon.get(world.id) !== undefined ? `Jahrgang ${jahrgangVon.get(world.id)}` : "", { id: world.id, offen: kursOffen })}
                {kursOffen && (
                  <ul>
                    {world.chapters.map((chapter) => {
                      const vollesKapitel = voll.chapters.find((c) => c.chapter.id === chapter.chapter.id)!;
                      const kapOffen = istOffen(chapter.chapter.id, chapter.levels.length < vollesKapitel.levels.length);
                      return (
                        <li key={chapter.chapter.id}>
                          {zeile(eintrag(voll, "kapitel", chapter.chapter.id, chapter.chapter.title, vollesKapitel.levels), "", { id: chapter.chapter.id, offen: kapOffen })}
                          {kapOffen && <ul>{chapter.levels.map((level) => <li key={level.task.id}>{zeile(eintrag(voll, "level", level.task.id, level.task.title, [level]), "")}</li>)}</ul>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
