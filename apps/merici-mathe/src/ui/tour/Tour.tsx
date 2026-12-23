// Einstieg für Schüler:innen: eine kurze, freiwillige Tour (Angebot beim ersten Anmelden, später jederzeit über das
// Kontomenü). Keine eigene Hervorhebung echter Oberflächenteile (auf Handy und iPad zu unsicher), sondern Tour-Seiten mit
// Nachbauten der echten Bausteine; nur die Aufgabe (Schritt „Aufgabe lösen“) ist der echte Player in der Sandbox
// (FixedTaskSource: nichts wird gespeichert, zählt nicht zum Lernstand, keine Hausaufgabe wird erledigt).
// Bedienung: Weiter/Zurück, Pfeiltasten, Esc = Überspringen; Fortschrittspunkte; Seite dahinter ist inert.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Award, BookOpen, Calendar, CalendarCheck, ChevronLeft, ChevronRight, Check, ClipboardCheck, Hand, Inbox, ListChecks, LogOut, MessageSquare, Play, Settings, Sparkles, Star, TrendingUp, X } from "lucide-react";
import type { Outcome } from "../../content";
import { CHILD_COUNTS } from "../../shared/api-types";
import { LevelChoice } from "../LevelChoice";
import { blockTitle } from "../Book";
import { CountSeg, RunCounts, RunMark, RunStrip } from "@schule/kern/src/ui/kid";
import { PracticeRound } from "@schule/kern/src/ui/player/Player";
import { PadSettingsDialog } from "../PadSettings";
import { MenuItem } from "@schule/kern/src/ui/layout";
import { StatusIcon } from "@schule/kern/src/ui/lernstand/Status";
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

type StepId = "hallo" | "start" | "hausaufgaben" | "plaene" | "ueben" | "aufgabe" | "runde" | "stand" | "menu";
const STEPS: readonly StepId[] = ["hallo", "start", "hausaufgaben", "plaene", "ueben", "aufgabe", "runde", "stand", "menu"];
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
  const [count, setCount] = useState<number>(CHILD_COUNTS[1]);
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
          <p className="tour-lead">Deine Startseite ist der Überblick: Oben stehen deine Hausaufgaben, die wichtigste zuerst, mit Termin. Darunter kommt „Von deiner Lehrkraft“ zum freiwilligen Üben und „Frei üben“. Ein Tipp auf eine Karte startet die Übung, „Alle“ führt zur ganzen Liste. Unten findest du Neuigkeiten aus deiner Klasse.</p>
          <Mock>
            <ul className="hello-facts">
              <li><TrendingUp size={18} /> Diese Woche 2 Runden geübt</li>
            </ul>
            <div className="kt-grid">
              <span className="kt-tile kt-tile-hw tone-coral breit">
                <span className="kt-head"><span className="kt-icon"><ClipboardCheck size={18} /></span><span className="kt-head-text"><span className="kt-title">Hausaufgaben</span><span className="kt-head-sub">Bis zum Termin erledigen</span></span><span className="kt-all">Alle 3 <ChevronRight size={15} /></span></span>
                <span className="kt-cards">
                  <span className="kt-card haupt"><span className="kt-card-top"><span className="kt-cal nah"><span className="kt-cal-wt">Do</span><span className="kt-cal-tag">15</span><span className="kt-cal-mon">Okt</span></span><span className="kt-card-text"><span className="kt-card-title">Brüche erweitern</span><span className="kt-card-when nah">morgen fällig</span></span></span><span className="kt-card-go">Üben <ChevronRight size={16} /></span></span>
                  <span className="kt-card"><span className="kt-card-top"><span className="kt-cal"><span className="kt-cal-wt">Mo</span><span className="kt-cal-tag">19</span><span className="kt-cal-mon">Okt</span></span><span className="kt-card-text"><span className="kt-card-title">Brüche addieren</span><span className="kt-card-when">noch 5 Tage</span></span></span><span className="kt-card-go"><span className="kt-card-go-wort">Üben</span> <ChevronRight size={16} /></span></span>
                </span>
              </span>
              <span className="kt-tile kt-tile-practice tone-green breit">
                <span className="kt-head"><span className="kt-icon"><ListChecks size={18} /></span><span className="kt-head-text"><span className="kt-title">Von deiner Lehrkraft</span><span className="kt-head-sub">Freiwillig zum Üben</span></span></span>
                <span className="kt-cards">
                  <span className="kt-card"><span className="kt-card-top"><span className="kt-card-ic"><ListChecks size={18} /></span><span className="kt-card-text"><span className="kt-card-title">Wiederholung</span><span className="kt-card-sub">2 von 5 erledigt</span></span></span><span className="kt-card-go"><span className="kt-card-go-wort">Weiter</span> <ChevronRight size={16} /></span></span>
                </span>
              </span>
              <span className="kt-tile kt-tile-free tone-green">
                <span className="kt-head"><span className="kt-icon"><BookOpen size={18} /></span><span className="kt-head-text"><span className="kt-title">Frei üben</span></span></span>
                <span className="kt-rows"><span className="kt-row"><span className="kt-row-text"><span className="kt-row-title">Kapitel wählen</span></span><ChevronRight size={18} /></span></span>
              </span>
            </div>
          </Mock>
          <p className="tour-note">In der Leiste oben kommst du jederzeit zu deinen Hausaufgaben und zu „Mein Fortschritt“.</p>
        </>
      );
      break;
    case "hausaufgaben":
      body = (
        <>
          <TourHeading icon={<CalendarCheck size={26} />} title="Deine Hausaufgaben" headingRef={headingRef} />
          <p className="tour-lead">Oben in der Leiste findest du „Hausaufgaben“. Dort stehen alle offenen Aufgaben mit Termin. Du wählst die Stufe und startest. Erledigte stehen darunter; mit „Wiederholen“ übst du sie noch einmal.</p>
          <div className="tour-try">
            <p className="tour-try-label">Manchmal wählst du selbst, wie viele Aufgaben es sind. Probier es aus:</p>
            <CountSeg counts={CHILD_COUNTS} value={count} onChange={setCount} label="Wie viele Aufgaben?" />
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
            <ul className="done-list" aria-label="Erledigt">
              <li>
                <Check size={22} className="done-check" />
                <span className="done-text"><span className="done-title">Brüche addieren</span><span className="done-sub">erledigt</span></span>
                <span className="done-go">Wiederholen <ChevronRight size={18} /></span>
              </li>
            </ul>
          </Mock>
        </>
      );
      break;
    case "plaene":
      body = (
        <>
          <TourHeading icon={<ListChecks size={26} />} title="Von deiner Lehrkraft: Pläne und Serien" headingRef={headingRef} />
          <p className="tour-lead">Pläne und Serien sind freiwillig. Deine Lehrkraft stellt sie zusammen und gibt sie für deine Klasse frei. Auf der Startseite siehst du die ersten; „Alle ansehen“ zeigt dir alle. Bei einem Plan siehst du, wie viele Zeilen du schon geschafft hast, und machst dort weiter, wo du aufgehört hast.</p>
          <Mock>
            <div className="assignment-list next-list">
              <div className="refresh-row">
                <BookOpen size={20} className="refresh-ic" />
                <span className="refresh-text"><span className="refresh-title kid-card-link entry-overview">Wiederholung</span><span className="muted small-print">2 von 5 erledigt</span></span>
                <span className="refresh-go">Üben <ChevronRight size={18} /></span>
              </div>
              <div className="refresh-row">
                <ListChecks size={20} className="refresh-ic" />
                <span className="refresh-text"><span className="refresh-title">Aufgabenserie</span><span className="muted small-print">0 von 4 erledigt</span></span>
                <span className="refresh-go">Üben <ChevronRight size={18} /></span>
              </div>
            </div>
          </Mock>
        </>
      );
      break;
    case "ueben":
      body = (
        <>
          <TourHeading icon={<BookOpen size={26} />} title="Frei üben" headingRef={headingRef} />
          <p className="tour-lead">Auf der Startseite tippst du auf „Frei üben“ und dann auf „Kapitel wählen“. Wähle ein Kapitel und eine Übung. Dann entscheidest du, wie schwer es sein soll. Nichts ist gesperrt: Du kannst jederzeit leichter oder schwerer weiterüben. Das Ziel ist mittel: Ab dort trägt eine Stufe „✓ sicher“, bei leicht steht „✓ auf leicht geschafft“. Die fünf Punkte unter den Stufen zeigen, wie nah du am Ziel bist. Bei „Wie viele Aufgaben?“ gibt es auch „bis ich sicher bin“: Dann übst du, bis du auf mittel sicher bist, höchstens 15 Aufgaben.</p>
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
          <p className="tour-lead">In der Leiste oben findest du „Mein Fortschritt“. Dort siehst du, was du geschafft hast, worin du besser geworden bist und was du als Nächstes üben könntest. Weiter unten stehen deine Kapitel. Jede Übung ist sicher, auf dem Weg, noch schwierig oder noch nicht geübt. „Sicher“ heißt: Du löst die Aufgaben einer Stufe meistens ohne Lösungsweg. Das Ziel ist mittel. Klappt leicht schon, mittel noch nicht, bist du noch auf dem Weg und siehst dazu „davon auf leicht geschafft“. Diese Seite sehen nur du und deine Lehrkraft.</p>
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
          <p className="tour-lead">Tippe oben rechts auf den Kreis mit deinen Buchstaben. Eine Zahl daran heißt: Es gibt etwas Neues für dich. In den „Einstellungen“ änderst du das Tastenfeld, die Schrift und die Rechenwege. Bei „Schrift“ gibt es auch OpenDyslexic und Lexend. Unter „Rechenwege“ stellst du ein, wie du schriftlich rechnest. Unter „Meine Nachrichten“ schreibst du uns und liest die Antworten. Diese Tour kannst du dort noch einmal starten.</p>
          <Mock>
            <div className="tour-menu">
              <span className="avatar">{initials}<i className="nav-count">1</i></span>
              <div className="pop tour-pop">
                <MenuItem icon={<Settings size={18} />} label="Einstellungen" />
                <MenuItem icon={<Inbox size={18} />} label="Meine Nachrichten" count={1} />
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
