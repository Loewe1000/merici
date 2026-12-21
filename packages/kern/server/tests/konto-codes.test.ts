// Anmeldecodes der Konto-Person (server/konto/codes.ts, Plan einheitliche Anmeldung, Paket 15 neu gefasst am 15.12.2026): Code aus Mathe öffnet
// Physik, zwei Lehrkräfte stellen aus und beide Codes gelten, „neu ausstellen“ trifft nur den eigenen, eine Lehrkraft zieht keinen fremden
// zurück, Admin und Sperre ziehen alle zurück und die Sitzungen daraus enden, kein Fach ohne Zuordnung, keine Rolle Lehrkraft, Ablauf zum
// Schuljahresende, „Abmelden überall“ lässt Codes gültig, Löschkette, Sicht der Lehrkraft ohne fremde Namen, Schalter aus.
// Temporäre Gesamtdatei mit drei Fach-Verbindungen, ohne @app.
//   npx tsx --test packages/kern/server/tests/konto-codes.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { Hono } from "hono";
import { kontoNachLogin } from "../konto/personen.ts";
import { abmeldeMarke, sperren, trennen, zusammenfuehren } from "../konto/operationen.ts";
import { zielPerson } from "../konto/personen.ts";
import { HttpError } from "../errors.ts";
import { loescheKontoSpuren } from "../konto/loeschkette.ts";
import {
  beendeFachCodeSitzungen, codeFachSitzungVerworfen, gueltigeKontoCodes, kindPerson, kontoCodeAblauf, kontoCodesDerKinder, loeseKontoCodeEin, merkeCodeFachSitzung,
  stelleKontoCodeAus, zeigeEigeneKontoCodes, zieheAlleKontoCodesZurueck, zieheEigeneKontoCodesZurueck,
} from "../konto/codes.ts";
import { entscheideZugang, kontoKontext, legeKontoSitzungAn, loescheAbgelaufeneKontoSitzungen, type FachZeileInfo, type KontoKontext, type Zugang } from "../konto/sitzung.ts";
import { stilleStartPruefen } from "../konto/stille-anmeldung.ts";
import { werfeKeineZuordnung } from "../konto/routen.ts";
import { ensureKontoSchema } from "../konto/schema.ts";
import { KONTO_AN, fachMitKonto, fachVerbindung, legeFachPersonAn, neueGesamtdatei, rohVon, zahl, zeilen } from "./konto-hilfe.ts";
import type { FachDatabase } from "../fach-db/fach-database.ts";

const GEHEIM = "test-geheimnis-der-codes-0123456789abcdef";
const ENV = { ...KONTO_AN, KONTO_SITZUNG: "an", KONTO_CODE_GEHEIMNIS: GEHEIM };
const T0 = new Date("2026-12-15T09:00:00.000Z");
const STUNDE = 60 * 60 * 1000;

/**
 * Drei Fächer. Kind „kid“: in Mathe und Physik zugeordnet (eine Person), in Informatik nicht. Lehrkräfte: „t1“ (Mathe), „t2“ (Physik).
 * „lk“: eine Lehrkraft in Mathe mit Konto-Person. „ohne“: Mathe-Kind ohne Zuordnung (nie über den Anbieter angemeldet).
 */
function welt() {
  const datei = neueGesamtdatei("codes");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  const informatik = fachMitKonto(datei, "informatik");
  legeFachPersonAn(mathe, "kid");
  legeFachPersonAn(mathe, "ohne");
  legeFachPersonAn(mathe, "t1", "Lehrkraft Eins", "teacher");
  legeFachPersonAn(mathe, "lk", "Lehrkraft Konto", "teacher");
  legeFachPersonAn(physik, "kid-p");
  legeFachPersonAn(physik, "t2", "Lehrkraft Zwei", "teacher");
  legeFachPersonAn(informatik, "kid-i");
  const jetzt = T0.toISOString();
  kontoNachLogin(mathe, { userId: "kid", rolle: "student", sub: "sub-kid", uuid: "uuid-kid" }, { env: KONTO_AN, jetzt });
  kontoNachLogin(physik, { userId: "kid-p", rolle: "student", sub: "sub-kid", uuid: "uuid-kid" }, { env: KONTO_AN, jetzt });
  kontoNachLogin(mathe, { userId: "lk", rolle: "teacher", sub: "sub-lk", uuid: "uuid-lk" }, { env: KONTO_AN, jetzt });
  const roh = rohVon(mathe);
  const person = (rohVon(mathe).prepare("SELECT person_id FROM konto__zuordnung WHERE fach = 'mathe' AND user_id = 'kid'").get() as { person_id: string }).person_id;
  const k = (db: FachDatabase): KontoKontext => kontoKontext(db, false, ENV)!;
  return { datei, mathe, physik, informatik, roh, person, k };
}

/** Konto-Sitzung per Code über eine kleine Route (Cookie wie im Betrieb); liefert „name=wert“ */
async function codeSitzung(db: FachDatabase, personId: string, code: { codeId: string | null; bis?: string; fachCode?: string | null }, jetzt = T0.getTime()) {
  const a = new Hono();
  let ok = false;
  a.post("/an", (c) => { ok = legeKontoSitzungAn(db, c, personId, { secure: false, env: ENV, jetzt, code }); return c.text("x"); });
  const r = await a.request("/an", { method: "POST" });
  const setCookie = r.headers.get("set-cookie");
  return { ok, setCookie, cookie: setCookie ? setCookie.split(";")[0] : "" };
}

/** entscheideZugang im Fach `db` für das Cookie und eine optionale Fach-Zeile */
async function zugang(db: FachDatabase, cookie: string, zeile: FachZeileInfo | null = null, jetzt = T0.getTime() + 1000): Promise<Zugang> {
  const a = new Hono();
  a.get("/z", (c) => c.json({ ...entscheideZugang(kontoKontext(db, false, ENV)!, c, zeile, jetzt), sitzung: undefined }));
  return (await (await a.request("/z", { headers: cookie ? { cookie } : {} })).json()) as Zugang;
}

/** Code einlösen und daraus eine Konto-Sitzung im Fach `db` ausstellen */
async function anmelden(_w: ReturnType<typeof welt>, db: FachDatabase, code: string, jetzt = T0) {
  const e = loeseKontoCodeEin(kontoKontext(db, false, ENV)!, code.replace(/-/g, ""), jetzt);
  assert.ok(e, "Code gilt");
  const s = await codeSitzung(db, e.personId, { codeId: e.codeId, bis: e.laeuftAb }, jetzt.getTime());
  assert.ok(s.ok);
  return { ...e, cookie: s.cookie };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Ausstellen, Einlösen, Fächer

test("Code aus Mathe öffnet Physik: eine Konto-Sitzung, in jedem Fach mit Zuordnung als Kind die Fach-Person, nie ein Fach ohne Zuordnung", async () => {
  const w = welt();
  const code = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!;
  assert.match(code.code, /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/, "12 Zeichen in Vierergruppen");
  // eingelöst in Physik (Startseite fragt irgendein Fach)
  const { cookie, codeId } = await anmelden(w, w.physik, code.code);
  assert.deepEqual(await zugang(w.physik, cookie), { verwende: "konto", userId: "kid-p", verwirfFach: false, code: { codeId, fachCode: null, bis: zeilen(w.roh, "SELECT expires_at FROM konto__sitzung")[0].expires_at } });
  const mathe = await zugang(w.mathe, cookie);
  assert.equal(mathe.verwende, "konto");
  assert.equal((mathe as { userId: string }).userId, "kid");
  assert.equal((await zugang(w.informatik, cookie)).verwende, "keinen", "kein Fach ohne Zuordnung");
  assert.equal(zahl(w.roh, "konto__zuordnung WHERE fach = 'informatik'"), 0, "ein Code legt nie eine Zuordnung an");
  // die Code-Sitzung ist fest und dauert höchstens 12 Stunden
  const s = zeilen(w.roh, "SELECT sliding, per_code, code_id, uuid, created_at, expires_at FROM konto__sitzung")[0];
  assert.equal(s.sliding, 0);
  assert.equal(s.per_code, 1);
  assert.equal(s.code_id, codeId);
  assert.equal(s.uuid, null);
  assert.equal(Date.parse(String(s.expires_at)) - Date.parse(String(s.created_at)), 12 * STUNDE);
  // nach 12 Stunden nichts mehr
  assert.equal((await zugang(w.mathe, cookie, null, T0.getTime() + 12 * STUNDE + 1)).verwende, "keinen");
});

test("Code-Sitzung: keine stille Anmeldung und kein „Fach öffnen“ in einem Fach ohne Zuordnung", async () => {
  const w = welt();
  const { cookie } = await anmelden(w, w.mathe, stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!.code);
  // die Spalten der stillen Anmeldung gibt es (sonst wäre das Nein ein anderes)
  w.informatik.exec("CREATE TABLE IF NOT EXISTS oidc_flows (id TEXT PRIMARY KEY, created_at TEXT)");
  assert.ok(ensureKontoSchema(w.informatik, KONTO_AN));
  const a = new Hono();
  a.get("/stille", (c) => c.json(stilleStartPruefen(w.informatik, false, c, ENV, T0.getTime() + 1000)));
  a.get("/me", (c) => { werfeKeineZuordnung(w.informatik, c, false, ENV); return c.json({ ok: true }); });
  const stille = (await (await a.request("/stille", { headers: { cookie } })).json()) as { ok: boolean; grund?: string };
  assert.deepEqual(stille, { ok: false, grund: "code" });
  assert.deepEqual(await (await a.request("/me", { headers: { cookie } })).json(), { ok: true }, "kein 401 no-assignment, das Fach antwortet wie ohne Anmeldung");
});

test("keine Rolle Lehrkraft: kein Code für Lehrkräfte, eine Code-Sitzung öffnet nie eine Lehrkraft-Zeile, Kinder ohne Zuordnung bekommen keinen", async () => {
  const w = welt();
  assert.equal(kindPerson(w.k(w.mathe), "lk"), null);
  assert.equal(stelleKontoCodeAus(w.k(w.mathe), "lk", "t1", T0), null, "Lehrkraft mit Konto-Person: kein Code");
  assert.equal(stelleKontoCodeAus(w.k(w.mathe), "ohne", "t1", T0), null, "Kind ohne Zuordnung: kein Code");
  assert.equal(zahl(w.roh, "konto__login_code"), 0);
  // eine Code-Sitzung der Lehrkraft-Person (von Hand angelegt) öffnet trotzdem nichts
  const personL = (w.roh.prepare("SELECT person_id FROM konto__zuordnung WHERE user_id = 'lk'").get() as { person_id: string }).person_id;
  const { cookie } = await codeSitzung(w.mathe, personL, { codeId: null });
  assert.equal((await zugang(w.mathe, cookie)).verwende, "keinen");
  // ein Code einer Person, die nur als Lehrkraft zugeordnet ist, lässt sich nicht einlösen
  const kind = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!;
  w.roh.prepare("UPDATE konto__login_code SET person_id = ? WHERE id = ?").run(personL, kind.id);
  assert.equal(loeseKontoCodeEin(w.k(w.mathe), kind.code.replace(/-/g, ""), T0), null);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Mehrere Lehrkräfte, eigene und fremde Codes

test("zwei Lehrkräfte stellen aus: beide Codes gelten nebeneinander; „neu ausstellen“ trifft nur den eigenen", async () => {
  const w = welt();
  const eins = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!;
  const zwei = stelleKontoCodeAus(w.k(w.physik), "kid-p", "t2", T0)!;
  assert.ok(loeseKontoCodeEin(w.k(w.mathe), eins.code.replace(/-/g, ""), T0));
  assert.ok(loeseKontoCodeEin(w.k(w.mathe), zwei.code.replace(/-/g, ""), T0));
  assert.equal(gueltigeKontoCodes(w.roh, w.person, T0.toISOString()), 2);
  // t1 stellt neu aus: sein alter Code gilt nicht mehr, der von t2 schon, und die Sitzung aus dem alten endet
  const { cookie } = await anmelden(w, w.mathe, eins.code);
  const neu = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", new Date(T0.getTime() + 1000))!;
  assert.notEqual(neu.code, eins.code);
  assert.equal(loeseKontoCodeEin(w.k(w.mathe), eins.code.replace(/-/g, ""), T0), null, "eigener alter Code zurückgezogen");
  assert.ok(loeseKontoCodeEin(w.k(w.mathe), zwei.code.replace(/-/g, ""), T0), "fremder Code gilt weiter");
  assert.ok(loeseKontoCodeEin(w.k(w.mathe), neu.code.replace(/-/g, ""), T0));
  assert.equal((await zugang(w.mathe, cookie)).verwende, "keinen", "Sitzung aus dem alten Code beendet");
  assert.equal(gueltigeKontoCodes(w.roh, w.person, T0.toISOString()), 2, "höchstens ein gültiger Code je Kind und Lehrkraft");
});

test("eine Lehrkraft kann einen fremden Code nicht zurückziehen und nicht anzeigen; sie sieht nur Zahl und Fächer weiterer Codes", () => {
  const w = welt();
  const eigen = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!;
  const fremd = stelleKontoCodeAus(w.k(w.physik), "kid-p", "t2", T0)!;
  assert.equal(zieheEigeneKontoCodesZurueck(w.k(w.mathe), "t1", ["kid"], [fremd.id], T0), 0, "fremde id: nichts");
  assert.equal(zieheEigeneKontoCodesZurueck(w.k(w.mathe), "t1", ["kid"], undefined, T0), 1, "ohne ids: nur der eigene");
  assert.equal(loeseKontoCodeEin(w.k(w.mathe), eigen.code.replace(/-/g, ""), T0), null);
  assert.ok(loeseKontoCodeEin(w.k(w.mathe), fremd.code.replace(/-/g, ""), T0), "fremder Code gilt weiter");
  // Sicht: t1 (Mathe) sieht einen weiteren Code (Physik), ohne wer ihn ausgestellt hat; anzeigen nur den eigenen
  const zwei = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!;
  const sicht = kontoCodesDerKinder(w.k(w.mathe), "t1", ["kid", "ohne"], T0);
  assert.equal(sicht.get("kid")!.eigener!.id, zwei.id);
  assert.deepEqual(sicht.get("kid")!.weitere, { anzahl: 1, faecher: ["physik"] });
  assert.deepEqual(sicht.get("ohne"), { moeglich: false, eigener: null, weitere: { anzahl: 0, faecher: [] } });
  assert.doesNotMatch(JSON.stringify([...sicht]), /t2|Lehrkraft Zwei/, "kein Hinweis auf die andere Lehrkraft");
  const gezeigt = zeigeEigeneKontoCodes(w.k(w.mathe), "t1", ["kid"], undefined, T0);
  assert.deepEqual(gezeigt.codes.map((c) => c.code), [zwei.code]);
  assert.deepEqual(zeigeEigeneKontoCodes(w.k(w.mathe), "t1", ["kid"], [fremd.id], T0).codes, [], "fremden Code nie anzeigen");
  // dieselbe Lehrkraft in einem anderen Fach ist eine andere ausstellende Stelle
  assert.equal(zeigeEigeneKontoCodes(w.k(w.physik), "t1", ["kid-p"], undefined, T0).codes.length, 0);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Zurückziehen durch Admin und Sperre, Sitzungen enden

test("Admin zieht alle Codes zurück: beide gelten nicht mehr, Konto-Sitzungen daraus enden, Fach-Sitzungen daraus werden verworfen", async () => {
  const w = welt();
  const eins = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!;
  const zwei = stelleKontoCodeAus(w.k(w.physik), "kid-p", "t2", T0)!;
  const a = await anmelden(w, w.mathe, eins.code);
  const b = await anmelden(w, w.physik, zwei.code);
  // eine Fach-Sitzung in Physik, entstanden aus der Code-Sitzung (loadSession vermerkt sie)
  const fachHash = crypto.randomBytes(32).toString("hex");
  merkeCodeFachSitzung(w.k(w.physik), fachHash, b.codeId, new Date(T0.getTime() + 12 * STUNDE).toISOString());
  assert.equal(codeFachSitzungVerworfen(w.k(w.physik), fachHash), false);
  const zeile = { userId: "kid-p", angelegt: new Date(T0.getTime() + 500).toISOString(), idHash: fachHash };
  assert.equal((await zugang(w.physik, "", zeile)).verwende, "fach");

  w.roh.exec("BEGIN IMMEDIATE");
  const zahlZurueck = zieheAlleKontoCodesZurueck(w.roh, w.person, { jetzt: new Date(T0.getTime() + 2000).toISOString(), audit: true });
  w.roh.exec("COMMIT");
  assert.equal(zahlZurueck, 2);
  assert.equal(loeseKontoCodeEin(w.k(w.mathe), eins.code.replace(/-/g, ""), T0), null);
  assert.equal(loeseKontoCodeEin(w.k(w.mathe), zwei.code.replace(/-/g, ""), T0), null);
  assert.equal(zahl(w.roh, "konto__sitzung"), 0, "Konto-Sitzungen aus den Codes gelöscht");
  assert.equal((await zugang(w.mathe, a.cookie)).verwende, "keinen");
  assert.equal(codeFachSitzungVerworfen(w.k(w.physik), fachHash), true);
  assert.deepEqual(await zugang(w.physik, "", zeile), { verwende: "keinen", verwirfFach: true }, "Fach-Sitzung aus dem Code verworfen");
  assert.deepEqual(zeilen(w.roh, "SELECT art, person_id, zahl FROM konto__audit WHERE art = 'codes-zurueckgezogen'"), [{ art: "codes-zurueckgezogen", person_id: w.person, zahl: 2 }]);
});

test("Sperre zieht alle Codes zurück und beendet die Sitzungen; Entsperren macht sie nicht wieder gültig", async () => {
  const w = welt();
  const eins = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!;
  const { cookie } = await anmelden(w, w.mathe, eins.code);
  sperren(w.roh, w.person, { jetzt: new Date(T0.getTime() + 1000).toISOString() });
  assert.equal(gueltigeKontoCodes(w.roh, w.person, T0.toISOString()), 0);
  assert.equal((await zugang(w.mathe, cookie)).verwende, "keinen");
  assert.equal(loeseKontoCodeEin(w.k(w.mathe), eins.code.replace(/-/g, ""), T0), null);
});

test("„Abmelden überall“ beendet die Sitzungen, die Codes bleiben gültig", async () => {
  const w = welt();
  const eins = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!;
  const { cookie } = await anmelden(w, w.mathe, eins.code);
  w.roh.prepare("DELETE FROM konto__sitzung WHERE person_id = ?").run(w.person);
  abmeldeMarke(w.roh, w.person, new Date(T0.getTime() + 2000).toISOString());
  assert.equal((await zugang(w.mathe, cookie)).verwende, "keinen");
  const spaeter = new Date(T0.getTime() + 3000);
  const wieder = await anmelden(w, w.mathe, eins.code, spaeter);
  assert.equal((await zugang(w.mathe, wieder.cookie, null, spaeter.getTime() + 1000)).verwende, "konto", "neue Anmeldung mit demselben Code");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Ablauf, Löschkette, Aufräumen, Schalter

test("Ablauf: Ende des Schuljahres (31.07., Berlin); in den letzten vier Wochen ausgestellt: Ende des folgenden", () => {
  assert.equal(kontoCodeAblauf(new Date("2026-12-15T09:00:00Z")).toISOString(), "2027-07-31T21:59:59.000Z");
  assert.equal(kontoCodeAblauf(new Date("2027-07-02T21:00:00Z")).toISOString(), "2027-07-31T21:59:59.000Z", "29 Tage vorher: noch dieses Schuljahr");
  assert.equal(kontoCodeAblauf(new Date("2027-07-10T09:00:00Z")).toISOString(), "2028-07-31T21:59:59.000Z", "letzte vier Wochen: folgendes Schuljahr");
  assert.equal(kontoCodeAblauf(new Date("2027-08-01T09:00:00Z")).toISOString(), "2028-07-31T21:59:59.000Z", "nach dem Ende: das neue Schuljahr");
});

test("Ablauf: ein abgelaufener Code gilt nicht; die Code-Sitzung endet spätestens mit dem Code", async () => {
  const w = welt();
  const eins = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!;
  const ende = new Date(eins.laeuftAb);
  assert.equal(loeseKontoCodeEin(w.k(w.mathe), eins.code.replace(/-/g, ""), new Date(ende.getTime() + 1)), null);
  const kurz = new Date(ende.getTime() - STUNDE);
  const { cookie } = await anmelden(w, w.mathe, eins.code, kurz);
  assert.equal(zeilen(w.roh, "SELECT expires_at FROM konto__sitzung")[0].expires_at, eins.laeuftAb, "nicht länger als der Code");
  assert.equal((await zugang(w.mathe, cookie, null, ende.getTime() + 1)).verwende, "keinen");
});

test("Löschkette: fällt die letzte Zuordnung weg, verschwinden die Codes der Person; bleibt eine, bleiben sie", () => {
  const w = welt();
  stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0);
  w.roh.exec("BEGIN IMMEDIATE");
  loescheKontoSpuren(w.roh, "mathe", "kid", { jetzt: T0.toISOString() });
  w.roh.exec("COMMIT");
  assert.equal(zahl(w.roh, "konto__login_code"), 1, "Person bleibt (Physik)");
  w.roh.exec("BEGIN IMMEDIATE");
  loescheKontoSpuren(w.roh, "physik", "kid-p", { jetzt: T0.toISOString() });
  w.roh.exec("COMMIT");
  assert.equal(zahl(w.roh, "konto__login_code"), 0, "mit der Person weg");
});

test("Aufräumen: erledigte Codes nach einer Woche weg, abgelaufene Vermerke der Fach-Sitzungen sofort", () => {
  const w = welt();
  const eins = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!;
  merkeCodeFachSitzung(w.k(w.mathe), "h1", eins.id, new Date(T0.getTime() + STUNDE).toISOString());
  zieheAlleKontoCodesZurueck(w.roh, w.person, { jetzt: T0.toISOString() });
  loescheAbgelaufeneKontoSitzungen(w.mathe, new Date(T0.getTime() + 2 * STUNDE), ENV);
  assert.equal(zahl(w.roh, "konto__code_sitzung"), 0);
  assert.equal(zahl(w.roh, "konto__login_code"), 1, "zurückgezogen, aber noch keine Woche her");
  loescheAbgelaufeneKontoSitzungen(w.mathe, new Date(T0.getTime() + 8 * 24 * STUNDE), ENV);
  assert.equal(zahl(w.roh, "konto__login_code"), 0);
});

test("gespeichert sind nur Hash und verschlüsselter Code, kein Name; das Geheimnis gilt für alle Fächer", () => {
  const w = welt();
  const eins = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!;
  const z = zeilen(w.roh, "SELECT * FROM konto__login_code")[0];
  assert.doesNotMatch(JSON.stringify(z), new RegExp(eins.code.replace(/-/g, "")), "kein Klartext");
  assert.equal(Object.keys(z).some((s) => /name/i.test(s)), false);
  assert.equal(z.ausgestellt_fach, "mathe");
  assert.equal(z.ausgestellt_von, "t1");
  assert.ok(loeseKontoCodeEin(w.k(w.informatik), eins.code.replace(/-/g, ""), T0), "jedes Fach prüft mit demselben Geheimnis");
});

test("Schalter aus: kein Schema, kein Konto-Zusammenhang, also keine Codes für alle Fächer", () => {
  const datei = neueGesamtdatei("codes-aus");
  const mathe = fachVerbindung(datei, "mathe");
  assert.equal(ensureKontoSchema(mathe, { FAECHER: KONTO_AN.FAECHER }), false);
  assert.equal(kontoKontext(mathe, false, { FAECHER: KONTO_AN.FAECHER }), null);
  assert.equal(rohVon(mathe).prepare("SELECT count(*) AS n FROM sqlite_master WHERE name LIKE 'konto__%'").get()!.n, 0);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Nachbesserungen nach der Prüfung (15.12.2026)

test("Geheimnis nur aus der Umgebung: nichts davon in der Datenbank; mit einem anderen Geheimnis passt kein Code, ohne gibt es keine Codes", () => {
  const w = welt();
  const eins = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!;
  assert.equal(zahl(w.roh, "konto__meta WHERE key = 'code_geheimnis'"), 0, "kein Geheimnis in konto__meta");
  assert.doesNotMatch(JSON.stringify(zeilen(w.roh, "SELECT * FROM konto__meta")), new RegExp(GEHEIM));
  const fremd = kontoKontext(w.mathe, false, { ...ENV, KONTO_CODE_GEHEIMNIS: "ein-ganz-anderes-geheimnis-0123456789abcdef" })!;
  assert.equal(loeseKontoCodeEin(fremd, eins.code.replace(/-/g, ""), T0), null, "Kopie der Datenbank mit anderem Geheimnis: Code passt nicht");
  assert.deepEqual(zeigeEigeneKontoCodes(fremd, "t1", ["kid"], undefined, T0), { codes: [], fehlen: 1 }, "und lässt sich nicht entschlüsseln");
  const ohne = kontoKontext(w.mathe, false, { ...ENV, KONTO_CODE_GEHEIMNIS: undefined })!;
  assert.equal(ohne.codeGeheimnis, null);
  assert.equal(kontoKontext(w.mathe, false, { ...ENV, KONTO_CODE_GEHEIMNIS: "zu-kurz" })!.codeGeheimnis, null, "kürzer als 32 Zeichen gilt nicht");
  assert.throws(() => stelleKontoCodeAus(ohne, "kid", "t1", T0), /KONTO_CODE_GEHEIMNIS/);
});

/** pruefeAnsichtRecht als Route (echter Hono-Kontext), Klassenleitung an */
async function ansicht(db: FachDatabase, cookie: string, jetzt = T0.getTime() + 1000) {
  const { pruefeAnsichtRecht } = await import("../konto/ansicht-recht.ts");
  const a = new Hono();
  a.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message, ...e.extra }, e.status) : c.json({ error: String(e) }, 500)));
  a.get("/r", (c) => c.json(pruefeAnsichtRecht(db, c, { art: "irgendeine" }, { secure: false, env: { ...ENV, KONTO_UEBERSICHT: "an" }, jetzt })));
  const r = await a.request("/r", { headers: { cookie } });
  return { status: r.status, code: ((await r.json()) as { code?: string }).code };
}

test("Code-Sitzung gibt nie Lehrkraft-Rechte: Ansichten verlangen eine Anmeldung ohne Code, auch bei gemischten Rollen", async () => {
  const w = welt();
  const { cookie, codeId } = await anmelden(w, w.mathe, stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!.code);
  assert.deepEqual(await ansicht(w.mathe, cookie), { status: 403, code: "konto-anmeldung" }, "Code-Sitzung zählt für die Ansichten nicht");
  // eine Fach-Sitzung, die aus der Code-Sitzung entstand
  merkeCodeFachSitzung(w.k(w.mathe), "hx", codeId, new Date(T0.getTime() + STUNDE).toISOString());
  const fachZeile = { userId: "kid", angelegt: new Date(T0.getTime() + 500).toISOString(), idHash: "hx" };
  assert.equal((await zugang(w.mathe, "", fachZeile)).verwende, "fach");
  // die Person bekommt (Rollen-Ausnahme) eine frische Lehrkraft-Zuordnung in Informatik
  legeFachPersonAn(w.informatik, "lt", "Lehrkraft Kind", "teacher");
  const iso = T0.toISOString();
  w.roh.prepare("INSERT INTO konto__zuordnung (fach, user_id, person_id, quelle, rolle, stand, created_at, claims_stand) VALUES ('informatik', 'lt', ?, 'manuell', 'teacher', ?, ?, ?)").run(w.person, iso, iso, iso);
  assert.deepEqual(await ansicht(w.mathe, cookie), { status: 403, code: "konto-anmeldung" });
  assert.equal((await zugang(w.mathe, cookie)).verwende, "keinen", "die Code-Sitzung endet");
  assert.deepEqual(await zugang(w.mathe, "", fachZeile), { verwende: "keinen", verwirfFach: true }, "die Fach-Sitzung aus dem Code endet auch");
  assert.equal(zahl(w.roh, "konto__sitzung"), 0);
  assert.equal(kindPerson(w.k(w.mathe), "kid"), null, "kein neuer Code");
  assert.equal((await codeSitzung(w.mathe, w.person, { codeId: null })).ok, false, "keine Code-Sitzung für eine Person mit Lehrkraft-Zuordnung");
});

test("Zusammenführen: die Codes gehen auf die Zielperson über und gelten weiter; ist eine Seite gesperrt, sind sie zurückgezogen", () => {
  for (const gesperrt of [false, true]) {
    const w = welt();
    kontoNachLogin(w.informatik, { userId: "kid-i", rolle: "student", sub: "sub-kid-i", uuid: null }, { env: KONTO_AN, jetzt: T0.toISOString() });
    const personI = (w.roh.prepare("SELECT person_id FROM konto__zuordnung WHERE fach = 'informatik' AND user_id = 'kid-i'").get() as { person_id: string }).person_id;
    assert.notEqual(personI, w.person);
    stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0);
    stelleKontoCodeAus(w.k(w.informatik), "kid-i", "ti", T0);
    if (gesperrt) sperren(w.roh, personI, { jetzt: T0.toISOString() });
    zusammenfuehren(w.roh, w.person, personI, { jetzt: new Date(T0.getTime() + 1000).toISOString() });
    const ziel = zielPerson(w.roh, w.person);
    assert.equal(zahl(w.roh, `konto__login_code WHERE person_id = '${ziel}'`), 2, "beide Codes bei der Zielperson");
    assert.equal(gueltigeKontoCodes(w.roh, ziel, T0.toISOString()), gesperrt ? 0 : 2, gesperrt ? "gesperrt: alle zurückgezogen" : "beide gelten");
  }
});

test("Zusammenführen mit Rollen-Ausnahme (Lehrkraft dazu): alle Codes zurückgezogen, die Code-Sitzung endet", async () => {
  const w = welt();
  const { cookie } = await anmelden(w, w.mathe, stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!.code);
  legeFachPersonAn(w.informatik, "lt", "Lehrkraft Kind", "teacher");
  kontoNachLogin(w.informatik, { userId: "lt", rolle: "teacher", sub: "sub-lt", uuid: null }, { env: KONTO_AN, jetzt: T0.toISOString() });
  const personL = (w.roh.prepare("SELECT person_id FROM konto__zuordnung WHERE fach = 'informatik' AND user_id = 'lt'").get() as { person_id: string }).person_id;
  zusammenfuehren(w.roh, w.person, personL, { jetzt: new Date(T0.getTime() + 500).toISOString(), rollenAusnahme: true });
  assert.equal(gueltigeKontoCodes(w.roh, zielPerson(w.roh, w.person), T0.toISOString()), 0);
  assert.equal((await zugang(w.mathe, cookie)).verwende, "keinen");
});

test("alter Fach-Code: Zurückziehen im Fach beendet die Konto-Sitzung daraus und verwirft die Fach-Sitzungen daraus in allen Fächern", async () => {
  const w = welt();
  const s = await codeSitzung(w.mathe, w.person, { codeId: null, fachCode: "mathe:alt1" });
  assert.ok(s.ok);
  assert.equal((await zugang(w.physik, s.cookie)).verwende, "konto");
  assert.equal(zeilen(w.roh, "SELECT fach_code FROM konto__sitzung")[0].fach_code, "mathe:alt1");
  merkeCodeFachSitzung(w.k(w.physik), "hp", null, new Date(T0.getTime() + STUNDE).toISOString(), "mathe:alt1");
  merkeCodeFachSitzung(w.k(w.mathe), "hm", null, new Date(T0.getTime() + STUNDE).toISOString(), "mathe:alt1");
  merkeCodeFachSitzung(w.k(w.mathe), "andere", null, new Date(T0.getTime() + STUNDE).toISOString(), "mathe:alt2");
  assert.equal(codeFachSitzungVerworfen(w.k(w.physik), "hp"), false);
  assert.equal(beendeFachCodeSitzungen(w.k(w.mathe), ["alt1"]), 1);
  assert.equal((await zugang(w.physik, s.cookie)).verwende, "keinen");
  assert.equal(codeFachSitzungVerworfen(w.k(w.physik), "hp"), true);
  assert.equal(codeFachSitzungVerworfen(w.k(w.mathe), "hm"), true, "auch im eigenen Fach");
  assert.equal(codeFachSitzungVerworfen(w.k(w.mathe), "andere"), false, "ein anderer Code bleibt");
  assert.equal(beendeFachCodeSitzungen(w.k(w.physik), ["alt1"]), 0, "der Verweis gilt nur im Fach des Codes");
});

test("Trennen zieht alle Codes beider Seiten zurück: Die Karte des einen Kindes öffnet danach nicht das Konto des anderen", async () => {
  const w = welt();
  const ausMathe = stelleKontoCodeAus(w.k(w.mathe), "kid", "t1", T0)!;
  const ausPhysik = stelleKontoCodeAus(w.k(w.physik), "kid-p", "t2", T0)!;
  const { cookie } = await anmelden(w, w.mathe, ausMathe.code);
  const e = trennen(w.roh, { fach: "physik", userId: "kid-p" }, { jetzt: new Date(T0.getTime() + 1000).toISOString(), handelnd: "admin" });
  const danach = new Date(T0.getTime() + 2000);
  for (const c of [ausMathe, ausPhysik]) for (const db of [w.mathe, w.physik]) assert.equal(loeseKontoCodeEin(w.k(db), c.code.replace(/-/g, ""), danach), null);
  for (const p of [e.person, e.neuePerson]) assert.equal(gueltigeKontoCodes(w.roh, p, danach.toISOString()), 0);
  assert.deepEqual(await zugang(w.mathe, cookie, null, danach.getTime()), { verwende: "keinen", verwirfFach: false }, "die Sitzung aus dem Code endet");
  assert.deepEqual(zeilen(w.roh, "SELECT person_id, zahl FROM konto__audit WHERE art = 'codes-zurueckgezogen'").map((z) => [z.person_id, z.zahl]), [[e.person, 2]]);
  // neue Codes gelten je für das eigene Kind
  const neu = stelleKontoCodeAus(w.k(w.physik), "kid-p", "t2", danach)!;
  assert.equal(loeseKontoCodeEin(w.k(w.physik), neu.code.replace(/-/g, ""), danach)!.personId, e.neuePerson);
});
