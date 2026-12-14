// Sicherheitsbausteine für alle Fächer: Herkunftsprüfung (CSRF, MCP) und Schutzkopf für Antworten ohne HTML.
// Das ist Härtung gegen Fremdseiten, keine Fachgrenze: zwischen Nachbarpfaden derselben Domain ist Sec-Fetch-Site immer
// „same-origin“, und Skript im eigenen Origin setzt den Referer frei.
import type { MiddlewareHandler } from "hono";

export type HerkunftsAngaben = {
  origin?: string | null;
  referer?: string | null;
  secFetchSite?: string | null;
  /** Host der Anfrage (x-forwarded-host oder host) */
  host?: string | null;
};

function hostVon(url: string): string | null {
  try { return new URL(url).host; } catch { return null; }
}

function herkunftPasst(url: string, publicOrigin: string, host: string | null | undefined): boolean {
  let origin: string;
  try { origin = new URL(url).origin; } catch { return false; }
  return origin === publicOrigin || (!!host && hostVon(url) === host);
}

/**
 * Stammt die zustandsändernde Anfrage von der eigenen Seite?
 * Reihenfolge: Sec-Fetch-Site „cross-site“ oder „same-site“ (Nachbar-Subdomain) lehnt immer ab; sonst entscheidet Origin;
 * fehlt Origin, entscheidet der Referer (nur sein Origin, nicht der Pfad). Fehlt alles (Skripte, MCP-Clients ohne Browser), gilt die Anfrage als erlaubt:
 * dort schützen Anmeldung und Schlüssel.
 */
export function herkunftErlaubt(publicOrigin: string, a: HerkunftsAngaben): boolean {
  const site = a.secFetchSite?.trim().toLowerCase();
  if (site === "cross-site" || site === "same-site") return false;
  if (a.origin) return herkunftPasst(a.origin, publicOrigin, a.host);
  if (a.referer) return herkunftPasst(a.referer, publicOrigin, a.host);
  return true;
}

/** Fertige Prüfung für eine öffentliche Adresse; liest die Köpfe aus einer Hono-Anfrage. */
export function herkunftsPruefer(
  publicUrl: string,
  /** streng: nur die öffentliche Adresse zählt, nicht der Host-Kopf (MCP: Schutz gegen DNS-Rebinding, dort ist Host vom Angreifer wählbar) */
  opt: { streng?: boolean } = {},
): (header: (name: string) => string | undefined) => boolean {
  const publicOrigin = new URL(publicUrl).origin;
  return (header) =>
    herkunftErlaubt(publicOrigin, {
      origin: header("origin"),
      referer: header("referer"),
      secFetchSite: header("sec-fetch-site"),
      host: opt.streng ? null : (header("x-forwarded-host") ?? header("host")),
    });
}

/** Antworten, die Skripte sind (Service-Worker, Web-Worker, Module): ein CSP-Kopf würde deren eigene Anfragen sperren. */
function istSkript(contentType: string): boolean {
  return /^(text|application)\/(x-)?(javascript|ecmascript)\b/i.test(contentType);
}

/** Schutzkopf für alles, was kein HTML ist (Bilder wie SVG, XML, PDF, JSON, Downloads): kein Skript, kein Rahmen. */
export const NICHT_HTML_CSP = "default-src 'none'; style-src 'unsafe-inline'; sandbox; frame-ancestors 'none'";

/** Für PDF ohne `sandbox`: Chrome zeigt sonst den eingebauten Betrachter nicht (PDF-Anhänge kommen ohnehin als Download). */
export const PDF_CSP = "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'";

/**
 * Setzt auf Antworten ohne text/html einen eigenen CSP-Kopf und nosniff. Ausgenommen: JavaScript (sw.js, Worker unter /assets),
 * Weiterleitungen (3xx) und Antworten, die schon einen eigenen CSP-Kopf haben.
 */
export function nichtHtmlSicherheit(): MiddlewareHandler {
  return async (c, next) => {
    await next();
    const res = c.res;
    if (res.status >= 300 && res.status < 400) return;
    const typ = res.headers.get("content-type") ?? "";
    if (typ.toLowerCase().startsWith("text/html") || istSkript(typ)) return;
    if (res.headers.has("content-security-policy")) return;
    c.header("Content-Security-Policy", /^application\/pdf\b/i.test(typ) ? PDF_CSP : NICHT_HTML_CSP);
    c.header("X-Content-Type-Options", "nosniff");
  };
}
