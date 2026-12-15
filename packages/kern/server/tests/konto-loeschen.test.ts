// Löschkette, Auskunft und Löschen über alle Fächer, Fristen des Aufräumlaufs (Paket 8a): konto/loeschkette.ts, auskunft.ts, aufraeumen.ts,
// bereinigen.ts, freigabe.ts, merge/konten-betrieb.ts (kontenAuskunft, kontenLoeschen). Geprüft wird vor allem, was stehen bleibt und was nicht:
// gesperrte Personen und die Sperrliste überleben den Lauf, Klartext und Namen nicht; ein nicht schreibbares Löschprotokoll hält alles an.
// npx tsx --test packages/kern/server/tests/konto-loeschen.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { bereinigeKonto } from "../konto/bereinigen.ts";
import { BEREINIGEN_ABSTAND_STUNDEN, bereinigeKontoWennFaellig, kontoAufraeumen } from "../konto/aufraeumen.ts";
import { inTransaktion } from "../konto/db.ts";
import { legeFreigabeAn } from "../konto/freigabe.ts";
import { loescheKontoSpuren, schuljahresEnde, sperrmarkenVerfall } from "../konto/loeschkette.ts";
import { PROTOKOLL_DATEI, liesProtokoll } from "../konto/loeschprotokoll.ts";
import { kontoNachLogin, personDerFachPerson, type KontoLogin } from "../konto/personen.ts";
import { KontoFehler, sperren, trennen } from "../konto/operationen.ts";
import { protokolliereZugriff } from "../konto/zugriff.ts";
import { istGesperrtesPaar, legeVorschlagAn } from "../konto/vorschlaege.ts";
import { kontenAuskunft, kontenLoeschen } from "../merge/konten-betrieb.ts";
import type { FachDatabase } from "../fach-db/fach-database.ts";
import { KONTO_AN, fachMitKonto, legeFachPersonAn, neueGesamtdatei, rohVon, zahl, zeilen } from "./konto-hilfe.ts";

const T0 = "2026-12-10T08:00:00.000Z";
const JETZT = new Date(T0);

function welt() {
  const datei = neueGesamtdatei("loeschen");
  const ordner = path.dirname(datei);
  const mathe = fachMitKonto(datei, "mathe");
  const physik = fachMitKonto(datei, "physik");
  const roh = rohVon(mathe);
  const login = (db: FachDatabase, userId: string, rolle: "teacher" | "student", l: Partial<KontoLogin> = {}) => {
    legeFachPersonAn(db, userId, `Name ${userId}`, rolle);
    kontoNachLogin(db, { userId, rolle, sub: l.sub ?? `s-${userId}`, uuid: l.uuid ?? null }, { env: KONTO_AN, jetzt: T0 });
    return personDerFachPerson(roh, db.fach, userId)!;
  };
  const p = {
    k1: login(mathe, "k1", "student", { uuid: "u-k1" }),
    k1p: login(physik, "k1p", "student", { uuid: "u-k1" }),
    k2: login(mathe, "k2", "student"),
    t1: login(mathe, "t1", "teacher", { uuid: "u-t1" }),
    t1p: login(physik, "t1p", "teacher", { uuid: "u-t1" }),
  };
  assert.equal(p.k1, p.k1p);
  assert.equal(p.t1, p.t1p);
  return { datei, ordner, mathe, physik, roh, p };
}

test("Löschkette: Sperrmarke gegen die andere Fach-Person, Klartext weg, Hash bleibt; die Person bleibt, solange eine Zuordnung übrig ist", () => {
  const w = welt();
  // Sperrliste mit Klartext: dieses Kind gegen ein anderes Kind in Physik abgelehnt
  const k3p = "k3p";
  legeFachPersonAn(w.physik, k3p, "Name k3p");
  kontoNachLogin(w.physik, { userId: k3p, rolle: "student", sub: "s-k3p", uuid: null }, { env: KONTO_AN, jetzt: T0 });
  legeVorschlagAn(w.roh, { fach: "mathe", userId: "k1", schluessel: "s:iserv:s-k1" }, { fach: "physik", userId: k3p, schluessel: "s:iserv:s-k3p" }, "mehrere-personen", T0);
  w.roh.prepare("UPDATE konto__verknuepfung_vorschlag SET status = 'abgelehnt'").run();
  // ein Antrag für dieses Kind (Freitext), ein Einzelkind-Recht mit Namen
  w.roh.prepare("INSERT INTO konto__antrag (id, created_at, person_id, fach, kind_user_id, ziel_fach, text, status) VALUES ('a1', ?, ?, 'mathe', 'k1', 'physik', 'Anna M.', 'offen')").run(T0, w.p.t1);
  w.roh.prepare("INSERT INTO konto__klassenlehrkraft_kind (id, lehrkraft_person_id, kind_person_id, schuljahr, status, gesetzt_am, kind_name) VALUES ('e1', ?, ?, 2026, 'aktiv', ?, 'Anna M.')").run(w.p.t1, w.p.k1, T0);

  let e!: ReturnType<typeof loescheKontoSpuren>;
  inTransaktion(w.roh, () => {
    e = loescheKontoSpuren(w.roh, "mathe", "k1", { jetzt: T0, ordner: w.ordner });
    w.roh.prepare("DELETE FROM mathe__users WHERE id = 'k1'").run();
    e.schreibeProtokoll();
  });
  assert.equal(e.personGeloescht, false, "k1p lebt in Physik, die Person bleibt");
  assert.equal(e.person, w.p.k1);
  assert.equal(e.antraege, 1);
  assert.equal(e.vorschlaegeReduziert, 1);
  assert.equal(zahl(w.roh, "konto__antrag"), 0);
  // die Sperrmarke gegen k1p ist da (die gelöschte Seite nur als Hash), die Zuordnung von mathe/k1 ist weg
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__zuordnung WHERE fach = 'mathe' AND user_id = 'k1'")[0].n, 0);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__identitaet WHERE fach = 'mathe' AND user_id = 'k1'")[0].n, 0);
  const marken = zeilen(w.roh, "SELECT user_a, schluessel_a, user_b, schluessel_b, verfaellt_am, status FROM konto__verknuepfung_vorschlag");
  assert.ok(marken.length >= 2, "Marke gegen k1p und reduzierte Zeile gegen k3p");
  for (const m of marken) {
    assert.ok(m.verfaellt_am, "jede Zeile hat jetzt ein Verfallsdatum");
    assert.ok(m.schluessel_a === null || m.user_a !== null, "ohne Fach-Person keine Klartext-Kennung auf dieser Seite");
    assert.ok(m.user_a !== "k1" && m.user_b !== "k1");
  }
  assert.equal(istGesperrtesPaar(w.roh, { fach: "mathe", schluessel: ["s:iserv:s-k1"] }, { fach: "physik", schluessel: ["s:iserv:s-k1p"] }, T0), true, "k1 und k1p bleiben getrennt, auch nach dem Löschen und der Neuanmeldung");
  assert.equal(istGesperrtesPaar(w.roh, { fach: "mathe", schluessel: ["s:iserv:s-k1"] }, { fach: "physik", schluessel: ["s:iserv:s-k3p"] }, T0), true, "die Ablehnung bleibt als Hash");
  assert.equal(zeilen(w.roh, "SELECT kind_name FROM konto__klassenlehrkraft_kind")[0].kind_name, null, "Klarname im Einzelkind-Recht weg");
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__audit WHERE art = 'fach-person-geloescht'")[0].n, 1);
  const prot = liesProtokoll(w.ordner)!;
  assert.ok(prot.eintraege.some((x) => x.art === "kind-geloescht"));
  assert.ok(!fs.readFileSync(path.join(w.ordner, PROTOKOLL_DATEI), "utf8").includes("k1"), "kein Klartext im Löschprotokoll");
});

test("Löschkette: die letzte Zuordnung nimmt die Person mit (Audit ohne Person, Freigaben der Person weg, entschieden_von leer)", () => {
  const w = welt();
  // f1: von k1 angefragt, von k2 entschieden; f2: von k2 angefragt
  const f1 = legeFreigabeAn(w.roh, "entsperren", { person: w.p.k1 }, w.p.k1, T0);
  w.roh.prepare("UPDATE konto__freigabe SET entschieden_von = ?, status = 'ausgefuehrt' WHERE id = ?").run(w.p.k2, f1.id);
  const f2 = legeFreigabeAn(w.roh, "entsperren", { person: w.p.k1 }, w.p.k2, T0);
  assert.equal(zahl(w.roh, "konto__freigabe"), 2);
  const vorher = zahl(w.roh, "konto__person");
  inTransaktion(w.roh, () => {
    const e = loescheKontoSpuren(w.roh, "mathe", "k2", { jetzt: T0, ordner: w.ordner });
    assert.equal(e.personGeloescht, true);
    assert.equal(e.sperrmarken, 0);
    w.roh.prepare("DELETE FROM mathe__users WHERE id = 'k2'").run();
    e.schreibeProtokoll();
  });
  assert.equal(zahl(w.roh, "konto__person"), vorher - 1);
  assert.deepEqual(zeilen(w.roh, "SELECT id, entschieden_von FROM konto__freigabe"), [{ id: f1.id, entschieden_von: null }], "kein hängender Verweis (entschieden_von hat bewusst keinen Fremdschlüssel), die Freigabe des gelöschten Antragstellers ist weg");
  assert.ok(f2.id);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__audit WHERE art = 'fach-person-geloescht' AND person_id IS NOT NULL")[0].n, 0, "ohne Verweis auf die gelöschte Person");
  // k1 lebt in zwei Fächern: erst das erste Fach löschen, die Freigabe (Antragsteller k1) bleibt, dann das zweite: sie fällt mit der Person weg
  inTransaktion(w.roh, () => {
    loescheKontoSpuren(w.roh, "mathe", "k1", { jetzt: T0, ordner: null });
    w.roh.prepare("DELETE FROM mathe__users WHERE id = 'k1'").run();
  });
  assert.equal(zahl(w.roh, "konto__freigabe"), 1, "die Person lebt in Physik, ihre Freigabe bleibt");
  inTransaktion(w.roh, () => {
    loescheKontoSpuren(w.roh, "physik", "k1p", { jetzt: T0, ordner: null });
    w.roh.prepare("DELETE FROM physik__users WHERE id = 'k1p'").run();
  });
  assert.equal(zahl(w.roh, "konto__freigabe"), 0, "mit der letzten Zuordnung ist die Person und ihre Freigabe (ON DELETE CASCADE) weg");
});

test("Löschprotokoll nicht schreibbar: schreibeProtokoll wirft, die Transaktion des Aufrufers nimmt alles zurück (fail-closed)", () => {
  const w = welt();
  fs.mkdirSync(path.join(w.ordner, PROTOKOLL_DATEI));
  const vorher = zahl(w.roh, "konto__zuordnung");
  assert.throws(() => inTransaktion(w.roh, () => {
    const e = loescheKontoSpuren(w.roh, "mathe", "k2", { jetzt: T0, ordner: w.ordner });
    w.roh.prepare("DELETE FROM mathe__users WHERE id = 'k2'").run();
    e.schreibeProtokoll();
  }));
  assert.equal(zahl(w.roh, "konto__zuordnung"), vorher);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM mathe__users WHERE id = 'k2'")[0].n, 1, "die Fach-Zeile ist noch da");
});

test("Sperrmarken-Verfall: Ende des Schuljahres, höchstens zwölf Monate", () => {
  assert.equal(schuljahresEnde(new Date("2026-12-10T08:00:00.000Z")).toISOString(), "2027-07-31T23:59:59.000Z");
  assert.equal(schuljahresEnde(new Date("2026-07-31T10:00:00.000Z")).toISOString(), "2026-07-31T23:59:59.000Z");
  assert.equal(schuljahresEnde(new Date("2026-08-01T00:00:00.000Z")).toISOString(), "2027-07-31T23:59:59.000Z");
  assert.equal(sperrmarkenVerfall("2026-12-10T08:00:00.000Z"), "2027-07-31T23:59:59.000Z");
  assert.equal(sperrmarkenVerfall("2026-08-01T00:00:00.000Z"), "2027-07-31T23:59:59.000Z", "knapp nach dem Stichtag: fast zwölf Monate, nicht mehr");
  assert.ok(sperrmarkenVerfall("2026-07-30T00:00:00.000Z") < "2026-08-01", "kurz vor dem Stichtag: bald vorbei");
});

test("Auskunft und Löschen über alle Fächer: nur Zahlen; Kind ohne Flag, Lehrkraft nur mit Flag; Trockenlauf ändert nichts", async () => {
  const w = welt();
  w.mathe.prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at, renewed_at) VALUES ('s1', 'k1', ?, ?, ?)").run(T0, "2999-01-01T00:00:00.000Z", T0);
  w.physik.prepare("INSERT INTO push_subscriptions (id, user_id, endpoint, created_at) VALUES ('p1', 'k1p', 'https://push.example/e', ?)").run(T0);
  w.mathe.prepare("INSERT INTO practice_sheets (id, owner_id, title) VALUES ('b1', 't1', 'Blatt')").run();
  w.mathe.prepare("INSERT INTO classes (id, name, owner_id) VALUES ('c1', '7a', 't1')").run();

  const au = kontenAuskunft(w.ordner, "mathe:k1");
  assert.equal(au.person, w.p.k1);
  assert.deepEqual(au.fachPersonen.map((f) => f.fach), ["mathe", "physik"]);
  const m = au.fachPersonen[0].tabellen;
  assert.deepEqual(m.find((t) => t.tabelle === "sessions"), { tabelle: "sessions", spalte: "user_id", zeilen: 1, aktion: "CASCADE" });
  assert.deepEqual(au.fachPersonen[1].tabellen.find((t) => t.tabelle === "push_subscriptions"), { tabelle: "push_subscriptions", spalte: "user_id", zeilen: 1, aktion: "CASCADE" });
  const text = JSON.stringify(au);
  assert.ok(!text.includes("u-k1") && !text.includes("Name k1") && !text.includes("push.example"), "weder Kennung noch Name noch Endpunkt");
  assert.throws(() => kontenAuskunft(w.ordner, "mathe:gibt-es-nicht"), (e) => e instanceof KontoFehler && e.code === "unbekannt");

  // Trockenlauf: berichtet, ändert nichts
  const trocken = await kontenLoeschen(w.ordner, "mathe:k1", {});
  assert.equal(trocken.trocken, true);
  assert.equal(trocken.sicherung, null);
  assert.deepEqual(trocken.faecher.map((f) => [f.fach, f.fachZeileGeloescht]), [["mathe", true], ["physik", true]]);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM mathe__users WHERE id = 'k1'")[0].n, 1);
  assert.equal(liesProtokoll(w.ordner), null, "kein Eintrag im Löschprotokoll");

  // Lehrkraft ohne Flag: abgelehnt, nichts geändert; mit Flag gelöscht samt eigener Inhalte
  await assert.rejects(() => kontenLoeschen(w.ordner, "mathe:t1", { ausfuehren: true, ohneSicherung: true }), (e) => e instanceof KontoFehler && e.code === "lehrkraft" && /1 Zeile/.test(e.message));
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM mathe__users WHERE id = 't1'")[0].n, 1);
  const lehrer = await kontenLoeschen(w.ordner, "mathe:t1", { ausfuehren: true, mitLehrkraeften: true, ohneSicherung: true });
  assert.equal(lehrer.trocken, false);
  assert.equal(lehrer.eigeneInhalteMitgeloescht, 1, "das Übungsblatt geht mit");
  assert.equal(zahl(w.roh, "mathe__practice_sheets"), 0);
  assert.equal(zeilen(w.roh, "SELECT owner_id FROM mathe__classes")[0].owner_id, null, "die Klasse bleibt ohne Besitzer stehen");
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__person WHERE id = ?", w.p.t1)[0].n, 0, "Person weg");

  // das Kind mit Sicherung: erst gesichert, dann gelöscht, in beiden Fächern, mit Protokoll
  const echt = await kontenLoeschen(w.ordner, "mathe:k1", { ausfuehren: true });
  assert.ok(echt.sicherung && fs.existsSync(echt.sicherung), "geprüfte Sicherung vor dem Löschen");
  assert.equal(zahl(w.roh, "mathe__sessions"), 0);
  assert.equal(zahl(w.roh, "physik__push_subscriptions"), 0);
  assert.deepEqual(zeilen(w.roh, "SELECT id FROM mathe__users ORDER BY id"), [{ id: "k2" }]);
  assert.deepEqual(zeilen(w.roh, "SELECT id FROM physik__users ORDER BY id"), []);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__person WHERE id = ?", w.p.k1)[0].n, 0);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__audit WHERE art = 'person-geloescht'")[0].n, 2, "ein Eintrag je Person, ohne Verweis auf die Person");
  assert.ok(liesProtokoll(w.ordner)!.eintraege.some((x) => x.art === "person-geloescht"));
  assert.ok(!fs.readFileSync(path.join(w.ordner, PROTOKOLL_DATEI), "utf8").includes("u-k1"), "kein Klartext");
});

test("Löschen über alle Fächer: fehlt eine Fach-Tabelle, wird nichts gelöscht (fach-fehlt); Löschprotokoll nicht schreibbar: alles zurück", async () => {
  const w = welt();
  fs.mkdirSync(path.join(w.ordner, PROTOKOLL_DATEI));
  await assert.rejects(() => kontenLoeschen(w.ordner, "mathe:k1", { ausfuehren: true, ohneSicherung: true }));
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM mathe__users WHERE id = 'k1'")[0].n, 1);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM physik__users WHERE id = 'k1p'")[0].n, 1);
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__person WHERE id = ?", w.p.k1)[0].n, 1);
  fs.rmdirSync(path.join(w.ordner, PROTOKOLL_DATEI));
  w.roh.exec("DROP TABLE physik__push_subscriptions; DROP TABLE physik__practice_sheets; DROP TABLE physik__memberships; DROP TABLE physik__mcp_tokens; DROP TABLE physik__sessions; DROP TABLE physik__classes");
  w.roh.exec("DROP TABLE physik__users");
  await assert.rejects(() => kontenLoeschen(w.ordner, "mathe:k1", { ausfuehren: true, ohneSicherung: true }), (e) => e instanceof KontoFehler && e.code === "fach-fehlt");
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM mathe__users WHERE id = 'k1'")[0].n, 1, "auch Mathe unberührt");
});

test("Fristen: offene Freigaben verfallen, alte werden gelöscht; Anträge (offen 90, entschieden 30 Tage), Text bei Entscheidung weg; gesperrte Personen und die Sperrliste bleiben stehen", () => {
  const w = welt();
  const tage = (n: number) => new Date(JETZT.getTime() - n * 86_400_000).toISOString();
  const frei = (id: string, status: string, angefragt: string, verfaellt: string) =>
    w.roh.prepare("INSERT INTO konto__freigabe (id, art, parameter, angefragt_von, angefragt_am, verfaellt_am, status) VALUES (?, 'entsperren', '{}', ?, ?, ?, ?)").run(id, w.p.k2, angefragt, verfaellt, status);
  frei("f-offen-neu", "offen", T0, new Date(JETZT.getTime() + 3_600_000).toISOString());
  frei("f-offen-abgelaufen", "offen", tage(2), tage(1));
  frei("f-alt", "abgelehnt", tage(200), tage(199));
  frei("f-jung", "abgelehnt", tage(20), tage(19));
  const antrag = (id: string, status: string, erstellt: string, entschieden: string | null, text: string | null) =>
    w.roh.prepare("INSERT INTO konto__antrag (id, created_at, person_id, fach, kind_user_id, ziel_fach, text, status, entschieden_am) VALUES (?, ?, ?, 'mathe', 'k2', 'physik', ?, ?, ?)").run(id, erstellt, w.p.t1, text, status, entschieden);
  antrag("a-offen-neu", "offen", tage(10), null, "frei");
  antrag("a-offen-alt", "offen", tage(100), null, "frei");
  antrag("a-erledigt-jung", "erledigt", tage(60), tage(10), "Rest");
  antrag("a-erledigt-alt", "erledigt", tage(60), tage(40), null);
  // gesperrte Person, Sperrliste: bleiben
  sperren(w.roh, w.p.k2, { jetzt: tage(900), von: "betreiber" });
  legeVorschlagAn(w.roh, { fach: "mathe", userId: "k2", schluessel: "s:iserv:s-k2" }, { fach: "physik", userId: "k1p", schluessel: "s:iserv:s-k1p" }, "mehrere-personen", tage(5));
  w.roh.prepare("UPDATE konto__verknuepfung_vorschlag SET status = 'abgelehnt'").run();
  w.roh.prepare("UPDATE mathe__users SET last_login_at = ? WHERE id = 'k2'").run(tage(900));

  const b = bereinigeKonto(w.roh, { jetzt: JETZT, faecher: ["mathe", "physik"] });
  assert.equal(b.freigabenVerfallen, 1);
  assert.equal(b.freigabenAlt, 1);
  assert.equal(b.antraegeAlt, 2);
  assert.deepEqual(zeilen(w.roh, "SELECT id, status FROM konto__freigabe ORDER BY id"), [
    { id: "f-jung", status: "abgelehnt" }, { id: "f-offen-abgelaufen", status: "verfallen" }, { id: "f-offen-neu", status: "offen" },
  ]);
  assert.deepEqual(zeilen(w.roh, "SELECT id, text FROM konto__antrag ORDER BY id"), [{ id: "a-erledigt-jung", text: null }, { id: "a-offen-neu", text: "frei" }], "Text nicht offener Anträge ist weg");
  assert.equal(zeilen(w.roh, "SELECT state FROM konto__person WHERE id = ?", w.p.k2)[0].state, "gesperrt", "gesperrt bleibt, auch nach 900 Tagen Inaktivität");
  assert.equal(zeilen(w.roh, "SELECT count(*) AS n FROM konto__zuordnung WHERE user_id = 'k2'")[0].n, 1);
  assert.equal(istGesperrtesPaar(w.roh, { fach: "mathe", schluessel: ["s:iserv:s-k2"] }, { fach: "physik", schluessel: ["s:iserv:s-k1p"] }, JETZT.toISOString()), true, "die Sperrliste bleibt");
  // zweiter Lauf ohne Wirkung
  const z = bereinigeKonto(w.roh, { jetzt: JETZT, faecher: ["mathe", "physik"] });
  assert.deepEqual([z.freigabenVerfallen, z.freigabenAlt, z.antraegeAlt, z.personenEntfernt], [0, 0, 0, 0]);
});

test("Aufräumlauf: Fristen höchstens alle 20 Stunden, Zeitpunkt in konto__meta; ohne Schicht nichts; Fehler nie nach außen", () => {
  const w = welt();
  const env = { ...KONTO_AN };
  assert.equal(BEREINIGEN_ABSTAND_STUNDEN, 20);
  const r1 = kontoAufraeumen(w.mathe, { jetzt: JETZT, env });
  assert.ok(r1.bereinigt, "erster Lauf fällig");
  const r2 = kontoAufraeumen(w.physik, { jetzt: new Date(JETZT.getTime() + 19 * 3_600_000), env });
  assert.equal(r2.bereinigt, null, "nach 19 Stunden nicht fällig, auch nicht von einem anderen Fach aus");
  const r3 = kontoAufraeumen(w.physik, { jetzt: new Date(JETZT.getTime() + 21 * 3_600_000), env });
  assert.ok(r3.bereinigt, "nach 21 Stunden wieder fällig");
  assert.equal(bereinigeKontoWennFaellig(w.mathe, { jetzt: new Date(JETZT.getTime() + 22 * 3_600_000), env }), null);
  // Uhr zurückgestellt (Zeitstempel in der Zukunft): läuft trotzdem wieder
  assert.ok(bereinigeKontoWennFaellig(w.mathe, { jetzt: new Date(JETZT.getTime() - 48 * 3_600_000), env }));
  // ohne Schicht nichts
  assert.deepEqual(kontoAufraeumen(w.mathe, { jetzt: JETZT, env: {} }), { sitzungen: 0, bereinigt: null });
  // kaputte Meta: Fehler wird geschluckt (der Hausputz geht weiter)
  w.roh.exec("DROP TABLE konto__meta");
  const still = console.error;
  const meldungen: string[] = [];
  console.error = (m: string) => { meldungen.push(m); };
  try {
    assert.deepEqual(kontoAufraeumen(w.mathe, { jetzt: JETZT, env }), { sitzungen: 0, bereinigt: null });
  } finally { console.error = still; }
  assert.equal(meldungen.length >= 1, true);
});

test("trennen und Löschkette zusammen: nach dem Löschen eines getrennten Kindes bleibt die Trennung als Hash stehen", () => {
  const w = welt();
  trennen(w.roh, { fach: "mathe", userId: "k1" }, { jetzt: T0, von: "betreiber" });
  assert.notEqual(personDerFachPerson(w.roh, "mathe", "k1"), personDerFachPerson(w.roh, "physik", "k1p"));
  inTransaktion(w.roh, () => {
    loescheKontoSpuren(w.roh, "mathe", "k1", { jetzt: T0, ordner: null });
    w.roh.prepare("DELETE FROM mathe__users WHERE id = 'k1'").run();
  });
  assert.equal(istGesperrtesPaar(w.roh, { fach: "mathe", schluessel: ["u:u-k1"] }, { fach: "physik", schluessel: ["u:u-k1"] }, T0), true, "die Trennung gilt weiter, damit eine Neuanmeldung nicht wieder verknüpft");
});

test("Löschkette: Zugriffszähler über (Fach, users.id) verschwinden mit der Fach-Person, ob sie eine Zuordnung hat oder nicht; andere Zeilen bleiben", () => {
  const w = welt();
  legeFachPersonAn(w.mathe, "ohne", "Ohne Konto");
  for (const g of ["kind-fach:mathe:ohne", "kind-fach:mathe:k1", "kind-fach:physik:ohne", "kind-fach:mathe:ohne2", `kind:${w.p.k1}`]) protokolliereZugriff(w.roh, w.p.t1, "bogen", g, JETZT.getTime());
  protokolliereZugriff(w.roh, w.p.t1, "kind", "kind-fach:mathe:ohne", JETZT.getTime());
  const gegenstaende = () => zeilen(w.roh, "SELECT gegenstand FROM konto__zugriff ORDER BY gegenstand").map((z) => z.gegenstand);
  inTransaktion(w.roh, () => { loescheKontoSpuren(w.roh, "mathe", "ohne", { jetzt: T0, ordner: null }); });
  assert.deepEqual(gegenstaende(), ["kind-fach:mathe:k1", "kind-fach:mathe:ohne2", "kind-fach:physik:ohne", `kind:${w.p.k1}`]);
  // inzwischen verknüpft: Der alte Zähler geht mit der Fach-Person, der Zähler der Konto-Person bleibt, solange sie in Physik lebt
  inTransaktion(w.roh, () => { loescheKontoSpuren(w.roh, "mathe", "k1", { jetzt: T0, ordner: null }); });
  assert.deepEqual(gegenstaende(), ["kind-fach:mathe:ohne2", "kind-fach:physik:ohne", `kind:${w.p.k1}`]);
});
