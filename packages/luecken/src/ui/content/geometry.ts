// Gemeinsame Hilfen für die SVG-Darstellungen (Diagramme, Zahlenstrahl, Karte).
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { formatNumber } from "../../content/check";
import { type NumberLineSpec } from "../../content/types";

export const fmt = formatNumber;

export const FONT = 17;
export const MIN_W = 320;
export const MAX_W = 680;

/** grobe Textbreite in px */
export const textWidth = (text: string, size = FONT) => text.length * size * 0.6;

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const isMultiple = (value: number, of: number) => Math.abs(value / of - Math.round(value / of)) < 1e-9;

/** rundet auf das nächste Vielfache von step (ohne Gleitkomma-Reste) */
export const snapTo = (value: number, step: number) => Number((Math.round(value / step) * step).toPrecision(12));

/** misst die Breite des Containers; SVGs werden in echter Breite gezeichnet, damit die Schrift groß bleibt */
export function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(MAX_W);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => {
      const w = element.clientWidth;
      if (w > 0) setWidth((old) => (Math.abs(old - w) >= 2 ? Math.round(w) : old));
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, clamp(width, MIN_W, MAX_W)];
}

export interface LineGeometry {
  x: (value: number) => number;
  /** Wert an einer x-Position, eingerastet auf line.step */
  valueAt: (px: number, snap?: number) => number;
  x0: number;
  x1: number;
  ticks: { value: number; kind: "small" | "medium" | "label"; showLabel: boolean }[];
}

export function lineGeometry(line: NumberLineSpec, W: number): LineGeometry {
  const labelW = Math.max(textWidth(fmt(line.start)), textWidth(fmt(line.end)));
  const x0 = Math.max(24, labelW / 2 + 8);
  const x1 = W - Math.max(34, labelW / 2 + 22);
  const span = line.end - line.start;
  const x = (value: number) => x0 + ((value - line.start) / span) * (x1 - x0);
  const count = Math.round(span / line.step);
  const valueAt = (px: number, snap: number = line.step) => {
    const n = Math.round(span / snap);
    const k = clamp(Math.round(((px - x0) / (x1 - x0)) * n), 0, n);
    return Number((line.start + k * snap).toPrecision(12));
  };
  const labelSpacing = (line.labelEvery / span) * (x1 - x0);
  const labelStride = Math.max(1, Math.ceil((labelW + 12) / labelSpacing));
  const half = line.labelEvery / 2;
  const hasMedium = isMultiple(half, line.step) && half !== line.step;
  const ticks = Array.from({ length: count + 1 }, (_, i) => {
    const value = Number((line.start + i * line.step).toPrecision(12));
    const labeled = isMultiple(value, line.labelEvery);
    const kind: "small" | "medium" | "label" = labeled ? "label" : hasMedium && isMultiple(value, half) ? "medium" : "small";
    const labelIndex = Math.round(value / line.labelEvery);
    return { value, kind, showLabel: labeled && labelIndex % labelStride === 0 };
  });
  return { x, valueAt, x0, x1, ticks };
}
