// Lernstand → „Fehler“: die häufigsten Fehler der Klasse je Kapitel, Abschnitt oder Übung im gewählten Zeitraum
// (server/fehler-klasse.ts). Liste nach Zahl der betroffenen Schüler:innen; aufklappen zeigt Regel, Beispiel und Kinder.
// „Gezielt üben …“ verteilt die Übung auf der Stufe des Fehlers an die betroffenen Kinder (Verteilen-Dialog).
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Eye, Flag, Send } from "lucide-react";
import type { ClassInfo } from "@app/src/shared/api-types";
import { getBlockDef, practiceNote } from "@app/src/content";
import { LEVEL_NAME, type ClassErrorGroup, type ClassErrorList, type RangePreset } from "@app/src/shared/lernstand";
import { errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { assignableClasses, useDistribute } from "@schule/kern/src/ui/assign/useDistribute";
import { useClassShortNames } from "@schule/kern/src/ui/kidNames";
import { Empty } from "@schule/kern/src/ui/layout";
import { href } from "@app/src/ui/router";
import { Select } from "@schule/kern/src/ui/Select";
import { lernstandApi } from "@app/src/ui/lernstand/api";
import { ExampleText } from "@app/src/ui/lernstand/LernstandTab";
import { Card, scopeRange } from "@schule/kern/src/ui/lernstand/parts";

const dayText = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });
const kidsWord = (n: number) => (n === 1 ? "1 Schüler:in" : `${n} Schüler:innen`);

export function ClassErrors({ classId, classes, preset, canEdit }: { classId: string; classes: readonly ClassInfo[]; preset: RangePreset; canEdit: boolean }) {
  const [chapter, setChapter] = useState("");
  const [section, setSection] = useState("");
  const [blockId, setBlockId] = useState("");
  const [data, setData] = useState<ClassErrorList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const distribute = useDistribute({ classes: assignableClasses(classes, classId), backTo: null });
  const names = useClassShortNames(classId);
  const seq = useRef(0);

  useEffect(() => {
    const mine = ++seq.current;
    setError(null);
    lernstandApi.errors(classId, preset, { chapter: chapter || undefined, section: section || undefined, blockId: blockId || undefined })
      .then((result) => { if (mine === seq.current) setData(result); })
      .catch((err) => { if (mine === seq.current) setError(errorMessage(err)); });
  }, [classId, preset, chapter, section, blockId, retry]);
  // ältere Runden werden noch ausgewertet: gleich noch einmal laden
  useEffect(() => {
    if (!data?.pending) return;
    const timer = window.setTimeout(() => setRetry((n) => n + 1), 1500);
    return () => window.clearTimeout(timer);
  }, [data]);

  const chapters = useMemo(() => data?.scope.chapters ?? [], [data]);
  const sections = useMemo(() => chapters.find((c) => c.key === chapter)?.sections ?? [], [chapters, chapter]);
  const blocks = useMemo(() => sections.find((s) => s.key === section)?.blocks ?? [], [sections, section]);

  function practice(group: ClassErrorGroup) {
    distribute.open({ type: "blocks", blockIds: [group.blockId], label: `„${group.blockTitle}“` }, {
      classIds: [classId], note: practiceNote(getBlockDef(group.blockId), group.level), studentIds: group.kids.map((kid) => kid.id),
    });
  }

  const filters = (
    <div className="lse-filters">
      <Select<string> size="sm" aria-label="Kapitel" highlight={chapter !== ""} value={chapter} onChange={(v) => { setChapter(v); setSection(""); setBlockId(""); }}
        options={[{ value: "", label: "alle Kapitel" }, ...chapters.map((c) => ({ value: c.key, label: `Kapitel ${c.number} · ${c.title}` }))]} />
      {chapter && sections.length > 0 && (
        <Select<string> size="sm" aria-label="Abschnitt" highlight={section !== ""} value={section} onChange={(v) => { setSection(v); setBlockId(""); }}
          options={[{ value: "", label: "alle Abschnitte" }, ...sections.map((s) => ({ value: s.key, label: `${s.number} ${s.title}`.trim() }))]} />
      )}
      {section && blocks.length > 0 && (
        <Select<string> size="sm" aria-label="Übung" highlight={blockId !== ""} value={blockId} onChange={setBlockId}
          options={[{ value: "", label: "alle Übungen" }, ...blocks.map((b) => ({ value: b.id, label: b.title }))]} />
      )}
    </div>
  );

  return (
    <Card className="lse" title="Häufige Fehler" scope={scopeRange(preset)} aside={filters}>
      {error && <ErrorBox message={error} onRetry={() => setRetry((n) => n + 1)} />}
      {!data && !error && <Loading text="Die häufigsten Fehler werden geladen …" />}
      {data && data.groups.length === 0 && (
        <Empty icon={<Flag size={28} />} title="Keine häufigen Fehler gefunden." text={data.students ? "Im gewählten Zeitraum und Bereich sind keine gespeicherten falschen Eingaben dieser Klasse." : "In der Klasse sind noch keine Schüler:innen."} />
      )}
      {data && data.groups.length > 0 && (
        <>
          <p className="muted small-print">{kidsWord(data.kidsWithErrors)} von {data.students} mit Fehlern · {data.events}-mal falsch eingegeben. Nach Zahl der betroffenen Schüler:innen sortiert.</p>
          <ul className="lse-list">
            {data.groups.map((group) => {
              const isOpen = open === group.id;
              return (
                <li key={group.id} className={"lse-item" + (isOpen ? " open" : "")}>
                  <button type="button" className="lse-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : group.id)}>
                    <Flag size={15} aria-hidden="true" className="lse-flag" />
                    <span className="lse-main">
                      <b>{group.code ? `„${group.tag}“` : group.tag}</b>
                      <small>{group.blockTitle} · Stufe {LEVEL_NAME[group.level]} · {group.place}</small>
                    </span>
                    <span className="lse-count">{kidsWord(group.kids.length)} · {group.count}-mal</span>
                    {isOpen ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
                  </button>
                  {isOpen && (
                    <div className="lse-body">
                      {group.rule && <p className="ls-mistake-rule">{group.rule}</p>}
                      {!group.code && <p className="ls-mistake-rule">Zu dieser Eingabe hat die App keine eigene Rückmeldung.</p>}
                      {group.example && (
                        <div className="ls-example">
                          <ExampleText text={group.example.task} />
                          {group.example.wrong && group.example.right && <p className="ls-example-answer">Eingabe <b className="ls-wrong">{group.example.wrong}</b>, richtig wäre <b className="ls-right">{group.example.right}</b></p>}
                          {group.example.wrong && !group.example.right && <p className="ls-example-answer">Eingabe <b className="ls-wrong">{group.example.wrong}</b></p>}
                        </div>
                      )}
                      <ul className="ls-kidlinks">
                        {group.kids.map((kid) => (
                          <li key={kid.id}><a href={href.teacherStudent(classId, kid.id)} title={`${kid.name} · ${kid.count}-mal`}>{names.byId.get(kid.id) ?? kid.name} <ChevronRight size={15} aria-hidden="true" /></a></li>
                        ))}
                      </ul>
                      <p className="muted small-print">Zuletzt {dayText(group.lastAt)} · Beispiel aus dem Aufgabengenerator{group.code ? "" : " bzw. von einem Kind"}.</p>
                      <div className="lse-actions">
                        <a className="button secondary small" href={href.block(group.blockId)}><Eye size={16} aria-hidden="true" /> Übung ansehen ›</a>
                        {canEdit && <button type="button" className="button primary small" onClick={() => practice(group)}><Send size={16} aria-hidden="true" /> Gezielt üben …</button>}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {distribute.element}
    </Card>
  );
}
