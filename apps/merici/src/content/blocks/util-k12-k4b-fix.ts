// Jahrgang 12/13 · Kapitel 4 (Agent B): letzte Aufräumstufe für alle Texte der Blöcke.
// - Indizes und Hochzahlen im Fließtext (f_t(x), x_W, e^{kx}) werden zu $…$-Formeln (instruction ist reiner Text: dort Unicode-Index)
// - „+ −“ zu „−“ (Vorzeichen zusammenfassen)

import type { BlockDef } from "../types";

const SUBS: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", a: "ₐ", e: "ₑ", k: "ₖ", m: "ₘ", n: "ₙ", p: "ₚ", t: "ₜ", x: "ₓ", h: "ₕ", l: "ₗ", s: "ₛ" };
const RX = /([A-Za-z])_\{?([A-Za-z0-9]+)\}?(\([^()$]*\))?|e\^\{[^{}$]*\}/g;
const texArg = (a: string) => a.replace(/−/g, "-").replace(/(\d),(\d)/g, "$1{,}$2");
const signs = (t: string) => t.replace(/\+(\s*)[−-](?=[\d(a-z])/g, "−$1");

const POW = /(\d+(?:,\d+)?|[A-Za-z])\^(\([^()$]*\)|\{[^{}$]*\}|[A-Za-z0-9]+)/g;
const pow = (t: string) => t.replace(POW, (_m, b: string, e: string) => `$${texArg(b)}^{${texArg(e.replace(/^[({]|[)}]$/g, ""))}}$`);
export function fixText(s: string): string {
  const step1 = s.split(/(\$[^$]*\$)/).map((seg, i) => (i % 2 === 1 ? seg : signs(seg).replace(RX, (m, b?: string, sub?: string, args?: string) => (b ? `$${b}_{${sub}}${args ? texArg(args) : ""}$` : `$${m}$`)))).join("");
  return step1.split(/(\$[^$]*\$)/).map((seg, i) => (i % 2 === 1 ? seg : pow(seg))).join("");
}
export function fixPlainText(s: string): string {
  return signs(s).replace(/([A-Za-z])_\{?([A-Za-z0-9]+)\}?/g, (_m, b: string, sub: string) => b + ([...sub].every((c) => SUBS[c]) ? [...sub].map((c) => SUBS[c]).join("") : ""));
}
const KEYS = new Set(["hint", "explanation", "message", "why", "next", "short", "parts", "calc", "rule"]);
const WORKED_TEXT = (o: Record<string, unknown>) => "title" in o || "calc" in o || "math" in o;
function walk(n: unknown, key = "", parent: Record<string, unknown> | null = null): unknown {
  if (typeof n === "string") {
    if (key === "instruction") return fixPlainText(n);
    if (KEYS.has(key)) return fixText(n);
    if (key === "text" && parent && WORKED_TEXT(parent)) return fixText(n);
    return n;
  }
  if (Array.isArray(n)) return n.map((x) => walk(x, key, parent));
  if (n && typeof n === "object") {
    const o = n as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(o)) {
      if (["answer", "tex", "math", "fn", "term", "equation", "interval", "gap", "t", "kind"].includes(k)) { out[k] = v; continue; }
      out[k] = walk(v, k, o);
    }
    return out;
  }
  return n;
}
export const tidy = (def: BlockDef): BlockDef => ({ ...def, generate: (level, rng) => walk(def.generate(level, rng)) as ReturnType<BlockDef["generate"]> });
