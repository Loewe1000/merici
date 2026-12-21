// Protokoll, wenn ein Admin eine fremde Klasse teilt oder übergibt (../class-sharing.ts). Der Eintrag nennt die betroffene Lehrkraft, das Fach und
// in der Spalte rolle den Namen der Klasse (keine Personenangabe), sonst wäre er nicht zuzuordnen.
import type { DatabaseSync } from "node:sqlite";
import { kontoAudit, type AuditArt } from "./audit.ts";
import { kontoFach, kontoRoh, kontoSchemaDa } from "./db.ts";
import { personDerFachPerson } from "./personen.ts";
import { kontoSchichtAn, kontoUebersichtAn, kontoVerwaltungAn } from "./schalter.ts";

export type KlassenVorgang = Extract<AuditArt, "klasse-uebergeben" | "klasse-abgenommen" | "klasse-geteilt" | "klasse-teilen-beendet">;

/**
 * true: Der Vorgang ist im Konto-Protokoll vollständig und dort auch zu lesen. false: Das Fach protokolliert (zusätzlich) selbst, und zwar ohne
 * Konto-Schicht, wenn eine der beiden Lehrkräfte keine Konto-Person hat (lokaler Admin, Einladungskonto) oder wenn die Verwaltung mit dem Protokoll
 * aus ist. Läuft in der Transaktion des Aufrufers.
 */
export function klassenAudit(db: DatabaseSync, art: KlassenVorgang, a: { betroffen: string; handelnd: string; klasse: string }): boolean {
  const roh = kontoRoh(db);
  const fach = kontoFach(db);
  if (!roh || !fach || !kontoSchichtAn() || !kontoSchemaDa(roh)) return false;
  const betroffen = personDerFachPerson(roh, fach, a.betroffen);
  const von = personDerFachPerson(roh, fach, a.handelnd);
  kontoAudit(roh, art, betroffen, { fach, rolle: a.klasse.slice(0, 80), von });
  return !!betroffen && !!von && kontoVerwaltungAn() && kontoUebersichtAn();
}
