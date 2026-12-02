// Einheitliche Bedienmuster der Lehrkraft-Oberfläche (UI-Plan Abschnitt 4), für alle drei Apps:
//  - Segment: eine aus 2 bis 4 (role=radiogroup, Pfeiltasten wählen, Zustand „on“)
//  - Toggle: an/aus (Schalter, role=switch)
//  - FilterChips: eine Liste filtern, eine Zeile über der Liste, je Chip die Zahl
//  - CheckChips: mehrere aus kurzer Liste (Chips mit Häkchen)
//  - RangeSelect: Zeitraum „Diese Woche · Letzte 4 Wochen · Seit Schuljahresbeginn“, überall derselbe gemerkte Wert
// Eine aus 5 und mehr bleibt <Select> (Select.tsx); mehrere aus langer Liste bleiben Checkboxen.
import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { CalendarDays, Check } from "lucide-react";
import { Select } from "./Select";
import { profil } from "../shared/profil";
import "./controls.css";

type Value = string | number;

// ---------------------------------------------------------------------------
// gemeinsame Tastatur für Radiogruppen: Pfeile wandern und wählen (wie native Radioknöpfe), Pos1/Ende springen

function useRadioKeys<V extends Value>(values: readonly V[], disabled: (index: number) => boolean, current: number, choose: (value: V) => void) {
  const group = useRef<HTMLDivElement>(null);
  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    const jump = event.key === "Home" ? "first" : event.key === "End" ? "last" : null;
    if (!step && !jump) return;
    event.preventDefault();
    const n = values.length;
    let index = jump === "first" ? -1 : jump === "last" ? n : current < 0 ? (step > 0 ? -1 : n) : current;
    const dir = jump === "last" ? -1 : jump === "first" ? 1 : step;
    for (let tries = 0; tries < n; tries++) {
      index = (index + dir + n) % n;
      if (!disabled(index)) break;
    }
    if (disabled(index)) return;
    choose(values[index]);
    group.current?.querySelectorAll<HTMLElement>("[role=radio]")[index]?.focus();
  };
  return { group, onKeyDown };
}

// ---------------------------------------------------------------------------
// Segment

export interface SegmentOption<V extends Value> {
  value: V;
  label: ReactNode;
  /** kurze Erklärung beim Darüberfahren (z. B. bei Kürzeln) */
  title?: string;
  disabled?: boolean;
}

export function Segment<V extends Value>({ value, options, onChange, disabled = false, size = "md", wide = false, className = "", ...aria }: {
  value: V | null | undefined;
  options: readonly SegmentOption<V>[];
  onChange: (value: V) => void;
  disabled?: boolean;
  /** sm = kompakt (Werkzeugleisten, Dialog-Zeilen) */
  size?: "md" | "sm";
  /** volle Breite, Knöpfe teilen sich den Platz und dürfen umbrechen (lange Beschriftungen) */
  wide?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}) {
  const current = options.findIndex((option) => option.value === value);
  const off = (index: number) => disabled || !!options[index]?.disabled;
  const { group, onKeyDown } = useRadioKeys(options.map((option) => option.value), off, current, (next) => { if (next !== value) onChange(next); });
  // Tabstopp: gewählte Option, sonst die erste wählbare
  const tabTarget = current >= 0 && !off(current) ? current : options.findIndex((_, index) => !off(index));
  const cls = ["seg", size === "sm" ? "small" : "", wide ? "seg-wide" : "", disabled ? "seg-off" : "", className].filter(Boolean).join(" ");
  return (
    <div ref={group} className={cls} role="radiogroup" aria-label={aria["aria-label"]} aria-labelledby={aria["aria-labelledby"]} aria-disabled={disabled || undefined} onKeyDown={onKeyDown}>
      {options.map((option, index) => {
        const on = index === current;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={on}
            className={on ? "on" : ""}
            title={option.title}
            disabled={off(index)}
            tabIndex={index === tabTarget ? 0 : -1}
            onClick={() => { if (!on) onChange(option.value); }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Toggle (an/aus)

export function Toggle({ checked, onChange, label, hint, disabled = false, className = "" }: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  /** kleine Zeile unter der Beschriftung */
  hint?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  const hintId = useId();
  return (
    <label className={"tgl" + (checked ? " on" : "") + (disabled ? " off" : "") + (className ? " " + className : "")}>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} aria-describedby={hint ? hintId : undefined} onChange={(event) => onChange(event.target.checked)} />
      <span className="tgl-track" aria-hidden="true"><span className="tgl-knob" /></span>
      <span className="tgl-text">
        <span className="tgl-label">{label}</span>
        {hint && <small id={hintId} className="tgl-hint">{hint}</small>}
      </span>
    </label>
  );
}

// ---------------------------------------------------------------------------
// FilterChips: eine aus mehreren Filtern, mit Zahl je Chip

export interface FilterChip<V extends Value> {
  value: V;
  label: ReactNode;
  /** Zahl im Chip (Treffer); weglassen = keine Zahl */
  count?: number;
  disabled?: boolean;
}

export function FilterChips<V extends Value>({ value, options, onChange, className = "", after, ...aria }: {
  value: V;
  options: readonly FilterChip<V>[];
  onChange: (value: V) => void;
  className?: string;
  /** rechts in derselben Zeile (z. B. ein Auswahlfeld „Klasse“) */
  after?: ReactNode;
  "aria-label": string;
}) {
  const current = options.findIndex((option) => option.value === value);
  const off = (index: number) => !!options[index]?.disabled;
  const { group, onKeyDown } = useRadioKeys(options.map((option) => option.value), off, current, (next) => { if (next !== value) onChange(next); });
  const tabTarget = current >= 0 ? current : 0;
  return (
    <div className={"fchips" + (className ? " " + className : "")}>
      <div ref={group} className="fchips-row" role="radiogroup" aria-label={aria["aria-label"]} onKeyDown={onKeyDown}>
        {options.map((option, index) => {
          const on = index === current;
          return (
            <button
              key={String(option.value)}
              type="button"
              role="radio"
              aria-checked={on}
              className={"fchip" + (on ? " on" : "")}
              disabled={off(index)}
              tabIndex={index === tabTarget ? 0 : -1}
              onClick={() => { if (!on) onChange(option.value); }}
            >
              <span className="fchip-label">{option.label}</span>
              {option.count !== undefined && <span className="fchip-n">{option.count}</span>}
            </button>
          );
        })}
      </div>
      {after && <div className="fchips-after">{after}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// CheckChips: mehrere aus einer kurzen Liste (Klassen, Wochentage)

export interface CheckChip<V extends Value> {
  value: V;
  label: ReactNode;
  /** zweite, gedämpfte Zeile im Chip (z. B. „läuft bis Fr“) */
  sub?: ReactNode;
  /** Name für Vorleser, wenn label kein Text ist */
  text?: string;
  disabled?: boolean;
}

export function CheckChips<V extends Value>({ values, options, onToggle, disabled = false, className = "", ...aria }: {
  values: readonly V[];
  options: readonly CheckChip<V>[];
  onToggle: (value: V) => void;
  disabled?: boolean;
  className?: string;
  "aria-label": string;
}) {
  return (
    <div className={"cchips" + (className ? " " + className : "")} role="group" aria-label={aria["aria-label"]}>
      {options.map((option) => {
        const on = values.includes(option.value);
        return (
          <button key={String(option.value)} type="button" className={"cchip" + (on ? " on" : "") + (option.sub ? " two" : "")} aria-pressed={on} aria-label={option.text} disabled={disabled || option.disabled} onClick={() => onToggle(option.value)}>
            <span className="cchip-box" aria-hidden="true">{on && <Check size={14} strokeWidth={3} />}</span>
            <span className="cchip-text">
              <span className="cchip-label">{option.label}</span>
              {option.sub && <small className="cchip-sub">{option.sub}</small>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Zeitraum: ein Baustein, ein gemerkter Wert für Lernstand, Klassen-Überblick und „Am meisten geübt“

export type Range = "woche" | "4w" | "jahr";
export const RANGES: readonly Range[] = ["woche", "4w", "jahr"];
/** für Sätze („Aufgaben: letzte 4 Wochen“) */
export const RANGE_WORDS: Record<Range, string> = { woche: "diese Woche", "4w": "letzte 4 Wochen", jahr: "seit Schuljahresbeginn" };
const RANGE_OPTION: Record<Range, string> = { woche: "Diese Woche", "4w": "Letzte 4 Wochen", jahr: "Seit Schuljahresbeginn" };
const RANGE_SHORT: Record<Range, string> = { woche: "Diese Woche", "4w": "4 Wochen", jahr: "Schuljahr" };

const RANGE_KEY = `${profil.storage.dot}.zeitraum`;
/** bisher getrennt gemerkt: Lernstand („jahr“ | „4w“) */
const OLD_RANGE_KEY = `${profil.storage.dot}.lernstand.zeitraum`;
const isRange = (value: unknown): value is Range => RANGES.includes(value as Range);
const rangeListeners = new Set<() => void>();
let rangeNow: Range = (() => {
  try {
    const saved = localStorage.getItem(RANGE_KEY);
    if (isRange(saved)) return saved;
    return localStorage.getItem(OLD_RANGE_KEY) === "4w" ? "4w" : "jahr";
  } catch { return "jahr"; }
})();
export function setRange(value: Range) {
  rangeNow = value;
  try { localStorage.setItem(RANGE_KEY, value); } catch { /* nur für jetzt */ }
  rangeListeners.forEach((fn) => fn());
}
/** gemerkter Zeitraum (Standard: seit Schuljahresbeginn); alle Karten folgen derselben Wahl */
export function useRange(): [Range, (value: Range) => void] {
  const value = useSyncExternalStore((fn) => { rangeListeners.add(fn); return () => { rangeListeners.delete(fn); }; }, () => rangeNow, () => "jahr" as Range);
  return [value, setRange];
}

/** Beginn des Schuljahrs (1. August, wie server schoolYearStart) */
const yearStart = () => { const t = new Date(); return `${t.getMonth() >= 7 ? t.getFullYear() : t.getFullYear() - 1}-08-01`; };
const dmShort = (day: string) => { const d = new Date(day + "T12:00:00"); return `${d.getDate()}.${d.getMonth() + 1}.`; };

function useNarrow(query = "(max-width: 639px)") {
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.(query).matches);
  useEffect(() => {
    const list = window.matchMedia?.(query);
    if (!list) return;
    const on = () => setNarrow(list.matches);
    list.addEventListener("change", on);
    return () => list.removeEventListener("change", on);
  }, [query]);
  return narrow;
}

/**
 * Zeitraum-Auswahl (kompaktes Auswahlfeld mit Kalender): steht an jeder Karte, deren Zahlen er ändert.
 * Ohne `value`/`onChange` folgt sie dem gemerkten Wert (useRange).
 */
export function RangeSelect({ value, onChange, yearFrom, className = "", wide = false }: {
  value?: Range;
  onChange?: (value: Range) => void;
  /** Beginn des Schuljahrs, wenn der Server ihn kennt (sonst 1. August) */
  yearFrom?: string;
  className?: string;
  wide?: boolean;
}) {
  const [stored, setStored] = useRange();
  const narrow = useNarrow();
  const shown = value ?? stored;
  const from = yearFrom ?? yearStart();
  return (
    <Select<Range>
      size="sm"
      wide={wide}
      className={"range-select" + (className ? " " + className : "")}
      aria-label="Zeitraum"
      icon={<CalendarDays size={18} />}
      value={shown}
      onChange={onChange ?? setStored}
      options={RANGES.map((range) => ({
        value: range,
        label: range === "jahr" ? `${RANGE_OPTION.jahr} (${dmShort(from)})` : RANGE_OPTION[range],
        text: RANGE_OPTION[range],
        short: narrow ? (range === "jahr" ? `seit ${dmShort(from)}` : RANGE_SHORT[range]) : range === "jahr" ? `${RANGE_OPTION.jahr} (${dmShort(from)})` : RANGE_OPTION[range],
      }))}
    />
  );
}
