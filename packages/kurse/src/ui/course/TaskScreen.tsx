import {
  Carrot,
  Check,
  ChevronDown,
  Clock,
  Pencil,
  ChevronLeft,
  Ellipsis,
  Info,
  Plus,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  StepForward,
  X,
} from "lucide-react";
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  Button,
  Hint,
  IconButton,
  Menu,
  MoreMenu,
  Tabs,
  tabPanelProps,
  Tag,
  type MenuEntry,
} from "./ds";
import type { BlockEditorHandle } from "./BlockEditor";
import Splitter from "./Splitter";
import IoPanel from "./IoPanel";
import {
  countBlocks,
  type Evaluation,
  type Program,
  type Task,
  type WorldState,
} from "../../course/engine";
import { editorModes, type Mode } from "./draftStore";
import type { BlockWorkspace } from "../../course/blockProgram";
import { getUniverse } from "../../course/universes";
import { taskToolbox } from "./blockDefinitions";
import { FeedbackCard, FeedbackLive, TipCard } from "./FeedbackCard";
import TaskText from "./TaskText";
import FigurText from "./FigurText";
import { aenderungen, pruefText, pruefWelten, zaehlerName } from "./model";
import { figurText } from "../../course/figur";
import { useFigur } from "../../course/useFigur";
import { statusLabel, useOnline } from "./runnerUi";
import type { ConceptState } from "./useCourseRunner";

const CodeEditor = lazy(() => import("./CodeEditor"));
const BlockEditor = lazy(() => import("./BlockEditor"));
const World = lazy(() => import("./World"));
const UniverseView = lazy(() => import("./universes/UniverseView"));
const AutomatonEditor = lazy(() => import("./universes/AutomatonEditor"));

export type { Mode };

const MODE_LABEL: Record<string, string> = {
  blocks: "Blöcke",
  python: "Python",
  javascript: "JavaScript",
  sql: "SQL",
  automaton: "Automat",
};

const SPEEDS = [0.5, 1, 2, 4] as const;
const speedText = (value: number) => `${String(value).replace(".", ",")}×`;

export interface TaskScreenProps {
  userId: string;
  task: Task;
  /** Aufgabe samt der gespielten Welt */
  worldTask: Task;
  /** Pflicht oder Kür (freiwillig) */
  pflicht: boolean;
  /** Nummer im Kapitel: „Aufgabe 3 von 13“ */
  position: { number: number; total: number };
  chapterTitle: string;
  /** Kurzname des Kurses/der Welt für die Kopfzeile („Garten“) */
  worldName?: string;
  taskOpen: boolean;

  state: WorldState;
  speed: number;
  onSpeed: (value: number) => void;
  running: boolean;
  animating: boolean;
  busy: boolean;
  worldLoading: boolean;
  roundReady: boolean;
  worldReady: boolean;
  editorReady: boolean;
  onAnimationBusy: (busy: boolean) => void;
  onWorldReady: (ready: boolean) => void;
  worldFocus: RefObject<HTMLDivElement | null>;
  onNewWorld: () => void;

  mode: Mode;
  program: Program;
  code: string;
  workspace?: BlockWorkspace;
  detailsReady: boolean;
  editorRef: RefObject<BlockEditorHandle | null>;
  onSwitchMode: (mode: Mode) => void;
  onProgramChange: (program: Program) => void;
  onWorkspaceChange: (workspace: BlockWorkspace) => void;
  onTextChange: (text: string) => void;
  onEditorReady: (ready: boolean) => void;
  onResetProgram: () => void;
  /** Befehlssprache wählen (Menü am Editor); Einträge Deutsch/Englisch */
  commandLanguageEntries?: MenuEntry[];
  onReloadDetails: () => void;
  activeLine: number | null;

  onRun: () => void;
  onStep: () => void;
  onResetWorld: () => void;

  grade: Evaluation | null;
  checking: boolean;
  terminal: boolean;

  hints: string[];
  hintLevel: number;
  hintsOpen: boolean;
  onHintsOpen: () => void;
  onHintNext: () => void;
  onHintsClose: () => void;

  /** Verständnisfrage nach dem Erfolg (nur Level mit `check`) */
  concept: ConceptState | null;
  onConceptAnswer: (optionId: string) => void;

  /** Es gibt ein nächstes offenes Pflicht-Level in dieser Welt */
  hasNext: boolean;
  /** alle Pflicht-Level des Kapitels geschafft */
  chapterDone: boolean;
  onNext: () => void;
  onBack: () => void;
  /** Zurück zur Kapitelübersicht (Beschriftung im Menü) */
  backLabel: string;
  /** „Fehler melden“ im Menü: stand ist eine kurze Beschreibung für das Team, danach() läuft nach dem Dialog */
  onReport: (stand: string, danach: () => void) => void;

  saveState: string;
  pendingCount: number;

  notice: string;
  onDismissNotice: () => void;
}

/** Kurzer Stand für „Fehler melden“: Programm und was gerade offen ist */
function standText({ mode, code, program, running, grade, hintsOpen, hintLevel }: TaskScreenProps): string {
  const text = mode === "blocks" || mode === "automaton" ? JSON.stringify(program) : code;
  return [
    `Ansicht: ${MODE_LABEL[mode] ?? mode}`,
    running ? "Lage: Programm läuft" : grade ? `Lage: geprüft (${grade.status})` : "",
    hintsOpen ? `Tipp ${hintLevel} offen` : "",
    `Programm: ${text}`,
  ].filter(Boolean).join("\n");
}

/** Aufgabenkopf: ‹ Kurs, Kapitel und Stand der Aufgabe, Speicherstatus, ⋯. */
function TaskBar(props: TaskScreenProps) {
  const { saveState, pendingCount, speed, onSpeed } = props;
  const online = useOnline();
  const shown = saveState || (!online || pendingCount > 0 ? "Wartet auf Verbindung" : "");
  const warn =
    !!shown &&
    ["Wartet auf Verbindung", "Nicht", "Auf diesem"].some((start) =>
      shown.startsWith(start),
    );
  const text = shown ? statusLabel(shown, pendingCount) : "";
  const pending = shown === "Wird gespeichert …";
  const unsaved = shown === "Ungespeicherte Änderungen";
  /** Das sichtbare Wort: dieselben Wörter auf jedem Bildschirm, keine Abkürzungen. */
  const word = shown === "Gespeichert" ? "Gespeichert" : pending ? "Speichert" : unsaved ? "Ungespeichert" : text;
  const latest = useRef(props);
  latest.current = props;
  // Ein laufendes Programm macht Pause, solange der Dialog offen ist
  const report = () => {
    const { running, onRun } = props;
    if (running) onRun();
    props.onReport(standText(props), () => { if (running && !latest.current.running) latest.current.onRun(); });
  };
  const entries: MenuEntry[] = [
    {
      label: `Tempo: ${speedText(speed)}`,
      onSelect: () =>
        onSpeed(
          SPEEDS[
            (SPEEDS.indexOf(speed as (typeof SPEEDS)[number]) + 1) %
              SPEEDS.length
          ],
        ),
    },
    { label: props.backLabel, onSelect: props.onBack },
    { label: "Fehler melden", onSelect: report },
  ];
  const chapterParts = props.chapterTitle.split(" · ");
  return (
    <header className="st-taskbar">
      <button
        type="button"
        className="st-back"
        onClick={props.onBack}
        aria-label={`${props.backLabel} öffnen`}
      >
        <ChevronLeft size={22} aria-hidden="true" />
        <span>Kurs</span>
      </button>
      <p className="st-taskbar__where">
        <span className="st-taskbar__chapter">
          {props.worldName && props.worldName !== chapterParts[0] && (
            <span className="st-taskbar__world">{props.worldName} · </span>
          )}
          {chapterParts[0]}
        </span>
        <span className="ui-meta">
          Aufgabe {props.position.number} von {props.position.total}
          {chapterParts.length > 1 && <span className="st-taskbar__kapitel"> · {chapterParts.slice(1).join(" · ")}</span>}
        </span>
      </p>
      {shown && (
        <span
          className={`save-status st-save${shown === "Gespeichert" ? " saved" : ""}${warn ? " is-warn" : ""}${pending ? " is-pending" : ""}${unsaved ? " is-unsaved" : ""}`}
          role="status"
          title={unsaved ? "Noch nicht gespeichert, wird beim Start gespeichert" : shown}
          aria-label={unsaved ? "Noch nicht gespeichert, wird beim Start gespeichert" : shown}
        >
          {shown === "Gespeichert" ? (
            <Check size={16} aria-hidden="true" />
          ) : unsaved ? (
            <Pencil size={16} aria-hidden="true" />
          ) : (
            <Clock size={16} aria-hidden="true" />
          )}
          <span>{word}</span>
        </span>
      )}
      <MoreMenu items={entries} label="Weitere Aktionen" />
    </header>
  );
}

/** Der erste Satz der Aufgabe als Kurzziel (kein Schnitt nach „z. B.“, „d. h.“, „ca.“, „bzw.“ oder mitten in einer Zahl); höchstens 140 Zeichen. */
function kurzziel(text: string): string {
  const flat = text.replace(/[`*_]/g, "").replace(/\s+/g, " ").trim();
  const re = /[.!?:](?=\s|$)/g;
  let end = flat.length;
  for (let m = re.exec(flat); m; m = re.exec(flat)) {
    const before = flat.slice(0, m.index).split(" ").pop() ?? "";
    if (m[0] === "." && (before.length <= 1 || /^(ca|bzw|usw|vgl|ggf|d|z|u|a|h|B|Nr)$/i.test(before) || /^\d+$/.test(before))) continue;
    end = m.index + (m[0] === ":" ? 0 : 1);
    break;
  }
  const first = flat.slice(0, end).trim();
  return first.length > 140 ? first.slice(0, 137).replace(/\s+\S*$/, "") + " …" : first;
}

/** Handy, Ansicht „Programm“: eine Zeile mit dem Titel; „Aufgabe zeigen“ klappt den Text an Ort und Stelle auf. */
function CompactTask(props: TaskScreenProps) {
  const [open, setOpen] = useState(false);
  const { task } = props;
  const ziel = kurzziel(task.description);
  return (
    <section className="st-compact" aria-label="Aufgabe">
      <div className="st-compact__row">
        <strong className="st-compact__title"><FigurText>{task.title}</FigurText></strong>
        <button
          type="button"
          className="st-compact__toggle"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Aufgabe verbergen" : "Aufgabe zeigen"}
        </button>
      </div>
      {!open && ziel && <p className="st-compact__goal"><TaskText text={ziel} /></p>}
      {open && (
        <div className="st-compact__text">
          <TaskText text={task.description} />
        </div>
      )}
    </section>
  );
}

/** Sichtbare Namen der Zahlenfelder, wo das kurze Wort der Welt allein nichts erklärt */
const STAT_LABEL: Record<string, string> = { Zeilen: "Ergebnis-Zeilen", Klausel: "Aktuelle Klausel" };

function WorldStage(props: TaskScreenProps) {
  const { worldTask, state, task } = props;
  const figur = useFigur();
  const universe = worldTask.universe && worldTask.universe !== "garten";
  const stats =
    state.universe !== undefined
      ? getUniverse(worldTask.universe)?.stats?.(
          state.universe,
          worldTask.universeSetup,
        )
      : undefined;
  const zaehler = zaehlerName(worldTask.universe);
  const maxActions = task.requirements?.maxActions;
  const editLimit = task.requirements?.editLimit;
  const geaendert = editLimit === undefined ? 0 : aenderungen(task.starter, props.program);
  const carrotTarget =
    typeof worldTask.expected?.collected === "number"
      ? worldTask.expected.collected
      : worldTask.carrots.length;
  // „0/0“ sagt nichts; im Dunkeln bleibt der Zähler stehen, weil er die Karte nicht verraten darf.
  const showCarrots = worldTask.carrots.length > 0 && (worldTask.eyeOnly || carrotTarget > 0 || state.collected.length > 0);
  const hasZaehler = !!zaehler || maxActions !== undefined;
  const hasStats = hasZaehler || showCarrots || editLimit !== undefined || !!stats?.length;
  const [einzahl, mehrzahl] = zaehler ?? ["Befehl", "Befehle"];
  const bar = useRef<HTMLDivElement>(null);
  // Die Kameraknöpfe (World.tsx) stehen unter der Weltleiste; deren Höhe wechselt, wenn der Stand umbricht.
  useEffect(() => {
    const element = bar.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() =>
      element.closest<HTMLElement>(".st-stage")?.style.setProperty("--bar-h", `${element.offsetHeight}px`),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <section
      className={`st-stage${worldTask.universe === "musik" || worldTask.universe === "lager" ? ` st-stage--${worldTask.universe}` : ""}`}
      aria-label={figurText("Nutrottos Welt", figur)}
    >
      <div className="world-stage">
        <Suspense
          fallback={
            <div className="platform-loading" role="status">
              Welt lädt …
            </div>
          }
        >
          {universe ? (
            <UniverseView
              key={worldTask.id}
              task={worldTask}
              state={state}
              speed={props.speed}
              focusArea={props.worldFocus}
              onAnimationBusyChange={props.onAnimationBusy}
              onReady={props.onWorldReady}
            />
          ) : (
            <World
              task={worldTask}
              state={state}
              speed={props.speed}
              focusArea={props.worldFocus}
              onAnimationBusyChange={props.onAnimationBusy}
              onReady={props.onWorldReady}
            />
          )}
        </Suspense>
      </div>
      <div className="world-focus-area" ref={props.worldFocus}>
        <div className="world-bar" ref={bar}>
        {hasStats && (
        <div className="world-stats" role="group" aria-label="Stand der Welt">
          {hasZaehler && (
            <span
              className={`world-stat${maxActions !== undefined && state.steps > maxActions ? " is-over" : ""}`}
              data-stat="steps"
              title={
                maxActions !== undefined
                  ? `So viele Befehle hat dein Programm ausgeführt. Höchstens ${maxActions} sind erlaubt.`
                  : "So viele Befehle hat dein Programm ausgeführt"
              }
            >
              <span className="world-stat__label">
                {state.steps === 1 && maxActions === undefined ? `${einzahl}:` : `${mehrzahl}:`}
              </span>
              <strong>{maxActions === undefined ? state.steps : `${state.steps} von höchstens ${maxActions}`}</strong>
            </span>
          )}
          {editLimit !== undefined && (
            <span
              className={`world-stat${geaendert > editLimit ? " is-over" : ""}`}
              data-stat="edits"
              title={`So viele Stellen des vorgegebenen Programms hast du geändert. Höchstens ${editLimit} sind erlaubt.`}
            >
              <span className="world-stat__label">Änderungen</span>
              <strong>{geaendert} von {editLimit}</strong>
            </span>
          )}
          {showCarrots && (
            <span className="world-stat" data-stat="carrots">
              <Carrot size={16} aria-hidden="true" />
              <span className="world-stat__label">Karotten</span>
              <strong>
                {state.collected.length}
                {/* Im Dunkeln verrät die Gesamtzahl die Karte: sie erscheint erst nach dem Erfolg. */}
                {worldTask.eyeOnly && state.status !== "success" ? "" : `/${carrotTarget}`}
              </strong>
            </span>
          )}
          {stats?.map((stat) => (
            <span
              className="world-stat"
              key={stat.label}
              title={
                stat.label === "Richtig"
                  ? "Richtig: So viele Töne am Anfang stimmen schon mit dem Ziel überein. Erst wenn die Zahl vollständig ist (zum Beispiel 4 von 4), ist die Melodie geschafft."
                  : stat.label === "Gespielt"
                    ? "Gespielt: So viele Töne hat dein Programm schon gespielt. Ob sie stimmen, zeigt die Notenrolle."
                    : stat.label === "Zeilen"
                      ? "Zeilen: So viele Zeilen hat das Ergebnis deiner Abfrage. Zum Vergleich: Das Ziel steht unter der Tabelle."
                      : stat.label === "Klausel"
                        ? "Klausel: Der Teil der Abfrage, der gerade dran ist (zum Beispiel SELECT, FROM oder WHERE)."
                        : undefined
              }
            >
              <span className="world-stat__label">{STAT_LABEL[stat.label] ?? stat.label}</span>
              <strong>{stat.value}</strong>
            </span>
          ))}
          {stats?.some((stat) => stat.label === "Zeilen") && (
            <p className="world-stats__note">
              Ergebnis-Zeilen: so viele Zeilen liefert deine Abfrage. Aktuelle Klausel: der Teil der Abfrage, der gerade geprüft wird. „–“ heißt: noch nicht ausgeführt.
            </p>
          )}
        </div>
        )}
        <div className="world-actions" role="group" aria-label="Welt">
          <button
            type="button"
            className="world-action"
            aria-label="Welt zurücksetzen"
            title="Welt zurücksetzen"
            onClick={props.onResetWorld}
            disabled={!props.taskOpen}
          >
            <RotateCcw size={20} aria-hidden="true" />
          </button>
          {task.variableWorld && (
            <button
              type="button"
              className="world-action world-action--wide new-world-button"
              onClick={props.onNewWorld}
              disabled={
                props.worldLoading ||
                props.running ||
                props.animating ||
                !props.taskOpen
              }
              title="Eine neue zufällige Welt starten. Dein Programm bleibt erhalten."
              aria-label="Neue Welt"
            >
              <Shuffle size={20} aria-hidden="true" />
              <span className="new-world-label">
                {props.worldLoading ? "Welt lädt …" : "Neue Welt"}
              </span>
            </button>
          )}
        </div>
        </div>
      </div>
    </section>
  );
}

/** Ruhiger Hinweis bei wechselnden Welten: Das Programm muss überall passen. */
function WeltHinweis(props: TaskScreenProps) {
  const count = pruefWelten(props.worldTask) ?? 1;
  if (count < 2 && !props.task.variableWorld) return null;
  return (
    <span className="st-welten">
      <Shuffle size={14} aria-hidden="true" />
      {count > 1
        ? pruefText(props.worldTask.universe, count)
        : "Die Welt wechselt: Dein Programm soll immer passen"}
    </span>
  );
}

/** Der Kasten, der wirklich scrollt: Ist der eigene per CSS aufgelöst (display: contents, Musik), dann der darum. */
const scrollBox = (hinweis: HTMLElement | null) => {
  const own = hinweis?.parentElement;
  return own && getComputedStyle(own).display === "contents" ? own.parentElement : own;
};

/** Am unteren Rand eines Kastens mit eigenem Scrollen: zeigt, dass darunter noch etwas steht. */
function MoreBelow() {
  const ref = useRef<HTMLButtonElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const own = ref.current?.parentElement;
    if (!own || typeof ResizeObserver === "undefined") return;
    const boxes = [own, own.parentElement].filter((box): box is HTMLElement => !!box);
    const check = () => {
      const box = scrollBox(ref.current);
      setMore(!!box && box.clientHeight > 0 && box.scrollHeight - box.scrollTop - box.clientHeight > 12);
    };
    const sizes = new ResizeObserver(check);
    const watch = () => { for (const box of boxes) { sizes.observe(box); for (const child of box.children) sizes.observe(child); } check(); };
    const content = new MutationObserver(watch);
    content.observe(own, { childList: true, subtree: true, characterData: true });
    for (const box of boxes) box.addEventListener("scroll", check, { passive: true });
    watch();
    return () => { sizes.disconnect(); content.disconnect(); for (const box of boxes) box.removeEventListener("scroll", check); };
  }, []);
  return (
    <button
      ref={ref}
      type="button"
      className={`st-more${more ? " is-on" : ""}`}
      aria-hidden="true"
      tabIndex={-1}
      onClick={() => {
        const box = scrollBox(ref.current);
        box?.scrollBy({ top: box.clientHeight * 0.7, behavior: "smooth" });
      }}
    >
      <span><ChevronDown size={16} /> Weiter unten</span>
    </button>
  );
}

function TaskCard(props: TaskScreenProps) {
  const { task, taskOpen, hintsOpen } = props;
  return (
    <section
      className="ui-card ui-card--student st-taskcard"
      aria-labelledby="task-title"
    >
      <div className="st-taskcard__top">
        <h1 id="task-title" className="ui-title-xl">
          <FigurText>{task.title}</FigurText>
        </h1>
        {task.knobel ? (
          <Tag title="Knobelaufgabe: besonders knifflig, freiwillig">★ Knobelaufgabe</Tag>
        ) : (
          !props.pflicht && <Tag tone="kuer">freiwillig</Tag>
        )}
        {taskOpen && <WeltHinweis {...props} />}
      </div>
      <div
        className={`st-taskcard__text${taskOpen ? "" : " task-access-status"}`}
        role={taskOpen ? undefined : "status"}
      >
        {taskOpen ? (
          <TaskText text={task.description} />
        ) : (
          "Aufgabe pausiert. Dein Programm bleibt erhalten."
        )}
      </div>
      <div className="st-taskcard__actions">
        {!hintsOpen && (
          <Button
            variant="secondary"
            icon={<Lightbulb size={18} aria-hidden="true" />}
            aria-expanded={false}
            disabled={!taskOpen}
            onClick={props.onHintsOpen}
          >
            Tipp ansehen
          </Button>
        )}
      </div>
    </section>
  );
}

/** Einspaltig scrollt die ganze Seite: so weit, dass das Element zwischen Kopf und Erfolgsleiste steht. */
function insBild(element: HTMLElement | null) {
  if (!element) return;
  if (window.matchMedia("(min-width: 1000px)").matches) {
    element.scrollIntoView?.({ block: "nearest" });
    return;
  }
  const task = element.closest(".st-task");
  const head = task?.querySelector(".st-panelswitch") ?? task?.querySelector(".st-taskbar");
  const dock = task?.querySelector(".st-dock");
  const box = element.getBoundingClientRect();
  // Ist das Element höher als der Platz, bleibt sein Anfang unter dem Kopf.
  const by = Math.min(
    box.bottom - (dock?.getBoundingClientRect().top ?? window.innerHeight) + 8,
    box.top - (head?.getBoundingClientRect().bottom ?? 0) - 8,
  );
  if (box.height === 0 || by <= 0) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollBy({ top: by, behavior: calm ? "auto" : "smooth" });
}

/** Verständnisfrage nach dem Erfolg: eine Frage, ein Tipp auf die Antwort, danach die Erklärung. */
function ConceptCard({ concept, onAnswer }: { concept: ConceptState; onAnswer: (optionId: string) => void }) {
  const answered = concept.result !== null;
  const card = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  // Einspaltig liegt die Frage sonst hinter der Erfolgsleiste; im breiten Layout hat sie ihren festen Platz.
  useEffect(() => { if (!window.matchMedia("(min-width: 1000px)").matches) insBild(card.current); }, []);
  // Die Erklärung steht unter den Antworten: nach der Antwort ins Bild holen.
  useEffect(() => { if (answered) insBild(result.current); }, [answered]);
  return (
    <div ref={card} className="st-fb st-concept" role="group" aria-label="Verständnisfrage">
      <p className="st-fb__head">
        <Lightbulb size={16} strokeWidth={2.6} aria-hidden="true" />
        <span>Kurze Frage</span>
      </p>
      <p className="st-fb__msg"><FigurText>{concept.prompt}</FigurText></p>
      <div className="st-concept__options">
        {concept.options.map((option) => {
          const chosen = concept.answer === option.id;
          const verdict = answered && chosen ? (concept.result!.correct ? " is-right" : " is-wrong") : "";
          return (
            <button
              key={option.id}
              type="button"
              className={`st-concept__option${chosen ? " is-chosen" : ""}${verdict}`}
              aria-pressed={chosen}
              disabled={concept.sending || (answered && concept.result!.correct === true)}
              onClick={() => onAnswer(option.id)}
            >
              <FigurText>{option.label}</FigurText>
            </button>
          );
        })}
      </div>
      {concept.sending && <p className="ui-meta" role="status">Wird gesendet …</p>}
      {answered && (
        <p ref={result} className={`st-concept__result ${concept.result!.correct ? "is-right" : "is-wrong"}`} role="status">
          {concept.result!.correct ? "Richtig. " : "Noch nicht ganz. "}
          <FigurText>{concept.result!.explanation}</FigurText>
        </p>
      )}
    </div>
  );
}

function Slot(props: TaskScreenProps) {
  const { grade, state, terminal, checking, hintsOpen } = props;
  const [tab, setTab] = useState<"versuch" | "tipp">("tipp");
  const success = terminal && grade?.status === "success";
  const failure: string | null = terminal
    ? grade
      ? grade.status === "error"
        ? grade.message
        : null
      : state.status === "error"
        ? state.message
        : null
    : null;
  const unstartable =
    state.status === "error" &&
    !!state.error &&
    ["syntax", "validation"].includes(state.error.code) &&
    state.steps === 0;
  // Neuer Fehlversuch: erst die Rückmeldung zeigen; „Tipp ansehen“ springt zum Tipp.
  useEffect(() => {
    if (failure) setTab("versuch");
  }, [grade, failure]);
  useEffect(() => {
    if (hintsOpen) setTab("tipp");
  }, [hintsOpen]);

  let card: React.ReactNode = null;
  const tip = hintsOpen && (
    <TipCard
      tips={props.hints}
      level={props.hintLevel}
      onNext={props.onHintNext}
      onClose={props.onHintsClose}
    />
  );
  const error = failure !== null && (
    <FeedbackCard
      head={
        unstartable ? "Das Programm lässt sich noch nicht starten" : undefined
      }
      message={failure}
    >
    </FeedbackCard>
  );
  if (hintsOpen && failure !== null) {
    card = (
      <>
        <Tabs
          label="Rückmeldung"
          idPrefix="fb"
          current={tab}
          onSelect={(id) => setTab(id as "versuch" | "tipp")}
          items={[
            { id: "versuch", label: "Dein Versuch" },
            { id: "tipp", label: "Tipp" },
          ]}
        />
        <div {...tabPanelProps("fb", tab)}>{tab === "tipp" ? tip : error}</div>
      </>
    );
  } else if (hintsOpen) card = tip;
  else if (failure !== null) card = error;
  else if (terminal && !grade && checking)
    card = <p className="st-checking">Deine Lösung wird geprüft …</p>;
  else if (success && props.concept)
    card = <ConceptCard concept={props.concept} onAnswer={props.onConceptAnswer} />;
  return (
    <FeedbackLive>
      {card}
      {card ? <MoreBelow /> : null}
    </FeedbackLive>
  );
}

/** Dock: Start und Einzelschritt; nach dem Erfolg wird es zur Leiste „Geschafft! – Weiter“. */
function Dock(props: TaskScreenProps) {
  const {
    running,
    busy,
    worldLoading,
    roundReady,
    worldReady,
    mode,
    editorReady,
    taskOpen,
    animating,
    terminal,
    grade,
  } = props;
  const blocked =
    busy ||
    worldLoading ||
    !roundReady ||
    !worldReady ||
    (mode === "blocks" && !editorReady) ||
    !taskOpen;
  const success = terminal && grade?.status === "success";
  // Mit der Tastatur geht es direkt weiter: der Fokus liegt nach dem Erfolg auf „Weiter“.
  const nextButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (success) nextButton.current?.focus({ preventScroll: true });
  }, [success]);
  if (success) {
    const line = props.chapterDone ? "Alle Pflicht-Level dieses Kapitels sind geschafft!" : "";
    return (
      <div
        className="st-dock st-dock--done feedback-success"
        role="group"
        aria-label="Geschafft"
      >
        <p className="st-dock__done">
          <span className="st-dock__title">
            <Check size={22} strokeWidth={3} aria-hidden="true" /> Geschafft!
          </span>
          {line && <span className="ui-meta">{line}</span>}
          {props.task.vergleich && (
            <span className="ui-meta st-dock__vergleich">
              <strong>Zwei Wege:</strong> {props.task.vergleich}
            </span>
          )}
        </p>
        <Button variant="secondary" onClick={props.onResetWorld}>
          Nochmal
        </Button>
        <Button
          ref={nextButton}
          variant="primary"
          size="big"
          className="next-button"
          onClick={props.onNext}
        >
          {props.hasNext ? "Weiter" : "Zur Übersicht"}
        </Button>
      </div>
    );
  }
  return (
    <div className="st-dock" role="group" aria-label="Programm ausführen">
      <Button
        variant="primary"
        size="big"
        className="run-button"
        onClick={props.onRun}
        disabled={blocked}
        icon={
          running ? (
            <Pause size={20} aria-hidden="true" />
          ) : (
            <Play size={20} fill="currentColor" aria-hidden="true" />
          )
        }
      >
        {running ? "Pause" : mode === "sql" ? "Abfrage ausführen" : mode === "automaton" ? "Automat testen" : "Start"}
      </Button>
      {mode !== "sql" && mode !== "automaton" && (
        <Button
          variant="secondary"
          size="big"
          title="Einzelschritt: führt genau einen Block aus und hält dann an, damit du siehst, was passiert"
          onClick={props.onStep}
          disabled={running || animating || blocked}
          icon={<StepForward size={20} aria-hidden="true" />}
        >
          Einzelschritt
        </Button>
      )}
    </div>
  );
}

const LANG_INFO = "Du kannst auch in Python oder JavaScript schreiben. Das ist freiwillig.";

function EditorPanel(props: TaskScreenProps) {
  const {
    task,
    mode,
    detailsReady,
    taskOpen,
    program,
    running,
    animating,
    busy,
  } = props;
  const modes = editorModes(task);
  const max = task.requirements?.maxBlocks ?? task.maxBlocks;
  const disabled = running || animating || busy || !taskOpen;
  const key = `${task.id}:${props.userId}`;
  const narrow = useNarrow();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [langInfo, setLangInfo] = useState(false);
  const drawerMode = narrow && mode === "blocks";
  const platzhalter = mode !== "blocks" && mode !== "automaton" && props.code.includes("...");
  const onKey = (event: React.KeyboardEvent, value: Mode) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? modes.length - 1
          : (modes.indexOf(value) +
              (event.key === "ArrowRight" ? 1 : modes.length - 1)) %
            modes.length;
    props.onSwitchMode(modes[index]);
    document.getElementById(`editor-tab-${modes[index]}`)?.focus();
  };
  return (
    <section className="st-editor panel" aria-label="Programm">
      <div className="st-editor__head">
        <div className="st-etabs-wrap">
        <div
          className="st-etabs"
          role="tablist"
          aria-label="Programmiersprache"
        >
          {modes.map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              disabled={!detailsReady || !taskOpen}
              id={`editor-tab-${value}`}
              aria-selected={mode === value}
              aria-controls="editor-program"
              tabIndex={mode === value ? 0 : -1}
              onClick={() => props.onSwitchMode(value)}
              onKeyDown={(event) => onKey(event, value)}
            >
              {MODE_LABEL[value] ?? value}
            </button>
          ))}
        </div>
          {modes.length > 1 && (
            <button
              type="button"
              className="st-etabs__info"
              aria-expanded={langInfo}
              aria-label={LANG_INFO}
              title={LANG_INFO}
              onClick={() => setLangInfo((value) => !value)}
            >
              <Info size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="st-editor__meta">
          {max !== undefined && (
            <span
              className="block-count"
              title={`Blöcke: ${countBlocks(program)} von ${max} verwendet`}
              aria-label={`Blöcke: ${countBlocks(program)} von ${max} verwendet`}
            >
              {countBlocks(program)}/{max}
            </span>
          )}
          <Menu
            label="Weitere Aktionen zum Programm"
            className="ui-more"
            disabled={!detailsReady || !taskOpen}
            button={<Ellipsis size={22} aria-hidden="true" />}
            items={[
              {
                label: "Programm neu beginnen",
                onSelect: props.onResetProgram,
              },
              ...(props.commandLanguageEntries ?? []),
            ]}
          />
        </div>
      </div>
      {langInfo && modes.length > 1 && (
        <div className="st-editor__hint">
          <Hint>{LANG_INFO}</Hint>
        </div>
      )}
      {platzhalter && (
        <div className="st-editor__hint st-editor__hint--top" role="note">
          <Hint>
            {mode === "sql" && /\bFROM\s+\.\.\./i.test(props.code)
              ? "Ersetze die drei Punkte (…) durch den Tabellennamen."
              : "Ersetze die drei Punkte (…) durch deinen Code."}
          </Hint>
        </div>
      )}
      {(mode === "python" || mode === "javascript") && task.universe === "musik" && /\b(spiele|play)\(/.test(props.code) && (
        <div className="st-editor__hint">
          <Hint>
            Im Befehl steht erst der Ton (die Zahl links an der Notenrolle), dann die Dauer in Schlägen:{" "}
            {mode === "python" ? "spiele(3, 1)" : "play(3, 1)"} spielt f1 einen Schlag lang.
          </Hint>
        </div>
      )}
      {mode === "blocks" && !drawerMode && task.universe !== "musik" && detailsReady && countBlocks(program) === 0 && taskToolbox(task).contents.filter((entry) => entry.kind === "category").length > 1 && (
        <div className="st-editor__hint">
          <Hint>{drawerMode ? "Tippe auf „Blöcke“, um Blöcke zu holen." : "Tippe auf eine Farbe, um Blöcke zu holen."}</Hint>
        </div>
      )}
      {mode === "blocks" && task.universe === "musik" && detailsReady && countBlocks(program) === 0 && (
        <div className="st-editor__hint">
          <Hint>
            Die Blöcke findest du links: zum Spielen unter „Spielen“
            {task.requirements?.types?.includes("if") ? ", für „wenn … dann … sonst“ unter „Bedingungen“" : ""}
            {task.requirements?.types?.some((t) => t === "for" || t === "while" || t === "repeat") ? ", für Wiederholungen unter „Schleifen“" : ""}
            . Klicke eine Kategorie an und ziehe den Block unter „Start“.
          </Hint>
        </div>
      )}
      {drawerMode && detailsReady && (
        <div className="st-drawerbar">
          <button
            type="button"
            className="st-drawer-toggle"
            aria-expanded={drawerOpen}
            aria-label={drawerOpen ? "Blöcke schließen" : "Blöcke holen"}
            onClick={() => setDrawerOpen((value) => !value)}
          >
            {drawerOpen ? <X size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
            Blöcke
          </button>
          {countBlocks(program) === 0 && !drawerOpen && <span className="st-drawerbar__text">Tippe hier und ziehe Blöcke unter „Start“.</span>}
        </div>
      )}
      <div
        className="editor-body st-editor__body"
        id="editor-program"
        role="tabpanel"
        aria-labelledby={`editor-tab-${mode}`}
        aria-busy={!detailsReady}
      >
        {!detailsReady ? (
          <div className="platform-loading" role="status">
            {props.worldLoading ? (
              "Programm lädt …"
            ) : (
              <Button onClick={props.onReloadDetails}>
                Programm erneut laden
              </Button>
            )}
          </div>
        ) : mode === "blocks" ? (
          <Suspense
            fallback={
              <div className="platform-loading" role="status">
                Blöcke laden …
              </div>
            }
          >
            <BlockEditor
              key={key}
              ref={props.editorRef}
              task={task}
              initial={program}
              initialWorkspace={props.workspace}
              onChange={props.onProgramChange}
              onWorkspaceChange={props.onWorkspaceChange}
              onReady={props.onEditorReady}
              drawer={drawerMode ? { open: drawerOpen, onClose: () => setDrawerOpen(false) } : undefined}
              disabled={disabled}
            />
          </Suspense>
        ) : mode === "automaton" ? (
          <Suspense fallback={<div className="text-editor" />}>
            <AutomatonEditor
              key={`${task.id}:automaton:${props.userId}`}
              task={task}
              value={props.code}
              disabled={disabled}
              onChange={props.onTextChange}
            />
          </Suspense>
        ) : (
          <Suspense fallback={<div className="text-editor" />}>
            <CodeEditor
              key={`${task.id}:${mode}:${props.userId}`}
              task={task}
              language={mode}
              value={props.code}
              disabled={disabled}
              activeLine={props.activeLine}
              errorLine={
                props.state.status === "error"
                  ? (props.state.error?.line ?? null)
                  : null
              }
              onChange={props.onTextChange}
            />
          </Suspense>
        )}
      </div>
    </section>
  );
}

/** S3 Aufgabe: Kopf – Welt – Karte – eine Rückmeldung – Editor – Dock. */
/** Breite Ansicht (zwei Spalten, ab 1000 px)? Dort steht die Rückmeldung rechts über dem Dock, damit die Welt nie schrumpft. */
function useWide() {
  const query = "(min-width: 1000px)";
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setWide(list.matches);
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, []);
  return wide;
}

/** Schmal (Handy, bis 700 px)? Dort gibt es zwei Ansichten, „Aufgabe“ und „Programm“, die man oben umschaltet. */
function useNarrow() {
  const query = "(max-width: 700px)";
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setNarrow(list.matches);
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, []);
  return narrow;
}

type Panel = "welt" | "programm";

export default function TaskScreen(props: TaskScreenProps) {
  const wide = useWide();
  const narrow = useNarrow();
  const [panel, setPanel] = useState<Panel>("welt");
  // Neues Level: mit Aufgabe und Welt beginnen; beim Start schaut man der Welt zu.
  useEffect(() => setPanel("welt"), [props.task.id]);
  useEffect(() => {
    if (props.running || props.animating) setPanel("welt");
  }, [props.running, props.animating]);
  // Die Rückmeldung (Fehler, Erfolgsfrage) gehört zur Welt-Ansicht: sie erscheint dort nach dem Lauf.
  const showPanel = narrow ? panel : undefined;
  return (
    <div className="st-task" data-panel={showPanel}>
      <TaskBar {...props} />
      {props.notice && (
        <div className="ui-notice ui-notice--info st-notice" role="alert">
          <span>{props.notice}</span>
          <IconButton label="Hinweis schließen" onClick={props.onDismissNotice}>
            <X size={18} aria-hidden="true" />
          </IconButton>
        </div>
      )}
      {narrow && (
        <div className="st-panelswitch">
          <Tabs
            label="Ansicht"
            idPrefix="panel"
            current={panel}
            onSelect={(id) => setPanel(id as Panel)}
            items={[
              { id: "welt", label: "Aufgabe & Welt" },
              { id: "programm", label: "Programm" },
            ]}
          />
        </div>
      )}
      <main className="st-task__grid" id="main">
        <div className="st-task__left">
          <WorldStage {...props} />
          <Splitter
            orientation="horizontal"
            label="Höhe zwischen Welt und Aufgabe"
            storageKey="nutrotto.split.y"
            minFirst={200}
            minSecond={150}
            low={0.2}
            high={0.9}
          />
          <div className="st-below">
            <IoPanel
              task={props.worldTask}
              course={props.task}
              state={props.state}
              mode={props.mode}
            />
            <TaskCard {...props} />
            {!wide && <Slot {...props} />}
            <MoreBelow />
          </div>
        </div>
        <Splitter
          orientation="vertical"
          label="Breite zwischen Welt und Programm"
          storageKey="nutrotto.split.x"
          minFirst={320}
          minSecond={420}
        />
        <div className="st-task__right">
          {narrow && panel === "programm" && <CompactTask {...props} />}
          <EditorPanel {...props} />
          {wide && <Slot {...props} />}
          <Dock {...props} />
        </div>
      </main>
    </div>
  );
}
