// Beim Abmelden: persönliche Entwürfe und Chat-Verläufe aus dem Browser löschen (gemeinsame Schul-PCs).
// Betrifft die Werkstatt (Entwürfe, KI-Verläufe) und die Sicherungen der Editoren (Pläne, Serien).
// Bei abgelaufener Sitzung (401) bleibt alles stehen – nach der neuen Anmeldung lässt es sich wiederherstellen; gelöscht wird nur beim Abmelden.

import { profil } from "@schule/kern/src/shared/profil";
let localUser = "gast";
/** angemeldete Person – Editor-Sicherungen werden je Person abgelegt */
export function setLocalUser(id: string | null): void { localUser = id ?? "gast"; }
export function localUserKey(): string { return localUser; }

const PREFIXES = [`${profil.storage.dash}-ws-draft:`, `${profil.storage.dash}-ws-chat:`, `${profil.storage.dash}-ws-chat-index:`, `${profil.storage.dash}-editor-`];

export function clearPersonalLocalData(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && PREFIXES.some((prefix) => key.startsWith(prefix))) keys.push(key);
    }
    for (const key of keys) localStorage.removeItem(key);
    // nicht gesendete Ergebnisse bleiben (sonst gingen Runden verloren), aber ohne Eingabeprotokoll
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(`${profil.storage.dot}.pendingResults.`)) continue;
      try {
        const list = JSON.parse(localStorage.getItem(key) ?? "[]") as unknown;
        if (Array.isArray(list)) localStorage.setItem(key, JSON.stringify(list.filter((item) => item && typeof item === "object").map((item) => { const { log: _log, ...rest } = item as Record<string, unknown>; return rest; })));
      } catch { /* kaputter Eintrag: die anderen trotzdem bereinigen */ }
    }
  } catch { /* Speicher gesperrt: nichts zu löschen */ }
  // Adressverlauf der Sitzung (Klassen-, Kinder- und Übungs-IDs)
  try { sessionStorage.removeItem(`${profil.storage.dot}.nav`); } catch { /* egal */ }
}
