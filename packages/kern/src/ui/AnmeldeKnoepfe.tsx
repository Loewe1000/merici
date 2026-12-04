// Anmeldeseite: ein Knopf je eingerichtetem Anbieter (GET /api/config → sso.providers; ohne Anbieter aus der Verwaltung der
// eine Knopf wie bisher) und der Hinweis „Noch keine Anmeldung eingerichtet“ mit Link zur Einrichtung (config.setupUrl).
// Zum Einbinden in Login.tsx anstelle des einzelnen IServ-Knopfs und des Hinweises „Die Anmeldung ist noch nicht eingerichtet“:
//   <AnmeldeKnoepfe sso={config.sso} setupUrl={config.setupUrl} demo={config.demo} fallbackHref={ISERV_LOGIN_URL} />
import type { SsoLoginButton } from "../shared/sso-types";
import "./anmeldung.css";
import { mitBasis } from "../basis";

export function AnmeldeKnoepfe({ sso, setupUrl, demo, fallbackHref }: {
  sso: { enabled: boolean; label: string; providers?: SsoLoginButton[] };
  setupUrl?: string;
  demo: boolean;
  /** Adresse des einen Knopfs ohne sso.providers (/auth/iserv/login) */
  fallbackHref: string;
}) {
  const buttons = sso.providers ?? (sso.enabled ? [{ id: "env", label: sso.label || "Mit IServ anmelden", href: fallbackHref }] : []);
  if (buttons.length) {
    return (
      <div className="sso-buttons">
        {buttons.map((button, index) => (
          <a key={button.id} className={"button big login-button " + (index === 0 ? "primary" : "secondary")} href={mitBasis(button.href)}>{button.label}</a>
        ))}
      </div>
    );
  }
  if (demo) return null;
  return (
    <p className="login-note sso-setup">
      Noch keine Anmeldung eingerichtet. Bitte sag deiner Lehrkraft Bescheid.
      {setupUrl && <> <a href={mitBasis(setupUrl)}>{setupUrl === "/einrichtung" ? "Zur Einrichtung" : "Anmeldung als Admin einrichten"}</a></>}
    </p>
  );
}
