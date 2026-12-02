// Physik Jahrgang 11, Kapitel 3 „Erhaltungsgrößen“ (Katalog: catalog-physik11.ts, Plan: docs/physik/plan/KATALOG-JG11.md).
// Blöcke: emech-ekin, emech-epot, emech-erhaltung-rechnen, emech-energiebilanz, emech-reibung-verlust, emech-versuch-planen, emech-problemloesen, emech-bewerten.
// Hinweis zur Sprache: Wörter wie „Lageenergie“, „Verlust“, „verbraucht“, „verliert“ stehen in keinem Text (Fachsprache-Prüfung, taskcheck.ts); wir sagen
// „potenzielle Energie“ und „in thermische Energie umgewandelt“.
import { entscheidungsmatrix, versuchPlanen, type MatrixSpec, type VersuchSpec } from "../physik/begriffsformate";
import { messKennzahlen, messunsicherheit } from "../physik/rechenformate";
import { ordnen, selectGap, tabelle, texZahl, zahlGap, zahlText, zuordnen } from "../physik/formatkit";
import type { BlockDef, Level, Rng, Step } from "../types";
import { aus, block, vorabUmrechnen, F, faktorText, frage, G, pick, rechne, rund, sample, schritt, text, wahl, zg, type Frage, type Gen, type GgfraFalsch } from "./phy11-util";

// ===========================================================================
// 3.1 Der Energieerhaltungssatz

const EK_FALSCH = (links: string): GgfraFalsch => [{ gleichung: `${links} = m · v²`, grund: "Der Faktor ½ fehlt." }, { gleichung: `${links} = ½ · m · v`, grund: "Die Geschwindigkeit muss im Quadrat stehen." }, { gleichung: `${links} = m · g · h`, grund: "Das ist die potenzielle Energie. Gesucht ist die Bewegungsenergie." }, { gleichung: `${links} = ½ · m · v² + m · g · h`, grund: "Das ist die Summe aus Bewegungsenergie und potenzieller Energie. Gesucht ist nur die Bewegungsenergie." }];
const EKIN_1 = [
  { k: "Fahrrad", t: (m: string, v: string) => `Eine Radfahrerin fährt zusammen mit ihrem Fahrrad (${m}) mit ${v}.`, m: [60, 70, 80, 90], v: [4, 5, 6, 8] },
  { k: "Fußball", t: (m: string, v: string) => `Ein Fußball (${m}) fliegt mit ${v}.`, m: [0.4, 0.45, 0.5], v: [10, 20, 25, 30] },
  { k: "Auto", t: (m: string, v: string) => `Ein Auto (${m}) fährt mit ${v}.`, m: [800, 1000, 1200, 1500], v: [10, 20, 25, 30] },
  { k: "Sprinter", t: (m: string, v: string) => `Ein Sprinter (${m}) läuft mit ${v}.`, m: [60, 70, 80, 90], v: [8, 10, 12] },
  { k: "Tennisball", t: (m: string, v: string) => `Ein Tennisball (${m}) wird mit ${v} aufgeschlagen.`, m: [0.06, 0.057], v: [30, 40, 50] },
  { k: "Zug", t: (m: string, v: string) => `Ein Zug (${m}) rollt mit ${v}.`, m: [100000, 200000, 300000], v: [10, 20, 30] },
  { k: "Pfeil", t: (m: string, v: string) => `Ein Pfeil (${m}) verlässt den Bogen mit ${v}.`, m: [0.02, 0.025, 0.03], v: [40, 50, 60] },
];
const EKIN_2 = [
  { k: "Auto", t: "Ein Auto", m: [800, 1000, 1200, 1500] },
  { k: "Fahrrad", t: "Eine Radfahrerin mit Rad", m: [60, 70, 80, 90] },
  { k: "Motorrad", t: "Ein Motorrad mit Fahrer", m: [200, 250, 300] },
  { k: "Kugel", t: "Eine Kugel", m: [0.2, 0.5, 1, 2] },
  { k: "Wagen", t: "Ein Wagen", m: [0.5, 1, 2, 5] },
  { k: "Schlitten", t: "Ein Schlitten mit Kind", m: [20, 30, 40] },
];
const EKIN_3_CALC = [
  { k: "Auto", t: "Ein Auto", verb: "fährt", m: [1000, 1200, 1500], v: [10, 15, 20], ks: [2, 3, 0.5] },
  { k: "Fahrrad", t: "Eine Radfahrerin mit Rad", verb: "fährt", m: [70, 80, 90], v: [4, 5, 6, 8], ks: [2, 3, 0.5] },
  { k: "Fußball", t: "Ein Fußball", verb: "rollt", m: [0.4, 0.45], v: [20, 25, 30], ks: [2, 3] },
  { k: "Zug", t: "Ein Zug", verb: "fährt", m: [100000, 200000, 300000], v: [10, 15, 20], ks: [2, 3] },
  { k: "Sprinter", t: "Ein Sprinter", verb: "läuft", m: [70, 80, 90], v: [8, 10, 12], ks: [2, 3] },
  { k: "Kugel", t: "Eine Kugel", verb: "rollt", m: [0.5, 1, 2], v: [5, 8, 10], ks: [2, 3, 0.5] },
];
function ekin(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, EKIN_1);
    const m = pick(rng, x.m), v = pick(rng, x.v);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(m, "kg"), zg(v, "m/s"))} Wie groß ist die Bewegungsenergie?`,
      gegeben: [G("m", "Masse", m, "kg"), G("v", "Geschwindigkeit", v, "m/s")], gesucht: ["E_kin", "Bewegungsenergie", "J", { units: ["J", "W", "N", "kg"], stellen: 3 }],
      formel: F("E_kin = ½ · m · v²", "m*v^2/2", ["E_kin", "m", "v"], EK_FALSCH("E_kin")), antwort: "Die Bewegungsenergie beträgt {wert}.", zusammen: true,
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, EKIN_2);
    const m = pick(rng, x.m);
    const vkm = pick(rng, [18, 36, 54, 72, 90, 108]);
    const v = vkm / 3.6;
    const ek = rund((m * v * v) / 2, 6);
    if (rng() < 0.5) {
      return rechne({
        kontext: x.k, aufgabe: `${x.t} der Masse ${zg(m, "kg")} fährt mit ${zg(vkm, "km/h")} und hat dabei die Bewegungsenergie ${zg(ek, "J")}. Wie groß ist die Masse eines zweiten Körpers, der mit derselben Bewegungsenergie die halbe Geschwindigkeit hat?`,
        gegeben: [G("E_kin", "Bewegungsenergie", ek, "J"), G("v", "halbe Geschwindigkeit", vkm / 2 / 3.6, "m/s")], gesucht: ["m", "Masse", "kg", { exakt: true, units: ["kg", "J", "m/s", "km/h"], stellen: 3 }],
        formel: F("E_kin = ½ · m · v²", "m*v^2/2", ["E_kin", "m", "v"], EK_FALSCH("E_kin"), "2*E_kin/v^2", "Gesucht ist die Masse. Stelle die Formel um."),
        antwort: "Die Masse beträgt {wert}.", zusammen: true,
      }, 2, rng);
    }
    return rechne({
      kontext: x.k, aufgabe: `${x.t} der Masse ${zg(m, "kg")} hat die Bewegungsenergie ${zg(ek, "J")}. Wie schnell ist der Körper?`,
      gegeben: [G("E_kin", "Bewegungsenergie", ek, "J"), G("m", "Masse", m, "kg")], gesucht: ["v", "Geschwindigkeit", "m/s", { units: ["m/s", "km/h", "J", "kg"], stellen: 4 }],
      formel: F("E_kin = ½ · m · v²", "m*v^2/2", ["E_kin", "m", "v"], EK_FALSCH("E_kin"), "sqrt(2*E_kin/m)", "Gesucht ist die Geschwindigkeit. Stelle die Formel um und denke an die Wurzel."),
      antwort: "Die Geschwindigkeit beträgt {wert}.", zusammen: true,
    }, 2, rng);
  }
  const x = pick(rng, EKIN_3_CALC);
  const m = pick(rng, x.m), v = pick(rng, x.v), k = pick(rng, x.ks);
  const f = rund(k * k, 6);
  const v2 = rund(v * k, 6);
  const E_neu = rund((m * v2 * v2) / 2, 6);
  const richtig = faktorText(f);
  const kandidaten = [...new Set([k, 1 / k, 1].map((z) => rund(z, 6)))].filter((z) => z !== f);
  const falsche = kandidaten.flatMap((z) => {
    try {
      const text = faktorText(z);
      if (text === richtig) return [];
      const grund = z === 1
        ? `„${text}“ stimmt nicht. Die Geschwindigkeit ändert sich, also ändert sich auch die Bewegungsenergie.`
        : z === rund(k, 6)
          ? `„${text}“ wäre richtig, wenn die Geschwindigkeit nur einfach in die Energie einginge. Sie geht aber im Quadrat ein.`
          : `„${text}“ hat die falsche Richtung: Die Geschwindigkeit ${k > 1 ? "wächst" : "sinkt"}, also ${k > 1 ? "wächst" : "sinkt"} auch die Bewegungsenergie, und zwar mit dem Quadrat.`;
      return [{ text, grund }];
    } catch { return []; }
  });
  return {
    intro: text(`${x.t} (${zg(m, "kg")}) ${x.verb} mit ${zg(v, "m/s")}. Die Geschwindigkeit ${faktorText(k)}.`),
    steps: [
      schritt("Was passiert mit der Bewegungsenergie?", [wahl(rng, richtig, falsche)], "Die Geschwindigkeit geht im Quadrat in die Bewegungsenergie ein.", `Aus $E_{kin} = \\frac{1}{2} m v^{2}$ folgt: Der Faktor ${k} bei $v$ wirkt quadratisch (Faktor ${f}).`),
      schritt("Berechne die neue Bewegungsenergie.", [{ t: "groesse", draw: { gap: "groesse", answer: E_neu, unit: "J", relTolerance: 0.01, label: "$E_{kin,neu} =$", units: ["J", "kJ", "N", "kg"] } }], `Die neue Geschwindigkeit ist ${zg(v2, "m/s")}. Setze sie in $E_{kin} = \\frac{1}{2} m v^{2}$ ein.`, `$E_{kin,neu} = \\frac{1}{2} \\cdot ${texZahl(m)}\\,\\mathsf{kg} \\cdot (${texZahl(v2)}\\,\\mathsf{\\frac{m}{s}})^{2} = ${texZahl(E_neu)}\\,\\mathsf{J}$`),
    ],
    context: x.k,
  };
}
export const emechEkin: BlockDef = block("emech-ekin", ekin, { 2: "wtr" });

// ---------------------------------------------------------------------------

const EP_FALSCH = (links: string): GgfraFalsch => [{ gleichung: `${links} = m : (g · h)`, grund: "Die potenzielle Energie ist das Produkt aus Masse, Ortsfaktor und Höhe." }, { gleichung: `${links} = ½ · m · g · h`, grund: "Der Faktor ½ gehört zur Bewegungsenergie, nicht zur potenziellen Energie." }, { gleichung: `${links} = m · g + h`, grund: "Die Größen werden multipliziert, nicht addiert." }];
const EPOT_1 = [
  { k: "Buch", t: (m: string, h: string) => `Ein Buch (${m}) liegt auf einem Regal in ${h} Höhe über dem Boden.`, m: [0.5, 1, 2], h: [1, 1.5, 2] },
  { k: "Rucksack", t: (m: string, h: string) => `Ein Rucksack (${m}) wird auf einen Schrank in ${h} Höhe gelegt.`, m: [5, 8, 10], h: [1.5, 2, 2.5] },
  { k: "Kran", t: (m: string, h: string) => `Ein Kran hebt eine Last (${m}) auf ${h}.`, m: [100, 200, 500, 1000], h: [5, 10, 20, 30] },
  { k: "Aufzug", t: (m: string, h: string) => `Ein Aufzug (${m}) fährt bis zur Höhe ${h}.`, m: [400, 500, 800, 1000], h: [10, 15, 20, 30] },
  { k: "Springer", t: (m: string, h: string) => `Ein Kunstspringer (${m}) steht auf dem Sprungturm in ${h} Höhe über dem Wasser.`, m: [60, 70, 80], h: [3, 5, 7.5, 10] },
  { k: "Dachziegel", t: (m: string, h: string) => `Ein Dachziegel (${m}) liegt auf einem Dach in ${h} Höhe über dem Boden.`, m: [2, 3, 4], h: [6, 8, 10, 12] },
];
function epot(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, EPOT_1);
    const m = pick(rng, x.m), h = pick(rng, x.h);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(m, "kg"), zg(h, "m"))} Rechne mit dem Ortsfaktor ${zg(10, "N/kg", "g")}. Wie groß ist die potenzielle Energie gegenüber dem Bezugsniveau unten?`,
      gegeben: [G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 10, "N/kg"), G("h", "Höhe", h, "m")], gesucht: ["E_pot", "potenzielle Energie", "J", { units: ["J", "W", "N", "kg"], stellen: 3 }],
      formel: F("E_pot = m · g · h", "m*g*h", ["E_pot", "m", "g", "h"], EP_FALSCH("E_pot")), antwort: "Die potenzielle Energie beträgt {wert}.", zusammen: true,
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, [
      { k: "Regal", t: (m: string, a: string, b: string) => `Ein Buch (${m}) liegt auf einem Regalbrett ${a} über dem Boden. Der Tisch daneben ist ${b} hoch.`, m: [0.5, 1, 1.5], a: [1.5, 2, 2.5], b: [0.5, 0.75, 1] },
      { k: "Treppe", t: (m: string, a: string, b: string) => `Ein Eimer (${m}) steht auf einem Treppenabsatz ${a} über dem Erdgeschoss. Der nächste Treppenabsatz darunter liegt ${b} über dem Erdgeschoss.`, m: [5, 8, 10], a: [3, 6, 9], b: [1, 2, 2.5] },
      { k: "Berg", t: (m: string, a: string, b: string) => `Ein Wanderer (${m}) steht auf einem Gipfel, der ${a} über dem Dorf liegt. Die Hütte liegt ${b} über dem Dorf.`, m: [60, 70, 80], a: [200, 300, 400, 500], b: [50, 100, 150] },
      { k: "Brücke", t: (m: string, a: string, b: string) => `Ein Stein (${m}) liegt auf einer Brücke in ${a} Höhe über dem Wasser. Der Uferweg liegt ${b} über dem Wasser.`, m: [1, 2, 3], a: [8, 10, 15], b: [2, 3, 4] },
    ]);
    const m = pick(rng, x.m), a = pick(rng, x.a), b = pick(rng, x.b);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(m, "kg"), zg(a, "m"), zg(b, "m"))} Rechne mit ${zg(9.81, "N/kg", "g")}. Wie groß ist die potenzielle Energie, wenn als Bezugsniveau die Höhe ${zg(b, "m")} gilt?`,
      gegeben: [G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg"), G("h", "Höhe des Körpers", a, "m"), G("h₀", "Höhe des Bezugsniveaus", b, "m")], gesucht: ["E_pot", "potenzielle Energie", "J", { units: ["J", "N", "kg", "m"], stellen: 3 }],
      formel: F("E_pot = m · g · (h − h₀)", "m*g*(h-h₀)", ["E_pot", "m", "g", "h", "h₀"], [{ gleichung: "E_pot = m · g · h", grund: "Gemessen wird ab dem Bezugsniveau. Ziehe dessen Höhe von der Höhe des Körpers ab." }, { gleichung: "E_pot = m · g · (h + h₀)", grund: "Das Bezugsniveau liegt unterhalb des Körpers. Es verkleinert den Höhenunterschied, du musst abziehen." }, { gleichung: "E_pot = m · g · (h₀ − h)", grund: "Die Höhe des Körpers steht vorne. Ziehst du das Bezugsniveau ab, wird der Höhenunterschied negativ." }], undefined, "Die potenzielle Energie hängt vom Höhenunterschied zum Bezugsniveau ab."),
      antwort: "Die potenzielle Energie beträgt {wert}.",
    }, 2, rng);
  }
  const x = pick(rng, [
    { k: "Wanderung", t: (m: string, a: string, b: string) => `Eine Wanderin (${m} samt Rucksack) steigt von ${a} Meereshöhe auf ${b} Meereshöhe.`, m: [60, 70, 80], h1: [100, 200, 400], h2: [600, 900, 1200, 1500] },
    { k: "Aufzug", t: (m: string, a: string, b: string) => `Ein Aufzug (${m}) fährt von der Höhe ${a} auf die Höhe ${b}.`, m: [500, 800, 1000], h1: [0, 3, 6], h2: [30, 60, 90] },
    { k: "Kran", t: (m: string, a: string, b: string) => `Ein Kran hebt eine Betonplatte (${m}) von ${a} auf ${b} über dem Boden.`, m: [1000, 1500, 2000], h1: [0, 2, 5], h2: [20, 30, 40] },
    { k: "Stausee", t: (m: string, a: string, b: string) => `In einem Pumpspeicherwerk werden ${m} Wasser vom unteren Becken in ${a} Höhe in das obere Becken in ${b} Höhe gepumpt.`, m: [100000, 200000, 500000], h1: [0, 100, 200], h2: [400, 500, 600] },
  ]);
  const m = pick(rng, x.m), h1 = pick(rng, x.h1), h2 = pick(rng, x.h2);
  return rechne({
    kontext: x.k, aufgabe: `${x.t(zg(m, "kg"), zg(h1, "m"), zg(h2, "m"))} Rechne mit ${zg(9.81, "N/kg", "g")}. Um wie viel nimmt die potenzielle Energie zu?`,
    gegeben: [G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg"), G("h₁", "Anfangshöhe", h1, "m"), G("h₂", "Endhöhe", h2, "m")], gesucht: ["ΔE", "Zunahme der potenziellen Energie", "J", { units: ["J", "kJ", "N", "m"], stellen: 3 }],
    formel: F("ΔE = m · g · (h₂ − h₁)", "m*g*(h₂-h₁)", ["ΔE", "m", "g", "h₁", "h₂"], [{ gleichung: "ΔE = m · g · h₂", grund: "Die Energie nimmt nur um den Unterschied der Höhen zu. Die Anfangshöhe musst du abziehen." }, { gleichung: "ΔE = m · g · (h₁ − h₂)", grund: "Es muss Endhöhe minus Anfangshöhe heißen. Beim Hochsteigen ist die Änderung positiv." }, { gleichung: "ΔE = m · (h₂ − h₁) : g", grund: "Der Ortsfaktor $g$ gehört in den Zähler. Wird die Höhenenergie auf dem Mond größer oder kleiner?" }], undefined, "Die Änderung der potenziellen Energie hängt nur vom Höhenunterschied ab."),
    antwort: "Die potenzielle Energie nimmt um {wert} zu.",
  }, 3, rng);
}
export const emechEpot: BlockDef = block("emech-epot", epot, { 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

const ERH_ORTE = [
  { k: "Sprungturm", wer: "Eine Kunstspringerin", t: (h: string) => `springt ohne Anlauf von einem Turm in ${h} Höhe ins Wasser`, pron: "sie", h: [5, 10, 20, 45] },
  { k: "Achterbahn", wer: "Ein Achterbahnwagen", t: (h: string) => `rollt ohne Antrieb aus der Ruhe vom höchsten Punkt in ${h} Höhe nach unten`, pron: "er", h: [5, 20, 45, 80] },
  { k: "Rutsche", wer: "Ein Kind", t: (h: string) => `rutscht auf einer reibungsfreien Rutsche aus der Ruhe aus ${h} Höhe nach unten`, pron: "es", h: [5, 20] },
  { k: "Pendel", wer: "Eine Pendelkugel", t: (h: string) => `wird um ${h} über den tiefsten Punkt angehoben und losgelassen`, pron: "sie", h: [5, 20, 45] },
  { k: "Skateboard", wer: "Ein Skater", t: (h: string) => `startet in einer Halfpipe in ${h} Höhe über dem tiefsten Punkt`, pron: "er", h: [5, 20] },
  { k: "Rampe", wer: "Ein Wagen", t: (h: string) => `rollt reibungsfrei aus der Ruhe eine Rampe hinunter, deren oberes Ende ${h} höher liegt als das untere`, pron: "er", h: [5, 20, 45, 80] },
  { k: "Wasserfall", wer: "Ein Wassertropfen", t: (h: string) => `fällt ohne Luftwiderstand aus der Ruhe über eine ${h} hohe Felskante`, pron: "er", h: [5, 20, 45, 80] },
  { k: "Bungee", wer: "Ein Springer", t: (h: string) => `lässt sich von einer ${h} hohen Plattform fallen (das Seil ist noch schlaff)`, pron: "er", h: [5, 20, 45] },
  { k: "Stein", wer: "Ein Stein", t: (h: string) => `wird in ${h} Höhe losgelassen`, pron: "er", h: [5, 20, 45, 80] },
  { k: "Flummi", wer: "Ein Flummi", t: (h: string) => `fällt ohne Luftwiderstand aus ${h} Höhe nach unten`, pron: "er", h: [5, 20] },
  { k: "Lawine", wer: "Ein Schneeklumpen", t: (h: string) => `rutscht reibungsfrei einen Hang hinab, dessen oberes Ende ${h} höher liegt als das untere`, pron: "er", h: [5, 20, 45, 80] },
  { k: "Schaukel", wer: "Ein Kind", t: (h: string) => `lässt sich auf einer Schaukel aus ${h} Höhe über dem tiefsten Punkt fallen`, pron: "es", h: [5, 20] },
];
const ERH_FALSCH: GgfraFalsch = [];
void ERH_FALSCH;
/** Energiebilanz als eigener Schritt: die Bilanz wird gewählt, nicht vorgegeben. */
function bilanzSchritt(rng: Rng, richtig: string, falsche: { text: string; grund: string }[], hinweis: string, erklaerung: string): Step {
  return schritt("Welche Energiebilanz gilt für den Start und den betrachteten Punkt?", [wahl(rng, richtig, falsche)], hinweis, erklaerung);
}
const BILANZ_HOCH = (rng: Rng) => bilanzSchritt(rng, "$m \\cdot g \\cdot h = \\frac{1}{2} m v^{2}$", [
  { text: "$m \\cdot g \\cdot h = m \\cdot v^{2}$", grund: "Der Faktor ½ fehlt. Die Bewegungsenergie ist $\\frac{1}{2} m v^{2}$." },
  { text: "$m \\cdot g \\cdot h = \\frac{1}{2} m v$", grund: "Die Geschwindigkeit muss im Quadrat stehen." },
  { text: "$m \\cdot g \\cdot h = m \\cdot g \\cdot v$", grund: "Rechts steht keine Energie. Die Bewegungsenergie hängt von $v^{2}$ ab." },
  { text: "$m \\cdot g \\cdot h = \\frac{1}{2} m v^{2} + m \\cdot g \\cdot h$", grund: "Die Höhenenergie steht auf beiden Seiten. Am betrachteten Punkt ist die Höhe null." },
], "Am Start ruht der Körper, unten ist die Höhe null.", "Die potenzielle Energie oben wird vollständig zur Bewegungsenergie unten: $m g h = \\frac{1}{2} m v^{2}$.");
function erhaltungRechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, ERH_ORTE);
    const h = pick(rng, x.h);
    const a = rechne({
      kontext: x.k, aufgabe: `${x.wer} ${x.t(zg(h, "m"))}. Reibung und Luftwiderstand werden vernachlässigt, es gilt ${zg(10, "m/s²", "g")}. Wie schnell ist ${x.pron} unten?`,
      gegeben: [G("h", "Höhenunterschied", h, "m"), G("g", "Fallbeschleunigung", 10, "m/s²")], gesucht: ["v", "Geschwindigkeit unten", "m/s", { units: ["m/s", "km/h", "J", "m"] }],
      formel: F("v = sqrt(2 · g · h)", "sqrt(2*g*h)", ["v", "g", "h"], [{ gleichung: "v = 2 · g · h", grund: "Die Wurzel fehlt. Aus $m \\cdot g \\cdot h = \\frac{1}{2} m v^{2}$ erhältst du zuerst $v^{2}$. Was fehlt noch?" }, { gleichung: "v = sqrt(g · h)", grund: "Der Faktor 2 fehlt unter der Wurzel." }, { gleichung: "v = g · h", grund: "Die Einheit passt nicht: $g \\cdot h$ ergibt $\\frac{m^2}{s^2}$, gesucht ist $\\frac{m}{s}$." }, { gleichung: "v = 2 · sqrt(g · h)", grund: "Der Faktor 2 steht vor der Wurzel. Gehört er nicht mit unter die Wurzel?" }], undefined, "Die potenzielle Energie oben wird zur Bewegungsenergie unten: $m g h = \\frac{1}{2} m v^{2}$. Die Masse kürzt sich."),
      antwort: "Die Geschwindigkeit unten beträgt {wert}.", zusammen: true, antwortsatz: false,
    }, 1, rng);
    a.steps = [BILANZ_HOCH(rng), ...a.steps];
    return a;
  }
  if (level === 2) {
    const v = pick(rng, [5, 10, 15, 20, 25, 30]);
    const x = pick(rng, [
      { k: "Achterbahn", t: (vv: string) => `Ein Achterbahnwagen soll am tiefsten Punkt die Geschwindigkeit ${vv} erreichen. Er startet ohne Antrieb aus der Ruhe.` },
      { k: "Pendel", t: (vv: string) => `Eine Pendelkugel soll im tiefsten Punkt die Geschwindigkeit ${vv} haben. Sie wird aus der Ruhe losgelassen.` },
      { k: "Rampe", t: (vv: string) => `Ein Wagen soll am Ende einer reibungsfreien Rampe die Geschwindigkeit ${vv} haben. Er startet aus der Ruhe.` },
      { k: "Skatebahn", t: (vv: string) => `Ein Skater soll unten in der Halfpipe mit ${vv} ankommen. Er startet aus der Ruhe.` },
      { k: "Stausee", t: (vv: string) => `Wasser fällt aus einem Stausee durch ein Rohr und soll unten mit ${vv} ankommen. Es startet in Ruhe.` },
    ]);
    const a = rechne({
      kontext: x.k, aufgabe: `${x.t(zg(v, "m/s"))} Reibung wird vernachlässigt, es gilt ${zg(10, "m/s²", "g")}. Aus welcher Höhe muss der Start erfolgen?`,
      gegeben: [G("v", "Geschwindigkeit unten", v, "m/s"), G("g", "Fallbeschleunigung", 10, "m/s²")], gesucht: ["h", "Starthöhe", "m", { units: ["m", "m/s", "J", "N"] }],
      formel: F("h = v² : (2 · g)", "v^2/(2*g)", ["h", "v", "g"], [{ gleichung: "h = v : (2 · g)", grund: "Die Geschwindigkeit steht im Quadrat." }, { gleichung: "h = v² · g : 2", grund: "Je größer $g$, desto kleiner ist die nötige Höhe. $g$ steht im Nenner." }, { gleichung: "h = 2 · g : (v²)", grund: "Zähler und Nenner sind vertauscht. Muss man für eine größere Geschwindigkeit höher oder tiefer starten?" }, { gleichung: "h = v² · g : (2 · g)", grund: "$g$ steht hier im Zähler und im Nenner und kürzt sich weg. Wo gehört $g$ hin?" }], undefined, "Welche Energie hat der Körper oben, welche unten? Was gilt ohne Reibung für beide?"),
      antwort: "Der Start muss in {wert} Höhe erfolgen.", zusammen: true,
    }, 2, rng);
    a.steps = [BILANZ_HOCH(rng), ...a.steps];
    return a;
  }
  if (rng() < 0.6) {
    const v0 = pick(rng, [2, 3, 4, 5, 8, 10]), h = pick(rng, [5, 10, 15, 20, 30]);
    const x = pick(rng, [{ k: "Ball", t: "Ein Ball wird von einer Brücke mit der Geschwindigkeit" }, { k: "Stein", t: "Ein Stein wird von einem Turm mit der Geschwindigkeit" }, { k: "Kugel", t: "Eine Kugel wird von einem Balkon mit der Geschwindigkeit" }, { k: "Ski", t: "Ein Skifahrer fährt an einer Kante mit der Geschwindigkeit" }]);
    const a = rechne({
      kontext: x.k, aufgabe: `${x.t} ${zg(v0, "m/s")} (in beliebiger Richtung) in ${zg(h, "m")} Höhe losgeschickt. Der Luftwiderstand wird vernachlässigt, es gilt ${zg(9.81, "m/s²", "g")}. Mit welchem Betrag der Geschwindigkeit erreicht er den Boden?`.replace(" er den", x.k === "Kugel" ? " sie den" : " er den"),
      gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "m/s"), G("h", "Höhe", h, "m"), G("g", "Fallbeschleunigung", 9.81, "m/s²")], gesucht: ["v", "Geschwindigkeit am Boden", "m/s", { units: ["m/s", "km/h", "J", "m"] }],
      formel: F("v = sqrt(v₀² + 2 · g · h)", "sqrt(v₀^2+2*g*h)", ["v", "v₀", "g", "h"], [{ gleichung: "v = v₀ + sqrt(2 · g · h)", grund: "Die Energien werden addiert, nicht die Geschwindigkeiten: $\\frac{1}{2} m v^{2} = \\frac{1}{2} m v_0^{2} + m g h$." }, { gleichung: "v = sqrt(2 · g · h)", grund: "Das gilt ohne Anfangsgeschwindigkeit. Hier hat der Körper schon Bewegungsenergie." }, { gleichung: "v = sqrt(v₀ + 2 · g · h)", grund: "Die Anfangsgeschwindigkeit steht im Quadrat: $v_0^{2}$, nicht $v_0$." }, { gleichung: "v = sqrt(2 · g · h) + v₀", grund: "Die Geschwindigkeiten werden nicht addiert. Erst die Energien addieren, dann die Wurzel ziehen." }], undefined, "Anfangsenergie: $E_{kin,0} + E_{pot}$. Endenergie: $E_{kin}$ am Boden."),
      antwort: "Die Geschwindigkeit am Boden beträgt {wert}.", zusammen: true,
    }, 3, rng);
    a.steps = [bilanzSchritt(rng, "$\\frac{1}{2} m v_0^{2} + m \\cdot g \\cdot h = \\frac{1}{2} m v^{2}$", [
      { text: "$\\frac{1}{2} m v_0^{2} + m \\cdot g \\cdot h = m \\cdot v^{2}$", grund: "Der Faktor ½ fehlt auf der rechten Seite. Die Bewegungsenergie am Boden ist $\\frac{1}{2} m v^{2}$." },
      { text: "$m \\cdot g \\cdot h = \\frac{1}{2} m v^{2}$", grund: "Die Anfangsgeschwindigkeit fehlt. Der Körper hat schon am Start Bewegungsenergie." },
      { text: "$\\frac{1}{2} m v_0^{2} + m \\cdot g \\cdot h = \\frac{1}{2} m v_0^{2}$", grund: "Rechts steht die Anfangsenergie, nicht die Energie am Boden." },
      { text: "$\\frac{1}{2} m v_0^{2} + m \\cdot g \\cdot h = \\frac{1}{2} m v^{2} + m \\cdot g \\cdot h$", grund: "Die Höhenenergie steht auf beiden Seiten. Am Boden ist die Höhe null." },
    ], "Am Start hat der Körper Bewegungsenergie und potenzielle Energie. Am Boden ist die Höhe null.", "Die Summe aus Anfangsbewegungsenergie und potenzieller Energie ist gleich der Bewegungsenergie am Boden."), ...a.steps];
    return a;
  }
  const r = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
  const x = pick(rng, [{ k: "Looping", t: "Eine Achterbahn soll einen Looping" }, { k: "Kugelbahn", t: "Eine Kugel soll auf einer Kugelbahn einen Looping" }, { k: "Stuntshow", t: "Ein Stuntfahrer soll einen Looping" }, { k: "Murmelbahn", t: "Eine Murmel soll auf der Bahn einen Looping" }]);
  const a = rechne({
    kontext: x.k, aufgabe: `${x.t} mit dem Radius ${zg(r, "m")} (reibungsfrei, ohne Antrieb) gerade noch durchlaufen, ohne oben die Schiene zu verlassen. Wie hoch muss der Start über dem tiefsten Punkt mindestens sein?`.replace("ihre Starthöhe", "die Starthöhe"),
    gegeben: [G("r", "Radius des Loopings", r, "m")], gesucht: ["h", "Mindesthöhe", "m", { units: ["m", "m/s", "J", "N"] }],
    formel: F("h = 2,5 · r", "2.5*r", ["h", "r"], [{ gleichung: "h = 2 · r", grund: "Oben im Looping braucht der Körper noch Geschwindigkeit. Die Mindesthöhe ist größer als der Durchmesser." }, { gleichung: "h = r", grund: "Der höchste Punkt des Loopings liegt bei 2 · r. Der Start muss noch höher liegen." }, { gleichung: "h = 5 · r", grund: "Zum Durchmesser $2r$ kommt nur die Höhe für die Mindestgeschwindigkeit oben dazu. Ist das wirklich noch einmal so viel?" }], undefined, "Oben im Looping braucht der Wagen eine Mindestgeschwindigkeit. Setze die Energie am Start gleich der Energie oben."),
    antwort: "Der Start muss mindestens {wert} hoch liegen.", zusammen: true,
  }, 3, rng);
  a.steps = [bilanzSchritt(rng, "$m \\cdot g \\cdot h = m \\cdot g \\cdot 2r + \\frac{1}{2} m v^{2}$", [
    { text: "$m \\cdot g \\cdot h = m \\cdot g \\cdot r + \\frac{1}{2} m v^{2}$", grund: "Der höchste Punkt liegt bei $2r$, nicht bei $r$." },
    { text: "$m \\cdot g \\cdot h = \\frac{1}{2} m v^{2}$", grund: "Oben hat der Wagen auch potenzielle Energie. Sie fehlt in der Bilanz." },
    { text: "$m \\cdot g \\cdot h = m \\cdot g \\cdot 2r$", grund: "Dann wäre der Wagen oben ohne Geschwindigkeit. Er würde die Schiene verlassen." },
    { text: "$m \\cdot g \\cdot h = m \\cdot g \\cdot 2r + \\frac{1}{2} m v^{2} + m \\cdot g \\cdot h$", grund: "Die Höhenenergie steht auf beiden Seiten. Am Start ist die Höhe $h$, oben nur $2r$." },
  ], "Der höchste Punkt des Loopings liegt $2r$ über dem tiefsten Punkt. Dort braucht der Wagen noch eine Mindestgeschwindigkeit.", "Die Energie am Start ist gleich der Summe aus potenzieller Energie und Bewegungsenergie am höchsten Punkt."), ...a.steps];
  return a;
}
export const emechErhaltungRechnen: BlockDef = block("emech-erhaltung-rechnen", erhaltungRechnen, { 3: "wtr" });

// ---------------------------------------------------------------------------

const BILANZ_SZENEN = [
  { k: "Ball", w: "Ein Ball", pron: "er", m: [0.5, 1, 2], h0: [10, 20, 40] },
  { k: "Skater", w: "Ein Skater", pron: "er", m: [50, 60, 80], h0: [2, 3, 4] },
  { k: "Achterbahn", w: "Ein Achterbahnwagen", pron: "er", m: [400, 500, 600], h0: [10, 20, 30] },
  { k: "Kugel", w: "Eine Kugel", pron: "sie", m: [0.2, 0.5, 1], h0: [4, 8, 12] },
  { k: "Pendel", w: "Eine Pendelkugel", pron: "sie", m: [0.5, 1, 2], h0: [0.2, 0.4, 0.8] },
];
const BRUECHE = [
  { f: 0.1, ep: "\\frac{1}{10}", ek: "\\frac{9}{10}" },
  { f: 0.2, ep: "\\frac{1}{5}", ek: "\\frac{4}{5}" },
  { f: 0.25, ep: "\\frac{1}{4}", ek: "\\frac{3}{4}" },
  { f: 0.3, ep: "\\frac{3}{10}", ek: "\\frac{7}{10}" },
  { f: 0.4, ep: "\\frac{2}{5}", ek: "\\frac{3}{5}" },
  { f: 0.5, ep: "\\frac{1}{2}", ek: "\\frac{1}{2}" },
  { f: 0.6, ep: "\\frac{3}{5}", ek: "\\frac{2}{5}" },
  { f: 0.75, ep: "\\frac{3}{4}", ek: "\\frac{1}{4}" },
  { f: 0.8, ep: "\\frac{4}{5}", ek: "\\frac{1}{5}" },
  { f: 0.9, ep: "\\frac{9}{10}", ek: "\\frac{1}{10}" },
];
function energiebilanz(level: Level, rng: Rng): Gen {
  const x = pick(rng, BILANZ_SZENEN);
  const m = pick(rng, x.m), h0 = pick(rng, x.h0);
  const E0 = rund(m * 10 * h0, 6);
  const verb = x.k === "Pendel" ? "wird losgelassen und schwingt nach unten" : x.k === "Kugel" ? "rollt aus der Ruhe eine Bahn nach unten" : x.k === "Achterbahn" ? "rollt ohne Antrieb nach unten" : x.k === "Skater" ? "rollt aus der Ruhe in einer Halfpipe nach unten" : "fällt aus der Ruhe nach unten";
  const intro = `${x.w} (${zg(m, "kg")}) ${verb}. Der Anfangspunkt liegt ${zg(h0, "m")} über dem tiefsten Punkt (Bezugsniveau). Rechne mit ${zg(10, "N/kg", "g")}.`;
  if (level === 1) {
    const bruch = pick(rng, BRUECHE);
    const txt = (o: { ep: string; ek: string }) => `Die potenzielle Energie ist $${o.ep}$ der Gesamtenergie, die Bewegungsenergie $${o.ek}$.`;
    const falsch = sample(rng, BRUECHE.filter((o) => o !== bruch), 3).map((o) => ({
      text: txt(o),
      grund: `„Die potenzielle Energie ist $${o.ep}$“ passt nicht: Bei der Höhe ${zg(rund(h0 * bruch.f, 6), "m")} ist sie $${bruch.ep}$ der Gesamtenergie, nicht $${o.ep}$.`,
    }));
    falsch.push({ text: "Durch Reibung wird ein Teil zu thermischer Energie, die Summe aus potenzieller und Bewegungsenergie ist kleiner.", grund: "Reibung wird hier vernachlässigt. Bleibt die Summe aus potenzieller und Bewegungsenergie dann gleich?" });
    return {
      intro: text(`${intro} Die Gesamtenergie ist ${zg(E0, "J")}. Reibung wird vernachlässigt.`),
      steps: [schritt(`${x.pron === "er" ? "Er" : "Sie"} befindet sich jetzt in ${zg(rund(h0 * bruch.f, 6), "m")} Höhe über dem tiefsten Punkt. Was gilt für die Energie?`, [wahl(rng, txt(bruch), falsch)], "Die Gesamtenergie bleibt gleich. Was ist die potenzielle Energie in dieser Höhe im Vergleich zur Höhe am Anfang?", `Die potenzielle Energie ist proportional zur Höhe: $h = ${texZahl(rund(h0 * bruch.f, 6))}\\,\\mathsf{m}$ von $h_0 = ${texZahl(h0)}\\,\\mathsf{m}$, also $${bruch.ep}$ der Gesamtenergie. Der Rest ist Bewegungsenergie.`)],
      context: x.k,
    };
  }
  if (level === 2) {
    const zeilen = pick(rng, [[0.75, 0.5, 0.25], [0.5, 0.25, 0], [0.75, 0.25, 0]]);
    return {
      intro: text(`${intro} Reibung wird vernachlässigt. Die Gesamtenergie beträgt ${zg(E0, "J")}.`),
      steps: [schritt("Ergänze die Tabelle für die drei Stellen.", [
        tabelle(["Höhe $h$ in $\\mathsf{m}$", "$E_{pot}$ in $\\mathsf{J}$", "$E_{kin}$ in $\\mathsf{J}$", "$E_{ges}$ in $\\mathsf{J}$"], zeilen.map((f) => {
          const ep = rund(E0 * f, 6), ek = rund(E0 - ep, 6);
          return [[zahlText(h0 * f)], [zahlGap(ep, { unit: "J" })], [zahlGap(ek, { unit: "J" })], [zahlText(E0)]];
        }), true),
      ], "Die potenzielle Energie ist $m \\cdot g \\cdot h$. Die Summe beider Energien bleibt gleich der Gesamtenergie.", zeilen.map((f) => `$h = ${texZahl(rund(h0 * f, 6))}\\,\\mathsf{m}$: $E_{pot} = ${texZahl(rund(E0 * f, 6))}\\,\\mathsf{J}$, $E_{kin} = ${texZahl(rund(E0 - E0 * f, 6))}\\,\\mathsf{J}$`).join("\n"))],
      context: x.k,
    };
  }
  // Stufe 3: mit Reibung. Die Bewegungsenergie ist der Rest nach potenzieller Energie und Reibungsverlust.
  const [frac, f2] = pick(rng, [[0.2, 0.5], [0.2, 0.6], [0.25, 0.5], [0.25, 0.6], [0.3, 0.4], [0.3, 0.5], [0.4, 0.3], [0.4, 0.4]]);
  const ekEnd = rund(E0 * (1 - frac - f2), 6);
  const epEnd = rund(E0 * f2, 6);
  const therm = rund(E0 * frac, 6);
  return {
    intro: text(`${intro} Diesmal gibt es Reibung. An der betrachteten Stelle in ${zg(rund(h0 * f2, 6), "m")} Höhe hat ${x.pron === "er" ? "er" : "sie"} die Bewegungsenergie ${zg(ekEnd, "J")}. Am Anfang ruhte ${x.pron === "er" ? "er" : "sie"}.`),
    steps: [schritt("Ergänze die Energien an der betrachteten Stelle.", [
      tabelle(["Energieart", "Anfang", "an der Stelle"], [
        [["potenzielle Energie $E_{pot}$"], [zg(E0, "J")], [zahlGap(epEnd, { unit: "J" })]],
        [["Bewegungsenergie $E_{kin}$"], [zg(0, "J")], [zg(ekEnd, "J")]],
        [["thermische Energie $E_{th}$"], [zg(0, "J")], [zahlGap(therm, { unit: "J" })]],
        [["Summe"], [zg(E0, "J")], [zg(E0, "J")]],
      ], true),
    ], "Die Summe aller Energien bleibt gleich. Die potenzielle Energie ist $m \\cdot g \\cdot h$, die thermische Energie ist der Rest.", `$E_{pot} = ${texZahl(epEnd)}\\,\\mathsf{J}$, $E_{th} = ${texZahl(E0)}\\,\\mathsf{J} - ${texZahl(epEnd)}\\,\\mathsf{J} - ${texZahl(ekEnd)}\\,\\mathsf{J} = ${texZahl(therm)}\\,\\mathsf{J}$`)],
    context: x.k,
  };
}
export const emechEnergiebilanz: BlockDef = block("emech-energiebilanz", energiebilanz);

// ---------------------------------------------------------------------------

const REIBUNG_1: Frage[] = [
  { kontext: "Skatepark", frage: "Eine Skaterin rollt in einer Halfpipe nach unten und auf der anderen Seite nicht ganz so hoch hinauf. Welche Aussage stimmt?", richtig: "Die mechanische Energie wird durch Reibung teilweise in thermische Energie umgewandelt.", falsche: [{ text: "Ein Teil der mechanischen Energie ist verschwunden und nicht mehr auffindbar.", grund: "„Ein Teil der mechanischen Energie ist verschwunden“ würde den Energieerhaltungssatz verletzen. Energie wird umgewandelt, nicht vernichtet." }, { text: "Die Skaterin hat beim Hochfahren einen Teil ihrer Masse an die Bahn abgegeben.", grund: "„Die Skaterin hat Masse abgegeben“ erklärt die geringere Höhe nicht. Die Masse bleibt gleich, die Energie wird umgewandelt." }, { text: "Die mechanische Energie wurde durch die Reibung vollständig zerstört und ist verloren.", grund: "„Die mechanische Energie wurde zerstört“ ist falsch. Energie kann nicht zerstört werden, sie wird in thermische Energie umgewandelt." }, { text: "Die Gewichtskraft der Skaterin hat auf dem Weg nach oben immer weiter abgenommen.", grund: "„Die Gewichtskraft hat abgenommen“ stimmt nicht. Die Gewichtskraft bleibt gleich, die Reibung wandelt Energie um." }, { text: "Die Gesamtenergie des Systems ist durch die Reibung dauerhaft kleiner geworden.", grund: "„Die Gesamtenergie ist kleiner geworden“ ist falsch. Die Gesamtenergie bleibt gleich, nur die mechanische Energie nimmt ab." }], hinweis: "Wohin geht die Energie bei Reibung?", erklaerung: "Die mechanische Energie nimmt ab, aber die Summe aller Energiearten bleibt gleich. Rollen und Reibung erwärmen Bahn und Rollen." },
  { kontext: "Bremsen", frage: "Ein Auto bremst bis zum Stillstand. Wohin ist seine Bewegungsenergie gegangen?", richtig: "Sie wurde in thermische Energie der Bremsen, Reifen und Straße umgewandelt.", falsche: [{ text: "Sie ist beim Bremsen vollständig verschwunden und nicht mehr da.", grund: "„Sie ist verschwunden“ verletzt den Energieerhaltungssatz. Die Bewegungsenergie wird in thermische Energie umgewandelt." }, { text: "Sie steckt jetzt als Bewegungsenergie in der Straße und bewegt sie.", grund: "„Sie steckt als Bewegungsenergie in der Straße“ ist falsch. Die Straße bewegt sich nicht, sie erwärmt sich." }, { text: "Sie wurde beim Bremsen in Höhenenergie des Autos umgewandelt.", grund: "„Sie wurde in Höhenenergie umgewandelt“ passt nicht. Beim Bremsen entsteht thermische Energie, keine Höhenenergie." }, { text: "Sie steckt jetzt in der Gewichtskraft des Autos und der Straße.", grund: "„Sie steckt in der Gewichtskraft“ ist falsch. Die Gewichtskraft ist keine Energieform." }, { text: "Sie wurde durch die Reibung vollständig zerstört und ist verloren.", grund: "„Sie wurde zerstört“ ist falsch. Energie wird umgewandelt, nicht zerstört." }], hinweis: "Welche Teile werden beim Bremsen warm?", erklaerung: "Beim Bremsen wird Bewegungsenergie durch Reibung in thermische Energie umgewandelt." },
  { kontext: "Pendel", frage: "Ein Pendel schwingt nach und nach immer weniger hoch. Was passiert mit der Energie?", richtig: "Die mechanische Energie wird durch Reibung in thermische Energie umgewandelt.", falsche: [{ text: "Die Gesamtenergie des Pendels nimmt mit jeder Schwingung immer weiter ab.", grund: "„Die Gesamtenergie nimmt ab“ ist falsch. Die Gesamtenergie bleibt gleich, die mechanische Energie wird weniger." }, { text: "Das Pendel gibt seine Energie nach und nach ab, sie ist dann nicht mehr da.", grund: "„Sie ist dann nicht mehr da“ ist falsch. Die Energie steckt danach als thermische Energie in der Umgebung." }, { text: "Die Energie wird unsichtbar und ist für uns nicht mehr messbar.", grund: "„Die Energie wird unsichtbar“ beschreibt keine Energieform. Sie wird in thermische Energie umgewandelt." }, { text: "Die Gewichtskraft auf das Pendel wird mit der Zeit immer kleiner.", grund: "„Die Gewichtskraft wird kleiner“ stimmt nicht. Die Gewichtskraft bleibt gleich, die Reibung bremst das Pendel." }, { text: "Die Masse des Pendels wird mit jeder Schwingung ein wenig kleiner.", grund: "„Die Masse wird kleiner“ ist falsch. Die Masse bleibt gleich." }], hinweis: "Wohin geht die Energie, wenn die Schwingung kleiner wird?", erklaerung: "Die mechanische Energie sinkt, die thermische Energie der Umgebung steigt um denselben Betrag." },
  { kontext: "Gültigkeit", frage: "Wann gilt „Höhenenergie plus Bewegungsenergie bleibt gleich“?", richtig: "Wenn keine Reibung und kein Luftwiderstand wirken.", falsche: [{ text: "Immer.", grund: "„Immer“ ist falsch. Mit Reibung wird ein Teil der mechanischen Energie in thermische Energie umgewandelt." }, { text: "Nur bei Körpern mit großer Masse.", grund: "„Nur bei großer Masse“ ist falsch. Die Masse kürzt sich in der Energiebilanz oft heraus." }, { text: "Nur wenn der Körper ruht.", grund: "„Nur wenn der Körper ruht“ ist falsch. Dann gibt es keine Bewegungsenergie zu bilanzieren." }, { text: "Nur wenn die Geschwindigkeit konstant ist.", grund: "„Nur bei konstanter Geschwindigkeit“ ist falsch. Die Bilanz gilt auch, wenn sich die Geschwindigkeit ändert." }, { text: "Nur im luftleeren Raum, aber nicht ohne Reibung.", grund: "„Nur im luftleeren Raum, aber nicht ohne Reibung“ ist widersprüchlich. Es muss beides fehlen: Luftwiderstand und Reibung." }], hinweis: "Welche Energiearten kommen bei Reibung dazu?", erklaerung: "Mit Reibung wird auch thermische Energie gebildet. Dann bleibt nur die Summe aller Energiearten gleich." },
  { kontext: "Rutsche", frage: "Zwei gleiche Kinder rutschen die gleiche Rutsche herunter. Kind A rutscht auf Holz, Kind B auf nassem Plastik. Unten ist B schneller. Warum?", richtig: "Bei A wird mehr mechanische Energie durch Reibung in thermische Energie umgewandelt.", falsche: [{ text: "B hat mehr Masse als A und wird deshalb auf der Rutsche schneller.", grund: "„B hat mehr Masse“ ist falsch. Die Kinder sind gleich." }, { text: "A hat am Start weniger Höhenenergie als B und ist deshalb unten langsamer.", grund: "„A hat weniger Höhenenergie“ ist falsch. Beide starten oben an derselben Rutsche." }, { text: "Bei B entsteht mehr thermische Energie, deshalb ist B unten deutlich schneller.", grund: "„Bei B entsteht mehr thermische Energie“ ist falsch. B ist schneller, also wurde bei B weniger mechanische Energie umgewandelt." }, { text: "Bei A ist die Gewichtskraft kleiner, deshalb wird A weniger beschleunigt.", grund: "„Bei A ist die Gewichtskraft kleiner“ ist falsch. Die Kinder sind gleich schwer." }, { text: "Bei A wird ein Teil der Energie vernichtet, deshalb fehlt sie unten als Bewegungsenergie.", grund: "„Bei A wird Energie vernichtet“ ist falsch. Energie wird umgewandelt, nicht vernichtet." }], hinweis: "Vergleiche die Reibung bei beiden Kindern.", erklaerung: "Beide haben oben dieselbe potenzielle Energie. Je mehr Reibung, desto mehr davon wird zu thermischer Energie." },
  { kontext: "Aufprall", frage: "Ein Ball fällt, prallt auf den Boden und springt nicht mehr so hoch. Was ist mit der Energie geschehen?", richtig: "Ein Teil der mechanischen Energie wurde beim Verformen zu thermischer Energie.", falsche: [{ text: "Ein Teil der mechanischen Energie ist beim Aufprall zerstört worden und verloren.", grund: "„Ein Teil der Energie ist zerstört worden“ ist falsch. Energie wird umgewandelt, nicht zerstört." }, { text: "Der Ball hat beim Aufprall einen Teil seiner Masse an den Boden verloren.", grund: "„Der Ball hat weniger Masse“ ist falsch. Die Masse bleibt gleich." }, { text: "Die Gewichtskraft auf den Ball wurde beim Aufprall dauerhaft kleiner.", grund: "„Die Gewichtskraft wurde kleiner“ stimmt nicht. Die Gewichtskraft bleibt gleich." }, { text: "Die Energie ist im Boden vollständig verschwunden und nicht mehr auffindbar.", grund: "„Die Energie ist im Boden verschwunden“ ist falsch. Sie steckt als thermische Energie in Ball und Boden." }, { text: "Ein Teil der mechanischen Energie ist beim Aufprall verloren gegangen.", grund: "„Ein Teil der Energie ist verloren gegangen“ ist falsch. Energie wird umgewandelt, nicht vernichtet." }], hinweis: "Welche Teile werden beim Verformen warm?", erklaerung: "Verformen von Ball und Boden erzeugt thermische Energie. Dadurch steht weniger Energie für die Höhe zur Verfügung." },
  { kontext: "Feder", frage: "Eine gespannte Feder schießt eine Kugel nach oben. Am höchsten Punkt ist die Kugel langsamer als direkt nach dem Abschuss. Wohin ist die Energie gegangen?", richtig: "Die Spannenergie der Feder wurde in potenzielle Energie der Kugel umgewandelt.", falsche: [{ text: "Die Energie ist beim Abschuss vollständig verschwunden und nicht mehr auffindbar.", grund: "„Die Energie ist verschwunden“ ist falsch. Sie steckt jetzt als potenzielle Energie in der Kugel." }, { text: "Die Kugel hat beim Abschuss einen Teil ihrer Masse an die Feder verloren.", grund: "„Die Kugel hat Masse verloren“ ist falsch. Die Masse bleibt gleich." }, { text: "Die Feder hat beim Abschuss einen Teil der Energie vollständig zerstört.", grund: "„Die Feder hat Energie zerstört“ ist falsch. Energie wird umgewandelt, nicht zerstört." }, { text: "Die Energie steckt jetzt in der Gewichtskraft der Kugel und der Feder.", grund: "„Die Energie steckt in der Gewichtskraft“ ist falsch. Die Gewichtskraft ist keine Energieform." }], hinweis: "Welche Energie hat die gespannte Feder? Welche Energie hat die Kugel am höchsten Punkt?", erklaerung: "Beim Abschuss wird die Spannenergie der Feder in Bewegungsenergie und dann in potenzielle Energie umgewandelt." },
  { kontext: "Wasserfall", frage: "Wasser fällt einen Wasserfall hinunter und erwärmt sich dabei leicht. Woher kommt die Erwärmung?", richtig: "Ein kleiner Teil der potenziellen Energie wird durch Reibung in thermische Energie umgewandelt.", falsche: [{ text: "Das Wasser hat auf dem Weg nach unten einen Teil seiner Masse an den Fels verloren.", grund: "„Das Wasser hat weniger Masse“ ist falsch. Die Masse bleibt gleich." }, { text: "Die Erwärmung kommt allein von der Sonne und nicht aus der Höhenenergie des Wassers.", grund: "„Die Erwärmung kommt von der Sonne“ ist falsch. Die Energie stammt aus der potenziellen Energie des Wassers." }, { text: "Die Gewichtskraft des Wassers erzeugt direkt die gesamte beobachtete Erwärmung.", grund: "„Die Gewichtskraft erzeugt Wärme“ ist ungenau. Die Reibung wandelt einen Teil der Energie in thermische Energie um." }, { text: "Die Bewegungsenergie wird auf dem Weg nach unten vollständig zu Wärme umgewandelt.", grund: "„Vollständig zu Wärme“ ist falsch. Ein großer Teil bleibt Bewegungsenergie." }], hinweis: "Welche Energie hat das Wasser oben, welche unten?", erklaerung: "Die potenzielle Energie wird überwiegend in Bewegungsenergie umgewandelt. Ein kleiner Teil geht durch Reibung in thermische Energie." },
];
function reibungVerlust(level: Level, rng: Rng): Gen {
  if (level === 1) return frage(REIBUNG_1, rng);
  const x = pick(rng, [
    { k: "Bremsung", w: "Ein Auto", pron: "es", m: [800, 1000, 1200, 1500], v1: [72, 90, 108, 126], v2: [0, 18, 36, 54], s: [80, 100, 150, 200] },
    { k: "Rutsche", w: "Ein Kind", pron: "es", m: [25, 30, 40], v1: [18, 21.6, 25.2], v2: [7.2, 10.8, 14.4], s: [3, 5, 8, 10, 15] },
    { k: "Fahrrad", w: "Eine Radfahrerin", pron: "sie", m: [60, 70, 80, 90], v1: [25.2, 28.8, 32.4, 36], v2: [10.8, 14.4, 18, 21.6], s: [10, 15, 20, 30, 40] },
    { k: "Güterzug", w: "Ein Güterzug", pron: "er", m: [200000, 400000, 600000], v1: [72, 90, 108], v2: [36, 54, 72], s: [500, 800, 1000, 1200, 1500] },
    { k: "Skatepark", w: "Ein Skater", pron: "er", m: [50, 60, 80], v1: [18, 21.6, 25.2], v2: [7.2, 10.8, 14.4], s: [5, 8, 10, 15, 20] },
  ]);
  const m = pick(rng, x.m);
  const v1k = pick(rng, x.v1);
  const v2k = pick(rng, x.v2.filter((v) => v < v1k));
  if (level === 2) {
    const g = rechne({
      kontext: x.k, aufgabe: `${x.w} (${zg(m, "kg")}) wird durch Reibung von ${zg(v1k, "km/h")} auf ${zg(v2k, "km/h")} abgebremst. Wie viel mechanische Energie wird dabei in thermische Energie umgewandelt?`,
      gegeben: [G("m", "Masse", m, "kg"), G("v₁", "Anfangsgeschwindigkeit", v1k / 3.6, "m/s"), G("v₂", "Endgeschwindigkeit", v2k / 3.6, "m/s")], gesucht: ["E_th", "umgewandelte Energie", "J", { units: ["J", "kJ", "N", "kg"], stellen: 3 }],
      formel: F("E_th = ½ · m · (v₁² − v₂²)", "m*(v₁^2-v₂^2)/2", ["E_th", "m", "v₁", "v₂"], [{ gleichung: "E_th = ½ · m · (v₁ − v₂)²", grund: "Es ist die Differenz der Bewegungsenergien. Die Geschwindigkeiten werden erst quadriert und dann subtrahiert." }, { gleichung: "E_th = ½ · m · (v₁² + v₂²)", grund: "Die Energie, die umgewandelt wird, ist der Unterschied der Bewegungsenergien, also eine Differenz." }, { gleichung: "E_th = m · (v₁² − v₂²)", grund: "Der Faktor ½ der Bewegungsenergie fehlt." }, { gleichung: "E_th = ½ · m · (v₁² − v₂²) + m · g · h", grund: "Die Höhenenergie gehört hier nicht dazu. Auf der Strecke ändert sich die Höhe nicht." }], undefined, "Anfangs- minus Endenergie: $E_{kin,1} - E_{kin,2}$."),
      antwort: "Es werden {wert} in thermische Energie umgewandelt.",
    }, 2, rng);
    g.steps = [vorabUmrechnen([{ symbol: "v₁", wert: v1k, von: "km/h", nach: "m/s" }, { symbol: "v₂", wert: v2k, von: "km/h", nach: "m/s" }]), ...g.steps];
    return g;
  }
  const s = pick(rng, x.s);
  const g3 = rechne({
    kontext: x.k, aufgabe: `${x.w} (${zg(m, "kg")}) wird auf einer Strecke von ${zg(s, "m")} durch Reibung von ${zg(v1k, "km/h")} auf ${zg(v2k, "km/h")} abgebremst. Wie groß ist die Reibungskraft im Mittel?`,
    gegeben: [G("m", "Masse", m, "kg"), G("v₁", "Anfangsgeschwindigkeit", v1k / 3.6, "m/s"), G("v₂", "Endgeschwindigkeit", v2k / 3.6, "m/s"), G("s", "Bremsstrecke", s, "m")], gesucht: ["F_R", "mittlere Reibungskraft", "N", { units: ["N", "kN", "J", "kg"], stellen: 3 }],
    formel: F("F_R = m · (v₁² − v₂²) : (2 · s)", "m*(v₁^2-v₂^2)/(2*s)", ["F_R", "m", "v₁", "v₂", "s"], [{ gleichung: "F_R = m · (v₁² − v₂²) : s", grund: "Der Faktor 2 fehlt: Die Bewegungsenergie hat den Faktor ½. Aus $F_R \\cdot s = \\frac{1}{2} m (v_1^{2} - v_2^{2})$ folgt der Faktor 2 im Nenner." }, { gleichung: "F_R = (v₁² − v₂²) : (2 · s)", grund: "Die Masse fehlt. Die Bewegungsenergie hängt von der Masse ab." }, { gleichung: "F_R = m · (v₁ − v₂)² : (2 · s)", grund: "Die Geschwindigkeiten werden erst quadriert und dann subtrahiert, nicht umgekehrt." }, { gleichung: "F_R = m · (v₁² − v₂²) : (2 · s) + m · g · h", grund: "Die Höhenenergie gehört nicht zur Reibungsarbeit. Auf der Strecke ändert sich die Höhe nicht." }], undefined, "Die Reibungsarbeit $F_R \\cdot s$ ist so groß wie die Abnahme der Bewegungsenergie."),
    antwort: "Die mittlere Reibungskraft beträgt {wert}.",
  }, 3, rng);
  g3.steps = [vorabUmrechnen([{ symbol: "v₁", wert: v1k, von: "km/h", nach: "m/s" }, { symbol: "v₂", wert: v2k, von: "km/h", nach: "m/s" }]), ...g3.steps];
  return g3;
}
export const emechReibungVerlust: BlockDef = block("emech-reibung-verlust", reibungVerlust, { 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

const VERSUCHE: VersuchSpec[] = [
  { frage: "Gilt der Energieerhaltungssatz für eine Kugel, die eine Rampe hinabrollt?", phasen: ["Frage: Entspricht die Bewegungsenergie unten der Abnahme der potenziellen Energie?", "Vermutung: Beide Energien sind etwa gleich groß.", "Aufbau: Rampe mit Lichtschranke am unteren Ende, Maßband für die Höhe.", "Durchführung: Kugel aus verschiedenen Höhen loslassen, Höhe und Geschwindigkeit messen.", "Auswertung: Beide Energien berechnen und vergleichen."], veraendern: "die Starthöhe", messen: "die Geschwindigkeit unten", gleich: ["die Masse der Kugel", "die Neigung der Rampe", "die Position der Lichtschranke", "die Art der Kugel"], geraete: [{ groesse: "Höhe und Rampenlänge", geraet: "Maßband" }, { groesse: "Geschwindigkeit", geraet: "Lichtschranke mit Zeitmessung" }, { groesse: "Masse", geraet: "Waage" }], extraGeraete: ["Thermometer", "Federwaage"] },
  { frage: "Hängt die Geschwindigkeit eines Pendels im tiefsten Punkt von der Auslenkung ab?", phasen: ["Frage: Wie hängt die Geschwindigkeit im tiefsten Punkt von der Anfangshöhe ab?", "Vermutung: Je höher der Start, desto schneller unten.", "Aufbau: Fadenpendel mit Lichtschranke im tiefsten Punkt.", "Durchführung: Pendel aus verschiedenen Höhen loslassen, Geschwindigkeit messen.", "Auswertung: Geschwindigkeit gegen die Höhe auftragen."], veraendern: "die Anfangshöhe", messen: "die Geschwindigkeit im tiefsten Punkt", gleich: ["die Masse der Kugel", "die Länge des Fadens", "der Ort der Lichtschranke", "der Ort des Versuchs"], geraete: [{ groesse: "Höhe und Fadenlänge", geraet: "Maßband" }, { groesse: "Geschwindigkeit", geraet: "Lichtschranke mit Zeitmessung" }, { groesse: "Masse", geraet: "Waage" }], extraGeraete: ["Voltmeter", "Thermometer"] },
  { frage: "Wie viel mechanische Energie wandelt die Reibung auf einer Rutsche um?", phasen: ["Frage: Wie viel Bewegungsenergie fehlt unten gegenüber der Abnahme der potenziellen Energie?", "Vermutung: Je rauer die Rutsche, desto mehr fehlt.", "Aufbau: Rutsche mit Lichtschranke unten und Maßband.", "Durchführung: Gleichen Körper rutschen lassen, Höhe und Endgeschwindigkeit messen.", "Auswertung: Energien vergleichen und Differenz bestimmen."], veraendern: "die Oberfläche der Rutsche", messen: "die Endgeschwindigkeit", gleich: ["die Starthöhe", "die Masse des Körpers", "die Neigung der Rutsche", "der Startpunkt"], geraete: [{ groesse: "Höhe und Rutschenlänge", geraet: "Maßband" }, { groesse: "Geschwindigkeit", geraet: "Lichtschranke mit Zeitmessung" }, { groesse: "Masse", geraet: "Waage" }], extraGeraete: ["Voltmeter", "Federwaage"] },
  { frage: "Hängt die Geschwindigkeit eines Wagens am Ende der Bahn von der Starthöhe ab?", phasen: ["Frage: Wie ändert sich die Bewegungsenergie eines Wagens mit der Starthöhe?", "Vermutung: Doppelte Höhe bedeutet doppelte Bewegungsenergie.", "Aufbau: Schiefe Bahn mit Bewegungssensor.", "Durchführung: Wagen aus mehreren Höhen starten, Geschwindigkeit am Ende messen.", "Auswertung: Bewegungsenergie gegen Starthöhe auftragen."], veraendern: "die Starthöhe", messen: "die Geschwindigkeit am Ende der Bahn", gleich: ["die Masse des Wagens", "die Länge der Bahn", "die Reibung der Bahn", "der Ort des Sensors"], geraete: [{ groesse: "Höhe und Bahnlänge", geraet: "Maßband" }, { groesse: "Geschwindigkeit", geraet: "Bewegungssensor" }, { groesse: "Masse", geraet: "Waage" }], extraGeraete: ["Thermometer", "Amperemeter"] },
  { frage: "Hängt die Geschwindigkeit eines Wagens am Ende der Bahn von seiner Masse ab?", phasen: ["Frage: Wie ändert sich die Geschwindigkeit unten mit der Masse des Wagens?", "Vermutung: Die Masse kürzt sich in der Energiebilanz, die Geschwindigkeit bleibt gleich.", "Aufbau: Rampe mit Lichtschranke am unteren Ende.", "Durchführung: Wagen mit verschiedenen Massen aus gleicher Höhe starten, Geschwindigkeit messen.", "Auswertung: Geschwindigkeit gegen die Masse auftragen."], veraendern: "die Masse des Wagens", messen: "die Geschwindigkeit am Ende der Bahn", gleich: ["die Starthöhe", "die Neigung der Bahn", "die Länge der Bahn", "der Ort der Lichtschranke"], geraete: [{ groesse: "Höhe und Bahnlänge", geraet: "Maßband" }, { groesse: "Geschwindigkeit", geraet: "Lichtschranke mit Zeitmessung" }, { groesse: "Masse", geraet: "Waage" }], extraGeraete: ["Thermometer", "Voltmeter"] },
  { frage: "Hängt die Geschwindigkeit einer Pendelkugel im tiefsten Punkt von ihrer Masse ab?", phasen: ["Frage: Wie ändert sich die Geschwindigkeit im tiefsten Punkt mit der Masse der Kugel?", "Vermutung: Die Masse kürzt sich heraus, die Geschwindigkeit bleibt gleich.", "Aufbau: Fadenpendel mit Lichtschranke im tiefsten Punkt.", "Durchführung: Kugeln verschiedener Masse aus gleicher Höhe loslassen, Geschwindigkeit messen.", "Auswertung: Geschwindigkeit gegen die Masse auftragen."], veraendern: "die Masse der Pendelkugel", messen: "die Geschwindigkeit im tiefsten Punkt", gleich: ["die Anfangshöhe", "die Länge des Fadens", "der Ort der Lichtschranke", "der Ort des Versuchs"], geraete: [{ groesse: "Höhe und Fadenlänge", geraet: "Maßband" }, { groesse: "Geschwindigkeit", geraet: "Lichtschranke mit Zeitmessung" }, { groesse: "Masse", geraet: "Waage" }], extraGeraete: ["Voltmeter", "Thermometer"] },
  { frage: "Wie hängt die Geschwindigkeit einer Kugel nach dem Abschuss von der Federkonstante ab?", phasen: ["Frage: Wie ändert sich die Geschwindigkeit der Kugel mit der Federkonstante?", "Vermutung: Eine härtere Feder beschleunigt die Kugel stärker.", "Aufbau: Federpistole mit Lichtschranke, Maßband für die Spannung.", "Durchführung: Federn mit verschiedenen Konstanten bei gleicher Spannung verwenden, Geschwindigkeit messen.", "Auswertung: Geschwindigkeit gegen die Federkonstante auftragen."], veraendern: "die Federkonstante", messen: "die Geschwindigkeit der Kugel nach dem Abschuss", gleich: ["die Masse der Kugel", "die Spannung der Feder", "die Richtung des Schusses", "der Ort des Versuchs"], geraete: [{ groesse: "Federkonstante", geraet: "Kraftmesser und Maßband" }, { groesse: "Geschwindigkeit", geraet: "Lichtschranke mit Zeitmessung" }, { groesse: "Masse", geraet: "Waage" }], extraGeraete: ["Thermometer", "Voltmeter"] },
  { frage: "Wie hängt die Aufprallgeschwindigkeit eines Balls von der Fallhöhe ab?", phasen: ["Frage: Wie ändert sich die Geschwindigkeit kurz vor dem Aufprall mit der Fallhöhe?", "Vermutung: Aus der doppelten Fallhöhe folgt die Wurzel aus zwei mal so viel Energie.", "Aufbau: Fallstrecke mit Lichtschranke kurz über dem Boden.", "Durchführung: Ball aus verschiedenen Höhen fallen lassen, Geschwindigkeit kurz vor dem Aufprall messen.", "Auswertung: Geschwindigkeit gegen die Fallhöhe auftragen."], veraendern: "die Fallhöhe", messen: "die Geschwindigkeit kurz vor dem Aufprall", gleich: ["die Masse des Balls", "die Art des Balls", "die Unterlage", "der Ort des Versuchs"], geraete: [{ groesse: "Fallhöhe", geraet: "Maßband" }, { groesse: "Geschwindigkeit", geraet: "Lichtschranke mit Zeitmessung" }, { groesse: "Masse", geraet: "Waage" }], extraGeraete: ["Thermometer", "Federwaage"] },
];
interface PlanFrage {
  richtig: string;
  falsche: { text: string; grund: string }[];
  hinweis: string;
  erklaerung: string;
}
interface PlanFehler {
  k: string;
  situation: string;
  fehler: PlanFrage;
  korrektur: PlanFrage;
}
const PLAN_FEHLER: PlanFehler[] = [
  {
    k: "Fallzeit", situation: "Du willst prüfen, ob die Fallzeit von der Masse abhängt. Du lässt eine Metallkugel und ein Blatt Papier aus gleicher Höhe fallen.",
    fehler: { richtig: "Das Blatt wird stark gebremst.", falsche: [{ text: "Die Metallkugel ist zu schwer.", grund: "„Die Metallkugel ist zu schwer“ ist kein Fehler des Plans. Die Masse soll gerade verglichen werden." }, { text: "Die Fallhöhe ist zu klein.", grund: "„Die Fallhöhe ist zu klein“ trifft nicht zu. Die Höhe ist bei beiden gleich." }, { text: "Du misst die Zeit nicht.", grund: "„Du misst die Zeit nicht“ trifft nicht zu. Die Zeit ist die Messgröße." }, { text: "Der Versuch dauert für eine Messung zu lange.", grund: "„Der Versuch dauert zu lange“ ist kein Planfehler. Die Dauer ist hier nicht das Problem." }], hinweis: "Vergleiche die Form der beiden Körper.", erklaerung: "Das Blatt hat eine große Fläche und wird stark gebremst. Die Metallkugel ist kompakt." },
    korrektur: { richtig: "Nimm zwei Kugeln gleicher Form und Größe.", falsche: [{ text: "Nimm zwei Blätter Papier.", grund: "„Nimm zwei Blätter Papier“ ändert die Form nicht. Du brauchst gleiche Form und verschiedene Masse." }, { text: "Lass beide aus verschiedener Höhe fallen.", grund: "„Aus verschiedener Höhe“ ändert zwei Größen gleichzeitig." }, { text: "Miss nur die Metallkugel.", grund: "„Miss nur die Metallkugel“ lässt den Vergleich weg." }], hinweis: "Nur die Masse soll sich ändern.", erklaerung: "Zwei Kugeln gleicher Form und Größe unterscheiden sich nur in der Masse. So ist der Vergleich eindeutig." },
  },
  {
    k: "Starthöhe", situation: "Du willst prüfen, wie die Geschwindigkeit unten von der Starthöhe abhängt. Du veränderst die Höhe und die Masse des Wagens.",
    fehler: { richtig: "Du änderst zwei Größen gleichzeitig.", falsche: [{ text: "Die Geschwindigkeit ist zu groß.", grund: "„Die Geschwindigkeit ist zu groß“ ist kein Planfehler. Die Geschwindigkeit ist die Messgröße." }, { text: "Die Rampe ist zu steil.", grund: "„Die Rampe ist zu steil“ ist nicht das Problem. Zwei veränderte Größen verhindern den klaren Vergleich." }, { text: "Du brauchst keine Messung.", grund: "„Du brauchst keine Messung“ stimmt nicht. Ohne Messung gibt es keine Auswertung." }, { text: "Du misst die Geschwindigkeit am falschen Ort.", grund: "„Am falschen Ort messen“ ist nicht der Fehler. Zwei veränderte Größen verhindern den Vergleich." }], hinweis: "Welche Größen ändern sich in deinem Plan?", erklaerung: "Wenn sich Höhe und Masse gleichzeitig ändern, kannst du nicht sagen, welche Größe die Geschwindigkeit beeinflusst." },
    korrektur: { richtig: "Verändere nur die Starthöhe, nicht die Masse.", falsche: [{ text: "Verändere auch die Neigung.", grund: "„Verändere auch die Neigung“ ändert wieder zwei Größen." }, { text: "Nimm für jede Höhe einen anderen Wagen.", grund: "„Für jede Höhe einen anderen Wagen“ ändert die Masse mit." }, { text: "Miss die Höhe nicht.", grund: "„Miss die Höhe nicht“ lässt die veränderte Größe unbekannt." }], hinweis: "Eine Größe verändern, die anderen gleich halten.", erklaerung: "Nur die Starthöhe ändert sich. Die Masse bleibt gleich, deshalb ist der Vergleich eindeutig." },
  },
  {
    k: "Höhe messen", situation: "Du willst die Höhe einer Rampe mit dem Maßband messen. Du hältst das Maßband schräg.",
    fehler: { richtig: "Das Maßband steht schräg.", falsche: [{ text: "Das Maßband ist zu kurz.", grund: "„Das Maßband ist zu kurz“ ist nicht der Fehler. Schräg halten verfälscht die Höhe." }, { text: "Du misst in Metern.", grund: "„Du misst in Metern“ ist richtig. Meter ist die passende Einheit für eine Höhe." }, { text: "Die Rampe ist zu hoch.", grund: "„Die Rampe ist zu hoch“ beschreibt die Höhe, nicht den Messfehler." }, { text: "Du liest die Skala am Maßband nicht ab.", grund: "„Die Skala nicht ablesen“ wäre ein Ablesefehler. Hier ist das schräge Halten das Problem." }], hinweis: "Wie muss das Maßband zur Höhe stehen?", erklaerung: "Schräg gemessen ist die Strecke länger als die senkrechte Höhe." },
    korrektur: { richtig: "Miss die Höhe senkrecht.", falsche: [{ text: "Miss die schräge Länge der Rampe.", grund: "„Die schräge Länge“ ist nicht die Höhe." }, { text: "Schätze die Höhe.", grund: "„Schätze die Höhe“ ist ungenauer als messen." }, { text: "Miss vom Boden bis zum Ende der Rampe schräg.", grund: "„Schräg bis zum Ende“ ist wieder keine senkrechte Höhe." }], hinweis: "Die Höhe steht senkrecht auf der Unterlage.", erklaerung: "Senkrecht gemessen ist die Strecke genau die Höhe." },
  },
  {
    k: "Fallzeit messen", situation: "Du misst die Fallzeit mit der Stoppuhr. Du startest die Uhr erst, wenn der Körper schon gefallen ist.",
    fehler: { richtig: "Die Zeitmessung beginnt zu spät.", falsche: [{ text: "Die Stoppuhr läuft zu langsam.", grund: "„Die Stoppuhr läuft zu langsam“ ist kein Fehler des Plans. Der späte Start ist das Problem." }, { text: "Der Körper fällt zu schnell.", grund: "„Der Körper fällt zu schnell“ ist keine Erklärung. Der Start der Uhr ist das Problem." }, { text: "Du misst nur einmal.", grund: "„Du misst nur einmal“ ist ein anderer Punkt. Hier geht es um den Start der Uhr." }, { text: "Du misst die Fallzeit mit dem Maßband.", grund: "„Mit dem Maßband messen“ passt nicht. Der späte Start der Uhr ist das Problem." }], hinweis: "Wann beginnt die Zeitmessung?", erklaerung: "Wenn die Uhr zu spät startet, wird die gemessene Zeit zu kurz." },
    korrektur: { richtig: "Starte die Uhr beim Loslassen.", falsche: [{ text: "Starte die Uhr noch später.", grund: "„Noch später starten“ macht den Fehler größer." }, { text: "Miss die Zeit mit dem Lineal.", grund: "„Mit dem Lineal“ misst man keine Zeit." }, { text: "Rechne die Zeit aus.", grund: "„Die Zeit ausrechnen“ ersetzt keine Messung." }], hinweis: "Die Uhr muss beim Start des Falls laufen.", erklaerung: "Beim Loslassen starten oder eine Lichtschranke nutzen: So beginnt die Messung genau am Anfang." },
  },
  {
    k: "Masse messen", situation: "Du willst die Masse einer Kugel mit einer Federwaage bestimmen. Die Federwaage zeigt die Gewichtskraft.",
    fehler: { richtig: "Die Federwaage misst eine Kraft.", falsche: [{ text: "Die Kugel ist zu klein.", grund: "„Die Kugel ist zu klein“ ist nicht der Fehler. Die Anzeige ist eine Kraft." }, { text: "Die Federwaage ist nicht geeicht.", grund: "„Nicht geeicht“ erklärt nicht die falsche Einheit. Die Anzeige ist eine Kraft." }, { text: "Du brauchst keine Masse.", grund: "„Du brauchst keine Masse“ stimmt nicht. Für die Energie brauchst du die Masse." }, { text: "Du liest die Anzeige der Federwaage falsch ab.", grund: "„Die Anzeige falsch ablesen“ wäre ein Ablesefehler. Hier zeigt die Federwaage eine Kraft statt einer Masse." }], hinweis: "Welche Einheit zeigt die Federwaage?", erklaerung: "Die Federwaage zeigt Newton, also eine Kraft. Die Masse wird in Kilogramm gemessen." },
    korrektur: { richtig: "Nimm eine Waage und lies die Masse in Kilogramm ab.", falsche: [{ text: "Teile die Anzeige durch 10 und nenne sie Masse.", grund: "„Durch 10 teilen“ ist nur eine Näherung. Eine Waage zeigt die Masse direkt." }, { text: "Lies die Federwaage in Newton als Masse.", grund: "„Newton als Masse“ verwechselt Kraft und Masse." }, { text: "Schätze die Masse.", grund: "„Schätze die Masse“ ist ungenauer als wiegen." }], hinweis: "Die Masse hat die Einheit Kilogramm.", erklaerung: "Eine Waage zeigt die Masse in Kilogramm. Das ist die passende Größe für die Energie." },
  },
  {
    k: "Streuung", situation: "Du willst die Streuung der Messwerte sehen. Du machst nur eine einzige Messung.",
    fehler: { richtig: "Eine einzige Messung zeigt keine Streuung.", falsche: [{ text: "Eine Messung ist immer falsch.", grund: "„Eine Messung ist immer falsch“ stimmt nicht. Sie kann richtig sein, zeigt aber keine Streuung." }, { text: "Du brauchst dafür ein anderes Messgerät.", grund: "„Ein anderes Messgerät“ ist nicht nötig. Es fehlen Wiederholungen." }, { text: "Die Messung dauert zu lange.", grund: "„Die Messung dauert zu lange“ ist kein Planfehler." }, { text: "Du hast das Messgerät nicht geeicht.", grund: "„Das Messgerät nicht eichen“ erklärt keine fehlende Streuung. Es fehlen Wiederholungen." }], hinweis: "Wie erkennt man Streuung?", erklaerung: "Streuung sieht man erst, wenn mehrere Messungen vorliegen." },
    korrektur: { richtig: "Wiederhole die Messung mehrmals.", falsche: [{ text: "Nimm nur die erste Messung.", grund: "„Nur die erste Messung“ zeigt keine Streuung." }, { text: "Ändere bei jeder Messung die Höhe.", grund: "„Bei jeder Messung die Höhe ändern“ verändert die Bedingung mit." }, { text: "Runde die eine Messung stark.", grund: "„Stark runden“ ersetzt keine Wiederholung." }], hinweis: "Mehrere Messungen unter gleichen Bedingungen.", erklaerung: "Mehrere Messungen zeigen die Streuung. Der Mittelwert fasst sie zusammen." },
  },
  {
    k: "Oberfläche", situation: "Du vergleichst zwei Oberflächen. Auf dem Tisch startest du aus 20 cm Höhe, auf dem Teppich aus 40 cm Höhe.",
    fehler: { richtig: "Die Starthöhe ist nicht gleich.", falsche: [{ text: "Der Teppich ist zu weich.", grund: "„Der Teppich ist zu weich“ beschreibt die Oberfläche. Die Höhe darf sich trotzdem nicht ändern." }, { text: "Du misst die Geschwindigkeit.", grund: "„Du misst die Geschwindigkeit“ ist richtig. Das ist die Messgröße." }, { text: "Der Tisch ist zu hoch.", grund: "„Der Tisch ist zu hoch“ ist nicht der Punkt. Die Höhen sind verschieden." }, { text: "Du misst die Geschwindigkeit zu spät.", grund: "„Zu spät messen“ ist nicht der Punkt. Die verschiedenen Höhen verhindern den Vergleich." }], hinweis: "Welche Größe muss gleich bleiben?", erklaerung: "Wenn die Höhe verschieden ist, kannst du den Unterschied nicht allein der Oberfläche zuordnen." },
    korrektur: { richtig: "Verändere nur die Oberfläche.", falsche: [{ text: "Verändere auch die Masse.", grund: "„Auch die Masse verändern“ ändert wieder zwei Größen." }, { text: "Nimm für den Teppich eine andere Kugel.", grund: "„Eine andere Kugel“ ändert die Masse mit." }, { text: "Miss die Höhe nicht.", grund: "„Die Höhe nicht messen“ macht den Vergleich unsicher." }], hinweis: "Nur die Oberfläche soll sich ändern.", erklaerung: "Gleiche Höhe, nur die Oberfläche anders: So ist der Vergleich eindeutig." },
  },
  {
    k: "Lichtschranke", situation: "Du willst die Geschwindigkeit einer Kugel mit der Lichtschranke messen. Die Kugel rollt schräg durch die Lichtschranke.",
    fehler: { richtig: "Die Kugel rollt schräg hindurch.", falsche: [{ text: "Die Lichtschranke ist zu weit entfernt.", grund: "„Zu weit entfernt“ ist nicht der Fehler. Die Richtung des Durchgangs ist das Problem." }, { text: "Die Kugel ist zu schnell.", grund: "„Die Kugel ist zu schnell“ ist keine Erklärung. Die Geschwindigkeit ist die Messgröße." }, { text: "Du misst zu oft.", grund: "„Du misst zu oft“ ist kein Fehler. Mehrere Messungen sind gut." }, { text: "Die Lichtschranke ist nicht eingeschaltet.", grund: "„Nicht eingeschaltet“ wäre ein anderer Fehler. Hier ist die schräge Richtung das Problem." }], hinweis: "Wie muss die Kugel durch die Lichtschranke laufen?", erklaerung: "Schräg durchquert die Kugel eine längere Strecke. Die gemessene Geschwindigkeit ist dann zu klein." },
    korrektur: { richtig: "Richte die Lichtschranke senkrecht aus.", falsche: [{ text: "Stelle die Lichtschranke schräg auf.", grund: "„Schräg stellen“ macht den Fehler größer." }, { text: "Nimm eine größere Kugel.", grund: "„Eine größere Kugel“ ändert die Richtung nicht." }, { text: "Miss die Zeit mit der Stoppuhr.", grund: "„Mit der Stoppuhr“ ist für kurze Zeiten ungenauer." }], hinweis: "Die Lichtschranke soll quer zur Bewegungsrichtung stehen.", erklaerung: "Senkrecht zur Bahn ist die durchquerte Strecke genau die Breite der Kugel." },
  },
];
function versuchPlanenBlock(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const v = pick(rng, VERSUCHE);
    const gleich = sample(rng, v.gleich, 3);
    const geraete = sample(rng, v.geraete, 3);
    // Frage aus einer Quelle: die Forschungsfrage ist derselbe Satz wie die erste Phase
    const frage = v.phasen[0].replace(/^Frage:\s*/, "");
    const a = versuchPlanen({ ...v, frage, gleich, geraete, extraGeraete: sample(rng, v.extraGeraete ?? [], 2) }, rng);
    // Sortier-Kärtchen dürfen nie schon richtig liegen: dann die ersten beiden tauschen
    for (const c of a.steps[0].content) {
      if (c.t === "sort" && c.answer.every((x, i) => x === i)) {
        [c.items[0], c.items[1]] = [c.items[1], c.items[0]];
        [c.answer[0], c.answer[1]] = [c.answer[1], c.answer[0]];
      }
    }
    return aus(a, "Versuch planen");
  }
  if (level === 2) {
    const f = pick(rng, PLAN_FEHLER);
    return {
      intro: text(f.situation),
      steps: [
        schritt("Was ist an diesem Plan falsch?", [wahl(rng, f.fehler.richtig, sample(rng, f.fehler.falsche, 3))], f.fehler.hinweis, f.fehler.erklaerung),
        schritt("Wie verbesserst du den Plan?", [wahl(rng, f.korrektur.richtig, f.korrektur.falsche)], f.korrektur.hinweis, f.korrektur.erklaerung),
      ],
      context: f.k,
    };
  }
  const x = pick(rng, [{ k: "Lichtschranke", g: "eines Wagens auf der Rampe", h: 0.5 }, { k: "Pendel", g: "einer Pendelkugel im tiefsten Punkt", h: 0.3 }, { k: "Kugelbahn", g: "einer Kugel am Ende der Bahn", h: 0.8 }, { k: "Rutsche", g: "eines Körpers am Ende der Rutsche", h: 1.2 }]);
  const vErw = rund(Math.sqrt(2 * 9.81 * x.h), 4);
  const versatz = rng() < 0.5 ? 0 : (rng() < 0.5 ? 1 : -1) * rund(0.2 + rng() * 0.15, 3);
  const werte = [-0.04, -0.02, 0, 0.02, 0.04].map((d) => rund(vErw + versatz + d, 3));
  const a = messunsicherheit({
    stufe: 3,
    aufgabe: `Du misst fünfmal die Geschwindigkeit ${x.g}. Aus der Fallhöhe von ${zg(x.h, "m")} folgt nach der Energieerhaltung der erwartete Wert ${zg(vErw, "m/s")}. Beurteile, ob deine Messung mit diesem Wert vereinbar ist.`,
    symbol: "v", name: "Geschwindigkeit", einheit: "m/s", werte,
  }, rng);
  const k = messKennzahlen(werte);
  const drin = Math.abs(k.mittel - vErw) <= k.unsicher + 1e-9;
  const bereich = `${texZahl(k.x1)}\\,\\mathsf{\\frac{m}{s}} \\pm ${texZahl(k.u1)}\\,\\mathsf{\\frac{m}{s}}`;
  const richtig = drin
    ? "Ja, der erwartete Wert liegt im Unsicherheitsbereich."
    : "Nein, der erwartete Wert liegt außerhalb des Unsicherheitsbereichs.";
  const falsch = [
    { text: drin ? "Nein, der erwartete Wert liegt außerhalb des Unsicherheitsbereichs." : "Ja, der erwartete Wert liegt innerhalb des Unsicherheitsbereichs.", grund: `Prüfe die Lage: Der erwartete Wert ist ${zg(vErw, "m/s")}, dein Ergebnis ist $v = ${bereich}$.` },
    { text: "Der Mittelwert ist immer richtig, deshalb ist die Messung vereinbar.", grund: "Der Mittelwert ist nur der beste Schätzwert. Ob er mit dem erwarteten Wert vereinbar ist, entscheidet die Unsicherheit." },
    { text: "Das lässt sich ohne weitere Messung nicht beurteilen.", grund: "Mittelwert und Unsicherheit reichen für diese Beurteilung." },
  ];
  a.steps.push(schritt("Ist dein Messergebnis mit dem erwarteten Wert vereinbar?", [wahl(rng, richtig, falsch)], "Vergleiche den erwarteten Wert mit dem Bereich aus Mittelwert und Unsicherheit.", drin ? "Der erwartete Wert liegt innerhalb des Unsicherheitsbereichs. Die Messung ist mit der Energieerhaltung vereinbar." : "Der erwartete Wert liegt außerhalb des Unsicherheitsbereichs. Es gibt wahrscheinlich einen systematischen Fehler."));
  return aus(a, x.k);
}
export const emechVersuchPlanen: BlockDef = block("emech-versuch-planen", versuchPlanenBlock);

// ---------------------------------------------------------------------------

interface Problem {
  k: string;
  t: string;
  schritte: string[];
  bilanz: { anfang: string; anfangFalsch: string[]; ende: string; endeFalsch: string[]; hinweis: string; erklaerung: string };
}
const PROBLEME: Problem[] = [
  { k: "Kugelbahn", t: "Eine Kugel rollt aus der Ruhe eine reibungsfreie Bahn hinab. Wie schnell ist sie unten?", schritte: ["System und Zustände festlegen (oben, unten)", "Energien am Anfang aufschreiben", "Energien am Ende aufschreiben", "Energiebilanz ansetzen (Anfang gleich Ende)", "Nach der gesuchten Größe umstellen", "Zahlen einsetzen, ausrechnen und prüfen"], bilanz: { anfang: "Höhenenergie", anfangFalsch: ["Bewegungsenergie", "Spannenergie", "thermische Energie"], ende: "Bewegungsenergie", endeFalsch: ["Höhenenergie", "Spannenergie", "thermische Energie"], hinweis: "Oben ruht die Kugel, unten ist sie auf Höhe null.", erklaerung: "Oben hat die Kugel nur Höhenenergie, weil sie ruht. Unten ist die Höhe gleich null. Dort hat sie nur Bewegungsenergie." } },
  { k: "Bungee", t: "Ein Springer fällt an einem Gummiseil, bis es maximal gespannt ist. Wie weit fällt er?", schritte: ["System und Zustände festlegen (oben, tiefster Punkt)", "Energien oben aufschreiben (potenziell)", "Energien im tiefsten Punkt aufschreiben (Spannenergie)", "Energiebilanz ansetzen", "Nach der gesuchten Strecke umstellen", "Zahlen einsetzen, ausrechnen und prüfen"], bilanz: { anfang: "Höhenenergie", anfangFalsch: ["Spannenergie", "Bewegungsenergie", "thermische Energie"], ende: "Spannenergie", endeFalsch: ["Höhenenergie", "Bewegungsenergie", "thermische Energie"], hinweis: "Oben ist das Seil noch schlaff, unten ist es maximal gespannt.", erklaerung: "Oben hat der Springer nur Höhenenergie. Im tiefsten Punkt steckt die Energie als Spannenergie im Seil." } },
  { k: "Looping", t: "Ein Wagen durchfährt einen Looping. Wie hoch muss er starten?", schritte: ["System und Zustände festlegen (Start, höchster Punkt im Looping)", "Mindestgeschwindigkeit oben bestimmen", "Energien am Start aufschreiben", "Energien oben im Looping aufschreiben", "Energiebilanz ansetzen und nach der Starthöhe umstellen", "Zahlen einsetzen, ausrechnen und prüfen"], bilanz: { anfang: "Höhenenergie", anfangFalsch: ["Bewegungsenergie", "Spannenergie", "thermische Energie"], ende: "Höhenenergie und Bewegungsenergie", endeFalsch: ["nur Bewegungsenergie", "nur Höhenenergie", "nur Spannenergie"], hinweis: "Im höchsten Punkt liegt der Wagen noch über dem tiefsten Punkt und bewegt sich.", erklaerung: "Am Start hat der Wagen nur Höhenenergie. Im höchsten Punkt hat er Höhenenergie und Bewegungsenergie." } },
  { k: "Pendel", t: "Eine Pendelkugel schwingt aus der Auslenkung nach unten. Wie schnell ist sie im tiefsten Punkt?", schritte: ["System und Zustände festlegen (Auslenkung, tiefster Punkt)", "Energien in der Auslenkung aufschreiben", "Energien im tiefsten Punkt aufschreiben", "Energiebilanz ansetzen", "Nach der Geschwindigkeit umstellen", "Zahlen einsetzen, ausrechnen und prüfen"], bilanz: { anfang: "Höhenenergie", anfangFalsch: ["Bewegungsenergie", "Spannenergie", "thermische Energie"], ende: "Bewegungsenergie", endeFalsch: ["Höhenenergie", "Spannenergie", "thermische Energie"], hinweis: "In der Auslenkung ruht die Kugel, im tiefsten Punkt ist sie auf Höhe null.", erklaerung: "In der Auslenkung hat die Kugel nur Höhenenergie. Im tiefsten Punkt ist die Höhe gleich null. Dort hat sie nur Bewegungsenergie." } },
  { k: "Flipper", t: "Eine Kugel wird durch eine gespannte Feder nach oben geschossen. Wie hoch fliegt sie?", schritte: ["System und Zustände festlegen (gespannte Feder, höchster Punkt)", "Energien bei der gespannten Feder aufschreiben", "Energien am höchsten Punkt aufschreiben", "Energiebilanz ansetzen", "Nach der Höhe umstellen", "Zahlen einsetzen, ausrechnen und prüfen"], bilanz: { anfang: "Spannenergie", anfangFalsch: ["Höhenenergie", "Bewegungsenergie", "thermische Energie"], ende: "Höhenenergie", endeFalsch: ["Spannenergie", "Bewegungsenergie", "thermische Energie"], hinweis: "Am höchsten Punkt steht die Kugel kurz still.", erklaerung: "Beim Start steckt die Energie als Spannenergie in der Feder. Am höchsten Punkt hat die Kugel nur Höhenenergie." } },
  { k: "Bremsweg", t: "Ein Auto bremst bis zum Stillstand. Wie lang ist der Bremsweg?", schritte: ["System und Zustände festlegen (Fahrt, Stillstand)", "Energien am Anfang aufschreiben (Bewegungsenergie)", "Energien am Ende aufschreiben (thermische Energie durch Reibung)", "Energiebilanz ansetzen", "Nach dem Bremsweg umstellen", "Zahlen einsetzen, ausrechnen und prüfen"], bilanz: { anfang: "Bewegungsenergie", anfangFalsch: ["Höhenenergie", "Spannenergie", "thermische Energie"], ende: "thermische Energie", endeFalsch: ["Bewegungsenergie", "Höhenenergie", "Spannenergie"], hinweis: "Beim Bremsen wird das Auto langsamer und die Bremsen werden warm.", erklaerung: "Am Anfang hat das Auto Bewegungsenergie. Am Ende steht es still, die Energie steckt als thermische Energie in Bremsen, Reifen und Straße." } },
];
interface Bilanz2 {
  k: string;
  situation: string;
  anfang: string;
  anfangFalsch: string[];
  ende: string;
  endeFalsch: string[];
  gleichung: string;
  gleichungFalsch: { text: string; grund: string }[];
  hinweis: string;
  erklaerung: string;
  gleichungErklaerung: string;
}
const BILANZ_2: Bilanz2[] = [
  { k: "Halfpipe", situation: "Ein Skater startet in Ruhe oben in einer Halfpipe in der Höhe $h$ und rollt reibungsfrei zum tiefsten Punkt. Dort ist seine Geschwindigkeit gesucht.", anfang: "Höhenenergie", anfangFalsch: ["Bewegungsenergie", "Spannenergie", "thermische Energie"], ende: "Bewegungsenergie", endeFalsch: ["Höhenenergie", "Spannenergie", "thermische Energie"], gleichung: "$m g h = \\frac{1}{2} m v^{2}$", gleichungFalsch: [{ text: "$m g h = m v^{2}$", grund: "Der Faktor ½ fehlt. Die Bewegungsenergie ist $\\frac{1}{2} m v^{2}$." }, { text: "$\\frac{1}{2} m g h = \\frac{1}{2} m v^{2}$", grund: "Die Höhenenergie hat keinen Faktor ½. Nur die Bewegungsenergie trägt ihn." }, { text: "$m g h = \\frac{1}{2} m v$", grund: "Die Geschwindigkeit wird quadriert, nicht linear eingesetzt." }], hinweis: "Oben ruht der Skater, unten ist die Höhe null.", erklaerung: "Oben hat der Skater nur Höhenenergie, weil er ruht. Unten ist die Höhe gleich null. Dort hat er nur Bewegungsenergie.", gleichungErklaerung: "Setze die Höhenenergie oben gleich der Bewegungsenergie unten: $m g h = \\frac{1}{2} m v^{2}$." },
  { k: "Dach", situation: "Ein Ball wird auf einem Dach der Höhe $h$ mit der Geschwindigkeit $v_0$ nach oben geworfen. Gesucht ist seine Geschwindigkeit am Boden.", anfang: "Höhenenergie und Bewegungsenergie", anfangFalsch: ["nur Höhenenergie", "nur Bewegungsenergie", "Spannenergie"], ende: "Bewegungsenergie", endeFalsch: ["Höhenenergie", "Höhenenergie und Bewegungsenergie", "Spannenergie"], gleichung: "$m g h + \\frac{1}{2} m v_0^{2} = \\frac{1}{2} m v^{2}$", gleichungFalsch: [{ text: "$m g h = \\frac{1}{2} m v^{2}$", grund: "Die Anfangsgeschwindigkeit fehlt. Auf dem Dach hat der Ball schon Bewegungsenergie." }, { text: "$m g h + \\frac{1}{2} m v_0^{2} = m g h + \\frac{1}{2} m v^{2}$", grund: "Am Boden ist die Höhe null. Die Höhenenergie steht nur auf der linken Seite." }, { text: "$\\frac{1}{2} m v_0^{2} = \\frac{1}{2} m v^{2}$", grund: "Die Höhenenergie des Dachs fehlt." }], hinweis: "Auf dem Dach hat der Ball Höhe und Geschwindigkeit.", erklaerung: "Am Anfang hat der Ball Höhenenergie und Bewegungsenergie. Am Boden ist die Höhe gleich null. Dort hat er nur Bewegungsenergie.", gleichungErklaerung: "Addiere am Anfang Höhenenergie und Bewegungsenergie und setze die Summe gleich der Bewegungsenergie am Boden." },
  { k: "Federkatapult", situation: "Eine gespannte Feder schießt eine Kugel senkrecht nach oben. Gesucht ist die Steighöhe der Kugel.", anfang: "Spannenergie", anfangFalsch: ["Höhenenergie", "Bewegungsenergie", "thermische Energie"], ende: "Höhenenergie", endeFalsch: ["Spannenergie", "Bewegungsenergie", "thermische Energie"], gleichung: "$\\frac{1}{2} D s^{2} = m g h$", gleichungFalsch: [{ text: "$\\frac{1}{2} D s^{2} = \\frac{1}{2} m v^{2}$", grund: "Am höchsten Punkt steht die Kugel still, dort gibt es keine Bewegungsenergie." }, { text: "$D s^{2} = m g h$", grund: "Die Spannenergie hat den Faktor ½." }, { text: "$\\frac{1}{2} D s = m g h$", grund: "Die Strecke s wird quadriert." }], hinweis: "Am höchsten Punkt steht die Kugel kurz still.", erklaerung: "Beim Start steckt die Energie als Spannenergie in der Feder. Am höchsten Punkt hat die Kugel nur Höhenenergie.", gleichungErklaerung: "Setze die Spannenergie der Feder gleich der Höhenenergie am höchsten Punkt." },
  { k: "Bremsen", situation: "Ein Auto fährt mit der Geschwindigkeit $v$ und bremst bis zum Stillstand. Gesucht ist die in thermische Energie umgewandelte Energie.", anfang: "Bewegungsenergie", anfangFalsch: ["Höhenenergie", "Spannenergie", "thermische Energie"], ende: "thermische Energie", endeFalsch: ["Bewegungsenergie", "Höhenenergie", "Spannenergie"], gleichung: "$\\frac{1}{2} m v^{2} = E_{\\mathrm{th}}$", gleichungFalsch: [{ text: "$\\frac{1}{2} m v^{2} = m g h$", grund: "Beim Bremsen auf ebener Straße ändert sich die Höhe nicht." }, { text: "$m v^{2} = E_{\\mathrm{th}}$", grund: "Die Bewegungsenergie hat den Faktor ½." }, { text: "$\\frac{1}{2} m v = E_{\\mathrm{th}}$", grund: "Die Geschwindigkeit wird quadriert." }], hinweis: "Wohin geht die Bewegungsenergie beim Bremsen?", erklaerung: "Am Anfang hat das Auto Bewegungsenergie. Am Ende steht es still, die Energie steckt als thermische Energie in den Bremsen.", gleichungErklaerung: "Setze die Bewegungsenergie am Anfang gleich der thermischen Energie am Ende." },
  { k: "Rutsche", situation: "Ein Kind rutscht eine Rutsche hinab. Ein Teil der Höhenenergie wird durch Reibung in thermische Energie umgewandelt, der Rest ist Bewegungsenergie.", anfang: "Höhenenergie", anfangFalsch: ["Bewegungsenergie", "Spannenergie", "thermische Energie"], ende: "Bewegungsenergie und thermische Energie", endeFalsch: ["nur Bewegungsenergie", "nur Höhenenergie", "nur Spannenergie"], gleichung: "$m g h = \\frac{1}{2} m v^{2} + E_{\\mathrm{th}}$", gleichungFalsch: [{ text: "$m g h = \\frac{1}{2} m v^{2}$", grund: "Die thermische Energie durch Reibung fehlt." }, { text: "$m g h + E_{\\mathrm{th}} = \\frac{1}{2} m v^{2}$", grund: "Die thermische Energie entsteht erst beim Rutschen. Sie steht auf der Seite des Endzustands." }, { text: "$m g h = E_{\\mathrm{th}}$", grund: "Ein Teil der Höhenenergie bleibt als Bewegungsenergie erhalten." }], hinweis: "Die Reibung erzeugt thermische Energie. Sie bleibt in der Bilanz.", erklaerung: "Am Anfang hat das Kind nur Höhenenergie. Unten hat es Bewegungsenergie, und ein Teil ist als thermische Energie in Rutsche und Kind.", gleichungErklaerung: "Die Höhenenergie am Anfang ist gleich der Summe aus Bewegungsenergie und thermischer Energie am Ende." },
  { k: "Trampolin", situation: "Eine Springerin fällt aus der Ruhe aus der Höhe $h$ über dem tiefsten Punkt auf ein Trampolin und drückt es bis zum Stillstand nach unten. Gesucht ist die Spannenergie des Tuchs.", anfang: "Höhenenergie", anfangFalsch: ["Spannenergie", "Bewegungsenergie", "thermische Energie"], ende: "Spannenergie", endeFalsch: ["Höhenenergie", "Bewegungsenergie", "thermische Energie"], gleichung: "$m g h = \\frac{1}{2} D s^{2}$", gleichungFalsch: [{ text: "$m g h = \\frac{1}{2} m v^{2}$", grund: "Am tiefsten Punkt ist die Springerin kurz in Ruhe." }, { text: "$m g h = D s^{2}$", grund: "Die Spannenergie hat den Faktor ½." }, { text: "$m g h = \\frac{1}{2} D s$", grund: "Die Strecke s wird quadriert." }], hinweis: "Am tiefsten Punkt ist die Bewegung kurz null.", erklaerung: "Am Anfang hat die Springerin nur Höhenenergie. Am tiefsten Punkt steckt die Energie als Spannenergie im Tuch.", gleichungErklaerung: "Setze die Höhenenergie am Anfang gleich der Spannenergie des Tuchs am tiefsten Punkt." },
  { k: "Looping", situation: "Ein Wagen startet in der Höhe $h$ und durchfährt einen Looping mit dem Radius $r$. Im höchsten Punkt des Loopings hat er die Geschwindigkeit $v$.", anfang: "Höhenenergie", anfangFalsch: ["Bewegungsenergie", "Spannenergie", "thermische Energie"], ende: "Höhenenergie und Bewegungsenergie", endeFalsch: ["nur Bewegungsenergie", "nur Höhenenergie", "nur Spannenergie"], gleichung: "$m g h = m g \\cdot 2 r + \\frac{1}{2} m v^{2}$", gleichungFalsch: [{ text: "$m g h = \\frac{1}{2} m v^{2}$", grund: "Im höchsten Punkt hat der Wagen noch die Höhe 2 r." }, { text: "$m g h = m g \\cdot r + \\frac{1}{2} m v^{2}$", grund: "Der höchste Punkt liegt 2 r über dem tiefsten Punkt, nicht r." }, { text: "$m g h + m g \\cdot 2 r = \\frac{1}{2} m v^{2}$", grund: "Die Höhenenergie im Looping steht auf der Seite des Endzustands." }], hinweis: "Der höchste Punkt liegt zwei Radien über dem tiefsten Punkt.", erklaerung: "Am Start hat der Wagen nur Höhenenergie. Im höchsten Punkt hat er Höhenenergie und Bewegungsenergie.", gleichungErklaerung: "Die Höhenenergie am Start ist gleich der Summe aus Höhenenergie und Bewegungsenergie im höchsten Punkt." },
  { k: "Katapult", situation: "Ein Katapult spannt eine Feder und schleudert eine Kugel horizontal ab. Gesucht ist die Abschussgeschwindigkeit.", anfang: "Spannenergie", anfangFalsch: ["Höhenenergie", "Bewegungsenergie", "thermische Energie"], ende: "Bewegungsenergie", endeFalsch: ["Spannenergie", "Höhenenergie", "thermische Energie"], gleichung: "$\\frac{1}{2} D s^{2} = \\frac{1}{2} m v^{2}$", gleichungFalsch: [{ text: "$\\frac{1}{2} D s^{2} = m g h$", grund: "Die Kugel wird horizontal abgeschossen, ihre Höhe ändert sich nicht." }, { text: "$D s^{2} = \\frac{1}{2} m v^{2}$", grund: "Die Spannenergie hat den Faktor ½." }, { text: "$\\frac{1}{2} D s^{2} = m v^{2}$", grund: "Die Bewegungsenergie hat den Faktor ½." }], hinweis: "Die Feder gibt ihre Energie an die Kugel ab.", erklaerung: "Beim Start steckt die Energie als Spannenergie in der Feder. Danach hat die Kugel Bewegungsenergie.", gleichungErklaerung: "Setze die Spannenergie der Feder gleich der Bewegungsenergie der Kugel." },
];
function problemloesen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const p = pick(rng, PROBLEME);
    return {
      intro: text(p.t),
      steps: [
        schritt("Bringe die Schritte der Lösung in die richtige Reihenfolge.", [ordnen(rng, p.schritte, "von der ersten bis zur letzten Überlegung")], "Zuerst überlegst du, welche Zustände es gibt. Gerechnet wird erst am Ende.", p.schritte.map((s, i) => `${i + 1}. ${s}`).join("\n")),
        schritt("Welche Energien stehen am Anfang und am Ende in der Bilanz?", [{ t: "text", parts: ["Anfang: ", selectGap(rng, p.bilanz.anfang, p.bilanz.anfangFalsch), ", Ende: ", selectGap(rng, p.bilanz.ende, p.bilanz.endeFalsch), "."] }], p.bilanz.hinweis, p.bilanz.erklaerung),
      ],
      context: p.k,
    };
  }
  if (level === 2) {
    const s = pick(rng, BILANZ_2);
    return {
      intro: text(s.situation),
      steps: [
        schritt("Welche Energien stehen in der Bilanz?", [tabelle(["Zustand", "Energie"], [
          [["Anfang"], [selectGap(rng, s.anfang, s.anfangFalsch)]],
          [["Ende"], [selectGap(rng, s.ende, s.endeFalsch)]],
        ])], s.hinweis, s.erklaerung),
        schritt("Welche Gleichung folgt aus dieser Bilanz?", [wahl(rng, s.gleichung, [...s.gleichungFalsch, { text: `${s.gleichung.slice(0, -1)} + m \\cdot g \\cdot h$`, grund: "Auf der rechten Seite steht zusätzlich eine Höhenenergie. In dieser Bilanz gehört sie nicht dorthin." }])], "Setze die Energie des Anfangs gleich der Summe der Energien am Ende.", s.gleichungErklaerung),
      ],
      context: s.k,
    };
  }
  const x = pick(rng, [
    { k: "Flipper", t: "Eine Kugel", massen: [0.05, 0.1, 0.2], pron: "sie" },
    { k: "Wagen", t: "Ein Wagen", massen: [0.5, 1, 2], pron: "er" },
    { k: "Spielzeug", t: "Eine Spielzeugkugel", massen: [0.05, 0.1, 0.2], pron: "sie" },
    { k: "Prellbock", t: "Ein Experimentierwagen", massen: [0.5, 1, 2], pron: "er" },
  ]);
  const m = pick(rng, x.massen), h = pick(rng, [0.1, 0.2, 0.3, 0.5, 1]), D = pick(rng, [50, 100, 200, 500]);
  return rechne({
    kontext: x.k,
    aufgabe: `${x.t} (${zg(m, "kg")}) rollt reibungsfrei aus der Ruhe eine Rampe hinab, deren oberes Ende ${zg(h, "m")} höher liegt als das untere. Am Fuß der Rampe trifft ${x.pron} auf eine Feder mit der Federkonstanten ${zg(D, "N/m", "D")} und drückt sie zusammen, bis ${x.pron} zum Stillstand kommt. Rechne mit ${zg(9.81, "m/s²", "g")}. Wie weit wird die Feder zusammengedrückt?`,
    gegeben: [G("m", "Masse", m, "kg"), G("g", "Fallbeschleunigung", 9.81, "m/s²"), G("h", "Höhenunterschied", h, "m"), G("D", "Federkonstante", D, "N/m")], gesucht: ["s", "Verkürzung der Feder", "m", { units: ["m", "cm", "J", "N"], stellen: 3 }],
    formel: F("s = sqrt(2 · m · g · h : D)", "sqrt(2*m*g*h/D)", ["s", "m", "g", "h", "D"], [{ gleichung: "s = 2 · m · g · h : D", grund: "Die Wurzel fehlt. Aus $m g h = \\frac{1}{2} D s^{2}$ erhältst du zuerst $s^{2}$. Was fehlt noch?" }, { gleichung: "s = sqrt(m · g · h : D)", grund: "Der Faktor 2 fehlt unter der Wurzel." }, { gleichung: "s = sqrt(2 · D : (m · g · h))", grund: "Zähler und Nenner sind vertauscht. Wird eine härtere Feder stärker oder schwächer zusammengedrückt?" }, { gleichung: "s = sqrt(2 · m · g · h : D · 2)", grund: "Der Faktor 2 steht schon unter der Wurzel. Ein zweiter Faktor 2 verdoppelt die Strecke." }], undefined, "Setze die Höhenenergie am Start gleich der Spannenergie am Ende: $m g h = \\frac{1}{2} D s^{2}$."),
    antwort: "Die Feder wird um {wert} zusammengedrückt.",
  }, 3, rng);
}
export const emechProblemloesen: BlockDef = block("emech-problemloesen", problemloesen, { 3: "wtr" });

// ---------------------------------------------------------------------------

const KRITERIEN = [
  { bereich: "Physik", bsp: ["Wie groß ist der Wirkungsgrad der Anlage?", "Wie viel Energie wird pro Sekunde umgesetzt?", "Welche Energiearten sind beteiligt?", "Wie viel thermische Energie entsteht?", "Wie groß ist die Leistung der Anlage?", "Wie viel Spannung liefert der Generator?", "Wie viel Energie kommt in den Leitungen nicht an?", "Wie stark erwärmt sich das Kühlwasser?"] },
  { bereich: "Wirtschaft", bsp: ["Wie hoch sind die Kosten für Anschaffung und Betrieb?", "Wie viele Arbeitsplätze entstehen?", "Wie lange dauert es, bis sich die Anlage bezahlt macht?", "Wie teuer ist der Strom pro Kilowattstunde?", "Wie hoch ist die jährliche Stromrechnung?", "Wie viel Gewinn macht der Betreiber?", "Wie hoch sind die Wartungskosten?", "Wie viel kostet der Rückbau der Anlage?"] },
  { bereich: "Umwelt", bsp: ["Wie viel Kohlenstoffdioxid entsteht?", "Wie stark wird die Landschaft verändert?", "Wie viel Müll entsteht?", "Wie viel Fläche wird durch die Anlage versiegelt?", "Wie viel Wasser braucht die Anlage?", "Wie stark ist der Lärm in der Umgebung?", "Wie viele Vögel sterben an den Rotoren?", "Wie lange dauert es, bis der Boden sich erholt?"] },
  { bereich: "Werte", bsp: ["Ist das gerecht gegenüber künftigen Generationen?", "Passt es zu dem, was mir wichtig ist?", "Wie wichtig ist mir ein schöner Ausblick?", "Würde ich das neben meinem Haus akzeptieren?", "Soll die Gemeinde das Risiko für die Anwohner tragen?", "Ist es fair, dass die Anwohner den Nutzen tragen?", "Wie wichtig ist mir der Schutz der Landschaft?", "Sollten wir auf Komfort verzichten, um Energie zu sparen?"] },
];
// Feste Noten je Option und Kriterium (5 = am besten). Sie folgen dem jeweiligen Kriterienwert und sind
// als Annahmen der Gruppe gekennzeichnet; damit ist die Matrix nachvollziehbar und nicht gewürfelt.
const MATRIZEN: { k: string; aufgabe: string; kriterien: string[]; optionen: string[]; noten: number[][]; gewichte: number[][] }[] = [
  { k: "Stromquelle", aufgabe: "Eine Gemeinde möchte ihre Stromversorgung erneuern. Drei Möglichkeiten werden mit Noten von 1 (schlecht) bis 5 (sehr gut) bewertet. Die Noten sind Annahmen der Gruppe.", kriterien: ["Wirkungsgrad", "Kosten", "Umweltbelastung"], optionen: ["Windpark", "Solarpark am Ortsrand", "Gaskraftwerk"], noten: [[4, 3, 5], [3, 2, 5], [5, 4, 1]], gewichte: [[2, 2, 3], [1, 3, 2], [3, 1, 2], [1, 1, 3], [2, 3, 1]] },
  { k: "Fahrzeug", aufgabe: "Ein Haushalt vergleicht drei Fahrzeuge für den Alltag. Die Noten gehen von 1 (schlecht) bis 5 (sehr gut). Die Noten sind Annahmen der Gruppe.", kriterien: ["Energieverbrauch", "Anschaffungskosten", "Umweltbelastung"], optionen: ["Elektroauto", "Benziner", "Kleinwagen mit Benzinmotor"], noten: [[5, 2, 4], [2, 5, 1], [3, 4, 2]], gewichte: [[2, 1, 1], [1, 3, 1], [1, 1, 3], [1, 2, 2], [2, 2, 1]] },
  { k: "Heizung", aufgabe: "Für ein Schulgebäude werden drei Heizsysteme verglichen. Die Noten gehen von 1 (schlecht) bis 5 (sehr gut). Die Noten sind Annahmen der Gruppe.", kriterien: ["Wirkungsgrad", "Kosten", "Umweltbelastung"], optionen: ["Wärmepumpe", "Gasheizung mit Brennwertkessel", "Holzpellets"], noten: [[5, 2, 4], [3, 4, 2], [3, 3, 4]], gewichte: [[3, 2, 2], [2, 3, 3], [1, 3, 3], [3, 1, 3], [2, 1, 3]] },
  { k: "Beleuchtung", aufgabe: "Die Schule soll neue Lampen bekommen. Die Noten gehen von 1 (schlecht) bis 5 (sehr gut). Die Noten sind Annahmen der Gruppe.", kriterien: ["Energieverbrauch", "Kosten", "Lebensdauer"], optionen: ["LED", "Halogenlampe mit Trafo", "Leuchtstoffröhre"], noten: [[5, 3, 5], [2, 4, 2], [4, 5, 4]], gewichte: [[3, 1, 2], [1, 3, 1], [2, 1, 2], [1, 2, 1], [1, 1, 2]] },
];
const BEWERTEN_3: Frage[] = [
  { kontext: "Physik oder Meinung", frage: "Bei einer Bewertung steht das Kriterium „Wirkungsgrad“ neben dem Kriterium „Schönheit der Landschaft“. Was unterscheidet beide?", richtig: "Der Wirkungsgrad ist messbar, die Landschaftsbewertung nicht.", falsche: [{ text: "Beide lassen sich mit einem Messgerät prüfen und vergleichen.", grund: "„Beide lassen sich mit einem Messgerät prüfen“ stimmt nicht: Wie wichtig eine Landschaft ist, misst kein Gerät." }, { text: "Beide sind reine Geschmackssache und nicht überprüfbar.", grund: "„Beide sind reine Geschmackssache“ übersieht, dass der Wirkungsgrad messbar ist." }, { text: "Der Wirkungsgrad ist Geschmackssache, die Landschaft dagegen messbar.", grund: "„Der Wirkungsgrad ist Geschmackssache“ ist genau vertauscht: Der Wirkungsgrad ist messbar." }, { text: "Es gibt keinen Unterschied zwischen den beiden Kriterien.", grund: "„Es gibt keinen Unterschied“ stimmt nicht: Messbares und Bewertendes sind verschieden." }], hinweis: "Welche Aussage kann man mit einem Messgerät prüfen?", erklaerung: "Physik liefert Zahlen, etwa den Wirkungsgrad. Wie wichtig die Landschaft ist, ist eine Wertentscheidung." },
  { kontext: "Gewichtung", frage: "Zwei Gruppen bewerten dieselben Kraftwerke mit denselben Noten, kommen aber zu verschiedenen Ergebnissen. Woran kann das liegen?", richtig: "An der Gewichtung: Sie hängt davon ab, was den Gruppen wichtig ist.", falsche: [{ text: "Eine der beiden Gruppen hat sich beim Rechnen vertan.", grund: "„Eine Gruppe hat sich verrechnet“ ist möglich, erklärt aber nicht den systematischen Unterschied: Die Gewichte sind verschieden." }, { text: "Die Naturgesetze sind für beide Gruppen verschieden.", grund: "„Die Naturgesetze sind verschieden“ ist falsch. Naturgesetze gelten für alle gleich." }, { text: "Die Noten ändern sich je nach Gruppe, die Physik dagegen nicht.", grund: "„Die Noten ändern sich je nach Gruppe“ ist hier nicht der Fall: Beide Gruppen haben dieselben Noten." }, { text: "Es gibt immer nur ein einziges richtiges Ergebnis für alle.", grund: "„Es gibt nur ein richtiges Ergebnis“ stimmt nicht. Die Gewichte sind eine Wertentscheidung." }, { text: "An der Masse der verglichenen Kraftwerke und ihrer Größe.", grund: "„An der Masse der Kraftwerke“ ist falsch. Die Masse geht nicht in die Bewertung ein." }], hinweis: "Was fließt in die Bewertung außer den Noten ein?", erklaerung: "Die Noten beschreiben Eigenschaften. Die Gewichte drücken Werte aus und können sich unterscheiden." },
  { kontext: "Physikalisch begründbar", frage: "Welche Aussage ist physikalisch begründbar, nicht nur eine Meinung?", richtig: "Die Wärmepumpe nutzt Umweltwärme: aus 1 kWh Strom werden über 1 kWh Wärme.", falsche: [{ text: "Die Wärmepumpe ist die schönste und modernste Heizung.", grund: "„Die Wärmepumpe ist die schönste Heizung“ ist ein Geschmacksurteil, keine messbare Aussage." }, { text: "Gas ist immer besser, weil eine Gasflamme gemütlich aussieht.", grund: "„Gas ist immer besser, weil es gemütlich aussieht“ verbindet ein Gefühl mit einer pauschalen Behauptung." }, { text: "Strom ist grundsätzlich schlecht für die Umwelt und für die Menschen im Dorf.", grund: "„Strom ist grundsätzlich schlecht“ ist pauschal. Wie viel Umweltbelastung entsteht, hängt von der Erzeugung ab." }, { text: "Alle Heizungen sind gleich gut und verursachen dieselben Kosten.", grund: "„Alle Heizungen sind gleich gut“ ist falsch. Wirkungsgrad und Kosten unterscheiden sich messbar." }, { text: "Windräder sind hässlich und stören die Aussicht im ganzen Dorf nachhaltig.", grund: "„Windräder sind hässlich“ ist ein Geschmacksurteil. Ob die Aussicht gestört wird, ist eine Wertung." }], hinweis: "Prüfe: Lässt sich die Aussage mit Zahlen und Naturgesetzen überprüfen?", erklaerung: "Die Aussage über die Wärmepumpe lässt sich mit dem Wirkungsgrad messen und rechnen. Die anderen sind Geschmacksurteile." },
  { kontext: "Grenzen", frage: "Eine Klasse soll entscheiden, ob ein Windrad am Dorfrand gebaut wird. Was kann die Physik dazu beitragen, was nicht?", richtig: "Sie berechnet Leistung und Wirkungsgrad. Ob gebaut wird, entscheiden die Menschen.", falsche: [{ text: "Sie kann die Entscheidung ganz allein und ohne die Bürger vor Ort treffen.", grund: "„Sie kann die Entscheidung allein treffen“ überschätzt die Physik. Ob gebaut wird, ist eine Wertentscheidung." }, { text: "Sie kann nichts zur Entscheidung beitragen und liefert keine Zahlen.", grund: "„Sie kann nichts beitragen“ ist falsch. Leistung und Wirkungsgrad lassen sich berechnen." }, { text: "Sie kann bestimmen, was schön aussieht und was die Menschen wollen.", grund: "„Sie kann bestimmen, was schön aussieht“ ist falsch. Schönheit und Wünsche sind keine physikalischen Größen." }, { text: "Sie kann nur die Kosten berechnen und sonst nichts zur Entscheidung beitragen.", grund: "„Sie kann nur die Kosten berechnen“ ist zu eng. Auch Leistung und Wirkungsgrad sind physikalisch." }, { text: "Sie kann bestimmen, was gerecht ist und was die Gemeinde am Ende tun soll.", grund: "„Sie kann bestimmen, was gerecht ist“ ist falsch. Gerechtigkeit ist eine Wertentscheidung." }], hinweis: "Unterscheide Messbares von Wertungen.", erklaerung: "Physik beschreibt, was passiert. Was wir wollen, entscheiden wir als Gesellschaft." },
  { kontext: "Kompromiss", frage: "Option A hat den besten Wirkungsgrad, Option B ist am billigsten. Wie kommt man zu einer Entscheidung?", richtig: "Man legt Gewichte fest und vergleicht die gewichteten Noten.", falsche: [{ text: "Man wählt immer die Option mit dem besten Wirkungsgrad.", grund: "„Immer die Option mit dem besten Wirkungsgrad“ lässt die Kosten außer Acht." }, { text: "Man wählt immer die billigste Option, ohne die anderen zu prüfen.", grund: "„Immer die billigste Option“ lässt den Wirkungsgrad außer Acht." }, { text: "Man vergleicht nur die Noten und lässt die Gewichte weg.", grund: "„Nur die Noten vergleichen“ lässt die Gewichte weg. Beide gehören zur Entscheidung." }, { text: "Man fragt nur die Physik und lässt die Kosten ganz weg.", grund: "„Nur die Physik fragen“ lässt die Kosten weg. Beide Kriterien gehören zur Entscheidung." }, { text: "Man nimmt die Option, die in der Diskussion zuerst genannt wurde.", grund: "„Die zuerst genannte Option“ ist kein sachliches Kriterium." }], hinweis: "Beide Kriterien sind wichtig. Wie kann man sie vergleichen?", erklaerung: "Mit Gewichten und Noten wird jedes Kriterium berücksichtigt. Die Gewichte sind eine Wertentscheidung." },
  { kontext: "Entscheidungsmatrix", frage: "Was leistet eine Entscheidungsmatrix?", richtig: "Sie macht Noten und Gewichte sichtbar und die Entscheidung nachvollziehbar.", falsche: [{ text: "Sie ersetzt die Wertentscheidung vollständig durch eine Rechnung.", grund: "„Sie ersetzt die Wertentscheidung“ stimmt nicht. Die Gewichte bleiben eine Wertentscheidung." }, { text: "Sie liefert immer das einzig richtige Ergebnis für alle Gruppen.", grund: "„Sie liefert immer das einzig richtige Ergebnis“ ist falsch. Andere Gewichte können zu einem anderen Ergebnis führen." }, { text: "Sie gewichtet alle Kriterien automatisch und immer gleich stark.", grund: "„Sie gewichtet alle Kriterien automatisch gleich“ stimmt nicht. Die Gewichte werden bewusst festgelegt." }, { text: "Sie berechnet die Naturgesetze hinter den von euch vergebenen Noten.", grund: "„Sie berechnet die Naturgesetze“ ist falsch. Die Noten sind Annahmen der Gruppe." }], hinweis: "Was wird in der Tabelle sichtbar?", erklaerung: "Die Matrix zeigt Noten und Gewichte offen. Dadurch lässt sich das Ergebnis Schritt für Schritt prüfen." },
  { kontext: "Willkür", frage: "Wann ist eine Bewertung willkürlich?", richtig: "Wenn Noten unbegründet sind und die Kriterien nicht passen.", falsche: [{ text: "Wenn mehrere Personen die Noten gemeinsam vergeben.", grund: "„Mehrere Personen vergeben gemeinsam“ ist kein Willkürkriterium. Gemeinsame Noten können gut begründet sein." }, { text: "Wenn die Gewichte offen genannt und begründet werden.", grund: "„Gewichte offen nennen“ ist das Gegenteil von Willkür: Die Entscheidung wird nachvollziehbar." }, { text: "Wenn man mehr als drei Kriterien gleichzeitig verwendet.", grund: "„Mehr als drei Kriterien“ ist nicht willkürlich. Auch viele Kriterien können begründet sein." }, { text: "Wenn man jede Note mit dem Gewicht des Kriteriums multipliziert und addiert.", grund: "„Note mal Gewicht“ ist die übliche Rechnung der Entscheidungsmatrix, nicht Willkür." }], hinweis: "Was fehlt, wenn eine Note willkürlich ist?", erklaerung: "Willkürlich wird eine Bewertung, wenn die Noten nicht begründet sind und die Kriterien nicht zum Ziel passen." },
  { kontext: "Physik und Werte", frage: "Wie wirken Physik und Werte bei einer Entscheidung zusammen?", richtig: "Die Physik liefert Zahlen, die Werte entscheidet die Gesellschaft.", falsche: [{ text: "Die Physik entscheidet, und die Gesellschaft rechnet nur nach.", grund: "„Die Physik entscheidet“ ist falsch. Die Physik liefert Zahlen, die Entscheidung treffen die Menschen." }, { text: "Die Werte liefern die Zahlen, und die Physik entscheidet dann.", grund: "„Die Werte liefern die Zahlen“ ist vertauscht. Zahlen liefert die Physik." }, { text: "Beide liefern nur Meinungen, echte Zahlen gibt es dabei nicht.", grund: "„Beide liefern nur Meinungen“ ist falsch. Wirkungsgrad und Leistung sind messbare Zahlen." }, { text: "Die Physik kann auch bestimmen, was gerecht und fair ist.", grund: "„Die Physik bestimmt, was gerecht ist“ ist falsch. Gerechtigkeit ist eine Wertentscheidung." }], hinweis: "Wer liefert die Zahlen, wer entscheidet über die Werte?", erklaerung: "Die Physik beschreibt messbare Folgen. Wie wichtig uns etwas ist, entscheiden wir als Gesellschaft." },
];
function bewerten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = KRITERIEN.map((k) => ({ links: pick(rng, k.bsp), rechts: k.bereich }));
    return { intro: [], steps: [schritt("Zu welchem Bereich gehört jede Frage? Ordne zu.", [zuordnen(rng, paare)], "Physik misst und rechnet. Wirtschaft geht um Geld, Umwelt um Natur, Werte um persönliche Überzeugungen.", paare.map((p) => `${p.links} → ${p.rechts}`).join("\n"))], context: "Bereiche" };
  }
  if (level === 2) {
    const z = pick(rng, MATRIZEN);
    const g = pick(rng, z.gewichte);
    const spec: MatrixSpec = { aufgabe: z.aufgabe, kriterien: z.kriterien.map((name, i) => ({ name, gewicht: g[i]! })), optionen: z.optionen.map((name, i) => ({ name, noten: z.noten[i]! })) };
    // entscheidungsmatrix wirft, wenn zwei Optionen gleich gut sind: genau eine Option gewinnt.
    const a = entscheidungsmatrix(spec, rng);
    const auswahl = a.steps[1]?.content.find((c): c is Extract<ReturnType<typeof wahl>, { t: "choice" }> => c.t === "choice");
    if (auswahl) {
      const best = auswahl.answer[0]!;
      auswahl.mistakes = auswahl.options.flatMap((name, i) => (i === best ? [] : [{ option: i, message: `„${name}“ hat einen kleineren Nutzwert als ${auswahl.options[best]}. Vergleiche die Nutzwerte in der Tabelle.` }]));
    }
    return aus(a, z.k);
  }
  return frage(BEWERTEN_3, rng);
}
export const emechBewerten: BlockDef = block("emech-bewerten", bewerten);

export const phy11EmechBlocks: BlockDef[] = [emechEkin, emechEpot, emechErhaltungRechnen, emechEnergiebilanz, emechReibungVerlust, emechVersuchPlanen, emechProblemloesen, emechBewerten];
void sample;
