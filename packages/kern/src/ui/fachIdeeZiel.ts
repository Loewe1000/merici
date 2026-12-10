// Ziel #/fach-idee über die Anmeldung retten. Die Startseite „Fach wählen“ (apps/merici-alle/start) verlinkt auf
// /<fach>/#/fach-idee. Wer noch nicht angemeldet ist, meldet sich dort an. Die Anmeldung mit dem Schulkonto kehrt aber auf
// „/“ zurück, die Adresse ohne #/fach-idee. Darum merkt sich der Tab das Ziel (sessionStorage, 30 Minuten) und springt nach
// der Rückkehr wieder hin (Anmeldung auf derselben Seite: zielNachAnmeldung im onLogin der App). Die Seite selbst (FachIdee.tsx) löscht die Marke, sobald sie angemeldet zu sehen ist.
// Wird beim Start der App geladen (App.tsx), vor dem ersten Lesen der Adresse.

import { profil } from "../shared/profil";

export const FACH_IDEE_HASH = "#/fach-idee";
const KEY = `${profil.storage.dot}.fachIdee`;
const GUELTIG_MS = 30 * 60_000;

function lies(): number | null {
  try {
    const wert = Number(sessionStorage.getItem(KEY));
    return Number.isFinite(wert) && wert > 0 ? wert : null;
  } catch {
    return null;
  }
}

/** Ziel nach einer Anmeldung auf derselben Seite (Code, Demo): #/fach-idee, wenn der Tab dorthin wollte, sonst das übliche Ziel */
export function zielNachAnmeldung(sonst: string): string {
  const seit = lies();
  return seit !== null && Date.now() - seit < GUELTIG_MS ? FACH_IDEE_HASH : sonst;
}

/** Marke löschen (Seite angemeldet gesehen oder woanders hin gegangen) */
export function vergissFachIdee(): void {
  try { sessionStorage.removeItem(KEY); } catch { /* ohne Speicher: nichts zu tun */ }
}

if (typeof window !== "undefined") {
  const hash = window.location.hash;
  if (hash === FACH_IDEE_HASH) {
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch { /* ohne Speicher: kein Rücksprung nach der Anmeldung */ }
  } else {
    const seit = lies();
    if (seit !== null) {
      vergissFachIdee();
      // nur direkt nach der Rückkehr von der Anmeldung (Adresse ohne Ziel), nicht wenn jemand bewusst eine andere Seite öffnet
      if ((hash === "" || hash === "#" || hash === "#/") && Date.now() - seit < GUELTIG_MS) {
        window.history.replaceState(window.history.state, "", FACH_IDEE_HASH);
      }
    }
  }
}
