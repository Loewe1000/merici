// Verwaltung → „Ferien“ (nur Admins): Schulferien Niedersachsens aus der Datenbank, je Jahr. „Von OpenHolidays aktualisieren“
// holt die Ferien von openholidaysapi.org und zeigt erst eine Vorschau (neu / geändert / entfällt); „Übernehmen“ speichert.
// Es gibt keinen automatischen Abruf (server/ferien.ts).
// Mit `quelle` dieselbe Seite für alle Fächer in der Verwaltung an der Wurzel (Paket 17.3, /api/verwaltung/einstellungen). Gelten die Ferien schon für
// alle Fächer (Antwort global), zeigt die Fach-Verwaltung sie nur an und verweist auf die Verwaltung.
import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, RefreshCw } from "lucide-react";
import type { FerienApplied, FerienList, FerienPreview, FerienRow } from "../shared/ferien-types";
import { setFerien } from "../shared/schoolcalendar";
import { api, errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "./common";
import { inVerwaltung, verwaltungHref } from "./verwaltung/adressen";

/** Woher die Ferien kommen und wohin „Übernehmen“ geht */
export interface FerienQuelle {
  laden: () => Promise<FerienList & { global?: boolean }>;
  vorschau: () => Promise<FerienPreview>;
  uebernehmen: () => Promise<FerienApplied & { global?: boolean }>;
  /** Liste für alle Fächer (Verwaltung): Übernehmen auch ohne Änderung, solange es noch keine Liste für alle gibt */
  alleFaecher?: boolean;
}

const FACH_QUELLE: FerienQuelle = { laden: () => api.ferien(), vorschau: () => api.ferienPreview(), uebernehmen: () => api.ferienApply() };

const day = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "numeric" });
const range = (from: string, to: string) => (from === to ? day(from) : `${day(from)} bis ${day(to)}`);

const heuteIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
/** Beginn des Schuljahres eines Tages (1. August); die Sommerferien zählen zum Schuljahr, in dem sie anfangen */
const schuljahrVon = (iso: string): number => Number(iso.slice(0, 4)) - (Number(iso.slice(5, 7)) >= 8 ? 0 : 1);
/** Ferien nach Schuljahren; mit `ab` (heute) nur laufende und kommende bis zum Ende des nächsten Schuljahres (rein, für Tests) */
export function nachSchuljahren<T extends { from: string; to: string }>(rows: readonly T[], ab: string | null): [number, T[]][] {
  const jahre = new Map<number, T[]>();
  for (const row of rows) {
    const jahr = schuljahrVon(row.from);
    if (ab && (row.to < ab || jahr > schuljahrVon(ab) + 1)) continue;
    jahre.set(jahr, [...(jahre.get(jahr) ?? []), row]);
  }
  return [...jahre.entries()].sort((a, b) => a[0] - b[0]);
}

/**
 * Ferien eines Schuljahres zum Anzeigen: mehrere einzelne Tage mit demselben Namen („Schulfreier Tag“, die Quelle nennt keinen Anlass) stehen in einer
 * Zeile mit allen Daten (rein, für Tests)
 */
export function zusammengefasst(rows: readonly FerienRow[]): { id: FerienRow["id"]; name: string; zeitraeume: string[] }[] {
  const gross = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);
  const zeilen: { id: FerienRow["id"]; name: string; zeitraeume: string[]; tag: boolean }[] = [];
  for (const row of rows) {
    const tag = row.from === row.to;
    const da = tag ? zeilen.find((z) => z.tag && z.name === gross(row.name)) : undefined;
    if (da) da.zeitraeume.push(range(row.from, row.to));
    else zeilen.push({ id: row.id, name: gross(row.name), zeitraeume: [range(row.from, row.to)], tag });
  }
  return zeilen.map(({ id, name, zeitraeume }) => ({ id, name: zeitraeume.length > 1 && /^schulfreier tag$/i.test(name) ? "Schulfreie Tage" : name, zeitraeume }));
}

export function AdminFerien({ quelle = FACH_QUELLE }: { quelle?: FerienQuelle } = {}) {
  const [data, setData] = useState<(FerienList & { global?: boolean }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"preview" | "apply" | null>(null);
  const [preview, setPreview] = useState<FerienPreview | null>(null);
  const [done, setDone] = useState<string | null>(null);
  /** Verwaltung: alle Schuljahre statt nur der kommenden Ferien */
  const [alleJahre, setAlleJahre] = useState(false);
  const [alleAenderungen, setAlleAenderungen] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try { setData(await quelle.laden()); } catch (err) { setError(errorMessage(err)); }
  }, [quelle]);
  useEffect(() => { void load(); }, [load]);

  // Verwaltung: nach Schuljahren, zunächst nur die kommenden Ferien dieses und des nächsten Schuljahres (die ganze Liste reicht über viele Jahre)
  const zentral = !!quelle.alleFaecher;
  const schuljahre = useMemo(() => (zentral ? nachSchuljahren(data?.holidays ?? [], alleJahre ? null : heuteIso()) : []), [data, alleJahre, zentral]);
  const byYear = useMemo(() => {
    const years = new Map<number, FerienRow[]>();
    for (const row of data?.holidays ?? []) {
      const year = Number(row.from.slice(0, 4));
      years.set(year, [...(years.get(year) ?? []), row]);
    }
    return [...years.entries()].sort((a, b) => a[0] - b[0]);
  }, [data]);

  async function fetchPreview() {
    setBusy("preview"); setAlleAenderungen(false); setError(null); setDone(null); setPreview(null);
    try { setPreview(await quelle.vorschau()); } catch (err) { setError(errorMessage(err)); } finally { setBusy(null); }
  }
  async function apply() {
    setBusy("apply"); setError(null);
    try {
      const result = await quelle.uebernehmen();
      setData(result);
      setFerien(result.holidays.map((row) => [row.from, row.to, row.name] as const));
      setPreview(null);
      const { added, changed, removed } = result.applied;
      setDone(`Übernommen: ${added} neu, ${changed} geändert, ${removed} entfallen.`);
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(null); }
  }

  if (!data) return error ? <ErrorBox message={error} onRetry={() => void load()} /> : <Loading />;
  const changes = preview?.changes;
  // Verwaltung: lange Vorschau gekürzt, höchstens 8 Änderungen je Art
  const kurz = <T,>(liste: T[]): T[] => (zentral && !alleAenderungen ? liste.slice(0, 8) : liste);
  const aenderungen = changes ? changes.added.length + changes.changed.length + changes.removed.length : 0;
  const gezeigt = changes ? kurz(changes.added).length + kurz(changes.changed).length + kurz(changes.removed).length : 0;
  const nothing = !!preview && !changes!.added.length && !changes!.changed.length && !changes!.removed.length;
  // Fach-Verwaltung, Ferien gelten für alle Fächer: nur anzeigen
  const nurLesen = !quelle.alleFaecher && data.global === true;
  // Verwaltung, noch keine Liste für alle Fächer: Übernehmen legt sie an, auch wenn sich nichts ändert
  const ersteListe = !!quelle.alleFaecher && data.global === false;
  return (
    <div className="admin-ferien" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {zentral ? (
        <p className="muted">
          Die niedersächsischen Schulferien gelten für alle Fächer und bestimmen, welche Tage Schultage sind. {data.knownUntil ? <strong>Bekannt bis {day(data.knownUntil)}.</strong> : "Keine Ferien gespeichert."}
          {" "}Beim Abruf gehen nur Bundesland und Zeitraum an OpenHolidays, keine Daten von Kindern.
        </p>
      ) : <p className="muted small-print">
        Niedersächsische Schulferien. Sie bestimmen, welche Tage Schultage sind. {data.knownUntil ? <strong>Bekannt bis {day(data.knownUntil)}.</strong> : "Keine Ferien gespeichert."}
      </p>}
      {nurLesen && (
        <p className="notice" role="note">
          Die Ferien gelten für alle Fächer. Ändern lassen sie sich in der <a href={inVerwaltung(verwaltungHref.einstellungen())}>Verwaltung unter „Einstellungen“</a>.
        </p>
      )}
      {ersteListe && (
        <p className="notice vw-ruhig" role="note">Bisher haben die Fächer unterschiedliche Ferienlisten, unten steht eine davon. Mit dem Abruf von OpenHolidays gilt für alle dieselbe Liste.</p>
      )}
      {!nurLesen && <p>
        <button type="button" className="button primary" disabled={busy !== null} onClick={() => void fetchPreview()}>
          <RefreshCw size={18} aria-hidden="true" /> {busy === "preview" ? "Wird abgerufen …" : ersteListe ? "Eine Liste für alle Fächer abrufen" : "Von OpenHolidays aktualisieren"}
        </button>
      </p>}
      {error && <ErrorBox message={error} />}
      {done && <p className="notice notice-ok" role="status"><Check size={18} aria-hidden="true" /> {done}</p>}
      {preview && changes && (
        <section className={"section" + (zentral ? " vw-vorschau" : "")} aria-label="Vorschau">
          {zentral && <p className="vw-vorschau-marke"><strong>Noch nicht gespeichert.</strong> Das würde sich ändern, erst „{ersteListe ? "Für alle Fächer übernehmen" : "Übernehmen"}“ speichert es.</p>}
          <h2 className="section-title">Vorschau ({day(preview.range.from)} bis {day(preview.range.to)})</h2>
          <p className="muted small-print">{preview.fetched} Ferien von openholidaysapi.org, {preview.unchanged} davon unverändert.</p>
          {nothing ? <p>{ersteListe ? "Die Liste ist auf dem neuesten Stand." : "Alles ist schon auf dem neuesten Stand."}</p> : (
            <ul className="list">
              {kurz(changes.added).map((item) => <li key={"a" + item.from} className="row compact"><span className="row-icon"><CalendarDays size={18} aria-hidden="true" /></span><span className="row-main"><span className="row-title">Neu: {item.name}</span><span className="row-meta">{range(item.from, item.to)}</span></span></li>)}
              {kurz(changes.changed).map((entry) => (
                <li key={"c" + entry.old.id} className="row compact"><span className="row-icon"><CalendarDays size={18} aria-hidden="true" /></span><span className="row-main">
                  <span className="row-title">Geändert: {entry.new.name}</span>
                  <span className="row-meta">{entry.old.from === entry.new.from && entry.old.to === entry.new.to ? `${range(entry.new.from, entry.new.to)}, bisher „${entry.old.name}“` : `bisher ${entry.old.name}, ${range(entry.old.from, entry.old.to)} → neu ${range(entry.new.from, entry.new.to)}`}</span>
                </span></li>
              ))}
              {kurz(changes.removed).map((row) => <li key={"r" + row.id} className="row compact"><span className="row-icon"><CalendarDays size={18} aria-hidden="true" /></span><span className="row-main"><span className="row-title">Entfällt: {row.name}</span><span className="row-meta">{range(row.from, row.to)}</span></span></li>)}
            </ul>
          )}
          {gezeigt < aenderungen && <p><button type="button" className="link-button" onClick={() => setAlleAenderungen(true)}>Alle {aenderungen} Änderungen anzeigen</button></p>}
          <p>
            {(!nothing || ersteListe) && <button type="button" className="button primary" disabled={busy !== null} onClick={() => void apply()}>{busy === "apply" ? "Wird gespeichert …" : ersteListe ? "Für alle Fächer übernehmen" : "Übernehmen"}</button>}{" "}
            <button type="button" className="button secondary" disabled={busy !== null} onClick={() => setPreview(null)}>{nothing && !ersteListe ? "Schließen" : "Verwerfen"}</button>
          </p>
        </section>
      )}
      {zentral && data.holidays.length > 0 && (
        <section className="section" aria-labelledby="vw-ferien-liste">
          <h3 id="vw-ferien-liste" className="konto-titel">Gespeicherte Ferien{alleJahre ? "" : ", dieses und nächstes Schuljahr"}</h3>
          {schuljahre.length === 0 && <p className="muted">Keine kommenden Ferien gespeichert.</p>}
          {schuljahre.map(([jahr, rows]) => (
            <div key={jahr} className="vw-tabelle-rahmen">
              <table className="vw-tabelle">
                <thead><tr><th scope="col">Schuljahr {jahr}/{String(jahr + 1).slice(2)}</th><th scope="col">Zeitraum</th></tr></thead>
                <tbody>{zusammengefasst(rows).map((z) => <tr key={z.id}><th scope="row">{z.name}</th><td>{z.zeitraeume.join(", ")}</td></tr>)}</tbody>
              </table>
            </div>
          ))}
          <p><button type="button" className="button small secondary" aria-expanded={alleJahre} onClick={() => setAlleJahre((a) => !a)}>{alleJahre ? "Nur kommende Ferien zeigen" : `Alle Jahre anzeigen (${data.holidays.length} Einträge)`}</button></p>
        </section>
      )}
      {!zentral && byYear.map(([year, rows]) => (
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
