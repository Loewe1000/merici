// Routen der fachunabhängigen Verwaltung (Plan einheitliche Anmeldung, Paket 17.1 und 17.4): /api/verwaltung/* im Wurzel-Fach (der Verteiler reicht
// <PUBLIC_URL>/verwaltung/… an den Worker von wurzelAppFach weiter; absolute /api/…-Pfade der Seite kommen über den Referer-Rückfall dorthin).
//
//   GET  /ich                          Sicht der Person (verwaltung-recht.ts) samt Menü und Rollen je Fach (interne Route rollen-der-person in jedem
//                                      Fach, 3 Sekunden je Fach, ein ausgefallenes Fach steht als „nicht-erreichbar“).
//   /konto/admin/*                     die Konten-Routen aus admin-routes.ts mit verwaltungsSicht statt plattformAdminDerAnfrage (dieselben Handler).
//                                      Die Fach-Admin- und Lehrkraft-Routen dort (/fach/*, /antrag) haben hier keine Fach-Person und antworten mit 401.
//   /konto/fach/:fach/*                Fach-Zuordnungen eines Fachs für dessen Fach-Admins (fach-zuordnungen-routen.ts): suchen und trennen.
//   /konto/klassenlehrkraft/*          ebenso die Klassenleitung (klassenlehrkraft-routes.ts), nur /plattform/* ist hier sinnvoll. Die Einmal-Übernahme
//                                      bietet die Admins ALLER Fächer an (interne Route fach-admins je Fach).
//   /version                           Version des Containers (version-routes.ts) für Plattform-Admins.
//   GET  /schuljahr                    Was zum Wechsel des Schuljahres offen ist (schuljahr.ts, Paket 18.5): nur lesend, nur Plattform-Admins, nur mit
//                                      KONTO_UEBERSICHT (sonst 404).
//   /rollen                            Rollen je Fach über alle Fächer (rollen-routes.ts, Paket 17.2): Plattform-Admins alle Fächer, Fach-Admins ihre.
//   /mcp/schluessel                    MCP-Schlüssel der Person für alle Fächer (mcp-schluessel-routen.ts, Paket 17.6): jede Lehrkraft ihre eigenen.
//   /einstellungen                     Schuleinstellungen für alle Fächer (einstellungen-routen.ts, Paket 17.3): Plattform-Admins alles, Fach-Admins die
//                                      Abweichungen ihrer Fächer. Nur, wenn die App die Quelle hereinreicht (einstellungen).
// Ohne Konto-Sitzung (nur ein Fach-Cookie, Code-Sitzung, gesperrte Person) antwortet JEDE Route mit 403, /ich mit 401 (Code konto-anmeldung). Das prüft
// eine Middleware vor allen Routen, eine neue Route kann es also nicht vergessen.
// Plattform-Admin heißt hier zusätzlich: Mindestens ein Fach bestätigt über die interne Route eine lebende Fach-Person mit users.role = teacher
// (konto__zuordnung.rolle allein reicht nie). Das Ergebnis gilt 60 Sekunden je Person (Zwischenspeicher im Prozess); fällt jedes Fach aus,
// gilt die Person nicht als Plattform-Admin (fail-closed).
// Die Übersichten über alle Fächer (/api/verwaltung/uebersicht/*) hängt die App vor der Sitzungs-Middleware ein (uebersicht-routen.ts mit
// verwaltung: true, Prüfung pruefeVerwaltungsAnsichtRecht).
//
// Schalter KONTO_VERWALTUNG (Standard aus): ohne ihn antworten alle Routen mit 404 (Code verwaltung-aus). Ohne laufende Konto-Schicht ebenso (konto-aus).
// Freigabe (Zweitbestätigung ab zwei Plattform-Admins), Frische (15 Minuten) und Audit bleiben wie in den Fach-Routen. Ohne Laufzeit-Import von @app.

import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import { HttpError } from "../errors.ts";
import { druckPdf, pdfAntwort } from "../kennzahlen/druck.ts";
import { druckDatei, schuljahrDruck } from "../kennzahlen/druck-daten.ts";
import type { FachTor } from "../kennzahlen/koordinator.ts";
import { kontoAdminRouten } from "./admin-routes.ts";
import { alle } from "./db.ts";
import { fachZuordnungenRouten } from "./fach-zuordnungen-routen.ts";
import { klassenlehrkraftRouten } from "./klassenlehrkraft-routes.ts";
import { zweitbestaetigungAktiv } from "./plattform-admin.ts";
import { kontoUebersichtAn, kontoVerwaltungAn } from "./schalter.ts";
import { kontoKontext, kontoPruefung, type KontoKontext } from "./sitzung.ts";
import type { KontoSender } from "./push-konto.ts";
import { rollenRouten, rollenTor } from "./rollen-routes.ts";
import { schuljahrStand } from "./schuljahr.ts";
import { fachFilter } from "./sichtbare-faecher.ts";
import { kontoJetzt } from "./uhr.ts";
import { ansichtRechtVorhanden } from "./ansicht-recht.ts";
import { mcpSchluesselRouten } from "./mcp-schluessel-routen.ts";
import { einstellungenRouten, type EinstellungenQuelle } from "./einstellungen-routen.ts";
import { alsPlattformAdmin, codeIpsAllerFaecher, fachAdminsAllerFaecher, lehrkraftBestaetigt, lehrkraftBestaetigtRasch, rollenAllerFaecher, verlangeVerwaltung, verwaltungsSicht, verwaltungsTor, type VerwaltungsSicht } from "./verwaltung-recht.ts";
import type { FachRollen, VerwaltungIch, VerwaltungsMenue } from "../../src/shared/verwaltung-types.ts";
import { schuljahrName } from "../../src/ui/verwaltung/schuljahr-saetze.ts";

export type { VerwaltungIch, VerwaltungsMenue } from "../../src/shared/verwaltung-types.ts";

type Umgebung = Record<string, string | undefined>;

/** Bestätigung der Lehrkraft je Person: 60 Sekunden im Prozess */
const BESTAETIGUNG_MS = 60_000;

/**
 * Menü aus Sicht und Rollen je Fach (rein, testbar). `s.plattformAdmin` muss schon von einem Fach bestätigt sein (lehrkraftBestaetigt).
 * „Alle Fächer“ folgt derselben Regel wie die Prüfung der Ansichten (ansichtRechtVorhanden, auch Einzelkind-Rechte). Ein offener Antrag
 * allein öffnet sie nicht, wie beim Eintrag im Fach; den Antrag nennt „Mein Zugang“ (antragOffen).
 */
export function verwaltungsMenue(s: VerwaltungsSicht, faecher: readonly FachRollen[], env: Umgebung = process.env): VerwaltungsMenue[] {
  if (!s.lehrkraft) return [];
  const m: VerwaltungsMenue[] = [];
  const uebersicht = kontoUebersichtAn(env);
  const ansicht = ansichtRechtVorhanden({ adminListe: s.plattformAdmin, ansichtAdmin: s.ansichtAdmin, schulzahlen: s.schulzahlen, klassen: s.klassenleitungen.length, einzelkinder: s.einzelkinder.length });
  // Fach-Admins: die Zuordnungen ihrer Fächer (suchen, trennen)
  if (s.plattformAdmin || faecher.some((f) => f.status === "ok" && f.admin)) m.push("konten");
  if (s.plattformAdmin && uebersicht) m.push("klassenleitung");
  if (uebersicht && ansicht) m.push("uebersicht");
  if (s.plattformAdmin || faecher.some((f) => f.admin)) m.push("fach");
  // Schuljahreswechsel: handelt vor allem von der Klassenleitung, die es nur mit den Übersichten gibt
  if (s.plattformAdmin && uebersicht) m.push("schuljahr");
  if (s.plattformAdmin || faecher.some((f) => f.status === "ok" && f.admin)) m.push("einstellungen");
  m.push("mein-zugang");
  if (s.plattformAdmin) m.push("version");
  return m;
}

export interface VerwaltungsRoutenDeps {
  db: DatabaseSync;
  secure: boolean;
  /** die interne Route rollen-der-person dieses Fachs (Aufruf des eigenen Fachs im Prozess); ohne sie nur über das Netz */
  intern: Hono | null;
  /** Version (version-routes.ts) mit eigenem Prüfer; ohne Angabe gibt es /version nicht */
  version?: (pruefer: (c: Context) => void) => Hono<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  env?: Umgebung;
  /** Uhr in Millisekunden (nur Tests) */
  jetzt?: () => number;
  /** eigenes Tor (Tests) */
  tor?: FachTor;
  /** die internen Rollen-Routen dieses Fachs (rollen-intern.ts, Aufruf des eigenen Fachs im Prozess); ohne sie nur über das Netz */
  rollenIntern?: Hono | null;
  /** eigenes Tor zu den Rollen-Routen (Tests) */
  rollenTor?: FachTor;
  /** Versand der Mitteilungen an die Merici-App (Tests) */
  sende?: KontoSender;
  /** Schuleinstellungen (Paket 17.3): was nur die App weiß (Arten, Ferien und Schulname des Wurzel-Fachs); ohne Angabe gibt es /einstellungen nicht */
  einstellungen?: EinstellungenQuelle;
  /** PUBLIC_URL dieses Fachs (für die Adresse des gemeinsamen MCP-Servers, Paket 17.6) */
  publicUrl?: string;
}

export function verwaltungsRouten(deps: VerwaltungsRoutenDeps): Hono {
  const env = () => deps.env ?? process.env;
  const jetzt = () => (deps.jetzt ? deps.jetzt() : Date.now());
  const app = new Hono();

  app.use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    if (!kontoVerwaltungAn(env())) throw new HttpError(404, "Nicht gefunden.", { code: "verwaltung-aus" });
    await next();
  });

  const kontext = (): KontoKontext => {
    const k = kontoKontext(deps.db, deps.secure, env());
    if (!k) throw new HttpError(404, "Das gemeinsame Konto ist nicht eingeschaltet.", { code: "konto-aus" });
    return k;
  };
  const sicht = (k: KontoKontext, c: Context, ms = jetzt()) => verwaltungsSicht(k, c, { env: env(), jetzt: ms });
  app.use("*", async (c, next) => {
    if (!kontoPruefung(() => sicht(kontext(), c))) {
      throw new HttpError(c.req.method === "GET" && c.req.path.endsWith("/ich") ? 401 : 403, "Bitte mit dem Schulkonto anmelden.", { code: "konto-anmeldung" });
    }
    await next();
  });
  let tor: FachTor | null = deps.tor ?? null;
  const torHolen = (k: KontoKontext) => (tor ??= verwaltungsTor({ eigenesFach: k.fach, eigeneRouten: deps.intern, env: deps.env }));

  // Bestätigung der Lehrkraft durch ein Fach (users.role, nicht nur konto__zuordnung.rolle), je Person kurz gemerkt
  const bestaetigungen = new Map<string, { bis: number; ja: boolean }>();
  const merke = (person: string, ja: boolean) => {
    if (bestaetigungen.size > 500) bestaetigungen.clear();
    bestaetigungen.set(person, { bis: jetzt() + BESTAETIGUNG_MS, ja });
  };
  const bestaetigt = async (k: KontoKontext, s: VerwaltungsSicht): Promise<boolean> => {
    const gemerkt = bestaetigungen.get(s.personId);
    if (gemerkt && gemerkt.bis > jetzt()) return gemerkt.ja;
    const ja = await lehrkraftBestaetigtRasch(s, { tor: torHolen(k), env: env(), jetzt: jetzt() });
    merke(s.personId, ja);
    return ja;
  };
  /** Plattform-Admins dieser Anfrage, die ein Fach bestätigt hat (gesetzt von der Middleware vor den Konten-Routen und /version) */
  const bestaetigteAnfragen = new WeakMap<Request, true>();
  /** Admins aller Fächer für die Einmal-Übernahme dieser Anfrage */
  const uebernahmeJeAnfrage = new WeakMap<Request, Map<string, string[]>>();
  const pruefer = (k: KontoKontext, c: Context, ms: number) => (bestaetigteAnfragen.has(c.req.raw) ? alsPlattformAdmin(sicht(k, c, ms)) : null);
  const bestaetigeAnfrage = async (c: Context, next: () => Promise<void>) => {
    const vorab = kontoPruefung(() => { const k = kontext(); return { k, s: sicht(k, c) }; });
    if (vorab.s?.plattformAdmin && await bestaetigt(vorab.k, vorab.s)) {
      bestaetigteAnfragen.set(c.req.raw, true);
      const pfad = c.req.path;
      if (pfad.endsWith("/plattform/klassenleitung") || pfad.endsWith("/plattform/rechte/uebernahme")) {
        uebernahmeJeAnfrage.set(c.req.raw, await fachAdminsAllerFaecher(vorab.s, { tor: torHolen(vorab.k), env: env(), jetzt: jetzt() }));
      }
    }
    await next();
  };

  app.get("/ich", async (c) => {
    const { k, roh, eigene } = kontoPruefung(() => {
      const k = kontext();
      const roh = sicht(k, c);
      if (!roh) throw new HttpError(401, "Bitte mit dem Schulkonto anmelden.", { code: "konto-anmeldung" });
      return { k, roh, eigene: new Set(alle<{ fach: string }>(k.roh, "SELECT fach FROM konto__zuordnung WHERE person_id = ? AND rolle = 'teacher'", roh.personId).map((z) => z.fach)) };
    });
    // Ein Fach ohne Antwort: Ob die Person dort Lehrkraft ist, weiß das Konto. Die Oberfläche nennt Fach-Admins nur solche Fächer als „nicht erreichbar“
    const faecher = (roh.lehrkraft ? await rollenAllerFaecher(roh, { tor: torHolen(k), env: env(), jetzt: jetzt() }) : [])
      .map((f) => (f.status === "ok" ? f : { ...f, zugeordnet: eigene.has(f.fach) }));
    const plattformAdmin = roh.plattformAdmin && lehrkraftBestaetigt(faecher);
    // erst jetzt steht fest, ob die Person Plattform-Admin ist: sonst verschwinden die gesperrten Fächer auch aus Liste und Menü
    const genannt = fachFilter(plattformAdmin, env());
    const sichtbare = faecher.filter((f) => genannt(f.fach));
    if (roh.plattformAdmin) merke(roh.personId, plattformAdmin);
    const s: VerwaltungsSicht = { ...roh, plattformAdmin };
    const antwort: VerwaltungIch = {
      angemeldet: true, lehrkraft: s.lehrkraft, plattformAdmin, ansichtAdmin: s.ansichtAdmin, schulzahlen: s.schulzahlen,
      klassenleitungen: s.klassenleitungen, einzelkinder: s.einzelkinder.length, frisch: s.frisch, zweitbestaetigung: plattformAdmin && zweitbestaetigungAktiv(env()),
      ...(s.offenerAntrag && kontoUebersichtAn(env()) ? { antragOffen: true } : {}),
      menue: verwaltungsMenue(s, sichtbare, env()), faecher: sichtbare,
    };
    return c.json(antwort);
  });

  app.use("/konto/*", bestaetigeAnfrage);
  app.use("/schuljahr", bestaetigeAnfrage);
  app.use("/schuljahr/druck", bestaetigeAnfrage);
  app.use("/version", bestaetigeAnfrage);
  app.use("/version/*", bestaetigeAnfrage);
  let torRollen: FachTor | null = deps.rollenTor ?? null;
  app.route("/rollen", rollenRouten({
    db: deps.db, env, jetzt, kontext, sicht: (k, c) => sicht(k, c), sende: deps.sende,
    plattformBestaetigt: (k, s) => bestaetigt(k, s),
    tor: (k) => (torRollen ??= rollenTor({ eigenesFach: k.fach, eigeneRouten: deps.rollenIntern ?? null, env: deps.env })),
  }));
  if (deps.einstellungen) {
    app.route("/einstellungen", einstellungenRouten({
      db: deps.db, env, jetzt, kontext, sicht: (k, c) => sicht(k, c), quelle: deps.einstellungen,
      plattformBestaetigt: (k, s) => bestaetigt(k, s),
      rollen: (k, s) => rollenAllerFaecher(s, { tor: torHolen(k), env: env(), jetzt: jetzt() }),
      codeIps: (k, s) => codeIpsAllerFaecher(s, { tor: torHolen(k), env: env(), jetzt: jetzt() }),
    }));
  }
  app.route("/konto/admin", kontoAdminRouten({
    db: deps.db, secure: deps.secure, env: deps.env, jetzt: deps.jetzt,
    fachUser: () => null, istFachAdmin: () => false, fachCookie: () => undefined, pruefer, verwaltung: true,
  }));
  app.route("/konto/fach", fachZuordnungenRouten({
    jetzt, kontext, sicht: (k, c) => sicht(k, c),
    rolleImFach: async (k, s, fach) => (await rollenAllerFaecher(s, { tor: torHolen(k), env: env(), jetzt: jetzt(), nur: fach }))[0] ?? null,
  }));
  app.route("/konto/klassenlehrkraft", klassenlehrkraftRouten({
    db: deps.db, secure: deps.secure, env: deps.env, jetzt: deps.jetzt, fachUser: () => null, pruefer,
    fachAdminPersonen: (c) => [...(uebernahmeJeAnfrage.get(c.req.raw)?.keys() ?? [])],
    fachAdminFaecher: (c, person) => uebernahmeJeAnfrage.get(c.req.raw)?.get(person) ?? [],
  }));
  // Ein MCP-Zugang für alle Fächer (Paket 17.6): eigene Schlüssel jeder Lehrkraft
  app.route("/mcp/schluessel", mcpSchluesselRouten({
    env, jetzt, kontext, sicht: (k, c) => sicht(k, c), publicUrl: deps.publicUrl ?? "",
    rollen: (k, s) => rollenAllerFaecher(s, { tor: torHolen(k), env: env(), jetzt: jetzt() }),
  }));
  /** Plattform-Admin, den bestaetigeAnfrage bestätigt hat, sonst 403 */
  const verlangePlattform = (k: KontoKontext, c: Context) => {
    const s = sicht(k, c);
    verlangeVerwaltung(s && { ...s, plattformAdmin: s.plattformAdmin && bestaetigteAnfragen.has(c.req.raw) }, "plattform-admin");
  };
  const schuljahr = (c: Context, jetztMs: number) => kontoPruefung(() => {
    if (!kontoUebersichtAn(env())) throw new HttpError(404, "Nicht gefunden.", { code: "uebersicht-aus" });
    const k = kontext();
    verlangePlattform(k, c);
    return schuljahrStand(k.roh, { jetztMs, fachFerien: deps.einstellungen?.fachFerien });
  });
  const uhrzeit = () => (deps.jetzt ? deps.jetzt() : kontoJetzt(env()));
  app.get("/schuljahr", (c) => c.json(schuljahr(c, uhrzeit())));
  // dieselbe Liste als PDF, POST wie die anderen Drucke (Herkunftsprüfung); sie nennt keine Personen und steht wie die Seite nicht im Zugriffsprotokoll
  app.post("/schuljahr/druck", async (c) => {
    const jetztMs = uhrzeit();
    const stand = schuljahr(c, jetztMs);
    return pdfAntwort(c, await druckPdf("ansicht", schuljahrDruck(stand, jetztMs)), druckDatei("Schuljahr", schuljahrName(stand.schuljahr)));
  });
  if (deps.version) app.route("/version", deps.version((c) => kontoPruefung(() => verlangePlattform(kontext(), c))));
  return app;
}
