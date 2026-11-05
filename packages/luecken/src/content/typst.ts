// Formeln in Freitexten der Lehrkraft (Einleitung, Überschriften, Hinweise, Notizen): Typst-Mathe-Syntax zwischen $…$,
// z. B. „Übt $x^2 + 1/2$“. Umwandlung Typst → TeX mit tex2typst (typst2tex, Apache-2.0), gesetzt wird wie alle Formeln
// mit Temml (math.ts). Fehlerhafte Formeln bleiben als Text stehen; der Editor zeigt dazu einen Hinweis am Feld.
// (Später: PDF-Arbeitsblätter mit echtem Typst auf dem Server – dann gehen dieselben Texte unverändert an Typst.)

import { typst2tex } from "tex2typst";
import { renderMath } from "./math";

/** Stück eines Freitexts: Text oder Formel (tex = umgewandelt; error = nicht lesbar, dann als Text zeigen) */
export type TeacherPart = { kind: "text"; text: string } | { kind: "math"; source: string; tex?: string; error?: string };

const DOLLAR = /\$([^$\n]{1,300})\$/g;

/**
 * Typst-Mathe → TeX. Deutsche Dezimalzahlen: „1,5“ (ohne Leerzeichen) bleibt eine Zahl (in Typst trennt das Komma sonst).
 * Wirft bei Syntaxfehlern.
 */
export function typstMathToTex(source: string): string {
  const prepared = source.replace(/(\d),(?=\d)/g, "$1.");
  const tex = typst2tex(prepared, { blockMathMode: false });
  // Dezimalpunkt zurück zum Komma; mehrstellige Zahlen bleiben zusammen
  // [ … ]_a^b mit Bruch darin (Stammfunktion mit Grenzen): hohe Klammern, sonst stehen die Grenzen schief
  const out = tex
    .replace(/(\d)\.(?=\d)/g, "$1{,}")
    .replace(/\[((?:[^[\]])*?\\frac(?:[^[\]])*?)\](?=[_^])/g, "\\left[$1\\right]");
  renderMath(out, { display: false, throwOnError: true });
  return out;
}

/** Freitext in Text- und Formelstücke zerlegen (Formeln umgewandelt; nur $…$ mit Inhalt zählt als Formel) */
export function splitTeacherText(text: string): TeacherPart[] {
  const out: TeacherPart[] = [];
  let last = 0;
  for (const match of text.matchAll(DOLLAR)) {
    const start = match.index ?? 0;
    if (!match[1].trim()) continue;
    if (start > last) out.push({ kind: "text", text: text.slice(last, start) });
    try {
      out.push({ kind: "math", source: match[1], tex: typstMathToTex(match[1]) });
    } catch (error) {
      out.push({ kind: "math", source: match[1], error: (error as Error).message });
    }
    last = start + match[0].length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

/** Formeln im Text, die sich nicht lesen lassen (für den Hinweis im Editor) */
export const teacherTextErrors = (text: string): string[] =>
  text.includes("$") ? splitTeacherText(text).flatMap((part) => (part.kind === "math" && part.error ? [part.source] : [])) : [];

/** Freitext als reiner Text (Formeln in lesbarer Typst-Form bleiben, wie getippt) – z. B. für title-Attribute */
export const teacherPlain = (text: string) => text.replace(DOLLAR, (_, source: string) => source.trim());
