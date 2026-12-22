// Editor für Aufgabenserien: links der Katalog („+“ nimmt je Übung genau eine Aufgabe dazu – bei einem Abschnitt oder
// Kapitel je Übung eine), rechts die Serie: jede Zeile ist genau eine Aufgabe. „Für alle“: Zahlen neu je Kind oder für
// alle gleich, Stufe fest oder vom Kind gewählt – jeweils mit Startstufe. Bei fester Stufe kann eine Aufgabe abweichen
// (⋯ → Stufe dieser Aufgabe; die Abweichung steht dann grün an der Zeile). Überschriften und Hinweise werden zu
// Zwischenkarten im Durchgang. „Details“ zeigt jede Aufgabe: Stufe, andere Zahlen, Reihenfolge (Ziehen, Pfeile), Entfernen.
// Übungen lassen sich auch aus dem Katalog an eine Stelle der Liste ziehen. Gespeichert wird automatisch (autosave.ts).
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ClipboardCheck, Copy, Gauge, Info, Link2, ListPlus, MessageSquareText, MoreHorizontal, Plus, RefreshCw, Trash2 } from "lucide-react";
import { getBlockDef, LEVEL_LABELS, locateBlock, type Level } from "../../content";
import type { ClassInfo, OwnUsage, NewWorksheet, Worksheet } from "../../shared/api-types";
import { api, errorMessage } from "../../api";
import { ConfirmDialog, ErrorBox } from "@schule/kern/src/ui/common";
import { blockTitle } from "../Book";
import { loadWithdrawnTitles, useWorkshopVersion } from "@schule/luecken/src/ui/workshopLoader";
import { TaskSnippet } from "../TaskSnippet";
import { href, navigate } from "../router";
import { classBackOf, classCrumbs } from "@schule/kern/src/ui/classBack";
import { plural, sectionName } from "../assign/catalog";
import { assignableClasses, defaultClassId, useDistribute } from "@schule/kern/src/ui/assign/useDistribute";
import { Catalog, gradeOf, type CatalogDrop, type CatalogPick } from "./Catalog";
import { isUntitled, UNTITLED, useAutoSave } from "@schule/kern/src/ui/editor/autosave";
import { EditorFrame, UsageStatus, type EditorTab, EditorSkeleton } from "@schule/kern/src/ui/editor/EditorFrame";
import { assignService } from "@schule/kern/src/ui/assign/service";
import { MenuItem, Pop } from "@schule/kern/src/ui/layout";
import { LinkDialog, slugOk } from "@schule/kern/src/ui/editor/LinkDialog";
import {
  addTasks, autoTitle, countsOf, emptySeries, fromWorksheet, isTask, levelFor, MAX_TASKS, newTask, poolOf, taskRows, toWorksheet,
  trailingMarks, type MarkRow, type SeriesDraft, type SeriesRow, type TaskRow,
} from "@schule/kern/src/ui/editor/seriesModel";
import { ToolBadge } from "@schule/luecken/src/ui/ToolBadge";
import { AutoText, DragGrip, ForAll, LevelDots, LevelOptions, levelRuleText, minutesFor, moveItem, rowKey, useDragSort, useEditorToast, useNarrow } from "@schule/kern/src/ui/editor/ui";
import { Empty, PageHead } from "@schule/kern/src/ui/layout";
import { FormulaHint } from "../content/TeacherText";
import { RichText } from "../content/richText";
import { defaultPoints, defaultTestPart, fmt, parsePoints, PointsField, TestHints, testHints, TestSettings, type TestPart } from "../exam/TeacherTestEditor";
import "@schule/kern/src/ui/editor/series-editor.css";
import { profil } from "@schule/kern/src/shared/profil";

/** Vorlage für „neu“ (Sammelleiste „Als Aufgabenserie speichern“ bzw. ältere Aufrufer) */
let pending: { blockIds?: string[]; sheet?: NewWorksheet; /** Hinweis beim Öffnen */ note?: string } | null = null;

/** Entwurf im Editor: Aufgabenserie, bei einem Test mit Einstellungen (exam); die Punkte stehen an den Aufgaben-Zeilen */
type TestDraft = SeriesDraft & { exam?: TestPart };
/** Aufgabenzeile eines Tests: Punkte als Text (fehlt = ein Punkt je Schritt) */
type PointRow = TaskRow & { points?: string };
const pointsText = (row: TaskRow) => (row as PointRow).points ?? defaultPoints(row.task);

/** Editor mit diesen Übungen öffnen (je Übung eine Aufgabe, Stufe fest mittel) */
export function openSeriesWith(blockIds: string[]) {
  pending = { blockIds };
  navigate(href.teacherWorksheet("neu"));
}

/** Editor für einen neuen Test (Reiter „Tests“) */
export function openNewTest(sheet?: NewWorksheet) {
  pending = sheet ? { sheet } : null;
  navigate(href.teacherNewTest());
}

/** Aufgabenserie als neuen Test kopieren: Die Serie bleibt, Punkte und Einstellungen starten mit den Vorgaben eines neuen Tests.
 * Zwischenkarten zeigt ein Test nicht, sie werden nicht übernommen. */
export function openSeriesAsTest({ title, intro, mode, items, marks, startLevel, pool }: NewWorksheet) {
  pending = { sheet: { title, intro, mode, items, startLevel, pool, slug: null, published: false, kind: "test" }, note: marks?.length ? "Die Zwischenkarten gibt es im Test nicht, sie wurden nicht übernommen." : undefined };
  navigate(href.teacherNewTest());
}

/** Editor mit einer fertigen Serie als Vorlage öffnen */
export function openSeriesTemplate(sheet: NewWorksheet) {
  pending = { sheet };
  navigate(href.teacherWorksheet("neu"));
}

const publicUrl = (slug: string) => `${window.location.origin}${window.location.pathname}${href.worksheetPublic(slug)}`;
const sectionOf = (blockId: string) => { const where = locateBlock(blockId); return where ? sectionName(where.section) : ""; };

/** Entwurf aus einer gespeicherten Serie bzw. einem Test (Punkte an die Zeilen, Einstellungen als exam) */
function draftOf(sheet: Pick<Worksheet, "title" | "intro" | "mode" | "items" | "marks" | "startLevel" | "slug" | "published" | "kind" | "exam">): TestDraft {
  const draft: TestDraft = fromWorksheet(sheet);
  if (sheet.kind !== "test") return draft;
  let index = 0;
  draft.rows = draft.rows.map((row) => (isTask(row) ? { ...row, points: String(sheet.exam?.points[index++] ?? defaultPoints(row.task)) } as PointRow : row));
  const settings = { ...defaultTestPart().settings, ...(sheet.exam?.settings ?? {}) };
  draft.exam = { settings, timed: settings.minutes !== null };
  return draft;
}

function initialDraft(test: boolean): { draft: TestDraft; prefilled: boolean; note?: string } {
  const template = pending;
  pending = null;
  if (template?.sheet) return { draft: draftOf(template.sheet), prefilled: true, note: template.note };
  if (template?.blockIds?.length) return { draft: addTasks(emptySeries(), template.blockIds).draft, prefilled: true };
  return { draft: test ? { ...emptySeries(), exam: defaultTestPart() } : emptySeries(), prefilled: false };
}

export function SeriesEditor({ worksheetId, classes, back }: { worksheetId: string; classes: ClassInfo[] | null; /** aus einer Klasse geöffnet („?zurueck=…“): Brotkrume, Zurück und Löschen führen dorthin */ back?: string }) {
  const newTest = worksheetId === "neu-test";
  const isNew = worksheetId === "neu" || newTest;
  const [start] = useState(() => (isNew ? initialDraft(newTest) : null));
  const [draft, setDraftState] = useState<TestDraft | null>(start?.draft ?? null);
  /** Test statt Aufgabenserie (neu über #/lehrkraft/blaetter/neu-test, sonst aus dem geladenen Blatt) */
  const [isTest, setIsTest] = useState(() => newTest || !!start?.draft.exam);
  const test = draft?.exam ?? defaultTestPart();
  const [savedPublic, setSavedPublic] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "details">(() => (newTest || start?.draft.exam ? "details" : "list"));
  const [selected, setSelected] = useState<string | null>(null);
  /** Stufe einer Aufgabe gerade in Arbeit (⋯ → „Stufe dieser Aufgabe“): Auswahl an der Zeile offen */
  const [levelOpen, setLevelOpen] = useState<string | null>(null);
  const [flash, setFlash] = useState<string[]>([]);
  const [dialog, setDialog] = useState<null | "link" | "delete">(null);
  const narrow = useNarrow();
  const [tab, setTab] = useState<EditorTab>(() => (start?.draft.rows.length ? "compose" : "catalog"));
  const [grade, setGrade] = useState(() => gradeOf(poolOf(start?.draft.rows ?? [])));
  const toast = useEditorToast();
  useEffect(() => { if (start?.note) toast.show({ text: start.note }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const assignable = assignableClasses(classes);
  const [usage, setUsage] = useState<OwnUsage | null>(null);
  const loadUsage = () => { assignService.usage().then(setUsage).catch(() => setUsage(null)); };
  useEffect(loadUsage, []);
  // Titel zurückgezogener Werkstatt-Übungen („… (zurückgezogen)“) statt ihrer ID; rendert neu, sobald sie da sind
  useWorkshopVersion();
  useEffect(() => { void loadWithdrawnTitles(); }, []);
  const distribute = useDistribute({ classes: assignable, onChanged: loadUsage });
  const classBack = classBackOf(back);
  const listHref = classBack?.href ?? (isTest ? href.teacherTests() : href.teacherWorksheets());
  const listRef = useRef<HTMLOListElement>(null);
  const composeRef = useRef<HTMLDivElement>(null);

  const toServer = (value: TestDraft): NewWorksheet => {
    const sheet = toWorksheet({ ...value, title: value.title.trim() || UNTITLED });
    if (!isTest) return sheet;
    const part = value.exam ?? defaultTestPart();
    return {
      ...sheet, kind: "test", slug: null, published: false,
      exam: {
        settings: { ...part.settings, minutes: part.timed ? part.settings.minutes : null },
        points: taskRows(value.rows).map((row) => parsePoints(pointsText(row)) ?? 1),
      },
    };
  };
  const auto = useAutoSave<TestDraft>({
    kind: "series",
    draft,
    empty: (value) => taskRows(value.rows).length === 0,
    problem: (value) => (isTest
      ? (taskRows(value.rows).some((row) => parsePoints(pointsText(row)) === null) ? "Punkte prüfen: 0,25 bis 100"
        : value.exam?.timed && !(value.exam.settings.minutes && value.exam.settings.minutes >= 1) ? "Bearbeitungszeit prüfen" : null)
      : value.published && !slugOk(value.slug) ? "Öffentlicher Link: Adresse ungültig" : null),
    create: async (value) => {
      const sheet = await api.createWorksheet(toServer(value));
      setSavedPublic(sheet.published && sheet.slug ? sheet.slug : null);
      return { id: sheet.id, version: sheet.updatedAt };
    },
    update: async (id, value, version) => {
      const sheet = await api.updateWorksheet(id, toServer(value), version);
      setSavedPublic(sheet.published && sheet.slug ? sheet.slug : null);
      return { id: sheet.id, version: sheet.updatedAt };
    },
    remove: (id) => api.deleteWorksheet(id),
    onCreated: (id) => window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search + href.teacherWorksheet(id, back)),
  });
  const savedId = auto.id;
  // Löschen-Dialog: eigene Pläne, in denen diese Serie steckt (dort wird der Eintrag „gerade nicht verfügbar“)
  const [inPlans, setInPlans] = useState<string[]>([]);
  useEffect(() => {
    if (dialog !== "delete" || !savedId) return;
    let live = true;
    api.sheets().then((list) => {
      if (live) setInPlans(list.filter((sheet) => sheet.editable && sheet.sections.some((section) => section.items.some((item) => item.worksheetId === savedId))).map((sheet) => sheet.title));
    }).catch(() => { if (live) setInPlans([]); });
    return () => { live = false; };
  }, [dialog, savedId]);

  /** nicht gespeicherter Stand vom letzten Mal (lokal gesichert): anbieten */
  const offerBackup = () => {
    const backup = auto.backup();
    if (!backup || !!backup.draft.exam !== isTest) return;
    const time = new Date(backup.at).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" });
    toast.show({
      text: `Nicht gespeicherte Änderungen (${time}) wiederherstellen?`,
      action: { label: "Wiederherstellen", run: () => setDraftState({ ...backup.draft, rows: backup.draft.rows.map((row) => ({ ...row, key: rowKey() })) }) },
      second: { label: "Verwerfen", run: () => auto.dropBackup() },
    }, 30000);
  };

  useEffect(() => {
    if (isNew) { if (!start?.prefilled) offerBackup(); return; }
    api.worksheet(worksheetId)
      .then((sheet) => {
        const next = draftOf(sheet);
        setIsTest(sheet.kind === "test");
        if (sheet.kind === "test") setView("details");
        if (isUntitled(next.title)) next.title = "";
        auto.load(next, { id: sheet.id, version: sheet.updatedAt }, { untitled: isUntitled(sheet.title) });
        setDraftState(next);
        setGrade(gradeOf(poolOf(next.rows)));
        setTab(next.rows.length ? "compose" : "catalog");
        setSavedPublic(sheet.published && sheet.slug ? sheet.slug : null);
        offerBackup();
      })
      .catch((err) => setLoadError(errorMessage(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew, worksheetId]);
  useEffect(() => {
    if (!flash.length) return;
    const timer = window.setTimeout(() => setFlash([]), 1000);
    return () => window.clearTimeout(timer);
  }, [flash]);

  const drag = useDragSort<CatalogDrop>(listRef, (from, to) => { if (draft) commit({ rows: moveItem(draft.rows, from, to) }); }, {
    zone: composeRef,
    onDrop: (payload, slot) => { if ("pick" in payload) pick(payload.pick, slot); },
  });

  if (loadError) return <main className="page teacher-page"><PageHead crumbs={[{ label: "Aufgaben", href: href.teacherAssign() }, { label: "Aufgabenserien", href: href.teacherWorksheets() }]} title="Nicht gefunden" /><ErrorBox message={loadError} /></main>;
  if (!draft) return <EditorSkeleton label={isTest ? "Test" : "Aufgabenserie"} />;

  // --- Ändern ----------------------------------------------------------------

  /** Änderung übernehmen; mit undo: Meldung mit „Rückgängig“ (stellt den Stand davor wieder her) */
  function commit(change: Partial<TestDraft>, undo?: string) {
    const before = draft!;
    setDraftState({ ...before, ...change });
    setError(null);
    if (undo) toast.show({ text: undo, undo: () => setDraftState(before) });
  }

  const tasks = taskRows(draft.rows);
  const total = tasks.length;
  const counts = countsOf(draft.rows);
  const room = MAX_TASKS - total;
  const trailing = trailingMarks(draft.rows);
  const fixedLevels = draft.levelBy === "fixed";
  const taskNumber = new Map(tasks.map((row, index) => [row.key, index + 1]));
  const pointSum = tasks.reduce((sum, row) => sum + (parsePoints(pointsText(row)) ?? 0), 0);
  const setPoints = (key: string, value: string) => commit({ rows: draft.rows.map((row) => (row.key === key && isTask(row) ? { ...row, points: value } as PointRow : row)) });
  /** Punkte-Feld und Hinweise einer Aufgabe (nur im Test) */
  const pointsField = (row: TaskRow) => (isTest ? <PointsField value={pointsText(row)} number={taskNumber.get(row.key)!} onChange={(value) => setPoints(row.key, value)} /> : null);
  const hintsOf = (row: TaskRow) => (isTest ? <TestHints hints={testHints(row, test.settings)} /> : null);

  /** Einfügestelle: hinter der zuletzt angetippten Zeile */
  const insertIndex = (): number | undefined => {
    const index = selected ? draft.rows.findIndex((row) => row.key === selected) : -1;
    return index >= 0 ? index + 1 : undefined;
  };

  /** Katalog: je Übung genau eine Aufgabe (bei einer Übung, die schon dabei ist: eine weitere mit anderen Zahlen);
   *  `at` = Einfügestelle beim Ziehen, sonst hinter der zuletzt angetippten Zeile bzw. ans Ende */
  function pick(item: CatalogPick, at?: number) {
    const n = item.blockIds.length;
    if (!n) return;
    if (n > room) {
      toast.show({ text: room <= 0 ? `Die Serie ist voll (höchstens ${MAX_TASKS} Aufgaben).` : `${item.label}: ${plural(n, "Aufgabe", "Aufgaben")} passen nicht mehr, höchstens ${MAX_TASKS} je Serie, noch ${room} frei. Nimm einzelne Abschnitte oder Übungen.` });
      return;
    }
    const { draft: next, added } = addTasks(draft!, item.blockIds, at ?? insertIndex());
    if (!added.length) return;
    commit({ rows: next.rows });
    setFlash(added.map((row) => row.key));
    setSelected(added[added.length - 1].key);
    const already = n === 1 ? (counts.get(item.blockIds[0]) ?? 0) : 0;
    toast.show({
      text: n === 1
        ? (already ? `Noch eine Aufgabe zu „${item.label}“ (jetzt ${already + 1}).` : `„${item.label}“: 1 Aufgabe dazugenommen.`)
        : `${item.label}: ${plural(n, "Aufgabe", "Aufgaben")} dazugenommen, je Übung eine.`,
      action: narrow && tab === "catalog" ? { label: "Zur Serie", run: () => setTab("compose") } : undefined,
      undo: () => setDraftState(draft),
    });
  }

  const setStartLevel = (level: Level) => {
    // Aufgaben auf der bisherigen Startstufe folgen; Abweichungen bleiben
    const rows = draft.rows.map((row) => (isTask(row) && row.level === levelFor(row.blockId, draft.startLevel) && levelFor(row.blockId, level) !== row.level
      ? { ...row, level: levelFor(row.blockId, level), task: newTask(row.blockId, levelFor(row.blockId, level), [row.task.key]) }
      : row));
    commit({ startLevel: level, rows });
  };

  const setRowLevel = (keys: string[], level: Level) => {
    const set = new Set(keys);
    commit({ rows: draft.rows.map((row) => (isTask(row) && set.has(row.key) && levelFor(row.blockId, level) !== row.level
      ? { ...row, level: levelFor(row.blockId, level), task: newTask(row.blockId, levelFor(row.blockId, level), [row.task.key]) }
      : row)) });
    setFlash(keys);
  };

  const otherNumbers = (row: TaskRow) => {
    commit({ rows: draft.rows.map((item) => (item.key === row.key ? { ...row, task: newTask(row.blockId, row.level, [row.task.key]) } : item)) });
    setFlash([row.key]);
  };

  const removeRows = (keys: string[], label: string) => {
    const set = new Set(keys);
    commit({ rows: draft.rows.filter((row) => !set.has(row.key)) }, `${label} entfernt.`);
    if (selected && set.has(selected)) setSelected(null);
  };

  const moveRow = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target >= 0 && target < draft.rows.length) commit({ rows: moveItem(draft.rows, index, target) });
  };

  /** Zwischenkarte einfügen: am Listenende bzw. unter einer Zeile (⋯ → „darunter“) */
  const addMark = (at = draft.rows.length) => {
    const row: MarkRow = { key: rowKey(), kind: "mark", head: "", text: "" };
    commit({ rows: [...draft.rows.slice(0, at), row, ...draft.rows.slice(at)] });
    setSelected(row.key);
    setFlash([row.key]);
    window.setTimeout(() => document.querySelector<HTMLInputElement>(`[data-mark="${row.key}"]`)?.focus(), 30);
  };

  const setMark = (key: string, change: Partial<Pick<MarkRow, "head" | "text">>) => commit({ rows: draft.rows.map((row) => (row.key === key && !isTask(row) ? { ...row, ...change } : row)) });

  // --- Speichern (automatisch) und Verteilen ----------------------------------------

  const openDistribute = ({ id, title }: { id: string; title: string }) => {
    if (!assignable.length) { toast.show({ text: "Du hast noch keine Klasse, an die du verteilen kannst." }); return; }
    toast.hide();
    distribute.open({ type: "series", id, title, count: total, label: `„${title}“`, ...(isTest ? { test: true } : {}) }, { classIds: [defaultClassId(assignable)!] });
  };
  /** Cmd/Strg+S: gleich speichern */
  const onSave = async () => {
    if (!total) { toast.show({ text: "Nimm links mindestens eine Übung dazu, dann wird automatisch gespeichert." }); return; }
    if (await auto.flush()) toast.show({ text: "Gespeichert.", action: assignable.length ? { label: "Verteilen …", run: () => void onDistribute() } : undefined }, 2500);
  };
  /** Verteilen: vorher speichern; ohne Titel bekommt die Serie den Vorschlag als Titel */
  const onDistribute = async () => {
    if (!total) { setError("Nimm links mindestens eine Übung dazu."); return; }
    let current = draft;
    if (!current.title.trim()) {
      current = { ...current, title: autoTitle(poolOf(current.rows)) || "Aufgabenserie" };
      setDraftState(current);
    }
    const id = await auto.flush(current);
    if (id) openDistribute({ id, title: current.title.trim() });
    else toast.show({ text: "Noch nicht gespeichert. Oben „erneut versuchen“." });
  };

  async function remove() {
    setDialog(null);
    auto.stop();
    auto.dropBackup();
    if (!savedId) { navigate(classBack?.afterDelete ?? listHref, { replace: true }); return; }
    try {
      await api.deleteWorksheet(savedId);
      navigate(classBack?.afterDelete ?? listHref, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  // --- Ansicht -------------------------------------------------------------------

  /** Stufe einer Aufgabe: in der Liste nur, wenn sie von „Für alle“ abweicht (oder gerade gewählt wird); in Details immer */
  const levelControl = (row: TaskRow, always = false) => {
    if (!fixedLevels) return null;
    const off = row.level !== levelFor(row.blockId, draft.startLevel);
    if (!off && !always && levelOpen !== row.key) return null;
    return (
      <Pop
        label={`Stufe: ${LEVEL_LABELS[row.level]}`}
        className={"ed-level-pop" + (off ? " off" : "")}
        open={levelOpen === row.key ? true : undefined}
        onOpenChange={(open) => { if (!open) setLevelOpen(null); }}
        button={<>{off && <span className="ed-chip-text">Stufe {LEVEL_LABELS[row.level]}</span>}<LevelDots level={row.level} off={off} /></>}
      >
        {(close) => (
          <>
            <p className="pop-title">Stufe dieser Aufgabe</p>
            <LevelOptions value={row.level} levels={getBlockDef(row.blockId)?.levels ?? [1, 2, 3]} onPick={(level) => { setRowLevel([row.key], level); setLevelOpen(null); close(); }} />
          </>
        )}
      </Pop>
    );
  };
  const grip = (index: number) => <DragGrip index={index} count={draft.rows.length} drag={drag} onStep={moveRow} />;

  const markRow = (row: MarkRow, index: number) => (
    <li
      key={row.key}
      className={"ed-row mark series-mark" + (selected === row.key ? " selected" : "") + (flash.includes(row.key) ? " flash" : "") + (drag.dragging === index ? " dragging" : "")}
      data-drag-index={index}
      onClick={() => setSelected(row.key)}
    >
      {grip(index)}
      <Info size={18} aria-hidden="true" className="ed-mark-icon" />
      <span className="ed-mark-text">
        <AutoText
          singleLine
          data-mark={row.key}
          className="ed-mark-head"
          value={row.head}
          maxLength={120}
          placeholder={`Überschrift (optional), z. B. ${profil.beispiele.serienTeil}`}
          aria-label="Überschrift (optional)"
          onChange={(event) => setMark(row.key, { head: event.target.value })}
        />
        <FormulaHint text={row.head} help={false} />
        <AutoText
          value={row.text}
          maxLength={300}
          placeholder="Text (optional), z. B. Lies die Aufgabe zweimal."
          aria-label="Text (optional)"
          onChange={(event) => setMark(row.key, { text: event.target.value })}
        />
        <FormulaHint text={row.text} help={false} />
        {trailing.has(row.key) && <span className="ed-row-warn">steht am Ende. Die Kinder sehen sie nicht</span>}
        {!trailing.has(row.key) && <span className="ed-row-sub">Karte vor der nächsten Aufgabe{!row.head.trim() && !row.text.trim() ? " (noch leer, wird nicht gespeichert)" : ""}</span>}
      </span>
      {rowMenu(index, () => removeRows([row.key], "Zwischenkarte"))}
    </li>
  );

  const rowMenu = (index: number, onRemove: () => void, levelKey?: string) => (
    <Pop label="Zeile: mehr" button={<MoreHorizontal size={20} />} className="ed-row-more">
      {(close) => (
        <>
          {levelKey && fixedLevels && <MenuItem icon={<Gauge size={18} />} label="Stufe dieser Aufgabe …" onClick={() => { close(); setLevelOpen(levelKey); }} />}
          <MenuItem icon={<Info size={18} />} label="Zwischenkarte darunter" onClick={() => { close(); addMark(index + 1); }} />
          <MenuItem icon={<ArrowUp size={18} />} label="Nach oben" disabled={index === 0} onClick={() => { moveRow(index, -1); close(); }} />
          <MenuItem icon={<ArrowDown size={18} />} label="Nach unten" disabled={index >= draft.rows.length - 1} onClick={() => { moveRow(index, 1); close(); }} />
          <MenuItem icon={<Trash2 size={18} />} label="Entfernen" danger onClick={() => { close(); onRemove(); }} />
        </>
      )}
    </Pop>
  );

  const taskLine = (row: TaskRow, index: number) => {
    const number = taskNumber.get(row.key)!;
    return (
      <li
        key={row.key}
        className={"ed-row" + (selected === row.key ? " selected" : "") + (flash.includes(row.key) ? " flash" : "") + (drag.dragging === index ? " dragging" : "")}
        data-drag-index={index}
        onClick={() => setSelected(row.key)}
      >
        {grip(index)}
        <span className="ed-num">{number}</span>
        <span className="ed-row-text">
          <span className="ed-row-title"><RichText text={blockTitle(row.blockId)} /><ToolBadge blockId={row.blockId} level={fixedLevels ? row.level : undefined} /></span>
          <span className="ed-row-sub">{sectionOf(row.blockId)}</span>
          {hintsOf(row)}
        </span>
        {levelControl(row)}
        {pointsField(row)}
        {rowMenu(index, () => removeRows([row.key], `Aufgabe ${number}`), row.key)}
      </li>
    );
  };

  const taskCard = (row: TaskRow, index: number) => {
    const number = taskNumber.get(row.key)!;
    return (
      <li
        key={row.key}
        className={"ed-card" + (selected === row.key ? " selected" : "") + (flash.includes(row.key) ? " flash" : "") + (drag.dragging === index ? " dragging" : "")}
        data-drag-index={index}
        onClick={() => setSelected(row.key)}
      >
        <div className="ed-card-head">
          {grip(index)}
          <span className="ed-num badge-num">{number}</span>
          <span className="ed-row-text">
            <span className="ed-row-title"><RichText text={blockTitle(row.blockId)} /><ToolBadge blockId={row.blockId} level={fixedLevels ? row.level : undefined} /></span>
            <span className="ed-row-sub">{sectionOf(row.blockId)}</span>
            {hintsOf(row)}
          </span>
          {levelControl(row, true)}
          {pointsField(row)}
        </div>
        <div className="ed-card-preview"><TaskSnippet task={row.task} /></div>
        <div className="ed-card-actions">
          <button type="button" className="button ghost small" onClick={() => otherNumbers(row)}><RefreshCw size={17} aria-hidden="true" /> Andere Zahlen</button>
          <span className="ed-card-spacer" />
          <button type="button" className="icon-button" aria-label={`Aufgabe ${number} nach oben`} disabled={index === 0} onClick={() => moveRow(index, -1)}><ArrowUp size={20} /></button>
          <button type="button" className="icon-button" aria-label={`Aufgabe ${number} nach unten`} disabled={index === draft.rows.length - 1} onClick={() => moveRow(index, 1)}><ArrowDown size={20} /></button>
          <button type="button" className="icon-button danger-icon" aria-label={`Aufgabe ${number} entfernen`} onClick={() => removeRows([row.key], `Aufgabe ${number}`)}><Trash2 size={20} /></button>
        </div>
      </li>
    );
  };

  // --- Für alle --------------------------------------------------------------------

  const forAllSummary = isTest ? `Stufe fest: ${LEVEL_LABELS[draft.startLevel]}` : `${draft.numbers === "same" ? "Gleiche Zahlen für alle" : "Neue Zahlen für jedes Kind"} · ${levelRuleText(draft.levelBy, draft.startLevel)}`;
  const forAll = (
    <ForAll summary={forAllSummary}>
      {() => isTest ? (
        <>
          <p className="pop-title">Stufe für alle Aufgaben</p>
          <LevelOptions value={draft.startLevel} onPick={setStartLevel} />
        </>
      ) : (
        <>
          <p className="pop-title">Zahlen</p>
          <span className="seg" role="radiogroup" aria-label="Zahlen">
            <button type="button" role="radio" aria-checked={draft.numbers === "per-child"} className={draft.numbers === "per-child" ? "on" : ""} onClick={() => commit({ numbers: "per-child" })}>neu je Kind</button>
            <button type="button" role="radio" aria-checked={draft.numbers === "same"} className={draft.numbers === "same" ? "on" : ""} onClick={() => commit({ numbers: "same", levelBy: "fixed" })}>gleich für alle</button>
          </span>
          <p className="pop-title">Stufe</p>
          <span className="seg" role="radiogroup" aria-label="Wer bestimmt die Stufe">
            <button
              type="button"
              role="radio"
              aria-checked={draft.levelBy === "child"}
              className={draft.levelBy === "child" ? "on" : ""}
              disabled={draft.numbers === "same"}
              title={draft.numbers === "same" ? "Bei gleichen Zahlen für alle ist die Stufe fest." : undefined}
              onClick={() => commit({ levelBy: "child" })}
            >
              Kind wählt
            </button>
            <button type="button" role="radio" aria-checked={draft.levelBy === "fixed"} className={draft.levelBy === "fixed" ? "on" : ""} onClick={() => commit({ levelBy: "fixed" })}>Fest</button>
          </span>
          <p className="pop-title">{draft.levelBy === "child" ? "Startstufe (das Kind kann wechseln)" : "Stufe für alle Aufgaben"}</p>
          <LevelOptions value={draft.startLevel} onPick={setStartLevel} />
        </>
      )}
    </ForAll>
  );

  // --- Rechte Spalte ------------------------------------------------------------------

  const compose = (
    <div className="ed-compose" ref={composeRef}>
      {isTest && <TestSettings part={test} onChange={(next) => commit({ exam: next })} />}
      <label className="ed-intro series-intro">
        <span className="ed-intro-label"><MessageSquareText size={16} aria-hidden="true" /> Text auf der Startkarte (optional)</span>
        <AutoText maxLength={500} value={draft.intro} placeholder="z. B. Lies jede Aufgabe genau." onChange={(event) => commit({ intro: event.target.value })} />
        <FormulaHint text={draft.intro} />
      </label>
      <div className="ed-toolbar">
        <strong className="ed-count">{total ? plural(total, "Aufgabe", "Aufgaben") : isTest ? "Test" : "Serie"}</strong>
        {total > 0 && isTest && <span className="te-sum">zusammen {fmt(pointSum)} {pointSum === 1 ? "Punkt" : "Punkte"}</span>}
        {total > 0 && !isTest && <span className="muted small-print">ca. {minutesFor(total)} Min.</span>}
        {total > 0 && (
          <span className="seg small" role="radiogroup" aria-label="Ansicht">
            <button type="button" role="radio" aria-checked={view === "list"} className={view === "list" ? "on" : ""} onClick={() => setView("list")}>Liste</button>
            <button type="button" role="radio" aria-checked={view === "details"} className={view === "details" ? "on" : ""} onClick={() => setView("details")}>Details</button>
          </span>
        )}
        <span className="ed-toolbar-spacer" />
        {forAll}
      </div>
      {draft.rows.length === 0 ? (
        <Empty drop icon={<ListPlus size={28} />} title="Noch keine Aufgaben" text={narrow ? "Im Reiter „Katalog“ eine Übung antippen." : "Links eine Übung antippen oder hierher ziehen."}>
          {narrow && <button type="button" className="button primary" onClick={() => setTab("catalog")}>Zum Katalog</button>}
        </Empty>
      ) : (
        <ol className={"ed-list" + (view === "details" ? " details" : "")} ref={listRef}>
          {draft.rows.map((row, index) => (isTask(row) ? (view === "list" ? taskLine(row, index) : taskCard(row, index)) : markRow(row, index)))}
        </ol>
      )}
      <div className="ed-list-end">
        <button type="button" className="button ghost small" onClick={() => addMark()}><Plus size={16} aria-hidden="true" /> Zwischenkarte</button>
      </div>
    </div>
  );

  const menu = (close: () => void) => (
    <>
      {!isTest && <MenuItem icon={<Link2 size={18} />} label="Öffentlicher Link …" onClick={() => { close(); setDialog("link"); }} />}
      {savedId && !isTest && <MenuItem icon={<ClipboardCheck size={18} />} label="Als Test kopieren" onClick={() => { close(); openSeriesAsTest(toServer(draft)); }} />}
      {savedId && <MenuItem icon={<Copy size={18} />} label="Als Kopie weiterbearbeiten" onClick={() => { close(); const copy = { ...toServer(draft), title: `${draft.title} (Kopie)`, slug: null, published: false }; if (isTest) openNewTest(copy); else openSeriesTemplate(copy); }} />}
      <MenuItem icon={<Trash2 size={18} />} label={savedId ? (isTest ? "Test löschen" : "Aufgabenserie löschen") : "Verwerfen"} danger onClick={() => { close(); setDialog("delete"); }} />
    </>
  );

  return (
    <>
      <EditorFrame
        kind="series"
        title={draft.title}
        suggestion={autoTitle(poolOf(draft.rows))}
        onTitle={(title) => commit({ title })}
        backHref={listHref}
        crumbs={classBack ? classCrumbs(classBack, classes, draft.title) : undefined}
        listLabel={isTest ? "Tests" : undefined}
        distributeLabel={isTest ? "Test anlegen …" : undefined}
        menu={menu}
        onSave={() => void onSave()}
        onDistribute={() => void onDistribute()}
        save={auto.status}
        onRetry={auto.retry}
        canDistribute={total > 0 && auto.status.kind !== "conflict"}
        error={error}
        status={savedId && !isTest ? <UsageStatus uses={usage?.series[savedId]} classes={classes} overview={(classId) => href.teacherSeriesOverview(classId, savedId)} /> : undefined}
        catalog={(
          <Catalog
            grade={grade}
            onGrade={setGrade}
            used={counts}
            usedLabel={(n) => `${n}× in der Serie`}
            dragTo={narrow ? undefined : drag.startExternal}
            addInfo={(item) => ({
              badge: `+${item.blockIds.length}`,
              title: item.blockIds.length === 1 ? `1 Aufgabe zu „${item.label}“ dazunehmen` : `${item.label}: ${plural(item.blockIds.length, "Aufgabe", "Aufgaben")} dazunehmen, je Übung eine`,
              short: counts.get(item.blockIds[0]) ? "Noch 1 Aufgabe" : "1 Aufgabe dazunehmen",
              // mehr als in die Serie passt (höchstens 30): gesperrt, der Grund steht am Knopf
              disabled: item.blockIds.length > room ? (room <= 0 ? `Die Serie ist voll (höchstens ${MAX_TASKS} Aufgaben).` : `Zu viele: ${plural(item.blockIds.length, "Aufgabe", "Aufgaben")}, noch ${room} frei (höchstens ${MAX_TASKS} je Serie). Einzelne Abschnitte oder Übungen nehmen.`) : undefined,
            })}
            onPick={(item) => pick(item)}
          />
        )}
        compose={compose}
        composeLabel={`${isTest ? "Test" : "Serie"} · ${total}`}
        narrow={narrow}
        tab={tab}
        onTab={setTab}
      />
      {dialog === "link" && (
        <LinkDialog
          title={draft.title}
          published={draft.published}
          slug={draft.slug ?? ""}
          prefix="…/#/blatt/"
          url={savedPublic && !auto.dirty ? publicUrl(savedPublic) : null}
          live={savedPublic && !auto.dirty ? href.worksheetPublic(savedPublic) : null}
          savedHint={auto.dirty || !savedId}
          onChange={(change) => commit({ ...(change.published !== undefined ? { published: change.published } : {}), ...(change.slug !== undefined ? { slug: change.slug || null } : {}) })}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "delete" && (
        <ConfirmDialog
          title={savedId ? (isTest ? "Test löschen?" : "Aufgabenserie löschen?") : "Entwurf verwerfen?"}
          text={savedId ? `„${draft.title || "Ohne Titel"}“ wird gelöscht, auch bei den Klassen, denen sie zugewiesen oder freigegeben ist. Bisherige Ergebnisse bleiben erhalten.${inPlans.length ? ` Sie steckt in ${inPlans.length === 1 ? "1 Plan" : `${inPlans.length} Plänen`} (${inPlans.slice(0, 3).map((title) => `„${title}“`).join(", ")}${inPlans.length > 3 ? " …" : ""}), dort wird der Eintrag „gerade nicht verfügbar“.` : ""}` : "Die Zusammenstellung wird nicht gespeichert."}
          confirmLabel={savedId ? "Löschen" : "Verwerfen"}
          danger
          onCancel={() => setDialog(null)}
          onConfirm={() => void remove()}
        />
      )}
      {toast.element}
      {distribute.element}
    </>
  );
}

export type { SeriesRow };
