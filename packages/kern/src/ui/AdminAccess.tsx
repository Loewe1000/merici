// Admin in fremden Klassen: Liste „Alle Klassen (Admin)“ und Hinweis in der Klasse.
// Der Admin darf jede Klasse wie eine Lehrkraft lesen und bearbeiten (ohne Protokoll).
import { useEffect, useMemo, useState } from "react";
import { ChevronRight, ShieldCheck, Users } from "lucide-react";
import type { ClassInfo } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { ErrorBox, formatClassName, Loading } from "./common";
import { href } from "@app/src/ui/router";
import { Select } from "./Select";

/** Klassenliste, Abschnitt „Alle Klassen (Admin)“: ausklappbar, mit Suche und Jahrgangsfilter */
export function AdminClassesSection({ ownIds }: { ownIds: ReadonlySet<string> }) {
  const [open, setOpen] = useState(false);
  const [classes, setClasses] = useState<ClassInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [grade, setGrade] = useState("");

  useEffect(() => {
    if (!open || classes) return;
    api.adminClasses().then(setClasses).catch((err) => setError(errorMessage(err)));
  }, [open, classes]);

  const grades = useMemo(() => [...new Set((classes ?? []).map((item) => item.grade).filter((value): value is number => value !== null))].sort((a, b) => a - b), [classes]);
  const shown = useMemo(() => (classes ?? []).filter((item) =>
    !ownIds.has(item.id)
    && (!grade || String(item.grade) === grade)
    && (!query.trim() || `${item.name} ${item.ownerName ?? ""}`.toLowerCase().includes(query.trim().toLowerCase())),
  ), [classes, ownIds, grade, query]);

  return (
    <>
      <details className="section fold admin-classes" onToggle={(event) => setOpen((event.currentTarget as HTMLDetailsElement).open)}>
        <summary><ChevronRight size={18} aria-hidden="true" className="fold-chevron" /> Alle Klassen (Admin) {classes && <span className="fold-count">{classes.length - classes.filter((item) => ownIds.has(item.id)).length}</span>}</summary>
        <p className="hint-text muted small-print"><ShieldCheck size={14} aria-hidden="true" /> Als Admin darfst du jede Klasse wie eine Lehrkraft ansehen und bearbeiten.</p>
        {error && <ErrorBox message={error} />}
        {!classes && !error && <Loading />}
        {classes && (
          <>
            <div className="reports-filters">
              <label className="reports-category"><span className="muted small-print">Suche</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Klasse oder Lehrkraft" /></label>
              <label className="reports-category">
                <span className="muted small-print">Jahrgang</span>
                <Select size="sm" highlight={grade !== ""} value={grade} onChange={setGrade} options={[{ value: "", label: "alle" }, ...grades.map((value) => ({ value: String(value), label: String(value) }))]} />
              </label>
            </div>
            {shown.length === 0 ? <p className="muted">Keine weiteren Klassen für diese Auswahl.</p> : (
              <ul className="list">
                {shown.map((item) => (
                  <li key={item.id} className="row compact">
                    <Users size={18} aria-hidden="true" className="row-icon muted" />
                    <a className="row-main" href={href.teacherClass(item.id)}>
                      <strong className="row-title">{formatClassName(item.name)}</strong>
                      <span className="row-meta">{item.grade ? `Jahrgang ${item.grade} · ` : ""}{item.ownerName ? `Lehrkraft: ${item.ownerName}` : "noch nicht übernommen"} · {item.studentCount} Schüler:innen{item.hidden ? " · bei dir ausgeblendet" : ""}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </details>
    </>
  );
}

/** Hinweis in der Klasse für den Admin in einer fremden Klasse */
export function AdminBanner() {
  return (
    <p className="notice admin-banner" role="status">
      <ShieldCheck size={18} aria-hidden="true" /> Du bist in einer fremden Klasse (Admin).
    </p>
  );
}
