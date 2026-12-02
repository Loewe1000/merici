// „Gerade aktiv“ in der Lehrkraft-Ansicht: wer übt gerade, wer war eben online (server/live.ts). Ohne Dauerverbindung:
// beim Öffnen laden, dann sanft neu (alle LIVE_POLL_MS, nur bei sichtbarem Tab; beim Zurückkehren in den Tab sofort).
import { useEffect, useRef, useState } from "react";
import type { LiveActivity, LiveStudent } from "@app/src/shared/api-types";
import { LEVEL_NAME } from "@app/src/shared/lernstand";
import { api } from "@app/src/api";
import "./live.css";

export const LIVE_POLL_MS = 45_000;

/**
 * Wert regelmäßig nachladen: beim Öffnen, dann alle LIVE_POLL_MS (nur bei sichtbarem Tab; beim Zurückkehren sofort).
 * `key` wechselt = von vorn; `enabled` aus = nicht laden. null = noch nicht geladen oder nicht verfügbar.
 */
export function useLivePoll<T>(fetcher: () => Promise<T>, key: string, enabled = true): T | null {
  const [value, setValue] = useState<T | null>(null);
  const latest = useRef(fetcher);
  latest.current = fetcher;
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let timer: number | undefined;
    const load = () => {
      window.clearTimeout(timer);
      if (document.visibilityState === "visible") {
        latest.current().then((next) => { if (!cancelled) setValue(next); }).catch(() => { /* still: nächster Versuch beim nächsten Takt */ });
      }
      timer = window.setTimeout(load, LIVE_POLL_MS);
    };
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    setValue(null);
    load();
    document.addEventListener("visibilitychange", onVisible);
    return () => { cancelled = true; window.clearTimeout(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [key, enabled]);
  return value;
}

/** Live-Stand aller eigenen Klassen (ohne classId) bzw. einer Klasse; null = noch nicht geladen oder nicht verfügbar */
export function useLive(classId?: string): LiveActivity | null {
  return useLivePoll(() => api.live(classId), classId ?? "");
}

/** Live-Stand je Kind */
export function liveByStudent(live: LiveActivity | null): ReadonlyMap<string, LiveStudent> {
  return new Map((live?.students ?? []).map((s) => [s.studentId, s]));
}

/** „Stufe mittel · Aufgabe 3 von 8“ (nur Bekanntes) */
export function liveProgress(s: LiveStudent): string {
  const parts: string[] = [];
  if (s.level) parts.push(`Stufe ${LEVEL_NAME[s.level]}`);
  if (s.task && s.count) parts.push(`Aufgabe ${s.task} von ${s.count}`);
  return parts.join(" · ");
}

/** Satz für Tooltip/Vorleser: „übt gerade: Runden (Stufe leicht · Aufgabe 3 von 8)“ bzw. „online – eben fertig: Runden“ */
export function liveText(s: LiveStudent): string {
  if (s.state === "uebt") {
    const progress = liveProgress(s);
    return `übt gerade: ${s.title}${progress ? ` (${progress})` : ""}${s.homework ? ", Hausaufgabe" : ""}`;
  }
  return `online, eben fertig: ${s.title}`;
}

/** kleiner Punkt: pulsierend = übt gerade, ruhig = eben online */
export function LiveDot({ s, label = true }: { s: LiveStudent; /** Text für Vorleser (aus, wenn daneben schon steht, was los ist) */ label?: boolean }) {
  const text = liveText(s);
  return <span className={"live-dot " + s.state} title={text} {...(label ? { role: "img", "aria-label": text } : { "aria-hidden": true })} />;
}

/** Punkt mit Zahl („3“ = so viele üben gerade bzw. sind eben online), für Zählungen ohne Namen (Schulüberblick) */
export function LiveCount({ state, count, text }: { state: LiveStudent["state"]; count: number; /** Satz für Vorleser und Tooltip */ text: string }) {
  return <span className={"live-count " + state} title={text} role="img" aria-label={text}><span className={"live-dot " + state} aria-hidden="true" /><span aria-hidden="true">{count}</span></span>;
}
