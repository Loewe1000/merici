// Auswahlfeld statt nativem select: sieht aus wie der Rest der App (grün, abgerundet), zeigt Optionen mit Formeln (RichText/MathML),
// Gruppen-Überschriften und gesperrte Einträge. Bedienung wie ein natives Auswahlfeld (WAI-ARIA „select-only combobox“):
// der Fokus bleibt auf dem Knopf, die Liste zeigt die aktive Option per aria-activedescendant.
//   zu:   ↓/↑/Alt+↓/Leertaste (und Enter, außer enterOpens=false) öffnen, Buchstaben öffnen und springen, Pos1/Ende
//   offen: ↑/↓, Bild↑/↓, Pos1/Ende, Buchstaben (Type-ahead), Enter/Leertaste wählen, Esc und Tab schließen ohne Änderung
// Die Liste liegt per Portal an document.body (bzw. im offenen <dialog>), passt immer in den Bildschirm (klappt am unteren
// Rand nach oben, scrollt) und schließt bei Tippen daneben, beim Wegscrollen des Knopfs und wenn ein anderes Menü aufgeht.
import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { POP_OPEN } from "./layout";

export type SelectValue = string | number;

export interface SelectOption<V extends SelectValue = string> {
  value: V;
  /** Anzeige in der Liste (Text oder z. B. <RichText …/>) */
  label: ReactNode;
  /** Klartext für Tippen-zum-Springen und Screenreader, wenn label kein Text ist */
  text?: string;
  /** Anzeige im Knopf, wenn sie kürzer sein soll als in der Liste */
  short?: ReactNode;
  /** rechts in der Zeile, gedämpft (z. B. Anzahl) */
  hint?: ReactNode;
  disabled?: boolean;
  /** Gruppen-Überschrift; aufeinanderfolgende Optionen mit gleicher Gruppe stehen darunter */
  group?: string;
}

export interface SelectProps<V extends SelectValue> {
  value: V | null | undefined;
  onChange: (value: V) => void;
  options: readonly SelectOption<V>[];
  /** Text im Knopf, solange nichts gewählt ist */
  placeholder?: ReactNode;
  disabled?: boolean;
  /** Name für Screenreader (sonst über ein umschließendes <label> bzw. aria-labelledby) */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-invalid"?: boolean;
  id?: string;
  /** md = Formularfeld (48 px), sm = kompakt für Filter und Tabellenköpfe (44 px), gap = Auswahl-Lücke in Aufgaben */
  size?: "md" | "sm" | "gap";
  /** volle Breite */
  wide?: boolean;
  /** Symbol links im Knopf */
  icon?: ReactNode;
  /** grün hinterlegt (z. B. Filter gesetzt) */
  highlight?: boolean;
  className?: string;
  /** Hinweis in der leeren Liste (keine Optionen) */
  emptyText?: string;
  /** Enter auf dem geschlossenen Feld öffnet (Standard); false: Enter bleibt beim Umfeld (Aufgaben-Player: Enter = Prüfen) */
  enterOpens?: boolean;
}

const plain = (option: SelectOption<SelectValue>) => (option.text ?? (typeof option.label === "string" || typeof option.label === "number" ? String(option.label) : String(option.value)));
const fold = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("de-DE").trim();

export function Select<V extends SelectValue>({
  value, onChange, options, placeholder, disabled = false, id, size = "md", wide = false, icon, highlight = false, className = "",
  enterOpens = true, emptyText = "Keine Einträge", ...aria
}: SelectProps<V>) {
  const [open, setOpen] = useState(false);
  const [active, setActiveState] = useState(-1);
  // aktuelle aktive Option auch für schnell aufeinanderfolgende Tasten (vor dem nächsten Rendern)
  const activeRef = useRef(-1);
  const setActive = (index: number) => { activeRef.current = index; setActiveState(index); };
  const [host, setHost] = useState<HTMLElement | null>(null);
  const wrap = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const token = useRef(Symbol("select"));
  const typed = useRef<{ text: string; at: number }>({ text: "", at: 0 });
  const baseId = useId();
  const listId = baseId + "-list";
  const optionId = (index: number) => `${baseId}-o${index}`;

  const selected = value === null || value === undefined ? -1 : options.findIndex((option) => option.value === value);
  const enabled = (index: number) => index >= 0 && index < options.length && !options[index].disabled;
  const firstEnabled = () => options.findIndex((option) => !option.disabled);
  const lastEnabled = () => { for (let i = options.length - 1; i >= 0; i--) if (!options[i].disabled) return i; return -1; };
  /** nächste wählbare Option ab from in Richtung step (bleibt am Rand stehen) */
  const stepFrom = (from: number, step: number) => {
    let index = from;
    let found = from;
    for (let n = 0; n < Math.abs(step); n++) {
      let next = index + Math.sign(step);
      while (next >= 0 && next < options.length && options[next].disabled) next += Math.sign(step);
      if (next < 0 || next >= options.length) break;
      index = next;
      found = next;
    }
    return found;
  };

  const show = (at?: number) => {
    if (disabled) return;
    setActive(at ?? (enabled(selected) ? selected : firstEnabled()));
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    // preventScroll: der Fokus zurück auf den Knopf darf die Seite nie verschieben (Handy: sonst springt die Ansicht beim nächsten Tipp)
    if (refocus) button.current?.focus({ preventScroll: true });
  };
  const choose = (index: number) => {
    if (!enabled(index)) return;
    close();
    if (index !== selected) onChange(options[index].value);
  };

  /** Tippen-zum-Springen: Anfangsbuchstaben; derselbe Buchstabe mehrmals springt weiter */
  const typeAhead = (key: string, from: number) => {
    const now = Date.now();
    const text = now - typed.current.at > 700 ? key : typed.current.text + key;
    typed.current = { text, at: now };
    const needle = fold(text);
    const repeat = needle.length > 1 && [...needle].every((char) => char === needle[0]);
    const search = repeat ? needle[0] : needle;
    const start = repeat || needle.length === 1 ? from + 1 : from;
    for (let n = 0; n < options.length; n++) {
      const index = (Math.max(0, start) + n) % options.length;
      if (enabled(index) && fold(plain(options[index] as SelectOption<SelectValue>)).startsWith(search)) return index;
    }
    return -1;
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const key = event.key;
    if (event.metaKey || event.ctrlKey) return;
    // Tasten am Auswahlfeld gehören dem Feld (der Aufgaben-Player soll sie nicht als Eingabe deuten) – außer Enter bei enterOpens=false
    if (!open) {
      if (key === "Tab" || key === "Escape") { event.stopPropagation(); return; }
      if (key === "Enter" && !enterOpens) { event.preventDefault(); return; }
      if (key === "ArrowDown" || key === "ArrowUp" || key === " " || key === "Enter") { event.preventDefault(); event.stopPropagation(); show(); return; }
      if (key === "Home" || key === "End") { event.preventDefault(); event.stopPropagation(); show(key === "Home" ? firstEnabled() : lastEnabled()); return; }
      if (key.length === 1 && !event.altKey) {
        event.preventDefault(); event.stopPropagation();
        const hit = typeAhead(key, selected);
        show(hit >= 0 ? hit : undefined);
      }
      return;
    }
    event.stopPropagation();
    switch (key) {
      case "ArrowDown": event.preventDefault(); if (event.altKey) choose(activeRef.current); else setActive(stepFrom(activeRef.current, 1)); return;
      case "ArrowUp": event.preventDefault(); if (event.altKey) choose(activeRef.current); else setActive(stepFrom(activeRef.current, -1)); return;
      case "PageDown": event.preventDefault(); setActive(stepFrom(activeRef.current, 10)); return;
      case "PageUp": event.preventDefault(); setActive(stepFrom(activeRef.current, -10)); return;
      case "Home": event.preventDefault(); setActive(firstEnabled()); return;
      case "End": event.preventDefault(); setActive(lastEnabled()); return;
      case "Enter": event.preventDefault(); choose(activeRef.current); return;
      // Esc schließt nur die Liste (nicht den Dialog drumherum)
      case "Escape": event.preventDefault(); close(); return;
      case "Tab": close(false); return;
      case " ":
        event.preventDefault();
        if (Date.now() - typed.current.at < 700 && typed.current.text) { const hit = typeAhead(" ", activeRef.current); if (hit >= 0) setActive(hit); }
        else choose(activeRef.current);
        return;
      default:
        if (key.length === 1 && !event.altKey) { event.preventDefault(); const hit = typeAhead(key, activeRef.current); if (hit >= 0) setActive(hit); }
    }
  };

  // immer nur ein Menü offen; Tippen daneben schließt
  useEffect(() => {
    if (!open) return;
    window.dispatchEvent(new CustomEvent(POP_OPEN, { detail: token.current }));
    const onOther = (event: Event) => { if ((event as CustomEvent).detail !== token.current) setOpen(false); };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && (wrap.current?.contains(target) || list.current?.contains(target))) return;
      setOpen(false);
    };
    window.addEventListener(POP_OPEN, onOther);
    document.addEventListener("pointerdown", onDown);
    return () => { window.removeEventListener(POP_OPEN, onOther); document.removeEventListener("pointerdown", onDown); };
  }, [open]);

  // Ort der Liste: unter dem Knopf, mindestens so breit; zu wenig Platz unten → darüber; nie über den Rand
  const place = useCallback(() => {
    const anchor = button.current;
    const box = list.current;
    if (!anchor || !box) return;
    const rect = anchor.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    // sichtbare Höhe (ohne eingeblendete Leisten/Tastatur)
    const vh = Math.min(window.innerHeight, document.documentElement.clientHeight || Infinity, window.visualViewport?.height ?? Infinity);
    if (rect.bottom < 0 || rect.top > vh) { setOpen(false); return; }
    const gap = 4;
    const margin = 8;
    box.style.maxHeight = "";
    box.style.minWidth = `${Math.min(Math.round(rect.width), vw - 2 * margin)}px`;
    box.style.maxWidth = `${Math.min(440, vw - 2 * margin)}px`;
    const width = box.offsetWidth;
    const left = Math.max(margin, Math.min(rect.left, vw - width - margin));
    const below = vh - rect.bottom - gap - margin;
    const above = rect.top - gap - margin;
    const height = Math.min(box.scrollHeight + 2, 360);
    let top: number;
    // lieber unten (dort erwartet man die Liste); nach oben nur, wenn unten wirklich wenig Platz ist
    if (height <= below || below >= Math.min(height, 240) || below >= above) {
      top = rect.bottom + gap;
      box.style.maxHeight = `${Math.max(132, Math.min(360, below))}px`;
    } else {
      const room = Math.min(360, above);
      top = Math.max(margin, rect.top - gap - Math.min(height, room));
      box.style.maxHeight = `${room}px`;
    }
    box.style.left = `${Math.round(left)}px`;
    box.style.top = `${Math.round(top)}px`;
  }, []);
  // vor dem Zeichnen: die Liste steht im selben Bild wie der geöffnete Knopf (sonst träfe ein schneller Tipp kurz das Darunterliegende)
  useLayoutEffect(() => {
    if (!open) { setHost(null); return; }
    // im offenen modalen Dialog bleiben (sonst läge die Liste unter der obersten Ebene)
    setHost((wrap.current?.closest("dialog[open]") as HTMLElement | null) ?? document.body);
  }, [open]);
  useLayoutEffect(() => {
    if (!open || !host) return;
    place();
    const onMove = (event: Event) => { if (event.target !== list.current) place(); };
    const onResize = () => place();
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onResize);
    window.visualViewport?.addEventListener("resize", onResize);
    return () => { window.removeEventListener("scroll", onMove, true); window.removeEventListener("resize", onResize); window.visualViewport?.removeEventListener("resize", onResize); };
  }, [open, host, place]);
  // aktive Option sichtbar halten
  useLayoutEffect(() => {
    if (!open || !host || active < 0) return;
    const box = list.current;
    const item = box?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    if (!box || !item) return;
    const top = item.offsetTop;
    const bottom = top + item.offsetHeight;
    if (top < box.scrollTop + 4) box.scrollTop = top - 4;
    else if (bottom > box.scrollTop + box.clientHeight - 4) box.scrollTop = bottom - box.clientHeight + 4;
  }, [open, host, active]);
  // gesperrt oder Optionen weg → zu
  useEffect(() => { if (disabled && open) setOpen(false); }, [disabled, open]);

  const current = selected >= 0 ? options[selected] : null;
  // aufeinanderfolgende Optionen derselben Gruppe zusammen (role="group" mit Überschrift)
  const segments: { group?: string; indices: number[] }[] = [];
  options.forEach((option, index) => {
    const last = segments[segments.length - 1];
    if (last && last.group === option.group) last.indices.push(index);
    else segments.push({ group: option.group, indices: [index] });
  });
  const cls = ["mm-select", "size-" + size, wide ? "wide" : "", highlight ? "highlight" : "", className].filter(Boolean).join(" ");

  return (
    <span className={cls} ref={wrap}>
      <button
        ref={button}
        id={id}
        type="button"
        className="mm-select-button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        aria-label={aria["aria-label"]}
        aria-labelledby={aria["aria-labelledby"]}
        aria-invalid={aria["aria-invalid"] || undefined}
        disabled={disabled}
        onClick={() => (open ? close() : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      >
        {icon && <span className="mm-select-icon" aria-hidden="true">{icon}</span>}
        <span className={"mm-select-value" + (current ? "" : " placeholder")}>{current ? current.short ?? current.label : placeholder ?? " "}</span>
        <ChevronDown size={18} aria-hidden="true" className="mm-select-chev" />
      </button>
      {open && host && createPortal(
        <div
          ref={list}
          id={listId}
          className={"mm-select-list size-" + size}
          role="listbox"
          aria-label={aria["aria-label"]}
          aria-labelledby={aria["aria-label"] ? undefined : aria["aria-labelledby"] ?? id}
          tabIndex={-1}
          // Fokus bleibt auf dem Knopf (sonst schlösse sein blur die Liste vor dem Klick)
          onMouseDown={(event) => event.preventDefault()}
        >
          {!options.length && <div className="mm-select-empty" role="presentation">{emptyText}</div>}
          {segments.map((segment) => {
            const items = segment.indices.map((index) => {
              const option = options[index];
              const on = index === selected;
              return (
                <div
                  key={index}
                  id={optionId(index)}
                  data-index={index}
                  role="option"
                  aria-selected={on}
                  aria-disabled={option.disabled || undefined}
                  className={"mm-select-option" + (on ? " selected" : "") + (index === active ? " active" : "") + (option.disabled ? " disabled" : "")}
                  onPointerMove={() => { if (!option.disabled && index !== active) setActive(index); }}
                  onClick={() => choose(index)}
                >
                  <span className="mm-select-check" aria-hidden="true">{on && <Check size={18} strokeWidth={2.5} />}</span>
                  <span className="mm-select-label">{option.label}</span>
                  {option.hint !== undefined && option.hint !== null && <span className="mm-select-hint">{option.hint}</span>}
                </div>
              );
            });
            if (!segment.group) return <Fragment key={segment.indices[0]}>{items}</Fragment>;
            const headId = `${baseId}-g${segment.indices[0]}`;
            return (
              <div key={segment.indices[0]} role="group" aria-labelledby={headId} className="mm-select-group">
                <div id={headId} className="mm-select-group-title" role="presentation">{segment.group}</div>
                {items}
              </div>
            );
          })}
        </div>,
        host,
      )}
    </span>
  );
}
