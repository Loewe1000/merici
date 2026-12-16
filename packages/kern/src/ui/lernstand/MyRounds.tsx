// „Fehler und Runden“ (zweiter Reiter in „Mein Fortschritt“): was schon klappt, an welchem Fehler das Kind gerade arbeitet (mit
// eigenem Beispiel und Üben-Knopf), was zuletzt nicht mehr vorkam, und die letzten Runden bis zur einzelnen Aufgabe.
// Nur eigene Daten (GET /api/me/rounds), kein Vergleich mit anderen, keine Aussage aus nur einer Runde.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { BookOpen, Check, ChevronLeft, ChevronRight, CircleCheck, History, Lightbulb, Play, RotateCcw, Sprout, Target, TrendingUp, X } from "lucide-react";
import type { Level } from "@app/src/content/types";
import { errorMessage } from "@app/src/api";
import type { RunDetail, TaskLog } from "@app/src/shared/api-types";
import { dayLabel } from "@app/src/shared/lernstand";
import { lernstandApp } from "@app/src/ui/lernstand.app";
import { RichText } from "@app/src/ui/content/richText";
import { TaskReview } from "@app/src/ui/RunLog";
import { href, type MyRoundsDialog } from "@app/src/ui/router";
import type { MyMistake, MyMistakeExample, MyOutcome, MyRound, MyRounds } from "../../shared/my-rounds";
import { Dialog, ErrorBox, Loading } from "../common";
import { KidReviewContext } from "../kidReview";
import { levelWord } from "../levelWord";
import { Sk } from "../Skeleton";
import { useUrlDialog } from "../urlDialog";
import { lernstandApi } from "./api";
import "./studentpage.css";
import "./myrounds.css";

const FIRST_ROUNDS = 6;
const OUTCOME_TEXT: Record<MyOutcome, string> = { first: "sofort richtig", second: "selbst verbessert", failed: lernstandApp.solution ? "mit Lösungsweg" : "noch nicht geschafft" };
const ICON = { first: Check, second: RotateCcw, failed: BookOpen } as const;

function Box({ outcome }: { outcome: MyOutcome }) {
  const Icon = ICON[outcome];
  return <span className={"outcome o-" + outcome} aria-hidden="true"><Icon size={outcome === "failed" ? 14 : 16} strokeWidth={outcome === "failed" ? 2.4 : 3} /></span>;
}

function Boxes({ items }: { items: readonly MyOutcome[] }) {
  return <span className="mr-boxes" aria-hidden="true">{items.map((outcome, i) => <Box key={i} outcome={outcome} />)}</span>;
}

function Card({ icon, title, tone = "green", children }: { icon: ReactNode; title: string; tone?: "green" | "sand"; children: ReactNode }) {
  return (
    <section className="ls-kid-card">
      <h2 className="ls-kid-h2"><span className={"ls-kid-ic " + tone} aria-hidden="true">{icon}</span>{title}</h2>
      {children}
    </section>
  );
}

const localDay = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
/** „Heute“, „Gestern“, sonst „Mo 12.10.“ */
export function dayWord(iso: string, now = new Date()): string {
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  return localDay(iso) === localDay(now.toISOString()) ? "Heute" : localDay(iso) === localDay(yesterday.toISOString()) ? "Gestern" : dayLabel(iso);
}
/** „3.12.“ unter einem Punkt */
const shortDay = (iso: string) => { const d = new Date(iso); return `${d.getDate()}.${d.getMonth() + 1}.`; };
/** „Stufe mittel“ bzw. leer bei Übungen mit nur einer Stufe */
const stageWord = (blockId: string, level: Level) => { const word = levelWord(blockId, level); return word && `Stufe ${word}`; };
const clock = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const solvedOf = (items: readonly { outcome: MyOutcome }[]) => items.filter((item) => item.outcome !== "failed").length;

export function MyRoundsView({ preview = false, dialog }: { /** Kindersicht der Lehrkraft: Beispielkind ohne Runden, kein Abruf */ preview?: boolean; dialog?: MyRoundsDialog }) {
  const [data, setData] = useState<MyRounds | null>(preview ? { strengths: [], firstRight: 0, selfFixed: 0, mistakes: [], example: null, rounds: [], total: 0 } : null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (preview) return;
    setError(null);
    try { setData(await lernstandApi.myRounds()); } catch (err) { setError(errorMessage(err)); }
  }, [preview]);
  useEffect(() => { void load(); }, [load]);
  const urlDialog = useUrlDialog(!!dialog);
  const close = () => urlDialog.close(href.myRounds());
  if (error) return <ErrorBox message={error} onRetry={() => void load()} />;
  if (!data) return <div role="status" aria-label="Wird geladen" style={{ display: "grid", gap: 16 }}><Sk h={150} style={{ borderRadius: 16 }} /><Sk h={380} style={{ borderRadius: 16 }} /><Sk h={320} style={{ borderRadius: 16 }} /></div>;
  const openMistake = dialog && "code" in dialog ? data.mistakes.find((m) => m.blockId === dialog.blockId && m.code === dialog.code) : undefined;
  return (
    <KidReviewContext.Provider value={true}>
      {data.rounds.length === 0 ? <Empty /> : <Content data={data} open={(target) => urlDialog.open(href.myRounds(target))} />}
      {dialog && "run" in dialog && <RoundDialog key={dialog.run} id={dialog.run} round={data.rounds.find((r) => r.id === dialog.run)} onClose={close} />}
      {dialog && "code" in dialog && (openMistake
        ? <MistakeDialog mistake={openMistake} onClose={close} />
        : <Dialog title="Fehler" onClose={close}><p>Dieser Fehler steht nicht mehr in deiner Liste.</p></Dialog>)}
    </KidReviewContext.Provider>
  );
}

function Empty() {
  return (
    <Card icon={<Sprout size={18} />} title="Hier entsteht dein Überblick">
      <p>Sobald du deine erste Runde geübt hast, siehst du hier:</p>
      <ul className="mr-empty">
        <li><CircleCheck size={22} aria-hidden="true" /><span><b>Was schon klappt</b>Aufgaben, die du sofort richtig löst oder selbst verbesserst.</span></li>
        <li><Target size={22} aria-hidden="true" /><span><b>Woran du arbeiten kannst</b>Fehler, die in mehreren Runden vorkommen, mit einem Beispiel von dir.</span></li>
        <li><History size={22} aria-hidden="true" /><span><b>Deine letzten Runden</b>Jede Aufgabe zum Nachschauen.</span></li>
      </ul>
      <a className="button primary mr-start" href={href.home()}><Play size={18} aria-hidden="true" /> Erste Runde üben</a>
    </Card>
  );
}

function Content({ data, open }: { data: MyRounds; open: (target: MyRoundsDialog) => void }) {
  const todo = data.mistakes.filter((m) => m.state === "dran");
  const gone = data.mistakes.filter((m) => m.state === "weg");
  const [focus, ...more] = todo;
  return (
    <>
      <Strengths data={data} />
      <Card icon={<Target size={18} />} title={focus ? "Daran arbeitest du gerade" : "Fehler, die öfter vorkommen"} tone="sand">
        {focus ? <Mistake mistake={focus} example={data.example} go /> : (
          <p className="mr-calm">{data.total < 3
            ? "Nach ein paar Runden siehst du hier, welcher Fehler öfter vorkommt, mit einem Beispiel von dir und einem Tipp."
            : "Gerade kommt kein Fehler in mehreren Runden derselben Übung vor. Weiter so!"}</p>
        )}
        {more.length > 0 && (
          <div className="mr-more">
            <h3>Das kam auch mehrmals vor</h3>
            <p className="muted">Tippe auf einen Fehler, dann siehst du dein Beispiel.</p>
            <MistakeList items={more} open={open} />
          </div>
        )}
      </Card>
      {gone.length > 0 && (
        <Card icon={<TrendingUp size={18} />} title="Zuletzt nicht mehr dabei">
          <p className="muted">Diese Fehler hattest du früher öfter. In deinen letzten Runden kamen sie nicht mehr vor.</p>
          <MistakeList items={gone} open={open} />
        </Card>
      )}
      <Rounds data={data} open={open} />
    </>
  );
}

const tasks = (n: number) => `${n} ${n === 1 ? "Aufgabe" : "Aufgaben"}`;

/** Zeichenerklärung der Kästchen */
function Key({ only = ["first", "second", "failed"] }: { only?: readonly MyOutcome[] }) {
  return <p className="mr-key">{only.map((o) => <span key={o}><Box outcome={o} /> {OUTCOME_TEXT[o]}</span>)}</p>;
}

function Strengths({ data }: { data: MyRounds }) {
  const { strengths, firstRight, selfFixed } = data;
  if (!strengths.length && !firstRight && !selfFixed) return null;
  return (
    <Card icon={<CircleCheck size={18} />} title="Das klappt schon">
      {strengths.length > 0 && (
        <ul className="mr-list">
          {strengths.map((s) => (
            <li key={s.blockId} className="mr-row still">
              <span className="mr-row-main"><b>{s.title}</b>{stageWord(s.blockId, s.level) && <span className="muted">{stageWord(s.blockId, s.level)}</span>}</span>
              <span className="mr-row-side"><Boxes items={s.items} /><span>{s.first} von {s.of} sofort richtig</span></span>
            </li>
          ))}
        </ul>
      )}
      {strengths.length > 0 && <Key only={(["first", "second", "failed"] as const).filter((o) => strengths.some((s) => s.items.includes(o)))} />}
      <p className="mr-fixed"><Sprout size={20} aria-hidden="true" /> <span>In den letzten 4 Wochen{" "}
        {firstRight > 0 && <>hast du <b>{tasks(firstRight)}</b> sofort richtig gelöst</>}
        {firstRight > 0 && selfFixed > 0 && " und "}
        {selfFixed > 0 && <>{firstRight > 0 ? "" : "hast du "}<b>{tasks(selfFixed)}</b> im 2. Versuch selbst verbessert</>}.</span></p>
    </Card>
  );
}

/** „Kam in 3 von 5 Runden vor“ und diese Runden als Punkte (nur Runden auf mindestens dieser Stufe, siehe Server) */
function Trend({ mistake: m }: { mistake: MyMistake }) {
  const hits = m.recent.filter((r) => r.hit).length;
  return (
    <div className="mr-trend">
      <p>
        {hits > 0 && <>Dieser Fehler kam in <b>{hits} von {m.recent.length} Runden</b> vor. </>}
        {m.clean === 1 && <span className="mr-good">In der letzten nicht mehr. Gut!</span>}
        {m.clean > 1 && <span className="mr-good">In den letzten {m.clean} nicht mehr. Stark!</span>}
      </p>
      <ol className="mr-dots" aria-label={`Diese Runden, älteste zuerst: ${m.recent.map((r) => (r.hit ? "Fehler kam vor" : "ohne diesen Fehler")).join(", ")}`}>
        {m.recent.map((r, i) => <li key={i} className={r.hit ? "hit" : "ok"}>{r.hit ? <X size={16} strokeWidth={3} aria-hidden="true" /> : <Check size={16} strokeWidth={3} aria-hidden="true" />}<small aria-hidden="true">{shortDay(r.at)}</small></li>)}
      </ol>
      <p className="mr-dotkey" aria-hidden="true"><span><X size={14} strokeWidth={3} /> kam vor</span>{hits < m.recent.length && <span><Check size={14} strokeWidth={3} /> ohne diesen Fehler</span>}</p>
    </div>
  );
}

/** Üben auf der Stufe des Fehlers; kommt er zuletzt nicht mehr vor, nur als ruhiges Angebot */
function Go({ mistake: m }: { mistake: MyMistake }) {
  if (!m.practice) return null;
  return <a className={"button mr-go " + (m.state === "weg" ? "secondary" : "primary")} href={href.practice(m.blockId, m.level)}><Play size={18} aria-hidden="true" /> {m.state === "weg" ? "Zur Sicherheit nochmal üben" : "Das übe ich jetzt"}</a>;
}

/** go: Üben-Knopf in der Karte (im Fenster steht er in der festen Fußleiste) */
function Mistake({ mistake: m, example, go = false }: { mistake: MyMistake; example: MyMistakeExample | null; go?: boolean }) {
  const Example = lernstandApp.MistakeExample;
  return (
    <div className="mr-mistake">
      <div>
        <h3 className="mr-tag">{m.tag}</h3>
        <p className="muted">{[m.title, stageWord(m.blockId, m.level)].filter(Boolean).join(" · ")}</p>
      </div>
      <Trend mistake={m} />
      {m.rule && <p className="ls-kid-tip"><Lightbulb size={18} aria-hidden="true" /> <span><b>Merke dir</b><br /><RichText text={m.rule} /></span></p>}
      {go && <Go mistake={m} />}
      {example && Example && (
        <section className="mr-own">
          <h4>Dein Beispiel <span className="muted">{dayWord(example.at)}</span></h4>
          <Example example={example} />
        </section>
      )}
    </div>
  );
}

function MistakeList({ items, open }: { items: readonly MyMistake[]; open: (target: MyRoundsDialog) => void }) {
  return (
    <ul className="mr-list">
      {items.map((m) => (
        <li key={m.blockId + "|" + m.code}>
          <button type="button" className="mr-row" onClick={() => open({ blockId: m.blockId, code: m.code })}>
            <span className="mr-row-main"><b>{m.tag}</b><span className="muted">{m.title}</span></span>
            <span className="mr-row-side">{m.state === "weg" ? <span className="mr-good"><Check size={16} strokeWidth={3} aria-hidden="true" /> {m.clean} Runden ohne diesen Fehler</span> : <span className="muted">{m.recent.filter((r) => r.hit).length} von {m.recent.length} Runden</span>}</span>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function MistakeDialog({ mistake, onClose }: { mistake: MyMistake; onClose: () => void }) {
  const [example, setExample] = useState<MyMistakeExample | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    lernstandApi.myMistake(mistake.blockId, mistake.code).then((r) => { if (alive) setExample(r.example); }, () => { if (alive) setExample(null); });
    return () => { alive = false; };
  }, [mistake.blockId, mistake.code]);
  return (
    <Dialog title={mistake.state === "weg" ? "Zuletzt nicht mehr dabei" : "Daran arbeiten"} onClose={onClose} wide className="mr-dialog" actions={mistake.practice ? <Go mistake={mistake} /> : undefined}>
      {example === undefined ? <Loading /> : <Mistake mistake={mistake} example={example} />}
    </Dialog>
  );
}

function Rounds({ data, open }: { data: MyRounds; open: (target: MyRoundsDialog) => void }) {
  const [count, setCount] = useState(FIRST_ROUNDS);
  const shown = data.rounds.slice(0, count);
  const days: { day: string; rounds: MyRound[] }[] = [];
  for (const round of shown) {
    const day = dayWord(round.at);
    const last = days.at(-1);
    if (last?.day === day) last.rounds.push(round); else days.push({ day, rounds: [round] });
  }
  return (
    <Card icon={<History size={18} />} title="Deine letzten Runden">
      <Key />
      {days.map(({ day, rounds }) => (
        <div key={day} className="mr-day">
          <h3>{day}</h3>
          <ul className="mr-list">{rounds.map((round) => <li key={round.id}><RoundRow round={round} onOpen={() => open({ run: round.id })} /></li>)}</ul>
        </div>
      ))}
      {data.rounds.length > count
        ? <button type="button" className="button secondary" onClick={() => setCount(count + 10)}>Ältere Runden zeigen</button>
        : data.total > data.rounds.length && count > FIRST_ROUNDS && <p className="ls-kid-note">Das sind deine letzten {data.rounds.length} Runden.</p>}
    </Card>
  );
}

const roundTitle = (round: Pick<MyRound, "title" | "mixed" | "probe">) => (round.probe ? "Probearbeit" : round.title || "Gemischte Runde");
const levelsOf = (round: MyRound) => (round.blockId ? [...new Set(round.items.map((item) => item.level))].map((level) => levelWord(round.blockId, level)).filter(Boolean).join(", ") : "");

/** „6 von 6 selbst gelöst“ · „1 selbst gelöst, 4 mit Lösungsweg“ */
function resultWords(items: readonly { outcome: MyOutcome }[]): string {
  const solved = solvedOf(items), rest = items.length - solved;
  const word = lernstandApp.solution ? "mit Lösungsweg" : "noch nicht";
  return rest === 0 ? `${solved} von ${items.length} selbst gelöst` : solved === 0 ? `${rest} ${word}${lernstandApp.solution ? " geübt" : " geschafft"}` : `${solved} selbst gelöst, ${rest} ${word}`;
}

function RoundRow({ round, onOpen }: { round: MyRound; onOpen: () => void }) {
  const result = round.probe ? `${round.probe.correct} von ${round.probe.total} richtig` : resultWords(round.items);
  const extra = [levelsOf(round), round.homework ? "Hausaufgabe" : "", clock(round.at)].filter(Boolean).join(" · ");
  return (
    <button type="button" className="mr-row" onClick={onOpen}>
      <span className="mr-row-main">
        <b>{roundTitle(round)}</b>
        <span className="muted">{extra}</span>
      </span>
      <span className="mr-row-side"><Boxes items={round.items.map((item) => item.outcome)} /><span>{result}</span></span>
      <ChevronRight size={20} aria-hidden="true" />
    </button>
  );
}

function RoundDialog({ id, round, onClose }: { id: string; round: MyRound | undefined; onClose: () => void }) {
  const [run, setRun] = useState<RunDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try { setRun(await lernstandApi.myRound(id)); } catch (err) { setError(errorMessage(err)); }
  }, [id]);
  useEffect(() => { void load(); }, [load]);
  const log = (run?.log ?? []) as TaskLog[];
  // vorgewählt: die erste Aufgabe, die nicht sofort richtig war
  const at = Math.min(picked ?? Math.max(0, log.findIndex((entry) => entry.outcome !== "first")), Math.max(0, log.length - 1));
  const probe = run as (RunDetail & { probe?: true; correct?: number; total?: number }) | null;
  return (
    <Dialog title={round ? roundTitle(round) : run?.title || "Deine Runde"} subtitle={run ? `${dayWord(run.createdAt)}, ${clock(run.createdAt)} Uhr` : undefined} onClose={onClose} wide className="mr-dialog"
      actions={log.length > 1 ? (
        <div className="mr-step">
          <button type="button" className="button secondary" disabled={at === 0} onClick={() => setPicked(at - 1)}><ChevronLeft size={18} aria-hidden="true" /> Zurück</button>
          <button type="button" className="button secondary" disabled={at === log.length - 1} onClick={() => setPicked(at + 1)}>Weiter <ChevronRight size={18} aria-hidden="true" /></button>
        </div>
      ) : undefined}>
      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : !run ? <Loading />
        : probe?.probe ? <p>Du hast <b>{probe.correct} von {probe.total}</b> Aufgaben richtig. Bei einer Probearbeit wird nur das Ergebnis gespeichert.</p>
        : !log.length ? <p>Die Aufgaben dieser Runde sind nicht mehr gespeichert. Selbst gelöst hast du {solvedOf(run.items as { outcome: MyOutcome }[])} von {run.items.length}.</p>
        : (
          <>
            <div className="mr-pick" role="group" aria-label="Aufgabe wählen">
              {log.map((entry, i) => (
                <button key={i} type="button" aria-pressed={i === at} aria-label={`Aufgabe ${i + 1}: ${OUTCOME_TEXT[entry.outcome]}`} onClick={() => setPicked(i)}>
                  <span>{i + 1}</span><Box outcome={entry.outcome} />
                </button>
              ))}
            </div>
            <TaskReview key={at} number={at + 1} entry={log[at] as never} showBlock={!!round?.mixed} />
          </>
        )}
    </Dialog>
  );
}
