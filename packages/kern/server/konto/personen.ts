// Personen des gemeinsamen Kontos (Plan einheitliche Anmeldung, 2.2, 2.9, 4.2): Anlegen, Zuordnung, Identität, Zweifelsfälle, Abgleich
// der Kennungen. Der Login-Schritt kontoNachLogin() läuft nach provisionUser, nur für Logins über den Umgebungs-IServ, und ändert
// nie etwas an den Fach-Tabellen. Er verknüpft nur mit einem harten Merkmal (iserv_uuid, sonst Aussteller und sub), nie über Namen.
//
// Eine Linie: Lieber nicht zusammenführen als falsch. Alles Zweifelhafte bleibt getrennt und wird als offener Vorschlag festgehalten:
//   - die Treffer gehören zu mehreren Personen (iserv_uuid und sub zeigen auf verschiedene, oder zwei Personen mit gleichem Schlüssel),
//   - die Rolle ist verschieden (Lehrkraft in einem, Schüler:in im anderen Fach),
//   - die Person hat im Fach schon eine andere Fach-Person (UNIQUE person_id, fach),
//   - eine Kennung gehört schon einer anderen Person.
// Ein Zweifelsfall verhindert die Verknüpfung, nie den Login: Fehler und Zweifel brechen die Anmeldung im Fach nie ab.
//
// Suchreihenfolge (fest, 2.9): erst (Fach, users.id) der anmeldenden Fach-Person, dann iserv_uuid, dann Aussteller und sub.
// Suchen und Anlegen laufen in einer BEGIN-IMMEDIATE-Transaktion über roh() mit erneuter Suche darin: Zwei Worker, die dieselbe
// IServ-Person gleichzeitig anmelden (zwei Tabs, eine Klasse zugleich), legen sonst je eine Person mit gleicher iserv_uuid an.
// Ohne Laufzeit-Import von @app: nur node:sqlite und die Konto-Module.

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { AUDIT_SYSTEM, kontoAudit } from "./audit.ts";
import { alle, eine, inTransaktion, kontoFach, kontoRoh, kontoSchemaDa, schreibe, type KontoRoh } from "./db.ts";
import { klassenDerLehrkraft, schreibeKlassen } from "./klasse.ts";
import { kontoSchichtAktiv } from "./schalter.ts";
import { istGesperrtesPaar, legeVorschlagAn, schluesselVon, type Grund, type VorschlagSeite } from "./vorschlaege.ts";

export type Rolle = "teacher" | "student";

/** Was der Login-Schritt über die angemeldete Fach-Person wissen muss (aus users nach provisionUser) */
export interface KontoLogin {
  /** users.id im eigenen Fach */
  userId: string;
  rolle: Rolle;
  /** IServ-Kennungen der Anmeldung (users.sub, users.iserv_uuid) */
  sub: string;
  uuid: string | null;
  /** Aussteller der Kennung; bei IServ aus der Umgebung fest „iserv“ */
  aussteller?: string;
  /** users.origin; „demo“ wird nie zugeordnet */
  origin?: string | null;
}

export type LoginErgebnis =
  | { art: "aus" }
  | { art: "kein-schema" }
  | { art: "ignoriert"; grund: "demo" | "ohne-kennung" }
  /** vorschlaege: neue Zweifelsfälle, die dieser Login zusätzlich angelegt hat (Kennung schon vergeben, Rolle verschieden) */
  | { art: "angelegt" | "verknuepft" | "bekannt"; personId: string; vorschlaege: number }
  | { art: "zweifel"; grund: Grund; vorschlaege: number };

interface ZuordnungRow { fach: string; user_id: string; person_id: string; rolle: Rolle }
interface IdentRow { person_id: string; fach: string; user_id: string; aussteller: string; sub: string; iserv_uuid: string | null }

/** Folgt merged_into bis zur Zielperson (eine zusammengeführte Person gilt als ihre Zielperson) */
export function zielPerson(roh: KontoRoh, id: string): string {
  let aktuell = id;
  for (let i = 0; i < 25; i++) {
    const zeile = eine<{ merged_into: string | null }>(roh, "SELECT merged_into FROM konto__person WHERE id = ?", aktuell);
    if (!zeile?.merged_into) return aktuell;
    aktuell = zeile.merged_into;
  }
  throw new Error("Zusammenführung von Personen ist zyklisch");
}

/** Gegenrichtung: die Person und alle in sie zusammengeführten (über merged_into, auch über mehrere Stufen), als SQL mit einem Parameter (Zielperson) */
export const KETTE = "WITH RECURSIVE kette(id) AS (SELECT ? UNION SELECT p.id FROM konto__person p JOIN kette ON p.merged_into = kette.id)";

/** Die Konto-Person einer Fach-Person (Zielperson) oder null, wenn sie keine Zuordnung hat */
export function personDerFachPerson(roh: KontoRoh, fach: string, userId: string): string | null {
  const z = eine<{ person_id: string }>(roh, "SELECT person_id FROM konto__zuordnung WHERE fach = ? AND user_id = ?", fach, userId);
  return z ? zielPerson(roh, z.person_id) : null;
}

const schluesselDerFachPerson = (roh: KontoRoh, fach: string, userId: string): string | null => {
  const i = eine<IdentRow>(roh, "SELECT * FROM konto__identitaet WHERE fach = ? AND user_id = ?", fach, userId);
  return i ? schluesselVon({ aussteller: i.aussteller, sub: i.sub, uuid: i.iserv_uuid })[0] : null;
};

const seiteVon = (roh: KontoRoh, fach: string, userId: string): VorschlagSeite => ({ fach, userId, schluessel: schluesselDerFachPerson(roh, fach, userId) });

/** Alle Identitätszeilen mit gleicher iserv_uuid oder gleichem (Aussteller, sub), ohne die eigene Zeile */
function treffer(roh: KontoRoh, fach: string, login: Required<Pick<KontoLogin, "userId" | "sub" | "aussteller">> & { uuid: string | null }): IdentRow[] {
  const mitUuid = login.uuid ? alle<IdentRow>(roh, "SELECT * FROM konto__identitaet WHERE iserv_uuid = ?", login.uuid) : [];
  const mitSub = alle<IdentRow>(roh, "SELECT * FROM konto__identitaet WHERE aussteller = ? AND sub = ?", login.aussteller, login.sub);
  const sicht = new Map<string, IdentRow>();
  for (const r of [...mitUuid, ...mitSub]) if (!(r.fach === fach && r.user_id === login.userId)) sicht.set(`${r.fach}\0${r.user_id}`, r);
  return [...sicht.values()];
}

function neuePerson(roh: KontoRoh, jetzt: string): string {
  const id = crypto.randomUUID();
  schreibe(roh, "INSERT INTO konto__person (id, created_at, state) VALUES (?, ?, 'aktiv')", id, jetzt);
  return id;
}

function legeZuordnungAn(roh: KontoRoh, personId: string, fach: string, userId: string, rolle: Rolle, jetzt: string) {
  schreibe(
    roh,
    "INSERT INTO konto__zuordnung (fach, user_id, person_id, quelle, rolle, stand, created_at, created_by, claims_stand) VALUES (?, ?, ?, 'auto', ?, ?, ?, NULL, ?)",
    fach, userId, personId, rolle, jetzt, jetzt, jetzt,
  );
}

function legeIdentitaetAn(roh: KontoRoh, personId: string, fach: string, l: { userId: string; aussteller: string; sub: string; uuid: string | null }, jetzt: string) {
  schreibe(roh, "INSERT INTO konto__identitaet (person_id, fach, user_id, aussteller, sub, iserv_uuid, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)", personId, fach, l.userId, l.aussteller, l.sub, l.uuid, jetzt);
}

/**
 * Gleicht die Identitätszeile des Fachs mit den Kennungen der Anmeldung ab (Drift, 2.9). Die uuid ist der harte Schlüssel: gleiche uuid,
 * andere sub: sub aktualisieren. Gleiche sub, neue uuid: aktualisieren, wenn die uuid keiner anderen Person (und keiner anderen Zeile
 * desselben Fachs) gehört. Ein fehlender uuid-Claim lässt die gespeicherte uuid stehen (wie COALESCE in provisionUser).
 * Gehört ein neuer Wert schon jemand anderem, entsteht ein Zweifelsfall und der Wert bleibt unverändert. Liefert die Zahl der Zweifelsfälle.
 */
function kennungAbgleichen(roh: KontoRoh, personId: string, fach: string, l: { userId: string; aussteller: string; sub: string; uuid: string | null }, jetzt: string): number {
  const ident = eine<IdentRow>(roh, "SELECT * FROM konto__identitaet WHERE fach = ? AND user_id = ?", fach, l.userId);
  const meine: VorschlagSeite = { fach, userId: l.userId, schluessel: schluesselVon(l)[0] };
  let zweifel = 0;
  if (!ident) {
    const inhaber = eine<{ user_id: string }>(roh, "SELECT user_id FROM konto__identitaet WHERE fach = ? AND ((aussteller = ? AND sub = ?) OR (iserv_uuid IS NOT NULL AND iserv_uuid = ?))", fach, l.aussteller, l.sub, l.uuid);
    if (inhaber) return legeVorschlagAn(roh, meine, seiteVon(roh, fach, inhaber.user_id), "kennung-konflikt", jetzt) ? 1 : 0;
    legeIdentitaetAn(roh, personId, fach, l, jetzt);
    return 0;
  }
  let sub = ident.sub;
  let uuid = ident.iserv_uuid;
  let geaendert = 0;
  if (l.sub !== ident.sub) {
    const inhaber = eine<{ user_id: string }>(roh, "SELECT user_id FROM konto__identitaet WHERE fach = ? AND aussteller = ? AND sub = ? AND user_id <> ?", fach, ident.aussteller, l.sub, l.userId);
    if (inhaber) { if (legeVorschlagAn(roh, meine, seiteVon(roh, fach, inhaber.user_id), "kennung-konflikt", jetzt)) zweifel++; }
    else { sub = l.sub; geaendert++; }
  }
  if (l.uuid !== null && l.uuid !== ident.iserv_uuid) {
    const andere = alle<{ person_id: string; fach: string; user_id: string }>(roh, "SELECT person_id, fach, user_id FROM konto__identitaet WHERE iserv_uuid = ? AND NOT (fach = ? AND user_id = ?)", l.uuid, fach, l.userId);
    const fremd = andere.find((r) => r.fach === fach || zielPerson(roh, r.person_id) !== personId);
    if (fremd) { if (legeVorschlagAn(roh, meine, seiteVon(roh, fremd.fach, fremd.user_id), "kennung-konflikt", jetzt)) zweifel++; }
    else { uuid = l.uuid; geaendert++; }
  }
  if (geaendert) {
    schreibe(roh, "UPDATE konto__identitaet SET sub = ?, iserv_uuid = ?, updated_at = ? WHERE fach = ? AND user_id = ?", sub, uuid, jetzt, fach, l.userId);
    kontoAudit(roh, "kennung-geaendert", personId, { fach, zahl: geaendert, zeit: jetzt, von: AUDIT_SYSTEM });
  }
  return zweifel;
}

/** Rolle verschieden zu einer anderen Zuordnung derselben Person: Zweifelsfall (keine automatische Trennung). Liefert die Zahl neuer Vorschläge. */
function rolleAbgleichen(roh: KontoRoh, personId: string, fach: string, userId: string, rolle: Rolle, jetzt: string): number {
  const andere = alle<ZuordnungRow>(roh, "SELECT * FROM konto__zuordnung WHERE person_id = ? AND NOT (fach = ? AND user_id = ?) AND rolle <> ?", personId, fach, userId, rolle);
  let neu = 0;
  for (const a of andere) if (legeVorschlagAn(roh, seiteVon(roh, fach, userId), seiteVon(roh, a.fach, a.user_id), "rolle", jetzt)) neu++;
  return neu;
}

/**
 * Die Zuordnung (fach, alterUser) gehört einer Fach-Person, die es nicht mehr gibt, und dieselbe IServ-Person meldet sich mit neuer
 * users.id an (Kind gelöscht und neu angemeldet): Zuordnung und Identitätszeile auf die neue users.id umhängen, damit keine verwaiste
 * Zuordnung stehen bleibt (sonst 401-Schleifen über die stille Anmeldung).
 */
function ersetzeVerwaiste(roh: KontoRoh, alt: IdentRow, fach: string, neuUser: string, jetzt: string) {
  schreibe(roh, "UPDATE konto__zuordnung SET user_id = ? WHERE fach = ? AND user_id = ?", neuUser, fach, alt.user_id);
  schreibe(roh, "UPDATE konto__identitaet SET user_id = ?, updated_at = ? WHERE fach = ? AND user_id = ?", neuUser, jetzt, fach, alt.user_id);
  kontoAudit(roh, "zuordnung-ersetzt", zielPerson(roh, alt.person_id), { fach, zeit: jetzt, von: AUDIT_SYSTEM });
}

function fachPersonDa(db: DatabaseSync, userId: string): boolean {
  return !!db.prepare("SELECT 1 AS x FROM users WHERE id = ?").get(userId);
}

/** Der Kern des Login-Schritts, in einer Transaktion */
function verarbeite(db: DatabaseSync, roh: KontoRoh, fach: string, daten: KontoLogin & { aussteller: string }, jetzt: string): LoginErgebnis {
  const login = { userId: daten.userId, sub: daten.sub, uuid: daten.uuid, aussteller: daten.aussteller };
  const eigen = eine<ZuordnungRow>(roh, "SELECT * FROM konto__zuordnung WHERE fach = ? AND user_id = ?", fach, daten.userId);
  const eigeneIdentitaet = eine<IdentRow>(roh, "SELECT * FROM konto__identitaet WHERE fach = ? AND user_id = ?", fach, daten.userId);
  const meine: VorschlagSeite = { fach, userId: daten.userId, schluessel: schluesselVon(login)[0] };
  let zweifel = 0;

  let personId: string | null = null;
  let art: "angelegt" | "verknuepft" | "bekannt" = "bekannt";

  if (eigen) {
    personId = zielPerson(roh, eigen.person_id);
  } else if (eigeneIdentitaet) {
    // Identität da, Zuordnung fehlt (Absturz zwischen den Schritten): unter derselben Person nachholen
    personId = zielPerson(roh, eigeneIdentitaet.person_id);
    const anderer = eine<{ user_id: string }>(roh, "SELECT user_id FROM konto__zuordnung WHERE person_id = ? AND fach = ?", personId, fach);
    if (anderer) {
      zweifel = legeVorschlagAn(roh, meine, seiteVon(roh, fach, anderer.user_id), "doppelt-im-fach", jetzt) ? 1 : 0;
      return { art: "zweifel", grund: "doppelt-im-fach", vorschlaege: zweifel };
    }
    legeZuordnungAn(roh, personId, fach, daten.userId, daten.rolle, jetzt);
  } else {
    const rohTreffer = treffer(roh, fach, login);
    // Ein Treffer nur über die sub gilt nicht als Person, wenn die uuids sich widersprechen (2.9, 4.2): beide uuid da und verschieden,
    // oder die Anmeldung hat keine uuid und der Treffer eine. Gleiche uuid bei anderer sub bleibt ein Treffer (Drift), ebenso ein
    // Treffer ohne uuid. Abgelehnte oder getrennte Paare zählen nicht (kein neuer Vorschlag bei jedem Login).
    const sperre = (t: IdentRow) => istGesperrtesPaar(roh, { fach, schluessel: schluesselVon(login) }, { fach: t.fach, schluessel: schluesselVon({ aussteller: t.aussteller, sub: t.sub, uuid: t.iserv_uuid }) }, jetzt);
    const widerspruch = (t: IdentRow) => t.iserv_uuid !== null && t.iserv_uuid !== login.uuid;
    const konflikte = rohTreffer.filter((t) => widerspruch(t) && !sperre(t));
    const alleTreffer = rohTreffer.filter((t) => !widerspruch(t));
    if (konflikte.length) {
      // zeigt die uuid zusätzlich auf eine andere Person, bleibt es bei „mehrere Personen“, sonst Kennungskonflikt
      const personen = new Set([...konflikte, ...alleTreffer].map((t) => zielPerson(roh, t.person_id)));
      const grund: Grund = personen.size > 1 && alleTreffer.length ? "mehrere-personen" : "kennung-konflikt";
      const z = [...konflikte, ...(grund === "mehrere-personen" ? alleTreffer : [])].reduce((n, t) => n + (legeVorschlagAn(roh, meine, seiteVon(roh, t.fach, t.user_id), grund, jetzt) ? 1 : 0), 0);
      return { art: "zweifel", grund, vorschlaege: z };
    }
    // verwaiste Zuordnung im eigenen Fach (Fach-Person gelöscht, neu angelegt): ersetzen. Gibt es die andere Fach-Person noch: Zweifelsfall.
    const imFach = alleTreffer.filter((t) => t.fach === fach);
    for (const t of imFach) {
      if (fachPersonDa(db, t.user_id)) {
        zweifel += legeVorschlagAn(roh, meine, seiteVon(roh, fach, t.user_id), "doppelt-im-fach", jetzt) ? 1 : 0;
        return { art: "zweifel", grund: "doppelt-im-fach", vorschlaege: zweifel };
      }
    }
    if (imFach.length) {
      // mehrere verwaiste Zeilen (uuid in der einen, sub in der anderen): nur eindeutig, wenn alle zu einer Person gehören
      const personen = new Set(imFach.map((t) => zielPerson(roh, t.person_id)));
      if (personen.size === 1 && imFach.length === 1) {
        ersetzeVerwaiste(roh, imFach[0], fach, daten.userId, jetzt);
        personId = [...personen][0];
      } else {
        const z = imFach.reduce((n, t) => n + (legeVorschlagAn(roh, meine, seiteVon(roh, fach, t.user_id), "mehrere-personen", jetzt) ? 1 : 0), 0);
        return { art: "zweifel", grund: "mehrere-personen", vorschlaege: z };
      }
    } else {
      const andere = alleTreffer.filter((t) => {
        const seite = { fach: t.fach, schluessel: schluesselVon({ aussteller: t.aussteller, sub: t.sub, uuid: t.iserv_uuid }) };
        return !istGesperrtesPaar(roh, { fach, schluessel: schluesselVon(login) }, seite, jetzt);
      });
      const personen = [...new Set(andere.map((t) => zielPerson(roh, t.person_id)))];
      if (personen.length === 0) {
        personId = neuePerson(roh, jetzt);
        legeZuordnungAn(roh, personId, fach, daten.userId, daten.rolle, jetzt);
        art = "angelegt";
      } else if (personen.length > 1) {
        const z = andere.reduce((n, t) => n + (legeVorschlagAn(roh, meine, seiteVon(roh, t.fach, t.user_id), "mehrere-personen", jetzt) ? 1 : 0), 0);
        return { art: "zweifel", grund: "mehrere-personen", vorschlaege: z };
      } else {
        const kandidat = personen[0];
        const imFachSchon = eine<{ user_id: string }>(roh, "SELECT user_id FROM konto__zuordnung WHERE person_id = ? AND fach = ?", kandidat, fach);
        if (imFachSchon) {
          const z = legeVorschlagAn(roh, meine, seiteVon(roh, fach, imFachSchon.user_id), "doppelt-im-fach", jetzt) ? 1 : 0;
          return { art: "zweifel", grund: "doppelt-im-fach", vorschlaege: z };
        }
        const verschieden = alle<ZuordnungRow>(roh, "SELECT * FROM konto__zuordnung WHERE person_id = ? AND rolle <> ?", kandidat, daten.rolle);
        if (verschieden.length) {
          const z = verschieden.reduce((n, v) => n + (legeVorschlagAn(roh, meine, seiteVon(roh, v.fach, v.user_id), "rolle", jetzt) ? 1 : 0), 0);
          return { art: "zweifel", grund: "rolle", vorschlaege: z };
        }
        personId = kandidat;
        legeZuordnungAn(roh, personId, fach, daten.userId, daten.rolle, jetzt);
        art = "verknuepft";
      }
    }
  }

  // Zuordnung auffrischen (Rolle, Stand und Claims-Stand schreibt jeder IServ-Login), Kennungen abgleichen, Rolle gegen die anderen Fächer prüfen
  schreibe(roh, "UPDATE konto__zuordnung SET rolle = ?, stand = ?, claims_stand = ? WHERE fach = ? AND user_id = ?", daten.rolle, jetzt, jetzt, fach, daten.userId);
  zweifel += kennungAbgleichen(roh, personId!, fach, login, jetzt);
  zweifel += rolleAbgleichen(roh, personId!, fach, daten.userId, daten.rolle, jetzt);
  return { art, personId: personId!, vorschlaege: zweifel };
}

/**
 * Login-Schritt der Konto-Schicht, nach provisionUser, nur für Logins über den Umgebungs-IServ (der Aufrufer prüft das, 2.5a).
 * Ohne eingeschaltete Schicht (Standard) oder ohne Konto-Schema tut er nichts. Legt bei Bedarf Person, Zuordnung und Identität des Fachs
 * an, gleicht die Kennungen ab und schreibt bei Lehrkräften die Klassen (konto__klasse). Wirft bei Datenbankfehlern (SQLITE_BUSY …):
 * der Aufrufer fängt das ab, der Login im Fach läuft in jedem Fall weiter.
 */
export function kontoNachLogin(db: DatabaseSync, daten: KontoLogin, opt: { env?: Record<string, string | undefined>; jetzt?: string } = {}): LoginErgebnis {
  const fach = kontoFach(db);
  if (!fach || !kontoSchichtAktiv(fach, opt.env ?? process.env)) return { art: "aus" };
  if (daten.origin === "demo") return { art: "ignoriert", grund: "demo" };
  if (!daten.sub) return { art: "ignoriert", grund: "ohne-kennung" };
  const roh = kontoRoh(db)!;
  if (!kontoSchemaDa(roh)) return { art: "kein-schema" };
  const jetzt = opt.jetzt ?? new Date().toISOString();
  const mit = { ...daten, aussteller: daten.aussteller ?? "iserv" };
  // Klassen der Lehrkraft vorab lesen (Fach-Tabellen über die Fach-Verbindung), geschrieben wird in derselben Transaktion
  const klassen = daten.rolle === "teacher" ? klassenDerLehrkraft(db, daten.userId, opt.env ?? process.env) : [];
  return inTransaktion(roh, () => {
    const ergebnis = verarbeite(db, roh, fach, mit, jetzt);
    if (klassen.length) schreibeKlassen(roh, klassen, jetzt);
    return ergebnis;
  });
}
