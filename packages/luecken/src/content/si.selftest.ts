// Selbsttest der Größen und Einheiten (si.ts), von selftest.ts aufgerufen: Schreibweisen der Kinder, Umrechnungen, Dimensionen.
import { checkQuantity, convert, dimName, normUnit, parseNumber, parseQuantity, parseUnit, relDiff, unitLatexToText, unitToLatex } from "./si";

type Fail = (where: string, message: string) => void;

export function runSiSelftest(fail: Fail): void {
  const near = (a: number | null | undefined, b: number) => a != null && relDiff(a, b) < 1e-9;

  // Zahlen
  const numbers: [string, number | null][] = [
    ["3,6", 3.6], ["3.6", 3.6], ["-2,5", -2.5], ["−2,5", -2.5], ["1 500", 1500], ["1.500,5", 1500.5], ["2,5·10^3", 2500],
    ["2,5 · 10⁻⁴", 2.5e-4], ["2,5e3", 2500], ["6,63·10^(-34)", 6.63e-34], [",5", 0.5], ["abc", null], ["", null], ["3,6,1", null],
  ];
  for (const [text, want] of numbers) {
    const got = parseNumber(text);
    if (want === null ? got !== null : !near(got, want)) fail("SI: Zahl", `„${text}“ ergibt ${got}, erwartet ${want}`);
  }

  // Einheiten: Faktor zur SI-Einheit
  const units: [string, number][] = [
    ["m", 1], ["km", 1000], ["cm", 0.01], ["mm", 0.001], ["µm", 1e-6], ["μm", 1e-6], ["nm", 1e-9], ["g", 1e-3], ["kg", 1], ["t", 1000],
    ["s", 1], ["ms", 1e-3], ["min", 60], ["h", 3600], ["km/h", 1 / 3.6], ["m/s", 1], ["m/s²", 1], ["m/s^2", 1], ["m·s⁻²", 1],
    ["N", 1], ["kN", 1000], ["J", 1], ["kJ", 1000], ["kWh", 3.6e6], ["kW·h", 3.6e6], ["kW h", 3.6e6], ["Wh", 3600], ["eV", 1.602176634e-19],
    ["keV", 1.602176634e-16], ["W", 1], ["mW", 1e-3], ["MW", 1e6], ["Pa", 1], ["hPa", 100], ["bar", 1e5], ["mbar", 100],
    ["V", 1], ["kV", 1000], ["mA", 1e-3], ["µA", 1e-6], ["uA", 1e-6], ["Ω", 1], ["Ohm", 1], ["kΩ", 1000], ["MOhm", 1e6],
    ["µF", 1e-6], ["nF", 1e-9], ["mH", 1e-3], ["mT", 1e-3], ["Hz", 1], ["kHz", 1000], ["l", 1e-3], ["ml", 1e-6], ["cm³", 1e-6],
    ["g/cm³", 1000], ["kg/m³", 1], ["J/(kg·K)", 1], ["J/(kg K)", 1], ["kJ/(kg·K)", 1000], ["N/m", 1], ["N/kg", 1], ["Nm", 1],
    ["As", 1], ["C/kg", 1], ["Js", 1], ["J·s", 1], ["V/m", 1], ["%", 0.01], ["°C", 1], ["K", 1], ["", 1],
  ];
  for (const [text, f] of units) {
    const u = parseUnit(text);
    if (!u || !near(u.f, f)) fail("SI: Einheit", `„${text}“ ergibt Faktor ${u?.f}, erwartet ${f}`);
  }
  for (const bad of ["kmm/", "xyz", "m//s", "m^", "(m", "kWhh2"]) if (parseUnit(bad)) fail("SI: Einheit", `„${bad}“ sollte nicht lesbar sein`);

  // Dimensionen gleich: J = N·m = W·s = V·A·s = kg·m²/s²; T = V·s/m²; F = C/V; Ω = V/A
  const same: [string, string][] = [["J", "N·m"], ["J", "W·s"], ["J", "V·A·s"], ["J", "kg·m²/s²"], ["T", "V·s/m²"], ["F", "C/V"], ["Ω", "V/A"], ["Hz", "1/s"], ["Pa", "N/m²"], ["W", "V·A"], ["N/kg", "m/s²"]];
  for (const [a, b] of same) {
    const ua = parseUnit(a), ub = parseUnit(b);
    if (!ua || !ub || !ua.d.every((x, i) => x === ub.d[i]) || !near(ua.f, ub.f)) fail("SI: Dimension", `${a} und ${b} sollten gleich sein`);
  }
  if (!near(convert(1, "s^-1", "Hz"), 1)) fail("SI: Dimension", "s⁻¹ = Hz");

  // Namen
  const names: [string, string][] = [["W", "Leistung"], ["kWh", "Energie"], ["km/h", "Geschwindigkeit"], ["N", "Kraft"], ["V", "Spannung"], ["Ω", "Widerstand"], ["g/cm³", "Dichte"], ["T", "magnetische Flussdichte"], ["J/(kg·K)", "spezifische Wärmekapazität"], ["C/kg", "spezifische Ladung"]];
  for (const [u, name] of names) if (dimName(parseUnit(u)!.d) !== name) fail("SI: Name", `${u} heißt „${dimName(parseUnit(u)!.d)}“, erwartet „${name}“`);

  // Größen
  const q = parseQuantity("3,6 km/h");
  if (!q || !near(q.si, 1) || q.unitText !== "km/h") fail("SI: Größe", `„3,6 km/h“ ergibt ${JSON.stringify(q)}`);
  if (!near(parseQuantity("2,5kWh")?.si, 9e6)) fail("SI: Größe", "„2,5kWh“");
  if (!near(parseQuantity("1,2·10^3 N")?.si, 1200)) fail("SI: Größe", "„1,2·10^3 N“");
  if (parseQuantity("viel")) fail("SI: Größe", "„viel“ ist keine Größe");
  if (!near(convert(72, "km/h", "m/s"), 20)) fail("SI: Umrechnen", "72 km/h = 20 m/s");
  if (convert(1, "J", "W") !== null) fail("SI: Umrechnen", "J in W darf nicht gehen");

  // Prüfen einer Eingabe
  const exp = { value: 20, unit: "m/s" };
  const verdicts: [{ value: string; unit: string }, string, { tol?: number; unit?: "any" | "exact" }?][] = [
    [{ value: "20", unit: "m/s" }, "ok"],
    [{ value: "72", unit: "km/h" }, "ok"],
    [{ value: "72", unit: "km/h" }, "zieleinheit", { unit: "exact" }],
    [{ value: "20", unit: "" }, "einheit-fehlt"],
    [{ value: "20", unit: "m/s²" }, "dimension"],
    [{ value: "20", unit: "mps" }, "einheit-unbekannt"],
    [{ value: "zwanzig", unit: "m/s" }, "zahl"],
    [{ value: "21", unit: "m/s" }, "wert"],
    [{ value: "20,1", unit: "m/s" }, "ok"],
    [{ value: "21", unit: "m/s" }, "ok", { tol: 0.06 }],
  ];
  for (const [input, want, opts] of verdicts) {
    const v = checkQuantity(input, exp, opts);
    const got = v.ok ? "ok" : v.why;
    if (got !== want) fail("SI: Prüfen", `${input.value} ${input.unit} ergibt ${got}, erwartet ${want}`);
  }
  const dim = checkQuantity({ value: "5", unit: "J" }, { value: 5, unit: "W" });
  if (dim.ok || dim.why !== "dimension" || dim.detail !== "Energie") fail("SI: Prüfen", "J statt W: Rückmeldung nennt die Energie");
  // Einheiten als Formel (MathLive): Hin- und Rückweg ergibt dieselbe Einheit
  for (const u of ["m/s²", "km/h", "J/(kg·K)", "kWh", "N/kg", "Ω", "kΩ", "µA", "°C", "%", "1/s", "m·s⁻²", "kg·m²/s²", "V·s/m²", "MΩ", "µF"]) {
    const a = parseUnit(u), b = parseUnit(unitLatexToText(unitToLatex(u)));
    if (!a || !b || relDiff(a.f, b.f) > 1e-12 || a.d.join() !== b.d.join()) fail("SI: Formel", `„${u}“ → ${unitToLatex(u)} → ${unitLatexToText(unitToLatex(u))}`);
  }
  for (const l of ["\\frac{m}{s^2}", "\\frac{m}{s^{2}}", "\\frac{J}{kg\\cdot K}", "k\\Omega", "\\mu A", "\\frac{1}{s}", "\\frac{kg\\cdot m^2}{s^2}"]) if (!parseUnit(unitLatexToText(l))) fail("SI: Formel", `MathLive „${l}“ nicht lesbar`);
  if (!unitToLatex("m/s²").startsWith("\\frac") || unitToLatex("m/s²", { slash: true }).includes("frac")) fail("SI: Formel", "Bruch bzw. Schrägstrich");
  if (checkQuantity({ value: "18", unit: "(km)/(h)" }, { value: 18, unit: "km/h" }, { unit: "exact" }).ok !== true) fail("SI: Prüfen", "(km)/(h) ist km/h");
  if (normUnit("kg * m^2 / s^2") !== normUnit("kg·m²/s²")) fail("SI: Schreibweise", `${normUnit("kg * m^2 / s^2")} ≠ ${normUnit("kg·m²/s²")}`);
}
