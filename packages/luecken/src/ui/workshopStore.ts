// Stand der Werkstatt-Übungen im Browser: Versionszähler zum Abonnieren und „Runde läuft“ (Stand bleibt stehen). Ohne Bezug zur App,
// damit auch Fächer ohne Werkstatt (Informatik, Musik) den Lücken-Player nutzen können. Laden und Einhängen: workshopLoader.ts.
import { useEffect, useSyncExternalStore } from "react";

let version = 0;
const listeners = new Set<() => void>();
export const bump = () => { version++; for (const listener of [...listeners]) listener(); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const getVersion = () => version;

/** Zähler des Werkstatt-Stands: ändert sich, sobald Übungen oder Abschnitte neu eingehängt wurden (Seiten rendern dann neu) */
export const workshopVersion = getVersion;
export function useWorkshopVersion(): number {
  return useSyncExternalStore(subscribe, getVersion, getVersion);
}
/** Laufende Runden: solange eine Runde gespielt wird, bleibt der eingehängte Stand, wie er ist (ein Zurückziehen mitten in der Runde soll die Seite nicht ersetzen) */
let holds = 0;
/** was beim Freigeben nachgeholt wird (ein inzwischen eingetroffener neuer Stand) */
let deferred: (() => void) | null = null;
export const workshopHeld = () => holds > 0;
export const deferWorkshop = (run: () => void) => { deferred = run; };
/** Stand einfrieren, bis die zurückgegebene Funktion aufgerufen wird; ein inzwischen eingetroffener neuer Stand wird dann eingehängt */
export function holdWorkshop(): () => void {
  holds++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds--;
    if (holds === 0 && deferred) { const next = deferred; deferred = null; next(); }
  };
}
/** Eine Runde (Üben, Serie, Hausaufgabe) läuft, solange die Komponente eingehängt ist: der Stand bleibt stehen */
export function useWorkshopHold() {
  useEffect(() => holdWorkshop(), []);
}

