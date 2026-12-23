// Recht ohne Fach für die fachunabhängige Verwaltung (Plan einheitliche Anmeldung, Paket 17.1 Nr. 8 und 9): <PUBLIC_URL>/verwaltung/ im
// gemeinsamen Container, Schalter KONTO_VERWALTUNG (Standard aus).
//
//   verwaltungsSicht(k, c)   Wer ist die Person dieser Anfrage in der Verwaltung? Verlangt eine gültige Konto-Sitzung dieses Browsers (nie ein
//                            Fach-Cookie, nie eine Code-Sitzung) und liefert Person, uuid, Frische (15 Minuten) und die Rollen auf Konto-Ebene:
//                            Plattform-Admin (uuid der Sitzung in KONTO_ADMIN_UUIDS, mindestens eine Zuordnung mit Rolle teacher in IRGENDEINEM Fach,
//                            Person nicht gesperrt), Konto-Rechte ansicht-admin und schulzahlen, aktive Klassenleitungen und Einzelkind-Rechte, eigener
//                            offener Antrag. Anders als plattformAdminDerAnfrage braucht sie keine Fach-Person im Fach der Anfrage: Die Verwaltung hängt
//                            an der Wurzel. Die Rolle teacher aus konto__zuordnung ist dabei nur die Vorauswahl (die Spalte dient laut schema.ts der
//                            Anzeige): Bevor die Verwaltung jemanden als Plattform-Admin handeln lässt, bestätigt mindestens ein Fach über die interne
//                            Route, dass die Fach-Person dort lebt und users.role = teacher hat (lehrkraftBestaetigt, verwaltung-routen.ts).
//   verlangeVerwaltung       wirft 403 (immer derselbe Text) ohne das verlangte Recht, 403 konto-frisch, wenn die Anmeldung zu alt ist.
//   Beleg                    Die Verwaltung (Wurzel-Fach) fragt die Fächer über die interne Route GET /api/konto/intern/verwaltung/rollen-der-person
//                            (nur mit x-konto-intern, sonst 404; der Verteiler leitet den Pfad nie aus dem Browser weiter). Sie zeigt dabei einen
//                            signierten Beleg (Person, Art, Ziel-Fach, Ablauf 60 Sekunden) nach dem Muster der Kennzahlen (kennzahlen/intern.ts).
//                            Jedes Fach antwortet nur für die Person des Belegs: Lehrkraft (users.role) oder Admin in DIESEM Fach, dazu die offenen
//                            Rückmeldungen und Prüfungen für Fach-Admins und (Art rollen-plattform) für Plattform-Admins. Zweite interne Route
//                            GET …/fach-admins (Art fach-admins, nur für Plattform-Admins ausgestellt): Konto-Personen der Admins dieses Fachs für die
//                            Einmal-Übernahme in der Klassenleitung.
//                            Dritte interne Route GET …/prefs-der-person (Art prefs, Paket 17.5): user_prefs der Fach-Person für die Erstbefüllung der
//                            Einstellungen für alle Fächer (konto/person-einstellung.ts); den Beleg stellt das Fach aus, in dem die Person gerade liest.
//   rollenAllerFaecher       ruft alle Fächer parallel, 3 Sekunden je Fach (wie der Koordinator), ein ausgefallenes Fach steht als „nicht-erreichbar“.
//
// Ohne Laufzeit-Import von @app: Ob eine Fach-Person Admin ist, sagt die App über `istAdmin` (isAdmin des Fachs).

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import { HttpError } from "../errors.ts";
import { erzeugeTor, TEILFRIST_MS, type FachTor } from "../kennzahlen/koordinator.ts";
import { liesFachPrefs } from "./fach-prefs.ts";
import { BELEG_FRIST_MS, BELEG_KOPF, gleichZeitkonstant, internesGeheimnis, istInternerAufruf, TEST_AUSFALL_ANTWORT, testAusfall } from "../kennzahlen/intern.ts";
import { alle, eine, kontoFach } from "./db.ts";
import { aktiveEinzelkinder, aktiveKlassen, hatOffenenAntrag } from "./klassenlehrkraft.ts";
import { personDerFachPerson } from "./personen.ts";
import { frischAngemeldet } from "./mcp-ablauf.ts";
import { FRISCH_NOETIG, istPlattformAdminUuid, KEIN_PLATTFORM_ADMIN, type PlattformAdminSicht } from "./plattform-admin.ts";
import { aktiveRechte } from "./recht.ts";
import { faecherListe, kontoVerwaltungAn } from "./schalter.ts";
import { fachFilter } from "./sichtbare-faecher.ts";
import { kontoKontext, kontoPruefung, kontoSitzungDesBrowsers, type KontoKontext } from "./sitzung.ts";
import type { FachRollen, FachZahlen, RollenDerPerson } from "../../src/shared/verwaltung-types.ts";
import { registrierteRollen, rollenDerZeile, type RollenQuelle } from "../rollen-register.ts";

export type { FachRollen, FachRollenStatus, FachZahlen, RollenDerPerson } from "../../src/shared/verwaltung-types.ts";

type Umgebung = Record<string, string | undefined>;

const FACH_NAME = /^[a-z]{2,20}$/;

/** Pfad der internen Route im Fach (unter /api) */
export const VERWALTUNG_INTERN_BASIS = "/api/konto/intern/verwaltung";
/** Kopfzeile mit der Konto-Person des Belegs */
export const PERSON_KOPF = "x-konto-person";
/** Kopfzeile mit der Art des Belegs */
export const ART_KOPF = "x-konto-art";

export interface VerwaltungsSicht {
  /** Konto-Person der Sitzung (Zielperson) */
  personId: string;
  /** uuid der Sitzung in Kleinschreibung (leer ohne uuid) */
  uuid: string;
  /** Zeitpunkt der Anmeldung, die die Konto-Sitzung ausgestellt hat */
  angelegt: string;
  /** die Anmeldung ist jünger als 15 Minuten */
  frisch: boolean;
  /** mindestens eine Zuordnung mit Rolle teacher (in irgendeinem Fach) */
  lehrkraft: boolean;
  /** uuid in KONTO_ADMIN_UUIDS, Lehrkraft in irgendeinem Fach, nicht gesperrt */
  plattformAdmin: boolean;
  /** Konto-Recht ansicht-admin (ohne Schüler-Zuordnung) */
  ansichtAdmin: boolean;
  /** Konto-Recht schulzahlen (ohne Schüler-Zuordnung) */
  schulzahlen: boolean;
  /** Gruppenschlüssel der gültig aktiven Klassenleitungen */
  klassenleitungen: string[];
  /** Konto-Personen mit gültig aktivem Einzelkind-Recht */
  einzelkinder: string[];
  /** eigener offener Antrag auf Klassenleitung oder Einzelkind (nur ein Hinweis in „Mein Zugang“, kein Recht) */
  offenerAntrag: boolean;
}

export type VerwaltungsArt = "lehrkraft" | "plattform-admin" | "plattform-admin-frisch";

/**
 * Die Sicht dieser Anfrage oder null (keine Konto-Sitzung, Code-Sitzung, Person gesperrt, Konto-Sitzung in diesem Fach aus). Fehler der
 * Datenbank reicht sie weiter; der Aufrufer prüft fail-closed (kontoPruefung).
 */
export function verwaltungsSicht(k: KontoKontext, c: Context, opt: { env?: Umgebung; jetzt?: number } = {}): VerwaltungsSicht | null {
  const env = opt.env ?? process.env;
  const jetzt = opt.jetzt ?? Date.now();
  if (!k.sitzungAn) return null;
  const sitzung = kontoSitzungDesBrowsers(k, c, jetzt);
  if (!sitzung || sitzung.perCode) return null;
  const person = sitzung.personId;
  const p = eine<{ state: string }>(k.roh, "SELECT state FROM konto__person WHERE id = ?", person);
  if (!p || p.state === "gesperrt") return null;
  const rollen = alle<{ rolle: string }>(k.roh, "SELECT rolle FROM konto__zuordnung WHERE person_id = ?", person).map((z) => z.rolle);
  const lehrkraft = rollen.includes("teacher");
  const keinSchueler = rollen.length > 0 && !rollen.includes("student");
  const rechte = aktiveRechte(k.roh, person);
  const uuid = (sitzung.uuid ?? "").trim().toLowerCase();
  return {
    personId: person,
    uuid,
    angelegt: sitzung.angelegt,
    frisch: frischAngemeldet(sitzung.angelegt, jetzt),
    lehrkraft,
    plattformAdmin: lehrkraft && istPlattformAdminUuid(uuid, env),
    ansichtAdmin: keinSchueler && rechte.includes("ansicht-admin"),
    schulzahlen: keinSchueler && rechte.includes("schulzahlen"),
    klassenleitungen: lehrkraft ? aktiveKlassen(k.roh, person, new Date(jetzt).toISOString()) : [],
    einzelkinder: lehrkraft ? aktiveEinzelkinder(k.roh, person, new Date(jetzt).toISOString()) : [],
    offenerAntrag: lehrkraft && hatOffenenAntrag(k.roh, person, jetzt),
  };
}

/** Wirft 403 ohne das verlangte Recht (immer derselbe Text, kein Hinweis auf die Liste), 403 konto-frisch bei zu alter Anmeldung */
export function verlangeVerwaltung(sicht: VerwaltungsSicht | null, art: VerwaltungsArt): VerwaltungsSicht {
  if (!sicht) throw new HttpError(403, KEIN_PLATTFORM_ADMIN, { code: "konto-anmeldung" });
  if (art === "lehrkraft" ? !sicht.lehrkraft : !sicht.plattformAdmin) throw new HttpError(403, KEIN_PLATTFORM_ADMIN, { code: "kein-plattform-admin" });
  if (art === "plattform-admin-frisch" && !sicht.frisch) throw new HttpError(403, FRISCH_NOETIG, { code: "konto-frisch" });
  return sicht;
}

/** Die Sicht als Plattform-Admin-Sicht für die Konten-Routen (dieselben Handler, nur ein anderer Prüfer), sonst null */
export function alsPlattformAdmin(sicht: VerwaltungsSicht | null): PlattformAdminSicht | null {
  return sicht?.plattformAdmin ? { personId: sicht.personId, uuid: sicht.uuid, angelegt: sicht.angelegt, frisch: sicht.frisch } : null;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Beleg der Verwaltung (Person, Art, Ziel-Fach, Ablauf 60 Sekunden). Eigener Zweck im Schlüssel: Ein Beleg der Kennzahlen gilt hier nie.

export type BelegArt = "rollen" | "rollen-plattform" | "fach-admins" | "rollen-liste" | "rollen-liste-plattform" | "rolle-setzen" | "rolle-setzen-plattform" | "code-ips" | "prefs";
export interface VerwaltungsBeleg { person: string; art: BelegArt; ziel: string }

const schluessel = (geheimnis: string) => crypto.createHmac("sha256", geheimnis).update("verwaltung-beleg").digest();
const siegel = (geheimnis: string, b: VerwaltungsBeleg, ablauf: number) =>
  crypto.createHmac("sha256", schluessel(geheimnis)).update(JSON.stringify(["verwaltung1", b.person, b.art, b.ziel, ablauf])).digest("hex");

/** Stellt einen Beleg aus; null ohne Geheimnis */
export function bildeVerwaltungsBeleg(b: VerwaltungsBeleg, env: Umgebung = process.env, jetzt: number = Date.now()): string | null {
  const geheimnis = internesGeheimnis(env);
  if (!geheimnis) return null;
  const ablauf = jetzt + BELEG_FRIST_MS;
  return `${ablauf}.${siegel(geheimnis, b, ablauf)}`;
}

/** Prüft einen Beleg gegen die Angaben der Anfrage; ohne Geheimnis nie gültig */
export function pruefeVerwaltungsBeleg(beleg: unknown, b: VerwaltungsBeleg, env: Umgebung = process.env, jetzt: number = Date.now()): "ok" | "abgelaufen" | "ungueltig" {
  const geheimnis = internesGeheimnis(env);
  if (!geheimnis || typeof beleg !== "string" || beleg.length > 200) return "ungueltig";
  const m = /^(\d{10,16})\.([0-9a-f]{64})$/.exec(beleg);
  if (!m) return "ungueltig";
  const ablauf = Number(m[1]);
  if (!gleichZeitkonstant(m[2]!, siegel(geheimnis, b, ablauf))) return "ungueltig";
  if (jetzt > ablauf) return "abgelaufen";
  if (ablauf - jetzt > BELEG_FRIST_MS + 5_000) return "ungueltig";
  return "ok";
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Interne Route im Fach: GET /api/konto/intern/verwaltung/rollen-der-person

export interface VerwaltungInternDeps {
  db: DatabaseSync;
  /** Ist die Fach-Person (users.id) Admin dieses Fachs? (isAdmin des Fachs) */
  istAdmin: (userId: string) => boolean;
  /** Rollen des Fachs für „Mein Zugang“ (Standard: registrierte Quelle, rollen-register.ts) */
  rollen?: () => RollenQuelle | null;
  env?: Umgebung;
  jetzt?: () => number;
}

/** offene Rückmeldungen (reports, Status „neu“) und Prüfungen mit offenem Problem (task_reviews, Status „problem“); fehlt eine Tabelle, zählt sie 0 */
function fachZahlen(db: DatabaseSync): FachZahlen {
  const zahlen: FachZahlen = { meldungen: 0, vorschlaege: 0, feedback: 0, pruefungen: 0 };
  try {
    const rows = db.prepare("SELECT kind, COUNT(*) AS n FROM reports WHERE status = 'neu' GROUP BY kind").all() as { kind: string; n: number }[];
    const von = (kind: string) => Number(rows.find((r) => r.kind === kind)?.n ?? 0);
    Object.assign(zahlen, { meldungen: von("report"), vorschlaege: von("suggestion"), feedback: von("feedback") });
  } catch { /* Tabelle fehlt: 0 */ }
  try {
    zahlen.pruefungen = Number((db.prepare("SELECT COUNT(*) AS n FROM task_reviews WHERE status = 'problem'").get() as { n: number } | undefined)?.n ?? 0);
  } catch { /* Tabelle fehlt: 0 */ }
  return zahlen;
}

/** Die interne Route der Verwaltung in einem Fach. Antwortet nur mit Schalter, Geheimnis und gültigem Beleg, sonst 404 (kein Orakel). */
export function verwaltungInternRouten(deps: VerwaltungInternDeps): Hono {
  const env = () => deps.env ?? process.env;
  const jetzt = () => (deps.jetzt ? deps.jetzt() : Date.now());
  const app = new Hono();
  const nichts = (c: Context) => c.json({ error: "Nicht gefunden.", code: "nicht-gefunden" }, 404);
  app.use("*", async (c, next) => {
    if (istInternerAufruf(c.req.header("x-konto-intern"), env()) && await testAusfall(kontoFach(deps.db) ?? "", env())) return c.json(TEST_AUSFALL_ANTWORT, 503);
    await next();
  });
  app.get("/rollen-der-person", (c) => {
    if (!kontoVerwaltungAn(env()) || !istInternerAufruf(c.req.header("x-konto-intern"), env())) return nichts(c);
    const fach = kontoFach(deps.db);
    const person = c.req.header(PERSON_KOPF) ?? "";
    const art = c.req.header(ART_KOPF);
    if (!fach || !person || person.length > 100 || (art !== "rollen" && art !== "rollen-plattform")) return nichts(c);
    if (pruefeVerwaltungsBeleg(c.req.header(BELEG_KOPF), { person, art, ziel: fach }, env(), jetzt()) !== "ok") return nichts(c);
    return kontoPruefung(() => {
      const k = kontoKontext(deps.db, false, env());
      if (!k) return nichts(c);
      const z = eine<{ user_id: string }>(k.roh, "SELECT user_id FROM konto__zuordnung WHERE person_id = ? AND fach = ?", person, fach);
      const user = z ? (deps.db.prepare("SELECT id, role FROM users WHERE id = ?").get(z.user_id) as { id: string; role: string } | undefined) : undefined;
      const lehrkraft = user?.role === "teacher";
      const admin = lehrkraft && deps.istAdmin(user!.id);
      const antwort: RollenDerPerson = { fach, zugeordnet: !!user, lehrkraft, admin };
      if (admin || art === "rollen-plattform") antwort.zahlen = fachZahlen(deps.db);
      // eigene Rollen je Fach (Paket 17.2, „Mein Zugang“); fehlt die Quelle oder scheitert sie, bleibt das Feld weg
      if (lehrkraft) {
        try {
          const q = deps.rollen ? deps.rollen() : registrierteRollen();
          const zeile = q?.uebersicht().find((z) => z.userId === user!.id);
          if (q) antwort.rollen = zeile ? rollenDerZeile(zeile, q.katalog()) : [];
          if (zeile?.adminQuelle === "betrieb") antwort.adminBetrieb = true;
        } catch (fehler) {
          console.error(`[verwaltung] Rollen nicht lesbar: ${(fehler as Error).message}`);
        }
      }
      return c.json(antwort);
    });
  });
  // Admins dieses Fachs als Konto-Personen (Einmal-Übernahme in der Klassenleitung der Verwaltung); der Beleg wird nur für Plattform-Admins ausgestellt
  app.get("/fach-admins", (c) => {
    if (!kontoVerwaltungAn(env()) || !istInternerAufruf(c.req.header("x-konto-intern"), env())) return nichts(c);
    const fach = kontoFach(deps.db);
    const person = c.req.header(PERSON_KOPF) ?? "";
    if (!fach || !person || person.length > 100 || c.req.header(ART_KOPF) !== "fach-admins") return nichts(c);
    if (pruefeVerwaltungsBeleg(c.req.header(BELEG_KOPF), { person, art: "fach-admins", ziel: fach }, env(), jetzt()) !== "ok") return nichts(c);
    return kontoPruefung(() => {
      const k = kontoKontext(deps.db, false, env());
      if (!k) return nichts(c);
      const lehrkraefte = deps.db.prepare("SELECT id FROM users WHERE role = 'teacher'").all() as { id: string }[];
      const personen = [...new Set(lehrkraefte.filter((u) => deps.istAdmin(u.id)).map((u) => personDerFachPerson(k.roh, fach, u.id)).filter((p): p is string => !!p))];
      return c.json({ fach, personen });
    });
  });
  // Freigeschaltete Adressen der Code-Drosselung dieses Fachs (Paket 17.3, nur lesend in den Einstellungen der Verwaltung); Beleg nur für Plattform-Admins.
  // Bleibt je Fach gespeichert und gezählt (app_settings „code-trusted-ips“, code-throttle.ts), geändert wird es weiter im Fach.
  app.get("/code-ips", (c) => {
    if (!kontoVerwaltungAn(env()) || !istInternerAufruf(c.req.header("x-konto-intern"), env())) return nichts(c);
    const fach = kontoFach(deps.db);
    const person = c.req.header(PERSON_KOPF) ?? "";
    if (!fach || !person || person.length > 100 || c.req.header(ART_KOPF) !== "code-ips") return nichts(c);
    if (pruefeVerwaltungsBeleg(c.req.header(BELEG_KOPF), { person, art: "code-ips", ziel: fach }, env(), jetzt()) !== "ok") return nichts(c);
    let ips: string[] = [];
    try {
      const roh = (deps.db.prepare("SELECT value FROM app_settings WHERE key = 'code-trusted-ips'").get() as { value: string } | undefined)?.value;
      const liste: unknown = roh ? JSON.parse(roh) : [];
      ips = Array.isArray(liste) ? liste.filter((x): x is string => typeof x === "string" && x.length <= 60).slice(0, 100) : [];
    } catch { /* Tabelle fehlt oder unlesbar: keine Einträge */ }
    return c.json({ fach, ips });
  });
  // Einstellungen (user_prefs) der Fach-Person einer Konto-Person in diesem Fach (Paket 17.5, Erstbefüllung der Einstellungen für alle Fächer, aufgerufen
  // vom Fach, in dem die Person gerade liest). Nur Werte der Einstellungen für alle Fächer, nie calc_methods oder Wochenziel. Ohne Fach-Person: prefs null.
  app.get("/prefs-der-person", (c) => {
    if (!kontoVerwaltungAn(env()) || !istInternerAufruf(c.req.header("x-konto-intern"), env())) return nichts(c);
    const fach = kontoFach(deps.db);
    const person = c.req.header(PERSON_KOPF) ?? "";
    if (!fach || !person || person.length > 100 || c.req.header(ART_KOPF) !== "prefs") return nichts(c);
    if (pruefeVerwaltungsBeleg(c.req.header(BELEG_KOPF), { person, art: "prefs", ziel: fach }, env(), jetzt()) !== "ok") return nichts(c);
    return kontoPruefung(() => {
      const k = kontoKontext(deps.db, false, env());
      if (!k) return nichts(c);
      const z = eine<{ user_id: string }>(k.roh, "SELECT user_id FROM konto__zuordnung WHERE person_id = ? AND fach = ?", person, fach);
      return c.json({ fach, prefs: z ? liesFachPrefs(deps.db, z.user_id) : null });
    });
  });
  app.all("*", nichts);
  return app;
}

/** Freigeschaltete Adressen aller Fächer (nur Plattform-Admins), parallel, 3 Sekunden je Fach; ein Fach ohne Antwort steht mit null */
export async function codeIpsAllerFaecher(sicht: VerwaltungsSicht, o: { tor: FachTor; env?: Umgebung; jetzt?: number }): Promise<{ fach: string; ips: string[] | null }[]> {
  const env = o.env ?? process.env;
  if (!sicht.plattformAdmin) return [];
  const faecher = faecherListe(env).filter((f) => FACH_NAME.test(f));
  return Promise.all(faecher.map(async (fach) => {
    const beleg = bildeVerwaltungsBeleg({ person: sicht.personId, art: "code-ips", ziel: fach }, env, o.jetzt);
    if (!beleg) return { fach, ips: null };
    const r = await o.tor(fach, { methode: "GET", pfad: "/code-ips", header: { [BELEG_KOPF]: beleg, [PERSON_KOPF]: sicht.personId, [ART_KOPF]: "code-ips" }, fristMs: TEILFRIST_MS });
    const ips = r.ok && r.body && r.body.fach === fach && Array.isArray(r.body.ips) ? r.body.ips.filter((x): x is string => typeof x === "string" && x.length <= 60) : null;
    return { fach, ips };
  }));
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Rollen in allen Fächern (Verwaltung, Wurzel-Fach)


const liesRollen = (fach: string, body: Record<string, unknown> | null): FachRollen | null => {
  if (!body || body.fach !== fach) return null;
  const z = body.zahlen as Record<string, unknown> | undefined;
  const zahl = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
  return {
    fach, status: "ok", zugeordnet: body.zugeordnet === true, lehrkraft: body.lehrkraft === true, admin: body.admin === true,
    ...(Array.isArray(body.rollen) ? { rollen: body.rollen.filter((r): r is string => typeof r === "string" && r.length <= 40).slice(0, 20) } : {}),
    ...(body.adminBetrieb === true ? { adminBetrieb: true } : {}),
    ...(z && typeof z === "object" ? { zahlen: { meldungen: zahl(z.meldungen), vorschlaege: zahl(z.vorschlaege), feedback: zahl(z.feedback), pruefungen: zahl(z.pruefungen) } } : {}),
  };
};

/** Das Tor zu den internen Routen der Verwaltung (eigenes Fach im Prozess, die anderen über 127.0.0.1:<FACH_PORTS>) */
export const verwaltungsTor = (o: { eigenesFach: string; eigeneRouten: Hono | null; env?: Umgebung; fetchFn?: typeof fetch }): FachTor =>
  erzeugeTor({ ...o, basis: VERWALTUNG_INTERN_BASIS });

/**
 * Rollen der Person in allen Fächern aus FAECHER, parallel, 3 Sekunden je Fach. Ein Fach, das nicht antwortet oder Unlesbares liefert, steht als
 * „nicht-erreichbar“; der Rest bleibt bedienbar. `nur`: allein dieses Fach fragen (ein Fach, das nicht läuft, ergibt eine leere Liste).
 */
export async function rollenAllerFaecher(sicht: VerwaltungsSicht, o: { tor: FachTor; env?: Umgebung; jetzt?: number; nur?: string }): Promise<FachRollen[]> {
  const env = o.env ?? process.env;
  const art: BelegArt = sicht.plattformAdmin ? "rollen-plattform" : "rollen";
  const faecher = faecherListe(env).filter((f) => FACH_NAME.test(f) && (o.nur === undefined || f === o.nur)).filter(fachFilter(sicht.plattformAdmin, env));
  return Promise.all(faecher.map(async (fach): Promise<FachRollen> => {
    const leer: FachRollen = { fach, status: "nicht-erreichbar", zugeordnet: false, lehrkraft: false, admin: false };
    const beleg = bildeVerwaltungsBeleg({ person: sicht.personId, art, ziel: fach }, env, o.jetzt);
    if (!beleg) return leer;
    const r = await o.tor(fach, { methode: "GET", pfad: "/rollen-der-person", header: { [BELEG_KOPF]: beleg, [PERSON_KOPF]: sicht.personId, [ART_KOPF]: art }, fristMs: TEILFRIST_MS });
    return (r.ok && liesRollen(fach, r.body)) || leer;
  }));
}

/**
 * Konto-Personen der Admins aller Fächer, je Person mit ihren Fächern (Einmal-Übernahme in der Klassenleitung der Verwaltung), parallel, 3 Sekunden je Fach. Nur für
 * Plattform-Admins; ein Fach, das nicht antwortet, fehlt in der Liste (es bietet seine Admins dann beim nächsten Laden an).
 */
export async function fachAdminsAllerFaecher(sicht: VerwaltungsSicht, o: { tor: FachTor; env?: Umgebung; jetzt?: number }): Promise<Map<string, string[]>> {
  const jePerson = new Map<string, string[]>();
  if (!sicht.plattformAdmin) return jePerson;
  const env = o.env ?? process.env;
  const faecher = faecherListe(env).filter((f) => FACH_NAME.test(f));
  const listen = await Promise.all(faecher.map(async (fach): Promise<string[]> => {
    const beleg = bildeVerwaltungsBeleg({ person: sicht.personId, art: "fach-admins", ziel: fach }, env, o.jetzt);
    if (!beleg) return [];
    const r = await o.tor(fach, { methode: "GET", pfad: "/fach-admins", header: { [BELEG_KOPF]: beleg, [PERSON_KOPF]: sicht.personId, [ART_KOPF]: "fach-admins" }, fristMs: TEILFRIST_MS });
    const personen = r.ok && r.body && r.body.fach === fach && Array.isArray(r.body.personen) ? r.body.personen : [];
    return personen.filter((p): p is string => typeof p === "string" && p.length > 0 && p.length <= 100);
  }));
  listen.forEach((personen, i) => { for (const p of new Set(personen)) jePerson.set(p, [...(jePerson.get(p) ?? []), faecher[i]!]); });
  return jePerson;
}

/** Bestätigt mindestens ein Fach, dass die Person dort eine lebende Fach-Person mit users.role = teacher hat? (aus den Rollen je Fach) */
export const lehrkraftBestaetigt = (faecher: readonly FachRollen[]): boolean => faecher.some((f) => f.status === "ok" && f.zugeordnet && f.lehrkraft);

/**
 * Dieselbe Frage ohne auf alle Fächer zu warten: Sobald ein Fach zustimmt, steht die Antwort fest. Sonst hielte ein hängendes Fach jede Seite für
 * Plattform-Admins zweimal drei Sekunden auf (erst das Recht, dann die Daten). Sagt keines ja, gilt nein (fail-closed).
 */
export async function lehrkraftBestaetigtRasch(sicht: VerwaltungsSicht, o: { tor: FachTor; env?: Umgebung; jetzt?: number }): Promise<boolean> {
  const faecher = faecherListe(o.env ?? process.env).filter((f) => FACH_NAME.test(f));
  return Promise.any(faecher.map(async (nur) => {
    if (!lehrkraftBestaetigt(await rollenAllerFaecher(sicht, { ...o, nur }))) throw new Error("nicht bestätigt");
    return true;
  })).catch(() => false);
}
