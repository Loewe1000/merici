// Knobelbrett: Züge, Messungen, Regeln, Anordnungen, Tipps und Textfassung (ohne Oberfläche)
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  baue, brettText, faerbe, fastRichtig, gleicherStand, imVorrat, istStand, karten, kartenBrett, kassenzettel, kette, knobelAufgabe, knobelMaengel, knobelMessung, knobelRegel,
  legeKarte, leererStand, loesungText, messText, messwerte, nimmKarte, platzZahl, pruefeVersuch, quadrat, raetselVon, rechne, rechnung, setzePunkt, standPasst, standText,
  tausche, tippe, tippVerraet, wuerfelnetz, zahlenmauer,
  type BauenBrett, type Brett, type FaerbenBrett, type KartenBrett, type KnobelRaetsel, type Messung, type PunkteBrett, type RegelAngabe, type Stand, type ZahlenBrett,
} from "../content/knobel";

const lage = (...plaetze: (number | null)[]) => ({ art: "karten" as const, plaetze });
const mess = (brett: Brett, stand: Stand, wert: Messung) => messwerte({ brett, anzeige: [{ name: "x", wert }] }, stand)[0].wert;
const befund = (brett: Brett, stand: Stand, ...regeln: RegelAngabe[]) => pruefeVersuch({ brett, regeln }, stand);
const farben = (...zeilen: string[]) => ({ art: "faerben" as const, farben: zeilen.flatMap((z) => [...z].map((c) => (c === "." ? 0 : Number(c)))) });

const mauer = zahlenmauer([null, null, null]);
const MAUER: KartenBrett = kartenBrett(mauer.teile, karten(2, 5, 3, 7));
const FLAECHE: FaerbenBrett = { art: "faerben", spalten: 4, zeilen: 3, farben: 2, fest: [[0, 0, 1]], frei: [[3, 2]] };

test("Karten: legen, umlegen, tauschen, zurücknehmen", () => {
  let s = leererStand(MAUER);
  assert.deepEqual(s, lage(null, null, null));
  s = legeKarte(MAUER, s, 1, 0); s = legeKarte(MAUER, s, 0, 1);
  assert.deepEqual(s, lage(1, 0, null));
  assert.deepEqual(legeKarte(MAUER, s, 1, 2), lage(null, 0, 1), "eine Karte liegt nur einmal");
  assert.deepEqual(legeKarte(MAUER, s, 2, 0), lage(2, 0, null), "die alte Karte geht in den Vorrat");
  assert.deepEqual(tausche(MAUER, s, 0, 1), lage(0, 1, null));
  assert.deepEqual(tausche(MAUER, s, 0, 2), lage(null, 0, 1), "Tausch mit einem leeren Platz");
  assert.deepEqual(nimmKarte(s, 0), lage(null, 0, null));
  assert.deepEqual(imVorrat(MAUER, s), [false, false, true, true]);
  const mehrfach: KartenBrett = { ...MAUER, mehrfach: true };
  assert.deepEqual(legeKarte(mehrfach, lage(1, null, null), 1, 2), lage(1, null, 1));
});

test("Karten: Zahlen und Rechenzeichen passen nur auf ihre Plätze", () => {
  const r = rechnung(["__", "?", "_", "=", "20"]);
  const brett = kartenBrett(r.teile, karten(1, 5, 4, "+", "·"));
  assert.equal(platzZahl(brett.teile), 4);
  assert.deepEqual(legeKarte(brett, leererStand(brett), 3, 0), leererStand(brett));
  assert.deepEqual(legeKarte(brett, leererStand(brett), 0, 2), leererStand(brett));
  assert.deepEqual(tausche(brett, lage(0, 1, 3, 2), 2, 3), lage(0, 1, 3, 2));
  assert.equal(mess(brett, lage(0, 1, 3, 2), r.messung), "19");
  assert.equal(mess(brett, lage(0, 1, 4, 2), r.messung), "60");
  assert.equal(mess(brett, lage(0, 1, 4, null), r.messung), "?");
});

test("Färben, Punkte, Bauen, Zahlen: Züge halten sich an das Brett", () => {
  const f = leererStand(FLAECHE);
  assert.equal(f.farben[0], 1, "feste Kästchen sind gefärbt");
  assert.equal(faerbe(FLAECHE, f, 0, 0, 0), f); assert.equal(faerbe(FLAECHE, f, 3, 2, 1), f); assert.equal(faerbe(FLAECHE, f, 9, 0, 1), f);
  assert.equal(faerbe(FLAECHE, f, 1, 0, 2).farben[1], 2);
  const p: PunkteBrett = { art: "punkte", xMax: 5, yMax: 5, fest: [{ bei: [1, 1] }], hoechstens: 2 };
  let s = setzePunkt(p, leererStand(p), [2, 3]);
  assert.equal(setzePunkt(p, s, [1, 1]), s, "nicht auf einem gegebenen Punkt"); assert.equal(setzePunkt(p, s, [6, 0]), s);
  assert.deepEqual(setzePunkt(p, s, [2, 3]).punkte, [], "noch einmal tippen nimmt weg");
  s = setzePunkt(p, s, [4, 4]); assert.equal(setzePunkt(p, s, [0, 0]), s, "höchstens zwei");
  const b: BauenBrett = { art: "bauen", spalten: 2, zeilen: 2, hoch: 2, fest: [[0, 0, 2]] };
  let h = baue(b, leererStand(b), 1, 1, 1); assert.deepEqual(h.hoehen, [2, 0, 0, 1]);
  assert.equal(baue(b, h, 0, 0, -1), h); assert.equal(baue(b, h, 1, 0, -1), h);
  h = baue(b, h, 1, 1, 1); assert.equal(baue(b, h, 1, 1, 1), h, "nicht höher als erlaubt");
  const z: ZahlenBrett = { art: "zahlen", felder: [{ name: "a", stellen: 2 }] };
  const t = (alt: string, taste: string) => tippe(z, { art: "zahlen", texte: [alt] }, 0, taste).texte[0];
  assert.equal(t("", "0"), "0"); assert.equal(t("0", "7"), "7"); assert.equal(t("1", "2"), "12"); assert.equal(t("12", "3"), "12"); assert.equal(t("12", "weg"), "1"); assert.equal(t("12", "leer"), "");
});

test("Messungen", () => {
  assert.equal(mess(MAUER, lage(0, 1, 2), mauer.spitze), "15");
  assert.equal(mess(MAUER, lage(0, 1, null), mauer.spitze), "?");
  assert.equal(mess(MAUER, lage(0, 1, 2), { m: "summe" }), "10");
  assert.equal(mess(MAUER, lage(0, 1, 2), { m: "zahl", plaetze: [0, 1] }), "25");
  assert.equal(mess(MAUER, lage(0, 1, 2), { m: "unterschied", a: [0], b: [1] }), "3");
  const winkel = farben("111.", "1...", "....");
  assert.equal(mess(FLAECHE, winkel, { m: "kaestchen" }), "4"); assert.equal(mess(FLAECHE, winkel, { m: "umfang" }), "10");
  assert.equal(mess(FLAECHE, winkel, { m: "rechtecke" }), "8");
  const zwei = farben("12..", ".1..", "....");
  assert.equal(mess(FLAECHE, zwei, { m: "kaestchen", farbe: 1 }), "2"); assert.equal(mess(FLAECHE, zwei, { m: "teile", farbe: 1 }), "2"); assert.equal(mess(FLAECHE, zwei, { m: "teile" }), "1");
  assert.equal(mess(FLAECHE, zwei, { m: "kaestchen", zeile: 0 }), "2");
  const b: BauenBrett = { art: "bauen", spalten: 2, zeilen: 2, hoch: 3 }, turm: Stand = { art: "bauen", hoehen: [2, 1, 0, 0] };
  assert.deepEqual(["wuerfel", "oberflaeche", "tuerme", "hoechster"].map((m) => mess(b, turm, { m })), ["3", "14", "2", "2"]);
  const z: ZahlenBrett = { art: "zahlen", felder: [{ name: "a" }, { name: "b" }] }, s: Stand = { art: "zahlen", texte: ["12", "3"] };
  assert.equal(mess(z, s, { m: "rechnung", term: "2a + b · b" }), "33"); assert.equal(mess(z, s, { m: "teiler" }), "6");
  assert.equal(rechne("(2 + 3) · 4 − 6 : 2"), 17); assert.equal(rechne("5 : 0"), null); assert.equal(rechne("alert(1)"), null);
});

test("Regeln: gemeldet wird die erste, die nicht passt; unvollständig ist kein Versuch", () => {
  const soll = { r: "soll", wert: mauer.spitze, ziel: 15, satz: "Oben steht {ist}, gesucht ist {soll}." };
  assert.deepEqual(befund(MAUER, lage(0, 1, null), soll), { status: "offen", meldung: "Ein Platz ist noch frei." });
  assert.deepEqual(befund(MAUER, lage(1, 0, 2), soll), { status: "falsch", meldung: "Oben steht 12, gesucht ist 15." });
  assert.equal(befund(MAUER, lage(2, 1, 0), soll).status, "ok", "die gespiegelte Mauer zählt auch");
  assert.equal(befund(MAUER, lage(1, 0, 2), { ...soll, sonst: "Anders." }).meldung, "Anders.");
  assert.equal(befund(MAUER, lage(0, 1), soll).status, "offen", "Stand eines anderen Bretts");
  const best = befund(MAUER, lage(0, 1, 2), { r: "bestes", wert: { m: "summe" }, ziel: 15, name: "Die Summe" });
  assert.equal(best.meldung, "Die Summe ist 10. Es geht noch größer."); assert.ok(!best.meldung!.includes("15"), "das beste Ergebnis wird nicht verraten");
  assert.equal(befund(MAUER, lage(0, 1, 2), { r: "bestes", wert: { m: "summe" }, ziel: 10, richtung: "klein" }).status, "ok");
  assert.equal(befund(MAUER, lage(0, 1, 2), { r: "mindestens", wert: { m: "summe" }, ziel: 11 }).status, "falsch");
  assert.equal(befund(MAUER, lage(0, 1, 2), { r: "hoechstens", wert: { m: "summe" }, ziel: 10 }).status, "ok");
  assert.throws(() => befund(MAUER, lage(0, 1, 2), { r: "gibt-es-nicht" }), /nicht angemeldet/);
});

test("Regeln: verschieden, Zeilen, Figuren, Punkte", () => {
  const brett = kartenBrett([...kette(2), ...kette(2, "", { y: 1.2 })], karten(1, 1, 2, 2));
  assert.match(befund(brett, lage(0, 1, 2, 3), { r: "verschieden", plaetze: [0, 1] }).meldung!, /1 kommt doppelt vor/);
  const zeilen = { r: "zeilenVerschieden", zeilen: [[0, 1], [2, 3]] };
  assert.equal(befund(brett, lage(0, 2, 1, 3), zeilen).meldung, "Zwei Zeilen sind gleich.");
  assert.equal(befund(brett, lage(0, 2, 3, 1), zeilen).status, "ok");
  assert.equal(befund(brett, lage(0, 2, 3, 1), { ...zeilen, spiegel: true }).meldung, "Eine Zeile ist das Spiegelbild einer anderen.");
  assert.equal(befund(brett, lage(0, 2, 3, 1), { ...zeilen, egal: true }).meldung, "In zwei Zeilen stehen dieselben Karten.");
  const offen: FaerbenBrett = { art: "faerben", spalten: 3, zeilen: 3, farben: 1 };
  assert.equal(befund(offen, farben("1..", ".1.", "..."), { r: "zusammenhaengend" }).status, "falsch", "über Eck hängt nicht zusammen");
  assert.equal(befund(offen, farben("1.1", ".1.", "..."), { r: "spiegelbildlich", achse: "senkrecht" }).status, "ok");
  assert.equal(befund(offen, farben("1.1", ".1.", "..."), { r: "spiegelbildlich", achse: "waagerecht" }).status, "falsch");
  assert.equal(befund(offen, farben("1..", ".1.", "..1"), { r: "jeReihe", anzahl: 1 }).status, "ok");
  assert.equal(befund(offen, farben("1..", "1..", "..1"), { r: "jeReihe", anzahl: 1 }).meldung, "In Spalte 1 sind 2 gefärbt, gesucht ist 1.");
  assert.equal(befund(offen, farben("1..", "...", "..."), { r: "genauFelder", felder: [0, 8] }).meldung, "Alle gefärbten Felder passen. Es gibt noch mehr.");
  const p: PunkteBrett = { art: "punkte", xMax: 5, yMax: 5 }, menge = { r: "genauPunkte", menge: [[1, 2], [3, 4]] };
  const punkte = (...q: [number, number][]): Stand => ({ art: "punkte", punkte: q });
  assert.equal(befund(p, punkte([3, 4], [1, 2]), menge).status, "ok", "Reihenfolge egal");
  assert.equal(befund(p, punkte([1, 2]), menge).meldung, "Dein Punkt passt. Es gibt noch mehr.");
  assert.equal(befund(p, punkte([1, 2], [0, 0]), menge).meldung, "Der Punkt (0 | 0) passt nicht.");
});

test("eigene Regeln und Messungen lassen sich anmelden", () => {
  knobelMessung("test-gerade", (v) => v.punkte.filter(([x]) => x % 2 === 0).length);
  knobelRegel("test-alle-gerade", (v, d) => (v.messe({ m: "test-gerade" }) === v.punkte.length ? null : `Nicht jeder Punkt liegt ${d.wo}.`));
  const p: PunkteBrett = { art: "punkte", xMax: 5, yMax: 5 };
  assert.equal(befund(p, { art: "punkte", punkte: [[1, 0]] }, { r: "test-alle-gerade", wo: "richtig" }).meldung, "Nicht jeder Punkt liegt richtig.");
  assert.equal(befund(p, { art: "punkte", punkte: [[2, 0]] }, { r: "test-alle-gerade" }).status, "ok");
});

test("Anordnungen haben die erwarteten Plätze", () => {
  assert.equal(platzZahl(quadrat([null, 5, null, 1, null, null, null, null, 4])), 6);
  assert.equal(platzZahl(kette(5, "<", { fest: { 2: "7" } })), 4);
  assert.equal(platzZahl(wuerfelnetz([[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]], { 2: "1" })), 5);
  assert.equal(platzZahl(kassenzettel([{ text: "Brot", betrag: "2,_5" }, { text: "Summe", betrag: "_,40" }])), 2);
  const nach = rechnung(["_", "+", "_", "=", "9"], { ab: 3 }); assert.deepEqual(nach.plaetze, [3, 4]);
  for (const teile of [mauer.teile, quadrat([null, null, null, null], 2)]) { const b = kartenBrett(teile, karten(1)); assert.ok(b.teile.every((t) => t.k === "linie" || (t.x >= 0 && t.x + (t.b ?? 1) <= b.breite + 1e-9))); }
});

const vorlage = () => knobelAufgabe({
  frage: "Lege drei Karten so nach unten, dass oben 15 steht.", brett: MAUER, regeln: [{ r: "soll", wert: mauer.spitze, ziel: 15 }],
  anzeige: [{ name: "Oben", wert: mauer.spitze, ziel: 15 }], loesung: lage(0, 1, 2),
  tipps: ["Welcher Stein zählt doppelt?", "In die Mitte gehört eine große Zahl.", "In der Mitte liegt die 5."],
  weg: [{ titel: "Mitte", text: "Die Mitte zählt doppelt." }, { titel: "Nachrechnen", text: "Oben steht 15.", rechnung: ["7 + 8 = 15"] }], ueberraschung: "Die Mitte zählt doppelt.",
});

test("Aufgabe: ein Schritt, übersteht das Speichern, keine Mängel", () => {
  const task = vorlage(), wieder = JSON.parse(JSON.stringify(task)) as typeof task;
  assert.equal(task.steps.length, 1); assert.deepEqual(wieder, task); assert.deepEqual(knobelMaengel(wieder), []);
  const r = raetselVon(wieder)!; assert.equal(pruefeVersuch(r, r.loesung).status, "ok");
  const nah = fastRichtig(r, () => 0)!; assert.equal(pruefeVersuch(r, nah).status, "falsch"); assert.ok(!gleicherStand(nah, r.loesung));
});

test("Mängel werden gefunden", () => {
  const mit = (aendere: (t: ReturnType<typeof vorlage>, r: KnobelRaetsel) => void) => { const t = JSON.parse(JSON.stringify(vorlage())) as ReturnType<typeof vorlage>; aendere(t, raetselVon(t)!); return knobelMaengel(t).join(" "); };
  assert.match(mit((_, r) => { r.loesung = lage(1, 0, 2); }), /gilt nicht als richtig/);
  assert.match(mit((_, r) => { r.loesung = lage(1, 0); }), /passt nicht zum Brett/);
  assert.match(mit((_, r) => { r.regeln = [{ r: "tippfehler" }]; }), /nicht angemeldet/);
  assert.match(mit((_, r) => { r.anzeige = [{ name: "x", wert: { m: "tippfehler" } }]; }), /Messwert/);
  assert.match(mit((t) => { t.steps[0].hintMore = ["Lege 2, 5 und 3.", "Noch einer."]; }), /Tipp 2 verrät/);
  assert.match(mit((t) => { t.steps[0].hintMore = []; }), /drei Tipps/);
  assert.match(mit((t) => { t.steps[0].instruction = "Lege – bitte."; }), /Gedankenstrich/);
  assert.match(mit((t) => { t.steps[0].worked = []; }), /zwei Zeilen/);
  assert.deepEqual(knobelMaengel({ steps: [{ instruction: "", content: [], hint: "", explanation: "" }] }), [], "andere Aufgaben betrifft das nicht");
});

test("Tipps: ein Teil der Lösung ist erlaubt, die ganze nicht", () => {
  const z: ZahlenBrett = { art: "zahlen", felder: [{ name: "a" }, { name: "b" }, { name: "c" }] }, l: Stand = { art: "zahlen", texte: ["2", "2", "5"] };
  assert.equal(tippVerraet(z, l, "Eine Kante ist 2 lang."), false); assert.equal(tippVerraet(z, l, "Nimm 2, 5 und 2."), true);
  const p: PunkteBrett = { art: "punkte", xMax: 5, yMax: 5 }, q: Stand = { art: "punkte", punkte: [[1, 2], [3, 4]] };
  assert.equal(tippVerraet(p, q, "Ein Punkt ist (1 | 2)."), false); assert.equal(tippVerraet(p, q, "Es sind (3|4) und (1 | 2)."), true);
});

test("Text für Verlauf, Arbeitsblatt und Vorlesen; Prüfung fremder Stände", () => {
  const r = raetselVon(vorlage())!;
  assert.match(loesungText(r), /2.*5.*3/); assert.equal(messText(r, r.loesung), "Oben 15"); assert.ok(brettText(MAUER).length > 10); assert.ok(standText(MAUER, lage(null, null, null)).length > 0);
  for (const gut of [r.loesung, farben("1..."), { art: "punkte", punkte: [[1, 2]] }, { art: "zahlen", texte: ["12"] }]) assert.ok(istStand(gut), JSON.stringify(gut));
  for (const schlecht of [null, 5, [], {}, { art: "karten" }, { art: "karten", plaetze: ["x"] }, { art: "punkte", punkte: [[1]] }, { art: "zahlen", texte: ["x".repeat(50)] }, { art: "bauen", hoehen: Array(5000).fill(1) }]) assert.equal(istStand(schlecht), false, JSON.stringify(schlecht)?.slice(0, 60));
  assert.equal(standPasst(MAUER, lage(0, 0, 1)), false, "eine Karte an zwei Plätzen"); assert.equal(standPasst(MAUER, lage(9, 0, 1)), false);
});
