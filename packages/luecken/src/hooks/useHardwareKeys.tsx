// Hardware-Tastatur (Ziffern, Funktionswörter, Pfeile, Tab, Enter, Esc), Tippen neben das Tastenfeld, Strg+V.
import { useEffect, useRef } from "react";
import { type Content } from "../content/types";
import { stepTermVars } from "../content/check";
import { isDigitKey } from "../ui/NumberPad";
import { type WordBuffer, intervalKeyFromKeyboard, keyboardWord, termKeyFromKeyboard } from "../ui/TermPad";
import { deleteAt } from "../ui/content/caret";
import { useGapFocus } from "./useGapFocus";
import { useNumberKeys } from "./useNumberKeys";
import { useRoundState } from "./useRoundState";
import { useStepRunner } from "./useStepRunner";
import { useTermKeys } from "./useTermKeys";
import { chainIsEval, chainKeys, chainLetters } from "../logic/chain";
import { PAD_KEEP } from "../logic/padKeep";


export function useHardwareKeys(s: ReturnType<typeof useRoundState> & ReturnType<typeof useNumberKeys> & ReturnType<typeof useTermKeys> & ReturnType<typeof useGapFocus> & Pick<ReturnType<typeof useStepRunner>, "primary">) {
  const { embed, run, gaps, plan, padGaps, active, padHidden, setPadHidden, setDim, hidePad, playerRef, closePad, editing, requestQuit, askOp, activeGap, activeWork, activeTerm, activeInterval, activeChain, chainInput, activeText, activeSel, writeField, moveCaret, setInput, pasteRef, pasteEnabledRef, pressKey, stepHasExp, stepHasLn, pressTermKey, stepKey, move, showPad, primary } = s;
  // Hardware-Tastatur: Ziffern, Komma/Punkt, Rücktaste, Tab/Pfeile, Enter, Esc
  const keyHandler = useRef<(event: KeyboardEvent) => void>(() => {});
  /** angefangenes Funktionswort auf der Hardware-Tastatur (je Feld) */
  const typedWord = useRef<{ field: string; buffer: WordBuffer }>({ field: "", buffer: [] });
  keyHandler.current = (event: KeyboardEvent) => {
    if (embed.host.overlay() || event.metaKey || event.ctrlKey || event.altKey) return;
    // Frage „Wie rechnest du …?“: Tasten bedient die Karte selbst (Escape = das Übliche)
    if (askOp) return;
    const target = event.target;
    if (target instanceof Element && target.closest("dialog, input, textarea, select, .pop")) return;
    // MathLive-Feld: Cursor-Tasten und Löschen erledigt das Feld selbst; Zeichen, Enter, Tab, Esc schickt es neu ans Fenster
    if (target instanceof Element && target.closest("math-field")) return;
    // Programmier-Editor der Informatik: Er bekommt jede Taste selbst
    if (target instanceof HTMLElement && target.isContentEditable) return;
    const key = event.key;
    if ((key === "Enter" || key === " ") && target instanceof Element && target.closest("[data-keep-enter]")) return;
    if (key === "Enter") { event.preventDefault(); if (!event.repeat) primary(true); return; }
    // Esc schließt zuerst das offene Tastenfeld, erst das zweite Esc verlässt die Übung
    if (key === "Escape") {
      if (showPad && !padHidden) { event.preventDefault(); hidePad(); return; }
      window.setTimeout(requestQuit, 0);
      return;
    }
    if (!editing) return;
    // Tippen zeigt den Cursor wieder. Ein eingeklapptes Tastenfeld kommt mit, außer es bleibt wegen der echten Tastatur zu (tastenfeldWahl.ts)
    if (padHidden && showPad && active !== null && (key.length === 1 || /^(Backspace|Delete|Tab|Arrow(Left|Right))$/.test(key))) { setDim(false); setPadHidden(false); }
    // jede andere Taste (Pfeile, Rücktaste, Zeichen) beendet ein angefangenes Funktionswort
    if (!/^[a-z]$/i.test(key)) typedWord.current = { field: "", buffer: [] };
    // Cursor im Feld: ←/→ bewegen (am Rand weiter zum nächsten Feld), Umschalt wählt aus, Pos1/Ende, Entf löscht dahinter
    if (activeText !== null && (activeTerm || activeInterval || (activeChain && chainInput) || (activeGap && active !== null && !plan.digitCells.has(active)))) {
      if (key === "ArrowLeft" || key === "ArrowRight") {
        if (moveCaret(key === "ArrowLeft" ? "left" : "right", event.shiftKey) || event.shiftKey) { event.preventDefault(); return; }
      } else if (key === "Home" || key === "End") { event.preventDefault(); moveCaret(key === "Home" ? "home" : "end", event.shiftKey); return; }
      else if (key === "Delete") {
        event.preventDefault();
        if (activeGap) { const edit = deleteAt(activeText, activeSel!, 1); if (edit) writeField(active!, edit); }
        else pressTermKey("del");
        return;
      }
    }
    if (activeInterval) {
      const intervalKey = intervalKeyFromKeyboard(key);
      if (intervalKey !== null) { event.preventDefault(); pressTermKey(intervalKey); return; }
    }
    if (activeTerm) {
      const termKey = termKeyFromKeyboard(key, stepTermVars(gaps, activeTerm), !!activeTerm.fraction, activeTerm.gap === "equation", !!activeTerm.powers, stepHasExp, stepHasLn, !("cmd" in activeTerm && activeTerm.cmd));
      // Funktionswörter „sqrt“, „pi“, „sin“, „cos“ (nur mit der passenden Taste im Tastenfeld)
      const field = `${stepKey}:${active}`;
      const word = keyboardWord(typedWord.current.field === field ? typedWord.current.buffer : [], key, termKey !== null && termKey.length === 1, {
        roots: !!activeTerm.roots,
        pi: gaps.some((g) => "gap" in g && g.gap === "term" && !!g.pi),
        trig: gaps.some((g) => "gap" in g && g.gap === "term" && !!g.trig),
      });
      typedWord.current = { field, buffer: word.buffer };
      if (word.done) { event.preventDefault(); pressTermKey(word.done.key, word.done.erase); return; }
      if (termKey !== null) { event.preventDefault(); pressTermKey(termKey); return; }
      if (word.buffer.length) { event.preventDefault(); return; }
    }
    if (activeChain && chainInput) {
      const chainKeySet = chainIsEval(activeChain) ? chainKeys(activeChain) : null;
      const rawKey = termKeyFromKeyboard(key, chainLetters(activeChain), chainKeySet ? chainKeySet.fraction : true, chainInput.field === "line" && !chainIsEval(activeChain), chainKeySet ? chainKeySet.powers : false);
      // Ketten ohne Bruch und Quadrat (nur natürliche Zahlen): „²“ und „^“ gibt es dort nicht
      const termKey = chainKeySet && !chainKeySet.square && (rawKey === "²" || rawKey === "^") && !chainKeySet.powers ? null : rawKey;
      if (termKey !== null) { event.preventDefault(); pressTermKey(termKey); return; }
    }
    if (activeWork) {
      const workKey = termKeyFromKeyboard(key, [], false);
      // Zwischenrechnung: „^“ wie bisher als „²“ (keine Exponenten-Taste)
      if (workKey !== null && workKey !== "back") { event.preventDefault(); setPadHidden(false); pressTermKey(workKey === "^" ? "²" : workKey); return; }
    }
    if (isDigitKey(key) && activeGap) { event.preventDefault(); setPadHidden(false); pressKey(key); return; }
    if ((key === "," || key === ".") && activeGap) { event.preventDefault(); pressKey(","); return; }
    if ((key === "-" || key === "−") && activeGap?.signed) { event.preventDefault(); pressKey("minus"); return; }
    if ((key === "Backspace" || key === "Delete") && activeGap) { event.preventDefault(); pressKey("back"); return; }
    if (key === "Tab" && padGaps.length) { event.preventDefault(); move(event.shiftKey ? -1 : 1); return; }
    if ((key === "ArrowRight" || key === "ArrowLeft") && padGaps.length) { event.preventDefault(); move(key === "ArrowLeft" ? -1 : 1, true); return; }
    if (isDigitKey(key) && !padGaps.length) {
      // Auswahlfragen: Ziffer n wählt Antwort n
      const choice = gaps.findIndex((gap) => "t" in gap && gap.t === "choice");
      const node = gaps[choice] as Extract<Content, { t: "choice" }> | undefined;
      const n = Number(key) - 1;
      if (node && n >= 0 && n < node.options.length) {
        event.preventDefault();
        const input = run.inputs[choice];
        const indices = input.kind === "choice" ? input.indices : [];
        setInput(choice, { kind: "choice", indices: node.multiple ? (indices.includes(n) ? indices.filter((i) => i !== n) : [...indices, n]) : [n] });
      }
    }
  };
  useEffect(() => {
    const listener = (event: KeyboardEvent) => keyHandler.current(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  // Hilfe-Reiter geben den Fokus ab, sobald eine Eingabe läuft: Pfeiltasten gehören dann den Feldern, nicht den Reitern
  useEffect(() => {
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused.getAttribute("role") === "tab" && !focused.closest("dialog")) focused.blur();
  }, [active, run.inputs]);
  // Tipp (kein Wischen, kein Ziehen) neben Eingabefelder, Tastenfeld und Bedienelemente: Tastenfeld schließen
  const outsideRef = useRef<(target: Element) => void>(() => {});
  outsideRef.current = (target) => {
    if (!showPad || padHidden || embed.host.overlay() || askOp) return;
    if (!playerRef.current?.contains(target)) return;
    if (target.closest(PAD_KEEP)) return;
    if (!target.isConnected) return;
    closePad();
  };
  useEffect(() => {
    let down: { x: number; y: number; id: number; t: number } | null = null;
    const onDown = (event: PointerEvent) => { down = event.isPrimary && (event.pointerType !== "mouse" || event.button === 0) ? { x: event.clientX, y: event.clientY, id: event.pointerId, t: Date.now() } : null; };
    const onUp = (event: PointerEvent) => {
      const start = down;
      down = null;
      if (!start || start.id !== event.pointerId) return;
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8 || Date.now() - start.t > 700) return;
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed) return;
      if (event.target instanceof Element) outsideRef.current(event.target);
    };
    const onCancel = () => { down = null; };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointerup", onUp, true);
    document.addEventListener("pointercancel", onCancel, true);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("pointercancel", onCancel, true);
    };
  }, []);
  // Strg/Cmd+V (Hardware-Tastatur): nur, wenn der Schritt Einfügen erlaubt (eigene Felder wie das Größenfeld fügen selbst ein)
  useEffect(() => {
    const listener = (event: ClipboardEvent) => {
      const text = event.clipboardData?.getData("text/plain");
      if (!text || !pasteRef.current || !pasteEnabledRef.current) return;
      if ((event.target as HTMLElement | null)?.closest?.("input, textarea, math-field, [contenteditable=true]")) return;
      event.preventDefault();
      pasteRef.current(text);
    };
    window.addEventListener("paste", listener);
    return () => window.removeEventListener("paste", listener);
  }, []);
  return { keyHandler, typedWord, outsideRef } as const;
}
