// Aufrufe der Lehrkraft-Seite für Kurse (server/course-teacher*.ts). Vertrag: src/shared/course-teacher.ts.
import { apiRequest } from "@app/src/api";
import type {
  ClassCourseOverview, ClassCourseReleases, CourseHomework, LabResult, CourseHomeworkResult, CourseMatrix, CourseStudentTaskDetail, ReleaseRequest, ReleaseResult, SettingRequest, SettingResult, StudentCourseHomework,
} from "../../shared/course-teacher";

const enc = encodeURIComponent;
const today = () => new Date().toLocaleDateString("sv-SE");

export const courseTeacherApi = {
  releases: (classId: string) => apiRequest<ClassCourseReleases>("GET", `/api/classes/${enc(classId)}/course/releases`),
  release: (classId: string, request: ReleaseRequest) => apiRequest<ReleaseResult>("POST", `/api/classes/${enc(classId)}/course/releases`, request),
  revoke: (classId: string, request: ReleaseRequest) => apiRequest<ReleaseResult>("POST", `/api/classes/${enc(classId)}/course/releases/revoke`, request),
  /** Freies Experimentieren eines Kurses für die Klasse einschalten/ausschalten */
  labOn: (classId: string, courseId: string) => apiRequest<LabResult>("POST", `/api/classes/${enc(classId)}/course/labs`, { courseId }),
  labOff: (classId: string, courseId: string) => apiRequest<LabResult>("POST", `/api/classes/${enc(classId)}/course/labs/revoke`, { courseId }),
  /** Einstellung eines Kurses für die Klasse festlegen, value null = das Kind wählt */
  setting: (classId: string, request: SettingRequest) => apiRequest<SettingResult>("PUT", `/api/classes/${enc(classId)}/course/settings`, request),
  /** Lernstand Kurse: Matrix Kinder × Level einer Welt (ohne world: die zuletzt geübte) */
  matrix: (classId: string, world?: string) => apiRequest<CourseMatrix>("GET", `/api/classes/${enc(classId)}/course/progress${world ? `?world=${enc(world)}` : ""}`),
  detail: (classId: string, studentId: string, taskId: string) => apiRequest<CourseStudentTaskDetail>("GET", `/api/classes/${enc(classId)}/course/student/${enc(studentId)}/task/${enc(taskId)}`),
  overview: (classId: string) => apiRequest<ClassCourseOverview>("GET", `/api/classes/${enc(classId)}/course/overview`),
  homeworkList: (classId: string) => apiRequest<CourseHomework[]>("GET", `/api/classes/${enc(classId)}/course/homework?today=${today()}`),
  createHomework: (body: { classId: string; taskIds: string[]; dueDate?: string | null; note?: string; title?: string; studentIds?: string[] }) =>
    apiRequest<CourseHomeworkResult>("POST", `/api/course/homework?today=${today()}`, body),
  updateHomework: (id: string, body: { dueDate?: string | null; note?: string | null; title?: string; studentIds?: string[] }) =>
    apiRequest<CourseHomework>("PUT", `/api/course/homework/${enc(id)}?today=${today()}`, body),
  deleteHomework: (id: string) => apiRequest<{ ok: true }>("DELETE", `/api/course/homework/${enc(id)}`),
  /** Kind: eigene Level-Hausaufgaben */
  myHomework: () => apiRequest<StudentCourseHomework[]>("GET", `/api/me/course-homework?today=${today()}`),
};
