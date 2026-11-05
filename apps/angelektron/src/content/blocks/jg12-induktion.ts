// Jahrgang 12, Kapitel 3 „Induktion“ (Block-IDs ind-*; Katalog docs/physik/plan/KATALOG-JG12-13.md). Alle Blöcke haben drei Stufen.
// Nicht gebaut sind keine Blöcke dieses Kapitels; einige Stufen nutzen Näherungen statt des eigentlichen Formats (siehe Bericht):
// ind-gesetz-differenziell Stufe 3 zeichnet U(t) zu Φ(t) (das Format diagramm-umwandeln kennt nur diese Richtung).
import type { BlockDef, Content, Rng } from "../types";
import { diagrammUmwandeln } from "../physik/diagrammUmwandeln";
import { messreihe } from "../physik/messreihe";
import { steigungFlaeche, type SteigungFlaecheSpec } from "../physik/steigungFlaeche";
import { skalaAblesen } from "../physik/skala";
import { intro, selectGap, step, tabelle, wahl, zahlGap, zuordnen } from "../physik/formatkit";
import {
  R, block, fragen, gg, herleitungStufen, pick, pickN, rechnen, rund, sg, shuffled, umrechnenSchritt,
  type Frage, type Gen, type Rel,
} from "./jg12-kit";
import { MU0, KT_MU0 } from "./jg12-magfeld";
import { simInduktion } from "./jg12-sim";

const de = (n: number) => String(n).replace(".", ",");
const grad = (w: number) => `$${w}^{\\circ}$`;

// ===========================================================================
// 3.1 Elektrische Spannung durch Magnetfelder

// ---- ind-fluss
const flussSatz = (rng: Rng) => {
  const v = pick(rng, [
    { n: "die Flussdichte $B$", g: "größer", r: "größer", f: "kleiner" }, { n: "die Flussdichte $B$", g: "kleiner", r: "kleiner", f: "größer" },
    { n: "die Fläche $A$ der Schleife", g: "größer", r: "größer", f: "kleiner" }, { n: "die Fläche $A$ der Schleife", g: "kleiner", r: "kleiner", f: "größer" },
    { n: "der Winkel $\\varphi$ zwischen Flächennormale und Feldrichtung (zwischen 0° und 90°)", g: "größer", r: "kleiner", f: "größer" },
    { n: "der Winkel $\\varphi$ zwischen Flächennormale und Feldrichtung (zwischen 0° und 90°)", g: "kleiner", r: "größer", f: "kleiner" },
  ]);
  return { parts: [`Je ${v.g} ${v.n}, desto `, selectGap(rng, v.r, [v.f]), " ist der magnetische Fluss durch die Schleife."], erkl: `Aus $\\Phi = B \\cdot A \\cdot \\cos(\\varphi)$ folgt: Ist ${v.n} ${v.g}, ist $\\Phi$ ${v.r}.` };
};
const flussL1: Gen = (rng) => {
  const s = [flussSatz(rng), flussSatz(rng), flussSatz(rng)];
  return { context: "je-desto", intro: intro(pick(rng, ["Eine ebene Leiterschleife befindet sich in einem homogenen Magnetfeld.", "Eine Spule liegt im homogenen Feld eines Magneten.", "Eine Drahtschleife wird in ein homogenes Magnetfeld gehalten."]) + " Der magnetische Fluss ist $\\Phi = B \\cdot A \\cdot \\cos(\\varphi)$."),
    steps: s.map((x) => step("Ergänze den Satz.", [{ t: "text", parts: x.parts as never }], "Schau in der Formel $\\Phi = B \\cdot A \\cdot \\cos(\\varphi)$, wie die Größe eingeht. Der Kosinus wird für wachsende Winkel kleiner.", x.erkl)) };
};
const flussL2: Gen = (rng) => {
  const B = pick(rng, [20, 40, 50, 80, 100, 200, 500]), A = pick(rng, [20, 50, 100, 200, 400]), w = pick(rng, [0, 0, 60, 90]);
  const cos = w === 0 ? 1 : w === 60 ? 0.5 : 0;
  const Phi = rund(B * 1e-3 * A * 1e-4 * cos * 1e6, 4); // µWb
  return { context: "Φ berechnen", intro: intro(`Eine Leiterschleife mit der Fläche ${sg(A, "cm²", "A")} liegt in einem homogenen Magnetfeld mit ${sg(B, "mT", "B")}. Die Flächennormale bildet mit den Feldlinien den Winkel ${grad(w)}. Es gilt $\\Phi = B \\cdot A \\cdot \\cos(\\varphi)$ und $\\cos(60^{\\circ}) = 0{,}5$.`),
    steps: [
      umrechnenSchritt([{ symbol: "B", wert: B, von: "mT", nach: "T" }, { symbol: "A", wert: A, von: "cm²", nach: "m²" }]),
      step("Berechne den magnetischen Fluss durch die Schleife.", [{ t: "groesse", draw: { gap: "groesse", answer: Phi, unit: "µWb", unitMode: "any", relTolerance: 0.02, label: "$\\Phi =$", units: ["µWb", "mWb", "Wb", "mT"] } }],
        w === 90 ? "Welchen Wert hat $\\cos(90^{\\circ})$?" : "Multipliziere Flussdichte, Fläche und den Kosinus des Winkels.", `$\\Phi = B \\cdot A \\cdot \\cos(\\varphi)$ ergibt ${sg(Phi, "µWb", "Φ")}.${w === 90 ? " Die Feldlinien verlaufen parallel zur Fläche, kein Feld tritt hindurch." : ""}`),
    ] };
};
const flussL3: Gen = (rng) => {
  const B = pick(rng, [50, 80, 100, 200, 500]), A = pick(rng, [50, 100, 200, 400]), w2 = pick(rng, [60, 90]);
  const P1 = rund(B * 1e-3 * A * 1e-4 * 1e6, 4), P2 = rund(B * 1e-3 * A * 1e-4 * (w2 === 60 ? 0.5 : 0) * 1e6, 4);
  const d = rund(P2 - P1, 4);
  return { context: "Drehung der Schleife", intro: intro(`Eine Leiterschleife (${sg(A, "cm²", "A")}) liegt im homogenen Feld mit ${sg(B, "mT", "B")}. Anfangs steht ihre Fläche senkrecht zu den Feldlinien ($\\varphi = 0^{\\circ}$). Dann wird sie auf $\\varphi = ${w2}^{\\circ}$ gedreht.`),
    steps: [
      step("Berechne den Fluss am Anfang und am Ende der Drehung.", [
        { t: "groesse", draw: { gap: "groesse", answer: P1, unit: "µWb", unitMode: "any", relTolerance: 0.02, label: "$\\Phi_{1} =$", units: ["µWb", "mWb", "Wb", "mT"] } },
        { t: "groesse", draw: { gap: "groesse", answer: P2, unit: "µWb", unitMode: "any", relTolerance: 0.02, label: "$\\Phi_{2} =$", units: ["µWb", "mWb", "Wb", "mT"] } },
      ], "Setze jeweils den Winkel in $\\Phi = B \\cdot A \\cdot \\cos(\\varphi)$ ein. Es gilt $\\cos(0^{\\circ}) = 1$, $\\cos(60^{\\circ}) = 0{,}5$ und $\\cos(90^{\\circ}) = 0$.", `${sg(P1, "µWb", "Φ_1")} und ${sg(P2, "µWb", "Φ_2")}.`),
      step("Wie groß ist die Flussänderung $\\Delta\\Phi = \\Phi_{2} - \\Phi_{1}$? Gib den Betrag an.", [{ t: "groesse", draw: { gap: "groesse", answer: Math.abs(d), unit: "µWb", unitMode: "any", relTolerance: 0.02, label: "$\\left|\\Delta\\Phi\\right| =$", units: ["µWb", "mWb", "Wb", "mT"] } }],
        "Ziehe den Anfangsfluss vom Endfluss ab und lass das Vorzeichen weg.", `$\\Delta\\Phi = ${de(P2)}\\,\\mathsf{\\mu Wb} - ${de(P1)}\\,\\mathsf{\\mu Wb}$, der Betrag ist ${sg(Math.abs(d), "µWb")}.`),
      step("Wie verändert sich der Fluss bei der Drehung?", [wahl(rng, "Er nimmt ab.", ["Er nimmt zu.", { text: "Er bleibt gleich, weil sich $B$ und $A$ nicht ändern.", grund: "Der Winkel ändert sich und damit der Kosinus: Weniger Feld tritt senkrecht durch die Fläche." }])],
        "Vergleiche $\\Phi_{2}$ mit $\\Phi_{1}$.", "Bei Drehung der Fläche aus der senkrechten Stellung nimmt der Fluss ab."),
    ] };
};

// ---- ind-qualitativ
const QUAL_1: Frage[] = [
  { f: "Ein Stabmagnet ruht in einer Spule. Tritt eine Induktionsspannung auf?", r: "Nein, der Fluss ändert sich nicht.", w: ["Ja, weil ein Magnet in der Spule steckt.", "Ja, weil die Spule im Feld liegt.", "Ja, aber nur eine sehr kleine."], h: "Induziert wird nur, wenn sich der Fluss ändert.", e: "Ohne Änderung des Flusses keine Spannung." },
  { f: "Ein Stabmagnet wird schnell in eine Spule geschoben. Tritt eine Induktionsspannung auf?", r: "Ja, weil sich der Fluss durch die Spule ändert.", w: ["Nein, weil der Magnet nicht berührt.", "Nein, weil die Spule nicht an eine Quelle angeschlossen ist.", "Nur, wenn der Magnet stillsteht."], h: "Was geschieht mit dem Magnetfeld in der Spule?", e: "Beim Einschieben nimmt das Feld in der Spule zu, der Fluss ändert sich." },
  { f: "Eine Leiterschleife wird aus einem homogenen Magnetfeld herausgezogen. Tritt während des Herausziehens eine Spannung auf?", r: "Ja, denn die Fläche im Feld und damit der Fluss nehmen ab.", w: ["Nein, weil das Feld homogen ist.", "Nein, weil die Schleife nicht in der Mitte des Feldes liegt.", "Nur, wenn sie ganz im Feld ruht."], h: "Wie ändert sich die Fläche im Feld?", e: "Beim Herausziehen sinkt $A$ im Feld, also sinkt $\\Phi$." },
  { f: "Eine Leiterschleife ruht in einem homogenen Magnetfeld. Tritt eine Spannung auf?", r: "Nein, der Fluss ist konstant.", w: ["Ja, weil sie im Feld liegt.", "Ja, aber nur beim Einschalten des Messgeräts.", "Ja, weil das Feld stark ist."], h: "Was ändert sich über die Zeit?", e: "Konstanter Fluss, keine Spannung." },
  { f: "Eine Leiterschleife dreht sich in einem homogenen Feld. Tritt eine Spannung auf?", r: "Ja, weil sich der Winkel und damit der Fluss ständig ändern.", w: ["Nein, weil die Fläche gleich bleibt.", "Nein, weil das Feld homogen ist.", "Nur bei einer Drehung um 180 Grad."], h: "Der Fluss hängt von $\\cos(\\varphi)$ ab.", e: "Mit dem Winkel ändert sich der Fluss." },
  { f: "Der Strom in einer Feldspule wird verändert. Eine zweite Spule steht in der ersten. Tritt in der zweiten Spule eine Spannung auf?", r: "Ja, weil sich das Feld der ersten Spule und damit der Fluss durch die zweite ändern.", w: ["Nein, weil die Spulen sich nicht berühren.", "Nein, weil die zweite Spule keinen Strom führt.", "Nur, wenn die erste Spule einen Eisenkern hat."], h: "Ein veränderlicher Strom erzeugt ein veränderliches Feld.", e: "Veränderliches Feld, veränderlicher Fluss, Induktionsspannung." },
  { f: "Ein Magnet wird gleichmäßig durch eine Spule geführt und befindet sich genau in der Mitte der Spule. Ist in diesem Moment die Spannung größer als beim Einschieben?", r: "Nein, in der Mitte ändert sich der Fluss kaum.", w: ["Ja, weil das Feld dort am stärksten ist.", "Ja, weil der Magnet am schnellsten ist.", "Sie ist dort immer gleich groß."], h: "Wichtig ist die Änderung des Flusses, nicht sein Wert.", e: "Im Maximum ändert sich der Fluss nicht mehr, die Spannung ist klein." },
];
const QUAL_2: Frage[] = [
  { f: "Wie ändert sich die Induktionsspannung, wenn du den Magneten schneller in die Spule schiebst?", r: "Sie wird größer, weil sich der Fluss schneller ändert.", w: ["Sie wird kleiner.", "Sie bleibt gleich.", "Sie wechselt das Vorzeichen."], h: "Die Spannung hängt von der Änderungsrate des Flusses ab.", e: "Größere Flussänderung in kürzerer Zeit, größere Spannung." },
  { f: "Wie ändert sich die Induktionsspannung, wenn die Spule doppelt so viele Windungen hat?", r: "Sie wird doppelt so groß, denn jede Windung liefert ihren Beitrag.", w: ["Sie halbiert sich.", "Sie bleibt gleich.", "Sie vervierfacht sich."], h: "Die Windungen sind hintereinander geschaltet.", e: "$U_{\\mathrm{ind}} \\sim N$." },
  { f: "Wie ändert sich die Induktionsspannung, wenn du einen stärkeren Magneten verwendest?", r: "Sie wird größer, weil der Fluss stärker ändert.", w: ["Sie wird kleiner.", "Sie bleibt gleich.", "Sie wird negativ."], h: "Ein stärkerer Magnet hat ein größeres $B$.", e: "Mit größerem $B$ ist die Flussänderung größer." },
  { f: "Wie ändert sich die Induktionsspannung, wenn die Spule eine größere Querschnittsfläche hat?", r: "Sie wird größer, weil mehr Feld hindurchtritt.", w: ["Sie wird kleiner.", "Sie bleibt gleich.", "Sie ist immer null."], h: "Der Fluss ist $B \\cdot A$.", e: "Größere Fläche, größerer Fluss, größere Flussänderung." },
  { f: "Wovon hängt die Induktionsspannung nicht ab?", r: "Von der Farbe des Magneten.", w: ["Von der Windungszahl der Spule.", "Von der Geschwindigkeit der Bewegung.", "Von der Stärke des Magneten."], h: "Betrachte die Größen, die in den Fluss und seine Änderung eingehen.", e: "Die Farbe spielt keine Rolle." },
  { f: "Du bewegst den Magneten nur halb so schnell. Was geschieht mit der Dauer und der Höhe der Spannung?", r: "Die Spannung wird halb so groß und dauert doppelt so lange.", w: ["Die Spannung wird doppelt so groß und dauert halb so lange.", "Beides bleibt gleich.", "Die Spannung wird halb so groß, dauert aber gleich lange."], h: "Die gesamte Flussänderung bleibt gleich, sie verteilt sich auf eine längere Zeit.", e: "Gleiche Flussänderung, doppelte Zeit, halbe Spannung." },
];
const QUAL_3: Frage[] = [
  { f: "Welche Begründung für die Spannung beim Einschieben eines Magneten in eine Spule ist richtig?", r: "Das Magnetfeld in der Spule und damit der Fluss durch die Windungen nehmen zu: Eine Flussänderung induziert die Spannung.", w: ["Der Magnet gibt Ladungen an die Spule ab.", "Die Spule ist ein Leiter und deshalb unter Spannung.", "Der Magnet erwärmt die Spule."], h: "Nenne die Größe, die sich ändert.", e: "Allgemeiner Grund jeder Induktion ist die Änderung des magnetischen Flusses." },
  { f: "Ein Leiterstück bewegt sich senkrecht zu einem Magnetfeld. Warum entsteht zwischen seinen Enden eine Spannung?", r: "Auf die Ladungsträger im Leiter wirkt die Lorentzkraft und verschiebt sie zu einem Ende.", w: ["Das Feld erzeugt Ladungsträger im Leiter.", "Das Leiterstück wird vom Feld aufgeladen.", "Das Feld wird in elektrische Spannung umgewandelt, ohne dass sich Ladungen bewegen."], h: "Die Ladungsträger im Leiter bewegen sich im Magnetfeld mit.", e: "Die Lorentzkraft trennt Ladungen. Das erklärt die Spannung durch Bewegungsinduktion." },
  { f: "Warum verursacht auch ein ruhender Leiter in einem zeitlich veränderlichen Magnetfeld eine Spannung?", r: "Auch hier ändert sich der magnetische Fluss durch die Fläche, die der Leiter umschließt.", w: ["Weil der Leiter im Feld ruht.", "Weil das Feld die Leitfähigkeit erhöht.", "Weil das Feld elektrische Ladung erzeugt."], h: "Entscheidend ist, was sich mit der Zeit ändert.", e: "Der Fluss $\\Phi = B \\cdot A$ ändert sich, weil sich $B$ ändert." },
  { f: "Wie lässt sich die Induktion durch Drehen einer Schleife im Feld begründen?", r: "Der Winkel zwischen Flächennormale und Feld ändert sich, damit ändert sich $\\cos(\\varphi)$ und der Fluss.", w: ["Beim Drehen ändert sich $B$.", "Beim Drehen ändert sich $A$.", "Beim Drehen wird Ladung erzeugt."], h: "Der Fluss ist $B \\cdot A \\cdot \\cos(\\varphi)$.", e: "Nur $\\varphi$ ändert sich, und damit der Fluss." },
  { f: "Warum induziert ein Magnet, der ruhig neben der Spule liegt, keine Spannung?", r: "Der Fluss durch die Spule ist konstant.", w: ["Weil der Magnet zu schwach ist.", "Weil die Spule nicht mit dem Magneten verbunden ist.", "Weil das Feld zu langsam wirkt."], h: "Induktion braucht eine Änderung.", e: "Konstanter Fluss, keine Induktionsspannung." },
  { f: "Welche Aussage zum Zusammenhang zwischen Fluss und Spannung stimmt?", r: "Die Spannung hängt von der Änderung des Flusses ab, nicht vom Fluss selbst.", w: ["Je größer der Fluss, desto größer die Spannung.", "Die Spannung ist 0, wenn der Fluss 0 ist.", "Die Spannung ist gleich dem Fluss."], h: "Auch bei großem Fluss kann die Spannung null sein.", e: "Die Spannung folgt aus $\\frac{\\Delta\\Phi}{\\Delta t}$." },
];

// ---- ind-gesetz-linear
const UIND1: Rel = { gl: "U_ind = ΔΦ : Δt", links: "U_ind", rechts: "ΔΦ/Δt", sym: ["U_ind", "ΔΦ", "Δt"], loes: { ΔΦ: "U_ind*Δt", Δt: "ΔΦ/U_ind" },
  falsch: [{ gleichung: "U_ind = ΔΦ · Δt", grund: "Die Spannung hängt von der Änderungsrate des Flusses ab: Fluss durch Zeit, nicht Fluss mal Zeit." }, { gleichung: "U_ind = Δt : ΔΦ", grund: "Zähler und Nenner sind vertauscht: Die Flussänderung steht oben." }, "ΔΦ = U_ind : Δt"] };
const linL1: Gen = (rng) => {
  const dPhi = pick(rng, [2, 4, 5, 6, 8, 10, 12, 20]), dt = pick(rng, [1, 2, 4, 5, 10, 20]);
  return gg(rng, { rel: UIND1, ziel: "U_ind", vals: { ΔΦ: [dPhi, "mWb"], Δt: [dt, "ms"] }, stufe: 1, einheit: "V", units: ["V", "mV", "kV", "mWb"], context: "U aus ΔΦ und Δt", namen: { U_ind: "Betrag der Induktionsspannung", ΔΦ: "Flussänderung", Δt: "Zeitspanne" },
    aufgabe: `Der magnetische Fluss durch eine Leiterschleife nimmt gleichmäßig um ${sg(dPhi, "mWb", "ΔΦ")} in ${sg(dt, "ms", "Δt")} zu. Wie groß ist der Betrag der induzierten Spannung?`, antwort: "Die Induktionsspannung hat den Betrag {wert}." });
};
const linL2: Gen = (rng) => {
  const N = pick(rng, [10, 50, 100, 200, 300, 500, 1000]), A = pick(rng, [20, 50, 100, 200, 400]), dt = pick(rng, [0.1, 0.2, 0.5, 1, 2, 5]);
  const dB = pick(rng, [20, 40, 50, 100, 200, 500]);
  const dPhi = rund(dB * 1e-3 * A * 1e-4 * 1e6, 4); // µWb
  return rechnen(rng, { stufe: 2, rel: R.UIND, ziel: "U_ind", context: "ΔB, Windungszahl", vals: { N: [N, "1"], ΔΦ: [dPhi, "µWb"], Δt: [dt, "s"] }, einheit: "mV", units: ["mV", "V", "µV", "µWb"],
    aufgabe: `Eine Spule mit ${N} Windungen und der Querschnittsfläche ${sg(A, "cm²", "A")} liegt senkrecht in einem Magnetfeld, dessen Flussdichte in ${sg(dt, "s", "Δt")} gleichmäßig um ${sg(dB, "mT", "ΔB")} zunimmt. Wie groß ist der Betrag der Induktionsspannung?`,
    vor: [step("Berechne die Flussänderung durch eine Windung: $\\Delta\\Phi = \\Delta B \\cdot A$.", [{ t: "groesse", draw: { gap: "groesse", answer: dPhi, unit: "µWb", unitMode: "any", relTolerance: 0.02, label: "$\\Delta\\Phi =$", units: ["µWb", "mWb", "Wb", "mT"] } }],
      "Rechne $\\Delta B$ in Tesla und $A$ in Quadratmetern.", `$\\Delta\\Phi = ${de(dB)}\\,\\mathsf{mT} \\cdot ${de(A)}\\,\\mathsf{cm^{2}}$ ergibt ${sg(dPhi, "µWb", "ΔΦ")}.`)],
    hint: "Setze $N$, $\\Delta\\Phi$ und $\\Delta t$ in $U = N \\cdot \\frac{\\Delta\\Phi}{\\Delta t}$ ein. Rechne in Grundeinheiten.", relTol: 0.03 });
};
const linL3: Gen = (rng) => {
  const N = pick(rng, [100, 200, 300, 400, 500, 600, 1000]), c = pick(rng, [5, 8, 10, 12, 15, 20]); // U/(dB/dt) in cm² * N -> A in cm²
  const A = c; // cm²
  const faktoren = pick(rng, [[1, 2, 3, 4, 5], [2, 4, 6, 8, 10], [1, 2, 4, 5, 8]]);
  const dBdt = faktoren.map((f) => f * pick(rng, [0.02, 0.05, 0.1]) / 1);
  const rows = dBdt.map((x) => [rund(x, 3), rund(N * A * 1e-4 * x * 1000, 4)] as [number, number]); // dB/dt in T/s, U in mV
  return { context: "Messreihe prüfen", intro: intro(`Eine Spule mit ${N} Windungen steht senkrecht in einem Magnetfeld, dessen Flussdichte sich gleichmäßig ändert. Du misst die Induktionsspannung bei verschiedenen Änderungsraten $\\frac{\\Delta B}{\\Delta t}$.`),
    steps: [
      step("Berechne den Quotienten $\\frac{U_{\\mathrm{ind}}}{\\Delta B / \\Delta t}$ für jede Messung. Gib ihn in $\\mathsf{mV \\cdot \\frac{s}{T}}$ an.", [tabelle(["$\\frac{\\Delta B}{\\Delta t}$ in T pro s", "$U_{\\mathrm{ind}}$ in mV", "Quotient"], rows.map(([x, u]) => [[de(x)], [de(u)], [zahlGap(rund(u / x, 4), { decimal: true, relTolerance: 0.03 })]]))],
        "Teile die Spannung durch die Änderungsrate.", rows.map(([x, u]) => `${de(u)} : ${de(x)} = ${de(rund(u / x, 4))}`).join("; ") + "."),
      step("Was folgt aus den Quotienten?", [wahl(rng, "Sie sind (fast) gleich: $U_{\\mathrm{ind}}$ ist proportional zu $\\frac{\\Delta B}{\\Delta t}$.", [{ text: "Sie wachsen mit $\\frac{\\Delta B}{\\Delta t}$: Die Spannung wächst schneller als die Änderungsrate.", grund: "Die Quotienten sind innerhalb der Messgenauigkeit gleich." }, { text: "Sie sinken mit $\\frac{\\Delta B}{\\Delta t}$: Die Spannung wächst langsamer.", grund: "Die Quotienten sind innerhalb der Messgenauigkeit gleich." }, "Es besteht kein Zusammenhang."])],
        "Sind die Quotienten ungefähr gleich?", "Konstanter Quotient bedeutet Proportionalität, wie nach dem Induktionsgesetz $U = N \\cdot A \\cdot \\frac{\\Delta B}{\\Delta t}$ erwartet."),
      step(`Der Quotient ist gleich $N \\cdot A$. Wie groß ist die Querschnittsfläche der Spule?`, [{ t: "groesse", draw: { gap: "groesse", answer: A, unit: "cm²", unitMode: "any", relTolerance: 0.05, label: "$A =$", units: ["cm²", "m²", "mm²", "T"] } }],
        `Teile den Quotienten durch die Windungszahl ${N}. Beachte: 1 mV je T pro s sind ${sg(1, "mm²")} ... rechne in Quadratmetern.`.replace(" ... rechne in Quadratmetern", ", rechne in Quadratmetern"), `$A = \\frac{\\text{Quotient}}{N}$ ergibt ${sg(A, "cm²", "A")}.`),
    ] };
};

// ---- ind-gesetz-differenziell (eA)
const diffL1: Gen = (rng) => { const a = diagrammUmwandeln({ stufe: 1, paar: "phi-u" }, rng); return { intro: a.intro, steps: a.steps, context: "Φ(t) zu U(t)" }; };
const diffL2: Gen = (rng) => {
  const N = pick(rng, [50, 100, 200, 500]), P = pick(rng, [2, 4, 5, 10]), f = pick(rng, [10, 25, 50, 100]);
  const w = 2 * Math.PI * f;
  const U0 = rund(N * P * 1e-3 * w, 4);
  return { context: "sinusförmiger Fluss", intro: intro(`Der magnetische Fluss durch jede Windung einer Spule mit ${N} Windungen ist $\\Phi(t) = \\Phi_{0} \\cdot \\sin(\\omega \\cdot t)$ mit ${sg(P, "mWb", "Φ_0")} und der Frequenz ${sg(f, "Hz", "f")}.`),
    steps: [
      step("Welche Gleichung beschreibt die Induktionsspannung $U(t) = -N \\cdot \\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$?", [wahl(rng, "$U(t) = -N \\cdot \\Phi_{0} \\cdot \\omega \\cdot \\cos(\\omega \\cdot t)$", ["$U(t) = N \\cdot \\Phi_{0} \\cdot \\sin(\\omega \\cdot t)$", { text: "$U(t) = -N \\cdot \\Phi_{0} \\cdot \\cos(\\omega \\cdot t)$", grund: "Beim Ableiten kommt der Faktor $\\omega$ aus der Kettenregel dazu." }, "$U(t) = N \\cdot \\Phi_{0} \\cdot \\omega \\cdot \\sin(\\omega \\cdot t)$"])],
        "Die Ableitung von $\\sin(\\omega \\cdot t)$ ist $\\omega \\cdot \\cos(\\omega \\cdot t)$.", "Die Spannung ist die negative Änderungsrate des Flusses, multipliziert mit der Windungszahl."),
      step("Berechne den Scheitelwert $U_{0} = N \\cdot \\Phi_{0} \\cdot \\omega$ der Spannung. Es gilt $\\omega = 2 \\cdot \\pi \\cdot f$.", [{ t: "groesse", draw: { gap: "groesse", answer: U0, unit: "V", unitMode: "any", relTolerance: 0.03, label: "$U_{0} =$", units: ["V", "mV", "kV", "mWb"] } }],
        "Berechne zuerst $\\omega$ in $\\mathsf{\\frac{1}{s}}$ und rechne $\\Phi_{0}$ in Weber.", `$U_{0} = ${N} \\cdot ${de(P)}\\,\\mathsf{mWb} \\cdot ${de(rund(w, 4))}\\,\\mathsf{\\frac{1}{s}}$ ergibt ${sg(U0, "V", "U_0")}.`),
    ] };
};
const diffL3: Gen = (rng) => { const a = diagrammUmwandeln({ stufe: 3, paar: "phi-u" }, rng); return { intro: a.intro, steps: a.steps, context: "U(t) zeichnen" }; };

// ---- ind-diagramm-pruefen
const pruefL1: Gen = (rng) => {
  const stufe = pick(rng, [1, 2] as const);
  const a = pick(rng, [{ xe: "ms", ye: "mV", qe: "µWb", xs: [1, 2, 5], ys: [1, 2, 5] }, { xe: "s", ye: "mV", qe: "mWb", xs: [1, 2], ys: [1, 2, 5] }, { xe: "ms", ye: "V", qe: "mWb", xs: [1, 2, 5], ys: [0.5, 1] }]);
  const spec: SteigungFlaecheSpec = {
    aufgabe: `Der Magnet wird durch eine Spule geführt, ein Messgerät zeichnet die Induktionsspannung auf. ${stufe === 1 ? "Die Spannung ist während der Messung konstant." : "Die Spannung steigt zunächst an und bleibt dann konstant."}`,
    stufe, art: "flaeche", x: { symbol: "t", name: "Zeit", einheit: a.xe, schritt: pick(rng, a.xs) }, y: { symbol: "U", name: "Induktionsspannung", einheit: a.ye, schritt: pick(rng, a.ys) },
    ergebnis: { symbol: "ΔΦ", name: "Flussänderung", einheit: a.qe, units: [a.qe, "Wb", a.ye, a.xe].filter((u, i, l) => l.indexOf(u) === i) },
    deutung: { richtig: "Die Fläche unter der U-t-Kurve ist die Flussänderung (für eine Windung).", falsch: ["Die Fläche ist die Stromstärke.", "Die Fläche ist die Windungszahl.", "Die Fläche ist die Flussdichte."] },
  };
  const r = steigungFlaeche(spec, rng);
  return { intro: r.intro, steps: r.steps, context: "U(t) Fläche" };
};
const pruefL2: Gen = (rng) => {
  const dPhi = pick(rng, [40, 60, 80, 120, 160]); // µWb
  const [t1, t2] = pick(rng, [[40, 20], [20, 10], [80, 40], [60, 30], [40, 10]]);
  const U1 = rund(dPhi / t1 * 1000, 4), U2 = rund(dPhi / t2 * 1000, 4); // mV; µWb/ms = mV
  return { context: "Proportionalität U ~ 1 : Δt", intro: intro("Ein Magnet wird zweimal durch dieselbe Spule bewegt, einmal langsamer und einmal schneller. Das Messgerät zeigt während der Bewegung jeweils eine konstante Spannung."),
    steps: [
      step("Berechne für beide Messungen die Fläche unter der Kurve, also die Flussänderung $\\Delta\\Phi = U \\cdot \\Delta t$.", [
        { t: "groesse", draw: { gap: "groesse", answer: dPhi, unit: "µWb", unitMode: "any", relTolerance: 0.02, label: `$\\Delta\\Phi_{1}$ bei ${sg(U1, "mV")} und ${sg(t1, "ms")} $=$`, units: ["µWb", "mWb", "Wb", "mV"] } },
        { t: "groesse", draw: { gap: "groesse", answer: dPhi, unit: "µWb", unitMode: "any", relTolerance: 0.02, label: `$\\Delta\\Phi_{2}$ bei ${sg(U2, "mV")} und ${sg(t2, "ms")} $=$`, units: ["µWb", "mWb", "Wb", "mV"] } },
      ], "Multipliziere jeweils Spannung und Dauer. Rechne Millivolt mal Millisekunden zu Mikroweber.", `Beide Male ${sg(dPhi, "µWb", "ΔΦ")}.`),
      step("Was zeigt der Vergleich?", [wahl(rng, "Die Flussänderung ist in beiden Fällen gleich. Bei kürzerer Dauer ist die Spannung entsprechend größer, $U \\sim \\frac{1}{\\Delta t}$.", [{ text: "Die Flussänderung ist bei der schnelleren Bewegung größer.", grund: "Beide Male ändert sich der Fluss um denselben Betrag, nur in unterschiedlicher Zeit." }, "Die Spannung ist von der Dauer unabhängig.", { text: "Die Spannung ist bei der schnelleren Bewegung kleiner.", grund: "Schneller heißt: derselbe Flussunterschied in kürzerer Zeit, also größere Spannung." }])],
        "Vergleiche die beiden Flächen unter den Kurven.", "Gleicher Fluss, kürzere Zeit, höhere Spannung."),
    ] };
};
const PRUEF_3: Frage[] = [
  { f: "Du berechnest die Fläche unter der Spannungskurve und erwartest $\\Delta\\Phi = B \\cdot A$. Die Fläche ist etwas kleiner. Welche Erklärung ist am plausibelsten?", r: "Das Magnetfeld ist nicht überall im Bereich der Spule homogen oder die Spule liegt nicht vollständig im Feld.", w: ["Das Induktionsgesetz gilt nur ungefähr.", "Die Spannung wurde zu groß gemessen.", "Der Magnet hat Ladung abgegeben."], h: "Überlege, ob die Annahmen der Formel erfüllt sind.", e: "Die Formel $\\Delta\\Phi = B \\cdot A$ setzt ein homogenes Feld über die ganze Fläche voraus." },
  { f: "Die Spannungskurve beginnt nicht bei 0, sondern bei einem kleinen konstanten Wert, auch wenn nichts bewegt wird. Was ist die Ursache?", r: "Das Messgerät hat einen Nullpunktfehler (Offset). Er muss von den Messwerten abgezogen werden.", w: ["Das Induktionsgesetz verlangt eine Grundspannung.", "Das Magnetfeld der Erde erzeugt dauerhaft eine Spannung.", "Der Magnet strahlt Energie ab."], h: "Ohne Bewegung gibt es keinen Fluss, der sich ändert.", e: "Ein systematischer Nullpunktfehler verschiebt alle Werte um den gleichen Betrag." },
  { f: "Die gemessenen Punkte im U-t-Diagramm streuen um eine Kurve. Was folgt daraus?", r: "Die zufälligen Messabweichungen sind normal. Man legt eine glatte Kurve durch die Punkte und nutzt sie für die Auswertung.", w: ["Das Induktionsgesetz ist widerlegt.", "Die Spule ist kaputt.", "Man muss den Versuch abbrechen."], h: "Jede Messung hat Unsicherheiten.", e: "Zufällige Abweichungen werden durch Ausgleichen berücksichtigt." },
  { f: "Bei einer schnelleren Messung ist die Spitzenspannung größer, die Fläche unter der Kurve aber nur um 5 % verschieden. Wie ist das einzuordnen?", r: "Das ist im Rahmen der Messunsicherheit: Die Flussänderung ist in beiden Fällen gleich.", w: ["Das Induktionsgesetz gilt dann nicht.", "Der Fluss hat sich verdoppelt.", "Die schnelle Messung ist falsch."], h: "Wie groß ist der Unterschied im Vergleich zur üblichen Genauigkeit?", e: "Abweichungen von wenigen Prozent liegen im typischen Unsicherheitsbereich." },
  { f: "Das t-Φ-Diagramm ist aus der U-t-Kurve berechnet worden. Warum steigt der Fluss auch nach dem Ende der Messung leicht weiter?", r: "Die Summierung der Messwerte sammelt kleine Offsetfehler auf: Das Integral driftet.", w: ["Der Magnet erzeugt weiter Feld.", "Das Induktionsgesetz verlangt weiteres Ansteigen.", "Die Spule speichert den Fluss."], h: "Kleine Fehler addieren sich beim Aufsummieren.", e: "Ein Offset in $U$ gibt beim Integrieren eine lineare Drift." },
];

// ===========================================================================
// 3.2 Die Lenz’sche Regel

const LENZ_1: Frage[] = [
  { f: "Welche Aussage beschreibt die Lenz’sche Regel?", r: "Der Induktionsstrom ist so gerichtet, dass sein Magnetfeld der Ursache der Induktion entgegenwirkt.", w: ["Der Induktionsstrom verstärkt immer die Ursache der Induktion.", "Der Induktionsstrom fließt immer im Uhrzeigersinn.", "Der Induktionsstrom hat nie eine Richtung."], h: "Die Natur „wehrt“ sich gegen die Änderung.", e: "Lenz: Die Wirkung der Induktion schwächt ihre Ursache ab." },
  { f: "Der magnetische Fluss durch eine Schleife nimmt zu. Wie ist das Magnetfeld des Induktionsstroms gerichtet?", r: "Entgegengesetzt zum äußeren Feld.", w: ["In derselben Richtung wie das äußere Feld.", "Senkrecht zum äußeren Feld.", "Es hat kein Feld."], h: "Der Zuwachs soll abgeschwächt werden.", e: "Bei zunehmendem Fluss wirkt das Induktionsfeld dem äußeren Feld entgegen." },
  { f: "Der magnetische Fluss durch eine Schleife nimmt ab. Wie ist das Magnetfeld des Induktionsstroms gerichtet?", r: "In derselben Richtung wie das äußere Feld.", w: ["Entgegengesetzt zum äußeren Feld.", "Senkrecht zum äußeren Feld.", "Es hat kein Feld."], h: "Die Abnahme soll ausgeglichen werden.", e: "Bei abnehmendem Fluss stützt das Induktionsfeld das äußere Feld." },
  { f: "Ein Draht wird in einem Magnetfeld bewegt. Der Induktionsstrom im Draht ...", r: "erfährt selbst eine Kraft, die die Bewegung bremst.", w: ["beschleunigt die Bewegung.", "erfährt keine Kraft.", "ändert die Bewegung nicht."], h: "Stromdurchflossene Leiter im Feld erfahren Kräfte.", e: "Die Kraft auf den Induktionsstrom wirkt der Bewegung entgegen (Lenz)." },
  { f: "Wenn die Lenz’sche Regel nicht gelten würde und die Wirkung die Ursache verstärkte, was würde passieren?", r: "Der Vorgang würde sich selbst verstärken und Energie aus dem Nichts erzeugen.", w: ["Nichts besonderes.", "Die Spannung wäre kleiner.", "Der Strom flösse nur noch halb so stark."], h: "Denke an den Energieerhaltungssatz.", e: "Das widerspräche der Energieerhaltung. Lenz sichert, dass Energie aufgewendet werden muss." },
  { f: "Wie lautet die Richtung des Induktionsstroms, wenn der Fluss durch die Schleife gleich bleibt?", r: "Es gibt keinen Induktionsstrom.", w: ["Im Uhrzeigersinn.", "Gegen den Uhrzeigersinn.", "Er pendelt hin und her."], h: "Induktion braucht eine Flussänderung.", e: "Ohne Flussänderung gibt es keine Spannung und keinen Strom." },
];
const LENZ_2: Frage[] = [
  { f: "Ein Nordpol wird einer Spule genähert. Welchen Pol bildet die Spule an der Stirnseite zum Magneten?", r: "Einen Nordpol, der den Magneten abstößt.", w: ["Einen Südpol, der den Magneten anzieht.", "Einen Südpol, der den Magneten abstößt.", "Gar keinen Pol."], h: "Der Fluss nimmt zu, die Spule wehrt sich dagegen.", e: "Die Spule erzeugt ein Feld gegen das zunehmende Feld und stößt den Nordpol ab." },
  { f: "Ein Nordpol wird von einer Spule entfernt. Welchen Pol bildet die Spule an der Stirnseite zum Magneten?", r: "Einen Südpol, der den Magneten festhält.", w: ["Einen Nordpol, der den Magneten abstößt.", "Einen Nordpol, der den Magneten anzieht.", "Gar keinen Pol."], h: "Der Fluss nimmt ab, die Spule wirkt der Abnahme entgegen.", e: "Die Spule zieht den entfernten Magneten zurück." },
  { f: "Ein Südpol wird einer Spule genähert. Was bewirkt der Induktionsstrom?", r: "Er erzeugt an der Spulenstirnseite einen Südpol, der den Magneten abstößt.", w: ["Er erzeugt dort einen Nordpol, der den Magneten anzieht.", "Er erzeugt dort einen Nordpol, der den Magneten abstößt.", "Er erzeugt keine Wirkung."], h: "Gleichnamige Pole stoßen sich ab.", e: "Die Spule bildet denselben Pol wie der nahende Magnet und stößt ihn ab." },
  { f: "Ein Stabmagnet fällt durch eine Spule, die in sich geschlossen ist. Wie fällt er im Vergleich zum freien Fall?", r: "Langsamer, weil die Induktionsströme ihn bremsen.", w: ["Genau gleich schnell.", "Schneller, weil die Spule ihn anzieht.", "Er bleibt in der Spule hängen."], h: "Der Induktionsstrom soll der Bewegung entgegenwirken.", e: "Lenz: Die Spule bremst den fallenden Magneten." },
  { f: "Eine geöffnete Spule (Leiter nicht geschlossen) wird mit einem Magneten bewegt. Wie wirkt sich das auf den Magneten aus?", r: "Es fließt kein Strom, daher gibt es keine bremsende Kraft.", w: ["Der Magnet wird gebremst.", "Der Magnet wird beschleunigt.", "Die Spule wird magnetisch."], h: "Ohne Stromkreis kein Strom.", e: "Die Spannung wird zwar induziert, aber ohne geschlossenen Kreis fließt kein Strom." },
  { f: "Ein Magnet wird aus einer Spule gezogen. Du merkst:", r: "Du musst Kraft aufwenden, weil der Induktionsstrom den Magneten festhalten will.", w: ["Der Magnet gleitet von selbst heraus.", "Der Magnet wird von der Spule abgestoßen.", "Du merkst nichts."], h: "Die Spule widersetzt sich der Flussabnahme.", e: "Lenz: Das Induktionsfeld versucht, die Abnahme auszugleichen." },
];
const LENZ_3: Frage[] = [
  { f: "Ein Aluminiumring fällt durch das Feld eines Magneten und fällt langsamer als ein Kunststoffring. Warum?", r: "Im Aluminiumring fließt ein Induktionsstrom, dessen Magnetfeld die Bewegung bremst. Im Kunststoff gibt es keinen Strom.", w: ["Aluminium ist schwerer als Kunststoff.", "Aluminium ist magnetisch.", "Der Kunststoffring wird vom Magneten angezogen."], h: "Nur im Leiter kann ein Induktionsstrom fließen.", e: "Die Bremswirkung folgt aus der Lenz’schen Regel." },
  { f: "Beim Bremsen eines Magneten durch Induktionsströme wird die Bewegungsenergie ...", r: "in thermische Energie des Leiters umgewandelt.", w: ["vernichtet.", "in Strahlungsenergie umgewandelt, nicht in thermische Energie.", "unverändert gespeichert."], h: "Der Induktionsstrom erwärmt den Leiter.", e: "Bewegungsenergie wird in elektrische und dann in thermische Energie umgewandelt." },
  { f: "Warum muss man beim Anschließen eines Stromverbrauchers an einen Generator mehr Kraft aufwenden?", r: "Der Induktionsstrom erfährt eine bremsende Kraft, gegen die man Arbeit verrichtet. Diese Arbeit ist die elektrische Energie.", w: ["Die Reibung nimmt zu.", "Das Magnetfeld wird stärker.", "Die Spule wird schwerer."], h: "Wo kommt die elektrische Energie her?", e: "Lenz sichert, dass für elektrische Energie mechanische aufgewendet werden muss." },
  { f: "Ein Magnet fällt durch eine Kupferröhre und braucht sehr lange. Was geschieht mit der Energie?", r: "Seine Höhenenergie wird zu einem Teil in thermische Energie der Röhre umgewandelt, er wird nur langsam schneller.", w: ["Seine Höhenenergie bleibt erhalten.", "Seine Höhenenergie wird vernichtet.", "Seine Höhenenergie wird zu Magnetfeldenergie, die ewig bleibt."], h: "Überlege, welche Energieformen beteiligt sind.", e: "Die Bewegung des Magneten induziert Ströme, die ihn bremsen und die Röhre erwärmen." },
  { f: "Welche Aussage ist richtig? Der Induktionsstrom ...", r: "arbeitet gegen die Ursache der Induktion, deshalb ist Energieerhaltung gewährleistet.", w: ["arbeitet für die Ursache der Induktion, deshalb entsteht zusätzliche Energie.", "arbeitet unabhängig von der Ursache der Induktion.", "gibt es nur in Metallen."], h: "Was würde bei verstärkender Wirkung passieren?", e: "Die Regel von Lenz ist die Folge des Energieerhaltungssatzes." },
  { f: "Die Wirbelstrombremse eines Zuges nutzt ...", r: "Induktionsströme in der Schiene, die den Zug ohne Berührung bremsen.", w: ["Reibung zwischen Magnet und Schiene.", "Anziehende Kräfte zwischen Magnet und Schiene.", "Den Luftwiderstand."], h: "Ein Magnet bewegt sich über einen Leiter.", e: "Die Induktionsströme in der Schiene bremsen berührungslos." },
];

// ===========================================================================
// 3.3 Wechselspannung und Wechselstrom

const sinKarte = (fn: string): Content =>
  ({ t: "coord", xMin: 0, xMax: 7, yMin: -1.5, yMax: 1.5, xLabel: "", yLabel: "", grid: false, yNumbers: false, xLabelEvery: 99, graphs: [{ fn, domain: [0, 6.283] as [number, number] }] }) as Content;
const genL1: Gen = (rng) => {
  const cosFluss = rng() < 0.5;
  const fluss = cosFluss ? "cos(x)" : "sin(x)";
  const richtig = cosFluss ? "sin(x)" : "-cos(x)"; // U ~ -dΦ/dt
  const alle = ["sin(x)", "-sin(x)", "cos(x)", "-cos(x)"];
  const namen: Record<string, string> = { "sin(x)": "Sinuskurve", "-sin(x)": "negative Sinuskurve", "cos(x)": "Kosinuskurve", "-cos(x)": "negative Kosinuskurve" };
  const o = shuffled(rng, alle);
  return { context: cosFluss ? "Φ Kosinus" : "Φ Sinus", intro: [...intro(`${pick(rng, ["Eine Leiterschleife", "Die Spule eines Generators", "Eine Drahtschleife", "Der Anker eines Modellgenerators", "Eine Rechteckspule", "Die Leiterschleife im Praktikumsversuch"])} rotiert in einem homogenen Magnetfeld. ${cosFluss ? "Der Fluss ist zur Zeit 0 am größten:" : "Der Fluss ist zur Zeit 0 gleich 0 und wächst dann an:"} Das Bild zeigt den Verlauf $\\Phi(t)$.`), sinKarte(fluss)],
    steps: [step(pick(rng, ["Welches Diagramm zeigt die Induktionsspannung $U(t)$, die sich aus $U(t) = -N \\cdot \\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$ ergibt?", "Wähle das Diagramm, das die Induktionsspannung $U(t) = -N \\cdot \\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$ darstellt.", "Welche Kurve gehört zur Induktionsspannung $U(t)$ nach $U(t) = -N \\cdot \\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$?"]), [{ t: "choice", options: o.map((k) => namen[k]!), answer: [o.indexOf(richtig)], cards: o.map((k) => sinKarte(k)) } as Content],
      "Die Spannung ist 0, wo der Fluss seine Extremwerte hat (waagerechte Tangente), und am größten, wo der Fluss am stärksten steigt oder fällt. Beachte das Minuszeichen.", cosFluss ? "Aus $\\Phi = \\Phi_{0} \\cdot \\cos(\\omega t)$ folgt $U = N \\cdot \\Phi_{0} \\cdot \\omega \\cdot \\sin(\\omega t)$." : "Aus $\\Phi = \\Phi_{0} \\cdot \\sin(\\omega t)$ folgt $U = -N \\cdot \\Phi_{0} \\cdot \\omega \\cdot \\cos(\\omega t)$.")] };
};
const UGEN: Rel = { gl: "U_0 = N · B · A · ω", links: "U_0", rechts: "N*B*A*ω", sym: ["U_0", "N", "B", "A", "ω"], loes: { N: "U_0/(B*A*ω)", B: "U_0/(N*A*ω)", ω: "U_0/(N*B*A)" },
  falsch: [{ gleichung: "U_0 = (N · B · A) / ω", grund: "Je schneller die Schleife rotiert, desto größer die Spannung: $\\omega$ steht im Zähler." }, { gleichung: "U_0 = N · B · A", grund: "Die Kreisfrequenz $\\omega$ fehlt: Eine ruhende Schleife liefert keine Spannung." }, { gleichung: "U_0 = (B · A · ω) / N", grund: "Mehr Windungen bedeuten mehr Spannung: $N$ steht im Zähler." }] };
const genL2: Gen = (rng) => {
  const N = pick(rng, [50, 100, 200, 500, 1000]), B = pick(rng, [50, 100, 200, 500]), A = pick(rng, [50, 100, 200, 400]), f = pick(rng, [10, 25, 50]);
  const w = 2 * Math.PI * f;
  return rechnen(rng, { stufe: 2, rel: UGEN, ziel: "U_0", context: "Scheitelwert Generator", vals: { N: [N, "1"], B: [B, "mT"], A: [A, "cm²"], ω: [rund(w, 5), "rad/s"] }, einheit: "V", units: ["V", "mV", "kV", "mT"],
    aufgabe: `Eine Leiterschleife mit ${N} Windungen und der Fläche ${sg(A, "cm²", "A")} rotiert mit der Frequenz ${sg(f, "Hz", "f")} in einem homogenen Magnetfeld mit ${sg(B, "mT", "B")}.`,
    vor: [step("Berechne die Kreisfrequenz $\\omega = 2 \\cdot \\pi \\cdot f$.", [{ t: "groesse", draw: { gap: "groesse", answer: rund(w, 4), unit: "rad/s", unitMode: "any", relTolerance: 0.01, label: "$\\omega =$", units: ["rad/s", "Hz", "1/s", "s"] } }],
      "Setze die Frequenz ein und multipliziere mit $2 \\cdot \\pi$.", `$\\omega = 2 \\cdot \\pi \\cdot ${f}\\,\\mathsf{Hz}$ ergibt ${sg(rund(w, 4), "rad/s", "ω")}.`)],
    hint: "Rechne $B$ in Tesla und $A$ in Quadratmetern, dann setze alles in $U_{0} = N \\cdot B \\cdot A \\cdot \\omega$ ein.", relTol: 0.03 });
};
const GEN_3: Frage[] = [
  { f: "Wo hat die Induktionsspannung eines Generators ihre Nulldurchgänge, wenn die Leiterschleife rotiert?", r: "Wenn die Schleifenfläche senkrecht zum Feld steht: Dort ist der Fluss maximal und ändert sich momentan nicht.", w: ["Wenn die Schleifenfläche parallel zum Feld liegt.", "Immer nach einer Viertelumdrehung, unabhängig von der Lage.", "Es gibt keine Nulldurchgänge."], h: "Spannung entsteht durch die Änderung des Flusses.", e: "Im Maximum des Flusses ist die Steigung von $\\Phi(t)$ gleich 0 und damit auch $U$." },
  { f: "Wo ist die Induktionsspannung eines Generators am größten?", r: "Wenn die Schleifenfläche parallel zu den Feldlinien liegt: Dort ändert sich der Fluss am schnellsten.", w: ["Wenn die Fläche senkrecht zu den Feldlinien steht.", "Wenn die Schleife in Ruhe ist.", "Wenn der Fluss maximal ist."], h: "Die Spannung ist die Steigung von $\\Phi(t)$.", e: "Beim Nulldurchgang des Flusses ist seine Änderungsrate am größten." },
  { f: "Der Fluss durch die Schleife hat zur Zeit $t$ ein Maximum. Was gilt für die Spannung zu dieser Zeit?", r: "Sie ist 0 und wechselt das Vorzeichen.", w: ["Sie ist maximal.", "Sie ist minimal.", "Sie ist immer positiv."], h: "Betrachte die Tangente an $\\Phi(t)$.", e: "Am Maximum ist die Steigung 0." },
  { f: "Der Fluss durch die Schleife ist gleich 0. Was gilt für die Spannung?", r: "Sie ist (im Betrag) maximal, denn der Fluss ändert sich dort am schnellsten.", w: ["Sie ist ebenfalls 0.", "Sie ist halb so groß wie das Maximum.", "Sie ist immer positiv."], h: "Der Nulldurchgang einer Sinuskurve hat die größte Steigung.", e: "Beim Nulldurchgang von $\\Phi$ ist $\\left|\\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}\\right|$ maximal." },
  { f: "Du verdoppelst die Drehzahl des Generators. Was passiert mit dem Scheitelwert und der Frequenz der Spannung?", r: "Beide verdoppeln sich.", w: ["Nur der Scheitelwert verdoppelt sich.", "Nur die Frequenz verdoppelt sich.", "Beides bleibt gleich."], h: "Betrachte $U_{0} = N \\cdot B \\cdot A \\cdot \\omega$.", e: "Mit doppeltem $\\omega$ ist $U_{0}$ doppelt so groß, und die Frequenz verdoppelt sich ebenfalls." },
  { f: "Welche Form hat die Induktionsspannung eines Generators mit gleichmäßig rotierender Schleife in einem homogenen Feld?", r: "Sinusförmig.", w: ["Dreieckförmig.", "Rechteckförmig.", "Konstant."], h: "Der Fluss ist $\\Phi_{0} \\cdot \\cos(\\omega t)$.", e: "Die Ableitung einer Sinus- oder Kosinuskurve ist wieder eine Sinuskurve." },
];

// ---- ind-effektivwert
const effL1: Gen = (rng) => {
  const nachU0 = rng() < 0.4;
  const faelle = [{ ueff: 230, u0: 325 }, { ueff: 12, u0: 17 }, { ueff: 24, u0: 34 }, { ueff: 6, u0: 8.5 }, { ueff: 110, u0: 156 }, { ueff: 50, u0: 71 }, { ueff: 100, u0: 141 }];
  const f = pick(rng, faelle);
  const ort = pick(rng, ["Eine Steckdose", "Ein Trafo", "Ein Netzgerät", "Ein Funktionsgenerator", "Ein Wechselspannungsnetzteil"]);
  return { context: nachU0 ? "Scheitelwert gesucht" : "Effektivwert gesucht", intro: intro(`${ort} liefert Wechselspannung. Es gilt $U_{\\mathrm{eff}} = \\frac{U_{0}}{\\sqrt{2}}$ mit $\\sqrt{2} \\approx 1{,}41$.`),
    steps: [nachU0
      ? step(`Der Effektivwert beträgt ${sg(f.ueff, "V", "U_eff")}. Wie groß ist der Scheitelwert?`, [{ t: "groesse", draw: { gap: "groesse", answer: f.u0, unit: "V", unitMode: "any", relTolerance: 0.02, label: "$U_{0} =$", units: ["V", "mV", "kV", "Hz"] } }], "Löse nach $U_{0}$ auf: Multipliziere mit $\\sqrt{2}$.", `$U_{0} = \\sqrt{2} \\cdot U_{\\mathrm{eff}}$ ergibt etwa ${sg(f.u0, "V", "U_0")}.`)
      : step(`Der Scheitelwert beträgt ${sg(f.u0, "V", "U_0")}. Wie groß ist der Effektivwert?`, [{ t: "groesse", draw: { gap: "groesse", answer: f.ueff, unit: "V", unitMode: "any", relTolerance: 0.02, label: "$U_{\\mathrm{eff}} =$", units: ["V", "mV", "kV", "Hz"] } }], "Teile den Scheitelwert durch $\\sqrt{2}$.", `$U_{\\mathrm{eff}} = \\frac{U_{0}}{\\sqrt{2}}$ ergibt etwa ${sg(f.ueff, "V", "U_eff")}.`)] };
};
const effL2: Gen = (rng) => {
  const a = skalaAblesen({ art: "oszilloskop", stufe: 2 }, rng);
  const g = a.geraet as unknown as { art: "oszilloskop"; spannung: number; kurve: { amplitude: number } };
  const U0 = rund(g.kurve.amplitude * g.spannung, 4);
  const ueff = rund(U0 / Math.SQRT2, 3);
  return { intro: a.intro, steps: [...a.steps, step("Berechne aus dem Scheitelwert, den du abgelesen hast, den Effektivwert. Es gilt $U_{\\mathrm{eff}} = \\frac{U_{0}}{\\sqrt{2}}$.", [{ t: "groesse", draw: { gap: "groesse", answer: ueff, unit: "V", unitMode: "any", relTolerance: 0.07, label: "$U_{\\mathrm{eff}} =$", units: ["V", "mV", "kV", "Hz"] } }],
    "Lies den größten Ausschlag der Kurve (in Kästchen) ab und multipliziere mit der Spannung je Kästchen. Das ist $U_{0}$.", `$U_{0} = ${de(g.kurve.amplitude)}$ Kästchen mal ${sg(g.spannung, "V")} je Kästchen, also ${sg(U0, "V", "U_0")}. Der Effektivwert ist ${sg(ueff, "V", "U_eff")}.`)], context: "Oszillogramm" };
};
const effL3: Gen = (rng) => {
  const u0 = pick(rng, [17, 34, 71, 141, 325]), Rr = pick(rng, [10, 20, 50, 100, 230]);
  const ueff = rund(u0 / Math.SQRT2, 3), P = rund(ueff * ueff / Rr, 3);
  return { context: "Leistung an Widerstand", intro: intro(`Eine Wechselspannung mit dem Scheitelwert ${sg(u0, "V", "U_0")} liegt an einem Widerstand von ${sg(Rr, "Ω", "R")}. Es gilt $U_{\\mathrm{eff}} = \\frac{U_{0}}{\\sqrt{2}}$ und $P = \\frac{U_{\\mathrm{eff}}^{2}}{R}$.`),
    steps: [
      step("Berechne den Effektivwert der Spannung.", [{ t: "groesse", draw: { gap: "groesse", answer: ueff, unit: "V", unitMode: "any", relTolerance: 0.02, label: "$U_{\\mathrm{eff}} =$", units: ["V", "mV", "kV", "W"] } }], "Teile den Scheitelwert durch $\\sqrt{2}$.", `$U_{\\mathrm{eff}} \\approx$ ${sg(ueff, "V", "U_eff")}.`),
      step("Berechne die mittlere Leistung am Widerstand.", [{ t: "groesse", draw: { gap: "groesse", answer: P, unit: "W", unitMode: "any", relTolerance: 0.03, label: "$P =$", units: ["W", "kW", "mW", "V"] } }], "Quadriere den Effektivwert und teile durch den Widerstand.", `$P = \\frac{U_{\\mathrm{eff}}^{2}}{R}$ ergibt etwa ${sg(P, "W", "P")}. Mit dem Scheitelwert allein wäre die Leistung doppelt so groß: Die mittlere Leistung ist $\\frac{U_{0}^{2}}{2 \\cdot R}$.`),
    ] };
};

// ===========================================================================
// 3.4 Selbstinduktion

const stromKarte = (fn: string, y: [number, number] = [-0.2, 1.3]): Content =>
  ({ t: "coord", xMin: 0, xMax: 4, yMin: y[0], yMax: y[1], xLabel: "", yLabel: "", grid: false, yNumbers: false, xLabelEvery: 99, graphs: [{ fn, domain: [0, 4] as [number, number] }] }) as Content;
const selbstL1: Gen = (rng) => {
  const einschalten = rng() < 0.5;
  const opts = einschalten
    ? [{ k: "exp", t: "Die Stromstärke steigt allmählich an und nähert sich ihrem Endwert.", fn: "1-exp(-1.5*x)" }, { k: "sprung", t: "Die Stromstärke springt sofort auf den Endwert.", fn: "0.8" }, { k: "linear", t: "Die Stromstärke steigt linear immer weiter.", fn: "0.3*x" }, { k: "ab", t: "Die Stromstärke fällt exponentiell.", fn: "exp(-1.5*x)" }]
    : [{ k: "exp", t: "Die Stromstärke fällt allmählich auf null ab.", fn: "exp(-1.5*x)" }, { k: "sprung", t: "Die Stromstärke fällt sofort auf null.", fn: "0" }, { k: "linear", t: "Die Stromstärke fällt linear und wird negativ.", fn: "1-0.5*x" }, { k: "an", t: "Die Stromstärke steigt allmählich an.", fn: "1-exp(-1.5*x)" }];
  const o = shuffled(rng, opts);
  return { context: einschalten ? "Einschalten" : "Ausschalten", intro: intro(`${pick(rng, ["Eine Spule mit großer Induktivität", "Eine Spule mit Eisenkern", "Eine Drossel mit vielen Windungen", "Eine Spule mit 1000 Windungen und Eisenkern", "Die Feldspule eines Versuchs", "Eine lange Spule mit großer Windungszahl"])} liegt in Reihe mit einem Widerstand an einer Gleichspannungsquelle. Der Schalter wird ${einschalten ? "geschlossen" : "geöffnet, ohne dass ein Funke entsteht (der Strom fließt noch über eine Diode)"}.`),
    steps: [step(pick(rng, [`Welches Diagramm zeigt die Stromstärke $I(t)$ nach dem ${einschalten ? "Einschalten" : "Ausschalten"}?`, `Wie verläuft die Stromstärke $I(t)$ nach dem ${einschalten ? "Einschalten" : "Ausschalten"}?`, `Wähle den Verlauf der Stromstärke $I(t)$ nach dem ${einschalten ? "Schließen" : "Öffnen"} des Schalters.`]), [{ t: "choice", options: o.map((x) => x.t), answer: [o.findIndex((x) => x.k === "exp")], cards: o.map((x) => stromKarte(x.fn, x.k === "linear" && !einschalten ? [-0.3, 1.3] : [-0.2, 1.3])) } as Content],
      "Die Spule wehrt sich gegen jede Änderung der Stromstärke.", einschalten ? "Die Selbstinduktionsspannung wirkt dem Anstieg des Stroms entgegen: Der Strom steigt allmählich." : "Die Selbstinduktionsspannung hält den Strom aufrecht: Er klingt allmählich ab.")] };
};
const SELBST_2: Frage[] = [
  { f: "Eine Lampe liegt in Reihe mit einer Spule. Beim Einschalten leuchtet sie verzögert auf. Warum?", r: "Beim Einschalten induziert der wachsende Strom in der Spule eine Gegenspannung, die den Anstieg bremst.", w: ["Die Spule speichert zuerst Ladung.", "Die Lampe muss sich erst erwärmen, die Spule spielt keine Rolle.", "Die Spule wird zuerst entmagnetisiert."], h: "Ein wachsender Strom erzeugt ein wachsendes Feld in der Spule.", e: "Das wachsende Feld induziert eine Spannung gegen die Quelle (Lenz)." },
  { f: "Zwei gleiche Lampen: Eine in Reihe mit einer Spule, die andere in Reihe mit einem Widerstand. Beim Einschalten leuchtet die Lampe mit Spule später auf. Welche Aussage ist richtig?", r: "Die Gegenspannung in der Spule verlangsamt den Anstieg des Stroms. Nach kurzer Zeit leuchten beide gleich.", w: ["Die Spule nimmt dauerhaft Strom auf und lässt die Lampe dunkler leuchten.", "Die Spule sperrt den Strom ganz.", "Die Lampe mit Spule leuchtet dauerhaft heller."], h: "Im Endzustand ist der Strom konstant.", e: "Nach dem Anstieg ist keine Selbstinduktionsspannung mehr vorhanden." },
  { f: "Wovon hängt die Zeit ab, die der Strom zum Anstieg beim Einschalten einer Spule braucht?", r: "Von der Induktivität $L$ und dem Widerstand $R$ im Kreis.", w: ["Nur von der Spannung der Quelle.", "Nur von der Farbe der Lampe.", "Von der Länge der Zuleitung allein."], h: "Eine größere Induktivität verlangsamt den Vorgang.", e: "Die Zeitkonstante ist $\\tau = \\frac{L}{R}$." },
  { f: "Ein Eisenkern wird in die Spule geschoben. Was geschieht beim Einschalten des Stroms?", r: "Die Induktivität ist größer, der Strom steigt langsamer an.", w: ["Der Strom steigt schneller an.", "Der Strom ändert sich gar nicht.", "Der Strom kehrt sich um."], h: "Ein Eisenkern verstärkt das Feld und die Induktion.", e: "Mit Kern ist $L$ größer, die Zeitkonstante wächst." },
  { f: "Wie groß ist die Selbstinduktionsspannung im Moment des Einschaltens im Vergleich zur Quellenspannung?", r: "Sie ist (nahezu) gleich groß und entgegengesetzt, daher ist der Strom anfangs fast null.", w: ["Sie ist sehr viel kleiner.", "Sie ist doppelt so groß.", "Sie ist null."], h: "Im ersten Moment ändert sich der Strom am schnellsten.", e: "Die Gegenspannung hebt die Quellenspannung zunächst auf." },
  { f: "Der Strom in der Spule hat seinen Endwert erreicht und ändert sich nicht mehr. Wie groß ist die Selbstinduktionsspannung?", r: "0, denn es ändert sich nichts mehr.", w: ["Gleich der Quellenspannung.", "Maximal.", "Negativ."], h: "Die Selbstinduktionsspannung ist $L \\cdot \\frac{\\Delta I}{\\Delta t}$.", e: "Bei konstantem Strom ist $\\frac{\\Delta I}{\\Delta t} = 0$." },
];
const SELBST_3: Frage[] = [
  { f: "Du unterbrichst den Stromkreis einer Spule mit einem Schalter. Am Schalter entsteht ein Funke. Warum?", r: "Der Strom nimmt sehr schnell ab. Die Selbstinduktionsspannung wird dadurch sehr groß und überschlägt als Funke.", w: ["Der Schalter lädt sich auf.", "Die Spule erzeugt dabei Ladung aus dem Nichts.", "Die Quelle liefert plötzlich mehr Spannung."], h: "$U = L \\cdot \\frac{\\Delta I}{\\Delta t}$: Was geschieht mit $\\Delta t$?", e: "Kleine Zeit, große Stromänderung, hohe Spannung." },
  { f: "Wozu dient eine Freilaufdiode parallel zu einer Spule?", r: "Sie lässt den Spulenstrom beim Abschalten weiterfließen und vermeidet gefährlich hohe Spannungsspitzen.", w: ["Sie macht den Strom größer.", "Sie sperrt den Strom immer.", "Sie lädt die Spule auf."], h: "Beim Abschalten soll der Strom ohne Funken auslaufen.", e: "Der Strom fließt über die Diode, die Energie wird allmählich abgebaut." },
  { f: "Eine Glimmlampe leuchtet, wenn man eine Spule vom Netz trennt, obwohl sie 70 V braucht und die Quelle nur 6 V hat. Wie ist das möglich?", r: "Beim Abschalten induziert die schnell fallende Stromstärke eine hohe Spannung, die über 70 V steigt.", w: ["Die Spule speichert Spannung.", "Die Quelle liefert beim Abschalten mehr.", "Die Lampe braucht in Wirklichkeit weniger Spannung."], h: "Die Selbstinduktionsspannung kann viel größer sein als die Quellenspannung.", e: "$U_{\\mathrm{ind}} = L \\cdot \\frac{\\Delta I}{\\Delta t}$ ist bei kleinem $\\Delta t$ groß." },
  { f: "Zünden einer Leuchtstofflampe: Beim Öffnen des Starters entsteht ein kurzer Hochspannungsimpuls. Wie nennt man das Prinzip?", r: "Selbstinduktion der Drossel beim schnellen Abschalten des Stroms.", w: ["Influenz.", "Reibungselektrizität.", "Thermoelektrizität."], h: "Eine Spule (Drossel) liegt im Kreis.", e: "Der plötzliche Abbruch des Spulenstroms erzeugt eine hohe Induktionsspannung." },
  { f: "Warum werden Schaltrelais oft mit einer Diode parallel zur Spule betrieben?", r: "Die Diode schützt den Schalttransistor vor der hohen Spannungsspitze beim Abschalten.", w: ["Sie erhöht die Schaltgeschwindigkeit.", "Sie erzeugt das Magnetfeld.", "Sie verbessert die Reibung."], h: "Was geschieht beim Abschalten der Spule?", e: "Die Diode leitet den Induktionsstrom ab." },
  { f: "Wie hängt die Höhe der Spannungsspitze beim Abschalten mit der Abschaltzeit zusammen?", r: "Je kürzer die Abschaltzeit, desto höher die Spannungsspitze.", w: ["Je kürzer die Abschaltzeit, desto niedriger die Spannungsspitze.", "Die Abschaltzeit hat keinen Einfluss.", "Die Spannungsspitze ist immer gleich der Quellenspannung."], h: "Betrachte $U = L \\cdot \\frac{\\Delta I}{\\Delta t}$.", e: "Kleines $\\Delta t$ bedeutet großes $\\frac{\\Delta I}{\\Delta t}$ und damit große Spannung." },
];

// ---- ind-induktivitaet
const indL1: Gen = (rng) => {
  const U = pick(rng, [2, 4, 5, 10, 12, 20]), dI = pick(rng, [0.5, 1, 2, 4]), dt = pick(rng, [5, 10, 20, 50, 100]);
  return gg(rng, { rel: R.LIND, ziel: "L", vals: { U_ind: [U, "V"], ΔI: [dI, "A"], Δt: [dt, "ms"] }, stufe: 1, einheit: "mH", units: ["mH", "H", "µH", "V"], context: "L aus ΔI : Δt", namen: { U_ind: "Betrag der Induktionsspannung", ΔI: "Änderung der Stromstärke", Δt: "Zeitspanne" },
    aufgabe: `Ändert sich die Stromstärke in einer Spule gleichmäßig um ${sg(dI, "A", "ΔI")} in ${sg(dt, "ms", "Δt")}, so tritt an der Spule die Selbstinduktionsspannung ${sg(U, "V", "U_ind")} auf. Wie groß ist die Induktivität der Spule?`, antwort: "Die Induktivität beträgt {wert}." });
};
const LSPU: Rel = { gl: "L = (μ_0 · μ_r · N^2 · A) / l", links: "L", rechts: "μ_0*μ_r*N^2*A/l", sym: ["L", "μ_0", "μ_r", "N", "A", "l"], loes: { N: "sqrt(L*l/(μ_0*μ_r*A))" },
  falsch: [{ gleichung: "L = (μ_0 · μ_r · N · A) / l", grund: "Die Windungszahl geht quadratisch ein: Sie bestimmt das Feld und die Zahl der Windungen, die die Spannung induzieren." }, { gleichung: "L = (μ_0 · μ_r · N^2 · l) / A", grund: "Eine größere Querschnittsfläche vergrößert $L$, eine größere Länge verkleinert sie: $A$ steht oben, $l$ unten." }, { gleichung: "L = (μ_0 · N^2 · A) · l", grund: "Eine längere Spule bei gleicher Windungszahl hat eine kleinere Induktivität: $l$ steht im Nenner." }] };
const indL2: Gen = (rng) => {
  const N = pick(rng, [200, 300, 500, 600, 1000]), A = pick(rng, [5, 10, 20, 30]), l = pick(rng, [10, 20, 30, 40]);
  const mur = pick(rng, [1, 1, 200, 400]);
  return rechnen(rng, { stufe: 2, rel: LSPU, ziel: "L", context: mur === 1 ? "Luftspule" : "Spule mit Kern", vals: { μ_0: [MU0, "T·m/A"], μ_r: [mur, "1"], N: [N, "1"], A: [A, "cm²"], l: [l, "cm"] }, einheit: "mH", units: ["mH", "H", "µH", "cm²"],
    aufgabe: `Eine lange Spule hat ${N} Windungen, die Querschnittsfläche ${sg(A, "cm²", "A")} und die Länge ${sg(l, "cm", "l")}${mur === 1 ? " (ohne Kern)" : `, in ihr steckt ein Eisenkern mit $\\mu_{\\mathrm{r}} = ${mur}$`}. Verwende ${KT_MU0}. Wie groß ist die Induktivität?`,
    vor: [umrechnenSchritt([{ symbol: "A", wert: A, von: "cm²", nach: "m²" }, { symbol: "l", wert: l, von: "cm", nach: "m" }])], relTol: 0.03 });
};
const indL3: Gen = (rng) => {
  const L = pick(rng, [20, 40, 50, 80, 100, 200]); // mH
  const dt = pick(rng, [10, 20, 50, 100]); // ms
  const a = messreihe2(L, dt, rng);
  return { intro: a.intro, steps: a.steps, context: "Messreihe L" };
};
function messreihe2(L: number, dt: number, rng: Rng) {
  // U = L · ΔI / Δt: bei festem Δt ist die Steigung von U gegen ΔI gleich L : Δt (V je A)
  return messreihe({
    aufgabe: `Du schaltest den Strom durch eine Spule jedes Mal innerhalb von ${sg(dt, "ms", "Δt")} gleichmäßig auf einen anderen Wert und misst die Selbstinduktionsspannung. Bestimme aus den Messwerten die Induktivität der Spule.`,
    stufe: 3, x: { symbol: "ΔI", name: "Änderung der Stromstärke", einheit: "A" }, y: { symbol: "U", name: "Induktionsspannung", einheit: "V" }, xs: [1, 2, 3, 4, 5, 6], modell: "proportional", params: [rund(L / dt, 4)], rauschen: 0.03,
    steigung: { einheit: "V/A", units: ["V/A", "A/V", "V", "A"] },
    ergebnis: { symbol: "L", name: "Induktivität", einheit: "mH", aus: (m) => m * dt, formel: `$L = m \\cdot \\Delta t$ mit $\\Delta t = ${dt}\\,\\mathsf{ms}$` },
    deutung: { frage: "Was bedeutet die Steigung im Diagramm der Induktionsspannung gegen die Stromänderung?", richtig: "Die Steigung ist $\\frac{L}{\\Delta t}$: Sie sagt, wie viel Spannung je Ampere Stromänderung entsteht, wenn die Änderung in der Zeit $\\Delta t$ erfolgt.", falsch: ["Die Steigung ist die Induktivität allein.", "Die Steigung ist die Zeit $\\Delta t$.", "Die Steigung ist die Stromstärke."] },
  }, rng);
}

// ===========================================================================
// 3.5 Die Spule als Energiespeicher (nur eA)

const spuleEL1: Gen = (rng) => {
  const L = pick(rng, [10, 20, 40, 50, 100, 200, 500]), I = pick(rng, [0.5, 1, 1.5, 2, 3, 4]);
  return gg(rng, { rel: R.WLI, ziel: "W", vals: { L: [L, "mH"], I: [I, "A"] }, stufe: 1, einheit: "mJ", units: ["mJ", "J", "µJ", "mH"], context: "W berechnen", namen: { W: "Energie des Magnetfeldes", L: "Induktivität", I: "Stromstärke" },
    aufgabe: `Durch eine Spule mit der Induktivität ${sg(L, "mH", "L")} fließt der Strom ${sg(I, "A", "I")}. Wie groß ist die Energie des Magnetfeldes der Spule?`, antwort: "Im Magnetfeld sind {wert} gespeichert." });
};
const ANALOG = [
  { l: "Kapazität $C$", r: "Induktivität $L$" }, { l: "Spannung $U$ am Kondensator", r: "Stromstärke $I$ durch die Spule" }, { l: "elektrisches Feld im Kondensator", r: "magnetisches Feld in der Spule" },
  { l: "$W = \\frac{1}{2} \\cdot C \\cdot U^{2}$", r: "$W = \\frac{1}{2} \\cdot L \\cdot I^{2}$" }, { l: "Ladung $Q$ auf den Platten", r: "magnetischer Fluss $\\Phi$ durch die Spule" }, { l: "Kondensator entlädt sich über einen Widerstand", r: "Strom in einer Spule klingt über einen Widerstand ab" },
];
const spuleEL2: Gen = (rng) => {
  const p = pickN(rng, ANALOG, 4);
  return { context: "Analogie Kondensator Spule", intro: intro("Kondensator und Spule speichern beide Energie in einem Feld. Die Gleichungen sehen ähnlich aus."),
    steps: [step("Ordne jeder Größe oder Aussage beim Kondensator die entsprechende bei der Spule zu.", [zuordnen(rng, p.map((x) => ({ links: x.l, rechts: x.r })), pickN(rng, ANALOG.filter((x) => !p.includes(x)), 1).map((x) => x.r))],
      "In der Analogie entspricht die Spannung am Kondensator der Stromstärke durch die Spule.", p.map((x) => `${x.l} entspricht ${x.r}.`).join(" "))] };
};
const SPULE_H = {
  zeilen: [
    { tex: "$U_{\\mathrm{ind}} = L \\cdot \\frac{\\Delta I}{\\Delta t}$", grund: "Selbstinduktionsspannung: Der Betrag ist proportional zur Änderungsrate der Stromstärke" },
    { tex: "$\\Delta W = U_{\\mathrm{ind}} \\cdot I \\cdot \\Delta t$", grund: "Energie, die in der kurzen Zeit $\\Delta t$ gegen die Selbstinduktionsspannung aufgebracht wird" },
    { tex: "$\\Delta W = L \\cdot I \\cdot \\Delta I$", grund: "$U_{\\mathrm{ind}} \\cdot \\Delta t$ wird durch $L \\cdot \\Delta I$ ersetzt" },
    { tex: "$W = \\frac{1}{2} \\cdot L \\cdot I^{2}$", grund: "Alle Beiträge werden addiert: Die Fläche unter der Geraden $L \\cdot I$ gegen $I$ ist ein Dreieck" },
  ],
  luecken: [
    { f: "Wie viel Energie wird in der kurzen Zeit $\\Delta t$ gegen die Selbstinduktionsspannung aufgebracht, wenn der Strom $I$ fließt?", r: "$\\Delta W = U_{\\mathrm{ind}} \\cdot I \\cdot \\Delta t$", w: ["$\\Delta W = \\frac{U_{\\mathrm{ind}} \\cdot I}{\\Delta t}$", { text: "$\\Delta W = U_{\\mathrm{ind}} \\cdot \\Delta t$", grund: "Die Energie ist Leistung mal Zeit: $P = U \\cdot I$ gibt $\\Delta W = U \\cdot I \\cdot \\Delta t$." }, "$\\Delta W = I \\cdot \\Delta t$"], h: "Leistung mal Zeit ergibt Energie.", e: "$P = U \\cdot I$ und $\\Delta W = P \\cdot \\Delta t$." },
    { f: "Welche Fläche ergibt die gesamte Energie, wenn man $L \\cdot I$ gegen $I$ aufträgt?", r: "Die Fläche des Dreiecks unter der Ursprungsgeraden bis zum Strom $I$.", w: ["Die Fläche des Rechtecks mit den Seiten $L \\cdot I$ und $I$.", "Die Steigung der Geraden.", "Der Schnittpunkt mit der $I$-Achse."], h: "$L \\cdot I$ wächst proportional zu $I$.", e: "Dreieck mit Grundseite $I$ und Höhe $L \\cdot I$: $W = \\frac{1}{2} \\cdot I \\cdot L \\cdot I$." },
  ] as { f: string; r: string; w: (string | { text: string; grund: string })[]; h: string; e: string }[],
};
const spuleEL3: Gen = (rng) => herleitungStufen(rng, { aufgabe: `${pick(rng, ["Eine Spule wird an eine Gleichspannungsquelle angeschlossen.", "Der Strom durch eine Spule wird von 0 auf $I$ erhöht.", "Du lädst das Magnetfeld einer Spule auf.", "Der Strom in einer Spule wächst allmählich an.", "Eine Spule mit der Induktivität $L$ wird eingeschaltet.", "Du betrachtest das Magnetfeld einer stromdurchflossenen Spule."])} ${pick(rng, ["Leite die Energie des Magnetfeldes her.", "Leite her, wie viel Energie im Magnetfeld der Spule steckt.", "Zeige, dass die Energie $\\frac{1}{2} \\cdot L \\cdot I^{2}$ beträgt.", "Begründe die Formel für die Energie des Magnetfeldes."])}`, ...SPULE_H }, 3);

// ===========================================================================
// 3.6 Technische Anwendungen der Induktion

const IND_TECH = [
  { a: "Fahrraddynamo", p: "Ein Magnet dreht sich in der Spule, der Fluss ändert sich ständig." }, { a: "Induktionsherd", p: "Ein schnell wechselndes Magnetfeld induziert Wirbelströme im Topfboden, die ihn erhitzen." },
  { a: "Mikrofon (Tauchspule)", p: "Schall bewegt eine Spule im Magnetfeld und induziert eine Spannung." }, { a: "Wirbelstrombremse", p: "Induktionsströme bremsen ein bewegtes Metallteil im Magnetfeld." },
  { a: "Transformator", p: "Ein wechselnder Strom in der Primärspule induziert eine Spannung in der Sekundärspule." }, { a: "Windkraftanlage", p: "Der Rotor dreht einen Generator, in dessen Spulen Spannung induziert wird." },
  { a: "kabelloses Laden", p: "Eine Ladespule erzeugt ein Wechselfeld, das in der Spule im Gerät Spannung induziert." },
];
const techL1: Gen = (rng) => {
  const p = pickN(rng, IND_TECH, 4);
  return { context: "Anwendung zuordnen", intro: intro("Viele Geräte nutzen die elektromagnetische Induktion."),
    steps: [step("Ordne jeder Anwendung das Prinzip zu.", [zuordnen(rng, p.map((x) => ({ links: x.a, rechts: x.p })), pickN(rng, IND_TECH.filter((x) => !p.includes(x)), 1).map((x) => x.p))],
      "Überlege, was sich im Gerät bewegt oder ändert: ein Magnet, eine Spule oder ein Strom.", p.map((x) => `${x.a}: ${x.p}`).join(" "))] };
};
const TECH_2: Frage[] = [
  { f: "Wie arbeitet ein Fahrraddynamo?", r: "Ein drehender Magnet ändert den Fluss durch eine Spule, dadurch wird eine Wechselspannung induziert.", w: ["Er speichert Energie in einer Batterie.", "Er erzeugt Spannung durch Reibung am Reifen.", "Er verwandelt Licht in Strom."], h: "Wo ändert sich der magnetische Fluss?", e: "Dynamo: Ein Magnet dreht sich in einer Spule, die Flussänderung induziert die Spannung." },
  { f: "Warum wird nur der Topfboden beim Induktionsherd heiß, nicht die Herdplatte?", r: "Im metallischen Topfboden werden Wirbelströme induziert, die ihn erwärmen. Die Glaskeramik leitet nicht.", w: ["Die Herdplatte ist kälter, weil sie isoliert ist.", "Der Topf strahlt mehr Wärme ab.", "Die Platte leitet die Wärme schlecht."], h: "Wo kann ein Induktionsstrom fließen?", e: "Nur im Leiter (Topf) fließen die Wirbelströme, die ihn erhitzen." },
  { f: "Wie funktioniert ein Tauchspulenmikrofon?", r: "Schall bewegt eine Membran mit einer Spule im Magnetfeld; die Flussänderung induziert eine Spannung im Takt des Schalls.", w: ["Schall erzeugt Strom durch Erwärmung der Luft.", "Schall lädt einen Kondensator.", "Schall verändert den Widerstand einer Spule."], h: "Welcher Teil bewegt sich im Magnetfeld?", e: "Bewegung der Spule im Feld, Induktion im Takt der Schwingung." },
  { f: "Was geschieht in einem Transformator, wenn die Primärspule mit Gleichspannung betrieben wird?", r: "Es wird keine Spannung induziert, weil sich der Fluss nicht ändert.", w: ["Die Sekundärspule liefert die gleiche Gleichspannung.", "Die Spannung wird verdoppelt.", "Der Transformator brennt sofort durch."], h: "Induktion braucht einen veränderlichen Fluss.", e: "Nur bei Wechselstrom ändert sich der Fluss, nur dann entsteht Spannung." },
  { f: "Wie arbeitet das kabellose Laden eines Smartphones?", r: "Eine Spule im Ladegerät erzeugt ein Wechselfeld, das in der Spule im Handy Spannung induziert.", w: ["Das Handy empfängt Strom über Funkwellen und speichert ihn.", "Das Gerät lädt über Reibung.", "Der Akku erzeugt selbst Magnetfeld."], h: "Zwei Spulen ohne direkte Verbindung.", e: "Prinzip des Transformators ohne gemeinsamen Eisenkern." },
  { f: "Wie bremst eine Wirbelstrombremse bei einem Zug?", r: "Ein Magnet über der Schiene induziert Ströme in der Schiene. Das Feld dieser Ströme bremst nach Lenz die Bewegung.", w: ["Der Magnet reibt auf der Schiene.", "Der Magnet zieht die Schiene an und drückt sie weg.", "Die Schiene wird warm und dehnt sich aus."], h: "Bewegung in einem Magnetfeld erzeugt Induktion.", e: "Lenz: Die Induktionsströme wirken der Bewegung entgegen." },
];
const TECH_3: Frage[] = [
  { f: "Wähle den Satz, der die Funktion eines Generators am besten beschreibt.", r: "Im Generator dreht sich eine Spule im Magnetfeld, die Änderung des Flusses induziert eine Wechselspannung. Bewegungsenergie wird in elektrische Energie umgewandelt.", w: ["Ein Generator erzeugt Strom aus dem Nichts.", "Ein Generator speichert Strom und gibt ihn dann ab.", "Ein Generator wandelt Wärme in Magnetismus um."], h: "Nenne die Ursache, den Vorgang und die Energieumwandlung.", e: "Bewegung, Flussänderung, Spannung, Energieumwandlung." },
  { f: "Welcher Satz erklärt den Induktionsherd richtig?", r: "Ein schnell wechselndes Magnetfeld erzeugt im Topfboden Wirbelströme, die ihn erwärmen; die Platte selbst bleibt weitgehend kalt.", w: ["Die Spule unter der Platte glüht und gibt Wärme an den Topf ab.", "Der Topfboden wird vom Magnetfeld direkt magnetisiert und warm.", "Strom fließt von der Platte in den Topf."], h: "Beschreibe, wo die Wärme entsteht.", e: "Die Wärme entsteht im Topf selbst durch Induktionsströme." },
  { f: "Welcher Satz begründet, warum ein Transformator nur mit Wechselstrom arbeitet?", r: "Nur ein sich ändernder Strom erzeugt ein sich änderndes Feld und damit einen sich ändernden Fluss, der in der Sekundärspule Spannung induziert.", w: ["Gleichstrom ist zu schwach für Transformatoren.", "Gleichstrom erzeugt kein Magnetfeld.", "Wechselstrom enthält mehr Energie."], h: "Welche Größe muss sich ändern, damit induziert wird?", e: "Ohne Änderung des Flusses keine Induktion." },
  { f: "Welcher Satz beschreibt die Wirbelstrombremse richtig?", r: "Bewegt sich ein Leiter im Magnetfeld, entstehen Wirbelströme. Ihr Feld wirkt nach Lenz der Bewegung entgegen und bremst berührungslos.", w: ["Die Bremse presst Beläge an die Scheibe.", "Die Bremse erzeugt Reibung zwischen Magnet und Leiter.", "Die Bremse stoppt den Strom im Leiter."], h: "Verwende die Lenz’sche Regel.", e: "Induktion, Lenz, Bremswirkung ohne Berührung." },
  { f: "Welcher Satz erklärt kabelloses Laden am besten?", r: "Die Ladespule erzeugt ein Wechselfeld, in der Empfangsspule im Gerät wird Spannung induziert, die den Akku lädt.", w: ["Das Gerät empfängt Strom über die Luft wie Licht.", "Magnete ziehen die Ladung in den Akku.", "Die Ladespule berührt die Empfangsspule."], h: "Zwei Spulen, ein sich änderndes Feld.", e: "Beschreibe Ursache, Induktion und Ergebnis." },
];

export const induktionBlocks: BlockDef[] = [
  block("ind-fluss", flussL1, flussL2, flussL3),
  block("ind-qualitativ", (rng) => fragen(rng, QUAL_1), (rng) => fragen(rng, QUAL_2), (rng) => fragen(rng, QUAL_3)),
  block("ind-gesetz-linear", linL1, linL2, (rng) => (rng() < 0.5 ? simInduktion(rng) : linL3(rng))),
  block("ind-gesetz-differenziell", diffL1, diffL2, diffL3),
  block("ind-diagramm-pruefen", pruefL1, pruefL2, (rng) => fragen(rng, PRUEF_3)),
  block("ind-lenz", (rng) => fragen(rng, LENZ_1), (rng) => fragen(rng, LENZ_2), (rng) => fragen(rng, LENZ_3)),
  block("ind-generator", genL1, genL2, (rng) => fragen(rng, GEN_3)),
  block("ind-effektivwert", effL1, effL2, effL3),
  block("ind-selbst-vorgang", selbstL1, (rng) => fragen(rng, SELBST_2), (rng) => fragen(rng, SELBST_3)),
  block("ind-induktivitaet", indL1, indL2, indL3),
  block("ind-spule-energie", spuleEL1, spuleEL2, spuleEL3),
  block("ind-technik", techL1, (rng) => fragen(rng, TECH_2), (rng) => fragen(rng, TECH_3)),
];
