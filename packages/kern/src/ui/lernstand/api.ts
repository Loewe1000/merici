// Zugriff auf die Lernstand-Endpunkte (server/lernstand-routes.ts). Zeitraum als Voreinstellung (Schuljahr / 4 Wochen).
import { apiRequest } from "@app/src/api";
import type {
  BlockHistoryDetail, BlockStand, ClassErrorList, ClassGrid, TeacherLernstandOverview, ClassLernstand, ClassStudents, MyProgress, ProblemDetail, RangePreset, StudentMistakes, StudentProfile, TalkSheetOptions,
} from "@app/src/shared/lernstand";
import type { RunDetail } from "@app/src/shared/api-types";
import type { MyMistakeExample, MyRounds, MyTopics } from "../../shared/my-rounds";
import { mitBasis } from "../../basis";


const enc = encodeURIComponent;
const q = (preset: RangePreset, extra: Record<string, string | undefined> = {}) => {
  const params = new URLSearchParams({ zeitraum: preset });
  for (const [key, value] of Object.entries(extra)) if (value !== undefined) params.set(key, value);
  return "?" + params.toString();
};

export const lernstandApi = {
  classLernstand: (classId: string, preset: RangePreset) => apiRequest<ClassLernstand>("GET", `/api/classes/${enc(classId)}/lernstand${q(preset)}`),
  students: (classId: string, preset: RangePreset, chapter: string | null) =>
    apiRequest<ClassStudents>("GET", `/api/classes/${enc(classId)}/lernstand/kinder${q(preset, { kapitel: chapter ?? undefined })}`),
  grid: (classId: string, preset: RangePreset, chapter: string | null) =>
    apiRequest<ClassGrid>("GET", `/api/classes/${enc(classId)}/lernstand/raster${q(preset, { kapitel: chapter ?? undefined })}`),
  blockStand: (classId: string, blockId: string, preset: RangePreset, only?: readonly string[]) => apiRequest<BlockStand>("GET", `/api/classes/${enc(classId)}/lernstand/uebung/${enc(blockId)}${q(preset, { kinder: only?.length ? only.join(",") : undefined })}`),
  /** Häufige Fehler der Klasse; Auswahl: Kapitel-, Abschnittsschlüssel oder Übung (jeweils optional) */
  errors: (classId: string, preset: RangePreset, scope: { chapter?: string; section?: string; blockId?: string; /** nur diese Schüler:innen */ kids?: readonly string[]; /** bei preset "frei": ab diesem Tag (YYYY-MM-DD) */ from?: string; /** nur Runden dieser Hausaufgabe */ assignmentId?: string } = {}) =>
    apiRequest<ClassErrorList>("GET", `/api/classes/${enc(classId)}/lernstand/fehler${q(preset, { kapitel: scope.chapter, abschnitt: scope.section, uebung: scope.blockId, kinder: scope.kids?.length ? scope.kids.join(",") : undefined, von: scope.from, aufgabe: scope.assignmentId })}`),
  problem: (classId: string, blockId: string, preset: RangePreset) => apiRequest<ProblemDetail>("GET", `/api/classes/${enc(classId)}/problems/${enc(blockId)}${q(preset)}`),
  /** show: aus der gefilterten Schülerliste geöffnet, Blättern nur innerhalb dieser Liste */
  profile: (classId: string, studentId: string, preset: RangePreset, show?: "lange" | "loben") =>
    apiRequest<StudentProfile>("GET", `/api/classes/${enc(classId)}/students/${enc(studentId)}/profile${q(preset, { zeigen: show })}`),
  history: (classId: string, studentId: string, blockId: string) => apiRequest<BlockHistoryDetail>("GET", `/api/classes/${enc(classId)}/students/${enc(studentId)}/history/${enc(blockId)}`),
  mistakes: (classId: string, studentId: string, preset: RangePreset) => apiRequest<StudentMistakes>("GET", `/api/classes/${enc(classId)}/students/${enc(studentId)}/mistakes${q(preset)}`),
  logStudentPrint: (classId: string, studentId: string, preset: RangePreset) => apiRequest<{ ok: true }>("POST", `/api/classes/${enc(classId)}/students/${enc(studentId)}/export/print${q(preset)}`),
  /** Startseite: Zeitraum der häufigen Fehler wie im Lernstand (gemerkt, nicht fest „jahr“) */
  overview: (preset: RangePreset) => apiRequest<TeacherLernstandOverview>("GET", `/api/lernstand/uebersicht${q(preset)}`),
  myProgress: (preset: RangePreset) => apiRequest<MyProgress>("GET", `/api/me/progress${q(preset)}`),
  /** Kinder: „Stärken und Fehler“ (kern/server/my-rounds.ts), nur eigene Daten */
  myRounds: () => apiRequest<MyRounds>("GET", "/api/me/rounds"),
  myTopics: () => apiRequest<MyTopics>("GET", "/api/me/topics"),
  myRound: (id: string) => apiRequest<RunDetail>("GET", `/api/me/rounds/${enc(id)}`),
  myMistake: (blockId: string, code: string) => apiRequest<{ example: MyMistakeExample | null }>("GET", `/api/me/mistakes/${enc(blockId)}/${enc(code)}`),
  /** Kindersicht der Lehrkraft: „Mein Fortschritt“ eines neutralen Beispielkindes der Klasse (nur lesen) */
  classPreviewProgress: (classId: string, preset: RangePreset, niveau?: "gA" | "eA") => apiRequest<MyProgress>("GET", `/api/classes/${enc(classId)}/preview/progress${q(preset, { niveau })}`),
};

/** Download-Adressen (normaler Seitenwechsel, Cookie genügt), mit Basispfad für Links ohne fetch (kern/src/basis.ts) */
export const exportUrls = {
  classCsv: (classId: string, preset: RangePreset, level: "chapter" | "block", pseudo: boolean) =>
    mitBasis(`/api/classes/${enc(classId)}/export.csv${q(preset, { level, pseudo: pseudo ? "1" : "0" })}`),
  classPdf: (classId: string, preset: RangePreset, pseudo: boolean) => mitBasis(`/api/classes/${enc(classId)}/export.pdf${q(preset, { pseudo: pseudo ? "1" : "0" })}`),
  classXlsx: (classId: string, preset: RangePreset, pseudo: boolean) => mitBasis(`/api/classes/${enc(classId)}/export.xlsx${q(preset, { pseudo: pseudo ? "1" : "0" })}`),
  /** Excel-Liste Name und Code je Kind (Pseudonyme des Merici-Zugangs für KI-Assistenten) */
  classCodes: (classId: string) => mitBasis(`/api/classes/${enc(classId)}/codes.xlsx`),
  studentCsv: (classId: string, studentId: string, preset: RangePreset) => mitBasis(`/api/classes/${enc(classId)}/students/${enc(studentId)}/export.csv${q(preset)}`),
  talkPreview: (classId: string, studentId: string, preset: RangePreset, options: TalkSheetOptions) =>
    exportUrls.talkSheet(classId, studentId, preset, options).replace("/gespraech.pdf?", "/gespraech.png?"),
  talkSheet: (classId: string, studentId: string, preset: RangePreset, options: TalkSheetOptions) => {
    const flags: Record<string, string> = {};
    for (const [key, value] of Object.entries(options)) if (typeof value === "boolean") flags[key] = value ? "1" : "0";
    if (options.ohneKapitel.length) flags.ohne = options.ohneKapitel.join(",");
    return mitBasis(`/api/classes/${enc(classId)}/students/${enc(studentId)}/gespraech.pdf${q(preset, flags)}`);
  },
};
