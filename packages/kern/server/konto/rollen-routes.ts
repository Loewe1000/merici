// Rollen je Fach in der Verwaltung an der Wurzel (Plan einheitliche Anmeldung, Paket 17.2): /api/verwaltung/rollen im Wurzel-Fach, eingehängt von
// verwaltungsRouten (Schalter KONTO_VERWALTUNG, ohne ihn 404).
//
//   GET  /                                Matrix Person × Fach × Rolle über alle Fächer. Plattform-Admins sehen alle Fächer, Fach-Admins nur ihre (die anderen
//                                         Fächer antworten mit 403 und stehen als „kein-zugriff“). Ein Fach, das nicht antwortet, steht als „nicht-erreichbar“.
//                                         Namen aus der Konto-Schicht (erste Zuordnung der Person), die Fächer liefern nur Konto-Person-IDs.
//   PUT  /                                { fach, person, rolle, vergeben }: setzt über die interne Route des Fachs (rollen-intern.ts). Das Fach prüft selbst.
//   POST /freigaben/:id/bestaetigen       Zweitbestätigung einer Selbstvergabe (Art rolle-vergeben), nur andere Plattform-Admins, frische Anmeldung.
//   POST /freigaben/:id/ablehnen          Zurücknehmen (wer angefragt hat) oder Ablehnen (Plattform-Admins).
//
// Regeln (17.2 Nr. 4 und 5):
//   - Plattform-Admin (von einem Fach bestätigt, wie die Konten-Routen) vergibt alle Rollen in allen Fächern, auch „admin“.
//   - Fach-Admin vergibt die Fachrechte und „mcp“ seines Fachs, nie „admin“ (das Fach prüft das; die Wurzel lehnt es vorab ab).
//   - Selbstvergabe nur über eine Freigabe der Art rolle-vergeben, ab zwei Plattform-Admins; sonst 403 mit Hinweis. Entziehen darf man sich selbst.
//   - „admin“ vergeben verlangt eine frische Anmeldung (15 Minuten), ebenso jede Bestätigung einer Freigabe.
//   - Jede wirksame Änderung steht im Konto-Audit (rolle-vergeben, rolle-entzogen: Fach und Rolle, ohne Namen) und im Fach (granted_by), und die Person
//     bekommt eine Mitteilung in Sie-Form auf ihre Geräte der Merici-App. Entzug von „mcp“ widerruft im Fach alle Schlüssel (revokeMcpRole).
// Ohne Laufzeit-Import von @app.

import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import { HttpError } from "../errors.ts";
import { BELEG_KOPF } from "../kennzahlen/intern.ts";
import { TEILFRIST_MS, erzeugeTor, type FachTor, type TorAntwort } from "../kennzahlen/koordinator.ts";
import { fachName } from "../../src/shared/konto-types.ts";
import { rollenMitteilung, type RollenFach, type RollenFreigabe, type RollenMatrix, type RollenPerson, type RollenZelle } from "../../src/shared/verwaltung-types.ts";
import { fachZeile } from "./admin-routes.ts";
import { kontoAudit } from "./audit.ts";
import { eine, inTransaktion, schreibe } from "./db.ts";
import { freigabe, legeFreigabeAn, offeneFreigaben, schliesseFreigabe, type FreigabeZeile } from "./freigabe.ts";
import { FRISCH_NOETIG, KEIN_PLATTFORM_ADMIN, zweitbestaetigungAktiv } from "./plattform-admin.ts";
import { sendeKontoMitteilung, type KontoSender } from "./push-konto.ts";
import { ROLLEN_INTERN_BASIS, setzZiel } from "./rollen-intern.ts";
import { faecherListe } from "./schalter.ts";
import { fachFilter } from "./sichtbare-faecher.ts";
import { kontoPruefung, type KontoKontext } from "./sitzung.ts";
import { ART_KOPF, bildeVerwaltungsBeleg, PERSON_KOPF, verlangeVerwaltung, type BelegArt, type VerwaltungsSicht } from "./verwaltung-recht.ts";

type Umgebung = Record<string, string | undefined>;

const FACH_NAME = /^[a-z]{2,20}$/;
const ROLLE = /^[a-z][a-z-]{0,39}$/;

/** Das Tor zu den internen Rollen-Routen (eigenes Fach im Prozess, die anderen über 127.0.0.1:<FACH_PORTS>) */
export const rollenTor = (o: { eigenesFach: string; eigeneRouten: Hono | null; env?: Umgebung; fetchFn?: typeof fetch }): FachTor =>
  erzeugeTor({ ...o, basis: ROLLEN_INTERN_BASIS });

export const SELBST_GESPERRT = "Sich selbst eine Rolle zu geben, braucht die Bestätigung einer zweiten Plattform-Admin-Person. Dafür sind mindestens zwei Plattform-Admins nötig. Bitten Sie eine andere berechtigte Person, Ihnen die Rolle zu geben.";

export interface RollenRoutenDeps {
  db: DatabaseSync;
  env: () => Umgebung;
  jetzt: () => number;
  /** Konto-Zusammenhang (wirft 404 ohne Konto-Schicht) */
  kontext: () => KontoKontext;
  /** Sicht der Anfrage (verwaltungsSicht) */
  sicht: (k: KontoKontext, c: Context) => VerwaltungsSicht | null;
  /** Plattform-Admin, von einem Fach bestätigt (dieselbe Prüfung wie vor den Konten-Routen, 60 Sekunden gemerkt) */
  plattformBestaetigt: (k: KontoKontext, s: VerwaltungsSicht) => Promise<boolean>;
  /** Tor zu den internen Rollen-Routen */
  tor: (k: KontoKontext) => FachTor;
  /** Versand der Mitteilungen (Tests) */
  sende?: KontoSender;
}

interface ListeAntwort { katalog: string[]; zeilen: (RollenZelle & { person: string })[]; adminZahl: number; ohnePerson: number }

const strListe = (w: unknown): string[] => (Array.isArray(w) ? w.filter((x): x is string => typeof x === "string" && ROLLE.test(x)) : []);
const zahl = (w: unknown) => (typeof w === "number" && Number.isFinite(w) && w >= 0 ? Math.floor(w) : 0);

/** Antwort eines Fachs auf GET lesen (Unlesbares gilt als nicht erreichbar) */
function liesListe(fach: string, body: Record<string, unknown> | null): ListeAntwort | null {
  if (!body || body.fach !== fach || !Array.isArray(body.zeilen)) return null;
  const zeilen: ListeAntwort["zeilen"] = [];
  for (const z of body.zeilen as Record<string, unknown>[]) {
    if (!z || typeof z !== "object" || typeof z.person !== "string" || !z.person || z.person.length > 100) continue;
    const quelle = z.adminQuelle === "betrieb" || z.adminQuelle === "datenbank" ? z.adminQuelle : null;
    zeilen.push({ person: z.person, admin: z.admin === true, adminQuelle: z.admin === true ? quelle ?? "datenbank" : null, rechte: strListe(z.rechte), mcp: z.mcp === true });
  }
  return { katalog: strListe(body.katalog), zeilen, adminZahl: zahl(body.adminZahl), ohnePerson: zahl(body.ohnePerson) };
}

/** Fehler eines Fachs als HttpError weiterreichen (Text und Code des Fachs; ohne Antwort 503) */
function fachFehler(fach: string, r: TorAntwort): HttpError {
  if (r.status === 0) return new HttpError(503, `${fachName(fach)} ist gerade nicht erreichbar. Bitte später erneut versuchen.`, { code: "nicht-erreichbar" });
  const text = typeof r.body?.error === "string" ? r.body.error : "Das hat nicht geklappt.";
  const code = typeof r.body?.code === "string" ? r.body.code : undefined;
  const status = r.status === 400 || r.status === 403 || r.status === 404 || r.status === 409 ? r.status : 503;
  return new HttpError(status, text, code ? { code } : undefined);
}

export function rollenRouten(deps: RollenRoutenDeps): Hono {
  const app = new Hono();
  const jetztIso = () => new Date(deps.jetzt()).toISOString();
  const env = deps.env;

  /** Lehrkraft mit Konto-Sitzung (Kinder, Code-Sitzungen und gesperrte Personen nie), dazu: bestätigter Plattform-Admin? */
  const wer = async (c: Context) => {
    const { k, s } = kontoPruefung(() => { const k = deps.kontext(); return { k, s: verlangeVerwaltung(deps.sicht(k, c), "lehrkraft") }; });
    const plattform = s.plattformAdmin && await deps.plattformBestaetigt(k, s);
    return { k, s, plattform };
  };

  const personName = (k: KontoKontext, person: string): string => {
    const z = eine<{ fach: string; user_id: string }>(k.roh, "SELECT fach, user_id FROM konto__zuordnung WHERE person_id = ? ORDER BY fach LIMIT 1", person);
    return z ? fachZeile(k.roh, z.fach, z.user_id)?.name ?? "" : "";
  };

  const liste = async (k: KontoKontext, s: VerwaltungsSicht, plattform: boolean, fach: string): Promise<TorAntwort> => {
    const art: BelegArt = plattform ? "rollen-liste-plattform" : "rollen-liste";
    const beleg = bildeVerwaltungsBeleg({ person: s.personId, art, ziel: fach }, env(), deps.jetzt());
    if (!beleg) return { ok: false, status: 0, body: null, grund: "geheimnis" };
    return deps.tor(k)(fach, { methode: "GET", pfad: "/", header: { [BELEG_KOPF]: beleg, [PERSON_KOPF]: s.personId, [ART_KOPF]: art }, fristMs: TEILFRIST_MS });
  };

  const setzeImFach = async (k: KontoKontext, absender: string, plattform: boolean, a: { fach: string; person: string; rolle: string; vergeben: boolean }): Promise<TorAntwort> => {
    const art: BelegArt = plattform ? "rolle-setzen-plattform" : "rolle-setzen";
    const beleg = bildeVerwaltungsBeleg({ person: absender, art, ziel: setzZiel(a.fach, a.person, a.rolle, a.vergeben) }, env(), deps.jetzt());
    if (!beleg) return { ok: false, status: 0, body: null, grund: "geheimnis" };
    return deps.tor(k)(a.fach, {
      methode: "POST", pfad: "/", header: { [BELEG_KOPF]: beleg, [PERSON_KOPF]: absender, [ART_KOPF]: art },
      body: { person: a.person, rolle: a.rolle, vergeben: a.vergeben }, fristMs: TEILFRIST_MS,
    });
  };

  /** Nach einer wirksamen Änderung: Audit (`von`: wer gesetzt oder bestätigt hat) und Mitteilung (die Mitteilung läuft nebenher, ein Fehler dort ändert nichts am Ergebnis) */
  const nachher = (k: KontoKontext, von: string, a: { fach: string; person: string; rolle: string; vergeben: boolean }) => {
    kontoAudit(k.roh, a.vergeben ? "rolle-vergeben" : "rolle-entzogen", a.person, { fach: a.fach, rolle: a.rolle, zeit: jetztIso(), von });
    void sendeKontoMitteilung(k.roh, a.person, a.fach, { title: "Ihre Rechte", body: rollenMitteilung(fachName(a.fach), a.rolle, a.vergeben) }, { env: env(), send: deps.sende });
  };

  const freigabeSicht = (k: KontoKontext, f: FreigabeZeile, ich: string): RollenFreigabe => {
    const person = String(f.parameter.person ?? "");
    return {
      id: f.id, fach: String(f.parameter.fach ?? ""), person, name: personName(k, person), rolle: String(f.parameter.rolle ?? ""),
      angefragtAm: f.angefragtAm, verfaelltAm: f.verfaelltAm, eigene: f.angefragtVon === ich,
    };
  };

  /** `genannt`: ein gesperrtes Fach scheitert ohne Plattform-Recht an derselben Stelle mit demselben Text wie ein unbekanntes */
  const eingabe = async (c: Context, genannt: (fach: string) => boolean) => {
    let body: Record<string, unknown>;
    try { body = (await c.req.json()) as Record<string, unknown>; } catch { throw new HttpError(400, "Die Anfrage enthält kein gültiges JSON."); }
    const { fach, person, rolle, vergeben } = body ?? {};
    if (typeof fach !== "string" || !FACH_NAME.test(fach) || !faecherListe(env()).includes(fach) || !genannt(fach)) throw new HttpError(400, "Dieses Fach gibt es nicht.");
    if (typeof person !== "string" || !person || person.length > 100) throw new HttpError(400, "Ungültige Angabe: Person.");
    if (typeof rolle !== "string" || !ROLLE.test(rolle)) throw new HttpError(400, "Ungültige Angabe: Rolle.");
    if (typeof vergeben !== "boolean") throw new HttpError(400, "vergeben muss true oder false sein.");
    return { fach, person, rolle, vergeben };
  };

  app.get("/", async (c) => {
    const { k, s, plattform } = await wer(c);
    const genannt = fachFilter(plattform, env());
    const faecher = faecherListe(env()).filter((f) => FACH_NAME.test(f) && genannt(f));
    const antworten = await Promise.all(faecher.map(async (fach) => ({ fach, r: await liste(k, s, plattform, fach) })));
    const matrix: RollenMatrix = {
      ich: s.personId, plattformAdmin: plattform, frisch: s.frisch, zweitbestaetigung: zweitbestaetigungAktiv(env()), faecher: [], personen: [], freigaben: [],
    };
    const personen = new Map<string, RollenPerson>();
    return kontoPruefung(() => {
      for (const { fach, r } of antworten) {
        const gelesen = r.ok ? liesListe(fach, r.body) : null;
        const leer: RollenFach = { fach, status: r.status === 403 ? "kein-zugriff" : "nicht-erreichbar", katalog: [], darfAdmin: false, adminZahl: 0, ohnePerson: 0 };
        if (!gelesen) { matrix.faecher.push(leer); continue; }
        matrix.faecher.push({ fach, status: "ok", katalog: gelesen.katalog, darfAdmin: plattform, adminZahl: gelesen.adminZahl, ohnePerson: gelesen.ohnePerson });
        for (const z of gelesen.zeilen) {
          let p = personen.get(z.person);
          if (!p) {
            const zustand = eine<{ state: string }>(k.roh, "SELECT state FROM konto__person WHERE id = ?", z.person);
            p = { person: z.person, name: personName(k, z.person), gesperrt: zustand?.state === "gesperrt", zellen: {} };
            personen.set(z.person, p);
          }
          p.zellen[fach] = { admin: z.admin, adminQuelle: z.adminQuelle, rechte: z.rechte, mcp: z.mcp };
        }
      }
      // Fach-Admins ohne erreichbares eigenes Fach sehen die Seite mit „nicht erreichbar“; wer nirgends Fach-Admin ist, bekommt 403
      if (!plattform && matrix.faecher.every((f) => f.status === "kein-zugriff")) throw new HttpError(403, KEIN_PLATTFORM_ADMIN, { code: "kein-fach-admin" });
      matrix.personen = [...personen.values()].sort((a, b) => a.name.localeCompare(b.name, "de"));
      matrix.freigaben = offeneFreigaben(k.roh, jetztIso())
        .filter((f) => f.art === "rolle-vergeben" && (plattform || f.angefragtVon === s.personId) && genannt(String(f.parameter.fach ?? "")))
        .map((f) => freigabeSicht(k, f, s.personId));
      return c.json(matrix);
    });
  });

  app.put("/", async (c) => {
    const { k, s, plattform } = await wer(c);
    const a = await eingabe(c, fachFilter(plattform, env()));
    if (!plattform && a.rolle === "admin") throw new HttpError(403, "Fach-Admin vergeben nur Plattform-Admins.", { code: "nur-plattform" });
    if (a.vergeben && a.rolle === "admin" && !s.frisch) throw new HttpError(403, FRISCH_NOETIG, { code: "konto-frisch" });
    if (a.vergeben && a.person === s.personId) {
      // Selbstvergabe: nur über die Zweitbestätigung
      if (!zweitbestaetigungAktiv(env())) throw new HttpError(403, SELBST_GESPERRT, { code: "selbst-gesperrt" });
      const r = await liste(k, s, plattform, a.fach);
      if (r.status === 403) throw new HttpError(403, KEIN_PLATTFORM_ADMIN, { code: "kein-fach-admin" });
      const gelesen = r.ok ? liesListe(a.fach, r.body) : null;
      if (!gelesen) throw fachFehler(a.fach, r);
      if (![...gelesen.katalog, "mcp", "admin"].includes(a.rolle)) throw new HttpError(400, "Diese Rolle gibt es in diesem Fach nicht.", { code: "rolle-unbekannt" });
      if (!gelesen.zeilen.some((z) => z.person === a.person)) throw new HttpError(404, "Sie sind in diesem Fach keine Lehrkraft.", { code: "ohne-fach-person" });
      return kontoPruefung(() => {
        const f = legeFreigabeAn(k.roh, "rolle-vergeben", { fach: a.fach, person: a.person, rolle: a.rolle }, s.personId, jetztIso());
        return c.json({ wartet: true as const, freigabe: freigabeSicht(k, f, s.personId) }, 202);
      });
    }
    const r = await setzeImFach(k, s.personId, plattform, a);
    if (!r.ok) throw fachFehler(a.fach, r);
    const geaendert = r.body?.geaendert === true;
    if (geaendert) kontoPruefung(() => nachher(k, s.personId, a));
    return c.json({ ok: true as const, geaendert });
  });

  app.post("/freigaben/:id/bestaetigen", async (c) => {
    const { k, s, plattform } = await wer(c);
    if (!plattform) throw new HttpError(403, KEIN_PLATTFORM_ADMIN, { code: "kein-plattform-admin" });
    if (!s.frisch) throw new HttpError(403, FRISCH_NOETIG, { code: "konto-frisch" });
    const id = c.req.param("id");
    const f = kontoPruefung(() => freigabe(k.roh, id, jetztIso()));
    if (!f || f.status !== "offen" || f.art !== "rolle-vergeben") throw new HttpError(404, "Diese Freigabe gibt es nicht (mehr) oder sie ist abgelaufen.");
    const a = { fach: String(f.parameter.fach ?? ""), person: String(f.parameter.person ?? ""), rolle: String(f.parameter.rolle ?? ""), vergeben: true };
    if (f.angefragtVon === s.personId || a.person === s.personId) throw new HttpError(403, "Eine zweite Person muss bestätigen.", { code: "selbst-bestaetigen" });
    if (!FACH_NAME.test(a.fach) || !ROLLE.test(a.rolle) || !a.person) throw new HttpError(404, "Diese Freigabe ist nicht lesbar.");
    // Erst die Freigabe für sich beanspruchen (eine zweite gleichzeitige Bestätigung führt nichts mehr aus), dann das Fach; scheitert das Fach, ist sie wieder offen
    kontoPruefung(() => inTransaktion(k.roh, () => schliesseFreigabe(k.roh, f.id, "ausgefuehrt", s.personId, jetztIso())));
    const r = await setzeImFach(k, s.personId, true, a);
    if (!r.ok) {
      kontoPruefung(() => schreibe(k.roh, "UPDATE konto__freigabe SET status = 'offen', entschieden_von = NULL, entschieden_am = NULL WHERE id = ? AND status = 'ausgefuehrt'", f.id));
      throw fachFehler(a.fach, r);
    }
    const geaendert = r.body?.geaendert === true;
    if (geaendert) kontoPruefung(() => nachher(k, s.personId, a));
    return c.json({ ok: true as const, geaendert });
  });

  app.post("/freigaben/:id/ablehnen", async (c) => {
    const { k, s, plattform } = await wer(c);
    return kontoPruefung(() => {
      const f = freigabe(k.roh, c.req.param("id"), jetztIso());
      if (!f || f.status !== "offen" || f.art !== "rolle-vergeben") throw new HttpError(404, "Diese Freigabe gibt es nicht (mehr) oder sie ist abgelaufen.");
      const eigene = f.angefragtVon === s.personId;
      if (!eigene && !plattform) throw new HttpError(403, KEIN_PLATTFORM_ADMIN, { code: "kein-plattform-admin" });
      schliesseFreigabe(k.roh, f.id, eigene ? "zurueckgenommen" : "abgelehnt", s.personId, jetztIso());
      return c.json({ ok: true as const });
    });
  });

  return app;
}
