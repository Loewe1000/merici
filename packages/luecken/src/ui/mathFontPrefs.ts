// Einstellung „Formelschrift“: Fira Math (Standard) oder New Computer Modern Sans Math – je Person serverseitig
// (PUT /api/me/prefs), lokal als Rückfall, wirksam über <html data-mathfont="…"> (math.css). Ablauf wie padPrefs.ts:
// Wahl gilt sofort, der Server wird im Hintergrund nachgeführt; eine noch nicht gesendete Wahl gewinnt beim nächsten Laden.
import { useSyncExternalStore } from "react";
import { MATH_FONTS, type MathFont, type User } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { profil } from "@schule/kern/src/shared/profil";

export type { MathFont };
export const DEFAULT_MATH_FONT: MathFont = "fira";

const KEY = `${profil.storage.dash}-math-font`;
const DIRTY = `${profil.storage.dash}-math-font-dirty`;

const valid = (value: unknown): value is MathFont => typeof value === "string" && (MATH_FONTS as readonly string[]).includes(value);
function read(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
function write(key: string, value: string | null) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* egal */ }
}

let current: MathFont = (() => { const stored = read(KEY); return valid(stored) ? stored : DEFAULT_MATH_FONT; })();
let signedIn = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function apply() {
  if (typeof document !== "undefined") document.documentElement.dataset.mathfont = current;
}
apply();

function push(font: MathFont) {
  api.setPrefs({ mathFont: font }).then(() => { if (current === font) write(DIRTY, null); }).catch(() => { /* bleibt unsynchronisiert */ });
}

/** Nach der Anmeldung (oder dem Laden der Seite): Stand des Servers übernehmen, außer eine lokale Wahl wartet noch aufs Senden. */
export function syncMathFontFromUser(user: User | null) {
  signedIn = !!user;
  if (!user) return;
  if (read(DIRTY) === "1" && valid(read(KEY))) { push(current); return; }
  const server = user.mathFont ?? DEFAULT_MATH_FONT;
  if (server !== current) { current = server; write(KEY, server); apply(); emit(); }
}

export function setMathFont(font: MathFont) {
  if (font === current) return;
  current = font;
  write(KEY, font);
  apply();
  emit();
  if (signedIn) { write(DIRTY, "1"); push(font); }
}

export function useMathFont(): MathFont {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => current,
    () => DEFAULT_MATH_FONT,
  );
}
