// Lernstand → „Fehler“: die häufigsten Fehler der Klasse je Kapitel, Abschnitt oder Übung im gewählten Zeitraum
// (server/fehler-klasse.ts). Liste nach Zahl der betroffenen Schüler:innen; aufklappen zeigt Regel, Beispiel und Kinder.
// „Gezielt üben …“ verteilt die Übung auf der Stufe des Fehlers an die betroffenen Kinder (Verteilen-Dialog).
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Eye, Flag, Send } from "lucide-react";
import type { ClassInfo } from "@app/src/shared/api-types";
import { getBlockDef, practiceNote } from "@app/src/content";
import { LEVEL_NAME, type ClassErrorGroup, type ClassErrorList, type RangePreset } from "@app/src/shared/lernstand";
import { errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { assignableClasses, useDistribute } from "@schule/kern/src/ui/assign/useDistribute";
import { useClassShortNames } from "@schule/kern/src/ui/kidNames";
import { Empty } from "@schule/kern/src/ui/layout";
import { hereHash } from "@schule/kern/src/ui/classBack";
import { hasLevels } from "@app/src/ui/LevelChoice";
import { href, navigate, type StudentFrom } from "@app/src/ui/router";
import { Select } from "@schule/kern/src/ui/Select";
import { lernstandApi } from "@schule/kern/src/ui/lernstand/api";
import { ExampleText } from "@schule/kern/src/ui/lernstand/ExampleText";
import { Card } from "@schule/kern/src/ui/lernstand/parts";
import { ErrorEntry, errorKidsWord } from "@schule/kern/src/ui/lernstand/ErrorEntry";
import { useEntryState } from "@schule/kern/src/ui/returnTo";

const dayText = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });
/** Wert im Kapitel-Filter für die Auswahl aus der Adresse */
const FOCUS = "__auswahl";

export function ClassErrors({ classId, classes, preset, canEdit, blockIds, openId }: { classId: string; classes: readonly ClassInfo[]; preset: RangePreset; canEdit: boolean;
  /** nur diese Übungen (aus der Adresse „?uebung=a,b“, Warnzahl der Klassenkarte auf der Startseite) */
  blockIds?: readonly string[];
  /** offener Eintrag aus der Adresse („?offen=<id>“): nach Zurück von der Seite einer Schüler:in wieder aufgeklappt */
  openId?: string }) {
  // Auswahl aus der Adresse: die Übungen hinter „n häufige Fehler“ der Klassenkarte; eine andere Wahl im Filter hebt sie auf
  const focus = blockIds?.length ? blockIds.join(",") : "";
  // Auswahl je Eintrag im Browser-Verlauf gemerkt: nach Zurück steht die Liste wie vorher
  const [chapter, setChapter] = useEntryState("lse.chapter", "");
  const [section, setSection] = useEntryState("lse.section", "");
  const [blockId, setBlockId] = useEntryState("lse.block", "");
  const [data, setData] = useState<ClassErrorList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  // offener Eintrag steht in der Adresse (ohne neuen Verlaufseintrag), damit Zurück von einer Schüler:in ihn wieder öffnet
  const [open, setOpenState] = useState<string | null>(openId ?? null);
  const setOpen = (id: string | null) => { setOpenState(id); navigate(href.lernstandErrors(classId, blockIds ?? [], id), { replace: true }); };
  const distribute = useDistribute({ classes: assignableClasses(classes, classId), backTo: null });
  const names = useClassShortNames(classId);
  const seq = useRef(0);

  useEffect(() => {
    const mine = ++seq.current;
    setError(null);
    lernstandApi.errors(classId, preset, focus ? { blockId: focus } : { chapter: chapter || undefined, section: section || undefined, blockId: blockId || undefined })
      .then((result) => { if (mine === seq.current) setData(result); })
      .catch((err) => { if (mine === seq.current) setError(errorMessage(err)); });
  }, [classId, preset, chapter, section, blockId, retry, focus]);
  // aus „Jetzt wichtig“ (eine Übung in der Adresse): den häufigsten Fehler dieser Übung gleich aufgeklappt zeigen.
  // Andere Übung in der Adresse (?uebung=a → ?uebung=b): den offenen Eintrag schließen und neu aufklappen, sobald die Daten
  // der neuen Übung da sind (die Gruppen gehören dann zu ihr)
  // offener Eintrag aus der Adresse zählt wie schon aufgeklappt
  const openedFor = useRef<string | null>(openId ? focus : null);
  // nur bei echtem Wechsel der Auswahl schließen (nicht beim ersten Anzeigen, auch nicht beim doppelten Effekt im Entwicklungsmodus)
  const lastFocus = useRef(focus);
  useEffect(() => {
    if (lastFocus.current === focus) return;
    lastFocus.current = focus;
    setOpenState(null); openedFor.current = null;
  }, [focus]);
  // nach Zurück: zum offenen Eintrag scrollen, sobald die Liste da ist (einmal)
  const scrolled = useRef(!openId);
  useEffect(() => {
    if (scrolled.current || !data || !openId) return;
    scrolled.current = true;
    window.requestAnimationFrame(() => document.getElementById(`lse-${openId}`)?.scrollIntoView({ block: "center" }));
  }, [data, openId]);
  useEffect(() => {
    if (!focus || focus.includes(",") || !data || data.groups.length === 0 || openedFor.current === focus) return;
    if (!data.groups.some((g) => focus === g.blockId)) return;
    openedFor.current = focus;
    setOpenState(data.groups[0]!.id);
  }, [focus, data]);
  // ältere Runden werden noch ausgewertet: gleich noch einmal laden
  useEffect(() => {
    if (!data?.pending) return;
    const timer = window.setTimeout(() => setRetry((n) => n + 1), 1500);
    return () => window.clearTimeout(timer);
  }, [data]);

  const chapters = useMemo(() => data?.scope.chapters ?? [], [data]);
  const sections = useMemo(() => chapters.find((c) => c.key === chapter)?.sections ?? [], [chapters, chapter]);
  const blocks = useMemo(() => sections.find((s) => s.key === section)?.blocks ?? [], [sections, section]);
  // Bezeichnung der Auswahl aus der Adresse: eine Übung mit Namen, sonst „n Übungen mit häufigem Fehler“
  const focusLabel = useMemo(() => {
    const ids = focus.split(",").filter(Boolean);
    if (ids.length !== 1) return `${ids.length} Übungen mit häufigem Fehler`;
    const title = chapters.flatMap((c) => c.sections.flatMap((sec) => sec.blocks)).find((b) => b.id === ids[0])?.title;
    return title ? `Übung „${title}“` : "Übung mit häufigem Fehler";
  }, [focus, chapters]);

  function practice(group: ClassErrorGroup) {
    distribute.open({ type: "blocks", blockIds: [group.blockId], label: `„${group.blockTitle}“` }, {
      classIds: [classId], note: practiceNote(getBlockDef(group.blockId), group.level), studentIds: group.kids.map((kid) => kid.id),
    });
  }

  const filters = (
    <div className="lse-filters">
      <Select<string> size="sm" aria-label="Kapitel" highlight={focus !== "" || chapter !== ""} value={focus ? FOCUS : chapter}
        onChange={(v) => { if (v === FOCUS) return; if (focus) navigate(href.lernstandErrors(classId), { replace: true }); setChapter(v); setSection(""); setBlockId(""); }}
        options={[...(focus ? [{ value: FOCUS, label: focusLabel }] : []), { value: "", label: "alle Kapitel" }, ...chapters.map((c) => ({ value: c.key, label: `Kapitel ${c.number} · ${c.title}` }))]} />
      {!focus && chapter && sections.length > 0 && (
        <Select<string> size="sm" aria-label="Abschnitt" highlight={section !== ""} value={section} onChange={(v) => { setSection(v); setBlockId(""); }}
          options={[{ value: "", label: "alle Abschnitte" }, ...sections.map((s) => ({ value: s.key, label: `${s.number} ${s.title}`.trim() }))]} />
      )}
      {!focus && section && blocks.length > 0 && (
        <Select<string> size="sm" aria-label="Übung" highlight={blockId !== ""} value={blockId} onChange={setBlockId}
          options={[{ value: "", label: "alle Übungen" }, ...blocks.map((b) => ({ value: b.id, label: b.title }))]} />
      )}
    </div>
  );

  return (
    <Card className="lse" title="Häufige Fehler" aside={filters}>
      {error && <ErrorBox message={error} onRetry={() => setRetry((n) => n + 1)} />}
      {!data && !error && <Loading text="Die häufigsten Fehler werden geladen …" />}
      {data && data.groups.length === 0 && (
        <Empty icon={<Flag size={28} />} title="Keine häufigen Fehler gefunden." text={!data.students ? "In der Klasse sind noch keine Schüler:innen." : focus ? "Zu dieser Auswahl sind im gewählten Zeitraum keine falschen Eingaben gespeichert." : "Im gewählten Zeitraum und Bereich sind keine gespeicherten falschen Eingaben dieser Klasse."} />
      )}
      {data && data.groups.length > 0 && (
        <>
          <p className="muted small-print">{errorKidsWord(data.kidsWithErrors)} von {data.students} mit Fehlern · {data.events}-mal falsch eingegeben. Nach Zahl der betroffenen Schüler:innen sortiert.</p>
          <ul className="lse-list">
            {data.groups.map((group) => (
              <ErrorItem key={group.id} classId={classId} group={group} open={open === group.id} onToggle={() => setOpen(open === group.id ? null : group.id)} kidName={(id) => names.byId.get(id)}
                kidFrom={{ kind: "fehler", ...(blockIds?.length ? { blocks: [...blockIds] } : {}), open: group.id }} onPractice={canEdit ? () => practice(group) : undefined} />
            ))}
          </ul>
        </>
      )}
      {distribute.element}
    </Card>
  );
}

/** Ein häufiger Fehler zum Aufklappen: Stichwort, Übung und Stufe, Zahl der Schüler:innen; offen Regel, Beispiel, Namen und Aktionen.
 *  Auch auf der Hausaufgabenseite („Häufige Fehler in dieser Hausaufgabe“, dort ohne Übungsnamen) und auf der Übungs-Ebene. */
export function ErrorItem({ classId, group, open, onToggle, kidName, kidFrom, onPractice, showBlock = true, blockLink = true }: { classId: string; group: ClassErrorGroup; open: boolean; onToggle: () => void;
  /** Kurzname in der Klasse */ kidName: (id: string) => string | undefined;
  /** Herkunft für die Seite der Schüler:in (Zurück führt hierher) */ kidFrom: StudentFrom;
  /** „Gezielt üben …“ (nur mit Recht zum Verteilen) */ onPractice?: () => void;
  /** Übungsname in der Unterzeile (auf der Hausaufgabenseite steht er schon im Kopf) */ showBlock?: boolean;
  /** „Übung ansehen ›“ (nicht auf der Übungs-Ebene, dort steht der Knopf schon im Kopf) */ blockLink?: boolean }) {
  return (
    <ErrorEntry id={`lse-${group.id}`} open={open} onToggle={onToggle} title={group.code ? `„${group.tag}“` : group.tag}
      sub={`${showBlock ? `${group.blockTitle} · ` : ""}${hasLevels(group.blockId) ? `Stufe ${LEVEL_NAME[group.level]}` : ""}${showBlock ? `${hasLevels(group.blockId) ? " · " : ""}${group.place}` : ""}`}
      count={`${errorKidsWord(group.kids.length)} · ${group.count}-mal`}>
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
          <li key={kid.id}><a href={href.teacherStudent(classId, kid.id, "kapitel", "alle", { from: kidFrom })} title={`${kid.name} · ${kid.count}-mal`}>{kidName(kid.id) ?? kid.name} <ChevronRight size={15} aria-hidden="true" /></a></li>
        ))}
      </ul>
      <p className="muted small-print">Zuletzt {dayText(group.lastAt)}{group.example ? ` · ${group.example.own ? "Beispiel von einer Schüler:in" : "Beispiel aus dem Aufgabengenerator"}` : ""}.</p>
      {(blockLink || onPractice) && (
        <div className="lse-actions">
          {blockLink && <a className="button secondary small" href={href.block(group.blockId, hereHash())}><Eye size={16} aria-hidden="true" /> Übung ansehen ›</a>}
          {onPractice && <button type="button" className="button primary small" onClick={onPractice}><Send size={16} aria-hidden="true" /> Gezielt üben …</button>}
        </div>
      )}
    </ErrorEntry>
  );
}
