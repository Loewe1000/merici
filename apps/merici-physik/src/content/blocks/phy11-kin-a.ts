// Physik Jahrgang 11, Kapitel 1 „Bewegungen“, Abschnitte 1.1 bis 1.4 (Katalog: catalog-physik11.ts, Plan: docs/physik/plan/KATALOG-JG11.md).
// Die Zahlen rechnen die Formate (ggfra, steigungFlaeche, messreihe, diagrammUmwandeln, bewegungsbild, einheitUmrechnen), nicht die Generatoren.
// Blöcke: kin-groessen-einheiten, kin-bezugssystem, kin-stroboskop, kin-v-konstant, kin-ts-diagramm, kin-tv-flaeche, kin-diagramm-umwandeln-konst,
// kin-begegnung, kin-bezugssystemwechsel, kin-mittlere-momentane, kin-a-definition, kin-tv-steigung, kin-diagramm-umwandeln,
// kin-gleichmaessig-formeln, kin-bremsweg, kin-beschleunigung-auswerten, kin-fall-idealisierung, kin-fall-formeln, kin-fall-diagramme,
// kin-fall-ortsfaktor, kin-fall-messreihe.
import { diagrammUmwandeln } from "../physik/diagrammUmwandeln";
import { bewegungsbild, type BewegungsbildArt } from "../physik/kernformate";
import { messreihe } from "../physik/messreihe";
import { skalaAblesen } from "../physik/skala";
import { steigungFlaeche, type SfGroesse } from "../physik/steigungFlaeche";
import { tabelle, zahlGap, zg } from "../physik/formatkit";
import type { BlockDef, Content, Level, Rng } from "../types";
import { multiChoice } from "./util-common";
import { aus, between, block, F, frage, G, pick, rechne, rund, sample, schritt, shuffled, text, wahl, type Frage, type Gen, type GgfraFalsch } from "./phy11-util";

const DEUTUNG_V = { richtig: "Die Steigung ist die Geschwindigkeit in diesem Abschnitt.", falsch: [
  { text: "Die Steigung ist die Beschleunigung in diesem Zeitabschnitt.", grund: "Die Beschleunigung wäre die Steigung im t-v-Diagramm. Hier steht der Weg über der Zeit." },
  { text: "Die Steigung ist der gesamte Weg.", grund: "Der Weg ist der Wert an der Hochachse, nicht die Steigung." },
  { text: "Die Steigung ist die Zeit des Abschnitts.", grund: "Die Zeit steht auf der waagerechten Achse. Die Steigung hat die Einheit m/s." },
] };
const nl = (...teile: string[]) => teile.join("\n");

// ===========================================================================
// 1.1 Bewegungen beschreiben

/** Stufe 1: Weg in km und Zeit in min, Ergebnis in km/h (Zeit min in h umrechnen); Stufe 2: Weg in km und Zeit in min, Ergebnis in m/s; Stufe 3: mittlere Geschwindigkeit aus Teilstrecken */
const V_FALSCH: GgfraFalsch = [
  { gleichung: "v = s · t", grund: "Die Geschwindigkeit ist der Weg durch die Zeit, nicht Weg mal Zeit." },
  { gleichung: "v = t : s", grund: "Zähler und Nenner sind vertauscht: Die Geschwindigkeit ist Weg durch Zeit." },
  { gleichung: "s = v : t", grund: "Gesucht ist die Geschwindigkeit, nicht der Weg. Außerdem ist der Weg Geschwindigkeit mal Zeit." },
];

/** Weg in km und Zeit in min; die Zeiten sind Viertelstunden, damit min in h glatt aufgeht */
interface KmMin { k: string; satz: (s: string, t: string) => string; v: number[]; t: number[] }
const KM_H: KmMin[] = [
  { k: "Zug", satz: (s, t) => `Ein Regionalzug legt ${s} in ${t} zurück.`, v: [60, 90, 120], t: [15, 30, 45, 60] },
  { k: "Radtour", satz: (s, t) => `Auf einer Radtour fährt eine Gruppe ${s} in ${t}.`, v: [12, 15, 18, 24], t: [15, 30, 45, 60] },
  { k: "Bus", satz: (s, t) => `Ein Stadtbus fährt ${s} in ${t}.`, v: [24, 30, 36, 45], t: [15, 30, 45, 60] },
  { k: "Fähre", satz: (s, t) => `Eine Fähre legt ${s} in ${t} zurück.`, v: [18, 24, 30, 36], t: [15, 30, 45, 60] },
  { k: "Auto", satz: (s, t) => `Ein Auto fährt auf der Landstraße ${s} in ${t}.`, v: [60, 72, 90, 100], t: [15, 30, 45, 60] },
  { k: "Straßenbahn", satz: (s, t) => `Eine Straßenbahn fährt ${s} in ${t}.`, v: [20, 25, 30], t: [15, 30, 45, 60] },
  { k: "Motorrad", satz: (s, t) => `Ein Motorrad fährt ${s} in ${t}.`, v: [50, 60, 80], t: [15, 30, 45, 60] },
  { k: "Reisebus", satz: (s, t) => `Ein Reisebus fährt ${s} in ${t}.`, v: [70, 80, 90], t: [15, 30, 45, 60] },
];
const M_S: KmMin[] = [
  { k: "Joggen", satz: (s, t) => `Eine Joggerin läuft ${s} in ${t}.`, v: [2.5, 3, 4, 5], t: [20, 30, 40, 50] },
  { k: "Radfahren", satz: (s, t) => `Ein Radfahrer fährt ${s} in ${t}.`, v: [4, 5, 6, 8], t: [10, 20, 25, 30] },
  { k: "Spaziergang", satz: (s, t) => `Eine Familie geht ${s} in ${t} spazieren.`, v: [1, 1.5, 2], t: [20, 30, 50, 60] },
  { k: "Inlineskates", satz: (s, t) => `Eine Inlineskaterin gleitet ${s} in ${t} über die Promenade.`, v: [4, 5, 6], t: [10, 20, 30] },
  { k: "Nordic Walking", satz: (s, t) => `Eine Gruppe macht ${s} in ${t} Nordic Walking.`, v: [1.5, 2, 2.5], t: [20, 30, 40, 50] },
  { k: "Ruderboot", satz: (s, t) => `Ein Ruderboot legt ${s} in ${t} zurück.`, v: [2, 3, 4], t: [10, 20, 30] },
  { k: "Skateboard", satz: (s, t) => `Ein Skateboard rollt ${s} in ${t}.`, v: [3, 4, 5], t: [10, 20, 30] },
  { k: "Wandern", satz: (s, t) => `Eine Wandergruppe geht ${s} in ${t}.`, v: [1, 1.5, 2], t: [20, 30, 40, 50] },
];
/** Teilstrecken: Geschwindigkeiten je Abschnitt aus dem Szenen-Datensatz, damit die Zahlen zur Situation passen */
interface Teilstrecke { k: string; a: [string, string, string, string]; v1: number[]; v2: number[] }
const TEIL: Teilstrecke[] = [
  { k: "Radtour", a: ["Zuerst", "fährst du", "Danach", "fährst du"], v1: [12, 15, 18, 24], v2: [12, 15, 18, 24] },
  { k: "Ausflug", a: ["Zuerst", "fährt die Klasse mit dem Bus", "Danach", "geht sie zu Fuß weiter"], v1: [30, 40, 50], v2: [4, 5] },
  { k: "Wanderung", a: ["Zuerst", "wandert eine Gruppe", "Danach", "fährt sie mit der Seilbahn"], v1: [3, 4, 5], v2: [20, 30, 40] },
];

function groessenEinheiten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // min in h umrechnen, dann v = s : t; Einsetzen und Ausrechnen in einem Schritt
    const x = pick(rng, KM_H);
    const v = pick(rng, x.v), t = pick(rng, x.t), s = (v * t) / 60;
    return rechne({
      kontext: x.k, aufgabe: `${x.satz(zg(s, "km"), zg(t, "min"))} Wie groß ist die mittlere Geschwindigkeit in $\\mathsf{\\frac{km}{h}}$?`,
      gegeben: [G("s", "Weg", s, "km"), G("t", "Zeit", t, "min")], gesucht: ["v", "Geschwindigkeit", "km/h", { units: ["km/h", "m/s", "km", "h"] }],
      formel: F("v = s : t", "s/t", ["v", "s", "t"], V_FALSCH), antwort: "Die mittlere Geschwindigkeit beträgt {wert}.",
      zusammen: true,
    }, 1, rng);
  }
  if (level === 2) {
    // Weg in m, Zeit in min: die Zeit in s umrechnen, Ergebnis in m/s
    const x = pick(rng, M_S);
    let v = 0, t = 0, s = 0;
    for (let i = 0; i < 300; i++) {
      t = pick(rng, x.t); v = pick(rng, x.v);
      s = rund(v * t * 60, 6);
      if (Number.isInteger(s) && s >= 100) break;
    }
    const ziel = "m/s";
    return rechne({
      kontext: x.k, aufgabe: `${x.satz(zg(s, "m"), zg(t, "min"))} Gib die mittlere Geschwindigkeit in $\\mathsf{\\frac{m}{s}}$ an.`,
      gegeben: [G("s", "Weg", s, "m"), G("t", "Zeit", t, "min")], gesucht: ["v", "Geschwindigkeit", ziel, { units: ["m/s", "km/h", "m", "min"] }],
      formel: F("v = s : t", "s/t", ["v", "s", "t"], V_FALSCH), antwort: "Die mittlere Geschwindigkeit beträgt {wert}.",
    }, 2, rng);
  }
  // Stufe 3: mittlere Geschwindigkeit aus zwei Teilstrecken (Weg je Abschnitt aus Geschwindigkeit und Zeit)
  const x = pick(rng, TEIL);
  const v1 = pick(rng, x.v1), v2 = pick(rng, x.v2);
  const t1 = pick(rng, [15, 30, 45]), t2 = pick(rng, [15, 30, 45]);
  const s1 = rund((v1 * t1) / 60, 6), s2 = rund((v2 * t2) / 60, 6);
  return rechne({
    kontext: x.k,
    aufgabe: `Die Strecke hat zwei Teilstrecken. ${x.a[0]} ${x.a[1]} ${zg(s1, "km")} in ${zg(t1, "min")}, ${x.a[2].toLowerCase()} ${x.a[3]} ${zg(s2, "km")} in ${zg(t2, "min")}. Wie groß ist die mittlere Geschwindigkeit der ganzen Strecke in ${"$\\mathsf{\\frac{km}{h}}$"}?`,
    gegeben: [G("s₁", "erster Weg", s1, "km"), G("t₁", "erste Zeit", t1, "min"), G("s₂", "zweiter Weg", s2, "km"), G("t₂", "zweite Zeit", t2, "min")],
    gesucht: ["v_m", "mittlere Geschwindigkeit", "km/h", { units: ["km/h", "m/s", "km", "h"] }],
    formel: F("v_m = (s₁ + s₂) : (t₁ + t₂)", "(s₁+s₂)/(t₁+t₂)", ["v_m", "s₁", "s₂", "t₁", "t₂"], [
      { gleichung: "v_m = s₁ : t₁ + s₂ : t₂", grund: "Die mittlere Geschwindigkeit ist nicht die Summe der Teilgeschwindigkeiten. Teile den ganzen Weg durch die ganze Zeit." },
      { gleichung: "v_m = (s₁ + s₂) : t₂", grund: "Teile durch die ganze Zeit, nicht nur durch die Zeit des zweiten Abschnitts." },
      { gleichung: "v_m = (s₁ · s₂) : (t₁ + t₂)", grund: "Der Weg ist die Summe der Teilstrecken, nicht ihr Produkt." },
    ], undefined, "Welcher Weg und welche Zeit gehören zur ganzen Strecke?"),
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
  const [a] = sample(rng, o.dinge, 2);
  if (level === 1) {
    // Aus Ort und Verschiebung den neuen Ort berechnen: das Vorzeichen der Verschiebung muss mit
    let x1 = between(rng, -20, 20) * 10;
    while (x1 === 0) x1 = between(rng, -20, 20) * 10;
    let dx = between(rng, 3, 15) * 10 * (rng() < 0.5 ? 1 : -1);
    // Ergebnis 0 würde im Antwortsatz zwei gleiche Optionen erzeugen (0 und 0 · 10)
    if (x1 + dx === 0) dx = -dx;
    const wer = pick(rng, ["Ein Wagen", "Ein Fahrrad", "Ein Bollerwagen", "Ein Roller"]);
    return rechne({
      kontext: o.k,
      aufgabe: `${o.rahmen} zeigt die x-Achse ${o.plus}. ${wer} steht am Ort ${zg(x1, "m", "x₁")} und fährt dann die Verschiebung ${zg(dx, "m", "Δx")}. An welchem Ort ist es danach?`,
      gegeben: [G("x₁", "Anfangsort", x1, "m"), G("Δx", "Verschiebung", dx, "m")],
      gesucht: ["x₂", "Endort", "m", { units: ["m", "km", "s"] }],
      formel: F("x₂ = x₁ + Δx", "x₁+Δx", ["x₂", "x₁", "Δx"], [
        { gleichung: "x₂ = x₁ − Δx", grund: "Eine Verschiebung in Pfeilrichtung zählt positiv. Sie wird zum Ort addiert, nicht abgezogen." },
        { gleichung: "x₂ = Δx − x₁", grund: "Der Anfangsort ist der Ausgangspunkt. Die Verschiebung kommt zu ihm dazu." },
      ], undefined, "Der neue Ort ist der alte Ort plus die Verschiebung. Das Vorzeichen der Verschiebung sagt die Richtung."),
      antwort: `${wer} hält am Ort {wert}.`,
    }, 1, rng);
  }
  if (level === 2) {
    let x1 = between(rng, -30, 30) * 10, x2 = between(rng, -30, 30) * 10;
    while (x1 === x2 || Math.abs(x1 - x2) < 100) { x1 = between(rng, -30, 30) * 10; x2 = between(rng, -30, 30) * 10; }
    const wer = pick(rng, ["Ein Wagen", "Ein Fahrrad", "Ein Bollerwagen", "Ein Roller"]);
    return rechne({
      kontext: o.k,
      aufgabe: `${o.rahmen} zeigt die x-Achse ${o.plus}. ${wer} startet am Ort ${zg(x1, "m", "x₁")} und hält am Ort ${zg(x2, "m", "x₂")}. Wie groß ist die Verschiebung?`,
      gegeben: [G("x₁", "Anfangsort", x1, "m"), G("x₂", "Endort", x2, "m")],
      gesucht: ["Δx", "Verschiebung", "m", { units: ["m", "km", "s", "m/s"] }],
      formel: F("Δx = x₂ − x₁", "x₂-x₁", ["Δx", "x₁", "x₂"], [
        { gleichung: "Δx = x₁ − x₂", grund: "Die Verschiebung ist Endort minus Anfangsort, nicht umgekehrt. Sonst stimmt das Vorzeichen nicht." },
        { gleichung: "Δx = (x₁ + x₂) : 2", grund: "Die Orte werden nicht addiert und halbiert. Die Verschiebung ist der Unterschied zwischen End- und Anfangsort." },
      ], undefined, "Von welchem Ort bis zu welchem Ort zeigt der Pfeil der Verschiebung?"),
      antwort: "Die Verschiebung beträgt {wert}.",
    }, 2, rng);
  }
  const x0 = between(rng, 2, 8) * 50 * (rng() < 0.5 ? 1 : -1);
  let xa = between(rng, -20, 20) * 10;
  while (xa === 0 || xa === x0) xa = between(rng, -20, 20) * 10;
  return rechne({
    kontext: o.k,
    aufgabe: `${o.rahmen} zeigt die x-Achse ${o.plus}, der Nullpunkt liegt zuerst ${o.nullBei}, und ${a!.nom} hat den Ort ${zg(xa, "m", "x_alt")}. Jetzt wird der Nullpunkt an den Ort ${zg(x0, "m", "x₀")} (im alten System) verlegt; die Richtung der Achse bleibt gleich. Welchen Ort hat ${a!.nom} im neuen System?`,
    gegeben: [G("x_alt", "Ort im alten System", xa, "m"), G("x₀", "neuer Nullpunkt (alt)", x0, "m")],
    gesucht: ["x_neu", "Ort im neuen System", "m", { units: ["m", "km", "s", "m/s"] }],
    formel: F("x_neu = x_alt − x₀", "x_alt-x₀", ["x_neu", "x_alt", "x₀"], [
      { gleichung: "x_neu = (x_alt + x₀)", grund: x0 > 0 ? "Der neue Nullpunkt liegt in Pfeilrichtung vor dem alten. Alle Orte werden dann kleiner, du musst x₀ abziehen." : "Der neue Nullpunkt liegt entgegen der Pfeilrichtung. Du rechnest trotzdem x_alt minus x₀, weil der neue Ort der Abstand zum neuen Nullpunkt ist." },
      { gleichung: "x_neu = x₀ − x_alt", grund: "Das Vorzeichen stimmt nicht: Der neue Ort ist der alte Ort minus der neue Nullpunkt." },
    ], undefined, "Wo liegt der neue Nullpunkt im alten System, und wie weit ist der Ort davon entfernt?"),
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
  // Bewegungsart zufällig, nicht an die Stufe gebunden; Verzögerung erst ab Stufe 2, weil dort die negative Beschleunigung dazukommt
  const art: BewegungsbildArt = level === 1 ? pick(rng, ["gleich", "beschleunigt"] as const) : pick(rng, ["gleich", "beschleunigt", "verzoegert"] as const);
  let abstaende: number[];
  if (art === "gleich") {
    const d = s.einheit === "m" ? pick(rng, [1, 1.5, 2, 2.5]) : pick(rng, [2, 3, 4, 5, 6, 8]);
    abstaende = Array.from({ length: n - 1 }, () => d);
  } else {
    const delta = s.einheit === "m" ? pick(rng, [0.5, 1]) : pick(rng, [1, 2]);
    if (art === "beschleunigt") {
      const d0 = pick(rng, [1, 2, 3]) * (s.einheit === "m" ? 0.5 : 1);
      abstaende = Array.from({ length: n - 1 }, (_, i) => rund(d0 + i * delta, 6));
    } else {
      // der letzte Abstand bleibt positiv: d0 ist größer als alle Schritte zusammen
      const d0 = rund(delta * (n - 1) + pick(rng, [1, 2]), 6);
      abstaende = Array.from({ length: n - 1 }, (_, i) => rund(d0 - i * delta, 6));
    }
  }
  const orte: number[] = [x0];
  for (const d of abstaende) orte.push(rund(orte[orte.length - 1]! + d, 6));
  const a = bewegungsbild({ stufe: level, art, aufgabe: `Ein Stroboskopfoto zeigt ${s.obj} in gleichen Zeitabständen. Du hast die Orte auf den Bildern abgelesen.`, dt, einheit: s.einheit, orte }, rng);
  return aus(a, s.k);
}
export const kinStroboskop: BlockDef = block("kin-stroboskop", stroboskop);

// ===========================================================================
// 1.2 Gleichförmige geradlinige Bewegung

const SV_FALSCH: GgfraFalsch = [
  { gleichung: "s = v : t", grund: "Der Weg ist Geschwindigkeit mal Zeit, nicht Geschwindigkeit durch Zeit." },
  { gleichung: "s = t : v", grund: "Du musst Geschwindigkeit und Zeit multiplizieren, nicht dividieren." },
  { gleichung: "v = s · t", grund: "Gesucht ist der Weg, nicht die Geschwindigkeit. Und die Geschwindigkeit ist Weg durch Zeit." },
];
const T_FALSCH: GgfraFalsch = [
  { gleichung: "t = v : s", grund: "Zähler und Nenner sind vertauscht: Die Zeit ist der Weg durch die Geschwindigkeit." },
  { gleichung: "t = s · v", grund: "Die Zeit ist der Weg durch die Geschwindigkeit, nicht Weg mal Geschwindigkeit." },
  { gleichung: "t = s : (2 · v)", grund: "Bei gleichförmiger Bewegung ist die Geschwindigkeit konstant. Die Zeit ist der Weg durch die Geschwindigkeit, nicht durch die doppelte Geschwindigkeit." },
];
interface Fahrt { k: string; wer: string; verb: string; pron: string; v: number[]; e: string; t: number[]; te: string; se: string; braucht: string }
const V_KONST_1: Fahrt[] = [
  { k: "Auto", wer: "Ein Auto", verb: "fährt", pron: "es", v: [40, 50, 60, 80, 100], e: "km/h", t: [2, 3, 4, 5], te: "h", se: "km", braucht: "Die Fahrt dauert {wert}." },
  { k: "Radfahrer", wer: "Ein Radfahrer", verb: "fährt", pron: "er", v: [15, 20, 24, 30], e: "km/h", t: [2, 3, 4], te: "h", se: "km", braucht: "Der Radfahrer braucht {wert}." },
  { k: "Flugzeug", wer: "Ein Flugzeug", verb: "fliegt", pron: "es", v: [600, 720, 800, 900], e: "km/h", t: [2, 3, 4], te: "h", se: "km", braucht: "Der Flug dauert {wert}." },
  { k: "Läuferin", wer: "Eine Läuferin", verb: "läuft", pron: "sie", v: [3, 4, 5], e: "m/s", t: [10, 20, 30, 60], te: "s", se: "m", braucht: "Die Läuferin braucht {wert}." },
  { k: "Güterzug", wer: "Ein Güterzug", verb: "fährt", pron: "er", v: [10, 15, 20, 25], e: "m/s", t: [10, 20, 40, 60], te: "s", se: "m", braucht: "Der Güterzug braucht {wert}." },
  { k: "Boot", wer: "Ein Motorboot", verb: "fährt", pron: "es", v: [5, 8, 10], e: "m/s", t: [10, 20, 30, 60], te: "s", se: "m", braucht: "Die Fahrt dauert {wert}." },
];
/** Stufe 2: Weg oder Zeit, mit einer Zeiteinheit, die umgerechnet werden muss */
interface Misch { k: string; wer: string; verb: string; pron: string; v: number[]; braucht: string }
const MIX_S: Misch[] = [
  { k: "Reisebus", wer: "Ein Reisebus", verb: "fährt", pron: "er", v: [80, 90, 100], braucht: "Die Fahrt dauert {wert}." },
  { k: "Auto", wer: "Ein Auto", verb: "fährt", pron: "es", v: [60, 80, 100, 120], braucht: "Die Fahrt dauert {wert}." },
  { k: "Intercity", wer: "Ein Intercity", verb: "fährt", pron: "er", v: [100, 120, 150], braucht: "Die Fahrt dauert {wert}." },
  { k: "Radfahrer", wer: "Ein Radfahrer", verb: "fährt", pron: "er", v: [15, 18, 20, 24], braucht: "Der Radfahrer braucht {wert}." },
  { k: "Güterzug", wer: "Ein Güterzug", verb: "fährt", pron: "er", v: [70, 80, 90], braucht: "Der Güterzug braucht {wert}." },
  { k: "Straßenbahn", wer: "Eine Straßenbahn", verb: "fährt", pron: "sie", v: [20, 25, 30], braucht: "Die Straßenbahn braucht {wert}." },
  { k: "Motorrad", wer: "Ein Motorrad", verb: "fährt", pron: "es", v: [60, 70, 80], braucht: "Das Motorrad braucht {wert}." },
  { k: "Fähre", wer: "Eine Fähre", verb: "fährt", pron: "sie", v: [18, 24, 30], braucht: "Die Fähre braucht {wert}." },
];
/** Stufe 3: zwei Abschnitte */
interface Zweiteilig { k: string; satz: (s1: string, v1: string, s2: string, v2: string) => string; v: number[]; s: number[]; antwort: string }
const ZWEI: Zweiteilig[] = [
  { k: "Autofahrt", satz: (s1, v1, s2, v2) => `Eine Autofahrt führt zuerst ${s1} über die Landstraße mit ${v1} und dann ${s2} über die Autobahn mit ${v2}.`, v: [60, 80, 90, 100, 120], s: [15, 20, 30, 45, 60, 80, 100], antwort: "Die Autofahrt dauert insgesamt {wert}." },
  { k: "Radtour", satz: (s1, v1, s2, v2) => `Eine Radtour besteht aus einem Abschnitt von ${s1} mit ${v1} und einem Abschnitt von ${s2} mit ${v2}.`, v: [12, 15, 18, 20, 24, 30], s: [3, 4, 5, 6, 9, 10, 12, 15], antwort: "Die Radtour dauert insgesamt {wert}." },
  { k: "Bahnfahrt", satz: (s1, v1, s2, v2) => `Ein Zug fährt zuerst ${s1} mit ${v1} und wegen einer Baustelle danach ${s2} mit ${v2}.`, v: [40, 60, 80, 120], s: [20, 30, 40, 60, 80, 120], antwort: "Die Bahnfahrt dauert insgesamt {wert}." },
  { k: "Wanderung", satz: (s1, v1, s2, v2) => `Eine Wandergruppe geht zuerst ${s1} bergauf mit ${v1} und dann ${s2} bergab mit ${v2}.`, v: [2, 3, 4, 5, 6], s: [3, 4, 5, 6, 8, 9, 10], antwort: "Die Wanderung dauert insgesamt {wert}." },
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
      formel: F("t = s : v", "s/v", ["t", "s", "v"], T_FALSCH), antwort: x.braucht,
    }, 1, rng);
  }
  if (level === 2) {
    // Weg oder Zeit aus der gleichförmigen Bewegung, mit einer Zeiteinheit, die erst umgerechnet werden muss
    const x = pick(rng, MIX_S);
    const v = pick(rng, x.v);
    if (rng() < 0.5) {
      // Zeit in min, Weg in km: min in h umrechnen
      let t = pick(rng, [10, 15, 20, 30]);
      for (let i = 0; i < 100; i++) {
        const kandidat = pick(rng, [10, 15, 20, 30, 45, 60]);
        if (Number.isInteger(rund((v * kandidat) / 60, 8))) { t = kandidat; break; }
      }
      return rechne({
        kontext: x.k, aufgabe: `${x.wer} ${x.verb} ${zg(t, "min")} lang mit der konstanten Geschwindigkeit ${zg(v, "km/h")}. Welchen Weg legt ${x.pron} dabei zurück?`,
        gegeben: [G("v", "Geschwindigkeit", v, "km/h"), G("t", "Zeit", t, "min")], gesucht: ["s", "Weg", "km", { units: ["km", "m", "h", "min"] }],
        formel: F("s = v · t", "v*t", ["s", "v", "t"], SV_FALSCH), antwort: "Der Weg beträgt {wert}.",
      }, 2, rng);
    }
    // Weg in km, Zeit in min: h in min umrechnen
    let s = pick(rng, [10, 15, 20, 30, 40, 60]);
    for (let i = 0; i < 100; i++) {
      const kandidat = pick(rng, [10, 15, 20, 30, 40, 60, 80]);
      if (Number.isInteger(rund((60 * kandidat) / v, 8))) { s = kandidat; break; }
    }
    return rechne({
      kontext: x.k, aufgabe: `${x.wer} ${x.verb} mit der konstanten Geschwindigkeit ${zg(v, "km/h")} und soll ${zg(s, "km")} zurücklegen. Gib die Zeit in Minuten an. Wie lange braucht ${x.pron}?`,
      gegeben: [G("s", "Weg", s, "km"), G("v", "Geschwindigkeit", v, "km/h")], gesucht: ["t", "Zeit", "min", { units: ["min", "h", "km", "km/h"] }],
      formel: F("t = s : v", "s/v", ["t", "s", "v"], T_FALSCH), antwort: x.braucht,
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
    kontext: x.k, aufgabe: `${x.satz(zg(s1, "km"), zg(v1, "km/h"), zg(s2, "km"), zg(v2, "km/h"))} Gib die Zeit in Minuten an. Wie lange dauert das insgesamt?`,
    gegeben: [G("s₁", "erster Weg", s1, "km"), G("v₁", "erste Geschwindigkeit", v1, "km/h"), G("s₂", "zweiter Weg", s2, "km"), G("v₂", "zweite Geschwindigkeit", v2, "km/h")],
    gesucht: ["t", "Gesamtzeit", "min", { units: ["min", "h", "km", "km/h"] }],
    formel: F("t = s₁ : v₁ + s₂ : v₂", "s₁/v₁+s₂/v₂", ["t", "s₁", "s₂", "v₁", "v₂"], [
      { gleichung: "t = (s₁ + s₂) : (v₁ + v₂)", grund: "Die beiden Abschnitte haben verschiedene Geschwindigkeiten. Berechne erst die Zeit jedes Abschnitts und addiere dann." },
      { gleichung: "t = (s₁ + s₂) : v₁", grund: "Im zweiten Abschnitt ist die Geschwindigkeit eine andere. Rechne jeden Abschnitt für sich." },
      { gleichung: "t = s₁ · v₁ + s₂ · v₂", grund: "Weg mal Geschwindigkeit ergibt keine Zeit. Teile den Weg jedes Abschnitts durch seine Geschwindigkeit." },
    ], undefined, "Wie lange dauert jeder Abschnitt, und wie kommst du auf die Gesamtzeit?"),
    antwort: x.antwort,
  }, 3, rng);
}
export const kinVKonstant: BlockDef = block("kin-v-konstant", vKonstant);

// ---------------------------------------------------------------------------

const TS_SZENEN: { k: string; text: string; x: SfGroesse; y: SfGroesse; v: string }[] = [
  { k: "Läuferin", text: "Das Diagramm zeigt den Weg einer Läuferin auf der Aschenbahn.", x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 2 }, y: { symbol: "s", name: "Weg", einheit: "m", schritt: 10 }, v: "m/s" },
  { k: "Radfahrer", text: "Das Diagramm zeigt den Weg eines Radfahrers.", x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 5 }, y: { symbol: "s", name: "Weg", einheit: "m", schritt: 20 }, v: "m/s" },
  { k: "Wanderer", text: "Das Diagramm zeigt den Weg einer Wandergruppe.", x: { symbol: "t", name: "Zeit", einheit: "h", schritt: 0.5 }, y: { symbol: "s", name: "Weg", einheit: "km", schritt: 2 }, v: "km/h" },
  { k: "Auto", text: "Das Diagramm zeigt den Weg eines Autos auf der Landstraße.", x: { symbol: "t", name: "Zeit", einheit: "h", schritt: 0.25 }, y: { symbol: "s", name: "Weg", einheit: "km", schritt: 10 }, v: "km/h" },
  { k: "Zug", text: "Das Diagramm zeigt den Weg eines Zuges.", x: { symbol: "t", name: "Zeit", einheit: "h", schritt: 0.25 }, y: { symbol: "s", name: "Weg", einheit: "km", schritt: 10 }, v: "km/h" },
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

const TV_SZENEN: { k: string; wer: string; gen: string; text: string[]; x: SfGroesse; y: SfGroesse; s: string }[] = [
  { k: "Radfahrer", wer: "der Radfahrer", gen: "des Radfahrers", text: ["Das Diagramm zeigt die Geschwindigkeit eines Radfahrers während einer Fahrt.", "Das Diagramm zeigt die Geschwindigkeit eines Radfahrers beim Anfahren und beim gleichmäßigen Fahren.", "Das Diagramm zeigt eine Radfahrt: anfahren, gleichmäßig fahren und bremsen."], x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 2 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: 1 }, s: "m" },
  { k: "Zug", wer: "der Zug", gen: "des Zuges", text: ["Das Diagramm zeigt die Geschwindigkeit eines Zuges während einer Fahrt.", "Das Diagramm zeigt die Geschwindigkeit eines Zuges beim Anfahren und beim gleichmäßigen Fahren.", "Das Diagramm zeigt eine Zugfahrt: anfahren, gleichmäßig fahren und bremsen."], x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 10 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: 5 }, s: "m" },
  { k: "Aufzug", wer: "der Aufzug", gen: "des Aufzugs", text: ["Das Diagramm zeigt die Geschwindigkeit eines Aufzugs während einer Fahrt.", "Das Diagramm zeigt die Geschwindigkeit eines Aufzugs beim Anfahren und beim gleichmäßigen Fahren.", "Das Diagramm zeigt eine Aufzugfahrt: anfahren, gleichmäßig fahren und bremsen."], x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 1 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: 0.5 }, s: "m" },
  { k: "Auto", wer: "das Auto", gen: "des Autos", text: ["Das Diagramm zeigt die Geschwindigkeit eines Autos auf der Autobahn während einer Fahrt.", "Das Diagramm zeigt die Geschwindigkeit eines Autos beim Beschleunigen auf der Autobahn und danach.", "Das Diagramm zeigt eine Autofahrt: beschleunigen, gleichmäßig fahren und bremsen."], x: { symbol: "t", name: "Zeit", einheit: "h", schritt: 0.25 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "km/h", schritt: 20 }, s: "km" },
  { k: "Schlitten", wer: "der Schlitten", gen: "des Schlittens", text: ["Das Diagramm zeigt die Geschwindigkeit eines Schlittens während einer Fahrt.", "Das Diagramm zeigt die Geschwindigkeit eines Schlittens am Hang und danach.", "Das Diagramm zeigt eine Schlittenfahrt: Abfahrt, Auslauf und Bremsen."], x: { symbol: "t", name: "Zeit", einheit: "s", schritt: 1 }, y: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s", schritt: 2 }, s: "m" },
];
const WEG_DEUTUNG = (wer: string, gen: string) => ({
  richtig: `Die Fläche ist der Weg, den ${wer} zurücklegt.`,
  falsch: [
    { text: `Die Fläche ist die Beschleunigung ${gen}.`, grund: "Die Beschleunigung ist die Steigung des Graphen, nicht die Fläche darunter." },
    { text: "Die Fläche ist die Zeit der Fahrt.", grund: "Die Zeit steht auf der waagerechten Achse. Die Fläche hat die Einheit Weg." },
    { text: "Die Fläche ist die größte Geschwindigkeit der ganzen Fahrt.", grund: "Die größte Geschwindigkeit liest du an der höchsten Stelle ab, nicht an der Fläche." },
  ],
});
function tvFlaeche(level: Level, rng: Rng): Gen {
  const z = pick(rng, TV_SZENEN);
  const a = steigungFlaeche({
    aufgabe: z.text[level - 1]!, stufe: level, art: "flaeche", x: z.x, y: z.y,
    ergebnis: { symbol: "s", name: "Weg", einheit: z.s, units: [z.s, z.y.einheit, z.x.einheit] }, deutung: WEG_DEUTUNG(z.wer, z.gen),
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
  { gleichung: "t = s · (v₁ + v₂)", grund: "Abstand mal Geschwindigkeit ergibt keine Zeit. Teile den Abstand durch die Summe der Geschwindigkeiten." },
];
interface Treffen { k: string; text: (s: string, a: string, b: string) => string; v: [number, number][]; t: number[]; se: string }
const TREFFEN: Treffen[] = [
  { k: "Schulhof", text: (s, a, b) => `Zwei Kinder laufen gleichzeitig auf einem geraden Weg aufeinander zu. Am Anfang sind sie ${s} voneinander entfernt und laufen mit ${a} und ${b}. Nach welcher Zeit treffen sie sich?`, v: [[2, 3], [3, 4], [2, 4], [3, 4], [2, 3], [4, 4], [1, 3]], t: [10, 20, 30, 40, 50], se: "m" },
  { k: "Radweg", text: (s, a, b) => `Zwei Radfahrer starten gleichzeitig an den Enden eines ${s} langen Radwegs und fahren aufeinander zu. Sie fahren mit ${a} und ${b}. Nach welcher Zeit begegnen sie sich?`, v: [[4, 6], [5, 5], [3, 7], [4, 8], [5, 7], [6, 6]], t: [20, 30, 50, 60, 80], se: "m" },
  { k: "Zug", text: (s, a, b) => `Zwei Züge fahren auf getrennten Gleisen aufeinander zu. Zu Beginn sind sie ${s} voneinander entfernt und fahren mit ${a} und ${b}. Nach welcher Zeit begegnen sie sich?`, v: [[20, 30], [25, 25], [15, 35], [20, 40], [30, 30]], t: [20, 30, 40, 60, 90], se: "m" },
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
        { gleichung: "t = v₂ · (Δt : (v₂ + v₁))", grund: "Sie fahren in dieselbe Richtung. Der Unterschied der Geschwindigkeiten zählt, nicht die Summe." },
        { gleichung: "t = Δt : (v₂ − v₁)", grund: "Die Zeit hängt auch davon ab, wie schnell der Vorausfahrende ist. Rechne mit dem Weg, den er in Δt schon geschafft hat." },
      ], undefined, "Beide legen bis zum Treffen denselben Weg zurück. Wie setzt du ihn aus Geschwindigkeit und Zeit zusammen?"),
      antwort: "Der Verfolger holt den Vorausfahrenden nach {wert} ein.",
    }, 2, rng);
  }
  // Stufe 3: Überholen mit Sicherheitsabstand; die Geschwindigkeit des überholten Fahrzeugs passt zu seiner Art
  const x = pick(rng, [
    { k: "Lkw", n: "Lkw", g: "Lkw", v: [80, 85, 90], l: [12, 15, 16, 18] },
    { k: "Traktor", n: "Traktor", g: "Traktors", v: [20, 25, 30], l: [4, 5, 6] },
    { k: "Reisebus", n: "Reisebus", g: "Reisebusses", v: [80, 90, 100], l: [12, 15] },
    { k: "Bagger", n: "Bagger", g: "Baggers", v: [15, 20, 25], l: [6, 8, 10] },
  ]);
  let vr = 0, l = 0, a1 = 0, a2 = 0, vL = 0;
  for (let i = 0; i < 500; i++) {
    vr = pick(rng, [5, 10]); l = pick(rng, x.l); a1 = pick(rng, [20, 25, 30, 40, 50]); a2 = pick(rng, [20, 25, 30, 40, 50]);
    vL = pick(rng, x.v);
    if ((l + a1 + a2) % vr === 0 && vr * 3.6 + vL <= 130) break;
  }
  const vP = vL + vr * 3.6;
  return rechne({
    kontext: x.k,
    aufgabe: `Auf einer Landstraße überholt ein Auto mit ${zg(vP, "km/h")} einen ${zg(l, "m")} langen ${x.n}, der mit ${zg(vL, "km/h")} fährt. Zu Beginn fährt das Auto ${zg(a1, "m")} hinter ihm und schert ${zg(a2, "m")} vor ihm wieder ein. Wie lange dauert der Überholvorgang?`,
    gegeben: [G("a₁", `Abstand hinter dem ${x.n}`, a1, "m"), G("l", `Länge des ${x.g}`, l, "m"), G("a₂", `Abstand vor dem ${x.n}`, a2, "m"), G("v₁", "Geschwindigkeit des Autos", vP, "km/h"), G("v₂", `Geschwindigkeit des ${x.g}`, vL, "km/h")],
    gesucht: ["t", "Dauer des Überholens", "s", { units: ["s", "m", "km/h", "m/s"] }],
    formel: F("t = (a₁ + l + a₂) : (v₁ − v₂)", "(a₁+l+a₂)/(v₁-v₂)", ["t", "a₁", "l", "a₂", "v₁", "v₂"], [
      { gleichung: "t = (a₁ + l + a₂) : (v₁ + v₂)", grund: "Beide fahren in dieselbe Richtung. Das Auto nähert sich nur mit dem Unterschied der Geschwindigkeiten." },
      { gleichung: "t = l : (v₁ − v₂)", grund: "Das Auto muss nicht nur die Länge schaffen, sondern auch die beiden Sicherheitsabstände." },
      { gleichung: "t = (a₁ + a₂) : (v₁ − v₂)", grund: "Die Länge des überholten Fahrzeugs muss mit dazu. Das Auto fährt an ihr vorbei." },
    ], undefined, "Mit welcher Geschwindigkeit nähert sich das Auto dem anderen, und welche Strecke muss es dabei aufholen?"),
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
      formel: F("v = v₁ + v₂", "v₁+v₂", ["v", "v₁", "v₂"], [{ gleichung: "v = v₁ − v₂", grund: "Beide Bewegungen zeigen in dieselbe Richtung. Dann addieren sich die Geschwindigkeiten." }, { gleichung: "v = v₁ · v₂", grund: "Geschwindigkeiten werden nicht multipliziert. Bei gleicher Richtung addieren sie sich." }, { gleichung: "v = v₂ : v₁", grund: "Ein Verhältnis zweier Geschwindigkeiten ergibt keine Geschwindigkeit. Addiere die beiden." }]),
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
      formel: F("v = v₁ − v₂", "v₁-v₂", ["v", "v₁", "v₂"], [{ gleichung: "v = v₁ + v₂", grund: "Die Bewegungen zeigen in entgegengesetzte Richtungen. Dann musst du subtrahieren." }, { gleichung: "v = v₂ − v₁", grund: "Ziehe die kleinere von der größeren Geschwindigkeit ab: Die Eigengeschwindigkeit ist größer als die Strömung." }, { gleichung: "v = v₁ : v₂", grund: "Ein Verhältnis zweier Geschwindigkeiten ergibt keine Geschwindigkeit. Subtrahiere die Strömung." }]),
      antwort: "Gegenüber dem Boden beträgt die Geschwindigkeit {wert}.",
    }, 2, rng);
  }
  // Stufe 3: relative Geschwindigkeit aus Sicht eines bewegten Beobachters, Ergebnis in m/s
  // Drei Fälle: entgegen (Summe), überholt (Differenz, positiv) und überholt mit Vorzeichen (Differenz, negativ)
  const x = pick(rng, [
    { k: "Zug", nom: "der rote Zug", akk: "den roten Zug", dat: "dem roten Zug", rel: "der", gen: "des roten Zuges", kurz: "roten Zug", nomB: "der blaue Zug", genB: "des blauen Zuges" },
    { k: "Auto", nom: "das rote Auto", akk: "das rote Auto", dat: "dem roten Auto", rel: "das", gen: "des roten Autos", kurz: "roten Auto", nomB: "das blaue Auto", genB: "des blauen Autos" },
    { k: "Schiff", nom: "der Frachter", akk: "den Frachter", dat: "dem Frachter", rel: "der", gen: "des Frachters", kurz: "Frachter", nomB: "die Fähre", genB: "der Fähre" },
  ]);
  const fall = pick(rng, ["entgegen", "ueberholt", "ueberholt-negativ"] as const);
  // alle Geschwindigkeiten Vielfache von 18 km/h: die Umrechnung in m/s geht glatt auf
  const v1 = pick(rng, [54, 72, 90, 108, 126]);
  const v2 = fall === "entgegen"
    ? pick(rng, [54, 72, 90, 108])
    : fall === "ueberholt" ? v1 - pick(rng, [18, 36, 54]) : v1 + pick(rng, [18, 36, 54]);
  const aufgabe = fall === "entgegen"
    ? `${cap(x.nom)} fährt mit ${zg(v1, "km/h")}, ${x.nomB} kommt ihm mit ${zg(v2, "km/h")} entgegen. Gib das Ergebnis in m/s an. Wie schnell fährt ${x.nom} aus Sicht ${x.genB}?`
    : fall === "ueberholt"
      ? `${cap(x.nomB)} fährt mit ${zg(v2, "km/h")} und wird von ${x.dat} mit ${zg(v1, "km/h")} überholt. Gib das Ergebnis in m/s an. Wie schnell fährt ${x.nom} aus Sicht ${x.genB}?`
      : `${cap(x.nomB)} fährt mit ${zg(v2, "km/h")} und überholt ${x.akk}, ${x.rel} mit ${zg(v1, "km/h")} fährt. Gib das Ergebnis in m/s an; positive Werte zeigen in Fahrtrichtung ${x.gen}. Wie schnell fährt ${x.nom} aus Sicht ${x.genB}?`;
  const falsch = fall === "entgegen"
    ? [
        { gleichung: "v_rel = v₁ − v₂", grund: "Sie fahren aufeinander zu. Aus Sicht des anderen addieren sich die Geschwindigkeiten." },
        { gleichung: "v_rel = v₂ − v₁", grund: "Das ist die Geschwindigkeit des anderen aus deiner Sicht mit vertauschtem Vorzeichen. Gefragt ist die Geschwindigkeit des ersten Fahrzeugs." },
        { gleichung: "v_rel = v₁ · v₂", grund: "Geschwindigkeiten werden nicht multipliziert. Bei Bewegungen aufeinander zu zählen die Beträge zusammen." },
      ]
    : [
        { gleichung: "v_rel = v₁ + v₂", grund: "Sie fahren in dieselbe Richtung. Aus Sicht des anderen bleibt nur der Unterschied der Geschwindigkeiten." },
        { gleichung: "v_rel = v₂ − v₁", grund: "Das ist die Geschwindigkeit des anderen aus deiner Sicht. Gefragt ist die Geschwindigkeit des ersten Fahrzeugs, mit dem richtigen Vorzeichen." },
        { gleichung: "v_rel = v₁ · v₂", grund: "Geschwindigkeiten werden nicht multipliziert. Bei gleicher Richtung zählt die Differenz." },
      ];
  return rechne({
    kontext: x.k,
    aufgabe,
    gegeben: [G("v₁", `Geschwindigkeit ${x.gen}`, v1, "km/h"), G("v₂", `Geschwindigkeit ${x.genB}`, v2, "km/h")],
    gesucht: ["v_rel", "Relativgeschwindigkeit", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
    formel: fall === "entgegen"
      ? F("v_rel = v₁ + v₂", "v₁+v₂", ["v_rel", "v₁", "v₂"], falsch)
      : F("v_rel = v₁ − v₂", "v₁-v₂", ["v_rel", "v₁", "v₂"], falsch),
    antwort: "Aus Sicht des anderen beträgt die Relativgeschwindigkeit {wert}.",
  }, 3, rng);
}
export const kinBezugssystemwechsel: BlockDef = block("kin-bezugssystemwechsel", bezugssystemwechsel);

// ===========================================================================
// 1.3 Geradlinige Bewegung bei sich ändernder Geschwindigkeit

const MM_SZENEN = [{ k: "Gleiter", w: "Ein Gleiter auf der Luftkissenbahn" }, { k: "Rennwagen", w: "Ein Spielzeug-Rennwagen" }, { k: "Kugel", w: "Eine Kugel auf einer schiefen Bahn" }, { k: "Schlitten", w: "Ein Schlitten am Hang" }];
const dez = (x: number) => String(rund(x, 6)).replace(".", "{,}");
function mittlereMomentane(level: Level, rng: Rng): Gen {
  const wo = pick(rng, MM_SZENEN);
  if (level === 3) {
    // t-s-Diagramm mit Sekante und Tangente: mittlere Geschwindigkeit, momentane Geschwindigkeit, Bedeutung der Steigung
    const a = 2;
    const t0 = pick(rng, [1, 2, 3, 4]);
    const h = pick(rng, [1, 2, 3, 4]);
    const t1 = t0, t2 = t0 + h;
    const sFn = (t: number) => (a / 2) * t * t;
    const s1 = sFn(t1), s2 = sFn(t2), s0 = sFn(t0);
    const v0 = a * t0;
    const vm = (s2 - s1) / (t2 - t1);
    const achsen = { xMax: t2 + 2, yMax: Math.ceil((s2 + 4) / 2) * 2, xStep: 1, yStep: 2, xLabel: "Zeit in s", yLabel: "Ort in m" };
    const punkte = [{ at: [t1, s1] as [number, number], label: "P₁", place: "sw" as const }, { at: [t2, s2] as [number, number], label: "P₂", place: "nw" as const }];
    const sekante = { points: [[t1, s1], [t2, s2]] as [number, number][], dashed: true, dots: true };
    const tangente = { points: [[t0, s0], [t0 + 2, s0 + 2 * v0]] as [number, number][], dots: true };
    return {
      intro: text(`${wo.w} bewegt sich geradlinig. Das Diagramm zeigt seinen Ort in Abhängigkeit von der Zeit.`),
      steps: [
        schritt(`Bestimme die Steigung der Sekante durch P₁ und P₂. Sie ist die mittlere Geschwindigkeit zwischen den beiden Zeitpunkten.`, [
          { t: "coord", ...achsen, points: punkte, graphs: [{ fn: "x^2", label: "s(t)" }], lines: [sekante] },
          { t: "groesse", draw: { gap: "groesse", answer: vm, unit: "m/s", unitMode: "any", label: "$\\bar{v} =$", units: ["m/s", "m/s²", "m", "s"] } },
        ], "Die Steigung ist der Unterschied der Orte durch den Unterschied der Zeiten.", `$\\bar{v} = \\frac{${s2}\\,\\mathsf{m} - ${s1}\\,\\mathsf{m}}{${t2}\\,\\mathsf{s} - ${t1}\\,\\mathsf{s}} = ${dez(vm)}\\,\\mathsf{\\frac{m}{s}}$`),
        schritt(`Die Tangente in P₁ berührt den Graphen nur in diesem Punkt. Bestimme ihre Steigung mit dem Steigungsdreieck.`, [
          { t: "coord", ...achsen, points: punkte, graphs: [{ fn: "x^2", label: "s(t)" }], lines: [sekante, tangente], slopes: [{ at: [t0, s0], dx: 2, dy: 2 * v0, dxLabel: "2 s", dyLabel: `${2 * v0} m` }] },
          { t: "groesse", draw: { gap: "groesse", answer: v0, unit: "m/s", unitMode: "any", label: "$v =$", units: ["m/s", "m/s²", "m", "s"] } },
        ], "Das Steigungsdreieck zeigt, wie viel Ort in einer bestimmten Zeit dazukommt.", `Die Tangente steigt um ${2 * v0} m in 2 s. Also ist $v = \\frac{${2 * v0}\\,\\mathsf{m}}{2\\,\\mathsf{s}} = ${dez(v0)}\\,\\mathsf{\\frac{m}{s}}$.`),
        schritt("Was bedeutet die Steigung der Tangente in einem Punkt des t-s-Diagramms?", [
          wahl(rng, "Die momentane Geschwindigkeit zu diesem Zeitpunkt.", [
            { text: "Die mittlere Geschwindigkeit zwischen zwei Zeitpunkten.", grund: "Die mittlere Geschwindigkeit gehört zur Sekante durch zwei Punkte, nicht zur Tangente in einem Punkt." },
            { text: "Die Beschleunigung zu diesem Zeitpunkt.", grund: "Die Beschleunigung wäre die Steigung im t-v-Diagramm. Hier steht der Ort über der Zeit." },
            { text: "Der zurückgelegte Weg bis zu diesem Zeitpunkt.", grund: "Der Weg ist der Ort selbst, also der Wert an der Hochachse, nicht die Steigung." },
          ]),
        ], "Die Tangente gehört zu einem einzigen Zeitpunkt. Was sagt ihre Steigung über den Ort aus?", "Die Steigung der Tangente ist die Änderung des Ortes in einem sehr kurzen Zeitabschnitt, also die momentane Geschwindigkeit."),
      ],
      context: wo.k,
    };
  }
  const a = pick(rng, [2, 4, 6]);
  const sFn = (t: number) => (a / 2) * t * t;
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
        return schritt(`Das ist die momentane Geschwindigkeit bei ${t0} s. Welchen Wert nähert sich die mittlere Geschwindigkeit an, wenn das Intervall immer kürzer wird?`, [
          { t: "choice", options: o.map(fmt), answer: [r], mistakes: [
            { option: o.indexOf(vm[0]!), message: "Das ist die mittlere Geschwindigkeit für das längste Intervall. Die Werte werden mit kürzeren Intervallen noch kleiner." },
            { option: o.indexOf(rund(sFn(t0) / t0, 6)), message: "Das ist die mittlere Geschwindigkeit vom Start bis zu diesem Zeitpunkt. Gefragt ist der Wert bei immer kürzeren Intervallen." },
            { option: o.indexOf(rund(vMom + a, 6)), message: "Hier wurde die Beschleunigung einmal zu viel addiert. Die momentane Geschwindigkeit ist $a \\cdot t$, nicht $a \\cdot t + a$." },
          ] },
        ], "Welcher Zahl nähern sich die Werte in der Tabelle von oben nach unten?", `Mit kürzeren Intervallen nähern sich die Werte ${fmt(vMom)} an. Das ist die momentane Geschwindigkeit bei ${t0} s.`);
      })(),
    ],
    context: wo.k,
  };
}
export const kinMittlereMomentane: BlockDef = block("kin-mittlere-momentane", mittlereMomentane);

// ---------------------------------------------------------------------------

const A_FALSCH = (extra: string) => [
  { gleichung: "a = Δt : Δv", grund: `Zähler und Nenner sind vertauscht. Die Beschleunigung sagt, wie viel die Geschwindigkeit pro Sekunde zunimmt.${extra}` },
  { gleichung: "a = Δv · Δt", grund: "Die Beschleunigung ist die Änderung der Geschwindigkeit durch die Zeit, nicht mal die Zeit." },
  { gleichung: "Δv = a : Δt", grund: "Gesucht ist die Beschleunigung, nicht die Geschwindigkeitsänderung. Teile Δv durch Δt." },
];
function aDefinition(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // Beschleunigung aus Geschwindigkeitsänderung und Zeit; die Werte passen zur Art des Fahrzeugs
    const x = pick(rng, [
      { k: "Auto", t: (dv: string, dt: string) => `Ein Auto beschleunigt aus dem Stand in ${dt} auf ${dv}.`, a: [2, 3, 4], dt: [4, 5, 6, 8, 10] },
      { k: "Sprinter", t: (dv: string, dt: string) => `Eine Sprinterin erreicht aus dem Stand nach ${dt} die Geschwindigkeit ${dv}.`, a: [2.5, 3], dt: [2, 3, 4] },
      { k: "Zug", t: (dv: string, dt: string) => `Ein Zug fährt an und hat nach ${dt} die Geschwindigkeit ${dv}.`, a: [0.5, 1, 1.5], dt: [20, 30, 40] },
      { k: "Modellrakete", t: (dv: string, dt: string) => `Eine Modellrakete startet in Ruhe und hat nach ${dt} die Geschwindigkeit ${dv}.`, a: [10, 12, 15], dt: [2, 3, 4] },
      { k: "Fahrrad", t: (dv: string, dt: string) => `Ein Fahrrad rollt aus dem Stand los und ist nach ${dt} mit ${dv} unterwegs.`, a: [0.5, 1], dt: [4, 5, 8] },
    ]);
    const a = pick(rng, x.a), dt = pick(rng, x.dt);
    const dv = rund(a * dt, 6);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(dv, "m/s"), zg(dt, "s"))} Wie groß ist die mittlere Beschleunigung?`,
      gegeben: [G("Δv", "Geschwindigkeitsänderung", dv, "m/s"), G("Δt", "Zeit", dt, "s")], gesucht: ["a", "Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "m", "s"] }],
      formel: F("a = Δv : Δt", "Δv/Δt", ["a", "Δv", "Δt"], A_FALSCH("")), antwort: "Die mittlere Beschleunigung beträgt {wert}.",
    }, 1, rng);
  }
  const bremsen = level === 3;
  // Geschwindigkeiten in km/h, Zeit in s: beide Geschwindigkeiten werden vor dem Rechnen in m/s umgerechnet
  const x = pick(rng, bremsen
    ? [
        { k: "Auto", dv: [36, 54, 72], t: [4, 5, 8, 10], v0: [72, 90, 108] },
        { k: "Zug", dv: [36, 54], t: [20, 30, 45, 60], v0: [108, 126, 144] },
        { k: "Fahrrad", dv: [18, 27], t: [3, 4, 5], v0: [27, 36] },
      ]
    : [
        { k: "Auto", dv: [36, 54, 72], t: [5, 10], v0: [0, 18, 36, 54] },
        { k: "Motorrad", dv: [54, 72, 90], t: [5, 10], v0: [0, 36, 54] },
        { k: "Zug", dv: [18, 36], t: [10, 20, 50], v0: [36, 72, 90] },
        { k: "Fahrrad", dv: [9, 18], t: [10, 20, 50], v0: [9, 18] },
      ]);
  const dv = pick(rng, x.dv), t = pick(rng, x.t), v0 = pick(rng, x.v0);
  const v1 = bremsen ? v0 - dv : v0 + dv;
  const aufgabe = `${bremsen ? "bremst" : "beschleunigt"} von ${zg(v0, "km/h")} auf ${zg(v1, "km/h")} in ${zg(t, "s")}.${bremsen ? " Beachte das Vorzeichen." : ""} Wie groß ist die mittlere Beschleunigung in m/s²?`;
  return rechne({
    kontext: x.k, aufgabe: `${x.k === "Auto" ? "Ein Auto" : x.k === "Motorrad" ? "Ein Motorrad" : x.k === "Zug" ? "Ein Zug" : "Eine Radfahrerin"} ${aufgabe}`,
    gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "km/h"), G("v", "Endgeschwindigkeit", v1, "km/h"), G("t", "Zeit", t, "s")],
    gesucht: ["a", "Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "km/h", "s"] }],
    formel: F("a = (v − v₀) : t", "(v-v₀)/t", ["a", "v", "v₀", "t"], [
      { gleichung: "a = (v₀ − v) : (2 · t)", grund: "Es muss Endgeschwindigkeit minus Anfangsgeschwindigkeit heißen; beim Bremsen ist die Beschleunigung dann negativ. Außerdem wird die Zeit nicht verdoppelt." },
      { gleichung: "a = v : t", grund: "Der Körper hatte schon eine Anfangsgeschwindigkeit. Entscheidend ist die Änderung der Geschwindigkeit." },
      { gleichung: "a = (2 · t) : (v − v₀)", grund: "Zähler und Nenner sind vertauscht, und die Zeit steht doppelt. Die Beschleunigung ist die Geschwindigkeitsänderung durch die Zeit." },
    ], undefined, "Welche beiden Geschwindigkeiten brauchst du, und wie groß ist ihre Änderung?"),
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
const DEUTUNG_A = () => ({
  richtig: "Die Steigung ist die Beschleunigung: Sie sagt, wie viel die Geschwindigkeit in jeder Sekunde zunimmt.",
  falsch: [
    { text: "Die Steigung ist der Weg, der zurückgelegt wird.", grund: "Der Weg wäre die Fläche unter dem Graphen, nicht die Steigung." },
    { text: "Die Steigung ist die Geschwindigkeit am Anfang der Fahrt, also genau der Wert an der Hochachse bei t = 0.", grund: "Die Geschwindigkeit liest du an der Hochachse ab. Die Steigung sagt, wie schnell sie sich ändert." },
    { text: "Die Steigung ist die Zeit der Fahrt.", grund: "Die Zeit steht auf der waagerechten Achse. Die Steigung hat die Einheit m/s²." },
  ],
});
function tvSteigung(level: Level, rng: Rng): Gen {
  const z = pick(rng, TA_SZENEN);
  if (level === 3) {
    // drei Abschnitte: anfahren, gleichmäßig fahren, bremsen. Die Steigung jedes Abschnitts ist eine Beschleunigung
    const vMax = pick(rng, [8, 10, 12]);
    const t1 = pick(rng, [2, 4]);
    const t2 = t1 + pick(rng, [3, 4]);
    const t3 = t2 + pick(rng, [2, 4]);
    const a1 = rund(vMax / t1, 6), a3 = rund(-vMax / (t3 - t2), 6);
    const zeilen = [
      [["1"], ["0 → " + String(t1)], [String(vMax)], [String(t1)], [zahlGap(a1, { unit: "m/s²" })]],
      [["2"], [String(t1) + " → " + String(t2)], ["0"], [String(t2 - t1)], [zahlGap(0, { unit: "m/s²" })]],
      [["3"], [String(t2) + " → " + String(t3)], ["−" + String(vMax)], [String(t3 - t2)], [zahlGap(a3, { unit: "m/s²" })]],
    ];
    return {
      intro: text(z.text[2]!),
      steps: [
        schritt("Trage die Beschleunigung jedes Abschnitts in die Tabelle ein.", [
          { t: "coord", xMax: t3 + 1, yMax: vMax + 2, xStep: 1, yStep: 2, xLabel: "Zeit in s", yLabel: "Geschwindigkeit in m/s", lines: [{ points: [[0, 0], [t1, vMax], [t2, vMax], [t3, 0]], dots: true }] },
          tabelle(["Abschnitt", "Zeit in s", "Δv in m/s", "Δt in s", "a in m/s²"], zeilen),
        ], "Die Beschleunigung ist die Steigung: Δv durch Δt. Im waagerechten Abschnitt ändert sich die Geschwindigkeit nicht.", zeilen.map((r, i) => `Abschnitt ${i + 1}: $a = \\frac{${String(r[2]![0]).replace("−", "-")}\\,\\mathsf{\\frac{m}{s}}}{${String(r[3]![0])}\\,\\mathsf{s}}$`).join("\n")),
        schritt("Was bedeutet die Steigung in einem Abschnitt dieses Diagramms?", [
          wahl(rng, DEUTUNG_A().richtig, DEUTUNG_A().falsch.map((f) => (typeof f === "string" ? f : f))),
        ], "Die Hochachse zeigt die Geschwindigkeit, die Waagerechte die Zeit. Was ergibt Geschwindigkeit durch Zeit?", "Die Steigung ist Δv durch Δt, also die Beschleunigung. Im waagerechten Abschnitt ist sie 0, weil sich die Geschwindigkeit nicht ändert."),
      ],
      context: z.k,
    };
  }
  const a = steigungFlaeche({
    aufgabe: z.text[level - 1]!, stufe: level === 2 ? 2 : 1, art: "steigung", x: z.x, y: z.y,
    ergebnis: { symbol: "a", name: "Beschleunigung", einheit: "m/s²", units: ["m/s²", "m/s", "m", "s"] },
    deutung: DEUTUNG_A(),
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
  { k: "Auto", n: "Ein Auto", pron: "es", a: [2, 3, 4] }, { k: "Zug", n: "Ein Zug", pron: "er", a: [0.5, 1, 1.5] },
  { k: "Motorrad", n: "Ein Motorrad", pron: "es", a: [3, 4, 5] }, { k: "Fahrrad", n: "Ein Fahrrad", pron: "es", a: [0.5, 1, 1.5] },
  { k: "Straßenbahn", n: "Eine Straßenbahn", pron: "sie", a: [1, 1.2, 1.5] }, { k: "Schlitten", n: "Ein Schlitten", pron: "er", a: [1, 2, 3] },
];
const GL_FALSCH_S: GgfraFalsch = [{ gleichung: "s = a · t²", grund: "Der Faktor ½ fehlt." }, { gleichung: "s = ½ · a · t² + v₀ · t", grund: "Der Körper startet aus dem Stand, also ist $v_0 = 0$. Der Term $v_0 \\cdot t$ fällt weg." }, { gleichung: "s = ½ · a · t", grund: "Die Zeit muss im Quadrat stehen." }];
const GL_FALSCH_V: GgfraFalsch = [{ gleichung: "v = v₀ · a · t", grund: "Die Anfangsgeschwindigkeit wird zur Zunahme addiert, nicht multipliziert." }, { gleichung: "v = a · t", grund: "Der Körper hatte schon eine Anfangsgeschwindigkeit. Sie kommt dazu." }, { gleichung: "v = v₀ − a · t", grund: "Beim Beschleunigen kommt die Zunahme zur Anfangsgeschwindigkeit dazu, sie wird nicht abgezogen." }];
const GL_FALSCH_W: GgfraFalsch = [{ gleichung: "s = v² · a", grund: "Der Weg wird kürzer, wenn die Beschleunigung größer ist. Die Beschleunigung steht im Nenner." }, { gleichung: "s = v : (2 · a)", grund: "Die Geschwindigkeit muss im Quadrat stehen." }, { gleichung: "s = v · a : 2", grund: "Der Weg wird kürzer, wenn die Beschleunigung größer ist. Die Beschleunigung steht im Nenner und die Geschwindigkeit im Quadrat." }];
function gleichmaessigFormeln(level: Level, rng: Rng): Gen {
  const x = pick(rng, AUTOS);
  if (level === 1) {
    const a = pick(rng, x.a), t = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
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
      formel: F("v = a · t", "a*t", ["v", "a", "t"], [{ gleichung: "v = a : t", grund: "Die Geschwindigkeit wächst mit der Zeit. Es gilt v = a · t, nicht geteilt." }, { gleichung: "v = ½ · a · t²", grund: "Das ist die Formel für den Weg. Gesucht ist aber die Geschwindigkeit." }, { gleichung: "v = a · t²", grund: "Die Zeit steht hier im Quadrat. Bei der Geschwindigkeit wächst sie nur einfach mit der Zeit." }]),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    // alle Fassungen mit Umstellen: t aus s, a aus v und v₀, t aus v und v₀
    const art = pick(rng, ["t-aus-s", "a-mit-v0", "t-mit-v0"] as const);
    if (art === "t-aus-s") {
      const a = pick(rng, x.a), t = pick(rng, [3, 4, 5, 6, 8, 10]);
      const s = (a * t * t) / 2;
      return rechne({
        kontext: x.k, aufgabe: `${x.n} fährt aus dem Stand mit der konstanten Beschleunigung ${zg(a, "m/s²")} los. Nach welcher Zeit hat ${x.pron} ${zg(s, "m")} zurückgelegt?`,
        gegeben: [G("s", "Weg", s, "m"), G("a", "Beschleunigung", a, "m/s²")], gesucht: ["t", "Zeit", "s", { units: ["s", "m", "m/s", "m/s²"] }],
        formel: F("s = ½ · a · t²", "a*t^2/2", ["s", "a", "t"], GL_FALSCH_S, "sqrt(2*s/a)", "Nach welcher Größe ist gefragt, und wie löst du die Formel nach ihr auf?"), antwort: "Die Zeit beträgt {wert}.",
      }, 2, rng);
    }
    const v0 = pick(rng, [2, 5, 10, 15, 20]), a = pick(rng, x.a), t = pick(rng, [2, 4, 5, 6, 10]);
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
    const kk = pick(rng, [
      { k: "Auto", n: "Ein Auto", v: [36, 54, 72, 90, 108], a: [4, 5, 8] },
      { k: "Zug", n: "Ein Zug", v: [72, 90, 108, 144], a: [0.8, 1, 1.2] },
      { k: "Motorrad", n: "Ein Motorrad", v: [36, 54, 72, 90, 108], a: [5, 6, 8] },
    ]);
    const v = pick(rng, kk.v), a = pick(rng, kk.a);
    const g = rechne({
      kontext: kk.k, aufgabe: `${kk.n} fährt mit ${zg(v, "km/h")} und bremst gleichmäßig mit dem Betrag der Beschleunigung ${zg(a, "m/s²")} bis zum Stillstand. Wie lang ist der Bremsweg?`,
      gegeben: [G("v", "Anfangsgeschwindigkeit", v, "km/h"), G("a", "Betrag der Beschleunigung", a, "m/s²")], gesucht: ["s", "Bremsweg", "m", { units: ["m", "km", "m/s", "s"] }],
      formel: F("s = v² : (2 · a)", "v^2/(2*a)", ["s", "v", "a"], GL_FALSCH_W, undefined, "Die Zeit ist nicht gegeben. Welche Formel kommt ohne die Zeit aus?"), antwort: "Der Bremsweg beträgt {wert}.",
    }, 3, rng);
    return g;
  }
  if (art === "start") {
    const v = pick(rng, [180, 216, 252, 288]), a = pick(rng, [2, 3, 4]);
    const g = rechne({
      kontext: "Flugzeug", aufgabe: `Ein Flugzeug muss zum Abheben ${zg(v, "km/h")} erreichen. Es beschleunigt auf der Startbahn aus dem Stand gleichmäßig mit ${zg(a, "m/s²")}. Wie lang muss die Startbahn mindestens sein?`,
      gegeben: [G("v", "Abhebegeschwindigkeit", v, "km/h"), G("a", "Beschleunigung", a, "m/s²")], gesucht: ["s", "Länge der Startbahn", "m", { units: ["m", "km", "m/s", "s"] }],
      formel: F("s = v² : (2 · a)", "v^2/(2*a)", ["s", "v", "a"], GL_FALSCH_W, undefined, "Die Zeit ist nicht gegeben. Welche Formel kommt ohne die Zeit aus?"), antwort: "Die Startbahn muss mindestens {wert} lang sein.",
    }, 3, rng);
    return g;
  }
  const vkm = pick(rng, [36, 54, 72, 90, 108, 144]), sbr = pick(rng, [50, 100, 200, 250, 400, 500]);
  const g = rechne({
    kontext: "Bremsen", aufgabe: `Ein Zug fährt mit ${zg(vkm, "km/h")} und kommt nach ${zg(sbr, "m")} zum Stehen. Er bremst gleichmäßig. Wie groß ist der Betrag seiner Beschleunigung beim Bremsen?`,
    gegeben: [G("v", "Anfangsgeschwindigkeit", vkm, "km/h"), G("s", "Bremsweg", sbr, "m")], gesucht: ["a", "Betrag der Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "m", "s"], stellen: 3 }],
    formel: F("a = v² : (2 · s)", "v^2/(2*s)", ["a", "v", "s"], [{ gleichung: "a = v : (2 · s)", grund: "Die Geschwindigkeit muss im Quadrat stehen." }, { gleichung: "a = v² · s : 2", grund: "Ein längerer Bremsweg bedeutet eine kleinere Beschleunigung. Der Weg steht im Nenner." }, { gleichung: "a = 2 · s : v²", grund: "Zähler und Nenner sind vertauscht: Bei größerem Weg wird die Beschleunigung kleiner. Der Weg steht im Nenner." }], undefined, "Welche Formel kommt ohne die Zeit aus? Bei der Rechnung steht der Weg im Nenner."), antwort: "Der Betrag der Beschleunigung beträgt {wert}.",
  }, 3, rng);
  return g;
}
export const kinGleichmaessigFormeln: BlockDef = block("kin-gleichmaessig-formeln", gleichmaessigFormeln);

// ---------------------------------------------------------------------------

const BREMS_UNTERGRUND = [{ n: "trockener Straße", a: 8 }, { n: "nasser Straße", a: 5 }, { n: "festgefahrenem Schnee", a: 2.5 }, { n: "Glatteis", a: 1 }];
const FAHRZEUGE = [
  { k: "Auto", n: "Ein Auto", fahrer: "Die Fahrerin", pron: "sie", v: [36, 54, 72, 90, 108, 126], maxA: 8 },
  { k: "Motorrad", n: "Ein Motorrad", fahrer: "Der Fahrer", pron: "er", v: [36, 54, 72, 90, 108], maxA: 8 },
  { k: "Linienbus", n: "Ein Linienbus", fahrer: "Der Fahrer", pron: "er", v: [36, 54, 72], maxA: 5 },
  { k: "Transporter", n: "Ein Transporter", fahrer: "Die Fahrerin", pron: "sie", v: [54, 72, 90, 108], maxA: 6 },
  { k: "Moped", n: "Ein Moped", fahrer: "Der Fahrer", pron: "er", v: [36, 45], maxA: 4 },
];
function bremsweg(level: Level, rng: Rng): Gen {
  const x = pick(rng, FAHRZEUGE);
  const v = pick(rng, x.v);
  if (level === 1) {
    const tR = pick(rng, [0.8, 1, 1.2, 1.5]);
    const g1 = rechne({
      kontext: x.k, aufgabe: `${x.n} fährt mit ${zg(v, "km/h")}. Plötzlich läuft ein Kind auf die Straße; ${x.fahrer.charAt(0).toLowerCase()}${x.fahrer.slice(1)} braucht ${zg(tR, "s")}, bis ${x.pron} reagiert und zu bremsen beginnt. Wie weit fährt das Fahrzeug in dieser Reaktionszeit?`,
      gegeben: [G("v", "Geschwindigkeit", v, "km/h"), G("t_R", "Reaktionszeit", tR, "s")], gesucht: ["s_R", "Reaktionsweg", "m", { units: ["m", "km", "m/s", "s"] }],
      formel: F("s_R = v · t_R", "v*t_R", ["s_R", "v", "t_R"], [{ gleichung: "s_R = v : t_R", grund: "In der Reaktionszeit fährt das Fahrzeug mit unveränderter Geschwindigkeit weiter. Der Weg ist Geschwindigkeit mal Zeit." }, { gleichung: "s_R = v² : (2 · a)", grund: "Das ist der Bremsweg. Gefragt ist der Weg in der Reaktionszeit, bevor gebremst wird." }, { gleichung: "s_R = t_R : v", grund: "Zähler und Nenner sind vertauscht. Der Weg ist Geschwindigkeit mal Zeit." }]),
      antwort: "Der Reaktionsweg beträgt {wert}.", zusammen: true, antwortsatz: false,
    }, 1, rng);
    return g1;
  }
  const u = pick(rng, BREMS_UNTERGRUND.filter((b) => b.a <= x.maxA));
  if (level === 2) {
    const g2 = rechne({
      kontext: x.k, aufgabe: `${x.n} fährt mit ${zg(v, "km/h")} auf ${u.n} und bremst voll bis zum Stillstand. Dabei hat die Beschleunigung den Betrag ${zg(u.a, "m/s²")}. Wie lang ist der Bremsweg?`,
      gegeben: [G("v", "Geschwindigkeit", v, "km/h"), G("a", "Betrag der Beschleunigung", u.a, "m/s²")], gesucht: ["s_B", "Bremsweg", "m", { units: ["m", "km", "m/s", "s"] }],
      formel: F("s_B = v² : (2 · a)", "v^2/(2*a)", ["s_B", "v", "a"], [{ gleichung: "s_B = v · t", grund: "Die Zeit des Bremsens ist nicht gegeben. Mit dem Betrag der Beschleunigung gilt s = v² : (2 · a)." }, { gleichung: "s_B = v : (2 · a)", grund: "Die Geschwindigkeit steht im Quadrat." }, { gleichung: "s_B = v² · (a : 2)", grund: "Bei größerer Beschleunigung wird der Bremsweg kürzer. Die Beschleunigung steht im Nenner." }]),
      antwort: "Der Bremsweg beträgt {wert}.",
    }, 2, rng);
    return g2;
  }
  const tR = pick(rng, [0.8, 1, 1.2]);
  const g3 = rechne({
    kontext: "Anhalteweg", aufgabe: `${x.n} fährt mit ${zg(v, "km/h")} auf ${u.n}. ${x.fahrer} braucht ${zg(tR, "s")} zum Reagieren und bremst dann mit dem Betrag der Beschleunigung ${zg(u.a, "m/s²")} bis zum Stillstand. Wie lang ist der gesamte Anhalteweg?`,
    gegeben: [G("v", "Geschwindigkeit", v, "km/h"), G("t_R", "Reaktionszeit", tR, "s"), G("a", "Betrag der Beschleunigung", u.a, "m/s²")], gesucht: ["s", "Anhalteweg", "m", { units: ["m", "km", "m/s", "s"] }],
    formel: F("s = v · t_R + v² : (2 · a)", "v*t_R+v^2/(2*a)", ["s", "v", "t_R", "a"], [
      { gleichung: "s = v² : (2 · a)", grund: "Das ist nur der Bremsweg. Zum Anhalteweg gehört auch der Reaktionsweg." },
      { gleichung: "s = v · t_R", grund: "Das ist nur der Reaktionsweg. Zum Anhalteweg gehört auch der Bremsweg." },
      { gleichung: "s = (v · t_R) · v² : (2 · a)", grund: "Reaktionsweg und Bremsweg werden addiert, nicht multipliziert." },
    ], undefined, "Aus welchen beiden Teilwegen setzt sich der Anhalteweg zusammen?"),
    antwort: "Der Anhalteweg beträgt {wert}.",
  }, 3, rng);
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
        { gleichung: "a = (v₂ + v₁) : (t₂ + t₁)", grund: "Die Geschwindigkeiten und die Zeiten werden subtrahiert, nicht addiert. Die Beschleunigung ist die Änderung durch die Zeitspanne." },
      ], undefined, "Die Beschleunigung ist die Änderung der Geschwindigkeit durch die Änderung der Zeit."),
      antwort: "Die Beschleunigung beträgt {wert}.",
    }, 1, rng);
    return { ...gen, intro: [...(gen.intro ?? []), tabelle(["Zeit $t$ in $\\mathsf{s}$", ...ts.map(String)], [[["Geschwindigkeit $v$ in $\\mathsf{\\frac{m}{s}}$"], ...ts.map((t) => [String(v(t)).replace(".", ",")])]], true)] };
  }
  // Stufen 2 und 3: Ort über t², Ausgleichsgerade, Beschleunigung aus der Steigung
  const m = messreihe({
    aufgabe: `${x.ts} Bestimme aus den Messwerten die Beschleunigung.`, stufe: level, x: { symbol: "t", name: "Zeit", einheit: "s" }, y: { symbol: "s", name: "Weg", einheit: "m" },
    xs: [0.5, 1, 1.5, 2, 2.5, 3], modell: "quadratisch", params: [a / 2], punkteSelbst: 0, steigung: { einheit: "m/s²", units: ["m/s²", "m/s", "m", "s²"] },
    ergebnis: { symbol: "a", name: "Beschleunigung", einheit: "m/s²", aus: (steigung) => 2 * steigung, formel: "$a = 2 \\cdot m$" },
    deutung: { frage: "Was bedeutet die Steigung der Ausgleichsgeraden?", richtig: "Die Steigung ist die Hälfte der Beschleunigung, denn es gilt $s = \\frac{1}{2} \\cdot a \\cdot t^{2}$.", falsch: [{ text: "Die Steigung ist die Geschwindigkeit am Ende der Messung, also der Wert an der Hochachse beim letzten Punkt.", grund: "Die Geschwindigkeit am Ende liest du aus dem t-v-Diagramm. Hier steht der Weg über dem Quadrat der Zeit." }, { text: "Die Steigung ist die Beschleunigung selbst.", grund: "Der Faktor ½ steckt noch in der Formel. Die Beschleunigung ist doppelt so groß wie die Steigung." }, { text: "Die Steigung ist die Zeit der Messung.", grund: "Die Zeit steht auf der waagerechten Achse. Die Steigung hat die Einheit m/s²." }] },
  }, rng);
  return aus(m, x.k);
}
export const kinBeschleunigungAuswerten: BlockDef = block("kin-beschleunigung-auswerten", beschleunigungAuswerten, { 2: "wtr", 3: "wtr" });

// ===========================================================================
// 1.4 Der freie Fall

const FALL_RICHTIG = [
  "Ein Körper fällt frei, wenn nur die Gewichtskraft auf ihn wirkt.",
  "Beim freien Fall haben am selben Ort alle Körper dieselbe Fallbeschleunigung g.",
  "Beim freien Fall nimmt die Geschwindigkeit in jeder Sekunde um den gleichen Wert zu.",
  "Im Vakuum fallen eine Feder und eine Stahlkugel gleich schnell.",
  "Der Luftwiderstand wird beim freien Fall vernachlässigt. Das ist eine Idealisierung.",
  "Bei kleinen Fallhöhen und kompakten Körpern ist der freie Fall eine gute Näherung.",
];
const FALL_FALSCH: { text: string; grund: string }[] = [
  { text: "Schwere Körper fallen im Vakuum schneller als leichte.", grund: "Im Vakuum wirkt nur die Gewichtskraft. Die Masse kürzt sich heraus, deshalb fallen alle Körper gleich schnell." },
  { text: "Beim freien Fall bleibt die Geschwindigkeit des Körpers konstant.", grund: "Beim freien Fall wächst die Geschwindigkeit in jeder Sekunde um g." },
  { text: "Beim freien Fall wirkt neben der Gewichtskraft auch der Luftwiderstand mit voller Stärke.", grund: "Beim freien Fall wird der Luftwiderstand gerade vernachlässigt. Sonst wäre es kein freier Fall." },
  { text: "Ein Fallschirmspringer mit geöffnetem Schirm führt einen freien Fall aus.", grund: "Der geöffnete Schirm erzeugt einen großen Luftwiderstand. Damit wirkt mehr als nur die Gewichtskraft." },
  { text: "Beim freien Fall wächst die Fallbeschleunigung mit der Fallzeit.", grund: "Die Fallbeschleunigung g ist an einem Ort konstant. Nur die Geschwindigkeit wächst mit der Zeit." },
  { text: "Ein Körper, der nach oben geworfen wird, führt am Umkehrpunkt keinen freien Fall mehr aus.", grund: "Am Umkehrpunkt ist nur die Geschwindigkeit null. Es wirkt weiter allein die Gewichtskraft, also liegt ein freier Fall vor." },
  { text: "Der freie Fall gilt nur für Körper, die aus der Ruhe losgelassen werden, nicht für Würfe.", grund: "Auch ein geworfener Körper ist im freien Fall, solange nur die Gewichtskraft wirkt. Er hat dann eine Anfangsgeschwindigkeit." },
  { text: "Ein Blatt Papier fällt immer frei.", grund: "Ein Blatt Papier wird von der Luft stark gebremst. Deshalb ist sein Fall kein freier Fall." },
];
const GUT = ["Eine Stahlkugel", "Ein Stein", "Ein Hammer", "Ein Schlüsselbund", "Ein Tennisball", "Ein Bleigewicht", "Ein Apfel", "Ein Radiergummi"];
const SCHLECHT = ["Eine Feder", "Ein Blatt Papier", "Ein Fallschirm", "Ein Luftballon", "Ein Daunenkissen", "Ein Stück Konfetti", "Ein Ahornsamen", "Ein Wattebausch"];
const FALL_BEGR: Frage[] = [
  { kontext: "Feder", frage: "Eine Stahlkugel und eine Feder fallen in der Luft unterschiedlich schnell. Welche Begründung stimmt?", richtig: "Die Luft bremst die Feder viel stärker als die Kugel. Ohne Luft würden beide gleich schnell fallen.", falsche: [
    { text: "Die Gewichtskraft ist bei der Kugel größer, deshalb ist ihre Fallbeschleunigung größer.", grund: "Eine größere Gewichtskraft wirkt auf eine größere Masse. Ohne Luftwiderstand gilt für die Beschleunigung $a = F_G : m = g$. Am selben Ort ist sie für alle Körper gleich." },
    { text: "Die Feder hat keine Masse, deshalb fällt sie nicht.", grund: "Jeder Körper hat eine Masse. Die Feder fällt, nur langsamer, weil die Luft sie bremst." },
    { text: "Die Erde zieht schwere Körper stärker an, deshalb fallen sie schneller.", grund: "Die Erde zieht schwere Körper stärker an, aber sie haben auch mehr Masse. Die Beschleunigung ist gleich." },
    { text: "Die Feder hat eine kleinere Fallbeschleunigung, weil sie weniger Masse hat.", grund: "Die Fallbeschleunigung $g$ hängt nicht von der Masse ab. Ohne Luftwiderstand fallen am selben Ort alle Körper mit derselben Fallbeschleunigung $g$." },
    { text: "Die Luft schiebt die Kugel nach unten und die Feder nach oben.", grund: "Der Luftwiderstand wirkt immer gegen die Bewegung, also nach oben. Er bremst die Feder stärker als die Kugel." },
  ], hinweis: "Welche zweite Kraft wirkt außer der Gewichtskraft?", erklaerung: "Die Gewichtskraft auf die Kugel ist größer, ihre Masse aber auch. Beide Wirkungen gleichen sich aus: Ohne Luftwiderstand fallen am selben Ort alle Körper mit derselben Fallbeschleunigung g. Der Unterschied kommt vom Luftwiderstand." },
  { kontext: "Mondversuch", frage: "Auf dem Mond lässt ein Astronaut Hammer und Feder gleichzeitig los. Beide kommen gleichzeitig unten an. Warum?", richtig: "Auf dem Mond gibt es keine Luft. Es wirkt nur die Gewichtskraft und beide haben dieselbe Fallbeschleunigung.", falsche: [
    { text: "Auf dem Mond gibt es keine Gewichtskraft, deshalb fallen beide gleich.", grund: "Der Mond zieht Körper an, sonst würde nichts fallen. Er zieht nur schwächer als die Erde." },
    { text: "Auf dem Mond sind Hammer und Feder gleich schwer.", grund: "Die Gewichtskraft hängt von der Masse ab. Hammer und Feder sind unterschiedlich schwer." },
    { text: "Die Feder wird auf dem Mond schwerer.", grund: "Auf dem Mond wird jeder Körper leichter, nicht schwerer." },
    { text: "Auf dem Mond ist die Fallbeschleunigung null.", grund: "Wäre sie gleich 0, würde nichts fallen. Sie ist etwa ein Sechstel so groß wie auf der Erde." },
    { text: "Der Hammer ist auf dem Mond leichter und fällt deshalb langsamer.", grund: "Leichter heißt nur: Die Gewichtskraft ist auf dem Mond kleiner. Die Masse des Hammers bleibt gleich. Hammer und Feder fallen dort mit derselben Fallbeschleunigung." },
  ], hinweis: "Was fehlt auf dem Mond, das auf der Erde die Feder bremst?", erklaerung: "Ohne Luft gibt es keinen Luftwiderstand. Der Fall ist dann ein echter freier Fall mit der Fallbeschleunigung des Mondes." },
  { kontext: "Idealisierung", frage: "Was bedeutet es, beim Fallen „den Luftwiderstand zu vernachlässigen“?", richtig: "Man rechnet, als wäre er nicht da. Das ist eine Idealisierung, die bei dichten Körpern und kleinen Geschwindigkeiten gut passt.", falsche: [
    { text: "Man nimmt an, die Luft beschleunigt den Körper.", grund: "Der Luftwiderstand bremst, er beschleunigt nicht." },
    { text: "Man rechnet mit einem Luftwiderstand, der immer gleich groß ist.", grund: "Vernachlässigen heißt weglassen, nicht durch einen festen Wert ersetzen." },
    { text: "Man weiß, dass der Luftwiderstand null ist.", grund: "Der Luftwiderstand ist nicht null. Man lässt ihn nur weg, weil er hier wenig ausmacht." },
    { text: "Man ersetzt den Luftwiderstand durch eine Kraft nach oben, die der Gewichtskraft gleich ist.", grund: "Dann würde der Körper schweben. Beim freien Fall wirkt nur die Gewichtskraft." },
    { text: "Man behauptet, dass die Luft bei jedem Körper dasselbe bewirkt.", grund: "Die Luft bremst je nach Form und Geschwindigkeit sehr unterschiedlich. Deshalb passt die Idealisierung nicht überall." },
  ], hinweis: "Was bedeutet es, einen Einfluss zu vernachlässigen?", erklaerung: "Idealisieren heißt: Einflüsse weglassen, die in dieser Situation wenig ausmachen. Der Luftwiderstand ist nicht wirklich null." },
  { kontext: "Fallschirm", frage: "Warum ist der Sprung mit geöffnetem Fallschirm kein freier Fall?", richtig: "Der Luftwiderstand ist groß und wirkt zusätzlich zur Gewichtskraft. Der Körper fällt mit kleinerer Beschleunigung.", falsche: [
    { text: "Weil der Fallschirm die Gewichtskraft aufhebt.", grund: "Die Gewichtskraft bleibt. Der Luftwiderstand kommt dazu und wirkt nach oben." },
    { text: "Weil ein Fallschirmspringer zu schwer ist.", grund: "Das Gewicht entscheidet nicht über den freien Fall. Entscheidend ist, welche Kräfte wirken." },
    { text: "Weil die Gewichtskraft mit dem Schirm verschwindet.", grund: "Die Gewichtskraft hängt von der Masse ab und bleibt. Der Schirm erzeugt zusätzlich Luftwiderstand." },
    { text: "Weil der Springer beim Fallen nicht beschleunigt.", grund: "Der Springer beschleunigt anfangs, bis der Luftwiderstand die Gewichtskraft ausgleicht." },
    { text: "Weil der Fallschirm selbst keine Masse hat.", grund: "Der Schirm hat Masse. Entscheidend ist der große Luftwiderstand." },
  ], hinweis: "Beim freien Fall wirkt nur die Gewichtskraft.", erklaerung: "Der Luftwiderstand am Schirm ist groß. Damit wirkt mehr als nur die Gewichtskraft, der Fall ist nicht frei." },
  { kontext: "Papier", frage: "Ein glattes Blatt Papier fällt langsam. Zerknüllt fällt es schnell. Was erklärt das?", richtig: "Das zerknüllte Blatt hat eine kleinere Fläche und damit weniger Luftwiderstand. Es kommt dem freien Fall näher.", falsche: [
    { text: "Das zerknüllte Blatt hat eine größere Masse.", grund: "Beim Zerknüllen bleibt die Masse gleich. Nur die Fläche wird kleiner." },
    { text: "Das zerknüllte Blatt wird von der Erde stärker angezogen.", grund: "Die Anziehung hängt von der Masse ab, und die bleibt gleich." },
    { text: "Das glatte Blatt hat keine Gewichtskraft.", grund: "Auch das glatte Blatt hat eine Gewichtskraft. Es wird nur stärker gebremst." },
    { text: "Das zerknüllte Blatt hat eine kleinere Dichte.", grund: "Beim Zerknüllen sinkt das Volumen, die Dichte wird größer." },
    { text: "Das glatte Blatt wird von der Erde schwächer angezogen.", grund: "Die Anziehung ist bei beiden gleich. Der Unterschied kommt vom Luftwiderstand." },
  ], hinweis: "Was ändert sich beim Zerknüllen: die Masse oder die Fläche?", erklaerung: "Die Masse bleibt gleich, die Fläche sinkt. So sinkt der Luftwiderstand." },
  { kontext: "Fallröhre", frage: "In einer luftleer gepumpten Röhre fallen eine Münze und eine Feder gleich schnell. Welche Aussage passt?", richtig: "Ohne Luft wirkt auf beide nur die Gewichtskraft. Die Beschleunigung ist für beide $g$.", falsche: [
    { text: "Die Münze fällt schneller, weil sie schwerer ist.", grund: "Ohne Luft wirkt nur die Gewichtskraft. Die Masse kürzt sich heraus, beide fallen gleich schnell." },
    { text: "Die Feder fällt schneller, weil sie leichter ist.", grund: "Ohne Luft fällt ein leichter Körper genauso schnell wie ein schwerer." },
    { text: "Beide fallen gleich schnell, weil sie gleich schwer sind.", grund: "Sie sind nicht gleich schwer. Gleich schnell fallen sie, weil nur die Gewichtskraft wirkt." },
    { text: "Beide fallen gleich schnell, weil die Luft sie gleich stark bremst.", grund: "In der luftleeren Röhre gibt es keine Luft. Der Grund ist die gleiche Fallbeschleunigung." },
    { text: "Die Münze fällt schneller, weil sie von der Luft weniger angezogen wird.", grund: "Luft zieht nicht an. In der Röhre ist gar keine Luft." },
  ], hinweis: "Die Gewichtskraft wächst mit der Masse. Was folgt daraus für die Beschleunigung?", erklaerung: "Aus $F_G = m \\cdot g$ und $F = m \\cdot a$ folgt $a = g$. Die Masse kürzt sich heraus." },
];
function fallIdealisierung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const r = pick(rng, FALL_RICHTIG);
    const aussage = schritt("Welche Aussage über den freien Fall ist richtig?", [wahl(rng, r, sample(rng, FALL_FALSCH, 3))], "Beim freien Fall wirkt nur eine Kraft. Welche?", "Richtig: " + r);
    const kraft = schritt("Welche Kraft wirkt beim freien Fall auf den Körper?", [wahl(rng, "Nur die Gewichtskraft.", [
      { text: "Die Gewichtskraft und der Luftwiderstand.", grund: "Der Luftwiderstand wird beim freien Fall gerade vernachlässigt." },
      { text: "Nur der Luftwiderstand.", grund: "Ohne Gewichtskraft würde der Körper nicht nach unten beschleunigt." },
      { text: "Die Gewichtskraft und eine Antriebskraft.", grund: "Beim freien Fall gibt es keinen Antrieb. Der Körper bewegt sich nur unter der Gewichtskraft." },
    ])], "Welchen Einfluss lässt man beim freien Fall weg?", "Beim freien Fall wirkt allein die Gewichtskraft. Der Luftwiderstand wird vernachlässigt.");
    return { intro: [], steps: [aussage, kraft], context: "Aussage" };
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
  { k: "Turm", wer: "Ein Stein", pron: "er", ort: "von einem Aussichtsturm", t: [2, 3, 4, 5], h: [20, 30, 50, 80, 100], max: 125 },
  { k: "Brücke", wer: "Eine Münze", pron: "sie", ort: "von einer Brücke ins Wasser", t: [1, 2, 3], h: [10, 15, 20, 30, 40], max: 50 },
  { k: "Fenster", wer: "Eine Stahlkugel", pron: "sie", ort: "aus einem Fenster", t: [1, 2], h: [5, 10, 15, 20], max: 25 },
  { k: "Dach", wer: "Ein Ball", pron: "er", ort: "vom Dach eines Hauses", t: [1, 1.5], h: [6, 8, 10, 12], max: 12 },
  { k: "Baum", wer: "Ein Apfel", pron: "er", ort: "vom Ast eines Baumes", t: [1], h: [3, 4, 5], max: 5 },
  { k: "Sprungturm", wer: "Ein Kunstspringer", pron: "er", ort: "vom Sprungturm", t: [1], h: [5, 7.5, 10], max: 10 },
];
const FH_FALSCH: GgfraFalsch = [{ gleichung: "h = g · t²", grund: "Der Faktor ½ fehlt." }, { gleichung: "h = ½ · g · t", grund: "Die Zeit muss im Quadrat stehen." }, { gleichung: "h = ½ · g · t² + v₀ · t", grund: "Beim freien Fall startet der Körper aus der Ruhe, also ist $v_0 = 0$. Der Term $v_0 \\cdot t$ fällt weg." }];
const FV_FALSCH: GgfraFalsch = [{ gleichung: "v = g : t", grund: "Die Geschwindigkeit wächst mit der Zeit: v = g · t." }, { gleichung: "v = ½ · g · t²", grund: "Das ist die Formel für die Fallhöhe, gesucht ist aber die Zeit aus der Geschwindigkeit." }, { gleichung: "v = g + t", grund: "Geschwindigkeit und Zeit werden nicht addiert. Die Geschwindigkeit ist $g \\cdot t$." }];
interface Grube { k: string; t: (tt: string) => string; zeiten: number[] }
const GRUBEN: Grube[] = [
  { k: "Brunnen", t: (tt: string) => `Du lässt einen Stein in einen Brunnen fallen. Nach ${tt} hörst du den Aufprall (die Laufzeit des Schalls kannst du vernachlässigen).`, zeiten: [1.5, 2, 2.5, 3] },
  { k: "Schlucht", t: (tt: string) => `Ein Stein fällt in eine Schlucht und schlägt nach ${tt} unten auf.`, zeiten: [2, 2.5, 3, 3.5, 4] },
  { k: "Burggraben", t: (tt: string) => `Ein Kiesel fällt von der Zugbrücke einer Burg in den Graben. Er braucht dafür ${tt}.`, zeiten: [0.6, 0.8, 1] },
  { k: "Schacht", t: (tt: string) => `Eine Schraube fällt im Fahrstuhlschacht nach unten und braucht bis zum Boden ${tt}.`, zeiten: [2, 2.5, 3] },
  { k: "Höhle", t: (tt: string) => `In einer Höhle lässt ein Forscher einen Stein in einen Abgrund fallen. Nach ${tt} hört er den Aufprall.`, zeiten: [1.5, 2, 2.5, 3] },
  { k: "Mine", t: (tt: string) => `Ein Bergmann lässt einen Stein in einen Förderschacht fallen. Nach ${tt} schlägt er unten auf.`, zeiten: [2, 3, 4] },
];
function fallFormeln(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, FALLER);
    const t = pick(rng, x.t);
    if (rng() < 0.5) {
      return rechne({
        kontext: x.k, aufgabe: `${x.wer} fällt ${x.ort}. ${cap(x.pron)} braucht bis zum Boden ${zg(t, "s")}; rechne mit ${zg(10, "m/s²", "g")}. Aus welcher Höhe ist ${x.pron} gefallen?`,
        gegeben: [G("g", "Fallbeschleunigung", 10, "m/s²"), G("t", "Fallzeit", t, "s")], gesucht: ["h", "Fallhöhe", "m", { units: ["m", "m/s", "m/s²", "s"] }],
        formel: F("h = ½ · g · t²", "g*t^2/2", ["h", "g", "t"], FH_FALSCH), antwort: "Die Fallhöhe beträgt {wert}.",
        antwortsatz: false,
      }, 1, rng);
    }
    return rechne({
      kontext: x.k, aufgabe: `${x.wer} fällt ${x.ort}. Nach ${zg(t, "s")} Fall kommt ${x.pron} am Boden an; rechne mit ${zg(10, "m/s²", "g")}. Mit welcher Geschwindigkeit trifft ${x.pron} auf?`,
      gegeben: [G("g", "Fallbeschleunigung", 10, "m/s²"), G("t", "Fallzeit", t, "s")], gesucht: ["v", "Geschwindigkeit", "m/s", { units: ["m/s", "m", "m/s²", "km/h"] }],
      formel: F("v = g · t", "g*t", ["v", "g", "t"], [{ gleichung: "v = ½ · g · t²", grund: "Das ist die Formel für die Fallhöhe, gesucht ist aber die Geschwindigkeit." }, { gleichung: "v = g : t", grund: "Die Geschwindigkeit wächst mit der Zeit: v = g · t." }, { gleichung: "v = g · t²", grund: "Die Zeit steht nicht im Quadrat. Beim freien Fall wächst $v$ linear mit $t$." }]),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
      antwortsatz: false,
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, FALLER);
    if (rng() < 0.6) {
      const h = pick(rng, x.h);
      return rechne({
        kontext: x.k, aufgabe: `${x.wer} fällt ${x.ort} und legt bis zum Boden ${zg(h, "m")} zurück. Rechne mit ${zg(9.81, "m/s²", "g")} und vernachlässige den Luftwiderstand. Wie lange dauert der Fall?`,
        gegeben: [G("h", "Fallhöhe", h, "m"), G("g", "Fallbeschleunigung", 9.81, "m/s²")], gesucht: ["t", "Fallzeit", "s", { units: ["s", "m", "m/s", "m/s²"] }],
        formel: F("h = ½ · g · t²", "g*t^2/2", ["h", "g", "t"], FH_FALSCH, "sqrt(2*h/g)", "Nach welcher Größe ist gefragt, und wie löst du die Formel nach ihr auf?"), antwort: "Der Fall dauert {wert}.",
      }, 2, rng);
    }
    const t = pick(rng, [1, 1.5, 2, 2.5, 3, 3.5, 4].filter((tt) => 4.905 * tt * tt <= x.max));
    const v = rund(9.81 * t, 3);
    return rechne({
      kontext: x.k, aufgabe: `${x.wer} fällt ${x.ort} und trifft mit ${zg(v, "m/s")} auf dem Boden auf. Rechne mit ${zg(9.81, "m/s²", "g")} und vernachlässige den Luftwiderstand. Wie lange dauerte der Fall?`,
      gegeben: [G("v", "Auftreffgeschwindigkeit", v, "m/s"), G("g", "Fallbeschleunigung", 9.81, "m/s²")], gesucht: ["t", "Fallzeit", "s", { units: ["s", "m", "m/s", "m/s²"] }],
      formel: F("v = g · t", "g*t", ["v", "g", "t"], FV_FALSCH, "v/g", "Nach welcher Größe ist gefragt, und wie stellst du die Formel nach ihr um?"), antwort: "Der Fall dauerte {wert}.",
    }, 2, rng);
  }
  if (rng() < 0.5) {
    const x = pick(rng, GRUBEN);
    const t = pick(rng, x.zeiten);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(t, "s")).replace(/\.$/, "")}; rechne mit ${zg(9.81, "m/s²", "g")}. Wie tief ist es?`,
      gegeben: [G("g", "Fallbeschleunigung", 9.81, "m/s²"), G("t", "Fallzeit", t, "s")], gesucht: ["h", "Tiefe", "m", { units: ["m", "m/s", "m/s²", "s"] }],
      formel: F("h = ½ · g · t²", "g*t^2/2", ["h", "g", "t"], FH_FALSCH), antwort: "Die Tiefe beträgt {wert}.",
    }, 3, rng);
  }
  const v0 = pick(rng, [2, 3, 5, 8, 10]);
  const w = pick(rng, [{ k: "Dach", t: "Ein Ball wird vom Dach", p: "Er", ts: [1] }, { k: "Brücke", t: "Ein Stein wird von einer Brücke", p: "Er", ts: [1, 2] }, { k: "Balkon", t: "Ein Schlüsselbund wird von einem Balkon", p: "Er", ts: [1, 2] }, { k: "Turm", t: "Eine Kugel wird von einem Turm", p: "Sie", ts: [2, 3] }]);
  const t = pick(rng, w.ts);
  if (rng() < 0.5) {
    return rechne({
      kontext: w.k, aufgabe: `${w.t} mit der Anfangsgeschwindigkeit ${zg(v0, "m/s")} senkrecht nach unten geworfen. ${w.p} braucht bis zum Boden ${zg(t, "s")}; rechne mit ${zg(9.81, "m/s²", "g")}. Wie hoch war der Abwurfpunkt?`,
      gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "m/s"), G("g", "Fallbeschleunigung", 9.81, "m/s²"), G("t", "Fallzeit", t, "s")], gesucht: ["h", "Höhe", "m", { units: ["m", "m/s", "m/s²", "s"] }],
      formel: F("h = v₀ · t + ½ · g · t²", "v₀*t+g*t^2/2", ["h", "v₀", "g", "t"], [{ gleichung: "h = ½ · g · t²", grund: "Es gibt eine Anfangsgeschwindigkeit. Der Weg dieser Anfangsgeschwindigkeit kommt dazu." }, { gleichung: "h = v₀ · t", grund: "Der Körper wird außerdem schneller. Der Weg durch die Beschleunigung kommt dazu." }, { gleichung: "h = v₀ + ½ · g · t²", grund: "Die Anfangsgeschwindigkeit wird mit der Zeit multipliziert, nicht addiert. So entsteht $v₀ \\cdot t$." }]),
      antwort: "Der Abwurfpunkt lag {wert} hoch.",
    }, 3, rng);
  }
  return rechne({
    kontext: w.k, aufgabe: `${w.t} mit der Anfangsgeschwindigkeit ${zg(v0, "m/s")} senkrecht nach unten geworfen. ${w.p} braucht bis zum Boden ${zg(t, "s")}; rechne mit ${zg(9.81, "m/s²", "g")}. Mit welcher Geschwindigkeit trifft ${w.p} auf?`,
    gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "m/s"), G("g", "Fallbeschleunigung", 9.81, "m/s²"), G("t", "Fallzeit", t, "s")], gesucht: ["v", "Auftreffgeschwindigkeit", "m/s", { units: ["m/s", "m", "m/s²", "km/h"] }],
    formel: F("v = v₀ + g · t", "v₀+g*t", ["v", "v₀", "g", "t"], [{ gleichung: "v = v₀ + ½ · g · t²", grund: "Das ist der Weg. Gesucht ist die Geschwindigkeit." }, { gleichung: "v = v₀ · g · t", grund: "Die Anfangsgeschwindigkeit kommt dazu, sie wird nicht mit $g$ malgenommen." }, { gleichung: "v = g · t", grund: "Hier fehlt die Anfangsgeschwindigkeit. Der Körper startet nicht aus der Ruhe." }]),
    antwort: "Die Auftreffgeschwindigkeit beträgt {wert}.",
  }, 3, rng);
}
export const kinFallFormeln: BlockDef = block("kin-fall-formeln", fallFormeln, { 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

function fallDiagramme(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const art = pick(rng, ["tv", "ts", "ta"] as const);
    if (art === "tv") {
      const tEnd = pick(rng, [4, 5, 6, 8, 10, 12]);
      const dia: Content = { t: "coord", xMax: tEnd, yMax: 10 * tEnd, xStep: 1, yStep: 10, xLabel: "Zeit in s", yLabel: "", yNumbers: true, lines: [{ points: [[0, 0], [tEnd, 10 * tEnd]] }] };
      const a = schritt("Der Graph gehört zu einem frei fallenden Stein. Welche Größe steht auf der senkrechten Achse?", [wahl(rng, "Die Geschwindigkeit in $\\mathsf{\\frac{m}{s}}$.", [
        { text: "Der Weg in $\\mathsf{m}$.", grund: "Dann wäre der Graph eine nach oben gebogene Parabel. Hier ist es eine Gerade." },
        { text: "Die Beschleunigung in $\\mathsf{\\frac{m}{s^{2}}}$.", grund: "Die Beschleunigung ist konstant. Ihr Graph wäre eine waagerechte Gerade." },
        { text: "Die Zeit in $\\mathsf{s}$.", grund: "Die Zeit steht auf der waagerechten Achse." },
      ])], "Was wächst beim freien Fall gleichmäßig mit der Zeit?", "Die Geschwindigkeit wächst gleichmäßig, also geradlinig. Der Graph zeigt $v$ über $t$.");
      const b = schritt("Welche Steigung hat die Gerade?", [{ t: "groesse", draw: { gap: "groesse", answer: 10, unit: "m/s²", unitMode: "any", label: "$m =$", units: ["m/s²", "m/s", "m", "s"], fehler: [{ value: 10 * tEnd, message: "Das ist die Geschwindigkeit am rechten Rand. Die Steigung ist der Unterschied nach oben durch den Unterschied nach rechts." }] } }], "Die Steigung ist der Unterschied nach oben durch den Unterschied nach rechts.", "In $1\\,\\mathsf{s}$ wächst die Geschwindigkeit um $10\\,\\mathsf{\\frac{m}{s}}$. Die Steigung ist $10\\,\\mathsf{\\frac{m}{s^{2}}}$, also $g$.");
      return { intro: [dia], steps: [a, b], context: "t-v-Diagramm" };
    }
    if (art === "ts") {
      const tAb = pick(rng, [1, 2, 3, 4]);
      const tEnd = tAb + pick(rng, [1, 2, 3]);
      const sAb = 5 * tAb * tAb;
      const dia: Content = { t: "coord", xMax: tEnd, yMax: Math.ceil((5 * tEnd * tEnd + 10) / 10) * 10, xStep: 1, yStep: 10, xLabel: "Zeit in s", yLabel: "", yNumbers: true, graphs: [{ fn: "5*x^2" }] };
      const a = schritt("Der Graph gehört zu einem frei fallenden Stein. Welche Größe steht auf der senkrechten Achse?", [wahl(rng, "Der Weg in $\\mathsf{m}$.", [
        { text: "Die Geschwindigkeit in $\\mathsf{\\frac{m}{s}}$.", grund: "Dann wäre der Graph eine Gerade. Hier ist es eine immer steiler werdende Kurve." },
        { text: "Die Beschleunigung in $\\mathsf{\\frac{m}{s^{2}}}$.", grund: "Die Beschleunigung ist konstant. Ihr Graph wäre eine waagerechte Gerade." },
        { text: "Die Zeit in $\\mathsf{s}$.", grund: "Die Zeit steht auf der waagerechten Achse." },
      ])], "Die Kurve wird immer steiler. Was bedeutet das für die Geschwindigkeit?", "Der Weg wächst mit dem Quadrat der Zeit. Der Graph zeigt $s$ über $t$.");
      const b = schritt(`Lies den Wert am Graphen ab. Wie weit ist der Stein nach $${tAb}\\,\\mathsf{s}$ gefallen?`, [{ t: "groesse", draw: { gap: "groesse", answer: sAb, unit: "m", unitMode: "any", label: "$s =$", units: ["m", "m/s", "s", "m/s²"], fehler: [{ value: 5 * tAb, message: "So weit wäre er bei gleichbleibender Geschwindigkeit. Der Weg wächst aber mit dem Quadrat der Zeit." }] } }], `Suche die Stelle $t = ${tAb}\\,\\mathsf{s}$ und lies den Wert der Kurve ab.`, `Bei $t = ${tAb}\\,\\mathsf{s}$ liegt der Graph bei $${sAb}\\,\\mathsf{m}$. Das passt zu $s = \\frac{1}{2} \\cdot 10\\,\\mathsf{\\frac{m}{s^{2}}} \\cdot (${tAb}\\,\\mathsf{s})^{2}$.`);
      return { intro: [dia], steps: [a, b], context: "t-s-Diagramm" };
    }
    const tEnd = pick(rng, [4, 6, 8, 10, 12]);
    const dia: Content = { t: "coord", xMax: tEnd, yMax: 20, xStep: 1, yStep: 5, xLabel: "Zeit in s", yLabel: "", yNumbers: true, hlines: [{ y: 10, solid: true }] };
    const a = schritt("Was zeigt der Graph für einen frei fallenden Stein?", [wahl(rng, "Die Beschleunigung bleibt konstant bei $10\\,\\mathsf{\\frac{m}{s^{2}}}$.", [
      { text: "Die Geschwindigkeit wächst gleichmäßig.", grund: "Dann wäre der Graph eine steigende Gerade durch den Ursprung." },
      { text: "Der Weg wächst mit dem Quadrat der Zeit.", grund: "Dann wäre der Graph eine nach oben gebogene Parabel." },
      { text: "Die Geschwindigkeit bleibt konstant.", grund: "Dann wäre der Graph ebenfalls waagerecht. Hier steht aber die Beschleunigung auf der senkrechten Achse." },
    ])], "Welche Kraft wirkt beim freien Fall, und was folgt daraus für die Beschleunigung?", "Die Fallbeschleunigung ist konstant. Deshalb ist der Graph eine waagerechte Gerade bei $g = 10\\,\\mathsf{\\frac{m}{s^{2}}}$.");
    const b = schritt("Welchen Wert liest du für die Fallbeschleunigung am Graphen ab?", [{ t: "groesse", draw: { gap: "groesse", answer: 10, unit: "m/s²", unitMode: "any", label: "$g =$", units: ["m/s²", "m/s", "m", "s"] } }], "Lies den Wert an der senkrechten Achse ab, auf dem die Gerade liegt.", "Die Gerade liegt bei $10\\,\\mathsf{\\frac{m}{s^{2}}}$. Das ist die Fallbeschleunigung $g$.");
    return { intro: [dia], steps: [a, b], context: "t-a-Diagramm" };
  }
  if (level === 2) {
    const t1 = pick(rng, [1, 2, 3]), k = pick(rng, [2, 3, 4]);
    const s1 = 5 * t1 * t1, s2 = s1 * k * k;
    const x = pick(rng, [{ k: "Stein", w: "Ein Stein fällt", p: "er" }, { k: "Kugel", w: "Eine Stahlkugel fällt", p: "sie" }, { k: "Tennisball", w: "Ein Ball fällt", p: "er" }, { k: "Apfel", w: "Ein Apfel fällt", p: "er" }, { k: "Münze", w: "Eine Münze fällt", p: "sie" }, { k: "Schlüssel", w: "Ein Schlüsselbund fällt", p: "er" }]);
    const tEnde = t1 * k + 1;
    const yRoh = 5 * tEnde * tEnde + 10;
    const yStep = [10, 20, 25, 50].find((st) => Math.ceil(yRoh / st) <= 40) ?? 50;
    const yMax = Math.ceil(yRoh / yStep) * yStep;
    const dia: Content = { t: "coord", xMax: tEnde, yMax, xStep: 1, yStep, xLabel: "Zeit in s", yLabel: "Weg in m", graphs: [{ fn: "5*x^2", label: "s(t)" }], points: [{ at: [t1, s1], label: `${s1} m` }] };
    return {
      intro: [...text(`${x.w} aus der Ruhe. Nach ${zg(t1, "s")} hat ${x.p} ${zg(s1, "m")} zurückgelegt (Rechnung mit $g = 10\\,\\mathsf{\\frac{m}{s^{2}}}$, ohne Luftwiderstand).`), dia],
      steps: [
        schritt(`Um welchen Faktor ist die Zeit nach ${zg(t1 * k, "s")} größer als ${zg(t1, "s")}, und um welchen Faktor ist dann der Weg größer?`, [wahl(rng, `Die Zeit ist ${k}-mal so groß, der Weg ${k * k}-mal so groß.`, [
          { text: `Die Zeit ist ${k}-mal so groß, der Weg auch ${k}-mal so groß.`, grund: `Der Weg wächst mit dem Quadrat der Zeit. Bei ${k}-facher Zeit wird er ${k * k}-mal so groß.` },
          { text: `Die Zeit ist ${k}-mal so groß, der Weg ${k + 1}-mal so groß.`, grund: "Der Weg wächst nicht linear mit der Zeit, sondern mit dem Quadrat der Zeit." },
          { text: `Die Zeit ist ${k * k}-mal so groß, der Weg ${k}-mal so groß.`, grund: "Zeit und Weg sind vertauscht. Die Zeit wächst mit dem Faktor, der Weg mit dem Quadrat." },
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
    kontext: x.k, aufgabe: `${x.w.replace("wird senkrecht", `wird mit ${zg(v0, "m/s")} senkrecht`)}; am höchsten Punkt ist die Geschwindigkeit null. Rechne mit ${zg(g, "m/s²", "g")} und ohne Luftwiderstand. Nach welcher Zeit erreicht ${x.p} ihn?`,
    gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "m/s"), G("g", "Fallbeschleunigung", g, "m/s²")], gesucht: ["t", "Zeit bis zum Umkehrpunkt", "s", { units: ["s", "m", "m/s", "m/s²"] }],
    formel: F("v₀ = g · t", "g*t", ["v₀", "g", "t"], [{ gleichung: "v₀ = g : t", grund: "Die Geschwindigkeit nimmt jede Sekunde um $10\\,\\mathsf{\\frac{m}{s}}$ ab, bis sie null ist. Teilst du dann oder nimmst du mal?" }, { gleichung: "v₀ = ½ · g · t²", grund: "Das ist die Formel für den Weg. Hier geht es um die Geschwindigkeit." }, { gleichung: "v₀ = g + t", grund: "Geschwindigkeit und Zeit werden nicht addiert. Um wie viel ändert sich die Geschwindigkeit in jeder Sekunde?" }], "v₀/g"),
    antwort: "Der Umkehrpunkt ist nach {wert} erreicht.",
  }, 3, rng);
  const tUm = rund(v0 / g, 3);
  const dia: Content = { t: "coord", xMax: Math.ceil(tUm) + 2, yMax: Math.ceil((v0 + 5) / 5) * 5, xStep: 1, yStep: 5, xLabelEvery: 99, xLabel: "Zeit in s", yLabel: "Geschwindigkeit in m/s", lines: [{ points: [[0, v0], [tUm, 0]], dots: true }] };
  gen.intro = [...(gen.intro ?? []), dia];
  const vorzeichen = schritt("Die Achse zeigt nach oben. Welches Vorzeichen hat die Beschleunigung beim Steigen und beim Fallen?", [wahl(rng, "Immer negativ ($a = -g$), auch am Umkehrpunkt.", [
    { text: "Beim Steigen negativ, beim Fallen positiv.", grund: "Die Gewichtskraft zeigt immer nach unten. Deshalb zeigt auch die Beschleunigung immer nach unten, also bei der Achse nach oben stets $a = -10\\,\\mathsf{\\frac{m}{s^{2}}}$." },
    { text: "Beim Steigen positiv, beim Fallen negativ.", grund: "Die Geschwindigkeit zeigt beim Steigen nach oben, die Beschleunigung aber immer nach unten." },
    { text: "Am Umkehrpunkt ist sie null.", grund: "Nur die Geschwindigkeit ist am Umkehrpunkt kurz null. Die Gewichtskraft wirkt weiter, die Beschleunigung bleibt $a = -g = -10\\,\\mathsf{\\frac{m}{s^{2}}}$." },
  ])], "Welche Richtung hat die Gewichtskraft, und wohin zeigt die Achse?", "Die Gewichtskraft zeigt immer nach unten. Bei einer Achse nach oben ist $a = -g$ während der ganzen Bewegung.");
  const formelSchritt = gen.steps.findIndex((s) => s.instruction.includes("Welche Formel"));
  gen.steps.splice(Math.max(0, formelSchritt + 1), 0, vorzeichen);
  return gen;
}
export const kinFallDiagramme: BlockDef = block("kin-fall-diagramme", fallDiagramme);

// ---------------------------------------------------------------------------

const KOERPER = [
  { n: "Erde", g: 9.81, auf: "der Erde" }, { n: "Mond", g: 1.62, auf: "dem Mond" }, { n: "Mars", g: 3.71, auf: "dem Mars" }, { n: "Jupiter", g: 24.8, auf: "Jupiter" },
  { n: "Venus", g: 8.87, auf: "der Venus" }, { n: "Pluto", g: 0.62, auf: "Pluto" }, { n: "Titan", g: 1.35, auf: "dem Saturnmond Titan" },
  { n: "Merkur", g: 3.7, auf: "dem Merkur" }, { n: "Io", g: 1.8, auf: "dem Jupitermond Io" }, { n: "Europa", g: 1.31, auf: "dem Jupitermond Europa" },
  { n: "Ganymed", g: 1.43, auf: "dem Jupitermond Ganymed" }, { n: "Ceres", g: 0.28, auf: "dem Zwergplaneten Ceres" },
];
const ORTSFAKTOR_BEGR: Frage[] = [
  { kontext: "Fallzeit", frage: "Ein Astronaut lässt auf dem Mond einen Hammer fallen. Der Fall dauert länger als auf der Erde. Warum?", richtig: "Der Mond zieht schwächer an. Die Fallbeschleunigung ist kleiner, deshalb wird der Hammer langsamer schneller.", falsche: [
    { text: "Auf dem Mond hat der Hammer weniger Masse, deshalb fällt er langsamer.", grund: "Die Masse eines Körpers bleibt gleich, egal wo er ist. Außerdem hängt die Fallbeschleunigung nicht von der Masse ab." },
    { text: "Auf dem Mond wirkt Luftwiderstand und bremst den Hammer.", grund: "Der Mond hat praktisch keine Atmosphäre. Es gibt dort keinen Luftwiderstand." },
    { text: "Auf dem Mond fällt der Hammer nicht frei.", grund: "Der Hammer fällt frei, weil nur die Gewichtskraft des Mondes wirkt. Er wird nur langsamer beschleunigt." },
    { text: "Der Hammer wird auf dem Mond von der Erde gehalten.", grund: "Die Anziehung der Erde ist in dieser Entfernung viel zu schwach. Der Mond bestimmt die Bewegung." },
  ], hinweis: "Wovon hängt die Fallbeschleunigung ab?", erklaerung: "Der Mond hat weniger Masse und einen kleineren Radius als die Erde. Seine Fallbeschleunigung ist etwa ein Sechstel von der der Erde." },
  { kontext: "Federwaage", frage: "Auf dem Mond zeigt eine Federwaage für einen Stein weniger an als auf der Erde. Was hat sich geändert?", richtig: "Die Gewichtskraft, denn sie hängt vom Ortsfaktor ab. Die Masse des Steins bleibt gleich.", falsche: [
    { text: "Die Masse des Steins, denn auf dem Mond ist weniger Stoff im Stein.", grund: "Die Masse ist die Menge an Stoff und bleibt überall gleich." },
    { text: "Die Masse und die Gewichtskraft, beide hängen vom Ort ab.", grund: "Nur die Gewichtskraft hängt vom Ort ab. Die Masse bleibt gleich." },
    { text: "Nichts, die Federwaage ist nur falsch geeicht.", grund: "Die Federwaage misst die Gewichtskraft. Die ist auf dem Mond wirklich kleiner." },
    { text: "Die Dichte des Steins, denn auf dem Mond ist er lockerer.", grund: "Die Dichte ist eine Eigenschaft des Materials. Sie ändert sich auf dem Mond nicht." },
  ], hinweis: "Die Federwaage misst eine Kraft. Welche?", erklaerung: "Die Federwaage zeigt die Gewichtskraft $F_G = m \\cdot g$. Auf dem Mond ist $g$ kleiner, $m$ bleibt gleich." },
  { kontext: "Äquator", frage: "Am Äquator ist die Fallbeschleunigung etwas kleiner als an den Polen. Welche Begründung stimmt?", richtig: "Am Äquator ist man weiter vom Erdmittelpunkt entfernt und bewegt sich wegen der Erddrehung auf einem großen Kreis. Ein Teil der Anziehung wird für die Kreisbewegung gebraucht.", falsche: [
    { text: "Am Äquator ist die Luft wärmer und trägt den Körper.", grund: "Warme Luft trägt nur bei Auftrieb. Der Unterschied kommt von der Form der Erde und ihrer Drehung." },
    { text: "Am Äquator ist die Masse des Körpers kleiner.", grund: "Die Masse bleibt überall gleich. Nur die Fallbeschleunigung ist etwas kleiner." },
    { text: "Am Äquator wirkt der Luftwiderstand stärker.", grund: "Der Luftwiderstand hängt von Form und Geschwindigkeit ab, nicht vom Ort auf der Erde." },
    { text: "Am Äquator ist die Gewichtskraft größer, weil man dort mehr Masse hat.", grund: "Die Masse bleibt gleich. Am Äquator ist die Gewichtskraft sogar etwas kleiner." },
    { text: "Am Äquator zieht die Sonne stärker.", grund: "Die Anziehung der Sonne ist viel schwächer als die der Erde. Sie erklärt den Unterschied nicht." },
  ], hinweis: "Denke an die Erdform und an die Drehung der Erde um ihre Achse.", erklaerung: "Die Erde ist am Äquator etwas dicker, und durch die Drehung bewegen sich die Körper auf einem großen Kreis. Beides verkleinert $g$." },
  { kontext: "Höhe", frage: "Auf einem hohen Berg ist die Fallbeschleunigung etwas kleiner als auf Meereshöhe. Warum?", richtig: "Der Abstand zum Erdmittelpunkt ist größer, die Anziehung nimmt mit dem Abstand ab.", falsche: [
    { text: "Die Luft ist dünner und bremst weniger, deshalb fällt man langsamer.", grund: "Weniger Luftwiderstand würde schneller machen, nicht langsamer." },
    { text: "Die Masse der Körper wird kleiner.", grund: "Die Masse bleibt gleich. Nur die Anziehung nimmt mit dem Abstand ab." },
    { text: "Berge schirmen die Schwerkraft ab.", grund: "Die Schwerkraft lässt sich nicht abschirmen. Sie nimmt nur mit dem Abstand ab." },
    { text: "Auf dem Berg ist die Masse des Körpers kleiner.", grund: "Die Masse bleibt gleich. Der Abstand zum Erdmittelpunkt ist größer." },
    { text: "Auf dem Berg wirkt die Anziehung des Mondes stärker.", grund: "Die Anziehung des Mondes ist viel zu schwach. Der Unterschied kommt vom größeren Abstand zum Erdmittelpunkt." },
  ], hinweis: "Wovon hängt die Anziehung der Erde ab?", erklaerung: "Je weiter vom Erdmittelpunkt entfernt, desto kleiner die Anziehung und damit $g$." },
  { kontext: "Mond", frage: "Auf dem Mond ist $g$ nur etwa ein Sechstel so groß wie auf der Erde. Welche Aussage passt?", richtig: "Der Mond hat weniger Masse und ist kleiner als die Erde, deshalb zieht er Körper weniger stark an.", falsche: [
    { text: "Auf dem Mond fehlt die Luft, deshalb ist $g$ kleiner.", grund: "Der Luftwiderstand bremst, er ändert aber nicht die Fallbeschleunigung." },
    { text: "Auf dem Mond sind alle Körper leichter, weil ihre Masse kleiner ist.", grund: "Die Masse bleibt gleich. Leichter sind sie, weil die Gewichtskraft kleiner ist." },
    { text: "Der Mond dreht sich langsamer.", grund: "Die Drehung ändert $g$ kaum. Entscheidend sind Masse und Größe des Mondes." },
    { text: "Der Mond dreht sich schneller als die Erde.", grund: "Die Drehung ist nicht der Grund. Entscheidend sind Masse und Größe des Mondes." },
    { text: "Auf dem Mond sind Körper leichter, weil dort Vakuum herrscht.", grund: "Vakuum macht Körper nicht leichter. Die kleinere Gewichtskraft kommt von der kleineren Anziehung." },
  ], hinweis: "$g$ hängt von der Masse und der Größe des Himmelskörpers ab.", erklaerung: "Die Anziehung wird von Masse und Radius des Himmelskörpers bestimmt. Die Masse eines Körpers bleibt überall gleich, nur seine Gewichtskraft ändert sich." },
  { kontext: "Pol", frage: "Ein Körper hat die Masse 10 kg. Wie ändert sich seine Masse, wenn er zum Mond gebracht wird?", richtig: "Die Masse bleibt 10 kg, die Gewichtskraft wird kleiner.", falsche: [
    { text: "Die Masse wird kleiner, die Gewichtskraft bleibt.", grund: "Die Masse bleibt gleich. Die Gewichtskraft wird kleiner, weil $g$ kleiner ist." },
    { text: "Die Masse und die Gewichtskraft werden kleiner.", grund: "Nur die Gewichtskraft wird kleiner. Die Masse ist überall gleich." },
    { text: "Die Masse bleibt 10 kg und die Gewichtskraft bleibt auch gleich.", grund: "Die Gewichtskraft hängt von $g$ ab. Auf dem Mond ist $g$ kleiner, also auch die Gewichtskraft." },
    { text: "Die Masse wird größer, weil der Mond weniger Anziehung hat.", grund: "Weniger Anziehung ändert die Masse nicht. Die Masse bleibt 10 kg." },
    { text: "Die Masse verschwindet, weil auf dem Mond alles schwerelos ist.", grund: "Auf dem Mond ist nichts schwerelos. Die Masse bleibt 10 kg, nur die Gewichtskraft ist kleiner." },
  ], hinweis: "Masse und Gewichtskraft sind verschiedene Größen.", erklaerung: "Die Masse beschreibt, wie viel Stoff der Körper enthält. Die Gewichtskraft ist $F_G = m \\cdot g$ und hängt vom Ort ab." },
];
function fallOrtsfaktor(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = pick(rng, KOERPER.filter((b) => ["Mond", "Mars", "Merkur", "Io", "Europa", "Titan"].includes(b.n)));
    const t = 2;
    const h = rund((k.g * t * t) / 2, 2);
    const g = rund((2 * h) / (t * t), 2);
    const ks = shuffled(rng, [k, ...sample(rng, KOERPER.filter((b) => b.n !== k.n), 3)]);
    const tab = tabelle(["Himmelskörper", "Fallbeschleunigung $g$ in $\\mathsf{\\frac{m}{s^{2}}}$"], ks.map((b) => [[b.n], [String(b.g).replace(".", ",")]]), true);
    return {
      intro: [...text(`Auf ${k.auf} lässt ein Astronaut einen Stein aus ${zg(h, "m")} Höhe fallen. Eine Lichtschranke misst die Fallzeit ${zg(t, "s")}.`), tab],
      steps: [
        schritt("Berechne aus den Messwerten die Fallbeschleunigung.", [{ t: "groesse", draw: { gap: "groesse", answer: g, unit: "m/s²", unitMode: "any", label: "$g =$", units: ["m/s²", "m/s", "m", "s"], fehler: [{ value: rund(h / (t * t), 2), message: "Der Faktor 2 fehlt. Stelle $h = \\frac{1}{2} \\cdot g \\cdot t^{2}$ nach $g$ um." }] } }], "Stelle $h = \\frac{1}{2} \\cdot g \\cdot t^{2}$ nach $g$ um.", `$g = \\frac{2 \\cdot h}{t^{2}} = \\frac{2 \\cdot ${dez(h)}\\,\\mathsf{m}}{(${t}\\,\\mathsf{s})^{2}} = ${dez(g)}\\,\\mathsf{\\frac{m}{s^{2}}}$`),
        schritt("Welcher Himmelskörper in der Tabelle ist es?", [wahl(rng, k.n, ks.filter((b) => b !== k).map((b) => ({ text: b.n, grund: `„${b.n}“ hat ${String(b.g).replace(".", ",")} m/s². Dein berechneter Wert ist ${String(g).replace(".", ",")} m/s².` })))], "Was fällt dir auf, wenn du den berechneten Wert mit der Tabelle vergleichst?", `${k.n} hat eine Fallbeschleunigung von ${String(k.g).replace(".", ",")} m/s².`),
      ],
      context: "Tabelle",
    };
  }
  if (level === 2) {
    const k = pick(rng, KOERPER.filter((b) => ["Mond", "Mars", "Pluto", "Titan", "Venus", "Merkur", "Io", "Europa", "Ganymed", "Ceres"].includes(b.n)));
    const h = pick(rng, [1, 1.5, 2, 5, 10]);
    const w = pick(rng, [{ k: "Astronaut", t: `Ein Astronaut lässt auf ${k.auf} einen Hammer aus ${zg(h, "m")} Höhe fallen.` }, { k: "Roboter", t: `Ein Landeroboter lässt auf ${k.auf} ein Messgerät aus ${zg(h, "m")} Höhe fallen.` }]);
    return rechne({
      kontext: w.k, aufgabe: `${w.t} Auf diesem Himmelskörper beträgt die Fallbeschleunigung ${zg(k.g, "m/s²", "g")}; vernachlässige eine Atmosphäre. Wie lange dauert der Fall?`,
      gegeben: [G("h", "Fallhöhe", h, "m"), G("g", "Fallbeschleunigung", k.g, "m/s²")], gesucht: ["t", "Fallzeit", "s", { units: ["s", "m", "m/s", "m/s²"] }],
      formel: F("h = ½ · g · t²", "g*t^2/2", ["h", "g", "t"], [{ gleichung: "h = g · t²", grund: "Der Faktor ½ fehlt." }, { gleichung: "h = ½ · g · t", grund: "Die Zeit muss im Quadrat stehen." }, { gleichung: "h = ½ · g · t² + v₀ · t", grund: "Der Körper startet aus der Ruhe, also ist $v_0 = 0$. Der Term $v_0 \\cdot t$ fällt weg." }], "sqrt(2*h/g)"),
      antwort: "Die Fallzeit beträgt {wert}.",
    }, 2, rng);
  }
  const tE = pick(rng, [1, 1.5, 2]);
  const tM = rund(tE * Math.sqrt(6), 2);
  const f = frage(ORTSFAKTOR_BEGR, rng);
  const erst = schritt(`Ein Stein fällt auf der Erde aus der Ruhe und braucht dafür ${zg(tE, "s")}. Auf dem Mond ist die Fallbeschleunigung etwa ein Sechstel so groß. Wie lange braucht derselbe Stein auf dem Mond für dieselbe Fallhöhe?`, [{ t: "groesse", draw: { gap: "groesse", answer: tM, unit: "s", unitMode: "any", label: "$t_{Mond} =$", units: ["s", "m", "m/s", "m/s²"] } }], "Aus $h = \\frac{1}{2} \\cdot g \\cdot t^{2}$ folgt $t \\sim \\frac{1}{\\sqrt{g}}$. Ein Sechstel von $g$ bedeutet $\\sqrt{6}$-mal so lange.", `$t_{Mond} = ${dez(tE)}\\,\\mathsf{s} \\cdot \\sqrt{6} \\approx ${dez(tM)}\\,\\mathsf{s}$`);
  return { intro: f.intro, steps: [erst, ...f.steps], context: f.context ?? "Vergleich" };
}
export const kinFallOrtsfaktor: BlockDef = block("kin-fall-ortsfaktor", fallOrtsfaktor, { 1: "wtr", 2: "wtr" });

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
      formel: F("h = ½ · g · t²", "g*t^2/2", ["h", "g", "t"], [{ gleichung: "h = g · t²", grund: "Der Faktor ½ fehlt." }, { gleichung: "h = ½ · g · t", grund: "Die Zeit steht im Quadrat." }, { gleichung: "h = g : t²", grund: "Der Faktor 2 fehlt. Was wird beim Umstellen aus dem ½ in $h = \\frac{1}{2} \\cdot g \\cdot t^{2}$?" }], "2*h/t^2"),
      antwort: "Aus der Messung ergibt sich die Fallbeschleunigung {wert}.",
    }, 1, rng);
  }
  const x = pick(rng, [{ k: "Stahlkugel", t: "Eine Stahlkugel fällt aus verschiedenen Höhen. Für jede Höhe misst eine Lichtschranke die Fallzeit." }, { k: "Tischtennisball", t: "Ein schwerer Ball fällt aus verschiedenen Höhen. Eine Lichtschranke misst jede Fallzeit." }, { k: "Hörsaal", t: "In einem Fallturm fällt eine Kugel aus verschiedenen Höhen. Eine Lichtschranke misst jede Fallzeit." }]);
  const m = messreihe({
    aufgabe: `${x.t} Bestimme aus den Messwerten die Fallbeschleunigung.`, stufe: level === 2 ? 2 : 3, x: { symbol: "t", name: "Zeit", einheit: "s" }, y: { symbol: "h", name: "Höhe", einheit: "m" },
    xs: [0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4], modell: "quadratisch", params: [gTrue], punkteSelbst: level === 2 ? 0 : 2, steigung: { einheit: "m/s²", units: ["m/s²", "m/s", "m", "s²"] },
    ergebnis: { symbol: "g", name: "Fallbeschleunigung", einheit: "m/s²", aus: (steigung) => 2 * steigung, formel: "$g = 2 \\cdot m$" },
    deutung: { frage: "Was bedeutet die Steigung der Ausgleichsgeraden?", richtig: "Die Steigung ist die Hälfte der Fallbeschleunigung, denn es gilt $h = \\frac{1}{2} \\cdot g \\cdot t^{2}$.", falsch: [
      { text: "Die Steigung ist die Geschwindigkeit der Kugel beim Aufprall, also der Wert an der Hochachse beim letzten Messpunkt.", grund: "Die Geschwindigkeit wächst mit der Zeit. Hier steht die Höhe über dem Quadrat der Zeit." },
      { text: "Die Steigung ist die Fallhöhe.", grund: "Die Fallhöhe ist ein einzelner Messwert, keine Steigung." },
      { text: "Die Steigung ist die Fallzeit.", grund: "Die Zeit steht auf der waagerechten Achse." },
    ] },
  }, rng);
  return aus(m, x.k);
}
export const kinFallMessreihe: BlockDef = block("kin-fall-messreihe", fallMessreihe, { 1: "wtr", 2: "wtr", 3: "wtr" });

// ===========================================================================

/** Kraftmesser ablesen wird in Kapitel 2 gebraucht (dyn-federkraft); hier nur der Verweis, damit der Import bleibt */
export const _skala = skalaAblesen;

export const kinBlocksA: BlockDef[] = [
  kinGroessenEinheiten, kinBezugssystem, kinStroboskop, kinVKonstant, kinTsDiagramm, kinTvFlaeche, kinDiagrammUmwandelnKonst, kinBegegnung, kinBezugssystemwechsel,
  kinMittlereMomentane, kinADefinition, kinTvSteigung, kinDiagrammUmwandeln, kinGleichmaessigFormeln, kinBremsweg, kinBeschleunigungAuswerten,
  kinFallIdealisierung, kinFallFormeln, kinFallDiagramme, kinFallOrtsfaktor, kinFallMessreihe,
];
void nl; void ({} as Content);
