// Klassenleitung im Konto (Plan einheitliche Anmeldung, 8.1): Antrag „Ich bin Klassenlehrkraft von …“, Bestätigung, Ablehnung, Rücknahme,
// Widerruf, Rücktritt, Verlängerung am 1.8., Ende am 30.9., Grenze von drei Lehrkräften je Klasse, Einzelkind-Recht, Aufräumen beendeter Zeilen.
// Reine Konto-Ebene (konto__klassenlehrkraft, konto__klassenlehrkraft_kind): kein Fach-Zugriff, keine Kennzahlen, ohne Laufzeit-Import von @app.
//
// Regeln (alle fail-closed, jede Änderung in EINER BEGIN-IMMEDIATE-Transaktion, damit die Grenze von drei nie durch zwei gleichzeitige
// Bestätigungen überschritten wird):
//   - Ankreuzbar sind nur Klassen mit globalem Schlüssel (uuid:, act:), die es in konto__klasse gibt (die nur Lehrkraft-Logins über den
//     Umgebungsanbieter schreiben, klasse.ts). Der Rückfall name: ist nie ankreuzbar.
//   - Ein Antrag ist immer `beantragt`. Wirksam wird er erst durch die Bestätigung: Plattform-Admins immer, mit KLASSENLEHRKRAFT_BESTAETIGUNG=
//     zweite-lehrkraft zusätzlich eine bereits bestätigte (aktive) Klassenlehrkraft derselben Klasse, nur als Kette, nie für sich selbst, nie
//     für eine Verlängerung, nie für Einzelkinder. Ein Wert „aus“ gibt es nicht (schalter.ts).
//   - Höchstens drei AKTIVE Klassenlehrkräfte je Klasse (Klassenleitung und Stellvertretung). Offene Anträge zählen nicht (sonst könnte
//     eine Lehrkraft Plätze blockieren), die Grenze gilt beim Bestätigen, beim direkten Eintragen und beim Antrag („Bitte bei den
//     Administratoren melden“).
//   - Gültigkeit: ein Schuljahr (ab 1.8.), bis 30.9. des Folgejahres (uhr.ts). Verlängerung ist ein NEUER Antrag mit derselben Bestätigung.
//   - Namen: antragsteller_name, klasse_name, kind_name stehen nur bis zur Entscheidung (Bestätigung, Ablehnung, Rücknahme, Frist von 30 Tagen)
//     und werden dann NULL. Das ist die einzige Ausnahme zu „kein Name in konto__*“ (2.2, 5.1).
//   - Beendete und abgelehnte Zeilen bleiben 180 Tage für den Nachweis, dann Aufräumlauf. Das Ende steht in gueltig_bis (bei Widerruf,
//     Rücktritt, Ablehnung der Zeitpunkt der Entscheidung), dafür gibt es keine eigene Spalte.

import crypto from "node:crypto";
import { kontoAudit } from "./audit.ts";
import { alle, eine, inTransaktion, schreibe, type KontoRoh } from "./db.ts";
import { istAnkreuzbar } from "./klasse.ts";
import { zielPerson } from "./personen.ts";
import type { KlassenlehrkraftBestaetigung } from "./schalter.ts";
import { gueltigBisFuer, schuljahrVon } from "./uhr.ts";

export const MAX_AKTIVE_JE_KLASSE = 3;
export const MAX_OFFENE_JE_LEHRKRAFT = 10;
export const MAX_OFFENE_KINDER_JE_LEHRKRAFT = 20;
export const OFFEN_TAGE = 30;
export const AUFBEWAHRUNG_TAGE = 180;
export const MAX_BEGRUENDUNG = 200;
export const MAX_NAME = 120;

export type KlStatus = "beantragt" | "aktiv" | "abgelehnt" | "beendet";
export type KlQuelle = "selbst" | "admin" | "liste";

export type KlassenFehlerCode =
  | "unbekannt"
  | "klasse-unbekannt"
  | "nicht-verknuepfbar"
  | "schon-beantragt"
  | "schon-aktiv"
  | "klasse-voll"
  | "zu-viele-antraege"
  | "keine-berechtigung"
  | "keine-lehrkraft"
  | "schueler"
  | "gleiche-person"
  | "kind-unbekannt"
  | "begruendung";

/** Eine Regel der Klassenleitung verbietet die Aktion; nichts wurde geändert. Die Routen machen daraus 404 (unbekannt) oder 409 mit festem Code. */
export class KlassenFehler extends Error {
  constructor(public code: KlassenFehlerCode, message: string) {
    super(message);
  }
}

export const KLASSE_VOLL_TEXT = "Für diese Klasse gibt es schon drei Klassenlehrkräfte. Bitte bei den Administratoren melden.";

export interface KlassenZeile {
  id: string;
  gruppenKey: string;
  personId: string;
  schuljahr: number;
  status: KlStatus;
  quelle: KlQuelle;
  gesetztAm: string;
  bestaetigtVon: string | null;
  bestaetigtAm: string | null;
  gueltigBis: string | null;
  antragstellerName: string | null;
  klasseName: string | null;
}

export interface KindZeile {
  id: string;
  lehrkraftPersonId: string;
  kindPersonId: string;
  schuljahr: number;
  status: KlStatus;
  begruendung: string | null;
  gesetztAm: string;
  bestaetigtVon: string | null;
  gueltigBis: string | null;
  kindName: string | null;
}

interface KlRow {
  id: string; gruppen_key: string; person_id: string; schuljahr: number; status: KlStatus; quelle: KlQuelle; gesetzt_am: string;
  bestaetigt_von: string | null; bestaetigt_am: string | null; gueltig_bis: string | null; antragsteller_name: string | null; klasse_name: string | null;
}
interface KindRow {
  id: string; lehrkraft_person_id: string; kind_person_id: string; schuljahr: number; status: KlStatus; begruendung: string | null; gesetzt_am: string;
  bestaetigt_von: string | null; gueltig_bis: string | null; kind_name: string | null;
}

const lies = (r: KlRow): KlassenZeile => ({
  id: r.id, gruppenKey: r.gruppen_key, personId: r.person_id, schuljahr: r.schuljahr, status: r.status, quelle: r.quelle, gesetztAm: r.gesetzt_am,
  bestaetigtVon: r.bestaetigt_von, bestaetigtAm: r.bestaetigt_am, gueltigBis: r.gueltig_bis, antragstellerName: r.antragsteller_name, klasseName: r.klasse_name,
});
const liesKind = (r: KindRow): KindZeile => ({
  id: r.id, lehrkraftPersonId: r.lehrkraft_person_id, kindPersonId: r.kind_person_id, schuljahr: r.schuljahr, status: r.status, begruendung: r.begruendung,
  gesetztAm: r.gesetzt_am, bestaetigtVon: r.bestaetigt_von, gueltigBis: r.gueltig_bis, kindName: r.kind_name,
});

const iso = (ms: number) => new Date(ms).toISOString();
const kuerze = (s: string | null | undefined, max: number): string | null => {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : null;
};

/** Gilt eine aktive Zeile noch? Ohne gueltig_bis gilt sie nie (fail-closed). */
const gilt = (r: { status: string; gueltig_bis: string | null }, jetzt: string): boolean => r.status === "aktiv" && !!r.gueltig_bis && r.gueltig_bis >= jetzt;

// ---------------------------------------------------------------------------------------------------------------------------------
// Lesen

/** Alle Zeilen einer Person (nach Zusammenführung: auch die einer aufgegebenen Person, die schon umgehängt sein sollte), neueste zuerst */
export function zeilenDerLehrkraft(roh: KontoRoh, personId: string): KlassenZeile[] {
  const ziel = zielPerson(roh, personId);
  return alle<KlRow>(roh, "SELECT * FROM konto__klassenlehrkraft ORDER BY gesetzt_am DESC").filter((r) => zielPerson(roh, r.person_id) === ziel).map(lies);
}

/** Die Gruppenschlüssel, für die die Person (Zielperson) jetzt gültig AKTIVE Klassenlehrkraft ist (keine doppelten) */
export function aktiveKlassen(roh: KontoRoh, personId: string, jetzt: string): string[] {
  return [...new Set(zeilenDerLehrkraft(roh, personId).filter((z) => gilt({ status: z.status, gueltig_bis: z.gueltigBis }, jetzt)).map((z) => z.gruppenKey))].sort();
}

/** Gültig aktive Zeilen einer Klasse, eine je Person (Zielperson) */
export function aktiveZeilenDerKlasse(roh: KontoRoh, gruppenKey: string, jetzt: string): KlassenZeile[] {
  const sicht = new Map<string, KlassenZeile>();
  for (const r of alle<KlRow>(roh, "SELECT * FROM konto__klassenlehrkraft WHERE gruppen_key = ? AND status = 'aktiv' ORDER BY gesetzt_am", gruppenKey)) {
    if (!gilt(r, jetzt)) continue;
    const p = zielPerson(roh, r.person_id);
    if (!sicht.has(p)) sicht.set(p, lies(r));
  }
  return [...sicht.values()];
}

/** Einzelkind-Rechte der Lehrkraft (Zielperson), gültig aktiv: die Konto-Personen der Kinder */
export function aktiveEinzelkinder(roh: KontoRoh, lehrkraftPersonId: string, jetzt: string): string[] {
  const ziel = zielPerson(roh, lehrkraftPersonId);
  const kinder = alle<KindRow>(roh, "SELECT * FROM konto__klassenlehrkraft_kind WHERE status = 'aktiv'")
    .filter((r) => gilt(r, jetzt) && zielPerson(roh, r.lehrkraft_person_id) === ziel)
    .map((r) => zielPerson(roh, r.kind_person_id));
  return [...new Set(kinder)].sort();
}

/**
 * Hat die Lehrkraft (Zielperson) einen offenen Antrag (Klasse oder Einzelkind), über den noch niemand entschieden hat und der jünger als die Frist von
 * OFFEN_TAGE ist? Für den Leerzustand „Der Antrag ist eingegangen“ in „Alle Fächer“; nur die eigenen Anträge, nie die anderer.
 */
export function hatOffenenAntrag(roh: KontoRoh, personId: string, jetztMs: number): boolean {
  const grenze = iso(jetztMs - OFFEN_TAGE * 86_400_000);
  if (zeilenDerLehrkraft(roh, personId).some((z) => z.status === "beantragt" && z.gesetztAm >= grenze)) return true;
  const ziel = zielPerson(roh, personId);
  return alle<KindRow>(roh, "SELECT * FROM konto__klassenlehrkraft_kind WHERE status = 'beantragt' AND gesetzt_am >= ?", grenze)
    .some((r) => zielPerson(roh, r.lehrkraft_person_id) === ziel);
}

/** Hat die Person (Zielperson) ein gültig aktives Einzelkind-Recht für dieses Kind (Zielperson)? */
export function hatEinzelkindRecht(roh: KontoRoh, lehrkraftPersonId: string, kindPersonId: string, jetzt: string): boolean {
  const kind = zielPerson(roh, kindPersonId);
  return aktiveEinzelkinder(roh, lehrkraftPersonId, jetzt).includes(kind);
}

/** Ist diese Zeile eine Verlängerung? (Die Person hatte für dieselbe Klasse schon eine aktive oder beendete Zeile eines früheren Schuljahres.) */
function istVerlaengerung(roh: KontoRoh, r: { person_id: string; gruppen_key: string; schuljahr: number; id: string }): boolean {
  const ziel = zielPerson(roh, r.person_id);
  return alle<KlRow>(roh, "SELECT * FROM konto__klassenlehrkraft WHERE gruppen_key = ? AND schuljahr < ? AND status IN ('aktiv', 'beendet') AND id <> ?", r.gruppen_key, r.schuljahr, r.id)
    .some((x) => zielPerson(roh, x.person_id) === ziel);
}

/** Ist der Antrag mit dieser id eine Verlängerung? (false, wenn es ihn nicht gibt) */
export function istVerlaengerungVon(roh: KontoRoh, id: string): boolean {
  const r = eine<KlRow>(roh, "SELECT * FROM konto__klassenlehrkraft WHERE id = ?", id);
  return !!r && istVerlaengerung(roh, r);
}

/** Offene Anträge anderer Personen für Klassen, in denen `personId` gültig aktiv ist und sie als zweite Lehrkraft bestätigen dürfte (keine Verlängerungen) */
export function zuBestaetigenVon(roh: KontoRoh, personId: string, jetztMs: number): { id: string; gruppenKey: string; antragstellerName: string }[] {
  const ziel = zielPerson(roh, personId);
  return aktiveKlassen(roh, ziel, iso(jetztMs)).flatMap((key) =>
    alle<KlRow>(roh, "SELECT * FROM konto__klassenlehrkraft WHERE gruppen_key = ? AND status = 'beantragt' ORDER BY gesetzt_am", key)
      .filter((r) => zielPerson(roh, r.person_id) !== ziel && !istVerlaengerung(roh, r))
      .map((r) => ({ id: r.id, gruppenKey: key, antragstellerName: r.antragsteller_name ?? "" })),
  );
}

/** Klassen, für die jetzt eine Verlängerung ansteht: aktiv aus einem früheren Schuljahr und für das laufende noch nichts beantragt oder aktiv */
export function verlaengerungen(roh: KontoRoh, personId: string, jetztMs: number): { gruppenKey: string; klasseName: string | null; gueltigBis: string }[] {
  const jetzt = iso(jetztMs);
  const sj = schuljahrVon(jetztMs);
  const zeilen = zeilenDerLehrkraft(roh, personId);
  const ergebnis = new Map<string, { gruppenKey: string; klasseName: string | null; gueltigBis: string }>();
  for (const z of zeilen) {
    if (!gilt({ status: z.status, gueltig_bis: z.gueltigBis }, jetzt) || z.schuljahr >= sj) continue;
    const schonDa = zeilen.some((x) => x.gruppenKey === z.gruppenKey && x.schuljahr >= sj && (x.status === "beantragt" || gilt({ status: x.status, gueltig_bis: x.gueltigBis }, jetzt)));
    if (schonDa) continue;
    ergebnis.set(z.gruppenKey, { gruppenKey: z.gruppenKey, klasseName: eine<{ name: string }>(roh, "SELECT name FROM konto__klasse WHERE gruppen_key = ?", z.gruppenKey)?.name ?? null, gueltigBis: z.gueltigBis! });
  }
  return [...ergebnis.values()];
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Antrag, Eintrag

function pruefeKlasse(roh: KontoRoh, gruppenKey: string): { name: string } {
  const k = eine<{ name: string }>(roh, "SELECT name FROM konto__klasse WHERE gruppen_key = ?", gruppenKey);
  if (!k) throw new KlassenFehler("klasse-unbekannt", "Diese Klasse ist nicht bekannt.");
  if (!istAnkreuzbar(gruppenKey)) throw new KlassenFehler("nicht-verknuepfbar", "Diese Klasse lässt sich nicht verknüpfen.");
  return k;
}

function platzFrei(roh: KontoRoh, gruppenKey: string, ausser: string, jetzt: string): boolean {
  return aktiveZeilenDerKlasse(roh, gruppenKey, jetzt).filter((z) => zielPerson(roh, z.personId) !== zielPerson(roh, ausser)).length < MAX_AKTIVE_JE_KLASSE;
}

export interface AntragOptionen {
  personId: string;
  gruppenKey: string;
  /** Name der Lehrkraft aus der Fach-Zeile des antragstellenden Fachs, nur bis zur Entscheidung */
  antragstellerName?: string | null;
  jetzt: number;
}

/**
 * Antrag „Ich bin Klassenlehrkraft von …“ (auch die Verlängerung: ein neuer Antrag für das laufende Schuljahr). Die Voraussetzungen im
 * Fach (Konto-Sitzung, Lehrkraft-Rolle, Mitgliedschaft in der Klasse über IServ) prüft der Aufrufer; hier die Regeln des Kontos.
 */
export function beantrageKlasse(roh: KontoRoh, opt: AntragOptionen): KlassenZeile {
  return inTransaktion(roh, () => {
    const person = zielPerson(roh, opt.personId);
    const jetzt = iso(opt.jetzt);
    const sj = schuljahrVon(opt.jetzt);
    const klasse = pruefeKlasse(roh, opt.gruppenKey);
    const eigene = zeilenDerLehrkraft(roh, person).filter((z) => z.gruppenKey === opt.gruppenKey && z.schuljahr >= sj);
    if (eigene.some((z) => gilt({ status: z.status, gueltig_bis: z.gueltigBis }, jetzt))) throw new KlassenFehler("schon-aktiv", "Du bist für diese Klasse schon eingetragen.");
    if (eigene.some((z) => z.status === "beantragt")) throw new KlassenFehler("schon-beantragt", "Für diese Klasse liegt schon ein Antrag vor.");
    if (!platzFrei(roh, opt.gruppenKey, person, jetzt)) throw new KlassenFehler("klasse-voll", KLASSE_VOLL_TEXT);
    const offene = zeilenDerLehrkraft(roh, person).filter((z) => z.status === "beantragt").length;
    if (offene >= MAX_OFFENE_JE_LEHRKRAFT) throw new KlassenFehler("zu-viele-antraege", "Es liegen schon viele offene Anträge vor. Bitte zuerst die Entscheidung abwarten.");
    const id = crypto.randomUUID();
    schreibe(
      roh,
      `INSERT INTO konto__klassenlehrkraft (id, gruppen_key, person_id, schuljahr, status, quelle, gesetzt_am, antragsteller_name, klasse_name) VALUES (?, ?, ?, ?, 'beantragt', 'selbst', ?, ?, ?)`,
      id, opt.gruppenKey, person, sj, jetzt, kuerze(opt.antragstellerName, MAX_NAME), kuerze(klasse.name, MAX_NAME),
    );
    return lies(eine<KlRow>(roh, "SELECT * FROM konto__klassenlehrkraft WHERE id = ?", id)!);
  });
}

function holeKlasse(roh: KontoRoh, id: string): KlRow {
  const r = eine<KlRow>(roh, "SELECT * FROM konto__klassenlehrkraft WHERE id = ?", id);
  if (!r) throw new KlassenFehler("unbekannt", "Diesen Antrag gibt es nicht.");
  return r;
}

/** Beendet frühere aktive Zeilen derselben Person und Klasse (die neue Zeile deckt das Schuljahr ab) */
function beendeFrueherer(roh: KontoRoh, neu: KlRow, jetzt: string) {
  const ziel = zielPerson(roh, neu.person_id);
  for (const r of alle<KlRow>(roh, "SELECT * FROM konto__klassenlehrkraft WHERE gruppen_key = ? AND status = 'aktiv' AND id <> ? AND schuljahr < ?", neu.gruppen_key, neu.id, neu.schuljahr)) {
    if (zielPerson(roh, r.person_id) !== ziel) continue;
    schreibe(roh, "UPDATE konto__klassenlehrkraft SET status = 'beendet', gueltig_bis = CASE WHEN gueltig_bis IS NOT NULL AND gueltig_bis < ? THEN gueltig_bis ELSE ? END WHERE id = ?", jetzt, jetzt, r.id);
  }
}

export interface BestaetigenOptionen {
  /** Konto-Person, die bestätigt */
  von: string;
  /** ist sie Plattform-Admin (Umgebungsliste oder Recht ansicht-admin, geprüft von ansicht-recht.ts)? */
  istPlattformAdmin: boolean;
  modus: KlassenlehrkraftBestaetigung;
  jetzt: number;
}

/**
 * Bestätigt einen Antrag: Plattform-Admins immer; sonst nur im Modus `zweite-lehrkraft` durch eine andere, gültig AKTIVE Klassenlehrkraft
 * derselben Klasse, nie bei einer Verlängerung. Liefert die Zeile und ob die Kette (zweite Lehrkraft) bestätigt hat.
 */
export function bestaetigeKlasse(roh: KontoRoh, id: string, opt: BestaetigenOptionen): { zeile: KlassenZeile; kette: boolean } {
  return inTransaktion(roh, () => {
    const jetzt = iso(opt.jetzt);
    const r = holeKlasse(roh, id);
    if (r.status !== "beantragt") throw new KlassenFehler("unbekannt", "Dieser Antrag ist nicht mehr offen.");
    const von = zielPerson(roh, opt.von);
    const kette = !opt.istPlattformAdmin;
    if (kette) {
      if (opt.modus !== "zweite-lehrkraft") throw new KlassenFehler("keine-berechtigung", "Dafür fehlt die Berechtigung.");
      if (von === zielPerson(roh, r.person_id)) throw new KlassenFehler("gleiche-person", "Ein Antrag lässt sich nicht selbst bestätigen.");
      if (istVerlaengerung(roh, r)) throw new KlassenFehler("keine-berechtigung", "Eine Verlängerung bestätigen die Administratoren.");
      const kennt = aktiveZeilenDerKlasse(roh, r.gruppen_key, jetzt).some((z) => zielPerson(roh, z.personId) === von);
      if (!kennt) throw new KlassenFehler("keine-berechtigung", "Dafür fehlt die Berechtigung.");
    }
    if (!platzFrei(roh, r.gruppen_key, r.person_id, jetzt)) throw new KlassenFehler("klasse-voll", KLASSE_VOLL_TEXT);
    schreibe(
      roh,
      `UPDATE konto__klassenlehrkraft SET status = 'aktiv', bestaetigt_von = ?, bestaetigt_am = ?, gueltig_bis = ?, antragsteller_name = NULL, klasse_name = NULL WHERE id = ? AND status = 'beantragt'`,
      von, jetzt, gueltigBisFuer(r.schuljahr), id,
    );
    beendeFrueherer(roh, r, jetzt);
    kontoAudit(roh, kette ? "klassenlehrkraft-kette" : "klassenlehrkraft-bestaetigt", zielPerson(roh, r.person_id), { zahl: 1, zeit: jetzt, von });
    return { zeile: lies(holeKlasse(roh, id)), kette };
  });
}

/** Plattform-Admins tragen direkt ein (quelle admin oder liste): sofort aktiv, ohne Antrag. Ein offener Antrag derselben Person und Klasse wird dadurch erledigt. */
export function trageKlasseEin(roh: KontoRoh, opt: { personId: string; gruppenKey: string; von: string; quelle?: "admin" | "liste"; jetzt: number }): KlassenZeile {
  return inTransaktion(roh, () => {
    const person = zielPerson(roh, opt.personId);
    const jetzt = iso(opt.jetzt);
    const sj = schuljahrVon(opt.jetzt);
    pruefeKlasse(roh, opt.gruppenKey);
    if (!eine(roh, "SELECT 1 AS x FROM konto__person WHERE id = ?", person)) throw new KlassenFehler("unbekannt", "Diese Person gibt es nicht.");
    const rollen = alle<{ rolle: string }>(roh, "SELECT rolle FROM konto__zuordnung WHERE person_id = ?", person).map((z) => z.rolle);
    if (rollen.includes("student")) throw new KlassenFehler("schueler", "Eine Person mit Schüler-Zuordnung kann nicht Klassenlehrkraft sein.");
    if (!rollen.includes("teacher")) throw new KlassenFehler("keine-lehrkraft", "Diese Person ist keine Lehrkraft.");
    const eigene = zeilenDerLehrkraft(roh, person).filter((z) => z.gruppenKey === opt.gruppenKey && z.schuljahr >= sj);
    if (eigene.some((z) => gilt({ status: z.status, gueltig_bis: z.gueltigBis }, jetzt))) throw new KlassenFehler("schon-aktiv", "Diese Person ist für die Klasse schon eingetragen.");
    if (!platzFrei(roh, opt.gruppenKey, person, jetzt)) throw new KlassenFehler("klasse-voll", KLASSE_VOLL_TEXT);
    const offen = eigene.find((z) => z.status === "beantragt");
    const von = zielPerson(roh, opt.von);
    const quelle = opt.quelle ?? "admin";
    let id: string;
    if (offen) {
      id = offen.id;
      schreibe(
        roh,
        "UPDATE konto__klassenlehrkraft SET status = 'aktiv', quelle = ?, bestaetigt_von = ?, bestaetigt_am = ?, gueltig_bis = ?, antragsteller_name = NULL, klasse_name = NULL WHERE id = ?",
        quelle, von, jetzt, gueltigBisFuer(offen.schuljahr), id,
      );
    } else {
      id = crypto.randomUUID();
      schreibe(
        roh,
        `INSERT INTO konto__klassenlehrkraft (id, gruppen_key, person_id, schuljahr, status, quelle, gesetzt_am, bestaetigt_von, bestaetigt_am, gueltig_bis) VALUES (?, ?, ?, ?, 'aktiv', ?, ?, ?, ?, ?)`,
        id, opt.gruppenKey, person, sj, quelle, jetzt, von, jetzt, gueltigBisFuer(sj),
      );
    }
    beendeFrueherer(roh, holeKlasse(roh, id), jetzt);
    kontoAudit(roh, "klassenlehrkraft-eingetragen", person, { zahl: 1, zeit: jetzt, von });
    return lies(holeKlasse(roh, id));
  });
}

/** Ablehnen durch Plattform-Admins: Namen weg, Status abgelehnt */
export function lehneKlasseAb(roh: KontoRoh, id: string, jetztMs: number, von: string): KlassenZeile {
  return inTransaktion(roh, () => {
    const jetzt = iso(jetztMs);
    const r = holeKlasse(roh, id);
    if (r.status !== "beantragt") throw new KlassenFehler("unbekannt", "Dieser Antrag ist nicht mehr offen.");
    schreibe(roh, "UPDATE konto__klassenlehrkraft SET status = 'abgelehnt', gueltig_bis = ?, antragsteller_name = NULL, klasse_name = NULL WHERE id = ?", jetzt, id);
    kontoAudit(roh, "klassenlehrkraft-abgelehnt", zielPerson(roh, r.person_id), { zahl: 1, zeit: jetzt, von: zielPerson(roh, von) });
    return lies(holeKlasse(roh, id));
  });
}

/** Die Lehrkraft nimmt ihren offenen Antrag zurück oder tritt von einer aktiven Zuordnung zurück (Status beendet); nur die eigene Zeile */
export function beendeEigene(roh: KontoRoh, id: string, personId: string, jetztMs: number): KlassenZeile {
  return inTransaktion(roh, () => {
    const jetzt = iso(jetztMs);
    const r = eine<KlRow>(roh, "SELECT * FROM konto__klassenlehrkraft WHERE id = ?", id);
    // fremde und fehlende Zeilen sehen gleich aus (kein Hinweis, ob es die Zeile gibt)
    if (!r || zielPerson(roh, r.person_id) !== zielPerson(roh, personId) || (r.status !== "beantragt" && r.status !== "aktiv")) throw new KlassenFehler("unbekannt", "Diesen Eintrag gibt es nicht.");
    schreibe(roh, "UPDATE konto__klassenlehrkraft SET status = 'beendet', gueltig_bis = ?, antragsteller_name = NULL, klasse_name = NULL WHERE id = ?", jetzt, id);
    if (r.status === "aktiv") kontoAudit(roh, "klassenlehrkraft-beendet", zielPerson(roh, r.person_id), { zahl: 1, zeit: jetzt, von: zielPerson(roh, personId) });
    return lies(holeKlasse(roh, id));
  });
}

/** Widerruf durch Plattform-Admins: wirkt bei der nächsten Anfrage (die Rechteprüfung liest bei jeder Anfrage) */
export function widerrufeKlasse(roh: KontoRoh, id: string, jetztMs: number, von: string): KlassenZeile {
  return inTransaktion(roh, () => {
    const jetzt = iso(jetztMs);
    const r = holeKlasse(roh, id);
    if (r.status !== "aktiv" && r.status !== "beantragt") throw new KlassenFehler("unbekannt", "Diesen Eintrag gibt es nicht (mehr).");
    schreibe(roh, "UPDATE konto__klassenlehrkraft SET status = 'beendet', gueltig_bis = ?, antragsteller_name = NULL, klasse_name = NULL WHERE id = ?", jetzt, id);
    kontoAudit(roh, "klassenlehrkraft-widerrufen", zielPerson(roh, r.person_id), { zahl: 1, zeit: jetzt, von: zielPerson(roh, von) });
    return lies(holeKlasse(roh, id));
  });
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Einzelkind

export interface KindAntragOptionen {
  lehrkraftPersonId: string;
  kindPersonId: string;
  begruendung: string;
  /** Name des Kindes aus seiner Fach-Zeile, nur bis zur Entscheidung */
  kindName?: string | null;
  jetzt: number;
}

/** Antrag für ein einzelnes Kind: immer `beantragt`, immer mit Bestätigung durch Plattform-Admins (es gibt keine Gruppe, aus der sich das Recht ableiten ließe) */
export function beantrageEinzelkind(roh: KontoRoh, opt: KindAntragOptionen): KindZeile {
  return inTransaktion(roh, () => {
    const lehrkraft = zielPerson(roh, opt.lehrkraftPersonId);
    const kind = zielPerson(roh, opt.kindPersonId);
    const jetzt = iso(opt.jetzt);
    const sj = schuljahrVon(opt.jetzt);
    if (lehrkraft === kind) throw new KlassenFehler("gleiche-person", "Dafür gibt es keinen Antrag.");
    if (!eine(roh, "SELECT 1 AS x FROM konto__person WHERE id = ?", kind)) throw new KlassenFehler("kind-unbekannt", "Dieses Kind hat kein Konto.");
    const grund = kuerze(opt.begruendung, MAX_BEGRUENDUNG);
    if (!grund) throw new KlassenFehler("begruendung", "Bitte einen kurzen Grund angeben.");
    const eigene = alle<KindRow>(roh, "SELECT * FROM konto__klassenlehrkraft_kind WHERE schuljahr >= ?", sj).filter((r) => zielPerson(roh, r.lehrkraft_person_id) === lehrkraft && zielPerson(roh, r.kind_person_id) === kind);
    if (eigene.some((r) => gilt(r, jetzt))) throw new KlassenFehler("schon-aktiv", "Du bist für dieses Kind schon eingetragen.");
    if (eigene.some((r) => r.status === "beantragt")) throw new KlassenFehler("schon-beantragt", "Für dieses Kind liegt schon ein Antrag vor.");
    const offene = alle<KindRow>(roh, "SELECT * FROM konto__klassenlehrkraft_kind WHERE status = 'beantragt'").filter((r) => zielPerson(roh, r.lehrkraft_person_id) === lehrkraft).length;
    if (offene >= MAX_OFFENE_KINDER_JE_LEHRKRAFT) throw new KlassenFehler("zu-viele-antraege", "Es liegen schon viele offene Anträge vor. Bitte zuerst die Entscheidung abwarten.");
    const id = crypto.randomUUID();
    schreibe(
      roh,
      `INSERT INTO konto__klassenlehrkraft_kind (id, lehrkraft_person_id, kind_person_id, schuljahr, status, begruendung, gesetzt_am, kind_name) VALUES (?, ?, ?, ?, 'beantragt', ?, ?, ?)`,
      id, lehrkraft, kind, sj, grund, jetzt, kuerze(opt.kindName, MAX_NAME),
    );
    return liesKind(eine<KindRow>(roh, "SELECT * FROM konto__klassenlehrkraft_kind WHERE id = ?", id)!);
  });
}

function holeKind(roh: KontoRoh, id: string): KindRow {
  const r = eine<KindRow>(roh, "SELECT * FROM konto__klassenlehrkraft_kind WHERE id = ?", id);
  if (!r) throw new KlassenFehler("unbekannt", "Diesen Antrag gibt es nicht.");
  return r;
}

/** Bestätigen (nur Plattform-Admins, der Aufrufer hat das geprüft): aktiv bis 30.9. des Folgejahres, Name des Kindes weg */
export function bestaetigeEinzelkind(roh: KontoRoh, id: string, von: string, jetztMs: number): KindZeile {
  return inTransaktion(roh, () => {
    const jetzt = iso(jetztMs);
    const r = holeKind(roh, id);
    if (r.status !== "beantragt") throw new KlassenFehler("unbekannt", "Dieser Antrag ist nicht mehr offen.");
    schreibe(roh, "UPDATE konto__klassenlehrkraft_kind SET status = 'aktiv', bestaetigt_von = ?, gueltig_bis = ?, kind_name = NULL WHERE id = ?", zielPerson(roh, von), gueltigBisFuer(r.schuljahr), id);
    kontoAudit(roh, "einzelkind-recht-bestaetigt", zielPerson(roh, r.lehrkraft_person_id), { zahl: 1, zeit: jetzt, von: zielPerson(roh, von) });
    return liesKind(holeKind(roh, id));
  });
}

export function lehneEinzelkindAb(roh: KontoRoh, id: string, jetztMs: number, von: string): KindZeile {
  return inTransaktion(roh, () => {
    const jetzt = iso(jetztMs);
    const r = holeKind(roh, id);
    if (r.status !== "beantragt") throw new KlassenFehler("unbekannt", "Dieser Antrag ist nicht mehr offen.");
    schreibe(roh, "UPDATE konto__klassenlehrkraft_kind SET status = 'abgelehnt', gueltig_bis = ?, kind_name = NULL WHERE id = ?", jetzt, id);
    kontoAudit(roh, "einzelkind-recht-abgelehnt", zielPerson(roh, r.lehrkraft_person_id), { zahl: 1, zeit: jetzt, von: zielPerson(roh, von) });
    return liesKind(holeKind(roh, id));
  });
}

/** Widerruf (Plattform-Admins) oder, mit `nurEigene`, Rücknahme und Rücktritt der Lehrkraft (nur die eigene Zeile); `von` ist die handelnde Person */
export function beendeEinzelkind(roh: KontoRoh, id: string, jetztMs: number, von: string, opt: { nurEigene?: boolean } = {}): KindZeile {
  return inTransaktion(roh, () => {
    const jetzt = iso(jetztMs);
    const r = eine<KindRow>(roh, "SELECT * FROM konto__klassenlehrkraft_kind WHERE id = ?", id);
    if (!r || (r.status !== "beantragt" && r.status !== "aktiv") || (opt.nurEigene && zielPerson(roh, r.lehrkraft_person_id) !== zielPerson(roh, von))) {
      throw new KlassenFehler("unbekannt", "Diesen Eintrag gibt es nicht (mehr).");
    }
    schreibe(roh, "UPDATE konto__klassenlehrkraft_kind SET status = 'beendet', gueltig_bis = ?, kind_name = NULL WHERE id = ?", jetzt, id);
    if (r.status === "aktiv") kontoAudit(roh, "einzelkind-recht-beendet", zielPerson(roh, r.lehrkraft_person_id), { zahl: 1, zeit: jetzt, von: zielPerson(roh, von) });
    return liesKind(holeKind(roh, id));
  });
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Listen für die Oberfläche

export function eigeneKinderZeilen(roh: KontoRoh, personId: string): KindZeile[] {
  const ziel = zielPerson(roh, personId);
  return alle<KindRow>(roh, "SELECT * FROM konto__klassenlehrkraft_kind ORDER BY gesetzt_am DESC").filter((r) => zielPerson(roh, r.lehrkraft_person_id) === ziel).map(liesKind);
}

export interface OffenerAntrag {
  id: string;
  art: "klasse" | "einzelkind";
  gruppenKey: string | null;
  /** Schlüsselart der Klasse (uuid, act) neben dem Klassennamen */
  schluesselArt: "uuid" | "act" | "name" | null;
  klasseName: string | null;
  antragstellerName: string | null;
  kindName: string | null;
  begruendung: string | null;
  schuljahr: number;
  gesetztAm: string;
  verlaengerung: boolean;
  /** Plätze, die in der Klasse noch frei sind (0 bis 3) */
  platzFrei: number | null;
  quelle: KlQuelle | null;
  /** Konto-Person der antragstellenden Lehrkraft (nur serverintern für die Belege, geht nicht an die Oberfläche) */
  personId: string;
}

/** Offene Anträge für den Reiter „Konten“: nach Klasse gebündelt (Klassen zuerst, dann Einzelkinder), älteste zuerst */
export function offeneAntraege(roh: KontoRoh, jetztMs: number): OffenerAntrag[] {
  const jetzt = iso(jetztMs);
  const klassen = alle<KlRow>(roh, "SELECT * FROM konto__klassenlehrkraft WHERE status = 'beantragt' ORDER BY gruppen_key, gesetzt_am").map((r): OffenerAntrag => ({
    id: r.id, art: "klasse", gruppenKey: r.gruppen_key,
    schluesselArt: r.gruppen_key.startsWith("uuid:") ? "uuid" : r.gruppen_key.startsWith("act:") ? "act" : "name",
    klasseName: r.klasse_name ?? eine<{ name: string }>(roh, "SELECT name FROM konto__klasse WHERE gruppen_key = ?", r.gruppen_key)?.name ?? null,
    antragstellerName: r.antragsteller_name, kindName: null, begruendung: null, schuljahr: r.schuljahr, gesetztAm: r.gesetzt_am,
    verlaengerung: istVerlaengerung(roh, r), platzFrei: MAX_AKTIVE_JE_KLASSE - aktiveZeilenDerKlasse(roh, r.gruppen_key, jetzt).filter((z) => zielPerson(roh, z.personId) !== zielPerson(roh, r.person_id)).length,
    quelle: r.quelle, personId: r.person_id,
  }));
  const kinder = alle<KindRow>(roh, "SELECT * FROM konto__klassenlehrkraft_kind WHERE status = 'beantragt' ORDER BY gesetzt_am").map((r): OffenerAntrag => ({
    id: r.id, art: "einzelkind", gruppenKey: null, schluesselArt: null, klasseName: null, antragstellerName: null, kindName: r.kind_name, begruendung: r.begruendung,
    schuljahr: r.schuljahr, gesetztAm: r.gesetzt_am, verlaengerung: false, platzFrei: null, quelle: null, personId: r.lehrkraft_person_id,
  }));
  return [...klassen, ...kinder];
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Aufräumen

export interface KlassenleitungBereinigt {
  /** aktive Zeilen, deren gueltig_bis vorbei ist, jetzt beendet (Ende am 30.9.) */
  beendet: number;
  /** offene Anträge nach 30 Tagen, jetzt abgelehnt, Namen gelöscht */
  verfallen: number;
  /** beendete und abgelehnte Zeilen nach 180 Tagen gelöscht */
  geloescht: number;
}

/** Fristen der Klassenleitung (Plan 8.1): Ende am 30.9., offene Anträge nach 30 Tagen, beendete Zeilen nach 180 Tagen. Läuft in der Transaktion des Aufrufers oder allein. */
export function bereinigeKlassenleitung(roh: KontoRoh, jetztMs: number): KlassenleitungBereinigt {
  const jetzt = iso(jetztMs);
  const offenGrenze = iso(jetztMs - OFFEN_TAGE * 86_400_000);
  const loeschGrenze = iso(jetztMs - AUFBEWAHRUNG_TAGE * 86_400_000);
  const n = (r: { changes: number | bigint }) => Number(r.changes);
  const b: KlassenleitungBereinigt = { beendet: 0, verfallen: 0, geloescht: 0 };
  b.beendet += n(schreibe(roh, "UPDATE konto__klassenlehrkraft SET status = 'beendet' WHERE status = 'aktiv' AND (gueltig_bis IS NULL OR gueltig_bis < ?)", jetzt));
  b.beendet += n(schreibe(roh, "UPDATE konto__klassenlehrkraft_kind SET status = 'beendet' WHERE status = 'aktiv' AND (gueltig_bis IS NULL OR gueltig_bis < ?)", jetzt));
  b.verfallen += n(schreibe(roh, "UPDATE konto__klassenlehrkraft SET status = 'abgelehnt', gueltig_bis = ?, antragsteller_name = NULL, klasse_name = NULL WHERE status = 'beantragt' AND gesetzt_am < ?", jetzt, offenGrenze));
  b.verfallen += n(schreibe(roh, "UPDATE konto__klassenlehrkraft_kind SET status = 'abgelehnt', gueltig_bis = ?, kind_name = NULL WHERE status = 'beantragt' AND gesetzt_am < ?", jetzt, offenGrenze));
  // Namen nur bis zur Entscheidung: zur Sicherheit auch bei jeder entschiedenen Zeile nochmal leeren
  schreibe(roh, "UPDATE konto__klassenlehrkraft SET antragsteller_name = NULL, klasse_name = NULL WHERE status <> 'beantragt' AND (antragsteller_name IS NOT NULL OR klasse_name IS NOT NULL)");
  schreibe(roh, "UPDATE konto__klassenlehrkraft_kind SET kind_name = NULL WHERE status <> 'beantragt' AND kind_name IS NOT NULL");
  b.geloescht += n(schreibe(roh, "DELETE FROM konto__klassenlehrkraft WHERE status IN ('beendet', 'abgelehnt') AND COALESCE(gueltig_bis, bestaetigt_am, gesetzt_am) < ?", loeschGrenze));
  b.geloescht += n(schreibe(roh, "DELETE FROM konto__klassenlehrkraft_kind WHERE status IN ('beendet', 'abgelehnt') AND COALESCE(gueltig_bis, gesetzt_am) < ?", loeschGrenze));
  return b;
}
