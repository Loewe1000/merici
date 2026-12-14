// Fängt Darstellungsfehler ab (statt weißer Seite) und meldet sie an den Server (landet im Server-Log).
import { Component, type ReactNode } from "react";
import { profil } from "../shared/profil";

/** Was gerade läuft (z. B. aktuelle Aufgabe) – wird jeder Fehlermeldung beigelegt. */
let context: Record<string, string | number | undefined> = {};
export function setErrorContext(next: Record<string, string | number | undefined>) {
  context = next;
}

let sent = 0;
/** Meldet einen Fehler an /api/client-error (höchstens 10 je Seitenaufruf, nie selbst werfend). */
export function reportClientError(error: unknown, where: string) {
  if (sent >= 10) return;
  sent++;
  const err = error instanceof Error ? error : new Error(String(error));
  const body = {
    where,
    message: err.message.slice(0, 500),
    stack: (err.stack ?? "").slice(0, 2000),
    route: location.hash.slice(0, 200),
    context,
    userAgent: navigator.userAgent.slice(0, 200),
  };
  try {
    void fetch("/api/client-error", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: true }).catch(() => undefined);
  } catch {
    /* Melden darf nie selbst scheitern */
  }
}

/** Nach einem Deploy gibt es die nachgeladenen Teile (z. B. Werkstatt) des alten Stands nicht mehr: ein vorher geöffneter
 *  Tab bekommt dann „Failed to fetch dynamically imported module“ (Safari: „Importing a module script failed“). */
export function isStaleChunkError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(message);
}

/** Mit Fachpräfix: unter einer Domain mit Pfaden sehen alle Fächer denselben Speicher */
export const reloadKey = `${profil.storage.dot}.chunk-reload`;
/** Lädt die Seite einmal neu, damit der neue Stand kommt; höchstens einmal je Minute (sonst Schleife, wenn die Datei wirklich fehlt). */
export function reloadForNewVersion(): boolean {
  try {
    const last = Number(sessionStorage.getItem(reloadKey) ?? 0);
    if (Date.now() - last < 60_000) return false;
    sessionStorage.setItem(reloadKey, String(Date.now()));
  } catch {
    return false;
  }
  location.reload();
  return true;
}

let installed = false;
/** Globale Fehler (außerhalb von React-Darstellung) ebenfalls melden. */
export function installGlobalErrorReporting() {
  if (installed) return;
  installed = true;
  // Vite meldet fehlgeschlagenes Nachladen eigens; dann neu laden statt Fehlerseite
  window.addEventListener("vite:preloadError", (event) => {
    if (reloadForNewVersion()) event.preventDefault();
  });
  window.addEventListener("error", (event) => {
    // harmloser Browser-Hinweis (Größe ändert sich während einer ResizeObserver-Runde, z. B. beim Einpassen der Aufgabe) – kein Fehler
    if (!event.error && String(event.message).startsWith("ResizeObserver loop")) return;
    reportClientError(event.error ?? event.message, "window");
  });
  window.addEventListener("unhandledrejection", (event) => reportClientError(event.reason, "promise"));
}

interface Props {
  where: string;
  /** ändert sich der Wert (z. B. Route), wird der Fehlerzustand zurückgesetzt */
  resetKey?: string;
  fallback: (reset: () => void) => ReactNode;
  children: ReactNode;
}

export class ErrorBoundary extends Component<Props, { failed: boolean; key?: string }> {
  state = { failed: false, key: this.props.resetKey };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  static getDerivedStateFromProps(props: Props, state: { failed: boolean; key?: string }) {
    return props.resetKey !== state.key ? { failed: false, key: props.resetKey } : null;
  }

  componentDidCatch(error: unknown) {
    if (isStaleChunkError(error) && reloadForNewVersion()) return;
    reportClientError(error, this.props.where);
  }

  render() {
    return this.state.failed ? this.props.fallback(() => this.setState({ failed: false })) : this.props.children;
  }
}

const objectIds = new WeakMap<object, number>();
let nextObjectId = 1;
/** Kennung je Objekt-Identität: ändert sich der Inhalt (neues Objekt), setzt eine ErrorBoundary ihren Fehlerzustand zurück */
export function objectKey(value: unknown): string {
  if (typeof value !== "object" || value === null) return String(value);
  let id = objectIds.get(value);
  if (!id) { id = nextObjectId++; objectIds.set(value, id); }
  return String(id);
}

/**
 * Ersatz für eine einzelne Darstellung, die sich nicht zeichnen lässt (kaputter Knoten) – der Rest der Seite bleibt bedienbar.
 * In der Werkstatt (Editor, Vorschau) verweist er auf den Prüfbericht, für Kinder (Player, Aufgabenansicht) auf „melden“.
 */
export function BrokenNode({ author, reason }: { author?: boolean; /** genauer Grund (nur für die Werkstatt) */ reason?: string } = {}) {
  const inWorkshop = author ?? (typeof location !== "undefined" && location.hash.startsWith("#/lehrkraft/werkstatt"));
  return (
    <p className="notice notice-error ct-broken" role="alert">
      {inWorkshop
        ? <>Diese Darstellung lässt sich nicht anzeigen{reason ? `: ${reason}` : ". Im Prüfbericht steht, was fehlt."}</>
        : "Diese Darstellung lässt sich gerade nicht anzeigen. Melde die Aufgabe bitte."}
    </p>
  );
}
