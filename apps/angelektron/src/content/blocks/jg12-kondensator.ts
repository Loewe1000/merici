// Jahrgang 12, Kapitel 1 „Elektrisches Feld“, Abschnitte 1.6 bis 1.8: Kondensator und Ladungsträger im elektrischen Feld
// (Block-IDs kond-* und ladtr-*, Katalog docs/physik/plan/KATALOG-JG12-13.md). Nicht gebaut: kond-differenzenverfahren (das Format
// „differenzenverfahren“ mit Folgefehler-Prüfung fehlt noch).
import type { BlockDef, Content, Rng } from "../types";
import { messreihe, type MessreiheSpec } from "../physik/messreihe";
import { steigungFlaeche, type SteigungFlaecheSpec } from "../physik/steigungFlaeche";
import { bahnErgebnis, bahnkurve } from "../physik/kernformate";
import { intro, selectGap, step, tabelle, wahl, zuordnen } from "../physik/formatkit";
import { gleichungMath } from "../physik/formelLatex";
import {
  R, between, block, fragen, gg, herleitungStufen, pick, pickN, rechnen, rund, sg, shuffled, umrechnenSchritt,
  type Frage, type Gen, type Herleitung, type Rel, type Wert,
} from "./jg12-kit";
import { KONST_E, KONST_EPS0, KONST_ME, KONST_MP, KT } from "./jg12-elfeld";
import { simKondensator, simRc } from "./jg12-sim";

const de = (n: number) => String(n).replace(".", ",");

// ===========================================================================
// 1.6 Der Kondensator, ein Ladungsspeicher

// ---- kond-kapazitaet
const kapaL1: Gen = (rng) => {
  const C = pick(rng, [10, 22, 47, 100, 220, 470]);
  const U = pick(rng, [5, 6, 9, 12, 24]);
  const Q = C * U;
  const ziel = pick(rng, ["C", "Q", "U"] as const);
  const bauteil = pick(rng, ["einen Elektrolytkondensator", "den Kondensator einer Blitzschaltung", "einen Kondensator im Netzteil", "einen Kondensator auf einer Platine"]);
  if (ziel === "C") return gg(rng, { rel: R.CQU, ziel: "C", vals: { Q: [Q, "µC"], U: [U, "V"] }, stufe: 1, einheit: "µF", units: ["µF", "F", "nF", "V"], context: "C berechnen",
    aufgabe: `Auf ${bauteil} fließt bei einer Spannung von ${sg(U, "V", "U")} die Ladung ${sg(Q, "µC", "Q")}. Wie groß ist die Kapazität?`, antwort: "Die Kapazität beträgt {wert}.", namen: { Q: "gespeicherte Ladung" } });
  if (ziel === "Q") return gg(rng, { rel: R.CQU, ziel: "Q", vals: { C: [C, "µF"], U: [U, "V"] }, stufe: 1, einheit: "µC", units: ["µC", "C", "mC", "V"], context: "Q berechnen",
    aufgabe: `${bauteil.charAt(0).toUpperCase()}${bauteil.slice(1)} mit der Kapazität ${sg(C, "µF", "C")} wird auf ${sg(U, "V", "U")} geladen. Wie viel Ladung speichert er?`.replace("Einen", "Ein").replace("Den", "Der"), antwort: "Der Kondensator speichert {wert}.", namen: { Q: "gespeicherte Ladung" } });
  return gg(rng, { rel: R.CQU, ziel: "U", vals: { C: [C, "µF"], Q: [Q, "µC"] }, stufe: 1, einheit: "V", units: ["V", "kV", "mV", "µF"], context: "U berechnen",
    aufgabe: `Auf ${bauteil} mit der Kapazität ${sg(C, "µF", "C")} sitzt die Ladung ${sg(Q, "µC", "Q")}. Welche Spannung liegt am Kondensator?`, antwort: "Am Kondensator liegt eine Spannung von {wert}.", namen: { Q: "gespeicherte Ladung" } });
};
const kapaL2: Gen = (rng) => {
  const variante = between(rng, 0, 2);
  if (variante === 0) {
    const C = pick(rng, [1, 2.2, 4.7, 10, 22, 47]);
    const U = pick(rng, [2, 5, 10, 20, 50]);
    return gg(rng, { rel: R.CQU, ziel: "Q", vals: { C: [C, "nF"], U: [U, "kV"] }, stufe: 2, einheit: "µC", units: ["µC", "nC", "mC", "kV"], context: "nF und kV", namen: { Q: "Ladung" },
      aufgabe: `Ein Hochspannungskondensator mit ${sg(C, "nF", "C")} wird auf ${sg(U, "kV", "U")} geladen. Wie groß ist die gespeicherte Ladung?`, antwort: "Die gespeicherte Ladung beträgt {wert}." });
  }
  if (variante === 1) {
    const C = pick(rng, [10, 22, 47, 100, 150, 220, 470]);
    const U = pick(rng, [5, 10, 12, 20, 50]);
    return gg(rng, { rel: R.CQU, ziel: "Q", vals: { C: [C, "pF"], U: [U, "V"] }, stufe: 2, einheit: "nC", units: ["nC", "pC", "µC", "V"], context: "pF und V", namen: { Q: "Ladung" },
      aufgabe: `Ein Kondensator im Schwingkreis eines Funkgeräts hat ${sg(C, "pF", "C")} und liegt an ${sg(U, "V", "U")}. Wie groß ist die Ladung?`, antwort: "Die Ladung beträgt {wert}." });
  }
  const C = pick(rng, [2.2, 4.7, 10, 22, 100]);
  const Q = pick(rng, [11, 22, 47, 100, 220]);
  return gg(rng, { rel: R.CQU, ziel: "U", vals: { C: [C, "nF"], Q: [Q, "nC"] }, stufe: 2, einheit: "V", units: ["V", "mV", "kV", "nF"], context: "nF und nC", namen: { Q: "Ladung" },
    aufgabe: `Auf einem Kondensator mit ${sg(C, "nF", "C")} sitzt die Ladung ${sg(Q, "nC", "Q")}. Welche Spannung liegt an ihm?`, antwort: "Die Spannung beträgt {wert}." });
};
const kapaL3: Gen = (rng) => {
  const paare: [number, number][] = [[3, 6], [4, 12], [6, 12], [2, 2], [10, 40], [20, 30], [5, 20], [6, 3], [15, 10], [12, 4], [8, 8], [30, 60], [9, 18]];
  const [a, b] = pick(rng, paare);
  const parallel = rng() < 0.5;
  const ges = parallel ? a + b : (a * b) / (a + b);
  const stoff = parallel ? "Beide Kondensatoren liegen an derselben Spannung." : "Beide Kondensatoren liegen hintereinander und tragen dieselbe Ladung.";
  return {
    context: parallel ? "Parallelschaltung" : "Reihenschaltung", intro: intro(`Zwei Kondensatoren mit ${sg(a, "µF", "C_1")} und ${sg(b, "µF", "C_2")} werden zusammengeschaltet. ${stoff}`),
    steps: [
      step("Welche Schaltung liegt vor, und wie berechnet man die Gesamtkapazität?", [wahl(rng, parallel ? "Parallelschaltung: $C = C_{1} + C_{2}$" : "Reihenschaltung: $\\frac{1}{C} = \\frac{1}{C_{1}} + \\frac{1}{C_{2}}$",
        [parallel ? "Reihenschaltung: $\\frac{1}{C} = \\frac{1}{C_{1}} + \\frac{1}{C_{2}}$" : "Parallelschaltung: $C = C_{1} + C_{2}$", { text: "Parallelschaltung: $C = \\frac{C_{1} + C_{2}}{2}$", grund: "Die Kapazität ist die Summe, nicht der Mittelwert: Die Platten werden insgesamt größer." }, { text: "Reihenschaltung: $C = C_{1} \\cdot C_{2}$", grund: "Bei der Reihenschaltung addieren sich die Kehrwerte der Kapazitäten." }])],
        "Liegen beide Kondensatoren an derselben Spannung (nebeneinander) oder tragen sie dieselbe Ladung (hintereinander)?", parallel ? "An derselben Spannung: parallel. Die Ladungen addieren sich, und damit auch die Kapazitäten." : "Dieselbe Ladung, die Spannungen addieren sich: Die Kehrwerte der Kapazitäten addieren sich."),
      step("Berechne die Gesamtkapazität.", [{ t: "groesse", draw: { gap: "groesse", answer: ges, unit: "µF", unitMode: "any", relTolerance: 0.01, label: "$C =$", units: ["µF", "nF", "F", "V"] } }],
        parallel ? "Addiere die Kapazitäten." : "Bilde die Summe der Kehrwerte und dann den Kehrwert der Summe. Bei zwei Kondensatoren gilt auch $C = \\frac{C_{1} \\cdot C_{2}}{C_{1} + C_{2}}$.",
        parallel ? `${a} µF + ${b} µF = ${de(ges)} µF.` : `$C = \\frac{${a} \\cdot ${b}}{${a} + ${b}}$ µF = ${de(rund(ges, 4))} µF.`),
    ],
  };
};

// ---- kond-plattenkondensator
const CPL: Rel = {
  gl: "C = (ε_0 · A) / d", links: "C", rechts: "ε_0*A/d", sym: ["C", "ε_0", "A", "d"], loes: { A: "C*d/ε_0", d: "ε_0*A/C" },
  falsch: [{ gleichung: "C = (ε_0 · d) / A", grund: "Eine größere Plattenfläche gibt mehr Kapazität, ein größerer Abstand weniger: $A$ steht oben, $d$ unten." }, { gleichung: "C = (ε_0 · A) · d", grund: "Ein größerer Abstand verkleinert die Kapazität: $d$ steht im Nenner." }, { gleichung: "C = A / (ε_0 · d)", grund: "Die Feldkonstante $\\varepsilon_{0}$ gehört in den Zähler." }],
};
const EPS0: Wert = [KONST_EPS0, "F/m"];
const plattenL1: Gen = (rng) => {
  const A = pick(rng, [50, 100, 200, 250, 400, 500]), d = pick(rng, [0.5, 1, 2, 4, 5]);
  const wo = pick(rng, ["einem Plattenkondensator im Praktikum", "einem Kondensator aus zwei Aluminiumplatten", "einem Drehkondensator", "einem Modell-Kondensator"]);
  return rechnen(rng, { stufe: 1, rel: CPL, ziel: "C", context: "C aus A und d", vals: { ε_0: EPS0, A: [A, "cm²"], d: [d, "mm"] }, einheit: "pF", units: ["pF", "nF", "µF", "m"],
    aufgabe: `Bei ${wo} hat jede Platte die Fläche ${sg(A, "cm²", "A")}, der Abstand beträgt ${sg(d, "mm", "d")}. Zwischen den Platten ist Luft. Verwende ${KT.eps0}. Wie groß ist die Kapazität?`,
    vor: [umrechnenSchritt([{ symbol: "A", wert: A, von: "cm²", nach: "m²" }, { symbol: "d", wert: d, von: "mm", nach: "m" }])] });
};
const PLATTEN_L2 = [
  { t: "Der Plattenabstand wird verdoppelt.", f: 0.5 }, { t: "Der Plattenabstand wird halbiert.", f: 2 }, { t: "Die Plattenfläche wird verdreifacht.", f: 3 },
  { t: "Die Plattenfläche wird halbiert.", f: 0.5 }, { t: "Die Plattenfläche wird verdoppelt und der Abstand wird verdoppelt.", f: 1 },
  { t: "Die Plattenfläche wird verdoppelt und der Abstand wird halbiert.", f: 4 }, { t: "Der Plattenabstand wird verdreifacht.", f: 1 / 3 }, { t: "Die Plattenfläche wird vervierfacht und der Abstand verdoppelt.", f: 2 },
];
const kapText = (f: number) => (f === 1 ? "Sie bleibt gleich." : f > 1 ? `Sie wird ${f}-mal so groß.` : f === 0.5 ? "Sie wird halbiert." : "Sie wird auf ein Drittel verkleinert.");
const plattenL2: Gen = (rng) => {
  const fs = pickN(rng, PLATTEN_L2, 2);
  const andere = [1, 2, 3, 4, 0.5, 1 / 3];
  return {
    context: "ohne Rechnen", intro: intro(`Für die Kapazität eines Plattenkondensators gilt ${gleichungMath(CPL.gl, CPL.sym)}.`),
    steps: fs.map((a) => step(`${a.t} Wie ändert sich die Kapazität?`, [wahl(rng, kapText(a.f), pickN(rng, andere.filter((x) => Math.abs(x - a.f) > 1e-9), 3).map(kapText))],
      "Setze die Änderung in die Formel ein: Welche Größe steht im Zähler, welche im Nenner?", `Die Kapazität ändert sich um den Faktor ${a.f === 1 / 3 ? "$\\frac{1}{3}$" : de(a.f)}.`)),
  };
};
const plattenL3: Gen = (rng) => {
  const angeschlossen = rng() < 0.5;
  const er = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
  const C0 = pick(rng, [50, 100, 150, 200, 300]);
  const U0 = pick(rng, [100, 200, 300, 400, 500]);
  const Q0 = C0 * U0 / 1000;
  const vorgang = angeschlossen ? "Der Kondensator bleibt an der Spannungsquelle angeschlossen." : "Der Kondensator wird zuvor von der Spannungsquelle getrennt.";
  const neu = angeschlossen ? rund(Q0 * er, 4) : rund(U0 / er, 4);
  return {
    context: angeschlossen ? "U konstant" : "Q konstant", intro: intro(`Ein Plattenkondensator mit ${sg(C0, "pF", "C_0")} ist auf ${sg(U0, "V", "U_0")} geladen (Ladung ${sg(rund(Q0, 4), "nC", "Q_0")}). Ein Dielektrikum mit $\\varepsilon_{\\mathrm{r}} = ${er}$ füllt jetzt den Raum zwischen den Platten. ${vorgang}`),
    steps: [
      step("Welche Größe bleibt beim Einschieben des Dielektrikums konstant?", [wahl(rng, angeschlossen ? "Die Spannung $U$." : "Die Ladung $Q$.", [angeschlossen ? "Die Ladung $Q$." : "Die Spannung $U$.", { text: "Die Kapazität $C$.", grund: "Das Dielektrikum vergrößert die Kapazität um den Faktor $\\varepsilon_{\\mathrm{r}}$." }, "Die Feldstärke $E$."])],
        angeschlossen ? "Die Quelle hält ihre Spannung fest." : "Ohne Quelle kann keine Ladung zu- oder abfließen.", angeschlossen ? "Die Quelle hält die Spannung fest, die Ladung kann nachfließen." : "Ohne Verbindung bleibt die Ladung auf den Platten."),
      step(angeschlossen ? "Wie groß ist die Ladung auf den Platten mit Dielektrikum?" : "Wie groß ist die Spannung zwischen den Platten mit Dielektrikum?",
        [{ t: "groesse", draw: { gap: "groesse", answer: neu, unit: angeschlossen ? "nC" : "V", unitMode: "any", relTolerance: 0.02, label: angeschlossen ? "$Q =$" : "$U =$", units: angeschlossen ? ["nC", "µC", "pC", "V"] : ["V", "kV", "mV", "nC"] } }],
        `Die Kapazität wird ${er}-mal so groß. ${angeschlossen ? "Die Spannung bleibt, also wächst $Q = C \\cdot U$ ebenfalls." : "Die Ladung bleibt, also sinkt $U = \\frac{Q}{C}$."}`,
        angeschlossen ? `$Q = ${er} \\cdot C_{0} \\cdot U_{0}$ ergibt ${sg(neu, "nC", "Q")}.` : `$U = \\frac{U_{0}}{${er}}$ ergibt ${sg(neu, "V", "U")}.`),
      step("Wie ändert sich die Feldstärke zwischen den Platten?", [wahl(rng, angeschlossen ? "Sie bleibt gleich, denn $E = \\frac{U}{d}$ und $U$ und $d$ ändern sich nicht." : (er === 2 ? "Sie wird halbiert, denn $U$ sinkt auf die Hälfte, $d$ bleibt." : `Sie wird auf $\\frac{1}{${er}}$ verkleinert, denn $U$ sinkt, $d$ bleibt.`),
        [angeschlossen ? `Sie wird ${er}-mal so groß.` : "Sie bleibt gleich.", "Sie wird null.", { text: "Sie hängt vom Dielektrikum nicht ab.", grund: "Das Dielektrikum verändert die Spannung oder die Ladung, je nachdem, was konstant bleibt." }])],
        "Die Feldstärke im Plattenkondensator ist $E = \\frac{U}{d}$.", angeschlossen ? "Bei konstanter Spannung und gleichem Abstand ändert sich $E$ nicht." : "Die Spannung sinkt auf den $\\varepsilon_{\\mathrm{r}}$-ten Teil, der Abstand bleibt: $E$ sinkt ebenso."),
    ],
  };
};

// ---- kond-verlauf-lesen
const karte = (fns: { fn: string; dashed?: boolean }[], y: [number, number]): Content =>
  ({ t: "coord", xMin: 0, xMax: 4, yMin: y[0], yMax: y[1], xLabel: "", yLabel: "", grid: false, yNumbers: false, xLabelEvery: 99, graphs: fns.map((f) => ({ fn: f.fn, domain: [0, 4] as [number, number], ...(f.dashed ? { dashed: true } : {}) })) }) as Content;
const KURVEN: Record<string, { text: string; fn: string }> = {
  abfall: { text: "fällt exponentiell auf null", fn: "exp(-x)" },
  anstieg: { text: "steigt von null an und nähert sich einem Höchstwert", fn: "1-exp(-x)" },
  negativ: { text: "ist negativ und geht gegen null", fn: "-exp(-x)" },
  linear: { text: "fällt linear ab", fn: "1-0.25*x" },
  konstant: { text: "bleibt konstant", fn: "0.5" },
};
const SZENEN_RC = ["Ein Kondensator", "Der Kondensator einer Blitzschaltung", "Ein Folienkondensator im Experiment", "Ein Elektrolytkondensator", "Der Kondensator eines Zeitgebers", "Ein Kondensator im Praktikumsversuch"];
const verlaufL1: Gen = (rng) => {
  const aufladen = rng() < 0.5;
  const richtig = aufladen ? "abfall" : "negativ";
  const falsche = pickN(rng, ["anstieg", "linear", "konstant", aufladen ? "negativ" : "abfall"], 3);
  const ids = shuffled(rng, [richtig, ...falsche]);
  const optionen = ids.map((k) => KURVEN[k]!.text.charAt(0).toUpperCase() + KURVEN[k]!.text.slice(1) + ".");
  return {
    context: aufladen ? "Aufladen" : "Entladen", intro: intro(`${pick(rng, SZENEN_RC)} wird ${aufladen ? "über einen Widerstand aufgeladen" : "über einen Widerstand entladen"}. Als positive Stromrichtung gilt die Richtung des Ladestroms.`),
    steps: [step(`Welches Diagramm zeigt die Stromstärke $I$ (senkrechte Achse) in Abhängigkeit von der Zeit $t$ (waagerechte Achse) ${aufladen ? "beim Aufladen" : "beim Entladen"}?`,
      [{ t: "choice", options: optionen, answer: [ids.indexOf(richtig)], cards: ids.map((k) => karte([{ fn: KURVEN[k]!.fn }], k === "negativ" ? [-1.2, 0.4] : [-0.2, 1.2])) } as Content],
      aufladen ? "Am Anfang fließt der größte Strom, dann füllt sich der Kondensator und der Strom wird schwächer." : "Beim Entladen fließt der Strom in die andere Richtung, und er wird immer schwächer.",
      aufladen ? "Beim Aufladen ist der Strom am Anfang am größten und nimmt exponentiell ab." : "Beim Entladen fließt der Strom entgegen der Laderichtung, anfangs am stärksten. Er nähert sich der Null.")],
  };
};
const OHM0: Rel = { gl: "I_0 = U_0 : R", links: "I_0", rechts: "U_0/R", sym: ["I_0", "U_0", "R"], loes: { U_0: "I_0*R", R: "U_0/I_0" },
  falsch: [{ gleichung: "I_0 = U_0 · R", grund: "Die Stromstärke ist Spannung durch Widerstand." }, { gleichung: "I_0 = R : U_0", grund: "Zähler und Nenner sind vertauscht." }, "U_0 = I_0 : R"] };
const verlaufL2: Gen = (rng) => {
  const U0 = pick(rng, [3, 5, 6, 9, 12, 24]);
  const Rk = pick(rng, [1, 2, 3, 4, 5, 10, 20]);
  const aufladen = rng() < 0.5;
  return gg(rng, { rel: OHM0, ziel: "I_0", vals: { U_0: [U0, "V"], R: [Rk, "kΩ"] }, stufe: 2, einheit: "mA", units: ["mA", "A", "µA", "V"], context: aufladen ? "Aufladen" : "Entladen",
    namen: { I_0: "Anfangsstromstärke", U_0: aufladen ? "Quellenspannung" : "Spannung am Kondensator", R: "Widerstand" },
    aufgabe: aufladen ? `Ein ungeladener Kondensator wird über einen Widerstand von ${sg(Rk, "kΩ", "R")} an eine Quelle mit ${sg(U0, "V", "U_0")} angeschlossen. Wie groß ist die Stromstärke im ersten Moment?`
      : `Ein Kondensator ist auf ${sg(U0, "V", "U_0")} geladen und wird über einen Widerstand von ${sg(Rk, "kΩ", "R")} entladen. Wie groß ist die Stromstärke im ersten Moment?`,
    antwort: "Die Anfangsstromstärke beträgt {wert}." });
};
const kurveRC = (i0: number, tau: number, dashed = true) => ({ fn: `${i0}*exp(-x/${tau})`, dashed });
const VAR_RC = [
  { was: "Der Widerstand $R$ wird verdoppelt, die Kapazität $C$ bleibt gleich.", i0: 0.5, tau: 2 },
  { was: "Der Widerstand $R$ wird halbiert, die Kapazität $C$ bleibt gleich.", i0: 2, tau: 0.5 },
  { was: "Die Kapazität $C$ wird verdoppelt, der Widerstand $R$ bleibt gleich.", i0: 1, tau: 2 },
  { was: "Die Kapazität $C$ wird halbiert, der Widerstand $R$ bleibt gleich.", i0: 1, tau: 0.5 },
];
const verlaufL3: Gen = (rng) => {
  const v = pick(rng, VAR_RC);
  const aufladen = rng() < 0.5;
  const szene = pick(rng, ["Zeitgeber einer Blinkschaltung", "Blitzgerät einer Kamera", "Entstörkondensator", "Messschaltung im Labor", "Versuchsaufbau im Unterricht", "Ladeschaltung eines Kondensators"]);
  const alle = VAR_RC;
  const opts = shuffled(rng, alle);
  return {
    context: szene, intro: intro(`In einem Kreis mit Widerstand und Kondensator (${szene}) ${aufladen ? "wird der Kondensator aufgeladen" : "wird der Kondensator entladen"}. Die durchgezogene Kurve zeigt den Betrag der Stromstärke $\\left|I\\right|$ in Abhängigkeit von der Zeit, die gestrichelte Kurve die Stromstärke nach einer Änderung.`),
    steps: [step(`${v.was} Welches Diagramm (A bis D) zeigt die gestrichelte Kurve?`,
      [{ t: "choice", options: ["A", "B", "C", "D"], answer: [opts.indexOf(v)], cards: opts.map((o) => karte([{ fn: "exp(-x)" }, kurveRC(o.i0, o.tau)], [0, 2.3])) } as Content],
      "Der Anfangsstrom ist $I_{0} = \\frac{U}{R}$. Die Zeitkonstante ist $\\tau = R \\cdot C$: Je größer sie ist, desto langsamer fällt die Kurve.",
      `Anfangsstrom: Faktor ${de(v.i0)} gegenüber vorher, Zeitkonstante: Faktor ${de(v.tau)}.`)],
  };
};

// ---- kond-exponentiell
function expReihe(rng: Rng, stufe: 1 | 2 | 3): { a: ReturnType<typeof messreihe>; tau: number; I0: number } {
  const tau = pick(rng, [2, 4, 6, 8]);
  const I0 = pick(rng, [4, 5, 6, 7, 9, 10, 12, 15]);
  const xs = [0, 0.5, 1, 1.5, 2, 2.5].map((f) => f * tau);
  const kontext = pick(rng, ["Ein Kondensator wird über einen Widerstand entladen.", "Ein geladener Kondensator entlädt sich über einen Messwiderstand.", "Du entlädst einen Folienkondensator über einen großen Widerstand."]);
  const spec: MessreiheSpec = {
    aufgabe: `${kontext} Du misst in gleichen Abständen die Stromstärke. Bestimme aus den Messwerten die Zeitkonstante der Entladung.`,
    stufe, x: { symbol: "t", name: "Zeit", einheit: "s" }, y: { symbol: "I", name: "Stromstärke", einheit: "mA" },
    xs, modell: "exponentiell", params: [I0, -1 / tau], steigung: { einheit: "1/s", units: ["1/s", "s", "mA", "mA/s"] },
    ergebnis: { symbol: "τ", name: "Zeitkonstante", einheit: "s", aus: (m) => -1 / m, formel: "$\\tau = -\\frac{1}{m}$" },
    deutung: {
      frage: "Was bedeutet die Steigung von $\\ln(I)$ gegen $t$?",
      richtig: "Die Steigung ist der negative Kehrwert der Zeitkonstante: Je steiler die Gerade fällt, desto schneller entlädt sich der Kondensator.",
      falsch: ["Die Steigung ist die Stromstärke am Anfang der Entladung.", "Die Steigung ist die Spannung am Kondensator.", "Die Steigung ist die Ladung, die den Kondensator verlässt."],
    },
  };
  return { a: messreihe(spec, rng), tau, I0 };
}
const expL = (stufe: 1 | 2 | 3): Gen => (rng) => {
  const { a, tau, I0 } = expReihe(rng, stufe);
  const steps = [...a.steps];
  const T = rund(tau * Math.LN2, 3);
  if (stufe >= 2) steps.push(step(`Berechne aus $\\tau$ die Halbwertszeit $T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2)$. Es gilt $\\ln(2) \\approx 0{,}693$.`,
    [{ t: "groesse", draw: { gap: "groesse", answer: T, unit: "s", unitMode: "any", relTolerance: 0.1, label: "$T_{\\frac{1}{2}} =$", units: ["s", "ms", "mA", "1/s"] } }],
    "Multipliziere die Zeitkonstante mit 0,693.", `$T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2)$ ergibt etwa ${sg(T, "s")}. Nach dieser Zeit ist die Stromstärke auf die Hälfte gesunken.`));
  if (stufe === 3) {
    steps.push(step(`Prüfe, ob die Halbwertszeit konstant ist: Zu Beginn fließen ${sg(I0, "mA")}. Wie groß ist $I$ nach einer und nach zwei Halbwertszeiten?`,
      [{ t: "text", parts: ["Nach $T_{\\frac{1}{2}}$ ist $I =$ ", { gap: "number", answer: rund(I0 / 2, 3), decimal: true, relTolerance: 0.1, unit: "mA" }] },
        { t: "text", parts: ["Nach $2 \\cdot T_{\\frac{1}{2}}$ ist $I =$ ", { gap: "number", answer: rund(I0 / 4, 3), decimal: true, relTolerance: 0.1, unit: "mA" }] }],
      "In jeder Halbwertszeit halbiert sich die Stromstärke, unabhängig davon, wo du anfängst.", `${de(I0)} mA, dann ${de(I0 / 2)} mA, dann ${de(I0 / 4)} mA. Das ist das Kennzeichen einer Exponentialfunktion.`));
  }
  return { intro: a.intro, steps, context: "Entladekurve" };
};

// ---- kond-rc-abhaengigkeit
const rcSatz = (rng: Rng): { satz: (string | ReturnType<typeof selectGap>)[]; erkl: string } => {
  const groesse = pick(rng, ["R", "C"] as const);
  const vorgang = pick(rng, ["lädt sich der Kondensator", "entlädt sich der Kondensator"]);
  const gross = rng() < 0.5;
  const name = groesse === "R" ? "Widerstand $R$" : "Kapazität $C$";
  const richtig = gross ? "langsamer" : "schneller";
  const falsch = gross ? "schneller" : "langsamer";
  return { satz: [`Je ${gross ? "größer" : "kleiner"} der ${name}, desto `, selectGap(rng, richtig, [falsch]), ` ${vorgang}.`], erkl: `Die Zeitkonstante $\\tau = R \\cdot C$ ist ${gross ? "größer" : "kleiner"}: Der Vorgang läuft ${richtig} ab.` };
};
const rcL1: Gen = (rng) => {
  const s1 = rcSatz(rng), s2 = rcSatz(rng);
  const anf = rng() < 0.5;
  return {
    context: "je-desto", intro: intro("Ein Kondensator wird über einen Widerstand geladen oder entladen. Die Zeitkonstante ist $\\tau = R \\cdot C$."),
    steps: [
      step("Ergänze den Satz.", [{ t: "text", parts: s1.satz as never }], "Die Zeitkonstante $\\tau = R \\cdot C$ sagt, wie lange der Vorgang dauert.", s1.erkl),
      step(anf ? "Ergänze den Satz." : "Ergänze den zweiten Satz.", [{ t: "text", parts: s2.satz as never }], "Die Zeitkonstante $\\tau = R \\cdot C$ sagt, wie lange der Vorgang dauert.", s2.erkl),
      step("Der Widerstand wird größer, die Quellenspannung bleibt gleich. Was gilt für den Strom im ersten Moment?", [{ t: "text", parts: ["Der Anfangsstrom wird ", selectGap(rng, "kleiner", ["größer"]), "."] }], "Der Anfangsstrom ist $I_{0} = \\frac{U}{R}$.", "Bei größerem $R$ ist $I_{0} = \\frac{U}{R}$ kleiner."),
    ],
  };
};
const TAU: Rel = { gl: "τ = R · C", links: "τ", rechts: "R*C", sym: ["τ", "R", "C"], loes: { R: "τ/C", C: "τ/R" },
  falsch: [{ gleichung: "τ = R : C", grund: "Die Zeitkonstante ist das Produkt aus Widerstand und Kapazität." }, { gleichung: "τ = C : R", grund: "Die Zeitkonstante ist das Produkt aus Widerstand und Kapazität." }, "R = τ · C"] };
const rcL2: Gen = (rng) => {
  const Rk = pick(rng, [2, 5, 10, 20, 50, 100]);
  const C = pick(rng, [1, 2, 5, 10, 20, 50, 100]);
  const nachC = rng() < 0.3;
  if (nachC) {
    const tau = Rk * C / 1000;
    return gg(rng, { rel: TAU, ziel: "C", vals: { τ: [tau, "s"], R: [Rk, "kΩ"] }, stufe: 2, einheit: "µF", units: ["µF", "nF", "F", "s"], context: "C aus τ", namen: { τ: "Zeitkonstante", R: "Widerstand", C: "Kapazität" },
      aufgabe: `Ein RC-Glied soll die Zeitkonstante ${sg(tau, "s", "τ")} haben. Der Widerstand beträgt ${sg(Rk, "kΩ", "R")}. Welche Kapazität ist nötig?`, antwort: "Nötig ist eine Kapazität von {wert}." });
  }
  return gg(rng, { rel: TAU, ziel: "τ", vals: { R: [Rk, "kΩ"], C: [C, "µF"] }, stufe: 2, einheit: "s", units: ["s", "ms", "µs", "kΩ"], context: "τ berechnen", namen: { τ: "Zeitkonstante", R: "Widerstand", C: "Kapazität" },
    aufgabe: `Ein RC-Glied besteht aus einem Widerstand von ${sg(Rk, "kΩ", "R")} und einem Kondensator von ${sg(C, "µF", "C")}. Wie groß ist die Zeitkonstante?`, antwort: "Die Zeitkonstante beträgt {wert}." });
};
const rcL3: Gen = (rng) => {
  const Rk = pick(rng, [10, 20, 50, 100]), C = pick(rng, [10, 22, 47, 100]);
  const tau = Rk * C / 1000;
  const T = rund(tau * Math.LN2, 3);
  const passt = rng() < 0.5;
  const gemessen = rund(T * (passt ? pick(rng, [0.97, 1.02, 1.04]) : pick(rng, [0.7, 1.35, 1.5])), 3);
  return {
    context: "Halbwertszeit prüfen", intro: intro(`Ein Kondensator mit ${sg(C, "µF", "C")} wird über einen Widerstand mit ${sg(Rk, "kΩ", "R")} entladen. Du misst, dass der Strom nach ${sg(gemessen, "s", "t")} auf die Hälfte gesunken ist. Es gilt $\\ln(2) \\approx 0{,}693$.`),
    steps: [
      step("Berechne die Halbwertszeit aus $R$ und $C$ mit $T_{\\frac{1}{2}} = \\ln(2) \\cdot R \\cdot C$.", [{ t: "groesse", draw: { gap: "groesse", answer: T, unit: "s", unitMode: "any", relTolerance: 0.03, label: "$T_{\\frac{1}{2}} =$", units: ["s", "ms", "µF", "kΩ"] } }],
        "Rechne zuerst $R \\cdot C$ in Sekunden, dann mal 0,693.", `$R \\cdot C = ${de(tau)}\\,\\mathsf{s}$, $T_{\\frac{1}{2}} \\approx ${de(T)}\\,\\mathsf{s}$.`),
      step("Passt die gemessene Halbwertszeit zur Rechnung?", [wahl(rng, passt ? "Ja, sie weicht nur wenige Prozent ab, das liegt in der Messunsicherheit." : "Nein, sie weicht um mehr als 20 % ab. Das ist mehr als die übliche Messunsicherheit.",
        [passt ? "Nein, sie weicht um mehr als 20 % ab." : "Ja, sie stimmt im Rahmen der Messunsicherheit.", { text: "Das lässt sich nicht beurteilen.", grund: "Du hast beide Werte: Vergleiche die relative Abweichung." }])],
        "Berechne die Abweichung: Unterschied geteilt durch den berechneten Wert.", `Berechnet ${de(T)} s, gemessen ${de(gemessen)} s: Abweichung etwa ${de(Math.round(Math.abs(gemessen - T) / T * 100))} %.`),
    ],
  };
};

// ---- kond-ladung-flaeche
const ladFl = (stufe: 1 | 2 | 3): Gen => (rng) => {
  if (stufe < 3) {
    const arten = [{ xe: "s", ye: "mA", qe: "mC", xs: [1, 2], ys: [10, 20, 50] }, { xe: "ms", ye: "mA", qe: "µC", xs: [1, 2, 5], ys: [10, 20, 50] }, { xe: "s", ye: "A", qe: "C", xs: [1, 2], ys: [0.5, 1] }];
    const a = pick(rng, arten);
    const spec: SteigungFlaecheSpec = {
      aufgabe: `Das Diagramm zeigt den Ladestrom eines Kondensators. ${stufe === 1 ? "Der Strom ist während der Zeit konstant." : "Der Strom steigt beim Einschalten an und bleibt dann konstant."}`,
      stufe, art: "flaeche", x: { symbol: "t", name: "Zeit", einheit: a.xe, schritt: pick(rng, a.xs) }, y: { symbol: "I", name: "Stromstärke", einheit: a.ye, schritt: pick(rng, a.ys) },
      ergebnis: { symbol: "Q", name: "Ladung", einheit: a.qe, units: [a.qe, "C", a.ye, a.xe, "V"].filter((u, i, l) => l.indexOf(u) === i) },
      deutung: { richtig: "Die Fläche ist die Ladung, die auf den Kondensator geflossen ist.", falsch: ["Die Fläche ist die Spannung am Kondensator.", "Die Fläche ist die Kapazität des Kondensators.", "Die Fläche ist der Widerstand im Kreis."] },
    };
    const r = steigungFlaeche(spec, rng);
    const steps = [...r.steps];
    if (stufe === 2) {
      const U = pick(rng, [2, 4, 5, 10]);
      const Q = r.gesamt!;
      const Qc = Q * (a.qe === "mC" ? 1e-3 : a.qe === "µC" ? 1e-6 : 1);
      const C = rund(Qc / U, 4);
      steps.push(step(`Am Ende liegt am Kondensator die Spannung ${sg(U, "V", "U")}. Berechne die Kapazität aus $C = \\frac{Q}{U}$.`,
        [{ t: "groesse", draw: { gap: "groesse", answer: C, unit: "F", unitMode: "any", relTolerance: 0.02, label: "$C =$", units: ["F", "mF", "µF", "V"] } }],
        "Verwende die Gesamtladung aus dem Diagramm und rechne sie in Coulomb um.", `$C = \\frac{Q}{U} = \\frac{${de(rund(Qc, 4))}\\,\\mathsf{C}}{${U}\\,\\mathsf{V}}$ ergibt ${sg(C, "F", "C")}.`));
    }
    return { intro: r.intro, steps, context: "Ladestrom" };
  }
  // Stufe 3: Messdaten mit Trapezregel
  const C = pick(rng, [100, 200, 470, 1000]); // µF
  const Rk = pick(rng, [10, 20, 47]);
  const U = pick(rng, [5, 6, 9, 12]);
  const tau = C * Rk / 1000;
  const dt = rund(tau / 2, 3);
  const ts = Array.from({ length: 6 }, (_, i) => rund(i * dt, 4));
  const Is = ts.map((t) => rund(U / Rk * Math.exp(-t / tau), 3)); // mA
  const Q = Is.slice(1).reduce((s, I, i) => s + (Is[i]! + I) / 2 * dt, 0); // mC
  const Qsoll = C * U / 1000; // mC
  return {
    context: "Trapezregel", intro: intro(`Ein Kondensator mit ${sg(C, "µF", "C")} wird über einen Widerstand mit ${sg(Rk, "kΩ", "R")} an ${sg(U, "V", "U")} geladen. Du misst die Stromstärke alle ${sg(dt, "s")}.`),
    steps: [
      step("Berechne die geflossene Ladung mit der Trapezregel: Addiere für jedes Intervall $\\frac{I_{1} + I_{2}}{2} \\cdot \\Delta t$.", [
        tabelle(["Zeit $t$ in s", "Stromstärke $I$ in mA"], ts.map((t, i) => [[de(t)], [de(Is[i]!)]])),
        { t: "groesse", draw: { gap: "groesse", answer: rund(Q, 3), unit: "mC", unitMode: "any", relTolerance: 0.03, label: "$Q =$", units: ["mC", "C", "µC", "mA"] } },
      ], "Jedes Trapez hat die Breite $\\Delta t$ und die mittlere Höhe aus zwei benachbarten Messwerten. Addiere alle fünf Flächen.", `Die Summe der fünf Trapeze ergibt etwa ${sg(rund(Q, 3), "mC", "Q")}.`),
      step(`Berechne die Ladung, die der Kondensator am Ende insgesamt aufnimmt: $Q = C \\cdot U$.`, [{ t: "groesse", draw: { gap: "groesse", answer: rund(Qsoll, 3), unit: "mC", unitMode: "any", relTolerance: 0.02, label: "$Q_{\\mathrm{ges}} =$", units: ["mC", "C", "µC", "V"] } }],
        "Setze Kapazität und Spannung ein.", `$Q = ${C}\\,\\mathsf{\\mu F} \\cdot ${U}\\,\\mathsf{V}$ ergibt ${sg(rund(Qsoll, 3), "mC", "Q")}.`),
      step("Die Fläche unter der Messkurve ist kleiner als $C \\cdot U$. Wie erklärst du das?", [wahl(rng, "Die Messung endet, bevor der Kondensator ganz geladen ist. Ein Rest der Ladung fließt erst später.",
        [{ text: "Der Kondensator gibt während des Ladens Ladung ab.", grund: "Der Kondensator speichert alles, was auf ihn fließt." }, { text: "Das Trapez ist immer genau richtig, der Unterschied ist ein Messfehler.", grund: "Der Stromverlauf ist gekrümmt. Wichtiger ist aber, dass die Messung früher endet." }, "Die Spannung der Quelle sinkt beim Laden."])],
        "Wie lange wurde gemessen im Vergleich zur Zeitkonstante $\\tau$?", `Gemessen wird nur bis ${sg(rund(ts[5]!, 3), "s")}, das ist ${de(rund(ts[5]! / tau, 2))}-mal die Zeitkonstante. Der Strom ist dann noch nicht null.`),
    ],
  };
};

// ---- kond-technik
const TECHNIK = [
  { einsatz: "Blitzgerät der Kamera", eig: "Er speichert Ladung und gibt sie in sehr kurzer Zeit mit großer Stromstärke ab." },
  { einsatz: "Glättung im Netzteil", eig: "Er gleicht Schwankungen der Spannung aus, indem er Ladung aufnimmt und abgibt." },
  { einsatz: "Zeitgeber (RC-Glied)", eig: "Die Zeitkonstante aus Widerstand und Kapazität legt die Dauer des Vorgangs fest." },
  { einsatz: "Touchscreen", eig: "Ein Finger in der Nähe verändert die Kapazität an dieser Stelle." },
  { einsatz: "Defibrillator", eig: "Er speichert Energie und gibt sie in wenigen Millisekunden an den Körper ab." },
  { einsatz: "Kondensatormikrofon", eig: "Schall verändert den Plattenabstand und damit die Kapazität." },
];
const technikL1: Gen = (rng) => {
  const p = pickN(rng, TECHNIK, 4);
  return { context: "Einsatz zuordnen", intro: intro("Kondensatoren werden in vielen Geräten eingesetzt."),
    steps: [step("Ordne jedem Gerät die Eigenschaft des Kondensators zu, auf der der Einsatz beruht.", [zuordnen(rng, p.map((x) => ({ links: x.einsatz, rechts: x.eig })), pickN(rng, TECHNIK.filter((x) => !p.includes(x)), 1).map((x) => x.eig))],
      "Überlege, was der Kondensator in diesem Gerät tut: speichern, ausgleichen, zeitlich steuern oder messen?", p.map((x) => `${x.einsatz}: ${x.eig}`).join(" "))] };
};
const TECHNIK_2: Frage[] = [
  { f: "Warum kann ein Blitzgerät einen Kondensator verwenden und nicht direkt die Batterie?", r: "Die Batterie liefert nur kleine Ströme. Der Kondensator gibt die gespeicherte Ladung in sehr kurzer Zeit ab und erreicht so eine große Stromstärke.", w: ["Der Kondensator erzeugt zusätzliche Energie.", "Die Batterie darf nicht entladen werden.", "Der Kondensator macht das Licht heller, weil er Strom verstärkt."], h: "Die Stromstärke ist Ladung durch Zeit.", e: "Der Kondensator speichert Ladung langsam und gibt sie schnell ab. So entsteht kurzzeitig eine große Stromstärke." },
  { f: "Im Netzteil steht hinter dem Gleichrichter ein großer Kondensator. Warum?", r: "Er glättet die Spannung: Er nimmt Ladung auf, wenn die Spannung hoch ist, und gibt sie ab, wenn sie sinkt.", w: ["Er erhöht die Spannung auf das Doppelte.", "Er verwandelt Gleichstrom in Wechselstrom.", "Er schützt vor Blitzeinschlag."], h: "Die Spannung nach dem Gleichrichter schwankt.", e: "Der Kondensator gleicht die Spannungsschwankungen aus." },
  { f: "Ein Touchscreen reagiert auf Fingerberührung. Welche Größe ändert sich dabei?", r: "Die Kapazität an der berührten Stelle.", w: ["Die Spannung der Batterie.", "Der Widerstand der Glasscheibe.", "Die Induktivität des Rahmens."], h: "Der Finger ist ein Leiter in der Nähe der Elektroden.", e: "Der Finger bildet mit der Elektrode einen zusätzlichen Kondensator, die Kapazität ändert sich." },
  { f: "Ein Zeitgeber soll nach etwa 10 Sekunden schalten. Welche Größen legst du fest?", r: "Widerstand und Kapazität, denn die Zeitkonstante ist $\\tau = R \\cdot C$.", w: ["Nur die Spannung der Quelle.", "Nur den Plattenabstand.", "Nur die Länge der Leitungen."], h: "Welche Größen bestimmen den Verlauf des Ladevorgangs?", e: "Die Zeitkonstante $\\tau = R \\cdot C$ legt fest, wie lange das Laden dauert." },
  { f: "Warum ist ein Defibrillator mit einem Kondensator ausgestattet?", r: "Der Kondensator speichert die nötige Energie und gibt sie in einem kurzen Stromstoß ab.", w: ["Er erzeugt den Herzschlag selbst.", "Er hält die Spannung dauerhaft konstant.", "Er schirmt den Patienten ab."], h: "Die Energie muss in wenigen Millisekunden fließen.", e: "Im Kondensator steckt die Energie $W = \\frac{1}{2} \\cdot C \\cdot U^{2}$. Sie wird in einem Stoß abgegeben." },
  { f: "Warum werden Kondensatoren in Computern nahe am Prozessor platziert?", r: "Sie liefern bei plötzlichem Strombedarf kurzfristig Ladung und halten die Spannung stabil.", w: ["Sie kühlen den Prozessor.", "Sie speichern die Daten dauerhaft.", "Sie erzeugen den Takt."], h: "Der Strombedarf ändert sich in Bruchteilen von Mikrosekunden.", e: "Der Kondensator wirkt als schneller, kleiner Ladungsspeicher." },
];
const TECHNIK_3: Frage[] = [
  { f: "Du sollst begründen, warum ein Blitzgerät ein Kondensator-Bauteil braucht. Welcher Satz ist am besten?", r: "Der Kondensator speichert Energie und gibt sie in kurzer Zeit ab, deshalb entsteht ein kurzer, heller Blitz.", w: ["Ein Kondensator ist ein Bauteil im Blitzgerät.", "Der Kondensator macht das Blitzgerät stärker.", "Mit einem Kondensator ist das Gerät moderner."], h: "Eine gute Begründung nennt die Eigenschaft und die Folge.", e: "Eigenschaft: speichert Energie, gibt sie schnell ab. Folge: kurzer, heller Blitz." },
  { f: "Wähle den Satz, der die Glättung im Netzteil richtig erklärt.", r: "Der Kondensator lädt sich bei hoher Spannung auf und entlädt sich bei sinkender Spannung, so wird die Schwankung kleiner.", w: ["Der Kondensator macht aus Wechselspannung Gleichspannung.", "Der Kondensator vernichtet die überschüssige Spannung.", "Der Kondensator verhindert, dass Strom fließt."], h: "Beschreibe, was der Kondensator in einer Schwankung tut.", e: "Er nimmt Ladung auf und gibt sie ab. Die Spannung schwankt weniger." },
  { f: "Welcher Satz erklärt den Touchscreen richtig?", r: "Der Finger verändert die Kapazität an einer Stelle, die Elektronik misst die Änderung und erkennt den Ort.", w: ["Der Finger drückt zwei Leiterbahnen zusammen und schließt einen Schalter.", "Der Finger erzeugt eine Spannung durch Reibung.", "Der Finger lädt den Bildschirm auf."], h: "Was misst die Elektronik?", e: "Die Kapazitätsänderung verrät, wo der Finger ist." },
  { f: "Ein Elektrolytkondensator hat 1000 µF und ist auf 12 V geladen. Welcher Satz beschreibt die Energie am besten?", r: "Er speichert Energie in seinem elektrischen Feld, die er bei Bedarf wieder abgeben kann.", w: ["Er speichert Strom, der später wieder herausfließt.", "Er erzeugt Energie, wenn man ihn auflädt.", "Er gibt Energie ab, wenn er geladen wird."], h: "Strom ist kein Stoff und lässt sich nicht speichern.", e: "Gespeichert wird Ladung und Energie des Feldes, nicht Strom." },
  { f: "Warum passt ein Kondensator als Zeitgeber, ein Widerstand allein aber nicht?", r: "Erst der Widerstand zusammen mit dem Kondensator gibt einen zeitlichen Verlauf mit der Zeitkonstante $\\tau = R \\cdot C$.", w: ["Ein Widerstand allein hat zu hohe Leistung.", "Der Kondensator ist günstiger.", "Nur Kondensatoren haben eine Spannung."], h: "Wo kommt die Zeit ins Spiel?", e: "Der Kondensator lädt sich erst nach und nach auf, dafür braucht er Zeit; sie hängt von $R$ und $C$ ab." },
];

// ---- kond-energie
const kondEnergieL1: Gen = (rng) => {
  const C = pick(rng, [10, 22, 47, 100, 220, 470, 1000]), U = pick(rng, [5, 6, 9, 12, 24, 50]);
  return gg(rng, { rel: R.WCU, ziel: "W", vals: { C: [C, "µF"], U: [U, "V"] }, stufe: 1, einheit: "mJ", units: ["mJ", "J", "µJ", "V"], context: "W aus C und U", namen: { W: "gespeicherte Energie" },
    aufgabe: `Ein Kondensator mit ${sg(C, "µF", "C")} ist auf ${sg(U, "V", "U")} geladen. Wie viel Energie ist in ihm gespeichert?`, antwort: "Im Kondensator sind {wert} gespeichert." });
};
const WENIG = [
  { t: "Die Spannung wird verdoppelt (Kapazität gleich).", f: 4 }, { t: "Die Spannung wird verdreifacht (Kapazität gleich).", f: 9 }, { t: "Die Spannung wird halbiert (Kapazität gleich).", f: 0.25 },
  { t: "Die Kapazität wird verdoppelt (Spannung gleich).", f: 2 }, { t: "Die Kapazität wird halbiert (Spannung gleich).", f: 0.5 }, { t: "Spannung und Kapazität werden beide verdoppelt.", f: 8 },
  { t: "Die Spannung wird verdoppelt, die Kapazität halbiert.", f: 2 }, { t: "Die Spannung wird auf ein Drittel verkleinert (Kapazität gleich).", f: 1 / 9 },
];
const wFaktorText = (f: number) => (f >= 1 ? `Die Energie wird ${f}-mal so groß.` : f === 0.25 ? "Die Energie sinkt auf ein Viertel." : f === 0.5 ? "Die Energie halbiert sich." : "Die Energie sinkt auf ein Neuntel.");
const kondEnergieL2: Gen = (rng) => {
  const fs = pickN(rng, WENIG, 2);
  const alle = [4, 9, 0.25, 2, 0.5, 8, 1 / 9];
  return { context: "Faktoren", intro: intro(`Die Energie eines Kondensators ist ${gleichungMath(R.WCU!.gl, R.WCU!.sym)}.`),
    steps: fs.map((a) => step(`${a.t} Wie ändert sich die gespeicherte Energie?`, [wahl(rng, wFaktorText(a.f), pickN(rng, alle.filter((x) => Math.abs(x - a.f) > 1e-9), 3).map(wFaktorText))],
      "Setze die Änderung in $W = \\frac{1}{2} \\cdot C \\cdot U^{2}$ ein. Die Spannung steht im Quadrat.", `Die Energie ändert sich um den Faktor ${a.f < 1 ? (a.f === 0.25 ? "$\\frac{1}{4}$" : a.f === 0.5 ? "$\\frac{1}{2}$" : "$\\frac{1}{9}$") : a.f}.`)) };
};
const kondEnergieL3: Gen = (rng) => {
  const fall = pick(rng, [
    { n: "Blitzgerät einer Kamera", C: pick(rng, [100, 150, 200, 300]), U: pick(rng, [250, 300, 330, 400]), tms: pick(rng, [1, 2]), p: "kW" },
    { n: "Defibrillator", C: pick(rng, [50, 80, 100, 150]), U: pick(rng, [2000, 3000, 4000]), tms: pick(rng, [5, 10]), p: "kW" },
    { n: "Elektrozaun", C: pick(rng, [20, 50, 100]), U: pick(rng, [2000, 5000, 8000]), tms: pick(rng, [0.5, 1]), p: "kW" },
  ]);
  const W = rund(fall.C * 1e-6 * fall.U ** 2 / 2, 3);
  const P = rund(W / (fall.tms * 1e-3) / 1000, 3);
  return {
    context: fall.n, intro: intro(`Im ${fall.n} speichert ein Kondensator mit ${sg(fall.C, "µF", "C")} bei ${sg(fall.U, "V", "U")} Energie und gibt sie in ${sg(fall.tms, "ms", "t")} ab.`),
    steps: [
      step("Wie viel Energie ist gespeichert?", [{ t: "groesse", draw: { gap: "groesse", answer: W, unit: "J", unitMode: "any", relTolerance: 0.02, label: "$W =$", units: ["J", "kJ", "mJ", "W"] } }],
        "Verwende $W = \\frac{1}{2} \\cdot C \\cdot U^{2}$ mit der Kapazität in Farad.", `$W = \\frac{1}{2} \\cdot ${de(fall.C)}\\,\\mathsf{\\mu F} \\cdot (${fall.U}\\,\\mathsf{V})^{2}$ ergibt ${sg(W, "J", "W")}.`),
      step("Wie groß ist die mittlere Leistung beim Entladen? Es gilt $P = \\frac{W}{t}$.", [{ t: "groesse", draw: { gap: "groesse", answer: P, unit: "kW", unitMode: "any", relTolerance: 0.03, label: "$P =$", units: ["kW", "W", "MW", "J"] } }],
        "Teile die Energie durch die Zeit. Rechne die Zeit in Sekunden.", `$P = \\frac{${de(W)}\\,\\mathsf{J}}{${de(fall.tms)}\\,\\mathsf{ms}}$ ergibt ${sg(P, "kW", "P")}.`),
    ],
  };
};

// ---- kond-energie-herleitung
const HERL_FELD: { kontext: string[]; h: Omit<Herleitung, "aufgabe" | "context"> }[] = [
  { kontext: ["Ein Kondensator wird auf die Spannung $U$ geladen.", "Du lädst einen Plattenkondensator langsam auf.", "Ein Kondensator mit der Kapazität $C$ wird an eine Quelle angeschlossen.", "Ein Plattenkondensator wird in kleinen Schritten geladen.", "Du betrachtest den Ladevorgang eines Kondensators im U-Q-Diagramm.", "Ein Kondensator speichert Energie im elektrischen Feld."], h: {
    zeilen: [
      { tex: "$Q = C \\cdot U$", grund: "Definition der Kapazität: $Q$ und $U$ sind proportional, das U-Q-Diagramm ist eine Ursprungsgerade" },
      { tex: "$W = \\frac{1}{2} \\cdot Q \\cdot U$", grund: "Die Energie ist die Fläche unter der Geraden, ein Dreieck mit der Grundseite $Q$ und der Höhe $U$" },
      { tex: "$W = \\frac{1}{2} \\cdot (C \\cdot U) \\cdot U$", grund: "In der Flächenformel wird $Q$ durch $C \\cdot U$ ersetzt" },
      { tex: "$W = \\frac{1}{2} \\cdot C \\cdot U^{2}$", grund: "$U \\cdot U$ wird zu $U^{2}$ zusammengefasst" },
    ],
    luecken: [
      { f: "Wie lautet die Formel für die Fläche des Dreiecks im U-Q-Diagramm?", r: "$W = \\frac{1}{2} \\cdot Q \\cdot U$", w: [{ text: "$W = Q \\cdot U$", grund: "Das wäre ein Rechteck. Die Gerade steigt von null an, es entsteht ein Dreieck mit dem Faktor ½." }, "$W = \\frac{1}{2} \\cdot Q : U$", "$W = \\frac{1}{2} \\cdot C \\cdot Q$"], h: "Die Fläche eines Dreiecks ist ½ mal Grundseite mal Höhe.", e: "Grundseite $Q$, Höhe $U$: $W = \\frac{1}{2} \\cdot Q \\cdot U$." },
      { f: "Setze $Q = C \\cdot U$ ein. Welche Zeile folgt?", r: "$W = \\frac{1}{2} \\cdot C \\cdot U^{2}$", w: ["$W = \\frac{1}{2} \\cdot C \\cdot U$", "$W = C \\cdot U^{2}$", { text: "$W = \\frac{1}{2} \\cdot \\frac{C}{U}$", grund: "$Q$ wird durch $C \\cdot U$ ersetzt, nicht durch $\\frac{C}{U}$." }], h: "Aus $Q \\cdot U$ wird $C \\cdot U \\cdot U$.", e: "$W = \\frac{1}{2} \\cdot C \\cdot U \\cdot U = \\frac{1}{2} \\cdot C \\cdot U^{2}$." },
    ] } },
  { kontext: ["Du willst die Energie in Abhängigkeit von der Ladung angeben.", "Ein Kondensator trägt die Ladung $Q$.", "Gesucht ist die Energie eines geladenen Kondensators aus $Q$ und $C$.", "Die Spannung am Kondensator ist unbekannt, die Ladung ist gemessen.", "Ein Folienkondensator trägt die gemessene Ladung $Q$.", "Du kennst von einem Kondensator nur die Ladung und die Kapazität."], h: {
    zeilen: [
      { tex: "$U = \\frac{Q}{C}$", grund: "Umstellen der Definition der Kapazität nach $U$" },
      { tex: "$W = \\frac{1}{2} \\cdot Q \\cdot U$", grund: "Die Energie ist die Fläche unter der Geraden im U-Q-Diagramm" },
      { tex: "$W = \\frac{1}{2} \\cdot Q \\cdot \\frac{Q}{C}$", grund: "In der Flächenformel wird $U$ durch $\\frac{Q}{C}$ ersetzt" },
      { tex: "$W = \\frac{Q^{2}}{2 \\cdot C}$", grund: "Zusammenfassen: $Q \\cdot Q$ wird zu $Q^{2}$" },
    ],
    luecken: [
      { f: "Welche Zeile erhältst du, wenn du $U$ in $W = \\frac{1}{2} \\cdot Q \\cdot U$ durch $\\frac{Q}{C}$ ersetzt?", r: "$W = \\frac{1}{2} \\cdot Q \\cdot \\frac{Q}{C}$", w: ["$W = \\frac{1}{2} \\cdot Q \\cdot C$", { text: "$W = \\frac{1}{2} \\cdot \\frac{Q}{C}$", grund: "Der Faktor $Q$ aus der Flächenformel bleibt stehen." }, "$W = \\frac{1}{2} \\cdot Q \\cdot \\frac{C}{Q}$"], h: "Ersetze nur $U$, alles andere bleibt.", e: "$W = \\frac{1}{2} \\cdot Q \\cdot \\frac{Q}{C}$." },
      { f: "Fasse $\\frac{1}{2} \\cdot Q \\cdot \\frac{Q}{C}$ zusammen.", r: "$\\frac{Q^{2}}{2 \\cdot C}$", w: ["$\\frac{Q}{2 \\cdot C}$", "$\\frac{2 \\cdot Q}{C}$", "$\\frac{Q^{2}}{C}$"], h: "Multipliziere die Zähler und die Nenner.", e: "$\\frac{1 \\cdot Q \\cdot Q}{2 \\cdot C} = \\frac{Q^{2}}{2 \\cdot C}$." },
    ] } },
];
const herlFeld = (stufe: 1 | 2 | 3): Gen => (rng) => {
  const v = pick(rng, HERL_FELD);
  const fall = herleitungStufen(rng, { aufgabe: `${pick(rng, v.kontext)} Leite her, ${pick(rng, ["wie die gespeicherte Energie berechnet wird.", "welche Energie im Feld steckt.", "wie man die Energie des Kondensators bestimmt."])}`, ...v.h }, stufe);
  return { ...fall, context: v.h.zeilen[3]!.tex };
};

const bloeckeB: BlockDef[] = [];

bloeckeB.push(
  block("kond-kapazitaet", kapaL1, kapaL2, kapaL3),
  block("kond-plattenkondensator", (rng) => (rng() < 0.35 ? simKondensator(rng) : plattenL1(rng)), plattenL2, plattenL3),
  block("kond-verlauf-lesen", verlaufL1, verlaufL2, verlaufL3),
  block("kond-exponentiell", expL(1), expL(2), expL(3)),
  block("kond-rc-abhaengigkeit", rcL1, rcL2, (rng) => (rng() < 0.5 ? simRc(rng) : rcL3(rng))),
  block("kond-ladung-flaeche", ladFl(1), ladFl(2), ladFl(3)),
  block("kond-technik", technikL1, (rng) => fragen(rng, TECHNIK_2), (rng) => fragen(rng, TECHNIK_3)),
  block("kond-energie", kondEnergieL1, kondEnergieL2, kondEnergieL3),
  block("kond-energie-herleitung", herlFeld(1), herlFeld(2), herlFeld(3)),
);

// ===========================================================================
// 1.8 Ladungsträger im elektrischen Feld

const EB: Rel = {
  gl: "q · U = ½ · m · v²", links: "", rechts: "sqrt(2*q*U/m)", sym: ["q", "U", "m", "v"], loes: { v: "sqrt(2*q*U/m)", U: "m*v^2/(2*q)" },
  falsch: [{ gleichung: "q · U = m · v", grund: "Die Bewegungsenergie ist $\\frac{1}{2} \\cdot m \\cdot v^{2}$, die Geschwindigkeit steht im Quadrat." }, { gleichung: "q · U = ½ · m · v", grund: "Die Geschwindigkeit steht im Quadrat." }, { gleichung: "q : U = ½ · m · v²", grund: "Die elektrische Energie ist Ladung mal Spannung, nicht Ladung durch Spannung." }],
};
const GERAET_L = ["einer Elektronenkanone", "einer Braun’schen Röhre", "einem Fadenstrahlrohr", "einer Oszilloskop-Röhre", "einem Elektronenmikroskop"];
const laengsL1: Gen = (rng) => {
  const U = pick(rng, [100, 150, 200, 250, 300, 400, 500, 800, 1000, 2000, 3000, 5000]);
  return rechnen(rng, { stufe: 1, rel: EB, ziel: "v", context: "Elektron", vals: { q: [KONST_E, "C"], U: [U, "V"], m: [KONST_ME, "kg"] }, einheit: "Mm/s", units: ["Mm/s", "m/s", "km/s", "V"],
    aufgabe: `In ${pick(rng, GERAET_L)} werden Elektronen mit der Spannung ${sg(U, "V", "U")} beschleunigt. Sie starten in Ruhe. Die Elementarladung ist ${KT.e}, die Elektronenmasse ${KT.me}. Wie schnell sind die Elektronen danach?`,
    hint: "Die elektrische Energie $q \\cdot U$ wird zur Bewegungsenergie. Löse $q \\cdot U = \\frac{1}{2} \\cdot m \\cdot v^{2}$ nach $v$ auf." });
};
const laengsL2: Gen = (rng) => {
  const U = pick(rng, [50, 100, 150, 200, 250, 300, 400, 500, 800, 1000, 1500, 2000, 3000, 5000]);
  const ve = Math.sqrt(2 * KONST_E * U / KONST_ME), vp = Math.sqrt(2 * KONST_E * U / KONST_MP), va = Math.sqrt(2 * 2 * KONST_E * U / (6.6446573e-27));
  const gegner = pick(rng, ["Proton", "α-Teilchen"] as const);
  const vg = gegner === "Proton" ? vp : va;
  return {
    context: "Massenvergleich " + gegner, intro: intro(`Ein Elektron und ein ${gegner} werden aus der Ruhe durch dieselbe Spannung ${sg(U, "V", "U")} beschleunigt. Das ${gegner} hat die Masse ${gegner === "Proton" ? KT.mp : sg(6.6446573e-27, "kg", "m", 4)} und die Ladung $${gegner === "Proton" ? "" : "2"}e$. Die Masse des Elektrons ist ${KT.me}, die Elementarladung ${KT.e}.`),
    steps: [
      step("Berechne die Geschwindigkeiten beider Teilchen.", [
        { t: "groesse", draw: { gap: "groesse", answer: rund(ve / 1e6, 3), unit: "Mm/s", unitMode: "any", relTolerance: 0.02, label: "$v_{\\mathrm{e}} =$", units: ["Mm/s", "m/s", "km/s", "V"] } },
        { t: "groesse", draw: { gap: "groesse", answer: rund(vg / 1e3, 3), unit: "km/s", unitMode: "any", relTolerance: 0.02, label: `$v_{\\mathrm{${gegner === "Proton" ? "p" : "\\alpha"}}} =$`, units: ["km/s", "m/s", "Mm/s", "V"] } },
      ], "Löse $q \\cdot U = \\frac{1}{2} \\cdot m \\cdot v^{2}$ nach $v$ auf: $v = \\sqrt{\\frac{2 \\cdot q \\cdot U}{m}}$.", `${sg(rund(ve / 1e6, 3), "Mm/s", "v_e")} und ${sg(rund(vg / 1e3, 3), "km/s", gegner === "Proton" ? "v_p" : "v_α")}.`),
      step("Wie viel Mal so schnell ist das Elektron?", [{ t: "text", parts: ["$\\frac{v_{\\mathrm{e}}}{v} \\approx$ ", { gap: "number", answer: rund(ve / vg, 3), decimal: true, relTolerance: 0.04 }] }],
        "Teile die beiden Geschwindigkeiten. Beide haben dieselbe Energie, aber sehr verschiedene Massen.", `Das Elektron ist etwa ${de(rund(ve / vg, 3))}-mal so schnell. Bei gleicher Energie ist $v \\sim \\frac{1}{\\sqrt{m}}$.`),
    ],
  };
};
const laengsL3: Gen = (rng) => {
  const U = pick(rng, [500, 1000, 2000, 50000, 100000, 200000, 500000, 1000000]);
  const wo = pick(rng, ["einer Elektronenkanone", "einem Beschleuniger", "einer Röntgenröhre", "einem Elektronenmikroskop", "einem Versuchsaufbau"]);
  const v = Math.sqrt(2 * KONST_E * U / KONST_ME);
  const c = 299792458;
  const anteil = v / c;
  const ok = anteil < 0.1;
  return {
    context: ok ? "klassisch erlaubt" : "relativistisch", intro: intro(`In ${wo} werden Elektronen aus der Ruhe durch die Spannung ${sg(U >= 1000 ? U / 1000 : U, U >= 1000 ? "kV" : "V", "U")} beschleunigt. Die Elementarladung ist ${KT.e}, die Elektronenmasse ${KT.me}, die Lichtgeschwindigkeit ${sg(299792458, "m/s", "c", 6)}.`),
    steps: [
      step("Berechne die Geschwindigkeit mit der klassischen Formel $v = \\sqrt{\\frac{2 \\cdot e \\cdot U}{m}}$.", [{ t: "groesse", draw: { gap: "groesse", answer: rund(v / 1e6, 3), unit: "Mm/s", unitMode: "any", relTolerance: 0.02, label: "$v =$", units: ["Mm/s", "m/s", "km/s", "kV"] } }],
        "Setze die Werte in Grundeinheiten ein.", `$v = \\sqrt{\\frac{2 \\cdot e \\cdot U}{m}}$ ergibt ${sg(rund(v / 1e6, 3), "Mm/s", "v")}.`),
      step("Wie groß ist das Verhältnis $\\frac{v}{c}$?", [{ t: "text", parts: ["$\\frac{v}{c} \\approx$ ", { gap: "number", answer: rund(anteil, 3), decimal: true, relTolerance: 0.05 }] }],
        "Teile $v$ durch $c$. Rechne beide in Meter pro Sekunde.", `$\\frac{v}{c} \\approx ${de(rund(anteil, 3))}$.`),
      step("Darf man hier die klassische Formel noch verwenden?", [wahl(rng, ok ? "Ja, denn $v$ ist deutlich kleiner als $c$ (unter 10 %)." : anteil >= 1 ? "Nein, die klassische Rechnung ergibt eine Geschwindigkeit über $c$. Das ist unmöglich, relativistisch rechnen." : "Nein, $v$ ist ein erheblicher Anteil von $c$. Die klassische Formel ist ungenau, relativistisch rechnen.",
        [ok ? "Nein, bei Elektronen gilt sie nie." : "Ja, die klassische Formel gilt immer.", { text: ok ? "Nein, weil die Spannung zu klein ist." : "Ja, denn $v$ ist kleiner als $c$.", grund: ok ? "Gerade bei kleiner Spannung ist die klassische Rechnung genau genug." : "Schon bei einem Drittel von $c$ ist die klassische Formel merklich falsch." }])],
        "Die klassische Mechanik gilt gut, solange $v$ viel kleiner ist als $c$.", ok ? "Bei unter 10 % der Lichtgeschwindigkeit ist der Fehler klein." : "Bei großen Anteilen von $c$ wächst die Masse relativistisch, die Rechnung muss angepasst werden."),
    ],
  };
};

// ---- ladtr-querfeld-bahn
const bahnSpec = (rng: Rng) => {
  for (let i = 0; i < 100; i++) {
    const t = pick(rng, ["Elektron", "Elektron", "Proton"] as const);
    const U = pick(rng, [50, 100, 150, 200, 300]);
    const d = pick(rng, [1, 2, 3, 4]);
    const l = pick(rng, [4, 5, 6, 8, 10]);
    const v0 = t === "Elektron" ? pick(rng, [1.5e7, 2e7, 3e7, 4e7]) : pick(rng, [1e6, 2e6, 3e6]);
    const spec = { art: "e-feld" as const, teilchen: t, U: { wert: U, einheit: "V" }, d: { wert: d, einheit: "cm" }, v0: { wert: v0, einheit: "m/s" }, l: { wert: l, einheit: "cm" } };
    const y = bahnErgebnis(spec).wert;
    if (y < (d * 0.01) / 2 && y > 5e-4) return spec;
  }
  throw new Error("bahnSpec: keine Werte gefunden");
};
const bahnIntro = (spec: ReturnType<typeof bahnSpec>) => {
  const mps = spec.v0.wert;
  const v = mps >= 1e6 ? sg(mps / 1e6, "Mm/s", "v_0") : sg(mps / 1e3, "km/s", "v_0");
  return intro(`Ein ${spec.teilchen} fliegt mit ${v} in einen Plattenkondensator. Die Platten sind ${sg(spec.l.wert, "cm", "l")} lang und haben den Abstand ${sg(spec.d.wert, "cm", "d")}, zwischen ihnen liegt die Spannung ${sg(spec.U.wert, "V", "U")}.`);
};
const formStep = (rng: Rng, spec: ReturnType<typeof bahnSpec>) => bahnkurve(spec, rng).steps[0]!;
const querL1: Gen = (rng) => {
  const spec = bahnSpec(rng);
  return { intro: bahnIntro(spec), steps: [formStep(rng, spec)], context: spec.teilchen };
};
const querL2: Gen = (rng) => {
  const neg = rng() < 0.5;
  const oben = rng() < 0.5;
  const t = neg ? "Elektron" : "Proton";
  const plus = oben ? "oberen" : "unteren";
  const richtig = (neg === oben) ? "nach oben, zur positiven Platte" : "nach unten, zur negativen Platte";
  // oben positiv: Elektron nach oben (zur positiven), Proton nach unten (zur negativen); unten positiv: Elektron nach unten (zur positiven Platte unten), Proton nach oben
  const richtungText = neg ? (oben ? "nach oben, zur positiven Platte" : "nach unten, zur positiven Platte") : (oben ? "nach unten, zur negativen Platte" : "nach oben, zur negativen Platte");
  void richtig;
  const falsch = neg ? (oben ? "nach unten, zur negativen Platte" : "nach oben, zur negativen Platte") : (oben ? "nach oben, zur positiven Platte" : "nach unten, zur positiven Platte");
  return {
    context: "Ablenkrichtung " + t, intro: intro(`${pick(rng, ["Im Versuch", "In einer Röhre", "In einem Ablenkkondensator", "In der Messanordnung", "Im Vakuum", "Im Praktikum"])} fliegt ein ${t} von links waagerecht in das homogene Feld eines Plattenkondensators. Die ${plus} Platte ist positiv, die andere negativ.`),
    steps: [step(`In welche Richtung wird das ${t} abgelenkt?`, [wahl(rng, `Es wird ${richtungText} abgelenkt.`, [`Es wird ${falsch} abgelenkt.`, "Es wird nicht abgelenkt, es fliegt geradeaus weiter.", "Es wird nach rechts beschleunigt, in Flugrichtung."])],
      neg ? "Auf eine negative Ladung wirkt die Kraft entgegen der Feldrichtung. Die Feldlinien zeigen von Plus nach Minus." : "Auf eine positive Ladung wirkt die Kraft in Feldrichtung. Die Feldlinien zeigen von Plus nach Minus.",
      neg ? "Das Elektron ist negativ und wird von der positiven Platte angezogen." : "Das Proton ist positiv und wird von der negativen Platte angezogen.")],
  };
};
const querL3: Gen = (rng) => {
  const spec = bahnSpec(rng);
  const y = rund(bahnErgebnis(spec).wert * 1000, 3);
  return {
    intro: [...bahnIntro(spec), ...intro("Die Bahn im Feld folgt $y(x) = \\frac{1}{2} \\cdot \\frac{q \\cdot E}{m \\cdot v_{0}^{2}} \\cdot x^{2}$ mit $E = \\frac{U}{d}$. Die Elementarladung ist " + KT.e + ", die Masse des " + spec.teilchen + "s ist " + (spec.teilchen === "Elektron" ? KT.me : KT.mp) + ".")],
    steps: [
      formStep(rng, spec),
      step("Wie groß ist die Auslenkung $y$ beim Austritt aus dem Kondensator, also bei $x = l$?",
        [{ t: "groesse", draw: { gap: "groesse", answer: y, unit: "mm", unitMode: "any", relTolerance: 0.03, label: "$y =$", units: ["mm", "cm", "m", "V"] } }],
        "Setze $E = \\frac{U}{d}$ ein und rechne alle Größen in Grundeinheiten.", `$y = \\frac{1}{2} \\cdot \\frac{q \\cdot U}{m \\cdot d} \\cdot \\left(\\frac{l}{v_{0}}\\right)^{2}$ ergibt ${sg(y, "mm", "y")}.`),
    ],
    context: spec.teilchen,
  };
};

// ---- ladtr-querfeld-herleitung
const QUER_H: Omit<Herleitung, "aufgabe" | "context"> = {
  zeilen: [
    { tex: "$a = \\frac{q \\cdot E}{m}$", grund: "Zweites Newton’sches Gesetz mit der elektrischen Kraft $F = q \\cdot E$ quer zur Flugrichtung" },
    { tex: "$t = \\frac{x}{v_{0}}$", grund: "In Flugrichtung bewegt sich das Teilchen gleichförmig mit $v_{0}$" },
    { tex: "$y = \\frac{1}{2} \\cdot a \\cdot t^{2}$", grund: "Quer zur Flugrichtung wird das Teilchen gleichmäßig beschleunigt (ohne Anfangsgeschwindigkeit quer zur Flugrichtung)" },
    { tex: "$y = \\frac{1}{2} \\cdot \\frac{q \\cdot E}{m} \\cdot \\left(\\frac{x}{v_{0}}\\right)^{2}$", grund: "$a$ und $t$ werden in die Formel für $y$ eingesetzt" },
    { tex: "$y = \\frac{q \\cdot E}{2 \\cdot m \\cdot v_{0}^{2}} \\cdot x^{2}$", grund: "Zusammenfassen: Die Bahn ist eine Parabel, denn $y$ ist proportional zu $x^{2}$" },
  ],
  luecken: [
    { f: "Welche Zeile gibt die Zeit $t$ an, die das Teilchen bis zur Stelle $x$ braucht?", r: "$t = \\frac{x}{v_{0}}$", w: ["$t = x \\cdot v_{0}$", { text: "$t = \\frac{v_{0}}{x}$", grund: "Zeit ist Weg durch Geschwindigkeit, nicht Geschwindigkeit durch Weg." }, "$t = \\frac{x}{a}$"], h: "Gleichförmige Bewegung in Flugrichtung.", e: "$v_{0} = \\frac{x}{t}$ nach $t$ umgestellt." },
    { f: "Setze $a$ und $t$ in $y = \\frac{1}{2} \\cdot a \\cdot t^{2}$ ein. Welche Zeile folgt?", r: "$y = \\frac{1}{2} \\cdot \\frac{q \\cdot E}{m} \\cdot \\left(\\frac{x}{v_{0}}\\right)^{2}$", w: ["$y = \\frac{1}{2} \\cdot \\frac{q \\cdot E}{m} \\cdot \\frac{x}{v_{0}}$", { text: "$y = \\frac{1}{2} \\cdot \\frac{m}{q \\cdot E} \\cdot \\left(\\frac{x}{v_{0}}\\right)^{2}$", grund: "$a = \\frac{q \\cdot E}{m}$: Die Masse steht im Nenner." }, "$y = \\frac{q \\cdot E}{m} \\cdot \\frac{x^{2}}{v_{0}}$"], h: "Die Zeit steht im Quadrat.", e: "$t^{2}$ wird zu $\\left(\\frac{x}{v_{0}}\\right)^{2}$." },
  ],
};
const querHerl = (stufe: 1 | 2 | 3): Gen => (rng) => {
  const kontext = `${pick(rng, ["Ein geladenes Teilchen", "Ein Elektron", "Ein Proton", "Ein Ion", "Ein α-Teilchen", "Ein Elektronenstrahl"])} ${pick(rng, ["fliegt senkrecht zu den Feldlinien in ein homogenes elektrisches Feld.", "tritt mit der Geschwindigkeit $v_{0}$ quer in das Feld eines Plattenkondensators ein.", "durchläuft ein Ablenkfeld quer zur Flugrichtung.", "wird in einem Plattenkondensator abgelenkt."])}`;
  return { ...herleitungStufen(rng, { aufgabe: `${kontext} Leite die Bahngleichung $y(x)$ her.`, ...QUER_H }, stufe), context: kontext };
};

// ---- ladtr-oszillograf-ablenkung
const YABL: Rel = { gl: "y = (U_A · l^2) / (4 · d · U_B)", links: "y", rechts: "U_A*l^2/(4*d*U_B)", sym: ["y", "U_A", "l", "d", "U_B"], loes: { U_A: "4*y*d*U_B/l^2", U_B: "U_A*l^2/(4*d*y)" },
  falsch: [{ gleichung: "y = (U_B · l^2) / (4 · d · U_A)", grund: "Die Ablenkspannung $U_{A}$ steht im Zähler: Je größer sie ist, desto stärker die Ablenkung." }, { gleichung: "y = (U_A · l) / (4 · d · U_B)", grund: "Die Plattenlänge $l$ steht im Quadrat." }, { gleichung: "y = (U_A · l^2 · U_B) / (4 · d)", grund: "Die Beschleunigungsspannung $U_{B}$ steht im Nenner: Schnellere Elektronen werden weniger abgelenkt." }] };
const YSCHIRM: Rel = { gl: "Y = (U_A · l · a) / (2 · d · U_B)", links: "Y", rechts: "U_A*l*a/(2*d*U_B)", sym: ["Y", "U_A", "l", "a", "d", "U_B"], loes: { U_A: "2*Y*d*U_B/(l*a)", U_B: "U_A*l*a/(2*d*Y)" },
  falsch: [{ gleichung: "Y = (U_B · l · a) / (2 · d · U_A)", grund: "Die Ablenkspannung $U_{A}$ steht im Zähler." }, { gleichung: "Y = (U_A · l) / (2 · d · U_B)", grund: "Der Abstand $a$ zum Schirm fehlt: Je weiter der Schirm entfernt ist, desto größer die Auslenkung." }, { gleichung: "Y = (U_A · l · a · U_B) / (2 · d)", grund: "Die Beschleunigungsspannung $U_{B}$ steht im Nenner." }] };
const OSZ_1: Frage[] = [
  { f: "Die Ablenkspannung $U_{A}$ wird vergrößert, die Beschleunigungsspannung bleibt gleich. Was geschieht mit dem Leuchtpunkt?", r: "Er wird stärker abgelenkt: Je größer $U_{A}$, desto größer die Auslenkung.", w: ["Er wird weniger abgelenkt.", "Er bleibt, wo er ist.", "Er wird heller, aber nicht weiter abgelenkt."], h: "Eine größere Spannung zwischen den Ablenkplatten bedeutet ein stärkeres Feld.", e: "Die Auslenkung ist proportional zu $U_{A}$." },
  { f: "Die Beschleunigungsspannung $U_{B}$ wird vergrößert, die Ablenkspannung bleibt gleich. Was geschieht mit der Auslenkung?", r: "Sie wird kleiner: Je schneller die Elektronen, desto kürzer die Zeit im Feld und desto weniger Ablenkung.", w: ["Sie wird größer.", "Sie bleibt gleich.", "Der Leuchtpunkt verschwindet."], h: "Schnelle Elektronen verlassen das Feld früher.", e: "Die Auslenkung ist antiproportional zu $U_{B}$." },
  { f: "Die Platten sind doppelt so lang. Was geschieht mit der Auslenkung am Plattenende?", r: "Sie wird 4-mal so groß, denn $l$ steht im Quadrat.", w: ["Sie wird doppelt so groß.", "Sie halbiert sich.", "Sie bleibt gleich."], h: "Längere Strecke im Feld heißt längere Zeit und ein Quadrat in der Formel.", e: "$y \\sim l^{2}$." },
  { f: "Der Plattenabstand $d$ wird verdoppelt, die Spannungen bleiben gleich. Was geschieht mit der Auslenkung?", r: "Sie halbiert sich, weil das Feld schwächer wird.", w: ["Sie verdoppelt sich.", "Sie bleibt gleich.", "Sie wird 4-mal so groß."], h: "Die Feldstärke ist $E = \\frac{U_{A}}{d}$.", e: "$y \\sim \\frac{1}{d}$." },
  { f: "Welche Spannung bewegt den Leuchtpunkt nach oben und unten?", r: "Die Ablenkspannung $U_{A}$ zwischen den Platten.", w: ["Die Beschleunigungsspannung $U_{B}$.", "Die Heizspannung der Kathode.", "Die Netzspannung."], h: "Ein Feld quer zur Flugrichtung lenkt ab.", e: "Das Querfeld zwischen den Ablenkplatten erzeugt die Auslenkung." },
  { f: "Die Ablenkspannung wechselt ständig das Vorzeichen. Wie bewegt sich der Leuchtpunkt?", r: "Er bewegt sich auf einer senkrechten Linie hin und her.", w: ["Er bleibt in der Mitte.", "Er bewegt sich im Kreis.", "Er läuft nach rechts aus dem Bild."], h: "Bei umgekehrter Polarität wird die Ablenkung umgekehrt.", e: "Das Vorzeichen bestimmt die Richtung der Ablenkung: Der Punkt wandert auf und ab." },
];
const oszL2: Gen = (rng) => {
  const UA = pick(rng, [10, 20, 30, 40, 50, 60]);
  const l = pick(rng, [2, 3, 4, 5]);
  const d = pick(rng, [0.5, 1, 1.5, 2]);
  const UB = pick(rng, [1, 2, 3, 4, 5]);
  return gg(rng, { rel: YABL, ziel: "y", vals: { U_A: [UA, "V"], l: [l, "cm"], d: [d, "cm"], U_B: [UB, "kV"] }, stufe: 2, einheit: "mm", units: ["mm", "cm", "m", "V"], context: "Auslenkung am Plattenende",
    namen: { y: "Auslenkung am Plattenende", U_A: "Ablenkspannung", l: "Plattenlänge", d: "Plattenabstand", U_B: "Beschleunigungsspannung" },
    aufgabe: `In einer Elektronenstrahlröhre werden Elektronen mit ${sg(UB, "kV", "U_B")} beschleunigt. Die Ablenkplatten sind ${sg(l, "cm", "l")} lang und haben den Abstand ${sg(d, "cm", "d")}. Zwischen ihnen liegt die Ablenkspannung ${sg(UA, "V", "U_A")}. Wie groß ist die Auslenkung der Elektronen am Ende der Platten?`,
    antwort: "Die Auslenkung beträgt {wert}.", stellen: 3 });
};
const oszL3: Gen = (rng) => {
  const UA = pick(rng, [20, 40, 60, 80, 100]);
  const l = pick(rng, [2, 3, 4]);
  const a = pick(rng, [10, 15, 20, 25]);
  const d = pick(rng, [0.5, 1, 1.5]);
  const UB = pick(rng, [1, 2, 3, 4, 5]);
  const nachUA = rng() < 0.35;
  if (nachUA) {
    const Y = rund(UA * (l / 100) * (a / 100) / (2 * (d / 100) * UB * 1000) * 1000, 3);
    return gg(rng, { rel: YSCHIRM, ziel: "U_A", vals: { Y: [Y, "mm"], l: [l, "cm"], a: [a, "cm"], d: [d, "cm"], U_B: [UB, "kV"] }, stufe: 3, einheit: "V", units: ["V", "kV", "mV", "mm"], context: "Ablenkspannung gesucht",
      namen: { Y: "Auslenkung am Schirm", U_A: "Ablenkspannung", l: "Plattenlänge", a: "Abstand Plattenmitte bis Schirm", d: "Plattenabstand", U_B: "Beschleunigungsspannung" },
      aufgabe: `In einer Elektronenstrahlröhre (Beschleunigungsspannung ${sg(UB, "kV", "U_B")}) sind die Ablenkplatten ${sg(l, "cm", "l")} lang und haben den Abstand ${sg(d, "cm", "d")}. Der Schirm ist ${sg(a, "cm", "a")} von der Plattenmitte entfernt. Auf dem Schirm soll eine Auslenkung von ${sg(Y, "mm", "Y")} entstehen. Welche Ablenkspannung ist nötig?`,
      antwort: "Nötig ist eine Ablenkspannung von {wert}.", stellen: 3 });
  }
  return gg(rng, { rel: YSCHIRM, ziel: "Y", vals: { U_A: [UA, "V"], l: [l, "cm"], a: [a, "cm"], d: [d, "cm"], U_B: [UB, "kV"] }, stufe: 3, einheit: "mm", units: ["mm", "cm", "m", "V"], context: "Auslenkung am Schirm",
    namen: { Y: "Auslenkung am Schirm", U_A: "Ablenkspannung", l: "Plattenlänge", a: "Abstand Plattenmitte bis Schirm", d: "Plattenabstand", U_B: "Beschleunigungsspannung" },
    aufgabe: `In einer Elektronenstrahlröhre werden Elektronen mit ${sg(UB, "kV", "U_B")} beschleunigt. Die Ablenkplatten sind ${sg(l, "cm", "l")} lang und haben den Abstand ${sg(d, "cm", "d")}. Zwischen ihnen liegt ${sg(UA, "V", "U_A")}. Der Schirm ist ${sg(a, "cm", "a")} von der Plattenmitte entfernt. Wie groß ist die Auslenkung des Leuchtpunkts auf dem Schirm?`,
    antwort: "Die Auslenkung auf dem Schirm beträgt {wert}.", stellen: 3 });
};

bloeckeB.push(
  block("ladtr-laengsfeld", laengsL1, laengsL2, laengsL3),
  block("ladtr-querfeld-bahn", querL1, querL2, querL3),
  block("ladtr-querfeld-herleitung", querHerl(1), querHerl(2), querHerl(3)),
  block("ladtr-oszillograf-ablenkung", (rng) => fragen(rng, OSZ_1), oszL2, oszL3),
);

export const kondensatorBlocks: BlockDef[] = bloeckeB;
