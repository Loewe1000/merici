// Physik Jahrgang 11, Kapitel 1 „Bewegungen“, Abschnitte 1.5 bis 1.8 (Katalog: catalog-physik11.ts, Plan: docs/physik/plan/KATALOG-JG11.md).
// Blöcke: kin-vektor-addieren, kin-ueberlagerung, kin-komponenten-betrag, kin-wurf-zerlegen, kin-wurf-rechnen, kin-kreis-groessen,
// kin-kreis-bahngeschwindigkeit, kin-kreis-winkel, kin-kreis-vergleich, kin-zentripetal-richtung, kin-zentripetal-rechnen, kin-zentripetal-abhaengigkeit.
// Nicht umgesetzt: kin-wurf-bahn (Format wurf-bahn fehlt).
import { einheitUmrechnen } from "../physik/rechenformate";
import { vektorMath } from "../physik/pfeile";
import { groesseMath } from "../physik/formelLatex";
import { zg, zuordnen } from "../physik/formatkit";
import type { BlockDef, Content, KraftGap, KraftSzene, Level, Rng, TermGap } from "../types";
import { aus, between, block, F, faktorFrage, frage, G, pick, rechne, rund, sample, schritt, text, wahl, type Frage, type Gen, type GgfraFalsch, type Zusammenhang } from "./phy11-util";

const dez = (x: number) => String(rund(x, 6)).replace(".", "{,}");
const deg = (rad: number) => (rad * 180) / Math.PI;
const vm = vektorMath;

// ===========================================================================
// 1.5 Bewegung in der Ebene

const BOOTE = [
  { k: "Boot im Fluss", t: (a: string, b: string) => `Ein Boot fährt mit ${a} quer zur Strömung nach rechts. Die Strömung treibt es mit ${b} flussaufwärts (im Bild nach oben).` },
  { k: "Flugzeug im Wind", t: (a: string, b: string) => `Ein Flugzeug fliegt mit ${a} nach rechts. Ein Seitenwind drückt es mit ${b} nach oben (im Bild).` },
  { k: "Schwimmerin", t: (a: string, b: string) => `Eine Schwimmerin schwimmt mit ${a} quer über den Fluss nach rechts. Die Strömung trägt sie mit ${b} flussaufwärts (im Bild nach oben).` },
  { k: "Fähre", t: (a: string, b: string) => `Eine Fähre fährt mit ${a} nach rechts. Der Wind treibt sie mit ${b} nach oben (im Bild).` },
  { k: "Drohne", t: (a: string, b: string) => `Eine Drohne fliegt mit ${a} nach rechts und steigt gleichzeitig mit ${b} nach oben.` },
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
    const x = pick(rng, BOOTE);
    const a = between(rng, 2, 6), b = between(rng, 1, 4);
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
      ], `Die Gesamtgeschwindigkeit ist die Diagonale des Rechtecks aus ${vm("v_1")} und ${vm("v_2")}.`, `${vm("v_res")} beginnt am Angriffspunkt und endet an der gegenüberliegenden Ecke des Rechtecks: ${a} Kästchen nach rechts und ${b} Kästchen nach oben.`)],
      context: x.k,
    };
  }
  if (level === 2) {
    const [p, q] = pick(rng, TRIPEL);
    const k = pick(rng, [1, 2]);
    const v1 = p * k, v2 = q * k;
    const x = pick(rng, BOOTE);
    const gen = rechne({
      kontext: x.k, aufgabe: `${x.t(zg(v1, "m/s"), zg(v2, "m/s"))} Beide Bewegungen stehen senkrecht aufeinander. Wie groß ist die Gesamtgeschwindigkeit?`,
      gegeben: [G("v₁", "Geschwindigkeit 1", v1, "m/s"), G("v₂", "Geschwindigkeit 2", v2, "m/s")],
      gesucht: ["v", "Gesamtgeschwindigkeit", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
      formel: F("v = sqrt(v₁² + v₂²)", "sqrt(v₁^2+v₂^2)", ["v", "v₁", "v₂"], [
        { gleichung: "v = v₁ + v₂", grund: "Nur wenn beide Pfeile in dieselbe Richtung zeigen, darfst du die Beträge addieren. Bei einem rechten Winkel gilt der Satz des Pythagoras." },
        { gleichung: "v = v₁² + v₂²", grund: "Aus der Summe der Quadrate musst du noch die Wurzel ziehen." },
        "v = sqrt(v₁ + v₂)",
      ], undefined, "Die beiden Geschwindigkeiten stehen senkrecht aufeinander. Welcher Satz verbindet die Seiten eines rechtwinkligen Dreiecks?"),
      antwort: "Die Gesamtgeschwindigkeit beträgt {wert}.",
    }, 2, rng);
    const winkel = deg(Math.atan(v2 / v1));
    gen.steps.push(winkelSchritt(`Berechne den Winkel α zwischen ${vm("v_res")} und ${vm("v_1")} in Grad.`, winkel, "$\\alpha =$", "Es gilt tan(α) = Gegenkathete durch Ankathete.", `$\\tan(\\alpha) = \\frac{${dez(v2)}}{${dez(v1)}}$, also $\\alpha = ${dez(rund(winkel, 4))}^{\\circ}$.`));
    return gen;
  }
  // Stufe 3: Zerlegen in Komponenten
  const alpha = pick(rng, [20, 25, 30, 35, 40, 45, 50, 55, 60]);
  const v = pick(rng, [10, 12, 15, 20, 25, 30, 40]);
  const waag = rng() < 0.5;
  const x = pick(rng, [
    { k: "Ball", t: `Ein Ball fliegt mit ${zg(v, "m/s")} unter dem Winkel ${zg(alpha, "°", "α")} zur Waagerechten.` },
    { k: "Rakete", t: `Eine Rakete steigt mit ${zg(v, "m/s")} unter dem Winkel ${zg(alpha, "°", "α")} zur Waagerechten.` },
    { k: "Skispringer", t: `Ein Skispringer verlässt die Schanze mit ${zg(v, "m/s")} unter dem Winkel ${zg(alpha, "°", "α")} zur Waagerechten.` },
    { k: "Wasserstrahl", t: `Ein Wasserstrahl spritzt mit ${zg(v, "m/s")} unter dem Winkel ${zg(alpha, "°", "α")} zur Waagerechten aus der Düse.` },
  ]);
  return rechne({
    kontext: x.k, aufgabe: `${x.t} Wie groß ist die ${waag ? "waagerechte" : "senkrechte"} Komponente der Geschwindigkeit?`,
    gegeben: [G("v", "Betrag der Geschwindigkeit", v, "m/s"), G("α", "Winkel zur Waagerechten", alpha, "°")],
    gesucht: [waag ? "v_x" : "v_y", waag ? "waagerechte Komponente" : "senkrechte Komponente", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
    formel: waag
      ? F("v_x = v · cos(α)", "v*cos(α)", ["v_x", "v", "α"], [{ gleichung: "v_x = v · sin(α)", grund: "Die waagerechte Komponente liegt neben dem Winkel (Ankathete). Dafür brauchst du den Kosinus." }, { gleichung: "v_x = v + cos(α)", grund: "Die Komponente ist der Betrag mal cos(α), nicht plus." }, "v_x = v · α"])
      : F("v_y = v · sin(α)", "v*sin(α)", ["v_y", "v", "α"], [{ gleichung: "v_y = v · cos(α)", grund: "Die senkrechte Komponente liegt dem Winkel gegenüber (Gegenkathete). Dafür brauchst du den Sinus." }, { gleichung: "v_y = v + sin(α)", grund: "Die Komponente ist der Betrag mal sin(α), nicht plus." }, "v_y = v · α"]),
    antwort: `Die ${waag ? "waagerechte" : "senkrechte"} Komponente beträgt {wert}.`,
  }, 3, rng);
}
export const kinVektorAddieren: BlockDef = block("kin-vektor-addieren", vektorAddieren, { 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

const UEBER = [
  { k: "Fluss", wer: "Ein Boot", pron: "es", ort: "einen Fluss", str: "Strömung" },
  { k: "Kanal", wer: "Ein Kanu", pron: "es", ort: "einen Kanal", str: "Strömung" },
  { k: "Schwimmerin", wer: "Eine Schwimmerin", pron: "sie", ort: "einen Fluss", str: "Strömung" },
  { k: "Fähre", wer: "Eine Fähre", pron: "sie", ort: "einen Fluss", str: "Strömung" },
  { k: "Motorboot", wer: "Ein Motorboot", pron: "es", ort: "einen Fluss", str: "Strömung" },
];
function ueberlagerung(level: Level, rng: Rng): Gen {
  const x = pick(rng, UEBER);
  if (level === 1) {
    const vB = pick(rng, [2, 4, 5]), t = pick(rng, [10, 20, 25, 30, 40, 50]), d = vB * t;
    return rechne({
      kontext: x.k, aufgabe: `${x.wer} soll ${x.ort} der Breite ${zg(d, "m")} überqueren. ${x.pron === "sie" ? "Sie" : "Es"} hält den Bug immer genau quer zum Ufer und fährt mit ${zg(vB, "m/s")} gegenüber dem Wasser. Wie lange dauert die Überfahrt?`,
      gegeben: [G("d", "Breite", d, "m"), G("v_B", "Geschwindigkeit quer zum Ufer", vB, "m/s")], gesucht: ["t", "Überfahrtdauer", "s", { units: ["s", "m", "m/s", "min"] }],
      formel: F("t = d : v_B", "d/v_B", ["t", "d", "v_B"], [{ gleichung: "t = v_B : d", grund: "Zähler und Nenner sind vertauscht: Die Zeit ist der Weg durch die Geschwindigkeit." }, { gleichung: "t = d · v_B", grund: "Die Zeit ist der Weg durch die Geschwindigkeit, nicht Weg mal Geschwindigkeit." }, "t = d : v_S"], undefined, "Die Strömung ändert nichts an der Bewegung quer zum Ufer. Nur diese Bewegung bringt das Boot ans andere Ufer."),
      antwort: "Die Überfahrt dauert {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const vB = pick(rng, [2, 4, 5]), t = pick(rng, [20, 25, 30, 40, 50]), d = vB * t, vS = pick(rng, [0.5, 1, 1.5, 2, 3]);
    return rechne({
      kontext: x.k, aufgabe: `${x.wer} überquert ${x.ort} der Breite ${zg(d, "m")} und hält den Bug immer quer zum Ufer. ${x.pron === "sie" ? "Sie" : "Es"} fährt mit ${zg(vB, "m/s")} gegenüber dem Wasser. Die ${x.str} hat die Geschwindigkeit ${zg(vS, "m/s")}. Wie weit wird ${x.pron} dabei abgetrieben?`,
      gegeben: [G("d", "Breite", d, "m"), G("v_B", "Geschwindigkeit quer", vB, "m/s"), G("v_S", "Geschwindigkeit der Strömung", vS, "m/s")], gesucht: ["s_A", "Abdrift", "m", { units: ["m", "m/s", "s", "km"] }],
      formel: F("s_A = v_S · d : v_B", "v_S*d/v_B", ["s_A", "v_S", "d", "v_B"], [{ gleichung: "s_A = v_B · d : v_S", grund: "Die Abdrift entsteht durch die Strömung. Die Strömung wirkt so lange, wie die Überfahrt dauert." }, { gleichung: "s_A = d : v_B", grund: "Das ist die Dauer der Überfahrt. Die Abdrift ist die Strecke, die die Strömung in dieser Zeit zurücklegt." }, "s_A = v_S : v_B"], undefined, "Beide Bewegungen laufen gleichzeitig und unabhängig. Wie lange dauert die Überfahrt, und was macht die Strömung in dieser Zeit?"),
      antwort: "Die Abdrift beträgt {wert}.",
    }, 2, rng);
  }
  // Stufe 3: Das Boot soll genau gegenüber ankommen: Kurs gegen die Strömung, Geschwindigkeit über Grund aus Pythagoras
  const [vB, vS, vy] = pick(rng, [[5, 3, 4], [10, 6, 8], [5, 4, 3], [2.5, 1.5, 2], [2.5, 2, 1.5], [13, 5, 12], [2, 1.2, 1.6], [1, 0.6, 0.8]] as [number, number, number][]);
  const t = pick(rng, [10, 20, 25, 30, 40, 50]);
  const d = rund(vy * t, 6);
  return rechne({
    kontext: x.k, aufgabe: `${x.wer} soll ${x.ort} der Breite ${zg(d, "m")} so überqueren, dass ${x.pron} genau gegenüber ankommt. Dazu hält ${x.pron} den Bug schräg gegen die ${x.str}. Gegenüber dem Wasser fährt ${x.pron} mit ${zg(vB, "m/s")}, die ${x.str} hat ${zg(vS, "m/s")}. Wie lange dauert die Überfahrt?`,
    gegeben: [G("d", "Breite", d, "m"), G("v_B", "Geschwindigkeit gegenüber dem Wasser", vB, "m/s"), G("v_S", "Geschwindigkeit der Strömung", vS, "m/s")], gesucht: ["t", "Überfahrtdauer", "s", { units: ["s", "m", "m/s", "min"] }],
    formel: F("t = d : (sqrt(v_B² − v_S²))", "d/sqrt(v_B^2-v_S^2)", ["t", "d", "v_B", "v_S"], [
      { gleichung: "t = d : v_B", grund: "Dann würde das Boot quer fahren und abgetrieben werden. Hier fährt es schräg gegen die Strömung, und nur ein Teil von v_B bringt es ans andere Ufer." },
      { gleichung: "t = d : (v_B − v_S)", grund: "Die Komponenten werden nicht einfach subtrahiert. Sie stehen senkrecht aufeinander, es gilt Pythagoras." },
      "t = d : (sqrt(v_B² + v_S²))",
    ], undefined, "Die Geschwindigkeit quer zum Ufer ist eine Kathete: v_B ist die Hypotenuse, v_S die andere Kathete."),
    antwort: "Die Überfahrt dauert {wert}.",
  }, 3, rng);
}
export const kinUeberlagerung: BlockDef = block("kin-ueberlagerung", ueberlagerung);

// ---------------------------------------------------------------------------

function komponentenBetrag(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const [p, q] = pick(rng, TRIPEL);
    const k = pick(rng, [1, 2]);
    const vx = p * k, vy = q * k;
    const x = pick(rng, [
      { k: "Drohne", t: `Eine Drohne fliegt mit ${zg(vx, "m/s")} waagerecht und steigt gleichzeitig mit ${zg(vy, "m/s")}.` },
      { k: "Kugelstoßen", t: `Eine Kugel verlässt die Hand der Sportlerin mit der waagerechten Komponente ${zg(vx, "m/s")} und der senkrechten Komponente ${zg(vy, "m/s")}.` },
      { k: "Ball", t: `Ein Ball fliegt mit ${zg(vx, "m/s")} nach rechts und gleichzeitig mit ${zg(vy, "m/s")} nach oben.` },
      { k: "Seilbahn", t: `Eine Seilbahn bewegt sich mit ${zg(vx, "m/s")} waagerecht und mit ${zg(vy, "m/s")} nach oben.` },
      { k: "Heißluftballon", t: `Ein Heißluftballon wird vom Wind mit ${zg(vx, "m/s")} getrieben und steigt mit ${zg(vy, "m/s")}.` },
    ]);
    return rechne({
      kontext: x.k, aufgabe: `${x.t} Wie groß ist der Betrag der Geschwindigkeit?`,
      gegeben: [G("v_x", "waagerechte Komponente", vx, "m/s"), G("v_y", "senkrechte Komponente", vy, "m/s")], gesucht: ["v", "Betrag der Geschwindigkeit", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
      formel: F("v = sqrt(v_x² + v_y²)", "sqrt(v_x^2+v_y^2)", ["v", "v_x", "v_y"], [{ gleichung: "v = v_x + v_y", grund: "Die Komponenten stehen senkrecht aufeinander. Dann gilt der Satz des Pythagoras, nicht die einfache Summe." }, { gleichung: "v = v_x² + v_y²", grund: "Aus der Summe der Quadrate musst du noch die Wurzel ziehen." }, "v = sqrt(v_x + v_y)"]),
      antwort: "Der Betrag der Geschwindigkeit beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const alpha = pick(rng, [20, 25, 30, 35, 37, 40, 45, 50, 53, 55, 60]);
    const v = pick(rng, [10, 12, 15, 20, 25, 30, 40]);
    const waag = rng() < 0.5;
    const x = pick(rng, [
      { k: "Skater", t: `Ein Skater fährt mit ${zg(v, "m/s")} eine Rampe hinauf, die um ${zg(alpha, "°", "α")} gegen die Waagerechte geneigt ist.` },
      { k: "Flugzeug", t: `Ein Flugzeug steigt mit ${zg(v, "m/s")} unter dem Winkel ${zg(alpha, "°", "α")} zur Waagerechten.` },
      { k: "Fußball", t: `Ein Fußball wird mit ${zg(v, "m/s")} unter dem Winkel ${zg(alpha, "°", "α")} zum Boden geschossen.` },
      { k: "Pfeil", t: `Ein Pfeil verlässt den Bogen mit ${zg(v, "m/s")} unter dem Winkel ${zg(alpha, "°", "α")} zur Waagerechten.` },
    ]);
    return rechne({
      kontext: x.k, aufgabe: `${x.t} Wie groß ist die ${waag ? "waagerechte" : "senkrechte"} Komponente der Geschwindigkeit?`,
      gegeben: [G("v", "Betrag der Geschwindigkeit", v, "m/s"), G("α", "Winkel", alpha, "°")],
      gesucht: [waag ? "v_x" : "v_y", waag ? "waagerechte Komponente" : "senkrechte Komponente", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
      formel: waag
        ? F("v_x = v · cos(α)", "v*cos(α)", ["v_x", "v", "α"], [{ gleichung: "v_x = v · sin(α)", grund: "Die waagerechte Komponente liegt neben dem Winkel (Ankathete). Dafür brauchst du den Kosinus." }, { gleichung: "v_x = v + cos(α)", grund: "Die Komponente ist der Betrag mal cos(α), nicht plus." }, "v_x = v · α"])
        : F("v_y = v · sin(α)", "v*sin(α)", ["v_y", "v", "α"], [{ gleichung: "v_y = v · cos(α)", grund: "Die senkrechte Komponente liegt dem Winkel gegenüber (Gegenkathete). Dafür brauchst du den Sinus." }, { gleichung: "v_y = v + sin(α)", grund: "Die Komponente ist der Betrag mal sin(α), nicht plus." }, "v_y = v · α"]),
      antwort: `Die ${waag ? "waagerechte" : "senkrechte"} Komponente beträgt {wert}.`,
    }, 2, rng);
  }
  // Stufe 3: Winkel aus den Komponenten, alle Quadranten
  const [p, q] = pick(rng, TRIPEL);
  const k = pick(rng, [1, 2]);
  const sx = rng() < 0.5 ? 1 : -1, sy = rng() < 0.5 ? 1 : -1;
  const vx = sx * p * k, vy = sy * q * k;
  const winkel = (deg(Math.atan2(vy, vx)) + 360) % 360;
  const quad = sx > 0 && sy > 0 ? 0 : sx < 0 && sy > 0 ? 1 : sx < 0 && sy < 0 ? 2 : 3;
  const namen = ["rechts oben (I)", "links oben (II)", "links unten (III)", "rechts unten (IV)"];
  const x = pick(rng, [{ k: "Boot", t: "Ein Boot" }, { k: "Drohne", t: "Eine Drohne" }, { k: "Ball", t: "Ein Ball" }, { k: "Kran", t: "Ein Kranhaken" }]);
  const minus = (n: number) => (n < 0 ? "−" : "") + Math.abs(n);
  return {
    intro: text(`${x.t} hat die Geschwindigkeitskomponenten $v_x = ${minus(vx)}\\,\\mathsf{\\frac{m}{s}}$ und $v_y = ${minus(vy)}\\,\\mathsf{\\frac{m}{s}}$. Die x-Achse zeigt nach rechts, die y-Achse nach oben.`),
    steps: [
      schritt("In welchem Quadranten zeigt die Geschwindigkeit?", [wahl(rng, namen[quad]!, namen.filter((_, i) => i !== quad))], "Das Vorzeichen von v_x sagt, ob die Geschwindigkeit nach rechts oder links zeigt, das Vorzeichen von v_y, ob nach oben oder unten.", `Mit $v_x ${vx < 0 ? "<" : ">"} 0$ und $v_y ${vy < 0 ? "<" : ">"} 0$ zeigt sie ${namen[quad]}.`),
      schritt("Wie groß ist der Winkel zur positiven x-Achse? Zähle ihn gegen den Uhrzeigersinn von 0° bis 360°.", [
        { t: "groesse", draw: { gap: "groesse", answer: rund(winkel, 6), unit: "°", unitMode: "exact", relTolerance: 0.012, label: "$\\varphi =$", units: ["°", "rad", "m/s", "s"], fehler: [{ value: rund(deg(Math.atan(Math.abs(vy) / Math.abs(vx))), 6), message: "Das ist der Winkel zur nächsten Achse. Ergänze ihn zum richtigen Quadranten und zähle von der positiven x-Achse aus.", remark: false }] } },
      ], "Rechne zuerst den Hilfswinkel aus tan(β) = |v_y| durch |v_x| und lege ihn dann in den richtigen Quadranten.", `Der Hilfswinkel ist $\\beta = ${dez(rund(deg(Math.atan(Math.abs(vy) / Math.abs(vx))), 4))}^{\\circ}$. Im Quadranten ${["I", "II", "III", "IV"][quad]} ergibt sich $\\varphi = ${dez(rund(winkel, 4))}^{\\circ}$.`),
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
];
const WURF_SZENEN = [
  { k: "Tisch", t: "Ein Ball rollt waagerecht von einer Tischkante und fliegt dann weiter." },
  { k: "Klippe", t: "Ein Stein wird von einer Klippe waagerecht weggeschleudert." },
  { k: "Rampe", t: "Ein Motorrad verlässt am Ende einer waagerechten Rampe mit der Geschwindigkeit $v_0$ die Rampe." },
  { k: "Wasserstrahl", t: "Aus einem waagerechten Rohr schießt Wasser mit der Geschwindigkeit $v_0$ und fällt in einem Bogen nach unten." },
  { k: "Spielzeugauto", t: "Ein Spielzeugauto fährt von der Tischkante und fällt zu Boden." },
  { k: "Ball", t: "Ein Fußball wird in der Luft waagerecht weggeschlagen und fliegt weiter." },
];
function wurfZerlegen(level: Level, rng: Rng): Gen {
  const z = pick(rng, WURF_SZENEN);
  if (level === 1) {
    const paare = sample(rng, WURF_PAARE, 4);
    return {
      intro: text(`${z.t} Beim waagerechten Wurf überlagern sich zwei Bewegungen. Luftwiderstand wird vernachlässigt.`),
      steps: [schritt("Ordne jeder Aussage links die passende Beschreibung rechts zu.", [zuordnen(rng, paare.map((p) => ({ links: p.l, rechts: p.r })))], "Entlang der x-Richtung wirkt keine Kraft, in y-Richtung wirkt die Gewichtskraft.", paare.map((p) => `${p.l}: ${p.r}`).join("\n"))],
      context: z.k,
    };
  }
  const v0 = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
  const h = pick(rng, [5, 20, 45, 80]);
  const werte = `Der Körper startet in der Höhe $h = ${h}\\,\\mathsf{m}$ mit der waagerechten Anfangsgeschwindigkeit $v_0 = ${v0}\\,\\mathsf{\\frac{m}{s}}$. Rechne mit $g = 10\\,\\mathsf{\\frac{m}{s^{2}}}$. Die x-Achse zeigt waagerecht in Wurfrichtung, die y-Achse senkrecht nach oben, der Ursprung liegt am Boden unter dem Startpunkt.`;
  const tg = (answer: string, extra: Partial<TermGap> = {}): TermGap => ({ gap: "term", answer, vars: ["t"], powers: true, width: 12, ...extra });
  if (level === 2) {
    return {
      intro: text(`${z.t} ${werte}`),
      steps: [
        schritt("Schreibe den Ort in x-Richtung als Funktion der Zeit.", [{ t: "text", parts: ["$x(t) =$ ", tg(`${v0}*t`, { mistakes: [{ term: `${v0}*t^2`, message: "In x-Richtung gibt es keine Beschleunigung. Der Ort wächst gleichmäßig mit der Zeit, ohne Quadrat." }, { term: `${v0}`, message: "Der Ort ändert sich mit der Zeit. Setze die Zeit $t$ in die Formel ein." }] }), " (in Meter)"] }],
          "In x-Richtung bewegt sich der Körper gleichförmig: Weg gleich Geschwindigkeit mal Zeit.", `$x(t) = v_0 \\cdot t = ${v0}\\,t$`),
        schritt("Schreibe die Höhe in y-Richtung als Funktion der Zeit.", [{ t: "text", parts: ["$y(t) =$ ", tg(`${h}-5*t^2`, { mistakes: [{ term: `5*t^2`, message: "Das ist nur die Fallstrecke. Die Höhe ist die Starthöhe minus die Fallstrecke." }, { term: `${h}+5*t^2`, message: "Der Körper fällt nach unten. Die Fallstrecke musst du von der Starthöhe abziehen." }] }), " (in Meter)"] }],
          "In y-Richtung fällt der Körper frei. Die Höhe nimmt um ½ · g · t² ab.", `$y(t) = h - \\frac{1}{2} g t^{2} = ${h} - 5\\,t^{2}$`),
      ],
      context: z.k,
    };
  }
  const bahn = `${h}-5*(x/${v0})^2`;
  return {
    intro: text(`${z.t} ${werte}`),
    steps: [
      schritt("Löse $x(t) = v_0 \\cdot t$ nach der Zeit auf.", [{ t: "text", parts: ["$t(x) =$ ", { gap: "term", answer: `x/${v0}`, vars: ["x"], width: 8 }]}], "Teile beide Seiten durch die Geschwindigkeit.", `$t = \\frac{x}{v_0} = \\frac{x}{${v0}}$`),
      schritt("Setze diese Zeit in $y(t) = h - 5\\,t^{2}$ ein. Wie lautet die Bahngleichung $y(x)$?", [{ t: "text", parts: ["$y(x) =$ ", { gap: "term", answer: bahn, vars: ["x"], powers: true, width: 14, mistakes: [{ term: `${h}-5*x^2`, message: "Du musst für t den Ausdruck x durch v₀ einsetzen, nicht nur x." }] }]}], "Ersetze t überall durch x durch v₀.", `$y(x) = ${h} - 5 \\cdot \\left(\\frac{x}{${v0}}\\right)^{2}$`),
      schritt("Welche Kurve beschreibt die Bahn?", [wahl(rng, "Eine nach unten geöffnete Parabel, denn $y$ hängt von $x^{2}$ ab.", [
        { text: "Eine Gerade, denn der Körper fliegt geradeaus weiter.", grund: "Die Höhe nimmt mit dem Quadrat des Wegs in x-Richtung ab. Das ist keine Gerade." },
        "Eine Hyperbel, denn $y$ hängt von $\\frac{1}{x}$ ab.", "Ein Kreis, denn der Körper wird abgelenkt.",
      ])], "Welche Hochzahl hat x in der Bahngleichung?", "Weil $x$ im Quadrat vorkommt, ist die Bahn eine Parabel (Wurfparabel). Sie ist nach unten geöffnet."),
    ],
    context: z.k,
  };
}
export const kinWurfZerlegen: BlockDef = block("kin-wurf-zerlegen", wurfZerlegen);

// ---------------------------------------------------------------------------

const WURF_ORTE = [
  { k: "Mauer", t: (h: string, v: string) => `Ein Ball rollt von einer ${h} hohen Mauer und verlässt sie waagerecht mit ${v}.`, h: [5, 20, 45], p: "Er" },
  { k: "Brücke", t: (h: string, v: string) => `Von einer ${h} hohen Brücke wird ein Stein waagerecht mit ${v} geworfen.`, h: [5, 20, 45], p: "Er" },
  { k: "Rampe", t: (h: string, v: string) => `Ein Stuntfahrer verlässt eine ${h} hohe Rampe waagerecht mit ${v}.`, h: [5, 20], p: "Er" },
  { k: "Klippe", t: (h: string, v: string) => `Ein Kiesel wird von einer ${h} hohen Klippe waagerecht mit ${v} weggeschnippt.`, h: [20, 45, 80], p: "Er" },
  { k: "Turm", t: (h: string, v: string) => `Von einem ${h} hohen Turm wird eine Kugel waagerecht mit ${v} abgeschossen.`, h: [20, 45, 80], p: "Sie" },
];
function wurfRechnen(level: Level, rng: Rng): Gen {
  const x = pick(rng, WURF_ORTE);
  if (level === 1) {
    const h = pick(rng, x.h), v0 = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12]);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(h, "m"), zg(v0, "m/s"))} Rechne mit ${zg(10, "m/s²", "g")} und ohne Luftwiderstand. Wie weit fliegt ${x.p.toLowerCase()} waagerecht, bis ${x.p.toLowerCase()} am Boden ankommt?`,
      gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "m/s"), G("h", "Höhe", h, "m"), G("g", "Fallbeschleunigung", 10, "m/s²")], gesucht: ["x", "Wurfweite", "m", { units: ["m", "m/s", "s", "m/s²"] }],
      formel: F("x = v₀ · sqrt(2 · h : g)", "v₀*sqrt(2*h/g)", ["x", "v₀", "h", "g"], [{ gleichung: "x = v₀ · h : g", grund: "Du musst zuerst die Fallzeit aus der Höhe bestimmen: t = √(2 · h : g)." }, { gleichung: "x = sqrt(2 · h : g)", grund: "Das ist nur die Fallzeit. Die Weite ist die Geschwindigkeit mal diese Zeit." }, "x = v₀ · 2 · h : g"], undefined, "Die Fallzeit hängt nur von der Höhe ab. In dieser Zeit bewegt sich der Körper mit v₀ gleichförmig waagerecht weiter."),
      antwort: "Die Wurfweite beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const h = pick(rng, x.h), v0 = pick(rng, [3, 4, 5, 6, 8, 10, 12, 15]);
    if (rng() < 0.5) {
      return rechne({
        kontext: x.k, aufgabe: `${x.t(zg(h, "m"), zg(v0, "m/s"))} Rechne mit ${zg(9.81, "m/s²", "g")} und ohne Luftwiderstand. Mit welcher Geschwindigkeit (Betrag) trifft ${x.p.toLowerCase()} auf dem Boden auf?`,
        gegeben: [G("v₀", "Anfangsgeschwindigkeit", v0, "m/s"), G("h", "Höhe", h, "m"), G("g", "Fallbeschleunigung", 9.81, "m/s²")], gesucht: ["v", "Auftreffgeschwindigkeit", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
        formel: F("v = sqrt(v₀² + 2 · g · h)", "sqrt(v₀^2+2*g*h)", ["v", "v₀", "g", "h"], [{ gleichung: "v = v₀ + sqrt(2 · g · h)", grund: "Die beiden Komponenten stehen senkrecht aufeinander. Dann werden sie nicht einfach addiert, sondern es gilt Pythagoras." }, { gleichung: "v = sqrt(2 · g · h)", grund: "Das ist nur die senkrechte Komponente. Die waagerechte v₀ bleibt erhalten und gehört dazu." }, "v = sqrt(v₀ + 2 · g · h)"], undefined, "Die waagerechte Komponente bleibt v₀. Die senkrechte Komponente ist die Fallgeschwindigkeit √(2 · g · h)."),
        antwort: "Die Auftreffgeschwindigkeit beträgt {wert}.",
      }, 2, rng);
    }
    const t = Math.sqrt((2 * h) / 9.81);
    const weite = rund(v0 * t, 3);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(h, "m"), "unbekannter Geschwindigkeit")} ${x.p} schlägt ${zg(weite, "m")} vom Fuß entfernt auf. Rechne mit ${zg(9.81, "m/s²", "g")} und ohne Luftwiderstand. Wie groß war die Abwurfgeschwindigkeit $v_0$?`,
      gegeben: [G("x", "Wurfweite", weite, "m"), G("h", "Höhe", h, "m"), G("g", "Fallbeschleunigung", 9.81, "m/s²")], gesucht: ["v₀", "Abwurfgeschwindigkeit", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
      formel: F("v₀ = x : (sqrt(2 · h : g))", "x/sqrt(2*h/g)", ["v₀", "x", "h", "g"], [{ gleichung: "v₀ = x · sqrt(2 · h : g)", grund: "Die Weite ist v₀ mal Fallzeit. Um v₀ zu bekommen, musst du die Weite durch die Fallzeit teilen." }, { gleichung: "v₀ = x : h", grund: "Du brauchst die Fallzeit aus der Höhe: t = √(2 · h : g)." }, "v₀ = sqrt(2 · h : g) · x"], undefined, "Bestimme zuerst die Fallzeit aus der Höhe. Dann ist v₀ die Weite durch diese Zeit."),
      antwort: "Die Abwurfgeschwindigkeit betrug {wert}.",
    }, 2, rng);
  }
  // Stufe 3: Auftreffwinkel
  const h = pick(rng, x.h), v0 = pick(rng, [3, 4, 5, 6, 8, 10, 12, 15]);
  const gen = rechne({
    kontext: x.k, aufgabe: `${x.t(zg(h, "m"), zg(v0, "m/s"))} Rechne mit ${zg(9.81, "m/s²", "g")} und ohne Luftwiderstand. Zuerst sollst du die senkrechte Geschwindigkeit beim Aufprall bestimmen, danach den Winkel zur Waagerechten.`,
    gegeben: [G("h", "Höhe", h, "m"), G("g", "Fallbeschleunigung", 9.81, "m/s²")], gesucht: ["v_y", "senkrechte Geschwindigkeit beim Aufprall", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
    formel: F("v_y = sqrt(2 · g · h)", "sqrt(2*g*h)", ["v_y", "g", "h"], [{ gleichung: "v_y = g · h", grund: "Die Höhe geht nicht einfach mit g mal. Aus Energie oder Fallzeit folgt v_y = √(2 · g · h)." }, { gleichung: "v_y = sqrt(g · h)", grund: "Der Faktor 2 fehlt unter der Wurzel." }, "v_y = 2 · g · h"]),
    antwort: "Die senkrechte Geschwindigkeit beim Aufprall beträgt {wert}.",
  }, 3, rng);
  const vy = Math.sqrt(2 * 9.81 * h);
  gen.steps.push(schritt(`Unter welchem Winkel zur Waagerechten trifft er auf? Es gilt $\\tan(\\beta) = \\frac{v_y}{v_0}$ mit $v_0 = ${v0}\\,\\mathsf{\\frac{m}{s}}$.`, [
    { t: "groesse", draw: { gap: "groesse", answer: rund(deg(Math.atan(vy / v0)), 6), unit: "°", unitMode: "exact", relTolerance: 0.012, label: "$\\beta =$", units: ["°", "rad", "m/s", "s"] } },
  ], "Rechne mit der Umkehrfunktion des Tangens. Die Waagerechte ist die Ankathete.", `$\\tan(\\beta) = \\frac{${dez(rund(vy, 4))}}{${v0}}$, also $\\beta = ${dez(rund(deg(Math.atan(vy / v0)), 4))}^{\\circ}$`));
  return gen;
}
export const kinWurfRechnen: BlockDef = block("kin-wurf-rechnen", wurfRechnen, { 2: "wtr", 3: "wtr" });

// ===========================================================================
// 1.7 Gleichförmige Kreisbewegung

const DREH = [
  { k: "Karussell", n: "Ein Karussell" }, { k: "Riesenrad", n: "Ein Riesenrad" }, { k: "Ventilator", n: "Ein Ventilator" }, { k: "Waschmaschine", n: "Die Trommel einer Waschmaschine" },
  { k: "Plattenspieler", n: "Ein Plattenspieler" }, { k: "Windrad", n: "Ein Windrad" }, { k: "Hamsterrad", n: "Ein Hamsterrad" },
];
function kreisGroessen(level: Level, rng: Rng): Gen {
  const x = pick(rng, DREH);
  if (level === 1) {
    const f = pick(rng, [0.25, 0.5, 2, 4, 5, 8, 10, 20, 50]);
    if (rng() < 0.5) {
      return rechne({
        kontext: x.k, aufgabe: `${x.n} dreht sich mit der Frequenz ${zg(f, "Hz", "f")}. Wie lange dauert ein Umlauf?`,
        gegeben: [G("f", "Frequenz", f, "Hz")], gesucht: ["T", "Umlaufdauer", "s", { units: ["s", "Hz", "min", "m/s"] }],
        formel: F("T = 1 : f", "1/f", ["T", "f"], [{ gleichung: "T = f", grund: "Frequenz und Umlaufdauer sind Kehrwerte voneinander." }, { gleichung: "T = f : 1", grund: "Die Umlaufdauer ist der Kehrwert der Frequenz, nicht die Frequenz selbst." }, "T = 2 : f"], undefined, "Je mehr Umläufe pro Sekunde, desto kürzer dauert ein Umlauf."),
        antwort: "Ein Umlauf dauert {wert}.",
      }, 1, rng);
    }
    const T = rund(1 / f, 6);
    return rechne({
      kontext: x.k, aufgabe: `${x.n} braucht für einen Umlauf ${zg(T, "s", "T")}. Wie groß ist die Frequenz?`,
      gegeben: [G("T", "Umlaufdauer", T, "s")], gesucht: ["f", "Frequenz", "Hz", { units: ["Hz", "s", "min", "m/s"] }],
      formel: F("f = 1 : T", "1/T", ["f", "T"], [{ gleichung: "f = T", grund: "Frequenz und Umlaufdauer sind Kehrwerte voneinander." }, { gleichung: "f = T : 1", grund: "Die Frequenz ist der Kehrwert der Umlaufdauer." }, "f = 2 : T"], undefined, "Wie viele Umläufe passen in eine Sekunde?"),
      antwort: "Die Frequenz beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const hin = rng() < 0.65;
    const n = pick(rng, [60, 120, 300, 600, 900, 1200, 1800, 3000, 4500, 6000]);
    const w = pick(rng, ["Der Motor eines Autos", "Eine Bohrmaschine", "Die Trommel einer Waschmaschine", "Ein Mixer", "Ein Rotor", "Eine Festplatte", "Ein Ventilator"]);
    const nach = rund(n / 60, 6);
    const a = hin
      ? einheitUmrechnen({ stufe: 2, wert: n, von: "1/min", nach: "Hz", symbol: "f", kette: [{ zaehler: "1 min", nenner: "60 s" }], units: ["Hz", "1/min", "s", "min"] }, rng)
      : einheitUmrechnen({ stufe: 2, wert: nach, von: "Hz", nach: "1/min", symbol: "n", kette: [{ zaehler: "60 s", nenner: "1 min" }], units: ["Hz", "1/min", "s", "min"] }, rng);
    return { ...aus(a, w), intro: text(`${w} dreht sich mit ${hin ? zg(n, "1/min") : zg(nach, "Hz")}.`) };
  }
  // Stufe 3: n Umläufe in der Zeit t → T und f
  const T = pick(rng, [0.5, 1, 1.5, 2, 2.5, 4, 5, 8]);
  const n = pick(rng, [3, 4, 5, 8, 10, 12, 20]);
  const t = rund(T * n, 6);
  const w = pick(rng, [{ k: "Karussell", t: `Ein Karussell macht in ${zg(t, "s")} genau ${n} Umläufe.` }, { k: "Rotor", t: `Der Rotor eines Hubschraubers macht in ${zg(t, "s")} genau ${n} Umdrehungen.` }, { k: "Läufer", t: `Eine Läuferin läuft in ${zg(t, "s")} genau ${n} Runden auf der Bahn.` }, { k: "Uhr", t: `Ein Zeiger überstreicht in ${zg(t, "s")} das Zifferblatt ${n}-mal.` }, { k: "Plattenteller", t: `Ein Plattenteller macht in ${zg(t, "s")} genau ${n} Umdrehungen.` }]);
  return {
    intro: text(w.t),
    steps: [
      schritt("Wie lange dauert ein Umlauf?", [{ t: "groesse", draw: { gap: "groesse", answer: T, unit: "s", unitMode: "exact", label: "$T =$", units: ["s", "Hz", "min", "m/s"], fehler: [{ value: n * t, message: "Du hast die Zeit mit der Anzahl multipliziert. Die Zeit eines Umlaufs ist die Gesamtzeit geteilt durch die Anzahl der Umläufe." }] } }], "Teile die Gesamtzeit durch die Anzahl der Umläufe.", `$T = \\frac{${dez(t)}\\,\\mathsf{s}}{${n}} = ${dez(T)}\\,\\mathsf{s}$`),
      schritt("Wie groß ist die Frequenz?", [{ t: "groesse", draw: { gap: "groesse", answer: rund(1 / T, 6), unit: "Hz", unitMode: "exact", label: "$f =$", units: ["Hz", "s", "min", "m/s"] } }], "Die Frequenz ist der Kehrwert der Umlaufdauer.", `$f = \\frac{1}{T} = \\frac{1}{${dez(T)}\\,\\mathsf{s}} = ${dez(rund(1 / T, 4))}\\,\\mathsf{Hz}$`),
    ],
    context: w.k,
  };
}
export const kinKreisGroessen: BlockDef = block("kin-kreis-groessen", kreisGroessen);

// ---------------------------------------------------------------------------

const BAHN_FALSCH: GgfraFalsch = [
  { gleichung: "v = 2 · r : T", grund: "Es fehlt die Zahl π. In einem Umlauf legt der Körper den Umfang 2π · r zurück, nicht 2 · r." },
  { gleichung: "v = π · r : T", grund: "Der Umfang ist 2π · r. Der Faktor 2 fehlt." },
  { gleichung: "v = 2π · T : r", grund: "Zähler und Nenner sind vertauscht: Die Geschwindigkeit ist der Weg (Umfang) durch die Zeit (T)." },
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
      kontext: x.k, aufgabe: `${x.wer} bewegt sich auf einem Kreis mit dem Radius ${zg(r, "m")}. Ein Umlauf dauert ${zg(T, "s")}. Wie groß ist die Bahngeschwindigkeit? Rechne mit der $\\pi$-Taste deines Taschenrechners.`,
      gegeben: [G("r", "Radius", r, "m"), G("T", "Umlaufdauer", T, "s")], gesucht: ["v", "Bahngeschwindigkeit", "m/s", { units: ["m/s", "km/h", "m", "s"] }],
      formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH, undefined, "In einer Umlaufdauer legt der Körper einmal den Umfang des Kreises zurück."),
      antwort: "Die Bahngeschwindigkeit beträgt {wert}.",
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
      formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH, "2*π*r/v", "Gesucht ist die Umlaufdauer. Stelle die Formel um."),
      antwort: "Ein Umlauf dauert {wert}.",
    }, 2, rng);
  }
  // Stufe 3: Himmelskörper und Alltag mit Umrechnung der Einheit
  const art = pick(rng, ["riesenrad", "fahrrad", "mond", "iss", "hammer"] as const);
  if (art === "mond") {
    return rechne({
      kontext: "Mond", aufgabe: `Der Mond umkreist die Erde in ${zg(27.3, "d")} auf einer fast kreisförmigen Bahn mit dem Radius ${zg(384000, "km")}. Wie schnell bewegt er sich auf seiner Bahn? Gib die Geschwindigkeit in $\\mathsf{\\frac{km}{s}}$ an.`,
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
  if (art === "riesenrad") {
    const r = pick(rng, [20, 25, 30, 40, 50]), T = pick(rng, [1.5, 2, 3, 5, 10]);
    return rechne({
      kontext: "Riesenrad", aufgabe: `Ein Riesenrad mit dem Radius ${zg(r, "m")} braucht für eine Umdrehung ${zg(T, "min")}. Wie schnell bewegt sich eine Gondel? Gib die Geschwindigkeit in $\\mathsf{\\frac{km}{h}}$ an.`,
      gegeben: [G("r", "Radius", r, "m"), G("T", "Umlaufdauer", T, "min")], gesucht: ["v", "Bahngeschwindigkeit", "km/h", { exakt: true, units: ["km/h", "m/s", "m", "min"] }],
      formel: F("v = 2π · r : T", "2*π*r/T", ["v", "r", "T"], BAHN_FALSCH), antwort: "Die Gondel bewegt sich mit {wert}.",
    }, 3, rng);
  }
  if (art === "fahrrad") {
    const r = pick(rng, [0.3, 0.33, 0.35, 0.4]), T = pick(rng, [0.2, 0.25, 0.3, 0.4, 0.5]);
    return rechne({
      kontext: "Fahrradreifen", aufgabe: `Ein Fahrradreifen hat den Radius ${zg(r, "m")} und dreht sich einmal in ${zg(T, "s")}. Wie schnell fährt das Fahrrad (ohne Rutschen)? Gib die Geschwindigkeit in $\\mathsf{\\frac{km}{h}}$ an.`,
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
    }, 1, rng);
  }
  if (level === 2) {
    const om = pick(rng, [1, 1.5, 2, 3, 4, 5, 8, 10, 20]);
    const x = pick(rng, [
      { k: "Karussell", t: (r: string, w: string) => `Ein Karussell dreht sich mit der Winkelgeschwindigkeit ${w}. Ein Kind sitzt im Abstand ${r} von der Achse.`, r: [1.5, 2, 3, 4, 5] },
      { k: "Schleuder", t: (r: string, w: string) => `Eine Wäscheschleuder dreht sich mit ${w}. Ein Wäschestück liegt am Rand der Trommel mit dem Radius ${r}.`, r: [0.2, 0.25, 0.3] },
      { k: "Propeller", t: (r: string, w: string) => `Ein Propeller dreht sich mit ${w}. Die Spitze eines Blattes ist ${r} von der Achse entfernt.`, r: [0.5, 1, 1.5, 2] },
      { k: "Bohrer", t: (r: string, w: string) => `Ein Bohrfutter dreht sich mit ${w}. Ein Punkt am Rand liegt ${r} von der Achse entfernt.`, r: [0.01, 0.02, 0.03] },
      { k: "Rad", t: (r: string, w: string) => `Ein Rad dreht sich mit ${w}. Ein Punkt am Rand hat den Abstand ${r} von der Nabe.`, r: [0.3, 0.35, 0.4] },
    ]);
    const r = pick(rng, x.r);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(r, "m"), zg(om, "rad/s"))} Wie groß ist die Bahngeschwindigkeit?`,
      gegeben: [G("ω", "Winkelgeschwindigkeit", om, "rad/s"), G("r", "Radius", r, "m")], gesucht: ["v", "Bahngeschwindigkeit", "m/s", { units: ["m/s", "rad/s", "m", "s"] }],
      formel: F("v = ω · r", "ω*r", ["v", "ω", "r"], [{ gleichung: "v = ω : r", grund: "Je weiter außen ein Punkt liegt, desto schneller ist er. Die Geschwindigkeit wächst mit r." }, { gleichung: "v = r : ω", grund: "Die Bahngeschwindigkeit ist ω mal r, nicht r durch ω." }, "v = ω · r²"]),
      antwort: "Die Bahngeschwindigkeit beträgt {wert}.",
    }, 2, rng);
  }
  const x = pick(rng, [
    { k: "Schallplatte", t: (a: string, b: string, v: string) => `Auf einer Schallplatte liegt ein Punkt A im Abstand ${a} und ein Punkt B im Abstand ${b} von der Mitte. A hat die Bahngeschwindigkeit ${v}.`, r1: [0.04, 0.05, 0.06], r2: [0.1, 0.12, 0.15], v: [0.1, 0.15, 0.2, 0.25] },
    { k: "Karussell", t: (a: string, b: string, v: string) => `Auf einem Karussell sitzt ein Kind A im Abstand ${a} und ein Kind B im Abstand ${b} von der Achse. Kind A bewegt sich mit ${v}.`, r1: [1, 1.5, 2], r2: [3, 4, 5], v: [1, 1.5, 2, 2.5, 3] },
    { k: "Drehscheibe", t: (a: string, b: string, v: string) => `Auf einer Drehscheibe liegen zwei Münzen im Abstand ${a} und ${b} von der Achse. Die innere Münze hat die Bahngeschwindigkeit ${v}.`, r1: [0.1, 0.15, 0.2], r2: [0.3, 0.4, 0.45], v: [0.3, 0.4, 0.5, 0.6] },
    { k: "Ventilator", t: (a: string, b: string, v: string) => `Bei einem Ventilator hat ein Punkt A im Abstand ${a} von der Achse die Bahngeschwindigkeit ${v}. Ein Punkt B liegt im Abstand ${b} von der Achse.`, r1: [0.05, 0.1, 0.15], r2: [0.2, 0.25, 0.3], v: [2, 3, 4, 5] },
  ]);
  const r1 = pick(rng, x.r1), r2 = pick(rng, x.r2), v1 = pick(rng, x.v);
  return rechne({
    kontext: x.k, aufgabe: `${x.t(zg(r1, "m"), zg(r2, "m"), zg(v1, "m/s"))} Beide Punkte bewegen sich auf demselben Körper. Wie groß ist die Bahngeschwindigkeit von B?`,
    gegeben: [G("v₁", "Geschwindigkeit von A", v1, "m/s"), G("r₁", "Radius von A", r1, "m"), G("r₂", "Radius von B", r2, "m")], gesucht: ["v₂", "Geschwindigkeit von B", "m/s", { units: ["m/s", "rad/s", "m", "s"] }],
    formel: F("v₂ = v₁ · r₂ : r₁", "v₁*r₂/r₁", ["v₂", "v₁", "r₁", "r₂"], [{ gleichung: "v₂ = v₁", grund: "Beide Punkte haben dieselbe Winkelgeschwindigkeit, aber nicht dieselbe Bahngeschwindigkeit. Weiter außen ist ein Punkt schneller." }, { gleichung: "v₂ = v₁ · r₁ : r₂", grund: "Zähler und Nenner sind vertauscht. Der äußere Punkt ist schneller, nicht langsamer." }, "v₂ = v₁ + r₂ − r₁"], undefined, "Beide Punkte haben dasselbe ω. Aus v = ω · r folgt, dass v im gleichen Verhältnis wächst wie r."),
    antwort: "Punkt B bewegt sich mit {wert}.",
  }, 3, rng);
}
export const kinKreisWinkel: BlockDef = block("kin-kreis-winkel", kreisWinkel, { 1: "wtr" });

// ---------------------------------------------------------------------------

const VERGLEICH_1: Zusammenhang[] = [
  { kontext: "r-v", ursache: (k) => `Ein Karussell dreht sich mit gleichbleibender Umlaufdauer. Ein Kind rutscht auf dem Karussell nach außen: Sein Abstand von der Achse wird ${k}.`, wirkung: "Was passiert mit seiner Bahngeschwindigkeit?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Bei gleicher Umlaufdauer legt ein Punkt weiter außen einen größeren Kreis in derselben Zeit zurück.", erklaerung: (k, f) => `Aus $v = \\frac{2\\pi \\cdot r}{T}$ folgt: Bei gleichem $T$ ist $v$ proportional zu $r$. Der Faktor ${k} beim Radius gilt auch für $v$ (Faktor ${f}).` },
  { kontext: "f-T", ursache: (k) => `Die Frequenz einer Kreisbewegung wird ${k}.`, wirkung: "Was passiert mit der Umlaufdauer?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Frequenz und Umlaufdauer sind Kehrwerte.", erklaerung: () => "Aus $T = \\frac{1}{f}$ folgt: Wird $f$ größer, wird $T$ im gleichen Verhältnis kleiner." },
  { kontext: "f-v", ursache: (k) => `Bei einem Rad wird die Frequenz ${k}. Der Radius bleibt gleich.`, wirkung: "Was passiert mit der Bahngeschwindigkeit eines Punktes am Rand?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Die Bahngeschwindigkeit ist Umfang mal Frequenz.", erklaerung: () => "Aus $v = 2\\pi \\cdot r \\cdot f$ folgt: Bei gleichem $r$ ist $v$ proportional zu $f$." },
  { kontext: "T-v", ursache: (k) => `Ein Punkt kreist auf einer festen Kreisbahn. Die Umlaufdauer wird ${k}.`, wirkung: "Was passiert mit der Bahngeschwindigkeit?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Der Weg pro Umlauf bleibt gleich, nur die Zeit dafür ändert sich.", erklaerung: () => "Aus $v = \\frac{2\\pi \\cdot r}{T}$ folgt: Bei gleichem $r$ ist $v$ umgekehrt proportional zu $T$." },
  { kontext: "f-w", ursache: (k) => `Die Frequenz einer Drehung wird ${k}.`, wirkung: "Was passiert mit der Winkelgeschwindigkeit?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Die Winkelgeschwindigkeit ist 2π mal Frequenz.", erklaerung: () => "Aus $\\omega = 2\\pi \\cdot f$ folgt: $\\omega$ ist proportional zu $f$." },
];
const VERGLEICH_2: Zusammenhang[] = [
  { kontext: "r-T gleich", ursache: (k) => `Bei einer Kreisbewegung werden der Radius und die Umlaufdauer beide ${k}.`, wirkung: "Was passiert mit der Bahngeschwindigkeit?", f: () => 1, ks: [2, 3, 4], hinweis: "Wenn Radius und Umlaufdauer in der Formel v = 2π · r : T mit demselben Faktor wachsen, heben sie sich auf.", erklaerung: () => "Der Faktor steht im Zähler (bei $r$) und im Nenner (bei $T$). Er kürzt sich weg: $v$ bleibt gleich." },
  { kontext: "f-r", ursache: (k) => `Bei einem Rad wird die Frequenz ${k}. Der Radius bleibt gleich.`, wirkung: "Was passiert mit der Bahngeschwindigkeit am Rand?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Die Bahngeschwindigkeit ist Umfang mal Frequenz.", erklaerung: () => "Der Umfang bleibt gleich, die Anzahl der Umläufe pro Sekunde ändert sich. Deshalb ändert sich $v$ im selben Verhältnis." },
  { kontext: "f und r", ursache: (k) => `Bei einer Drehung wird die Frequenz ${k}, gleichzeitig wird der Radius auf die Hälfte verkleinert.`, wirkung: "Was passiert mit der Bahngeschwindigkeit?", f: (k) => k / 2, ks: [2, 4], hinweis: "Die Bahngeschwindigkeit ist 2π · r · f. Beide Größen ändern sich.", erklaerung: (k) => `$v \\propto r \\cdot f$: Der Radius wirkt mit dem Faktor $\\frac{1}{2}$, die Frequenz mit dem Faktor ${k}.` },
  { kontext: "T-f", ursache: (k) => `Die Umlaufdauer einer Kreisbewegung wird ${k}.`, wirkung: "Was passiert mit der Frequenz?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Frequenz und Umlaufdauer sind Kehrwerte voneinander.", erklaerung: () => "Mit $f = \\frac{1}{T}$ ändert sich die Frequenz umgekehrt zur Umlaufdauer." },
  { kontext: "r-v T fest", ursache: (k) => `Ein Punkt kreist mit gleichbleibender Frequenz. Sein Abstand von der Achse wird ${k}.`, wirkung: "Was passiert mit seiner Bahngeschwindigkeit?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Bei gleicher Frequenz legt ein weiter außen liegender Punkt einen größeren Kreis zurück.", erklaerung: () => "Aus $v = 2\\pi \\cdot r \\cdot f$ folgt: Bei gleichem $f$ ist $v$ proportional zu $r$." },
];
const VERGLEICH_3: Frage[] = [
  { kontext: "Begründung Fahrrad", frage: "Ein Fahrrad fährt schneller. Das Hinterrad dreht sich dann mit größerer Frequenz. Warum ist das so?", richtig: "Das Rad legt bei jeder Umdrehung denselben Umfang zurück. Mehr Weg pro Sekunde bedeutet mehr Umdrehungen pro Sekunde.", falsche: ["Das Rad wird dabei größer.", "Die Umlaufdauer wird größer.", "Der Umfang des Rades wächst mit dem Tempo.", "Die Frequenz hängt nicht vom Tempo ab.", "Die Frequenz ist nur vom Fahrer abhängig."], hinweis: "Bei einer Umdrehung rollt das Rad genau einen Umfang ab.", erklaerung: "Die Geschwindigkeit ist Umfang mal Frequenz. Bei festem Umfang ist die Frequenz proportional zur Geschwindigkeit." },
  { kontext: "Begründung Erde", frage: "Ein Mensch am Äquator und ein Mensch in Hannover drehen sich mit der Erde. Wer hat die größere Bahngeschwindigkeit?", richtig: "Der Mensch am Äquator, denn sein Kreis um die Erdachse ist größer und die Umlaufdauer (ein Tag) ist gleich.", falsche: ["Der Mensch in Hannover, weil er weiter nördlich ist.", "Beide gleich, weil die Erde als Ganzes dreht.", "Der Mensch in Hannover, weil seine Umlaufdauer kürzer ist.", "Der Mensch am Äquator, weil seine Umlaufdauer länger ist.", "Beide haben die Bahngeschwindigkeit null."], hinweis: "Vergleiche den Radius der beiden Kreise bei gleicher Umlaufdauer.", erklaerung: "Alle Orte drehen sich in 24 h einmal um die Achse. Am Äquator ist der Kreis am größten, also ist dort die Bahngeschwindigkeit am größten." },
  { kontext: "Begründung Winkel", frage: "Warum eignet sich die Winkelgeschwindigkeit gut, um eine Drehung als Ganzes zu beschreiben?", richtig: "Sie ist für alle Punkte des drehenden Körpers gleich, während die Bahngeschwindigkeit vom Abstand zur Achse abhängt.", falsche: ["Sie ist für alle Punkte verschieden und hängt vom Radius ab.", "Sie ist immer gleich der Bahngeschwindigkeit.", "Sie hat keine Einheit.", "Sie hängt von der Masse des Körpers ab.", "Sie ist nur für kleine Körper definiert."], hinweis: "Welche Größe ändert sich mit dem Abstand von der Achse, welche nicht?", erklaerung: "Alle Punkte überstreichen in derselben Zeit denselben Winkel. Die Bahngeschwindigkeit ist dagegen ω · r." },

  { kontext: "Begründung v", frage: "Zwei Kinder sitzen auf einem Karussell, das eine nahe der Achse, das andere am Rand. Welche Aussage ist richtig?", richtig: "Beide haben dieselbe Umlaufdauer. Das Kind außen legt in dieser Zeit einen größeren Kreis zurück und ist deshalb schneller.", falsche: ["Das Kind außen hat die kleinere Umlaufdauer, deshalb ist es schneller.", "Beide haben dieselbe Bahngeschwindigkeit, weil sie sich auf demselben Karussell befinden.", "Das Kind innen ist schneller, weil es einen kürzeren Weg hat.", "Das Kind außen hat dieselbe Bahngeschwindigkeit, aber eine größere Frequenz.", "Das Kind innen hat die größere Frequenz und ist deshalb schneller."], hinweis: "Vergleiche Umlaufdauer und Weg pro Umlauf.", erklaerung: "Alle Punkte des Karussells brauchen für einen Umlauf gleich lang. Weiter außen ist der Weg pro Umlauf größer, also die Bahngeschwindigkeit." },
  { kontext: "Begründung ω", frage: "Warum ist die Winkelgeschwindigkeit für alle Punkte einer rotierenden Scheibe gleich?", richtig: "Weil alle Punkte in derselben Zeit denselben Winkel überstreichen.", falsche: ["Weil alle Punkte dieselbe Bahngeschwindigkeit haben.", "Weil alle Punkte denselben Abstand von der Achse haben.", "Weil die Winkelgeschwindigkeit nicht von der Zeit abhängt.", "Weil die Scheibe keine Masse hat.", "Weil alle Punkte gleich weit von der Achse entfernt sind."], hinweis: "Wie viel dreht sich die Scheibe als Ganzes in einer Sekunde?", erklaerung: "Die Scheibe dreht sich als Ganzes. Jeder Punkt überstreicht in derselben Zeit denselben Winkel, deshalb hat jeder Punkt dasselbe ω." },
  { kontext: "Begründung T", frage: "Eine Kreisbewegung läuft doppelt so schnell ab (doppelte Frequenz). Was folgt für die Umlaufdauer?", richtig: "Sie halbiert sich, weil in derselben Zeit doppelt so viele Umläufe geschafft werden.", falsche: ["Sie verdoppelt sich, weil die Frequenz doppelt so groß ist.", "Sie bleibt gleich, denn nur der Radius bestimmt sie.", "Sie vervierfacht sich, weil die Frequenz im Quadrat eingeht.", "Sie wird null.", "Sie ändert sich nicht, weil sie nur vom Radius abhängt."], hinweis: "Frequenz und Umlaufdauer sind Kehrwerte.", erklaerung: "$T = \\frac{1}{f}$: Doppelte Frequenz bedeutet halbe Umlaufdauer." },
  { kontext: "Begründung Zeiger", frage: "Der Minutenzeiger und der Stundenzeiger einer Uhr sind gleich lang. Welcher Zeiger hat die größere Bahngeschwindigkeit der Spitze?", richtig: "Der Minutenzeiger, denn er legt den gleichen Kreisumfang in 1 Stunde statt in 12 Stunden zurück.", falsche: ["Der Stundenzeiger, denn er ist dicker.", "Beide gleich, denn beide Spitzen laufen auf demselben Kreis.", "Der Stundenzeiger, denn seine Umlaufdauer ist größer.", "Der Minutenzeiger, denn seine Frequenz ist kleiner.", "Beide gleich, weil sie sich beide auf einem Kreis drehen."], hinweis: "Gleicher Weg, aber verschiedene Zeiten.", erklaerung: "Bei gleichem Radius hängt die Bahngeschwindigkeit nur von der Umlaufdauer ab. Der Minutenzeiger braucht weniger Zeit und ist deshalb schneller." },
  { kontext: "Begründung Radius", frage: "Ein Satellit soll eine Erdumkreisung in kürzerer Zeit schaffen, ohne den Radius zu ändern. Was muss sich ändern?", richtig: "Die Bahngeschwindigkeit muss größer werden, denn der Weg pro Umlauf bleibt gleich.", falsche: ["Die Bahngeschwindigkeit muss kleiner werden.", "Die Bahngeschwindigkeit bleibt gleich, nur die Masse ändert sich.", "Der Radius muss größer werden.", "Die Frequenz muss kleiner werden.", "Die Masse des Satelliten muss kleiner werden."], hinweis: "Weg pro Umlauf durch Zeit pro Umlauf.", erklaerung: "Bei festem Radius ist der Weg pro Umlauf fest. Eine kürzere Umlaufdauer bedeutet dann eine größere Geschwindigkeit." },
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
  { kontext: "Kettenkarussell", frage: "Ein Sitz eines Kettenkarussells fliegt mit konstantem Tempo auf einer waagerechten Kreisbahn. Wohin zeigt die Beschleunigung des Sitzes?", richtig: "Waagerecht zur Drehachse in der Mitte.", falsche: ["Schräg nach außen, in Richtung der Ketten.", "In Bewegungsrichtung.", "Senkrecht nach oben.", "Entgegen der Bewegungsrichtung.", "Senkrecht nach unten."], hinweis: "Die Beschleunigung zeigt zum Mittelpunkt der Kreisbahn, nicht zum Aufhängepunkt.", erklaerung: "Der Sitz bewegt sich auf einem waagerechten Kreis. Dessen Mittelpunkt liegt auf der Drehachse, dorthin zeigt die Beschleunigung." },
  { kontext: "Zentrifuge", frage: "Eine Probe in einer Zentrifuge bewegt sich mit konstantem Tempo auf einem Kreis. Wohin zeigt ihre Beschleunigung?", richtig: "Zur Drehachse der Zentrifuge.", falsche: ["Von der Drehachse weg.", "In Bewegungsrichtung.", "Entgegen der Bewegungsrichtung.", "Senkrecht zur Kreisebene.", "Sie hat keine Richtung, weil die Beschleunigung 0 ist."], hinweis: "Wohin dreht sich die Geschwindigkeit der Probe?", erklaerung: "Die Geschwindigkeit der Probe dreht sich zur Achse hin. Die Beschleunigung zeigt zum Mittelpunkt des Kreises." },
  { kontext: "Rechtskurve", frage: "Eine Radfahrerin fährt mit gleichbleibendem Tempo eine Rechtskurve. Wohin zeigt ihre Beschleunigung?", richtig: "Nach rechts, zur Kurveninnenseite.", falsche: ["Nach links, zur Kurvenaußenseite.", "Nach vorn, in Fahrtrichtung.", "Nach hinten, gegen die Fahrtrichtung.", "Nach unten.", "Sie hat keine Beschleunigung."], hinweis: "Sie ändert die Richtung ihrer Geschwindigkeit nach rechts.", erklaerung: "In einer Rechtskurve dreht sich die Geschwindigkeit nach rechts. Die Beschleunigung zeigt nach rechts, zum Mittelpunkt des Kreisbogens." },
  { kontext: "Zeiger", frage: "Die Spitze des Sekundenzeigers einer Uhr bewegt sich auf einem Kreis. Wohin zeigt ihre Beschleunigung?", richtig: "Zur Mitte des Zifferblatts.", falsche: ["Von der Mitte weg.", "In Richtung der Zeigerbewegung.", "Entgegen der Zeigerbewegung.", "Zur 12 hin.", "Zur Zeigerspitze."], hinweis: "Die Beschleunigung zeigt zum Mittelpunkt des Kreises.", erklaerung: "Die Spitze des Zeigers bewegt sich auf einem Kreis um die Achse. Ihre Beschleunigung zeigt zur Achse." },

  { kontext: "Karussell", frage: "Ein Kind sitzt auf einem Karussell und bewegt sich mit gleichbleibender Geschwindigkeit auf einer Kreisbahn. Wohin zeigt seine Beschleunigung?", richtig: "Zum Mittelpunkt des Kreises.", falsche: ["In Bewegungsrichtung (tangential).", "Vom Mittelpunkt weg.", "Entgegen der Bewegungsrichtung.", "Senkrecht nach oben."], hinweis: "Die Geschwindigkeit ändert ihre Richtung. Wohin wird sie gedreht?", erklaerung: "Die Geschwindigkeit zeigt tangential. Sie dreht sich zum Kreismittelpunkt hin, also zeigt die Beschleunigung dorthin (Zentripetalbeschleunigung)." },
  { kontext: "Satellit", frage: "Ein Satellit umkreist die Erde auf einer Kreisbahn mit konstantem Betrag der Geschwindigkeit. Wohin zeigt seine Beschleunigung?", richtig: "Zum Erdmittelpunkt.", falsche: ["In Flugrichtung des Satelliten.", "Weg von der Erde.", "Entgegen der Flugrichtung.", "Zur Sonne."], hinweis: "Wohin dreht sich die Geschwindigkeit?", erklaerung: "Die Beschleunigung zeigt immer zum Kreismittelpunkt, hier zum Erdmittelpunkt." },
  { kontext: "Hammerwurf", frage: "Eine Hammerwerferin lässt den Hammer auf einem waagerechten Kreis kreisen. Wohin zeigt die Beschleunigung des Hammers?", richtig: "Zur Hammerwerferin, also zum Mittelpunkt des Kreises.", falsche: ["Von der Hammerwerferin weg.", "In die Richtung, in die der Hammer gerade fliegt.", "Senkrecht nach unten.", "Entgegen der Richtung, in die der Hammer gerade fliegt."], hinweis: "Wie ändert sich die Richtung der Geschwindigkeit?", erklaerung: "Die Geschwindigkeit dreht sich zum Mittelpunkt hin. Die Beschleunigung zeigt deshalb zur Hammerwerferin." },
  { kontext: "Auto in der Kurve", frage: "Ein Auto fährt mit konstantem Tempo durch eine Kurve. Wohin zeigt seine Beschleunigung?", richtig: "Zur Kurveninnenseite, also zum Mittelpunkt des Kreisbogens.", falsche: ["Zur Kurvenaußenseite.", "In Fahrtrichtung.", "Entgegen der Fahrtrichtung.", "Sie ist gleich 0, weil das Tempo konstant ist."], hinweis: "Beschleunigung ist die Änderung des Geschwindigkeitsvektors, nicht nur des Betrags.", erklaerung: "Das Auto ändert die Richtung seiner Geschwindigkeit. Dazu muss es zur Kurveninnenseite beschleunigt werden." },
  { kontext: "Mond", frage: "Der Mond umkreist die Erde. Wohin zeigt die Beschleunigung des Mondes?", richtig: "Zur Erde.", falsche: ["Zur Sonne.", "In Richtung der Mondbewegung.", "Weg von der Erde.", "Entgegen der Mondbewegung."], hinweis: "Die Beschleunigung zeigt zum Mittelpunkt der Kreisbahn.", erklaerung: "Der Mond bewegt sich ungefähr auf einem Kreis um die Erde. Seine Beschleunigung zeigt zum Mittelpunkt, also zur Erde." },
];
const RICHTUNG_2: Frage[] = [
  { kontext: "Betrag Δv", frage: "Die Pfeile v₁ und v₂ sind gleich lang und schließen den kleinen Winkel Δφ ein. Wie groß ist der Betrag von Δv ungefähr?", richtig: "$|\\Delta\\vec{v}| \\approx v \\cdot \\Delta\\varphi$, die Bogenlänge am Kreis mit dem Radius $v$.", falsche: ["$|\\Delta\\vec{v}| = 2v$", "$|\\Delta\\vec{v}| = 0$", "$|\\Delta\\vec{v}| = \\frac{v}{\\Delta\\varphi}$", "$|\\Delta\\vec{v}| = v^{2}$", "$|\\Delta\\vec{v}| = v \\cdot r$"], hinweis: "Bei kleinem Winkel ist die Sehne ungefähr so lang wie der Bogen.", erklaerung: "Die Pfeilspitzen liegen auf einem Kreis mit dem Radius v. Bei kleinem Winkel ist die Strecke zwischen ihnen ungefähr v · Δφ." },
  { kontext: "Δt kleiner", frage: "Das Zeitintervall Δt wird kleiner. Was passiert mit dem Winkel zwischen v₁ und v₂ und mit dem Quotienten Δv durch Δt?", richtig: "Der Winkel und Δv werden kleiner, der Quotient Δv durch Δt bleibt gleich.", falsche: ["Der Quotient wird immer größer.", "Der Quotient wird immer kleiner und geht gegen 0.", "Der Winkel bleibt gleich, nur Δv wird kleiner.", "Der Quotient hängt nicht von Δt ab, aber der Winkel wächst.", "Der Winkel wird größer."], hinweis: "Winkel und Δt sind proportional: Δφ = ω · Δt.", erklaerung: "Δφ = ω · Δt und Δv ≈ v · Δφ. Also ist Δv durch Δt gleich v · ω, unabhängig von Δt." },
  { kontext: "senkrecht", frage: "Für sehr kleine Zeitintervalle steht Δv fast senkrecht auf der Geschwindigkeit. Warum?", richtig: "Das Dreieck aus v₁, v₂ und Δv ist gleichschenklig. Bei kleinem Winkel sind die beiden anderen Winkel fast 90°.", falsche: ["Weil Δv immer zur Bewegungsrichtung gehört.", "Weil der Körper dabei schneller wird.", "Weil das Dreieck rechtwinklig gezeichnet wird.", "Weil Δv und v immer gleich lang sind.", "Weil Δv vom Mittelpunkt wegzeigt."], hinweis: "Die Winkelsumme im Dreieck beträgt 180°.", erklaerung: "Bei einem kleinen Winkel an der Spitze sind die zwei gleichen Basiswinkel fast 90°. Deshalb steht Δv fast senkrecht auf v." },

  { kontext: "Δv", frage: "Ein Körper bewegt sich mit konstantem Tempo auf einem Kreis. Du zeichnest die Geschwindigkeit an zwei dicht beieinander liegenden Punkten und bildest Δv = v₂ − v₁. Wohin zeigt Δv?", richtig: "Ungefähr zum Mittelpunkt des Kreises.", falsche: ["Ungefähr in Bewegungsrichtung.", "Ungefähr vom Mittelpunkt weg.", "Ungefähr entgegen der Bewegungsrichtung.", "Ungefähr senkrecht zur Kreisebene."], hinweis: "Zeichne beide Pfeile an denselben Anfangspunkt und verbinde ihre Spitzen von v₁ nach v₂.", erklaerung: "Die beiden Pfeile haben gleiche Länge, aber verschiedene Richtung. Der Verbindungspfeil von der Spitze von v₁ zur Spitze von v₂ zeigt zum Kreismittelpunkt." },
  { kontext: "Länge Δv", frage: "Bei gleichem Tempo sind v₁ und v₂ gleich lang. Was gilt für die Länge von Δv = v₂ − v₁ bei kleinerem Winkelunterschied?", richtig: "Δv wird kürzer, je kleiner der Winkel zwischen v₁ und v₂ ist.", falsche: ["Δv ist immer 0, weil die Beträge gleich sind.", "Δv wird länger, je kleiner der Winkel ist.", "Δv ist unabhängig vom Winkel.", "Δv ist so lang wie v₁."], hinweis: "Bei sehr kleinem Winkel liegen die Spitzen fast aufeinander.", erklaerung: "Bei kleinem Winkel liegen die Spitzen der Pfeile nah beieinander. Der Unterschied Δv ist klein. Erst die Division durch die kleine Zeit Δt ergibt die Beschleunigung." },
  { kontext: "Dreieck", frage: "Bei einer Kreisbewegung mit dem Betrag v und der Winkelgeschwindigkeit ω wird Δv aus einem gleichschenkligen Dreieck bestimmt. Welcher Zusammenhang ergibt sich?", richtig: "$a = \\frac{\\Delta v}{\\Delta t} = \\omega \\cdot v = \\frac{v^{2}}{r}$", falsche: ["$a = \\frac{v}{r^{2}}$", "$a = v \\cdot r$", "$a = \\frac{r}{v^{2}}$", "$a = \\frac{v}{r}$"], hinweis: "Winkel mal Betrag der Geschwindigkeit ergibt die Länge von Δv.", erklaerung: "Aus Δv = v · Δφ und Δφ = ω · Δt folgt a = ω · v. Mit ω = v durch r ergibt sich a = v² durch r." },
  { kontext: "Zeichnung", frage: "Du zeichnest v₁ und v₂ an einem Kreis und verschiebst beide Pfeile an einen gemeinsamen Punkt. Was zeigt das Dreieck?", richtig: "Der Verbindungspfeil der Spitzen ist Δv. Er zeigt zum Mittelpunkt.", falsche: ["Der Verbindungspfeil der Spitzen ist die Summe v₁ + v₂.", "Der Verbindungspfeil ist die Bahn des Körpers.", "Der Verbindungspfeil ist die Kraft auf den Körper.", "Das Dreieck zeigt nur den Betrag der Geschwindigkeit."], hinweis: "Differenz heißt: Von der Spitze des Subtrahenden zur Spitze des Minuenden.", erklaerung: "Die Differenz zweier Vektoren zeigt von der Spitze des einen zur Spitze des anderen. Hier zeigt sie ins Innere des Kreises." },
];
const RICHTUNG_3: Frage[] = [
  { kontext: "Kraft", frage: "Ein Körper bewegt sich mit konstantem Tempo auf einem Kreis. Was folgt für die Kräfte auf ihn?", richtig: "Die Kräfte haben eine Resultierende, die zum Mittelpunkt zeigt, weil der Körper dorthin beschleunigt wird.", falsche: ["Es wirkt keine Kraft, weil das Tempo konstant ist.", "Es wirkt eine Kraft in Bewegungsrichtung.", "Es wirkt eine Kraft nach außen, die die Bewegung erhält.", "Alle Kräfte heben sich auf.", "Es wirkt eine Kraft entgegen der Bewegungsrichtung."], hinweis: "Beschleunigung braucht eine resultierende Kraft.", erklaerung: "Mit $F = m \\cdot a$ gehört zur Beschleunigung zum Mittelpunkt eine resultierende Kraft zum Mittelpunkt (Zentripetalkraft)." },
  { kontext: "Tangente", frage: "Die Beschleunigung eines kreisenden Körpers fällt plötzlich weg (zum Beispiel reißt das Seil). Wie bewegt er sich weiter?", richtig: "Geradlinig in Richtung der Tangente, mit dem Tempo, das er gerade hat.", falsche: ["Weiter auf dem Kreis.", "Radial nach außen.", "Radial nach innen.", "Er bleibt stehen.", "Auf einer Spirale nach außen."], hinweis: "Ohne Beschleunigung bleibt der Geschwindigkeitsvektor erhalten.", erklaerung: "Ohne Beschleunigung ändert sich der Vektor der Geschwindigkeit nicht. Der Körper fliegt geradeaus in Richtung der letzten Geschwindigkeit, also tangential." },
  { kontext: "gleichförmig", frage: "Bei einer gleichförmigen Kreisbewegung ist das Tempo konstant. Ist dann auch die Geschwindigkeit als Vektor konstant?", richtig: "Nein: Die Richtung ändert sich ständig, deshalb ändert sich der Vektor.", falsche: ["Ja: Konstantes Tempo heißt konstante Geschwindigkeit.", "Ja, aber nur bei einem großen Kreis.", "Nein: Der Betrag ändert sich ständig.", "Nein: Der Betrag wächst mit der Zeit.", "Das hängt von der Masse ab."], hinweis: "Ein Vektor hat Betrag und Richtung.", erklaerung: "Die Geschwindigkeit ist ein Vektor. Auch bei konstantem Betrag ist er nicht konstant, wenn sich die Richtung ändert." },

  { kontext: "konstanter Betrag", frage: "Ein Körper kreist mit konstantem Tempo. Warum hat er trotzdem eine Beschleunigung?", richtig: "Weil sich die Richtung seiner Geschwindigkeit ständig ändert. Beschleunigung bedeutet jede Änderung des Geschwindigkeitsvektors.", falsche: ["Weil sein Tempo doch leicht schwankt.", "Weil er sich auf einer gekrümmten Bahn immer schneller bewegt.", "Er hat keine Beschleunigung, weil das Tempo konstant ist.", "Weil die Gewichtskraft auf ihn wirkt."], hinweis: "Geschwindigkeit ist ein Vektor. Was kann sich außer dem Betrag ändern?", erklaerung: "Beschleunigung ist die Änderung der Geschwindigkeit als Vektor. Auch die Richtung zählt." },
  { kontext: "Schülerfrage", frage: "Mia sagt: „Beim Karussell ändert sich das Tempo nicht, also ist die Beschleunigung null.“ Was antwortest du?", richtig: "Das stimmt nicht: Die Richtung der Geschwindigkeit ändert sich, deshalb gibt es die Zentripetalbeschleunigung $\\frac{v^{2}}{r}$.", falsche: ["Das stimmt: Konstantes Tempo heißt immer, dass die Beschleunigung null ist.", "Das stimmt nicht: Das Tempo ändert sich beim Karussell doch.", "Das stimmt nicht: Die Beschleunigung zeigt in Bewegungsrichtung.", "Das stimmt, aber nur für große Karussells."], hinweis: "Wann ist die Beschleunigung null?", erklaerung: "Nur wenn sich der Geschwindigkeitsvektor weder im Betrag noch in der Richtung ändert, ist a = 0. Beim Kreis ändert sich die Richtung." },
  { kontext: "gerade Strecke", frage: "Wann hat ein Körper mit konstantem Tempo die Beschleunigung null?", richtig: "Wenn er sich zusätzlich auf einer geraden Linie bewegt.", falsche: ["Immer, wenn sein Tempo konstant ist.", "Nur auf einer Kreisbahn.", "Nur wenn er steht.", "Nie."], hinweis: "Wann bleibt der Geschwindigkeitsvektor gleich?", erklaerung: "Der Vektor bleibt nur gleich, wenn Betrag und Richtung konstant sind. Das ist bei einer geradlinigen Bewegung mit konstantem Tempo der Fall." },
  { kontext: "Zusammenhang", frage: "Wie hängt die Zentripetalbeschleunigung mit dem Betrag der Geschwindigkeit zusammen, wenn die Richtung sich ändert?", richtig: "Je schneller der Körper und je enger die Kurve, desto stärker dreht sich der Vektor pro Zeit, desto größer ist $a_Z$.", falsche: ["Je schneller der Körper, desto kleiner ist $a_Z$.", "Je weiter die Kurve, desto größer ist $a_Z$.", "$a_Z$ hängt nicht vom Tempo ab.", "$a_Z$ ist immer so groß wie $g$."], hinweis: "Denke an die Formel $a_Z = \\frac{v^{2}}{r}$.", erklaerung: "Aus $a_Z = \\frac{v^{2}}{r}$ folgt: größeres $v$ oder kleineres $r$ ergibt größeres $a_Z$." },
];
function zentripetalRichtung(level: Level, rng: Rng): Gen {
  return frage(level === 1 ? RICHTUNG_1 : level === 2 ? RICHTUNG_2 : RICHTUNG_3, rng);
}
export const kinZentripetalRichtung: BlockDef = block("kin-zentripetal-richtung", zentripetalRichtung);

// ---------------------------------------------------------------------------

const AZ_FALSCH: GgfraFalsch = [
  { gleichung: "a_Z = v : r", grund: "Die Geschwindigkeit muss im Quadrat stehen: a_Z = v² : r." },
  { gleichung: "a_Z = v² · r", grund: "Bei einem engeren Kreis ist die Beschleunigung größer. Der Radius steht im Nenner." },
  { gleichung: "a_Z = r : (v²)", grund: "Zähler und Nenner sind vertauscht." },
];
function zentripetalRechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, [
      { k: "Auto", t: (v: string, r: string) => `Ein Auto fährt mit ${v} durch eine Kurve mit dem Radius ${r}.`, v: [10, 15, 20, 25, 30], r: [25, 50, 75, 100, 150] },
      { k: "Fahrrad", t: (v: string, r: string) => `Ein Fahrrad fährt mit ${v} durch eine Kurve mit dem Radius ${r}.`, v: [4, 5, 6, 8, 10], r: [8, 10, 20, 25, 40] },
      { k: "Zug", t: (v: string, r: string) => `Ein Zug fährt mit ${v} durch einen Kurvenbogen mit dem Radius ${r}.`, v: [20, 30, 40, 50], r: [400, 600, 800, 1000, 1500] },
      { k: "Karussell", t: (v: string, r: string) => `Ein Kind sitzt auf einem Karussell und bewegt sich mit ${v} auf einem Kreis mit dem Radius ${r}.`, v: [2, 3, 4, 5], r: [2, 3, 4, 5] },
      { k: "Skater", t: (v: string, r: string) => `Eine Skaterin fährt mit ${v} in einer Halfpipe auf einem Kreisbogen mit dem Radius ${r}.`, v: [4, 5, 6, 8], r: [2, 3, 4, 5, 8] },
    ]);
    const v = pick(rng, x.v), r = pick(rng, x.r);
    return rechne({
      kontext: x.k, aufgabe: `${x.t(zg(v, "m/s"), zg(r, "m"))} Wie groß ist die Zentripetalbeschleunigung?`,
      gegeben: [G("v", "Geschwindigkeit", v, "m/s"), G("r", "Radius", r, "m")], gesucht: ["a_Z", "Zentripetalbeschleunigung", "m/s²", { units: ["m/s²", "m/s", "m", "N"] }],
      formel: F("a_Z = v² : r", "v^2/r", ["a_Z", "v", "r"], AZ_FALSCH), antwort: "Die Zentripetalbeschleunigung beträgt {wert}.",
    }, 1, rng);
  }
  if (level === 2) {
    const r = pick(rng, [0.5, 1, 2, 3, 5, 10, 20]), T = pick(rng, [1, 2, 3, 4, 5, 8, 10]);
    const x = pick(rng, [
      { k: "Schleuder", t: `Ein Wäschestück am Rand einer Trommel mit dem Radius ${zg(r, "m")} macht einen Umlauf in ${zg(T, "s")}.` },
      { k: "Karussell", t: `Ein Karussell mit dem Radius ${zg(r, "m")} braucht für einen Umlauf ${zg(T, "s")}.` },
      { k: "Kettenkarussell", t: `Ein Sitz eines Kettenkarussells kreist auf einem Kreis mit dem Radius ${zg(r, "m")}. Ein Umlauf dauert ${zg(T, "s")}.` },
      { k: "Zentrifuge", t: `Eine Zentrifuge dreht sich einmal in ${zg(T, "s")}. Eine Probe sitzt im Abstand ${zg(r, "m")} von der Achse.` },
    ]);
    return rechne({
      kontext: x.k, aufgabe: `${x.t} Wie groß ist die Zentripetalbeschleunigung?`,
      gegeben: [G("r", "Radius", r, "m"), G("T", "Umlaufdauer", T, "s")], gesucht: ["a_Z", "Zentripetalbeschleunigung", "m/s²", { units: ["m/s²", "m/s", "m", "s"] }],
      formel: F("a_Z = 4π² · r : (T²)", "4*π^2*r/T^2", ["a_Z", "r", "T"], [{ gleichung: "a_Z = 4π · r : T", grund: "Die Umlaufdauer muss im Quadrat stehen, und auch π geht quadratisch ein." }, { gleichung: "a_Z = 4π² · r · T²", grund: "Je länger ein Umlauf dauert, desto kleiner ist die Beschleunigung. T² steht im Nenner." }, "a_Z = 2π · r : (T²)"], undefined, "Setze v = 2π · r : T in a_Z = v² : r ein."),
      antwort: "Die Zentripetalbeschleunigung beträgt {wert}.",
    }, 2, rng);
  }
  const x = pick(rng, [
    { k: "Zentrifuge", t: (w: string, r: string) => `Eine Laborzentrifuge dreht sich mit der Winkelgeschwindigkeit ${w}. Ein Röhrchen sitzt im Abstand ${r} von der Achse.`, w: [100, 200, 300, 400], r: [0.05, 0.1, 0.12] },
    { k: "Looping", t: (w: string, r: string) => `Ein Sportflugzeug fliegt einen Looping mit dem Radius ${r} und der Winkelgeschwindigkeit ${w}.`, w: [0.3, 0.4, 0.5, 0.6], r: [100, 150, 200] },
    { k: "Kegelpendel", t: (w: string, r: string) => `Eine Kugel kreist an einem Faden auf einer waagerechten Kreisbahn mit dem Radius ${r} und der Winkelgeschwindigkeit ${w}.`, w: [4, 5, 6, 8], r: [0.2, 0.3, 0.5] },
    { k: "Wäscheschleuder", t: (w: string, r: string) => `Die Trommel einer Wäscheschleuder (Radius ${r}) dreht sich mit ${w}.`, w: [60, 80, 100, 120], r: [0.2, 0.25, 0.3] },
  ]);
  const om = pick(rng, x.w), r = pick(rng, x.r);
  const az = om * om * r;
  const gen = rechne({
    kontext: x.k, aufgabe: `${x.t(zg(om, "rad/s"), zg(r, "m"))} Wie groß ist die Zentripetalbeschleunigung?`,
    gegeben: [G("ω", "Winkelgeschwindigkeit", om, "rad/s"), G("r", "Radius", r, "m")], gesucht: ["a_Z", "Zentripetalbeschleunigung", "m/s²", { units: ["m/s²", "rad/s", "m", "s"], stellen: 3 }],
    formel: F("a_Z = ω² · r", "ω^2*r", ["a_Z", "ω", "r"], [{ gleichung: "a_Z = ω · r", grund: "Die Winkelgeschwindigkeit muss im Quadrat stehen. Mit ω · r allein erhältst du die Bahngeschwindigkeit v." }, { gleichung: "a_Z = ω² : r", grund: "Beim gleichen ω ist die Beschleunigung weiter außen größer. Der Radius steht im Zähler." }, "a_Z = ω : (r²)"], undefined, "Setze v = ω · r in a_Z = v² : r ein."),
    antwort: "Die Zentripetalbeschleunigung beträgt {wert}.",
  }, 3, rng);
  const vielfach = az / 9.81;
  const opt = (f: number) => `Etwa das ${dez(rund(f, 2))}-Fache von $g$.`;
  const kandidaten = [vielfach, vielfach / 10, vielfach * 10, vielfach / 100].map((f) => rund(f, 2));
  const richtig = opt(kandidaten[0]!);
  gen.steps.push(schritt("Vergleiche mit der Fallbeschleunigung $g = 9{,}81\\,\\mathsf{\\frac{m}{s^{2}}}$. Das Wievielfache von $g$ ist die Zentripetalbeschleunigung?", [wahl(rng, richtig, kandidaten.slice(1).map((f) => opt(f)))],
    "Teile die Zentripetalbeschleunigung durch g.", `$\\frac{${dez(rund(az, 4))}}{9{,}81} \\approx ${dez(kandidaten[0]!)}$`));
  return gen;
}
export const kinZentripetalRechnen: BlockDef = block("kin-zentripetal-rechnen", zentripetalRechnen, { 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

const ZENTRI_1: Zusammenhang[] = [
  { kontext: "v Auto", ursache: (k) => `Ein Auto fährt durch eine Kurve mit festem Radius. Seine Geschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3, 0.5], hinweis: "Die Geschwindigkeit geht im Quadrat ein: a_Z = v² : r.", erklaerung: (k, f) => `Aus $a_Z = \\frac{v^{2}}{r}$ folgt: Der Faktor ${k} bei $v$ wirkt in der zweiten Potenz auf $a_Z$ (Faktor ${f}).` },
  { kontext: "v Rad", ursache: (k) => `Eine Radfahrerin fährt auf einer Kreisbahn mit festem Radius. Ihre Geschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3, 4], hinweis: "Die Geschwindigkeit geht im Quadrat ein.", erklaerung: (k, f) => `Wegen $a_Z \\propto v^{2}$ wirkt der Faktor ${k} in der zweiten Potenz: ${f}.` },
  { kontext: "v Karussell", ursache: (k) => `Ein Karussell dreht sich schneller: Die Bahngeschwindigkeit eines Kindes wird ${k}. Der Radius bleibt gleich.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung des Kindes?", p: 2, ks: [2, 3, 4], hinweis: "Die Geschwindigkeit geht im Quadrat ein.", erklaerung: () => "$a_Z = \\frac{v^{2}}{r}$: Eine größere Geschwindigkeit wirkt quadratisch." },
  { kontext: "v Zug", ursache: (k) => `Ein Zug fährt durch einen Kurvenbogen. Seine Geschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3, 0.5], hinweis: "Die Geschwindigkeit geht im Quadrat ein.", erklaerung: () => "Aus $a_Z = \\frac{v^{2}}{r}$ folgt die quadratische Abhängigkeit von $v$." },
];
const ZENTRI_2: Zusammenhang[] = [
  { kontext: "r gleiches v", ursache: (k) => `Ein Körper kreist mit gleichbleibender Geschwindigkeit. Der Radius der Kreisbahn wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Bei gleichem v ist a_Z = v² : r.", erklaerung: () => "Der Radius steht im Nenner. Ein engerer Kreis führt zu größerer Beschleunigung." },
  { kontext: "r gleiches T", ursache: (k) => `Ein Körper kreist mit gleichbleibender Umlaufdauer. Der Radius der Kreisbahn wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Bei gleichem $T$ ist $a_Z = \\frac{4\\pi^{2} \\cdot r}{T^{2}}$.", erklaerung: () => "Bei gleicher Umlaufdauer ist $a_Z$ proportional zu $r$." },
  { kontext: "T", ursache: (k) => `Ein Körper kreist auf einer festen Kreisbahn. Die Umlaufdauer wird ${k === "halbiert" ? "halbiert" : k === "verdoppelt" ? "verdoppelt" : k === "verdreifacht" ? "verdreifacht" : "vervierfacht"}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: -2, ks: [2, 3, 0.5], hinweis: "Die Umlaufdauer geht im Quadrat im Nenner ein.", erklaerung: () => "Aus $a_Z = \\frac{4\\pi^{2} r}{T^{2}}$ folgt: $a_Z$ ist umgekehrt proportional zu $T^{2}$." },
  { kontext: "f", ursache: (k) => `Ein Körper kreist auf einer festen Kreisbahn. Die Frequenz wird ${k === "halbiert" ? "halbiert" : k === "verdoppelt" ? "verdoppelt" : k === "verdreifacht" ? "verdreifacht" : "vervierfacht"}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3, 0.5], hinweis: "Die Frequenz geht im Quadrat ein: a_Z = 4π² · r · f².", erklaerung: () => "Aus $a_Z = 4\\pi^{2} r f^{2}$ folgt: $a_Z$ ist proportional zu $f^{2}$." },
];
const ZENTRI_3: Zusammenhang[] = [
  { kontext: "r bei v", ursache: (k) => `Zwei Fahrer fahren mit der gleichen Geschwindigkeit durch Kurven. Der Radius der zweiten Kurve ist gegenüber der ersten ${k}.`, wirkung: "Wie verhält sich die Zentripetalbeschleunigung in der zweiten Kurve im Vergleich zur ersten?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Gleiches v: a_Z = v² : r.", erklaerung: () => "Bei gleichem $v$ gilt $a_Z \\propto \\frac{1}{r}$." },
  { kontext: "r bei ω", ursache: (k) => `Zwei Punkte liegen auf derselben rotierenden Scheibe. Der Abstand des zweiten Punktes von der Achse ist gegenüber dem des ersten ${k}.`, wirkung: "Wie verhält sich die Zentripetalbeschleunigung des zweiten Punktes im Vergleich zum ersten?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Beide Punkte haben dasselbe ω: a_Z = ω² · r.", erklaerung: () => "Bei gleichem $\\omega$ gilt $a_Z \\propto r$." },
  { kontext: "r bei T", ursache: (k) => `Eine Scheibe dreht sich mit gleicher Umlaufdauer. Ein Punkt rückt von der Achse nach außen: Sein Abstand von der Achse wird ${k}.`, wirkung: "Was passiert mit seiner Zentripetalbeschleunigung?", p: 1, ks: [2, 3, 4, 0.5], hinweis: "Bei festem $T$ ist $a_Z = \\frac{4\\pi^{2} \\cdot r}{T^{2}}$.", erklaerung: () => "Der Abstand geht linear ein: $a_Z \\propto r$." },
  { kontext: "ω", ursache: (k) => `Ein Körper kreist mit festem Radius. Seine Winkelgeschwindigkeit wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: 2, ks: [2, 3, 0.5], hinweis: "ω geht im Quadrat ein.", erklaerung: () => "$a_Z = \\omega^{2} \\cdot r$: Die Winkelgeschwindigkeit geht quadratisch ein." },
  { kontext: "r bei v 2", ursache: (k) => `Ein Satellit wechselt auf eine andere Kreisbahn, behält aber seine Geschwindigkeit. Der Radius der Bahn wird ${k}.`, wirkung: "Was passiert mit der Zentripetalbeschleunigung?", p: -1, ks: [2, 3, 4, 0.5], hinweis: "Gleiches v: a_Z = v² : r.", erklaerung: () => "Bei gleichem $v$ ist $a_Z$ umgekehrt proportional zu $r$." },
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
