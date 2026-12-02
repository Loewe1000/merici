// Anmeldecode aus dem QR-Link der Anmeldekarte (…/#code=ACDE-FH34-KMNP): gleich beim Laden der Seite lesen und das
// Fragment sofort aus der Adresse entfernen, bevor Router oder Verlauf (returnTo.ts) es sehen. Die Anmeldeseite
// (Login.tsx) füllt damit das Code-Feld aus; angemeldet wird erst, wenn das Kind auf „Anmelden“ tippt.
// Wird vor returnTo.ts ausgewertet (dort importiert), damit der Code nicht im gemerkten Verlauf landet.

/** Eingabe des Anmeldecodes: Großbuchstaben, nur Buchstaben und Ziffern, Bindestrich nach je vier Zeichen
 *  (Tagescode 8 Zeichen, Dauercode 12) */
export function formatCodeInput(raw: string): string {
  const plain = raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
  return plain.match(/.{1,4}/g)?.join("-") ?? "";
}

/** „#code=…“ → formatierter Code, sonst null */
export function parseCodeFragment(hash: string): string | null {
  const match = /^#code=([^&]*)/.exec(hash);
  if (!match) return null;
  let raw = match[1];
  try { raw = decodeURIComponent(raw); } catch { /* kaputt kodiert: so nehmen, wie es ist */ }
  const code = formatCodeInput(raw);
  return code || null;
}

interface LocationLike { hash: string; pathname: string; search: string }
interface HistoryLike { state: unknown; replaceState(data: unknown, unused: string, url?: string): void }

/** Code aus der Adresse lesen und das Fragment entfernen (ersetzt den Eintrag, kein neuer im Verlauf) */
export function takeCodeFragment(loc: LocationLike, history: HistoryLike): string | null {
  if (!loc.hash.startsWith("#code=")) return null;
  const code = parseCodeFragment(loc.hash);
  try { history.replaceState(history.state, "", loc.pathname + loc.search); } catch { /* sehr alte Browser */ }
  return code;
}

let pending: string | null = null;
const listeners = new Set<(code: string) => void>();

function capture() {
  const code = takeCodeFragment(window.location, window.history);
  if (code === null) return;
  pending = code;
  for (const listener of [...listeners]) listener(code);
}

if (typeof window !== "undefined") {
  capture();
  // Seite war schon offen (Link im selben Tab): auch beim Wechsel des Fragments; dieser Listener ist vor dem von
  // returnTo.ts und dem Router angemeldet und entfernt das Fragment, bevor sie es lesen
  window.addEventListener("hashchange", capture);
}

/** Code aus dem QR-Link, falls die Seite so geöffnet wurde (bleibt bis clearPendingLoginCode) */
export const pendingLoginCode = () => pending;
/** nach erfolgreicher Anmeldung oder „Zurück“: nicht noch einmal vorschlagen */
export function clearPendingLoginCode() { pending = null; }
/** Benachrichtigung, wenn bei offener Seite ein neuer QR-Link geöffnet wird; gibt die Abmeldung zurück */
export function onLoginCodeLink(listener: (code: string) => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
