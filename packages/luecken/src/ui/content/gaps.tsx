// Zustand der Lücken eines Schritts (Kontext) und die Eingabefelder im Text: Zahlenlücke und Auswahl.
import { mathItalic } from "./mathItalic";
import { createContext, useContext, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";
import { checkGap, shownAnswer, isBlankInSolution, formatMoney, formatNumber, parseNumber, type AnyGap } from "../../content/check";
import { formatTerm, termInputText } from "../../content/term";
import { formatInterval, intervalInputText } from "../../content/interval";
import { type GapInput, type NumberGap, type SelectGap, type TermGap, type EquationGap, type IntervalGap } from "../../content/types";
import { formatRaw } from "../NumberPad";
import { isSolsetLine, roundedText, roundName } from "../../content/formats";
import { RichText } from "./richText";
import { textWithMath } from "../../content/math";

import { GapContext, type GapMark, type GapState, type StepMode } from "./gapContext";
import { alignChunks, caretAt, caretFromPoint, collapsed, selEnd, selStart, wordAt, type Sel } from "./caret";
import { matchClose, matchOpen } from "./termEdit";
import { MathField, mathFieldAt, TermMath } from "./mathLive";
import { Select } from "@schule/kern/src/ui/Select";
import { chipBox, dropZiel } from "@schule/kern/src/shared/dropZiel";
import "./match.css";

export type { GapMark, GapState, StepMode };

/** Wurzelzeichen als Linie: wächst mit der Höhe des Radikanden, das obere Ende geht nahtlos in den Strich über dem Radikanden über */
function RootSign() {
  return (
    <svg className="tr-sign" viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0.5 12.5 L3 11.2 L5.6 19.2 L9.6 0.9 L10 0.9" />
    </svg>
  );
}

export function GapProvider({ value, children }: { value: GapState; children: ReactNode }) {
  return <GapContext.Provider value={value}>{children}</GapContext.Provider>;
}

/** Status einer Lücke für die Darstellung */
export interface GapView<I extends GapInput = GapInput> {
  index: number;
  input: I;
  set: (input: I) => void;
  editable: boolean;
  active: boolean;
  activate: () => void;
  mark: GapMark;
  mode: StepMode;
  /** im Lösungsmodus: war die eigene Eingabe richtig? */
  ownCorrect: boolean;
  /** Cursor/Auswahl im Feld (nur aktiv; sub = Teilfeld), null = am Ende */
  caret: (sub?: string) => Sel | null;
  /** Cursor setzen (Tippen/Ziehen im Feld) */
  setCaret: (sel: Sel, sub?: string) => void;
  /** frühere Zeile: nur Anzeige, kein data-gap (Fehlerkarte, Ins-Bild-Holen meinen die aktuelle Zeile) */
  frozen: boolean;
  compact: boolean;
  /** zum nächsten/vorigen Feld (→ am Ende, ← am Anfang eines MathLive-Felds) */
  move?: (direction: 1 | -1) => void;
  /** Enter in einem Texteingabefeld: wie „Prüfen“ */
  submit?: () => void;
}

export function useGap<I extends GapInput>(gap: AnyGap, fallback: I): GapView<I> {
  const state = useContext(GapContext);
  if (!state) {
    return { index: -1, input: fallback, set: () => {}, editable: false, active: false, activate: () => {}, mark: null, mode: "done", ownCorrect: true, caret: () => null, setCaret: () => {}, frozen: false, compact: false };
  }
  const index = state.indexOf(gap);
  const input = ((index >= 0 ? state.inputs[index] : undefined) ?? fallback) as I;
  if (state.review) {
    // Protokoll-Ansicht: eigene Eingabe mit Bewertung, gesperrt
    const status = index >= 0 ? state.review[index] : undefined;
    return {
      index, input, set: () => {}, editable: false, active: false, activate: () => {},
      mark: status === "error" ? "error" : status === "remark" ? "remark" : null,
      mode: status === "ok" ? "done" : "edit",
      ownCorrect: true,
      caret: () => null, setCaret: () => {}, frozen: state.frozen ?? true, compact: false,
    };
  }
  const editable = state.mode === "edit" && index >= 0;
  return {
    index,
    input,
    set: (next) => { if (editable) state.set(index, next); },
    editable,
    active: editable && state.active === index,
    activate: () => { if (editable) state.activate(index); },
    mark: state.marks[index] ?? null,
    mode: state.mode,
    ownCorrect: state.mode !== "solution" || checkGap(gap, input).status === "ok",
    caret: (sub) => (editable && state.active === index && state.caret && state.caret.index === index && state.caret.sub === sub ? state.caret.sel : null),
    setCaret: (sel, sub) => { if (editable) state.setCaret?.(index, sel, sub); },
    frozen: !!state.frozen,
    compact: !!state.compact,
    move: state.move,
    submit: state.submit,
  };
}

/** Höchste geöffnete Tippstufe des Schritts (0, wenn kein Tipp offen ist oder die Aufgabe nur angesehen wird) */
export const useHintLevel = (): number => useContext(GapContext)?.hintLevel ?? 0;

/**
 * Tippen/Klicken ins Feld setzt den Cursor zwischen die nächsten Zeichen, Ziehen wählt aus (waagerecht; senkrecht
 * scrollt die Seite weiter), Doppeltipp wählt das Glied („4a“). Gilt für alle Felder mit eigenem Tastenfeld.
 */
export function useCaretPointer(editable: boolean, text: string, activate: () => void, setSel: (sel: Sel) => void, selectAllOnTap?: { sel: Sel | null }) {
  const drag = useRef<{ id: number; anchor: number; x: number; moved: boolean } | null>(null);
  const lastTap = useRef<{ at: number; pos: number; text: string } | null>(null);
  if (!editable) return {};
  const posAt = (event: ReactPointerEvent<HTMLElement>) => caretFromPoint(event.currentTarget, event.clientX, event.clientY, text);
  const end = () => { drag.current = null; };
  return {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      const pos = posAt(event);
      activate();
      const now = Date.now();
      const last = lastTap.current;
      if (last && now - last.at < 450 && last.text === text && Math.abs(last.pos - pos) <= 1) {
        lastTap.current = null;
        drag.current = null;
        setSel(wordAt(text, pos));
        return;
      }
      lastTap.current = { at: now, pos, text };
      // Zahlfeld mit Inhalt: erster Tipp markiert alles, die nächste Ziffer ersetzt (statt „3“ vor „4“ zu „34“ zu machen);
      // ein zweiter Tipp in das markierte Feld setzt den Cursor wie sonst
      const allSelected = !!selectAllOnTap?.sel && selStart(selectAllOnTap.sel) === 0 && selEnd(selectAllOnTap.sel) === text.length;
      setSel(selectAllOnTap && text !== "" && !allSelected ? { anchor: 0, focus: text.length } : caretAt(pos));
      drag.current = { id: event.pointerId, anchor: pos, x: event.clientX, moved: false };
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
      const current = drag.current;
      if (!current || current.id !== event.pointerId || (event.pointerType === "mouse" && event.buttons !== 1)) return;
      if (!current.moved && Math.abs(event.clientX - current.x) < 8) return;
      if (!current.moved) { current.moved = true; try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* egal */ } }
      lastTap.current = null;
      setSel({ anchor: current.anchor, focus: posAt(event) });
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}

/** blinkender Cursor; mid = zwischen zwei Zeichen (ohne Breite, damit nichts verrutscht) */
export function Caret({ mid = false }: { mid?: boolean }) {
  return <span className={"caret" + (mid ? " mid" : "")} aria-hidden="true" />;
}

/** ein Zeichen des Eingabetexts als Element (data-ci für die Tipp-Position), mit Cursor davor bzw. Auswahl */
function leaf(i: number, len: number, chunk: string, sel: Sel | null | undefined, edit: boolean, inner?: (rest: string) => ReactNode): ReactNode {
  const lead = /^\s*/.exec(chunk)![0];
  const rest = chunk.slice(lead.length);
  const selected = !!sel && !collapsed(sel) && i >= selStart(sel) && i < selEnd(sel);
  const caretHere = !!sel && collapsed(sel) && sel.focus === i;
  return (
    <span key={"c" + i} data-ci={edit ? i : undefined} data-cl={edit && len !== 1 ? len : undefined} className={selected ? "ci-sel" : undefined}>
      {lead}{caretHere && <Caret mid />}{inner ? inner(rest) : rest}
    </span>
  );
}

/** Ende des Texts: Cursor dahinter */
const endCaret = (text: string, sel: Sel | null | undefined) => (sel && collapsed(sel) && sel.focus >= text.length ? <Caret key="end" /> : null);

/** einfacher Feldtext (Zahl, Intervall): Zeichen einzeln, sonst wie formatiert */
export function PlainEditText({ text, shown, sel, edit = false }: { text: string; shown: string; sel?: Sel | null; edit?: boolean }) {
  if (!edit) return <>{shown}</>;
  const chunks = alignChunks(text, shown);
  return <span className="gap-text">{chunks.map((chunk, i) => leaf(i, 1, chunk, sel, true))}{endCaret(text, sel)}</span>;
}

/**
 * Rückmeldung zusätzlich zur Farbe (Farbkonzept: Grün/Rot nur mit Symbol): ✗ in Rot an der Ecke, wenn show;
 * ✓ in Grün, wenn ok (richtig geprüft, fertig oder als Lösung gezeigt – siehe okFlag).
 */
export function ErrorFlag({ show, ok = false, className = "", onClear }: { show: boolean; ok?: boolean; className?: string; /** Zahlfeld: Tippen auf das ✗ leert das Feld */ onClear?: () => void }) {
  if (show && onClear) {
    return (
      <span className={"gap-flag clearable " + className} role="button" aria-label="Feld leeren" onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => { event.stopPropagation(); onClear(); }}><X size={12} strokeWidth={3.5} aria-hidden="true" /></span>
    );
  }
  if (show) return <span className={"gap-flag " + className} aria-hidden="true"><X size={12} strokeWidth={3.5} /></span>;
  if (ok) return <span className={"gap-flag ok " + className} aria-hidden="true"><Check size={12} strokeWidth={3.5} /></span>;
  return null;
}

/** ✓ zeigen: Feld gehört zu einem Aufgabenschritt und ist richtig, fertig oder zeigt die Lösung */
export const okFlag = (view: Pick<GapView, "index" | "mode" | "mark" | "frozen">) =>
  view.index >= 0 && !view.frozen && (view.mode === "done" || view.mode === "solution" || view.mark === "ok");

export const markClass = (view: Pick<GapView, "mode" | "ownCorrect" | "mark">) => {
  if (view.mode === "done") return " is-ok";
  if (view.mode === "solution") return view.ownCorrect ? " is-ok" : " is-solution";
  if (view.mark === "error") return " is-error";
  if (view.mark === "remark") return " is-remark";
  if (view.mark === "ok") return " is-ok";
  return "";
};

/**
 * Darstellungsvarianten: compact = füllt eine Tafelzelle · frac = im Bruch (Zähler/Nenner) ·
 * exp = hochgestellter Exponent · cell = Ziffernkästchen beim schriftlichen Rechnen · carry = kleiner Übertrag
 */
export type FieldVariant = "frac" | "exp" | "cell" | "carry";

/** Zahlenlücke: Anzeige-Feld (kein <input>, damit die Systemtastatur zu bleibt). */
export function NumberField(props: { gap: NumberGap; compact?: boolean; variant?: FieldVariant; label?: string }) {
  // Zahlenfeld ohne Zahl als Lösung (z. B. Werkstatt-Entwurf mit Text in answer): sichtbarer Hinweis statt stiller Lücke
  if (typeof props.gap.answer !== "number" || !Number.isFinite(props.gap.answer)) {
    const workshop = typeof location !== "undefined" && location.hash.startsWith("#/lehrkraft/werkstatt");
    return <span className="math-broken">({workshop ? "Zahlenfeld ohne Zahl als Lösung" : "Feld lässt sich gerade nicht anzeigen, melde die Aufgabe bitte"})</span>;
  }
  return <NumberFieldView {...props} />;
}

function FieldUnitGlue({ on, children }: { on: boolean; children: ReactNode }) {
  return on ? <span className="gap-fu">{children}</span> : <>{children}</>;
}

function NumberFieldView({ gap, compact = false, variant, label: ariaLabel }: { gap: NumberGap; compact?: boolean; variant?: FieldVariant; label?: string }) {
  const view = useGap(gap, { kind: "number", text: "" } as Extract<GapInput, { kind: "number" }>);
  const own = view.input.text;
  const digits = gap.width ?? (gap.round !== undefined ? roundedText(gap.answer, gap.round).length : formatNumber(gap.answer).length);
  const fixed = compact || variant === "cell" || variant === "carry";
  const minWidth = fixed ? undefined : variant ? `max(${variant === "exp" ? 34 : 44}px, ${Math.max(1, digits) + 1.1}ch)` : `${Math.max(2, digits) + 1.2}ch`;
  // Notizfeld mit Musterwert (z. B. der richtige Übertrag): „Lösung zeigen“ trägt ihn ein, die eigene andere Notiz bleibt durchgestrichen
  const sample = view.mode === "solution" && !!gap.free && gap.sample !== undefined ? String(gap.sample) : null;
  const ownNote = own.trim();
  const sampleDiffers = sample !== null && ownNote !== "" && ownNote !== sample;
  const showSolution = (view.mode === "solution" && !view.ownCorrect) || sampleDiffers;
  // Reservefeld (blank) bleibt leer, wenn die Zahl weniger Stellen hat: das zählt als richtig, bekommt aber kein ✓ und kein Grün
  const quietBlank = !!gap.blank && ownNote === "" && !(view.mode === "solution" && !view.ownCorrect);
  // Notizfelder (free) werden nie bewertet: keine grüne/rote Markierung
  const className = "gap-number" + (compact ? " compact" : "") + (variant ? " v-" + variant : "") + (view.active ? " is-active" : "") + (gap.free ? " is-free" + (sample !== null ? " is-sample" : "") + (sampleDiffers ? " is-solution" : "") : quietBlank ? "" : markClass(view)) + (view.editable ? " is-editable" : "");
  const label = (ariaLabel ?? `Eingabefeld ${view.index + 1}`) + (gap.unit ? ` in ${gap.unit}` : "") + (view.mark === "error" ? ", falsch" : "");
  // Ziffernkästchen (schriftliches Rechnen): eine Ziffer je Feld, ohne Cursor
  const single = variant === "cell" || variant === "carry";
  const sel = view.active && !single ? view.caret() ?? caretAt(own.length) : null;
  const pointer = useCaretPointer(view.editable && !single, own, view.activate, (next) => view.setCaret(next), { sel: view.active ? view.caret() : null });
  return (
    <span className="gap-wrap">
      {/* mit Rundungsvorgabe darf nur die Vorgabe umbrechen – Feld und Einheit bleiben zusammen */}
      <FieldUnitGlue on={gap.round !== undefined && !!gap.unit}>
      <span
        className={className}
        style={{ minWidth }}
        role="textbox"
        aria-label={label}
        aria-readonly="true"
        aria-current={view.active ? "true" : undefined}
        tabIndex={view.editable ? 0 : -1}
        onClick={view.activate}
        onFocus={view.activate}
        {...pointer}
        data-gap={view.frozen ? undefined : view.index}
      >
        {showSolution ? (
          <>
            {own && <s className="gap-own" aria-label={"deine Antwort " + own}>{formatRaw(own)}</s>}
            <span className="gap-value">{sample !== null ? sample : gap.blank || gap.free || (gap.optional && gap.answer === 0 && !isSolsetLine(gap)) || isBlankInSolution(gap) ? "" : gap.money ? formatRaw(formatMoney(gap.answer)) : gap.round !== undefined ? formatRaw(roundedText(gap.answer, gap.round)) : formatNumber(shownAnswer(gap))}</span>
          </>
        ) : (
          <span className="gap-value">{sample !== null && ownNote === "" ? sample : single || !view.editable ? <>{formatRaw(own)}{view.active && <Caret />}</> : <PlainEditText text={own} shown={formatRaw(own)} sel={sel} edit />}</span>
        )}
        <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={!gap.free && !quietBlank && okFlag(view)} onClear={view.editable && !single && own !== "" ? () => { view.set({ kind: "number", text: "" }); view.activate(); view.setCaret(caretAt(0)); } : undefined} />{/* Notizfelder (free) werden nie geprüft: kein ✓ */}
      </span>
      {gap.unit && <span className="gap-unit">{gap.unit}</span>}
      </FieldUnitGlue>
      {/* Umbruchstelle vor der Vorgabe – sonst bilden Feld, Einheit und Vorgabe einen unteilbaren Block und rutschen gemeinsam vom Text weg */}
      {gap.round !== undefined && !!gap.unit && <wbr />}
      {/* Rundungsvorgabe: leise am Feld, verrät nichts über die Lösung */}
      {gap.round !== undefined && <span className="gap-round">{gap.roundLabel ?? `auf ${roundName(gap.round)}`}</span>}
    </span>
  );
}

/**
 * Term mit kursiven Variablen, Unicode-Minus und Abständen um Rechenzeichen. Funktionsnamen (sin, cos, ln) und – bei exp – die
 * Eulersche Zahl e stehen aufrecht; „^( … )“ (Exponent als Term) wird hochgestellt, die schließende Klammer beendet den Exponenten.
 */
export function TermText({ text, exp = false, sel, edit = false, stack = false }: { text: string; exp?: boolean; sel?: Sel | null; edit?: boolean; stack?: boolean }) {
  const chunks = alignChunks(text, formatTerm(text));
  // gestapelte Brüche (stack): Zähler = Zeichen vor „/“, Nenner = Zeichen dahinter (Zahl, Variable oder Klammer); der Cursor läuft
  // weiter durch die Zeichen des Eingabetexts (Ende des Zählers → Anfang des Nenners mit einem Tastendruck)
  // Brüche in Klammerschreibweise „(Zähler)/(Nenner)“ (Bruch-Taste): Klammern unsichtbar, Cursor-Einheit „)/(“; fehlt die schließende
  // Klammer noch, gehört der Rest zum Nenner. Alte Schreibweise „1/2“, „x/(y+1)“: Zähler = Zeichen vor „/“, Nenner = Zahl, Variable oder Klammer.
  const fracs = new Map<number, { s: number; end: number; paren: boolean; close: number }>();
  if (stack) {
    const atom = /[0-9,a-zA-Zπ²³]/;
    let used = 0;
    for (let s = 0; s < text.length; s++) {
      if (text[s] !== "/") continue;
      if (text[s - 1] === ")" && text[s + 1] === "(") {
        const n0 = matchOpen(text, s - 1);
        if (n0 >= 0 && !fracs.has(n0)) {
          const close = matchClose(text, s + 1);
          fracs.set(n0, { s, end: close < 0 ? text.length : close + 1, paren: true, close });
          continue;
        }
      }
      if (s < used) continue;
      let n0 = s;
      if (text[s - 1] === ")") { let depth = 0; for (let k = s - 1; k >= 0; k--) { if (text[k] === ")") depth++; else if (text[k] === "(" && --depth === 0) { n0 = k; break; } } }
      else while (n0 > used && atom.test(text[n0 - 1])) n0--;
      let end = s + 1;
      if (text[end] === "(") { let depth = 0; for (let k = end; k < text.length; k++) { if (text[k] === "(") depth++; else if (text[k] === ")" && --depth === 0) { end = k + 1; break; } if (k === text.length - 1) end = text.length; } }
      else while (end < text.length && atom.test(text[end])) end++;
      if (n0 < used || fracs.has(n0)) continue;
      fracs.set(n0, { s, end, paren: false, close: -1 });
      used = end;
    }
  }
  const openEnd = [...fracs.values()].some((f) => !f.paren && f.end === text.length && f.end === f.s + 1);
  const slot = (key: string) => <span key={key} className="tf-slot" aria-hidden="true" />;
  const render = (from: number, to: number, closed: boolean): ReactNode[] => {
    const out: ReactNode[] = [];
    let i = from;
    while (i < to) {
      const frac = fracs.get(i);
      if (frac && frac.end <= to && frac.paren) {
        // Klammer-Bruch: öffnende Klammer (Cursor davor = links vom Bruch), Zähler, „)/(“, Nenner, schließende Klammer
        const numEnd = frac.s - 1, denStart = frac.s + 2, denEnd = frac.close < 0 ? frac.end : frac.close;
        out.push(leaf(i, 1, "", sel, edit));
        out.push(
          <span key={"f" + i} className="term-frac">
            <span className="tf-num">{numEnd === i + 1 ? null : render(i + 1, numEnd, false)}{leaf(numEnd, 3, "", sel, edit, numEnd === i + 1 ? () => slot("n") : undefined)}</span>
            <span className="tf-den">{denEnd === denStart ? null : render(denStart, denEnd, false)}{frac.close >= 0 ? leaf(frac.close, 1, "", sel, edit, denEnd === denStart ? () => slot("d") : undefined) : denEnd === denStart ? <>{slot("d")}{sel && collapsed(sel) && sel.focus === denStart && <Caret mid />}</> : sel && collapsed(sel) && sel.focus === denEnd ? <Caret key="de" mid /> : null}</span>
          </span>,
        );
        i = frac.end;
        continue;
      }
      if (frac && frac.end <= to) {
        const num = render(i, frac.s, false), den = render(frac.s + 1, frac.end, false);
        out.push(
          <span key={"f" + i} className="term-frac">
            <span className="tf-num">{frac.s === i ? slot("n") : num}{leaf(frac.s, 1, "", sel, edit)}</span>
            <span className="tf-den">{frac.end === frac.s + 1 ? <>{slot("d")}{sel && collapsed(sel) && sel.focus === frac.s + 1 && <Caret mid />}</> : den}</span>
          </span>,
        );
        i = frac.end;
        continue;
      }
      if (text.startsWith("√(", i)) {
        // Wurzel-Vorlage: der Wurzelstrich überdeckt den ganzen Radikanden (bis zur passenden Klammer, fehlt sie noch: den Rest)
        const close = matchClose(text, i + 1);
        const shut = close >= 0 && close < to;
        const radEnd = shut ? close : to;
        out.push(
          <span key={"r" + i} className="term-root">
            {leaf(i, 2, "", sel, edit, () => <RootSign />)}
            <span className="tr-rad">
              {radEnd === i + 2 ? leaf(radEnd, 1, "", sel, edit, () => <span className="tr-slot" aria-hidden="true" />) : <>{render(i + 2, radEnd, false)}{shut ? leaf(close, 1, "", sel, edit) : sel && collapsed(sel) && sel.focus === radEnd ? <Caret key="re" mid /> : null}</>}
            </span>
          </span>,
        );
        i = shut ? close + 1 : to;
        continue;
      }
      if (text[i] === "√" && text[i + 1] !== "(") {
        // ältere Schreibweise „√x“, „√2“: der Strich überdeckt die folgende Zahl bzw. Variable
        const arg = /^(\d+(,\d+)?|[a-zA-Zπ])/.exec(text.slice(i + 1, to))?.[0] ?? "";
        if (arg) {
          out.push(
            <span key={"r" + i} className="term-root">
              {leaf(i, 1, "", sel, edit, () => <RootSign />)}
              <span className="tr-rad">{render(i + 1, i + 1 + arg.length, false)}</span>
            </span>,
          );
          i += 1 + arg.length;
          continue;
        }
      }
      if (text.startsWith("^(", i)) {
        // passende schließende Klammer suchen; fehlt sie noch (Eingabe läuft), steht der Rest im Exponenten
        let depth = 1, j = i + 2;
        while (j < to && depth) { if (text[j] === "(") depth++; else if (text[j] === ")") depth--; j++; }
        const shut = depth === 0;
        if (sel && collapsed(sel) && sel.focus === i) out.push(<Caret key={"k" + i} mid />);
        out.push(<sup key={"s" + i} className="term-sup">{render(i + 2, shut ? j - 1 : j, true)}</sup>);
        i = j;
        continue;
      }
      const fn = /^(sin|cos|ln)(?=\()/.exec(text.slice(i, to));
      if (fn) { out.push(leaf(i, fn[1].length, fn[1], sel, edit, (rest) => <span className="term-fn">{rest}</span>)); i += fn[1].length; continue; }
      const ch = text[i];
      const chunk = chunks[i] ?? "";
      if (ch === "^") {
        // offenes „^“ (Exponenten-Taste gedrückt, Exponent fehlt noch): kleines hochgestelltes Kästchen als Platzhalter
        out.push(leaf(i, 1, "", sel, edit, () => <span className="term-exp-slot" aria-label="Exponent" />));
      } else if (ch === "e" && (exp || text[i + 1] === "^" && text[i + 2] === "(")) {
        out.push(leaf(i, 1, chunk, sel, edit, (rest) => <span className="term-const">{rest}</span>));
      } else if (/[a-zA-Z]/.test(ch)) {
        out.push(leaf(i, 1, chunk, sel, edit, (rest) => <i className="term-var">{mathItalic(rest)}</i>));
      } else out.push(leaf(i, 1, chunk, sel, edit));
      i++;
    }
    // Cursor am Ende eines Exponenten (vor der unsichtbaren schließenden Klammer) bzw. am Ende des Texts
    if (closed && to < text.length && sel && collapsed(sel) && sel.focus === to) out.push(<Caret key={"e" + to} mid />);
    return out;
  };
  return <span className="gap-text">{render(0, text.length, false)}{openEnd ? null : endCaret(text, sel)}</span>;
}

/** Intervall mit Minuszeichen und Leerzeichen nach „;“ (Schreibweise wie getippt) */
export function IntervalText({ text, sel, edit = false }: { text: string; sel?: Sel | null; edit?: boolean }) {
  return <PlainEditText text={text} shown={formatInterval(text)} sel={sel} edit={edit} />;
}

/** Termlücke: Anzeige-Feld, gefüllt über das Term-Tastenfeld (Player). */
export function TermField({ gap, label }: { gap: TermGap | EquationGap | IntervalGap; label?: string }) {
  const view = useGap(gap, { kind: gap.gap, text: "" } as Extract<GapInput, { kind: "term" | "equation" | "interval" }>);
  const own = view.input.text;
  const isInterval = gap.gap === "interval";
  const answerText = isInterval ? intervalInputText(gap.answer) : termInputText(gap.answer);
  // Breite verrät die Lösung nicht: Intervall-Felder fest, Term-/Gleichungsfelder in groben Stufen (6 Zeichen)
  const rawChars = isInterval ? formatInterval(answerText).length : formatTerm(answerText).length;
  const chars = gap.width ?? (isInterval ? 16 : Math.max(8, Math.ceil(rawChars / 6) * 6));
  const showSolution = view.mode === "solution" && !view.ownCorrect;
  const className = "gap-number gap-term" + (isInterval ? " gap-interval" : "") + (view.active ? " is-active" : "") + markClass(view) + (view.editable ? " is-editable" : "");
  const sel = view.active ? view.caret() ?? caretAt(own.length) : null;
  const pointer = useCaretPointer(view.editable, own, view.activate, (next) => view.setCaret(next));
  // Term und Gleichung: MathLive setzt Bruch, Wurzel, Hochzahl (Intervalle bleiben beim eigenen Feld)
  const live = !isInterval && view.mode === "edit" && view.editable;
  const fieldLabel = `${label ? `${label}, ${isInterval ? "Intervall" : "Term"}-Feld` : `${gap.gap === "equation" ? "Gleichungs" : isInterval ? "Intervall" : "Term"}-Feld ${view.index + 1}`}${view.mark === "error" ? ", falsch" : ""}`;
  const termView = (text: string, edit = false, strike = false) => {
    const plain = <TermText text={text} exp={!!(gap as TermGap).exp} stack={!!(gap as TermGap).fraction} sel={edit ? sel : undefined} edit={edit && view.editable} />;
    return isInterval ? <IntervalText text={text} sel={edit ? sel : undefined} edit={edit && view.editable} /> : text ? <TermMath text={text} fallback={plain} strike={strike} /> : plain;
  };
  if (live) {
    return (
      <span className="gap-wrap">
        <span
          className={className + " gap-live"}
          style={{ minWidth: `min(${Math.max(4, chars * 0.8 + 1.5)}ch, calc(100vw - 9rem))` }}
          // Tippen auf den Rahmen (leeres Feld ist schmal): Fokus nicht verlieren, sondern ins Feld – sonst kein Cursor
          onPointerDown={(event) => { if (!(event.target as Element).closest("math-field")) event.preventDefault(); }}
          onClick={() => { view.activate(); mathFieldAt(view.index)?.focus(); }}
          data-gap={view.frozen ? undefined : view.index}
        >
          <span className="gap-value">
            <MathField
              index={view.index}
              text={own}
              active={view.active}
              label={fieldLabel}
              onText={(text) => view.set({ ...view.input, text })}
              onMove={(direction) => view.move?.(direction)}
              onFocus={view.activate}
              fallback={<TermText text={own} exp={!!(gap as TermGap).exp} stack={!!(gap as TermGap).fraction} />}
            />
          </span>
          <ErrorFlag show={view.mark === "error"} ok={okFlag(view)} />
        </span>
      </span>
    );
  }
  return (
    <span className="gap-wrap">
      <span
        className={className}
        // auf dem Handy nicht breiter als die Zeile (Platz für „h(t) =“ davor), wächst beim Tippen trotzdem mit
        style={{ minWidth: `min(${Math.max(4, chars * 0.8 + 1.5)}ch, calc(100vw - 9rem))` }}
        role="textbox"
        aria-label={fieldLabel}
        aria-readonly="true"
        aria-current={view.active ? "true" : undefined}
        tabIndex={view.editable ? 0 : -1}
        onClick={view.activate}
        onFocus={view.activate}
        {...pointer}
        data-gap={view.frozen ? undefined : view.index}
      >
        {showSolution ? (
          <>
            {own && <s className="gap-own">{termView(own, false, true)}</s>}
            <span className="gap-value">{termView(answerText)}</span>
          </>
        ) : (
          <span className="gap-value">{termView(own, true)}</span>
        )}
        <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} />
      </span>
    </span>
  );
}

/** Rechenbefehl/Term als Anzeige in Mathe-Schrift (Variablen kursiv) – für Auswahl-Lücken in Formeln */
export function MathPlain({ text }: { text: string }) {
  // Vektorpfeil (U+20D7, aus \vec): als Pfeil über allen Buchstaben des Namens (CSS), nicht als kombinierendes Zeichen
  const letters = (piece: string, key: string) => piece.split(/([a-zA-Z])/).map((part, index) => (index % 2 ? <i key={key + index}>{mathItalic(part)}</i> : part));
  return <span className="mm-plain">{text.split(/((?<![A-Za-z])[A-Za-z]{1,3}\u20D7)/).map((piece, index) => (index % 2 ? <span key={index} className="mm-vec">{letters(piece.slice(0, -1), `v${index}`)}</span> : letters(piece, `p${index}`)))}</span>;
}

/** Ziehen: Maus/Stift sofort nach wenigen Pixeln, Finger erst nach kurzem Halten (damit Wischen weiter scrollt) – wie beim Zuordnen (match.tsx) */
const DRAG_MOUSE_SLOP = 5;
const DRAG_TOUCH_SLOP = 9;

/**
 * Knopfreihe unter der Formel (Auswahl-Lücke „| − 9x“): antippen wählt, ODER die Option in das Kästchen in der Formel ziehen
 * (Maus, Finger, Stift; Ghost und Stil wie die Kärtchen beim Zuordnen). Gespeichert wird wie beim Tippen { kind: "select", index }.
 */
function TrayButtons({ gap, view, shown, chosen }: { gap: SelectGap; view: GapView<Extract<GapInput, { kind: "select" }>>; shown: (option: string) => ReactNode; chosen: number | null }) {
  const [drag, setDrag] = useState<{ option: number; x: number; y: number; ox: number; oy: number; w: number } | null>(null);
  const state = useRef<{ option: number; id: number; sx: number; sy: number; touch: boolean; active: boolean; ox: number; oy: number; w: number; height: number; hold: number | null; h: { move: (e: PointerEvent) => void; up: (e: PointerEvent) => void; cancel: (e: PointerEvent) => void; block: (e: TouchEvent) => void } } | null>(null);
  const suppress = useRef(false);
  const latest = useRef({ view });
  latest.current = { view };
  const target = () => document.querySelector<HTMLElement>(`.gap-select.in-math.is-open[data-gap="${latest.current.view.index}"]`);
  // Treffer: Finger am Kästchen (mit Spielraum) oder die gezogene Option liegt darauf (siehe dropZiel)
  const over = (d: { ox: number; oy: number; w: number; height: number }, x: number, y: number) => {
    const r = target()?.getBoundingClientRect();
    if (!r) return false;
    const k = 14;
    return dropZiel([{ key: true, box: r, hit: { left: r.left - k, right: r.right + k, top: r.top - k, bottom: r.bottom + k } }], x, y, chipBox(x, y, { ...d, h: d.height })) !== null;
  };
  const mark = (on: boolean, hot: boolean) => { const el = target(); if (!el) return; el.classList.toggle("drop-ready", on); el.classList.toggle("drop-over", on && hot); };
  const stop = () => {
    const d = state.current;
    if (d?.hold != null) window.clearTimeout(d.hold);
    if (d) {
      window.removeEventListener("pointermove", d.h.move);
      window.removeEventListener("pointerup", d.h.up);
      window.removeEventListener("pointercancel", d.h.cancel);
      window.removeEventListener("touchmove", d.h.block);
    }
    mark(false, false);
    state.current = null;
    setDrag(null);
  };
  function activate(d: NonNullable<typeof state.current>, x: number, y: number) {
    d.active = true;
    mark(true, over(d, x, y));
    setDrag({ option: d.option, x, y, ox: d.ox, oy: d.oy, w: d.w });
  }
  function move(e: PointerEvent) {
    const d = state.current;
    if (!d || e.pointerId !== d.id) return;
    if (!d.active) {
      const moved = Math.hypot(e.clientX - d.sx, e.clientY - d.sy);
      // Finger wie Maus: sofort ziehen, sobald er sich bewegt (touch-action: none am Kärtchen)
      if (moved > (d.touch ? DRAG_TOUCH_SLOP : DRAG_MOUSE_SLOP)) activate(d, e.clientX, e.clientY);
      return;
    }
    e.preventDefault();
    mark(true, over(d, e.clientX, e.clientY));
    setDrag({ option: d.option, x: e.clientX, y: e.clientY, ox: d.ox, oy: d.oy, w: d.w });
  }
  function up(e: PointerEvent) {
    const d = state.current;
    if (!d || e.pointerId !== d.id) return;
    if (d.active) {
      suppress.current = true;
      window.setTimeout(() => { suppress.current = false; }, 0);
      if (over(d, e.clientX, e.clientY)) latest.current.view.set({ kind: "select", index: d.option });
    }
    stop();
  }
  function cancel(e: PointerEvent) { if (state.current && e.pointerId === state.current.id) stop(); }
  useEffect(() => () => { if (state.current) stop(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const begin = (e: ReactPointerEvent<HTMLElement>, option: number) => {
    if ((e.pointerType === "mouse" && e.button !== 0) || state.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const touch = e.pointerType === "touch";
    const d = { option, id: e.pointerId, sx: e.clientX, sy: e.clientY, touch, active: false, ox: e.clientX - rect.left, oy: e.clientY - rect.top, w: rect.width, height: rect.height, hold: null as number | null, h: { move, up, cancel, block: (ev: TouchEvent) => { if (state.current?.active && ev.cancelable) ev.preventDefault(); } } };
    state.current = d;
    window.addEventListener("pointermove", d.h.move, { passive: false });
    window.addEventListener("pointerup", d.h.up);
    window.addEventListener("pointercancel", d.h.cancel);
    window.addEventListener("touchmove", d.h.block, { passive: false });
  };
  return (
    <>
      {gap.options.map((option, index) => (
        <button
          key={index}
          type="button"
          role="radio"
          aria-checked={chosen === index}
          aria-label={plainName(option)}
          className={"gap-seg draggable" + (chosen === index ? " selected" : "") + (drag?.option === index ? " lifted" : "")}
          onPointerDown={(e) => begin(e, index)}
          onContextMenu={(e) => e.preventDefault()}
          onClick={() => { if (!suppress.current) view.set({ kind: "select", index }); }}
        >
          {shown(option)}
        </button>
      ))}
      {drag && createPortal(
        <div className="match-ghost" aria-hidden="true" style={{ width: drag.w, left: drag.x - drag.ox, top: drag.y - drag.oy }}>
          <span className="match-chip in-math-ghost">{shown(gap.options[drag.option])}</span>
        </div>,
        document.body,
      )}
    </>
  );
}

/**
 * Auswahl im Text: kurze Optionen als Segmente, längere als Aufklapp-Menü.
 * In Formeln (MathView): display "box" = Kästchen in der Formel (zeigt die Wahl), "tray" = Knöpfe unter der Formel.
 */
/** Beschriftungen im Baumdiagramm: Auswahlen als schmale Aufklappliste statt breiter Knopfreihe (sonst überlappen Nachbarkästen) */
export const CompactSelectContext = createContext(false);

/** Name eines Auswahlknopfs für Vorlesegeräte (nur Klartext; Optionen mit Formel behalten ihren sichtbaren Inhalt als Namen) */
const plainName = (option: string): string | undefined => (option && !option.includes("$") ? option.replace(/\s+/g, " ").trim() || undefined : undefined);

export function SelectField({ gap, label: ariaLabel, display }: { gap: SelectGap; label?: string; display?: "box" | "tray" }) {
  const view = useGap(gap, { kind: "select", index: null } as Extract<GapInput, { kind: "select" }>);
  const chosen = view.input.index;
  // kurze Optionen (<, =, >, Einheiten, Nachbarzahlen, ja/nein) als Segmente – ein Tipp statt Menü
  const compact = useContext(CompactSelectContext);
  const segmented = display === "tray" || !compact && gap.options.length <= 4 && gap.options.join("").length <= 36;
  const showSolution = view.mode === "solution" && !view.ownCorrect;
  const cls = "gap-select" + markClass(view);
  // in Formeln: $…$ in Optionen als Klartext (P(F), Ē) – Formeln lassen sich in MathML-Kästchen nicht verschachteln
  const shown = (option: string) => (display ? <MathPlain text={textWithMath(option)} /> : <RichText text={option} fractions />);

  if (display === "tray" && !view.editable) return null;
  if (display === "box") {
    // Kästchen in der Formel: zeigt die Wahl bzw. „?“; gewählt wird mit den Knöpfen darunter
    return (
      <span className={cls + " is-static in-math" + (view.editable ? " is-open" : "")} data-gap={view.index >= 0 ? view.index : undefined} aria-hidden={view.editable ? true : undefined}>
        <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} />
        {showSolution && chosen !== null && <s className="gap-own">{shown(gap.options[chosen])}</s>}
        <span className="gap-value">{showSolution ? shown(gap.options[gap.answer]) : chosen !== null ? shown(gap.options[chosen]) : "?"}</span>
      </span>
    );
  }
  if (!view.editable) {
    return (
      <span className={cls + " is-static"} data-gap={view.index >= 0 && !view.frozen ? view.index : undefined}>
        <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} />
        {showSolution && chosen !== null && <s className="gap-own"><RichText text={gap.options[chosen]} fractions /></s>}
        <span className="gap-value">{showSolution ? <RichText text={gap.options[gap.answer]} fractions /> : chosen !== null ? <RichText text={gap.options[chosen]} fractions /> : "…"}</span>
      </span>
    );
  }
  if (segmented) {
    return (
      <span className={cls + " segments" + (display === "tray" ? " tray" : "")} data-gap={display === "tray" ? undefined : view.index} role="radiogroup" aria-label={`${ariaLabel ? ariaLabel + " wählen" : `Auswahl ${view.index + 1}`}${view.mark === "error" ? ", falsch" : ""}`}>
        {/* Knopfreihe unter der Formel: die Markierung trägt schon das Kästchen in der Formel */}
        <ErrorFlag show={view.mark === "error" && display !== "tray"} ok={display !== "tray" && okFlag(view)} />
        {display === "tray" ? <TrayButtons gap={gap} view={view} shown={shown} chosen={chosen} /> : gap.options.map((option, index) => (
          <button
            key={index}
            type="button"
            role="radio"
            aria-checked={chosen === index}
            aria-label={plainName(option)}
            className={"gap-seg" + (chosen === index ? " selected" : "")}
            // nochmal antippen hebt die Wahl auf (z. B. leere Zwischenzeile im Dreisatz)
            onClick={() => view.set({ kind: "select", index: chosen === index ? null : index })}
          >
            {shown(option)}
          </button>
        ))}
      </span>
    );
  }
  return (
    // im Baum: Breite nach der längsten Option festhalten (die Wahl lässt den Kasten nicht anwachsen und überlappt nie den Nachbarn)
    <span className={cls + " menu" + (compact ? " compact" : "")} data-gap={view.index}
      style={compact ? { minWidth: Math.ceil(Math.max(...gap.options.map((o) => textWithMath(o).length)) * 9.6) + 52 } : undefined}>
      <ErrorFlag show={view.mark === "error"} ok={okFlag(view)} />
      {/* eigenes Auswahlfeld statt nativem select: Optionen mit Formeln (RichText/MathML); Enter bleibt „Prüfen“ */}
      <Select<number>
        size="gap"
        aria-label={`Auswahl ${view.index + 1}`}
        aria-invalid={view.mark === "error"}
        value={chosen}
        placeholder={compact ? "?" : "wählen …"}
        enterOpens={false}
        onChange={(index) => view.set({ kind: "select", index })}
        options={gap.options.map((option, index) => ({ value: index, label: <RichText text={option} fractions />, text: textWithMath(option) }))}
      />
    </span>
  );
}

/** Zahl aus einer Zahlenlücke (für Strichliste/Anzeigen) */
export const numberOf = (input: GapInput): number | null => (input.kind === "number" ? parseNumber(input.text) : null);
