// „Mein Fortschritt“ für Kinder (KONZEPT 6, Mockup 4): was geschafft ist, worin das Kind besser geworden ist, was es
// noch üben könnte, Kapitel mit Trios (Tooltip in Worten), Wochensäulen. Keine Prozente, kein Vergleich mit anderen.
import { AbmeldenEintraege, type Abmelder } from "../AbmeldenEintraege";
import { PraiseList, useMyPraise } from "../Praise";
import type { PraiseCard } from "@app/src/shared/praise";
import { Sk } from "../Skeleton";
import { lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from "react";
import { lernstandApp } from "@app/src/ui/lernstand.app";
import { FREI_GESPERRT_TEXT } from "../freiRegel";
import { Award, Bell, BookOpen, CalendarDays, ChevronRight, CircleCheck, EyeOff, Heart, Inbox, Lightbulb, Settings, Sparkles, Sprout, Target, TreePalm, UserRound } from "lucide-react";
import { MailSettingsDialog } from "../MailSettings";
import { startUrl } from "../../shared/start";
import { MericiMark } from "../MericiMark";
import { MenuItem, Pop } from "../layout";
import type { User } from "@app/src/shared/api-types";
import { levelWord, titleWithLevel } from "../levelWord";
import { blockZustand, GOAL_SHORT, GOAL_TEXT, LEICHT_KID_TEXT, REFRESH_LABEL, REFRESH_TEXT, STATUS_LABEL, STATUS_ORDER, STATUS_TEXT, SURE_TEXT, kidStandLine, wegWords, type KidBlockRow, type KidChapterRow, type KidSectionRow, type MyProgress, type RangePreset } from "@app/src/shared/lernstand";
import type { Level } from "@app/src/content/types";
import { isSchoolDay } from "../../shared/schoolcalendar";
import { StageChips } from "@app/src/ui/kid";
import { errorMessage, kontoSitzungAktiv } from "@app/src/api";
import { Dialog, ErrorBox, firstName, Loading } from "../common";
import { href, type MyRoundsDialog } from "@app/src/ui/router";
import { useMyUnread } from "../Tickets";
import { usePraiseFresh } from "../Praise";
import { setCodec, useEntryState } from "../returnTo";
import { lernstandApi } from "./api";
import { GlossaryButton, StatusIcon, StatusMark } from "./Status";
import { wdm } from "./parts";
import { LeichtDavon } from "./leicht";
import "./lernstand.css";
import "./myprogress.css";
import "./myrounds.css";

// Rückschau mit allen Übungsansichten: erst laden, wenn der Reiter offen ist
const MyRoundsView = lazy(() => import("./MyRounds").then((module) => ({ default: module.MyRoundsView })));

/**
 * „Mein Fortschritt“ für Kinder. preview = Klasse (Kindersicht der Lehrkraft): Daten eines neutralen Beispielkindes,
 * kein Lob-Abruf, keine Kinder-Endpunkte.
 */
export function MyProgressPage({ user, preview, view, dialog, exam }: { user: User; preview?: { classId: string; niveau?: "gA" | "eA" }; /** Reiter aus der Adresse */ view?: "runden" | "arbeit"; dialog?: MyRoundsDialog; /** Reiter „Für die Arbeit“ (nur Fächer mit Probearbeit) */ exam?: { href: string; content: ReactNode } }) {
  // Kindersicht der Lehrkraft: Links sind dort stillgelegt, der Reiter wechselt ohne Adresse
  const [previewView, setPreviewView] = useState<"runden" | "arbeit" | undefined>(undefined);
  const active = preview ? previewView : view;
  const tabs = [{ key: undefined, label: "Überblick", href: href.myProgress() }, { key: "runden", label: "Stärken und Fehler", href: href.myRounds() }, ...(exam ? [{ key: "arbeit", label: "Für die Arbeit", href: exam.href } as const] : [])] as const;
  return (
    <main className="page kid-page ls ls-kid">
      <div className="ls-kid-head">
        <h1 className="hello">Hallo {firstName(user.name)}!</h1>
      </div>
      <nav className="mr-tabs" aria-label="Mein Fortschritt">
        {tabs.map((tab) => {
          const current = tab.key === active ? "page" : undefined;
          return preview
            ? <button key={tab.label} type="button" aria-current={current} onClick={() => setPreviewView(tab.key)}>{tab.label}</button>
            : <a key={tab.label} aria-current={current} href={tab.href}>{tab.label}</a>;
        })}
      </nav>
      {active === "arbeit" && exam ? exam.content : active === "runden" ? <Suspense fallback={<Loading />}><MyRoundsView preview={!!preview} dialog={dialog} /></Suspense> : <Overview preview={preview} />}
      <p className="ls-kid-foot"><EyeOff size={16} aria-hidden="true" /> Diese Seite sehen nur du und die Lehrkräfte deiner Klasse.</p>
    </main>
  );
}

function Overview({ preview }: { preview?: { classId: string; niveau?: "gA" | "eA" } }) {
  const [preset, setPreset] = useEntryState<RangePreset>("myProgress.preset", "jahr");
  const [data, setData] = useState<MyProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Einzelne Felder als Abhängigkeit: ein neues preview-Objekt bei jedem Rendern soll keinen Dauerabruf auslösen
  const previewClassId = preview?.classId;
  const previewNiveau = preview?.niveau;
  const load = useCallback(async () => {
    setError(null);
    try { setData(previewClassId ? await lernstandApi.classPreviewProgress(previewClassId, preset, previewNiveau) : await lernstandApi.myProgress(preset)); } catch (err) { setError(errorMessage(err)); }
  }, [preset, previewClassId, previewNiveau]);
  useEffect(() => { void load(); }, [load]);
  // Lob-Karten kommen mit den übrigen Daten zugleich (sonst rutscht der Abschnitt „Meine Lob-Karten“ nachträglich ins Bild)
  const praise = useMyPraise(!previewClassId);
  const ready = !!data && praise !== null;
  return (
    <>
      <div className="ls-kid-head">
        <p className="muted">{preset === "jahr" ? "Das hast du seit den Sommerferien geschafft." : "Das hast du in den letzten 4 Wochen geschafft."}</p>
        <div className="ls-kid-seg" role="radiogroup" aria-label="Zeitraum">
          <button type="button" role="radio" aria-checked={preset === "jahr"} onClick={() => setPreset("jahr")}>seit den Sommerferien</button>
          <button type="button" role="radio" aria-checked={preset === "4w"} onClick={() => setPreset("4w")}>letzte 4 Wochen</button>
        </div>
      </div>
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!ready && !error && <MyProgressSkeleton />}
      {data && praise && <Content data={data} praise={praise} />}
    </>
  );
}

function Section({ icon, title, tone = "green", children }: { icon: ReactNode; title: string; tone?: "green" | "sand"; children: ReactNode }) {
  return (
    <section className="ls-kid-card">
      <h2 className="ls-kid-h2"><span className={"ls-kid-ic " + tone} aria-hidden="true">{icon}</span>{title}</h2>
      {children}
    </section>
  );
}

/** Graue Flächen in der Form der Seite (nächster Schritt, geschafft, Übungen), bis alle Daten da sind */
function MyProgressSkeleton() {
  return (
    <div role="status" aria-label="Wird geladen" style={{ display: "grid", gap: 16 }}>
      <Sk h={166} style={{ borderRadius: 16 }} />
      <Sk h={404} style={{ borderRadius: 16 }} />
      <Sk h={235} style={{ borderRadius: 16 }} />
      <Sk h={256} style={{ borderRadius: 16 }} />
    </div>
  );
}

function Content({ data, praise }: { data: MyProgress; praise: PraiseCard[] }) {
  const d = data.done;
  const practiceHref = (p: MyProgress["practice"][number]) => (p.assignmentId ? href.assignment(p.assignmentId) : href.practice(p.blockId, p.level as Level));
  // Weitere Übungen: derselbe Satz nur einmal oben, sonst je Übung ein eigener
  const more = data.practice.slice(1, 3);
  const sameReason = more.length > 1 && more.every((p) => p.reason === more[0].reason);
  return (
    <>
      {data.practice.length > 0 && <Working p={data.practice[0]} href={practiceHref(data.practice[0])} />}

      <div className="ls-kid-duo">
        <Section icon={<Award size={18} />} title="Das hast du geschafft">
          <div className="ls-kid-stats">
            <div><b>{d.days}</b><span>{d.days === 1 ? "Tag" : "Tage"} geübt</span></div>
            <div><b>{d.tasks}</b><span>Aufgaben geübt</span></div>
            <div><b>{d.sure}</b><span>{d.sure === 1 ? "Übung" : "Übungen"} sicher</span></div>
            <div><b>{d.homework}</b><span>Hausaufgaben erledigt</span></div>
          </div>
          {data.newSure.length > 0 && (
            <>
              <p className="ls-kid-sub">Neu sicher</p>
              <ul className="ls-kid-badges">
                {data.newSure.map((n) => <li key={n.blockId}><CircleCheck size={17} aria-hidden="true" /> {n.title} · {n.when}</li>)}
              </ul>
            </>
          )}
        </Section>
        <Section icon={<CalendarDays size={18} />} title="So oft hast du geübt">
          <h3 className="ls-kid-sub">Aufgaben pro Woche</h3>
          <KidWeeks weeks={data.weeks} />
        </Section>
      </div>

      <div className="ls-kid-duo">
        <PraiseSection cards={praise} />

        {data.better.length === 0 && (
          <Section icon={<Sprout size={18} />} title="Hier bist du besser geworden">
            <p className="ls-kid-note">Übe eine Übung ein paar Mal auf derselben Stufe, dann siehst du hier, worin du besser geworden bist.</p>
          </Section>
        )}
        {data.better.length > 0 && (
          <Section icon={<Sprout size={18} />} title="Hier bist du besser geworden">
            {data.better.map((b) => (
              // nur eine Übung: als Höhepunkt mit großem „3 → 5“; sonst kompakt (Name, zwei Balken)
              <div key={b.blockId + b.level} className={"ls-kid-better" + (data.better.length === 1 ? " solo" : "")}>
                <p className="ls-kid-better-title"><b>{b.title}</b> {levelWord(b.blockId, b.level) && <span className="muted">{levelWord(b.blockId, b.level)}</span>}</p>
                {data.better.length === 1 && (
                  <p className="ls-kid-jump" aria-hidden="true"><b>{b.beforeOk}</b><span className="ls-kid-arrow">→</span><b className="now">{b.nowOk}</b><small>von {b.nowTasks} ohne Hilfe</small></p>
                )}
                <div className="ls-kid-compare" aria-hidden="true">
                  <span>am Anfang</span><i><b className="before" style={{ width: Math.max(4, b.before) + "%" }} /></i><em>{b.beforeOk} von {b.beforeTasks}</em>
                  <span>jetzt</span><i><b className="now" style={{ width: Math.max(4, b.now) + "%" }} /></i><em>{b.nowOk} von {b.nowTasks}</em>
                </div>
                <p className="visually-hidden">Am Anfang {b.beforeOk} von {b.beforeTasks} ohne Hilfe, jetzt {b.nowOk} von {b.nowTasks}.</p>
              </div>
            ))}
          </Section>
        )}
      </div>

      {data.practice.length > 1 && (
        <Section icon={<Target size={18} />} title="Das könntest du noch üben" tone="sand">
          {sameReason && <p className="muted">{more[0].reason}</p>}
          {more.map((p) => (
            <div key={p.blockId} className="ls-kid-practice">
              <div className="ls-kid-practice-row">
                <div>
                  <p><b>{titleWithLevel(p.title, p.blockId, p.level)}</b></p>
                  {!sameReason && <p className="muted">{p.reason}</p>}
                </div>
                <a className={"button small " + (p.primary ? "primary" : "secondary")} href={practiceHref(p)}>Üben ›</a>
              </div>
            </div>
          ))}
        </Section>
      )}

      <Section icon={<BookOpen size={18} />} title="Meine Kapitel">
        <KidKey />
        <KidChapters chapters={data.chapters} current={data.currentChapter} later={data.later} />
      </Section>

    </>
  );
}

/** Kasten oben „Dein nächster Schritt“ (wie die Startseite: erste fällige Hausaufgabe, sonst erster Vorschlag) */
function Working({ p, href: to }: { p: MyProgress["practice"][number]; href: string }) {
  return (
    <Section icon={<Target size={18} />} title="Dein nächster Schritt" tone="sand">
      <div className="ls-kid-practice">
        <div className="ls-kid-practice-row">
          <div>
            <p><b>{titleWithLevel(p.title, p.blockId, p.level)}</b></p>
            <p className="muted">{p.reason}</p>
          </div>
          <a className={"button small " + (p.primary ? "primary" : "secondary")} href={to}>Üben ›</a>
        </div>
        {p.tip && <p className="ls-kid-tip"><Lightbulb size={16} aria-hidden="true" /> {p.tip}</p>}
      </div>
    </Section>
  );
}

/** Datum + n Tage (ISO „2026-10-19“) */
function addDaysIso(day: string, n: number): string {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function KidWeeks({ weeks }: { weeks: MyProgress["weeks"] }) {
  const max = Math.max(1, ...weeks.map((w) => w.tasks));
  return (
    <div className="ls-weeks kid" role="img" aria-label={`Aufgaben je Woche: ${weeks.map((w) => `ab ${wdm(w.start)} ${w.tasks}${[0, 1, 2, 3, 4].every((n) => !isSchoolDay(addDaysIso(w.start, n))) ? " (Ferien)" : ""}`).join(", ")}`}>
      {weeks.map((w, i) => {
        const now = i === weeks.length - 1;
        const date = wdm(w.start).split(" ")[1];
        // am Handy nur jede 2. Woche beschriften (von der laufenden Woche aus gezählt)
        const ferien = [0, 1, 2, 3, 4].every((n) => !isSchoolDay(addDaysIso(w.start, n)));
        const skip = !now && (weeks.length - 1 - i) % 2 === 1;
        return (
          <div key={w.start} title={ferien ? "Ferien" : undefined} className={"ls-week" + (now ? " now" : "") + (skip ? " skip" : "") + (ferien ? " ferien" : "")}>
            <span className="ls-week-n">{w.tasks || ""}</span>
            <span className="ls-week-bar" style={{ height: w.tasks ? `max(10px, ${(w.tasks / max) * 100}%)` : "0" }}>{w.tasks > 0 && <i className="hw" style={{ flexGrow: 1 }} />}{ferien && w.tasks / max >= 0.3 && <TreePalm size={16} className="ls-week-ferien" aria-hidden="true" />}</span>
            <span className="ls-week-kw">{now ? <b>jetzt</b> : date}</span>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Legende, Hilfe und Kapitelliste für Kinder

/** Eine Zeile: die vier Stände und das „?“; Stufen und Balken stehen in der Hilfe. Ziel und „davon auf leicht geschafft“
 *  nur, wenn das Fach Übungen in mehreren Stufen hat (lernstandApp.leicht) */
function KidKey() {
  const [help, setHelp] = useState(false);
  const goal = lernstandApp.leicht();
  return (
    <div className="ls-kid-key">
      <ul className="ls-kid-key-row" aria-label={goal ? "Deine Stände: ✓ sicher · ◐ auf dem Weg, davon auf leicht geschafft · ! noch schwierig · ○ noch nicht geübt · Ziel: mittel" : "Deine Stände: ✓ sicher · ◐ auf dem Weg · ! noch schwierig · ○ noch nicht geübt"}>
        {STATUS_ORDER.map((st) => (
          <li key={st} title={STATUS_TEXT[st]}>
            <StatusIcon status={st} size={18} /> <span className="ls-key-word">{STATUS_LABEL[st]}{goal && st === "weg" && <LeichtDavon icon={<StatusIcon status="weg" size={18} leicht />} title={LEICHT_KID_TEXT} />}</span>
          </li>
        ))}
        {goal && <li className="ls-kid-key-goal muted" title={GOAL_TEXT}>{GOAL_SHORT}</li>}
        <li className="ls-kid-key-help"><GlossaryButton onOpen={() => setHelp(true)} /></li>
      </ul>
      {help && <KidHelp onClose={() => setHelp(false)} />}
    </div>
  );
}

function KidHelp({ onClose }: { onClose: () => void }) {
  const goal = lernstandApp.leicht();
  return (
    <Dialog title="So liest du die Kapitel" onClose={onClose}>
      <dl className="ls-glossary">
        <div><dt>Der lange Balken</dt><dd>{goal ? "Er zeigt, wie viele Übungen im Kapitel schon sicher (grün), auf dem Weg (gelb, davon auf leicht geschafft mit dunklem Streifen unten) oder noch nicht geübt (grau) sind." : "Er zeigt, wie viele Übungen im Kapitel schon sicher (grün), auf dem Weg (gelb) oder noch nicht geübt (grau) sind."}</dd></div>
        <div><dt>Stufen</dt><dd>{goal ? "Jede Übung hat die Stufen leicht, mittel und schwer. Ein Häkchen heißt: Auf dieser Stufe bist du sicher. Ein halber Kreis heißt: auf leicht geschafft, mittel noch nicht. Hat eine Übung nur eine Stufe, zählt diese." : "Jede Übung hat die Stufen leicht, mittel und schwer. Ein Häkchen heißt: Auf dieser Stufe bist du sicher."}</dd></div>
        {goal ? <div><dt>sicher</dt><dd>{GOAL_TEXT}</dd><dd className="muted">{SURE_TEXT}</dd></div> : <div><dt>sicher</dt><dd>{SURE_TEXT}</dd></div>}
        <div><dt>auf dem Weg</dt><dd>Du hast geübt, es sitzt noch nicht ganz. Weiter so!</dd></div>
        {goal && <div><dt><span className="ls-glossary-ico"><StatusIcon status="weg" size={16} leicht /></span>davon auf leicht geschafft</dt><dd>{LEICHT_KID_TEXT}</dd></div>}
        <div><dt>noch schwierig</dt><dd>Hier hilft der Tipp. Üb am besten erst auf leicht.</dd></div>
        <div><dt>noch nicht geübt</dt><dd>Hier hast du noch keine Aufgabe gemacht.</dd></div>
        <div><dt>{REFRESH_LABEL}</dt><dd>{REFRESH_TEXT}</dd></div>
        <div><dt>Üben</dt><dd>Tippe auf eine Übung, dann geht es direkt los.</dd></div>
      </dl>
    </Dialog>
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Eine Zahl, positiv: „4 von 13 Übungen sicher“ · „1 Übung geübt, noch keine sicher“ · „noch nicht geübt“ */
function countWords(sure: number, practiced: number, total: number): string {
  if (practiced === 0) return "noch nicht geübt";
  if (sure === 0) return `${plural(practiced, "Übung", "Übungen")} geübt, noch keine sicher`;
  return `${sure} von ${Math.max(total, practiced)} Übungen sicher`;
}

/** Balken: sicher · auf dem Weg · noch schwierig · noch nicht geübt (Anteil der Übungen) */
function CoverBar({ c }: { c: KidChapterRow["coverage"] }) {
  const total = Math.max(1, c.sicher + c.weg + c.hilfe + c.offen);
  const leicht = c.leicht ?? 0;
  return (
    <span className="kcov" aria-hidden="true">
      {STATUS_ORDER.map((st) => (c[st] > 0 ? (
        <b key={st} className={st + (st === "weg" && leicht > 0 ? " has-leicht" : "")} style={{ flexGrow: c[st] / total }}>
          {st === "weg" && leicht > 0 && <i className="ls-cov-leicht" style={{ width: `${Math.min(100, (leicht / c.weg) * 100)}%` }} />}
        </b>
      ) : null))}
    </span>
  );
}

function BlockRow({ b }: { b: KidBlockRow }) {
  const levels = ([1, 2, 3] as const).filter((level) => b.trio[level]);
  const sure = levels.filter((level) => b.trio[level]?.sure);
  const words = kidStandLine(b.status, sure, levels);
  return (
    <li className="kb">
      {/* „Frei üben“ für die Klasse gesperrt und die Übung nicht zugewiesen: Stand sichtbar, kein Üben-Link */}
      {b.locked
        ? <span className="kb-title" title={FREI_GESPERRT_TEXT}>{b.title}</span>
        : <a className="kb-title" href={href.practice(b.id)}>{b.title}</a>}
      {levels.length > 0 && <StageChips levels={levels} sure={sure} />}
      <span className="kb-state">
        <StatusMark status={b.status} leicht={blockZustand(b) === "leicht"} kid davon={false} />
        {words && <span className="kb-words">{words}</span>}
        {b.refresh && <span className="ls-mark-refresh" title={REFRESH_TEXT}>{REFRESH_LABEL}</span>}
      </span>
    </li>
  );
}

function SectionBlock({ s, open, onToggle }: { s: KidSectionRow; open: boolean; onToggle: () => void }) {
  const hw = s.homework?.open ? "Hausaufgabe" + (s.homework.due ? ` bis ${wdm(s.homework.due)}` : " läuft") : "";
  return (
    <div className={"ksec" + (open ? " open" : "")}>
      <button type="button" className="ksec-head" aria-expanded={open} onClick={onToggle}>
        <ChevronRight size={18} aria-hidden="true" className="ls-chev" />
        <span className="ksec-name">
          <b>{s.number ? `${s.number} ` : ""}{s.title}</b>
          <small>{countWords(s.sure, s.practiced, s.total)}{hw && <> · <em>{hw}</em></>}</small>
          {(s.coverage.leicht ?? 0) > 0 && <small className="ls-kid-leicht">{wegWords(s.coverage, { kid: true })}</small>}
        </span>
        {s.practiced > 0 && <StatusMark status={s.status} />}
      </button>
      {open && <ul className="kb-list">{s.blocks.map((b) => <BlockRow key={b.id} b={b} />)}</ul>}
    </div>
  );
}

/** Kapitel für Kinder: zugeklappt mit Stand unter dem Titel; das Kapitel, in dem zuletzt geübt wurde, ist offen */
function KidChapters({ chapters, current, later }: { chapters: readonly KidChapterRow[]; current: string | null; later: string | null }) {
  const [open, setOpen] = useEntryState<ReadonlySet<string>>("kidchap.open", () => new Set(current ? [current] : []), setCodec);
  // Abschnitte: im aktuellen Kapitel der erste, an dem es noch etwas zu tun gibt
  const [secs, setSecs] = useEntryState<ReadonlySet<string>>("kidchap.sec", () => {
    const chapter = chapters.find((c) => c.key === current);
    const first = chapter?.sections.find((s) => s.homework?.open || (s.practiced > 0 && s.status !== "sicher")) ?? chapter?.sections.find((s) => s.practiced > 0);
    return new Set(first ? [first.key] : []);
  }, setCodec);
  const flip = (set: ReadonlySet<string>, key: string) => { const next = new Set(set); if (next.has(key)) next.delete(key); else next.add(key); return next; };
  const shown = chapters.filter((c) => !c.freeOnly || c.sections.some((sec) => sec.blocks.some((b) => b.status !== "offen")));
  if (!shown.length) return <p className="muted">Hier erscheinen deine Kapitel, sobald du Übungen bekommst.</p>;
  return (
    <div className="kchaps">
      {shown.map((c) => {
        const isOpen = open.has(c.key);
        const again = c.sections.reduce((n, sec) => n + sec.blocks.filter((b) => b.refresh).length, 0);
        return (
          <div key={c.key} className={"kchap" + (isOpen ? " open" : "")}>
            <button type="button" className="kchap-head" aria-expanded={isOpen} onClick={() => setOpen((now) => flip(now, c.key))}>
              <ChevronRight size={20} aria-hidden="true" className="ls-chev" />
              <span className="kchap-name">
                <b>Kapitel {c.number} · {c.title}</b>
                <span className="kchap-state">
                  <StatusMark status={c.practiced > 0 ? c.status : "offen"} />
                  <span>{countWords(c.sure, c.practiced, c.freeOnly ? c.practiced : c.total)}</span>
                </span>
                {(c.coverage.leicht ?? 0) > 0 && <span className="ls-kid-leicht">{wegWords(c.coverage, { kid: true })}</span>}
                {(c.homework?.open || again > 0) && (
                  <span className="kchap-tags">
                    {c.homework?.open && <em>{c.homework.due ? `Hausaufgabe bis ${wdm(c.homework.due)}` : "Hausaufgabe läuft"}</em>}
                    {again > 0 && <span className="ls-mark-refresh" title={REFRESH_TEXT}>{REFRESH_LABEL}</span>}
                  </span>
                )}
                <CoverBar c={c.coverage} />
              </span>
            </button>
            {isOpen && (
              <div className="kchap-body">
                {c.sections.map((sec) => <SectionBlock key={sec.key} s={sec} open={secs.has(sec.key)} onToggle={() => setSecs((now) => flip(now, sec.key))} />)}
              </div>
            )}
          </div>
        );
      })}
      {later && <p className="ls-later">{later} <a href={href.home()}>Zu „Frei üben“</a></p>}
    </div>
  );
}

/** Kopfzeile der Kinder: Avatar mit Menü (Abmelden) wie bei der Lehrkraft – bleibt auf dem Handy in einer Zeile */
const KidSettings = lernstandApp.KidSettings;

export function KidMenu({ user, onLogout, onTour }: { user: User; onLogout: Abmelder; /** Tour starten (Einstieg) */ onTour?: () => void }) {
  const parts = user.name.trim().split(/\s+/).filter(Boolean);
  const initials = ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
  const [padSettings, setPadSettings] = useState(false);
  const [mailSettings, setMailSettings] = useState(false);
  const unread = useMyUnread(window.location.hash);
  const praise = usePraiseFresh(window.location.hash);
  // Zahl am Profilknopf: neue Antworten und ungeöffnete Lob-Karten zusammen (Wunsch Lehrkraft 25.10.: sichtbarer als ein Punkt)
  const news = unread + praise;
  const newsLabel = [unread ? `${unread} ${unread === 1 ? "neue Antwort" : "neue Antworten"}` : "", praise ? `${praise} ${praise === 1 ? "neue Lob-Karte" : "neue Lob-Karten"}` : ""].filter(Boolean).join(", ");
  return (
    <>
      <Pop label={`${user.name}: Menü${newsLabel ? `, ${newsLabel}` : ""}`} className="user-menu" button={<span className="avatar">{initials}{news > 0 && <i className="nav-count" aria-hidden="true">{news > 9 ? "9+" : news}</i>}</span>}>
        {(close) => (
          <>
            <div className="user-menu-head"><strong>{user.name}</strong></div>
            {/* Einstellungen des Fachs (Mathe: Tastenfeld, Schrift, Rechenwege) in einem Dialog (Wunsch Lehrkraft 28.10.: Menü aufräumen) */}
            <MenuItem icon={<Settings size={18} />} label="Einstellungen" onClick={() => { close(); setPadSettings(true); }} />
            <MenuItem icon={<Inbox size={18} />} label="Meine Rückmeldungen" href={href.myFeedback()} onClick={close} count={unread} />
            {kontoSitzungAktiv() && <MenuItem icon={<UserRound size={18} />} label="Mein Konto" href={href.myKonto()} onClick={close} />}
            {onTour && <MenuItem icon={<Sparkles size={18} />} label="Tour starten" onClick={() => { close(); onTour(); }} />}
            <MenuItem icon={<Bell size={18} />} label="Mitteilungen und E-Mails" onClick={() => { close(); setMailSettings(true); }} />
            <hr className="menu-sep" />
            <MenuItem icon={<MericiMark size={18} />} label="Fach wechseln" href={startUrl()} onClick={close} />
            <AbmeldenEintraege onLogout={onLogout} close={close} />
          </>
        )}
      </Pop>
      {padSettings && <KidSettings onClose={() => setPadSettings(false)} />}
      {mailSettings && <MailSettingsDialog student={true} onClose={() => setMailSettings(false)} />}
    </>
  );
}

/** Lob von der Lehrkraft (nur wenn es welches gibt) */
function PraiseSection({ cards }: { cards: PraiseCard[] }) {
  return <PraiseList preload={cards} wrap={(list) => <Section icon={<Heart size={18} />} title="Meine Lob-Karten">{list}</Section>} />;
}
