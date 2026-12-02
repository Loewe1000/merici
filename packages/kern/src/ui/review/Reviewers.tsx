// Verwaltung → Prüfung → „Prüferinnen und Prüfer“ (nur Admins): zeigt, wer das Recht „Aufgaben prüfen“ hat.
// Vergeben und entziehen nur unter Verwaltung › Rollen (Roles.tsx). Admins haben das Recht immer.
import { useCallback, useEffect, useState } from "react";
import { UserCheck } from "lucide-react";
import type { RightEntry } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { href } from "@app/src/ui/router";
import "./review.css";

const dateText = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" }) : "");

export function Reviewers({ selfId }: { selfId: string }) {
  const [entries, setEntries] = useState<RightEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try { setEntries(await api.rightEntries("review")); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const shown = (entries ?? []).filter((entry) => entry.granted);

  return (
    <details className="rv-reviewers">
      <summary><UserCheck size={18} aria-hidden="true" /> Prüferinnen und Prüfer{entries ? <span className="muted"> · {shown.length}</span> : null}</summary>
      <div className="rv-reviewers-body">
        <p className="muted small-print">Lehrkräfte mit dem Recht „Aufgaben prüfen“ können hier Häkchen setzen. <a href={href.teacherAdmin("rollen")}>Ändern unter Rollen</a></p>
        {error && <ErrorBox message={error} onRetry={() => void load()} />}
        {!entries && !error && <Loading />}
        {entries && shown.length === 0 && <p className="muted">Noch niemand hat das Recht.</p>}
        {shown.length > 0 && (
          <ul className="mcp-list">
            {shown.map((entry) => (
              <li key={entry.teacherId} className="mcp-item has-role">
                <div className="mcp-item-main">
                  <strong>{entry.name}{entry.teacherId === selfId ? " (du)" : ""}</strong>
                  <span className="muted small-print">
                    {entry.implicit ? "Admin, darf immer prüfen" : `Recht seit ${dateText(entry.grantedAt)}${entry.grantedByName ? " (von " + entry.grantedByName + ")" : ""}`}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
