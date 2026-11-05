import { useState } from "react";
import type { AppConfig, Role, User } from "@app/src/shared/api-types";
import { api, errorMessage, ISERV_LOGIN_URL } from "@app/src/api";
import { ErrorBox, Loading, Logo } from "./common";
import { profil } from "../shared/profil";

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

        {config && config.sso.enabled && (
          <a className="button primary big login-button" href={ISERV_LOGIN_URL}>{config.sso.label || "Mit IServ anmelden"}</a>
        )}
        {config && !config.sso.enabled && !config.demo && (
          <p className="login-note">Die Anmeldung ist noch nicht eingerichtet. Bitte sag deiner Lehrkraft Bescheid.</p>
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
      </div>
    </main>
  );
}
