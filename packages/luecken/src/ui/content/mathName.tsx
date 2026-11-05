// Namen in Abbildungs-Beschriftungen kursiv in der Formelschrift (wie im Text und in den Formeln): „A“, „f′“, „P₁“, „α“.
// Die Buchstaben werden zu Unicode-„Mathematical Italic“ (wie in den Formeln), die Schrift setzt .mm-name (content.css).
import type { ReactNode } from "react";
import { labelNameParts } from "../../content/labelName";
import { mathItalic } from "./mathItalic";

/** griechische Kleinbuchstaben → mathematisch kursiv (α U+1D6FC …, ϑ ϕ eigene Stellen) */
function greekItalic(text: string): string {
  return text.replace(/[α-ωϑϕΑ-Ω]/gu, (ch) => {
    if (ch === "ϑ") return "\u{1D717}";
    if (ch === "ϕ") return "\u{1D719}";
    const cp = ch.codePointAt(0)!;
    // Großbuchstaben (Φ, Ω): mathematisch kursiv ab U+1D6E2 (Α bis Ρ), Σ bis Ω ab U+1D6F4
    if (cp < 0x3B1) return cp === 0x3A2 ? ch : String.fromCodePoint(cp <= 0x3A1 ? 0x1D6E2 + (cp - 0x391) : 0x1D6F4 + (cp - 0x3A3));
    return String.fromCodePoint(0x1D6FC + (cp - 0x3B1));
  });
}

export const nameGlyphs = (text: string): string => greekItalic(mathItalic(text));

/** Inhalt eines SVG-<text>: Namen als <tspan class="mm-name">, Rest unverändert */
export function svgName(text: string | undefined | null): ReactNode {
  if (!text) return text;
  const parts = labelNameParts(text);
  if (parts.length === 1 && !parts[0].name) return text;
  return parts.map((p, i) => (p.name ? <tspan key={i} className="mm-name">{nameGlyphs(p.text)}</tspan> : p.text));
}

/** dasselbe für HTML-Beschriftungen (3D-Ansicht): füllt el */
export function domName(el: HTMLElement, text: string): void {
  const parts = labelNameParts(text);
  el.textContent = "";
  for (const p of parts) {
    if (!p.name) { el.append(p.text); continue; }
    const span = document.createElement("span");
    span.className = "mm-name";
    span.textContent = nameGlyphs(p.text);
    el.append(span);
  }
}
