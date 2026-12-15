// Merici-App als Ganzes, Konto-Teil (server/konto/push-konto.ts; Plan einheitliche Anmeldung, Paket 16 und Ergänzung): Geräte der Konto-Person,
// Auswahl der Fächer, Sperre und Abmeldung vor dem Versand, Löschkette, Benachrichtigungen für alle Fächer mit Abweichung je Fach, Schlüssel
// für alle Fächer gleich, Ziel und Titel der Mitteilung. Ohne KONTO_SITZUNG passiert nichts.
// npx tsx --test packages/kern/server/tests/konto-push-app.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { createPublicKey, verify } from "node:crypto";
import { kontoNachLogin } from "../konto/personen.ts";
import { abmeldeMarke, sperren, zusammenfuehren } from "../konto/operationen.ts";
import { loescheKontoSpuren } from "../konto/loeschkette.ts";
import {
  entscheideBenachrichtigung, fachPersonenMitKontoAbo, faecherAusText, hatKontoAbo, kontoAbosFuerVersand, kontoBenachrichtigung, kontoBenachrichtigungsLage,
  kontoMitteilung, kontoVapid, kontoZiel, raeumeKontoAbosAuf, schluesselKennung, setzeBenachrichtigung, setzeBenachrichtigungFuer, speichereKontoAbo, MAX_KONTO_ABOS,
} from "../konto/push-konto.ts";
import { probeErlaubt } from "../konto/routen.ts";
import { vapidAuthorization } from "../push/webpush.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon, zahl } from "./konto-hilfe.ts";

const GEHEIM = "push-test-geheimnis-0123456789abcdefghij";
const ENV = { ...KONTO_AN, KONTO_SITZUNG: "an", KONTO_SITZUNG_FAECHER: KONTO_AN.FAECHER, KONTO_CODE_GEHEIMNIS: GEHEIM };
const OHNE_SITZUNG = { ...KONTO_AN, KONTO_CODE_GEHEIMNIS: GEHEIM };
const T0 = "2026-12-01T08:00:00.000Z";
const T1 = "2026-12-01T09:00:00.000Z";
const T2 = "2026-12-01T10:00:00.000Z";

const geraet = (n: number) => ({ endpoint: `https://web.push.apple.com/geraet-${n}`, p256dh: "p".repeat(87), auth: "a".repeat(22), device: "iPad, Merici-App" });

/** ein Kind in Mathe und Physik, verknüpft zu einer Konto-Person */
function welt() {
  const datei = neueGesamtdatei("push");
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  legeFachPersonAn(mathe, "m1");
  legeFachPersonAn(physik, "p1");
  const a = kontoNachLogin(mathe, { userId: "m1", rolle: "student", sub: "s1", uuid: "u1" }, { env: KONTO_AN, jetzt: T0 }) as { personId: string };
  kontoNachLogin(physik, { userId: "p1", rolle: "student", sub: "s1", uuid: "u1" }, { env: KONTO_AN, jetzt: T0 });
  const roh = rohVon(mathe);
  return { datei, mathe, physik, roh, person: a.personId };
}

test("Schlüssel der Merici-App: aus dem Geheimnis für alle Fächer abgeleitet, gleich in allen Fächern, ohne Geheimnis keine; der Ausweis ist prüfbar", () => {
  const a = kontoVapid({ KONTO_CODE_GEHEIMNIS: GEHEIM, PUBLIC_URL: "https://merici.example/mathe" })!;
  const b = kontoVapid({ KONTO_CODE_GEHEIMNIS: GEHEIM, PUBLIC_URL: "https://merici.example/physik" })!;
  assert.equal(a.publicKey, b.publicKey, "Mathe und Physik schicken mit demselben Schlüssel");
  assert.equal(a.subject, "https://merici.example");
  assert.equal(Buffer.from(a.publicKey, "base64url").length, 65);
  assert.notEqual(kontoVapid({ KONTO_CODE_GEHEIMNIS: GEHEIM + "x" })!.publicKey, a.publicKey);
  assert.equal(kontoVapid({}), null);
  assert.equal(kontoVapid({ KONTO_CODE_GEHEIMNIS: "zu-kurz" }), null);
  const kopf = vapidAuthorization("https://web.push.apple.com/x", a, Date.parse(T0));
  const [h, c, s] = /^vapid t=([^,]+), k=/.exec(kopf)![1].split(".");
  const pub = Buffer.from(a.publicKey, "base64url");
  const schluessel = createPublicKey({ key: { kty: "EC", crv: "P-256", x: pub.subarray(1, 33).toString("base64url"), y: pub.subarray(33).toString("base64url") }, format: "jwk" });
  assert.ok(verify("sha256", Buffer.from(`${h}.${c}`), { key: schluessel, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url")));
});

test("Abo der Konto-Person: eine Mitteilung aus Physik erreicht es, Mathe (nicht gewählt) nicht", () => {
  const w = welt();
  speichereKontoAbo(w.roh, w.person, geraet(1), ["physik", "unsinn!", "physik"], T1);
  assert.deepEqual(faecherAusText("physik,mathe,,x y"), ["mathe", "physik"]);
  const physik = kontoAbosFuerVersand(w.physik, "p1", ENV)!;
  assert.equal(physik.fach, "physik");
  assert.deepEqual(physik.abos.map((a) => a.endpoint), [geraet(1).endpoint]);
  assert.equal(physik.abos[0].faecher, "physik", "ungültige Fächer und Dubletten fallen weg");
  assert.deepEqual(kontoAbosFuerVersand(w.mathe, "m1", ENV)!.abos, [], "Mathe ist nicht gewählt");
  assert.equal(hatKontoAbo(w.physik, "p1", ENV), true);
  assert.equal(hatKontoAbo(w.mathe, "m1", ENV), false);
  assert.deepEqual(fachPersonenMitKontoAbo(w.physik, ENV), ["p1"]);
  assert.deepEqual(fachPersonenMitKontoAbo(w.mathe, ENV), []);
  // Auswahl ändern: ohne Liste bleibt sie, mit Liste gilt die neue
  speichereKontoAbo(w.roh, w.person, geraet(1), null, T2);
  assert.equal(kontoAbosFuerVersand(w.physik, "p1", ENV)!.abos[0].created_at, T2, "Auffrischen setzt die Zeit neu (wie bei den Fach-Abos)");
  assert.equal(kontoAbosFuerVersand(w.physik, "p1", ENV)!.abos[0].faecher, "physik", "ohne Liste bleiben die Fächer");
  speichereKontoAbo(w.roh, w.person, geraet(1), ["mathe", "physik"], T2);
  assert.equal(kontoAbosFuerVersand(w.mathe, "m1", ENV)!.abos.length, 1);
  assert.equal(zahl(w.roh, "konto__push_abo"), 1, "ein Gerät, eine Zeile");
});

test("Abmelden, neu anmelden, auffrischen: der Versand kommt wieder an", () => {
  const w = welt();
  speichereKontoAbo(w.roh, w.person, geraet(1), ["physik"], T0);
  // normales Abmelden in einem Fach setzt die Marke; danach meldet sich das Kind neu an und die Startseite frischt das Abo auf
  abmeldeMarke(w.roh, w.person, T1);
  speichereKontoAbo(w.roh, w.person, geraet(1), null, T2);
  const versand = kontoAbosFuerVersand(w.physik, "p1", ENV)!;
  assert.deepEqual(versand.abos.map((a) => a.endpoint), [geraet(1).endpoint], "das aufgefrischte Gerät überlebt die Marke");
  assert.equal(versand.abos[0].faecher, "physik");
  assert.equal(zahl(w.roh, "konto__push_abo"), 1);
});

test("Kein Versand an Geräte der Merici-App, wenn KONTO_SITZUNG aus ist oder die Schicht fehlt", () => {
  const w = welt();
  speichereKontoAbo(w.roh, w.person, geraet(1), ["physik"], T1);
  assert.equal(kontoAbosFuerVersand(w.physik, "p1", OHNE_SITZUNG), null);
  assert.equal(kontoAbosFuerVersand(w.physik, "p1", {}), null);
  assert.equal(hatKontoAbo(w.physik, "p1", OHNE_SITZUNG), false);
  assert.deepEqual(fachPersonenMitKontoAbo(w.physik, OHNE_SITZUNG), []);
  assert.equal(kontoBenachrichtigung(w.physik, "p1", "hausaufgaben", OHNE_SITZUNG), undefined);
  assert.equal(zahl(w.roh, "konto__push_abo"), 1, "nichts gelöscht");
});

test("Abmeldung und Sperre verhindern den Versand: ältere Abos fallen weg, gesperrt fällt alles weg", () => {
  const w = welt();
  speichereKontoAbo(w.roh, w.person, geraet(1), ["physik"], T0);
  speichereKontoAbo(w.roh, w.person, geraet(2), ["physik"], T2);
  abmeldeMarke(w.roh, w.person, T1);
  assert.deepEqual(kontoAbosFuerVersand(w.physik, "p1", ENV)!.abos.map((a) => a.endpoint), [geraet(2).endpoint], "das Gerät von vor der Abmeldung ist weg");
  assert.equal(zahl(w.roh, "konto__push_abo"), 1);
  // Sperre: der Versand findet nichts mehr, auch wenn ein Abo neu dazukam (Sperre löscht sie ohnehin)
  sperren(w.roh, w.person, { jetzt: T2 });
  assert.equal(zahl(w.roh, "konto__push_abo"), 0, "Sperren löscht die Geräte der Merici-App");
  w.roh.prepare("INSERT INTO konto__push_abo (id, person_id, endpoint, p256dh, auth, faecher, created_at) VALUES ('x', ?, 'https://web.push.apple.com/spaet', 'p', 'a', 'physik', '2027-01-01T00:00:00.000Z')").run(w.person);
  assert.deepEqual(kontoAbosFuerVersand(w.physik, "p1", ENV)!.abos, []);
  assert.equal(zahl(w.roh, "konto__push_abo"), 0);
  assert.equal(raeumeKontoAbosAuf(w.physik, new Date(T2), ENV), 0);
});

test("Prüfung vor dem Versand ist fail-closed: fehlt die Konto-Person der Zuordnung, wirft sie", () => {
  const w = welt();
  speichereKontoAbo(w.roh, w.person, geraet(1), ["physik"], T1);
  w.roh.exec("PRAGMA foreign_keys = OFF");
  w.roh.exec("DELETE FROM konto__person");
  assert.throws(() => kontoAbosFuerVersand(w.physik, "p1", ENV));
});

test("Höchstens acht Geräte je Person; dasselbe Gerät gehört der zuletzt angemeldeten Person", () => {
  const w = welt();
  for (let i = 0; i < MAX_KONTO_ABOS + 2; i++) speichereKontoAbo(w.roh, w.person, geraet(i), ["physik"], new Date(Date.parse(T0) + i * 1000).toISOString());
  assert.equal(zahl(w.roh, "konto__push_abo"), MAX_KONTO_ABOS);
  legeFachPersonAn(w.physik, "p2");
  const b = kontoNachLogin(w.physik, { userId: "p2", rolle: "student", sub: "s2", uuid: "u2" }, { env: KONTO_AN, jetzt: T0 }) as { personId: string };
  speichereKontoAbo(w.roh, b.personId, geraet(9), ["physik"], T2);
  assert.equal(kontoAbosFuerVersand(w.physik, "p1", ENV)!.abos.some((a) => a.endpoint === geraet(9).endpoint), false);
  assert.equal(kontoAbosFuerVersand(w.physik, "p2", ENV)!.abos[0].created_at, T2, "neue Person: neue Zeit (die Abmelde-Marke der alten Person trifft es nicht)");
});

test("Aufräumen: Geräte ohne Zustellung seit 120 Tagen gehen", () => {
  const w = welt();
  speichereKontoAbo(w.roh, w.person, geraet(1), ["physik"], "2026-06-01T00:00:00.000Z");
  speichereKontoAbo(w.roh, w.person, geraet(2), ["physik"], T1);
  assert.equal(raeumeKontoAbosAuf(w.physik, new Date(T2), ENV), 1);
  assert.equal(zahl(w.roh, "konto__push_abo"), 1);
  assert.equal(raeumeKontoAbosAuf(w.physik, new Date(T2), {}), 0, "ohne Schicht nichts");
});

test("Löschkette räumt Geräte und Benachrichtigungen mit der Person ab; Zusammenführen nimmt sie mit", () => {
  const w = welt();
  speichereKontoAbo(w.roh, w.person, geraet(1), ["physik"], T1);
  setzeBenachrichtigung(w.roh, w.person, "hausaufgaben", null, "an", T1);
  setzeBenachrichtigung(w.roh, w.person, "hausaufgaben", "physik", "aus", T1);
  loescheKontoSpuren(w.roh, "mathe", "m1", { jetzt: T2 });
  assert.equal(zahl(w.roh, "konto__push_abo"), 1, "Physik hängt noch an der Person");
  loescheKontoSpuren(w.roh, "physik", "p1", { jetzt: T2 });
  assert.equal(zahl(w.roh, "konto__push_abo"), 0);
  assert.equal(zahl(w.roh, "konto__benachrichtigung"), 0);

  // Zusammenführen: zwei Personen, Geräte und Einstellungen wandern zur Zielperson, bei gleicher Einstellung gilt die der Zielperson
  const v = welt();
  legeFachPersonAn(v.physik, "p9");
  const zweite = (kontoNachLogin(v.physik, { userId: "p9", rolle: "student", sub: "s9", uuid: null }, { env: KONTO_AN, jetzt: T0 }) as { personId: string }).personId;
  v.roh.prepare("DELETE FROM konto__zuordnung WHERE fach = 'physik' AND user_id = 'p1'").run();
  v.roh.prepare("DELETE FROM konto__identitaet WHERE fach = 'physik' AND user_id = 'p1'").run();
  speichereKontoAbo(v.roh, zweite, geraet(5), ["physik"], T1);
  setzeBenachrichtigung(v.roh, v.person, "hausaufgaben", null, "an", T1);
  setzeBenachrichtigung(v.roh, zweite, "hausaufgaben", null, "aus", T1);
  setzeBenachrichtigung(v.roh, zweite, "uebung", null, "an", T1);
  zusammenfuehren(v.roh, v.person, zweite, { jetzt: T2 });
  const ziel = (v.roh.prepare("SELECT person_id FROM konto__zuordnung WHERE fach = 'mathe' AND user_id = 'm1'").get() as { person_id: string }).person_id;
  assert.equal((v.roh.prepare("SELECT count(*) AS n FROM konto__push_abo WHERE person_id = ?").get(ziel) as { n: number }).n, 1);
  assert.equal(zahl(v.roh, "konto__benachrichtigung"), 2, "je Art eine Zeile, keine Dublette");
});

test("Zusammenführen hält die Grenze von acht Geräten je Person ein: die ältesten fallen weg", () => {
  const v = welt();
  legeFachPersonAn(v.physik, "p9");
  const zweite = (kontoNachLogin(v.physik, { userId: "p9", rolle: "student", sub: "s9", uuid: null }, { env: KONTO_AN, jetzt: T0 }) as { personId: string }).personId;
  v.roh.prepare("DELETE FROM konto__zuordnung WHERE fach = 'physik' AND user_id = 'p1'").run();
  v.roh.prepare("DELETE FROM konto__identitaet WHERE fach = 'physik' AND user_id = 'p1'").run();
  const zeit = (i: number) => new Date(Date.parse(T0) + i * 60_000).toISOString();
  for (let i = 0; i < 6; i++) speichereKontoAbo(v.roh, v.person, geraet(i), ["physik"], zeit(i));
  for (let i = 6; i < 12; i++) speichereKontoAbo(v.roh, zweite, geraet(i), ["physik"], zeit(i));
  zusammenfuehren(v.roh, v.person, zweite, { jetzt: T2 });
  assert.equal(zahl(v.roh, "konto__push_abo"), MAX_KONTO_ABOS);
  const uebrig = (v.roh.prepare("SELECT endpoint FROM konto__push_abo ORDER BY created_at").all() as { endpoint: string }[]).map((r) => r.endpoint);
  assert.deepEqual(uebrig, Array.from({ length: MAX_KONTO_ABOS }, (_, i) => geraet(i + 12 - MAX_KONTO_ABOS).endpoint), "die neuesten acht bleiben");
});

test("Neues Geheimnis: Abos mit dem alten Schlüssel fallen vor dem Versand und beim Aufräumen weg, ohne Kennung bleiben sie", () => {
  const w = welt();
  const alt = schluesselKennung(kontoVapid({ KONTO_CODE_GEHEIMNIS: GEHEIM + "-alt" })!.publicKey);
  const neu = schluesselKennung(kontoVapid(ENV)!.publicKey);
  assert.notEqual(alt, neu);
  speichereKontoAbo(w.roh, w.person, { ...geraet(1), schluessel: alt }, ["physik"], T1);
  speichereKontoAbo(w.roh, w.person, { ...geraet(2), schluessel: neu }, ["physik"], T1);
  speichereKontoAbo(w.roh, w.person, geraet(3), ["physik"], T1);
  assert.deepEqual(kontoAbosFuerVersand(w.physik, "p1", ENV)!.abos.map((a) => a.endpoint), [geraet(2).endpoint, geraet(3).endpoint]);
  assert.equal(zahl(w.roh, "konto__push_abo"), 2);
  speichereKontoAbo(w.roh, w.person, { ...geraet(4), schluessel: alt }, ["mathe"], T1);
  assert.equal(raeumeKontoAbosAuf(w.physik, new Date(T2), { ...ENV, KONTO_CODE_GEHEIMNIS: undefined }), 0, "ohne Geheimnis kein Vergleich");
  assert.equal(raeumeKontoAbosAuf(w.physik, new Date(T2), ENV), 1);
  assert.equal(zahl(w.roh, "konto__push_abo"), 2);
});

test("Test-Mitteilung: höchstens fünf in zehn Minuten je Person", () => {
  const t = Date.parse(T0);
  for (let i = 0; i < 5; i++) assert.equal(probeErlaubt("drossel-a", t + i * 1000), true);
  assert.equal(probeErlaubt("drossel-a", t + 6000), false);
  assert.equal(probeErlaubt("drossel-b", t + 6000), true, "andere Person unberührt");
  assert.equal(probeErlaubt("drossel-a", t + 10 * 60 * 1000 + 1000), true, "nach zehn Minuten wieder");
});

test("Gemischte Konto-Sitzung: „Mein Konto“ bietet nur Fächer mit Konto-Sitzung an, die übrigen stehen als Hinweis", () => {
  const w = welt();
  const nurMathe = { ...ENV, KONTO_SITZUNG_FAECHER: "mathe" };
  const lage = kontoBenachrichtigungsLage(w.mathe, "m1", nurMathe)!;
  assert.deepEqual(lage.faecher.map((f) => f.fach), ["mathe"]);
  assert.deepEqual(lage.ohneKonto, ["physik"]);
  assert.throws(() => setzeBenachrichtigungFuer(w.mathe, "m1", "hausaufgaben", "physik", "aus", nurMathe), /nicht zu deinem Konto/);
  assert.equal(zahl(w.roh, "konto__benachrichtigung"), 0, "kein Eintrag, den Physik nie liest");
  // ohne die Variable (kein Verteiler): nur das eigene Fach
  const ohneListe = { ...ENV, KONTO_SITZUNG_FAECHER: undefined };
  assert.deepEqual(kontoBenachrichtigungsLage(w.mathe, "m1", ohneListe)!.faecher.map((f) => f.fach), ["mathe"]);
  // unbekannte oder nicht laufende Fächer in der Liste zählen nicht
  assert.deepEqual(kontoBenachrichtigungsLage(w.mathe, "m1", { ...ENV, KONTO_SITZUNG_FAECHER: "mathe,physik,erfunden" })!.faecher.map((f) => f.fach), ["mathe", "physik"]);
});

test("Regel: Fach, sonst alle Fächer, sonst Fach-Einstellung (undefined)", () => {
  const z = (art: string, fach: string | null, an: number) => ({ art, fach, an });
  // global aus, Fach an: nur dieses Fach
  const a = [z("hausaufgaben", null, 0), z("hausaufgaben", "physik", 1)];
  assert.equal(entscheideBenachrichtigung(a, "hausaufgaben", "physik"), true);
  assert.equal(entscheideBenachrichtigung(a, "hausaufgaben", "mathe"), false);
  // global an, Fach aus
  const b = [z("hausaufgaben", null, 1), z("hausaufgaben", "mathe", 0)];
  assert.equal(entscheideBenachrichtigung(b, "hausaufgaben", "mathe"), false);
  assert.equal(entscheideBenachrichtigung(b, "hausaufgaben", "physik"), true);
  // ohne Konto-Eintrag: undefined (dann push_prefs)
  assert.equal(entscheideBenachrichtigung(b, "uebung", "mathe"), undefined);
  assert.equal(entscheideBenachrichtigung([], "hausaufgaben", "mathe"), undefined);
});

test("Benachrichtigungen über die Fach-Person: global aus und Fach an, „wie alle“ entfernt die Abweichung, push_prefs bleibt unberührt", () => {
  const w = welt();
  assert.equal(kontoBenachrichtigung(w.mathe, "m1", "hausaufgaben", ENV), undefined, "ohne Eintrag: Fach-Einstellung");
  assert.equal(setzeBenachrichtigungFuer(w.mathe, "m1", "hausaufgaben", null, "aus", ENV), true);
  assert.equal(setzeBenachrichtigungFuer(w.physik, "p1", "hausaufgaben", "physik", "an", ENV), true);
  assert.equal(kontoBenachrichtigung(w.mathe, "m1", "hausaufgaben", ENV), false);
  assert.equal(kontoBenachrichtigung(w.physik, "p1", "hausaufgaben", ENV), true);
  setzeBenachrichtigungFuer(w.physik, "p1", "hausaufgaben", "physik", "wie-alle", ENV);
  assert.equal(kontoBenachrichtigung(w.physik, "p1", "hausaufgaben", ENV), false, "wie alle: aus");
  setzeBenachrichtigungFuer(w.physik, "p1", "hausaufgaben", null, "wie-alle", ENV);
  assert.equal(kontoBenachrichtigung(w.physik, "p1", "hausaufgaben", ENV), undefined, "nicht festgelegt");
  assert.throws(() => setzeBenachrichtigungFuer(w.physik, "p1", "hausaufgaben", "musik", "an", ENV), /nicht zu deinem Konto/);
  assert.equal(setzeBenachrichtigungFuer(w.physik, "p1", "hausaufgaben", null, "an", OHNE_SITZUNG), false, "ohne Konto-Sitzung nichts");
  const lage = kontoBenachrichtigungsLage(w.mathe, "m1", ENV)!;
  assert.equal(lage.fach, "mathe");
  assert.deepEqual(lage.faecher.map((f) => f.fach), ["mathe", "physik"]);
  // eine Fach-Person ohne Zuordnung behält nur die Fach-Einstellung
  legeFachPersonAn(w.mathe, "ohne");
  assert.equal(kontoBenachrichtigung(w.mathe, "ohne", "hausaufgaben", ENV), undefined);
  assert.equal(kontoBenachrichtigungsLage(w.mathe, "ohne", ENV), null);
});

test("Mitteilung für die Merici-App: Fach vorn im Titel, Ziel /<fach>/#/…, eigenes Thema, offene Hausaufgaben", () => {
  const m = kontoMitteilung("physik", { title: "Neue Hausaufgabe", body: "Bis Freitag.", url: "https://merici.example/physik/#/hausaufgaben", tag: "hausaufgaben" }, 2);
  assert.equal(m.title, "Physik: Neue Hausaufgabe");
  assert.equal(m.url, "/physik/#/hausaufgaben");
  assert.equal(m.tag, "physik-hausaufgaben");
  assert.equal(m.fach, "physik");
  assert.equal(m.offen, 2);
  assert.equal(kontoMitteilung("mathe", { body: "x" }).title, "Mathe");
  assert.equal(kontoMitteilung("mathe", { body: "x" }, null).offen, undefined);
  assert.equal(kontoZiel("mathe", "/#/lehrkraft/challenges"), "/mathe/#/lehrkraft/challenges");
  assert.equal(kontoZiel("mathe", "#/x"), "/mathe/#/x");
  assert.equal(kontoZiel("mathe", undefined), "/mathe/");
  assert.equal(kontoZiel("mathe", "https://merici.example/mathe"), "/mathe/");
  assert.equal(kontoZiel("mathe", "https://merici.example/physik/#/x"), "/mathe/", "fremdes Fach: Startseite des Fachs");
  assert.equal(kontoZiel("mathe", "//boese.example/x"), "/mathe/");
  assert.equal(kontoZiel("mathe", "javascript:alert(1)"), "/mathe/");
});
