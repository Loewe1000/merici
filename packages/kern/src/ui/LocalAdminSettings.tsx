// Verwaltung, Reiter „Notfallzugang“: lokaler Admin-Zugang (/verwaltung/anmelden) an oder aus, eigenes Passwort ändern,
// lokale Admin-Konten und Anmeldeprotokoll. Server: kern/server/local-admin.ts (GET/PUT /api/local-admin).
import { useEffect, useState, type FormEvent } from "react";
import { UserRound } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "./common";
import { Toggle } from "./controls";
import { LOCAL_ADMIN_MIN_PASSWORD, type LocalAdminSettings } from "../shared/local-admin-types";
import "./local-admin.css";

const ACTION_LABEL: Record<string, string> = {
  "setup": "Server eingerichtet",
  "local-login": "Anmeldung mit lokalem Konto",
  "local-login-failed": "Fehlversuch bei der lokalen Anmeldung",
  "password-change": "Passwort geändert",
  "password-reset-cli": "Passwort auf dem Server zurückgesetzt",
  "admin-created-cli": "Admin-Konto auf dem Server angelegt",
  "local-login-enabled": "Lokale Anmeldung eingeschaltet",
  "local-login-disabled": "Lokale Anmeldung ausgeschaltet",
  "local-login-enabled-cli": "Lokale Anmeldung auf dem Server eingeschaltet",
  "klasse-uebergeben": "Klasse an Lehrkraft übergeben",
  "klasse-abgenommen": "Betreuung einer Klasse beendet",
  "klasse-geteilt": "Klasse mit Lehrkraft geteilt",
  "klasse-teilen-beendet": "Klasse nicht mehr mit Lehrkraft geteilt",
  "invitation-created": "Einladungscodes erzeugt",
  "invitation-revoked": "Einladungscodes zurückgezogen",
  "invitation-account-created": "Konto per Einladung angelegt",
  "invitation-login": "Anmeldung mit Einladungscode",
};

const when = (iso: string) => new Date(iso).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" });

export function LocalAdminSettingsPage() {
  const [data, setData] = useState<LocalAdminSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setError(null);
    apiRequest<LocalAdminSettings>("GET", "/api/local-admin").then(setData).catch((err) => setError(errorMessage(err)));
  };
  useEffect(load, []);

  async function setEnabled(enabled: boolean) {
    setSaving(true);
    setError(null);
    try {
      await apiRequest<{ ok: true }>("PUT", "/api/local-admin", { enabled });
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!data) return error ? <ErrorBox message={error} onRetry={load} /> : <Loading />;
  return (
    <>
      <section className="section" aria-labelledby="notfall-zugang">
        <h2 id="notfall-zugang" className="section-title">Anmeldung mit lokalem Konto</h2>
        <p className="muted">
          Unter „/verwaltung/anmelden“ melden sich lokale Admin-Konten mit Anmeldename und Passwort an, auch wenn die
          Anmeldung über die Schule gerade nicht geht. Die Sitzung endet nach 8 Stunden.
        </p>
        <Toggle
          checked={data.enabled}
          disabled={saving || data.forced}
          onChange={(value) => void setEnabled(value)}
          label="Lokale Anmeldung erlauben"
          hint={data.forced ? "LOCAL_ADMIN=force steht in der .env des Servers. Solange bleibt die Anmeldung an." : "Ausgeschaltet schaltet sie LOCAL_ADMIN=force in der .env oder „npm run admin:reset-password“ auf dem Server wieder ein."}
        />
        {error && <ErrorBox message={error} />}
        {data.accounts.length > 0 ? (
          <ul className="list notfall-accounts">
            {data.accounts.map((account) => (
              <li key={account.login} className="row compact"><span className="row-icon"><UserRound size={20} aria-hidden="true" /></span><span className="row-main"><span className="row-title">{account.name}</span><span className="row-meta">{account.login}</span></span></li>
            ))}
          </ul>
        ) : <p className="muted">Es gibt noch kein lokales Admin-Konto. Auf dem Server legt „npm run admin:reset-password“ eins an.</p>}
      </section>
      {data.login && <PasswordForm login={data.login} onDone={load} />}
      <section className="section" aria-labelledby="notfall-protokoll">
        <h2 id="notfall-protokoll" className="section-title">Protokoll</h2>
        {data.audit.length === 0 ? <p className="muted">Noch keine Einträge.</p> : (
          <ul className="notfall-audit">
            {data.audit.map((entry, index) => (
              <li key={index}>
                <span className="notfall-when">{when(entry.at)}</span>
                <span>{ACTION_LABEL[entry.action] ?? entry.action}{entry.actorName ? `, ${entry.actorName}` : ""}{entry.detail ? ` (${entry.detail})` : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function PasswordForm({ login, onDone }: { login: string; onDone: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const tooShort = next.length > 0 && next.length < LOCAL_ADMIN_MIN_PASSWORD;
  const mismatch = repeat.length > 0 && repeat !== next;
  const ready = current !== "" && next.length >= LOCAL_ADMIN_MIN_PASSWORD && repeat === next;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await apiRequest<{ ok: true }>("POST", "/api/local-admin/password", { current, password: next });
      setCurrent(""); setNext(""); setRepeat("");
      setSaved(true);
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section" aria-labelledby="notfall-passwort">
      <h2 id="notfall-passwort" className="section-title">Mein Passwort ändern</h2>
      <form className="form einr-form" onSubmit={(event) => void submit(event)}>
        {/* für Passwortmanager: zu welchem Konto das Passwort gehört */}
        <input type="text" className="einr-hidden" value={login} autoComplete="username" readOnly tabIndex={-1} aria-hidden="true" />
        <label className="field">
          <span>Bisheriges Passwort</span>
          <input type="password" value={current} onChange={(event) => setCurrent(event.target.value)} autoComplete="current-password" />
        </label>
        <label className="field">
          <span>Neues Passwort (mindestens {LOCAL_ADMIN_MIN_PASSWORD} Zeichen)</span>
          <input type="password" value={next} onChange={(event) => setNext(event.target.value)} autoComplete="new-password" aria-invalid={tooShort || undefined} />
        </label>
        <label className="field">
          <span>Neues Passwort wiederholen</span>
          <input type="password" value={repeat} onChange={(event) => setRepeat(event.target.value)} autoComplete="new-password" aria-invalid={mismatch || undefined} />
        </label>
        {tooShort && <p className="field-error">Das neue Passwort ist noch zu kurz.</p>}
        {mismatch && <p className="field-error">Die beiden Passwörter sind verschieden.</p>}
        {error && <ErrorBox message={error} />}
        {saved && <p className="notice notice-info" role="status">Das Passwort ist geändert.</p>}
        <div><button type="submit" className="button primary" disabled={!ready || busy}>{busy ? "Einen Moment …" : "Passwort ändern"}</button></div>
      </form>
    </section>
  );
}
