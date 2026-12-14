// konten-abmeldungen-anwenden (Plan einheitliche Anmeldung, 2.3, 3.4, 4.4): Bringt Sperren und Abmelde-Marken in die Fach-Tabellen.
// In allen Fächern der Gesamtdatei werden
//   - die Fach-Zeilen in <fach>__sessions gelöscht, die älter sind als die Abmelde-Marke der zugeordneten Person oder zu einer
//     gesperrten Person gehören,
//   - die MCP-Schlüssel (<fach>__mcp_tokens) der Fach-Personen gesperrter Personen widerrufen (revoked_at; „Abmelden überall“
//     widerruft sie bewusst nicht, Plan 2.3),
//   - die Push-Abos (<fach>__push_subscriptions) der Fach-Personen gesperrter Personen gelöscht (der Versand prüft die Sperre ohnehin, push-pruefung.ts;
//     hier verschwinden die Geräte-Endpunkte auch wirklich).
// Das ist die einzige Stelle des Werkzeugs, die in Fach-Tabellen schreibt, und sie berührt nur diese beiden Tabellen. Gebraucht wird sie
// bei der Sperre (die Fächer lehnen die Zeilen ohnehin ab, hier werden sie auch wirklich beseitigt), vor konten-zurueck und vor dem
// Abschalten der Schicht: Danach prüft niemand mehr die Marke, ohne diesen Schritt lebten die alten Fach-Cookies wieder auf.
// Wiederholbar (idempotent). Ausgaben nur Zahlen.

import { DatabaseSync } from "node:sqlite";
import { FAECHER } from "./faecher.ts";

export interface AbmeldungenBericht {
  fach: string;
  sessionsGeloescht: number;
  schluesselWiderrufen: number;
  /** Push-Abos gesperrter Personen gelöscht (nur bei der Sperre) */
  pushAbosGeloescht: number;
}

const tabelleDa = (db: DatabaseSync, name: string) => !!db.prepare("SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ?").get(name);
const q = (n: string) => `"${n.replaceAll('"', '""')}"`;

/**
 * Wendet Sperren und Abmelde-Marken an. `trocken` zählt nur (alles läuft in einer Transaktion, die danach zurückgenommen wird).
 * Nur Fächer, die in der Gesamtdatei Tabellen haben; die Konto-Tabellen müssen da sein (sonst gibt es nichts anzuwenden).
 */
export function wendeAbmeldungenAn(db: DatabaseSync, opt: { trocken?: boolean; jetzt?: string; faecher?: string[] } = {}): AbmeldungenBericht[] {
  if (!tabelleDa(db, "konto__person")) return [];
  const jetzt = opt.jetzt ?? new Date().toISOString();
  const bericht: AbmeldungenBericht[] = [];
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const { fach } of FAECHER) {
      if (opt.faecher && !opt.faecher.includes(fach)) continue;
      const sessions = `${fach}__sessions`;
      const tokens = `${fach}__mcp_tokens`;
      const push = `${fach}__push_subscriptions`;
      let s = 0;
      let t = 0;
      let pa = 0;
      if (tabelleDa(db, sessions)) {
        s = Number(
          db.prepare(
            `DELETE FROM ${q(sessions)} WHERE user_id IN (SELECT z.user_id FROM konto__zuordnung z JOIN konto__person p ON p.id = z.person_id
                 WHERE z.fach = ? AND p.state = 'gesperrt')
               OR EXISTS (SELECT 1 FROM konto__zuordnung z JOIN konto__abmeldung a ON a.person_id = z.person_id
                 WHERE z.fach = ? AND z.user_id = ${q(sessions)}.user_id AND ${q(sessions)}.created_at < a.zeit)`,
          ).run(fach, fach).changes,
        );
      }
      if (tabelleDa(db, tokens)) {
        t = Number(
          db.prepare(
            `UPDATE ${q(tokens)} SET revoked_at = ? WHERE revoked_at IS NULL AND user_id IN (SELECT z.user_id FROM konto__zuordnung z JOIN konto__person p ON p.id = z.person_id
                 WHERE z.fach = ? AND p.state = 'gesperrt')`,
          ).run(jetzt, fach).changes,
        );
      }
      if (tabelleDa(db, push)) {
        pa = Number(
          db.prepare(
            `DELETE FROM ${q(push)} WHERE user_id IN (SELECT z.user_id FROM konto__zuordnung z JOIN konto__person p ON p.id = z.person_id
                 WHERE z.fach = ? AND p.state = 'gesperrt')`,
          ).run(fach).changes,
        );
      }
      if (tabelleDa(db, sessions) || tabelleDa(db, tokens)) bericht.push({ fach, sessionsGeloescht: s, schluesselWiderrufen: t, pushAbosGeloescht: pa });
    }
    db.exec(opt.trocken ? "ROLLBACK" : "COMMIT");
  } catch (e) {
    try { db.exec("ROLLBACK"); } catch { /* schon beendet */ }
    throw e;
  }
  return bericht;
}
