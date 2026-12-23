import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

/**
 * Ziehleiste in der Aufgabenansicht (breites Layout). Sie liegt direkt im Container, den sie teilt, und schreibt das
 * Verhältnis als CSS-Variable (`--st-sx` bzw. `--st-sy`, 0–1) in diesen Container. Ohne Wert gilt die Standardaufteilung
 * aus dem Stylesheet. Während des Ziehens wird nur das DOM angefasst (kein React-Render der Aufgabenansicht).
 */
type Props = {
  /** vertical = senkrechte Leiste (Breite), horizontal = waagerechte Leiste (Höhe). */
  orientation: "vertical" | "horizontal";
  label: string;
  storageKey: string;
  /** Mindestgrößen der beiden Seiten in px (erste = links/oben, zweite = rechts/unten). */
  minFirst: number;
  minSecond: number;
  /** Grenzen als Anteil (Breite 25–75 %, Höhe weiter, weil die Welt standardmäßig den meisten Platz bekommt). */
  low?: number;
  high?: number;
  /** Von außen setzen, z. B. mit Knöpfen für feste Aufteilungen (null = Standard). */
  handle?: React.RefObject<{ set: (value: number | null) => void } | null>;
  /** Meldet das Verhältnis nach dem Laden, Ziehen und Setzen (nicht bei jeder Bewegung). */
  onRatio?: (value: number | null) => void;
};

const STEP = 0.02;

export default function Splitter(props: Props) {
  const { orientation, storageKey, minFirst, minSecond } = props;
  const LOW = props.low ?? 0.25;
  const HIGH = props.high ?? 0.75;
  const vertical = orientation === "vertical";
  const variable = vertical ? "--st-sx" : "--st-sy";
  const attr = vertical ? "data-split-x" : "data-split-y";
  const bar = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const [measured, setMeasured] = useState(0.5);
  const [limits, setLimits] = useState({ min: LOW, max: HIGH });
  const current = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const area = useCallback(() => {
    const host = bar.current?.parentElement;
    const barSize = bar.current
      ? vertical
        ? bar.current.offsetWidth
        : bar.current.offsetHeight
      : 0;
    const box = host?.getBoundingClientRect();
    const style = host ? getComputedStyle(host) : null;
    const before = style
      ? parseFloat(vertical ? style.paddingLeft : style.paddingTop) || 0
      : 0;
    const after = style
      ? parseFloat(vertical ? style.paddingRight : style.paddingBottom) || 0
      : 0;
    // Gerechnet wird im Inhaltsbereich (ohne Innenabstand des Containers).
    const rect = box
      ? {
          left: box.left + (vertical ? before : 0),
          top: box.top + (vertical ? 0 : before),
        }
      : undefined;
    const total = box
      ? (vertical ? box.width : box.height) - before - after - barSize
      : 0;
    return { host, rect, barSize, total };
  }, [vertical]);

  const range = useCallback(() => {
    const { total } = area();
    if (total <= 0) return { min: LOW, max: HIGH };
    const min = Math.max(LOW, minFirst / total);
    const max = Math.min(HIGH, 1 - minSecond / total);
    return max >= min
      ? { min, max }
      : { min: (min + max) / 2, max: (min + max) / 2 };
  }, [area, minFirst, minSecond, LOW, HIGH]);

  const apply = useCallback(
    (value: number | null) => {
      const host = bar.current?.parentElement;
      if (!host) return;
      current.current = value;
      if (value === null) {
        host.style.removeProperty(variable);
        host.removeAttribute(attr);
      } else {
        host.style.setProperty(variable, value.toFixed(4));
        host.setAttribute(attr, "");
      }
      setRatio(value);
    },
    [attr, variable],
  );

  const measure = useCallback(() => {
    const { host, total } = area();
    const first = host?.firstElementChild as HTMLElement | null;
    const lim = range();
    setLimits(lim);
    if (total > 0 && first) {
      const size = vertical ? first.offsetWidth : first.offsetHeight;
      setMeasured(Math.min(lim.max, Math.max(lim.min, size / total)));
    }
    // Ein gespeicherter Wert wird nach Größenänderungen des Fensters neu eingepasst.
    const value = current.current;
    if (value !== null) {
      const fitted = Math.min(lim.max, Math.max(lim.min, value));
      if (Math.abs(fitted - value) > 0.0005) {
        const host2 = bar.current?.parentElement;
        host2?.style.setProperty(variable, fitted.toFixed(4));
        current.current = fitted;
        setRatio(fitted);
      }
    }
  }, [area, range, vertical, variable]);

  useEffect(() => {
    try {
      const raw = Number(window.localStorage.getItem(storageKey));
      if (Number.isFinite(raw) && raw >= LOW && raw <= HIGH) apply(raw);
    } catch {
      /* Speicher gesperrt: Standard bleibt */
    }
  }, [apply, storageKey, LOW, HIGH]);

  useEffect(() => {
    const host = bar.current?.parentElement;
    measure();
    if (!host || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, [measure]);

  const save = (value: number | null) => {
    try {
      if (value === null) window.localStorage.removeItem(storageKey);
      else window.localStorage.setItem(storageKey, value.toFixed(4));
    } catch {
      /* ohne Speicher gilt der Wert nur für diese Sitzung */
    }
  };

  const set = (value: number | null, persist = true) => {
    const lim = range();
    const next =
      value === null ? null : Math.min(lim.max, Math.max(lim.min, value));
    apply(next);
    setLimits(lim);
    if (persist) save(next);
    requestAnimationFrame(measure);
  };

  useImperativeHandle(props.handle, () => ({ set: (value) => set(value) }));
  const onRatio = useRef(props.onRatio);
  onRatio.current = props.onRatio;
  const melde = !dragging;
  useEffect(() => {
    if (melde) onRatio.current?.(ratio);
  }, [ratio, melde]);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    const element = event.currentTarget;
    element.setPointerCapture(event.pointerId);
    setDragging(true);
    document.body.classList.add("st-dragging", vertical ? "is-col" : "is-row");
    element.focus({ preventScroll: true });
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const { rect, barSize, total } = area();
    if (!rect || total <= 0) return;
    const position = vertical
      ? event.clientX - rect.left
      : event.clientY - rect.top;
    set((position - barSize / 2) / total, false);
  };
  const end = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    document.body.classList.remove("st-dragging", "is-col", "is-row");
    setDragging(false);
    if (current.current !== null) save(current.current);
  };
  useEffect(
    () => () => document.body.classList.remove("st-dragging", "is-col", "is-row"),
    [],
  );

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const back = vertical ? "ArrowLeft" : "ArrowUp";
    const forward = vertical ? "ArrowRight" : "ArrowDown";
    const base = current.current ?? measured;
    const big = event.shiftKey ? 5 : 1;
    if (event.key === back) set(base - STEP * big);
    else if (event.key === forward) set(base + STEP * big);
    else if (event.key === "Home") set(limits.min);
    else if (event.key === "End") set(limits.max);
    else if (event.key === "Enter") set(null);
    else return;
    event.preventDefault();
  };

  const shown = ratio ?? measured;
  return (
    <div
      ref={bar}
      className={`st-splitter st-splitter--${vertical ? "col" : "row"}`}
      role="separator"
      aria-orientation={vertical ? "vertical" : "horizontal"}
      aria-label={props.label}
      aria-valuenow={Math.round(shown * 100)}
      aria-valuemin={Math.round(limits.min * 100)}
      aria-valuemax={Math.round(limits.max * 100)}
      aria-valuetext={`${Math.round(shown * 100)} Prozent`}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onDoubleClick={() => set(null)}
      onKeyDown={onKeyDown}
    >
      <span className="st-splitter__grip" aria-hidden="true" />
    </div>
  );
}
