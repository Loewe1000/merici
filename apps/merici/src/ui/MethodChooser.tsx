// Verfahrenswahl beim schriftlichen Rechnen (PLAN „Verfahrenswahl durch das Kind“, methodPrefs.ts):
//   MethodQuestion      – erste Begegnung im Player: „Wie rechnest du schriftlich minus?“ mit zwei Bildkärtchen und
//                         „Weiß ich nicht – nimm das Übliche“ (Escape = Standard). Danach gilt die Wahl sofort.
//   MethodSwitch        – dezent unter der Aufgabe: „Rechenweg: Entbündeln · ändern“
//   MethodSettingsDialog – „Mein Fortschritt“ → „Rechenwege“: alle vier Rechenarten (wie „Tastenfeld & Formeln“)
// Bildkärtchen: feste Beispiele, gerechnet mit den echten Rechenschemata (util-k2b) der jeweiligen Fassung, ohne Lücken.
// Solange eine Fassung noch nicht gebaut ist (gleiches Bild wie die Schlüssel-Fassung), steht ein Platzhalter da.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Check, Route, X } from "lucide-react";
import { CALC_METHODS, CALC_OPS, DEFAULT_METHODS, KEY_METHODS, parseComboKey, type CalcMethod, type CalcOp, type Content, type Task } from "../content";
import { withMethods } from "@schule/luecken/src/content/methods";
import { addSchema, divSchema, mulSchema, subSchema } from "../content/blocks/util-k2b";
import { latticeSchema } from "../content/blocks/util-k2b-lattice";
import { ContentView } from "./content/ContentView";
import { chooseDefaultMethod, METHOD_INFO, methodName, methodOpsOf, OP_TITLE, OP_WORD, setCalcMethod, shownMethod, useMethodPrefs } from "@schule/luecken/src/ui/methodPrefs";
import "./methodchooser.css";

/** festes Beispiel je Rechenart (klein genug fürs Kärtchen, mit Übertrag bzw. Entbündeln) */
const SAMPLE: Record<CalcOp, { text: string; build: () => Content; own?: Readonly<Record<string, () => Content>> }> = {
  add: { text: "47 + 38", build: () => addSchema([47, 38], { carry: "show", result: "show" }) },
  sub: { text: "52 − 17", build: () => subSchema(52, [17], { carry: "show", result: "show" }) },
  // Gittermethode: eigenes Schema (mulSchema bleibt die Anordnung untereinander)
  mul: { text: "36 · 4", build: () => mulSchema(36, 4, { parts: "none", result: "show", carry: "show" }), own: { gitter: () => latticeSchema(36, 4, { cells: "show", result: "show" }) } },
  div: { text: "96 : 4", build: () => divSchema(96, 4, { quotient: "show", lines: "show" }) },
};

function samplePicture(op: CalcOp, method: string): Content | null {
  try {
    return withMethods({ ...KEY_METHODS, [op]: method } as typeof KEY_METHODS, SAMPLE[op].own?.[method] ?? SAMPLE[op].build).value;
  } catch {
    return null;
  }
}

/** Bild des Verfahrens am festen Beispiel; null = noch nicht gebaut (Platzhalter) */
function usePicture(op: CalcOp, method: string): Content | null {
  return useMemo(() => {
    const own = samplePicture(op, method);
    if (!own || method === KEY_METHODS[op]) return own;
    const key = samplePicture(op, KEY_METHODS[op]);
    return key && JSON.stringify(key) === JSON.stringify(own) ? null : own;
  }, [op, method]);
}

export function MethodPicture({ op, method }: { op: CalcOp; method: string }) {
  const picture = usePicture(op, method);
  const boxRef = useRef<HTMLSpanElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  // verkleinert, bis das Bild ins Kärtchen passt (höchstens auf 62 %): breite Schemata (Division) bleiben ganz sichtbar
  useLayoutEffect(() => {
    const box = boxRef.current, inner = innerRef.current;
    if (!box || !inner) return;
    const fit = () => {
      inner.style.zoom = "1";
      const grid = inner.querySelector<HTMLElement>(".ct-column, .ct-lattice") ?? inner;
      const natural = grid.scrollWidth;
      const room = box.clientWidth - 12;
      inner.style.zoom = String(natural > 0 ? Math.min(0.62, room / natural) : 0.62);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, [picture]);
  return (
    <span className="mc-picture" aria-hidden="true" ref={boxRef}>
      {picture ? <span className="mc-picture-inner" ref={innerRef}><ContentView content={[picture]} /></span> : <span className="mc-placeholder">{SAMPLE[op].text}<small>Bild folgt</small></span>}
    </span>
  );
}

/** zwei Kärtchen als Auswahl (radiogroup; Pfeiltasten wechseln, Fokus auf der gewählten bzw. ersten Option) */
export function MethodOptions<O extends CalcOp>({ op, value, onPick, autoFocus = false, label }: {
  op: O;
  /** gewähltes Verfahren; null = noch keins (erste Frage) */
  value: CalcMethod<O> | null;
  onPick: (method: CalcMethod<O>) => void;
  autoFocus?: boolean;
  label: string;
}) {
  const methods = CALC_METHODS[op] as readonly CalcMethod<O>[];
  // Reihenfolge: der Standard zuerst
  const ordered = useMemo(() => [...methods].sort((a, b) => Number(b === DEFAULT_METHODS[op]) - Number(a === DEFAULT_METHODS[op])), [methods, op]);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusIndex = Math.max(0, value === null ? 0 : ordered.indexOf(value));
  useEffect(() => { if (autoFocus) refs.current[focusIndex]?.focus({ preventScroll: true }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFocus]);
  const onKey = (event: ReactKeyboardEvent, index: number) => {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + ordered.length) % ordered.length;
    refs.current[next]?.focus();
  };
  return (
    <div className={"mc-options op-" + op} role="radiogroup" aria-label={label}>
      {ordered.map((method, index) => {
        const info = (METHOD_INFO[op] as Record<string, { name: string; text: string }>)[method];
        const checked = value === method;
        return (
          <button
            key={method}
            ref={(element) => { refs.current[index] = element; }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={`${info.name}: ${info.text}`}
            tabIndex={index === focusIndex ? 0 : -1}
            className="mc-opt"
            data-keep-enter
            onClick={() => onPick(method)}
            onKeyDown={(event) => onKey(event, index)}
          >
            <MethodPicture op={op} method={method} />
            <strong>{info.name}{checked && <Check className="mc-check" size={20} strokeWidth={2.6} aria-hidden="true" />}</strong>
            <span className="mc-text">{info.text}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Erste Begegnung (Player, vor der Aufgabe): Karte über der Aufgabe. Wahl = sofort gespeichert; „Weiß ich nicht“ und
 * Escape speichern den Standard (gilt als gefragt). onDone nach der Wahl (die Aufgabe stellt sich dann sofort um).
 */
export function MethodQuestion({ op, onDone }: { op: CalcOp; onDone?: () => void }) {
  const pick = (method: string) => { setCalcMethod(op, method as CalcMethod); onDone?.(); };
  const fallback = () => { chooseDefaultMethod(op); onDone?.(); };
  return (
    <div className="round-cards mc-question" role="dialog" aria-modal="true" aria-labelledby="mc-question-title" onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); fallback(); } }}>
      <div className="round-card mc-card">
        <h1 id="mc-question-title" className="round-card-head mc-head">Wie rechnest du schriftlich {OP_WORD[op]}?</h1>
        <p className="mc-lead">Nimm den Weg, den du im Unterricht gelernt hast. Du kannst ihn später ändern.</p>
        <MethodOptions op={op} value={null} onPick={pick} autoFocus label={`Wie rechnest du schriftlich ${OP_WORD[op]}?`} />
        <button type="button" className="link-button mc-default" data-keep-enter onClick={fallback}>Weiß ich nicht, nimm das Übliche</button>
      </div>
    </div>
  );
}

/** Dialog „Rechenwege“: alle (bzw. die genannten) Rechenarten, Wahl gilt sofort */
export function MethodSettingsDialog({ ops = CALC_OPS, note, onClose }: { ops?: readonly CalcOp[]; /** Zeile unter der Überschrift (z. B. „gilt ab der nächsten Aufgabe“) */ note?: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const prefs = useMethodPrefs();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    dialog?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus({ preventScroll: true });
    return () => { if (dialog?.open) dialog.close(); };
  }, []);
  const single = ops.length === 1;
  return (
    <dialog ref={ref} className="padset-dialog mc-dialog" aria-labelledby="mc-dialog-title" onCancel={(event) => { event.preventDefault(); onClose(); }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="padset">
        <div className="padset-head">
          <div>
            <h2 id="mc-dialog-title">{single ? `Schriftlich ${OP_WORD[ops[0]]} rechnen` : "Rechenwege"}</h2>
            <p>{note ?? "So rechnest du schriftlich. Die Aufgaben zeigen dann diesen Weg."}</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Schließen"><X size={22} aria-hidden="true" /></button>
        </div>
        {ops.map((op) => (
          <section key={op} className="mc-section">
            {!single && <h3 className="padset-sub">{OP_TITLE[op]}</h3>}
            <MethodOptions op={op} value={shownMethod(prefs, op)} onPick={(method) => setCalcMethod(op, method as CalcMethod)} label={`Wie rechnest du schriftlich ${OP_WORD[op]}?`} />
          </section>
        ))}
        <div className="padset-actions"><button type="button" className="button primary" onClick={onClose}>Fertig</button></div>
      </div>
    </dialog>
  );
}

/**
 * Dezente Zeile unter der Aufgabe: „Rechenweg: Entbündeln · ändern“. locked = in der Aufgabe steht schon etwas – dann gilt
 * eine Änderung erst ab der nächsten Aufgabe (der Player stellt nur ohne Eingaben sofort um).
 */
export function MethodSwitch({ task, locked = false }: { task: Pick<Task, "alt" | "verfahren">; locked?: boolean }) {
  const prefs = useMethodPrefs();
  const ops = useMemo(() => methodOpsOf(task), [task]);
  const [open, setOpen] = useState(false);
  if (!ops.length) return null;
  // genannt wird der Weg, den die Aufgabe gerade zeigt; weicht die Wahl davon ab (Eingaben schon da), steht der neue dahinter
  const shown = task.verfahren ? parseComboKey(task.verfahren) : {};
  const nowName = (op: CalcOp) => methodName(op, (shown as Record<string, string>)[op] ?? shownMethod(prefs, op));
  const names = ops.map(nowName).join(", ");
  const pending = ops.filter((op) => (shown as Record<string, string>)[op] !== undefined && shownMethod(prefs, op) !== (shown as Record<string, string>)[op]);
  return (
    <p className="mc-switch small-print">
      <Route size={15} aria-hidden="true" />
      <span>Rechenweg: {names}</span>
      <span aria-hidden="true">·</span>
      <button type="button" className="link-button" data-keep-enter onClick={() => setOpen(true)} aria-label={`Rechenweg ändern (jetzt: ${names})`}>ändern</button>
      {pending.length > 0 && <span className="mc-later" role="status">ab der nächsten Aufgabe: {pending.map((op) => methodName(op, shownMethod(prefs, op))).join(", ")}</span>}
      {open && <MethodSettingsDialog ops={ops} note={locked ? "Du hast hier schon etwas eingetragen. Der neue Weg gilt ab der nächsten Aufgabe." : undefined} onClose={() => setOpen(false)} />}
    </p>
  );
}
