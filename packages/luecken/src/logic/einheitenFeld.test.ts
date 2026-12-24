// Tests der reinen Funktionen des Größen-Felds (ui/content/einheitenFeld.ts) und der Belegung der Einheitentastatur
// (ui/content/einheitenBelegung.ts): LaTeX ↔ gespeicherter Text, Zerlegen in Maßzahl und Einheit, Zeichen der Tasten.
// Aufruf: npm run test:logic (in der App) oder npx tsx --test packages/luecken/src/logic/einheitenFeld.test.ts
import { lesart } from "../ui/content/einheitenLesart";
import { test } from "node:test";
import assert from "node:assert/strict";
import { groesseAusText, groesseFromLatex, groesseLatexToText, groesseToLatex, istNurZahl, trenneVorBruch } from "../ui/content/einheitenFeld";
import { BELEGUNG, alsTastenzeichen, fehlendeZeichen, schreibbareZeichen } from "../ui/content/einheitenBelegung";
import { parseUnit, relDiff } from "../content/si";

test("LaTeX des Felds → Maßzahl und Einheit", () => {
  const faelle: [string, { value: string; unit: string }][] = [
    ["72\\frac{km}{h}", { value: "72", unit: "(km)/(h)" }],
    ["72\\,\\frac{\\mathsf{km}}{\\mathsf{h}}", { value: "72", unit: "(km)/(h)" }],
    ["6{,}63\\cdot10^{-34}\\,J\\cdot s", { value: "6,63·10^-34", unit: "J·s" }],
    ["6{,}63\\cdot 10^{-34}\\,\\mathsf{J}\\cdot \\mathsf{s}", { value: "6,63·10^-34", unit: "J·s" }],
    ["9{,}81\\frac{m}{s^{2}}", { value: "9,81", unit: "(m)/(s^2)" }],
    ["4{,}2\\frac{J}{kg\\cdot K}", { value: "4,2", unit: "(J)/(kg·K)" }],
    ["5\\,mAh", { value: "5", unit: "mAh" }],
    ["3\\mathsf{kWh}", { value: "3", unit: "kWh" }],
    ["-12\\,\\degree C", { value: "-12", unit: "°C" }],
    ["-12\\,^{\\circ}\\mathsf{C}", { value: "-12", unit: "°C" }],
    ["1{,}5\\,\\Omega", { value: "1,5", unit: "Ω" }],
    ["2{,}2\\,\\mu F", { value: "2,2", unit: "µF" }],
    ["7\\,m\\cdot s^{-2}", { value: "7", unit: "m·s^-2" }],
    ["\\mathsf{72\\frac{km}{h}}", { value: "72", unit: "(km)/(h)" }],
    ["50\\,\\%", { value: "50", unit: "%" }],
  ];
  for (const [latex, want] of faelle) assert.deepEqual(groesseFromLatex(latex), want, latex);
});

test("keine lesbare Größe: alles in value, unit bleibt leer", () => {
  assert.deepEqual(groesseFromLatex(""), { value: "", unit: "" });
  assert.deepEqual(groesseFromLatex("72"), { value: "72", unit: "" });
  assert.deepEqual(groesseFromLatex("72\\,k"), { value: "72 k", unit: "" });
  assert.deepEqual(groesseFromLatex("\\frac{km}{h}"), { value: "(km)/(h)", unit: "" });
  assert.deepEqual(groesseFromLatex("12\\,xyz"), { value: "12 xyz", unit: "" });
  // halbfertige Hochzahl (Platzhalter) bricht nichts
  assert.doesNotThrow(() => groesseFromLatex("2\\cdot10^{\\placeholder{}}\\,m"));
});

test("gespeicherte Größe → LaTeX: Bruch, aufrecht, Dezimalkomma, Hochzahl", () => {
  assert.equal(groesseToLatex("72", "(km)/(h)"), "72\\,\\frac{\\mathsf{km}}{\\mathsf{h}}");
  assert.equal(groesseToLatex("72", "km/h"), "72\\,\\frac{\\mathsf{km}}{\\mathsf{h}}");
  assert.match(groesseToLatex("6,63·10^-34", "J·s"), /^6\{,\}63\\cdot 10\^\{-34\}\\,\\mathsf\{J\}\\cdot \\mathsf\{s\}$/);
  assert.match(groesseToLatex("9,81", "m/s²"), /\\frac\{\\mathsf\{m\}\}\{\\mathsf\{s\}\^\{2\}\}/);
  assert.equal(groesseToLatex("", ""), "");
  // Einheit leer, ganze Größe im Zahlfeld (alte Runden): wird geteilt
  assert.equal(groesseToLatex("72 km/h", ""), groesseToLatex("72", "km/h"));
  // nicht lesbar: bleibt als Text stehen
  assert.equal(groesseToLatex("72 k", ""), "72\\,\\mathsf{k}");
});

test("Hin und zurück: gespeichert → Feld → gespeichert", () => {
  const faelle: [string, string][] = [
    ["72", "(km)/(h)"], ["72", "km/h"], ["20", "m/s"], ["9,81", "m/s²"], ["6,63·10^-34", "J·s"], ["4,2", "J/(kg·K)"], ["2,5·10^-4", "J/(kg·K)"],
    ["-12", "°C"], ["1,5", "Ω"], ["2,2", "µF"], ["3", "kWh"], ["5", "mAh"], ["3,6·10^4", "J"], ["1", "m·s⁻¹"], ["50", "%"], ["90", "°"], ["7", "N/kg"], ["2", "1/s"],
  ];
  for (const [value, unit] of faelle) {
    const back = groesseFromLatex(groesseToLatex(value, unit));
    assert.equal(back.value, value, `${value} ${unit}: Maßzahl`);
    const a = parseUnit(unit)!, b = parseUnit(back.unit);
    assert.ok(b, `${value} ${unit}: Einheit „${back.unit}“ lesbar`);
    assert.ok(relDiff(b.f, a.f) < 1e-9 && b.d.every((x, i) => x === a.d[i]), `${value} ${unit}: gleiche Einheit wie „${back.unit}“`);
  }
  // nicht lesbare Zwischenstände kehren unverändert zurück (das Feld wird beim Tippen nicht überschrieben)
  for (const value of ["72 k", "6,63·10", "km", "12 xyz"]) assert.deepEqual(groesseFromLatex(groesseToLatex(value, "")), { value, unit: "" }, value);
});

test("Text der Größe: Malpunkt, Abstände", () => {
  assert.equal(groesseLatexToText("3\\times10^{8}\\,m\\cdot s^{-1}"), "3·10^8 m·s^-1");
});

test("Belegung: Tasten, Ebenen, Zeichen", () => {
  // jede Taste einer Ebene hat einen gesprochenen Namen
  for (const [ebene, reihen] of Object.entries(BELEGUNG)) for (const reihe of reihen) for (const taste of reihe) assert.ok(taste.name.trim(), `${ebene}: ${taste.label}`);
  const da = schreibbareZeichen();
  for (const c of "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789,-°%·/()^ µΩ") assert.ok(da.has(c), `Zeichen „${c}“`);
  // µ und Ω auf der Grundebene, übrige Griechische auf der eigenen Ebene und per langem Drücken
  const grund = BELEGUNG.klein.flat().map((t) => t.id);
  assert.ok(grund.includes("mikro") && grund.includes("ohm") && grund.includes("griechisch"));
  const lang = (id: string) => BELEGUNG.klein.flat().find((t) => t.id === id)?.lang?.map((l) => l.label);
  assert.deepEqual(lang("m"), ["µ"]);
  assert.deepEqual(lang("o"), ["ω"]);
  assert.deepEqual(lang("p"), ["φ", "π"]);
  assert.deepEqual(lang("d"), ["δ", "Δ"]);
  assert.deepEqual(lang("t"), ["τ", "θ"]);
  assert.deepEqual(lang("e"), ["ε", "η"]);
  assert.deepEqual(BELEGUNG.gross.flat().find((t) => t.id === "O")?.lang?.map((l) => l.label), ["Ω"]);
  // Hochzahlen aus Hochzeichen: Taste „hoch“, Minus, Ziffer
  assert.equal(alsTastenzeichen("m·s⁻²"), "m·s^-2");
  assert.equal(alsTastenzeichen("J/(kg*K)"), "J/(kg·K)");
  assert.deepEqual(fehlendeZeichen("km/h"), []);
  assert.deepEqual(fehlendeZeichen("m·s⁻²"), []);
  assert.deepEqual(fehlendeZeichen("kΩ·klx"), []);
  assert.deepEqual(fehlendeZeichen("a€b"), ["€"]);
});

test("vor dem Bruch: Zahl und Einheit werden getrennt (18km/h ohne Leertaste)", () => {
  assert.equal(trenneVorBruch("18km"), "18\\,km");
  assert.equal(trenneVorBruch("2{,}5kW"), "2{,}5\\,kW");
  assert.equal(trenneVorBruch("3\\cdot10^{4}\\mu m"), "3\\cdot10^{4}\\,\\mu m");
  assert.equal(trenneVorBruch("18\\,km"), null);
  assert.equal(trenneVorBruch("km"), null);
  assert.equal(trenneVorBruch("18"), null);
});

test("Einfügen: Taschenrechner-Zahlen und ganze Größen werden gelesen", () => {
  assert.deepEqual(groesseAusText("6.63E-34"), { value: "6,63·10^-34", unit: "" });
  assert.deepEqual(groesseAusText("3.14159"), { value: "3,14159", unit: "" });
  assert.deepEqual(groesseAusText(" 2,5×10^3 "), { value: "2500", unit: "" });
  assert.deepEqual(groesseAusText("6,62607015×10⁻³⁴ J·s"), { value: "6,62607015·10^-34", unit: "J·s" });
  assert.deepEqual(groesseAusText("18 km/h"), { value: "18", unit: "km/h" });
  assert.deepEqual(groesseAusText("−12,5 °C"), { value: "-12,5", unit: "°C" });
  assert.equal(groesseAusText("Hallo"), null);
  assert.equal(groesseAusText(""), null);
});

test("nur eine Maßzahl: davor kommt der Abstand, der Bruch bleibt hinter ihr", () => {
  for (const latex of ["9{,}81", "-12", "30", "3\\cdot10^{4}", "2{,}5"]) assert.ok(istNurZahl(latex), latex);
  for (const latex of ["", "18\\,", "18km", "18\\,km", "3\\cdot10", "\\frac{km}{h}"]) assert.ok(!istNurZahl(latex), latex);
});

test("Lesart: falsche Groß- und Kleinschreibung gibt einen Vorschlag, mehrdeutige beide", () => {
  const ende = (u: string) => lesart("5", u).replace("Diese Einheit kenne ich noch nicht.", "").trim();
  assert.equal(ende("j"), "Meinst du J?");
  assert.equal(ende("ev"), "Meinst du eV?");
  assert.equal(ende("mhz"), "Meinst du mHz oder MHz?");
  assert.equal(ende("j/(kg·k)"), "Meinst du J und K?");
  assert.equal(ende("xq"), "");
  assert.equal(lesart("5", "J"), "Gelesen als: 5 Joule");
});
