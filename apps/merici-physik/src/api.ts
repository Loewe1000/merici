// Typisierter fetch-Client für die API (Vertrag: src/shared/api-types.ts).
import type { SchoolRosterResult } from "@schule/kern/src/shared/roster-types";
import type {
  PrefsResponse, PrefsUpdate,
  TourState,
  AppConfig, AssignRequest, AssignResult, AssignUndo, ClassCatalogStatus, ClassSeries, DistributeRequest, DistributeResult, OverlapRequest, OverlapResult, RecipientsChanged, StudentInfo, OwnUsage, StudentGroup, Assignment, BlockProgress, ClassInfo, ClassSharing, ClassSheet, ClassProgress, NewAssignment, NewPracticeSheet, NewFeedback, NewReport, NewSuggestion, NewWorksheet, PracticeSheet, Report,
  MyReportList, ReportKind, ReportList, ReportReply, ReportStatus, TeacherReportList, TeacherReportStatus, Role, RunDetail, AssignmentRoundState, SessionResult, SessionResultNotSaved, StudentAssignment, TeacherAssignment, TeacherDashboard, DashboardWeek, DashboardDay, User, Worksheet, ClassHighlights, LiveActivity, DashboardActivity,
  McpRoleEntry, McpScope, McpTokenCreated, McpTokenList, ItemOverview, BlockHistory, ProgressSummary, Folder, FolderMove,
  FerienApplied, FerienList, FerienPreview, InputErrorFilter, InputErrorList, RightEntry, RoleKey, RoleOverviewEntry, TeacherRight,
  KiAdminAntwort, KiAdminUpdate, KiAnbieterArt, KiModelleAntwort, KiProtokollAntwort, KiTestAntwort, KiProbeAnfrage, KiProbeAntwort, KiAntwortenListe, KiSaetzeListe, KiSatzEntscheidungErgebnis, KiSatzZurueck, KiAntwortZurueck, KiZurueckErgebnis, KiEntscheidung, KiEntscheidungErgebnis, KiKlassePause, KiStatus, KiUrteilAnfrage, KiUrteilAntwort, KindMitteilung,
  AiSettings, AiSettingsUpdate, AiUsageInfo, AiUserUsage, TextFixInfo, WorkshopChatEvent, WorkshopChatRequest, WorkshopChatResponse, WorkshopImageInfo,
  WorkshopBlockDetail, WorkshopBlockReport, WorkshopBlockSummary, WorkshopPublishedBundle, WorkshopSection, WorkshopStatus, WorkshopTestReport,
} from "./shared/api-types";
import type { ClassYearStats, SchoolLive, SchoolOverview, SchoolSection, SchoolView } from "@schule/kern/src/shared/admin-school";
import type { ClassPreviewHome } from "@schule/kern/src/shared/class-preview";
import type { EntwurfListe, EntwurfRequest, EntwurfResult, PublishedList } from "@schule/kern/src/shared/entwurf";
import type { ReviewAspect, ReviewBadges, ReviewFilter, ReviewMark, ReviewOverview, ReviewUnit } from "@schule/luecken/src/shared/review";
import type { Level } from "./content/types";
import { profil } from "@schule/kern/src/shared/profil";

/** Fehler aus der API mit deutscher, anzeigbarer Meldung. */
export class ApiError extends Error {
  /** HTTP-Status, 0 = keine Verbindung */
  status: number;
  /** Server nicht erreichbar (Netzwerkfehler oder Proxy ohne Server dahinter) */
  offline: boolean;
  /** JSON-Body der Fehlerantwort (neben `error` z. B. `conflict` bei Versionskonflikten der Werkstatt) */
  body?: Record<string, unknown>;

  constructor(message: string, status: number, offline = false, body?: Record<string, unknown>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.offline = offline;
    this.body = body;
  }
}

export const OFFLINE_MESSAGE = `Der ${profil.name}-Server ist gerade nicht erreichbar. Prüfe die Internetverbindung und versuch es gleich nochmal.`;

/** Link für die Anmeldung über IServ (normaler Seitenwechsel, kein fetch). */
export const ISERV_LOGIN_URL = "/auth/iserv/login";

let unauthorizedHandler: ((code?: string) => void) | null = null;

/**
 * Sitzungs-Epoche: steigt bei Abmelden, Anmelden und abgelaufener Sitzung. Hintergrund-Sendungen (Pause sichern,
 * liegengebliebene Ergebnisse) merken sich die Epoche beim Start und hören auf, sobald sie wechselt – sonst könnten
 * Daten eines Kindes mit dem Cookie des nächsten Kindes gesendet werden (gemeinsamer Schul-PC).
 */
let sessionEpoch = 0;
/** Person dieses Tabs: geht bei ändernden Anfragen als X-MM-User mit (der Server lehnt ab, wenn die Sitzung inzwischen einer anderen Person gehört) */
let requestUser: string | null = null;
export function setRequestUser(id: string | null) { requestUser = id; }
export const currentRequestUser = () => requestUser;
/** Kopfzeilen für ändernde Anfragen im Namen von `user` */
export function userHeaders(user: string | null = requestUser): Record<string, string> { return user ? { "X-MM-User": user } : {}; }
export const currentSessionEpoch = () => sessionEpoch;
export function bumpSessionEpoch() { sessionEpoch += 1; }

/** Wird aufgerufen, wenn eine Anfrage mit 401 abgelehnt wird (Sitzung abgelaufen → ausgeloggt). */
/** Handler für 401; `code` aus der Server-Antwort: "other-account" (anderes Konto am Gerät) oder "signed-out" */
export function setUnauthorizedHandler(handler: ((code?: string) => void) | null) {
  unauthorizedHandler = handler;
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

async function request<T>(method: Method, path: string, body?: unknown, options: { quiet401?: boolean; cache?: RequestCache; signal?: AbortSignal; asUser?: string } = {}): Promise<T> {
  const who = path === "/api/me" || path === "/api/config" ? {} : userHeaders(options.asUser ?? requestUser);
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      credentials: "same-origin",
      cache: options.cache,
      signal: options.signal,
      headers: body === undefined ? { Accept: "application/json", ...who } : { Accept: "application/json", "Content-Type": "application/json", ...who },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    // vom Aufrufer abgebrochen (AbortController): kein „Server nicht erreichbar“
    if (options.signal?.aborted || (error as Error)?.name === "AbortError") throw new DOMException("Abgebrochen", "AbortError");
    throw new ApiError(OFFLINE_MESSAGE, 0, true);
  }

  const isJson = (response.headers.get("content-type") ?? "").includes("application/json");
  let data: unknown = null;
  if (isJson) {
    try { data = await response.json(); } catch { data = null; }
  }

  if (response.ok) {
    if (!isJson) throw new ApiError(OFFLINE_MESSAGE, response.status, true);
    return data as T;
  }
  throw responseError(response, data, options.quiet401);
}

/** Fehlerantwort (Status + JSON) in einen ApiError übersetzen; 401 meldet die abgelaufene Sitzung */
function responseError(response: Response, data: unknown, quiet401?: boolean): ApiError {
  if (response.status === 401) bumpSessionEpoch();
  const serverMessage = data && typeof data === "object" && "error" in data && typeof (data as { error: unknown }).error === "string"
    ? (data as { error: string }).error
    : null;
  const serverCode = data && typeof data === "object" && "code" in data && typeof (data as { code: unknown }).code === "string" ? (data as { code: string }).code : undefined;
  if (response.status === 401 && !quiet401) unauthorizedHandler?.(serverCode);

  if (serverMessage) return new ApiError(serverMessage, response.status, false, data as Record<string, unknown>);
  // Kein JSON-Fehler: z. B. der Vite-Proxy antwortet mit 500/502, wenn der Server nicht läuft.
  if (response.status >= 500 || response.status === 404) return new ApiError(OFFLINE_MESSAGE, response.status, true);
  if (response.status === 401) return new ApiError("Du bist nicht mehr angemeldet. Bitte melde dich neu an.", 401);
  if (response.status === 403) return new ApiError("Dafür fehlt dir die Berechtigung.", 403);
  return new ApiError(`Da ist etwas schiefgelaufen (Fehler ${response.status}).`, response.status);
}

/**
 * KI-Chat mit Live-Ansicht: der Server schickt je Zeile ein Ereignis (WorkshopChatEvent); `onEvent` bekommt Runden, Schritte und
 * Text-Stücke, das Ergebnis ist die fertige Antwort (Ereignis „done“).
 */
async function chatStream(input: WorkshopChatRequest, signal: AbortSignal | undefined, onEvent: (event: WorkshopChatEvent) => void): Promise<WorkshopChatResponse> {
  let response: Response;
  try {
    response = await fetch("/api/workshop/ai/chat", {
      method: "POST", credentials: "same-origin", signal,
      headers: { Accept: "application/x-ndjson", "Content-Type": "application/json", ...userHeaders(requestUser) },
      body: JSON.stringify(input),
    });
  } catch (error) {
    if (signal?.aborted || (error as Error)?.name === "AbortError") throw new DOMException("Abgebrochen", "AbortError");
    throw new ApiError(OFFLINE_MESSAGE, 0, true);
  }
  if (!(response.headers.get("content-type") ?? "").includes("ndjson") || !response.body) {
    // Fehler vor dem Start (Rechte, Anmeldung …) kommen als JSON
    let data: unknown = null;
    try { data = await response.json(); } catch { data = null; }
    throw responseError(response, data);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const handle = (line: string): WorkshopChatResponse | undefined => {
    if (!line.trim()) return undefined;
    let event: WorkshopChatEvent | { t: "ping" };
    try { event = JSON.parse(line); } catch { return undefined; }
    if (event.t === "ping") return undefined;
    if (event.t === "done") return event.response;
    if (event.t === "error") throw new ApiError(event.error, event.status);
    onEvent(event);
    return undefined;
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = buffer.indexOf("\n")) >= 0) {
        const result = handle(buffer.slice(0, nl));
        buffer = buffer.slice(nl + 1);
        if (result) return result;
      }
    }
    const last = handle(buffer);
    if (last) return last;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (signal?.aborted || (error as Error)?.name === "AbortError") throw new DOMException("Abgebrochen", "AbortError");
    throw new ApiError("Die Verbindung zur KI ist abgebrochen. Bitte versuch es nochmal.", 0, true);
  }
  throw new ApiError("Die Verbindung zur KI ist abgebrochen. Bitte versuch es nochmal.", 0, true);
}

/** Einfache Anfragen für Module mit eigenem Vertrag (z. B. Lernstand, packages/kern/src/ui/lernstand/api.ts) */
export const apiRequest = <T,>(method: Method, path: string, body?: unknown) => request<T>(method, path, body);

export const api = {
  config: () => request<AppConfig>("GET", "/api/config"),

  /** Angemeldete Person oder null, wenn niemand angemeldet ist. */
  me: async (): Promise<User | null> => {
    try {
      return await request<User>("GET", "/api/me", undefined, { quiet401: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  },

  /** Einstieg (Tour) merken: später · nicht mehr fragen · angesehen */
  setTour: (state: TourState) => request<{ ok: true }>("PUT", "/api/me/tour", { state }),
  /** Persönliche Einstellungen: Anordnung des Tastenfelds (Standard „block“) */
  markTourSeen: (id: string) => request<{ toursSeen: string[] }>("PUT", "/api/me/tours-seen", { id }),
  setPrefs: (prefs: PrefsUpdate) => request<PrefsResponse>("PUT", "/api/me/prefs", prefs),
  // vorher das Gerät für Mitteilungen abmelden (geteiltes iPad): kern/src/push.ts
  logout: async () => { await (await import("@schule/kern/src/push")).forgetPushDevice(); return request<{ ok: true }>("POST", "/api/logout"); },
  demoLogin: (role: Role) => request<User>("POST", "/api/demo-login", { role }),

  classes: () => request<ClassInfo[]>("GET", "/api/classes"),
  createClass: (input: { name: string; grade: number | null; level?: "gA" | "eA" | null }) => request<ClassInfo>("POST", "/api/classes", input),
  /** „Ich unterrichte hier …“ – Klasse ohne Betreuung übernehmen */
  claimClass: (classId: string) => request<ClassInfo>("POST", `/api/classes/${encodeURIComponent(classId)}/claim`),
  /** Betreuung beenden (Daten bleiben, bis jemand übernimmt) */
  releaseClass: (classId: string) => request<ClassInfo>("POST", `/api/classes/${encodeURIComponent(classId)}/release`),
  /** Klasse aus der eigenen Liste aus-/einblenden (nur Anzeige) */
  setClassHidden: (classId: string, hidden: boolean) => request<ClassInfo>("PUT", `/api/classes/${encodeURIComponent(classId)}/hidden`, { hidden }),
  /** Unterrichtstage der Klasse setzen (1 = Mo … 5 = Fr; owner/shared-edit) */
  setLessonDays: (classId: string, days: number[]) => request<ClassInfo>("PUT", `/api/classes/${encodeURIComponent(classId)}/lesson-days`, { days }),
  setClassLevel: (classId: string, level: "gA" | "eA" | null) => request<ClassInfo>("PUT", `/api/classes/${encodeURIComponent(classId)}/level`, { level }),
  setClassGrade: (classId: string, grade: number | null) => request<ClassInfo>("PUT", `/api/classes/${encodeURIComponent(classId)}/grade`, { grade }),
  /** von Hand angelegte Klasse löschen (nur Owner) */
  deleteClass: (classId: string) => request<{ ok: true }>("DELETE", `/api/classes/${encodeURIComponent(classId)}`),
  classSharing: (classId: string) => request<ClassSharing>("GET", `/api/classes/${encodeURIComponent(classId)}/sharing`),
  setClassShare: (classId: string, teacherId: string, access: "view" | "edit" | null) =>
    request<ClassSharing>("PUT", `/api/classes/${encodeURIComponent(classId)}/sharing`, { teacherId, access }),
  transferClass: (classId: string, teacherId: string) => request<ClassInfo>("POST", `/api/classes/${encodeURIComponent(classId)}/transfer`, { teacherId }),
  /** Kindersicht einer Klasse (Vorschau): Startseite eines neutralen Beispielkindes, reines Lesen */
  classPreviewHome: (classId: string) => request<ClassPreviewHome>("GET", `/api/classes/${encodeURIComponent(classId)}/preview/home`),
  classPreviewSeries: (classId: string, worksheetId: string) => request<Worksheet>("GET", `/api/classes/${encodeURIComponent(classId)}/preview/series/${encodeURIComponent(worksheetId)}`),
  classProgress: (classId: string, today?: string) =>
    request<ClassProgress>("GET", `/api/classes/${encodeURIComponent(classId)}/progress${today ? "?today=" + encodeURIComponent(today) : ""}`),
  /** Runden eines Kindes in einem Block mit Protokoll der Lösungsversuche (Lehrkraft; neueste zuerst) */
  studentRuns: (classId: string, studentId: string, filter: { blockId: string } | { worksheetId: string } | { planId: string; entry: string }) =>
    request<RunDetail[]>("GET", `/api/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}/runs?${
      "blockId" in filter ? "blockId=" + encodeURIComponent(filter.blockId)
      : "worksheetId" in filter ? "worksheetId=" + encodeURIComponent(filter.worksheetId)
      : `planId=${encodeURIComponent(filter.planId)}&entry=${encodeURIComponent(filter.entry)}`}`),
  /** Übersicht je Trainingsplan bzw. Aufgabenserie in einer Klasse (Kinder × Zeilen bzw. Aufgaben) */
  planOverview: (classId: string, sheetId: string, today: string) =>
    request<ItemOverview>("GET", `/api/classes/${encodeURIComponent(classId)}/plans/${encodeURIComponent(sheetId)}/overview?today=${encodeURIComponent(today)}`),
  seriesOverview: (classId: string, worksheetId: string, today: string) =>
    request<ItemOverview>("GET", `/api/classes/${encodeURIComponent(classId)}/series/${encodeURIComponent(worksheetId)}/overview?today=${encodeURIComponent(today)}`),
  dashboard: (active?: "today" | "week" | "month" | "all" | "4w" | "jahr") => request<TeacherDashboard>("GET", "/api/dashboard" + (active ? `?aktiv=${active}` : "")),
  dashboardWeek: (weeksBack: number) => request<DashboardWeek>("GET", `/api/dashboard/week?zurueck=${weeksBack}`),
  classWeek: (classId: string, weeksBack: number) => request<DashboardWeek>("GET", `/api/classes/${encodeURIComponent(classId)}/week?zurueck=${weeksBack}`),
  /** Säule in „Diese Woche“ antippen: wer an diesem Tag geübt hat (alle eigenen Klassen bzw. eine Klasse) */
  dashboardDay: (date: string) => request<DashboardDay>("GET", `/api/dashboard/day?datum=${encodeURIComponent(date)}`),
  classDay: (classId: string, date: string) => request<DashboardDay>("GET", `/api/classes/${encodeURIComponent(classId)}/day?datum=${encodeURIComponent(date)}`),
  /** „Gerade aktiv“: übt gerade / eben online – alle eigenen Klassen bzw. eine Klasse (server/live.ts) */
  /** letzte Runden einer Klasse („Zuletzt geübt“ auf der Klassen-Übersicht) */
  classYear: (classId: string) => request<ClassYearStats>("GET", `/api/classes/${encodeURIComponent(classId)}/jahr`),
  classRecent: (classId: string) => request<DashboardActivity[]>("GET", `/api/classes/${encodeURIComponent(classId)}/recent`),
  live: (classId?: string) => request<LiveActivity>("GET", classId ? `/api/classes/${encodeURIComponent(classId)}/live` : "/api/live"),
  /** Namenssperre für Aufgaben dieser Klasse (nur fiktive Namen, siehe src/content/names.ts) */
  classNameGuard: async (classId: string) => (await request<{ names: string[] }>("GET", `/api/classes/${encodeURIComponent(classId)}/name-guard`)).names,
  classHighlights: (classId: string, active?: "today" | "week" | "month" | "all" | "4w" | "jahr") =>
    request<ClassHighlights>("GET", `/api/classes/${encodeURIComponent(classId)}/highlights` + (active ? `?aktiv=${active}` : "")),

  /** Aufgabenserien (intern Übungsblätter: konkrete Aufgaben) */
  worksheets: () => request<Worksheet[]>("GET", "/api/worksheets"),
  worksheet: (id: string) => request<Worksheet>("GET", `/api/worksheets/${encodeURIComponent(id)}`),
  publicWorksheet: (slug: string) => request<Worksheet>("GET", `/api/worksheets/public/${encodeURIComponent(slug)}`, undefined, { quiet401: true, cache: "no-store" }),
  createWorksheet: (input: NewWorksheet) => request<Worksheet>("POST", "/api/worksheets", input),
  /** version = updatedAt beim Lesen: inzwischen anderswo gespeichert → 409 statt Überschreiben */
  updateWorksheet: (id: string, input: NewWorksheet, version?: string) =>
    request<Worksheet>("PUT", `/api/worksheets/${encodeURIComponent(id)}${version ? `?version=${encodeURIComponent(version)}` : ""}`, input),
  deleteWorksheet: (id: string) => request<{ ok: true }>("DELETE", `/api/worksheets/${encodeURIComponent(id)}`),
  /** Ordner der Lehrkraft (gemeinsam für Aufgabenserien und Trainingspläne) */
  folders: () => request<Folder[]>("GET", "/api/folders"),
  createFolder: (name: string, parentId: string | null = null) => request<Folder>("POST", "/api/folders", { name, parentId }),
  /** Ordner in einen anderen Ordner hängen (null = oberste Ebene); höchstens 3 Ebenen, keine Zyklen */
  moveFolder: (id: string, parentId: string | null) => request<Folder>("PUT", `/api/folders/${encodeURIComponent(id)}/parent`, { parentId }),
  renameFolder: (id: string, name: string) => request<Folder>("PUT", `/api/folders/${encodeURIComponent(id)}`, { name }),
  /** Unterordner und Inhalt wandern eine Ebene nach oben */
  deleteFolder: (id: string) => request<{ ok: true; series: number; plans: number; folders: number }>("DELETE", `/api/folders/${encodeURIComponent(id)}`),
  moveToFolder: (move: FolderMove) => request<{ moved: number }>("POST", "/api/folders/move", move),
  importRoster: (classId: string, csv: string) => request<{ added: number }>("POST", `/api/classes/${encodeURIComponent(classId)}/roster`, { csv }),
  /** Kind aus der Klasse nehmen (Daten bleiben am Konto), Herausgenommene, wieder aufnehmen; ganz löschen nur Admins */
  removeFromClass: (classId: string, studentId: string) => request<{ ok: true }>("DELETE", `/api/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}`),
  removedStudents: (classId: string) => request<{ id: string; name: string; removedAt: string }[]>("GET", `/api/classes/${encodeURIComponent(classId)}/removed`),
  restoreStudent: (classId: string, studentId: string) => request<{ ok: true }>("POST", `/api/classes/${encodeURIComponent(classId)}/removed/${encodeURIComponent(studentId)}/restore`, {}),
  deleteStudent: (studentId: string) => request<{ ok: true; name: string }>("DELETE", `/api/admin/students/${encodeURIComponent(studentId)}`),

  studentAssignments: () => request<StudentAssignment[]>("GET", "/api/assignments"),
  /** Stand der gerade gespielten Zuweisung (auch zurückgezogen/gelöscht) für den Ergebnisbildschirm */
  assignmentState: (id: string) => request<AssignmentRoundState>("GET", `/api/assignments/${encodeURIComponent(id)}/state`),
  teacherAssignments: () => request<TeacherAssignment[]>("GET", "/api/assignments"),
  createAssignment: (input: NewAssignment) => request<Assignment>("POST", "/api/assignments", input),
  deleteAssignment: (id: string) => request<{ ok: true }>("DELETE", `/api/assignments/${encodeURIComponent(id)}`),
  /** Termin einer Hausaufgabe ändern (einzelne Zuweisung bzw. Hausaufgabe aus mehreren Teilen) */
  setAssignmentDue: (id: string, dueDate: string) => request<{ ok: true }>("PUT", `/api/assignments/${encodeURIComponent(id)}/due`, { dueDate }),
  setGroupDue: (id: string, dueDate: string) => request<{ ok: true }>("PUT", `/api/groups/${encodeURIComponent(id)}/due`, { dueDate }),
  /** „Kinder ändern …“ an einer Hausaufgabe für einzelne Kinder (neue vollständige Liste) */
  setRecipients: (target: { assignmentId: string } | { groupId: string }, studentIds: string[]) =>
    request<RecipientsChanged>("PUT", "assignmentId" in target ? `/api/assignments/${encodeURIComponent(target.assignmentId)}/recipients` : `/api/groups/${encodeURIComponent(target.groupId)}/recipients`, { studentIds }),
  /** Kinder einer Klasse (Lehrkraft) */
  classStudents: (classId: string) => request<StudentInfo[]>("GET", `/api/classes/${encodeURIComponent(classId)}/students`),
  /** Welche Kinder haben dasselbe schon als offene Hausaufgabe? */
  assignOverlap: (input: OverlapRequest) => request<OverlapResult>("POST", "/api/assign/overlap", input),

  /** Aufgaben verteilen (älteres Format): mehrere Übungen als Hausaufgabe, zum Üben freigeben oder als Übungsblatt */
  assign: (input: AssignRequest) => request<AssignResult>("POST", "/api/assign", input),
  /** Verteilen nach dem neuen Modell: Übungen, Aufgabenserie oder Trainingsplan – freigeben oder als Hausaufgabe */
  distribute: (input: DistributeRequest) => request<DistributeResult>("POST", "/api/assign/distribute", input),
  /** Freigabe einer Aufgabenserie bzw. eines Trainingsplans zurücknehmen */
  revokeItem: (classId: string, item: { worksheetId: string } | { sheetId: string }) =>
    request<{ removed: number; undo: AssignUndo }>("POST", "/api/assign/revoke", { classId, ...item }),
  /** Stand eigener Aufgabenserien und Trainingspläne je Klasse */
  assignUsage: (today: string) => request<OwnUsage>("GET", `/api/assign/usage?today=${encodeURIComponent(today)}`),
  /** Hausaufgabe aus mehreren Teilen löschen (Lehrkraft) */
  deleteGroup: (id: string) => request<{ ok: true }>("DELETE", `/api/groups/${encodeURIComponent(id)}`),
  /** Schüler:in: Hausaufgaben aus mehreren Teilen (Kapitel, Auswahl, Trainingsplan) */
  myGroups: () => request<StudentGroup[]>("GET", "/api/groups"),
  myGroup: (id: string) => request<StudentGroup>("GET", `/api/groups/${encodeURIComponent(id)}`),
  /** Schüler:in: freigegebene Aufgabenserien */
  mySeries: () => request<ClassSeries[]>("GET", "/api/my-series"),
  undoAssign: (undo: AssignUndo) => request<{ ok: true }>("POST", "/api/assign/undo", undo),
  revokeRelease: (classId: string, blockIds: string[]) => request<{ removed: number; undo: AssignUndo }>("POST", "/api/assign/revoke", { classId, blockIds }),
  /** Stand je Übung in der Klasse (HA, frei, Blatt); today = Datum des Browsers (für „offen“) */
  assignStatus: (classId: string, today: string) =>
    request<ClassCatalogStatus>("GET", `/api/assign/status/${encodeURIComponent(classId)}?today=${encodeURIComponent(today)}`),

  /** Trainingspläne (intern Übungsseiten): öffentlich (ohne Anmeldung; immer frisch, damit Änderungen/Zurückziehen sofort wirken) und Verwaltung durch die Lehrkraft */
  publicSheet: (slug: string) => request<PracticeSheet>("GET", `/api/sheets/public/${encodeURIComponent(slug)}`, undefined, { quiet401: true, cache: "no-store" }),
  sheets: () => request<PracticeSheet[]>("GET", "/api/sheets"),
  /** Kinder-Ansicht eines Plans (für die Vorschau der Lehrkraft) */
  sheetKidsView: (id: string) => request<PracticeSheet>("GET", `/api/sheets/${encodeURIComponent(id)}/kids`),
  createSheet: (input: NewPracticeSheet) => request<PracticeSheet>("POST", "/api/sheets", input),
  updateSheet: (id: string, input: NewPracticeSheet, version?: string) =>
    request<PracticeSheet>("PUT", `/api/sheets/${encodeURIComponent(id)}${version ? `?version=${encodeURIComponent(version)}` : ""}`, input),
  /** Übungsseite für Klassen freigeben (freiwilliges Üben, kein To-do) – setzt die Freigaben der angemeldeten Lehrkraft */
  setSheetClasses: (id: string, classIds: string[]) => request<PracticeSheet>("PUT", `/api/sheets/${encodeURIComponent(id)}/classes`, { classIds }),
  /** Schüler:in: Seiten, die einer eigenen Klasse freigegeben sind */
  mySheets: () => request<ClassSheet[]>("GET", "/api/my-sheets"),
  mySheet: (sheetId: string) => request<PracticeSheet>("GET", `/api/my-sheets/${encodeURIComponent(sheetId)}`),
  deleteSheet: (id: string) => request<{ ok: true }>("DELETE", `/api/sheets/${encodeURIComponent(id)}`),

  /** „Ergibt keinen Sinn?“ melden – auch ohne Anmeldung (öffentliche Seiten) */
  sendReport: (input: NewReport) => request<{ ok: true; id: string }>("POST", "/api/reports", input, { quiet401: true }),
  /** nur Admins: Rückmeldungen lesen und bearbeiten */
  reports: (filter: { kind?: ReportKind; status?: ReportStatus; category?: string } = {}) => {
    const params = new URLSearchParams();
    if (filter.kind) params.set("kind", filter.kind);
    if (filter.status) params.set("status", filter.status);
    if (filter.category) params.set("category", filter.category);
    const query = params.toString();
    return request<ReportList>("GET", "/api/reports" + (query ? "?" + query : ""));
  },
  reportCount: () => request<{ newCount: number; newSuggestions: number; newFeedback: number }>("GET", "/api/reports/count"),
  /** Schulferien als [von, bis, Name] (öffentlich; der Schulkalender im Browser nutzt sie) */
  ferienCalendar: () => request<[string, string, string][]>("GET", "/api/calendar/ferien"),
  /** nur Admins: Ferien in der Datenbank, Vorschau von OpenHolidays, Übernehmen */
  /** Schulüberblick (nur Admins): Zahlen der ganzen Schule ohne Namen von Kindern */
  schoolOverview: () => request<SchoolOverview>("GET", "/api/admin/schule"),
  /** „Letzte Aktivität“ im Schulüberblick: wer übt gerade (ganze Schule) und die letzten 24 Stunden, nur Zahlen */
  schoolLive: () => request<SchoolLive>("GET", "/api/admin/schule/live"),
  /** welche Abschnitte der Admin ausgeblendet hat (serverseitig, gilt auf jedem Gerät) */
  schoolView: () => request<SchoolView>("GET", "/api/admin/schule/ansicht"),
  saveSchoolView: (hidden: readonly SchoolSection[]) => request<SchoolView>("PUT", "/api/admin/schule/ansicht", { hidden }),
  ferien: () => request<FerienList>("GET", "/api/admin/ferien"),
  ferienPreview: () => request<FerienPreview>("POST", "/api/admin/ferien/preview", {}),
  ferienApply: () => request<FerienApplied>("POST", "/api/admin/ferien/apply", {}),
  /** Schul-Import der Admins: CSV mit Spalte „Klasse“ (Vorschau speichert nichts) */
  schoolRosterPreview: (csv: string) => request<SchoolRosterResult>("POST", "/api/admin/roster/preview", { csv }),
  schoolRosterApply: (csv: string) => request<SchoolRosterResult>("POST", "/api/admin/roster/apply", { csv }),
  /** nur Admins: falsche Eingaben aller Runden, anonym gruppiert (Fehler-Auswertung) */
  inputErrors: (filter: InputErrorFilter = {}) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filter)) if (value !== undefined && value !== "" && value !== false) params.set(key, value === true ? "1" : String(value));
    const query = params.toString();
    return request<InputErrorList>("GET", "/api/admin/errors" + (query ? "?" + query : ""));
  },
  /** nur Admins: Prüfung der Aufgaben (Übersicht, Einheit, Häkchen) */
  reviewOverview: (filter: ReviewFilter = {}) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filter)) if (value !== undefined && value !== "") params.set(key, String(value));
    const query = params.toString();
    return request<ReviewOverview>("GET", "/api/admin/reviews" + (query ? "?" + query : ""));
  },
  reviewUnit: (blockId: string, level: Level) => request<ReviewUnit>("GET", `/api/admin/reviews/${encodeURIComponent(blockId)}/${level}`),
  reviewNext: (after: { blockId: string; level: Level } | null, filter: Pick<ReviewFilter, "grade" | "chapter"> = {}) => {
    const params = new URLSearchParams();
    if (after) { params.set("blockId", after.blockId); params.set("level", String(after.level)); }
    if (filter.grade) params.set("grade", String(filter.grade));
    if (filter.chapter) params.set("chapter", filter.chapter);
    return request<{ next: { blockId: string; level: Level } | null }>("GET", "/api/admin/reviews/next?" + params.toString());
  },
  setReview: (blockId: string, level: Level, aspect: ReviewAspect, input: { status: ReviewMark; note?: string | null; ticket?: boolean; sample?: number }) =>
    request<ReviewUnit>("PUT", `/api/admin/reviews/${encodeURIComponent(blockId)}/${level}/${aspect}`, input),
  clearReview: (blockId: string, level: Level, aspect?: ReviewAspect) =>
    request<ReviewUnit>("DELETE", `/api/admin/reviews/${encodeURIComponent(blockId)}/${level}${aspect ? "/" + aspect : ""}`),
  /** Lehrkräfte: geprüfte Stufen je Übung */
  /** nur Admins: Recht „Aufgaben prüfen“ (und künftige Rechte) je Lehrkraft */
  roleOverview: () => request<RoleOverviewEntry[]>("GET", "/api/admin/roles"),
  setRole: (teacherId: string, role: Exclude<RoleKey, "admin">, granted: boolean) => request<RoleOverviewEntry[]>("PUT", `/api/admin/roles/${encodeURIComponent(teacherId)}`, { role, granted }),
  // Entwürfe (Kapitel/Übungen, die erst nach „Veröffentlichen“ für alle da sind): Liste der Veröffentlichten (öffentlich), Verwaltung
  contentPublished: (signal?: AbortSignal) => request<PublishedList>("GET", "/api/content/published", undefined, { quiet401: true, cache: "no-store", signal }),
  contentDrafts: () => request<EntwurfListe>("GET", "/api/admin/content/drafts"),
  publishContent: (input: EntwurfRequest) => request<EntwurfResult>("POST", "/api/admin/content/publish", input),
  unpublishContent: (input: EntwurfRequest) => request<EntwurfResult>("POST", "/api/admin/content/unpublish", input),
  rightEntries: (right: TeacherRight = "review") => request<RightEntry[]>("GET", "/api/admin/rights?right=" + right),
  // Aufgaben-Werkstatt (server/workshop.ts): Übungen als Vorlagen
  /** Autor:in: eigene Übungen; Moderation/Admin: alle (optional nach Stand) */
  workshopBlocks: (status?: WorkshopStatus) => request<WorkshopBlockSummary[]>("GET", "/api/workshop/blocks" + (status ? "?status=" + status : "")),
  workshopBlock: (id: string, version?: number) => request<WorkshopBlockDetail>("GET", `/api/workshop/blocks/${encodeURIComponent(id)}` + (version ? "?version=" + version : "")),
  /** fromBuiltin/replace nur Admin; ohne template entsteht ein kleines Gerüst */
  createWorkshopBlock: (input: { title: string; sectionId?: string; template?: unknown; fromBuiltin?: string; replace?: boolean; notation?: "tex" | "typst" }) => request<WorkshopBlockDetail>("POST", "/api/workshop/blocks", input),
  /** neue Version speichern (nie überschreiben) */
  saveWorkshopVersion: (id: string, template: unknown, note?: string, baseVersion?: number) => request<WorkshopBlockDetail>("PUT", `/api/workshop/blocks/${encodeURIComponent(id)}`, { template, ...(note ? { note } : {}), ...(baseVersion ? { baseVersion } : {}) }),
  /** Prüflauf; ohne template die neueste gespeicherte Version (Ergebnis wird gemerkt) */
  testWorkshop: (id: string, template?: unknown, signal?: AbortSignal) => request<WorkshopTestReport>("POST", `/api/workshop/blocks/${encodeURIComponent(id)}/test`, template === undefined ? {} : { template }, { signal }),
  submitWorkshop: (id: string, signal?: AbortSignal) => request<WorkshopBlockDetail>("POST", `/api/workshop/blocks/${encodeURIComponent(id)}/submit`, {}, { signal }),
  /** Moderation/Admin; version fehlt = neueste */
  publishWorkshop: (id: string, version?: number, confirm = false, signal?: AbortSignal) => request<WorkshopBlockDetail>("POST", `/api/workshop/blocks/${encodeURIComponent(id)}/publish`, { ...(version ? { version } : {}), ...(confirm ? { confirm: true } : {}) }, { signal }),
  /** confirm: trotz Nutzung (Hausaufgaben, Freigaben, Serien, Pläne) zurückziehen */
  unpublishWorkshop: (id: string, confirm = false) => request<WorkshopBlockDetail>("POST", `/api/workshop/blocks/${encodeURIComponent(id)}/unpublish`, confirm ? { confirm: true } : {}),
  /** Meldungen („Ergibt keinen Sinn?“) zu einer Übung – Autor:in und Moderation */
  workshopBlockReports: (id: string) => request<WorkshopBlockReport[]>("GET", `/api/workshop/blocks/${encodeURIComponent(id)}/reports`),
  /** Meldungen zu einer Übung als gelesen markieren (danach zählt `newReports` ab 0) */
  markWorkshopReportsSeen: (id: string) => request<{ newReports: number }>("POST", `/api/workshop/blocks/${encodeURIComponent(id)}/reports/seen`, {}),
  commentWorkshop: (id: string, text: string) => request<WorkshopBlockDetail>("POST", `/api/workshop/blocks/${encodeURIComponent(id)}/comments`, { text }),
  deleteWorkshop: (id: string) => request<{ ok: true }>("DELETE", `/api/workshop/blocks/${encodeURIComponent(id)}`),
  /** Themen-Moderation/Admin */
  moveWorkshop: (id: string, sectionId: string) => request<WorkshopBlockDetail>("PUT", `/api/workshop/blocks/${encodeURIComponent(id)}/section`, { sectionId }),
  workshopSections: () => request<WorkshopSection[]>("GET", "/api/workshop/sections"),
  createWorkshopSection: (input: { chapterId: string; afterId: string | null; title: string }) => request<WorkshopSection>("POST", "/api/workshop/sections", input),
  renameWorkshopSection: (id: string, title: string) => request<WorkshopSection>("PATCH", `/api/workshop/sections/${encodeURIComponent(id)}`, { title }),
  deleteWorkshopSection: (id: string) => request<{ ok: true }>("DELETE", `/api/workshop/sections/${encodeURIComponent(id)}`),
  /** zurückgezogene Werkstatt-Übungen (nur Lehrkräfte): Titel „… (zurückgezogen)“ für die Editoren */
  withdrawnBlocks: () => request<{ id: string; title: string }[]>("GET", "/api/withdrawn-blocks"),
  /** öffentlich (auch ohne Anmeldung): freigegebene Übungen und Abschnitte */
  workshopPublished: (signal?: AbortSignal) => request<WorkshopPublishedBundle>("GET", "/api/workshop/published", undefined, { quiet401: true, signal }),
  // KI der Werkstatt (server/workshop-ai.ts)
  /** mit signal (AbortController) bricht „Abbrechen“ wirklich ab: der Server stoppt die KI-Aufrufe und löst die Sperre; wirft dann DOMException AbortError */
  workshopChat: (input: WorkshopChatRequest, signal?: AbortSignal) => request<WorkshopChatResponse>("POST", "/api/workshop/ai/chat", input, { signal }),
  /** wie workshopChat, aber mit Live-Ereignissen (gestreamt) */
  workshopChatStream: (input: WorkshopChatRequest, onEvent: (event: WorkshopChatEvent) => void, signal?: AbortSignal) => chatStream(input, signal, onEvent),
  workshopAiUsage: () => request<AiUsageInfo>("GET", "/api/workshop/ai/usage"),
  workshopImages: (all = false) => request<WorkshopImageInfo[]>("GET", "/api/workshop/images" + (all ? "?alle=1" : "")),
  /** Bild hochladen (PNG/JPEG/WebP, höchstens 2 MB); Base64 im JSON */
  uploadWorkshopImage: (base64: string) => request<WorkshopImageInfo>("POST", "/api/workshop/images", { data: base64 }),
  /** Textkorrekturen eingebauter Übungen (Moderation/Admin) */
  textFixes: (blockId?: string) => request<TextFixInfo[]>("GET", `/api/workshop/textfixes${blockId ? `?block=${encodeURIComponent(blockId)}` : ""}`),
  createTextFix: (input: { blockId: string; level: 1 | 2 | 3 | null; find: string; replace: string }) => request<TextFixInfo>("POST", "/api/workshop/textfixes", input),
  updateTextFix: (id: number, input: { level?: 1 | 2 | 3 | null; find?: string; replace?: string }) => request<TextFixInfo>("PUT", `/api/workshop/textfixes/${id}`, input),
  deleteTextFix: (id: number) => request<{ ok: true }>("DELETE", `/api/workshop/textfixes/${id}`),
  generateWorkshopImage: (input: { prompt: string; size?: string; style?: boolean; transparent?: boolean }, signal?: AbortSignal) => request<{ image: WorkshopImageInfo; usage: AiUsageInfo }>("POST", "/api/workshop/images/generate", input, { signal }),
  deleteWorkshopImage: (id: string) => request<{ ok: true }>("DELETE", `/api/workshop/images/${encodeURIComponent(id)}`),
  /** Admin: KI-Einstellungen (Schlüssel nie im Klartext), Verbrauch je Person, Limits */
  aiSettings: () => request<AiSettings>("GET", "/api/admin/ai"),
  // --- KI-Freitext („Nenne ein Gerät“) ---
  /** Kind: läuft der Freitext? false → Auswahl-Rückfall */
  kiStatus: () => request<KiStatus>("GET", "/api/ki/status"),
  /** Kind: Urteil über eine Eingabe (Liste → Wissensbasis → KI) */
  kiUrteil: (anfrage: KiUrteilAnfrage, signal?: AbortSignal) => request<KiUrteilAntwort>("POST", "/api/ki/urteil", anfrage, { signal }),
  /** Lehrkraft: gleiche Antworten gruppiert (offen = wartet auf Entscheidung) */
  /** Lehrkraft: Sätze der Kinder (A und B), ohne Namen */
  kiSaetze: () => request<KiSaetzeListe>("GET", "/api/ki/saetze"),
  kiAntworten: (status: "offen" | "entschieden" = "offen") => request<KiAntwortenListe>("GET", `/api/ki/antworten?status=${status}`),
  kiEntscheiden: (verdictId: string, entscheidung: KiEntscheidung) => request<KiEntscheidungErgebnis>("POST", `/api/ki/antworten/${encodeURIComponent(verdictId)}`, entscheidung),
  kiSatzEntscheiden: (id: string, entscheidung: KiEntscheidung) => request<KiSatzEntscheidungErgebnis>("POST", `/api/ki/saetze/${encodeURIComponent(id)}`, entscheidung),
  kiSatzZurueck: (id: string, vorher: KiSatzZurueck) => request<KiSatzEntscheidungErgebnis>("POST", `/api/ki/saetze/${encodeURIComponent(id)}/zurueck`, vorher),
  kiAntwortZurueck: (verdictId: string, vorher: KiAntwortZurueck) => request<KiZurueckErgebnis>("POST", `/api/ki/antworten/${encodeURIComponent(verdictId)}/zurueck`, vorher),
  kiKlassePause: (classId: string) => request<KiKlassePause>("GET", `/api/ki/klasse/${encodeURIComponent(classId)}/pause`),
  setKiKlassePause: (classId: string, heute: boolean) => request<KiKlassePause>("PUT", `/api/ki/klasse/${encodeURIComponent(classId)}/pause`, { heute }),
  /** Admin: Anbieter, Modell, Schlüssel, Limits, Zähler */
  kiAdmin: () => request<KiAdminAntwort>("GET", "/api/admin/ki"),
  updateKiAdmin: (update: KiAdminUpdate) => request<KiAdminAntwort>("PUT", "/api/admin/ki", update),
  /** Admin: OpenRouter-Modellliste (live, eine Stunde zwischengespeichert, sonst feste Vorschläge) */
  kiModelle: () => request<KiModelleAntwort>("GET", "/api/admin/ki/modelle"),
  /** Admin: Verbindung zu einem Anbieter mit fester Testeingabe prüfen (zählt nicht gegen Limits) */
  kiTest: (anbieter: KiAnbieterArt) => request<KiTestAntwort>("POST", "/api/admin/ki/test", { anbieter }),
  /** Admin: eine Anweisung (auch einen ungespeicherten Entwurf) mit einem Beispiel ausprobieren (zählt nicht gegen Limits) */
  kiProbe: (anfrage: KiProbeAnfrage) => request<KiProbeAntwort>("POST", "/api/admin/ki/probe", anfrage),
  /** Admin: Protokoll der letzten KI-Aufrufe (nur im Speicher) */
  kiProtokoll: () => request<KiProtokollAntwort>("GET", "/api/admin/ki/protokoll"),
  /** Kind: Mitteilungen (z. B. „Deine Antwort … wurde nachgeprüft“) */
  notices: () => request<KindMitteilung[]>("GET", "/api/notices"),
  noticeSeen: (id: string) => request<{ ok: true }>("POST", `/api/notices/${encodeURIComponent(id)}/gesehen`, {}),
  saveAiSettings: (update: AiSettingsUpdate) => request<AiSettings>("PUT", "/api/admin/ai", update),
  aiUsage: (month?: string) => request<AiUserUsage[]>("GET", "/api/admin/ai/usage" + (month ? "?month=" + month : "")),
  setAiUserLimits: (userId: string, limits: { chatTokenLimit: number | null; imageLimit: number | null }) => request<AiUserUsage | null>("PUT", `/api/admin/ai/limits/${encodeURIComponent(userId)}`, limits),
  reviewBadges: () => request<ReviewBadges>("GET", "/api/reviews/badges"),
  /** Lehrkraft: Aufgabentyp vorschlagen */
  sendSuggestion: (input: NewSuggestion) => request<{ ok: true; id: string }>("POST", "/api/reports/suggestions", input),
  /** angemeldete Lehrkraft oder Schüler:in: Feedback zur App (lesen nur Admins) */
  sendFeedback: (input: NewFeedback) => request<{ ok: true; id: string }>("POST", "/api/reports/feedback", input),
  updateReport: (id: string, patch: { status?: ReportStatus; adminNote?: string | null }) => request<Report>("PATCH", `/api/reports/${encodeURIComponent(id)}`, patch),
  /** Lehrkraft: Fragen der Kinder (Aufgaben-Meldungen) aus den eigenen Klassen; class = nur diese Klasse */
  classReports: (filter: { classId?: string; status?: TeacherReportStatus } = {}) => {
    const params = new URLSearchParams();
    if (filter.classId) params.set("class", filter.classId);
    if (filter.status) params.set("status", filter.status);
    const query = params.toString();
    return request<TeacherReportList>("GET", "/api/reports/class" + (query ? "?" + query : ""));
  },
  classReportCount: () => request<Pick<TeacherReportList, "newCount" | "byClass">>("GET", "/api/reports/class/count"),
  updateClassReport: (id: string, patch: { status?: TeacherReportStatus; note?: string | null }) => request<Report>("PATCH", `/api/reports/class/${encodeURIComponent(id)}`, patch),
  /** Antwort an die meldende Person: Lehrkraft (Meldungen der eigenen Klassen) bzw. Admin (alle) */
  replyClassReport: (id: string, reply: ReportReply) => request<Report>("POST", `/api/reports/class/${encodeURIComponent(id)}/reply`, reply),
  replyReport: (id: string, reply: ReportReply) => request<Report>("POST", `/api/reports/${encodeURIComponent(id)}/reply`, reply),
  /** „Meine Rückmeldungen“ (eigene Meldungen, Stand, Verlauf) */
  myReports: () => request<MyReportList>("GET", "/api/reports/mine"),
  myReportCount: () => request<{ unread: number }>("GET", "/api/reports/mine/count"),
  markReportSeen: (id: string) => request<{ ok: true }>("POST", `/api/reports/mine/${encodeURIComponent(id)}/seen`, {}),
  answerMyReport: (id: string, text: string) => request<MyReportList>("POST", `/api/reports/mine/${encodeURIComponent(id)}/messages`, { text }),
  confirmMyReport: (id: string, ok: boolean, text: string) => request<MyReportList>("POST", `/api/reports/mine/${encodeURIComponent(id)}/confirm`, { ok, text }),
  /** Admin: alle Klassen der Schule */
  adminClasses: () => request<ClassInfo[]>("GET", "/api/admin/classes"),
  deleteReport: (id: string) => request<{ ok: true }>("DELETE", `/api/reports/${encodeURIComponent(id)}`),

  /** MCP-Zugang (Lehrkräfte mit Rolle „MCP“): eigene Schlüssel */
  mcpTokens: () => request<McpTokenList>("GET", "/api/mcp/tokens"),
  createMcpToken: (label: string, scopes: McpScope[]) => request<McpTokenCreated>("POST", "/api/mcp/tokens", { label, scopes }),
  revokeMcpToken: (id: string) => request<{ ok: true }>("DELETE", `/api/mcp/tokens/${encodeURIComponent(id)}`),
  /** nur Admins: Rolle „MCP“ vergeben/entziehen (entziehen macht alle Schlüssel ungültig) */
  mcpRoles: () => request<McpRoleEntry[]>("GET", "/api/admin/mcp-roles"),

  progress: () => request<BlockProgress[]>("GET", "/api/progress"),
  /** Wochenzeile und letzte Runde je Übung (today = Datum des Browsers) */
  progressSummary: (today: string) => request<ProgressSummary>("GET", `/api/progress/summary?today=${encodeURIComponent(today)}`),
  blockHistory: (blockId: string, limit = 5) => request<BlockHistory>("GET", `/api/progress/${encodeURIComponent(blockId)}/history?limit=${limit}`),
  /**
   * Ergebnis speichern; lehnt der Server das Protokoll ab (z. B. zu groß), wird ohne Protokoll gespeichert. Die Runde trägt
   * einen Idempotenzschlüssel (roundId): der Schlüssel des Pending-Eintrags, sonst ein eigener je Ergebnisobjekt.
   * Antwort „{ saved: false }“: Runde nur aus zurückgezogenen Übungen – nichts gespeichert, kein Fehler.
   */
  saveResult: async (result: SessionResult, asUser?: string): Promise<BlockProgress | SessionResultNotSaved> => {
    const body: SessionResult = { ...result, roundId: result.roundId ?? roundIdOf(result) };
    try {
      return await request<BlockProgress | SessionResultNotSaved>("POST", "/api/results", body, { asUser });
    } catch (error) {
      const rejected = error instanceof ApiError && !error.offline && error.status >= 400 && error.status < 500 && error.status !== 401 && error.status !== 409;
      if (!rejected || !result.log) throw error;
      const { log: _log, ...plain } = body;
      return request<BlockProgress | SessionResultNotSaved>("POST", "/api/results", plain, { asUser });
    }
  },
};

/** Schlüssel je Ergebnisobjekt: rememberPendingResult legt ihn an, derselbe Aufruf von saveResult nutzt ihn */
const roundIds = new WeakMap<object, string>();
const roundIdOf = (result: SessionResult): string => {
  let id = roundIds.get(result);
  if (!id) { id = "r" + Math.random().toString(36).slice(2) + Date.now().toString(36); roundIds.set(result, id); }
  return id;
};


/** Lesbare Meldung für beliebige Fehler. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "Da ist etwas schiefgelaufen. Versuch es bitte nochmal.";
}

// ---------------------------------------------------------------------------
// Ergebnisse, die nicht gespeichert werden konnten, bleiben im Browser liegen
// (pro Person) und werden beim nächsten Start erneut gesendet.

interface PendingResult extends SessionResult { key: string }

const pendingKey = (userId: string) => `${profil.storage.dot}.pendingResults.` + userId;

function readPending(userId: string): PendingResult[] {
  try {
    const raw = localStorage.getItem(pendingKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePending(userId: string, list: PendingResult[]): boolean {
  try {
    if (list.length) localStorage.setItem(pendingKey(userId), JSON.stringify(list));
    else localStorage.removeItem(pendingKey(userId));
    return true;
  } catch {
    // Speicher nicht verfügbar (z. B. privater Modus) – dann bleibt nur der Knopf „Erneut speichern“.
    return false;
  }
}

/** Schlüssel einer Runde für die Idempotenz (Server: 6–80 Zeichen aus A–Z, a–z, 0–9, _ und -) */
export function roundIdFromKey(key: string): string {
  const plain = key.replace(/[^A-Za-z0-9_-]/g, "");
  if (plain.length >= 6 && plain.length <= 80) return plain;
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 0x01000193);
  return `rk${(hash >>> 0).toString(36)}${key.length.toString(36)}`.padEnd(6, "0");
}

export function rememberPendingResult(userId: string, key: string, result: SessionResult) {
  roundIds.set(result, roundIdFromKey(key));
  const list = readPending(userId).filter((item) => item.key !== key);
  if (writePending(userId, [...list, { ...result, key }])) return;
  // Speicher voll (das Protokoll ist groß): lieber ohne Protokoll merken als gar nicht
  const { log: _log, ...plain } = result;
  if (writePending(userId, [...list, { ...plain, key }])) return;
  writePending(userId, [...list.map(({ log: _old, ...item }) => item), { ...plain, key }]);
}

export function forgetPendingResult(userId: string, key: string) {
  writePending(userId, readPending(userId).filter((item) => item.key !== key));
}

/** Bilanz von flushPendingResults: wie viele Einträge der Server abgelehnt (verworfen) hat bzw. die auf später verschoben wurden */
export interface FlushReport { dropped: number; deferred: number }

/**
 * Sendet liegengebliebene Ergebnisse. Gibt die Anzahl erfolgreich gespeicherter zurück. Antworten des Servers:
 * 409 (die Runde läuft/lief in einem anderen Fenster weiter) und andere Ablehnungen (4xx) → verwerfen, aber in `report.dropped`
 * zählen und mit console.warn melden; 429 (zu viele Anfragen) und alles ohne Verbindung/5xx → behalten, später nochmal.
 */
export async function flushPendingResults(userId: string, report?: FlushReport): Promise<number> {
  let saved = 0;
  const epoch = sessionEpoch;
  for (const item of readPending(userId)) {
    if (sessionEpoch !== epoch) break; // inzwischen ab- bzw. umgemeldet: nichts mehr mit fremdem Cookie senden
    const { key, ...result } = item;
    // Ergebnisse aus älteren Versionen (ohne Block) kann der Server nicht mehr zuordnen
    const target = result as Partial<SessionResult>;
    if ((typeof target.blockId !== "string" && typeof target.worksheetId !== "string") || !Array.isArray(result.items)) {
      forgetPendingResult(userId, key);
      continue;
    }
    try {
      await api.saveResult({ ...result, roundId: roundIdFromKey(key) }, userId);
      forgetPendingResult(userId, key);
      saved++;
    } catch (error) {
      if (error instanceof ApiError && !error.offline && error.status === 429) {
        if (report) report.deferred += 1;
        break; // zu viele Anfragen: behalten, beim nächsten Start nochmal
      }
      if (error instanceof ApiError && !error.offline && error.status >= 400 && error.status < 500 && error.status !== 401) {
        forgetPendingResult(userId, key); // vom Server abgelehnt – nicht endlos wiederholen
        if (report) report.dropped += 1;
        console.warn(`[Ergebnis] Vom Server abgelehnt (${error.status}) und verworfen: ${error.message}`);
      } else {
        break;
      }
    }
  }
  return saved;
}
