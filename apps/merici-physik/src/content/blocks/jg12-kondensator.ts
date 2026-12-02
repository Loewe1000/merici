// Jahrgang 12, Kapitel 1 „Elektrisches Feld“, Abschnitte 1.6 bis 1.8: Kondensator und Ladungsträger im elektrischen Feld
// (Block-IDs kond-* und ladtr-*, Katalog docs/physik/plan/KATALOG-JG12-13.md). kond-differenzenverfahren nutzt das Format
// „differenzenverfahren“ (jg12-differenz.ts) mit Folgefehler-Prüfung.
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

/** Hält den Fingerabdruck fest, wenn sich nur der Text einer Auswahloption ändert (neu → alt). */
const altOptionen = (content: Content[], alt: Record<string, string>): Content[] => content.map((c) => {
  if (c.t !== "choice") return c;
  const options = c.options.map((o) => alt[o] ?? o);
  if (options.every((o, i) => o === c.options[i])) return c;
  return { ...c, keyAs: [{ ...c, options, keyAs: undefined } as Content] } as Content;
});
const altSteps = <T extends { content: Content[] }>(steps: T[], alt: Record<string, string>): T[] =>
  steps.map((s) => ({ ...s, content: altOptionen(s.content, alt) }));

// ===========================================================================
// 1.6 Der Kondensator, ein Ladungsspeicher

// ---- kond-kapazitaet
const KAPA_SZENEN = [
  { nom: "Ein Elektrolytkondensator", dat: "einem Elektrolytkondensator" },
  { nom: "Der Kondensator einer Blitzschaltung", dat: "dem Kondensator einer Blitzschaltung" },
  { nom: "Ein Kondensator im Netzteil", dat: "einem Kondensator im Netzteil" },
  { nom: "Ein Kondensator auf einer Platine", dat: "einem Kondensator auf einer Platine" },
];
const kapaL1: Gen = (rng) => {
  const C = pick(rng, [10, 22, 47, 100, 220, 470]);
  const U = pick(rng, [5, 6, 9, 12, 24]);
  const Q = C * U;
  const ziel = pick(rng, ["C", "Q", "U"] as const);
  const s = pick(rng, KAPA_SZENEN);
  if (ziel === "C") return gg(rng, { rel: R.CQU, ziel: "C", vals: { Q: [Q, "µC"], U: [U, "V"] }, stufe: 1, einheit: "µF", units: ["µF", "F", "nF", "V"], context: "C berechnen",
    aufgabe: `Auf ${s.dat} fließt bei einer Spannung von ${sg(U, "V", "U")} die Ladung ${sg(Q, "µC", "Q")}. Wie groß ist die Kapazität?`, antwort: "Die Kapazität beträgt {wert}.", namen: { Q: "gespeicherte Ladung" }, zusammen: true, antwortsatz: true });
  if (ziel === "Q") return gg(rng, { rel: R.CQU, ziel: "Q", vals: { C: [C, "µF"], U: [U, "V"] }, stufe: 1, einheit: "µC", units: ["µC", "C", "mC", "V"], context: "Q berechnen",
    aufgabe: `${s.nom} mit der Kapazität ${sg(C, "µF", "C")} wird auf ${sg(U, "V", "U")} geladen. Wie viel Ladung speichert er?`, antwort: "Der Kondensator speichert {wert}.", namen: { Q: "gespeicherte Ladung" }, zusammen: true, antwortsatz: false });
  return gg(rng, { rel: R.CQU, ziel: "U", vals: { C: [C, "µF"], Q: [Q, "µC"] }, stufe: 1, einheit: "V", units: ["V", "kV", "mV", "µF"], context: "U berechnen",
    aufgabe: `Auf ${s.dat} mit der Kapazität ${sg(C, "µF", "C")} sitzt die Ladung ${sg(Q, "µC", "Q")}. Welche Spannung liegt am Kondensator?`, antwort: "Am Kondensator liegt eine Spannung von {wert}.", namen: { Q: "gespeicherte Ladung" }, zusammen: true, antwortsatz: false });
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
    return gg(rng, { rel: R.CQU, ziel: "Q", vals: { C: [C, "pF"], U: [U, "V"] }, stufe: 2, einheit: "pC", units: ["pC", "nC", "µC", "V"], context: "pF und V", namen: { Q: "Ladung" },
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
        [parallel
          ? { text: "Reihenschaltung: $\\frac{1}{C} = \\frac{1}{C_{1}} + \\frac{1}{C_{2}}$", grund: "Beide liegen an derselben Spannung, also sind sie parallel geschaltet. Bei Reihenschaltung tragen sie dieselbe Ladung." }
          : { text: "Parallelschaltung: $C = C_{1} + C_{2}$", grund: "Beide tragen dieselbe Ladung, also sind sie hintereinander geschaltet. Bei Parallelschaltung liegen sie an derselben Spannung." },
        { text: "Parallelschaltung: $C = \\frac{C_{1} + C_{2}}{2}$, also der Mittelwert.", grund: parallel ? "Die Kapazität ist die Summe, nicht der Mittelwert: Die Platten werden insgesamt größer." : "Bei Reihenschaltung addieren sich die Kehrwerte, nicht die Kapazitäten: Der Mittelwert gilt nicht." }, { text: "Reihenschaltung: $C = C_{1} \\cdot C_{2}$, also das Produkt.", grund: parallel ? "Beide liegen an derselben Spannung, also parallel. Bei Reihenschaltung addieren sich die Kehrwerte, nicht das Produkt." : "Bei der Reihenschaltung addieren sich die Kehrwerte der Kapazitäten, nicht die Kapazitäten selbst." }])],
        "Liegen beide Kondensatoren an derselben Spannung (nebeneinander) oder tragen sie dieselbe Ladung (hintereinander)?", parallel ? "An derselben Spannung: parallel. Die Ladungen addieren sich, und damit auch die Kapazitäten." : "Dieselbe Ladung, die Spannungen addieren sich: Die Kehrwerte der Kapazitäten addieren sich."),
      step("Berechne die Gesamtkapazität.", [{ t: "groesse", draw: { gap: "groesse", answer: ges, unit: "µF", unitMode: "any", relTolerance: 0.01, label: "$C =$", units: ["µF", "nF", "F", "V"] } }],
        parallel ? "Addiere die Kapazitäten." : "Bilde die Summe der Kehrwerte und dann den Kehrwert der Summe.",
        parallel ? `${a} µF + ${b} µF = ${de(ges)} µF.` : `$C = \\frac{${a} \\cdot ${b}}{${a} + ${b}}$ µF = ${de(rund(ges, 4))} µF.`),
      step("Was gilt für die Gesamtkapazität im Vergleich zu den beiden Einzelkapazitäten?", [wahl(rng,
        parallel ? "Sie ist größer als jede der beiden Kapazitäten." : "Sie ist kleiner als jede der beiden Kapazitäten.",
        parallel
          ? [
            { text: "Sie ist kleiner als die kleinste der beiden Kapazitäten.", grund: "Bei Parallelschaltung addieren sich die Plattenflächen: Die Gesamtkapazität ist größer als jede einzelne." },
            { text: "Sie liegt zwischen den beiden Kapazitäten.", grund: "Bei Parallelschaltung ist sie größer als die größere, nicht dazwischen." },
            { text: "Sie ist der Mittelwert der beiden Kapazitäten.", grund: "Addiert werden die Kapazitäten, nicht gemittelt." },
          ]
          : [
            { text: "Sie ist größer als die größte der beiden Kapazitäten.", grund: "Bei Reihenschaltung ist die Gesamtkapazität kleiner als jede einzelne." },
            { text: "Sie liegt zwischen den beiden Kapazitäten.", grund: "Bei Reihenschaltung ist sie kleiner als die kleinere, nicht dazwischen." },
            { text: "Sie ist die Summe der beiden Kapazitäten.", grund: "Addiert werden bei Reihenschaltung die Kehrwerte, nicht die Kapazitäten." },
          ])],
        "Überlege, ob die Platten insgesamt größer werden (parallel) oder ob dieselbe Ladung auf weniger Fläche verteilt wird (Reihe).",
        parallel ? "Parallel liegen die Platten nebeneinander: Die Gesamtkapazität ist größer als jede einzelne." : "In Reihe wird die Gesamtkapazität kleiner als die kleinste Einzelkapazität."),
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
/** Bruchteil als Text: „die Hälfte“, „ein Drittel“, sonst als Bruch. */
const bruchPhrase = (n: number): string => {
  if (n === 2) return "die Hälfte";
  const wort: Record<number, string> = { 3: "ein Drittel", 4: "ein Viertel", 5: "ein Fünftel", 6: "ein Sechstel", 8: "ein Achtel", 9: "ein Neuntel", 10: "ein Zehntel", 16: "ein Sechzehntel" };
  return wort[n] ?? `$\\frac{1}{${n}}$`;
};
/** Faktor als Rechenzeichen: ganze Zahl oder Stammbruch. */
const faktorMath = (f: number): string => {
  if (f >= 1) return de(f);
  const n = Math.round(1 / f);
  return Math.abs(1 / f - n) < 1e-9 ? `$\\frac{1}{${n}}$` : de(f);
};
const kapText = (f: number) => {
  const x = rund(f, 4);
  if (x === 1) return "Sie bleibt gleich.";
  if (x > 1) return `Sie wird ${de(x)}-mal so groß.`;
  const kehr = 1 / f;
  const n = Math.round(kehr);
  if (Math.abs(kehr - n) < 0.01) {
    if (n === 2) return "Sie wird halbiert.";
    return `Sie sinkt auf ${bruchPhrase(n)}.`;
  }
  return `Sie sinkt auf das ${de(x)}-Fache.`;
};
const kapGrund = (falsch: number, richtig: number, beide: boolean): string => {
  if (falsch === 1) return beide ? "„Sie bleibt gleich.“ stimmt nicht: Die beiden Änderungen heben sich nicht auf, weil $A$ und $d$ verschieden wirken." : "„Sie bleibt gleich.“ stimmt nicht: Hier ändert sich eine Größe, und dann ändert sich auch die Kapazität.";
  if (Math.abs(falsch - 1 / richtig) < 1e-9) return "Die Richtung ist vertauscht: $A$ steht im Zähler (größere Fläche, größere Kapazität), $d$ im Nenner (größerer Abstand, kleinere Kapazität).";
  if (Math.abs(falsch - richtig * richtig) < 1e-9) return "Der Faktor wird quadriert, obwohl die Formel nur linear von $A$ und $d$ abhängt.";
  if (Math.abs(falsch - 1 / (richtig * richtig)) < 1e-9) return "Hier ist die Richtung vertauscht und der Faktor zusätzlich quadriert. Die Kapazität hängt nur linear von $A$ und $d$ ab.";
  return "Setze die Änderung in die Formel ein: $A$ steht im Zähler, $d$ im Nenner.";
};
const plattenL2: Gen = (rng) => {
  const fs = pickN(rng, PLATTEN_L2, 2);
  // Distraktoren aus dem gewürfelten Faktor: 1/f, f², 1/f² und 1; nur wenn daraus
  // weniger als drei folgen (f = 1), kommen 2, 1/2 und 4 als Ersatz dazu.
  const kandidaten = (f: number): number[] => {
    const ausF = [1 / f, f * f, 1 / (f * f), 1];
    const ersatz = [2, 0.5, 4, 0.25];
    const out: number[] = [];
    const texte = new Set<string>();
    const add = (x: number) => {
      if (!(x > 0) || Math.abs(x - f) < 1e-9) return;
      const text = kapText(x);
      if (texte.has(text)) return;
      texte.add(text);
      out.push(x);
    };
    ausF.forEach(add);
    for (const x of ersatz) if (out.length < 3) add(x);
    return out;
  };
  return {
    context: "ohne Rechnen", intro: intro(`Für die Kapazität eines Plattenkondensators gilt ${gleichungMath(CPL.gl, CPL.sym)}.`),
    steps: fs.map((a) => step(`${a.t} Wie ändert sich die Kapazität?`, [wahl(rng, kapText(a.f), pickN(rng, kandidaten(a.f), 3).map((f) => ({ text: kapText(f), grund: kapGrund(f, a.f, a.t.includes(" und ")) })))],
      "Setze die Änderung in die Formel ein: Welche Größe steht im Zähler, welche im Nenner?", `Die Kapazität ändert sich um den Faktor ${faktorMath(a.f)}.`)),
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
      step("Welche Größe bleibt beim Einschieben des Dielektrikums konstant?", [wahl(rng, angeschlossen ? "Die Spannung $U$." : "Die Ladung $Q$.", [
        angeschlossen
          ? { text: "Die Ladung $Q$.", grund: "Die Quelle hält die Spannung fest; die Ladung kann nachfließen und wächst deshalb." }
          : { text: "Die Spannung $U$.", grund: "Ohne Quelle kann keine Ladung fließen: Die Ladung bleibt, die Spannung sinkt." },
        { text: "Die Kapazität $C$.", grund: "Das Dielektrikum vergrößert die Kapazität um den Faktor $\\varepsilon_{\\mathrm{r}}$." },
        { text: "Die Feldstärke $E$.", grund: "Das Dielektrikum verändert $U$ oder $Q$; $E$ folgt daraus und bleibt nicht in jedem Fall konstant." },
      ])],
        angeschlossen ? "Die Quelle hält ihre Spannung fest." : "Ohne Quelle kann keine Ladung zu- oder abfließen.", angeschlossen ? "Die Quelle hält die Spannung fest, die Ladung kann nachfließen." : "Ohne Verbindung bleibt die Ladung auf den Platten."),
      step(angeschlossen ? "Wie groß ist die Ladung auf den Platten mit Dielektrikum?" : "Wie groß ist die Spannung zwischen den Platten mit Dielektrikum?",
        [{ t: "groesse", draw: { gap: "groesse", answer: neu, unit: angeschlossen ? "nC" : "V", unitMode: "any", relTolerance: 0.02, label: angeschlossen ? "$Q =$" : "$U =$", units: angeschlossen ? ["nC", "µC", "pC", "V"] : ["V", "kV", "mV", "nC"] } }],
        `Die Kapazität wird ${er}-mal so groß. ${angeschlossen ? "Die Spannung bleibt gleich. Was folgt daraus für die Ladung?" : "Die Ladung bleibt gleich. Was folgt daraus für die Spannung?"}`,
        angeschlossen ? `$Q = ${er} \\cdot C_{0} \\cdot U_{0}$ ergibt ${sg(neu, "nC", "Q")}.` : `$U = \\frac{U_{0}}{${er}}$ ergibt ${sg(neu, "V", "U")}.`),
      step("Wie ändert sich die Feldstärke zwischen den Platten?", [wahl(rng, angeschlossen ? "Sie bleibt gleich, weil $U$ und $d$ gleich bleiben." : (er === 2 ? "Sie wird halbiert, weil $U$ auf die Hälfte sinkt." : `Sie sinkt auf $\\frac{1}{${er}}$, weil $U$ sinkt.`),
        [
          angeschlossen
            ? { text: `Sie wird ${er}-mal so groß wie ohne Dielektrikum.`, grund: "Bei konstanter Spannung und gleichem Abstand bleibt $E = \\frac{U}{d}$ gleich." }
            : { text: "Sie bleibt gleich, weil $d$ sich nicht ändert.", grund: "Die Spannung sinkt auf den $\\varepsilon_{\\mathrm{r}}$-ten Teil; bei gleichem Abstand sinkt auch $E$." },
          { text: "Sie verschwindet ganz, weil das Dielektrikum das Feld aufhebt.", grund: "Das Dielektrikum schwächt das Feld, hebt es aber nicht auf." },
          { text: "Sie hängt vom Dielektrikum nicht ab, weil nur $U$ zählt.", grund: "Das Dielektrikum verändert die Spannung oder die Ladung, je nachdem, was konstant bleibt." },
        ])],
        "Wie hängt die Feldstärke von Spannung und Plattenabstand ab?", angeschlossen ? "Bei konstanter Spannung und gleichem Abstand ändert sich $E$ nicht." : "Die Spannung sinkt auf den $\\varepsilon_{\\mathrm{r}}$-ten Teil, der Abstand bleibt: $E$ sinkt ebenso."),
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
  const grund: Record<string, string> = {
    abfall: aufladen ? "„Fällt exponentiell auf null.“ ist die Kurve beim Entladen: Beim Aufladen fließt der Strom anfangs am stärksten und fällt dann." : "„Fällt exponentiell auf null.“ passt nicht: Beim Entladen fließt der Strom in die andere Richtung; er fällt nicht von einem positiven Wert.",
    anstieg: "„Steigt von null an und nähert sich einem Höchstwert.“ stimmt nicht: Mit wachsender Ladung wird der Ladestrom kleiner.",
    negativ: aufladen ? "„Ist negativ und geht gegen null.“ stimmt nicht: Beim Aufladen fließt der Strom in Laderichtung, also positiv." : "„Ist negativ und geht gegen null.“ ist die Kurve beim Aufladen: Beim Entladen fließt der Strom in die andere Richtung.",
    linear: "„Fällt linear ab.“ stimmt nicht: Der Strom fällt exponentiell, nicht geradlinig.",
    konstant: "„Bleibt konstant.“ stimmt nicht: Der Strom hängt von der noch fehlenden Ladung ab.",
  };
  const mistakes = ids.flatMap((k, i) => (k === richtig ? [] : [{ option: i, message: grund[k]! }]));
  return {
    context: aufladen ? "Aufladen" : "Entladen", intro: intro(`${pick(rng, SZENEN_RC)} wird ${aufladen ? "über einen Widerstand aufgeladen" : "über einen Widerstand entladen"}. Als positive Stromrichtung gilt die Richtung des Ladestroms.`),
    steps: [step(`Welches Diagramm zeigt die Stromstärke $I$ (senkrechte Achse) in Abhängigkeit von der Zeit $t$ (waagerechte Achse) ${aufladen ? "beim Aufladen" : "beim Entladen"}?`,
      [{ t: "choice", options: optionen, answer: [ids.indexOf(richtig)], cards: ids.map((k) => karte([{ fn: KURVEN[k]!.fn }], k === "negativ" ? [-1.2, 0.4] : [-0.2, 1.2])), mistakes } as Content],
      aufladen ? "Am Anfang fließt der größte Strom, dann füllt sich der Kondensator und der Strom wird schwächer." : "Beim Entladen fließt der Strom in die andere Richtung, und er wird immer schwächer.",
      aufladen ? "Beim Aufladen ist der Strom am Anfang am größten und nimmt exponentiell ab." : "Beim Entladen fließt der Strom entgegen der Laderichtung, anfangs am stärksten. Er nähert sich der Null.")],
  };
};
const VERLAUF_L2 = [
  { U0: 6, R: 3, I0: 2 }, { U0: 9, R: 3, I0: 3 }, { U0: 12, R: 3, I0: 4 }, { U0: 12, R: 4, I0: 3 },
  { U0: 6, R: 2, I0: 3 }, { U0: 10, R: 5, I0: 2 }, { U0: 8, R: 2, I0: 4 }, { U0: 15, R: 5, I0: 3 },
  { U0: 24, R: 6, I0: 4 }, { U0: 12, R: 2, I0: 6 }, { U0: 20, R: 4, I0: 5 },
];
const verlaufL2: Gen = (rng) => {
  const s = pick(rng, VERLAUF_L2);
  const aufladen = rng() < 0.5;
  const tau = pick(rng, [1, 1.5, 2, 2.5]);
  const diagramm: Content = { t: "coord", xMin: 0, xMax: 5, yMin: 0, yMax: Math.ceil(s.I0 * 1.4), xStep: 1, yStep: 1, xLabelEvery: 1, yLabelEvery: 1, xLabel: "t in s", yLabel: "I in mA", yNumbers: true, graphs: [{ fn: `${s.I0}*exp(-x/${tau})`, domain: [0, 5] }] };
  return {
    context: aufladen ? "Aufladen am Diagramm" : "Entladen am Diagramm",
    intro: intro(`Ein Kondensator wird über einen Widerstand von ${sg(s.R, "kΩ", "R")} ${aufladen ? "aufgeladen" : "entladen"}. Das Diagramm zeigt den Betrag der Stromstärke $I$ in Abhängigkeit von der Zeit $t$.`),
    steps: [
      step("Lies aus dem Diagramm den Anfangsstrom $I_{0}$ ab.", [diagramm, { t: "groesse", draw: { gap: "groesse", answer: s.I0, unit: "mA", unitMode: "any", relTolerance: 0.02, label: "$I_{0} =$", units: ["mA", "A", "µA"] } }],
        "Suche den Wert der Kurve bei $t = 0$.", `Bei $t = 0$ liest man $I_{0} = ${s.I0}\\,\\mathsf{mA}$ ab.`),
      step("Welche Formel verbindet den Anfangsstrom mit der Spannung und dem Widerstand?", [wahl(rng, "$U_{0} = I_{0} \\cdot R$", [
        { text: "$U_{0} = \\frac{I_{0}}{R}$", grund: "Die Spannung ist Strom mal Widerstand, nicht Strom durch Widerstand." },
        { text: "$U_{0} = \\frac{R}{I_{0}}$", grund: "Zähler und Nenner sind vertauscht: $I_{0}$ steht oben." },
        { text: "$U_{0} = I_{0} \\cdot R^{2}$", grund: "Der Widerstand steht nur in der ersten Potenz." },
      ])], "Wie hängen Spannung, Strom und Widerstand zusammen?", "Aus $I_{0} = \\frac{U_{0}}{R}$ folgt $U_{0} = I_{0} \\cdot R$."),
      step("Berechne die Spannung am Kondensator zu Beginn.", [{ t: "groesse", draw: { gap: "groesse", answer: s.U0, unit: "V", unitMode: "any", relTolerance: 0.02, label: "$U_{0} =$", units: ["V", "kV", "mV", "mA"] } }],
        "Setze den abgelesenen Strom und den Widerstand ein.", `$U_{0} = ${s.I0}\\,\\mathsf{mA} \\cdot ${s.R}\\,\\mathsf{k\\Omega} = ${s.U0}\\,\\mathsf{V}$.`),
    ],
  };
};
const kurveRC = (i0: number, tau: number, dashed = true) => ({ fn: `${i0}*exp(-x/${tau})`, dashed });
const VAR_RC = [
  { was: "Der Widerstand $R$ wird verdoppelt, die Kapazität $C$ bleibt gleich.", i0: 0.5, tau: 2 },
  { was: "Der Widerstand $R$ wird halbiert, die Kapazität $C$ bleibt gleich.", i0: 2, tau: 0.5 },
  { was: "Die Kapazität $C$ wird verdoppelt, der Widerstand $R$ bleibt gleich.", i0: 1, tau: 2 },
  { was: "Die Kapazität $C$ wird halbiert, der Widerstand $R$ bleibt gleich.", i0: 1, tau: 0.5 },
  { was: "Der Widerstand $R$ wird verdoppelt, die Kapazität $C$ wird ebenfalls verdoppelt.", i0: 0.5, tau: 4 },
  { was: "Der Widerstand $R$ wird halbiert, die Kapazität $C$ wird ebenfalls halbiert.", i0: 2, tau: 0.25 },
  { was: "Der Widerstand $R$ wird verdoppelt, die Kapazität $C$ wird halbiert.", i0: 0.5, tau: 1 },
  { was: "Der Widerstand $R$ wird halbiert, die Kapazität $C$ wird verdoppelt.", i0: 2, tau: 1 },
];
const verlaufL3: Gen = (rng) => {
  const v = pick(rng, VAR_RC);
  const aufladen = rng() < 0.5;
  const szene = pick(rng, ["Zeitgeber einer Blinkschaltung", "Blitzgerät einer Kamera", "Entstörkondensator", "Messschaltung im Labor", "Versuchsaufbau im Unterricht", "Ladeschaltung eines Kondensators"]);
  const opts = shuffled(rng, [v, ...pickN(rng, VAR_RC.filter((x) => x !== v), 3)]);
  return {
    context: szene, intro: intro(`In einem Kreis mit Widerstand und Kondensator (${szene}) ${aufladen ? "wird der Kondensator aufgeladen" : "wird der Kondensator entladen"}. Die durchgezogene Kurve zeigt den Betrag der Stromstärke $\\left|I\\right|$ in Abhängigkeit von der Zeit, die gestrichelte Kurve die Stromstärke nach einer Änderung.`),
    steps: [step(`${v.was} Welches Diagramm (1 bis 4) zeigt die gestrichelte Kurve?`,
      [{ t: "choice", options: ["1", "2", "3", "4"], answer: [opts.indexOf(v)], cards: opts.map((o) => karte([{ fn: "exp(-x)" }, kurveRC(o.i0, o.tau)], [0, 2.3])), mistakes: opts.flatMap((o, i) => (o === v ? [] : [{ option: i, message: `In diesem Diagramm gilt: ${o.was} Gefragt ist aber: ${v.was}` }])) } as Content],
      "Wie wirken sich Anfangsstrom und Zeitkonstante auf die gestrichelte Kurve aus?",
      `Anfangsstrom: Faktor ${de(v.i0)} gegenüber vorher, Zeitkonstante: Faktor ${de(v.tau)}.`)],
  };
};

// ---- kond-exponentiell
function expReihe(rng: Rng, stufe: 1 | 2 | 3): { a: ReturnType<typeof messreihe>; tau: number; I0: number } {
  const tau = pick(rng, [2, 4, 6, 8]);
  const I0 = pick(rng, [4, 5, 6, 7, 9, 10, 12, 15]);
  const xs = [0, 0.5, 1, 1.5, 2, 2.5].map((f) => f * tau);
  const kontext = pick(rng, [
    "Ein Kondensator wird über einen Widerstand entladen.",
    "Ein geladener Kondensator entlädt sich über einen Messwiderstand.",
    "Du entlädst einen Folienkondensator über einen großen Widerstand.",
    "Der Kondensator eines Zeitgebers entlädt sich über einen Widerstand.",
    "Im Netzteil entlädt sich ein Kondensator über einen Entladewiderstand.",
    "Im Praktikum entlädt sich ein Kondensator über einen Messwiderstand.",
    "Ein Elektrolytkondensator entlädt sich über einen Widerstand.",
  ]);
  const spec: MessreiheSpec = {
    aufgabe: `${kontext} Du misst in gleichen Abständen die Stromstärke. Bestimme aus den Messwerten die Zeitkonstante der Entladung.`,
    stufe, x: { symbol: "t", name: "Zeit", einheit: "s" }, y: { symbol: "I", name: "Stromstärke", einheit: "mA" },
    xs, modell: "exponentiell", params: [I0, -1 / tau], steigung: { einheit: "1/s", units: ["1/s", "s", "mA", "mA/s"] },
    ergebnis: { symbol: "τ", name: "Zeitkonstante", einheit: "s", aus: (m) => -1 / m, formel: "$\\tau = -\\frac{1}{m}$" },
    deutung: {
      frage: "Was bedeutet die Steigung von $\\ln(I)$ gegen $t$?",
      richtig: "Die Steigung ist der negative Kehrwert der Zeitkonstante.",
      falsch: [
        { text: "Die Steigung ist die Stromstärke am Anfang der Entladung.", grund: "Die Steigung hat die Einheit $\\frac{1}{\\mathsf{s}}$, eine Stromstärke hat die Einheit $\\mathsf{mA}$." },
        { text: "Die Steigung ist die Spannung am Kondensator.", grund: "Die Steigung hat die Einheit $\\frac{1}{\\mathsf{s}}$, eine Spannung hat die Einheit $\\mathsf{V}$." },
        { text: "Die Steigung ist die Ladung, die den Kondensator verlässt.", grund: "Die Steigung hat die Einheit $\\frac{1}{\\mathsf{s}}$, eine Ladung hat die Einheit $\\mathsf{C}$." },
      ],
    },
  };
  const a0 = messreihe(spec, rng);
  // Die richtige Option bleibt kurz (Leitlinie 24); die volle Deutung steht im Lösungsweg.
  const a = { ...a0, steps: a0.steps.map((s) => (s.instruction === spec.deutung.frage ? { ...s, explanation: `${spec.deutung.richtig} Je steiler die Gerade fällt, desto schneller entlädt sich der Kondensator.` } : s)) };
  return { a, tau, I0 };
}
const expL = (stufe: 1 | 2 | 3): Gen => (rng) => {
  const { a } = expReihe(rng, stufe);
  return { intro: a.intro, steps: [...a.steps], context: "Entladekurve" };
};

// ---- kond-rc-abhaengigkeit
const rcSatz = (rng: Rng): { satz: (string | ReturnType<typeof selectGap>)[]; erkl: string } => {
  const groesse = pick(rng, ["R", "C"] as const);
  const vorgang = pick(rng, ["lädt sich der Kondensator", "entlädt sich der Kondensator"]);
  const gross = rng() < 0.5;
  const artikel = groesse === "R" ? "der" : "die";
  const name = groesse === "R" ? "Widerstand $R$" : "Kapazität $C$";
  const richtig = gross ? "langsamer" : "schneller";
  const falsch = gross ? "schneller" : "langsamer";
  return { satz: [`Je ${gross ? "größer" : "kleiner"} ${artikel} ${name}, desto `, selectGap(rng, richtig, [falsch]), ` ${vorgang}.`], erkl: `Die Zeitkonstante $\\tau = R \\cdot C$ ist ${gross ? "größer" : "kleiner"}: Der Vorgang läuft ${richtig} ab.` };
};
const rcL1: Gen = (rng) => {
  const s1 = rcSatz(rng), s2 = rcSatz(rng);
  const anf = rng() < 0.5;
  return {
    context: "je-desto", intro: intro("Ein Kondensator wird über einen Widerstand geladen oder entladen. Die Zeitkonstante ist $\\tau = R \\cdot C$."),
    steps: [
      step("Ergänze den Satz.", [{ t: "text", parts: s1.satz as never }], "Wie hängt die Dauer des Vorgangs von Widerstand und Kapazität ab?", s1.erkl),
      step(anf ? "Ergänze den Satz." : "Ergänze den zweiten Satz.", [{ t: "text", parts: s2.satz as never }], "Wie hängt die Dauer des Vorgangs von Widerstand und Kapazität ab?", s2.erkl),
      step("Der Widerstand wird größer, die Quellenspannung bleibt gleich. Was gilt für den Strom im ersten Moment?", [{ t: "text", parts: ["Der Anfangsstrom wird ", selectGap(rng, "kleiner", ["größer"]), "."] }], "Wie hängt der Strom im ersten Moment von der Quellenspannung und dem Widerstand ab?", "Bei größerem $R$ ist $I_{0} = \\frac{U}{R}$ kleiner."),
    ],
  };
};
const TAU: Rel = { gl: "τ = R · C", links: "τ", rechts: "R*C", sym: ["τ", "R", "C"], loes: { R: "τ/C", C: "τ/R" },
  falsch: [{ gleichung: "τ = R : C", grund: "Die Zeitkonstante ist das Produkt aus Widerstand und Kapazität." }, { gleichung: "τ = C : R", grund: "Die Zeitkonstante ist das Produkt aus Widerstand und Kapazität." }, { gleichung: "R = τ · C", grund: "Es gilt $\\tau = R \\cdot C$. Musst du zum Umstellen nach $R$ malnehmen oder teilen?" }] };
const rcL2: Gen = (rng) => {
  const Rk = pick(rng, [2, 5, 10, 20, 50, 100]);
  const C = pick(rng, [1, 2, 5, 10, 20, 50, 100]);
  const nachC = rng() < 0.3;
  if (nachC) {
    const tau = Rk * C;
    return gg(rng, { rel: TAU, ziel: "C", vals: { τ: [tau, "ms"], R: [Rk, "kΩ"] }, stufe: 2, einheit: "µF", units: ["µF", "nF", "F", "ms"], context: "C aus τ", namen: { τ: "Zeitkonstante", R: "Widerstand", C: "Kapazität" },
      aufgabe: `Ein RC-Glied soll die Zeitkonstante ${sg(tau, "ms", "τ")} haben. Der Widerstand beträgt ${sg(Rk, "kΩ", "R")}. Welche Kapazität ist nötig?`, antwort: "Nötig ist eine Kapazität von {wert}." });
  }
  return gg(rng, { rel: TAU, ziel: "τ", vals: { R: [Rk, "kΩ"], C: [C, "µF"] }, stufe: 2, einheit: "ms", units: ["ms", "s", "µs", "kΩ"], context: "τ berechnen", namen: { τ: "Zeitkonstante", R: "Widerstand", C: "Kapazität" },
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
      step("Passt die gemessene Halbwertszeit zur Rechnung?", [wahl(rng, passt ? "Ja, sie weicht nur wenige Prozent ab." : "Nein, sie weicht um mehr als 20 % ab.",
        [
          { text: passt ? "Nein, sie weicht um mehr als 20 % ab." : "Ja, sie stimmt im Rahmen der Messunsicherheit.", grund: passt ? "Die Abweichung liegt hier bei wenigen Prozent, das ist innerhalb der Messunsicherheit." : "Die Abweichung liegt über 20 %, das ist mehr als die übliche Messunsicherheit." },
          { text: "Das lässt sich mit diesen Angaben nicht beurteilen.", grund: "Du hast beide Werte: Vergleiche die relative Abweichung." },
          { text: passt ? "Ja, aber nur weil $R$ und $C$ zufällig passen." : "Nein, die Messung ist sicher falsch.", grund: passt ? "Die Übereinstimmung folgt aus $T_{\\frac{1}{2}} = \\ln(2) \\cdot R \\cdot C$, nicht aus Zufall." : "Eine einzelne Abweichung zeigt noch keinen Fehler; entscheidend ist die Größe der Abweichung." },
        ])],
        "Berechne die Abweichung: Unterschied geteilt durch den berechneten Wert.", `Berechnet ${de(T)} s, gemessen ${de(gemessen)} s: Abweichung etwa ${de(Math.round(Math.abs(gemessen - T) / T * 100))} %.`),
    ],
  };
};

const rcSimFrei: Gen = (rng) => {
  const roh = simRc(rng);
  const frei = (content: Content[]) => content.map((c) => (c.t === "sim" ? { ...c, gesperrt: [] } : c));
  return {
    ...roh,
    intro: frei(roh.intro),
    steps: roh.steps.map((s) => ({ ...s, content: frei(s.content) })),
  };
};

// ---- kond-ladung-flaeche
const ladFl = (stufe: 1 | 2 | 3): Gen => (rng) => {
  if (stufe < 3) {
    const arten = [{ xe: "s", ye: "mA", qe: "mC", xs: [1, 2], ys: [10, 20, 50] }, { xe: "ms", ye: "mA", qe: "µC", xs: [1, 2, 5], ys: [10, 20, 50] }, { xe: "s", ye: "A", qe: "C", xs: [1, 2], ys: [0.5, 1] }];
    const a = pick(rng, arten);
    const spec: SteigungFlaecheSpec = {
      aufgabe: `Das Diagramm zeigt den Ladestrom eines Kondensators. ${stufe === 1 ? "" : "Der Strom steigt beim Einschalten an und bleibt dann konstant."}`,
      stufe, art: "flaeche", x: { symbol: "t", name: "Zeit", einheit: a.xe, schritt: pick(rng, a.xs) }, y: { symbol: "I", name: "Stromstärke", einheit: a.ye, schritt: pick(rng, a.ys) },
      ergebnis: { symbol: "Q", name: "Ladung", einheit: a.qe, units: [a.qe, "C", a.ye, a.xe, "V"].filter((u, i, l) => l.indexOf(u) === i) },
      deutung: { richtig: "Die Fläche ist die Ladung.", falsch: [
        { text: "Die Fläche ist die Spannung am Kondensator.", grund: "Die Fläche hat die Einheit einer Ladung, zum Beispiel C, nicht die Einheit V." },
        { text: "Die Fläche ist die Kapazität des Kondensators.", grund: "Die Kapazität ist Ladung je Spannung; die Fläche allein ergibt die Ladung." },
        { text: "Die Fläche ist der Widerstand im Kreis.", grund: "Der Widerstand hat die Einheit Ohm; die Fläche hat die Einheit einer Ladung." },
      ] },
    };
    const r = steigungFlaeche(spec, rng);
    // Die richtige Option bleibt kurz (Leitlinie 24); die volle Deutung steht im Lösungsweg.
    r.steps[0] = { ...r.steps[0]!, explanation: "Die Fläche unter dem I-t-Diagramm ist die geflossene Ladung: $Q = I \\cdot t$." };
    // Der Aufgabentext nennt den Verlauf, den die gewürfelte Form tatsächlich zeigt.
    if (stufe === 1) {
      const verlauf = r.gesamtForm === "rechteck" ? "Der Strom ist während der Zeit konstant." : "Der Strom steigt während der Zeit gleichmäßig an.";
      r.intro = [{ t: "text", parts: [`Das Diagramm zeigt den Ladestrom eines Kondensators. ${verlauf}`] }];
    }
    const steps = [...r.steps];
    if (stufe === 2) {
      const tab = steps[1], sum = steps[2];
      if (tab && sum) {
        steps.splice(1, 2, {
          ...tab,
          instruction: `${tab.instruction} Trage auch die gesamte Fläche unter dem Graphen ein.`,
          content: [...tab.content, ...sum.content.filter((c) => c.t === "groesse")],
          explanation: `${tab.explanation} ${sum.explanation}`,
        });
      }
    }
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
      step("Die Fläche unter der Messkurve ist kleiner als $C \\cdot U$. Wie erklärst du das?", [wahl(rng, "Die Messung endet, bevor der Kondensator ganz geladen ist.",
        [{ text: "Der Kondensator gibt während des Ladens Ladung ab.", grund: "Der Kondensator speichert alles, was auf ihn fließt." }, { text: "Das Trapez ist immer genau richtig, der Unterschied ist ein Messfehler.", grund: "Der Stromverlauf ist gekrümmt. Wichtiger ist aber, dass die Messung früher endet." }, { text: "Die Spannung der Quelle sinkt beim Laden.", grund: "Die Quelle hält ihre Spannung. Der Strom sinkt, weil der Kondensator schon geladen ist." }])],
        "Wie lange wurde gemessen im Vergleich zur Zeitkonstante $\\tau$?", `Gemessen wird nur bis ${sg(rund(ts[5]!, 3), "s")}, das ist ${de(rund(ts[5]! / tau, 2))}-mal die Zeitkonstante. Der Strom ist dann noch nicht null; ein Rest der Ladung fließt erst später.`),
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
  { einsatz: "Kopplung zwischen zwei Verstärkerstufen", eig: "Er lässt Wechselspannung durch und sperrt den Gleichanteil." },
  { einsatz: "Entstörung an einem Schalter", eig: "Er nimmt beim Schalten entstehende Spannungsspitzen auf." },
];
const technikL1: Gen = (rng) => {
  const p = pickN(rng, TECHNIK, 4);
  return { context: "Einsatz zuordnen", intro: intro("Kondensatoren werden in vielen Geräten eingesetzt."),
    steps: [step("Ordne jedem Gerät die Eigenschaft des Kondensators zu, auf der der Einsatz beruht.", [zuordnen(rng, p.map((x) => ({ links: x.einsatz, rechts: x.eig })), pickN(rng, TECHNIK.filter((x) => !p.includes(x)), 1).map((x) => x.eig))],
      "Überlege, was der Kondensator in diesem Gerät tut: speichern, ausgleichen, zeitlich steuern oder messen?", p.map((x) => `${x.einsatz}: ${x.eig}`).join(" "))] };
};
const TECHNIK_2: Frage[] = [
  { f: "Warum kann ein Blitzgerät einen Kondensator verwenden und nicht direkt die Batterie?", r: "Der Kondensator gibt gespeicherte Ladung in kurzer Zeit ab und liefert so einen großen Stromstoß.", w: [
    { text: "Der Kondensator erzeugt zusätzliche Energie und verstärkt den Strom der Batterie, damit das Licht heller wird.", grund: "Energie wird nicht erzeugt, sondern nur gespeichert und wieder abgegeben; Strom verstärkt er auch nicht." },
    { text: "Die Batterie darf nicht entladen werden, weil sie sonst dauerhaft Schaden nimmt.", grund: "Die Batterie wird entladen; der Kondensator liefert nur den kurzen, großen Stromstoß." },
    { text: "Der Kondensator macht das Licht heller, weil er den Strom dauerhaft verstärkt.", grund: "Ein Kondensator verstärkt keinen Strom. Er speichert Ladung und gibt sie schnell ab." },
  ], h: "Die Stromstärke ist Ladung durch Zeit.", e: "Der Kondensator speichert Ladung langsam und gibt sie schnell ab. So entsteht kurzzeitig eine große Stromstärke." },
  { f: "Im Netzteil steht hinter dem Gleichrichter ein großer Kondensator. Warum?", r: "Er nimmt bei hoher Spannung Ladung auf und gibt sie bei sinkender Spannung wieder ab.", w: [
    { text: "Er erhöht die Spannung auf das Doppelte und wandelt dabei den Gleichstrom in Wechselstrom um.", grund: "Ein Kondensator ist kein Transformator; er erhöht keine Spannung und wandelt keinen Strom um." },
    { text: "Er verwandelt Gleichstrom in Wechselstrom.", grund: "Das macht ein Wechselrichter, nicht ein Kondensator." },
    { text: "Er schützt vor Blitzeinschlag.", grund: "Dafür gibt es Überspannungsschutz; hier geht es um die Schwankung der Gleichspannung." },
  ], h: "Die Spannung nach dem Gleichrichter schwankt.", e: "Der Kondensator gleicht die Spannungsschwankungen aus." },
  { f: "Ein Touchscreen reagiert auf Fingerberührung. Welche Größe ändert sich dabei?", r: "Die Kapazität an der berührten Stelle.", w: [
    { text: "Die Induktivität des Metallrahmens um den Bildschirm herum.", grund: "Der Rahmen ist keine Spule; der Finger verändert die Kapazität." },
    { text: "Die Spannung der Batterie.", grund: "Die Batteriespannung bleibt konstant; gemessen wird die Kapazitätsänderung." },
    { text: "Der Widerstand der Glasscheibe.", grund: "Glas leitet kaum; der Finger verändert die Kapazität." },
  ], h: "Der Finger ist ein Leiter in der Nähe der Elektroden.", e: "Der Finger bildet mit der Elektrode einen zusätzlichen Kondensator, die Kapazität ändert sich." },
  { f: "Ein Zeitgeber soll nach etwa 10 Sekunden schalten. Welche Größen legst du fest?", r: "Widerstand und Kapazität, denn die Zeitkonstante ist $\\tau = R \\cdot C$.", w: [
    { text: "Nur die Spannung der Quelle, denn sie bestimmt die Ladungsmenge auf den Platten.", grund: "Die Spannung beeinflusst die Zeitkonstante nicht." },
    { text: "Nur den Plattenabstand.", grund: "Der Plattenabstand ändert die Kapazität, aber die Zeit hängt von $R$ und $C$ ab." },
    { text: "Nur die Länge der Leitungen.", grund: "Die Leitungslänge ändert die Zeitkonstante nicht." },
  ], h: "Welche Größen bestimmen den Verlauf des Ladevorgangs?", e: "Die Zeitkonstante $\\tau = R \\cdot C$ legt fest, wie lange das Laden dauert." },
  { f: "Warum ist ein Defibrillator mit einem Kondensator ausgestattet?", r: "Er speichert die Energie und gibt sie in einem kurzen Stromstoß ab.", w: [
    { text: "Er hält die Spannung dauerhaft konstant und verhindert so Schwankungen im Herzen.", grund: "Beim Defibrillator wird die Energie in einem kurzen Stoß abgegeben, nicht dauerhaft gehalten." },
    { text: "Er erzeugt den Herzschlag selbst.", grund: "Der Kondensator gibt nur Energie ab; den Herzschlag regt der Stromstoß an." },
    { text: "Er schirmt den Patienten ab.", grund: "Abschirmen ist keine Aufgabe des Kondensators." },
  ], h: "Die Energie muss in wenigen Millisekunden fließen.", e: "Im Kondensator steckt die Energie $W = \\frac{1}{2} \\cdot C \\cdot U^{2}$. Sie wird in einem Stoß abgegeben." },
  { f: "Warum werden Kondensatoren in Computern nahe am Prozessor platziert?", r: "Sie liefern bei plötzlichem Strombedarf kurzzeitig Ladung.", w: [
    { text: "Sie speichern die Daten dauerhaft und halten sie auch ohne Strom verfügbar.", grund: "Dauerhaft speichert der Flash-Speicher; der Kondensator hält nur kurz Ladung." },
    { text: "Sie kühlen den Prozessor.", grund: "Kühlen übernimmt der Kühlkörper, nicht der Kondensator." },
    { text: "Sie erzeugen den Takt.", grund: "Den Takt erzeugt ein Quarz oder ein Taktgeber." },
  ], h: "Der Strombedarf ändert sich in Bruchteilen von Mikrosekunden.", e: "Der Kondensator wirkt als schneller, kleiner Ladungsspeicher." },
  { f: "Warum verwendet ein Kondensatormikrofon einen Kondensator?", r: "Schall verändert den Plattenabstand und damit die Kapazität.", w: [
    { text: "Schall erzeugt Wärme im Kondensator und verändert dadurch die Spannung.", grund: "Die Wärme ist zu klein; gemessen wird die Kapazitätsänderung." },
    { text: "Schall lädt den Kondensator auf.", grund: "Aufgeladen wird er von einer Quelle; der Schall ändert den Abstand." },
    { text: "Schall vergrößert die Plattenfläche.", grund: "Die Fläche bleibt gleich; der Schall bewegt eine Platte." },
  ], h: "Was ändert der Schall an den Platten?", e: "Der Schall bewegt eine Platte. Der Abstand und damit die Kapazität ändern sich." },
  { f: "Warum kann ein Kondensator Energie speichern, ein Widerstand aber nicht?", r: "Die Energie steckt im elektrischen Feld zwischen den Platten.", w: [
    { text: "Ein Widerstand speichert Ladung, die er später wieder an den Stromkreis abgibt.", grund: "Ladung wird auf den Platten des Kondensators gespeichert, nicht im Widerstand." },
    { text: "Ein Widerstand speichert Strom.", grund: "Strom ist kein Stoff und wird nicht gespeichert." },
    { text: "Ein Widerstand speichert Wärme.", grund: "Wärme wird abgegeben, nicht gespeichert." },
  ], h: "Wo steckt die Energie im Kondensator?", e: "Die Energie steckt im elektrischen Feld zwischen den Platten." },
];
const TECHNIK_3: Frage[] = [
  { f: "Ein Zeitgeber soll nach etwa $10\\,\\mathsf{s}$ schalten. Welche Kombination aus Widerstand und Kapazität passt?", r: "$R = 100\\,\\mathsf{k\\Omega}$ und $C = 100\\,\\mathsf{\\mu F}$", w: [
    { text: "$R = 100\\,\\mathsf{k\\Omega}$ und $C = 1000\\,\\mathsf{\\mu F}$", grund: "Dann ist $\\tau = 100\\,\\mathsf{s}$, also zehnmal zu lang." },
    { text: "$R = 10\\,\\mathsf{k\\Omega}$ und $C = 100\\,\\mathsf{\\mu F}$", grund: "Dann ist $\\tau = 1\\,\\mathsf{s}$, also viel zu kurz." },
    { text: "$R = 1\\,\\mathsf{M\\Omega}$ und $C = 1000\\,\\mathsf{\\mu F}$", grund: "Dann ist $\\tau = 1000\\,\\mathsf{s}$, also viel zu lang." },
  ], h: "Rechne für jede Kombination die Zeitkonstante aus. Welche ergibt etwa $10\\,\\mathsf{s}$?", e: "$100\\,\\mathsf{k\\Omega} \\cdot 100\\,\\mathsf{\\mu F} = 10\\,\\mathsf{s}$." },
  { f: "Die Gleichspannung im Netzteil schwankt zu stark. Was vergrößerst du?", r: "Die Kapazität des Glättungskondensators.", w: [
    { text: "Den Widerstand der Zuleitung zum Netzteil, damit weniger Strom fließt.", grund: "Ein größerer Widerstand verschlechtert die Glättung, weil weniger Ladung nachfließen kann." },
    { text: "Die Frequenz des Transformators.", grund: "Die Netzfrequenz ist vorgegeben und lässt sich nicht einfach erhöhen." },
    { text: "Den Stromverbrauch des Geräts.", grund: "Mehr Verbrauch vergrößert die Schwankung, statt sie zu verkleinern." },
  ], h: "Wie viel Ladung kann der Kondensator bei einer Schwankung aufnehmen?", e: "Mehr Kapazität speichert mehr Ladung und hält die Spannung besser." },
  { f: "Ein Blitzgerät soll viel Energie in sehr kurzer Zeit abgeben. Welches Bauteil wählst du?", r: "Einen Elektrolytkondensator mit großer Kapazität.", w: [
    { text: "Einen Keramikkondensator mit kleiner Kapazität, weil er schneller umlädt.", grund: "Kleine Kapazität speichert bei gleicher Spannung zu wenig Energie." },
    { text: "Einen Widerstand mit großem Wert.", grund: "Ein Widerstand speichert keine Energie." },
    { text: "Eine Spule mit wenigen Windungen.", grund: "Eine Spule speichert magnetische Energie, nicht die Ladung für den Blitz." },
  ], h: "Welche Größe bestimmt die gespeicherte Energie?", e: "Mit $W = \\frac{1}{2} \\cdot C \\cdot U^{2}$ speichert eine große Kapazität viel Energie." },
  { f: "Ein Defibrillator soll $200\\,\\mathsf{J}$ bei $2000\\,\\mathsf{V}$ speichern. Welche Kapazität ist nötig?", r: "$100\\,\\mathsf{\\mu F}$", w: [
    { text: "$50\\,\\mathsf{\\mu F}$", grund: "Damit sind es nur $100\\,\\mathsf{J}$; die Formel liefert $C = \\frac{2 \\cdot W}{U^{2}}$." },
    { text: "$1000\\,\\mathsf{\\mu F}$", grund: "Damit sind es $2000\\,\\mathsf{J}$, also zehnmal zu viel." },
    { text: "$10\\,\\mathsf{\\mu F}$", grund: "Damit sind es nur $20\\,\\mathsf{J}$." },
  ], h: "Rechne mit der Energie des Kondensators und löse nach der Kapazität auf.", e: "$C = \\frac{2 \\cdot 200\\,\\mathsf{J}}{(2000\\,\\mathsf{V})^{2}} = 100\\,\\mathsf{\\mu F}$." },
  { f: "Eine Touchscreen-Elektronik soll eine Fingerberührung erkennen. Was wertet sie aus?", r: "Die Änderung der Kapazität an der berührten Stelle.", w: [
    { text: "Die Änderung des Widerstands der Glasscheibe an der berührten Stelle.", grund: "Glas leitet kaum; der Finger verändert die Kapazität." },
    { text: "Die Änderung der Batteriespannung.", grund: "Die Batteriespannung bleibt konstant." },
    { text: "Die Änderung der Helligkeit des Bildschirms.", grund: "Der Finger ändert die Kapazität, nicht die Helligkeit." },
  ], h: "Was bildet der Finger mit den Elektroden?", e: "Der Finger bildet einen zusätzlichen Kondensator. Die Elektronik misst die Kapazitätsänderung." },
  { f: "Ein Tiefpass soll schnelle Spannungsschwankungen dämpfen. Wie legst du ihn aus?", r: "Mit einer großen Zeitkonstante $\\tau = R \\cdot C$.", w: [
    { text: "Nur mit einem Kondensator, ohne Widerstand, damit er sich sofort umlädt.", grund: "Ohne Widerstand lädt sich der Kondensator sofort um." },
    { text: "Mit einer kleinen Zeitkonstante.", grund: "Dann folgt die Ausgangsspannung auch schnellen Änderungen." },
    { text: "Nur mit einem Widerstand, ohne Kondensator.", grund: "Ohne Kondensator gibt es keine Zeitkonstante und keine Glättung." },
  ], h: "Wie lange dauert es, bis sich der Kondensator umlädt?", e: "Eine große Zeitkonstante lässt nur langsame Änderungen durch." },
  { f: "Ein Kondensator im Netzteil soll nach dem Ausschalten schnell entladen sein. Was wählst du?", r: "Einen kleinen Entladewiderstand.", w: [
    { text: "Einen großen Entladewiderstand, damit die Ladung langsam abfließt.", grund: "Ein großer Widerstand ergibt eine große Zeitkonstante; die Entladung dauert länger." },
    { text: "Gar keinen Entladewiderstand.", grund: "Ohne Widerstand bleibt die Ladung auf dem Kondensator." },
    { text: "Eine größere Kapazität.", grund: "Mehr Kapazität verlängert die Entladung." },
  ], h: "Wie hängt die Dauer von $R$ und $C$ ab?", e: "Kleines $R$ und kleines $C$ ergeben eine kleine Zeitkonstante." },
  { f: "Welche Änderung verdoppelt die in einem Kondensator gespeicherte Energie?", r: "Die Spannung um den Faktor $\\sqrt{2}$ erhöhen.", w: [
    { text: "Die Spannung verdoppeln, weil die Energie dann doppelt so groß wird.", grund: "Dann wird die Energie viermal so groß, denn $U$ steht im Quadrat." },
    { text: "Die Kapazität halbieren.", grund: "Dann halbiert sich die Energie." },
    { text: "Den Widerstand verdoppeln.", grund: "Der Widerstand ändert die gespeicherte Energie nicht." },
  ], h: "Die Energie hängt quadratisch von $U$ ab.", e: "$W = \\frac{1}{2} \\cdot C \\cdot U^{2}$: Der Faktor $\\sqrt{2}$ im Quadrat ergibt 2." },
];

// ---- kond-energie
const kondEnergieL1: Gen = (rng) => {
  const C = pick(rng, [0.1, 0.22, 0.47, 1, 2.2, 4.7]), U = pick(rng, [5, 6, 9, 12, 24]);
  return gg(rng, { rel: R.WCU, ziel: "W", vals: { C: [C, "mF"], U: [U, "V"] }, stufe: 1, einheit: "mJ", units: ["mJ", "J", "µJ", "V"], context: "W aus C und U", namen: { W: "gespeicherte Energie" },
    aufgabe: `Ein Kondensator mit ${sg(C, "mF", "C")} ist auf ${sg(U, "V", "U")} geladen. Wie viel Energie ist in ihm gespeichert?`, antwort: "Im Kondensator sind {wert} gespeichert.", zusammen: true, antwortsatz: true });
};
const WENIG = [
  { t: "Die Spannung wird verdoppelt (Kapazität gleich).", f: 4 }, { t: "Die Spannung wird verdreifacht (Kapazität gleich).", f: 9 }, { t: "Die Spannung wird halbiert (Kapazität gleich).", f: 0.25 },
  { t: "Die Kapazität wird verdoppelt (Spannung gleich).", f: 2 }, { t: "Die Kapazität wird halbiert (Spannung gleich).", f: 0.5 }, { t: "Spannung und Kapazität werden beide verdoppelt.", f: 8 },
  { t: "Die Spannung wird verdoppelt, die Kapazität halbiert.", f: 2 }, { t: "Die Spannung wird auf ein Drittel verkleinert (Kapazität gleich).", f: 1 / 9 },
];
const wFaktorText = (f: number) => {
  const x = rund(f, 4);
  if (x === 1) return "Die Energie bleibt gleich.";
  if (x > 1) return `Die Energie wird ${de(x)}-mal so groß.`;
  const kehr = 1 / f;
  const n = Math.round(kehr);
  if (Math.abs(kehr - n) < 0.01) {
    if (n === 2) return "Die Energie halbiert sich.";
    return `Die Energie sinkt auf ${bruchPhrase(n)}.`;
  }
  return `Die Energie sinkt auf das ${de(x)}-Fache.`;
};
const wGrund = (falsch: number, richtig: number, beide: boolean): string => {
  if (Math.abs(falsch - 1) < 1e-9) return beide ? "Die beiden Änderungen heben sich nicht auf: $C$ und $U$ wirken beide." : "Nur eine Größe ändert sich: Dann bleibt die Energie nicht gleich.";
  if (Math.abs(falsch - 1 / richtig) < 1e-9) return "Die Richtung ist vertauscht: $C$ und $U$ stehen im Zähler. Wird eine von ihnen kleiner, wird auch die Energie kleiner, und umgekehrt.";
  if (Math.abs(falsch - richtig * richtig) < 1e-9) return "Hier wurde der Faktor ein zweites Mal quadriert. Prüfe, ob die geänderte Größe im Quadrat steht.";
  if (Math.abs(falsch - 1 / (richtig * richtig)) < 1e-9) return "Hier ist die Richtung vertauscht und der Faktor zusätzlich quadriert. Prüfe, in welche Richtung sich $C$ oder $U$ ändert.";
  return `Die Aussage „${wFaktorText(falsch).replace(/\.$/, "")}“ folgt nicht aus $W = \\frac{1}{2} \\cdot C \\cdot U^{2}$: Prüfe, welche Größe sich ändert und ob sie im Quadrat steht.`;
};
const kondEnergieL2: Gen = (rng) => {
  const fs = pickN(rng, WENIG, 2);
  // Distraktoren aus dem gewürfelten Faktor: 1/f, f², 1/f² und 1; Ersatz nur, wenn
  // daraus weniger als drei folgen (zum Beispiel f = 1).
  const kandidaten = (f: number): number[] => {
    const ausF = [1 / f, f * f, 1 / (f * f), 1];
    const ersatz = [2, 0.5, 4, 0.25];
    const out: number[] = [];
    const texte = new Set<string>();
    const add = (x: number) => {
      if (!(x > 0) || Math.abs(x - f) < 1e-9) return;
      const text = wFaktorText(x);
      if (texte.has(text)) return;
      texte.add(text);
      out.push(x);
    };
    ausF.forEach(add);
    for (const x of ersatz) if (out.length < 3) add(x);
    return out;
  };
  return { context: "Faktoren", intro: intro(`Die Energie eines Kondensators ist ${gleichungMath(R.WCU!.gl, R.WCU!.sym)}.`),
    steps: fs.map((a) => step(`${a.t} Wie ändert sich die gespeicherte Energie?`, [wahl(rng, wFaktorText(a.f), pickN(rng, kandidaten(a.f), 3).map((f) => ({ text: wFaktorText(f), grund: wGrund(f, a.f, a.t.includes(" und ")) })))],
      "Setze die Änderung in $W = \\frac{1}{2} \\cdot C \\cdot U^{2}$ ein. Die Spannung steht im Quadrat.", `Die Energie ändert sich um den Faktor ${faktorMath(a.f)}.`)) };
};
const kondEnergieL3: Gen = (rng) => {
  const fall = pick(rng, [
    { n: "Blitzgerät einer Kamera", wo: "Im Blitzgerät einer Kamera", C: pick(rng, [100, 150, 200, 300]), cf: 1e-6, U: pick(rng, [250, 300, 330, 400]), tms: pick(rng, [1, 2]) },
    { n: "Defibrillator", wo: "In einem Defibrillator", C: pick(rng, [50, 100, 150]), cf: 1e-6, U: pick(rng, [1500, 2000, 2500]), tms: pick(rng, [5, 10]) },
    { n: "Elektrozaun", wo: "In einem Elektrozaun", C: pick(rng, [20, 50, 100]), cf: 1e-9, U: pick(rng, [2000, 5000, 8000]), tms: pick(rng, [0.5, 1]) },
  ]);
  const W = rund(fall.C * fall.cf * fall.U ** 2 / 2, 3);
  const P = W / (fall.tms * 1e-3);
  const pEinheit = P >= 1000 ? "kW" : "W";
  const pWert = rund(P >= 1000 ? P / 1000 : P, 3);
  const cEinheit = fall.cf === 1e-9 ? "nF" : "µF";
  return {
    context: fall.n, intro: intro(`${fall.wo} speichert ein Kondensator mit ${sg(fall.C, cEinheit, "C")} bei ${sg(fall.U, "V", "U")} Energie und gibt sie in ${sg(fall.tms, "ms", "t")} ab.`),
    steps: [
      step("Wie viel Energie ist gespeichert?", [{ t: "groesse", draw: { gap: "groesse", answer: W, unit: "J", unitMode: "any", relTolerance: 0.02, label: "$W =$", units: ["J", "kJ", "mJ", "W"] } }],
        "Rechne die Kapazität zuerst in Farad um. In welcher Einheit erscheint die Energie?", `$W = \\frac{1}{2} \\cdot ${de(fall.C)}\\,\\mathsf{${fall.cf === 1e-9 ? "nF" : "\\mu F"}} \\cdot (${fall.U}\\,\\mathsf{V})^{2}$ ergibt ${sg(W, "J", "W")}.`),
      step("Es gilt $P = \\frac{W}{t}$. Wie groß ist die mittlere Leistung beim Entladen?", [{ t: "groesse", draw: { gap: "groesse", answer: pWert, unit: pEinheit, unitMode: "any", relTolerance: 0.03, label: "$P =$", units: ["kW", "W", "MW", "J"] } }],
        "Teile die Energie durch die Zeit. Rechne die Zeit zuerst in Sekunden um: Welche Leistung ergibt sich?", `$P = \\frac{${de(W)}\\,\\mathsf{J}}{${de(fall.tms)}\\,\\mathsf{ms}}$ ergibt ${sg(pWert, pEinheit, "P")}.`,
        { keyInstruction: "Wie groß ist die mittlere Leistung beim Entladen? Es gilt $P = \\frac{W}{t}$." }),
    ],
  };
};

// ---- kond-energie-herleitung
const HERL_FELD: { kontext: string[]; voraussetzung: string; h: Omit<Herleitung, "aufgabe" | "context"> }[] = [
  { kontext: ["Ein Kondensator wird auf die Spannung $U$ geladen.", "Du lädst einen Plattenkondensator langsam auf.", "Ein Kondensator mit der Kapazität $C$ wird an eine Quelle angeschlossen.", "Ein Plattenkondensator wird in kleinen Schritten geladen.", "Du betrachtest den Ladevorgang eines Kondensators im U-Q-Diagramm.", "Ein Kondensator speichert Energie im elektrischen Feld."],
    voraussetzung: "Dabei steigt die Spannung beim Laden langsam von null bis $U$.", h: {
    zeilen: [
      { tex: "$Q = C \\cdot U$", grund: "Definition der Kapazität: $Q$ und $U$ sind proportional, das U-Q-Diagramm ist eine Ursprungsgerade" },
      { tex: "$W = \\frac{1}{2} \\cdot Q \\cdot U$", grund: "Die Energie ist die Fläche unter der Geraden, ein Dreieck mit der Grundseite $Q$ und der Höhe $U$" },
      { tex: "$W = \\frac{1}{2} \\cdot (C \\cdot U) \\cdot U$", grund: "In der Flächenformel wird $Q$ durch $C \\cdot U$ ersetzt" },
      { tex: "$W = \\frac{1}{2} \\cdot C \\cdot U^{2}$", grund: "$U \\cdot U$ wird zu $U^{2}$ zusammengefasst" },
    ],
    luecken: [
      { f: "Wie lautet die Formel für die Fläche des Dreiecks im U-Q-Diagramm?", r: "$W = \\frac{1}{2} \\cdot Q \\cdot U$", w: [
        { text: "$W = Q \\cdot U$", grund: "Das wäre ein Rechteck. Die Gerade steigt von null an, es entsteht ein Dreieck mit dem Faktor ½." },
        { text: "$W = \\frac{1}{2} \\cdot \\frac{Q}{U}$", grund: "Die Fläche ist das Produkt aus Grundseite und Höhe, nicht der Quotient." },
        { text: "$W = \\frac{1}{2} \\cdot Q \\cdot U \\cdot C$", grund: "Die Fläche hängt nur von $Q$ und $U$ ab; $C$ gehört nicht in die Flächenformel." },
      ], h: "Welche Form hat die Fläche unter einer Geraden, die von null ansteigt?", e: "Grundseite $Q$, Höhe $U$: $W = \\frac{1}{2} \\cdot Q \\cdot U$." },
      { f: "Setze $Q = C \\cdot U$ ein. Welche Zeile folgt?", r: "$W = \\frac{1}{2} \\cdot C \\cdot U^{2}$", w: [
        { text: "$W = \\frac{1}{2} \\cdot C \\cdot U$", grund: "Aus $Q \\cdot U$ wird $C \\cdot U \\cdot U$; der Faktor $U$ fehlt." },
        { text: "$W = \\frac{1}{2} \\cdot C \\cdot U^{2} \\cdot Q$", grund: "$Q$ ist bereits durch $C \\cdot U$ ersetzt; ein zusätzliches $Q$ gehört nicht in die Zeile." },
        { text: "$W = \\frac{1}{2} \\cdot \\frac{C}{U}$", grund: "$Q$ wird durch $C \\cdot U$ ersetzt, nicht durch $\\frac{C}{U}$." },
      ], h: "Ersetze $Q$ durch $C \\cdot U$. Welcher Faktor kommt dadurch zusätzlich ins Spiel?", e: "$W = \\frac{1}{2} \\cdot C \\cdot U \\cdot U = \\frac{1}{2} \\cdot C \\cdot U^{2}$." },
      { f: "Warum ist die Fläche im U-Q-Diagramm ein Dreieck und kein Rechteck?", r: "Weil die Spannung beim Laden von null bis $U$ steigt.", w: [
        { text: "Weil der Kondensator nur die halbe Ladung aufnimmt und die Spannung dabei gleich bleibt.", grund: "Er nimmt die volle Ladung $Q$ auf; die Spannung steigt dabei von null." },
        { text: "Weil die Kapazität nur halb so groß ist.", grund: "Die Kapazität ist fest; der Faktor ½ kommt von der dreieckigen Fläche." },
        { text: "Weil die Spannung konstant bleibt.", grund: "Dann wäre die Fläche ein Rechteck; beim Laden steigt die Spannung aber." },
      ], h: "Welche Größe ändert sich beim langsamen Laden?", e: "Die Spannung steigt von null bis $U$, deshalb ist die Fläche ein Dreieck." },
    ] } },
  { kontext: ["Du willst die Energie in Abhängigkeit von der Ladung angeben.", "Ein Kondensator trägt die Ladung $Q$.", "Gesucht ist die Energie eines geladenen Kondensators aus $Q$ und $C$.", "Die Spannung am Kondensator ist unbekannt, die Ladung ist gemessen.", "Ein Folienkondensator trägt die gemessene Ladung $Q$.", "Du kennst von einem Kondensator nur die Ladung und die Kapazität."],
    voraussetzung: "Dabei sind $Q$ und $C$ bekannt; die Spannung folgt aus $U = \\frac{Q}{C}$.", h: {
    zeilen: [
      { tex: "$U = \\frac{Q}{C}$", grund: "Umstellen der Definition der Kapazität nach $U$" },
      { tex: "$W = \\frac{1}{2} \\cdot Q \\cdot U$", grund: "Die Energie ist die Fläche unter der Geraden im U-Q-Diagramm" },
      { tex: "$W = \\frac{1}{2} \\cdot Q \\cdot \\frac{Q}{C}$", grund: "In der Flächenformel wird $U$ durch $\\frac{Q}{C}$ ersetzt" },
      { tex: "$W = \\frac{Q^{2}}{2 \\cdot C}$", grund: "Zusammenfassen: $Q \\cdot Q$ wird zu $Q^{2}$" },
    ],
    luecken: [
      { f: "Welche Zeile erhältst du, wenn du $U$ in $W = \\frac{1}{2} \\cdot Q \\cdot U$ durch $\\frac{Q}{C}$ ersetzt?", r: "$W = \\frac{1}{2} \\cdot Q \\cdot \\frac{Q}{C}$", w: [
        { text: "$W = \\frac{1}{2} \\cdot Q \\cdot C$", grund: "Ersetzt wird $U$ durch $\\frac{Q}{C}$, nicht durch $C$." },
        { text: "$W = \\frac{1}{2} \\cdot \\frac{Q}{C}$", grund: "Der Faktor $Q$ aus der Flächenformel bleibt stehen." },
        { text: "$W = \\frac{1}{2} \\cdot Q \\cdot \\left(\\frac{C}{Q}\\right)$", grund: "Zähler und Nenner sind vertauscht. Wird die Spannung größer oder kleiner, wenn mehr Ladung auf dem Kondensator sitzt?" },
      ], h: "Ersetze nur $U$, alles andere bleibt.", e: "$W = \\frac{1}{2} \\cdot Q \\cdot \\frac{Q}{C}$." },
      { f: "Fasse $\\frac{1}{2} \\cdot Q \\cdot \\frac{Q}{C}$ zusammen.", r: "$\\frac{Q^{2}}{2 \\cdot C}$", w: [
        { text: "$\\frac{Q}{2 \\cdot C}$", grund: "Im Zähler steht $Q \\cdot Q = Q^{2}$, nicht nur $Q$." },
        { text: "$\\frac{2 \\cdot Q \\cdot Q}{C}$", grund: "Der Faktor 2 gehört in den Nenner, nicht in den Zähler." },
        { text: "$\\frac{Q^{2}}{C}$", grund: "Der Faktor ½ aus der Flächenformel fehlt." },
      ], h: "Multipliziere die Zähler und die Nenner.", e: "$\\frac{1 \\cdot Q \\cdot Q}{2 \\cdot C} = \\frac{Q^{2}}{2 \\cdot C}$." },
      { f: "Warum darf man $U$ durch $\\frac{Q}{C}$ ersetzen?", r: "Weil man $C = \\frac{Q}{U}$ nach $U$ umstellen kann.", w: [
        { text: "Weil $U$ und $Q$ immer gleich groß sind und deshalb vertauscht werden dürfen.", grund: "Spannung und Ladung haben verschiedene Einheiten; sie sind nicht gleich." },
        { text: "Weil $C$ beim Laden konstant bleibt und sich deshalb nicht ändert.", grund: "Das ist richtig, erklärt aber nicht die Ersetzung von $U$." },
        { text: "Weil die Energie nur von $Q$ abhängt und $C$ keine Rolle spielt.", grund: "Die Energie hängt von $Q$ und $C$ ab; die Ersetzung kommt aus $C = \\frac{Q}{U}$." },
      ], h: "Stelle die Definition der Kapazität nach $U$ um.", e: "Aus $C = \\frac{Q}{U}$ folgt $U = \\frac{Q}{C}$." },
    ] } },
];
const HERL_ALT: Record<string, string> = {
  "Weil der Kondensator nur die halbe Ladung aufnimmt und die Spannung dabei gleich bleibt.": "Weil der Kondensator nur die halbe Ladung aufnimmt.",
  "$W = \\frac{1}{2} \\cdot Q \\cdot \\left(\\frac{C}{Q}\\right)$": "$W = \\frac{1}{2} \\cdot Q \\cdot \\frac{C}{Q}$",
  "$\\frac{2 \\cdot Q \\cdot Q}{C}$": "$\\frac{2 \\cdot Q}{C}$",
  "$W = \\frac{1}{2} \\cdot \\frac{Q}{U}$": "$W = \\frac{1}{2} \\cdot Q : U$",
};
const herlFeld = (stufe: 1 | 2 | 3): Gen => (rng) => {
  const v = pick(rng, HERL_FELD);
  const fall = herleitungStufen(rng, { aufgabe: `${pick(rng, v.kontext)} ${v.voraussetzung} Leite her, ${pick(rng, ["wie die gespeicherte Energie berechnet wird.", "welche Energie im Feld steckt.", "wie man die Energie des Kondensators bestimmt."])}`, ...v.h }, stufe);
  return { ...fall, steps: altSteps(fall.steps, HERL_ALT), context: v.h.zeilen[3]!.tex };
};

const bloeckeB: BlockDef[] = [];

bloeckeB.push(
  block("kond-kapazitaet", kapaL1, kapaL2, kapaL3),
  block("kond-plattenkondensator", (rng) => (rng() < 0.35 ? simKondensator(rng) : plattenL1(rng)), plattenL2, plattenL3),
  block("kond-verlauf-lesen", verlaufL1, verlaufL2, verlaufL3),
  block("kond-exponentiell", expL(1), expL(2), expL(3)),
  block("kond-rc-abhaengigkeit", rcL1, rcL2, (rng) => (rng() < 0.5 ? rcSimFrei(rng) : rcL3(rng))),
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
const GERAET_L = ["einer Elektronenkanone", "einer Braun’schen Röhre", "einem Fadenstrahlrohr", "einer Oszilloskop-Röhre", "einem Elektronenmikroskop", "einer Kathodenstrahlröhre", "einem Rasterelektronenmikroskop", "einer Glühkathode"];
const laengsL1: Gen = (rng) => {
  const U = pick(rng, [80, 100, 120, 150, 180, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000]);
  return rechnen(rng, { stufe: 1, rel: EB, ziel: "v", context: "Elektron", vals: { q: [KONST_E, "C"], U: [U, "V"], m: [KONST_ME, "kg"] }, einheit: "Mm/s", units: ["Mm/s", "m/s", "km/s", "V"],
    aufgabe: `In ${pick(rng, GERAET_L)} werden Elektronen aus der Ruhe mit der Spannung ${sg(U, "V", "U")} beschleunigt. Die Elementarladung ist ${KT.e}, die Elektronenmasse ${KT.me}; für ein Elektron gilt $q = e$. Wie schnell sind die Elektronen danach?`,
    hint: "Welche Energie wird umgewandelt, und welche Geschwindigkeit gehört zu dieser Energie?" });
};
const laengsL2: Gen = (rng) => {
  const U = pick(rng, [40, 50, 60, 80, 100, 120, 150, 180, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 4000, 5000]);
  const ve = Math.sqrt(2 * KONST_E * U / KONST_ME), vp = Math.sqrt(2 * KONST_E * U / KONST_MP), va = Math.sqrt(2 * 2 * KONST_E * U / (6.6446573e-27));
  const gegner = pick(rng, ["Proton", "α-Teilchen"] as const);
  const vg = gegner === "Proton" ? vp : va;
  const gegnerIndex = gegner === "Proton" ? "p" : "\\alpha";
  return {
    context: "Massenvergleich " + gegner, intro: intro(`Ein Elektron und ein ${gegner} werden aus der Ruhe durch dieselbe Spannung ${sg(U, "V", "U")} beschleunigt. Das Elektron hat die Masse ${sg(KONST_ME, "kg", undefined, 4)} und die Ladung $e$, das ${gegner} die Masse ${gegner === "Proton" ? sg(KONST_MP, "kg", undefined, 4) : sg(6.6446573e-27, "kg", undefined, 4)} und die Ladung $${gegner === "Proton" ? "" : "2"}e$.`),
    steps: [
      step("Berechne die Geschwindigkeiten beider Teilchen.", [
        { t: "groesse", draw: { gap: "groesse", answer: rund(ve / 1e6, 3), unit: "Mm/s", unitMode: "any", relTolerance: 0.02, label: "$v_{\\mathrm{e}} =$", units: ["Mm/s", "m/s", "km/s", "V"] } },
        { t: "groesse", draw: { gap: "groesse", answer: rund(vg / 1e3, 3), unit: "km/s", unitMode: "any", relTolerance: 0.02, label: `$v_{\\mathrm{${gegnerIndex}}} =$`, units: ["km/s", "m/s", "Mm/s", "V"] } },
      ], "Welche Energie wird umgewandelt, und wie hängt die Geschwindigkeit von Ladung und Masse ab?", `${sg(rund(ve / 1e6, 3), "Mm/s", "v_e")} und ${sg(rund(vg / 1e3, 3), "km/s", `v_${gegner === "Proton" ? "p" : "α"}`)}.`),
      step(`Wie viel Mal so schnell ist das Elektron wie das ${gegner}?`, [{ t: "text", parts: [`$\\frac{v_{\\mathrm{e}}}{v_{\\mathrm{${gegnerIndex}}}} \\approx$ `, { gap: "number", answer: rund(ve / vg, 3), decimal: true, relTolerance: 0.04 }] }],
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
      step("Darf man hier die klassische Formel noch verwenden?", [wahl(rng, ok ? "Ja, $v$ bleibt unter 10 % von $c$." : anteil >= 1 ? "Nein, die klassische Rechnung ergibt mehr als $c$." : "Nein, $v$ ist ein erheblicher Anteil von $c$.",
        [
          { text: ok ? "Nein, bei Elektronen gilt sie nie." : "Ja, die klassische Formel gilt immer.", grund: ok ? "Auch für Elektronen gilt die klassische Mechanik, solange $v$ viel kleiner als $c$ ist." : "Bei großen Geschwindigkeiten ist die klassische Formel ungenau; dann muss man relativistisch rechnen." },
          { text: ok ? "Nein, weil die Spannung zu klein ist." : "Ja, denn $v$ ist kleiner als $c$.", grund: ok ? "Gerade bei kleiner Spannung ist die klassische Rechnung genau genug." : anteil >= 1 ? "Die klassische Rechnung liefert hier mehr als $c$. Das ist unmöglich, also gilt sie nicht." : "Bei diesem Anteil von $c$ ist die klassische Formel merklich falsch; die Masse wächst relativistisch." },
          ok ? { text: "Ja, aber nur, weil die Masse des Elektrons so klein ist.", grund: "Die kleine Masse macht $v$ groß; entscheidend ist das Verhältnis $\\frac{v}{c}$." } : { text: "Ja, solange die Beschleunigungsspannung unter 1 MV bleibt.", grund: "Entscheidend ist nicht die Spannung selbst, sondern das Verhältnis $\\frac{v}{c}$." },
        ])],
        "Die klassische Mechanik gilt gut, solange $v$ viel kleiner ist als $c$.", ok ? "Bei unter 10 % der Lichtgeschwindigkeit ist der Fehler klein." : anteil >= 1 ? "Die klassische Formel liefert mehr als $c$. Bei so großen Energien wächst die Masse relativistisch stark, die Rechnung muss angepasst werden." : "Bei großen Anteilen von $c$ wächst die Masse relativistisch, die Rechnung muss angepasst werden."),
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
const formStep = (rng: Rng, spec: ReturnType<typeof bahnSpec>) => {
  const form = bahnErgebnis(spec).form;
  const gruende: Record<string, string> = {
    Kreis: "Eine Kreisbahn entsteht im Magnetfeld, wo die Kraft immer senkrecht zur Bewegung steht.",
    Gerade: "Im Feld wirkt eine konstante Kraft quer zur Flugrichtung; das Teilchen wird abgelenkt.",
    Schraubenlinie: "Eine Schraubenlinie entsteht im Magnetfeld, wenn die Geschwindigkeit auch eine Komponente parallel zu den Feldlinien hat.",
  };
  return step("Welche Form hat die Bahn?", [wahl(rng, form, ["Kreis", "Gerade", "Schraubenlinie"].filter((f) => f !== form).map((f) => ({ text: f, grund: gruende[f]! })))],
    "In welche Richtung wirkt die Kraft, und ändert sie sich während des Flugs?", "Im Kondensator wirkt eine konstante Kraft quer zur Flugrichtung. Das gibt eine Parabel, wie beim waagerechten Wurf.");
};
const FORM_ALT: Record<string, string> = { Schraubenlinie: "Spirale" };
const querL1: Gen = (rng) => {
  const spec = bahnSpec(rng);
  return { intro: bahnIntro(spec), steps: altSteps([formStep(rng, spec)], FORM_ALT), context: spec.teilchen };
};
const querL2: Gen = (rng) => {
  const neg = rng() < 0.5;
  const oben = rng() < 0.5;
  const t = neg ? "Elektron" : "Proton";
  const plus = oben ? "obere" : "untere";
  // oben positiv: Elektron nach oben (zur positiven), Proton nach unten (zur negativen); unten positiv: Elektron nach unten (zur positiven Platte unten), Proton nach oben
  const richtungText = neg ? (oben ? "nach oben, zur positiven Platte" : "nach unten, zur positiven Platte") : (oben ? "nach unten, zur negativen Platte" : "nach oben, zur negativen Platte");
  const falsch = neg ? (oben ? "nach unten, zur negativen Platte" : "nach oben, zur negativen Platte") : (oben ? "nach oben, zur positiven Platte" : "nach unten, zur positiven Platte");
  const anziehung = neg ? "Das Elektron ist negativ und wird von der positiven Platte angezogen." : "Das Proton ist positiv und wird von der negativen Platte angezogen.";
  return {
    context: "Ablenkrichtung " + t, intro: intro(`${pick(rng, ["Im Versuch", "In einer Röhre", "In einem Ablenkkondensator", "In der Messanordnung", "Im Vakuum", "Im Praktikum"])} fliegt ein ${t} von links waagerecht in das homogene Feld eines Plattenkondensators. Die ${plus} Platte ist positiv, die andere negativ.`),
    steps: [step(`In welche Richtung wird das ${t} abgelenkt?`, [wahl(rng, `Es wird ${richtungText} abgelenkt.`, [
      { text: `Es wird ${falsch} abgelenkt.`, grund: anziehung },
      { text: "Es wird nicht abgelenkt, es fliegt geradeaus weiter.", grund: "Im Feld wirkt eine Kraft quer zur Flugrichtung; das Teilchen wird deshalb abgelenkt." },
      { text: "Es wird nach rechts beschleunigt, in Flugrichtung.", grund: "Das Feld steht senkrecht zur Flugrichtung; die Kraft wirkt quer, nicht in Flugrichtung." },
    ])],
      neg ? "Auf eine negative Ladung wirkt die Kraft entgegen der Feldrichtung. Die Feldlinien zeigen von Plus nach Minus." : "Auf eine positive Ladung wirkt die Kraft in Feldrichtung. Die Feldlinien zeigen von Plus nach Minus.",
      anziehung)],
  };
};
const QUER3_ALT: Record<string, string> = {
  "$y = \\frac{q \\cdot U \\cdot l^{2}}{2 \\cdot m \\cdot d \\cdot v_{0}^{2}}$": "$y = \\frac{1}{2} \\cdot \\frac{q \\cdot U \\cdot l^{2}}{m \\cdot d \\cdot v_{0}^{2}}$",
};
const querL3: Gen = (rng) => {
  const spec = bahnSpec(rng);
  const mps = spec.v0.wert;
  const v = mps >= 1e6 ? sg(mps / 1e6, "Mm/s", "v_0") : sg(mps / 1e3, "km/s", "v_0");
  const masse = spec.teilchen === "Elektron" ? KT.me : KT.mp;
  const roh = bahnkurve(spec, rng);
  return {
    intro: intro(`Ein ${spec.teilchen} fliegt mit ${v} in einen Plattenkondensator. Die Platten sind ${sg(spec.l.wert, "cm", "l")} lang und haben den Abstand ${sg(spec.d.wert, "cm", "d")}, zwischen ihnen liegt die Spannung ${sg(spec.U.wert, "V", "U")}. Die Elementarladung ist ${KT.e}, die Masse des ${spec.teilchen}s ist ${masse}.`),
    steps: altSteps([
      step("Welche Formel liefert die Auslenkung $y$ beim Austritt aus dem Kondensator?", [wahl(rng, "$y = \\frac{q \\cdot U \\cdot l^{2}}{2 \\cdot m \\cdot d \\cdot v_{0}^{2}}$", [
        { text: "$y = \\frac{q \\cdot U \\cdot l}{m \\cdot d \\cdot v_{0}}$", grund: "Die Zeit steht im Quadrat: $t = \\frac{l}{v_{0}}$ wird quadriert." },
        { text: "$y = \\frac{1}{2} \\cdot \\frac{m \\cdot d \\cdot v_{0}^{2}}{q \\cdot U \\cdot l^{2}}$", grund: "Zähler und Nenner sind vertauscht; die Auslenkung wächst mit $U$ und $l^{2}$." },
        { text: "$y = \\frac{1}{2} \\cdot \\frac{q \\cdot U \\cdot l^{2}}{m \\cdot d}$", grund: "Die Geschwindigkeit $v_{0}$ fehlt im Nenner: Schnellere Teilchen werden weniger abgelenkt." },
      ])], "Wie hängen Feldstärke, Zeit im Feld und Beschleunigung zusammen?", "Aus $a = \\frac{q \\cdot U}{m \\cdot d}$ und $t = \\frac{l}{v_{0}}$ folgt $y = \\frac{q \\cdot U \\cdot l^{2}}{2 \\cdot m \\cdot d \\cdot v_{0}^{2}}$."),
      roh.steps[1]!,
    ], QUER3_ALT),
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
    { f: "Welche Zeile gibt die Zeit $t$ an, die das Teilchen bis zur Stelle $x$ braucht?", r: "$t = \\frac{x}{v_{0}}$", w: [
      { text: "$t = x \\cdot v_{0}$", grund: "Zeit ist Weg durch Geschwindigkeit, nicht Weg mal Geschwindigkeit." },
      { text: "$t = \\left(\\frac{v_{0}}{x}\\right)$", grund: "Zeit ist Weg durch Geschwindigkeit, nicht Geschwindigkeit durch Weg." },
      { text: "$t = \\frac{x}{a}$", grund: "In Flugrichtung bewegt sich das Teilchen gleichförmig, nicht beschleunigt; dort gilt $v_{0}$, nicht $a$." },
    ], h: "Gleichförmige Bewegung in Flugrichtung.", e: "$v_{0} = \\frac{x}{t}$ nach $t$ umgestellt." },
    { f: "Setze $a$ und $t$ in $y = \\frac{1}{2} \\cdot a \\cdot t^{2}$ ein. Welche Zeile folgt?", r: "$y = \\frac{q \\cdot E \\cdot x^{2}}{2 \\cdot m \\cdot v_{0}^{2}}$", w: [
      { text: "$y = \\frac{1}{2} \\cdot \\frac{q \\cdot E}{m} \\cdot \\frac{x}{v_{0}}$", grund: "Die Zeit steht im Quadrat: $t = \\frac{x}{v_{0}}$ wird quadriert." },
      { text: "$y = \\frac{1}{2} \\cdot \\frac{m}{q \\cdot E} \\cdot \\left(\\frac{x}{v_{0}}\\right)^{2}$", grund: "$a = \\frac{q \\cdot E}{m}$: Die Masse steht im Nenner." },
      { text: "$y = \\frac{q \\cdot E}{m} \\cdot \\frac{x^{2}}{v_{0}}$", grund: "Der Faktor ½ fehlt, und $v_{0}$ muss im Quadrat stehen." },
    ], h: "Die Zeit steht im Quadrat.", e: "$t^{2}$ wird zu $\\left(\\frac{x}{v_{0}}\\right)^{2}$." },
    { f: "Warum ist die Bahn eine Parabel?", r: "Weil $y$ proportional zu $x^{2}$ ist.", w: [
      { text: "Weil die Geschwindigkeit $v_{0}$ mit der Zeit wächst.", grund: "In Flugrichtung ist die Geschwindigkeit konstant; nur quer dazu wächst sie." },
      { text: "Weil die elektrische Kraft mit der Zeit größer wird.", grund: "Im homogenen Feld ist die Kraft konstant." },
      { text: "Weil das Teilchen im Kreis fliegt.", grund: "Eine Kreisbahn entsteht im Magnetfeld, nicht im homogenen elektrischen Querfeld." },
    ], h: "Welche Potenz von $x$ steht in der Bahngleichung?", e: "$y \\sim x^{2}$: Das ist die Form einer Parabel, denn die Beschleunigung quer zur Flugrichtung bleibt konstant." },
  ],
};
const QUER_H_ALT: Record<string, string> = {
  "$t = \\left(\\frac{v_{0}}{x}\\right)$": "$t = \\frac{v_{0}}{x}$",
  "$y = \\frac{q \\cdot E \\cdot x^{2}}{2 \\cdot m \\cdot v_{0}^{2}}$": "$y = \\frac{1}{2} \\cdot \\frac{q \\cdot E}{m} \\cdot \\left(\\frac{x}{v_{0}}\\right)^{2}$",
};
const querHerl = (stufe: 1 | 2 | 3): Gen => (rng) => {
  const kontext = `${pick(rng, ["Ein geladenes Teilchen", "Ein Elektron", "Ein Proton", "Ein Ion", "Ein α-Teilchen", "Ein Elektronenstrahl"])} ${pick(rng, ["fliegt senkrecht zu den Feldlinien in ein homogenes elektrisches Feld.", "tritt mit der Geschwindigkeit $v_{0}$ quer in das Feld eines Plattenkondensators ein.", "durchläuft ein Ablenkfeld quer zur Flugrichtung.", "wird in einem Plattenkondensator abgelenkt."])}`;
  const baue = () => {
    const r = herleitungStufen(rng, { aufgabe: `${kontext} Dabei wirkt nur die elektrische Kraft quer zur Flugrichtung. Leite die Bahngleichung $y(x)$ her.`, ...QUER_H }, stufe);
    return { ...r, steps: altSteps(r.steps, QUER_H_ALT) };
  };
  if (stufe !== 1) return { ...baue(), context: kontext };
  // Die Zeilen a und t sind gleichrangig: `herleitungStufen` übergibt `groups` in Zielpositionen,
  // `sortMatches` erwartet aber Kärtchen-Indizes. Deshalb hier aus der gemischten Antwort setzen.
  const mitGruppen = (roh: ReturnType<typeof baue>) => roh.steps.map((s) => ({
    ...s,
    content: s.content.map((c) => (c.t === "sort" ? { ...c, groups: [[c.answer[0]!, c.answer[1]!]] } : c)),
  }));
  const schonRichtig = (roh: ReturnType<typeof baue>) => roh.steps.some((s) => s.content.some((c) => {
    if (c.t !== "sort") return false;
    const gruppen = [[c.answer[0]!, c.answer[1]!]];
    const gruppe = (item: number) => {
      const i = gruppen.findIndex((g) => g.includes(item));
      return i >= 0 ? "g" + i : "i" + item;
    };
    return c.items.every((_, k) => gruppe(k) === gruppe(c.answer[k]!));
  }));
  let roh = baue();
  for (let i = 0; i < 20 && schonRichtig(roh); i++) roh = baue();
  return { ...roh, steps: mitGruppen(roh), context: kontext };
};

// ---- ladtr-oszillograf-ablenkung
const YABL: Rel = { gl: "y = (U_A · l^2) / (4 · d · U_B)", links: "y", rechts: "U_A*l^2/(4*d*U_B)", sym: ["y", "U_A", "l", "d", "U_B"], loes: { U_A: "4*y*d*U_B/l^2", U_B: "U_A*l^2/(4*d*y)" },
  falsch: [{ gleichung: "y = (U_B · l^2) / (4 · d · U_A)", grund: "Die Ablenkspannung $U_{A}$ steht im Zähler: Je größer sie ist, desto stärker die Ablenkung." }, { gleichung: "y = (U_A · l) / (4 · d · U_B)", grund: "Die Plattenlänge $l$ steht im Quadrat." }, { gleichung: "y = (U_A · l^2 · U_B) / (4 · d)", grund: "Die Beschleunigungsspannung $U_{B}$ steht im Nenner: Schnellere Elektronen werden weniger abgelenkt." }] };
const YSCHIRM: Rel = { gl: "Y = (U_A · l · a) / (2 · d · U_B)", links: "Y", rechts: "U_A*l*a/(2*d*U_B)", sym: ["Y", "U_A", "l", "a", "d", "U_B"], loes: { U_A: "2*Y*d*U_B/(l*a)", U_B: "U_A*l*a/(2*d*Y)" },
  falsch: [{ gleichung: "Y = (U_B · l · a) / (2 · d · U_A)", grund: "Die Ablenkspannung $U_{A}$ steht im Zähler." }, { gleichung: "Y = (U_A · l) / (2 · d · U_B)", grund: "Der Abstand $a$ zum Schirm fehlt: Je weiter der Schirm entfernt ist, desto größer die Auslenkung." }, { gleichung: "Y = (U_A · l · a · U_B) / (2 · d)", grund: "Die Beschleunigungsspannung $U_{B}$ steht im Nenner." }] };
const OSZ_1: Frage[] = [
  { f: "Die Ablenkspannung $U_{A}$ wird vergrößert, die Beschleunigungsspannung bleibt gleich. Was geschieht mit dem Leuchtpunkt?", r: "Er wird stärker abgelenkt, weil $y$ mit $U_{A}$ wächst.", w: [
    { text: "Er wird weniger abgelenkt, weil das Feld schwächer wird.", grund: "Eine größere Spannung macht das Feld stärker, nicht schwächer." },
    { text: "Er bleibt an derselben Stelle, weil $U_{B}$ gleich bleibt.", grund: "Die Auslenkung hängt auch von $U_{A}$ ab: $y \\sim U_{A}$." },
    { text: "Er wird heller, aber nicht weiter abgelenkt.", grund: "Die Helligkeit hängt vom Strahlstrom ab, nicht von der Ablenkspannung." },
  ], h: "Eine größere Spannung zwischen den Ablenkplatten bedeutet ein stärkeres Feld.", e: "Die Auslenkung ist proportional zu $U_{A}$." },
  { f: "Die Beschleunigungsspannung $U_{B}$ wird vergrößert, die Ablenkspannung bleibt gleich. Was geschieht mit der Auslenkung?", r: "Sie wird kleiner, weil die Elektronen das Feld schneller durchqueren.", w: [
    { text: "Sie wird größer, weil die Elektronen mehr Energie bekommen.", grund: "Mehr Energie heißt hier mehr Geschwindigkeit; schnelle Elektronen werden weniger abgelenkt." },
    { text: "Sie bleibt gleich, weil nur $U_{A}$ die Richtung bestimmt.", grund: "Die Auslenkung hängt von $U_{B}$ ab: $y \\sim \\frac{1}{U_{B}}$." },
    { text: "Der Leuchtpunkt verschwindet, weil die Elektronen das Feld zu schnell verlassen.", grund: "Der Punkt wird nur weniger abgelenkt, er bleibt sichtbar." },
  ], h: "Schnelle Elektronen verlassen das Feld früher.", e: "Die Auslenkung ist antiproportional zu $U_{B}$." },
  { f: "Die Platten sind doppelt so lang. Was geschieht mit der Auslenkung am Plattenende?", r: "Sie wird 4-mal so groß, weil $l$ im Quadrat steht.", w: [
    { text: "Sie wird doppelt so groß, weil $l$ nur einmal eingeht.", grund: "$l$ steht im Quadrat: Die Zeit im Feld und die Auslenkung wachsen beide mit $l$." },
    { text: "Sie halbiert sich, weil die Elektronen länger im Feld bleiben.", grund: "Längere Platten geben mehr Zeit im Feld, die Auslenkung wächst." },
    { text: "Sie bleibt gleich, weil nur $U_{A}$ und $d$ zählen.", grund: "Auch die Plattenlänge bestimmt die Auslenkung: $y \\sim l^{2}$." },
  ], h: "Längere Strecke im Feld heißt längere Zeit und ein Quadrat in der Formel.", e: "$y \\sim l^{2}$." },
  { f: "Der Plattenabstand $d$ wird verdoppelt, die Spannungen bleiben gleich. Was geschieht mit der Auslenkung?", r: "Sie halbiert sich, weil das Feld bei größerem $d$ schwächer wird.", w: [
    { text: "Sie verdoppelt sich, weil der Weg im Feld bei größerem Plattenabstand länger wird.", grund: "Der Weg im Feld hängt von $l$ ab, nicht von $d$." },
    { text: "Sie bleibt gleich, weil $U_{A}$ und $l$ gleich bleiben.", grund: "$E = \\frac{U_{A}}{d}$: Bei größerem $d$ sinkt die Feldstärke." },
    { text: "Sie wird 4-mal so groß, weil $d$ im Nenner steht.", grund: "Die Auslenkung ist umgekehrt proportional zu $d$, nicht quadratisch." },
  ], h: "Wie hängt die Feldstärke von Ablenkspannung und Plattenabstand ab?", e: "$y \\sim \\frac{1}{d}$." },
  { f: "Welche Spannung bewegt den Leuchtpunkt nach oben und unten?", r: "Die Ablenkspannung $U_{A}$ zwischen den Platten.", w: [
    { text: "Die Beschleunigungsspannung $U_{B}$ der Elektronenkanone.", grund: "Sie beschleunigt in Flugrichtung und lenkt nicht quer ab." },
    { text: "Die Heizspannung der Kathode.", grund: "Sie heizt die Kathode und bestimmt die Elektronenzahl, nicht die Richtung." },
    { text: "Die Netzspannung des Oszilloskops.", grund: "Die Netzspannung versorgt das Gerät; abgelenkt wird mit $U_{A}$." },
  ], h: "Ein Feld quer zur Flugrichtung lenkt ab.", e: "Das Querfeld zwischen den Ablenkplatten erzeugt die Auslenkung." },
  { f: "Die Ablenkspannung wechselt ständig das Vorzeichen. Wie bewegt sich der Leuchtpunkt?", r: "Er wandert auf einer senkrechten Linie auf und ab.", w: [
    { text: "Er bleibt in der Mitte des Schirms stehen.", grund: "Nur bei $U_{A} = 0$ bleibt der Punkt in der Mitte; hier wechselt die Spannung ständig." },
    { text: "Er bewegt sich in einem großen Kreis über den ganzen Schirm.", grund: "Die Ablenkung wechselt nur die Richtung nach oben und unten, nicht im Kreis." },
    { text: "Er läuft nach rechts aus dem Bild.", grund: "In Flugrichtung wird der Strahl nicht abgelenkt; die Ablenkung ist senkrecht." },
  ], h: "Bei umgekehrter Polarität wird die Ablenkung umgekehrt.", e: "Das Vorzeichen bestimmt die Richtung der Ablenkung: Der Punkt wandert auf und ab." },
];
const oszL2: Gen = (rng) => {
  const l = pick(rng, [2, 3, 4, 5]);
  const d = pick(rng, [0.5, 1, 1.5, 2]);
  const UB = pick(rng, [1, 2, 3, 4, 5]);
  // Die Auslenkung am Plattenende muss deutlich kleiner als der halbe Plattenabstand bleiben,
  // sonst trifft das Elektron die Platte. y in mm, d in cm: y = U_A·l²/(400·d·U_B) < 0,4·d.
  const UA = pick(rng, [10, 20, 30, 40, 50, 60].filter((u) => u * l * l < 1600 * d * d * UB));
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

const OSZ_ALT: Record<string, string> = {
  "Er bewegt sich in einem großen Kreis über den ganzen Schirm.": "Er bewegt sich im Kreis über den Schirm.",
  "Sie verdoppelt sich, weil der Weg im Feld bei größerem Plattenabstand länger wird.": "Sie verdoppelt sich, weil der Weg im Feld länger wird.",
};
const oszFragen: Gen = (rng) => {
  const t = fragen(rng, OSZ_1);
  return { ...t, steps: altSteps(t.steps, OSZ_ALT) };
};

bloeckeB.push(
  block("ladtr-laengsfeld", laengsL1, laengsL2, laengsL3),
  block("ladtr-querfeld-bahn", querL1, querL2, querL3),
  block("ladtr-querfeld-herleitung", querHerl(1), querHerl(2), querHerl(3)),
  block("ladtr-oszillograf-ablenkung", oszFragen, oszL2, oszL3),
);

export const kondensatorBlocks: BlockDef[] = bloeckeB;
