// Einrichtungsassistent (/einrichtung#token=…): legt beim ersten Start das erste Admin-Konto und den Schulnamen an.
// Offen nur, solange es keinen Admin gibt; das Einmal-Token steht im Server-Log. Server: kern/server/local-admin.ts.
import { useEffect, useState, type FormEvent } from "react";
import { apiRequest, errorMessage } from "@app/src/api";
import { ErrorBox, Loading, Logo } from "./common";
import { LOCAL_ADMIN_MIN_PASSWORD, type SetupStatus } from "../shared/local-admin-types";
import "./local-admin.css";
import { mitBasis } from "../basis";

/** Token aus „#token=…“ lesen und sofort aus der Adresse nehmen (landet so nicht im Verlauf) */
function takeToken(): string | null {
  const match = /(?:^#|&)token=([A-Za-z0-9_-]+)/.exec(location.hash);
  if (!match) return null;
  history.replaceState(null, "", location.pathname);
  return match[1]!;
}

export function SetupPage() {
  const [token, setToken] = useState(takeToken);
  // Link aus dem Log in eine schon offene Seite /einrichtung eingefügt: nur das Fragment ändert sich, die Seite lädt nicht neu
  useEffect(() => {
    const onHash = () => { const next = takeToken(); if (next) setToken(next); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [school, setSchool] = useState("");
  const [name, setName] = useState("");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoadError(null);
    apiRequest<SetupStatus>("GET", "/api/setup").then(setStatus).catch((err) => setLoadError(errorMessage(err)));
  };
  useEffect(load, []);

  const tooShort = password.length > 0 && password.length < LOCAL_ADMIN_MIN_PASSWORD;
  const mismatch = repeat.length > 0 && repeat !== password;
  const ready = !!token && name.trim() !== "" && login.trim().length >= 3 && password.length >= LOCAL_ADMIN_MIN_PASSWORD && repeat === password;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest<{ ok: true }>("POST", "/api/setup", { token, schoolName: school, name, login, password });
      location.replace(mitBasis("/#/lehrkraft/verwaltung"));
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <div className="login-card einr-card">
        <Logo size="large" />
        <h1 className="einr-title">Einrichtung</h1>
        {!status && !loadError && <Loading />}
        {loadError && <ErrorBox message={loadError} onRetry={load} />}
        {status && !status.needed && (
          <>
            <p>Dieser Server ist schon eingerichtet. Admins melden sich über den Admin-Zugang an.</p>
            <a className="button primary" href={mitBasis("/verwaltung/anmelden")}>Zum Admin-Zugang</a>
            <a className="button ghost" href={mitBasis("/")}>Zur Anmeldung</a>
          </>
        )}
        {status?.needed && !token && (
          <p className="einr-hint">
            Für die Einrichtung brauchst du den Link aus dem Log des Servers. Er steht dort in der Zeile „Einrichtung:“ und
            endet auf „#token=…“. Nach einem Neustart des Servers gilt ein neuer Link.
          </p>
        )}
        {status?.needed && token && (
          <form className="form einr-form" onSubmit={(event) => void submit(event)}>
            <p className="einr-hint">Lege das erste Admin-Konto an. Damit kommst du jederzeit über „/verwaltung/anmelden“ in die Verwaltung.</p>
            <label className="field">
              <span>Name der Schule</span>
              <input value={school} maxLength={120} onChange={(event) => setSchool(event.target.value)} autoComplete="organization" />
            </label>
            <label className="field">
              <span>Dein Name</span>
              <input value={name} maxLength={100} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
            </label>
            <label className="field">
              <span>Anmeldename oder E-Mail</span>
              <input value={login} maxLength={120} onChange={(event) => setLogin(event.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
            </label>
            <label className="field">
              <span>Passwort (mindestens {LOCAL_ADMIN_MIN_PASSWORD} Zeichen)</span>
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" aria-invalid={tooShort || undefined} required />
            </label>
            <label className="field">
              <span>Passwort wiederholen</span>
              <input type="password" value={repeat} onChange={(event) => setRepeat(event.target.value)} autoComplete="new-password" aria-invalid={mismatch || undefined} required />
            </label>
            {tooShort && <p className="field-error">Das Passwort ist noch zu kurz.</p>}
            {mismatch && <p className="field-error">Die beiden Passwörter sind verschieden.</p>}
            {error && <ErrorBox message={error} />}
            <button type="submit" className="button primary big" disabled={!ready || busy}>{busy ? "Einen Moment …" : "Einrichten"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
