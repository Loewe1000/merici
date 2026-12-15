// Seite „Schuljahr“, Server (Paket 18.5): jeder Punkt offen und erledigt rund um 31.7., 1.8. und 30.9., „nicht prüfbar“ statt einer falschen 0, nur lesend.
// Die Rechte der Route prüft mit-app/verwaltung-recht.test.ts. npx tsx --test packages/kern/server/tests/konto-schuljahr.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { beantrageKlasse, bestaetigeEinzelkind, beantrageEinzelkind, trageKlasseEin } from "../konto/klassenlehrkraft.ts";
import { sperren } from "../konto/operationen.ts";
import { kontoNachLogin, personDerFachPerson } from "../konto/personen.ts";
import { ferienEingetragen, schuljahrStand } from "../konto/schuljahr.ts";
import { setzeSchulEinstellung } from "../konto/schul-einstellung.ts";
import type { FerienRow } from "../../src/shared/ferien-types.ts";
import type { SchuljahrSchluessel } from "../../src/shared/verwaltung-types.ts";
import type { FachDatabase } from "../fach-db/fach-database.ts";
import { MIGRATION_VON } from "../merge/konten-nachweis.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon } from "./konto-hilfe.ts";

const ms = (s: string) => Date.parse(s);
const iso = (n: number) => new Date(n).toISOString();
const JULI = ms("2027-07-31T10:00:00.000Z");
const AUGUST = ms("2027-08-01T10:00:00.000Z");
const SEPT = ms("2027-09-30T10:00:00.000Z");
const DEZ = ms("2026-12-10T08:00:00.000Z");
const K7B = "uuid:k7b";
const K10A = "uuid:k10a";

let nr = 0;
const f = (from: string, to: string, name: string): FerienRow => ({ id: `f${nr++}`, from, to, name, source: "builtin", updatedAt: "2026-08-01T00:00:00.000Z" });
const FERIEN_26 = [f("2026-12-23", "2027-01-09", "Weihnachtsferien"), f("2027-07-08", "2027-08-18", "Sommerferien")];
const FERIEN_27 = [f("2027-12-23", "2028-01-08", "Weihnachtsferien"), f("2028-07-20", "2028-08-30", "Sommerferien")];

function welt(zeit = DEZ) {
  const mathe = fachMitKonto(neueGesamtdatei("schuljahr"), "mathe");
  const roh = rohVon(mathe);
  const login = (db: FachDatabase, userId: string, rolle: "teacher" | "student", wann: number) => {
    if (!db.prepare("SELECT 1 FROM users WHERE id = ?").get(userId)) legeFachPersonAn(db, userId, `Name ${userId}`, rolle);
    db.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(iso(wann), userId);
    kontoNachLogin(db, { userId, rolle, sub: `s-${userId}`, uuid: `u-${userId}` }, { env: KONTO_AN, jetzt: iso(wann) });
    return personDerFachPerson(roh, db.fach, userId)!;
  };
  const p = { admin: login(mathe, "ta", "teacher", zeit), l1: login(mathe, "l1", "teacher", zeit), k1: login(mathe, "k1", "student", zeit) };
  const klasse = (key: string, name: string, wann: number) =>
    roh.prepare("INSERT OR REPLACE INTO konto__klasse (gruppen_key, name, jahrgang, zuletzt_gesehen) VALUES (?, ?, 7, ?)").run(key, name, iso(wann));
  const ferien = (liste: FerienRow[]) => setzeSchulEinstellung(roh, { schluessel: "ferien", fach: "", wert: { land: "NI", liste }, person: p.admin, jetzt: iso(zeit) });
  const stand = (jetztMs: number, fachFerien?: () => FerienRow[]) => schuljahrStand(roh, { jetztMs, fachFerien });
  const punkt = (s: SchuljahrSchluessel, jetztMs: number, fachFerien?: () => FerienRow[]) => stand(jetztMs, fachFerien).punkte.find((x) => x.schluessel === s)!;
  return { mathe, roh, p, login, klasse, ferien, stand, punkt };
}
const kurz = (p: { stand: string; zahl: number | null }) => [p.stand, p.zahl];

test("Schuljahr: wechselt am 1.8., Reihenfolge der Punkte fest, höchstens Klassennamen in der Antwort", () => {
  const w = welt();
  assert.equal(w.stand(JULI).schuljahr, 2026);
  assert.equal(w.stand(AUGUST).schuljahr, 2027);
  assert.equal(w.stand(SEPT).schuljahr, 2027);
  assert.deepEqual(w.stand(DEZ).punkte.map((p) => p.schluessel), ["ferien-laufend", "ferien-naechstes", "antraege", "klassenleitung-endet", "klassen-ohne-leitung", "einzelkind-endet", "ohne-anmeldung"]);
  const text = JSON.stringify(w.stand(AUGUST));
  for (const id of [...Object.values(w.p), "Name l1", "Name k1", "u-k1"]) assert.ok(!text.includes(id), id);
});

test("Ferien: laufendes und nächstes Schuljahr, der Wechsel am 1.8. macht aus dem nächsten das laufende; ohne Liste nicht prüfbar", () => {
  const w = welt();
  assert.equal(ferienEingetragen(FERIEN_26, 2026), true);
  assert.equal(ferienEingetragen([FERIEN_26[0]!], 2026), false, "ohne Sommerferien unvollständig");
  assert.equal(ferienEingetragen([], 2026), false);
  assert.deepEqual(kurz(w.punkt("ferien-laufend", JULI)), ["nicht-pruefbar", null]);
  assert.deepEqual(kurz(w.punkt("ferien-laufend", JULI, () => FERIEN_26)), ["erledigt", 0], "solange es keine gemeinsame Liste gibt, zählt die des Wurzel-Fachs");
  w.ferien(FERIEN_26);
  assert.deepEqual([kurz(w.punkt("ferien-laufend", JULI)), kurz(w.punkt("ferien-naechstes", JULI))], [["erledigt", 0], ["offen", 1]]);
  assert.deepEqual([kurz(w.punkt("ferien-laufend", AUGUST)), w.punkt("ferien-laufend", AUGUST).schuljahr], [["offen", 1], 2027]);
  w.ferien([...FERIEN_26, ...FERIEN_27]);
  assert.deepEqual([kurz(w.punkt("ferien-laufend", AUGUST)), kurz(w.punkt("ferien-laufend", SEPT)), kurz(w.punkt("ferien-naechstes", SEPT))], [["erledigt", 0], ["erledigt", 0], ["offen", 1]]);
  w.roh.prepare("UPDATE konto__schul_einstellung SET wert = 'kaputt' WHERE schluessel = 'ferien'").run();
  assert.deepEqual(kurz(w.punkt("ferien-laufend", JULI)), ["nicht-pruefbar", null]);
});

test("Anträge: offene zählen, Verlängerungen ab dem 1.8. eigens", () => {
  const w = welt();
  w.klasse(K7B, "7b", DEZ);
  w.klasse(K10A, "10a", DEZ);
  assert.deepEqual(kurz(w.punkt("antraege", JULI)), ["erledigt", 0]);
  trageKlasseEin(w.roh, { personId: w.p.l1, gruppenKey: K7B, von: w.p.admin, jetzt: DEZ });
  beantrageKlasse(w.roh, { personId: w.p.l1, gruppenKey: K7B, antragstellerName: "Lena", jetzt: AUGUST });
  beantrageKlasse(w.roh, { personId: w.p.l1, gruppenKey: K10A, antragstellerName: "Lena", jetzt: AUGUST });
  const p = w.punkt("antraege", AUGUST + 1000);
  assert.deepEqual([...kurz(p), p.verlaengerungen], ["offen", 2, 1]);
});

test("Klassenleitungen mit Ende in 60 Tagen: am 31.7. noch nicht, vom 1.8. bis zum 30.9. ja, danach nicht mehr", () => {
  const w = welt();
  w.klasse(K7B, "7b", DEZ);
  trageKlasseEin(w.roh, { personId: w.p.l1, gruppenKey: K7B, von: w.p.admin, jetzt: DEZ });
  assert.deepEqual(kurz(w.punkt("klassenleitung-endet", JULI)), ["erledigt", 0], "61 Tage vor dem Ende");
  const p = w.punkt("klassenleitung-endet", AUGUST + 86_400_000);
  assert.deepEqual([...kurz(p), p.klassen], ["offen", 1, ["7b"]]);
  assert.deepEqual(kurz(w.punkt("klassenleitung-endet", SEPT)), ["offen", 1]);
  assert.deepEqual(kurz(w.punkt("klassenleitung-endet", SEPT + 86_400_000)), ["erledigt", 0]);
});

test("Klassen ohne Klassenleitung: nur in diesem Schuljahr gesehene, nur ankreuzbare; noch keine gesehen heißt nicht prüfbar", () => {
  const w = welt();
  w.klasse(K7B, "7b", DEZ);
  w.klasse(K10A, "10a", DEZ);
  w.klasse("csv:klasse", "Von Hand", DEZ);
  const p = w.punkt("klassen-ohne-leitung", JULI);
  assert.deepEqual([...kurz(p), p.klassen], ["offen", 2, ["7b", "10a"]]);
  trageKlasseEin(w.roh, { personId: w.p.l1, gruppenKey: K7B, von: w.p.admin, jetzt: DEZ });
  trageKlasseEin(w.roh, { personId: w.p.l1, gruppenKey: K10A, von: w.p.admin, jetzt: DEZ });
  assert.deepEqual(kurz(w.punkt("klassen-ohne-leitung", JULI)), ["erledigt", 0]);
  const neu = w.punkt("klassen-ohne-leitung", AUGUST);
  assert.deepEqual([...kurz(neu), neu.grund], ["nicht-pruefbar", null, "keine-klassen"]);
  w.klasse(K7B, "8b", AUGUST);
  assert.deepEqual(kurz(w.punkt("klassen-ohne-leitung", SEPT)), ["erledigt", 0], "die alte Klassenleitung gilt bis zum 30.9.");
  assert.deepEqual(w.punkt("klassen-ohne-leitung", SEPT + 86_400_000).klassen, ["8b"]);
});

test("Rechte an einzelnen Kindern: nur die Zahl, Ende in 60 Tagen", () => {
  const w = welt();
  const a = beantrageEinzelkind(w.roh, { lehrkraftPersonId: w.p.l1, kindPersonId: w.p.k1, begruendung: "Kurs", kindName: "Kim", jetzt: DEZ });
  bestaetigeEinzelkind(w.roh, a.id, w.p.admin, DEZ);
  assert.deepEqual(kurz(w.punkt("einzelkind-endet", JULI)), ["erledigt", 0]);
  const p = w.punkt("einzelkind-endet", SEPT);
  assert.deepEqual([...kurz(p), p.klassen], ["offen", 1, undefined]);
});

test("Ohne Anmeldung seit dem 1.8.: je Rolle, eine laufende Sitzung zählt als Aktivität, Gesperrte nicht; fehlt eine Fach-Tabelle, nicht prüfbar", () => {
  const w = welt();
  assert.deepEqual(kurz(w.punkt("ohne-anmeldung", JULI)), ["erledigt", 0]);
  const p = w.punkt("ohne-anmeldung", AUGUST);
  assert.deepEqual([...kurz(p), p.rollen], ["offen", 3, { lehrkraefte: 2, kinder: 1 }]);
  // l1 bleibt angemeldet (nur renewed_at läuft weiter), die Administration meldet sich neu an
  w.mathe.prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES ('h1', 'l1', ?, ?, ?)").run(iso(DEZ), iso(SEPT + 1e9), iso(AUGUST));
  w.login(w.mathe, "ta", "teacher", AUGUST);
  assert.deepEqual(w.punkt("ohne-anmeldung", SEPT).rollen, { lehrkraefte: 0, kinder: 1 });
  sperren(w.roh, w.p.k1);
  assert.deepEqual(kurz(w.punkt("ohne-anmeldung", SEPT)), ["erledigt", 0]);
  w.roh.prepare("UPDATE konto__zuordnung SET fach = 'physik' WHERE user_id = 'l1'").run();
  assert.deepEqual(kurz(w.punkt("ohne-anmeldung", SEPT)), ["nicht-pruefbar", null]);
});

test("Ohne Anmeldung: Zuordnungen aus einem Lauf oder von Hand sind keine Anmeldung, ihr Zeitpunkt macht niemanden aktiv; eine Zuordnung aus einer Anmeldung zählt", () => {
  const w = welt(ms("2026-03-01T08:00:00.000Z"));
  const setze = (von: string | null) => w.roh.prepare("UPDATE konto__zuordnung SET created_at = '2026-12-01T08:00:00.000Z', created_by = ?").run(von);
  for (const von of [MIGRATION_VON, "konten-import", "konten-wiederanwenden", w.p.admin]) {
    setze(von);
    const p = w.punkt("ohne-anmeldung", ms("2026-12-15T08:00:00.000Z"));
    assert.deepEqual([...kurz(p), p.rollen], ["offen", 3, { lehrkraefte: 2, kinder: 1 }], von);
  }
  setze(null);
  assert.deepEqual(kurz(w.punkt("ohne-anmeldung", ms("2026-12-15T08:00:00.000Z"))), ["erledigt", 0]);
});

test("Nur lesend: der Stand läuft auch auf einer Verbindung, die nicht schreiben darf", () => {
  const w = welt();
  w.klasse(K7B, "7b", DEZ);
  w.ferien(FERIEN_26);
  w.roh.exec("PRAGMA query_only = ON");
  assert.deepEqual(w.stand(DEZ).punkte.filter((p) => p.stand === "nicht-pruefbar"), []);
  w.roh.exec("PRAGMA query_only = OFF");
});
