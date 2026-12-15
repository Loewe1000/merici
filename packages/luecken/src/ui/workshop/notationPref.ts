// Persönliche Voreinstellung „Formel-Schreibweise in der Werkstatt“ (TeX oder Typst): neue Übungen starten damit.
// Ohne eigene Wahl gilt Typst (lesbarer: 3/4 statt \frac{3}{4}); bestehende Vorlagen behalten ihre Schreibweise.
// Ablauf wie mathFontPrefs.ts: Wahl gilt sofort, der Server (PUT /api/me/prefs) wird im Hintergrund nachgeführt.
// Mit Konto-Zuordnung (Paket 17.5) gilt die Wahl für alle Fächer: dann zusätzlich unter „merici-formula-notation“ (kern/src/ui/geraetPrefs.ts).
import { useSyncExternalStore } from "react";
import { FORMULA_NOTATIONS, type FormulaNotation, type User } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { profil } from "@schule/kern/src/shared/profil";
import { merkeWert, startWert } from "@schule/kern/src/ui/geraetPrefs";
import { feldOrt, geraetSpeicher, registriereKontoFeld, syncGlobalePrefs } from "@schule/kern/src/ui/globalePrefs";

export type { FormulaNotation };
const KEY = `${profil.storage.dash}-formula-notation`;
const DEFAULT: FormulaNotation = "typst";
const valid = (value: unknown): value is FormulaNotation => typeof value === "string" && (FORMULA_NOTATIONS as readonly string[]).includes(value);
const ORT = feldOrt("formulaNotation", KEY);
const write = (value: FormulaNotation) => merkeWert(geraetSpeicher(), ORT, value);

let current: FormulaNotation = (startWert(geraetSpeicher(), ORT, valid) as FormulaNotation | null) ?? DEFAULT;
let signedIn = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

// in „Mein Konto“ geändert: sofort übernehmen (der Server hat den Wert schon)
registriereKontoFeld("formulaNotation", (wert) => {
  if (!valid(wert)) return;
  current = wert;
  write(wert);
  emit();
});

/** Nach der Anmeldung: Stand des Servers übernehmen (Lehrkräfte) */
export function syncFormulaNotationFromUser(user: User | null) {
  signedIn = !!user;
  syncGlobalePrefs(user);
  if (!user || user.role !== "teacher") return;
  const server = user.formulaNotation ?? DEFAULT;
  if (server !== current) { current = server; emit(); }
  write(server);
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
