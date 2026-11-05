// Kleine Formular-Bausteine des Editors: Zeile mit Beschriftung, Schalter, Symbolknopf, Löschknopf,
// Aufklapp-Fenster, Menüknopf, Ausdrucksfeld (mit Variablen-Vorschlägen, Prüfung und Beispielwert).
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { ChevronDown, ChevronUp, Copy, Plus, Trash2, X } from "lucide-react";
import { evaluate } from "../../../content/workshop/expr";
import { exprProblem, filledText, nameLabel, parseValue, showValue, textProblem, useEd, valueText } from "./util";

export function IconBtn({ icon, label, onClick, disabled, danger, small }: { icon: ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean; small?: boolean }) {
  return (
    <button type="button" className={"wv-icon" + (danger ? " danger" : "") + (small ? " small" : "")} title={label} aria-label={label} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>
      {icon}
    </button>
  );
}
export const UpBtn = (p: { onClick: () => void; disabled?: boolean; label?: string }) => <IconBtn icon={<ChevronUp size={16} aria-hidden="true" />} label={p.label ?? "Nach oben"} onClick={p.onClick} disabled={p.disabled} />;
export const DownBtn = (p: { onClick: () => void; disabled?: boolean; label?: string }) => <IconBtn icon={<ChevronDown size={16} aria-hidden="true" />} label={p.label ?? "Nach unten"} onClick={p.onClick} disabled={p.disabled} />;
export const CopyBtn = (p: { onClick: () => void; label?: string }) => <IconBtn icon={<Copy size={16} aria-hidden="true" />} label={p.label ?? "Duplizieren"} onClick={p.onClick} />;

/** Löschen ohne Rückfrage (rückgängig machen geht im Editor) */
export function DeleteBtn({ onDelete, label = "Löschen", text, disabled }: { onDelete: () => void; label?: string; text?: string; disabled?: boolean }) {
  if (text !== undefined) return <button type="button" className="wv-btn" disabled={disabled} onClick={onDelete}>{text}</button>;
  return (
    <button type="button" className="wv-icon danger" title={label} aria-label={label} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onDelete}>
      <Trash2 size={16} aria-hidden="true" />
    </button>
  );
}

export function Btn({ children, onClick, disabled, primary, icon }: { children: ReactNode; onClick: () => void; disabled?: boolean; primary?: boolean; icon?: boolean }) {
  return <button type="button" className={"wv-btn" + (primary ? " primary" : "")} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>{icon && <Plus size={15} aria-hidden="true" />}{children}</button>;
}

export function Toggle({ checked, onChange, label, disabled, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; hint?: string }) {
  return (
    <label className={"wv-toggle" + (disabled ? " disabled" : "")} title={hint}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

/** Beschriftete Zeile */
export function Row({ label, hint, children, stack }: { label: string; hint?: string; children: ReactNode; stack?: boolean }) {
  const id = useId();
  return (
    <div className={"wv-row" + (stack ? " stack" : "")} role="group" aria-labelledby={id}>
      <span className="wv-row-label" id={id}>{label}{hint && <small>{hint}</small>}</span>
      <div className="wv-row-body">{children}</div>
    </div>
  );
}

/** Einfaches Textfeld (ohne Platzhalter-Chips) */
export function TextField({ value, onChange, placeholder, mono, disabled, label, width }: { value: string; onChange: (v: string) => void; placeholder?: string; mono?: boolean; disabled?: boolean; label: string; width?: number }) {
  return <input className={"wv-input" + (mono ? " mono" : "")} style={width ? { width } : undefined} value={value} placeholder={placeholder} disabled={disabled} aria-label={label} onChange={(e) => onChange(e.target.value)} />;
}

/**
 * Aufklapp-Fenster unter dem Anker. Der Fokus springt hinein und kehrt beim Schließen zum Anker zurück; Esc (auch ohne Fokus
 * im Fenster), „Schließen“ und ein Klick daneben schließen es (Auswahllisten darin zählen als innen). Es ist immer nur eines offen.
 */
export function Popover({ onClose, children, title, width = 420, opener }: { onClose: () => void; children: ReactNode; title?: string; width?: number; opener?: RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const place = () => {
      // frisch ausrichten: Werte der letzten Platzierung (Fenstergröße/Drehen) zuerst zurücksetzen
      el.style.left = ""; el.style.top = ""; el.style.bottom = ""; el.style.maxHeight = ""; el.style.position = "";
      // in einem seitlich scrollenden Raster (Vierfeldertafel) würde das Fenster abgeschnitten: dann frei über der Seite (fixed)
      const clip = el.closest(".wv-ff-scroll");
      const anchorBox = el.parentElement?.getBoundingClientRect();
      if (clip && anchorBox && window.innerWidth > 700) {
        el.style.position = "fixed";
        const w = el.offsetWidth, h = Math.min(el.scrollHeight, 540);
        const below = window.innerHeight - anchorBox.bottom - 12;
        const up = h > below && anchorBox.top > below;
        el.style.left = `${Math.max(12, Math.min(anchorBox.left, window.innerWidth - 12 - w))}px`;
        el.style.maxHeight = `${Math.max(220, Math.min(540, (up ? anchorBox.top : below) - 8))}px`;
        if (up) { el.style.top = "auto"; el.style.bottom = `${window.innerHeight - anchorBox.top + 4}px`; } else el.style.top = `${anchorBox.bottom + 4}px`;
        return;
      }
      const rect = el.getBoundingClientRect();
      const over = rect.right - (window.innerWidth - 12);
      if (over > 0) el.style.left = `${Math.max(-rect.left + 12, -over)}px`;
      // Desktop: ragt das Fenster unten über den Bildschirm, klappt es nach oben (wo mehr Platz ist); Höhe immer an den Platz angepasst
      if (window.innerWidth > 700) {
        const anchor = el.parentElement?.getBoundingClientRect();
        if (anchor) {
          const below = window.innerHeight - anchor.bottom - 16;
          const above = anchor.top - 16;
          const up = rect.height > below && above > below;
          if (up) { el.style.top = "auto"; el.style.bottom = "calc(100% + 4px)"; }
          el.style.maxHeight = `${Math.max(220, Math.min(540, up ? above : below))}px`;
        }
      }
    };
    place();
    window.addEventListener("resize", place);
    // fixed-Platzierung folgt dem Anker beim Scrollen
    const follow = (e: Event) => { if (el.closest(".wv-ff-scroll") && !el.contains(e.target as Node)) place(); };
    window.addEventListener("scroll", follow, true);
    return () => { window.removeEventListener("resize", place); window.removeEventListener("scroll", follow, true); };
  }, []);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const back = document.activeElement as HTMLElement | null;
    el.querySelector<HTMLElement>(".wv-pop-body input, .wv-pop-body textarea, .wv-pop-body button, .wv-pop-body [tabindex]")?.focus({ preventScroll: true });
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); closeRef.current(); } };
    const down = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target || el.contains(target) || el.parentElement?.contains(target) || target.closest?.('[role="listbox"]')) return;
      closeRef.current();
    };
    const other = (e: Event) => { if ((e as CustomEvent<string>).detail !== id) closeRef.current(); };
    const frame = () => closeRef.current();
    document.addEventListener("keydown", key);
    document.addEventListener("mousedown", down);
    // der Rahmen (Speichern/Einreichen) schließt alle offenen Fenster
    document.addEventListener("ws-close-panels", frame);
    window.addEventListener("wv-popover", other);
    window.dispatchEvent(new CustomEvent("wv-popover", { detail: id }));
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("mousedown", down);
      document.removeEventListener("ws-close-panels", frame);
      window.removeEventListener("wv-popover", other);
      const target = opener?.current ?? back;
      if (target && target.isConnected && (document.activeElement === document.body || el.contains(document.activeElement))) target.focus({ preventScroll: true });
    };
  }, [id, opener]);
  return (
    <div className="wv-pop" ref={ref} tabIndex={-1} style={{ width: `min(${width}px, calc(100vw - 24px))` }} role="dialog" aria-label={title}>
      <div className="wv-pop-head"><strong>{title}</strong><IconBtn icon={<X size={16} aria-hidden="true" />} label="Schließen" onClick={onClose} /></div>
      <div className="wv-pop-body">{children}</div>
    </div>
  );
}

/** Knopf mit kleiner Auswahlliste (schlichte Knopfliste: Pfeiltasten wechseln, Esc schließt und gibt den Fokus zurück) */
export function MenuButton({ label, items, icon = true }: { label: string; items: { key: string; label: string; hint?: string; onPick: () => void }[]; icon?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  // In einem seitlich scrollenden Raster (Vierfeldertafel) würde die Liste abgeschnitten: dann wie das Popover frei über der Seite (fixed)
  useLayoutEffect(() => {
    const el = list.current, anchor = box.current;
    if (!open || !el || !anchor || !anchor.closest(".wv-ff-scroll")) return;
    const place = () => {
      const r = anchor.getBoundingClientRect();
      const w = el.offsetWidth, h = el.offsetHeight;
      const up = h > window.innerHeight - r.bottom - 12 && r.top > window.innerHeight - r.bottom;
      el.style.position = "fixed";
      el.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - 8 - w))}px`;
      el.style.maxHeight = `${Math.max(160, (up ? r.top : window.innerHeight - r.bottom) - 16)}px`;
      el.style.overflowY = "auto";
      if (up) { el.style.top = "auto"; el.style.bottom = `${window.innerHeight - r.top + 4}px`; } else { el.style.bottom = "auto"; el.style.top = `${r.bottom + 4}px`; }
    };
    place();
    const close = (e: Event) => { if (!el.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", close, true);
    return () => { window.removeEventListener("resize", place); window.removeEventListener("scroll", close, true); };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", away);
    box.current?.querySelector<HTMLElement>(".wv-menu-list button")?.focus({ preventScroll: true });
    return () => document.removeEventListener("mousedown", away);
  }, [open]);
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); trigger.current?.focus(); return; }
    if (!open || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    const buttons = [...(box.current?.querySelectorAll<HTMLElement>(".wv-menu-list button") ?? [])];
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    buttons[(at + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length]?.focus();
  };
  return (
    <span className="wv-menu" ref={box} onKeyDown={keys}>
      <button type="button" ref={trigger} className="wv-btn" aria-expanded={open} onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(!open)}>
        {icon && <Plus size={15} aria-hidden="true" />}{label}<ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="wv-menu-list" ref={list}>
          {items.map((item) => (
            // onMouseDown: Fokus nicht wegnehmen – Safari fokussiert Knöpfe beim Klick nicht, das Textfeld verlöre den Fokus und
            // schlösse Werkzeuge samt Menü, bevor der Klick ankommt („Wert einfügen“ fügte dort nichts ein)
            <button key={item.key} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setOpen(false); trigger.current?.focus(); item.onPick(); }}>
              {item.label}{item.hint && <small>{item.hint}</small>}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}

/**
 * Feld für einen Wert oder Ausdruck.
 *  - mode "value": ein Wert mit Platzhaltern, z. B. „{{W}}“ oder „12“ (reine Zahlen werden als Zahl gespeichert, wenn `number`)
 *  - mode "raw": ein blanker Ausdruck, z. B. für Bedingungen („a != b“) und Variablen („randint(2, 9)“)
 */
export function ExprField({ value, onChange, mode = "value", number, placeholder, label, mono, noSuggest, noPreview, area, required, reserve }: {
  value: unknown; onChange: (v: string | number) => void; mode?: "value" | "raw"; number?: boolean; placeholder?: string; label: string; mono?: boolean; noSuggest?: boolean; noPreview?: boolean; area?: boolean; required?: string;
  /** Platz für die Variablen-Vorschläge immer freihalten (die Zeile springt sonst beim Hinein- und Hinausklicken) */
  reserve?: boolean;
}) {
  const ed = useEd();
  const input = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [focus, setFocus] = useState(false);
  const text = valueText(value);
  const { problem, preview } = useMemo(() => {
    const issue = mode === "raw" ? (text.trim() ? exprProblem(text, ed.env, ed.names) : null) : textProblem(text, ed.env, ed.names);
    let shown: string | null = null;
    if (!noPreview && ed.env && text.trim() && !issue) {
      if (mode === "raw") { try { shown = showValue(evaluate(text, ed.env, () => 0.5)); } catch { shown = null; } }
      else if (text.includes("{{")) shown = filledText(text, ed.env);
    }
    return { problem: issue ?? (required && !text.trim() ? required : null), preview: shown };
  }, [text, mode, noPreview, required, ed.env, ed.names]);
  const commit = (next: string) => onChange(number && mode === "value" ? parseValue(next) : next);
  const insert = (name: string) => {
    const el = input.current; const token = mode === "raw" ? name : `{{${name}}}`;
    if (!el) return commit(text + token);
    let a = el.selectionStart ?? text.length;
    const b = el.selectionEnd ?? a;
    // steht direkt vor dem Cursor eine Zahl oder Variable (ohne Rechenzeichen dazwischen), wird sie ersetzt statt angehängt („8nenner“ vermeiden)
    if (mode === "raw" && a === b) { const run = /[\p{L}\p{N}_.,]+$/u.exec(text.slice(0, a)); if (run) a -= run[0].length; }
    // Zahlenfeld (Wert mit Platzhaltern): „2{{z}}“ + Wert ergäbe „2{{z}}{{level}}“ (aneinandergehängte Ziffern) – stattdessen eine Zahl
    // ersetzen bzw. mit dem vorigen Platzhalter zu einer Rechnung verbinden („{{z * level}}“)
    if (mode === "value" && number && a === b) {
      const before = text.slice(0, a);
      const prev = /\{\{([^{}]+)\}\}$/.exec(before);
      if (prev) {
        const merged = before.slice(0, prev.index) + `{{${prev[1].trim()} * ${name}}}`;
        commit(merged + text.slice(b));
        requestAnimationFrame(() => { el.focus(); el.setSelectionRange(merged.length, merged.length); });
        return;
      }
      const run = /[\d.,]+$/.exec(before);
      if (run) a -= run[0].length;
    }
    commit(text.slice(0, a) + token + text.slice(b));
    requestAnimationFrame(() => { el.focus(); const at = a + token.length; el.setSelectionRange(at, at); });
  };
  const names = ed.names.filter((n) => n !== "i");
  const Tag = area ? "textarea" : "input";
  return (
    <div className="wv-expr" onFocus={() => setFocus(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(false); }}>
      <Tag
        ref={input as never}
        className={"wv-input" + (mono || mode === "raw" ? " mono" : "") + (problem ? " bad" : "")}
        value={text}
        placeholder={placeholder}
        aria-label={label}
        aria-invalid={!!problem}
        {...(area ? { rows: 2 } : {})}
        onChange={(e) => commit(e.target.value)}
      />
      {problem && <span className="wv-err" role="alert">{problem}</span>}
      {!problem && preview !== null && <span className="wv-preview">Beispiel: <strong>{preview}</strong></span>}
      {(focus || reserve) && !noSuggest && names.length > 0 && (
        <span className="wv-suggest" aria-label="Variablen einsetzen" {...(!focus ? { "aria-hidden": true, style: { visibility: "hidden" as const } } : {})}>
          {names.map((name) => <button key={name} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(name)} title={name === "level" ? "Stufe der Aufgabe (1 bis 3)" + (ed.env?.has(name) ? `, Beispiel: ${showValue(ed.env.get(name)!)}` : "") : ed.env?.has(name) ? `Beispiel: ${showValue(ed.env.get(name)!)}` : undefined}>{name === "level" ? nameLabel(name) : mode === "raw" ? name : `{{${name}}}`}{ed.env?.has(name) && <small>{showValue(ed.env.get(name)!)}</small>}</button>)}
        </span>
      )}
    </div>
  );
}
