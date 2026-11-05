// „Geprüft“ für Lehrkräfte (Katalog, Übungsseite): welche Stufen einer Übung der Admin vollständig geprüft hat
// (server/reviews.ts, GET /api/reviews/badges). Einmal je Sitzung geladen, nach einer Prüfung neu. Kinder sehen nichts.
import { useSyncExternalStore } from "react";
import { BadgeCheck } from "lucide-react";
import { LEVEL_LABELS, type Level } from "@app/src/content";
import { api } from "@app/src/api";
import "./review.css";

interface State {
  /** Lehrkraft angemeldet (nur dann wird geladen) */
  teacher: boolean;
  admin: boolean;
  blocks: Record<string, Level[]> | null;
}

let state: State = { teacher: false, admin: false, blocks: null };
let loading = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

function load() {
  if (!state.teacher || loading) return;
  loading = true;
  api.reviewBadges()
    .then((result) => { state = { ...state, blocks: result.blocks }; emit(); })
    .catch(() => { /* nur ein Extra */ })
    .finally(() => { loading = false; });
}

/** von der Lehrkräfte-App gesetzt (null = abgemeldet bzw. keine Lehrkraft) */
export function setReviewViewer(viewer: { admin: boolean } | null) {
  const teacher = viewer !== null;
  const admin = viewer?.admin === true;
  if (state.teacher === teacher && state.admin === admin) return;
  state = { teacher, admin, blocks: teacher ? state.blocks : null };
  emit();
  if (teacher && !state.blocks) load();
}

/** nach einer Prüfung: Abzeichen neu laden */
export function invalidateReviewBadges() {
  if (state.teacher) load();
}

const snapshot = () => state;

export function useReviewState(): State {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** Stufen einer Übung, die geprüft sind (leer = keine/unbekannt) */
export function useReviewedLevels(blockId: string): Level[] {
  const current = useReviewState();
  return current.blocks?.[blockId] ?? [];
}

/**
 * Kleines Abzeichen „geprüft“: alle Stufen geprüft → „geprüft“; nur einige → „geprüft: leicht, mittel“ (kurz als Punkte).
 * Nichts, wenn keine Stufe geprüft ist.
 */
export function ReviewBadge({ blockId, levels, compact = false }: { blockId: string; levels: readonly Level[]; compact?: boolean }) {
  const reviewed = useReviewedLevels(blockId).filter((level) => levels.includes(level));
  if (!reviewed.length) return null;
  const all = reviewed.length === levels.length;
  const label = all ? "Vom Admin geprüft (alle Stufen)" : `Vom Admin geprüft: ${reviewed.map((level) => LEVEL_LABELS[level]).join(", ")}`;
  return (
    <span className={"review-badge" + (all ? "" : " partial")} title={label} aria-label={label} role="img">
      <BadgeCheck size={compact ? 14 : 15} aria-hidden="true" />
      {!compact && <span>geprüft</span>}
      {!all && levels.length > 1 && (
        <span className="review-dots" aria-hidden="true">
          {levels.map((level) => <i key={level} className={reviewed.includes(level) ? "on" : ""} />)}
        </span>
      )}
    </span>
  );
}
