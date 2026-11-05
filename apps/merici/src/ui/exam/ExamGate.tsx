// Schleuse für Kinder: Solange ein Versuch läuft, zeigt Merici nur die Testseite (keine Navigation, keine Startseite).
// Einbindung in App.tsx: <ExamGate user={user}>…ganze Schüler-Oberfläche inkl. TopBar…</ExamGate> (siehe Bericht).
// Der Gate fragt beim Einhängen examApi.mine() und hört auf „423 exam-active“ (examActive.ts). Die Karten (ExamCards) starten
// einen Test über den Gate (useExam().start), damit Startseite und Testseite nahtlos wechseln.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Loading } from "@schule/kern/src/ui/common";
import type { User } from "../../shared/api-types";
import type { StudentExamRun } from "../../shared/exam-types";
import { examApi } from "../../api-exam";
import { onExamActive } from "./examActive";
import { StudentExam } from "./StudentExam";

interface ExamContextValue {
  /** Versuch ist angelegt (POST /start): ab jetzt nur noch die Testseite */
  start(run: StudentExamRun): void;
  /** zählt hoch, wenn ein Test zu Ende ist: Karten laden neu */
  version: number;
}

const ExamContext = createContext<ExamContextValue | null>(null);

export const useExam = (): ExamContextValue => useContext(ExamContext) ?? { start: () => {}, version: 0 };

export function ExamGate({ user, children }: { user: Pick<User, "id" | "role"> | null; children: ReactNode }) {
  const student = user?.role === "student";
  const [run, setRun] = useState<StudentExamRun | null>(null);
  const [checking, setChecking] = useState(student);
  const [version, setVersion] = useState(0);
  const loading = useRef<string | null>(null);

  const open = useCallback(async (examId: string) => {
    if (loading.current === examId) return;
    loading.current = examId;
    try {
      setRun(await examApi.run(examId));
    } catch {
      // Test nicht (mehr) zu holen: die Startseite zeigt den Stand
    } finally {
      loading.current = null;
    }
  }, []);

  // beim Einhängen (und bei Wechsel des Kindes): läuft schon ein Versuch? Ohne Netz bleibt die Startseite, nichts blockiert
  useEffect(() => {
    setRun(null);
    if (!student) { setChecking(false); return; }
    let alive = true;
    setChecking(true);
    examApi.mine()
      .then(async (cards) => {
        const running = cards.find((card) => card.attempt === "running" && card.state === "open");
        if (running && alive) await open(running.id);
      })
      .catch(() => {})
      .finally(() => { if (alive) setChecking(false); });
    return () => { alive = false; };
  }, [user?.id, student, open]);

  // Eine andere Anfrage wurde mit 423 abgewiesen (Test läuft, z. B. in einem zweiten Fenster)
  useEffect(() => (student ? onExamActive((examId) => { void open(examId); }) : undefined), [student, open]);

  const value = useMemo<ExamContextValue>(() => ({ start: setRun, version }), [version]);
  if (!student) return <>{children}</>;
  return (
    <ExamContext.Provider value={value}>
      {run ? <StudentExam key={run.id} run={run} onFinished={() => { setRun(null); setVersion((n) => n + 1); }} />
        : checking ? <Loading /> : children}
    </ExamContext.Provider>
  );
}
