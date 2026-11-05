// Meldung „Test läuft“ (423 exam-active): der API-Client meldet sie hier, ExamGate stellt dann auf die Testseite um.
// Keine Importe aus api.ts (api.ts importiert diese Datei, sonst gäbe es einen Kreis). Einbindung: siehe ExamGate.tsx.
const EVENT = "mm-exam-active";

/** Aus dem API-Client aufrufen, wenn eine Antwort 423 mit code "exam-active" war */
export function notifyExamActive(examId: string) {
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: examId }));
}

export function onExamActive(listener: (examId: string) => void): () => void {
  const handler = (event: Event) => listener((event as CustomEvent<string>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
