// Beschriftungen in Abbildungen: welche Teile sind mathematische Namen (kursiv in der Formelschrift wie im Text, siehe varmark.ts)?
// Gleiche Regel wie im Fließtext, nur ist die Abbildung selbst der Beleg: Variablen, Funktions- und Punktnamen (x, f, f′, P₁,
// ABC, A′B′C′, α) werden kursiv; Zahlen, Maße mit Einheit („5 cm“, „71°“), Wörter („Hafen“, „Lkw“), Funktionsnamen wie sin/cos,
// Abkürzungen, römische Zahlen und Beschriftungen nach „Figur“, „Weg“ … („Figur A“) bleiben aufrecht.

import { ABBR, LABEL_BEFORE, ROMAN, UNIT_LETTERS } from "./nameRegeln";

export interface LabelPart { text: string; name: boolean }

/** Einheitenzeichen, die sonst auch Namen sind: aufrecht nur in „Größe in Einheit“ */
const SI_LETTERS = new Set(["J", "N", "W", "V", "A"]);
/** davor steht eine Größe: Formelzeichen („E in “, „U₁ in “) oder ihr Name („Zugkraft in “). „Steigung in A“ bleibt ein Punkt. */
const QUANTITY_IN = /(?:(?:^|[\s(])Δ?[A-Za-zα-ωϕϑ][′'″]*[₀-₉]*|[Kk]raft|[Ee]nergie|[Ss]pannung|[Ss]tärke|[Ll]eistung|[Aa]rbeit|[Ww]ärme|[Ss]trom|Last)\s+in\s+$/u;

/** Buchstabengruppe mit Strichen und Indizes: „A′B′C′“, „P₁“, „x₀“, „f′“, „Hafen“ */
const TOKEN = /(?:[A-Za-zÄÖÜäöüßα-ωϕϑ][′'″]*[₀-₉]*)+/gu;

function isName(tok: string, before: string, after: string): boolean {
  const letters = tok.replace(/[′'″₀-₉]/g, "");
  if (/[ÄÖÜäöüß]/.test(letters)) return false;
  if (/^[A-Za-z]$/.test(letters) || /^[α-ωϕϑ]$/u.test(letters)) {
    if (SI_LETTERS.has(letters) && tok === letters && QUANTITY_IN.test(before) && /^(?:$|[\s)\],;/·²³⁻])/.test(after)) return false; // „E in J“, „F in N“
    if (/[\d][\s  ]*$/.test(before) && UNIT_LETTERS.has(letters) && /[\s  ]$/.test(before)) return false; // „5 m“
    if (UNIT_LETTERS.has(letters) && /(?:^|[^\p{L}])(?:in|Einheit|pro|je)\s+$|(?:mm|cm|dm|km|m|kg|g|ml|l|t|€|ct)\/$/u.test(before)) return false; // „t in s“, „km/h“
    if (/^[CF]$/.test(letters) && /°$/.test(before)) return false; // „0 °C“
    if (LABEL_BEFORE.test(before) && !/^[\s  ]*[+−·=<>≤≥]/.test(after)) return false; // „Figur A“ – aber „Feld n + 1“ ist ein Term
    if (/^\./.test(after) && /[a-z]/.test(letters)) return false; // „z. B.“
    if (/^-\p{L}/u.test(after)) return false; // Wortteil „U-Boot“, „E-Mail“
    if (/^\)/.test(after) && !before.includes("(")) return false; // „a)“
    if (letters === "I" && !/[′'₀-₉]/.test(tok)) return false; // römisch
    return true;
  }
  // Punktgruppe: nur Großbuchstaben (je mit Strich/Index), 2–4 Stück, keine Abkürzung, keine römische Zahl
  if (/^[A-Z]{2,4}$/.test(letters) && !ABBR.has(letters) && !ROMAN.test(letters)) return true;
  return false;
}

/** Zerlegt eine Beschriftung in Namen (kursiv) und übrigen Text (aufrecht) */
export function labelNameParts(label: string): LabelPart[] {
  if (!label) return [{ text: label, name: false }];
  // Mit Dollarzeichen legt die Aufgabe selbst fest, was kursiv ist: „$t$ in s“, „ln($I$)“. Zwischen den Zeichen stehen nur Buchstaben mit
  // Strich oder Index (sonst bleibt die Beschriftung unverändert), der Rest bleibt aufrecht (auch einzelne Einheitenbuchstaben und „I“).
  if (label.includes("$")) {
    const segs = label.split("$");
    const simple = segs.length % 2 === 1 && segs.every((seg, i) => i % 2 === 0 || /^(?:[A-Za-zα-ωϕϑΑ-Ω][′'″]*[₀-₉]*)+$/u.test(seg));
    if (!simple) return [{ text: label, name: false }];
    return segs.flatMap((seg, i) => (seg ? [{ text: i % 2 ? seg.replace(/'/g, "′") : seg, name: i % 2 === 1 }] : []));
  }
  const parts: LabelPart[] = [];
  let last = 0;
  const push = (text: string, name: boolean) => {
    if (!text) return;
    const prev = parts[parts.length - 1];
    if (prev && prev.name === name) prev.text += text;
    else parts.push({ text, name });
  };
  for (const m of label.matchAll(TOKEN)) {
    const start = m.index ?? 0, tok = m[0];
    const name = isName(tok, label.slice(0, start), label.slice(start + tok.length));
    push(label.slice(last, start), false);
    push(name ? tok.replace(/'/g, "′") : tok, name);
    last = start + tok.length;
  }
  push(label.slice(last), false);
  return parts;
}

/** die ganze Beschriftung ist ein Name („A“, „f′“, „P₁“) */
export const isMathName = (label: string): boolean => { const p = labelNameParts(label); return p.length === 1 && p[0].name; };
