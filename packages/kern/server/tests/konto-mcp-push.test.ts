// Ablauf der MCP-Schlüssel und Push-Prüfung vor dem Versand (server/konto/mcp-ablauf.ts, push-pruefung.ts, Plan 2.3, Paket 6d).
// npx tsx --test packages/kern/server/tests/konto-mcp-push.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { kontoMcpAblaufAn } from "../konto/schalter.ts";
import {
  fachSitzungAngelegt, frischAngemeldet, mcpAblaufAktiv, mcpAblaufGrenze, mcpSchluesselAbgelaufen, widerrufeAbgelaufeneSchluessel, MCP_ABLAUF_TAGE,
} from "../konto/mcp-ablauf.ts";
import { pruefeAllePushAbos, pruefePushAbos } from "../konto/push-pruefung.ts";
import { kontoNachLogin } from "../konto/personen.ts";
import { abmeldeMarke, sperren } from "../konto/operationen.ts";
import { KONTO_AN, fachMitKonto, fachVerbindung, legeFachPersonAn, neueGesamtdatei, rohVon } from "./konto-hilfe.ts";

const TAG = 24 * 60 * 60 * 1000;
const JETZT = Date.parse("2026-12-14T10:00:00.000Z");
const vor = (tage: number) => new Date(JETZT - tage * TAG).toISOString();
const AN = { KONTO_MCP_ABLAUF: "an" };

test("Schalter KONTO_MCP_ABLAUF: Standard aus, Tippfehler gelten als aus", () => {
  assert.equal(kontoMcpAblaufAn({}), false);
  assert.equal(kontoMcpAblaufAn({ KONTO_MCP_ABLAUF: "an" }), true);
  assert.equal(kontoMcpAblaufAn({ KONTO_MCP_ABLAUF: "anschalten" }), false);
  assert.equal(mcpAblaufAktiv({}), false);
});

test("Ablauf: 90 Tage ab last_used_at, nie benutzte ab created_at, die Grenze selbst gilt als abgelaufen", () => {
  assert.equal(MCP_ABLAUF_TAGE, 90);
  assert.equal(mcpSchluesselAbgelaufen({ created_at: vor(400), last_used_at: vor(89) }, JETZT), false, "benutzt vor 89 Tagen: gültig, auch wenn alt");
  assert.equal(mcpSchluesselAbgelaufen({ created_at: vor(400), last_used_at: vor(91) }, JETZT), true);
  assert.equal(mcpSchluesselAbgelaufen({ created_at: vor(89), last_used_at: null }, JETZT), false, "nie benutzt: ab created_at");
  assert.equal(mcpSchluesselAbgelaufen({ created_at: vor(91), last_used_at: null }, JETZT), true);
  assert.equal(mcpSchluesselAbgelaufen({ created_at: vor(90), last_used_at: null }, JETZT), true);
  assert.equal(mcpSchluesselAbgelaufen({ created_at: "kaputt", last_used_at: null }, JETZT), true, "unlesbare Zeit gilt als abgelaufen");
  assert.equal(mcpAblaufGrenze(JETZT), vor(90));
});

test("frische Anmeldung: jünger als 15 Minuten, nie eine Sitzung aus der Zukunft", () => {
  const minuten = (m: number) => new Date(JETZT - m * 60_000).toISOString();
  assert.equal(frischAngemeldet(minuten(0), JETZT), true);
  assert.equal(frischAngemeldet(minuten(14), JETZT), true);
  assert.equal(frischAngemeldet(minuten(15), JETZT), false);
  assert.equal(frischAngemeldet(minuten(-30), JETZT), false);
  assert.equal(frischAngemeldet(null, JETZT), false);
  assert.equal(frischAngemeldet("kaputt", JETZT), false);
});

test("widerrufeAbgelaufeneSchluessel: nur mit Schalter, nur abgelaufene, nur der Person; Schlüssel bleiben als Zeilen", () => {
  const db = fachVerbindung(neueGesamtdatei(), "mathe");
  legeFachPersonAn(db, "t1");
  legeFachPersonAn(db, "t2");
  const neu = (id: string, user: string, erzeugt: string, benutzt: string | null) =>
    db.prepare("INSERT INTO mcp_tokens (id, user_id, label, token_hash, scopes, created_at, last_used_at) VALUES (?, ?, 'x', ?, 'lesen', ?, ?)").run(id, user, `h-${id}`, erzeugt, benutzt);
  neu("alt-benutzt", "t1", vor(300), vor(100));
  neu("alt-nie", "t1", vor(100), null);
  neu("frisch", "t1", vor(300), vor(10));
  neu("fremd", "t2", vor(300), vor(100));
  const widerrufen = () => (db.prepare("SELECT id FROM mcp_tokens WHERE revoked_at IS NOT NULL ORDER BY id").all() as { id: string }[]).map((r) => r.id);

  assert.equal(widerrufeAbgelaufeneSchluessel(db, { jetzt: JETZT, env: {} }), 0, "Schalter aus: nichts");
  assert.deepEqual(widerrufen(), []);
  assert.equal(widerrufeAbgelaufeneSchluessel(db, { userId: "t1", jetzt: JETZT, env: AN }), 2);
  assert.deepEqual(widerrufen(), ["alt-benutzt", "alt-nie"]);
  assert.equal(widerrufeAbgelaufeneSchluessel(db, { jetzt: JETZT, env: AN }), 1, "alle Personen");
  assert.deepEqual(widerrufen(), ["alt-benutzt", "alt-nie", "fremd"]);
  assert.equal(widerrufeAbgelaufeneSchluessel(db, { jetzt: JETZT, env: AN }), 0, "wiederholbar");
  assert.equal((db.prepare("SELECT count(*) AS n FROM mcp_tokens").get() as { n: number }).n, 4, "nichts gelöscht");
});

test("fachSitzungAngelegt: liest created_at über den Hash des Cookies, abgelaufene und unbekannte Sitzungen sind null", () => {
  const db = fachVerbindung(neueGesamtdatei(), "mathe");
  legeFachPersonAn(db, "t1");
  const sitzung = (id: string, erzeugt: string, bis: string) =>
    db.prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES (?, 't1', ?, ?, ?)").run(crypto.createHash("sha256").update(id).digest("hex"), erzeugt, bis, erzeugt);
  sitzung("gut", vor(0), vor(-30));
  sitzung("abgelaufen", vor(40), vor(10));
  assert.equal(fachSitzungAngelegt(db, "gut", JETZT), vor(0));
  assert.equal(fachSitzungAngelegt(db, "abgelaufen", JETZT), null);
  assert.equal(fachSitzungAngelegt(db, "unbekannt", JETZT), null);
  assert.equal(fachSitzungAngelegt(db, undefined, JETZT), null);
  assert.equal(fachSitzungAngelegt(db, "x".repeat(201), JETZT), null);
});

// --- Push-Prüfung -------------------------------------------------------------------------------------------------------------

const T0 = "2026-12-01T08:00:00.000Z";
const T1 = "2026-12-01T09:00:00.000Z";
const T2 = "2026-12-01T10:00:00.000Z";

function pushAufbau() {
  const datei = neueGesamtdatei();
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  for (const db of [mathe, physik]) {
    db.exec(`CREATE TABLE IF NOT EXISTS push_subscriptions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, endpoint TEXT NOT NULL UNIQUE,
      p256dh TEXT NOT NULL, auth TEXT NOT NULL, device TEXT, created_at TEXT NOT NULL, last_ok_at TEXT)`);
  }
  const abo = (db: typeof mathe, id: string, user: string, erzeugt: string) =>
    db.prepare("INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth, created_at) VALUES (?, ?, ?, 'p', 'a', ?)").run(id, user, `https://push.example/${id}`, erzeugt);
  const aboIds = (db: typeof mathe) => (db.prepare("SELECT id FROM push_subscriptions ORDER BY id").all() as { id: string }[]).map((r) => r.id);
  return { mathe, physik, abo, aboIds };
}

function verknuepft(w: ReturnType<typeof pushAufbau>) {
  legeFachPersonAn(w.mathe, "m1");
  legeFachPersonAn(w.physik, "p1");
  const a = kontoNachLogin(w.mathe, { userId: "m1", rolle: "student", sub: "s1", uuid: "u1" }, { env: KONTO_AN, jetzt: T0 });
  kontoNachLogin(w.physik, { userId: "p1", rolle: "student", sub: "s1", uuid: "u1" }, { env: KONTO_AN, jetzt: T0 });
  return (a as { personId: string }).personId;
}

test("Push-Prüfung: Abmeldung in Mathe löscht vor dem Versand in Physik die älteren Abos, jüngere bleiben", () => {
  const w = pushAufbau();
  const person = verknuepft(w);
  w.abo(w.physik, "alt", "p1", T0);
  w.abo(w.physik, "neu", "p1", T2);
  abmeldeMarke(rohVon(w.mathe), person, T1);
  const ergebnis = pruefePushAbos(w.physik, "p1", KONTO_AN);
  assert.deepEqual(ergebnis, { erlaubt: true, geloescht: 1 });
  assert.deepEqual(w.aboIds(w.physik), ["neu"]);
  assert.deepEqual(pruefePushAbos(w.physik, "p1", KONTO_AN), { erlaubt: true, geloescht: 0 }, "wiederholbar");
});

test("Push-Prüfung: gesperrte Person bekommt nichts, ihre Abos werden gelöscht", () => {
  const w = pushAufbau();
  const person = verknuepft(w);
  w.abo(w.mathe, "a1", "m1", T2);
  w.abo(w.physik, "a2", "p1", T2);
  sperren(rohVon(w.mathe), person, { jetzt: T1 });
  assert.deepEqual(pruefePushAbos(w.physik, "p1", KONTO_AN), { erlaubt: false, geloescht: 1 });
  assert.deepEqual(w.aboIds(w.physik), []);
  assert.deepEqual(w.aboIds(w.mathe), ["a1"], "ein Fach schreibt nur sein eigenes Präfix: Mathe prüft seine Abos selbst");
});

test("Push-Prüfung: ohne Schalter, ohne Zuordnung und ohne Marke ändert sich nichts", () => {
  const w = pushAufbau();
  const person = verknuepft(w);
  legeFachPersonAn(w.physik, "ohne");
  w.abo(w.physik, "a1", "p1", T0);
  w.abo(w.physik, "a2", "ohne", T0);
  assert.deepEqual(pruefePushAbos(w.physik, "p1", KONTO_AN), { erlaubt: true, geloescht: 0 }, "keine Marke");
  assert.deepEqual(pruefePushAbos(w.physik, "ohne", KONTO_AN), { erlaubt: true, geloescht: 0 }, "keine Zuordnung");
  abmeldeMarke(rohVon(w.mathe), person, T2);
  sperren(rohVon(w.mathe), person, { jetzt: T2 });
  assert.deepEqual(pruefePushAbos(w.physik, "p1", {}), { erlaubt: true, geloescht: 0 }, "Schicht aus: wie vorher");
  assert.deepEqual(w.aboIds(w.physik), ["a1", "a2"]);
  assert.deepEqual(pruefePushAbos(w.physik, "ohne", KONTO_AN), { erlaubt: true, geloescht: 0 });
});

test("Push-Prüfung: fail-closed, wenn die Konto-Person der Zuordnung fehlt (wirft statt durchzulassen)", () => {
  const w = pushAufbau();
  verknuepft(w);
  w.abo(w.physik, "a1", "p1", T0);
  const roh = rohVon(w.physik);
  roh.exec("PRAGMA foreign_keys = OFF");
  roh.exec("DELETE FROM konto__person");
  assert.throws(() => pruefePushAbos(w.physik, "p1", KONTO_AN));
  assert.deepEqual(w.aboIds(w.physik), ["a1"]);
});

test("Aufräumlauf: prüft alle Personen mit Abos und wirft nie; ohne Schicht nichts", () => {
  const w = pushAufbau();
  const person = verknuepft(w);
  w.abo(w.physik, "a1", "p1", T0);
  abmeldeMarke(rohVon(w.mathe), person, T1);
  assert.equal(pruefeAllePushAbos(w.physik, {}), 0);
  assert.equal(pruefeAllePushAbos(w.physik, KONTO_AN), 1);
  assert.deepEqual(w.aboIds(w.physik), []);
  assert.equal(pruefeAllePushAbos(fachVerbindung(neueGesamtdatei(), "mathe"), KONTO_AN), 0, "ohne Konto-Schema");
});
