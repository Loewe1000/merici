// Client für den Testmodus (Vertrag: src/shared/exam-types.ts, Ablauf: docs/TEST-MODUS.md).
import { apiRequest as request } from "./api";
import type {
  Exam, ExamAnswerSave, ExamAttempt, ExamOverride, ExamOverview, NewExam, StudentExamCard, StudentExamResult, StudentExamRun,
} from "./shared/exam-types";
import { mitBasis } from "@schule/kern/src/basis";

const id = (value: string) => encodeURIComponent(value);

export const examApi = {
  // Lehrkraft
  create: (body: NewExam) => request<Exam>("POST", "/api/exams", body),
  ofClass: (classId: string) => request<Exam[]>("GET", `/api/classes/${id(classId)}/exams`),
  overview: (examId: string) => request<ExamOverview>("GET", `/api/exams/${id(examId)}`),
  open: (examId: string) => request<Exam>("POST", `/api/exams/${id(examId)}/open`),
  close: (examId: string) => request<Exam>("POST", `/api/exams/${id(examId)}/close`),
  release: (examId: string) => request<Exam>("POST", `/api/exams/${id(examId)}/release`),
  override: (examId: string, studentId: string, index: number, override: ExamOverride | null) =>
    request<ExamAttempt>("PUT", `/api/exams/${id(examId)}/attempts/${id(studentId)}/override`, { index, override }),
  reviewed: (examId: string, studentId: string, reviewed: boolean) =>
    request<ExamAttempt>("PUT", `/api/exams/${id(examId)}/attempts/${id(studentId)}/reviewed`, { reviewed }),
  reset: (examId: string, studentId: string) => request<{ ok: true }>("POST", `/api/exams/${id(examId)}/attempts/${id(studentId)}/reset`),
  remove: (examId: string) => request<{ ok: true }>("DELETE", `/api/exams/${id(examId)}`),
  exportUrl: (examId: string) => mitBasis(`/api/exams/${id(examId)}/export.csv`),
  // Kind
  mine: () => request<StudentExamCard[]>("GET", "/api/my-exams"),
  start: (examId: string, code?: string) => request<StudentExamRun>("POST", `/api/exams/${id(examId)}/start`, code ? { code } : {}),
  run: (examId: string) => request<StudentExamRun>("GET", `/api/exams/${id(examId)}/run`),
  save: (examId: string, body: ExamAnswerSave) => request<{ ok: true; at: string }>("PUT", `/api/exams/${id(examId)}/answer`, body),
  submit: (examId: string) => request<{ ok: true }>("POST", `/api/exams/${id(examId)}/submit`),
  result: (examId: string) => request<StudentExamResult>("GET", `/api/exams/${id(examId)}/result`),
};
