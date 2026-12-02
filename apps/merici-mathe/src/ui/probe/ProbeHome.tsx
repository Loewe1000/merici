// Probearbeit der Kinder: Karte auf der Startseite (Bildschirm 1) und Seite „Probearbeit“ (Bildschirm 2).
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ChevronRight, ClipboardList, MoreHorizontal } from "lucide-react";
import { OWN_TEST_MAX, type OwnTestSummary } from "@schule/kern/src/shared/own-tests";
import { Loading, ErrorBox } from "@schule/kern/src/ui/common";
import { Pop } from "@schule/kern/src/ui/layout";
import { StudentPage, type OverviewTile, type OverviewTileItem } from "@schule/kern/src/ui/student/overview";
import { errorMessage } from "../../api";
import { ownTestsApi } from "../../api-own-tests";
import { href, navigate } from "../router";
import { lastResultsText } from "./ownTestData";
import { newRound, useProbeAllow } from "./ownTestStart";
import "./probe.css";

/** Liste der eigenen Probearbeiten (still nachladen, wenn die Seite wieder sichtbar wird) */
export function useOwnTests(enabled = true) {
  const [tests, setTests] = useState<OwnTestSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(() => {
    if (!enabled) return;
    ownTestsApi.list().then((result) => { setTests(result.tests); setError(null); }).catch((err) => setError(errorMessage(err)));
  }, [enabled]);
  useEffect(() => {
    reload();
    const visible = () => { if (document.visibilityState === "visible") reload(); };
    document.addEventListener("visibilitychange", visible);
    return () => document.removeEventListener("visibilitychange", visible);
  }, [reload]);
  return { tests, setTests, error, reload };
}

const byUpdated = (a: OwnTestSummary, b: OwnTestSummary) => b.updatedAt.localeCompare(a.updatedAt);

/** Kachel „Probearbeit“ der Startseite (neben „Frei üben“): angefangene Arbeit oder „Neue Probearbeit“; Überschrift zur Liste */
export function probeTile(tests: OwnTestSummary[] | null, icon: ReactNode): OverviewTile {
  const running = [...(tests ?? [])].filter((test) => test.running).sort(byUpdated)[0];
  const items: OverviewTileItem[] = running?.running
    ? [{ key: "weiter", title: running.title, sub: `${running.running.answered} von ${running.running.total} beantwortet · weitermachen`, href: href.probeRun(running.id) }]
    : [];
  items.push({ key: "neu", title: "Neue Probearbeit", sub: running ? undefined : "Eine Arbeit wie in der Schule, nur zum Üben", href: href.probeNew() });
  return { id: "probe", title: "Probearbeit", icon, tone: "green", href: href.probe(), count: tests?.length || undefined, items };
}

function Row({ test, busy, onRound, onRenamed, onRemoved }: { test: OwnTestSummary; busy: boolean; onRound: () => void; onRenamed: (title: string) => void; onRemoved: () => void }) {
  const [mode, setMode] = useState<"view" | "rename" | "delete">("view");
  const [title, setTitle] = useState(test.title);
  const [problem, setProblem] = useState<string | null>(null);
  const last = lastResultsText(test.results);
  const target = test.running ? href.probeRun(test.id) : test.results.length ? href.probeResult(test.id) : href.probeRun(test.id);
  const sub = test.running ? `angefangen, ${test.running.answered} von ${test.running.total} beantwortet` : last ?? "Noch nicht abgegeben";
  const run = async (action: () => Promise<unknown>, done: () => void) => {
    setProblem(null);
    try { await action(); done(); setMode("view"); } catch (error) { setProblem(errorMessage(error)); }
  };
  return (
    <div className="probe-row">
      <a className="probe-row-main" href={target}>
        <span className="probe-row-title">{test.title} <ChevronRight size={16} aria-hidden="true" className="probe-row-chev" /></span>
        <span className="probe-row-sub">{sub}</span>
      </a>
      {!test.running && <button type="button" className="button secondary" onClick={onRound} disabled={busy}>Neue Runde</button>}
      <Pop label={`Mehr zu ${test.title}`} className="icon-button" button={<MoreHorizontal size={20} aria-hidden="true" />}>
        {(close) => (
          <div className="probe-menu">
            <button type="button" onClick={() => { setTitle(test.title); setMode("rename"); close(); }}>Umbenennen</button>
            <button type="button" onClick={() => { setMode("delete"); close(); }}>Löschen</button>
          </div>
        )}
      </Pop>
      {mode === "rename" && (
        <form className="probe-row-edit" onSubmit={(event) => { event.preventDefault(); const next = title.trim(); if (next) void run(() => ownTestsApi.rename(test.id, next), () => onRenamed(next)); }}>
          <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={60} aria-label="Neuer Name" data-autofocus />
          <button type="submit" className="button primary" disabled={!title.trim()}>Speichern</button>
          <button type="button" className="button secondary" onClick={() => setMode("view")}>Abbrechen</button>
        </form>
      )}
      {mode === "delete" && (
        <div className="probe-row-confirm" role="alert">
          <p>„{test.title}“ löschen? Das lässt sich nicht rückgängig machen.</p>
          <button type="button" className="button danger" onClick={() => void run(() => ownTestsApi.remove(test.id), onRemoved)}>Löschen</button>
          <button type="button" className="button secondary" onClick={() => setMode("view")}>Abbrechen</button>
        </div>
      )}
      {problem && <p className="probe-note" role="alert">{problem}</p>}
    </div>
  );
}

/** Seite „Probearbeit“: Weitermachen, Meine Probearbeiten */
export function ProbePage() {
  const { tests, setTests, error, reload } = useOwnTests();
  const allow = useProbeAllow();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const full = (tests?.length ?? 0) >= OWN_TEST_MAX;
  const running = [...(tests ?? [])].filter((test) => test.running).sort(byUpdated);

  const startRound = async (id: string) => {
    setBusy(true); setProblem(null); setInfo(null);
    try {
      const test = await ownTestsApi.get(id);
      const result = await newRound(test, false, allow);
      navigate(href.probeRun(result.test.id));
    } catch (err) { setProblem(errorMessage(err)); setBusy(false); }
  };

  return (
    <StudentPage title="Probearbeit">
      <div className="probe-page">
        <p className="probe-lead">Eine Arbeit wie in der Schule, nur zum Üben.</p>
        {full
          ? <p className="probe-note info">Du hast {OWN_TEST_MAX} Probearbeiten. Lösche eine alte, dann ist Platz für eine neue.</p>
          : <p><a className="button primary" href={href.probeNew()}><ClipboardList size={18} aria-hidden="true" /> Neue Probearbeit</a></p>}
        {error && !tests && <ErrorBox message={error} onRetry={reload} />}
        {!tests && !error && <Loading />}
        {problem && <p className="probe-note" role="alert">{problem}</p>}
        {info && <p className="probe-note info" role="status">{info}</p>}
        {tests && (
          <div className="probe-stack">
            {running.length > 0 && (
              <section className="probe-card">
                <h2>Weitermachen</h2>
                {running.map((test) => test.running && (
                  <div className="probe-row" key={test.id}>
                    <span className="probe-row-main"><span className="probe-row-title">{test.title}</span><span className="probe-row-sub">{test.running.answered} von {test.running.total} beantwortet</span></span>
                    <a className="button primary" href={href.probeRun(test.id)}>Weitermachen</a>
                  </div>
                ))}
              </section>
            )}
            <section className="probe-card">
              <h2>Meine Probearbeiten</h2>
              {tests.length === 0 && <p className="muted">Noch keine. Stell dir deine erste Probearbeit zusammen.</p>}
              {[...tests].sort(byUpdated).map((test) => (
                <Row
                  key={test.id}
                  test={test}
                  busy={busy}
                  onRound={() => void startRound(test.id)}
                  onRenamed={(title) => setTests((list) => (list ?? []).map((item) => (item.id === test.id ? { ...item, title } : item)))}
                  onRemoved={() => { setTests((list) => (list ?? []).filter((item) => item.id !== test.id)); setInfo("Gelöscht."); }}
                />
              ))}
            </section>
          </div>
        )}
      </div>
    </StudentPage>
  );
}
