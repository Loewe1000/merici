// Speicher für den Bereich unten (DockSpec): die Ansicht schreibt hinein, nur der Bereich selbst liest mit – so löst Tippen in
// der Ansicht keinen Neuaufbau des Rahmens aus.
import { useSyncExternalStore } from "react";
import type { DockSpec } from "./types";

export interface DockStore {
  get(): DockSpec | null;
  set(spec: DockSpec | null): void;
  subscribe(listener: () => void): () => void;
}

export function createDockStore(): DockStore {
  let spec: DockSpec | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => spec,
    set(next) {
      if (next === spec) return;
      spec = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}

export const useDockSpec = (store: DockStore): DockSpec | null => useSyncExternalStore(store.subscribe, store.get, store.get);

/** Form des Rahmens aus dem Dock (Klassen with-pad / pad-floating): kleine Zahl, ändert sich selten */
export const useDockLayout = (store: DockStore): number =>
  useSyncExternalStore(store.subscribe, () => { const spec = store.get(); return (spec?.withPad ? 1 : 0) + (spec?.floating ? 2 : 0); }, () => 0);
