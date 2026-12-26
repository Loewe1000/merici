// „Fehler melden“ in einem Kurs oder Spiel: oeffne() zeigt den Dialog, danach() läuft nach dem Schließen (Spiel fortsetzen, Fokus zurück).
// danach() erst, wenn der Dialog weg ist: Vorher nimmt die Seite dahinter keinen Fokus an. Die Stelle gilt, wie sie beim Öffnen war. Der Dialog lädt erst, wenn er gebraucht wird.
// Er hängt an body: Kurse haben eigene Grundregeln für Knöpfe (.ui-root in Informatik), die ihm sonst Rand und Innenabstand nehmen.
import { lazy, Suspense, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { KursStelle, MeldendePerson } from "./KursMelden";

export type { KursStelle, MeldendePerson };
const KursMelden = lazy(() => import("./KursMelden"));

export function useKursMelden(person: MeldendePerson): { oeffne(stelle: KursStelle, danach?: () => void): void; dialog: ReactNode } {
  const [offen, setOffen] = useState<{ stelle: KursStelle; danach?: () => void } | null>(null);
  return {
    oeffne: (stelle, danach) => setOffen({ stelle, danach }),
    dialog: offen && createPortal(<Suspense fallback={null}><KursMelden stelle={offen.stelle} person={person} onClose={() => { setOffen(null); if (offen.danach) setTimeout(offen.danach); }} /></Suspense>, document.body),
  };
}
