// Häufige Fehler einer Übung als Karte: dieselben Fehlerdaten wie Lernstand › Häufige Fehler (server/fehler-klasse.ts),
// gefiltert auf eine Übung, ggf. auf einzelne Schüler:innen und einen Zeitraum.
// - Hausaufgabenseite: „Häufige Fehler in dieser Hausaufgabe“ (nur Runden dieser Hausaufgabe; die verteilte Stufe zuerst, in der Runde
//   selbst gewählte Stufen abgesetzt darunter)
// - Übungs-Ebene unter der Kapitelseite: „Häufige Fehler in dieser Übung“ (gewählter Zeitraum)
// Nur in Apps mit gespeicherten Eingaben (Merici Mathe, Merici Physik); die App reicht den Baustein an die Seite weiter.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Flag } from "lucide-react";
import type { ClassInfo } from "@app/src/shared/api-types";
import { getBlockDef, practiceNote } from "@app/src/content";
import { LEVEL_NAME, type ClassErrorGroup, type ClassErrorList, type RangePreset } from "@app/src/shared/lernstand";
import type { Level } from "../../content/types";
import { errorMessage } from "@app/src/api";
import type { StudentFrom } from "@app/src/ui/router";
import { ErrorBox } from "@schule/kern/src/ui/common";
import { assignableClasses, useDistribute } from "@schule/kern/src/ui/assign/useDistribute";
import { useClassShortNames } from "@schule/kern/src/ui/kidNames";
import { Empty } from "@schule/kern/src/ui/layout";
import { Sk } from "@schule/kern/src/ui/Skeleton";
import { lernstandApi } from "@schule/kern/src/ui/lernstand/api";
import { ErrorItem } from "./ClassErrors";

/** höchstens so viele Einträge zuerst, der Rest hinter „Alle zeigen“ */
const FIRST = 5;

export function BlockErrors({ classId, classes, blockId, title, preset, since, kids, assignmentId, level, kidFrom, emptyText, blockLink = true, className = "" }: { classId: string; classes: readonly ClassInfo[];
  blockId: string; title: ReactNode;
  /** Zeitraum wie im Lernstand; mit `since` gilt „ab diesem Tag“ (YYYY-MM-DD) */ preset: RangePreset; since?: string;
  /** nur diese Schüler:innen; leere Liste = niemand (kein Abruf) */ kids?: readonly string[];
  /** nur Runden dieser Hausaufgabe */ assignmentId?: string;
  /** verteilte Stufe: deren Fehler zuerst, andere Stufen abgesetzt darunter */ level?: Level;
  /** „Übung ansehen ›“ im aufgeklappten Eintrag (auf der Übungs-Ebene steht der Knopf schon im Kopf) */ blockLink?: boolean;
  /** Herkunft für die Seite der Schüler:in (Zurück führt hierher) */ kidFrom: StudentFrom;
  emptyText: string; className?: string }) {
  const nobody = kids !== undefined && kids.length === 0;
  const [data, setData] = useState<ClassErrorList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const names = useClassShortNames(classId);
  const distribute = useDistribute({ classes: assignableClasses(classes, classId), backTo: null });
  const canEdit = assignableClasses(classes, classId).some((c) => c.id === classId);
  const kidKey = kids?.join(",") ?? "";
  const seq = useRef(0);
  useEffect(() => {
    const mine = ++seq.current;
    setError(null);
    // Hausaufgabe an niemanden (leere Empfängerliste): nichts abfragen, sonst kämen die Fehler der ganzen Klasse
    if (nobody) { setData({ range: { preset: "frei", from: "", to: "" }, groups: [], events: 0, kidsWithErrors: 0, students: 0, scope: { chapters: [] } } as unknown as ClassErrorList); return; }
    lernstandApi.errors(classId, since ? "frei" : preset, { blockId, from: since, kids: kidKey ? kidKey.split(",") : undefined, assignmentId })
      .then((result) => { if (mine === seq.current) setData(result); })
      .catch((err) => { if (mine === seq.current) setError(errorMessage(err)); });
  }, [classId, blockId, preset, since, kidKey, nobody, assignmentId, retry]);
  // ältere Runden werden noch ausgewertet: gleich noch einmal laden
  useEffect(() => {
    if (!data?.pending) return;
    const timer = window.setTimeout(() => setRetry((n) => n + 1), 1500);
    return () => window.clearTimeout(timer);
  }, [data]);

  function practice(group: ClassErrorGroup) {
    distribute.open({ type: "blocks", blockIds: [group.blockId], label: `„${group.blockTitle}“` }, {
      classIds: [classId], note: practiceNote(getBlockDef(group.blockId), group.level), studentIds: group.kids.map((kid) => kid.id),
    });
  }

  const groups = data?.groups ?? [];
  // Hausaufgabe: zuerst die verteilte Stufe; Fehler auf einer anderen, in der Runde selbst gewählten Stufe abgesetzt darunter
  const main = level ? groups.filter((g) => g.level === level) : groups;
  const other = level ? groups.filter((g) => g.level !== level) : [];
  const more = main.length > FIRST || other.length > 0;
  const item = (group: ClassErrorGroup) => (
    <ErrorItem key={group.id} classId={classId} group={group} showBlock={false} open={open === group.id} onToggle={() => setOpen(open === group.id ? null : group.id)}
      kidName={(id) => names.byId.get(id)} kidFrom={kidFrom} onPractice={canEdit ? () => practice(group) : undefined} blockLink={blockLink} />
  );
  return (
    <section className={"ls-card hw-errors " + className}>
      <div className="ls-card-head">
        <h2 className="ls-card-title">{title}{main.length > 0 && <span className="muted"> ({main.length})</span>}</h2>
      </div>
      {error && <ErrorBox message={error} onRetry={() => setRetry((n) => n + 1)} />}
      {!data && !error && <div role="status" aria-label="Wird geladen"><Sk h={44} /><Sk h={44} style={{ marginTop: 6 }} /></div>}
      {data && groups.length === 0 && <Empty icon={<Flag size={24} />} title="Keine häufigen Fehler." text={emptyText} />}
      {data && main.length === 0 && other.length > 0 && level && <p className="muted">Auf Stufe {LEVEL_NAME[level]} keine häufigen Fehler.</p>}
      {main.length > 0 && <ul className="lse-list">{(all ? main : main.slice(0, FIRST)).map(item)}</ul>}
      {other.length > 0 && (all || main.length === 0) && (
        <>
          <h3 className="ls-h3 hw-errors-other">Auf einer selbst gewählten Stufe <span className="muted">({other.length})</span></h3>
          <ul className="lse-list">{other.map(item)}</ul>
        </>
      )}
      {more && main.length > 0 && (
        <button type="button" className="link-button small hw-errors-more" onClick={() => setAll((v) => !v)}>
          {all ? "Weniger zeigen" : main.length > FIRST ? `Alle ${main.length} zeigen${other.length ? ` und ${other.length} auf anderer Stufe` : ""}` : `${other.length} auf selbst gewählter Stufe zeigen`}
        </button>
      )}
      {distribute.element}
    </section>
  );
}

/** Hausaufgabenseite: „Häufige Fehler in dieser Hausaufgabe“ (nur Runden dieser Hausaufgabe: verteilte Stufe, erst nach dem Verteilen) */
export function HomeworkErrors({ classId, classes, assignmentId, blockId, level, since, kids }: { classId: string; classes: readonly ClassInfo[];
  assignmentId: string; blockId: string;
  /** verteilte Stufe (Start- bzw. feste Stufe der Hausaufgabe) */ level?: Level;
  /** verteilt am (YYYY-MM-DD): Zeitraum der Abfrage; genau begrenzt wird über die Runden der Hausaufgabe */ since: string;
  /** Hausaufgabe an einzelne: nur diese Schüler:innen */ kids?: readonly string[] }) {
  return <BlockErrors classId={classId} classes={classes} blockId={blockId} title="Häufige Fehler in dieser Hausaufgabe" preset="frei" since={since} kids={kids} assignmentId={assignmentId} level={level}
    kidFrom={{ kind: "aufgabe", id: assignmentId }} emptyText="In den Runden dieser Hausaufgabe sind keine falschen Eingaben gespeichert." />;
}
