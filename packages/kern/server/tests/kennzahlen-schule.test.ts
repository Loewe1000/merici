// Schulübersicht über alle Fächer (Paket 12): reine Zusammenführung (schule-zusammenfuehren.ts), Schlüssel-Umschreibung, Export. Ohne Datenbank.
// Geprüft: Kind einmal gezählt über Fächer, Kinder in keinem Fach aktiv, nie Namen oder Schlüssel in der Antwort, Zellen unter 5 Kindern,
// Ferienwoche ohne Wochenvergleich, Rechte (`schulzahlen` sieht keine Hausaufgabenquote und keine Zuweisungen), V1, V3, V4, V7, Verknüpfung unter 80 Prozent,
// keine Zeitauswertung nach 21 Uhr (abstrakte Prüfung der Quellen und des Vertrags), Export mit „Nummern statt Namen“.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { FachFenster, FachSchule, FachSchuleKlasse, SchuleGesamt } from "../../src/shared/kennzahlen.ts";
import { MIN_ZELLE } from "../../src/shared/kennzahlen.ts";
import { addiereHaKind } from "../kennzahlen/regeln.ts";
import { alsCsv, csvFeld, klasseBlaetter, kindNummern, schuleBlaetter } from "../kennzahlen/export.ts";
import { personenSchluessel, schuleMitSchluesseln } from "../kennzahlen/schule-schluessel.ts";
import { fuehreSchuleZusammen, median, verdeckeKleineZellen, vergleichsWoche, type SchuleTeil } from "../kennzahlen/schule-zusammenfuehren.ts";
import { kalenderAusFerien } from "../kennzahlen/zusammenfuehren.ts";
import { HEUTE } from "./uebersicht-hilfe.ts";

const FERIEN: [string, string][] = [["2026-10-05", "2026-10-16"], ["2026-12-23", "2027-01-06"]];
const KAL = kalenderAusFerien(FERIEN);
const WA = "2026-08-03"; // Montag der ersten Spalte der Masken
const N = 20; // Wochen von WA bis zur Woche vom 14.12.
const dayMs = 86_400_000;
const idx = (ab: string) => Math.round((Date.parse(ab + "T12:00:00Z") - Date.parse(WA + "T12:00:00Z")) / (7 * dayMs));
const maske = (wochen: readonly string[]) => { const m: boolean[] = Array.from({ length: N }, () => false); for (const w of wochen) m[idx(w)] = true; return m; };
const tage = (proWoche: Record<string, number>) => { const u: number[] = Array.from({ length: N }, () => 0); for (const [w, n] of Object.entries(proWoche)) u[idx(w)] = n; return u; };
const L6 = ["2026-12-07", "2026-11-30", "2026-11-23", "2026-11-16", "2026-11-09", "2026-11-02"]; // die letzten 6 Schulwochen vor dem 14.12.

const keys = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`);
const hausaufgaben = { faellig: 0, puenktlich: 0, spaet: 0, versaeumt: 0, laufend: 0, naechsteFrist: null };

interface KlasseOpt {
  iserv?: string | null; jahrgang?: number | null; kinder: string[]; aktiv?: string[]; wochen?: Record<string, readonly string[]>; uebung?: Record<string, Record<string, number>>;
  einsatz?: boolean; frist?: { vorFrist: number; gesamt: number } | null; mitZuweisung?: string[]; haKind?: Record<string, number[]>; zusammengefasst?: boolean;
}
function klasse(o: KlasseOpt): FachSchuleKlasse {
  return {
    iservKey: o.iserv === undefined ? null : o.iserv, jahrgang: o.jahrgang ?? 7, kinder: o.kinder.length, aktiveKinder: (o.aktiv ?? []).length, aufgaben: { zugewiesen: 10, frei: 5 }, hausaufgaben,
    wochenmaske: Object.fromEntries(Object.entries(o.wochen ?? {}).map(([k, w]) => [k, maske(w)])), zusammengefasst: o.zusammengefasst ?? false, imEinsatz: o.einsatz ?? true,
    alle: o.kinder, aktiv28: o.aktiv ?? [], uebungstage: Object.fromEntries(Object.entries(o.uebung ?? {}).map(([k, u]) => [k, tage(u)])), fristAufgaben: o.frist ?? null,
    mitZuweisung: o.mitZuweisung, haKind: o.haKind,
  };
}
const fenster = (von: string, bis: string, aktive: string[], lehrkraefte: string[] = [], z = 20): FachFenster => ({ von, bis, aufgaben: { zugewiesen: z, frei: 1 }, runden: aktive.length, aktive, lehrkraefte });
function fachSchule(fach: string, klassen: FachSchuleKlasse[], extra: Partial<FachSchule> = {}): FachSchule {
  return {
    fach, zeitraum: { von: "2025-12-15", bis: HEUTE }, stufe: 1, wochenAb: WA, klassen, klassenZahl: { gesamt: klassen.length, imEinsatz: klassen.filter((k) => k.imEinsatz).length },
    woche: { diese: fenster("2026-12-14", "2026-12-14", []), vorher: fenster("2026-12-07", "2026-12-07", []) },
    monate: [{ monat: "2026-10", aktiveKinder: 4 }, { monat: "2026-11", aktiveKinder: 9 }, { monat: "2026-12", aktiveKinder: 7 }], lehrkraefte: ["l:a", "l:b"],
    rekorde: { aufgaben: 900, runden: 120, kinder: 20, lob: 3 }, ...extra,
  };
}
const teil = (fach: string, s1: FachSchule | null, s2: FachSchule | null = null): SchuleTeil => ({ fach, status: s1 ? "ok" : "nicht-erreichbar", stufe2: s2 ? "ok" : "wird-gerechnet", stand: 1_000, s1, s2 });
const ein = (teile: SchuleTeil[], o: { admin?: boolean; heute?: string; klassenInfos?: Map<string, { name: string; jahrgang: number | null }> } = {}) =>
  fuehreSchuleZusammen({ heute: o.heute ?? HEUTE, stand: 1_000, kalender: KAL, admin: o.admin ?? true, teile, klassenInfos: o.klassenInfos, schuljahrAb: "2026-08-01" });

/** Sechs verknüpfte Kinder (p:1 bis p:6) in Mathe und Physik, Klasse 7a */
function zweiFaecher(): SchuleTeil[] {
  const k = keys("p:", 6);
  const aktiveMathe = ["p:1", "p:2", "p:3", "p:4"];
  const aktivePhysik = ["p:1", "p:2", "p:3"];
  const wochen = (aktive: string[]) => Object.fromEntries(aktive.map((a) => [a, ["2026-12-14", "2026-12-07", "2026-11-30"]]));
  const mathe = fachSchule("mathe", [klasse({ iserv: "uuid:k7a", jahrgang: 7, kinder: k, aktiv: aktiveMathe, wochen: wochen(aktiveMathe) })], {
    woche: { diese: fenster("2026-12-14", "2026-12-14", aktiveMathe, ["p:l1"]), vorher: fenster("2026-12-07", "2026-12-07", ["p:1", "p:2"], ["p:l1", "p:l2"]) },
  });
  const physik = fachSchule("physik", [klasse({ iserv: "uuid:k7a", jahrgang: 7, kinder: k, aktiv: aktivePhysik, wochen: wochen(aktivePhysik) })], {
    woche: { diese: fenster("2026-12-14", "2026-12-14", aktivePhysik, ["p:l1"]), vorher: fenster("2026-12-07", "2026-12-07", ["p:1"], []) },
  });
  return [teil("mathe", mathe), teil("physik", physik)];
}

test("Kind einmal gezählt: ein Kind in zwei Fächern zählt im Wochenvergleich, im Verlauf und in der Reichweite nur einmal", () => {
  const g = ein(zweiFaecher());
  assert.equal(g.woche!.aktiveKinder.diese, 4, "p:1 bis p:4, p:1 bis p:3 stehen in beiden Fächern");
  assert.equal(g.woche!.aktiveKinder.vorher, 2);
  assert.deepEqual(g.woche!.faecher.map((f) => [f.fach, f.aktiveKinder.diese]), [["mathe", 4], ["physik", 3]], "die Fächer stehen einzeln, die Summe 7 gibt es nirgends");
  const i = g.verlauf.wochen.findIndex((w) => w.ab === "2026-12-14");
  assert.equal(g.verlauf.gesamt[i], 4, "Verlauf über alle Fächer einmal gezählt");
  assert.equal(g.verlauf.faecher.find((f) => f.fach === "physik")!.aktiveKinder[i], 3);
  assert.equal(g.reichweite!.kinder, 6, "sechs Kinder, nicht zwölf");
  assert.equal(g.jahrgaenge[0]!.kinder, 6);
});

test("Kinder in keinem Fach aktiv: die Reichweite zählt sie getrennt von denen in einem, zwei, drei Fächern", () => {
  const g = ein(zweiFaecher());
  // p:1 bis p:3 in beiden Fächern, p:4 nur in Mathe, p:5 und p:6 in keinem
  // Kleine-Zellen-Regel: Zellen mit 1 bis 4 Kindern sind verdeckt; ist nur eine verdeckt, würde sie sich aus der Gesamtzahl (6) ergeben, also auch die kleinste übrige
  assert.equal(g.reichweite!.kinder, 6);
  assert.deepEqual(g.reichweite!.nachFaechern, [null, null, null, 0]);
  assert.equal(g.jahrgaenge[0]!.aktivAnteil, 0.667, "4 von 6 Kindern waren in irgendeinem Fach aktiv");
});

test("nie Namen, Konto-Personen oder Schlüssel in der Antwort, auch nicht für Plattform-Admins", () => {
  const infos = new Map([["uuid:k7a", { name: "7a", jahrgang: 7 }]]);
  for (const admin of [true, false]) {
    const g = ein(zweiFaecher(), { admin, klassenInfos: infos });
    const text = JSON.stringify(g);
    assert.doesNotMatch(text, /"p:/, "kein Schlüssel einer Konto-Person");
    assert.doesNotMatch(text, /p:[0-9l]/);
    assert.doesNotMatch(text, /personId|userId|kindId|"name":"(?!7a)/);
    // die Antwort kennt keine Mengen: nur Zahlen, Fächer, Jahrgänge und Klassenbezeichnungen
    assert.ok(!("kinder" in g && Array.isArray((g as unknown as { kinder: unknown }).kinder)));
    if (!admin) assert.doesNotMatch(text, /7a|uuid:/, "das Recht schulzahlen sieht auch keine Klassennamen");
  }
});

test("Zellen unter 5 Kindern: Jahrgänge mit weniger als 5 Kindern werden zu einer Zeile zusammengelegt, bleibt sie darunter, entfällt sie", () => {
  const teile = (a: number, b: number) => [teil("mathe", fachSchule("mathe", [
    klasse({ iserv: "uuid:k5", jahrgang: 5, kinder: keys("a", a), aktiv: [] }), klasse({ iserv: "uuid:k6", jahrgang: 6, kinder: keys("b", b), aktiv: [] }), klasse({ iserv: "uuid:k9", jahrgang: 9, kinder: keys("c", 8), aktiv: [] }),
  ]))];
  // Fach-Klassen mit weniger als 5 Kindern liefert das Fach nach Jahrgang zusammengefasst; hier die Zusammenführung: kleine Jahrgänge bündeln
  const g = ein(teile(3, 3));
  assert.deepEqual(g.jahrgaenge.map((j) => [j.jahrgang, j.kinder]), [[9, 8], [null, 6]], "5 und 6 zusammen sind eine Zeile ohne Jahrgang");
  const klein = ein(teile(2, 2));
  assert.deepEqual(klein.jahrgaenge.map((j) => [j.jahrgang, j.kinder]), [[9, 8]], "4 Kinder bleiben unter der Grenze: keine Zeile");
  assert.equal(MIN_ZELLE, 5);
  // die Heatmap zeigt Zellen unter 5 Kindern ohne Wert
  const h = ein(teile(3, 3)).heatmap!;
  assert.ok(h.filter((z) => z.kinder > 0 && z.kinder < MIN_ZELLE).length === 0, "keine Zelle mit weniger als 5 Kindern zeigt einen Wert");
  assert.ok(h.every((z) => z.zuWenige === (z.kinder === 0)));
});

test("Ferienwoche: mit Ferien oder Feiertag in einer der beiden Wochen entfällt der Wochenvergleich, mit dem Text „Ferien“", () => {
  const g = ein(zweiFaecher(), { heute: "2026-12-28" }); // Montag in den Weihnachtsferien
  assert.equal(g.woche!.entfaellt, true);
  assert.equal(g.woche!.vorher, null);
  assert.equal(g.woche!.aktiveKinder.vorher, null);
  assert.ok(g.woche!.faecher.every((f) => f.aktiveKinder.vorher === null && f.aufgaben.vorher === null));
  assert.match(g.woche!.hinweis ?? "", /Ferien/);
  // die Woche nach den Ferien: die Vorwoche ist Ferienzeit, auch dann kein Vergleich
  assert.equal(vergleichsWoche(KAL, "2027-01-11").ferien, true);
  // Feiertag in der laufenden Woche (3.10. ist ein Samstag, der 1.5.2026 ein Freitag)
  assert.equal(vergleichsWoche(KAL, "2026-05-01").ferien, true);
  // normale Woche: Vergleich mit der letzten Schulwoche
  const v = vergleichsWoche(KAL, HEUTE);
  assert.equal(v.ferien, false);
  assert.deepEqual(v.vorher, { von: "2026-12-07", bis: "2026-12-07" });
  assert.equal(ein(zweiFaecher()).woche!.entfaellt, false);
});

test("Rechte: das Recht schulzahlen sieht weder Hausaufgabenquote noch Zuweisungsanteil, weder Heatmap noch Klassen noch V4, nur der Plattform-Admin", () => {
  const k = keys("p:", 8);
  const s1 = fachSchule("mathe", [klasse({ iserv: "uuid:k7a", jahrgang: 7, kinder: k, aktiv: k.slice(0, 5), wochen: Object.fromEntries(k.slice(0, 5).map((x) => [x, ["2026-12-07"]])) })]);
  const s2 = fachSchule("mathe", [klasse({
    iserv: "uuid:k7a", jahrgang: 7, kinder: k, aktiv: k.slice(0, 5), mitZuweisung: k.slice(0, 6), haKind: Object.fromEntries(k.slice(0, 6).map((x) => [x, [3, 2, 1, 0]])),
  })], { stufe: 2 });
  const infos = new Map([["uuid:k7a", { name: "7a", jahrgang: 7 }]]);
  const admin = ein([teil("mathe", s1, s2)], { admin: true, klassenInfos: infos });
  const row = admin.faecherZeilen[0]!;
  assert.equal(row.zuweisungsAnteil, 0.75);
  assert.equal(row.hausaufgabenPuenktlich, 0.667);
  assert.equal(row.aktivAnteilMitZuweisung, 0.833);
  assert.ok(admin.heatmap && admin.klassen && admin.v4);
  assert.equal(admin.klassen![0]!.name, "7a");

  const eng = ein([teil("mathe", s1, s2)], { admin: false, klassenInfos: infos });
  // Plan 8.3 C (Nr. 14): aus dem Fächervergleich nur Verlauf und Reichweite. Keine Zeile je Fach mit Kindern, aktiven Kindern, aktiven Wochen (Median) oder Veränderung,
  // auch nicht ohne Hausaufgabenquote: bei wenigen Lehrkräften je Fach wäre das ein Vergleich von Lehrkräften
  assert.deepEqual(eng.faecherZeilen, []);
  assert.ok(admin.faecherZeilen.length > 0 && admin.faecherZeilen[0]!.aktiveWochenMedian >= 0, "Plattform-Admins sehen die Tabelle weiterhin");
  assert.ok(!schuleBlaetter(eng, { pseudo: false }).some((b) => b.name === "Fächer"), "auch der Export hat für schulzahlen kein Blatt „Fächer“");
  assert.ok(schuleBlaetter(admin, { pseudo: false }).some((b) => b.name === "Fächer"));
  assert.ok(!/"(aktiveWochenMedian|veraenderung|aktivAnteilMitZuweisung)"/.test(JSON.stringify({ ...eng, jahrgaenge: [] })), "keine Fach-Zahlen in der engen Fassung (Jahrgangszeilen ausgenommen)");
  assert.ok(eng.verlauf.faecher.length > 0, "der Verlauf je Fach bleibt");
  assert.equal(eng.heatmap, null);
  assert.equal(eng.klassen, null);
  assert.equal(eng.v4, null);
  assert.equal(eng.v3?.klassen ?? null, null);
  assert.equal(eng.v7?.lehrkraefteMitZuweisung ?? null, null);
  assert.equal(eng.woche?.lehrkraefteMitZuweisung ?? null, null);
  // Verlauf, Reichweite und Jahrgangszeilen sieht es
  assert.ok(eng.verlauf.wochen.length >= 12);
  assert.ok(eng.reichweite);
  assert.equal(eng.jahrgaenge.length, 1);
  const text = JSON.stringify(eng);
  assert.doesNotMatch(text, /hausaufgabenPuenktlich":0\./);
});

test("V1: Anteil der Kinder mit mindestens 2 Übungstagen in 4 der letzten 6 Schulwochen, Anteil der Aufgaben vor einer Frist", () => {
  const k = keys("p:", 6);
  const gut = Object.fromEntries(k.slice(0, 3).map((x) => [x, Object.fromEntries(L6.map((w) => [w, 2]))]));
  const knapp = Object.fromEntries(k.slice(3, 4).map((x) => [x, Object.fromEntries(L6.slice(0, 3).map((w) => [w, 3]))])); // nur 3 Wochen: zu wenig
  const einTag = Object.fromEntries(k.slice(4, 6).map((x) => [x, Object.fromEntries(L6.map((w) => [w, 1]))]));
  const s1 = fachSchule("mathe", [klasse({ iserv: "uuid:k7a", kinder: k, aktiv: k, uebung: { ...gut, ...knapp, ...einTag }, frist: { vorFrist: 30, gesamt: 120 } })]);
  const v1 = ein([teil("mathe", s1)]).v1!;
  assert.equal(v1.kinder, 6);
  assert.equal(v1.regelmaessig, 0.5);
  assert.equal(v1.vorFrist, 0.25);
  // ohne Fristen: kein Wert
  const s0 = fachSchule("mathe", [klasse({ iserv: "uuid:k7a", kinder: k, aktiv: k, uebung: gut })]);
  assert.equal(ein([teil("mathe", s0)]).v1!.vorFrist, null);
  // ein Tag, an dem ein Kind in zwei Fächern übt, zählt einmal: je Woche gilt der höchste Wert eines Fachs, nicht die Summe
  const a = fachSchule("mathe", [klasse({ iserv: "uuid:k7a", kinder: k, uebung: { "p:1": Object.fromEntries(L6.map((w) => [w, 1])) } })]);
  const b = fachSchule("physik", [klasse({ iserv: "uuid:k7a", kinder: k, uebung: { "p:1": Object.fromEntries(L6.map((w) => [w, 1])) } })]);
  assert.equal(ein([teil("mathe", a), teil("physik", b)]).v1!.regelmaessig, 0);
});

test("V3: Anteil der aktiven Kinder in genau einem Fach, Schwerpunkt nach aktiven Wochen; je Klasse nur für Plattform-Admins", () => {
  const k = keys("p:", 8);
  const wochen = (aktive: string[]) => Object.fromEntries(aktive.map((a) => [a, ["2026-12-14", "2026-12-07", "2026-11-30"]]));
  const am = k.slice(0, 6);
  const ap = k.slice(0, 3);
  const teile = [
    teil("mathe", fachSchule("mathe", [klasse({ iserv: "uuid:k7a", jahrgang: 7, kinder: k, aktiv: am, wochen: wochen(am) })])),
    teil("physik", fachSchule("physik", [klasse({ iserv: "uuid:k7a", jahrgang: 7, kinder: k, aktiv: ap, wochen: wochen(ap) })])),
  ];
  const g = ein(teile, { klassenInfos: new Map([["uuid:k7a", { name: "7a", jahrgang: 7 }]]) });
  // aktiv sind p:1 bis p:6; nur p:4 bis p:6 in genau einem Fach
  assert.equal(g.v3!.genauEinFach, 0.5);
  assert.deepEqual(g.v3!.schwerpunkt, [{ fach: "mathe", kinder: null }], "3 Kinder: verdeckt (Kleine-Zellen-Regel); bei Gleichstand der Wochen (p:1 bis p:3) gibt es keinen Schwerpunkt");
  assert.equal(g.v3!.klassen![0]!.name, "7a");
  assert.deepEqual(g.v3!.klassen![0]!.faecher.map((f) => [f.fach, f.aktivAnteil]), [["mathe", 0.75], ["physik", 0.375]]);
  const eng = ein(teile, { admin: false });
  assert.equal(eng.v3!.klassen, null);
  assert.equal(eng.v3!.genauEinFach, 0.5);
  // unter 5 aktiven Kindern kein Wert
  assert.equal(ein(zweiFaecher()).v3!.genauEinFach, null);
});

test("V4: Klassen im Jahrgang (nur Admin), aktive Wochen je Kind mit Median und Quartilen, Klassen alphabetisch, Klassen unter 5 Kindern fehlen", () => {
  const a = keys("a", 6);
  const b = keys("b", 6);
  const c = keys("c", 3);
  const wochen = (liste: string[], n: number) => Object.fromEntries(liste.map((x) => [x, L6.slice(0, n)]));
  const s1 = fachSchule("mathe", [
    klasse({ iserv: "uuid:z", jahrgang: 7, kinder: a, aktiv: a, wochen: wochen(a, 2) }), klasse({ iserv: "uuid:m", jahrgang: 7, kinder: b, aktiv: b, wochen: wochen(b, 4) }),
    klasse({ iserv: "uuid:k", jahrgang: 7, kinder: c, aktiv: c, wochen: wochen(c, 6) }),
  ]);
  const infos = new Map([["uuid:z", { name: "7z", jahrgang: 7 }], ["uuid:m", { name: "7m", jahrgang: 7 }], ["uuid:k", { name: "7k", jahrgang: 7 }]]);
  const v4 = ein([teil("mathe", s1)], { klassenInfos: infos }).v4!;
  assert.equal(v4.length, 1);
  assert.equal(v4[0]!.jahrgang, 7);
  assert.equal(v4[0]!.kinder, 15);
  assert.deepEqual(v4[0]!.klassen, [{ name: "7m", median: 4 }, { name: "7z", median: 2 }], "alphabetisch, die Klasse mit 3 Kindern fehlt");
  assert.equal(v4[0]!.median, 4);
  assert.ok(v4[0]!.q1 <= v4[0]!.median && v4[0]!.median <= v4[0]!.q3);
  assert.equal(ein([teil("mathe", s1)], { admin: false, klassenInfos: infos }).v4, null);
  assert.equal(median([1, 2, 3, 10]), 2.5);
});

test("V7: aktive Kinder je Monat und Fach seit der Einführung; die Zahl der Lehrkräfte mit Zuweisungen nur für Admins, ohne Namen", () => {
  const g = ein(zweiFaecher());
  assert.deepEqual(g.v7!.monate, ["2026-10", "2026-11", "2026-12"]);
  assert.deepEqual(g.v7!.faecher.map((f) => [f.fach, f.aktiveKinder]), [["mathe", [4, 9, 7]], ["physik", [4, 9, 7]]]);
  assert.equal(g.v7!.lehrkraefteMitZuweisung, 2, "dieselben zwei Lehrkräfte in beiden Fächern zählen einmal");
  assert.equal(ein(zweiFaecher(), { admin: false }).v7!.lehrkraefteMitZuweisung, null);
});

test("Verknüpfung unter 80 Prozent: Zahlen vorläufig, Reichweite und Schwerpunkt fehlen", () => {
  const k = [...keys("p:", 3), ...keys("x", 7)]; // nur 3 von 10 mit Konto-Zuordnung
  const s1 = fachSchule("mathe", [klasse({ iserv: "uuid:k7a", kinder: k, aktiv: k.slice(0, 6), wochen: Object.fromEntries(k.slice(0, 6).map((x) => [x, ["2026-12-14"]])) })]);
  const g = ein([teil("mathe", s1)]);
  assert.equal(g.vorlaeufig, true);
  assert.equal(g.verknuepfungsgrad, 0.3);
  assert.equal(g.reichweite, null);
  assert.equal(g.v3!.genauEinFach, null);
  assert.deepEqual(g.v3!.schwerpunkt, []);
  // mit voller Verknüpfung ist alles da
  assert.equal(ein(zweiFaecher()).vorlaeufig, false);
});

test("Fach ohne Antwort und Fach nicht im Einsatz: die übrigen Fächer bleiben sichtbar, nicht eingesetzte Klassen zählen nicht", () => {
  const k = keys("p:", 6);
  const g = ein([
    teil("mathe", fachSchule("mathe", [klasse({ iserv: "uuid:a", kinder: k, aktiv: ["p:1"], wochen: { "p:1": ["2026-12-14"] } })])),
    teil("physik", null),
    teil("informatik", fachSchule("informatik", [klasse({ iserv: "uuid:a", kinder: keys("i", 6), einsatz: false })])),
  ]);
  assert.deepEqual(g.faecher.map((f) => [f.fach, f.status]), [["mathe", "ok"], ["physik", "nicht-erreichbar"], ["informatik", "ok"]]);
  assert.equal(g.reichweite!.kinder, 6, "die Klasse ohne Fach im Einsatz zählt nicht mit");
  assert.equal(g.faecher[2]!.klassenImEinsatz, 0);
});

test("keine Zeitauswertung nach 21 Uhr: weder im Vertrag noch in den Quellen der Schulübersicht gibt es Tageszeiten, Minuten oder einen Abendanteil", () => {
  const wurzel = path.join(import.meta.dirname, "../..");
  const dateien = ["server/kennzahlen/schule-sql.ts", "server/kennzahlen/schule-zusammenfuehren.ts", "server/kennzahlen/schule-schluessel.ts", "server/kennzahlen/export.ts", "src/ui/uebersicht/SchuleGesamt.tsx",
    "server/kennzahlen/export-datei.ts", "server/kennzahlen/koordinator.ts", "server/kennzahlen/uebersicht-routen.ts", "src/ui/uebersicht/charts.tsx", "src/ui/uebersicht/ExportKnoepfe.tsx"];
  // „Elternabend“ (Klassenblatt, Paket 18) ist ein Anlass und keine Tageszeit
  const verboten = /getHours|getMinutes|%H|%M|strftime\s*\(\s*['"]%[HMS]|21\s*(Uhr|:00)|nach21|(?<!eltern)abend|spaet(abend|nachts)|nachts|Tageszeit(?!en)|stunden(?!plan)|Uhrzeit|uhrzeit/i;
  for (const d of dateien) {
    const text = fs.readFileSync(path.join(wurzel, d), "utf8").split("\n").filter((z) => !/^\s*(\/\/|\*|\/\*)/.test(z)).join("\n");
    assert.doesNotMatch(text, verboten, `${d}: keine Tageszeit-Auswertung`);
  }
  // der Vertrag der Schulübersicht: keine Felder zu Tageszeiten, Minuten oder Abenden
  const vertrag = fs.readFileSync(path.join(wurzel, "src/shared/kennzahlen.ts"), "utf8");
  const ab = vertrag.slice(vertrag.indexOf("export interface SchuleFach"));
  const felder = [...ab.matchAll(/^\s{2,}(?:readonly )?([A-Za-z_][A-Za-z0-9_]*)\??:/gm)].map((m) => m[1]!);
  assert.ok(felder.length > 40);
  assert.deepEqual(felder.filter((f) => /uhr|abend|nacht|minut|sekund|dauer|stunde|v6/i.test(f)), []);
  // und der SQL nimmt nur den Tag, nie die Zeit
  const sql = fs.readFileSync(path.join(wurzel, "server/kennzahlen/schule-sql.ts"), "utf8");
  assert.match(sql, /date\(created_at, 'localtime'\)/);
});

test("Schlüssel: verknüpfte Kinder bekommen den Schlüssel der Konto-Person in allen Mengen, nicht verknüpfte behalten ihren opaken Schlüssel", () => {
  const s = fachSchule("mathe", [klasse({ iserv: "uuid:a", kinder: ["h1", "h2"], aktiv: ["h1"], wochen: { h1: ["2026-12-14"] }, uebung: { h1: { "2026-12-14": 2 } }, mitZuweisung: ["h2"], haKind: { h2: [1, 1, 0, 0] } })], {
    woche: { diese: fenster("2026-12-14", "2026-12-14", ["h1"], ["lehr"]), vorher: null }, lehrkraefte: ["lehr"],
  });
  const neu = schuleMitSchluesseln(s, new Map([["h1", personenSchluessel("P1")], ["lehr", personenSchluessel("L")]]));
  const k = neu.klassen[0]!;
  assert.deepEqual(k.alle, ["p:P1", "h2"]);
  assert.deepEqual(k.aktiv28, ["p:P1"]);
  assert.deepEqual(Object.keys(k.wochenmaske), ["p:P1"]);
  assert.deepEqual(Object.keys(k.uebungstage!), ["p:P1"]);
  assert.deepEqual(Object.keys(k.haKind!), ["h2"]);
  assert.deepEqual(neu.woche!.diese.aktive, ["p:P1"]);
  assert.deepEqual(neu.woche!.diese.lehrkraefte, ["p:L"]);
  assert.deepEqual(neu.lehrkraefte, ["p:L"]);
  assert.equal(schuleMitSchluesseln(s, new Map()), s, "ohne Zuordnung bleibt alles, wie es ist");
});

// ---------------------------------------------------------------------------------------------------------------------------------------
// Export

function pseudoTeile(): SchuleGesamt {
  return ein(zweiFaecher(), { klassenInfos: new Map([["uuid:k7a", { name: "7a", jahrgang: 7 }]]) });
}

test("Export der Schulübersicht: Zeitraum und „vertraulich“ stehen in jeder Tabelle, mit pseudo auch keine Klassennamen, nie Namen oder Schlüssel", () => {
  for (const pseudo of [false, true]) {
    const blaetter = schuleBlaetter(pseudoTeile(), { pseudo });
    assert.ok(blaetter.length >= 6);
    const csv = alsCsv(blaetter);
    assert.match(csv, /^\uFEFF/);
    assert.match(csv, /Vertraulich/);
    assert.match(csv, /Zeitraum: Schuljahr ab 1\.8\.2026 bis 14\.12\.2026/);
    assert.doesNotMatch(csv, /p:\d|uuid:|mathe-|"name"/);
    if (pseudo) { assert.doesNotMatch(csv, /7a/); assert.match(csv, /Klasse 1/); assert.match(csv, /Nummern statt Namen/); } else assert.match(csv, /7a/);
    for (const b of blaetter) assert.ok(b.rows.length > 5, `${b.name} hat Zeilen`);
  }
});

test("Export der Klasse mit pseudo: Nummern statt Namen, die Nummern folgen dem Zeilenschlüssel und stehen nirgends mit einem Namen zusammen", () => {
  const zelle = (fach: string) => ({ fach, zustand: "aktiv" as const, ruhigSeit: null, aufgabenJahr: 40, aufgaben4Wochen: 12, kursLevel: 3, spieltage: 1, wochen: [1, 2, 3, 4], letzteAktivitaet: "2026-12-10", hausaufgabenOffen: 0 });
  const zeile = (schluessel: string, name: string, personId: string | null) => ({
    schluessel, personId, nurFach: personId ? null : { fach: "mathe", kindId: "u1" }, name, zellen: [zelle("mathe")], aktiveFaecher: 1, eingesetzteFaecher: 1, hausaufgabenOffen: 0,
    letzteAktivitaet: "2026-12-10", unsicher: false, hinweise: 1, evtlDasselbe: null,
  });
  const klasse = {
    gruppenKey: "uuid:k7a", name: "7a", jahrgang: 7, heute: HEUTE, stand: 1, faecher: [{ fach: "mathe", status: "ok", imEinsatz: true, verknuepfungsgrad: 1, kinder: 3, nichtVerknuepft: 0, nichtUeberIserv: 0 }],
    zeilen: [zeile("p-3", "Anna Zander", "p-3"), zeile("p-1", "Ben Meyer", "p-1")], ohneKonto: [zeile("mathe:u1", "=HYPERLINK(\"x\")", null)], bekannteKinder: 3, verknuepfungsgrad: 1, vorlaeufig: false, reichweite: null,
    hinweise: [{ regel: "A1", zeile: "p-1", name: "Ben Meyer", fach: "mathe", positiv: false, text: "Seit 10 Schultagen in keinem Fach geübt" }], hinweiseSichtbar: 5, hinweiseUnvollstaendig: false,
    zusammenfassung: [], fristen: [], nichtVerknuepft: [], unsichere: 0,
  } as unknown as Parameters<typeof klasseBlaetter>[0];
  const mit = alsCsv(klasseBlaetter(klasse, { pseudo: true }));
  assert.doesNotMatch(mit, /Anna|Zander|Ben|Meyer|HYPERLINK/);
  assert.match(mit, /Kind 01/);
  assert.match(mit, /Kind 03/);
  assert.match(mit, /Vertraulich/);
  assert.match(mit, /Seit 10 Schultagen in keinem Fach geübt/, "der Hinweistext bleibt, der Name im Hinweis wird zur Nummer");
  const nr = kindNummern([...klasse.zeilen, ...klasse.ohneKonto]);
  assert.equal(nr.get("mathe:u1"), "Kind 01", "die Nummern folgen dem Schlüssel (mathe:u1 sortiert vor p-1), nicht dem Alphabet der Namen");
  assert.equal(nr.get("p-1"), "Kind 02");
  assert.equal(nr.get("p-3"), "Kind 03");
  const ohne = alsCsv(klasseBlaetter(klasse, { pseudo: false }));
  assert.match(ohne, /Anna Zander/);
  // die Gruppe heißt oft schon „Klasse7a“: im Kopf wie im Druck „Klasse 7a“, nie „Klasse Klasse7a“
  for (const name of ["7a", "Klasse7a", "Klasse 7a"]) {
    const kopf = alsCsv(klasseBlaetter({ ...klasse, name }, { pseudo: false }));
    assert.match(kopf, /Fächerübergreifende Ansicht, Klasse 7a\r\n"?Klasse 7a, Stand /, name);
    assert.doesNotMatch(kopf, /Klasse ?Klasse|Klasse7a/, name);
  }
  assert.match(alsCsv(klasseBlaetter({ ...klasse, name: null }, { pseudo: false })), /Fächerübergreifende Ansicht\r\n"?Stand /);
  assert.doesNotMatch(ohne, /\n=HYPERLINK|;=HYPERLINK|^=HYPERLINK/m, "Formelanfänge werden entschärft");
  assert.equal(csvFeld("=1+1"), "'=1+1");
  assert.equal(csvFeld("a;b"), '"a;b"');
  assert.equal(csvFeld(0.5), "0,5");
});

test("Kleine-Zellen-Regel für Zählungen: 1 bis 4 Kinder werden verdeckt, 0 und ab 5 bleiben, eine einzelne verdeckte Zelle ist nicht aus der Summe zurückzurechnen", () => {
  assert.deepEqual(verdeckeKleineZellen([0, 5, 12, 0]), [0, 5, 12, 0]);
  assert.deepEqual(verdeckeKleineZellen([2, 5, 12, 3]), [null, 5, 12, null]);
  assert.deepEqual(verdeckeKleineZellen([4, 8, 9, 0]), [null, null, 9, 0], "nur eine kleine Zelle: zusätzlich die kleinste übrige");
  assert.deepEqual(verdeckeKleineZellen([4, 0, 0, 0]), [null, 0, 0, 0], "nichts übrig, das sich zusätzlich verdecken ließe");
  assert.deepEqual(verdeckeKleineZellen([]), []);
  // in einer Antwort mit genug Kindern stehen die großen Zellen weiter da
  const k = keys("p:", 12);
  const aktiv = k.slice(0, 9);
  const g = ein([teil("mathe", fachSchule("mathe", [klasse({ iserv: "uuid:k7a", jahrgang: 7, kinder: k, aktiv, wochen: Object.fromEntries(aktiv.map((a) => [a, ["2026-12-07"]])) })]))]);
  assert.deepEqual(g.reichweite!.nachFaechern, [null, null, 0, 0], "3 Kinder in keinem Fach (verdeckt), 9 in einem Fach: die große Zelle wird mit verdeckt, weil sonst 12 minus 9 den Wert verriete");
  assert.doesNotMatch(JSON.stringify(g.reichweite), /:\s*[1-4][,}\]]/);
});

test("Hausaufgabenquote: ein Kind in zwei Fach-Klassen verliert keine Zahlen der ersten Klasse und zählt keine Zuweisung doppelt", () => {
  assert.deepEqual(addiereHaKind([{ a: [3, 2, 1, 0] }, { a: [2, 2, 0, 0], b: [1, 1, 0, 0] }, undefined]), { a: [5, 4, 1, 0], b: [1, 1, 0, 0] });
  assert.deepEqual(addiereHaKind([]), {});
  const k = keys("p:", 8);
  const s1 = fachSchule("mathe", [klasse({ iserv: "uuid:k7a", jahrgang: 7, kinder: k, aktiv: k.slice(0, 5), wochen: Object.fromEntries(k.slice(0, 5).map((x) => [x, ["2026-12-07"]])) })]);
  // p:1 sitzt in der Klasse 7a und in einem Kurs; in jeder Klasse hat es andere Zuweisungen (3 fällig, 2 pünktlich und 2 fällig, 2 pünktlich)
  const s2 = fachSchule("mathe", [
    klasse({ iserv: "uuid:k7a", jahrgang: 7, kinder: k, aktiv: k.slice(0, 5), mitZuweisung: k.slice(0, 6), haKind: { "p:1": [3, 2, 1, 0], "p:2": [1, 1, 0, 0] } }),
    klasse({ iserv: "uuid:kurs", jahrgang: 7, kinder: k.slice(0, 5), aktiv: k.slice(0, 3), mitZuweisung: ["p:1"], haKind: { "p:1": [2, 2, 0, 0] } }),
  ], { stufe: 2 });
  const g = ein([teil("mathe", s1, s2)], { admin: true });
  // fällig 3 + 2 + 1 = 6, pünktlich 2 + 2 + 1 = 5: Würde die zweite Klasse die erste überschreiben, stünde dort 2 von 3 (nur 3 fällig) und die Quote fehlte
  assert.equal(g.faecherZeilen[0]!.hausaufgabenPuenktlich, 0.833);
});

test("Klassennamen: unbekannt im Konto heißt Name aus dem Fach, sonst Jahrgang; nie „ohne Namen“ in der Schulübersicht", () => {
  const k = keys("p:", 6);
  const a = klasse({ iserv: "uuid:k7c", jahrgang: 7, kinder: k, aktiv: k.slice(0, 3), wochen: {} });
  a.name = "7c";
  const b = klasse({ iserv: "uuid:k9x", jahrgang: 9, kinder: keys("q:", 6), aktiv: [], wochen: {} });
  const g = ein([teil("mathe", fachSchule("mathe", [a, b]))]);
  const namen = g.klassen!.map((x) => x.name).sort();
  assert.deepEqual(namen, ["7c", "Klasse (Jahrgang 9)"]);
  assert.ok(!JSON.stringify(g).includes("ohne Namen"));
});
