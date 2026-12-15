// konten-verknuepfen (Plan einheitliche Anmeldung, 3.4, 4.1 bis 4.6, Paket 5a): legt das Konto-Schema an und baut aus den Fach-Tabellen
// konto__person, konto__zuordnung und konto__identitaet. Fach-Tabellen werden nie verändert, es entstehen nur konto__*-Zeilen.
//
// Zwei Wege, derselbe Code:
//   Trockenlauf (Standard): arbeitet auf einer Kopie der Gesamtdatei (Online-Sicherung, auch bei laufendem Container) und wirft sie danach
//     weg. Der Bericht ist verbindlich vor jedem Echtlauf (4.5): Zahl der Zweifelsfälle, Abweichungen bei account und Nachname.
//   Echtlauf (--ausfuehren): nur im Stillstand des ganzen Containers. Die Datei wird mit EXCLUSIVE gesperrt: Läuft noch irgendeine
//     Verbindung (ein Fach-Worker, ein anderes Werkzeug), scheitert das Öffnen mit „laeuft“, und nichts geschieht; die Sperre hält bis
//     zum Ende und verhindert, dass ein Neustart des Containers (restart-Policy) mitten im Lauf Fach-Worker auf die halbe Datei lässt.
//     Ablauf: Sperre, Checkpoint, Soll neu berechnen, Prüfung der Abweichungen, Fach-Hash vorher, Sicherung, EINE BEGIN-IMMEDIATE-
//     Transaktion (Schema, Personen, Nachweise, zweiter Durchgang, Gegenprüfen, Invarianten, Fach-Hash nachher; jede Abweichung nimmt
//     alles zurück), Checkpoint. Die Live-Datei wird nie beiseitegelegt oder ersetzt (4.3 Nr. 4).
//
// Verknüpft wird nur über Rang 1 (iserv_uuid), siehe konten-personen.ts. Wiederholbar: Fach-Personen mit Zuordnung bleiben, was sie sind.
// Ein zweiter Lauf legt nur an, was fehlt, und hält Sperrliste (abgelehnt, getrennt) und bestehende Personen ein.
// Eine Fach-Person mit iserv_uuid, aber ohne sub bekommt eine Zuordnung, jedoch keine Identitätszeile (die sub fehlt); die Zeile legt der
// nächste Login an. Der Fach-Hash „nachher“ wird auf der gesperrten Verbindung vor dem COMMIT berechnet; nach COMMIT und Checkpoint
// rechnet man ihn mit konten-pruefen (und dem Vergleich der Fach-Tabellen gegen die Sicherung) von außen nach.
// Ausgaben nur Zahlen, Fach-Hash nur als „gleich“.

import crypto from "node:crypto";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { inTransaktion, kontoSchemaDa } from "../konto/db.ts";
import { MERICI_ANWENDUNG } from "../fach-db/fach-database.ts";
import { KontoFehler } from "../konto/operationen.ts";
import { zielPerson } from "../konto/personen.ts";
import { hebeRueckwegMarkeAuf, kontoSchemaInTransaktion } from "../konto/schema.ts";
import { istGesperrtesPaar, legeVorschlagAn, type Grund, type VorschlagSeite } from "../konto/vorschlaege.ts";
import { existiert } from "./dateien.ts";
import { FAECHER } from "./faecher.ts";
import { gegenpruefung, type Gegenpruefung } from "./konten-gegenpruefung.ts";
import { hashVon, MIGRATION_VON, nachweisFach, nachweisGesamt } from "./konten-nachweis.ts";
import { faecherMitPersonen, istVerknuepfbar, liesFachPersonen, plane, zaehleAbweichungen, type Abweichungen, type FachPerson, type Gruppe, type Plan } from "./konten-personen.ts";
import { pruefeKonten, type Befund } from "./konten-pruefen.ts";
import { objekte, tabellenHash } from "./kopieren.ts";
import { dateiGroesse, mitOnlineKopie, pruefePlatz, sichereGesamt, sicherungsName } from "./sichern.ts";
import { GESAMT_DATEI } from "./zusammenfuehren.ts";

export const gesamtPfad = (ordner: string) => path.join(ordner, GESAMT_DATEI);

// ---------------------------------------------------------------------------------------------------------------------------------
// Zahlen, die zwischen Probelauf und Echtlauf verglichen werden

export interface PlanZahlen {
  /** Fach-Personen, die eine Konto-Person bekommen sollen */
  kandidaten: number;
  /** verknüpfbare Gruppen (mindestens zwei Fächer, kein Zweifel) nach Größe */
  gruppenNachGroesse: Record<string, number>;
  /** Fach-Personen darin (Soll-Wert, Gesamt und je Fach) */
  verknuepfbareFachPersonen: number;
  verknuepfbarJeFach: Record<string, number>;
  /** Zweifelsfälle: Paare, die als offener Vorschlag angelegt werden, nach Grund; und Gruppen mit mindestens zwei Fächern, die deswegen nicht verknüpft werden */
  zweifelsfaelle: number;
  zweifelNachGrund: Record<string, number>;
  komponentenAbgebrochen: number;
  /** Personen, die entstehen sollen (eine je verknüpfbarer Gruppe und je Einzelner, jedes Mitglied einer Zweifels-Gruppe einzeln) */
  personenSoll: number;
  ausgenommen: Plan["ausgenommen"];
  /** Abweichungen bei account und Nachname in den verknüpfbaren Gruppen (Freigabe nötig, wenn nicht 0) */
  abweichungen: Abweichungen;
  /** Paare mit gleicher sub, bei denen mindestens eine Seite keine iserv_uuid hat (Kandidaten für Rang 2, werden nicht verknüpft; haben beide Seiten eine verschiedene iserv_uuid, ist es ein Zweifelsfall unter zweifelsfaelle) */
  rang2Paare: number;
  /** Paare mit gleichem account und gleicher Rolle in verschiedenen Fächern ohne gemeinsame iserv_uuid (Rang 3, nur Hinweis) */
  rang3Paare: number;
}

export function planZahlen(plan: Plan): PlanZahlen {
  const nachGroesse: Record<string, number> = {};
  const jeFach: Record<string, number> = {};
  const nachGrund: Record<string, number> = {};
  let verknuepfbar = 0, abgebrochen = 0, personen = 0, kandidaten = 0;
  for (const g of plan.gruppen) {
    kandidaten += g.mitglieder.length;
    if (g.zweifel.length) {
      personen += g.mitglieder.length;
      if (g.mitglieder.length >= 2) abgebrochen++;
    } else {
      personen++;
      if (istVerknuepfbar(g)) {
        nachGroesse[String(g.mitglieder.length)] = (nachGroesse[String(g.mitglieder.length)] ?? 0) + 1;
        verknuepfbar += g.mitglieder.length;
        for (const m of g.mitglieder) jeFach[m.fach] = (jeFach[m.fach] ?? 0) + 1;
      }
    }
  }
  for (const p of plan.paare) nachGrund[p.grund] = (nachGrund[p.grund] ?? 0) + 1;
  return {
    kandidaten,
    gruppenNachGroesse: nachGroesse,
    verknuepfbareFachPersonen: verknuepfbar,
    verknuepfbarJeFach: jeFach,
    zweifelsfaelle: plan.paare.length,
    zweifelNachGrund: nachGrund,
    komponentenAbgebrochen: abgebrochen,
    personenSoll: personen,
    ausgenommen: plan.ausgenommen,
    abweichungen: zaehleAbweichungen(plan.gruppen.filter(istVerknuepfbar).map((g) => g.mitglieder)),
    rang2Paare: plan.rang2Paare,
    rang3Paare: plan.rang3Paare,
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Fach-Hash

export interface FachHash { tabellen: number; zeilen: number; sha256: string }

/** Zeilenzahl und SHA-256 über Struktur und Inhalt aller Fach-Tabellen (Präfix <fach>__), nicht der Konto-Tabellen */
export function fachHash(db: DatabaseSync): FachHash {
  const tabellen = objekte(db, "main")
    .filter((o) => o.type === "table" && FAECHER.some((f) => o.name.startsWith(`${f.fach}__`)))
    .sort((a, b) => (a.name < b.name ? -1 : 1));
  const h = crypto.createHash("sha256");
  let zeilen = 0;
  for (const t of tabellen) {
    const n = tabellenHash(db, "main", t.name);
    zeilen += n.zeilen;
    h.update(`${t.name}\u0000${t.sql ?? ""}\u0000${n.zeilen}\u0000${n.sha256}\u001e`);
  }
  return { tabellen: tabellen.length, zeilen, sha256: h.digest("hex") };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Schreiben

interface Zaehler {
  personen: number;
  zuordnungen: number;
  identitaeten: number;
  identitaetenUebersprungen: number;
  vorschlaege: number;
  schonZugeordnet: number;
  durchSperrliste: number;
  /** Fach-Personen, die wegen eines Zweifels beim Anhängen an eine bestehende Person eine eigene bekamen */
  beimAnhaengenAbgelehnt: number;
}

const schluesselAnzeige = (p: FachPerson): string => (p.uuid ? `u:${p.uuid}` : `s:iserv:${p.sub}`);
const schluesselListe = (p: FachPerson): string[] => [...(p.uuid ? [`u:${p.uuid}`] : []), ...(p.sub ? [`s:iserv:${p.sub}`] : [])];
const seite = (p: FachPerson): VorschlagSeite => ({ fach: p.fach, userId: p.id, schluessel: schluesselAnzeige(p) });

function schreibePlan(db: DatabaseSync, plan: Plan, jetzt: string): { zaehler: Zaehler; tripel: { fach: string; user_id: string; person_id: string }[] } {
  const z: Zaehler = { personen: 0, zuordnungen: 0, identitaeten: 0, identitaetenUebersprungen: 0, vorschlaege: 0, schonZugeordnet: 0, durchSperrliste: 0, beimAnhaengenAbgelehnt: 0 };
  const tripel: { fach: string; user_id: string; person_id: string }[] = [];

  const eine = <T>(sql: string, ...p: (string | number | null)[]) => db.prepare(sql).get(...p) as T | undefined;
  const person = (m: FachPerson): string | null => {
    const zu = eine<{ person_id: string }>("SELECT person_id FROM konto__zuordnung WHERE fach = ? AND user_id = ?", m.fach, m.id);
    if (zu) return zielPerson(db, zu.person_id);
    const id = eine<{ person_id: string }>("SELECT person_id FROM konto__identitaet WHERE fach = ? AND user_id = ?", m.fach, m.id);
    return id ? zielPerson(db, id.person_id) : null;
  };
  const neuePerson = (): string => {
    const id = crypto.randomUUID();
    db.prepare("INSERT INTO konto__person (id, created_at, state) VALUES (?, ?, 'aktiv')").run(id, jetzt);
    z.personen++;
    return id;
  };
  /** Zuordnung und Identität der Fach-Person unter `personId` anlegen, soweit sie fehlen */
  const haengeAn = (m: FachPerson, personId: string) => {
    if (!eine("SELECT 1 AS x FROM konto__zuordnung WHERE fach = ? AND user_id = ?", m.fach, m.id)) {
      // claims_stand bleibt NULL: Die Migration ist kein IServ-Login, ohne frische Anmeldung gibt es im Fach keine Konto-Sitzung (2.3 Nr. 2)
      db.prepare("INSERT INTO konto__zuordnung (fach, user_id, person_id, quelle, rolle, stand, created_at, created_by, claims_stand) VALUES (?, ?, ?, 'auto', ?, ?, ?, ?, NULL)").run(m.fach, m.id, personId, m.rolle, jetzt, jetzt, MIGRATION_VON);
      z.zuordnungen++;
      tripel.push({ fach: m.fach, user_id: m.id, person_id: personId });
    } else z.schonZugeordnet++;
    if (m.sub && !eine("SELECT 1 AS x FROM konto__identitaet WHERE fach = ? AND user_id = ?", m.fach, m.id)) {
      // eine Kennung, die schon einer anderen Fach-Person desselben Fachs gehört, bleibt ohne Identitätszeile (der nächste Login klärt es als Zweifelsfall)
      const belegt = eine("SELECT 1 AS x FROM konto__identitaet WHERE fach = ? AND ((aussteller = 'iserv' AND sub = ?) OR (? IS NOT NULL AND iserv_uuid = ?))", m.fach, m.sub, m.uuid, m.uuid);
      if (belegt) z.identitaetenUebersprungen++;
      else {
        db.prepare("INSERT INTO konto__identitaet (person_id, fach, user_id, aussteller, sub, iserv_uuid, updated_at) VALUES (?, ?, ?, 'iserv', ?, ?, ?)").run(personId, m.fach, m.id, m.sub, m.uuid, jetzt);
        z.identitaeten++;
      }
    }
  };
  const eigene = (m: FachPerson): string => {
    const schon = person(m);
    const id = schon ?? neuePerson();
    haengeAn(m, id);
    return id;
  };
  const vorschlag = (a: FachPerson, b: FachPerson, grund: Grund) => {
    // ein Paar auf der Sperrliste (abgelehnt, getrennt) wird nie wieder als Zweifelsfall aufgemacht
    if (istGesperrtesPaar(db, { fach: a.fach, schluessel: schluesselListe(a) }, { fach: b.fach, schluessel: schluesselListe(b) }, jetzt)) return;
    if (legeVorschlagAn(db, seite(a), seite(b), grund, jetzt)) z.vorschlaege++;
  };

  for (const g of plan.gruppen) {
    const m = g.mitglieder;
    if (m.length === 1 || g.zweifel.length) {
      for (const x of m) eigene(x);
      continue;
    }
    // verknüpfbar: erst die Sperrliste, dann bestehende Personen
    let gesperrt = false;
    for (let i = 0; i < m.length && !gesperrt; i++)
      for (let j = i + 1; j < m.length && !gesperrt; j++)
        gesperrt = istGesperrtesPaar(db, { fach: m[i].fach, schluessel: schluesselListe(m[i]) }, { fach: m[j].fach, schluessel: schluesselListe(m[j]) }, jetzt);
    if (gesperrt) {
      z.durchSperrliste++;
      for (const x of m) eigene(x);
      continue;
    }
    const vorhandene = [...new Set(m.map(person).filter((p): p is string => !!p))];
    if (vorhandene.length > 1) {
      // die Mitglieder hängen schon an verschiedenen Personen: nicht zusammenführen (das ist Sache der Verwaltung), nur melden
      for (const x of m) eigene(x);
      for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) if (person(m[i]) !== person(m[j])) vorschlag(m[i], m[j], "mehrere-personen");
      continue;
    }
    let ziel = vorhandene[0] ?? null;
    for (const x of m) {
      if (person(x)) { haengeAn(x, person(x)!); continue; }
      ziel ??= neuePerson();
      const imFach = eine<{ user_id: string }>("SELECT user_id FROM konto__zuordnung WHERE person_id = ? AND fach = ?", ziel, x.fach);
      const rolleAndere = eine<{ fach: string; user_id: string }>("SELECT fach, user_id FROM konto__zuordnung WHERE person_id = ? AND rolle <> ? LIMIT 1", ziel, x.rolle);
      const gegenueber = (fach: string, userId: string) => m.find((y) => y.fach === fach && y.id === userId);
      if (imFach || rolleAndere) {
        z.beimAnhaengenAbgelehnt++;
        eigene(x);
        const andere = imFach ? gegenueber(x.fach, imFach.user_id) : rolleAndere ? gegenueber(rolleAndere.fach, rolleAndere.user_id) : undefined;
        if (andere) vorschlag(x, andere, imFach ? "doppelt-im-fach" : "rolle");
        continue;
      }
      haengeAn(x, ziel);
    }
  }

  // Zweifelsfälle aus dem Plan
  for (const p of plan.paare) vorschlag(p.a, p.b, p.grund);
  return { zaehler: z, tripel };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Ablauf

export interface VerknuepfenOptionen {
  /** Echtlauf (nur im Stillstand); ohne: Trockenlauf auf einer Kopie */
  ausfuehren?: boolean;
  /** Echtlauf ohne vorherige Sicherung (nur für Tests und Kopien) */
  ohneSicherung?: boolean;
  /** Zahl der Abweichungen bei account und Nachname, die der Betreiber nach dem Trockenlauf bewusst freigibt */
  abweichungenFreigabe?: number;
  /** Zahlen eines früheren Trockenlaufs (aus dessen Bericht): weichen die jetzigen ab, bricht der Echtlauf ab */
  vergleichMit?: PlanZahlen | null;
  jetzt?: string;
  /** Wartezeit auf die Sperre im Echtlauf in Millisekunden (Standard 3000) */
  wartenMs?: number;
}

export interface VerknuepfenBericht {
  trocken: boolean;
  lauf: string;
  zeit: string;
  zahlen: PlanZahlen;
  /** Konto war vor dem Lauf leer (dann gelten Soll und Ist streng) */
  kontoVorherLeer: boolean;
  schemaNeuAngelegt: boolean;
  geschrieben: Zaehler;
  /** Nachweise je Fach und gesamt (4.6); tripelHash gilt nur innerhalb dieses Laufs */
  nachweis: { fach: string | null; sollPersonen: number | null; zuordnungen: number; verknuepft: number; vorschlaege: number; tripelHash: string }[];
  gegenpruefung: Gegenpruefung;
  warnungen: Befund[];
  fachTabellen: { tabellen: number; zeilen: number; vorherGleichNachher: boolean };
  /** Abweichungen (account, Nachname) offen: der Echtlauf braucht --abweichungen-freigeben mit mindestens dieser Zahl */
  freigabeNoetig: boolean;
  sicherung: string | null;
}

/** PRAGMA wal_checkpoint(TRUNCATE): true, wenn er nicht vollständig durchlief (Spalte busy) */
export const checkpointBusy = (db: DatabaseSync): boolean => Number((db.prepare("PRAGMA wal_checkpoint(TRUNCATE)").get() as { busy: number | bigint } | undefined)?.busy ?? 0) !== 0;

const zahlDa = (db: DatabaseSync, sql: string) => Number((db.prepare(sql).get() as { n: number | bigint }).n);

/** Gruppen, die der Plan wegen eines Widerspruchs der sub nicht verknüpft, die aber sonst verknüpfbar wären (die Gegenprüfung kennt diese Regel nicht) */
function nurKennungKonflikt(g: Gruppe) { return g.mitglieder.length >= 2 && g.zweifel.length > 0 && g.zweifel.every((x) => x === "kennung-konflikt"); }

async function fuehreAus(db: DatabaseSync, opt: VerknuepfenOptionen, probelauf: boolean, vorSchreiben: () => Promise<string | null>): Promise<VerknuepfenBericht> {
  const zeit = opt.jetzt ?? new Date().toISOString();
  const lauf = crypto.randomUUID();
  const personen = liesFachPersonen(db);
  const plan = plane(personen);
  const zahlen = planZahlen(plan);

  // Der Plan gegen das unabhängige Gegenprüfen (reines SQL über die rohen Tabellen): Kandidaten und Soll-Fach-Personen müssen gleich sein
  const gp = gegenpruefung(db);
  const erwartetGegen = plan.gruppen.filter((g) => istVerknuepfbar(g) || nurKennungKonflikt(g)).reduce((s, g) => s + g.mitglieder.length, 0);
  if (gp.kandidaten !== zahlen.kandidaten || gp.sollFachPersonen !== erwartetGegen)
    throw new KontoFehler("nachweis", "Plan und unabhängiges Gegenprüfen weichen ab (Zahl der Kandidaten oder der verknüpfbaren Fach-Personen): nichts geändert.");

  if (!probelauf) {
    const frei = opt.abweichungenFreigabe ?? 0;
    if (zahlen.abweichungen.personen > frei)
      throw new KontoFehler("abweichung", `${zahlen.abweichungen.personen} verknüpfte Gruppe(n) haben ungleiches account oder ungleichen Nachnamen: erst im Trockenlauf prüfen, dann mit --abweichungen-freigeben ${zahlen.abweichungen.personen} bewusst freigeben.`);
    if (opt.vergleichMit && JSON.stringify(opt.vergleichMit) !== JSON.stringify(zahlen))
      throw new KontoFehler("vergleich", "Die Zahlen weichen vom Trockenlauf ab (die Fach-Tabellen haben sich seitdem geändert): Trockenlauf wiederholen.");
  }

  const vorher = fachHash(db);
  const sicherung = await vorSchreiben();

  let bericht!: VerknuepfenBericht;
  inTransaktion(db, () => {
    const schemaNeu = !kontoSchemaDa(db);
    kontoSchemaInTransaktion(db);
    // Ein ausdrücklicher Echtlauf im Stillstand legt das Konto bewusst an: Die Sperre nach konten-zurueck (gegen das stille Neuanlegen beim Start)
    // fällt damit. Der Import danach führt die Personen zusammen und setzt das alte Salz ein (konten-import.ts, Reihenfolge der Zuordnung).
    hebeRueckwegMarkeAuf(db);
    const vorherLeer = zahlDa(db, "SELECT count(*) AS n FROM konto__zuordnung") === 0 && zahlDa(db, "SELECT count(*) AS n FROM konto__person") === 0;

    // Soll und Ist gelten streng nur auf leerem Konto ohne Sperrliste (sonst ist nicht alles verknüpfbar, was der Plan verknüpfbar nennt)
    const streng = vorherLeer && zahlDa(db, "SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE status IN ('abgelehnt', 'getrennt')") === 0;

    const { zaehler, tripel } = schreibePlan(db, plan, zeit);

    // zweiter Durchgang: aus den Konto-Tabellen neu berechnen und mit dem vergleichen, was geschrieben wurde
    const nachweis: VerknuepfenBericht["nachweis"] = [];
    for (const fach of faecherMitPersonen(db)) {
      const n = nachweisFach(db, fach, zeit);
      const eigene = tripel.filter((t) => t.fach === fach);
      if (n.zuordnungen !== eigene.length || n.tripelHash !== hashVon(eigene)) throw new KontoFehler("nachweis", "Zweiter Durchgang: die Zuordnungen in der Datei stimmen nicht mit den geschriebenen überein. Alles zurückgenommen.");
      const soll = streng ? (zahlen.verknuepfbarJeFach[fach] ?? 0) : null;
      if (soll !== null && n.verknuepft !== soll) throw new KontoFehler("nachweis", `Soll und Ist der verknüpften Fach-Personen stimmen in einem Fach nicht überein (Soll ${soll}, Ist ${n.verknuepft}). Alles zurückgenommen.`);
      nachweis.push({ fach, sollPersonen: soll, zuordnungen: n.zuordnungen, verknuepft: n.verknuepft, vorschlaege: n.vorschlaege, tripelHash: n.tripelHash });
    }
    const gesamt = nachweisGesamt(db, zeit);
    if (gesamt.zuordnungen !== tripel.length || gesamt.tripelHash !== hashVon(tripel)) throw new KontoFehler("nachweis", "Zweiter Durchgang: die Gesamtzahl der Zuordnungen stimmt nicht. Alles zurückgenommen.");
    if (streng && gesamt.personen !== zahlen.personenSoll) throw new KontoFehler("nachweis", `Soll und Ist der Personen stimmen nicht überein (Soll ${zahlen.personenSoll}, Ist ${gesamt.personen}). Alles zurückgenommen.`);
    nachweis.push({ fach: null, sollPersonen: streng ? zahlen.personenSoll : null, zuordnungen: gesamt.zuordnungen, verknuepft: gesamt.verknuepftePersonen, vorschlaege: gesamt.vorschlaege, tripelHash: gesamt.tripelHash });
    for (const n of nachweis)
      db.prepare("INSERT INTO konto__migration (zeit, lauf, fach, probelauf, soll_personen, zuordnungen, verknuepft, vorschlaege, tripel_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .run(zeit, lauf, n.fach, probelauf ? 1 : 0, n.sollPersonen, n.zuordnungen, n.verknuepft, n.vorschlaege, n.tripelHash);

    // Gegenprüfen nach dem Schreiben: auf leerem Konto muss jede verknüpfbare Gruppe an genau einer Person hängen
    const nach = gegenpruefung(db);
    if (streng) {
      const widerspruch = plan.gruppen.filter(nurKennungKonflikt).length;
      const erwartetVerknuepft = plan.gruppen.filter(istVerknuepfbar).length;
      if (nach.verknuepft !== erwartetVerknuepft || nach.getrennt !== widerspruch || nach.teilweise !== 0 || nach.ohneZuordnung !== 0)
        throw new KontoFehler("nachweis", "Unabhängiges Gegenprüfen: die Gruppen gleicher iserv_uuid hängen nicht so zusammen, wie der Plan es sagt. Alles zurückgenommen.");
    }
    const pruefung = pruefeKonten(db);
    if (!pruefung.ok) throw new KontoFehler("nachweis", `Prüfung der Invarianten rot (${pruefung.fehler.map((f) => `${f.code}: ${f.anzahl}`).join(", ")}). Alles zurückgenommen.`);

    // Fach-Tabellen vor und nach: byte-gleich (im Stillstand ist das ein Beweis, auf der Kopie ebenfalls)
    const nachher = fachHash(db);
    if (nachher.sha256 !== vorher.sha256 || nachher.zeilen !== vorher.zeilen) throw new KontoFehler("nachweis", "Die Fach-Tabellen haben sich während des Laufs verändert. Alles zurückgenommen.");

    bericht = {
      trocken: probelauf,
      lauf,
      zeit,
      zahlen,
      kontoVorherLeer: vorherLeer,
      schemaNeuAngelegt: schemaNeu,
      geschrieben: zaehler,
      nachweis,
      gegenpruefung: nach,
      warnungen: pruefung.warnungen,
      fachTabellen: { tabellen: nachher.tabellen, zeilen: nachher.zeilen, vorherGleichNachher: true },
      freigabeNoetig: zahlen.abweichungen.personen > 0,
      sicherung,
    };
  });
  return bericht;
}

export function pruefeMarke(db: DatabaseSync, datei: string) {
  const marke = (db.prepare("PRAGMA application_id").get() as { application_id: number }).application_id;
  if (marke !== MERICI_ANWENDUNG) throw new Error(`${datei} ist keine Merici-Gesamtdatei (Marke fehlt): nichts geändert.`);
}

/**
 * Öffnet die Gesamtdatei mit EXCLUSIVE-Sperre. Hat irgendeine andere Verbindung die Datei offen (Container läuft), wirft das
 * KontoFehler „laeuft“ und nichts wird geändert. Die Sperre hält, bis die Verbindung geschlossen wird.
 */
export function oeffneImStillstand(datei: string, wartenMs = 3000): DatabaseSync {
  const db = new DatabaseSync(datei);
  try {
    db.exec(`PRAGMA busy_timeout = ${Math.max(0, Math.floor(wartenMs))}`);
    db.exec("PRAGMA locking_mode = EXCLUSIVE");
    db.prepare("SELECT count(*) AS n FROM sqlite_master").get();
    return db;
  } catch (e) {
    db.close();
    if (/locked|busy/i.test((e as Error).message)) throw new KontoFehler("laeuft", "Die Gesamtdatei ist noch in Gebrauch (der Container oder ein anderes Werkzeug hat sie offen). Der Echtlauf braucht den Stillstand aller Fächer: Container stoppen, dann erneut. Nichts geändert.");
    throw e;
  }
}

/** Trockenlauf: dieselbe Rechnung auf einer Online-Kopie der Gesamtdatei, danach gelöscht. Die Datei im Datenordner bleibt unberührt. */
async function trockenlauf(ordner: string, opt: VerknuepfenOptionen): Promise<VerknuepfenBericht> {
  const datei = gesamtPfad(ordner);
  return mitOnlineKopie(
    datei,
    ordner,
    async (db) => {
      pruefeMarke(db, datei);
      db.exec("PRAGMA busy_timeout = 20000; PRAGMA foreign_keys = ON");
      return fuehreAus(db, opt, true, async () => null);
    },
    { schreibbar: true },
  );
}

async function echtlauf(ordner: string, opt: VerknuepfenOptionen): Promise<VerknuepfenBericht> {
  const datei = gesamtPfad(ordner);
  const db = oeffneImStillstand(datei, opt.wartenMs);
  try {
    pruefeMarke(db, datei);
    db.exec("PRAGMA foreign_keys = ON");
    // Checkpoint: der Inhalt des -wal geht in die Hauptdatei, bevor gesichert wird. Unvollständig (busy) darf er hier nicht sein:
    // Sicherung und Fach-Hash gehen vom Stand der Datei aus.
    if (checkpointBusy(db)) throw new KontoFehler("laeuft", "Der Checkpoint vor dem Lauf konnte nicht vollständig ausgeführt werden (die Datei ist noch in Gebrauch). Nichts geändert.");
    const b = await fuehreAus(db, opt, false, async () => {
      if (opt.ohneSicherung) return null;
      pruefePlatz(ordner, dateiGroesse(datei), "die Sicherung vor dem Echtlauf");
      const ziel = sicherungsName(ordner, "merici-vor-verknuepfen");
      await sichereGesamt(datei, ziel, { verbindung: db });
      return ziel;
    });
    // Nach dem COMMIT ist alles geschrieben; bleibt der Checkpoint unvollständig, steht es im -wal (sicher, aber der Bericht sagt es)
    if (checkpointBusy(db)) b.warnungen.push({ code: "checkpoint-unvollstaendig", anzahl: 1, text: "Der Checkpoint nach dem Lauf war nicht vollständig: Der Stand liegt noch im -wal. Vor einem Kopieren der Datei den Befehl checkpoint ausführen." });
    return b;
  } finally {
    db.close();
  }
}

/** konten-verknuepfen: Trockenlauf (Standard) oder Echtlauf (`ausfuehren`, nur im Stillstand) */
export async function kontenVerknuepfen(ordner: string, opt: VerknuepfenOptionen = {}): Promise<VerknuepfenBericht> {
  const datei = gesamtPfad(ordner);
  if (!existiert(datei)) throw new Error(`${datei} fehlt.`);
  return opt.ausfuehren ? echtlauf(ordner, opt) : trockenlauf(ordner, opt);
}
