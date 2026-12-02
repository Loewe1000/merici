import { useEffect, useState, type FormEvent } from "react";
import type { AppConfig, Role, User } from "@app/src/shared/api-types";
import { api, apiRequest, errorMessage, ISERV_LOGIN_URL } from "@app/src/api";
import { ErrorBox, Loading, Logo } from "./common";
import { MericiZeile } from "./MericiMark";
import { profil } from "../shared/profil";
import { AnmeldeKnoepfe } from "./AnmeldeKnoepfe";
import { clearPendingLoginCode, formatCodeInput, onLoginCodeLink, pendingLoginCode } from "./loginCodeFragment";
import "./login-codes.css";
const codeComplete = (code: string) => [8, 12].includes(code.replace(/-/g, "").length);

export function LoginScreen({ config, configError, notice, onRetryConfig, onLogin }: {
  config: AppConfig | null;
  configError: string | null;
  /** Hinweis nach einer abgebrochenen/fehlgeschlagenen IServ-Anmeldung */
  notice: string | null;
  onRetryConfig: () => void;
  onLogin: (user: User) => void;
}) {
  const [busy, setBusy] = useState<Role | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Code aus dem QR-Link der Anmeldekarte (#code=…, schon aus der Adresse entfernt): Feld ausfüllen, Absenden bleibt beim Kind
  const [fromQr, setFromQr] = useState(() => pendingLoginCode());
  const [codeOpen, setCodeOpen] = useState(fromQr !== null);
  const [code, setCode] = useState(fromQr ?? "");
  const [codeBusy, setCodeBusy] = useState(false);
  // QR-Link bei schon offener Anmeldeseite
  useEffect(() => onLoginCodeLink((next) => { setFromQr(next); setCode(next); setCodeOpen(true); setError(null); }), []);

  async function submitCode(event: FormEvent) {
    event.preventDefault();
    setCodeBusy(true);
    setError(null);
    try {
      // Code nur im Körper der Anfrage, nie in der Adresse
      await apiRequest<{ ok: true }>("POST", "/api/login-code", { code });
      const user = await api.me();
      if (user) { clearPendingLoginCode(); onLogin(user); }
      else setError("Die Anmeldung hat nicht geklappt. Bitte versuch es nochmal.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setCodeBusy(false);
    }
  }

  async function demo(role: Role) {
    setBusy(role);
    setError(null);
    try {
      onLogin(await api.demoLogin(role));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="login">
      <div className="login-card">
        <Logo size="large" />
        {config && config.schoolName && config.schoolName !== profil.name && <p className="login-school">{config.schoolName}</p>}
        <p className="login-lead">{profil.loginLead}</p>

        {notice && <p className="notice notice-info" role="status">{notice}</p>}
        {!config && !configError && <Loading />}
        {configError && <ErrorBox message={configError} onRetry={onRetryConfig} />}

        {/* ein Knopf je Anmeldeanbieter, ohne Anbieter der Hinweis mit Link zur Einrichtung (AnmeldeKnoepfe.tsx) */}
        {config && !codeOpen && (
          <AnmeldeKnoepfe sso={config.sso} setupUrl={config.setupUrl} demo={config.demo} fallbackHref={ISERV_LOGIN_URL} />
        )}
        {config && !codeOpen && (
          <button type="button" className="link-button login-code-link" onClick={() => { setCodeOpen(true); setError(null); }}>
            Mit Anmeldecode anmelden
          </button>
        )}
        {config && codeOpen && (
          <form className="login-code" onSubmit={(event) => void submitCode(event)}>
            <label htmlFor="login-code-input">Anmeldecode von deiner Lehrkraft</label>
            {fromQr && code === fromQr && <p className="login-code-qr" role="status">Der Code von deiner Karte ist schon eingetragen. Tippe auf „Anmelden“.</p>}
            <input
              id="login-code-input"
              className="login-code-input"
              value={code}
              onChange={(event) => setCode(formatCodeInput(event.target.value))}
              placeholder="ACDE-FH34"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              maxLength={14}
              autoFocus={!fromQr}
            />
            <div className="login-code-actions">
              <button type="button" className="button ghost" disabled={codeBusy} onClick={() => { clearPendingLoginCode(); setFromQr(null); setCodeOpen(false); setCode(""); setError(null); }}>Zurück</button>
              <button type="submit" className="button primary" autoFocus={!!fromQr} disabled={codeBusy || !codeComplete(code)}>{codeBusy ? "Einen Moment …" : "Anmelden"}</button>
            </div>
          </form>
        )}

        {config?.demo && (
          <p className="login-demo">
            Demo ausprobieren:{" "}
            <button type="button" className="link-button" disabled={busy !== null} onClick={() => void demo("student")}>
              {busy === "student" ? "Einen Moment …" : "als Schüler:in"}
            </button>
            {" / "}
            <button type="button" className="link-button" disabled={busy !== null} onClick={() => void demo("teacher")}>
              {busy === "teacher" ? "Einen Moment …" : "als Lehrkraft"}
            </button>
          </p>
        )}
        {error && <ErrorBox message={error} />}
        {import.meta.env.DEV && <a className="dev-link" href="#/dev">Entwickler-Vorschau der Eingaben</a>}
        <MericiZeile />
      </div>
    </main>
  );
}
