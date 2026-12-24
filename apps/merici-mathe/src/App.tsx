import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { rememberNutrottoUser } from "@schule/kern/src/ui/Nutrotto";
import { ArrowLeft, Info } from "lucide-react";
import { clearPersonalLocalData, setLocalUser } from "./ui/localData";
import { resumeMarkerPrefix } from "@schule/kern/src/ui/player/pause";
import type { AppConfig, BlockProgress, ClassInfo, ClassSeries, ClassSheet, ProgressSummary, StudentAssignment, StudentGroup, User } from "./shared/api-types";
import { isReady, isViewable, locateBlock, setDraftViewer, setNameGuard } from "./content";
import { KidNiveauProvider } from "@schule/kern/src/ui/niveau";
import { FREI_GESPERRT_TEXT, FreiRegelProvider } from "@schule/kern/src/ui/freiRegel";
import { api, bumpSessionEpoch, currentRequestUser, errorMessage, flushPendingResults, setRequestUser, setUnauthorizedHandler } from "./api";
import { ErrorBox, Loading, todayIso, TopBar } from "@schule/kern/src/ui/common";
import { LoginScreen } from "@schule/kern/src/ui/Login";
import { ClassSheetEntry, ClassSheetPage, PublicSheet } from "./ui/Sheet";
import { MixPractice } from "./ui/PlanView";
import { PracticeSession } from "@schule/kern/src/ui/player/Player";
import { UNTIL_SURE_ROUND } from "./ui/untilSure";
import { DEFAULT_START_COUNT } from "@schule/kern/src/ui/starts";
import { href, navigate, useRoute, type ClassTab, type Route } from "./ui/router";
import "@schule/kern/src/ui/returnTo";
import { darfAbmelden, hinweisNachEnde, meldeAbImFach, raeumeTab, useLeerlauf } from "@schule/kern/src/ui/leerlauf";
import { kontoSitzungAktiv } from "@schule/kern/src/api-basis";
import { loadWithdrawnTitles, refreshWorkshop, reloadWorkshopBlocks, useWorkshopFailed, useWorkshopPending, useWorkshopRefresh, useWorkshopVersion } from "@schule/luecken/src/ui/workshopLoader";
import { WorkshopLoading } from "@schule/luecken/src/ui/WorkshopLoading";
import { ExamGate } from "./ui/exam/ExamGate";
import { ProbePage } from "./ui/probe/ProbeHome";
import { ProbeNew } from "./ui/probe/ProbeNew";
import { ProbeRun } from "./ui/probe/ProbeRun";
import { ProbeResult } from "./ui/probe/ProbeResult";
import { ExamPrep } from "./ui/arbeit/ExamPrep";
import { ProbePractice } from "./ui/probe/ProbePractice";
import { TeacherExam } from "./ui/exam/TeacherExam";
import { TeacherExamReview } from "./ui/exam/TeacherExamReview";
import { TeacherChallenges } from "@schule/kern/src/ui/challenge/TeacherChallenges";
import { TeacherChallenge } from "@schule/kern/src/ui/challenge/TeacherChallenge";
import { TeacherDuel } from "@schule/kern/src/ui/challenge/TeacherDuel";
import { BlockPage, FreiBlockGate, blockPlace, blockTitle, ChapterPage, DEFAULT_COUNT, progressFor, StudentFreePracticePage, StudentHome, StudentHomeworkPage, StudentToPracticePage } from "./ui/Book";
import { ClassView, NewClassDialog, TeacherHeader, useClasses } from "./ui/Teacher";
import { ClassPreviewPage } from "./ui/ClassPreview";
import { ClassesPage } from "@schule/kern/src/ui/ClassAccess";
import { BuiltinPlan } from "@schule/kern/src/ui/TeacherSheets";
import { PlanEditor } from "./ui/editor/PlanEditor";
import { SeriesEditor } from "./ui/editor/SeriesEditor";
import { Dashboard } from "./ui/Dashboard";
import { PublicWorksheet, ReleasedSeries, WorksheetAssignment } from "./ui/WorksheetPlay";
import { GroupPage } from "./ui/GroupPage";
import { AdminPage } from "./ui/TeacherReports";
import { QuestionsRedirect } from "@schule/kern/src/ui/TeacherQuestions";
import { classBackOf, Redirect } from "@schule/kern/src/ui/classBack";
import { AssignPage } from "./ui/assign/AssignPage";
import { TeacherCoursesPage } from "@schule/kurse/src/ui/teacher-course/TeacherCourses";
import { KursNavLink } from "@schule/kurse/src/ui/kinderkurs/Einstieg";
import { KURSE } from "./kurse/kurse";
import { TalkSheetPage } from "@schule/kern/src/ui/lernstand/TalkSheet";
import { syncPadLayoutFromUser } from "@schule/luecken/src/ui/padPrefs";
import { syncMethodPrefsFromUser } from "@schule/luecken/src/ui/methodPrefs";
import { syncMathFontFromUser } from "@schule/luecken/src/ui/mathFontPrefs";
import { syncTextFontFromUser } from "@schule/kern/src/ui/textFontPrefs";
import { syncFormulaNotationFromUser } from "@schule/luecken/src/ui/workshop/notationPref";
import { KidMenu, MyProgressPage } from "@schule/kern/src/ui/lernstand/MyProgress";
import { TodayPractice } from "@schule/kern/src/ui/lernstand/TodayPractice";
import { MyFeedbackPage } from "@schule/kern/src/ui/Tickets";
import { KontoSeite } from "@schule/kern/src/ui/Konto";
import type { Abmelder } from "@schule/kern/src/ui/AbmeldenEintraege";
import { UebersichtSeite } from "@schule/kern/src/ui/uebersicht/UebersichtSeite";
import { useStudentTour } from "./ui/tour/StudentTour";
import { useTeacherTour } from "@schule/kern/src/ui/tour/teacher/TeacherTourHost";
import { ToursPage } from "@schule/kern/src/ui/tour/teacher/ToursPage";
import { setReviewViewer } from "@schule/luecken/src/ui/review/badges";
import { useEntwurfVersion } from "@schule/kern/src/ui/entwurf";
import { profil } from "@schule/kern/src/shared/profil";

import { takeLoginNotice } from "@schule/kern/src/ui/loginNotice";

const initialLoginNotice = takeLoginNotice();

/**
 * Liegt für diese Person (deren Sitzung ablief) eine angefangene Runde oder ein noch nicht gesendetes Ergebnis auf diesem Gerät?
 * Nur Hinweis, ohne Inhalt. Marker und Ergebnisse anderer Personen auf demselben Gerät zählen nicht.
 */
function hasUnsavedRound(userId: string): boolean {
  try {
    const prefix = resumeMarkerPrefix(userId);
    for (let i = 0; i < sessionStorage.length; i++) if (sessionStorage.key(i)?.startsWith(prefix)) return true;
    const list = JSON.parse(localStorage.getItem(`${profil.storage.dot}.pendingResults.` + userId) ?? "[]") as unknown;
    if (Array.isArray(list) && list.length > 0) return true;
  } catch { /* Speicher gesperrt oder kaputt: kein Hinweis */ }
  return false;
}
const EXPIRED_NOTICE = "Deine Anmeldung ist abgelaufen. Bitte melde dich wieder an.";
const SECURED_NOTICE = "Deine Runde ist gesichert. Melde dich wieder an, dann wird sie gespeichert.";

/**
 * Namenssperre für Aufgaben (src/content/names.ts) – gesetzt, BEVOR Aufgaben erzeugt werden: Kinder bekommen die Liste
 * mit /api/me; Lehrkräfte je Klasse im Kontext (TeacherApp).
 */
function applyUserNameGuard(user: User | null) {
  setNameGuard(user?.role === "student" ? user.nameGuard : null);
  // Entwürfe (Kapitel/Übungen vor der Veröffentlichung) sehen und testen nur Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“
  setDraftViewer(user);
}

// Aufgaben-Werkstatt (nur Lehrkräfte mit Recht): eigener Block, wird erst beim Öffnen geladen
const WorkshopPage = lazy(() => import("@schule/luecken/src/ui/workshop/WorkshopPage").then((module) => ({ default: module.WorkshopPage })));
const HandbuchPage = lazy(() => import("./ui/handbuch/HandbuchPage").then((module) => ({ default: module.HandbuchPage })));
const TextFixesPage = lazy(() => import("@schule/luecken/src/ui/workshop/TextFixes").then((module) => ({ default: module.TextFixesPage })));
const KurseMathe = lazy(() => import("./kurse/KurseMathe").then((module) => ({ default: module.KurseMathe })));
const DevPreview = import.meta.env.DEV ? lazy(() => import("./ui/DevPreview").then((module) => ({ default: module.DevPreview }))) : null;

const InputLab = import.meta.env.DEV ? lazy(() => import("@schule/luecken/src/ui/inputlab/InputLab").then((module) => ({ default: module.InputLab }))) : null;
const DevGallery = import.meta.env.DEV ? lazy(() => import("./ui/DevGallery").then((module) => ({ default: module.DevGallery }))) : null;

export default function App() {
  const route = useRoute();
  // Werkstatt-Übungen kommen nach dem ersten Rendern vom Server: dann alles neu zeichnen (Zustand bleibt erhalten)
  useWorkshopVersion();
  // Veröffentlichte Entwürfe und Berechtigung kommen nach dem ersten Rendern: dann neu zeichnen
  useEntwurfVersion();
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  /** undefined = wird geladen, null = nicht angemeldet */
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [loginNotice, setLoginNotice] = useState<string | null>(initialLoginNotice);
  /** in einem anderen Tab ist ein anderes Konto angemeldet: null = nein, sonst ob eine Runde gesichert liegt */
  const [otherAccount, setOtherAccount] = useState<boolean | null>(null);
  /** absichtliches Abmelden läuft/lief: ein spätes 401 gilt nicht als „Sitzung abgelaufen“ */
  const loggingOut = useRef(false);

  const load = useCallback(async () => {
    setConfigError(null);
    const [configResult, meResult] = await Promise.allSettled([api.config(), api.me()]);
    if (configResult.status === "fulfilled") setConfig(configResult.value);
    else setConfigError(errorMessage(configResult.reason));
    if (meResult.status === "fulfilled") { applyUserNameGuard(meResult.value); syncPadLayoutFromUser(meResult.value); syncMethodPrefsFromUser(meResult.value); syncMathFontFromUser(meResult.value); syncTextFontFromUser(meResult.value); syncFormulaNotationFromUser(meResult.value); rememberNutrottoUser(meResult.value); setUser(meResult.value); }
    else {
      applyUserNameGuard(null);
      setUser(null);
      if (configResult.status === "fulfilled") setConfigError(errorMessage(meResult.reason));
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    setUnauthorizedHandler((code) => {
      // Person, deren Sitzung ablief (vor dem Abmelden gemerkt); nach absichtlichem Abmelden kein Hinweis (spätes 401 einer laufenden Anfrage)
      const who = currentRequestUser();
      // am selben Gerät hat sich in einem anderen Tab jemand anderes angemeldet: nicht zur Anmeldung, sondern Seite neu laden
      if (code === "other-account" && (!loggingOut.current || kontoSitzungAktiv())) { setOtherAccount(who ? hasUnsavedRound(who) : false); raeumeTab(); return; }
      syncPadLayoutFromUser(null); syncMethodPrefsFromUser(null); syncMathFontFromUser(null); syncTextFontFromUser(null);
      if (!loggingOut.current && who) hinweisNachEnde(code, EXPIRED_NOTICE, hasUnsavedRound(who) ? SECURED_NOTICE : null, setLoginNotice);
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.role = user?.role ?? "guest";
    if (user) loggingOut.current = false;
  }, [user]);
  // vor dem Rendern der Kinder setzen: Editor-Sicherungen lesen ihren Schlüssel schon beim ersten Rendern
  setLocalUser(user?.id ?? null);
  setRequestUser(user?.id ?? null);
  // anderes Konto (oder abgemeldet): laufende Hintergrund-Sendungen der vorigen Person enden
  const sessionUser = useRef<string | null | undefined>(undefined);
  if (sessionUser.current !== undefined && sessionUser.current !== (user?.id ?? null)) bumpSessionEpoch();
  sessionUser.current = user?.id ?? null;

  // Abmelden nach Inaktivität (Paket 19): Frage „Bist du noch da?“, Abgleich mit anderen Tabs und Fächern. Nur mit Konto-Sitzung.
  useLeerlauf(user ? { id: user.id, name: user.name, lehrkraft: user.role === "teacher" } : null, { abmelden: () => logout() });

  /** Dieser Browser in allen Fächern, mit `ueberall` alle Geräte. Mit Konto-Sitzung bleibt ein Fehler stehen, statt ein Abmelden vorzutäuschen (meldeAbImFach). */
  async function logout(ueberall = false) {
    // andere Tabs sichern lassen, bei ungespeicherten Texten nachfragen
    if (user && !(await darfAbmelden())) return;
    loggingOut.current = true;
    const ab = await meldeAbImFach({ ueberall, angemeldet: !!user, ergebnisse: () => flushPendingResults(user!.id), hier: () => api.logout() })
      .catch((error: unknown) => { loggingOut.current = false; throw error; });
    clearPersonalLocalData();
    // inzwischen ist jemand anderes angemeldet: Die Karte dazu steht schon da
    if (!ab) { loggingOut.current = false; return; }
    applyUserNameGuard(null);
    syncPadLayoutFromUser(null); syncMethodPrefsFromUser(null); syncMathFontFromUser(null); syncTextFontFromUser(null);
    setLoginNotice(null);
    setUser(null);
    if (kontoSitzungAktiv()) raeumeTab(); else navigate(href.home(), { replace: true });
  }

  if (route.name === "dev" && route.page === "eingabe" && InputLab) {
    return <Suspense fallback={<Loading />}><InputLab /></Suspense>;
  }
  if (route.name === "dev" && route.page === "galerie" && DevGallery) {
    return <Suspense fallback={<Loading />}><DevGallery /></Suspense>;
  }
  if (route.name === "dev" && DevPreview) {
    return <Suspense fallback={<Loading />}><DevPreview /></Suspense>;
  }
  // Kurse ohne Anmeldung (Gäste) für sich, der Fortschritt bleibt auf dem Gerät; angemeldet stehen sie in der App-Hülle mit Kopfleiste
  if (route.name === "kurs" && user === null) {
    return <Suspense fallback={<Loading />}><KurseMathe kurs={route.kurs} level={route.level} jahrgaenge={null} /></Suspense>;
  }
  // Öffentliche Übungsseite: ohne Anmeldung (und auch angemeldet wird dort nichts gespeichert)
  if (route.name === "sheet") {
    return <PublicSheet slug={route.slug} blockId={route.blockId} level={route.level} entry={route.entry} config={config} user={user} />;
  }
  if (route.name === "worksheetPublic") {
    return <PublicWorksheet slug={route.slug} config={config} user={user} />;
  }
  if (user === undefined) return <div className="center-screen"><Loading /></div>;
  if (otherAccount !== null) {
    return (
      <main className="login">
        <div className="card login-card" role="alertdialog" aria-labelledby="other-account-title">
          <p id="other-account-title" className="notice notice-info" role="status">
            Auf diesem Gerät ist inzwischen ein anderes Konto angemeldet.{otherAccount ? " Deine Runde ist gesichert. Sie wird gespeichert, wenn du dich wieder anmeldest." : ""}
          </p>
          <button type="button" className="button primary big" onClick={() => window.location.reload()} autoFocus>Seite neu laden</button>
        </div>
      </main>
    );
  }
  if (!user) {
    return (
      <LoginScreen
        config={config}
        configError={configError}
        notice={loginNotice}
        onRetryConfig={() => void load()}
        onLogin={(next) => { setLoginNotice(null); applyUserNameGuard(next); syncPadLayoutFromUser(next); syncMethodPrefsFromUser(next); syncMathFontFromUser(next); syncTextFontFromUser(next); syncFormulaNotationFromUser(next); rememberNutrottoUser(next); setUser(next); navigate(href.home(), { replace: true }); }}
      />
    );
  }
  return user.role === "student"
    ? <KidNiveauProvider niveau={user.niveau}><FreiRegelProvider regel={user.freiUeben} knobeln={user.knobelFrei}><ExamGate user={user}><StudentApp user={user} route={route} onLogout={logout} /></ExamGate></FreiRegelProvider></KidNiveauProvider>
    : <TeacherApp user={user} route={route} manualClasses={config?.manualClasses ?? false} invitations={!!config?.invitations} onLogout={logout} />;
}

function NotFound({ backHref }: { backHref: string }) {
  return (
    <main className="page narrow">
      <a className="back-link" href={backHref}><ArrowLeft size={22} aria-hidden="true" /> Zurück</a>
      <p className="calm-note">Diese Seite gibt es nicht.</p>
    </main>
  );
}

function NotReady({ backHref, text, blockId }: { backHref: string; text?: string; blockId?: string }) {
  // Werkstatt-Übungen kommen mit dem frischen Stand vom Server: bis dahin „Lädt …“ statt „gibt es noch keine Aufgaben“
  const pending = useWorkshopPending();
  const failed = useWorkshopFailed();
  const missing = !!blockId && !locateBlock(blockId);
  if (pending && !text) return <div className="center-screen"><WorkshopLoading /></div>;
  const back = <a className="back-link" href={backHref}><ArrowLeft size={22} aria-hidden="true" /> Zurück</a>;
  // Laden gescheitert (Server nicht erreichbar): nicht „gibt es nicht“ behaupten, sondern erneut versuchen (läuft auch von selbst)
  if (failed && missing && !text) return <main className="page narrow">{back}<ErrorBox message="Die Übung konnte nicht geladen werden." onRetry={() => void reloadWorkshopBlocks()} /></main>;
  return (
    <main className="page narrow">
      {back}
      <p className="calm-note">{text ?? (missing ? "Diese Übung ist gerade nicht verfügbar." : "Für diese Übung gibt es noch keine Aufgaben.")}</p>
      <p><a className="button primary" href={backHref}>{backHref === href.home() ? "Zur Startseite" : "Zurück"}</a></p>
    </main>
  );
}

/** Hausaufgabe, die es für das Kind nicht (mehr) gibt: je nach Zustand „gerade nicht“ (Übung zurückgezogen) oder „nicht mehr“ */
function GoneAssignment({ id, onActive }: { id: string; onActive: () => void }) {
  const [state, setState] = useState<"active" | "withdrawn" | "deleted" | "unknown" | null>(null);
  useEffect(() => {
    let live = true;
    api.assignmentState(id).then((result) => {
      if (!live) return;
      setState(result.state);
      // es gibt sie doch (Liste war veraltet): einmal neu laden
      if (result.state === "active") onActive();
    }).catch(() => { if (live) setState("unknown"); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nur je Hausaufgabe einmal nachfragen
  }, [id]);
  if (state === null) return <Loading />;
  return (
    <>
      <p className="calm-note">{state === "deleted" ? "Diese Hausaufgabe ist inzwischen nicht mehr verfügbar." : "Diese Hausaufgabe ist gerade nicht verfügbar."}</p>
      <p><a className="button primary" href={href.home()}>Zur Startseite</a></p>
    </>
  );
}

function StudentApp({ user, route, onLogout }: { user: User; route: Route; onLogout: Abmelder }) {
  const [assignments, setAssignments] = useState<StudentAssignment[] | null>(null);
  const [progress, setProgress] = useState<BlockProgress[] | null>(null);
  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const [sheets, setSheets] = useState<ClassSheet[]>([]);
  const [series, setSeries] = useState<ClassSeries[]>([]);
  const [groups, setGroups] = useState<StudentGroup[] | null>(null);
  /** Antworten (oder Fehler) von Wochenziel, Übungsplänen und Serien: die Startseite zeigt graue Flächen, bis alles da ist */
  const [homeSettled, setHomeSettled] = useState({ sheets: false, series: false, summary: false });
  const [error, setError] = useState<string | null>(null);
  /** Hausaufgabe, die gerade gespielt wird: bleibt für den Ergebnisbildschirm erhalten, auch wenn sie während der Runde zurückgezogen oder gelöscht wird */
  const playing = useRef<{ id: string; assignment: StudentAssignment; title: string; place: string } | null>(null);

  const load = useCallback(async () => {
    setError(null);
    // liegengebliebene Ergebnisse im Hintergrund senden (nicht auf den Server warten); danach den Stand nachziehen
    void flushPendingResults(user.id).then((saved) => {
      if (saved) api.progress().then(setProgress).catch(() => { /* bleibt beim alten Stand */ });
    });
    // „Zum Üben“: freiwillig – fehlt die Liste (Fehler), bleibt der Bereich einfach weg
    const settle = (key: "sheets" | "series" | "summary") => () => setHomeSettled((current) => (current[key] ? current : { ...current, [key]: true }));
    api.mySheets().then(setSheets).catch(() => setSheets([])).finally(settle("sheets"));
    api.mySeries().then(setSeries).catch(() => setSeries([])).finally(settle("series"));
    api.progressSummary(todayIso()).then(setSummary).catch(() => { /* Wochenzeile/„Zuletzt“ fehlen dann einfach */ }).finally(settle("summary"));
    try {
      const [nextAssignments, nextProgress, nextGroups] = await Promise.all([api.studentAssignments(), api.progress(), api.myGroups()]);
      setAssignments(nextAssignments);
      setProgress(nextProgress);
      setGroups(nextGroups);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [user.id]);

  useEffect(() => { void load(); }, [load]);
  // Werkstatt-Stand nachziehen: beim Einhängen und sobald die Daten Übungen nennen, die dieser Tab noch nicht kennt
  useWorkshopRefresh(assignments, groups, sheets, series);

  // Neue Hausaufgaben ohne Neuladen: wenn die Startseite wieder sichtbar wird (Tab, App-Wechsel, zurück aus einer
  // Runde) still nachladen – kein Polling
  const onHome = route.name === "home";
  /** Seiten mit den Startseiten-Daten: beim Zurückkehren still nachladen */
  const onDataPage = onHome || route.name === "studentHomework" || route.name === "studentToPractice" || route.name === "studentFreePractice";
  /** Einstieg: Angebot beim ersten Anmelden (auf der Startseite), Start über das Kontomenü */
  const tour = useStudentTour(user, onHome);
  const quiet = useRef<() => void>(() => {});
  quiet.current = () => {
    if (!onDataPage || document.visibilityState !== "visible") return;
    refreshWorkshop(5000);
    api.studentAssignments().then(setAssignments).catch(() => { /* beim nächsten Mal */ });
    api.myGroups().then(setGroups).catch(() => { /* beim nächsten Mal */ });
    api.mySheets().then(setSheets).catch(() => { /* beim nächsten Mal */ });
    api.mySeries().then(setSeries).catch(() => { /* beim nächsten Mal */ });
    api.progressSummary(todayIso()).then(setSummary).catch(() => { /* beim nächsten Mal */ });
    // Stand aller Übungen (sicher / sichere Stufe) nach der Lernstand-Regel – nicht nur die zuletzt geübte
    api.progress().then(setProgress).catch(() => { /* bleibt beim alten Stand */ });
  };
  useEffect(() => {
    // visibilitychange und focus kommen beim Zurückkehren fast gleichzeitig: entprellt, und nicht öfter als alle 5 Sekunden
    let timer = 0;
    let last = 0;
    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (Date.now() - last < 5000) return;
        last = Date.now();
        quiet.current();
      }, 300);
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", refresh); window.removeEventListener("focus", refresh); };
  }, []);
  const wasHome = useRef(onHome);
  useEffect(() => {
    if (onDataPage && !wasHome.current) quiet.current();
    wasHome.current = onDataPage;
  }, [onDataPage]);

  const onSaved = (item: BlockProgress) => {
    // sofort die eben geübte Übung, dann den ganzen Stand vom Server: auch gemischte Runden und Serien ändern mehrere Übungen,
    // und „sicher“ hängt an allen gespeicherten Runden (Lernstand-Regel)
    setProgress((current) => [...(current ?? []).filter((entry) => entry.blockId !== item.blockId), { ...item, stand: undefined }]);
    api.progress().then(setProgress).catch(() => { /* bleibt beim eben gesetzten Stand */ });
    api.studentAssignments().then(setAssignments).catch(() => { /* wird beim nächsten Laden aktualisiert */ });
    api.myGroups().then(setGroups).catch(() => { /* wird beim nächsten Laden aktualisiert */ });
    api.progressSummary(todayIso()).then(setSummary).catch(() => { /* wird beim nächsten Laden aktualisiert */ });
  };

  if (route.name === "practice") {
    if (!isReady(route.blockId)) return <NotReady backHref={href.home()} blockId={route.blockId} />;
    // Jahrgang 12/13: eine Übung nur für das erhöhte Niveau gehört nicht zum Grundkurs
    if (user.niveau === "gA" && locateBlock(route.blockId)?.eaOnly) return <NotReady backHref={href.home()} text="Diese Übung gehört nicht zu deinem Kurs." />;
    // Auf den gespeicherten Stand warten, damit die Runde auf der richtigen Stufe beginnt.
    if (!progress && !error) return <div className="center-screen"><Loading /></div>;
    return (
      <FreiBlockGate blockId={route.blockId} role="student" blocked={<NotReady backHref={href.home()} text={FREI_GESPERRT_TEXT} />}>
      <PracticeSession
        key={route.blockId + (route.level ?? "") + (route.count ?? "") + (route.untilSure ? "s" : "")}
        user={user}
        blockId={route.blockId}
        title={blockTitle(route.blockId)}
        place={blockPlace(route.blockId)}
        level={route.level}
        count={route.count ?? DEFAULT_START_COUNT}
        countChoice
        openRound={UNTIL_SURE_ROUND}
        untilSure={route.untilSure}
        progress={progressFor(progress, route.blockId) ?? null}
        exitHref={href.block(route.blockId)}
        onSaved={onSaved}
      />
      </FreiBlockGate>
    );
  }

  if (route.name === "classSheet" && route.blockId && route.level) {
    if (!isReady(route.blockId)) return <NotReady backHref={href.classSheet(route.sheetId)} blockId={route.blockId} />;
    if (!progress && !error) return <div className="center-screen"><Loading /></div>;
    return (
      <PracticeSession
        key={route.sheetId + route.blockId + route.level}
        user={user}
        blockId={route.blockId}
        title={blockTitle(route.blockId)}
        place={blockPlace(route.blockId)}
        level={route.level}
        count={DEFAULT_COUNT}
        sheetId={route.sheetId}
        progress={progressFor(progress, route.blockId) ?? null}
        exitHref={href.classSheet(route.sheetId)}
        onSaved={onSaved}
      />
    );
  }

  if (route.name === "classSheet" && route.entry) {
    if (!progress && !error) return <div className="center-screen"><Loading /></div>;
    return <ClassSheetEntry key={JSON.stringify(route.entry)} sheetId={route.sheetId} entry={route.entry} user={user} progress={progress} onSaved={onSaved} />;
  }

  if (route.name === "assignment") {
    const found = assignments?.find((item) => item.id === route.assignmentId);
    if ((!assignments || !progress) && !error) return <div className="center-screen"><Loading /></div>;
    const kept = playing.current?.id === route.assignmentId ? playing.current : null;
    const gone = !found && !!kept;
    const assignment = found ?? kept?.assignment;
    if (found) {
      const ready = found.blockId ? isReady(found.blockId) : false;
      if (ready && found.blockId) playing.current = { id: found.id, assignment: found, title: blockTitle(found.blockId), place: blockPlace(found.blockId) };
      // Serien- und Misch-Hausaufgaben ebenso merken, damit ihr Ergebnisbildschirm stehen bleibt
      else if (!found.blockId) playing.current = { id: found.id, assignment: found, title: found.title ?? "", place: "Hausaufgabe" };
      else if (!kept) playing.current = null;
    }
    if (!assignment) {
      return (
        <main className="page narrow">
          <a className="back-link" href={href.home()}><ArrowLeft size={22} aria-hidden="true" /> Zurück</a>
          {error ? <ErrorBox message={error} onRetry={() => void load()} /> : <GoneAssignment id={route.assignmentId} onActive={() => void load()} />}
        </main>
      );
    }
    // Teil einer Hausaufgabe aus mehreren Übungen: zurück zu deren Übersicht
    const exitHref = assignment.groupId ? href.group(assignment.groupId) : href.home();
    if (assignment.kind === "worksheet") {
      if (!assignment.worksheetId) return <NotReady backHref={exitHref} />;
      return <WorksheetAssignment key={assignment.id} user={user} worksheetId={assignment.worksheetId} assignmentId={assignment.id} level={route.level ?? assignment.level} onSaved={onSaved} exitHref={exitHref} />;
    }
    // Teil eines Plans: Anzahl vom Kind gewählt (bzw. „Weiter“ bei „mindestens“), Stufe fest oder vom Kind gewählt
    const count = route.count && (assignment.countBy === "child" || assignment.countBy === "min") ? route.count : assignment.count;
    if (assignment.mix && assignment.mix.length > 1) {
      return (
        <MixPractice
          key={assignment.id + count + (route.level ?? "")}
          user={user}
          blockIds={assignment.mix}
          title={assignment.title}
          place="Hausaufgabe"
          note={assignment.note}
          count={count}
          levelBy={assignment.levelBy ?? "child"}
          startLevel={assignment.levelBy === "fixed" ? assignment.level : route.level ?? assignment.level}
          autoStart={!!route.level}
          assignmentId={assignment.id}
          exitHref={exitHref}
          onSaved={onSaved}
          examples={assignment.examples !== false}
        />
      );
    }
    // Während der Runde zurückgezogen: die laufende Runde und ihr Ergebnis bleiben stehen (gemerkter Titel)
    const keep = kept && assignment.blockId === kept.assignment.blockId ? kept : null;
    if (!assignment.blockId || (!isReady(assignment.blockId) && !keep)) return <NotReady backHref={exitHref} blockId={assignment.blockId ?? undefined} />;
    return (
      <>
      {gone && <div className="notice notice-info gone-note" role="status"><p><Info size={18} aria-hidden="true" /> Diese Hausaufgabe ist inzwischen nicht mehr verfügbar.</p></div>}
      <PracticeSession
        key={assignment.id + count + (route.level ?? "")}
        user={user}
        blockId={assignment.blockId}
        title={keep ? keep.title : blockTitle(assignment.blockId)}
        place={keep ? keep.place : blockPlace(assignment.blockId)}
        note={assignment.note}
        level={assignment.levelBy === "fixed" ? assignment.level : route.level ?? null}
        levelLocked={assignment.levelBy === "fixed"}
        noRepeat={gone}
        preselect={assignment.level}
        count={count}
        assignmentId={assignment.id}
        progress={progressFor(progress, assignment.blockId) ?? null}
        exitHref={exitHref}
        onSaved={onSaved}
        examples={assignment.examples !== false}
      />
      </>
    );
  }

  if (route.name === "probeRun") return <ProbeRun key={route.testId} user={user} testId={route.testId} onSaved={onSaved} />;
  if (route.name === "probePractice") return <ProbePractice key={route.testId + (route.section ?? "")} user={user} testId={route.testId} section={route.section} onSaved={onSaved} />;

  if (route.name === "todayRound") return <TodayPractice user={user} onSaved={onSaved} />;

  if (route.name === "series") {
    return <ReleasedSeries key={route.worksheetId} user={user} worksheetId={route.worksheetId} sheetId={route.fromSheetId} exitHref={route.fromSheetId ? href.classSheet(route.fromSheetId) : href.home()} onSaved={onSaved} />;
  }

  let content;
  if (route.name === "home") content = <StudentHome user={user} settled={homeSettled.sheets && homeSettled.series && homeSettled.summary} assignments={assignments} groups={groups} progress={progress} summary={summary} sheets={sheets} series={series} error={error} onRetry={() => void load()} />;
  else if (route.name === "studentHomework") content = <StudentHomeworkPage user={user} assignments={assignments} groups={groups} progress={progress} error={error} onRetry={() => void load()} />;
  else if (route.name === "studentToPractice") content = <StudentToPracticePage user={user} sheets={sheets} series={series} progress={progress} error={error} onRetry={() => void load()} />;
  else if (route.name === "studentFreePractice") content = <StudentFreePracticePage user={user} progress={progress} />;
  else if (route.name === "probe") content = <ProbePage />;
  else if (route.name === "probeNew") content = <ProbeNew key={route.plan ?? ""} user={user} planId={route.plan} />;
  else if (route.name === "probeResult") content = <ProbeResult key={route.testId} testId={route.testId} />;
  else if (route.name === "group") content = <GroupPage key={route.groupId} groupId={route.groupId} group={groups?.find((item) => item.id === route.groupId) ?? null} progress={progress} />;
  else if (route.name === "classSheet") content = <ClassSheetPage key={route.sheetId} sheetId={route.sheetId} progress={progress} />;
  else if (route.name === "chapter") content = <ChapterPage chapterId={route.chapterId} role="student" progress={progress} summary={summary} />;
  else if (route.name === "block") content = <BlockPage key={route.blockId} blockId={route.blockId} role="student" progress={progress} />;
  else if (route.name === "myProgress") content = <MyProgressPage user={user} view={route.view} dialog={route.dialog} exam={{ href: href.examPrep(), content: <ExamPrep user={user} choose={route.view === "arbeit" && !!route.choose} /> }} />;
  else if (route.name === "myFeedback") content = <MyFeedbackPage user={user} />;
  else if (route.name === "myKonto") content = <KontoSeite user={user} onLogout={onLogout} />;
  else if (route.name === "kurs") content = <Suspense fallback={<Loading />}><KurseMathe kurs={route.kurs} level={route.level} jahrgaenge={user.grades ?? []} /></Suspense>;
  else content = <NotFound backHref={href.home()} />;
  return (
    <div className="shell student">
      <TopBar>
        {/* Start · Mein Fortschritt (KONZEPT 6) */}
        <nav className="kid-nav" aria-label="Bereiche">
          <a className={"nav-link" + (route.name !== "myProgress" && route.name !== "myFeedback" && route.name !== "myKonto" && route.name !== "studentHomework" && route.name !== "kurs" ? " active" : "")} href={href.home()} aria-current={route.name === "home" ? "page" : undefined}>Start</a>
          <a className={"nav-link" + (route.name === "studentHomework" ? " active" : "")} href={href.homework()} aria-current={route.name === "studentHomework" ? "page" : undefined}>Hausaufgaben</a>
          <a className={"nav-link" + (route.name === "myProgress" ? " active" : "")} href={href.myProgress()} aria-current={route.name === "myProgress" ? "page" : undefined}><span className="nav-long">Mein </span>Fortschritt</a>
          <KursNavLink kurse={KURSE} jahrgaenge={user.grades ?? []} aktiv={route.name === "kurs"} />
        </nav>
        <KidMenu user={user} onLogout={onLogout} onTour={tour.start} />
      </TopBar>
      {content}
      {tour.node}
    </div>
  );
}

/**
 * Lehrkraft: Namenssperre der Klasse im Kontext (Adresse mit Klasse) für Vorschauen und „Ausprobieren“. Bleibt nach dem
 * Verlassen der Klassenseite bestehen (zuletzt gewählte Klasse); ohne Klasse keine Sperre.
 */
function useClassNameGuard(classId: string | null | undefined) {
  const cache = useRef(new Map<string, string[]>());
  const latest = useRef<string | null>(null);
  useEffect(() => {
    if (!classId) return;
    latest.current = classId;
    const known = cache.current.get(classId);
    if (known) { setNameGuard(known); return; }
    api.classNameGuard(classId)
      .then((names) => { cache.current.set(classId, names); if (latest.current === classId) setNameGuard(names); })
      .catch(() => { /* ohne Sperre weiter – nur Anzeige */ });
  }, [classId]);
  useEffect(() => () => setNameGuard(null), []);
}

function TeacherApp({ user, route, manualClasses, invitations, onLogout }: { user: User; route: Route; manualClasses: boolean; invitations: boolean; onLogout: Abmelder }) {
  const { classes, error, reload, setClasses } = useClasses();
  const [newClass, setNewClass] = useState(false);
  /** Einstieg der Lehrkraft: Basis-Tour beim ersten Anmelden (Startseite), alle Touren per Ereignis */
  const tourNode = useTeacherTour(user, route.name === "home");
  useClassNameGuard("classId" in route ? route.classId : null);
  // zurückgezogene Werkstatt-Übungen mit Titel zeigen („… (zurückgezogen)“) und den Stand nachziehen
  useEffect(() => { void loadWithdrawnTitles(); refreshWorkshop(5000); }, []);
  // „geprüft“-Abzeichen im Katalog (src/ui/review/badges.tsx); Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“ sehen zusätzlich „Prüfen“
  useEffect(() => { setReviewViewer({ admin: !!user.isAdmin || !!user.rights?.includes("review") }); return () => setReviewViewer(null); }, [user.isAdmin, user.rights]);
  // alte Adresse „Selbst ausprobieren“ (#/ausprobieren): ausprobiert wird jetzt direkt an den Übungskarten unter „Aufgaben“
  useEffect(() => {
    if (route.name === "tryout") navigate(href.teacherAssign(), { replace: true });
  }, [route]);
  /** geänderte Klasse (übernommen, abgegeben, übergeben) in die Liste übernehmen */
  // Admin in einer fremden Klasse (Adresse mit Klasse, die nicht in der eigenen Liste steht): Klasse zusätzlich bereitstellen
  const routeClassId = "classId" in route ? route.classId : null;
  const [foreignClass, setForeignClass] = useState<ClassInfo | null>(null);
  const inOwnList = !!classes && !!routeClassId && classes.some((item) => item.id === routeClassId);
  useEffect(() => {
    if (!user.isAdmin || !classes || !routeClassId || inOwnList) { setForeignClass(null); return; }
    let live = true;
    api.adminClasses().then((list) => { if (live) setForeignClass(list.find((item) => item.id === routeClassId) ?? null); }).catch(() => { if (live) setForeignClass(null); });
    return () => { live = false; };
  }, [user.isAdmin, !!classes, routeClassId, inOwnList]);
  const shownClasses = classes && foreignClass && !inOwnList ? [...classes, foreignClass] : classes;
  const updateClass = (item: ClassInfo) => {
    // fremde Klasse eines Admins: steht nicht in der eigenen Liste; hat er sie sich selbst übergeben, gehört sie ab jetzt dazu
    if (!inOwnList && item.id === foreignClass?.id) {
      if (item.access === "owner") setClasses([...(classes ?? []), item]); else setForeignClass(item);
      return;
    }
    setClasses((classes ?? []).map((entry) => (entry.id === item.id ? item : entry)));
    // eigene Freigabe beendet (Admin): Ob die Klasse noch in der eigenen Liste steht, weiß der Server
    if (item.adminAccess && classes?.some((entry) => entry.id === item.id && !entry.adminAccess)) void reload();
  };

  if (route.name === "practice") {
    // Entwürfe dürfen Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“ hier testen (nichts wird gespeichert)
    if (!isViewable(route.blockId)) return <NotReady backHref={href.tryout()} blockId={route.blockId} />;
    return (
      <PracticeSession
        key={route.blockId + (route.level ?? "")}
        user={user}
        blockId={route.blockId}
        title={blockTitle(route.blockId)}
        place={blockPlace(route.blockId)}
        level={route.level}
        count={DEFAULT_COUNT}
        progress={null}
        exitHref={href.block(route.blockId)}
      />
    );
  }

  let content;
  switch (route.name) {
    case "home":
      content = <Dashboard />;
      break;
    case "teacherQuestions":
      // alte Adresse „Fragen aller Klassen“: Fragen gibt es nur noch als Reiter der Klasse
      content = <QuestionsRedirect classes={shownClasses} />;
      break;
    case "redirect":
      content = <Redirect to={route.to} />;
      break;
    case "teacherTours":
      content = <ToursPage user={user} />;
      break;
    case "teacherHandbook":
      content = <Suspense fallback={<Loading />}><HandbuchPage chapter={route.chapter} anchor={route.anchor} user={user} classes={classes} /></Suspense>;
      break;
    case "myFeedback":
      content = <MyFeedbackPage user={user} />;
      break;
    case "myKonto":
      content = <KontoSeite user={user} onLogout={onLogout} />;
      break;
    case "alleFaecher":
      content = <UebersichtSeite teil={route.teil} />;
      break;
    case "teacherClassPreview":
      content = <ClassPreviewPage key={route.classId + (route.page ?? "") + (route.item ?? "") + (route.count ?? "") + (route.level ?? "") + (route.niveau ?? "")} teacher={user} classId={route.classId} page={route.page} item={route.item} count={route.count} level={route.level} niveau={route.niveau} />;
      break;
    case "teacherClasses":
      content = (
        <ClassesPage
          classes={classes}
          error={error}
          admin={!!user.isAdmin}
          onRetry={() => void reload()}
          onNewClass={manualClasses ? () => setNewClass(true) : undefined}
          onChanged={updateClass}
          onRemoved={(id) => setClasses((classes ?? []).filter((entry) => entry.id !== id))}
        />
      );
      break;
    case "teacherClass":
      content = <ClassView key={route.classId} classId={route.classId} tab={route.tab} sub={route.sub} world={route.world} show={route.show} kapitel={route.kapitel} errorBlocks={route.blocks} chapterPage={route.chapter} toFocus={route.toFocus} lsOpen={route.open} kidFilter={route.studentId} classes={shownClasses} onClassChanged={updateClass} onClassRemoved={(id) => setClasses((classes ?? []).filter((entry) => entry.id !== id))} />;
      break;
    case "teacherStudent":
      // Seite eines Kindes im Reiter Lernstand der Klasse (Unter-Reiter „Kinder“ bleibt sichtbar)
      content = <ClassView key={route.classId} classId={route.classId} tab="lernstand" sub="kinder" student={{ id: route.studentId, tab: route.tab, show: route.show, from: route.from, history: route.history }} classes={shownClasses} onClassChanged={updateClass} onClassRemoved={(id) => setClasses((classes ?? []).filter((entry) => entry.id !== id))} />;
      break;
    case "teacherTalkSheet":
      content = <TalkSheetPage key={route.classId + route.studentId} classId={route.classId} studentId={route.studentId} show={route.show} from={route.from} tab={route.tab} classes={shownClasses} />;
      break;
      break;
    case "teacherExam":
      // Test unter dem Reiter „Verteilt“: Klassenkopf und Reiter bleiben stehen
      content = <ClassView key={route.classId} classId={route.classId} tab="aufgaben" inner={<TeacherExam key={route.examId} classId={route.classId} examId={route.examId} />} classes={shownClasses} onClassChanged={updateClass} onClassRemoved={(id) => setClasses((classes ?? []).filter((entry) => entry.id !== id))} />;
      break;
    case "teacherChallenges":
      content = <TeacherChallenges classes={shownClasses} back={route.back} />;
      break;
    case "teacherDuel":
      content = <TeacherDuel key={route.duelId} duelId={route.duelId} userId={user.id} classes={shownClasses} back={route.back} />;
      break;
    case "teacherChallenge":
      content = <TeacherChallenge key={route.challengeId} challengeId={route.challengeId} classes={shownClasses} back={route.back} />;
      break;
    case "teacherExamReview":
      content = <ClassView key={route.classId} classId={route.classId} tab="aufgaben" innerWide inner={<TeacherExamReview key={route.examId} classId={route.classId} examId={route.examId} />} classes={shownClasses} onClassChanged={updateClass} onClassRemoved={(id) => setClasses((classes ?? []).filter((entry) => entry.id !== id))} />;
      break;
    case "teacherPlanOverview": case "teacherSeriesOverview": case "teacherHomework": {
      // Detailseiten im Reiter „Verteilt“ der Klasse (Klassenkopf und Reiter bleiben sichtbar)
      const task = route.name === "teacherPlanOverview" ? { kind: "plan" as const, id: route.sheetId } : route.name === "teacherSeriesOverview" ? { kind: "series" as const, id: route.worksheetId } : { kind: "assignment" as const, id: route.assignmentId };
      content = <ClassView key={route.classId} classId={route.classId} tab="aufgaben" task={task} classes={shownClasses} onClassChanged={updateClass} onClassRemoved={(id) => setClasses((classes ?? []).filter((entry) => entry.id !== id))} />;
      break;
    }
    case "teacherAssign":
    case "teacherWorksheets":
    case "teacherTests":
    case "teacherSheets":
      content = (
        <AssignPage
          tab={route.name === "teacherWorksheets" ? "series" : route.name === "teacherTests" ? "tests" : route.name === "teacherSheets" ? "plans" : "board"}
          classes={shownClasses}
          classesError={error}
          routeClassId={route.classId ?? null}
          onRetryClasses={() => void reload()}
          onClassesChanged={() => void reload()}
        />
      );
      break;
    case "teacherCourses":
      content = <TeacherCoursesPage classes={shownClasses} classesError={error} routeClassId={route.classId} onRetryClasses={() => void reload()} />;
      break;
    case "kurs":
      content = <Suspense fallback={<Loading />}><KurseMathe kurs={route.kurs} level={route.level} lehrkraft /></Suspense>;
      break;
    case "teacherWorksheet":
      content = <SeriesEditor key={route.worksheetId} worksheetId={route.worksheetId} classes={shownClasses} back={route.back} />;
      break;
    case "tryout":
      content = <Loading />;
      break;
    case "chapter":
      content = <ChapterPage chapterId={route.chapterId} role="teacher" progress={null} />;
      break;
    case "block":
      {
        // „Übung ansehen ›“ aus einer Klasse: unter dem passenden Reiter, Klassenkopf bleibt stehen
        const back = classBackOf(route.back);
        content = back
          ? <ClassView key={back.classId} classId={back.classId} tab={back.tab as ClassTab} inner={<BlockPage key={route.blockId} blockId={route.blockId} role="teacher" progress={null} back={{ href: back.href, label: back.label }} />} classes={shownClasses} onClassChanged={updateClass} onClassRemoved={(id) => setClasses((classes ?? []).filter((entry) => entry.id !== id))} />
          : <BlockPage key={route.blockId} blockId={route.blockId} role="teacher" progress={null} />;
      }
      break;
    case "teacherSheet":
      content = <PlanEditor key={route.sheetId} sheetId={route.sheetId} classes={shownClasses} back={route.back} onBuiltin={(sheet) => <BuiltinPlan sheet={sheet} classes={shownClasses} />} />;
      break;
    case "teacherWorkshop":
      content = user.isAdmin || user.rights?.some((right) => right === "author" || right === "moderator" || right === "topics")
        ? <Suspense fallback={<Loading />}><WorkshopPage key={route.blockId ?? "liste"} user={user} blockId={route.blockId} /></Suspense>
        : <NotFound backHref={href.home()} />;
      break;
    case "teacherTextFixes":
      content = user.isAdmin || user.rights?.includes("moderator")
        ? <Suspense fallback={<Loading />}><TextFixesPage key={route.blockId ?? "liste"} user={user} blockId={route.blockId} /></Suspense>
        : <NotFound backHref={href.home()} />;
      break;
    case "teacherAdmin":
      content = user.isAdmin || user.mcp || user.rights?.includes("review") ? <AdminPage key={route.tab} user={user} tab={route.tab} review={route.review ?? null} invitations={invitations} /> : <NotFound backHref={href.home()} />;
      break;
    default:
      content = <NotFound backHref={href.home()} />;
  }

  return (
    <div className="shell teacher">
      <TeacherHeader user={user} route={route} onLogout={onLogout} />
      {content}
      {tourNode}
      {newClass && (
        <NewClassDialog
          onClose={() => setNewClass(false)}
          onCreated={(item) => {
            setNewClass(false);
            setClasses([...(classes ?? []), item]);
            navigate(href.teacherClass(item.id));
          }}
        />
      )}
    </div>
  );
}
