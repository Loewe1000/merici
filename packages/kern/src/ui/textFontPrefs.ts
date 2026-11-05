// Einstellung „Schrift der Aufgabentexte“: Standard oder OpenDyslexic – je Person serverseitig
// (PUT /api/me/prefs), lokal als Rückfall, wirksam über <html data-textfont="…"> (content.css). Ablauf wie padPrefs.ts:
// Wahl gilt sofort, der Server wird im Hintergrund nachgeführt; eine noch nicht gesendete Wahl gewinnt beim nächsten Laden.
import { useSyncExternalStore } from "react";
import { TEXT_FONTS, type TextFont, type User } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { profil } from "../shared/profil";

export type { TextFont };
export const DEFAULT_TEXT_FONT: TextFont = "standard";

const KEY = profil.storage.textFont;
const DIRTY = profil.storage.textFontDirty;

const valid = (value: unknown): value is TextFont => typeof value === "string" && (TEXT_FONTS as readonly string[]).includes(value);
function read(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
function write(key: string, value: string | null) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* egal */ }
}

let current: TextFont = (() => { const stored = read(KEY); return valid(stored) ? stored : DEFAULT_TEXT_FONT; })();
let signedIn = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function apply() {
  if (typeof document !== "undefined") document.documentElement.dataset.textfont = current;
}
apply();

function push(font: TextFont) {
  api.setPrefs({ textFont: font }).then(() => { if (current === font) write(DIRTY, null); }).catch(() => { /* bleibt unsynchronisiert */ });
}

/** Nach der Anmeldung (oder dem Laden der Seite): Stand des Servers übernehmen, außer eine lokale Wahl wartet noch aufs Senden. */
export function syncTextFontFromUser(user: User | null) {
  signedIn = !!user;
  if (!user) return;
  if (read(DIRTY) === "1" && valid(read(KEY))) { push(current); return; }
  const server = user.textFont ?? DEFAULT_TEXT_FONT;
  if (server !== current) { current = server; write(KEY, server); apply(); emit(); }
}

export function setTextFont(font: TextFont) {
  if (font === current) return;
  current = font;
  write(KEY, font);
  apply();
  emit();
  if (signedIn) { write(DIRTY, "1"); push(font); }
}

export function useTextFont(): TextFont {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => current,
    () => DEFAULT_TEXT_FONT,
  );
}
