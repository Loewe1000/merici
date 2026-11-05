// Vektorpfeile überall (Aufgabentext, Antworten, Rückmeldungen, Lösungswege, Beschriftungen in Figuren):
// Kommt in einer Aufgabe ein Vektor als \vec{a} / \overrightarrow{AB} in einer Formel vor, werden dieselben Namen auch im
// Klartext (und als Pfeil-Beschriftung in Figuren) als Formel mit Pfeil gesetzt. Es entsteht die ¤…¤-Markierung (markup.ts):
// der Aufgaben-Schlüssel bleibt der des früheren Klartextes („a“, „AB“, „|n|“), nur die Darstellung ändert sich.
// Punkte (A, B), Skalare (k, t) und Längen-Wörter („Strecke AB“, „Seite a“) bleiben ohne Pfeil; Koordinaten x₁ x₂ x₃ werden Formeln ohne Pfeil.

import { MARK } from "./markup";

const SUBS = "₀₁₂₃₄₅₆₇₈₉";
/** Felder mit Anzeigetext (Klartext mit ¤…¤ bzw. $…$ erlaubt) */
const TEXT_KEYS = new Set(["instruction", "hint", "explanation", "message", "next", "short", "why", "rule", "text", "options", "parts", "title", "tag", "groupMessage", "rows", "head", "left", "right", "items", "intro", "label"]);
/** Wörter, hinter denen ein Name eine Strecke/Seite/Gerade (kein Vektor) bezeichnet */
const NOT_VEC_BEFORE = /(?:Strecken?|Seiten?|Kanten?|Diagonalen?|Geraden?|Länge|Längen|Dreieck|Viereck|Lot|Abstand|Kathete|Hypotenuse|Seitenlänge)\s+(?:von\s+)?$/u;
/** vor einem einzelnen Buchstaben: nur „Seite a“, „Strecke c“ … sind Längen („Länge von n“ ist der Betrag eines Vektors) */
const NOT_VEC_BEFORE_LETTER = /(?:Strecken?|Seiten?|Kanten?|Kathete|Hypotenuse)\s+$/u;

/** Blöcke, in denen ein Buchstabe im Text ein Skalar ist, obwohl er in einer Herleitung als Vektor vorkommt */
const NOT_VEC_IN: Record<string, string[]> = { "abstand-koordinatenebenen-achsen": ["x"] };

const nameOf = (letters: string, sub?: string) => letters + (sub ? SUBS[Number(sub)] : "");
const texOf = (name: string): string => {
  const base = name.replace(/[₀-₉]+$/u, "");
  const sub = [...name.slice(base.length)].map((c) => SUBS.indexOf(c)).join("");
  return (base.length > 1 ? `\\overrightarrow{${base}}` : `\\vec{${base}}`) + (sub ? `_{${sub}}` : "");
};

/** Geraden heißen g, h (g(t) ist keine Vektor-Beschriftung) */
const LINE_NAMES = new Set(["g", "h"]);

/** Namen aller Vektoren, die in den Formeln der Aufgabe vorkommen */
function collectNames(value: unknown, into: Set<string>): void {
  if (typeof value === "string") {
    for (const m of value.matchAll(/\\vec\{([a-z])\}(?:_\{?(\d)\}?)?/g)) if (!LINE_NAMES.has(m[1])) into.add(nameOf(m[1], m[2]));
    for (const m of value.matchAll(/\\overrightarrow\{([A-Z]{2})\}/g)) into.add(m[1]);
    for (const m of value.matchAll(/(?<![\p{L}\d])([A-Za-z]{1,2})⃗([₀-₉]*)/gu)) into.add(m[1] + m[2]);
  } else if (Array.isArray(value)) value.forEach((v) => collectNames(v, into));
  else if (value && typeof value === "object") for (const v of Object.values(value)) collectNames(v, into);
}

function markText(text: string, names: string[], re: RegExp): string {
  if (!text) return text;
  return text.split(/(\$[^$]*\$|¤[^¤]*¤)/u).map((seg, i) => {
    if (i % 2 || !seg) return seg;
    return seg.replace(re, (m: string, ...args: unknown[]) => {
      const groups = args.slice(0, -2) as (string | undefined)[];
      const off = args[args.length - 2] as number;
      const [barL, vec, barR, coord] = groups;
      const before = seg.slice(0, off);
      if (coord) return `${MARK}${coord[0]}_{${SUBS.indexOf(coord[1])}}${MARK}`;
      if (!vec || !names.includes(vec)) return m;
      // Teilaufgabe „a)“, Strecken/Seiten
      if (!barL && seg[off + m.length] === ")" && /(?:^|[\s(])$/.test(before)) return m;
      if (!barL && (vec.length > 1 ? NOT_VEC_BEFORE : NOT_VEC_BEFORE_LETTER).test(before)) return m;
      const tex = texOf(vec);
      return barL && barR ? `${MARK}\\left|${tex}\\right|${MARK}` : `${barL ?? ""}${MARK}${tex}${MARK}${barR ?? ""}`;
    });
  }).join("");
}

/** Tiefe Kopie der Aufgabe mit Pfeil-Formeln (siehe oben); ohne Vektoren in den Formeln unverändert */
/** Buchstaben, die in den Formeln der Aufgabe zugleich als Zahl/Parameter stehen (z. B. „3 − a“ neben \vec{a} = OA): im Text kein Pfeil */
function scalarLetters(value: unknown, into: Set<string>): void {
  if (typeof value === "string") {
    if (!value.includes("\\")) return;
    const bare = value.replace(/\\(?:vec|overrightarrow)\{[^}]*\}/g, "").replace(/\\(?:text|mathrm|lbl|slot)\{[^}]*\}/g, "").replace(/\\[a-zA-Z]+/g, " ").replace(/\{[a-z]*matrix\}|\{aligned(?:at)?\}/g, " ");
    for (const m of bare.matchAll(/(?<![A-Za-z\d_])([a-ce-ms-vx])(?![A-Za-z_^])/g)) into.add(m[1]);
  } else if (Array.isArray(value)) value.forEach((v) => scalarLetters(v, into));
  else if (value && typeof value === "object") for (const v of Object.values(value)) scalarLetters(v, into);
}

/** Je Aufgabe, die gar keine Vektoren-Namen hat, bleibt alles wie es ist. `block` nennt Ausnahmen (Buchstaben, die dort Skalare sind). */
export function vecMark<T>(draft: T, block = ""): T {
  const names = new Set<string>();
  collectNames(draft, names);
  // „u = AB“, „p = AD“: der Name rechts vom Gleichheitszeichen ist derselbe Vektor wie links
  const eqPairs = new Set<string>();
  const seeEq = (value: unknown): void => {
    if (typeof value === "string") { for (const m of value.matchAll(/(?<![\p{L}\d])([a-z]) = ([A-Z]{2})(?![\p{L}\d])/gu)) if (names.has(m[1])) eqPairs.add(m[2]); }
    else if (Array.isArray(value)) value.forEach(seeEq);
    else if (value && typeof value === "object") Object.values(value).forEach(seeEq);
  };
  seeEq(draft);
  eqPairs.forEach((n) => names.add(n));
  const scalars = new Set<string>(NOT_VEC_IN[block] ?? []);
  scalarLetters(draft, scalars);
  for (const n of [...names]) if (scalars.has(n)) names.delete(n);
  if (!names.size) return draft;
  const list = [...names].sort((a, b) => b.length - a.length);
  const esc = list.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // Gruppen: 1 = linker Betragsstrich, 2 = Name, 3 = rechter Strich, 4 = Koordinate x₁ x₂ x₃
  const reOrdered = new RegExp(`(?<![\\p{L}\\d_\\\\])(?:(\\|)?(${esc.join("|")})(\\|)?|(x[₁₂₃]))(?![\\p{L}\\d₀-₉_^\u20D7])`, "gu");
  const wrap = (label: string): string => (names.has(label) ? `${MARK}${texOf(label)}${MARK}` : label);
  const walk = (value: unknown, key: string | null, parent: Record<string, unknown> | null, inVectors: boolean): unknown => {
    if (typeof value === "string") {
      if (!key || !TEXT_KEYS.has(key)) return value;
      if (key === "label") return parent && (parent.arrow === true || inVectors) ? wrap(value) : value;
      return markText(value, list, reOrdered);
    }
    if (Array.isArray(value)) return value.map((v) => walk(v, key, parent, inVectors));
    if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
      const obj = value as Record<string, unknown>;
      return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, walk(v, k, obj, inVectors || k === "vectors")]));
    }
    return value;
  };
  return walk(draft, null, null, false) as T;
}
