// Loben-Karten, Lehrkraft: Reiter „Lob“ der Klasse – alle geschickten Karten mit Status (geöffnet / Danke / noch nicht
// geöffnet; grau erst nach 7 Tagen), Filter „diese Woche“, „noch nicht geöffnet“ und nach Kind, Zurückziehen. Keine Rangliste.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Award, Check, Circle, Heart } from "lucide-react";
import { errorMessage } from "@app/src/api";
import { PRAISE_UNOPENED_DAYS, type PraiseOverviewRow, type PraiseQueue } from "@app/src/shared/praise";
import { ErrorBox, Loading } from "./common";
import { dayText, praiseApi } from "./Praise";
import { Select } from "./Select";
import { FilterChips } from "./controls";
import { useClassShortNames } from "./kidNames";
import { PraiseBatchDialog } from "./PraiseBatchDialog";
import { PraiseTemplatesDialog } from "./PraiseTemplates";
import "./praise.css";

type Filter = "alle" | "woche" | "ungeoeffnet";

const mondayMs = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };

function Status({ row }: { row: PraiseOverviewRow }) {
  if (row.thankedAt) return <span className="praise-status thanked" title="Die Schüler:in hat „Danke“ getippt"><Heart size={15} aria-hidden="true" /> hat sich gefreut</span>;
  if (row.openedAt) return <span className="praise-status opened"><Check size={15} aria-hidden="true" /> geöffnet</span>;
  const late = Date.now() - new Date(row.createdAt).getTime() > PRAISE_UNOPENED_DAYS * 86_400_000;
  return <span className={"praise-status unopened" + (late ? " late" : "")}><Circle size={14} aria-hidden="true" /> noch nicht geöffnet</span>;
}

export function PraiseOverview({ classId, canEdit, studentId }: { classId: string; canEdit: boolean; studentId?: string }) {
  const [rows, setRows] = useState<PraiseOverviewRow[] | null>(null);
  const [queue, setQueue] = useState<PraiseQueue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("alle");
  const [kid, setKid] = useState(studentId ?? "");
  const [batch, setBatch] = useState(false);
  const [templates, setTemplates] = useState(false);
  const [sure, setSure] = useState<string | null>(null);
  const short = useClassShortNames(classId);
  const load = useCallback(() => {
    setError(null);
    praiseApi.overview(classId).then(setRows).catch((err) => setError(errorMessage(err)));
    praiseApi.queue(classId).then(setQueue).catch(() => setQueue(null));
  }, [classId]);
  useEffect(load, [load]);
  useEffect(() => setKid(studentId ?? ""), [studentId]);
  const kids = useMemo(() => [...new Map((rows ?? []).map((r) => [r.studentId, r.studentName])).entries()].sort((a, b) => a[1].localeCompare(b[1], "de")), [rows]);
  const matches = (r: PraiseOverviewRow, f: typeof filter) => f === "alle" || (f === "woche" ? new Date(r.createdAt).getTime() >= mondayMs() : !r.openedAt);
  const byKid = (rows ?? []).filter((r) => !kid || r.studentId === kid);
  const shown = byKid.filter((r) => matches(r, filter));
  // nach Tag gruppiert (neueste zuerst, wie vom Server geliefert)
  const groups = shown.reduce<[string, PraiseOverviewRow[]][]>((acc, r) => { const day = dayText(r.createdAt); const last = acc[acc.length - 1]; if (last?.[0] === day) last[1].push(r); else acc.push([day, [r]]); return acc; }, []);
  const withdraw = async (id: string) => {
    try { await praiseApi.withdraw(classId, id); setSure(null); load(); } catch (err) { setError(errorMessage(err)); }
  };
  return (
    <section className="section praise-overview" aria-label="Lob">
      {/* Überschrift steht schon im Reiter darüber */}
      <div className="praise-overview-head">
        <span className="praise-overview-acts">
          <button type="button" className="button ghost" onClick={() => setTemplates(true)}>Vorlagen …</button>
          {canEdit && <button type="button" className="button primary" onClick={() => setBatch(true)}><Award size={18} aria-hidden="true" /> Lob schicken …</button>}
        </span>
      </div>
      {queue?.weekEmpty && <p className="calm-note">Diese Woche noch niemanden gelobt.{(() => { const n = queue.kids.filter((k) => k.due).length; return n ? ` Lob passt bei ${n} ${n === 1 ? "Schüler:in" : "Schüler:innen"}.` : ""; })()}</p>}
      {error && <ErrorBox message={error} onRetry={load} />}
      {!rows && !error && <Loading />}
      {rows && (
        <>
          <FilterChips
            className="praise-filters"
            aria-label="Lob filtern"
            value={filter}
            onChange={setFilter}
            options={([["alle", "Alle"], ["woche", "Diese Woche"], ["ungeoeffnet", "Noch nicht geöffnet"]] as const).map(([id, label]) => ({ value: id, label, count: byKid.filter((r) => matches(r, id)).length }))}
            after={kids.length > 1 ? (
              <Select
                size="sm"
                aria-label="Schüler:in"
                value={kid}
                onChange={setKid}
                options={[{ value: "", label: "Alle Schüler:innen" }, ...kids.map(([id, name]) => ({ value: id, label: name }))]}
              />
            ) : undefined}
          />
          {shown.length === 0 ? <p className="muted">{rows.length ? "Kein Lob in dieser Auswahl." : "Noch kein Lob geschickt."}</p> : (
            <div className="praise-days">
              {groups.map(([day, list]) => (
                <section key={day} className="praise-day">
                  <h3 className="praise-day-head">{day}</h3>
                  <ul className="praise-rows">
              {list.map((r) => (
                <li key={r.id} className="praise-row">
                  <span className="praise-row-name" title={r.studentName}>{short.byId.get(r.studentId) ?? short.byName(r.studentName)}</span>
                  <span className="praise-row-reason">
                    <span>{r.reasons.length ? r.reasons.map((x) => x.kind === "fleiss" ? "viel geübt" : x.title).join(", ") : "persönlicher Satz"}</span>
                    {r.message && <small className="praise-row-msg">„{r.message}“</small>}
                  </span>
                  <Status row={r} />
                  {canEdit && (sure === r.id
                    ? <span className="praise-row-act"><button type="button" className="button small secondary" onClick={() => void withdraw(r.id)}>Ja, zurückziehen</button><button type="button" className="button small ghost" onClick={() => setSure(null)}>Nein</button></span>
                    : <span className="praise-row-act"><button type="button" className="praise-quiet-link" onClick={() => setSure(r.id)} aria-label={`Karte an ${r.studentName} zurückziehen`}>Zurückziehen</button></span>)}
                </li>
              ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
      {templates && <PraiseTemplatesDialog onClose={() => setTemplates(false)} />}
      {batch && <PraiseBatchDialog classId={classId} onClose={() => { setBatch(false); load(); }} onSent={load} />}
    </section>
  );
}
