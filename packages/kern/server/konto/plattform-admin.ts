// Plattform-Admin (Plan einheitliche Anmeldung, 2.5, Runde 4 und 6): eine Betreiberliste in der Umgebung (KONTO_ADMIN_UUIDS, iserv_uuid-Werte,
// nie Anmeldenamen), zur Anfragezeit geprüft. Das Recht hängt an
//   (a) einer gültigen Konto-Sitzung dieses Browsers (nur der IServ-Login über den Umgebungsanbieter stellt sie aus, 2.3),
//   (b) der iserv_uuid, die DIESE Sitzung aus den Claims ihrer Anmeldung mitbringt (Spalte konto__sitzung.uuid), nicht an „der“
//       Identitätszeile einer Person (es gibt je Fach eine) und nicht an Fach-Rolle, Anmeldename, origin oder Admin-Gruppen,
//   (c) einer Fach-Person der Anfrage mit Rolle „teacher“, die zu derselben Konto-Person gehört wie die Sitzung.
// Beide Seiten des UUID-Vergleichs sind klein geschrieben (die Liste wird so gelesen, die Sitzung speichert den Wert, wie IServ ihn liefert).
// Heikle Operationen (Zusammenführen, Trennen, Sperren, Entsperren, Bestätigen) verlangen zusätzlich eine frische Anmeldung: die Konto-Sitzung
// ist jünger als 15 Minuten (Plan 2.5 b), weil sie sonst 30 Tage gleitend gilt.
// Ohne Konto-Sitzung (KONTO_SITZUNG=aus in diesem Fach, Fach-Cookie ohne Konto-Anmeldung, Code, Einladung, lokaler Admin) gibt es kein Recht.
// Ohne Laufzeit-Import von @app.

import type { Context } from "hono";
import { HttpError } from "../errors.ts";
import { personDerFachPerson } from "./personen.ts";
import { plattformAdminUuids } from "./schalter.ts";
import { frischAngemeldet } from "./mcp-ablauf.ts";
import { kontoSitzungDesBrowsers, type KontoKontext } from "./sitzung.ts";

type Umgebung = Record<string, string | undefined>;

export interface PlattformAdminSicht {
  /** Konto-Person der Sitzung (Zielperson) */
  personId: string;
  /** uuid der Sitzung in Kleinschreibung */
  uuid: string;
  /** Zeitpunkt der Anmeldung, die die Konto-Sitzung ausgestellt hat */
  angelegt: string;
  /** die Anmeldung ist jünger als 15 Minuten */
  frisch: boolean;
}

export const KEIN_PLATTFORM_ADMIN = "Dafür fehlt die Berechtigung.";
export const FRISCH_NOETIG = "Für diese Aktion ist eine frische Anmeldung nötig. Bitte erneut anmelden und es dann nochmal versuchen.";

/** Gehört die uuid (beliebige Schreibweise) zur Betreiberliste? */
export function istPlattformAdminUuid(uuid: string | null | undefined, env: Umgebung = process.env): boolean {
  const u = (uuid ?? "").trim().toLowerCase();
  return !!u && plattformAdminUuids(env).includes(u);
}

/** Wie viele Plattform-Admins führt die Liste? Mit mindestens zwei gilt die Zweitbestätigung (2.5 c), mit weniger entfällt sie ausdrücklich. */
export const zweitbestaetigungAktiv = (env: Umgebung = process.env): boolean => plattformAdminUuids(env).length >= 2;

/** Die Plattform-Admin-Sicht dieser Anfrage oder null (kein Recht). Fail-closed liegt beim Aufrufer (kontoPruefung). */
export function plattformAdminDerAnfrage(k: KontoKontext, c: Context, fachUser: { id: string; role: string } | null, opt: { env?: Umgebung; jetzt?: number } = {}): PlattformAdminSicht | null {
  const env = opt.env ?? process.env;
  const jetzt = opt.jetzt ?? Date.now();
  if (!k.sitzungAn || !fachUser || fachUser.role !== "teacher" || !plattformAdminUuids(env).length) return null;
  const sitzung = kontoSitzungDesBrowsers(k, c, jetzt);
  if (!sitzung || !istPlattformAdminUuid(sitzung.uuid, env)) return null;
  if (personDerFachPerson(k.roh, k.fach, fachUser.id) !== sitzung.personId) return null;
  return { personId: sitzung.personId, uuid: sitzung.uuid!.trim().toLowerCase(), angelegt: sitzung.angelegt, frisch: frischAngemeldet(sitzung.angelegt, jetzt) };
}

/** Wirft 403 ohne Recht (immer dieselbe Antwort, kein Hinweis, ob es die Liste gibt) */
export function verlangePlattformAdmin(a: PlattformAdminSicht | null): PlattformAdminSicht {
  if (!a) throw new HttpError(403, KEIN_PLATTFORM_ADMIN, { code: "kein-plattform-admin" });
  return a;
}

/** Wirft 403 mit Code konto-frisch, wenn die Anmeldung zu alt ist */
export function verlangeFrisch(a: PlattformAdminSicht): PlattformAdminSicht {
  if (!a.frisch) throw new HttpError(403, FRISCH_NOETIG, { code: "konto-frisch" });
  return a;
}
