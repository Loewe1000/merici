// Prüfung der Sprach-Aufgaben: Wortfeld (W), Reihenfolge (R), Sortierkörbe (Z) und Fingerabdruck – npx tsx --test server/tests/wortfeld.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { AufgabeW, Sprache } from "../../src/content/sprache/aufgaben.ts";
import { drei, koerbe, reihe, satzText, schritt, wort, zuordnen, type Kopf } from "../../src/content/sprache/bau.ts";
import { spracheInhaltOf, spracheKeyOf } from "../../src/content/sprache/defs.ts";
import { falscheAntwort } from "../../src/content/sprache/antworten.ts";
import { loesungText } from "../../src/content/sprache/zusammenfassung.ts";
import { checkStep } from "../../src/content/check.ts";
import { alsLuecken } from "../../src/content/sprache/luecken.ts";
import { pruefeR, pruefeW, pruefeZ } from "../../src/content/sprache/pruefen.ts";
import { zufall } from "../../src/content/sprache/zufall.ts";
import { taskKey } from "../../src/content/registry.ts";

const kopf: Kopf = {
  id: "pruef", seed: 1, station: "Prüfkapitel", kompetenz: "pruef-1", titel: "Prüfung", auftrag: "Löse die Aufgabe.",
  tipps: drei("Lies genau.", "Denk an die Regel.", "Prüfe Wort für Wort."), erklaerung: "So geht es.",
};
const feld = (sprache: Sprache, loesungen: string[], extra: Parameters<typeof wort>[3] = {}): AufgabeW => wort(kopf, sprache, loesungen, extra);
const code = (a: AufgabeW, text: string) => {
  const p = pruefeW(a, text);
  return p.richtig ? "richtig" : p.fehlercode;
};
const fingerabdruck = (a: Parameters<typeof spracheKeyOf>[0]) => taskKey({ kind: "sprache", data: a as unknown }, { keyOf: () => spracheKeyOf(a) });

test("pruefeW: Apostroph-Formen, Leerzeichen und Satzzeichen am Rand zählen nicht", () => {
  const a = feld("fr", ["l'école"]);
  for (const text of ["l'école", "l’école", "l‘école", "l´école", "l`école", "l ’ école", "  l'école . ", "«l'école»", "l'e\u0301cole"]) {
    assert.equal(code(a, text), "richtig", text);
  }
});

test("pruefeW: leere Eingabe ist kein Versuch", () => {
  for (const text of ["", "   ", "?!"]) assert.equal(code(feld("en", ["dog"]), text), "leer", text);
  assert.equal(pruefeW(feld("en", ["dog"]), undefined).fehlercode, "leer");
});

test("pruefeW: Akzente fehlen oder sind falsch; in Latein und mit ohneAkzente zählen sie nicht", () => {
  const a = feld("fr", ["élève"]);
  assert.equal(code(a, "élève"), "richtig");
  assert.equal(code(a, "eleve"), "akzent-fehlt");
  assert.equal(code(a, "éléve"), "akzent-falsch");
  assert.equal(code(feld("es", ["niño"]), "nino"), "akzent-fehlt");
  assert.equal(code(feld("de", ["Bär"]), "Bar"), "akzent-fehlt");
  assert.equal(code(feld("la", ["amāre"]), "amare"), "richtig");
  assert.equal(code(feld("fr", ["élève"], { ohneAkzente: true }), "eleve"), "richtig");
});

test("pruefeW: Groß- und Kleinschreibung zählt im Deutschen oder mit gross", () => {
  assert.equal(code(feld("de", ["Haus"]), "haus"), "gross-klein");
  assert.equal(code(feld("en", ["dog"]), "Dog"), "richtig");
  assert.equal(code(feld("en", ["Monday"], { gross: true }), "monday"), "gross-klein");
  assert.equal(code(feld("de", ["laufen"], { gross: false }), "Laufen"), "richtig");
});

test("pruefeW: Tippfehler nur bei längeren Wörtern, gezielte Rückmeldung zuerst", () => {
  const a = feld("en", ["house"]);
  for (const text of ["housse", "hoise", "huose"]) assert.equal(code(a, text), "schreibfehler", text);
  assert.equal(code(a, "hous"), "endung");
  assert.equal(code(a, "tree"), "antwort-falsch");
  assert.equal(code(feld("en", ["cat"]), "cut"), "antwort-falsch");
  const gezielt = feld("en", ["goes"], { falsch: [{ eingabe: "goed", fehlercode: "form-falsch", hinweis: "Schau auf die dritte Person." }] });
  assert.equal(code(gezielt, "Goed."), "form-falsch");
  assert.equal(pruefeW(gezielt, "goed").hinweis, "Schau auf die dritte Person.");
  assert.equal(code(feld("en", ["colour", "color"]), "color"), "richtig", "jede genannte Schreibweise gilt");
});

test("pruefeW: eine falsche Form oder ein falscher Artikel ist nie „fast richtig“", () => {
  const formen: [Sprache, string, string][] = [
    ["fr", "parle", "parles"], ["fr", "parlons", "parlon"], ["es", "hablo", "habla"], ["es", "hablas", "habla"], ["la", "amas", "amat"],
    ["la", "amat", "amant"], ["la", "amicus", "amicum"], ["la", "rosae", "rosam"], ["de", "spielt", "spielst"], ["de", "Kinder", "Kindern"],
    ["en", "play", "plays"], ["fr", "petite", "petit"], ["la", "amas", "amo"], ["la", "amo", "amas"], ["fr", "des gommes", "des pommes"],
    ["fr", "le sœur", "la sœur"], ["es", "las libros", "los libros"], ["fr", "des chien", "les chiens"],
  ];
  for (const [sprache, soll, ist] of formen) {
    const p = pruefeW(feld(sprache, [soll]), ist);
    assert.ok(p.fehlercode === "endung" || p.fehlercode === "antwort-falsch", `${soll}/${ist}: ${p.fehlercode}`);
    assert.doesNotMatch(p.hinweis!, /Fast richtig/, `${soll}/${ist}`);
  }
  assert.equal(code(feld("fr", ["l'école"]), "l'écoel"), "schreibfehler");
  assert.equal(code(feld("fr", ["les maisons"]), "les masions"), "schreibfehler");
});

test("pruefeW: Umschreibungen von Sonderzeichen bekommen einen eigenen Hinweis", () => {
  const faelle: [Sprache, string, string, RegExp][] = [
    ["fr", "sœur", "soeur", /Taste œ/], ["fr", "la sœur", "la soeur", /Taste œ/], ["fr", "œuf", "oeuf", /Taste œ/], ["la", "rosae", "rosæ", /einzeln/],
    ["de", "Äpfel", "Aepfel", /Taste ä/], ["de", "Häuser", "Haeuser", /Taste ä/], ["de", "Bär", "Baer", /Taste ä/], ["de", "Füße", "Fuesse", /Tasten ü, ß/],
    ["de", "Straße", "Strasse", /ß oder ss/], ["de", "Fuß", "Fuss", /ß oder ss/], ["de", "Kuss", "Kuß", /ß oder ss/],
  ];
  for (const [sprache, soll, ist, hinweis] of faelle) {
    const p = pruefeW(feld(sprache, [soll]), ist);
    assert.equal(p.fehlercode, "sonderzeichen", `${soll}/${ist}`);
    assert.match(p.hinweis!, hinweis, `${soll}/${ist}`);
  }
});

test("pruefeR: richtig, erster falscher Platz, unvollständig, gleiche Wörter, typische Reihenfolge", () => {
  const satz = ["I", "often", "play", "football"];
  const a = reihe(zufall(3), kopf, satz, { falsch: [{ reihe: ["I", "play", "often", "football"], fehlercode: "stellung-falsch", hinweis: "Wo steht das Häufigkeitswort?" }] });
  const lege = (woerter: string[]) => woerter.map((w) => a.teile.indexOf(w));
  assert.equal(pruefeR(a, lege(satz)).richtig, true);
  assert.equal(pruefeR(a, undefined).fehlercode, "leer");
  assert.equal(pruefeR(a, lege(satz).slice(0, 2)).fehlercode, "unvollstaendig");
  const falsch = pruefeR(a, lege(["I", "often", "football", "play"]));
  assert.deepEqual([falsch.fehlercode, falsch.stelle], ["reihenfolge-falsch", 2]);
  assert.equal(pruefeR(a, lege(["I", "play", "often", "football"])).fehlercode, "stellung-falsch");
  const doppelt = { ...a, teile: ["the", "dog", "the"], loesung: [0, 1, 2], falsch: undefined };
  assert.equal(pruefeR(doppelt, [2, 1, 0]).richtig, true, "gleiche Wörter sind austauschbar");
});

test("R: die gezielte Meldung steht nur bei ihrer Reihenfolge, nicht in den Platz-Hinweisen", () => {
  const meldung = "Das Verb steht an zweiter Stelle.";
  const a = reihe(zufall(3), kopf, ["Er", "trinkt", "Wasser"], { falsch: [{ reihe: ["trinkt", "Er", "Wasser"], fehlercode: "verb-stellung", hinweis: meldung }] });
  const inhalt = alsLuecken(a).steps[0]!.content.find((c) => c.t === "sort") as { mistakes: { message: string }[]; placeHints: { message: string }[] };
  assert.equal(inhalt.mistakes[0]!.message, meldung);
  assert.ok(inhalt.placeHints.every((h) => h.message !== meldung));
});

const sortieren = () => koerbe(
  zufall(5), kopf, ["Nomen", "Verb", "Adjektiv"],
  [{ text: "Haus", korb: "Nomen" }, { text: "Baum", korb: "Nomen" }, { text: "laufen", korb: "Verb" }],
  {
    hinweiseKorb: { Verb: "Verben sagen, was jemand tut." },
    falsch: [{ text: "Haus", korb: "Adjektiv", fehlercode: "nomen-als-adjektiv", hinweis: "Kann man einen Artikel davor setzen?" }],
  },
);

test("Körbe: mehrere Kärtchen je Korb, ein Korb darf leer bleiben", () => {
  const a = sortieren();
  assert.equal(pruefeZ(a, a.loesung).richtig, true);
  assert.equal(pruefeZ(a, {}).fehlercode, "leer");
  assert.equal(pruefeZ(a, Object.fromEntries(Object.entries(a.loesung).slice(0, 1))).fehlercode, "unvollstaendig");
});

test("Körbe: Stand je Kärtchen, gezielter Hinweis und Hinweis des Korbs", () => {
  const a = sortieren();
  const karte = (t: string) => a.links.find((k) => k.text === t)!.id;
  const korb = (t: string) => a.rechts.find((k) => k.text === t)!.id;
  const eins = pruefeZ(a, { ...a.loesung, [karte("Haus")]: korb("Adjektiv") });
  assert.deepEqual([eins.richtig, eins.fehlercode, eins.hinweis], [false, "nomen-als-adjektiv", "Kann man einen Artikel davor setzen?"]);
  assert.equal(eins.paare!.filter((p) => !p.richtig).length, 1);
  const zwei = pruefeZ(a, { ...a.loesung, [karte("Haus")]: korb("Verb"), [karte("Baum")]: korb("Verb") });
  assert.equal(zwei.fehlercodes!.length, 2);
  assert.match(zwei.hinweis!, /^2 von 3 Kärtchen liegen nicht richtig\. Verben sagen/);
});

test("Fingerabdruck: Textänderungen ändern nichts, eine andere Lösung schon", () => {
  const w = feld("en", ["dog"], { reiz: { art: "text", text: "Hund" } });
  const neu: AufgabeW = { ...w, auftrag: "Übersetze.", titel: "Anders", tipps: drei("a", "b", "c"), erklaerung: "Anders.", hinweis: "Noch einmal.", vor: "the", falsch: [{ eingabe: "doc", fehlercode: "x", hinweis: "y" }] };
  assert.equal(fingerabdruck(neu), fingerabdruck(w));
  assert.notEqual(fingerabdruck({ ...w, loesungen: ["hound"] }), fingerabdruck(w));
  assert.notEqual(fingerabdruck({ ...w, reiz: { art: "text", text: "Katze" } }), fingerabdruck(w));

  const k = sortieren();
  assert.equal(fingerabdruck({ ...k, hinweiseRechts: undefined, falsch: undefined, auftrag: "Anders." }), fingerabdruck(k));
  const erste = k.links[0]!.id;
  const andererKorb = k.rechts.find((r) => r.id !== k.loesung[erste])!.id;
  assert.notEqual(fingerabdruck({ ...k, loesung: { ...k.loesung, [erste]: andererKorb } }), fingerabdruck(k));

  const r = reihe(zufall(3), kopf, ["I", "like", "tea"]);
  assert.equal(fingerabdruck({ ...r, richtung: "links → rechts", hinweis: "Anders." }), fingerabdruck(r));
  assert.notEqual(fingerabdruck({ ...r, loesung: [...r.loesung].reverse() }), fingerabdruck(r));
});

// ---------------------------------------------------------------- wahlfreie Felder: auchRichtig, reiz (Z), hinweise, Kettenschritt

const zeit = () => reihe(zufall(3), kopf, ["Yesterday", "I", "played"], {
  auchRichtig: [["I", "played", "Yesterday"]],
  falsch: [{ reihe: ["played", "I", "Yesterday"], fehlercode: "verb-vorn", hinweis: "Womit beginnt ein Aussagesatz?" }],
});

test("R auchRichtig: gilt in pruefeR und im gemeinsamen Player, sonst gezielte oder passende Rückmeldung", () => {
  const a = zeit();
  const lege = (...w: string[]) => w.map((t) => a.teile.indexOf(t));
  const step = alsLuecken(a).steps[0]!;
  const player = (order: number[]) => checkStep(step, [{ kind: "sort", order }])[0]!;
  for (const gut of [lege("Yesterday", "I", "played"), lege("I", "played", "Yesterday")]) {
    assert.equal(pruefeR(a, gut).richtig, true);
    assert.equal(player(gut).status, "ok");
  }
  assert.ok(![...a.teile].join().startsWith("I,played,Yesterday"), "die Mischung ist keine der Lösungen");
  const gezielt = lege("played", "I", "Yesterday");
  assert.equal((player(gezielt) as unknown as { message: string }).message, "Womit beginnt ein Aussagesatz?");
  // folgt der zweiten Lösung bis zum 1. Kärtchen: der Hinweis nennt nicht das 1. Kärtchen als falsch
  const spaet = lege("I", "Yesterday", "played");
  assert.equal(pruefeR(a, spaet).stelle, 1);
  assert.match((player(spaet) as unknown as { message: string }).message, /^Bis zum 1\. Kärtchen/);
  assert.equal(pruefeR(a, falscheAntwort(a, 0).reihe).richtig, false);
  assert.equal(loesungText(a), "Yesterday I played oder I played Yesterday");
});

test("R auchRichtig: Fingerabdruck nur mit gesetztem Feld, Wiederholungssperre unabhängig von der Mischung", () => {
  const ohne = reihe(zufall(3), kopf, ["I", "like", "tea"]);
  assert.equal("auchRichtig" in ohne, false);
  assert.notEqual(fingerabdruck({ ...ohne, auchRichtig: [[...ohne.loesung].reverse()] }), fingerabdruck(ohne));
  const a = reihe(zufall(1), kopf, ["a", "b", "c", "d"], { auchRichtig: [["b", "a", "c", "d"]] });
  const b = reihe(zufall(2), kopf, ["a", "b", "c", "d"], { auchRichtig: [["b", "a", "c", "d"]] });
  assert.deepEqual(spracheInhaltOf(a), spracheInhaltOf(b));
});

test("satzText: Apostroph und Satzzeichen ohne Leerzeichen, französisch schmal vor ? und !", () => {
  assert.equal(satzText(["Je", "n’", "aime", "pas", "l’", "école", "."], "fr"), "Je n’aime pas l’école.");
  assert.equal(satzText(["Tu", "as", "d'", "amis", "?"], "fr"), "Tu as d'amis\u202F?");
  assert.equal(satzText(["Is", "it", "the", "dogs’", "bone", "?"], "en"), "Is it the dogs’ bone?");
  assert.equal(satzText(["¿", "Qué", "tal", "?"], "es"), "¿Qué tal?");
});

test("Z: reiz sichtbar und im Fingerabdruck, hinweise je Kartentext", () => {
  const paare = [{ links: "a", rechts: "1" }, { links: "b", rechts: "2" }, { links: "c", rechts: "3" }];
  const ohne = zuordnen(zufall(1), kopf, paare);
  const mit = zuordnen(zufall(1), kopf, paare, { reiz: { art: "text", text: "Der **Hund** bellt." }, hinweise: { a: "Lies die erste Karte." } });
  assert.notEqual(fingerabdruck(mit), fingerabdruck(ohne));
  assert.equal(fingerabdruck({ ...mit, reiz: undefined, hinweise: undefined }), fingerabdruck(ohne));
  assert.deepEqual(alsLuecken(mit).steps[0]!.content.map((c) => c.t), ["text", "match"]);
  assert.deepEqual(mit.hinweise, { a1: "Lies die erste Karte." });
  assert.throws(() => zuordnen(zufall(1), kopf, paare, { hinweise: { x: "y" } }), /unbekannte Karte/);
  const k = koerbe(zufall(5), kopf, ["N", "V"], [{ text: "Haus", korb: "N" }, { text: "gehen", korb: "V" }], { reiz: { art: "text", text: "Satz." }, hinweise: { Haus: "Frag nach dem Artikel." } });
  assert.equal(k.hinweise![k.links.find((x) => x.text === "Haus")!.id], "Frag nach dem Artikel.");
  assert.equal(k.reiz!.text, "Satz.");
});

test("schritt: Aufgabe als Kettenschritt ohne die Angaben der Kette", () => {
  const s = schritt(wort(kopf, "en", ["dog"]), { titel: "Wort" });
  assert.equal(s.titel, "Wort");
  for (const feldName of ["id", "seed", "station", "kompetenz"]) assert.equal(feldName in s, false, feldName);
});
