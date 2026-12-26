// „Damals und heute“: die gemeldete Fassung links (Meldedatum), die heutige rechts, Unterschiede markiert. Der Vergleich ist
// immer sichtbar (bei jeder Meldung, nicht nur bei erledigten). Ohne Änderung steht eine klare Zeile und der Inhalt nur einmal.
// Was verglichen wird, liefert die App (reportTask.app: compareOf); hier steht nur die Anzeige.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Diff, Equal, Info, TriangleAlert } from "lucide-react";
import type { Report } from "@app/src/shared/api-types";
import { compareOf } from "@app/src/ui/reportTask.app";
import { ErrorBoundary } from "../ErrorBoundary";
import type { CompareKind, CompareResult } from "./compareTypes";
import { dayLabel } from "@app/src/shared/lernstand";
import { stampTime } from "./labels";
import { reporterName } from "./stage";

const cache = new Map<string, { context: unknown; result: CompareResult }>();

/** Ergebnis des Vergleichs, je Meldung nur einmal berechnet (die Liste fragt nur nach der Art, das Detail zeigt alles) */
export function compareFor(report: Report): CompareResult | null {
  if (report.kind !== "report" || !report.context || report.context.kurs) return null;
  const hit = cache.get(report.id);
  if (hit && hit.context === report.context) return hit.result;
  let result: CompareResult;
  try { result = compareOf(report); } catch { result = { kind: "error", before: null, after: null }; }
  if (cache.size > 800) cache.clear();
  cache.set(report.id, { context: report.context, result });
  return result;
}

/** Liegt die Zeile in der Nähe des Bildschirms? (Der Vergleich einer Zeile wird erst dann gerechnet, die Liste bleibt flott.) */
export function useNear<T extends HTMLElement>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => {
    const node = ref.current;
    if (near || !node) return;
    const observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) { setNear(true); observer.disconnect(); } }, { rootMargin: "300px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [near]);
  return [ref, near];
}

/** Kurzwort für die Liste: nur „Geändert“ (sonst nichts) */
export function compareTag(kind: CompareKind | undefined): { label: string; tone: "chg" } | null {
  return kind === "changed" ? { label: "Geändert", tone: "chg" } : null;
}

const fallback = () => <p className="calm-note">Dieser Inhalt lässt sich nicht anzeigen.</p>;

function Version({ kind, title, sub, tone, children }: { kind: string; title: string; sub?: string; tone: "then" | "now" | "single" | "dashed"; children: ReactNode }) {
  return (
    <section className={"ver " + tone} aria-label={kind}>
      <header>
        <p className="kick">{kind}</p>
        <p className="vt">{title}</p>
        {sub && <p className="vd">{sub}</p>}
      </header>
      <div className="vbody">
        <ErrorBoundary where="rueckmeldung-vergleich" fallback={fallback}>{children}</ErrorBoundary>
      </div>
    </section>
  );
}

function Verdict({ tone, icon, title, text }: { tone: "changed" | "same" | "na"; icon: ReactNode; title: string; text: string }) {
  return (
    <div className={"verdict " + tone} role="note">
      {icon}
      <div><b>{title}</b><span className="x">{text}</span></div>
    </div>
  );
}

/**
 * Damals und heute zu einer Meldung, immer in zwei Spalten: links die gemeldete Fassung mit Meldedatum, rechts die heutige.
 * Ohne Änderung steht ein ruhiger Hinweis und beide Spalten sind gleich. Sonderfälle: ähnliche Aufgabe (nicht genau nachstellbar),
 * Übung nicht mehr vorhanden, kein Vergleich möglich (dann nur die Fassung von damals).
 */
export function ComparePanel({ report, plain = false }: { report: Report; /** knapp (Kinderansicht): ohne Untertitel */ plain?: boolean }) {
  const compare = compareFor(report);
  if (!compare) return null;
  const name = reporterName(report);
  const then = <Version kind="Damals" title={stampTime(report.createdAt)} sub={plain ? undefined : "So wurde es gemeldet"} tone="then">{compare.before}</Version>;
  const today = dayLabel(new Date().toISOString());
  const alone = (verdict: ReactNode) => <div className="cmp">{verdict}<div className="versions one">{then}</div></div>;
  switch (compare.kind) {
    case "same":
      return (
        <div className="cmp">
          <Verdict tone="same" icon={<Equal size={18} aria-hidden="true" />} title="Unverändert seit der Meldung" text={compare.elsewhere ? "An dieser Stelle gleich, die Aufgabe wurde an anderer Stelle geändert." : "An dieser Stelle sieht es heute genauso aus."} />
          <div className="versions">
            {then}
            <Version kind="Heute" title={`Stand ${today}`} tone="now">{compare.before}</Version>
          </div>
        </div>
      );
    case "changed":
      return (
        <div className="cmp">
          <Verdict tone="changed" icon={<Diff size={18} aria-hidden="true" />} title="Geändert seit der Meldung" text="Entfernt ist durchgestrichen, neu unterstrichen, geänderte Bereiche sind markiert." />
          <div className="versions">
            {then}
            <Version kind="Heute" title={`Stand ${today}`} sub={plain ? undefined : report.category === "feedback" ? `Mit der Eingabe von ${name} neu geprüft` : "So sieht die Stelle jetzt aus"} tone="now">{compare.after}</Version>
          </div>
        </div>
      );
    case "similar":
      return (
        <div className="cmp">
          <Verdict tone="na" icon={<TriangleAlert size={18} aria-hidden="true" />} title="Ähnliche Aufgabe, nicht genau nachstellbar" text="Rechts steht eine ähnliche Aufgabe derselben Übung. Verglichen werden Aufbau und Wortlaut, nicht die einzelnen Zahlen." />
          <div className="versions">
            {then}
            <Version kind="Heute" title="Beispiel von heute" sub={plain ? undefined : `Stand ${today}, ähnliche Aufgabe`} tone="dashed">{compare.after}</Version>
          </div>
        </div>
      );
    case "gone":
      return alone(<Verdict tone="na" icon={<TriangleAlert size={18} aria-hidden="true" />} title="Übung nicht mehr vorhanden" text="Gezeigt wird nur die Fassung von damals." />);
    case "error":
      return alone(<Verdict tone="na" icon={<TriangleAlert size={18} aria-hidden="true" />} title="Heutige Fassung nicht darstellbar" text="Gezeigt wird nur die Fassung von damals." />);
    default:
      return alone(report.context?.task ? <Verdict tone="na" icon={<Info size={18} aria-hidden="true" />} title="Kein Vergleich möglich" text="Für diese Art von Aufgabe wird die heutige Fassung nicht nachgestellt." /> : null);
  }
}
