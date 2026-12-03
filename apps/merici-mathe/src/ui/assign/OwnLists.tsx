// Reiter „Aufgabenserien“ und „Trainingspläne“ der Seite „Aufgaben“: eigene Serien bzw. Pläne als Liste. Die Zeile öffnet
// den Editor; daneben der Stand je Klasse als Marken („5a frei“, „5b HA bis Do 1.10.“ – antippen = Stand der Kinder),
// „Verteilen …“ und im ⋯ Vorschau (so sehen es die Kinder), Bearbeiten und „In Ordner verschieben …“. Oben Suche und
// „+ Neue …“, darunter die Filterleiste (Jahrgang, Stand, Klasse, Kapitel, Sortierung – je Gerät gemerkt); links die
// Ordner (schmal: Auswahl „Ordner ▾“ in der Filterleiste).
import { useMediaQuery } from "@schule/luecken/src/ui/autoFit";
import { gradeLabel } from "@schule/kern/src/shared/grades";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ArrowUpDown, BookOpen, ClipboardCheck, ClipboardList, ChevronDown, ChevronRight, CircleDot, Eye, Folder as FolderIcon, FolderInput, GraduationCap, ListChecks, ListOrdered, MoreHorizontal, Pencil, Plus, Search, Send, Users, X } from "lucide-react";
import type { ClassInfo, ClassUse, Folder, OwnUsage, PracticeSheet, Worksheet } from "../../shared/api-types";
import { api, errorMessage } from "../../api";
import { locateBlock } from "../../content";
import { ErrorBox, formatClassName, Loading } from "@schule/kern/src/ui/common";
import { href } from "../router";
import { useEntryState } from "@schule/kern/src/ui/returnTo";
import { seriesModeText } from "@schule/kern/src/ui/TeacherWorksheets";
import { settingsText } from "../exam/TeacherTestEditor";
import { openSeriesAsTest } from "../editor/SeriesEditor";
import { openNewPlan } from "@schule/kern/src/ui/TeacherSheets";
import { classUseText, type DistributeWhat } from "./AssignDialog";
import { onOwnRenamed } from "@schule/kern/src/ui/assign/service";
import { plural } from "./catalog";
import { Empty, FreeTag, HomeworkTag, MenuItem, Pop } from "@schule/kern/src/ui/layout";
import { PlanPreview, SeriesPreview } from "./Preview";
import { isUntitled } from "@schule/kern/src/ui/editor/autosave";
import { DeleteFolderDialog, dragProps, FolderCrumbs, FolderNameDialog, FolderNav, FolderPicker, folderTree, MoveDialog, MoveFolderDialog, useFolders, type FolderKind, type FoldersApi, type FolderView } from "@schule/kern/src/ui/assign/Folders";
import { profil } from "@schule/kern/src/shared/profil";
import { punkteText } from "../exam/TeacherExamData";

type Open = (what: DistributeWhat) => void;

/** Stand je Klasse als Marken – antippen öffnet die Übersicht der Klasse (Schüler:innen × Einträge) */
function UseTags({ uses, classes, overview }: { uses: ClassUse[] | undefined; classes: readonly ClassInfo[]; overview: (classId: string) => string }) {
  const shown = (uses ?? [])
    .map((use) => ({ use, item: classes.find((entry) => entry.id === use.classId) }))
    .filter((entry) => entry.item && classUseText(entry.use));
  if (!shown.length) return <span className="tag draft">nicht verteilt</span>;
  return (
    <>
      {shown.flatMap(({ use, item }) => {
        const name = formatClassName(item!.name);
        const link = (key: string, content: ReactNode, text: string) => (
          <a key={key} className="tag-link" href={overview(use.classId)} aria-label={`${text}, Stand der Schüler:innen ansehen`} title="Stand der Schüler:innen ansehen">{content}</a>
        );
        const tags = [];
        if (use.homework) tags.push(link(use.classId + "h", <HomeworkTag due={use.homework.due} open={use.homework.open} prefix={name} />, `${name}: Hausaufgabe`));
        if (use.released) tags.push(link(use.classId + "f", <FreeTag prefix={name} />, `${name}: freiwillig`));
        return tags;
      })}
    </>
  );
}

const activeUses = (uses: ClassUse[] | undefined) => (uses ?? []).filter((use) => !!classUseText(use));
const isUsed = (uses: ClassUse[] | undefined) => activeUses(uses).length > 0;

/** Marken einer Zeile: noch ohne Titel = „Entwurf“ (auch wenn schon verteilt, dann mit dem Stand je Klasse) */
function RowTags({ title, ...props }: { title: string; uses: ClassUse[] | undefined; classes: readonly ClassInfo[]; overview: (classId: string) => string }) {
  if (!isUntitled(title)) return <UseTags {...props} />;
  return <><span className="tag draft">Entwurf</span>{isUsed(props.uses) && <UseTags {...props} />}</>;
}

// ---------------------------------------------------------------------------
// Filter

type Status = "all" | "used" | "unused" | "draft";
type Sort = "edited" | "name" | "distributed";

interface Prefs {
  folder: FolderView;
  grade: number | null;
  status: Status;
  classId: string | null;
  chapter: string | null;
  sort: Sort;
}

const DEFAULT_PREFS: Prefs = { folder: "all", grade: null, status: "all", classId: null, chapter: null, sort: "edited" };
const PREFS_KEY = (kind: FolderKind) => `${profil.storage.dash}-own-list-${kind}`;
const STATUSES: readonly [Status, string][] = [["all", "Alle"], ["used", "Verteilt"], ["unused", "Nicht verteilt"], ["draft", "Entwurf"]];
const SORTS: readonly [Sort, string][] = [["edited", "Zuletzt bearbeitet"], ["name", "Name"], ["distributed", "Zuletzt verteilt"]];

function readPrefs(kind: FolderKind): Prefs {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY(kind)) ?? "null") as Partial<Prefs> | null;
    if (!raw || typeof raw !== "object") return DEFAULT_PREFS;
    return {
      folder: typeof raw.folder === "string" ? raw.folder : "all",
      grade: typeof raw.grade === "number" ? raw.grade : null,
      status: STATUSES.some(([value]) => value === raw.status) ? raw.status! : "all",
      classId: typeof raw.classId === "string" ? raw.classId : null,
      chapter: typeof raw.chapter === "string" ? raw.chapter : null,
      sort: SORTS.some(([value]) => value === raw.sort) ? raw.sort! : "edited",
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function usePrefs(kind: FolderKind) {
  const [prefs, setPrefs] = useState<Prefs>(() => readPrefs(kind));
  const update = useCallback((patch: Partial<Prefs>) => setPrefs((prev) => {
    const next = { ...prev, ...patch };
    try { localStorage.setItem(PREFS_KEY(kind), JSON.stringify(next)); } catch { /* ohne Speicher */ }
    return next;
  }), [kind]);
  return [prefs, update] as const;
}

/** Eintrag der Liste (Serie oder Plan), vereinheitlicht für Ordner, Filter und Sortierung */
interface Entry {
  id: string;
  title: string;
  updatedAt: string;
  /** undefined = eingebaut (in keinem Ordner) */
  folderId: string | null | undefined;
  grades: number[];
  chapters: string[];
  uses: ClassUse[] | undefined;
  row: (folderName: string | null) => ReactNode;
}

interface ChapterOption { id: string; grade: number; label: string; order: number }

/** Jahrgänge und Kapitel aus den Übungen (gemischte zählen zu allen) */
function placeOf(blockIds: readonly string[], chapters: Map<string, ChapterOption>) {
  const grades = new Set<number>();
  const ids = new Set<string>();
  for (const id of blockIds) {
    const where = locateBlock(id);
    if (!where) continue;
    const grade = where.book.grade ?? 5;
    grades.add(grade);
    ids.add(where.chapter.id);
    if (!chapters.has(where.chapter.id)) {
      chapters.set(where.chapter.id, { id: where.chapter.id, grade, label: `${where.chapter.number} ${where.chapter.title}`, order: grade * 1000 + (Number.parseInt(where.chapter.number, 10) || 0) });
    }
  }
  return { grades: [...grades].sort((a, b) => a - b), chapters: [...ids] };
}

const lastDistributed = (uses: ClassUse[] | undefined) => activeUses(uses).reduce<string>((max, use) => (use.at && use.at > max ? use.at : max), "");
const collator = new Intl.Collator("de", { numeric: true, sensitivity: "base" });

function statusOf(entry: Entry): Exclude<Status, "all"> {
  if (isUsed(entry.uses)) return "used";
  return isUntitled(entry.title) ? "draft" : "unused";
}

/** Auswahlfeld der Filterleiste: „Jahrgang ▾“ bzw. gesetzt „Klasse 6 ▾“ (grün hinterlegt) */
function FilterChip<T extends string | number>({ label, icon, value, options, allLabel, onChange, align = "left" }: {
  label: string;
  icon: ReactNode;
  value: T | null;
  options: readonly { value: T; label: string }[];
  /** Eintrag „alle“ (null); fehlt = Pflichtwahl (Sortierung) */
  allLabel?: string;
  onChange: (value: T | null) => void;
  align?: "left" | "right";
}) {
  const current = options.find((option) => option.value === value);
  const set = allLabel !== undefined && current !== undefined;
  return (
    <Pop
      label={`${label}: ${current?.label ?? allLabel ?? ""}`}
      className={"filter-chip" + (set ? " set" : "")}
      align={align}
      button={<>{icon}<span>{set || allLabel === undefined ? current?.label ?? label : label}</span><ChevronDown size={16} aria-hidden="true" /></>}
    >
      {(close) => (
        <div className="filter-menu" role="radiogroup" aria-label={label}>
          <p className="pop-title">{label}</p>
          {allLabel !== undefined && (
            <button type="button" role="radio" aria-checked={value === null} className={"menu-item" + (value === null ? " on" : "")} onClick={() => { close(); onChange(null); }}>{allLabel}</button>
          )}
          {options.map((option) => (
            <button key={String(option.value)} type="button" role="radio" aria-checked={option.value === value} className={"menu-item" + (option.value === value ? " on" : "")} onClick={() => { close(); onChange(option.value); }}>
              <span className="menu-label">{option.label}</span>
            </button>
          ))}
        </div>
      )}
    </Pop>
  );
}

// ---------------------------------------------------------------------------
// Liste mit Ordnern und Filtern (gemeinsam für Serien und Pläne)

function OwnListView({ kind, folders, entries, builtin, classes, loaded, what, empty, newButton, onReload }: {
  kind: FolderKind;
  folders: FoldersApi;
  entries: Entry[];
  /** eingebaute Pläne (nur in „Alle“, zugeklappt) */
  builtin?: Entry[];
  classes: readonly ClassInfo[];
  loaded: boolean;
  /** „Aufgabenserien“ / „Trainingspläne“ */
  what: string;
  empty: ReactNode;
  newButton: ReactNode;
  onReload: () => void;
}) {
  const [prefs, setPrefs] = usePrefs(kind);
  const [query, setQuery] = useEntryState("own.query." + kind, "");
  /** Ordner anlegen (parent: Unterordner) bzw. umbenennen */
  const [naming, setNaming] = useState<{ folder: Folder | null; parent: Folder | null } | null>(null);
  const [movingFolder, setMovingFolder] = useState<Folder | null>(null);
  const [deleting, setDeleting] = useState<Folder | null>(null);
  const list = folders.folders ?? [];

  // gemerkter Ordner gibt es nicht mehr → „Alle“
  useEffect(() => {
    if (folders.folders && prefs.folder !== "all" && prefs.folder !== "none" && !folders.folders.some((folder) => folder.id === prefs.folder)) setPrefs({ folder: "all" });
  }, [folders.folders, prefs.folder, setPrefs]);

  const all = [...entries, ...(builtin ?? [])];
  const gradeOptions = [...new Set(all.flatMap((entry) => entry.grades))].sort((a, b) => a - b).map((grade) => ({ value: grade, label: `Klasse ${gradeLabel(grade)}` }));
  const classOptions = classes
    .filter((item) => all.some((entry) => activeUses(entry.uses).some((use) => use.classId === item.id)) || item.id === prefs.classId)
    .map((item) => ({ value: item.id, label: formatClassName(item.name) }));
  const chapterMap = chaptersIn(all);
  const chapterOptions = [...chapterMap.values()]
    .filter((option) => prefs.grade === null || option.grade === prefs.grade)
    .sort((a, b) => a.order - b.order)
    .map((option) => ({ value: option.id, label: gradeOptions.length > 1 && prefs.grade === null ? `Kl. ${gradeLabel(option.grade)} · ${option.label}` : option.label }));
  const chapter = prefs.chapter && chapterOptions.some((option) => option.value === prefs.chapter) ? prefs.chapter : null;

  const q = query.trim().toLocaleLowerCase("de");
  const fits = (entry: Entry) =>
    (!q || entry.title.toLocaleLowerCase("de").includes(q))
    && (prefs.grade === null || entry.grades.includes(prefs.grade))
    && (prefs.status === "all" || statusOf(entry) === prefs.status)
    && (prefs.classId === null || activeUses(entry.uses).some((use) => use.classId === prefs.classId))
    && (chapter === null || entry.chapters.includes(chapter));
  // Ordner zeigt auch den Inhalt seiner Unterordner (die Anzahl links zählt sie mit)
  const tree = folderTree(list);
  const viewFolders = prefs.folder !== "all" && prefs.folder !== "none" ? new Set(tree.subtree(prefs.folder)) : null;
  const inView = (entry: Entry) => prefs.folder === "all" || (prefs.folder === "none" ? !entry.folderId : !!entry.folderId && !!viewFolders?.has(entry.folderId));

  const filtered = entries.filter(fits);
  const counts = { all: filtered.length, none: filtered.filter((entry) => !entry.folderId).length, byFolder: {} as Record<string, number> };
  for (const entry of filtered) {
    if (!entry.folderId) continue;
    for (const folder of tree.ancestors(entry.folderId)) counts.byFolder[folder.id] = (counts.byFolder[folder.id] ?? 0) + 1;
  }

  const sorter = (a: Entry, b: Entry) => {
    if (prefs.sort === "name") return collator.compare(a.title, b.title);
    if (prefs.sort === "distributed") {
      const diff = lastDistributed(b.uses).localeCompare(lastDistributed(a.uses));
      if (diff) return diff;
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  };
  const shown = filtered.filter(inView).sort(sorter);
  const builtinShown = prefs.folder === "all" ? (builtin ?? []).filter(fits).sort(sorter) : [];
  const filterSet = prefs.grade !== null || prefs.status !== "all" || prefs.classId !== null || chapter !== null || !!q;
  const reset = () => { setQuery(""); setPrefs({ grade: null, status: "all", classId: null, chapter: null }); };
  /** Ordner an der Zeile: in „Alle“ immer, in einem Ordner nur für Einträge aus Unterordnern */
  const folderName = (entry: Entry) => (entry.folderId && entry.folderId !== prefs.folder && prefs.folder !== "none" ? tree.ancestors(entry.folderId).slice(viewFolders ? tree.depth(prefs.folder) : 0).map((folder) => folder.name).join(" › ") || null : null);
  const move = (id: string, folderId: string | null) => void folders.move([id], folderId);

  const hasAny = entries.length > 0 || (builtin?.length ?? 0) > 0;
  const nav = {
    folders: list, view: prefs.folder, counts,
    onView: (view: FolderView) => setPrefs({ folder: view }),
    onNew: (parent: Folder | null) => setNaming({ folder: null, parent }),
    onRename: (folder: Folder) => setNaming({ folder, parent: null }),
    onMoveFolder: (folder: Folder) => setMovingFolder(folder),
    onDelete: (folder: Folder) => setDeleting(folder),
  };

  return (
    <section className="own-list" aria-label={what}>
      {hasAny && (
        <div className="toolbar">
          <label className="search">
            <Search size={20} aria-hidden="true" />
            <span className="visually-hidden">Suchen</span>
            <input type="search" value={query} placeholder="Suchen" onChange={(event) => setQuery(event.target.value)} />
            {query && <button type="button" className="icon-button small" aria-label="Suche leeren" onClick={() => setQuery("")}><X size={18} /></button>}
          </label>
          <span className="toolbar-spacer" />
          {newButton}
        </div>
      )}
      {hasAny && (
        <div className="own-filters" role="group" aria-label="Filter">
          <FolderPicker {...nav} />
          {(gradeOptions.length > 1 || prefs.grade !== null) && (
            <FilterChip label="Jahrgang" icon={<GraduationCap size={18} aria-hidden="true" />} value={prefs.grade} allLabel="Alle Jahrgänge" options={gradeOptions} onChange={(grade) => setPrefs({ grade, chapter: null })} />
          )}
          <FilterChip label="Status" icon={<CircleDot size={18} aria-hidden="true" />} value={prefs.status === "all" ? null : prefs.status} allLabel="Alle" options={STATUSES.filter(([value]) => value !== "all").map(([value, label]) => ({ value, label }))} onChange={(status) => setPrefs({ status: status ?? "all" })} />
          {(classOptions.length > 1 || prefs.classId !== null) && (
            <FilterChip label="Klasse" icon={<Users size={18} aria-hidden="true" />} value={prefs.classId} allLabel="Alle Klassen" options={classOptions} onChange={(classId) => setPrefs({ classId })} />
          )}
          {(chapterOptions.length > 1 || chapter !== null) && (
            <FilterChip label="Kapitel" icon={<BookOpen size={18} aria-hidden="true" />} value={chapter} allLabel="Alle Kapitel" options={chapterOptions} onChange={(value) => setPrefs({ chapter: value })} />
          )}
          {filterSet && <button type="button" className="link-button filter-reset" onClick={reset}>Zurücksetzen</button>}
          <span className="toolbar-spacer" />
          <FilterChip label="Sortierung" icon={<ArrowUpDown size={18} aria-hidden="true" />} value={prefs.sort} options={SORTS.map(([value, label]) => ({ value, label }))} onChange={(sort) => setPrefs({ sort: sort ?? "edited" })} align="right" />
        </div>
      )}
      {folders.error && <ErrorBox message={folders.error} onRetry={() => { folders.clearError(); folders.reload(); }} />}
      {!loaded && <Loading />}
      {loaded && !hasAny && empty}
      {loaded && hasAny && (
        <div className="own-layout">
          <FolderNav kind={kind} {...nav} onMove={move} />
          <div className="own-main">
            <FolderCrumbs folders={list} view={prefs.folder} onView={(view) => setPrefs({ folder: view })} />
            {entries.length === 0 && empty}
            {entries.length > 0 && shown.length === 0 && (filterSet ? (
              <div className="own-none">
                <span>Nichts gefunden</span> · <button type="button" className="link-button" onClick={reset}>Filter zurücksetzen</button>
              </div>
            ) : (
              <div className="own-none">
                <span>{prefs.folder === "none" ? `Alle ${what} liegen in Ordnern.` : "Dieser Ordner ist leer."}</span>
                <span className="muted"> Über ⋯ › „In Ordner verschieben …“ oder am Laptop per Ziehen auf den Ordner.</span>
              </div>
            ))}
            {shown.length > 0 && <ul className="list">{shown.map((entry) => entry.row(folderName(entry)))}</ul>}
            {builtinShown.length > 0 && (
              <details className="fold">
                <summary><ChevronRight size={18} aria-hidden="true" className="fold-chevron" /> Eingebaut <span className="fold-count">{builtinShown.length}</span></summary>
                <ul className="list">{builtinShown.map((entry) => entry.row(null))}</ul>
              </details>
            )}
          </div>
        </div>
      )}
      {naming && (
        <FolderNameDialog
          folder={naming.folder}
          parent={naming.parent}
          onClose={() => setNaming(null)}
          onDone={(folder) => { setNaming(null); folders.reload(); if (!naming.folder) setPrefs({ folder: folder.id }); }}
        />
      )}
      {deleting && (
        <DeleteFolderDialog
          folder={deleting}
          folders={list}
          onClose={() => setDeleting(null)}
          onDone={() => { setDeleting(null); if (prefs.folder === deleting.id) setPrefs({ folder: deleting.parentId ?? "all" }); folders.reload(); onReload(); }}
        />
      )}
      {movingFolder && (
        <MoveFolderDialog folder={movingFolder} folders={list} onClose={() => setMovingFolder(null)} onDone={() => { setMovingFolder(null); folders.reload(); }} />
      )}
    </section>
  );
}

/** Kapitel, die in den Einträgen vorkommen (Beschriftung aus placeOf) */
function chaptersIn(entries: readonly Entry[]) {
  const map = new Map<string, ChapterOption>();
  for (const entry of entries) for (const id of entry.chapters) { const option = CHAPTERS.get(id); if (option) map.set(id, option); }
  return map;
}

/** Kapitel-Beschriftungen, einmal je Kapitel ermittelt */
const CHAPTERS = new Map<string, ChapterOption>();
const placeCache = new Map<string, { grades: number[]; chapters: string[] }>();
function place(blockIds: readonly string[]) {
  const key = blockIds.join(",");
  let hit = placeCache.get(key);
  if (!hit) { hit = placeOf(blockIds, CHAPTERS); placeCache.set(key, hit); }
  return hit;
}

// ---------------------------------------------------------------------------
// Zeile

function OwnRow({ kind, id, icon, title, meta, folder, editHref, editLabel, tags, onDistribute, onPreview, onMove, onCopyAsTest, distributeLabel = "Verteilen …" }: {
  /** Beschriftung des Knopfs (Tests: „Test anlegen …“) */
  distributeLabel?: string;
  kind: FolderKind;
  id: string;
  icon: ReactNode;
  title: string;
  meta: string;
  /** Ordnername (nur in „Alle“) */
  folder: string | null;
  editHref: string;
  editLabel: string;
  tags: ReactNode;
  onDistribute: () => void;
  onPreview: () => void;
  /** fehlt = kein „Als Test kopieren“ (nur Aufgabenserien haben es) */
  onCopyAsTest?: () => void;
  /** fehlt = eingebaut (kein Ordner) */
  onMove?: () => void;
}) {
  const narrow = useMediaQuery("(max-width: 639px)");
  return (
    <li className="row own-row" {...(onMove ? dragProps(kind, id) : {})}>
      {icon}
      <div className="row-main">
        <a className="row-title row-link" href={editHref} aria-label={`${title} ${editLabel}`}>{title}</a>
        <span className="row-meta">
          {meta}
          {folder && <span className="row-folder"> · <FolderIcon size={14} aria-hidden="true" /> {folder}</span>}
        </span>
        <span className="row-tags">{tags}</span>
      </div>
      <span className="row-actions">
        <button type="button" className="button ghost small" aria-label={`${title}: ${distributeLabel.replace(" …", "")}`} onClick={onDistribute}><Send size={18} aria-hidden="true" /> {distributeLabel}</button>
        <Pop label={`${title}: weitere Aktionen`} className="row-more" button={<MoreHorizontal size={20} />}>
          {(close) => (
            <>
              {/* am Handy ist der Knopf „Verteilen …“ ausgeblendet – dann hier */}
              {narrow && <MenuItem icon={<Send size={18} />} label={distributeLabel} onClick={() => { close(); onDistribute(); }} />}
              <MenuItem icon={<Eye size={18} />} label="Vorschau" onClick={() => { close(); onPreview(); }} />
              <MenuItem icon={<Pencil size={18} />} label={editLabel === "ansehen" ? "Ansehen" : "Bearbeiten"} href={editHref} onClick={close} />
              {onCopyAsTest && <MenuItem icon={<ClipboardCheck size={18} />} label="Als Test kopieren" onClick={() => { close(); onCopyAsTest(); }} />}
              {onMove && <MenuItem icon={<FolderInput size={18} />} label="In Ordner verschieben …" onClick={() => { close(); onMove(); }} />}
            </>
          )}
        </Pop>
      </span>
    </li>
  );
}

/** Dialog „In Ordner verschieben …“ (neu angelegte Ordner erscheinen gleich auch links) */
function useMoveDialog(folders: FoldersApi) {
  const [moving, setMoving] = useState<{ id: string; title: string; folderId: string | null } | null>(null);
  const open = (item: { id: string; title: string; folderId: string | null }) => setMoving(item);
  const dialog = moving && (
    <MoveDialog
      title={moving.title}
      current={moving.folderId}
      folders={folders.folders ?? []}
      onCreated={folders.reload}
      onClose={() => setMoving(null)}
      onMove={(folderId) => { setMoving(null); void folders.move([moving.id], folderId); }}
    />
  );
  return { open, dialog };
}

// ---------------------------------------------------------------------------
// Aufgabenserien

export function SeriesList({ classes, usage, onOpen, editBack }: { classes: readonly ClassInfo[]; usage: OwnUsage | null; onOpen: Open; /** aus einer Klasse geöffnet: Editoren mit Rückweg dorthin */ editBack?: string }) {
  const [list, setList] = useState<Worksheet[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Worksheet | null>(null);
  const load = useCallback(() => { setError(null); api.worksheets().then(setList).catch((err) => setError(errorMessage(err))); }, []);
  useEffect(load, [load]);
  useEffect(() => onOwnRenamed(load), [load]);
  const folders = useFolders("series", load);
  const mover = useMoveDialog(folders);
  const newButton = <a className="button primary" href={href.teacherWorksheet("neu", editBack)}><Plus size={20} aria-hidden="true" /> Neue Aufgabenserie</a>;
  const entries: Entry[] = (list ?? []).filter((sheet) => sheet.kind !== "test").map((sheet) => ({
    id: sheet.id,
    title: sheet.title,
    updatedAt: sheet.updatedAt,
    folderId: sheet.folderId ?? null,
    ...place(sheet.items.map((item) => item.blockId)),
    uses: usage?.series[sheet.id],
    row: (folder) => (
      <OwnRow
        key={sheet.id}
        kind="series"
        id={sheet.id}
        icon={<ListOrdered size={20} aria-hidden="true" className="row-icon series" />}
        title={sheet.title}
        meta={`${plural(sheet.items.length, "Aufgabe", "Aufgaben")}${sheet.withdrawn ? ` (${sheet.withdrawn} zurückgezogen)` : ""} · ${seriesModeText(sheet)}${sheet.published && sheet.slug ? " · öffentlich" : ""}`}
        folder={folder}
        editHref={href.teacherWorksheet(sheet.id, editBack)}
        editLabel="bearbeiten"
        tags={<RowTags title={sheet.title} uses={usage?.series[sheet.id]} classes={classes} overview={(classId) => href.teacherSeriesOverview(classId, sheet.id)} />}
        onDistribute={() => onOpen({ type: "series", id: sheet.id, title: sheet.title, count: sheet.items.length, label: `„${sheet.title}“` })}
        onPreview={() => setPreview(sheet)}
        onCopyAsTest={() => openSeriesAsTest(sheet)}
        onMove={() => mover.open({ id: sheet.id, title: sheet.title, folderId: sheet.folderId ?? null })}
      />
    ),
  }));
  return (
    <>
      {error && <ErrorBox message={error} onRetry={load} />}
      {!error && (
        <OwnListView
          kind="series"
          folders={folders}
          entries={entries}
          classes={classes}
          loaded={list !== null}
          what="Aufgabenserien"
          newButton={newButton}
          onReload={load}
          empty={
            <Empty icon={<ListOrdered size={28} />} title="Noch keine Aufgabenserien." text={<>So legst du eine an: Im Reiter <a href={href.teacherAssign()}>Kapitel &amp; Übungen</a> Übungen auswählen und „Als Serie“ tippen.</>}>
              {newButton}
            </Empty>
          }
        />
      )}
      {mover.dialog}
      {preview && <SeriesPreview sheet={preview} onClose={() => setPreview(null)} />}
    </>
  );
}

// ---------------------------------------------------------------------------
// Tests (Aufgabenserien mit kind "test")

export function TestList({ classes, onOpen, editBack }: { classes: readonly ClassInfo[]; onOpen: Open; editBack?: string }) {
  const [list, setList] = useState<Worksheet[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Worksheet | null>(null);
  const load = useCallback(() => { setError(null); api.worksheets().then(setList).catch((err) => setError(errorMessage(err))); }, []);
  useEffect(load, [load]);
  useEffect(() => onOwnRenamed(load), [load]);
  const folders = useFolders("series", load);
  const mover = useMoveDialog(folders);
  const newButton = <a className="button primary" href={href.teacherNewTest(editBack)}><Plus size={20} aria-hidden="true" /> Neuer Test</a>;
  const entries: Entry[] = (list ?? []).filter((sheet) => sheet.kind === "test").map((sheet) => {
    const points = sheet.items.reduce((sum, item, index) => sum + (sheet.exam?.points[index] ?? Math.max(1, item.task.steps.length)), 0);
    return {
      id: sheet.id,
      title: sheet.title,
      updatedAt: sheet.updatedAt,
      folderId: sheet.folderId ?? null,
      ...place(sheet.items.map((item) => item.blockId)),
      uses: undefined,
      row: (folder) => (
        <OwnRow
          key={sheet.id}
          kind="series"
          id={sheet.id}
          icon={<ClipboardList size={20} aria-hidden="true" className="row-icon series" />}
          title={sheet.title}
          meta={`${plural(sheet.items.length, "Aufgabe", "Aufgaben")}${sheet.withdrawn ? ` (${sheet.withdrawn} zurückgezogen)` : ""} · ${punkteText(points)}${sheet.exam ? " · " + settingsText(sheet.exam.settings) : ""}`}
          folder={folder}
          editHref={href.teacherWorksheet(sheet.id, editBack)}
          editLabel="bearbeiten"
          tags={null}
          distributeLabel="Test anlegen …"
          onDistribute={() => onOpen({ type: "series", id: sheet.id, title: sheet.title, count: sheet.items.length, label: `„${sheet.title}“`, test: true })}
          onPreview={() => setPreview(sheet)}
          onMove={() => mover.open({ id: sheet.id, title: sheet.title, folderId: sheet.folderId ?? null })}
        />
      ),
    };
  });
  return (
    <>
      {error && <ErrorBox message={error} onRetry={load} />}
      {!error && (
        <OwnListView
          kind="series"
          folders={folders}
          entries={entries}
          classes={classes}
          loaded={list !== null}
          what="Tests"
          newButton={newButton}
          onReload={load}
          empty={
            <Empty icon={<ClipboardList size={28} />} title="Noch keine Tests." text="Stelle einen Test aus Aufgaben zusammen, lege Punkte fest und lege ihn dann für eine Klasse an.">
              {newButton}
            </Empty>
          }
        />
      )}
      {mover.dialog}
      {preview && <SeriesPreview sheet={preview} onClose={() => setPreview(null)} />}
    </>
  );
}

// ---------------------------------------------------------------------------
// Trainingspläne

const entryCount = (sheet: Pick<PracticeSheet, "sections">) => sheet.sections.reduce((sum, section) => sum + section.items.filter((item) => item.kind !== "note").length, 0);

export function PlanList({ classes, usage, onOpen, editBack }: { classes: readonly ClassInfo[]; usage: OwnUsage | null; onOpen: Open; /** aus einer Klasse geöffnet: Editoren mit Rückweg dorthin */ editBack?: string }) {
  const [list, setList] = useState<PracticeSheet[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<PracticeSheet | null>(null);
  const load = useCallback(() => { setError(null); api.sheets().then(setList).catch((err) => setError(errorMessage(err))); }, []);
  useEffect(load, [load]);
  useEffect(() => onOwnRenamed(load), [load]);
  const folders = useFolders("plan", load);
  const mover = useMoveDialog(folders);
  const toEntry = (sheet: PracticeSheet): Entry => ({
    id: sheet.id,
    title: sheet.title,
    updatedAt: sheet.updatedAt,
    folderId: sheet.source === "builtin" ? undefined : sheet.folderId ?? null,
    ...place(sheet.blockIds ?? sheet.sections.flatMap((section) => section.items.flatMap((item) => item.blockIds))),
    uses: usage?.plans[sheet.id],
    row: (folder) => (
      <OwnRow
        key={sheet.id}
        kind="plan"
        id={sheet.id}
        icon={<ListChecks size={20} aria-hidden="true" className="row-icon plan" />}
        title={sheet.title}
        meta={[sheet.subtitle, (sheet.entries !== undefined && sheet.withdrawnEntries
          // alle Einträge nennen, die zurückgezogenen als „davon“ – „2 Einträge (1 zurückgezogen)“ klang nach 2 insgesamt
          ? `${plural(sheet.entries + sheet.withdrawnEntries, "Eintrag", "Einträge")}, davon ${sheet.withdrawnEntries} zurückgezogen`
          : plural(sheet.entries ?? entryCount(sheet), "Eintrag", "Einträge")), sheet.source === "builtin" ? "eingebaut" : sheet.published ? "Link ohne Anmeldung" : null].filter(Boolean).join(" · ")}
        folder={folder}
        editHref={href.teacherSheet(sheet.id, editBack)}
        editLabel={sheet.editable ? "bearbeiten" : "ansehen"}
        tags={<RowTags title={sheet.title} uses={usage?.plans[sheet.id]} classes={classes} overview={(classId) => href.teacherPlanOverview(classId, sheet.id)} />}
        onDistribute={() => onOpen({ type: "plan", id: sheet.id, title: sheet.title, entries: entryCount(sheet), label: `„${sheet.title}“` })}
        onPreview={() => setPreview(sheet)}
        onMove={sheet.source === "builtin" ? undefined : () => mover.open({ id: sheet.id, title: sheet.title, folderId: sheet.folderId ?? null })}
      />
    ),
  });
  const own = (list ?? []).filter((sheet) => sheet.source === "teacher").map(toEntry);
  const builtin = (list ?? []).filter((sheet) => sheet.source === "builtin").map(toEntry);
  const newButton = <button type="button" className="button primary" onClick={() => openNewPlan(undefined, editBack)}><Plus size={20} aria-hidden="true" /> Neuer Trainingsplan</button>;
  return (
    <>
      {error && <ErrorBox message={error} onRetry={load} />}
      {!error && (
        <OwnListView
          kind="plan"
          folders={folders}
          entries={own}
          builtin={builtin}
          classes={classes}
          loaded={list !== null}
          what="Trainingspläne"
          newButton={newButton}
          onReload={load}
          empty={
            <Empty icon={<ListChecks size={28} />} title="Noch keine eigenen Trainingspläne." text={<>Oder im Reiter <a href={href.teacherAssign()}>Kapitel &amp; Übungen</a> Übungen auswählen und „Zum Plan“ tippen.</>}>
              {!builtin.length && newButton}
            </Empty>
          }
        />
      )}
      {mover.dialog}
      {preview && <PlanPreview sheet={preview} onClose={() => setPreview(null)} />}
    </>
  );
}
