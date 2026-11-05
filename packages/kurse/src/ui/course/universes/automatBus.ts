import type { AutomatonDef, AutomatonRun } from "../../../course/universes/automatTypes";

/**
 * The editor (own-word tester) and the workshop view live in different panes of the
 * task screen. They talk through two window events:
 *  - "automat:play": the editor asks the view to play a run it simulated itself;
 *  - "automat:trace": the view tells which state (and which arrow) is current, so the
 *    graph can highlight the path of the word that is being played.
 */
export interface PlayDetail {
  run: AutomatonRun;
  def: AutomatonDef;
}
export interface TraceDetail {
  /** Current state id, null when nothing is played. */
  state: string | null;
  /** State before the last step (for the arrow), if any. */
  previous?: string | null;
}

export function requestPlay(detail: PlayDetail) {
  window.dispatchEvent(new CustomEvent<PlayDetail>("automat:play", { detail }));
}
export function onPlay(listener: (detail: PlayDetail) => void) {
  const handler = (event: Event) => listener((event as CustomEvent<PlayDetail>).detail);
  window.addEventListener("automat:play", handler);
  return () => window.removeEventListener("automat:play", handler);
}
export function sendTrace(detail: TraceDetail) {
  window.dispatchEvent(new CustomEvent<TraceDetail>("automat:trace", { detail }));
}
export function onTrace(listener: (detail: TraceDetail) => void) {
  const handler = (event: Event) => listener((event as CustomEvent<TraceDetail>).detail);
  window.addEventListener("automat:trace", handler);
  return () => window.removeEventListener("automat:trace", handler);
}

/** The automaton as it is drawn in the editor right now (the tester in the view runs on it). */
let latest: AutomatonDef | null = null;
export function sendDef(def: AutomatonDef | null) {
  latest = def;
  window.dispatchEvent(new CustomEvent("automat:def"));
}
export const latestDef = () => latest;
export function onDef(listener: () => void) {
  window.addEventListener("automat:def", listener);
  return () => window.removeEventListener("automat:def", listener);
}
