// Cookie-Wächter (server/konto/cookie-waechter.ts, Plan 2.3 und 3.8, Paket 6b): doppelte Fach-Cookies auf beliebigen engeren Unterpfaden gelten als
// abgemeldet, ein Login bricht mit 409 ab, die Antwort löscht die bekannten Pfade samt Domain-Varianten, Pfad-Betrieb, Secure gegen Nicht-Secure
// (nur ohne Secure kann mer_session doppelt ankommen), Schalter aus oder ohne Schicht: der Wächter gilt nicht. Mit einem kleinen Cookie-Glas
// (Pfade, Max-Age=0, Sendereihenfolge: längerer Pfad zuerst) und ohne @app.
//   npx tsx --test packages/kern/server/tests/konto-cookie-waechter.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { setCookie } from "hono/cookie";
import { DatabaseSync } from "node:sqlite";
import { HttpError } from "../errors.ts";
import {
  COOKIE_DUPLIKAT_HINWEIS, domainVarianten, doppelteCookies, istCookieDuplikat, kontoCookieWaechter, loeschPfade, weigereBeiCookieDuplikat,
} from "../konto/cookie-waechter.ts";
import { FACH_COOKIES, kontoCookieName } from "../konto/schalter.ts";
import { ALLE_FAECHER, fachMitKonto, neueGesamtdatei } from "./konto-hilfe.ts";

const FACH = "mm_session";
const URL_PFAD = "https://schule.example.org/mathe";
const AN = { KONTO_SCHICHT: "an", KONTO_SITZUNG: "an", FAECHER: ALLE_FAECHER };

/** Umgebung setzen, einen Block laufen lassen, danach zurücksetzen (der Wächter liest die Schalter bei jeder Anfrage) */
async function mitUmgebung<T>(env: Record<string, string | undefined>, f: () => Promise<T>): Promise<T> {
  const alt: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { alt[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { return await f(); } finally { for (const k of Object.keys(alt)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
}

/** Eine kleine App hinter dem Wächter: /ich meldet die Marke, /login bricht bei Duplikat ab und setzt sonst ein neues Cookie, /neu setzt immer eines */
function app(opt: { publicUrl?: string; secure?: boolean; db?: DatabaseSync; fach?: string } = {}) {
  const db = opt.db ?? fachMitKonto(neueGesamtdatei(), opt.fach ?? "mathe");
  const a = new Hono();
  a.use("*", kontoCookieWaechter({ db, fachCookie: FACH, publicUrl: opt.publicUrl ?? URL_PFAD, secure: opt.secure ?? true }));
  a.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message }, e.status) : c.json({ error: "intern" }, 500)));
  a.get("/ich", (c) => c.json({ duplikat: istCookieDuplikat(c) }));
  a.post("/login", (c) => {
    weigereBeiCookieDuplikat(c);
    setCookie(c, FACH, "neu", { path: "/", httpOnly: true, sameSite: "Lax", secure: opt.secure ?? true });
    return c.json({ ok: true });
  });
  // setzt auch bei Duplikat ein neues Cookie (wie ein Login, der den Abbruch nicht kennt): der Wächter darf es nicht wieder löschen
  a.post("/neu", (c) => { setCookie(c, FACH, "neu", { path: "/", httpOnly: true, sameSite: "Lax", secure: opt.secure ?? true }); return c.json({ ok: true }); });
  return a;
}

/** Zeilen der Antwort, die das Cookie `name` löschen */
const loeschZeilen = (r: Response, name: string) => r.headers.getSetCookie().filter((z) => z.startsWith(`${name}=;`) && /Max-Age=0/i.test(z));
const attribut = (zeile: string, name: string) => new RegExp(`;\\s*${name}=([^;]*)`, "i").exec(zeile)?.[1];

// ---------------------------------------------------------------------------------------------------------------------------------
// Cookie-Glas: ein Browser mit Cookies je (Name, Pfad, Domain); Max-Age=0 löscht genau den Eintrag mit gleichem Namen, Pfad und gleicher Domain

class Glas {
  readonly eintraege = new Map<string, { name: string; wert: string; pfad: string; domain: string }>();
  setze(name: string, wert: string, pfad = "/", domain = "") { this.eintraege.set(`${name}|${pfad}|${domain}`, { name, wert, pfad, domain }); }
  nimm(r: Response) {
    for (const zeile of r.headers.getSetCookie()) {
      const [paar, ...rest] = zeile.split(";");
      const gleich = paar.indexOf("=");
      const name = paar.slice(0, gleich).trim();
      const wert = paar.slice(gleich + 1).trim();
      const pfad = attribut(zeile, "Path") ?? "/";
      const domain = (attribut(zeile, "Domain") ?? "").toLowerCase();
      if (rest.some((x) => /^\s*max-age=0\s*$/i.test(x))) this.eintraege.delete(`${name}|${pfad}|${domain}`); else this.setze(name, wert, pfad, domain);
    }
  }
  /** Cookie-Kopf für eine Adresse im Browser: alle Cookies, deren Pfad ein Präfix ist, der längste Pfad zuerst (RFC 6265) */
  kopf(browserPfad: string): string {
    const passt = (p: string) => p === "/" || browserPfad === p || browserPfad.startsWith(p.endsWith("/") ? p : `${p}/`);
    return [...this.eintraege.values()].filter((e) => passt(e.pfad)).sort((x, y) => y.pfad.length - x.pfad.length).map((e) => `${e.name}=${e.wert}`).join("; ");
  }
  hat(name: string, pfad: string, domain = ""): boolean { return this.eintraege.has(`${name}|${pfad}|${domain}`); }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Reine Hilfen

test("doppelteCookies: nur Namen aus der Liste, die im rohen Kopf mehr als einmal vorkommen; ähnliche Namen und Werte zählen nicht", () => {
  assert.deepEqual(doppelteCookies("mm_session=a; mm_session=b", [FACH]), [FACH]);
  assert.deepEqual(doppelteCookies("mm_session=a; ae_session=b; mm_session=c", [FACH, "ae_session"]), [FACH]);
  assert.deepEqual(doppelteCookies("mm_session=a", [FACH]), []);
  assert.deepEqual(doppelteCookies("xmm_session=a; mm_session=b; mm_sessionx=c", [FACH]), [], "andere Namen sind kein Duplikat");
  assert.deepEqual(doppelteCookies("andere=mm_session=1; andere2=mm_session=2", [FACH]), [], "ein Wert mit dem Namen darin zählt nicht");
  assert.deepEqual(doppelteCookies("  mm_session = a ;mm_session=b", [FACH]), [FACH], "Leerzeichen um den Namen");
  assert.deepEqual(doppelteCookies("", [FACH]), []);
  assert.deepEqual(doppelteCookies(null, [FACH]), []);
  assert.deepEqual(doppelteCookies(undefined, [FACH]), []);
  assert.deepEqual(doppelteCookies("mm_session=a; mm_session=b; mm_session=c", [FACH]), [FACH], "ein Name, auch bei dreimal");
  assert.deepEqual(doppelteCookies("a=1; a=2", []), []);
});

test("loeschPfade: Wurzel, Basispfad (mit und ohne Schrägstrich) und die plausiblen Unterpfade; ohne Basispfad die Wurzel nur einmal", () => {
  assert.deepEqual(loeschPfade("/mathe").sort(), ["/", "/mathe", "/mathe/", "/mathe/api", "/mathe/api/auth", "/mathe/auth", "/mathe/auth/iserv"].sort());
  assert.deepEqual(loeschPfade("/mathe/"), loeschPfade("/mathe"), "ein Schrägstrich am Ende ändert nichts");
  assert.deepEqual(loeschPfade("").sort(), ["/", "/api", "/api/auth", "/auth", "/auth/iserv"], "ohne Basispfad: Wurzel (einmal) und die Unterpfade");
  assert.equal(new Set(loeschPfade("/mathe")).size, loeschPfade("/mathe").length, "keine Dubletten");
});

test("domainVarianten: nur Host, Host selbst und Elterndomain (ab drei Teilen); nie für localhost, IP oder eine Domain aus zwei Teilen als Eltern", () => {
  assert.deepEqual(domainVarianten("https://schule.example.org/mathe"), [undefined, "schule.example.org", "example.org"]);
  assert.deepEqual(domainVarianten("https://schule.example/mathe"), [undefined, "schule.example"], "zwei Teile: keine Elterndomain wie „example“");
  assert.deepEqual(domainVarianten("http://localhost:5173"), [undefined]);
  assert.deepEqual(domainVarianten("http://127.0.0.1:3000"), [undefined]);
  assert.deepEqual(domainVarianten("http://[::1]:3000"), [undefined]);
  assert.deepEqual(domainVarianten(""), [undefined]);
  assert.deepEqual(domainVarianten("kein url"), [undefined]);
  assert.deepEqual(domainVarianten("https://HOCHGESCHRIEBEN.example.org"), [undefined, "hochgeschrieben.example.org", "example.org"]);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Die Middleware

test("Duplikat: die Anfrage gilt als markiert, die Antwort löscht alle bekannten Pfade mit den Domain-Varianten (7 Pfade mal 3 Domains)", async () => {
  await mitUmgebung(AN, async () => {
    const a = app();
    const r = await a.request("/ich", { headers: { cookie: "mm_session=alt; mm_session=fremd" } });
    assert.deepEqual(await r.json(), { duplikat: true });
    const zeilen = loeschZeilen(r, FACH);
    assert.equal(zeilen.length, 7 * 3, "21 Lösch-Zeilen");
    const pfade = new Set(zeilen.map((z) => attribut(z, "Path")));
    assert.deepEqual([...pfade].sort(), loeschPfade("/mathe").sort());
    assert.deepEqual(new Set(zeilen.map((z) => attribut(z, "Domain") ?? "")), new Set(["", "schule.example.org", "example.org"]));
    for (const z of zeilen) {
      assert.match(z, /HttpOnly/);
      assert.match(z, /SameSite=Lax/);
      assert.match(z, /;\s*Secure/, "mit Secure-Betrieb tragen die Lösch-Zeilen Secure");
      assert.match(z, /Expires=Thu, 01 Jan 1970/);
    }
    // ohne Duplikat nichts
    const ohne = await a.request("/ich", { headers: { cookie: "mm_session=nur-eins" } });
    assert.deepEqual(await ohne.json(), { duplikat: false });
    assert.equal(ohne.headers.getSetCookie().length, 0, "ohne Duplikat keine Zeile");
    const keins = await a.request("/ich");
    assert.deepEqual(await keins.json(), { duplikat: false });
    assert.equal(keins.headers.getSetCookie().length, 0);
  });
});

test("Login mit Duplikat bricht mit 409 und dem Hinweis ab, setzt kein Cookie und löscht die bekannten Pfade; ohne Duplikat läuft er", async () => {
  await mitUmgebung(AN, async () => {
    const a = app();
    const r = await a.request("/login", { method: "POST", headers: { cookie: "mm_session=a; mm_session=b" } });
    assert.equal(r.status, 409);
    const body = (await r.json()) as { error: string };
    assert.equal(body.error, COOKIE_DUPLIKAT_HINWEIS);
    assert.doesNotMatch(body.error, /—| – /, "keine Gedankenstriche");
    assert.match(body.error, /nur die Cookies dieser Seite/);
    assert.ok(!r.headers.getSetCookie().some((z) => z.startsWith(`${FACH}=neu`)), "kein neues Cookie");
    assert.equal(loeschZeilen(r, FACH).length, 21);

    const ok = await a.request("/login", { method: "POST", headers: { cookie: "mm_session=eins" } });
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.getSetCookie().length, 1);
    assert.ok(ok.headers.getSetCookie()[0].startsWith(`${FACH}=neu`));
  });
});

test("ein in der Antwort neu gesetztes Cookie (Path=/ ohne Domain) wird nicht wieder gelöscht, die anderen Pfade schon", async () => {
  await mitUmgebung(AN, async () => {
    const r = await app().request("/neu", { method: "POST", headers: { cookie: "mm_session=a; mm_session=b" } });
    const zeilen = r.headers.getSetCookie();
    assert.equal(zeilen.filter((z) => z.startsWith(`${FACH}=neu`)).length, 1);
    const wurzelOhneDomain = loeschZeilen(r, FACH).filter((z) => attribut(z, "Path") === "/" && attribut(z, "Domain") === undefined);
    assert.equal(wurzelOhneDomain.length, 0, "Path=/ ohne Domain bleibt dem neuen Cookie");
    assert.equal(loeschZeilen(r, FACH).length, 21 - 1, "alle übrigen Kombinationen werden gelöscht");
    // mit Domain auf Path=/ ist ein anderes Cookie und wird gelöscht
    assert.ok(loeschZeilen(r, FACH).some((z) => attribut(z, "Path") === "/" && attribut(z, "Domain") === "example.org"));
  });
});

test("Cookie-Glas: ein untergeschobenes Cookie auf /mathe/api und /mathe/auth/iserv wird mit der Antwort gelöscht, danach geht ein Login; ein unbekannter Pfad sperrt aus", async () => {
  await mitUmgebung(AN, async () => {
    const a = app();
    for (const fremderPfad of ["/mathe/api", "/mathe/auth/iserv", "/mathe", "/mathe/api/auth"]) {
      const glas = new Glas();
      glas.setze(FACH, "echt", "/");
      glas.setze(FACH, "untergeschoben", fremderPfad);
      // ein Aufruf unter dem fremden Pfad schickt beide Cookies mit, den längeren Pfad zuerst
      const kopf = glas.kopf(`${fremderPfad}/x`);
      assert.match(kopf, /^mm_session=untergeschoben; mm_session=echt$/);
      const r = await a.request("/ich", { headers: { cookie: kopf } });
      assert.deepEqual(await r.json(), { duplikat: true }, fremderPfad);
      glas.nimm(r);
      assert.equal(glas.hat(FACH, fremderPfad), false, `${fremderPfad}: das fremde Cookie ist weg`);
      assert.doesNotMatch(glas.kopf(`${fremderPfad}/x`), /untergeschoben/);
      // Path=/ ohne Domain wird ebenfalls gelöscht (kein neues Cookie in dieser Antwort), also bleibt nichts Doppeltes
      assert.equal(doppelteCookies(glas.kopf(`${fremderPfad}/x`), [FACH]).length, 0);
    }
    // ein Pfad, den der Server nicht kennt: bleibt stehen, die Person bleibt ausgesperrt (sichere Seite)
    const glas = new Glas();
    glas.setze(FACH, "echt", "/");
    glas.setze(FACH, "untergeschoben", "/mathe/unbekannt/tief");
    glas.nimm(await a.request("/ich", { headers: { cookie: glas.kopf("/mathe/unbekannt/tief/x") } }));
    assert.equal(glas.hat(FACH, "/mathe/unbekannt/tief"), true, "ein unbekannter Pfad lässt sich nicht löschen");
    // die Antwort hat auch das echte Cookie auf Path=/ gelöscht (kein neues in dieser Antwort); ein Login danach setzt ein neues, und mit dem
    // untergeschobenen Cookie auf dem längeren Pfad kommen wieder zwei: jede weitere Anfrage dort gilt als abgemeldet (Aussperren statt Fremdzugriff)
    const login = await a.request("/login", { method: "POST", headers: { cookie: glas.kopf("/mathe/unbekannt/tief/x") } });
    assert.equal(login.status, 200, "ein einzelnes Cookie bleibt unauffällig");
    glas.nimm(login);
    const danach = await a.request("/ich", { headers: { cookie: glas.kopf("/mathe/unbekannt/tief/x") } });
    assert.deepEqual(await danach.json(), { duplikat: true }, "wieder zwei Cookies: abgemeldet");
    const nochmal = await a.request("/login", { method: "POST", headers: { cookie: glas.kopf("/mathe/unbekannt/tief/x") } });
    assert.equal(nochmal.status, 409, "kein Login unter dem unbekannten Pfad, bis der Browser das Cookie löscht");
  });
});

test("Cookie-Glas: Domain-Cookie eines Geschwister-Hosts und das Cookie auf dem Basispfad werden samt Domain-Variante gelöscht", async () => {
  await mitUmgebung(AN, async () => {
    const a = app();
    const glas = new Glas();
    glas.setze(FACH, "echt", "/");
    glas.setze(FACH, "domain-eltern", "/", "example.org");
    glas.setze(FACH, "domain-host", "/mathe/", "schule.example.org");
    const r = await a.request("/ich", { headers: { cookie: "mm_session=echt; mm_session=domain-eltern; mm_session=domain-host" } });
    assert.deepEqual(await r.json(), { duplikat: true });
    glas.nimm(r);
    assert.equal(glas.hat(FACH, "/", "example.org"), false);
    assert.equal(glas.hat(FACH, "/mathe/", "schule.example.org"), false);
    assert.equal(glas.hat(FACH, "/", ""), false, "auch das echte Cookie fällt, die Person meldet sich neu an");
  });
});

test("ohne Basispfad (Einzelbetrieb, PUBLIC_URL ohne Pfad und ohne Domain-Varianten): je bekanntem Pfad eine Lösch-Zeile, ohne Domain", async () => {
  await mitUmgebung(AN, async () => {
    const r = await app({ publicUrl: "http://localhost:5173", secure: false }).request("/ich", { headers: { cookie: "mm_session=a; mm_session=b" } });
    assert.deepEqual(await r.json(), { duplikat: true });
    const zeilen = loeschZeilen(r, FACH);
    assert.equal(zeilen.length, loeschPfade("").length, "nur die bekannten Pfade, keine Domain-Varianten");
    assert.ok(zeilen.every((z) => attribut(z, "Domain") === undefined), "keine Domain bei localhost");
    assert.ok(zeilen.some((z) => attribut(z, "Path") === "/"));
  });
});

test("Pfad-Betrieb und Secure gegen Nicht-Secure: mit Secure kann nur das Fach-Cookie doppelt ankommen, ohne Secure auch mer_session", async () => {
  await mitUmgebung(AN, async () => {
    // mit Secure: __Host-mer_session lässt der Browser nicht doppelt zu, der Wächter prüft nur das Fach-Cookie
    const sicher = app({ secure: true });
    const kontoSicher = kontoCookieName(true);
    assert.equal(kontoSicher, "__Host-mer_session");
    const a1 = await sicher.request("/ich", { headers: { cookie: `${kontoSicher}=a; ${kontoSicher}=b` } });
    assert.deepEqual(await a1.json(), { duplikat: false });
    assert.equal(a1.headers.getSetCookie().length, 0);
    const a2 = await sicher.request("/ich", { headers: { cookie: "mm_session=a; mm_session=b" } });
    assert.deepEqual(await a2.json(), { duplikat: true });
    assert.ok(loeschZeilen(a2, FACH).every((z) => /;\s*Secure/.test(z)));
    assert.equal(loeschZeilen(a2, kontoSicher).length, 0, "das Konto-Cookie wird nur bei einem eigenen Duplikat gelöscht");

    // ohne Secure: mer_session ohne Präfix kann doppelt ankommen (Pfad-Betrieb im internen HTTP-Netz)
    const unsicher = app({ secure: false });
    const kontoUnsicher = kontoCookieName(false);
    assert.equal(kontoUnsicher, "mer_session");
    const b1 = await unsicher.request("/ich", { headers: { cookie: `${kontoUnsicher}=a; ${kontoUnsicher}=b` } });
    assert.deepEqual(await b1.json(), { duplikat: true });
    const zeilen = loeschZeilen(b1, kontoUnsicher);
    assert.equal(zeilen.length, 21);
    assert.ok(zeilen.every((z) => !/;\s*Secure/i.test(z)), "ohne Secure keine Secure-Zeile");
    assert.equal(loeschZeilen(b1, FACH).length, 0, "nur das doppelte Cookie wird gelöscht");
    // beide doppelt: beide werden gelöscht
    const b2 = await unsicher.request("/ich", { headers: { cookie: `${kontoUnsicher}=a; ${kontoUnsicher}=b; mm_session=c; mm_session=d` } });
    assert.equal(loeschZeilen(b2, kontoUnsicher).length, 21);
    assert.equal(loeschZeilen(b2, FACH).length, 21);
  });
});

test("Schalter aus, ohne Schicht, anderes Fach oder keine Fach-Verbindung: der Wächter gilt nicht, keine Marke, keine Zeile, Login läuft", async () => {
  const doppelt = { cookie: "mm_session=a; mm_session=b" };
  const pruefe = async (env: Record<string, string | undefined>, a: Hono, wie: string) => {
    await mitUmgebung(env, async () => {
      const ich = await a.request("/ich", { headers: doppelt });
      assert.deepEqual(await ich.json(), { duplikat: false }, wie);
      assert.equal(ich.headers.getSetCookie().length, 0, wie);
      const login = await a.request("/login", { method: "POST", headers: doppelt });
      assert.equal(login.status, 200, wie);
      assert.equal(login.headers.getSetCookie().length, 1, `${wie}: nur das neue Cookie`);
    });
  };
  await pruefe({ ...AN, KONTO_SITZUNG: "aus" }, app(), "KONTO_SITZUNG=aus");
  await pruefe({ ...AN, KONTO_SITZUNG: undefined }, app(), "KONTO_SITZUNG fehlt");
  await pruefe({ ...AN, KONTO_SCHICHT: undefined }, app(), "ohne Schicht");
  await pruefe({ ...AN, KONTO_SCHICHT: "aus" }, app(), "Schicht aus");
  await pruefe({ ...AN, FAECHER: "mathe" }, app(), "nur ein Fach");
  await pruefe({ ...AN, FAECHER: "physik,informatik" }, app(), "eigenes Fach nicht in FAECHER");
  await pruefe(AN, app({ db: new DatabaseSync(":memory:") }), "einfache Datenbank ohne Fach (Einzeldatei-Betrieb)");
  // und im selben Aufbau mit allem an gilt der Wächter, damit der Test nicht wegen eines falschen Aufbaus grün ist
  await mitUmgebung(AN, async () => {
    assert.deepEqual(await (await app().request("/ich", { headers: doppelt })).json(), { duplikat: true });
  });
});

test("die Fach-Cookies aller Fächer sind bekannt, und der Wächter schützt jedes davon, wenn es als Fach-Cookie gesetzt ist", async () => {
  assert.deepEqual([...FACH_COOKIES], ["mm_session", "ae_session", "nutrotto_session", "mu_session", "mde_session", "men_session", "mfr_session", "mes_session", "mla_session"]);
  await mitUmgebung(AN, async () => {
    for (const name of FACH_COOKIES) {
      const db = fachMitKonto(neueGesamtdatei(), "mathe");
      const a = new Hono();
      a.use("*", kontoCookieWaechter({ db, fachCookie: name, publicUrl: URL_PFAD, secure: true }));
      a.get("/ich", (c) => c.json({ duplikat: istCookieDuplikat(c) }));
      const r = await a.request("/ich", { headers: { cookie: `${name}=a; ${name}=b` } });
      assert.deepEqual(await r.json(), { duplikat: true }, name);
      assert.equal(loeschZeilen(r, name).length, 21, name);
      // das Cookie eines anderen Fachs doppelt: nicht Sache dieses Wächters
      const fremd = FACH_COOKIES.find((n) => n !== name)!;
      const r2 = await a.request("/ich", { headers: { cookie: `${fremd}=a; ${fremd}=b` } });
      assert.deepEqual(await r2.json(), { duplikat: false }, `${name} ignoriert ${fremd}`);
    }
  });
});
