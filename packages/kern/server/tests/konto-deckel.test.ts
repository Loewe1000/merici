// Deckel für alte Fach-Sitzungen (server/konto/deckel.ts, Plan 2.3 Nr. 4): Stichtag je Fach nur mit KONTO_SITZUNG=an und nie überschrieben,
// Deckel nur für gleitende Sitzungen ohne Zuordnung von Personen, die eine Zuordnung bekommen könnten, gestaffelter Rollout je Fach,
// Schalter aus ohne Wirkung.
//   npx tsx --test packages/kern/server/tests/konto-deckel.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { DECKEL_TAGE, deckelBevorstehend, einschaltstichtag, fachSitzungGedeckelt, merkeEinschaltstichtag, zuordnungMoeglich } from "../konto/deckel.ts";
import { kontoNachLogin } from "../konto/personen.ts";
import { ensureKontoSchema } from "../konto/schema.ts";
import { kontoKontext } from "../konto/sitzung.ts";
import { KONTO_AN, fachMitKonto, fachVerbindung, legeFachPersonAn, neueGesamtdatei, rohVon } from "./konto-hilfe.ts";

const SITZUNG_AN = { ...KONTO_AN, KONTO_SITZUNG: "an" };
const SITZUNG_AUS = { ...KONTO_AN, KONTO_SITZUNG: "aus" };
const TAG = 24 * 60 * 60 * 1000;
const STICHTAG = "2026-12-01T08:00:00.000Z";
const VORHER = "2026-11-01T08:00:00.000Z";
const NACH_DECKEL = Date.parse(STICHTAG) + (DECKEL_TAGE + 1) * TAG;
const VOR_DECKEL = Date.parse(STICHTAG) + (DECKEL_TAGE - 1) * TAG;

function welt() {
  const datei = neueGesamtdatei("deckel");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  mathe.exec("ALTER TABLE users ADD COLUMN origin TEXT; ALTER TABLE users ADD COLUMN iserv_uuid TEXT");
  legeFachPersonAn(mathe, "iserv-kind");
  mathe.prepare("UPDATE users SET sub = 'sub-1' WHERE id = 'iserv-kind'").run();
  legeFachPersonAn(mathe, "code-kind");
  legeFachPersonAn(mathe, "lokal");
  mathe.prepare("UPDATE users SET origin = 'local', sub = 'x' WHERE id = 'lokal'").run();
  legeFachPersonAn(mathe, "zugeordnet");
  mathe.prepare("UPDATE users SET sub = 'sub-2' WHERE id = 'zugeordnet'").run();
  kontoNachLogin(mathe, { userId: "zugeordnet", rolle: "student", sub: "sub-2", uuid: null }, { env: KONTO_AN, jetzt: VORHER });
  merkeEinschaltstichtag(rohVon(mathe), "mathe", STICHTAG);
  return { datei, mathe, physik };
}

const zeile = (db: ReturnType<typeof welt>["mathe"], userId: string, angelegt = VORHER, sliding = 1) => ({
  userId, angelegt, sliding, user: db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as Record<string, unknown>,
});

test("Stichtag: nur beim Start mit KONTO_SITZUNG=an, je Fach, nie überschrieben", () => {
  const datei = neueGesamtdatei("deckel-stichtag");
  const mathe = fachVerbindung(datei, "mathe");
  assert.equal(ensureKontoSchema(mathe, SITZUNG_AUS, () => {}), true);
  assert.equal(einschaltstichtag(rohVon(mathe), "mathe"), null, "Schicht an, Sitzung aus: kein Stichtag");
  ensureKontoSchema(mathe, SITZUNG_AN, () => {});
  const erster = einschaltstichtag(rohVon(mathe), "mathe");
  assert.ok(erster);
  assert.equal(merkeEinschaltstichtag(rohVon(mathe), "mathe", "2030-01-01T00:00:00.000Z"), false);
  ensureKontoSchema(mathe, SITZUNG_AN, () => {});
  assert.equal(einschaltstichtag(rohVon(mathe), "mathe"), erster, "ein zweiter Start schiebt den Deckel nicht weiter");
  assert.equal(einschaltstichtag(rohVon(mathe), "physik"), null, "der Stichtag gilt je Fach");
});

test("Startzeile: Datum des Deckels, solange er bevorsteht; beim ersten Start und bei jedem weiteren genannt", () => {
  const datei = neueGesamtdatei("deckel-datum");
  const mathe = fachVerbindung(datei, "mathe");
  const zeilen: string[] = [];
  ensureKontoSchema(mathe, SITZUNG_AN, (z) => zeilen.push(z));
  ensureKontoSchema(mathe, SITZUNG_AN, (z) => zeilen.push(z));
  const ab = deckelBevorstehend(rohVon(mathe), "mathe");
  assert.match(ab ?? "", /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(zeilen.some((z) => z.includes("Einschaltstichtag") && z.includes(`am ${ab}`)), zeilen.join("\n"));
  assert.ok(zeilen.some((z) => z.includes(`Am ${ab} laufen alte Fach-Sitzungen`)), zeilen.join("\n"));
  const stichtag = Date.parse(einschaltstichtag(rohVon(mathe), "mathe")!);
  assert.equal(deckelBevorstehend(rohVon(mathe), "mathe", stichtag + DECKEL_TAGE * 86_400_000), null, "vorbei: keine Zeile mehr");
  assert.equal(deckelBevorstehend(rohVon(mathe), "physik"), null, "ohne Stichtag nichts");
});

test("Stichtag: ohne Konto-Schicht entsteht nichts", () => {
  const datei = neueGesamtdatei("deckel-aus");
  const mathe = fachVerbindung(datei, "mathe");
  assert.equal(ensureKontoSchema(mathe, { KONTO_SITZUNG: "an", FAECHER: KONTO_AN.FAECHER }, () => {}), false);
  assert.equal(rohVon(mathe).prepare("SELECT count(*) AS n FROM sqlite_master WHERE name LIKE 'konto\\_\\_%' ESCAPE '\\'").get()!.n, 0);
});

test("Deckel: alte gleitende Sitzung eines IServ-Kindes ohne Zuordnung läuft nach Stichtag plus 30 Tagen ab, vorher nicht", () => {
  const w = welt();
  const k = kontoKontext(w.mathe, false, SITZUNG_AN)!;
  assert.equal(fachSitzungGedeckelt(k, zeile(w.mathe, "iserv-kind"), VOR_DECKEL), false);
  assert.equal(fachSitzungGedeckelt(k, zeile(w.mathe, "iserv-kind"), NACH_DECKEL), true);
  // nach dem Stichtag entstanden (neue Anmeldung): kein Deckel
  assert.equal(fachSitzungGedeckelt(k, zeile(w.mathe, "iserv-kind", "2026-12-02T08:00:00.000Z"), NACH_DECKEL), false);
});

test("Deckel: ausgenommen sind feste Sitzungen, Personen ohne Kennung, lokale Admins und Personen mit Zuordnung", () => {
  const w = welt();
  const k = kontoKontext(w.mathe, false, SITZUNG_AN)!;
  assert.equal(fachSitzungGedeckelt(k, zeile(w.mathe, "iserv-kind", VORHER, 0), NACH_DECKEL), false, "feste Sitzung (Code)");
  assert.equal(fachSitzungGedeckelt(k, zeile(w.mathe, "code-kind"), NACH_DECKEL), false, "ohne Kennung");
  assert.equal(fachSitzungGedeckelt(k, zeile(w.mathe, "lokal"), NACH_DECKEL), false, "lokaler Admin");
  assert.equal(fachSitzungGedeckelt(k, zeile(w.mathe, "zugeordnet"), NACH_DECKEL), false, "mit Zuordnung (Marke und Sperre erreichen sie)");
});

test("Deckel: Verwaltungsanbieter (user_identities) ist ausgenommen", () => {
  const w = welt();
  w.mathe.exec("CREATE TABLE user_identities (user_id TEXT NOT NULL, provider_id TEXT, subject TEXT)");
  w.mathe.prepare("INSERT INTO user_identities (user_id, provider_id, subject) VALUES ('iserv-kind', 'p', 's')").run();
  assert.equal(zuordnungMoeglich(w.mathe, zeile(w.mathe, "iserv-kind").user), false);
});

test("Deckel: mit KONTO_SITZUNG=aus im Fach und ohne Stichtag des eigenen Fachs (gestaffelter Rollout) wirkt er nicht", () => {
  const w = welt();
  const aus = kontoKontext(w.mathe, false, SITZUNG_AUS)!;
  assert.equal(fachSitzungGedeckelt(aus, zeile(w.mathe, "iserv-kind"), NACH_DECKEL), false);
  // Physik hat (noch) keinen Stichtag: Der von Mathe gilt dort nicht
  w.physik.exec("ALTER TABLE users ADD COLUMN origin TEXT; ALTER TABLE users ADD COLUMN iserv_uuid TEXT");
  legeFachPersonAn(w.physik, "iserv-kind");
  w.physik.prepare("UPDATE users SET sub = 'sub-1' WHERE id = 'iserv-kind'").run();
  const physik = kontoKontext(w.physik, false, SITZUNG_AN)!;
  const pz = { userId: "iserv-kind", angelegt: VORHER, sliding: 1, user: w.physik.prepare("SELECT * FROM users WHERE id = 'iserv-kind'").get() as Record<string, unknown> };
  assert.equal(fachSitzungGedeckelt(physik, pz, NACH_DECKEL), false);
  // Physik später eingeschaltet: Sitzungen von zwischen den beiden Stichtagen sind gedeckelt, aber erst 30 Tage nach dem eigenen Stichtag
  const spaeter = "2027-01-15T08:00:00.000Z";
  merkeEinschaltstichtag(rohVon(w.physik), "physik", spaeter);
  const zwischen = { ...pz, angelegt: "2026-12-20T08:00:00.000Z" };
  assert.equal(fachSitzungGedeckelt(physik, zwischen, NACH_DECKEL), false, "nicht sofort ungültig");
  assert.equal(fachSitzungGedeckelt(physik, zwischen, Date.parse(spaeter) + (DECKEL_TAGE + 1) * TAG), true);
});
