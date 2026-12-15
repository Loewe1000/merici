// Löschkette für eine Fach-Person (Plan einheitliche Anmeldung, 3.1 `deleteStudent`, 3.6, 5.1 „Löschen“): Wird eine Fach-Person gelöscht,
// verschwinden ihre Spuren im Konto in DERSELBEN Transaktion wie die Fach-Zeile:
//   - Zuordnung und Identitätszeile dieses Fachs (andere Fächer der Person bleiben unberührt),
//   - Sperrmarke „getrennt“ gegen jede lebende andere Fach-Person derselben Person (gesalzener Hash der gelöschten Seite, kein Klartext,
//     kein users.id), mit Frist bis zum Ende des Schuljahres, höchstens 12 Monate (sperrmarkeGeloescht),
//   - Zweifelsfälle und Sperrliste: Klartext und Griff der gelöschten Seite weg, nur der Hash bleibt (mit derselben Frist); Zeilen ohne
//     Hash dieser Seite (Rang 3, ohne Identitätsschlüssel) und offene oder bestätigte Zeilen verschwinden ganz,
//   - Verknüpfungsanträge für dieses Kind (konto__antrag) und Zugriffszähler, die es über (Fach, users.id) nennen (Ansicht ohne Konto-Zuordnung),
//   - bleibt keine Zuordnung, fällt die Person mit allem weg, was an ihr hängt (Konto-Sitzungen, Anmeldecodes, Push-Abos und Benachrichtigungen der
//     Merici-App, Abmelde-Marke, Rechte, Klassenlehrkraft-Zeilen, Zugriffe, Anträge, offene Freigaben); konto__audit.person_id und von_person_id werden NULL, aufgegebene Personen verlieren merged_into,
//   - bleibt die Person (weitere Fach-Person), verliert ihr Klarname im Einzelkind-Recht (kind_name) seinen Wert,
//   - ein Audit-Eintrag (nur Fach und Zahl).
// Das Löschprotokoll außerhalb der Datenbank (loeschprotokoll.ts) bekommt seinen Eintrag als LETZTEN Schritt vor dem COMMIT
// (`schreibeProtokoll`), nachdem auch die Fach-Zeile gelöscht ist: Scheitert etwas davor, bleibt kein Eintrag, der nach einer
// Wiederherstellung ein lebendes Kind löschen würde. Wirft das Schreiben, gilt nichts (die Transaktion wird zurückgenommen).
//
// Die Funktion läuft IN einer offenen Transaktion des Aufrufers (nicht schachtelbar). Ohne Laufzeit-Import von @app.

import type { DatabaseSync } from "node:sqlite";
import { auditVonDa, kontoAudit } from "./audit.ts";
import { alle, eine, kontoFach, kontoRoh, kontoSchemaDa, schreibe, type KontoRoh } from "./db.ts";
import { protokolliereFachPersonen, datenOrdnerVon } from "./protokoll-betrieb.ts";
import type { FachPersonSicht } from "./operationen.ts";
import { KETTE, personDerFachPerson } from "./personen.ts";
import { istGesperrtesPaar, schluesselVon, sperrmarkeGeloescht } from "./vorschlaege.ts";
import { gegenstandKind, gegenstandKindFach } from "./zugriff.ts";

export interface LoeschketteErgebnis {
  /** Person, zu der die gelöschte Fach-Person gehörte; null, wenn sie keine Zuordnung hatte */
  person: string | null;
  /** die Person ist mit der letzten Zuordnung weggefallen */
  personGeloescht: boolean;
  sperrmarken: number;
  /** Zweifelsfälle und Sperrlisten-Zeilen, die ganz gelöscht wurden */
  vorschlaegeGeloescht: number;
  /** Sperrlisten-Zeilen, deren gelöschte Seite auf den Hash reduziert wurde */
  vorschlaegeReduziert: number;
  antraege: number;
  /** die gelöschte Fach-Person mit ihren Schlüsseln (für das Löschprotokoll) */
  fachPerson: FachPersonSicht;
  /** schreibt den Eintrag ins Löschprotokoll (letzter Schritt vor dem COMMIT); ohne Datenordner ohne Wirkung */
  schreibeProtokoll: () => void;
}

/**
 * Entfernt eine Konto-Person mit allem, was an ihr hängt (Konto-Sitzungen, Anmeldecodes, Abmelde-Marke, Einstellungen, MCP-Schlüssel, Rechte, Klassenlehrkraft-Zeilen, Zugriffe, Anträge,
 * Freigaben, die sie angefragt hat). konto__audit.person_id und von_person_id werden NULL, auch die der Personen, die in ihr aufgegangen sind (beim
 * Zusammenführen bleiben deren IDs im Protokoll stehen); diese aufgegebenen Personen verlieren merged_into, eine ID in
 * entschieden_von einer Freigabe wird NULL. Läuft in der Transaktion des Aufrufers.
 */
export function entfernePerson(roh: KontoRoh, p: string): void {
  for (const spalte of auditVonDa(roh) ? ["person_id", "von_person_id"] : ["person_id"]) {
    schreibe(roh, `${KETTE} UPDATE konto__audit SET ${spalte} = NULL WHERE ${spalte} IN (SELECT id FROM kette)`, p);
  }
  schreibe(roh, "UPDATE konto__person SET merged_into = NULL WHERE merged_into = ?", p);
  schreibe(roh, "DELETE FROM konto__sitzung WHERE person_id = ?", p);
  schreibe(roh, "DELETE FROM konto__login_code WHERE person_id = ?", p);
  schreibe(roh, "DELETE FROM konto__push_abo WHERE person_id = ?", p);
  schreibe(roh, "DELETE FROM konto__benachrichtigung WHERE person_id = ?", p);
  schreibe(roh, "DELETE FROM konto__person_einstellung WHERE person_id = ?", p);
  schreibe(roh, "DELETE FROM konto__mcp_schluessel WHERE person_id = ?", p);
  schreibe(roh, "DELETE FROM konto__abmeldung WHERE person_id = ?", p);
  schreibe(roh, "DELETE FROM konto__klassenlehrkraft WHERE person_id = ?", p);
  schreibe(roh, "DELETE FROM konto__klassenlehrkraft_kind WHERE lehrkraft_person_id = ? OR kind_person_id = ?", p, p);
  schreibe(roh, "DELETE FROM konto__recht WHERE person_id = ?", p);
  schreibe(roh, "DELETE FROM konto__zugriff WHERE person_id = ? OR gegenstand = ?", p, gegenstandKind(p));
  schreibe(roh, "DELETE FROM konto__antrag WHERE person_id = ?", p);
  schreibe(roh, "DELETE FROM konto__freigabe WHERE angefragt_von = ?", p);
  schreibe(roh, "UPDATE konto__freigabe SET entschieden_von = NULL WHERE entschieden_von = ?", p);
  schreibe(roh, "DELETE FROM konto__person WHERE id = ?", p);
}

/** Ende des Schuljahres, in dem `jetzt` liegt: der 31. Juli (Ende des Schultags, UTC), am 31. Juli selbst und früher der laufende */
export function schuljahresEnde(jetzt: Date): Date {
  const ende = new Date(Date.UTC(jetzt.getUTCFullYear(), 6, 31, 23, 59, 59));
  return ende.getTime() >= jetzt.getTime() ? ende : new Date(Date.UTC(jetzt.getUTCFullYear() + 1, 6, 31, 23, 59, 59));
}

/** Verfall einer Sperrmarke gelöschter Kinder: Ende des Schuljahres der Löschung, spätestens 12 Monate danach (Plan 3.6, Frage 17) */
export function sperrmarkenVerfall(jetzt: string): string {
  const t = new Date(jetzt);
  const jahr = new Date(t);
  jahr.setUTCFullYear(jahr.getUTCFullYear() + 1);
  const ende = schuljahresEnde(t);
  return (ende.getTime() < jahr.getTime() ? ende : jahr).toISOString();
}

interface IdentRow { person_id: string; fach: string; user_id: string; aussteller: string; sub: string; iserv_uuid: string | null }

function fachPersonSicht(roh: KontoRoh, fach: string, userId: string, rolle: string): FachPersonSicht {
  const i = eine<IdentRow>(roh, "SELECT * FROM konto__identitaet WHERE fach = ? AND user_id = ?", fach, userId);
  return { fach, userId, rolle, schluessel: i ? schluesselVon({ aussteller: i.aussteller, sub: i.sub, uuid: i.iserv_uuid }) : [] };
}

/**
 * Die Konto-Spuren einer Fach-Person entfernen (siehe Kopf). `roh`: rohe Verbindung (auch die des Werkzeugs, mit Fremdschlüsseln).
 * Der Aufrufer löscht danach die Fach-Zeile und ruft `schreibeProtokoll()`. `handelnd`: Konto-Person, die löscht, oder AUDIT_SYSTEM (Protokoll).
 */
export function loescheKontoSpuren(roh: KontoRoh, fach: string, userId: string, opt: { jetzt?: string; ordner?: string | null; rolle?: string; ohneSperrmarken?: boolean; protokollArt?: "kind-geloescht" | "person-geloescht"; handelnd?: string | null } = {}): LoeschketteErgebnis {
  const jetzt = opt.jetzt ?? new Date().toISOString();
  const z = eine<{ person_id: string; rolle: string }>(roh, "SELECT person_id, rolle FROM konto__zuordnung WHERE fach = ? AND user_id = ?", fach, userId);
  const eigen = fachPersonSicht(roh, fach, userId, z?.rolle ?? opt.rolle ?? "student");
  const verfall = sperrmarkenVerfall(jetzt);

  // 1. Sperrmarken gegen die lebenden anderen Fach-Personen derselben Person
  let sperrmarken = 0;
  if (z && !opt.ohneSperrmarken) {
    const andere = alle<{ fach: string; user_id: string; rolle: string }>(roh, "SELECT fach, user_id, rolle FROM konto__zuordnung WHERE person_id = ? AND NOT (fach = ? AND user_id = ?)", z.person_id, fach, userId)
      .map((a) => fachPersonSicht(roh, a.fach, a.user_id, a.rolle));
    for (const v of andere) {
      for (const ka of eigen.schluessel) for (const kv of v.schluessel) {
        if (istGesperrtesPaar(roh, { fach, schluessel: [ka] }, { fach: v.fach, schluessel: [kv] }, jetzt)) continue;
        sperrmarkeGeloescht(roh, { fach, schluessel: ka }, { fach: v.fach, schluessel: kv, userId: v.userId }, { jetzt, verfaelltAm: verfall });
        sperrmarken++;
      }
    }
  }

  // 2. Zweifelsfälle und Sperrliste (auch die eben eingetragenen Marken tragen die Fach-Person nicht mehr: user_a ist NULL)
  let geloescht = 0;
  let reduziert = 0;
  const zeilen = alle<{ id: string; fach_a: string; user_a: string | null; fach_b: string; user_b: string | null; status: string; hash_a: string | null; hash_b: string | null }>(
    roh,
    "SELECT id, fach_a, user_a, fach_b, user_b, status, hash_a, hash_b FROM konto__verknuepfung_vorschlag WHERE (fach_a = ? AND user_a = ?) OR (fach_b = ? AND user_b = ?)",
    fach, userId, fach, userId,
  );
  for (const v of zeilen) {
    const seiteA = v.fach_a === fach && v.user_a === userId;
    const hash = seiteA ? v.hash_a : v.hash_b;
    if ((v.status === "abgelehnt" || v.status === "getrennt") && hash) {
      schreibe(
        roh,
        `UPDATE konto__verknuepfung_vorschlag SET ${seiteA ? "user_a = NULL, schluessel_a = NULL" : "user_b = NULL, schluessel_b = NULL"},
           verfaellt_am = CASE WHEN verfaellt_am IS NULL OR verfaellt_am > ? THEN ? ELSE verfaellt_am END WHERE id = ?`,
        verfall, verfall, v.id,
      );
      reduziert++;
    } else {
      schreibe(roh, "DELETE FROM konto__verknuepfung_vorschlag WHERE id = ?", v.id);
      geloescht++;
    }
  }

  // 3. Anträge für dieses Kind, Zugriffszähler aus der Zeit ohne Zuordnung (auch wenn es inzwischen eine hat), Zuordnung und Identität dieses Fachs
  const antraege = Number(schreibe(roh, "DELETE FROM konto__antrag WHERE fach = ? AND kind_user_id = ?", fach, userId).changes);
  schreibe(roh, "DELETE FROM konto__zugriff WHERE gegenstand = ?", gegenstandKindFach(fach, userId));
  schreibe(roh, "DELETE FROM konto__identitaet WHERE fach = ? AND user_id = ?", fach, userId);
  schreibe(roh, "DELETE FROM konto__zuordnung WHERE fach = ? AND user_id = ?", fach, userId);

  // 4. Person: fällt weg, wenn keine Zuordnung bleibt
  let personGeloescht = false;
  if (z) {
    const bleibt = eine<{ n: number }>(roh, "SELECT count(*) AS n FROM konto__zuordnung WHERE person_id = ?", z.person_id)!.n;
    if (bleibt === 0) {
      entfernePerson(roh, z.person_id);
      personGeloescht = true;
    } else {
      // die Person bleibt (weitere Fach-Person): ein Klarname des gelöschten Kindes im Einzelkind-Recht darf nicht bleiben
      schreibe(roh, "UPDATE konto__klassenlehrkraft_kind SET kind_name = NULL WHERE kind_person_id = ?", z.person_id);
    }
  }

  kontoAudit(roh, "fach-person-geloescht", z && !personGeloescht ? z.person_id : null, { fach, zahl: 1, zeit: jetzt, von: opt.handelnd });
  return {
    person: z?.person_id ?? null,
    personGeloescht,
    sperrmarken,
    vorschlaegeGeloescht: geloescht,
    vorschlaegeReduziert: reduziert,
    antraege,
    fachPerson: eigen,
    schreibeProtokoll: () => protokolliereFachPersonen(opt.ordner ?? null, opt.protokollArt ?? "kind-geloescht", [eigen]),
  };
}

/**
 * Löschkette für eine Fach-Verbindung (deleteStudent): läuft nur, wenn es die Konto-Tabellen in der Gesamtdatei gibt (sonst null, das
 * Verhalten ist wie vorher). Sie hängt am Schema, nicht am Schalter: Wurde die Schicht später ausgeschaltet, dürfen Kennungen gelöschter
 * Kinder trotzdem nicht im Konto stehen bleiben. `vonUserId`: users.id der Admin-Lehrkraft dieses Fachs, die löscht (ohne Konto-Person bleibt sie unerfasst).
 */
export function kontoLoeschkette(db: DatabaseSync, userId: string, opt: { jetzt?: string; vonUserId?: string | null } = {}): LoeschketteErgebnis | null {
  const fach = kontoFach(db);
  const roh = kontoRoh(db);
  if (!fach || !roh || !kontoSchemaDa(roh)) return null;
  return loescheKontoSpuren(roh, fach, userId, { jetzt: opt.jetzt, ordner: datenOrdnerVon(db), handelnd: opt.vonUserId ? personDerFachPerson(roh, fach, opt.vonUserId) : null });
}
