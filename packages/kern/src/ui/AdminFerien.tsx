// Verwaltung → „Ferien“ (nur Admins): Schulferien Niedersachsens aus der Datenbank, je Jahr. „Von OpenHolidays aktualisieren“
// holt die Ferien von openholidaysapi.org und zeigt erst eine Vorschau (neu / geändert / entfällt); „Übernehmen“ speichert.
// Es gibt keinen automatischen Abruf (server/ferien.ts).
import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, RefreshCw } from "lucide-react";
import type { FerienList, FerienPreview, FerienRow } from "@app/src/shared/api-types";
import { setFerien } from "../shared/schoolcalendar";
import { api, errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "./common";

const day = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "numeric" });
const range = (from: string, to: string) => (from === to ? day(from) : `${day(from)} bis ${day(to)}`);

export function AdminFerien() {
  const [data, setData] = useState<FerienList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"preview" | "apply" | null>(null);
  const [preview, setPreview] = useState<FerienPreview | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try { setData(await api.ferien()); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const byYear = useMemo(() => {
    const years = new Map<number, FerienRow[]>();
    for (const row of data?.holidays ?? []) {
      const year = Number(row.from.slice(0, 4));
      years.set(year, [...(years.get(year) ?? []), row]);
    }
    return [...years.entries()].sort((a, b) => a[0] - b[0]);
  }, [data]);

  async function fetchPreview() {
    setBusy("preview"); setError(null); setDone(null); setPreview(null);
    try { setPreview(await api.ferienPreview()); } catch (err) { setError(errorMessage(err)); } finally { setBusy(null); }
  }
  async function apply() {
    setBusy("apply"); setError(null);
    try {
      const result = await api.ferienApply();
      setData(result);
      setFerien(result.holidays.map((row) => [row.from, row.to, row.name] as const));
      setPreview(null);
      const { added, changed, removed } = result.applied;
      setDone(`Übernommen: ${added} neu, ${changed} geändert, ${removed} entfallen.`);
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(null); }
  }

  if (!data) return error ? <ErrorBox message={error} onRetry={() => void load()} /> : <Loading />;
  const changes = preview?.changes;
  const nothing = !!preview && !changes!.added.length && !changes!.changed.length && !changes!.removed.length;
  return (
    <div className="admin-ferien" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <p className="muted small-print">
        Niedersächsische Schulferien. Sie bestimmen, welche Tage Schultage sind. {data.knownUntil ? <strong>Bekannt bis {day(data.knownUntil)}.</strong> : "Keine Ferien gespeichert."}
      </p>
      <p>
        <button type="button" className="button primary" disabled={busy !== null} onClick={() => void fetchPreview()}>
          <RefreshCw size={18} aria-hidden="true" /> {busy === "preview" ? "Wird abgerufen …" : "Von OpenHolidays aktualisieren"}
        </button>
      </p>
      {error && <ErrorBox message={error} />}
      {done && <p className="notice notice-ok" role="status"><Check size={18} aria-hidden="true" /> {done}</p>}
      {preview && changes && (
        <section className="section" aria-label="Vorschau">
          <h2 className="section-title">Vorschau ({day(preview.range.from)} bis {day(preview.range.to)})</h2>
          <p className="muted small-print">{preview.fetched} Ferien von openholidaysapi.org, {preview.unchanged} davon unverändert.</p>
          {nothing ? <p>Alles ist schon auf dem neuesten Stand.</p> : (
            <ul className="list">
              {changes.added.map((item) => <li key={"a" + item.from} className="row compact"><span className="row-icon"><CalendarDays size={18} aria-hidden="true" /></span><span className="row-main"><span className="row-title">Neu: {item.name}</span><span className="row-meta">{range(item.from, item.to)}</span></span></li>)}
              {changes.changed.map((entry) => (
                <li key={"c" + entry.old.id} className="row compact"><span className="row-icon"><CalendarDays size={18} aria-hidden="true" /></span><span className="row-main">
                  <span className="row-title">Geändert: {entry.new.name}</span>
                  <span className="row-meta">{entry.old.from === entry.new.from && entry.old.to === entry.new.to ? `${range(entry.new.from, entry.new.to)}, bisher „${entry.old.name}“` : `bisher ${entry.old.name}, ${range(entry.old.from, entry.old.to)} → neu ${range(entry.new.from, entry.new.to)}`}</span>
                </span></li>
              ))}
              {changes.removed.map((row) => <li key={"r" + row.id} className="row compact"><span className="row-icon"><CalendarDays size={18} aria-hidden="true" /></span><span className="row-main"><span className="row-title">Entfällt: {row.name}</span><span className="row-meta">{range(row.from, row.to)}</span></span></li>)}
            </ul>
          )}
          <p>
            {!nothing && <button type="button" className="button primary" disabled={busy !== null} onClick={() => void apply()}>{busy === "apply" ? "Wird gespeichert …" : "Übernehmen"}</button>}{" "}
            <button type="button" className="button secondary" disabled={busy !== null} onClick={() => setPreview(null)}>{nothing ? "Schließen" : "Verwerfen"}</button>
          </p>
        </section>
      )}
      {byYear.map(([year, rows]) => (
        <section key={year} className="section" aria-label={String(year)}>
          <h2 className="section-title">{year}</h2>
          <ul className="list">
            {rows.map((row) => (
              <li key={row.id} className="row compact">
                <span className="row-icon"><CalendarDays size={18} aria-hidden="true" /></span><span className="row-main"><span className="row-title">{row.name}</span><span className="row-meta">{range(row.from, row.to)}</span></span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
