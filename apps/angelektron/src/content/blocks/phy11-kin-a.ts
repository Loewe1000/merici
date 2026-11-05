// Physik Jahrgang 11, Kapitel 1 „Bewegungen“, Abschnitte 1.1 bis 1.4 (Katalog: catalog-physik11.ts, Plan: docs/physik/plan/KATALOG-JG11.md).
// Die Zahlen rechnen die Formate (ggfra, steigungFlaeche, messreihe, diagrammUmwandeln, bewegungsbild, einheitUmrechnen), nicht die Generatoren.
// Blöcke: kin-groessen-einheiten, kin-bezugssystem, kin-stroboskop, kin-v-konstant, kin-ts-diagramm, kin-tv-flaeche, kin-diagramm-umwandeln-konst,
// kin-begegnung, kin-bezugssystemwechsel, kin-mittlere-momentane, kin-a-definition, kin-tv-steigung, kin-diagramm-umwandeln,
// kin-gleichmaessig-formeln, kin-bremsweg, kin-beschleunigung-auswerten, kin-fall-idealisierung, kin-fall-formeln, kin-fall-diagramme,
// kin-fall-ortsfaktor, kin-fall-messreihe.
import { diagrammUmwandeln } from "../physik/diagrammUmwandeln";
import { bewegungsbild } from "../physik/kernformate";
import { messreihe } from "../physik/messreihe";
import { skalaAblesen } from "../physik/skala";
import { steigungFlaeche, type SfGroesse } from "../physik/steigungFlaeche";
import { tabelle, zahlGap, zg } from "../physik/formatkit";
import type { BlockDef, Content, Level, Rng } from "../types";
import { multiChoice } from "./util-common";
import { aus, between, block, vorabUmrechnen, F, frage, G, pick, rechne, rund, sample, schritt, shuffled, text, wahl, type Frage, type Gen, type GgfraFalsch } from "./phy11-util";

const DEUTUNG_V = { richtig: "Die Steigung ist die Geschwindigkeit in diesem Abschnitt.", falsch: ["Die Steigung ist die Beschleunigung in diesem Abschnitt.", "Die Steigung ist der gesamte Weg.", "Die Steigung ist die Zeit des Abschnitts."] };
const nl = (...teile: string[]) => teile.join("\n");

// ===========================================================================
// 1.1 Bewegungen beschreiben

/** Stufe 1: v = s : t mit glatten Zahlen; Stufe 2: Einheiten mischen; Stufe 3: mittlere Geschwindigkeit aus Teilstrecken */
interface Lauf { k: string; satz: (s: string, t: string) => string; frage: string; v: number[]; t: number[] }
const GROESSEN_1: Lauf[] = [
  { k: "Sprint", satz: (s, t) => `Eine Läuferin sprintet ${s} in ${t}.`, frage: "Wie schnell ist sie im Durchschnitt?", v: [6, 8, 10], t: [5, 10, 20] },
  { k: "Fahrrad", satz: (s, t) => `Ein Junge fährt mit dem Fahrrad ${s} in ${t}.`, frage: "Wie schnell ist er im Durchschnitt?", v: [4, 5, 6, 8], t: [10, 20, 30] },
  { k: "Hund", satz: (s, t) => `Ein Hund rennt ${s} in ${t} über die Wiese.`, frage: "Wie schnell ist er im Durchschnitt?", v: [5, 6, 7, 8], t: [4, 5, 10] },
  { k: "Ball", satz: (s, t) => `Ein Ball rollt ${s} in ${t} über den Hallenboden.`, frage: "Wie schnell ist er im Durchschnitt?", v: [2, 3, 4, 5], t: [4, 6, 10] },
  { k: "Inliner", satz: (s, t) => `Eine Inlineskaterin gleitet ${s} in ${t} über die Promenade.`, frage: "Wie schnell ist sie im Durchschnitt?", v: [4, 5, 6], t: [10, 15, 30] },
  { k: "Schwimmen", satz: (s, t) => `Ein Schwimmer krault ${s} in ${t} durch das Becken.`, frage: "Wie schnell ist er im Durchschnitt?", v: [1, 2], t: [20, 30, 40, 50] },
  { k: "Roller", satz: (s, t) => `Ein Kind fährt mit dem Tretroller ${s} in ${t} den Schulweg entlang.`, frage: "Wie schnell ist es im Durchschnitt?", v: [2, 3, 4], t: [20, 30, 50] },
  { k: "Pferd", satz: (s, t) => `Ein Pferd galoppiert ${s} in ${t} über die Koppel.`, frage: "Wie schnell ist es im Durchschnitt?", v: [8, 10, 12], t: [5, 10, 20] },
];
const V_FALSCH = [{ gleichung: "v = s · t", grund: "Die Geschwindigkeit ist der Weg durch die Zeit, nicht Weg mal Zeit." }, { gleichung: "v = t : s", grund: "Zähler und Nenner sind vertauscht: Die Geschwindigkeit ist Weg durch Zeit." }, "s = v : t"];

/** Weg in km und Zeit in min: Ergebnis in km/h (v, t) oder in m/s */
interface KmMin { k: string; satz: (s: string, t: string) => string; v: number[]; t: number[] }
const KM_H: KmMin[] = [
  { k: "Zug", satz: (s, t) => `Ein Regionalzug legt ${s} in ${t} zurück.`, v: [60, 90, 120], t: [20, 30, 40, 60] },
  { k: "Radtour", satz: (s, t) => `Auf einer Radtour fährt eine Gruppe ${s} in ${t}.`, v: [12, 15, 18, 20, 24], t: [30, 40, 45, 60] },
  { k: "Bus", satz: (s, t) => `Ein Stadtbus fährt ${s} in ${t}.`, v: [24, 30, 36, 45], t: [20, 30, 40] },
  { k: "Fähre", satz: (s, t) => `Eine Fähre legt ${s} in ${t} zurück.`, v: [18, 24, 30, 36], t: [20, 30, 45] },
  { k: "Auto", satz: (s, t) => `Ein Auto fährt auf der Landstraße ${s} in ${t}.`, v: [60, 72, 90, 100], t: [15, 30, 45, 60] },
];
const M_S: KmMin[] = [
  { k: "Joggen", satz: (s, t) => `Eine Joggerin läuft ${s} in ${t}.`, v: [2.5, 3, 4, 5], t: [20, 30, 40, 50] },
  { k: "Radfahren", satz: (s, t) => `Ein Radfahrer fährt ${s} in ${t}.`, v: [4, 5, 6, 8], t: [10, 20, 25, 30] },
  { k: "Spaziergang", satz: (s, t) => `Eine Familie geht ${s} in ${t} spazieren.`, v: [1, 1.5, 2], t: [20, 30, 50, 60] },
  { k: "Inlineskates", satz: (s, t) => `Eine Inlineskaterin gleitet ${s} in ${t} über die Promenade.`, v: [4, 5, 6], t: [10, 20, 30] },
];
const TEIL = [
  { k: "Radtour", a: ["Zuerst", "fährst du", "Danach", "fährst du"], ort: "Radtour" },
  { k: "Ausflug", a: ["Zuerst", "fährt die Klasse mit dem Bus", "Danach", "geht sie zu Fuß weiter"], ort: "Ausflug" },
  { k: "Wanderung", a: ["Zuerst", "wandert eine Gruppe", "Danach", "fährt sie mit der Seilbahn"], ort: "Wanderung" },
];

function groessenEinheiten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, GROESSEN_1);
    const v = pick(rng, x.v), t = pick(rng, x.t), s = v * t;
    return rechne({
      kontext: x.k, aufgabe: `${x.satz(zg(s, "m"), zg(t, "s"))} ${x.frage}`,
      gegeben: [G("s", "Weg", s, "m"), G("t", "Zeit", t, "s")], gesucht: ["v", "Geschwindigkeit", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
      formel: F("v = s : t", "s/t", ["v", "s", "t"], V_FALSCH), antwort: `Die mittlere Geschwindigkeit beträgt {wert}.`,
    }, 1, rng);
  }
  if (level === 2) {
    // Weg in km, Zeit in min: Ergebnis in km/h oder in m/s (genau diese Einheit)
    const inMs = rng() < 0.4;
    const x = pick(rng, inMs ? M_S : KM_H);
    let v = 0, t = 0, s = 0;
    for (let i = 0; i < 300; i++) {
      t = pick(rng, x.t); v = pick(rng, x.v);
      s = inMs ? (v * t * 60) / 1000 : (v * t) / 60;
      if (Number.isInteger(s * 10) && s >= 1) break;
    }
    const ziel = inMs ? "m/s" : "km/h";
    return rechne({
      kontext: x.k, aufgabe: `${x.satz(zg(s, "km"), zg(t, "min"))} Gib die mittlere Geschwindigkeit in $\\mathsf{\\frac{${inMs ? "m}{s" : "km}{h"}}}$ an.`,
      gegeben: [G("s", "Weg", s, "km"), G("t", "Zeit", t, "min")], gesucht: ["v", "Geschwindigkeit", ziel, { exakt: true, units: ["km/h", "m/s", "km", "min"] }],
      formel: F("v = s : t", "s/t", ["v", "s", "t"], V_FALSCH), antwort: `Die mittlere Geschwindigkeit beträgt {wert}.`,
    }, 2, rng);
  }
  // Stufe 3: mittlere Geschwindigkeit aus zwei Teilstrecken
  const x = pick(rng, TEIL);
  let t1 = 0, t2 = 0, s1 = 0, s2 = 0, vm = 0;
  for (let i = 0; i < 200; i++) {
    t1 = pick(rng, [10, 15, 20, 30]); t2 = pick(rng, [20, 30, 40, 45]);
    vm = pick(rng, [12, 15, 18, 20, 24, 30, 36, 48, 60]);
    const gesamt = (vm * (t1 + t2)) / 60;
    if (!Number.isInteger(gesamt * 2) || gesamt < 3) continue;
    s1 = between(rng, 1, gesamt * 2 - 1) / 2; s2 = gesamt - s1;
    if (s1 > 0 && s2 > 0) break;
  }
  return rechne({
    kontext: x.k,
    aufgabe: `Auf einer ${x.ort} gibt es zwei Teilstrecken. ${x.a[0]} ${x.a[1]} ${zg(s1, "km")} in ${zg(t1, "min")}. ${x.a[2]} ${x.a[3]} ${zg(s2, "km")} in ${zg(t2, "min")}. Wie groß ist die mittlere Geschwindigkeit der ganzen Strecke in ${"$\\mathsf{\\frac{km}{h}}$"}?`,
    gegeben: [G("s₁", "erster Weg", s1, "km"), G("t₁", "erste Zeit", t1, "min"), G("s₂", "zweiter Weg", s2, "km"), G("t₂", "zweite Zeit", t2, "min")],
    gesucht: ["v_m", "mittlere Geschwindigkeit", "km/h", { exakt: true, units: ["km/h", "m/s", "km", "min"] }],
    formel: F("v_m = (s₁ + s₂) : (t₁ + t₂)", "(s₁+s₂)/(t₁+t₂)", ["v_m", "s₁", "s₂", "t₁", "t₂"], [
      { gleichung: "v_m = s₁ : t₁ + s₂ : t₂", grund: "Die mittlere Geschwindigkeit ist nicht die Summe der Teilgeschwindigkeiten. Teile den ganzen Weg durch die ganze Zeit." },
      { gleichung: "v_m = (s₁ + s₂) : t₂", grund: "Teile durch die ganze Zeit, nicht nur durch die Zeit des zweiten Abschnitts." },
      "v_m = (s₁ · s₂) : (t₁ + t₂)",
    ], undefined, "Die mittlere Geschwindigkeit ist der ganze Weg durch die ganze Zeit."),
    antwort: "Die mittlere Geschwindigkeit der ganzen Strecke beträgt {wert}.",
  }, 3, rng);
}
export const kinGroessenEinheiten: BlockDef = block("kin-groessen-einheiten", groessenEinheiten);

// ---------------------------------------------------------------------------

/** Orte auf einer Achse: Stufe 1 Ort ablesen, Stufe 2 Verschiebung mit Vorzeichen, Stufe 3 Nullpunkt wechseln */
interface Ding { nom: string; gen: string; kurz: string }
const D = (nom: string, gen: string): Ding => ({ nom, gen, kurz: nom.replace(/^(der|die|das) /, "") });
const ORTE: { k: string; rahmen: string; nullBei: string; plus: string; dinge: Ding[] }[] = [
  { k: "Straße", rahmen: "Auf einer geraden Straße", nullBei: "bei der Schule", plus: "zum Bahnhof", dinge: [D("die Bäckerei", "der Bäckerei"), D("der Kiosk", "des Kiosks"), D("der Park", "des Parks"), D("die Turnhalle", "der Turnhalle"), D("die Bushaltestelle", "der Bushaltestelle"), D("das Schwimmbad", "des Schwimmbads")] },
  { k: "Gleis", rahmen: "Auf einer geraden Bahnstrecke", nullBei: "beim Stellwerk", plus: "nach Norden", dinge: [D("der Bahnsteig", "des Bahnsteigs"), D("die Weiche", "der Weiche"), D("das Signal", "des Signals"), D("die Brücke", "der Brücke"), D("der Prellbock", "des Prellbocks")] },
  { k: "Fluss", rahmen: "Am geraden Ufer eines Flusses", nullBei: "bei der Anlegestelle", plus: "flussabwärts", dinge: [D("die Brücke", "der Brücke"), D("die Mühle", "der Mühle"), D("der Steg", "des Stegs"), D("die Fähre", "der Fähre"), D("die Schleuse", "der Schleuse")] },
];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function bezugssystem(level: Level, rng: Rng): Gen {
  const o = pick(rng, ORTE);
  const [a, b] = sample(rng, o.dinge, 2);
  if (level === 1) {
    const da = between(rng, 5, 30) * 10, db = between(rng, 5, 30) * 10;
    const entgegen = rng() < 0.5;
    const x = entgegen ? -db : db;
    const situation = `${o.rahmen} zeigt die x-Achse ${o.plus}. Der Nullpunkt liegt ${o.nullBei}. ${cap(a!.nom)} liegt ${zg(da, "m")} vom Nullpunkt in Pfeilrichtung, ${b!.nom} liegt ${zg(db, "m")} vom Nullpunkt ${entgegen ? "entgegen der Pfeilrichtung" : "in Pfeilrichtung"}.`;
    const vz = x < 0 ? "−" : "";
    return {
      intro: text(situation),
      steps: [schritt(`Gib den Ort ${b!.gen} auf der x-Achse an.`, [
        { t: "groesse", draw: { gap: "groesse", answer: x, unit: "m", unitMode: "exact", label: "$x =$", units: ["m", "km", "s"], fehler: [{ value: -x, message: x < 0 ? "Der Ort liegt entgegen der Pfeilrichtung vom Nullpunkt aus. Dann ist das Vorzeichen negativ." : "Der Ort liegt in Pfeilrichtung vom Nullpunkt aus. Dann ist das Vorzeichen positiv." }] } },
      ], "Orte in Pfeilrichtung sind positiv, Orte entgegen der Pfeilrichtung sind negativ.", `Der Ort ${b!.gen} ist $x = ${vz}${Math.abs(x)}\\,\\mathsf{m}$.`)],
      context: o.k,
    };
  }
  if (level === 2) {
    let x1 = between(rng, -30, 30) * 10, x2 = between(rng, -30, 30) * 10;
    while (x1 === x2 || Math.abs(x1 - x2) < 100) { x1 = between(rng, -30, 30) * 10; x2 = between(rng, -30, 30) * 10; }
    const wer = pick(rng, ["Ein Wagen", "Ein Fahrrad", "Ein Bollerwagen", "Ein Roller"]);
    return rechne({
      kontext: o.k,
      aufgabe: `${o.rahmen} zeigt die x-Achse ${o.plus}. ${wer} startet am Ort ${zg(x1, "m", "x₁")} und hält am Ort ${zg(x2, "m", "x₂")}. Wie groß ist die Verschiebung?`,
      gegeben: [G("x₁", "Anfangsort", x1, "m"), G("x₂", "Endort", x2, "m")],
      gesucht: ["Δx", "Verschiebung", "m", { exakt: true, units: ["m", "km", "s", "m/s"] }],
      formel: F("Δx = x₂ − x₁", "x₂-x₁", ["Δx", "x₁", "x₂"], [
        { gleichung: "Δx = x₁ − x₂", grund: "Die Verschiebung ist Endort minus Anfangsort, nicht umgekehrt. Sonst stimmt das Vorzeichen nicht." },
        { gleichung: "Δx = x₁ + x₂", grund: "Die Orte werden nicht addiert. Die Verschiebung ist der Unterschied zwischen End- und Anfangsort." },
      ], undefined, "Die Verschiebung zeigt vom Anfangsort zum Endort."),
      antwort: "Die Verschiebung beträgt {wert}.",
    }, 2, rng);
  }
  const x0 = between(rng, 2, 8) * 50 * (rng() < 0.5 ? 1 : -1);
  let xa = between(rng, -20, 20) * 10;
  while (xa === 0 || xa === x0) xa = between(rng, -20, 20) * 10;
  return rechne({
    kontext: o.k,
    aufgabe: `${o.rahmen} zeigt die x-Achse ${o.plus}, der Nullpunkt liegt zuerst ${o.nullBei}. ${cap(a!.nom)} hat in diesem System den Ort ${zg(xa, "m", "x_alt")}. Jetzt wird der Nullpunkt an den Ort ${zg(x0, "m", "x₀")} (im alten System) verlegt. Die Richtung der Achse bleibt gleich. Welchen Ort hat ${a!.nom} im neuen System?`,
    gegeben: [G("x_alt", "Ort im alten System", xa, "m"), G("x₀", "neuer Nullpunkt (alt)", x0, "m")],
    gesucht: ["x_neu", "Ort im neuen System", "m", { exakt: true, units: ["m", "km", "s", "m/s"] }],
    formel: F("x_neu = x_alt − x₀", "x_alt-x₀", ["x_neu", "x_alt", "x₀"], [
      { gleichung: "x_neu = x_alt + x₀", grund: "Wenn der Nullpunkt in Pfeilrichtung wandert, werden alle Orte kleiner. Du musst den neuen Nullpunkt abziehen." },
      { gleichung: "x_neu = x₀ − x_alt", grund: "Das Vorzeichen stimmt nicht: Der neue Ort ist der alte Ort minus der neue Nullpunkt." },
    ], undefined, "Der neue Ort ist der Abstand zum neuen Nullpunkt, mit Vorzeichen."),
    antwort: "Im neuen System hat der Ort den Wert {wert}.",
  }, 3, rng);
}
export const kinBezugssystem: BlockDef = block("kin-bezugssystem", bezugssystem);

// ---------------------------------------------------------------------------

const STROBO = [
  { k: "Luftkissenbahn", obj: "einen Gleiter auf der Luftkissenbahn", einheit: "cm", dt: [0.1, 0.2, 0.5] },
  { k: "Spielzeugauto", obj: "ein Spielzeugauto auf einer Rampe", einheit: "cm", dt: [0.1, 0.2] },
  { k: "Kugel", obj: "eine Kugel auf einer Schiene", einheit: "cm", dt: [0.1, 0.2, 0.25] },
  { k: "Skateboard", obj: "ein Skateboard auf dem Schulhof", einheit: "m", dt: [0.5, 1] },
];
function stroboskop(level: Level, rng: Rng): Gen {
  const s = pick(rng, STROBO);
  const dt = pick(rng, s.dt);
  const x0 = between(rng, 0, 4);
  const n = between(rng, 6, 7);
  const gleichfoermig = level === 2 || (level === 1 && rng() < 0.6);
  let abstaende: number[];
  if (gleichfoermig) {
    const d = s.einheit === "m" ? pick(rng, [1, 1.5, 2, 2.5]) : pick(rng, [2, 3, 4, 5, 6, 8]);
    abstaende = Array.from({ length: n - 1 }, () => d);
  } else {
    const verz = level === 3 && rng() < 0.4;
    const delta = s.einheit === "m" ? pick(rng, [0.5, 1]) : pick(rng, [1, 2]);
    const d0 = verz ? delta * (n - 1) + pick(rng, [1, 2]) : pick(rng, [1, 2, 3]) * (s.einheit === "m" ? 0.5 : 1);
    abstaende = Array.from({ length: n - 1 }, (_, i) => rund(verz ? d0 - i * delta : d0 + i * delta, 6));
  }
  const orte: number[] = [x0];
  for (const d of abstaende) orte.push(rund(orte[orte.length - 1]! + d, 6));
  const a = bewegungsbild({ stufe: level, aufgabe: `Ein Stroboskopfoto zeigt ${s.obj} in gleichen Zeitabständen. Du hast die Orte auf den Bildern abgelesen.`, dt, einheit: s.einheit, orte }, rng);
  return aus(a, s.k);
}
export const kinStroboskop: BlockDef = block("kin-stroboskop", stroboskop);

// ===========================================================================
// 1.2 Gleichförmige geradlinige Bewegung

const SV_FALSCH: GgfraFalsch = [
  { gleichung: "s = v : t", grund: "Der Weg ist Geschwindigkeit mal Zeit, nicht Geschwindigkeit durch Zeit." },
  { gleichung: "s = t : v", grund: "Du musst Geschwindigkeit und Zeit multiplizieren." },
  "v = s · t",
];
const T_FALSCH: GgfraFalsch = [
  { gleichung: "t = v : s", grund: "Zähler und Nenner sind vertauscht: Die Zeit ist der Weg durch die Geschwindigkeit." },
  { gleichung: "t = s · v", grund: "Die Zeit ist der Weg durch die Geschwindigkeit, nicht Weg mal Geschwindigkeit." },
  "s = t : v",
];
interface Fahrt { k: string; wer: string; verb: string; pron: string; v: number[]; e: string; t: number[]; te: string; se: string }
const V_KONST_1: Fahrt[] = [
  { k: "Auto", wer: "Ein Auto", verb: "fährt", pron: "es", v: [40, 50, 60, 80, 100], e: "km/h", t: [2, 3, 4, 5], te: "h", se: "km" },
  { k: "Radfahrer", wer: "Ein Radfahrer", verb: "fährt", pron: "er", v: [15, 20, 24, 30], e: "km/h", t: [2, 3, 4], te: "h", se: "km" },
  { k: "Flugzeug", wer: "Ein Flugzeug", verb: "fliegt", pron: "es", v: [600, 720, 800, 900], e: "km/h", t: [2, 3, 4], te: "h", se: "km" },
  { k: "Läuferin", wer: "Eine Läuferin", verb: "läuft", pron: "sie", v: [3, 4, 5], e: "m/s", t: [10, 20, 30, 60], te: "s", se: "m" },
  { k: "Güterzug", wer: "Ein Güterzug", verb: "fährt", pron: "er", v: [10, 15, 20, 25], e: "m/s", t: [10, 20, 40, 60], te: "s", se: "m" },
  { k: "Boot", wer: "Ein Motorboot", verb: "fährt", pron: "es", v: [5, 8, 10], e: "m/s", t: [10, 20, 30, 60], te: "s", se: "m" },
];
/** Stufe 2: Einheiten mischen. A: Weg in m, Zeit in s, Ergebnis in km/h. B: Weg in km, Zeit in h, Ergebnis in m/s. */
interface Misch { k: string; satz: (s: string, t: string) => string; v: number[]; t: number[] }
const MISCH_A: Misch[] = [
  { k: "Sprint", satz: (s, t) => `Eine Sprinterin läuft ${s} in ${t}.`, v: [6, 8, 10], t: [5, 10, 20] },
  { k: "Gepard", satz: (s, t) => `Ein Gepard rennt ${s} in ${t} über die Savanne.`, v: [20, 25, 30], t: [4, 5, 10] },
  { k: "Zug", satz: (s, t) => `Ein Zug rollt ${s} in ${t} durch den Bahnhof.`, v: [10, 15, 20, 25], t: [10, 20, 40] },
  { k: "Eisläufer", satz: (s, t) => `Ein Eisschnellläufer gleitet ${s} in ${t} über die Bahn.`, v: [10, 12, 15], t: [10, 20, 30] },
];
const MISCH_B: Misch[] = [
  { k: "Auto", satz: (s, t) => `Ein Auto legt ${s} in ${t} zurück.`, v: [54, 72, 90, 108], t: [1, 2, 3] },
  { k: "Zug", satz: (s, t) => `Ein Intercity fährt ${s} in ${t}.`, v: [108, 126, 144, 162], t: [1, 2, 3] },
  { k: "Radtour", satz: (s, t) => `Eine Radgruppe fährt ${s} in ${t}.`, v: [18, 21.6, 36], t: [1, 2, 3, 4] },
  { k: "Schiff", satz: (s, t) => `Ein Frachtschiff fährt ${s} in ${t}.`, v: [18, 36, 54], t: [2, 3, 5] },
];
/** Stufe 3: zwei Abschnitte */
interface Zweiteilig { k: string; satz: (s1: string, v1: string, s2: string, v2: string) => string; v: number[]; s: number[] }
const ZWEI: Zweiteilig[] = [
  { k: "Autofahrt", satz: (s1, v1, s2, v2) => `Eine Autofahrt führt zuerst ${s1} über die Landstraße mit ${v1} und dann ${s2} über die Autobahn mit ${v2}.`, v: [60, 80, 90, 100, 120], s: [15, 20, 30, 45, 60, 80, 100] },
  { k: "Radtour", satz: (s1, v1, s2, v2) => `Eine Radtour besteht aus einem Abschnitt von ${s1} mit ${v1} und einem Abschnitt von ${s2} mit ${v2}.`, v: [12, 15, 18, 20, 24, 30], s: [3, 4, 5, 6, 9, 10, 12, 15] },
  { k: "Bahnfahrt", satz: (s1, v1, s2, v2) => `Ein Zug fährt zuerst ${s1} mit ${v1} und wegen einer Baustelle danach ${s2} mit ${v2}.`, v: [40, 60, 80, 120], s: [20, 30, 40, 60, 80, 120] },
  { k: "Wanderung", satz: (s1, v1, s2, v2) => `Eine Wandergruppe geht zuerst ${s1} bergauf mit ${v1} und dann ${s2} bergab mit ${v2}.`, v: [2, 3, 4, 5, 6], s: [3, 4, 5, 6, 8, 9, 10] },
];

function vKonstant(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, V_KONST_1);
    const v = pick(rng, x.v), t = pick(rng, x.t), s = v * t;
    if (rng() < 0.5) {
      return rechne({
        kontext: x.k, aufgabe: `${x.wer} ${x.verb} ${zg(t, x.te)} lang mit der konstanten Geschwindigkeit ${zg(v, x.e)}. Welchen Weg legt ${x.pron} zurück?`,
        gegeben: [G("v", "Geschwindigkeit", v, x.e), G("t", "Zeit", t, x.te)], gesucht: ["s", "Weg", x.se, { units: [x.se, x.e, x.te, "m/s"] }],
        formel: F("s = v · t", "v*t", ["s", "v", "t"], SV_FALSCH), antwort: "Der zurückgelegte Weg beträgt {wert}.",
      }, 1, rng);
    }
    return rechne({
      kontext: x.k, aufgabe: `${x.wer} ${x.verb} mit der konstanten Geschwindigkeit ${zg(v, x.e)} und soll ${zg(s, x.se)} zurücklegen. Wie lange braucht ${x.pron}?`,
      gegeben: [G("s", "Weg", s, x.se), G("v", "Geschwindigkeit", v, x.e)], gesucht: ["t", "Zeit", x.te, { units: [x.te, x.se, x.e, "min"] }],
      formel: F("t = s : v", "s/v", ["t", "s", "v"], T_FALSCH), antwort: "Die Fahrt dauert {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const a = rng() < 0.5;
    const x = pick(rng, a ? MISCH_A : MISCH_B);
    const v = pick(rng, x.v), t = pick(rng, x.t);
    const s = a ? v * t : rund(v * t, 6);
    const ziel = a ? "km/h" : "m/s";
    return rechne({
      kontext: x.k, aufgabe: `${x.satz(zg(s, a ? "m" : "km"), zg(t, a ? "s" : "h"))} Gib die Geschwindigkeit in $\\mathsf{\\frac{${a ? "km}{h" : "m}{s"}}}$ an.`,
      gegeben: [G("s", "Weg", s, a ? "m" : "km"), G("t", "Zeit", t, a ? "s" : "h")], gesucht: ["v", "Geschwindigkeit", ziel, { exakt: true, units: ["km/h", "m/s", a ? "m" : "km", a ? "s" : "h"] }],
      formel: F("s = v · t", "v*t", ["s", "v", "t"], SV_FALSCH, "s/t", "Gesucht ist die Geschwindigkeit. Stelle die Formel nach ihr um."), antwort: "Die Geschwindigkeit beträgt {wert}.",
    }, 2, rng);
  }
  // Stufe 3: zwei Abschnitte mit verschiedener Geschwindigkeit, Gesamtzeit in Minuten
  const x = pick(rng, ZWEI);
  let v1 = 0, v2 = 0, s1 = 0, s2 = 0;
  for (let i = 0; i < 500; i++) {
    v1 = pick(rng, x.v); v2 = pick(rng, x.v); s1 = pick(rng, x.s); s2 = pick(rng, x.s);
    const m = (60 * s1) / v1 + (60 * s2) / v2;
    if (v1 !== v2 && Number.isInteger(rund(m, 8)) && m >= 15 && m <= 240) break;
  }
  return rechne({
    kontext: x.k, aufgabe: `${x.satz(zg(s1, "km"), zg(v1, "km/h"), zg(s2, "km"), zg(v2, "km/h"))} Wie lange dauert das insgesamt? Gib die Zeit in Minuten an.`,
    gegeben: [G("s₁", "erster Weg", s1, "km"), G("v₁", "erste Geschwindigkeit", v1, "km/h"), G("s₂", "zweiter Weg", s2, "km"), G("v₂", "zweite Geschwindigkeit", v2, "km/h")],
    gesucht: ["t", "Gesamtzeit", "min", { exakt: true, units: ["min", "h", "km", "km/h"] }],
    formel: F("t = s₁ : v₁ + s₂ : v₂", "s₁/v₁+s₂/v₂", ["t", "s₁", "s₂", "v₁", "v₂"], [
      { gleichung: "t = (s₁ + s₂) : (v₁ + v₂)", grund: "Die beiden Abschnitte haben verschiedene Geschwindigkeiten. Berechne erst die Zeit jedes Abschnitts und addiere dann." },
      { gleichung: "t = (s₁ + s₂) : v₁", grund: "Im zweiten Abschnitt ist die Geschwindigkeit eine andere. Rechne jeden Abschnitt für sich." },
      "t = s₁ · v₁ + s₂ · v₂",
    ], undefined, "Die Gesamtzeit ist die Summe der Zeiten beider Abschnitte."),
    antwort: "Die ganze Fahrt dauert {wert}.",
  }, 3, rng);
}
export const kinVKonstant: BlockDef = block("kin-v-konstant", vKonstant);

// ---------------------------------------------------------------------------

const TS_SZENEN: { k: string; text: string; x: SfGroesse; y: SfGroesse; v: string }[] = [
  { k: "Läuferin", text: "Das Diagramm zeigt den Weg einer Läuferin auf der Aschenbahn.", x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 2 }, y: { symbol: "s", name: "Weg", einheit: "m", schritt: 10 }, v: "m/s" },
  { k: "Radfahrer", text: "Das Diagramm zeigt den Weg eines Radfahrers.", x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 5 }, y: { symbol: "s", name: "Weg", einheit: "m", schritt: 20 }, v: "m/s" },
  { k: "Wanderer", text: "Das Diagramm zeigt den Weg einer Wandergruppe.", x: { symbol: "t", name: "Zeit", einheit: "h", schritt: 0.5 }, y: { symbol: "s", name: "Weg", einheit: "km", schritt: 2 }, v: "km/h" },
  { k: "Auto", text: "Das Diagramm zeigt den Weg eines Autos auf der Landstraße.", x: { symbol: "t", name: "Zeit", einheit: "h", schritt: 0.25 }, y: { symbol: "s", name: "Weg", einheit: "km", schritt: 10 }, v: "km/h" },
  { k: "Zug", text: "Das Diagramm zeigt den Weg eines Zuges.", x: { symbol: "t", name: "Zeit", einheit: "min", schritt: 5 }, y: { symbol: "s", name: "Weg", einheit: "km", schritt: 5 }, v: "km/h" },
  { k: "Wagen", text: "Das Diagramm zeigt den Weg eines Wagens auf der Luftkissenbahn.", x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 1 }, y: { symbol: "s", name: "Weg", einheit: "m", schritt: 0.5 }, v: "m/s" },
];
function tsDiagramm(level: Level, rng: Rng): Gen {
  const z = pick(rng, TS_SZENEN);
  const a = steigungFlaeche({
    aufgabe: z.text, stufe: level, art: "steigung", x: z.x, y: z.y,
    ergebnis: { symbol: "v", name: "Geschwindigkeit", einheit: z.v, units: [z.v, z.v === "km/h" ? "m/s" : "km/h", z.y.einheit, z.x.einheit] }, deutung: DEUTUNG_V,
  }, rng);
  return aus(a, z.k);
}
export const kinTsDiagramm: BlockDef = block("kin-ts-diagramm", tsDiagramm);

const TV_SZENEN: { k: string; text: string[]; x: SfGroesse; y: SfGroesse; s: string }[] = [
  { k: "Radfahrer", text: ["Das Diagramm zeigt die Geschwindigkeit eines Radfahrers während einer Fahrt.", "Das Diagramm zeigt die Geschwindigkeit eines Radfahrers beim Anfahren und beim gleichmäßigen Fahren.", "Das Diagramm zeigt eine Radfahrt: anfahren, gleichmäßig fahren und bremsen."], x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 2 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: 1 }, s: "m" },
  { k: "Zug", text: ["Das Diagramm zeigt die Geschwindigkeit eines Zuges während einer Fahrt.", "Das Diagramm zeigt die Geschwindigkeit eines Zuges beim Anfahren und beim gleichmäßigen Fahren.", "Das Diagramm zeigt eine Zugfahrt: anfahren, gleichmäßig fahren und bremsen."], x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 10 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: 5 }, s: "m" },
  { k: "Aufzug", text: ["Das Diagramm zeigt die Geschwindigkeit eines Aufzugs während einer Fahrt.", "Das Diagramm zeigt die Geschwindigkeit eines Aufzugs beim Anfahren und beim gleichmäßigen Fahren.", "Das Diagramm zeigt eine Aufzugfahrt: anfahren, gleichmäßig fahren und bremsen."], x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 1 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: 0.5 }, s: "m" },
  { k: "Auto", text: ["Das Diagramm zeigt die Geschwindigkeit eines Autos auf der Autobahn während einer Fahrt.", "Das Diagramm zeigt die Geschwindigkeit eines Autos beim Beschleunigen auf der Autobahn und danach.", "Das Diagramm zeigt eine Autofahrt: beschleunigen, gleichmäßig fahren und bremsen."], x: { symbol: "t", name: "Zeit", einheit: "h", schritt: 0.25 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "km/h", schritt: 20 }, s: "km" },
  { k: "Schlitten", text: ["Das Diagramm zeigt die Geschwindigkeit eines Schlittens während einer Fahrt.", "Das Diagramm zeigt die Geschwindigkeit eines Schlittens am Hang und danach.", "Das Diagramm zeigt eine Schlittenfahrt: Abfahrt, Auslauf und Bremsen."], x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 1 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: 2 }, s: "m" },
];
const WEG_DEUTUNG = (wer: string) => ({ richtig: `Die Fläche ist der Weg, den ${wer} zurücklegt.`, falsch: [`Die Fläche ist die Beschleunigung ${wer === "der Radfahrer" ? "des Radfahrers" : wer === "der Zug" ? "des Zuges" : "des Körpers"}.`, "Die Fläche ist die Zeit der Fahrt.", "Die Fläche ist die größte Geschwindigkeit der Fahrt."] });
function tvFlaeche(level: Level, rng: Rng): Gen {
  const z = pick(rng, TV_SZENEN);
  const wer = z.k === "Radfahrer" ? "der Radfahrer" : z.k === "Zug" ? "der Zug" : z.k === "Aufzug" ? "der Aufzug" : z.k === "Auto" ? "das Auto" : "der Schlitten";
  const a = steigungFlaeche({
    aufgabe: z.text[level - 1]!, stufe: level, art: "flaeche", x: z.x, y: z.y,
    ergebnis: { symbol: "s", name: "Weg", einheit: z.s, units: [z.s, z.y.einheit, z.x.einheit, "J"] }, deutung: WEG_DEUTUNG(wer),
    ...(level === 3 ? { mittel: { symbol: "v_m", name: "mittlere Geschwindigkeit", einheit: z.y.einheit } } : {}),
  }, rng);
  return aus(a, z.k);
}
export const kinTvFlaeche: BlockDef = block("kin-tv-flaeche", tvFlaeche);

// ---------------------------------------------------------------------------

function diagrammeKonst(level: Level, rng: Rng): Gen {
  const paar = level === 1 ? "s-v" : pick(rng, ["s-v", "v-s"] as const);
  return aus(diagrammUmwandeln({ stufe: level, paar }, rng), paar === "s-v" ? "t-s zu t-v" : "t-v zu t-s");
}
export const kinDiagrammUmwandelnKonst: BlockDef = block("kin-diagramm-umwandeln-konst", diagrammeKonst);

// ---------------------------------------------------------------------------

const BEGEGNUNG_FALSCH: GgfraFalsch = [
  { gleichung: "t = s : (v₁ − v₂)", grund: "Wenn die Körper aufeinander zufahren, nähern sie sich mit der Summe der Geschwindigkeiten. Du musst addieren." },
  { gleichung: "t = s : v₁", grund: "Beide Körper bewegen sich. Gemeinsam legen sie den ganzen Abstand zurück." },
  "t = s · (v₁ + v₂)",
];
interface Treffen { k: string; text: (s: string, a: string, b: string) => string; v: [number, number][]; t: number[]; se: string }
const TREFFEN: Treffen[] = [
  { k: "Schulhof", text: (s, a, b) => `Zwei Kinder laufen auf einem geraden Weg aufeinander zu. Am Anfang sind sie ${s} voneinander entfernt. Das eine läuft mit ${a}, das andere mit ${b}. Beide starten gleichzeitig. Nach welcher Zeit treffen sie sich?`, v: [[2, 3], [3, 5], [2, 4], [4, 6], [3, 4], [5, 5], [1, 3]], t: [10, 20, 30, 40, 50], se: "m" },
  { k: "Radweg", text: (s, a, b) => `Zwei Radfahrer starten gleichzeitig an den Enden eines ${s} langen Radwegs und fahren aufeinander zu. Sie fahren mit ${a} und ${b}. Nach welcher Zeit begegnen sie sich?`, v: [[4, 6], [5, 5], [3, 7], [4, 8], [5, 7], [6, 6]], t: [20, 30, 50, 60, 80], se: "m" },
  { k: "Zug", text: (s, a, b) => `Zwei Züge fahren auf getrennten Gleisen aufeinander zu. Zu Beginn sind sie ${s} voneinander entfernt. Sie fahren mit ${a} und ${b}. Nach welcher Zeit begegnen sie sich?`, v: [[20, 30], [25, 25], [15, 35], [20, 40], [30, 30]], t: [20, 30, 40, 60, 90], se: "m" },
  { k: "Boote", text: (s, a, b) => `Zwei Boote fahren auf einem See auf geradem Kurs aufeinander zu. Sie sind anfangs ${s} voneinander entfernt und fahren mit ${a} und ${b}. Nach welcher Zeit begegnen sie sich?`, v: [[3, 5], [4, 6], [5, 5], [2, 6]], t: [30, 60, 100, 120], se: "m" },
];
interface Einholen { k: string; text: (a: string, dt: string, b: string) => string; v1: number[]; d: number[]; f: number[] }
const EINHOLEN: Einholen[] = [
  { k: "Geschwister", text: (a, dt, b) => `Lena fährt mit dem Fahrrad mit ${a} los. Nach ${dt} startet ihr Bruder am selben Ort in dieselbe Richtung mit ${b} und holt sie ein. Wie viel Zeit nach Lenas Start ist das?`, v1: [4, 5, 6], d: [1, 2], f: [2, 3, 4, 5] },
  { k: "Läufer", text: (a, dt, b) => `Ein Läufer startet auf der Aschenbahn mit ${a}. Nach ${dt} startet eine zweite Läuferin am selben Ort mit ${b} und holt ihn ein. Wie viel Zeit nach dem Start des Läufers ist das?`, v1: [3, 4, 5], d: [1, 2], f: [2, 3, 4, 5, 6] },
  { k: "Schiffe", text: (a, dt, b) => `Ein Frachter verlässt den Hafen mit ${a}. Nach ${dt} folgt ihm ein Schnellboot mit ${b} auf demselben Kurs und holt ihn ein. Wie viel Zeit nach der Abfahrt des Frachters ist das?`, v1: [4, 5, 8], d: [2, 4], f: [3, 5, 6, 10] },
  { k: "Polizei", text: (a, dt, b) => `Ein Auto fährt auf der Landstraße mit ${a}. Nach ${dt} fährt am selben Ort ein Streifenwagen mit ${b} los und holt es ein. Wie viel Zeit nach der Abfahrt des Autos ist das?`, v1: [20, 25, 30], d: [5, 10], f: [2, 3, 4] },
];
function begegnung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, TREFFEN);
    const [a, b] = pick(rng, x.v), t = pick(rng, x.t), s = (a + b) * t;
    return rechne({
      kontext: x.k, aufgabe: x.text(zg(s, "m"), zg(a, "m/s"), zg(b, "m/s")),
      gegeben: [G("s", "Abstand", s, "m"), G("v₁", "Geschwindigkeit 1", a, "m/s"), G("v₂", "Geschwindigkeit 2", b, "m/s")],
      gesucht: ["t", "Zeit bis zum Treffen", "s", { units: ["s", "m", "m/s", "min"] }],
      formel: F("t = s : (v₁ + v₂)", "s/(v₁+v₂)", ["t", "s", "v₁", "v₂"], BEGEGNUNG_FALSCH, undefined, "Beim Treffen haben beide zusammen den ganzen Abstand zurückgelegt: s₁ + s₂ = s."),
      antwort: "Sie treffen sich nach {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    // Einholen mit Zeitversatz: der zweite startet später und fährt schneller; die Zahlen gehen glatt auf
    const x = pick(rng, EINHOLEN);
    const v1 = pick(rng, x.v1), d = pick(rng, x.d), v2 = v1 + d, dt = d * pick(rng, x.f);
    return rechne({
      kontext: x.k, aufgabe: x.text(zg(v1, "m/s"), zg(dt, "s"), zg(v2, "m/s")),
      gegeben: [G("v₁", "Geschwindigkeit 1", v1, "m/s"), G("v₂", "Geschwindigkeit 2", v2, "m/s"), G("Δt", "Startversatz", dt, "s")],
      gesucht: ["t", "Zeit seit dem Start des ersten", "s", { units: ["s", "m", "m/s", "min"] }],
      formel: F("t = v₂ · Δt : (v₂ − v₁)", "v₂*Δt/(v₂-v₁)", ["t", "v₁", "v₂", "Δt"], [
        { gleichung: "t = v₁ · Δt : (v₂ − v₁)", grund: "Das ist die Zeit seit dem Start des zweiten. Gefragt ist die Zeit seit dem Start des ersten." },
        { gleichung: "t = v₂ · Δt : (v₂ + v₁)", grund: "Sie fahren in dieselbe Richtung. Der Unterschied der Geschwindigkeiten zählt, nicht die Summe." },
        "t = Δt : (v₂ − v₁)",
      ], undefined, "Beim Einholen haben beide denselben Weg zurückgelegt: v₁ · t = v₂ · (t − Δt)."),
      antwort: "Der Verfolger holt den Vorausfahrenden nach {wert} ein.",
    }, 2, rng);
  }
  // Stufe 3: Überholen mit Sicherheitsabstand
  let vr = 0, l = 0, a1 = 0, a2 = 0, vL = 0;
  for (let i = 0; i < 500; i++) {
    vr = pick(rng, [5, 10]); l = pick(rng, [10, 12, 15, 16, 18, 20]); a1 = pick(rng, [20, 25, 30, 40, 50]); a2 = pick(rng, [20, 25, 30, 40, 50]);
    vL = pick(rng, [54, 72, 80, 90]);
    if ((l + a1 + a2) % vr === 0 && vr * 3.6 + vL <= 130) break;
  }
  const vP = vL + vr * 3.6;
  const x = pick(rng, [{ k: "Lkw", n: "Lkw", g: "Lkw" }, { k: "Traktor", n: "Traktor", g: "Traktors" }, { k: "Reisebus", n: "Reisebus", g: "Reisebusses" }, { k: "Bagger", n: "Bagger", g: "Baggers" }]);
  return rechne({
    kontext: x.k,
    aufgabe: `Auf einer Landstraße überholt ein Auto einen ${zg(l, "m")} langen ${x.n}. Der ${x.n} fährt mit ${zg(vL, "km/h")}, das Auto mit ${zg(vP, "km/h")}. Das Auto fährt zu Beginn ${zg(a1, "m")} hinter dem ${x.n} und schert ${zg(a2, "m")} vor ihm wieder ein. Wie lange dauert der Überholvorgang?`,
    gegeben: [G("a₁", `Abstand hinter dem ${x.n}`, a1, "m"), G("l", `Länge des ${x.g}`, l, "m"), G("a₂", `Abstand vor dem ${x.n}`, a2, "m"), G("v₁", "Geschwindigkeit des Autos", vP, "km/h"), G("v₂", `Geschwindigkeit des ${x.g}`, vL, "km/h")],
    gesucht: ["t", "Dauer des Überholens", "s", { units: ["s", "m", "km/h", "m/s"] }],
    formel: F("t = (a₁ + l + a₂) : (v₁ − v₂)", "(a₁+l+a₂)/(v₁-v₂)", ["t", "a₁", "l", "a₂", "v₁", "v₂"], [
      { gleichung: "t = (a₁ + l + a₂) : (v₁ + v₂)", grund: "Beide fahren in dieselbe Richtung. Das Auto nähert sich nur mit dem Unterschied der Geschwindigkeiten." },
      { gleichung: "t = l : (v₁ − v₂)", grund: "Das Auto muss nicht nur die Länge schaffen, sondern auch die beiden Sicherheitsabstände." },
      "t = (a₁ + a₂) : (v₁ − v₂)",
    ], undefined, "Das Auto gewinnt auf das andere Fahrzeug nur mit dem Unterschied der Geschwindigkeiten. Dabei muss es die Länge und beide Abstände aufholen."),
    antwort: "Der Überholvorgang dauert {wert}.",
  }, 3, rng);
}
export const kinBegegnung: BlockDef = block("kin-begegnung", begegnung);

// ---------------------------------------------------------------------------

function bezugssystemwechsel(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, [
      { k: "Rolltreppe", t: (a: number, b: number) => `Eine Rolltreppe fährt mit ${zg(a, "m/s")} nach oben. Ein Junge geht auf ihr mit ${zg(b, "m/s")} (gegenüber der Treppe) ebenfalls nach oben. Wie schnell ist er gegenüber dem Boden?`, a: [0.4, 0.5, 0.6, 0.75, 0.8], b: [0.5, 0.8, 1, 1.2, 1.5], n1: "Rolltreppe", n2: "Junge" },
      { k: "Zug", t: (a: number, b: number) => `Ein Zug fährt mit ${zg(a, "m/s")}. Im Zug geht eine Schaffnerin mit ${zg(b, "m/s")} in Fahrtrichtung nach vorn. Wie schnell ist sie gegenüber den Gleisen?`, a: [20, 25, 30, 40, 50], b: [1, 1.2, 1.5, 2], n1: "Zug", n2: "Schaffnerin" },
      { k: "Fluss", t: (a: number, b: number) => `Ein Fluss strömt mit ${zg(a, "m/s")}. Ein Boot fährt flussabwärts und hat im ruhenden Wasser die Geschwindigkeit ${zg(b, "m/s")}. Wie schnell ist es gegenüber dem Ufer?`, a: [1, 1.5, 2, 2.5], b: [4, 5, 6, 8, 10], n1: "Strömung", n2: "Boot" },
    ]);
    const a = pick(rng, x.a), b = pick(rng, x.b);
    return rechne({
      kontext: x.k, aufgabe: x.t(a, b),
      gegeben: [G("v₁", `Geschwindigkeit: ${x.n1}`, a, "m/s"), G("v₂", `Geschwindigkeit: ${x.n2}`, b, "m/s")],
      gesucht: ["v", "Geschwindigkeit gegenüber dem Boden", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
      formel: F("v = v₁ + v₂", "v₁+v₂", ["v", "v₁", "v₂"], [{ gleichung: "v = v₁ − v₂", grund: "Beide Bewegungen zeigen in dieselbe Richtung. Dann addieren sich die Geschwindigkeiten." }, "v = v₁ · v₂", "v = v₂ : v₁"]),
      antwort: "Gegenüber dem Boden beträgt die Geschwindigkeit {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, [
      { k: "Fluss", t: (a: number, b: number) => `Ein Motorboot hat im ruhenden Wasser die Geschwindigkeit ${zg(a, "m/s")}. Es fährt flussaufwärts gegen die Strömung von ${zg(b, "m/s")}. Wie schnell ist es gegenüber dem Ufer?`, a: [5, 6, 8, 10, 12], b: [1, 1.5, 2, 2.5, 3], n1: "Boot", n2: "Strömung" },
      { k: "Zug", t: (a: number, b: number) => `Ein Zug fährt mit ${zg(a, "m/s")}. Im Zug geht ein Kind mit ${zg(b, "m/s")} entgegen der Fahrtrichtung nach hinten. Wie schnell bewegt es sich gegenüber den Gleisen?`, a: [20, 25, 30, 40], b: [1, 1.2, 1.5], n1: "Zug", n2: "Kind" },
      { k: "Rolltreppe", t: (a: number, b: number) => `Eine Rolltreppe fährt mit ${zg(a, "m/s")} nach oben. Eine Frau geht auf ihr mit ${zg(b, "m/s")} nach unten. Wie schnell ist sie gegenüber dem Boden?`, a: [0.5, 0.75, 1], b: [0.2, 0.3, 0.4], n1: "Rolltreppe", n2: "Frau" },
      { k: "Laufband", t: (a: number, b: number) => `Ein Laufband am Flughafen bewegt sich mit ${zg(a, "m/s")}. Eine Frau geht auf ihm mit ${zg(b, "m/s")} (gegenüber dem Band) entgegen der Bandrichtung. Wie schnell ist sie gegenüber dem Boden?`, a: [1.5, 2, 2.5], b: [0.5, 1, 1.2], n1: "Laufband", n2: "Frau" },
      { k: "Schwimmer", t: (a: number, b: number) => `Eine Schwimmerin schwimmt im ruhenden Wasser mit ${zg(a, "m/s")}. Sie schwimmt gegen eine Strömung von ${zg(b, "m/s")}. Wie schnell kommt sie gegenüber dem Ufer voran?`, a: [1.2, 1.5, 2], b: [0.3, 0.5, 0.8], n1: "Schwimmerin", n2: "Strömung" },
    ]);
    const a = pick(rng, x.a), b = pick(rng, x.b);
    return rechne({
      kontext: x.k, aufgabe: x.t(a, b),
      gegeben: [G("v₁", `Geschwindigkeit: ${x.n1}`, a, "m/s"), G("v₂", `Geschwindigkeit: ${x.n2}`, b, "m/s")],
      gesucht: ["v", "Geschwindigkeit gegenüber dem Boden", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
      formel: F("v = v₁ − v₂", "v₁-v₂", ["v", "v₁", "v₂"], [{ gleichung: "v = v₁ + v₂", grund: "Die Bewegungen zeigen in entgegengesetzte Richtungen. Dann musst du subtrahieren." }, "v = v₂ − v₁", "v = v₁ : v₂"]),
      antwort: "Gegenüber dem Boden beträgt die Geschwindigkeit {wert}.",
    }, 2, rng);
  }
  // Stufe 3: relative Geschwindigkeit aus Sicht eines bewegten Beobachters (Ergebnis in m/s)
  const entgegen = rng() < 0.5;
  const v2 = pick(rng, [54, 72, 90, 108]);
  const v1 = entgegen ? pick(rng, [72, 90, 108, 126, 144]) : v2 + pick(rng, [36, 54, 72]);
  const x = pick(rng, [
    { k: "Zug", a: "Zug A", b: "Zug B", w: "Aus dem Fenster von Zug B" },
    { k: "Auto", a: "Auto A", b: "Auto B", w: "Aus Auto B" },
    { k: "Schiff", a: "ein Frachter", b: "eine Fähre", w: "Von der Fähre" },
  ]);
  return rechne({
    kontext: x.k,
    aufgabe: entgegen
      ? `${cap(x.a)} fährt mit ${zg(v1, "km/h")}, ${x.b} kommt ihm mit ${zg(v2, "km/h")} auf einer parallelen Strecke entgegen. ${x.w} sieht man ${x.a} vorbeifahren. Wie groß ist die Geschwindigkeit von ${x.a} aus Sicht von ${x.b}? Gib sie in $\\mathsf{\\frac{m}{s}}$ an.`
      : `${cap(x.a)} fährt mit ${zg(v1, "km/h")} und überholt ${x.b}, die in dieselbe Richtung mit ${zg(v2, "km/h")} fährt. Wie groß ist die Geschwindigkeit von ${x.a} aus Sicht von ${x.b}? Gib sie in $\\mathsf{\\frac{m}{s}}$ an.`,
    gegeben: [G("v₁", `Geschwindigkeit von ${x.a}`, v1, "km/h"), G("v₂", `Geschwindigkeit von ${x.b}`, v2, "km/h")],
    gesucht: ["v_rel", "Relativgeschwindigkeit", "m/s", { exakt: true, units: ["m/s", "km/h", "m", "s"] }],
    formel: entgegen
      ? F("v_rel = v₁ + v₂", "v₁+v₂", ["v_rel", "v₁", "v₂"], [{ gleichung: "v_rel = v₁ − v₂", grund: "Sie fahren aufeinander zu. Aus Sicht des anderen addieren sich die Geschwindigkeiten." }, "v_rel = v₂ − v₁", "v_rel = v₁ · v₂"])
      : F("v_rel = v₁ − v₂", "v₁-v₂", ["v_rel", "v₁", "v₂"], [{ gleichung: "v_rel = v₁ + v₂", grund: "Sie fahren in dieselbe Richtung. Aus Sicht des anderen bleibt nur der Unterschied der Geschwindigkeiten." }, "v_rel = v₂ − v₁", "v_rel = v₁ · v₂"]),
    antwort: "Aus Sicht des anderen hat die Geschwindigkeit den Wert {wert}.",
  }, 3, rng);
}
export const kinBezugssystemwechsel: BlockDef = block("kin-bezugssystemwechsel", bezugssystemwechsel);

// ===========================================================================
// 1.3 Geradlinige Bewegung bei sich ändernder Geschwindigkeit

const MM_SZENEN = [{ k: "Gleiter", w: "Ein Gleiter auf der Luftkissenbahn" }, { k: "Rennwagen", w: "Ein Spielzeug-Rennwagen" }, { k: "Kugel", w: "Eine Kugel auf einer schiefen Bahn" }, { k: "Schlitten", w: "Ein Schlitten am Hang" }];
const dez = (x: number) => String(rund(x, 6)).replace(".", "{,}");
function mittlereMomentane(level: Level, rng: Rng): Gen {
  if (level === 3) return frage(MOMENTAN_FRAGEN, rng);
  const a = pick(rng, [2, 4, 6]);
  const sFn = (t: number) => (a / 2) * t * t;
  const wo = pick(rng, MM_SZENEN);
  if (level === 1) {
    const t1 = between(rng, 0, 2), t2 = t1 + pick(rng, [2, 3]);
    const ts = [0, 1, 2, 3, 4, 5].filter((t) => t <= Math.max(t2, 4));
    const ds = sFn(t2) - sFn(t1), dt = t2 - t1, v = ds / dt;
    return {
      intro: [{ t: "text", parts: [`${wo.w} bewegt sich geradlinig. Du hast zu verschiedenen Zeiten den Ort gemessen.`] }, tabelle(["Zeit $t$ in $\\mathsf{s}$", ...ts.map(String)], [[["Ort $s$ in $\\mathsf{m}$"], ...ts.map((t) => [String(sFn(t))])]], true)],
      steps: [
        schritt(`Bestimme die mittlere Geschwindigkeit zwischen $t_1 = ${t1}\\,\\mathsf{s}$ und $t_2 = ${t2}\\,\\mathsf{s}$. Berechne zuerst die Änderungen von Ort und Zeit.`, [
          { t: "text", parts: ["$\\Delta s =$ ", zahlGap(ds, { unit: "m" }), "  $\\Delta t =$ ", zahlGap(dt, { unit: "s" })] },
        ], "Die Änderung ist der spätere Wert minus der frühere Wert.", `$\\Delta s = ${sFn(t2)}\\,\\mathsf{m} - ${sFn(t1)}\\,\\mathsf{m} = ${ds}\\,\\mathsf{m}$ und $\\Delta t = ${dt}\\,\\mathsf{s}$.`),
        schritt("Wie groß ist die mittlere Geschwindigkeit?", [
          { t: "groesse", draw: { gap: "groesse", answer: v, unit: "m/s", unitMode: "any", label: "$\\bar{v} =$", units: ["m/s", "m/s²", "m", "s"] } },
        ], "Die mittlere Geschwindigkeit ist die Änderung des Ortes durch die Änderung der Zeit.", `$\\bar{v} = \\frac{${ds}\\,\\mathsf{m}}{${dt}\\,\\mathsf{s}} = ${dez(v)}\\,\\mathsf{\\frac{m}{s}}$`),
      ],
      context: wo.k,
    };
  }
  // Stufe 2: Intervalle werden kürzer, die mittlere Geschwindigkeit nähert sich der momentanen
  const t0 = pick(rng, [1, 2, 3]);
  const hs = pick(rng, [[1, 0.5, 0.2, 0.1], [0.5, 0.2, 0.1, 0.05]]);
  const vm = hs.map((h) => rund((sFn(t0 + h) - sFn(t0)) / h, 6));
  const vMom = a * t0;
  const fmt = (x: number) => `$${dez(x)}\\,\\mathsf{\\frac{m}{s}}$`;
  const optionen = [vMom, vm[0]!, rund(sFn(t0) / t0, 6), rund(vMom + a, 6)];
  return {
    intro: text(`${wo.w} bewegt sich geradlinig. Für den Ort gilt $s(t) = ${dez(a / 2)}\\,\\mathsf{\\frac{m}{s^{2}}}\\cdot t^{2}$. Du willst wissen, wie schnell er zur Zeit $t = ${t0}\\,\\mathsf{s}$ ist.`),
    steps: [
      schritt(`Berechne die mittlere Geschwindigkeit zwischen $t = ${t0}\\,\\mathsf{s}$ und $t = ${t0}\\,\\mathsf{s} + \\Delta t$ für immer kürzere Intervalle.`, [
        tabelle(["$\\Delta t$ in $\\mathsf{s}$", `Ort bei $${t0}\\,\\mathsf{s} + \\Delta t$ in $\\mathsf{m}$`, "mittlere Geschwindigkeit"], hs.map((h, i) => [[String(h).replace(".", ",")], [String(rund(sFn(t0 + h), 6)).replace(".", ",")], [zahlGap(vm[i]!, { unit: "m/s" })]]), true),
      ], `Rechne $\\Delta s : \\Delta t$ mit $\\Delta s = s(${t0}\\,\\mathsf{s} + \\Delta t) - s(${t0}\\,\\mathsf{s})$. Der Ort bei ${t0} s ist ${String(sFn(t0)).replace(".", ",")} m.`, hs.map((h, i) => `$\\Delta t = ${dez(h)}\\,\\mathsf{s}$: ${fmt(vm[i]!)}`).join("\n")),
      (() => {
        const o = shuffled(rng, optionen), r = o.indexOf(vMom);
        return schritt(`Welchen Wert nähert sich die mittlere Geschwindigkeit an, wenn das Intervall immer kürzer wird? Das ist die momentane Geschwindigkeit bei ${t0} s.`, [
          { t: "choice", options: o.map(fmt), answer: [r], mistakes: [{ option: o.indexOf(vm[0]!), message: "Das ist die mittlere Geschwindigkeit für das längste Intervall. Die Werte werden mit kürzeren Intervallen noch kleiner." }] },
        ], "Schau, welche Zahl die Werte in der Tabelle von oben nach unten ansteuern.", `Mit kürzeren Intervallen nähern sich die Werte ${fmt(vMom)} an. Das ist die momentane Geschwindigkeit bei ${t0} s.`);
      })(),
    ],
    context: wo.k,
  };
}
const MOMENTAN_FRAGEN: Frage[] = [
  { kontext: "Tangente", frage: "Im t-s-Diagramm eines beschleunigten Wagens willst du die momentane Geschwindigkeit zu einer Zeit bestimmen. Was zeichnest du?", richtig: "Die Tangente an den Graphen in diesem Punkt. Ihre Steigung ist die momentane Geschwindigkeit.", falsche: ["Die Verbindungsgerade zwischen Anfangs- und Endpunkt des Graphen. Ihre Steigung ist die momentane Geschwindigkeit.", "Eine Waagerechte durch den Punkt. Ihre Höhe ist die momentane Geschwindigkeit.", "Die Senkrechte durch den Punkt. Ihre Länge ist die momentane Geschwindigkeit.", "Die Gerade durch den Ursprung und den Punkt. Ihre Steigung ist die momentane Geschwindigkeit.", "Die Parabel, die zum Graphen passt. Ihr Scheitel ist die momentane Geschwindigkeit."], hinweis: "Die momentane Geschwindigkeit gehört zu einem Zeitpunkt, nicht zu einem Zeitabschnitt.", erklaerung: "Die Tangente berührt den Graphen nur im gewählten Punkt. Ihre Steigung gibt an, wie schnell sich der Ort genau jetzt ändert." },
  { kontext: "Sekante", frage: "Die Verbindungsgerade zwischen zwei Punkten des t-s-Graphen heißt Sekante. Was gibt ihre Steigung an?", richtig: "Die mittlere Geschwindigkeit zwischen den beiden Zeitpunkten.", falsche: ["Die momentane Geschwindigkeit zum ersten Zeitpunkt.", "Die Beschleunigung zwischen den beiden Zeitpunkten.", "Den Weg, der insgesamt zurückgelegt wird.", "Die größte Geschwindigkeit zwischen den beiden Zeitpunkten.", "Die Zeit, die zwischen den beiden Punkten vergeht."], hinweis: "Die Steigung ist der Unterschied nach oben durch den Unterschied nach rechts. Welche Größe ergibt sich daraus?", erklaerung: "Die Steigung der Sekante ist Δs durch Δt, also die mittlere Geschwindigkeit im Intervall." },
  { kontext: "Intervall", frage: "Du verkürzt das Zeitintervall um einen Zeitpunkt immer weiter. Was passiert mit der Sekante?", richtig: "Sie nähert sich der Tangente an, und ihre Steigung nähert sich der momentanen Geschwindigkeit.", falsche: ["Sie wird immer flacher und endet waagerecht.", "Sie bleibt gleich, denn die Geschwindigkeit ändert sich nicht.", "Sie wird zu einer senkrechten Linie.", "Sie dreht sich um den Punkt und steht am Ende senkrecht.", "Sie wird länger, bleibt aber eine Sekante."], hinweis: "Bei sehr kurzem Intervall liegen die beiden Punkte fast aufeinander.", erklaerung: "Bei immer kürzerem Intervall liegen beide Punkte fast an derselben Stelle. Die Sekante wird zur Tangente." },
  { kontext: "Gleichförmig", frage: "Wann ist die mittlere Geschwindigkeit in jedem Zeitabschnitt gleich der momentanen Geschwindigkeit?", richtig: "Bei einer gleichförmigen Bewegung, denn der t-s-Graph ist eine Gerade.", falsche: ["Bei jeder Bewegung, denn Geschwindigkeit ist immer Weg durch Zeit.", "Nur wenn der Körper steht.", "Bei einer gleichmäßig beschleunigten Bewegung.", "Nur bei einer Bewegung ohne Anfangsort.", "Nie, denn die Geschwindigkeit ändert sich immer."], hinweis: "Wie sieht ein t-s-Graph aus, wenn die Geschwindigkeit immer gleich bleibt?", erklaerung: "Bei konstanter Geschwindigkeit ist der Graph eine Gerade. Überall hat sie dieselbe Steigung." },
  { kontext: "Tachometer", frage: "Das Tachometer eines Autos zeigt 50 km/h. Welche Geschwindigkeit ist das?", richtig: "Die momentane Geschwindigkeit in diesem Augenblick.", falsche: ["Die mittlere Geschwindigkeit der ganzen Fahrt.", "Die mittlere Geschwindigkeit der letzten Stunde.", "Die Höchstgeschwindigkeit der Fahrt.", "Die mittlere Geschwindigkeit der letzten Minute.", "Die Geschwindigkeit, die man am Ziel erreicht."], hinweis: "Das Tachometer zeigt den Wert genau jetzt, nicht für einen Abschnitt.", erklaerung: "Ein Tachometer zeigt die momentane Geschwindigkeit. Mittelwerte ergeben sich erst aus Weg und Zeit eines Abschnitts." },
  { kontext: "Zug", frage: "Ein Zug legt in 2 Stunden 160 km zurück, er fährt aber nicht immer gleich schnell. Was ist 80 km/h?", richtig: "Die mittlere Geschwindigkeit über die 2 Stunden.", falsche: ["Die momentane Geschwindigkeit nach einer Stunde.", "Die Höchstgeschwindigkeit des Zuges.", "Die Geschwindigkeit am Ende der Fahrt.", "Die momentane Geschwindigkeit zu Beginn der Fahrt.", "Die kleinste Geschwindigkeit der Fahrt."], hinweis: "Der Wert ergibt sich aus dem ganzen Weg und der ganzen Zeit.", erklaerung: "160 km durch 2 h sind 80 km/h. Das ist die mittlere Geschwindigkeit. Zwischendurch war der Zug schneller und langsamer." },
];
export const kinMittlereMomentane: BlockDef = block("kin-mittlere-momentane", mittlereMomentane);

// ---------------------------------------------------------------------------

const A_FALSCH = (extra: string) => [
  { gleichung: "a = Δt : Δv", grund: `Zähler und Nenner sind vertauscht. Die Beschleunigung sagt, wie viel die Geschwindigkeit pro Sekunde zunimmt.${extra}` },
  { gleichung: "a = Δv · Δt", grund: "Die Beschleunigung ist die Änderung der Geschwindigkeit durch die Zeit, nicht mal die Zeit." },
  "Δv = a : Δt",
];
function aDefinition(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, [
      { k: "Auto", t: (dv: number, dt: number) => `Ein Auto beschleunigt aus dem Stand in ${zg(dt, "s")} auf ${zg(dv, "m/s")}.` },
      { k: "Sprinter", t: (dv: number, dt: number) => `Eine Sprinterin erreicht aus dem Stand nach ${zg(dt, "s")} die Geschwindigkeit ${zg(dv, "m/s")}.` },
      { k: "Zug", t: (dv: number, dt: number) => `Ein Zug fährt an und hat nach ${zg(dt, "s")} die Geschwindigkeit ${zg(dv, "m/s")}.` },
      { k: "Rakete", t: (dv: number, dt: number) => `Eine Modellrakete startet in Ruhe und hat nach ${zg(dt, "s")} die Geschwindigkeit ${zg(dv, "m/s")}.` },
      { k: "Fahrrad", t: (dv: number, dt: number) => `Ein Fahrrad rollt aus dem Stand los und ist nach ${zg(dt, "s")} mit ${zg(dv, "m/s")} unterwegs.` },
    ]);
    const a = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5]), dt = pick(rng, [2, 4, 5, 6, 8, 10]);
    const dv = a * dt;
    return rechne({
      kontext: x.k, aufgabe: `${x.t(dv, dt)} Wie groß ist die mittlere Beschleunigung?`,
      gegeben: [G("Δv", "Geschwindigkeitsänderung", dv, "m/s"), G("Δt", "Zeit", dt, "s")], gesucht: ["a", "Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "m", "s"] }],
      formel: F("a = Δv : Δt", "Δv/Δt", ["a", "Δv", "Δt"], A_FALSCH("")), antwort: "Die mittlere Beschleunigung beträgt {wert}.",
    }, 1, rng);
  }
  const bremsen = level === 3;
  let dv = 0, t = 0, v0 = 0, v1 = 0;
  for (let i = 0; i < 100; i++) {
    t = pick(rng, [5, 10]); dv = pick(rng, [9, 18, 27, 36, 45, 54, 72]); v0 = pick(rng, [0, 18, 36, 54, 72, 90]);
    v1 = bremsen ? v0 - dv : v0 + dv;
    if (v1 >= 0 && (!bremsen || v0 >= 36) && (level === 2 ? v0 > 0 : true)) break;
  }
  const x = pick(rng, bremsen
    ? [{ k: "Zug", t: `Ein Zug bremst von ${zg(v0, "km/h")} auf ${zg(v1, "km/h")}` }, { k: "Auto", t: `Ein Auto bremst vor einer Ampel von ${zg(v0, "km/h")} auf ${zg(v1, "km/h")}` }, { k: "Fahrrad", t: `Eine Radfahrerin bremst von ${zg(v0, "km/h")} auf ${zg(v1, "km/h")}` }]
    : [{ k: "Auto", t: `Ein Auto beschleunigt von ${zg(v0, "km/h")} auf ${zg(v1, "km/h")}` }, { k: "Zug", t: `Ein Zug beschleunigt von ${zg(v0, "km/h")} auf ${zg(v1, "km/h")}` }, { k: "Motorrad", t: `Ein Motorrad beschleunigt von ${zg(v0, "km/h")} auf ${zg(v1, "km/h")}` }]);
  return rechne({
    kontext: x.k, aufgabe: `${x.t} in ${zg(t, "s")}. Wie groß ist die mittlere Beschleunigung in $\\mathsf{\\frac{m}{s^{2}}}$?${bremsen ? " Beachte das Vorzeichen." : ""}`,
    gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "km/h"), G("v", "Endgeschwindigkeit", v1, "km/h"), G("t", "Zeit", t, "s")],
    gesucht: ["a", "Beschleunigung", "m/s²", { exakt: true, units: ["m/s²", "m/s", "km/h", "s"] }],
    formel: F("a = (v − v₀) : t", "(v-v₀)/t", ["a", "v", "v₀", "t"], [
      { gleichung: "a = (v₀ − v) : t", grund: "Es muss Endgeschwindigkeit minus Anfangsgeschwindigkeit heißen. Beim Bremsen ist die Beschleunigung dann negativa.".replace("negativa", "negativ") },
      { gleichung: "a = v : t", grund: "Der Körper hatte schon eine Anfangsgeschwindigkeit. Entscheidend ist die Änderung der Geschwindigkeit." },
      "a = t : (v − v₀)",
    ], undefined, "Die Beschleunigung ist die Änderung der Geschwindigkeit durch die Zeit. Die Geschwindigkeiten müssen in dieselbe Einheit."),
    antwort: bremsen ? "Die Beschleunigung beträgt {wert}. Das Minuszeichen zeigt: Der Körper wird langsamer." : "Die Beschleunigung beträgt {wert}.",
  }, level, rng);
}
export const kinADefinition: BlockDef = block("kin-a-definition", aDefinition);

// ---------------------------------------------------------------------------

const TA_SZENEN: { k: string; text: string[]; x: SfGroesse; y: SfGroesse }[] = [
  { k: "Auto", text: ["Das Diagramm zeigt die Geschwindigkeit eines Autos, das gleichmäßig beschleunigt.", "Das Diagramm zeigt die Geschwindigkeit eines Autos: erst beschleunigt es, dann bremst es.", "Das Diagramm zeigt eine Autofahrt: beschleunigen, gleichmäßig fahren und bremsen."], x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 2 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: 2 } },
  { k: "Zug", text: ["Das Diagramm zeigt die Geschwindigkeit eines Zuges, der gleichmäßig beschleunigt.", "Das Diagramm zeigt die Geschwindigkeit eines Zuges: erst fährt er an, dann bremst er.", "Das Diagramm zeigt eine Zugfahrt: anfahren, fahren und bremsen."], x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 10 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: 5 } },
  { k: "Fahrrad", text: ["Das Diagramm zeigt die Geschwindigkeit einer Radfahrerin, die gleichmäßig beschleunigt.", "Das Diagramm zeigt die Geschwindigkeit einer Radfahrerin: erst beschleunigt sie, dann rollt sie aus.", "Das Diagramm zeigt eine Radfahrt: anfahren, fahren und ausrollen."], x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 1 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: 1 } },
  { k: "Aufzug", text: ["Das Diagramm zeigt die Geschwindigkeit eines Aufzugs, der gleichmäßig beschleunigt.", "Das Diagramm zeigt die Geschwindigkeit eines Aufzugs: erst fährt er an, dann bremst er.", "Das Diagramm zeigt eine Aufzugfahrt: anfahren, fahren und bremsen."], x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 1 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: 0.5 } },
];
function tvSteigung(level: Level, rng: Rng): Gen {
  const z = pick(rng, TA_SZENEN);
  const art = level === 3 ? "flaeche" : "steigung";
  const stufe: Level = level === 2 ? 3 : level === 3 ? 3 : 1;
  const a = steigungFlaeche({
    aufgabe: z.text[level - 1]!, stufe, art, x: z.x, y: z.y,
    ergebnis: art === "steigung" ? { symbol: "a", name: "Beschleunigung", einheit: "m/s²", units: ["m/s²", "m/s", "m", "s"] } : { symbol: "s", name: "Weg", einheit: "m", units: ["m", "m/s", "s", "m/s²"] },
    deutung: art === "steigung"
      ? { richtig: "Die Steigung ist die Beschleunigung: Sie sagt, wie viel die Geschwindigkeit in jeder Sekunde zunimmt.", falsch: ["Die Steigung ist der Weg, der zurückgelegt wird.", "Die Steigung ist die Geschwindigkeit am Anfang.", "Die Steigung ist die Zeit der Fahrt."] }
      : { richtig: "Die Fläche ist der Weg, der in dieser Zeit zurückgelegt wird.", falsch: ["Die Fläche ist die Beschleunigung.", "Die Fläche ist die Zeit der Fahrt.", "Die Fläche ist die Endgeschwindigkeit."] },
    ...(level === 3 ? { mittel: { symbol: "v_m", name: "mittlere Geschwindigkeit", einheit: "m/s" } } : {}),
  }, rng);
  return aus(a, z.k);
}
export const kinTvSteigung: BlockDef = block("kin-tv-steigung", tvSteigung);

// ---------------------------------------------------------------------------

function diagrammeBeschleunigt(level: Level, rng: Rng): Gen {
  const paar = level === 1 ? "v-a" : pick(rng, ["v-a", "a-v"] as const);
  return aus(diagrammUmwandeln({ stufe: level, paar }, rng), paar === "v-a" ? "t-v zu t-a" : "t-a zu t-v");
}
export const kinDiagrammUmwandeln: BlockDef = block("kin-diagramm-umwandeln", diagrammeBeschleunigt);

// ---------------------------------------------------------------------------

const AUTOS = [
  { k: "Auto", n: "Ein Auto", pron: "es" }, { k: "Zug", n: "Ein Zug", pron: "er" }, { k: "Motorrad", n: "Ein Motorrad", pron: "es" },
  { k: "Fahrrad", n: "Ein Fahrrad", pron: "es" }, { k: "Straßenbahn", n: "Eine Straßenbahn", pron: "sie" }, { k: "Schlitten", n: "Ein Schlitten", pron: "er" },
];
const GL_FALSCH_S: GgfraFalsch = [{ gleichung: "s = a · t²", grund: "Der Faktor ½ fehlt. Bei der gleichmäßig beschleunigten Bewegung gilt s = ½ · a · t²." }, { gleichung: "s = a · t", grund: "Das ist die Formel für die Geschwindigkeit, nicht für den Weg. Beim Weg kommt die Zeit im Quadrat vor." }, { gleichung: "s = ½ · a · t", grund: "Die Zeit muss im Quadrat stehen." }];
const GL_FALSCH_V: GgfraFalsch = [{ gleichung: "v = v₀ · a · t", grund: "Die Anfangsgeschwindigkeit wird zur Zunahme addiert, nicht multipliziert." }, { gleichung: "v = a · t", grund: "Der Körper hatte schon eine Anfangsgeschwindigkeit. Sie kommt dazu." }, "v = v₀ − a · t"];
const GL_FALSCH_W: GgfraFalsch = [{ gleichung: "s = v² · a", grund: "Der Weg wird kürzer, wenn die Beschleunigung größer ist. Die Beschleunigung steht im Nenner." }, { gleichung: "s = v : (2 · a)", grund: "Die Geschwindigkeit muss im Quadrat stehen." }, "s = v · a : 2"];
function gleichmaessigFormeln(level: Level, rng: Rng): Gen {
  const x = pick(rng, AUTOS);
  if (level === 1) {
    const a = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5]), t = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
    if (rng() < 0.5) {
      return rechne({
        kontext: x.k, aufgabe: `${x.n} fährt aus dem Stand mit der konstanten Beschleunigung ${zg(a, "m/s²")} los. Welchen Weg hat ${x.pron} nach ${zg(t, "s")} zurückgelegt?`,
        gegeben: [G("a", "Beschleunigung", a, "m/s²"), G("t", "Zeit", t, "s")], gesucht: ["s", "Weg", "m", { units: ["m", "m/s", "m/s²", "s"] }],
        formel: F("s = ½ · a · t²", "a*t^2/2", ["s", "a", "t"], GL_FALSCH_S), antwort: "Der Weg beträgt {wert}.",
      }, 1, rng);
    }
    return rechne({
      kontext: x.k, aufgabe: `${x.n} fährt aus dem Stand mit der konstanten Beschleunigung ${zg(a, "m/s²")} los. Wie schnell ist ${x.pron} nach ${zg(t, "s")}?`,
      gegeben: [G("a", "Beschleunigung", a, "m/s²"), G("t", "Zeit", t, "s")], gesucht: ["v", "Geschwindigkeit", "m/s", { units: ["m/s", "m", "m/s²", "km/h"] }],
      formel: F("v = a · t", "a*t", ["v", "a", "t"], [{ gleichung: "v = a : t", grund: "Die Geschwindigkeit wächst mit der Zeit. Es gilt v = a · t, nicht geteilt." }, { gleichung: "v = ½ · a · t²", grund: "Das ist die Formel für den Weg. Gesucht ist aber die Geschwindigkeit." }, "v = a · t²"]),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    // alle Fassungen mit Umstellen: t aus s, a aus v und v₀, t aus v und v₀
    const art = pick(rng, ["t-aus-s", "a-mit-v0", "t-mit-v0"] as const);
    if (art === "t-aus-s") {
      const a = pick(rng, [1, 2, 4, 5, 6, 8]), t = pick(rng, [3, 4, 5, 6, 8, 10]);
      const s = (a * t * t) / 2;
      return rechne({
        kontext: x.k, aufgabe: `${x.n} fährt aus dem Stand mit der konstanten Beschleunigung ${zg(a, "m/s²")} los. Nach welcher Zeit hat ${x.pron} ${zg(s, "m")} zurückgelegt?`,
        gegeben: [G("s", "Weg", s, "m"), G("a", "Beschleunigung", a, "m/s²")], gesucht: ["t", "Zeit", "s", { units: ["s", "m", "m/s", "m/s²"] }],
        formel: F("s = ½ · a · t²", "a*t^2/2", ["s", "a", "t"], GL_FALSCH_S, "sqrt(2*s/a)", "Gesucht ist die Zeit. Stelle die Formel nach ihr um und denke an die Wurzel."), antwort: "Die Zeit beträgt {wert}.",
      }, 2, rng);
    }
    const v0 = pick(rng, [2, 5, 10, 15, 20]), a = pick(rng, [1, 2, 2.5, 3, 4]), t = pick(rng, [2, 4, 5, 6, 10]);
    const v = v0 + a * t;
    if (art === "a-mit-v0") {
      return rechne({
        kontext: x.k, aufgabe: `${x.n} hat die Anfangsgeschwindigkeit ${zg(v0, "m/s")} und ist nach ${zg(t, "s")} gleichmäßig beschleunigt auf ${zg(v, "m/s")}. Wie groß ist die Beschleunigung?`,
        gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "m/s"), G("v", "Endgeschwindigkeit", v, "m/s"), G("t", "Zeit", t, "s")], gesucht: ["a", "Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "m", "s"] }],
        formel: F("v = v₀ + a · t", "v₀+a*t", ["v", "v₀", "a", "t"], GL_FALSCH_V, "(v-v₀)/t"), antwort: "Die Beschleunigung beträgt {wert}.",
      }, 2, rng);
    }
    return rechne({
      kontext: x.k, aufgabe: `${x.n} hat die Anfangsgeschwindigkeit ${zg(v0, "m/s")} und beschleunigt mit ${zg(a, "m/s²")}. Nach welcher Zeit hat ${x.pron} die Geschwindigkeit ${zg(v, "m/s")}?`,
      gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "m/s"), G("v", "Endgeschwindigkeit", v, "m/s"), G("a", "Beschleunigung", a, "m/s²")], gesucht: ["t", "Zeit", "s", { units: ["s", "m", "m/s", "m/s²"] }],
      formel: F("v = v₀ + a · t", "v₀+a*t", ["v", "v₀", "a", "t"], GL_FALSCH_V, "(v-v₀)/a"), antwort: "Die Zeit beträgt {wert}.",
    }, 2, rng);
  }
  // Stufe 3: ohne Zeit (Bremsweg, Startbahn) oder Beschleunigung aus Geschwindigkeit und Weg; alle ohne Umstellen
  const art = pick(rng, ["bremsweg", "start", "a-gesucht"] as const);
  if (art === "bremsweg") {
    const v = pick(rng, [36, 54, 72, 90, 108]), a = pick(rng, [4, 5, 8]);
    const kk = pick(rng, [{ k: "Auto", n: "Ein Auto" }, { k: "Zug", n: "Ein Zug" }, { k: "Motorrad", n: "Ein Motorrad" }]);
    const g = rechne({
      kontext: kk.k, aufgabe: `${kk.n} fährt mit ${zg(v, "km/h")} und bremst gleichmäßig mit dem Betrag der Beschleunigung ${zg(a, "m/s²")} bis zum Stillstand. Wie lang ist der Bremsweg?`,
      gegeben: [G("v", "Anfangsgeschwindigkeit", v / 3.6, "m/s"), G("a", "Betrag der Beschleunigung", a, "m/s²")], gesucht: ["s", "Bremsweg", "m", { units: ["m", "km", "m/s", "s"] }],
      formel: F("s = v² : (2 · a)", "v^2/(2*a)", ["s", "v", "a"], GL_FALSCH_W, undefined, "Die Zeit ist nicht gegeben. Welche Formel kommt ohne die Zeit aus?"), antwort: "Der Bremsweg beträgt {wert}.",
    }, 3, rng);
    g.steps = [vorabUmrechnen([{ symbol: "v", wert: v, von: "km/h", nach: "m/s" }]), ...g.steps];
    return g;
  }
  if (art === "start") {
    const v = pick(rng, [180, 216, 252, 288]), a = pick(rng, [2, 3, 4]);
    const g = rechne({
      kontext: "Flugzeug", aufgabe: `Ein Flugzeug muss zum Abheben ${zg(v, "km/h")} erreichen. Es beschleunigt auf der Startbahn aus dem Stand gleichmäßig mit ${zg(a, "m/s²")}. Wie lang muss die Startbahn mindestens sein?`,
      gegeben: [G("v", "Abhebegeschwindigkeit", v / 3.6, "m/s"), G("a", "Beschleunigung", a, "m/s²")], gesucht: ["s", "Länge der Startbahn", "m", { units: ["m", "km", "m/s", "s"] }],
      formel: F("s = v² : (2 · a)", "v^2/(2*a)", ["s", "v", "a"], GL_FALSCH_W, undefined, "Die Zeit ist nicht gegeben. Welche Formel kommt ohne die Zeit aus?"), antwort: "Die Startbahn muss mindestens {wert} lang sein.",
    }, 3, rng);
    g.steps = [vorabUmrechnen([{ symbol: "v", wert: v, von: "km/h", nach: "m/s" }]), ...g.steps];
    return g;
  }
  const vkm = pick(rng, [36, 54, 72, 90, 108, 144]), sbr = pick(rng, [50, 100, 200, 250, 400, 500]);
  const g = rechne({
    kontext: "Bremsen", aufgabe: `Ein Zug fährt mit ${zg(vkm, "km/h")} und kommt nach ${zg(sbr, "m")} zum Stehen. Wie groß ist der Betrag seiner Beschleunigung beim Bremsen? Er bremst gleichmäßig.`,
    gegeben: [G("v", "Anfangsgeschwindigkeit", vkm / 3.6, "m/s"), G("s", "Bremsweg", sbr, "m")], gesucht: ["a", "Betrag der Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "m", "s"], stellen: 3 }],
    formel: F("a = v² : (2 · s)", "v^2/(2*s)", ["a", "v", "s"], [{ gleichung: "a = v : (2 · s)", grund: "Die Geschwindigkeit muss im Quadrat stehen." }, { gleichung: "a = v² · s : 2", grund: "Ein längerer Bremsweg bedeutet eine kleinere Beschleunigung. Der Weg steht im Nenner." }, "a = 2 · s : (v²)"], undefined, "Welche Formel kommt ohne die Zeit aus? Bei der Rechnung steht der Weg im Nenner."), antwort: "Der Betrag der Beschleunigung beträgt {wert}.",
  }, 3, rng);
  g.steps = [vorabUmrechnen([{ symbol: "v", wert: vkm, von: "km/h", nach: "m/s" }]), ...g.steps];
  return g;
}
export const kinGleichmaessigFormeln: BlockDef = block("kin-gleichmaessig-formeln", gleichmaessigFormeln);

// ---------------------------------------------------------------------------

const BREMS_UNTERGRUND = [{ n: "trockener Straße", a: 8 }, { n: "nasser Straße", a: 5 }, { n: "festgefahrenem Schnee", a: 2.5 }, { n: "Glatteis", a: 1 }];
const FAHRZEUGE = [
  { k: "Auto", n: "Ein Auto", fahrer: "Die Fahrerin", pron: "sie", v: [36, 54, 72, 90, 108, 126] },
  { k: "Motorrad", n: "Ein Motorrad", fahrer: "Der Fahrer", pron: "er", v: [36, 54, 72, 90, 108] },
  { k: "Linienbus", n: "Ein Linienbus", fahrer: "Der Fahrer", pron: "er", v: [36, 54, 72] },
  { k: "Transporter", n: "Ein Transporter", fahrer: "Die Fahrerin", pron: "sie", v: [54, 72, 90, 108] },
  { k: "Moped", n: "Ein Moped", fahrer: "Der Fahrer", pron: "er", v: [36, 45] },
];
function bremsweg(level: Level, rng: Rng): Gen {
  const x = pick(rng, FAHRZEUGE);
  const v = pick(rng, x.v);
  if (level === 1) {
    const tR = pick(rng, [0.8, 1, 1.2, 1.5]);
    return rechne({
      kontext: x.k, aufgabe: `${x.n} fährt mit ${zg(v, "km/h")}. Plötzlich läuft ein Kind auf die Straße. ${x.fahrer} braucht ${zg(tR, "s")}, bis ${x.pron} reagiert und zu bremsen beginnt. Wie weit fährt das Fahrzeug in dieser Reaktionszeit?`,
      gegeben: [G("v", "Geschwindigkeit", v, "km/h"), G("t_R", "Reaktionszeit", tR, "s")], gesucht: ["s_R", "Reaktionsweg", "m", { exakt: true, units: ["m", "km", "m/s", "s"] }],
      formel: F("s_R = v · t_R", "v*t_R", ["s_R", "v", "t_R"], [{ gleichung: "s_R = v : t_R", grund: "In der Reaktionszeit fährt das Fahrzeug mit unveränderter Geschwindigkeit weiter. Der Weg ist Geschwindigkeit mal Zeit." }, { gleichung: "s_R = v² : (2 · a)", grund: "Das ist der Bremsweg. Gefragt ist der Weg in der Reaktionszeit, bevor gebremst wird." }, "s_R = t_R : v"]),
      antwort: "Der Reaktionsweg beträgt {wert}.",
    }, 1, rng);
  }
  const u = pick(rng, BREMS_UNTERGRUND);
  if (level === 2) {
    const g2 = rechne({
      kontext: x.k, aufgabe: `${x.n} fährt mit ${zg(v, "km/h")} auf ${u.n} und bremst voll bis zum Stillstand. Dabei hat die Beschleunigung den Betrag ${zg(u.a, "m/s²")}. Wie lang ist der Bremsweg?`,
      gegeben: [G("v", "Geschwindigkeit", v / 3.6, "m/s"), G("a", "Betrag der Beschleunigung", u.a, "m/s²")], gesucht: ["s_B", "Bremsweg", "m", { units: ["m", "km", "m/s", "s"] }],
      formel: F("s_B = v² : (2 · a)", "v^2/(2*a)", ["s_B", "v", "a"], [{ gleichung: "s_B = v · t", grund: "Die Zeit des Bremsens ist nicht gegeben. Mit dem Betrag der Beschleunigung gilt s = v² : (2 · a)." }, { gleichung: "s_B = v : (2 · a)", grund: "Die Geschwindigkeit steht im Quadrat." }, "s_B = v² · a : 2"]),
      antwort: "Der Bremsweg beträgt {wert}.",
    }, 2, rng);
    g2.steps = [vorabUmrechnen([{ symbol: "v", wert: v, von: "km/h", nach: "m/s" }]), ...g2.steps];
    return g2;
  }
  const tR = pick(rng, [0.8, 1, 1.2]);
  const g3 = rechne({
    kontext: "Anhalteweg", aufgabe: `${x.n} fährt mit ${zg(v, "km/h")} auf ${u.n}. ${x.fahrer} braucht ${zg(tR, "s")} zum Reagieren und bremst dann mit dem Betrag der Beschleunigung ${zg(u.a, "m/s²")} bis zum Stillstand. Wie lang ist der gesamte Anhalteweg?`,
    gegeben: [G("v", "Geschwindigkeit", v / 3.6, "m/s"), G("t_R", "Reaktionszeit", tR, "s"), G("a", "Betrag der Beschleunigung", u.a, "m/s²")], gesucht: ["s", "Anhalteweg", "m", { units: ["m", "km", "m/s", "s"] }],
    formel: F("s = v · t_R + v² : (2 · a)", "v*t_R+v^2/(2*a)", ["s", "v", "t_R", "a"], [
      { gleichung: "s = v² : (2 · a)", grund: "Das ist nur der Bremsweg. Zum Anhalteweg gehört auch der Reaktionsweg." },
      { gleichung: "s = v · t_R", grund: "Das ist nur der Reaktionsweg. Zum Anhalteweg gehört auch der Bremsweg." },
      "s = (v · t_R) · v² : (2 · a)",
    ], undefined, "Der Anhalteweg ist Reaktionsweg plus Bremsweg."),
    antwort: "Der Anhalteweg beträgt {wert}.",
  }, 3, rng);
  g3.steps = [vorabUmrechnen([{ symbol: "v", wert: v, von: "km/h", nach: "m/s" }]), ...g3.steps];
  return g3;
}
export const kinBremsweg: BlockDef = block("kin-bremsweg", bremsweg);

// ---------------------------------------------------------------------------

const AUSWERT_SZENEN = [
  { k: "Luftkissenbahn", tv: "Ein Gleiter beschleunigt auf der Luftkissenbahn. Eine Lichtschranke misst zu mehreren Zeiten seine Geschwindigkeit.", ts: "Ein Gleiter beschleunigt auf der Luftkissenbahn. Mit Lichtschranken misst du zu mehreren Zeiten seinen zurückgelegten Weg.", a: [0.5, 0.8, 1.0, 1.2] },
  { k: "Auto", tv: "Ein Auto fährt an einer Ampel an. Ein Messgerät schreibt zu mehreren Zeiten seine Geschwindigkeit auf.", ts: "Ein Auto fährt an einer Ampel an. Ein Messgerät schreibt zu mehreren Zeiten den zurückgelegten Weg auf.", a: [1.5, 2, 2.5, 3] },
  { k: "Zug", tv: "Ein Zug fährt aus dem Bahnhof. Ein Sensor misst zu mehreren Zeiten seine Geschwindigkeit.", ts: "Ein Zug fährt aus dem Bahnhof. Ein Sensor misst zu mehreren Zeiten den zurückgelegten Weg.", a: [0.5, 0.6, 0.8, 1] },
  { k: "Fahrrad", tv: "Eine Radfahrerin fährt an. Ein Fahrradcomputer zeigt zu mehreren Zeiten die Geschwindigkeit.", ts: "Eine Radfahrerin fährt an. Ein Fahrradcomputer zeigt zu mehreren Zeiten den zurückgelegten Weg.", a: [0.8, 1, 1.2, 1.5] },
  { k: "Wagen", tv: "Ein Experimentierwagen wird von einem hängenden Gewicht beschleunigt. Ein Bewegungssensor misst zu mehreren Zeiten die Geschwindigkeit.", ts: "Ein Experimentierwagen wird von einem hängenden Gewicht beschleunigt. Ein Bewegungssensor misst zu mehreren Zeiten den zurückgelegten Weg.", a: [0.4, 0.5, 0.6, 0.8] },
];
function beschleunigungAuswerten(level: Level, rng: Rng): Gen {
  const x = pick(rng, AUSWERT_SZENEN);
  const a = pick(rng, level === 1 ? x.a.filter((w) => w !== 1) : x.a);
  if (level === 1) {
    // a aus zwei Messpaaren einer Tabelle
    const t1 = pick(rng, [1, 2]), t2 = t1 + pick(rng, [2, 3, 4]);
    const ts = [1, 2, 3, 4, 5, 6];
    const v = (t: number) => rund(a * t, 6);
    const gen = rechne({
      kontext: x.k, aufgabe: `${x.tv} Berechne die Beschleunigung aus den Messwerten bei $t = ${t1}\\,\\mathsf{s}$ und bei $t = ${t2}\\,\\mathsf{s}$.`,
      gegeben: [G("v₁", "Geschwindigkeit bei t₁", v(t1), "m/s"), G("v₂", "Geschwindigkeit bei t₂", v(t2), "m/s"), G("t₁", "erste Zeit", t1, "s"), G("t₂", "zweite Zeit", t2, "s")],
      gesucht: ["a", "Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "m", "s"] }],
      formel: F("a = (v₂ − v₁) : (t₂ − t₁)", "(v₂-v₁)/(t₂-t₁)", ["a", "v₁", "v₂", "t₁", "t₂"], [
        { gleichung: "a = (v₂ − v₁) : t₂", grund: "Teile durch die Zeitspanne zwischen den beiden Messungen, also t₂ − t₁." },
        { gleichung: "a = (t₂ − t₁) : (v₂ − v₁)", grund: "Zähler und Nenner sind vertauscht. Die Beschleunigung ist die Änderung der Geschwindigkeit durch die Zeit." },
        "a = (v₂ + v₁) : (t₂ + t₁)",
      ], undefined, "Die Beschleunigung ist die Änderung der Geschwindigkeit durch die Änderung der Zeit."),
      antwort: "Die Beschleunigung beträgt {wert}.",
    }, 1, rng);
    return { ...gen, intro: [...(gen.intro ?? []), tabelle(["Zeit $t$ in $\\mathsf{s}$", ...ts.map(String)], [[["Geschwindigkeit $v$ in $\\mathsf{\\frac{m}{s}}$"], ...ts.map((t) => [String(v(t)).replace(".", ",")])]], true)] };
  }
  // Stufen 2 und 3: Ort über t², Ausgleichsgerade, Beschleunigung aus der Steigung
  const m = messreihe({
    aufgabe: `${x.ts} Bestimme aus den Messwerten die Beschleunigung.`, stufe: level, x: { symbol: "t", name: "Zeit", einheit: "s" }, y: { symbol: "s", name: "Weg", einheit: "m" },
    xs: [0.5, 1, 1.5, 2, 2.5, 3], modell: "quadratisch", params: [a / 2], steigung: { einheit: "m/s²", units: ["m/s²", "m/s", "m", "s²"] },
    ergebnis: { symbol: "a", name: "Beschleunigung", einheit: "m/s²", aus: (steigung) => 2 * steigung, formel: "$a = 2 \\cdot m$" },
    deutung: { frage: "Was bedeutet die Steigung der Ausgleichsgeraden?", richtig: "Die Steigung ist die Hälfte der Beschleunigung, denn es gilt $s = \\frac{1}{2} \\cdot a \\cdot t^{2}$.", falsch: ["Die Steigung ist die Geschwindigkeit am Ende.", "Die Steigung ist die Beschleunigung selbst.", "Die Steigung ist die Zeit der Messung."] },
  }, rng);
  return aus(m, x.k);
}
export const kinBeschleunigungAuswerten: BlockDef = block("kin-beschleunigung-auswerten", beschleunigungAuswerten);

// ===========================================================================
// 1.4 Der freie Fall

const FALL_RICHTIG = [
  "Ein Körper fällt frei, wenn nur die Gewichtskraft auf ihn wirkt.",
  "Beim freien Fall ist die Beschleunigung für alle Körper gleich groß.",
  "Beim freien Fall nimmt die Geschwindigkeit in jeder Sekunde um den gleichen Wert zu.",
  "Im Vakuum fallen eine Feder und eine Stahlkugel gleich schnell.",
  "Der Luftwiderstand wird beim freien Fall vernachlässigt. Das ist eine Idealisierung.",
  "Bei kleinen Fallhöhen und kompakten Körpern ist der freie Fall eine gute Näherung.",
];
const FALL_FALSCH = [
  "Schwere Körper fallen im Vakuum schneller als leichte.",
  "Beim freien Fall bleibt die Geschwindigkeit des Körpers konstant.",
  "Beim freien Fall wirkt neben der Gewichtskraft auch der Luftwiderstand mit voller Stärke.",
  "Ein Fallschirmspringer mit geöffnetem Schirm führt einen freien Fall aus.",
  "Beim freien Fall wächst die Fallbeschleunigung mit der Fallzeit.",
  "Ein Körper, der nach oben geworfen wird, führt am Umkehrpunkt keinen freien Fall mehr aus.",
  "Der freie Fall gilt nur für Körper, die aus der Ruhe losgelassen werden, nicht für Würfe.",
  "Ein Blatt Papier fällt immer frei.",
];
const GUT = ["Eine Stahlkugel", "Ein Stein", "Ein Hammer", "Ein Schlüsselbund", "Ein Tennisball", "Ein Bleigewicht", "Ein Apfel", "Ein Radiergummi"];
const SCHLECHT = ["Eine Feder", "Ein Blatt Papier", "Ein Fallschirm", "Ein Luftballon", "Ein Daunenkissen", "Ein Stück Konfetti", "Ein Ahornsamen", "Ein Wattebausch"];
const FALL_BEGR: Frage[] = [
  { kontext: "Feder", frage: "Eine Stahlkugel und eine Feder fallen in der Luft unterschiedlich schnell. Welche Begründung stimmt?", richtig: "Die Luft bremst die Feder viel stärker als die Kugel. Ohne Luft würden beide gleich schnell fallen.", falsche: ["Die Gewichtskraft ist bei der Kugel größer, deshalb ist ihre Fallbeschleunigung größer.", "Die Feder hat keine Masse, deshalb fällt sie nicht.", "Die Erde zieht schwere Körper stärker an, deshalb fallen sie schneller.", "Die Feder hat eine kleinere Fallbeschleunigung, weil sie weniger Masse hat.", "Die Luft schiebt die Kugel nach unten und die Feder nach oben."], hinweis: "Welche zweite Kraft wirkt außer der Gewichtskraft?", erklaerung: "Die Gewichtskraft ist größer, die Masse aber auch. Beide Wirkungen gleichen sich aus, g ist für alle gleich. Der Unterschied kommt vom Luftwiderstand." },
  { kontext: "Mondversuch", frage: "Auf dem Mond lässt ein Astronaut Hammer und Feder gleichzeitig los. Beide kommen gleichzeitig unten an. Warum?", richtig: "Auf dem Mond gibt es keine Luft. Es wirkt nur die Gewichtskraft und beide haben dieselbe Fallbeschleunigung.", falsche: ["Auf dem Mond gibt es keine Gewichtskraft, deshalb fallen beide gleich.", "Auf dem Mond sind Hammer und Feder gleich schwer.", "Die Feder wird auf dem Mond schwerer.", "Auf dem Mond ist die Fallbeschleunigung null.", "Der Hammer ist auf dem Mond leichter und fällt deshalb langsamer."], hinweis: "Was fehlt auf dem Mond, das auf der Erde die Feder bremst?", erklaerung: "Ohne Luft gibt es keinen Luftwiderstand. Der Fall ist dann ein echter freier Fall mit der Fallbeschleunigung des Mondes." },
  { kontext: "Idealisierung", frage: "Was bedeutet es, beim Fallen „den Luftwiderstand zu vernachlässigen“?", richtig: "Man rechnet, als wäre er nicht da. Das ist eine Idealisierung, die bei dichten Körpern und kleinen Geschwindigkeiten gut passt.", falsche: ["Man nimmt an, die Luft beschleunigt den Körper.", "Man rechnet mit einem Luftwiderstand, der immer gleich groß ist.", "Man weiß, dass der Luftwiderstand null ist.", "Man ersetzt den Luftwiderstand durch eine Kraft nach oben, die der Gewichtskraft gleich ist.", "Man behauptet, dass die Luft bei jedem Körper dasselbe bewirkt."], hinweis: "Eine Idealisierung lässt Einflüsse weg, die klein sind.", erklaerung: "Idealisieren heißt: Einflüsse weglassen, die in dieser Situation wenig ausmachen. Der Luftwiderstand ist nicht wirklich null." },
  { kontext: "Fallschirm", frage: "Warum ist der Sprung mit geöffnetem Fallschirm kein freier Fall?", richtig: "Der Luftwiderstand ist groß und wirkt zusätzlich zur Gewichtskraft. Der Körper fällt mit kleinerer Beschleunigung.", falsche: ["Weil der Fallschirm die Gewichtskraft aufhebt.", "Weil ein Fallschirmspringer zu schwer ist.", "Weil die Gewichtskraft mit dem Schirm verschwindet.", "Weil der Springer beim Fallen nicht beschleunigt.", "Weil der Fallschirm selbst keine Masse hat."], hinweis: "Beim freien Fall wirkt nur die Gewichtskraft.", erklaerung: "Der Luftwiderstand am Schirm ist groß. Damit wirkt mehr als nur die Gewichtskraft, der Fall ist nicht frei." },
  { kontext: "Papier", frage: "Ein glattes Blatt Papier fällt langsam. Zerknüllt fällt es schnell. Was erklärt das?", richtig: "Das zerknüllte Blatt hat eine kleinere Fläche und damit weniger Luftwiderstand. Es kommt dem freien Fall näher.", falsche: ["Das zerknüllte Blatt hat eine größere Masse.", "Das zerknüllte Blatt wird von der Erde stärker angezogen.", "Das glatte Blatt hat keine Gewichtskraft.", "Das zerknüllte Blatt hat eine kleinere Dichte.", "Das glatte Blatt wird von der Erde schwächer angezogen."], hinweis: "Was ändert sich beim Zerknüllen: die Masse oder die Fläche?", erklaerung: "Die Masse bleibt gleich, die Fläche sinkt. So sinkt der Luftwiderstand." },
  { kontext: "Fallröhre", frage: "In einer luftleer gepumpten Röhre fallen eine Münze und eine Feder gleich schnell. Welche Aussage passt?", richtig: "Ohne Luft wirkt auf beide nur die Gewichtskraft. Die Beschleunigung ist für beide $g$.", falsche: ["Die Münze fällt schneller, weil sie schwerer ist.", "Die Feder fällt schneller, weil sie leichter ist.", "Beide fallen gleich schnell, weil sie gleich schwer sind.", "Beide fallen gleich schnell, weil die Luft sie gleich stark bremst.", "Die Münze fällt schneller, weil sie von der Luft weniger angezogen wird."], hinweis: "Die Gewichtskraft wächst mit der Masse. Aber die Masse bremst auch die Beschleunigung.", erklaerung: "Aus $F_G = m \\cdot g$ und $F = m \\cdot a$ folgt $a = g$. Die Masse kürzt sich heraus." },
];
function fallIdealisierung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const r = pick(rng, FALL_RICHTIG);
    return { intro: [], steps: [schritt("Welche Aussage über den freien Fall ist richtig?", [wahl(rng, r, sample(rng, FALL_FALSCH, 3))], "Beim freien Fall wirkt nur eine Kraft. Welche?", "Richtig: " + r)], context: "Aussage" };
  }
  if (level === 2) {
    const lugs = pick(rng, [{ h: "2 m", k: "Hörsaal" }, { h: "3 m", k: "Turnhalle" }, { h: "5 m", k: "Treppenhaus" }]);
    const aufgabe = multiChoice(rng, GUT, SCHLECHT, 5, { min: 2, max: 3 });
    if (!aufgabe) throw new Error("fall-idealisierung: Auswahl nicht möglich");
    return { intro: [], steps: [schritt(`Du lässt Dinge aus ${lugs.h} Höhe fallen (${lugs.k}). Tippe alle an, bei denen man den Luftwiderstand vernachlässigen darf und von einem freien Fall sprechen kann.`, [aufgabe], "Der Luftwiderstand fällt wenig ins Gewicht, wenn der Körper kompakt und schwer ist und die Geschwindigkeit klein bleibt.", "Dichte, kompakte Körper fallen fast frei. Federn, Papier, Luftballons und Fallschirme werden von der Luft stark gebremst.")], context: lugs.k };
  }
  return frage(FALL_BEGR, rng);
}
export const kinFallIdealisierung: BlockDef = block("kin-fall-idealisierung", fallIdealisierung);

// ---------------------------------------------------------------------------

interface Faller { k: string; wer: string; pron: string; ort: string; /** Fallzeiten (g = 10 m/s²), Fallhöhen und größte Höhe in m */ t: number[]; h: number[]; max: number }
const FALLER: Faller[] = [
  { k: "Turm", wer: "Ein Stein", pron: "er", ort: "von einem Aussichtsturm", t: [2, 3, 4, 5], h: [20, 30, 50, 80, 100], max: 120 },
  { k: "Brücke", wer: "Eine Münze", pron: "sie", ort: "von einer Brücke ins Wasser", t: [1, 2, 3], h: [10, 15, 20, 30, 40], max: 50 },
  { k: "Fenster", wer: "Eine Stahlkugel", pron: "sie", ort: "aus einem Fenster", t: [1, 2], h: [5, 10, 15, 20], max: 25 },
  { k: "Dach", wer: "Ein Ball", pron: "er", ort: "vom Dach eines Hauses", t: [1, 2, 3], h: [5, 10, 15, 20, 30], max: 45 },
  { k: "Baum", wer: "Ein Apfel", pron: "er", ort: "vom Ast eines Baumes", t: [1], h: [3, 4, 5], max: 5 },
  { k: "Sprungturm", wer: "Ein Kunstspringer", pron: "er", ort: "vom Sprungturm", t: [1], h: [5, 7.5, 10], max: 10 },
];
const FH_FALSCH: GgfraFalsch = [{ gleichung: "h = g · t²", grund: "Der Faktor ½ fehlt. Für den freien Fall gilt h = ½ · g · t²." }, { gleichung: "h = ½ · g · t", grund: "Die Zeit muss im Quadrat stehen." }, "h = g · t"];
const FV_FALSCH: GgfraFalsch = [{ gleichung: "v = g : t", grund: "Die Geschwindigkeit wächst mit der Zeit: v = g · t." }, { gleichung: "v = ½ · g · t²", grund: "Das ist die Formel für die Fallhöhe, gesucht ist aber die Zeit aus der Geschwindigkeit." }, "v = g + t"];
const GRUBEN = [
  { k: "Brunnen", t: (tt: string) => `Du lässt einen Stein in einen Brunnen fallen. Nach ${tt} hörst du den Aufprall (die Laufzeit des Schalls kannst du vernachlässigen).` },
  { k: "Schlucht", t: (tt: string) => `Ein Stein fällt in eine Schlucht und schlägt nach ${tt} unten auf.` },
  { k: "Burggraben", t: (tt: string) => `Ein Kiesel fällt von der Zugbrücke einer Burg in den Graben. Er braucht dafür ${tt}.` },
  { k: "Schacht", t: (tt: string) => `Eine Schraube fällt im Fahrstuhlschacht nach unten und braucht bis zum Boden ${tt}.` },
  { k: "Höhle", t: (tt: string) => `In einer Höhle lässt ein Forscher einen Stein in einen Abgrund fallen. Nach ${tt} hört er den Aufprall.` },
  { k: "Mine", t: (tt: string) => `Ein Bergmann lässt einen Stein in einen Förderschacht fallen. Nach ${tt} schlägt er unten auf.` },
];
function fallFormeln(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, FALLER);
    const t = pick(rng, x.t);
    if (rng() < 0.5) {
      return rechne({
        kontext: x.k, aufgabe: `${x.wer} fällt ${x.ort}. ${cap(x.pron)} braucht bis zum Boden ${zg(t, "s")}. Rechne mit ${zg(10, "m/s²", "g")}. Aus welcher Höhe ist ${x.pron} gefallen?`,
        gegeben: [G("g", "Fallbeschleunigung", 10, "m/s²"), G("t", "Fallzeit", t, "s")], gesucht: ["h", "Fallhöhe", "m", { units: ["m", "m/s", "m/s²", "s"] }],
        formel: F("h = ½ · g · t²", "g*t^2/2", ["h", "g", "t"], FH_FALSCH), antwort: "Die Fallhöhe beträgt {wert}.",
      }, 1, rng);
    }
    return rechne({
      kontext: x.k, aufgabe: `${x.wer} fällt ${x.ort}. Nach ${zg(t, "s")} Fall kommt ${x.pron} am Boden an. Rechne mit ${zg(10, "m/s²", "g")}. Mit welcher Geschwindigkeit trifft ${x.pron} auf?`,
      gegeben: [G("g", "Fallbeschleunigung", 10, "m/s²"), G("t", "Fallzeit", t, "s")], gesucht: ["v", "Geschwindigkeit", "m/s", { units: ["m/s", "m", "m/s²", "km/h"] }],
      formel: F("v = g · t", "g*t", ["v", "g", "t"], [{ gleichung: "v = ½ · g · t²", grund: "Das ist die Formel für die Fallhöhe, gesucht ist aber die Geschwindigkeit." }, { gleichung: "v = g : t", grund: "Die Geschwindigkeit wächst mit der Zeit: v = g · t." }, "v = g · t²"]),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, FALLER);
    if (rng() < 0.6) {
      const h = pick(rng, x.h);
      return rechne({
        kontext: x.k, aufgabe: `${x.wer} fällt ${x.ort} und legt bis zum Boden ${zg(h, "m")} zurück. Wie lange dauert der Fall? Rechne mit ${zg(9.81, "m/s²", "g")} und vernachlässige den Luftwiderstand.`,
        gegeben: [G("h", "Fallhöhe", h, "m"), G("g", "Fallbeschleunigung", 9.81, "m/s²")], gesucht: ["t", "Fallzeit", "s", { units: ["s", "m", "m/s", "m/s²"] }],
        formel: F("h = ½ · g · t²", "g*t^2/2", ["h", "g", "t"], FH_FALSCH, "sqrt(2*h/g)", "Gesucht ist die Fallzeit. Stelle die Formel um und denke an die Wurzel."), antwort: "Der Fall dauert {wert}.",
      }, 2, rng);
    }
    const t = pick(rng, [1, 1.5, 2, 2.5, 3, 3.5, 4].filter((tt) => 4.905 * tt * tt <= x.max));
    const v = rund(9.81 * t, 3);
    return rechne({
      kontext: x.k, aufgabe: `${x.wer} fällt ${x.ort} und trifft mit ${zg(v, "m/s")} auf dem Boden auf. Wie lange dauerte der Fall? Rechne mit ${zg(9.81, "m/s²", "g")} und vernachlässige den Luftwiderstand.`,
      gegeben: [G("v", "Auftreffgeschwindigkeit", v, "m/s"), G("g", "Fallbeschleunigung", 9.81, "m/s²")], gesucht: ["t", "Fallzeit", "s", { units: ["s", "m", "m/s", "m/s²"] }],
      formel: F("v = g · t", "g*t", ["v", "g", "t"], FV_FALSCH, "v/g", "Gesucht ist die Zeit. Stelle die Formel nach ihr um."), antwort: "Der Fall dauerte {wert}.",
    }, 2, rng);
  }
  if (rng() < 0.6) {
    const t = pick(rng, [1.5, 2, 2.5, 3, 3.5, 4]);
    const x = pick(rng, GRUBEN);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(t, "s"))} Wie tief ist es? Rechne mit ${zg(9.81, "m/s²", "g")}.`,
      gegeben: [G("g", "Fallbeschleunigung", 9.81, "m/s²"), G("t", "Fallzeit", t, "s")], gesucht: ["h", "Tiefe", "m", { units: ["m", "m/s", "m/s²", "s"] }],
      formel: F("h = ½ · g · t²", "g*t^2/2", ["h", "g", "t"], FH_FALSCH), antwort: "Die Tiefe beträgt {wert}.",
    }, 3, rng);
  }
  const v0 = pick(rng, [2, 3, 5, 8, 10]), t = pick(rng, [1, 2, 3]);
  const w = pick(rng, [{ k: "Dach", t: "Ein Ball wird vom Dach", p: "Er" }, { k: "Brücke", t: "Ein Stein wird von einer Brücke", p: "Er" }, { k: "Balkon", t: "Ein Schlüsselbund wird von einem Balkon", p: "Er" }, { k: "Turm", t: "Eine Kugel wird von einem Turm", p: "Sie" }]);
  return rechne({
    kontext: w.k, aufgabe: `${w.t} mit der Anfangsgeschwindigkeit ${zg(v0, "m/s")} senkrecht nach unten geworfen. ${w.p} braucht bis zum Boden ${zg(t, "s")}. Rechne mit ${zg(9.81, "m/s²", "g")}. Wie hoch war der Abwurfpunkt?`,
    gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "m/s"), G("g", "Fallbeschleunigung", 9.81, "m/s²"), G("t", "Fallzeit", t, "s")], gesucht: ["h", "Höhe", "m", { units: ["m", "m/s", "m/s²", "s"] }],
    formel: F("h = v₀ · t + ½ · g · t²", "v₀*t+g*t^2/2", ["h", "v₀", "g", "t"], [{ gleichung: "h = ½ · g · t²", grund: "Es gibt eine Anfangsgeschwindigkeit. Der Weg dieser Anfangsgeschwindigkeit kommt dazu." }, { gleichung: "h = v₀ · t", grund: "Der Körper wird außerdem schneller. Der Weg durch die Beschleunigung kommt dazu." }, "h = v₀ + ½ · g · t²"]),
    antwort: "Der Abwurfpunkt lag {wert} hoch.",
  }, 3, rng);
}
export const kinFallFormeln: BlockDef = block("kin-fall-formeln", fallFormeln, { 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

const FALL_DIAGRAMME: Frage[] = [
  { kontext: "t-v", frage: "Ein Stein fällt frei. Welches t-v-Diagramm gehört dazu?", richtig: "Eine steigende Gerade, die im Ursprung beginnt. Die Geschwindigkeit wächst gleichmäßig.", falsche: ["Eine waagerechte Gerade. Die Geschwindigkeit bleibt gleich.", "Eine nach oben gebogene Kurve (Parabel). Die Geschwindigkeit wächst immer schneller.", "Eine fallende Gerade, die bei einem hohen Wert beginnt.", "Eine fallende Gerade, die im Ursprung endet.", "Eine nach unten gebogene Kurve, die immer flacher wird."], hinweis: "Beim freien Fall nimmt die Geschwindigkeit in jeder Sekunde um den gleichen Wert zu.", erklaerung: "Die Beschleunigung ist konstant. Deshalb ist der t-v-Graph eine Gerade durch den Ursprung. Ihre Steigung ist $g$." },
  { kontext: "t-s", frage: "Ein Stein fällt frei (Weg nach unten gemessen). Welches t-s-Diagramm gehört dazu?", richtig: "Eine nach oben gebogene Kurve (Parabel) mit Start im Ursprung. Der Weg wächst immer schneller.", falsche: ["Eine Gerade durch den Ursprung. Der Weg wächst gleichmäßig.", "Eine nach unten gebogene Kurve, die immer flacher wird.", "Eine waagerechte Gerade.", "Eine fallende Gerade durch den Ursprung.", "Eine Kurve, die erst steigt und dann waagerecht wird."], hinweis: "Der Stein wird schneller. Was bedeutet das für die Steigung des Graphen?", erklaerung: "Aus $h = \\frac{1}{2} \\cdot g \\cdot t^{2}$ folgt eine Parabel. Die Steigung wird immer größer." },
  { kontext: "t-a", frage: "Ein Stein fällt frei. Welches t-a-Diagramm gehört dazu?", richtig: "Eine waagerechte Gerade bei $g$. Die Beschleunigung bleibt konstant.", falsche: ["Eine steigende Gerade durch den Ursprung.", "Eine nach oben gebogene Kurve (Parabel).", "Eine waagerechte Gerade bei 0.", "Eine fallende Gerade, die bei $g$ beginnt.", "Eine Kurve, die bei null beginnt und immer steiler steigt."], hinweis: "Beim freien Fall wirkt immer dieselbe Kraft.", erklaerung: "Die Fallbeschleunigung ist konstant, deshalb ist der t-a-Graph eine waagerechte Gerade." },
  { kontext: "Steigung", frage: "Im t-v-Diagramm des freien Falls bestimmst du die Steigung. Welchen Wert und welche Einheit erhältst du ungefähr?", richtig: "Ungefähr $9{,}81\\,\\mathsf{\\frac{m}{s^{2}}}$, die Fallbeschleunigung.", falsche: ["Ungefähr $9{,}81\\,\\mathsf{\\frac{m}{s}}$, die Geschwindigkeit.", "Ungefähr $9{,}81\\,\\mathsf{m}$, die Fallhöhe.", "Ungefähr $9{,}81\\,\\mathsf{s}$, die Fallzeit.", "Ungefähr $98{,}1\\,\\mathsf{\\frac{m}{s^{2}}}$, das Zehnfache der Fallbeschleunigung.", "Ungefähr $9{,}81\\,\\mathsf{kg}$, die Masse."], hinweis: "Die Steigung ist Unterschied nach oben durch Unterschied nach rechts. Schau auf die Einheiten.", erklaerung: "Die Steigung ist $\\frac{\\Delta v}{\\Delta t}$. Die Einheit ist $\\mathsf{\\frac{m}{s}}$ durch $\\mathsf{s}$, also $\\mathsf{\\frac{m}{s^{2}}}$. Das ist die Beschleunigung." },
  { kontext: "Fläche", frage: "Im t-v-Diagramm des freien Falls liegt unter dem Graphen eine Dreiecksfläche. Was bedeutet sie?", richtig: "Die Fallhöhe, die der Körper in dieser Zeit zurückgelegt hat.", falsche: ["Die Fallbeschleunigung.", "Die Zeit des Falls.", "Die Masse des Körpers.", "Die Geschwindigkeit am Ende des Falls.", "Die Kraft, die auf den Körper wirkt."], hinweis: "Fläche unter dem t-v-Graphen: Wie heißt die Größe, die man aus Geschwindigkeit mal Zeit erhält?", erklaerung: "Fläche unter dem t-v-Graphen ist der Weg. Beim freien Fall ist das die Fallhöhe." },
];
function fallDiagramme(level: Level, rng: Rng): Gen {
  if (level === 1) return frage(FALL_DIAGRAMME, rng);
  if (level === 2) {
    const t1 = pick(rng, [1, 2, 3]), k = pick(rng, [2, 3, 4]);
    const s1 = 5 * t1 * t1, s2 = s1 * k * k;
    const x = pick(rng, [{ k: "Stein", w: "Ein Stein fällt", p: "er" }, { k: "Kugel", w: "Eine Stahlkugel fällt", p: "sie" }, { k: "Tennisball", w: "Ein Ball fällt", p: "er" }, { k: "Apfel", w: "Ein Apfel fällt", p: "er" }, { k: "Münze", w: "Eine Münze fällt", p: "sie" }, { k: "Schlüssel", w: "Ein Schlüsselbund fällt", p: "er" }]);
    return {
      intro: text(`${x.w} aus der Ruhe. Nach ${zg(t1, "s")} hat ${x.p} ${zg(s1, "m")} zurückgelegt (Rechnung mit $g = 10\\,\\mathsf{\\frac{m}{s^{2}}}$, ohne Luftwiderstand).`),
      steps: [
        schritt(`Um welchen Faktor ist die Zeit nach ${zg(t1 * k, "s")} größer als ${zg(t1, "s")}, und um welchen Faktor ist dann der Weg größer?`, [wahl(rng, `Die Zeit ist ${k}-mal so groß, der Weg ${k * k}-mal so groß.`, [
          { text: `Die Zeit ist ${k}-mal so groß, der Weg auch ${k}-mal so groß.`, grund: `Der Weg wächst mit dem Quadrat der Zeit. Bei ${k}-facher Zeit wird er ${k * k}-mal so groß.` },
          `Die Zeit ist ${k}-mal so groß, der Weg ${k + 1}-mal so groß.`, `Die Zeit ist ${k * k}-mal so groß, der Weg ${k}-mal so groß.`,
        ])], "Es gilt h = ½ · g · t². Was passiert mit t², wenn t mit dem Faktor k wächst?", `Der Weg ist proportional zu $t^{2}$. Bei ${k}-facher Zeit ist er ${k}² = ${k * k}-mal so groß.`),
        schritt(`Wie weit ist der Körper nach ${zg(t1 * k, "s")} gefallen?`, [{ t: "groesse", draw: { gap: "groesse", answer: s2, unit: "m", unitMode: "any", label: "$h =$", units: ["m", "m/s", "s", "m/s²"], fehler: [{ value: s1 * k, message: `Der Weg wächst nicht ${k}-mal, sondern mit dem Quadrat der Zeit.` }] } }], `Der Weg nach ${zg(t1, "s")} ist bekannt. Multipliziere ihn mit dem Faktor aus dem Schritt davor.`, `$${dez(s1)}\\,\\mathsf{m} \\cdot ${k * k} = ${dez(s2)}\\,\\mathsf{m}$`),
      ],
      context: x.k,
    };
  }
  const v0 = pick(rng, [8, 10, 12, 15, 16, 20, 24, 25, 30, 35, 40]);
  const g = 10;
  const x = pick(rng, [{ k: "Ball", w: "Ein Ball wird senkrecht nach oben geworfen", p: "er" }, { k: "Pfeil", w: "Ein Pfeil wird senkrecht nach oben geschossen", p: "er" }, { k: "Stein", w: "Ein Stein wird senkrecht nach oben geschleudert", p: "er" }, { k: "Rakete", w: "Eine Wasserrakete wird senkrecht nach oben gestartet", p: "sie" }, { k: "Hammer", w: "Ein Hammer wird senkrecht nach oben geworfen", p: "er" }, { k: "Schneeball", w: "Ein Schneeball wird senkrecht nach oben geworfen", p: "er" }]);
  const gen = rechne({
    kontext: x.k, aufgabe: `${x.w.replace("wird senkrecht", `wird mit ${zg(v0, "m/s")} senkrecht`)}. Rechne mit ${zg(g, "m/s²", "g")} und ohne Luftwiderstand. Nach welcher Zeit ist ${x.p} am höchsten Punkt (Umkehrpunkt)? Dort ist die Geschwindigkeit null.`,
    gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "m/s"), G("g", "Fallbeschleunigung", g, "m/s²")], gesucht: ["t", "Zeit bis zum Umkehrpunkt", "s", { units: ["s", "m", "m/s", "m/s²"] }],
    formel: F("v₀ = g · t", "g*t", ["v₀", "g", "t"], [{ gleichung: "v₀ = g : t", grund: "Die Geschwindigkeit nimmt jede Sekunde um g ab: v₀ = g · t, bis sie null ist." }, { gleichung: "v₀ = ½ · g · t²", grund: "Das ist die Formel für den Weg. Hier geht es um die Geschwindigkeit." }, "v₀ = g + t"], "v₀/g"),
    antwort: "Der Umkehrpunkt ist nach {wert} erreicht.",
  }, 3, rng);
  gen.steps = [...gen.steps, schritt("Die Achse zeigt nach oben. Welches Vorzeichen hat die Beschleunigung beim Steigen und beim Fallen?", [wahl(rng, "Immer negativ ($a = -g$), auch am Umkehrpunkt.", [
    { text: "Beim Steigen negativ, beim Fallen positiv.", grund: "Die Gewichtskraft zeigt immer nach unten. Deshalb zeigt auch die Beschleunigung immer nach unten, also bei der Achse nach oben stets negativ." },
    "Beim Steigen positiv, beim Fallen negativ.", { text: "Am Umkehrpunkt ist sie null.", grund: "Nur die Geschwindigkeit ist am Umkehrpunkt kurz null. Die Gewichtskraft wirkt weiter, die Beschleunigung bleibt $-g$." },
  ])], "Welche Richtung hat die Gewichtskraft, und wohin zeigt die Achse?", "Die Gewichtskraft zeigt immer nach unten. Bei einer Achse nach oben ist $a = -g$ während der ganzen Bewegung.")];
  return gen;
}
export const kinFallDiagramme: BlockDef = block("kin-fall-diagramme", fallDiagramme);

// ---------------------------------------------------------------------------

const KOERPER = [
  { n: "Erde", g: 9.81, auf: "der Erde" }, { n: "Mond", g: 1.62, auf: "dem Mond" }, { n: "Mars", g: 3.71, auf: "dem Mars" }, { n: "Jupiter", g: 24.8, auf: "Jupiter" },
  { n: "Venus", g: 8.87, auf: "der Venus" }, { n: "Pluto", g: 0.62, auf: "Pluto" }, { n: "Titan", g: 1.35, auf: "dem Saturnmond Titan" },
];
const ORTSFAKTOR_BEGR: Frage[] = [
  { kontext: "Fallzeit", frage: "Ein Astronaut lässt auf dem Mond einen Hammer fallen. Der Fall dauert länger als auf der Erde. Warum?", richtig: "Der Mond zieht schwächer an. Die Fallbeschleunigung ist kleiner, deshalb wird der Hammer langsamer schneller.", falsche: ["Auf dem Mond hat der Hammer weniger Masse, deshalb fällt er langsamer.", "Auf dem Mond wirkt Luftwiderstand und bremst den Hammer.", "Auf dem Mond fällt der Hammer nicht frei.", "Der Hammer wird auf dem Mond von der Erde gehalten."], hinweis: "Wovon hängt die Fallbeschleunigung ab?", erklaerung: "Der Mond hat weniger Masse und einen kleineren Radius als die Erde. Seine Fallbeschleunigung ist etwa ein Sechstel von der der Erde." },
  { kontext: "Federwaage", frage: "Auf dem Mond zeigt eine Federwaage für einen Stein weniger an als auf der Erde. Was hat sich geändert?", richtig: "Die Gewichtskraft, denn sie hängt vom Ortsfaktor ab. Die Masse des Steins bleibt gleich.", falsche: ["Die Masse des Steins, denn auf dem Mond ist weniger Stoff im Stein.", "Die Masse und die Gewichtskraft, beide hängen vom Ort ab.", "Nichts, die Federwaage ist nur falsch geeicht.", "Die Dichte des Steins, denn auf dem Mond ist er lockerer."], hinweis: "Die Federwaage misst eine Kraft. Welche?", erklaerung: "Die Federwaage zeigt die Gewichtskraft $F_G = m \\cdot g$. Auf dem Mond ist $g$ kleiner, $m$ bleibt gleich." },
  { kontext: "Äquator", frage: "Am Äquator ist die Fallbeschleunigung etwas kleiner als an den Polen. Welche Begründung stimmt?", richtig: "Am Äquator ist man weiter vom Erdmittelpunkt entfernt und bewegt sich wegen der Erddrehung auf einem großen Kreis. Ein Teil der Anziehung wird für die Kreisbewegung gebraucht.", falsche: ["Am Äquator ist die Luft wärmer und trägt den Körper.", "Am Äquator ist die Masse des Körpers kleiner.", "Am Äquator wirkt der Luftwiderstand stärker.", "Am Äquator ist die Gewichtskraft größer, weil man dort mehr Masse hat.", "Am Äquator zieht die Sonne stärker."], hinweis: "Denke an die Erdform und an die Drehung der Erde um ihre Achse.", erklaerung: "Die Erde ist am Äquator etwas dicker, und durch die Drehung bewegen sich die Körper auf einem großen Kreis. Beides verkleinert $g$." },
  { kontext: "Höhe", frage: "Auf einem hohen Berg ist die Fallbeschleunigung etwas kleiner als auf Meereshöhe. Warum?", richtig: "Der Abstand zum Erdmittelpunkt ist größer, die Anziehung nimmt mit dem Abstand ab.", falsche: ["Die Luft ist dünner und bremst weniger, deshalb fällt man langsamer.", "Die Masse der Körper wird kleiner.", "Berge schirmen die Schwerkraft ab.", "Auf dem Berg ist die Masse des Körpers kleiner.", "Auf dem Berg wirkt die Anziehung des Mondes stärker."], hinweis: "Die Anziehung der Erde hängt vom Abstand zu ihrem Mittelpunkt ab.", erklaerung: "Je weiter vom Erdmittelpunkt entfernt, desto kleiner die Anziehung und damit $g$." },
  { kontext: "Mond", frage: "Auf dem Mond ist $g$ nur etwa ein Sechstel so groß wie auf der Erde. Welche Aussage passt?", richtig: "Der Mond hat weniger Masse und ist kleiner als die Erde, deshalb zieht er Körper weniger stark an.", falsche: ["Auf dem Mond fehlt die Luft, deshalb ist $g$ kleiner.", "Auf dem Mond sind alle Körper leichter, weil ihre Masse kleiner ist.", "Der Mond dreht sich langsamer.", "Der Mond dreht sich schneller als die Erde.", "Auf dem Mond sind Körper leichter, weil dort Vakuum herrscht."], hinweis: "$g$ hängt von der Masse und der Größe des Himmelskörpers ab.", erklaerung: "Die Anziehung wird von Masse und Radius des Himmelskörpers bestimmt. Die Masse eines Körpers bleibt überall gleich, nur seine Gewichtskraft ändert sich." },
  { kontext: "Pol", frage: "Ein Körper hat die Masse 10 kg. Wie ändert sich seine Masse, wenn er zum Mond gebracht wird?", richtig: "Die Masse bleibt 10 kg, die Gewichtskraft wird kleiner.", falsche: ["Die Masse wird kleiner, die Gewichtskraft bleibt.", "Die Masse und die Gewichtskraft werden kleiner.", "Die Masse bleibt 10 kg und die Gewichtskraft bleibt auch gleich.", "Die Masse wird größer, weil der Mond weniger Anziehung hat.", "Die Masse verschwindet, weil auf dem Mond alles schwerelos ist."], hinweis: "Masse und Gewichtskraft sind verschiedene Größen.", erklaerung: "Die Masse beschreibt, wie viel Stoff der Körper enthält. Die Gewichtskraft ist $F_G = m \\cdot g$ und hängt vom Ort ab." },
];
function fallOrtsfaktor(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const sieger = rng() < 0.5;
    const ks = sample(rng, KOERPER, 4);
    const best = ks.reduce((a, b) => ((sieger ? b.g > a.g : b.g < a.g) ? b : a));
    const tab = tabelle(["Himmelskörper", "Fallbeschleunigung $g$ in $\\mathsf{\\frac{m}{s^{2}}}$"], ks.map((k) => [[k.n], [String(k.g).replace(".", ",")]]), true);
    return {
      intro: [{ t: "text", parts: ["Die Tabelle zeigt die Fallbeschleunigung auf vier Himmelskörpern."] }, tab],
      steps: [schritt(sieger ? "Auf welchem Himmelskörper fällt ein Stein am schnellsten?" : "Auf welchem Himmelskörper fällt ein Stein am langsamsten?", [wahl(rng, best.n, ks.filter((k) => k !== best).map((k) => k.n))], "Je größer die Fallbeschleunigung, desto schneller wird der Stein.", `${best.n} hat mit ${String(best.g).replace(".", ",")} m/s² ${sieger ? "den größten" : "den kleinsten"} Wert.`)],
      context: "Tabelle",
    };
  }
  if (level === 2) {
    const k = pick(rng, KOERPER.filter((b) => ["Mond", "Mars", "Pluto", "Titan", "Venus"].includes(b.n)));
    const h = pick(rng, [1, 1.5, 2, 5, 10]);
    const w = pick(rng, [{ k: "Astronaut", t: `Ein Astronaut lässt auf ${k.auf} einen Hammer aus ${zg(h, "m")} Höhe fallen.` }, { k: "Roboter", t: `Ein Landeroboter lässt auf ${k.auf} ein Messgerät aus ${zg(h, "m")} Höhe fallen.` }]);
    return rechne({
      kontext: w.k, aufgabe: `${w.t} Auf diesem Himmelskörper beträgt die Fallbeschleunigung ${zg(k.g, "m/s²", "g")}. Wie lange dauert der Fall? Vernachlässige eine Atmosphäre.`,
      gegeben: [G("h", "Fallhöhe", h, "m"), G("g", "Fallbeschleunigung", k.g, "m/s²")], gesucht: ["t", "Fallzeit", "s", { units: ["s", "m", "m/s", "m/s²"] }],
      formel: F("h = ½ · g · t²", "g*t^2/2", ["h", "g", "t"], [{ gleichung: "h = g · t²", grund: "Der Faktor ½ fehlt." }, { gleichung: "h = ½ · g · t", grund: "Die Zeit muss im Quadrat stehen." }, "h = g · t"], "sqrt(2*h/g)"),
      antwort: "Die Fallzeit beträgt {wert}.",
    }, 2, rng);
  }
  return frage(ORTSFAKTOR_BEGR, rng);
}
export const kinFallOrtsfaktor: BlockDef = block("kin-fall-ortsfaktor", fallOrtsfaktor, { 2: "wtr" });

// ---------------------------------------------------------------------------

function fallMessreihe(level: Level, rng: Rng): Gen {
  const gTrue = pick(rng, [4.7, 4.8, 4.9, 5, 5.1]);
  if (level === 1) {
    const t = pick(rng, [0.4, 0.5, 0.6, 0.7, 0.8, 1.0]);
    const h = rund(gTrue * t * t * (1 + pick(rng, [-0.02, -0.01, 0, 0.01, 0.02])), 2);
    const x = pick(rng, [{ k: "Stahlkugel", w: "Eine Stahlkugel fällt" }, { k: "Holzkugel", w: "Eine Holzkugel fällt" }, { k: "Glasmurmel", w: "Eine Glasmurmel fällt" }]);
    return rechne({
      kontext: x.k, aufgabe: `${x.w} aus der Ruhe. Eine Lichtschranke misst die Fallzeit ${zg(t, "s")} für die Fallhöhe ${zg(h, "m")}. Berechne daraus die Fallbeschleunigung.`,
      gegeben: [G("h", "Fallhöhe", h, "m"), G("t", "Fallzeit", t, "s")], gesucht: ["g", "Fallbeschleunigung", "m/s²", { units: ["m/s²", "m/s", "m", "s"], stellen: 3 }],
      formel: F("h = ½ · g · t²", "g*t^2/2", ["h", "g", "t"], [{ gleichung: "h = g · t²", grund: "Der Faktor ½ fehlt." }, { gleichung: "h = ½ · g · t", grund: "Die Zeit steht im Quadrat." }, "h = g : t²"], "2*h/t^2"),
      antwort: "Aus der Messung ergibt sich die Fallbeschleunigung {wert}.",
    }, 1, rng);
  }
  const x = pick(rng, [{ k: "Stahlkugel", t: "Eine Stahlkugel fällt aus verschiedenen Höhen. Für jede Höhe misst eine Lichtschranke die Fallzeit." }, { k: "Tischtennisball", t: "Ein schwerer Ball fällt aus verschiedenen Höhen. Eine Lichtschranke misst jede Fallzeit." }, { k: "Hörsaal", t: "In einem Fallturm fällt eine Kugel aus verschiedenen Höhen. Eine Lichtschranke misst jede Fallzeit." }]);
  const m = messreihe({
    aufgabe: `${x.t} Bestimme aus den Messwerten die Fallbeschleunigung.`, stufe: level === 2 ? 2 : 3, x: { symbol: "t", name: "Zeit", einheit: "s" }, y: { symbol: "h", name: "Höhe", einheit: "m" },
    xs: [0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4], modell: "quadratisch", params: [gTrue], steigung: { einheit: "m/s²", units: ["m/s²", "m/s", "m", "s²"] },
    ergebnis: { symbol: "g", name: "Fallbeschleunigung", einheit: "m/s²", aus: (steigung) => 2 * steigung, formel: "$g = 2 \\cdot m$" },
    deutung: { frage: "Was bedeutet die Steigung der Ausgleichsgeraden?", richtig: "Die Steigung ist die Hälfte der Fallbeschleunigung, denn es gilt $h = \\frac{1}{2} \\cdot g \\cdot t^{2}$.", falsch: ["Die Steigung ist die Geschwindigkeit der Kugel beim Aufprall.", "Die Steigung ist die Fallhöhe.", "Die Steigung ist die Fallzeit."] },
  }, rng);
  return aus(m, x.k);
}
export const kinFallMessreihe: BlockDef = block("kin-fall-messreihe", fallMessreihe, { 1: "wtr" });

// ===========================================================================

/** Kraftmesser ablesen wird in Kapitel 2 gebraucht (dyn-federkraft); hier nur der Verweis, damit der Import bleibt */
export const _skala = skalaAblesen;

export const kinBlocksA: BlockDef[] = [
  kinGroessenEinheiten, kinBezugssystem, kinStroboskop, kinVKonstant, kinTsDiagramm, kinTvFlaeche, kinDiagrammUmwandelnKonst, kinBegegnung, kinBezugssystemwechsel,
  kinMittlereMomentane, kinADefinition, kinTvSteigung, kinDiagrammUmwandeln, kinGleichmaessigFormeln, kinBremsweg, kinBeschleunigungAuswerten,
  kinFallIdealisierung, kinFallFormeln, kinFallDiagramme, kinFallOrtsfaktor, kinFallMessreihe,
];
void nl; void ({} as Content);
