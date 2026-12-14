// konten-pruefen (Plan einheitliche Anmeldung, 3.4 und 4.6, Paket 5a): Invarianten der Konto-Tabellen gegen die Fach-Tabellen, die
// Nachweise des letzten Laufs von konten-verknuepfen erneut berechnet und verglichen, das unabhängige Gegenprüfen und der semantische
// Gegencheck (account und Nachname). Rein vergleichend: ändert nichts. Ausgaben nur Zahlen und feste Codes.
//
// Fehler (rot): eine Invariante ist verletzt, die kein Schlüssel der Tabellen erzwingt. Warnungen (gelb): Stand, der nach der Migration
// im Betrieb entstehen darf (Kennung hinter dem Fach zurück, verwaiste Person, Nachweis nach späterem Zusammenführen abweichend,
// Exportdatei älter als 30 Tage). Nicht geprüft wird, was die Tabellendefinition schon erzwingt (PK fach, user_id; UNIQUE person_id, fach).

import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { FAECHER } from "./faecher.ts";
import { gegenpruefung, type Gegenpruefung } from "./konten-gegenpruefung.ts";
import { nachweisFach, nachweisGesamt } from "./konten-nachweis.ts";
import { liesFachPersonen, spaltenVon, tabelleDa, zaehleAbweichungen, type Abweichungen } from "./konten-personen.ts";

const q = (n: string) => `"${n.replaceAll('"', '""')}"`;
const zahl = (db: DatabaseSync, sql: string, ...p: (string | number)[]) => Number((db.prepare(sql).get(...p) as { n: number | bigint } | undefined)?.n ?? 0);

/** Name und Endung der Exportdateien von konten-export (Paket 5b benutzt dieselben Konstanten): konten-export-<Zeit>.enc im Datenordner */
export const EXPORT_PRAEFIX = "konten-export-";
export const EXPORT_ENDUNG = ".enc";
export const EXPORT_FRIST_TAGE = 30;

export interface Befund { code: string; anzahl: number; text: string }

export interface NachweisVergleich {
  lauf: string;
  zeit: string;
  fach: string | null;
  /** gespeicherte und neu berechnete Werte (nur Zahlen und gleich/ungleich beim Hash) */
  gespeichert: { zuordnungen: number | null; verknuepft: number | null; vorschlaege: number | null };
  neu: { zuordnungen: number; verknuepft: number; vorschlaege: number };
  hashGleich: boolean;
  gleich: boolean;
}

export interface PruefBericht {
  fehler: Befund[];
  warnungen: Befund[];
  zahlen: { personen: number; zuordnungen: number; identitaeten: number; personenMitMehrerenFaechern: number; offeneVorschlaege: number; zusammengefuehrtePersonen: number; gesperrtePersonen: number };
  /** Nachweis des letzten echten Laufs (null: es gab keinen) */
  nachweis: { lauf: string; zeit: string; vergleiche: NachweisVergleich[] } | null;
  gegenpruefung: Gegenpruefung;
  abweichungen: Abweichungen;
  /** Ausgang 0 nur ohne Fehler */
  ok: boolean;
}

/** Gibt es in der Datei Konto-Tabellen? Sonst gibt es nichts zu prüfen. */
export const hatKonto = (db: DatabaseSync) => tabelleDa(db, "konto__person") && tabelleDa(db, "konto__zuordnung") && tabelleDa(db, "konto__identitaet");

/** Exportdateien im Datenordner, die älter als die Frist sind */
export function alteExporte(ordner: string, jetzt = new Date()): number {
  let n = 0;
  for (const name of fs.existsSync(ordner) ? fs.readdirSync(ordner) : []) {
    if (!name.startsWith(EXPORT_PRAEFIX) || !name.endsWith(EXPORT_ENDUNG)) continue;
    const alter = jetzt.getTime() - fs.statSync(path.join(ordner, name)).mtimeMs;
    if (alter > EXPORT_FRIST_TAGE * 86_400_000) n++;
  }
  return n;
}

export function pruefeKonten(db: DatabaseSync, opt: { ordner?: string | null; jetzt?: Date } = {}): PruefBericht {
  const leer: PruefBericht = {
    fehler: [], warnungen: [],
    zahlen: { personen: 0, zuordnungen: 0, identitaeten: 0, personenMitMehrerenFaechern: 0, offeneVorschlaege: 0, zusammengefuehrtePersonen: 0, gesperrtePersonen: 0 },
    nachweis: null, gegenpruefung: gegenpruefung(db), abweichungen: { personen: 0, ungleichesAccount: 0, ungleicherNachname: 0 }, ok: true,
  };
  if (opt.ordner) {
    const alt = alteExporte(opt.ordner, opt.jetzt);
    if (alt) leer.warnungen.push({ code: "export-zu-alt", anzahl: alt, text: `${alt} Exportdatei(en) von konten-export liegen länger als ${EXPORT_FRIST_TAGE} Tage im Datenordner: nach dem Zurückspielen löschen.` });
  }
  if (!hatKonto(db)) return leer;

  const fehler = (code: string, anzahl: number, text: string) => { if (anzahl > 0) leer.fehler.push({ code, anzahl, text }); };
  const warnung = (code: string, anzahl: number, text: string) => { if (anzahl > 0) leer.warnungen.push({ code, anzahl, text }); };
  const faecher = FAECHER.map((f) => f.fach);

  // --- Invarianten ---
  // 1. keine Zuordnung zeigt auf eine fehlende Fach-Person (auch nicht in einem Fach ohne Tabellen oder einem unbekannten Fach)
  let ohnePerson = 0;
  for (const fach of faecher) {
    if (!tabelleDa(db, `${fach}__users`)) ohnePerson += zahl(db, "SELECT count(*) AS n FROM konto__zuordnung WHERE fach = ?", fach);
    else ohnePerson += zahl(db, `SELECT count(*) AS n FROM konto__zuordnung z WHERE z.fach = ? AND NOT EXISTS (SELECT 1 FROM ${q(`${fach}__users`)} u WHERE u.id = z.user_id)`, fach);
  }
  ohnePerson += zahl(db, `SELECT count(*) AS n FROM konto__zuordnung WHERE fach NOT IN (${faecher.map(() => "?").join(",")})`, ...faecher);
  fehler("zuordnung-ohne-fach-person", ohnePerson, "Zuordnungen zeigen auf eine Fach-Person, die es nicht gibt.");

  // 2. jede Identitätszeile gehört zu einer Zuordnung desselben Fachs, mit derselben Person
  fehler("identitaet-ohne-zuordnung", zahl(db, "SELECT count(*) AS n FROM konto__identitaet i WHERE NOT EXISTS (SELECT 1 FROM konto__zuordnung z WHERE z.fach = i.fach AND z.user_id = i.user_id)"), "Identitätszeilen ohne Zuordnung desselben Fachs.");
  fehler("person-verschieden", zahl(db, "SELECT count(*) AS n FROM konto__identitaet i JOIN konto__zuordnung z ON z.fach = i.fach AND z.user_id = i.user_id WHERE z.person_id <> i.person_id"), "Identität und Zuordnung derselben Fach-Person zeigen auf verschiedene Personen.");

  // 3. Demo und lokale Personen: nie automatisch verknüpft. Personen, die von Hand zusammengeführt wurden (Audit), sind nur eine Warnung.
  const handZusammengefuehrt = `SELECT person_id FROM konto__audit WHERE art IN ('zusammengefuehrt', 'zusammengefuehrt-rollenausnahme') AND person_id IS NOT NULL`;
  let demo = 0, lokalAuto = 0, lokalHand = 0;
  for (const fach of faecher) {
    const t = `${fach}__users`;
    if (!tabelleDa(db, t)) continue;
    const sp = spaltenVon(db, t);
    const istDemo = sp.has("origin") ? "(u.origin = 'demo' OR u.id LIKE 'demo-%')" : "u.id LIKE 'demo-%'";
    demo += zahl(db, `SELECT count(*) AS n FROM konto__zuordnung z JOIN ${q(t)} u ON u.id = z.user_id WHERE z.fach = ? AND ${istDemo}`, fach);
    if (sp.has("origin")) {
      const grund = `FROM konto__zuordnung z JOIN ${q(t)} u ON u.id = z.user_id WHERE z.fach = ? AND u.origin = 'local' AND (SELECT count(*) FROM konto__zuordnung y WHERE y.person_id = z.person_id) >= 2`;
      lokalAuto += zahl(db, `SELECT count(*) AS n ${grund} AND z.person_id NOT IN (${handZusammengefuehrt})`, fach);
      lokalHand += zahl(db, `SELECT count(*) AS n ${grund} AND z.person_id IN (${handZusammengefuehrt})`, fach);
    }
  }
  fehler("demo-zugeordnet", demo, "Demo-Personen haben eine Zuordnung (sie bekommen nie eine Konto-Person).");
  fehler("lokale-person-verknuepft", lokalAuto, "Lokale Personen (Einladung, lokaler Admin) hängen mit einem anderen Fach zusammen, ohne dass jemand sie zusammengeführt hat.");
  warnung("lokale-person-von-hand", lokalHand, "Lokale Personen hängen mit einem anderen Fach zusammen (von Hand zusammengeführt).");

  // 4. keine Person verbindet zwei Rollen (außer nach der Rollen-Ausnahme von Hand) und keine zwei verschiedenen iserv_uuid
  const rollen = `SELECT person_id FROM konto__zuordnung GROUP BY person_id HAVING count(DISTINCT rolle) > 1`;
  fehler("rollen-gemischt", zahl(db, `SELECT count(*) AS n FROM (${rollen}) WHERE person_id NOT IN (${handZusammengefuehrt})`), "Personen verbinden Lehrkraft und Schüler:in, ohne dass jemand die Rollen-Ausnahme gewählt hat.");
  warnung("rollen-ausnahme", zahl(db, `SELECT count(*) AS n FROM (${rollen}) WHERE person_id IN (${handZusammengefuehrt})`), "Personen verbinden Lehrkraft und Schüler:in (Rollen-Ausnahme von Hand).");
  const uuids = `SELECT person_id FROM konto__identitaet WHERE iserv_uuid IS NOT NULL GROUP BY person_id HAVING count(DISTINCT iserv_uuid) > 1`;
  fehler("uuid-verschieden", zahl(db, `SELECT count(*) AS n FROM (${uuids}) WHERE person_id NOT IN (${handZusammengefuehrt})`), "Personen tragen zwei verschiedene iserv_uuid.");
  warnung("uuid-verschieden-von-hand", zahl(db, `SELECT count(*) AS n FROM (${uuids}) WHERE person_id IN (${handZusammengefuehrt})`), "Personen tragen zwei verschiedene iserv_uuid (von Hand zusammengeführt).");

  // 5. Warnungen: Identität hinter dem Fach zurück (andere sub oder iserv_uuid als in users), Personen ohne Zuordnung
  let zurueck = 0;
  for (const fach of faecher) {
    const t = `${fach}__users`;
    if (!tabelleDa(db, t)) continue;
    const sp = spaltenVon(db, t);
    if (!sp.has("sub") || !sp.has("iserv_uuid")) continue;
    zurueck += zahl(db, `SELECT count(*) AS n FROM konto__identitaet i JOIN ${q(t)} u ON u.id = i.user_id WHERE i.fach = ? AND (i.sub IS NOT u.sub OR (u.iserv_uuid IS NOT NULL AND i.iserv_uuid IS NOT u.iserv_uuid))`, fach);
  }
  warnung("kennung-hinter-dem-fach", zurueck, "Identitätszeilen tragen eine andere sub oder iserv_uuid als die Fach-Person (gleicht der nächste Login ab).");
  warnung("person-ohne-zuordnung", zahl(db, "SELECT count(*) AS n FROM konto__person p WHERE p.merged_into IS NULL AND NOT EXISTS (SELECT 1 FROM konto__zuordnung z WHERE z.person_id = p.id)"), "Personen ohne Zuordnung (der Aufräumlauf entfernt sie).");

  // --- Zahlen ---
  leer.zahlen = {
    personen: zahl(db, "SELECT count(*) AS n FROM konto__person WHERE merged_into IS NULL"),
    zuordnungen: zahl(db, "SELECT count(*) AS n FROM konto__zuordnung"),
    identitaeten: zahl(db, "SELECT count(*) AS n FROM konto__identitaet"),
    personenMitMehrerenFaechern: zahl(db, "SELECT count(*) AS n FROM (SELECT person_id FROM konto__zuordnung GROUP BY person_id HAVING count(*) >= 2)"),
    offeneVorschlaege: zahl(db, "SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE status = 'offen'"),
    zusammengefuehrtePersonen: zahl(db, "SELECT count(*) AS n FROM konto__person WHERE merged_into IS NOT NULL"),
    gesperrtePersonen: zahl(db, "SELECT count(*) AS n FROM konto__person WHERE state = 'gesperrt'"),
  };

  // --- Nachweis des letzten echten Laufs erneut berechnen ---
  if (tabelleDa(db, "konto__migration")) {
    const letzter = db.prepare("SELECT lauf, zeit FROM konto__migration WHERE probelauf = 0 ORDER BY id DESC LIMIT 1").get() as { lauf: string; zeit: string } | undefined;
    if (letzter) {
      const spaeter = zahl(db, "SELECT count(*) AS n FROM konto__audit WHERE zeit > ? AND art IN ('zusammengefuehrt', 'zusammengefuehrt-rollenausnahme', 'getrennt', 'person-geloescht', 'fach-person-geloescht', 'bereinigt', 'zuordnung-ersetzt', 'konten-import')", letzter.zeit);
      const zeilen = db.prepare("SELECT fach, soll_personen, zuordnungen, verknuepft, vorschlaege, tripel_hash FROM konto__migration WHERE lauf = ? AND probelauf = 0 ORDER BY fach IS NOT NULL, fach").all(letzter.lauf) as {
        fach: string | null; soll_personen: number | null; zuordnungen: number | null; verknuepft: number | null; vorschlaege: number | null; tripel_hash: string | null;
      }[];
      const vergleiche: NachweisVergleich[] = [];
      for (const z of zeilen) {
        const neu = z.fach ? nachweisFach(db, z.fach, letzter.zeit) : (() => { const g = nachweisGesamt(db, letzter.zeit); return { zuordnungen: g.zuordnungen, verknuepft: g.verknuepftePersonen, vorschlaege: g.vorschlaege, tripelHash: g.tripelHash }; })();
        const hashGleich = z.tripel_hash === neu.tripelHash;
        const gleich = hashGleich && z.zuordnungen === neu.zuordnungen && z.verknuepft === neu.verknuepft && z.vorschlaege === neu.vorschlaege;
        vergleiche.push({ lauf: letzter.lauf, zeit: letzter.zeit, fach: z.fach, gespeichert: { zuordnungen: z.zuordnungen, verknuepft: z.verknuepft, vorschlaege: z.vorschlaege }, neu: { zuordnungen: neu.zuordnungen, verknuepft: neu.verknuepft, vorschlaege: neu.vorschlaege }, hashGleich, gleich });
      }
      const abweichend = vergleiche.filter((v) => !v.gleich).length;
      if (abweichend) {
        // nach späterem Zusammenführen, Trennen, Löschen oder einem konten-import (er ersetzt Zeilen des Laufs) darf der Nachweis abweichen; ohne solche Ereignisse ist es ein Fehler
        if (spaeter) warnung("nachweis-abweichend-spaeter", abweichend, `Nachweise des letzten Laufs weichen ab; seit dem Lauf gab es ${spaeter} Ereignis(se) wie Zusammenführen, Trennen oder Löschen.`);
        else fehler("nachweis-abweichend", abweichend, "Nachweise des letzten Laufs (Zahlen und Hash über die Tripel) stimmen bei erneuter Berechnung nicht überein, ohne dass es spätere Ereignisse gab.");
      }
      // Soll gegen Ist je Fach (nur Läufe auf leerem Konto haben ein Soll)
      for (const z of zeilen)
        if (z.fach && z.soll_personen !== null && z.soll_personen !== z.verknuepft) fehler("soll-ist", 1, `Im Lauf stimmten Soll und Ist der verknüpften Fach-Personen eines Fachs nicht überein.`);
      leer.nachweis = { lauf: letzter.lauf, zeit: letzter.zeit, vergleiche };
    }
  }

  // --- Unabhängiges Gegenprüfen und semantischer Gegencheck ---
  const g = leer.gegenpruefung;
  warnung("gruppe-getrennt", g.getrennt, "Gruppen gleicher iserv_uuid hängen an verschiedenen Personen (getrennt, abgelehnt oder offener Zweifelsfall).");
  warnung("gruppe-teilweise", g.teilweise, "Gruppen gleicher iserv_uuid sind nur teilweise zugeordnet (der Rest ordnet sich beim nächsten Login zu).");
  warnung("gruppe-ohne-zuordnung", g.ohneZuordnung, "Gruppen gleicher iserv_uuid ohne jede Zuordnung (noch nicht verknüpft).");
  warnung("person-ohne-gruppe", g.davonUnerklaert, "Personen mit mehreren Fächern, die sich nicht aus einer Gruppe gleicher iserv_uuid erklären (Login über sub oder von Hand).");

  const nachPerson = db.prepare("SELECT COALESCE(p.merged_into, z.person_id) AS person, z.fach, z.user_id FROM konto__zuordnung z LEFT JOIN konto__person p ON p.id = z.person_id ORDER BY 1").all() as { person: string; fach: string; user_id: string }[];
  const fachPersonen = new Map(liesFachPersonen(db).map((p) => [`${p.fach}\u0000${p.id}`, p]));
  const gruppen = new Map<string, ReturnType<typeof fachPersonen.get>[]>();
  for (const z of nachPerson) (gruppen.get(z.person) ?? gruppen.set(z.person, []).get(z.person)!).push(fachPersonen.get(`${z.fach}\u0000${z.user_id}`));
  leer.abweichungen = zaehleAbweichungen([...gruppen.values()].map((l) => l.filter((p): p is NonNullable<typeof p> => !!p)));
  warnung("abweichung-account-oder-name", leer.abweichungen.personen, "Verknüpfte Personen mit ungleichem account oder Nachnamen in ihren Fach-Zeilen (ein Prüfwert, nach Heirat oder Umbenennung auch bei richtiger Verknüpfung möglich).");

  leer.ok = leer.fehler.length === 0;
  return leer;
}
