// Push-Prüfung vor dem Versand (Plan einheitliche Anmeldung, 2.3 „Abmelden“, Paket 6d). Abmelden löscht die Push-Abos anderer Fächer
// nicht (ein Fach-Worker schreibt nur sein Präfix), und auf einem ausgeschalteten Schul-PC gibt es keinen Auslöser. Deshalb prüft der
// Versand vor jeder Mitteilung die Abmelde-Marke und die Sperre der Konto-Person der Empfängerin oder des Empfängers:
//
//   - Abos, die älter sind als die Abmelde-Marke, werden gelöscht (das Gerät gehörte zur Sitzung vor dem Abmelden).
//   - Abos, deren Anmeldung durch „Abmelden“ oder Inaktivität endete, werden gelöscht (Paket 19, konto/leerlauf.ts): nur das Abo dieses Geräts, auch bei
//     Personen ohne Zuordnung.
//   - Gehört die Person zu einer gesperrten Konto-Person, werden alle ihre Abos gelöscht und es wird nichts gesendet.
//
// Ohne laufende Konto-Schicht oder ohne Zuordnung der Person: nichts zu prüfen, alles erlaubt (verhält sich wie vorher). Scheitert die
// Prüfung selbst, wirft sie (fail-closed): Der Aufrufer sendet dann nicht.
//
// Ohne Laufzeit-Import von @app. Die Konto-Tabellen berührt nur Code in server/konto/ (Wächterregel).

import type { DatabaseSync } from "node:sqlite";
import { eine, kontoFach, kontoRoh } from "./db.ts";
import { personDerFachPerson } from "./personen.ts";
import { aboAnmeldungBeendet, vergissAboAnmeldung } from "./leerlauf.ts";
import { kontoKontext, type KontoKontext } from "./sitzung.ts";

type Umgebung = Record<string, string | undefined>;

export interface PushPruefung {
  /** darf an diese Person gesendet werden (nicht gesperrt)? */
  erlaubt: boolean;
  /** Zahl der gelöschten Abos */
  geloescht: number;
}

/** Prüft eine Fach-Person und räumt ihre Abos auf. Liefert ohne Konto-Schicht oder Zuordnung { erlaubt: true, geloescht: 0 }. */
export function pruefePushAbos(db: DatabaseSync, userId: string, env: Umgebung = process.env): PushPruefung {
  const k = kontoKontext(db, true, env);
  if (!k) return { erlaubt: true, geloescht: 0 };
  const person = personDerFachPerson(k.roh, k.fach, userId);
  if (!person) return { erlaubt: true, geloescht: loescheBeendete(k, userId) };
  const p = eine<{ state: string }>(k.roh, "SELECT state FROM konto__person WHERE id = ?", person);
  if (!p) throw new Error("Konto-Person der Zuordnung fehlt");
  if (p.state === "gesperrt") {
    const weg = Number(db.prepare("DELETE FROM push_subscriptions WHERE user_id = ?").run(userId).changes);
    return { erlaubt: false, geloescht: weg };
  }
  const marke = eine<{ zeit: string }>(k.roh, "SELECT zeit FROM konto__abmeldung WHERE person_id = ?", person);
  const beendet = loescheBeendete(k, userId);
  if (!marke) return { erlaubt: true, geloescht: beendet };
  const weg = beendet + Number(db.prepare("DELETE FROM push_subscriptions WHERE user_id = ? AND created_at < ?").run(userId, marke.zeit).changes);
  return { erlaubt: true, geloescht: weg };
}

/** Abos der Fach-Person, deren Anmeldung endete (nur mit KONTO_SITZUNG=an im Fach) */
function loescheBeendete(k: KontoKontext, userId: string): number {
  if (!k.sitzungAn) return 0;
  let weg = 0;
  for (const { endpoint } of k.db.prepare("SELECT endpoint FROM push_subscriptions WHERE user_id = ?").all(userId) as { endpoint: string }[]) {
    if (!aboAnmeldungBeendet(k, k.fach, endpoint)) continue;
    weg += Number(k.db.prepare("DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?").run(userId, endpoint).changes);
    vergissAboAnmeldung(k, k.fach, endpoint);
  }
  return weg;
}

/** Aufräumlauf (purgePush): prüft alle Personen mit Abos. Wirft nie (ein Fehler bei einer Person hält die anderen nicht auf). Liefert die Zahl gelöschter Abos. */
export function pruefeAllePushAbos(db: DatabaseSync, env: Umgebung = process.env): number {
  if (!kontoFach(db) || !kontoRoh(db)) return 0;
  let geloescht = 0;
  let ids: { user_id: string }[];
  try {
    if (!kontoKontext(db, true, env)) return 0;
    ids = db.prepare("SELECT DISTINCT user_id FROM push_subscriptions").all() as { user_id: string }[];
  } catch (error) {
    console.error(`[push] Prüfung der Abos nicht möglich: ${(error as Error).message}`);
    return 0;
  }
  for (const { user_id } of ids) {
    try {
      geloescht += pruefePushAbos(db, user_id, env).geloescht;
    } catch (error) {
      console.error(`[push] Prüfung der Abos fehlgeschlagen: ${(error as Error).message}`);
    }
  }
  return geloescht;
}
