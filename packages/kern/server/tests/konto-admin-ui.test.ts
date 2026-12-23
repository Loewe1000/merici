// Verwaltung des Kontos, Oberfläche (Paket 8b): Prüfer und Texte (src/shared/konto-admin-types.ts, src/ui/konto-admin-text.ts) gegen die ECHTEN
// Antworten der Routen aus Paket 8a (server/konto/admin-routes.ts), dazu die Textregeln der neuen Oberflächen-Dateien (keine Gedankenstriche,
// Texte an Lehrkräfte ohne „du“). Die React-Komponenten selbst laufen hier nicht (kein Browser); sie sind dünn und nutzen nur diese Bausteine.
// npx tsx --test packages/kern/server/tests/konto-admin-ui.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Hono } from "hono";
import { HttpError } from "../errors.ts";
import { kontoAdminRouten } from "../konto/admin-routes.ts";
import { kontoNachLogin, personDerFachPerson, type KontoLogin } from "../konto/personen.ts";
import { legeVorschlagAn } from "../konto/vorschlaege.ts";
import { legeKontoSitzungAn } from "../konto/sitzung.ts";
import type { FachDatabase } from "../fach-db/fach-database.ts";
import {
  liesAntraege, liesAuskunft, liesFachZuordnungen, liesFreigabe, liesFreigaben, liesGesamt, liesPersonen, liesStatus, liesVorpruefung, liesVorschlaege, liesZusammenErgebnis,
} from "../../src/shared/konto-admin-types.ts";
import {
  alleBestaetigt, antragText, antragZielFaecher, auchIn, ausnahmeFuerCode, auswahlUmschalten, fehlerSicht, freigabeArtText, grundText, kontenTabSichtbar, kuerzungText,
  personText, tabellenText, zeitText, zuordnungText, zusammenAngaben, zusammenPunkte, zweitHinweis, FRISCH_HINWEIS, FREIGABE_NEU_ANFRAGEN, GRUND_TEXT, KONTO_ZAEHLER_TEXT,
  klasseKurz, vorschlagSeiteText, KNOPF_NICHT_DIESELBE, KNOPF_VERBINDEN, fachSuchText, neuePersonenText,
} from "../../src/ui/konto-admin-text.ts";
import * as KONTO_TEXTE from "../../src/ui/konto-admin-text.ts";
import { erzeugeStatusSpeicher, STATUS_GUELTIG_MS } from "../../src/shared/konto-admin-status.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon, zahl } from "./konto-hilfe.ts";

const T0 = Date.parse("2026-12-10T08:00:00.000Z");
const ADMIN_A = "aaaaaaaa-1111-2222-3333-444444444444";
const ADMIN_B = "bbbbbbbb-1111-2222-3333-444444444444";
const ENV2 = { ...KONTO_AN, KONTO_SITZUNG: "an", KONTO_ADMIN_UUIDS: `${ADMIN_A}, ${ADMIN_B}` };
const nowIso = new Date(T0).toISOString();

function welt(env: Record<string, string> = ENV2) {
  const datei = neueGesamtdatei("admin-ui");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  const roh = rohVon(mathe);
  const login = (db: FachDatabase, userId: string, l: Partial<KontoLogin> & { rolle?: "teacher" | "student"; name?: string }) => {
    const rolle = l.rolle ?? "student";
    legeFachPersonAn(db, userId, l.name ?? `Name ${userId}`, rolle);
    kontoNachLogin(db, { userId, rolle, sub: l.sub ?? `s-${userId}`, uuid: l.uuid ?? null }, { env: KONTO_AN, jetzt: nowIso });
    return personDerFachPerson(rohVon(db), db.fach, userId)!;
  };
  const p = {
    t1: login(mathe, "t1", { rolle: "teacher", uuid: ADMIN_A }),
    t2: login(mathe, "t2", { rolle: "teacher", uuid: ADMIN_B }),
    t3: login(mathe, "t3", { rolle: "teacher" }),
    t3p: login(physik, "t3p", { rolle: "teacher" }),
    k1: login(mathe, "k1", { uuid: "u-k1" }),
    k1p: login(physik, "k1p", { uuid: "u-k1" }),
    k2: login(mathe, "k2", {}),
    k2p: login(physik, "k2p", { rolle: "teacher" }),
    k3p: login(physik, "k3p", {}),
  };
  const app = new Hono();
  app.onError((e, c) => (e instanceof HttpError ? c.json({ error: e.message, ...e.extra }, e.status) : c.json({ error: String(e) }, 500)));
  app.post("/anmelden", async (c) => {
    const b = await c.req.json();
    return c.json({ ok: legeKontoSitzungAn(mathe, c, b.person, { secure: false, uuid: b.uuid ?? null, env, jetzt: T0 }) });
  });
  app.route("/api/konto/admin", kontoAdminRouten({
    db: mathe, secure: false, env, jetzt: () => T0,
    fachUser: (c) => {
      const id = c.req.header("x-user");
      return (id ? (mathe.prepare("SELECT id, role FROM users WHERE id = ?").get(id) as { id: string; role: string } | undefined) : undefined) ?? null;
    },
    istFachAdmin: (c) => c.req.header("x-fach-admin") === "1",
    fachCookie: () => undefined,
  }));
  const sitzung = async (person: string, uuid: string) => {
    const r = await app.request("/anmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ person, uuid }) });
    assert.equal((await r.json()).ok, true);
    return r.headers.get("set-cookie")!.split(";")[0];
  };
  /** wie der Client: JSON lesen; bei Fehler ein Objekt mit message und body (so sieht ApiError aus) */
  const aufruf = async (methode: string, pfad: string, o: { cookie?: string; user?: string; fachAdmin?: boolean; body?: unknown } = {}) => {
    const r = await app.request(`/api/konto/admin${pfad}`, {
      method: methode,
      headers: { "content-type": "application/json", ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.user ? { "x-user": o.user } : {}), ...(o.fachAdmin ? { "x-fach-admin": "1" } : {}) },
      body: o.body === undefined ? undefined : JSON.stringify(o.body),
    });
    const json = await r.json() as Record<string, unknown>;
    return { status: r.status, json, fehler: r.ok ? null : { message: json.error, body: json } };
  };
  return { mathe, physik, roh, p, sitzung, aufruf };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Texte und kleine Entscheidungen

test("ausnahmeFuerCode: genau die drei Regeln, die eine ausdrückliche Bestätigung aufhebt", () => {
  assert.equal(ausnahmeFuerCode("rollen")?.schalter, "rollenAusnahme");
  assert.equal(ausnahmeFuerCode("kinderrechte")?.schalter, "kinderRechteBestaetigt");
  assert.equal(ausnahmeFuerCode("sperrliste")?.schalter, "trotzSperrliste");
  // alles andere ist ein hartes Nein: nie ein Knopf „trotzdem“
  for (const code of ["kollision", "uuid", "sub", "gleiche-person", "unbekannt", "einzeln", "lehrkraft", "fach-fehlt", "konto-frisch", "", undefined]) {
    assert.equal(ausnahmeFuerCode(code), null, `kein „trotzdem“ für ${String(code)}`);
  }
});

test("auswahlUmschalten: höchstens zwei, eine dritte verdrängt die älteste Wahl, erneutes Klicken nimmt zurück", () => {
  let a: string[] = [];
  a = auswahlUmschalten(a, "x");
  a = auswahlUmschalten(a, "y");
  assert.deepEqual(a, ["x", "y"]);
  a = auswahlUmschalten(a, "z");
  assert.deepEqual(a, ["y", "z"]);
  assert.deepEqual(auswahlUmschalten(a, "y"), ["z"]);
  assert.deepEqual(auswahlUmschalten([], "x"), ["x"]);
});

test("fehlerSicht: Meldung und Code aus ApiError-ähnlichen Objekten, frische Anmeldung erkannt, nie ein Wurf", () => {
  assert.deepEqual(fehlerSicht({ message: "Zu alt.", body: { code: "konto-frisch" } }), { text: "Zu alt.", code: "konto-frisch", frisch: true });
  assert.equal(fehlerSicht({ message: "x", body: { code: "fach-frisch" } }).frisch, true);
  assert.equal(fehlerSicht({ message: "x", body: { code: "rollen" } }).frisch, false);
  assert.deepEqual(fehlerSicht(new Error("kaputt")), { text: "kaputt", code: undefined, frisch: false });
  assert.equal(fehlerSicht(null).text, "Das hat nicht geklappt.");
  assert.equal(fehlerSicht("text").text, "Das hat nicht geklappt.");
  assert.equal(fehlerSicht({ message: 5 }, "Standard").text, "Standard");
  assert.equal(fehlerSicht({ message: "m", body: { code: 7 } }).code, undefined);
});

test("kontenTabSichtbar: nur mit laufender Schicht und als Fach-Admin oder Plattform-Admin", () => {
  const s = { schicht: true, fachAdmin: false, plattformAdmin: false, frisch: false, zweitbestaetigung: false };
  assert.equal(kontenTabSichtbar(undefined), false, "noch nicht geladen");
  assert.equal(kontenTabSichtbar(null), false, "nicht lesbar: verhält sich wie heute");
  assert.equal(kontenTabSichtbar(s), false);
  assert.equal(kontenTabSichtbar({ ...s, fachAdmin: true }), true);
  assert.equal(kontenTabSichtbar({ ...s, plattformAdmin: true }), true);
  assert.equal(kontenTabSichtbar({ ...s, schicht: false, fachAdmin: true, plattformAdmin: true }), false, "ohne Schicht nie (verhaltensgleich wie vor dem Paket)");
});

test("Personenlisten: „auch in“, Beschriftungen auch ohne Namen", () => {
  const person = liesPersonen({ personen: [{ id: "p1", gesperrt: false, zuordnungen: [
    { fach: "mathe", userId: "k1", name: "Anna Beispiel", rolle: "student", quelle: "auto" },
    { fach: "physik", userId: "k1p", name: "", rolle: "student", quelle: "manuell" },
  ] }] })[0];
  assert.deepEqual(auchIn(person, "mathe"), ["Physik"]);
  assert.deepEqual(auchIn(person, "physik"), ["Mathe"]);
  assert.equal(personText(person), "Anna Beispiel (Mathe) und ohne Namen (Physik)");
  assert.equal(zuordnungText(person.zuordnungen[1]), "ohne Namen, Physik, Schüler:in");
});

test("Auskunfts- und Freigabetexte", () => {
  assert.equal(tabellenText({ tabelle: "results", spalte: "user_id", zeilen: 1, aktion: "CASCADE" }), "results (user_id): 1 Zeile, würde mitgelöscht");
  assert.equal(tabellenText({ tabelle: "classes", spalte: "owner_id", zeilen: 3, aktion: "SET NULL" }), "classes (owner_id): 3 Zeilen, bliebe ohne Besitzer");
  assert.equal(tabellenText({ tabelle: "users", spalte: "id", zeilen: 1, aktion: "Zeile selbst" }), "users (id): 1 Zeile, Fach-Zeile");
  assert.equal(freigabeArtText({ art: "entsperren" }), "Entsperren einer Person");
  assert.equal(antragText({ kind: { userId: "k", name: "Anna" }, fach: "mathe", zielFach: "physik" }), "Anna (Mathe) hat auch Zugang in Physik.");
  assert.equal(antragText({ kind: { userId: "k", name: "" }, fach: "mathe", zielFach: null }), "Ein Kind (Mathe) hat auch Zugang in einem anderen Fach.");
  assert.deepEqual(antragZielFaecher("mathe"), ["physik", "informatik", "musik"]);
  assert.deepEqual(antragZielFaecher("mathe", ["mathe", "latein"]), ["physik", "informatik", "musik", "latein"], "weitere Fächer nur, wenn sie laufen");
  assert.equal(zeitText("kein Datum"), "");
  assert.match(zeitText("2026-12-10T12:00:00.000Z"), /^10\.12\.2026, \d{2}:\d{2}$/, "Datum mit vierstelligem Jahr");
  assert.match(zweitHinweis({ zweitbestaetigung: true }), /zweite Plattform-Admin-Person/);
  assert.match(zweitHinweis({ zweitbestaetigung: false }), /entfällt/);
  assert.match(FRISCH_HINWEIS, /15 Minuten/);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Prüfer gegen Müll

test("Prüfer: Müll ergibt leere Listen oder null, nie einen Wurf, kaputte Zeilen fallen einzeln weg", () => {
  for (const müll of [null, undefined, 5, "text", [], {}, { personen: "x" }, { personen: [1, null, "a"] }]) {
    assert.deepEqual(liesPersonen(müll), []);
    assert.deepEqual(liesFachZuordnungen(müll), []);
    assert.deepEqual(liesVorschlaege(müll), []);
    assert.deepEqual(liesFreigaben(müll), []);
    assert.deepEqual(liesAntraege(müll), []);
    assert.equal(liesAuskunft(müll), null);
    assert.equal(liesZusammenErgebnis(müll), null);
    assert.equal(liesFreigabe(müll), null);
  }
  assert.deepEqual(liesStatus(null), { schicht: false, fachAdmin: false, plattformAdmin: false, frisch: false, zweitbestaetigung: false });
  assert.equal(liesStatus({ schicht: "ja" }).schicht, false, "nur ein echtes true zählt");
  const gemischt = liesPersonen({ personen: [{ id: "a", zuordnungen: [{ fach: "mathe", userId: "x" }, { fach: 3 }, { userId: "y" }] }, { zuordnungen: [] }] });
  assert.equal(gemischt.length, 1, "Person ohne id fällt weg");
  assert.deepEqual(gemischt[0].zuordnungen.map((z) => z.userId), ["x"], "Zuordnung ohne Fach oder userId fällt weg");
  assert.equal(liesZusammenErgebnis({ ok: false }), null);
  assert.equal(liesZusammenErgebnis({ wartet: true, freigabe: { id: "f" } }), null, "Freigabe ohne Art ist nicht lesbar");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Prüfer und Texte gegen die echten Routen

test("Status, Personenliste, Zweifelsfälle, Auskunft: die Prüfer lesen die echten Antworten", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  // Fach-Admin (ohne Konto-Sitzung) und Plattform-Admin sehen verschiedene Status
  assert.deepEqual(liesStatus((await w.aufruf("GET", "/status", { user: "t3", fachAdmin: true })).json), { schicht: true, fachAdmin: true, plattformAdmin: false, frisch: false, zweitbestaetigung: false });
  const st = liesStatus((await w.aufruf("GET", "/status", { cookie: c1, user: "t1" })).json);
  assert.deepEqual(st, { schicht: true, fachAdmin: false, plattformAdmin: true, frisch: true, zweitbestaetigung: true });
  assert.equal(kontenTabSichtbar(st), true);
  assert.equal(kontenTabSichtbar(liesStatus((await w.aufruf("GET", "/status", { user: "k1" })).json)), false, "ein Kind sieht den Reiter nie");

  const personen = liesPersonen((await w.aufruf("GET", "/plattform/personen", { cookie: c1, user: "t1" })).json);
  const k1 = personen.find((p) => p.zuordnungen.some((z) => z.userId === "k1"))!;
  assert.deepEqual(k1.zuordnungen.map((z) => [z.fach, z.name]), [["mathe", "Name k1"], ["physik", "Name k1p"]]);
  assert.deepEqual(auchIn(k1, "mathe"), ["Physik"]);
  const nurMehrere = liesPersonen((await w.aufruf("GET", "/plattform/personen?mehrere=1", { cookie: c1, user: "t1" })).json);
  assert.equal(nurMehrere.length, 1);

  legeVorschlagAn(w.roh, { fach: "mathe", userId: "k2", schluessel: "s:iserv:s-k2" }, { fach: "physik", userId: "k2p", schluessel: "s:iserv:s-k2p" }, "rolle", nowIso);
  const v = liesVorschlaege((await w.aufruf("GET", "/plattform/vorschlaege", { cookie: c1, user: "t1" })).json);
  assert.equal(v.length, 1);
  assert.deepEqual([v[0].a.name, v[0].b.name, v[0].a.fach, v[0].b.fach], ["Name k2", "Name k2p", "mathe", "physik"]);
  assert.deepEqual([v[0].a.rolle, v[0].a.klassen], ["student", []], "Rolle je Seite, noch ohne Klasse");
  // mit Klasse: Name und Jahrgang aus der Fach-Tabelle (Demo-Mitgliedschaften zählen nicht)
  w.mathe.prepare("INSERT INTO classes (id, name, grade) VALUES ('cv7', '7c', 7), ('cdemo', 'Demo', 5)").run();
  w.mathe.prepare("INSERT INTO memberships (class_id, user_id, role, source) VALUES ('cv7', 'k2', 'student', 'iserv'), ('cdemo', 'k2', 'student', 'demo')").run();
  const v2 = liesVorschlaege((await w.aufruf("GET", "/plattform/vorschlaege", { cookie: c1, user: "t1" })).json);
  assert.deepEqual(v2[0].a.klassen, [{ name: "7c", jahrgang: 7 }]);
  assert.equal(vorschlagSeiteText(v2[0].a), "Mathe: Schüler:in, Klasse 7c");
  w.mathe.prepare("DELETE FROM memberships WHERE user_id = 'k2'").run();
  assert.ok(GRUND_TEXT[v[0].grund], "für jeden Grund des Servers gibt es einen Satz");
  assert.notEqual(grundText(v[0].grund), "Unklarer Fall.");
  for (const grund of ["mehrere-personen", "rolle", "doppelt-im-fach", "kennung-konflikt"]) assert.ok(GRUND_TEXT[grund], grund);

  const au = liesAuskunft((await w.aufruf("GET", `/plattform/personen/${w.p.k1}/auskunft`, { cookie: c1, user: "t1" })).json)!;
  assert.deepEqual(au.fachPersonen.map((f) => f.fach), ["mathe", "physik"]);
  assert.ok(au.fachPersonen.every((f) => f.fachZeile));
  for (const key of Object.keys(au.konto)) assert.ok(KONTO_ZAEHLER_TEXT[key], `Beschriftung für den Zähler ${key}`);
  assert.ok(au.fachPersonen.flatMap((f) => f.tabellen).every((t) => tabellenText(t).includes(t.tabelle)));
});

test("Zusammenführen mit einer Plattform-Admin-Person: 409 mit Code führt zur Rückfrage, die Wiederholung mit dem Schalter klappt", async () => {
  const w = welt({ ...ENV2, KONTO_ADMIN_UUIDS: ADMIN_A });
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  // k2 (Schüler:in) und k2p (Lehrkraft in Physik): Rollen verschieden
  const abgelehnt = await w.aufruf("POST", "/plattform/zusammenfuehren", { cookie: c1, user: "t1", body: { a: "mathe:k2", b: "physik:k2p" } });
  assert.equal(abgelehnt.status, 409);
  const f = fehlerSicht(abgelehnt.fehler);
  assert.equal(f.code, "rollen");
  const ausnahme = ausnahmeFuerCode(f.code)!;
  assert.equal(ausnahme.schalter, "rollenAusnahme");
  assert.equal(liesZusammenErgebnis(abgelehnt.json), null, "eine Ablehnung ist kein Ergebnis");
  assert.notEqual(personDerFachPerson(w.roh, "mathe", "k2"), personDerFachPerson(w.roh, "physik", "k2p"), "nichts wurde geändert");
  const e = liesZusammenErgebnis((await w.aufruf("POST", "/plattform/zusammenfuehren", { cookie: c1, user: "t1", body: { a: "mathe:k2", b: "physik:k2p", [ausnahme.schalter]: true } })).json);
  assert.ok(e && !e.wartet && e.zuordnungen >= 1);
  assert.equal(personDerFachPerson(w.roh, "mathe", "k2"), personDerFachPerson(w.roh, "physik", "k2p"));
});

test("Zusammenführen mit zwei Plattform-Admins (Weg per Hand): Anfrage ohne Ausnahme wartet, die Regel greift erst beim Bestätigen, die zweite Person lehnt ab, mit Ausnahme neu anfragen", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  const c2 = await w.sitzung(w.p.t2, ADMIN_B);
  const wartet = liesZusammenErgebnis((await w.aufruf("POST", "/plattform/zusammenfuehren", { cookie: c1, user: "t1", body: { a: "mathe:k2", b: "physik:k2p" } })).json);
  assert.ok(wartet && wartet.wartet, "mit einer Lehrkraft im Paar braucht es die zweite Person, noch bevor die Rollenregel geprüft wird");
  assert.equal(wartet.freigabe.eigene, true);
  assert.equal(wartet.freigabe.personen.length, 2);
  assert.ok(wartet.freigabe.personen.every((x) => x.person.length > 8), "die Freigabe trägt Person-IDs");
  const liste = liesFreigaben((await w.aufruf("GET", "/plattform/freigaben", { cookie: c2, user: "t2" })).json);
  assert.equal(liste.length, 1);
  assert.equal(liste[0].eigene, false, "die zweite Person sieht den Knopf „Bestätigen“");
  assert.equal((await w.aufruf("POST", `/plattform/freigaben/${liste[0].id}/bestaetigen`, { cookie: c1, user: "t1" })).status, 403, "die anfragende Person bestätigt nie selbst");
  // t2 bestätigt: die Rollenregel greift jetzt (die Freigabe trägt die Ausnahme nicht)
  const zuSpaet = await w.aufruf("POST", `/plattform/freigaben/${liste[0].id}/bestaetigen`, { cookie: c2, user: "t2" });
  assert.equal(zuSpaet.status, 409);
  assert.equal(ausnahmeFuerCode(fehlerSicht(zuSpaet.fehler).code)?.schalter, "rollenAusnahme", "die Oberfläche erkennt den Fall und erklärt, wie es weitergeht");
  assert.equal(liesFreigaben((await w.aufruf("GET", "/plattform/freigaben", { cookie: c2, user: "t2" })).json).length, 1, "die Freigabe bleibt offen");
  // ablehnen (t2) und mit der Ausnahme neu anfragen, t2 bestätigt
  assert.equal((await w.aufruf("POST", `/plattform/freigaben/${liste[0].id}/ablehnen`, { cookie: c2, user: "t2" })).status, 200);
  const neu = liesZusammenErgebnis((await w.aufruf("POST", "/plattform/zusammenfuehren", { cookie: c1, user: "t1", body: { a: "mathe:k2", b: "physik:k2p", rollenAusnahme: true } })).json);
  assert.ok(neu && neu.wartet);
  const ok = await w.aufruf("POST", `/plattform/freigaben/${neu.freigabe.id}/bestaetigen`, { cookie: c2, user: "t2" });
  assert.equal(ok.status, 200);
  const e = liesZusammenErgebnis(ok.json);
  assert.ok(e && !e.wartet);
  assert.equal(personDerFachPerson(w.roh, "mathe", "k2"), personDerFachPerson(w.roh, "physik", "k2p"));
});

test("Zusammenführen ohne Besonderheit läuft sofort, Sperren und Entsperren liefern, was die Oberfläche anzeigt", async () => {
  const w = welt({ ...ENV2, KONTO_ADMIN_UUIDS: ADMIN_A });
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  assert.equal(liesStatus((await w.aufruf("GET", "/status", { cookie: c1, user: "t1" })).json).zweitbestaetigung, false);
  const r = liesZusammenErgebnis((await w.aufruf("POST", "/plattform/zusammenfuehren", { cookie: c1, user: "t1", body: { a: "mathe:k2", b: "physik:k3p" } })).json);
  // zwei Schüler:innen in verschiedenen Fächern: keine Besonderheit
  assert.ok(r && !r.wartet && r.ziel);
  const sp = await w.aufruf("POST", "/plattform/sperren", { cookie: c1, user: "t1", body: { person: r.ziel } });
  assert.equal(sp.status, 200);
  assert.equal(sp.json.ok, true);
  const gesperrt = liesPersonen((await w.aufruf("GET", "/plattform/personen", { cookie: c1, user: "t1" })).json).find((p) => p.id === r.ziel)!;
  assert.equal(gesperrt.gesperrt, true);
  const selbst = await w.aufruf("POST", "/plattform/sperren", { cookie: c1, user: "t1", body: { person: w.p.t1 } });
  assert.equal(selbst.status, 409, "die eigene Person lässt sich nicht sperren");
  assert.equal(ausnahmeFuerCode(fehlerSicht(selbst.fehler).code), null);
  const ent = await w.aufruf("POST", "/plattform/entsperren", { cookie: c1, user: "t1", body: { person: r.ziel } });
  assert.equal(ent.status, 200);
  assert.equal(ent.json.wartet, undefined, "mit einer Plattform-Admin-Person sofort");
});

test("Anträge: die Lehrkraft schickt Freitext, der Plattform-Admin liest ihn mit Namen, nach der Entscheidung ist der Text weg", async () => {
  const w = welt();
  w.mathe.prepare("INSERT INTO classes (id, name, owner_id) VALUES ('c1', '7a', 't3')").run();
  w.mathe.prepare("INSERT INTO memberships (class_id, user_id, role, source) VALUES ('c1', 't3', 'teacher', 'manual'), ('c1', 'k1', 'student', 'manual')").run();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  // so sendet der Client: kindUserId, zielFach, text
  const antwort = await w.aufruf("POST", "/antrag", { user: "t3", body: { kindUserId: "k1", zielFach: "physik", text: "Klasse 7a dort" } });
  assert.deepEqual(antwort.json, { ok: true });
  const fremd = await w.aufruf("POST", "/antrag", { user: "t3", body: { kindUserId: "k2", zielFach: "physik" } });
  assert.equal(fremd.status, 404, "ein Kind außerhalb der eigenen Klassen: Meldung statt Orakel");
  assert.match(fehlerSicht(fremd.fehler).text, /Klassen/);
  const liste = liesAntraege((await w.aufruf("GET", "/plattform/antraege", { cookie: c1, user: "t1" })).json);
  assert.equal(liste.length, 1);
  assert.equal(antragText(liste[0]), "Name k1 (Mathe) hat auch Zugang in Physik.");
  assert.equal(liste[0].lehrkraft.name, "Name t3");
  assert.equal(liste[0].text, "Klasse 7a dort");
  assert.equal((await w.aufruf("POST", `/plattform/antraege/${liste[0].id}/abgelehnt`, { cookie: c1, user: "t1" })).status, 200);
  assert.deepEqual(liesAntraege((await w.aufruf("GET", "/plattform/antraege", { cookie: c1, user: "t1" })).json), []);
  const text = w.roh.prepare("SELECT text FROM konto__antrag").all() as { text: string | null }[];
  assert.deepEqual(text.map((t) => t.text), [null]);
});

test("Fach-Admin: die Prüfer lesen nur das eigene Fach, nichts verrät andere Fächer", async () => {
  const w = welt();
  const antwort = await w.aufruf("GET", "/fach/zuordnungen", { user: "t3", fachAdmin: true });
  const liste = liesFachZuordnungen(antwort.json);
  assert.deepEqual(liste.map((x) => x.userId).sort(), ["k1", "k2", "t1", "t2", "t3"]);
  const roh = JSON.stringify(antwort.json);
  for (const fremd of ["physik", "k1p", "k2p", "t3p", "Name k1p"]) assert.ok(!roh.includes(fremd), `kein ${fremd} in der Antwort`);
  // die Oberfläche zeigt nur Name und Rolle; die Struktur hat kein Feld für andere Fächer und keine Quelle der Zuordnung (manuell hieße: Verknüpfung mit einem anderen Fach)
  assert.deepEqual(Object.keys(liste[0]).sort(), ["name", "rolle", "userId"]);
  assert.ok(!roh.includes("quelle") && !roh.includes("manuell"), "kein Hinweis auf die Quelle der Zuordnung");
  // ein Plattform-Aufruf ohne Recht liefert keine lesbaren Personen (403, dieselbe Meldung)
  const verboten = await w.aufruf("GET", "/plattform/personen", { user: "t3", fachAdmin: true });
  assert.equal(verboten.status, 403);
  assert.deepEqual(liesPersonen(verboten.json), []);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Zusammenführen: Vorprüfung und ausdrückliche Bestätigung vor der Anfrage (kein Weg in die Sackgasse)

/** Was der Dialog tut: Vorprüfung holen, Punkte zeigen, alle bestätigen, Angaben bauen */
async function dialogAngaben(w: ReturnType<typeof welt>, cookie: string, user: string, a: string, b: string, bestaetigen = true) {
  const antwort = await w.aufruf("POST", "/plattform/zusammenfuehren/vorpruefung", { cookie, user, body: { a, b } });
  assert.equal(antwort.status, 200);
  const v = liesVorpruefung(antwort.json)!;
  assert.ok(v, "die Vorprüfung ist lesbar");
  const punkte = zusammenPunkte(v);
  const bestaetigt = bestaetigen ? punkte.map((p) => p.schalter) : [];
  return { v, punkte, angaben: zusammenAngaben(a, b, punkte, bestaetigt), bereit: !v.hindernis && alleBestaetigt(punkte, bestaetigt) };
}

test("Vorprüfung: meldet Rollen, Lehrkraft, Sperrliste, Einzelkind-Rechte und harte Hindernisse, schreibt nichts", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  const vorher = { audit: zahl(w.roh, "konto__audit"), personen: zahl(w.roh, "konto__person"), freigaben: zahl(w.roh, "konto__freigabe") };

  // Schüler:in in Mathe, Lehrkraft in Physik: Rollen verschieden, Lehrkraft, mit zwei Plattform-Admins eine zweite Person nötig
  const rollen = liesVorpruefung((await w.aufruf("POST", "/plattform/zusammenfuehren/vorpruefung", { cookie: c1, user: "t1", body: { a: "mathe:k2", b: "physik:k2p" } })).json)!;
  assert.deepEqual(rollen, { hindernis: null, rollenVerschieden: true, lehrkraft: true, sperrlistePaare: 0, einzelkindRechte: 0, zweiteNoetig: true });
  assert.deepEqual(zusammenPunkte(rollen).map((p) => p.schalter), ["rollenAusnahme"]);

  // zwei Schüler:innen: nichts Besonderes
  const schlicht = liesVorpruefung((await w.aufruf("POST", "/plattform/zusammenfuehren/vorpruefung", { cookie: c1, user: "t1", body: { a: "mathe:k2", b: "physik:k3p" } })).json)!;
  assert.deepEqual(schlicht, { hindernis: null, rollenVerschieden: false, lehrkraft: false, sperrlistePaare: 0, einzelkindRechte: 0, zweiteNoetig: false });
  assert.deepEqual(zusammenPunkte(schlicht), []);

  // beide in Mathe: hartes Hindernis, kein „trotzdem“
  const doppelt = liesVorpruefung((await w.aufruf("POST", "/plattform/zusammenfuehren/vorpruefung", { cookie: c1, user: "t1", body: { a: "mathe:k2", b: "mathe:t3" } })).json)!;
  assert.equal(doppelt.hindernis?.code, "kollision");
  assert.equal(ausnahmeFuerCode(doppelt.hindernis?.code), null);

  // Sperrliste: ein abgelehnter Zweifelsfall zwischen k2 und k3p
  legeVorschlagAn(w.roh, { fach: "mathe", userId: "k2", schluessel: "s:iserv:s-k2" }, { fach: "physik", userId: "k3p", schluessel: "s:iserv:s-k3p" }, "mehrere-personen", nowIso);
  const vorschlag = liesVorschlaege((await w.aufruf("GET", "/plattform/vorschlaege", { cookie: c1, user: "t1" })).json)[0];
  assert.equal((await w.aufruf("POST", `/plattform/vorschlaege/${vorschlag.id}/ablehnen`, { cookie: c1, user: "t1" })).status, 200);
  const liste = liesVorpruefung((await w.aufruf("POST", "/plattform/zusammenfuehren/vorpruefung", { cookie: c1, user: "t1", body: { a: "mathe:k2", b: "physik:k3p" } })).json)!;
  assert.equal(liste.sperrlistePaare, 1);
  assert.equal(liste.zweiteNoetig, true);
  assert.deepEqual(zusammenPunkte(liste).map((p) => p.schalter), ["trotzSperrliste"]);

  // Einzelkind-Recht auf beiden Personen (als Kind): welche von beiden aufgegeben wird, entscheidet das Alter; die Rechte BEIDER Seiten zählen (das der Zielperson erfasst die angehängten Fächer)
  const t3 = personDerFachPerson(w.roh, "mathe", "t3")!;
  for (const [i, kind] of [personDerFachPerson(w.roh, "mathe", "k2")!, personDerFachPerson(w.roh, "physik", "k3p")!].entries()) {
    w.roh.prepare("INSERT INTO konto__klassenlehrkraft_kind (id, lehrkraft_person_id, kind_person_id, schuljahr, status, gesetzt_am) VALUES (?, ?, ?, 2026, 'aktiv', ?)").run(`kr${i}`, t3, kind, nowIso);
  }
  const kinder = liesVorpruefung((await w.aufruf("POST", "/plattform/zusammenfuehren/vorpruefung", { cookie: c1, user: "t1", body: { a: "mathe:k2", b: "physik:k3p" } })).json)!;
  assert.equal(kinder.einzelkindRechte, 2, "die Vorprüfung zählt die Einzelkind-Rechte beider Personen");
  assert.deepEqual(zusammenPunkte(kinder).map((p) => p.schalter), ["kinderRechteBestaetigt", "trotzSperrliste"]);
  assert.ok(zusammenPunkte({ rollenVerschieden: false, sperrlistePaare: 0, einzelkindRechte: 2 }).some((p) => p.schalter === "kinderRechteBestaetigt" && /2 Einzelkind-Rechte gehen/.test(p.text)));

  // ohne Wirkung: nichts geschrieben (kein Audit, keine Freigabe, keine Zusammenführung)
  assert.equal(zahl(w.roh, "konto__audit"), vorher.audit + 1 /* Ablehnen des Zweifelsfalls */);
  assert.equal(zahl(w.roh, "konto__freigabe"), vorher.freigaben);
  assert.equal(zahl(w.roh, "konto__person"), vorher.personen);

  // Unbekanntes, ohne Recht, schlechte Angaben
  assert.equal((await w.aufruf("POST", "/plattform/zusammenfuehren/vorpruefung", { cookie: c1, user: "t1", body: { a: "mathe:gibtsnicht", b: "physik:k3p" } })).status, 404);
  assert.equal((await w.aufruf("POST", "/plattform/zusammenfuehren/vorpruefung", { user: "t3", fachAdmin: true, body: { a: "mathe:k2", b: "physik:k3p" } })).status, 403);
  assert.equal((await w.aufruf("POST", "/plattform/zusammenfuehren/vorpruefung", { cookie: c1, user: "t1", body: { a: "mathe:k2" } })).status, 400);
  assert.equal(liesVorpruefung({ rollenVerschieden: "ja" }), null, "unlesbar: Der Dialog lässt dann nichts zu");
});

test("Zusammenführen aus der Oberfläche mit Lehrkraft und zwei Plattform-Admins: Dialog bestätigt vorab, die Anfrage trägt die Ausnahme, die zweite Person bestätigt (keine Sackgasse)", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  const c2 = await w.sitzung(w.p.t2, ADMIN_B);
  // Lehrkraft in Physik (k2p), Schüler:in in Mathe (k2): der häufige Bestandsfall, ohne vorhandenen Zweifelsfall
  const ohne = await dialogAngaben(w, c1, "t1", "mathe:k2", "physik:k2p", false);
  assert.equal(ohne.bereit, false, "ohne ausdrückliche Bestätigung lässt der Dialog das Senden nicht zu");
  assert.equal("rollenAusnahme" in ohne.angaben, false);
  const d = await dialogAngaben(w, c1, "t1", "mathe:k2", "physik:k2p");
  assert.equal(d.bereit, true);
  assert.equal(d.angaben.rollenAusnahme, true);
  const anfrage = await w.aufruf("POST", "/plattform/zusammenfuehren", { cookie: c1, user: "t1", body: d.angaben });
  assert.equal(anfrage.status, 202);
  const wartet = liesZusammenErgebnis(anfrage.json);
  assert.ok(wartet && wartet.wartet);
  const bestaetigt = await w.aufruf("POST", `/plattform/freigaben/${wartet.freigabe.id}/bestaetigen`, { cookie: c2, user: "t2" });
  assert.equal(bestaetigt.status, 200, "die zweite Person bestätigt ohne Regelverstoß");
  assert.equal(personDerFachPerson(w.roh, "mathe", "k2"), personDerFachPerson(w.roh, "physik", "k2p"));
});

test("Zweifelsfall bestätigen: auch bei anderem Grund als „rolle“ lassen sich die Ausnahmen mitschicken", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  const c2 = await w.sitzung(w.p.t2, ADMIN_B);
  legeVorschlagAn(w.roh, { fach: "mathe", userId: "k2", schluessel: "s:iserv:s-k2" }, { fach: "physik", userId: "k2p", schluessel: "s:iserv:s-k2p" }, "kennung-konflikt", nowIso);
  const v = liesVorschlaege((await w.aufruf("GET", "/plattform/vorschlaege", { cookie: c1, user: "t1" })).json)[0];
  assert.equal(v.grund, "kennung-konflikt");
  // wie bisher (ohne Schalter): wartet auf die zweite Person und läuft dort in die Rollenregel
  const alt = liesZusammenErgebnis((await w.aufruf("POST", `/plattform/vorschlaege/${v.id}/bestaetigen`, { cookie: c1, user: "t1" })).json);
  assert.ok(alt && alt.wartet);
  const zuSpaet = await w.aufruf("POST", `/plattform/freigaben/${alt.freigabe.id}/bestaetigen`, { cookie: c2, user: "t2" });
  assert.equal(zuSpaet.status, 409);
  assert.equal((await w.aufruf("POST", `/plattform/freigaben/${alt.freigabe.id}/ablehnen`, { cookie: c2, user: "t2" })).status, 200);
  // mit dem Schalter aus dem Dialog
  const d = await dialogAngaben(w, c1, "t1", `${v.a.fach}:${v.a.userId}`, `${v.b.fach}:${v.b.userId}`);
  const { a: _a, b: _b, ...schalter } = d.angaben;
  assert.deepEqual(schalter, { rollenAusnahme: true });
  const neu = liesZusammenErgebnis((await w.aufruf("POST", `/plattform/vorschlaege/${v.id}/bestaetigen`, { cookie: c1, user: "t1", body: schalter })).json);
  assert.ok(neu && neu.wartet);
  assert.equal((await w.aufruf("POST", `/plattform/freigaben/${neu.freigabe.id}/bestaetigen`, { cookie: c2, user: "t2" })).status, 200);
  assert.equal(personDerFachPerson(w.roh, "mathe", "k2"), personDerFachPerson(w.roh, "physik", "k2p"));
  assert.match(FREIGABE_NEU_ANFRAGEN, /neu anfragen/);
});

test("zusammenAngaben: nur bestätigte Punkte werden zu Schaltern, ein fremder Schalter kommt nie mit", () => {
  const punkte = zusammenPunkte({ rollenVerschieden: true, sperrlistePaare: 2, einzelkindRechte: 1 });
  assert.deepEqual(punkte.map((p) => p.schalter), ["rollenAusnahme", "kinderRechteBestaetigt", "trotzSperrliste"]);
  assert.equal(alleBestaetigt(punkte, ["rollenAusnahme"]), false);
  assert.equal(alleBestaetigt(punkte, ["rollenAusnahme", "kinderRechteBestaetigt", "trotzSperrliste"]), true);
  assert.deepEqual(zusammenAngaben("a", "b", punkte, ["rollenAusnahme", "trotzSperrliste"]), { a: "a", b: "b", rollenAusnahme: true, trotzSperrliste: true });
  assert.deepEqual(zusammenAngaben("a", "b", [], ["rollenAusnahme"]), { a: "a", b: "b" }, "ohne zutreffenden Punkt keine Ausnahme");
  assert.equal(alleBestaetigt([], []), true);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Listen: der Server filtert, sucht und liefert seitenweise (kein stilles Abschneiden bei 500)

test("Personenliste über 500 Personen: Seiten, Gesamtzahl, Filter und Suche im Server finden auch die Person hinter der ersten Seite", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  for (let i = 0; i < 510; i++) {
    legeFachPersonAn(w.mathe, `m${i}`, `Masse ${i}`, "student");
    kontoNachLogin(w.mathe, { userId: `m${i}`, rolle: "student", sub: `s-m${i}`, uuid: null }, { env: KONTO_AN, jetzt: nowIso });
  }
  // später angelegt, also hinter den ersten 500: Mathe und Physik, mit Umlaut-Großbuchstaben im Namen
  const spaet = new Date(T0 + 3_600_000).toISOString();
  legeFachPersonAn(w.mathe, "oe", "Özdemir Spät", "student");
  kontoNachLogin(w.mathe, { userId: "oe", rolle: "student", sub: "s-oe", uuid: "u-oe" }, { env: KONTO_AN, jetzt: spaet });
  legeFachPersonAn(w.physik, "oep", "Özdemir Spät", "student");
  kontoNachLogin(w.physik, { userId: "oep", rolle: "student", sub: "s-oep", uuid: "u-oe" }, { env: KONTO_AN, jetzt: spaet });

  const seite0 = (await w.aufruf("GET", "/plattform/personen", { cookie: c1, user: "t1" })).json;
  const p0 = liesPersonen(seite0);
  assert.equal(p0.length, 500, "höchstens eine Seite je Anfrage");
  const gesamt = liesGesamt(seite0, p0.length);
  assert.equal(gesamt, 519, "die Gesamtzahl nennt alle Personen (8 aus der Welt, 510 Masse, 1 spät), nicht nur die Seite");
  assert.ok(kuerzungText(p0.length, gesamt, "Personen")?.includes(`${gesamt}`), "die Oberfläche kann „Liste gekürzt“ zeigen");
  assert.equal(kuerzungText(5, 5, "Personen"), null);
  assert.ok(!p0.some((p) => p.zuordnungen.some((z) => z.userId === "oe")), "die späte Person steht nicht auf der ersten Seite");

  const seite1 = liesPersonen((await w.aufruf("GET", "/plattform/personen?offset=500", { cookie: c1, user: "t1" })).json);
  assert.equal(p0.length + seite1.length, gesamt);
  assert.equal(new Set([...p0, ...seite1].map((p) => p.id)).size, gesamt, "keine Person doppelt, keine fehlt");
  assert.ok(seite1.some((p) => p.zuordnungen.some((z) => z.userId === "oe")), "„weitere laden“ erreicht sie");

  // Filter im Server: nur mehrere Fächer, Fach, Suche (auch Großbuchstabe mit Umlaut, klein getippt)
  const mehrere = liesPersonen((await w.aufruf("GET", "/plattform/personen?mehrere=1", { cookie: c1, user: "t1" })).json);
  assert.deepEqual(mehrere.map((p) => p.zuordnungen.map((z) => z.userId).sort().join("+")).sort(), ["k1+k1p", "oe+oep"]);
  const physik = (await w.aufruf("GET", "/plattform/personen?fach=physik", { cookie: c1, user: "t1" })).json;
  assert.ok(liesPersonen(physik).every((p) => p.zuordnungen.some((z) => z.fach === "physik")));
  assert.equal(liesGesamt(physik, 0), 5, "k1, k2p, k3p, t3p und oe: nur die Personen mit Physik");
  const klein = liesPersonen((await w.aufruf("GET", `/plattform/personen?suche=${encodeURIComponent("özdemir")}`, { cookie: c1, user: "t1" })).json);
  assert.equal(klein.length, 1);
  assert.deepEqual(klein[0].zuordnungen.map((z) => z.userId), ["oe", "oep"]);
  const kombi = liesPersonen((await w.aufruf("GET", `/plattform/personen?suche=sp%C3%A4t&mehrere=1&fach=physik`, { cookie: c1, user: "t1" })).json);
  assert.equal(kombi.length, 1);
  assert.equal(liesPersonen((await w.aufruf("GET", "/plattform/personen?suche=Masse%205", { cookie: c1, user: "t1" })).json).length, 21, "Masse 5, Masse 50 bis 59 und Masse 500 bis 509");
  assert.equal(liesPersonen((await w.aufruf("GET", "/plattform/personen?suche=100%25", { cookie: c1, user: "t1" })).json).length, 0, "LIKE-Zeichen in der Suche sind entwertet");
  assert.equal((await w.aufruf("GET", "/plattform/personen?offset=-1", { cookie: c1, user: "t1" })).status, 400);
  assert.equal((await w.aufruf("GET", `/plattform/personen?suche=${"x".repeat(101)}`, { cookie: c1, user: "t1" })).status, 400);
});

test("Fach-Liste des Fach-Admins: Suche und Seiten im Server, Gesamtzahl, nur das eigene Fach", async () => {
  const w = welt();
  for (let i = 0; i < 505; i++) {
    legeFachPersonAn(w.mathe, `m${String(i).padStart(3, "0")}`, `Kind ${i}`, "student");
    kontoNachLogin(w.mathe, { userId: `m${String(i).padStart(3, "0")}`, rolle: "student", sub: `s-m${i}`, uuid: null }, { env: KONTO_AN, jetzt: nowIso });
  }
  const s0 = (await w.aufruf("GET", "/fach/zuordnungen", { user: "t3", fachAdmin: true })).json;
  assert.equal(liesFachZuordnungen(s0).length, 500);
  assert.equal(liesGesamt(s0, 0), 510, "k1, k2, t1, t2, t3 und 505 Kinder");
  const s1 = liesFachZuordnungen((await w.aufruf("GET", "/fach/zuordnungen?offset=500", { user: "t3", fachAdmin: true })).json);
  assert.equal(s1.length, 10);
  const treffer = (await w.aufruf("GET", "/fach/zuordnungen?suche=Kind%20504", { user: "t3", fachAdmin: true })).json;
  assert.deepEqual(liesFachZuordnungen(treffer).map((p) => p.userId), ["m504"]);
  assert.equal(liesGesamt(treffer, 0), 1);
  // Name aus einem anderen Fach findet nichts
  assert.equal(liesFachZuordnungen((await w.aufruf("GET", "/fach/zuordnungen?suche=Name%20k1p", { user: "t3", fachAdmin: true })).json).length, 0);
  assert.equal(liesFachZuordnungen((await w.aufruf("GET", "/fach/zuordnungen?suche=Name%20k1", { user: "t3", fachAdmin: true })).json).length, 1, "Name k1 im eigenen Fach");
});

test("Zweifelsfälle und Anträge melden die Gesamtzahl (Kürzung sichtbar)", async () => {
  const w = welt();
  const c1 = await w.sitzung(w.p.t1, ADMIN_A);
  legeVorschlagAn(w.roh, { fach: "mathe", userId: "k2", schluessel: "s:iserv:s-k2" }, { fach: "physik", userId: "k3p", schluessel: "s:iserv:s-k3p" }, "mehrere-personen", nowIso);
  const antwort = (await w.aufruf("GET", "/plattform/vorschlaege", { cookie: c1, user: "t1" })).json;
  assert.equal(liesGesamt(antwort, 0), 1);
  assert.equal(liesGesamt((await w.aufruf("GET", "/plattform/antraege", { cookie: c1, user: "t1" })).json, 0), 0);
  assert.equal(liesGesamt({ gesamt: "x" }, 3), 3, "unlesbare Zahl: gelesene Zeilen");
  assert.equal(liesGesamt({ gesamt: 2 }, 5), 5, "nie weniger als gelesen");
});

test("Status-Speicher: ein Wert unter 30 Sekunden genügt, gleichzeitige Anfragen teilen sich eine Antwort, `neu` liest immer, Fehler bleiben nicht hängen", async () => {
  let uhr = 1000;
  let aufrufe = 0;
  let antwort = { schicht: true, fachAdmin: false, plattformAdmin: true, frisch: true, zweitbestaetigung: false };
  const speicher = erzeugeStatusSpeicher(async () => { aufrufe++; return { ...antwort }; }, () => uhr);
  assert.equal(speicher.gemerkt(), null);
  const [x, y] = await Promise.all([speicher.laden(), speicher.laden()]);
  assert.equal(aufrufe, 1, "gleichzeitig: eine Anfrage");
  assert.deepEqual(x, y);
  await speicher.laden();
  assert.equal(aufrufe, 1, "Reiterwechsel innerhalb von 30 Sekunden: keine neue Anfrage");
  assert.equal(speicher.gemerkt()?.plattformAdmin, true);
  antwort = { ...antwort, frisch: false };
  assert.equal((await speicher.laden({ neu: true })).frisch, false, "nach einer Aktion neu gelesen");
  assert.equal(aufrufe, 2);
  uhr += STATUS_GUELTIG_MS + 1;
  await speicher.laden();
  assert.equal(aufrufe, 3, "nach 30 Sekunden wieder vom Server");
  // Fehler: kein Gedächtnis, die nächste Anfrage versucht es neu
  uhr += STATUS_GUELTIG_MS + 1;
  const kaputt = erzeugeStatusSpeicher(async () => { aufrufe++; throw new Error("offline"); }, () => uhr);
  await assert.rejects(kaputt.laden(), /offline/);
  await assert.rejects(kaputt.laden(), /offline/);
  assert.equal(kaputt.gemerkt(), null);
});

test("Meldungen des Servers an Lehrkräfte stehen ohne „du“ (Antrag)", async () => {
  const w = welt();
  const fremd = await w.aufruf("POST", "/antrag", { user: "t3", body: { kindUserId: "k2", zielFach: "physik" } });
  assert.equal(fremd.status, 404);
  assert.equal(fehlerSicht(fremd.fehler).text, "Dieses Kind gibt es in den eigenen Klassen nicht.");
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Textregeln der neuen Oberflächen-Dateien

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../src");
const DATEIEN = ["ui/AdminKonten.tsx", "ui/KontoAntrag.tsx", "ui/konto-admin-text.ts", "shared/konto-admin-types.ts", "konto-admin-api.ts", "ui/konto-admin.css"];
// Server: Antworten der Verwaltung des Kontos gehen an Lehrkräfte, auch über KontoAntrag und fehlerSicht in die Oberfläche
const SERVER_DATEIEN = [path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../konto/admin-routes.ts")];
const ohneKommentare = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").map((z) => z.replace(/^\s*\/\/.*$/, "").replace(/\s\/\/\s.*$/, "")).join("\n");

test("Textregeln: keine Gedankenstriche, kein „du“ in Texten an Lehrkräfte, keine nativen select", () => {
  for (const datei of DATEIEN) {
    const inhalt = fs.readFileSync(path.join(SRC, datei), "utf8");
    assert.ok(!/—|\s–\s/.test(inhalt), `${datei}: keine Gedankenstriche`);
    const code = ohneKommentare(inhalt);
    // alle Texte dieser Dateien gehen an Lehrkräfte (Verwaltung, Mein Konto für Lehrkräfte): sachlich, ohne „du“
    assert.ok(!/\b(du|dir|dich|dein|deine|deinen|deiner|euch)\b/i.test(code), `${datei}: Anrede „du“ in einem Text an Lehrkräfte`);
    assert.ok(!/<select[\s>]/.test(code), `${datei}: kein natives select (Select-Baustein nutzen)`);
    assert.ok(!/https?:\/\//.test(code), `${datei}: keine festen Adressen oder CDNs`);
  }
});

test("Textregeln, Server der Verwaltung: Meldungen an Lehrkräfte ohne „du“, keine Gedankenstriche", () => {
  for (const datei of SERVER_DATEIEN) {
    const inhalt = fs.readFileSync(datei, "utf8");
    assert.ok(!/—|\s–\s/.test(inhalt), `${path.basename(datei)}: keine Gedankenstriche`);
    assert.ok(!/\b(du|dir|dich|dein|deine|deinen|deiner|euch|warte)\b/i.test(ohneKommentare(inhalt)), `${path.basename(datei)}: Anrede „du“ in einer Meldung an Lehrkräfte`);
  }
  // „Mein Konto“ (Konto.tsx) ist die Seite von Kindern und Lehrkräften, dort gilt die Du-Form; Gedankenstriche nie
  assert.ok(!/—|\s–\s/.test(fs.readFileSync(path.join(SRC, "ui/Konto.tsx"), "utf8")), "Konto.tsx: keine Gedankenstriche");
});

test("Schulreste: keine Schulnamen, Domains oder Personen in den neuen Dateien", () => {
  const reste = [["ang", "ela"], ["iserv", "\\."], ["mathe", "mensch"], ["87", "\\.106"], ["osna", "br"]].map((t) => t.join("")).join("|");
  for (const datei of DATEIEN) {
    const inhalt = fs.readFileSync(path.join(SRC, datei), "utf8");
    assert.ok(!new RegExp(reste, "i").test(inhalt.replaceAll("IServ", "")), `${datei}: Schulrest`);
  }
});

test("Einheitliche Begriffe der Verwaltung: Verbinden, Nicht dieselbe Person, Konto statt Konto-Person, Vorgang, Kennung", () => {
  assert.equal(KNOPF_VERBINDEN, "Verbinden");
  assert.equal(KNOPF_NICHT_DIESELBE, "Nicht dieselbe Person");
  assert.equal(freigabeArtText({ art: "verknuepfen" }), "Zwei Fach-Personen von Hand verbinden");
  assert.equal(freigabeArtText({ art: "zusammenfuehren" }), "Zusammenführen zweier Konten");
  assert.equal(neuePersonenText(1), "Für eine der beiden Fach-Personen entsteht dabei erst ein Konto.");
  assert.equal(KONTO_ZAEHLER_TEXT.identitaeten, "Kennungen je Fach");
  assert.match(fachSuchText({ userId: "x", name: "Kim", rolle: "student", herkunft: "lokal", konto: false, auchIn: [] }), /noch ohne Konto$/);
  // alle Texte der Datei (Konstanten, Tabellen und die Ergebnisse der Funktionen oben) ohne die alten Wörter
  const texte: string[] = [];
  for (const wert of Object.values(KONTO_TEXTE)) {
    if (typeof wert === "string") texte.push(wert);
    else if (wert && typeof wert === "object") texte.push(...Object.values(wert as Record<string, unknown>).filter((x): x is string => typeof x === "string"));
  }
  texte.push(...Object.values(GRUND_TEXT), neuePersonenText(2) ?? "", freigabeArtText({ art: "entsperren" }), freigabeArtText({ art: "recht-vergeben" }), zweitHinweis({ zweitbestaetigung: true }), zweitHinweis({ zweitbestaetigung: false }));
  for (const t of texte) {
    assert.ok(!/Konto-Person|verknüpf|Verknüpf|Operation|Identität/.test(t), `alter Begriff in: ${t}`);
    assert.ok(!/—|\s–\s/.test(t), `Gedankenstrich in: ${t}`);
  }
});

test("Zweifelsfälle: Rolle und Klasse je Seite, damit gleichnamige Kinder zu unterscheiden sind", () => {
  assert.equal(klasseKurz({ name: "7c", jahrgang: 7 }), "Klasse 7c");
  assert.equal(klasseKurz({ name: "Klasse7c", jahrgang: 7 }), "Klasse 7c");
  assert.equal(klasseKurz({ name: "Bläserklasse", jahrgang: 6 }), "Bläserklasse (Jahrgang 6)");
  assert.equal(klasseKurz({ name: "Kurs Q1", jahrgang: null }), "Kurs Q1");
  assert.equal(vorschlagSeiteText({ fach: "mathe", userId: "k1", rolle: "student", klassen: [{ name: "7c", jahrgang: 7 }] }), "Mathe: Schüler:in, Klasse 7c");
  assert.equal(vorschlagSeiteText({ fach: "physik", userId: "l1", rolle: "teacher", klassen: [] }), "Physik: Lehrkraft, ohne Klasse");
  assert.equal(vorschlagSeiteText({ fach: "musik", userId: null, rolle: null, klassen: [] }), "Musik: nicht mehr vorhanden");
  // Prüfer: Rolle und Klassen kommen mit, Müll fällt weg, höchstens drei Klassen
  const v = liesVorschlaege({ vorschlaege: [{ id: "v", angelegt: "", grund: "rolle", a: { fach: "mathe", userId: "k", name: "Kim", rolle: "student", klassen: [{ name: "7c", jahrgang: 7 }, { name: 5 }, { name: "a" }, { name: "b" }, { name: "c" }] }, b: { fach: "physik", userId: "k2", name: "Kim" } }] });
  assert.deepEqual(v[0]!.a.klassen, [{ name: "7c", jahrgang: 7 }, { name: "a", jahrgang: null }, { name: "b", jahrgang: null }]);
  assert.equal(v[0]!.a.rolle, "student");
  assert.deepEqual(v[0]!.b.klassen, []);
  assert.equal(v[0]!.b.rolle, null);
});
