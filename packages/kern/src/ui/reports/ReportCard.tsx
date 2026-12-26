// Gemeinsame Teile der Meldungskarte (Verwaltung und „Fragen der Schüler:innen“): Kopf mit Bereich und Urteil, Kommentar,
// betroffener Inhalt (Ansicht je App aus der Weiche reportTask.app), „Ganze Aufgabe ansehen“ und die Angaben als Reihe.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { LEVEL_LABELS } from "@app/src/content";
import type { Report } from "@app/src/shared/api-types";
import { canCompare, FOCUS_SHOWS_TASK, RAW_ID_LABEL, ReportFocus, ReportTaskView } from "@app/src/ui/reportTask.app";
import { ErrorBoundary } from "../ErrorBoundary";
import { ComparePanel } from "./Compare";
import { KursStelle } from "./KursStelle";
import { dateTime, reportWhat } from "./labels";

/** Kopf: Bereich und Urteil groß, darunter Übung und Stufe; rechts Zeit und Abzeichen */
export function ReportHead({ report, badge }: { report: Report; badge?: ReactNode }) {
  const title = report.blockTitle ?? report.blockId ?? report.context?.title ?? "Unbekannte Übung";
  return (
    <div className="report-head">
      <div className="report-head-main">
        <h3 className="report-what">{reportWhat(report.category, report.verdict, report.context?.kurs)}</h3>
        <p className="report-where">{title}{report.level ? ` · Stufe ${LEVEL_LABELS[report.level]}` : ""}</p>
      </div>
      <div className="report-head-side">
        <span className="report-when">{dateTime(report.createdAt)}</span>
        {badge}
      </div>
    </div>
  );
}

/** Angaben als Reihe kleiner Marken; people = wer gemeldet hat (etwas kräftiger) */
export function ReportFacts({ people, facts }: { people: readonly string[]; facts: readonly (string | null | false | undefined)[] }) {
  const rest = facts.filter((item): item is string => !!item);
  if (people.length + rest.length === 0) return null;
  return (
    <ul className="report-facts" aria-label="Angaben zur Meldung">
      {people.map((item, index) => <li key={"p" + index} className="report-fact who">{item}</li>)}
      {rest.map((item, index) => <li key={"f" + index} className="report-fact">{item}</li>)}
    </ul>
  );
}

/** Die ganze Aufgabe und die Rohdaten, erst beim Aufklappen aufgebaut (die Liste bleibt leicht) */
function ReportWhole({ report }: { report: Report }) {
  const [open, setOpen] = useState(false);
  const context = report.context;
  const hasTask = !!context?.task;
  const showTask = hasTask && !FOCUS_SHOWS_TASK(report);
  return (
    <details className="report-whole" onToggle={(event) => setOpen((event.currentTarget as HTMLDetailsElement).open)}>
      <summary><ChevronDown size={18} aria-hidden="true" /> {showTask ? "Ganze Aufgabe ansehen" : "Rohdaten ansehen"}</summary>
      {open && (
        <div className="report-whole-body">
          {showTask && <ReportTaskView report={report} />}
          <details className="report-raw">
            <summary>Rohdaten</summary>
            <p className="small-print muted">{RAW_ID_LABEL} {report.blockId ?? "–"} · Schlüssel {report.taskKey ?? "–"} · Adresse {context?.route || "–"}</p>
            <pre>{JSON.stringify(context, null, 1)}</pre>
          </details>
        </div>
      )}
    </details>
  );
}

/** Baut die Kinder erst, wenn die Karte in die Nähe des Bildschirms kommt (bei bis zu 500 Meldungen bleibt das Öffnen flott) */
function WhenNear({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => {
    const node = ref.current;
    if (near || !node) return;
    const observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) { setNear(true); observer.disconnect(); } }, { rootMargin: "800px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [near]);
  return <div ref={ref} className={near ? undefined : "report-focus-wait"}>{near ? children : null}</div>;
}

/** Block „Betroffener Inhalt“ aus der gespeicherten Momentaufnahme (nur aufrufen, wenn report.context da ist) */
export function ReportFocusBlock({ report }: { report: Report }) {
  return (
    <section className="report-focus" aria-label="Betroffener Inhalt">
      <p className="report-focus-label">Betroffener Inhalt</p>
      <div className="report-focus-body">
        <ErrorBoundary where="rueckmeldung-inhalt" fallback={() => <p className="calm-note">Dieser Inhalt lässt sich nicht anzeigen (siehe Rohdaten unten).</p>}>
          <WhenNear><ReportFocus report={report} /></WhenNear>
        </ErrorBoundary>
      </div>
    </section>
  );
}

/** „Vorher und jetzt ansehen“: aufklappbar; die heutige Fassung wird erst beim Aufklappen berechnet */
export function ReportCompareToggle({ report, open: initial = false, onOpenChange }: { report: Report; /** gleich offen */ open?: boolean; /** meldet Auf und Zu (dann blendet die Karte den Block „Betroffener Inhalt“ aus, damit nichts doppelt steht) */ onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(initial);
  // der Knopf erscheint nur, wenn die App für diese Meldung einen Vergleich kann (Merici Informatik: nicht bei Kurs-Aufgaben)
  if (!report.context?.task || !canCompare(report)) return null;
  return (
    <details className="report-whole report-compare-toggle" open={open} onToggle={(event) => { const next = (event.currentTarget as HTMLDetailsElement).open; setOpen(next); onOpenChange?.(next); }}>
      <summary><ChevronDown size={18} aria-hidden="true" /> Vorher und jetzt ansehen</summary>
      {open && (
        <ErrorBoundary where="rueckmeldung-vergleich" fallback={() => <p className="calm-note">Der Vergleich lässt sich nicht anzeigen.</p>}>
          <ComparePanel report={report} plain />
        </ErrorBoundary>
      )}
    </details>
  );
}

/** Kommentar (nur wenn einer da ist), betroffener Inhalt und ganze Aufgabe; bei erledigten Meldungen auch „Vorher und jetzt“ */
export function ReportBody({ report, done = false }: { report: Report; /** Meldung ist erledigt: „Vorher und jetzt ansehen“ anbieten */ done?: boolean }) {
  const comment = report.comment.trim();
  const [comparing, setComparing] = useState(false);
  return (
    <>
      {comment && <blockquote className="report-comment">{report.comment}</blockquote>}
      {report.context?.kurs
        ? <KursStelle kurs={report.context.kurs} route={report.context.route} />
        : report.context && !comparing && <ReportFocusBlock report={report} />}
      {done && report.kind === "report" && <ReportCompareToggle report={report} onOpenChange={setComparing} />}
      <ReportWhole report={report} />
    </>
  );
}
