// Aufräumlauf des Kontos (Plan einheitliche Anmeldung, 5.1 „Löschfristen“ und „Aufbewahrung von Konto-Personen“); Befehl
// merici-daten konten-bereinigen (Betreiber, trocken zuerst). Löscht nur im Konto, nie in Fach-Tabellen, und nennt nur Zahlen.
//
// Fristen: Konto-Sitzungen nach Ablauf, konto__audit 180 Tage, konto__abmeldung 400 Tage nach zeit (fest), bestätigte Vorschläge 180 Tage
// nach entschieden_am, offene ein Jahr, konto__migration 12 Monate, Sperrmarken nach verfaellt_am. Zuordnung und Identität einer
// Fach-Person fallen weg, wenn es die Fach-Person nicht mehr gibt oder sie 24 Monate nicht aktiv war (der spätere von last_login_at und
// dem jüngsten sessions.renewed_at, mindestens die Anlage der Zuordnung); eine Person ohne Zuordnung fällt weg.
// AUSNAHMEN, die nie unter den Lauf fallen: Personen mit state „gesperrt“ oder einer Zeile in konto__abmeldung (eine gesperrte Person
// kann sich nicht anmelden, ihre Aktivität bliebe stehen und die Sperre verschwände mit der Person), Personen mit lebender Fach-Sitzung.
// Die Sperrliste lebender Personen (abgelehnt, getrennt) bleibt, solange beide Fach-Personen leben und eine von ihnen aktiv war;
// sie fällt mit dem Wegfall einer Fach-Person oder 24 Monate nach der letzten Aktivität beider. Sperrmarken gelöschter Kinder (ohne users.id)
// fallen nur über verfaellt_am.
// Zweitbestätigungen (konto__freigabe): offene nach verfaellt_am (24 Stunden) auf „verfallen“, entschiedene und verfallene 180 Tage nach der
// Entscheidung; eine entscheidende Person, die es nicht mehr gibt, verliert ihre ID in entschieden_von, eine handelnde in konto__audit.von_person_id.
// Verknüpfungsanträge (konto__antrag):
// offene 90 Tage nach dem Anlegen, entschiedene 30 Tage nach der Entscheidung (ihr Freitext ist dann schon NULL, hier zur Sicherheit erneut).
// Klassenleitung (konto__klassenlehrkraft, _kind, Plan 8.1): aktive Zeilen enden am 30.9. (gueltig_bis), offene Anträge nach 30 Tagen (Namen weg), beendete
// und abgelehnte Zeilen nach 180 Tagen gelöscht; konto__zugriff nach 180 Tagen.
// Trocken: derselbe Lauf, am Ende zurückgenommen.

import { AUDIT_SYSTEM, AUDIT_TAGE, auditVonDa, kontoAudit } from "./audit.ts";
import { alle, eine, inTransaktion, schreibe, type KontoRoh } from "./db.ts";
import { bereinigeKlassenleitung } from "./klassenlehrkraft.ts";
import { bereinigeZugriffe } from "./zugriff.ts";
import { bereinigeMcpSchluessel } from "./mcp-schluessel.ts";

export interface BereinigenBericht {
  trocken: boolean;
  sitzungenAbgelaufen: number;
  auditAlt: number;
  abmeldungenAlt: number;
  vorschlaegeAlt: number;
  migrationAlt: number;
  sperrmarkenVerfallen: number;
  sperrlisteEntfernt: number;
  zuordnungenFachPersonFehlt: number;
  zuordnungenInaktiv: number;
  personenEntfernt: number;
  /** offene Zweitbestätigungen, die abgelaufen sind (jetzt „verfallen“) */
  freigabenVerfallen: number;
  /** entschiedene und verfallene Zweitbestätigungen nach 180 Tagen gelöscht */
  freigabenAlt: number;
  /** Verknüpfungsanträge nach Frist gelöscht */
  antraegeAlt: number;
  /** Zuordnungen, die der Lauf sonst entfernt hätte: geschützt, weil die Person gesperrt ist oder eine Abmelde-Marke trägt */
  geschuetztGesperrtOderMarke: number;
  /** Zuordnungen, die nur wegen einer lebenden Fach-Sitzung bleiben (sonst 24 Monate inaktiv) */
  geschuetztLebendeSitzung: number;
  /** Klassenleitung (Plan 8.1): am 30.9. beendete Zeilen */
  klassenleitungBeendet: number;
  /** Klassenleitung: offene Anträge nach 30 Tagen, jetzt abgelehnt (Namen gelöscht) */
  klassenleitungVerfallen: number;
  /** Klassenleitung: beendete und abgelehnte Zeilen nach 180 Tagen gelöscht */
  klassenleitungGeloescht: number;
  /** Zugriffszähler der Übersichten nach 180 Tagen gelöscht */
  zugriffeAlt: number;
}

export interface BereinigenOptionen {
  jetzt?: Date;
  /** Monate ohne Aktivität (Standard 24) */
  monate?: number;
  trocken?: boolean;
  /** Fächer, deren Tabellen gelesen werden dürfen: nur diese zählen als „bekannt“. Standard: alle in der Datei mit users-Tabelle. */
  faecher?: string[];
}

const tag = 24 * 3600 * 1000;
const vor = (jetzt: Date, tage: number) => new Date(jetzt.getTime() - tage * tag).toISOString();
const vorMonaten = (jetzt: Date, monate: number) => { const d = new Date(jetzt); d.setUTCMonth(d.getUTCMonth() - monate); return d.toISOString(); };
const q = (n: string) => `"${n.replaceAll('"', '""')}"`;
const zahl = (r: { changes: number | bigint }) => Number(r.changes);

const tabelleDa = (roh: KontoRoh, name: string) => !!eine(roh, "SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ?", name);

/** Letzte Aktivität einer Fach-Person: der spätere von last_login_at und jüngstem renewed_at; null, wenn es sie nicht gibt (auch für schuljahr.ts) */
export function aktivitaet(roh: KontoRoh, fach: string, userId: string, jetzt: string): { da: boolean; zuletzt: string | null; lebendeSitzung: boolean } {
  const u = eine<{ last_login_at: string | null }>(roh, `SELECT last_login_at FROM ${q(`${fach}__users`)} WHERE id = ?`, userId);
  if (!u) return { da: false, zuletzt: null, lebendeSitzung: false };
  let zuletzt = u.last_login_at;
  let lebend = false;
  if (tabelleDa(roh, `${fach}__sessions`)) {
    const s = eine<{ renewed: string | null }>(roh, `SELECT max(renewed_at) AS renewed FROM ${q(`${fach}__sessions`)} WHERE user_id = ?`, userId);
    if (s?.renewed && (!zuletzt || s.renewed > zuletzt)) zuletzt = s.renewed;
    lebend = !!eine(roh, `SELECT 1 AS x FROM ${q(`${fach}__sessions`)} WHERE user_id = ? AND expires_at > ?`, userId, jetzt);
  }
  return { da: true, zuletzt, lebendeSitzung: lebend };
}

export function bereinigeKonto(roh: KontoRoh, opt: BereinigenOptionen = {}): BereinigenBericht {
  const jetzt = opt.jetzt ?? new Date();
  const jetztIso = jetzt.toISOString();
  const monate = opt.monate ?? 24;
  const grenze = vorMonaten(jetzt, monate);
  const trocken = opt.trocken ?? false;

  return ((): BereinigenBericht => {
    const ROLLBACK = Symbol("trocken");
    let bericht!: BereinigenBericht;
    try {
      inTransaktion(roh, () => {
        const b: BereinigenBericht = {
          trocken, sitzungenAbgelaufen: 0, auditAlt: 0, abmeldungenAlt: 0, vorschlaegeAlt: 0, migrationAlt: 0, sperrmarkenVerfallen: 0,
          sperrlisteEntfernt: 0, zuordnungenFachPersonFehlt: 0, zuordnungenInaktiv: 0, personenEntfernt: 0, geschuetztGesperrtOderMarke: 0, geschuetztLebendeSitzung: 0,
          freigabenVerfallen: 0, freigabenAlt: 0, antraegeAlt: 0,
          klassenleitungBeendet: 0, klassenleitungVerfallen: 0, klassenleitungGeloescht: 0, zugriffeAlt: 0,
        };
        // geschützt wird vor dem Löschen der Marken bestimmt: Die 400 Tage der Marke sind kürzer als 24 Monate, sonst fiele eine
        // gerade abgelaufene Marke im selben Lauf aus dem Schutz und die Person gleich mit
        const geschuetzt = new Set(
          alle<{ id: string }>(roh, "SELECT p.id FROM konto__person p WHERE p.state = 'gesperrt' OR EXISTS (SELECT 1 FROM konto__abmeldung a WHERE a.person_id = p.id)").map((r) => r.id),
        );
        const fachDa = (fach: string) => (opt.faecher ? opt.faecher.includes(fach) : true) && tabelleDa(roh, `${fach}__users`);

        b.sitzungenAbgelaufen = zahl(schreibe(roh, "DELETE FROM konto__sitzung WHERE expires_at < ?", jetztIso));
        b.auditAlt = zahl(schreibe(roh, "DELETE FROM konto__audit WHERE zeit < ?", vor(jetzt, AUDIT_TAGE)));
        // Marke einer gesperrten Person bleibt: sie IST die Sperre der Fach-Sitzungen
        b.abmeldungenAlt = zahl(schreibe(roh, "DELETE FROM konto__abmeldung WHERE zeit < ? AND person_id NOT IN (SELECT id FROM konto__person WHERE state = 'gesperrt')", vor(jetzt, 400)));
        b.vorschlaegeAlt =
          zahl(schreibe(roh, "DELETE FROM konto__verknuepfung_vorschlag WHERE status = 'bestaetigt' AND entschieden_am < ?", vor(jetzt, 180))) +
          zahl(schreibe(roh, "DELETE FROM konto__verknuepfung_vorschlag WHERE status = 'offen' AND created_at < ?", vor(jetzt, 365)));
        b.migrationAlt = zahl(schreibe(roh, "DELETE FROM konto__migration WHERE zeit < ?", vorMonaten(jetzt, 12)));
        b.sperrmarkenVerfallen = zahl(schreibe(roh, "DELETE FROM konto__verknuepfung_vorschlag WHERE status IN ('abgelehnt', 'getrennt') AND verfaellt_am IS NOT NULL AND verfaellt_am <= ?", jetztIso));

        // Zweitbestätigungen und Verknüpfungsanträge
        b.freigabenVerfallen = zahl(schreibe(roh, "UPDATE konto__freigabe SET status = 'verfallen', entschieden_am = verfaellt_am WHERE status = 'offen' AND verfaellt_am <= ?", jetztIso));
        b.freigabenAlt = zahl(schreibe(roh, "DELETE FROM konto__freigabe WHERE status <> 'offen' AND COALESCE(entschieden_am, verfaellt_am) < ?", vor(jetzt, 180)));
        schreibe(roh, "UPDATE konto__antrag SET text = NULL WHERE status <> 'offen' AND text IS NOT NULL");
        b.antraegeAlt =
          zahl(schreibe(roh, "DELETE FROM konto__antrag WHERE status = 'offen' AND created_at < ?", vor(jetzt, 90))) +
          zahl(schreibe(roh, "DELETE FROM konto__antrag WHERE status <> 'offen' AND COALESCE(entschieden_am, created_at) < ?", vor(jetzt, 30)));

        // Klassenleitung und Zugriffszähler der Übersichten (Fristen 30.9., 30 Tage offen, 180 Tage Aufbewahrung)
        const kl = bereinigeKlassenleitung(roh, jetzt.getTime());
        b.klassenleitungBeendet = kl.beendet;
        b.klassenleitungVerfallen = kl.verfallen;
        b.klassenleitungGeloescht = kl.geloescht;
        b.zugriffeAlt = bereinigeZugriffe(roh, jetzt.getTime());
        // MCP-Schlüssel für alle Fächer (Paket 17.6): abgelaufene widerrufen, seit 180 Tagen widerrufene löschen
        bereinigeMcpSchluessel(roh, jetzt.getTime());

        // Zuordnungen
        const zuordnungen = alle<{ fach: string; user_id: string; person_id: string; created_at: string }>(roh, "SELECT fach, user_id, person_id, created_at FROM konto__zuordnung");
        const entfernen: { fach: string; user_id: string; grund: "fehlt" | "inaktiv" }[] = [];
        for (const z of zuordnungen) {
          if (!fachDa(z.fach)) continue; // Fach nicht in der Datei: nichts beurteilen
          const a = aktivitaet(roh, z.fach, z.user_id, jetztIso);
          const zuletzt = [a.zuletzt, z.created_at].filter((x): x is string => !!x).sort().pop()!;
          const grund = !a.da ? "fehlt" : a.lebendeSitzung ? null : zuletzt < grenze ? "inaktiv" : null;
          if (a.da && a.lebendeSitzung && zuletzt < grenze && !geschuetzt.has(z.person_id)) b.geschuetztLebendeSitzung++;
          if (!grund) continue;
          if (geschuetzt.has(z.person_id)) { b.geschuetztGesperrtOderMarke++; continue; }
          entfernen.push({ fach: z.fach, user_id: z.user_id, grund });
        }
        for (const e of entfernen) {
          schreibe(roh, "DELETE FROM konto__identitaet WHERE fach = ? AND user_id = ?", e.fach, e.user_id);
          schreibe(roh, "DELETE FROM konto__zuordnung WHERE fach = ? AND user_id = ?", e.fach, e.user_id);
          if (e.grund === "fehlt") b.zuordnungenFachPersonFehlt++; else b.zuordnungenInaktiv++;
        }

        // Sperrliste lebender Personen: fällt mit dem Wegfall einer Fach-Person oder 24 Monate nach der letzten Aktivität beider
        const liste = alle<{ id: string; fach_a: string; user_a: string | null; fach_b: string; user_b: string | null }>(
          roh, "SELECT id, fach_a, user_a, fach_b, user_b FROM konto__verknuepfung_vorschlag WHERE status IN ('abgelehnt', 'getrennt') AND user_a IS NOT NULL AND user_b IS NOT NULL",
        );
        const personVon = (fach: string, user: string) => eine<{ person_id: string }>(roh, "SELECT person_id FROM konto__zuordnung WHERE fach = ? AND user_id = ?", fach, user)?.person_id;
        for (const v of liste) {
          if (!fachDa(v.fach_a) || !fachDa(v.fach_b)) continue;
          const pa = personVon(v.fach_a, v.user_a!), pb = personVon(v.fach_b, v.user_b!);
          if ((pa && geschuetzt.has(pa)) || (pb && geschuetzt.has(pb))) continue;
          const a = aktivitaet(roh, v.fach_a, v.user_a!, jetztIso), c = aktivitaet(roh, v.fach_b, v.user_b!, jetztIso);
          const wegfall = !a.da || !c.da;
          const still = a.da && c.da && !a.lebendeSitzung && !c.lebendeSitzung && [a.zuletzt, c.zuletzt].every((x) => !x || x < grenze);
          if (wegfall || still) b.sperrlisteEntfernt += zahl(schreibe(roh, "DELETE FROM konto__verknuepfung_vorschlag WHERE id = ?", v.id));
        }

        // Personen ohne Zuordnung (auch aufgegebene Personen einer Zusammenführung: sie tragen nichts mehr); Geschützte bleiben
        const zahlVorher = eine<{ n: number }>(roh, "SELECT count(*) AS n FROM konto__person")!.n;
        schreibe(
          roh,
          `DELETE FROM konto__person WHERE NOT EXISTS (SELECT 1 FROM konto__zuordnung z WHERE z.person_id = konto__person.id)
             AND state <> 'gesperrt' AND NOT EXISTS (SELECT 1 FROM konto__abmeldung a WHERE a.person_id = konto__person.id)`,
        );
        b.personenEntfernt = zahlVorher - eine<{ n: number }>(roh, "SELECT count(*) AS n FROM konto__person")!.n;

        // entscheidende Personen, die es nicht mehr gibt (auch die eben entfernten): ID aus der entschiedenen Freigabe nehmen
        schreibe(roh, "UPDATE konto__freigabe SET entschieden_von = NULL WHERE entschieden_von IS NOT NULL AND entschieden_von NOT IN (SELECT id FROM konto__person)");
        // dasselbe für die handelnde Person im Protokoll: Die Spalte hat keinen Fremdschlüssel (auch der feste Wert „system“ steht dort)
        if (auditVonDa(roh)) schreibe(roh, "UPDATE konto__audit SET von_person_id = NULL WHERE von_person_id IS NOT NULL AND von_person_id <> ? AND von_person_id NOT IN (SELECT id FROM konto__person)", AUDIT_SYSTEM);
        const entfernt = b.zuordnungenFachPersonFehlt + b.zuordnungenInaktiv;
        if (entfernt) kontoAudit(roh, "bereinigt", null, { zahl: entfernt, zeit: jetztIso, von: AUDIT_SYSTEM });
        bericht = b;
        if (trocken) throw ROLLBACK;
      });
    } catch (e) {
      if (e !== ROLLBACK) throw e;
    }
    return bericht;
  })();
}
