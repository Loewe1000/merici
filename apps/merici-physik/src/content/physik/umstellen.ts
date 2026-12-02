// Prüfung der Lücke „Formel umstellen“ (gap: "umstellen"): Das Kind schreibt die rechte Seite der umgestellten Formel.
// Das Term-Feld (packages/luecken term.ts) liest nur einzelne lateinische Buchstaben als Variable. Physik-Zeichen (v₀, E_kin, ρ, Δs)
// werden deshalb vor dem Einlesen je einem Großbuchstaben zugeordnet; danach rechnet der vorhandene Term-Kern (parseTerm, evaluateTerm).
// Gleichwertig heißt hier: gleiche Werte bei zufälligen POSITIVEN Einsetzungen (Größen in der Physik sind meist positiv, Wurzeln bleiben definiert).
// Fehler werden nicht geraten, sondern aus dem Verhältnis „Eingabe : Lösung“ erkannt (ein Monom in den Größen):
// mit U multipliziert statt geteilt, Zähler und Nenner vertauscht, Quadrat oder Wurzel vergessen, Faktor 2 bzw. ½.
import { evaluateTerm, parseTerm, type TermNode } from "@schule/luecken/src/content/term";
import type { GapVerdict, UmstellenGap } from "../types";

export const GREEK_LATEX: Record<string, string> = {
  α: "\\alpha", β: "\\beta", γ: "\\gamma", Δ: "\\Delta", δ: "\\delta", η: "\\eta", θ: "\\theta", λ: "\\lambda", μ: "\\mu", µ: "\\mu",
  ρ: "\\rho", σ: "\\sigma", τ: "\\tau", φ: "\\phi", ω: "\\omega", Ω: "\\Omega", Φ: "\\Phi", ε: "\\varepsilon",
};

/** Zeichen zerlegen: Grundzeichen und Index: "v₀" gibt v und 0, "E_kin" gibt E und kin, "ρ" gibt ρ */
export function splitSymbol(symbol: string): { base: string; sub: string } {
  const under = symbol.indexOf("_");
  if (under >= 0) return { base: symbol.slice(0, under), sub: symbol.slice(under + 1).replace(/[{}]/g, "") };
  const m = /^(.*?)([₀-₉]+)$/.exec(symbol);
  return m ? { base: m[1], sub: [...m[2]].map((c) => SUB.indexOf(c)).join("") } : { base: symbol, sub: "" };
}

/** LaTeX eines Zeichens: v₀ gibt v_{0}, E_kin gibt E_{kin}, ρ gibt \rho */
export function symbolLatex(symbol: string): string {
  const { base, sub } = splitSymbol(symbol);
  const b = [...base].map((c) => (GREEK_LATEX[c] ? GREEK_LATEX[c] + " " : c)).join("");
  return sub ? `${b.trim()}_{${/^\d+$/.test(sub) ? sub : `\\mathrm{${sub}}`}}` : b.trim();
}


const POOL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SUB = "₀₁₂₃₄₅₆₇₈₉";
const SUP_DIGITS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const GREEK: Record<string, string[]> = {
  α: ["alpha"], β: ["beta"], γ: ["gamma"], Δ: ["Delta", "delta"], δ: ["delta"], η: ["eta"], θ: ["theta"], λ: ["lambda"], μ: ["mu", "µ"],
  ρ: ["rho"], σ: ["sigma"], τ: ["tau"], φ: ["phi"], ω: ["omega"], Ω: ["Omega"], Φ: ["Phi"], ε: ["epsilon", "eps"],
};

/** Schreibweisen, unter denen ein Größenzeichen getippt werden darf: v₀ = v0 = v_0 · E_kin = Ekin = E_{kin} · ρ = rho */
export function symbolAliases(symbol: string): string[] {
  const out = new Set<string>([symbol]);
  const bases = new Set<string>([symbol]);
  for (const [greek, names] of Object.entries(GREEK)) for (const base of [...bases]) if (base.includes(greek)) for (const name of names) bases.add(base.replace(greek, name));
  for (const base of bases) {
    out.add(base);
    const ascii = base.replace(/[₀-₉]/g, (ch) => String(SUB.indexOf(ch)));
    out.add(ascii);
    out.add(ascii.replace(/^(.*?)(\d+)$/, "$1_$2"));
    out.add(base.replace(/_\{?([^}]+)\}?/, "$1"));
    out.add(base.replace(/_([^_]+)/, "_{$1}"));
    out.add(base.replace(/_/g, ""));
  }
  return [...out].filter(Boolean);
}

/** Anzeige eines Zeichens: v0 → v₀ ist Sache der Aufgabe (symbols stehen schon schön da); hier nur zum Anzeigen von Fehlermeldungen */
const show = (symbol: string) => "$" + symbolLatex(symbol) + "$";

export interface SymbolMap {
  /** Text in lesbaren Term umschreiben: Zeichen → Großbuchstabe; unknown = Buchstaben, die zu keinem Zeichen gehören */
  mapText(text: string): { text: string; unknown: string[] };
  /** Platzhalter eines Zeichens */
  place(symbol: string): string;
  symbols: string[];
}

export function symbolMap(symbols: readonly string[]): SymbolMap {
  if (symbols.length > POOL.length) throw new Error("Zu viele Größenzeichen in einer Formel");
  const place = new Map(symbols.map((s, i) => [s, POOL[i]]));
  const aliases: [string, string][] = [];
  for (const s of symbols) for (const alias of symbolAliases(s)) aliases.push([alias, place.get(s)!]);
  // längste zuerst: „v0“ vor „v“, „Ekin“ vor „E“
  aliases.sort((a, b) => b[0].length - a[0].length);
  const letter = /[A-Za-zα-ωΑ-Ωµ]/;
  return {
    symbols: [...symbols],
    place: (symbol) => place.get(symbol) ?? "?",
    mapText(raw) {
      const src = raw.replace(/[\s   ]/g, "").replace(/sqrt\(/gi, "√(");
      let out = "";
      const unknown: string[] = [];
      for (let i = 0; i < src.length;) {
        // sin( und cos( sind Funktionen, keine Größenzeichen (Winkel in der Einheit ° gegeben: SI-Wert im Bogenmaß)
        if (/^(?:sin|cos)\(/.test(src.slice(i))) { out += src.slice(i, i + 4); i += 4; continue; }
        const hit = aliases.find(([alias]) => src.startsWith(alias, i));
        if (hit) { out += hit[1]; i += hit[0].length; continue; }
        const ch = src[i];
        // die Zahl π ist kein Größenzeichen: bleibt stehen (Kreisformeln: 2π · r : T)
        if (ch === "π") { out += ch; i++; continue; }
        if (letter.test(ch)) { unknown.push(ch); out += "?"; } else out += ch;
        i++;
      }
      return { text: out, unknown: [...new Set(unknown)] };
    },
  };
}

// ---------------------------------------------------------------------------
// Einsetzen

const BASE_VALUES = [0.7, 1.3, 2.9, 3.7, 1.9, 5.3, 0.45, 3.35, 2.2, 4.6, 1.1, 6.4];
/** k-ter Wertesatz: für jedes Zeichen ein anderer positiver Wert */
function envOf(map: SymbolMap, k: number): Record<string, number> {
  const env: Record<string, number> = {};
  map.symbols.forEach((s, i) => { env[map.place(s)] = BASE_VALUES[(k * 3 + i * 5) % BASE_VALUES.length] * (1 + 0.013 * k); });
  return env;
}
const SETS = 10;
const close = (a: number, b: number, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

function read(map: SymbolMap, text: string): { ok: true; node: TermNode } | { ok: false; incomplete: boolean; unknown: string[] } {
  const mapped = map.mapText(text);
  if (mapped.unknown.length) return { ok: false, incomplete: false, unknown: mapped.unknown };
  const parsed = parseTerm(mapped.text);
  return parsed.ok ? { ok: true, node: parsed.node } : { ok: false, incomplete: parsed.incomplete, unknown: [] };
}

/** gleichwertig bei positiven Einsetzungen (mindestens 5 definierte Wertesätze) */
export function sameAtPositive(map: SymbolMap, a: TermNode, b: TermNode, factor = 1): boolean {
  let compared = 0;
  for (let k = 0; k < SETS; k++) {
    const env = envOf(map, k);
    const x = evaluateTerm(a, env), y = factor * evaluateTerm(b, env);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    compared++;
    if (!close(x, y)) return false;
  }
  return compared >= 5;
}

/** Wert der Lösung für Zahlen (Zeichen → Wert); ein Beispiel für den Selbsttest und für ggfra */
export function evalAnswer(gap: Pick<UmstellenGap, "answer" | "symbols">, values: Readonly<Record<string, number>>): number {
  const map = symbolMap(gap.symbols);
  const parsed = read(map, gap.answer);
  if (!parsed.ok) throw new Error(`Lösung „${gap.answer}“ nicht lesbar`);
  const env: Record<string, number> = {};
  for (const [s, v] of Object.entries(values)) env[map.place(s)] = v;
  return evaluateTerm(parsed.node, env);
}

// ---------------------------------------------------------------------------
// Prüfen

export function umstellenSolution(gap: UmstellenGap): { kind: "umstellen"; text: string } {
  return { kind: "umstellen", text: answerText(gap.answer) };
}

/** Lösung so geschrieben, wie man sie tippt: „sqrt(2*E_kin/m)“ → „√(2·E_kin/m)“, „t^2“ → „t²“ */
export function answerText(answer: string): string {
  return answer
    .replace(/\s/g, "")
    .replace(/\*/g, "·")
    .replace(/sqrt\(/g, "√(")
    .replace(/\^(\d)/g, (_, d: string) => SUP_DIGITS[Number(d)])
    .replace(/(\d)\.(\d)/g, "$1,$2");
}

/** Wie oft („Hochzahl“) steckt das Zeichen i im Quotienten own/answer? Verdoppelt man es, ändert sich das Verhältnis um 2^d. */
function exponents(map: SymbolMap, own: TermNode, answer: TermNode): { d: number[]; j: (number | null)[]; c: number } | null {
  const base = envOf(map, 0);
  const ratioAt = (env: Record<string, number>) => evaluateTerm(own, env) / evaluateTerm(answer, env);
  const r0 = ratioAt(base);
  if (!Number.isFinite(r0) || r0 === 0) return null;
  const half = (x: number) => { const h = Math.round(x * 2) / 2; return Math.abs(x - h) < 1e-6 ? h : null; };
  const d: number[] = [], j: (number | null)[] = [];
  for (const s of map.symbols) {
    const p = map.place(s);
    const env = { ...base, [p]: base[p] * 2 };
    const q = ratioAt(env) / r0;
    if (!Number.isFinite(q) || q <= 0) return null;
    const dd = half(Math.log2(q));
    if (dd === null) return null;
    d.push(dd);
    const qa = evaluateTerm(answer, env) / evaluateTerm(answer, base);
    j.push(Number.isFinite(qa) && qa > 0 ? half(Math.log2(qa)) : null);
  }
  // Modell prüfen: Verhältnis = c · Π (Wert)^d an den übrigen Wertesätzen
  const model = (env: Record<string, number>) => map.symbols.reduce((acc, s, i) => acc * env[map.place(s)] ** d[i], 1);
  const c = r0 / model(base);
  for (let k = 1; k < SETS; k++) {
    const env = envOf(map, k);
    const r = ratioAt(env);
    if (!Number.isFinite(r) || !close(r, c * model(env), 1e-6)) return null;
  }
  return { d, j, c };
}

const exp2 = (x: number) => (x === 2 ? "²" : "");

/** Rückmeldung zum Verhältnis Eingabe : Lösung; null = keine eindeutige Deutung */
function diagnose(map: SymbolMap, own: TermNode, answer: TermNode, mitWurzel: boolean): GapVerdict | null {
  // Wurzel vergessen: Eingabe = Lösung² (nur wenn die Lösung eine Wurzel enthält)
  if (mitWurzel) {
    let hit = 0, compared = 0;
    for (let k = 0; k < SETS; k++) { const env = envOf(map, k); const x = evaluateTerm(own, env), y = evaluateTerm(answer, env) ** 2; if (Number.isFinite(x) && Number.isFinite(y)) { compared++; if (close(x, y)) hit++; } }
    if (compared >= 5 && hit === compared) return { status: "error", message: "Am Ende fehlt noch die Wurzel.", code: "umstellen.wurzel-vergessen", tag: "Wurzel vergessen" };
  }
  // nur das Vorzeichen
  if (sameAtPositive(map, own, answer, -1)) return { status: "error", message: "Achte auf das Vorzeichen.", code: "umstellen.vorzeichen", tag: "Vorzeichen" };
  const fit = exponents(map, own, answer);
  if (!fit) return null;
  const { d, j, c } = fit;
  const names = map.symbols.map(show);
  const changed = d.map((x, i) => (x !== 0 ? i : -1)).filter((i) => i >= 0);
  const factor = Math.abs(c - 1) > 1e-6;
  if (changed.length === 0) {
    return close(c, 2, 1e-6) || close(c, 0.5, 1e-6)
      ? { status: "error", message: "Der Faktor 2 bzw. ½ stimmt nicht. Schau noch einmal auf die Zahlen in der Formel.", code: "umstellen.faktor", tag: "Faktor" }
      : { status: "error", message: "Bis auf eine Zahl stimmt dein Term. Prüfe die Zahlen vor den Größen.", code: "umstellen.faktor", tag: "Faktor" };
  }
  if (factor) return null;
  // Zähler und Nenner vertauscht: jede Hochzahl wechselt das Vorzeichen (Eingabe = 1 / Lösung)
  if (changed.length >= 2 && d.every((x, i) => j[i] !== null && close(x, -2 * j[i]!, 1e-9))) {
    return { status: "error", message: "Du hast Zähler und Nenner vertauscht.", code: "umstellen.kehrwert", tag: "Zähler und Nenner vertauscht" };
  }
  if (changed.length === 1) {
    const i = changed[0], v = names[i], ja = j[i];
    if (ja !== null) {
      const o = ja + d[i];
      if (ja < 0 && o > 0) return { status: "error", message: `Du hast mit ${v} multipliziert. Hier musst du durch ${v} teilen.`, code: "umstellen.mal-statt-geteilt", tag: "mal statt geteilt" };
      if (ja > 0 && o < 0) return { status: "error", message: `Du hast durch ${v} geteilt. Hier musst du mit ${v} multiplizieren.`, code: "umstellen.geteilt-statt-mal", tag: "geteilt statt mal" };
      if (o === 0 && ja < 0) return { status: "error", message: `Du musst noch durch ${v}${exp2(-ja)} teilen.`, code: "umstellen.teilen-fehlt", tag: "Teilen fehlt" };
      if (o === 0 && ja > 0) return { status: "error", message: `Du musst noch mit ${v}${exp2(ja)} multiplizieren.`, code: "umstellen.mal-fehlt", tag: "Mal fehlt" };
      if (ja === 0) return { status: "error", message: `${v} gehört nicht in dein Ergebnis.`, code: "umstellen.zu-viel", tag: "Größe zu viel" };
      if (Math.abs(o) < Math.abs(ja) && Math.abs(ja) === 2) return { status: "error", message: `Bei ${v} fehlt das Quadrat.`, code: "umstellen.quadrat-vergessen", tag: "Quadrat vergessen" };
      if (Math.abs(o) > Math.abs(ja) && Math.abs(ja) === 1) return { status: "error", message: `Bei ${v} ist ein Quadrat zu viel.`, code: "umstellen.quadrat-zu-viel", tag: "Quadrat zu viel" };
      if (Math.abs(ja) === 0.5 && Math.abs(o) === 1) return { status: "error", message: `Bei ${v} fehlt die Wurzel.`, code: "umstellen.wurzel-vergessen", tag: "Wurzel vergessen" };
    }
    return { status: "error", message: `Prüfe bei ${v}, ob du multiplizieren oder teilen musst.`, code: "umstellen.rechenart", tag: "Rechenart" };
  }
  const list = changed.map((i) => names[i]);
  return { status: "error", message: `Bei ${list.slice(0, -1).join(", ")} und ${list[list.length - 1]} stimmt die Rechenart nicht. Prüfe, was im Zähler und was im Nenner steht.`, code: "umstellen.rechenart", tag: "Rechenart" };
}

export function checkUmstellenGap(gap: UmstellenGap, raw: string): GapVerdict {
  if (!raw.trim()) return { status: "empty" };
  const map = symbolMap(gap.symbols);
  // „I = P/U“: Steht links das gesuchte Zeichen, wird die rechte Seite geprüft
  let text = raw;
  let leftSeen = false;
  const eq = raw.indexOf("=");
  if (eq >= 0) {
    const left = map.mapText(raw.slice(0, eq));
    if (left.text === map.place(gap.ziel) && !raw.slice(eq + 1).includes("=")) { text = raw.slice(eq + 1); leftSeen = true; }
    else return { status: "remark", message: `Schreib nur die rechte Seite. Links soll ${show(gap.ziel)} stehen, das steht schon da.`, code: "umstellen.gleichung", tag: "nur rechte Seite" };
  }
  if (!text.trim()) return { status: "empty" };
  const own = read(map, text);
  if (!own.ok) {
    if (own.unknown.length) return { status: "remark", message: `Das Zeichen ${"$" + own.unknown[0] + "$"} kommt in dieser Formel nicht vor. Du kannst die Zeichen unter dem Feld antippen.`, code: "umstellen.unbekannt", tag: "Zeichen" };
    if (/\^\(?(0[.,]5|1\/2)\)?/.test(text.replace(/\s/g, ""))) return { status: "remark", message: "Schreib die Wurzel mit dem Wurzelzeichen: √(…).", code: "umstellen.wurzel-schreibweise" };
    return own.incomplete ? { status: "remark", message: "Der Term ist noch nicht fertig.", code: "umstellen.unfertig" } : { status: "error", message: "Diesen Term kann ich nicht lesen.", code: "umstellen.unlesbar", tag: "nicht lesbar" };
  }
  const answer = read(map, gap.answer);
  if (!answer.ok) return { status: "error" };
  if (sameAtPositive(map, own.node, answer.node)) {
    return leftSeen ? { status: "remark", message: `Stimmt. Das ${"$" + symbolLatex(gap.ziel) + " =$"} steht schon da, schreib nur die rechte Seite.`, code: "umstellen.linke-seite" } : { status: "ok" };
  }
  // gesuchte Größe steht noch rechts: nicht wirklich umgestellt
  const zielPlace = map.place(gap.ziel);
  if (new RegExp(zielPlace).test(map.mapText(text).text)) {
    return { status: "error", message: `Auf der rechten Seite darf ${show(gap.ziel)} nicht mehr vorkommen. Löse die Formel nach ${show(gap.ziel)} auf.`, code: "umstellen.ziel-rechts", tag: "nicht aufgelöst" };
  }
  for (const mistake of gap.mistakes ?? []) {
    const wrong = read(map, mistake.term);
    if (wrong.ok && sameAtPositive(map, own.node, wrong.node)) return { status: mistake.remark ? "remark" : "error", message: mistake.message, code: "umstellen.eigener-fehler", tag: "typischer Fehler" };
  }
  return diagnose(map, own.node, answer.node, /sqrt|√/.test(gap.answer)) ?? { status: "error", code: "umstellen.falsch", tag: "falsch umgestellt" };
}

/** Anzeige der Lösung für Aufgaben-Dump und MCP: „I = P/U“ */
export const umstellenText = (gap: UmstellenGap) => `${gap.label?.replace(/\s*=\s*$/, "") ?? gap.ziel} = ${answerText(gap.answer)}`;
