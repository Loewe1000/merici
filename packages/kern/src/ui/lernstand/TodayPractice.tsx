// „Runde für heute“ (#/fortschritt/heute): gemischte Runde aus den eigenen Runden, jede Übung auf ihrer Stufe. Der Vorschlag
// kommt vom Server (kern/server/my-rounds.ts, todayRound) und wird beim Öffnen einmal geholt: Er bleibt in der Runde gleich.
import { useEffect, useState } from "react";
import { getBlockDef, type Level } from "@app/src/content";
import { errorMessage } from "@app/src/api";
import type { BlockProgress, User } from "@app/src/shared/api-types";
import { MixPractice } from "@app/src/ui/PlanView";
import { href, navigate } from "@app/src/ui/router";
import { TODAY_ROUND_TITLE, type TodayPart } from "../../shared/my-rounds";
import { ErrorBox, Loading } from "../common";
import { lernstandApi } from "./api";

export function TodayPractice({ user, onSaved }: { user: User; onSaved?: (progress: BlockProgress) => void }) {
  const [parts, setParts] = useState<TodayPart[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = () => {
    setError(null);
    lernstandApi.myRounds().then((data) => setParts((data.today?.parts ?? []).filter((part) => getBlockDef(part.blockId))), (err) => setError(errorMessage(err)));
  };
  useEffect(load, []);
  // nur eine Übung: normale Übungsseite
  const single = parts?.length === 1 ? parts[0] : null;
  useEffect(() => { if (single) navigate(href.practice(single.blockId, single.level, 5), { replace: true }); }, [single]);

  const exit = href.myRounds();
  if (error) return <main className="page narrow"><a className="back-link" href={exit}>Zurück</a><ErrorBox message={error} onRetry={load} /></main>;
  if (!parts || single) return <div className="center-screen"><Loading /></div>;
  if (!parts.length) return <main className="page narrow"><p className="calm-note">Gerade gibt es nichts, was du auffrischen musst.</p><p><a className="button primary" href={exit}>Zurück zu deinen Stärken</a></p></main>;
  return (
    <MixPractice
      user={user}
      blockIds={parts.map((part) => part.blockId)}
      parts={parts}
      title={TODAY_ROUND_TITLE}
      context="Aus deinen eigenen Runden"
      count={parts.reduce((n, part) => n + part.count, 0)}
      levelBy="fixed"
      startLevel={Math.min(...parts.map((part) => part.level)) as Level}
      autoStart
      exitHref={exit}
      onSaved={onSaved}
    />
  );
}
