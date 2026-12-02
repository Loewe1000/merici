// Umformungskette: bisherige Zeilen als ausgerichtete Formel (Befehl hinter dem Strich), darunter die Eingabe je Stufe –
// Stufe 1 Rechenzeichen und Betrag als Knöpfe, Stufe 2 Befehl tippen, Stufe 3 Befehl und neue Zeile tippen (Tastenfeld des
// Players, siehe activeChain). Rückmeldung knapp unter dem Feld; die letzte Zeile lässt sich zurücknehmen.
import { useState } from "react";
import { CircleAlert, CornerDownLeft, Info, Undo2 } from "lucide-react";
import type { EqChain, GapInput } from "../../content";
import { chainCanSimplify, chainChips, chainRows, chainSolutionInput, chainSubmit, chainTex, chainUndo, chainVar, emptyChainInput, rowStatus, SIMPLIFY, type ChainInput } from "../../content/eqchain";
import { ErrorFlag, okFlag, TermText, useCaretPointer, useGap } from "@schule/luecken/src/ui/content/gaps";
import { caretAt, type Sel } from "@schule/luecken/src/ui/content/caret";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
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
  const view = useGap(node, emptyChainInput() as Extract<GapInput, { kind: "eqchain" }>);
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
          {typing && (
            <div className="ec-row">
              <span className="ec-bar" aria-hidden="true">|</span>
              {field("op")}
              {node.input === "op" && <button type="button" className="button primary small ec-go" onClick={() => submit()} disabled={!input.op.trim()}><CornerDownLeft size={18} aria-hidden="true" /> Umformen</button>}
            </div>
          )}
          {node.input === "line" && (
            <div className="ec-row">
              {field("line")}
              <button type="button" className="button primary small ec-go" onClick={() => submit()} disabled={!input.op.trim() && !input.line.trim()}><CornerDownLeft size={18} aria-hidden="true" /> Umformen</button>
            </div>
          )}
          {note}
          {(simplify || input.steps.length > 0) && (
            <div className="ec-tools">
              {simplify && (
                <button type="button" className="button secondary small" onClick={() => (node.input === "line" ? (set({ ...input, op: SIMPLIFY, field: "line", note: null }), view.activate()) : submit(SIMPLIFY))}>{simplify}</button>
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
