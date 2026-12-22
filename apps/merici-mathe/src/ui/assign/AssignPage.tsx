// Lehrkraft-Seite „Aufgaben“ mit drei Reitern: „Kapitel & Übungen“ (erst Kapitel wählen, dann alle Übungen des Kapitels
// als Karten mit echter Beispielaufgabe, gruppiert nach Abschnitten – diese zugeklappt als kompakte Zeilen, aufgeklappt
// gemerkt für die Sitzung; Auswahl per Kästchen bzw. Klick auf die Karte, ganze Abschnitte und Kapitel per Text-Knopf
// Kästchen rechts im Kopf; „Verteilen …“ nur in der schwebenden Sammelleiste unten, Suche), „Aufgabenserien“ und „Trainingspläne“
// (eigene Listen mit Stand je Klasse). Kopf, Reiter und Werkzeugzeile (Jahrgang, Suche) bleiben auch in der
// Kapitel-Ansicht stehen; darunter die Krume „Klasse 5 › Kapitel 2 …“. Oben keine Klassenwahl: erst die Aufgaben, die
// Klasse(n) im Dialog „Verteilen …“. Der Stand („5a freiwillig · 5b HA bis Do“) steht für alle eigenen Klassen an den Karten.
// Von der Klassenseite aus ist eine Klasse vorgegeben („Für 5a ▾ ×“), im Dialog vorgewählt, und die Meldung nach dem
// Verteilen führt mit „Zur Klasse 5a“ zurück.
import { useCallback, useEffect, useId, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useEntwurfVersion } from "@schule/kern/src/ui/entwurf";
import { SpielVorschau } from "@schule/kern/src/ui/spiele/SpielVorschau";
import "../../spiele/ui";
import { spielZuBlock } from "@schule/kern/src/spiele";
import { Check, ChevronDown, ChevronRight, ClipboardCheck, FileText, Gamepad2, GraduationCap, ListChecks, ListOrdered, Minus, Search, Send, X } from "lucide-react";
import { EMPTY_BOOK, isWorkshopBlock, isGameBlock, getBlockDef, locateBlock, type Book, type Chapter, type Section, type Task } from "../../content";
import type { ClassCatalogStatus, ClassInfo, OwnUsage } from "../../shared/api-types";
import { ErrorBox, formatClassName, Loading } from "@schule/kern/src/ui/common";
import { blockTitle } from "../Book";
import { href, navigate } from "../router";
import { useEntryState } from "@schule/kern/src/ui/returnTo";
import { exampleTask, TaskSnippet, useSeen } from "../TaskSnippet";
import { TryButton, TryoutDialog } from "../Tryout";
import { openSeriesWith } from "../editor/SeriesEditor";
import { Crumbs, FreeTag, HomeworkTag, PageHead, Pop, Tabs } from "@schule/kern/src/ui/layout";
import { GradePicker } from "@schule/kern/src/ui/assign/GradePicker";
import { OtherGrades } from "@schule/kern/src/ui/assign/OtherGrades";
import { bookGradeOf, gradeLabel } from "@schule/kern/src/shared/grades";
import { ToolBadge } from "@schule/luecken/src/ui/ToolBadge";
import { bookForTool, ToolFilter, useToolFilter } from "@schule/luecken/src/ui/toolFilter";
import { bookFor, eaPart, EaBadge, NiveauSeg, setNiveauFilter, useVisibleNiveau } from "@schule/kern/src/ui/niveau";
import { ReviewBadge } from "@schule/luecken/src/ui/review/badges";
import {
  bookForGrade, shownBooks, groupStatus, inBookOrder, plural, readyChapterIds, readySectionIds, search, sectionName,
  selectionLabel, statusOf, summarize, tri, type Tri,
} from "./catalog";
import type { DistributeWhat } from "./AssignDialog";
import { assignService, shortDue } from "@schule/kern/src/ui/assign/service";
import { assignableClasses, useDistribute } from "@schule/kern/src/ui/assign/useDistribute";
import { RichText } from "../content/richText";
import { PlanList, SeriesList, TestList } from "./OwnLists";
import { useClassFocus } from "@schule/kern/src/ui/assign/useClassFocus";
import { AddToPlanDialog } from "@schule/kern/src/ui/assign/AddToPlanDialog";
import { profil } from "@schule/kern/src/shared/profil";

export type AssignTab = "board" | "series" | "tests" | "plans";

const GRADE_KEY = `${profil.storage.dot}.assign.grade`;
const readGrade = (): number | null => { try { const value = Number(localStorage.getItem(GRADE_KEY)); return value && bookForGrade(value) ? value : null; } catch { return null; } };
const storeGrade = (grade: number) => { try { localStorage.setItem(GRADE_KEY, String(grade)); } catch { /* ohne Speicher */ } };

/** aufgeklappte Abschnitte (Abschnitts-IDs sind buchweit eindeutig), gemerkt für die Sitzung */
const OPEN_KEY = `${profil.storage.dot}.assign.open`;
const readOpen = (): Set<string> => { try { const value: unknown = JSON.parse(sessionStorage.getItem(OPEN_KEY) ?? "[]"); return new Set(Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []); } catch { return new Set(); } };
const storeOpen = (open: ReadonlySet<string>) => { try { sessionStorage.setItem(OPEN_KEY, JSON.stringify([...open])); } catch { /* ohne Speicher */ } };

/** Stand je eigener Klasse */
interface ClassStatus { item: ClassInfo; name: string; status: ClassCatalogStatus }

function Box({ state }: { state: Tri }) {
  return (
    <span className={"as-box " + state} aria-hidden="true">
      {state === "all" && <Check size={16} strokeWidth={3.2} />}
      {state === "some" && <Minus size={16} strokeWidth={3.2} />}
    </span>
  );
}

function CheckButton({ state, label, onClick }: { state: Tri; label: string; onClick: () => void }) {
  return (
    <button type="button" className="as-check" role="checkbox" aria-checked={state === "all" ? true : state === "some" ? "mixed" : false} aria-label={label} onClick={(event) => { event.stopPropagation(); onClick(); }}>
      <Box state={state} />
    </button>
  );
}

/** Kästchen rechts im Kopf eines Abschnitts bzw. Kapitels: wählt alle Übungen darin (dreistufig); die Anzahl steht unten in der Sammelleiste */
function SelectAll({ ids, selected, name, chapter = false, onClick }: { ids: readonly string[]; selected: ReadonlySet<string>; name: string; chapter?: boolean; onClick: () => void }) {
  const count = ids.filter((id) => selected.has(id)).length;
  const state: Tri = count === 0 ? "none" : count === ids.length ? "all" : "some";
  const label = `${chapter ? "Ganzes Kapitel" : "Alle Übungen"} auswählen: ${name}${count ? ` (${count} von ${ids.length} gewählt)` : ""}`;
  return <CheckButton state={state} label={label} onClick={onClick} />;
}

/** Klick irgendwo auf Karte bzw. Kopf schaltet das Kästchen (bzw. das Aufklappen) um – außer auf eigene Knöpfe/Links darin („ganz zeigen“ …) */
const selectOnClick = (onToggle: () => void) => (event: MouseEvent<HTMLElement>) => {
  if ((event.target as HTMLElement).closest("button, a, input, select, textarea, label")) return;
  if (window.getSelection()?.toString()) return; // Text markiert, nicht gemeint
  onToggle();
};

/** Stand einer Übung in allen eigenen Klassen: „5a frei“, „5b HA bis Do 1.10.“ */
function BlockTags({ statuses, id }: { statuses: readonly ClassStatus[]; id: string }) {
  return (
    <>
      {statuses.flatMap(({ item, name, status }) => {
        const s = statusOf(status, id);
        const tags: ReactNode[] = [];
        if (s.homework) tags.push(<HomeworkTag key={item.id + "h"} due={s.homework.due} open={s.homework.open} prefix={name} />);
        if (s.homework?.kids) tags.push(<span key={item.id + "k"} className="kids-badge" title={`${name}: nur für ${s.homework.kids === 1 ? "1 Schüler:in" : `${s.homework.kids} Schüler:innen`}`}>{s.homework.kids === 1 ? "1 Schüler:in" : `${s.homework.kids} Schüler:innen`}</span>);
        if (s.released) tags.push(<FreeTag key={item.id + "f"} prefix={name} />);
        if (s.worksheet && !s.homework) tags.push(<span key={item.id + "w"} className="tag neutral" title={`${name}: in einer zugewiesenen Aufgabenserie`}><FileText size={12} strokeWidth={2.4} aria-hidden="true" />{name} Serie</span>);
        return tags;
      })}
    </>
  );
}

/** Stand einer Gruppe (Kapitel, Abschnitt) je Klasse: „5a alle frei“, „5b 2 HA“ */
function GroupTags({ statuses, ids }: { statuses: readonly ClassStatus[]; ids: readonly string[] }) {
  // der Klassenname nur, wenn mehrere Klassen gewählt sind („Für 5a“ steht schon oben)
  const multi = statuses.length > 1;
  return (
    <>
      {statuses.flatMap(({ item, name, status }) => {
        const g = groupStatus(ids, status);
        const tags: ReactNode[] = [];
        const who = multi ? name + " " : "";
        if (g.released > 0) tags.push(<FreeTag key={item.id + "f"} prefix={`${who}${g.released === g.total ? "alle" : `${g.released} ${g.released === 1 ? "Übung" : "Übungen"}`}`} />);
        if (g.homework > 0) tags.push(<span key={item.id + "h"} className="tag hw"><ClipboardCheck size={12} strokeWidth={2.4} aria-hidden="true" />{who}{g.homework} {g.homework === 1 ? "Hausaufgabe" : "Hausaufgaben"}</span>);
        return tags;
      })}
    </>
  );
}

/**
 * Übungskarte: Kopf mit Kästchen, echte Beispielaufgabe (erst erzeugt, wenn die Karte in die Nähe des sichtbaren Bereichs
 * kommt), unten der Stand und „Ausprobieren“ – das spielt GENAU diese Aufgabe (gleiche Zahlen) im Fenster durch.
 * Klick irgendwo sonst auf die Karte wählt sie aus.
 */
function BlockCard({ id, on, statuses, onToggle, onTry }: { id: string; on: boolean; statuses: readonly ClassStatus[]; onToggle: () => void; onTry: (task: Task) => void }) {
  const title = blockTitle(id);
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const task = useMemo(() => (seen ? exampleTask(id) : null), [seen, id]);
  // Spiele lassen sich nicht verteilen (nur freies Üben): kein Kästchen, statt der Beispielaufgabe „Spielen“ auf der Spielseite
  if (isGameBlock(id)) {
    return (
      <article className="bc-card spiel" aria-label={`${title} (Spiel)`}>
        <div className="bc-head">
          <h4 className="bc-title"><RichText text={title} /></h4>
        </div>
        <div className="snip-slot">
          <SpielVorschau spiel={spielZuBlock(id) ?? ""} />
          <p className="muted small-print">Nur zum freien Üben, verteilen lässt es sich nicht.</p>
        </div>
        <div className="bc-foot">
          <span className="as-tags" />
          <a className="button ghost small try-button" href={href.block(id)}><Gamepad2 size={18} aria-hidden="true" /> Spielen</a>
        </div>
      </article>
    );
  }
  return (
    <article className={"bc-card selectable" + (on ? " on" : "")} aria-label={isWorkshopBlock(id) ? `${title} (Werkstatt)` : title} onClick={selectOnClick(onToggle)}>
      <div className="bc-head">
        <CheckButton state={on ? "all" : "none"} label={`${title} auswählen`} onClick={onToggle} />
        <h4 className="bc-title"><RichText text={title} /></h4>
        <span className="bc-badges">{locateBlock(id)?.eaOnly && <EaBadge />}{getBlockDef(id) && <ToolBadge blockId={id} />}<ReviewBadge blockId={id} levels={getBlockDef(id)?.levels ?? []} compact /></span>
      </div>
      <div ref={ref} className="snip-slot">
        {task
          ? <TaskSnippet task={task} mini />
          : <div className="snip-wait" aria-hidden="true">{seen && !getBlockDef(id) ? "Noch keine Aufgaben." : ""}</div>}
      </div>
      <div className="bc-foot">
        <span className="as-tags"><BlockTags statuses={statuses} id={id} /></span>
        {task && <TryButton title={title} onClick={() => onTry(task)} />}
      </div>
    </article>
  );
}

/** kurzer Stand einer Auswahl in einer Klasse für die Klassen-Chips im Dialog */
function stateText(status: ClassCatalogStatus, ids: readonly string[]): string | null {
  const g = groupStatus(ids, status);
  const parts: string[] = [];
  if (g.released) parts.push(g.released === g.total ? "freiwillig" : `${g.released} freiwillig`);
  if (g.homework) {
    const dues = ids.map((id) => statusOf(status, id).homework).filter((hw) => hw?.open && hw.due).map((hw) => hw!.due!).sort();
    parts.push(ids.length === 1 && dues[0] ? `Hausaufgabe bis ${shortDue(dues[0])}` : g.homework === g.total ? "Hausaufgabe" : `${g.homework} ${g.homework === 1 ? "Hausaufgabe" : "Hausaufgaben"}`);
  }
  return parts.length ? parts.join(" · ") : null;
}

export function AssignPage({ tab, classes, classesError, routeClassId, onRetryClasses, onClassesChanged }: {
  tab: AssignTab;
  classes: ClassInfo[] | null;
  classesError: string | null;
  /** vorgegebene Klasse aus der Adresse (#/lehrkraft/aufgaben/<id>, z. B. von der Klassenseite) */
  routeClassId: string | null;
  onRetryClasses: () => void;
  /** nach der ersten Aufgabe in einer Klasse ohne Betreuung (Übernahme) die Klassenliste neu laden */
  onClassesChanged: () => void;
}) {
  useEntwurfVersion();
  /** Vorgabe bleibt beim Wechsel der Reiter erhalten, bis sie entfernt wird */
  const [preset, setPreset] = useState<string | null>(routeClassId);
  useEffect(() => { if (routeClassId) setPreset(routeClassId); }, [routeClassId]);
  const assignable = useMemo(() => assignableClasses(classes, preset), [classes, preset]);
  /** eigene Klassen mit Einsicht (für den Stand an den Karten) */
  const own = useMemo(() => assignable.filter((item) => item.access !== "none" && (!item.hidden || item.id === preset)), [assignable, preset]);
  const presetClass = assignable.find((item) => item.id === preset) ?? null;

  const firstGrade = () => {
    if (presetClass?.grade && bookForGrade(presetClass.grade)) return bookGradeOf(presetClass.grade)!;
    const stored = readGrade();
    if (stored) return stored;
    const grades = own.map((item) => bookGradeOf(item.grade)).filter((grade): grade is number => !!grade && !!bookForGrade(grade));
    return grades.length ? Math.min(...grades) : shownBooks()[0]?.grade ?? 5;
  };
  const [grade, setGradeState] = useState<number>(firstGrade);
  const [chapterId, setChapterId] = useEntryState<string | null>("assign.chapter", null);
  const [query, setQuery] = useEntryState("assign.query", "");
  /** aus der Klasse geöffnet: einmal direkt ins Kapitel im Blick; danach (oder nach eigener Wahl) nicht mehr */
  const [focusDone, setFocusDone] = useEntryState("assign.focusDone", false);
  /** dorthin gesprungen: Abschnitte mit offener Hausaufgabe klappen auf, sobald der Stand der Klasse da ist */
  const [toExpand, setToExpand] = useState<{ classId: string; chapter: Chapter } | null>(null);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [statusMap, setStatusMap] = useState<Record<string, ClassCatalogStatus>>({});
  const [statusError, setStatusError] = useState<string | null>(null);
  const [usage, setUsage] = useState<OwnUsage | null>(null);
  const [addToPlan, setAddToPlan] = useState<string[] | null>(null);
  /** „Ausprobieren“: die Aufgabe einer Karte im Fenster (nichts wird gespeichert) */
  const [trying, setTrying] = useState<Task | null>(null);
  const [openSections, setOpenSections] = useState<Set<string>>(readOpen);
  /** in der Suche sind die Treffer-Abschnitte aufgeklappt; hier die davon zugeklappten (neu bei jeder Suche) */
  const [searchClosed, setSearchClosed] = useState<Set<string>>(() => new Set());
  useEffect(() => { setSearchClosed(new Set()); }, [query]);
  const listId = useId();

  const setGrade = (value: number) => { setGradeState(value); storeGrade(value); setChapterId(null); setFocusDone(true); };
  // Klassen geladen bzw. Vorgabe gewechselt: Jahrgang passend
  const presetGrade = bookGradeOf(presetClass?.grade);
  // Jahrgang 12/13: Filter Alle/gA/eA folgt dem Kursniveau der vorgewählten Klasse (danach frei umstellbar)
  const presetLevel = presetClass?.level ?? null;
  useEffect(() => { if (presetClass && bookGradeOf(presetClass.grade) === 12 && presetLevel) setNiveauFilter(presetLevel === "gA" ? "gA" : "all"); }, [presetClass?.id, presetLevel]); // eslint-disable-line react-hooks/exhaustive-deps
  const ownKey = own.map((item) => item.id).join(",");
  useEffect(() => {
    if (presetGrade && bookForGrade(presetGrade)) { if (presetGrade !== grade) setChapterId(null); setGradeState(presetGrade); return; }
    if (!readGrade()) setGradeState(firstGrade());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetGrade, ownKey]);

  const niveau = useVisibleNiveau("teacher");
  const fullBook: Book = bookForGrade(grade) ?? shownBooks()[0] ?? EMPTY_BOOK;
  const [tool] = useToolFilter();
  const book = useMemo(() => bookForTool(bookFor(fullBook, niveau), tool), [fullBook, niveau, tool]);
  const chapter = chapterId ? book.chapters.find((item) => item.id === chapterId) ?? null : null;

  const loadStatus = useCallback(async () => {
    setStatusError(null);
    const results = await Promise.allSettled(own.map((item) => assignService.status(item.id)));
    const next: Record<string, ClassCatalogStatus> = {};
    results.forEach((result, index) => { if (result.status === "fulfilled") next[own[index].id] = result.value; });
    setStatusMap(next);
    if (results.some((result) => result.status === "rejected")) setStatusError("Der Stand einiger Klassen konnte nicht geladen werden.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownKey]);
  useEffect(() => { void loadStatus(); }, [loadStatus]);

  const loadUsage = useCallback(() => { assignService.usage().then(setUsage).catch(() => setUsage(null)); }, []);
  useEffect(() => { if (tab !== "board") loadUsage(); }, [tab, loadUsage]);

  const statuses: ClassStatus[] = own.flatMap((item) => (statusMap[item.id] ? [{ item, name: formatClassName(item.name), status: statusMap[item.id] }] : []));

  const toggle = (id: string) => setSelected((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const toggleGroup = (ids: readonly string[]) => setSelected((prev) => {
    const next = new Set(prev);
    const all = ids.every((id) => next.has(id));
    for (const id of ids) if (all) next.delete(id); else next.add(id);
    return next;
  });

  const setOpen = (ids: readonly string[], open: boolean) => setOpenSections((prev) => {
    const next = new Set(prev);
    for (const id of ids) if (open) next.add(id); else next.delete(id);
    storeOpen(next);
    return next;
  });

  const focusWanted = tab === "board" && !!presetClass && !focusDone && !chapterId && !query;
  const focus = useClassFocus(focusWanted ? presetClass.id : null);
  useEffect(() => { if (chapterId || query) setFocusDone(true); }, [chapterId, query]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!focusWanted || !focus) return;
    setFocusDone(true);
    const key = focus.key;
    if (!key) return;
    const [keyGrade, ...rest] = key.split("-");
    const number = rest.join("-");
    const target = bookForGrade(Number(keyGrade))?.chapters.find((item) => item.number === number);
    if (!target) return;
    if (Number(keyGrade) !== grade) setGradeState(Number(keyGrade));
    setChapterId(target.id);
    setToExpand({ classId: focus.classId, chapter: target });
  }, [focus]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const status = toExpand ? statusMap[toExpand.classId] : undefined;
    if (!toExpand || !status) return;
    setOpen(toExpand.chapter.sections.filter((section) => readySectionIds(section).some((id) => statusOf(status, id).homework?.open)).map((section) => section.id), true);
    setToExpand(null);
  }, [toExpand, statusMap]); // eslint-disable-line react-hooks/exhaustive-deps

  /** nach einer Aktion: Stand neu, bei Übernahme einer Klasse auch die Klassenliste */
  const afterChange = () => {
    void loadStatus();
    if (tab !== "board") loadUsage();
    if (assignable.some((item) => item.access === "none")) onClassesChanged();
  };
  const distribute = useDistribute({ classes: assignable, onChanged: afterChange, backTo: preset });

  if (!classes) {
    return <main className="page">{classesError ? <ErrorBox message={classesError} onRetry={onRetryClasses} /> : <Loading />}</main>;
  }
  if (!assignable.length) {
    return (
      <main className="page teacher-page">
        <PageHead title="Aufgaben" />
        <p className="muted">Du hast noch keine Klasse, in der du Aufgaben stellen kannst. Unter <a href={href.teacherClasses()}>Klassen</a> übernimmst du deine Klassen mit „{profil.claim}“.</p>
      </main>
    );
  }

  // --- Verteilen ------------------------------------------------------------

  /** vorgewählt: die vorgegebene Klasse, sonst die einzige */
  const preselect = (): string[] => (presetClass ? [presetClass.id] : own.length === 1 ? [own[0].id] : assignable.length === 1 ? [assignable[0].id] : []);

  /** Dialog für Übungen: „schon frei“ je Klasse, Stand an den Klassen-Chips */
  const openBlocks = (ids: string[], label: string, onDone?: () => void) => {
    const releasedIn = ids.length ? statuses.filter(({ status }) => ids.every((id) => statusOf(status, id).released)).map(({ item }) => item.id) : [];
    const states: Record<string, string> = {};
    for (const { item, status } of statuses) { const text = stateText(status, ids); if (text) states[item.id] = text; }
    const classIds = preselect();
    distribute.open({ type: "blocks", blockIds: ids, label }, { classIds, releasedIn, states, onDone });
  };
  const openOther = (what: DistributeWhat) => distribute.open(what, { classIds: preselect() });


  // --- Karten ----------------------------------------------------------------

  const card = (id: string) => <BlockCard key={id} id={id} on={selected.has(id)} statuses={statuses} onToggle={() => toggle(id)} onTry={setTrying} />;

  /** Abschnitt als kompakte Zeile; aufgeklappt darunter die Übungskarten (Vorschau erst, wenn sichtbar) */
  const sectionBlock = (item: Section, ids: string[], key: string, open: boolean, onOpen: (open: boolean) => void, prefix = "") => {
    // Spiele (nur „Knobeln und Spielen“) stehen ohne Kästchen hinter den Übungen, damit Lehrkräfte sie ausprobieren können
    const games = item.blocks.map((block) => block.id).filter(isGameBlock);
    if (!ids.length && !games.length) return null;
    const state = tri(ids, selected);
    const name = sectionName(item);
    const gridId = `${listId}-${key}`;
    return (
      <section key={key} className={"bc-section" + (open ? " open" : "") + (state === "all" ? " on" : "")} aria-label={name}>
        <div className="bc-section-head" onClick={selectOnClick(() => onOpen(!open))}>
          <h3 className="bc-section-title">
            <button type="button" className="bc-section-toggle" aria-expanded={open} aria-controls={gridId} onClick={() => onOpen(!open)}>
              <ChevronRight className="bc-chevron" size={20} strokeWidth={2.6} aria-hidden="true" />
              <span className="bc-section-name">
                {prefix && <span className="bc-section-pre">{prefix}</span>}
                {item.number && <span className="bc-section-num">{item.number}</span>}
                <span>{item.title}</span>
                {item.level === "eA" && <EaBadge />}
              </span>
            </button>
          </h3>
          <span className="bc-section-meta">
            <span className="as-count">{plural(ids.length, "Übung", "Übungen")}{games.length > 0 && ` · ${plural(games.length, "Spiel", "Spiele")}`}</span>
           
            <GroupTags statuses={statuses} ids={ids} />
          </span>
          <SelectAll ids={ids} selected={selected} name={name} onClick={() => toggleGroup(ids)} />
        </div>
        {open && <div id={gridId} className="bc-grid">{ids.map(card)}{games.map(card)}</div>}
      </section>
    );
  };

  // --- Ansichten -------------------------------------------------------------

  // aus der Klasse heraus: Editoren mit Rückweg hierher (Brotkrume „Klassen › 5a › Aufgaben“)
  const editBack = preset ? (tab === "series" ? href.teacherWorksheets(preset) : tab === "tests" ? href.teacherTests(preset) : href.teacherSheets(preset)) : undefined;
  let main;
  if (tab === "series") {
    main = <SeriesList classes={assignable} usage={usage} onOpen={openOther} editBack={editBack} />;
  } else if (tab === "tests") {
    main = <TestList classes={assignable} onOpen={openOther} editBack={editBack} />;
  } else if (tab === "plans") {
    main = <PlanList classes={assignable} usage={usage} onOpen={openOther} editBack={editBack} />;
  } else if (query.trim()) {
    const result = search(book, query);
    const titleHits = new Set(result.blockIds.slice(0, result.titleHits));
    const ids = result.blockIds;
    // eine Gruppe je Abschnitt (Abschnitte mit Treffern im Titel zuerst, darin Titel-Treffer vor Beschreibungs-Treffern)
    const groups = new Map<string, { chapter: Chapter; section: Section; ids: string[] }>();
    const ordered = [...ids].sort((a, b) => Number(titleHits.has(b)) - Number(titleHits.has(a)));
    for (const id of ordered) {
      const location = locateBlock(id)!;
      const key = location.section.id;
      const group = groups.get(key) ?? { chapter: location.chapter, section: location.section, ids: [] };
      group.ids.push(id);
      groups.set(key, group);
    }
    const allState = tri(ids, selected);
    main = (
      <div className="as-list">
        {result.chapters.map((item) => {
          const chapterIds = readyChapterIds(item);
          const hitState = tri(chapterIds, selected);
          return (
            <div key={item.id} className={"as-hit" + (hitState === "all" ? " on" : "")}>
              <div className="as-hit-text">
                <span className="as-kicker">Ganzes Kapitel</span>
                <strong>Kapitel {item.number} · {item.title}</strong>
                <span className="muted small-print">{plural(chapterIds.length, "Übung", "Übungen")} · {plural(item.sections.length, "Abschnitt", "Abschnitte")} <GroupTags statuses={statuses} ids={chapterIds} /></span>
              </div>
              <span className="as-hit-actions">
                {chapterIds.length > 0 && <SelectAll ids={chapterIds} selected={selected} name={`Kapitel ${item.number} ${item.title}`} chapter onClick={() => toggleGroup(chapterIds)} />}
                <button type="button" className="button secondary small" onClick={() => { setQuery(""); setChapterId(item.id); window.scrollTo(0, 0); }}>Öffnen <ChevronRight size={18} aria-hidden="true" /></button>
              </span>
            </div>
          );
        })}
        {result.sections.map(({ chapter: parent, section }) => {
          const sectionIds = readySectionIds(section);
          const hitState = tri(sectionIds, selected);
          return (
            <div key={section.id} className={"as-hit" + (hitState === "all" ? " on" : "")}>
              <div className="as-hit-text">
                <span className="as-kicker">Ganzer Abschnitt · Kapitel {parent.number}</span>
                <strong>{sectionName(section)}</strong>
                <span className="muted small-print">{plural(sectionIds.length, "Übung", "Übungen")} <GroupTags statuses={statuses} ids={sectionIds} /></span>
              </div>
              {sectionIds.length > 0 && <span className="as-hit-actions"><SelectAll ids={sectionIds} selected={selected} name={sectionName(section)} onClick={() => toggleGroup(sectionIds)} /></span>}
            </div>
          );
        })}
        <div className="as-results-head">
          <h2>{plural(ids.length, "Übung", "Übungen")} für „{query.trim()}“</h2>
          {ids.length > 0 && (
            <button type="button" className="button secondary small" onClick={() => toggleGroup(ids)}>
              <Box state={allState} /> {allState === "all" ? "Auswahl aufheben" : `Alle ${ids.length} auswählen`}
            </button>
          )}
        </div>
        {ids.length === 0 && <><p className="muted">Nichts gefunden.</p><OtherGrades query={query} grade={grade} onGrade={setGrade} /></>}
        {[...groups].map(([key, group]) => sectionBlock(group.section, group.ids, key, !searchClosed.has(key),
          (open) => setSearchClosed((prev) => { const next = new Set(prev); if (open) next.delete(key); else next.add(key); return next; }),
          `Kap. ${group.chapter.number}`))}
      </div>
    );
  } else if (chapter) {
    const chapterIds = readyChapterIds(chapter);
    const state = tri(chapterIds, selected);
    const sectionIds = chapter.sections.filter((section) => readySectionIds(section).length).map((section) => section.id);
    const allOpen = sectionIds.length > 0 && sectionIds.every((id) => openSections.has(id));
    main = (
      <>
        <Crumbs items={[
          { label: <button type="button" className="crumbs-button" onClick={() => setChapterId(null)}>{presetClass ? "‹ Alle Kapitel" : <>Klasse {gradeLabel(grade)}</>}</button> },
          { label: <span className="crumbs-current">Kapitel {chapter.number} · {chapter.title}</span> },
        ]} />
        {/* Kapitel als Überschrift auf dem Seitengrund (keine Karte); die Abschnitts-Kästen hängen eingerückt an einer feinen Linie darunter */}
        <section className="as-chapter" aria-labelledby={`${listId}-chapter`}>
          <header className={"as-ch-head" + (state === "all" ? " on" : "")}>
            <span className="as-ch-num" aria-hidden="true">{chapter.number}</span>
            <div className="as-ch-text">
              <h2 id={`${listId}-chapter`} className="as-ch-title"><span className="visually-hidden">Kapitel {chapter.number}: </span>{chapter.title}{chapter.level === "eA" && <EaBadge />}</h2>
              <span className="as-ch-meta">
                <span className="as-count">{plural(chapterIds.length, "Übung", "Übungen")}{sectionIds.length > 1 ? ` · ${plural(sectionIds.length, "Abschnitt", "Abschnitte")}` : ""}</span>
                <GroupTags statuses={statuses} ids={chapterIds} />
              </span>
            </div>
            {chapterIds.length > 0 && (
              <span className="as-ch-select">
                <span className="as-ch-select-label" aria-hidden="true">Ganzes Kapitel</span>
                <SelectAll ids={chapterIds} selected={selected} name={`Kapitel ${chapter.number} ${chapter.title}`} chapter onClick={() => toggleGroup(chapterIds)} />
              </span>
            )}
          </header>
          <div className="as-ch-body">
            {chapterIds.length === 0 && <p className="muted">In diesem Kapitel gibt es noch keine Übungen.</p>}
            {sectionIds.length > 1 && (
              <div className="bc-sections-tools">
                <button type="button" className="link-button small muted" onClick={() => setOpen(sectionIds, !allOpen)}>{allOpen ? "Alle zuklappen" : "Alle aufklappen"}</button>
              </div>
            )}
            <div className="bc-sections">
              {chapter.sections.map((section) => sectionBlock(section, readySectionIds(section), section.id, openSections.has(section.id), (open) => setOpen([section.id], open)))}
            </div>
          </div>
        </section>
      </>
    );
  } else {
    main = book.chapters.length === 0 && tool !== "all" ? (
      <p className="calm-note">In Klasse {fullBook.grade === 12 ? "12/13" : fullBook.grade} gibt es keine Übung mit diesem Hilfsmittel. Stelle den Filter „Hilfsmittel“ auf „alle“.</p>
    ) : book.chapters.length === 0 ? (
      <p className="calm-note">Noch keine Übungen. Sobald es {profil.uebungen} gibt, kannst du sie hier verteilen.</p>
    ) : (
      <div className="chapter-grid as-chapters">
        {book.chapters.map((item) => {
          const ids = readyChapterIds(item);
          return (
            <button
              key={item.id}
              type="button"
              className={"chapter-tile as-chapter-tile" + (ids.length ? "" : " muted-tile")}
              disabled={!ids.length}
              aria-label={`Kapitel ${item.number}: ${item.title}${ids.length ? "" : ", kommt noch"}`}
              onClick={() => { setChapterId(item.id); window.scrollTo(0, 0); }}
            >
              <span className="chapter-number" aria-hidden="true">{item.number}</span>
              <span className="chapter-text">
                <span className="chapter-title">{item.title}{item.level === "eA" && <EaBadge />}{eaPart(item) && <EaBadge part />}</span>
                <span className="chapter-sub">{ids.length ? plural(ids.length, "Übung", "Übungen") : "kommt noch"}</span>
                {ids.length > 0 && <span className="as-tags"><GroupTags statuses={statuses} ids={ids} /></span>}
              </span>
              {ids.length > 0 && <ChevronRight className="chapter-chevron" size={22} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    );
  }

  const selectedIds = tab === "board" ? inBookOrder(selected) : [];
  const barLabel = selectedIds.length === 1 ? `„${blockTitle(selectedIds[0])}“` : plural(selectedIds.length, "Übung", "Übungen");
  const clearSelection = () => setSelected(new Set());
  // die vorgewählte Klasse steht in der Adresse jedes Reiters (Klasse bleibt Klasse)
  const tabHref = (target: AssignTab, id: string | null) => (target === "series" ? href.teacherWorksheets(id) : target === "tests" ? href.teacherTests(id) : target === "plans" ? href.teacherSheets(id) : href.teacherAssign(id));
  const choosePreset = (id: string | null) => {
    setPreset(id);
    navigate(tabHref(tab, id), { replace: true });
  };

  const presetControl = presetClass && (
    <span className="preset-chip">
      {assignable.length > 1 ? (
        <Pop label="Vorgewählte Klasse ändern" className="preset-pop" align="right" button={<>Für <strong>{formatClassName(presetClass.name)}</strong> <ChevronDown size={16} aria-hidden="true" /></>}>
          {(close) => (
            <>
              <p className="pop-title">Vorgewählt beim Verteilen</p>
              {assignable.map((item) => (
                <button key={item.id} type="button" className={"menu-item" + (item.id === presetClass.id ? " on" : "")} onClick={() => { close(); choosePreset(item.id); }}>
                  {formatClassName(item.name)}
                </button>
              ))}
            </>
          )}
        </Pop>
      ) : <span className="preset-name">Für <strong>{formatClassName(presetClass.name)}</strong></span>}
      <button type="button" className="icon-button small" aria-label="Vorgabe entfernen" title="Vorgabe entfernen" onClick={() => choosePreset(null)}><X size={18} /></button>
    </span>
  );

  return (
    <main className={"page teacher-page page--wide assign-page" + (selectedIds.length ? " with-bar" : "")}>
      <PageHead
        crumbs={presetClass ? [{ label: "Klassen", href: href.teacherClasses() }, { label: formatClassName(presetClass.name), href: href.teacherClass(presetClass.id) }] : undefined}
        // aus der Klasse heraus: „Klassen › 5a“ über „Aufgaben“, die oberste Leiste markiert „Klassen“
        title="Aufgaben"
        actions={presetControl || undefined}
        help={tab === "series" ? { id: "serie", label: "Tour: Aufgabenserie erstellen" } : tab === "plans" ? { id: "trainingsplan", label: "Tour: Trainingsplan erstellen" } : { id: "hausaufgaben", label: "Tour: Hausaufgabe verteilen" }}
        tabs={(
          <Tabs
            label="Was verteilen"
            current={tab}
            items={[
              { id: "board", label: "Kapitel & Übungen", short: "Kapitel", icon: <GraduationCap size={18} aria-hidden="true" />, href: href.teacherAssign(preset) },
              { id: "series", label: "Aufgabenserien", short: "Serien", icon: <ListOrdered size={18} aria-hidden="true" />, href: href.teacherWorksheets(preset) },
              { id: "tests", label: "Tests", icon: <ClipboardCheck size={18} aria-hidden="true" />, href: href.teacherTests(preset) },
              { id: "plans", label: "Trainingspläne", short: "Pläne", icon: <ListChecks size={18} aria-hidden="true" />, href: href.teacherSheets(preset) },
            ]}
          />
        )}
      />
      {statusError && <p className="muted small-print">{statusError} <button type="button" className="link-button small" onClick={() => void loadStatus()}>Nochmal</button></p>}

      {tab === "board" && <div className="toolbar">
        <GradePicker grade={grade} onGrade={setGrade} />
        {fullBook.grade === 12 && <NiveauSeg />}
        <ToolFilter />
        <label className="search">
          <Search size={20} aria-hidden="true" />
          <span className="visually-hidden">Übungen suchen</span>
          <input type="search" value={query} placeholder={`z. B. ${profil.beispiele.sucheKurz}`} onChange={(event) => setQuery(event.target.value)} />
          {query && <button type="button" className="icon-button small" aria-label="Suche leeren" onClick={() => setQuery("")}><X size={18} /></button>}
        </label>
      </div>}

      {main}

      {selectedIds.length > 0 && (
        <div className="as-bar" role="region" aria-label="Auswahl">
          <div className="as-bar-text">
            <strong>{barLabel} gewählt</strong>
            <span className="muted small-print">{summarize(selectedIds)}</span>
          </div>
          <span className="as-bar-actions">
            <button type="button" className="button primary" onClick={() => openBlocks(selectedIds, selectionLabel(selectedIds), clearSelection)}>
              <Send size={18} aria-hidden="true" /> Verteilen …
            </button>
            <button type="button" className="button ghost small" onClick={() => openSeriesWith(selectedIds)}>
              <ListOrdered size={18} aria-hidden="true" /> Als Serie
            </button>
            <button type="button" className="button ghost small" onClick={() => setAddToPlan(selectedIds)}>
              <ListChecks size={18} aria-hidden="true" /> Zum Plan
            </button>
          </span>
          <button type="button" className="icon-button" aria-label="Auswahl aufheben" onClick={clearSelection}><X size={22} /></button>
        </div>
      )}

      {addToPlan && <AddToPlanDialog blockIds={addToPlan} label={selectionLabel(addToPlan)} onClose={() => setAddToPlan(null)} />}
      {distribute.element}
      {trying && <TryoutDialog task={trying} onClose={() => setTrying(null)} />}
    </main>
  );
}
