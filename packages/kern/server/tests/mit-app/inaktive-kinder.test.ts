// Löschfrist für Konten von Kindern (inaktive-kinder.ts) gegen die echte Datenbank der App
import { test } from "node:test";
import assert from "node:assert/strict";
import { get, openDatabase, run, type Db } from "@app/server/db.ts";
import { inaktiveKinder, JE_LAUF, kinderFrist, loescheInaktiveKinder } from "../../inaktive-kinder.ts";

const JETZT = Date.parse("2026-12-20T12:00:00.000Z");
const vor = (tage: number) => new Date(JETZT - tage * 86_400_000).toISOString();
function person(db: Db, id: string, angelegt: number, login: number | null, extra: { rolle?: string; herkunft?: string } = {}) {
  run(db, "INSERT INTO users (id, account, name, role, origin, has_logged_in, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)",
    id, id, id, extra.rolle ?? "student", extra.herkunft ?? "iserv", vor(angelegt), login === null ? null : vor(login));
}
const da = (db: Db, id: string) => !!get(db, "SELECT 1 AS x FROM users WHERE id = ?", id);
const ergebnis = (db: Db, id: string, tage: number) =>
  run(db, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json, log_json) VALUES (?, 'block', 'a', 1, 3, 3, 100, ?, '[]', '[]')", id, vor(tage));

test("Frist: aus ohne Wert, ungültig unter 180 Tagen und bei Tippfehlern, Probelauf eigener Schalter", () => {
  assert.equal(kinderFrist({}).tage, 0);
  assert.deepEqual(kinderFrist({ KINDER_LOESCHEN_TAGE: "0" }), { tage: 0, nurZaehlen: false, ungueltig: false });
  for (const w of ["30", "179", "ein Jahr", "-400", "400.5"]) assert.deepEqual(kinderFrist({ KINDER_LOESCHEN_TAGE: w }), { tage: 0, nurZaehlen: false, ungueltig: true }, w);
  assert.deepEqual(kinderFrist({ KINDER_LOESCHEN_TAGE: "400", KINDER_LOESCHEN_NUR_ZAEHLEN: "an" }), { tage: 400, nurZaehlen: true, ungueltig: false });
});

test("Löscht nur Kinder ohne jede Aktivität, mit Ergebnissen; Lehrkräfte, Demo und Aktive bleiben", () => {
  const db = openDatabase(":memory:");
  person(db, "weg", 900, 500); ergebnis(db, "weg", 500);
  person(db, "nie", 500, null);
  person(db, "neu", 10, null);
  person(db, "login", 900, 30);
  person(db, "uebt", 900, 500); ergebnis(db, "uebt", 20);
  person(db, "sitzung", 900, 500);
  run(db, "INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES ('h', 'sitzung', ?, ?, ?)", vor(500), vor(-5), vor(5));
  person(db, "lehrkraft", 900, 800, { rolle: "teacher" });
  person(db, "demo", 900, 800, { herkunft: "demo" });
  assert.deepEqual(inaktiveKinder(db, 400, JETZT), ["nie", "weg"]);

  assert.deepEqual(loescheInaktiveKinder(db, { env: {}, jetzt: JETZT }), { faellig: 0, geloescht: 0 }, "Standard aus");
  assert.deepEqual(loescheInaktiveKinder(db, { env: { KINDER_LOESCHEN_TAGE: "400", KINDER_LOESCHEN_NUR_ZAEHLEN: "an" }, jetzt: JETZT }), { faellig: 2, geloescht: 0 });
  assert.ok(da(db, "weg"), "Probelauf löscht nichts");

  assert.deepEqual(loescheInaktiveKinder(db, { env: { KINDER_LOESCHEN_TAGE: "400" }, jetzt: JETZT }), { faellig: 2, geloescht: 2 });
  assert.ok(!da(db, "weg") && !da(db, "nie"));
  assert.equal(get<{ n: number }>(db, "SELECT COUNT(*) AS n FROM results WHERE user_id = 'weg'")!.n, 0);
  for (const id of ["neu", "login", "uebt", "sitzung", "lehrkraft", "demo"]) assert.ok(da(db, id), id);
});

test("Höchstens JE_LAUF Konten je Lauf, der Rest beim nächsten", () => {
  const db = openDatabase(":memory:");
  for (let i = 0; i < JE_LAUF + 3; i++) person(db, `k${i}`, 900, 500);
  const env = { KINDER_LOESCHEN_TAGE: "400" };
  assert.deepEqual(loescheInaktiveKinder(db, { env, jetzt: JETZT }), { faellig: JE_LAUF + 3, geloescht: JE_LAUF });
  assert.deepEqual(loescheInaktiveKinder(db, { env, jetzt: JETZT }), { faellig: 3, geloescht: 3 });
});
