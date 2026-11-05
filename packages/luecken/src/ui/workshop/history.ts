// Einfache Rückgängig-/Wiederholen-Historie für die Vorlage im Editor.
// Schnell aufeinanderfolgende Änderungen (Tippen) werden zu einem Schritt zusammengefasst.
import { useCallback, useMemo, useRef, useState } from "react";

interface State<T> { past: T[]; present: T; future: T[] }
const LIMIT = 100;
const MERGE_MS = 900;

export function useHistory<T>(initial: T) {
  const [state, setState] = useState<State<T>>({ past: [], present: initial, future: [] });
  const lastAt = useRef(0);
  /** merge = false erzwingt einen eigenen Schritt (Umschalter, KI, Wiederherstellen) */
  const set = useCallback((next: T, merge = true) => {
    const now = Date.now();
    setState((s) => {
      const joined = merge && now - lastAt.current < MERGE_MS && s.past.length > 0;
      lastAt.current = now;
      return { past: joined ? s.past : [...s.past, s.present].slice(-LIMIT), present: next, future: [] };
    });
  }, []);
  const undo = useCallback(() => { lastAt.current = 0; setState((s) => (s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s)); }, []);
  const redo = useCallback(() => { lastAt.current = 0; setState((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s)); }, []);
  /** neu beginnen (nach dem Laden), ohne Verlauf */
  const reset = useCallback((value: T) => { lastAt.current = 0; setState({ past: [], present: value, future: [] }); }, []);
  const canUndo = state.past.length > 0;
  const canRedo = state.future.length > 0;
  // stabile Rückgabe: Aufrufer können sie in Abhängigkeiten von Effekten und Callbacks verwenden
  return useMemo(() => ({ value: state.present, set, undo, redo, reset, canUndo, canRedo }), [state.present, set, undo, redo, reset, canUndo, canRedo]);
}
