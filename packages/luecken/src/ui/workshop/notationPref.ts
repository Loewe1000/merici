// Persönliche Voreinstellung „Formel-Schreibweise in der Werkstatt“ (TeX oder Typst): neue Übungen starten damit.
// Ohne eigene Wahl gilt Typst (lesbarer: 3/4 statt \frac{3}{4}); bestehende Vorlagen behalten ihre Schreibweise.
// Ablauf wie mathFontPrefs.ts: Wahl gilt sofort, der Server (PUT /api/me/prefs) wird im Hintergrund nachgeführt.
import { useSyncExternalStore } from "react";
import { FORMULA_NOTATIONS, type FormulaNotation, type User } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { profil } from "@schule/kern/src/shared/profil";

export type { FormulaNotation };
const KEY = `${profil.storage.dash}-formula-notation`;
const DEFAULT: FormulaNotation = "typst";
const valid = (value: unknown): value is FormulaNotation => typeof value === "string" && (FORMULA_NOTATIONS as readonly string[]).includes(value);
function read(): FormulaNotation { try { const v = localStorage.getItem(KEY); return valid(v) ? v : DEFAULT; } catch { return DEFAULT; } }
function write(value: FormulaNotation) { try { localStorage.setItem(KEY, value); } catch { /* egal */ } }

let current: FormulaNotation = read();
let signedIn = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

/** Nach der Anmeldung: Stand des Servers übernehmen (Lehrkräfte) */
export function syncFormulaNotationFromUser(user: User | null) {
  signedIn = !!user;
  if (!user || user.role !== "teacher") return;
  const server = user.formulaNotation ?? DEFAULT;
  if (server !== current) { current = server; write(server); emit(); }
}

export function setFormulaNotation(value: FormulaNotation) {
  if (value === current) return;
  current = value;
  write(value);
  emit();
  if (signedIn) api.setPrefs({ formulaNotation: value }).catch(() => { /* bleibt lokal */ });
}

export function useFormulaNotation(): FormulaNotation {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => current,
    () => DEFAULT,
  );
}
