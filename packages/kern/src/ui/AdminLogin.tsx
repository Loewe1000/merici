// Lokaler Admin-Zugang (/verwaltung/anmelden): Anmeldename und Passwort eines lokalen Admin-Kontos, feste Sitzung von
// 8 Stunden. Für den Notfall, wenn die Anmeldung über IServ o. Ä. nicht geht. Server: kern/server/local-admin.ts.
import { useEffect, useState, type FormEvent } from "react";
import { apiRequest, errorMessage } from "@app/src/api";
import { ErrorBox, Loading, Logo } from "./common";
import type { AdminLoginStatus } from "../shared/local-admin-types";
import "./local-admin.css";
import { mitBasis } from "../basis";
import { GeraetHaken, useHaken } from "./GeraetHaken";
import { geraetWert } from "./leerlauf";

export function AdminLoginPage() {
  const [status, setStatus] = useState<AdminLoginStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [bleiben, setBleiben] = useHaken();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoadError(null);
    apiRequest<AdminLoginStatus>("GET", "/api/admin-login").then(setStatus).catch((err) => setLoadError(errorMessage(err)));
  };
  useEffect(load, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // Passwort nur im Körper der Anfrage, nie in der Adresse
      await apiRequest<{ ok: true }>("POST", "/api/admin-login", { login, password, geraet: geraetWert(bleiben) });
      location.replace(mitBasis("/#/lehrkraft/verwaltung"));
    } catch (err) {
      setError(errorMessage(err));
      setPassword("");
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <div className="login-card einr-card">
        <Logo size="large" />
        <h1 className="einr-title">Verwaltung</h1>
        {!status && !loadError && <Loading />}
        {loadError && <ErrorBox message={loadError} onRetry={load} />}
        {status && !status.enabled && (
          <p className="einr-hint">
            Die Anmeldung mit lokalem Admin-Konto ist auf diesem Server ausgeschaltet. Wer Zugang zum Server hat, schaltet
            sie mit LOCAL_ADMIN=force in der .env oder mit „npm run admin:reset-password“ wieder ein.
          </p>
        )}
        {status?.enabled && (
          <form className="form einr-form" onSubmit={(event) => void submit(event)}>
            <p className="einr-hint">Anmeldung mit einem lokalen Admin-Konto, etwa wenn die Anmeldung über die Schule gerade nicht geht. Die Sitzung endet nach 8 Stunden.</p>
            <label className="field">
              <span>Anmeldename oder E-Mail</span>
              <input value={login} maxLength={120} onChange={(event) => setLogin(event.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required autoFocus />
            </label>
            <label className="field">
              <span>Passwort</span>
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
            </label>
            <GeraetHaken an={bleiben} setze={setBleiben} lehrkraft />
            {error && <ErrorBox message={error} />}
            <button type="submit" className="button primary big" disabled={busy || !login.trim() || !password}>{busy ? "Einen Moment …" : "Anmelden"}</button>
          </form>
        )}
        <a className="einr-back" href={mitBasis("/")}>Zur normalen Anmeldung</a>
      </div>
    </main>
  );
}
