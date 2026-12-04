// Basispfad auf dem Server: Liegt eine App unter einem Pfad (PUBLIC_URL=https://merici.schule.example/mathe, apps/merici-alle), nimmt
// der Verteiler davor den Pfad ab; die App sieht weiter "/api/…". Was der Browser direkt ansteuert (Weiterleitungen, Cookie-Pfade,
// <base> in index.html von Unterseiten), braucht den Pfad aber wieder. Gegenstück im Browser: kern/src/basis.ts.

import fs from "node:fs";
import type { Context } from "hono";

/** "" oder z. B. "/mathe" (Pfad aus PUBLIC_URL, ohne Schrägstrich am Ende) */
export function basisPfad(publicUrl: string): string {
  try {
    const pfad = new URL(publicUrl).pathname.replace(/\/+$/, "");
    return /^(\/[A-Za-z0-9._~-]+)*$/.test(pfad) ? pfad : "";
  } catch {
    return "";
  }
}

/** Absoluter Pfad der App → Pfad, wie ihn der Browser braucht ("/" → "/mathe/") */
export const mitBasis = (basis: string, pfad: string): string => (basis && pfad.startsWith("/") && !pfad.startsWith("//") ? basis + pfad : pfad);

/** index.html mit <base href="<Basis>/">: relative Dateien (Vite base "./") stimmen so auch unter /verwaltung/anmelden */
export function indexMitBasis(html: string, basis: string): string {
  if (/<base\s/i.test(html)) return html;
  return html.replace(/<head([^>]*)>/i, `<head$1>\n    <base href="${basis}/" />`);
}

/**
 * SPA-Fallback (Unterseiten wie /verwaltung/anmelden): index.html mit <base>, damit die relativen Dateipfade stimmen.
 * "/" selbst liefert serveStatic unverändert: Dort stimmen die Pfade ohnehin, und ohne <base> bleiben Links wie "#/…"
 * auch bei einer Adresse mit Query (…/?quelle=x) ein Hash-Wechsel statt eines Neuladens.
 */
export function indexSeite(indexFile: string, basis: string): (c: Context) => Promise<Response> {
  return async (c: Context) => {
    if (!fs.existsSync(indexFile)) return c.text("Die Oberfläche wurde noch nicht gebaut (npm run build).", 503);
    return c.html(indexMitBasis(await fs.promises.readFile(indexFile, "utf8"), basis));
  };
}
