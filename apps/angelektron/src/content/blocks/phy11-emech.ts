// Physik Jahrgang 11, Kapitel 3 „Erhaltungsgrößen“ (Katalog: catalog-physik11.ts, Plan: docs/physik/plan/KATALOG-JG11.md).
// Blöcke: emech-ekin, emech-epot, emech-erhaltung-rechnen, emech-energiebilanz, emech-reibung-verlust, emech-versuch-planen, emech-problemloesen, emech-bewerten.
// Hinweis zur Sprache: Wörter wie „Lageenergie“, „Verlust“, „verbraucht“, „verliert“ stehen in keinem Text (Fachsprache-Prüfung, taskcheck.ts); wir sagen
// „potenzielle Energie“ und „in thermische Energie umgewandelt“.
import { entscheidungsmatrix, versuchPlanen, type MatrixSpec, type VersuchSpec } from "../physik/begriffsformate";
import { messunsicherheit } from "../physik/rechenformate";
import { ordnen, tabelle, uMath, zahlGap, zuordnen } from "../physik/formatkit";
import type { BlockDef, Level, Rng } from "../types";
import { aus, between, block, vorabUmrechnen, F, faktorFrage, frage, G, pick, rechne, rund, sample, schritt, text, wahl, zg, type Frage, type Gen, type GgfraFalsch, type Zusammenhang } from "./phy11-util";

const dez = (x: number) => String(rund(x, 6)).replace(".", "{,}");

// ===========================================================================
// 3.1 Der Energieerhaltungssatz

const EK_FALSCH = (links: string): GgfraFalsch => [{ gleichung: `${links} = m · v²`, grund: "Der Faktor ½ fehlt: $E_{kin} = \\frac{1}{2} \\cdot m \\cdot v^{2}$." }, { gleichung: `${links} = ½ · m · v`, grund: "Die Geschwindigkeit muss im Quadrat stehen." }, { gleichung: `${links} = m · g · h`, grund: "Das ist die potenzielle Energie. Gesucht ist die Bewegungsenergie." }];
const EKIN_1 = [
  { k: "Fahrrad", t: (m: string, v: string) => `Eine Radfahrerin fährt zusammen mit ihrem Fahrrad (${m}) mit ${v}.`, m: [60, 70, 80, 90], v: [4, 5, 6, 8] },
  { k: "Fußball", t: (m: string, v: string) => `Ein Fußball (${m}) fliegt mit ${v}.`, m: [0.4, 0.45, 0.5], v: [10, 20, 25, 30] },
  { k: "Auto", t: (m: string, v: string) => `Ein Auto (${m}) fährt mit ${v}.`, m: [800, 1000, 1200, 1500], v: [10, 20, 25, 30] },
  { k: "Sprinter", t: (m: string, v: string) => `Ein Sprinter (${m}) läuft mit ${v}.`, m: [60, 70, 80, 90], v: [8, 10, 12] },
  { k: "Tennisball", t: (m: string, v: string) => `Ein Tennisball (${m}) wird mit ${v} aufgeschlagen.`, m: [0.06, 0.057], v: [30, 40, 50] },
  { k: "Zug", t: (m: string, v: string) => `Ein Zug (${m}) rollt mit ${v}.`, m: [100000, 200000, 300000], v: [10, 20, 30] },
  { k: "Gewehrkugel", t: (m: string, v: string) => `Ein Pfeil (${m}) verlässt den Bogen mit ${v}.`, m: [0.02, 0.025, 0.03], v: [40, 50, 60] },
];
const EKIN_3: Zusammenhang[] = [
  { kontext: "v", ursache: (k) => `Ein Auto fährt mit gleicher Masse schneller: Seine Geschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der Bewegungsenergie?", p: 2, ks: [2, 3, 0.5], hinweis: "Die Geschwindigkeit geht im Quadrat ein.", erklaerung: (k, f) => `Aus $E_{kin} = \\frac{1}{2} m v^{2}$ folgt: Der Faktor ${k} bei $v$ wirkt quadratisch (Faktor ${f}).` },
  { kontext: "m", ursache: (k) => `Ein Lastwagen fährt mit gleicher Geschwindigkeit wie ein Auto, seine Masse wird gegenüber dem Auto ${k === "verdoppelt" ? "doppelt" : k === "verdreifacht" ? "dreimal" : k === "vervierfacht" ? "viermal" : "halb"} so groß.`, wirkung: "Wie verhält sich die Bewegungsenergie des Lastwagens im Vergleich zu der des Autos?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Die Bewegungsenergie ist proportional zur Masse.", erklaerung: () => "$E_{kin}$ ist proportional zu $m$." },
  { kontext: "Bremsweg", ursache: (k) => `Ein Auto bremst mit gleicher Bremskraft bis zum Stillstand. Seine Anfangsgeschwindigkeit wird ${k}.`, wirkung: "Was passiert mit dem Bremsweg?", p: 2, ks: [2, 3, 0.5], hinweis: "Die Bremsarbeit $F \\cdot s$ ist so groß wie die Bewegungsenergie.", erklaerung: (_k, f) => `Aus $F \\cdot s = \\frac{1}{2} m v^{2}$ folgt: Der Bremsweg ist proportional zu $v^{2}$ (Faktor ${f}).` },
  { kontext: "Bremsweg Radfahrer", ursache: (k) => `Eine Radfahrerin bremst mit gleicher Bremskraft. Sie fährt ${k === "verdoppelt" ? "doppelt" : k === "verdreifacht" ? "dreimal" : k === "vervierfacht" ? "viermal" : "halb"} so schnell wie vorher.`, wirkung: "Wie verhält sich der Bremsweg im Vergleich zu vorher?", p: 2, ks: [2, 3, 0.5], hinweis: "Die Bewegungsenergie wächst quadratisch mit $v$.", erklaerung: () => "Bremsweg $s = \\frac{E_{kin}}{F}$, also proportional zu $v^{2}$." },
  { kontext: "Aufprall", ursache: (k) => `Ein Körper trifft mit einer Geschwindigkeit auf, die ${k === "verdoppelt" ? "doppelt" : k === "verdreifacht" ? "dreimal" : k === "vervierfacht" ? "viermal" : "halb"} so groß ist wie vorher.`, wirkung: "Wie verhält sich seine Bewegungsenergie im Vergleich zu vorher?", p: 2, ks: [2, 3, 4, 0.5], hinweis: "Die Geschwindigkeit geht im Quadrat ein.", erklaerung: () => "$E_{kin} \\propto v^{2}$." },
];
function ekin(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, EKIN_1);
    const m = pick(rng, x.m), v = pick(rng, x.v);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(m, "kg"), zg(v, "m/s"))} Wie groß ist die Bewegungsenergie?`,
      gegeben: [G("m", "Masse", m, "kg"), G("v", "Geschwindigkeit", v, "m/s")], gesucht: ["E_kin", "Bewegungsenergie", "J", { units: ["J", "W", "N", "kg"], stellen: 3 }],
      formel: F("E_kin = ½ · m · v²", "m*v^2/2", ["E_kin", "m", "v"], EK_FALSCH("E_kin")), antwort: "Die Bewegungsenergie beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const ms = [2, 4, 5, 8, 10, 20, 50, 80, 1000, 1200];
    const m = pick(rng, ms);
    const x = pick(rng, [
      { k: "Auto", t: "Ein Auto" }, { k: "Fahrrad", t: "Eine Radfahrerin mit Rad" }, { k: "Motorrad", t: "Ein Motorrad mit Fahrer" }, { k: "Kugel", t: "Eine Kugel" },
      { k: "Wagen", t: "Ein Wagen" }, { k: "Schlitten", t: "Ein Schlitten mit Kind" },
    ]);
    const vkm = pick(rng, [18, 36, 54, 72, 90, 108]);
    const v = vkm / 3.6;
    const ek = rund((m * v * v) / 2, 6);
    if (rng() < 0.5) {
      const g = rechne({
        kontext: x.k, aufgabe: `${x.t} der Masse ${zg(m, "kg")} fährt mit ${zg(vkm, "km/h")} und hat dabei die Bewegungsenergie ${zg(ek, "J")}. Wie groß ist die Masse eines zweiten Körpers, der mit derselben Bewegungsenergie die halbe Geschwindigkeit hat?`,
        gegeben: [G("E_kin", "Bewegungsenergie", ek, "J"), G("v", "halbe Geschwindigkeit", vkm / 2 / 3.6, "m/s")], gesucht: ["m", "Masse", "kg", { exakt: true, units: ["kg", "J", "m/s", "km/h"], stellen: 3 }],
        formel: F("E_kin = ½ · m · v²", "m*v^2/2", ["E_kin", "m", "v"], EK_FALSCH("E_kin"), "2*E_kin/v^2", "Gesucht ist die Masse. Stelle die Formel um."),
        antwort: "Die Masse beträgt {wert}.",
      }, 2, rng);
      g.steps = [vorabUmrechnen([{ symbol: "v", wert: vkm / 2, von: "km/h", nach: "m/s" }]), ...g.steps];
      return g;
    }
    const gv = rechne({
      kontext: x.k, aufgabe: `${x.t} der Masse ${zg(m, "kg")} hat die Bewegungsenergie ${zg(ek, "J")}. Wie schnell ist der Körper? Gib die Geschwindigkeit zuletzt in $\\mathsf{\\frac{km}{h}}$ an.`,
      gegeben: [G("E_kin", "Bewegungsenergie", ek, "J"), G("m", "Masse", m, "kg")], gesucht: ["v", "Geschwindigkeit", "m/s", { exakt: true, units: ["km/h", "m/s", "J", "kg"], stellen: 4 }],
      formel: F("E_kin = ½ · m · v²", "m*v^2/2", ["E_kin", "m", "v"], EK_FALSCH("E_kin"), "sqrt(2*E_kin/m)", "Gesucht ist die Geschwindigkeit. Stelle die Formel um und denke an die Wurzel."),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
    }, 2, rng);
    gv.steps.splice(gv.steps.length - 1, 0, schritt(`Rechne die Geschwindigkeit in ${uMath("km/h")} um.`, [{ t: "groesse", draw: { gap: "groesse", answer: vkm, unit: "km/h", unitMode: "exact", relTolerance: 0.01, label: "$v =$", units: ["km/h", "m/s", "J", "kg"] } }], "Eine Geschwindigkeit in m/s wird mit 3,6 multipliziert.", `${zg(vkm / 3.6, "m/s")} · 3,6 = ${zg(vkm, "km/h")}`));
    return gv;
  }
  return faktorFrage(EKIN_3, rng);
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
      kontext: x.k, aufgabe: `${x.t(zg(m, "kg"), zg(h, "m"))} Rechne mit dem Ortsfaktor ${zg(10, "N/kg", "g")}. Wie groß ist die potenzielle Energie gegenüber dem Bezugsniveau unten (Höhe 0)?`,
      gegeben: [G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 10, "N/kg"), G("h", "Höhe", h, "m")], gesucht: ["E_pot", "potenzielle Energie", "J", { units: ["J", "W", "N", "kg"], stellen: 3 }],
      formel: F("E_pot = m · g · h", "m*g*h", ["E_pot", "m", "g", "h"], EP_FALSCH("E_pot")), antwort: "Die potenzielle Energie beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, [
      { k: "Regal", t: (m: string, a: string, b: string) => `Ein Buch (${m}) liegt auf einem Regalbrett ${a} über dem Boden. Der Tisch daneben ist ${b} hoch.`, m: [0.5, 1, 1.5], a: [1.5, 2, 2.5], b: [0.5, 0.75, 1] },
      { k: "Treppe", t: (m: string, a: string, b: string) => `Ein Eimer (${m}) steht ${a} über dem Erdgeschoss. Der Keller liegt ${b} darunter.`, m: [5, 8, 10], a: [3, 6, 9], b: [1, 2, 2.5] },
      { k: "Berg", t: (m: string, a: string, b: string) => `Ein Wanderer (${m}) steht auf einem Gipfel, der ${a} über dem Dorf liegt. Die Hütte liegt ${b} über dem Dorf.`, m: [60, 70, 80], a: [200, 300, 400, 500], b: [50, 100, 150] },
      { k: "Brücke", t: (m: string, a: string, b: string) => `Ein Stein (${m}) liegt auf einer Brücke ${a} über dem Wasser. Der Uferweg liegt ${b} über dem Wasser.`, m: [1, 2, 3], a: [8, 10, 15], b: [2, 3, 4] },
    ]);
    const m = pick(rng, x.m), a = pick(rng, x.a), b = pick(rng, x.b);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(m, "kg"), zg(a, "m"), zg(b, "m"))} Rechne mit ${zg(9.81, "N/kg", "g")}. Wie groß ist die potenzielle Energie, wenn als Bezugsniveau die Höhe ${zg(b, "m")} gilt (also der Tisch, die Hütte, der Weg oder der Keller als Nullpunkt)?`,
      gegeben: [G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg"), G("h", "Höhe des Körpers", a, "m"), G("h₀", "Höhe des Bezugsniveaus", b, "m")], gesucht: ["E_pot", "potenzielle Energie", "J", { units: ["J", "N", "kg", "m"], stellen: 3 }],
      formel: F("E_pot = m · g · (h − h₀)", "m*g*(h-h₀)", ["E_pot", "m", "g", "h", "h₀"], [{ gleichung: "E_pot = m · g · h", grund: "Gemessen wird ab dem Bezugsniveau. Ziehe dessen Höhe von der Höhe des Körpers ab." }, { gleichung: "E_pot = m · g · (h + h₀)", grund: "Das Bezugsniveau liegt unterhalb des Körpers. Es verkleinert den Höhenunterschied, du musst abziehen." }, "E_pot = m · g · (h₀ − h)"], undefined, "Die potenzielle Energie hängt vom Höhenunterschied zum Bezugsniveau ab."),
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
    kontext: x.k, aufgabe: `${x.t(zg(m, "kg"), zg(h1, "m"), zg(h2, "m"))} Rechne mit ${zg(9.81, "N/kg", "g")}. Um wie viel nimmt die potenzielle Energie zu? Gib das Ergebnis in $\\mathsf{kJ}$ an.`,
    gegeben: [G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg"), G("h₁", "Anfangshöhe", h1, "m"), G("h₂", "Endhöhe", h2, "m")], gesucht: ["ΔE", "Zunahme der potenziellen Energie", "kJ", { exakt: true, units: ["kJ", "J", "N", "m"], stellen: 3 }],
    formel: F("ΔE = m · g · (h₂ − h₁)", "m*g*(h₂-h₁)", ["ΔE", "m", "g", "h₁", "h₂"], [{ gleichung: "ΔE = m · g · h₂", grund: "Die Energie nimmt nur um den Unterschied der Höhen zu. Die Anfangshöhe musst du abziehen." }, { gleichung: "ΔE = m · g · (h₁ − h₂)", grund: "Es muss Endhöhe minus Anfangshöhe heißen. Beim Hochsteigen ist die Änderung positiv." }, "ΔE = m · (h₂ − h₁) : g"], undefined, "Die Änderung der potenziellen Energie hängt nur vom Höhenunterschied ab."),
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
function erhaltungRechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, ERH_ORTE);
    const h = pick(rng, x.h);
    return rechne({
      kontext: x.k, aufgabe: `${x.wer} ${x.t(zg(h, "m"))}. Reibung und Luftwiderstand werden vernachlässigt, es gilt ${zg(10, "m/s²", "g")}. Wie schnell ist ${x.pron} unten?`,
      gegeben: [G("h", "Höhenunterschied", h, "m"), G("g", "Fallbeschleunigung", 10, "m/s²")], gesucht: ["v", "Geschwindigkeit unten", "m/s", { units: ["m/s", "km/h", "J", "m"] }],
      formel: F("v = sqrt(2 · g · h)", "sqrt(2*g*h)", ["v", "g", "h"], [{ gleichung: "v = 2 · g · h", grund: "Die Wurzel fehlt. Aus $m \\cdot g \\cdot h = \\frac{1}{2} m v^{2}$ folgt $v = \\sqrt{2 g h}$." }, { gleichung: "v = sqrt(g · h)", grund: "Der Faktor 2 fehlt unter der Wurzel." }, "v = g · h"], undefined, "Die potenzielle Energie oben wird zur Bewegungsenergie unten: $m g h = \\frac{1}{2} m v^{2}$. Die Masse kürzt sich."),
      antwort: "Die Geschwindigkeit unten beträgt {wert}.",
    }, 1, rng);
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
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(v, "m/s"))} Reibung wird vernachlässigt, es gilt ${zg(10, "m/s²", "g")}. Aus welcher Höhe muss der Start erfolgen?`,
      gegeben: [G("v", "Geschwindigkeit unten", v, "m/s"), G("g", "Fallbeschleunigung", 10, "m/s²")], gesucht: ["h", "Starthöhe", "m", { units: ["m", "m/s", "J", "N"] }],
      formel: F("h = v² : (2 · g)", "v^2/(2*g)", ["h", "v", "g"], [{ gleichung: "h = v : (2 · g)", grund: "Die Geschwindigkeit steht im Quadrat." }, { gleichung: "h = v² · g : 2", grund: "Je größer $g$, desto kleiner ist die nötige Höhe. $g$ steht im Nenner." }, "h = 2 · g : (v²)"], undefined, "Aus $m g h = \\frac{1}{2} m v^{2}$ folgt $h = \\frac{v^{2}}{2 g}$."),
      antwort: "Der Start muss in {wert} Höhe erfolgen.",
    }, 2, rng);
  }
  if (rng() < 0.6) {
    const v0 = pick(rng, [2, 3, 4, 5, 8, 10]), h = pick(rng, [5, 10, 15, 20, 30]);
    const x = pick(rng, [{ k: "Ball", t: "Ein Ball wird von einer Brücke mit der Geschwindigkeit" }, { k: "Stein", t: "Ein Stein wird von einem Turm mit der Geschwindigkeit" }, { k: "Kugel", t: "Eine Kugel wird von einem Balkon mit der Geschwindigkeit" }, { k: "Ski", t: "Ein Skifahrer fährt an einer Kante mit der Geschwindigkeit" }]);
    return rechne({
      kontext: x.k, aufgabe: `${x.t} ${zg(v0, "m/s")} (in beliebiger Richtung) in ${zg(h, "m")} Höhe losgeschickt. Der Luftwiderstand wird vernachlässigt, es gilt ${zg(9.81, "m/s²", "g")}. Mit welchem Betrag der Geschwindigkeit erreicht er den Boden?`.replace(" er den", x.k === "Kugel" ? " sie den" : " er den"),
      gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "m/s"), G("h", "Höhe", h, "m"), G("g", "Fallbeschleunigung", 9.81, "m/s²")], gesucht: ["v", "Geschwindigkeit am Boden", "m/s", { units: ["m/s", "km/h", "J", "m"] }],
      formel: F("v = sqrt(v₀² + 2 · g · h)", "sqrt(v₀^2+2*g*h)", ["v", "v₀", "g", "h"], [{ gleichung: "v = v₀ + sqrt(2 · g · h)", grund: "Die Energien werden addiert, nicht die Geschwindigkeiten: $\\frac{1}{2} m v^{2} = \\frac{1}{2} m v_0^{2} + m g h$." }, { gleichung: "v = sqrt(2 · g · h)", grund: "Das gilt ohne Anfangsgeschwindigkeit. Hier hat der Körper schon Bewegungsenergie." }, "v = sqrt(v₀ + 2 · g · h)"], undefined, "Anfangsenergie: $E_{kin,0} + E_{pot}$. Endenergie: $E_{kin}$ am Boden."),
      antwort: "Die Geschwindigkeit am Boden beträgt {wert}.",
    }, 3, rng);
  }
  const r = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
  const x = pick(rng, [{ k: "Looping", t: "Eine Achterbahn soll einen Looping" }, { k: "Kugelbahn", t: "Eine Kugel soll auf einer Kugelbahn einen Looping" }, { k: "Stuntshow", t: "Ein Stuntfahrer soll einen Looping" }, { k: "Murmelbahn", t: "Eine Murmel soll auf der Bahn einen Looping" }]);
  return rechne({
    kontext: x.k, aufgabe: `${x.t} mit dem Radius ${zg(r, "m")} (reibungsfrei, ohne Antrieb) gerade noch durchlaufen, ohne oben die Schiene zu verlassen. Dazu muss ihre Starthöhe über dem tiefsten Punkt mindestens das 2,5-Fache des Radius betragen. Wie hoch muss der Start mindestens sein?`.replace("ihre Starthöhe", "die Starthöhe"),
    gegeben: [G("r", "Radius des Loopings", r, "m")], gesucht: ["h", "Mindesthöhe", "m", { units: ["m", "m/s", "J", "N"] }],
    formel: F("h = 5 · r : 2", "5*r/2", ["h", "r"], [{ gleichung: "h = 2 · r", grund: "Oben im Looping braucht der Körper noch Geschwindigkeit. Die Mindesthöhe ist größer als der Durchmesser." }, { gleichung: "h = r", grund: "Der höchste Punkt des Loopings liegt bei 2 · r. Der Start muss noch höher liegen." }, "h = 5 · r"], undefined, "Die Mindesthöhe beträgt das 2,5-Fache des Radius."),
    antwort: "Der Start muss mindestens {wert} hoch liegen.",
  }, 3, rng);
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
function energiebilanz(level: Level, rng: Rng): Gen {
  const x = pick(rng, BILANZ_SZENEN);
  const m = pick(rng, x.m), h0 = pick(rng, x.h0);
  const E0 = rund(m * 10 * h0, 6);
  const verb = x.k === "Pendel" ? "wird losgelassen und schwingt nach unten" : x.k === "Kugel" ? "rollt aus der Ruhe auf einer reibungsfreien Bahn nach unten" : x.k === "Achterbahn" ? "rollt ohne Antrieb nach unten" : x.k === "Skater" ? "rollt aus der Ruhe in einer Halfpipe nach unten" : "fällt aus der Ruhe nach unten";
  const intro = `${x.w} (${zg(m, "kg")}) ${verb}. Der Anfangspunkt liegt ${zg(h0, "m")} über dem tiefsten Punkt (Bezugsniveau). Rechne mit ${zg(10, "N/kg", "g")}.`;
  if (level === 1) {
    const bruch = pick(rng, [{ f: 0.25, a: "ein Viertel", b: "drei Viertel" }, { f: 0.5, a: "die Hälfte", b: "die Hälfte" }, { f: 0.75, a: "drei Viertel", b: "ein Viertel" }]);
    const optionen = [
      { ep: "ein Viertel", ek: "drei Viertel" }, { ep: "die Hälfte", ek: "die Hälfte" }, { ep: "drei Viertel", ek: "ein Viertel" }, { ep: "die ganze", ek: "keine" }, { ep: "keine", ek: "die ganze" },
    ];
    const richtig = optionen.find((o) => o.ep === bruch.a)!;
    const txt = (o: { ep: string; ek: string }) => `Die potenzielle Energie ist ${o.ep}, die Bewegungsenergie ${o.ek} der Gesamtenergie.`;
    const falsch = sample(rng, optionen.filter((o) => o !== richtig), 3);
    return {
      intro: text(`${intro} Die Gesamtenergie ist ${zg(E0, "J")}. Reibung wird vernachlässigt.`),
      steps: [schritt(`${x.pron === "er" ? "Er" : "Sie"} befindet sich jetzt in ${zg(rund(h0 * bruch.f, 6), "m")} Höhe über dem tiefsten Punkt. Was gilt für die Energie?`, [wahl(rng, txt(richtig), falsch.map(txt))], "Die Gesamtenergie bleibt gleich. Was ist die potenzielle Energie in dieser Höhe im Vergleich zur Höhe am Anfang?", `Die potenzielle Energie ist proportional zur Höhe: ${dez(h0 * bruch.f)} m von ${dez(h0)} m. Der Rest der Gesamtenergie ist Bewegungsenergie.`)],
      context: x.k,
    };
  }
  const stellen = [1, 0.75, 0.5, 0.25, 0];
  if (level === 2) {
    const zeilen = pick(rng, [[0.75, 0.5, 0.25], [0.5, 0.25, 0], [0.75, 0.25, 0]]);
    return {
      intro: text(`${intro} Reibung wird vernachlässigt. Die Gesamtenergie beträgt ${zg(E0, "J")}.`),
      steps: [schritt("Ergänze die Tabelle für die drei Stellen.", [
        tabelle(["Höhe $h$ in $\\mathsf{m}$", "$E_{pot}$ in $\\mathsf{J}$", "$E_{kin}$ in $\\mathsf{J}$", "$E_{ges}$ in $\\mathsf{J}$"], zeilen.map((f) => {
          const ep = rund(E0 * f, 6), ek = rund(E0 - ep, 6);
          return [[dez(h0 * f)], [zahlGap(ep, { unit: "J" })], [zahlGap(ek, { unit: "J" })], [dez(E0)]];
        }), true),
      ], "Die potenzielle Energie ist $m \\cdot g \\cdot h$. Die Summe beider Energien bleibt gleich der Gesamtenergie.", zeilen.map((f) => `$h = ${dez(h0 * f)}\\,\\mathsf{m}$: $E_{pot} = ${dez(E0 * f)}\\,\\mathsf{J}$, $E_{kin} = ${dez(E0 - E0 * f)}\\,\\mathsf{J}$`).join("\n"))],
      context: x.k,
    };
  }
  // Stufe 3: mit Reibung
  const frac = pick(rng, [0.2, 0.25, 0.3, 0.4, 0.5]);
  const f2 = pick(rng, [0.5, 0.25, 0]);
  const ekEnd = rund(E0 * (1 - frac) * (1 - f2), 6);
  const epEnd = rund(E0 * f2, 6);
  const therm = rund(E0 - epEnd - ekEnd, 6);
  void stellen;
  return {
    intro: text(`${intro} Diesmal gibt es Reibung. An der betrachteten Stelle in ${zg(rund(h0 * f2, 6), "m")} Höhe hat ${x.pron === "er" ? "er" : "sie"} die Bewegungsenergie ${zg(ekEnd, "J")}. Am Anfang ruhte ${x.pron === "er" ? "er" : "sie"}.`),
    steps: [schritt("Ergänze die Energien an der betrachteten Stelle.", [
      tabelle(["Energieart", "Anfang", "an der Stelle"], [
        [["potenzielle Energie $E_{pot}$"], [zg(E0, "J")], [zahlGap(epEnd, { unit: "J" })]],
        [["Bewegungsenergie $E_{kin}$"], [zg(0, "J")], [zg(ekEnd, "J")]],
        [["thermische Energie $E_{th}$"], [zg(0, "J")], [zahlGap(therm, { unit: "J" })]],
        [["Summe"], [zg(E0, "J")], [zg(E0, "J")]],
      ], true),
    ], "Die Summe aller Energien bleibt gleich. Die potenzielle Energie ist $m \\cdot g \\cdot h$, die thermische Energie ist der Rest.", `$E_{pot} = ${dez(epEnd)}\\,\\mathsf{J}$, $E_{th} = ${dez(E0)}\\,\\mathsf{J} - ${dez(epEnd)}\\,\\mathsf{J} - ${dez(ekEnd)}\\,\\mathsf{J} = ${dez(therm)}\\,\\mathsf{J}$`)],
    context: x.k,
  };
}
export const emechEnergiebilanz: BlockDef = block("emech-energiebilanz", energiebilanz);

// ---------------------------------------------------------------------------

const REIBUNG_1: Frage[] = [
  { kontext: "Skatepark", frage: "Eine Skaterin rollt in einer Halfpipe nach unten und auf der anderen Seite nicht ganz so hoch hinauf. Welche Aussage stimmt?", richtig: "Ein Teil der mechanischen Energie wurde durch Reibung in thermische Energie umgewandelt. Die Gesamtenergie bleibt erhalten.", falsche: ["Ein Teil der Energie ist verschwunden.", "Die Skaterin hat Masse abgegeben.", "Die Energie wurde zerstört.", "Die Gewichtskraft hat abgenommen.", "Die Gesamtenergie ist kleiner geworden."], hinweis: "Wohin geht die Energie bei Reibung?", erklaerung: "Die mechanische Energie nimmt ab, aber die Summe aller Energiearten bleibt gleich. Rollen und Reibung erwärmen Bahn und Rollen." },
  { kontext: "Bremsen", frage: "Ein Auto bremst bis zum Stillstand. Wohin ist seine Bewegungsenergie gegangen?", richtig: "Sie wurde in thermische Energie der Bremsen, Reifen und Straße umgewandelt.", falsche: ["Sie ist verschwunden.", "Sie steckt jetzt als Bewegungsenergie in der Straße.", "Sie wurde in Höhenenergie umgewandelt.", "Sie steckt jetzt in der Gewichtskraft.", "Sie wurde zerstört."], hinweis: "Welche Teile werden beim Bremsen warm?", erklaerung: "Beim Bremsen wird Bewegungsenergie durch Reibung in thermische Energie umgewandelt." },
  { kontext: "Pendel", frage: "Ein Pendel schwingt nach und nach immer weniger hoch. Was passiert mit der Energie?", richtig: "Die mechanische Energie wird durch Luftreibung und Reibung am Aufhängepunkt in thermische Energie umgewandelt.", falsche: ["Die Gesamtenergie nimmt ab.", "Das Pendel gibt seine Energie nach und nach ab, sie ist dann nicht mehr da.", "Die Energie wird unsichtbar.", "Die Gewichtskraft wird kleiner.", "Die Masse des Pendels wird kleiner."], hinweis: "Wohin geht die Energie, wenn die Schwingung kleiner wird?", erklaerung: "Die mechanische Energie sinkt, die thermische Energie der Umgebung steigt um denselben Betrag." },
  { kontext: "Gültigkeit", frage: "Wann gilt „Höhenenergie plus Bewegungsenergie bleibt gleich“?", richtig: "Wenn keine Reibung und kein Luftwiderstand wirken.", falsche: ["Immer.", "Nur bei Körpern mit großer Masse.", "Nur wenn der Körper ruht.", "Nur wenn die Geschwindigkeit konstant ist.", "Nur im luftleeren Raum, aber nicht ohne Reibung."], hinweis: "Welche Energiearten kommen bei Reibung dazu?", erklaerung: "Mit Reibung wird auch thermische Energie gebildet. Dann bleibt nur die Summe aller Energiearten gleich." },
  { kontext: "Rutsche", frage: "Zwei gleiche Kinder rutschen die gleiche Rutsche herunter. Kind A rutscht auf Holz, Kind B auf nassem Plastik. Unten ist B schneller. Warum?", richtig: "Bei A wird mehr mechanische Energie durch Reibung in thermische Energie umgewandelt, deshalb bleibt weniger Bewegungsenergie.", falsche: ["B hat mehr Masse.", "A hat weniger Höhenenergie am Start.", "Bei B entsteht mehr thermische Energie.", "Bei A ist die Gewichtskraft kleiner.", "Bei A wird Energie vernichtet."], hinweis: "Vergleiche die Reibung bei beiden Kindern.", erklaerung: "Beide haben oben dieselbe potenzielle Energie. Je mehr Reibung, desto mehr davon wird zu thermischer Energie." },
  { kontext: "Aufprall", frage: "Ein Ball fällt, prallt auf den Boden und springt nicht mehr so hoch. Was ist mit der Energie geschehen?", richtig: "Ein Teil der mechanischen Energie wurde beim Verformen in thermische Energie umgewandelt.", falsche: ["Ein Teil der Energie ist zerstört worden.", "Der Ball hat weniger Masse.", "Die Gewichtskraft wurde kleiner.", "Die Energie ist im Boden verschwunden.", "Ein Teil der Energie ist verbraucht worden."], hinweis: "Welche Teile werden beim Verformen warm?", erklaerung: "Verformen von Ball und Boden erzeugt thermische Energie. Dadurch steht weniger Energie für die Höhe zur Verfügung." },
].map((f) => ({ ...f, falsche: f.falsche.map((t) => t.replace("verbraucht worden", "umgewandelt worden")) }));
function reibungVerlust(level: Level, rng: Rng): Gen {
  if (level === 1) return frage(REIBUNG_1, rng);
  const x = pick(rng, [
    { k: "Bremsung", w: "Ein Auto", pron: "es", m: [800, 1000, 1200, 1500], v1: [72, 90, 108], v2: [0, 18, 36] },
    { k: "Rutsche", w: "Ein Kind", pron: "es", m: [25, 30, 40], v1: [18, 22, 25], v2: [10, 14, 18] },
    { k: "Fahrrad", w: "Eine Radfahrerin", pron: "sie", m: [60, 70, 80], v1: [25, 30, 36], v2: [10, 15, 20] },
    { k: "Güterzug", w: "Ein Güterzug", pron: "er", m: [200000, 400000, 600000], v1: [72, 90, 108], v2: [36, 54, 72] },
    { k: "Skatepark", w: "Ein Skater", pron: "er", m: [50, 60, 80], v1: [18, 21.6, 25.2], v2: [7.2, 10.8, 14.4] },
  ]);
  const m = pick(rng, x.m);
  const v1k = pick(rng, x.v1);
  const v2k = pick(rng, x.v2.filter((v) => v < v1k));
  if (level === 2) {
    const g = rechne({
      kontext: x.k, aufgabe: `${x.w} (${zg(m, "kg")}) wird durch Reibung von ${zg(v1k, "km/h")} auf ${zg(v2k, "km/h")} abgebremst. Wie viel mechanische Energie wird dabei in thermische Energie umgewandelt?`,
      gegeben: [G("m", "Masse", m, "kg"), G("v₁", "Anfangsgeschwindigkeit", v1k / 3.6, "m/s"), G("v₂", "Endgeschwindigkeit", v2k / 3.6, "m/s")], gesucht: ["E_th", "umgewandelte Energie", "J", { units: ["J", "kJ", "N", "kg"], stellen: 3 }],
      formel: F("E_th = ½ · m · (v₁² − v₂²)", "m*(v₁^2-v₂^2)/2", ["E_th", "m", "v₁", "v₂"], [{ gleichung: "E_th = ½ · m · (v₁ − v₂)²", grund: "Es ist die Differenz der Bewegungsenergien. Die Geschwindigkeiten werden erst quadriert und dann subtrahiert." }, { gleichung: "E_th = ½ · m · (v₁² + v₂²)", grund: "Die Energie, die umgewandelt wird, ist der Unterschied der Bewegungsenergien, also eine Differenz." }, "E_th = m · (v₁² − v₂²)"], undefined, "Anfangs- minus Endenergie: $E_{kin,1} - E_{kin,2}$."),
      antwort: "Es werden {wert} in thermische Energie umgewandelt.",
    }, 2, rng);
    g.steps = [vorabUmrechnen([{ symbol: "v₁", wert: v1k, von: "km/h", nach: "m/s" }, { symbol: "v₂", wert: v2k, von: "km/h", nach: "m/s" }]), ...g.steps];
    return g;
  }
  const s = pick(rng, [20, 25, 40, 50, 80, 100, 150, 200]);
  const g3 = rechne({
    kontext: x.k, aufgabe: `${x.w} (${zg(m, "kg")}) wird auf einer Strecke von ${zg(s, "m")} durch Reibung von ${zg(v1k, "km/h")} auf ${zg(v2k, "km/h")} abgebremst. Wie groß ist die Reibungskraft im Mittel?`,
    gegeben: [G("m", "Masse", m, "kg"), G("v₁", "Anfangsgeschwindigkeit", v1k / 3.6, "m/s"), G("v₂", "Endgeschwindigkeit", v2k / 3.6, "m/s"), G("s", "Bremsstrecke", s, "m")], gesucht: ["F_R", "mittlere Reibungskraft", "N", { units: ["N", "kN", "J", "kg"], stellen: 3 }],
    formel: F("F_R = m · (v₁² − v₂²) : (2 · s)", "m*(v₁^2-v₂^2)/(2*s)", ["F_R", "m", "v₁", "v₂", "s"], [{ gleichung: "F_R = m · (v₁² − v₂²) : s", grund: "Der Faktor 2 fehlt: Die Bewegungsenergie hat den Faktor ½. Aus $F_R \\cdot s = \\frac{1}{2} m (v_1^{2} - v_2^{2})$ folgt der Faktor 2 im Nenner." }, { gleichung: "F_R = (v₁² − v₂²) : (2 · s)", grund: "Die Masse fehlt. Die Bewegungsenergie hängt von der Masse ab." }, "F_R = m · (v₁ − v₂)² : (2 · s)"], undefined, "Die Reibungsarbeit $F_R \\cdot s$ ist so groß wie die Abnahme der Bewegungsenergie."),
    antwort: "Die mittlere Reibungskraft beträgt {wert}.",
  }, 3, rng);
  g3.steps = [vorabUmrechnen([{ symbol: "v₁", wert: v1k, von: "km/h", nach: "m/s" }, { symbol: "v₂", wert: v2k, von: "km/h", nach: "m/s" }]), ...g3.steps];
  return g3;
}
export const emechReibungVerlust: BlockDef = block("emech-reibung-verlust", reibungVerlust, { 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

const VERSUCHE: VersuchSpec[] = [
  { frage: "Gilt der Energieerhaltungssatz für eine Kugel, die eine Rampe hinabrollt?", phasen: ["Frage: Entspricht die Bewegungsenergie unten der Abnahme der potenziellen Energie?", "Vermutung: Beide Energien sind etwa gleich groß.", "Aufbau: Rampe mit Lichtschranke am unteren Ende, Metermaß für die Höhe.", "Durchführung: Kugel aus verschiedenen Höhen loslassen, Höhe und Geschwindigkeit messen.", "Auswertung: Beide Energien berechnen und vergleichen."], veraendern: "die Starthöhe", messen: "die Geschwindigkeit unten", gleich: ["die Masse der Kugel", "die Neigung der Rampe", "die Position der Lichtschranke", "die Art der Kugel"], geraete: [{ groesse: "Höhe", geraet: "Maßband" }, { groesse: "Geschwindigkeit", geraet: "Lichtschranke mit Zeitmessung" }, { groesse: "Masse", geraet: "Waage" }, { groesse: "Rampenlänge", geraet: "Metermaß" }], extraGeraete: ["Thermometer", "Federwaage"] },
  { frage: "Hängt die Geschwindigkeit eines Pendels im tiefsten Punkt von der Auslenkung ab?", phasen: ["Frage: Wie hängt die Geschwindigkeit im tiefsten Punkt von der Anfangshöhe ab?", "Vermutung: Je höher der Start, desto schneller unten.", "Aufbau: Fadenpendel mit Lichtschranke im tiefsten Punkt.", "Durchführung: Pendel aus verschiedenen Höhen loslassen, Geschwindigkeit messen.", "Auswertung: Geschwindigkeit gegen die Höhe auftragen."], veraendern: "die Anfangshöhe", messen: "die Geschwindigkeit im tiefsten Punkt", gleich: ["die Masse der Kugel", "die Länge des Fadens", "der Ort der Lichtschranke", "der Ort des Versuchs"], geraete: [{ groesse: "Höhe", geraet: "Maßband" }, { groesse: "Geschwindigkeit", geraet: "Lichtschranke mit Zeitmessung" }, { groesse: "Masse", geraet: "Waage" }, { groesse: "Fadenlänge", geraet: "Metermaß" }], extraGeraete: ["Voltmeter", "Thermometer"] },
  { frage: "Wie viel mechanische Energie wandelt die Reibung auf einer Rutsche um?", phasen: ["Frage: Wie viel Bewegungsenergie fehlt unten gegenüber der Abnahme der potenziellen Energie?", "Vermutung: Je rauer die Rutsche, desto mehr fehlt.", "Aufbau: Rutsche mit Lichtschranke unten und Maßband.", "Durchführung: Gleichen Körper rutschen lassen, Höhe und Endgeschwindigkeit messen.", "Auswertung: Energien vergleichen und Differenz bestimmen."], veraendern: "die Oberfläche der Rutsche", messen: "die Endgeschwindigkeit", gleich: ["die Starthöhe", "die Masse des Körpers", "die Neigung der Rutsche", "der Startpunkt"], geraete: [{ groesse: "Höhe", geraet: "Maßband" }, { groesse: "Geschwindigkeit", geraet: "Lichtschranke mit Zeitmessung" }, { groesse: "Masse", geraet: "Waage" }, { groesse: "Rutschenlänge", geraet: "Metermaß" }], extraGeraete: ["Voltmeter", "Federwaage"] },
  { frage: "Wie hängt die Geschwindigkeit eines Wagens am Ende einer Fahrbahn von der Fahrstrecke ab?", phasen: ["Frage: Wie ändert sich die Bewegungsenergie eines Wagens mit der Starthöhe?", "Vermutung: Doppelte Höhe bedeutet doppelte Bewegungsenergie.", "Aufbau: Schiefe Bahn mit Bewegungssensor.", "Durchführung: Wagen aus mehreren Höhen starten, Geschwindigkeit am Ende messen.", "Auswertung: Bewegungsenergie gegen Starthöhe auftragen."], veraendern: "die Starthöhe", messen: "die Geschwindigkeit am Ende der Bahn", gleich: ["die Masse des Wagens", "die Länge der Bahn", "die Reibung der Bahn", "der Ort des Sensors"], geraete: [{ groesse: "Höhe", geraet: "Maßband" }, { groesse: "Geschwindigkeit", geraet: "Bewegungssensor" }, { groesse: "Masse", geraet: "Waage" }, { groesse: "Bahnlänge", geraet: "Metermaß" }], extraGeraete: ["Thermometer", "Amperemeter"] },
];
function versuchPlanenBlock(level: Level, rng: Rng): Gen {
  if (level < 3) {
    const v = pick(rng, level === 1 ? VERSUCHE.slice(0, 2) : VERSUCHE.slice(2));
    const gleich = sample(rng, v.gleich, 3);
    const geraete = sample(rng, v.geraete, 3);
    const a = versuchPlanen({ ...v, gleich, geraete, extraGeraete: sample(rng, v.extraGeraete ?? [], 2) }, rng);
    // Sortier-Kärtchen dürfen nie schon richtig liegen: dann die ersten beiden tauschen
    for (const c of a.steps[0].content) {
      if (c.t === "sort" && c.answer.every((x, i) => x === i)) {
        [c.items[0], c.items[1]] = [c.items[1], c.items[0]];
        [c.answer[0], c.answer[1]] = [c.answer[1], c.answer[0]];
      }
    }
    return aus(a, "Versuch planen");
  }
  const x = pick(rng, [{ k: "Lichtschranke", g: "Wagen auf der Rampe", v0: 2.4 }, { k: "Pendel", g: "Pendelkugel im tiefsten Punkt", v0: 1.8 }, { k: "Kugelbahn", g: "Kugel am Ende der Bahn", v0: 3.1 }, { k: "Rutsche", g: "Körper am Ende der Rutsche", v0: 4.2 }]);
  const werte = Array.from({ length: 5 }, () => rund(x.v0 + (rng() - 0.5) * 0.12 * x.v0, 3));
  const a = messunsicherheit({ stufe: 3, aufgabe: `Du misst ${x.k === "Pendel" ? "mehrmals" : "fünfmal"} die Geschwindigkeit: ${x.g}. Die Energieerhaltung soll mit der Unsicherheit beurteilt werden.`, symbol: "v", name: "Geschwindigkeit", einheit: "m/s", werte, skalenteil: 0.1 }, rng);
  return aus(a, x.k);
}
export const emechVersuchPlanen: BlockDef = block("emech-versuch-planen", versuchPlanenBlock);

// ---------------------------------------------------------------------------

const PROBLEME = [
  { k: "Kugelbahn", t: "Eine Kugel rollt aus der Ruhe eine reibungsfreie Bahn hinab. Wie schnell ist sie unten?", schritte: ["System und Zustände festlegen (oben, unten)", "Energien am Anfang aufschreiben", "Energien am Ende aufschreiben", "Energiebilanz ansetzen (Anfang gleich Ende)", "Nach der gesuchten Größe umstellen", "Zahlen einsetzen, ausrechnen und prüfen"] },
  { k: "Bungee", t: "Ein Springer fällt an einem Gummiseil, bis es maximal gespannt ist. Wie weit fällt er?", schritte: ["System und Zustände festlegen (oben, tiefster Punkt)", "Energien oben aufschreiben (potenziell)", "Energien im tiefsten Punkt aufschreiben (Spannenergie)", "Energiebilanz ansetzen", "Nach der gesuchten Strecke umstellen", "Zahlen einsetzen, ausrechnen und prüfen"] },
  { k: "Looping", t: "Ein Wagen durchfährt einen Looping. Wie hoch muss er starten?", schritte: ["System und Zustände festlegen (Start, höchster Punkt im Looping)", "Mindestgeschwindigkeit oben bestimmen", "Energien am Start aufschreiben", "Energien oben im Looping aufschreiben", "Energiebilanz ansetzen und nach der Starthöhe umstellen", "Zahlen einsetzen, ausrechnen und prüfen"] },
  { k: "Pendel", t: "Eine Pendelkugel schwingt aus der Auslenkung nach unten. Wie schnell ist sie im tiefsten Punkt?", schritte: ["System und Zustände festlegen (Auslenkung, tiefster Punkt)", "Energien in der Auslenkung aufschreiben", "Energien im tiefsten Punkt aufschreiben", "Energiebilanz ansetzen", "Nach der Geschwindigkeit umstellen", "Zahlen einsetzen, ausrechnen und prüfen"] },
  { k: "Flipper", t: "Eine Kugel wird durch eine gespannte Feder nach oben geschossen. Wie hoch fliegt sie?", schritte: ["System und Zustände festlegen (gespannte Feder, höchster Punkt)", "Energien bei der gespannten Feder aufschreiben", "Energien am höchsten Punkt aufschreiben", "Energiebilanz ansetzen", "Nach der Höhe umstellen", "Zahlen einsetzen, ausrechnen und prüfen"] },
  { k: "Bremsweg", t: "Ein Auto bremst bis zum Stillstand. Wie lang ist der Bremsweg?", schritte: ["System und Zustände festlegen (Fahrt, Stillstand)", "Energien am Anfang aufschreiben (Bewegungsenergie)", "Energien am Ende aufschreiben (thermische Energie durch Reibung)", "Energiebilanz ansetzen", "Nach dem Bremsweg umstellen", "Zahlen einsetzen, ausrechnen und prüfen"] },
];
const PROBLEM_2: Frage[] = [
  { kontext: "Skateboard", situation: "Ein Skater startet in Ruhe oben in einer Halfpipe (Höhe $h$) und rollt reibungsfrei zum tiefsten Punkt. Gesucht ist seine Geschwindigkeit dort.", frage: "Welche Energien hat er im Anfangszustand und im Endzustand?", richtig: "Anfang: nur potenzielle Energie $m g h$. Ende: nur Bewegungsenergie $\\frac{1}{2} m v^{2}$.", falsche: ["Anfang: nur Bewegungsenergie. Ende: nur potenzielle Energie.", "Anfang: potenzielle und Bewegungsenergie. Ende: nur potenzielle Energie.", "Anfang und Ende: nur potenzielle Energie.", "Anfang: nur potenzielle Energie. Ende: potenzielle und Bewegungsenergie.", "Anfang und Ende: nur Bewegungsenergie."], hinweis: "Beim Start ruht der Skater. Der tiefste Punkt ist das Bezugsniveau.", erklaerung: "Oben ist $v = 0$, also keine Bewegungsenergie. Unten ist $h = 0$, also keine potenzielle Energie." },
  { kontext: "Fall", situation: "Ein Ball wird mit der Geschwindigkeit $v_0$ von einem Dach der Höhe $h$ nach oben geworfen. Gesucht ist die Geschwindigkeit am Boden.", frage: "Welche Energien hat der Ball im Anfangs- und im Endzustand (Bezugsniveau Boden)?", richtig: "Anfang: potenzielle und Bewegungsenergie. Ende: nur Bewegungsenergie.", falsche: ["Anfang: nur potenzielle Energie. Ende: nur Bewegungsenergie.", "Anfang: nur Bewegungsenergie. Ende: nur potenzielle Energie.", "Anfang und Ende: nur Bewegungsenergie.", "Anfang: potenzielle und Bewegungsenergie. Ende: potenzielle und Bewegungsenergie.", "Anfang: nur potenzielle Energie. Ende: nur potenzielle Energie."], hinweis: "Auf dem Dach hat der Ball Höhe und Geschwindigkeit. Am Boden ist die Höhe null.", erklaerung: "Anfangs: $m g h + \\frac{1}{2} m v_0^{2}$. Am Boden nur noch $\\frac{1}{2} m v^{2}$." },
  { kontext: "Feder", situation: "Eine Feder wird gespannt und schießt dann eine Kugel senkrecht nach oben. Gesucht ist die Steighöhe der Kugel.", frage: "Welche Energien hat das System beim Start und am höchsten Punkt?", richtig: "Start: nur Spannenergie der Feder. Höchster Punkt: nur potenzielle Energie der Kugel.", falsche: ["Start: nur potenzielle Energie. Höchster Punkt: nur Spannenergie.", "Start: Bewegungsenergie und Spannenergie. Höchster Punkt: Bewegungsenergie.", "Start und höchster Punkt: nur Spannenergie.", "Start: nur Spannenergie. Höchster Punkt: Bewegungsenergie.", "Start: nur Bewegungsenergie. Höchster Punkt: nur Spannenergie."], hinweis: "Am höchsten Punkt steht die Kugel kurz still.", erklaerung: "Gespannte Feder: Energie als Spannenergie. Im höchsten Punkt: potenzielle Energie, die Geschwindigkeit ist null." },
  { kontext: "Bremsen", situation: "Ein Auto fährt mit $v$ und bremst bis zum Stillstand. Wir bilanzieren Anfang (Fahrt) und Ende (Stillstand).", frage: "Welche Energiearten kommen in der Bilanz vor?", richtig: "Anfang: Bewegungsenergie. Ende: thermische Energie durch Reibung (und keine Bewegungsenergie).", falsche: ["Anfang: potenzielle Energie. Ende: Bewegungsenergie.", "Anfang: Bewegungsenergie. Ende: Bewegungsenergie.", "Anfang: Bewegungsenergie. Ende: potenzielle Energie.", "Anfang: thermische Energie. Ende: Bewegungsenergie.", "Anfang und Ende: nur potenzielle Energie."], hinweis: "Wohin geht die Bewegungsenergie beim Bremsen?", erklaerung: "Die Bewegungsenergie wird durch Reibung in thermische Energie umgewandelt." },
  { kontext: "Pendel", situation: "Ein Pendel wird um die Höhe $h$ angehoben und losgelassen. Gesucht ist die Geschwindigkeit im tiefsten Punkt.", frage: "Wie lautet die richtige Bilanz?", richtig: "$m g h = \\frac{1}{2} m v^{2}$", falsche: ["$m g h = m v^{2}$", "$\\frac{1}{2} m g h = m v$", "$m g h = \\frac{1}{2} m v$", "$m g = \\frac{1}{2} m v^{2}$", "$\\frac{1}{2} m g h = \\frac{1}{2} m v^{2}$"], hinweis: "Oben nur Höhenenergie, unten nur Bewegungsenergie.", erklaerung: "Die potenzielle Energie oben wird zur Bewegungsenergie unten." },
];
function problemloesen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const p = pick(rng, PROBLEME);
    return { intro: text(`${p.t} Die Masse beträgt ${zg(pick(rng, [0.1, 0.2, 0.5, 1, 2, 5, 10, 50, 80, 1000]), "kg")}.`), steps: [schritt("Bringe die Schritte der Lösung in die richtige Reihenfolge.", [ordnen(rng, p.schritte, "von der ersten bis zur letzten Überlegung")], "Zuerst überlegst du, welche Zustände es gibt. Gerechnet wird erst am Ende.", p.schritte.map((s, i) => `${i + 1}. ${s}`).join("\n"))], context: p.k };
  }
  if (level === 2) return frage(PROBLEM_2, rng);
  const m = pick(rng, [0.1, 0.2, 0.5, 1]), h = pick(rng, [0.1, 0.2, 0.3, 0.5, 1]), D = pick(rng, [50, 100, 200, 500]);
  const x = pick(rng, [{ k: "Flipper", t: "Eine Kugel" }, { k: "Wagen", t: "Ein Wagen" }, { k: "Spielzeug", t: "Eine Spielzeugkugel" }, { k: "Prellbock", t: "Ein Experimentierwagen" }]);
  return rechne({
    kontext: x.k, aufgabe: `${x.t} (${zg(m, "kg")}) rollt reibungsfrei aus der Ruhe eine Rampe hinab, deren oberes Ende ${zg(h, "m")} höher liegt als das untere. Am Fuß der Rampe trifft ${x.k === "Wagen" || x.k === "Prellbock" ? "er" : "sie"} auf eine Feder mit der Federkonstanten ${zg(D, "N/m", "D")} und drückt sie zusammen, bis ${x.k === "Wagen" || x.k === "Prellbock" ? "er" : "sie"} zum Stillstand kommt. Rechne mit ${zg(9.81, "m/s²", "g")}. Wie weit wird die Feder zusammengedrückt? Die Spannenergie der Feder beträgt $\\frac{1}{2} D s^{2}$.`,
    gegeben: [G("m", "Masse", m, "kg"), G("g", "Fallbeschleunigung", 9.81, "m/s²"), G("h", "Höhenunterschied", h, "m"), G("D", "Federkonstante", D, "N/m")], gesucht: ["s", "Verkürzung der Feder", "m", { units: ["m", "cm", "J", "N"], stellen: 3 }],
    formel: F("s = sqrt(2 · m · g · h : D)", "sqrt(2*m*g*h/D)", ["s", "m", "g", "h", "D"], [{ gleichung: "s = 2 · m · g · h : D", grund: "Die Wurzel fehlt: Aus $m g h = \\frac{1}{2} D s^{2}$ folgt $s = \\sqrt{\\frac{2 m g h}{D}}$." }, { gleichung: "s = sqrt(m · g · h : D)", grund: "Der Faktor 2 fehlt unter der Wurzel." }, "s = sqrt(2 · D : (m · g · h))"], undefined, "Setze die Höhenenergie am Start gleich der Spannenergie am Ende: $m g h = \\frac{1}{2} D s^{2}$."),
    antwort: "Die Feder wird um {wert} zusammengedrückt.",
  }, 3, rng);
}
export const emechProblemloesen: BlockDef = block("emech-problemloesen", problemloesen, { 3: "wtr" });

// ---------------------------------------------------------------------------

const KRITERIEN = [
  { bereich: "Physik", bsp: ["Wie groß ist der Wirkungsgrad der Anlage?", "Wie viel Energie wird pro Sekunde umgesetzt?", "Welche Energiearten sind beteiligt?", "Wie viel thermische Energie entsteht?"] },
  { bereich: "Wirtschaft", bsp: ["Wie hoch sind die Kosten für Anschaffung und Betrieb?", "Wie viele Arbeitsplätze entstehen?", "Wie lange dauert es, bis sich die Anlage bezahlt macht?", "Wie teuer ist der Strom pro Kilowattstunde?"] },
  { bereich: "Umwelt", bsp: ["Wie viel Kohlenstoffdioxid entsteht?", "Wie stark wird die Landschaft verändert?", "Wie viel Müll entsteht?", "Wie viel Fläche wird benötigt?"] },
  { bereich: "Werte", bsp: ["Ist das gerecht gegenüber künftigen Generationen?", "Passt es zu dem, was mir wichtig ist?", "Wie wichtig ist mir ein schöner Ausblick?", "Würde ich das neben meinem Haus akzeptieren?"] },
];
const MATRIZEN: { k: string; aufgabe: string; kriterien: string[]; optionen: string[]; gewichte: number[][] }[] = [
  { k: "Stromquelle", aufgabe: "Eine Gemeinde möchte ihre Stromversorgung erneuern. Drei Möglichkeiten werden mit Noten von 1 (schlecht) bis 5 (sehr gut) bewertet.", kriterien: ["Wirkungsgrad", "Kosten", "Umweltbelastung"], optionen: ["Windpark", "Solarpark", "Gaskraftwerk"], gewichte: [[2, 2, 3], [1, 3, 2]] },
  { k: "Fahrzeug", aufgabe: "Ein Haushalt vergleicht drei Fahrzeuge für den Alltag. Die Noten gehen von 1 (schlecht) bis 5 (sehr gut).", kriterien: ["Energieverbrauch", "Anschaffungskosten", "Umweltbelastung"], optionen: ["Elektroauto", "Benziner", "Fahrrad"], gewichte: [[3, 1, 2], [2, 2, 2]] },
  { k: "Heizung", aufgabe: "Für ein Schulgebäude werden drei Heizsysteme verglichen. Die Noten gehen von 1 (schlecht) bis 5 (sehr gut).", kriterien: ["Wirkungsgrad", "Kosten", "Umweltbelastung"], optionen: ["Wärmepumpe", "Gasheizung", "Holzpellets"], gewichte: [[3, 2, 2], [2, 3, 3]] },
  { k: "Beleuchtung", aufgabe: "Die Schule soll neue Lampen bekommen. Die Noten gehen von 1 (schlecht) bis 5 (sehr gut).", kriterien: ["Energieverbrauch", "Kosten", "Lebensdauer"], optionen: ["LED", "Halogen", "Leuchtstoffröhre"], gewichte: [[3, 2, 1], [2, 2, 2]] },
];
const BEWERTEN_3: Frage[] = [
  { kontext: "Physik oder Meinung", frage: "Bei einer Bewertung steht das Kriterium „Wirkungsgrad“ neben dem Kriterium „Schönheit der Landschaft“. Was unterscheidet beide?", richtig: "Der Wirkungsgrad lässt sich messen und rechnen. Wie wichtig die Landschaft ist, hängt von persönlichen Werten ab.", falsche: ["Beide lassen sich genau messen.", "Beide sind reine Geschmackssache.", "Der Wirkungsgrad ist Geschmackssache, die Landschaft nicht.", "Der Wirkungsgrad hat keinen Einfluss auf die Entscheidung.", "Es gibt keinen Unterschied."], hinweis: "Welche Aussage kann man mit einem Messgerät prüfen?", erklaerung: "Physik liefert Zahlen, etwa den Wirkungsgrad. Die Gewichtung der Kriterien ist eine Wertentscheidung." },
  { kontext: "Gewichtung", frage: "Zwei Gruppen bewerten dieselben Kraftwerke mit denselben Noten, kommen aber zu verschiedenen Ergebnissen. Woran kann das liegen?", richtig: "An der Gewichtung der Kriterien. Sie hängt davon ab, was den Gruppen wichtiger ist.", falsche: ["Eine Gruppe hat falsch gerechnet.", "An den Naturgesetzen, die für beide Gruppen verschieden sind.", "Die Noten ändern sich je nach Gruppe, die Physik nicht.", "Es gibt immer nur ein richtiges Ergebnis.", "An der Masse der Kraftwerke."], hinweis: "Was fließt in die Bewertung außer den Noten ein?", erklaerung: "Die Noten beschreiben Eigenschaften. Die Gewichte drücken Werte aus und können sich unterscheiden." },
  { kontext: "Physikalisch begründbar", frage: "Welche Aussage ist physikalisch begründbar, nicht nur eine Meinung?", richtig: "Bei der Wärmepumpe wird aus einer Kilowattstunde Strom mehr als eine Kilowattstunde Wärme nutzbar, weil sie Umweltwärme einbezieht.", falsche: ["Die Wärmepumpe ist die schönste Heizung.", "Gas ist immer besser, weil es gemütlich aussieht.", "Strom ist grundsätzlich schlecht.", "Alle Heizungen sind gleich gut.", "Windräder sind hässlich."], hinweis: "Prüfe: Lässt sich die Aussage mit Zahlen und Naturgesetzen überprüfen?", erklaerung: "Die Aussage über den Wirkungsgrad lässt sich messen und rechnen. Die anderen sind Geschmacksurteile." },
  { kontext: "Grenzen", frage: "Eine Klasse soll entscheiden, ob ein Windrad am Dorfrand gebaut wird. Was kann die Physik dazu beitragen, was nicht?", richtig: "Sie kann die Leistung, die Energieausbeute und die Wirkungsgrade berechnen. Ob das Windrad gebaut werden soll, ist eine Wertentscheidung.", falsche: ["Sie kann die Entscheidung allein treffen.", "Sie kann nichts beitragen.", "Sie kann bestimmen, was schön aussieht.", "Sie kann nur die Kosten berechnen.", "Sie kann bestimmen, was gerecht ist."], hinweis: "Unterscheide Messbares von Wertungen.", erklaerung: "Physik beschreibt, was passiert. Was wir wollen, entscheiden wir als Gesellschaft." },
  { kontext: "Kompromiss", frage: "Option A hat den besten Wirkungsgrad, Option B ist am billigsten. Wie kommt man zu einer Entscheidung?", richtig: "Man legt fest, wie wichtig Wirkungsgrad und Kosten sind, und bewertet beide Optionen mit diesen Gewichten.", falsche: ["Man wählt immer die Option mit dem besten Wirkungsgrad.", "Man wählt immer die billigste Option.", "Man würfelt.", "Man fragt nur die Physik.", "Man nimmt die Option, die zuerst genannt wurde."], hinweis: "Beide Kriterien sind wichtig. Wie kann man sie vergleichen?", erklaerung: "Mit Gewichten und Noten wird jedes Kriterium berücksichtigt. Die Gewichte sind eine Wertentscheidung." },
];
function bewerten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = KRITERIEN.map((k) => ({ links: pick(rng, k.bsp), rechts: k.bereich }));
    return { intro: [], steps: [schritt("Zu welchem Bereich gehört jede Frage? Ordne zu.", [zuordnen(rng, paare)], "Physik misst und rechnet. Wirtschaft geht um Geld, Umwelt um Natur, Werte um persönliche Überzeugungen.", paare.map((p) => `${p.links} → ${p.rechts}`).join("\n"))], context: "Bereiche" };
  }
  if (level === 2) {
    const z = pick(rng, MATRIZEN);
    const g = pick(rng, z.gewichte);
    let noten: number[][] = [];
    for (let i = 0; i < 40; i++) {
      noten = z.optionen.map(() => z.kriterien.map(() => between(rng, 1, 5)));
      const werte = noten.map((n) => n.reduce((s, x, k) => s + x * g[k]!, 0));
      const best = Math.max(...werte);
      if (werte.filter((w) => w === best).length === 1) break;
    }
    const spec: MatrixSpec = { aufgabe: z.aufgabe, kriterien: z.kriterien.map((name, i) => ({ name, gewicht: g[i]! })), optionen: z.optionen.map((name, i) => ({ name, noten: noten[i]! })) };
    return aus(entscheidungsmatrix(spec, rng), z.k);
  }
  return frage(BEWERTEN_3, rng);
}
export const emechBewerten: BlockDef = block("emech-bewerten", bewerten);

export const phy11EmechBlocks: BlockDef[] = [emechEkin, emechEpot, emechErhaltungRechnen, emechEnergiebilanz, emechReibungVerlust, emechVersuchPlanen, emechProblemloesen, emechBewerten];
void sample;
