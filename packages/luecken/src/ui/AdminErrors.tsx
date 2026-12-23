// Verwaltung → Reiter „Fehler“ (nur Admins): falsche Eingaben aller Runden, anonym gruppiert nach Übung, Stufe, Schritt,
// Lücke und Eingabe (server/fehler.ts). Ziel: Fehler finden, auf die die App noch keine gezielte Rückmeldung hat.
// Aufklappen zeigt eine Beispielaufgabe so, wie das Kind sie gesehen hat (StepReview aus dem Rundenprotokoll).
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ExternalLink, SearchX } from "lucide-react";
import { LEVEL_LABELS, type Level } from "../content/types";
import type { InputErrorFilter, InputErrorGroup, InputErrorList, StepLog } from "@app/src/shared/api-types";
import { gradeLabel } from "@schule/kern/src/shared/grades";
import { variantLabel } from "@app/src/shared/method-codes";
import { api, errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { ContentView } from "./content/ContentView";
import { AufgabeBlockContext } from "./content/aufgabeKontext";
import { TermText } from "./content/gaps";
import { TermMath } from "./content/mathLive";
import { RichText } from "./content/richText";
import { ErrorBoundary } from "@schule/kern/src/ui/ErrorBoundary";
import { Empty } from "@schule/kern/src/ui/layout";
import { StepReview } from "@app/src/ui/RunLog";
import { href } from "@app/src/ui/router";
import { Select } from "@schule/kern/src/ui/Select";

const GRADES = [5, 6, 7, 8, 9, 10, 11, 12] as const;
const PERIODS = [
  { id: "alle", label: "Gesamt", days: null },
  { id: "7", label: "Letzte 7 Tage", days: 7 },
  { id: "30", label: "Letzte 30 Tage", days: 30 },
  { id: "90", label: "Letzte 90 Tage", days: 90 },
] as const;
type PeriodId = (typeof PERIODS)[number]["id"];

const dayOf = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" });
const localDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const fmt = (n: number) => n.toLocaleString("de-DE");

/** Reiter „Fehler“ */
export function AdminErrors() {
  const [grade, setGrade] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [level, setLevel] = useState<Level | null>(null);
  const [period, setPeriod] = useState<PeriodId>("alle");
  const [code, setCode] = useState("");
  const [uncaught, setUncaught] = useState(true);
  const [minCount, setMinCount] = useState(1);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<InputErrorList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState(0);

  // Suche erst nach kurzer Pause
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);
  // neue Filter → Seite 1
  useEffect(() => { setPage(1); }, [grade, q, level, period, code, uncaught, minCount]);

  const filter = useMemo<InputErrorFilter>(() => {
    const days = PERIODS.find((item) => item.id === period)?.days ?? null;
    const from = days ? localDay(new Date(Date.now() - (days - 1) * 86400000)) : undefined;
    return { grade: grade ?? undefined, q: q || undefined, level: level ?? undefined, from, code: code || undefined, uncaught, minCount: minCount > 1 ? minCount : undefined, page };
  }, [grade, q, level, period, code, uncaught, minCount, page]);

  const seq = useRef(0);
  useEffect(() => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    api.inputErrors(filter)
      .then((result) => { if (mine === seq.current) setData(result); })
      .catch((err) => { if (mine === seq.current) setError(errorMessage(err)); })
      .finally(() => { if (mine === seq.current) setLoading(false); });
  }, [filter, retry]);
  // ältere Runden werden noch ausgewertet: gleich noch einmal laden
  useEffect(() => {
    if (!data?.pending) return;
    const timer = window.setTimeout(() => setRetry((n) => n + 1), 1500);
    return () => window.clearTimeout(timer);
  }, [data]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const share = data && data.events ? Math.round((data.uncaughtEvents / data.events) * 100) : 0;

  return (
    <div className="errs">
      <div className="errs-filters">
        <label className="errs-field">
          <span className="muted small-print">Jahrgang</span>
          <Select<number | "">
            size="sm"
            highlight={grade !== null}
            value={grade ?? ""}
            onChange={(value) => setGrade(value === "" ? null : value)}
            options={[{ value: "", label: "alle" }, ...GRADES.map((item) => ({ value: item, label: gradeLabel(item) }))]}
          />
        </label>
        <label className="errs-field errs-search">
          <span className="muted small-print">Übung</span>
          <input type="search" value={search} placeholder="Titel oder ID" maxLength={100} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <label className="errs-field">
          <span className="muted small-print">Zeitraum</span>
          <Select<PeriodId> size="sm" highlight={period !== "alle"} value={period} onChange={setPeriod} options={PERIODS.map((item) => ({ value: item.id, label: item.label }))} />
        </label>
        <label className="errs-field">
          <span className="muted small-print">Fehlerart</span>
          <Select
            size="sm"
            highlight={code !== ""}
            value={code}
            onChange={setCode}
            options={[
              { value: "", label: "alle" },
              ...(code && !data?.codes.some((item) => item.code === code) ? [{ value: code, label: code }] : []),
              ...(data?.codes ?? []).map((item) => ({ value: item.code, label: item.code, short: `${item.code} (${fmt(item.count)})`, hint: fmt(item.count) })),
            ]}
          />
        </label>
        <label className="errs-field">
          <span className="muted small-print">Mindestens</span>
          <Select<number> size="sm" highlight={minCount > 1} value={minCount} onChange={setMinCount} options={[1, 2, 3, 5, 10, 20].map((item) => ({ value: item, label: `${item}-mal` }))} />
        </label>
        <div className="errs-field errs-level">
          <span className="muted small-print">Stufe</span>
          <div className="seg" role="group" aria-label="Stufe">
            {([null, 1, 2, 3] as const).map((item) => (
              <button key={String(item)} type="button" className={level === item ? "on" : ""} aria-pressed={level === item} onClick={() => setLevel(item)}>
                {item === null ? "Alle" : LEVEL_LABELS[item]}
              </button>
            ))}
          </div>
        </div>
        <label className="errs-toggle">
          <input type="checkbox" checked={uncaught} onChange={(event) => setUncaught(event.target.checked)} />
          <span>Nur nicht abgefangene</span>
        </label>
      </div>

      {data && (
        <div className="errs-summary">
          <p>
            <strong>{fmt(data.events)}</strong> falsche Eingaben, davon <strong className="errs-coral">{fmt(data.uncaughtEvents)}</strong> nicht abgefangen
            {data.events > 0 && <span className="muted"> ({share} %)</span>}
          </p>
          <div className="errs-bar" aria-hidden="true"><span style={{ width: `${share}%` }} /></div>
          {data.pending && <p className="muted small-print">Ältere Runden werden noch ausgewertet …</p>}
        </div>
      )}

      {error && <ErrorBox message={error} onRetry={() => setRetry((n) => n + 1)} />}
      {!data && !error && <Loading />}
      {data && data.groups.length === 0 && (
        <Empty icon={<SearchX size={28} />} title="Nichts für diese Auswahl." text={uncaught ? "Alle falschen Eingaben hier haben eine gezielte Rückmeldung." : undefined} />
      )}
      {data && data.groups.length > 0 && (
        <ul className={"errs-list" + (loading ? " busy" : "")} aria-busy={loading}>
          {data.groups.map((group) => <ErrorItem key={group.id} group={group} />)}
        </ul>
      )}
      {data && pages > 1 && (
        <nav className="errs-pages" aria-label="Seiten">
          <button type="button" className="button secondary small" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Vorige Seite"><ChevronLeft size={18} aria-hidden="true" /></button>
          <span className="muted">Seite {page} von {pages}</span>
          <button type="button" className="button secondary small" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Nächste Seite"><ChevronRight size={18} aria-hidden="true" /></button>
        </nav>
      )}
    </div>
  );
}

/** falsche Eingabe wie in der App (Terme mit kursiven Variablen) */
function InputView({ group }: { group: InputErrorGroup }) {
  const input = group.example?.inputs[group.gap];
  if ((input?.kind === "term" || input?.kind === "equation") && group.inputText) return <span className="errs-input term"><TermMath text={input.text} fallback={<TermText text={input.text} />} /></span>;
  if (!group.inputText) return <span className="errs-input muted">nicht darstellbar</span>;
  return <span className="errs-input">{group.inputText}</span>;
}

function ErrorItem({ group }: { group: InputErrorGroup }) {
  const [open, setOpen] = useState(false);
  const where = [
    `Stufe ${LEVEL_LABELS[group.level]}`,
    group.steps > 1 ? `Schritt ${group.step + 1} von ${group.steps}` : null,
    `Eingabe ${group.gap + 1}`,
  ].filter(Boolean).join(" · ");
  return (
    <li className={"errs-item" + (group.caught ? "" : " uncaught")}>
      <button type="button" className="errs-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="errs-count" aria-label={`${group.count}-mal`}>{fmt(group.count)}×</span>
        <span className="errs-main">
          <span className="errs-title">
            <strong>{group.blockTitle}</strong>
            {group.grade > 0 && <span className="muted small-print"> · Kl. {gradeLabel(group.grade)}</span>}
          </span>
          <span className="muted small-print">{where}</span>
          <span className="errs-line">
            <InputView group={group} />
            {group.caught
              ? <span className="errs-msg"><RichText text={group.message} /></span>
              : <span className="errs-badge">nicht abgefangen</span>}
          </span>
        </span>
        <ChevronDown className="errs-chevron" size={20} aria-hidden="true" />
      </button>
      {open && (
        <div className="errs-body">
          <p className="muted small-print">
            {group.count === 1 ? dayOf(group.lastAt) : `${dayOf(group.firstAt)} bis ${dayOf(group.lastAt)}`}
            {group.code && <> · Fehlerart <code>{group.code}</code>{group.tag && group.tag !== group.code ? ` (${group.tag})` : ""}</>}
            {variantLabel(group.variant) && <> · Rechenweg {variantLabel(group.variant)}</>}
            {" · "}<a href={href.block(group.blockId)}>Übung öffnen <ExternalLink size={14} aria-hidden="true" /></a>
          </p>
          {!group.caught && <p className="errs-said small-print">Die Schüler:in sah nur: „{group.message}“</p>}
          <ErrorBoundary where="fehler" fallback={() => <p className="muted">Die Beispielaufgabe lässt sich nicht mehr anzeigen.</p>}>
            <Example group={group} />
          </ErrorBoundary>
        </div>
      )}
    </li>
  );
}

/** Beispielaufgabe mit der falschen Eingabe (wie im Rundenprotokoll der Lehrkraft) */
function Example({ group }: { group: InputErrorGroup }) {
  const example = group.example;
  const step = example?.task.steps[group.step];
  if (!example || !step) return <p className="muted">Keine Beispielaufgabe gespeichert.</p>;
  const log: StepLog = { checks: [{ inputs: example.inputs, status: example.status, at: group.lastAt }], hintOpened: false, solutionShown: false };
  return (
    <AufgabeBlockContext.Provider value={example.task.blockId}>
      <div className="errs-example">
        {example.task.intro && example.task.intro.length > 0 && <div className="review-intro"><ContentView content={example.task.intro} /></div>}
        <StepReview step={step} log={log} number={example.task.steps.length > 1 ? group.step + 1 : null} total={example.task.steps.length} />
      </div>
    </AufgabeBlockContext.Provider>
  );
}
