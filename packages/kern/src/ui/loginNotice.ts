// Hinweis nach einem Anmeldefehler: Der Server leitet mit ?anmeldung=<code> auf die Startseite zurück (server/oidc.ts),
// die Oberfläche zeigt den Text und entfernt den Parameter aus der Adresse. Gleich in allen Apps.

import { GESPERRT_TEXT } from "../shared/anmelde-hinweise.ts";

export const LOGIN_MESSAGES: Record<string, string> = {
  abgebrochen: "Die Anmeldung wurde abgebrochen. Du kannst es einfach nochmal versuchen.",
  abgelaufen: "Die Anmeldung hat zu lange gedauert. Bitte versuch es nochmal.",
  fehler: "Bei der Anmeldung ist etwas schiefgelaufen. Bitte versuch es nochmal.",
  "cookie-doppelt": "Dein Browser schickt zwei gleiche Anmelde-Cookies mit. Bitte versuch es gleich nochmal. Hilft das nicht: Lösche bitte nur die Cookies dieser Seite, nicht die Website-Daten.",
  gesperrt: GESPERRT_TEXT,
  "stille-nein": "Das Öffnen ohne neue Anmeldung hat nicht geklappt. Bitte klick auf „Mit IServ anmelden“.",
  "stille-person": "Auf diesem Gerät hat sich inzwischen jemand anderes angemeldet. Bitte melde dich neu an.",
  "iserv-nicht-erreichbar": "IServ ist gerade nicht erreichbar. Bitte versuch es später nochmal.",
};

/** Liest ?anmeldung=… (vom Server nach einem Anmeldefehler) und entfernt den Parameter aus der Adresse. */
export function takeLoginNotice(): string | null {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("anmeldung");
  if (code === null) return null;
  params.delete("anmeldung");
  const query = params.toString();
  window.history.replaceState(window.history.state, "", window.location.pathname + (query ? "?" + query : "") + window.location.hash);
  return LOGIN_MESSAGES[code] ?? LOGIN_MESSAGES.fehler;
}
