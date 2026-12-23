// Interne Frage des Verteilers für die nur für Plattform-Admins sichtbaren Fächer (FAECHER_NUR_ADMIN, apps/merici-alle/nur-admin.mjs):
// GET /api/konto/intern/plattform-admin mit dem Konto-Cookie des Browsers, Antwort { admin: true | false }. Nur mit x-konto-intern (Geheimnis
// des Verteilers), sonst 404; der Verteiler leitet den Pfad nie aus dem Browser weiter. Die Route läuft vor CSRF-Schutz und
// Sitzungs-Middleware: Sie liest nur das Konto-Cookie und stellt nie eine Fach-Sitzung aus. Anders als die internen Routen der Verwaltung
// hängt sie nicht an KONTO_VERWALTUNG.
//
// Ja nur, wenn alles stimmt: gültige Konto-Sitzung (keine Code-Sitzung, Person nicht gesperrt), uuid in KONTO_ADMIN_UUIDS und eine
// Fach-Person IN DIESEM Fach mit users.role = teacher (die Rolle in konto__zuordnung allein dient nur der Anzeige).
// Ohne Laufzeit-Import von @app.

import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import { INTERN_KOPF, istInternerAufruf } from "../kennzahlen/intern.ts";
import { eine } from "./db.ts";
import { kontoKontext, kontoPruefung } from "./sitzung.ts";
import { verwaltungsSicht } from "./verwaltung-recht.ts";

type Umgebung = Record<string, string | undefined>;

export const PLATTFORM_ADMIN_INTERN_BASIS = "/api/konto/intern/plattform-admin";

export function plattformAdminInternRouten(deps: { db: DatabaseSync; secure: boolean; env?: Umgebung; jetzt?: () => number }): Hono {
  const { db, secure } = deps;
  const r = new Hono();
  const istAdmin = (c: Context, env: Umgebung) => {
    const k = kontoKontext(db, secure, env);
    if (!k) return false;
    const sicht = verwaltungsSicht(k, c, { env, jetzt: deps.jetzt?.() });
    if (!sicht?.plattformAdmin) return false;
    const z = eine<{ user_id: string }>(k.roh, "SELECT user_id FROM konto__zuordnung WHERE person_id = ? AND fach = ?", sicht.personId, k.fach);
    if (!z) return false;
    const user = k.db.prepare("SELECT role FROM users WHERE id = ?").get(z.user_id) as { role: string } | undefined;
    return user?.role === "teacher";
  };
  r.get("/", (c) => {
    const env = deps.env ?? process.env;
    if (!istInternerAufruf(c.req.header(INTERN_KOPF), env)) return c.json({ error: "Nicht gefunden.", code: "nicht-gefunden" }, 404);
    const admin = kontoPruefung(() => istAdmin(c, env));
    c.header("Cache-Control", "no-store");
    return c.json({ admin });
  });
  return r;
}
