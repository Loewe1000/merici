import {
  type CSSProperties,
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
} from "../../../course/sql/types";
import type { UniverseViewProps } from "./UniverseView";
import { ErDiagram } from "./ArchivEr";
import { Arbeitsblatt, Ergebnis, Karteiblatt } from "./ArchivBlatt";
import { bare, breiteEm, lies, pruefSpalten } from "./archivSpalten";
import { reduced } from "./archivFlug";
import { TischFigur } from "./KiFigur";
import "./ki.css";
import "./archiv.css";

/**
 * Datenarchiv: der Karteiraum einer Naturstation. Auf dem Tisch liegen nur die Karteiblätter, die die Aufgabe braucht
 * (`state.focus`); alle anderen stecken in den Schubladen („Weitere Tabellen“). Eine Abfrage läuft in Schritten ab, einer nach dem
 * anderen: Tabelle, Verbund, Zeilen filtern, gruppieren, Spalten wählen, sortieren, Ergebnis aufbauen (Blätter und Bewegung in
 * ArchivBlatt.tsx und archivFlug.ts). Jeder Schritt bleibt lange genug stehen (Tempo-Einstellung), lässt sich einzeln
 * weiterschalten und entfällt bei reduzierter Bewegung.
 */

/** Verweildauer eines Schrittes bei Tempo 1 (ms). */
const HOLD_MS = 2400;
/** Zeit je Ergebniszeile beim Aufbau bei Tempo 1 (ms). */
const ROW_MS = 380;
const MAX_REVEAL_MS = 3600;
const EMPTY: SqlDatabase = { tables: [] };
const NONE = new Set<number>();
const NO_COLUMNS = new Set<string>();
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
      const sheet = cell.closest(".archiv-karte")!.getBoundingClientRect();
      const frame = cell.closest(".archiv-scroll")?.getBoundingClientRect();
      // Spalten, die im Rahmen weggescrollt sind, bekommen keine Linie.
      if (frame && (rect.right < frame.left + 4 || rect.left > frame.right - 4))
        return undefined;
      return {
        y: (rect.top + rect.bottom) / 2 - origin.top,
        l: sheet.left - origin.left,
        r: sheet.right - origin.left,
      };
    };
    const next: typeof paths = [];
    const sheets = [...box.querySelectorAll(".archiv-karte")].map(
      (sheet) => sheet.getBoundingClientRect().right - origin.left,
    );
    let lanes = 0;
    for (const pair of pairs) {
      const a = find(pair.from);
      const b = find(pair.to);
      if (!a || !b) continue;
      let p: [number, number], q: [number, number], d: string;
      if (a.r <= b.l || b.r <= a.l) {
        // nebeneinander: von der Innenkante der einen Tabelle zur Innenkante der anderen
        const aLeft = a.l < b.l;
        const lp: [number, number] = [aLeft ? a.r : a.l, a.y];
        const rp: [number, number] = [aLeft ? b.l : b.r, b.y];
        const mid = (lp[0] + rp[0]) / 2;
        d = `M${lp[0]},${lp[1]} C${mid},${lp[1]} ${mid},${rp[1]} ${rp[0]},${rp[1]}`;
        p = lp;
        q = rp;
      } else {
        // übereinander: Klammer außen an der rechten Kante, damit der Faden keine Daten verdeckt
        p = [a.r, a.y];
        q = [b.r, b.y];
        const out = Math.max(...sheets) + 9 + 7 * lanes++;
        const s = Math.sign(q[1] - p[1]) * 12;
        d = `M${p[0]},${p[1]} H${out - 12} Q${out},${p[1]} ${out},${p[1] + s} V${q[1] - s} Q${out},${q[1]} ${out - 12},${q[1]} H${q[0]}`;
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
    for (const sheet of box.querySelectorAll(".archiv-sheet"))
      observer.observe(sheet);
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
          <path className="archiv-faden-schatten" d={path.d} />
          <path d={path.d} pathLength="1" />
          {path.ends.map((end, i) => (
            <g key={i} transform={`translate(${end[0]} ${end[1]})`}>
              <circle r="6" />
              <circle className="is-glanz" cx="-1.6" cy="-1.8" r="1.7" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

/** Der Raum: Karteischrank mit leeren Schildern, davor der Tisch mit Lampe und Figur. Reine Kulisse, ohne Daten. */
function Raum({ laune }: { laune: "ruhig" | "froh" | "ratlos" }) {
  return (
    <div className="archiv-raum" aria-hidden="true">
      <svg
        className="archiv-schrank"
        width="100%"
        height="100%"
        focusable="false"
      >
        <defs>
          <pattern
            id="archiv-fach"
            width="168"
            height="96"
            patternUnits="userSpaceOnUse"
          >
            <rect width="168" height="96" fill="var(--archiv-fuge)" />
            <rect
              x="4"
              y="4"
              width="160"
              height="88"
              rx="7"
              fill="var(--archiv-front)"
            />
            <path
              d="M8 11Q8 7 13 7H155Q160 7 160 11"
              className="archiv-kante"
            />
            <path
              d="M12 30C50 24 110 36 156 28M12 66C60 72 100 60 156 68"
              className="archiv-maser"
            />
            <rect
              x="50"
              y="19"
              width="68"
              height="28"
              rx="4"
              fill="var(--archiv-messing)"
            />
            <rect
              x="54"
              y="23"
              width="60"
              height="20"
              rx="2"
              fill="var(--archiv-schild)"
            />
            <path d="M66 60H102Q101 76 84 76T66 60Z" className="archiv-griff" />
            <path d="M71 63.5H97" className="archiv-griffkante" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#archiv-fach)" />
      </svg>
      <div className="archiv-theke" />
      <svg className="archiv-lampe" viewBox="0 0 120 150" focusable="false">
        <path className="archiv-lampe-licht" d="M22 58 0 150H120L98 58Z" />
        <path
          d="M36 144H84M60 144V52"
          stroke="var(--w-messing)"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M18 62C22 34 38 24 60 24S98 34 102 62Z"
          fill="var(--w-petrol)"
        />
        <path
          d="M30 54C34 40 42 34 52 32"
          stroke="#fff"
          strokeOpacity=".4"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="60" cy="20" r="6" fill="var(--w-messing)" />
      </svg>
      <div className="archiv-figur">
        <TischFigur laune={laune} ding="stempel" />
      </div>
    </div>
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
  const [view, setView] = useState<"tables" | "er" | "resolved">(
    erFirst ? "er" : "tables",
  );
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
        <svg
          className="archiv-pfeil"
          viewBox="0 0 12 12"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M3.5 1.5 8.5 6 3.5 10.5" />
        </svg>
        {er
          ? "ER-Modell und weitere Tabellen"
          : `Weitere Tabellen · ${rest.length}`}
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
                      className={`archiv-tablebtn t-${item.name} ${picked === item.name ? "is-picked" : ""}`}
                      aria-pressed={picked === item.name}
                      onClick={() =>
                        setPicked(picked === item.name ? null : item.name)
                      }
                    >
                      <span className="archiv-fachschild">
                        <strong>{item.name}</strong>
                        <span className="archiv-cols">
                          {item.columns.join(", ")}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {table && (
                <Karteiblatt
                  table={table}
                  hot={false}
                  hits={NONE}
                  dim={false}
                  sort={false}
                  columns={NO_COLUMNS}
                  speed={1}
                />
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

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
  const columnsOn = (table: SqlTable) =>
    picking
      ? new Set(
          table.columns.filter(
            (c) => selected.has(c) || selected.has(`${table.name}.${c}`),
          ),
        )
      : NO_COLUMNS;
  // Reicht das Karteiblatt, um den Schritt zu zeigen? Sonst liegt die Zwischentabelle daneben: bei mehreren Tabellen, nach dem
  // Gruppieren, bei umbenannten Spalten und wenn die Abfrage eine Tabelle nutzt, die gar nicht auf dem Tisch liegt.
  const onSheet =
    !!stage &&
    ["FROM", "WHERE", "SELECT"].includes(stage.clause) &&
    !stages!
      .slice(0, step)
      .some((s) => s.clause === "JOIN" || s.clause === "GROUP BY") &&
    (stage.clause === "FROM" || onBoard.length === 1) &&
    [...hits.keys()].every((name) =>
      onBoard.some((table) => table.name === name),
    ) &&
    (!picking || onBoard.some((table) => columnsOn(table).size > 0));
  const middle = !!stage && !onSheet;
  const query = universe?.query ?? "";
  const stmt = useMemo(() => (stages ? lies(query) : null), [stages ? query : ""]); // eslint-disable-line react-hooks/exhaustive-deps
  const pruef = useMemo(
    () =>
      stages && stage?.clause === "WHERE"
        ? new Set(pruefSpalten(lies(query), stages, step).map((c) => bare(stage.columns[c])))
        : NO_COLUMNS,
    [stages, stage, step, query],
  );
  // Große Bühne (Beamer): Schrift und Zeilen wachsen, solange alles ganz zu sehen ist. Gerechnet wird je Schritt; im Lauf der
  // Vorführung wird die Schrift höchstens kleiner, sie springt also nicht hin und her.
  const [platz, setPlatz] = useState<[number, number]>([0, 0]);
  const groessen = useMemo(() => {
    const [w, h] = platz;
    if (w < 736 || h < 480) return [1];
    const em = Math.max(15, Math.min(24, 8.8 + 0.0085 * w));
    const zeilen = (n: number) => 1.9 * n + 6.6;
    const breit = onBoard.map((t) => breiteEm(t.columns, t.rows));
    const viele = onBoard.length > 1;
    const neben = viele ? breit.reduce((a, b) => a + b + 1.6, 1.6) : (breit[0] ?? 0);
    const hoch = onBoard.map((t) => zeilen(t.rows.length));
    // Nebeneinander oder untereinander, je nachdem, was die Schrift größer lässt.
    let f = Math.max(
      Math.min((w - 40) / em / neben, h / em / Math.max(...hoch)),
      viele ? Math.min((w - 40) / em / (Math.max(...breit) + 1.6), h / em / hoch.reduce((a, b) => a + b + 1.1, 2)) : 0,
    );
    const rund = (x: number) => Math.max(1, Math.min(1.4, Math.floor(x * 50) / 50));
    return [
      rund(f),
      ...steps.map((schritt) => {
        // Was in diesem Schritt neben den Tabellen liegt: das Ergebnis oder die Zwischentabelle.
        const s = schritt.stage;
        const t = schritt.result ? result : s && s.clause !== "FROM" && (viele || !["WHERE", "SELECT"].includes(s.clause)) ? s : null;
        if (t) f = Math.min(f, (w - 178) / em / (Math.max(...breit) + Math.max(10.6, breiteEm(t.columns, t.rows))), h / em / zeilen(t.rows.length));
        return rund(f);
      }),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platz, database, focus.join(), runKey]);
  const gross = groessen[Math.min(step + 1, groessen.length - 1)];
  const outColumns =
    (current?.result ? result?.columns : stage?.columns)?.length ?? 0;
  const showOut = !!current && (middle || !!current.result);
  const roll = useRef<HTMLDivElement>(null);
  // Zwischentabelle und Ergebnis liegen oben; dorthin geht der Blick bei jedem Schritt.
  useEffect(() => {
    if (step < 0 || !roll.current) return;
    roll.current.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
    // Auf dem Handy läuft die Schrittleiste seitlich: Der aktuelle Schritt bleibt sichtbar.
    const chip = roll.current.querySelector<HTMLElement>(
      ".archiv-chip.is-active",
    );
    const bar = chip?.closest("ol");
    if (chip && bar)
      bar.scrollLeft =
        chip.offsetLeft -
        bar.offsetLeft -
        (bar.clientWidth - chip.offsetWidth) / 2;
  }, [step]);
  const done = !!current?.result && reveal >= total;
  const stamp = !done
    ? null
    : state.status === "success"
      ? "ok"
      : state.status === "error"
        ? "nein"
        : null;
  const target = universe?.target;
  const ziel =
    target &&
    `Ziel: ${target.columns.length} ${target.columns.length === 1 ? "Spalte" : "Spalten"}, ${target.rows.length} ${target.rows.length === 1 ? "Zeile" : "Zeilen"}`;
  // Auf dem Handy ist der Text auf zwei Zeilen gekürzt, Antippen zeigt ihn ganz.
  const [langText, setLangText] = useState(false);
  useEffect(() => setLangText(false), [step]);

  // Freier Platz unter dem Kopf (die Tabelle endet auf der Bühne) und Platz für Figur und Lampe: Sie stehen nur da, wo kein Blatt liegt.
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const host = root.current,
      box = roll.current;
    if (!host || !box) return;
    const head = box.querySelector<HTMLElement>(".archiv-head")!;
    const measure = () => {
      box.style.setProperty("--kopf", `${head.offsetHeight}px`);
      const frei = box.clientHeight - 118;
      setPlatz((alt) => (alt[0] === box.offsetWidth && alt[1] === frei ? alt : [box.offsetWidth, frei]));
      const sheets = [...box.querySelectorAll(".archiv-karte, .archiv-kopfzeile, .archiv-reiter, .archiv-schema, .archiv-legend, .archiv-arrow")].map((s) => s.getBoundingClientRect());
      for (const thing of host.querySelectorAll(".archiv-figur, .archiv-lampe")) {
        const t = thing.getBoundingClientRect();
        const covered = sheets.some((s) => s.right > t.left - 4 && s.left < t.right + 4 && s.bottom > t.top && s.top < t.bottom);
        thing.classList.toggle("is-verdeckt", covered);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const el of [host, head, ...box.querySelectorAll(".archiv-flow, .archiv-out, .archiv-karte, .archiv-schema")]) observer.observe(el);
    box.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      box.removeEventListener("scroll", measure);
    };
  }, [step, showOut, database, focus.length]);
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
  return (
    <div
      className="archiv-view w-voll"
      ref={root}
      style={{ "--archiv-takt": 1 / Math.max(0.25, speed) } as CSSProperties}
    >
      <Raum
        laune={
          stamp === "ok"
            ? "froh"
            : error || stamp === "nein"
              ? "ratlos"
              : "ruhig"
        }
      />
      <div className="archiv-rolle" ref={roll}>
        <div className="archiv-inner" style={{ "--gross": gross } as CSSProperties}>
          <div className="archiv-head">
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
              </nav>
            )}
            {steps.length > 0 && (
              <div className="archiv-satz">
              {current && (
                <div className="archiv-text">
                  <p
                    className={`archiv-description ${langText ? "is-lang" : ""}`}
                    aria-live="polite"
                    onClick={() => setLangText(!langText)}
                  >
                    <strong className="archiv-schrittzahl">
                      Schritt {step + 1} von {steps.length}
                    </strong>{" "}
                    {current.text}
                  </p>{" "}
                  {ziel && !current.result && <span className="archiv-zielklein">{ziel}</span>}
                </div>
              )}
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
              </div>
            )}
            {error && (
              <p className="archiv-error" role="alert">
                {error}
              </p>
            )}
          </div>
          {ziel && !current && <p className="archiv-target">{ziel}</p>}
          <div
            className={`archiv-flow ${showOut ? "has-out" : ""} ${showOut && outColumns <= 4 ? "is-schmal" : ""}`}
          >
            {onBoard.length > 0 && (
              <div className="archiv-board-wrap">
                <div
                  ref={board}
                  className={`archiv-board ${links ? "has-links" : ""} ${onBoard.length > 1 ? "is-multi" : ""}`}
                  role="group"
                  aria-label={label}
                >
                  {onBoard.map((table) => (
                    <Karteiblatt
                      key={table.name}
                      dataLabel
                      stmt={stmt}
                      table={table}
                      hot={stage?.clause === "FROM" && hits.has(table.name)}
                      hits={hits.get(table.name) ?? NONE}
                      dim={filtering}
                      sort={onBoard.length === 1}
                      keys={keys}
                      columns={columnsOn(table)}
                      pruef={onSheet ? pruef : NO_COLUMNS}
                      speed={speed}
                    />
                  ))}
                  {links && <Links tables={onBoard} host={board} tick={step} />}
                </div>
                {links && (
                  <p className="archiv-legend">
                    Fäden verbinden Fremdschlüssel (Pfeil in der
                    Spaltenüberschrift) mit dem Primärschlüssel (unterstrichen)
                    der anderen Tabelle.
                  </p>
                )}
              </div>
            )}
            {showOut && (
              <>
                <div className="archiv-arrow" aria-hidden="true">
                  <span>{current!.label}</span>
                  <svg viewBox="0 0 48 24">
                    <path d="M2 12h40M32 3l11 9-11 9" />
                  </svg>
                </div>
                <div className="archiv-out">
                  {middle && stages && (
                    <Arbeitsblatt
                      stages={stages}
                      index={step}
                      query={query}
                      speed={speed}
                    />
                  )}
                  {result && current?.result && (
                    <Ergebnis
                      columns={result.columns}
                      rows={result.rows}
                      shown={reveal}
                      stamp={stamp}
                    />
                  )}
                </div>
              </>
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
    </div>
  );
}
