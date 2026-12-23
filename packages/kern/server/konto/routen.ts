// Konto-Schnittstelle je Fach (Plan 3.5): GET /api/konto/me (ohne Fachdaten, für die Startseite des Verteilers und „Mein Konto“),
// POST /api/konto/abmelden-ueberall und der Zustand „Konto-Sitzung ohne Zuordnung“ für GET /api/me (401 mit Code no-assignment).
// Dazu GET/POST /api/konto/aktivitaet (Paket 19): Restzeit bis zum Abmelden nach Inaktivität und Melden echter Eingaben (konto/aktivitaet.ts).
// Ohne laufende Konto-Schicht (Standard) tut nichts davon etwas: /me liefert dann schicht=false, kein 401 mit besonderem Code.
// Dazu /api/konto/push/* (Paket 16): Geräte der Merici-App als Ganzes (Startseite und Service Worker an der Wurzel) für die Konto-Person anmelden,
// Fächer wählen, abmelden, Test-Mitteilung. Nur mit Konto-Sitzung in diesem Fach (KONTO_SITZUNG=an), sonst verfuegbar=false bzw. 404.
// Dazu GET/PUT /api/konto/einstellungen (Paket 17.5): Einstellungen der Person für alle Fächer mit Abweichung je Fach (konto/person-einstellung.ts).

import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import { HttpError, readJson } from "../errors.ts";
import { fachName, type KeineZuordnung, type KontoFach, type KontoMe, type KontoPushAboStand, type KontoPushStand } from "../../src/shared/konto-types.ts";
import { plausibleEndpoint, sendPush } from "../push/webpush.ts";
import { entferneKontoAbo, faecherAusText, kontoAboDerPerson, kontoPushKontext, kontoVapid, schluesselKennung, speichereKontoAbo, type KontoAboZeile } from "./push-konto.ts";
import { alle, eine } from "./db.ts";
import { fachFilterDerPerson } from "./sichtbare-faecher.ts";
import { personDerFachPerson } from "./personen.ts";
import { meldeAb } from "./abmelden.ts";
import { aktivitaet, merkeAboDerAnfrage } from "./aktivitaet.ts";
import { endeteDurchLeerlauf } from "./leerlauf.ts";
import { pruefeStilleAnfrage } from "./stille-anmeldung.ts";
import { EinstellungFehler, kontoEinstellungsLage, setzeKontoEinstellung } from "./person-einstellung.ts";
import type { KontoEinstellungAenderung } from "../../src/shared/person-einstellung-types.ts";
import { zuordnungMoeglich } from "./deckel.ts";
import { neuAnmeldenArt } from "./neu-anmelden.ts";
import { faecherListe, kontoLeerlaufMinuten, kontoUebersichtAn, kontoVerwaltungAn } from "./schalter.ts";
import { kontoKontext, kontoPruefung, kontoSitzungDesBrowsers, type KontoKontext } from "./sitzung.ts";

type Umgebung = Record<string, string | undefined>;

/** Fächer, in denen die Person ein Konto hat, in fester Reihenfolge des Fachschlüssels; nurKind: nur Zuordnungen als Kind (Code-Sitzung, Paket 15) */
export function faecherDerPerson(k: KontoKontext, personId: string, nurKind = false, env: Umgebung = process.env): KontoFach[] {
  const sichtbar = fachFilterDerPerson(k.roh, personId, env);
  return alle<{ fach: string; rolle: string }>(k.roh, "SELECT fach, rolle FROM konto__zuordnung WHERE person_id = ? ORDER BY fach", personId).filter((z) => (!nurKind || z.rolle === "student") && sichtbar(z.fach)).map((z) => ({
    fach: z.fach,
    rolle: z.rolle === "teacher" ? "teacher" : "student",
    hier: z.fach === k.fach,
    pfad: `/${z.fach}/`,
  }));
}

/**
 * Zustand der Anfrage für GET /api/konto/me. `fachUserId`: users.id der Fach-Person, wenn loadSession eine gefunden hat, sonst null.
 * Fail-closed wie die anderen Prüfungen (Scheitern gibt 503).
 */
export function kontoMe(db: DatabaseSync, c: Context, fachUserId: string | null, secure: boolean, env: Umgebung = process.env): KontoMe {
  return kontoPruefung(() => {
    const k = kontoKontext(db, secure, env);
    if (!k) return { schicht: false, sitzungAn: false, angemeldet: fachUserId !== null, faecher: [] };
    let person = fachUserId ? personDerFachPerson(k.roh, k.fach, fachUserId) : null;
    // Code-Sitzung (Paket 15): nur die Fächer als Kind. Eine Fach-Sitzung aus einem Code gehört nie zu einer Person mit Lehrkraft-Zuordnung
    // (entscheideZugang verwirft sie, codeFachSitzungVerworfen), deshalb reicht die Konto-Sitzung hier nur ohne Fach-Person.
    let perCode = false;
    // Konto-Sitzung des Browsers nur ohne Fach-Person (wie vorher: kein Verlängern nebenbei)
    const sitzung = !person && k.sitzungAn ? kontoSitzungDesBrowsers(k, c) : null;
    if (sitzung) {
      person = sitzung.personId;
      perCode = sitzung.perCode;
    }
    const faecher = person ? faecherDerPerson(k, person, perCode, env) : [];
    const vorname = vornameImFach(db, k, fachUserId, person);
    // Merici beendet die IServ-Sitzung nicht: ohne OIDC_NACH_ABMELDEN sagt „Mein Konto“ das beim Abmelden (geteilte Geräte, Plan 2.3). Nur nach
    // einer Anmeldung über IServ: angemeldete Fach-Person mit IServ-Kennung, sonst eine Konto-Sitzung dieses Browsers, die nicht per Code
    // entstand. Code-Kinder ohne IServ und lokale Admins sehen den Hinweis nicht.
    const iservBleibt = neuAnmeldenArt(env) === null && (fachUserId ? fachPersonMitIserv(db, fachUserId) : !!sitzung && !sitzung.perCode);
    // Link „Verwaltung“ der Startseite (Paket 17): nur mit Schalter, für Lehrkräfte mit Konto-Sitzung dieses Browsers (nicht per Code)
    const verwaltung = kontoVerwaltungAn(env) && k.sitzungAn && faecher.some((f) => f.rolle === "teacher")
      && (() => { const s = sitzung ?? kontoSitzungDesBrowsers(k, c); return !!s && !s.perCode && s.personId === person; })();
    return { schicht: true, sitzungAn: k.sitzungAn, angemeldet: fachUserId !== null || person !== null, faecher, laufend: faecherListe(env).filter(fachFilterDerPerson(k.roh, perCode ? null : person, env)), ...(vorname ? { vorname } : {}), ...(iservBleibt ? { iservBleibt } : {}), ...(verwaltung ? { verwaltung: true as const } : {}),
      ...(k.leerlaufMs > 0 ? { leerlaufMinuten: k.leerlaufMs / 60_000 } : {}),
      ...(k.leerlaufMs > 0 && fachUserId === null && person === null && endeteDurchLeerlauf(c) ? { abgelaufen: true as const } : {}) };
  });
}

/** Nur der Vorname (erstes Wort) für „Angemeldet als …“ auf der Startseite; nie der ganze Name, nie aus einem anderen Fach */
export function vornameAus(name: string | null | undefined): string | null {
  const erstes = (name ?? "").trim().split(/\s+/)[0] ?? "";
  return erstes ? erstes.slice(0, 40) : null;
}

/**
 * Vorname der angemeldeten Person aus der Fach-Zeile DIESES Fachs (über die Fach-Verbindung): die Fach-Person der Anfrage, sonst die Zuordnung der
 * Konto-Person in diesem Fach. Ohne Zeile hier null (die Startseite fragt dann ein anderes Fach der Person).
 */
/**
 * Hat sich die Fach-Person über den IServ aus der .env angemeldet (Kennung sub oder iserv_uuid)? Dieselbe Abgrenzung wie der Deckel
 * (zuordnungMoeglich): Anbieter aus der Verwaltung (sub „sso:…“, Zeile in user_identities, etwa Microsoft), lokale Admins und Demo zählen
 * nicht, sonst läsen sie „Deine Anmeldung bei IServ bleibt …“. Ohne Fach-Person oder bei einem Fehler: nein.
 */
function fachPersonMitIserv(db: DatabaseSync, fachUserId: string | null): boolean {
  if (!fachUserId) return false;
  try {
    // SELECT *: ältere Fach-Schemata haben die Spalte iserv_uuid nicht
    const zeile = db.prepare("SELECT * FROM users WHERE id = ?").get(fachUserId) as Record<string, unknown> | undefined;
    return !!zeile && zuordnungMoeglich(db, zeile);
  } catch { return false; }
}

function vornameImFach(db: DatabaseSync, k: KontoKontext, fachUserId: string | null, person: string | null): string | null {
  const userId = fachUserId ?? (person ? eine<{ user_id: string }>(k.roh, "SELECT user_id FROM konto__zuordnung WHERE person_id = ? AND fach = ?", person, k.fach)?.user_id ?? null : null);
  if (!userId) return null;
  const zeile = db.prepare("SELECT name FROM users WHERE id = ?").get(userId) as { name: string | null } | undefined;
  return vornameAus(zeile?.name);
}

/**
 * Für GET /api/me, wenn niemand im Fach angemeldet ist: Hat dieser Browser eine gültige Konto-Sitzung, aber keine frische Zuordnung in
 * diesem Fach, antwortet das Fach 401 mit Code no-assignment und der Liste der Fächer. Alte Tabs und Service Worker sehen weiter das
 * gewohnte 401. Endete die Anmeldung durch Leerlauf (Paket 19), kommt 401 mit Code leerlauf und dem Hinweis. Sonst tut die Funktion nichts.
 */
export function werfeKeineZuordnung(db: DatabaseSync, c: Context, secure: boolean, env: Umgebung = process.env): void {
  const faecher = kontoPruefung(() => {
    const k = kontoKontext(db, secure, env);
    if (!k || !k.sitzungAn) return null;
    const sitzung = kontoSitzungDesBrowsers(k, c);
    if (!sitzung && k.leerlaufMs > 0 && endeteDurchLeerlauf(c)) return "leerlauf" as const;
    // Code-Sitzung (Paket 15): kein Fach ohne Zuordnung, also auch kein „Fach öffnen“; das Fach antwortet wie ohne Anmeldung
    return sitzung && !sitzung.perCode ? faecherDerPerson(k, sitzung.personId, false, env) : null;
  });
  if (!faecher) return;
  if (faecher === "leerlauf") throw new HttpError(401, LEERLAUF_TEXT, { code: "leerlauf" });
  const koerper: Omit<KeineZuordnung, "error" | "code"> = { faecher };
  throw new HttpError(401, "Du bist angemeldet, hast in diesem Fach aber noch keinen Zugang. Öffne das Fach mit „Fach öffnen“.", { code: "no-assignment", ...koerper });
}

/** Hinweis nach dem Abmelden wegen Inaktivität (Plan Paket 19 Nr. 6) */
export const LEERLAUF_TEXT = "Du warst länger nicht aktiv und wurdest abgemeldet.";

export interface KontoRoutenAbhaengigkeiten {
  db: DatabaseSync;
  secure: boolean;
  /** users.id der angemeldeten Person dieser Anfrage oder null (die Sitzungsmiddleware des Fachs hat sie gesetzt) */
  userId: (c: Context) => string | null;
  /** Abmelden: Fach-Zeile und Cookies dieses Browsers löschen (destroySession des Fachs) */
  beendeSitzung: (c: Context) => void;
  /** Name des Fach-Cookies und PUBLIC_URL: mit beiden löscht das Abmelden das Cookie auch auf den Unterpfaden und die der anderen Fächer (konto/abmelden.ts) */
  fachCookie?: string;
  publicUrl?: string;
}

/**
 * Konto-Person dieser Anfrage für die Merici-App (Paket 16): aus der Fach-Person, sonst aus der Konto-Sitzung des Browsers (Startseite ohne
 * Fach-Cookie). Code-Sitzung: nur die Fächer als Kind. Null ohne Konto-Sitzung in diesem Fach oder ohne Anmeldung.
 */
function pushPerson(db: DatabaseSync, c: Context, fachUserId: string | null, secure: boolean, env: Umgebung = process.env): { k: KontoKontext; person: string; faecher: KontoFach[] } | null {
  return kontoPruefung(() => {
    const k = kontoPushKontext(db, env, secure);
    if (!k) return null;
    let person = fachUserId ? personDerFachPerson(k.roh, k.fach, fachUserId) : null;
    let perCode = false;
    if (!person) {
      const sitzung = kontoSitzungDesBrowsers(k, c);
      person = sitzung?.personId ?? null;
      perCode = !!sitzung?.perCode;
    }
    if (!person) return null;
    // gesperrt: keine Anmeldung von Geräten (der Fach-Cookie-Weg prüft die Konto-Person sonst erst beim Versand)
    if (eine<{ state: string }>(k.roh, "SELECT state FROM konto__person WHERE id = ?", person)?.state !== "aktiv") return null;
    return { k, person, faecher: faecherDerPerson(k, person, perCode, env) };
  });
}

/**
 * Hat die Schule in diesem Fach Mitteilungen eingeschaltet (Verwaltung, Tabelle meta wie push/keys.ts pushSwitchedOn)? Ohne Eintrag an.
 * Ohne Laufzeit-Import von @app, deshalb hier direkt über die Fach-Verbindung. Ist das aus, verschickt das Fach nichts (auch nicht an die
 * Merici-App), also bietet es die Mitteilungen der Merici-App auch nicht an; die Startseite fragt jedes Fach einzeln.
 */
function mitteilungenImFachAn(db: DatabaseSync): boolean {
  try {
    return (db.prepare("SELECT value FROM meta WHERE key = 'push_enabled'").get() as { value?: string } | undefined)?.value !== "0";
  } catch { return true; }
}

/**
 * Drossel der Test-Mitteilung je Konto-Person (im Speicher dieses Fachs): höchstens PROBE_MAX in PROBE_FENSTER. Trifft nur das eigene Gerät,
 * soll aber kein Dauerfeuer an den Push-Dienst erlauben.
 */
const PROBE_MAX = 5;
const PROBE_FENSTER = 10 * 60 * 1000;
const probeZeiten = new Map<string, number[]>();
export function probeErlaubt(person: string, jetzt = Date.now()): boolean {
  const frisch = (probeZeiten.get(person) ?? []).filter((t) => jetzt - t < PROBE_FENSTER);
  if (frisch.length >= PROBE_MAX) { probeZeiten.set(person, frisch); return false; }
  frisch.push(jetzt);
  probeZeiten.set(person, frisch);
  if (probeZeiten.size > 5000) for (const [p, zeiten] of probeZeiten) if (!zeiten.some((t) => jetzt - t < PROBE_FENSTER)) probeZeiten.delete(p);
  return true;
}

/** Abo nur, wenn es mit dem aktuellen Schlüssel angemeldet ist (sonst gilt es als nicht angemeldet, die Startseite meldet neu an) */
const mitSchluessel = (abo: KontoAboZeile | undefined, publicKey: string): KontoAboZeile | undefined =>
  abo && (abo.schluessel === "" || abo.schluessel === schluesselKennung(publicKey)) ? abo : undefined;

const B64 = (v: unknown, min: number, max: number): v is string => typeof v === "string" && /^[A-Za-z0-9_-]+={0,2}$/.test(v) && v.length >= min && v.length <= max;

/** /api/konto/push/* (Paket 16) */
function pushRouten(deps: KontoRoutenAbhaengigkeiten) {
  const app = new Hono();
  const brauche = (c: Context) => {
    const p = pushPerson(deps.db, c, deps.userId(c), deps.secure);
    if (!p) throw new HttpError(404, "Mitteilungen der Merici-App gibt es hier nicht.");
    if (!mitteilungenImFachAn(deps.db)) throw new HttpError(409, "Mitteilungen sind in diesem Fach ausgeschaltet.");
    if (!kontoVapid()) throw new HttpError(409, "Mitteilungen der Merici-App sind auf diesem Server nicht eingerichtet.");
    return p;
  };
  /** gewählte Fächer aus dem Körper: nur Fächer der Person; fehlt die Liste, null (bleibt wie gespeichert) */
  const gewaehlt = (wert: unknown, faecher: KontoFach[]): string[] | null => {
    if (wert === undefined) return null;
    if (!Array.isArray(wert)) throw new HttpError(400, "faecher muss eine Liste sein.");
    const erlaubt = new Set(faecher.map((f) => f.fach));
    return faecherAusText(wert.filter((f): f is string => typeof f === "string" && erlaubt.has(f)).join(","));
  };
  app.get("/", (c) => {
    c.header("Cache-Control", "no-store");
    const p = pushPerson(deps.db, c, deps.userId(c), deps.secure);
    const keys = p && mitteilungenImFachAn(deps.db) ? kontoVapid() : null;
    const stand: KontoPushStand = {
      verfuegbar: !!p && !!keys && p.faecher.length > 0,
      publicKey: p && keys ? keys.publicKey : null,
      faecher: p ? p.faecher.map((f) => ({ fach: f.fach, name: fachName(f.fach) })) : [],
    };
    return c.json(stand);
  });
  // Stand des Abos dieses Geräts (Endpunkt im Körper, nicht in der Adresse)
  app.post("/stand", async (c) => {
    const p = brauche(c);
    const body = await readJson(c);
    const abo = typeof body.endpoint === "string" ? mitSchluessel(kontoPruefung(() => kontoAboDerPerson(p.k.roh, p.person, body.endpoint as string)), kontoVapid()!.publicKey) : undefined;
    const stand: KontoPushAboStand = { abo: abo ? { faecher: faecherAusText(abo.faecher).filter(fachFilterDerPerson(p.k.roh, p.person)) } : null };
    return c.json(stand);
  });
  app.post("/abo", async (c) => {
    const p = brauche(c);
    const body = await readJson(c);
    const keys = (body.keys ?? {}) as { p256dh?: unknown; auth?: unknown };
    if (!plausibleEndpoint(body.endpoint) || !B64(keys.p256dh, 80, 100) || !B64(keys.auth, 16, 30)) throw new HttpError(400, "Dieses Gerät lässt sich nicht anmelden.");
    const faecher = gewaehlt(body.faecher, p.faecher);
    const endpoint = body.endpoint;
    kontoPruefung(() => speichereKontoAbo(p.k.roh, p.person, { endpoint, p256dh: keys.p256dh as string, auth: keys.auth as string, device: typeof body.device === "string" ? body.device : null, schluessel: schluesselKennung(kontoVapid()!.publicKey) }, faecher));
    merkeAboDerAnfrage(deps.db, c, endpoint, { userId: deps.userId(c), secure: deps.secure, fachCookie: deps.fachCookie, merici: true });
    const abo = kontoPruefung(() => kontoAboDerPerson(p.k.roh, p.person, endpoint));
    const stand: KontoPushAboStand = { abo: abo ? { faecher: faecherAusText(abo.faecher).filter(fachFilterDerPerson(p.k.roh, p.person)) } : null };
    return c.json(stand);
  });
  // `entfernt`: nur true, wenn dieses Fach Konto-Sitzungen annimmt und die Person kennt, das Abo also (falls es ihr gehörte) gelöscht ist.
  // Nur dann kündigt der Browser das Abo (push.ts, forgetAppDevice); sonst blieben die Mitteilungen der Merici-App still aus.
  app.delete("/abo", async (c) => {
    const p = pushPerson(deps.db, c, deps.userId(c), deps.secure);
    const body = await readJson(c);
    if (p && typeof body.endpoint === "string") kontoPruefung(() => entferneKontoAbo(p.k.roh, p.person, body.endpoint as string));
    return c.json({ abo: null, entfernt: !!p } satisfies KontoPushAboStand);
  });
  // Test-Mitteilung an dieses Gerät, sofort (ohne Warteschlange und Ruhezeit)
  app.post("/probe", async (c) => {
    const p = brauche(c);
    const body = await readJson(c);
    const abo = typeof body.endpoint === "string" ? mitSchluessel(kontoPruefung(() => kontoAboDerPerson(p.k.roh, p.person, body.endpoint as string)), kontoVapid()!.publicKey) : undefined;
    if (!abo) throw new HttpError(404, "Dieses Gerät ist nicht angemeldet.");
    if (!probeErlaubt(p.person)) throw new HttpError(429, "Du hast gerade schon einige Test-Mitteilungen bekommen. Versuch es in ein paar Minuten wieder.");
    const ergebnis = await sendPush(abo, { title: "Mitteilungen sind an", body: "Hier erscheinen ab jetzt Hinweise aus deinen Fächern.", url: "/", tag: "probe" }, kontoVapid()!, 600);
    if (!ergebnis.ok) {
      if (ergebnis.gone) kontoPruefung(() => entferneKontoAbo(p.k.roh, p.person, abo.endpoint));
      throw new HttpError(503, ergebnis.gone ? "Das Gerät ist beim Push-Dienst nicht mehr bekannt. Bitte Mitteilungen neu erlauben." : `Der Push-Dienst hat die Mitteilung nicht angenommen (${ergebnis.status}).`);
    }
    return c.json({ ok: true as const });
  });
  return app;
}

/** /api/konto/* */
export function kontoRouten(deps: KontoRoutenAbhaengigkeiten) {
  const app = new Hono();
  app.get("/me", (c) => {
    c.header("Cache-Control", "no-store");
    return c.json(kontoMe(deps.db, c, deps.userId(c), deps.secure));
  });
  // Abmelden nach Inaktivität (Paket 19): Restzeit, ohne zu verlängern, und Melden echter Eingaben. Ohne Schalter { an: false }, auch ohne Anmeldung 200.
  app.get("/aktivitaet", (c) => {
    c.header("Cache-Control", "no-store");
    return c.json(aktivitaet(deps.db, c, { userId: deps.userId(c), secure: deps.secure, fachCookie: deps.fachCookie }));
  });
  app.post("/aktivitaet", async (c) => {
    c.header("Cache-Control", "no-store");
    const abgelehnt = deps.publicUrl ? pruefeStilleAnfrage(c, deps.publicUrl) : null;
    if (abgelehnt) return c.json({ error: abgelehnt.error }, abgelehnt.status);
    // immer JSON, auch ohne Längenangabe: Ein Formular einer fremden Seite geht nie durch
    if (!/^application\/json\b/i.test(c.req.header("content-type") ?? "")) return c.json({ error: "Bitte als JSON senden (Content-Type: application/json)." }, 415);
    const body = await readJson(c);
    return c.json(aktivitaet(deps.db, c, { userId: deps.userId(c), secure: deps.secure, fachCookie: deps.fachCookie, melde: { eingabe: body.eingabe === true, app: body.app === true } }));
  });
  // „Überall abmelden“: alle Konto-Sitzungen der Person weg, Abmelde-Marke gesetzt (jedes Fach verwirft ältere Fach-Zeilen beim Laden)
  app.post("/abmelden-ueberall", (c) => {
    meldeAb(deps.db, c, { userId: deps.userId(c), secure: deps.secure, ueberall: true, beende: deps.beendeSitzung, fachCookie: deps.fachCookie, publicUrl: deps.publicUrl });
    return c.json({ ok: true as const });
  });
  app.route("/push", pushRouten(deps));
  // Einstellungen für alle Fächer (Paket 17.5, „Mein Konto“ → Einstellungen): nur mit Zuordnung, Konto-Sitzung im Fach und KONTO_VERWALTUNG, sonst 404
  app.get("/einstellungen", (c) => {
    c.header("Cache-Control", "no-store");
    const userId = deps.userId(c);
    const lage = userId ? kontoPruefung(() => kontoEinstellungsLage(deps.db, userId)) : null;
    if (!lage) throw new HttpError(404, "Einstellungen für alle Fächer gibt es hier nicht.");
    return c.json(lage);
  });
  app.put("/einstellungen", async (c) => {
    const userId = deps.userId(c);
    if (!userId) throw new HttpError(404, "Einstellungen für alle Fächer gibt es hier nicht.");
    const body = (await readJson(c)) as Partial<KontoEinstellungAenderung>;
    const gesetzt = kontoPruefung(() => {
      try { return setzeKontoEinstellung(deps.db, userId, body.schluessel, body.fach ?? null, body.wert); }
      catch (fehler) { if (fehler instanceof EinstellungFehler) throw new HttpError(fehler.status, fehler.message); throw fehler; }
    });
    const lage = gesetzt ? kontoPruefung(() => kontoEinstellungsLage(deps.db, userId)) : null;
    if (!lage) throw new HttpError(404, "Einstellungen für alle Fächer gibt es hier nicht.");
    return c.json(lage);
  });
  return app;
}

/**
 * Zusätze für GET /api/config: `kontoSitzung` (nur wenn dieses Fach Konto-Sitzungen annimmt, für den Hinweis „Du bleibst in allen Fächern
 * angemeldet“), `kontoUebersicht` (nur wenn KONTO_UEBERSICHT an ist und die Konto-Schicht läuft: der Menüeintrag „Klassenleitung“ und der Abschnitt
 * in „Mein Konto“), `leerlaufMinuten` (nur mit Leerlauf-Frist: Haken „Auf diesem Gerät angemeldet bleiben“ und Warnung) und `startUrl` (START_URL der Laufzeit, wirkt statt VITE_START_URL, wenn gesetzt). Ohne alles davon: leeres Objekt.
 * Keine Prüfung auf Fehler der Datenbank: Scheitert sie, fehlt das Feld (die Konfiguration muss immer antworten).
 */
export function konfigZusaetze(db: DatabaseSync, secure: boolean, env: Umgebung = process.env): { kontoSitzung?: true; kontoUebersicht?: true; verwaltung?: true; leerlaufMinuten?: number; startUrl?: string } {
  const aus: { kontoSitzung?: true; kontoUebersicht?: true; verwaltung?: true; leerlaufMinuten?: number; startUrl?: string } = {};
  try {
    const k = kontoKontext(db, secure, env);
    if (k?.sitzungAn) aus.kontoSitzung = true;
    if (k?.sitzungAn && kontoLeerlaufMinuten(env) > 0) aus.leerlaufMinuten = kontoLeerlaufMinuten(env);
    // fachunabhängige Verwaltung (Paket 17): nur mit Konto-Sitzung in diesem Fach, dann gibt es auch das Wurzel-Fach des Verteilers
    if (k?.sitzungAn && kontoVerwaltungAn(env)) aus.verwaltung = true;
    if (k && kontoUebersichtAn(env)) aus.kontoUebersicht = true;
  } catch { /* ohne Feld */ }
  const start = (env.START_URL ?? "").trim();
  if (/^(https?:\/\/[^\s"'<>]+|\/[^\s"'<>/\\][^\s"'<>]*|\/)$/.test(start)) aus.startUrl = start;
  return aus;
}
