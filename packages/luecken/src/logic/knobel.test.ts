// Knobelbrett: Züge, Messungen, Regeln, Anordnungen, Tipps und Textfassung (ohne Oberfläche)
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  baue, brettText, faerbe, fastRichtig, gleicherStand, imVorrat, istStand, karten, kartenBrett, kassenzettel, kette, knobelAufgabe, knobelMaengel, knobelMessung, knobelRegel,
  legeKarte, leererStand, loesungText, messText, messwerte, nimmKarte, platzZahl, pruefeVersuch, quadrat, raetselVon, rechne, rechnung, setzePunkt, standPasst, standText,
  tausche, tippe, tippVerraet, wuerfelnetz, zahlenmauer,
  type BauenBrett, type Brett, type FaerbenBrett, type KartenBrett, type KnobelRaetsel, type Messung, type PunkteBrett, type RegelAngabe, type Stand, type ZahlenBrett,
} from "../content/knobel";
import {
  abreissBrett, automatBrett, bestwerte, dezimalText, dezimalzahl, dieb, diebeBrett, diebeLegung, eckenBrett, einstellung, falte, feldZahl, folgenBrett, froschBrett, froschLegung, gegenueber, genau, gleichBrett,
  istGesperrt, kannStellen, korbKette, legung, liegtZwischen, maschine, maschinenBrett, mauerBrett, naechsteLoesung, plaetzeVon, reihenfolgeBrett, schalteKarte, seerosen, siebBrett, stelleZahl, summenfolge, teichBrett,
  tuetenBrett, ueberraschungVon, wasFehlt, wegnehmBrett, wuerfelBrett, wuerfelEcken, WUERFELNETZE, zeichenBrett, zeichenLegung, zeigZahl, zettelZeile, ziffernBrett, zweiMauernBrett, type StandVon,
} from "../content/knobel";
import { alleRechtecke, anteilText, farbName, flaeche, KREUZ, lampenBild, naechsteFarbe, viereckName, vonRechts, vonVorn, weglaenge } from "../content/knobel";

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
  assert.deepEqual(befund(offen, farben("1..", "1..", "..1"), { r: "jeReihe", anzahl: 1 }).stellen, [[0, 0], [0, 1], [0, 2]], "die ganze Spalte leuchtet");
  assert.equal(wasFehlt(offen, farben("...", "...", "...")), "Färbe zuerst ein Kästchen.");
  assert.equal(wasFehlt({ ...offen, form: "paket" }, farben("...", "...", "...")), "Färbe zuerst ein Päckchen.");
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
  assert.equal(standPasst(FLAECHE, farben("1...", "....", "....")), true); assert.equal(standPasst(FLAECHE, farben("....", "....", "....")), false, "feste Kästchen bleiben"); assert.equal(standPasst(FLAECHE, farben("1...", "....", "...1")), false, "ein Loch bleibt leer");
  const zwei: PunkteBrett = { art: "punkte", xMax: 5, yMax: 5, fest: [{ bei: [1, 1] }], hoechstens: 2 }, sp = (...punkte: [number, number][]) => standPasst(zwei, { art: "punkte", punkte });
  assert.deepEqual([sp([0, 0], [2, 2]), sp([1, 1]), sp([0, 0], [0, 0]), sp([0, 0], [2, 2], [3, 3])], [true, false, false, false], "nicht auf festen Punkten, nicht doppelt, nicht zu viele");
  assert.equal(standPasst({ art: "bauen", spalten: 2, zeilen: 1, hoch: 2, fest: [[0, 0, 2]] }, { art: "bauen", hoehen: [2, 3] }), false, "nicht höher als erlaubt");
  assert.equal(standPasst(MAUER, lage(0, 0, 1)), false, "eine Karte an zwei Plätzen"); assert.equal(standPasst(MAUER, lage(9, 0, 1)), false);
});

// ---------------------------------------------------------------------------
// Färben, Punkte, Bauen: erweiterte Bretter

const bild = (...zeilen: string[]): Stand => ({ art: "faerben", farben: zeilen.flatMap((z) => [...z].map((c) => (c === "." ? 0 : c === "-" ? KREUZ : Number(c)))) });
const ort = (...punkte: [number, number][]): Stand => ({ art: "punkte", punkte });
const bau = (...zeilen: string[]): Stand => ({ art: "bauen", hoehen: zeilen.flatMap((z) => [...z].map(Number)) });

test("Regeln und Messungen: kein Name ist doppelt angemeldet", () => {
  const ordner = new URL("../content/knobel/", import.meta.url), namen = { knobelRegel: [] as string[], knobelMessung: [] as string[] };
  for (const datei of readdirSync(ordner).filter((n) => n.startsWith("regeln"))) for (const [, art, name] of readFileSync(new URL(datei, ordner), "utf8").matchAll(/^(knobelRegel|knobelMessung)\("([^"]+)"/gm)) namen[art as keyof typeof namen].push(name);
  assert.ok(namen.knobelRegel.length > 20 && namen.knobelMessung.length > 15);
  for (const [art, alle] of Object.entries(namen)) assert.deepEqual(alle.filter((n, i) => alle.indexOf(n) !== i), [], art);
});

test("Färben: Tippfolge, Kreuz und zweite Farbe als Grund", () => {
  const b: FaerbenBrett = { art: "faerben", spalten: 3, zeilen: 1, farben: 1, kreuz: true, fest: [[2, 0, 1]] };
  assert.deepEqual([0, 1, KREUZ].map((f) => naechsteFarbe(b, f)), [1, KREUZ, 0]);
  assert.deepEqual([0, 1, 2].map((f) => naechsteFarbe({ ...b, kreuz: undefined, farben: 2, wechsel: true }, f)), [1, 2, 0]);
  const s = bild("-.1"); assert.ok(standPasst(b, s)); assert.equal(mess(b, s, { m: "kaestchen" }), "1", "ein Kreuz zählt nicht als gefärbt");
  assert.equal(mess(b, bild("111"), { m: "kaestchen", neu: true }), "2", "feste Kästchen sind nicht neu");
  const land: FaerbenBrett = { art: "faerben", spalten: 3, zeilen: 2, farben: 1, palette: ["rot", "blau"], grund: true, rand: "zaun", frei: [[2, 1]] };
  assert.equal(mess(land, bild("1..", "..."), { m: "kaestchen", farbe: 0 }), "4", "das Loch gehört niemandem");
  assert.equal(mess(land, bild("1..", "..."), { m: "umfang", farbe: 1 }), "4");
  assert.equal(farbName(land, 1), "Rot"); assert.equal(farbName(land, 0), "Blau");
});

test("Färben: Reihen mit Zielen, gleiche Summen, zwei Farben", () => {
  const b: FaerbenBrett = { art: "faerben", spalten: 2, zeilen: 2, farben: 1, form: "paket", texte: ["1", "2", "3", "4"], reihen: { zeigt: "summe", zeilen: [2, 3], spalten: [3, 2], einheit: "kg" } };
  assert.equal(befund(b, bild(".1", "1."), { r: "reihenZiele" }).status, "ok");
  const falsch = befund(b, bild(".1", "11"), { r: "reihenZiele" });
  assert.match(falsch.meldung!, /2 Reihen stimmen noch nicht\. Zeile 2 wiegt 7\s?kg statt 3\s?kg/); assert.deepEqual(falsch.stellen, [[0, 1], [1, 1]]);
  const q: FaerbenBrett = { ...b, texte: ["1", "2", "2", "1"], reihen: { zeigt: "summe" } };
  assert.equal(befund(q, bild("1.", ".1"), { r: "alleReihenGleich" }).status, "ok"); assert.equal(befund(q, bild("11", ".1"), { r: "alleReihenGleich" }).status, "falsch");
  const z: FaerbenBrett = { ...b, farben: 2, wechsel: true, texte: ["3", "3", "3", "3"], reihen: { zeigt: "farben" } };
  assert.equal(befund(z, bild("12", "21"), { r: "alleGefaerbt", was: "Päckchen" }, { r: "farbenGleich" }).status, "ok");
  assert.match(befund(z, bild("12", "2."), { r: "alleGefaerbt", was: "Päckchen", eins: "Päckchen" }).meldung!, /1 Päckchen|Ein Päckchen/);
  assert.equal(befund(z, bild("11", "22"), { r: "farbenGleich" }).status, "falsch");
});

test("Färben: Schilder hängen sich an passende Reihen, gleiche nur so oft wie da", () => {
  const b: FaerbenBrett = { art: "faerben", spalten: 4, zeilen: 2, farben: 1, reihen: { zeigt: "anteil" }, schilder: { alle: ["1/2", "ganz", "1/2", "1/2", "ganz", "ganz"] } };
  assert.equal(anteilText(2, 4), "1/2"); assert.equal(anteilText(0, 4), "nichts"); assert.equal(anteilText(4, 4), "ganz");
  const s = bild("1111", "11.."); assert.equal(befund(b, bild("1111", "111."), { r: "schilder" }).status, "falsch"); assert.equal(mess(b, s, { m: "anteil", zeile: 1 }), "1/2");
  assert.equal(mess(b, s, { m: "schilder" }), "6"); assert.equal(befund({ ...b, schilder: { alle: ["1/2", "ganz", "1/2", "1/2", "ganz", "ganz"] } }, s, { r: "schilder" }).status, "ok");
});

test("Lampen: Kind k schaltet k, 2k, 3k um; hinter dem Vorhang wird nichts verraten", () => {
  assert.deepEqual(lampenBild(12, [1, 2, 3]).flatMap((an, i) => (an ? [i + 1] : [])), [1, 5, 6, 7, 11, 12]);
  const b: FaerbenBrett = { art: "faerben", spalten: 6, zeilen: 1, farben: 1, form: "kind", lampen: { anzahl: 12, ringe: [1, 5, 6, 7, 11, 12] } };
  assert.equal(befund(b, bild("111..."), { r: "lampen", nennt: 3 }).status, "ok");
  assert.match(befund(b, bild("......"), { r: "lampen" }).meldung!, /kein Kind/); assert.match(befund(b, bild("1....."), { r: "lampen" }).meldung!, /^6 von 12 Lampen stimmen\.$/);
  assert.match(befund(b, bild("1111.."), { r: "lampen", nennt: 3 }).meldung!, /4, 8 und 12|4, 8, 12/);
  const v: FaerbenBrett = { ...b, spalten: 8, lampen: { anzahl: 20, ringe: [9, 10, 12, 15], verdeckt: 8 } };
  assert.equal(befund(v, bild(".111..1."), { r: "lampen", zusammen: [11, 13, 17, 19] }).status, "ok"); assert.equal(mess(v, bild(".111..1."), { m: "lampenRichtig" }), "12");
  assert.doesNotMatch(standText(v, bild("1.......")), /Lampen? [1-8]\b(?! bis)/, "auch die Textfassung schweigt über verdeckte Lampen");
});

test("Grundstücke und Umfang", () => {
  const b: FaerbenBrett = { art: "faerben", spalten: 3, zeilen: 3, farben: 1, palette: ["rot", "blau"], grund: true, rand: "zaun" };
  assert.equal(befund(b, bild("..1", "..1", "111"), { r: "beideZusammen" }, { r: "zaunUnterschied", mehr: 4 }).status, "ok");
  assert.match(befund(b, bild("1..", "...", "..1"), { r: "beideZusammen" }).meldung!, /Rot/); assert.match(befund(b, bild(".1.", ".1.", ".1."), { r: "beideZusammen" }).meldung!, /Blau/);
  assert.equal(befund(b, bild("1..", "...", "..."), { r: "zaunUnterschied", mehr: 0 }).status, "falsch");
  const d: FaerbenBrett = { art: "faerben", spalten: 3, zeilen: 2, farben: 1, fest: [[0, 0, 1], [2, 0, 1], [0, 1, 1], [1, 1, 1], [2, 1, 1]] };
  assert.equal(mess(d, bild("111", "111"), { m: "umfang", start: true }), "12"); assert.equal(befund(d, bild("111", "111"), { r: "umfangKuerzer", um: 2 }).status, "ok"); assert.equal(befund(d, bild("1.1", "111"), { r: "umfangKuerzer", um: 2 }).status, "offen", "nur die feste Figur ist kein Versuch"); assert.equal(befund(d, bild("111", "111"), { r: "umfangKuerzer", um: 4 }).status, "falsch");
  assert.equal(alleRechtecke([[0, 0], [1, 0]]).length, 3);
});

test("Karte ohne Maßstab: alle Wege oder genau drei passen zusammen", () => {
  const b: PunkteBrett = { art: "punkte", xMax: 10, yMax: 7, hoechstens: 1, marke: "schatz", fest: [{ bei: [7, 1], name: "Turm", bild: "turm" }, { bei: [5, 5], name: "Eiche", bild: "eiche" }], wege: { meter: [120, 60] } };
  assert.equal(weglaenge([7, 1], [5, 3]), 4); assert.equal(befund(b, ort([5, 3]), { r: "massstab" }).status, "ok"); assert.equal(mess(b, ort([5, 3]), { m: "kaestchenlaenge" }), "30"); assert.equal(mess(b, ort([5, 3]), { m: "weg", ort: 1 }), "2");
  const m = befund(b, ort([2, 2]), { r: "massstab" }).meldung!; assert.match(m, /Vom Turm sind es 6 Kästchen, von der Eiche 6/); assert.match(m, /120\s?m und 60\s?m/);
  assert.deepEqual(setzePunkt(b, ort([2, 2]) as Extract<Stand, { art: "punkte" }>, [4, 4]).punkte, [[4, 4]], "der Schatz wandert mit");
  const vier: PunkteBrett = { ...b, fest: [{ bei: [6, 2], bild: "turm" }, { bei: [4, 7], bild: "eiche" }, { bei: [8, 5], bild: "brunnen" }, { bei: [0, 7], bild: "muehle" }], wege: { meter: [150, 300, 100, 350], streichen: true } };
  assert.equal(befund(vier, ort([7, 4]), { r: "massstab", genau: 3 }).status, "ok"); assert.equal(befund(vier, ort([3, 4]), { r: "massstab", genau: 3 }).status, "falsch");
  const strich: Stand = { art: "punkte", punkte: [[7, 4]], gestrichen: [3] };
  assert.ok(istStand(strich) && standPasst(vier, strich)); assert.equal(standPasst(vier, { ...strich, gestrichen: [9] }), false);
});

test("Vierecke: jede Form trägt genau einen Namen, auch gekippt", () => {
  const n = (...p: [number, number][]) => viereckName(p);
  assert.equal(n([0, 0], [1, 0], [1, 1], [0, 1]), "quadrat"); assert.equal(n([1, 0], [3, 1], [2, 3], [0, 2]), "quadrat"); assert.equal(n([0, 0], [2, 0], [2, 1], [0, 1]), "rechteck");
  assert.equal(n([1, 0], [2, 2], [1, 4], [0, 2]), "raute"); assert.equal(n([0, 0], [2, 0], [3, 1], [1, 1]), "parallelogramm"); assert.equal(n([0, 0], [3, 0], [2, 1], [1, 1]), "trapez"); assert.equal(n([1, 0], [2, 2], [1, 3], [0, 2]), "drachen");
  assert.equal(n([0, 0], [1, 0], [2, 0], [0, 1]), null, "drei auf einer Linie"); assert.equal(flaeche([[1, 0], [3, 1], [2, 3], [0, 2]]), 5);
  const b: PunkteBrett = { art: "punkte", xMax: 4, yMax: 4, gitter: "punkte", fest: [{ bei: [0, 0] }], vierecke: { sucht: ["quadrat", "rechteck"] } };
  const kein = befund(b, ort([1, 0], [1, 1], [0, 1]), { r: "keinViereck", name: "quadrat" }); assert.equal(kein.status, "falsch"); assert.equal(kein.stellen?.length, 4);
  assert.match(befund(b, ort([1, 0], [1, 1], [0, 1]), { r: "vierecke" }).meldung!, /^Ein Quadrat steckt darin\. Es fehlt noch ein Rechteck\./); assert.equal(befund(b, ort([1, 0], [1, 1], [0, 1], [2, 0], [2, 1]), { r: "vierecke" }).status, "ok");
  assert.equal(mess(b, ort([1, 0]), { m: "punkte", alle: true }), "2");
});

test("Platte: Form, Fläche und auf Wunsch ohne Seite auf dem Gitter", () => {
  const b: PunkteBrett = { art: "punkte", xMax: 6, yMax: 6, hoechstens: 3, figur: "zusammen", fest: [{ bei: [1, 0] }] };
  assert.equal(befund(b, ort([3, 1], [2, 3], [0, 2]), { r: "platte", form: "quadrat", flaeche: 5, ohneGitter: true }).status, "ok");
  assert.equal(befund(b, ort([3, 0], [3, 2], [1, 2]), { r: "platte", form: "quadrat", flaeche: 5 }).status, "falsch"); assert.equal(befund(b, ort([3, 0], [3, 2], [1, 2]), { r: "platte", form: "quadrat", flaeche: 4, ohneGitter: true }).status, "falsch");
  assert.equal(mess(b, ort([3, 1]), { m: "form" }), "2 von 4 Ecken"); assert.equal(mess(b, ort([3, 1], [2, 3], [0, 2]), { m: "flaeche" }), "5");
});

test("Bauen: Bäume, Höhe mit einem Griff, Ansichten, Würfel ohne Farbe", () => {
  const b: BauenBrett = { art: "bauen", spalten: 3, zeilen: 3, hoch: 3, baeume: [[0, 0]], bemalt: true, hoehenwahl: true, ansichten: { vorn: [2, 3, 2], rechts: [2, 3, 2] } };
  const leer = leererStand(b) as Extract<Stand, { art: "bauen" }>;
  assert.equal(baue(b, leer, 0, 0, 1), leer, "auf einem Baum steht nichts"); assert.equal(standPasst(b, bau("100", "000", "000")), false);
  const kreuz = bau("020", "232", "020"); assert.equal(befund(b, kreuz, { r: "versteckt", anzahl: 1 }).status, "ok"); assert.equal(mess(b, kreuz, { m: "versteckt" }), "1");
  assert.match(befund(b, bau("020", "231", "020"), { r: "versteckt", anzahl: 1 }).meldung!, /noch eine freie Seite/);
  assert.deepEqual(vonVorn([0, 2, 0, 2, 3, 2, 0, 2, 0], 3), [2, 3, 2]); assert.deepEqual(vonRechts([0, 1, 0, 0, 3, 0, 2, 0, 0], 3), [1, 3, 2]);
  assert.equal(befund(b, kreuz, { r: "ansichten" }).status, "ok");
  const f = befund(b, bau("010", "231", "020"), { r: "ansichten" }); assert.match(f.meldung!, /Von vorn ist die 3\. Spalte 1 hoch\. Sie soll 2 hoch sein/); assert.equal(f.stellen?.length, 3);
  assert.deepEqual(befund(b, bau("010", "232", "020"), { r: "ansichten" }).stellen, [[0, 0], [1, 0], [2, 0]]);
});

test("Eigene Sätze: Einzahl und Mehrzahl richten sich nach dem Wert", () => {
  const b: FaerbenBrett = { art: "faerben", spalten: 3, zeilen: 1, farben: 1 }, r = { r: "soll", wert: { m: "kaestchen" }, ziel: 3, satz: "Es {drückt|drücken} {ist} {Kind|Kinder}, es sollen {soll} sein." };
  assert.equal(befund(b, bild("1.."), r).meldung, "Es drückt 1 Kind, es sollen 3 sein."); assert.equal(befund(b, bild("11."), r).meldung, "Es drücken 2 Kinder, es sollen 3 sein.");
});

test("Erweiterte Bretter: Aufgabe übersteht das Speichern, Text nennt alles ohne Gedankenstrich", () => {
  const faelle: { brett: Brett; loesung: Stand; regel: RegelAngabe; wort: RegExp }[] = [
    { brett: { art: "faerben", spalten: 2, zeilen: 2, farben: 1, form: "paket", kreuz: true, texte: ["1", "2", "3", "4"], reihen: { zeigt: "summe", zeilen: [2, 3], spalten: [3, 2], einheit: "kg" } }, loesung: bild(".1", "1-"), regel: { r: "reihenZiele" }, wort: /kg/ },
    { brett: { art: "faerben", spalten: 6, zeilen: 1, farben: 1, form: "kind", lampen: { anzahl: 12, ringe: [1, 5, 6, 7, 11, 12] } }, loesung: bild("111..."), regel: { r: "lampen" }, wort: /Lampe/ },
    { brett: { art: "faerben", spalten: 2, zeilen: 1, farben: 1, reihen: { zeigt: "anteil" }, schilder: { alle: ["1/2", "ganz", "nichts"].slice(0, 2) } }, loesung: bild("1."), regel: { r: "schilder" }, wort: /1\/2/ },
    { brett: { art: "punkte", xMax: 10, yMax: 7, hoechstens: 1, marke: "schatz", fest: [{ bei: [7, 1], name: "Turm", bild: "turm" }, { bei: [5, 5], name: "Eiche", bild: "eiche" }], wege: { meter: [120, 60] } }, loesung: ort([5, 3]), regel: { r: "massstab" }, wort: /120\s?m/ },
    { brett: { art: "bauen", spalten: 3, zeilen: 3, hoch: 3, baeume: [[0, 0]], ansichten: { vorn: [2, 3, 2], rechts: [2, 3, 2] } }, loesung: bau("020", "232", "020"), regel: { r: "ansichten" }, wort: /Baum|Bäume/ },
  ];
  for (const { brett, loesung, regel, wort } of faelle) {
    const t = knobelAufgabe({ frage: "Probe.", brett, regeln: [regel], loesung, tipps: ["Eins.", "Zwei.", "Drei."], weg: [{ titel: "A", text: "B." }, { titel: "C", text: "D." }] });
    const wieder = raetselVon(JSON.parse(JSON.stringify(t)))!;
    assert.deepEqual(knobelMaengel(t), [], brett.art); assert.deepEqual(wieder.brett, brett); assert.equal(pruefeVersuch(wieder, JSON.parse(JSON.stringify(loesung))).status, "ok");
    const text = `${brettText(brett)} ${standText(brett, loesung)} ${loesungText(wieder)}`; assert.match(text, wort); assert.doesNotMatch(text, /[–—]|undefined|NaN/);
  }
});

// ---------------------------------------------------------------------------
// Fertige Bretter zum Karten legen und Zahlen einstellen

const TIPPS: [string, string, string] = ["Probiere erst einmal aus.", "Ändere immer nur eine Sache.", "Schau dir den Anfang genau an."], WEG = [{ titel: "Beobachten", text: "Erster Gedanke." }, { titel: "Nachrechnen", text: "Zweiter Gedanke." }];
const NETZ: [number, number][] = [[1, 0], [1, 1], [2, 1], [0, 2], [1, 2], [0, 3]], AUSSAGEN = ["durch 6 teilbar", "größer als 30", "durch 2 teilbar", "durch 5 teilbar", "kleiner als 80", "durch 10 teilbar", "durch 4 teilbar"];
const ziffernB = ziffernBrett({ ziffern: [1, 2, 3, 5], zahlen: 2, stellen: 2, kleinster: 6 }), tuetenB = tuetenBrett({ preise: [2, 6, 15, 18, 19], tueten: 3, ziel: 50 });
const zweiB = zweiMauernBrett({ zahlen: [1, 2, 3, 4, 5, 8] }), mauerB = mauerBrett({ zahlen: [1, 2, 3, 4, 5, 6, 7, 8, 9], steine: 4, ziel: 27, verschieden: true, fest: [0, 1] });
const zeichenB = zeichenBrett({ ziffern: "1234567", zeichen: ["+", "+", "−"], ziel: 65 }), eckenB = eckenBrett({ netz: NETZ, zahlen: [1, 2, 3, 4, 5, 6], fest: { platz: 0, zahl: 6 }, ziel: { hoechstens: 12 } });
const abreissB = abreissBrett({ ziffern: [3, 6, 7, 8, 9], plaetze: 4 }), siebB = siebBrett({ aussagen: ["nicht durch 4 teilbar", "durch 9 teilbar", "nicht durch 3 teilbar", "Quersumme 7", "kleiner als 40", "zwei gleiche Ziffern"] });
const wegB = wegnehmBrett({ aussagen: AUSSAGEN, ziel: 60 }), REIHE = ["durch 3 teilbar", "kleiner als 60", "kleiner als 50", "durch 5 teilbar", "Einerziffer 5", "durch 9 teilbar"], reiheB = reihenfolgeBrett({ aussagen: REIHE });
const STEINE: [string, string, string] = ["_,_", "4,5", "_,_"], froschB = froschBrett({ ziffern: [1, 2, 6, 7, 8], steine: STEINE }), kreuzB = gleichBrett({ zahlen: ["0,7", "0,9", "1,1", "1,2", "1,4"], form: "kreuz", beste: 3.2 });
const { diagonalen, ...vollB } = gleichBrett({ zahlen: ["0,2", "0,3", "0,4", "0,5", "0,6", "0,7", "0,8", "0,9", "1"], form: "voll" });
const diebeB = diebeBrett({ start: 68, diebe: [["b", 3], ["b", 4], ["s", 6], ["s", 8]], beste: 27 }), maschineB = maschinenBrett({ stellen: 3, maschine: { rechne: "spanne", dazu: 21 } });
const teichB = teichBrett({ tage: 7, ziel: 36, art: "vorrat", blaetter: 4 }), wuerfelB = wuerfelBrett({ kleine: 87, anzahl: 9, groesste: 4, hoechstens: true });
const folgenB = folgenBrett({ spaet: 66, stelle: 8 }), automatB = automatBrett({ gruppe: "1", von: "0,5", bis: "1" }, { nenner: 50 });
/** je Brett: Rahmen, eine richtige Lösung, ein Versuch und die erwartete Antwort darauf */
const BRETTER: Record<string, [Pick<KnobelRaetsel, "brett" | "regeln" | "anzeige" | "regelzeile" | "verlauf">, Stand, Stand, "falsch" | "mehr", RegExp]> = {
  ziffern: [ziffernB, legung(ziffernB.brett, [3, 1, 2, 5]), legung(ziffernB.brett, [5, 1, 2, 3]), "mehr", /^Dein Unterschied ist 28\. Es geht noch kleiner\.$/],
  tueten: [tuetenB, legung(tuetenB.brett, [2, null, null, null, 6, 18, null, null, 15, 19, null, null]), legung(tuetenB.brett, [2, 6, null, null, 15, null, null, null, 18, 19, null, null]), "falsch", /Du bezahlst 70 €\. Es geht auch für 50 €\./],
  zweiMauern: [zweiB, legung(zweiB.brett, [1, 3, 8, 2, 4, 5]), legung(zweiB.brett, [1, 2, 3, 4, 5, 8]), "falsch", /8.*22|22.*8/],
  mauer: [mauerB, legung(mauerB.brett, [1, 2, 4, 8]), legung(mauerB.brett, [1, 2, 3, 8]), "falsch", /./],
  zeichen: [zeichenB, zeichenLegung(zeichenB.brett, "123+4+5-67"), zeichenLegung(zeichenB.brett, "123+4-5+67"), "falsch", /189.*124 zu viel/],
  ecken: [eckenB, legung(eckenB.brett, [6, 3, 2, 1, 5, 4]), legung(eckenB.brett, [6, 5, 4, 3, 2, 1]), "falsch", /1[3-5]/],
  abreiss: [abreissB, legung(abreissB.brett, [..."3876"]), legung(abreissB.brett, [..."3678"]), "falsch", /./],
  sieb: [siebB, legung(siebB.brett, ["durch 9 teilbar", "zwei gleiche Ziffern"]), legung(siebB.brett, ["durch 9 teilbar", "Quersumme 7"]), "falsch", /Keine Zahl passt/],
  wegnehmen: [wegB, legung(wegB.brett, AUSSAGEN.map((a) => (/durch [456] /.test(a) ? a : null))), legung(wegB.brett, AUSSAGEN), "falsch", /./],
  reihenfolge: [reiheB, legung(reiheB.brett, REIHE), legung(reiheB.brett, [...REIHE].reverse()), "falsch", /./],
  frosch: [froschB, froschLegung(froschB.brett, STEINE, ["1,2", "4,5", "7,8"]), froschLegung(froschB.brett, STEINE, ["1,2", "4,5", "8,7"]), "falsch", /3,3.*4,2/],
  kreuz: [kreuzB, legung(kreuzB.brett, ["0,7", "0,9", "1,1", "1,2", "1,4"]), legung(kreuzB.brett, ["0,7", "0,9", "1,2", "1,1", "1,4"]), "falsch", /./],
  voll: [vollB, legung(vollB.brett, ["0,2", "0,6", "1", "0,7", "0,8", "0,3", "0,9", "0,4", "0,5"]), legung(vollB.brett, ["0,2", "0,3", "0,4", "0,5", "0,6", "0,7", "0,8", "0,9", "1"]), "falsch", /./],
  diebe: [diebeB, diebeLegung(diebeB.brett, [["s", 6], ["s", 8], ["b", 3], ["b", 4]]), diebeLegung(diebeB.brett, [["b", 3], ["b", 4], ["s", 6], ["s", 8]]), "falsch", /Ein Drittel von 68 geht nicht auf\./],
  maschine: [maschineB, einstellung(516), einstellung("012"), "falsch", /Aus 012 macht die Maschine 219/],
  teich: [teichB, einstellung(0, 1, 0, 0, 0, 1, 2), einstellung(0, 0, 0, 0, 0, 0, 4), "falsch", /./],
  wuerfel: [wuerfelB, einstellung(1, 4, 2, 0), einstellung(23, 0, 0, 1), "falsch", /./],
  folge: [folgenB, einstellung(5, 2), einstellung(33, 33), "mehr", /./],
  automat: [automatB, einstellung(11, 18), einstellung(1, 2), "falsch", /./],
};

test("Fertige Bretter: jedes ergibt eine Aufgabe ohne Mängel, die das Speichern übersteht", () => {
  for (const [name, [rahmen, loesung, versuch, status, satz]] of Object.entries(BRETTER)) {
    const aufgabe = knobelAufgabe({ ...rahmen, frage: "Finde eine Lösung.", loesung, tipps: TIPPS, weg: WEG }), wieder = JSON.parse(JSON.stringify(aufgabe)) as typeof aufgabe;
    assert.deepEqual(wieder, aufgabe, name); assert.deepEqual(knobelMaengel(wieder), [], name);
    const r = raetselVon(wieder)!, b = pruefeVersuch(r, versuch);
    assert.equal(pruefeVersuch(r, loesung).status, "ok", name); assert.equal(b.status, status, `${name}: ${b.meldung}`); assert.match(b.meldung ?? "", satz, name);
    assert.notEqual(pruefeVersuch(r, leererStand(r.brett)).status, "ok", name);
    const text = [b.meldung, brettText(r.brett), standText(r.brett, versuch), messText(r, versuch), r.regelzeile ?? ""].join(" "); assert.ok(!/[—–]|undefined|NaN/.test(text), `${name}: ${text}`);
    const nah = fastRichtig(r, () => 0); assert.ok(nah && pruefeVersuch(r, nah).status !== "ok", `${name}: fast richtig`);
    if ("schmal" in r.brett && r.brett.schmal) assert.equal(r.brett.schmal.teile.filter((t) => t.k === "platz").length, plaetzeVon(r.brett).length, `${name}: gleiche Plätze auf dem Handy`);
  }
});

test("Genau rechnen: Kommazahlen ohne Rundungsfehler, Brüche als Kommazahl", () => {
  assert.equal(zeigZahl(0.1 + 0.2), "0,3"); assert.equal(genau(0.7 + 1.1 + 1.4), 3.2);
  const text = (z: number, n: number) => dezimalText(dezimalzahl(z, n)!);
  assert.equal(text(3, 4), "0,75"); assert.match(text(1, 3), /^0,333+…$/); assert.match(text(47, 99), /^0,4747/); assert.equal(dezimalzahl(1, 6)!.vor + "|" + dezimalzahl(1, 6)!.periode, "1|6"); assert.equal(dezimalzahl(1, 0), null);
  assert.ok(liegtZwischen(1, 7, "0,1", "0,2")); assert.ok(!liegtZwischen(1, 5, "0,1", "0,2"), "die Grenze selbst zählt nicht");
  assert.deepEqual([maschine({ rechne: "spanne", dazu: 0 }, "495").ergebnis, maschine({ rechne: "ziffernsumme", mal: 3 }, "27").ergebnis], ["495", "27"]);
  assert.deepEqual(seerosen(2, [0, 1, 0, 1, 1]), [0, 1, 2, 5, 11]); assert.deepEqual(summenfolge(9, 2, { stellen: 5 }), [9, 2, 11, 13, 24]);
  assert.deepEqual(korbKette(68, [dieb("s", 6), dieb("s", 8), dieb("b", 3), dieb("b", 4)]).mengen, [68, 62, 54, 36, 27]);
});

test("Würfel falten: in jedem der elf Netze liegen drei Paare gegenüber, an acht Ecken treffen sich drei Flächen", () => {
  assert.equal(WUERFELNETZE.length, 11);
  for (const netz of WUERFELNETZE) {
    const g = gegenueber(netz), ecken = wuerfelEcken(netz); assert.equal(ecken.length, 8);
    g.forEach((j, i) => { assert.equal(g[j], i); assert.notEqual(j, i); });
    for (const e of ecken) assert.ok(!e.some((i) => e.includes(g[i])), "Gegenüber trifft sich nie");
  }
  assert.equal(falte([[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]), null, "das ist kein Netz");
});

test("Es geht noch mehr: eigene Antwort, kein Fehlversuch; erst muss alles andere stimmen", () => {
  const gleich = legung(kreuzB.brett, ["1,4", "1,1", "0,7", "0,9", "1,2"]), b = pruefeVersuch(kreuzB, gleich);
  assert.equal(b.status, "falsch"); // 1,4 + 0,7 + 1,2 ist nicht 1,1 + 0,7 + 0,9
  const klein = legung(kreuzB.brett, ["0,9", "1,1", "0,7", "1,2", "1,4"]); assert.deepEqual([pruefeVersuch(kreuzB, klein).status, pruefeVersuch(kreuzB, klein).meldung], ["mehr", "Beide Reihen ergeben 3. Es geht noch mehr."]);
  const spaeter = pruefeVersuch(folgenB, einstellung(33, 33)); assert.equal(spaeter.status, "mehr"); assert.equal(pruefeVersuch(folgenB, einstellung(33, 34)).status, "falsch");
});

test("Bestwert: der beste gültige Versuch bleibt stehen, Unvollständiges zählt nicht", () => {
  const stand = (z: string) => legung(ziffernB.brett, [...z]), zeige = (s: Stand, bisher: (number | null)[]) => bestwerte(ziffernB, s, bisher);
  let b = zeige(leererStand(ziffernB.brett), [null]); assert.deepEqual(b, [null]);
  b = zeige(stand("5123"), b); assert.deepEqual(b, [28]); b = zeige(stand("3125"), b); assert.deepEqual(b, [6]); b = zeige(stand("5123"), b); assert.deepEqual(b, [6]);
});

test("Feste Karten bleiben liegen, Leeren führt zum Anfang, Karten lassen sich wegnehmen und zurücklegen", () => {
  const brett = mauerB.brett, start = leererStand(brett) as StandVon<KartenBrett>; assert.equal(start.plaetze[0], 0); assert.ok(istGesperrt(brett, 0));
  assert.deepEqual(nimmKarte(start, 0, brett), start); assert.deepEqual(legeKarte(brett, start, 3, 0), start); assert.deepEqual(tausche(brett, start, 0, 1), start);
  assert.ok(!standPasst(brett, { art: "karten", plaetze: [null, null, null, null] }), "ohne die feste Karte ist es kein Stand dieses Bretts");
  const alle = leererStand(wegB.brett) as StandVon<KartenBrett>; assert.ok(alle.plaetze.every((k, i) => k === i));
  const ohne = schalteKarte(wegB.brett, alle, 2); assert.equal(ohne.plaetze[2], null); assert.deepEqual(schalteKarte(wegB.brett, ohne, 2), alle);
});

test("Zahlen einstellen: Grenzen, gemeinsamer Vorrat, minus eins, Nullen vorn", () => {
  const brett = teichB.brett, null0 = leererStand(brett) as StandVon<ZahlenBrett>; assert.ok(null0.texte.every((t) => t === "0"));
  const vier = stelleZahl(brett, null0, 6, 4); assert.equal(vier.texte[6], "4"); assert.ok(!kannStellen(brett, vier, 0, 1), "der Vorrat ist leer"); assert.deepEqual(stelleZahl(brett, vier, 0, 1), vier);
  assert.ok(!kannStellen(brett, null0, 0, -1)); assert.equal(pruefeVersuch(teichB, null0).status, "offen");
  const schneiden = teichBrett({ tage: 5, ziel: 42, faktor: 3, art: "schneiden" }), leer = leererStand(schneiden.brett) as StandVon<ZahlenBrett>, ab = stelleZahl(schneiden.brett, stelleZahl(schneiden.brett, leer, 0, 1), 1, -1);
  assert.ok(!kannStellen(schneiden.brett, leer, 1, -1), "wo nichts wächst, gibt es nichts abzuschneiden"); assert.deepEqual(ab.texte, ["1", "-1", "0", "0", "0"]); assert.equal(feldZahl("-1"), -1);
  assert.deepEqual(stelleZahl(schneiden.brett, stelleZahl(schneiden.brett, leer, 0, 1), 0, 0).texte[1], "0"); assert.ok(istStand(ab)); assert.ok(standPasst(schneiden.brett, ab));
  assert.equal(pruefeVersuch(schneiden, einstellung(1, -1, -1, -1, 0)).status, "ok");
  assert.equal(pruefeVersuch(maschineB, einstellung("51")).status, "offen", "drei Ziffern verlangt"); assert.ok(standPasst(maschineB.brett, einstellung("012"))); assert.equal(pruefeVersuch(automatB, einstellung(11, 90)).status === "ok", false);
});

test("Zettel, Überraschung und Tipp richten sich nach dem eigenen Versuch", () => {
  assert.equal(zettelZeile(maschineB, einstellung(123)), "123 → 219"); assert.equal(zettelZeile(maschineB, einstellung("12")), null); assert.match(zettelZeile(automatB, einstellung(3, 4))!, /3\/4 = 0,75/); assert.equal(zettelZeile(teichB, einstellung(0, 0, 0, 0, 0, 0, 4)), null);
  const ueberraschungen = [{ text: "Beide Diagonalen stimmen auch.", wenn: diagonalen.map((wert) => ({ r: "soll", wert, ziel: 1.8 })) }, { text: "Deine Diagonalen ergeben {1} und {2}.", werte: diagonalen }];
  const satz = (...l: string[]) => ueberraschungVon({ brett: vollB.brett, ueberraschungen }, legung(vollB.brett, l));
  assert.equal(satz("0,3", "0,8", "0,7", "1", "0,6", "0,2", "0,5", "0,4", "0,9"), "Beide Diagonalen stimmen auch."); assert.equal(satz("0,2", "0,6", "1", "0,7", "0,8", "0,3", "0,9", "0,4", "0,5"), "Deine Diagonalen ergeben 1,5 und 2,7.");
  assert.equal(pruefeVersuch(vollB, legung(vollB.brett, ["0,2", "0,3", "0,4", "0,5", "0,6", "0,7", "0,8", "0,9", "1"])).meldung, "Die Zeilen ergeben 0,9; 1,8 und 2,7.", "Kommazahlen trennt ein Strichpunkt");
  const tippJeLoesung = [["1,2", "7,8"], ["1,8", "7,2"]].map(([a, b]) => ({ loesung: froschLegung(froschB.brett, STEINE, [a, "4,5", b]), tipp: a }));
  const nah = (...p: (number | null)[]) => naechsteLoesung({ tippJeLoesung }, legung(froschB.brett, p)); assert.equal(nah(1, 8, null, null), 1); assert.equal(nah(1, 2, null, null), 0); assert.equal(nah(null, null, null, null), 0); assert.equal(naechsteLoesung({}, leererStand(froschB.brett)), -1);
});
