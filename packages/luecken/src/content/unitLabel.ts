// Beschriftungen in SVG-Diagrammen zerlegen: Einheiten mit Nenner („m/s“, „m·s⁻²“, „$\mathsf{\frac{m}{s^{2}}}$“) werden als
// echter Bruch gezeichnet (ui/content/svgUnit.tsx). Nur eine geschlossene Liste bekannter Einheiten und nur an Stellen, an denen
// eine Einheit steht (ganze Beschriftung, nach „in“, nach einer Zahl, in Klammern nach Leerzeichen). Außerdem wird einfaches
// LaTeX in Beschriftungen lesbar gemacht („$\mathsf{kg}$“, „$\Delta E$“, „$F_{\mathrm{G}}$“), das SVG-Text sonst roh zeigt.
import { labelNameParts } from "./labelName";

/** Stück der Beschriftung; name = Formelzeichen (kursiv), sub = tiefgestellt, math = stand zwischen Dollarzeichen als Name */
export interface LabelAtom { text: string; name?: boolean; sub?: boolean; math?: boolean }
export type UnitPart = { kind: "text"; atoms: LabelAtom[] } | { kind: "frac"; num: string; den: string };
export interface UnitLabel { parts: UnitPart[]; /** so wird sie vorgelesen und für Vorleseprogramme beschrieben */ spoken: string }

const UNITS = (
  "km dm cm mm µm nm pm m kg mg g t ms µs ns s min h d kN mN N kJ MJ GJ keV MeV meV eV J kWh Wh mW kW MW W mV kV MV V mA µA A mC µC nC pC C " +
  "µF nF pF F mH H mT µT T Wb kΩ MΩ Ω kHz MHz GHz Hz hPa kPa MPa Pa mbar bar °C ° K mol ml mL cl dl l L klx lx kBq MBq Bq mSv µSv Sv Gy cd lm rad Imp"
).split(" ").sort((a, b) => b.length - a.length);

const ATOM = `(?:${UNITS.join("|")})`;
const FACTOR = `${ATOM}(?:⁻?[¹²³⁴])?`;
const PRODUCT = `${FACTOR}(?:·${FACTOR})*`;
const UNIT_RE = new RegExp(`(?<![\\p{L}\\d⁻¹²³⁴/·])(?:(?:1|${PRODUCT})/(?:\\(${PRODUCT}\\)|${PRODUCT})|${PRODUCT})(?![\\p{L}\\d⁻¹²³⁴/·])`, "gu");
/** davor steht eine Einheit: „v in …“, „3 …“, „10⁻²⁵ …“, „v (…“, „in (…“ */
const BEFORE_RE = /(?:(?:^|\s)in\s+|[\d⁰¹²³⁴-⁹]\s+|\s\(|(?:^|\s)in\s*\()$/u;

/** Zerlegt eine Einheit in Zähler und Nenner; null = kein Nenner */
export function splitUnit(unit: string): { num: string; den: string } | null {
  const at = unit.indexOf("/");
  if (at >= 0) return { num: unit.slice(0, at), den: unit.slice(at + 1).replace(/^\((.*)\)$/, "$1") };
  if (!unit.includes("⁻")) return null;
  const num: string[] = [], den: string[] = [];
  for (const factor of unit.split("·")) {
    if (factor.includes("⁻")) den.push(factor.replace("⁻", "").replace("¹", ""));
    else num.push(factor);
  }
  return { num: num.join("·") || "1", den: den.join("·") };
}

const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", varepsilon: "ε", epsilon: "ε", vartheta: "ϑ", theta: "θ", lambda: "λ", mu: "µ",
  nu: "ν", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", varphi: "ϕ", phi: "ϕ", omega: "ω", Phi: "Φ", Omega: "Ω", Delta: "Δ",
};
const SUPER: Record<string, string> = { "1": "¹", "2": "²", "3": "³", "4": "⁴", "-": "⁻" };
const superscript = (digits: string) => [...digits].map((c) => SUPER[c] ?? c).join("");

/** LaTeX einer Einheit („\mathsf{\frac{m}{s^{2}}}“, „^\circ\mathsf{C}“) → „m/s²“, „°C“; null = nicht lesbar */
function latexUnit(tex: string): string | null {
  let s = tex.replace(/\^\{?\\circ\}?|\\degree\s?/g, "°").replace(/\\Omega\s?/g, "Ω").replace(/\\mu\s?|μ/g, "µ")
    .replace(/\\cdot|\\,|\\;|~/g, "·").replace(/\^\{?(-?[1-4])\}?/g, (_, n: string) => superscript(n));
  const WRAP = /\\(?:mathsf|mathrm|text)\{([^{}]*)\}/;
  while (WRAP.test(s)) s = s.replace(WRAP, "$1");
  const group = (u: string) => (u.includes("·") ? `(${u})` : u);
  s = s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, (_, a: string, b: string) => `${a}/${group(b)}`);
  s = s.replace(/\\(?:mathsf|mathrm|text)\{([^{}]*)\}/g, "$1").replace(/\s*·\s*/g, "·").trim();
  return /[\\{}^_$]/.test(s) ? null : s;
}

/** LaTeX eines Formelzeichens („t“, „\Delta E“, „F_{\mathrm{G}}“) → Stücke; null = nicht lesbar */
function latexSymbol(tex: string): LabelAtom[] | null {
  const s = tex.replace(/\\([A-Za-z]+)\s*/g, (m, name: string) => GREEK[name] ?? m).replace(/\\(?:mathrm|mathsf|text)\{([^{}]*)\}/g, "$1");
  const m = /^(Δ?)\s*([A-Za-zα-ωϕϑΑ-Ω][′']*[₀-₉]*)(?:_\{?([\p{L}\d, ]+?)\}?)?(?:\^\{?(-?[1-4])\}?)?$/u.exec(s);
  if (!m) return null;
  const [, delta, name, sub, pot] = m;
  return [
    ...(delta ? [{ text: delta }] : []),
    { text: name!.replace(/'/g, "′"), name: true, math: true },
    ...(sub ? [{ text: sub, sub: true, math: true }] : []),
    ...(pot ? [{ text: superscript(pot) }] : []),
  ];
}

function atomsOf(label: string): LabelAtom[] | null {
  if (!label.includes("$")) return labelNameParts(label).map((p) => ({ text: p.text, name: p.name }));
  const segs = label.split("$");
  if (segs.length % 2 !== 1) return null;
  const out: LabelAtom[] = [];
  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i]!;
    if (!seg) continue;
    if (i % 2 === 0) { out.push({ text: seg }); continue; }
    if (/^\s*(?:\\(?:mathsf|text)\{|\\mathrm\{|\\[dt]?frac|\^\{?\\circ|\\degree|°)/.test(seg)) {
      const unit = latexUnit(seg);
      if (unit === null) return null;
      out.push({ text: unit });
    } else {
      const symbol = latexSymbol(seg);
      if (!symbol) return null;
      out.push(...symbol);
    }
  }
  return out;
}

/** Stücke [from, to) der Atomfolge */
function slice(atoms: readonly LabelAtom[], from: number, to: number): LabelAtom[] {
  const out: LabelAtom[] = [];
  let at = 0;
  for (const atom of atoms) {
    const a = Math.max(from - at, 0), b = Math.min(to - at, atom.text.length);
    if (b > a) out.push({ ...atom, text: atom.text.slice(a, b) });
    at += atom.text.length;
  }
  return out;
}

/** null = Beschriftung wie bisher zeichnen (kein Bruch, kein LaTeX zu übersetzen) */
export function parseUnitLabel(label: string): UnitLabel | null {
  const atoms = atomsOf(label);
  if (!atoms) return null;
  const flat = atoms.map((a) => a.text).join("");
  const names: [number, number][] = [];
  let pos = 0;
  for (const atom of atoms) {
    if (atom.math) names.push([pos, pos + atom.text.length]);
    pos += atom.text.length;
  }
  const parts: UnitPart[] = [];
  let spoken = "", last = 0;
  const text = (from: number, to: number) => {
    if (to <= from) return;
    parts.push({ kind: "text", atoms: slice(atoms, from, to) });
    spoken += flat.slice(from, to);
  };
  for (const m of flat.matchAll(UNIT_RE)) {
    const start = m.index!, end = start + m[0].length;
    const frac = splitUnit(m[0]);
    if (!frac || names.some(([a, b]) => start < b && end > a)) continue;
    const whole = start === 0 && end === flat.length;
    if (!whole && !BEFORE_RE.test(flat.slice(0, start))) continue;
    // „s/t“, „U/I“ als ganze Beschriftung sind eher Größen als Einheiten
    if (whole && /^\p{L}\/\p{L}[²³]?$/u.test(m[0]) && !/^m\/s/.test(m[0])) continue;
    text(last, start);
    parts.push({ kind: "frac", ...frac });
    spoken += `${frac.num} pro ${frac.den}`;
    last = end;
  }
  if (!parts.some((p) => p.kind === "frac") && !(label.includes("\\") && atoms.length)) return null;
  text(last, flat.length);
  return { parts, spoken };
}

export const hasUnitFraction = (label: string | undefined | null): boolean => !!label && !!parseUnitLabel(label)?.parts.some((p) => p.kind === "frac");

/** geschätzte Breite in Bildeinheiten (für den Platzbedarf; gezeichnet wird mit gemessener Breite) */
export function unitLabelWidth(label: string, size: number): number {
  const parsed = parseUnitLabel(label);
  if (!parsed) return label.replace(/\$/g, "").length * size * 0.6;
  return parsed.parts.reduce((sum, part) => sum + (part.kind === "frac"
    ? Math.max(part.num.length, part.den.length) * size * 0.55 + size * 0.45
    : part.atoms.reduce((n, a) => n + a.text.length, 0) * size * 0.6), 0);
}
