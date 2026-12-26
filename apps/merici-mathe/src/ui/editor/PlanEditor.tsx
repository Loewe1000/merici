// Editor für Trainingspläne: links Katalog und eigene Aufgabenserien, rechts die Gliederung aus Überschriften, Hinweisen
// und Einträgen (Übung, ganzer Abschnitt/ganzes Kapitel gemischt, Aufgabenserie). „Für alle“ über der Liste: Anzahl
// (Kind wählt 3 · 5 · 10 / Ich gebe vor / Mindestens) und Stufe (Kind wählt / Fest, mit Startstufe). Ein Eintrag kann
// abweichen (⋯ → Anzahl/Stufe für diese Zeile) – nur dann steht die Regel an der Zeile (grün). Neue Einträge aus dem
// Katalog kommen hinter die zuletzt angetippte Zeile (oder dorthin, wo sie hingezogen werden), „+ Überschrift/+ Hinweis“
// ans Listenende. Gespeichert wird automatisch (autosave.ts).
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, BookOpen, Copy, FlaskConical, Gauge, Hash, Heading, Info, Layers, Link2, ListChecks, ListPlus, MoreHorizontal, PencilLine, Shuffle, Split, Target, Trash2, TriangleAlert } from "lucide-react";
import { LEVEL_LABELS, type Level } from "../../content";
import type { ClassInfo, OwnUsage, EntryRules, NewPracticeSheet, PracticeSheet, SheetItem, SheetSection, Worksheet } from "../../shared/api-types";
import { LEGACY_PLAN_RULES, PLAN_DEFAULTS, planEntryKey } from "../../shared/api-types";
import type { PlanKursPick } from "@schule/kurse/src/ui/teacher-course/PlanKursKatalog";
import { api, errorMessage } from "../../api";
import { ConfirmDialog, ErrorBox } from "@schule/kern/src/ui/common";
import { href, navigate } from "../router";
import { classBackOf, classCrumbs } from "@schule/kern/src/ui/classBack";
import { plural } from "../assign/catalog";
import { assignableClasses, defaultClassId, useDistribute } from "@schule/kern/src/ui/assign/useDistribute";
import { BlockPickerDialog } from "../BlockPicker";
import { blockTitle } from "../Book";
import { loadWithdrawnTitles, useWorkshopVersion } from "@schule/luecken/src/ui/workshopLoader";
import { slugify } from "@schule/kern/src/ui/TeacherSheets";
import { Catalog, gradeOf, type CatalogDrop, type CatalogPick } from "./Catalog";
import { isUntitled, UNTITLED, useAutoSave } from "@schule/kern/src/ui/editor/autosave";
import { EditorFrame, UsageStatus, type EditorTab, EditorSkeleton } from "@schule/kern/src/ui/editor/EditorFrame";
import { assignService } from "@schule/kern/src/ui/assign/service";
import { MenuItem, Pop } from "@schule/kern/src/ui/layout";
import { LinkDialog, slugOk } from "@schule/kern/src/ui/editor/LinkDialog";
import { autoPlanTitle, emptyPlan, entryGone, entryMeta, entryPartlyGone, fromSections, fromSheet, kursGone, LIMITS, rulesOf, toSheet, type PlanDraft, type PlanRow } from "@schule/kern/src/ui/editor/planModel";
import { CountBadge, countLine, CountOptions, countPlainText } from "@schule/kern/src/ui/editor/count";
import { AutoText, DragGrip, ForAll, IntroField, LevelDots, LevelOptions, levelRuleText, ListEnd, moveItem, rowKey, useDragSort, useEditorToast, useNarrow } from "@schule/kern/src/ui/editor/ui";
import { Empty, PageHead } from "@schule/kern/src/ui/layout";
import { FormulaHint } from "../content/TeacherText";

const publicUrl = (slug: string) => `${window.location.origin}${window.location.pathname}${href.sheet(slug)}`;
/** Adresse für neue Pläne: aus dem Titel + kurzer Zufallsteil (eindeutig, bleibt beim Umbenennen) */
const newSlug = (title: string) => `${(slugify(title) || "plan").slice(0, 50).replace(/-+$/, "")}-${Math.random().toString(36).slice(2, 6)}`;

/** Vorlage für „neu“ bzw. Einträge zum Anhängen (Sammelleiste) */
/** Vorlage: legacy = Kopie eines älteren Plans ohne Vorgabe (bleibt ohne Vorgabe, bis die Lehrkraft sie ändert) */
type PlanTemplate = { title: string; sections: SheetSection[]; subtitle?: string; intro?: string; rules?: EntryRules; legacy?: boolean };
let pending: { template?: PlanTemplate; append?: { sheetId: string; sections: SheetSection[] } } | null = null;

export function openPlanEditorNew(template?: PlanTemplate, /** aus einer Klasse: Rückweg dorthin */ back?: string) {
  pending = template ? { template } : null;
  navigate(href.teacherSheet("neu", back));
}

export function openPlanEditorWith(sheetId: string, sections: SheetSection[]) {
  pending = { append: { sheetId, sections } };
  navigate(href.teacherSheet(sheetId));
}

/** Stufe wählen (Vorgabe oder je Eintrag): Kind wählt / Fest + Startstufe */
function LevelRuleOptions({ levelBy, startLevel, inherit, onPick }: {
  levelBy: EntryRules["levelBy"] | null;
  startLevel: Level;
  inherit?: { rules: EntryRules; onInherit: () => void };
  onPick: (change: { levelBy?: EntryRules["levelBy"]; startLevel?: Level }) => void;
}) {
  return (
    <div className="ed-count-options">
      <p className="pop-title">{inherit ? "Stufe dieses Eintrags" : "Stufe"}</p>
      {inherit && (
        <button type="button" className={"menu-item" + (levelBy === null ? " on" : "")} onClick={inherit.onInherit}>
          <span>wie Vorgabe</span> <span className="muted small-print">{inherit.rules.levelBy === "child" ? "Kind wählt" : "fest"}, Start {LEVEL_LABELS[inherit.rules.startLevel]}</span>
        </button>
      )}
      <span className="seg" role="radiogroup" aria-label="Wer bestimmt die Stufe">
        <button type="button" role="radio" aria-checked={levelBy === "child"} className={levelBy === "child" ? "on" : ""} onClick={() => onPick({ levelBy: "child" })}>Kind wählt</button>
        <button type="button" role="radio" aria-checked={levelBy === "fixed"} className={levelBy === "fixed" ? "on" : ""} onClick={() => onPick({ levelBy: "fixed" })}>Fest</button>
      </span>
      <p className="pop-title">{levelBy === "child" ? "Startstufe (das Kind kann wechseln)" : "Stufe"}</p>
      <LevelOptions value={startLevel} onPick={(level) => onPick({ startLevel: level })} />
    </div>
  );
}

/** Beispiele („So geht’s“) erlauben: ein Knopf im Spieler, der vor dem Lösen eine ähnliche Aufgabe mit Musterlösung zeigt */
function ExampleRuleOption({ on, onPick }: { on: boolean; onPick: (on: boolean) => void }) {
  return (
    <div className="ed-count-options">
      <p className="pop-title">Beispiele („So geht’s“)</p>
      <span className="seg" role="radiogroup" aria-label="Beispiele erlauben">
        <button type="button" role="radio" aria-checked={on} className={on ? "on" : ""} onClick={() => onPick(true)}>Erlauben</button>
        <button type="button" role="radio" aria-checked={!on} className={!on ? "on" : ""} onClick={() => onPick(false)}>Aus</button>
      </span>
    </div>
  );
}

export function PlanEditor({ sheetId, classes, onBuiltin, back }: {
  sheetId: string;
  classes: ClassInfo[] | null;
  /** aus einer Klasse geöffnet („?zurueck=…“): Brotkrume, Zurück und Löschen führen dorthin */
  back?: string;
  /** eingebauter Plan: nicht bearbeitbar – Ansicht dafür liefert der Aufrufer */
  onBuiltin: (sheet: PracticeSheet) => React.ReactNode;
}) {
  const isNew = sheetId === "neu";
  const classBack = classBackOf(back);
  const listHref = classBack?.href ?? href.teacherSheets();
  const [start] = useState(() => {
    const value = pending;
    pending = null;
    return value;
  });
  const [draft, setDraftState] = useState<PlanDraft | null>(() => {
    if (!isNew) return null;
    const template = start?.template;
    if (!template) return emptyPlan(newSlug("plan"));
    const base = { ...emptyPlan(newSlug(template.title)), title: template.title, rows: fromSections(template.sections) };
    return { ...base, subtitle: template.subtitle ?? "", intro: template.intro ?? "", rules: template.rules ?? (template.legacy ? LEGACY_PLAN_RULES : PLAN_DEFAULTS), rulesSaved: !template.legacy || !!template.rules };
  });
  const [builtin, setBuiltin] = useState<PracticeSheet | null>(null);
  const [savedPublic, setSavedPublic] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  /** Abweichung einer Zeile gerade in Arbeit (⋯ → „Anzahl/Stufe für diese Zeile“): Auswahl an der Zeile offen */
  const [chipOpen, setChipOpen] = useState<{ key: string; which: "count" | "level" } | null>(null);
  const [flash, setFlash] = useState<string[]>([]);
  const [dialog, setDialog] = useState<null | "link" | "delete">(null);
  /** Übungen eines Eintrags bearbeiten (gemischt bzw. ältere Einträge mit mehreren Übungen) */
  const [editing, setEditing] = useState<string | null>(null);
  const [series, setSeries] = useState<Worksheet[] | null>(null);
  const narrow = useNarrow();
  const [tab, setTab] = useState<EditorTab>(() => (isNew && !start?.template ? "catalog" : "compose"));
  const [grade, setGrade] = useState(() => gradeOf((start?.template?.sections ?? []).flatMap((section) => section.items.flatMap((item) => item.blockIds))));
  const toast = useEditorToast();
  const assignable = assignableClasses(classes, classBack?.classId);
  const [usage, setUsage] = useState<OwnUsage | null>(null);
  const loadUsage = () => { assignService.usage().then(setUsage).catch(() => setUsage(null)); };
  useEffect(loadUsage, []);
  // Titel zurückgezogener Werkstatt-Übungen („… (zurückgezogen)“) statt ihrer ID; rendert neu, sobald sie da sind
  useWorkshopVersion();
  useEffect(() => { void loadWithdrawnTitles(); }, []);
  const distribute = useDistribute({ classes: assignable, onChanged: loadUsage });
  const listRef = useRef<HTMLOListElement>(null);
  const composeRef = useRef<HTMLDivElement>(null);

  const toServer = (value: PlanDraft) => toSheet({ ...value, title: value.title.trim() || UNTITLED });
  const auto = useAutoSave<PlanDraft>({
    kind: "plan",
    draft,
    empty: (value) => !value.rows.some((row) => row.kind === "entry"),
    problem: (value) => problems(toServer(value)),
    create: async (value) => {
      const sheet = await api.createSheet(toServer(value));
      setSavedPublic(sheet.published ? sheet.slug : null);
      return { id: sheet.id, version: sheet.updatedAt };
    },
    update: async (id, value, version) => {
      const sheet = await api.updateSheet(id, toServer(value), version);
      setSavedPublic(sheet.published ? sheet.slug : null);
      return { id: sheet.id, version: sheet.updatedAt };
    },
    remove: (id) => api.deleteSheet(id),
    onCreated: (id) => window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search + href.teacherSheet(id, back)),
  });
  const savedId = auto.id;

  /** nicht gespeicherter Stand vom letzten Mal (lokal gesichert): anbieten */
  const offerBackup = () => {
    const backup = auto.backup();
    if (!backup) return;
    const time = new Date(backup.at).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" });
    toast.show({
      text: `Nicht gespeicherte Änderungen (${time}) wiederherstellen?`,
      action: { label: "Wiederherstellen", run: () => setDraftState({ ...backup.draft, rows: backup.draft.rows.map((row) => ({ ...row, key: rowKey() }) as PlanRow) }) },
      second: { label: "Verwerfen", run: () => auto.dropBackup() },
    }, 30000);
  };

  useEffect(() => { api.worksheets().then(setSeries).catch(() => setSeries([])); }, []);
  useEffect(() => {
    if (isNew) { if (!start?.template) offerBackup(); return; }
    api.sheets()
      .then((list) => {
        const sheet = list.find((item) => item.id === sheetId);
        if (!sheet) { setLoadError("Diesen Trainingsplan gibt es nicht (mehr)."); return; }
        if (!sheet.editable) { setBuiltin(sheet); return; }
        let next = fromSheet(sheet);
        if (isUntitled(next.title)) next = { ...next, title: "" };
        auto.load(next, { id: sheet.id, version: sheet.updatedAt }, { untitled: isUntitled(sheet.title) });
        if (start?.append?.sheetId === sheet.id) {
          // aus der Sammelleiste: Einträge anhängen (noch nicht gespeichert), schon vorhandene Übungen nicht doppelt
          const present = new Set(next.rows.flatMap((row) => (row.kind === "entry" && row.item.blockIds.length === 1 && !row.item.mix ? row.item.blockIds : [])));
          const added = fromSections(start.append.sections).filter((row) => !(row.kind === "entry" && row.item.blockIds.length === 1 && !row.item.mix && present.has(row.item.blockIds[0])));
          const entries = added.filter((row) => row.kind === "entry").length;
          if (entries) {
            next = { ...next, rows: [...next.rows, ...added] };
            setFlash(added.map((row) => row.key));
          }
          toast.show({ text: entries ? `${plural(entries, "Eintrag", "Einträge")} angehängt.` : "Diese Übungen stehen schon im Plan." });
        } else offerBackup();
        setDraftState(next);
        setGrade(gradeOf(next.rows.flatMap((row) => (row.kind === "entry" ? row.item.blockIds : []))));
        setSavedPublic(sheet.published ? sheet.slug : null);
      })
      .catch((err) => setLoadError(errorMessage(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew, sheetId]);
  useEffect(() => {
    if (!flash.length) return;
    const timer = window.setTimeout(() => setFlash([]), 1000);
    return () => window.clearTimeout(timer);
  }, [flash]);

  const drag = useDragSort<CatalogDrop>(listRef, (from, to) => { if (draft) commit({ rows: moveItem(draft.rows, from, to) }); }, {
    zone: composeRef,
    onDrop: (payload, slot) => { if ("pick" in payload) pick(payload.pick, slot); else if ("kurs" in payload) pickKurs(payload.kurs, slot); else pickSeries(payload.sheet, slot); },
  });

  if (builtin) return <>{onBuiltin(builtin)}</>;
  if (loadError) return <main className="page teacher-page"><PageHead crumbs={[{ label: "Aufgaben", href: href.teacherAssign() }, { label: "Trainingspläne", href: href.teacherSheets() }]} title="Nicht gefunden" /><ErrorBox message={loadError} /></main>;
  if (!draft) return <EditorSkeleton label={"Trainingsplan"} />;

  function commit(change: Partial<PlanDraft>, undo?: string) {
    const before = draft!;
    setDraftState({ ...before, ...change });
    setError(null);
    if (undo) toast.show({ text: undo, undo: () => setDraftState(before) });
  }

  const rows = draft.rows;
  const entries = rows.filter((row) => row.kind === "entry");
  const editingRow = rows.find((row): row is Extract<PlanRow, { kind: "entry" }> => row.key === editing && row.kind === "entry");
  const used = new Map<string, number>();
  for (const row of entries) if (row.kind === "entry" && !row.item.mix) for (const id of row.item.blockIds) used.set(id, (used.get(id) ?? 0) + 1);
  const usedSeries = new Set(entries.flatMap((row) => (row.kind === "entry" && row.item.worksheetId ? [row.item.worksheetId] : [])));

  const insertAt = () => {
    const index = selected ? rows.findIndex((row) => row.key === selected) : -1;
    return index >= 0 ? index + 1 : rows.length;
  };
  const insert = (added: PlanRow[], text: string, where?: number) => {
    const at = where ?? insertAt();
    commit({ rows: [...rows.slice(0, at), ...added, ...rows.slice(at)] });
    setSelected(added[added.length - 1].key);
    setFlash(added.map((row) => row.key));
    toast.show({ text, action: narrow && tab === "catalog" ? { label: "Zum Plan", run: () => setTab("compose") } : undefined, undo: () => setDraftState(draft) });
  };

  function pick(item: CatalogPick, at?: number) {
    if (item.kind === "block" && used.has(item.blockIds[0])) { toast.show({ text: `„${item.label}“ steht schon im Plan.` }); return; }
    const entry: SheetItem = item.kind === "block"
      ? { text: item.label, blockIds: item.blockIds }
      : { text: item.label, blockIds: item.blockIds.slice(0, LIMITS.mixBlocks), mix: true };
    insert([{ key: rowKey(), kind: "entry", item: entry }], item.kind === "block" ? `„${item.label}“ dazugenommen.` : `${item.label} als ein Eintrag (gemischt) dazugenommen.`, at);
  }

  const pickSeries = (sheet: Worksheet, at?: number) => {
    if (usedSeries.has(sheet.id)) { toast.show({ text: `„${sheet.title}“ steht schon im Plan.` }); return; }
    insert([{ key: rowKey(), kind: "entry", item: { text: sheet.title, blockIds: [], worksheetId: sheet.id, worksheetTitle: sheet.title, worksheetCount: sheet.items.length } }], `Aufgabenserie „${sheet.title}“ dazugenommen.`, at);
  };

  const usedKurse = new Set(entries.flatMap((row) => (row.kind === "entry" && row.item.kurs ? [planEntryKey(row.item, null)] : [])));
  const pickKurs = (item: PlanKursPick, at?: number) => {
    if (usedKurse.has(planEntryKey(item, null))) { toast.show({ text: `„${item.text}“ steht schon im Plan.` }); return; }
    insert([{ key: rowKey(), kind: "entry", item }], `„${item.text}“ dazugenommen.`, at);
  };

  /** Überschrift/Hinweis einfügen: am Listenende bzw. unter einer Zeile (⋯ → „darunter“) */
  const addMark = (kind: "head" | "note", at = rows.length) => {
    const row: PlanRow = { key: rowKey(), kind, text: "" };
    commit({ rows: [...rows.slice(0, at), row, ...rows.slice(at)] });
    setSelected(row.key);
    setFlash([row.key]);
    window.setTimeout(() => document.querySelector<HTMLInputElement>(`[data-mark="${row.key}"]`)?.focus(), 30);
  };

  const setRow = (key: string, change: (row: PlanRow) => PlanRow) => commit({ rows: rows.map((row) => (row.key === key ? change(row) : row)) });
  const setItem = (key: string, change: Partial<SheetItem>) => {
    setRow(key, (row) => {
      if (row.kind !== "entry") return row;
      const item: SheetItem = { ...row.item, ...change };
      for (const field of Object.keys(change) as (keyof SheetItem)[]) if (change[field] === undefined) delete item[field];
      return { ...row, item };
    });
    setFlash([key]);
  };
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target >= 0 && target < rows.length) commit({ rows: moveItem(rows, index, target) });
  };
  /** älterer Eintrag mit mehreren Übungen: je Übung ein eigener Eintrag (Einstellungen und Hinweis bleiben) */
  const split = (row: Extract<PlanRow, { kind: "entry" }>) => {
    const { blockIds, text: _text, mix: _mix, ...rest } = row.item;
    const parts: PlanRow[] = blockIds.map((id) => ({ key: rowKey(), kind: "entry", item: { ...rest, text: blockTitle(id), blockIds: [id] } }));
    const index = rows.findIndex((item) => item.key === row.key);
    commit({ rows: [...rows.slice(0, index), ...parts, ...rows.slice(index + 1)] }, `„${row.item.text}“ in ${plural(parts.length, "Eintrag", "Einträge")} aufgeteilt.`);
    setFlash(parts.map((part) => part.key));
    setSelected(parts[0]?.key ?? null);
  };
  const setBlocks = (key: string, ids: string[]) => {
    if (!ids.length) { toast.show({ text: "Mindestens eine Übung muss bleiben. Sonst entferne den Eintrag." }); return; }
    setItem(key, { blockIds: ids });
  };

  const remove = (row: PlanRow) => {
    const label = row.kind === "head" ? "Überschrift" : row.kind === "note" ? "Hinweis" : `„${row.item.worksheetTitle ?? row.item.text}“`;
    commit({ rows: rows.filter((item) => item.key !== row.key) }, `${label} entfernt.`);
    if (selected === row.key) setSelected(null);
  };

  // --- Speichern und Verteilen ---------------------------------------------------

  function problems(sheet: NewPracticeSheet): string | null {
    if (sheet.sections.length > LIMITS.sections) return `Höchstens ${LIMITS.sections} Überschriften`;
    if (sheet.sections.some((section) => section.items.length > LIMITS.items)) return `Höchstens ${LIMITS.items} Einträge je Überschrift`;
    if (sheet.published && !slugOk(sheet.slug)) return "Öffentlicher Link: Adresse ungültig";
    return null;
  }

  const openDistribute = ({ id, title }: { id: string; title: string }, mode?: "homework") => {
    if (!assignable.length) { toast.show({ text: "Du hast noch keine Klasse, an die du verteilen kannst." }); return; }
    toast.hide();
    distribute.open({ type: "plan", id, title, entries: entries.length, label: `„${title}“` }, { classIds: [defaultClassId(assignable, classBack?.classId)!], mode });
  };
  /** Cmd/Strg+S: gleich speichern */
  const onSave = async () => {
    if (!entries.length) { toast.show({ text: "Nimm links mindestens eine Übung oder Aufgabenserie dazu, dann wird automatisch gespeichert." }); return; }
    if (await auto.flush()) toast.show({ text: "Gespeichert.", action: assignable.length ? { label: "Verteilen …", run: () => void onDistribute() } : undefined }, 2500);
  };
  /** Verteilen: vorher speichern; ohne Titel bekommt der Plan den Vorschlag als Titel */
  const onDistribute = async (mode?: "homework") => {
    if (!entries.length) { setError("Nimm links mindestens eine Übung oder Aufgabenserie dazu."); return; }
    let current = draft;
    if (!current.title.trim()) {
      current = { ...current, title: autoPlanTitle(rows) || "Trainingsplan" };
      setDraftState(current);
    }
    const id = await auto.flush(current);
    if (id) openDistribute({ id, title: current.title.trim() }, mode);
    else toast.show({ text: "Noch nicht gespeichert. Oben „erneut versuchen“." });
  };
  async function removePlan() {
    setDialog(null);
    auto.stop();
    auto.dropBackup();
    if (!savedId) { navigate(classBack?.afterDelete ?? listHref, { replace: true }); return; }
    try {
      await api.deleteSheet(savedId);
      navigate(classBack?.afterDelete ?? listHref, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  // --- Ansicht -------------------------------------------------------------------

  const rowMenu = (row: PlanRow, index: number) => (
    <Pop label="Eintrag: mehr" button={<MoreHorizontal size={20} />} className="ed-row-more">
      {(close) => (
        <>
          {row.kind === "entry" && !row.item.worksheetId && !row.item.kurs && (
            <>
              <MenuItem icon={<Hash size={18} />} label="Anzahl für diesen Eintrag …" onClick={() => { close(); setChipOpen({ key: row.key, which: "count" }); }} />
              <MenuItem icon={<Gauge size={18} />} label="Stufe für diesen Eintrag …" onClick={() => { close(); setChipOpen({ key: row.key, which: "level" }); }} />
            </>
          )}
          {row.kind === "entry" && !row.item.worksheetId && row.item.blockIds.length > 1 && (
            <>
              <MenuItem icon={<PencilLine size={18} />} label="Übungen bearbeiten …" onClick={() => { close(); setEditing(row.key); }} />
              {!row.item.mix && <MenuItem icon={<Split size={18} />} label="In einzelne Einträge aufteilen" onClick={() => { close(); split(row); }} />}
              {!row.item.mix && (
                <MenuItem icon={<Shuffle size={18} />} label="Als gemischten Eintrag üben" onClick={() => {
                  close();
                  setItem(row.key, { mix: true });
                  toast.show({ text: "Ein Eintrag, Aufgaben gemischt.", undo: () => setDraftState(draft) });
                }} />
              )}
              {row.item.mix && row.item.blockIds.length <= LIMITS.blocks && (
                <MenuItem icon={<ListChecks size={18} />} label="Je Übung ein Eintrag" onClick={() => {
                  close();
                  setItem(row.key, { mix: undefined });
                  toast.show({ text: "Die Schüler:innen sehen je Übung einen Eintrag.", undo: () => setDraftState(draft) });
                }} />
              )}
            </>
          )}
          <MenuItem icon={<Heading size={18} />} label="Überschrift darunter" onClick={() => { close(); addMark("head", index + 1); }} />
          <MenuItem icon={<Info size={18} />} label="Hinweis darunter" onClick={() => { close(); addMark("note", index + 1); }} />
          <MenuItem icon={<ArrowUp size={18} />} label="Nach oben" disabled={index === 0} onClick={() => { move(index, -1); close(); }} />
          <MenuItem icon={<ArrowDown size={18} />} label="Nach unten" disabled={index === rows.length - 1} onClick={() => { move(index, 1); close(); }} />
          <MenuItem icon={<Trash2 size={18} />} label="Entfernen" danger onClick={() => { close(); remove(row); }} />
        </>
      )}
    </Pop>
  );

  const rowClass = (row: PlanRow, index: number, extra: string) =>
    "ed-row " + extra + (selected === row.key ? " selected" : "") + (flash.includes(row.key) ? " flash" : "") + (drag.dragging === index ? " dragging" : "");
  const grip = (index: number) => <DragGrip index={index} count={rows.length} drag={drag} onStep={move} />;

  const renderRow = (row: PlanRow, index: number) => {
    if (row.kind === "head" || row.kind === "note") {
      return (
        <li key={row.key} className={rowClass(row, index, "mark " + row.kind)} data-drag-index={index} onClick={() => setSelected(row.key)}>
          {grip(index)}
          {row.kind === "note" && <Info size={18} aria-hidden="true" className="ed-mark-icon" />}
          <span className="ed-mark-text">
            <AutoText
              singleLine
              data-mark={row.key}
              value={row.text}
              maxLength={row.kind === "head" ? 120 : 300}
              placeholder={row.kind === "head" ? "Überschrift, z. B. Runden" : "Hinweis, z. B. Erst Buch S. 36 Nr. 1–3"}
              aria-label={row.kind === "head" ? "Überschrift" : "Hinweis"}
              onChange={(event) => setRow(row.key, (item) => ({ ...item, text: event.target.value }) as PlanRow)}
            />
            <FormulaHint text={row.text} help={false} />
          </span>
          {rowMenu(row, index)}
        </li>
      );
    }
    const item = row.item;
    const rules = rulesOf(draft, item);
    const isSeries = !!item.worksheetId || !!item.kurs; // ohne eigene Anzahl und Stufe
    const Icon = item.kurs ? FlaskConical : isSeries ? Layers : item.mix ? BookOpen : Target;
    const countOff = !isSeries && (item.countBy !== undefined || item.count !== undefined);
    const levelOff = !isSeries && (item.levelBy !== undefined || item.startLevel !== undefined);
    // Regeln an der Zeile nur, wenn sie von „Für alle“ abweichen (oder gerade über ⋯ gewählt werden)
    const countShown = countOff || (chipOpen?.key === row.key && chipOpen.which === "count");
    const levelShown = levelOff || (chipOpen?.key === row.key && chipOpen.which === "level");
    const chipProps = (which: "count" | "level") => ({
      open: chipOpen?.key === row.key && chipOpen.which === which ? true : undefined,
      onOpenChange: (open: boolean) => { if (!open) setChipOpen(null); },
    });
    return (
      <li key={row.key} className={rowClass(row, index, "entry")} data-drag-index={index} onClick={() => setSelected(row.key)}>
        {grip(index)}
        <Icon size={20} aria-hidden="true" className="ed-entry-icon" />
        <span className="ed-row-text">
          <input className="ed-entry-title" value={item.text} maxLength={200} aria-label="Eintrag für die Schüler:innen" onChange={(event) => setItem(row.key, { text: event.target.value })} />
          {entryGone(item)
            ? <span className="ed-row-sub ed-row-warn"><TriangleAlert size={15} aria-hidden="true" /> Übung zurückgezogen. Sie wird wieder angezeigt, sobald sie freigegeben ist. Du kannst den Eintrag entfernen oder ersetzen.</span>
            : <>
              {kursGone(item)
                ? <span className="ed-row-sub ed-row-warn"><TriangleAlert size={15} aria-hidden="true" /> Diesen Kursteil gibt es gerade nicht. Die Schüler:innen sehen hier „Gerade nicht verfügbar“.</span>
                : <span className="ed-row-sub">{entryMeta(item)}</span>}
              {entryPartlyGone(item) && <span className="ed-row-sub ed-row-warn"><TriangleAlert size={15} aria-hidden="true" /> Eine Übung zurückgezogen. Die Schüler:innen üben mit dem Rest.</span>}
            </>}
        </span>
        {item.kurs ? null : isSeries ? (
          <span className="ed-fixed-count">{plural(item.worksheetCount ?? 0, "Aufgabe", "Aufgaben")}</span>
        ) : (
          <>
            {rules.raetsel && <span className="ed-fixed-count">Ein Rätsel</span>}
            {countShown && !rules.raetsel && <Pop label={`Anzahl: ${countLine(rules)}`} className={"ed-chip-pop" + (countOff ? " off" : "")} {...chipProps("count")} button={<><CountBadge rules={rules} /><span className="ed-chip-text">{rules.countBy === "child" ? "Kind wählt" : rules.countBy === "min" ? "mindestens" : "genau"}</span></>}>
              {(close) => (
                <CountOptions
                  value={countOff ? rules : null}
                  inherit={{ rules: draft.rules, onInherit: () => { setItem(row.key, { countBy: undefined, count: undefined }); close(); } }}
                  onPick={(countBy, count) => { setItem(row.key, { countBy, count: countBy === "child" ? undefined : count }); close(); }}
                />
              )}
            </Pop>}
            {levelShown && <Pop label={`Stufe: ${rules.levelBy === "child" ? "Kind wählt" : "fest"}, Start ${LEVEL_LABELS[rules.startLevel]}`} className={"ed-level-pop" + (levelOff ? " off" : "")} {...chipProps("level")} button={<><span className="ed-chip-text">{rules.levelBy === "child" ? "Kind wählt" : "Stufe fest"}</span><LevelDots level={rules.startLevel} off={levelOff} /></>}>
              {() => (
                <LevelRuleOptions
                  levelBy={item.levelBy ?? null}
                  startLevel={rules.startLevel}
                  inherit={{ rules: draft.rules, onInherit: () => setItem(row.key, { levelBy: undefined, startLevel: undefined }) }}
                  onPick={(change) => setItem(row.key, { ...(change.levelBy ? { levelBy: change.levelBy } : {}), ...(change.startLevel ? { startLevel: change.startLevel } : {}) })}
                />
              )}
            </Pop>}
          </>
        )}
        {rowMenu(row, index)}
      </li>
    );
  };

  const setRules = (change: Partial<EntryRules>) => commit({ rules: { ...draft.rules, ...change }, rulesSaved: true });
  const forAll = (
    <ForAll prefix="Für jeden Eintrag" summary={`${countPlainText(draft.rules)} · ${levelRuleText(draft.rules.levelBy, draft.rules.startLevel)}${draft.rules.examples === false ? " · ohne Beispiele" : ""}`}>
      {() => (
        <>
          <CountOptions value={draft.rules} onPick={(countBy, count) => setRules({ countBy, count })} />
          <LevelRuleOptions levelBy={draft.rules.levelBy} startLevel={draft.rules.startLevel} onPick={setRules} />
          <ExampleRuleOption on={draft.rules.examples !== false} onPick={(on) => setRules(on ? { examples: undefined } : { examples: false })} />
        </>
      )}
    </ForAll>
  );

  const compose = (
    <div className="ed-compose" ref={composeRef}>
      <div className="ed-toolbar">
        <strong className="ed-count">{entries.length ? plural(entries.length, "Eintrag", "Einträge") : "Plan"}</strong>
        <span className="ed-toolbar-spacer" />
        {forAll}
      </div>
      <IntroField maxLength={1000} value={draft.intro} placeholder="z. B. Am Do schreiben wir die Klassenarbeit. Übt jeden Tag ein bisschen." onChange={(intro) => commit({ intro })} />
      {rows.length === 0 ? (
        <Empty drop icon={<ListPlus size={28} />} title="Noch keine Einträge" text={narrow ? "Im Reiter „Katalog“ eine Übung antippen, oder bei Kapiteln, Abschnitten und eigenen Serien „+“." : "Links eine Übung antippen oder hierher ziehen, auch Kapitel, Abschnitte und eigene Serien."}>
          {narrow && <button type="button" className="button primary" onClick={() => setTab("catalog")}>Zum Katalog</button>}
        </Empty>
      ) : (
        <ol className="ed-list plan" ref={listRef}>{rows.map(renderRow)}</ol>
      )}
      <ListEnd onAdd={(kind) => addMark(kind)} />
    </div>
  );

  const menu = (close: () => void) => (
    <>
      <MenuItem icon={<Link2 size={18} />} label="Öffentlicher Link …" onClick={() => { close(); setDialog("link"); }} />
      {savedId && (
        <MenuItem icon={<Copy size={18} />} label="Als Kopie weiterbearbeiten" onClick={() => {
          close();
          const sheet = toSheet(draft);
          openPlanEditorNew({ title: `${draft.title} (Kopie)`, sections: sheet.sections, subtitle: sheet.subtitle, intro: sheet.intro, rules: sheet.rules, legacy: !sheet.rules });
        }} />
      )}
      <MenuItem icon={<Trash2 size={18} />} label={savedId ? "Trainingsplan löschen" : "Verwerfen"} danger onClick={() => { close(); setDialog("delete"); }} />
    </>
  );

  return (
    <>
      <EditorFrame
        kind="plan"
        title={draft.title}
        suggestion={autoPlanTitle(rows)}
        onTitle={(title) => commit({ title })}
        backHref={listHref}
        crumbs={classBack ? classCrumbs(classBack, classes, draft.title) : undefined}
        menu={menu}
        onSave={() => void onSave()}
        onDistribute={() => void onDistribute()}
        onHomework={() => void onDistribute("homework")}
        save={auto.status}
        onRetry={auto.retry}
        canDistribute={entries.length > 0 && auto.status.kind !== "conflict"}
        error={error}
        status={savedId ? <UsageStatus uses={usage?.plans[savedId]} classes={classes} overview={(classId) => href.teacherPlanOverview(classId, savedId)} /> : undefined}
        catalog={(
          <Catalog
            grade={grade}
            onGrade={setGrade}
            used={used}
            usedLabel={() => "im Plan"}
            dragTo={narrow ? undefined : drag.startExternal}
            addInfo={(item) => ({
              badge: "Eintrag",
              title: item.kind === "block" ? `„${item.label}“ als 1 Eintrag dazunehmen` : `${item.label} als 1 Eintrag dazunehmen (${plural(item.blockIds.length, "Übung", "Übungen")}, Aufgaben gemischt)`,
              short: "Als Eintrag dazunehmen",
            })}
            onPick={(item) => pick(item)}
            series={series}
            usedSeries={usedSeries}
            onPickSeries={(sheet) => pickSeries(sheet)}
            onPickKurs={(item) => pickKurs(item)}
            usedKurse={usedKurse}
          />
        )}
        compose={compose}
        composeLabel={`Plan · ${entries.length}`}
        narrow={narrow}
        tab={tab}
        onTab={setTab}
      />
      {dialog === "link" && (
        <LinkDialog
          title={draft.title}
          published={draft.published}
          slug={draft.slug}
          prefix="…/#/tp/"
          url={savedPublic && !auto.dirty ? publicUrl(savedPublic) : null}
          live={savedPublic && !auto.dirty ? href.sheet(savedPublic) : null}
          savedHint={auto.dirty || !savedId}
          onChange={(change) => commit({ ...(change.published !== undefined ? { published: change.published } : {}), ...(change.slug !== undefined ? { slug: change.slug } : {}) })}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "delete" && (
        <ConfirmDialog
          title={savedId ? "Trainingsplan löschen?" : "Entwurf verwerfen?"}
          text={savedId ? `„${draft.title || "Ohne Titel"}“ wird gelöscht, auch wo er freiwillig angeboten ist. Hausaufgaben daraus bleiben. Der Link funktioniert nicht mehr.` : "Der Plan wird nicht gespeichert."}
          confirmLabel={savedId ? "Löschen" : "Verwerfen"}
          danger
          onCancel={() => setDialog(null)}
          onConfirm={() => void removePlan()}
        />
      )}
      {editingRow && (
        <BlockPickerDialog
          title={`Übungen: ${editingRow.item.text}`}
          selected={editingRow.item.blockIds}
          max={editingRow.item.mix ? LIMITS.mixBlocks : LIMITS.blocks}
          onChange={(ids) => setBlocks(editingRow.key, ids)}
          onClose={() => setEditing(null)}
        />
      )}
      {toast.element}
      {distribute.element}
    </>
  );
}
