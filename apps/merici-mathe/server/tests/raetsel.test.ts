// Tests: Rätsel (Knobelbrett) auf dem Server – Anzahl bei Hausaufgabe und Plan, Textfassung, Eingaben in Meldungen, echte Rätsel
// npx tsx --test server/tests/raetsel.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { taskText, inputText } from "../mcp/tasktext.ts";
import { taskFromSeed } from "../../src/content/blocks/registry.ts";
import { getBlockDef } from "../../src/content/blocks/index.ts";
import { checkStep, collectGaps, emptyInput, solutionInput } from "../../src/content/check.ts";
import { entryRules } from "../../src/shared/api-types.ts";
import { istRaetsel, nurRaetsel } from "@schule/kern/src/shared/raetsel.ts";
import { fastRichtig, knobelMaengel, leererStand, raetselVon } from "@schule/luecken/src/content/knobel/index.ts";
import type { Level } from "../../src/content/types.ts";

const RAETSEL = [
  "knobel-zahl-ziffernkarten", "knobel-zahl-runden-raetsel", "knobel-zahl-massstab-detektiv", "knobel-zahl-kaprekar",
  "knobel-rech-paeckchen", "knobel-rech-operatoren", "knobel-rech-seerose",
  "knobel-rech-zahlenmauer", "knobel-flaeche-kaestchen-umfang", "knobel-geo-vierter-punkt", "knobel-volumen-wuerfelgebaeude",
  "knobel-volumen-quader-aus-wuerfeln", "knobel-geo-rechtecke", "knobel-geo-wuerfelnetze", "knobel-geo-viereck-steckbrief",
  "knobel-flaeche-gleicher-umfang", "knobel-flaeche-fliesen", "knobel-volumen-bemalter-wuerfel",
  "knobel-teil-fehlende-ziffer", "knobel-teil-wer-bin-ich", "knobel-teil-lampen", "knobel-teil-zwei-regeln",
  "knobel-dezimal-dazwischen", "knobel-dezimal-quadrat", "knobel-anteil-bonbons", "knobel-anteil-faerben", "knobel-dezimal-periode",
  "knobel-groesser-kleiner", "knobel-fehlerdetektiv", "knobel-preisfalle", "knobel-sirup", "knobel-klassenfahrt", "knobel-kommaverschiebung", "knobel-bruchmauer",
  "knobel-halbierungstreppe", "knobel-wunderbruch", "knobel-falten-schneiden", "knobel-uhr-spiegel", "knobel-achsen-zaehlen", "knobel-winkelfaecher",
  "knobel-beruehrende-kreise", "knobel-parkett",
  "knobel-bildformat", "knobel-kuchen", "knobel-schatzsuche", "knobel-symmetrie-woerter",
  "knobel-zwei-moeglichkeiten", "knobel-vieleck-winkelsumme", "knobel-acht-winkel", "knobel-viereck-steckbrief",
  "knobel-zuo-taxi", "knobel-proz-prozentwert", "knobel-kong-zweimal", "knobel-kons-umkreis",
  "knobel-kons-thales", "knobel-kons-schwerpunkt", "knobel-kons-winkel", "knobel-kons-schatz",
  "knobel-aegypt", "knobel-zwischen", "knobel-rundungsfalle", "knobel-uhrzeiger", "knobel-groesste-summe", "knobel-plaetzchen",
  "knobel-datensatz-vorgaben", "knobel-zwei-wuerfel", "knobel-ausreisser",
  "knobel-zuo-karten", "knobel-proz-mehr100", "knobel-rat-aufzug", "knobel-rat-ungleichung", "knobel-rat-kleinste", "knobel-gl-raetsel", "knobel-gl-loesungen", "knobel-gl-fehler",
  "knobel-zuo-rechtecke", "knobel-proz-spar", "knobel-proz-zeitung", "knobel-rat-muster", "knobel-rat-mauer", "knobel-kong-reichen", "knobel-kong-karte", "knobel-zufall-tuer",
  "knobel-zuo-tabellen", "knobel-proz-falle", "knobel-gl-alter", "knobel-gl-waagen", "knobel-kong-streichholz", "knobel-zufall-summe", "knobel-zufall-urne", "knobel-zufall-folge",
  "knobel-gl-bruchsumme", "knobel-gl-aufholjagd", "knobel-term-quadrate", "knobel-term-beet", "knobel-lgs-zahlen", "knobel-lin-tarife",
  "knobel-gl-parameter", "knobel-gl-saft", "knobel-lgs-huehner", "knobel-lgs-sonderfall", "knobel-lgs-mischung", "knobel-fl-wuerfel", "knobel-zuf-wege",
  "knobel-term-zauber", "knobel-fl-spitze", "knobel-fl-pick", "knobel-lin-bedingung", "knobel-lin-ausreisser", "knobel-zuf-mindestens", "knobel-zuf-fair", "knobel-zuf-pascal",
  "knobel-wurzel-gitter", "knobel-pyth-tripel", "knobel-pyth-seil", "knobel-aehn-gulliver", "knobel-trig-steigung",
  "knobel-aehn-staebe", "knobel-trig-turm", "knobel-trig-sinus", "knobel-pyth-leiter", "knobel-parabel-hirte",
  "knobel-parabel-torbogen", "knobel-parabel-schnitt", "knobel-parabel-nebenbed", "knobel-aehn-schatten", "knobel-aehn-din", "knobel-pyth-ameise",
  "knobel-wurzel-quadratzahl", "knobel-wurzel-summe", "knobel-wurzel-zwischen", "knobel-wurzel-quadrat", "knobel-trig-aussagen", "knobel-trig-gitter",
  "knobel-kreis-hippokrates", "knobel-koerper-archimedes", "knobel-koerper-dose", "knobel-koerper-kegelglas", "knobel-per-riesenrad",
  "knobel-per-hafen", "knobel-per-zeiger", "knobel-zahl-periode", "knobel-zahl-achilles",
  "knobel-vf-unabhaengig", "knobel-vf-fehlt", "knobel-exp-seerosen", "knobel-kreis-seil", "knobel-kreis-karton",
  "knobel-per-loesungen", "knobel-zahl-neuner", "knobel-zahl-koch",
  "knobel-pot-endziffer", "knobel-pot-falten", "knobel-exp-72", "knobel-zahl-wurzel", "knobel-kreis-pizza", "knobel-koerper-pyramiden",
  "knobel-vf-simpson", "knobel-vf-unmoeglich", "knobel-pot-turm", "knobel-pot-fermi", "knobel-exp-ueberholt", "knobel-exp-plusminus", "knobel-exp-kurve",
  "knobel-k11-kennwerte", "knobel-k11-durchschnitt", "knobel-k11-gruppen", "knobel-k11-kombi", "knobel-k11-endverhalten", "knobel-k11-differenzen",
  "knobel-k11-gleichsteil", "knobel-k11-gehege", "knobel-k11-parameter", "knobel-k11-aussagen", "knobel-k11-umkehr", "knobel-k11-faktor", "knobel-k11-symmetrie",
  "knobel-k11-scheitel", "knobel-k11-beruehren", "knobel-k11-wendestelle", "knobel-k11-rakete", "knobel-k11-betrag",
  "knobel-qlgs-legierung", "knobel-qlgs-raetsel", "knobel-qint-weg", "knobel-qschar-residuen",
  "knobel-qlgs-dritte", "knobel-qwachs-modell", "knobel-qwachs-dgl", "knobel-qint-kegel",
  "knobel-qlgs-parabel", "knobel-qint-gleich", "knobel-qint-bilanz", "knobel-qschar-knick", "knobel-qschar-extrema",
  "knobel-qwachs-verdopplung", "knobel-qwachs-glocke", "knobel-qschar-ortskurve", "knobel-qint-stamm",
  "knobel-qvek-schnitt", "knobel-ebene-zuordnen", "knobel-abstand-seiten", "knobel-lot-weg",
  "knobel-qvek-wuerfel", "knobel-qvek-rechtwinklig", "knobel-ebene-bauen", "knobel-kugel-beruehrt",
  "knobel-qvek-senkrecht", "knobel-qvek-schwerpunkt", "knobel-ebene-gerade", "knobel-ebene-dach", "knobel-winkel-gerade-ebene",
  "knobel-fair-wuerfel", "knobel-erwartung-gleich", "knobel-stichprobe-reicht", "knobel-konfidenz-aussage",
  "knobel-geburtstag", "knobel-bin-wahrscheinlichster", "knobel-bin-verdaechtig", "knobel-sigma-rueckwaerts",
  "knobel-test-positiv", "knobel-unabhaengig-tafel", "knobel-bin-mindestens", "knobel-bin-lotto", "knobel-bin-bernoulli", "knobel-normal-oder-expo",
];
const jede = function* () { for (const id of RAETSEL) for (const level of [1, 2, 3] as Level[]) for (let seed = 1; seed <= 12; seed++) yield { id, level, seed, task: taskFromSeed(getBlockDef(id)!, level, seed) }; };

const richtig = (...a: Parameters<typeof checkStep>) => { const v = checkStep(...a); return v.length === 1 && v.every((x) => x.status === "ok"); };

test("nur die angemeldeten Übungen sind Rätsel", () => {
  assert.ok(RAETSEL.every(istRaetsel));
  assert.equal(istRaetsel("runden-stelle"), false); assert.equal(istRaetsel(null), false);
  assert.equal(nurRaetsel([RAETSEL[0], "runden-stelle"]), false); assert.equal(nurRaetsel([]), false);
});

test("Plan: für ein Rätsel genügt eine Runde, in einer Mischung zählt es wie eine Aufgabe", () => {
  const plan = { rules: { countBy: "min" as const, count: 6, levelBy: "child" as const, startLevel: 2 as Level } };
  const allein = entryRules(plan, { blockIds: [RAETSEL[0]] });
  assert.deepEqual([allein.countBy, allein.count, allein.raetsel, allein.levelBy, allein.startLevel], ["teacher", 1, true, "child", 2]);
  assert.equal(entryRules(plan, { blockIds: [RAETSEL[0]], count: 10, countBy: "child" }).count, 1);
  const mix = entryRules(plan, { blockIds: RAETSEL.slice(0, 2), mix: true });
  assert.deepEqual([mix.countBy, mix.count, mix.raetsel], ["min", 6, undefined]);
  const andere = entryRules(plan, { blockIds: ["runden-stelle"] });
  assert.deepEqual([andere.countBy, andere.count, "raetsel" in andere], ["min", 6, false]);
});

test("jedes Rätsel: ohne Mängel, Musterlösung richtig, leeres Brett und knapper Fehlversuch nicht", () => {
  for (const { id, level, seed, task } of jede()) {
    const wo = `${id} ${level} ${seed}`, gespeichert = JSON.parse(JSON.stringify(task)) as typeof task;
    assert.deepEqual(knobelMaengel(gespeichert), [], wo);
    const step = gespeichert.steps[0], gaps = collectGaps(step), r = raetselVon(gespeichert)!;
    assert.equal(gaps.length, 1, wo);
    assert.ok(richtig(step, gaps.map(solutionInput)), wo);
    assert.ok(!richtig(step, gaps.map(emptyInput)), wo);
    const nah = fastRichtig(r, () => 0.5);
    if (nah) assert.ok(!richtig(step, [{ kind: "knobel", stand: nah }]), wo);
  }
});

test("Textfassung: Frage mit Brett, Lösung und Weg; Versuch lesbar", () => {
  for (const { id, level, seed, task } of jede()) {
    const text = taskText(task), wo = `${id} ${level} ${seed}`;
    assert.ok(text.frage.includes("[1]") && text.frage.length < 900, wo + "\n" + text.frage);
    assert.equal(text.loesungen.length, 1, wo); assert.ok(text.loesungsweg, wo);
    assert.doesNotMatch(text.frage + text.loesungen + text.loesungsweg, /undefined|\[object|NaN|—| – /, wo);
    const gap = collectGaps(task.steps[0])[0], r = raetselVon(task)!;
    assert.ok(inputText(gap, { kind: "knobel", stand: r.loesung }), wo); assert.ok(inputText(gap, { kind: "knobel", stand: leererStand(r.brett) }), wo);
    assert.equal(inputText(gap, { kind: "knobel", stand: { art: "karten", plaetze: [99] } }), null, "fremder Stand");
  }
});
