// MCP-Zugang (Reiter der Verwaltung, #/lehrkraft/verwaltung/mcp): Lehrkräfte mit der Rolle „MCP“ legen Schlüssel für
// Claude Code an (einmal angezeigt, mit fertigem Befehl), sehen „zuletzt benutzt“ und widerrufen sie. Admins sehen hier,
// wer die Rolle hat; vergeben wird sie nur unter Verwaltung › Rollen.
// Mit `quelle` (McpZugang) zeigt derselbe Teil die Schlüssel für alle Fächer in „Mein Zugang“ der Verwaltung an der Wurzel (Paket 17.6): dazu Auswahl der
// Fächer, „Alle Schlüssel widerrufen“ und der Hinweis auf die frische Anmeldung. Die Verwaltung spricht Lehrkräfte mit Sie an.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Copy, KeyRound, ShieldCheck, Trash2 } from "lucide-react";
import { MCP_SCOPES, type McpRoleEntry, type McpScope, type McpTokenCreated, type McpTokenInfo, type McpTokenList, type User } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { ConfirmDialog, ErrorBox, Loading } from "./common";
import { Empty } from "./layout";
import { href } from "@app/src/ui/router";
import { dayLabel } from "@app/src/shared/lernstand";
import { fachName } from "../shared/konto-types";
import type { McpGesamtFach } from "../shared/mcp-gesamt-types";
import { fehlerSicht } from "./konto-admin-text";
import { inVerwaltung, verwaltungHref, verwaltungZentral } from "./verwaltung/adressen";

/** Schlüssel in der Liste; `faecher` nur beim Zugang für alle Fächer */
type Schluessel = McpTokenInfo & { faecher?: string[] };
type Erstellt = McpTokenCreated & { info: Schluessel };
interface SchluesselListe extends McpTokenList { tokens: Schluessel[]; faecher?: McpGesamtFach[]; frisch?: boolean; ablauf?: boolean }

/** Woher die Schlüssel kommen, wenn nicht aus dem Fach selbst */
export interface McpQuelle {
  laden: () => Promise<SchluesselListe>;
  anlegen: (name: string, bereiche: McpScope[], faecher: string[]) => Promise<Erstellt>;
  widerrufen: (id: string) => Promise<unknown>;
  alleWiderrufen: () => Promise<unknown>;
  /** Adresse der erneuten Anmeldung */
  anmelden: string;
}

const SCOPE_INFO: Record<McpScope, { label: string; text: string }> = {
  lesen: { label: "Lesen", text: "Katalog, Klassen, Aufgabenserien und Trainingspläne ansehen" },
  bearbeiten: { label: "Bearbeiten", text: "Aufgabenserien und Trainingspläne anlegen, ändern und löschen" },
  verteilen: { label: "Verteilen", text: "Freigeben, Hausaufgaben stellen, rückgängig machen" },
  ergebnisse: { label: "Ergebnisse", text: "Stand der Klassen, nur mit Pseudonymen (K-7QX2), ohne Namen" },
};

const dateText = (iso: string | null) => (iso ? `${dayLabel(iso)} ${new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}` : "noch nie");

/** Text kopieren; „Kopiert“ erscheint kurz direkt am Knopf */
function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setFailed(false);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFailed(true);
    }
  }
  return (
    <button type="button" className="button secondary small mcp-copy" onClick={() => void copy()} aria-live="polite">
      {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
      {copied ? "Kopiert" : failed ? "Bitte markieren und kopieren" : label}
    </button>
  );
}

/** nur in der Verwaltung (Sie-Form) */
const WIE_PASSWORT = "Behandeln Sie den Schlüssel wie ein Passwort. Wer ihn hat, handelt mit Ihren Rechten. Ungültig wird er erst durch „Widerrufen“.";

function CreatedKey({ created, onDone, sie }: { created: McpTokenCreated; onDone: () => void; sie: boolean }) {
  return (
    <section className="mcp-created" aria-label="Neuer Schlüssel">
      <p className="mcp-created-title"><KeyRound size={20} aria-hidden="true" /> Schlüssel „{created.info.label}“ ist angelegt</p>
      <p className="small-print">Er wird <strong>nur jetzt</strong> angezeigt. {sie ? "Am einfachsten kopieren Sie gleich den ganzen Befehl und führen ihn im Terminal aus." : "Am einfachsten kopierst du gleich den ganzen Befehl und führst ihn im Terminal aus."}</p>
      <span className="mcp-code-label small-print muted">Befehl für Claude Code</span>
      <div className="mcp-code-row">
        <code className="mcp-code">{created.command}</code>
        <CopyButton text={created.command} label="Befehl kopieren" />
      </div>
      <span className="mcp-code-label small-print muted">Nur der Schlüssel</span>
      <div className="mcp-code-row">
        <code className="mcp-code">{created.token}</code>
        <CopyButton text={created.token} label="Schlüssel kopieren" />
      </div>
      {sie && <p className="small-print">{WIE_PASSWORT}</p>}
      <div><button type="button" className="button primary small" onClick={onDone}>Fertig</button></div>
    </section>
  );
}

function KeysSection({ quelle, rollen }: { quelle?: McpQuelle; rollen?: string }) {
  const [data, setData] = useState<SchluesselListe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [label, setLabel] = useState("Claude Code");
  const [scopes, setScopes] = useState<McpScope[]>([...MCP_SCOPES]);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<Erstellt | null>(null);
  const [revoking, setRevoking] = useState<Schluessel | null>(null);
  const [faecher, setFaecher] = useState<string[] | null>(null);
  const [alle, setAlle] = useState(false);
  const [anmelden, setAnmelden] = useState(false);
  const sie = !!quelle;
  /** Fächer mit der Rolle „MCP“ (nur beim Zugang für alle Fächer) */
  const waehlbar = (data?.faecher ?? []).filter((f) => f.rolle === true).map((f) => f.fach);
  const unklar = (data?.faecher ?? []).filter((f) => f.rolle === null).map((f) => fachName(f.fach));
  const gewaehlt = (faecher ?? waehlbar).filter((f) => waehlbar.includes(f));

  const load = useCallback(async () => {
    setError(null);
    try { setData(await (quelle ? quelle.laden() : api.mcpTokens())); } catch (err) { setError(errorMessage(err)); }
  }, [quelle]);
  useEffect(() => { void load(); }, [load]);

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!label.trim()) { setFormError(sie ? "Bitte geben Sie eine Bezeichnung ein, z. B. „Laptop“." : "Bitte gib eine Bezeichnung ein, z. B. „Laptop“."); return; }
    if (quelle && !gewaehlt.length) { setFormError("Bitte mindestens ein Fach wählen."); return; }
    if (!scopes.length) { setFormError("Bitte mindestens einen Bereich wählen."); return; }
    setBusy(true);
    setFormError(null);
    try {
      const result = await (quelle ? quelle.anlegen(label.trim(), scopes, gewaehlt) : api.createMcpToken(label.trim(), scopes));
      setCreated(result);
      setData((current) => (current ? { ...current, tokens: [result.info, ...current.tokens] } : current));
    } catch (err) {
      setFormError(errorMessage(err));
      if (quelle && fehlerSicht(err).frisch) setAnmelden(true);
    } finally {
      setBusy(false);
    }
  }

  async function revokeAll() {
    setAlle(false);
    if (!quelle) return;
    try {
      await quelle.alleWiderrufen();
      setData((current) => (current ? { ...current, tokens: [] } : current));
      setCreated(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function revoke(token: Schluessel) {
    setRevoking(null);
    try {
      await (quelle ? quelle.widerrufen(token.id) : api.revokeMcpToken(token.id));
      setData((current) => (current ? { ...current, tokens: current.tokens.filter((item) => item.id !== token.id) } : current));
      if (created?.info.id === token.id) setCreated(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const toggle = (scope: McpScope) => setScopes((list) => (list.includes(scope) ? list.filter((item) => item !== scope) : MCP_SCOPES.filter((item) => item === scope || list.includes(item))));

  const ohneRolle = !!quelle && !!data && waehlbar.length === 0;
  const alt = !!quelle && !!data && (data.frisch === false || anmelden);

  return (
    <section className="section mcp-section" aria-labelledby="mcp-keys">
      <h2 id="mcp-keys" className="section-title">{quelle ? "MCP-Zugang für alle Fächer" : "Meine Schlüssel"}</h2>
      {quelle
        ? <p className="muted">Zum Beispiel „Stelle der 7c bis Freitag zehn Aufgaben zu Brüchen zusammen“: Mit einem Schlüssel plant und verteilt Claude Code in Ihrem Namen Aufgaben in mehreren Fächern, in jedem Fach mit genau Ihren Rechten. Ergebnisse sieht es nur pseudonymisiert, ohne Namen.</p>
        : <p className="muted">Mit einem Schlüssel plant und verteilt Claude Code in deinem Namen Aufgaben, mit genau deinen Rechten. Ergebnisse sieht es nur pseudonymisiert, ohne Namen.</p>}
      {data && !data.enabled && <div className="notice notice-info"><p>Der MCP-Zugang ist auf dem Server gerade abgeschaltet. Schlüssel lassen sich trotzdem anlegen.</p></div>}
      {error && <ErrorBox message={error} onRetry={() => void load()} />}

      {ohneRolle && !created && (unklar.length
        ? <p className="muted">Gerade nicht erreichbar: {unklar.join(", ")}. Bitte später noch einmal versuchen.</p>
        : <>
            <p className="muted">Zuerst nötig: die Rolle „MCP“ in mindestens einem Fach. {rollen ? "Auch Admins brauchen sie." : "Die Admins des Fachs vergeben sie."}</p>
            {rollen && <p><a className="button small primary" href={rollen}><ShieldCheck size={18} aria-hidden="true" /> Rolle MCP für mich vergeben</a></p>}
          </>)}
      {alt && !ohneRolle && !created && (
        <div className="notice notice-info">
          <p>Für einen neuen Schlüssel ist eine frische Anmeldung nötig (höchstens 15 Minuten alt). <a href={quelle.anmelden}>Neu anmelden</a></p>
        </div>
      )}

      {created ? <CreatedKey created={created} onDone={() => setCreated(null)} sie={sie} /> : quelle && (!data || ohneRolle || alt) ? null : (
        <form className="form mcp-form" onSubmit={create}>
          <label className="field">
            <span>Bezeichnung</span>
            <input value={label} maxLength={60} onChange={(event) => setLabel(event.target.value)} placeholder="z. B. Laptop" />
          </label>
          {quelle && (
            <fieldset className="field mcp-scopes mcp-faecher">
              <legend>Für welche Fächer?</legend>
              {waehlbar.map((fach) => (
                <label key={fach} className={"mcp-scope" + (gewaehlt.includes(fach) ? " selected" : "")}>
                  <input type="checkbox" checked={gewaehlt.includes(fach)} onChange={() => setFaecher(gewaehlt.includes(fach) ? gewaehlt.filter((f) => f !== fach) : waehlbar.filter((f) => f === fach || gewaehlt.includes(f)))} />
                  <span className="mcp-scope-text"><strong>{fachName(fach)}</strong></span>
                </label>
              ))}
              {unklar.length > 0 && <p className="muted small-print">Gerade nicht erreichbar: {unklar.join(", ")}</p>}
            </fieldset>
          )}
          <fieldset className="field mcp-scopes">
            <legend>Was darf der Schlüssel?</legend>
            {MCP_SCOPES.map((scope) => (
              <label key={scope} className={"mcp-scope" + (scopes.includes(scope) ? " selected" : "")}>
                <input type="checkbox" checked={scopes.includes(scope)} onChange={() => toggle(scope)} />
                <span className="mcp-scope-text"><strong>{SCOPE_INFO[scope].label}</strong><span className="muted small-print">{SCOPE_INFO[scope].text}</span></span>
              </label>
            ))}
          </fieldset>
          {quelle && <p className="muted">{WIE_PASSWORT}</p>}
          {formError && <p className="mcp-problem" role="alert">{formError}</p>}
          <div><button type="submit" className="button primary" disabled={busy}><KeyRound size={20} aria-hidden="true" /> {busy ? "Wird angelegt …" : "Schlüssel erstellen"}</button></div>
        </form>
      )}

      {!data && !error && <Loading />}
      {quelle && data && data.tokens.length > 0 && <h3 className="mcp-vorhanden">Vorhandene Schlüssel</h3>}
      {data && data.tokens.length > 0 && (
        <ul className="mcp-list">
          {data.tokens.map((token) => (
            <li key={token.id} className="mcp-item">
              <div className="mcp-item-main">
                <strong>{token.label}</strong>
                {token.faecher && <span>{token.faecher.map(fachName).join(", ")}</span>}
                <span className="mcp-chips">{token.scopes.map((scope) => <span key={scope} className="mcp-chip">{SCOPE_INFO[scope].label}</span>)}</span>
                <span className="muted small-print">Angelegt {dateText(token.createdAt)} · zuletzt benutzt {dateText(token.lastUsedAt)}</span>
              </div>
              <button type="button" className="button secondary small mcp-revoke" onClick={() => setRevoking(token)}><Trash2 size={18} aria-hidden="true" /> Widerrufen</button>
            </li>
          ))}
        </ul>
      )}
      {quelle && data && data.tokens.length > 1 && (
        <p><button type="button" className="button secondary small mcp-revoke" onClick={() => setAlle(true)}><Trash2 size={18} aria-hidden="true" /> Alle Schlüssel widerrufen</button></p>
      )}
      {quelle && data?.ablauf && <p className="muted small-print">Ein Schlüssel läuft 90 Tage nach der letzten Benutzung ab.</p>}
      {data && data.tokens.length === 0 && !ohneRolle && !created && <p className="muted">Noch kein Schlüssel.</p>}
      {data && <p className="muted small-print">Adresse des MCP-Servers: <code>{data.url}</code></p>}

      {alle && (
        <ConfirmDialog
          title="Alle Schlüssel widerrufen?"
          text="Alle Schlüssel für alle Fächer funktionieren danach sofort nicht mehr. Schlüssel, die in einem einzelnen Fach angelegt wurden, bleiben gültig."
          confirmLabel="Alle widerrufen"
          danger
          onCancel={() => setAlle(false)}
          onConfirm={() => void revokeAll()}
        />
      )}
      {revoking && (
        <ConfirmDialog
          title="Schlüssel widerrufen?"
          text={`„${revoking.label}“ funktioniert danach sofort nicht mehr. Claude Code braucht dann einen neuen Schlüssel.`}
          confirmLabel="Widerrufen"
          danger
          onCancel={() => setRevoking(null)}
          onConfirm={() => void revoke(revoking)}
        />
      )}
    </section>
  );
}

/** MCP-Zugang für alle Fächer („Mein Zugang“ in der Verwaltung an der Wurzel, Paket 17.6) */
export function McpZugang({ quelle, rollen }: { quelle: McpQuelle; /** Adresse der Seite „Rollen“, nur für Admins: der Weg zur Rolle „MCP“ */ rollen?: string }) {
  return <div className="mcp-page"><KeysSection quelle={quelle} rollen={rollen} /></div>;
}

/** Nur Anzeige für Admins: wer die Rolle „MCP“ hat und wie viele Schlüssel; vergeben unter Verwaltung › Rollen */
function RoleHolders({ selfId }: { selfId: string }) {
  const [entries, setEntries] = useState<McpRoleEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try { setEntries(await api.mcpRoles()); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const shown = (entries ?? []).filter((entry) => entry.hasRole);

  return (
    <section className="section mcp-section" aria-labelledby="mcp-roles">
      <h2 id="mcp-roles" className="section-title"><ShieldCheck size={20} aria-hidden="true" className="inline-icon" /> Wer hat die Rolle „MCP“?</h2>
      <p className="muted">Nur Lehrkräfte mit dieser Rolle können Schlüssel anlegen. Auch Admins brauchen sie. <a href={href.teacherAdmin("rollen")}>Ändern unter Rollen</a></p>
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!entries && !error && <Loading />}
      {entries && shown.length === 0 && <p className="muted">Noch niemand hat die Rolle.</p>}
      {shown.length > 0 && (
        <ul className="mcp-list">
          {shown.map((entry) => (
            <li key={entry.teacherId} className="mcp-item has-role">
              <div className="mcp-item-main">
                <strong>{entry.name}{entry.teacherId === selfId ? " (du)" : ""}</strong>
                <span className="muted small-print">
                  {`Rolle seit ${dateText(entry.grantedAt)} · ${entry.tokenCount} Schlüssel${entry.lastUsedAt ? " · zuletzt benutzt " + dateText(entry.lastUsedAt) : ""}`}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Inhalt des Reiters „MCP-Zugang“ (Seitenkopf: AdminPage) */
export function McpPage({ user }: { user: User }) {
  return (
    <div className="mcp-page">
      {user.mcp && verwaltungZentral() && (
        <div className="notice notice-info">
          <p>Diese Schlüssel gelten nur für dieses Fach. Für mehrere Fächer gibt es den <a href={inVerwaltung(verwaltungHref.meinZugang())}>Zugang für alle Fächer</a>.</p>
        </div>
      )}
      {user.mcp ? <KeysSection /> : (
        <Empty icon={<KeyRound size={28} />} title="Für Schlüssel brauchst du die Rolle „MCP“." text={user.isAdmin ? undefined : "Frag den Admin nach der Rolle."}>
          {user.isAdmin && <a className="button primary" href={href.teacherAdmin("rollen")}><ShieldCheck size={18} aria-hidden="true" /> Rolle unter Rollen vergeben</a>}
        </Empty>
      )}
      {user.isAdmin && <RoleHolders selfId={user.id} />}
    </div>
  );
}
