// Fächer nur für Plattform-Admins (FAECHER_NUR_ADMIN, faecher.mjs): die Teile der Sperre im Verteiler. Er fragt vor jeder Weiterleitung an ein
// gesperrtes Fach die offenen Fächer mit Konto-Sitzung intern, ob der Browser gerade Plattform-Admin ist
// (packages/kern/server/konto/plattform-admin-intern.ts). Ein Ja genügt. Alles andere (kein Cookie, Fehler, Zeitüberschreitung, kein Fach zum
// Fragen) heißt gesperrt. Ohne Abhängigkeiten (nur Node), wie der Verteiler.

import crypto from "node:crypto";

export const PRUEF_PFAD = "/api/konto/intern/plattform-admin";
/** Name des Konto-Cookies ohne und mit Secure (kontoCookieName in packages/kern/server/konto/schalter.ts); jedes Fach liest nur seinen */
const KONTO_COOKIES = ["mer_session", "__Host-mer_session"];

/**
 * Der Teil des Cookie-Headers, den die Prüfung sehen darf: nur das Konto-Cookie, keine Fach-Cookies. Null (nicht fragen, gesperrt), wenn es
 * fehlt, leer oder überlang ist oder ein Name doppelt vorkommt (untergeschobenes Cookie, wie beim Cookie-Wächter der Fächer).
 */
export function kontoCookieWeitergabe(header) {
  const gefunden = new Map();
  for (const teil of String(header ?? "").split(";")) {
    const gleich = teil.indexOf("=");
    const name = (gleich < 0 ? teil : teil.slice(0, gleich)).trim();
    if (!KONTO_COOKIES.includes(name)) continue;
    const wert = gleich < 0 ? "" : teil.slice(gleich + 1).trim();
    if (gefunden.has(name) || !wert || wert.length > 200) return null;
    gefunden.set(name, wert);
  }
  return gefunden.size ? [...gefunden].map(([n, w]) => `${n}=${w}`).join("; ") : null;
}

/**
 * Liefert die Prüfung `(cookieHeader) => Promise<{ admin, setCookies }>`. `ports`: interne Ports der Fächer, die gefragt werden. Antworten
 * gelten höchstens `merkMs` (Schlüssel nur als Hash des Cookies, höchstens `merkMax` Einträge); gleichzeitige Anfragen eines Browsers fragen
 * einmal. `setCookies` sind die Cookie-Zeilen der Fächer (verlängerte oder beendete Sitzung) und gehören in die Antwort an den Browser; sie
 * werden nie gemerkt.
 */
export function erzeugeAdminPruefung({ ports, kontoIntern, holen = fetch, fristMs = 3000, merkMs = 10_000, merkMax = 500, jetzt = Date.now }) {
  const gemerkt = new Map();
  const gesperrt = () => ({ admin: false, setCookies: [] });

  async function frage(cookie) {
    const antworten = await Promise.all(ports.map(async (port) => {
      let setCookies = [];
      try {
        const r = await holen(`http://127.0.0.1:${port}${PRUEF_PFAD}`, { headers: { "x-konto-intern": kontoIntern, cookie }, redirect: "manual", signal: AbortSignal.timeout(fristMs) });
        setCookies = r.headers.getSetCookie();
        if (r.status !== 200) {
          await r.body?.cancel();
          return { fehler: true, admin: false, setCookies };
        }
        return { fehler: false, admin: (await r.json()).admin === true, setCookies };
      } catch {
        return { fehler: true, admin: false, setCookies };
      }
    }));
    return {
      fehler: antworten.some((a) => a.fehler),
      admin: antworten.some((a) => a.admin),
      setCookies: [...new Set(antworten.flatMap((a) => a.setCookies))],
    };
  }

  return async function pruefe(cookieHeader) {
    const cookie = kontoCookieWeitergabe(cookieHeader);
    if (!cookie || !ports.length || !kontoIntern) return gesperrt();
    const schluessel = crypto.createHash("sha256").update(cookie).digest("hex");
    const da = gemerkt.get(schluessel);
    if (da && da.bis > jetzt()) return { admin: await da.admin, setCookies: [] };
    const laeuft = frage(cookie);
    const eintrag = { bis: jetzt() + merkMs, admin: laeuft.then((e) => e.admin) };
    gemerkt.delete(schluessel);
    while (gemerkt.size >= merkMax) gemerkt.delete(gemerkt.keys().next().value);
    gemerkt.set(schluessel, eintrag);
    const ergebnis = await laeuft;
    // ein Nein, bei dem ein Fach nicht geantwortet hat, nicht merken: beim nächsten Aufruf neu fragen
    if (!ergebnis.admin && ergebnis.fehler && gemerkt.get(schluessel) === eintrag) gemerkt.delete(schluessel);
    return { admin: ergebnis.admin, setCookies: ergebnis.setCookies };
  };
}

export const SPERR_TEXT = "Diese Seite gibt es nicht, oder du bist nicht angemeldet.";
const SPERR_SEITE = `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Seite nicht gefunden</title><body style="font:16px/1.5 system-ui,sans-serif;max-width:32rem;margin:2rem auto;padding:0 1rem"><h1>Seite nicht gefunden</h1><p>${SPERR_TEXT}</p><p><a href="/">Zur Startseite</a></p></body></html>`;

/** Ruft hier ein Browser eine Seite auf (dann die kleine Seite), nicht die Schnittstelle oder eine Datei? `pfad` ist der Pfad im Fach. */
export function istSeite(methode, pfad) {
  if (methode !== "GET" && methode !== "HEAD") return false;
  if (/^\/(api|mcp)(\/|$)/i.test(pfad)) return false;
  const letztes = pfad.slice(pfad.lastIndexOf("/") + 1);
  return !letztes.includes(".") || letztes.endsWith(".html");
}

/** 404 für ein gesperrtes Fach: Seiten mit Hinweis und Link zur Startseite, Schnittstelle und Dateien wie jeder unbekannte Pfad */
export function sperrAntwort(req, res, pfad, setCookies, kopf) {
  const seite = istSeite(req.method, pfad);
  res.writeHead(404, {
    "Content-Type": seite ? "text/html; charset=utf-8" : "text/plain; charset=utf-8", "Cache-Control": "no-store",
    ...(setCookies.length ? { "Set-Cookie": setCookies } : {}), ...kopf,
  });
  res.end(req.method === "HEAD" ? undefined : seite ? SPERR_SEITE : "Nicht gefunden.");
}

/**
 * Kopfzeilen (rawHeaders) einer Antwort eines gesperrten Fachs an einen Admin: nie zwischenspeichern, dazu die Cookie-Zeilen der Prüfung.
 * Diese stehen VOR denen des Fachs: Bei gleichem Namen gilt im Browser die letzte Zeile, und das Fach ist neuer (Anmeldung stellt ein neues
 * Konto-Cookie aus, während die Prüfung noch das alte verlängert hat).
 */
export function privateKopfzeilen(rohe, setCookies) {
  const kopf = [];
  for (const zeile of setCookies) kopf.push("Set-Cookie", zeile);
  for (let i = 0; i < rohe.length; i += 2) if (!/^(cache-control|expires)$/i.test(rohe[i])) kopf.push(rohe[i], rohe[i + 1]);
  kopf.push("Cache-Control", "private, no-store");
  return kopf;
}
