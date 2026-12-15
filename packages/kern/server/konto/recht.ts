// Rechte für die fachübergreifenden Ansichten in konto__recht (Plan einheitliche Anmeldung, 8.1, 2.5):
//   ansicht-admin  Plattform-Admin-Ansicht ohne Neustart des Containers (die Umgebungsliste KONTO_ADMIN_UUIDS ändert sich nur mit einem
//                  Neustart). Wird von einer Plattform-Admin-Person mit Audit und, bei mindestens zwei Plattform-Admins, Zweitbestätigung vergeben
//                  (freigabe.ts, Art „recht-vergeben“) und sofort widerrufen: Der Widerruf wirkt bei der nächsten Anfrage, die Rechteprüfung liest bei
//                  jeder Anfrage (ansicht-recht.ts).
//   schulzahlen    nur die Schulübersicht in der engen Fassung (Zahlen, nie Namen) für eine Schulleitung ohne Fach-Rolle.
// Beide verlangen eine Person im Konto, die nicht gesperrt ist und in KEINER Zuordnung Schüler:in ist (das Recht selbst ist die Bestätigung
// durch die Plattform-Admins; eine Schulleitung ohne Lehrkraft-Rolle in einem Fach käme sonst nie hinein). Eine Person mit Schüler-Zuordnung
// bekommt das Recht nicht. Ohne Laufzeit-Import von @app.

import { kontoAudit } from "./audit.ts";
import { alle, eine, inTransaktion, schreibe, type KontoRoh } from "./db.ts";
import { KlassenFehler } from "./klassenlehrkraft.ts";
import { zielPerson } from "./personen.ts";

export type RechtArt = "ansicht-admin" | "schulzahlen";
export const RECHT_ARTEN: readonly RechtArt[] = ["ansicht-admin", "schulzahlen"];
export const istRechtArt = (x: unknown): x is RechtArt => typeof x === "string" && (RECHT_ARTEN as readonly string[]).includes(x);

export interface RechtZeile { personId: string; recht: RechtArt; vergebenVon: string | null; vergebenAm: string }

/** Nicht widerrufene Rechte einer Person (Zielperson), neueste zuerst */
export function aktiveRechte(roh: KontoRoh, personId: string): RechtArt[] {
  const ziel = zielPerson(roh, personId);
  const arten = alle<{ person_id: string; recht: RechtArt }>(roh, "SELECT person_id, recht FROM konto__recht WHERE widerrufen_am IS NULL")
    .filter((r) => zielPerson(roh, r.person_id) === ziel)
    .map((r) => r.recht);
  return [...new Set(arten)];
}

/** Alle nicht widerrufenen Rechte (für die Verwaltung) */
export function alleRechte(roh: KontoRoh): RechtZeile[] {
  return alle<{ person_id: string; recht: RechtArt; vergeben_von: string | null; vergeben_am: string }>(roh, "SELECT person_id, recht, vergeben_von, vergeben_am FROM konto__recht WHERE widerrufen_am IS NULL ORDER BY vergeben_am")
    .map((r) => ({ personId: zielPerson(roh, r.person_id), recht: r.recht, vergebenVon: r.vergeben_von, vergebenAm: r.vergeben_am }));
}

export interface RechtVergeben { person: string; recht: RechtArt; vergeben: boolean }

/**
 * Vergibt ein Recht (eine Transaktion, `vorCommit` läuft darin vor COMMIT: dort schließt die Zweitbestätigung ihre Freigabe, scheitert sie,
 * gilt nichts). Verweigert für gesperrte Personen und Personen mit Schüler-Zuordnung oder ohne Zuordnung. Ein schon vorhandenes Recht bleibt (vergeben=false).
 */
export function vergibRecht(roh: KontoRoh, opt: { personId: string; recht: RechtArt; von: string; jetzt: string; vorCommit?: (r: RechtVergeben) => void }): RechtVergeben {
  return inTransaktion(roh, () => {
    const person = zielPerson(roh, opt.personId);
    if (!istRechtArt(opt.recht)) throw new KlassenFehler("unbekannt", "Dieses Recht gibt es nicht.");
    const p = eine<{ state: string }>(roh, "SELECT state FROM konto__person WHERE id = ?", person);
    if (!p) throw new KlassenFehler("unbekannt", "Diese Person gibt es nicht.");
    if (p.state === "gesperrt") throw new KlassenFehler("keine-berechtigung", "Eine gesperrte Person bekommt kein Recht.");
    const rollen = alle<{ rolle: string }>(roh, "SELECT rolle FROM konto__zuordnung WHERE person_id = ?", person).map((z) => z.rolle);
    if (rollen.includes("student")) throw new KlassenFehler("schueler", "Eine Person mit Schüler-Zuordnung bekommt dieses Recht nicht.");
    if (!rollen.length) throw new KlassenFehler("keine-lehrkraft", "Diese Person hat keine Zuordnung.");
    const schon = aktiveRechte(roh, person).includes(opt.recht);
    if (!schon) {
      schreibe(roh, "INSERT INTO konto__recht (person_id, recht, vergeben_von, vergeben_am) VALUES (?, ?, ?, ?)", person, opt.recht, zielPerson(roh, opt.von), opt.jetzt);
      kontoAudit(roh, "recht-vergeben", person, { fach: opt.recht, zahl: 1, zeit: opt.jetzt, von: zielPerson(roh, opt.von) });
    }
    const ergebnis = { person, recht: opt.recht, vergeben: !schon };
    opt.vorCommit?.(ergebnis);
    return ergebnis;
  });
}

/** Widerruft das Recht (sofort wirksam). Liefert die Zahl der widerrufenen Zeilen. */
export function widerrufeRecht(roh: KontoRoh, personId: string, recht: RechtArt, jetzt: string, von: string): number {
  return inTransaktion(roh, () => {
    const ziel = zielPerson(roh, personId);
    let n = 0;
    for (const r of alle<{ person_id: string; vergeben_am: string }>(roh, "SELECT person_id, vergeben_am FROM konto__recht WHERE recht = ? AND widerrufen_am IS NULL", recht)) {
      if (zielPerson(roh, r.person_id) !== ziel) continue;
      n += Number(schreibe(roh, "UPDATE konto__recht SET widerrufen_am = ? WHERE person_id = ? AND recht = ? AND vergeben_am = ?", jetzt, r.person_id, recht, r.vergeben_am).changes);
    }
    if (n) kontoAudit(roh, "recht-widerrufen", ziel, { fach: recht, zahl: n, zeit: jetzt, von: zielPerson(roh, von) });
    return n;
  });
}
