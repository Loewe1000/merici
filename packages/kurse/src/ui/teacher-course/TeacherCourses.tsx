// Lehrkraft-Seite „Aufgaben › Kurse“: Welten (nach Bereich) → Kapitel → Level. Zeigt je Ebene, was die gewählte Klasse
// schon sehen darf (Freigaben), und gibt frei / nimmt zurück – für den ganzen Kurs, ein Kapitel oder einzelne Level, für die
// Klasse oder einzelne Kinder – oder stellt daraus eine Hausaufgabe. Ohne vorgewählte Klasse fragt der Dialog beim Freigeben.
import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronLeft, CircleDashed, ClipboardCheck, EyeOff, Info, Link2, ListChecks, Lock, LockOpen, Play, Undo2, X } from "lucide-react";
import type { ClassInfo } from "@app/src/shared/api-types";
import { releasedByRows, type ClassCourseReleases } from "../../shared/course-teacher";
import { errorMessage } from "@app/src/api";
import { books } from "@app/src/content";
import { ErrorBox, formatClassName, Loading } from "@schule/kern/src/ui/common";
import { href, navigate } from "@app/src/ui/router";
import { setCodec, useEntryState } from "@schule/kern/src/ui/returnTo";
import { bookGradeOf } from "@schule/kern/src/shared/grades";
import { profil } from "@schule/kern/src/shared/profil";
import { PageHead, Pop } from "@schule/kern/src/ui/layout";
import { QrDialog } from "@schule/kern/src/ui/TeacherSheets";
import { AssignTabs } from "@app/src/ui/assign/AssignTabs";
import { kidsText } from "@schule/kern/src/ui/assign/KidPicker";
import { assignableClasses } from "@schule/kern/src/ui/assign/useDistribute";
import { courseTeacherApi } from "./api";
import { COURSE_GUESTS, COURSE_SEQUENCE, teacherCatalog } from "@app/src/ui/course-catalog.app";
import { coverage, courseTree, type Coverage, type TeacherCatalog, type TreeChapter, type TreeWorld } from "./tree";
import { LaborSchalter } from "./LaborSchalter";
import { KursEinstellungen } from "./KursEinstellungen";
import { merkeVorschauWerte } from "../vorschauWerte";
import { EntwurfBadge, EntwurfLeiste } from "@schule/kern/src/ui/EntwurfUi";
import { CourseReleaseDialog, type ReleaseTarget } from "./CourseReleaseDialog";
import { CourseHomeworkDialog, type HomeworkLevel, type HomeworkSource } from "./CourseHomeworkDialog";
import "./teacher-course.css";

const ThemenFenster = lazy(() => import("../burg/ThemenFenster"));

const levelsText = (n: number) => `${n} Level`;
/** „88 Level + 34 freiwillig“; „15 Level“, wenn alle dazugehören; „4 Level, freiwillig“, wenn keins Pflicht ist */
const countsText = (total: number, pflicht: number) => (total === pflicht ? levelsText(total) : pflicht === 0 ? `${levelsText(total)}, freiwillig` : `${levelsText(pflicht)} + ${total - pflicht} freiwillig`);
const chaptersText = (n: number) => (n === 1 ? "1 Kapitel" : `${n} Kapitel`);

/** „1–3, 5“ aus einer Liste von Nummern (zusammenhängende Folgen als Bereich) */
function rangesText(numbers: readonly number[]): string {
  const sorted = [...numbers].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    parts.push(j === i ? String(sorted[i]) : j === i + 1 ? `${sorted[i]}, ${sorted[j]}` : `${sorted[i]}–${sorted[j]}`);
    i = j;
  }
  return parts.join(", ");
}

/** zuletzt gewählter Jahrgang: derselbe Speicher wie unter „Kapitel & Übungen“ (AssignPage), beide Reiter öffnen im selben Jahrgang */
const GRADE_KEY = `${profil.storage.dot}.assign.grade`;
const readGrade = (): number | null => { try { return Number(localStorage.getItem(GRADE_KEY)) || null; } catch { return null; } };
const storeGrade = (grade: number) => { try { localStorage.setItem(GRADE_KEY, String(bookGradeOf(grade))); } catch { /* ohne Speicher */ } };

/** Kurse eines Jahrgangs in der Reihenfolge seiner Kapitel; ohne Kapitel (oder aus einem anderen Buch) am Ende, sonst wie im Register */
function nachKapiteln(worlds: readonly TreeWorld[], grade: number | undefined): TreeWorld[] {
  const titel = books.find((book) => book.grade === bookGradeOf(grade))?.chapters.map((chapter) => chapter.title) ?? [];
  const rang = (world: TreeWorld) => { const i = world.thema ? titel.indexOf(world.thema) : -1; return i < 0 ? titel.length : i; };
  return [...worlds].sort((a, b) => rang(a) - rang(b));
}

/** Stand der Klasse: immer Symbol + Text */
function Stand({ cov, text }: { cov: Coverage; text: string }) {
  const Icon = cov === "all" ? Check : cov === "some" ? CircleDashed : Lock;
  return <span className={"tc-stand " + cov}><Icon size={14} strokeWidth={3} aria-hidden="true" />{text}</span>;
}

/** Von hier aus „Ausprobieren“: Die Kursseiten der Kinder führen mit „Kurse“ hierher zurück (statt in die Kursliste der Kinder) */
export const KURS_HERKUNFT = "kurse.herkunft";
const HERKUNFT_WELT = "kurse.herkunft.welt";
/** Herkunft immer als volle Adresse mit Klasse (die Anzeige „Für …“ kommt so beim Zurückkehren mit) */
function merkeHerkunft(welt: string | null, classId: string | null) {
  try { sessionStorage.setItem(KURS_HERKUNFT, href.teacherCourses(classId)); if (welt) sessionStorage.setItem(HERKUNFT_WELT, welt); else sessionStorage.removeItem(HERKUNFT_WELT); } catch { /* privates Fenster */ }
}
/** Rückkehr aus „Ausprobieren“: den Kurs wieder öffnen, aus dem die Lehrkraft kam (einmalig) */
function herkunftsWelt(): string | null {
  try {
    if (decodeURIComponent(sessionStorage.getItem(KURS_HERKUNFT) ?? "") !== decodeURIComponent(window.location.hash)) return null;
    const welt = sessionStorage.getItem(HERKUNFT_WELT);
    sessionStorage.removeItem(HERKUNFT_WELT);
    return welt;
  } catch { return null; }
}

interface ReleaseState { classWide: Set<string>; byStudent: Map<string, Set<string>> }

export function TeacherCoursesPage({ classes, classesError, routeClassId, onRetryClasses }: {
  classes: ClassInfo[] | null;
  classesError: string | null;
  routeClassId: string | null;
  onRetryClasses: () => void;
}) {
  const [preset, setPreset] = useState<string | null>(routeClassId);
  useEffect(() => { if (routeClassId) setPreset(routeClassId); }, [routeClassId]);
  const assignable = useMemo(() => assignableClasses(classes, preset), [classes, preset]);
  // Kurse gehören erst einmal keiner Klasse: nur eine ausdrücklich gewählte Klasse (Klassenseite, „Für …“) ist vorgewählt –
  // nicht automatisch die einzige Klasse der Lehrkraft. Die Dialoge fragen sonst nach der Klasse.
  const presetClass = assignable.find((item) => item.id === preset) ?? null;
  const classId = presetClass?.id ?? null;

  const [catalog, setCatalog] = useState<TeacherCatalog | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const loadCatalog = useCallback(() => {
    setCatalogError(null);
    teacherCatalog.load().then(setCatalog).catch((err) => setCatalogError(errorMessage(err)));
  }, []);
  useEffect(loadCatalog, [loadCatalog]);
  const tree = useMemo(() => (catalog ? courseTree(catalog) : null), [catalog]);
  const draftIds = useMemo(() => new Set(catalog?.draftTaskIds ?? []), [catalog]);

  const [relData, setRelData] = useState<{ classId: string; data: ClassCourseReleases } | null>(null);
  const [relError, setRelError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!classId) return;
    let alive = true;
    setRelError(null);
    courseTeacherApi.releases(classId)
      .then((data) => { if (alive) setRelData({ classId, data }); })
      .catch((err) => { if (alive) setRelError(errorMessage(err)); });
    return () => { alive = false; };
  }, [classId, tick]);
  const rel = classId && relData?.classId === classId ? relData.data : null;
  const state: ReleaseState | null = useMemo(() => (rel && catalog ? releasedByRows(catalog.tasks, rel.releases) : null), [rel, catalog]);

  /** Für die gewählte Klasse abgewählt (Bereiche von Crypto-Castle): zählt beim Stand nicht mit und lässt sich nicht freigeben oder aufgeben */
  const aus = useMemo(() => new Set(rel?.abgewaehlt), [rel]);
  const dabei = (ids: readonly string[]) => (aus.size ? ids.filter((id) => !aus.has(id)) : ids);

  const [worldId, setWorldId] = useEntryState<string | null>("tcourses.world", () => herkunftsWelt());
  /** gewählter Jahrgang (Gruppe) oder „all“; bleibt beim Zurückkehren aus „Ausprobieren“ erhalten */
  const [groupPick, setGroupPick] = useEntryState<string | null>("tcourses.group", null);
  // aufgeklappte Kapitel bleiben beim Zurückkehren (Vorschau, Browser-Zurück) erhalten
  const [openChapters, setOpenChapters] = useEntryState<ReadonlySet<string>>("tcourses.open", () => new Set(), setCodec);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [release, setRelease] = useState<ReleaseTarget | null>(null);
  const [homework, setHomework] = useState<HomeworkSource | null>(null);
  const [linkOffen, setLinkOffen] = useState(false);
  const [burgThemen, setBurgThemen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 9000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const levelInfo = useMemo(() => {
    const map = new Map<string, HomeworkLevel>();
    for (const world of tree ?? []) for (const chapter of world.chapters) for (const level of chapter.levels) {
      map.set(level.task.id, { id: level.task.id, title: level.task.title, chapterTitle: `${world.title} · ${chapter.chapter.title}`, pflicht: level.pflicht });
    }
    return map;
  }, [tree]);

  if (!classes) return <main className="page">{classesError ? <ErrorBox message={classesError} onRetry={onRetryClasses} /> : <Loading />}</main>;
  if (!assignable.length) {
    return (
      <main className="page teacher-page">
        <PageHead title="Aufgaben" tabs={<AssignTabs current="courses" preset={null} />} />
        <p className="muted">Es gibt noch keine Klasse, in der Aufgaben gestellt werden können. Unter <a href={href.teacherClasses()}>Klassen</a> werden die eigenen Klassen mit „Ich unterrichte hier Mathe“ übernommen.</p>
      </main>
    );
  }

  /** „Ausprobieren“: Rückweg merken und zeigen, was für die gewählte Klasse festgelegt ist */
  const probiere = () => { merkeHerkunft(worldId, classId); merkeVorschauWerte(rel?.settings); };
  // Jahrgang: eigene Wahl, sonst der der vorgewählten Klasse, sonst der zuletzt gewählte, sonst der kleinste der eigenen Klassen
  const groups = (catalog?.groups ?? []).filter((group) => tree?.some((item) => item.group === group.id));
  const filterable = groups.filter((group) => group.grade !== undefined).length > 1;
  // gibt es eine Gruppe genau für den Jahrgang der Klasse (Physik: 13 für sich), gilt sie, sonst die Stufe des Aufgaben-Katalogs
  const groupOf = (grade: number | null | undefined) => (grade == null ? undefined : groups.find((group) => group.grade === grade) ?? groups.find((group) => group.grade === bookGradeOf(grade)));
  const startGroup = () => {
    if (presetClass) return groupOf(presetClass.grade);
    const eigene = assignable.filter((item) => item.access !== "none" && item.grade !== null).map((item) => item.grade!).sort((a, b) => a - b);
    return [readGrade(), ...eigene].map(groupOf).find((group) => group);
  };
  const activeFilter = !filterable ? "all" : groupPick === "all" || groups.some((group) => group.id === groupPick) ? groupPick! : startGroup()?.id ?? "all";
  const pickGroup = (group: { id: string; grade?: number }) => { setGroupPick(group.id); if (group.grade !== undefined) storeGrade(group.grade); };

  /** Klasse gewählt: ihr Jahrgang erscheint; nach dem Freigeben oder ohne Klasse bleibt die Ansicht stehen */
  const choosePreset = (id: string | null, springen = id !== null) => {
    setGroupPick(springen ? null : activeFilter);
    setPreset(id);
    navigate(href.teacherCourses(id), { replace: true });
  };
  const world = tree && worldId ? tree.find((item) => item.id === worldId) ?? null : null;
  const openWorld = (id: string | null) => { setWorldId(id); setSelected(new Set()); window.scrollTo(0, 0); };

  // --- Stand -------------------------------------------------------------------

  /** Kinder, die diese Level einzeln (nicht über die Klasse) sehen dürfen */
  const kidsFor = (ids: readonly string[]): number => {
    if (!state) return 0;
    let n = 0;
    for (const set of state.byStudent.values()) if (dabei(ids).some((id) => set.has(id) && !state.classWide.has(id))) n++;
    return n;
  };
  const covOf = (ids: readonly string[]): Coverage => (state ? coverage(dabei(ids), state.classWide) : "none");
  const anyFree = (ids: readonly string[]) => !!state && (covOf(ids) !== "none" || kidsFor(ids) > 0);

  const worldStand = (item: TreeWorld) => {
    const cov = covOf(item.taskIds);
    const full = item.chapters.filter((chapter) => covOf(chapter.taskIds) === "all").map((chapter) => chapter.number);
    const some = item.chapters.some((chapter) => covOf(chapter.taskIds) === "some");
    const text = cov === "all" ? "frei" : cov === "none" ? "nicht freigegeben" : full.length > 0 ? `Freigegeben: Kapitel ${rangesText(full)}${some ? " + einzelne Level" : ""}` : "Freigegeben: einzelne Level";
    return { cov, text };
  };
  /** Kapitelzeile: „teilweise frei: 4 von 10 Level“; Kurskarte (karte): „4 von 10 Level frei“ */
  const kurzStand = (item: { taskIds: string[] }, karte = false) => {
    const cov = covOf(item.taskIds);
    const ids = dabei(item.taskIds), n = ids.filter((id) => state?.classWide.has(id)).length;
    return { cov, text: cov === "all" ? "frei" : cov === "none" ? "nicht freigegeben" : karte ? `${n} von ${levelsText(ids.length)} frei` : `teilweise frei: ${n} von ${levelsText(ids.length)}` };
  };

  /** keine: auch „noch nicht frei“ anzeigen, damit der Stand der Klasse immer zu sehen ist (Kurskopf mit Klasse und Zahl, Kurskarte kurz) */
  const standTags = (ids: readonly string[], main: { cov: Coverage; text: string }, playable = true, keine?: "lang" | "kurz") => (
    <span className="tc-tags">
      {state && (main.cov !== "none" || keine) && <Stand cov={main.cov} text={main.cov !== "none" ? main.text : keine === "kurz" ? "noch nicht frei" : presetClass ? `für ${formatClassName(presetClass.name)} noch nicht frei (0 von ${levelsText(dabei(ids).length)})` : main.text} />}
      {state && kidsFor(ids) > 0 && <span className="kids-badge">für {kidsText(kidsFor(ids))} einzeln freigegeben</span>}
      {!playable && <span className="tag draft">bald spielbar</span>}
    </span>
  );

  // --- Aktionen ----------------------------------------------------------------

  const allOf = (ids: readonly string[]) => dabei(ids).map((id) => levelInfo.get(id)).filter((level): level is HomeworkLevel => !!level);
  /** Freigeben, Hausaufgabe und (nur wenn etwas frei ist) Zurücknehmen: alle sichtbar, kein Menü. Gleich gebaute Knöpfe (karte: kurze Texte, damit alle in eine Zeile passen); Zurücknehmen auf Karte und Kapitelzeile nur als Symbol mit Hinweistext, im Kurskopf und unter dem aufgeklappten Kapitel mit Text */
  const actions = (label: string, req: ReleaseTarget["request"], ids: readonly string[], source: () => HomeworkSource, releaseText = "Kapitel freigeben …", lead?: ReactNode, primary = false, karte = false) => {
    // Entwurf (nur Admins sehen ihn): Freigeben geht erst nach dem Veröffentlichen
    if (draftIds.size > 0 && ids.length > 0 && ids.every((id) => draftIds.has(id))) return <span className="muted small-print tc-draft-note">{lead}Freigeben nach dem Veröffentlichen</span>;
    const kannFreigeben = !state || covOf(ids) !== "all";
    const zurueck = anyFree(ids);
    /** Im Dialog steht der Umfang dabei: „Kapitel 1: Strahl und Kreisbahn (4 Level)“ */
    const umfang = `${label} (${levelsText(dabei(ids).length)})`;
    const rest = !!state && covOf(ids) === "some";
    return (
      <span className="tc-actions">
        {lead}
        {kannFreigeben && (
          <button type="button" className={"button small tc-act " + (primary ? "primary" : "secondary")} aria-label={`${label}: ${rest ? "restliche Level " : ""}freigeben`} title={rest ? "Restliche Level freigeben" : "Freigeben"} onClick={() => setRelease({ mode: "release", request: req, label: umfang })}><LockOpen size={18} aria-hidden="true" /><span className="tc-act-text">{rest && !karte ? "Rest freigeben …" : releaseText}</span></button>
        )}
        <button type="button" className="button small secondary tc-act" aria-label={`${label}: als Hausaufgabe geben`} title="Als Hausaufgabe geben" onClick={() => setHomework(source())}><ClipboardCheck size={18} aria-hidden="true" /><span className="tc-act-text">{karte ? "Hausaufgabe" : "Hausaufgabe …"}</span></button>
        {zurueck && <button type="button" className="button small secondary tc-act tc-undo icon-only" aria-label={`${label}: Freigabe zurücknehmen`} title="Freigabe zurücknehmen …" onClick={() => setRelease({ mode: "revoke", request: req, label: umfang })}><Undo2 size={18} aria-hidden="true" /><span className="tc-undo-text">Zurücknehmen …</span></button>}
      </span>
    );
  };

  const afterDone = (cid: string, message: string) => {
    setRelease(null);
    setHomework(null);
    setBurgThemen(false);
    setSelected(new Set());
    setNotice(message);
    if (cid !== classId) choosePreset(cid, false); else setTick((n) => n + 1);
  };

  // --- Ansicht -----------------------------------------------------------------

  const toggleSel = (ids: readonly string[], on: boolean) => setSelected((prev) => { const next = new Set(prev); for (const id of ids) if (on) next.add(id); else next.delete(id); return next; });
  const toggleChapter = (id: string) => setOpenChapters((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  const levelRow = (chapter: TreeChapter, index: number) => {
    const level = chapter.levels[index];
    const id = level.task.id;
    // Physik (ohne Pflichtfolge): Level im ganzen Kurs durchgezählt, wie auf den Kinderseiten; sonst je Kapitel
    const nummer = COURSE_SEQUENCE ? level.number : (world?.chapters.slice(0, world.chapters.indexOf(chapter)).reduce((n, c) => n + c.levels.length, 0) ?? 0) + index + 1;
    const free = !!state?.classWide.has(id);
    const kids = free ? 0 : kidsFor([id]);
    const fehlt = aus.has(id);
    return (
      <li key={id} className={"tc-level" + (selected.has(id) && !fehlt ? " on" : "") + (fehlt ? " aus" : "")}>
        <label className="tc-level-label">
          <input type="checkbox" className="tc-check" aria-label={`Level ${nummer}: ${level.task.title} auswählen`} checked={selected.has(id) && !fehlt} disabled={fehlt} onChange={(event) => toggleSel([id], event.target.checked)} />
          <span className="tc-level-num" aria-hidden="true">{nummer}</span>
          <span className="tc-level-title">{level.task.title}</span>
        </label>
        <span className="tc-tags">
          {(COURSE_SEQUENCE || !level.pflicht) && <span className={"tag " + (level.pflicht ? "hw" : "kuer")}>{level.pflicht ? "Pflicht" : "freiwillig"}</span>}
          {fehlt && <span className="tc-stand none"><EyeOff size={14} strokeWidth={3} aria-hidden="true" />abgewählt</span>}
          {state && free && !fehlt && <Stand cov="all" text="frei" />}
          {kids > 0 && <span className="kids-badge">Freigegeben für {kidsText(kids)}</span>}
        </span>
        {level.task.playable && <a className="button secondary small tc-try tc-act tc-level-go" href={href.kursLevel(id)} aria-label={`${level.task.title}: ausprobieren`} title="Ausprobieren" onClick={probiere}><Play size={18} aria-hidden="true" /><span className="tc-act-text">Ausprobieren</span></a>}
      </li>
    );
  };

  const chapterRow = (item: TreeWorld, chapter: TreeChapter) => {
    const open = openChapters.has(chapter.chapter.id);
    const label = `Kapitel ${chapter.number}: ${chapter.chapter.title}`;
    const waehlbar = dabei(chapter.taskIds), chosen = waehlbar.filter((id) => selected.has(id)).length;
    const listId = `tc-lv-${chapter.chapter.id}`;
    const chapterActions = () => actions(label, { scope: "chapter", targetIds: [chapter.chapter.id] }, chapter.taskIds, () => ({
      all: allOf(chapter.taskIds), suggestion: `${item.title}: ${chapter.chapter.title}`, pflichtFirst: true,
    }));
    return (
      <li key={chapter.chapter.id} className={"tc-chapter" + (open ? " open" : "")}>
        <div className="tc-ch-row">
          <button type="button" className="tc-ch-toggle plain-button" aria-expanded={open} aria-controls={listId} aria-label={`${label}, ${levelsText(chapter.taskIds.length)}: Level ${open ? "ausblenden" : "anzeigen"}`} onClick={() => toggleChapter(chapter.chapter.id)}>
            <span className="chapter-number tc-num" aria-hidden="true">{chapter.number}</span>
            <span className="tc-ch-text">
              <span className="tc-ch-title"><span className="visually-hidden">Kapitel {chapter.number}: </span>{chapter.chapter.title}{chapter.draft && <EntwurfBadge />}</span>
              <span className="tc-meta">{countsText(chapter.taskIds.length, chapter.pflicht)}{chosen > 0 && ` · ${chosen} gewählt`}</span>
              {standTags(chapter.taskIds, kurzStand(chapter))}
            </span>
            <ChevronDown size={22} className={"tc-chev" + (open ? " open" : "")} aria-hidden="true" />
          </button>
          {chapterActions()}
        </div>
        {chapter.chapter.description && open && <p className="muted tc-desc tc-ch-desc">{chapter.chapter.description}</p>}
        {open && (
          <div id={listId} className="tc-levels">
            {/* Handy: die Kapitelaktionen stehen mit Text über den Leveln (in der Zeile oben ist kein Platz) */}
            <div className="tc-ch-act-phone">{chapterActions()}</div>
            <div className="tc-levels-tools">
              <button type="button" className="link-button small" onClick={() => toggleSel(waehlbar, chosen < waehlbar.length)}>
                {chosen < waehlbar.length ? "Alle Level wählen" : "Auswahl aufheben"}
              </button>
            </div>
            <ul className="list tc-level-list" aria-label={`Level von ${label}`}>{chapter.levels.map((_, i) => levelRow(chapter, i))}</ul>
          </div>
        )}
      </li>
    );
  };

  /** „Ausprobieren“: die Kursübersicht, wie Kinder sie sehen (Lehrkräfte haben dort alles offen); merkt sich, wohin „Kurse“ dort zurückführt */
  const tryLink = (item: TreeWorld) => (
    item.playable ? (
      <a className="button small tc-try tc-act secondary" href={href.kurseWelt(item.id)} aria-label={`${item.title}: ausprobieren wie die Kinder`} title="Ausprobieren wie die Kinder"
        onClick={probiere}>
        <Play size={18} aria-hidden="true" /><span className="tc-act-text">Ausprobieren</span>
      </a>
    ) : null
  );

  /** Kurskarte: Bild neben Titel, Kapitel (sonst Themengebiet oder Beschreibung) und Umfang, darunter die Knöpfe */
  const worldCard = (item: TreeWorld) => {
    const zeile = item.thema ?? item.bereich ?? item.tagline;
    return (
      <li key={item.id} className="tc-world">
        <div className="tc-world-kopf">
          {item.image ? <img className="tc-world-img" src={item.image} alt="" loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }} /> : <span className="tc-world-img leer" aria-hidden="true" />}
          <div className="tc-world-body">
            <h3 className="tc-title"><button type="button" className="tc-open plain-button" onClick={() => openWorld(item.id)}>{item.title}</button>{item.draft && <EntwurfBadge />}</h3>
            {zeile && <p className="muted tc-desc">{zeile}</p>}
            <p className="tc-meta">{countsText(item.taskIds.length, item.pflicht)}</p>
            {standTags(item.taskIds, kurzStand(item, true), item.playable, "kurz")}
          </div>
        </div>
        <div className="tc-world-foot">
          {actions(item.title, item.release, item.taskIds, () => ({ all: allOf(item.taskIds), suggestion: item.title, pflichtFirst: true }), "Freigeben", tryLink(item), false, true)}
        </div>
      </li>
    );
  };

  let main;
  if (catalogError) main = <ErrorBox message={catalogError} onRetry={loadCatalog} />;
  else if (!tree) main = <Loading />;
  else if (world) {
    main = (
      <>
        <section className="tc-world-head" aria-labelledby="tc-world-h">
          {world.image && <img className="tc-world-img small" src={world.image} alt="" loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }} />}
          <div className="tc-world-body">
            <div className="tc-title-zeile">
              <h2 id="tc-world-h" className="tc-title big">{world.title}{world.draft && <EntwurfBadge />}</h2>
              <button type="button" className="link-button tc-back" onClick={() => openWorld(null)}><ChevronLeft size={20} aria-hidden="true" /> Alle Kurse</button>
            </div>
            {world.tagline && <p className="muted tc-desc">{world.tagline}</p>}
            <p className="tc-meta">{world.thema ? `${world.thema} · ` : ""}{chaptersText(world.chapters.length)} · {countsText(world.taskIds.length, world.pflicht)}</p>
            {standTags(world.taskIds, worldStand(world), world.playable, "lang")}
            {actions(world.title, world.release, world.taskIds, () => ({ all: allOf(world.taskIds), suggestion: world.title, pflichtFirst: true }), "Kurs freigeben …", <>{tryLink(world)}{!world.draft && <button type="button" className="button small secondary tc-act" aria-label={`${world.title}: Link und QR-Code`} onClick={() => setLinkOffen(true)}><Link2 size={18} aria-hidden="true" /><span className="tc-act-text">Link</span></button>}{world.id === "burg" && <button type="button" className="button small secondary tc-act tc-burg" onClick={() => setBurgThemen(true)}><ListChecks size={18} aria-hidden="true" /><span className="tc-act-text">Bereiche und Themen …</span></button>}</>, true)}
            {classId && rel?.labCourses?.includes(world.id) && (
              <p className="tc-labor"><LaborSchalter classId={classId} courseId={world.id} courseTitle={world.title} on={!!rel.labs?.includes(world.id)} openForAll={!!(rel.openByDefault || rel.demo)}
                onChanged={(result, message) => { setRelData((old) => (old && old.classId === classId ? { classId, data: { ...old.data, labCourses: result.labCourses, labs: result.labs } } : old)); setNotice(message); }}
                onError={setRelError} /></p>
            )}
            {/* mit Klasse erst, wenn ihr Stand da ist; meldet der Server keine Einstellungen (alter Stand), fehlt die Auswahl */}
            {(!classId || rel?.settings) && (
              <KursEinstellungen key={`${classId} ${world.id}`} klasse={presetClass} courseId={world.id} einstellungen={world.einstellungen} werte={rel?.settings?.[world.id] ?? {}}
                onChanged={(settings) => setRelData((old) => (old && old.classId === classId ? { classId, data: { ...old.data, settings } } : old))} />
            )}
          </div>
        </section>
        {world.draft
          ? <EntwurfLeiste ziel={{ kind: "course", id: world.id }} />
          : world.chapters.filter((chapter) => chapter.draft).map((chapter) => <EntwurfLeiste key={chapter.chapter.id} ziel={{ kind: "courseChapter", id: chapter.chapter.id }} />)}
        <div className="tc-chapters-kopf">
          <div>
            <h2 className="group-title tc-chapters-title">Kapitel</h2>
            <p className="muted tc-chapters-hilfe">Einzelne Level: Kapitel aufklappen und Häkchen setzen.</p>
          </div>
          {world.chapters.length > 1 && (() => {
            const alleOffen = world.chapters.every((c) => openChapters.has(c.chapter.id));
            return <button type="button" className="link-button small" onClick={() => setOpenChapters(alleOffen ? new Set() : new Set(world.chapters.map((c) => c.chapter.id)))}>{alleOffen ? "Alle zuklappen" : "Alle aufklappen"}</button>;
          })()}
        </div>
        <ul className="tc-chapters">{world.chapters.map((chapter) => chapterRow(world, chapter))}</ul>
        {linkOffen && (
          <QrDialog
            title="Link zum Kurs"
            sheet={{ slug: world.id, title: world.title }}
            url={`${window.location.origin}${window.location.pathname}${href.kurseWelt(world.id)}`}
            hinweis={COURSE_GUESTS
              ? "Geht auch ohne Anmeldung, der Stand bleibt dann auf dem Gerät. Angemeldete Schüler:innen sehen nur, was für sie freigegeben ist."
              : "Die Schüler:innen melden sich dafür an und sehen nur, was für sie freigegeben ist."}
            onClose={() => setLinkOffen(false)}
          />
        )}
      </>
    );
  } else {
    // der Jahrgang der gewählten Klasse steht vorn; „Alle Jahrgänge“ zeigt den Rest
    const ownGroup = presetClass && groupOf(presetClass.grade);
    const ordered = ownGroup ? [ownGroup, ...groups.filter((group) => group !== ownGroup)] : groups;
    main = (
      <>
        {filterable && (
          <div className="seg small tc-grade-filter" role="radiogroup" aria-label="Jahrgang">
            <button type="button" role="radio" aria-checked={activeFilter === "all"} className={activeFilter === "all" ? "on" : ""} onClick={() => setGroupPick("all")}>Alle<span className="tc-wort-handy"> Jahrgänge</span></button>
            {ordered.map((group) => (
              <button key={group.id} type="button" role="radio" aria-checked={activeFilter === group.id} className={activeFilter === group.id ? "on" : ""} onClick={() => pickGroup(group)}>{group.grade !== undefined && group.label.startsWith("Jahrgang ") ? <><span className="tc-wort">Jahrgang </span>{group.label.slice(9)}</> : group.label}</button>
            ))}
          </div>
        )}
        {ordered.filter((group) => activeFilter === "all" || group.id === activeFilter).map((group) => {
          const worlds = nachKapiteln(tree.filter((item) => item.group === group.id), group.grade);
          // ein gewählter Jahrgang steht schon in der Auswahl darüber: Überschrift nur für Vorleseprogramme
          // mit nur einer Gruppe steht keine Überschrift darüber (Physik: mit labelGroups doch, „Klasse 12/13“)
          const heading = catalog!.groups.length > 1 || !!catalog!.labelGroups;
          return (
            <section key={group.id} className="tc-area" aria-labelledby={heading ? `tc-area-${group.id}` : undefined} aria-label={heading ? undefined : "Kurse"}>
              {heading && <h2 className={activeFilter === group.id ? "visually-hidden" : "group-title tc-area-title"} id={`tc-area-${group.id}`}>{group.label} {group.kurz && <span className="muted tc-area-kurz">{group.kurz}</span>}</h2>}
              <ul className="tc-worlds">{worlds.map(worldCard)}</ul>
            </section>
          );
        })}
      </>
    );
  }

  const selectedIds = [...levelInfo.keys()].filter((id) => selected.has(id) && !aus.has(id));
  const firstTitle = selectedIds.length ? levelInfo.get(selectedIds[0])!.title : "";
  const selLabel = selectedIds.length === 1 ? `„${firstTitle}“` : levelsText(selectedIds.length);
  /** Aus welchen Kapiteln die Auswahl stammt (auch zugeklappte): „aus Kapitel 1, 3“ */
  const selKapitel = (() => {
    const nummern = new Set<number>();
    for (const w of tree ?? []) for (const c of w.chapters) if (c.taskIds.some((id) => selected.has(id))) nummern.add(c.number);
    return nummern.size ? `aus Kapitel ${rangesText([...nummern])}` : "";
  })();
  const selRequest = { scope: "task" as const, targetIds: selectedIds };
  const schonFrei = state ? selectedIds.filter((id) => state.classWide.has(id)).length : 0;
  /** im Freigabe-Dialog: „3 Level, davon 2 schon frei“ */
  const selReleaseLabel = schonFrei > 0 && selectedIds.length > 1 ? `${selLabel}, davon ${schonFrei} schon frei` : selLabel;

  const presetControl = presetClass && (
    <span className="preset-chip">
      {assignable.length > 1 ? (
        <Pop label="Klasse ändern" className="preset-pop" align="right" button={<>Für <strong>{formatClassName(presetClass.name)}</strong> <ChevronDown size={16} aria-hidden="true" /></>}>
          {(close) => (
            <>
              <p className="pop-title">Klasse</p>
              {assignable.map((item) => (
                <button key={item.id} type="button" className={"menu-item" + (item.id === presetClass.id ? " on" : "")} onClick={() => { close(); choosePreset(item.id); }}>
                  {formatClassName(item.name)}
                </button>
              ))}
            </>
          )}
        </Pop>
      ) : <span className="preset-name">Für <strong>{formatClassName(presetClass.name)}</strong></span>}
      <button type="button" className="icon-button small" aria-label="Anzeige für diese Klasse beenden" title="Anzeige für diese Klasse beenden" onClick={() => choosePreset(null)}><X size={18} /></button>
    </span>
  );
  // ohne vorgewählte Klasse: Freigabestand einer Klasse auf Wunsch einblenden
  const pickControl = !presetClass && assignable.length === 1 ? (
    <button type="button" className="button secondary small" onClick={() => choosePreset(assignable[0].id)}>Freigaben für {formatClassName(assignable[0].name)} anzeigen</button>
  ) : !presetClass && assignable.length > 1 && (
    <Pop label="Freigaben einer Klasse zeigen" className="preset-pop" align="right" button={<>Freigaben anzeigen für … <ChevronDown size={16} aria-hidden="true" /></>}>
      {(close) => (
        <>
          <p className="pop-title">Klasse</p>
          {assignable.map((item) => (
            <button key={item.id} type="button" className="menu-item" onClick={() => { close(); choosePreset(item.id); }}>
              {formatClassName(item.name)}
            </button>
          ))}
        </>
      )}
    </Pop>
  );

  return (
    <main className={"page teacher-page assign-page tc-page" + (selectedIds.length ? " with-bar" : "")}>
      <PageHead
        crumbs={presetClass ? [{ label: "Klassen", href: href.teacherClasses() }, { label: formatClassName(presetClass.name), href: href.teacherClass(presetClass.id) }] : undefined}
        // aus der Klasse heraus: „Klassen › 5a“ über „Aufgaben“, die oberste Leiste markiert „Klassen“
        title="Aufgaben"
        actions={presetControl || pickControl || undefined}
        tabs={<AssignTabs current="courses" preset={classId} />}
      />
      {!world && (
        <div className="tc-intro-zeile">
          <p className="tc-intro">
            <strong>Freigeben:</strong> Die Klasse übt frei. <strong>Hausaufgabe:</strong> mit Termin und Rückmeldung.
          </p>
          {rel?.demo && !rel.openByDefault && <p className="tc-hint leise" role="note"><Info size={16} aria-hidden="true" /> Demo: Kinder sehen alle Kurse, Freigaben werden trotzdem gespeichert.</p>}
        </div>
      )}
      {rel?.openByDefault && <p className="tc-hint" role="note"><Info size={18} aria-hidden="true" /> Alle Kurse sind für alle offen (Einstellung der Schule). Freigaben ändern daran nichts.</p>}
      {relError && <ErrorBox message={relError} onRetry={() => setTick((n) => n + 1)} />}
      {notice && <p className="notice notice-ok" role="status"><Check size={18} aria-hidden="true" /> <span>{notice}</span></p>}

      {main}

      {selectedIds.length > 0 && (
        <div className="as-bar" role="region" aria-label="Auswahl">
          <div className="as-bar-text"><strong>{selectedIds.length === 1 ? "1 Level" : levelsText(selectedIds.length)} gewählt</strong>{selKapitel && <span className="muted"> {selKapitel}</span>}{state && selectedIds.some((id) => state.classWide.has(id)) && <span className="muted">, davon {selectedIds.filter((id) => state.classWide.has(id)).length} schon frei</span>}</div>
          <span className="as-bar-actions">
            {(!state || covOf(selectedIds) !== "all") && <button type="button" className="button primary" onClick={() => setRelease({ mode: "release", request: selRequest, label: selReleaseLabel })}><LockOpen size={18} aria-hidden="true" /> Freigeben …</button>}
            {anyFree(selectedIds) && <button type="button" className="button secondary" onClick={() => setRelease({ mode: "revoke", request: selRequest, label: selLabel })}><Undo2 size={18} aria-hidden="true" /> Zurücknehmen …</button>}
            <button type="button" className="button secondary" onClick={() => setHomework({ all: allOf(selectedIds), suggestion: selectedIds.length === 1 ? firstTitle : `${firstTitle} + ${selectedIds.length - 1} weitere`, pflichtFirst: false })}><ClipboardCheck size={18} aria-hidden="true" /> Hausaufgabe …</button>
          </span>
          <button type="button" className="icon-button" aria-label="Auswahl aufheben" onClick={() => setSelected(new Set())}><X size={22} /></button>
        </div>
      )}

      {release && <CourseReleaseDialog target={release} classes={assignable} classId={classId} students={rel ? rel.students.map((kid) => ({ id: kid.id, name: kid.name, hasLoggedIn: true })) : null} onClose={() => setRelease(null)} onDone={afterDone} />}
      {homework && <CourseHomeworkDialog source={homework} classes={assignable} classId={classId} onClose={() => setHomework(null)} onDone={afterDone} />}
      {burgThemen && <Suspense fallback={null}><ThemenFenster classes={assignable} classId={classId} onClose={() => setBurgThemen(false)} onDone={afterDone} /></Suspense>}
    </main>
  );
}
