// Lernstand › Kurse: Matrix Schüler:innen × Level einer Welt (Vertrag: src/shared/course-teacher.ts, Regeln: src/shared/course-stand.ts).
// Zeilen = Kinder (Kurznamen, Namensspalte klebt links), Spalten = Level je Kapitel (Kopfzeile klebt oben, Kapitel einklappbar).
// Eine Zelle = Stand als Symbol (nie nur Farbe) + winzige Zahlen: Abgaben, Verständnisfrage ✓/✗, höchste Tippstufe.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BookOpen, ChevronRight, Info, Lightbulb, Rocket, Users } from "lucide-react";
import { shortNames } from "@schule/kern/src/shared/names";
import type { CourseCell, CourseMatrix } from "../../shared/course-teacher";
import { errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { Empty } from "@schule/kern/src/ui/layout";
import { Select } from "@schule/kern/src/ui/Select";
import { href, navigate } from "@app/src/ui/router";
import { useEntryState } from "@schule/kern/src/ui/returnTo";
import { courseTeacherApi } from "./api";
import { CourseCellDialog } from "./CourseCellDialog";
import { StuckTip } from "./StuckTip";
import { COURSE_STATE_LABEL, CourseStateIcon, CourseStateMark, type CourseCellState } from "./CourseStateMark";
import "@schule/kern/src/ui/lernstand/lernstand.css";
import "./course-lernstand.css";

const worldHint = (w: { solved: number; stuck: number }) => `${w.solved} geschafft${w.stuck ? ` · ${w.stuck} hängt` : ""}`;

/** Tabelle mit Verlaufsrand rechts und Hinweis „→ weitere Level“, solange rechts noch Spalten verborgen sind */
function Scroller({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setMore(element.scrollLeft + element.clientWidth < element.scrollWidth - 4);
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);
    if (element.firstElementChild) observer?.observe(element.firstElementChild);
    element.addEventListener("scroll", measure, { passive: true });
    return () => { observer?.disconnect(); element.removeEventListener("scroll", measure); };
  }, []);
  return (
    <div className={"cl-scroll" + (more ? " more-right" : "")}>
      <div ref={ref} className="cl-wrap">{children}</div>
      {more && <span className="cl-more" aria-hidden="true">→ weitere Level</span>}
    </div>
  );
}

function cellLabel(name: string, title: string, state: CourseCellState, cell: CourseCell | undefined): string {
  const parts = [`${name}, ${title}: ${COURSE_STATE_LABEL[state]}`];
  if (cell && state !== "locked") {
    if (cell.attempts > 0) parts.push(`${cell.attempts} Abgabe${cell.attempts === 1 ? "" : "n"}`);
    if (cell.concept !== null) parts.push(`Verständnisfrage ${cell.concept ? "richtig" : "falsch"}`);
    if (cell.hint >= 1) parts.push(`Tippstufe ${cell.hint}`);
  }
  return parts.join(", ");
}

/** Übergabe von der Klassenübersicht: dieses Kind × Level gleich im Einzelfenster öffnen */
export const OPEN_CELL_KEY = "nutrotto.cl.openCell"; // Speicher-Schlüssel: alter Name aus Kompatibilität
const DETAILS_KEY = "nutrotto.cl.details"; // Speicher-Schlüssel: alter Name aus Kompatibilität
/** Zellen-Details (Abgaben, Tippstufe, Verständnisfrage) an/aus; merkt sich die Wahl im Browser (nur Komfort). */
function useDetails(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => {
    try { return window.localStorage.getItem(DETAILS_KEY) === "1"; } catch { return false; }
  });
  const set = (value: boolean) => {
    setOn(value);
    try { window.localStorage.setItem(DETAILS_KEY, value ? "1" : "0"); } catch { /* ohne Speicher: gilt nur jetzt */ }
  };
  return [on, set];
}

export function CourseLernstand({ classId, world, canEdit }: { classId: string; world?: string; canEdit: boolean }) {
  const [data, setData] = useState<CourseMatrix | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<{ studentId: string; taskId: string } | null>(() => {
    try {
      const raw = window.sessionStorage.getItem(OPEN_CELL_KEY);
      const value = raw ? (JSON.parse(raw) as { studentId?: unknown; taskId?: unknown }) : null;
      return value && typeof value.studentId === "string" && typeof value.taskId === "string" ? { studentId: value.studentId, taskId: value.taskId } : null;
    } catch { return null; }
  });
  // Kapitel, die gegenüber der Voreinstellung (mit Aktivität oder Freigabe offen, sonst zu) umgeschaltet wurden: „Welt/Kapitel“
  const [toggled, setToggled] = useEntryState<string[]>("cl.toggled", []);
  // Die Übergabe gilt nur einmal (erst nach dem Aufbau löschen, damit ein doppelter Aufbau sie nicht verbraucht).
  useEffect(() => { try { window.sessionStorage.removeItem(OPEN_CELL_KEY); } catch { /* egal */ } }, []);
  const [onlyStuck, setOnlyStuck] = useEntryState("cl.onlyStuck", false);
  const [details, setDetails] = useDetails();

  const load = useCallback(async (isAlive: () => boolean) => {
    setError(null);
    setLoading(true);
    try {
      const matrix = await courseTeacherApi.matrix(classId, world);
      if (isAlive()) setData(matrix);
    } catch (err) {
      if (isAlive()) setError(errorMessage(err));
    } finally {
      if (isAlive()) setLoading(false);
    }
  }, [classId, world]);
  useEffect(() => {
    let alive = true;
    void load(() => alive);
    return () => { alive = false; };
  }, [load]);

  const kidShort = useMemo(() => shortNames(data?.students ?? []), [data]);
  /** je Kapitel: gibt es Aktivität oder (bei gezielter Freigabe) eine Freigabe? Dann ist es standardmäßig offen. */
  const chapters = useMemo(() => {
    if (!data) return [];
    return data.chapters.filter((ch) => ch.tasks.length > 0).map((ch) => {
      let activity = false;
      let released = false;
      for (const st of data.students) {
        for (const task of ch.tasks) {
          const cell = st.cells[task.id];
          if (!cell) released = true;
          else if (cell.s !== "locked") { released = true; if (cell.s !== "none") activity = true; }
        }
      }
      const byDefault = activity || (released && !data.openByDefault);
      const key = `${data.world}/${ch.id}`;
      return { ch, key, byDefault, isOpen: byDefault !== toggled.includes(key) };
    });
  }, [data, toggled]);

  const worldChooser = data && data.worlds.length > 0 ? (
    <Select
      size="sm"
      className="ls-select cl-world-select"
      aria-label="Welt"
      icon={<Rocket size={18} />}
      value={data.world}
      onChange={(id) => navigate(href.lernstand(classId, "kurse", id), { replace: true })}
      options={[...data.worlds].sort((a, b) => (b.solved + b.stuck > 0 ? 1 : 0) - (a.solved + a.stuck > 0 ? 1 : 0)).map((w) => ({
        value: w.id, label: w.title, text: w.title, hint: worldHint(w),
      }))}
    />
  ) : null;

  if (error && !data) return <ErrorBox message={error} onRetry={() => void load(() => true)} />;
  if (!data) return <Loading />;

  const toggle = (key: string) => setToggled((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));
  const pflichtTotal = chapters.reduce((n, c) => n + c.ch.tasks.filter((t) => t.pflicht).length, 0);
  const students = [...data.students]
    .filter((st) => !onlyStuck || st.stuck > 0)
    .sort((a, b) => Number(b.hasLoggedIn) - Number(a.hasLoggedIn) || a.name.localeCompare(b.name, "de"));
  const worldNow = data.worlds.find((w) => w.id === data.world);

  const head = (
    <div className="cl-top">
      {worldChooser}
      {worldNow && <span className="cl-top-sum" aria-live="polite">{data.title}: {worldHint(worldNow)}</span>}
    </div>
  );

  if (data.students.length === 0 || !chapters.some((c) => c.byDefault)) {
    const none = data.students.length === 0;
    return (
      <div className="cl">
        {head}
        {error && <ErrorBox message={error} onRetry={() => void load(() => true)} />}
        <Empty
          icon={none ? <Users size={28} /> : <Rocket size={28} />}
          title={none ? "Noch keine Schüler:innen in dieser Klasse." : data.openByDefault ? "Noch nichts geübt." : "Noch nichts freigegeben oder geübt."}
          text={none ? "Sie erscheinen, sobald sie sich anmelden." : data.openByDefault ? "Alle Kurse sind für alle offen. Sobald die Klasse übt, erscheint hier die Matrix." : "Sobald ein Kurs freigegeben ist oder ein Kind übt, erscheint hier die Matrix."}
        >
          {!none && !data.openByDefault && canEdit && <a className="button secondary" href={href.teacherCourses(classId)}>Kurse freigeben</a>}
        </Empty>
      </div>
    );
  }

  const nOpenCols = chapters.reduce((n, c) => n + (c.isOpen ? c.ch.tasks.length : 0), 0);
  const nFoldCols = chapters.filter((c) => !c.isOpen).length;
  const allFolded = chapters.every((c) => !c.isOpen);
  // alle zu bzw. alle auf: Kapitel, deren Voreinstellung davon abweicht, werden umgeschaltet gemerkt
  const foldAll = () => setToggled((list) => [
    ...list.filter((k) => !chapters.some((c) => c.key === k)),
    ...chapters.filter((c) => c.byDefault !== allFolded).map((c) => c.key),
  ]);

  return (
    <div className={"cl" + (loading ? " refreshing" : "")} aria-busy={loading || undefined}>
      {head}
      {error && <ErrorBox message={error} onRetry={() => void load(() => true)} />}
      {data.openByDefault && <p className="cl-note"><Info size={16} aria-hidden="true" /> Alle Kurse sind für alle offen. Freigaben ändern nichts.</p>}
      <div className="cl-card">
        <div className="cl-legend" role="list" aria-label="Zeichen in der Tabelle">
          <span className="cl-legend-group" role="listitem">
            {(["geloest", "begonnen", "haengt"] as const).map((s) => <CourseStateMark key={s} state={s} size={15} />)}
            <StuckTip />
            {(["none", "locked"] as const).map((s) => <CourseStateMark key={s} state={s} size={15} />)}
          </span>
          {details && <span className="cl-legend-group cl-legend-extra" role="listitem">
            In der Zelle: <span><b className="cl-m">3</b> Abgaben</span>
            <span><b className="cl-m cl-h"><Lightbulb size={10} aria-hidden="true" />2</b> höchste Tippstufe</span>
            <span><b className="cl-m cl-c ok">✓</b> <b className="cl-m cl-c no">✗</b> Verständnisfrage richtig / falsch</span>
          </span>}
          <span className="cl-legend-group cl-legend-extra" role="listitem"><b className="cl-kuer-key">Kür</b> freiwillig</span>
        </div>
        <div className="cl-tools">
          <span className="cl-tools-checks">
            <label className="ls-check"><input type="checkbox" checked={onlyStuck} onChange={(event) => setOnlyStuck(event.target.checked)} /> nur Schüler:innen, die hängen</label>
            <label className="ls-check" title="Zeigt in jeder Zelle Abgaben, höchste Tippstufe und die Antwort auf die Verständnisfrage."><input type="checkbox" checked={details} onChange={(event) => setDetails(event.target.checked)} /> Details in den Zellen</label>
          </span>
          <button type="button" className="link-button" onClick={foldAll}>{allFolded ? "Alle Kapitel aufklappen" : "Alle Kapitel einklappen"}</button>
        </div>
        {students.length === 0 ? (
          <p className="cl-hint">Gerade hängt niemand.</p>
        ) : (
          <Scroller>
            <table className="cl-grid" style={{ width: `calc(var(--cl-name) + ${nOpenCols} * var(--cl-cell) + ${nFoldCols} * var(--cl-fold))` }}>
              <colgroup>
                <col className="cl-col-name" />
                {chapters.flatMap((c) => (c.isOpen ? c.ch.tasks.map((t) => <col key={t.id} className="cl-col-cell" />) : [<col key={c.key} className="cl-col-fold" />]))}
              </colgroup>
              <thead>
                <tr>
                  <th className="cl-name" />
                  {chapters.map((c) => (
                    <th key={c.key} scope="colgroup" colSpan={c.isOpen ? c.ch.tasks.length : 1} className="cl-ch first">
                      <button type="button" className="cl-chbtn" aria-expanded={c.isOpen} title={`Kapitel ${c.ch.number} · ${c.ch.title}: ${c.isOpen ? "einklappen" : "aufklappen"}`} onClick={() => toggle(c.key)}>
                        <ChevronRight size={14} aria-hidden="true" className="cl-chev" />
                        <b>{c.ch.number}</b>
                        {c.isOpen && <span className="cl-chname">{c.ch.title}</span>}
                      </button>
                    </th>
                  ))}
                </tr>
                <tr>
                  <th className="cl-name cl-kind" scope="col">Schüler:in</th>
                  {chapters.map((c) => (c.isOpen ? c.ch.tasks.map((t, i) => (
                    <th key={t.id} scope="col" className={"cl-lv" + (i === 0 ? " first" : "") + (t.pflicht ? "" : " kuer") + (t.kind === "erklaeren" ? " cl-erklaeren" : "")} title={`${t.pflicht ? "" : "Kür (freiwillig) · "}${t.kind === "erklaeren" ? "Erklären · " : ""}Level ${i + 1}: ${t.title}${t.knobel ? " · Knobelaufgabe" : ""}`}>
                      <span aria-hidden="true" className={t.pflicht ? undefined : "cl-kuer-word"}>{t.pflicht ? i + 1 : "Kür"}{t.kind === "erklaeren" && <BookOpen size={11} className="cl-erkl-icon" />}</span>
                      <span className="visually-hidden">{t.kind === "erklaeren" ? "Erklären · " : ""}Level {i + 1}: {t.title}{t.pflicht ? "" : " (Kür)"}</span>
                    </th>
                  )) : (
                    <th key={c.key} scope="col" className="cl-lv first cl-lv-fold" title={`Kapitel ${c.ch.number} · ${c.ch.title}: geschafft von ${c.ch.tasks.length} Leveln`}>
                      <span aria-hidden="true">✓</span><span className="visually-hidden">geschaffte Level in Kapitel {c.ch.number}</span>
                    </th>
                  )))}
                </tr>
              </thead>
              <tbody>
                {students.map((st) => {
                  const name = kidShort.get(st.id) ?? st.name;
                  const pct = pflichtTotal ? Math.round((100 * st.pflichtDone) / pflichtTotal) : 0;
                  return (
                    <tr key={st.id} className={st.hasLoggedIn ? "" : "never"}>
                      <th scope="row" className="cl-name">
                        <a href={href.teacherStudent(classId, st.id)} title={`${st.name}: Seite der Schüler:in`}>{name}</a>
                        <small title={`Pflicht-Level geschafft: ${st.pflichtDone} von ${pflichtTotal}`}>
                          {!st.hasLoggedIn ? "noch nie angemeldet" : (
                            <>
                              {st.solved} geschafft
                              {st.stuck > 0 && <span className="cl-stuck"> · <CourseStateIcon state="haengt" size={12} decorative /> {st.stuck} hängt</span>}
                            </>
                          )}
                        </small>
                        {pflichtTotal > 0 && <span className="cl-bar" role="img" aria-label={`Pflicht-Level geschafft: ${st.pflichtDone} von ${pflichtTotal}`}><i style={{ width: `${pct}%` }} /></span>}
                      </th>
                      {chapters.map((c) => {
                        if (!c.isOpen) {
                          const cells = c.ch.tasks.map((t) => st.cells[t.id]);
                          const solved = cells.filter((x) => x?.s === "geloest").length;
                          const stuck = cells.filter((x) => x?.s === "haengt").length;
                          const label = `${name}, Kapitel ${c.ch.number}: ${solved} von ${c.ch.tasks.length} geschafft${stuck ? `, ${stuck} hängt` : ""}`;
                          return (
                            <td key={c.key} className="cl-cell first cl-foldcell">
                              <span className={"cl-fold" + (stuck ? " stuck" : "")} role="img" aria-label={label} title={label}>
                                {solved}/{c.ch.tasks.length}
                                {stuck > 0 && <CourseStateIcon state="haengt" size={13} decorative />}
                              </span>
                            </td>
                          );
                        }
                        return c.ch.tasks.map((t, i) => <MatrixCell key={t.id} first={i === 0} kuer={!t.pflicht} details={details} name={name} title={t.title} cell={st.cells[t.id]} onOpen={() => setOpen({ studentId: st.id, taskId: t.id })} />);
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Scroller>
        )}
      </div>
      {open && <CourseCellDialog classId={classId} studentId={open.studentId} taskId={open.taskId} onClose={() => setOpen(null)} />}
    </div>
  );
}

function MatrixCell({ first, kuer, details, name, title, cell, onOpen }: { first: boolean; kuer: boolean; details: boolean; name: string; title: string; cell: CourseCell | undefined; onOpen: () => void }) {
  // fehlende Zelle = freigegeben, nichts getan
  const state: CourseCellState = cell?.s ?? "none";
  const label = cellLabel(name, title, state, cell);
  const active = cell && (state === "geloest" || state === "begonnen" || state === "haengt");
  return (
    <td className={"cl-cell" + (first ? " first" : "") + (kuer ? " kuer" : "")}>
      <button type="button" className={"cl-cellbtn " + state} aria-label={label} title={label} onClick={onOpen}>
        <CourseStateIcon state={state} size={18} decorative />
        {details && state === "haengt" && <span className="cl-word" aria-hidden="true">hängt</span>}
        {details && active && (
          <span className="cl-metas" aria-hidden="true">
            {cell.attempts > 0 && <span className="cl-m">{cell.attempts}</span>}
            {cell.concept !== null && <span className={"cl-m cl-c " + (cell.concept ? "ok" : "no")}>{cell.concept ? "✓" : "✗"}</span>}
            {cell.hint >= 1 && <span className="cl-m cl-h"><Lightbulb size={10} aria-hidden="true" />{cell.hint}</span>}
          </span>
        )}
      </button>
    </td>
  );
}
