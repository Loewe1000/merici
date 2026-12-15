// Interne Rollen-Routen eines Fachs (Plan einheitliche Anmeldung, Paket 17.2 und 17.1 Nr. 9): Die Verwaltung an der Wurzel (konto/rollen-routes.ts)
// liest und setzt hier die Rollen DIESES Fachs. Nur mit Schalter KONTO_VERWALTUNG, dem Geheimnis in x-konto-intern und einem gültigen Beleg der
// Verwaltung, sonst 404 (kein Orakel). Der Verteiler leitet /api/konto/intern/… nie aus dem Browser weiter.
//
//   GET  /api/konto/intern/rollen    Katalog und Rollen aller Lehrkräfte dieses Fachs mit Konto-Person-IDs (konto__zuordnung), ohne Namen. Die Namen
//                                    liefert die Konto-Schicht an der Wurzel. Lehrkräfte ohne Konto-Person zählen nur (ohnePerson, adminZahl).
//   POST /api/konto/intern/rollen    { person, rolle, vergeben }: Rolle der Konto-Person in diesem Fach setzen.
//
// Das Fach prüft selbst (der Beleg sagt nur, wer fragt und was):
//   - Ziel ist eine Lehrkraft dieses Fachs (users.role = teacher). Kinder bekommen nie Rechte (403).
//   - Absender laut Beleg Plattform-Admin (Art rolle-setzen-plattform, von der Wurzel nach Bestätigung durch ein Fach ausgestellt) oder Fach-Admin
//     DIESES Fachs (isAdmin der Fach-Person des Absenders). Fach-Admins vergeben nie „admin“ (403).
//   - Niemand vergibt sich selbst etwas (403); die Wurzel holt dafür die Zweitbestätigung ein, die dann eine andere Person ausführt.
//   - Admin aus der Betreibereinstellung ist nicht entziehbar (409 betrieb), der letzte Admin des Fachs (Datenbank und Betrieb zusammen) auch nicht (409).
// Gesetzt wird über den Einhängepunkt (rollen-register.ts), also mit setRole und revokeMcpRole des Fachs. Ohne Laufzeit-Import von @app.

import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import { BELEG_KOPF, istInternerAufruf, TEST_AUSFALL_ANTWORT, testAusfall } from "../kennzahlen/intern.ts";
import { registrierteRollen, setzbareRollen, type RollenQuelle, type RollenZeile } from "../rollen-register.ts";
import { eine, kontoFach } from "./db.ts";
import { personDerFachPerson } from "./personen.ts";
import { kontoVerwaltungAn } from "./schalter.ts";
import { kontoKontext, kontoPruefung, type KontoKontext } from "./sitzung.ts";
import { ART_KOPF, PERSON_KOPF, pruefeVerwaltungsBeleg, type BelegArt } from "./verwaltung-recht.ts";
import type { RollenZelle } from "../../src/shared/verwaltung-types.ts";

type Umgebung = Record<string, string | undefined>;

/** Pfad der internen Rollen-Routen im Fach */
export const ROLLEN_INTERN_BASIS = "/api/konto/intern/rollen";

/** Ziel des Belegs beim Setzen: Fach, Zielperson, Rolle und Richtung, damit ein Beleg nie für eine andere Änderung gilt */
export const setzZiel = (fach: string, person: string, rolle: string, vergeben: boolean): string => `${fach}|${person}|${rolle}|${vergeben ? 1 : 0}`;

export interface RollenListeAntwort {
  fach: string;
  katalog: string[];
  zeilen: (RollenZelle & { person: string })[];
  adminZahl: number;
  ohnePerson: number;
}

export interface RollenInternDeps {
  db: DatabaseSync;
  /** Ist die Fach-Person (users.id) Admin dieses Fachs? (isAdmin des Fachs) */
  istAdmin: (userId: string) => boolean;
  /** Rollen des Fachs (Standard: registrierte Quelle; Tests reichen je Fach eine eigene herein) */
  rollen?: () => RollenQuelle | null;
  env?: Umgebung;
  jetzt?: () => number;
}

const zelle = (z: RollenZeile): RollenZelle => ({ admin: z.admin, adminQuelle: z.adminQuelle, rechte: [...z.rechte], mcp: z.mcp });

export function rollenInternRouten(deps: RollenInternDeps): Hono {
  const env = () => deps.env ?? process.env;
  const jetzt = () => (deps.jetzt ? deps.jetzt() : Date.now());
  const quelle = () => (deps.rollen ? deps.rollen() : registrierteRollen());
  const app = new Hono();
  const nichts = (c: Context) => c.json({ error: "Nicht gefunden.", code: "nicht-gefunden" }, 404);
  const tuer = (c: Context): boolean => kontoVerwaltungAn(env()) && istInternerAufruf(c.req.header("x-konto-intern"), env());

  app.use("*", async (c, next) => {
    if (tuer(c) && await testAusfall(kontoFach(deps.db) ?? "", env())) return c.json(TEST_AUSFALL_ANTWORT, 503);
    await next();
  });

  /** Fach-Person einer Konto-Person in diesem Fach (users.id und users.role) oder null */
  const fachPerson = (k: KontoKontext, person: string): { id: string; role: string } | null => {
    const z = eine<{ user_id: string }>(k.roh, "SELECT user_id FROM konto__zuordnung WHERE person_id = ? AND fach = ?", person, k.fach);
    if (!z) return null;
    return (deps.db.prepare("SELECT id, role FROM users WHERE id = ?").get(z.user_id) as { id: string; role: string } | undefined) ?? null;
  };
  /** Ist der Absender Fach-Admin dieses Fachs? */
  const absenderAdmin = (k: KontoKontext, person: string): string | null => {
    const u = fachPerson(k, person);
    return u && u.role === "teacher" && deps.istAdmin(u.id) ? u.id : null;
  };

  app.get("/", (c) => {
    if (!tuer(c)) return nichts(c);
    const fach = kontoFach(deps.db);
    const person = c.req.header(PERSON_KOPF) ?? "";
    const art = c.req.header(ART_KOPF) as BelegArt | undefined;
    if (!fach || !person || person.length > 100 || (art !== "rollen-liste" && art !== "rollen-liste-plattform")) return nichts(c);
    if (pruefeVerwaltungsBeleg(c.req.header(BELEG_KOPF), { person, art, ziel: fach }, env(), jetzt()) !== "ok") return nichts(c);
    return kontoPruefung(() => {
      const k = kontoKontext(deps.db, false, env());
      if (!k) return nichts(c);
      if (art !== "rollen-liste-plattform" && !absenderAdmin(k, person)) return c.json({ error: "Dafür fehlt die Berechtigung.", code: "kein-fach-admin" }, 403);
      const q = quelle();
      if (!q) return c.json({ error: "Die Rollen dieses Fachs sind gerade nicht erreichbar.", code: "rollen-fehlen" }, 503);
      const zeilen = q.uebersicht();
      const antwort: RollenListeAntwort = {
        fach, katalog: [...q.katalog()], zeilen: [], adminZahl: zeilen.filter((z) => z.admin).length, ohnePerson: 0,
      };
      for (const z of zeilen) {
        const p = personDerFachPerson(k.roh, fach, z.userId);
        if (p) antwort.zeilen.push({ person: p, ...zelle(z) });
        else antwort.ohnePerson += 1;
      }
      return c.json(antwort);
    });
  });

  app.post("/", async (c) => {
    if (!tuer(c)) return nichts(c);
    const fach = kontoFach(deps.db);
    const absender = c.req.header(PERSON_KOPF) ?? "";
    const art = c.req.header(ART_KOPF) as BelegArt | undefined;
    if (!fach || !absender || absender.length > 100 || (art !== "rolle-setzen" && art !== "rolle-setzen-plattform")) return nichts(c);
    let body: Record<string, unknown>;
    try { body = (await c.req.json()) as Record<string, unknown>; } catch { return nichts(c); }
    const { person, rolle, vergeben } = body ?? {};
    if (typeof person !== "string" || !person || person.length > 100 || typeof rolle !== "string" || rolle.length > 40 || typeof vergeben !== "boolean") return nichts(c);
    if (pruefeVerwaltungsBeleg(c.req.header(BELEG_KOPF), { person: absender, art, ziel: setzZiel(fach, person, rolle, vergeben) }, env(), jetzt()) !== "ok") return nichts(c);
    return kontoPruefung(() => {
      const k = kontoKontext(deps.db, false, env());
      if (!k) return nichts(c);
      const q = quelle();
      if (!q) return c.json({ error: "Die Rollen dieses Fachs sind gerade nicht erreichbar.", code: "rollen-fehlen" }, 503);
      if (!setzbareRollen(q.katalog()).includes(rolle)) return c.json({ error: "Diese Rolle gibt es in diesem Fach nicht.", code: "rolle-unbekannt" }, 400);
      const plattform = art === "rolle-setzen-plattform";
      const durch = absenderAdmin(k, absender);
      if (!plattform && !durch) return c.json({ error: "Dafür fehlt die Berechtigung.", code: "kein-fach-admin" }, 403);
      if (!plattform && rolle === "admin") return c.json({ error: "Fach-Admin vergeben nur Plattform-Admins.", code: "nur-plattform" }, 403);
      if (vergeben && absender === person) return c.json({ error: "Sich selbst eine Rolle zu geben, braucht die Bestätigung einer zweiten Person.", code: "selbst" }, 403);
      const ziel = fachPerson(k, person);
      if (!ziel) return c.json({ error: "Diese Person hat in diesem Fach kein Konto.", code: "ohne-fach-person" }, 404);
      if (ziel.role !== "teacher") return c.json({ error: "Rollen gibt es nur für Lehrkräfte.", code: "keine-lehrkraft" }, 403);
      const alle = q.uebersicht();
      const vorher = alle.find((z) => z.userId === ziel.id);
      const hat = (z: RollenZeile | undefined) => !!z && (rolle === "admin" ? z.admin : rolle === "mcp" ? z.mcp : z.rechte.includes(rolle));
      if (rolle === "admin" && !vergeben && vorher?.admin) {
        if (vorher.adminQuelle === "betrieb") return c.json({ error: "Dieser Admin steht in der Betreibereinstellung und lässt sich hier nicht entziehen.", code: "betrieb" }, 409);
        if (alle.filter((z) => z.admin).length <= 1) return c.json({ error: "Das ist der letzte Admin dieses Fachs. Vergeben Sie zuerst einer anderen Lehrkraft das Recht.", code: "letzter-admin" }, 409);
      }
      // Fachrechte eines Admins aus der Betreibereinstellung: wirken ohnehin implizit, die Zeile ändert nichts an der Wirkung
      const geaendert = vergeben !== hat(vorher);
      if (geaendert) q.setzen(ziel.id, rolle, vergeben, plattform ? (fachPerson(k, absender)?.id ?? null) : durch);
      return c.json({ ok: true as const, fach, geaendert });
    });
  });

  app.all("*", nichts);
  return app;
}
