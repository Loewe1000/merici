// Gerüst für neue Knobelbretter: Anmeldung eigener Arten, Formen und Bilder, genaue Brüche, Komma- und Bruchfelder, Ebene, Werte erst nach „Prüfen“
import assert from "node:assert/strict";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  bruch, bruchKarte, bruchLesen, bruchrechnen, bruchText, brettText, einrasten, feldBruch, feldZahl, istStand, kartenBrett, knobelArt, knobelAufgabe, knobelForm, knobelMaengel, knobelRegel, knobelZahlenBild,
  kommaText, leererStand, legung, messText, messwerte, naechsterWert, pruefeVersuch, raetselVon, rechneGenau, schrittZu, standPasst, standText, stelleZahl, stellText, termKarte, tippe, wasFehlt, zeichenflaeche,
  type Brett, type FaerbenBrett, type KnobelRaetsel, type Punkt, type RegelAngabe, type Stand, type ZahlenBrett, type ZahlFeld,
} from "../content/knobel";
import { angemeldet } from "../content/knobel/arten";
import { ansichtsNamen, bildHoehe, eigeneAnsicht, handyHoehe, ladeAnsichten } from "../ui/knobel/ansichten";
import * as ansichten from "../ui/knobel/ansichten";
import { satzGesprochen, SvgTerm, termGroesse, termTex, gesprochen } from "../ui/knobel/Gesetzt";
import { KnobelBrett } from "../ui/knobel/KnobelBrett";
import { mindestMasse } from "../ui/knobel/masse";
import { teil, useAblauf } from "../ui/knobel/lage";

// tsx übersetzt JSX hier ohne die Einstellung der App (klassisch), deshalb braucht die Oberfläche React als globalen Namen
(globalThis as { React?: typeof React }).React = React;
const { createElement } = React;

const zahlen = (...texte: string[]): Stand => ({ art: "zahlen", texte });
const feld = (mehr: Partial<ZahlFeld>): ZahlenBrett => ({ art: "zahlen", felder: [{ name: "a", ...mehr }] });
const tipps = (brett: ZahlenBrett, tasten: string) => [...tasten].reduce((s, t) => tippe(brett, s, 0, t === "±" ? "vz" : t), leererStand(brett)).texte[0];
const befund = (brett: Brett, stand: Stand, ...regeln: RegelAngabe[]) => pruefeVersuch({ brett, regeln }, stand);

// Eine neue Brettart und eine neue Form, wie sie sich in eigenen Dateien anmelden. Nur zur Laufzeit: die Typen der App bleiben unberührt.
type Schloss = { art: "test-schloss"; knoepfe: number };
type SchlossStand = { art: "test-schloss"; an: number[] };
const SCHLOSS = { art: "test-schloss", knoepfe: 4 } as unknown as Brett;
const an = (...liste: unknown[]) => ({ art: "test-schloss", an: liste }) as unknown as Stand;
knobelArt("test-schloss" as never, {
  leer: () => ({ art: "test-schloss", an: [] }),
  istStand: (w: Record<string, unknown>) => Array.isArray(w.an) && w.an.length <= 20 && w.an.every((x) => typeof x === "number"),
  passt: (b: Schloss, s: SchlossStand) => s.an.every((x) => x < b.knoepfe),
  fehlt: (_: Schloss, s: SchlossStand) => (s.an.length ? null : "Drücke zuerst einen Knopf."),
  brettText: (b: Schloss) => `Schloss mit ${b.knoepfe} Knöpfen.`,
  standText: (_: Schloss, s: SchlossStand) => `Knöpfe ${s.an.join(", ")}`,
  nachbarn: (_: Schloss, l: SchlossStand) => [{ ...l, an: l.an.slice(1) }],
  teile: (s: SchlossStand) => s.an,
  versuch: (_: Schloss, s: SchlossStand) => ({ zahl: () => s.an.reduce((a, b) => a + b, 0) }),
} as never);
knobelRegel("test-schloss.summe", (v, d) => (v.zahl(0) === d.ziel ? null : `Die Summe ist ${v.zahl(0)}.`));
knobelForm("faerben", "test-ring" as never, { brettText: (b: FaerbenBrett) => `Ring aus ${b.spalten} Stücken.`, fehlt: (_: FaerbenBrett, s: { farben: number[] }) => (s.farben.some(Boolean) ? undefined : "Färbe zuerst ein Stück.") } as never);
knobelZahlenBild("test-bild" as never, () => "Darüber ein Bild.");
ansichten.brettAnsicht("test-schloss" as never, async () => ({ default: function Ansicht() { const t = useAblauf(); return createElement("p", null, `Schloss ${t}`); } }), { handy: 300 });
ansichten.zahlenBildAnsicht("test-bild" as never, async () => ({ default: () => createElement("i", null, "Bild da") }), { handy: 120 });

test("Neue Brettart: alle Fragen gehen an die Anmeldung, der Weg durch JSON ändert nichts", () => {
  assert.throws(() => knobelArt("test-schloss" as never, {} as never), /doppelt/);
  assert.deepEqual(leererStand(SCHLOSS), an());
  assert.equal(wasFehlt(SCHLOSS, an()), "Drücke zuerst einen Knopf.");
  assert.equal(wasFehlt(SCHLOSS, an(1)), null);
  assert.ok(istStand(JSON.parse(JSON.stringify(an(1, 2)))));
  for (const falsch of [an("x"), an(...Array(30).fill(1)), { art: "test-schloss" }, { art: "gibt-es-nicht", an: [] }]) assert.equal(istStand(falsch), false);
  assert.equal(standPasst(SCHLOSS, an(3)), true); assert.equal(standPasst(SCHLOSS, an(4)), false); assert.equal(standPasst(SCHLOSS, zahlen("1")), false);
  assert.match(brettText(SCHLOSS), /4 Knöpfen/); assert.equal(standText(SCHLOSS, an(1, 2)), "Knöpfe 1, 2");
  assert.equal(befund(SCHLOSS, an(1, 2), { r: "test-schloss.summe", ziel: 3 }).status, "ok");
  assert.equal(befund(SCHLOSS, an(1), { r: "test-schloss.summe", ziel: 3 }).meldung, "Die Summe ist 1.");
  const aufgabe = JSON.parse(JSON.stringify(knobelAufgabe({ frage: "Öffne das Schloss.", brett: SCHLOSS, regeln: [{ r: "test-schloss.summe", ziel: 3 }], loesung: an(1, 2), formeln: true, ablauf: { dauer: 2 }, tipps: ["Wie viele Knöpfe?", "Fang klein an.", "Die 1 gehört dazu."], weg: [{ titel: "Klein", text: "Fang klein an." }, { titel: "Dann", text: "Drücke 1 und 2." }] })));
  const raetsel = raetselVon(aufgabe)!;
  assert.deepEqual(raetsel.ablauf, { dauer: 2 }); assert.equal(raetsel.formeln, true);
  assert.deepEqual(knobelMaengel(aufgabe), []);
  assert.ok(knobelMaengel(knobelAufgabe({ frage: "x", brett: { art: "test-fremd" } as unknown as Brett, regeln: [], loesung: { art: "test-fremd" } as unknown as Stand, tipps: ["a", "b", "c"], weg: [] }) as never).length > 0, "nicht angemeldete Art fällt auf");
});

test("Neue Ansicht: wird erst bei Bedarf geladen, danach sofort gezeichnet; Endbild, sobald geprüft", async () => {
  assert.ok(eigeneAnsicht(SCHLOSS)); assert.equal(handyHoehe(SCHLOSS), 300);
  const zeig = (mehr = {}) => renderToStaticMarkup(createElement(KnobelBrett, { brett: SCHLOSS, stand: an(1), ...mehr }));
  assert.equal(zeig(), "");
  await ladeAnsichten(SCHLOSS);
  assert.equal(zeig(), "<p>Schloss null</p>"); assert.equal(zeig({ geloest: true }), "<p>Schloss 1</p>");
  assert.equal(zeig({ ablauf: { n: 1, status: "falsch", dauer: 2, laeuft: true } }), "<p>Schloss 0</p>");
  const brett = { ...feld({}), bild: { art: "test-bild" } } as unknown as ZahlenBrett;
  await ladeAnsichten(brett);
  assert.equal(bildHoehe(brett), 120); assert.ok(mindestMasse(brett));
  assert.match(renderToStaticMarkup(createElement(KnobelBrett, { brett, stand: zahlen("1") })), /Bild da/);
  assert.match(brettText(brett), /Darüber ein Bild/);
  assert.equal(teil(0.1, 0.2, 0.6), 0); assert.equal(teil(0.5, 0.25, 0.75), 0.5); assert.equal(teil(0.9, 0.2, 0.6), 1);
});

test("Neue Form eines vorhandenen Bretts: nur das Eigene ist anders", () => {
  const ring: FaerbenBrett = { art: "faerben", form: "test-ring" as never, spalten: 6, zeilen: 1, farben: 1 };
  assert.match(brettText(ring), /Ring aus 6/);
  assert.equal(wasFehlt(ring, leererStand(ring)), "Färbe zuerst ein Stück.");
  assert.equal(wasFehlt(ring, { art: "faerben", farben: [1, 0, 0, 0, 0, 0] }), null);
});

test("Bruchrechner: genau, gekürzt, negativ, nie gerundet", () => {
  const { plus, minus, mal, durch, vergleiche } = bruchrechnen;
  assert.deepEqual(bruch(6, -8), [-3, 4]); assert.deepEqual(plus([1, 2], [-3, 4]), [-1, 4]); assert.deepEqual(minus([1, 3], [1, 3]), [0, 1]);
  assert.deepEqual(mal([-2, 3], [3, 4]), [-1, 2]); assert.deepEqual(durch([1, 2], [-1, 4]), [-2, 1]); assert.equal(durch([1, 2], [0, 1]), null);
  assert.ok(vergleiche([1, 3], [33333333, 100000000]) > 0);
  assert.deepEqual(minus([1, 99999989], [1, 99999989]), [0, 1], "Zwischenergebnis über 2^53"); assert.throws(() => mal([9007199254740881, 1], [3, 1]), /zu groß/); assert.throws(() => bruch(1, 0));
  for (const [text, wert] of [["−3/4", [-3, 4]], ["2 1/3", [7, 3]], ["0,35", [7, 20]], ["1 200", [1200, 1]], ["-7", [-7, 1]]] as const) assert.deepEqual(bruchLesen(text), wert, text);
  for (const text of ["", "3/0", "x", "3/", "1,"]) assert.equal(bruchLesen(text), null, text);
  assert.equal(bruchText([7, 3], true), "2 1/3"); assert.equal(bruchText([-3, 4]), "−3/4"); assert.equal(kommaText([-7, 2]), "−3,5"); assert.equal(kommaText([1, 20]), "0,05"); assert.equal(kommaText([1, 3]), "1/3"); assert.equal(kommaText([4, 1]), "4");
  for (const [term, wert] of [["3/4 + 1/4 · 2", [5, 4]], ["3 : 1/2", [6, 1]], ["−(2 − 1/3)", [-5, 3]], ["2x + 3(x − 1)", [2, 1]], ["1 : 0", null], ["2 +", null]] as const) assert.deepEqual(rechneGenau(term, { x: [1, 1] }), wert, term);
});

test("Bruchkarten: genaue Regeln, Aufdruck, Vorlesen", () => {
  const brett = kartenBrett([{ k: "platz", x: 0, y: 0 }, { k: "platz", x: 1, y: 0 }], [bruchKarte(1, 3), bruchKarte(6, 8), bruchKarte(-5, 12), termKarte("3x − 5")]);
  assert.equal(brett.karten[1].text, "6/8"); assert.deepEqual(brett.karten[1].bruch, [3, 4]); assert.equal(brett.karten[2].text, "−5/12");
  const regel = { r: "genauGleich", teile: [0, "+", 1], ziel: "1/3", name: "Die Summe" };
  assert.equal(befund(brett, legung(brett, ["6/8", "−5/12"]), regel).status, "ok");
  assert.equal(befund(brett, legung(brett, ["1/3", "6/8"]), regel).meldung, "Die Summe ist 13/12, gesucht ist 1/3.");
  assert.equal(befund(brett, legung(brett, ["1/3", "6/8"]), { r: "genauZwischen", teile: [0, "·", 1], von: "1/4", bis: "1/2", name: "Das Produkt" }).meldung, "Das Produkt ist 1/4. Das ist zu klein.");
  assert.equal(befund(brett, legung(brett, ["1/3", "6/8"]), { r: "genauZwischen", teile: [0, "·", 1], von: "1/4", mit: true }).status, "ok");
  assert.equal(gesprochen("−5/12"), "minus 5 durch 12"); assert.equal(termTex("− deine Zahl"), "-\\text{ deine Zahl }");
  assert.equal(satzGesprochen("Die Summe ist −13/12."), "Die Summe ist minus 13 durch 12.");
  assert.match(renderToStaticMarkup(createElement(SvgTerm, { text: "−5/12", x: 0, y: 0, g: 1 })), /aria-label="minus 5 durch 12".*>5<.*<line.*>12</);
  assert.ok(termGroesse("11/12") * 48 >= 14, "zweistellige Brüche bleiben auf einer 48-px-Karte lesbar");
});

test("Kommafelder: tippen, festes „0,“, Vorzeichen, Schritte, Schloss", () => {
  const euro = feld({ komma: 2, stellen: 4, von: 0, bis: 20 });
  assert.equal(tipps(euro, "2,50"), "2,50"); assert.equal(tipps(euro, "2,505"), "2,50"); assert.equal(tipps(euro, ",5"), "0,5"); assert.equal(tipps(euro, "2,,5"), "2,5");
  assert.deepEqual(feldBruch("2,50"), [5, 2]); assert.equal(feldZahl("2,5"), 2.5);
  const anteil = feld({ komma: 2, vorn: "0," });
  assert.equal(tipps(anteil, "35"), "0,35"); assert.equal(tipps(anteil, "357").length, 4);
  const grad = feld({ stellen: 2, vorzeichen: true, von: -20, bis: 20 });
  assert.equal(tipps(grad, "5±"), "-5"); assert.equal(tipps(grad, "5±±"), "5"); assert.equal(standText(grad, zahlen("-5")).includes("−5"), true);
  assert.equal(tipps(feld({}), "5,±"), "5", "ohne Angabe gibt es weder Komma noch Vorzeichen");
  assert.equal(stellText(euro.felder[0], naechsterWert(euro.felder[0], "0,3", -1)), "0,29"); assert.equal(stelleZahl(euro, zahlen("0,29"), 0, naechsterWert(euro.felder[0], "0,29", 1)).art, "zahlen");
  const fest: ZahlenBrett = { art: "zahlen", felder: [{ name: "a" }, { name: "b", fest: "12" }], gruppen: [{ bruch: ["a", "b"] }, "=", "3/4"] };
  assert.deepEqual(leererStand(fest).texte, ["", "12"]); assert.deepEqual(tippe(fest, leererStand(fest), 1, "3").texte, ["", "12"]);
  assert.equal(standPasst(fest, zahlen("9", "11")), false);
  assert.equal(befund(fest, zahlen("9", "12"), { r: "genauGleich", term: "a/b", ziel: "3/4" }).status, "ok");
  assert.equal(befund(euro, zahlen("1,7"), { r: "genauGleich", term: "a", ziel: "2,5", name: "Der Preis" }).meldung, "Der Preis ist 1,7, gesucht ist 2,5.");
  assert.match(renderToStaticMarkup(createElement(KnobelBrett, { brett: fest, stand: zahlen("9", "12") })), /knb-bruchfeld.*knb-feldschloss/s);
});

test("Werte erst nach „Prüfen“: vorher offen, danach alt, Vorlesen verrät nichts", () => {
  const raetsel = { brett: feld({}), anzeige: [{ name: "Wert", wert: { m: "rechnung", term: "a" }, erst: "geprueft" }] } as unknown as KnobelRaetsel;
  assert.deepEqual(messwerte(raetsel, zahlen("5"), null).map((m) => [m.wert, !!m.alt]), [["?", false]]);
  assert.deepEqual(messwerte(raetsel, zahlen("5"), zahlen("5")).map((m) => [m.wert, !!m.alt]), [["5", false]]);
  assert.deepEqual(messwerte(raetsel, zahlen("6"), zahlen("5")).map((m) => [m.wert, !!m.alt]), [["5", true]]);
  assert.equal(messwerte(raetsel, zahlen("6"))[0].wert, "6", "Verlauf und Musterlösung gelten als geprüft");
  assert.equal(messText(raetsel, zahlen("6"), null), "Wert offen"); assert.equal(messText(raetsel, zahlen("6"), zahlen("5")), "Wert 5 (zuletzt geprüft)");
});

test("Ebene: Einrasten und Pfeiltasten auf Gitter und freien Punkten", () => {
  const f = { xMin: -2, xMax: 4, yMin: 0, yMax: 3 }, z = zeichenflaeche(f);
  assert.equal(z.viewBox, "-2.5 -3.5 7 4"); assert.deepEqual(z.hin([1, 2]), [1, -2]); assert.deepEqual(z.her(z.hin([1, 0])), [1, 0]);
  assert.deepEqual(einrasten(f, { gitter: 1 }, [1.4, 2.6]), [1, 3]); assert.deepEqual(einrasten(f, { gitter: 0.5 }, [1.4, 2.6]), [1.5, 2.5]); assert.deepEqual(einrasten(f, { gitter: 1 }, [9, 9]), null);
  assert.deepEqual(einrasten(f, { gitter: 1, ausser: (p) => p[0] === 1 && p[1] === 3 }, [1.1, 3]), [2, 3]);
  const liste: Punkt[] = [[0, 0], [1.5, 0.2], [0.1, 2]];
  assert.deepEqual(einrasten(f, liste, [1, 0]), [1.5, 0.2]); assert.equal(einrasten(f, liste, [3, 3], 0.5), null);
  assert.deepEqual(schrittZu(f, liste, [0, 0], [1, 0]), [1.5, 0.2]); assert.deepEqual(schrittZu(f, liste, [0, 0], [0, 1]), [0.1, 2]); assert.deepEqual(schrittZu(f, { gitter: 1 }, [4, 3], [1, 0]), [4, 3]);
});

test("Listen: jede Art und jedes Bild aus content/knobel/weitere.ts hat eine Ansicht in ui/knobel/weitere-ansichten.ts und umgekehrt", () => {
  const { arten, formen, kartenBilder, zahlenBilder } = angemeldet(), namen = ansichtsNamen();
  const regeln = [...arten, ...formen, ...kartenBilder.map((b) => `karten:${b}`), ...zahlenBilder.map((b) => `zahlen:${b}`)];
  // eine Form darf die Ansicht ihres Bretts behalten
  assert.deepEqual(regeln.filter((n) => !namen.includes(n) && !formen.includes(n)), [], "Ansicht fehlt");
  assert.deepEqual(namen.filter((n) => !regeln.includes(n) && !n.startsWith("aufdruck:")), [], "Regeln fehlen");
});
