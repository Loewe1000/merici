// Übungs-Ebene (UI-Plan P8): eine Stufe unter der Kapitelseite (Spaltenkopf antippen), Adresse
// „…/lernstand/kapitel/:cid/uebung/:bid“. Oben „‹ Kapitel 1“, Titel und Ort der Übung; darunter der Stand der Klasse als
// Balken, die Schüler:innen nach Stand (das Auffällige zuerst) und die häufigen Fehler genau dieser Übung. Namen führen
// zur Seite der Schüler:in, Zurück von dort wieder hierher. Gleich in allen Apps.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Eye, Flag, Send } from "lucide-react";
import { locateBlock } from "@app/src/content";
import type { ClassInfo, StudentInfo } from "@app/src/shared/api-types";
import { dayLabel, type BlockStand, type LsStatus, type ProblemDetail, type RangePreset } from "@app/src/shared/lernstand";
import { errorMessage } from "@app/src/api";
import { href, type StudentFrom } from "@app/src/ui/router";
import { lernstandApi } from "./api";
import { KidBar, StageDots, StatusMark } from "./Status";
import { shortNames } from "../../shared/names";
import { ErrorBox } from "../common";
import { hereHash } from "../classBack";
import { Empty } from "../layout";
import { Sk } from "../Skeleton";
import { assignableClasses, useDistribute } from "../assign/useDistribute";
import { Card, RangeSelect, useRangePreset } from "./parts";
import { ErrorEntry, errorKidsWord } from "./ErrorEntry";
import "../task.css";
import "./block-level.css";

/** das Auffällige zuerst: noch schwierig, auf dem Weg, noch nicht geübt, sicher */
const ORDER: LsStatus[] = ["hilfe", "weg", "offen", "sicher"];
const kidsWord = errorKidsWord;

/** Schüler:innen einer Übung nach Stand (Übungs-Ebene und das Fenster „Stand der Klasse in dieser Übung“) */
export function StandGroups({ classId, stand, names, from }: { classId: string; stand: BlockStand; names: ReadonlyMap<string, string>; from?: StudentFrom }) {
  return (
    <>
      {ORDER.map((status) => {
        const ids = [...names.keys()].filter((id) => stand.students[id]?.status === status).sort((a, b) => (names.get(a) ?? "").localeCompare(names.get(b) ?? "", "de"));
        if (!ids.length) return null;
        return (
          <section key={status} className="ls-standgroup">
            <h3 className="ls-h3"><StatusMark status={status} /> <span className="muted">· {kidsWord(ids.length)}</span></h3>
            <ul className="ls-standlist">
              {ids.map((id) => {
                const entry = stand.students[id];
                return (
                  <li key={id}>
                    <a href={href.teacherStudent(classId, id, "kapitel", "alle", { from })}>{names.get(id)} <ChevronRight size={15} aria-hidden="true" /></a>
                    {status !== "offen" && <StageDots levels={stand.levels} sure={entry.sure} compact />}
                    <small>{entry.tasks > 0 ? `${entry.tasks} ${entry.tasks === 1 ? "Aufgabe" : "Aufgaben"}` : "keine Aufgabe im Zeitraum"}{entry.last ? ` · zuletzt ${dayLabel(entry.last)}` : ""}</small>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}

export function BlockLevel({ classId, classes, chapter, blockId, students, renderExample, errors }: { classId: string; classes: readonly ClassInfo[];
  /** Kapitel der Kapitelseite darüber (Zurück-Knopf „‹ Kapitel 1“) */ chapter: { key: string; number?: string };
  blockId: string; students: readonly StudentInfo[];
  /** Beispielaufgabe lesbar machen (z. B. Tabellen im Aufgabentext); sonst als Text */ renderExample?: (text: string) => ReactNode;
  /** eigene Karte „Häufige Fehler in dieser Übung“ (Apps mit gespeicherten Eingaben: dieselben Daten wie Lernstand › Häufige Fehler);
   *  sonst die Fehlerarten aus den letzten Runden */ errors?: (preset: RangePreset, from: StudentFrom) => ReactNode }) {
  const [preset, setPreset] = useRangePreset();
  const [stand, setStand] = useState<BlockStand | null>(null);
  const [problem, setProblem] = useState<ProblemDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [problemError, setProblemError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setError(null);
    lernstandApi.blockStand(classId, blockId, preset).then((s) => { if (live) setStand(s); }).catch((err) => { if (live) setError(errorMessage(err)); });
    return () => { live = false; };
  }, [classId, blockId, preset]);
  useEffect(() => {
    let live = true;
    setProblemError(null);
    lernstandApi.problem(classId, blockId, preset).then((p) => { if (live) setProblem(p); }).catch((err) => { if (live) setProblemError(errorMessage(err)); });
    return () => { live = false; };
  }, [classId, blockId, preset]);
  const names = useMemo(() => { const short = shortNames(students); return new Map(students.map((s) => [s.id, short.get(s.id) ?? s.name])); }, [students]);
  const assignable = assignableClasses(classes, classId);
  const canEdit = assignable.some((c) => c.id === classId);
  const distribute = useDistribute({ classes: assignable, backTo: null });
  const from: StudentFrom = { kind: "uebung", chapter: chapter.key, block: blockId };
  const [openCode, setOpenCode] = useState<string | null>(null);
  // Titel und Ort gleich aus dem Katalog (sonst springt der Kopf, wenn die Daten kommen)
  const loc = locateBlock(blockId);
  const title = problem?.title ?? loc?.block.title ?? "Übung";
  const place = problem?.place ?? (loc ? (loc.section.number ? `${loc.section.number} ${loc.section.title}` : `Kapitel ${loc.chapter.number} ${loc.section.title}`).trim() : "");
  const hard = stand ? [...names.keys()].filter((id) => stand.students[id]?.status === "hilfe") : [];
  const openDistribute = () => distribute.open({ type: "blocks", blockIds: [blockId], label: `„${title}“` }, { classIds: [classId], ...(hard.length ? { studentIds: hard } : {}) });

  return (
    <div className="bl-page task-page">
      <div className="ls-kidhead task-head bl-head">
        <div className="ls-kidhead-main">
          <a className="button secondary ls-back" href={href.lernstandChapter(classId, chapter.key)}><ChevronLeft size={18} aria-hidden="true" /> {chapter.number ? `Kapitel ${chapter.number}` : "Kapitel"}</a>
          <span className="task-kicker">Übung{place ? ` · ${place}` : ""}</span>
          <h2 className="ls-kidhead-name">{title}</h2>
        </div>
        <div className="ls-kidhead-actions">
          <a className="button secondary small" href={href.block(blockId, hereHash())}><Eye size={17} aria-hidden="true" /> Übung ansehen ›</a>
          {canEdit && <button type="button" className="button secondary small" onClick={openDistribute} title={hard.length ? "Vorgewählt: wer hier noch schwierig ist" : undefined}><Send size={17} aria-hidden="true" /> Verteilen …</button>}
        </div>
      </div>

      {/* Zeitraum für beide Karten (Stand und häufige Fehler); dieselbe Einstellung wie im übrigen Lernstand */}
      <div className="bl-range muted small-print ls-range-line">Zeitraum <RangeSelect preset={preset} onChange={setPreset} /></div>

      <div className="bl-cols">
        <Card className="bl-stand" title="Stand der Klasse">
          {error && <ErrorBox message={error} />}
          {!stand && !error && <div role="status" aria-label="Wird geladen"><Sk h={28} /><Sk h={200} style={{ marginTop: 12 }} /></div>}
          {stand && (
            <>
              <KidBar kids={stand.kids} />
              <StandGroups classId={classId} stand={stand} names={names} from={from} />
            </>
          )}
        </Card>

        {errors ? errors(preset, from) : <Card className="bl-errors" title={<>Häufige Fehler in dieser Übung{problem && problem.mistakes.length > 0 && <span className="muted"> ({problem.mistakes.length})</span>}</>}>
          {problemError && <ErrorBox message={problemError} />}
          {!problem && !problemError && <div role="status" aria-label="Wird geladen"><Sk h={44} /><Sk h={44} style={{ marginTop: 6 }} /></div>}
          {problem && problem.mistakes.length === 0 && <Empty icon={<Flag size={24} />} title="Keine häufigen Fehler." text="Zu dieser Übung sind keine Fehlerarten gespeichert." />}
          {problem && problem.mistakes.length > 0 && (() => {
            // Beispiel aus dem Generator (nicht in jeder App)
            const exampleOf = (m: (typeof problem.mistakes)[number]) => (m as { example?: { task: string; wrong: string | null; right: string | null } | null }).example ?? null;
            const anyExample = problem.mistakes.some((m) => exampleOf(m));
            // „Weitere …“ nur mit Fehlern, die oben noch nicht stehen
            const others = (problem.others ?? []).filter((o) => !problem.mistakes.some((m) => m.tag === o.tag && m.names.includes(o.name)));
            return (
              <>
                <ul className="lse-list">
                  {problem.mistakes.map((m) => {
                    const ex = exampleOf(m);
                    const ids = m.studentIds ?? [];
                    return (
                      <ErrorEntry key={m.code} open={openCode === m.code} onToggle={() => setOpenCode(openCode === m.code ? null : m.code)} title={`„${m.tag}“`} count={`${kidsWord(m.kids)} · ${m.count}-mal`}>
                        {m.rule && <p className="ls-mistake-rule">{m.rule}</p>}
                        {ex && (
                          <div className="ls-example">
                            {renderExample ? renderExample(ex.task) : <p className="ls-example-task">{ex.task}</p>}
                            {ex.wrong && <p className="ls-example-answer">Eingabe <b className="ls-wrong">{ex.wrong}</b>{ex.right ? <>, richtig wäre <b className="ls-right">{ex.right}</b></> : null}</p>}
                          </div>
                        )}
                        {ids.length ? (
                          <ul className="ls-kidlinks">
                            {ids.map((id, i) => <li key={id}><a href={href.teacherStudent(classId, id, "kapitel", "alle", { from })}>{names.get(id) ?? m.names[i] ?? ""} <ChevronRight size={15} aria-hidden="true" /></a></li>)}
                          </ul>
                        ) : <p className="ls-names">{m.names.join(", ")}</p>}
                        {canEdit && ids.length > 0 && (
                          <div className="lse-actions">
                            <button type="button" className="button primary small" onClick={() => distribute.open({ type: "blocks", blockIds: [blockId], label: `„${title}“` }, { classIds: [classId], studentIds: ids })}><Send size={16} aria-hidden="true" /> Gezielt üben …</button>
                          </div>
                        )}
                      </ErrorEntry>
                    );
                  })}
                </ul>
                {others.length > 0 && <p className="ls-others">Weitere Schüler:innen mit eigenem Fehler: {others.map((o) => `${o.name} (${o.tag})`).join(", ")}</p>}
                <p className="muted small-print">Aus den letzten 4 Runden jeder Schüler:in.{anyExample ? " Beispiel aus dem Aufgabengenerator." : ""}</p>
              </>
            );
          })()}
        </Card>}
      </div>
      {distribute.element}
    </div>
  );
}
