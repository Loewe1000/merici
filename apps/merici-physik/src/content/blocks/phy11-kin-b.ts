// Physik Jahrgang 11, Kapitel 1 „Bewegungen“, Abschnitte 1.5 bis 1.8 (Katalog: catalog-physik11.ts, Plan: docs/physik/plan/KATALOG-JG11.md).
// Blöcke: kin-vektor-addieren, kin-ueberlagerung, kin-komponenten-betrag, kin-wurf-zerlegen, kin-wurf-rechnen, kin-kreis-groessen,
// kin-kreis-bahngeschwindigkeit, kin-kreis-winkel, kin-kreis-vergleich, kin-zentripetal-richtung, kin-zentripetal-rechnen, kin-zentripetal-abhaengigkeit.
// kin-wurf-bahn steht in phy11-wurf-bahn.ts und wird in phy11-kin.ts eingehängt.
import { einheitUmrechnen } from "../physik/rechenformate";
import { vektorMath } from "../physik/pfeile";
import { groesseMath } from "../physik/formelLatex";
import { zahlText, zg, zuordnen } from "../physik/formatkit";
import { keyless } from "@schule/luecken/src/content/helpers";
import type { BlockDef, Content, KraftGap, KraftSzene, Level, Rng, SketchContent, TermGap } from "../types";
import { block, F, faktorFrage, frage, G, mathify, pick, rechne, rund, sample, schritt, text, wahl, type Frage, type Gen, type GgfraFalsch, type Zusammenhang } from "./phy11-util";

const dez = (x: number) => String(rund(x, 6)).replace(".", "{,}");
const deg = (rad: number) => (rad * 180) / Math.PI;
const vm = vektorMath;
/** falsche Option mit Grund, der die gewählte Option nennt (Leitlinie 23) */
const falsch = (text: string, warum: string): { text: string; grund: string } => ({ text, grund: `„${text}“ ${warum}` });

// ===========================================================================
// 1.5 Bewegung in der Ebene

/** Szenen für Stufe 1 (Zeichnen): Werte in Kästchen, 1 Kästchen entspricht 1 m/s */
const VEKTOR_S1 = [
  { k: "Boot im Fluss", t: (a: string, b: string) => `Ein Boot fährt mit ${a} quer zur Strömung nach rechts. Die Strömung treibt es mit ${b} nach oben (im Bild).`, a: [2, 3, 4, 5, 6], b: [1, 2, 3] },
  { k: "Kanu", t: (a: string, b: string) => `Ein Kanu fährt mit ${a} quer zum Ufer nach rechts. Die Strömung treibt es mit ${b} nach oben (im Bild).`, a: [2, 3, 4], b: [1, 2] },
  { k: "Schwimmerin", t: (a: string, b: string) => `Eine Schwimmerin schwimmt mit ${a} quer über den Fluss nach rechts. Die Strömung trägt sie mit ${b} nach oben (im Bild).`, a: [1, 2], b: [1, 2] },
  { k: "Fähre", t: (a: string, b: string) => `Eine Fähre fährt mit ${a} nach rechts. Der Wind treibt sie mit ${b} nach oben (im Bild).`, a: [3, 4, 5, 6], b: [1, 2, 3] },
  { k: "Drohne", t: (a: string, b: string) => `Eine Drohne fliegt mit ${a} nach rechts und steigt gleichzeitig mit ${b} nach oben.`, a: [3, 4, 5, 6], b: [2, 3, 4] },
];

/** Szenen für Stufe 2: pythagoreische Tripel mit szeneneigener Skala */
const VEKTOR_S2 = [
  { k: "Boot im Fluss", t: (a: string, b: string) => `Ein Boot fährt mit ${a} quer zur Strömung nach rechts. Die Strömung treibt es mit ${b} nach oben (im Bild).`, skala: 1, trips: [[3, 4], [6, 8], [5, 12], [8, 15], [9, 12]] as [number, number][] },
  { k: "Fähre", t: (a: string, b: string) => `Eine Fähre fährt mit ${a} nach rechts. Der Wind treibt sie mit ${b} nach oben (im Bild).`, skala: 1, trips: [[3, 4], [6, 8], [8, 15], [5, 12]] as [number, number][] },
  { k: "Drohne", t: (a: string, b: string) => `Eine Drohne fliegt mit ${a} nach rechts und steigt gleichzeitig mit ${b} nach oben.`, skala: 1, trips: [[3, 4], [6, 8], [5, 12], [9, 12], [12, 16]] as [number, number][] },
  { k: "Kanu", t: (a: string, b: string) => `Ein Kanu fährt mit ${a} quer zum Ufer nach rechts. Die Strömung treibt es mit ${b} nach oben (im Bild).`, skala: 0.5, trips: [[3, 4], [6, 8], [5, 12], [8, 15]] as [number, number][] },
  { k: "Schwimmerin", t: (a: string, b: string) => `Eine Schwimmerin schwimmt mit ${a} quer über den Fluss nach rechts. Die Strömung trägt sie mit ${b} nach oben (im Bild).`, skala: 0.25, trips: [[3, 4], [6, 8], [5, 12], [8, 15]] as [number, number][] },
];

function gwKraft(ziele: KraftGap["ziele"], masstab: string, extra: Partial<KraftGap> = {}): KraftGap {
  return { gap: "kraftpfeile", modus: "zeichnen", ziele, masstab, ...extra };
}
const TRIPEL: [number, number, number][] = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25], [20, 21, 29], [4, 3, 5], [12, 5, 13], [15, 8, 17]];

/** Winkelschritt: tan(α) = Gegenkathete durch Ankathete, Winkel in Grad (Eingabe mit Einheit °) */
function winkelSchritt(anweisung: string, winkel: number, label: string, hinweis: string, erklaerung: string): ReturnType<typeof schritt> {
  return schritt(anweisung, [
    { t: "groesse", draw: { gap: "groesse", answer: rund(winkel, 6), unit: "°", unitMode: "exact", relTolerance: 0.012, label, units: ["°", "rad", "m/s", "s"] } },
  ], hinweis, erklaerung);
}

function vektorAddieren(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, VEKTOR_S1);
    const a = pick(rng, x.a), b = pick(rng, x.b);
    const start: [number, number] = [2, 2];
    const masstab = `1 Kästchen entspricht ${groesseMath("1", "m/s")}`;
    const szene: KraftSzene = {
      breite: 10, hoehe: 7, masstab: { je: 1, einheit: "m/s" }, koerper: [{ art: "kugel", x: start[0], y: start[1], b: 0.8 }],
      pfeile: [{ name: "v_1", von: start, dx: a, dy: 0, farbe: 1 }, { name: "v_2", von: start, dx: 0, dy: b, farbe: 3 }], hilfslinien: "parallelogramm", punkte: [start],
    };
    return {
      intro: text(x.t(zg(a, "m/s"), zg(b, "m/s"))),
      steps: [schritt(`Zeichne die Gesamtgeschwindigkeit ${vm("v_res")} als Pfeil. Tippe den Angriffspunkt an und ziehe die Spitze.`, [
        { t: "kraftpfeile", szene, draw: gwKraft([{ name: "v_res", von: start, dx: a, dy: b }], masstab) },
      ], `Welche Figur bilden die beiden Pfeile, und wo liegt ihre Summe?`, `${vm("v_res")} beginnt am Angriffspunkt und endet an der gegenüberliegenden Ecke des Rechtecks: ${a} Kästchen nach rechts und ${b} Kästchen nach oben.`)],
      context: x.k,
    };
  }
  if (level === 2) {
    const x = pick(rng, VEKTOR_S2);
    const [p, q] = pick(rng, x.trips);
    const v1 = rund(p * x.skala, 6), v2 = rund(q * x.skala, 6);
    const gen = rechne({
      kontext: x.k, aufgabe: `${x.t(zg(v1, "m/s"), zg(v2, "m/s")).replace(/\.$/, "")}; beide Bewegungen stehen senkrecht aufeinander. Wie groß ist die Gesamtgeschwindigkeit, und welchen Winkel schließt sie mit ${vm("v_1")} ein?`,
      gegeben: [G("v₁", "Geschwindigkeit 1", v1, "m/s"), G("v₂", "Geschwindigkeit 2", v2, "m/s")],
      gesucht: ["v", "Gesamtgeschwindigkeit", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
      formel: F("v = sqrt(v₁² + v₂²)", "sqrt(v₁^2+v₂^2)", ["v", "v₁", "v₂"], [
        { gleichung: "v = v₁ + v₂", grund: "Nur wenn beide Pfeile in dieselbe Richtung zeigen, darfst du die Beträge addieren. Bei einem rechten Winkel gilt der Satz des Pythagoras." },
        { gleichung: "v = v₁² + v₂²", grund: "Aus der Summe der Quadrate musst du noch die Wurzel ziehen." },
        { gleichung: "v = sqrt(v₁² + v₂² + 2 · v₁ · v₂)", grund: "Das ist die Formel für zwei gleich gerichtete Pfeile. Hier stehen die Geschwindigkeiten senkrecht aufeinander, der Winkelterm fällt weg." },
      ], undefined, "Die beiden Geschwindigkeiten stehen senkrecht aufeinander. Welcher Satz verbindet die Seiten eines rechtwinkligen Dreiecks?"),
      antwort: "Die Gesamtgeschwindigkeit beträgt {wert}.",
    }, 2, rng);
    const winkel = deg(Math.atan(v2 / v1));
    gen.steps.push(winkelSchritt(`Berechne den Winkel α zwischen ${vm("v_res")} und ${vm("v_1")} in Grad.`, winkel, "$\\alpha =$", "Welche Winkelfunktion verbindet Gegenkathete und Ankathete?", `$\\tan(\\alpha) = \\frac{${dez(v2)}}{${dez(v1)}}$, also $\\alpha = ${dez(rund(winkel, 4))}^{\\circ}$.`));
    return gen;
  }
  // Stufe 3: echtes Addieren zweier Geschwindigkeiten mit einem Winkel dazwischen (Kosinussatz)
  const x = pick(rng, [
    { k: "Boot", t: (v1: string, v2: string, a: string) => `Ein Boot fährt mit ${v1}, die Strömung fließt mit ${v2} unter dem Winkel ${a} dazu.`, v1: [4, 6, 8], v2: [3, 5, 6], w: [60, 120] },
    { k: "Drohne", t: (v1: string, v2: string, a: string) => `Eine Drohne fliegt mit ${v1} nach rechts, ein Seitenwind weht mit ${v2} unter dem Winkel ${a} dazu.`, v1: [5, 6, 8], v2: [3, 4, 5], w: [60, 120] },
    { k: "Fähre", t: (v1: string, v2: string, a: string) => `Eine Fähre fährt mit ${v1}, der Wind treibt sie mit ${v2} unter dem Winkel ${a} dazu.`, v1: [4, 5, 6], v2: [2, 3, 4], w: [60, 120] },
    { k: "Kanu", t: (v1: string, v2: string, a: string) => `Ein Kanu fährt mit ${v1}, die Strömung fließt mit ${v2} unter dem Winkel ${a} dazu.`, v1: [2, 3, 4], v2: [1, 2, 3], w: [60, 120] },
  ]);
  const v1 = pick(rng, x.v1), v2 = pick(rng, x.v2), alpha = pick(rng, x.w);
  const gen = rechne({
    kontext: x.k, aufgabe: `${x.t(zg(v1, "m/s"), zg(v2, "m/s"), zg(alpha, "°", "α"))} Runde auf 3 gültige Ziffern. Wie groß ist der Betrag der Gesamtgeschwindigkeit?`,
    gegeben: [G("v₁", "Geschwindigkeit 1", v1, "m/s"), G("v₂", "Geschwindigkeit 2", v2, "m/s"), G("α", "Winkel zwischen den Geschwindigkeiten", alpha, "°")],
    gesucht: ["v", "Betrag der Gesamtgeschwindigkeit", "m/s", { units: ["m/s", "km/h", "m", "s"], stellen: 3 }],
    formel: F("v = sqrt(v₁² + v₂² + 2 · v₁ · v₂ · cos(α))", "sqrt(v₁^2+v₂^2+2*v₁*v₂*cos(α))", ["v", "v₁", "v₂", "α"], [
      { gleichung: "v = v₁ + v₂", grund: "Nur bei 0° zeigen beide Pfeile in dieselbe Richtung. Hier schließen sie einen Winkel ein." },
      { gleichung: "v = sqrt(v₁² + v₂²)", grund: "Das gilt nur bei 90°. Hier steht der Winkel α in der Formel." },
      { gleichung: "v = sqrt(v₁² + v₂² − 2 · (v₁ · v₂ · cos(α)))", grund: "Das ist die Differenz der Geschwindigkeiten. Hier werden sie addiert." },
    ], undefined, "Wie lang ist die Diagonale im Kräfteparallelogramm, wenn die beiden Seiten den Winkel α einschließen?"),
    antwort: "Die Gesamtgeschwindigkeit beträgt {wert}.",
    umrechnen: false,
  }, 3, rng);
  gen.steps.push(schritt("Welche Aussage beschreibt die Summe?", [wahl(rng, "Sie ist kleiner als $v_1 + v_2$, weil die Pfeile nicht gleich gerichtet sind.", [
    falsch("Sie ist größer als $v_1 + v_2$, weil beide Geschwindigkeiten immer voll wirken.", "verwechselt die Diagonale mit der Summe der Beträge. Bei einem Winkel zwischen 0° und 180° ist die Diagonale kürzer."),
    falsch("Sie ist gleich $v_1 + v_2$, weil die Beträge addiert werden.", "addiert die Beträge, obwohl die Pfeile verschiedene Richtungen haben."),
    falsch("Sie ist gleich der größeren der beiden Geschwindigkeiten.", "lässt die zweite Geschwindigkeit ganz weg. Beide tragen zur Summe bei."),
  ])], "Wie groß wäre die Summe, wenn beide Pfeile in dieselbe Richtung zeigen?", "Bei einem Winkel zwischen 0° und 180° ist die Diagonale kürzer als die Summe der beiden Seiten."));
  return gen;
}
export const kinVektorAddieren: BlockDef = block("kin-vektor-addieren", vektorAddieren, { 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

const UEBER = [
  { k: "Fluss", wer: "Ein Boot", pron: "es", ort: "einen Fluss", str: "Strömung", vB: [2, 3, 4, 5], vS: [0.5, 1, 1.5, 2, 3], trips: [[5, 3, 4], [10, 6, 8], [13, 5, 12]] as [number, number, number][], kurs: "Es hält den Bug immer genau quer zum Ufer.", kursSchraeg: "Es hält den Bug schräg gegen die Strömung." },
  { k: "Kanal", wer: "Ein Kanu", pron: "es", ort: "einen Kanal", str: "Strömung", vB: [1.5, 2, 2.5, 3], vS: [0.5, 1, 1.5], trips: [[2.5, 1.5, 2], [2, 1.2, 1.6], [1, 0.6, 0.8]] as [number, number, number][], kurs: "Es hält den Bug immer genau quer zum Ufer.", kursSchraeg: "Es hält den Bug schräg gegen die Strömung." },
  { k: "Schwimmerin", wer: "Eine Schwimmerin", pron: "sie", ort: "einen Fluss", str: "Strömung", vB: [1, 1.2, 1.5], vS: [0.5, 0.8, 1], trips: [[1, 0.6, 0.8], [1.5, 0.9, 1.2]] as [number, number, number][], kurs: "Sie schwimmt immer genau quer zum Ufer.", kursSchraeg: "Sie schwimmt schräg gegen die Strömung." },
  { k: "Fähre", wer: "Eine Fähre", pron: "sie", ort: "einen Fluss", str: "Strömung", vB: [3, 4, 5], vS: [0.5, 1, 1.5], trips: [[5, 4, 3], [5, 3, 4]] as [number, number, number][], kurs: "Sie hält den Bug immer genau quer zum Ufer.", kursSchraeg: "Sie hält den Bug schräg gegen die Strömung." },
  { k: "Motorboot", wer: "Ein Motorboot", pron: "es", ort: "einen Fluss", str: "Strömung", vB: [4, 5, 6, 8], vS: [1, 1.5, 2, 3], trips: [[10, 6, 8], [13, 5, 12]] as [number, number, number][], kurs: "Es hält den Bug immer genau quer zum Ufer.", kursSchraeg: "Es hält den Bug schräg gegen die Strömung." },
];
function ueberlagerung(level: Level, rng: Rng): Gen {
  const x = pick(rng, UEBER);
  if (level === 1) {
    const vB = pick(rng, x.vB), t = pick(rng, [10, 20, 25, 30, 40, 50]), d = rund(vB * t, 6);
    return rechne({
      kontext: x.k, aufgabe: `${x.wer} soll ${x.ort} der Breite ${zg(d, "m")} überqueren. ${x.kurs.replace(/\.$/, "")}; gegenüber dem Wasser fährt ${x.pron} mit ${zg(vB, "m/s")}. Wie lange dauert die Überfahrt?`,
      gegeben: [G("d", "Breite", d, "m"), G("v_B", "Geschwindigkeit quer zum Ufer", vB, "m/s")], gesucht: ["t", "Überfahrtdauer", "s", { units: ["s", "m", "m/s", "min"] }],
      formel: F("t = d : v_B", "d/v_B", ["t", "d", "v_B"], [{ gleichung: "t = v_B : d", grund: "Zähler und Nenner sind vertauscht: Die Zeit ist der Weg durch die Geschwindigkeit." }, { gleichung: "t = d · v_B", grund: "Die Zeit ist der Weg durch die Geschwindigkeit, nicht Weg mal Geschwindigkeit." }, { gleichung: "t = d : v_S", grund: "Die Strömung treibt nur ab, sie bringt das Boot nicht ans andere Ufer. Für die Überfahrt zählt v_B." }], undefined, "Die Strömung ändert nichts an der Bewegung quer zum Ufer. Nur diese Bewegung bringt das Boot ans andere Ufer."),
      antwort: "Die Überfahrt dauert {wert}.",
      zusammen: false, antwortsatz: false,
    }, 1, rng);
  }
  if (level === 2) {
    const vB = pick(rng, x.vB), t = pick(rng, [20, 25, 30, 40, 50]), d = rund(vB * t, 6), vS = pick(rng, x.vS);
    return rechne({
      kontext: x.k, aufgabe: `${x.wer} überquert ${x.ort} der Breite ${zg(d, "m")}. ${x.kurs.replace(/\.$/, "")}; gegenüber dem Wasser fährt ${x.pron} mit ${zg(vB, "m/s")}, die ${x.str} mit ${zg(vS, "m/s")}. Wie weit wird ${x.pron} dabei abgetrieben?`,
      gegeben: [G("d", "Breite", d, "m"), G("v_B", "Geschwindigkeit quer", vB, "m/s"), G("v_S", "Geschwindigkeit der Strömung", vS, "m/s")], gesucht: ["s_A", "Abdrift", "m", { units: ["m", "m/s", "s", "km"] }],
      formel: F("s_A = v_S · d : v_B", "v_S*d/v_B", ["s_A", "v_S", "d", "v_B"], [{ gleichung: "s_A = v_B · (d : v_S)", grund: "Die Abdrift entsteht durch die Strömung. Die Strömung wirkt so lange, wie die Überfahrt dauert." }, { gleichung: "s_A = d : v_B", grund: "Das ist die Dauer der Überfahrt. Die Abdrift ist die Strecke, die die Strömung in dieser Zeit zurücklegt." }, { gleichung: "s_A = v_S : v_B", grund: "Das ist ein Verhältnis der Geschwindigkeiten, keine Strecke. Die Abdrift ist v_S mal die Überfahrtdauer." }], undefined, "Beide Bewegungen laufen gleichzeitig und unabhängig. Wie lange dauert die Überfahrt, und was macht die Strömung in dieser Zeit?"),
      antwort: "Die Abdrift beträgt {wert}.",
    }, 2, rng);
  }
  // Stufe 3: Das Boot soll genau gegenüber ankommen: Kurs gegen die Strömung, Geschwindigkeit über Grund aus Pythagoras
  const [vB, vS, vy] = pick(rng, x.trips);
  const t = pick(rng, [10, 20, 25, 30, 40, 50]);
  const d = rund(vy * t, 6);
  return rechne({
    kontext: x.k, aufgabe: `${x.wer} soll ${x.ort} der Breite ${zg(d, "m")} so überqueren, dass ${x.pron} genau gegenüber ankommt. ${x.kursSchraeg.replace(/\.$/, "")}; gegenüber dem Wasser fährt ${x.pron} mit ${zg(vB, "m/s")}, die ${x.str} mit ${zg(vS, "m/s")}. Wie lange dauert die Überfahrt?`,
    gegeben: [G("d", "Breite", d, "m"), G("v_B", "Geschwindigkeit gegenüber dem Wasser", vB, "m/s"), G("v_S", "Geschwindigkeit der Strömung", vS, "m/s")], gesucht: ["t", "Überfahrtdauer", "s", { units: ["s", "m", "m/s", "min"] }],
    formel: F("t = d : (sqrt(v_B² − v_S²))", "d/sqrt(v_B^2-v_S^2)", ["t", "d", "v_B", "v_S"], [
      { gleichung: "t = d : v_B", grund: "Dann würde das Boot quer fahren und abgetrieben werden. Hier fährt es schräg gegen die Strömung, und nur ein Teil von v_B bringt es ans andere Ufer." },
      { gleichung: "t = d : (v_B − v_S)", grund: "Die Komponenten werden nicht einfach subtrahiert. Sie stehen senkrecht aufeinander, es gilt Pythagoras." },
      { gleichung: "t = d : (sqrt(v_B² + v_S² + 2 · v_B · v_S))", grund: "Unter der Wurzel steht die Summe der Geschwindigkeiten im Quadrat. Gegen die Strömung musst du v_S² abziehen, nicht addieren." },
    ], undefined, "Welche Seite des rechtwinkligen Dreiecks ist die Hypotenuse?"),
    antwort: "Die Überfahrt dauert {wert}.",
  }, 3, rng);
}
export const kinUeberlagerung: BlockDef = block("kin-ueberlagerung", ueberlagerung);

// ---------------------------------------------------------------------------

function komponentenBetrag(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, [
      { k: "Drohne", t: (vx: string, vy: string) => `Eine Drohne fliegt mit ${vx} waagerecht und steigt gleichzeitig mit ${vy}.`, skala: 1, trips: [[3, 4], [6, 8], [5, 12], [8, 15], [9, 12]] as [number, number][] },
      { k: "Ball", t: (vx: string, vy: string) => `Ein Ball fliegt mit ${vx} nach rechts und gleichzeitig mit ${vy} nach oben.`, skala: 1, trips: [[3, 4], [6, 8], [8, 15], [5, 12]] as [number, number][] },
      { k: "Seilbahn", t: (vx: string, vy: string) => `Eine Seilbahn bewegt sich mit ${vx} waagerecht und mit ${vy} nach oben.`, skala: 0.25, trips: [[3, 4], [6, 8], [5, 12], [8, 15]] as [number, number][] },
      { k: "Heißluftballon", t: (vx: string, vy: string) => `Ein Heißluftballon wird vom Wind mit ${vx} getrieben und steigt mit ${vy}.`, skala: 0.5, trips: [[3, 4], [6, 8], [5, 12], [8, 15]] as [number, number][] },
      { k: "Boot", t: (vx: string, vy: string) => `Ein Boot fährt mit ${vx} nach rechts und wird gleichzeitig mit ${vy} nach oben getrieben.`, skala: 1, trips: [[3, 4], [6, 8], [5, 12], [9, 12], [12, 16]] as [number, number][] },
    ]);
    const [p, q] = pick(rng, x.trips);
    const vx = rund(p * x.skala, 6), vy = rund(q * x.skala, 6);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(vx, "m/s"), zg(vy, "m/s"))} Wie groß ist der Betrag der Geschwindigkeit?`,
      gegeben: [G("v_x", "waagerechte Komponente", vx, "m/s"), G("v_y", "senkrechte Komponente", vy, "m/s")], gesucht: ["v", "Betrag der Geschwindigkeit", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
      formel: F("v = sqrt(v_x² + v_y²)", "sqrt(v_x^2+v_y^2)", ["v", "v_x", "v_y"], [{ gleichung: "v = v_x + v_y", grund: "Die Komponenten stehen senkrecht aufeinander. Dann gilt der Satz des Pythagoras, nicht die einfache Summe." }, { gleichung: "v = v_x² + v_y²", grund: "Aus der Summe der Quadrate musst du noch die Wurzel ziehen." }, { gleichung: "v = sqrt(v_x + v_y)", grund: "Unter der Wurzel müssen die Quadrate der Komponenten stehen, nicht die Komponenten selbst." }]),
      antwort: "Der Betrag der Geschwindigkeit beträgt {wert}.",
      zusammen: false, antwortsatz: false,
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, [
      { k: "Ball", t: (v: string, a: string) => `Ein Ball wird mit ${v} schräg nach oben geworfen. Seine Bahn bildet mit der Senkrechten den Winkel ${a}.`, v: [10, 12, 15, 20] },
      { k: "Pfeil", t: (v: string, a: string) => `Ein Pfeil verlässt den Bogen mit ${v} unter dem Winkel ${a} zur Senkrechten.`, v: [30, 40, 50, 60, 80] },
      { k: "Skispringer", t: (v: string, a: string) => `Ein Skispringer verlässt die Schanze mit ${v} unter dem Winkel ${a} zur Senkrechten.`, v: [20, 25, 30] },
      { k: "Federball", t: (v: string, a: string) => `Ein Federball fliegt mit ${v} unter dem Winkel ${a} zur Senkrechten.`, v: [5, 6, 8, 10] },
    ]);
    const alpha = pick(rng, [50, 55, 60, 65, 70, 75, 80]);
    const v = pick(rng, x.v);
    const waag = rng() < 0.5;
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(v, "m/s"), zg(alpha, "°", "α")).replace(/\.$/, "")}; gemessen wird gegen die Senkrechte. Wie groß ist die ${waag ? "waagerechte" : "senkrechte"} Komponente der Geschwindigkeit?`,
      gegeben: [G("v", "Betrag der Geschwindigkeit", v, "m/s"), G("α", "Winkel zur Senkrechten", alpha, "°")],
      gesucht: [waag ? "v_x" : "v_y", waag ? "waagerechte Komponente" : "senkrechte Komponente", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
      formel: waag
        ? F("v_x = v · sin(α)", "v*sin(α)", ["v_x", "v", "α"], [{ gleichung: "v_x = v · cos(α)", grund: "Der Winkel liegt an der Senkrechten. Die waagerechte Komponente liegt dem Winkel gegenüber, dafür brauchst du den Sinus." }, { gleichung: "v_x = v · tan(α)", grund: "Die Komponente ist der Betrag mal sin(α), nicht mal tan(α)." }, { gleichung: "v_x = v : (sin(α))", grund: "Die Komponente ist der Betrag mal sin(α), nicht der Betrag geteilt durch sin(α)." }])
        : F("v_y = v · cos(α)", "v*cos(α)", ["v_y", "v", "α"], [{ gleichung: "v_y = v · sin(α)", grund: "Der Winkel liegt an der Senkrechten. Die senkrechte Komponente liegt neben dem Winkel, dafür brauchst du den Kosinus." }, { gleichung: "v_y = v · tan(α)", grund: "Die Komponente ist der Betrag mal cos(α), nicht mal tan(α)." }, { gleichung: "v_y = v : (cos(α))", grund: "Die Komponente ist der Betrag mal cos(α), nicht der Betrag geteilt durch cos(α)." }]),
      antwort: `Die ${waag ? "waagerechte" : "senkrechte"} Komponente beträgt {wert}.`,
    }, 2, rng);
  }
  // Stufe 3: Winkel aus den Komponenten, alle Quadranten
  const x = pick(rng, [
    { k: "Boot", t: "Ein Boot", skala: 1 },
    { k: "Drohne", t: "Eine Drohne", skala: 1 },
    { k: "Ball", t: "Ein Ball", skala: 1 },
    { k: "Kranhaken", t: "Ein Kranhaken", skala: 0.1 },
  ]);
  const [p, q] = pick(rng, TRIPEL);
  const k = pick(rng, [1, 2]);
  const sx = rng() < 0.5 ? 1 : -1, sy = rng() < 0.5 ? 1 : -1;
  const vx = rund(sx * p * k * x.skala, 6), vy = rund(sy * q * k * x.skala, 6);
  const winkel = (deg(Math.atan2(vy, vx)) + 360) % 360;
  const quad = sx > 0 && sy > 0 ? 0 : sx < 0 && sy > 0 ? 1 : sx < 0 && sy < 0 ? 2 : 3;
  const namen = ["rechts oben (I)", "links oben (II)", "links unten (III)", "rechts unten (IV)"];
  const minus = (n: number) => (n < 0 ? "−" : "") + dez(Math.abs(n));
  return {
    intro: text(`${x.t} hat die Geschwindigkeitskomponenten $v_x = ${minus(vx)}\\,\\mathsf{\\frac{m}{s}}$ und $v_y = ${minus(vy)}\\,\\mathsf{\\frac{m}{s}}$. Die x-Achse zeigt nach rechts, die y-Achse nach oben.`),
    steps: [
      schritt("In welchem Quadranten zeigt die Geschwindigkeit?", [wahl(rng, namen[quad]!, namen.filter((_, i) => i !== quad).map((n) => falsch(n, "passt nicht zu den Vorzeichen der beiden Komponenten.")))], "Welche Vorzeichen haben die beiden Komponenten in diesem Quadranten?", `Mit $v_x ${vx < 0 ? "<" : ">"} 0$ und $v_y ${vy < 0 ? "<" : ">"} 0$ zeigt sie ${namen[quad]}.`),
      schritt("Wie groß ist der Winkel zur positiven x-Achse? Zähle ihn gegen den Uhrzeigersinn von 0° bis 360°.", [
        { t: "groesse", draw: { gap: "groesse", answer: rund(winkel, 6), unit: "°", unitMode: "exact", relTolerance: 0.012, label: "$\\varphi =$", units: ["°", "rad", "m/s", "s"], fehler: [{ value: rund(deg(Math.atan(Math.abs(vy) / Math.abs(vx))), 6), message: "Das ist der Winkel zur nächsten Achse. Ergänze ihn zum richtigen Quadranten und zähle von der positiven x-Achse aus.", remark: false }] } },
      ], "In welchem Quadranten liegt der Vektor, und wie groß ist der Winkel zur Waagerechten?", `Der Hilfswinkel ist $\\beta = ${dez(rund(deg(Math.atan(Math.abs(vy) / Math.abs(vx))), 4))}^{\\circ}$. Im Quadranten ${["I", "II", "III", "IV"][quad]} ergibt sich $\\varphi = ${dez(rund(winkel, 4))}^{\\circ}$.`),
    ],
    context: x.k,
  };
}
export const kinKomponentenBetrag: BlockDef = block("kin-komponenten-betrag", komponentenBetrag, { 2: "wtr", 3: "wtr" });

// ===========================================================================
// 1.6 Würfe

const WURF_PAARE: { l: string; r: string }[] = [
  { l: "Bewegung in x-Richtung (waagerecht)", r: "gleichförmig, ohne Beschleunigung" },
  { l: "Bewegung in y-Richtung (senkrecht)", r: "freier Fall mit der Beschleunigung $g$" },
  { l: "Geschwindigkeit $v_x$", r: "bleibt konstant, gleich $v_0$" },
  { l: "Geschwindigkeit $v_y$", r: "wächst gleichmäßig mit der Zeit" },
  { l: "Beschleunigung $a_x$", r: "ist null" },
  { l: "Beschleunigung $a_y$", r: "ist gleich $g$ und zeigt nach unten" },
  { l: "Fallzeit", r: "hängt nur von der Abwurfhöhe ab" },
  { l: "Wurfweite", r: "wächst linear mit $v_0$" },
  { l: "Betrag der Gesamtgeschwindigkeit", r: "wächst mit der Fallzeit" },
];
const WURF_SZENEN = [
  { k: "Tisch", t: "Ein Ball rollt waagerecht von einer Tischkante und fliegt dann weiter.", h: [1, 2], v0: [1, 2, 3] },
  { k: "Klippe", t: "Ein Stein wird von einer Klippe waagerecht weggeschleudert.", h: [10, 15, 20, 25], v0: [5, 8, 10, 15] },
  { k: "Rampe", t: "Ein Motorrad verlässt am Ende einer waagerechten Rampe mit der Geschwindigkeit $v_0$ die Rampe.", h: [1, 2, 3], v0: [4, 5, 6, 8] },
  { k: "Wasserstrahl", t: "Aus einem waagerechten Rohr schießt Wasser mit der Geschwindigkeit $v_0$ und fällt in einem Bogen nach unten.", h: [1, 2], v0: [2, 4, 6] },
  { k: "Spielzeugauto", t: "Ein Spielzeugauto fährt von der Tischkante und fällt zu Boden.", h: [1], v0: [1, 2, 3] },
  { k: "Ball", t: "Ein Fußball wird in der Luft waagerecht weggeschlagen und fliegt weiter.", h: [2, 3], v0: [8, 10, 15, 20] },
];
function wurfZerlegen(level: Level, rng: Rng): Gen {
  const z = pick(rng, WURF_SZENEN);
  if (level === 1) {
    const paare = sample(rng, WURF_PAARE, 4);
    return {
      intro: text(`${z.t} Beim waagerechten Wurf überlagern sich zwei Bewegungen. Luftwiderstand wird vernachlässigt.`),
      steps: [schritt("Ordne jeder Aussage links die passende Beschreibung rechts zu.", [zuordnen(rng, paare.map((p) => ({ links: p.l, rechts: p.r })))], "Welche Kraft wirkt in x-Richtung, welche in y-Richtung?", paare.map((p) => `${p.l}: ${p.r}`).join("\n"))],
      context: z.k,
    };
  }
  const v0 = pick(rng, z.v0);
  const h = pick(rng, z.h);
  const werte = `Der Körper startet in der Höhe $h = ${h}\\,\\mathsf{m}$ mit der waagerechten Anfangsgeschwindigkeit $v_0 = ${v0}\\,\\mathsf{\\frac{m}{s}}$. Rechne mit $g = 10\\,\\mathsf{\\frac{m}{s^{2}}}$ und ohne Luftwiderstand; die x-Achse zeigt in Wurfrichtung, die y-Achse nach oben.`;
  const tg = (answer: string, extra: Partial<TermGap> = {}): TermGap => ({ gap: "term", answer, vars: ["t"], powers: true, width: 12, ...extra });
  if (level === 2) {
    return {
      intro: text(`${z.t} ${werte}`),
      steps: [
        schritt("Schreibe den Ort in x-Richtung als Funktion der Zeit.", [{ t: "text", parts: ["$x(t) =$ ", tg(`${v0}*t`, { mistakes: [{ term: `${v0}*t^2`, message: "In x-Richtung gibt es keine Beschleunigung. Der Ort wächst gleichmäßig mit der Zeit, ohne Quadrat." }, { term: `${v0}`, message: "Der Ort ändert sich mit der Zeit. Setze die Zeit $t$ in die Formel ein." }] }), " (in Meter)"] }],
          "Wie ändert sich der Ort in x-Richtung, wenn dort keine Kraft wirkt?", `$x(t) = v_0 \\cdot t = ${v0}\\,t$`),
        schritt("Schreibe die Höhe in y-Richtung als Funktion der Zeit.", [{ t: "text", parts: ["$y(t) =$ ", tg(`${h}-5*t^2`, { mistakes: [{ term: `5*t^2`, message: "Das ist nur die Fallstrecke. Die Höhe ist die Starthöhe minus die Fallstrecke." }, { term: `${h}+5*t^2`, message: "Der Körper fällt nach unten. Die Fallstrecke musst du von der Starthöhe abziehen." }] }), " (in Meter)"] }],
          "Wie ändert sich die Höhe, wenn der Körper frei fällt?", `$y(t) = h - \\frac{1}{2} g t^{2} = ${h} - 5\\,t^{2}$`),
      ],
      context: z.k,
    };
  }
  const bahn = `${h}-5*(x/${v0})^2`;
  return {
    intro: text(`${z.t} ${werte}`),
    steps: [
      schritt("Löse $x(t) = v_0 \\cdot t$ nach der Zeit auf.", [{ t: "text", parts: ["$t(x) =$ ", { gap: "term", answer: `x/${v0}`, vars: ["x"], width: 8 }]}], "Wie stellst du die Gleichung für $x(t)$ nach der Zeit um?", `$t = \\frac{x}{v_0} = \\frac{x}{${v0}}$`),
      schritt("Setze diese Zeit in $y(t) = h - 5\\,t^{2}$ ein. Wie lautet die Bahngleichung $y(x)$?", [{ t: "text", parts: ["$y(x) =$ ", { gap: "term", answer: bahn, vars: ["x"], powers: true, width: 14, mistakes: v0 === 1 ? [{ term: `${h}+5*x^2`, message: "Der Körper fällt nach unten. Die Fallstrecke musst du von der Starthöhe abziehen." }] : [{ term: `${h}-5*x^2`, message: "Du musst für t den Ausdruck x durch v₀ einsetzen, nicht nur x." }] }]}], "Du kennst $t$ als Term von $x$. Wie setzt du ihn in $y(t)$ ein?", `$y(x) = ${h} - 5 \\cdot \\left(\\frac{x}{${v0}}\\right)^{2}$`),
      schritt("Welche Kurve beschreibt die Bahn?", [wahl(rng, "Eine nach unten geöffnete Parabel.", [
        falsch("Eine Gerade, denn der Körper fliegt geradeaus weiter.", "verwechselt die Bahn mit der Bewegung in x-Richtung. Die Höhe nimmt mit dem Quadrat des Wegs ab."),
        falsch("Eine Hyperbel, denn $y$ hängt von $\\frac{1}{x}$ ab.", "setzt eine Hyperbel mit einer Parabel gleich. Hier steht $x$ im Quadrat im Zähler."),
        falsch("Ein Kreis, denn der Körper wird abgelenkt.", "verwechselt die Wurfparabel mit einer Kreisbahn. Die Fallstrecke wächst quadratisch mit der Zeit."),
      ])], "Welche Hochzahl hat x in der Bahngleichung?", "Weil $x$ im Quadrat vorkommt, ist die Bahn eine Parabel (Wurfparabel). Sie ist nach unten geöffnet."),
    ],
    context: z.k,
  };
}
export const kinWurfZerlegen: BlockDef = block("kin-wurf-zerlegen", wurfZerlegen);

// ---------------------------------------------------------------------------

const WURF_ORTE = [
  { k: "Mauer", t: (h: string, v: string) => `Ein Ball rollt von einer ${h} hohen Mauer und verlässt sie waagerecht mit ${v}.`, h: [5, 10, 20, 45], h1: [5, 20, 45], v0: [2, 3, 4, 5], p: "Er" },
  { k: "Brücke", t: (h: string, v: string) => `Von einer ${h} hohen Brücke wird ein Stein waagerecht mit ${v} geworfen.`, h: [5, 10, 20, 45], h1: [5, 20, 45], v0: [5, 8, 10, 15], p: "Er" },
  { k: "Rampe", t: (h: string, v: string) => `Ein Stuntfahrer verlässt eine ${h} hohe Rampe waagerecht mit ${v}.`, h: [5, 10, 20], h1: [5], v0: [8, 10, 15, 20], p: "Er" },
  { k: "Klippe", t: (h: string, v: string) => `Ein Kiesel wird von einer ${h} hohen Klippe waagerecht mit ${v} weggeschnippt.`, h: [20, 30, 45, 80], h1: [20, 45, 80], v0: [5, 8, 10, 15], p: "Er" },
  { k: "Turm", t: (h: string, v: string) => `Von einem ${h} hohen Turm wird eine Kugel waagerecht mit ${v} abgeschossen.`, h: [20, 30, 45, 80], h1: [20, 45, 80], v0: [5, 8, 10, 15], p: "Sie" },
];
function wurfRechnen(level: Level, rng: Rng): Gen {
  const x = pick(rng, WURF_ORTE);
  if (level === 1) {
    const h = pick(rng, x.h1), v0 = pick(rng, x.v0);
    const t = rund(Math.sqrt((2 * h) / 10), 6);
    const weite = rund(v0 * t, 6);
    return {
      intro: text(`${x.t(zg(h, "m"), zg(v0, "m/s"))} Rechne mit $g = 10\\,\\mathsf{\\frac{m}{s^{2}}}$ und ohne Luftwiderstand. Wie lange fällt ${x.p.toLowerCase()}, und wie weit fliegt ${x.p.toLowerCase()} dabei waagerecht?`),
      steps: [
        schritt(`Nutze $h = \\frac{1}{2} g t^{2}$. Wie lange fällt ${x.p.toLowerCase()}?`, [
          { t: "groesse", draw: { gap: "groesse", answer: t, unit: "s", unitMode: "exact", label: "$t =$", units: ["s", "m", "m/s", "m/s²"] } },
        ], "Wie hängt die Fallstrecke von der Zeit ab?", `$t = \\sqrt{\\frac{2h}{g}} = \\sqrt{\\frac{2 \\cdot ${h}}{10}} = ${dez(t)}\\,\\mathsf{s}$`),
        schritt(`Wie weit fliegt ${x.p.toLowerCase()} in dieser Zeit waagerecht?`, [
          { t: "groesse", draw: { gap: "groesse", answer: weite, unit: "m", unitMode: "exact", label: "$x =$", units: ["m", "m/s", "s", "m/s²"] } },
        ], "Wie weit kommt der Körper in dieser Zeit bei gleichbleibender waagerechter Geschwindigkeit?", `$x = v_0 \\cdot t = ${v0} \\cdot ${dez(t)} = ${dez(weite)}\\,\\mathsf{m}$`),
      ],
      context: x.k,
    };
  }
  if (level === 2) {
    const h = pick(rng, x.h), v0 = pick(rng, x.v0);
    if (rng() < 0.5) {
      return rechne({
        kontext: x.k, aufgabe: `${x.t(zg(h, "m"), zg(v0, "m/s"))} Rechne mit ${zg(9.81, "m/s²", "g")} und ohne Luftwiderstand. Mit welcher Geschwindigkeit (Betrag) trifft ${x.p.toLowerCase()} auf dem Boden auf?`,
        gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "m/s"), G("h", "Höhe", h, "m"), G("g", "Fallbeschleunigung", 9.81, "m/s²")], gesucht: ["v", "Auftreffgeschwindigkeit", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
        formel: F("v = sqrt(v₀² + 2 · g · h)", "sqrt(v₀^2+2*g*h)", ["v", "v₀", "g", "h"], [{ gleichung: "v = v₀ + sqrt(2 · g · h)", grund: "Die beiden Komponenten stehen senkrecht aufeinander. Dann werden sie nicht einfach addiert, sondern es gilt Pythagoras." }, { gleichung: "v = sqrt(2 · g · h)", grund: "Das ist nur die senkrechte Komponente. Die waagerechte v₀ bleibt erhalten und gehört dazu." }, { gleichung: "v = sqrt(v₀²) + sqrt(2 · g · h)", grund: "Die Wurzeln werden einzeln gezogen und dann addiert. Die Komponenten stehen senkrecht aufeinander, die Quadrate gehören unter eine gemeinsame Wurzel." }], undefined, "Welche Komponente bleibt gleich, welche wächst beim Fallen?"),
        antwort: "Die Auftreffgeschwindigkeit beträgt {wert}.",
      }, 2, rng);
    }
    const t = Math.sqrt((2 * h) / 9.81);
    const weite = rund(v0 * t, 3);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(h, "m"), "unbekannter Geschwindigkeit")} ${x.p} schlägt ${zg(weite, "m")} vom Fuß entfernt auf; rechne mit ${zg(9.81, "m/s²", "g")} und ohne Luftwiderstand. Wie groß war die Abwurfgeschwindigkeit $v_0$?`,
      gegeben: [G("x", "Wurfweite", weite, "m"), G("h", "Höhe", h, "m"), G("g", "Fallbeschleunigung", 9.81, "m/s²")], gesucht: ["v₀", "Abwurfgeschwindigkeit", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
      formel: F("v₀ = x : (sqrt(2 · h : g))", "x/sqrt(2*h/g)", ["v₀", "x", "h", "g"], [{ gleichung: "v₀ = x · sqrt(2 · h : g)", grund: "Die Weite ist v₀ mal Fallzeit. Um v₀ zu bekommen, musst du die Weite durch die Fallzeit teilen." }, { gleichung: "v₀ = x : h", grund: "Du brauchst die Fallzeit aus der Höhe: t = √(2 · h : g)." }, { gleichung: "v₀ = x : (sqrt(2 · h : g) · 2)", grund: "Die Fallzeit wird nicht verdoppelt. Die Weite geteilt durch die Fallzeit ergibt die Geschwindigkeit." }], undefined, "Wie hängt die Weite mit Fallzeit und waagerechter Geschwindigkeit zusammen?"),
      antwort: "Die Abwurfgeschwindigkeit betrug {wert}.",
    }, 2, rng);
  }
  // Stufe 3: Auftreffwinkel
  const h = pick(rng, x.h), v0 = pick(rng, x.v0);
  const gen = rechne({
    kontext: x.k, aufgabe: `${x.t(zg(h, "m"), zg(v0, "m/s"))} Rechne mit ${zg(9.81, "m/s²", "g")} und ohne Luftwiderstand. Zuerst sollst du die senkrechte Geschwindigkeit beim Aufprall bestimmen, danach den Winkel zur Waagerechten.`,
    gegeben: [G("h", "Höhe", h, "m"), G("g", "Fallbeschleunigung", 9.81, "m/s²")], gesucht: ["v_y", "senkrechte Geschwindigkeit beim Aufprall", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
    formel: F("v_y = sqrt(2 · g · h)", "sqrt(2*g*h)", ["v_y", "g", "h"], [{ gleichung: "v_y = g · h", grund: "Die Höhe geht nicht linear mit g ein. Rechne über die Fallzeit." }, { gleichung: "v_y = sqrt(g · h)", grund: "Der Faktor 2 fehlt unter der Wurzel." }, { gleichung: "v_y = 2 · g · h", grund: "Das ist die doppelte Fallstrecke mal g, nicht die Geschwindigkeit. Die Geschwindigkeit folgt aus der Wurzel." }, { gleichung: "v_y = sqrt(2 · g · h + v_0²)", grund: "Das ist der Betrag der Gesamtgeschwindigkeit. Senkrecht wirkt nur die Fallbeschleunigung, v₀ steht waagerecht." }]),
    antwort: "Die senkrechte Geschwindigkeit beim Aufprall beträgt {wert}.",
  }, 3, rng);
  const vy = Math.sqrt(2 * 9.81 * h);
  gen.steps.push(schritt(`Es gilt $\\tan(\\beta) = \\frac{v_y}{v_0}$ mit $v_0 = ${v0}\\,\\mathsf{\\frac{m}{s}}$. Unter welchem Winkel zur Waagerechten trifft ${x.p.toLowerCase()} auf?`, [
    { t: "groesse", draw: { gap: "groesse", answer: rund(deg(Math.atan(vy / v0)), 6), unit: "°", unitMode: "exact", relTolerance: 0.012, label: "$\\beta =$", units: ["°", "rad", "m/s", "s"] } },
  ], "Welche Winkelfunktion verbindet Gegenkathete und Ankathete?", `$\\tan(\\beta) = \\frac{${dez(rund(vy, 4))}}{${v0}}$, also $\\beta = ${dez(rund(deg(Math.atan(vy / v0)), 4))}^{\\circ}$`));
  return gen;
}
export const kinWurfRechnen: BlockDef = block("kin-wurf-rechnen", wurfRechnen, { 2: "wtr", 3: "wtr" });

// ===========================================================================
// 1.7 Gleichförmige Kreisbewegung

interface KreisSzene {
  k: string;
  n: string;
  /** Umlaufdauer in s; Wertebereich je Gegenstand (X3) */
  T: number[];
  /** Werte für Stufe 1, deren Kehrwert glatt aufgeht (ohne Taschenrechner) */
  T1: number[];
  /** Anzahl der Umdrehungen für Stufe 3 */
  nRev: number[];
  /** Satz für Stufe 3: t Gesamtzeit, n Anzahl */
  satz: (t: string, n: number) => string;
}
const KREIS_SZENEN: KreisSzene[] = [
  { k: "Riesenrad", n: "Ein Riesenrad", T: [60, 100, 120, 180, 300, 600, 900], T1: [100], nRev: [2, 3, 4, 5, 6, 10], satz: (t, n) => `Ein Riesenrad macht in ${t} genau ${n} Umläufe.` },
  { k: "Karussell", n: "Ein Karussell", T: [4, 5, 6, 8, 10, 12, 15, 20], T1: [4, 5, 10, 20], nRev: [3, 4, 5, 6, 8, 10, 12, 15, 20, 30], satz: (t, n) => `Ein Karussell macht in ${t} genau ${n} Umläufe.` },
  { k: "Ventilator", n: "Ein Ventilator", T: [0.02, 0.025, 0.04, 0.05, 0.1, 0.2], T1: [0.02, 0.05, 0.1, 0.2], nRev: [50, 100, 150, 200, 300, 500], satz: (t, n) => `Ein Ventilator macht in ${t} genau ${n} Umdrehungen.` },
  { k: "Waschmaschine", n: "Die Trommel einer Waschmaschine beim Schleudern", T: [0.03, 0.04, 0.05, 0.06, 0.08, 0.1], T1: [0.04, 0.05, 0.1], nRev: [30, 50, 100, 150, 200], satz: (t, n) => `Die Trommel einer Waschmaschine beim Schleudern macht in ${t} genau ${n} Umdrehungen.` },
  { k: "Sekundenzeiger", n: "Der Sekundenzeiger einer Uhr", T: [60], T1: [], nRev: [1, 2, 3, 5, 10, 15, 20, 30], satz: (t, n) => `Der Sekundenzeiger einer Uhr überstreicht in ${t} das Zifferblatt ${n}-mal.` },
  { k: "Plattenspieler", n: "Ein Plattenspieler", T: [1.5, 1.8, 2], T1: [2], nRev: [3, 4, 5, 6, 10, 15, 20, 30], satz: (t, n) => `Ein Plattenteller macht in ${t} genau ${n} Umdrehungen.` },
  { k: "Mühlrad", n: "Ein Mühlrad", T: [4, 5, 6, 8, 10], T1: [4, 5, 10], nRev: [3, 4, 5, 6, 8, 10, 12, 15], satz: (t, n) => `Ein Mühlrad macht in ${t} genau ${n} Umdrehungen.` },
  { k: "Rotor", n: "Der Rotor eines Hubschraubers", T: [0.1, 0.15, 0.2, 0.25, 0.3], T1: [0.1, 0.2, 0.25], nRev: [10, 20, 30, 50, 100, 150, 200], satz: (t, n) => `Der Rotor eines Hubschraubers macht in ${t} genau ${n} Umdrehungen.` },
  { k: "Bohrer", n: "Der Bohrer einer Bohrmaschine", T: [0.02, 0.025, 0.04, 0.05], T1: [0.02, 0.04, 0.05], nRev: [50, 100, 150, 200, 300, 500], satz: (t, n) => `Der Bohrer einer Bohrmaschine macht in ${t} genau ${n} Umdrehungen.` },
  { k: "Windrad", n: "Ein Windrad", T: [2, 3, 4, 5], T1: [2, 4, 5], nRev: [3, 4, 5, 6, 8, 10, 12, 15], satz: (t, n) => `Ein Windrad macht in ${t} genau ${n} Umdrehungen.` },
];
/** Drehzahlen je Gegenstand für die Umrechnung 1/min ↔ Hz (Stufe 2); alle Vielfache von 60 */
const KREIS_DREHZAHL = [
  { k: "Motor", n: "Der Motor eines Autos", n1min: [900, 1200, 1800, 3000, 4500, 6000] },
  { k: "Bohrmaschine", n: "Eine Bohrmaschine", n1min: [600, 1200, 1800, 3000, 4500] },
  { k: "Waschmaschine", n: "Die Trommel einer Waschmaschine beim Schleudern", n1min: [600, 900, 1200, 1500] },
  { k: "Mixer", n: "Ein Mixer", n1min: [6000, 9000, 12000, 15000] },
  { k: "Rotor", n: "Der Rotor eines Hubschraubers", n1min: [300, 360, 420, 480, 600] },
  { k: "Festplatte", n: "Eine Festplatte", n1min: [5400, 7200, 9000, 12000] },
  { k: "Ventilator", n: "Ein Ventilator", n1min: [600, 900, 1200, 1500, 1800] },
];
function kreisGroessen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, KREIS_SZENEN.filter((s) => s.T1.length > 0));
    const T = pick(rng, x.T1);
    const f = rund(1 / T, 6);
    if (T >= 1) {
      return rechne({
        kontext: x.k, aufgabe: `${x.n} braucht für einen Umlauf ${zg(T, "s", "T")}. Wie groß ist die Frequenz?`,
        gegeben: [G("T", "Umlaufdauer", T, "s")], gesucht: ["f", "Frequenz", "Hz", { units: ["Hz", "s", "min", "m/s"] }],
        formel: F("f = 1 : T", "1/T", ["f", "T"], [{ gleichung: "f = T", grund: "Frequenz und Umlaufdauer sind Kehrwerte voneinander." }, { gleichung: "f = T : 1", grund: "Die Frequenz ist der Kehrwert der Umlaufdauer." }, { gleichung: "f = 2 : T", grund: "Der Faktor 2 gehört nicht in die Formel. Ein Umlauf entspricht der Frequenz 1 : T." }], undefined, "Wie viele Umläufe passen in eine Sekunde?"),
        antwort: "Die Frequenz beträgt {wert}.",
        zusammen: false, antwortsatz: false,
      }, 1, rng);
    }
    return rechne({
      kontext: x.k, aufgabe: `${x.n} dreht sich mit der Frequenz ${zg(f, "Hz", "f")}. Wie lange dauert ein Umlauf?`,
      gegeben: [G("f", "Frequenz", f, "Hz")], gesucht: ["T", "Umlaufdauer", "s", { units: ["s", "Hz", "min", "m/s"] }],
      formel: F("T = 1 : f", "1/f", ["T", "f"], [{ gleichung: "T = f", grund: "Frequenz und Umlaufdauer sind Kehrwerte voneinander." }, { gleichung: "T = f : 1", grund: "Die Umlaufdauer ist der Kehrwert der Frequenz, nicht die Frequenz selbst." }, { gleichung: "T = 2 : f", grund: "Der Faktor 2 gehört nicht in die Formel. Die Umlaufdauer ist der Kehrwert der Frequenz." }], undefined, "Was bedeutet eine größere Frequenz für die Dauer eines Umlaufs?"),
      antwort: "Ein Umlauf dauert {wert}.",
      zusammen: false, antwortsatz: false,
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, KREIS_DREHZAHL);
    const n = pick(rng, x.n1min);
    const f = rund(n / 60, 6);
    const hin = rng() < 0.65;
    const a = hin
      ? einheitUmrechnen({ stufe: 2, wert: n, von: "1/min", nach: "Hz", symbol: "f", kette: [{ zaehler: "1 min", nenner: "60 s" }], units: ["Hz", "1/min", "s", "min"] }, rng)
      : einheitUmrechnen({ stufe: 2, wert: f, von: "Hz", nach: "1/min", symbol: "n", kette: [{ zaehler: "60 s", nenner: "1 min" }], units: ["Hz", "1/min", "s", "min"] }, rng);
    const tRoh = 1 / f;
    const T = rund(tRoh, 3);
    const tRunden = Math.abs(tRoh - T) > 1e-9 * Math.max(1, Math.abs(tRoh));
    const schrittT = schritt(`${tRunden ? "Runde auf 3 gültige Ziffern. " : ""}Wie lange dauert ein Umlauf?`, [
      { t: "groesse", draw: { gap: "groesse", answer: T, unit: "s", unitMode: "exact", label: "$T =$", units: ["s", "Hz", "1/min", "min"] } },
    ], "Wie hängen Umlaufdauer und Frequenz zusammen?", `$T = \\frac{1}{f} = \\frac{1}{${dez(f)}\\,\\mathsf{Hz}} = ${dez(T)}\\,\\mathsf{s}$`);
    return { intro: a.intro, steps: [...a.steps, schrittT], context: x.k };
  }
  // Stufe 3: Anzahl der Umdrehungen in einer Zeit → T, f und Drehzahl (eine Stufe über der Umrechnung)
  const x = pick(rng, KREIS_SZENEN);
  const T = pick(rng, x.T);
  const n = pick(rng, x.nRev);
  const t = rund(T * n, 6);
  const inMin = t >= 60 && Math.abs(t % 60) < 1e-9;
  const fRoh = 1 / T;
  const f = rund(fRoh, 3);
  const fRunden = Math.abs(fRoh - f) > 1e-9 * Math.max(1, Math.abs(fRoh));
  const nRoh = 60 / T;
  const nm = rund(nRoh, 3);
  const nRunden = Math.abs(nRoh - nm) > 1e-9 * Math.max(1, Math.abs(nRoh));
  const tText = inMin ? zg(t / 60, "min") : zg(t, "s");
  return {
    intro: text(x.satz(tText, n)),
    steps: [
      schritt("Wie lange dauert ein Umlauf?", [{ t: "groesse", draw: { gap: "groesse", answer: T, unit: "s", unitMode: "exact", label: "$T =$", units: ["s", "Hz", "min", "m/s"], fehler: [{ value: rund(n * t, 6), message: "Du hast die Zeit mit der Anzahl multipliziert. Die Zeit eines Umlaufs ist die Gesamtzeit geteilt durch die Anzahl der Umläufe." }] } }], inMin ? "Wie viel Zeit bleibt für einen Umlauf, wenn du die Minuten in Sekunden umrechnest?" : "Wie viel Zeit bleibt für einen Umlauf?", inMin ? `$T = \\frac{${dez(t / 60)}\\,\\mathsf{min}}{${n}} = \\frac{${dez(t)}\\,\\mathsf{s}}{${n}} = ${dez(T)}\\,\\mathsf{s}$` : `$T = \\frac{${dez(t)}\\,\\mathsf{s}}{${n}} = ${dez(T)}\\,\\mathsf{s}$`),
      schritt(`${fRunden ? "Runde auf 3 gültige Ziffern. " : ""}Wie groß ist die Frequenz?`, [{ t: "groesse", draw: { gap: "groesse", answer: f, unit: "Hz", unitMode: "exact", label: "$f =$", units: ["Hz", "s", "min", "1/min"] } }], "Wie oft passt ein Umlauf in eine Sekunde?", `$f = \\frac{1}{${dez(T)}\\,\\mathsf{s}} = ${dez(f)}\\,\\mathsf{Hz}$`),
      schritt(`${nRunden ? "Runde auf 3 gültige Ziffern. " : ""}Wie groß ist die Drehzahl in Umdrehungen pro Minute?`, [{ t: "groesse", draw: { gap: "groesse", answer: nm, unit: "1/min", unitMode: "exact", label: "$n =$", units: ["1/min", "Hz", "s", "min"] } }], "Wie viele Umdrehungen schafft das Rad in einer Minute?", `$n = f \\cdot 60\\,\\mathsf{s} = \\frac{60}{${dez(T)}\\,\\mathsf{s}} = ${dez(nm)}\\,\\mathsf{\\frac{1}{min}}$`),
    ],
    context: x.k,
  };
}
export const kinKreisGroessen: BlockDef = block("kin-kreis-groessen", kreisGroessen, { 3: "wtr" });

// ---------------------------------------------------------------------------

const BAHN_FALSCH: GgfraFalsch = [
  { gleichung: "v = 2 · r : T", grund: "Es fehlt die Zahl π. In einem Umlauf legt der Körper den Umfang 2π · r zurück, nicht 2 · r." },
  { gleichung: "v = π · r : T", grund: "Der Umfang ist 2π · r. Der Faktor 2 fehlt." },
  { gleichung: "v = 2π · (T : r)", grund: "Zähler und Nenner sind vertauscht: Die Geschwindigkeit ist der Weg (Umfang) durch die Zeit (T)." },
];
const BAHN_KARUSSELL = [
  { k: "Karussell", wer: "Ein Kind auf einem Karussell", r: [2, 2.5, 3, 4, 5], T: [4, 5, 6, 8, 10] },
  { k: "Riesenrad", wer: "Eine Gondel eines Riesenrads", r: [10, 15, 20, 25, 30], T: [40, 60, 80, 100, 120] },
  { k: "Hammerwurf", wer: "Der Hammer einer Hammerwerferin", r: [1.5, 1.8, 2], T: [0.4, 0.5, 0.8, 1] },
  { k: "Schallplatte", wer: "Ein Punkt am Rand einer Schallplatte", r: [0.1, 0.15], T: [1.8, 2, 1.5] },
  { k: "Fahrradreifen", wer: "Ein Punkt am Reifen eines Fahrrads", r: [0.3, 0.35, 0.4], T: [0.2, 0.25, 0.4, 0.5] },
  { k: "Schleuder", wer: "Ein Stein in einer Steinschleuder", r: [0.5, 0.6, 0.8, 1], T: [0.2, 0.25, 0.4, 0.5] },
];
function kreisBahn(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, BAHN_KARUSSELL);
    const r = pick(rng, x.r), T = pick(rng, x.T);
    return rechne({
      kontext: x.k, aufgabe: `${x.wer} bewegt sich auf einem Kreis mit dem Radius ${zg(r, "m")}. Ein Umlauf dauert ${zg(T, "s")}; rechne mit der $\\pi$-Taste deines Taschenrechners. Wie groß ist die Bahngeschwindigkeit?`,
      gegeben: [G("r", "Radius", r, "m"), G("T", "Umlaufdauer", T, "s")], gesucht: ["v", "Bahngeschwindigkeit", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
      formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH, undefined, "In einer Umlaufdauer legt der Körper einmal den Umfang des Kreises zurück."),
      antwort: "Die Bahngeschwindigkeit beträgt {wert}.",
      zusammen: false, antwortsatz: false,
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, BAHN_KARUSSELL);
    const r = pick(rng, x.r), T = pick(rng, x.T);
    const v = rund((2 * Math.PI * r) / T, 3);
    if (rng() < 0.5) {
      return rechne({
        kontext: x.k, aufgabe: `${x.wer} bewegt sich auf einem Kreis. Ein Umlauf dauert ${zg(T, "s")}, die Bahngeschwindigkeit beträgt ${zg(v, "m/s")}. Wie groß ist der Radius der Kreisbahn?`,
        gegeben: [G("v", "Bahngeschwindigkeit", v, "m/s"), G("T", "Umlaufdauer", T, "s")], gesucht: ["r", "Radius", "m", { units: ["m", "m/s", "s", "km"], stellen: 3 }],
        formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH, "v*T/(2*π)", "Gesucht ist der Radius. Stelle die Formel um."),
        antwort: "Der Radius beträgt {wert}.",
      }, 2, rng);
    }
    return rechne({
      kontext: x.k, aufgabe: `${x.wer} bewegt sich auf einem Kreis mit dem Radius ${zg(r, "m")} mit der Bahngeschwindigkeit ${zg(v, "m/s")}. Wie lange dauert ein Umlauf?`,
      gegeben: [G("v", "Bahngeschwindigkeit", v, "m/s"), G("r", "Radius", r, "m")], gesucht: ["T", "Umlaufdauer", "s", { units: ["s", "Hz", "m", "m/s"], stellen: 3 }],
      formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH, "2*π*r/v", "Nach welcher Größe ist gefragt, und wie stellst du die Formel nach ihr um?"),
      antwort: "Ein Umlauf dauert {wert}.",
    }, 2, rng);
  }
  // Stufe 3: Himmelskörper und Alltag mit Umrechnung der Einheit
  const art = pick(rng, ["riesenrad", "fahrrad", "mond", "iss", "hammer", "geo", "gps", "phobos", "erde"] as const);
  if (art === "mond") {
    return rechne({
      kontext: "Mond", aufgabe: `Der Mond umkreist die Erde in ${zg(27.3, "d")} auf einer fast kreisförmigen Bahn mit dem Radius ${zg(384000, "km")}. Gib die Geschwindigkeit in $\\mathsf{\\frac{km}{s}}$ an. Wie schnell bewegt er sich auf seiner Bahn?`,
      gegeben: [G("r", "Radius der Bahn", 384000, "km"), G("T", "Umlaufdauer", 27.3, "d")], gesucht: ["v", "Bahngeschwindigkeit", "km/s", { exakt: true, units: ["km/s", "km/h", "m/s", "km"] }],
      formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH), antwort: "Der Mond bewegt sich mit {wert}.",
    }, 3, rng);
  }
  if (art === "iss") {
    return rechne({
      kontext: "ISS", aufgabe: `Die Internationale Raumstation umkreist die Erde auf einer Bahn mit dem Radius ${zg(6780, "km")} in ${zg(92.5, "min")}. Wie groß ist ihre Bahngeschwindigkeit in $\\mathsf{\\frac{km}{s}}$?`,
      gegeben: [G("r", "Radius der Bahn", 6780, "km"), G("T", "Umlaufdauer", 92.5, "min")], gesucht: ["v", "Bahngeschwindigkeit", "km/s", { exakt: true, units: ["km/s", "km/h", "m/s", "km"] }],
      formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH), antwort: "Die Raumstation bewegt sich mit {wert}.",
    }, 3, rng);
  }
  if (art === "geo") {
    return rechne({
      kontext: "Geostationärer Satellit", aufgabe: `Ein geostationärer Satellit umkreist die Erde in ${zg(23.93, "h")} auf einer Bahn mit dem Radius ${zg(42164, "km")}. Wie schnell bewegt er sich in $\\mathsf{\\frac{km}{s}}$?`,
      gegeben: [G("r", "Radius der Bahn", 42164, "km"), G("T", "Umlaufdauer", 23.93, "h")], gesucht: ["v", "Bahngeschwindigkeit", "km/s", { exakt: true, units: ["km/s", "km/h", "m/s", "km"] }],
      formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH), antwort: "Der Satellit bewegt sich mit {wert}.",
    }, 3, rng);
  }
  if (art === "gps") {
    return rechne({
      kontext: "GPS-Satellit", aufgabe: `Ein GPS-Satellit umkreist die Erde in ${zg(11.97, "h")} auf einer Bahn mit dem Radius ${zg(26560, "km")}. Wie groß ist seine Bahngeschwindigkeit in $\\mathsf{\\frac{km}{s}}$?`,
      gegeben: [G("r", "Radius der Bahn", 26560, "km"), G("T", "Umlaufdauer", 11.97, "h")], gesucht: ["v", "Bahngeschwindigkeit", "km/s", { exakt: true, units: ["km/s", "km/h", "m/s", "km"] }],
      formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH), antwort: "Der Satellit bewegt sich mit {wert}.",
    }, 3, rng);
  }
  if (art === "phobos") {
    return rechne({
      kontext: "Phobos", aufgabe: `Der Marsmond Phobos umkreist den Mars in ${zg(7.65, "h")} auf einer Bahn mit dem Radius ${zg(9376, "km")}. Wie schnell bewegt er sich in $\\mathsf{\\frac{km}{s}}$?`,
      gegeben: [G("r", "Radius der Bahn", 9376, "km"), G("T", "Umlaufdauer", 7.65, "h")], gesucht: ["v", "Bahngeschwindigkeit", "km/s", { exakt: true, units: ["km/s", "km/h", "m/s", "km"] }],
      formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH), antwort: "Phobos bewegt sich mit {wert}.",
    }, 3, rng);
  }
  if (art === "erde") {
    return rechne({
      kontext: "Erdrotation", aufgabe: `Ein Punkt am Äquator steht ${zg(6378, "km")} von der Erdachse entfernt und dreht sich in ${zg(23.93, "h")} einmal mit der Erde. Wie groß ist seine Bahngeschwindigkeit in $\\mathsf{\\frac{km}{s}}$?`,
      gegeben: [G("r", "Radius der Bahn", 6378, "km"), G("T", "Umlaufdauer", 23.93, "h")], gesucht: ["v", "Bahngeschwindigkeit", "km/s", { exakt: true, units: ["km/s", "km/h", "m/s", "km"] }],
      formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH), antwort: "Der Punkt bewegt sich mit {wert}.",
    }, 3, rng);
  }
  if (art === "riesenrad") {
    const r = pick(rng, [20, 25, 30, 40, 50]), T = pick(rng, [1.5, 2, 3, 5, 10]);
    return rechne({
      kontext: "Riesenrad", aufgabe: `Ein Riesenrad mit dem Radius ${zg(r, "m")} braucht für eine Umdrehung ${zg(T, "min")}. Gib die Geschwindigkeit in $\\mathsf{\\frac{km}{h}}$ an. Wie schnell bewegt sich eine Gondel?`,
      gegeben: [G("r", "Radius", r, "m"), G("T", "Umlaufdauer", T, "min")], gesucht: ["v", "Bahngeschwindigkeit", "km/h", { exakt: true, units: ["km/h", "m/s", "m", "min"] }],
      formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH), antwort: "Die Gondel bewegt sich mit {wert}.",
    }, 3, rng);
  }
  if (art === "fahrrad") {
    const r = pick(rng, [0.3, 0.33, 0.35, 0.4]), T = pick(rng, [0.2, 0.25, 0.3, 0.4, 0.5]);
    return rechne({
      kontext: "Fahrradreifen", aufgabe: `Ein Fahrradreifen hat den Radius ${zg(r, "m")} und dreht sich einmal in ${zg(T, "s")}. Gib die Geschwindigkeit in $\\mathsf{\\frac{km}{h}}$ an. Wie schnell fährt das Fahrrad (ohne Rutschen)?`,
      gegeben: [G("r", "Radius", r, "m"), G("T", "Umlaufdauer", T, "s")], gesucht: ["v", "Geschwindigkeit des Fahrrads", "km/h", { exakt: true, units: ["km/h", "m/s", "m", "s"] }],
      formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH), antwort: "Das Fahrrad fährt mit {wert}.",
    }, 3, rng);
  }
  const r = pick(rng, [1.6, 1.8, 2, 2.2]), T = pick(rng, [0.4, 0.5, 0.6, 0.8]);
  return rechne({
    kontext: "Hammerwurf", aufgabe: `Beim Hammerwurf kreist der Hammer vor dem Abwurf auf einem Kreis mit dem Radius ${zg(r, "m")} und braucht für einen Umlauf ${zg(T, "s")}. Wie groß ist seine Geschwindigkeit in $\\mathsf{\\frac{km}{h}}$?`,
    gegeben: [G("r", "Radius", r, "m"), G("T", "Umlaufdauer", T, "s")], gesucht: ["v", "Bahngeschwindigkeit", "km/h", { exakt: true, units: ["km/h", "m/s", "m", "s"] }],
    formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH), antwort: "Der Hammer bewegt sich mit {wert}.",
  }, 3, rng);
}
export const kinKreisBahngeschwindigkeit: BlockDef = block("kin-kreis-bahngeschwindigkeit", kreisBahn, { 1: "wtr", 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

function kreisWinkel(level: Level, rng: Rng): Gen {
  const OM_FALSCH: GgfraFalsch = [{ gleichung: "ω = T : 2π", grund: "Zähler und Nenner sind vertauscht. Je länger ein Umlauf dauert, desto kleiner ist die Winkelgeschwindigkeit." }, { gleichung: "ω = 2 · T", grund: "Die Winkelgeschwindigkeit ist der Winkel eines Umlaufs (2π) durch die Zeit T." }, { gleichung: "ω = π : T", grund: "Ein ganzer Umlauf ist der Winkel 2π, nicht π." }];
  if (level === 1) {
    const x = pick(rng, [
      { k: "Karussell", t: (T: string) => `Ein Karussell braucht für einen Umlauf ${T}.`, T: [4, 5, 6, 8, 10, 12, 15, 20] },
      { k: "Sekundenzeiger", t: (T: string) => `Der Sekundenzeiger einer Uhr braucht für einen Umlauf ${T}.`, T: [60] },
      { k: "Ventilator", t: (T: string) => `Ein Ventilatorflügel braucht für einen Umlauf ${T}.`, T: [0.1, 0.2, 0.5, 1] },
      { k: "Riesenrad", t: (T: string) => `Ein Riesenrad braucht für eine Umdrehung ${T}.`, T: [30, 40, 60, 90, 120, 150, 180] },
      { k: "Waschmaschine", t: (T: string) => `Die Trommel einer Waschmaschine braucht beim Schleudern für eine Umdrehung ${T}.`, T: [0.05, 0.1, 0.2] },
      { k: "Plattenspieler", t: (T: string) => `Ein Plattenspieler braucht für eine Umdrehung ${T}.`, T: [1.8, 2, 1.5] },
      { k: "Mühlrad", t: (T: string) => `Ein Mühlrad braucht für eine Umdrehung ${T}.`, T: [4, 5, 6, 8, 10] },
      { k: "Rotor", t: (T: string) => `Der Rotor eines Hubschraubers braucht für eine Umdrehung ${T}.`, T: [0.15, 0.2, 0.25] },
      { k: "Bohrer", t: (T: string) => `Ein Bohrer braucht für eine Umdrehung ${T}.`, T: [0.02, 0.025, 0.04, 0.05] },
    ]);
    const T = pick(rng, x.T);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(T, "s"))} Wie groß ist die Winkelgeschwindigkeit?`,
      gegeben: [G("T", "Umlaufdauer", T, "s")], gesucht: ["ω", "Winkelgeschwindigkeit", "rad/s", { units: ["rad/s", "Hz", "m/s", "s"] }],
      formel: F("ω = 2π : T", "2*π/T", ["ω", "T"], OM_FALSCH, undefined, "In einer Umlaufdauer überstreicht der Radius den Vollwinkel 2π (im Bogenmaß)."),
      antwort: "Die Winkelgeschwindigkeit beträgt {wert}.",
      zusammen: false, antwortsatz: false,
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, [
      { k: "Karussell", t: (r: string, w: string) => `Ein Karussell dreht sich mit der Winkelgeschwindigkeit ${w}. Ein Kind sitzt im Abstand ${r} von der Achse.`, w: [0.3, 0.4, 0.5, 0.6, 0.8], r: [1.5, 2, 3, 4] },
      { k: "Schleuder", t: (r: string, w: string) => `Eine Wäscheschleuder dreht sich mit ${w}. Ein Wäschestück liegt am Rand der Trommel mit dem Radius ${r}.`, w: [15, 20, 25, 30], r: [0.2, 0.25, 0.3] },
      { k: "Propeller", t: (r: string, w: string) => `Ein Propeller dreht sich mit ${w}. Die Spitze eines Blattes ist ${r} von der Achse entfernt.`, w: [30, 50, 80, 100], r: [0.5, 1, 1.5] },
      { k: "Bohrer", t: (r: string, w: string) => `Ein Bohrfutter dreht sich mit ${w}. Ein Punkt am Rand liegt ${r} von der Achse entfernt.`, w: [100, 200, 300, 400], r: [0.01, 0.02, 0.03] },
      { k: "Rad", t: (r: string, w: string) => `Ein Rad dreht sich mit ${w}. Ein Punkt am Rand hat den Abstand ${r} von der Nabe.`, w: [5, 8, 10, 12], r: [0.3, 0.35, 0.4] },
    ]);
    const om = pick(rng, x.w), r = pick(rng, x.r);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(r, "m"), zg(om, "rad/s"))} Wie groß ist die Bahngeschwindigkeit?`,
      gegeben: [G("ω", "Winkelgeschwindigkeit", om, "rad/s"), G("r", "Radius", r, "m")], gesucht: ["v", "Bahngeschwindigkeit", "m/s", { units: ["m/s", "rad/s", "m", "s"] }],
      formel: F("v = ω · r", "ω*r", ["v", "ω", "r"], [{ gleichung: "v = ω : r", grund: "Je weiter außen ein Punkt liegt, desto schneller ist er. Die Geschwindigkeit wächst mit r." }, { gleichung: "v = r : ω", grund: "Die Bahngeschwindigkeit ist ω mal r, nicht r durch ω." }, { gleichung: "v = ω · r²", grund: "Der Radius geht linear ein, nicht im Quadrat. Die Bahngeschwindigkeit ist ω mal r." }]),
      antwort: "Die Bahngeschwindigkeit beträgt {wert}.",
    }, 2, rng);
  }
  const x = pick(rng, [
    { k: "Schallplatte", t: (a: string, b: string, v: string) => `Auf einer Schallplatte liegt ein Punkt A im Abstand ${a} und ein Punkt B im Abstand ${b} von der Mitte. A hat die Bahngeschwindigkeit ${v}.`, r1: [0.04, 0.05, 0.06], paare: [[0.1, 2], [0.15, 2], [0.2, 2], [0.1, 2.5], [0.2, 2.5]] as [number, number][] },
    { k: "Karussell", t: (a: string, b: string, v: string) => `Auf einem Karussell sitzt ein Kind A im Abstand ${a} und ein Kind B im Abstand ${b} von der Achse. Kind A bewegt sich mit ${v}.`, r1: [1, 1.5, 2], paare: [[1, 2], [1.5, 2], [2, 2], [1, 2.5], [2, 2.5], [1, 3], [2, 3]] as [number, number][] },
    { k: "Drehscheibe", t: (a: string, b: string, v: string) => `Auf einer Drehscheibe liegen zwei Münzen im Abstand ${a} und ${b} von der Achse. Die innere Münze hat die Bahngeschwindigkeit ${v}.`, r1: [0.1, 0.15, 0.2], paare: [[0.3, 2], [0.4, 2], [0.5, 2], [0.2, 2.5], [0.4, 2.5], [0.3, 3]] as [number, number][] },
    { k: "Ventilator", t: (a: string, b: string, v: string) => `Bei einem Ventilator hat ein Punkt A im Abstand ${a} von der Achse die Bahngeschwindigkeit ${v}. Ein Punkt B liegt im Abstand ${b} von der Achse.`, r1: [0.05, 0.1, 0.15], paare: [[2, 2], [3, 2], [4, 2], [2, 2.5], [4, 2.5], [2, 3], [3, 3]] as [number, number][] },
  ]);
  const r1 = pick(rng, x.r1);
  const [v1, verhaeltnis] = pick(rng, x.paare);
  const r2 = rund(r1 * verhaeltnis, 6);
  return rechne({
    kontext: x.k, aufgabe: `${x.t(zg(r1, "m"), zg(r2, "m"), zg(v1, "m/s")).replace(/\.$/, "")}; beide Punkte bewegen sich auf demselben Körper. Wie groß ist die Bahngeschwindigkeit von B?`,
    gegeben: [G("v₁", "Geschwindigkeit von A", v1, "m/s"), G("r₁", "Radius von A", r1, "m"), G("r₂", "Radius von B", r2, "m")], gesucht: ["v₂", "Geschwindigkeit von B", "m/s", { units: ["m/s", "rad/s", "m", "s"] }],
    formel: F("v₂ = v₁ · r₂ : r₁", "v₁*r₂/r₁", ["v₂", "v₁", "r₁", "r₂"], [{ gleichung: "v₂ = v₁", grund: "Beide Punkte haben dieselbe Winkelgeschwindigkeit, aber nicht dieselbe Bahngeschwindigkeit. Weiter außen ist ein Punkt schneller." }, { gleichung: "v₂ = v₁ · (r₁ : r₂)", grund: "Zähler und Nenner sind vertauscht. Der äußere Punkt ist schneller, nicht langsamer." }, { gleichung: "v₂ = v₁ + r₂ − r₁", grund: "Radius und Geschwindigkeit werden nicht addiert. Beim gleichen ω wächst v im Verhältnis der Radien." }], undefined, "Beide Punkte haben dasselbe ω. Wie wirkt sich ein größerer Radius auf die Bahngeschwindigkeit aus?"),
    antwort: `Punkt B bewegt sich mit {wert}.`,
  }, 3, rng);
}
export const kinKreisWinkel: BlockDef = block("kin-kreis-winkel", kreisWinkel, { 1: "wtr" });

// ---------------------------------------------------------------------------

const VERGLEICH_1: Zusammenhang[] = [
  { kontext: "r-v", ursache: (k) => `Ein Karussell dreht sich mit gleichbleibender Umlaufdauer. Der Abstand eines Kindes von der Achse wird ${k}.`, wirkung: "Was passiert mit seiner Bahngeschwindigkeit?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Welchen Weg legt ein Punkt weiter außen bei einem Umlauf zurück?", erklaerung: (k, f) => `Bei gleicher Umlaufdauer wächst der Weg pro Umlauf mit dem Radius. Der Faktor ${k} beim Radius gilt auch für die Bahngeschwindigkeit (Faktor ${zahlText(rund(f, 4))}).` },
  { kontext: "f-T", ursache: (k) => `Die Frequenz einer Kreisbewegung wird ${k}.`, wirkung: "Was passiert mit der Umlaufdauer?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Was bedeutet eine größere Frequenz für die Dauer eines Umlaufs?", erklaerung: (k, f) => `Frequenz und Umlaufdauer sind Kehrwerte. Der Faktor ${k} bei der Frequenz ergibt den Faktor ${zahlText(rund(f, 4))} bei der Umlaufdauer.` },
  { kontext: "f-v", ursache: (k) => `Bei einem Rad wird die Frequenz ${k}. Der Radius bleibt gleich.`, wirkung: "Was passiert mit der Bahngeschwindigkeit eines Punktes am Rand?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Wie oft läuft der Punkt bei größerer Frequenz in einer Sekunde herum?", erklaerung: (k, f) => `Bei gleichem Radius wächst der Weg pro Sekunde mit der Frequenz. Der Faktor ${k} bei der Frequenz gilt auch für die Bahngeschwindigkeit (Faktor ${zahlText(rund(f, 4))}).` },
  { kontext: "T-v", ursache: (k) => `Ein Punkt kreist auf einer festen Kreisbahn. Die Umlaufdauer wird ${k}.`, wirkung: "Was passiert mit der Bahngeschwindigkeit?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Der Weg pro Umlauf bleibt gleich. Was macht die längere Zeit mit dem Tempo?", erklaerung: (k, f) => `Bei gleichem Radius ist die Bahngeschwindigkeit umgekehrt proportional zur Umlaufdauer. Der Faktor ${k} bei der Umlaufdauer ergibt den Faktor ${zahlText(rund(f, 4))} bei der Geschwindigkeit.` },
  { kontext: "f-w", ursache: (k) => `Die Frequenz einer Drehung wird ${k}.`, wirkung: "Was passiert mit der Winkelgeschwindigkeit?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Wie hängt ein voller Umlauf im Bogenmaß mit der Frequenz zusammen?", erklaerung: (k, f) => `Die Winkelgeschwindigkeit ist der Winkel pro Zeit. Der Faktor ${k} bei der Frequenz gilt auch für die Winkelgeschwindigkeit (Faktor ${zahlText(rund(f, 4))}).` },
];
const VERGLEICH_2: Zusammenhang[] = [
  { kontext: "r-T gleich", ursache: (k) => `Bei einer Kreisbewegung werden der Radius und die Umlaufdauer beide ${k}.`, wirkung: "Was passiert mit der Bahngeschwindigkeit?", f: () => 1, ks: [2, 3, 4], hinweis: "Was passiert, wenn Zähler und Nenner im Bruch für die Geschwindigkeit mit demselben Faktor wachsen?", erklaerung: (k, f) => `Radius und Umlaufdauer ändern sich mit demselben Faktor ${k}. In der Formel stehen sie in Zähler und Nenner, deshalb bleibt die Bahngeschwindigkeit gleich (Faktor ${zahlText(rund(f, 4))}).` },
  { kontext: "f und r", ursache: (k) => `Bei einer Drehung wird die Frequenz ${k}, gleichzeitig wird der Radius halbiert.`, wirkung: "Was passiert mit der Bahngeschwindigkeit?", f: (k) => k / 2, ks: [2, 4], hinweis: "Beide Größen stehen im Zähler der Formel für die Bahngeschwindigkeit. Wie wirken ihre Faktoren zusammen?", erklaerung: (k, f) => `Die Bahngeschwindigkeit wächst mit der Frequenz und mit dem Radius. Der Faktor ${k} bei der Frequenz und der Faktor 0,5 beim Radius ergeben zusammen den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "T und r", ursache: (k) => `Die Umlaufdauer einer Kreisbewegung wird ${k}, gleichzeitig wird der Radius halbiert.`, wirkung: "Was passiert mit der Bahngeschwindigkeit?", f: (k) => 0.5 / k, ks: [2, 4], hinweis: "Die Umlaufdauer steht im Nenner, der Radius im Zähler. Wie wirken die beiden Änderungen zusammen?", erklaerung: (k, f) => `Der Radius halbiert sich, die Umlaufdauer wird ${k}-mal so groß. Zusammen ergibt das den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "f und r doppelt", ursache: (k) => `Bei einer Drehung werden die Frequenz und der Radius beide ${k}.`, wirkung: "Was passiert mit der Bahngeschwindigkeit?", f: (k) => k * k, ks: [2, 3], hinweis: "Beide Größen stehen im Zähler. Wie wirken zwei gleiche Faktoren zusammen?", erklaerung: (k, f) => `Frequenz und Radius werden beide ${k}-mal so groß. Zusammen ergibt das den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "ω und r", ursache: (k) => `Bei einer Drehung wird die Winkelgeschwindigkeit ${k}, gleichzeitig wird der Radius halbiert.`, wirkung: "Was passiert mit der Bahngeschwindigkeit?", f: (k) => k / 2, ks: [2, 4], hinweis: "Die Bahngeschwindigkeit ist $v = \\omega \\cdot r$. Wie wirken beide Änderungen zusammen?", erklaerung: (k, f) => `Der Faktor ${k} bei der Winkelgeschwindigkeit und der Faktor 0,5 beim Radius ergeben zusammen den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "v und r", ursache: (k) => `Bei einer Kreisbahn werden die Bahngeschwindigkeit und der Radius beide ${k}.`, wirkung: "Was passiert mit der Umlaufdauer?", f: () => 1, ks: [2, 3, 4], hinweis: "Der Weg pro Umlauf und das Tempo wachsen im gleichen Verhältnis. Was folgt für die Dauer?", erklaerung: (k, f) => `Weg und Tempo wachsen beide mit dem Faktor ${k}. Die Umlaufdauer bleibt deshalb gleich (Faktor ${zahlText(rund(f, 4))}).` },
];
const VERGLEICH_3: Frage[] = [
  { kontext: "Begründung Fahrrad", frage: "Ein Fahrrad fährt schneller. Warum dreht sich das Hinterrad dann mit größerer Frequenz?", richtig: "Mehr Weg pro Sekunde ergibt mehr Umdrehungen.", falsche: [
    falsch("Das Rad wird dabei größer, weil es schneller rollt.", "verwechselt Tempo und Radius. Der Radius bleibt gleich, nur die Zahl der Umdrehungen wächst."),
    falsch("Die Umlaufdauer wird größer, weil das Tempo steigt.", "widerspricht der höheren Frequenz: Bei mehr Umdrehungen pro Sekunde dauert eine Umdrehung kürzer."),
    falsch("Der Umfang des Rades wächst, weil das Tempo steigt.", "stimmt nicht: Der Umfang hängt nur vom Radius ab, nicht vom Tempo."),
    falsch("Die Frequenz hängt nicht vom Tempo ab, sondern nur vom Fahrer.", "übersieht, dass bei festem Umfang die Frequenz proportional zum Tempo ist."),
    falsch("Die Frequenz ist nur vom Fahrer abhängig, nicht vom Tempo.", "lässt den Zusammenhang zwischen Tempo, Umfang und Umdrehungen außer Acht."),
  ], hinweis: "Wie viel Weg schafft das Rad bei einer Umdrehung?", erklaerung: "Die Geschwindigkeit ist Umfang mal Frequenz. Bei festem Umfang wächst die Frequenz mit dem Tempo." },
  { kontext: "Begründung Erde", frage: "Ein Mensch am Äquator und ein Mensch in Hannover drehen sich mit der Erde. Wer hat die größere Bahngeschwindigkeit?", richtig: "Der Mensch am Äquator, weil sein Kreis größer ist.", falsche: [
    falsch("Der Mensch in Hannover, weil er weiter nördlich liegt.", "verwechselt die Lage mit dem Radius. In Hannover ist der Kreis um die Erdachse kleiner."),
    falsch("Beide gleich schnell, weil die Erde als Ganzes dreht.", "übersieht, dass beide zwar dieselbe Umlaufdauer haben, aber verschiedene Kreise durchlaufen."),
    falsch("Der Mensch in Hannover, weil seine Umlaufdauer kürzer ist.", "stimmt nicht: Beide brauchen für einen Umlauf genau einen Tag."),
    falsch("Der Mensch am Äquator, weil seine Umlaufdauer länger ist.", "nennt den richtigen Ort, aber den falschen Grund: Die Umlaufdauer ist überall gleich."),
    falsch("Beide haben die Bahngeschwindigkeit null und bewegen sich nicht vom Fleck.", "verwechselt die Bewegung um die Erdachse mit der Bewegung über den Boden."),
  ], hinweis: "Welcher Kreis um die Erdachse ist am Äquator größer, und wie lange dauert ein Umlauf?", erklaerung: "Alle Orte drehen sich in 24 h einmal um die Achse. Am Äquator ist der Kreis am größten, also ist dort die Bahngeschwindigkeit am größten." },
  { kontext: "Begründung Winkel", frage: "Warum eignet sich die Winkelgeschwindigkeit gut, um eine Drehung als Ganzes zu beschreiben?", richtig: "Sie ist für alle Punkte gleich, die Bahngeschwindigkeit nicht.", falsche: [
    falsch("Sie ist für alle Punkte verschieden und hängt vom Radius ab.", "verwechselt Winkelgeschwindigkeit und Bahngeschwindigkeit. Nur die Bahngeschwindigkeit hängt vom Radius ab."),
    falsch("Sie ist immer genau gleich der Bahngeschwindigkeit.", "setzt zwei Größen mit verschiedenen Einheiten gleich: rad/s und m/s."),
    falsch("Sie hat keine Einheit, weil sie nur einen Winkel beschreibt.", "übersieht, dass ein Winkel pro Zeit die Einheit rad/s hat."),
    falsch("Sie hängt von der Masse und der Größe des Körpers ab.", "bringt eine Größe ins Spiel, die bei der Kinematik der Drehung keine Rolle spielt."),
    falsch("Sie ist nur für kleine und leichte Körper definiert.", "stimmt nicht: Auch eine große Scheibe hat für alle ihre Punkte dieselbe Winkelgeschwindigkeit."),
  ], hinweis: "Welche Größe ändert sich mit dem Abstand von der Achse, welche nicht?", erklaerung: "Alle Punkte überstreichen in derselben Zeit denselben Winkel. Die Bahngeschwindigkeit ist dagegen ω · r." },
  { kontext: "Begründung v", frage: "Zwei Kinder sitzen auf einem Karussell, das eine nahe der Achse, das andere am Rand. Welche Aussage ist richtig?", richtig: "Beide brauchen gleich lang, außen ist der Weg größer.", falsche: [
    falsch("Das Kind außen hat die kleinere Umlaufdauer, deshalb ist es schneller.", "stimmt nicht: Alle Punkte des Karussells brauchen für einen Umlauf gleich lang."),
    falsch("Beide haben dieselbe Bahngeschwindigkeit, weil sie sich auf demselben Karussell befinden.", "übersieht, dass der äußere Punkt in derselben Zeit einen längeren Weg zurücklegt."),
    falsch("Das Kind innen ist schneller, weil es einen kürzeren Weg hat.", "verwechselt kurzen Weg mit hoher Geschwindigkeit. Der kurze Weg wird in derselben Zeit zurückgelegt."),
    falsch("Das Kind außen hat dieselbe Bahngeschwindigkeit, aber eine größere Frequenz.", "stimmt nicht: Die Frequenz ist für alle Punkte des Karussells gleich."),
    falsch("Das Kind innen hat die größere Frequenz und ist deshalb schneller.", "stimmt nicht: Die Frequenz ist überall gleich, nur der Radius unterscheidet sich."),
  ], hinweis: "Was ist bei beiden Kindern gleich, was verschieden?", erklaerung: "Alle Punkte des Karussells brauchen für einen Umlauf gleich lang. Weiter außen ist der Weg pro Umlauf größer, also die Bahngeschwindigkeit." },
  { kontext: "Begründung ω", frage: "Warum ist die Winkelgeschwindigkeit für alle Punkte einer rotierenden Scheibe gleich?", richtig: "Weil alle Punkte in derselben Zeit denselben Winkel überstreichen.", falsche: [
    falsch("Weil alle Punkte auf der Scheibe dieselbe Bahngeschwindigkeit haben.", "verwechselt die beiden Geschwindigkeiten: Die Bahngeschwindigkeit ist weiter außen größer."),
    falsch("Weil alle Punkte denselben Abstand von der Drehachse haben.", "stimmt nicht: Die Punkte liegen in verschiedenen Abständen von der Achse."),
    falsch("Weil die Winkelgeschwindigkeit nicht von der Zeit abhängt.", "verwechselt eine gleichförmige Drehung mit einer allgemeinen Aussage über die Zeit."),
    falsch("Weil die Scheibe keine Masse hat und deshalb überall gleich schnell dreht.", "bringt die Masse ins Spiel, obwohl sie für die Winkelgeschwindigkeit keine Rolle spielt."),
    falsch("Weil alle Punkte gleich weit von der Achse entfernt sind.", "wiederholt den falschen Gedanken: Die Abstände sind gerade verschieden."),
  ], hinweis: "Wie viel dreht sich die Scheibe als Ganzes in einer Sekunde?", erklaerung: "Die Scheibe dreht sich als Ganzes. Jeder Punkt überstreicht in derselben Zeit denselben Winkel, deshalb hat jeder Punkt dasselbe ω." },
  { kontext: "Begründung T", frage: "Eine Kreisbewegung läuft doppelt so schnell ab (doppelte Frequenz). Was folgt für die Umlaufdauer?", richtig: "Sie halbiert sich, weil doppelt so viele Umläufe passen.", falsche: [
    falsch("Sie verdoppelt sich, weil die Frequenz doppelt so groß ist.", "verwechselt Frequenz und Umlaufdauer: Sie sind Kehrwerte, nicht gleichgerichtet."),
    falsch("Sie bleibt gleich, denn nur der Radius der Bahn bestimmt sie.", "übersieht, dass die Umlaufdauer bei fester Bahn von der Frequenz abhängt."),
    falsch("Sie vervierfacht sich, weil die Frequenz im Quadrat eingeht.", "überträgt eine quadratische Abhängigkeit, die hier nicht gilt."),
    falsch("Sie wird fast null bei sehr großer Frequenz.", "verwechselt eine sehr kleine Dauer mit dem Wert null."),
    falsch("Sie ändert sich nicht, weil sie nur vom Radius abhängt.", "stimmt nicht: Bei doppelter Frequenz halbiert sich die Umlaufdauer."),
  ], hinweis: "Wie hängen Frequenz und Umlaufdauer zusammen?", erklaerung: "$T = \\frac{1}{f}$: Doppelte Frequenz bedeutet halbe Umlaufdauer." },
  { kontext: "Begründung Zeiger", frage: "Der Minutenzeiger und der Stundenzeiger einer Uhr sind gleich lang. Welcher Zeiger hat die größere Bahngeschwindigkeit der Spitze?", richtig: "Der Minutenzeiger, weil er den Kreis in einer Stunde schafft.", falsche: [
    falsch("Der Stundenzeiger, denn er ist dicker und schwerer.", "nennt eine Eigenschaft, die für die Bahngeschwindigkeit keine Rolle spielt."),
    falsch("Beide gleich, denn beide Spitzen laufen auf demselben Kreis.", "übersieht, dass die Spitzen für einen Umlauf verschiedene Zeiten brauchen."),
    falsch("Der Stundenzeiger, denn seine Umlaufdauer ist größer als die des Minutenzeigers.", "verwechselt größere Umlaufdauer mit größerer Geschwindigkeit: Bei gleichem Weg ist die längere Zeit langsamer."),
    falsch("Der Minutenzeiger, denn seine Frequenz ist kleiner als die des Stundenzeigers.", "nennt den richtigen Zeiger, aber den falschen Grund: Seine Frequenz ist größer."),
    falsch("Beide gleich, weil sie sich beide auf einem Kreis drehen.", "lässt die verschiedene Umlaufdauer außer Acht."),
  ], hinweis: "Bei gleichem Weg: Was macht eine längere Zeit mit dem Tempo?", erklaerung: "Bei gleichem Radius hängt die Bahngeschwindigkeit nur von der Umlaufdauer ab. Der Minutenzeiger braucht weniger Zeit und ist deshalb schneller." },
  { kontext: "Begründung Radius", frage: "Ein Satellit soll eine Erdumkreisung in kürzerer Zeit schaffen, ohne den Radius zu ändern. Was muss sich ändern?", richtig: "Die Bahngeschwindigkeit muss größer werden, der Weg bleibt gleich.", falsche: [
    falsch("Die Bahngeschwindigkeit muss kleiner werden, weil die Zeit kürzer ist.", "verwechselt die Richtung: Bei gleichem Weg und kürzerer Zeit wird die Geschwindigkeit größer."),
    falsch("Die Bahngeschwindigkeit bleibt gleich, nur die Masse ändert sich.", "bringt die Masse ins Spiel, obwohl sie den Umlauf nicht schneller macht."),
    falsch("Der Radius muss größer werden, obwohl er gleich bleiben soll.", "widerspricht der Bedingung, dass der Radius unverändert bleibt."),
    falsch("Die Frequenz muss kleiner werden, weil die Umlaufdauer kürzer ist.", "verwechselt Frequenz und Umlaufdauer: Kürzere Dauer bedeutet größere Frequenz."),
    falsch("Die Masse des Satelliten muss kleiner werden, damit er schneller ist.", "ändert nichts an der Umlaufzeit bei fester Bahn."),
  ], hinweis: "Wie berechnest du aus Weg und Zeit die Geschwindigkeit?", erklaerung: "Bei festem Radius ist der Weg pro Umlauf fest. Eine kürzere Umlaufdauer bedeutet dann eine größere Geschwindigkeit." },
];
function kreisVergleich(level: Level, rng: Rng): Gen {
  if (level === 1) return faktorFrage(VERGLEICH_1, rng);
  if (level === 2) return faktorFrage(VERGLEICH_2, rng);
  return frage(VERGLEICH_3, rng);
}
export const kinKreisVergleich: BlockDef = block("kin-kreis-vergleich", kreisVergleich);

// ===========================================================================
// 1.8 Zentripetalbeschleunigung

const RICHTUNG_1: Frage[] = [
  { kontext: "Kettenkarussell", frage: "Ein Sitz eines Kettenkarussells fliegt mit konstantem Tempo auf einer waagerechten Kreisbahn. Wohin zeigt die Beschleunigung des Sitzes?", richtig: "Waagerecht zur Drehachse, also zum Mittelpunkt der Kreisbahn.", falsche: [
    falsch("Schräg nach außen, in Richtung der Ketten.", "beschreibt die Aufhängung, nicht die Beschleunigung. Die zeigt zum Kreismittelpunkt."),
    falsch("In Bewegungsrichtung, weil der Sitz vorwärts fliegt.", "verwechselt die Geschwindigkeit mit der Beschleunigung. Die Geschwindigkeit zeigt tangential."),
    falsch("Senkrecht nach oben, weil der Sitz hängt.", "verwechselt die Haltekraft der Kette mit der Beschleunigung."),
    falsch("Entgegen der Bewegungsrichtung, weil der Sitz gebremst wird.", "stimmt nicht: Das Tempo bleibt konstant, nur die Richtung ändert sich."),
    falsch("Senkrecht nach unten, weil die Gewichtskraft wirkt.", "nennt eine Kraft, aber nicht die Richtung der resultierenden Beschleunigung."),
  ], hinweis: "Wohin wird die Geschwindigkeit des Sitzes gedreht?", erklaerung: "Der Sitz bewegt sich auf einem waagerechten Kreis. Dessen Mittelpunkt liegt auf der Drehachse, dorthin zeigt die Beschleunigung." },
  { kontext: "Zentrifuge", frage: "Eine Probe in einer Zentrifuge bewegt sich mit konstantem Tempo auf einem Kreis. Wohin zeigt ihre Beschleunigung?", richtig: "Zur Drehachse der Zentrifuge.", falsche: [
    falsch("Von der Drehachse weg, weil die Probe nach außen gedrückt wird.", "verwechselt das Gefühl der Trägheit mit der Beschleunigung. Die zeigt zur Achse."),
    falsch("In Bewegungsrichtung, weil die Probe kreist.", "verwechselt die tangentiale Geschwindigkeit mit der Beschleunigung."),
    falsch("Entgegen der Bewegungsrichtung, weil die Probe abgebremst wird.", "stimmt nicht: Das Tempo bleibt konstant, nur die Richtung ändert sich."),
    falsch("Senkrecht zur Kreisebene, weil die Zentrifuge flach liegt.", "verwechselt die Ebene der Kreisbahn mit der Richtung der Beschleunigung."),
    falsch("Sie hat keine Richtung, weil die Beschleunigung null ist.", "übersieht, dass sich die Richtung der Geschwindigkeit ständig ändert."),
  ], hinweis: "Wohin dreht sich die Geschwindigkeit der Probe?", erklaerung: "Die Geschwindigkeit der Probe dreht sich zur Achse hin. Die Beschleunigung zeigt zum Mittelpunkt des Kreises." },
  { kontext: "Rechtskurve", frage: "Eine Radfahrerin fährt mit gleichbleibendem Tempo eine Rechtskurve. Wohin zeigt ihre Beschleunigung?", richtig: "Nach rechts, zur Kurveninnenseite.", falsche: [
    falsch("Nach links, zur Kurvenaußenseite, weil sie nach außen getragen wird.", "verwechselt die Trägheitsempfindung mit der Beschleunigung. Die zeigt in die Kurve hinein."),
    falsch("Nach vorn, in Fahrtrichtung, weil sie vorwärts fährt.", "verwechselt die Geschwindigkeit mit der Beschleunigung."),
    falsch("Nach hinten, gegen die Fahrtrichtung, weil sie bremst.", "stimmt nicht: Das Tempo bleibt gleich, nur die Richtung ändert sich."),
    falsch("Nach unten, weil die Gewichtskraft wirkt.", "nennt eine Kraft, aber nicht die Richtung der resultierenden Beschleunigung."),
    falsch("Sie hat keine Beschleunigung, weil das Tempo konstant ist.", "übersieht die Änderung der Richtung."),
  ], hinweis: "Wohin dreht sich ihre Geschwindigkeit in der Kurve?", erklaerung: "In einer Rechtskurve dreht sich die Geschwindigkeit nach rechts. Die Beschleunigung zeigt nach rechts, zum Mittelpunkt des Kreisbogens." },
  { kontext: "Zeiger", frage: "Die Spitze des Sekundenzeigers einer Uhr bewegt sich auf einem Kreis. Wohin zeigt ihre Beschleunigung?", richtig: "Zur Mitte des Zifferblatts.", falsche: [
    falsch("Von der Mitte weg, weil die Spitze nach außen zeigt.", "verwechselt die Lage der Spitze mit der Richtung der Beschleunigung."),
    falsch("In Richtung der Zeigerbewegung, weil die Spitze weiterläuft.", "verwechselt die Geschwindigkeit mit der Beschleunigung."),
    falsch("Entgegen der Zeigerbewegung, weil die Spitze gebremst wird.", "stimmt nicht: Das Tempo bleibt konstant, nur die Richtung ändert sich."),
    falsch("Zur 12 hin, weil dort der Anfang des Zifferblatts liegt.", "nennt eine Richtung auf dem Zifferblatt, aber nicht die Richtung zum Kreismittelpunkt."),
    falsch("Zur Zeigerspitze selbst, weil dort die Bewegung stattfindet.", "verwechselt den Ort der Bewegung mit der Richtung der Beschleunigung."),
  ], hinweis: "Wo liegt der Mittelpunkt des Kreises, auf dem die Spitze läuft?", erklaerung: "Die Spitze des Zeigers bewegt sich auf einem Kreis um die Achse. Ihre Beschleunigung zeigt zur Achse." },
  { kontext: "Karussell", frage: "Ein Kind sitzt auf einem Karussell und bewegt sich mit gleichbleibender Geschwindigkeit auf einer Kreisbahn. Wohin zeigt seine Beschleunigung?", richtig: "Zum Mittelpunkt des Kreises.", falsche: [
    falsch("In Bewegungsrichtung, weil das Kind vorwärts fährt.", "verwechselt die Geschwindigkeit mit der Beschleunigung."),
    falsch("Vom Mittelpunkt weg, weil das Kind nach außen gedrückt wird.", "verwechselt die Trägheitsempfindung mit der Beschleunigung."),
    falsch("Entgegen der Bewegungsrichtung, weil das Kind gebremst wird.", "stimmt nicht: Das Tempo bleibt konstant, nur die Richtung ändert sich."),
    falsch("Senkrecht nach oben, weil das Kind sitzt.", "nennt eine Richtung, die nicht zum Kreismittelpunkt zeigt."),
  ], hinweis: "Die Geschwindigkeit ändert ihre Richtung. Wohin wird sie gedreht?", erklaerung: "Die Geschwindigkeit zeigt tangential. Sie dreht sich zum Kreismittelpunkt hin, also zeigt die Beschleunigung dorthin (Zentripetalbeschleunigung)." },
  { kontext: "Satellit", frage: "Ein Satellit umkreist die Erde auf einer Kreisbahn mit konstantem Betrag der Geschwindigkeit. Wohin zeigt seine Beschleunigung?", richtig: "Zum Erdmittelpunkt.", falsche: [
    falsch("In Flugrichtung des Satelliten, weil er vorwärts fliegt.", "verwechselt die Geschwindigkeit mit der Beschleunigung. Die Geschwindigkeit zeigt tangential zur Bahn."),
    falsch("Von der Erde weg, weil der Satellit auf seiner Bahn bleibt.", "verwechselt die Trägheitsempfindung mit der Beschleunigung. Die zeigt zum Kreismittelpunkt."),
    falsch("Entgegen der Flugrichtung, weil der Satellit gebremst wird.", "stimmt nicht: Der Betrag der Geschwindigkeit bleibt konstant, nur die Richtung ändert sich."),
    falsch("Zur Sonne, weil die Sonne den Satelliten anzieht.", "nennt eine Kraft, die für die Bahn um die Erde keine Rolle spielt."),
  ], hinweis: "Wohin dreht sich die Geschwindigkeit des Satelliten?", erklaerung: "Die Geschwindigkeit zeigt tangential zur Bahn. Sie dreht sich zum Erdmittelpunkt hin, also zeigt die Beschleunigung dorthin." },
  { kontext: "Hammerwurf", frage: "Eine Hammerwerferin lässt den Hammer auf einem waagerechten Kreis kreisen. Wohin zeigt die Beschleunigung des Hammers?", richtig: "Zur Hammerwerferin, also zum Mittelpunkt des Kreises.", falsche: [
    falsch("Von der Hammerwerferin weg, weil der Hammer nach außen strebt.", "verwechselt die Trägheitsempfindung mit der Beschleunigung. Die zeigt zum Kreismittelpunkt."),
    falsch("In die Richtung, in die der Hammer gerade fliegt.", "verwechselt die tangentiale Geschwindigkeit mit der Beschleunigung."),
    falsch("Senkrecht nach unten, weil der Hammer schwer ist.", "nennt die Gewichtskraft, aber nicht die Richtung der Beschleunigung."),
    falsch("Entgegen der Richtung, in die der Hammer gerade fliegt.", "verwechselt die Richtungsänderung mit einer Bremsung."),
  ], hinweis: "Wohin wird die Geschwindigkeit des Hammers gedreht?", erklaerung: "Die Geschwindigkeit zeigt tangential. Sie dreht sich zum Mittelpunkt hin, also zeigt die Beschleunigung zur Hammerwerferin." },
  { kontext: "Auto in der Kurve", frage: "Ein Auto fährt mit konstantem Tempo durch eine Kurve. Wohin zeigt seine Beschleunigung?", richtig: "Zur Kurveninnenseite, also zum Mittelpunkt des Kreisbogens.", falsche: [
    falsch("Zur Kurvenaußenseite, weil das Auto nach außen getragen wird.", "verwechselt die Trägheitsempfindung mit der Beschleunigung. Die zeigt in die Kurve hinein."),
    falsch("In Fahrtrichtung, weil das Auto vorwärtsfährt.", "verwechselt die Geschwindigkeit mit der Beschleunigung."),
    falsch("Entgegen der Fahrtrichtung, weil das Auto langsamer wird.", "stimmt nicht: Das Tempo bleibt konstant, nur die Richtung ändert sich."),
    falsch("Sie ist null bei konstantem Tempo.", "übersieht die Änderung der Richtung."),
  ], hinweis: "Wohin dreht sich die Geschwindigkeit in der Kurve?", erklaerung: "Das Auto ändert die Richtung seiner Geschwindigkeit. Dazu wird es zur Kurveninnenseite beschleunigt." },
  { kontext: "Mond", frage: "Der Mond umkreist die Erde. Wohin zeigt die Beschleunigung des Mondes?", richtig: "Zur Erde.", falsche: [
    falsch("Zur Sonne, weil die Sonne stärker anzieht.", "nennt eine Kraft, die für die Bahn um die Erde nicht die Richtung bestimmt."),
    falsch("In Richtung der Mondbewegung, weil der Mond weiterfliegt.", "verwechselt die Geschwindigkeit mit der Beschleunigung."),
    falsch("Von der Erde weg, weil der Mond Abstand hält.", "verwechselt die Trägheitsempfindung mit der Beschleunigung."),
    falsch("Entgegen der Mondbewegung, weil der Mond gebremst wird.", "stimmt nicht: Der Betrag der Geschwindigkeit bleibt fast konstant."),
  ], hinweis: "Wo liegt der Mittelpunkt der Mondbahn?", erklaerung: "Der Mond bewegt sich fast auf einem Kreis um die Erde. Die Beschleunigung zeigt zum Mittelpunkt, also zur Erde." },
];

/**
 * Skizze für Stufe 2: Kreisbahn mit zwei dicht benachbarten Punkten P₁ und P₂, den Geschwindigkeitspfeilen v₁ und v₂
 * und dem überstrichenen Winkel Δφ am Mittelpunkt (Befund K: Zeichnung ohne Bild).
 */
function richtungSkizze(): SketchContent {
  const M: [number, number] = [4.4, 3.4];
  const R = 2.7;
  const punkt = (w: number): [number, number] => [M[0] + R * Math.cos((w * Math.PI) / 180), M[1] + R * Math.sin((w * Math.PI) / 180)];
  const tangente = (w: number): [number, number] => [-Math.sin((w * Math.PI) / 180), Math.cos((w * Math.PI) / 180)];
  const P1 = punkt(72), P2 = punkt(46);
  const t1 = tangente(72), t2 = tangente(46);
  const L = 1.9;
  return {
    t: "sketch", width: 9, height: 7,
    alt: "Kreisbahn mit Mittelpunkt M, den dicht benachbarten Punkten P₁ und P₂, den Geschwindigkeitspfeilen v₁ und v₂ und dem Winkel Δφ am Mittelpunkt.",
    items: [
      { k: "circle", center: M, r: R, dashed: true, color: "g2", dot: true, label: "M" },
      { k: "line", from: M, to: P1, dashed: true, color: "g2" },
      { k: "line", from: M, to: P2, dashed: true, color: "g2" },
      { k: "angle", at: M, a: P1, b: P2, label: "Δφ", r: 1.1 },
      { k: "mark", at: P1, label: "P₁", place: "w" },
      { k: "mark", at: P2, label: "P₂", place: "e" },
      { k: "line", from: P1, to: [P1[0] + L * t1[0], P1[1] + L * t1[1]], arrow: true, thick: true, color: "g1", label: "v₁", side: "left" },
      { k: "line", from: P2, to: [P2[0] + L * t2[0], P2[1] + L * t2[1]], arrow: true, thick: true, color: "g1", label: "v₂", side: "right" },
    ],
  };
}

const RICHTUNG_2: Frage[] = [
  { kontext: "Betrag Δv", situation: "Die Pfeile $v_1$ und $v_2$ sind gleich lang und schließen den kleinen Winkel $\\Delta\\varphi$ ein.", frage: "Wie groß ist der Betrag $|\\Delta\\vec{v}|$ ungefähr?", richtig: "$|\\Delta\\vec{v}| \\approx v \\cdot \\Delta\\varphi$, also die Bogenlänge.", falsche: [
    falsch("$|\\Delta\\vec{v}| = 2v$, weil beide Pfeile gleich lang sind.", "addiert die Beträge. Bei einem kleinen Winkel liegen die Spitzen fast aufeinander, die Differenz ist klein."),
    falsch("$|\\Delta\\vec{v}| = 0$, weil die Beträge gleich sind.", "übersieht die verschiedene Richtung. Gleich ist nur der Betrag, der Vektor ändert sich."),
    falsch("$|\\Delta\\vec{v}| = v : \\Delta\\varphi$, weil die Zeit im Nenner steht.", "verwechselt den Winkel mit einer Zeit und dreht den Zusammenhang um."),
    falsch("$|\\Delta\\vec{v}| = v \\cdot r$, weil die Bahn ein Kreis ist.", "nimmt den Bahnradius statt des Winkels. Die Pfeilspitzen liegen auf einem Kreis mit dem Radius $v$."),
  ], hinweis: "Bei einem kleinen Winkel ist die Sehne ungefähr so lang wie der Bogen. Welchen Radius hat der Kreis der Pfeilspitzen?", erklaerung: "Die Pfeilspitzen liegen auf einem Kreis mit dem Radius $v$. Bei einem kleinen Winkel ist die Strecke zwischen ihnen ungefähr die Bogenlänge $v \\cdot \\Delta\\varphi$." },
  { kontext: "Δt kleiner", situation: "Das Zeitintervall $\\Delta t$ zwischen den beiden Punkten wird kleiner.", frage: "Was passiert mit dem Winkel $\\Delta\\varphi$ und mit dem Quotienten $|\\Delta\\vec{v}| : \\Delta t$?", richtig: "Winkel und $|\\Delta\\vec{v}|$ sinken, der Quotient bleibt gleich.", falsche: [
    falsch("Der Quotient wird immer größer, weil die Zeit im Nenner steht.", "verwechselt kleiner werdende Zähler und Nenner mit einem wachsenden Quotienten. Beide nehmen im gleichen Verhältnis ab."),
    falsch("Der Quotient geht gegen null bei kleiner werdendem $\\Delta\\varphi$.", "übersieht, dass $\\Delta\\varphi$ und $\\Delta t$ im gleichen Verhältnis abnehmen."),
    falsch("Der Winkel bleibt gleich, nur $|\\Delta\\vec{v}|$ wird kleiner.", "stimmt nicht: Bei kürzerer Zeit überstreicht der Körper auch einen kleineren Winkel."),
    falsch("Der Winkel wird größer, der Quotient bleibt dabei gleich.", "dreht die Richtung: Bei kürzerer Zeit wird der Winkel kleiner, nicht größer."),
  ], hinweis: "Wie hängen Winkel und Zeit bei einer gleichförmigen Drehung zusammen?", erklaerung: "Es gilt $\\Delta\\varphi = \\omega \\cdot \\Delta t$ und $|\\Delta\\vec{v}| \\approx v \\cdot \\Delta\\varphi$. Der Quotient ist deshalb $v \\cdot \\omega$ und hängt nicht von $\\Delta t$ ab." },
  { kontext: "senkrecht", situation: "Für sehr kleine Zeitintervalle liegen die Punkte P₁ und P₂ fast aufeinander.", frage: "Warum steht $\\Delta\\vec{v}$ dann fast senkrecht auf der Geschwindigkeit?", richtig: "Die Basiswinkel sind bei kleinem Winkel fast 90°.", falsche: [
    falsch("Weil $\\Delta\\vec{v}$ immer in Bewegungsrichtung zeigt.", "verwechselt die Differenz mit der Geschwindigkeit selbst."),
    falsch("Weil der Körper bei der Kreisbewegung immer schneller wird.", "stimmt nicht: Der Betrag der Geschwindigkeit bleibt gleich."),
    falsch("Weil das Dreieck in der Zeichnung immer rechtwinklig gezeichnet wird.", "verwechselt die Zeichnung mit dem Grenzfall. Erst bei sehr kleinem Winkel nähert sich der Basiswinkel 90°."),
    falsch("Weil $\\Delta\\vec{v}$ und $v_1$ bei jeder Bewegung immer gleich lang sind.", "verwechselt die Seiten des Dreiecks: $\\Delta\\vec{v}$ wird bei kleinem Winkel sehr kurz."),
  ], hinweis: "Wie groß ist die Winkelsumme im Dreieck, wenn der Winkel an der Spitze fast null ist?", erklaerung: "Bei einem kleinen Winkel an der Spitze sind die zwei gleichen Basiswinkel fast 90°. Deshalb steht $\\Delta\\vec{v}$ fast senkrecht auf $v$." },
  { kontext: "Δv Richtung", situation: "Die Skizze zeigt die Geschwindigkeiten an zwei dicht benachbarten Punkten einer Kreisbahn.", frage: "Du bildest $\\Delta\\vec{v} = v_2 - v_1$. Wohin zeigt $\\Delta\\vec{v}$?", richtig: "Ungefähr zum Mittelpunkt des Kreises.", falsche: [
    falsch("Ungefähr in Bewegungsrichtung.", "verwechselt die Differenz mit der Geschwindigkeit. Die Geschwindigkeit zeigt tangential."),
    falsch("Ungefähr vom Mittelpunkt weg.", "dreht die Richtung um. Die Geschwindigkeit wird zum Mittelpunkt hin gedreht."),
    falsch("Ungefähr entgegen der Bewegungsrichtung.", "verwechselt die Änderung der Richtung mit einer Bremsung."),
    falsch("Ungefähr senkrecht zur Kreisebene.", "verwechselt die Ebene der Bahn mit der Richtung der Änderung."),
  ], hinweis: "Wie zeichnest du die Differenz der beiden Pfeile?", erklaerung: "Die Pfeile sind gleich lang, haben aber verschiedene Richtung. Der Verbindungspfeil von der Spitze von $v_1$ zur Spitze von $v_2$ zeigt zum Kreismittelpunkt." },
  { kontext: "Länge Δv", situation: "Bei gleichem Tempo sind $v_1$ und $v_2$ gleich lang. Der Winkel zwischen ihnen wird kleiner.", frage: "Was gilt für die Länge von $\\Delta\\vec{v}$?", richtig: "$\\Delta\\vec{v}$ wird kürzer, je kleiner der Winkel ist.", falsche: [
    falsch("$\\Delta\\vec{v}$ ist immer null bei gleichen Beträgen.", "übersieht die verschiedene Richtung der beiden Pfeile."),
    falsch("$\\Delta\\vec{v}$ wird länger, je kleiner der Winkel ist.", "dreht den Zusammenhang um: Bei kleinerem Winkel liegen die Spitzen näher beieinander."),
    falsch("$\\Delta\\vec{v}$ ist unabhängig vom Winkel.", "übersieht, dass der Winkel die Richtungen und damit die Differenz bestimmt."),
    falsch("$\\Delta\\vec{v}$ ist immer so lang wie $v_1$.", "verwechselt die Differenz mit einem der beiden Pfeile."),
  ], hinweis: "Wie nah liegen die Spitzen der beiden Pfeile bei einem sehr kleinen Winkel beieinander?", erklaerung: "Bei kleinem Winkel liegen die Spitzen nah beieinander, die Differenz ist kurz. Erst die Division durch die kleine Zeit $\\Delta t$ ergibt die Beschleunigung." },
  { kontext: "Zusammenhang", situation: "Ein Körper kreist mit dem Betrag $v$ und der Winkelgeschwindigkeit $\\omega$.", frage: "Welcher Zusammenhang ergibt sich für die Beschleunigung?", richtig: "$a = \\frac{v^{2}}{r}$", falsche: [
    falsch("$a = \\frac{v}{r^{2}}$, weil der Radius im Quadrat steht.", "stellt die Hochzahl an die falsche Stelle. Im Zähler steht $v^{2}$, im Nenner $r$."),
    falsch("$a = v \\cdot r$, weil Geschwindigkeit mal Radius gilt.", "multipliziert Geschwindigkeit und Radius, statt $v^{2}$ durch $r$ zu teilen."),
    falsch("$a = \\frac{r}{v^{2}}$, also Zähler und Nenner vertauscht.", "vertauscht Zähler und Nenner."),
    falsch("$a = \\frac{v}{r}$, hier fehlt das Quadrat an der Geschwindigkeit.", "vergisst das Quadrat an der Geschwindigkeit."),
  ], hinweis: "Wie lang ist $\\Delta\\vec{v}$, und wie hängt $\\omega$ mit $v$ und $r$ zusammen?", erklaerung: "Aus $|\\Delta\\vec{v}| = v \\cdot \\Delta\\varphi$ und $\\Delta\\varphi = \\omega \\cdot \\Delta t$ folgt $a = \\omega \\cdot v$. Mit $\\omega = \\frac{v}{r}$ ergibt sich $a = \\frac{v^{2}}{r}$." },
  { kontext: "Dreieck", situation: "Du verschiebst $v_1$ und $v_2$ an einen gemeinsamen Anfangspunkt.", frage: "Was zeigt das Dreieck aus $v_1$, $v_2$ und dem Verbindungspfeil der Spitzen?", richtig: "Der Verbindungspfeil der Spitzen ist $\\Delta\\vec{v}$.", falsche: [
    falsch("Der Verbindungspfeil der Spitzen ist die Summe $v_1 + v_2$.", "verwechselt Differenz und Summe. Die Summe wäre die Diagonale des Parallelogramms."),
    falsch("Der Verbindungspfeil ist die Bahn des Körpers.", "verwechselt eine Geschwindigkeitsdifferenz mit dem Weg."),
    falsch("Der Verbindungspfeil ist die Kraft auf den Körper.", "verwechselt Geschwindigkeit und Kraft. Die Kraft folgt erst aus $F = m \\cdot a$."),
    falsch("Das Dreieck zeigt nur den Betrag der Geschwindigkeit.", "übersieht, dass die Pfeile Richtungen haben und ihre Differenz ein Vektor ist."),
  ], hinweis: "Wie zeichnest du die Differenz zweier Pfeile?", erklaerung: "Die Differenz zweier Vektoren zeigt von der Spitze des einen zur Spitze des anderen. Hier zeigt sie ins Innere des Kreises." },
  { kontext: "Δφ und ω", situation: "Ein Körper dreht sich mit der Winkelgeschwindigkeit $\\omega$. In der Zeit $\\Delta t$ überstreicht er den Winkel $\\Delta\\varphi$.", frage: "Warum gilt $\\Delta\\varphi = \\omega \\cdot \\Delta t$?", richtig: "Weil $\\omega$ angibt, welcher Winkel in jeder Sekunde überstrichen wird.", falsche: [
    falsch("Weil $\\omega$ die Anzahl der Umdrehungen pro Sekunde ist.", "verwechselt Winkelgeschwindigkeit und Frequenz. $\\omega$ zählt Bogenmaß, nicht Umdrehungen."),
    falsch("Weil $\\Delta\\varphi$ und $\\Delta t$ einander umgekehrt proportional sind.", "dreht den Zusammenhang um: Bei längerer Zeit wird der Winkel größer."),
    falsch("Weil $\\omega$ die Bahngeschwindigkeit ist.", "verwechselt Winkelgeschwindigkeit und Bahngeschwindigkeit."),
    falsch("Weil der Winkel immer $2\\pi$ beträgt.", "gilt nur für einen vollen Umlauf, nicht für ein beliebiges Zeitintervall."),
  ], hinweis: "Was bedeutet es, wenn $\\omega$ den Winkel pro Sekunde angibt?", erklaerung: "$\\omega$ ist der Winkel pro Zeit. In der Zeit $\\Delta t$ wird deshalb der Winkel $\\omega \\cdot \\Delta t$ überstrichen." },
];

const RICHTUNG_3: Frage[] = [
  { kontext: "Kraft", frage: "Ein Körper bewegt sich mit konstantem Tempo auf einem Kreis. Was folgt für die Kräfte auf ihn?", richtig: "Es wirkt eine resultierende Kraft zum Mittelpunkt.", falsche: [
    falsch("Es wirkt keine Kraft, weil das Tempo konstant ist.", "übersieht die Richtungsänderung der Geschwindigkeit und damit die Beschleunigung."),
    falsch("Es wirkt eine Kraft in Bewegungsrichtung, weil er vorwärts kommt.", "verwechselt die Geschwindigkeit mit der Beschleunigung."),
    falsch("Es wirkt eine Kraft nach außen, die die Bewegung erhält.", "verwechselt die Scheinkraft im mitdrehenden System mit der resultierenden Kraft."),
    falsch("Alle Kräfte heben sich auf, weil das Tempo gleich bleibt.", "übersieht, dass eine Beschleunigung eine resultierende Kraft braucht."),
    falsch("Es wirkt eine Kraft entgegen der Bewegungsrichtung.", "verwechselt die Richtungsänderung mit einer Bremsung."),
  ], hinweis: "Welche Kraft braucht eine Beschleunigung zum Mittelpunkt?", erklaerung: "Mit $F = m \\cdot a$ gehört zur Beschleunigung zum Mittelpunkt eine resultierende Kraft zum Mittelpunkt (Zentripetalkraft)." },
  { kontext: "Tangente", frage: "Die Beschleunigung eines kreisenden Körpers fällt plötzlich weg, zum Beispiel reißt das Seil. Wie bewegt er sich weiter?", richtig: "Geradlinig in Richtung der Tangente.", falsche: [
    falsch("Weiter auf dem Kreis, weil die Bahn gekrümmt bleibt.", "übersieht, dass ohne Beschleunigung keine Richtungsänderung mehr wirkt."),
    falsch("Radial nach außen, weil die Zentrifugalkraft ihn hinausträgt.", "verwechselt die Scheinkraft mit der Bewegungsrichtung."),
    falsch("Radial nach innen, weil die Zentripetalkraft weiter wirkt.", "verwechselt die frühere Beschleunigung mit der Bewegungsrichtung."),
    falsch("Er bleibt stehen, weil keine Kraft mehr wirkt.", "übersieht die Trägheit: Der Körper behält seine Geschwindigkeit."),
    falsch("Auf einer Spirale nach außen, weil die Kraft langsam nachlässt.", "setzt eine weiter wirkende Kraft voraus, die hier fehlt."),
  ], hinweis: "Was bleibt vom Geschwindigkeitsvektor, wenn keine Beschleunigung mehr wirkt?", erklaerung: "Ohne Beschleunigung ändert sich der Vektor der Geschwindigkeit nicht. Der Körper fliegt geradeaus in Richtung der letzten Geschwindigkeit, also tangential." },
  { kontext: "gleichförmig", frage: "Bei einer gleichförmigen Kreisbewegung ist das Tempo konstant. Ist dann auch die Geschwindigkeit als Vektor konstant?", richtig: "Nein: Die Richtung ändert sich, also der Vektor.", falsche: [
    falsch("Ja: Konstantes Tempo heißt konstante Geschwindigkeit.", "verwechselt den Betrag der Geschwindigkeit mit dem Vektor."),
    falsch("Ja, aber nur bei einem großen Kreis mit kleiner Krümmung.", "stimmt nicht: Auch bei einem großen Kreis ändert sich die Richtung."),
    falsch("Nein: Der Betrag der Geschwindigkeit ändert sich ständig.", "verwechselt Betrag und Richtung: Konstant ist der Betrag, veränderlich die Richtung."),
    falsch("Nein: Der Betrag der Geschwindigkeit wächst mit der Zeit.", "stimmt nicht: Bei gleichförmiger Bewegung bleibt der Betrag gleich."),
    falsch("Das hängt von der Masse und der Größe des Körpers ab.", "bringt eine Größe ins Spiel, die für die Kinematik keine Rolle spielt."),
  ], hinweis: "Ein Vektor hat Betrag und Richtung. Was ändert sich hier?", erklaerung: "Die Geschwindigkeit ist ein Vektor. Auch bei konstantem Betrag ist er nicht konstant, wenn sich die Richtung ändert." },
  { kontext: "konstanter Betrag", frage: "Ein Körper kreist mit konstantem Tempo. Warum hat er trotzdem eine Beschleunigung?", richtig: "Weil sich die Richtung der Geschwindigkeit ändert.", falsche: [
    falsch("Weil sein Tempo auf der Bahn doch leicht schwankt.", "stimmt nicht: Der Betrag der Geschwindigkeit ist konstant."),
    falsch("Weil er auf einer gekrümmten Bahn immer schneller wird.", "verwechselt die Richtungsänderung mit einer Zunahme des Betrags."),
    falsch("Er hat keine Beschleunigung, weil das Tempo konstant ist.", "übersieht, dass auch die Richtung zur Geschwindigkeit gehört."),
    falsch("Weil die Gewichtskraft ihn auf der Bahn hält.", "nennt eine Kraft, die nicht die Richtung der Beschleunigung erklärt."),
  ], hinweis: "Geschwindigkeit ist ein Vektor. Was kann sich außer dem Betrag ändern?", erklaerung: "Beschleunigung ist die Änderung der Geschwindigkeit als Vektor. Auch die Richtung zählt." },
  { kontext: "Schülerfrage", frage: "Mia sagt: „Beim Karussell ändert sich das Tempo nicht, also ist die Beschleunigung null.“ Was antwortest du?", richtig: "Das stimmt nicht: Die Richtung der Geschwindigkeit ändert sich.", falsche: [
    falsch("Das stimmt: Konstantes Tempo heißt immer, dass die Beschleunigung null ist.", "übersieht die Richtungsänderung der Geschwindigkeit."),
    falsch("Das stimmt nicht: Das Tempo ändert sich beim Karussell doch.", "widerspricht der Beobachtung: Das Tempo bleibt gleich."),
    falsch("Das stimmt nicht: Die Beschleunigung zeigt in Bewegungsrichtung.", "verwechselt die Richtung der Beschleunigung mit der Bewegungsrichtung."),
    falsch("Das stimmt, aber nur für große und langsame Karussells.", "stimmt nicht: Die Richtungsänderung gibt es bei jeder Größe."),
  ], hinweis: "Wann ist die Beschleunigung null?", erklaerung: "Nur wenn sich der Geschwindigkeitsvektor weder im Betrag noch in der Richtung ändert, ist $a = 0$. Beim Kreis ändert sich die Richtung." },
  { kontext: "gerade Strecke", frage: "Wann hat ein Körper mit konstantem Tempo die Beschleunigung null?", richtig: "Wenn er sich auf einer geraden Linie bewegt.", falsche: [
    falsch("Immer, wenn sein Tempo auf der ganzen Bahn konstant ist.", "übersieht, dass sich die Richtung auf einer Kurve ändert."),
    falsch("Nur auf einer Kreisbahn mit konstantem Tempo.", "dreht den Zusammenhang um: Auf der Kreisbahn ist die Beschleunigung gerade nicht null."),
    falsch("Nur wenn er stillsteht und sich nicht bewegt.", "verwechselt die Geschwindigkeit null mit der Beschleunigung null."),
    falsch("Nie, weil jede Bewegung eine Beschleunigung braucht.", "übersieht die geradlinige Bewegung mit konstantem Tempo."),
  ], hinweis: "Wann bleibt der Geschwindigkeitsvektor gleich?", erklaerung: "Der Vektor bleibt nur gleich, wenn Betrag und Richtung konstant sind. Das ist bei einer geradlinigen Bewegung mit konstantem Tempo der Fall." },
  { kontext: "Zusammenhang", frage: "Wie hängt die Zentripetalbeschleunigung mit dem Betrag der Geschwindigkeit zusammen, wenn die Richtung sich ändert?", richtig: "Je größer $v$ und je kleiner $r$, desto größer ist $a_Z$.", falsche: [
    falsch("Je schneller der Körper, desto kleiner ist die Zentripetalbeschleunigung.", "dreht den Zusammenhang um: Im Zähler steht $v^{2}$."),
    falsch("Je weiter die Kurve, desto größer ist die Zentripetalbeschleunigung.", "dreht den Radius um: Er steht im Nenner."),
    falsch("$a_Z$ hängt nicht vom Tempo, sondern nur vom Radius ab.", "übersieht, dass $v$ im Zähler steht."),
    falsch("$a_Z$ ist immer so groß wie die Erdbeschleunigung $g$.", "setzt eine feste Zahl an die Stelle einer formelabhängigen Größe."),
  ], hinweis: "Was steht in der Formel für $a_Z$ im Zähler und was im Nenner?", erklaerung: "Aus $a_Z = \\frac{v^{2}}{r}$ folgt: Größeres $v$ oder kleineres $r$ ergibt größeres $a_Z$." },
  { kontext: "Zentrifugalkraft", frage: "Ein Kind auf einem Karussell spürt, dass es nach außen gedrückt wird. Wie passt das zur Beschleunigung zum Mittelpunkt?", richtig: "Im mitdrehenden System spürst du eine Scheinkraft nach außen.", falsche: [
    falsch("Die Beschleunigung zeigt doch nach außen, das Gefühl täuscht nicht.", "verwechselt die Scheinkraft im mitdrehenden System mit der Beschleunigung im ruhenden System."),
    falsch("Es wirkt keine Kraft, das Gefühl entsteht ohne Ursache.", "übersieht die Trägheit: Der Körper will geradeaus weiterfahren."),
    falsch("Die Zentripetalkraft zeigt nach außen und hält das Kind auf der Bahn.", "dreht die Richtung um: Die Zentripetalkraft zeigt zum Mittelpunkt."),
    falsch("Das Gefühl kommt allein von der Gewichtskraft des Kindes.", "nennt eine Kraft, die senkrecht wirkt und die Richtung nicht erklärt."),
  ], hinweis: "In welchem Bezugssystem spürst du die Scheinkraft, und wo steht die Person, die die Beschleunigung beschreibt?", erklaerung: "Im ruhenden System zeigt die Beschleunigung zum Mittelpunkt. Im mitdrehenden System empfindet man eine Scheinkraft nach außen, die Zentrifugalkraft." },
];
function zentripetalRichtung(level: Level, rng: Rng): Gen {
  if (level === 1) return frage(RICHTUNG_1, rng);
  if (level === 2) {
    const f = pick(rng, RICHTUNG_2);
    const falsche = sample(rng, f.falsche, f.anzahl ?? 3).map((x) => (typeof x === "string" ? mathify(x) : { ...x, text: mathify(x.text), grund: mathify(x.grund) }));
    return {
      intro: [keyless(richtungSkizze()), ...(f.situation ? text(f.situation) : [])],
      steps: [schritt(f.frage, [wahl(rng, mathify(f.richtig), falsche)], f.hinweis, f.erklaerung)],
      ...(f.kontext ? { context: f.kontext } : {}),
    };
  }
  return frage(RICHTUNG_3, rng);
}
export const kinZentripetalRichtung: BlockDef = block("kin-zentripetal-richtung", zentripetalRichtung);

// ---------------------------------------------------------------------------

const AZ_FALSCH: GgfraFalsch = [
  { gleichung: "a_Z = v : r", grund: "Die Geschwindigkeit muss im Quadrat stehen: a_Z = v² : r." },
  { gleichung: "a_Z = v² · r", grund: "Bei einem engeren Kreis ist die Beschleunigung größer. Der Radius steht im Nenner." },
  { gleichung: "a_Z = r : (v²)", grund: "Zähler und Nenner sind vertauscht." },
];
const AZ_S1 = [
  { k: "Auto", t: (v: string, r: string) => `Ein Auto fährt mit ${v} durch eine Kurve mit dem Radius ${r}.`, paare: [[10, 25], [15, 25], [20, 50], [30, 100], [10, 50], [20, 100]] as [number, number][] },
  { k: "Fahrrad", t: (v: string, r: string) => `Ein Fahrrad fährt mit ${v} durch eine Kurve mit dem Radius ${r}.`, paare: [[4, 8], [5, 10], [8, 20], [10, 25], [6, 20], [10, 40]] as [number, number][] },
  { k: "Zug", t: (v: string, r: string) => `Ein Zug fährt mit ${v} durch einen Kurvenbogen mit dem Radius ${r}.`, paare: [[20, 400], [30, 600], [40, 800], [50, 1000], [40, 1000], [50, 1250]] as [number, number][] },
  { k: "Karussell", t: (v: string, r: string) => `Ein Kind sitzt auf einem Karussell und bewegt sich mit ${v} auf einem Kreis mit dem Radius ${r}.`, paare: [[2, 2], [3, 3], [4, 4], [5, 5], [4, 2], [6, 3]] as [number, number][] },
  { k: "Skaterin", t: (v: string, r: string) => `Eine Skaterin fährt mit ${v} in einer Halfpipe auf einem Kreisbogen mit dem Radius ${r}.`, paare: [[4, 2], [5, 2.5], [6, 3], [8, 4], [10, 5], [4, 4]] as [number, number][] },
  { k: "Motorrad", t: (v: string, r: string) => `Ein Motorrad fährt mit ${v} durch eine Kurve mit dem Radius ${r}.`, paare: [[10, 20], [15, 45], [20, 80], [25, 125], [30, 180], [12, 36]] as [number, number][] },
  { k: "Bus", t: (v: string, r: string) => `Ein Bus fährt mit ${v} durch eine Kurve mit dem Radius ${r}.`, paare: [[8, 16], [10, 25], [12, 36], [15, 45], [20, 80], [9, 27]] as [number, number][] },
  { k: "Kettenkarussell", t: (v: string, r: string) => `Ein Sitz eines Kettenkarussells kreist mit ${v} auf einem Kreis mit dem Radius ${r}.`, paare: [[3, 1], [4, 2], [5, 2.5], [6, 3], [8, 4], [2, 0.5]] as [number, number][] },
];
const AZ_S2 = [
  { k: "Wäscheschleuder", t: (r: string, T: string) => `Ein Wäschestück liegt am Rand der Trommel einer Schleuder. Die Trommel hat den Radius ${r} und braucht für eine Umdrehung ${T}.`, r: [0.2, 0.25, 0.3], T: [0.03, 0.04, 0.05] },
  { k: "Karussell", t: (r: string, T: string) => `Ein Karussell hat den Radius ${r} und braucht für einen Umlauf ${T}.`, r: [2, 3, 5], T: [4, 6, 10] },
  { k: "Kettenkarussell", t: (r: string, T: string) => `Ein Sitz eines Kettenkarussells kreist auf einem Kreis mit dem Radius ${r}. Ein Umlauf dauert ${T}.`, r: [3, 4, 6], T: [5, 8, 12] },
  { k: "Zentrifuge", t: (r: string, T: string) => `Eine Zentrifuge dreht sich einmal in ${T}. Eine Probe sitzt im Abstand ${r} von der Achse.`, r: [0.05, 0.1, 0.15], T: [0.01, 0.02, 0.05] },
  { k: "Riesenrad", t: (r: string, T: string) => `Eine Gondel eines Riesenrads mit dem Radius ${r} braucht für einen Umlauf ${T}.`, r: [10, 20, 30], T: [60, 120, 300] },
  { k: "Hammerwurf", t: (r: string, T: string) => `Beim Hammerwurf kreist der Hammer mit dem Radius ${r} und braucht für einen Umlauf ${T}.`, r: [1.5, 1.8, 2], T: [0.4, 0.6, 1] },
  { k: "Fahrradreifen", t: (r: string, T: string) => `Ein Punkt am Reifen eines Fahrrads hat den Abstand ${r} von der Nabe. Das Rad dreht sich einmal in ${T}.`, r: [0.3, 0.35, 0.4], T: [0.2, 0.3, 0.5] },
  { k: "Ventilator", t: (r: string, T: string) => `Ein Punkt am Rand eines Ventilatorflügels hat den Abstand ${r} von der Achse. Ein Umlauf dauert ${T}.`, r: [0.1, 0.2, 0.4], T: [0.02, 0.05, 0.1] },
];
const AZ_S3 = [
  { k: "Laborzentrifuge", t: (w: string, r: string) => `Eine Laborzentrifuge dreht sich mit der Winkelgeschwindigkeit ${w}. Ein Röhrchen sitzt im Abstand ${r} von der Achse.`, w: [100, 150, 200], r: [0.05, 0.08, 0.1] },
  { k: "Looping", t: (w: string, r: string) => `Ein Sportflugzeug fliegt einen Looping mit dem Radius ${r} und der Winkelgeschwindigkeit ${w}.`, w: [0.3, 0.4, 0.5], r: [100, 150, 200] },
  { k: "Kegelpendel", t: (w: string, r: string) => `Eine Kugel kreist an einem Faden auf einer waagerechten Kreisbahn mit dem Radius ${r} und der Winkelgeschwindigkeit ${w}.`, w: [4, 5, 6], r: [0.2, 0.3, 0.5] },
  { k: "Wäscheschleuder", t: (w: string, r: string) => `Die Trommel einer Wäscheschleuder mit dem Radius ${r} dreht sich mit ${w}.`, w: [60, 80, 100], r: [0.2, 0.25, 0.3] },
  { k: "Karussell", t: (w: string, r: string) => `Ein Karussell dreht sich mit der Winkelgeschwindigkeit ${w}. Ein Kind sitzt im Abstand ${r} von der Achse.`, w: [0.5, 0.8, 1], r: [2, 3, 4] },
  { k: "Bohrer", t: (w: string, r: string) => `Ein Bohrer dreht sich mit ${w}. Ein Punkt am Rand des Bohrers liegt ${r} von der Achse entfernt.`, w: [100, 150, 200], r: [0.01, 0.02, 0.03] },
  { k: "Rad", t: (w: string, r: string) => `Ein Rad dreht sich mit ${w}. Ein Punkt am Rand hat den Abstand ${r} von der Nabe.`, w: [5, 8, 10], r: [0.3, 0.4] },
  { k: "Propeller", t: (w: string, r: string) => `Ein Propeller dreht sich mit ${w}. Die Spitze eines Blattes ist ${r} von der Achse entfernt.`, w: [30, 40, 50], r: [0.5, 0.8, 1] },
];
function zentripetalRechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, AZ_S1);
    const [v, r] = pick(rng, x.paare);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(v, "m/s"), zg(r, "m"))} Wie groß ist die Zentripetalbeschleunigung?`,
      gegeben: [G("v", "Geschwindigkeit", v, "m/s"), G("r", "Radius", r, "m")], gesucht: ["a_Z", "Zentripetalbeschleunigung", "m/s²", { units: ["m/s²", "m/s", "m", "N"] }],
      formel: F("a_Z = v² : r", "v^2/r", ["a_Z", "v", "r"], AZ_FALSCH), antwort: "Die Zentripetalbeschleunigung beträgt {wert}.",
      zusammen: false, antwortsatz: false,
    }, 1, rng);
  }
  if (level === 2) {
    const x = pick(rng, AZ_S2);
    const r = pick(rng, x.r), T = pick(rng, x.T);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(r, "m"), zg(T, "s"))} Wie groß ist die Zentripetalbeschleunigung?`,
      gegeben: [G("r", "Radius", r, "m"), G("T", "Umlaufdauer", T, "s")], gesucht: ["a_Z", "Zentripetalbeschleunigung", "m/s²", { units: ["m/s²", "m/s", "m", "s"] }],
      formel: F("a_Z = 4π² · r : (T²)", "4*π^2*r/T^2", ["a_Z", "r", "T"], [{ gleichung: "a_Z = 4π · r : T", grund: "Die Umlaufdauer muss im Quadrat stehen, und auch π geht quadratisch ein." }, { gleichung: "a_Z = 4π² · r · T²", grund: "Je länger ein Umlauf dauert, desto kleiner ist die Beschleunigung. T² steht im Nenner." }, { gleichung: "a_Z = 2π · r : (T²)", grund: "Im Zähler steht 4π², nicht 2π. Der Faktor folgt aus (2π)²." }], undefined, "Wie hängt die Bahngeschwindigkeit mit Radius und Umlaufdauer zusammen?"),
      antwort: "Die Zentripetalbeschleunigung beträgt {wert}.",
    }, 2, rng);
  }
  const x = pick(rng, AZ_S3);
  const om = pick(rng, x.w), r = pick(rng, x.r);
  const az = rund(om * om * r, 6);
  const gen = rechne({
    kontext: x.k, aufgabe: `${x.t(zg(om, "rad/s"), zg(r, "m"))} Wie groß ist die Zentripetalbeschleunigung?`,
    gegeben: [G("ω", "Winkelgeschwindigkeit", om, "rad/s"), G("r", "Radius", r, "m")], gesucht: ["a_Z", "Zentripetalbeschleunigung", "m/s²", { units: ["m/s²", "rad/s", "m", "s"], stellen: 3 }],
    formel: F("a_Z = ω² · r", "ω^2*r", ["a_Z", "ω", "r"], [{ gleichung: "a_Z = ω · r", grund: "Die Winkelgeschwindigkeit muss im Quadrat stehen. Mit ω · r allein erhältst du die Bahngeschwindigkeit v." }, { gleichung: "a_Z = ω² : r", grund: "Beim gleichen ω ist die Beschleunigung weiter außen größer. Der Radius steht im Zähler." }, { gleichung: "a_Z = ω : (r²)", grund: "ω muss im Quadrat stehen, und r steht im Zähler. Die Beschleunigung ist ω² mal r." }], undefined, "Wie hängt die Bahngeschwindigkeit mit Winkelgeschwindigkeit und Radius zusammen?"),
    antwort: "Die Zentripetalbeschleunigung beträgt {wert}.",
  }, 3, rng);
  const vielfach = rund(az / 9.81, 2);
  const opt = (f: number) => `Etwa das ${zahlText(f, 2)}-Fache von $g$.`;
  const kandidaten: { f: number; grund: (x: number) => string }[] = [
    { f: rund(vielfach / om, 2), grund: (f) => `„${opt(f)}“ gehört zu $a_Z = \\omega \\cdot r$. Dann fehlt das Quadrat an $\\omega$.` },
    { f: rund(vielfach / 10, 2), grund: (f) => `„${opt(f)}“ ist um den Faktor 10 zu klein. Prüfe das Komma.` },
    { f: rund(vielfach * 10, 2), grund: (f) => `„${opt(f)}“ ist um den Faktor 10 zu groß. Prüfe das Komma.` },
    { f: rund(1 / vielfach, 2), grund: (f) => `„${opt(f)}“ ist der Kehrwert. Du hast $g$ durch die Beschleunigung geteilt statt umgekehrt.` },
  ];
  const falsche: { text: string; grund: string }[] = [];
  for (const k of kandidaten) {
    if (k.f <= 0 || k.f === vielfach || falsche.some((f) => f.text === opt(k.f))) continue;
    falsche.push({ text: opt(k.f), grund: k.grund(k.f) });
    if (falsche.length === 3) break;
  }
  if (falsche.length < 2) falsche.push({ text: opt(rund(vielfach * 100, 2)), grund: `„${opt(rund(vielfach * 100, 2))}“ ist um den Faktor 100 zu groß. Prüfe das Komma.` });
  gen.steps.push(schritt("Vergleiche mit der Fallbeschleunigung $g = 9{,}81\\,\\mathsf{\\frac{m}{s^{2}}}$. Das Wievielfache von $g$ ist die Zentripetalbeschleunigung?", [wahl(rng, opt(vielfach), falsche)],
    "Wie oft passt $g$ in die Zentripetalbeschleunigung?", `$\\frac{${dez(az)}}{9{,}81} \\approx ${dez(vielfach)}$`));
  return gen;
}
export const kinZentripetalRechnen: BlockDef = block("kin-zentripetal-rechnen", zentripetalRechnen, { 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

const ZENTRI_1: Zusammenhang[] = [
  { kontext: "v Auto", ursache: (k) => `Ein Auto fährt durch eine Kurve mit festem Radius. Seine Geschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3], hinweis: "Wie geht die Geschwindigkeit in die Formel für die Zentripetalbeschleunigung ein?", erklaerung: (k, f) => `In $a_Z = \\frac{v^{2}}{r}$ steht $v$ im Quadrat. Der Faktor ${k} bei der Geschwindigkeit ergibt deshalb den Faktor ${zahlText(rund(f, 4))} bei der Beschleunigung.` },
  { kontext: "v Rad", ursache: (k) => `Eine Radfahrerin fährt auf einer Kreisbahn mit festem Radius. Ihre Geschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3], hinweis: "Was steht in der Formel für $a_Z$ im Zähler?", erklaerung: (k, f) => `Wegen $a_Z \\propto v^{2}$ wirkt der Faktor ${k} in der zweiten Potenz. Das ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "v Karussell", ursache: (k) => `Ein Karussell dreht sich schneller: Die Bahngeschwindigkeit eines Kindes wird ${k}. Der Radius bleibt gleich.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung des Kindes?", p: 2, ks: [2, 3], hinweis: "Wie wirkt eine größere Geschwindigkeit auf $a_Z$?", erklaerung: (k, f) => `In $a_Z = \\frac{v^{2}}{r}$ steht $v$ im Quadrat. Der Faktor ${k} ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "v Zug", ursache: (k) => `Ein Zug fährt durch einen Kurvenbogen. Seine Geschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3], hinweis: "Geht die Geschwindigkeit linear oder quadratisch ein?", erklaerung: (k, f) => `Aus $a_Z = \\frac{v^{2}}{r}$ folgt die quadratische Abhängigkeit. Der Faktor ${k} ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "v Skaterin", ursache: (k) => `Eine Skaterin fährt mit größerem Tempo durch dieselbe Halfpipe. Ihre Geschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3], hinweis: "Was ändert sich am Radius, wenn die Halfpipe gleich bleibt?", erklaerung: (k, f) => `Der Radius bleibt gleich, $v$ geht quadratisch ein. Der Faktor ${k} ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "v Trommel", ursache: (k) => `Die Bahngeschwindigkeit eines Punktes am Trommelrand wird ${k}. Der Radius bleibt gleich.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3], hinweis: "Welche Größe steht im Zähler der Formel?", erklaerung: (k, f) => `Bei festem Radius gilt $a_Z \\propto v^{2}$. Der Faktor ${k} ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "v Motorrad", ursache: (k) => `Ein Motorrad fährt mit größerem Tempo durch dieselbe Kurve. Seine Geschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3], hinweis: "Bleibt der Radius der Kurve gleich?", erklaerung: (k, f) => `Der Radius bleibt gleich, $v$ geht quadratisch ein. Der Faktor ${k} ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "v Kind", ursache: (k) => `Ein Kind auf einem Karussell bewegt sich mit größerem Tempo. Seine Bahngeschwindigkeit wird ${k}, der Radius bleibt gleich.`, wirkung: "Was passiert mit seiner Zentripetalbeschleunigung?", p: 2, ks: [2, 3], hinweis: "Wie hängen Bahngeschwindigkeit und Zentripetalbeschleunigung zusammen?", erklaerung: (k, f) => `Bei festem Radius gilt $a_Z \\propto v^{2}$. Der Faktor ${k} ergibt den Faktor ${zahlText(rund(f, 4))}.` },
];
const ZENTRI_2: Zusammenhang[] = [
  { kontext: "T Schleuder", ursache: (k) => `Eine Trommel kreist auf fester Bahn. Die Umlaufdauer wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: -2, ks: [3, 0.5], hinweis: "In welcher Potenz steht die Umlaufdauer in der Formel?", erklaerung: (k, f) => `Aus $a_Z = \\frac{4\\pi^{2} r}{T^{2}}$ folgt $a_Z \\propto \\frac{1}{T^{2}}$. Der Faktor ${k} bei $T$ ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "f Rad", ursache: (k) => `Ein Rad dreht sich auf fester Bahn. Die Frequenz wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3], hinweis: "In welcher Potenz steht die Frequenz in der Formel?", erklaerung: (k, f) => `Aus $a_Z = 4\\pi^{2} r f^{2}$ folgt $a_Z \\propto f^{2}$. Der Faktor ${k} ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "ω Karussell", ursache: (k) => `Ein Karussell dreht sich auf fester Bahn. Die Winkelgeschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3], hinweis: "Wie geht die Winkelgeschwindigkeit in $a_Z = \\omega^{2} r$ ein?", erklaerung: (k, f) => `In $a_Z = \\omega^{2} r$ steht $\\omega$ im Quadrat. Der Faktor ${k} ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "T Riesenrad", ursache: (k) => `Eine Gondel kreist auf fester Bahn. Die Umlaufdauer wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: -2, ks: [3, 0.5], hinweis: "Steht die Umlaufdauer im Zähler oder im Nenner?", erklaerung: (k, f) => `Bei festem Radius gilt $a_Z \\propto \\frac{1}{T^{2}}$. Der Faktor ${k} bei $T$ ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "f Ventilator", ursache: (k) => `Ein Ventilator dreht sich auf fester Bahn. Die Frequenz wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3], hinweis: "Wirkt die Frequenz linear oder quadratisch?", erklaerung: (k, f) => `Aus $a_Z = 4\\pi^{2} r f^{2}$ folgt $a_Z \\propto f^{2}$. Der Faktor ${k} ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "ω Schleuder", ursache: (k) => `Eine Wäscheschleuder dreht sich auf fester Bahn. Die Winkelgeschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3], hinweis: "Was steht in $a_Z = \\omega^{2} r$ an zweiter Potenz?", erklaerung: (k, f) => `Bei festem Radius gilt $a_Z \\propto \\omega^{2}$. Der Faktor ${k} ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "T Karussell", ursache: (k) => `Ein Karussell kreist auf fester Bahn. Die Umlaufdauer wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: -2, ks: [3, 0.5], hinweis: "Wird eine längere Umlaufdauer die Beschleunigung größer oder kleiner machen?", erklaerung: (k, f) => `Bei festem Radius gilt $a_Z \\propto \\frac{1}{T^{2}}$. Der Faktor ${k} bei $T$ ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "f Bohrer", ursache: (k) => `Ein Bohrer dreht sich auf fester Bahn. Die Frequenz wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3], hinweis: "Wie oft läuft der Punkt in einer Sekunde herum, wenn die Frequenz wächst?", erklaerung: (k, f) => `Bei festem Radius gilt $a_Z \\propto f^{2}$. Der Faktor ${k} ergibt den Faktor ${zahlText(rund(f, 4))}.` },
];
const ZENTRI_3: Zusammenhang[] = [
  { kontext: "r bei v", ursache: (k) => `Zwei Fahrer fahren mit der gleichen Geschwindigkeit durch Kurven. Der Radius der zweiten Kurve ist gegenüber der ersten ${k}.`, wirkung: "Wie verhält sich die Zentripetalbeschleunigung in der zweiten Kurve im Vergleich zur ersten?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Gleiches v: Steht der Radius im Zähler oder im Nenner?", erklaerung: (k, f) => `Bei gleichem $v$ gilt $a_Z \\propto \\frac{1}{r}$. Der Faktor ${k} beim Radius ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "r bei ω", ursache: (k) => `Zwei Punkte liegen auf derselben rotierenden Scheibe. Der Abstand des zweiten Punktes von der Achse ist gegenüber dem des ersten ${k}.`, wirkung: "Wie verhält sich die Zentripetalbeschleunigung des zweiten Punktes im Vergleich zum ersten?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Beide Punkte haben dasselbe ω. Wie geht der Abstand ein?", erklaerung: (k, f) => `Bei gleichem $\\omega$ gilt $a_Z \\propto r$. Der Faktor ${k} beim Abstand ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "r bei T", ursache: (k) => `Eine Scheibe dreht sich mit gleicher Umlaufdauer. Der Abstand eines Punktes von der Achse wird ${k}.`, wirkung: "Was passiert mit seiner Zentripetalbeschleunigung?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Bei festem T steht der Abstand im Zähler. Wie wirkt er?", erklaerung: (k, f) => `Bei festem $T$ gilt $a_Z \\propto r$. Der Faktor ${k} beim Abstand ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "r bei v Satellit", ursache: (k) => `Ein Satellit wechselt auf eine andere Kreisbahn, behält aber seine Geschwindigkeit. Der Radius der Bahn wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Gleiches v: Wie wirkt ein größerer Radius?", erklaerung: (k, f) => `Bei gleichem $v$ gilt $a_Z \\propto \\frac{1}{r}$. Der Faktor ${k} beim Radius ergibt den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "v und r", ursache: (k) => `Bei einer Kurvenfahrt werden die Geschwindigkeit und der Radius beide ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", f: (k) => k, ks: [2, 3, 0.5], hinweis: "Die Geschwindigkeit geht quadratisch ein, der Radius linear. Wie wirken beide zusammen?", erklaerung: (k, f) => `Der Faktor ${k} bei $v$ wirkt quadratisch, der Faktor ${k} beim Radius linear. Zusammen ergibt das den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "ω und r", ursache: (k) => `Bei einer Drehung werden die Winkelgeschwindigkeit und der Radius beide ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", f: (k) => k ** 3, ks: [2, 3, 0.5], hinweis: "Wie wirken Winkelgeschwindigkeit und Radius zusammen?", erklaerung: (k, f) => `Der Faktor ${k} bei $\\omega$ wirkt quadratisch, der Faktor ${k} beim Radius linear. Zusammen ergibt das den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "T und r", ursache: (k) => `Bei einer Drehung werden die Umlaufdauer und der Radius beide ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", f: (k) => 1 / k, ks: [2, 3, 0.5], hinweis: "Wie wirken Radius und Umlaufdauer im Quadrat zusammen?", erklaerung: (k, f) => `Der Faktor ${k} beim Radius und der Faktor ${k} bei $T$ im Quadrat ergeben zusammen den Faktor ${zahlText(rund(f, 4))}.` },
  { kontext: "f und r", ursache: (k) => `Bei einer Drehung werden die Frequenz und der Radius beide ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", f: (k) => k ** 3, ks: [2, 3, 0.5], hinweis: "Wie wirken Frequenz und Radius zusammen?", erklaerung: (k, f) => `Der Faktor ${k} bei $f$ wirkt quadratisch, der Faktor ${k} beim Radius linear. Zusammen ergibt das den Faktor ${zahlText(rund(f, 4))}.` },
];
function zentripetalAbhaengigkeit(level: Level, rng: Rng): Gen {
  return faktorFrage(level === 1 ? ZENTRI_1 : level === 2 ? ZENTRI_2 : ZENTRI_3, rng, level);
}
export const kinZentripetalAbhaengigkeit: BlockDef = block("kin-zentripetal-abhaengigkeit", zentripetalAbhaengigkeit);

export const kinBlocksB: BlockDef[] = [
  kinVektorAddieren, kinUeberlagerung, kinKomponentenBetrag, kinWurfZerlegen, kinWurfRechnen, kinKreisGroessen, kinKreisBahngeschwindigkeit, kinKreisWinkel, kinKreisVergleich,
  kinZentripetalRichtung, kinZentripetalRechnen, kinZentripetalAbhaengigkeit,
];
void ({} as Content);