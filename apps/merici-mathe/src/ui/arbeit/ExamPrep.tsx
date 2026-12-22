// „Für die Arbeit“ (dritter Reiter in „Mein Fortschritt“): Das Kind wählt die Themen der nächsten Arbeit und sieht in drei
// Schritten, was noch fehlt, die Regeln zu seinen eigenen Fehlern und die Probearbeit mit genau diesen Themen.
// Die Auswahl bleibt auf dem Gerät (kein Termin, keine neue Speicherung auf dem Server); der Stand kommt aus /api/me/topics.
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, ChevronRight, ClipboardCheck, PencilLine, Play, Printer, StickyNote, Target } from "lucide-react";
import { ownTestTitle, OWN_TEST_DEFAULT_COUNT, OWN_TEST_MAX_SECTIONS, type OwnTestSource } from "@schule/kern/src/shared/own-tests";
import type { MyTopics } from "@schule/kern/src/shared/my-rounds";
import { profil } from "@schule/kern/src/shared/profil";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { lernstandApi } from "@schule/kern/src/ui/lernstand/api";
import { getBlockDef, isReady, locateBlock } from "../../content";
import { api, errorMessage } from "../../api";
import { ownTestsApi } from "../../api-own-tests";
import type { ClassSheet, User } from "../../shared/api-types";
import { RichText } from "../content/richText";
import { href, navigate } from "../router";
import { planExercises, sectionExercises } from "../probe/ownTestPlan";
import { createProbe, newRound, useProbeAllow } from "../probe/ownTestStart";
import { useOwnTests } from "../probe/ProbeHome";
import { plain, TopicPicker, useTopicCatalog } from "../probe/TopicPicker";
import { agoWords, lastSource, prepNotes, prepTopics, testFor, type PrepTopic, type TopicInput } from "./arbeitPlan";
import "./arbeit.css";

const storeKey = (userId: string) => `${profil.storage.dash}.arbeit.${userId}`;
function readSource(userId: string): OwnTestSource | null {
  try {
    const value = JSON.parse(localStorage.getItem(storeKey(userId)) ?? "null") as Partial<{ kind: string; sheetId: unknown; sectionIds: unknown }> | null;
    if (value?.kind === "plan" && typeof value.sheetId === "string") return { kind: "plan", sheetId: value.sheetId };
    if (value?.kind === "sections" && Array.isArray(value.sectionIds) && value.sectionIds.length) return { kind: "sections", sectionIds: value.sectionIds.filter((id): id is string => typeof id === "string") };
  } catch { /* nichts gemerkt */ }
  return null;
}
function writeSource(userId: string, source: OwnTestSource) {
  try { localStorage.setItem(storeKey(userId), JSON.stringify(source)); } catch { /* nur für jetzt */ }
}

/** Themen einer Auswahl: je Unterkapitel die Übungen (bei einem Plan nur seine) */
function topicInputs(blockIds: readonly string[]): TopicInput[] {
  const map = new Map<string, TopicInput>();
  for (const id of blockIds) {
    const place = locateBlock(id), def = getBlockDef(id);
    if (!place || !def) continue;
    const topic = map.get(place.section.id) ?? { key: place.section.id, title: place.section.title, blocks: [] };
    topic.blocks.push({ id, title: place.block.title, levels: def.levels });
    map.set(place.section.id, topic);
  }
  return [...map.values()];
}

/** Balken: links, was sitzt, dann Angefangenes, dann noch nicht Geübtes */
const BAR: Record<PrepTopic["state"], number> = { sitzt: 0, angefangen: 1, luecke: 1, offen: 2 };
const themen = (n: number) => `${n} ${n === 1 ? "Thema" : "Themen"}`;

export function ExamPrep({ user, choose = false, preview = false }: { user: User; /** Themenwahl offen (#/fortschritt/arbeit/themen) */ choose?: boolean; /** Kindersicht der Lehrkraft: nichts laden */ preview?: boolean }) {
  const { tests, error: testsError, reload } = useOwnTests(!preview);
  const [stored, setStored] = useState<OwnTestSource | null>(() => (preview ? null : readSource(user.id)));
  const [sheets, setSheets] = useState<ClassSheet[] | null>(null);
  const [own, setOwn] = useState<MyTopics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = () => {
    if (preview) return;
    setError(null);
    Promise.all([lernstandApi.myTopics(), api.mySheets()]).then(([topics, list]) => { setOwn(topics); setSheets(list); }, (err) => setError(errorMessage(err)));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [preview]);
  if (preview) return <Intro />;
  const problem = error ?? (tests ? null : testsError);
  if (problem) return <ErrorBox message={problem} onRetry={() => { load(); reload(); }} />;
  if (!own || !sheets || !tests) return <Loading />;
  const plans = sheets.filter((item, i) => sheets.findIndex((other) => other.sheet.id === item.sheet.id) === i && planExercises(item.sheet, isReady).length > 0);
  const source = stored ?? lastSource(tests);
  if (choose) return <Choose user={user} plans={plans} source={source} onDone={(next) => { writeSource(user.id, next); setStored(next); navigate(href.examPrep()); }} />;
  return <Prep source={source} plans={plans} own={own} tests={tests} />;
}

function Intro() {
  return (
    <section className="ls-kid-card arb-intro">
      <h2 className="ls-kid-h2">Bereite dich auf deine nächste Arbeit vor</h2>
      <ol>
        <li><Target size={22} aria-hidden="true" /><span><b>Lücken schließen</b>Du siehst, welche Themen schon sitzen und wo du anfangen kannst.</span></li>
        <li><StickyNote size={22} aria-hidden="true" /><span><b>Merkzettel lesen</b>Die Regeln zu den Fehlern, die dir selbst passiert sind.</span></li>
        <li><PencilLine size={22} aria-hidden="true" /><span><b>Probearbeit schreiben</b>Aufgaben aus deinen Themen, ohne Hilfe, wie in der Arbeit.</span></li>
      </ol>
      <a className="button primary big arb-start" href={href.examPrep(true)}>Themen wählen</a>
    </section>
  );
}

function Choose({ user, plans, source, onDone }: { user: User; plans: ClassSheet[]; source: OwnTestSource | null; onDone: (source: OwnTestSource) => void }) {
  const catalog = useTopicCatalog();
  const [plan, setPlan] = useState<string | null>(source?.kind === "plan" && plans.some((p) => p.sheet.id === source.sheetId) ? source.sheetId : null);
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => {
    const known = new Set(catalog.flatMap((entry) => entry.sections.map((section) => section.id)));
    return new Set(source?.kind === "sections" ? source.sectionIds.filter((id) => known.has(id)) : []);
  });
  const tooMany = picked.size > OWN_TEST_MAX_SECTIONS;
  const ready = !!plan || (picked.size > 0 && !tooMany);
  return (
    <div className="arb-choose">
      <section className="ls-kid-card">
        <h2 className="ls-kid-h2">Was kommt in der Arbeit dran?</h2>
        {plans.length > 0 && (
          <>
            <h3 className="arb-sub">Übungsplan deiner Lehrkraft</h3>
            <div className="probe-list" role="radiogroup" aria-label="Übungsplan">
              {plans.map((item) => {
                const on = item.sheet.id === plan;
                return (
                  <button key={item.sheet.id} type="button" className={"probe-plan" + (on ? " on" : "")} role="radio" aria-checked={on} onClick={() => { setPlan(on ? null : item.sheet.id); setPicked(new Set()); }}>
                    <span className={"probe-box round" + (on ? " on" : "")} aria-hidden="true">{on && <Check size={16} strokeWidth={3} />}</span>
                    <span className="probe-plan-name">{item.sheet.title}{item.sheet.subtitle && <small>{item.sheet.subtitle}</small>}</span>
                  </button>
                );
              })}
            </div>
            <h3 className="arb-sub">Oder selbst wählen</h3>
          </>
        )}
        <TopicPicker user={user} catalog={catalog} picked={picked} onChange={(next) => { setPicked(next); setPlan(null); }} />
      </section>
      <div className="probe-foot">
        <div className="probe-foot-in">
          <span>{plan ? <b>Übungsplan gewählt</b> : picked.size > 0 ? <b>{themen(picked.size)} gewählt{tooMany && `, höchstens ${OWN_TEST_MAX_SECTIONS} gehen`}</b> : <span className="muted">Tippe an, was drankommt</span>}</span>
          <span className="probe-foot-end">
            <a className="button secondary" href={href.examPrep()}>Abbrechen</a>
            <button type="button" className="button primary" disabled={!ready} onClick={() => onDone(plan ? { kind: "plan", sheetId: plan } : { kind: "sections", sectionIds: [...picked] })}>Fertig</button>
          </span>
        </div>
      </div>
    </div>
  );
}

function Prep({ source, plans, own, tests }: { source: OwnTestSource | null; plans: ClassSheet[]; own: MyTopics; tests: NonNullable<ReturnType<typeof useOwnTests>["tests"]> }) {
  const allow = useProbeAllow();
  const plan = source?.kind === "plan" ? plans.find((item) => item.sheet.id === source.sheetId) : undefined;
  const inputs = useMemo(() => {
    if (!source) return [];
    if (source.kind === "plan") return plan ? topicInputs(planExercises(plan.sheet, isReady).map((e) => e.blockId)) : [];
    return topicInputs(sectionExercises(source.sectionIds, allow).map((e) => e.blockId));
  }, [source, plan, allow]);
  if (!source || !inputs.length) {
    return (
      <>
        {source && <p className="calm-note">Deine gewählten Themen sind gerade nicht freigegeben. Wähle neue.</p>}
        <Intro />
      </>
    );
  }
  const topics = prepTopics(inputs, own);
  const notes = prepNotes(inputs, own);
  const chapters = [...new Set(inputs.map((topic) => plain(locateBlock(topic.blocks[0].id)!.chapter.title)))];
  const title = plan ? ownTestTitle([plain(plan.sheet.title)]) : ownTestTitle(topics.length === 1 ? [plain(topics[0].title)] : chapters);
  const sure = topics.filter((topic) => topic.state === "sitzt").length;
  return (
    <>
      <section className="arb-head">
        <div>
          <h2>{title}</h2>
          <p>{sure === topics.length ? `${sure === 1 ? "Das Thema sitzt" : "Alle Themen sitzen"}. Schreib zum Schluss eine Probearbeit.` : sure === 0 ? `Du hast ${themen(topics.length)} gewählt.` : `${sure} von ${themen(topics.length)} ${sure === 1 ? "sitzt" : "sitzen"} schon.`}</p>
        </div>
        <a className="button secondary" href={href.examPrep(true)}>Themen ändern</a>
        {topics.length > 1 && <><div className="arb-bar" aria-hidden="true">{[...topics].sort((a, b) => BAR[a.state] - BAR[b.state]).map((topic) => <i key={topic.key} className={topic.state} />)}</div>
        <p className="arb-key" aria-hidden="true">{([["sitzt", "sitzt"], ["angefangen", "angefangen"], ["offen", "noch nicht geübt"]] as const).filter(([key]) => topics.some((topic) => BAR[topic.state] === BAR[key])).map(([key, label]) => <span key={key}><i className={key} />{label}</span>)}</p></>}
      </section>
      <div className="arb-main">
        <Gaps topics={topics} />
        <Notes notes={notes} title={title} />
        <Trial source={source} tests={tests} topics={topics.length} title={title} />
      </div>
    </>
  );
}

const SHOWN = 6;
const NOTES_SHOWN = 3;
const MARK: Record<PrepTopic["state"], string> = { luecke: "!", angefangen: "…", offen: "", sitzt: "" };

function Gaps({ topics }: { topics: PrepTopic[] }) {
  const [all, setAll] = useState(false);
  const list = all ? topics : topics.slice(0, SHOWN);
  return (
    <section className="ls-kid-card arb-gaps">
      <h2 className="ls-kid-h2">1. Schließe deine Lücken</h2>
      <ul>
        {list.map((topic, i) => {
          const first = i === 0 && topic.state !== "sitzt";
          return (
            <li key={topic.key} className={first ? "first" : undefined}>
              <span className={"arb-mark " + topic.state} aria-hidden="true">{topic.state === "sitzt" ? <Check size={18} strokeWidth={3} /> : MARK[topic.state]}</span>
              <span className="arb-topic">
                {first && <em>Fang hier an</em>}
                <b><RichText text={topic.title} /></b>
                <small>{standWords(topic)}</small>
              </span>
              {(topic.state !== "sitzt" || topic.refresh) && (
                <a className={"button " + (first ? "primary" : "secondary")} href={href.practice(topic.next.blockId, topic.next.level)} aria-label={`${plain(topic.title)}: ${verb(topic)}, ${topic.next.title}`}>{verb(topic)}</a>
              )}
            </li>
          );
        })}
      </ul>
      {topics.length > list.length && <button type="button" className="mr-toggle" onClick={() => setAll(true)}>Alle {topics.length} Themen zeigen <ChevronDown size={18} aria-hidden="true" /></button>}
    </section>
  );
}

const verb = (topic: PrepTopic) => (topic.state === "offen" ? "Ausprobieren" : topic.state === "sitzt" ? "Auffrischen" : "Üben");

function standWords(topic: PrepTopic): string {
  if (topic.state === "offen") return "noch nicht geübt";
  if (topic.state === "sitzt") return topic.refresh && topic.last ? `sitzt, zuletzt ${agoWords(topic.last)} geübt` : "sitzt";
  if (topic.mistake) return topic.state === "luecke" ? `Fehler zuletzt: ${topic.mistake.tag}` : `angefangen, ein Fehler dabei: ${topic.mistake.tag}`;
  if (topic.state === "luecke") return "klappt noch nicht so oft";
  return topic.total > 1 ? `angefangen, ${topic.practiced} von ${topic.total} Übungen geübt` : "angefangen, sitzt noch nicht ganz";
}

function Notes({ notes, title }: { notes: { tag: string; title: string; rule: string }[]; title: string }) {
  const [all, setAll] = useState(false);
  return (
    <section className="ls-kid-card arb-notes">
      <h2 className="ls-kid-h2">2. Dein Merkzettel</h2>
      <p className="arb-print-title">{title}</p>
      {notes.length === 0 ? <p>Hier sammeln sich die Regeln zu Fehlern, die dir beim Üben dieser Themen passieren.</p> : (
        <>
          <p className="muted">Regeln zu Fehlern, die dir passiert sind</p>
          <ul>{notes.map((note, i) => <li key={note.rule} className={!all && i >= NOTES_SHOWN ? "later" : undefined}><b>{note.tag}</b><small>{note.title}</small><RichText text={note.rule} /></li>)}</ul>
          {!all && notes.length > NOTES_SHOWN && <button type="button" className="mr-toggle" onClick={() => setAll(true)}>Alle {notes.length} Regeln zeigen <ChevronDown size={18} aria-hidden="true" /></button>}
          <button type="button" className="button secondary arb-print" onClick={() => window.print()}><Printer size={18} aria-hidden="true" /> Drucken</button>
        </>
      )}
    </section>
  );
}

function Trial({ source, tests, topics, title }: { source: OwnTestSource; tests: Parameters<typeof testFor>[0]; topics: number; title: string }) {
  const allow = useProbeAllow();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const known = testFor(tests, source);
  const last = known?.results[0];
  const count = known?.spec.count ?? OWN_TEST_DEFAULT_COUNT;
  const start = async () => {
    setBusy(true); setProblem(null);
    try {
      const test = known ? (await newRound(await ownTestsApi.get(known.id), false, allow)).test : await createProbe(title, { source, count, difficulty: "arbeit" }, allow);
      navigate(href.probeRun(test.id));
    } catch (error) { setProblem(errorMessage(error)); setBusy(false); }
  };
  return (
    <section className="ls-kid-card arb-trial">
      <h2 className="ls-kid-h2">3. Schreib eine Probearbeit</h2>
      <p>{count} Aufgaben aus {topics === 1 ? "diesem Thema" : `diesen ${topics} Themen`}, ohne Hilfe, wie in der Arbeit.</p>
      {last && <p className="arb-last"><ClipboardCheck size={20} aria-hidden="true" /> <span>Beim letzten Mal: <b>{last.correct} von {last.total}</b> richtig</span> <a className="button secondary small" href={href.probeResult(known!.id)}>Ansehen</a></p>}
      {problem && <p className="probe-note" role="alert">{problem}</p>}
      {known?.running
        ? <a className="button primary" href={href.probeRun(known.id)}><Play size={18} aria-hidden="true" /> Probearbeit weitermachen</a>
        : <button type="button" className="button primary" disabled={busy} onClick={() => void start()}><Play size={18} aria-hidden="true" /> {busy ? "Einen Moment …" : last ? "Neue Probearbeit starten" : "Probearbeit starten"}</button>}
      {tests.length > 0 && <a className="mr-toggle" href={href.probe()}>Alle deine Probearbeiten <ChevronRight size={18} aria-hidden="true" /></a>}
    </section>
  );
}
