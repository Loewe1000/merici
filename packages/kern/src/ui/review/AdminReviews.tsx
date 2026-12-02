// Verwaltung → Reiter „Prüfung“ (Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“): Fortschritt der Prüfung je Jahrgang und Kapitel, Filter und die Liste der
// Einheiten (Übung × Stufe) mit ihren drei Häkchen. Ein Tipp auf eine Zeile öffnet die Prüfansicht (ReviewScreen).
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, ChevronLeft, ChevronRight, ClipboardCheck, History, SearchX } from "lucide-react";
import { LEVEL_LABELS } from "@app/src/content";
import { REVIEW_ASPECTS, REVIEW_ASPECT_LABEL, REVIEW_STATE_LABEL, type ReviewCounts, type ReviewFilter, type ReviewOverview, type ReviewState, type ReviewUnitRow } from "../../shared/review";
import { gradeLabel } from "@schule/kern/src/shared/grades";
import { api, errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { Empty } from "@schule/kern/src/ui/layout";
import { href, navigate } from "@app/src/ui/router";
import { Select } from "@schule/kern/src/ui/Select";
import { Reviewers } from "./Reviewers";
import { reviewParts } from "@app/src/ui/review.app";
import { EntwurfListe } from "../EntwurfUi";
import "./review.css";

/** Jahrgang mit Namen der App (wie reviewGradeName in ReviewScreen.tsx; dort nicht importiert, sonst Kreis) */
const gradeName = (grade: number): string => reviewParts.gradeName?.(grade) ?? `Kl. ${gradeLabel(grade)}`;

/** Filter der Übersicht bleibt während der Sitzung erhalten (zurück aus der Prüfansicht, „Weiter“ dort) */
let remembered: ReviewFilter = {};
export const reviewFilter = (): ReviewFilter => remembered;

const STATES: readonly (ReviewState | "")[] = ["", "ungeprueft", "teilweise", "problem", "geaendert", "geprueft"];
const fmt = (n: number) => n.toLocaleString("de-DE");
/** Anteil in Prozent; unter 1 % (aber nicht 0) als „< 1 %“ */
const percentText = (part: number, total: number) => { const p = total ? (part / total) * 100 : 0; return p > 0 && p < 1 ? "< 1 %" : `${Math.round(p)} %`; };

/** gestapelter Balken: geprüft · teilweise · geändert · Problem (Rest ungeprüft) */
export function ReviewBar({ counts }: { counts: ReviewCounts }) {
  const part = (n: number) => (counts.total ? (n / counts.total) * 100 : 0);
  return (
    <span className="rv-bar" aria-hidden="true">
      <span className="ok" style={{ width: part(counts.geprueft) + "%" }} />
      <span className="part" style={{ width: part(counts.teilweise) + "%" }} />
      <span className="stale" style={{ width: part(counts.geaendert) + "%" }} />
      <span className="bad" style={{ width: part(counts.problem) + "%" }} />
    </span>
  );
}

function CountLine({ counts }: { counts: ReviewCounts }) {
  return (
    <span className="rv-count small-print">
      <strong>{fmt(counts.geprueft)}</strong> von {fmt(counts.total)} geprüft
      {counts.problem > 0 && <span className="rv-c bad"> · {fmt(counts.problem)} Problem</span>}
      {counts.geaendert > 0 && <span className="rv-c stale"> · {fmt(counts.geaendert)} geändert</span>}
    </span>
  );
}

export function StateChip({ state }: { state: ReviewState }) {
  return <span className={"rv-chip s-" + state}>{REVIEW_STATE_LABEL[state]}</span>;
}

/** drei kleine Marken (Aufgabe · Lösung · Tipps) */
export function AspectMarks({ marks }: { marks: ReviewUnitRow["marks"] }) {
  return (
    <span className="rv-marks">
      {REVIEW_ASPECTS.map((aspect) => {
        const mark = marks[aspect];
        const tone = !mark ? "none" : mark.stale ? "stale" : mark.status;
        const label = `${REVIEW_ASPECT_LABEL[aspect]}: ${!mark ? "ungeprüft" : mark.stale ? "geändert seit Prüfung" : mark.status === "ok" ? "ok" : "Problem"}`;
        return (
          <span key={aspect} className={"rv-mark " + tone} title={label} aria-label={label} role="img">
            {tone === "ok" ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : tone === "problem" ? <AlertTriangle size={12} strokeWidth={2.6} aria-hidden="true" /> : tone === "stale" ? <History size={12} strokeWidth={2.6} aria-hidden="true" /> : null}
          </span>
        );
      })}
    </span>
  );
}

export function AdminReviews({ admin, selfId }: { admin: boolean; selfId: string }) {
  const [grade, setGrade] = useState<number | null>(remembered.grade ?? null);
  const [chapter, setChapter] = useState<string>(remembered.chapter ?? "");
  const [state, setState] = useState<ReviewState | "">(remembered.state ?? "");
  const [search, setSearch] = useState(remembered.q ?? "");
  const [q, setQ] = useState(remembered.q ?? "");
  const [page, setPage] = useState(remembered.page ?? 1);
  const [data, setData] = useState<ReviewOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState(0);
  const [going, setGoing] = useState(false);
  const [allDone, setAllDone] = useState(false);

  useEffect(() => { const timer = window.setTimeout(() => setQ(search.trim()), 300); return () => window.clearTimeout(timer); }, [search]);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } setPage(1); }, [grade, chapter, state, q]);

  const filter = useMemo<ReviewFilter>(() => ({ grade: grade ?? undefined, chapter: grade && chapter ? chapter : undefined, state: state || undefined, q: q || undefined, page }), [grade, chapter, state, q, page]);
  useEffect(() => { remembered = filter; }, [filter]);

  const seq = useRef(0);
  useEffect(() => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    api.reviewOverview(filter)
      .then((result) => { if (mine === seq.current) setData(result); })
      .catch((err) => { if (mine === seq.current) setError(errorMessage(err)); })
      .finally(() => { if (mine === seq.current) setLoading(false); });
  }, [filter, retry]);

  const goNext = async () => {
    setGoing(true);
    setAllDone(false);
    try {
      const { next } = await api.reviewNext(null, { grade: filter.grade, chapter: filter.chapter });
      if (next) navigate(href.teacherReview(next.blockId, next.level));
      else setAllDone(true);
    } catch (err) { setError(errorMessage(err)); } finally { setGoing(false); }
  };

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const allCounts = data?.grades.reduce<ReviewCounts>((sum, item) => {
    for (const key of Object.keys(sum) as (keyof ReviewCounts)[]) sum[key] += item.counts[key];
    return sum;
  }, { ungeprueft: 0, teilweise: 0, geprueft: 0, problem: 0, geaendert: 0, total: 0 });

  return (
    <div className="rv">
      {admin && <Reviewers selfId={selfId} />}
      <EntwurfListe />
      <section className="rv-progress" aria-label="Fortschritt">
        {allCounts && (
          <div className="rv-total">
            <div>
              <strong className="rv-total-num">{percentText(allCounts.geprueft, allCounts.total)}</strong>
              <span className="muted"> der Übungen in Stufen geprüft</span>
            </div>
            <ReviewBar counts={allCounts} />
            <CountLine counts={allCounts} />
          </div>
        )}
        <ul className="rv-groups">
          {data?.grades.map((item) => (
            <li key={item.grade}>
              <button type="button" className={"rv-group" + (grade === item.grade ? " on" : "")} aria-pressed={grade === item.grade} onClick={() => { setGrade(grade === item.grade ? null : item.grade); setChapter(""); }}>
                <span className="rv-group-name">{gradeName(item.grade)}</span>
                <ReviewBar counts={item.counts} />
                <CountLine counts={item.counts} />
              </button>
            </li>
          ))}
        </ul>
        {grade !== null && data && data.chapters.length > 0 && (
          <ul className="rv-groups chapters" aria-label={`Kapitel ${gradeName(grade)}`}>
            {data.chapters.map((item) => (
              <li key={item.chapter}>
                <button type="button" className={"rv-group" + (chapter === item.chapter ? " on" : "")} aria-pressed={chapter === item.chapter} onClick={() => setChapter(chapter === item.chapter ? "" : item.chapter)}>
                  <span className="rv-group-name">Kap. {item.chapter} <span className="muted">{item.title}</span></span>
                  <ReviewBar counts={item.counts} />
                  <CountLine counts={item.counts} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="rv-filters">
        <label className="rv-field">
          <span className="muted small-print">Jahrgang</span>
          <Select<number | "">
            size="sm"
            highlight={grade !== null}
            value={grade ?? ""}
            onChange={(value) => { setGrade(value === "" ? null : value); setChapter(""); }}
            options={[{ value: "", label: "alle" }, ...(data?.grades ?? []).map((item) => ({ value: item.grade, label: reviewParts.gradeName?.(item.grade) ?? gradeLabel(item.grade) }))]}
          />
        </label>
        {grade !== null && (
          <label className="rv-field">
            <span className="muted small-print">Kapitel</span>
            <Select
              size="sm"
              highlight={chapter !== ""}
              value={chapter}
              onChange={setChapter}
              options={[{ value: "", label: "alle" }, ...(data?.chapters ?? []).map((item) => ({ value: item.chapter, label: `${item.chapter} ${item.title}`.trim() }))]}
            />
          </label>
        )}
        <label className="rv-field rv-search">
          <span className="muted small-print">Übung</span>
          <input type="search" value={search} placeholder="Titel oder ID" maxLength={100} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <button type="button" className="button primary rv-go" disabled={going} onClick={() => void goNext()}>
          <ClipboardCheck size={18} aria-hidden="true" /> Weiter prüfen
        </button>
      </div>
      <div className="seg small rv-states" role="group" aria-label="Stand">
        {STATES.map((item) => (
          <button key={item || "alle"} type="button" className={state === item ? "on" : ""} aria-pressed={state === item} onClick={() => setState(item)}>
            {item ? REVIEW_STATE_LABEL[item] : "Alle"}
          </button>
        ))}
      </div>

      {allDone && <div className="notice notice-info"><p>Hier ist alles geprüft.</p></div>}
      {error && <ErrorBox message={error} onRetry={() => setRetry((n) => n + 1)} />}
      {!data && !error && <Loading />}
      {data && data.units.length === 0 && <Empty icon={<SearchX size={28} />} title="Nichts für diese Auswahl." />}
      {data && data.units.length > 0 && (
        <>
          <p className="muted small-print rv-listhead">{fmt(data.total)} {data.total === 1 ? "Übung" : "Übungen"} in Stufen · Kreise: Aufgabe · Lösung · Tipps</p>
          <ul className={"rv-list" + (loading ? " busy" : "")} aria-busy={loading}>
            {data.units.map((unit) => (
              <li key={unit.blockId + ":" + unit.level}>
                <a className={"rv-row s-" + unit.state} href={href.teacherReview(unit.blockId, unit.level)}>
                  <span className="rv-row-main">
                    <strong className="rv-row-title">{unit.title}</strong>
                    <span className="muted small-print">{gradeName(unit.grade)} · {unit.section || `Kap. ${unit.chapter}`} · {LEVEL_LABELS[unit.level]}</span>
                  </span>
                  <AspectMarks marks={unit.marks} />
                  <StateChip state={unit.state} />
                  <ChevronRight size={18} aria-hidden="true" className="rv-row-go" />
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      {data && pages > 1 && (
        <nav className="rv-pages" aria-label="Seiten">
          <button type="button" className="button secondary small" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Vorige Seite"><ChevronLeft size={18} aria-hidden="true" /></button>
          <span className="muted">Seite {page} von {pages}</span>
          <button type="button" className="button secondary small" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Nächste Seite"><ChevronRight size={18} aria-hidden="true" /></button>
        </nav>
      )}
    </div>
  );
}
