// Zustand, Refs und Ableitungen einer Runde (Grundlage der übrigen Runden-Hooks).
import { tastenfeld, useTastenfeldZu } from "../logic/tastenfeldWahl";
import { useEffect, useMemo, useRef, useState } from "react";
import { ClipboardPaste } from "lucide-react";
import { useWorkshopHold, useWorkshopVersion } from "../ui/workshopStore";
import { type CalcMethodPrefs, type CalcOp, resolveMethods } from "../content/methods";
import { type Content, type EqChain, type EquationGap, type GapInput, type IntervalGap, type NumberGap, type Task, type TermGap } from "../content/types";
import { collectGaps, stepBroken } from "../content/check";
import { getBlockDef, locateBlock } from "@app/src/content";
import type { ExampleLog, StepLog } from "../shared/logs";
import { setErrorContext } from "@schule/kern/src/ui/ErrorBoundary";
import { type Edit, type Sel, caretAt, moveSel, snapCaret } from "../ui/content/caret";
import { markWork } from "../content/lines";
import { isWork } from "../content/work";
import { type ChainInput, SIMPLIFY, chainFinished } from "../content/eqchain";
import { parsePasted, pasteAllowed, pasteInputs } from "../content/paste";
import { conditionInputs as conditionInputsFor, nextShownStep } from "../content/steps";
import { useMediaQuery } from "../ui/autoFit";
import { hasExample } from "../ui/ExampleSheet";
import { firstField, firstFieldOf, padPlan } from "../logic/padPlan";
import { lineTrimsOf } from "../logic/rows";
import { withInput, withText } from "../logic/stepReducer";
import { emptyStepLog, newRun, resumedRuns, type Current, type StepRun, withoutWrongInputs } from "../logic/stepRun";
import { lueckenVariants } from "../registry";

/** kein Fach mit Rechenwegen: nie gefragt, nichts zu wählen */
const NO_METHODS = { prefs: {} as CalcMethodPrefs, ask: false, ops: [] as readonly CalcOp[] };
const noMethods = () => NO_METHODS;
import { type EmbedLink, bindToFrame } from "./embed";


/** Eigenschaften einer Runde der Lücken-Ansicht im Rahmen des Kerns */
export interface PracticeRoundProps {
  /** Rundenstand, den die Ansicht braucht: Zahl der Aufgaben, bisherige Aufgaben (Beispiel „So geht’s“ nimmt keine davon; fehlt = kein Beispiel) */
  source: { readonly count: number; askedKeys?(): string[] };
  /** „Mit Tipp“: der Tipp steht bei jeder Aufgabe gleich offen */
  autoHint?: boolean;
  /** Knopf „So geht’s“ (Beispiel vor dem Lösen) erlaubt – die Lehrkraft kann ihn je Hausaufgabe/Plan ausschalten */
  examples?: boolean;
  /** Anbindung an den Rahmen des Kerns (siehe hooks/embed.ts) */
  embed: EmbedLink;
}

export function useRoundState({ source, autoHint = false, examples = false, embed }: PracticeRoundProps) {
  /** fortgesetzte Runde: Stand beim Pausieren (nur beim ersten Rendern gelesen) */
  const resumed = embed.resume;
  const [current, setCurrent] = useState<Current>(() => embed.current);
  const task = current.task;
  // Werkstatt-Übung mitten in der Runde zurückgezogen: die Runde darf zu Ende gespielt werden, fortsetzen ließe sie sich nicht
  useWorkshopVersion();
  useWorkshopHold();
  // Fehlermeldungen tragen die aktuelle Aufgabe (Block, Stufe, Fingerabdruck) – so lässt sie sich nachstellen
  useEffect(() => { setErrorContext({ blockId: task.blockId, level: task.level, key: task.key, index: current.index, task: JSON.stringify(task).slice(0, 6000) }); }, [task, current.index]);
  const [stepIdx, setStepIdx] = useState(() => resumed?.stepIdx ?? 0);
  const [runs, setRuns] = useState<StepRun[]>(() => (resumed ? withoutWrongInputs(resumedRuns(resumed, embed.draft), resumed.stepIdx, task.steps[resumed.stepIdx]) : [newRun(task.steps[0])]));
  const step = task.steps[stepIdx];
  const run = runs[stepIdx];
  // Zahlfelder mit Zwischenrechnung (Oberstufe, Rechenschritte): nur im Speicher merken, Aufgabe und Fingerabdruck bleiben gleich
  useMemo(() => markWork(task, locateBlock(task.blockId)?.book.grade), [task]);
  const gaps = useMemo(() => collectGaps(step), [step]);
  const stepIsBroken = useMemo(() => stepBroken(step), [step]);
  const gapIndex = useMemo(() => new Map<object, number>(gaps.map((gap, index) => [gap, index])), [gaps]);
  const plan = useMemo(() => padPlan(step, gaps), [step, gaps]);
  // Felder, die in der neuen Zeile nicht mehr stehen (fertig, nur noch in der Zeile darüber): kein Ziel für Cursor und Tab
  const rowTrims = useMemo(() => lineTrimsOf(step, run, gaps), [step, run.lines, gaps]);
  const hiddenGaps = useMemo(() => {
    const hidden = new Set<number>();
    for (const list of Object.values(rowTrims)) for (const gap of list[list.length - 1]?.dropped ?? []) { const index = gapIndex.get(gap); if (index !== undefined) hidden.add(index); }
    return hidden;
  }, [rowTrims, gapIndex]);
  const padGaps = useMemo(() => (hiddenGaps.size ? plan.order.filter((index) => !hiddenGaps.has(index)) : plan.order), [plan, hiddenGaps]);
  const [active, setActive] = useState<number | null>(() => firstField(padGaps, gaps));
  /** Tipp: 0 = zu, 1 = Satz, 2 = auch Bild („Noch ein Tipp“) */
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(() => resumed?.hintLevel ?? 0);
  /** A: gewählter Reiter der Leiste je Schritt und Zustand (fehlt = Vorgabe) */
  const [barSel, setBarSel] = useState<Record<string, string | null>>({});
  const recordedRef = useRef<string | null>(resumed?.recorded ?? null);
  const stepRefs = useRef<(HTMLElement | null)[]>([]);
  const wayRef = useRef<HTMLDivElement>(null);
  const whyRef = useRef<HTMLParagraphElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  /** true = nach dem Rendern die Fehlerkarte (bzw. den Lösungsweg) ins Bild holen, ohne die Aufgabe oben wegzuschieben */
  const revealCard = useRef(false);
  const revealWay = useRef(false);
  /** Umschalter „1. Versuch · 2. Versuch · So geht’s“: Lage vor dem Umschalten (Scroll ausgleichen) und Zeitpunkt (kein Ins-Bild-Holen) */
  const switchAt = useRef<{ index: number; top: number } | null>(null);
  const switchTime = useRef(0);
  /** true = das aktive Feld nach dem Rendern ins Bild holen (nach „nächstes Feld“ oder Prüfen) */
  const revealActive = useRef(false);
  const mainRef = useRef<HTMLElement>(null);
  bindToFrame(mainRef, embed.anchor, ".player-main");
  const primaryRef = useRef<HTMLButtonElement>(null);
  const praiseRef = embed.host.praise;
  /** Handy: Ziffernfeld nach einem Fehler eingeklappt, damit die Karte ganz sichtbar ist */
  const narrow = useMediaQuery("(max-width: 599px)");
  /** echte Tastatur: Tastenfelder bleiben zu, bis „Tastenfeld“ sie zurückholt */
  const tastenZu = useTastenfeldZu();
  const padHidden = !!run.padFolded || tastenZu;
  const setPadHidden = (value: boolean) => { if (value !== !!run.padFolded) updateRun((item) => ({ ...item, padFolded: value })); };
  /** Zeitpunkt des Einklappens: das Ins-Bild-Holen des Felds (Fokus) klappt nicht gleich wieder auf */
  const foldAt = useRef(0);
  /** Tipp neben die Felder: Tastenfeld zu, die zuletzt aktive Lücke ohne Hervorhebung/Cursor (Eingaben bleiben) */
  const [dim, setDim] = useState(false);
  useEffect(() => { if (!padHidden) setDim(false); }, [padHidden]);
  const playerRef = useRef<HTMLDivElement>(null);
  bindToFrame(playerRef, embed.anchor, ".player");
  /** Tastenfeld schließen; den Fokus der Lücke abgeben, damit kein späteres Fokus-Ereignis (Dialog zu, Fenster zurück) es wieder öffnet */
  const closePad = () => {
    setDim(true);
    setPadHidden(true);
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && playerRef.current?.contains(focused) && focused !== document.body) focused.blur();
  };
  const unfold = () => { if (Date.now() - foldAt.current > 500) setPadHidden(false); };
  /** Knopf „Tastenfeld“ */
  const openPad = () => { tastenfeld.oeffnen(); setDim(false); setPadHidden(false); };
  /** selbst ausblenden (Knopf, Esc); mit echter Tastatur bleibt der Cursor im Feld sichtbar */
  const hidePad = () => { tastenfeld.schliessen(); if (!tastenfeld.lies().echt) closePad(); };
  /** Protokoll der laufenden Aufgabe (je Schritt); Ref statt State, damit nichts doppelt gezählt wird */
  const logRef = useRef<{ key: string; steps: StepLog[]; example?: ExampleLog }>(resumed?.log ?? { key: "", steps: [] });
  const taskKey = current.index + ":" + task.key;
  /** „So geht’s“: offen? Beispiele dieser Aufgabe (höchstens zwei, bleiben beim erneuten Öffnen gleich) */
  const [exampleOpen, setExampleOpen] = useState(false);
  const [exampleTick, setExampleTick] = useState(0);
  const exampleStore = useRef<{ key: string; list: Task[] }>({ key: "", list: [] });
  /** fortgesetzt bei einer Aufgabe, die schon geschafft war: kurzer Satz über der Aufgabe, bis es weitergeht */
  const [resumeNoteKey] = useState<string | null>(() => (resumed && recordedRef.current === taskKey ? taskKey : null));
  const stepLog = (index: number): StepLog => {
    if (logRef.current.key !== taskKey) logRef.current = { key: taskKey, steps: [] };
    return (logRef.current.steps[index] ??= emptyStepLog());
  };
  /** Beispiel angesehen: Marke fürs Protokoll (mehrmaliges Öffnen zählt zusammen) */
  const noteExample = (entry: ExampleLog) => {
    if (logRef.current.key !== taskKey) logRef.current = { key: taskKey, steps: [] };
    const before = logRef.current.example;
    logRef.current.example = before
      ? { at: before.at, steps: Math.max(before.steps, entry.steps), total: Math.max(before.total, entry.total), ...(before.all || entry.all ? { all: true } : {}), ...(before.again || entry.again ? { again: true } : {}) }
      : entry;
    setExampleTick((value) => value + 1);
  };

  const editing = run.mode === "edit";
  /** Aufhören: fragt der Rahmen */
  const requestQuit = () => embed.host.requestQuit();
  // Verfahrenswahl beim schriftlichen Rechnen (methodPrefs.ts): angezeigt wird die Fassung nach der Wahl des Kindes. Ohne
  // Eingaben stellt sich die Aufgabe sofort um (auch gespeicherte und fortgesetzte Aufgaben), sonst gilt eine neue Wahl ab der
  // nächsten Aufgabe (die erzeugt generateTask schon passend). Noch nie gefragt: zuerst die Frage „Wie rechnest du …?“.
  const variants = lueckenVariants();
  // Mathe meldet den Stand der Wahl an (registerLuecken variants.useMethods); ein Fach ohne Rechenwege hat keinen (ein Hook je App, Reihenfolge fest)
  const { prefs: methodPrefs, ask: methodAsk, ops: methodOps } = (variants?.useMethods ?? noMethods)(task);
  const blankInputs = useMemo(() => JSON.stringify(newRun(task.steps[0]).inputs), [task]);
  const taskFresh = recordedRef.current !== taskKey && stepIdx === 0 && runs.length === 1 && runs[0].errors === 0 && runs[0].mode === "edit"
    && !runs[0].lines?.length && JSON.stringify(runs[0].inputs) === blankInputs;
  const askOp = variants && methodAsk && taskFresh ? methodOps.find((op) => methodPrefs[op] === undefined) ?? null : null;
  useEffect(() => {
    if (!task.alt || !taskFresh) return;
    const shown = resolveMethods(task, methodPrefs);
    if (shown === task) return;
    setCurrent((value) => (value.task === task ? { ...value, task: shown } : value));
    const first = shown.steps[0];
    setRuns([newRun(first)]);
    setActive(firstFieldOf(first));
  }, [task, methodPrefs, taskFresh]);
  // bedingte Schritte (showIf): der nächste zu zeigende Schritt hängt von den Eingaben ab
  // Nach „Lösung zeigen“ (Schritt nicht geschafft) zählt für showIf die Musterlösung, nicht die falsche Wahl des Kindes
  const conditionInputs = (run: StepRun | undefined, index: number) => conditionInputsFor(task.steps[index], run);
  const nextShown = nextShownStep(task, stepIdx, (index) => conditionInputs(runs[index], index));
  const isLastStep = nextShown < 0;
  /** „So geht’s“: nur solange in dieser Aufgabe noch nichts geprüft wurde, nicht bei der ähnlichen Aufgabe (Extra) und nur mit Musterlösung */
  const checkedAny = (logRef.current.key === taskKey && logRef.current.steps.some((item) => item && item.checks.length > 0)) || runs.some((item) => item.errors > 0 || item.mode !== "edit");
  const canExample = examples && !!source.askedKeys && !current.twin && stepIdx === 0 && !checkedAny && !!getBlockDef(task.blockId) && hasExample(task);
  /** „Jetzt du“: Fenster zu, Fokus ins erste Eingabefeld der eigenen Aufgabe */
  const closeExample = (entry: ExampleLog, start: boolean) => {
    setExampleOpen(false);
    if (entry.total > 0) noteExample(entry);
    if (start) {
      setDim(false);
      setActive(firstField(padGaps, gaps));
      window.setTimeout(() => {
        const field = stepRefs.current[stepIdx]?.querySelector<HTMLElement>(padGaps.length ? `[data-gap="${firstField(padGaps, gaps)}"]` : "[data-gap]");
        const target = field?.matches("input, button, textarea, [tabindex]") ? field : field?.querySelector<HTMLElement>("input, button, textarea, [tabindex]") ?? field;
        target?.focus({ preventScroll: false });
      }, 60);
    }
  };
  const isLastTask = current.index >= source.count - 1;
  const activeField = active !== null && padGaps.includes(active) ? (gaps[active] as NumberGap | TermGap | EquationGap | IntervalGap) : null;
  const activeGap = activeField?.gap === "number" ? activeField : null;
  /** Zahlfeld mit Zwischenrechnung: Tastenfeld mit Rechenzeichen, Eingabe wie ein Term */
  const activeWork = activeGap && isWork(activeGap) && !plan.digitCells.has(active!) ? activeGap : null;
  const activeTerm = activeField?.gap === "term" || activeField?.gap === "equation" ? activeField : null;
  const activeInterval = activeField?.gap === "interval" ? activeField : null;
  const activeChain = active !== null && padGaps.includes(active) && (gaps[active] as Content).t === "eqchain" ? (gaps[active] as EqChain) : null;
  const chainInput = activeChain && run.inputs[active!]?.kind === "eqchain" ? (run.inputs[active!] as ChainInput) : null;

  // Cursor im aktiven Feld: gilt, solange Schritt, Feld (bzw. Teilfeld der Kette) und Text dazu passen – sonst am Ende
  const caretStep = taskKey + ":" + stepIdx;
  const [caretState, setCaretState] = useState<{ step: string; index: number; sub?: string; text: string; sel: Sel } | null>(null);
  /** Eingabetext eines Felds mit Cursor (Zahl, Term, Gleichung, Intervall, Teilfeld der Kette); null = kein solches Feld */
  const fieldText = (index: number, sub?: string): string | null => {
    const input = run.inputs[index];
    if (!input) return null;
    if (input.kind === "number" || input.kind === "term" || input.kind === "equation" || input.kind === "interval") return input.text;
    if (input.kind === "eqchain") return sub === "line" ? input.line : sub === "op" ? (input.op === SIMPLIFY ? "" : input.op) : null;
    return null;
  };
  const activeSub = chainInput ? chainInput.field : undefined;
  const activeText = active !== null && padGaps.includes(active) ? fieldText(active, activeSub) : null;
  const clampSel = (text: string, sel: Sel): Sel => ({ anchor: snapCaret(text, sel.anchor), focus: snapCaret(text, sel.focus) });
  const activeSel: Sel | null = activeText === null ? null
    : caretState && caretState.step === caretStep && caretState.index === active && caretState.sub === activeSub && caretState.text === activeText
      ? clampSel(activeText, caretState.sel)
      : caretAt(activeText.length);
  const setCaret = (index: number, sel: Sel, sub?: string) => {
    const text = fieldText(index, sub);
    if (text !== null) setCaretState({ step: caretStep, index, sub, text, sel: clampSel(text, sel) });
  };
  /** Text eines Felds an der Cursorstelle geändert: eintragen und den Cursor mitnehmen */
  const writeField = (index: number, edit: Edit, sub?: string) => {
    setRuns((list) => list.map((item, i) => (i !== stepIdx ? item : withText(item, index, edit, sub))));
    setCaretState({ step: caretStep, index, sub, text: edit.text, sel: edit.sel });
  };
  /** Cursor bewegen (Pfeile, Pos1/Ende, Pfeil-Tasten im Tastenfeld); false = steht schon am Rand */
  const moveCaret = (how: "left" | "right" | "home" | "end", extend = false): boolean => {
    if (active === null || activeText === null || !activeSel) return false;
    const text = activeText;
    let next: Sel;
    if (how === "home" || how === "end") { const pos = how === "home" ? 0 : text.length; next = extend ? { anchor: activeSel.anchor, focus: pos } : caretAt(pos); }
    else next = moveSel(text, activeSel, how === "left" ? -1 : 1, extend);
    if (next.anchor === activeSel.anchor && next.focus === activeSel.focus) return false;
    setCaret(active, next, activeSub);
    return true;
  };

  const updateRun = (update: (run: StepRun) => StepRun) => {
    setRuns((list) => list.map((item, index) => (index === stepIdx ? update(item) : item)));
  };

  /** Lauf eines (auch früheren) Schritts ändern – z. B. den Umschalter „1. Versuch · 2. Versuch · So geht’s“ */
  const updateRunAt = (at: number, update: (run: StepRun) => StepRun) => {
    setRuns((list) => list.map((item, index) => (index === at ? update(item) : item)));
  };

  const setInput = (index: number, input: GapInput) => {
    updateRun((item) => withInput(item, index, input));
  };

  const pasteRef = useRef<((text: string) => void) | null>(null);
  const pasteEnabledRef = useRef(false);
  /** Einfügen aus der Zwischenablage: Zahl ins aktive Zahlenfeld (nicht in Ziffernkästchen), Gleichung nach Rolle verteilt (Werkzeug-Felder) */
  const pasteHere = (clip: string) => {
    if (!editing) return;
    const pasted = parsePasted(clip);
    const updates = pasted ? pasteInputs(step, gaps, active, pasted, plan.digitCells) : null;
    if (!updates) { updateRun((item) => ({ ...item, feedback: { tone: "info", text: "Das konnte ich nicht lesen." } })); return; }
    updateRun((item) => {
      const inputs = [...item.inputs];
      const marks = [...item.marks];
      for (const { index, input } of updates) { inputs[index] = input; marks[index] = null; }
      return { ...item, inputs, marks, feedback: null };
    });
  };
  pasteRef.current = pasteHere;
  const canPaste = editing && gaps.some((gap, index) => pasteAllowed(step, gap, index, plan.digitCells));
  pasteEnabledRef.current = canPaste;
  const pasteKey = canPaste && typeof window !== "undefined" && window.isSecureContext && !!navigator.clipboard?.readText
    ? (
      <button type="button" className="pad-key pad-key-paste" aria-label="Einfügen" title="Einfügen" onClick={() => { navigator.clipboard.readText().then(pasteHere, () => updateRun((item) => ({ ...item, feedback: { tone: "info", text: "Einfügen nicht erlaubt." } }))); }}>
        <ClipboardPaste size={20} aria-hidden="true" /><span className="paste-word">Einfügen</span>
      </button>
    )
    : null;


  // fertige Umformungskette: kein Tastenfeld mehr, nur noch „Prüfen“
  const chainsDone = padGaps.every((index) => { const gap = gaps[index] as Content, input = run.inputs[index]; return gap.t === "eqchain" && input?.kind === "eqchain" && chainFinished(gap, input); });
  const hasPad = padGaps.length > 0 && !chainsDone;
  const showPad = editing && hasPad && !askOp;
  return { embed, source, autoHint, examples, resumed, current, setCurrent, task, stepIdx, setStepIdx, runs, setRuns, step, run, gaps, stepIsBroken, gapIndex, plan, rowTrims, hiddenGaps, padGaps, active, setActive, hintLevel, setHintLevel, barSel, setBarSel, recordedRef, stepRefs, wayRef, whyRef, cardRef, revealCard, revealWay, switchAt, switchTime, revealActive, mainRef, primaryRef, praiseRef, narrow, padHidden, tastenZu, setPadHidden, openPad, hidePad, foldAt, dim, setDim, playerRef, closePad, unfold, logRef, taskKey, exampleOpen, setExampleOpen, exampleTick, setExampleTick, exampleStore, resumeNoteKey, stepLog, noteExample, editing, requestQuit, variants, methodPrefs, methodAsk, methodOps, blankInputs, taskFresh, askOp, conditionInputs, nextShown, isLastStep, checkedAny, canExample, closeExample, isLastTask, activeField, activeGap, activeWork, activeTerm, activeInterval, activeChain, chainInput, caretStep, caretState, setCaretState, fieldText, activeSub, activeText, clampSel, activeSel, setCaret, writeField, moveCaret, updateRun, updateRunAt, setInput, pasteRef, pasteEnabledRef, pasteHere, canPaste, pasteKey, chainsDone, hasPad, showPad } as const;
}
