// Neue Version der App erkennen: reine Logik ohne Oberfläche (prüfbar ohne Vite), eingerichtet in src/ui/neueVersion.ts.

/** Dateiname des Startskripts in einer gebauten index.html („index-BEAQ6GNc.js“); null = keins gefunden (z. B. unter Vite, Fehlerseite) */
export function startskript(html: string): string | null {
  for (const [tag] of html.matchAll(/<script\b[^>]*>/gi)) {
    if (!/\btype=["']?module\b/i.test(tag)) continue;
    const name = /\bsrc=["']?[^"'\s>]*\/assets\/([^"'\s>/?#]+\.js)/i.exec(tag)?.[1];
    if (name) return name;
  }
  return null;
}

/** Gibt es eine neue Version? Nur wenn beide Startskripte bekannt und verschieden sind. */
export const istNeueVersion = (eigenes: string | null, aktuelles: string | null): boolean =>
  eigenes !== null && aktuelles !== null && eigenes !== aktuelles;

/**
 * Übersichtsseite, auf der Neuladen nichts verliert? Adressen wie in src/ui/router.ts der Apps (in allen Fächern gleich): Startseite,
 * Hausaufgaben, Trainingsplan, Hausaufgabe mit mehreren Teilen. Einträge und Runden darunter (…/e/4-0/5/l2) zählen nicht dazu.
 */
export function istUebersicht(hash: string): boolean {
  const pfad = hash.replace(/^#?\/?/, "").replace(/\?.*$/, "").replace(/\/$/, "");
  return pfad === "" || pfad === "hausaufgaben" || /^(klasse-seite|tp|uebungsseite|hausaufgabe)\/[^/]+$/.test(pfad);
}
