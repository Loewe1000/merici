// Verwaltung → Reiter „Rollen“ (nur Admins): alle Lehrkräfte × alle Rollen in einer Tabelle mit Schaltern.
// Admin (ADMIN_ACCOUNTS) ist nur Anzeige; Admins haben Prüfen/Autor/Moderation/Themen implizit, MCP nur nach Vergabe.
// Schalter wirken sofort (optimistisch, bei Fehler Rücknahme nur dieser einen Zelle). Schmale Bildschirme: Karten statt Tabelle.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Lock } from "lucide-react";
import type { RoleKey, RoleOverviewEntry, TeacherRight } from "../shared/api-types";
import { api, errorMessage } from "../api";
import { ConfirmDialog, ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { inVerwaltung, verwaltungHref, verwaltungZentral } from "@schule/kern/src/ui/verwaltung/adressen";
import "@schule/kern/src/ui/roles.css";

type SettableRole = Exclude<RoleKey, "admin">;

const COLUMNS: { key: SettableRole; label: string; text: string }[] = [
  { key: "review", label: "Aufgaben prüfen", text: "sieht in der Verwaltung den Reiter „Prüfung“ und setzt dort Häkchen." },
  { key: "author", label: "Aufgaben-Autor:in", text: "schreibt eigene Übungsentwürfe in der Werkstatt; vor der Freigabe sieht sie nur die Moderation." },
  { key: "moderator", label: "Aufgaben-Moderator:in", text: "sieht alle Entwürfe, auch unveröffentlichte, und gibt Übungen frei." },
  { key: "topics", label: "Themen-Moderator:in", text: "legt Abschnitte an und verschiebt Übungen zwischen Themen." },
  { key: "mcp", label: "MCP", text: "darf Schlüssel für Claude Code anlegen; beim Entzug werden alle Schlüssel sofort ungültig." },
];

const fold = (text: string) => text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
const has = (entry: RoleOverviewEntry, role: SettableRole) => (role === "mcp" ? entry.mcp : entry.roles.includes(role));
/** gilt die Rolle für die Zeile (auch implizit als Admin)? */
const effective = (entry: RoleOverviewEntry, role: SettableRole) => has(entry, role) || (entry.admin && role !== "mcp");
const withValue = (entry: RoleOverviewEntry, role: SettableRole, on: boolean): RoleOverviewEntry =>
  role === "mcp" ? { ...entry, mcp: on } : { ...entry, roles: on ? [...entry.roles.filter((r) => r !== role), role as TeacherRight] : entry.roles.filter((r) => r !== role) };

/** Schalter einer Zelle – bewusst außerhalb von RolesPage, damit er bei jedem Render derselbe bleibt (Tastaturfokus) */
function RoleSwitch({ entry, role, onToggle, onAskRevoke }: {
  entry: RoleOverviewEntry; role: SettableRole;
  onToggle: (entry: RoleOverviewEntry, role: SettableRole, on: boolean) => void;
  onAskRevoke: (entry: RoleOverviewEntry) => void;
}) {
  const label = COLUMNS.find((c) => c.key === role)!.label;
  if (entry.admin && role !== "mcp") {
    return <span className="rl-implicit" title="Admins haben diese Rolle immer" aria-label="inklusive"><Lock size={13} aria-hidden="true" /></span>;
  }
  const on = has(entry, role);
  return (
    <label className="rl-switch">
      <input type="checkbox" role="switch" checked={on} aria-label={`${label} für ${entry.name}`}
        onChange={(event) => (role === "mcp" && on ? onAskRevoke(entry) : onToggle(entry, role, event.target.checked))} />
    </label>
  );
}

export function RolesPage({ selfId }: { selfId: string }) {
  const [entries, setEntries] = useState<RoleOverviewEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [onlyWithRole, setOnlyWithRole] = useState(false);
  const [confirm, setConfirm] = useState<{ entry: RoleOverviewEntry } | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try { setEntries(await api.roleOverview()); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function toggle(entry: RoleOverviewEntry, role: SettableRole, on: boolean) {
    setConfirm(null);
    setError(null);
    // Zelle ändern, ohne die übrige Liste anzufassen (mehrere schnelle Änderungen laufen unabhängig voneinander)
    const setCell = (value: boolean) => setEntries((list) => list && list.map((e) => (e.teacherId === entry.teacherId ? withValue(e, role, value) : e)));
    setCell(on);
    try {
      await api.setRole(entry.teacherId, role, on);
      // eigene Rolle geändert → Kopfzeile, Menü und Reiter neu laden
      if (entry.teacherId === selfId) window.location.reload();
    } catch (err) {
      setCell(!on); // nur diese Zelle zurück
      setError(errorMessage(err));
    }
  }

  const query = fold(filter.trim());
  const shown = useMemo(() => (entries ?? []).filter((e) =>
    (!query || fold(e.name).includes(query) || fold(e.account ?? "").includes(query))
    && (!onlyWithRole || e.admin || e.mcp || e.roles.length > 0)), [entries, query, onlyWithRole]);
  const counts = (role: SettableRole) => (entries ?? []).filter((e) => effective(e, role)).length;

  return (
    <section className="section rl-page" aria-labelledby="rl-title">
      <h2 id="rl-title" className="section-title">Rollen der Lehrkräfte</h2>
      {/* gemeinsamer Container mit Konto-Sitzung und Verwaltung an der Wurzel (Paket 17.2): dort alle Fächer auf einmal; diese Seite bleibt */}
      {verwaltungZentral() && <p><a className="button small secondary" href={inVerwaltung(verwaltungHref.rollen())}>Rollen aller Fächer in der Verwaltung</a></p>}
      <ul className="rl-legend">
        <li><strong>Admin</strong> hat alle Rechte außer MCP; wird vom Serverbetreiber festgelegt und lässt sich hier nicht ändern.</li>
        {COLUMNS.map((c) => <li key={c.key}><strong>{c.label}</strong> {c.text}</li>)}
      </ul>
      <div className="rl-tools">
        <label className="field rl-filter">
          <span>Lehrkraft suchen</span>
          <input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Name oder Konto" type="search" />
        </label>
        <label className="rl-only">
          <input type="checkbox" checked={onlyWithRole} onChange={(event) => setOnlyWithRole(event.target.checked)} />
          nur mit Rolle
        </label>
      </div>
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!entries && !error && <Loading />}
      {entries && (
        shown.length === 0 ? <p className="muted">Keine Lehrkraft gefunden.</p> : (
          <table className="rl-table">
            <thead>
              <tr>
                <th scope="col">Lehrkraft</th>
                <th scope="col" className="rl-col"><span title="vom Serverbetreiber festgelegt">Admin</span><span className="rl-count">{entries.filter((e) => e.admin).length}</span></th>
                {COLUMNS.map((c) => <th scope="col" key={c.key} className="rl-col">{c.label}<span className="rl-count">{counts(c.key)}</span></th>)}
              </tr>
            </thead>
            <tbody>
              {shown.map((entry) => (
                <tr key={entry.teacherId}>
                  <th scope="row" className="rl-name">
                    <strong>{entry.name}{entry.teacherId === selfId ? " (du)" : ""}</strong>
                    {entry.account && <span className="muted small-print">{entry.account}</span>}
                  </th>
                  <td data-label="Admin">
                    {entry.admin ? <span className="rl-implicit rl-admin" title="vom Serverbetreiber festgelegt"><Lock size={13} aria-hidden="true" /> Admin</span> : <span className="muted">–</span>}
                  </td>
                  {COLUMNS.map((c) => <td key={c.key} data-label={c.label}><RoleSwitch entry={entry} role={c.key} onToggle={toggle} onAskRevoke={(e) => setConfirm({ entry: e })} /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}
      {confirm && (
        <ConfirmDialog
          title="Rolle „MCP“ entziehen?"
          text={`${confirm.entry.name} kann danach keine Schlüssel mehr anlegen; alle vorhandenen Schlüssel werden sofort ungültig.`}
          confirmLabel="Entziehen"
          danger
          onCancel={() => setConfirm(null)}
          onConfirm={() => void toggle(confirm.entry, "mcp", false)}
        />
      )}
    </section>
  );
}

