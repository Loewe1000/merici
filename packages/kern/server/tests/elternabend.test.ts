// Klassenblatt für den Elternabend (Paket 18, F2): Stufen statt Zahlen, Auswertung (kennzahlen/elternabend.ts) und Texte der Oberfläche. Reine
// Funktionen ohne Datenbank, ohne Browser und ohne React, erfundene Daten.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ElternabendAntwort, FachKind, KennzahlenKapitel, UebersichtStatus } from "../../src/shared/kennzahlen.ts";
import { anteil, fuehreElternabendZusammen, stufe } from "../kennzahlen/elternabend.ts";
import { plusTage } from "../kennzahlen/regeln.ts";
import { fuehreKlasseZusammen, kalenderAusFerien, type FachTeil } from "../kennzahlen/zusammenfuehren.ts";
import {
  KEINE_ZAHLEN, OHNE_AENDERUNG, UEBERSCHRIFT_MAX_ZEICHEN, UEBERSCHRIFT_VORSCHLAG, UNTERSTUETZEN_VORSCHLAG, ZU_WENIGE_KINDER, blattSperre, elternabendTitel, gedruckteUeberschrift, geuebtSatz,
  setzeUeberschrift, setzeUnterstuetzen, stufenHoehe, textGeaendert, unterstuetzenVon,
} from "../../src/ui/uebersicht/elternabend-logik.ts";
import { HEUTE, kind } from "./uebersicht-hilfe.ts";

const teil = (fach: string, kinder: FachKind[], extra: Partial<FachTeil> = {}): FachTeil => ({
  fach, status: "ok", genutzt: { genutzt: true, zuweisungen: 3, kinderMitAktivitaet: 3 }, kinder, nichtUeberIserv: 2, stand: 1_000, ...extra,
});
const blatt = (teile: FachTeil[], ferien: [string, string][] = []) =>
  fuehreElternabendZusammen({ name: "7a", jahrgang: 7, heute: HEUTE, stand: 2_000, kalender: kalenderAusFerien(ferien), teile });
/** `n` Kinder, die ersten `geuebt` mit Übung an diesen Tagen */
const klasse = (n: number, geuebt: number, tage: string[] = [plusTage(HEUTE, -3)], kapitel: (i: number) => KennzahlenKapitel[] = () => []): FachKind[] =>
  Array.from({ length: n }, (_, i) => kind("mathe", `uid-${i}`, i % 2 ? `person-${i}` : null, `Geheim${i} Nachname`, { tage: i < geuebt ? tage : [], kapitel: kapitel(i) }));
const kap = (schluessel: string, geuebt: number, titel = `Kapitel ${schluessel}`): KennzahlenKapitel => ({ schluessel, titel, sicher: 0, gesamt: 9, geuebt, stand: "weg" });

test("Stufen an den Grenzen: 0, 1, 4, 5, unter und ab der Hälfte, n minus 5, n minus 4, n minus 1 und n", () => {
  const n = 27;
  const werte = [0, 1, 4, 5, 13, 14, n - 5, n - 4, n - 1, n];
  assert.deepEqual(werte.map((w) => anteil(w, n)), ["keine", "wenige", "wenige", "mehrere", "mehrere", "haelfte", "haelfte", "fast-alle", "fast-alle", "fast-alle"]);
  assert.deepEqual(werte.map((w) => stufe(w, n)), ["keine", "wenige", "wenige", "mehrere", "mehrere", "mehrere", "mehrere", "fast-alle", "fast-alle", "fast-alle"]);
});

test("Stufen in Klassen mit 5 bis 10 Kindern: 1 bis 4 immer „wenige“, erst ab 10 Kindern gibt es eine mittlere Stufe, nie eine Zahl", () => {
  for (let n = 5; n <= 10; n++) {
    const werte = Array.from({ length: n + 1 }, (_, w) => anteil(w, n));
    assert.deepEqual(werte.slice(0, 5), ["keine", "wenige", "wenige", "wenige", "wenige"], `n = ${n}`);
    assert.deepEqual(werte.slice(5), Array.from({ length: n - 4 }, (_, i) => (n === 10 && i === 0 ? "haelfte" : "fast-alle")), `n = ${n}`);
  }
  // In jeder Größe gilt: Eine mittlere Stufe lässt auf beiden Seiten mindestens 5 Kinder
  for (let n = 5; n <= 40; n++) for (let w = 1; w <= n; w++) if (["mehrere", "haelfte"].includes(anteil(w, n))) assert.ok(w >= 5 && n - w >= 5, `${w} von ${n}`);
});

test("28 Tage aus den Aktivitätsdaten, nicht aus „aktiv in 7 Schultagen“; der 28. Tag zählt, der 29. nicht", () => {
  const alt = plusTage(HEUTE, -27);
  const a = blatt([teil("mathe", [...klasse(8, 8, [alt]), ...klasse(12, 12, [plusTage(HEUTE, -28)])])]);
  assert.equal(a.uebung[0]!.geuebt28, "mehrere", "8 von 20, mit dem 29. Tag wären es alle");
  assert.equal(a.uebung[0]!.kinder, 20);
  const gesamt = fuehreKlasseZusammen({ gruppenKey: "g", name: "7a", jahrgang: 7, heute: HEUTE, stand: 1, kalender: kalenderAusFerien([]), teile: [teil("mathe", klasse(8, 8, [alt]))] });
  assert.equal(gesamt.zusammenfassung[0]!.aktiveKinder, 0, "das vorhandene Feld meint 7 Schultage");
});

test("Verlauf: zwölf feste Wochen als Stufe mit Ferienmarke, nie vor Beginn des Zeitraums", () => {
  const a = blatt([teil("mathe", [...klasse(3, 3, ["2026-12-07"]), ...klasse(17, 17, ["2026-12-14"])])], [["2026-11-30", "2026-12-04"]]);
  const v = a.uebung[0]!.verlauf;
  assert.equal(v.length, 12);
  assert.deepEqual(v.slice(-3), [{ ab: "2026-11-30", ferien: true, stufe: "keine" }, { ab: "2026-12-07", ferien: false, stufe: "wenige" }, { ab: "2026-12-14", ferien: false, stufe: "fast-alle" }]);
  const spaet = klasse(5, 0).map((k) => ({ ...k, kennzahlen: { ...k.kennzahlen, zeitraum: { von: "2026-12-02", bis: HEUTE } } }));
  assert.deepEqual(blatt([teil("mathe", spaet)]).uebung[0]!.verlauf.map((w) => w.ab), ["2026-11-30", "2026-12-07", "2026-12-14"]);
});

test("Kapitel: ab 5 Kindern mit Übung, nach Zahl der Kinder, höchstens 5, nur Titel", () => {
  const a = blatt([teil("mathe", klasse(20, 20, undefined, (i) => [
    kap("vier", i < 4 ? 1 : 0), kap("fuenf", i < 5 ? 1 : 0), kap("zehn", i < 10 ? 3 : 0), kap("alle", 2), kap("nie", 0),
  ]))]);
  assert.deepEqual(a.uebung[0]!.kapitel, ["Kapitel alle", "Kapitel zehn", "Kapitel fuenf"], "4 Kinder genügen nicht, zugewiesen ohne Übung zählt nicht");
  const viele = blatt([teil("mathe", klasse(6, 6, undefined, () => ["f", "e", "d", "c", "b", "a"].map((s) => kap(s, 1))))]);
  assert.deepEqual(viele.uebung[0]!.kapitel, ["Kapitel a", "Kapitel b", "Kapitel c", "Kapitel d", "Kapitel e"]);
});

test("Nur Fächer im Einsatz mit mindestens 5 Kindern; der Status aller Fächer bleibt, ohne Zahlen", () => {
  const a = blatt([
    teil("mathe", klasse(5, 2)), teil("physik", klasse(4, 4)), teil("musik", klasse(20, 20), { genutzt: { genutzt: false, zuweisungen: 0, kinderMitAktivitaet: 0 } }),
    teil("informatik", [], { status: "nicht-erreichbar", genutzt: null }),
  ]);
  assert.deepEqual(a.uebung.map((f) => f.fach), ["mathe"]);
  assert.deepEqual(a.faecher, [{ fach: "mathe", status: "ok" }, { fach: "physik", status: "ok" }, { fach: "musik", status: "ok" }, { fach: "informatik", status: "nicht-erreichbar" }]);
  assert.deepEqual(a.zeitraum, { von: "2026-08-01", bis: HEUTE });
  assert.equal(blatt([teil("physik", klasse(4, 4))]).zeitraum, null);
});

test("Stand: ältester Rechenstand der gezeigten Fächer, sonst der Zeitpunkt der Anfrage", () => {
  assert.equal(blatt([teil("mathe", klasse(6, 2), { stand: 1_500 }), teil("physik", klasse(6, 2), { stand: 1_200, veraltet: true }), teil("musik", klasse(4, 2), { stand: 100 })]).stand, 1_200, "ein Fach mit zu wenigen Kindern steht nicht auf dem Blatt");
  assert.equal(blatt([teil("mathe", klasse(6, 2), { stand: undefined })]).stand, 2_000);
  assert.equal(blatt([teil("mathe", klasse(4, 2))]).stand, 2_000);
});

test("Keine Namen, Kennungen und Rohwerte in der Antwort (rekursiv)", () => {
  const a = blatt([teil("mathe", klasse(27, 3, undefined, () => [kap("k", 1)])), teil("physik", klasse(26, 25))]);
  const felder = new Set<string>();
  const zahlen: [string, number][] = [];
  const gehe = (x: unknown, pfad: string) => {
    if (typeof x === "string") assert.doesNotMatch(x, /Geheim|Nachname|uid-|person-/, pfad);
    if (typeof x === "number") zahlen.push([pfad, x]);
    if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) { if (!Array.isArray(x)) felder.add(k); gehe(v, Array.isArray(x) ? pfad : `${pfad}.${k}`); }
  };
  gehe(a, "");
  assert.deepEqual([...felder].sort(), ["ab", "bis", "fach", "faecher", "ferien", "geuebt28", "heute", "jahrgang", "kapitel", "kinder", "klasse", "name", "stand", "status", "stufe", "uebung", "verlauf", "von", "zeitraum"]);
  assert.deepEqual(a.klasse, { name: "7a", jahrgang: 7 }, "„name“ ist nur der Name der Klasse");
  assert.deepEqual(zahlen, [[".klasse.jahrgang", 7], [".stand", 1_000], [".uebung.kinder", 27], [".uebung.kinder", 26]], "3 und 25 stehen nirgends als Zahl");
});

test("Texte: Satz zu den 28 Tagen, Vorschläge ohne Versprechen, Dokumenttitel", () => {
  const satz = (geuebt28: ElternabendAntwort["uebung"][number]["geuebt28"]) => geuebtSatz({ kinder: 27, geuebt28 });
  assert.equal(satz("keine"), "In den letzten 28 Tagen hat keines der 27 Kinder geübt.");
  assert.equal(satz("wenige"), "In den letzten 28 Tagen haben weniger als 5 der 27 Kinder geübt.");
  assert.equal(satz("mehrere"), "In den letzten 28 Tagen haben mindestens 5 der 27 Kinder geübt.");
  assert.equal(satz("haelfte"), "In den letzten 28 Tagen haben mindestens die Hälfte der 27 Kinder geübt.");
  assert.equal(satz("fast-alle"), "In den letzten 28 Tagen haben fast alle oder alle 27 Kinder geübt (höchstens 4 fehlen).");
  assert.deepEqual((["keine", "wenige", "mehrere", "fast-alle"] as const).map(stufenHoehe), [0, 1, 2, 3]);
  assert.equal(UNTERSTUETZEN_VORSCHLAG.split(". ").length, 3);
  assert.doesNotMatch(UNTERSTUETZEN_VORSCHLAG, /Note|besser|garant|Erfolg/i);
  assert.equal(elternabendTitel("Klasse 7a"), "Elternabend Klasse 7a");
});

test("Bearbeiten: nur Abweichungen zählen als geändert, Grenzen, nie eine leere Überschrift im Druck", () => {
  let t = setzeUeberschrift(OHNE_AENDERUNG, "Unser\nHalbjahr");
  assert.equal(t.ueberschrift, "Unser Halbjahr");
  assert.equal(textGeaendert(t), true);
  t = setzeUeberschrift(t, UEBERSCHRIFT_VORSCHLAG);
  assert.equal(textGeaendert(t), false, "zurückgetippt ist nicht geändert");
  assert.equal(setzeUeberschrift(t, "x".repeat(200)).ueberschrift!.length, UEBERSCHRIFT_MAX_ZEICHEN);
  assert.equal(gedruckteUeberschrift(setzeUeberschrift(t, "  ")), UEBERSCHRIFT_VORSCHLAG);
  assert.equal(unterstuetzenVon(setzeUnterstuetzen(t, "")), "", "ein leerer Elterntext bleibt leer");
  assert.equal(textGeaendert(setzeUnterstuetzen(t, "")), true);
});

test("Sperre: rechnet, keine Zahlen wegen eines Ausfalls, zu wenige Kinder", () => {
  const a = (status: UebersichtStatus, n: number) => blatt([teil("mathe", klasse(n, 2)), teil("physik", [], { status, genutzt: null })]);
  assert.equal(blattSperre(a("wird-gerechnet", 20))!.art, "rechnet");
  assert.equal(blattSperre(a("nicht-erreichbar", 20)), null, "ein ausgefallenes Fach sperrt nicht");
  assert.deepEqual(blattSperre(a("nicht-erreichbar", 4)), { art: "keine-zahlen", text: KEINE_ZAHLEN }, "„zu wenige“ wäre hier nicht belegt");
  assert.deepEqual(blattSperre(a("keine-daten", 4)), { art: "zu-wenige", text: ZU_WENIGE_KINDER });
});
