// Cookie-Wächter (Plan einheitliche Anmeldung, 2.3): Eine Kern-Middleware prüft den rohen Cookie-Header auf doppelte Namen des
// Fach-Cookies (und, ohne Secure, des Konto-Cookies). Zwei Cookies gleichen Namens entstehen, wenn ein fremder Pfad oder eine
// fremde Subdomain ein Cookie untergeschoben hat (Cookie-Tossing): Der Browser schickt beide, welches der Server zuerst liest, ist
// Zufall. Deshalb gilt eine Anfrage mit Duplikat als abgemeldet (loadSession liefert niemanden, kein Wert wird benutzt), und die
// Antwort löscht das Cookie für alle bekannten Pfade und die Domain-Varianten des Servers. Ein Cookie auf einem anderen Pfad kann der
// Server nicht löschen: Dann bleibt die Person ausgesperrt, bis der Browser es löscht (sichere Seite: Aussperren statt Fremdzugriff).
// Bei Anmeldungen (Code, Einladung, lokaler Admin, Demo, IServ-Rückkehr) bricht der Login mit einem Hinweis ab, denn ein untergeschobenes
// Cookie auf einem längeren Pfad würde die frisch ausgestellte Sitzung überdecken.
//
// Wirksam nur mit KONTO_SITZUNG=an im Fach (sonst läuft nichts anders als vorher). Ohne Laufzeit-Import von @app.

import type { Context, MiddlewareHandler } from "hono";
import type { DatabaseSync } from "node:sqlite";
import { basisPfad } from "../basis.ts";
import { HttpError } from "../errors.ts";
import { kontoFach } from "./db.ts";
import { FACH_COOKIES, kontoCookieName, kontoSitzungAn } from "./schalter.ts";

const MARKE = "kontoCookieDuplikat";
/** höchstens eine Protokollzeile je Minute (ein untergeschobenes Cookie träfe sonst jede Anfrage) */
let letzteWarnung = 0;

/** Hinweis an die Person (kein Gedankenstrich, Du-Form): „Website-Daten löschen“ löschte auch ungesendete Ergebnisse und Entwürfe */
export const COOKIE_DUPLIKAT_HINWEIS =
  "Dein Browser schickt zwei gleiche Anmelde-Cookies mit. Wir haben versucht, sie zu löschen. Bitte versuch es gleich nochmal. " +
  "Hilft das nicht: Lösche bitte nur die Cookies dieser Seite, nicht die Website-Daten, sonst gehen noch nicht gesendete Ergebnisse verloren.";

/** Namen aus der Liste, die im rohen Cookie-Header mehr als einmal vorkommen */
export function doppelteCookies(header: string | null | undefined, namen: readonly string[]): string[] {
  if (!header) return [];
  const zaehler = new Map<string, number>();
  for (const teil of header.split(";")) {
    const gleich = teil.indexOf("=");
    const name = (gleich < 0 ? teil : teil.slice(0, gleich)).trim();
    if (namen.includes(name)) zaehler.set(name, (zaehler.get(name) ?? 0) + 1);
  }
  return namen.filter((n) => (zaehler.get(n) ?? 0) > 1);
}

/** Pfade, für die die Antwort ein doppeltes Cookie löscht: Wurzel, Basispfad des Fachs und die plausiblen Unterpfade (Runde 6) */
export function loeschPfade(basis: string): string[] {
  const b = basis.replace(/\/+$/, "");
  const pfade = ["/", b, `${b}/`, `${b}/api`, `${b}/auth`, `${b}/auth/iserv`, `${b}/api/auth`].map((p) => (p === "" ? "/" : p));
  return [...new Set(pfade)];
}

/**
 * Domain-Varianten, die der Server kennt: nur der Host (undefined), der Host selbst als Domain und die Elterndomain (ab drei
 * Namensteilen, nie für IP-Adressen und localhost, nie eine Domain aus nur zwei Teilen wie „schule.de“).
 */
export function domainVarianten(publicUrl: string): Array<string | undefined> {
  let host = "";
  try { host = new URL(publicUrl).hostname.toLowerCase(); } catch { return [undefined]; }
  if (!host || host === "localhost" || /^[\d.]+$/.test(host) || host.includes(":")) return [undefined];
  const teile = host.split(".");
  if (teile.length < 2) return [undefined];
  const varianten: Array<string | undefined> = [undefined, host];
  if (teile.length >= 3) varianten.push(teile.slice(1).join("."));
  return varianten;
}

/** true, wenn der Wächter für diese Anfrage ein doppeltes Cookie festgestellt hat */
export function istCookieDuplikat(c: Context): boolean {
  return (c as Context<{ Variables: Record<string, unknown> }>).get(MARKE) === true;
}

/** Login-Routen rufen das vor dem Verbrauchen eines Codes auf: bei doppeltem Cookie bricht die Anmeldung mit einem Hinweis ab */
export function weigereBeiCookieDuplikat(c: Context) {
  if (istCookieDuplikat(c)) throw new HttpError(409, COOKIE_DUPLIKAT_HINWEIS);
}

function loeschZeile(name: string, pfad: string, domain: string | undefined, secure: boolean): string {
  return `${name}=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=${pfad}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}${domain ? `; Domain=${domain}` : ""}`;
}

/**
 * Hängt der Antwort Lösch-Zeilen für das Cookie `name` an: auf allen bekannten Pfaden des Fachs (Wurzel, Basispfad, plausible Unterpfade)
 * und mit den Domain-Varianten des Servers. `wurzel`: auch Path=/ ohne Domain (Abmelden). Beim Login false: Dort setzt die Antwort selbst
 * ein neues Cookie genau auf diesem Pfad, und ein Löschen davor würde es wieder entfernen. Ohne publicUrl (Tests, Einzelbetrieb ohne
 * Angabe) bleibt es bei Path=/. Wirkt nur, wo die Konto-Sitzung eingeschaltet ist (der Aufrufer prüft das).
 */
export function loescheCookieUeberall(c: Context, name: string, opt: { publicUrl?: string; secure: boolean; wurzel: boolean }) {
  const url = opt.publicUrl ?? "";
  for (const pfad of loeschPfade(basisPfad(url))) {
    for (const domain of domainVarianten(url)) {
      if (pfad === "/" && !domain && !opt.wurzel) continue;
      c.header("Set-Cookie", loeschZeile(name, pfad, domain, opt.secure), { append: true });
    }
  }
}

/** Löscht die Fach-Cookies der anderen Fächer (Path=/, ohne und mit den Domain-Varianten) beim Abmelden: die Konto-Sitzung gilt für alle Fächer */
export function loescheFremdeFachCookies(c: Context, eigen: string, opt: { publicUrl?: string; secure: boolean }) {
  for (const name of FACH_COOKIES) {
    if (name === eigen) continue;
    for (const domain of domainVarianten(opt.publicUrl ?? "")) c.header("Set-Cookie", loeschZeile(name, "/", domain, opt.secure), { append: true });
  }
}

/** Hat die Antwort selbst ein Cookie dieses Namens mit Wert gesetzt (Path=/ ohne Domain)? Dann darf der Wächter es nicht wieder löschen. */
function setztNeuesCookie(res: Response, name: string): boolean {
  return res.headers.getSetCookie().some((z) => z.startsWith(`${name}=`) && !z.startsWith(`${name}=;`) && !/;\s*Max-Age=0/i.test(z) && !/;\s*Domain=/i.test(z));
}

export interface WaechterOptionen {
  db: DatabaseSync;
  /** Name des Fach-Cookies (serverProfil.cookies.session) */
  fachCookie: string;
  publicUrl: string;
  secure: boolean;
}

export function kontoCookieWaechter({ db, fachCookie, publicUrl, secure }: WaechterOptionen): MiddlewareHandler {
  const pfade = loeschPfade(basisPfad(publicUrl));
  const domains = domainVarianten(publicUrl);
  // __Host- lässt kein zweites Cookie zu (der Browser lehnt Domain und fremde Pfade ab), nur die Variante ohne Präfix kann doppelt ankommen
  const namen = secure ? [fachCookie] : [fachCookie, kontoCookieName(false)];
  return async (c, next) => {
    const fach = kontoFach(db);
    if (!fach || !kontoSitzungAn(fach)) return next();
    const doppelt = doppelteCookies(c.req.header("cookie"), namen);
    if (!doppelt.length) return next();
    (c as Context<{ Variables: Record<string, unknown> }>).set(MARKE, true);
    await next();
    for (const name of doppelt) {
      for (const pfad of pfade) {
        for (const domain of domains) {
          if (pfad === "/" && !domain && setztNeuesCookie(c.res, name)) continue;
          c.res.headers.append("Set-Cookie", loeschZeile(name, pfad, domain, secure));
        }
      }
    }
    const jetzt = Date.now();
    if (jetzt - letzteWarnung > 60_000) {
      letzteWarnung = jetzt;
      console.warn(`[konto] Doppeltes Cookie „${doppelt.join("“, „")}“ in einer Anfrage: Anfrage gilt als abgemeldet, Cookie wird gelöscht.`);
    }
  };
}
