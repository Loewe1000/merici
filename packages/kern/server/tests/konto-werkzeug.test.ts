// Betrieb des Kontos (Paket 5c): Trennen, Zusammenführen, Sperren, Entsperren, konten-abmeldungen-anwenden, konten-bereinigen,
// Löschprotokoll, checkpoint und der Aufruf über merici-daten. Alles auf temporären Gesamtdateien mit mehreren Fach-Verbindungen.
// Geprüft wird auch, was NICHT passieren darf: Fach-Tabellen bleiben byte-gleich (außer sessions und mcp_tokens bei der Sperre),
// Abbrüche ändern nichts, Protokoll und Ausgaben enthalten keinen Klartext.
// npx tsx --test packages/kern/server/tests/konto-werkzeug.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import type { FachDatabase } from "../fach-db/fach-database.ts";
import { KontoFehler } from "../konto/operationen.ts";
import { kontoNachLogin, personDerFachPerson, type KontoLogin } from "../konto/personen.ts";
import { PROTOKOLL_DATEI, hashesDerFachPerson, liesProtokoll, protokollBefund, protokollHash, protokolliere, protokollSalz, wirksamerStand } from "../konto/loeschprotokoll.ts";
import { bereinigeKonto } from "../konto/bereinigen.ts";
import { sperrmarkeSetzen, schluesselVon } from "../konto/vorschlaege.ts";
import { wendeAbmeldungenAn } from "../merge/abmeldungen.ts";
import { checkpoint, kontenAbmeldungenAnwenden, kontenBereinigen, kontenEntsperren, kontenProtokoll, kontenSperren, kontenTrennen, kontenZusammenfuehren, oeffneKonten } from "../merge/konten-betrieb.ts";
import { KONTO_AN, fachMitKonto, fachVerbindung, legeFachPersonAn, neueGesamtdatei, rohVon, zahl, zeilen } from "./konto-hilfe.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const TSX = path.join(ROOT, "node_modules/.bin/tsx");
const CLI = path.join(ROOT, "packages/kern/scripts/merici-daten.ts");

const T0 = "2026-12-01T08:00:00.000Z";
const T1 = "2026-12-01T09:00:00.000Z";
const T2 = "2026-12-02T09:00:00.000Z";
type Rolle = "teacher" | "student";

function aufbau() {
  const datei = neueGesamtdatei("werkzeug");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  const informatik = fachMitKonto(datei, "informatik");
  const db = { mathe, physik, informatik } as Record<string, FachDatabase>;
  return { datei, ordner: path.dirname(datei), mathe, physik, informatik, db, roh: rohVon(mathe) };
}
type Welt = ReturnType<typeof aufbau>;

function login(db: FachDatabase, userId: string, sub: string, uuid: string | null, rolle: Rolle = "student", jetzt = T0, extra: Partial<KontoLogin> = {}) {
  if (!db.prepare("SELECT 1 FROM users WHERE id = ?").get(userId)) legeFachPersonAn(db, userId);
  return kontoNachLogin(db, { userId, rolle, sub, uuid, ...extra }, { env: KONTO_AN, jetzt });
}

/** Hash über Struktur und Inhalt aller Tabellen mit Präfix (Fach-Tabellen: "mathe__", Konto: "konto__"); `ausser`: Tabellennamen ohne Präfix */
function hash(datei: string, praefix: string[], ausser: string[] = []): string {
  const db = new DatabaseSync(datei, { readOnly: true });
  const h = crypto.createHash("sha256");
  const tabs = (db.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' ORDER BY name").all() as { name: string; sql: string }[])
    .filter((t) => praefix.some((p) => t.name.startsWith(`${p}__`)) && !ausser.some((a) => praefix.some((p) => t.name === `${p}__${a}`)));
  for (const t of tabs) {
    h.update(t.name + "\0" + t.sql);
    for (const z of (db.prepare(`SELECT * FROM "${t.name}"`).all() as object[]).map((r) => JSON.stringify(r)).sort()) h.update(z);
  }
  db.close();
  return h.digest("hex");
}
const FAECHER3 = ["mathe", "physik", "informatik"];
const fachHash = (w: Welt, ausser: string[] = []) => hash(w.datei, FAECHER3, ausser);
const kontoHash = (w: Welt) => hash(w.datei, ["konto"]);

const protokollText = (w: Welt) => fs.readFileSync(path.join(w.ordner, PROTOKOLL_DATEI), "utf8");
const rechte = (datei: string) => (fs.statSync(datei).mode & 0o777).toString(8);

/** Person samt Zuordnung und Identität ohne Login (für Fälle, die der Login nie erzeugt) */
function lege(w: Welt, o: { id: string; created?: string; state?: "aktiv" | "gesperrt"; fach: string; user: string; rolle?: Rolle; sub?: string; uuid?: string | null; login?: string | null; zuordnungAngelegt?: string }) {
  const roh = w.roh;
  if (!roh.prepare("SELECT 1 FROM konto__person WHERE id = ?").get(o.id)) {
    roh.prepare("INSERT INTO konto__person (id, created_at, state) VALUES (?, ?, ?)").run(o.id, o.created ?? T0, o.state ?? "aktiv");
  }
  const db = w.db[o.fach];
  if (!db.prepare("SELECT 1 FROM users WHERE id = ?").get(o.user)) db.prepare("INSERT INTO users (id, name, last_login_at) VALUES (?, 'N', ?)").run(o.user, o.login ?? null);
  roh.prepare("INSERT INTO konto__zuordnung (fach, user_id, person_id, quelle, rolle, stand, created_at) VALUES (?, ?, ?, 'auto', ?, ?, ?)").run(o.fach, o.user, o.id, o.rolle ?? "student", T0, o.zuordnungAngelegt ?? o.created ?? T0);
  if (o.sub) roh.prepare("INSERT INTO konto__identitaet (person_id, fach, user_id, aussteller, sub, iserv_uuid, updated_at) VALUES (?, ?, ?, 'iserv', ?, ?, ?)").run(o.id, o.fach, o.user, o.sub, o.uuid ?? null, T0);
}

const sitzung = (db: FachDatabase, hashId: string, user: string, erstellt: string, laeuftBis = "2027-12-01T00:00:00.000Z", erneuert = erstellt) =>
  db.prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, ?, ?, ?, ?)").run(hashId, user, erstellt, laeuftBis, erneuert);
const schluessel = (db: FachDatabase, id: string, user: string) =>
  db.prepare("INSERT INTO mcp_tokens (id, user_id, label, token_hash, scopes, created_at) VALUES (?, ?, 'x', ?, 'lesen', ?)").run(id, user, `h-${id}`, T0);

const fehlerCode = (fn: () => unknown): string => {
  try { fn(); } catch (e) { if (e instanceof KontoFehler) return e.code; throw e; }
  return "KEIN FEHLER";
};

// ---------------------------------------------------------------------------------------------------------------------------------
// Löschprotokoll

test("Löschprotokoll: Rechte 600 auch nach Lockerung, Salz in der Datei, nur Hashes, beschädigte Datei wird nicht überschrieben", () => {
  const { ordner } = aufbau();
  assert.equal(liesProtokoll(ordner), null);
  assert.equal(protokollBefund(ordner).vorhanden, false);
  const salz = protokollSalz(ordner);
  assert.equal(protokollSalz(ordner), salz, "das Salz ist beständig");
  const datei = path.join(ordner, PROTOKOLL_DATEI);
  assert.equal(rechte(datei), "600", "schon beim Anlegen 600");
  const h = hashesDerFachPerson(salz, "mathe", "person-klartext-1", ["u:uuid-klartext-2", "s:iserv:sub-klartext-3"]);
  assert.equal(h.length, 3);
  protokolliere(ordner, "kind-geloescht", h, T0);
  fs.chmodSync(datei, 0o644);
  protokolliere(ordner, "gesperrt", h.slice(0, 1), T1);
  assert.equal(rechte(datei), "600", "gelockerte Rechte werden beim nächsten Eintrag wieder auf 600 gesetzt");
  const text = fs.readFileSync(datei, "utf8");
  for (const k of ["klartext", "person-", "uuid", "sub-"]) assert.ok(!text.includes(k), `kein Klartext „${k}“ im Protokoll`);
  assert.deepEqual(text.split("\n").filter(Boolean).length, 3, "Kopf und zwei Ereignisse");
  const p = liesProtokoll(ordner)!;
  assert.equal(p.salz, salz);
  assert.equal(p.eintraege.length, 2);
  assert.equal(h[0], protokollHash(salz, "griff", "mathe", "person-klartext-1"));
  assert.notEqual(protokollHash(salz, "griff", "mathe", "x"), protokollHash(salz, "schluessel", "mathe", "x"), "Griff und Schlüssel kollidieren nie");
  assert.notEqual(protokollHash(salz, "griff", "mathe", "x"), protokollHash(salz, "griff", "physik", "x"));
  // beschädigt: wirft, ändert die Datei nicht
  fs.appendFileSync(datei, "kaputt\n");
  const vorher = fs.readFileSync(datei, "utf8");
  assert.throws(() => protokolliere(ordner, "gesperrt", ["abc"]), /beschädigt/);
  assert.equal(fs.readFileSync(datei, "utf8"), vorher);
  assert.throws(() => protokollBefund(ordner), /beschädigt/);
});

test("Löschprotokoll: das letzte Ereignis zählt, „entsperrt“ hebt „gesperrt“ auf, ein gelöschtes Kind bleibt gelöscht", () => {
  const { ordner } = aufbau();
  protokolliere(ordner, "gesperrt", ["a", "b"], T0);
  protokolliere(ordner, "entsperrt", ["a"], T1);
  protokolliere(ordner, "kind-geloescht", ["c"], T0);
  protokolliere(ordner, "abmeldung", ["c", "b"], T2);
  const s = wirksamerStand(liesProtokoll(ordner)!);
  assert.equal(s.get("a")!.art, "entsperrt");
  assert.equal(s.get("b")!.art, "gesperrt", "eine spätere Abmeldung hebt eine Sperre nicht auf");
  assert.equal(s.get("c")!.art, "kind-geloescht");
  const b = protokollBefund(ordner);
  assert.deepEqual([b.eintraege, b.hashes, b.rechte, b.rechteIn600], [4, 3, "600", true]);
  assert.deepEqual(b.nachArt, { gesperrt: 1, entsperrt: 1, "kind-geloescht": 1, abmeldung: 1 });
  protokolliere(ordner, "gesperrt", [], T2);
  assert.equal(protokollBefund(ordner).eintraege, 4, "ohne Hashes kein Eintrag");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Trennen

test("trennen: eigene Person, Sperrliste, bleibt nach erneutem Login und nach Löschen und Neuanmeldung getrennt; Fach-Tabellen byte-gleich; Protokoll ohne Klartext, Rechte 600", () => {
  const w = aufbau();
  const { mathe, physik, roh, ordner } = w;
  login(mathe, "kind-m-77", "sub-geheim-99", "uuid-geheim-88");
  login(physik, "kind-p-55", "sub-geheim-99", "uuid-geheim-88");
  assert.equal(zahl(roh, "konto__person"), 1);
  const person = personDerFachPerson(roh, "mathe", "kind-m-77")!;
  roh.prepare("INSERT INTO konto__sitzung (id_hash, person_id, created_at, expires_at, renewed_at) VALUES ('s1', ?, ?, ?, ?)").run(person, T0, "2027-01-01T00:00:00Z", T0);
  const fachVorher = fachHash(w);

  const b = kontenTrennen(ordner, { fach: "physik", userId: "kind-p-55" }, { jetzt: T1 });
  assert.equal(b.person, person);
  assert.equal(b.verbleibendeFachPersonen, 1);
  assert.equal(b.sperrmarken, 4, "je zwei Schlüssel (uuid, sub) auf beiden Seiten");
  assert.equal(zahl(roh, "konto__person"), 2);
  assert.notEqual(personDerFachPerson(roh, "physik", "kind-p-55"), personDerFachPerson(roh, "mathe", "kind-m-77"));
  assert.equal(personDerFachPerson(roh, "physik", "kind-p-55"), b.neuePerson);
  assert.equal(zeilen(roh, "SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE status = 'getrennt'")[0].n, 4);
  assert.equal(zahl(roh, "konto__sitzung"), 0, "Konto-Sitzungen der alten Person sind gelöscht");
  assert.equal(zahl(roh, "konto__abmeldung"), 2, "beide Personen tragen eine Abmelde-Marke");
  assert.deepEqual(zeilen(roh, "SELECT art, fach, zahl FROM konto__audit"), [{ art: "getrennt", fach: "physik", zahl: 1 }]);
  assert.equal(fachHash(w), fachVorher, "Fach-Tabellen byte-gleich");

  // erneuter Login in beiden Fächern: bleibt getrennt
  assert.equal(login(mathe, "kind-m-77", "sub-geheim-99", "uuid-geheim-88", "student", T2).art, "bekannt");
  assert.equal(login(physik, "kind-p-55", "sub-geheim-99", "uuid-geheim-88", "student", T2).art, "bekannt");
  assert.equal(zahl(roh, "konto__person"), 2);
  assert.equal(zahl(roh, "konto__zuordnung"), 2);
  assert.notEqual(personDerFachPerson(roh, "physik", "kind-p-55"), personDerFachPerson(roh, "mathe", "kind-m-77"));

  // Kind in Physik gelöscht (Löschkette) und mit neuer users.id angemeldet: die Sperrliste gilt über die Hashes, keine Verbindung zu Mathe
  roh.prepare("DELETE FROM konto__identitaet WHERE fach = 'physik'").run();
  roh.prepare("DELETE FROM konto__zuordnung WHERE fach = 'physik'").run();
  physik.prepare("DELETE FROM users WHERE id = 'kind-p-55'").run();
  assert.equal(login(physik, "kind-p-66", "sub-geheim-99", "uuid-geheim-88", "student", T2).art, "angelegt", "wird nicht wieder mit Mathe verbunden");
  assert.notEqual(personDerFachPerson(roh, "physik", "kind-p-66"), personDerFachPerson(roh, "mathe", "kind-m-77"));

  // Protokoll: Marken, kein Klartext, Rechte 600
  const datei = path.join(ordner, PROTOKOLL_DATEI);
  assert.equal(rechte(datei), "600");
  const p = liesProtokoll(ordner)!;
  assert.deepEqual(p.eintraege.map((e) => e.art), ["abmeldung"]);
  assert.equal(p.eintraege[0].hashes.length, 6, "Griff und zwei Schlüssel je Fach-Person");
  for (const k of ["geheim", "kind-", "sub-", "uuid"]) assert.ok(!protokollText(w).includes(k), `kein Klartext „${k}“`);
});

test("trennen: Regeln und Abbrüche (einzelne Fach-Person, unbekannt, Zustand wird vererbt, Vorschlag wird „getrennt“)", () => {
  const w = aufbau();
  const { mathe, physik, roh, ordner } = w;
  login(mathe, "m1", "s1", "u1");
  assert.throws(() => kontenTrennen(ordner, { fach: "mathe", userId: "m1" }), (e: Error) => e instanceof KontoFehler && e.code === "einzeln");
  assert.throws(() => kontenTrennen(ordner, { fach: "mathe", userId: "gibt-es-nicht" }), (e: Error) => e instanceof KontoFehler && e.code === "unbekannt");
  assert.equal(zahl(roh, "konto__audit"), 0);
  login(physik, "p1", "s1", "u1");
  const person = personDerFachPerson(roh, "mathe", "m1")!;
  kontenSperren(ordner, person, { jetzt: T0 });
  // ein offener Vorschlag zwischen den beiden wird zur Sperrliste, nicht doppelt
  roh.prepare(`INSERT INTO konto__verknuepfung_vorschlag (id, created_at, fach_a, user_a, fach_b, user_b, grund, status) VALUES ('v1', ?, 'mathe', 'm1', 'physik', 'p1', 'rolle', 'offen')`).run(T0);
  const b = kontenTrennen(ordner, { fach: "mathe", userId: "m1" }, { jetzt: T1 });
  assert.equal(zeilen(roh, "SELECT status FROM konto__verknuepfung_vorschlag WHERE id = 'v1'")[0].status, "getrennt");
  assert.equal(zeilen(roh, "SELECT state FROM konto__person WHERE id = ?", b.neuePerson)[0].state, "gesperrt", "eine gesperrte Person wird durch Trennen nicht frei");
  assert.equal(zeilen(roh, "SELECT state FROM konto__person WHERE id = ?", b.person)[0].state, "gesperrt");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Zusammenführen

test("zusammenfuehren: die ältere Person bleibt, Zuordnungen, Identitäten und Konto-Sitzungen gehen über, Login findet die Zielperson; Fach-Tabellen byte-gleich", () => {
  const w = aufbau();
  const { mathe, physik, roh, ordner } = w;
  login(mathe, "m1", "sub-a", null, "student", T0);
  login(physik, "p1", "sub-b", null, "student", T1);
  const a = personDerFachPerson(roh, "mathe", "m1")!;
  const b = personDerFachPerson(roh, "physik", "p1")!;
  assert.notEqual(a, b);
  roh.prepare("INSERT INTO konto__sitzung (id_hash, person_id, created_at, expires_at, renewed_at) VALUES ('s-b', ?, ?, ?, ?)").run(b, T1, "2027-01-01T00:00:00Z", T1);
  const fachVorher = fachHash(w);
  const e = kontenZusammenfuehren(ordner, "physik:p1", a, { jetzt: T2 });
  assert.equal(e.ziel, a, "die ältere Person ist Ziel, egal in welcher Reihenfolge die Angaben stehen");
  assert.equal(e.aufgegeben, b);
  assert.deepEqual([e.zuordnungen, e.sitzungen, e.fachPersonen, e.rollenAusnahme, e.neuGesperrt], [1, 1, 2, false, false]);
  assert.equal(personDerFachPerson(roh, "physik", "p1"), a);
  assert.equal(zeilen(roh, "SELECT merged_into FROM konto__person WHERE id = ?", b)[0].merged_into, a);
  assert.equal(zeilen(roh, "SELECT person_id FROM konto__sitzung WHERE id_hash = 's-b'")[0].person_id, a);
  assert.equal(zeilen(roh, "SELECT count(*) AS n FROM konto__identitaet WHERE person_id = ?", a)[0].n, 2);
  assert.deepEqual(zeilen(roh, "SELECT art, person_id, zahl FROM konto__audit"), [{ art: "zusammengefuehrt", person_id: a, zahl: 1 }]);
  assert.equal(fachHash(w), fachVorher, "Fach-Tabellen byte-gleich");
  // ein Login der aufgegebenen Fach-Person findet die Zielperson
  assert.deepEqual(login(physik, "p1", "sub-b", null, "student", T2), { art: "bekannt", personId: a, vorschlaege: 0 });
  assert.equal(zahl(roh, "konto__person") - Number(zeilen(roh, "SELECT count(*) AS n FROM konto__person WHERE merged_into IS NOT NULL")[0].n), 1);
});

test("zusammenfuehren: jeder Abbruchfall ändert nichts (Fach doppelt, Rollen, zwei iserv_uuid, dieselbe sub, Sperrliste, Kinderrechte, gleiche Person, unbekannt)", () => {
  const w = aufbau();
  const { mathe, physik, informatik, roh, ordner } = w;
  // doppelt im Fach
  login(mathe, "m1", "s-1", null); login(mathe, "m2", "s-2", null);
  // Rollen
  login(physik, "pl", "s-3", null, "teacher");
  // zwei verschiedene iserv_uuid
  login(informatik, "i1", "s-4", "uuid-4"); login(physik, "p5", "s-5", "uuid-5");
  // dieselbe sub in zwei Personen ohne gleiche uuid: so entsteht sie nie per Login, nur durch Eingriff
  lege(w, { id: "pers-x", created: T0, fach: "informatik", user: "ix", sub: "s-gleich" });
  lege(w, { id: "pers-y", created: T1, fach: "physik", user: "py", sub: "s-gleich" });
  const pm1 = personDerFachPerson(roh, "mathe", "m1")!;
  const pm2 = personDerFachPerson(roh, "mathe", "m2")!;
  const ppl = personDerFachPerson(roh, "physik", "pl")!;
  const pi1 = personDerFachPerson(roh, "informatik", "i1")!;
  const pp5 = personDerFachPerson(roh, "physik", "p5")!;
  const vorher = kontoHash(w);
  const faecher = fachHash(w);
  const f = (a: string, b: string, opt = {}) => fehlerCode(() => kontenZusammenfuehren(ordner, a, b, opt));
  assert.equal(f(pm1, pm2), "kollision");
  assert.equal(f(pm1, ppl), "rollen");
  assert.equal(f(pi1, pp5), "uuid");
  assert.equal(f("pers-x", "pers-y"), "sub");
  assert.equal(f(pm1, pm1), "gleiche-person");
  assert.equal(f(pm1, `physik:${"gibt-es-nicht"}`), "unbekannt");
  assert.equal(f(pm1, "keine-person-id"), "unbekannt");
  assert.equal(kontoHash(w), vorher, "Konto unverändert nach allen Abbrüchen");
  assert.equal(fachHash(w), faecher);
  assert.ok(!fs.existsSync(path.join(ordner, PROTOKOLL_DATEI)), "kein Protokoll bei Abbruch");

  // Sperrliste (abgelehnt): erst Abbruch, mit trotzSperrliste geht es und das Paar gilt danach als bestätigt
  login(informatik, "i9", "s-9", null, "student", T1);
  const pi9 = personDerFachPerson(roh, "informatik", "i9")!;
  login(physik, "p9", "s-8", null, "student", T2);
  const pp9 = personDerFachPerson(roh, "physik", "p9")!;
  sperrmarkeSetzen(roh, { fach: "informatik", schluessel: "s:iserv:s-9", userId: "i9" }, { fach: "physik", schluessel: "s:iserv:s-8", userId: "p9" }, "abgelehnt", { jetzt: T2 });
  const vorSperrliste = kontoHash(w);
  assert.equal(f(pi9, pp9), "sperrliste");
  assert.equal(kontoHash(w), vorSperrliste);
  const e = kontenZusammenfuehren(ordner, pi9, pp9, { trotzSperrliste: true, jetzt: T2 });
  assert.equal(e.zuordnungen, 1);
  assert.equal(zeilen(roh, "SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE status = 'abgelehnt'")[0].n, 0, "die Sperre dieses Paares ist aufgehoben");
});

test("zusammenfuehren: gleiche iserv_uuid gilt als Dublette und darf; Rollen-Ausnahme mit eigenem Audit; gesperrt gewinnt, spätere Marke gewinnt", () => {
  const w = aufbau();
  const { mathe, physik, roh, ordner } = w;
  // Dublette: gleiche uuid und gleiche sub in zwei Personen (durch Eingriff, der Login legt das nie an)
  lege(w, { id: "dub-1", created: T0, fach: "mathe", user: "m1", sub: "s-d", uuid: "u-d" });
  lege(w, { id: "dub-2", created: T1, fach: "physik", user: "p1", sub: "s-d", uuid: "u-d" });
  assert.equal(kontenZusammenfuehren(ordner, "dub-1", "dub-2", { jetzt: T2 }).zuordnungen, 1);

  // Rollen-Ausnahme
  login(mathe, "m2", "s-m2", null, "student", T0);
  login(physik, "pl", "s-pl", null, "teacher", T1);
  const a = personDerFachPerson(roh, "mathe", "m2")!;
  const b = personDerFachPerson(roh, "physik", "pl")!;
  assert.equal(fehlerCode(() => kontenZusammenfuehren(ordner, a, b)), "rollen");
  const r = kontenZusammenfuehren(ordner, a, b, { rollenAusnahme: true, jetzt: T2 });
  assert.equal(r.rollenAusnahme, true);
  assert.deepEqual(zeilen(roh, "SELECT art FROM konto__audit WHERE person_id = ? ORDER BY id", a).map((x) => x.art), ["zusammengefuehrt", "zusammengefuehrt-rollenausnahme"]);

  // gesperrt in aktiv: die Sperre bleibt und kommt ins Protokoll; die spätere Marke gewinnt
  login(mathe, "m3", "s-m3", null, "student", T0);
  login(physik, "p3", "s-p3", null, "student", T1);
  const aktiv = personDerFachPerson(roh, "mathe", "m3")!;
  const gesperrt = personDerFachPerson(roh, "physik", "p3")!;
  kontenSperren(ordner, gesperrt, { jetzt: "2026-12-05T10:00:00.000Z" });
  roh.prepare("INSERT INTO konto__abmeldung (person_id, zeit) VALUES (?, ?)").run(aktiv, "2026-12-03T10:00:00.000Z");
  const e = kontenZusammenfuehren(ordner, aktiv, gesperrt, { jetzt: T2 });
  assert.equal(e.neuGesperrt, true);
  assert.equal(zeilen(roh, "SELECT state FROM konto__person WHERE id = ?", aktiv)[0].state, "gesperrt");
  assert.deepEqual(zeilen(roh, "SELECT person_id, zeit FROM konto__abmeldung WHERE person_id IN (?, ?)", aktiv, gesperrt), [{ person_id: aktiv, zeit: "2026-12-05T10:00:00.000Z" }]);
  const stand = wirksamerStand(liesProtokoll(ordner)!);
  const salz = liesProtokoll(ordner)!.salz;
  assert.equal(stand.get(protokollHash(salz, "griff", "mathe", "m3"))?.art, "gesperrt", "auch die Fach-Person der ursprünglich aktiven Person steht als gesperrt im Protokoll");
  assert.equal(login(mathe, "m3", "s-m3", null, "student", T2).art, "bekannt");
});

test("zusammenfuehren: Einzelkind-Rechte nur mit Bestätigung, dann umgehängt mit eigenem Audit; Rechte und Klassenlehrkraft folgen", () => {
  const w = aufbau();
  const { mathe, roh, ordner } = w;
  login(mathe, "t1", "s-t", null, "teacher", T0);
  login(mathe, "k1", "s-k1", null, "student", T1);
  lege(w, { id: "kind-2", created: T0, fach: "physik", user: "pk2", sub: "s-k2" });
  roh.prepare("DELETE FROM konto__abmeldung").run();
  const t = personDerFachPerson(roh, "mathe", "t1")!;
  const k1 = personDerFachPerson(roh, "mathe", "k1")!;
  roh.prepare("INSERT INTO konto__klassenlehrkraft_kind (id, lehrkraft_person_id, kind_person_id, schuljahr, status, gesetzt_am) VALUES ('r1', ?, ?, 2026, 'aktiv', ?)").run(t, k1, T1);
  roh.prepare("INSERT INTO konto__klassenlehrkraft (id, gruppen_key, person_id, schuljahr, status, quelle, gesetzt_am) VALUES ('kl1', 'g', ?, 2026, 'aktiv', 'admin', ?)").run(k1, T1);
  roh.prepare("INSERT INTO konto__recht (person_id, recht, vergeben_am) VALUES (?, 'schulzahlen', ?)").run(k1, T1);
  roh.prepare("INSERT INTO konto__recht (person_id, recht, vergeben_am) VALUES ('kind-2', 'schulzahlen', ?)").run(T1);
  roh.prepare("INSERT INTO konto__zugriff (person_id, art, gegenstand, tag, zaehler) VALUES (?, 'a', 'g', '2026-12-01', 2), ('kind-2', 'a', 'g', '2026-12-01', 3)").run(k1);
  const vorher = kontoHash(w);
  assert.equal(fehlerCode(() => kontenZusammenfuehren(ordner, k1, "kind-2")), "kinderrechte");
  assert.equal(kontoHash(w), vorher, "ohne Bestätigung nichts geändert");
  const e = kontenZusammenfuehren(ordner, k1, "kind-2", { kinderRechteBestaetigt: true, jetzt: T2 });
  assert.equal(e.ziel, "kind-2", "die ältere ist das Ziel");
  assert.equal(e.kinderRechte, 1);
  assert.equal(zeilen(roh, "SELECT kind_person_id FROM konto__klassenlehrkraft_kind WHERE id = 'r1'")[0].kind_person_id, "kind-2");
  assert.equal(zeilen(roh, "SELECT person_id FROM konto__klassenlehrkraft WHERE id = 'kl1'")[0].person_id, "kind-2");
  assert.deepEqual(zeilen(roh, "SELECT person_id, recht FROM konto__recht"), [{ person_id: "kind-2", recht: "schulzahlen" }], "gleiche Rechte werden nicht doppelt");
  assert.deepEqual(zeilen(roh, "SELECT zaehler FROM konto__zugriff"), [{ zaehler: 5 }], "Zähler addiert, eine Zeile");
  assert.deepEqual(zeilen(roh, "SELECT art, zahl FROM konto__audit WHERE art LIKE 'einzelkind%'"), [{ art: "einzelkind-rechte-umgehaengt", zahl: 1 }]);
});

test("zusammenfuehren: offene Anträge und Zweitbestätigungen der aufgegebenen Person gehen auf die Zielperson über und überleben den Aufräumlauf", () => {
  const w = aufbau();
  const { mathe, roh, ordner } = w;
  login(mathe, "t2", "s-t2", null, "teacher", T0);
  lege(w, { id: "t2-physik", created: T1, fach: "physik", user: "pt2", sub: "s-t2p", rolle: "teacher" });
  roh.prepare("DELETE FROM konto__abmeldung").run();
  const mathePerson = personDerFachPerson(roh, "mathe", "t2")!;
  assert.notEqual(mathePerson, "t2-physik");
  roh.prepare("INSERT INTO konto__antrag (id, created_at, person_id, fach, kind_user_id, text) VALUES ('a1', ?, 't2-physik', 'physik', 'pk1', 'bitte verknüpfen')").run(T1);
  roh.prepare("INSERT INTO konto__antrag (id, created_at, person_id, fach, kind_user_id, status, entschieden_von, entschieden_am) VALUES ('a2', ?, ?, 'mathe', 'k9', 'erledigt', 't2-physik', ?)").run(T1, mathePerson, T1);
  roh.prepare("INSERT INTO konto__freigabe (id, art, parameter, angefragt_von, angefragt_am, verfaellt_am) VALUES ('f1', 'x', '{}', 't2-physik', ?, '2026-12-30T00:00:00.000Z')").run(T1);
  roh.prepare("INSERT INTO konto__freigabe (id, art, parameter, angefragt_von, angefragt_am, verfaellt_am, status, entschieden_von, entschieden_am) VALUES ('f2', 'x', '{}', ?, ?, '2026-12-30T00:00:00.000Z', 'ausgefuehrt', 't2-physik', ?)").run(mathePerson, T1, T1);
  const e = kontenZusammenfuehren(ordner, "t2-physik", mathePerson, { jetzt: T2 });
  const ziel = e.ziel, weg = e.aufgegeben;
  assert.deepEqual(zeilen(roh, "SELECT id, person_id, entschieden_von FROM konto__antrag ORDER BY id"), [
    { id: "a1", person_id: ziel, entschieden_von: null },
    { id: "a2", person_id: ziel, entschieden_von: ziel },
  ]);
  assert.deepEqual(zeilen(roh, "SELECT id, angefragt_von, entschieden_von FROM konto__freigabe ORDER BY id"), [
    { id: "f1", angefragt_von: ziel, entschieden_von: null },
    { id: "f2", angefragt_von: ziel, entschieden_von: ziel },
  ]);
  // die aufgegebene Person wird beim Aufräumen entfernt, die umgehängten Zeilen bleiben
  roh.prepare("DELETE FROM konto__abmeldung").run();
  bereinigeKonto(roh, { jetzt: new Date("2026-12-03T09:00:00.000Z") });
  assert.equal(zeilen(roh, "SELECT id FROM konto__antrag").length, 2, "Anträge überleben den Aufräumlauf");
  assert.equal(zeilen(roh, "SELECT id FROM konto__freigabe").length, 2, "Freigaben überleben den Aufräumlauf");
  assert.equal(zeilen(roh, "SELECT id FROM konto__person WHERE id = ?", weg).length, 0, "die aufgegebene Person ist entfernt");
});

test("Operationen: ein Fehler in vorCommit macht alles rückgängig (so greift das Protokoll vor dem Festschreiben)", async () => {
  const w = aufbau();
  const { mathe, physik, roh, ordner } = w;
  login(mathe, "m1", "s-1", "u-1"); login(physik, "p1", "s-1", "u-1");
  login(mathe, "m2", "s-2", null); login(physik, "p2", "s-3", null);
  const { trennen, zusammenfuehren, sperren, entsperren } = await import("../konto/operationen.ts");
  const db = oeffneKonten(ordner);
  const vorher = kontoHash(w);
  const boese = () => { throw new Error("Protokoll nicht schreibbar"); };
  try {
    assert.throws(() => trennen(db, { fach: "mathe", userId: "m1" }, { vorCommit: boese }), /Protokoll nicht schreibbar/);
    assert.throws(() => zusammenfuehren(db, personDerFachPerson(roh, "mathe", "m2")!, personDerFachPerson(roh, "physik", "p2")!, { vorCommit: boese }), /Protokoll nicht schreibbar/);
    assert.throws(() => sperren(db, personDerFachPerson(roh, "mathe", "m1")!, { vorCommit: boese }), /Protokoll nicht schreibbar/);
    assert.throws(() => entsperren(db, personDerFachPerson(roh, "mathe", "m1")!, { vorCommit: boese }), /Protokoll nicht schreibbar/);
  } finally {
    db.close();
  }
  assert.equal(kontoHash(w), vorher);
  // und mit unbeschreibbarem Protokoll bricht die Betriebsfunktion ab, ohne zu sperren (Datei statt Ordner im Weg)
  fs.mkdirSync(path.join(ordner, PROTOKOLL_DATEI));
  assert.throws(() => kontenSperren(ordner, "mathe:m1"));
  assert.equal(kontoHash(w), vorher, "ohne Protokoll keine Sperre");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Sperren, Entsperren, Abmeldungen anwenden

test("sperren: Zustand, Marke, Konto-Sitzungen, Fach-Sitzungen und MCP-Schlüssel nur dieser Person; sonst alles byte-gleich; wiederholbar; entsperren mit Protokoll", () => {
  const w = aufbau();
  const { mathe, physik, informatik, roh, ordner } = w;
  login(mathe, "m1", "s-1", "u-1"); login(physik, "p1", "s-1", "u-1");
  login(mathe, "m2", "s-2", "u-2");
  login(informatik, "i1", "s-9", "u-9");
  const person = personDerFachPerson(roh, "mathe", "m1")!;
  roh.prepare("INSERT INTO konto__sitzung (id_hash, person_id, created_at, expires_at, renewed_at) VALUES ('k1', ?, ?, ?, ?)").run(person, T0, "2027-01-01T00:00:00Z", T0);
  sitzung(mathe, "sm1", "m1", T0); sitzung(physik, "sp1", "p1", T0); sitzung(mathe, "sm2", "m2", T0); sitzung(informatik, "si1", "i1", T0);
  schluessel(mathe, "tm1", "m1"); schluessel(physik, "tp1", "p1"); schluessel(mathe, "tm2", "m2");
  const ohneBetroffene = fachHash(w, ["sessions", "mcp_tokens"]);

  const b = kontenSperren(ordner, "mathe:m1", { jetzt: T2 });
  assert.deepEqual([b.geaendert, b.kontoSitzungen, b.fachPersonen], [true, 1, 2]);
  assert.equal(zeilen(roh, "SELECT state FROM konto__person WHERE id = ?", person)[0].state, "gesperrt");
  assert.deepEqual(zeilen(roh, "SELECT zeit FROM konto__abmeldung WHERE person_id = ?", person), [{ zeit: T2 }]);
  assert.equal(zahl(roh, "konto__sitzung"), 0);
  assert.deepEqual(zeilen(roh, "SELECT id_hash FROM mathe__sessions ORDER BY 1"), [{ id_hash: "sm2" }], "nur die Fach-Sitzung der anderen Person bleibt");
  assert.deepEqual(zeilen(roh, "SELECT id_hash FROM physik__sessions"), []);
  assert.deepEqual(zeilen(roh, "SELECT id_hash FROM informatik__sessions"), [{ id_hash: "si1" }]);
  assert.deepEqual(zeilen(roh, "SELECT id, revoked_at FROM mathe__mcp_tokens ORDER BY id"), [{ id: "tm1", revoked_at: T2 }, { id: "tm2", revoked_at: null }]);
  assert.deepEqual(zeilen(roh, "SELECT id, revoked_at FROM physik__mcp_tokens"), [{ id: "tp1", revoked_at: T2 }]);
  assert.equal(fachHash(w, ["sessions", "mcp_tokens"]), ohneBetroffene, "alle anderen Fach-Tabellen byte-gleich");
  assert.deepEqual(b.faecher.find((f) => f.fach === "mathe"), { fach: "mathe", sessionsGeloescht: 1, schluesselWiderrufen: 1, pushAbosGeloescht: 0 });
  assert.equal(zeilen(roh, "SELECT count(*) AS n FROM konto__audit WHERE art = 'gesperrt'")[0].n, 1);

  // wiederholbar: kein zweites Audit, nichts Neues zu löschen
  const noch = kontenSperren(ordner, person, { jetzt: T2 });
  assert.equal(noch.geaendert, false);
  assert.equal(zeilen(roh, "SELECT count(*) AS n FROM konto__audit WHERE art = 'gesperrt'")[0].n, 1);

  // Protokoll: alle Fach-Personen der Person als gesperrt, kein Klartext
  const salz = liesProtokoll(ordner)!.salz;
  const stand = wirksamerStand(liesProtokoll(ordner)!);
  for (const [fach, user] of [["mathe", "m1"], ["physik", "p1"]] as const) {
    assert.equal(stand.get(protokollHash(salz, "griff", fach, user))?.art, "gesperrt", `Griff ${fach}`);
    assert.equal(stand.get(protokollHash(salz, "schluessel", fach, "u:u-1"))?.art, "gesperrt", `uuid ${fach}`);
    assert.equal(stand.get(protokollHash(salz, "schluessel", fach, "s:iserv:s-1"))?.art, "gesperrt", `sub ${fach}`);
  }
  assert.equal(stand.get(protokollHash(salz, "griff", "mathe", "m2")), undefined, "die andere Person steht nicht im Protokoll");
  for (const k of ["u-1", "s-1", "m1", "p1"]) assert.ok(!protokollText(w).includes(k), `kein Klartext ${k}`);
  assert.equal(rechte(path.join(ordner, PROTOKOLL_DATEI)), "600");

  // entsperren: Zustand aktiv, Marke und Widerruf bleiben, das Protokoll hebt die Sperre auf
  const e = kontenEntsperren(ordner, "physik:p1", { jetzt: T2 });
  assert.equal(e.geaendert, true);
  assert.equal(zeilen(roh, "SELECT state FROM konto__person WHERE id = ?", person)[0].state, "aktiv");
  assert.equal(zahl(roh, "konto__abmeldung"), 1);
  assert.equal(zeilen(roh, "SELECT revoked_at FROM mathe__mcp_tokens WHERE id = 'tm1'")[0].revoked_at, T2, "widerrufene Schlüssel bleiben widerrufen");
  assert.equal(wirksamerStand(liesProtokoll(ordner)!).get(protokollHash(salz, "griff", "mathe", "m1"))?.art, "entsperrt");
  assert.deepEqual(zeilen(roh, "SELECT art FROM konto__audit ORDER BY id").map((x) => x.art), ["gesperrt", "entsperrt"]);
  assert.equal(kontenEntsperren(ordner, person).geaendert, false);
});

test("konten-abmeldungen-anwenden: Fach-Sitzungen älter als die Marke weg, jüngere bleiben; trocken zählt nur; wiederholbar", () => {
  const w = aufbau();
  const { mathe, physik, roh, ordner } = w;
  login(mathe, "m1", "s-1", "u-1"); login(physik, "p1", "s-1", "u-1"); login(mathe, "m2", "s-2", "u-2");
  const person = personDerFachPerson(roh, "mathe", "m1")!;
  roh.prepare("INSERT INTO konto__abmeldung (person_id, zeit) VALUES (?, ?)").run(person, T1);
  sitzung(mathe, "alt", "m1", T0); sitzung(mathe, "neu", "m1", T2); sitzung(physik, "p-alt", "p1", T0); sitzung(mathe, "andere", "m2", T0);
  schluessel(mathe, "t1", "m1");
  const vorher = fachHash(w);
  const trocken = kontenAbmeldungenAnwenden(ordner, { trocken: true });
  assert.deepEqual(trocken.map((f) => [f.fach, f.sessionsGeloescht, f.schluesselWiderrufen]), [["mathe", 1, 0], ["physik", 1, 0], ["informatik", 0, 0]], "musik hat keine Tabellen in dieser Datei");
  assert.equal(fachHash(w), vorher, "trocken ändert nichts");
  const echt = kontenAbmeldungenAnwenden(ordner, { jetzt: T2 });
  assert.deepEqual(echt.map((f) => f.sessionsGeloescht), [1, 1, 0]);
  assert.deepEqual(zeilen(roh, "SELECT id_hash FROM mathe__sessions ORDER BY 1"), [{ id_hash: "andere" }, { id_hash: "neu" }]);
  assert.deepEqual(zeilen(roh, "SELECT revoked_at FROM mathe__mcp_tokens"), [{ revoked_at: null }], "„Abmelden überall“ widerruft MCP-Schlüssel bewusst nicht");
  assert.deepEqual(kontenAbmeldungenAnwenden(ordner).map((f) => f.sessionsGeloescht), [0, 0, 0], "wiederholbar");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Bereinigen

function bereinigenAufbau() {
  const w = aufbau();
  const { roh, mathe, physik } = w;
  const alt = "2024-06-01T08:00:00.000Z";
  lege(w, { id: "p-aktiv", fach: "mathe", user: "ua", sub: "s-a", uuid: "u-a", login: "2026-11-01T08:00:00.000Z", created: "2025-01-01T00:00:00.000Z" });
  lege(w, { id: "p-inaktiv", fach: "mathe", user: "ub", sub: "s-b", login: alt, created: alt });
  lege(w, { id: "p-sitzung", fach: "mathe", user: "uc", sub: "s-c", login: alt, created: alt });
  sitzung(mathe, "sc", "uc", alt, "2027-06-01T00:00:00.000Z", alt);
  lege(w, { id: "p-gesperrt", state: "gesperrt", fach: "mathe", user: "ud", sub: "s-d", login: alt, created: alt });
  lege(w, { id: "p-marke", fach: "mathe", user: "ue", sub: "s-e", login: alt, created: alt });
  roh.prepare("INSERT INTO konto__abmeldung (person_id, zeit) VALUES ('p-marke', '2026-12-01T00:00:00.000Z')").run();
  lege(w, { id: "p-fehlt", fach: "mathe", user: "uf", sub: "s-f", created: alt });
  mathe.prepare("DELETE FROM users WHERE id = 'uf'").run();
  // eine Person in Physik, inaktiv, mit Partner in Mathe auf der Sperrliste
  lege(w, { id: "p-phys", fach: "physik", user: "up", sub: "s-p", login: alt, created: alt });
  lege(w, { id: "p-phys2", fach: "physik", user: "up2", sub: "s-p2", login: "2026-12-01T00:00:00.000Z", created: alt });
  // Sperrliste: lebend (aktiv + aktiv), Fach-Person fehlt, beide still, Marke verfallen, Marke gültig
  sperrmarkeSetzen(roh, { fach: "mathe", schluessel: "u:u-a", userId: "ua" }, { fach: "physik", schluessel: "s:iserv:s-p2", userId: "up2" }, "getrennt", { jetzt: T0 });
  sperrmarkeSetzen(roh, { fach: "mathe", schluessel: "u:u-a", userId: "ua" }, { fach: "mathe", schluessel: "s:iserv:s-f", userId: "uf" }, "abgelehnt", { jetzt: T0 });
  sperrmarkeSetzen(roh, { fach: "mathe", schluessel: "s:iserv:s-b", userId: "ub" }, { fach: "physik", schluessel: "s:iserv:s-p", userId: "up" }, "abgelehnt", { jetzt: T0 });
  sperrmarkeSetzen(roh, { fach: "mathe", schluessel: "u:alt", userId: null }, { fach: "physik", schluessel: "u:alt2", userId: null }, "getrennt", { jetzt: T0, verfaelltAm: "2026-12-01T00:00:00.000Z" });
  sperrmarkeSetzen(roh, { fach: "mathe", schluessel: "u:neu", userId: null }, { fach: "physik", schluessel: "u:neu2", userId: null }, "getrennt", { jetzt: T0, verfaelltAm: "2027-06-01T00:00:00.000Z" });
  // Fristen
  roh.prepare("INSERT INTO konto__sitzung (id_hash, person_id, created_at, expires_at, renewed_at) VALUES ('abgelaufen', 'p-aktiv', '2026-01-01T00:00:00Z', '2026-02-01T00:00:00Z', '2026-01-01T00:00:00Z'), ('gueltig', 'p-aktiv', ?, '2027-01-01T00:00:00Z', ?)").run(T0, T0);
  roh.prepare("INSERT INTO konto__audit (zeit, art, person_id) VALUES ('2026-01-01T00:00:00Z', 'getrennt', 'p-aktiv'), (?, 'getrennt', 'p-aktiv')").run(T0);
  roh.prepare("INSERT INTO konto__abmeldung (person_id, zeit) VALUES ('p-phys2', '2025-01-01T00:00:00Z')").run();
  roh.prepare("INSERT INTO konto__verknuepfung_vorschlag (id, created_at, fach_a, fach_b, grund, status, entschieden_am) VALUES ('v-best', '2025-01-01T00:00:00Z', 'mathe', 'physik', 'rolle', 'bestaetigt', '2026-01-01T00:00:00Z'), ('v-neu', ?, 'mathe', 'physik', 'rolle', 'bestaetigt', ?)").run(T0, T0);
  roh.prepare("INSERT INTO konto__verknuepfung_vorschlag (id, created_at, fach_a, fach_b, grund, status) VALUES ('v-offen-alt', '2025-06-01T00:00:00Z', 'mathe', 'physik', 'rolle', 'offen'), ('v-offen-neu', ?, 'mathe', 'physik', 'rolle', 'offen')").run(T0);
  roh.prepare("INSERT INTO konto__migration (zeit, lauf) VALUES ('2025-01-01T00:00:00Z', 'alt'), (?, 'neu')").run(T0);
  void physik;
  return w;
}
const JETZT = new Date("2026-12-14T12:00:00.000Z");

test("bereinigen: Fristen, 24 Monate Inaktivität, Ausnahmen (gesperrt, Marke, lebende Fach-Sitzung), Sperrliste; Trockenlauf = echter Lauf, Fach-Tabellen byte-gleich", () => {
  const w = bereinigenAufbau();
  const { roh } = w;
  const fachVorher = fachHash(w);
  const konto0 = kontoHash(w);
  const trocken = bereinigeKonto(roh, { jetzt: JETZT, trocken: true });
  assert.equal(kontoHash(w), konto0, "trocken ändert nichts");
  const echt = bereinigeKonto(roh, { jetzt: JETZT });
  assert.deepEqual({ ...echt, trocken: true }, trocken, "derselbe Lauf, nur zurückgenommen");
  assert.deepEqual(echt, {
    trocken: false,
    sitzungenAbgelaufen: 1, auditAlt: 1, abmeldungenAlt: 1, vorschlaegeAlt: 2, migrationAlt: 1, sperrmarkenVerfallen: 1,
    sperrlisteEntfernt: 2, zuordnungenFachPersonFehlt: 1, zuordnungenInaktiv: 2,
    personenEntfernt: 3, geschuetztGesperrtOderMarke: 2, geschuetztLebendeSitzung: 1,
    freigabenVerfallen: 0, freigabenAlt: 0, antraegeAlt: 0,
    klassenleitungBeendet: 0, klassenleitungVerfallen: 0, klassenleitungGeloescht: 0, zugriffeAlt: 0,
  });
  const personen = zeilen(roh, "SELECT id FROM konto__person ORDER BY id").map((r) => r.id);
  assert.deepEqual(personen, ["p-aktiv", "p-gesperrt", "p-marke", "p-phys2", "p-sitzung"], "weg: inaktiv, Fach-Person fehlt, Physik inaktiv; geschützt: gesperrt, Marke, lebende Sitzung");
  assert.deepEqual(zeilen(roh, "SELECT fach, user_id FROM konto__zuordnung ORDER BY user_id").map((r) => r.user_id), ["ua", "uc", "ud", "ue", "up2"]);
  assert.equal(zahl(roh, "konto__identitaet"), 5, "Identitätszeilen gehen mit den Zuordnungen");
  assert.deepEqual(zeilen(roh, "SELECT id_hash FROM konto__sitzung"), [{ id_hash: "gueltig" }]);
  assert.deepEqual(zeilen(roh, "SELECT person_id FROM konto__abmeldung ORDER BY 1"), [{ person_id: "p-marke" }], "die Marke über 400 Tage ist weg, die frische bleibt");
  assert.deepEqual(zeilen(roh, "SELECT id FROM konto__verknuepfung_vorschlag WHERE grund = 'rolle' ORDER BY id"), [{ id: "v-neu" }, { id: "v-offen-neu" }]);
  assert.equal(zeilen(roh, "SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE status IN ('abgelehnt', 'getrennt')")[0].n, 2, "lebendes Paar und gültige Marke bleiben");
  assert.deepEqual(zeilen(roh, "SELECT art, zahl FROM konto__audit WHERE art = 'bereinigt'"), [{ art: "bereinigt", zahl: 3 }]);
  assert.equal(zahl(roh, "konto__migration"), 1);
  assert.equal(fachHash(w), fachVorher, "Fach-Tabellen byte-gleich");
  // zweiter Lauf: nichts mehr zu tun
  const zweiter = bereinigeKonto(roh, { jetzt: JETZT });
  assert.deepEqual([zweiter.zuordnungenInaktiv, zweiter.zuordnungenFachPersonFehlt, zweiter.personenEntfernt, zweiter.sperrlisteEntfernt], [0, 0, 0, 0]);
});

test("bereinigen: eine Zuordnung in einem Fach, das nicht in der Datei steht, wird nie beurteilt; der Zeitraum ist einstellbar", () => {
  const w = aufbau();
  const { roh } = w;
  lege(w, { id: "p1", fach: "mathe", user: "u1", sub: "s", login: "2025-06-01T00:00:00.000Z", created: "2025-06-01T00:00:00.000Z" });
  roh.prepare("INSERT INTO konto__person (id, created_at) VALUES ('p2', ?)").run(T0);
  roh.prepare("INSERT INTO konto__zuordnung (fach, user_id, person_id, rolle, stand, created_at) VALUES ('musik', 'x', 'p2', 'student', ?, ?)").run(T0, T0);
  assert.equal(bereinigeKonto(roh, { jetzt: JETZT, monate: 24, trocken: true }).zuordnungenInaktiv, 0);
  assert.equal(bereinigeKonto(roh, { jetzt: JETZT, monate: 12, trocken: true }).zuordnungenInaktiv, 1, "mit 12 Monaten ist Juni 2025 zu alt");
  const echt = bereinigeKonto(roh, { jetzt: JETZT, monate: 12 });
  assert.equal(echt.personenEntfernt, 1);
  assert.deepEqual(zeilen(roh, "SELECT person_id FROM konto__zuordnung"), [{ person_id: "p2" }], "das fehlende Fach (musik) wird nicht angefasst");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Betrieb: Marke, Schema, laufende Fächer, Gesamtablauf

test("Betrieb: ohne Marke der Gesamtdatei und ohne Konto-Schema bricht jede Operation ab, ohne etwas zu ändern", () => {
  const w = aufbau();
  fachVerbindung(w.datei, "mathe"); // Schema fehlt hier nie; unten eine Datei ohne Schema
  const ohneSchema = neueGesamtdatei("ohne-schema");
  const o = path.dirname(ohneSchema);
  assert.throws(() => kontenSperren(o, "x"), /kein Konto-Schema/);
  assert.throws(() => kontenTrennen(o, { fach: "mathe", userId: "x" }), /kein Konto-Schema/);
  assert.deepEqual(kontenAbmeldungenAnwenden(o), [], "ohne Schema nichts anzuwenden, kein Fehler");
  const leer = path.dirname(neueGesamtdatei("leer"));
  fs.rmSync(path.join(leer, "merici.sqlite"));
  assert.throws(() => kontenSperren(leer, "x"), /fehlt/);
  // eine fremde SQLite-Datei ohne Marke
  const fremd = path.dirname(neueGesamtdatei("fremd"));
  const d = new DatabaseSync(path.join(fremd, "merici.sqlite"));
  d.exec("PRAGMA application_id = 0; CREATE TABLE konto__meta (key TEXT)");
  d.close();
  assert.throws(() => kontenSperren(fremd, "x"), /Marke/);
  assert.deepEqual(checkpoint(o).busy, 0, "checkpoint braucht kein Konto-Schema");
});

test("Betrieb bei laufenden Fächern: offene Fach-Verbindungen schreiben weiter, die Operation wartet und läuft (WAL, busy_timeout)", async () => {
  const w = aufbau();
  const { mathe, physik, roh, ordner } = w;
  login(mathe, "m1", "s-1", "u-1"); login(physik, "p1", "s-1", "u-1");
  // ein Fach hält eine Schreibtransaktion kurz offen, die Operation läuft in einem anderen Prozess (das Werkzeug) und wartet
  const lauf = new Promise<{ status: number | null; out: string }>((ok) => {
    mathe.exec("BEGIN IMMEDIATE");
    mathe.prepare("INSERT INTO classes (id, name) VALUES ('c1', 'K')").run();
    setTimeout(() => { mathe.exec("COMMIT"); }, 700);
    import("node:child_process").then(({ spawn }) => {
      const k = spawn(TSX, [CLI, "konten-sperren", "--ordner", ordner, "--person", "mathe:m1"], { encoding: "utf8" } as never);
      let out = "";
      k.stdout!.on("data", (d: Buffer) => (out += d));
      k.stderr!.on("data", (d: Buffer) => (out += d));
      k.on("close", (status: number | null) => ok({ status, out }));
    });
  });
  const r = await lauf;
  assert.equal(r.status, 0, r.out);
  assert.equal(zeilen(roh, "SELECT state FROM konto__person")[0].state, "gesperrt");
  assert.equal(zeilen(roh, "SELECT count(*) AS n FROM mathe__classes")[0].n, 1, "der Schreibvorgang des Fachs ging durch");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// merici-daten (Aufruf über die Befehlszeile)

const cli = (ordner: string, ...args: string[]) => {
  const r = spawnSync(TSX, [CLI, ...args, "--ordner", ordner], { encoding: "utf8" });
  return { status: r.status, out: r.stdout + r.stderr };
};

test("merici-daten: die Befehle laufen, Ausgaben nur mit Zahlen, Ausgang 3 bei Regelverstoß, Fach-Tabellen bleiben (außer Sitzungen und Schlüssel)", () => {
  const w = aufbau();
  const { mathe, physik, informatik, roh, ordner } = w;
  login(mathe, "kind-mathe", "sub-klar", "uuid-klar");
  login(physik, "kind-physik", "sub-klar", "uuid-klar");
  login(mathe, "zweites-kind", "sub-zwei", null);
  login(informatik, "kind-info", "sub-drei", null);
  sitzung(mathe, "sm", "kind-mathe", T0); schluessel(physik, "tp", "kind-physik");
  const geheim = ["kind-mathe", "kind-physik", "sub-klar", "uuid-klar", "zweites-kind", "kind-info", "sub-zwei", "sub-drei"];
  const sauber = (text: string) => { for (const g of geheim) assert.ok(!text.includes(g), `Ausgabe nennt „${g}“`); };
  const ohneSitzungen = fachHash(w, ["sessions", "mcp_tokens"]);

  let r = cli(ordner, "konten-protokoll");
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /Kein Löschprotokoll/);

  r = cli(ordner, "checkpoint");
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /Checkpoint/);

  r = cli(ordner, "konten-zusammenfuehren", "--a", "mathe:zweites-kind", "--b", "mathe:kind-mathe");
  assert.equal(r.status, 3, r.out);
  assert.match(r.out, /Abgebrochen \(kollision\), nichts geändert/);
  sauber(r.out);

  r = cli(ordner, "konten-zusammenfuehren", "--a", "mathe:zweites-kind");
  assert.equal(r.status, 1);
  assert.match(r.out, /braucht --a und --b/);

  r = cli(ordner, "konten-zusammenfuehren", "--a", "informatik:kind-info", "--b", "mathe:zweites-kind");
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /Zusammengeführt: 1 Zuordnung/);
  sauber(r.out);

  r = cli(ordner, "konten-trennen", "--fach", "physik", "--user", "kind-physik");
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /Getrennt: neue Person angelegt, 1 Fach-Person/);
  sauber(r.out);

  r = cli(ordner, "konten-sperren", "--person", "physik:kind-physik");
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /Gesperrt: 1 Fach-Person/);
  assert.match(r.out, /physik\s+0 Fach-Sitzung\(en\) gelöscht, 1 MCP-Schlüssel widerrufen/);
  sauber(r.out);

  r = cli(ordner, "konten-abmeldungen-anwenden", "--trocken");
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /würden/);

  r = cli(ordner, "konten-entsperren", "--person", "physik:kind-physik");
  assert.match(r.out, /Entsperrt/);
  r = cli(ordner, "konten-sperren");
  assert.equal(r.status, 1);

  r = cli(ordner, "konten-protokoll");
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /Rechte 600/);
  assert.match(r.out, /gesperrt\s+1/);
  assert.match(r.out, /entsperrt\s+1/);
  assert.match(r.out, /abmeldung\s+1/);
  sauber(r.out);
  fs.chmodSync(path.join(ordner, PROTOKOLL_DATEI), 0o644);
  r = cli(ordner, "konten-protokoll");
  assert.equal(r.status, 1, "Rechte nicht 600: Ausgang 1");
  assert.match(r.out, /NICHT 600/);
  fs.chmodSync(path.join(ordner, PROTOKOLL_DATEI), 0o600);
  for (const k of geheim) assert.ok(!protokollText(w).includes(k), `Protokoll nennt „${k}“`);

  assert.equal(fachHash(w, ["sessions", "mcp_tokens"]), ohneSitzungen, "Fach-Tabellen (außer Sitzungen und Schlüssel) byte-gleich nach allen Befehlen");
  assert.equal(zahl(roh, "konto__audit") > 0, true);
  void ohneSitzungen;
});

test("merici-daten konten-bereinigen: ohne --ausfuehren nur Trockenlauf ohne Sicherung; mit --ausfuehren erst eine geprüfte Sicherung", () => {
  const w = bereinigenAufbau();
  const { ordner } = w;
  const konto0 = kontoHash(w);
  let r = cli(ordner, "konten-bereinigen");
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /Trockenlauf: nichts geändert/);
  assert.match(r.out, /zuordnungenInaktiv\s+\d+/);
  assert.equal(kontoHash(w), konto0);
  assert.ok(!fs.existsSync(path.join(ordner, "backups")), "trocken legt keine Sicherung an");
  r = cli(ordner, "konten-bereinigen", "--monate", "0");
  assert.equal(r.status, 1);
  assert.match(r.out, /--monate/);
  r = cli(ordner, "konten-bereinigen", "--ausfuehren");
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /Gesichert und geprüft: .*merici-vor-bereinigen-/);
  assert.match(r.out, /Bereinigt\./);
  assert.equal(fs.readdirSync(path.join(ordner, "backups")).filter((n) => n.startsWith("merici-vor-bereinigen-") && n.endsWith(".sqlite")).length, 1);
  assert.notEqual(kontoHash(w), konto0);
});

test("kontenBereinigen (Betrieb): die Sicherung enthält den Stand vor dem Lauf", async () => {
  const w = bereinigenAufbau();
  const vorher = zahl(w.roh, "konto__zuordnung");
  const b = await kontenBereinigen(w.ordner, { ausfuehren: true, jetzt: JETZT });
  assert.ok(b.sicherung && fs.existsSync(b.sicherung));
  const s = new DatabaseSync(b.sicherung!, { readOnly: true });
  assert.equal((s.prepare("SELECT count(*) AS n FROM konto__zuordnung").get() as { n: number }).n, vorher);
  s.close();
  assert.ok(zahl(w.roh, "konto__zuordnung") < vorher);
  assert.equal(kontenProtokoll(w.ordner).vorhanden, false, "bereinigen schreibt nichts ins Löschprotokoll (es löscht nur Aufbewahrtes)");
});

test("wendeAbmeldungenAn: ohne Konto-Schema leer; eine fehlende Fach-Tabelle (kein sessions, kein mcp_tokens) bricht nichts ab", () => {
  const datei = neueGesamtdatei("anwenden");
  const db = new DatabaseSync(datei);
  assert.deepEqual(wendeAbmeldungenAn(db), []);
  db.close();
  const w = aufbau();
  const d = new DatabaseSync(w.datei);
  d.exec("DROP TABLE informatik__mcp_tokens; DROP TABLE informatik__sessions");
  assert.deepEqual(wendeAbmeldungenAn(d).map((f) => f.fach), ["mathe", "physik"], "Fächer ohne beide Tabellen kommen nicht vor");
  d.close();
});

test("Hilfsfunktionen: Schlüssel der Fach-Person und waehlePerson", async () => {
  const w = aufbau();
  login(w.mathe, "m1", "s-1", "u-1");
  const { waehlePerson } = await import("../konto/operationen.ts");
  const id = personDerFachPerson(w.roh, "mathe", "m1")!;
  assert.equal(waehlePerson(w.roh, "mathe:m1"), id);
  assert.equal(waehlePerson(w.roh, id), id);
  assert.throws(() => waehlePerson(w.roh, "mathe:nope"), (e: Error) => e instanceof KontoFehler);
  assert.deepEqual(schluesselVon({ aussteller: "iserv", sub: "s-1", uuid: "u-1" }), ["u:u-1", "s:iserv:s-1"]);
});
