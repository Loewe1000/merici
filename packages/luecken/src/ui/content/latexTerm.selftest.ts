// Selbsttest Umrechnung Eingabetext ↔ LaTeX (MathLive-Feld). Aufruf: npx tsx src/ui/content/latexTerm.selftest.ts
import { latexToPlain, plainToLatex } from "./latexTerm";
import { evaluateTerm, parseTerm } from "../../content/term";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => { if (got !== want) { fails++; console.log(`FEHLER ${name}: ${JSON.stringify(got)} statt ${JSON.stringify(want)}`); } };

// MathLive-Ausgaben → Eingabetext
const fromLatex: [string, string][] = [
  ["\\frac{1}{2\\sqrt{x}}", "(1)/(2√(x))"],
  ["x^{-0,5}", "x^(-0,5)"],
  ["x^{-0{,}5}", "x^(-0,5)"],
  ["x^2+3x", "x²+3x"],
  ["x^{12}", "x¹²"],
  ["x^{-2}", "x⁻²"],
  ["0{,}5\\cdot x", "0,5·x"],
  ["\\left(x+1\\right)^2", "(x+1)²"],
  ["\\mathrm{e}^{2x}", "e^(2x)"],
  ["\\exponentialE^{x}", "e^(x)"],
  ["\\ln(x)", "ln(x)"],
  ["\\sin(x)+\\pi", "sin(x)+π"],
  ["\\mathsf{3x}", "3x"],
  ["\\frac{\\placeholder{}}{2}", "()/(2)"],
  ["\\sqrt[3]{x}", "√(x)"],
  ["2x=6", "2x=6"],
  ["12:4", "12:4"],
  ["x^{\\frac{1}{2}}", "x^((1)/(2))"],
];
for (const [latex, plain] of fromLatex) eq(`latexToPlain ${latex}`, latexToPlain(latex), plain);

// Eingabetext → LaTeX → Eingabetext (gleicher Wert)
const value = (text: string, x: number) => { const p = parseTerm(text); return p.ok ? evaluateTerm(p.node, { x }) : NaN; };
const roundTrip = ["4x·√(x)+2x²/(2√(x))", "(x+1)/2", "(x+1)²·3", "2x²/3+1", "(1)/(2√(x))", "x²+3x", "x^(-0,5)", "0,5·x⁻²", "√(x+1)", "2√x", "1/(2√x)", "3x/4", "(x+1)²", "sin(x)+π", "12:4·x", "-x+2,5"];
for (const plain of roundTrip) {
  const back = latexToPlain(plainToLatex(plain));
  for (const x of [0.7, 2, 5]) {
    const a = value(plain, x), b = value(back, x);
    if (!(Math.abs(a - b) < 1e-9)) { fails++; console.log(`FEHLER Rundweg ${plain} → ${plainToLatex(plain)} → ${back}: ${a} ≠ ${b}`); break; }
  }
}
eq("alte Schreibweise Zähler = Produkt", plainToLatex("4x·√(x)+2x²/(2√(x))"), "4x\\cdot \\sqrt{x}+\\frac{2x^{2}}{2\\sqrt{x}}");
eq("Klammer durch Zahl", plainToLatex("(x+1)/2"), "\\frac{x+1}{2}");
eq("Klammer hoch 2", plainToLatex("(x+1)²"), "(x+1)^{2}");
eq("Rundweg Bruch exakt", latexToPlain(plainToLatex("(1)/(2√(x))")), "(1)/(2√(x))");
eq("Rundweg Hochzahl exakt", latexToPlain(plainToLatex("x^(-0,5)")), "x^(-0,5)");

if (fails) { console.log(`${fails} Fehler`); process.exit(1); }
console.log("✓ latexTerm: alle Fälle stimmen");
