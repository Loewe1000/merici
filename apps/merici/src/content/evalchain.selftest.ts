// Selbsttest der Termwert-Kette (evalchain.ts): richtige Kette, Ergebnis gleich in Zeile 1, fehlende Klammer, Vorzeichenfehler,
// Fehler von Zeile zu Zeile, Brüche, nicht ersetzte Variable. Einzeln startbar: npx tsx src/content/evalchain.selftest.ts
import { chainSubmit, chainUndo, checkChain, emptyChainInput, chainFinished, chainPlain, chainSolutionInput, type ChainInput } from "./eqchain";
import { checkGap, collectGaps, solutionInput, emptyInput } from "./check";
import { getBlockDef } from "./blocks/index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import type { EqChain } from "./types";

type Fail = (where: string, message: string) => void;
let fail: Fail = () => {};

const mk = (start: string, vars: Record<string, string>): EqChain => ({ t: "eqchain", start, input: "line", eval: { vars } });

/** Zeile eintragen: Rückgabe = Meldung (error:/remark:) oder "ok" */
function enter(node: EqChain, input: ChainInput, line: string): { input: ChainInput; result: string } {
  const next = chainSubmit(node, { ...input, line });
  const accepted = next.steps.length > input.steps.length;
  const note = next.note ? `${next.note.tone}:${next.note.text}` : "";
  return { input: next, result: accepted ? (note || "ok") : note };
}
const expect = (where: string, got: string, want: string | RegExp) => {
  if (typeof want === "string" ? got !== want : !want.test(got)) fail(where, `bekommen „${got}“, erwartet ${want}`);
};

export function runEvalChainSelftest(report: Fail) {
fail = report;
// y + 2y − 3 mit y = −1 → −6
{
  const node = mk("y + 2y − 3", { y: "-1" });
  let input = emptyChainInput(node);
  expect("leer", checkChain(node, input).status, "empty");
  let r = enter(node, input, "(-1) + 2 · (-1) - 3"); input = r.input; expect("Einsetzen mit Klammern", r.result, "ok");
  expect("noch nicht fertig", checkChain(node, input).status, "error");
  r = enter(node, input, "-1 - 2 - 3"); input = r.input; expect("Vereinfachen", r.result, "ok");
  r = enter(node, input, "= -6"); input = r.input; expect("führendes =", r.result, "ok");
  expect("fertig", String(chainFinished(node, input)), "true");
  expect("Prüfung", checkChain(node, input).status, "ok");
  expect("Text", chainPlain(node, input.steps).join(" / "), "(−1) + 2 · (−1) − 3 / −1 − 2 − 3 / −6");
  input = chainUndo(node, input);
  expect("Zurück", `${input.steps.length}:${input.line}`, "2:-6");
  // Musterlösung ist selbst richtig
  const sol = chainSolutionInput(node);
  expect("Musterlösung", checkChain(node, sol).status, "ok");
}
// Ergebnis gleich in Zeile 1
{
  const node = mk("y + 2y − 3", { y: "-1" });
  const r = enter(node, emptyChainInput(node), "-6");
  expect("direkt richtig", r.result, "ok");
  expect("direkt fertig", checkChain(node, r.input).status, "ok");
  const w = enter(node, emptyChainInput(node), "-5");
  expect("direkt falsch", w.result, /^error:Das passt nicht zum Term für y = −1\./);
  expect("Fehlversuch gezählt", String(w.input.slips), "1");
  expect("nicht aufgenommen", String(w.input.steps.length), "0");
}
// negative Zahl ohne Klammer
{
  const node = mk("y² − 3y", { y: "-1" });   // (−1)² − 3 · (−1) = 4
  let r = enter(node, emptyChainInput(node), "-1² - 3 · (-1)");
  expect("−1² (Wert falsch)", r.result, /^error:Setze die negative Zahl in Klammern: \(−1\)/);
  r = enter(node, emptyChainInput(node), "(-1)² - 3 · -1");
  expect("3 · −1 (Wert stimmt, Schreibweise nicht)", r.result, /^error:Setze die negative Zahl in Klammern: \(−1\)/);
  r = enter(node, emptyChainInput(node), "(-1)² - 3 · (-1)");
  expect("(−1)² richtig", r.result, "ok");
  r = enter(node, emptyChainInput(node), "-1 · (-1) + 3");   // 1 + 3 = 4: Wert stimmt, aber keine Substitution – erlaubt (nur Wert zählt)
  expect("andere Form mit gleichem Wert", r.result, "ok");
  // Binomial-Fall: 3 − y mit y = −2 ohne Klammer → 3 − −2
  const n2 = mk("3 − y", { y: "-2" });
  r = enter(n2, emptyChainInput(n2), "3 - -2");
  expect("3 − −2", r.result, /^error:Setze die negative Zahl in Klammern: \(−2\)/);
  r = enter(n2, emptyChainInput(n2), "3 - (-2)");
  expect("3 − (−2)", r.result, "ok");
}
// Vorzeichenfehler
{
  const node = mk("y · (y + 4)", { y: "-6" });   // (−6) · (−2) = 12
  let input = emptyChainInput(node);
  let r = enter(node, input, "(-6) · (-6 + 4)"); expect("Zeile 1 ohne Klammer um −6 in der Klammer ist erlaubt", r.result, "ok"); input = r.input;
  r = enter(node, input, "(-6) · (-2)"); input = r.input; expect("Klammer ausgerechnet", r.result, "ok");
  r = enter(node, input, "-12");
  expect("Minus mal Minus", r.result, "error:Aus $(-6)\\cdot (-2)$ hast du $-12$ gemacht. $(-6)\\cdot (-2)$ ist aber $12$. Minus mal Minus ergibt Plus.");
  r = enter(node, input, "12"); expect("richtig", r.result, "ok");
  expect("fertig", checkChain(node, r.input).status, "ok");
}
// Fehler von Zeile zu Zeile (Punkt vor Strich, Rechenfehler)
{
  const node = mk("y + 2y − 3", { y: "4" });   // 4 + 8 − 3 = 9
  let input = emptyChainInput(node);
  let r = enter(node, input, "4 + 2 · 4 - 3"); input = r.input; expect("Zeile 1", r.result, "ok");
  r = enter(node, input, "6 · 4 - 3");
  expect("Punkt vor Strich ignoriert", r.result, /^error:Aus \$4\+2\\cdot 4\$ hast du \$6\\cdot 4\$ gemacht\..*Punkt vor Strich/);
  r = enter(node, input, "4 + 8 - 4");
  expect("Rechenfehler", r.result, "error:Von der Zeile davor zu dieser stimmt etwas nicht. Mach kleinere Schritte: rechne immer nur eine Klammer oder ein Produkt aus.");
  r = enter(node, input, "4 + 2 · 4 - 3");
  expect("dieselbe Zeile", r.result, /^error:Das ist noch dieselbe Zeile/);
  expect("dieselbe Zeile zählt nicht als Fehlversuch", String(r.input.slips), "0");
  r = enter(node, input, "4 + 8 - 3"); input = r.input; expect("weiter", r.result, "ok");
  r = enter(node, input, "12 - 3"); input = r.input; expect("weiter 2", r.result, "ok");
  r = enter(node, input, "9"); input = r.input; expect("Ende", r.result, "ok");
  expect("fertig", checkChain(node, input).status, "ok");
}
// Vorzeichenregeln: Minus minus, Plus Minus, Potenz
{
  const node = mk("5 − y", { y: "-2" });
  let input = enter(node, emptyChainInput(node), "5 - (-2)").input;
  let r = enter(node, input, "3");
  expect("Minus eine negative Zahl", r.result, "error:Aus $5-(-2)$ hast du $3$ gemacht. $5-(-2)$ ist aber $7$. Minus eine negative Zahl ergibt Plus.");
  const n2 = mk("y² + 1", { y: "-3" });
  input = enter(n2, emptyChainInput(n2), "(-3)² + 1").input;
  r = enter(n2, input, "-9 + 1");
  expect("Potenz mit Klammer", r.result, /^error:Aus \$\(-3\)\^\{2\}\$ hast du \$-9\$ gemacht\..*Die Klammer gehört zur Hochzahl/);
  r = enter(n2, input, "9 + 1"); expect("(−3)² = 9", r.result, "ok");
  const n3 = mk("2 + y", { y: "-4" });
  input = enter(n3, emptyChainInput(n3), "2 + (-4)").input;
  r = enter(n3, input, "6");
  expect("Plus eine negative Zahl", r.result, "error:Aus $2+(-4)$ hast du $6$ gemacht. $2+(-4)$ ist aber $-2$. Plus eine negative Zahl ergibt Minus.");
  r = enter(n3, input, "2");
  expect("Vorzeichen", r.result, /^error:Aus \$2\+\(-4\)\$ hast du \$2\$ gemacht.*Das Vorzeichen stimmt nicht/);
}
// geänderte Stelle genau benennen (kleinster Unterschied zur Zeile davor), mit Regel; mehrere Änderungen: kleinere Schritte
{
  /** Term = die Zeile davor (ohne Variable); danach wird `next` als zweite Zeile eingereicht */
  const after = (prev: string, next: string) => {
    const node = mk(prev, {});
    const input: ChainInput = { ...emptyChainInput(node), steps: [{ op: "", line: prev }] };
    return enter(node, input, next);
  };
  expect("2·(4−1) → 2·(5)", after("2 · (4 - 1)", "2 · (5)").result, "error:Aus $4-1$ hast du $5$ gemacht. $4-1$ ist aber $3$.");
  expect("(−3)·(−2)+1 → −6+1", after("(-3) · (-2) + 1", "-6 + 1").result, "error:Aus $(-3)\\cdot (-2)$ hast du $-6$ gemacht. $(-3)\\cdot (-2)$ ist aber $6$. Minus mal Minus ergibt Plus.");
  expect("3+2·4 → 5·4", after("3 + 2 · 4", "5 · 4").result, "error:Von der Zeile davor zu dieser stimmt etwas nicht. Mach kleinere Schritte: rechne immer nur eine Klammer oder ein Produkt aus. Punkt vor Strich: Erst malnehmen und teilen, dann plus und minus.");
  expect("mehrere Änderungen", after("(4 - 1) + (5 - 2)", "(5) + (4)").result, "error:Von der Zeile davor zu dieser stimmt etwas nicht. Mach kleinere Schritte: rechne immer nur eine Klammer oder ein Produkt aus.");
  expect("richtiger Teilschritt", after("2 · (4 - 1)", "2 · (3)").result, "ok");
  expect("Zeile mit markierter Stelle", after("2 · (4 - 1)", "2 · (5)").input.note?.tex ?? "", "2\\cdot (\\err{5})");
  expect("Brüche", after("(1)/(2) + (1)/(3)", "(2)/(5) + (1)/(3)").result, "error:Hier muss $\\frac{1}{2}$ stehen, nicht $\\frac{2}{5}$.");
  expect("Bruchsumme", after("(1)/(2) + (1)/(3)", "(2)/(5)").result, "error:Aus $\\frac{1}{2}+\\frac{1}{3}$ hast du $\\frac{2}{5}$ gemacht. $\\frac{1}{2}+\\frac{1}{3}$ ist aber $\\frac{5}{6}$.");
  expect("Bruch richtig", after("(1)/(2) + (1)/(3)", "(5)/(6)").result, "ok");
}
// Brüche (exakt)
{
  const node = mk("y · (y − 5)", { y: "-1/2" });   // (−1/2) · (−11/2) = 11/4
  let input = emptyChainInput(node);
  let r = enter(node, input, "(-1/2) · ((-1/2) - 5)"); input = r.input; expect("Bruch einsetzen", r.result, "ok");
  r = enter(node, input, "(-1/2) · (-11/2)"); input = r.input; expect("Klammer", r.result, "ok");
  r = enter(node, input, "11/4"); input = r.input; expect("Ergebnis", r.result, "ok");
  expect("fertig", checkChain(node, input).status, "ok");
  r = enter(node, emptyChainInput(node), "-11/4");
  expect("Minus mal Minus schon in Zeile 1", r.result, "error:Das stimmt noch nicht. Minus mal Minus ergibt Plus.");
  const v = mk("y + 1", { y: "-3" });
  r = enter(v, emptyChainInput(v), "2");
  expect("falsches Vorzeichen", r.result, "error:Das passt nicht zum Term für y = −3. Das Vorzeichen stimmt nicht.");
  r = enter(node, emptyChainInput(node), "22/8");
  expect("ungekürzter Bruch", r.result, "remark:Der Bruch lässt sich noch kürzen.");
  expect("noch nicht fertig", checkChain(node, r.input).status, "error");
  r = enter(node, r.input, "11/4"); expect("gekürzt", r.result, "ok");
  expect("dann fertig", checkChain(node, r.input).status, "ok");
  // Schreibweise des Formeleditors (latexToPlain): „(1)/(2)“, Hochzahl als „²“
  r = enter(node, emptyChainInput(node), "(-1)/(2)·((-1)/(2)-5)"); expect("Editor-Bruch", r.result, "ok");
  r = enter(node, r.input, "(-1)/(2)·(-11)/(2)"); expect("Editor-Bruch 2", r.result, "ok");
  r = enter(node, r.input, "(11)/(4)"); expect("Editor-Ergebnis", r.result, "ok");
  expect("Editor-Kette fertig", checkChain(node, r.input).status, "ok");
  const sq = mk("y² + 1", { y: "-1/2" });
  r = enter(sq, emptyChainInput(sq), "(-1)/(2)²+1"); expect("Hochzahl am Bruch (falsch gelesen: −1/4 + 1 = 3/4)", r.result, /^error:/);
  r = enter(sq, emptyChainInput(sq), "((-1)/(2))²+1"); expect("Hochzahl an Klammer", r.result, "ok");
  // Dezimalzahl statt Bruch ist derselbe Wert
  const h = mk("2y + 1", { y: "-1/2" });
  r = enter(h, emptyChainInput(h), "0"); expect("0 = 2 · (−1/2) + 1", r.result, "ok");
  const ohne = enter(node, emptyChainInput(node), "-0,5 · -5,5");
  expect("Dezimal ohne Klammern", ohne.result, /^error:Setze die negative Zahl in Klammern/);
}
// Dezimalzahlen, negative Hochzahlen, Wurzeln (exakt)
{
  const dec = mk("a − b", { a: "-4,9", b: "-6,1" });   // 1,2
  let r = enter(dec, emptyChainInput(dec), "(-4,9)-(-6,1)"); expect("Dezimal einsetzen", r.result, "ok");
  const w = enter(dec, r.input, "-1,2");
  expect("Dezimal falsch, Meldung dezimal", w.result, "error:Aus $(-4{,}9)-(-6{,}1)$ hast du $-1{,}2$ gemacht. $(-4{,}9)-(-6{,}1)$ ist aber $1{,}2$. Das Vorzeichen stimmt nicht.");
  r = enter(dec, r.input, "1,2"); expect("Dezimal Ergebnis", r.result, "ok");
  expect("Dezimal fertig", checkChain(dec, r.input).status, "ok");
  expect("Dezimal ohne Klammer", enter(dec, emptyChainInput(dec), "-4,9--6,1").result, /^error:Setze die negative Zahl in Klammern: \(−4,9\) und \(−6,1\)/);
  const hyp = mk("0,5x⁻²", { x: "0,5" });   // 0,5 · 4 = 2
  r = enter(hyp, emptyChainInput(hyp), "0,5·(0,5)⁻²"); expect("Hochzahl negativ", r.result, "ok");
  r = enter(hyp, r.input, "0,5·4"); expect("Kehrwert", r.result, "ok");
  r = enter(hyp, r.input, "2"); expect("Hyperbel fertig", checkChain(hyp, r.input).status, "ok");
  const neg = mk("(−3)⁻³", {});   // −1/27
  r = enter(neg, emptyChainInput(neg), "(-1)/(27)"); expect("negative Hochzahl, ungerade", r.result, "ok");
  expect("negative Hochzahl, falsches Vorzeichen", enter(neg, emptyChainInput(neg), "(1)/(27)").result, /^error:/);
  const root = mk("√(x − 1) + 1", { x: "10" });   // 4
  r = enter(root, emptyChainInput(root), "√(10-1)+1"); expect("Wurzel einsetzen", r.result, "ok");
  r = enter(root, r.input, "√(9)+1"); expect("Wurzel unter der Wurzel", r.result, "ok");
  r = enter(root, r.input, "3+1"); expect("Wurzel gezogen", r.result, "ok");
  r = enter(root, r.input, "4"); expect("Wurzel fertig", checkChain(root, r.input).status, "ok");
  expect("Wurzel falsch", enter(root, enter(root, emptyChainInput(root), "√(10-1)+1").input, "√(9)+2").result, "error:Von der Zeile davor zu dieser stimmt etwas nicht. Mach kleinere Schritte: rechne immer nur eine Klammer oder ein Produkt aus.");
  expect("Wurzel nicht exakt", enter(mk("√x", { x: "2" }), emptyChainInput(mk("√x", { x: "2" })), "√(2)").result, /^error:/);
}
// Buchstabe nicht ersetzt
{
  const node = mk("y + 2y − 3", { y: "-1" });
  let r = enter(node, emptyChainInput(node), "(-1) + 2y - 3");
  expect("Buchstabe übrig", r.result, "error:Hier steht noch ein y. Setze −1 dafür ein, in Klammern: (−1).");
  r = enter(node, emptyChainInput(node), "(-1) + 2 · (-1) - z");
  expect("fremder Buchstabe", r.result, "error:Rechne nur mit Zahlen.");
  r = enter(node, emptyChainInput(node), "(-1) + 2 · (-1) -");
  expect("unfertig", r.result, "error:Die Zeile ist noch nicht fertig.");
  r = enter(node, emptyChainInput(node), "(-1) + 2 · 3 = 5");
  expect("Gleichheitszeichen", r.result, /^error:Schreib nur die Rechnung/);
}
// zwei Variablen
{
  const node = mk("a · b + a", { a: "-2", b: "3" });   // −6 − 2 = −8
  let r = enter(node, emptyChainInput(node), "(-2) · 3 + (-2)");
  expect("zwei Variablen", r.result, "ok");
  r = enter(node, emptyChainInput(node), "-2 · 3 + -2");
  expect("zwei Variablen ohne Klammer", r.result, /^error:Setze die negative Zahl in Klammern: \(−2\)\./);
  r = enter(node, emptyChainInput(node), "2 · 3 + 2");
  expect("Vorzeichen vergessen", r.result, /^error:/);
}

// Generatoren: Musterlösung jeder Kette ist richtig, leere Kette ist leer, mehrere Schritte (ein Schritt je Zahl + Auswahl)
// [Block, Stufen, mindestens so viele Ketten je Aufgabe]
const CHAIN_BLOCKS = [
  ["term-wert-berechnen", [2, 3], 2], ["wdh-term-wert", [2, 3], 2], ["term-wertetabelle", [2], 2],
  ["rat-sub-einsetzen", [2, 3], 3], ["termaufst-wert", [2], 3], ["lgs-probe", [1, 2, 3], 2], ["parabel-wertetabelle", [2, 3], 5],
  ["pot-vorzeichen", [3], 3], ["potfkt-punktprobe", [2], 2], ["hyperbel-werte-punktprobe", [2, 3], 0],
  ["gleichung-loesung-pruefen", [2], 2], ["wurzelgleichung-probe", [1, 2], 1],
] as const;
for (const [id, levels, min] of CHAIN_BLOCKS) {
  const def = getBlockDef(id);
  if (!def) { fail(id, "Block fehlt"); continue; }
  for (const level of levels) for (let seed = 1; seed <= 25; seed++) {
    const where = `Termwert-Kette ${id} L${level} seed ${seed}`;
    try {
      const task = generateTask(def, level, createRng(seed * 7919 + level));
      const chains = task.steps.flatMap((step) => collectGaps(step)).filter((gap): gap is EqChain => "t" in gap && gap.t === "eqchain");
      if (chains.length < min) fail(where, `nur ${chains.length} Ketten`);
      for (const chain of chains) {
        if (!chain.eval) fail(where, "Kette ohne eval");
        if (checkGap(chain, emptyInput(chain)).status !== "empty") fail(where, "leere Kette nicht leer");
        const verdict = checkGap(chain, solutionInput(chain));
        if (verdict.status !== "ok") fail(where, `Musterlösung „${chain.start}“ ${JSON.stringify(chain.eval)} nicht richtig`);
      }
    } catch (error) { fail(where, (error as Error).message); }
  }
}
}

if (process.argv[1]?.endsWith("evalchain.selftest.ts")) {
  const failures: string[] = [];
  runEvalChainSelftest((where, message) => { failures.push(`${where}: ${message}`); });
  if (failures.length) { console.error("Termwert-Kette: " + failures.length + " Fehler\n" + failures.join("\n")); process.exit(1); }
  console.log("Termwert-Kette: alle Prüfungen bestanden");
}
