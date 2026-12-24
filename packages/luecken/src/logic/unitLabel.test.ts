import assert from "node:assert/strict";
import { test } from "node:test";
import { einheitenBruchTex, renderMath } from "../content/math";
import { unitToLatex } from "../content/si";
import { hasUnitFraction, parseUnitLabel, splitUnit } from "../content/unitLabel";

/** Kurzform: Text bleibt Text, Brüche als {Zähler|Nenner}, Namen *kursiv*, tiefgestellt _so */
const show = (label: string) => parseUnitLabel(label)?.parts.map((p) => (p.kind === "frac" ? `{${p.num}|${p.den}}`
  : p.atoms.map((a) => (a.sub ? `_${a.text}` : a.name ? `*${a.text}*` : a.text)).join(""))).join("") ?? null;

test("Einheiten mit Nenner werden Brüche", () => {
  const cases: [string, string][] = [
    ["$v$ in m·s⁻¹", "*v* in {m|s}"],
    ["$a$ in m·s⁻²", "*a* in {m|s²}"],
    ["$v$ in km·h⁻¹", "*v* in {km|h}"],
    ["$g$ in N·kg⁻¹", "*g* in {N|kg}"],
    ["$f$ in s⁻¹", "*f* in {1|s}"],
    ["$w$ in m²·s⁻²", "*w* in {m²|s²}"],
    ["$E$⁻¹ in klx⁻¹", "*E*⁻¹ in {1|klx}"],
    ["v in m/s", "*v* in {m|s}"],
    ["Geschwindigkeit in m/s²", "Geschwindigkeit in {m|s²}"],
    ["m/s", "{m|s}"],
    ["$v$ in $\\mathsf{m/s}$", "*v* in {m|s}"],
    ["$a$ in $\\mathsf{\\frac{m}{s^{2}}}$", "*a* in {m|s²}"],
    ["$c$ in $\\mathsf{\\tfrac{J}{kg\\cdot K}}$", "*c* in {J|kg·K}"],
    ["$c$ in J/(kg·K)", "*c* in {J|kg·K}"],
    ["Zählrate in 1/min", "Zählrate in {1|min}"],
    ["Δ$v$ = 3 m·s⁻¹", "Δ*v* = 3 {m|s}"],
    ["Δ($E$⁻¹) = 7 1/klx", "Δ(*E*⁻¹) = 7 {1|klx}"],
    ["ln($v$ in m/s)", "ln(*v* in {m|s})"],
    ["$v$ in m/s über $t$ in s", "*v* in {m|s} über *t* in s"],
  ];
  for (const [label, want] of cases) assert.equal(show(label), want, label);
});

test("LaTeX ohne Bruch wird lesbar", () => {
  assert.equal(show("$t$ in $\\mathsf{s}$"), "*t* in s");
  assert.equal(show("$T$ in $^\\circ\\mathsf{C}$"), "*T* in °C");
  assert.equal(show("$\\Delta E$ in $\\mathsf{kJ}$"), "Δ*E* in kJ");
  assert.equal(show("$F_{\\mathrm{G}}$ in $\\mathsf{N}$"), "*F*_G in N");
});

test("andere Beschriftungen bleiben unverändert", () => {
  for (const label of ["x", "f(x)", "Anzahl/Woche", "€/kg", "s/t", "U/I", "$t$ in s", "Zeit in s", "p in 100 kPa", "und/oder", "Weg A/B", "Δ(t⁻¹)", "3/4", "$\\vec{a}$", "sin(x)/x", "", "m⁻ in s"]) {
    assert.equal(parseUnitLabel(label), null, label);
  }
});

test("Vorlesetext und Zerleger", () => {
  assert.equal(parseUnitLabel("$v$ in m·s⁻¹")!.spoken, "v in m pro s");
  assert.deepEqual(splitUnit("kg·m·s⁻¹"), { num: "kg·m", den: "s" });
  assert.equal(splitUnit("m²"), null);
  assert.equal(hasUnitFraction("$t$ in s"), false);
  assert.equal(hasUnitFraction("$v$ in m/s"), true);
});

test("Formel-Einheiten mit negativer Hochzahl werden Brüche", () => {
  const b = (u: string) => einheitenBruchTex(`\\mathsf{${unitToLatex(u)}}`);
  assert.equal(b("m·s⁻²"), "\\mathsf{\\tfrac{\\mathsf{m}}{\\mathsf{s}^{2}}}");
  assert.equal(b("s⁻¹"), "\\mathsf{\\tfrac{1}{\\mathsf{s}}}");
  assert.equal(b("N·m²·kg⁻²"), "\\mathsf{\\tfrac{\\mathsf{N}\\cdot \\mathsf{m}^{2}}{\\mathsf{kg}^{2}}}");
  for (const u of ["kWh", "N·m", "m²", "m/s²"]) assert.equal(b(u), `\\mathsf{${unitToLatex(u)}}`);
  assert.equal(einheitenBruchTex("10^{-3}\\,\\mathsf{m}"), "10^{-3}\\,\\mathsf{m}");
  assert.doesNotThrow(() => renderMath(b("m·s⁻²"), { throwOnError: true }));
});

test("Formel-Einheiten mit Querstrich: auch 1 im Zähler und µ werden Brüche", () => {
  const cases: [string, string][] = [["1/s", "1}{s"], ["1/min", "1}{min"], ["\\mu Sv/h", "\\mu Sv}{h"], ["\\mathrm{a}/s", ""], ["m/s^{2}", "m}{s^{2}"]];
  for (const [unit, want] of cases) {
    const tex = `\\mathsf{${unit}}`;
    assert.equal(einheitenBruchTex(tex), want ? `\\mathsf{\\tfrac{${want}}}` : tex, unit);
    assert.doesNotThrow(() => renderMath(einheitenBruchTex(tex), { throwOnError: true }));
  }
});
