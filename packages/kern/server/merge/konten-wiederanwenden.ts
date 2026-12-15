// konten-wiederanwenden (Plan einheitliche Anmeldung, 3.4, 5.1, Paket 5b): wendet das Löschprotokoll nach einer Wiederherstellung der Datenbank
// erneut an. Eine Wiederherstellung (Sicherung zurückspielen, Rollback des Aktualisierers) macht Löschungen, Sperren und Abmelde-Marken rückgängig:
// Das gelöschte Kind samt Ergebnissen ist wieder da. Das Löschprotokoll (loeschprotokoll.ts, eine Datei im Datenordner, die bei der Wiederherstellung
// liegen bleibt) hält gesalzene Hashes von (Fach, users.id) und der Schlüssel, nie Klartext. Dieser Befehl rechnet die Hashes aller Fach-Personen der
// Datei nach und wendet an:
//   - kind-geloescht und person-geloescht: die Fach-Person wird erneut gelöscht und danach ihre Konto-Spuren. Gelöscht wird mit einem DELETE auf
//     <fach>__users, wie konten-loeschen (nicht über deleteStudent aus class-members.ts, das hier nicht erreichbar ist): Die Fremdschlüssel der
//     Fach-Tabellen (ON DELETE CASCADE) löschen die Ergebnisse und eigenen Inhalte mit, das ist dasselbe Verhalten wie in deleteStudent. Davor gehen die
//     Konto-Spuren weg (Löschkette: Zuordnung, Identität, Sperrmarke, Vorschläge, Person). Gefunden wird
//     über den Griff (Fach, users.id): Die Wiederherstellung bringt dieselbe users.id zurück, auch bei Kindern ohne Schlüssel (Code, Einladung, CSV).
//     Ein Treffer NUR über einen Schlüssel (iserv_uuid, sub) kann dieselbe Person sein, die sich nach der Löschung neu angemeldet hat (neue users.id):
//     Er wird nicht gelöscht, nur gezählt (mit --auch-schluessel ausdrücklich doch). kind-geloescht trifft nur Schüler:innen, wie deleteStudent.
//     Die Art der Löschung bleibt je Fach-Person erhalten: person-geloescht legt keine Sperrmarken an (die Person ist ganz gelöscht), auch bei
//     einem Treffer nur über einen Schlüssel.
//   - gesperrt, entsperrt, abmeldung: Das jüngste Ereignis der Sperre je Fach-Person gilt (entsperrt hebt gesperrt auf); eine Person mit einer
//     solchen Fach-Person wird gesperrt (mit Abmelde-Marke, gibt es noch keine Konto-Person, wird eine angelegt) oder wieder freigegeben; die
//     Abmelde-Marke bekommt den späteren Zeitpunkt. Danach konten-abmeldungen-anwenden.
// Das Löschprotokoll selbst wird nie verändert. Der Befehl ist wiederholbar (ein zweiter Lauf findet nichts mehr).
// Die Auswertung des Protokolls (je Hash: Löschung, Sperre, Marke) steht allein in loeschprotokoll.ts (spurenJeHash, wirksamerStand ist daraus abgeleitet).
// Ohne `ausfuehren` ein Trockenlauf auf einer Kopie; der Echtlauf braucht den Stillstand aller Fächer (die Datei wird gesperrt), macht vorher
// Checkpoint und Sicherung und läuft in einer Transaktion. Ausgaben nur Zahlen.

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { inTransaktion, kontoSchemaDa } from "../konto/db.ts";
import { AUDIT_SYSTEM, kontoAudit } from "../konto/audit.ts";
import { loescheKontoSpuren } from "../konto/loeschkette.ts";
import { liesProtokoll, protokollHash, spurenJeHash, type HashSpur } from "../konto/loeschprotokoll.ts";
import { abmeldeMarke, KontoFehler } from "../konto/operationen.ts";
import { personDerFachPerson } from "../konto/personen.ts";
import { schluesselVon } from "../konto/vorschlaege.ts";
import { wendeAbmeldungenAn, type AbmeldungenBericht } from "./abmeldungen.ts";
import { existiert } from "./dateien.ts";
import { checkpointBusy, gesamtPfad, oeffneImStillstand, pruefeMarke } from "./konten-verknuepfen.ts";
import { liesFachPersonen, type FachPerson } from "./konten-personen.ts";
import { dateiGroesse, mitOnlineKopie, pruefePlatz, sichereGesamt, sicherungsName } from "./sichern.ts";

export interface WiederanwendenOptionen {
  /** wirklich ausführen (nur im Stillstand); ohne: Trockenlauf auf einer Kopie */
  ausfuehren?: boolean;
  /** auch Fach-Personen löschen, die nur über einen Schlüssel (nicht den Griff) zu einem Löscheintrag passen */
  auchSchluessel?: boolean;
  ohneSicherung?: boolean;
  jetzt?: string;
  wartenMs?: number;
}

export interface WiederanwendenBericht {
  trocken: boolean;
  protokoll: { vorhanden: boolean; eintraege: number };
  geloescht: { gesamt: number; nachFach: Record<string, number>; ueberSchluessel: number };
  /** Treffer nur über einen Schlüssel, nicht gelöscht (Hinweis: neu angemeldete Person?) */
  nurSchluesselNichtGeloescht: number;
  /** kind-geloescht, aber die Fach-Person ist keine Schüler:in: nicht gelöscht */
  keinKind: number;
  gesperrt: { personen: number; neuAngelegt: number; ohneKontoSchema: number };
  entsperrt: number;
  markenGesetzt: number;
  abmeldungen: AbmeldungenBericht[];
  sicherung: string | null;
}

function lauf(db: DatabaseSync, ordner: string, opt: WiederanwendenOptionen, jetzt: string): Omit<WiederanwendenBericht, "trocken" | "sicherung"> {
  const bericht: Omit<WiederanwendenBericht, "trocken" | "sicherung"> = {
    protokoll: { vorhanden: false, eintraege: 0 },
    geloescht: { gesamt: 0, nachFach: {}, ueberSchluessel: 0 },
    nurSchluesselNichtGeloescht: 0,
    keinKind: 0,
    gesperrt: { personen: 0, neuAngelegt: 0, ohneKontoSchema: 0 },
    entsperrt: 0,
    markenGesetzt: 0,
    abmeldungen: [],
  };
  const protokoll = liesProtokoll(ordner);
  if (!protokoll) return bericht;
  bericht.protokoll = { vorhanden: true, eintraege: protokoll.eintraege.length };
  const spuren = spurenJeHash(protokoll);
  if (!spuren.size) return bericht;
  const salz = protokoll.salz;
  const konto = kontoSchemaDa(db);

  // Schlüssel der Fach-Personen: aus der Identitätszeile (wie das Protokoll sie schrieb) und aus der Fach-Zeile (Umgebungs-IServ)
  const identitaeten = new Map<string, string[]>();
  if (konto) {
    for (const i of db.prepare("SELECT fach, user_id, aussteller, sub, iserv_uuid FROM konto__identitaet").all() as { fach: string; user_id: string; aussteller: string; sub: string; iserv_uuid: string | null }[])
      identitaeten.set(`${i.fach}\u0000${i.user_id}`, schluesselVon({ aussteller: i.aussteller, sub: i.sub, uuid: i.iserv_uuid }));
  }
  const schluesselDer = (f: FachPerson): string[] => {
    const aus = new Set(identitaeten.get(`${f.fach}\u0000${f.id}`) ?? []);
    if (f.art === "umgebung") { if (f.uuid) aus.add(`u:${f.uuid}`); if (f.sub) aus.add(`s:iserv:${f.sub}`); }
    return [...aus];
  };

  const fachPersonen = liesFachPersonen(db).filter((f) => f.art !== "demo");
  const zuLoeschen: { f: FachPerson; art: "kind-geloescht" | "person-geloescht" }[] = [];
  /** je Fach-Person: Sperrereignis (jüngstes über alle ihre Hashes) und späteste Marke */
  const sperrWunsch = new Map<string, { f: FachPerson; sperre: { art: "gesperrt" | "entsperrt"; zeit: string } | null; marke: string | null }>();
  for (const f of fachPersonen) {
    const griff = spuren.get(protokollHash(salz, "griff", f.fach, f.id));
    const schl = schluesselDer(f).map((k) => spuren.get(protokollHash(salz, "schluessel", f.fach, k))).filter((s): s is HashSpur => !!s);
    const loeschArt = griff?.geloescht?.art ?? null;
    const nurSchluessel = !loeschArt && schl.some((s) => s.geloescht);
    if (loeschArt || (nurSchluessel && opt.auchSchluessel)) {
      // Art der Löschung gilt für die ganze Behandlung dieser Fach-Person (Schüler-Prüfung, Sperrmarken): bei einem Treffer nur über Schlüssel
      // zählt „person-geloescht“, sobald ein Schlüssel so gelöscht wurde (die Person war ganz weg), sonst „kind-geloescht“
      const arten = schl.map((s) => s.geloescht?.art).filter((a): a is "kind-geloescht" | "person-geloescht" => !!a);
      const art = loeschArt ?? (arten.includes("person-geloescht") ? "person-geloescht" : "kind-geloescht");
      if (art === "kind-geloescht" && f.rolle !== "student") { bericht.keinKind++; continue; }
      zuLoeschen.push({ f, art });
      if (!loeschArt) bericht.geloescht.ueberSchluessel++;
      continue;
    }
    if (nurSchluessel) bericht.nurSchluesselNichtGeloescht++;
    const alleSpuren = [...(griff ? [griff] : []), ...schl];
    const sperre = alleSpuren.map((s) => s.sperre).filter((s): s is { art: "gesperrt" | "entsperrt"; zeit: string } => !!s).sort((a, b) => (a.zeit < b.zeit ? 1 : a.zeit > b.zeit ? -1 : a.art === "gesperrt" ? -1 : 1))[0] ?? null;
    const marke = alleSpuren.map((s) => s.marke).filter((m): m is string => !!m).sort().at(-1) ?? null;
    if (sperre || marke) sperrWunsch.set(`${f.fach}\u0000${f.id}`, { f, sperre, marke });
  }

  inTransaktion(db, () => {
    // 1. Löschungen (Konto-Spuren zuerst, dann die Fach-Zeile; die Fremdschlüssel der Fach-Tabellen löschen mit)
    for (const { f, art } of zuLoeschen) {
      if (konto) loescheKontoSpuren(db, f.fach, f.id, { jetzt, ohneSperrmarken: art === "person-geloescht", handelnd: AUDIT_SYSTEM });
      const n = Number(db.prepare(`DELETE FROM "${f.fach}__users" WHERE id = ?`).run(f.id).changes);
      if (n) {
        bericht.geloescht.gesamt++;
        bericht.geloescht.nachFach[f.fach] = (bericht.geloescht.nachFach[f.fach] ?? 0) + 1;
      }
    }

    // 2. Sperren, Freigaben und Marken: je Konto-Person, über alle ihre Fach-Personen im Protokoll
    const nachPerson = new Map<string, { sperre: boolean; entsperre: boolean; marke: string | null }>();
    for (const w of sperrWunsch.values()) {
      if (!konto) { if (w.sperre?.art === "gesperrt") bericht.gesperrt.ohneKontoSchema++; continue; }
      let person = personDerFachPerson(db, w.f.fach, w.f.id);
      if (!person && w.sperre?.art === "gesperrt") {
        // eine gesperrte Fach-Person ohne Konto-Person: Person anlegen, damit die Sperre greift (die sichere Richtung)
        person = crypto.randomUUID();
        db.prepare("INSERT INTO konto__person (id, created_at, state) VALUES (?, ?, 'aktiv')").run(person, jetzt);
        db.prepare("INSERT INTO konto__zuordnung (fach, user_id, person_id, quelle, rolle, stand, created_at, created_by, claims_stand) VALUES (?, ?, ?, 'auto', ?, ?, ?, 'konten-wiederanwenden', NULL)").run(w.f.fach, w.f.id, person, w.f.rolle, jetzt, jetzt);
        bericht.gesperrt.neuAngelegt++;
      }
      if (!person) continue;
      const p = nachPerson.get(person) ?? nachPerson.set(person, { sperre: false, entsperre: false, marke: null }).get(person)!;
      if (w.sperre?.art === "gesperrt") p.sperre = true;
      if (w.sperre?.art === "entsperrt") p.entsperre = true;
      if (w.marke && (!p.marke || w.marke > p.marke)) p.marke = w.marke;
    }
    for (const [person, p] of nachPerson) {
      const zeile = db.prepare("SELECT state FROM konto__person WHERE id = ?").get(person) as { state: string };
      if (p.sperre) {
        if (zeile.state !== "gesperrt") {
          db.prepare("UPDATE konto__person SET state = 'gesperrt' WHERE id = ?").run(person);
          kontoAudit(db, "gesperrt", person, { zahl: 1, zeit: jetzt, von: AUDIT_SYSTEM });
          bericht.gesperrt.personen++;
        }
      } else if (p.entsperre && zeile.state === "gesperrt") {
        db.prepare("UPDATE konto__person SET state = 'aktiv' WHERE id = ?").run(person);
        kontoAudit(db, "entsperrt", person, { zahl: 1, zeit: jetzt, von: AUDIT_SYSTEM });
        bericht.entsperrt++;
      }
      if (p.marke) {
        const vorher = db.prepare("SELECT zeit FROM konto__abmeldung WHERE person_id = ?").get(person) as { zeit: string } | undefined;
        abmeldeMarke(db, person, p.marke);
        if (!vorher || vorher.zeit < p.marke) bericht.markenGesetzt++;
      }
    }
  });
  bericht.abmeldungen = konto ? wendeAbmeldungenAn(db, { jetzt }) : [];
  return bericht;
}

/** konten-wiederanwenden: Trockenlauf (Standard) oder Echtlauf (`ausfuehren`, nur im Stillstand) */
export async function kontenWiederanwenden(ordner: string, opt: WiederanwendenOptionen = {}): Promise<WiederanwendenBericht> {
  const datei = gesamtPfad(ordner);
  if (!existiert(datei)) throw new Error(`${datei} fehlt.`);
  const jetzt = opt.jetzt ?? new Date().toISOString();
  if (!opt.ausfuehren) {
    return mitOnlineKopie(
      datei,
      ordner,
      async (db) => {
        pruefeMarke(db, datei);
        db.exec("PRAGMA busy_timeout = 20000; PRAGMA foreign_keys = ON");
        return { trocken: true, ...lauf(db, ordner, opt, jetzt), sicherung: null };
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
      pruefePlatz(ordner, dateiGroesse(datei), "die Sicherung vor dem Wiederanwenden");
      sicherung = sicherungsName(ordner, "merici-vor-wiederanwenden");
      await sichereGesamt(datei, sicherung, { verbindung: db });
    }
    const b = lauf(db, ordner, opt, jetzt);
    checkpointBusy(db);
    return { trocken: false, ...b, sicherung };
  } finally {
    db.close();
  }
}
