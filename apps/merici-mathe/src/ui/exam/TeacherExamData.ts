// Gemeinsames für die Lehrkraft-Ansichten des Tests (Steuerseite, Nachkorrektur): Laden mit Neuladen, Zustand, Zahlen.
import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "../../api";
import { examApi } from "../../api-exam";
import type { Exam, ExamAttempt, ExamOverview, ExamState } from "../../shared/exam-types";

export const STATE_LABEL: Record<ExamState, string> = {
  planned: "Noch nicht gestartet",
  open: "Läuft",
  closed: "Beendet",
  released: "Ergebnisse freigegeben",
};

/** „1,5“ statt „1.5“ */
export const fmtPoints = (value: number) => String(Math.round(value * 100) / 100).replace(".", ",");
/** „1 Punkt“, sonst „2 Punkte“, „0,5 Punkte“ */
export const punkteText = (value: number) => `${fmtPoints(value)} ${Math.round(value * 100) === 100 ? "Punkt" : "Punkte"}`;

/** Aufgaben, in denen das Kind mindestens ein Feld ausgefüllt hat */
export const answeredCount = (attempt: ExamAttempt) => attempt.answers.filter((answer) => !!answer && answer.steps.some(Boolean)).length;

export type KidState = "none" | "writing" | "submitted";
export const kidState = (attempt: ExamAttempt | undefined): KidState => (!attempt ? "none" : attempt.submittedAt ? "submitted" : "writing");

/**
 * Test mit Versuchen laden. pollMs > 0: laufend neu laden (solange die Seite sichtbar ist), ohne die Anzeige zu leeren.
 * Fehler beim Neuladen bleiben beim alten Stand (Netz kurz weg), der erste Ladefehler wird gezeigt.
 */
export function useExamOverview(examId: string, pollMs = 0) {
  const [data, setData] = useState<ExamOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const live = useRef(true);
  const reload = useCallback(async () => {
    try {
      const next = await examApi.overview(examId);
      if (live.current) { setData(next); setError(null); }
    } catch (err) {
      if (live.current) setError((old) => old ?? errorMessage(err));
    }
  }, [examId]);
  useEffect(() => {
    live.current = true;
    setData(null);
    setError(null);
    void reload();
    return () => { live.current = false; };
  }, [reload]);
  useEffect(() => {
    if (!pollMs) return;
    const timer = window.setInterval(() => { if (document.visibilityState !== "hidden") void reload(); }, pollMs);
    return () => window.clearInterval(timer);
  }, [pollMs, reload]);
  const setExam = useCallback((exam: Exam) => setData((old) => (old ? { ...old, exam } : old)), []);
  const setAttempt = useCallback((attempt: ExamAttempt) => setData((old) => (old ? { ...old, attempts: old.attempts.map((entry) => (entry.studentId === attempt.studentId ? attempt : entry)) } : old)), []);
  return { data, error, reload, setExam, setAttempt, clearError: () => setError(null) };
}
