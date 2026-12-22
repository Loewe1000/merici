import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ArchivState } from "../../../course/universes/archiv";
import type {
  SqlDatabase,
  SqlStage,
  SqlTable,
  SqlValue,
} from "../../../course/sql/types";
import type { UniverseViewProps } from "./UniverseView";
import { ErDiagram } from "./ArchivEr";
import "./archiv.css";

/**
 * Datenarchiv: gut lesbare Tabellen statt einer Halle. Die Ansicht zeigt nur die Tabellen, die die Aufgabe braucht
 * (`state.focus`); alle anderen stehen unter „Weitere Tabellen“. Eine Abfrage läuft in Schritten ab, einer nach dem
 * anderen: Tabelle, (Verbund,) Zeilen filtern, Spalten wählen, Ergebnis aufbauen. Jeder Schritt bleibt lange genug
 * stehen (Tempo-Einstellung), lässt sich einzeln weiterschalten und entfällt bei reduzierter Bewegung.
 */

/** Verweildauer eines Schrittes bei Tempo 1 (ms). */
const HOLD_MS = 2400;
/** Zeit je Ergebniszeile beim Aufbau bei Tempo 1 (ms). */
const ROW_MS = 380;
const MAX_REVEAL_MS = 3600;
const EMPTY: SqlDatabase = { tables: [] };
/** Aufgaben, deren Auftrag das ER-Diagramm braucht: dort liegt es beim Start offen ganz oben. */
const ER_FIRST = new Set([
  "db-modell-1n",
  "db-modell-nm",
  "db-modell-betreuung",
]);

interface Step {
  label: string;
  text: string;
  stage?: SqlStage;
  /** Letzter Schritt: das Ergebnis wächst Zeile für Zeile. */
  result?: boolean;
}

const reduced = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function Value({ value }: { value: SqlValue }) {
  return value === null ? (
    <i className="archiv-null">NULL</i>
  ) : (
    <>{String(value)}</>
  );
}

function DataTable({
  columns,
  rows,
  label,
  tall,
}: {
  columns: string[];
  rows: SqlValue[][];
  label: string;
  tall?: boolean;
}) {
  return (
    <div
      className={`archiv-scroll ${tall ? "is-tall" : ""}`}
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <table className="archiv-table">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <th key={i} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {row.map((value, c) => (
                <td
                  key={c}
                  className={
                    typeof value === "number" ? "is-number" : undefined
                  }
                >
                  <Value value={value} />
                </td>
              ))}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td
                className="archiv-empty"
                colSpan={Math.max(1, columns.length)}
              >
                Keine Zeilen
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/** Eine Tabelle des Archivs; Zeilen und Spalten werden je nach Schritt hervorgehoben oder zurückgenommen. */
function Sheet({
  table,
  hot,
  hits,
  dim,
  columns,
  keys,
  dataLabel,
}: {
  /** Beschriftung „Daten: tiere“ (das, worauf die Abfrage zugreift). */
  dataLabel?: boolean;
  table: SqlTable;
  /** Die Tabelle ist im aktuellen Schritt „dran“. */
  hot: boolean;
  /** Zeilen, die im aktuellen Schritt noch dabei sind (nur wenn `dim`). */
  hits: Set<number>;
  dim: boolean;
  /** Spalten, die SELECT auswählt (leer: keine Hervorhebung). */
  columns: Set<string>;
  /** Schlüsselspalten, die eine Linie verbindet („tabelle.spalte“). */
  keys?: Set<string>;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const first = dim && hits.size ? Math.min(...hits) : -1;
  // Die erste behaltene Zeile soll im Sichtfeld stehen, auch in langen Tabellen.
  useEffect(() => {
    const box = scroller.current;
    if (!box || first < 0) return;
    const row = box.querySelector<HTMLElement>(`tr[data-row="${first}"]`);
    if (!row) return;
    const head =
      box.querySelector("thead")?.getBoundingClientRect().height ?? 0;
    const top = row.offsetTop - head;
    if (
      top < box.scrollTop ||
      top > box.scrollTop + box.clientHeight - 2 * head
    )
      box.scrollTop = Math.max(0, top - head);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first]);
  const fks = new Map(
    table.foreignKeys?.map((fk) => [fk.column, fk.references]),
  );
  const marked = columns.size > 0;
  return (
    <section
      className={`archiv-sheet ${hot ? "is-hot" : ""}`}
      aria-label={`Tabelle ${table.name}`}
    >
      <h3>
        {dataLabel ? "Daten: " : ""}{table.name}{" "}
        <small>
          {table.rows.length} {table.rows.length === 1 ? "Zeile" : "Zeilen"}
        </small>
      </h3>
      <div className="archiv-scroll is-tall" ref={scroller} tabIndex={0}>
        <table className="archiv-table">
          <thead>
            <tr>
              {table.columns.map((column) => {
                const ref = fks.get(column);
                return (
                  <th
                    key={column}
                    scope="col"
                    data-col={`${table.name}.${column}`}
                    className={[
                      marked && columns.has(column) ? "is-col" : "",
                      keys?.has(`${table.name}.${column}`) ? "is-key" : "",
                    ]
                      .join(" ")
                      .trim()}
                    title={
                      column === table.primaryKey
                        ? "Primärschlüssel"
                        : ref
                          ? `Fremdschlüssel auf ${ref.table}.${ref.column}`
                          : undefined
                    }
                  >
                    {column === table.primaryKey ? <u>{column}</u> : column}
                    {ref && <span aria-hidden="true"> →</span>}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, r) => (
              <tr
                key={r}
                data-row={r}
                className={dim ? (hits.has(r) ? "is-hit" : "is-dim") : ""}
              >
                {row.map((value, c) => (
                  <td
                    key={c}
                    className={[
                      typeof value === "number" ? "is-number" : "",
                      marked
                        ? columns.has(table.columns[c])
                          ? "is-col"
                          : "is-off"
                        : "",
                    ]
                      .join(" ")
                      .trim()}
                  >
                    <Value value={value} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Beziehungslinien: Fremdschlüssel-Spalte → Primärschlüssel-Spalte, nur wenn mehrere Tabellen auf dem Tisch liegen. */
function Links({
  tables,
  host,
  tick,
}: {
  tables: SqlTable[];
  host: React.RefObject<HTMLDivElement | null>;
  tick: unknown;
}) {
  const [paths, setPaths] = useState<
    { d: string; key: string; ends: [number, number][] }[]
  >([]);
  const pairs = useMemo(
    () =>
      tables.flatMap((table) =>
        (table.foreignKeys ?? [])
          .filter((fk) => tables.some((t) => t.name === fk.references.table))
          .map((fk) => ({
            from: `${table.name}.${fk.column}`,
            to: `${fk.references.table}.${fk.references.column}`,
          })),
      ),
    [tables],
  );
  const measure = useCallback(() => {
    const box = host.current;
    if (!box) return;
    const origin = box.getBoundingClientRect();
    const find = (key: string) => {
      const cell = box.querySelector<HTMLElement>(`[data-col="${key}"]`);
      if (!cell) return undefined;
      const rect = cell.getBoundingClientRect();
      const sheet = cell.closest(".archiv-sheet")!.getBoundingClientRect();
      const frame = cell.closest(".archiv-scroll")?.getBoundingClientRect();
      // Spalten, die im Rahmen weggescrollt sind, bekommen keine Linie.
      if (frame && (rect.right < frame.left + 4 || rect.left > frame.right - 4))
        return undefined;
      return {
        y: (rect.top + rect.bottom) / 2 - origin.top,
        l: sheet.left - origin.left,
        r: sheet.right - origin.left,
        t: sheet.top - origin.top,
      };
    };
    const next: typeof paths = [];
    for (const pair of pairs) {
      const a = find(pair.from);
      const b = find(pair.to);
      if (!a || !b) continue;
      let p: [number, number], q: [number, number], d: string;
      if (Math.abs(a.l - b.l) > 8) {
        // nebeneinander: von der Innenkante der einen Tabelle zur Innenkante der anderen
        const aLeft = a.l < b.l;
        const lp: [number, number] = [aLeft ? a.r : a.l, a.y];
        const rp: [number, number] = [aLeft ? b.l : b.r, b.y];
        const mid = (lp[0] + rp[0]) / 2;
        d = `M${lp[0]},${lp[1]} C${mid},${lp[1]} ${mid},${rp[1]} ${rp[0]},${rp[1]}`;
        p = lp;
        q = rp;
      } else {
        // übereinander: Klammer an der rechten Kante
        const x = Math.max(a.r, b.r);
        p = [a.r, a.y];
        q = [b.r, b.y];
        d = `M${p[0]},${p[1]} C${x + 18},${p[1]} ${x + 18},${q[1]} ${q[0]},${q[1]}`;
      }
      next.push({ d, key: `${pair.from}>${pair.to}`, ends: [p, q] });
    }
    setPaths(next);
  }, [pairs, host]);
  useLayoutEffect(() => {
    measure();
    const box = host.current;
    if (!box) return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    box.addEventListener("scroll", measure, true);
    return () => {
      observer.disconnect();
      box.removeEventListener("scroll", measure, true);
    };
  }, [measure, host, tick]);
  return (
    <svg className="archiv-links" aria-hidden="true" focusable="false">
      {paths.map((path) => (
        <g key={path.key}>
          <path d={path.d} />
          {path.ends.map((end, i) => (
            <circle key={i} cx={end[0]} cy={end[1]} r={4} />
          ))}
        </g>
      ))}
    </svg>
  );
}

function Schema({
  database,
  rest,
  er,
  erFirst,
  runs,
}: {
  database: SqlDatabase;
  /** Tabellen, die nicht auf dem Tisch liegen. */
  rest: SqlTable[];
  /** Im Modell-Kapitel gibt es zusätzlich das ER-Diagramm. */
  er: boolean;
  /** Das Diagramm liegt beim Start offen ganz oben. */
  erFirst: boolean;
  /** Zahl der bisherigen Läufe; nach einem Lauf klappt der Bereich ein. */
  runs: number;
}) {
  const [open, setOpen] = useState(erFirst);
  useEffect(() => {
    if (runs > 0) setOpen(false);
  }, [runs]);
  const [picked, setPicked] = useState<string | null>(null);
  const [view, setView] = useState<"tables" | "er" | "resolved">(erFirst ? "er" : "tables");
  const table = rest.find((item) => item.name === picked);
  return (
    <section
      className={`archiv-schema ${erFirst && runs === 0 ? "is-first" : ""}`}
      aria-label={er ? "ER-Modell und weitere Tabellen" : "Weitere Tabellen"}
    >
      <button
        type="button"
        className="archiv-toggle"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">{open ? "▾" : "▸"}</span>{" "}
        {er ? "ER-Modell und weitere Tabellen" : `Weitere Tabellen · ${rest.length}`}
      </button>
      {open && (
        <div className="archiv-schema-body">
          {er && (
            <div
              className="archiv-er-bar"
              role="group"
              aria-label="Darstellung"
            >
              {(
                [
                  ["er", "ER-Modell"],
                  ["resolved", "Als Tabellen umgesetzt"],
                  ["tables", "Daten"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  className={`archiv-er-mode ${view === mode ? "is-picked" : ""}`}
                  aria-pressed={view === mode}
                  onClick={() => setView(mode)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {view !== "tables" && (
            <ErDiagram database={database} resolved={view === "resolved"} />
          )}
          {view === "tables" && (
            <>
              <ul className="archiv-tables">
                {rest.map((item) => (
                  <li key={item.name}>
                    <button
                      type="button"
                      className={`archiv-tablebtn ${picked === item.name ? "is-picked" : ""}`}
                      aria-pressed={picked === item.name}
                      onClick={() =>
                        setPicked(picked === item.name ? null : item.name)
                      }
                    >
                      <strong>{item.name}</strong>
                      <span className="archiv-cols">
                        {item.columns.join(", ")}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {table && (
                <Sheet
                  table={table}
                  hot={false}
                  hits={new Set()}
                  dim={false}
                  columns={new Set()}
                />
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

/** Spaltennamen einer Stufe ohne Tabellenvorsatz („tiere.name“ -> „name“). */
const bare = (label: string) => label.slice(label.lastIndexOf(".") + 1);

export default function ArchivView({
  task,
  state,
  speed,
  onAnimationBusyChange,
  onReady,
}: UniverseViewProps) {
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const busyRef = useRef(onAnimationBusyChange);
  busyRef.current = onAnimationBusyChange;
  const universe = state.universe as ArchivState | undefined;
  const board = useRef<HTMLDivElement>(null);
  const modell = task.chapterId === "welt-archiv-modell";
  const erFirst = ER_FIRST.has(task.id);

  const database = universe?.database ?? EMPTY;
  const stages =
    universe?.stages && state.steps > 0 ? universe.stages : undefined;
  const error = state.steps > 0 ? universe?.error : undefined;
  const result = universe?.result && !error ? universe.result : undefined;

  const focus = universe?.focus?.length
    ? universe.focus
    : database.tables.slice(0, 1).map((t) => t.name);
  const onBoard = focus.flatMap((name) =>
    database.tables.filter((t) => t.name === name),
  );
  const rest = database.tables.filter((t) => !focus.includes(t.name));
  const links = onBoard.some((table) =>
    table.foreignKeys?.some((fk) =>
      onBoard.some((other) => other.name === fk.references.table),
    ),
  );

  const keys = useMemo(() => {
    const set = new Set<string>();
    if (links)
      for (const table of onBoard)
        for (const fk of table.foreignKeys ?? [])
          if (onBoard.some((other) => other.name === fk.references.table)) {
            set.add(`${table.name}.${fk.column}`);
            set.add(`${fk.references.table}.${fk.references.column}`);
          }
    return set;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [database, focus.join(), links]);

  // Eine Vorführung gehört zu einer Abfrage; ein bloß neu angelegtes Zustandsobjekt startet sie nicht neu.
  const runKey = `${state.steps}|${universe?.query ?? ""}|${stages ? stages.length : -1}`;

  const steps = useMemo<Step[]>(() => {
    if (!stages || !result) return [];
    const list: Step[] = stages.map((stage) => ({
      label: stage.clause,
      text: stage.description,
      stage,
    }));
    list.push({
      label: "Ergebnis",
      text: `Das Ergebnis hat ${result.rows.length} ${result.rows.length === 1 ? "Zeile" : "Zeilen"} und ${result.columns.length} ${result.columns.length === 1 ? "Spalte" : "Spalten"}.`,
      result: true,
    });
    return list;
  }, [stages, result]);

  // -1: noch keine Abfrage; sonst Index des gezeigten Schritts.
  const [step, setStep] = useState(-1);
  const [reveal, setReveal] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef(0);
  const busy = useRef(false);
  const total = result?.rows.length ?? 0;
  const last = steps.length - 1;

  const setBusy = useCallback((value: boolean) => {
    if (busy.current !== value) {
      busy.current = value;
      busyRef.current(value);
    }
  }, []);
  const halt = useCallback(() => {
    window.clearTimeout(timer.current);
    setPlaying(false);
    setBusy(false);
  }, [setBusy]);

  /** Spielt ab Schritt `from` selbsttätig: jeder Schritt bleibt stehen, dann der nächste. */
  const play = useCallback(
    (from: number) => {
      window.clearTimeout(timer.current);
      setPlaying(true);
      setBusy(true);
      const show = (i: number) => {
        setStep(i);
        if (i < last) {
          setReveal(0);
          timer.current = window.setTimeout(
            () => show(i + 1),
            HOLD_MS / speedRef.current,
          );
          return;
        }
        // Letzter Schritt: Zeile für Zeile aufbauen, danach ist alles fertig.
        const each =
          Math.min(ROW_MS, MAX_REVEAL_MS / Math.max(1, total)) /
          speedRef.current;
        let shown = 0;
        setReveal(0);
        const tick = () => {
          shown++;
          setReveal(shown);
          if (shown < total) timer.current = window.setTimeout(tick, each);
          else {
            setPlaying(false);
            setBusy(false);
          }
        };
        if (total === 0) {
          setPlaying(false);
          setBusy(false);
        } else timer.current = window.setTimeout(tick, each);
      };
      show(from);
    },
    [last, total, setBusy],
  );

  useEffect(() => {
    onReady?.(true);
    return () => onReady?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  // Eine neue Abfrage startet die Vorführung (ohne Bewegung: gleich das Endbild).
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!steps.length) {
      setStep(-1);
      setReveal(0);
      setPlaying(false);
      setBusy(false);
      return;
    }
    if (reduced()) {
      setStep(steps.length - 1);
      setReveal(total);
      setPlaying(false);
      setBusy(false);
      return;
    }
    play(0);
    return () => {
      window.clearTimeout(timer.current);
      setBusy(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey]);

  const goto = (index: number) => {
    halt();
    const clamped = Math.max(0, Math.min(last, index));
    setStep(clamped);
    setReveal(clamped === last ? total : 0);
  };

  const current = steps[step];
  const stage = current?.stage;
  // Welche Zeilen der Ausgangstabellen sind in diesem Schritt noch dabei?
  const hits = useMemo(() => {
    const map = new Map<string, Set<number>>();
    for (const row of stage?.origins ?? [])
      for (const o of row) {
        const set = map.get(o.table) ?? new Set<number>();
        set.add(o.row);
        map.set(o.table, set);
      }
    return map;
  }, [stage]);
  const filtering = !!stage && stage.clause !== "FROM";
  const picking = stage?.clause === "SELECT";
  const selected = useMemo(
    () =>
      new Set(
        picking && stage
          ? stage.columns.flatMap((label) => [bare(label), label])
          : [],
      ),
    [picking, stage],
  );
  const middle =
    !!stage &&
    !["FROM", "SELECT"].includes(stage.clause) &&
    (stage.clause !== "WHERE" || onBoard.length > 1);
  const out = useRef<HTMLDivElement>(null);
  // Neue Zwischentabelle oder Ergebnis: ins Sichtfeld holen (ohne Bewegung springt es nur).
  useEffect(() => {
    if (step < 0 || !(middle || current?.result)) return;
    out.current?.scrollIntoView({
      block: "nearest",
      behavior: reduced() ? "auto" : "smooth",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  const shownRows = current?.result ? result!.rows.slice(0, reveal) : [];
  const done = !!current?.result && reveal >= total;
  const head = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLElement>(null);
  // Fertig aufgebaut: Das Ergebnis rückt direkt unter den klebenden Kopf.
  useEffect(() => {
    const section = resultRef.current;
    const view = section?.closest<HTMLElement>(".archiv-view");
    if (!done || !section || !view) return;
    const bar = head.current;
    const sticky =
      bar && getComputedStyle(bar).position === "sticky" ? bar.offsetHeight : 0;
    section.style.scrollMarginTop = `${sticky + 8}px`;
    const behavior = reduced() ? "auto" : "smooth";
    if (view.scrollHeight > view.clientHeight + 1)
      view.scrollTo({
        top:
          view.scrollTop +
          section.getBoundingClientRect().top -
          view.getBoundingClientRect().top -
          sticky -
          8,
        behavior,
      });
    else section.scrollIntoView({ block: "nearest", behavior });
  }, [done]);
  const label = `Datenarchiv, Tabellen: ${onBoard
    .map((table) => `${table.name} (${table.rows.length} Zeilen)`)
    .join(", ")}`;

  const icon = (d: string) => (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
  const showArrow = !!current && (middle || !!current.result);

  return (
    <div className={`archiv-view ${current?.result ? "is-result" : ""}`}>
      <div className="archiv-inner">
        <div className="archiv-head" ref={head}>
          {steps.length > 0 && (
            <nav className="archiv-stages" aria-label="Schritte der Abfrage">
              <ol>
                {steps.map((item, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      className={`archiv-chip ${i === step ? "is-active" : ""} ${i < step ? "is-done" : ""}`}
                      aria-current={i === step ? "step" : undefined}
                      onClick={() => goto(i)}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ol>
              <div className="archiv-controls">
                <button
                  type="button"
                  className="archiv-btn"
                  aria-label="Zurück"
                  title="Zurück"
                  disabled={step <= 0}
                  onClick={() => goto(step - 1)}
                >
                  {icon("M15 5l-7 7 7 7")}
                </button>
                <button
                  type="button"
                  className="archiv-btn"
                  aria-label="Weiter"
                  title="Weiter"
                  disabled={step >= last && done}
                  onClick={() => goto(step + 1)}
                >
                  {icon("M9 5l7 7-7 7")}
                </button>
                <button
                  type="button"
                  className="archiv-btn"
                  aria-label="Nochmal"
                  title="Nochmal abspielen"
                  onClick={() => {
                    setStep(0);
                    play(0);
                  }}
                >
                  {icon("M4 12a8 8 0 1 0 3-6.2M4 4v5h5")}
                </button>
                {playing && (
                  <button
                    type="button"
                    className="archiv-btn"
                    aria-label="Alles zeigen"
                    title="Alles zeigen"
                    onClick={() => goto(last)}
                  >
                    {icon("M6 5l6 7-6 7M13 5l6 7-6 7")}
                  </button>
                )}
              </div>
            </nav>
          )}
          {error && (
            <p className="archiv-error" role="alert">
              {error}
            </p>
          )}
          {current && (
            <p className="archiv-description" aria-live="polite">
              <strong>
                Schritt {step + 1} von {steps.length}
              </strong>{" "}
              {current.text}
            </p>
          )}
        </div>
        {universe?.target && !current?.result && (
          <p className="archiv-target">
            Ziel: {universe.target.columns.length}{" "}
            {universe.target.columns.length === 1 ? "Spalte" : "Spalten"},{" "}
            {universe.target.rows.length}{" "}
            {universe.target.rows.length === 1 ? "Zeile" : "Zeilen"}
          </p>
        )}
        <div className="archiv-flow">
          {onBoard.length > 0 && (
            <div className="archiv-board-wrap">
              <div
                ref={board}
                className={`archiv-board ${links ? "has-links" : ""} ${onBoard.length > 1 ? "is-multi" : ""}`}
                role="group"
                aria-label={label}
              >
                {onBoard.map((table) => (
                  <Sheet
                    key={`${table.name}`}
                    dataLabel
                    table={table}
                    hot={stage?.clause === "FROM"}
                    hits={hits.get(table.name) ?? new Set()}
                    dim={filtering}
                    keys={keys}
                    columns={
                      picking && onBoard.length > 0
                        ? new Set(
                            table.columns.filter(
                              (c) =>
                                selected.has(c) ||
                                selected.has(`${table.name}.${c}`),
                            ),
                          )
                        : new Set()
                    }
                  />
                ))}
                {links && <Links tables={onBoard} host={board} tick={step} />}
              </div>
              {links && (
                <p className="archiv-legend">
                  Linien verbinden Fremdschlüssel (Pfeil in der
                  Spaltenüberschrift) mit dem Primärschlüssel (unterstrichen)
                  der anderen Tabelle.
                </p>
              )}
            </div>
          )}
          {showArrow && (
            <div className="archiv-out" ref={out}>
              <div className="archiv-arrow" aria-hidden="true">
                <span>{current!.label}</span>
                <svg viewBox="0 0 48 24" width="48" height="24">
                  <path
                    d="M2 12h40M32 3l11 9-11 9"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              {middle && stage && (
                <div className="archiv-middle">
                  <h3>Zwischentabelle nach {stage.clause}</h3>
                  <DataTable
                    columns={stage.columns}
                    rows={stage.rows}
                    label={`Zwischentabelle nach ${stage.clause}`}
                    tall
                  />
                </div>
              )}
              {result && current?.result && (
                <section
                  className="archiv-result"
                  aria-label="Ergebnis"
                  ref={resultRef}
                >
                  <h3>
                    Ergebnis{" "}
                    <small>
                      {done
                        ? `${result.rows.length} ${result.rows.length === 1 ? "Zeile" : "Zeilen"}`
                        : `${shownRows.length} von ${result.rows.length} Zeilen`}
                    </small>
                  </h3>
                  <DataTable
                    columns={result.columns}
                    rows={shownRows}
                    label="Ergebnistabelle"
                    tall
                  />
                </section>
              )}
            </div>
          )}
        </div>
        {(rest.length > 0 || modell) && (
          <Schema
            key={task.id}
            database={database}
            rest={rest}
            er={modell}
            erFirst={erFirst}
            runs={state.steps}
          />
        )}
      </div>
    </div>
  );
}
