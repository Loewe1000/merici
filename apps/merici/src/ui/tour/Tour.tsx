// Einstieg für Schüler:innen: eine kurze, freiwillige Tour (Angebot beim ersten Anmelden, später jederzeit über das
// Kontomenü). Keine eigene Hervorhebung echter Oberflächenteile (auf Handy und iPad zu unsicher), sondern Tour-Seiten mit
// Nachbauten der echten Bausteine; nur die Aufgabe (Schritt „Aufgabe lösen“) ist der echte Player in der Sandbox
// (FixedTaskSource: nichts wird gespeichert, zählt nicht zum Lernstand, keine Hausaufgabe wird erledigt).
// Bedienung: Weiter/Zurück, Pfeiltasten, Esc = Überspringen; Fortschrittspunkte; Seite dahinter ist inert.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Award, BookOpen, Calendar, CalendarCheck, ChevronLeft, ChevronRight, Check, ClipboardCheck, Hand, Inbox, ListChecks, LogOut, Mail, MessageCircle, MessageSquare, Play, Settings, Sparkles, Star, TrendingUp, X } from "lucide-react";
import type { Outcome } from "../../content";
import { LevelChoice } from "../LevelChoice";
import { blockTitle } from "../Book";
import { CountSeg, RunCounts, RunMark, RunStrip } from "../kid";
import { PracticeRound } from "@schule/luecken/src/ui/Player";
import { PadSettingsDialog } from "../PadSettings";
import { MenuItem } from "@schule/kern/src/ui/layout";
import { StatusIcon } from "../lernstand/Status";
import { STATUS_LABEL, STATUS_ORDER } from "../../shared/lernstand";
import { TOUR_GRADES, tourBlockId, tourSource, tourTask } from "./tourTasks";
import "@schule/kern/src/ui/tour/tour.css";
import { Select } from "@schule/kern/src/ui/Select";

export interface TourProps {
  /** Vorname für die Begrüßung */
  firstName: string;
  /** Jahrgang für die Beispielaufgabe */
  grade: number;
  /** Lehrkraft: Jahrgang wählbar, nichts wird gemerkt */
  preview?: boolean;
  /** Tour zu Ende gesehen (auch am letzten Schritt) */
  onDone: () => void;
  /** vorzeitig beendet (Überspringen, Esc, ×) */
  onSkip: () => void;
  /** Lehrkraft: anderen Jahrgang wählen */
  onGrade?: (grade: number) => void;
}

type StepId = "hallo" | "start" | "hausaufgaben" | "ueben" | "aufgabe" | "runde" | "stand" | "menu";
const STEPS: readonly StepId[] = ["hallo", "start", "hausaufgaben", "ueben", "aufgabe", "runde", "stand", "menu"];
/** Anzahl der Schritte der Schüler-Tour (für die Übersicht der Touren) */
export const STUDENT_TOUR_STEPS = STEPS.length;

const SAMPLE_RUN: Outcome[] = ["first", "first", "second", "first", "failed", "first"];

/** Hinweis an Nachbauten: sichtbar als Beschriftung, für Screenreader der Text des Schritts */
function Mock({ children, label = "So sieht das aus" }: { children: ReactNode; label?: string }) {
  return (
    <figure className="tour-mock">
      <figcaption>{label}</figcaption>
      <div className="tour-mock-body" aria-hidden="true" inert>{children}</div>
    </figure>
  );
}

function TourHeading({ icon, title, headingRef }: { icon: ReactNode; title: string; headingRef: React.RefObject<HTMLHeadingElement | null> }) {
  return (
    <div className="tour-title">
      <span className="tour-ic" aria-hidden="true">{icon}</span>
      <h2 id="tour-title" ref={headingRef} tabIndex={-1}>{title}</h2>
    </div>
  );
}

export function Tour({ firstName, grade, preview = false, onDone, onSkip, onGrade }: TourProps) {
  const [step, setStep] = useState(0);
  const [taskDone, setTaskDone] = useState(false);
  const [count, setCount] = useState(6);
  const [level, setLevel] = useState<1 | 2 | 3>(1);
  /** Dialog „Einstellungen“ aus dem letzten Schritt */
  const [padOpen, setPadOpen] = useState(false);
  const layerRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const id = STEPS[step];
  const last = step === STEPS.length - 1;

  const blockId = useMemo(() => tourBlockId(grade), [grade]);
  // eine Aufgabe je Tour (und Jahrgang); bleibt beim Hin- und Herblättern gleich, „Neue Aufgabe“ gibt es hier nicht
  const task = useMemo(() => (blockId ? tourTask(blockId, 1) : null), [blockId]);
  const source = useMemo(() => (task ? tourSource(task) : null), [task]);

  // Seite dahinter stilllegen (kein Tab, kein Vorlesen, kein Scrollen); danach Fokus zurück
  useEffect(() => {
    const root = document.getElementById("root");
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    root?.setAttribute("inert", "");
    document.body.style.overflow = "hidden";
    return () => {
      root?.removeAttribute("inert");
      document.body.style.overflow = overflow;
      before?.focus({ preventScroll: true });
    };
  }, []);

  // neuer Schritt: Überschrift fokussieren (Screenreader liest sie vor), Aufgabenschritt: Player übernimmt den Fokus selbst
  useEffect(() => {
    if (id === "aufgabe" && source) return;
    (headingRef.current ?? layerRef.current)?.focus({ preventScroll: true });
  }, [step, id, source]);

  const go = (delta: number) => setStep((value) => Math.min(STEPS.length - 1, Math.max(0, value + delta)));
  const next = () => (last ? onDone() : go(1));

  // Tastatur: Pfeile blättern (nicht beim Aufgabenschritt und nicht in Feldern), Esc = Überspringen
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if ((id === "aufgabe" && source) || padOpen) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest("input, textarea, select, [role=radio], [contenteditable=true]")) return;
      if (event.key === "Escape") { event.preventDefault(); onSkip(); }
      else if (event.key === "ArrowRight") { event.preventDefault(); next(); }
      else if (event.key === "ArrowLeft" && step > 0) { event.preventDefault(); go(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const initials = (firstName.trim()[0] ?? "A").toUpperCase();
  const play = id === "aufgabe" && source && task;

  let body: ReactNode;
  switch (id) {
    case "hallo":
      body = (
        <>
          <TourHeading icon={<Sparkles size={26} />} title={`Hallo ${firstName}!`} headingRef={headingRef} />
          <p className="tour-lead">Schön, dass du da bist. In ein paar Minuten zeige ich dir, wie hier alles funktioniert.</p>
          <ul className="tour-points">
            <li><Check size={18} aria-hidden="true" /> Du probierst alles selbst aus.</li>
            <li><Check size={18} aria-hidden="true" /> Nichts wird gespeichert, nichts zählt.</li>
            <li><Check size={18} aria-hidden="true" /> Du kannst jederzeit auf „Überspringen“ tippen.</li>
          </ul>
          {preview && (
            <label className="tour-grade">
              <span>Beispiele für Klasse</span>
              <Select<number> size="sm" value={grade} onChange={(value) => onGrade?.(value)} options={TOUR_GRADES.map((value) => ({ value, label: String(value) }))} />
            </label>
          )}
        </>
      );
      break;
    case "start":
      body = (
        <>
          <TourHeading icon={<Hand size={26} />} title="Deine Startseite" headingRef={headingRef} />
          <p className="tour-lead">Ganz oben steht, was los ist: offene Hausaufgaben und, wenn es etwas gibt, „Neu für dich“. Das ist ein Lob deiner Lehrkraft oder eine Antwort auf deine Rückmeldung. Darunter steht „Dein nächster Schritt“. Ohne Hausaufgabe schlägt dir die Seite eine Übung vor.</p>
          <Mock>
            <ul className="hello-facts">
              <li><ClipboardCheck size={18} /> 1 Hausaufgabe offen <span className="muted"> · <span className="nowrap">bis morgen</span></span></li>
              <li><TrendingUp size={18} /> Diese Woche 2 Runden geübt</li>
            </ul>
            <ul className="hello-facts kid-news">
              <li><Mail size={18} /> <span className="kid-news-link">Lob von Frau Demo</span> <span className="praise-new">neu</span></li>
              <li><MessageCircle size={18} /> <span className="kid-news-link">Neue Antwort auf deine Rückmeldung</span> <span className="praise-new">neu</span></li>
            </ul>
            <h3 className="kid-h2 tour-mock-h2">Dein nächster Schritt</h3>
            <div className="kid-card open-card">
              <div className="kid-card-top">
                <p className="kid-kicker">Kapitel 1 · 1.2 Schriftlich addieren</p>
                <span className="tag due-soon"><Calendar size={13} strokeWidth={2.4} /> bis morgen</span>
              </div>
              <h3>Schriftlich addieren</h3>
              <div className="kid-card-foot">
                <span className="button primary lg">Üben <ChevronRight size={20} /></span>
              </div>
            </div>
            <h3 className="kid-h2 tour-mock-h2">Als Nächstes</h3>
            <div className="assignment-list next-list">
              <div className="refresh-row started-row">
                <ListChecks size={20} className="refresh-ic" />
                <span className="refresh-text">
                  <span className="refresh-kicker">Plan von Frau Demo</span>
                  <span className="refresh-title kid-card-link entry-overview">Wiederholung</span>
                  <span className="muted small-print">2 von 5 erledigt</span>
                </span>
                <span className="refresh-go">Üben <ChevronRight size={18} /></span>
              </div>
            </div>
          </Mock>
          <p className="tour-note">Zahlen am Kreis oben rechts zeigen dir, dass es etwas Neues gibt. Die Titel von Plänen und Kapiteln kannst du antippen, dann siehst du die ganze Übersicht.</p>
        </>
      );
      break;
    case "hausaufgaben":
      body = (
        <>
          <TourHeading icon={<CalendarCheck size={26} />} title="Hausaufgaben und Trainingspläne" headingRef={headingRef} />
          <p className="tour-lead">Eine Hausaufgabe hat einen Termin: bis dahin solltest du sie gemacht haben. Ein Trainingsplan ist eine Liste mit Übungen. Deine Lehrkraft gibt ihn zum Üben frei, manchmal auch als Hausaufgabe mit Termin. Du suchst dir aus, womit du anfängst. „Als Nächstes“ zeigt dir die Übung, die dir gerade am meisten bringt: eine, die noch nicht sicher ist.</p>
          <div className="tour-try">
            <p className="tour-try-label">Manchmal wählst du selbst, wie viele Aufgaben es sind. Probier es aus:</p>
            <CountSeg counts={[3, 6, 10]} value={count} onChange={setCount} label="Wie viele Aufgaben?" />
          </div>
          <Mock>
            <div className="kid-card open-card">
              <div className="kid-card-top">
                <p className="kid-kicker">Hausaufgabe</p>
                <span className="tag due-soon"><Calendar size={13} strokeWidth={2.4} /> bis morgen</span>
              </div>
              <h3>Brüche addieren</h3>
              <p className="kid-meta-row"><span className="kid-todo">{count} Aufgaben · eine Runde, dann erledigt</span></p>
              <div className="kid-card-foot">
                <span className="button primary lg">Üben <ChevronRight size={20} /></span>
              </div>
            </div>
            <p className="pe-sure-summary">
              <span className="pe-sure-mark"><Check size={14} strokeWidth={3} /></span>
              <span><b>Schon sicher: 1 von 3 Übungen.</b> Die anderen bringen dir jetzt am meisten.</span>
            </p>
            <ul className="pe-list">
              <li className="pe-row sure">
                <span className="pe-text">
                  <span className="pe-title">Brüche erweitern</span>
                  <span className="pe-meta"><span className="pe-sure"><Check size={13} strokeWidth={3} /> sicher</span></span>
                </span>
                <span className="pe-act"><span className="button secondary pe-go">Üben <ChevronRight size={18} /></span></span>
              </li>
              <li className="pe-row next">
                <span className="pe-text">
                  <span className="pe-next">Als Nächstes</span>
                  <span className="pe-title">Brüche kürzen</span>
                </span>
                <span className="pe-act"><span className="button primary pe-go">Üben <ChevronRight size={18} /></span></span>
              </li>
            </ul>
          </Mock>
        </>
      );
      break;
    case "ueben":
      body = (
        <>
          <TourHeading icon={<BookOpen size={26} />} title="Frei üben" headingRef={headingRef} />
          <p className="tour-lead">Auf der Startseite klappst du „Frei üben“ auf (am Handy ist es zugeklappt). Wähle ein Kapitel und eine Übung. Dann entscheidest du, wie schwer es sein soll. Nichts ist gesperrt: Du kannst jederzeit leichter oder schwerer weiterüben. Stufen, auf denen du schon sicher bist, tragen ein „✓ sicher“.</p>
          {blockId && (
            <div className="tour-try tour-level">
              <p className="tour-try-label">Beispiel: {blockTitle(blockId)}. Tippe die Stufen an:</p>
              <LevelChoice blockId={blockId} value={level} onChange={(next) => setLevel(next as 1 | 2 | 3)} />
            </div>
          )}
        </>
      );
      break;
    case "aufgabe":
      body = source && task ? null : (
        <>
          <TourHeading icon={<Play size={26} />} title="Eine Aufgabe lösen" headingRef={headingRef} />
          <p className="tour-lead">Zu jeder Aufgabe trägst du deine Antwort ein und tippst auf „Prüfen“. Stimmt etwas noch nicht, bekommst du einen Hinweis und einen zweiten Versuch. Du weißt nicht, wie du anfangen sollst? Oben der Knopf „So geht’s“ zeigt dir vorher ein ähnliches Beispiel, Schritt für Schritt. Wenn du nicht weiterkommst, hilft dir der Reiter „Tipp“ unter den Feldern. Nach einem zweiten Fehlversuch zeigt dir der Reiter „Lösungsweg“ die Lösung.</p>
        </>
      );
      break;
    case "runde":
      body = (
        <>
          <TourHeading icon={<Award size={26} />} title="Am Ende einer Runde" headingRef={headingRef} />
          <p className="tour-lead">Du siehst sofort, wie es gelaufen ist. Fehler sind hier ganz normal: Du lernst aus ihnen, und beim Lösungsweg siehst du, wie es geht. Einen Stern gibt es, wenn eine Stufe neu sicher wird, wenn die Runde sehr gut läuft oder wenn du so viele geschafft hast wie noch nie. Das ist nicht jede Runde, und das ist in Ordnung.</p>
          <Mock>
            <div className="tour-end">
              <h3><span className="tour-end-n">5</span> von 6 geschafft</h3>
              <RunStrip outcomes={SAMPLE_RUN} size={30} />
              <RunCounts outcomes={SAMPLE_RUN} />
              <div className="end-boxes">
                <p className="end-box star"><Star size={20} /> Stufe leicht neu sicher</p>
              </div>
            </div>
          </Mock>
          <ul className="tour-legend">
            <li><RunMark outcome="first" size={26} /> sofort richtig</li>
            <li><RunMark outcome="second" size={26} /> selbst verbessert</li>
            <li><RunMark outcome="failed" size={26} /> mit Lösungsweg</li>
          </ul>
        </>
      );
      break;
    case "stand":
      body = (
        <>
          <TourHeading icon={<TrendingUp size={26} />} title="Mein Fortschritt" headingRef={headingRef} />
          <p className="tour-lead">Oben neben „Üben“ findest du „Mein Fortschritt“. Dort siehst du, was du geschafft hast, worin du besser geworden bist und was du als Nächstes üben könntest. Weiter unten stehen deine Kapitel. Jede Übung ist sicher, auf dem Weg, noch schwierig oder noch nicht geübt. „Sicher“ heißt: Du löst die Aufgaben einer Stufe meistens ohne Lösungsweg. Diese Seite sehen nur du und deine Lehrkraft.</p>
          <Mock>
            <section className="ls-kid-card">
              <h3 className="ls-kid-h2"><span className="ls-kid-ic green"><Award size={18} /></span>Das hast du geschafft</h3>
              <div className="ls-kid-stats">
                <div><b>4</b><span>Tage geübt</span></div>
                <div><b>38</b><span>Aufgaben geübt</span></div>
                <div><b>3</b><span>Übungen sicher</span></div>
                <div><b>2</b><span>Hausaufgaben erledigt</span></div>
              </div>
              <div className="ls-kid-key">
                <ul className="ls-kid-key-row">
                  {STATUS_ORDER.map((status) => <li key={status}><StatusIcon status={status} size={18} /> {STATUS_LABEL[status]}</li>)}
                </ul>
              </div>
            </section>
          </Mock>
        </>
      );
      break;
    case "menu":
      body = (
        <>
          <TourHeading icon={<MessageSquare size={26} />} title="Hilfe und Einstellungen" headingRef={headingRef} />
          <p className="tour-lead">Tippe oben rechts auf den Kreis mit deinen Buchstaben. Eine Zahl daran heißt: Es gibt etwas Neues für dich. In den „Einstellungen“ änderst du das Tastenfeld, die Schrift und die Rechenwege. Bei „Schrift“ gibt es auch OpenDyslexic und Lexend. Unter „Rechenwege“ stellst du ein, wie du schriftlich rechnest. Unter „Meine Rückmeldungen“ schreibst du uns und liest die Antworten. Diese Tour kannst du dort noch einmal starten.</p>
          <Mock>
            <div className="tour-menu">
              <span className="avatar">{initials}<i className="nav-count">1</i></span>
              <div className="pop tour-pop">
                <MenuItem icon={<Settings size={18} />} label="Einstellungen" />
                <MenuItem icon={<Inbox size={18} />} label="Meine Rückmeldungen" count={1} />
                <MenuItem icon={<Sparkles size={18} />} label="Tour starten" />
                <hr className="menu-sep" />
                <MenuItem icon={<LogOut size={18} />} label="Abmelden" />
              </div>
            </div>
          </Mock>
          <div className="tour-try">
            <p className="tour-try-label">Schau dir die Einstellungen an. Sie gelten sofort.</p>
            <button type="button" className="button secondary" onClick={() => setPadOpen(true)}><Settings size={20} aria-hidden="true" /> Einstellungen ansehen</button>
          </div>
        </>
      );
      break;
  }

  const dots = (
    <ol className="tour-dots" aria-label={`Schritt ${step + 1} von ${STEPS.length}`}>
      {STEPS.map((key, index) => (
        <li key={key} className={index === step ? "now" : index < step ? "past" : ""} aria-current={index === step ? "step" : undefined}>
          <button type="button" aria-label={`Zu Schritt ${index + 1}`} onClick={() => setStep(index)} tabIndex={-1} />
        </li>
      ))}
    </ol>
  );

  const head = (
    <header className="tour-head">
      {dots}
      <span className="tour-count" aria-hidden="true">{step + 1} / {STEPS.length}</span>
      <button type="button" className="tour-skip" onClick={onSkip} aria-label={last ? "Schließen" : undefined}>{!last && "Überspringen "}<X size={18} aria-hidden="true" /></button>
    </header>
  );

  return createPortal(
    <div ref={layerRef} className="tour-layer" role="dialog" aria-modal="true" aria-labelledby="tour-title" tabIndex={-1}>
      <div className={"tour-panel" + (play ? " play" : "")}>
        {head}
        {play ? (
          <div className="tour-play">
            <div className="tour-coach">
              <h2 id="tour-title" ref={headingRef} tabIndex={-1}><Play size={18} aria-hidden="true" /> Jetzt du: löse die Aufgabe</h2>
              <p>Trage deine Antwort ein und tippe auf „Prüfen“. Probier auch etwas Falsches aus: Du bekommst einen Hinweis und einen zweiten Versuch. Unter den Feldern findest du den Reiter „Tipp“, der hilft beim Nachdenken.</p>
            </div>
            <div className="tour-frame">
              <PracticeRound
                key={blockId}
                source={source!}
                title={blockTitle(task!.blockId)}
                onQuit={next}
                onFinish={() => { setTaskDone(true); next(); }}
                top={<div className="tryout-head"><span className="tryout-kicker">Ausprobieren · wird nicht gespeichert</span></div>}
                endLabel="Weiter mit der Tour"
                quietQuit
              />
            </div>
          </div>
        ) : (
          <div className="tour-body">{body}</div>
        )}
        <footer className="tour-foot">
          <button type="button" className="button secondary" onClick={() => go(-1)} disabled={step === 0}><ChevronLeft size={20} aria-hidden="true" /> Zurück</button>
          <button type="button" className={"button " + (play && !taskDone ? "ghost" : "primary")} onClick={next}>
            {last ? "Fertig" : play && !taskDone ? "Ohne Aufgabe weiter" : "Weiter"} {!last && <ChevronRight size={20} aria-hidden="true" />}
          </button>
        </footer>
        {padOpen && <PadSettingsDialog methods onClose={() => setPadOpen(false)} />}
        <p className="visually-hidden" role="status" aria-live="polite">Schritt {step + 1} von {STEPS.length}</p>
      </div>
    </div>,
    document.body,
  );
}
