// Umformungskette: bisherige Zeilen als ausgerichtete Formel (Befehl hinter dem Strich), darunter die Eingabe je Stufe –
// Stufe 1 Rechenzeichen und Betrag als Knöpfe, Stufe 2 Befehl tippen, Stufe 3 Befehl und neue Zeile tippen (Tastenfeld des
// Players, siehe activeChain). Rückmeldung knapp unter dem Feld; die letzte Zeile lässt sich zurücknehmen.
import { useEffect, useState } from "react";
import { CircleAlert, CornerDownLeft, Info, Undo2 } from "lucide-react";
import type { EqChain, GapInput } from "../../content";
import { chainCanSimplify, chainChips, chainLineFirst, chainFinished, chainRows, chainSolutionInput, chainSubmit, chainTex, chainUndo, chainVar, emptyChainInput, rowStatus, SIMPLIFY, type ChainInput } from "../../content/eqchain";
import { evalTex } from "../../content/evalchain";
import { plainToLatex } from "@schule/luecken/src/ui/content/latexTerm";
import { MathField, mathFieldAt } from "@schule/luecken/src/ui/content/mathLive";
import { ErrorFlag, okFlag, TermText, useCaretPointer, useGap } from "@schule/luecken/src/ui/content/gaps";
import { caretAt, type Sel } from "@schule/luecken/src/ui/content/caret";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { RichText } from "./richText";
import "./formats.css";

type Sign = "+" | "−" | "·" | ":";
const SIGNS: { sign: Sign; label: string }[] = [{ sign: "+", label: "plus" }, { sign: "−", label: "minus" }, { sign: "·", label: "mal" }, { sign: ":", label: "geteilt durch" }];

/** Kette als Formel (ohne Eingabe) */
function ChainLines({ node, input, className = "" }: { node: EqChain; input: ChainInput; className?: string }) {
  const { rows } = chainRows(node, input.steps);
  if (!rows.length) return null;
  return <div className={"ec-lines " + className}><MathView tex={chainTex(rows, input.steps, chainVar(node), undefined, node.frac)} /></div>;
}

export function EqChainView({ node }: { node: EqChain }) {
  return node.eval ? <EvalChainView node={node} /> : <EquationChainView node={node} />;
}

/** Zeilen der Termwert-Kette als Formel: die erste für sich, die weiteren mit „=“ davor */
function EvalLines({ lines, className = "" }: { lines: readonly string[]; className?: string }) {
  if (!lines.length) return null;
  return <div className={"ec-lines " + className}><MathView tex={evalTex(lines, plainToLatex)} /></div>;
}

const lineTexts = (input: ChainInput) => input.steps.map((step) => step.line ?? "").filter(Boolean);

/**
 * Kopfrechnen ohne Variablen (58 − 26): Die Aufgabe steht als erste Zeile da, das Kind schreibt von Anfang an hinter ein „=“.
 * Mit Variablen (2x + 1 für x = 3) nicht: „2x + 1 = 2 · 3 + 1“ gilt nur für diese Zahl, dort beginnt das Kind mit dem Einsetzen.
 * Schreibt das Kind die Aufgabe trotzdem ab, steht sie nicht doppelt da.
 */
const evalHead = (node: EqChain): string | null => (Object.keys(node.eval?.vars ?? {}).length ? null : node.start);
const withHead = (head: string | null, lines: readonly string[]): string[] => {
  if (!head) return [...lines];
  const same = (a: string, b: string) => a.replace(/\s+/g, "").replace(/−/g, "-") === b.replace(/\s+/g, "").replace(/−/g, "-");
  return [head, ...(lines.length && same(lines[0], head) ? lines.slice(1) : lines)];
};

/**
 * Termwert-Kette: bisherige Zeilen als Formel, darunter das Feld für die nächste Zeile (Tastenfeld des Players). Jede Zeile
 * wird gleich geprüft; falsche kommen nicht in die Kette (Rückmeldung unter dem Feld). Das Ergebnis darf gleich in Zeile 1 stehen.
 */
function EvalChainView({ node }: { node: EqChain }) {
  const view = useGap(node, emptyChainInput(node) as Extract<GapInput, { kind: "eqchain" }>);
  const input = view.input;
  const finished = chainFinished(node, input);
  const showSolution = view.mode === "solution" && !view.ownCorrect;
  const set = (next: ChainInput) => view.set(next);
  const status = view.mode === "done" || (view.mode === "solution" && view.ownCorrect) ? " is-ok" : view.mark === "error" ? " is-error" : "";
  const head = evalHead(node);
  if (showSolution) {
    return (
      <div className="ct-eqchain">
        {input.steps.length > 0 && <EvalLines lines={withHead(head, lineTexts(input))} className="is-own" />}
        <p className="ec-label">So geht es:</p>
        <EvalLines lines={lineTexts(chainSolutionInput(node))} className="is-ok" />
      </div>
    );
  }
  const active = view.active;
  const text = input.line;
  const note = view.editable && input.note ? (
    <>
      {input.note.tex && <div className="ec-bad" aria-hidden="true"><MathView tex={input.note.tex} /></div>}
      <p className={"ec-note tone-" + input.note.tone} role="status">
        {input.note.tone === "error" ? <CircleAlert size={18} aria-hidden="true" /> : <Info size={18} aria-hidden="true" />}
        <span><RichText text={input.note.text} /></span>
      </p>
    </>
  ) : null;
  const undo = (
    <button type="button" className="button ghost small ec-undo" onClick={() => set(chainUndo(node, input))}>
      <Undo2 size={18} aria-hidden="true" /> Zeile zurück
    </button>
  );
  return (
    <div className={"ct-eqchain ct-evalchain" + status} data-gap={!view.editable ? (view.index >= 0 ? view.index : undefined) : undefined}>
      <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />
      <EvalLines lines={withHead(head, lineTexts(input))} />
      {view.editable && !finished && (
        <div className="ec-input">
          <div className="ec-row">
            {/* wie in der Kette steht ein „=“ davor (ohne Aufgabenzeile erst ab der zweiten Zeile): Das Kind schreibt nur, was rechts davon steht */}
            {(head || input.steps.length > 0) && <span className="ec-eq" aria-hidden="true">=</span>}
            <span
              className={"gap-number gap-term gap-live ec-field ec-line-field" + (active ? " is-active" : "") + (input.note?.tone === "error" ? " is-error" : "") + " is-editable"}
              // Tippen auf den Rahmen (leeres Feld ist schmal): Fokus nicht verlieren, sondern ins Feld – sonst kein Cursor
              onPointerDown={(event) => { if (!(event.target as Element).closest("math-field")) event.preventDefault(); }}
              onClick={() => { view.activate(); mathFieldAt(view.index)?.focus(); }}
              data-gap={view.index}
            >
              <span className="gap-value">
                <MathField
                  index={view.index}
                  text={text}
                  active={active}
                  label={input.steps.length ? "nächste Zeile" : "erste Zeile"}
                  onText={(next) => set({ ...input, line: next, field: "line", note: null })}
                  onMove={(direction) => view.move?.(direction)}
                  onFocus={view.activate}
                  fallback={<TermText text={text} />}
                />
              </span>
            </span>
            <button type="button" className="button primary small ec-go" onClick={() => set(chainSubmit(node, input))} disabled={!text.trim()}><CornerDownLeft size={18} aria-hidden="true" /> Zeile eintragen</button>
          </div>
          {/* vor der ersten Zeile: Kinder suchten das „=“ und den Weg in die nächste Zeile */}
          {note ?? (input.steps.length === 0 && (
            <p className="ec-label ec-start">{head && <>Das „=“ steht schon da.<br /></>}Mit „Zeile eintragen“ kommst du in die nächste Zeile.</p>
          ))}
          {input.steps.length > 0 && <div className="ec-tools">{undo}</div>}
        </div>
      )}
      {view.editable && finished && (
        <div className="ec-input">
          {note}
          <div className="ec-tools">{undo}</div>
        </div>
      )}
    </div>
  );
}

function EquationChainView({ node }: { node: EqChain }) {
  const view = useGap(node, emptyChainInput(node) as Extract<GapInput, { kind: "eqchain" }>);
  const input = view.input;
  const v = chainVar(node);
  const { rows } = chainRows(node, input.steps);
  const last = rows[rows.length - 1];
  const finished = !!last && !!rowStatus(last, v);
  const [sign, setSign] = useState<Sign | null>(null);
  const showSolution = view.mode === "solution" && !view.ownCorrect;
  const set = (next: ChainInput) => view.set(next);
  const submit = (chosen?: string) => { set(chainSubmit(node, input, chosen)); if (chosen !== undefined) setSign(null); };
  const simplify = view.editable && !finished ? chainCanSimplify(node, input) : null;
  const typing = node.input !== "choose";
  // Stufe 2 mit Klammer: das Kind schreibt die vereinfachte Zeile selbst (kein Befehl, kein Knopf)
  const lineNow = view.editable && !finished && chainLineFirst(node, input);
  // gemerkter Stand von früher: Feld passend setzen, sonst landet das Tastenfeld im versteckten Befehlsfeld
  useEffect(() => { if (lineNow && input.field !== "line") view.set({ ...input, field: "line" }); }, [lineNow, input.field]); // eslint-disable-line react-hooks/exhaustive-deps
  const status = view.mode === "done" || (view.mode === "solution" && view.ownCorrect) ? " is-ok" : view.mark === "error" ? " is-error" : "";

  if (showSolution) {
    return (
      <div className="ct-eqchain">
        {input.steps.length > 0 && <ChainLines node={node} input={input} className="is-own" />}
        <p className="ec-label">So geht es:</p>
        <ChainLines node={node} input={chainSolutionInput(node)} className="is-ok" />
      </div>
    );
  }

  /** Feld für das Tastenfeld (Befehl bzw. neue Zeile); data-gap nur am aktiven Feld (Tastenfeld, Fehlerkarte) */
  const field = (which: "op" | "line") => {
    const active = view.active && input.field === which;
    const text = which === "op" ? (input.op === SIMPLIFY ? "" : input.op) : input.line;
    return (
      <ChainField
        which={which}
        text={text}
        word={which === "op" && input.op === SIMPLIFY ? simplify ?? "Zusammenfassen" : which === "line" && !text && !active ? "neue Zeile" : null}
        active={active}
        error={input.note?.tone === "error" && input.field === which}
        editable={view.editable}
        sel={active ? view.caret(which) ?? caretAt(text.length) : null}
        activate={() => { if (!view.editable) return; if (input.field !== which) set({ ...input, field: which }); view.activate(); }}
        setSel={(sel) => view.setCaret(sel, which)}
        gapIndex={active || (!view.active && input.field === which) ? view.index : undefined}
      />
    );
  };

  const note = view.editable && input.note ? (
    <p className={"ec-note tone-" + input.note.tone} role="status">
      {input.note.tone === "error" ? <CircleAlert size={18} aria-hidden="true" /> : <Info size={18} aria-hidden="true" />}
      <span>{input.note.text}</span>
    </p>
  ) : null;

  return (
    <div className={"ct-eqchain" + status} data-gap={!view.editable || !typing ? (view.index >= 0 ? view.index : undefined) : undefined}>
      <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />
      <ChainLines node={node} input={input} />
      {view.editable && !finished && (
        <div className="ec-input">
          {node.input === "choose" && (
            <>
              <div className="ec-signs" role="radiogroup" aria-label="Rechenzeichen">
                {SIGNS.map(({ sign: s, label }) => (
                  <button key={s} type="button" role="radio" aria-checked={sign === s} aria-label={label} className={"ec-sign" + (sign === s ? " selected" : "")} onClick={() => setSign(sign === s ? null : s)}>{s}</button>
                ))}
              </div>
              {sign && (
                <div className="ec-chips" aria-label="Zahl oder Term">
                  {chainChips(node, input, sign === "+" || sign === "−" ? "add" : "mul").map((chip) => (
                    <button key={chip} type="button" className="ec-chip" onClick={() => submit((sign === "−" ? "-" : sign) + chip.replace(/−/g, "-").replace(/\s/g, ""))}>
                      <span className="ec-chip-sign" aria-hidden="true">{sign}</span><span><TermText text={chip.replace(/−/g, "-").replace(/\s/g, "")} /></span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          {simplify && typing && (
            <p className="ec-label">{node.input === "op" ? `${simplify}: Schreib die neue Zeile.` : `${simplify}: Lass den Befehl leer und schreib nur die neue Zeile.`}</p>
          )}
          {typing && !lineNow && (
            <div className="ec-row">
              <span className="ec-bar" aria-hidden="true">|</span>
              {field("op")}
              {node.input === "op" && <button type="button" className="button primary small ec-go" onClick={() => submit()} disabled={!input.op.trim()}><CornerDownLeft size={18} aria-hidden="true" /> Umformen</button>}
            </div>
          )}
          {(node.input === "line" || lineNow) && (
            <div className="ec-row">
              {field("line")}
              <button type="button" className="button primary small ec-go" onClick={() => submit()} disabled={!input.op.trim() && !input.line.trim()}><CornerDownLeft size={18} aria-hidden="true" /> Umformen</button>
            </div>
          )}
          {note}
          {((simplify && !typing) || input.steps.length > 0) && (
            <div className="ec-tools">
              {simplify && !typing && (
                <button type="button" className="button secondary small" onClick={() => submit(SIMPLIFY)}>{simplify}</button>
              )}
              {input.steps.length > 0 && (
                <button type="button" className="button ghost small ec-undo" onClick={() => { set(chainUndo(node, input)); setSign(null); }}>
                  <Undo2 size={18} aria-hidden="true" /> Zeile zurück
                </button>
              )}
            </div>
          )}
        </div>
      )}
      {view.editable && finished && (
        <div className="ec-input">
          {note}
          <div className="ec-tools">
            <button type="button" className="button ghost small ec-undo" onClick={() => set(chainUndo(node, input))}>
              <Undo2 size={18} aria-hidden="true" /> Zeile zurück
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


/** Eingabefeld der Kette (Befehl bzw. neue Zeile) mit Cursor: Tippen setzt ihn, Ziehen wählt aus */
function ChainField({ which, text, word, active, error, editable, sel, activate, setSel, gapIndex }: {
  which: "op" | "line";
  text: string;
  /** statt des Texts ein Wort („Zusammenfassen“, „neue Zeile“) */
  word: string | null;
  active: boolean;
  error: boolean;
  editable: boolean;
  sel: Sel | null;
  activate: () => void;
  setSel: (sel: Sel) => void;
  gapIndex: number | undefined;
}) {
  const pointer = useCaretPointer(editable && !word, text, activate, setSel);
  return (
    <span
      className={"gap-number gap-term ec-field" + (which === "line" ? " ec-line-field" : "") + (active ? " is-active" : "") + (error ? " is-error" : "") + (editable ? " is-editable" : "")}
      role="textbox"
      aria-label={which === "op" ? "Rechenbefehl" : "neue Zeile"}
      aria-readonly="true"
      aria-current={active ? "true" : undefined}
      tabIndex={editable ? 0 : -1}
      onClick={activate}
      onFocus={activate}
      {...pointer}
      data-gap={gapIndex}
    >
      <span className="gap-value">
        {word ? <><span className="ec-word">{word}</span>{active && <span className="caret" aria-hidden="true" />}</> : <TermText text={text} sel={sel} edit={editable} />}
      </span>
    </span>
  );
}
