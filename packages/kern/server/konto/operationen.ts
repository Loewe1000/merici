// Betreiber-Operationen auf dem Konto (Plan einheitliche Anmeldung, 2.9, 3.4, 3.6): Trennen, Zusammenführen, Sperren, Entsperren.
// Jede läuft in EINER BEGIN-IMMEDIATE-Transaktion über eine rohe Verbindung (das Werkzeug öffnet die Gesamtdatei mit busy_timeout, die
// Fach-Worker laufen weiter), bricht bei jeder Verletzung einer Regel ohne Änderung ab (KontoFehler mit festem Code) und schreibt genau
// einen Audit-Eintrag je Ereignis (nur person_id, Fachname, Zahl). Fach-Tabellen fasst nichts hier an; die Wirkung einer Sperre auf
// Fach-Sitzungen und MCP-Schlüssel hat merge/abmeldungen.ts.
//
// Der Parameter vorCommit läuft innerhalb der Transaktion vor COMMIT (Löschprotokoll: Wirft er, gilt nichts, die Datenbank bleibt
// unverändert; scheitert erst COMMIT, steht höchstens ein überzähliger Schutzeintrag im Protokoll, nie ein fehlender).
// Ohne Laufzeit-Import von @app: nur node:crypto und die Konto-Module.

import crypto from "node:crypto";
import { kontoAudit } from "./audit.ts";
import { alle, eine, inTransaktion, schreibe, type KontoRoh } from "./db.ts";
import { zielPerson } from "./personen.ts";
import { hatLehrkraftZuordnung, zieheAlleKontoCodesZurueck } from "./codes.ts";
import { erstbefuellungNachZusammenfuehren, vereinigeTouren } from "./person-einstellung.ts";
import { istGesperrtesPaar, schluesselVon, sperrmarkeSetzen } from "./vorschlaege.ts";
import { MAX_KONTO_ABOS } from "./push-konto.ts";
import { mcpSchluesselUmhaengen, widerrufeAlleMcpSchluessel } from "./mcp-schluessel.ts";

export type KontoFehlerCode =
  | "unbekannt"
  | "gleiche-person"
  | "einzeln"
  | "kollision"
  | "rollen"
  | "uuid"
  | "sub"
  | "sperrliste"
  | "kinderrechte"
  /** manuelles Verknüpfen: eine Demo-Person lässt sich nie verknüpfen */
  | "demo"
  /** manuelles Verknüpfen: die IServ-Kennung der Fach-Person gehört im Konto schon einer Person (Zweifelsfall, nicht von Hand überspielen) */
  | "kennung"
  /** Löschen über alle Fächer: eine Fach-Person ist Lehrkraft (ihre Klassen gingen mit), ohne ausdrückliche Zustimmung */
  | "lehrkraft"
  /** Löschen über alle Fächer: die Tabellen eines Fachs der Person fehlen in der Datei */
  | "fach-fehlt"
  /** konten-verknuepfen: Die Gesamtdatei ist noch in Gebrauch (Container läuft), der Echtlauf braucht den Stillstand */
  | "laeuft"
  /** konten-verknuepfen: account oder Nachname weichen bei verknüpften Personen ab und die Zahl ist nicht ausdrücklich freigegeben */
  | "abweichung"
  /** konten-verknuepfen: Zahlen weichen vom Probelauf ab (--vergleiche-mit) */
  | "vergleich"
  /** konten-verknuepfen: ein Nachweis (Soll und Ist, Hash, Invarianten, Fach-Tabellen vor und nach) stimmt nicht; alles zurückgenommen */
  | "nachweis"
  /** konten-export, -import, -zurueck: Passphrase zu kurz, falsch, oder die Datei ist beschädigt oder verändert */
  | "passphrase"
  /** konten-export, -import, -zurueck: die Exportdatei ist unlesbar, von einer unbekannten Fassung oder passt nicht zum Konto */
  | "export"
  /** konten-zurueck: die Entscheidungen haben sich seit dem Export geändert (Verknüpfen, Trennen, Sperren): nichts entfernt */
  | "export-alt"
  /** konten-import: das Salz der Sperrmarken im Konto lässt sich nicht durch das der Exportdatei ersetzen (Marken ohne Klartext liegen schon vor) */
  | "salz"
  /** konten-import: eine Sperrlisten-Zeile der Exportdatei widerspricht einer bestehenden Verknüpfung, ohne ausdrückliche Zustimmung */
  | "widerspruch"
  /** konten-zurueck: KONTO_SCHICHT ist in der Umgebung des Werkzeugs an (der nächste Start legte sonst das Schema leer neu an) */
  | "schicht-an";

/** Eine Regel verbietet die Operation; es wurde nichts geändert. Der Code ist für Tests und Berichte fest. */
export class KontoFehler extends Error {
  constructor(readonly code: KontoFehlerCode, text: string) {
    super(text);
    this.name = "KontoFehler";
  }
}

/** Eine Fach-Person mit ihren Identitätsschlüsseln (für das Löschprotokoll und die Wirkung auf Fach-Tabellen) */
export interface FachPersonSicht {
  fach: string;
  userId: string;
  rolle: string;
  schluessel: string[];
}

export type VorCommit<T> = (ergebnis: T) => void;
/**
 * `von` steht an Vorschlägen und Sperrmarken (auch Namen wie „werkzeug“ oder „fach-admin“), `handelnd` im Protokoll: die Konto-Person, die den Vorgang auslöst
 * (bei Zweitbestätigung: bestätigt), oder AUDIT_SYSTEM. Ohne Angabe bleibt die handelnde Person dort leer.
 */
interface Basis<T> { jetzt?: string; vorCommit?: VorCommit<T>; von?: string; handelnd?: string | null }

interface PersonRow { id: string; created_at: string; merged_into: string | null; state: "aktiv" | "gesperrt" }
interface ZuordnungRow { fach: string; user_id: string; person_id: string; rolle: string }
interface IdentRow { person_id: string; fach: string; user_id: string; aussteller: string; sub: string; iserv_uuid: string | null }

const person = (roh: KontoRoh, id: string): PersonRow | undefined => eine<PersonRow>(roh, "SELECT * FROM konto__person WHERE id = ?", id);

/** Die Zielperson zu einer Angabe; Fehler „unbekannt“, wenn es sie nicht gibt */
function gibPerson(roh: KontoRoh, id: string): PersonRow {
  if (!person(roh, id)) throw new KontoFehler("unbekannt", "Diese Person gibt es nicht.");
  return person(roh, zielPerson(roh, id))!;
}

/** Fach-Personen einer Person mit ihren Schlüsseln */
export function fachPersonenVon(roh: KontoRoh, personId: string): FachPersonSicht[] {
  return alle<ZuordnungRow>(roh, "SELECT fach, user_id, person_id, rolle FROM konto__zuordnung WHERE person_id = ? ORDER BY fach", personId).map((z) => {
    const i = eine<IdentRow>(roh, "SELECT * FROM konto__identitaet WHERE fach = ? AND user_id = ?", z.fach, z.user_id);
    return { fach: z.fach, userId: z.user_id, rolle: z.rolle, schluessel: i ? schluesselVon({ aussteller: i.aussteller, sub: i.sub, uuid: i.iserv_uuid }) : [] };
  });
}

/**
 * Wählt eine Person aus einer Angabe: „<fach>:<users.id>“ (die Fach-Person, wie die Verwaltung sie kennt) oder die Konto-Personen-ID.
 * Folgt merged_into. Wirft KontoFehler „unbekannt“.
 */
export function waehlePerson(roh: KontoRoh, angabe: string): string {
  const k = angabe.indexOf(":");
  if (k > 0) {
    const z = eine<{ person_id: string }>(roh, "SELECT person_id FROM konto__zuordnung WHERE fach = ? AND user_id = ?", angabe.slice(0, k), angabe.slice(k + 1));
    if (!z) throw new KontoFehler("unbekannt", "Zu dieser Fach-Person gibt es keine Konto-Person.");
    return zielPerson(roh, z.person_id);
  }
  return gibPerson(roh, angabe).id;
}

/** Abmelde-Marke einer Person setzen (Upsert, die spätere Zeit gilt); auch das Abmelden im Fach (konto/sitzung.ts) schreibt sie so */
export const abmeldeMarke = (roh: KontoRoh, personId: string, jetzt: string) =>
  schreibe(roh, "INSERT INTO konto__abmeldung (person_id, zeit) VALUES (?, ?) ON CONFLICT(person_id) DO UPDATE SET zeit = excluded.zeit WHERE excluded.zeit > konto__abmeldung.zeit", personId, jetzt);
const marke = abmeldeMarke;

// ---------------------------------------------------------------------------------------------------------------------------------
// Trennen

export interface TrennenErgebnis {
  /** Person, bei der die übrigen Fach-Personen bleiben */
  person: string;
  /** neue Person der abgetrennten Fach-Person */
  neuePerson: string;
  abgetrennt: FachPersonSicht;
  verbleibend: FachPersonSicht[];
  /** neu eingetragene Sperrmarken (Paare von Schlüsseln, status „getrennt“) */
  sperrmarken: number;
  /** Fach-Personen beider Seiten (für das Protokoll der Abmelde-Marke) */
  betroffen: FachPersonSicht[];
}

/**
 * Trennt eine Fach-Person von ihrer Konto-Person (3.6): Sie bekommt eine eigene neue Person samt ihrer Identitätszeile. Ihre Schlüssel
 * und die der übrigen Fach-Personen kommen als „getrennt“ auf die Sperrliste, der Login verknüpft sie nie wieder. Beide Personen bekommen
 * die Abmelde-Marke, und die Konto-Sitzungen der alten Person werden gelöscht: Eine Sitzung, die ausgestellt wurde, als beide Fach-Personen
 * als eine galten, soll nicht weiter in beide Fächer führen (sonst bliebe genau der Zugriff, den das Trennen beenden soll). Die Fach-Sitzungen
 * im Fach selbst gelten bis zur Marke weiter und enden mit ihr beim nächsten Laden. Auch alle Anmeldecodes beider Seiten werden zurückgezogen
 * (für alle Fächer und alte je Fach): Die Karte des einen Kindes öffnete sonst danach das Konto des anderen. Sonst bleiben Fach-Tabellen unberührt.
 */
export function trennen(roh: KontoRoh, ziel: { fach: string; userId: string }, opt: Basis<TrennenErgebnis> = {}): TrennenErgebnis {
  const jetzt = opt.jetzt ?? new Date().toISOString();
  return inTransaktion(roh, () => {
    const z = eine<ZuordnungRow>(roh, "SELECT fach, user_id, person_id, rolle FROM konto__zuordnung WHERE fach = ? AND user_id = ?", ziel.fach, ziel.userId);
    if (!z) throw new KontoFehler("unbekannt", "Zu dieser Fach-Person gibt es keine Konto-Person.");
    const alt = zielPerson(roh, z.person_id);
    const alle_ = fachPersonenVon(roh, alt);
    if (alle_.length < 2) throw new KontoFehler("einzeln", "Die Person hat nur diese eine Fach-Person: Es gibt nichts zu trennen.");
    const abgetrennt = alle_.find((f) => f.fach === ziel.fach && f.userId === ziel.userId)!;
    const verbleibend = alle_.filter((f) => f !== abgetrennt);
    const altRow = person(roh, alt)!;

    // vor dem Umhängen, solange beide Seiten an dieser Person hängen: So sind auch die alten Codes je Fach beider Fach-Personen erfasst
    zieheAlleKontoCodesZurueck(roh, alt, { jetzt, audit: true, handelnd: opt.handelnd });

    // neue Person erbt den Zustand (eine gesperrte Person wird durch Trennen nicht frei)
    const neu = crypto.randomUUID();
    schreibe(roh, "INSERT INTO konto__person (id, created_at, state) VALUES (?, ?, ?)", neu, jetzt, altRow.state);
    schreibe(roh, "UPDATE konto__zuordnung SET person_id = ? WHERE fach = ? AND user_id = ?", neu, ziel.fach, ziel.userId);
    schreibe(roh, "UPDATE konto__identitaet SET person_id = ? WHERE fach = ? AND user_id = ?", neu, ziel.fach, ziel.userId);

    // Sperrliste: jeder Schlüssel der abgetrennten Fach-Person gegen jeden Schlüssel jeder verbleibenden; offene oder bestätigte
    // Vorschläge zwischen ihnen werden zu „getrennt“ (kein zweiter, widersprüchlicher Eintrag)
    let marken = 0;
    for (const v of verbleibend) {
      schreibe(
        roh,
        `UPDATE konto__verknuepfung_vorschlag SET status = 'getrennt', entschieden_von = ?, entschieden_am = ?
          WHERE status IN ('offen', 'bestaetigt') AND ((fach_a = ? AND user_a = ? AND fach_b = ? AND user_b = ?) OR (fach_a = ? AND user_a = ? AND fach_b = ? AND user_b = ?))`,
        opt.von ?? "werkzeug", jetzt, ziel.fach, ziel.userId, v.fach, v.userId, v.fach, v.userId, ziel.fach, ziel.userId,
      );
      for (const ka of abgetrennt.schluessel) {
        for (const kv of v.schluessel) {
          if (istGesperrtesPaar(roh, { fach: ziel.fach, schluessel: [ka] }, { fach: v.fach, schluessel: [kv] }, jetzt)) continue;
          sperrmarkeSetzen(roh, { fach: ziel.fach, schluessel: ka, userId: ziel.userId }, { fach: v.fach, schluessel: kv, userId: v.userId }, "getrennt", { von: opt.von ?? "werkzeug", jetzt, grund: "getrennt" });
          marken++;
        }
      }
    }

    schreibe(roh, "DELETE FROM konto__sitzung WHERE person_id = ?", alt);
    // MCP-Schlüssel für alle Fächer (Paket 17.6): Sie galten für beide Personen, welche sie angelegt hat, ist offen. Also alle widerrufen.
    widerrufeAlleMcpSchluessel(roh, alt, jetzt);
    marke(roh, alt, jetzt);
    marke(roh, neu, jetzt);
    kontoAudit(roh, "getrennt", alt, { fach: ziel.fach, zahl: 1, zeit: jetzt, von: opt.handelnd });

    const ergebnis: TrennenErgebnis = { person: alt, neuePerson: neu, abgetrennt, verbleibend, sperrmarken: marken, betroffen: alle_ };
    opt.vorCommit?.(ergebnis);
    return ergebnis;
  });
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Zusammenführen

export interface ZusammenfuehrenOptionen extends Basis<ZusammenfuehrenErgebnis> {
  /** Zusammenführen über Rollen hinweg (Lehrkraft und Schüler:in): nur mit zweiter Bestätigung, eigener Audit-Eintrag */
  rollenAusnahme?: boolean;
  /** Einzelkind-Rechte, die auf die Zielperson übergehen, ausdrücklich bestätigt (sie umfassen dann deren Fächer) */
  kinderRechteBestaetigt?: boolean;
  /** Ein Paar steht auf der Sperrliste (abgelehnt, getrennt): nur auf ausdrückliche Anweisung zusammenführen */
  trotzSperrliste?: boolean;
}

export interface ZusammenfuehrenErgebnis {
  ziel: string;
  aufgegeben: string;
  zuordnungen: number;
  sitzungen: number;
  /** Einzelkind-Rechte (beantragt oder aktiv) beider Personen als Kind (die der Zielperson umfassen danach auch die angehängten Fächer) */
  kinderRechte: number;
  rollenAusnahme: boolean;
  /** Die Zielperson ist durch die Zusammenführung gesperrt geworden (der härteste Zustand gewinnt) */
  neuGesperrt: boolean;
  /** Fach-Personen der Zielperson nach der Zusammenführung */
  betroffen: FachPersonSicht[];
}

const uuids = (f: FachPersonSicht[]) => new Set(f.flatMap((p) => p.schluessel.filter((k) => k.startsWith("u:"))));
const subs = (f: FachPersonSicht[]) => new Set(f.flatMap((p) => p.schluessel.filter((k) => k.startsWith("s:"))));

/** Alles, was eine Zusammenführung zweier Personen betrifft, ohne etwas zu ändern (Grundlage von zusammenfuehren und der Vorprüfung) */
interface Befunde {
  ziel: PersonRow;
  weg: PersonRow;
  fz: FachPersonSicht[];
  fw: FachPersonSicht[];
  /** Fach, in dem beide schon eine Fach-Person haben */
  doppelt: string | null;
  rollenVerschieden: boolean;
  uuidKonflikt: boolean;
  subKonflikt: boolean;
  gesperrtePaare: [FachPersonSicht, FachPersonSicht][];
  /** Einzelkind-Rechte (beantragt oder aktiv) beider Personen als Kind (die der Zielperson umfassen danach auch die angehängten Fächer) */
  kinderRechte: number;
}

function befundeZusammenfuehren(roh: KontoRoh, idA: string, idB: string, jetzt: string): Befunde {
  const a = gibPerson(roh, idA);
  const b = gibPerson(roh, idB);
  if (a.id === b.id) throw new KontoFehler("gleiche-person", "Beide Angaben meinen dieselbe Person.");
  const [ziel, weg] = a.created_at < b.created_at || (a.created_at === b.created_at && a.id < b.id) ? [a, b] : [b, a];
  const fz = fachPersonenVon(roh, ziel.id);
  const fw = fachPersonenVon(roh, weg.id);
  const doppelt = fw.find((w) => fz.some((z) => z.fach === w.fach))?.fach ?? null;
  const rollen = new Set([...fz, ...fw].map((f) => f.rolle));
  const uz = uuids(fz), uw = uuids(fw);
  const uuidKonflikt = [...uz].some((x) => [...uw].some((y) => x !== y));
  const gemeinsameUuid = [...uz].some((x) => uw.has(x));
  const sz = subs(fz), sw = subs(fw);
  const subKonflikt = !gemeinsameUuid && [...sz].some((x) => sw.has(x));
  // Sperrliste: ein Paar (Fach-Person der einen, Fach-Person der anderen) mit Status abgelehnt oder getrennt
  const gesperrtePaare: [FachPersonSicht, FachPersonSicht][] = [];
  for (const x of fz) for (const y of fw) {
    const perHash = istGesperrtesPaar(roh, { fach: x.fach, schluessel: x.schluessel }, { fach: y.fach, schluessel: y.schluessel }, jetzt);
    // Zeilen ohne Schlüssel (kein Hash) tragen nur den Griff
    const perGriff = !!eine(
      roh,
      `SELECT 1 AS n FROM konto__verknuepfung_vorschlag WHERE status IN ('abgelehnt', 'getrennt') AND (verfaellt_am IS NULL OR verfaellt_am > ?)
         AND ((fach_a = ? AND user_a = ? AND fach_b = ? AND user_b = ?) OR (fach_a = ? AND user_a = ? AND fach_b = ? AND user_b = ?))`,
      jetzt, x.fach, x.userId, y.fach, y.userId, y.fach, y.userId, x.fach, x.userId,
    );
    if (perHash || perGriff) gesperrtePaare.push([x, y]);
  }
  // Einzelkind-Rechte BEIDER Seiten: Das Recht der aufgegebenen Person wird auf die Zielperson ausgedehnt, und das Recht der Zielperson
  // erfasst durch das Zusammenführen die neu angehängten Fächer. Welche Person Ziel wird, entscheidet nur das Alter (created_at, sonst id).
  const kinderRechte = eine<{ n: number }>(roh, "SELECT count(*) AS n FROM konto__klassenlehrkraft_kind WHERE kind_person_id IN (?, ?) AND status IN ('beantragt', 'aktiv')", weg.id, ziel.id)!.n;
  return { ziel, weg, fz, fw, doppelt, rollenVerschieden: rollen.size > 1, uuidKonflikt, subKonflikt, gesperrtePaare, kinderRechte };
}

/** Was eine Zusammenführung bedeuten würde: Hindernisse ohne Ausnahme und die Punkte, die eine ausdrückliche Bestätigung brauchen */
export interface ZusammenfuehrenVorpruefung {
  /** harte Hindernisse (kein „trotzdem“): Code und Meldung wie beim Zusammenführen, in der Reihenfolge der Prüfung der ersten Regel */
  hindernis: { code: KontoFehlerCode; text: string } | null;
  rollenVerschieden: boolean;
  /** mindestens eine der beiden Personen hat eine Lehrkraft-Fach-Person */
  lehrkraft: boolean;
  /** Paare auf der Sperrliste (abgelehnt oder getrennt) */
  sperrlistePaare: number;
  einzelkindRechte: number;
}

/**
 * Vorprüfung ohne Wirkung: dieselben Regeln wie zusammenfuehren, aber alle Befunde auf einmal. Schreibt nichts (nicht einmal einen
 * Audit-Eintrag); wirft nur bei unbekannten Personen und bei „gleiche-person“.
 */
export function pruefeZusammenfuehren(roh: KontoRoh, idA: string, idB: string, opt: { jetzt?: string } = {}): ZusammenfuehrenVorpruefung {
  const f = befundeZusammenfuehren(roh, idA, idB, opt.jetzt ?? new Date().toISOString());
  const hindernis: ZusammenfuehrenVorpruefung["hindernis"] =
    f.doppelt ? { code: "kollision", text: `Beide Personen haben schon eine Fach-Person im Fach ${f.doppelt}.` }
    : f.uuidKonflikt ? { code: "uuid", text: "Die beiden Personen tragen verschiedene iserv_uuid." }
    : f.subKonflikt ? { code: "sub", text: "Dieselbe Kennung (sub) kommt in beiden Personen vor, ohne gleiche iserv_uuid." }
    : null;
  return {
    hindernis,
    rollenVerschieden: f.rollenVerschieden,
    lehrkraft: [...f.fz, ...f.fw].some((p) => p.rolle === "teacher"),
    sperrlistePaare: f.gesperrtePaare.length,
    einzelkindRechte: f.kinderRechte,
  };
}

/**
 * Führt zwei Konto-Personen zusammen (2.9). Zielperson ist die ältere (created_at), die andere bekommt merged_into. Zuordnungen,
 * Identitäten, Konto-Sitzungen, Rechte und Klassenlehrkraft-Zeilen gehen auf die Zielperson über. Die Zielperson erbt „gesperrt“ und den
 * späteren Zeitpunkt der Abmelde-Marke. Abbruch ohne Änderung bei: gleicher Person, doppeltem Fach (UNIQUE person_id, fach),
 * verschiedenen Rollen (außer rollenAusnahme), zwei verschiedenen iserv_uuid, derselben sub in beiden Personen (außer bei gleicher
 * iserv_uuid: dann ist es eine Dublette), einem Paar auf der Sperrliste (außer trotzSperrliste) und Einzelkind-Rechten ohne Bestätigung.
 */
export function zusammenfuehren(roh: KontoRoh, idA: string, idB: string, opt: ZusammenfuehrenOptionen = {}): ZusammenfuehrenErgebnis {
  return inTransaktion(roh, () => zusammenfuehrenInTransaktion(roh, idA, idB, opt));
}

/**
 * Der Kern von zusammenfuehren für Aufrufer, die schon eine Transaktion halten (konten-import führt mehrere Personen in EINER zusammen).
 * Alle Prüfungen (KontoFehler) laufen vor der ersten Änderung: Wirft die Funktion, ist nichts geändert und die Transaktion des Aufrufers
 * darf weiterlaufen.
 */
export function zusammenfuehrenInTransaktion(roh: KontoRoh, idA: string, idB: string, opt: ZusammenfuehrenOptionen = {}): ZusammenfuehrenErgebnis {
  const jetzt = opt.jetzt ?? new Date().toISOString();
  {
    const f = befundeZusammenfuehren(roh, idA, idB, jetzt);
    const { ziel, weg, fz, fw } = f;
    if (f.doppelt) throw new KontoFehler("kollision", `Beide Personen haben schon eine Fach-Person im Fach ${f.doppelt}.`);
    if (f.rollenVerschieden && !opt.rollenAusnahme) throw new KontoFehler("rollen", "Die Rollen sind verschieden (Lehrkraft und Schüler:in): nur mit der Rollen-Ausnahme.");
    if (f.uuidKonflikt) throw new KontoFehler("uuid", "Die beiden Personen tragen verschiedene iserv_uuid.");
    if (f.subKonflikt) throw new KontoFehler("sub", "Dieselbe Kennung (sub) kommt in beiden Personen vor, ohne gleiche iserv_uuid.");
    const gesperrtePaare = f.gesperrtePaare;
    if (gesperrtePaare.length && !opt.trotzSperrliste) throw new KontoFehler("sperrliste", `${gesperrtePaare.length} Paar(e) stehen auf der Sperrliste (abgelehnt oder getrennt).`);
    const kinderRechte = f.kinderRechte;
    if (kinderRechte > 0 && !opt.kinderRechteBestaetigt) {
      throw new KontoFehler("kinderrechte", `${kinderRechte} Einzelkind-Rechte gehen auf die Zielperson über (sie umfassen dann deren Fächer): erst bestätigen.`);
    }

    // ab hier wird geändert
    const zuordnungen = schreibe(roh, "UPDATE konto__zuordnung SET person_id = ? WHERE person_id = ?", ziel.id, weg.id).changes as number;
    schreibe(roh, "UPDATE konto__identitaet SET person_id = ? WHERE person_id = ?", ziel.id, weg.id);
    const sitzungen = schreibe(roh, "UPDATE konto__sitzung SET person_id = ? WHERE person_id = ?", ziel.id, weg.id).changes as number;
    // Anmeldecodes der Konto-Person (Paket 15) gehören danach der Zielperson
    schreibe(roh, "UPDATE konto__login_code SET person_id = ? WHERE person_id = ?", ziel.id, weg.id);
    // Mitteilungen der Merici-App und Benachrichtigungen (Paket 16): Geräte gehen mit, bei gleicher Einstellung gilt die der Zielperson
    schreibe(roh, "UPDATE konto__push_abo SET person_id = ? WHERE person_id = ?", ziel.id, weg.id);
    // höchstens MAX_KONTO_ABOS Geräte je Person, wie beim Anmelden (speichereKontoAbo): die ältesten fallen weg
    schreibe(
      roh,
      "DELETE FROM konto__push_abo WHERE id IN (SELECT id FROM konto__push_abo WHERE person_id = ? ORDER BY created_at DESC, id LIMIT -1 OFFSET ?)",
      ziel.id, MAX_KONTO_ABOS,
    );
    schreibe(roh, "UPDATE OR IGNORE konto__benachrichtigung SET person_id = ? WHERE person_id = ?", ziel.id, weg.id);
    schreibe(roh, "DELETE FROM konto__benachrichtigung WHERE person_id = ?", weg.id);
    // Einstellungen für alle Fächer (Paket 17.5): bei gleicher Einstellung gilt die der Zielperson, gesehene Touren werden vereinigt
    vereinigeTouren(roh, ziel.id, weg.id);
    erstbefuellungNachZusammenfuehren(roh, ziel.id, weg.id);
    schreibe(roh, "UPDATE OR IGNORE konto__person_einstellung SET person_id = ? WHERE person_id = ?", ziel.id, weg.id);
    schreibe(roh, "DELETE FROM konto__person_einstellung WHERE person_id = ?", weg.id);

    const neuGesperrt = ziel.state !== "gesperrt" && weg.state === "gesperrt";
    if (neuGesperrt) schreibe(roh, "UPDATE konto__person SET state = 'gesperrt' WHERE id = ?", ziel.id);
    // MCP-Schlüssel für alle Fächer (Paket 17.6): gehen mit, höchstens fünf bleiben gültig, bei einer gesperrten Person keiner
    mcpSchluesselUmhaengen(roh, ziel.id, weg.id, { gesperrt: neuGesperrt || ziel.state === "gesperrt", jetzt });
    // Gesperrt, oder die Person hat jetzt (Rollen-Ausnahme) eine Lehrkraft-Zuordnung: ein Code meldet nur als Kind an, also alle zurück
    if (neuGesperrt || ziel.state === "gesperrt" || hatLehrkraftZuordnung(roh, ziel.id)) zieheAlleKontoCodesZurueck(roh, ziel.id, { jetzt });
    const wegMarke = eine<{ zeit: string }>(roh, "SELECT zeit FROM konto__abmeldung WHERE person_id = ?", weg.id);
    if (wegMarke) marke(roh, ziel.id, wegMarke.zeit);
    schreibe(roh, "DELETE FROM konto__abmeldung WHERE person_id = ?", weg.id);

    // Rechte und Klassenlehrkraft: umhängen, nie stillschweigend verlieren (Schlüssel der Tabellen können kollidieren)
    schreibe(roh, "UPDATE konto__klassenlehrkraft SET person_id = ? WHERE person_id = ?", ziel.id, weg.id);
    schreibe(roh, "UPDATE konto__klassenlehrkraft_kind SET lehrkraft_person_id = ? WHERE lehrkraft_person_id = ?", ziel.id, weg.id);
    const kinderGesamt = eine<{ n: number }>(roh, "SELECT count(*) AS n FROM konto__klassenlehrkraft_kind WHERE kind_person_id = ?", weg.id)!.n;
    schreibe(roh, "UPDATE konto__klassenlehrkraft_kind SET kind_person_id = ? WHERE kind_person_id = ?", ziel.id, weg.id);
    // eine Lehrkraft ist nicht ihr eigenes Kind: Zeilen, die dadurch entstehen, fallen weg
    schreibe(roh, "DELETE FROM konto__klassenlehrkraft_kind WHERE lehrkraft_person_id = kind_person_id");
    schreibe(roh, "INSERT OR IGNORE INTO konto__recht (person_id, recht, vergeben_von, vergeben_am, widerrufen_am) SELECT ?, recht, vergeben_von, vergeben_am, widerrufen_am FROM konto__recht WHERE person_id = ?", ziel.id, weg.id);
    schreibe(roh, "DELETE FROM konto__recht WHERE person_id = ?", weg.id);
    schreibe(
      roh,
      `INSERT INTO konto__zugriff (person_id, art, gegenstand, tag, zaehler) SELECT ?, art, gegenstand, tag, zaehler FROM konto__zugriff WHERE person_id = ?
         ON CONFLICT(person_id, art, gegenstand, tag) DO UPDATE SET zaehler = zaehler + excluded.zaehler`,
      ziel.id, weg.id,
    );
    schreibe(roh, "DELETE FROM konto__zugriff WHERE person_id = ?", weg.id);
    // Verknüpfungsanträge und Zweitbestätigungen: sonst nimmt ON DELETE CASCADE sie beim Aufräumen der aufgegebenen Person still mit,
    // und der Lehrkraft-Name der Anträge (Zuordnung nach person_id) bliebe leer
    schreibe(roh, "UPDATE konto__antrag SET person_id = ? WHERE person_id = ?", ziel.id, weg.id);
    schreibe(roh, "UPDATE konto__antrag SET entschieden_von = ? WHERE entschieden_von = ?", ziel.id, weg.id);
    schreibe(roh, "UPDATE konto__freigabe SET angefragt_von = ? WHERE angefragt_von = ?", ziel.id, weg.id);
    schreibe(roh, "UPDATE konto__freigabe SET entschieden_von = ? WHERE entschieden_von = ?", ziel.id, weg.id);

    // Zweifelsfälle zwischen Fach-Personen, die jetzt eine Person sind, sind entschieden. Sperrlisten-Paare (nur mit trotzSperrliste
    // bis hierher gekommen) gelten danach nicht mehr: Status „bestaetigt“ statt abgelehnt oder getrennt, auch die Hash-Marken
    const stati = opt.trotzSperrliste ? "'offen', 'abgelehnt', 'getrennt'" : "'offen'";
    for (const x of fz) for (const y of fw) {
      schreibe(
        roh,
        `UPDATE konto__verknuepfung_vorschlag SET status = 'bestaetigt', entschieden_von = ?, entschieden_am = ?
          WHERE status IN (${stati}) AND ((fach_a = ? AND user_a = ? AND fach_b = ? AND user_b = ?) OR (fach_a = ? AND user_a = ? AND fach_b = ? AND user_b = ?))`,
        opt.von ?? "werkzeug", jetzt, x.fach, x.userId, y.fach, y.userId, y.fach, y.userId, x.fach, x.userId,
      );
    }
    if (gesperrtePaare.length) entsperreHashPaare(roh, gesperrtePaare, jetzt, opt.von ?? "werkzeug");

    schreibe(roh, "UPDATE konto__person SET merged_into = ? WHERE id = ?", ziel.id, weg.id);

    kontoAudit(roh, "zusammengefuehrt", ziel.id, { zahl: zuordnungen, zeit: jetzt, von: opt.handelnd });
    if (f.rollenVerschieden) kontoAudit(roh, "zusammengefuehrt-rollenausnahme", ziel.id, { zahl: 1, zeit: jetzt, von: opt.handelnd });
    if (kinderGesamt > 0) kontoAudit(roh, "einzelkind-rechte-umgehaengt", ziel.id, { zahl: kinderGesamt, zeit: jetzt, von: opt.handelnd });

    const ergebnis: ZusammenfuehrenErgebnis = {
      ziel: ziel.id, aufgegeben: weg.id, zuordnungen, sitzungen, kinderRechte, rollenAusnahme: f.rollenVerschieden, neuGesperrt,
      betroffen: fachPersonenVon(roh, ziel.id),
    };
    opt.vorCommit?.(ergebnis);
    return ergebnis;
  }
}

/** Setzt Sperrlisten-Zeilen (nur über Hashes erkennbar, auch ohne Klartext) der Schlüsselpaare auf „bestaetigt“ */
function entsperreHashPaare(roh: KontoRoh, paare: [FachPersonSicht, FachPersonSicht][], jetzt: string, von: string) {
  const salz = eine<{ value: string }>(roh, "SELECT value FROM konto__meta WHERE key = 'sperr_salz'")!.value;
  const hash = (fach: string, k: string) => crypto.createHash("sha256").update(`${salz}\0${fach}\0${k}`).digest("hex");
  for (const [x, y] of paare) {
    for (const ka of x.schluessel) for (const kb of y.schluessel) {
      const ha = hash(x.fach, ka), hb = hash(y.fach, kb);
      schreibe(
        roh,
        `UPDATE konto__verknuepfung_vorschlag SET status = 'bestaetigt', entschieden_von = ?, entschieden_am = ?
          WHERE status IN ('abgelehnt', 'getrennt') AND ((hash_a = ? AND hash_b = ?) OR (hash_a = ? AND hash_b = ?))`,
        von, jetzt, ha, hb, hb, ha,
      );
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Sperren und Entsperren

export interface SperrErgebnis {
  person: string;
  /** Zustand hat sich geändert (false: war schon so) */
  geaendert: boolean;
  /** gelöschte Konto-Sitzungen (nur beim Sperren) */
  sitzungen: number;
  betroffen: FachPersonSicht[];
}

/**
 * Sperrt eine Person in allen Fächern (2.3, 3.6): state „gesperrt“, Abmelde-Marke jetzt, Konto-Sitzungen gelöscht, alle Anmeldecodes der
 * Konto-Person zurückgezogen (Paket 15; ein Entsperren macht sie nicht wieder gültig). Wiederholbar.
 * Die Fach-Sitzungen und MCP-Schlüssel der Fach-Personen bereinigt merge/abmeldungen.ts (konten-abmeldungen-anwenden); bis dahin lehnen
 * die Fächer sie über Zustand und Marke ab.
 */
export function sperren(roh: KontoRoh, personId: string, opt: Basis<SperrErgebnis> = {}): SperrErgebnis {
  const jetzt = opt.jetzt ?? new Date().toISOString();
  return inTransaktion(roh, () => {
    const p = gibPerson(roh, personId);
    const geaendert = p.state !== "gesperrt";
    schreibe(roh, "UPDATE konto__person SET state = 'gesperrt' WHERE id = ?", p.id);
    marke(roh, p.id, jetzt);
    const sitzungen = schreibe(roh, "DELETE FROM konto__sitzung WHERE person_id = ?", p.id).changes as number;
    zieheAlleKontoCodesZurueck(roh, p.id, { jetzt });
    // Mitteilungen der Merici-App (Paket 16): eine gesperrte Person bekommt auf keinem Gerät mehr etwas
    schreibe(roh, "DELETE FROM konto__push_abo WHERE person_id = ?", p.id);
    widerrufeAlleMcpSchluessel(roh, p.id, jetzt);
    const betroffen = fachPersonenVon(roh, p.id);
    if (geaendert) kontoAudit(roh, "gesperrt", p.id, { zahl: betroffen.length, zeit: jetzt, von: opt.handelnd });
    const ergebnis: SperrErgebnis = { person: p.id, geaendert, sitzungen, betroffen };
    opt.vorCommit?.(ergebnis);
    return ergebnis;
  });
}

/**
 * Hebt die Sperre auf: state „aktiv“. Die Abmelde-Marke bleibt (die alten Fach-Sitzungen bleiben ungültig, die Person meldet sich neu an),
 * widerrufene MCP-Schlüssel bleiben widerrufen.
 */
export function entsperren(roh: KontoRoh, personId: string, opt: Basis<SperrErgebnis> = {}): SperrErgebnis {
  const jetzt = opt.jetzt ?? new Date().toISOString();
  return inTransaktion(roh, () => {
    const p = gibPerson(roh, personId);
    const geaendert = p.state === "gesperrt";
    schreibe(roh, "UPDATE konto__person SET state = 'aktiv' WHERE id = ?", p.id);
    const betroffen = fachPersonenVon(roh, p.id);
    if (geaendert) kontoAudit(roh, "entsperrt", p.id, { zahl: betroffen.length, zeit: jetzt, von: opt.handelnd });
    const ergebnis: SperrErgebnis = { person: p.id, geaendert, sitzungen: 0, betroffen };
    opt.vorCommit?.(ergebnis);
    return ergebnis;
  });
}
