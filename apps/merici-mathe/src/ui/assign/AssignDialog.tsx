// Dialog „Verteilen“ – für alle drei Arten gleich (Übungen aus dem Katalog, Aufgabenserie, Trainingsplan):
// Klasse(n) (die einzige bzw. vorgegebene ist vorgewählt), dann „Freiwillig anbieten“ (freiwillig, „Zum Üben“) ODER
// Hausaufgabe bis zur Unterrichtsstunde am … (To-do mit Termin). Bei Übungen als Hausaufgabe zusätzlich die Anzahl je Übung.
// Ist der Hauptknopf gesperrt, steht der Grund direkt darüber. Fragen zur Zusammenstellung gehören in die Editoren.
//
// Schnittstelle:
//   Eingabe  – what (was verteilt wird), classes (Klassen mit Recht zum Aufgabenstellen), classIds (vorgewählt),
//              releasedIn (Klassen, in denen es schon ganz freigegeben ist). Termin-Vorschläge aus den Unterrichtstagen
//              der Klassen (ClassInfo.lessonDays, auf der Klassenseite eingestellt): Termin = Tag der Unterrichtsstunde.
//              Mehrere Klassen mit verschiedenen Tagen: je Klasse der passende Termin (DistributeRequest.dueDates).
//   Ausgabe  – onSubmit(request: DistributeRequest) bzw. onRevoke(classIds); was damit passiert, entscheidet der Aufrufer
//              (useDistribute). Wirft onSubmit, zeigt der Dialog den Fehler.
import { useEffect, useState, type FormEvent } from "react";
import { CheckChips, Segment } from "@schule/kern/src/ui/controls";
import { CalendarDays, Check, ChevronRight, ClipboardCheck, ClipboardList, Info, LockOpen, Plus } from "lucide-react";
import { CHILD_COUNTS, type ClassInfo, type ClassUse, type DistributeMode, type DistributeRequest, type SheetCountBy, type StudentInfo } from "../../shared/api-types";
import { Dialog, ErrorBox, formatClassName, notifyClassesChanged, todayIso } from "@schule/kern/src/ui/common";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import { api, errorMessage } from "../../api";
import { examApi } from "../../api-exam";
import { settingsText } from "../exam/TeacherTestEditor";
import { DEFAULT_EXAM_SETTINGS, type ExamSettings } from "../../shared/exam-types";
import { SCHOOL_WEEKDAYS, WEEKDAY_SHORT } from "@schule/kern/src/shared/schedule";
import { istRaetsel, nurRaetsel } from "@schule/kern/src/shared/raetsel";
import { CountPicker } from "@schule/kern/src/ui/editor/count";
import { plural, summarize } from "./catalog";
import { assignService, classList, distinctSuggestions, dueSuggestions, isLessonDay, shortDue, type DueSlot } from "@schule/kern/src/ui/assign/service";
import { KidsPreview } from "@schule/kern/src/ui/assign/KidsPreview";
import { blockTitle } from "../Book";
import { useNarrow } from "@schule/kern/src/ui/editor/ui";
import { isUntitled } from "@schule/kern/src/ui/editor/autosave";
import { FormulaHint } from "../content/TeacherText";
import { KidPicker, kidsText, OverlapLine } from "@schule/kern/src/ui/assign/KidPicker";
import { useWorkshopVersion, withdrawnTitle } from "@schule/luecken/src/ui/workshopLoader";
import { profil } from "@schule/kern/src/shared/profil";
import { href, navigate } from "../router";
import { punkteText } from "../exam/TeacherExamData";

/** Was verteilt wird (label = Überschrift, z. B. „Kapitel 1 · Natürliche Zahlen“, „„Runden““, „3 Übungen“) */
export type DistributeWhat =
  | { type: "blocks"; blockIds: string[]; label: string }
  /** test: vorbereiteter Test (Aufgabenserie mit kind "test"): nur „Für“ und „Test anlegen“ */
  | { type: "series"; id: string; title: string; count: number; label: string; test?: boolean }
  | { type: "plan"; id: string; title: string; entries: number; label: string };

export interface AssignDialogProps {
  what: DistributeWhat;
  /** Klassen, in denen die Lehrkraft Aufgaben stellen darf */
  classes: readonly ClassInfo[];
  /** vorgewählte Klasse(n), meist die aktuelle */
  classIds: readonly string[];
  /** Klassen, in denen das Verteilte schon (ganz) freigegeben ist – bei Serie/Plan lädt der Dialog das selbst */
  releasedIn?: readonly string[];
  /** Übungen: kurzer Stand je Klasse („frei“, „HA bis Do 1.10.“) – bei Serie/Plan lädt der Dialog das selbst */
  states?: Readonly<Record<string, string>>;
  /** label: neue Überschrift, falls der Entwurf im Dialog benannt wurde */
  onSubmit: (request: DistributeRequest, label?: string) => Promise<void>;
  onRevoke?: (classIds: string[]) => Promise<void>;
  onClose: () => void;
  /** vorausgefüllter Hinweis an die Kinder (z. B. „Bitte auf Stufe mittel üben.“ aus dem Lernstand) */
  initialNote?: string;
  /** vorgewählte Kinder (Hausaufgabe an einzelne Kinder, nur bei genau einer Klasse) */
  initialStudentIds?: readonly string[];
  /** vorgewählte Art, z. B. „Als Hausaufgabe …“ im Plan-Editor */
  initialMode?: DistributeMode;
}

const MODE_TEXT: Record<DistributeMode, { name: string; line: string }> = {
  release: { name: "Freiwillig anbieten", line: "ohne Termin · bei den Schüler:innen unter „Von deiner Lehrkraft“" },
  homework: { name: "Hausaufgabe", line: "mit Termin · mit „erledigt“" },
};

export function ModeIcon({ mode, size = 18 }: { mode: DistributeMode; size?: number }) {
  const Icon = mode === "homework" ? ClipboardCheck : LockOpen;
  return <Icon size={size} aria-hidden="true" />;
}

/** Termin: ein Platz („nächste Stunde“ …, je Klasse ein Datum) oder ein freies Datum (für alle gleich) */
export type DueChoice = { slot: DueSlot } | { date: string | null };

/** Anzahl je Übung bei Hausaufgaben („Ich gebe vor“, „Mindestens“): die Auswahl der Kinder (3 · 5 · 10) und 6, der bisherige Standard */
const HOMEWORK_COUNTS = [...CHILD_COUNTS, 6].sort((a, b) => a - b);

const SLOTS: DueSlot[] = ["next", "second", "week"];
const SLOT_HINT: Record<DueSlot, string> = { next: "nächste Stunde", second: "übernächste Stunde", week: "in einer Woche" };

const lessonDaysOf = (item: ClassInfo | undefined) => item?.lessonDays ?? [];

/** Datum eines Termins für eine Klasse (Platz → Unterrichtsstunde bzw. Schultag, sonst das freie Datum) */
export const dueFor = (choice: DueChoice, item: ClassInfo | undefined, today: string) => dueOf(choice, item, today);

function dueOf(choice: DueChoice, item: ClassInfo | undefined, today: string): string | null {
  if ("date" in choice) return choice.date;
  return dueSuggestions(today, lessonDaysOf(item)).find((entry) => entry.slot === choice.slot)?.iso ?? null;
}

/** Unterrichtsstunden einer Klasse direkt im Dialog wählen (speichert an der Klasse; Auswahl im Dialog bleibt) */
function LessonDaysInline({ item, onSaved }: { item: ClassInfo; onSaved: (item: ClassInfo) => void }) {
  const [days, setDays] = useState<number[]>(() => item.lessonDays ?? []);
  const [state, setState] = useState<"saving" | "saved" | { error: string } | null>(null);
  async function toggle(day: number) {
    const before = days;
    const next = days.includes(day) ? days.filter((entry) => entry !== day) : [...days, day].sort((a, b) => a - b);
    setDays(next);
    setState("saving");
    try {
      const saved = await api.setLessonDays(item.id, next);
      onSaved(saved);
      notifyClassesChanged();
      setState("saved");
    } catch (err) {
      setDays(before);
      setState({ error: errorMessage(err) });
    }
  }
  return (
    <div className="vt-days">
      <span className="vt-days-label"><CalendarDays size={16} aria-hidden="true" /> {profil.stunden} der {formatClassName(item.name)}:</span>
      <CheckChips className="vt-days-chips" aria-label={`${profil.stunden} der ${formatClassName(item.name)}`} values={days} disabled={state === "saving"} onToggle={(day) => void toggle(day)} options={SCHOOL_WEEKDAYS.map((day) => ({ value: day, label: WEEKDAY_SHORT[day] }))} />
      {state === "saved" && <span className="state-ok" role="status"><Check size={15} strokeWidth={3} aria-hidden="true" /> gespeichert</span>}
      {state && typeof state === "object" && <span className="state-error" role="alert">{state.error}</span>}
      {!days.length && state !== "saved" && <span className="hint-text muted small-print">Ohne {profil.stunden} sehen die Schüler:innen nur das Datum.</span>}
    </div>
  );
}

export function DueChips({ choice, chosen, today, onChange, askDays, onDays, minDue, dueByClass }: {
  choice: DueChoice;
  /** frühester erlaubter Termin (läuft dieselbe Übung schon als Hausaufgabe: nie davor) */
  minDue?: string | null;
  chosen: readonly ClassInfo[];
  today: string;
  onChange: (choice: DueChoice) => void;
  /** Klassen ohne Unterrichtsstunden: Wochentage direkt hier wählen */
  askDays?: readonly ClassInfo[];
  onDays?: (item: ClassInfo) => void;
  /** tatsächlich gesendeter Termin je Klasse (nach Abgleich mit laufender Hausaufgabe) */
  dueByClass?: Readonly<Record<string, string | null>>;
}) {
  const [custom, setCustom] = useState(() => "date" in choice);
  const withDays = chosen.filter((item) => lessonDaysOf(item).length > 0);
  const withoutDays = chosen.filter((item) => lessonDaysOf(item).length === 0);
  // gleiche Vorschläge für alle gewählten Klassen → Chips mit Datum; sonst Plätze und darunter der Termin je Klasse
  const lists = chosen.map((item) => dueSuggestions(today, lessonDaysOf(item)));
  const uniform = lists.every((list) => list.every((entry, index) => entry.iso === lists[0][index].iso));
  const shown = uniform ? distinctSuggestions(lists[0] ?? dueSuggestions(today)) : SLOTS.map((slot) => ({ slot, iso: "", hint: SLOT_HINT[slot] }));
  const allLessons = chosen.length > 0 && withoutDays.length === 0;
  const slot = "slot" in choice ? choice.slot : null;
  const date = "date" in choice ? choice.date : null;
  const offDays = date ? withDays.filter((item) => !isLessonDay(date, lessonDaysOf(item))) : [];
  return (
    <div className="vt-row">
      <span className="vt-label">{allLessons ? `Bis zur ${profil.stunde} am …` : "Bis wann?"}</span>
      <div className="vt-chips">
        {shown.map((item) => {
          const early = !!minDue && uniform && !!item.iso && item.iso < minDue;
          const on = !custom && slot === item.slot && !early;
          return (
            <button key={item.slot} type="button" className={"chip vt-due" + (on ? " on" : "")} aria-pressed={on} disabled={early} onClick={() => { setCustom(false); onChange({ slot: item.slot }); }}>
              {uniform ? <><span>bis {shortDue(item.iso)}</span><span className="vt-due-hint">{item.hint}</span></> : <span>{item.hint}</span>}
            </button>
          );
        })}
        <button type="button" className={"chip" + (custom ? " on" : "")} aria-pressed={custom} onClick={() => { setCustom(true); onChange({ date: dueOf(choice, chosen[0], today) }); }}><CalendarDays size={16} aria-hidden="true" /> Datum</button>
      </div>
      {minDue && !custom && uniform && shown.some((item) => item.iso && item.iso < minDue) && (
        <p className="vt-due-classes" role="status">Nicht vor {shortDue(minDue)}: so lange läuft dieselbe Hausaufgabe schon.</p>
      )}
      {!uniform && !custom && slot && (
        <p className="vt-due-classes">
          {chosen.map((item) => {
            const iso = dueByClass ? dueByClass[item.id] : dueOf(choice, item, today);
            return <span key={item.id}><strong>{formatClassName(item.name)}</strong> bis {iso ? shortDue(iso) : "–"}</span>;
          })}
        </p>
      )}
      {custom && (
        <span className="vt-date-line">
          <input className="vt-date" type="date" aria-label="Datum" value={date ?? ""} min={today} onChange={(event) => onChange({ date: event.target.value || null })} />
          {offDays.length > 0 && <span className="vt-due-off" role="status">kein {profil.tag} der {offDays.map((item) => formatClassName(item.name)).join(", ")}</span>}
        </span>
      )}
      {askDays && askDays.map((item) => <LessonDaysInline key={item.id} item={item} onSaved={onDays!} />)}
    </div>
  );
}

/** Titel einer Hausaufgabe aus mehreren Übungen: Kapitel/Abschnitt bleibt, sonst „Runden + 2 weitere“ statt „3 Übungen“ */
function groupTitle(label: string, blockIds: readonly string[]): string {
  const plain = label.replace(/^„|“$/g, "");
  const title = /^\d+ Übungen$/.test(plain) ? `${blockTitle(blockIds[0])} + ${blockIds.length - 1} weitere` : plain;
  return title.slice(0, 120);
}

/** Stand einer Serie/eines Plans in einer Klasse als kurzer Text („freiwillig · HA bis Do 1.10.“) */
export function classUseText(use: ClassUse | undefined): string | null {
  if (!use) return null;
  const parts: string[] = [];
  if (use.released) parts.push("freiwillig");
  if (use.homework) parts.push(use.homework.open ? `Hausaufgabe${use.homework.due ? " bis " + shortDue(use.homework.due) : ""}` : "Hausaufgabe vorbei");
  return parts.length ? parts.join(" · ") : null;
}

export function AssignDialog({ what, classes: classesProp, classIds: preselected, releasedIn: releasedProp, states, onSubmit, onRevoke, onClose, initialNote, initialStudentIds, initialMode }: AssignDialogProps) {
  // Unterrichtsstunden, die im Dialog gewählt wurden (gespeichert an der Klasse); Klassen, die beim Öffnen noch keine hatten
  const [savedDays, setSavedDays] = useState<Record<string, number[]>>({});
  const [askFor] = useState(() => new Set(classesProp.filter((item) => !item.lessonDays?.length).map((item) => item.id)));
  const classes = classesProp.map((item) => (savedDays[item.id] ? { ...item, lessonDays: savedDays[item.id] } : item));
  // vorgewählt: die übergebene Klasse, sonst die einzige
  const [classIds, setClassIds] = useState<string[]>(() => { const first = preselected.length ? [...preselected] : classes.length === 1 ? [classes[0].id] : []; return what.type === "series" && what.test ? first.slice(0, 1) : first; });
  const narrow = useNarrow("(max-width: 1023px)");
  const [mode, setMode] = useState<DistributeMode>(initialMode ?? (what.type === "plan" && !initialStudentIds?.length ? "release" : "homework"));
  const [today] = useState(todayIso);
  const [due, setDue] = useState<DueChoice>({ slot: "next" });
  // Anzahl je Übung wie im Plan; Vorgabe bei Hausaufgaben: mindestens 6 (sichere Menge, mehr darf)
  const [countRule, setCountRule] = useState<{ countBy: SheetCountBy; count: number }>({ countBy: "min", count: 6 });
  // Beispiele („So geht’s“): Standard an; aus z. B. kurz vor einer Klassenarbeit (nur bei Übungen; im Plan gilt dessen Einstellung)
  const [examples, setExamples] = useState(true);
  const [note, setNote] = useState(initialNote ?? "");
  useUngespeichert(note.trim() !== (initialNote ?? "").trim());
  const [noteOpen, setNoteOpen] = useState(!!initialNote);
  const [uses, setUses] = useState<ClassUse[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Entwurf ohne Titel: hier benennen (freiwillig, blockiert nicht); gespeichert wird beim Verteilen
  const untitled = what.type !== "blocks" && isUntitled(what.title);
  const [name, setName] = useState("");
  const [savedName, setSavedName] = useState<string | null>(null);
  const label = name.trim() ? `„${name.trim()}“` : what.label;
  const shown: DistributeWhat = what.type !== "blocks" && name.trim() ? { ...what, title: name.trim(), label } : what;

  // Serie/Plan: Stand je Klasse (frei? HA?)
  useEffect(() => {
    if (what.type === "blocks") return;
    let live = true;
    assignService.usage().then((usage) => {
      if (live) setUses((what.type === "series" ? usage.series : usage.plans)[what.id] ?? []);
    }).catch(() => { if (live) setUses([]); });
    return () => { live = false; };
  }, [what.type, what.type === "blocks" ? "" : what.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Übungen dahinter zurückgezogen (Werkstatt)? Die Schüler:innen sehen sie nicht – im Dialog sichtbar warnen
  useWorkshopVersion();
  const [seriesIds, setSeriesIds] = useState<string[] | null>(null);
  // Test (vorbereitet im Editor): Einstellungen und Punkte aus dem Blatt, nur für eine Klasse
  const exam = what.type === "series" && !!what.test;
  const [testSheet, setTestSheet] = useState<{ settings: ExamSettings; points: number[]; count: number } | null>(null);
  useEffect(() => {
    if (what.type !== "series") return;
    let live = true;
    api.worksheet(what.id).then((sheet) => {
      if (!live) return;
      setSeriesIds(sheet.items.map((item) => item.blockId));
      if (sheet.kind === "test") {
        const points = sheet.items.map((item, index) => sheet.exam?.points[index] ?? Math.max(1, item.task.steps.length));
        setTestSheet({ settings: { ...DEFAULT_EXAM_SETTINGS, ...(sheet.exam?.settings ?? {}) }, points, count: sheet.items.length });
      }
    }).catch(() => { if (live) setSeriesIds(null); });
    return () => { live = false; };
  }, [what.type, what.type === "series" ? what.id : ""]); // eslint-disable-line react-hooks/exhaustive-deps
  // Plan: Übungen aller Einträge (auch gemischter) – für den Rückzug-Hinweis wie bei Übungen und Serien
  const [planIds, setPlanIds] = useState<{ ids: string[]; allGone: boolean; gone: number; total: number } | null>(null);
  useEffect(() => {
    if (what.type !== "plan") return;
    let live = true;
    api.sheets().then((sheets) => {
      const sheet = sheets.find((entry) => entry.id === what.id);
      // blockIds der Liste enthalten auch die Übungen der Serien-Einträge; „alles zurückgezogen“ nur, wenn kein Eintrag mehr übrig ist
      if (live) setPlanIds(sheet ? { ids: sheet.blockIds ?? [], allGone: sheet.entries === 0 && (sheet.withdrawnEntries ?? 0) > 0, gone: sheet.withdrawnEntries ?? 0, total: (sheet.entries ?? 0) + (sheet.withdrawnEntries ?? 0) } : null);
    }).catch(() => { if (live) setPlanIds(null); });
    return () => { live = false; };
  }, [what.type, what.type === "plan" ? what.id : ""]); // eslint-disable-line react-hooks/exhaustive-deps
  const contentIds = what.type === "blocks" ? what.blockIds : what.type === "series" ? seriesIds ?? [] : planIds?.ids ?? [];
  const goneCount = contentIds.filter((id) => !!withdrawnTitle(id)).length;
  // Plan: Einträge, die den Kindern fehlen (zurückgezogene Übungen, gelöschte oder ganz zurückgezogene Serien)
  const goneEntries = what.type === "plan" ? planIds?.gone ?? 0 : 0;
  // Plan: nach Einträgen (ein Eintrag mit gelöschter oder intakter Serie zählt mit), sonst nach Übungen
  const allGone = what.type === "plan" ? !!planIds?.allGone : contentIds.length > 0 && goneCount === contentIds.length;
  // welche Übungen (Titel), damit die Lehrkraft sie im Plan/der Serie wiederfindet
  const goneNames = [...new Set(contentIds.map((id) => withdrawnTitle(id)?.replace(/ \(zurückgezogen\)$/, "")).filter(Boolean))];
  const goneTitles = goneNames.slice(0, 3).join(", ") + (goneNames.length > 3 ? " …" : "");

  // Läuft dieselbe Übung schon als Hausaufgabe? Dann deutlich warnen, nur mit Bestätigung verteilen und den Termin nie
  // vor den laufenden legen (keine stille zweite Hausaufgabe)
  const [running, setRunning] = useState<Record<string, { due: string | null; titles: string[] }>>({});
  const [confirmTwice, setConfirmTwice] = useState(false);
  const blockKey = what.type === "blocks" ? what.blockIds.join(",") : "";
  useEffect(() => {
    if (what.type !== "blocks") return;
    let live = true;
    Promise.all(classIds.map(async (id) => [id, await assignService.status(id).catch(() => null)] as const)).then((list) => {
      if (!live) return;
      const next: Record<string, { due: string | null; titles: string[] }> = {};
      for (const [id, status] of list) {
        if (!status) continue;
        const hits = what.blockIds.filter((blockId) => status.blocks[blockId]?.homework?.open);
        if (!hits.length) continue;
        const dues = hits.map((blockId) => status.blocks[blockId]!.homework!.due).filter((d): d is string => !!d).sort();
        next[id] = { due: dues.at(-1) ?? null, titles: hits.map((blockId) => blockTitle(blockId)) };
      }
      setRunning(next);
    });
    return () => { live = false; };
  }, [blockKey, classIds.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  // Hausaufgabe an einzelne Kinder (nur bei genau einer Klasse): Auswahl, Kinder der Klasse, Überschneidung je Kind
  const [forKids, setForKids] = useState(() => !!initialStudentIds?.length);
  const [kids, setKids] = useState<string[]>(() => [...(initialStudentIds ?? [])]);
  const [students, setStudents] = useState<{ classId: string; list: StudentInfo[] } | null>(null);
  const [overlaps, setOverlaps] = useState<{ studentId: string; dueDate: string | null }[]>([]);
  const [onOverlap, setOnOverlap] = useState<"skip" | "add">("skip");
  const soleClass = classIds.length === 1 ? classIds[0] : null;
  const kidsPossible = mode === "homework" && !exam && !!soleClass;
  useEffect(() => {
    if (!soleClass || mode !== "homework" || students?.classId === soleClass) return;
    let live = true;
    api.classStudents(soleClass).then((list) => {
      if (!live) return;
      setStudents({ classId: soleClass, list });
      // andere Klasse: nur Kinder dieser Klasse bleiben gewählt
      setKids((current) => current.filter((id) => list.some((kid) => kid.id === id)));
    }).catch(() => { if (live) setStudents({ classId: soleClass, list: [] }); });
    return () => { live = false; };
  }, [soleClass, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const classKids = students && students.classId === soleClass ? students.list : null;
  // alle angetippt = ganze Klasse
  const allKids = !!classKids && classKids.length > 0 && classKids.every((kid) => kids.includes(kid.id));
  const kidsMode = kidsPossible && forKids && !allKids;
  const targetKey = what.type === "blocks" ? "b:" + what.blockIds.join(",") : what.type + ":" + what.id;
  useEffect(() => {
    if (!kidsMode || !soleClass || !kids.length) { setOverlaps([]); return; }
    let live = true;
    const timer = window.setTimeout(() => {
      const target = what.type === "blocks" ? { type: "blocks" as const, blockIds: what.blockIds } : what.type === "series" ? { type: "series" as const, worksheetId: what.id } : { type: "plan" as const, sheetId: what.id };
      api.assignOverlap({ classId: soleClass, target, studentIds: kids, today }).then((result) => { if (live) setOverlaps(result.overlaps); }).catch(() => { if (live) setOverlaps([]); });
    }, 250);
    return () => { live = false; window.clearTimeout(timer); };
  }, [kidsMode, soleClass, kids.join(","), targetKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const skippedKids = kidsMode && onOverlap === "skip" ? overlaps.map((o) => o.studentId).filter((id) => kids.includes(id)) : [];
  const kidCount = kids.length - skippedKids.length;

  const releasedIn = releasedProp ?? (uses ?? []).filter((use) => use.released).map((use) => use.classId);
  const who = classList(classIds, classes);
  const alreadyFree = !exam && mode === "release" && classIds.length > 0 && classIds.every((id) => releasedIn.includes(id));

  const chosen = classIds.map((id) => classes.find((item) => item.id === id)).filter((item): item is ClassInfo => !!item);
  const atLesson = chosen.length > 0 && chosen.every((item) => lessonDaysOf(item).length > 0);
  const dueByClass = Object.fromEntries(chosen.map((item) => {
    const proposed = dueOf(due, item, today);
    // einzelne Kinder: die Überschneidung prüft der Dialog je Kind (Überspringen/Trotzdem), der Termin bleibt
    const runningDue = kidsMode ? null : running[item.id]?.due ?? null;
    return [item.id, proposed && runningDue && proposed < runningDue ? runningDue : proposed];
  }));
  const runningHere = mode === "homework" && !kidsMode ? chosen.filter((item) => running[item.id]) : [];
  const dueDate = chosen.length ? dueByClass[chosen[0].id] : dueOf(due, undefined, today);
  const perClass = chosen.some((item) => dueByClass[item.id] !== dueDate);
  const dueDates = perClass ? Object.fromEntries(Object.entries(dueByClass).filter((entry): entry is [string, string] => !!entry[1])) : undefined;

  const request: DistributeRequest = {
    target: what.type === "blocks" ? { type: "blocks", blockIds: what.blockIds } : what.type === "series" ? { type: "series", worksheetId: what.id } : { type: "plan", sheetId: what.id },
    mode,
    classIds,
    ...(mode === "homework" ? {
      dueDate,
      ...(dueDates ? { dueDates } : {}),
      count: countRule.count,
      ...(what.type === "blocks" ? { countBy: countRule.countBy } : {}),
      ...(what.type === "blocks" && !examples ? { examples: false } : {}),
      note: note.trim() || undefined,
      ...(what.type === "blocks" && what.blockIds.length > 1 ? { title: groupTitle(what.label, what.blockIds) } : {}),
      ...(kidsMode ? { studentIds: kids, onOverlap } : {}),
    } : {}),
  };

  const blocked = allGone ? "Alle Übungen sind zurückgezogen. Die Schüler:innen würden nichts sehen."
    : !classIds.length ? "Wähle oben eine Klasse."
    : exam && classIds.length !== 1 ? "Ein Test gilt für genau eine Klasse."
    : exam && !testSheet ? "Der Test wird noch geladen."
    : !exam && mode === "homework" && !dueDate ? "Wähle, bis wann."
    : kidsMode && !kids.length ? "Wähle mindestens eine Schüler:in."
    : kidsMode && kidCount <= 0 ? "Alle haben das schon offen."
    : runningHere.length > 0 && !confirmTwice ? "Läuft schon als Hausaufgabe. Bitte bestätigen."
    : null;

  // Gründe, die das Banner oben schon ausführlich nennt (zurückgezogen, läuft schon), nicht noch einmal in der Fußzeile
  const footHint = allGone || (runningHere.length > 0 && !confirmTwice && blocked?.startsWith("Läuft schon")) ? null : blocked;

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (blocked) { setError(blocked); return; }
    if (alreadyFree) return;
    setBusy(true);
    setError(null);
    if (exam && testSheet && what.type === "series") {
      try {
        const created = await examApi.create({ classId: classIds[0], worksheetId: what.id, settings: testSheet.settings, points: testSheet.points });
        notifyClassesChanged();
        onClose();
        navigate(href.teacherExam(created.classId, created.id));
      } catch (err) {
        setError(errorMessage(err));
        setBusy(false);
      }
      return;
    }
    try {
      const title = name.trim();
      if (untitled && title && title !== savedName) {
        await assignService.rename(what as { type: "series" | "plan"; id: string }, title);
        setSavedName(title);
      }
      await onSubmit(request, title ? `„${title}“` : undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  async function revoke() {
    if (!onRevoke) return;
    setBusy(true);
    setError(null);
    try {
      await onRevoke(classIds.filter((id) => releasedIn.includes(id)));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  // Test: nur eine Klasse; beim Wechsel auf „Als Test“ bleibt die erste gewählte
  const toggleClass = (id: string) => { setClassIds((current) => (exam ? [id] : current.includes(id) ? current.filter((item) => item !== id) : [...current, id])); setError(null); };
  const submitLabel = exam ? `Test für ${who || "…"} anlegen`
    : mode === "release" ? `Für ${who || "…"} freiwillig anbieten`
    : kidsMode ? (kidCount > 0 ? `An ${kidsText(kidCount)} verteilen` : "Verteilen")
    : `Hausaufgabe für ${who || "…"}${perClass ? "" : dueDate ? " bis " + shortDue(dueDate) : ""}`;
  const meta = what.type === "blocks"
    ? `${plural(what.blockIds.length, "Übung", "Übungen")}${what.blockIds.length > 1 ? " · " + summarize(what.blockIds) : ""}`
    : what.type === "series" ? `${exam ? "Test" : "Aufgabenserie"} · ${plural(what.count, "Aufgabe", "Aufgaben")}` : `Trainingsplan · ${plural(what.entries, "Eintrag", "Einträge")}`;

  return (
    <Dialog
      title={exam ? `${label} als Test anlegen` : `${label} verteilen`}
      subtitle={meta}
      onClose={onClose}
      wide
      full={narrow}
      className="assign-dialog"
      actions={<>
        {(footHint || alreadyFree) && !busy && <p className="hint dialog-blocked" role="status"><Info size={16} aria-hidden="true" /><span className="hint-text">{footHint ?? "Schon freiwillig angeboten. Nichts zu tun."}</span></p>}
        <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
        <button type="button" className="button primary" disabled={busy || !!blocked || alreadyFree} onClick={() => void submit()}>
          {exam ? <ClipboardList size={20} aria-hidden="true" /> : <ModeIcon mode={mode} size={20} />} {busy ? "Einen Moment …" : submitLabel}
        </button>
      </>}
    >
      {(goneCount > 0 || goneEntries > 0) && (
        <div className="vt-running vt-gone" role="alert">
          <p><Info size={18} aria-hidden="true" /> <strong>{allGone ? (what.type === "series" ? "Alle Übungen dieser Serie sind zurückgezogen" : what.type === "plan" ? "Alle Einträge dieses Plans sind gerade nicht verfügbar" : "Diese Übungen sind zurückgezogen") : what.type === "plan" ? (goneEntries > 0 ? "Dieser Plan enthält Einträge, die gerade nicht verfügbar sind" : "Dieser Plan enthält zurückgezogene Übungen") : `Diese${what.type === "series" ? " Serie" : " Auswahl"} enthält zurückgezogene Übungen`}</strong></p>
          <p className="muted">{allGone ? "Die Schüler:innen sehen sie nicht." : what.type === "plan"
            // Plan: Einträge nennen (wie im Plan-Stand), dazu die zurückgezogenen Übungen
            ? goneEntries > 0
              ? `${goneEntries} von ${planIds?.total ?? goneEntries} Einträgen ${goneEntries === 1 ? "ist" : "sind"} gerade nicht verfügbar${goneTitles ? ` (${goneTitles})` : ""}. Die Schüler:innen sehen ${goneEntries === 1 ? "ihn" : "sie"} nicht, die übrigen Einträge bekommen sie.`
              : `Die Schüler:innen sehen ${goneCount === 1 ? "sie" : "diese"} nicht (${goneTitles || `${goneCount} ${goneCount === 1 ? "Übung" : "Übungen"}`}); die übrigen Einträge bekommen sie.`
            : `Die Schüler:innen sehen sie nicht (${goneCount} von ${contentIds.length}${goneTitles ? `: ${goneTitles}` : ""}); sie bekommen nur den Rest.`}</p>
        </div>
      )}
      {runningHere.length > 0 && (
        <div className="vt-running" role="alert">
          <p><Info size={18} aria-hidden="true" /> <strong>Läuft schon als Hausaufgabe</strong></p>
          <ul>
            {runningHere.map((item) => (
              <li key={item.id}>{formatClassName(item.name)}: {running[item.id].titles.join(", ")}{running[item.id].due ? ` bis ${shortDue(running[item.id].due!)}` : " ohne Termin"}</li>
            ))}
          </ul>
          <p className="muted">Verteilen legt eine zweite Hausaufgabe an. Der Termin liegt nie vor dem laufenden.</p>
          <label className="vt-confirm"><input type="checkbox" checked={confirmTwice} onChange={(event) => setConfirmTwice(event.target.checked)} /> Trotzdem zusätzlich verteilen</label>
        </div>
      )}
      <form className="vt-form" onSubmit={submit}>
        <div className="vt-settings">
          {untitled && (
            <label className="vt-row">
              <span className="vt-label">Titel <span className="muted">noch ohne</span></span>
              <input className="vt-input" value={name} maxLength={120} placeholder="Hier den Entwurf benennen" onChange={(event) => setName(event.target.value)} />
            </label>
          )}
          {classes.length > 0 && (
            <div className="vt-row">
              <span className="vt-label">Klassen</span>
              <CheckChips
                className="vt-chips"
                aria-label="Klassen"
                values={classIds}
                onToggle={toggleClass}
                options={classes.map((item) => ({ value: item.id, label: formatClassName(item.name), sub: (what.type === "blocks" ? states?.[item.id] ?? null : classUseText(uses?.find((use) => use.classId === item.id))) || undefined }))}
              />
            </div>
          )}

          {!exam && (
            <div className="vt-row">
              <span className="vt-label">Wie?</span>
              <div className="vt-kinds two" role="radiogroup" aria-label="Wie">
                {(["release", "homework"] as DistributeMode[]).map((item) => (
                  <button key={item} type="button" role="radio" aria-checked={mode === item} className={"vt-kind" + (mode === item ? " on" : "")} onClick={() => { setMode(item); setError(null); }}>
                    <span className="vt-kind-name"><ModeIcon mode={item} /> {MODE_TEXT[item].name}</span>
                    <span className="vt-kind-line">{MODE_TEXT[item].line}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {exam && (
            <div className="vt-row">
              <span className="vt-label">Test</span>
              {testSheet ? (
                <p className="te-sum-line">
                  <strong>{plural(testSheet.count, "Aufgabe", "Aufgaben")} · {punkteText(testSheet.points.reduce((sum, p) => sum + p, 0))}</strong>
                  <span className="muted">{settingsText(testSheet.settings)}</span>
                  {what.type === "series" && <a href={href.teacherWorksheet(what.id)}>Bearbeiten</a>}
                </p>
              ) : <p className="muted">Der Test wird geladen …</p>}
            </div>
          )}

          {!exam && mode === "homework" && (
            <>
              <DueChips
                choice={due}
                chosen={chosen}
                today={today}
                onChange={(value) => { setDue(value); setError(null); }}
                minDue={runningHere.map((item) => running[item.id]?.due ?? "").filter(Boolean).sort().at(-1) ?? null}
                dueByClass={dueByClass}
                askDays={chosen.filter((item) => askFor.has(item.id))}
                onDays={(item) => setSavedDays((current) => ({ ...current, [item.id]: item.lessonDays ?? [] }))}
              />
              {kidsPossible && (
                <div className="vt-row">
                  <span className="vt-label">Schüler:innen</span>
                  <div className="vt-kids-box">
                    <Segment<"klasse" | "einzeln">
                      aria-label="Schüler:innen"
                      value={kidsMode ? "einzeln" : "klasse"}
                      onChange={(next) => { if (next === "einzeln") { setForKids(true); if (allKids) setKids([]); } else setForKids(false); setError(null); }}
                      options={[{ value: "klasse", label: "Ganze Klasse" }, { value: "einzeln", label: "Einzelne Schüler:innen" }]}
                    />
                    {forKids && !allKids && (
                      <>
                        <KidPicker students={classKids} picked={kids} onChange={(ids) => { setKids(ids); setError(null); }} />
                        {overlaps.length > 0 && classKids && <OverlapLine overlaps={overlaps} students={classKids} choice={onOverlap} onChoice={setOnOverlap} />}
                      </>
                    )}
                  </div>
                </div>
              )}
              {what.type === "blocks" && (
                <div className="vt-row vt-count-row">
                  <span className="vt-label">Anzahl</span>
                  {!nurRaetsel(what.blockIds) && <CountPicker perBlock value={countRule} choices={HOMEWORK_COUNTS} onPick={(countBy, count) => setCountRule({ countBy, count })} />}
                  {what.blockIds.some(istRaetsel) && <span className="muted">{what.blockIds.length === 1 ? "Ein Rätsel." : nurRaetsel(what.blockIds) ? "Je Übung ein Rätsel." : "Knobelaufgaben: je ein Rätsel."}</span>}
                </div>
              )}
              {what.type === "blocks" && (
                <div className="vt-row vt-examples-row">
                  <span className="vt-label">Beispiele</span>
                  <label className="vt-confirm"><input type="checkbox" checked={examples} onChange={(event) => setExamples(event.target.checked)} /> <span>„So geht’s“ erlauben<span className="muted">, ein ähnliches Beispiel vor dem Lösen</span></span></label>
                </div>
              )}
              {noteOpen
                ? (
                  <label className="vt-row">
                    <span className="vt-label">{kidsMode ? "Notiz" : "Notiz für die Klasse"}</span>
                    <input className="vt-input" value={note} maxLength={140} autoFocus placeholder="z. B. Zur Vorbereitung auf die Klassenarbeit" onChange={(event) => setNote(event.target.value)} />
                    <FormulaHint text={note} help={false} />
                  </label>
                )
                : <button type="button" className="link-button small vt-note-link" onClick={() => setNoteOpen(true)}><Plus size={16} aria-hidden="true" /> {kidsMode ? "Notiz" : "Notiz für die Klasse"}</button>}
            </>
          )}

          {alreadyFree && (
            <p className="vt-done" role="status">
              Schon für {who} freiwillig angeboten.
              {onRevoke && <button type="button" className="button secondary small" disabled={busy} onClick={() => void revoke()}>Nicht mehr anbieten</button>}
            </p>
          )}
          {error && <ErrorBox message={error} />}
        </div>
        {exam ? null : narrow
          ? <details className="kids-fold"><summary><ChevronRight size={18} aria-hidden="true" className="fold-chevron" /> So sehen es die Schüler:innen</summary><KidsPreview what={shown} request={request} atLesson={atLesson} allGone={allGone} /></details>
          : <KidsPreview what={shown} request={request} atLesson={atLesson} allGone={allGone} />}
      </form>
    </Dialog>
  );
}
