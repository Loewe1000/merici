// Zusammenführen der Fach-Teilergebnisse (Paket 11a, kennzahlen/zusammenfuehren.ts): reine Funktionen ohne Datenbank und ohne @app.
// Kind in zwei Fächern, Kind ohne Verknüpfung, Teilstatus, Verknüpfungsgrad unter 80 Prozent, Fristenleiste, Mengen der Vereinigung, Vertrag ohne Rangfelder.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { FachKind } from "../../src/shared/kennzahlen.ts";
import { montag, plusTage } from "../kennzahlen/regeln.ts";
import {
  fristenleiste, fuehreBoegenZusammen, fuehreKindZusammen, fuehreKlasseZusammen, inStuecke, kalenderAusFerien, vereinigeMitglieder, warZugewiesen, type FachTeil,
} from "../kennzahlen/zusammenfuehren.ts";
import { HEUTE, kind, kz } from "./uebersicht-hilfe.ts";

const KAL = kalenderAusFerien([]);

const teil = (fach: string, kinder: FachKind[], extra: Partial<FachTeil> = {}): FachTeil => ({
  fach, status: "ok", genutzt: { genutzt: true, zuweisungen: 3, kinderMitAktivitaet: kinder.length }, kinder, nichtUeberIserv: 0, stand: 1_000, ...extra,
});
const klasse = (teile: FachTeil[]) => fuehreKlasseZusammen({ gruppenKey: "g1", name: "7a", jahrgang: 7, heute: HEUTE, stand: 2_000, kalender: KAL, teile });

const gestern = plusTage(HEUTE, -3);

test("ein Kind in zwei Fächern ist eine Zeile mit zwei Zellen; unverknüpfte Kinder bleiben eigene Zeilen je Fach", () => {
  const k = klasse([
    teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: [gestern] }), kind("mathe", "m2", null, "Ben", { tage: [gestern] })]),
    teil("physik", [kind("physik", "f1", "p1", "Anna", { tage: [gestern] }), kind("physik", "f2", null, "Ben", { tage: [] })]),
  ]);
  assert.equal(k.zeilen.length, 1);
  assert.equal(k.zeilen[0]!.personId, "p1");
  assert.equal(k.zeilen[0]!.zellen.length, 2);
  assert.deepEqual(k.zeilen[0]!.zellen.map((c) => c?.zustand), ["aktiv", "aktiv"]);
  assert.equal(k.ohneKonto.length, 2, "je (Fach, users.id) eine eigene Zeile, nie zusammengeführt");
  assert.deepEqual(k.ohneKonto.map((z) => z.nurFach?.fach), ["mathe", "physik"]);
  assert.ok(k.ohneKonto.every((z) => z.personId === null && z.nurFach));
  assert.match(k.ohneKonto[0]!.evtlDasselbe ?? "", /evtl\. dasselbe Kind wie in physik/, "nur Anzeige bei gleichem Namen");
  // bekannte Kinder: größte Zahl eines einzelnen Fachs, nicht die Summe der Zeilen (3)
  assert.equal(k.bekannteKinder, 2);
});

test("Verknüpfungsgrad unter 80 Prozent ist vorläufig und blendet die Reichweite aus", () => {
  const wenig = klasse([teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: [gestern] }), kind("mathe", "m2", null, "Ben"), kind("mathe", "m3", null, "Cem")])]);
  assert.equal(wenig.vorlaeufig, true);
  assert.equal(wenig.reichweite, null);
  const voll = klasse([teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: [gestern] }), kind("mathe", "m2", "p2", "Ben")])]);
  assert.equal(voll.vorlaeufig, false);
  assert.deepEqual(voll.reichweite, { keinFach: 1, einFach: 1, mehrere: 0 });
});

test("Teilstatus: ein ausgefallenes Fach bleibt in der Liste, der Rest wird gezeigt", () => {
  const k = klasse([
    teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: [gestern] })]),
    { fach: "physik", status: "nicht-erreichbar", genutzt: null, kinder: [], nichtUeberIserv: 0 },
  ]);
  assert.deepEqual(k.faecher.map((f) => [f.fach, f.status, f.imEinsatz]), [["mathe", "ok", true], ["physik", "nicht-erreichbar", false]]);
  assert.equal(k.zeilen.length, 1);
  assert.equal(k.zeilen[0]!.zellen[1], null);
  // das ausgefallene Fach zählt weder für „bekannte Kinder“ noch für den Verknüpfungsgrad
  assert.equal(k.bekannteKinder, 1);
});

test("leere Klasse: keine Zeilen, keine Hinweise, kein Fehler", () => {
  const k = klasse([teil("mathe", [], { status: "keine-daten", genutzt: null })]);
  assert.equal(k.zeilen.length + k.ohneKonto.length, 0);
  assert.equal(k.hinweise.length, 0);
  assert.equal(k.bekannteKinder, 0);
  assert.equal(k.vorlaeufig, true);
});

test("Aufgaben und Kurs-Level werden nie addiert; Zusammenfassung zählt Kinder, nicht Aufgaben", () => {
  const k = klasse([teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: [gestern] })]), teil("physik", [kind("physik", "f1", "p1", "Anna", { tage: [gestern] })])]);
  const z = k.zeilen[0]!.zellen;
  assert.equal(z[0]!.aufgabenJahr, 40);
  assert.equal(z[0]!.kursLevel, 3);
  assert.equal(k.zusammenfassung[0]!.aktiveKinder, 1);
  assert.equal(k.zusammenfassung[0]!.hausaufgabenPuenktlich, 0.5);
});

test("Kind über alle Fächer: Kacheln, Tage über die Fächer vereinigt, Ferien im Verlauf markiert", () => {
  const ferien = kalenderAusFerien([[plusTage(montag(HEUTE), -7), plusTage(montag(HEUTE), -3)]]);
  const tM = [plusTage(HEUTE, -1), plusTage(HEUTE, -2)];
  const tP = [plusTage(HEUTE, -1), plusTage(HEUTE, -4)]; // ein Tag in beiden Fächern zählt einmal
  const g = fuehreKindZusammen({
    personId: "p1", nurFach: null, heute: HEUTE, stand: 5, kalender: ferien, name: null,
    teile: [teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: tM })]), teil("physik", [kind("physik", "f1", "p1", "Anna", { tage: tP })])],
  });
  assert.equal(g.name, "Anna");
  assert.equal(g.kacheln.aktiveTage28, 3);
  assert.equal(g.kacheln.eingesetzteFaecher, 2);
  assert.equal(g.kacheln.aufgabenJahr, 80, "nur eine Zahl je Anzeigezweck: Summe nur in der Kachel „Aufgaben“, Kurs-Level getrennt");
  assert.equal(g.kacheln.kursLevel, 6);
  assert.ok(g.verlauf.some((w) => w.ferien), "die Ferienwoche ist markiert");
  assert.equal(g.vollstaendig, true);
});

test("Kind ohne Verknüpfung: nur dieses Fach, keine fachübergreifenden Hinweise", () => {
  const g = fuehreKindZusammen({
    personId: null, nurFach: { fach: "mathe", kindId: "m2" }, heute: HEUTE, stand: 5, kalender: KAL, name: "Ben",
    teile: [teil("mathe", [kind("mathe", "m2", null, "Ben", { tage: [plusTage(HEUTE, -30)] })])],
  });
  assert.equal(g.vollstaendig, false);
  assert.equal(g.nurFach?.fach, "mathe");
  assert.ok(g.hinweise.every((h) => h.regel === "A3" || h.regel === "A4"));
});

test("Fristenleiste: nur die nächsten 14 Tage, je Woche und Fach, nur Zähler", () => {
  const mitFrist = (frist: string | null) => kind("mathe", "m" + frist, "p" + frist, "K", { hausaufgaben: { faellig: 0, puenktlich: 0, spaet: 0, versaeumt: 0, laufend: 1, naechsteFrist: frist } });
  const zeilen = fristenleiste([teil("mathe", [mitFrist(plusTage(HEUTE, 1)), mitFrist(plusTage(HEUTE, 2)), mitFrist(plusTage(HEUTE, 30)), mitFrist(null)])], HEUTE);
  assert.equal(zeilen.length, 1);
  assert.equal(zeilen[0]!.offen, 2);
  assert.equal(zeilen[0]!.naechste, plusTage(HEUTE, 1));
});

test("Vereinigung: Konto-Personen ohne Doppelte, Kürzel nur je Fach, Stücke höchstens 60", () => {
  const v = vereinigeMitglieder([
    { fach: "mathe", status: "ok", mitglieder: [{ person: "p2" }, { person: "p1" }, { kuerzel: "k-a" }], nichtUeberIserv: 1, lehrkraftIn: [] } as never,
    { fach: "physik", status: "ok", mitglieder: [{ person: "p1" }, { kuerzel: "k-b" }], nichtUeberIserv: 0, lehrkraftIn: [] } as never,
  ]);
  assert.deepEqual(v.personen, ["p1", "p2"]);
  assert.deepEqual([...v.kuerzel], [["mathe", ["k-a"]], ["physik", ["k-b"]]]);
  assert.equal(v.nichtUeberIserv.get("mathe"), 1);
  assert.deepEqual(inStuecke(Array.from({ length: 130 }, (_, i) => i)).map((s) => s.length), [60, 60, 10]);
});

test("zugewiesen: Zuweisung, freies Üben, Aktivität oder offene Kurs-Hausaufgabe", () => {
  assert.equal(warZugewiesen(kz("mathe", { zugewieseneEinheiten: 0, aufgaben: { zugewiesen: 0, frei: 0 } })), false);
  assert.equal(warZugewiesen(kz("mathe", { zugewieseneEinheiten: 0, aufgaben: { zugewiesen: 0, frei: 3 } })), true);
});

test("Vertrag: weder Rang noch Vergleich in den Ergebnissen", () => {
  const k = klasse([teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: [gestern] })])]);
  assert.doesNotMatch(JSON.stringify(Object.keys(k)), /rang|rank|platz|punkte|vergleich/i);
});

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Teilstatus und Zwischenstand (Paket 11, Plan 8.2 Nr. 8): Solange ein Fach fehlt, gibt es keine falschen Aussagen über ein Kind.

const REGELN_ALLE_FAECHER = ["A1", "A2", "A5", "A6", "A8", "klasse"];
const lang = plusTage(HEUTE, -35);

/** Anna war in Mathe zuletzt vor 35 Tagen aktiv, Ben und Cleo gestern; das zweite Fach wird je nach `physik` geliefert */
const mitMathe = (physik: FachTeil) => [
  teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: [lang] }), kind("mathe", "m2", "p2", "Ben", { tage: [gestern] }), kind("mathe", "m3", "p3", "Cleo", { tage: [gestern] })]),
  physik,
];
const ohneDaten = (status: FachTeil["status"]): FachTeil => ({ fach: "physik", status, genutzt: null, kinder: [], nichtUeberIserv: 0 });

test("Zwischenstand: Mathe zuletzt vor 35 Tagen, Physik fehlt (nicht erreichbar oder wird gerechnet): kein „in keinem Fach geübt“, keine Reichweite", () => {
  // Vergleich: Physik ist da und für diese Klasse nicht im Einsatz (status ok, genutzt false): dann ist „in keinem eingesetzten Fach geübt“ wahr
  const fertig = klasse(mitMathe({ fach: "physik", status: "ok", genutzt: { genutzt: false, zuweisungen: 0, kinderMitAktivitaet: 0 }, kinder: [], nichtUeberIserv: 0 }));
  assert.deepEqual(fertig.hinweise.filter((h) => h.regel === "A1").map((h) => h.name), ["Anna"]);
  assert.equal(fertig.hinweiseUnvollstaendig, false);
  assert.notEqual(fertig.reichweite, null);

  for (const status of ["nicht-erreichbar", "wird-gerechnet"] as const) {
    const k = klasse(mitMathe(ohneDaten(status)));
    assert.deepEqual(k.hinweise.filter((h) => REGELN_ALLE_FAECHER.includes(h.regel)), [], `${status}: keine Hinweise, die alle Fächer brauchen`);
    assert.doesNotMatch(JSON.stringify(k.hinweise), /keinem Fach/, status);
    assert.equal(k.hinweiseUnvollstaendig, true, status);
    assert.equal(k.reichweite, null, `${status}: „in keinem Fach aktiv“ wäre ohne das fehlende Fach falsch`);
    assert.equal(k.zeilen.find((z) => z.name === "Anna")!.hinweise, 0);
  }

  // dieselbe Ansicht mit nur einem Kind: der Klassenhinweis „in der ganzen Klasse“ darf im Zwischenstand ebenfalls nicht erscheinen
  const einzel = klasse([teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: [lang] })]), ohneDaten("wird-gerechnet")]);
  assert.deepEqual(einzel.hinweise, []);
});

test("Zwischenstand beim Kind: A1, A2, A5, A6 und A8 entfallen, solange ein Fach rechnet; Hinweise eines einzelnen Fachs bleiben", () => {
  const eingabe = (physik: FachTeil) => ({
    personId: "p1", nurFach: null, heute: HEUTE, stand: 5, kalender: KAL, name: null,
    teile: [teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: [lang], luecken: ["Brüche kürzen"], runden: 3 })]), physik],
  });
  const fertig = fuehreKindZusammen(eingabe({ fach: "physik", status: "ok", genutzt: { genutzt: false, zuweisungen: 0, kinderMitAktivitaet: 0 }, kinder: [], nichtUeberIserv: 0 }));
  assert.ok(fertig.hinweise.some((h) => h.regel === "A1"), "mit allen Fächern steht der Hinweis");
  assert.equal(fertig.hinweiseUnvollstaendig, false);
  for (const status of ["nicht-erreichbar", "wird-gerechnet"] as const) {
    const g = fuehreKindZusammen(eingabe(ohneDaten(status)));
    assert.deepEqual(g.hinweise.filter((h) => REGELN_ALLE_FAECHER.includes(h.regel)), [], status);
    assert.ok(g.hinweise.some((h) => h.regel === "A3"), `${status}: „noch schwierig“ hängt nur an Mathe und bleibt`);
    assert.equal(g.hinweiseUnvollstaendig, true, status);
  }
});

test("Kind in zwei Fächern, nur in einem verknüpft: kein A1, A2 und A6 (auch nicht für die unverknüpfte Zeile)", () => {
  const dora = (fach: string, id: string) => kind(fach, id, "p-dora", "Dora", { tage: [gestern] });
  const emil = (fach: string, id: string) => kind(fach, id, "p-emil", "Emil", { tage: [gestern] });
  // Kontrolle: Anna ist in beiden Fächern verknüpft, in Mathe seit 35 Tagen ruhig, in Physik aktiv: A2
  const verknuepft = klasse([
    teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: [lang] }), dora("mathe", "m2"), emil("mathe", "m3")]),
    teil("physik", [kind("physik", "f1", "p1", "Anna", { tage: [gestern] }), dora("physik", "f2"), emil("physik", "f3")]),
  ]);
  assert.deepEqual(verknuepft.hinweise.filter((h) => h.regel === "A2").map((h) => h.name), ["Anna"]);
  // Anna ist in Physik nicht verknüpft: ihre Konto-Zeile hat dort keine Zeile und das Fach hat ein unverknüpftes Kind, also ist „keine Zeile“ nicht eindeutig
  const teilweise = klasse([
    teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: [lang] }), dora("mathe", "m2"), emil("mathe", "m3")]),
    teil("physik", [kind("physik", "f1", null, "Anna", { tage: [gestern] }), dora("physik", "f2"), emil("physik", "f3")]),
  ]);
  assert.deepEqual(teilweise.hinweise.filter((h) => ["A1", "A2", "A6", "klasse"].includes(h.regel)), []);
  assert.equal(teilweise.zeilen.find((z) => z.name === "Anna")!.hinweise, 0);
  assert.equal(teilweise.ohneKonto.find((z) => z.name === "Anna")!.hinweise, 0, "die unverknüpfte Zeile bekommt nur Regeln, die an einem Fach hängen");
  assert.equal(teilweise.ohneKonto.length, 1);
});

test("Zusammenfassung je Fach: Wochen ohne Schultag tragen ferien, Schulwochen nicht (das Diagramm schraffiert sie)", () => {
  const vorwoche = plusTage(montag(HEUTE), -7);
  const kal = kalenderAusFerien([[vorwoche, plusTage(vorwoche, 4)]]);
  const k = fuehreKlasseZusammen({
    gruppenKey: "g1", name: "7a", jahrgang: 7, heute: HEUTE, stand: 2_000, kalender: kal,
    teile: [teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: [plusTage(vorwoche, 1), gestern] })])],
  });
  const wochen = k.zusammenfassung[0]!.wochen;
  const ferien = wochen.find((w) => w.ab === vorwoche);
  assert.ok(ferien, "die Ferienwoche mit Übung steht im Verlauf");
  assert.equal(ferien!.ferien, true);
  assert.ok(wochen.filter((w) => w.ab !== vorwoche).every((w) => w.ferien === undefined), "Schulwochen ohne Feld");
  const ohne = klasse([teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: [plusTage(vorwoche, 1)] })])]);
  assert.ok(ohne.zusammenfassung[0]!.wochen.every((w) => w.ferien === undefined), "ohne Ferien im Kalender nie");
});

test("Gesprächsbogen: nur Fächer im Einsatz, Kurs-Level nur mit Kursen, zwölf feste Wochen mit Ferienmarke ab Beginn des Zeitraums", () => {
  const ferien = kalenderAusFerien([["2026-11-30", "2026-12-04"]]);
  const boegen = (teile: FachTeil[], kinder: Parameters<typeof fuehreBoegenZusammen>[0]["kinder"]) =>
    fuehreBoegenZusammen({ klasse: { gruppenKey: "g1", name: "7a", jahrgang: 7 }, heute: HEUTE, stand: 2_000, kalender: ferien, teile, kinder });
  const p1 = { schluessel: "p1", personId: "p1", nurFach: null };
  const teile = [
    teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: ["2026-12-10", "2026-12-11"] })]),
    teil("physik", [kind("physik", "f1", "p1", "Anna", { tage: ["2026-12-10"], kurse: { levelGeloest: 3, levelGesamt: null, haengt: false, offeneKursHA: 0 } })]),
    teil("musik", [kind("musik", "n1", "p1", "Anna", { tage: ["2026-12-10"] })], { genutzt: { genutzt: false, zuweisungen: 0, kinderMitAktivitaet: 0 } }),
  ];
  const a = boegen(teile, [p1]);
  const b = a.boegen[0]!;
  assert.deepEqual(b.faecher.map((f) => [f.fach, f.uebungstage, f.kursLevel]), [["mathe", 2, null], ["physik", 1, 3]]);
  assert.deepEqual(b.faecher[0]!.hausaufgaben, { puenktlich: 1, spaet: 1, versaeumt: 0, offen: 0 });
  assert.equal(b.verlauf.length, 12);
  assert.deepEqual([b.verlauf[0]!.ab, b.verlauf[11]!.ab], ["2026-09-28", "2026-12-14"]);
  assert.deepEqual(b.verlauf[10], { ab: "2026-12-07", ferien: false, tage: { mathe: 2, physik: 1 } });
  assert.deepEqual(b.verlauf[9], { ab: "2026-11-30", ferien: true, tage: { mathe: 0, physik: 0 } }, "auch Wochen ohne Übung stehen da");
  assert.deepEqual(a.zeitraum, { von: "2026-08-01", bis: HEUTE });
  assert.equal(b.ohneDaten, false);
  // der Verlauf beginnt nie vor dem Zeitraum
  const spaet = boegen([teil("mathe", [kind("mathe", "m1", "p1", "Anna", { zeitraum: { von: "2026-12-02", bis: HEUTE } })])], [p1]);
  assert.deepEqual(spaet.boegen[0]!.verlauf.map((w) => w.ab), ["2026-11-30", "2026-12-07", "2026-12-14"]);
});

test("Gesprächsbogen: „ohne Daten“ nur, wenn alle Fächer geantwortet haben; ein nicht verknüpftes Kind hängt nur an seinem Fach", () => {
  const leer = { hausaufgaben: { faellig: 0, puenktlich: 0, spaet: 0, versaeumt: 0, laufend: 0, naechsteFrist: null } };
  const rechnet = teil("physik", [], { status: "wird-gerechnet", genutzt: null });
  const kinder = [{ schluessel: "p1", personId: "p1", nurFach: null }, { schluessel: "mathe:m2", personId: null, nurFach: { fach: "mathe", kindId: "m2" } }, { schluessel: "p9", personId: "p9", nurFach: null }];
  const boegen = (t: FachTeil[]) => fuehreBoegenZusammen({ klasse: { gruppenKey: "g1", name: null, jahrgang: null }, heute: HEUTE, stand: 1, kalender: KAL, teile: t, kinder }).boegen;
  const mathe = teil("mathe", [kind("mathe", "m1", "p1", "Anna", leer), kind("mathe", "m2", null, "Ben", leer), kind("mathe", "m3", "p3", "Cem", leer)]);
  const halb = boegen([mathe, rechnet]);
  assert.deepEqual(halb.map((b) => [b.name, b.nurFach, b.ohneDaten]), [["Anna", null, false], ["Ben", "mathe", true], [null, null, false]]);
  assert.deepEqual(boegen([mathe, teil("physik", [], { status: "keine-daten", genutzt: null })]).map((b) => b.ohneDaten), [true, true, true]);
  for (const status of ["keine-berechtigung", "konto-nicht-eingeschaltet", "nicht-erreichbar"] as const) {
    assert.deepEqual(boegen([mathe, teil("physik", [], { status, genutzt: null })]).map((b) => b.ohneDaten), [false, true, false], status);
  }
});

test("Klasse: Ein Hinweis zu einer Zeile mit nur einem Konto nennt dessen Fach, nicht „Alle Fächer“", () => {
  const wochen = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [plusTage(gestern, -7 * i), plusTage(gestern, -7 * i - 1)]);
  const uebung = [...new Set(wochen.map(montag))].map((ab) => ({ ab, aufgaben: 5, uebungstage: 2 }));
  const andere = (fach: string) => [1, 2, 3].map((i) => kind(fach, `${fach}${i}`, `x${i}`, `Kind ${i}`));
  const k = klasse([
    teil("mathe", [kind("mathe", "m1", "p1", "Anna", { tage: wochen, wochen: uebung }), kind("mathe", "m2", "p2", "Ben", { tage: wochen, wochen: uebung }), ...andere("mathe")]),
    teil("physik", [kind("physik", "f1", "p1", "Anna", { tage: wochen, wochen: uebung }), ...andere("physik")]),
  ]);
  const a8 = k.hinweise.filter((h) => h.regel === "A8").map((h) => [h.name, h.fach]);
  assert.deepEqual(a8, [["Anna", null], ["Ben", "mathe"]]);
});
