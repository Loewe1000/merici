// Einstellung „Tastenfeld“ (Anordnung): je Person serverseitig (PUT /api/me/prefs), lokal als Rückfall.
// Ablauf: Wahl gilt sofort (lokaler Speicher + Store), der Server wird im Hintergrund nachgeführt. Schlägt das fehl
// (offline), bleibt die Wahl lokal „unsynchronisiert“ und geht beim nächsten Laden an den Server, statt von dessen
// älterem Stand überschrieben zu werden. Ohne Anmeldung (öffentliche Übungsseiten) gilt nur die lokale Wahl.
import { useSyncExternalStore } from "react";
import { PAD_LAYOUTS, type PadLayout, type User } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { profil } from "@schule/kern/src/shared/profil";

export type { PadLayout };
export const DEFAULT_PAD_LAYOUT: PadLayout = "block";

const KEY = `${profil.storage.dash}-pad-layout`;
const DIRTY = `${profil.storage.dash}-pad-layout-dirty`;

const valid = (value: unknown): value is PadLayout => typeof value === "string" && (PAD_LAYOUTS as readonly string[]).includes(value);

function read(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
function write(key: string, value: string | null) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* egal */ }
}

let current: PadLayout = (() => { const stored = read(KEY); return valid(stored) ? stored : DEFAULT_PAD_LAYOUT; })();
let signedIn = false;
const listeners = new Set<() => void>();

/**
 * Wo der kleine Knopf „Tastenfeld ändern“ am Tastenfeld angeboten wird: Lehrkräfte überall, Kinder ab Jahrgang 7 erst bei
 * Term- und Gleichungsfeldern (dort gibt es Variablen und Sondertasten). In Jahrgang 5 und 6 gar nicht – dort gilt der
 * Kompakt-Block, und wer die Einstellung sucht, findet sie im Kontomenü („Tastenfeld“). Ohne Anmeldung nur in der Entwickler-Vorschau.
 */
export type PadOffer = "all" | "term" | "none";
let offer: PadOffer = "none";
const devPreview = () => typeof window !== "undefined" && window.location.hash.startsWith("#/dev");

function offerFor(user: User | null): PadOffer {
  if (!user) return "none";
  if (user.role !== "student") return "all";
  return Math.max(0, ...(user.grades ?? [])) >= 7 ? "term" : "none";
}
export const usePadOffer = (): PadOffer => useSyncExternalStore(
  (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  () => (offer === "none" && devPreview() ? "all" : offer),
  () => "none",
);
const emit = () => listeners.forEach((listener) => listener());

function push(layout: PadLayout) {
  api.setPrefs({ padLayout: layout }).then(() => { if (current === layout) write(DIRTY, null); }).catch(() => { /* bleibt unsynchronisiert */ });
}

/** Nach der Anmeldung (oder dem Laden der Seite): Stand des Servers übernehmen, außer eine lokale Wahl wartet noch aufs Senden. */
export function syncPadLayoutFromUser(user: User | null) {
  signedIn = !!user;
  const nextOffer = offerFor(user);
  if (nextOffer !== offer) { offer = nextOffer; emit(); }
  if (!user) return;
  if (read(DIRTY) === "1" && valid(read(KEY))) { push(current); return; }
  const server = user.padLayout ?? DEFAULT_PAD_LAYOUT;
  if (server !== current) { current = server; write(KEY, server); emit(); }
}

export function setPadLayout(layout: PadLayout) {
  if (layout === current) return;
  current = layout;
  write(KEY, layout);
  emit();
  if (signedIn) { write(DIRTY, "1"); push(layout); }
}

export const getPadLayout = () => current;

export function usePadLayout(): PadLayout {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => current,
    () => DEFAULT_PAD_LAYOUT,
  );
}
