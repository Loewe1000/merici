// „Falsche Aufgaben üben“ bzw. „<Thema> üben“ aus der Auswertung der Probearbeit: gemischtes Üben mit Rückmeldung (MixPractice)
// über die Übungen der falschen Aufgaben bzw. des Themas. Bei nur einer Übung geht es zur normalen Übungsseite.
import { useEffect, useMemo, useState } from "react";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { errorMessage } from "../../api";
import { ownTestsApi, type ProbeTest } from "../../api-own-tests";
import type { BlockProgress, User } from "../../shared/api-types";
import type { Level } from "../../content";
import { MixPractice } from "../PlanView";
import { href, navigate } from "../router";
import { correctFlags, topicOf } from "./ownTestData";

export function ProbePractice({ user, testId, section, onSaved }: { user: User; testId: string; section?: string; onSaved?: (progress: BlockProgress) => void }) {
  const [test, setTest] = useState<ProbeTest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = () => { setError(null); ownTestsApi.get(testId).then(setTest).catch((err) => setError(errorMessage(err))); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [testId]);
  const run = test ? [...test.runs].reverse().find((item) => item.phase === "done") : undefined;
  const picked = useMemo(() => {
    if (!run) return [];
    const flags = correctFlags(run.items, run.answers);
    return run.items.filter((item, index) => (section ? topicOf(item.blockId).key === section : !flags[index]));
  }, [run, section]);
  const blockIds = useMemo(() => [...new Set(picked.map((item) => item.blockId))], [picked]);
  const level = (picked.length ? Math.min(...picked.map((item) => item.level)) : 1) as Level;

  useEffect(() => {
    if (test && blockIds.length === 1) navigate(href.practice(blockIds[0], level), { replace: true });
  }, [test, blockIds, level]);

  const exit = href.probeResult(testId);
  if (error) return <main className="page narrow"><a className="back-link" href={exit}>Zurück</a><ErrorBox message={error} onRetry={load} /></main>;
  if (!test) return <div className="center-screen"><Loading /></div>;
  if (!run || blockIds.length === 0) {
    return <main className="page narrow"><p className="calm-note">Hier gibt es gerade nichts zu üben.</p><p><a className="button primary" href={exit}>Zur Auswertung</a></p></main>;
  }
  if (blockIds.length === 1) return <div className="center-screen"><Loading /></div>;
  const title = section ? `${topicOf(blockIds[0]).title} üben` : "Falsche Aufgaben üben";
  const count = Math.min(10, Math.max(section ? 5 : 3, picked.length));
  return (
    <MixPractice
      key={testId + (section ?? "")}
      user={user}
      blockIds={blockIds}
      title={title}
      place="Probearbeit"
      context={title}
      count={count}
      levelBy="child"
      startLevel={level}
      autoStart
      exitHref={exit}
      onSaved={onSaved}
    />
  );
}
