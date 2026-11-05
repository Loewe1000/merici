// Term-, Intervall- und Kettenfeld: Taste ins Feld (MathLive-Befehl oder Text an der Cursorstelle).
import { stepTermVars } from "@app/src/content";
import { MAX_TERM, type TermKey, applyIntervalKey, applyTermKey } from "../ui/TermPad";
import { caretAt, deleteAt, insertAt } from "../ui/content/caret";
import { deleteStructured, templateKey } from "../ui/content/termEdit";
import { mathFieldAt, mathFieldKey, mathFieldText } from "../ui/content/mathLive";
import { useRoundState } from "./useRoundState";
import { chainIsEval, chainLetters } from "../logic/chain";


export function useTermKeys(s: ReturnType<typeof useRoundState>) {
  const { gaps, active, editing, activeWork, activeTerm, activeInterval, activeChain, chainInput, activeSub, activeText, activeSel, writeField, moveCaret } = s;
  /** Tasten für Intervall-Felder: innerhalb eines Schritts für alle Felder gleich (gemeinsame Optionen) */
  const intervalOptions = { union: gaps.some((g) => "gap" in g && g.gap === "interval" && !!g.union), reals: gaps.some((g) => "gap" in g && g.gap === "interval" && !!g.reals), round: gaps.some((g) => "gap" in g && g.gap === "interval" && !!g.round) };
  /** e-Funktion / ln (Klasse 12): Tasten für alle Term- und Gleichungsfelder des Schritts gleich */
  const stepHasExp = gaps.some((g) => "gap" in g && (g.gap === "term" || g.gap === "equation") && !!g.exp);
  const stepHasLn = gaps.some((g) => "gap" in g && (g.gap === "term" || g.gap === "equation") && !!g.ln);
  /** erase = so viele Zeichen vor dem Cursor vorher löschen (Funktionswort auf der Tastatur: „p“, „i“ → π) */
  const pressTermKey = (key: TermKey, erase = 0) => {
    if (!editing || active === null || activeText === null) return;
    // Term-/Gleichungsfeld mit MathLive: Taste als Befehl ins Feld; zu lang bzw. zweites „=“ → rückgängig
    // (Termwert-Kette: die Zeile ist ebenfalls ein MathLive-Feld)
    const live = (activeTerm && !activeInterval && !activeChain) || chainIsEval(activeChain) ? mathFieldAt(active) : undefined;
    if (live) {
      if (activeTerm && !activeChain) {
        if (key === "/" && !activeTerm.fraction) key = ":";
        if (key === "√" && !activeTerm.roots) return;
      }
      mathFieldKey(live, key, erase);
      if (mathFieldText(live).length > MAX_TERM || (activeTerm && activeTerm.gap === "equation" && mathFieldText(live).split("=").length > 2)) live.executeCommand("undo");
      // Befehle melden sich nicht immer per „input“: Text hier übernehmen (gespeicherte Form für Prüfung und Protokoll)
      const next = mathFieldText(live);
      if (next !== activeText) writeField(active, { text: next, sel: caretAt(next.length) }, activeSub);
      return;
    }
    if (!activeSel) return;
    // Pfeil-Tasten im Tastenfeld: Cursor bewegen
    if (key === "left" || key === "right") { moveCaret(key); return; }
    let text = activeText;
    let sel = activeSel;
    for (let n = 0; n < erase; n++) { const cut = deleteAt(text, sel, -1); if (cut) { text = cut.text; sel = cut.sel; } }
    let apply: (before: string) => string;
    let valid = (next: string) => next.length <= MAX_TERM;
    if (activeInterval) apply = (before) => applyIntervalKey(before, key, intervalOptions);
    else if (activeChain && chainInput) {
      // Umformungskette: Taste in das gewählte Feld (Befehl bzw. neue Zeile)
      const line = chainInput.field === "line" && !chainIsEval(activeChain);
      apply = (before) => applyTermKey(before, key, chainLetters(activeChain), true, line);
      if (line) valid = (next) => next.length <= MAX_TERM && next.split("=").length <= 2;
    } else if (activeTerm) {
      const vars = stepTermVars(gaps, activeTerm);
      const equation = activeTerm.gap === "equation";
      apply = (before) => applyTermKey(before, key, vars, !!activeTerm.fraction, equation, !!activeTerm.powers, stepHasExp, stepHasLn);
      if (equation) valid = (next) => next.length <= MAX_TERM && next.split("=").length <= 2;
    } else if (activeWork) apply = (before) => applyTermKey(before, key, [], false);
    else return;
    // Vorlagen im Term-Feld: Bruch „(Zähler)/(Nenner)“, Wurzel „√( )“, Exponent-Feld „^( )“ (Cursor springt ins Feld)
    const structured = !!activeTerm && !activeInterval && !activeChain;
    if (structured && key !== "back" && key !== "del") {
      const tpl = templateKey(text, sel, key, { fraction: !!activeTerm!.fraction, powers: !!activeTerm!.powers, roots: !!activeTerm!.roots }, MAX_TERM);
      if (tpl !== undefined) {
        if (tpl && (activeTerm!.gap !== "equation" || tpl.text.split("=").length <= 2)) writeField(active, tpl, activeSub);
        else if (erase) writeField(active, { text, sel }, activeSub);
        return;
      }
    }
    const del = structured ? deleteStructured : deleteAt;
    const edit = key === "back" ? del(text, sel, -1) : key === "del" ? del(text, sel, 1) : insertAt(text, sel, apply, valid);
    if (edit) writeField(active, edit, activeSub);
    else if (erase) writeField(active, { text, sel }, activeSub);
  };
  return { intervalOptions, stepHasExp, stepHasLn, pressTermKey } as const;
}
