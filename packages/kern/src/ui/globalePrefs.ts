// Einstellungen für alle Fächer im Browser (Plan einheitliche Anmeldung, Paket 17.5): welche Felder laut Server für alle Fächer gelten
// (user.prefsGlobal), Hinweis in den Einstellungen des Fachs, Ton aus dem Konto für die Musik-Welt und die Übernahme von Werten, die in „Mein Konto“
// geändert wurden. Die Speicher-Regeln stehen in geraetPrefs.ts. Ohne Konto-Zuordnung bleibt die Liste leer, und alles verhält sich wie vorher.
import { useSyncExternalStore } from "react";
import { profil } from "../shared/profil";
import { globaleFelder, istGlobalFeld, merkeGlobaleFelder, merkeKennung, merkeKontoTon, nutzerWechsel, type FeldOrt, type GlobalFeld, type Speicher } from "./geraetPrefs";

export type { GlobalFeld };

/** localStorage oder null (privater Modus, Server) */
export function geraetSpeicher(): Speicher | null {
  try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; }
}

/** Ort eines Felds in diesem Fach */
export const feldOrt = (feld: GlobalFeld, key: string, dirty?: string): FeldOrt => ({ dash: profil.storage.dash, feld, key, dirty });

const listeners = new Set<() => void>();
let global: readonly GlobalFeld[] = globaleFelder(geraetSpeicher(), profil.storage.dash);
const emit = () => listeners.forEach((l) => l());

function setzeGlobal(felder: readonly string[]) {
  const neu = [...new Set(felder.filter(istGlobalFeld))].sort();
  if (neu.join(",") === global.join(",")) return;
  global = neu;
  merkeGlobaleFelder(geraetSpeicher(), profil.storage.dash, neu);
  emit();
}

/**
 * Nach der Anmeldung (oder dem Laden der Seite): Liste der Felder für alle Fächer übernehmen und den Ton aus dem Konto merken. Wird von jeder
 * Sync-Funktion der Einstellungen zuerst aufgerufen (wiederholbar). Ohne Anmeldung bleibt die Liste, wie sie ist.
 */
export function syncGlobalePrefs(user: { id?: string; prefsGlobal?: string[]; prefsKennung?: string; ton?: "an" | "aus" | null } | null) {
  const sp = geraetSpeicher();
  // geteilte Geräte: Abmelden oder andere Person löscht Werte und Marken ohne Fach-Präfix; die Kennung der Konto-Person bindet die Marke ohne Präfix
  // an diese Person (geraetPrefs.ts)
  nutzerWechsel(sp, profil.storage.dash, user ? (user.id ?? null) : null);
  merkeKennung(sp, profil.storage.dash, user?.prefsKennung ?? null);
  if (!user) return;
  setzeGlobal(user.prefsGlobal ?? []);
  // Ton: nur Fächer mit Ton schicken das Feld; null (Verwaltung aus, Sperre, Zuordnung gelöst) vergisst einen früheren Wert, sonst hielte ein altes
  // „aus“ die Musik-Welt still stumm. Fächer ohne das Feld lassen den Wert, wie er ist.
  if (user.ton === "an" || user.ton === "aus") merkeKontoTon(sp, user.ton);
  else if (user.ton === null || user.prefsGlobal?.includes("ton")) merkeKontoTon(sp, null);
}

export const istFeldGlobal = (feld: GlobalFeld): boolean => global.includes(feld);

/** Gilt die Einstellung für alle Fächer? (für den Hinweis in den Einstellungen des Fachs) */
export function useFeldGlobal(feld: GlobalFeld): boolean {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => global.includes(feld),
    () => false,
  );
}

export { kontoTon } from "./geraetPrefs";

// --- Werte aus „Mein Konto“ ------------------------------------------------------------------------------------------------

const uebernehmer = new Map<GlobalFeld, (wert: string) => void>();

/** Ein Store meldet sich an: Werte, die in „Mein Konto“ für dieses Fach geändert wurden, übernimmt er sofort (ohne neu zu senden) */
export function registriereKontoFeld(feld: GlobalFeld, uebernehmen: (wert: string) => void) {
  uebernehmer.set(feld, uebernehmen);
}

/** „Mein Konto“ nach einer Änderung: wirksame Werte dieses Fachs und welche für alle Fächer gelten (Feldnamen) */
export function meldeKontoWerte(hier: { werte: Partial<Record<string, string>>; global: readonly string[] }) {
  setzeGlobal(hier.global);
  for (const [feld, wert] of Object.entries(hier.werte)) {
    if (!istGlobalFeld(feld) || typeof wert !== "string") continue;
    if (feld === "ton") { if (wert === "an" || wert === "aus") merkeKontoTon(geraetSpeicher(), wert); continue; }
    uebernehmer.get(feld)?.(wert);
  }
}
