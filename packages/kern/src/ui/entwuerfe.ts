// Ungespeicherte Änderungen, die nur als Sicherung in diesem Browser liegen: Werkstatt (Mathe, Physik) und die Editoren für Serien und Pläne. Läuft die
// Anmeldung ab, bleiben sie für dieselbe Person liegen. Beim Abmelden von Hand löscht das Fach sie (clearPersonalLocalData, geteilte Geräte), deshalb
// fragt es vorher nach (darfAbmelden), auch wenn der Editor längst zu ist. Offene Editoren melden sich zusätzlich selbst (ungespeichert.ts).
import { localUserKey } from "@app/src/ui/localData";
import { profil } from "../shared/profil";

export const WERKSTATT_OFFEN = "Änderungen an einer Übung in der Werkstatt sind noch nicht gespeichert und können beim Abmelden verloren gehen.";
export const EDITOR_OFFEN = "Änderungen an einer Aufgabenserie oder einem Trainingsplan sind noch nicht gespeichert und können beim Abmelden verloren gehen.";

/** Sätze zu den Sicherungen der angemeldeten Person in diesem Fach; nie der Inhalt, nie etwas über andere Personen am Gerät */
export function liegendeEntwuerfe(): string[] {
  const person = localUserKey();
  const arten: [string, string][] = [
    [`${profil.storage.dash}-ws-draft:${person}:`, WERKSTATT_OFFEN],
    [`${profil.storage.dash}-editor-${person}-series-`, EDITOR_OFFEN],
    [`${profil.storage.dash}-editor-${person}-plan-`, EDITOR_OFFEN],
  ];
  const texte = new Set<string>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      for (const [anfang, satz] of arten) if (key?.startsWith(anfang)) texte.add(satz);
    }
  } catch { /* Speicher gesperrt: dort liegt auch nichts */ }
  return [...texte];
}
