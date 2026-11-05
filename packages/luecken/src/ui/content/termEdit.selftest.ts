// Selbsttest der Term-Vorlagen (Bruch, Wurzel, Exponent-Feld): Tastenfolgen wie im Tastenfeld, Prüfung über den Parser.
// Aufruf: npx tsx src/ui/content/termEdit.selftest.ts
import { applyTermKey } from "../TermPad";
import { caretAt, insertAt, moveSel, type Sel } from "./caret";
import { deleteStructured, templateKey } from "./termEdit";
import { evaluateTerm, parseTerm } from "../../content/term";

interface State { text: string; sel: Sel }
const MAX = 48;
function press(st: State, key: string, o = { fraction: true, powers: true, roots: true }, vars = ["x", "y"]): State {
  if (key === "left" || key === "right") return { text: st.text, sel: moveSel(st.text, st.sel, key === "left" ? -1 : 1) };
  if (key === "back") { const e = deleteStructured(st.text, st.sel, -1); return e ?? st; }
  const tpl = templateKey(st.text, st.sel, key, o, MAX);
  if (tpl !== undefined) return tpl ?? st;
  const e = insertAt(st.text, st.sel, (b) => applyTermKey(b, key, vars, o.fraction, false, o.powers, false, false));
  return e ?? st;
}
const run = (keys: string[], o?: { fraction: boolean; powers: boolean; roots: boolean }): State => keys.reduce((s, k) => press(s, k, o), { text: "", sel: caretAt(0) });
let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => { if (got !== want) { fails++; console.log(`FEHLER ${name}: ${JSON.stringify(got)} statt ${JSON.stringify(want)}`); } };
const value = (text: string, x: number) => { const p = parseTerm(text); return p.ok ? evaluateTerm(p.node, { x }) : NaN; };
const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

// Bruch nach einer Zahl: 1 / 2 √ x
let s = run(["1", "/", "2", "√", "x"]);
eq("1/(2√x) Text", s.text, "(1)/(2√(x))");
eq("1/(2√x) Wert", close(value(s.text, 4), 0.25), true);
// nach dem Nenner mit → verlassen, weiter tippen
s = run(["1", "/", "2", "right", "+", "x"]);
eq("Bruch verlassen", s.text, "(1)/(2)+x");
// leerer Bruch: Zähler, → Nenner, → raus
s = run(["/", "x", "+", "1", "right", "x", "-", "1", "right", "·", "2"]);
eq("leerer Bruch", s.text, "(x+1)/(x-1)·2");
// Faktor 2x wird Zähler, Summe davor bleibt
s = run(["3", "+", "2", "x", "/", "5"]);
eq("Zähler = letzter Faktor", s.text, "3+(2x)/(5)");
// Klammerausdruck als Zähler ohne Doppelklammer
s = run(["(", "x", "+", "1", ")", "/", "2"]);
eq("Klammer-Zähler", s.text, "(x+1)/(2)");
// Wurzel mit ganzem Radikanden und Verlassen
s = run(["√", "x", "+", "1", "right", "+", "2"]);
eq("Wurzel", s.text, "√(x+1)+2");
eq("Wurzel Wert", close(value(s.text, 3), 4), true);
// Hochzahl-Eingabe: x^(-0,5), 0,5x^(-0,5)
s = run(["0", ",", "5", "x", "^", "-", "0", ",", "5"]);
eq("x^-0,5", s.text, "0,5x^(-0,5)");
eq("x^-0,5 Wert", close(value(s.text, 4), 0.25), true);
s = run(["x", "^", "-", "1", "/", "2"]);
eq("x^(-1/2)", s.text, "x^(-1/2)");
eq("x^(-1/2) Wert", close(value(s.text, 4), 0.5), true);
s = run(["x", "^", "1", "/", "3"]);
eq("x^(1/3)", s.text, "x^(1/3)");
s = run(["x", "^", "(", "3", "/", "2", ")", "+", "1"]);
eq("x^(3/2) mit Klammer", s.text, "x^(3/2)+1");
// ganze Hochzahlen und Bruch hinter x² wie bisher
eq("x²", run(["x", "^", "2"]).text, "x²");
eq("x²/3", run(["x", "^", "2", "/", "3"]).text, "(x²)/(3)");
eq("x¹²", run(["x", "^", "1", "2"]).text, "x¹²");
// Fremdes: ohne Bruch-Taste bleibt „/“ unverändert, ohne Wurzel-Taste √ einfach
eq("ohne Bruch", run(["1", "/", "2"], { fraction: false, powers: true, roots: true }).text, "12");
eq("ohne Wurzel", run(["√", "x"], { fraction: true, powers: true, roots: false }).text, "√x");
// Löschen: Nenner leer → Cursor in den Zähler, dann Zähler löschen, leere Vorlage verschwindet
s = run(["1", "/", "back"]);
eq("Rücktaste im leeren Nenner", s.text + "|" + s.sel.focus, "(1)/()|2");
s = run(["/", "back"]);
eq("leerer Bruch weg", s.text, "");
s = run(["√", "back"]);
eq("leere Wurzel weg", s.text, "");
s = run(["√", "x", "back"]);
eq("Radikand löschen", s.text, "√()");
s = run(["x", "^", "(", "back"]);
eq("leeres Exponent-Feld weg", s.text, "x");
// Pfeile: links raus aus dem Nenner in den Zähler
s = run(["1", "/", "2", "left", "left"]);
eq("Pfeil links bis Zähler", s.sel.focus, 2);
// alte Eingaben bleiben lesbar
for (const old of ["1/(2√x)", "0,5x^(-0,5)", "0,5·x^(-1/2)", "1:(2√x)", "1/2√x"]) eq("alt " + old, parseTerm(old).ok, true);
// Klammer zu über das Feldende
s = run(["x", "^", "(", "-", "0", ",", "5", ")", "+", "1"]);
eq("Klammer zu springt raus", s.text, "x^(-0,5)+1");
s = run(["x", "^", "(", "(", "1", ")", "+", "1"]);
eq("Klammer nach ^( nicht doppelt", s.text, "x^(1)+1");
s = run(["1", "/", "(", "2", "·", "√", "(", "x", ")", ")", "right", "+", "1"]);
eq("1/(2·sqrt(x)) wie getippt", s.text, "(1)/((2·√(x)))+1");
console.log(fails ? `${fails} Fehler` : "termEdit: alles ok");
process.exit(fails ? 1 : 0);
