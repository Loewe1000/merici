// Reiter „Lernstand“ der Klassenseite (UI-Plan P5): Kapitel · Schüler:innen · je nach Fach Häufige Fehler und Kurse
// (Weiche: lernstandApp.ts, Fachteil in src/ui/lernstand.app.tsx der App). Der Reiter öffnet immer die
// Kapitelliste (eine Zeile je Kapitel mit Balken „Schüler:innen je Stand“); eine Kapitelzeile öffnet die Kapitelseite
// (…/lernstand/kapitel/:cid): Tabelle Schüler:innen × Übungen, eine Zelle = Stand-Symbol + Stufenpunkte (→ Verlauf als
// Fenster mit eigener Adresse). Schüler:innen: eine Zeile je Schüler:in für ein Kapitel. Überall dieselben vier Stände.
import { shortNames } from "../../shared/names";
import { useClassShortNames } from "../kidNames";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { ArrowUp, Award, BookOpen, CalendarX, ChevronDown, ChevronLeft, ChevronRight, Clock, Eye, FileText, Flag, Grid3x3, History, Info, Lightbulb, Send, UserX, Users } from "lucide-react";
import type { ClassInfo, ClassProgress } from "@app/src/shared/api-types";
import { getBlockDef, practiceNote } from "@app/src/content";
import { levelWord } from "../levelWord";
import { ALL_CHAPTERS, dayLabel, leichtDavon, STATUS_LABEL, wegWords, type ClassGrid, type ClassLernstand, type ClassStudents, type LsChapterRow, type LsClassTasks, type LsStatus, type BlockStand, type LsStudentRow, type ProblemDetail, type ProblemRef, type RangePreset } from "@app/src/shared/lernstand";
import { errorMessage } from "@app/src/api";
import { Dialog, ErrorBox, Loading } from "../common";
import { hereHash } from "../classBack";
import { PraiseBatchDialog } from "../PraiseBatchDialog";
import { dayText, PraiseDialog, useOnPraiseSent } from "../Praise";
import { PRAISE_QUIET_DAYS } from "@app/src/shared/praise";
import { href, navigate, type ChapterFilter, type HistoryRef, type KidListFilter, type LernstandSub, type StudentFrom, type StudentTab } from "@app/src/ui/router";
import { setCodec, useEntryState } from "../returnTo";
import { assignableClasses, useDistribute } from "../assign/useDistribute";
import { Empty } from "../layout";
import { ListSkeleton, Sk } from "../Skeleton";
import { lernstandApi, exportUrls } from "./api";
import { CoverageButton, TipButton } from "./Trio";
import { lernstandApp } from "@app/src/ui/lernstand.app";
import { ExampleText } from "./ExampleText";
import { KidBar, StageDots, StatusKey, StatusMark } from "./Status";
import { HistoryDialog, StudentPage } from "./StudentPage";
import { ChapterStatus } from "./ChapterFocus";
import { Card, ExportMenu, NoticeChip, NoticeIcon, RANGE_LABEL, RangeSelect, useRangePreset, wdm } from "./parts";
import { chapterHwRun, NO_TASKS } from "./chapterHw";
import { ChapterStep } from "./ChapterStep";
import { AllChaptersHead, ChapterScope } from "./ChapterScope";
import { ChapterName, chapterText } from "./ChapterName";
import { BlockLevel, StandGroups } from "./BlockLevel";
import { useUrlDialog } from "../urlDialog";
import { FilterChips } from "../controls";
import { LiveDot, liveByStudent, useLive } from "../live";
import type { LiveStudent } from "@app/src/shared/api-types";


/** Unterreiter des Lernstands (oben in der Klasse nur „Lernstand“, Wunsch Lehrkraft 28.10.); die Kapitelseite gehört zu „Kapitel“.
 *  „Häufige Fehler“ und „Kurse“ nur, wo das Fach sie hat. Als string: nicht jede App kennt jeden Unterreiter (LernstandSub der App). */
const LS_SUBS: { id: string; label: string; icon?: ReactNode }[] = [
  { id: "kapitel", label: "Kapitel" },
  { id: "kinder", label: "Schüler:innen" },
  ...(lernstandApp.errors ? [{ id: "fehler", label: "Häufige Fehler" }] : []),
  ...(lernstandApp.courses ? [{ id: "kurse", label: "Kurse", icon: lernstandApp.courses.icon }] : []),
];

const ClassErrors = lernstandApp.errors?.ClassErrors;
const blockErrors = lernstandApp.errors?.BlockErrors;
const Courses = lernstandApp.courses?.View;

export function LernstandTab({ classId, classes, sub: subProp, world, show, kapitel, errorBlocks, chapterPage, toFocus, lsOpen, student, data, canEdit, onImport, onReload }: {
  classId: string;
  classes: readonly ClassInfo[];
  /** Unterreiter aus der Adresse; der Reiter „Lernstand“ öffnet immer „Kapitel“ (nichts gemerkt) */
  sub: LernstandSub;
  /** Lernstand › Kurse: gewählter Kurs bzw. gewählte Welt */
  world?: string;
  /** Schülerliste: Filter aus der Adresse („?zeigen=lange“) */
  show?: KidListFilter;
  /** Schülerliste: Kapitelwahl aus der Adresse („?kapitel=alle“ oder ein Kapitelschlüssel; sonst das Kapitel im Blick) */
  kapitel?: string;
  /** Häufige Fehler: nur diese Übungen (Warnzahl der Klassenkarte auf der Startseite) */
  errorBlocks?: string[];
  /** Kapitelseite aus der Adresse („…/lernstand/kapitel/:cid“) */
  chapterPage?: { key: string; filter: ChapterFilter; history?: HistoryRef; /** Übungs-Ebene unter der Kapitelseite (Spaltenkopf) */ block?: string };
  /** alte Adresse „…/lernstand/raster“: weiter zur Kapitelseite des Kapitels im Blick */
  toFocus?: boolean;
  /** offenes Fenster „Häufiger Fehler“ der Kapitelliste bzw. offener Eintrag in „Häufige Fehler“ (aus der Adresse) */
  lsOpen?: { problem?: string; error?: string };
  student?: { id: string; tab: StudentTab; show?: Exclude<KidListFilter, "alle">; from?: StudentFrom; history?: string };
  data: ClassProgress;
  canEdit: boolean;
  onImport: () => void;
  /** Klassendaten neu laden (nach Änderungen auf der Seite einer Schüler:in) */
  onReload?: () => void;
}) {
  // Unterreiter, den das Fach nicht hat (alte Adresse „…/lernstand/fehler“ ohne „Häufige Fehler“): „Kapitel“
  const sub: string = LS_SUBS.some((item) => item.id === subProp) ? subProp : "kapitel";
  const [preset, setPreset] = useRangePreset();
  const [ls, setLs] = useState<ClassLernstand | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // quiet: ohne Grauschleier (nach „Kapitel im Blick“ ändern lädt nur die Tabelle neu, wenn sich das Kapitel ändert)
  const load = useCallback(async (quiet = false) => {
    setError(null);
    if (!quiet) setRefreshing(true);
    try { setLs(await lernstandApi.classLernstand(classId, preset)); } catch (err) { setError(errorMessage(err)); } finally { if (!quiet) setRefreshing(false); }
  }, [classId, preset]);
  useEffect(() => { void load(); }, [load]);
  useOnPraiseSent(classId, useCallback(() => void load(), [load]));
  // Schülerliste: Kapitelwahl steht in der Adresse („?kapitel=alle“ oder ein Kapitelschlüssel), sonst das Kapitel im Blick;
  // die Kapitelseite hat ihr Kapitel im Pfad. Beim Wechsel zurück zu „Ein Kapitel“ kommt das zuletzt gewählte Kapitel wieder.
  const kidsAll = kapitel === ALL_CHAPTERS;
  const kidsChapter = kidsAll ? null : kapitel ?? null;
  const lastKidsChapter = useRef<string | null>(null);
  // unbekannter Kapitelschlüssel in der Adresse (veraltetes Lesezeichen): das Kapitel im Blick zeigen, Kopf und Daten passen dann zusammen
  const kidsKnown = (key: string | null) => !!key && (!ls || ls.chapters.some((c) => c.key === key) || ls.focusChoices.some((c) => c.key === key));
  const kidsKey = (kidsKnown(kidsChapter) ? kidsChapter : null) ?? ls?.focus?.key ?? ls?.currentChapter ?? ls?.chapters[0]?.key ?? null;
  const kidsUrl = kidsAll || kidsKnown(kidsChapter) ? kapitel : undefined;
  useEffect(() => { if (kidsChapter && kidsChapter === kidsKey) lastKidsChapter.current = kidsChapter; }, [kidsChapter, kidsKey]);
  const pickKids = (next: string | null) => navigate(href.lernstandKids(classId, show ?? "alle", next), { replace: true });
  // alte Adresse „Raster“: sobald das Kapitel im Blick bekannt ist, zu seiner Kapitelseite (ohne Eintrag im Verlauf)
  useEffect(() => {
    if (!toFocus || !ls) return;
    const key = ls.focus?.key ?? ls.currentChapter ?? ls.chapters[0]?.key ?? null;
    navigate(key ? href.lernstandChapter(classId, key) : href.lernstand(classId), { replace: true });
  }, [toFocus, ls, classId]);
  const distribute = useDistribute({ classes: assignableClasses(classes, classId), backTo: null, onChanged: () => void load() });
  // Fenster „Häufiger Fehler“ (Kapitelliste) mit eigener Adresse „…/lernstand?fehler=<blockId>“: Browser-Zurück schließt es,
  // nach „Übung ansehen“ oder der Seite einer Schüler:in öffnet Zurück es wieder. Es öffnet sofort (Platzhalter), die Daten kommen nach
  const problemBlock = sub === "kapitel" && !chapterPage && !student && !toFocus ? lsOpen?.problem ?? null : null;
  const problemDialog = useUrlDialog(!!problemBlock);
  const [problem, setProblem] = useState<{ blockId: string; detail: ProblemDetail | null; error: string | null } | null>(null);
  useEffect(() => {
    if (!problemBlock) { setProblem(null); return; }
    let live = true;
    setProblem({ blockId: problemBlock, detail: null, error: null });
    lernstandApi.problem(classId, problemBlock, preset)
      .then((detail) => { if (live) setProblem({ blockId: problemBlock, detail, error: null }); })
      .catch((err) => { if (live) setProblem({ blockId: problemBlock, detail: null, error: errorMessage(err) }); });
    return () => { live = false; };
  }, [classId, problemBlock, preset]);
  const openProblem = (ref: ProblemRef) => problemDialog.open(href.lernstandProblem(classId, ref.blockId));
  const closeProblem = () => problemDialog.close(href.lernstand(classId));
  /** Kopf des Fensters, solange die Daten laden: der Eintrag aus der Kapitelliste (Titel) */
  const problemRefOf = (blockId: string): ProblemRef => ls?.chapters.flatMap((c) => c.sections.flatMap((x) => x.problems)).find((x) => x.blockId === blockId) ?? ({ blockId, title: "", kids: 0 } as ProblemRef);

  if (data.students.length === 0) {
    return (
      <Empty icon={<Users size={28} />} title="Noch keine Schüler:innen in dieser Klasse." text="Sie erscheinen, sobald sie sich anmelden.">
        {canEdit && <button type="button" className="button secondary" onClick={onImport}>Klassenliste importieren …</button>}
      </Empty>
    );
  }
  const classGrade = classes.find((c) => c.id === classId)?.grade ?? null;
  /** Statuszeile eines Kapitels: offene Hausaufgabe, Kapitel im Blick mit „Ändern“ oder der Weg zum Kapitel im Blick */
  const reasonFor = (key: string, toFocusChapter: () => void): ReactNode => {
    if (!ls) return null;
    return <ChapterStatus classId={classId} chapterKey={key} focus={ls.focus} chapters={ls.focusChoices} homework={hwText(ls.chapters.find((c) => c.key === key)?.homework)} canEdit={canEdit} onChanged={() => { pickKids(null); void load(true); }} onJump={toFocusChapter} />;
  };
  // Unterreiter auf den Listen und auf der Kapitelseite (sie gehört zu „Kapitel“, dort ohne aria-current: eine Stufe tiefer);
  // von dort führt „Schüler:innen“ zum selben Kapitel. Übungs-Ebene und Seite einer Schüler:in haben nur ihren eigenen Kopf.
  const onList = !student && !chapterPage && !toFocus;
  const onChapterPage = !student && !toFocus && !!chapterPage && !chapterPage.block;
  return (
    <div className="ls">
      {error && sub !== "kurse" && <ErrorBox message={error} onRetry={() => void load()} />}
      {(onList || onChapterPage) && <div className="ls-toolbar">
        <nav className="ls-subnav" aria-label="Ansichten des Lernstands">
          {LS_SUBS.map((item) => (
            <a key={item.id} className={"ls-subtab" + (sub === item.id ? " on" : "")} href={onChapterPage && item.id === "kinder" ? href.lernstandKids(classId, "alle", chapterPage.key) : href.lernstand(classId, item.id as LernstandSub)} aria-current={onList && sub === item.id ? "page" : undefined}>{item.icon}{item.label}</a>
          ))}
        </nav>
        {onList && sub !== "kurse" && <div className="ls-toolbar-right">
          {sub !== "kapitel" && <RangeSelect preset={preset} from={ls?.range.from} fromPreset={ls?.range.preset} onChange={setPreset} />}
          <ExportMenu
            pdfText={`Lernstand je Kapitel, Tabellen und Schüler:innen zum Ablegen oder Drucken · ${RANGE_LABEL[preset]}`}
            pdfUrl={(o) => exportUrls.classPdf(classId, preset, o.pseudo)}
            xlsxText="Mit Farben, festen Kopfzeilen und Filtern, für Excel, Numbers oder LibreOffice"
            xlsxUrl={(o) => exportUrls.classXlsx(classId, preset, o.pseudo)}
            csvText="Nur Zahlen, zum Weiterrechnen"
            csvOptions
            csvUrl={(o) => exportUrls.classCsv(classId, preset, o.level, o.pseudo)}
          />
        </div>}
      </div>}
      <div className={"ls-body" + (refreshing && ls ? " refreshing" : "")} aria-busy={refreshing || undefined}>
        {sub === "kapitel" && (toFocus || (!chapterPage && !ls)) && !error && <ListSkeleton title="Kapitel" />}
        {sub === "kapitel" && !toFocus && !chapterPage && ls && (
          <ChapterTable classId={classId} ls={ls} onProblem={openProblem} />
        )}
        {sub === "kapitel" && chapterPage?.block && (
          <BlockLevel key={chapterPage.block} classId={classId} classes={classes} chapter={{ key: chapterPage.key, number: ls?.chapters.find((c) => c.key === chapterPage.key)?.number }} blockId={chapterPage.block} students={data.students} renderExample={(text) => <ExampleText text={text} />}
            errors={blockErrors ? (range, from) => { const BlockErrors = blockErrors; return <BlockErrors classId={classId} classes={classes} blockId={chapterPage.block!} preset={range} kidFrom={from} />; } : undefined} />
        )}
        {sub === "kapitel" && chapterPage && !chapterPage.block && (
          <ChapterPage
            classId={classId}
            classGrade={classGrade}
            preset={preset}
            onPreset={setPreset}
            range={ls?.range}
            steps={ls?.chapters}
            page={chapterPage}
            reason={(key) => reasonFor(key, () => { if (ls?.focus) navigate(href.lernstandChapter(classId, ls.focus.key, chapterPage.filter)); })}
          />
        )}
        {sub === "fehler" && ClassErrors && <ClassErrors classId={classId} classes={classes} preset={preset} canEdit={canEdit} blockIds={errorBlocks} openId={lsOpen?.error} />}
        {sub === "kurse" && Courses && <Courses classId={classId} world={world} canEdit={canEdit} />}
        {sub === "kinder" && student && <StudentPage classId={classId} studentId={student.id} tab={student.tab} show={student.show} from={student.from} history={student.history} classes={[...classes]} preset={preset} onPreset={setPreset} onChanged={onReload} />}
        {sub === "kinder" && !student && (
          <StudentsTable
            classId={classId}
            preset={preset}
            chapter={kidsAll ? ALL_CHAPTERS : kidsKey}
            urlChapter={kidsUrl}
            head={ls ? (() => {
              const current = kidsAll ? null : ls.chapters.find((c) => c.key === kidsKey) ?? ls.focusChoices.find((c) => c.key === kidsKey);
              return (
                <ChapterScope scope={kidsAll ? "alle" : "kapitel"} onScope={(next) => pickKids(next === "alle" ? ALL_CHAPTERS : lastKidsChapter.current)}>
                  {current && kidsKey
                    ? <ChapterStep as="h2" classGrade={classGrade} chapters={ls.chapters} current={current} onPick={pickKids} reason={reasonFor(kidsKey, () => pickKids(null))} />
                    : kidsAll ? <AllChaptersHead text="Sicher von allen verteilten Übungen" /> : <h2 className="ls-card-title">Schüler:innen</h2>}
                </ChapterScope>
              );
            })() : null}
            filter={show ?? "alle"}
            ready={!!ls || !!error}
            followUp={ls ? ls.kennzahlen.followUp.map((f) => f.studentId) : null}
          />
        )}
      </div>
      {problem && (
        <ProblemSheet
          ref_={problemRefOf(problem.blockId)}
          classId={classId}
          detail={problem.detail}
          error={problem.error}
          canEdit={canEdit}
          onClose={closeProblem}
          // Sprung zu einer Schüler:in: die Adresse wechselt (das Fenster geht von selbst zu), Zurück öffnet es wieder
          onLeave={() => undefined}
          kidFrom={{ kind: "liste", problem: problem.blockId }}
          onRepeat={() => {
            const p = problem.detail;
            if (!p) return;
            closeProblem();
            // betroffene Kinder vorgewählt (Hausaufgabe an einzelne Kinder); ohne Betroffene: ganze Klasse
            distribute.open({ type: "blocks", blockIds: [p.blockId], label: `„${p.title}“` }, {
              classIds: [classId], note: practiceNote(getBlockDef(p.blockId), p.level),
              ...(p.studentIds?.length ? { studentIds: p.studentIds } : {}),
            });
          }}
        />
      )}
      {distribute.element}
    </div>
  );
}

/** ⓘ mit kurzer Erklärung – je Zeile ein kurzer Satz (keine Textwand; genaue Regeln stehen im Glossar) */
export function InfoTip({ title, text }: { title: string; text: string | string[] }) {
  const lines = Array.isArray(text) ? text : [text];
  return (
    <TipButton className="ls-why" label={`${title}: ${lines.join(" ")}`} tip={{ title, compact: true, rows: lines.map((line) => ({ text: line })) }}>
      <Info size={15} aria-hidden="true" />
    </TipButton>
  );
}

// ---------------------------------------------------------------------------
// Kapitel-Tabelle

/** „Hausaufgabe bis Mo 9.11. · 4 Schüler:innen“; null ohne offene Hausaufgabe */
const hwText = (h: LsChapterRow["homework"] | undefined) => (h?.open ? (h.due ? `Hausaufgabe bis ${wdm(h.due)}` : "Hausaufgabe ohne Termin") + (h.kids ? ` · ${h.kids === 1 ? "1 Schüler:in" : `${h.kids} Schüler:innen`}` : "") : null);

/** Kapitelliste: die Zeile öffnet die Kapitelseite, „▸“ davor klappt die Abschnitte auf */
function ChapterTable({ classId, ls, onProblem }: { classId: string; ls: ClassLernstand; onProblem: (ref: ProblemRef) => void }) {
  const [open, setOpen] = useEntryState<ReadonlySet<string>>("ls.open", () => new Set(ls.currentChapter ? [ls.currentChapter] : []), setCodec);
  const toggle = (key: string) => setOpen((current) => { const next = new Set(current); if (next.has(key)) next.delete(key); else next.add(key); return next; });
  const [chapterFilter, setChapterFilter] = useEntryState<"alle" | "ha">("ls.chapterFilter", "alle");
  const onlyHw = chapterFilter === "ha";
  const withHw = ls.chapters.filter((c) => c.homework?.open);
  const shownChapters = onlyHw ? withHw : ls.chapters;
  // mehr als ein Jahrgang in der Liste (Mathe, Physik): Zwischenüberschriften; sonst kleines „Jg. 6“ vor der Zahl
  const manyGrades = new Set(ls.chapters.map((c) => c.grade)).size > 1;
  if (!ls.chapters.length) return <Empty icon={<BookOpen size={28} />} title="Noch nichts verteilt oder geübt." text="Sobald die Klasse Übungen bekommt, erscheinen hier die Kapitel." />;
  return (
    <Card
      className="ls-chapters"
      title="Kapitel"
    >
      <FilterChips
        aria-label="Kapitel filtern"
        value={chapterFilter}
        onChange={setChapterFilter}
        options={[{ value: "alle", label: "Alle", count: ls.chapters.length }, { value: "ha", label: "Mit offener Hausaufgabe", count: withHw.length }]}
      />
      <p className="ls-cov-key"><StatusKey /></p>
      <div className="ls-ctable" role="table" aria-label="Kapitel und Abschnitte">
        <div className="ls-crow ls-chead" role="row">
          <span role="columnheader">Kapitel · Abschnitt</span>
          <span role="columnheader">Schüler:innen je Stand im Abschnitt</span>
        </div>
        {shownChapters.length === 0 && <p className="muted ls-empty-row">Gerade läuft in keinem Kapitel eine Hausaufgabe.</p>}
        {shownChapters.map((chapter, i) => {
          const isOpen = open.has(chapter.key);
          const blocks = chapter.blockIds.length;
          return (
            <Fragment key={chapter.key}>
            {/* mehr als ein Jahrgang: Zwischenüberschrift je Jahrgang, die Zeile zeigt dann nur Zahl und Titel */}
            {manyGrades && chapter.grade != null && chapter.grade !== shownChapters[i - 1]?.grade && (
              <div className="ls-cgrade" role="rowgroup"><div role="row"><span role="rowheader">Jahrgang {chapter.grade}</span></div></div>
            )}
            <div className={"ls-cgroup" + (isOpen ? " open" : "")} role="rowgroup">
              <div className="ls-crow ls-chap" role="row">
                <span role="cell" className="ls-cname">
                  <button type="button" className="ls-ctoggle" aria-expanded={isOpen} aria-label={`Abschnitte von ${chapterText(chapter)} ${isOpen ? "zuklappen" : "aufklappen"}`} onClick={() => toggle(chapter.key)}>
                    <ChevronRight size={18} aria-hidden="true" className="ls-chev" />
                  </button>
                  <a className="ls-clink" href={href.lernstandChapter(classId, chapter.key)}>
                    <b><ChapterName grade={chapter.grade} number={chapter.number} title={chapter.title} hideGrade={manyGrades || undefined} />{chapter.key === ls.focus?.key && <span className="cf-tag">Im Blick</span>} <ChevronRight size={16} aria-hidden="true" className="ls-clink-go" /></b>
                    <small>{chapter.freeOnly ? `nur selbst gewählt · ${blocks} ${blocks === 1 ? "Übung" : "Übungen"}` : `${blocks} ${blocks === 1 ? "Übung" : "Übungen"} verteilt · ${chapter.sections.length} ${chapter.sections.length === 1 ? "Abschnitt" : "Abschnitte"}`}{hwText(chapter.homework) ? ` · ${hwText(chapter.homework)}` : ""}</small>
                  </a>
                </span>
                <span role="cell" className="ls-ctrio"><KidBar kids={chapter.kids} /></span>
              </div>
              {isOpen && chapter.sections.map((section) => (
                <div key={section.key} className={"ls-crow ls-sec" + (section.problems.length ? " flagged" : "")} role="row">
                  <span role="cell" className="ls-cname">
                    <span>
                      <b>{section.number ? `${section.number} ` : ""}{section.title}</b>
                      {!section.problems.length && section.hardInBlocks! > section.kids.hilfe && <small className="ls-hard-note"><Flag size={12} aria-hidden="true" /> {section.hardInBlocks} {section.hardInBlocks === 1 ? "Schüler:in" : "Schüler:innen"} in einer Übung noch schwierig</small>}
                      <small>{section.blockIds.length} {section.blockIds.length === 1 ? "Übung" : "Übungen"} verteilt{hwText(section.homework) ? ` · ${hwText(section.homework)}` : ""}</small>
                      {section.problems.length > 0 && (
                        <span className="ls-inline-problems">
                          {section.problems.map((p) => <button key={p.blockId} type="button" className="ls-inline-problem" onClick={() => onProblem(p)}><Flag size={13} aria-hidden="true" /> Häufiger Fehler: {p.title}</button>)}
                        </span>
                      )}
                    </span>
                  </span>
                  <span role="cell" className="ls-ctrio"><KidBar kids={section.kids} size="sm" /></span>
                </div>
              ))}
            </div>
            </Fragment>
          );
        })}
      </div>
    </Card>
  );
}

/** ganze Kalendertage seit dem Zeitpunkt (heute = 0) */
const daysAgo = (iso: string) => Math.max(0, Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86_400_000));

/** „heute“, „gestern“, „vor 6 Tagen“, „vor 3 Wochen“ */
function agoText(iso: string): string {
  const days = daysAgo(iso);
  return days === 0 ? "heute" : days === 1 ? "gestern" : days < 14 ? `vor ${days} Tagen` : `vor ${Math.floor(days / 7)} Wochen`;
}

/** kurz neben der Lob-Medaille: „heute“, „6 T.“, „3 Wo.“ */
function agoShort(iso: string): string {
  const days = daysAgo(iso);
  return days === 0 ? "heute" : days < 14 ? `${days} T.` : `${Math.floor(days / 7)} Wo.`;
}

/** „Lob schicken …“: öffnet den Stapel-Dialog (Klassenseite und Startseite); `names` = Kinder mit Anlass aus „Loben“ */

export function PraiseButton({ classId, names, small = true, primary = false, label = "Lob schicken …", icon = true }: { classId: string; names: readonly { studentId: string; name: string; blocks: string[] }[]; small?: boolean; /** gefüllter Hauptknopf */ primary?: boolean; label?: string; /** Symbol vor dem Wort (in „Jetzt wichtig“ ohne, wie die anderen Knöpfe dort) */ icon?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={"button " + (primary ? "primary" : "secondary") + (small ? " small" : "")} title={`${names.length} ${names.length === 1 ? "Schüler:in" : "Schüler:innen"} mit Anlass`} onClick={() => setOpen(true)}>{icon && <><Award size={16} aria-hidden="true" /> </>}{label}</button>
      {open && <PraiseBatchDialog classId={classId} startWith={names[0]?.studentId} onClose={() => setOpen(false)} />}
    </>
  );
}

/** „Häufige Fehler“ als Popup (Startseite): lädt die häufigsten Fehler; „Als Hausaufgabe wiederholen …“ über den Verteilen-Dialog */
export function ProblemPopup({ classId, problem, classes, preset = "jahr", onClose }: { classId: string; problem: ProblemRef; classes: readonly ClassInfo[]; /** Zeitraum der Fehler (derselbe wie an der Karte „Jetzt wichtig“) */ preset?: RangePreset; onClose: () => void }) {
  const [detail, setDetail] = useState<ProblemDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const distribute = useDistribute({ classes: assignableClasses(classes, classId), backTo: null });
  const canEdit = assignableClasses(classes, classId).some((c) => c.id === classId);
  useEffect(() => {
    lernstandApi.problem(classId, problem.blockId, preset).then(setDetail).catch((err) => setError(errorMessage(err)));
  }, [classId, problem.blockId, preset]);
  return (
    <>
      <ProblemSheet
        ref_={problem}
        classId={classId}
        detail={detail}
        error={error}
        canEdit={canEdit}
        onClose={onClose}
        onLeave={onClose}
        onRepeat={() => {
          if (!detail) return;
          distribute.open({ type: "blocks", blockIds: [detail.blockId], label: `„${detail.title}“` }, {
            classIds: [classId], note: practiceNote(getBlockDef(detail.blockId), detail.level),
            ...(detail.studentIds?.length ? { studentIds: detail.studentIds } : {}),
          });
        }}
      />
      {distribute.element}
    </>
  );
}

// ---------------------------------------------------------------------------
// Detailblatt „Häufige Fehler“ einer Übung

export function ProblemSheet({ ref_, classId, detail, error, canEdit, onClose, onLeave, onRepeat, kidFrom }: { ref_: ProblemRef; classId: string; detail: ProblemDetail | null; error: string | null; canEdit: boolean; onClose: () => void; /** Sprung zu einer Schüler:in */ onLeave: () => void; onRepeat: () => void;
  /** Herkunft für die Namen (Zurück von der Seite der Schüler:in führt hierher) */ kidFrom?: StudentFrom }) {
  // Kurznamen der Klasse; bis die Klassenliste da ist, aus den betroffenen Kindern
  const kidNames = useClassShortNames(classId, detail?.kids);
  if (!detail) {
    return (
      <Dialog title={ref_.title} subtitle="Häufiger Fehler" onClose={onClose} wide>
        {error ? <ErrorBox message={error} /> : <Loading text="Die häufigsten Fehler werden geladen …" />}
      </Dialog>
    );
  }
  const hw = detail.homework?.open ? (detail.homework.due ? `Hausaufgabe bis ${wdm(detail.homework.due)}` : "Hausaufgabe ohne Termin") + (detail.homework.kids ? ` · ${detail.homework.kids === 1 ? "1 Schüler:in" : `${detail.homework.kids} Schüler:innen`}` : "") : null;
  return (
    <Dialog
      title={detail.title}
      subtitle={<>{detail.place}{hw ? ` · ${hw}` : ""}</>}
      onClose={onClose}
      wide
      actions={(
        <>
          <a className="button secondary" href={href.block(detail.blockId, hereHash())}><Eye size={18} aria-hidden="true" /> Übung ansehen ›</a>
          {canEdit && <button type="button" className="button primary" onClick={onRepeat}><Send size={18} aria-hidden="true" /> Als Hausaufgabe wiederholen …</button>}
        </>
      )}
    >
      <p className="ls-sheet-kicker">Häufiger Fehler</p>
      {detail.homework?.open && canEdit && <p className="ls-sheet-warn"><Info size={16} aria-hidden="true" /> Diese Übung läuft schon als Hausaufgabe{detail.homework.due ? ` bis ${wdm(detail.homework.due)}` : ""}. „Als Hausaufgabe wiederholen“ stellt eine zweite, zusätzliche Hausaufgabe. Die laufende bleibt bestehen.</p>}
      <p className="ls-sheet-sentence">{detail.sentence}</p>
      {detail.kids && detail.kids.length > 0 && (
        <div className="ls-sheet-kids">
          <h3 className="ls-h3">Betroffene Schüler:innen ({detail.kids.length})</h3>
          <ul className="ls-kidlinks">
            {detail.kids.map((kid) => <li key={kid.id}><a href={href.teacherStudent(classId, kid.id, "kapitel", "alle", { from: kidFrom })} onClick={onLeave} title={kid.name}>{kidNames.byId.get(kid.id) ?? kid.name} <ChevronRight size={15} aria-hidden="true" /></a></li>)}
          </ul>
        </div>
      )}
      <div className="ls-sheet-levels" role="table" aria-label="Schüler:innen je Stufe und Stand">
        <span className="ls-sheet-levels-head" role="row"><span role="columnheader">Stufe</span><span role="columnheader">Schüler:innen je Stand auf dieser Stufe</span></span>
        {([1, 2, 3] as const).filter((level) => detail.trio[level]).map((level) => (
          <span key={level} role="row" className={"ls-sheet-level" + (level === detail.level ? " hot" : "")}>
            <span role="cell">{levelWord(detail.blockId, level) || "alle"}{level === detail.level && detail.hot && <small>hier hakt es</small>}</span>
            <span role="cell">{(() => { const k = detail.trio[level]!; return k.sicher + k.weg + k.hilfe === 0 ? <span className="muted">noch nicht geübt</span> : <KidBar kids={k} size="sm" />; })()}</span>
          </span>
        ))}
      </div>
      <h3 className="ls-h3">Fehlerarten <InfoTip title="Fehlerarten" text={["Letzte 4 Runden der Schüler:innen, die diese Übung noch nicht sicher können.", "Zahlen: wie viele Schüler:innen, wie oft."]} /></h3>
      {!detail.mistakes.length && <p className="muted">Zu dieser Übung sind keine Fehlerarten gespeichert.</p>}
      <ul className="ls-mistakes">
        {detail.mistakes.map((m) => (
          <li key={m.code} className="ls-mistake">
            <div className="ls-mistake-head">
              <b>„{m.tag}“</b>
              <span className="muted">{m.kids} {m.kids === 1 ? "Schüler:in" : "Schüler:innen"} · {m.count}-mal</span>
            </div>
            {m.rule && <p className="ls-mistake-rule">{m.rule}</p>}
            {m.example && (
              <div className="ls-example">
                <ExampleText text={m.example.task} />
                {m.example.wrong && <p className="ls-example-answer">Eingabe <b className="ls-wrong">{m.example.wrong}</b>, richtig wäre <b className="ls-right">{m.example.right}</b></p>}
              </div>
            )}
            <p className="ls-names">{m.names.map(kidNames.byName).join(", ")}</p>
          </li>
        ))}
      </ul>
      {detail.others && detail.others.length > 0 && (
        <p className="ls-others">Weitere Schüler:innen mit eigenem Fehler: {detail.others.map((o) => `${kidNames.byName(o.name)} (${o.tag})`).join(", ")}</p>
      )}
      <p className="muted small-print">{detail.mistakes.some((m) => m.example) ? "Beispiel aus dem Aufgabengenerator, nicht von einer Schüler:in. " : ""}Namen alphabetisch.</p>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Schüler:innen

type SortKey = "name" | "zuletzt" | "aufgaben" | "stand" | "ha";
/** Spalte und Richtung, z. B. "aufgaben:desc" */
type Sort = `${SortKey}:${"asc" | "desc"}`;
/** erste Richtung beim Antippen: das Auffällige zuerst */
const FIRST_DIR: Record<SortKey, "asc" | "desc"> = { name: "asc", zuletzt: "asc", aufgaben: "asc", stand: "asc", ha: "asc" };
function StudentsTable({ classId, preset, chapter, urlChapter, head, filter, ready, followUp }: { classId: string; preset: RangePreset; chapter: string | null; /** Kapitelwahl, wie sie in der Adresse steht (bleibt beim Filterwechsel erhalten) */ urlChapter?: string; /** ‹ Kapitel › mit Grundzeile */ head: ReactNode;
  /** Kopf steht fest (Lernstand der Klasse geladen): vorher Platzhalter, damit die Überschrift nicht wechselt */
  ready: boolean;
  /** Filter steht in der Adresse („?zeigen=lange“), damit Links aus „Jetzt wichtig“ und der Startseite gefiltert öffnen */
  filter: KidListFilter;
  /** „Lange nicht geübt“ (dieselbe Regel wie in „Jetzt wichtig“); null = noch nicht geladen */
  followUp: readonly string[] | null }) {
  const [data, setData] = useState<ClassStudents | null>(null);
  const [error, setError] = useState<string | null>(null);
  // sortiert wird nur über die Spaltenköpfe (auch schmal: dort bleibt die Kopfzeile als Sortierleiste stehen)
  const [sortRaw, setSort] = useEntryState<string>("ls.sort2", "name:asc");
  const sort = (/^(name|zuletzt|aufgaben|stand|ha):(asc|desc)$/.test(sortRaw) ? sortRaw : "name:asc") as Sort;
  const [pickedKey, pickedDir] = sort.split(":") as [SortKey, "asc" | "desc"];
  // „zuletzt geübt“ (Name-Spalte) gibt es nur bei „Alle Kapitel“, die Spalte „Aufgaben“ (mit „zuletzt“ im Kapitel) nur bei „Ein Kapitel“
  const kap = data ? data.scope !== "alle" : true;
  const sortKey: SortKey = kap ? (pickedKey === "zuletzt" ? "name" : pickedKey) : pickedKey === "aufgaben" ? "name" : pickedKey;
  // Spalte der anderen Ansicht gemerkt: Ersatz ist „Name“ mit Standardrichtung, nicht mit der Richtung der fremden Spalte
  const sortDir = sortKey === pickedKey ? pickedDir : "asc";
  const setFilter = (next: KidListFilter) => navigate(href.lernstandKids(classId, next, urlChapter), { replace: true });
  const live = liveByStudent(useLive(classId));
  const load = useCallback(async () => {
    setError(null);
    try { setData(await lernstandApi.students(classId, preset, chapter)); } catch (err) { setError(errorMessage(err)); }
  }, [classId, preset, chapter]);
  useEffect(() => { void load(); }, [load]);
  // gerade gelobt: Haken und „Lob passt“ sofort nachführen
  useOnPraiseSent(classId, useCallback(() => void load(), [load]));
  const rows = useMemo(() => {
    const list = [...(data?.students ?? [])];
    const byName = (a: LsStudentRow, b: LsStudentRow) => a.name.localeCompare(b.name, "de");
    // aufsteigend gedacht; „desc“ dreht nur den Hauptschlüssel, der Name bleibt A–Z
    const cmp: Record<SortKey, (a: LsStudentRow, b: LsStudentRow) => number> = {
      name: () => 0,
      zuletzt: (a, b) => (a.last ?? "").localeCompare(b.last ?? ""),
      // Anzahl der Aufgaben im Kapitel (aufsteigend = wenigste zuerst), gleich viele: längere Pause zuerst
      aufgaben: (a, b) => a.tasks - b.tasks || (a.chapterLast ?? "").localeCompare(b.chapterLast ?? ""),
      stand: () => 0,
      ha: () => 0,
    };
    const sign = sortDir === "asc" ? 1 : -1;
    // Hausaufgaben: Anteil erledigter fälliger (aufsteigend = wenigste zuerst), gleich: mehr versäumte, dann mehr verspätete;
    // ist im Kapitel nichts fällig, zählt, was die Zelle zeigt (chapterHwRun): erledigte Teile der laufenden Hausaufgabe, „vorzeitig erledigt“ = alles;
    // Kinder ganz ohne Wert (keine Hausaufgabe, nichts offen) stehen in beiden Richtungen am Ende
    const hwOf = (r: LsStudentRow) => (kap ? r.chapterHomework ?? r.homework : r.homework);
    const hwShare = (r: LsStudentRow) => {
      const counts = hwOf(r);
      if (counts.due) return counts.done / counts.due;
      if (!kap) return null;
      const next = r.chapterHw?.next;
      if (next) return next.parts ? next.done / next.parts : 0;
      return counts.early > 0 ? 1 : null;
    };
    const byHw = (a: LsStudentRow, b: LsStudentRow) => {
      const x = hwShare(a), y = hwShare(b);
      if (x === null || y === null) return x === y ? byName(a, b) : x === null ? 1 : -1;
      return sign * (x - y || hwOf(b).missed - hwOf(a).missed || hwOf(b).late - hwOf(a).late) || byName(a, b);
    };
    // Stand wie der Balken, den man sieht (Wunsch Lehrkraft 27.10.): aufsteigend = Unterstützung zuerst – wenig Grün (sicher),
    // bei gleichem Grün mehr Rot (noch schwierig), dann weniger Beige (auf dem Weg). Wer im Kapitel noch nichts geübt hat
    // (leerer Balken), steht in beiden Richtungen am Ende – das ist kein „wenig sicher“, sondern ein eigener Fall.
    const share = (r: LsStudentRow, k: "sicher" | "weg" | "hilfe") => (r.coverage.total ? r.coverage[k] / r.coverage.total : 0);
    const emptyBar = (r: LsStudentRow) => r.coverage.sicher + r.coverage.weg + r.coverage.hilfe === 0;
    const byStand = (a: LsStudentRow, b: LsStudentRow) => {
      if (emptyBar(a) || emptyBar(b)) return emptyBar(a) === emptyBar(b) ? byName(a, b) : emptyBar(a) ? 1 : -1;
      return sign * (share(a, "sicher") - share(b, "sicher") || share(b, "hilfe") - share(a, "hilfe") || share(a, "weg") - share(b, "weg")) || byName(a, b);
    };
    list.sort(sortKey === "ha" ? byHw : sortKey === "stand" ? byStand : (a, b) => (sortKey === "name" ? sign * byName(a, b) : sign * cmp[sortKey](a, b) || byName(a, b)));
    return list.filter((row) => (filter !== "loben" || row.up) && (filter !== "lange" || (followUp ?? []).includes(row.id)));
  }, [data, kap, sortKey, sortDir, filter, followUp]);
  /** Spaltenkopf als Sortierknopf: erneut tippen dreht die Richtung */
  const sortBtn = (key: SortKey, label: string, title: string) => {
    const on = sortKey === key;
    const next: Sort = `${key}:${on ? (sortDir === "asc" ? "desc" : "asc") : FIRST_DIR[key]}`;
    return (
      <button type="button" className={"ls-sortbtn" + (on ? " on" : "")} aria-pressed={on} title={title} onClick={() => setSort(next)}>
        {label}<span aria-hidden="true">{on ? (sortDir === "asc" ? "▲" : "▼") : "↕"}</span>
      </button>
    );
  };
  const kidShort = useMemo(() => shortNames(data?.students ?? []), [data]);
  if (error) return <ErrorBox message={error} onRetry={() => void load()} />;
  // beim Wechsel „Ein Kapitel“ / „Alle Kapitel“ nicht kurz die Spalten der anderen Ansicht zeigen
  if (!data || !ready || (filter === "lange" && !followUp) || (data.scope === "alle") !== (chapter === ALL_CHAPTERS)) return <ListSkeleton title="Schüler:innen" />;
  const chapterAria = data.chapter ? chapterText({ grade: data.chapter.grade, number: data.chapter.number }) : "Alle Kapitel";
  return (
    <Card className="ls-kids">
      {head ?? <h2 className="ls-card-title">Schüler:innen</h2>}
      <FilterChips
        aria-label="Schüler:innen filtern"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "alle", label: "Alle", count: data.students.length },
          { value: "loben", label: "Lob passt", count: data.students.filter((r) => r.up).length },
          { value: "lange", label: "Lange nicht geübt", count: followUp?.length ?? 0 },
        ]}
        after={kap && data.chapter ? <a className="ls-raster-link" href={href.lernstandChapter(classId, data.chapter.key)} title="Kapitelseite: Schüler:innen und Übungen im Raster"><Grid3x3 size={14} aria-hidden="true" /> Kapitelseite</a> : undefined}
      />
      <p className="ls-cov-key"><StatusKey glossary={false} leicht={lernstandApp.leicht()} /></p>
      {/* „Alle Kapitel“: Name (mit zuletzt geübt), Stand, Hausaufgaben, Das fällt auf, Knöpfe. Ein Kapitel: dazu die Spalte „Aufgaben“, Stand, Aufgaben, Hausaufgaben und Hinweise nur für dieses Kapitel */}
      <div className={"ls-ktable " + (kap ? "k-kap" : "k-alle")} role="table" aria-label="Schüler:innen">
        <div className="ls-krow ls-khead" role="row">
          <span role="columnheader" className="ls-sortcol">{sortBtn("name", "Name", "Nach Name sortieren")}{!kap && <> · {sortBtn("zuletzt", "zuletzt geübt", "Nach letzter Übung sortieren (längste Pause zuerst)")}</>}</span>
          <span role="columnheader" className="ls-sortcol">{sortBtn("stand", "Stand", "Wie der Balken: wenigste sichere Übungen zuerst (bei Gleichstand mehr noch schwierig); noch nichts geübt am Ende")}</span>
          {kap && <span role="columnheader" className="ls-sortcol ls-tasks-head">{sortBtn("aufgaben", "Aufgaben", "Aufgaben in diesem Kapitel im gewählten Zeitraum und wann zuletzt geübt. Nach Anzahl sortieren (wenigste zuerst)")}</span>}
          <span role="columnheader" className="ls-hw-head">{sortBtn("ha", "Hausaufgaben", (kap ? "Hausaufgaben mit Übungen dieses Kapitels. " : "") + "Nach Anteil erledigter fälliger Hausaufgaben sortieren (wenigste zuerst; bei Gleichstand mehr versäumte, dann mehr verspätete)" + (kap ? ". Ist nichts fällig: nach erledigten Teilen der laufenden Hausaufgabe" : ""))}</span>
          <span role="columnheader" className="ls-khead-plain">Das fällt auf</span>
          <span role="columnheader" className="ls-kacts-head"><span className="visually-hidden">Aktionen</span></span>
        </div>
        {rows.map((row) => <StudentRow key={row.id} row={row} kap={kap} short={kidShort.get(row.id) ?? row.name} classId={classId} chapterLabel={chapterAria} classTasks={data.classTasks} live={live.get(row.id)} show={filter} kidFrom={urlChapter ? { kind: "kinder", chapter: urlChapter } : undefined} />)}
        {rows.length === 0 && <p className="muted ls-empty-row">{filter !== "alle" ? "Niemand passt zu dieser Auswahl. „Alle“ zeigt wieder alle." : "Keine Schüler:innen in dieser Klasse."}</p>}
      </div>
      <p className="ls-legend ls-krows-key">
        <span><ArrowUp size={14} aria-hidden="true" /> besser geworden</span>
        <span><Flag size={14} aria-hidden="true" /> häufiger Fehler</span>
        <span><Lightbulb size={14} aria-hidden="true" /> Tipp</span>
        <span><UserX size={14} aria-hidden="true" /> nie angemeldet</span>
        <span className="ls-hw-key">Hausaufgaben: x von y fälligen erledigt{kap && " (ist noch nichts fällig: läuft bis Termin, n von m Teilen erledigt)"} · <Clock size={12} aria-hidden="true" /> später · <CalendarX size={12} aria-hidden="true" /> versäumt</span>
      </p>
    </Card>
  );
}

/** ein Tabstopp je Zeile; Pfeil rechts/links wandert zu Trio, Hausaufgaben und Hinweis (Enter öffnet deren Tooltip) */
function rowKeys(event: ReactKeyboardEvent<HTMLDivElement>) {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>(".ls-row-link, .ls-above button")];
  const index = items.indexOf(document.activeElement as HTMLElement);
  if (index < 0) return;
  event.preventDefault();
  items[(index + (event.key === "ArrowRight" ? 1 : items.length - 1)) % items.length]?.focus();
}

function StudentRow({ row, kap, kidFrom, short, classId, chapterLabel, classTasks, live, show }: { /** Ein Kapitel: Aufgaben, Hausaufgaben und „Das fällt auf“ nur für dieses Kapitel (Spalte „Aufgaben“ statt „zuletzt“ unter dem Namen) */ kap: boolean; /** Kapitelwahl der Liste: Zurück von der Seite der Schüler:in führt mit ihr zurück */ kidFrom?: StudentFrom; /** Filter der Liste: die Seite des Kindes blättert und kehrt in diese Liste zurück */ show: KidListFilter; row: LsStudentRow; /** Kurzname („Lea K.“); voller Name im title */ short: string; classId: string; chapterLabel: string; classTasks: LsClassTasks; /** übt gerade / eben online */ live?: LiveStudent }) {
  const hw = (kap ? row.chapterHomework : undefined) ?? row.homework;
  // Ein Kapitel: dieselben Hinweise wie bei „Alle Kapitel“, nur die zu Übungen dieses Kapitels (ohne Kapitelbezug, z. B. Pause, keiner)
  const notices = (kap ? row.chapterNotices : row.notices) ?? (!kap && row.notice ? [row.notice] : []);
  const notice = notices[0] ?? null;
  const moreNotices = Math.max(0, notices.length - 1);
  const hwRun = kap ? chapterHwRun(row) : null;
  const [praise, setPraise] = useState(false);
  // in der Ruhezeit gelobt
  const praised = row.praisedAt && Date.now() - new Date(row.praisedAt).getTime() < PRAISE_QUIET_DAYS * 86_400_000 ? { day: dayText(row.praisedAt), ago: agoText(row.praisedAt) } : null;
  const praiseTitle = `${row.name} loben` + (row.up ? (praised ? ", besonderer Anlass" : ", Lob passt") : "") + (row.praisedAt ? `. Zuletzt gelobt ${dayText(row.praisedAt)}` : "");
  /** schmale Ansicht: Zeile aufgeklappt (Auffälliges, Aufgaben, Aktionen) */
  const [open, setOpen] = useState(false);
  // wie StatusTag: „sicher im Geübten“ (partial) zeigt das Zeichen „auf dem Weg“
  const shownStatus: LsStatus = row.partial ? "weg" : row.status;
  const statusWord = row.partial ? "sicher im Geübten" : STATUS_LABEL[row.status];
  // ein Tabstopp je Zeile: der Name ist ein Link über die ganze Zeile; Trio, HA und Hinweis bleiben antippbar (ohne Tabstopp)
  return (
    <div className={"ls-krow" + (row.hasLoggedIn ? "" : " never") + (open ? " open" : "")} role="row" onKeyDown={rowKeys}>
      <span role="cell" className="ls-kname">
        <a className="ls-row-link" href={href.teacherStudent(classId, row.id, "kapitel", show, { from: kidFrom })} title={row.name}>{short}{live && <LiveDot s={live} />}{kap && !row.hasLoggedIn && <><UserX size={14} aria-hidden="true" className="ls-never-ic" /><span className="visually-hidden"> nie angemeldet</span></>} <ChevronRight size={15} aria-hidden="true" /></a>
        {/* im Filter „Lange nicht geübt“ steht der Zeitpunkt schon als Grund in „Das fällt auf“: nicht doppelt */}
        {/* Filter „Lob passt“ ohne Spalte „Das fällt auf“: der Grund steht unter dem Namen */}
        {kap && show === "loben" && row.up && <small className="ls-kup"><ArrowUp size={13} aria-hidden="true" /> {(row.chapterNotices ?? []).some((n) => n.kind === "up") ? "besser geworden" : "besser in anderem Kapitel"}</small>}
        {/* „Lange nicht geübt“ gilt für alle Kapitel: ohne Hinweis „Pause“ (er hat keinen Kapitelbezug) steht der Grund unter dem Namen */}
        {kap && show === "lange" && <small>{!row.hasLoggedIn ? <><UserX size={13} aria-hidden="true" /> nie angemeldet</> : row.last ? `alle Kapitel: zuletzt ${dayLabel(row.last)}` : "noch nicht geübt"}</small>}
        {!kap && !(show === "lange" && row.notice?.kind === "pause") && <small>{!row.hasLoggedIn ? <><UserX size={13} aria-hidden="true" /> nie angemeldet</> : row.last ? `zuletzt ${dayLabel(row.last)}` : "noch nicht geübt"}</small>}
      </span>
      <span role="cell" className="ls-kstand ls-above">
        {/* nur Balken (Anteil) + Wort; die Zahlen stehen im Tooltip und in der Spalte „Aufgaben“ */}
        {/* obere Zeile: Stand-Symbol · Balken (Wort nur im title und für Vorleser); darunter „x von y verteilten sicher“ */}
        <span className="ls-kstand-top">
          {row.practiced > 0 && <span className={"ls-status " + shownStatus + (row.partial ? " partial" : "")}><StatusMark status={shownStatus} word={false} label={statusWord} /></span>}
          <CoverageButton coverage={row.coverage} trio={row.trio} partial={row.partial} tasks={row.tasks} classTasks={classTasks} title={`${row.name}, ${chapterLabel}`} tabIndex={-1} showText={false} leicht={row.coverage.leicht} leichtWords={leichtDavon(row.coverage.leicht)} />
        </span>
      </span>
      {kap && <span role="cell" className="ls-kauf ls-above">
        {row.tasks > 0
          ? <span className="ls-kauf-line"><span className="ls-kauf-n"><b>{row.tasks}</b> {row.tasks === 1 ? "Aufgabe" : "Aufgaben"}{row.chapterLast && <><span aria-hidden="true"> ·</span><span className="visually-hidden">,</span></>}</span>{row.chapterLast && <> <span className="ls-kauf-last">zuletzt {dayLabel(row.chapterLast)}</span></>}</span>
          : <span className="ls-kauf-none">{NO_TASKS}</span>}
      </span>}
      <span role="cell" className="ls-khw ls-above">
        {hwRun ? <>
          <span className="ls-hw-run">
            <span className="ls-hw-long"><span className={"ls-hw-run-head" + (hwRun.running ? " going" : "")}>{hwRun.head}{hwRun.progress && <span className="ls-hw-run-sep" aria-hidden="true"> ·</span>}</span>{hwRun.progress && <> <span className="ls-hw-run-prog">{hwRun.progress}</span></>}</span>
            <span className="ls-hw-short" aria-hidden="true">{hwRun.short}</span>
          </span>
          <span className="visually-hidden">Hausaufgaben: {hwRun.head}{hwRun.progress ? `, ${hwRun.progress}` : ""}</span>
        </> : <TipButton
          className="ls-hw-counts"
          tabIndex={-1}
          label={`Hausaufgaben: ${hw.done} von ${hw.due} erledigt, ${hw.late} später, ${hw.missed} versäumt, ${hw.early} vorzeitig erledigt, ${hw.running} noch offen`}
          tip={{ title: "Hausaufgaben", rows: [{ text: "Fällig ist, wessen Termin bis heute liegt." }, { text: "Vorzeitig erledigt zählt nicht dazu, noch offen sind die mit Termin heute oder später." }], compact: true }}
        >
          <span className="ls-hw-line">
            <span className={hw.due && hw.done === hw.due ? "ok" : ""}><span className="ls-hw-long"><b>{hw.done}</b> von {hw.due} erledigt</span><span className="ls-hw-short" aria-hidden="true"><b>{hw.done}</b>/{hw.due}<span className="ls-hw-sw"> erledigt</span></span></span>
            {hw.late > 0 && <span className="late"><Clock size={14} aria-hidden="true" />{hw.late}<span className="ls-hw-word">später</span></span>}
            {hw.missed > 0 && <span className="missed"><CalendarX size={14} aria-hidden="true" />{hw.missed}<span className="ls-hw-word">versäumt</span></span>}
          </span>
          {hw.early > 0 && <span className="early">+{hw.early} vorzeitig erledigt</span>}
        </TipButton>}
      </span>
      <span role="cell" className="ls-knotice ls-above">
        {/* Titel und „+n“ in einer Zeile, Übung darunter einzeilig (voller Text im Tooltip); ohne Hinweis nur „+n weitere“ */}
        {notice
          ? <NoticeChip notice={notice} tabIndex={-1} oneLine more={moreNotices ? { n: moreNotices, href: href.teacherStudent(classId, row.id, "kapitel", show, { from: kidFrom }), title: `${moreNotices} weitere ${moreNotices === 1 ? "Hinweis" : "Hinweise"} auf der Seite der Schüler:in` } : undefined} />
          : moreNotices ? <a className="ls-more-btn" href={href.teacherStudent(classId, row.id, "kapitel", show, { from: kidFrom })} tabIndex={-1} title={`${moreNotices} weitere ${moreNotices === 1 ? "Hinweis" : "Hinweise"} auf der Seite der Schüler:in`}>+{moreNotices} weitere</a> : null}
      </span>
      {/* schmale Ansicht: Auffälliges als Symbol und Aufklappen (die ganze Zeile ist antippbar); breit nicht sichtbar */}
      {notice && <span className="ls-kchip" aria-hidden="true" title={notice.words}><NoticeIcon kind={notice.kind} /><span>{notice.words}</span></span>}
      <button type="button" className="ls-ktoggle" aria-expanded={open} aria-label={`${row.name}: Details ${open ? "zuklappen" : "aufklappen"}`} onClick={() => setOpen(!open)}>
        {notice && <NoticeIcon kind={notice.kind} />}
        <ChevronDown size={18} aria-hidden="true" className="ls-ktoggle-chev" />
      </button>
      {open && (
        <div className="ls-kdetail">
          {/* nur, was die Zeile nicht schon zeigt: Stand-Wort und „x von y sicher“ nur ganz schmal (dort zeigt die Zeile nur den
              Balken), Hausaufgaben nur die Einzelheiten neben „x/y erledigt“, Hinweise ohne den, der schon als Chip in der Zeile steht */}
          <section className="ls-kd-tile ls-kd-stand">
            <h4>Stand</h4>
            <p>{row.practiced > 0 ? <><span className={"ls-status " + shownStatus + (row.partial ? " partial" : "")}><StatusMark status={shownStatus} word={false} label={statusWord} /></span> {statusWord}</> : "noch nichts geübt"}{row.coverage.total > 0 && <small><b>{row.coverage.sicher}</b> von {row.coverage.total} verteilten sicher</small>}{(row.coverage.leicht ?? 0) > 0 && <small className="ls-kstand-leicht">{wegWords(row.coverage, { short: true })}</small>}</p>
          </section>
          {kap && (
            <section className="ls-kd-tile ls-kd-kauf">
              <h4>Aufgaben</h4>
              <p>{row.tasks > 0 ? <><span><b>{row.tasks}</b> {row.tasks === 1 ? "Aufgabe" : "Aufgaben"}</span>{row.chapterLast && <small>zuletzt {dayLabel(row.chapterLast)}</small>}</> : NO_TASKS}</p>
            </section>
          )}
          {hwRun && (
            <section className="ls-kd-tile">
              <h4>Hausaufgaben</h4>
              <p><span>{hwRun.head}</span>{hwRun.progress && <small>{hwRun.progress}</small>}</p>
            </section>
          )}
          {!hwRun && (hw.due > 0 || hw.late > 0 || hw.missed > 0 || hw.early > 0 || hw.running > 0) && (
            <section className="ls-kd-tile">
              <h4>Hausaufgaben</h4>
              <ul className="ls-kd-hw">
                <li><b>{hw.done}</b> von {hw.due} erledigt</li>
                {hw.late > 0 && <li className="late"><Clock size={14} aria-hidden="true" /><b>{hw.late}</b> später</li>}
                {hw.missed > 0 && <li className="missed"><CalendarX size={14} aria-hidden="true" /><b>{hw.missed}</b> versäumt</li>}
                {hw.early > 0 && <li className="early"><b>{hw.early}</b> vorzeitig erledigt</li>}
                {hw.running > 0 && <li className="running"><b>{hw.running}</b> noch offen</li>}
              </ul>
            </section>
          )}
          {(() => {
            const list = notices;
            if (!list.length) return null;
            return (
              <section className={"ls-kd-notices" + (list.length === 1 ? " only-first" : "")}>
                <h4>Das fällt auf</h4>
                <ul>
                  {list.map((n, i) => (
                    <li key={i} className={i === 0 ? "first" : undefined}><NoticeIcon kind={n.kind} /><span><b>{n.words}</b>{n.block && <small>{n.block}</small>}</span></li>
                  ))}
                </ul>
              </section>
            );
          })()}
          <div className="ls-kd-acts">
            {row.hasLoggedIn && <button type="button" className={"ls-kd-btn" + (row.up ? " up" : "")} onClick={() => setPraise(true)}><Award size={17} aria-hidden="true" /> Lob schicken …{praised && <small className="muted">gelobt {praised.ago}</small>}</button>}
            <a className="ls-kd-btn" href={href.teacherStudent(classId, row.id, "runden", show, { from: kidFrom })}><History size={17} aria-hidden="true" /> Verlauf</a>
            <a className="ls-kd-btn" href={href.talkSheet(classId, row.id, { show, from: kidFrom })}><FileText size={17} aria-hidden="true" /> Gesprächsbogen</a>
          </div>
        </div>
      )}
      {/* Aktionen je Zeile (nur Symbole): Loben – hervorgehoben bei Anlass –, Verlauf, Gesprächsbogen */}
      <span role="cell" className="ls-kacts ls-above">
        {row.hasLoggedIn && (
          <button type="button" className={"ls-act" + (row.up ? " up" : "") + (row.praisedAt ? " ls-act-ago" : "")} tabIndex={-1} title={praiseTitle} aria-label={praiseTitle} onClick={() => setPraise(true)}>
            {/* Abstand zum letzten Lob im Knopf neben der Medaille: wer schon gelobt wurde, sieht man in der Liste auf einen Blick (Wunsch Lehrkraft 18.11.2026);
                kurz, damit die Zeile nicht höher wird; der Tag steht im Tooltip und für Vorleser im Namen des Knopfs */}
            {row.praisedAt && <small aria-hidden="true">{agoShort(row.praisedAt)}</small>}
            <Award size={18} aria-hidden="true" />
          </button>
        )}
        <a className="ls-act" href={href.teacherStudent(classId, row.id, "runden", show, { from: kidFrom })} tabIndex={-1} title={`Verlauf von ${row.name}`} aria-label={`Verlauf von ${row.name}`}><History size={18} aria-hidden="true" /></a>
        <a className="ls-act" href={href.talkSheet(classId, row.id, { show, from: kidFrom })} tabIndex={-1} title={`Gesprächsbogen für ${row.name}`} aria-label={`Gesprächsbogen für ${row.name}`}><FileText size={18} aria-hidden="true" /></a>
      </span>
      {praise && <PraiseDialog classId={classId} studentId={row.id} name={row.name} onClose={() => setPraise(false)} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Kapitelseite: Schüler:innen × Übungen eines Kapitels (früher „Raster“)

/** Raster-Tabelle mit Verlaufsrand rechts und Hinweis „→ weitere Übungen“, solange rechts noch Spalten verborgen sind */
export function GridScroll({ children, more: moreText = "weitere Übungen", down }: { children: ReactNode; /** Wort im Hinweis, z. B. „weitere Aufgaben“ */ more?: string;
  /** senkrecht: Text des Hinweises unten, solange Zeilen verborgen sind (n = Zeilen im Tabellenkörper, die mehr als zur Hälfte verborgen sind) */ down?: (n: number) => string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  // verborgene Zeilen unten (iPad: kein sichtbarer Scrollbalken, die Tabelle wirkt sonst zu Ende); null = alles sichtbar
  const [below, setBelow] = useState<number | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      setMore(element.scrollLeft + element.clientWidth < element.scrollWidth - 4);
      if (element.scrollTop + element.clientHeight >= element.scrollHeight - 4) { setBelow(null); return; }
      const bottom = element.getBoundingClientRect().bottom;
      setBelow([...element.querySelectorAll("tbody tr")].filter((row) => { const r = row.getBoundingClientRect(); return r.top + r.height / 2 > bottom; }).length);
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);
    if (element.firstElementChild) observer?.observe(element.firstElementChild);
    element.addEventListener("scroll", measure, { passive: true });
    return () => { observer?.disconnect(); element.removeEventListener("scroll", measure); };
  }, []);
  return (
    <div className={"ls-grid-scroll" + (more ? " more-right" : "") + (down && below !== null ? " more-down" : "")}>
      <div ref={ref} className="ls-grid-wrap">{children}</div>
      {more && <span className="ls-grid-more" aria-hidden="true">→ {moreText}</span>}
      {down && below !== null && (
        <button type="button" className="ls-grid-more down" onClick={() => ref.current?.scrollBy({ top: ref.current.clientHeight * 0.8, behavior: "smooth" })}>
          ↓ {down(below)}
        </button>
      )}
    </div>
  );
}

/**
 * Kapitelseite (…/lernstand/kapitel/:cid): Kopf „‹ Kapitel › “ mit Grundzeile, Filter in der Adresse, Tabelle. Zelle → Verlauf
 * als Fenster mit eigener Adresse (Browser-Zurück schließt es), Name → Seite der Schüler:in (Zurück führt hierher).
 */
function ChapterPage({ classId, classGrade, preset, onPreset, range, steps, page, reason }: { classId: string; /** Jahrgang der Klasse: der Jahrgang eines Kapitels steht nur bei Abweichung */ classGrade: number | null; preset: RangePreset;
  /** Zeitraum ändern: er bestimmt Aufgaben und selbst gewählte Zellen der Tabelle, darum steht er hier sichtbar */ onPreset: (preset: RangePreset) => void;
  range?: { from: string; preset: RangePreset };
  /** Kapitel aus der Kapitelliste: Kopf schon beim Laden (kein Wechsel der Überschrift) */ steps?: readonly { key: string; number: string; title: string }[];
  page: { key: string; filter: ChapterFilter; history?: HistoryRef }; /** Grundzeile des Kapitels */ reason: (key: string) => ReactNode }) {
  const chapter = page.key;
  const gridFilter = page.filter;
  const [data, setData] = useState<ClassGrid | null>(null);
  const [error, setError] = useState<string | null>(null);
  const historyDialog = useUrlDialog(!!page.history);
  // ein Filter (in der Adresse): alle · nur Schüler:innen mit „noch schwierig“ · nur Übungen mit offener Hausaufgabe
  const setGridFilter = (next: ChapterFilter) => navigate(href.lernstandChapter(classId, chapter, next), { replace: true });
  const onlyHard = gridFilter === "schwierig";
  const onlyHw = gridFilter === "ha";
  // eingeklappte Abschnitte: je Schüler:in nur eine Sammelzelle (für den Überblick über die Abschnitte)
  const [folded, setFolded] = useEntryState<string[]>("ls.grid.folded", []);
  // Kapitel, in denen die selbst gewählten (nicht verteilten) Übungen ausgeklappt sind – standardmäßig eingeklappt
  const [freeOpen, setFreeOpen] = useEntryState<string[]>("ls.grid.free", []);
  const live = liveByStudent(useLive(classId));
  const kidShort = useMemo(() => shortNames(data?.students ?? []), [data]);
  // beim Blättern bleibt das vorige Kapitel gedimmt stehen, bis das neue da ist; nur die jüngste Anfrage zählt
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const latest = useRef(0);
  const load = useCallback(async () => {
    const ticket = ++latest.current;
    setError(null);
    try {
      const grid = await lernstandApi.grid(classId, preset, chapter);
      if (ticket === latest.current) { setData(grid); setLoadedFor(chapter); }
    } catch (err) { if (ticket === latest.current) setError(errorMessage(err)); }
  }, [classId, preset, chapter]);
  useEffect(() => { void load(); }, [load]);
  // unbekanntes Kapitel (alte Lesezeichen): der Server liefert das Kapitel im Blick, die Adresse zieht nach
  useEffect(() => {
    if (loadedFor === chapter && data?.chapter && data.chapter.key !== chapter) navigate(href.lernstandChapter(classId, data.chapter.key, gridFilter, page.history), { replace: true });
  }, [data, loadedFor, chapter, classId, gridFilter, page.history]);
  const stale = loadedFor !== chapter;
  const back = <a className="button secondary ls-back" href={href.lernstand(classId)}><ChevronLeft size={18} aria-hidden="true" /> Alle Kapitel</a>;
  if (error) return <>{back}<ErrorBox message={error} onRetry={() => void load()} /></>;
  if (!data) {
    // Kopf des Kapitels sofort (aus der Kapitelliste), darunter der Platzhalter der Tabelle
    const known = steps?.find((c) => c.key === chapter);
    if (!known || !steps) return <ListSkeleton title="Kapitel" />;
    // Platzhalter in der Form der fertigen Seite (Grundzeile, Filter, Legende, Tabelle), damit nichts nachrutscht
    return (
      <Card className="ls-gridcard">
        <ChapterStep classGrade={classGrade} chapters={steps} current={known} hrefOf={(key) => href.lernstandChapter(classId, key, gridFilter)} back={back} reason={<div className="cf-row">{reason(chapter)}</div>} />
        <div role="status" aria-label="Wird geladen" className="ls-grid-sk">
          <Sk w={420} h={34} style={{ borderRadius: 999 }} />
          <Sk w={360} h={20} />
          <Sk h={28} />
          <Sk h={360} />
        </div>
      </Card>
    );
  }
  if (!data.chapter) return <>{back}<Empty icon={<Grid3x3 size={28} />} title="Noch nichts verteilt oder geübt." text="Sobald die Klasse Übungen bekommt, erscheint hier die Tabelle des Kapitels." /></>;
  const chapterKey = data.chapter.key;
  const from: StudentFrom = { kind: "kapitel", chapter: chapterKey };
  const freeTotal = onlyHw ? 0 : data.sections.reduce((n, s) => n + (s.freeBlocks?.length ?? 0), 0);
  const showFree = freeTotal > 0 && freeOpen.includes(chapterKey);
  const toggleFree = () => setFreeOpen((list) => (list.includes(chapterKey) ? list.filter((k) => k !== chapterKey) : [...list, chapterKey]));
  type GBlock = (typeof data.sections)[number]["blocks"][number] & { free: boolean };
  // selbst gewählte Übungen an ihrer Stelle im Buch zwischen die verteilten einsortieren (nur ausgeklappt)
  const withFree = (s: (typeof data.sections)[number], own: GBlock[]): GBlock[] => {
    if (!showFree || !s.freeBlocks?.length) return own;
    const at = (after: string | null) => (s.freeBlocks ?? []).filter((f) => f.after === after).map((f): GBlock => ({ ...f, free: true }));
    return [...at(null), ...own.flatMap((b) => [b, ...at(b.id)])];
  };
  const sections = data.sections.map((s) => {
    const own = (onlyHw ? s.blocks.filter((b) => b.homework) : s.blocks).map((b): GBlock => ({ ...b, free: false }));
    const blocks = withFree(s, own);
    // Sammelspalte eines eingeklappten Abschnitts: verteilte Übungen sind Maßstab; nur ohne sie die selbst gewählten
    return { ...s, blocks, fold: own.length ? own : blocks, free: s.freeBlocks?.length ?? 0, folded: folded.includes(s.key) };
  }).filter((s) => s.blocks.length);
  const blocks = sections.flatMap((s) => s.blocks.map((b, i) => ({ ...b, first: i === 0 })));
  const toggle = (key: string) => setFolded((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));
  const allFolded = sections.every((s) => s.folded);
  const foldAll = () => setFolded(allFolded ? [] : sections.map((s) => s.key));
  // Spalten der Tabelle: offene Abschnitte je Übung, eingeklappte als eine Sammelspalte
  type Col = { kind: "block"; b: (typeof blocks)[number] } | { kind: "sec"; s: (typeof sections)[number] };
  const cols: Col[] = sections.flatMap((s): Col[] => (s.folded ? [{ kind: "sec", s }] : s.blocks.map((b, i) => ({ kind: "block", b: { ...b, first: i === 0 } }))));
  const students = [...data.students]
    .filter((st) => !onlyHard || blocks.some((b) => st.cells[b.id]?.status === "hilfe"))
    .sort((a, b) => Number(b.hasLoggedIn) - Number(a.hasLoggedIn) || a.name.localeCompare(b.name, "de"));
  const allBlocks = data.sections.flatMap((s) => s.blocks);
  const filters = (
    <FilterChips
      aria-label="Tabelle filtern"
      value={gridFilter}
      onChange={setGridFilter}
      options={[
        { value: "alle", label: "Alle", count: data.students.length },
        { value: "schwierig", label: "Noch schwierig", count: data.students.filter((st) => allBlocks.some((b) => st.cells[b.id]?.status === "hilfe")).length },
        { value: "ha", label: "Mit offener Hausaufgabe", count: allBlocks.filter((b) => b.homework).length },
      ]}
    />
  );
  return (
    <Card className={"ls-gridcard" + (stale ? " refreshing" : "")}>
      <ChapterStep
        classGrade={classGrade}
        chapters={data.chapters}
        current={data.chapter}
        hrefOf={(key) => href.lernstandChapter(classId, key, gridFilter)}
        back={back}
        reason={<div className="cf-row">{reason(chapterKey)}</div>}
      />
      {filters}
      <p className="ls-cov-key"><StatusKey stages glossary={false} /> <InfoTip title="Tabelle des Kapitels" text={["Zelle: Stand heute. Antippen öffnet den Verlauf der Schüler:in in dieser Übung.", "Spalten „selbst gewählt“ zählen nicht zum Stand."]} /></p>
      <div className="ls-grid-links">
        <button type="button" className="link-button ls-g-foldall" onClick={foldAll}>{allFolded ? "Alle aufklappen" : "Alle einklappen"}</button>
        {freeTotal > 0 && <button type="button" className="link-button ls-g-freebtn" aria-pressed={showFree} onClick={toggleFree}>{showFree ? `− selbst gewählte ausblenden` : `+ ${freeTotal} selbst gewählt`}</button>}
        {/* Zeitraum rechts: der Stand gilt heute (Grundzeile), Aufgaben und selbst gewählte Zellen im Zeitraum */}
        <span className="ls-grid-range">Aufgaben im Zeitraum <RangeSelect preset={preset} from={range?.from} fromPreset={range?.preset} onChange={onPreset} /></span>
      </div>
      {blocks.length > 0 && students.length > 0 ? (
      <GridScroll down={(n) => (n === 1 ? "noch 1 Schüler:in" : n > 1 ? `noch ${n} Schüler:innen` : "Summenzeile")}>
        <table className="ls-grid">
          <thead>
            <tr>
              <th className="ls-g-name" />
              {sections.map((s) => (
                <th key={s.key} colSpan={s.folded ? 1 : s.blocks.length} className={"ls-g-sec" + (s.folded ? " folded" : "") + (!s.folded && s.blocks.length <= 2 ? " narrow" : "")}>
                  <button type="button" className="ls-g-secbtn" aria-expanded={!s.folded} title={`${s.number} ${s.title}`.trim() + (s.folded ? ", aufklappen" : ", einklappen")} onClick={() => toggle(s.key)}>
                    <ChevronRight size={14} aria-hidden="true" className="ls-chev" /><span className="ls-g-secname">{s.number && <b>{s.number}</b>} {!s.folded && s.title}</span>
                  </button>
                </th>
              ))}
            </tr>
            <tr>
              <th className="ls-g-name ls-g-kind" scope="col">Schüler:in</th>
              {cols.map((c) => c.kind === "sec" ? (
                <th key={c.s.key} scope="col" className="ls-g-col first ls-g-seccol">
                  <button type="button" className="ls-g-colbtn" title={`${c.s.number} ${c.s.title}, aufklappen`.trim()} onClick={() => toggle(c.s.key)}>
                    <span className="ls-g-colname">{c.s.title}</span>
                    <small className="ls-g-count">{c.s.fold.length} Üb.</small>
                  </button>
                </th>
              ) : (
                <th key={c.b.id} scope="col" className={"ls-g-col" + (c.b.first ? " first" : "") + (c.b.free ? " free" : "")}>
                  <a className="ls-g-colbtn" href={href.lernstandBlock(classId, chapterKey, c.b.id)} title={`${c.b.title}${c.b.free ? ", selbst gewählt (nicht verteilt)" : ""}: Schüler:innen nach Stand und häufige Fehler`}>
                    <span className="ls-g-colname">{c.b.title}</span>
                  </a>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map((st) => (
              <tr key={st.id} className={st.hasLoggedIn ? "" : "never"}>
                <th scope="row" className="ls-g-name ls-live-name">
                  <a href={href.teacherStudent(classId, st.id, "kapitel", "alle", { from })} title={st.name}>{kidShort.get(st.id) ?? st.name}{live.get(st.id) && <LiveDot s={live.get(st.id)!} />}</a>
                  <small>{st.hasLoggedIn ? STATUS_LABEL[st.status] : "noch nie angemeldet"}</small>
                </th>
                {cols.map((c) => {
                  if (c.kind === "sec") {
                    // Sammelzelle: ein Punkt je Übung in der Farbe des Stands
                    const states = c.s.fold.filter((b) => !b.free || st.cells[b.id]).map((b) => st.cells[b.id]?.status ?? "offen");
                    const sure = states.filter((x) => x === "sicher").length;
                    const label = `${st.name}, ${c.s.number} ${c.s.title}: ${sure} von ${states.length} sicher${states.includes("hilfe") ? ", etwas noch schwierig" : ""}`;
                    return (
                      <td key={c.s.key} className="ls-g-cell first ls-g-seccell">
                        <span className="ls-g-pips" role="img" aria-label={label} title={label}>{states.map((x, i) => <i key={i} className={"ls-g-pip " + x} />)}</span>
                      </td>
                    );
                  }
                  const b = c.b;
                  const cell = st.cells[b.id];
                  // selbst gewählt: nur Kinder mit Aufgaben im Zeitraum haben eine Zelle – sonst bleibt sie leer (kein „offen“-Kreis)
                  if (!cell) return <td key={b.id} className={"ls-g-cell free" + (b.first ? " first" : "")} />;
                  const label = `${st.name}, ${b.title}${b.free ? " (selbst gewählt)" : ""}: ${STATUS_LABEL[cell.status]}${cell.tasks ? `, ${cell.tasks} Aufgaben im Zeitraum` : ""}`;
                  return (
                    <td key={b.id} className={"ls-g-cell" + (b.first ? " first" : "") + (b.free ? " free" : "")}>
                      <button type="button" className={"ls-g-cellbtn " + cell.status} aria-label={label} title={label} onClick={() => historyDialog.open(href.lernstandChapter(classId, chapterKey, gridFilter, { studentId: st.id, blockId: b.id }))}>
                        <StatusMark status={cell.status} word={false} size={cell.status === "hilfe" ? 24 : 20} />
                        {cell.status !== "offen" && <StageDots levels={b.levels} sure={cell.sure} compact />}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot className="ls-g-foot">
            <tr>
              <th scope="row" className="ls-g-name">sicher / geübt</th>
              {cols.map((c) => {
                if (c.kind === "sec") {
                  const sure = c.s.fold.reduce((n, b) => n + b.kids.sicher, 0);
                  const practiced = c.s.fold.reduce((n, b) => n + b.kids.sicher + b.kids.weg + b.kids.hilfe, 0);
                  const hard = c.s.fold.reduce((n, b) => n + b.kids.hilfe, 0);
                  return <td key={c.s.key} className="ls-g-sum first">{sure}/{practiced}{hard > 0 && <small className="ls-g-hard"><b>!</b> {hard}</small>}</td>;
                }
                const b = c.b;
                const practiced = b.kids.sicher + b.kids.weg + b.kids.hilfe;
                return (
                  <td key={b.id} className={"ls-g-sum" + (b.first ? " first" : "") + (b.free ? " free" : "")}>
                    {b.kids.sicher}/{practiced}
                    {b.kids.hilfe > 0 && <small className="ls-g-hard"><b>!</b> {b.kids.hilfe}</small>}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </GridScroll>
      ) : <p className="muted ls-empty-row">Nichts für diese Filter.</p>}
      {page.history && (
        <HistoryDialog
          classId={classId}
          studentId={page.history.studentId}
          name={data.students.find((st) => st.id === page.history!.studentId)?.name ?? ""}
          target={{ blockId: page.history.blockId, title: [...data.sections.flatMap((x) => x.blocks), ...data.sections.flatMap((x) => x.freeBlocks ?? [])].find((b) => b.id === page.history!.blockId)?.title ?? "" }}
          studentHref={href.teacherStudent(classId, page.history.studentId, "kapitel", "alle", { from })}
          onClose={() => historyDialog.close(href.lernstandChapter(classId, chapterKey, gridFilter))}
        />
      )}
    </Card>
  );
}

/** Stand der Klasse in einer Übung (Spaltenkopf im Raster): Kinder je Stand als Balken, darunter die Kinder nach Stand – Namen führen zur Kindseite */
export function BlockStandDialog({ classId, target, names, from, onClose }: { classId: string; /** veraltet: der Dialog folgt dem gemerkten Zeitraum und zeigt ihn selbst */ preset?: RangePreset; target: { blockId: string; title: string }; names: ReadonlyMap<string, string>; /** Herkunft für die Namen (z. B. die Kapitelseite): Zurück führt dorthin */ from?: StudentFrom; onClose: () => void }) {
  const [preset, setPreset] = useRangePreset();
  const [stand, setStand] = useState<BlockStand | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { lernstandApi.blockStand(classId, target.blockId, preset).then(setStand).catch((err) => setError(errorMessage(err))); }, [classId, target.blockId, preset]);
  return (
    <Dialog
      title={target.title}
      subtitle="Stand der Klasse in dieser Übung"
      onClose={onClose}
      wide
      // Zeitraum in der Fußzeile neben „Übung ansehen ›“: steht immer ganz im Bild (unten im Inhalt wurde er auf dem iPad abgeschnitten)
      actions={(
        <>
          <span className="muted small-print ls-range-line ls-range-foot">Aufgaben im Zeitraum <RangeSelect preset={preset} onChange={setPreset} /></span>
          <a className="button secondary" href={href.block(target.blockId, hereHash())}><Eye size={18} aria-hidden="true" /> Übung ansehen ›</a>
        </>
      )}
    >
      {error && <ErrorBox message={error} />}
      {!stand && !error && <Loading />}
      {stand && (
        <>
          <KidBar kids={stand.kids} />
          <StandGroups classId={classId} stand={stand} names={names} from={from} />
        </>
      )}
    </Dialog>
  );
}
