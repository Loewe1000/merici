// Lehrkraft: Stand einer Klasse in einem Trainingsplan bzw. einer Aufgabenserie. Plan: Raster wie im Lernstand – Kinder ×
// Zeilen des Plans (gegliedert und einklappbar nach Überschriften, so wie die Kinder sie sehen), Zelle = Stand-Symbol +
// Stufenpunkte (Lernstand der Übung) und darunter die bearbeiteten Aufgaben im Plan (umrahmt = Eintrag erledigt, „x/n“ =
// angefangen); Spalte „Erledigt“ je Kind, Summenzeile unten. Serie: ebenfalls als Raster, Kinder × Aufgaben, Zelle =
// Ergebnis der Aufgabe in der letzten Runde (✓ / 2. / ✕ / –) + Stufenpunkte, Spalte „Letzte Runde“. Zelle antippen → Runden des Kindes
// mit jedem Lösungsversuch (RunLog). Freigabe und Hausaufgabe zählen beide. Oben die drei wichtigsten Zahlen, die
// Aktionen Bearbeiten / Verteilen … / Freigabe zurücknehmen und die Legende hinter „(i)“.
import { useEffect, useState, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, Hourglass, MoreHorizontal, Pencil, Send, TriangleAlert, Undo2, UserX, X } from "lucide-react";
import { TaskHead } from "./AssignmentPage";
import { LEVEL_LABELS, type Level } from "@app/src/content";
import { LEVEL_NAME, STATUS_LABEL, type LsStatus } from "@app/src/shared/lernstand";
import { type ClassInfo, type ItemOverview, type OverviewCell, type OverviewColumn, type StudentInfo } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { Dialog, ErrorBox, formatClassName, Loading, aufgaben, planGoneNote, todayIso } from "./common";
import { shortNames } from "../shared/names";
import { href, type StudentFrom } from "@app/src/ui/router";
import { StudentRuns } from "@app/src/ui/RunLog";
import { StageDots, StatusKey, StatusMark } from "./lernstand/Status";
import { BlockStandDialog, GridScroll } from "./lernstand/LernstandTab";
import { useEntryState } from "./returnTo";
import { accessError } from "./ClassAccess";
import { HomeworkTag, MenuItem, Pop } from "./layout";
import { useRangePreset, wdm } from "./lernstand/parts";
import "./lernstand/lernstand.css";
import "./task.css";
import { countLine, countPlainText } from "./editor/count";
import { assignService } from "./assign/service";
import { assignableClasses, useDistribute } from "./assign/useDistribute";

/** „Di 27.10.“ */
const dayText = (iso: string) => wdm(new Date(iso).toLocaleDateString("sv-SE"));

type StandOf = NonNullable<ItemOverview["stand"]>[string][string];

/** Detail-Dialog: Lernstand mit Symbol und Wort */
function StandMark({ stand }: { stand: StandOf | undefined }) {
  if (!stand) return null;
  return <span className="ov-stand"><StatusMark status={stand.status} />{stand.status !== "offen" && stand.levels.length > 0 && <StageDots levels={stand.levels} sure={stand.sure} compact />}</span>;
}

/** Anzahl in Klartext: „Kind wählt 3, 5 oder 10“, „6 Aufgaben“, „mindestens 8 Aufgaben“, „gemischt: …“, „Serie: 8 Aufgaben“ */
function columnMeta(column: OverviewColumn): string {
  if (column.kind === "series") return `Serie: ${aufgaben(column.count ?? 0)}`;
  if (column.kind === "kurs") return `Kurs: ${column.count ?? 0} Level`;
  if (column.kind === "task") return column.level ? LEVEL_LABELS[column.level] : "";
  const rules = column.rules;
  const count = !rules ? "" : countLine(rules);
  return column.kind === "mix" ? "" : count;
}

/** Erklärung gemischter Spalten als eine Zeile unter der Tabelle (statt im Spaltenkopf) */
function mixNote(columns: readonly OverviewColumn[]): string | null {
  const mix = columns.find((c) => c.kind === "mix");
  if (!mix) return null;
  const plain = mix.rules ? countPlainText(mix.rules) : "";
  const what = !plain ? "Aufgaben aus allen Übungen des Plans." : mix.rules?.countBy === "child" ? `Das ${plain} aus allen Übungen des Plans.` : `${plain} aus allen Übungen des Plans.`;
  return `Gemischt: ${what}`;
}

function cellWords(column: OverviewColumn, cell: OverviewCell | undefined): string {
  if (!cell) return "offen";
  if (column.kind === "task") {
    const outcome = cell.outcome === "first" ? "im 1. Versuch richtig" : cell.outcome === "second" ? "im 2. Versuch richtig" : "nicht gelöst";
    return `${outcome}, Stufe ${LEVEL_LABELS[cell.level]}`;
  }
  if (column.kind === "kurs") return `${cell.done ? "erledigt" : "angefangen"}, ${cell.tasks} von ${column.count ?? cell.tasks} Level geschafft, zuletzt am ${dayText(cell.last)}`;
  const tasks = column.rules?.countBy === "min" ? `${cell.tasks} von mindestens ${aufgaben(column.rules.count)}` : aufgaben(cell.tasks);
  return `${cell.done ? "erledigt" : "angefangen"}, ${tasks}, ${cell.rounds === 1 ? "1 Runde" : `${cell.rounds} Runden`}, zuletzt Stufe ${LEVEL_LABELS[cell.level]} am ${dayText(cell.last)}`;
}

/** Überschriften-Gruppen über den Spalten (aufeinanderfolgende Spalten mit gleicher Überschrift) */
function groupsOf(columns: readonly OverviewColumn[]) {
  const groups: { section: string; span: number; start: number }[] = [];
  columns.forEach((column, index) => {
    const last = groups.at(-1);
    if (last && last.section === column.section) last.span++;
    else groups.push({ section: column.section, span: 1, start: index });
  });
  return groups;
}

export function ItemOverviewPage({ classId, kind, id, classes }: { classId: string; kind: "plan" | "series"; id: string; classes: ClassInfo[] | null }) {
  const [data, setData] = useState<ItemOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ studentId: string; columnKey: string } | null>(null);
  const load = () => {
    setError(null);
    (kind === "plan" ? api.planOverview(classId, id, todayIso()) : api.seriesOverview(classId, id, todayIso()))
      .then(setData)
      .catch((err) => setError(accessError(err)));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [classId, kind, id]);
  const assignable = assignableClasses(classes, classId);
  const distribute = useDistribute({ classes: assignable, onChanged: load, backTo: classId });

  const plan = kind === "plan";
  const listName = plan ? "Trainingsplan" : "Aufgabenserie";
  const info = classes?.find((item) => item.id === classId) ?? data?.classInfo ?? null;
  const className = info ? formatClassName(info.name) : "Klasse";
  if (error) return <div className="ls-embedded task-page"><TaskHead classId={classId} kicker={listName} title="…" /><ErrorBox message={error} onRetry={load} /></div>;
  if (!data) return <div className="ls-embedded task-page"><TaskHead classId={classId} kicker={listName} title="…" /><Loading /></div>;

  const { columns, cells } = data;
  const short = shortNames(data.students);
  // nur Hausaufgabe an einzelne Kinder: die anderen zählen nicht (grau unten, „—“)
  const kidsOnly = data.homeworkKids ? new Set(data.homeworkKids) : null;
  const students = kidsOnly ? data.students.filter((student) => kidsOnly.has(student.id)) : data.students;
  const without = kidsOnly ? data.students.filter((student) => !kidsOnly.has(student.id)) : [];
  const cellOf = (studentId: string, key: string): OverviewCell | undefined => cells[studentId]?.[key];
  const doneOf = (studentId: string) => columns.filter((column) => cellOf(studentId, column.key)?.done).length;
  const allDone = students.filter((student) => columns.length > 0 && doneOf(student.id) === columns.length);
  const startedList = students.filter((student) => cells[student.id] && Object.keys(cells[student.id]).length > 0);
  const never = students.filter((student) => !student.hasLoggedIn);
  const canEdit = assignable.some((item) => item.id === classId);
  // „Bearbeiten“: Editor mit Rückweg in diese Seite der Klasse
  const editHref = plan ? href.teacherSheet(data.id, href.teacherPlanOverview(classId, data.id)) : href.teacherWorksheet(data.id, href.teacherSeriesOverview(classId, data.id));
  const goneColumns = plan ? 0 : columns.filter((column) => column.withdrawn).length;
  const count = plan ? `${columns.length} ${columns.length === 1 ? "Eintrag" : "Einträge"}${columns.length === 0 ? " (Übungen zurückgezogen)" : ""}` : `${columns.length} ${columns.length === 1 ? "Aufgabe" : "Aufgaben"}${goneColumns ? ` (${goneColumns} zurückgezogen)` : ""}`;
  /** noch nicht fertig (Plan: nicht alles geschafft; Serie: noch nicht bearbeitet) */
  const open = plan ? students.filter((student) => !allDone.includes(student)) : students.filter((student) => !startedList.includes(student));

  async function revoke() {
    try {
      await assignService.revokeItem(classId, plan ? { sheetId: data!.id } : { worksheetId: data!.id });
      setNotice(`„${data!.title}“ wird ${className} nicht mehr freiwillig angeboten.`);
      load();
    } catch (err) { setError(errorMessage(err)); }
  }
  const openDistribute = () => distribute.open(
    plan ? { type: "plan", id: data.id, title: data.title, entries: columns.length, label: `„${data.title}“` } : { type: "series", id: data.id, title: data.title, count: columns.length, label: `„${data.title}“` },
    { classIds: [classId] },
  );

  return (
    <div className="ls-embedded task-page ov-page">
      <TaskHead
        classId={classId}
        kicker={<>{listName}{data.released && <span className="task-kicker-sub">· freiwillig</span>}{data.homework && <HomeworkTag due={data.homework.due} open={data.homework.open} />}</>}
        title={data.title}
        meta={<span>{count}</span>}
        actions={(
          <>
            {canEdit && (
              <Pop label="Weitere Aktionen" className="head-more" button={<MoreHorizontal size={22} />}>
                {(close) => (
                  <>
                    <MenuItem icon={<Send size={18} />} label="Verteilen …" onClick={() => { close(); openDistribute(); }} />
                    {data.released && <MenuItem icon={<Undo2 size={18} />} label="Nicht mehr anbieten" onClick={() => { close(); void revoke(); }} />}
                  </>
                )}
              </Pop>
            )}
            <a className="button secondary small" href={editHref}><Pencil size={17} aria-hidden="true" /> Bearbeiten</a>
          </>
        )}
      />
      {notice && <p className="notice notice-ok" role="status"><Check size={18} aria-hidden="true" /> {notice}</p>}
      {plan && !!data.withdrawnEntries && (
        <p className="notice notice-warn" role="status"><TriangleAlert size={18} aria-hidden="true" /> {planGoneNote(data.withdrawnEntries)}</p>
      )}

      {students.length > 0 && (
        <section className="ls-card task-sum-card">
          <div className="ls-hw-sum-row">
            <div className="ls-hw-big"><b>{plan ? allDone.length : startedList.length}</b><span>von {students.length} {students.length === 1 ? "Schüler:in hat" : "Schüler:innen haben"} {plan ? "alles erledigt" : "die Serie bearbeitet"}</span></div>
            <ul className="ls-hw-counts-big">
              {plan && <li className="late"><Hourglass size={16} aria-hidden="true" /><b>{startedList.length - allDone.length}</b> angefangen</li>}
              <li className="missed"><UserX size={16} aria-hidden="true" /><b>{students.length - startedList.length}</b> noch nicht begonnen</li>
              {never.length > 0 && <li className="muted">davon {never.length} noch nie angemeldet</li>}
            </ul>
          </div>
          <span className="ls-hw-bar task-bar"><i style={{ width: `${((plan ? allDone.length : startedList.length) / Math.max(1, students.length)) * 100}%` }} /></span>
          {open.length > 0 && open.length < students.length && (
            <p className="task-missing"><b>{plan ? "Noch nicht fertig" : "Fehlt noch"}:</b> {open.map((student) => short.get(student.id) ?? student.name).join(", ")}</p>
          )}
        </section>
      )}

      {students.length === 0 && <p className="muted">Noch keine Schüler:innen in dieser Klasse.</p>}
      {columns.length === 0 && <p className="muted">{plan ? "In diesem Plan gibt es gerade nichts zu üben: Die Übungen sind zurückgezogen." : "Diese Serie hat keine Aufgaben."}</p>}
      {plan && students.length > 0 && columns.length > 0 && (
        <PlanGrid classId={classId} data={data} students={[...students.filter((student) => student.hasLoggedIn), ...never]} without={without}
          onCell={(studentId, columnKey) => setDetail({ studentId, columnKey })} />
      )}
      {!plan && students.length > 0 && columns.length > 0 && (
        <SeriesGrid classId={classId} data={data} students={[...students.filter((student) => student.hasLoggedIn), ...never]} without={without}
          onCell={(studentId, columnKey) => setDetail({ studentId, columnKey })} />
      )}

      {detail && (() => {
        // Blättern: alle Kinder mit Zelle in dieser Spalte, in Tabellenreihenfolge
        const column = columns.find((item) => item.key === detail.columnKey);
        const list = [...students.filter((student) => student.hasLoggedIn), ...never].filter((student) => cellOf(student.id, detail.columnKey));
        const at = list.findIndex((student) => student.id === detail.studentId);
        if (!column || at < 0) return null;
        const go = (to: number) => setDetail({ studentId: list[to].id, columnKey: detail.columnKey });
        return <CellDialog classId={classId} data={data} student={list[at]} column={column} cell={cellOf(list[at].id, column.key)} stand={data.stand?.[list[at].id]?.[column.key]}
          position={{ index: at, total: list.length, prev: at > 0 ? short.get(list[at - 1].id) ?? list[at - 1].name : null, next: at < list.length - 1 ? short.get(list[at + 1].id) ?? list[at + 1].name : null, go }} onClose={() => setDetail(null)} />;
      })()}
      {distribute.element}
    </div>
  );
}

/** Zahl unter den Stufenpunkten: bearbeitete Aufgaben im Plan – erledigt „11“ (umrahmt), angefangen „3/8“ bzw. „3“ */
function planNumber(column: OverviewColumn, cell: OverviewCell): string {
  if (column.kind === "kurs") return cell.done ? String(cell.tasks) : `${cell.tasks}/${column.count}`;
  if (!cell.done && column.rules && column.rules.countBy !== "child") return `${cell.tasks}/${column.rules.count}`;
  return String(cell.tasks);
}

/** Plan als Raster (dieselben Bausteine und Klassen wie Lernstand → Raster) */
function PlanGrid({ classId, data, students, without, onCell }: {
  classId: string;
  data: ItemOverview;
  /** angemeldete zuerst, nie angemeldete unten */
  students: readonly StudentInfo[];
  /** nur Hausaufgabe an einzelne Kinder: die anderen (zählen nicht) */
  without: readonly StudentInfo[];
  onCell: (studentId: string, columnKey: string) => void;
}) {
  const short = shortNames(data.students);
  const [preset] = useRangePreset();
  const [folded, setFolded] = useEntryState<string[]>(`ov.plan.folded.${data.id}`, []);
  const [standOf, setStandOf] = useState<{ blockId: string; title: string } | null>(null);
  const { columns } = data;
  const cellOf = (studentId: string, key: string): OverviewCell | undefined => data.cells[studentId]?.[key];
  const standFor = (studentId: string, key: string) => data.stand?.[studentId]?.[key];
  const statusOf = (studentId: string, key: string): LsStatus => standFor(studentId, key)?.status ?? "offen";
  const groups = groupsOf(columns).map((group) => ({ ...group, columns: columns.slice(group.start, group.start + group.span), folded: !!group.section && folded.includes(group.section) }));
  const hasSections = groups.some((group) => group.section);
  const foldable = groups.filter((group) => group.section);
  const allFolded = foldable.length > 0 && foldable.every((group) => group.folded);
  const toggle = (section: string) => setFolded((list) => (list.includes(section) ? list.filter((item) => item !== section) : [...list, section]));
  const foldAll = () => setFolded(allFolded ? [] : foldable.map((group) => group.section));
  type Col = { kind: "entry"; column: OverviewColumn; first: boolean } | { kind: "sec"; group: (typeof groups)[number] };
  const cols: Col[] = groups.flatMap((group, g): Col[] => (group.folded ? [{ kind: "sec", group }] : group.columns.map((column, i) => ({ kind: "entry", column, first: i === 0 && g > 0 }))));
  const doneOf = (studentId: string) => columns.filter((column) => cellOf(studentId, column.key)?.done).length;
  const allDone = students.filter((student) => doneOf(student.id) === columns.length).length;
  const colName = (column: OverviewColumn) => (column.kind === "mix" && column.title === "Alles gemischt" ? "Gemischt" : column.title);
  const colTitle = (column: OverviewColumn) => [column.entry ? `Eintrag „${column.entry}“` : null, column.title, columnMeta(column) || null].filter(Boolean).join(" · ");
  const mix = mixNote(columns);

  const sumCell = (student: StudentInfo) => {
    const done = doneOf(student.id);
    const words = `${done} von ${columns.length} ${columns.length === 1 ? "Eintrag" : "Einträgen"} erledigt`;
    return (
      <td className="ls-g-cell ov-g-sum">
        <span className={done === columns.length ? "ov-all" : ""} title={words} aria-label={words}><b>{done}</b> von {columns.length}</span>
        <span className="meter ov-meter" aria-hidden="true"><span style={{ width: Math.round((done / columns.length) * 100) + "%" }} /></span>
      </td>
    );
  };

  const entryCell = (student: StudentInfo, column: OverviewColumn, first: boolean): ReactNode => {
    const cell = cellOf(student.id, column.key);
    const stand = standFor(student.id, column.key);
    // Serien- und Kurs-Zeilen haben keinen Lernstand – dort nur die Zahl; Kurse auch keine Runden zum Aufklappen
    const hasStand = column.kind !== "series" && column.kind !== "kurs";
    const status = statusOf(student.id, column.key);
    // mehrere Übungen in einem Eintrag: je Stufe „mittel: in 2 von 3 Übungen sicher“
    const counts = stand?.count ? stand.levels.map((level) => { const c = stand.count![level]; return c && c[1] ? `${LEVEL_NAME[level]}: in ${c[0]} von ${c[1]} geübten Übungen sicher` : ""; }).filter(Boolean).join(" · ") : "";
    const label = `${student.name}, ${column.title}: ${hasStand ? `${STATUS_LABEL[status]} · ` : ""}${counts ? counts + " · " : ""}im Plan ${cellWords(column, cell)}`;
    const inner = (
      <>
        {hasStand && <StatusMark status={status} word={false} size={status === "hilfe" ? 24 : 20} />}
        {hasStand && stand && status !== "offen" && stand.levels.length > 0 && <StageDots levels={stand.levels} sure={stand.sure} compact />}
        {cell && <span className={"ov-n" + (cell.done ? " done" : "")} aria-hidden="true">{planNumber(column, cell)}</span>}
      </>
    );
    return (
      <td key={column.key} className={"ls-g-cell" + (first ? " first" : "")}>
        {cell && column.kind !== "kurs"
          ? <button type="button" className={"ls-g-cellbtn " + (hasStand ? status : "")} aria-label={label} title={label} onClick={() => onCell(student.id, column.key)}>{inner}</button>
          : <span className={"ls-g-cellbtn ov-g-static " + (hasStand ? status : "")} role="img" aria-label={label} title={label}>{inner}</span>}
      </td>
    );
  };

  return (
    <section className="ls-card ls-gridcard ov-plan-card">
      <div className="ls-card-head">
        <h2 className="ls-card-title">Schüler:innen × Einträge</h2>
      </div>
      <p className="ls-cov-key"><StatusKey stages glossary={false} /></p>
      <p className="ov-plan-key">
        <span><span className="ov-n done">11</span> erledigt</span>
        <span><span className="ov-n">3/8</span> angefangen: 3 von 8</span>
        <span className="muted">Zahl = bearbeitete Aufgaben im Plan · keine Zahl = im Plan noch nicht bearbeitet · Stand = Lernstand der Übung heute</span>
      </p>
      <p className="ls-grid-hint">Zelle: Runden der Schüler:in im Plan{hasSections && " · Abschnitt antippen: ein-/ausklappen"}{hasSections && <button type="button" className="link-button ls-g-foldall" onClick={foldAll}>{allFolded ? "Alle aufklappen" : "Alle einklappen"}</button>}</p>
      <GridScroll more="weitere Einträge">
        <table className="ls-grid ov-grid">
          <thead>
            {hasSections && (
              <tr>
                <th className="ls-g-name" />
                <th className="ov-g-sumhead" />
                {groups.map((group) => (
                  <th key={group.start} colSpan={group.folded ? 1 : group.span} className={"ls-g-sec" + (group.folded ? " folded" : "")}>
                    {group.section ? (
                      <button type="button" className="ls-g-secbtn" aria-expanded={!group.folded} title={group.section + (group.folded ? ", aufklappen" : ", einklappen")} onClick={() => toggle(group.section)}>
                        <ChevronRight size={14} aria-hidden="true" className="ls-chev" /><span className="ls-g-secname">{!group.folded && group.section}</span>
                      </button>
                    ) : null}
                  </th>
                ))}
              </tr>
            )}
            <tr>
              <th className="ls-g-name ls-g-kind" scope="col">Schüler:in</th>
              <th className="ls-g-kind ov-g-sumhead" scope="col">Erledigt</th>
              {cols.map((c) => c.kind === "sec" ? (
                <th key={"sec-" + c.group.start} scope="col" className="ls-g-col first ls-g-seccol">
                  <button type="button" className="ls-g-colbtn" title={`${c.group.section}, aufklappen`} onClick={() => toggle(c.group.section)}>
                    <span className="ls-g-colname">{c.group.section}</span>
                    <small className="ls-g-count">{c.group.span} Eintr.</small>
                  </button>
                </th>
              ) : (
                <th key={c.column.key} scope="col" className={"ls-g-col" + (c.first ? " first" : "")}>
                  {c.column.kind === "block" && c.column.blockIds.length === 1 ? (
                    <button type="button" className="ls-g-colbtn" title={`${colTitle(c.column)}, Stand der Klasse in dieser Übung`} onClick={() => setStandOf({ blockId: c.column.blockIds[0], title: c.column.title })}>
                      <span className="ls-g-colname">{colName(c.column)}</span>
                    </button>
                  ) : (
                    <span className="ls-g-colbtn ov-g-static" title={colTitle(c.column)}><span className="ls-g-colname">{colName(c.column)}</span></span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr key={student.id} className={student.hasLoggedIn ? "" : "never"}>
                <NameCell classId={classId} from={{ kind: "plan", id: data.id }} student={student} short={short.get(student.id)} />
                {sumCell(student)}
                {cols.map((c) => {
                  if (c.kind === "entry") return entryCell(student, c.column, c.first);
                  // eingeklappter Abschnitt: ein Punkt je Eintrag in der Farbe des Stands, darunter „erledigt / Einträge“
                  const states = c.group.columns.map((column) => statusOf(student.id, column.key));
                  const done = c.group.columns.filter((column) => cellOf(student.id, column.key)?.done).length;
                  const label = `${student.name}, ${c.group.section}: ${done} von ${c.group.span} erledigt, ${states.filter((x) => x === "sicher").length} sicher${states.includes("hilfe") ? ", etwas noch schwierig" : ""}`;
                  return (
                    <td key={"sec-" + c.group.start} className="ls-g-cell first ls-g-seccell">
                      <span className="ov-g-secstack" role="img" aria-label={label} title={label}>
                        <span className="ls-g-pips">{states.map((x, i) => <i key={i} className={"ls-g-pip " + x} />)}</span>
                        <span className={"ov-n" + (done === c.group.span ? " done" : "")}>{done}/{c.group.span}</span>
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
            {without.map((student) => (
              <tr key={student.id} className="never ov-without">
                <NameCell classId={classId} from={{ kind: "plan", id: data.id }} student={student} short={short.get(student.id)} without />
                <td className="ls-g-cell ov-g-sum"><span className="muted">·</span></td>
                {cols.map((c) => <td key={c.kind === "sec" ? "sec-" + c.group.start : c.column.key} className={"ls-g-cell" + (c.kind === "sec" || c.first ? " first" : "")}><span className="muted" aria-hidden="true">·</span></td>)}
              </tr>
            ))}
          </tbody>
          <tfoot className="ls-g-foot">
            <tr>
              <th scope="row" className="ls-g-name">Erledigt</th>
              <td className="ls-g-sum ov-g-sum">{allDone}/{students.length}</td>
              {cols.map((c) => {
                const list = c.kind === "sec" ? c.group.columns : [c.column];
                const n = c.kind === "sec"
                  ? students.filter((student) => list.every((column) => cellOf(student.id, column.key)?.done)).length
                  : students.filter((student) => cellOf(student.id, c.column.key)?.done).length;
                const hard = students.filter((student) => list.some((column) => column.kind !== "series" && statusOf(student.id, column.key) === "hilfe")).length;
                const title = c.kind === "sec" ? `${n} von ${students.length} haben alle Einträge des Abschnitts erledigt` : `${n} von ${students.length} erledigt`;
                return (
                  <td key={c.kind === "sec" ? "sec-" + c.group.start : c.column.key} className={"ls-g-sum" + (c.kind === "sec" || c.first ? " first" : "")} title={title + (hard ? `, ${hard} noch schwierig` : "")}>
                    {n}/{students.length}
                    {hard > 0 && <small className="ls-g-hard"><b>!</b> {hard}</small>}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </GridScroll>
      {mix && <p className="ov-mixnote small-print muted">{mix}</p>}
      {standOf && <BlockStandDialog classId={classId} preset={preset} target={standOf} names={new Map(data.students.map((student) => [student.id, short.get(student.id) ?? student.name]))} onClose={() => setStandOf(null)} />}
    </section>
  );
}

/** Serie: Stufe der Aufgabe als drei Punkte (leicht · mittel · schwer), gefüllt = Stufe in der letzten Runde – dieselben
 *  Punkte wie im Raster, aber neutral (in der Serie heißt gefüllt „diese Stufe“, nicht „sicher“) */
function LevelDots({ level }: { level: Level }) {
  return (
    <span className="ls-stages compact ov-lv" aria-hidden="true">
      {([1, 2, 3] as const).map((n) => <span key={n} className={"ls-stage" + (n === level ? " on" : "")}><i /></span>)}
    </span>
  );
}

/** Serie: Ergebnis der Aufgabe in der letzten Runde als kleines Zeichen – ✓ im 1. Versuch, „2.“ im 2. Versuch, ✕ nicht gelöst, – nicht bearbeitet */
function OutcomeSign({ outcome }: { outcome: OverviewCell["outcome"] | "none" }) {
  if (outcome === "first") return <span className="ov-o first" aria-hidden="true"><Check size={16} strokeWidth={3} /></span>;
  if (outcome === "second") return <span className="ov-o second" aria-hidden="true">2.</span>;
  if (outcome === "none") return <span className="ov-o none" aria-hidden="true">–</span>;
  return <span className="ov-o failed" aria-hidden="true"><X size={15} strokeWidth={3} /></span>;
}

/** Namensspalte im Raster: Link zur Kindseite, darunter klein „noch nie angemeldet“ bzw. „ohne diese Hausaufgabe“ */
function NameCell({ classId, student, short, from, without = false }: { classId: string; student: StudentInfo; /** Rückweg der Schülerseite („‹ Trainingsplan“) */ from: StudentFrom; /** Kurzname der Klasse („Lea K.“); voller Name im title */ short?: string; without?: boolean }) {
  if (without) return <th scope="row" className="ls-g-name" title={student.name}>{short ?? student.name}<small>ohne diese Hausaufgabe</small></th>;
  return (
    <th scope="row" className="ls-g-name">
      <a href={href.teacherStudent(classId, student.id, "kapitel", "alle", { from })} title={student.name}>{short ?? student.name}</a>
      {!student.hasLoggedIn && <small>noch nie angemeldet</small>}
    </th>
  );
}

/** Serie als Raster (Bausteine wie Lernstand → Raster und PlanGrid): Kinder × Aufgaben, Ergebnis je Aufgabe in der letzten
 *  Runde (kein Lernstand) – Zeichen + Stufenpunkte, Spalte „Letzte Runde“ (Prozent, Anzahl Runden), Summenzeile „Gelöst“ */
function SeriesGrid({ classId, data, students, without, onCell }: {
  classId: string;
  data: ItemOverview;
  /** angemeldete zuerst, nie angemeldete unten */
  students: readonly StudentInfo[];
  /** nur Hausaufgabe an einzelne Kinder: die anderen (zählen nicht) */
  without: readonly StudentInfo[];
  onCell: (studentId: string, columnKey: string) => void;
}) {
  const short = shortNames(data.students);
  const { columns } = data;
  const cellOf = (studentId: string, key: string): OverviewCell | undefined => data.cells[studentId]?.[key];
  const groups = groupsOf(columns);
  const hasSections = groups.some((group) => group.section);
  const firstOf = (index: number) => index > 0 && groups.some((group) => group.start === index);
  const colTitle = (column: OverviewColumn, index: number) => [`Aufgabe ${index + 1}`, column.section || null, column.title, columnMeta(column) ? `Stufe ${columnMeta(column)}` : null, column.withdrawn ? "zurückgezogen" : null].filter(Boolean).join(" · ");
  const worked = students.filter((student) => data.rounds?.[student.id]).length;

  const sumCell = (student: StudentInfo) => {
    const rounds = data.rounds?.[student.id];
    if (!rounds) return <td className="ls-g-cell ov-g-sum"><span className="muted" title="noch keine Runde">–</span></td>;
    const words = `Letzte Runde ${rounds.score} %, ${rounds.rounds === 1 ? "1 Runde" : `${rounds.rounds} Runden`}, zuletzt am ${dayText(rounds.last)}`;
    return (
      <td className="ls-g-cell ov-g-sum">
        <span title={words} aria-label={words}><b>{rounds.score} %</b><small className="ov-sub">{rounds.rounds}×</small></span>
      </td>
    );
  };

  return (
    <section className="ls-card ls-gridcard ov-plan-card ov-series-card">
      <div className="ls-card-head">
        <h2 className="ls-card-title">Schüler:innen × Aufgaben</h2>
      </div>
      <p className="ov-plan-key">
        <span><OutcomeSign outcome="first" /> im 1. Versuch richtig</span>
        <span><OutcomeSign outcome="second" /> im 2. Versuch</span>
        <span><OutcomeSign outcome="failed" /> nicht gelöst</span>
        <span><OutcomeSign outcome="none" /> nicht bearbeitet</span>
        <span><LevelDots level={2} /> Stufe leicht · mittel · schwer</span>
      </p>
      <p className="ls-grid-hint">Letzte Runde je Schüler:in · Zelle: alle Runden der Schüler:in</p>
      <GridScroll more="weitere Aufgaben">
        <table className="ls-grid ov-grid">
          <thead>
            {hasSections && (
              <tr>
                <th className="ls-g-name" />
                <th className="ov-g-sumhead" />
                {groups.map((group) => (
                  <th key={group.start} colSpan={group.span} className="ls-g-sec" title={group.section || undefined}>
                    <span className="ls-g-secname">{group.section}</span>
                  </th>
                ))}
              </tr>
            )}
            <tr>
              <th className="ls-g-name ls-g-kind" scope="col">Schüler:in</th>
              <th className="ls-g-kind ov-g-sumhead" scope="col">Letzte Runde</th>
              {columns.map((column, index) => (
                <th key={column.key} scope="col" className={"ls-g-col" + (firstOf(index) ? " first" : "") + (column.withdrawn ? " free" : "")}>
                  <span className="ls-g-colbtn ov-g-static" title={colTitle(column, index)}>
                    <span className="ls-g-colname"><b>{index + 1}</b> {column.title}</span>
                    {columnMeta(column) && <small className="ls-g-count">{columnMeta(column)}</small>}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr key={student.id} className={student.hasLoggedIn ? "" : "never"}>
                <NameCell classId={classId} from={{ kind: "serie", id: data.id }} student={student} short={short.get(student.id)} />
                {sumCell(student)}
                {columns.map((column, index) => {
                  const cell = cellOf(student.id, column.key);
                  const label = `${student.name}, Aufgabe ${index + 1} ${column.title}: ${cell ? cellWords(column, cell) : "nicht bearbeitet"}`;
                  return (
                    <td key={column.key} className={"ls-g-cell" + (firstOf(index) ? " first" : "")}>
                      {cell
                        ? <button type="button" className="ls-g-cellbtn" aria-label={label} title={label} onClick={() => onCell(student.id, column.key)}><OutcomeSign outcome={cell.outcome ?? "failed"} /><LevelDots level={cell.level} /></button>
                        : <span className="ls-g-cellbtn ov-g-static" role="img" aria-label={label} title={label}><OutcomeSign outcome="none" /></span>}
                    </td>
                  );
                })}
              </tr>
            ))}
            {without.map((student) => (
              <tr key={student.id} className="never ov-without">
                <NameCell classId={classId} from={{ kind: "serie", id: data.id }} student={student} short={short.get(student.id)} without />
                <td className="ls-g-cell ov-g-sum"><span className="muted">·</span></td>
                {columns.map((column, index) => <td key={column.key} className={"ls-g-cell" + (firstOf(index) ? " first" : "")}><span className="muted" aria-hidden="true">·</span></td>)}
              </tr>
            ))}
          </tbody>
          <tfoot className="ls-g-foot">
            <tr>
              <th scope="row" className="ls-g-name">Gelöst</th>
              <td className="ls-g-sum ov-g-sum">{worked}/{students.length}</td>
              {columns.map((column, index) => {
                const n = students.filter((student) => cellOf(student.id, column.key)?.done).length;
                const failed = students.filter((student) => { const cell = cellOf(student.id, column.key); return cell && !cell.done; }).length;
                return (
                  <td key={column.key} className={"ls-g-sum" + (firstOf(index) ? " first" : "")} title={`${n} von ${students.length} gelöst (1. oder 2. Versuch)${failed ? `, ${failed} nicht gelöst` : ""}`}>
                    {n}/{students.length}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </GridScroll>
    </section>
  );
}

function CellDialog({ classId, data, student, column, cell, stand, position, onClose }: {
  classId: string;
  data: ItemOverview;
  student: StudentInfo;
  column: OverviewColumn;
  cell: OverviewCell | undefined;
  stand?: NonNullable<ItemOverview["stand"]>[string][string];
  position: { index: number; total: number; prev: string | null; next: string | null; go: (to: number) => void };
  onClose: () => void;
}) {
  const plan = data.kind === "plan";
  const { index, total, prev, next, go } = position;
  // Pfeiltasten blättern durch die Kinder (nicht beim Tippen)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement | null)?.closest("input, textarea, [contenteditable]")) return;
      if (event.key === "ArrowRight" && next) go(index + 1);
      if (event.key === "ArrowLeft" && prev) go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <Dialog
      title={student.name}
      subtitle={<><b className="dialog-pos">Schüler:in {index + 1} von {total}</b> · {[data.title, column.section, column.entry ? `Eintrag „${column.entry}“` : null].filter(Boolean).join(" · ")} · ← → zum Blättern</>}
      onClose={onClose}
      wide
      actions={(
        <>
          <button type="button" className="button secondary" disabled={!prev} onClick={() => go(index - 1)}><ChevronLeft size={18} aria-hidden="true" /> {prev ?? "Zurück"}</button>
          <button type="button" className="button secondary" disabled={!next} onClick={() => go(index + 1)}>{next ?? "Weiter"} <ChevronRight size={18} aria-hidden="true" /></button>
        </>
      )}
    >
      <h3 className="detail-title">{plan ? column.title : `Aufgabe ${Number(column.key) + 1}: ${column.title}`}</h3>
      {cell && plan && (
        <dl className="detail-list">
          <dt>Plan</dt><dd>{cell.done ? "erledigt" : "angefangen"}</dd>
          {stand && <><dt>Lernstand</dt><dd><StandMark stand={stand} /></dd></>}
          <dt>Aufgaben</dt><dd>{cell.tasks} bearbeitet, davon {cell.solved} gelöst{column.rules?.countBy === "min" ? ` (für „erledigt“ zählen mindestens ${column.rules.count} bearbeitete)` : ""}</dd>
          <dt>Runden</dt><dd>{cell.rounds}</dd>
          <dt>Zuletzt</dt><dd>Stufe {LEVEL_LABELS[cell.level]} · {dayText(cell.last)}</dd>
        </dl>
      )}
      <section className="detail-runs" aria-labelledby="ov-runs-heading">
        <h3 id="ov-runs-heading" className="detail-subtitle">Runden und Lösungsversuche</h3>
        {plan
          ? <StudentRuns classId={classId} studentId={student.id} plan={{ planId: data.id, entry: column.key }} />
          : <StudentRuns classId={classId} studentId={student.id} worksheetId={data.id} />}
      </section>
    </Dialog>
  );
}
