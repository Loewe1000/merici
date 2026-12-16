// konten-import (Plan einheitliche Anmeldung, 3.4, 4.4, 4.5, Paket 5b): spielt den Export von konten-export zurück, nach konten-zurueck und dem
// Wiedereinschalten der Schicht. Mit Prüfung (Passphrase, Fassung, Konto-Schema, Stand, jeder Schlüssel findet seine Fach-Person oder bleibt als
// Sperrmarke, der Zustand danach wird gegen die Datei gehalten) und mit --trocken (derselbe Lauf auf einer Kopie, nichts geändert).
//
// Zurückgespielt wird (und nur das): manuelle Verknüpfungen (die Personen werden über ihre Schlüssel wiedergefunden und bestätigt zusammengeführt,
// nicht als Vorschlag neu erzeugt), bestätigte und abgelehnte und getrennte Zweifelsfälle samt der Sperrliste und den Sperrmarken gelöschter Kinder,
// Sperren (mit Abmelde-Marke), Klassenlehrkraft-Zeilen, Einzelkind-Rechte und Rechte der Plattform-Admins, das Salz der Sperrmarken und die
// Einschaltstichtage je Fach. Nicht: das Audit der Ereignisse samt der handelnden Person (es bleibt im Archiv der Datei, ältere Dateien führen sie noch nicht), Sitzungen, offene Zweifelsfälle.
//
// Der Echtlauf braucht den Stillstand aller Fächer (die Datei wird gesperrt, läuft noch etwas, bricht er mit „laeuft“ ab), macht vorher einen
// Checkpoint und eine Sicherung und läuft in EINER BEGIN-IMMEDIATE-Transaktion; scheitert eine Prüfung, wird alles zurückgenommen. Danach werden die
// Fach-Sitzungen und MCP-Schlüssel gesperrter Personen bereinigt (konten-abmeldungen-anwenden). Zum Schluss wird die Datei gelöscht (außer mit
// --behalten), wenn die Prüfung nach dem COMMIT bestanden ist UND nichts übrig blieb: Die Datei ist die einzige Quelle manueller Verknüpfungen
// und Entscheidungen, also bleibt sie liegen (mit dem Grund im Bericht, `behaltenGruende`), sobald ein Konflikt gezählt wurde (zum Beispiel
// „rollen“, „kollision“, „doppelt-im-fach“), der Stand nicht gleich dem der Datei ist oder Zeilen verworfen wurden. Ein zweiter Versuch (nach
// konten-trennen oder einer Korrektur) bleibt dann möglich; der Import ist wiederholbar (was schon da ist, zählt als „vorhanden“).
//
// Reihenfolge (Betrieb): konten-zurueck setzt die Sperre `konto_rueckweg` (konto/schema.ts): Kein Start legt danach das Schema neu an, auch mit
// KONTO_SCHICHT=an nicht. Wiedereinschalten: konten-import im Stillstand (legt das Schema selbst an und hebt die Sperre in derselben Transaktion
// auf), danach KONTO_SCHICHT=an und den Container neu anlegen. Damit gibt es keine Zeit, in der ein leeres Konto Anmeldungen annimmt. Liegen
// trotzdem Sperrmarken gelöschter Kinder mit einem neuen Salz vor (die Sperre wurde von Hand aufgehoben), bricht der Import mit „salz“ ab; ihr Klartext ist weg, sie lassen sich nicht auf das
// Salz der Datei umrechnen. Mit --sperrmarken-verlieren werden sie ausdrücklich verworfen (ihre Zahl steht im Bericht), sonst bleibt nur, den
// Stand vor dem Import wiederherzustellen. Konto-Rechte: Hängt an einer Person, die zusammengeführt werden müsste, ein Einzelkind-Recht, das nicht
// aus der Datei stammt, wird sie nicht zusammengeführt (Konflikt „kinderrechte“): Das Recht würde sonst ungefragt auf alle Fächer der Person übergehen.
//
// Reihenfolge der Zuordnung: zuerst konten-import, dann konten-verknuepfen und Logins. Hängen die Fach-Personen einer Gruppe schon an verschiedenen Personen,
// führt der Import sie zusammen, soweit die Regeln es zulassen (zusammenfuehren: Rollen, iserv_uuid, doppeltes Fach), sonst zählt er einen Konflikt
// und lässt sie getrennt. Eine Sperrlisten-Zeile, deren beide Fach-Personen schon an derselben Person hängen, bricht den Import ab, bis
// --widersprueche-hinnehmen gesetzt ist (dann bleibt es bei der Verknüpfung, und die Zahl steht im Bericht: danach konten-trennen).
// Ausgaben nur Zahlen.

import fs from "node:fs";
import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { inTransaktion } from "../konto/db.ts";
import { AUDIT_SYSTEM, kontoAudit } from "../konto/audit.ts";
import { sperrmarkenVerfall } from "../konto/loeschkette.ts";
import { abmeldeMarke, KontoFehler, zusammenfuehrenInTransaktion } from "../konto/operationen.ts";
import { personDerFachPerson, zielPerson } from "../konto/personen.ts";
import { liesBereiche } from "../konto/mcp-schluessel.ts";
import { KONTO_SCHEMA_VERSION, hebeRueckwegMarkeAuf, kontoSchemaInTransaktion } from "../konto/schema.ts";
import { hatAbweichung, istSchulSchluessel, ohneKinderArten, pruefeWert } from "../konto/schul-einstellung.ts";
import { TOUREN, gueltigerWert, tourenAusText } from "../konto/fach-prefs.ts";
import { ERSTBEFUELLT, NACH_IMPORT } from "../konto/person-einstellung.ts";
import { istPersonEinstellung } from "../../src/shared/person-einstellung-types.ts";
import { schluesselHash, sperrSalz } from "../konto/vorschlaege.ts";
import { wendeAbmeldungenAn, type AbmeldungenBericht } from "./abmeldungen.ts";
import { existiert } from "./dateien.ts";
import { abweichendeAbschnitte, berechneStand, ladeExport, liesEntscheidungen, vorhandenerExportPfad, type ExportDokument, type ExportMcpSchluessel, type ExportMitglied, type ExportPerson } from "./konten-export.ts";
import { checkpointBusy, gesamtPfad, oeffneImStillstand, pruefeMarke } from "./konten-verknuepfen.ts";
import { liesFachPersonen, type FachPerson } from "./konten-personen.ts";
import { pruefeKonten, type Befund } from "./konten-pruefen.ts";
import { dateiGroesse, mitOnlineKopie, pruefePlatz, sichereGesamt, sicherungsName } from "./sichern.ts";

export interface ImportOptionen {
  /** Dateiname im Datenordner (oder Pfad darin) */
  datei: string;
  passphrase: string;
  /** derselbe Lauf auf einer Kopie, nichts geändert */
  trocken?: boolean;
  /** die Datei nach dem Zurückspielen nicht löschen */
  behalten?: boolean;
  /** Sperrmarken gelöschter Kinder, die schon mit dem neuen Salz im Konto liegen (ohne Klartext, nicht umrechenbar), verwerfen statt abzubrechen */
  sperrmarkenVerlieren?: boolean;
  /** Sperrlisten-Zeilen, deren Fach-Personen schon an derselben Person hängen, nicht als Abbruchgrund werten */
  widerspruecheHinnehmen?: boolean;
  /** Echtlauf ohne vorherige Sicherung (nur für Tests und Kopien) */
  ohneSicherung?: boolean;
  jetzt?: string;
  wartenMs?: number;
}

interface Zaehlung { inDatei: number; geschrieben: number; vorhanden: number; verworfen: number }

export interface ImportBericht {
  trocken: boolean;
  personen: {
    inDatei: number;
    wiedergefunden: number;
    nichtGefunden: number;
    neuAngelegt: number;
    zusammengefuehrt: number;
    /** Mitglieder, die nicht angehängt oder Personen, die nicht zusammengeführt werden konnten (die Regeln des Zusammenführens verbieten es) */
    konflikte: number;
    konfliktCodes: Record<string, number>;
    mitgliederAngehaengt: number;
    /** Fach-Personen, die nur über einen Schlüssel gefunden wurden (neue users.id) */
    ueberSchluesselGefunden: number;
    gesperrt: number;
  };
  vorschlaege: Zaehlung & {
    /** Seiten, deren Fach-Person es nicht mehr gibt: nur noch als Hash (mit Frist) */
    nurHash: number;
    abgelaufen: number;
    widersprueche: number;
    sperrliste: number;
    /** Sperrmarken mit dem neuen Salz ohne Klartext, die mit --sperrmarken-verlieren verworfen wurden */
    sperrmarkenVerloren: number;
  };
  klassenlehrkraft: Zaehlung;
  klassenlehrkraftKind: Zaehlung;
  rechte: Zaehlung;
  /** Schuleinstellungen für alle Fächer (Paket 17.3); eine vorhandene Zeile bleibt (vorhanden) */
  schulEinstellungen: Zaehlung;
  /** Einstellungen der Personen für alle Fächer (Paket 17.5); eine vorhandene Zeile bleibt (vorhanden) */
  personEinstellungen: Zaehlung;
  /** MCP-Schlüssel für alle Fächer (Paket 17.6); verworfen, wenn die Person gesperrt ist oder in keinem der Fächer mehr die Rolle „MCP“ hat */
  mcpSchluessel: Zaehlung;
  salz: "gleich" | "ersetzt";
  einschaltstichtage: number;
  /** Stand (Entscheidungen) nach dem Import gleich dem der Datei? Sonst: Abschnitte, die abweichen (Namen) */
  standGleich: boolean;
  abweichendeAbschnitte: string[];
  abmeldungen: AbmeldungenBericht[];
  warnungen: Befund[];
  sicherung: string | null;
  dateiGeloescht: boolean;
  /** Gründe, warum die Exportdatei nicht gelöscht werden darf (Konflikte, Abweichung vom Stand, verworfene Zeilen; leer: alles zurückgespielt). Im Trockenlauf als Vorhersage */
  behaltenGruende: string[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const alle = <T>(db: DatabaseSync, sql: string, ...p: (string | number | null)[]) => db.prepare(sql).all(...p) as T[];
const eine = <T>(db: DatabaseSync, sql: string, ...p: (string | number | null)[]) => db.prepare(sql).get(...p) as T | undefined;
const nullZaehlung = (n: number): Zaehlung => ({ inDatei: n, geschrieben: 0, vorhanden: 0, verworfen: 0 });

/** Zeile der Schuleinstellungen aus der Exportdatei gültig? (wie setzeSchulEinstellung: Schlüssel, Fach, Wert als JSON) */
export function schulZeileGueltig(z: { schluessel: unknown; fach?: unknown; wert: unknown; updated_at: unknown }): boolean {
  if (!istSchulSchluessel(z.schluessel) || typeof z.wert !== "string" || typeof z.updated_at !== "string") return false;
  const fach = z.fach ?? "";
  if (typeof fach !== "string" || (fach !== "" && (!/^[a-z]{2,20}$/.test(fach) || !hatAbweichung(z.schluessel)))) return false;
  try { return pruefeWert(z.schluessel, JSON.parse(z.wert)) !== null; } catch { return false; }
}

/** Einstellung einer Person aus der Exportdatei gültig? (Schlüssel, Fach, Wert wie beim Speichern; Touren als Liste) */
export function personEinstellungGueltig(z: { schluessel: unknown; fach?: unknown; wert: unknown; updated_at: unknown }): boolean {
  if (typeof z.updated_at !== "string" || z.updated_at.length > 40) return false;
  const fach = z.fach ?? "";
  if (typeof fach !== "string" || (fach !== "" && !/^[a-z]{2,20}$/.test(fach))) return false;
  if (z.schluessel === TOUREN) return fach === "" && typeof z.wert === "string" && tourenAusText(z.wert).length > 0;
  return istPersonEinstellung(z.schluessel) && gueltigerWert(z.schluessel, z.wert);
}

/** MCP-Schlüssel aus der Exportdatei lesbar? (nur der Hash, nie ein Klartext-Schlüssel) */
export function mcpSchluesselGueltig(z: Partial<Record<keyof ExportMcpSchluessel, unknown>>): z is ExportMcpSchluessel {
  const zeit = (w: unknown) => typeof w === "string" && w.length <= 40 && Number.isFinite(Date.parse(w));
  return typeof z.id === "string" && UUID.test(z.id) && typeof z.hash === "string" && /^[0-9a-f]{64}$/.test(z.hash) && typeof z.scopes === "string" && liesBereiche(z.scopes).length > 0
    && typeof z.faecher === "string" && /^[a-z]{2,20}(,[a-z]{2,20})*$/.test(z.faecher) && typeof z.name === "string" && z.name.length >= 1 && z.name.length <= 60 && zeit(z.created_at) && (z.last_used_at === null || zeit(z.last_used_at));
}

/** Hat die Person in diesem Fach gerade die Rolle „MCP“? Sie kann zwischen Rückweg und Import entzogen worden sein. */
function hatMcpRolle(db: DatabaseSync, person: string, fach: string): boolean {
  if (!eine(db, "SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ?", `${fach}__user_roles`)) return false;
  return !!eine(db, `SELECT 1 AS x FROM konto__zuordnung z JOIN "${fach}__user_roles" r ON r.user_id = z.user_id AND r.role = 'mcp' WHERE z.person_id = ? AND z.fach = ?`, person, fach);
}

/** Zuordnung und (wenn möglich) Identitätszeile einer Fach-Person unter einer Person anlegen (wie konten-verknuepfen) */
function haengeAn(db: DatabaseSync, personId: string, p: FachPerson, quelle: "auto" | "manuell", jetzt: string) {
  db.prepare("INSERT INTO konto__zuordnung (fach, user_id, person_id, quelle, rolle, stand, created_at, created_by, claims_stand) VALUES (?, ?, ?, ?, ?, ?, ?, 'konten-import', NULL)").run(p.fach, p.id, personId, quelle, p.rolle, jetzt, jetzt);
  if (p.art === "umgebung" && p.sub && !eine(db, "SELECT 1 AS x FROM konto__identitaet WHERE fach = ? AND user_id = ?", p.fach, p.id)) {
    const belegt = eine(db, "SELECT 1 AS x FROM konto__identitaet WHERE fach = ? AND ((aussteller = 'iserv' AND sub = ?) OR (? IS NOT NULL AND iserv_uuid = ?))", p.fach, p.sub, p.uuid, p.uuid);
    if (!belegt) db.prepare("INSERT INTO konto__identitaet (person_id, fach, user_id, aussteller, sub, iserv_uuid, updated_at) VALUES (?, ?, ?, 'iserv', ?, ?, ?)").run(personId, p.fach, p.id, p.sub, p.uuid, jetzt);
  }
}

/** Der Kern: läuft in einer offenen Transaktion des Aufrufers (nicht schachtelbar) und wirft KontoFehler, wenn eine Prüfung scheitert */
function spieleEin(db: DatabaseSync, ex: ExportDokument, opt: { jetzt: string; widerspruecheHinnehmen: boolean; sperrmarkenVerlieren: boolean }): Omit<ImportBericht, "trocken" | "abmeldungen" | "sicherung" | "dateiGeloescht" | "behaltenGruende" | "standGleich" | "abweichendeAbschnitte" | "warnungen"> {
  const jetzt = opt.jetzt;
  kontoSchemaInTransaktion(db);
  // die Sperre nach konten-zurueck fällt mit dem Zurückspielen (in derselben Transaktion: scheitert der Import, bleibt sie stehen)
  hebeRueckwegMarkeAuf(db);

  // 1. Salz der Sperrmarken: die Hashes der Datei gelten nur mit ihrem Salz
  let salz: "gleich" | "ersetzt" = "gleich";
  let sperrmarkenVerloren = 0;
  if (sperrSalz(db) !== ex.meta.sperrSalz) {
    const ohneKlartext = "(hash_a IS NOT NULL AND schluessel_a IS NULL) OR (hash_b IS NOT NULL AND schluessel_b IS NULL)";
    const nOhne = Number(eine<{ n: number }>(db, `SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE ${ohneKlartext}`)!.n);
    if (nOhne && !opt.sperrmarkenVerlieren) {
      throw new KontoFehler("salz", `Im Konto liegen schon ${nOhne} Sperrmarke(n) gelöschter Kinder mit dem neuen Salz (ohne Klartext, nicht umrechenbar): Das Salz der Datei lässt sich nicht einsetzen. Nichts geändert. Üblicher Weg: den Import vor der Freigabe der Fächer für Nutzer ausführen. Jetzt: den Stand vor dem Import wiederherstellen, oder --sperrmarken-verlieren (die ${nOhne} Marke(n) werden verworfen, ein Paar kann dann wieder vorgeschlagen werden).`);
    }
    if (nOhne) sperrmarkenVerloren = Number(db.prepare(`DELETE FROM konto__verknuepfung_vorschlag WHERE ${ohneKlartext}`).run().changes);
    const zeilen = alle<{ id: string; fach_a: string; schluessel_a: string | null; fach_b: string; schluessel_b: string | null }>(db, "SELECT id, fach_a, schluessel_a, fach_b, schluessel_b FROM konto__verknuepfung_vorschlag");
    for (const z of zeilen) {
      db.prepare("UPDATE konto__verknuepfung_vorschlag SET hash_a = ?, hash_b = ? WHERE id = ?").run(
        z.schluessel_a ? schluesselHash(ex.meta.sperrSalz, z.fach_a, z.schluessel_a) : null,
        z.schluessel_b ? schluesselHash(ex.meta.sperrSalz, z.fach_b, z.schluessel_b) : null,
        z.id,
      );
    }
    db.prepare("UPDATE konto__meta SET value = ? WHERE key = 'sperr_salz'").run(ex.meta.sperrSalz);
    salz = "ersetzt";
  }

  // 2. Fach-Personen finden: erst über den Griff (Fach, users.id), sonst über einen Schlüssel (iserv_uuid, sub) im selben Fach
  const fachPersonen = liesFachPersonen(db).filter((p) => p.art !== "demo");
  const nachGriff = new Map(fachPersonen.map((p) => [`${p.fach}\u0000${p.id}`, p]));
  const nachUuid = new Map(fachPersonen.filter((p) => p.uuid).map((p) => [`${p.fach}\u0000${p.uuid}`, p]));
  const nachSub = new Map(fachPersonen.filter((p) => p.sub && p.art === "umgebung").map((p) => [`${p.fach}\u0000${p.sub}`, p]));
  let ueberSchluessel = 0;
  const finde = (fach: string, user: string | null, schluessel: string[]): FachPerson | null => {
    if (user) {
      const g = nachGriff.get(`${fach}\u0000${user}`);
      if (g) return g;
    }
    for (const k of schluessel) {
      const p = k.startsWith("u:") ? nachUuid.get(`${fach}\u0000${k.slice(2)}`) : k.startsWith("s:iserv:") ? nachSub.get(`${fach}\u0000${k.slice("s:iserv:".length)}`) : undefined;
      if (p) { ueberSchluessel++; return p; }
    }
    return null;
  };

  // 3. Personen herstellen
  const p = { inDatei: ex.personen.length, wiedergefunden: 0, nichtGefunden: 0, neuAngelegt: 0, zusammengefuehrt: 0, konflikte: 0, konfliktCodes: {} as Record<string, number>, mitgliederAngehaengt: 0, ueberSchluesselGefunden: 0, gesperrt: 0 };
  const konflikt = (code: string) => { p.konflikte++; p.konfliktCodes[code] = (p.konfliktCodes[code] ?? 0) + 1; };
  const aufgeloest = new Map<string, { id: string; alle: string[] }>();
  const gesperrteIds: string[] = [];
  const erwarteteMitglieder: { ep: ExportPerson; ids: string[] }[] = [];

  // Einzelkind-Rechte, die aus der Datei stammen (sie werden in Schritt 5 ohnehin wieder an die aufgelöste Person gehängt)
  const dateiKinderRechte = new Set(ex.klassenlehrkraftKind.map((z) => z.id));
  const fremdeKinderRechte = (personId: string) =>
    alle<{ id: string }>(db, "SELECT id FROM konto__klassenlehrkraft_kind WHERE kind_person_id = ? AND status IN ('beantragt', 'aktiv')", personId).filter((r) => !dateiKinderRechte.has(r.id)).length;

  for (const ep of ex.personen) {
    const gefunden = new Map<string, { m: ExportMitglied; p: FachPerson }>();
    for (const m of ep.mitglieder) {
      const f = finde(m.fach, m.user, m.schluessel);
      if (f) gefunden.set(`${f.fach}\u0000${f.id}`, { m, p: f });
    }
    if (!gefunden.size) { p.nichtGefunden++; continue; }
    p.wiedergefunden++;
    const aktuelle = [...new Set([...gefunden.values()].map((g) => personDerFachPerson(db, g.p.fach, g.p.id)).filter((x): x is string => !!x))]
      .map((id) => eine<{ id: string; created_at: string }>(db, "SELECT id, created_at FROM konto__person WHERE id = ?", id)!)
      .sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id < b.id ? -1 : 1));
    let ziel: string;
    const uebrig: string[] = [];
    if (aktuelle.length) {
      ziel = aktuelle[0].id;
      const rollenGemischt = new Set(ep.mitglieder.map((m) => m.rolle)).size > 1;
      for (const andere of aktuelle.slice(1)) {
        try {
          // „kinderRechteBestaetigt“ nur, wenn alle Einzelkind-Rechte beider Seiten aus der Datei stammen; ein anderes Recht (nach dem
          // Wiedereinschalten neu entstanden) wird nicht ungefragt auf alle Fächer der Person ausgedehnt: dann Konflikt „kinderrechte“
          const rechteAusDatei = fremdeKinderRechte(ziel) + fremdeKinderRechte(andere.id) === 0;
          const e = zusammenfuehrenInTransaktion(db, ziel, andere.id, { jetzt, von: "konten-import", handelnd: AUDIT_SYSTEM, rollenAusnahme: rollenGemischt, kinderRechteBestaetigt: rechteAusDatei });
          ziel = e.ziel;
          p.zusammengefuehrt++;
        } catch (e) {
          if (!(e instanceof KontoFehler)) throw e;
          konflikt(e.code);
          uebrig.push(andere.id);
        }
      }
    } else {
      ziel = crypto.randomUUID();
      db.prepare("INSERT INTO konto__person (id, created_at, state) VALUES (?, ?, 'aktiv')").run(ziel, jetzt);
      p.neuAngelegt++;
    }
    let angehaengt = 0;
    for (const { m, p: f } of gefunden.values()) {
      if (personDerFachPerson(db, f.fach, f.id)) continue;
      if (eine(db, "SELECT 1 AS x FROM konto__zuordnung WHERE person_id = ? AND fach = ?", ziel, f.fach)) { konflikt("doppelt-im-fach"); continue; }
      haengeAn(db, ziel, f, m.quelle, jetzt);
      angehaengt++;
    }
    p.mitgliederAngehaengt += angehaengt;
    // von Hand zusammengestellte Gruppe: als solche kennzeichnen (die Prüfungen des Kontos unterscheiden Hand und Automatik am Audit)
    const mitglieder = Number(eine<{ n: number }>(db, "SELECT count(*) AS n FROM konto__zuordnung WHERE person_id = ?", ziel)!.n);
    if (angehaengt && mitglieder >= 2) kontoAudit(db, "zusammengefuehrt", ziel, { zahl: angehaengt, zeit: jetzt, von: AUDIT_SYSTEM });
    const ids = [ziel, ...uebrig];
    aufgeloest.set(ep.ref, { id: ziel, alle: ids });
    erwarteteMitglieder.push({ ep, ids });
    if (ep.zustand === "gesperrt") {
      for (const id of ids) {
        db.prepare("UPDATE konto__person SET state = 'gesperrt' WHERE id = ?").run(id);
        abmeldeMarke(db, id, ep.marke ?? jetzt);
        gesperrteIds.push(id);
      }
      p.gesperrt++;
    }
  }
  p.ueberSchluesselGefunden = ueberSchluessel;

  /** „u:<iserv_uuid>“ oder „s:…“ einer entscheidenden Person wieder zur Konto-ID; Namen des Werkzeugs bleiben, was nicht mehr auffindbar ist, wird NULL */
  const vonPerson = (wert: string | null): string | null => {
    if (!wert) return null;
    if (wert.startsWith("u:")) { const z = eine<{ person_id: string }>(db, "SELECT person_id FROM konto__identitaet WHERE iserv_uuid = ? LIMIT 1", wert.slice(2)); return z ? zielPerson(db, z.person_id) : null; }
    if (wert.startsWith("s:")) {
      const t = wert.split(":");
      const z = eine<{ person_id: string }>(db, "SELECT person_id FROM konto__identitaet WHERE aussteller = ? AND sub = ? LIMIT 1", t[1], t.slice(2).join(":"));
      return z ? zielPerson(db, z.person_id) : null;
    }
    return UUID.test(wert) ? null : wert;
  };

  // 4. Zweifelsfälle, Sperrliste, Sperrmarken
  const v = { ...nullZaehlung(ex.vorschlaege.length), nurHash: 0, abgelaufen: 0, widersprueche: 0, sperrliste: 0, sperrmarkenVerloren };
  const erwartet: { ha: string | null; hb: string | null; status: string; fa: string; ua: string | null; fb: string; ub: string | null }[] = [];
  const spaeterVerfall = sperrmarkenVerfall(jetzt);
  for (const x of ex.vorschlaege) {
    if (x.verfaellt_am && x.verfaellt_am <= jetzt) { v.abgelaufen++; continue; }
    const seite = (fach: string, user: string | null, schluessel: string | null, hash: string | null) => {
      const f = user ? finde(fach, user, schluessel ? [schluessel] : []) : null;
      if (f) return { lebend: true as const, user: f.id, schluessel, hash: schluessel ? schluesselHash(ex.meta.sperrSalz, fach, schluessel) : hash, reduziert: false };
      return { lebend: false as const, user: null, schluessel: null, hash, reduziert: user !== null };
    };
    const a = seite(x.fach_a, x.user_a, x.schluessel_a, x.hash_a);
    const b = seite(x.fach_b, x.user_b, x.schluessel_b, x.hash_b);
    const traegt = (s: { lebend: boolean; hash: string | null }) => s.lebend || s.hash !== null;
    if (x.status === "bestaetigt" ? !(a.lebend && b.lebend) : !(traegt(a) && traegt(b))) { v.verworfen++; continue; }
    const nurHash = a.reduziert || b.reduziert;
    if (nurHash) v.nurHash++;
    const verfaellt = nurHash ? (x.verfaellt_am && x.verfaellt_am < spaeterVerfall ? x.verfaellt_am : spaeterVerfall) : x.verfaellt_am;
    const istSperrliste = x.status !== "bestaetigt";
    // schon vorhanden: gleiche ID, dasselbe Paar von Hashes (beliebige Reihenfolge) oder dasselbe Paar von Griffen. Eine Zeile, die konten-verknuepfen
    // inzwischen als „offen“ neu angelegt hat, ist keine Entscheidung: Die Entscheidung aus der Datei ersetzt sie.
    const vorhanden = (a.hash && b.hash)
      ? eine<{ id: string; status: string }>(db, "SELECT id, status FROM konto__verknuepfung_vorschlag WHERE id = ? OR (hash_a = ? AND hash_b = ?) OR (hash_a = ? AND hash_b = ?) ORDER BY (status = 'offen') ASC LIMIT 1", x.id, a.hash, b.hash, b.hash, a.hash)
      : eine<{ id: string; status: string }>(db, `SELECT id, status FROM konto__verknuepfung_vorschlag WHERE id = ? OR (fach_a = ? AND user_a IS ? AND fach_b = ? AND user_b IS ?) OR (fach_a = ? AND user_a IS ? AND fach_b = ? AND user_b IS ?) ORDER BY (status = 'offen') ASC LIMIT 1`,
        x.id, x.fach_a, a.user, x.fach_b, b.user, x.fach_b, b.user, x.fach_a, a.user);
    if (vorhanden && vorhanden.status === "offen") {
      db.prepare("UPDATE konto__verknuepfung_vorschlag SET id = ?, created_at = ?, grund = ?, status = ?, entschieden_von = ?, entschieden_am = ?, verfaellt_am = ?, hash_a = COALESCE(hash_a, ?), hash_b = COALESCE(hash_b, ?) WHERE id = ?")
        .run(x.id, x.erstellt, x.grund, x.status, vonPerson(x.entschieden_von), x.entschieden_am, verfaellt, a.hash, b.hash, vorhanden.id);
      v.geschrieben++;
    } else if (vorhanden) {
      v.vorhanden++;
    } else {
      db.prepare(
        `INSERT INTO konto__verknuepfung_vorschlag (id, created_at, fach_a, user_a, schluessel_a, fach_b, user_b, schluessel_b, grund, status, entschieden_von, entschieden_am, hash_a, hash_b, verfaellt_am)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(x.id, x.erstellt, x.fach_a, a.user, a.schluessel, x.fach_b, b.user, b.schluessel, x.grund, x.status, vonPerson(x.entschieden_von), x.entschieden_am, a.hash, b.hash, verfaellt);
      v.geschrieben++;
    }
    if (istSperrliste) {
      v.sperrliste++;
      erwartet.push({ ha: a.hash, hb: b.hash, status: x.status, fa: x.fach_a, ua: a.user, fb: x.fach_b, ub: b.user });
      // Widerspruch: beide Fach-Personen hängen schon an derselben Person
      if (a.lebend && b.lebend) {
        const pa = personDerFachPerson(db, x.fach_a, a.user!);
        const pb = personDerFachPerson(db, x.fach_b, b.user!);
        if (pa && pa === pb) v.widersprueche++;
      }
    }
  }
  if (v.widersprueche && !opt.widerspruecheHinnehmen) {
    throw new KontoFehler("widerspruch", `${v.widersprueche} Zeile(n) der Sperrliste in der Datei widersprechen einer Verknüpfung, die im Konto schon besteht (beide Fach-Personen hängen an einer Person): erst konten-trennen, oder mit --widersprueche-hinnehmen bewusst so lassen. Nichts geändert.`);
  }

  // 5. Entscheidungen der Plattform-Admins
  const kl = nullZaehlung(ex.klassenlehrkraft.length);
  for (const z of ex.klassenlehrkraft) {
    const person = aufgeloest.get(z.person)?.id;
    if (!person) { kl.verworfen++; continue; }
    if (eine(db, "SELECT 1 AS x FROM konto__klassenlehrkraft WHERE id = ? OR (gruppen_key = ? AND person_id = ? AND schuljahr = ?)", z.id, z.gruppen_key, person, z.schuljahr)) { kl.vorhanden++; continue; }
    db.prepare(
      `INSERT INTO konto__klassenlehrkraft (id, gruppen_key, person_id, schuljahr, status, quelle, gesetzt_am, bestaetigt_von, bestaetigt_am, gueltig_bis, antragsteller_name, klasse_name)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(z.id, z.gruppen_key, person, z.schuljahr, z.status, z.quelle, z.gesetzt_am, vonPerson(z.bestaetigt_von), z.bestaetigt_am, z.gueltig_bis, z.antragsteller_name, z.klasse_name);
    kl.geschrieben++;
  }
  const kk = nullZaehlung(ex.klassenlehrkraftKind.length);
  for (const z of ex.klassenlehrkraftKind) {
    const l = aufgeloest.get(z.lehrkraft)?.id;
    const k = aufgeloest.get(z.kind)?.id;
    if (!l || !k || l === k) { kk.verworfen++; continue; }
    if (eine(db, "SELECT 1 AS x FROM konto__klassenlehrkraft_kind WHERE id = ? OR (lehrkraft_person_id = ? AND kind_person_id = ? AND schuljahr = ?)", z.id, l, k, z.schuljahr)) { kk.vorhanden++; continue; }
    db.prepare(
      `INSERT INTO konto__klassenlehrkraft_kind (id, lehrkraft_person_id, kind_person_id, schuljahr, status, begruendung, gesetzt_am, bestaetigt_von, gueltig_bis, kind_name)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(z.id, l, k, z.schuljahr, z.status, z.begruendung, z.gesetzt_am, vonPerson(z.bestaetigt_von), z.gueltig_bis, z.kind_name);
    kk.geschrieben++;
  }
  const re = nullZaehlung(ex.rechte.length);
  for (const z of ex.rechte) {
    const person = aufgeloest.get(z.person)?.id;
    if (!person) { re.verworfen++; continue; }
    const r = db.prepare("INSERT OR IGNORE INTO konto__recht (person_id, recht, vergeben_von, vergeben_am, widerrufen_am) VALUES (?, ?, ?, ?, ?)").run(person, z.recht, vonPerson(z.vergeben_von), z.vergeben_am, z.widerrufen_am);
    if (Number(r.changes)) re.geschrieben++;
    else re.vorhanden++;
  }

  // 5b. Schuleinstellungen (Paket 17.3): nur fehlende Zeilen, eine inzwischen neu gesetzte Einstellung bleibt. Dieselbe Prüfung wie beim Speichern
  // (Schlüssel, Fach nur bei Schlüsseln mit Abweichung, Wert); Ungültiges wird verworfen statt eingespielt.
  const se = nullZaehlung(ex.schulEinstellungen?.length ?? 0);
  for (const z of ex.schulEinstellungen ?? []) {
    // Kinder-Arten der Mitteilungen aus älteren Dateien (Paket 19): nicht einspielen, der Rest der Zeile schon
    if (!schulZeileGueltig(z)) { se.verworfen++; continue; }
    const wert = ohneKinderArten(z.schluessel, z.wert);
    if (wert === null) { se.verworfen++; continue; }
    const r = db.prepare("INSERT OR IGNORE INTO konto__schul_einstellung (schluessel, fach, wert, updated_at, updated_by_person) VALUES (?, ?, ?, ?, ?)")
      .run(z.schluessel, z.fach ?? "", wert, z.updated_at, vonPerson(z.updated_by));
    if (Number(r.changes)) se.geschrieben++;
    else se.vorhanden++;
  }

  // 5c. Einstellungen der Personen (Paket 17.5): nur fehlende Zeilen, eine inzwischen neu gesetzte Einstellung bleibt; Ungültiges wird verworfen.
  // Bis zum Import ging jede Wahl nur in user_prefs: Merkzeile „nach-import“ und keine „erstbefuellt“, damit die nächste Erstbefüllung die Zeilen
  // aus der Datei mit dem jüngeren user_prefs der Fächer vergleicht (person-einstellung.ts, Kopf).
  const pe = nullZaehlung(ex.personEinstellungen?.length ?? 0);
  const mitEinstellung = new Set<string>();
  for (const z of ex.personEinstellungen ?? []) {
    const person = aufgeloest.get(z.person)?.id;
    if (!person || !personEinstellungGueltig(z)) { pe.verworfen++; continue; }
    const r = db.prepare("INSERT OR IGNORE INTO konto__person_einstellung (person_id, schluessel, fach, wert, updated_at) VALUES (?, ?, ?, ?, ?)")
      .run(person, z.schluessel, z.fach ?? "", z.wert, z.updated_at);
    if (Number(r.changes)) { pe.geschrieben++; mitEinstellung.add(person); }
    else pe.vorhanden++;
  }
  for (const person of mitEinstellung) {
    db.prepare("DELETE FROM konto__person_einstellung WHERE person_id = ? AND schluessel = ? AND fach = ''").run(person, ERSTBEFUELLT);
    db.prepare("INSERT OR REPLACE INTO konto__person_einstellung (person_id, schluessel, fach, wert, updated_at) VALUES (?, ?, '', ?, ?)").run(person, NACH_IMPORT, opt.jetzt, opt.jetzt);
  }

  // 5d. MCP-Schlüssel für alle Fächer (Paket 17.6): nie für eine gesperrte Person, nur Fächer, in denen sie die Rolle „MCP“ noch hat
  const ms = nullZaehlung(ex.mcpSchluessel?.length ?? 0);
  for (const z of ex.mcpSchluessel ?? []) {
    const person = aufgeloest.get(z.person)?.id;
    const aktiv = !!person && eine<{ state: string }>(db, "SELECT state FROM konto__person WHERE id = ?", person)?.state === "aktiv";
    const faecher = aktiv && mcpSchluesselGueltig(z) ? z.faecher.split(",").filter((f) => hatMcpRolle(db, person, f)) : [];
    if (!person || !faecher.length) { ms.verworfen++; continue; }
    const r = db.prepare("INSERT OR IGNORE INTO konto__mcp_schluessel (id, person_id, hash, scopes, faecher, name, created_at, last_used_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .run(z.id, person, z.hash, z.scopes, faecher.join(","), z.name, z.created_at, z.last_used_at);
    if (Number(r.changes)) ms.geschrieben++;
    else ms.vorhanden++;
  }

  // 6. Einschaltstichtage: der frühere gilt (der 30-Tage-Deckel beginnt nicht neu)
  let stichtage = 0;
  for (const [fach, zeit] of Object.entries(ex.meta.einschaltstichtage)) {
    const key = `einschaltstichtag:${fach}`;
    const da = eine<{ value: string }>(db, "SELECT value FROM konto__meta WHERE key = ?", key);
    if (!da) { db.prepare("INSERT INTO konto__meta (key, value) VALUES (?, ?)").run(key, zeit); stichtage++; }
    else if (da.value > zeit) { db.prepare("UPDATE konto__meta SET value = ? WHERE key = ?").run(zeit, key); stichtage++; }
  }

  // 7. Prüfung noch in der Transaktion: Sperrliste und Sperren stehen so im Konto, wie die Datei sie nennt
  for (const e of erwartet) {
    const da = (e.ha && e.hb)
      ? eine(db, "SELECT 1 AS x FROM konto__verknuepfung_vorschlag WHERE status IN ('abgelehnt', 'getrennt') AND ((hash_a = ? AND hash_b = ?) OR (hash_a = ? AND hash_b = ?))", e.ha, e.hb, e.hb, e.ha)
      : eine(db, "SELECT 1 AS x FROM konto__verknuepfung_vorschlag WHERE status IN ('abgelehnt', 'getrennt') AND ((fach_a = ? AND user_a IS ? AND fach_b = ? AND user_b IS ?) OR (fach_a = ? AND user_a IS ? AND fach_b = ? AND user_b IS ?))", e.fa, e.ua, e.fb, e.ub, e.fb, e.ub, e.fa, e.ua);
    // eine schon vorhandene Zeile mit anderem Status (bestätigt) ist ein Widerspruch, keine Wiederherstellung
    if (!da && !opt.widerspruecheHinnehmen) throw new KontoFehler("nachweis", "Nach dem Zurückspielen fehlt eine Zeile der Sperrliste. Alles zurückgenommen.");
  }
  for (const id of gesperrteIds) {
    if (eine<{ state: string }>(db, "SELECT state FROM konto__person WHERE id = ?", id)?.state !== "gesperrt") throw new KontoFehler("nachweis", "Nach dem Zurückspielen ist eine Person nicht gesperrt, die es sein sollte. Alles zurückgenommen.");
  }
  // der Import ersetzt Zeilen eines früheren Migrationslaufs (offene Zweifelsfälle durch Entscheidungen, Sperrmarken kommen dazu): ein Ereignis,
  // nach dem der Nachweis dieses Laufs abweichen darf (konten-pruefen zählt es wie Zusammenführen und Trennen)
  kontoAudit(db, "konten-import", null, { zahl: p.wiedergefunden, zeit: jetzt, von: AUDIT_SYSTEM });
  const pr = pruefeKonten(db);
  if (!pr.ok) throw new KontoFehler("nachweis", `Prüfung der Invarianten rot (${pr.fehler.map((f) => `${f.code}: ${f.anzahl}`).join(", ")}). Alles zurückgenommen.`);

  void KONTO_SCHEMA_VERSION;
  return { personen: p, vorschlaege: v, klassenlehrkraft: kl, klassenlehrkraftKind: kk, rechte: re, schulEinstellungen: se, personEinstellungen: pe, mcpSchluessel: ms, salz, einschaltstichtage: stichtage };
}

/** Warum die Exportdatei nach dem Import nicht gelöscht werden darf: Es blieb etwas aus der Datei übrig (leer: alles zurückgespielt) */
function gruendeZumBehalten(b: Omit<ImportBericht, "trocken" | "sicherung" | "dateiGeloescht" | "behaltenGruende">): string[] {
  const gruende: string[] = [];
  if (b.personen.konflikte > 0) gruende.push(`${b.personen.konflikte} Konflikt(e) beim Zusammenführen (${Object.entries(b.personen.konfliktCodes).map(([c, n]) => `${c}: ${n}`).join(", ")})`);
  if (!b.standGleich) gruende.push(`der Stand weicht von der Datei ab (${b.abweichendeAbschnitte.join(", ") || "unbekannt"})`);
  const verworfen = b.vorschlaege.verworfen + b.klassenlehrkraft.verworfen + b.klassenlehrkraftKind.verworfen + b.rechte.verworfen;
  if (verworfen > 0) gruende.push(`${verworfen} Zeile(n) der Datei wurden nicht übernommen (Fach-Person oder Person nicht mehr da)`);
  return gruende;
}

/** Der ganze Lauf auf einer geöffneten Verbindung: Transaktion, Abgleich mit dem Stand der Datei, Abmeldungen anwenden */
function laufe(db: DatabaseSync, ex: ExportDokument, opt: ImportOptionen, jetzt: string): Omit<ImportBericht, "trocken" | "sicherung" | "dateiGeloescht" | "behaltenGruende"> {
  const kern = inTransaktion(db, () => spieleEin(db, ex, { jetzt, widerspruecheHinnehmen: !!opt.widerspruecheHinnehmen, sperrmarkenVerlieren: !!opt.sperrmarkenVerlieren }));
  // Stand nach dem Import gegen den der Datei (alles zurückgespielt: gleich; sonst nennt der Bericht die Abschnitte)
  db.exec("BEGIN");
  let nach;
  try {
    nach = berechneStand(liesEntscheidungen(db).inhalt);
  } finally {
    db.exec("ROLLBACK");
  }
  const abmeldungen = wendeAbmeldungenAn(db, { jetzt });
  const pr = pruefeKonten(db);
  // eine ältere Datei mit Kinder-Arten in den Mitteilungen zählt ohne sie (sie gelten nicht mehr, es fehlt also nichts)
  const schul = ex.schulEinstellungen?.flatMap((z) => { const wert = ohneKinderArten(z.schluessel, z.wert); return wert === null ? [] : [{ ...z, wert }]; });
  const soll = schul?.some((z, i) => z.wert !== ex.schulEinstellungen![i]?.wert) || schul?.length !== ex.schulEinstellungen?.length ? berechneStand({ ...ex, schulEinstellungen: schul }) : ex.stand;
  return { ...kern, standGleich: nach.gesamt === soll.gesamt, abweichendeAbschnitte: abweichendeAbschnitte(nach, soll), abmeldungen, warnungen: pr.warnungen };
}

/**
 * konten-import: Datei entschlüsseln und prüfen, dann zurückspielen. Trockenlauf auf einer Kopie, Echtlauf nur im Stillstand (Sperre,
 * Checkpoint, Sicherung, eine Transaktion). Löscht die Datei nach dem Echtlauf, wenn alles geprüft ist (außer mit `behalten`).
 */
export async function kontenImport(ordner: string, opt: ImportOptionen): Promise<ImportBericht> {
  const datei = gesamtPfad(ordner);
  if (!existiert(datei)) throw new Error(`${datei} fehlt.`);
  const pfad = vorhandenerExportPfad(ordner, opt.datei);
  const ex = ladeExport(pfad, opt.passphrase);
  const jetzt = opt.jetzt ?? new Date().toISOString();

  if (opt.trocken) {
    return mitOnlineKopie(
      datei,
      ordner,
      async (db) => {
        pruefeMarke(db, datei);
        db.exec("PRAGMA busy_timeout = 20000; PRAGMA foreign_keys = ON");
        const l = laufe(db, ex, opt, jetzt);
        return { trocken: true, ...l, sicherung: null, dateiGeloescht: false, behaltenGruende: gruendeZumBehalten(l) };
      },
      { schreibbar: true },
    );
  }

  const db = oeffneImStillstand(datei, opt.wartenMs);
  try {
    pruefeMarke(db, datei);
    db.exec("PRAGMA foreign_keys = ON");
    if (checkpointBusy(db)) throw new KontoFehler("laeuft", "Der Checkpoint vor dem Lauf konnte nicht vollständig ausgeführt werden (die Datei ist noch in Gebrauch). Nichts geändert.");
    let sicherung: string | null = null;
    if (!opt.ohneSicherung) {
      pruefePlatz(ordner, dateiGroesse(datei), "die Sicherung vor dem Import");
      sicherung = sicherungsName(ordner, "merici-vor-import");
      await sichereGesamt(datei, sicherung, { verbindung: db });
    }
    const b = laufe(db, ex, opt, jetzt);
    const warnungen = [...b.warnungen];
    if (checkpointBusy(db)) warnungen.push({ code: "checkpoint-unvollstaendig", anzahl: 1, text: "Der Checkpoint nach dem Lauf war nicht vollständig: Der Stand liegt noch im -wal. Vor einem Kopieren der Datei den Befehl checkpoint ausführen." });
    // Prüfung nach dem COMMIT (frisch gelesen) und erst dann die Datei löschen
    const pr = pruefeKonten(db);
    if (!pr.ok) throw new Error(`Prüfung nach dem Zurückspielen rot (${pr.fehler.map((f) => f.code).join(", ")}); die Exportdatei bleibt liegen.`);
    // Die Datei ist die einzige Quelle der nicht übernommenen Entscheidungen: gelöscht wird nur, wenn nichts übrig blieb
    const behaltenGruende = gruendeZumBehalten(b);
    let geloescht = false;
    if (!opt.behalten && !behaltenGruende.length) {
      fs.rmSync(pfad, { force: true });
      geloescht = !fs.existsSync(pfad);
    }
    return { trocken: false, ...b, warnungen, sicherung, dateiGeloescht: geloescht, behaltenGruende };
  } finally {
    db.close();
  }
}
