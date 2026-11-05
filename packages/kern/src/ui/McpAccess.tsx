// MCP-Zugang (Reiter der Verwaltung, #/lehrkraft/verwaltung/mcp): Lehrkräfte mit der Rolle „MCP“ legen Schlüssel für
// Claude Code an (einmal angezeigt, mit fertigem Befehl), sehen „zuletzt benutzt“ und widerrufen sie. Admins sehen hier,
// wer die Rolle hat; vergeben wird sie nur unter Verwaltung › Rollen.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Copy, KeyRound, ShieldCheck, Trash2 } from "lucide-react";
import { MCP_SCOPES, type McpRoleEntry, type McpScope, type McpTokenCreated, type McpTokenInfo, type McpTokenList, type User } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { ConfirmDialog, ErrorBox, Loading } from "./common";
import { Empty } from "./layout";
import { href } from "@app/src/ui/router";
import { dayLabel } from "@app/src/shared/lernstand";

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

function CreatedKey({ created, onDone }: { created: McpTokenCreated; onDone: () => void }) {
  return (
    <section className="mcp-created" aria-label="Neuer Schlüssel">
      <p className="mcp-created-title"><KeyRound size={20} aria-hidden="true" /> Schlüssel „{created.info.label}“ ist angelegt</p>
      <p className="small-print">Er wird <strong>nur jetzt</strong> angezeigt. Am einfachsten kopierst du gleich den ganzen Befehl und führst ihn im Terminal aus.</p>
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
      <div><button type="button" className="button primary small" onClick={onDone}>Fertig</button></div>
    </section>
  );
}

function KeysSection() {
  const [data, setData] = useState<McpTokenList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [label, setLabel] = useState("Claude Code");
  const [scopes, setScopes] = useState<McpScope[]>([...MCP_SCOPES]);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<McpTokenCreated | null>(null);
  const [revoking, setRevoking] = useState<McpTokenInfo | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try { setData(await api.mcpTokens()); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!label.trim()) { setFormError("Bitte gib eine Bezeichnung ein, z. B. „Laptop“."); return; }
    if (!scopes.length) { setFormError("Bitte mindestens einen Bereich wählen."); return; }
    setBusy(true);
    setFormError(null);
    try {
      const result = await api.createMcpToken(label.trim(), scopes);
      setCreated(result);
      setData((current) => (current ? { ...current, tokens: [result.info, ...current.tokens] } : current));
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function revoke(token: McpTokenInfo) {
    setRevoking(null);
    try {
      await api.revokeMcpToken(token.id);
      setData((current) => (current ? { ...current, tokens: current.tokens.filter((item) => item.id !== token.id) } : current));
      if (created?.info.id === token.id) setCreated(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const toggle = (scope: McpScope) => setScopes((list) => (list.includes(scope) ? list.filter((item) => item !== scope) : MCP_SCOPES.filter((item) => item === scope || list.includes(item))));

  return (
    <section className="section mcp-section" aria-labelledby="mcp-keys">
      <h2 id="mcp-keys" className="section-title">Meine Schlüssel</h2>
      <p className="muted">Mit einem Schlüssel plant und verteilt Claude Code in deinem Namen Aufgaben, mit genau deinen Rechten. Ergebnisse sieht es nur pseudonymisiert, ohne Namen.</p>
      {data && !data.enabled && <div className="notice notice-info"><p>Der MCP-Zugang ist auf dem Server gerade abgeschaltet. Schlüssel lassen sich trotzdem anlegen.</p></div>}
      {error && <ErrorBox message={error} onRetry={() => void load()} />}

      {created ? <CreatedKey created={created} onDone={() => setCreated(null)} /> : (
        <form className="form mcp-form" onSubmit={create}>
          <label className="field">
            <span>Bezeichnung</span>
            <input value={label} maxLength={60} onChange={(event) => setLabel(event.target.value)} placeholder="z. B. Laptop" />
          </label>
          <fieldset className="field mcp-scopes">
            <legend>Was darf der Schlüssel?</legend>
            {MCP_SCOPES.map((scope) => (
              <label key={scope} className={"mcp-scope" + (scopes.includes(scope) ? " selected" : "")}>
                <input type="checkbox" checked={scopes.includes(scope)} onChange={() => toggle(scope)} />
                <span className="mcp-scope-text"><strong>{SCOPE_INFO[scope].label}</strong><span className="muted small-print">{SCOPE_INFO[scope].text}</span></span>
              </label>
            ))}
          </fieldset>
          {formError && <p className="mcp-problem" role="alert">{formError}</p>}
          <div><button type="submit" className="button primary" disabled={busy}><KeyRound size={20} aria-hidden="true" /> {busy ? "Wird angelegt …" : "Schlüssel erstellen"}</button></div>
        </form>
      )}

      {!data && !error && <Loading />}
      {data && data.tokens.length > 0 && (
        <ul className="mcp-list">
          {data.tokens.map((token) => (
            <li key={token.id} className="mcp-item">
              <div className="mcp-item-main">
                <strong>{token.label}</strong>
                <span className="mcp-chips">{token.scopes.map((scope) => <span key={scope} className="mcp-chip">{SCOPE_INFO[scope].label}</span>)}</span>
                <span className="muted small-print">Angelegt {dateText(token.createdAt)} · zuletzt benutzt {dateText(token.lastUsedAt)}</span>
              </div>
              <button type="button" className="button secondary small mcp-revoke" onClick={() => setRevoking(token)}><Trash2 size={18} aria-hidden="true" /> Widerrufen</button>
            </li>
          ))}
        </ul>
      )}
      {data && data.tokens.length === 0 && !created && <p className="muted">Noch kein Schlüssel.</p>}
      {data && <p className="muted small-print">Adresse des MCP-Servers: <code>{data.url}</code></p>}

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
      {user.mcp ? <KeysSection /> : (
        <Empty icon={<KeyRound size={28} />} title="Für Schlüssel brauchst du die Rolle „MCP“." text={user.isAdmin ? undefined : "Frag den Admin nach der Rolle."}>
          {user.isAdmin && <a className="button primary" href={href.teacherAdmin("rollen")}><ShieldCheck size={18} aria-hidden="true" /> Rolle unter Rollen vergeben</a>}
        </Empty>
      )}
      {user.isAdmin && <RoleHolders selfId={user.id} />}
    </div>
  );
}
