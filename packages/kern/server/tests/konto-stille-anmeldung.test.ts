// Stille Anmeldung (server/konto/stille-anmeldung.ts, Plan 2.4, Paket 7a): Prüfung der Anfrage des Klicks (Herkunft, JSON, nie ein Formular),
// Start (Gründe für „nein“), Schleifenbremse, Rückkehr (erwartete Person, fester Rücksprung) und Urteil über die Identität aus den Claims.
// Temporäre Gesamtdatei mit zwei Fach-Verbindungen, ohne @app. Der ganze Weg gegen einen Testanbieter steht in mit-app/konto-stille-anmeldung.test.ts.
//   npx tsx --test packages/kern/server/tests/konto-stille-anmeldung.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { kontoNachLogin } from "../konto/personen.ts";
import { kontoKontext, legeKontoSitzungAn } from "../konto/sitzung.ts";
import {
  STILLE_PAUSE_MS, STILLE_RUECKSPRUNG_PFADE, STILLE_ROUTE, istDiePerson, istStilleFlow, loescheStilleVersuch, merkeStilleFlow, notiereStilleVersuch,
  pruefeStilleAnfrage, stilleIdentitaetUrteil, stilleRueckkehrPruefen, stilleStartPruefen, stilleVersuchErlaubt,
} from "../konto/stille-anmeldung.ts";
import { KONTO_AN, fachVerbindung, legeFachPersonAn, neueGesamtdatei, rohVon } from "./konto-hilfe.ts";
import { ensureKontoSchema } from "../konto/schema.ts";
import type { FachDatabase } from "../fach-db/fach-database.ts";

const SITZUNG_AN = { ...KONTO_AN, KONTO_SITZUNG: "an" };
const SITZUNG_AUS = { ...KONTO_AN, KONTO_SITZUNG: "aus" };
const OIDC_FLOWS = "CREATE TABLE IF NOT EXISTS oidc_flows (id TEXT PRIMARY KEY, state TEXT NOT NULL, nonce TEXT NOT NULL, code_verifier TEXT, created_at TEXT NOT NULL)";
const T0 = "2026-12-01T08:00:00.000Z";
const T0_MS = Date.parse(T0);
const OEFFENTLICH = "https://schule.example.org/mathe";

/** Zwei Fächer mit oidc_flows. Person A (Mathe und Physik, uuid-a), Person B (nur Mathe, uuid-b), Person O (Mathe, ohne uuid). */
function welt(opt: { ohneFlows?: boolean } = {}) {
  const datei = neueGesamtdatei();
  const mathe = fachVerbindung(datei, "mathe");
  const physik = fachVerbindung(datei, "physik");
  if (!opt.ohneFlows) mathe.exec(OIDC_FLOWS);
  assert.equal(ensureKontoSchema(mathe, KONTO_AN), true);
  assert.equal(ensureKontoSchema(physik, KONTO_AN), true);
  for (const id of ["a", "b", "o"]) legeFachPersonAn(mathe, id);
  legeFachPersonAn(physik, "a");
  const login = (db: FachDatabase, userId: string, sub: string, uuid: string | null) => kontoNachLogin(db, { userId, rolle: "student", sub, uuid }, { env: KONTO_AN, jetzt: T0 });
  login(mathe, "a", "sub-a", "uuid-a");
  login(physik, "a", "sub-a", "uuid-a");
  login(mathe, "b", "sub-b", "uuid-b");
  login(mathe, "o", "sub-o", null);
  const person = (userId: string) => (rohVon(mathe).prepare("SELECT person_id FROM konto__zuordnung WHERE fach = 'mathe' AND user_id = ?").get(userId) as { person_id: string }).person_id;
  return { mathe, physik, roh: rohVon(mathe), personA: person("a"), personB: person("b"), personO: person("o") };
}

/** Konto-Sitzung ausstellen: liefert das Cookie „name=wert“ */
async function meldeAn(db: FachDatabase, personId: string, uuid: string | null, env: Record<string, string> = SITZUNG_AN) {
  const a = new Hono();
  a.post("/an", (c) => { legeKontoSitzungAn(db, c, personId, { secure: false, env, jetzt: T0_MS, uuid }); return c.text("x"); });
  const r = await a.request("/an", { method: "POST" });
  return r.headers.get("set-cookie")!.split(";")[0];
}

/** Führt f in einer Anfrage mit diesem Cookie aus (Hono-Kontext für die Funktionen, die ihn lesen) */
async function mitAnfrage<T>(cookie: string | null, f: (c: import("hono").Context) => T): Promise<T> {
  const a = new Hono();
  let ergebnis!: T;
  a.get("/x", (c) => { ergebnis = f(c); return c.text("x"); });
  await a.request("/x", { headers: cookie ? { cookie } : {} });
  return ergebnis;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Anfrage des Klicks

test("Route: unter dem Anbieter-Unterpfad, fester Rücksprung nur auf die Startseite des eigenen Fachs", () => {
  assert.equal(STILLE_ROUTE, "/stille-anmeldung");
  assert.deepEqual([...STILLE_RUECKSPRUNG_PFADE], ["/"]);
});

async function anfrage(kopf: Record<string, string>, body?: string) {
  const a = new Hono();
  const ergebnis: { wert: ReturnType<typeof pruefeStilleAnfrage> } = { wert: null };
  a.post("/p", (c) => { ergebnis.wert = pruefeStilleAnfrage(c, OEFFENTLICH); return c.text("x"); });
  await a.request("/p", { method: "POST", headers: body === undefined ? kopf : { ...kopf, "Content-Length": String(Buffer.byteLength(body)) }, body });
  return ergebnis.wert;
}

test("Anfrage: JSON von der eigenen Seite geht durch (kein 415), eine fremde Herkunft nie (403), ein Formular nie (415)", async () => {
  assert.equal(await anfrage({ "Content-Type": "application/json", Origin: "https://schule.example.org", "Sec-Fetch-Site": "same-origin" }, "{}"), null, "fetch des Klick-Dialogs");
  assert.equal(await anfrage({ Origin: "https://schule.example.org" }), null, "ohne Körper braucht es keinen Inhaltstyp");
  assert.equal(await anfrage({ "Content-Type": "application/json" }, "{}"), null, "ohne Herkunftsangaben (Skripte) gilt die Anfrage als erlaubt, wie bei csrfGuard");
  assert.equal((await anfrage({ "Content-Type": "application/json", Origin: "https://fremd.example.net" }, "{}"))?.status, 403);
  assert.equal((await anfrage({ "Content-Type": "application/json", "Sec-Fetch-Site": "cross-site" }, "{}"))?.status, 403);
  assert.equal((await anfrage({ "Content-Type": "application/json", "Sec-Fetch-Site": "same-site" }, "{}"))?.status, 403, "Nachbar-Subdomain");
  assert.equal((await anfrage({ "Content-Type": "application/x-www-form-urlencoded", Origin: "https://schule.example.org" }, "a=1"))?.status, 415, "HTML-Formular");
  assert.equal((await anfrage({ "Content-Type": "text/plain", Origin: "https://schule.example.org" }, "{}"))?.status, 415);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Start

test("Start: mit Konto-Sitzung, uuid und Spalten geht es; die Gründe für „nein“ stehen einzeln fest", async () => {
  const w = welt();
  const cookie = await meldeAn(w.mathe, w.personA, "uuid-a");
  const start = await mitAnfrage(cookie, (c) => stilleStartPruefen(w.mathe, false, c, SITZUNG_AN, T0_MS));
  assert.ok(start.ok);
  assert.equal(start.ok && start.sitzung.personId, w.personA);

  assert.deepEqual(await mitAnfrage(null, (c) => stilleStartPruefen(w.mathe, false, c, SITZUNG_AN, T0_MS)), { ok: false, grund: "keine-sitzung" });
  assert.deepEqual(await mitAnfrage(cookie, (c) => stilleStartPruefen(w.mathe, false, c, SITZUNG_AUS, T0_MS)), { ok: false, grund: "aus" }, "KONTO_SITZUNG=aus im Fach");
  assert.deepEqual(await mitAnfrage(cookie, (c) => stilleStartPruefen(w.mathe, false, c, {}, T0_MS)), { ok: false, grund: "aus" }, "ohne Schicht");
  assert.deepEqual(await mitAnfrage(cookie, (c) => stilleStartPruefen(w.mathe, false, c, { ...SITZUNG_AN, FAECHER: "mathe" }, T0_MS)), { ok: false, grund: "aus" }, "ein Fach allein: kein Konto");
  // eine Person ohne jede iserv_uuid (Konto-Identität und Sitzung): kein stiller Weg
  const ohne = await meldeAn(w.mathe, w.personO, null);
  assert.deepEqual(await mitAnfrage(ohne, (c) => stilleStartPruefen(w.mathe, false, c, SITZUNG_AN, T0_MS)), { ok: false, grund: "ohne-uuid" });
  // hat nur die Konto-Identität eine uuid (Sitzung ohne), reicht das
  const nurIdentitaet = await meldeAn(w.mathe, w.personB, null);
  assert.ok((await mitAnfrage(nurIdentitaet, (c) => stilleStartPruefen(w.mathe, false, c, SITZUNG_AN, T0_MS))).ok);
});

test("Start: ohne die Spalten in oidc_flows (Schema nicht angelegt) gibt es keinen stillen Weg", async () => {
  const w = welt({ ohneFlows: true });
  const cookie = await meldeAn(w.mathe, w.personA, "uuid-a");
  assert.deepEqual(await mitAnfrage(cookie, (c) => stilleStartPruefen(w.mathe, false, c, SITZUNG_AN, T0_MS)), { ok: false, grund: "keine-spalten" });
});

test("Schleifenbremse: ein Versuch je Konto-Sitzung, Fach und Stunde; Fächer zählen getrennt; Erfolg setzt zurück", async () => {
  const w = welt();
  const cookie = await meldeAn(w.mathe, w.personA, "uuid-a");
  const k = kontoKontext(w.mathe, false, SITZUNG_AN)!;
  const kPhysik = kontoKontext(w.physik, false, SITZUNG_AN)!;
  const idHash = await mitAnfrage(cookie, (c) => { const s = stilleStartPruefen(w.mathe, false, c, SITZUNG_AN, T0_MS); return s.ok ? s.sitzung.idHash : ""; });
  assert.ok(idHash);
  assert.equal(stilleVersuchErlaubt(k, idHash, T0_MS), true, "noch kein Versuch");
  notiereStilleVersuch(k, idHash, T0_MS);
  assert.equal(stilleVersuchErlaubt(k, idHash, T0_MS + 1000), false, "direkt danach nicht");
  assert.equal(stilleVersuchErlaubt(k, idHash, T0_MS + STILLE_PAUSE_MS - 1), false, "knapp vor einer Stunde nicht");
  assert.equal(stilleVersuchErlaubt(k, idHash, T0_MS + STILLE_PAUSE_MS), true, "nach einer Stunde wieder");
  assert.equal(stilleVersuchErlaubt(kPhysik, idHash, T0_MS + 1000), true, "ein anderes Fach zählt getrennt");
  assert.deepEqual(await mitAnfrage(cookie, (c) => stilleStartPruefen(w.mathe, false, c, SITZUNG_AN, T0_MS + 1000)), { ok: false, grund: "pause" });
  notiereStilleVersuch(kPhysik, idHash, T0_MS + 5);
  assert.deepEqual(Object.keys(JSON.parse((w.roh.prepare("SELECT stille_versuche FROM konto__sitzung WHERE id_hash = ?").get(idHash) as { stille_versuche: string }).stille_versuche)).sort(), ["mathe", "physik"]);
  loescheStilleVersuch(k, idHash);
  assert.equal(stilleVersuchErlaubt(k, idHash, T0_MS + 1000), true, "nach gelungener Anmeldung frei");
  assert.equal(stilleVersuchErlaubt(kPhysik, idHash, T0_MS + 1000), false, "Physik bleibt gebremst");
  loescheStilleVersuch(kPhysik, idHash);
  assert.equal((w.roh.prepare("SELECT stille_versuche FROM konto__sitzung WHERE id_hash = ?").get(idHash) as { stille_versuche: string | null }).stille_versuche, null, "nichts übrig: NULL");
  // beschädigter Inhalt bremst nicht und bricht nichts
  w.roh.prepare("UPDATE konto__sitzung SET stille_versuche = 'kaputt{' WHERE id_hash = ?").run(idHash);
  assert.equal(stilleVersuchErlaubt(k, idHash, T0_MS), true);
});

test("Flow-Zeile: Rücksprung ist das eigene Fach und ein fester Pfad, die erwartete Person steht dabei", () => {
  const w = welt();
  w.mathe.prepare("INSERT INTO oidc_flows (id, state, nonce, created_at) VALUES ('f1', 's', 'n', ?)").run(T0);
  assert.equal(istStilleFlow(w.mathe.prepare("SELECT * FROM oidc_flows WHERE id = 'f1'").get() as never), false, "normale Zeile");
  merkeStilleFlow(w.mathe, "f1", "mathe", w.personA);
  const zeile = w.mathe.prepare("SELECT * FROM oidc_flows WHERE id = 'f1'").get() as { stille: number; ruecksprung_fach: string; ruecksprung_pfad: string; erwartete_person: string };
  assert.deepEqual([zeile.stille, zeile.ruecksprung_fach, zeile.ruecksprung_pfad, zeile.erwartete_person], [1, "mathe", "/", w.personA]);
  assert.equal(istStilleFlow(zeile), true);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Rückkehr

const flowFuer = (personId: string | null, aendere: Record<string, string | null> = {}) => ({ stille: 1, ruecksprung_fach: "mathe", ruecksprung_pfad: "/", erwartete_person: personId, ...aendere });

test("Rückkehr: die Konto-Sitzung gehört zur erwarteten Person (ok); eine andere oder keine Konto-Sitzung bricht ab (person)", async () => {
  const w = welt();
  const a = await meldeAn(w.mathe, w.personA, "uuid-a");
  const b = await meldeAn(w.mathe, w.personB, "uuid-b");
  const ok = await mitAnfrage(a, (c) => stilleRueckkehrPruefen(w.mathe, false, c, flowFuer(w.personA), SITZUNG_AN));
  assert.equal(ok.art, "ok");
  assert.equal(ok.art === "ok" && ok.erwartet, w.personA);
  assert.deepEqual(await mitAnfrage(b, (c) => stilleRueckkehrPruefen(w.mathe, false, c, flowFuer(w.personA), SITZUNG_AN)), { art: "person" }, "Personenwechsel: B hat sich angemeldet");
  assert.deepEqual(await mitAnfrage(null, (c) => stilleRueckkehrPruefen(w.mathe, false, c, flowFuer(w.personA), SITZUNG_AN)), { art: "person" }, "Konto-Sitzung weg (abgemeldet, abgelaufen)");
  // die erwartete Person wurde inzwischen zusammengeführt: ihre Zielperson zählt
  w.roh.prepare("INSERT INTO konto__person (id, created_at, state, merged_into) VALUES ('alt', ?, 'aktiv', ?)").run(T0, w.personA);
  assert.equal((await mitAnfrage(a, (c) => stilleRueckkehrPruefen(w.mathe, false, c, flowFuer("alt"), SITZUNG_AN))).art, "ok");
});

test("Rückkehr: Rücksprung in ein anderes Fach, auf einen freien Pfad, ohne erwartete Person oder bei KONTO_SITZUNG=aus bricht ab (nein)", async () => {
  const w = welt();
  const a = await meldeAn(w.mathe, w.personA, "uuid-a");
  const pruefe = (flow: ReturnType<typeof flowFuer>, env = SITZUNG_AN) => mitAnfrage(a, (c) => stilleRueckkehrPruefen(w.mathe, false, c, flow, env));
  assert.deepEqual(await pruefe(flowFuer(w.personA, { ruecksprung_fach: "physik" })), { art: "nein" }, "nie ein anderes Fach");
  assert.deepEqual(await pruefe(flowFuer(w.personA, { ruecksprung_fach: null })), { art: "nein" });
  assert.deepEqual(await pruefe(flowFuer(w.personA, { ruecksprung_pfad: "/lehrkraft/verwaltung" })), { art: "nein" }, "nie ein freier Pfad");
  assert.deepEqual(await pruefe(flowFuer(w.personA, { ruecksprung_pfad: "https://fremd.example.net/" })), { art: "nein" });
  assert.deepEqual(await pruefe(flowFuer(w.personA, { ruecksprung_pfad: null })), { art: "nein" });
  assert.deepEqual(await pruefe(flowFuer(null)), { art: "nein" });
  assert.deepEqual(await pruefe(flowFuer(w.personA), SITZUNG_AUS), { art: "nein" });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Urteil über die Claims

test("Identität: gleiche uuid ist ok (Groß- und Kleinschreibung egal), eine andere uuid ist ein Widerspruch, eine fehlende uuid ist „nein“", () => {
  const w = welt();
  const k = kontoKontext(w.mathe, false, SITZUNG_AN)!;
  assert.equal(stilleIdentitaetUrteil(k, w.personA, "uuid-a", "uuid-a"), "ok");
  assert.equal(stilleIdentitaetUrteil(k, w.personA, " UUID-A ", null), "ok");
  assert.equal(stilleIdentitaetUrteil(k, w.personA, "uuid-b", "uuid-a"), "widerspruch", "die uuid gehört einer anderen Person (Geschwister, Vorperson)");
  assert.equal(stilleIdentitaetUrteil(k, w.personA, "uuid-neu", "uuid-a"), "widerspruch", "A hat schon eine Kennung mit uuid: nur die uuid entscheidet");
  assert.equal(stilleIdentitaetUrteil(k, w.personA, null, "uuid-a"), "nein", "Scope ohne iserv:uuid: weder still noch Verknüpfung");
  assert.equal(stilleIdentitaetUrteil(k, w.personA, "", "uuid-a"), "nein");
});

test("Identität: Person nur mit Kennung ohne uuid ist „nein“, nicht Widerspruch; die uuid einer anderen Person bleibt Widerspruch", () => {
  const w = welt();
  const k = kontoKontext(w.mathe, false, SITZUNG_AN)!;
  assert.equal(stilleIdentitaetUrteil(k, w.personO, "uuid-x", null), "nein", "die Konto-Identität hat keine uuid: kein Schluss");
  assert.equal(stilleIdentitaetUrteil(k, w.personO, "uuid-b", null), "widerspruch", "die uuid ist aber nachweislich die einer anderen Person");
});

test("Identität: ohne jede Kennung zählt nur die uuid der Konto-Sitzung selbst", () => {
  const w = welt();
  const k = kontoKontext(w.mathe, false, SITZUNG_AN)!;
  w.roh.prepare("INSERT INTO konto__person (id, created_at, state) VALUES ('leer', ?, 'aktiv')").run(T0);
  assert.equal(stilleIdentitaetUrteil(k, "leer", "uuid-s", "uuid-s"), "ok");
  assert.equal(stilleIdentitaetUrteil(k, "leer", "uuid-s", "uuid-t"), "widerspruch");
  assert.equal(stilleIdentitaetUrteil(k, "leer", "uuid-s", null), "nein");
});

test("istDiePerson: Zusammenführung wird aufgelöst", () => {
  const w = welt();
  const k = kontoKontext(w.mathe, false, SITZUNG_AN)!;
  w.roh.prepare("INSERT INTO konto__person (id, created_at, state, merged_into) VALUES ('alt', ?, 'aktiv', ?)").run(T0, w.personA);
  assert.equal(istDiePerson(k, "alt", w.personA), true);
  assert.equal(istDiePerson(k, w.personB, w.personA), false);
});
