// Verfahrenswahl beim schriftlichen Rechnen (src/content/methods.ts): Bezeichnungen für Lehrkraft und Admin.
//
// Dieselbe Fehlerart (Code) heißt je Verfahren anders: „Übertrag vergessen“ beim Ergänzen ist „Nachbarziffer nicht
// verringert“ beim Entbündeln. Kinder sehen das Stichwort ihres Verfahrens; Lehrkräfte (Lernstand, „Das fällt auf“,
// Gesprächsbogen, MCP) sehen ein neutrales Stichwort, damit Kinder mit verschiedenen Verfahren in einer Zeile landen.
// Jeder verfahrensabhängige Code braucht hier einen Eintrag. Noch gibt es keine Übungen mit Verfahrenswahl (leer).

import { CALC_OPS, parseComboKey, type CalcMethod, type CalcOp } from "@schule/luecken/src/content/methods";

/** neutrale Stichwörter je Fehlercode (PLAN 2.3) */
export const NEUTRAL_TAGS: Readonly<Record<string, string>> = {};

/** neutrales Stichwort einer Fehlerart (für Lehrkräfte), null = keins → das Stichwort selbst nehmen */
export function neutralTag(code: string | null | undefined): string | null {
  return code ? NEUTRAL_TAGS[code] ?? null : null;
}

/** Rechenarten, wie Lehrkräfte sie lesen */
export const CALC_OP_LABELS: Readonly<Record<CalcOp, string>> = {
  add: "Addition",
  sub: "Subtraktion",
  mul: "Multiplikation",
  div: "Division",
};

/** Verfahren, kurz (Rundenprotokoll „gerechnet mit Ergänzen“, Fehler-Auswertung) */
export const METHOD_LABELS: { readonly [O in CalcOp]: Readonly<Record<CalcMethod<O>, string>> } = {
  add: { unten: "Übertrag unten", oben: "Übertrag oben" },
  sub: { ae: "Entbündeln", ee: "Ergänzen" },
  mul: { standard: "Teilprodukte untereinander", gitter: "Gittermethode" },
  div: { lang: "Langform", kurz: "Kurzform" },
};

/** Bezeichnung eines Verfahrens; null = unbekannt */
export function methodLabel(op: CalcOp, method: string | null | undefined): string | null {
  if (!method) return null;
  return (METHOD_LABELS[op] as Readonly<Record<string, string>>)[method] ?? null;
}

/**
 * Bezeichnung einer Fassung (Task.verfahren, comboKey) für Lehrkräfte: "sub=ae" → "Entbündeln",
 * "add=oben,sub=ae" → "Übertrag oben, Entbündeln"; leer/ungültig → null.
 */
export function variantLabel(key: string | null | undefined): string | null {
  if (!key) return null;
  const combo = parseComboKey(key);
  const parts = CALC_OPS.flatMap((op) => { const label = methodLabel(op, combo[op]); return label ? [label] : []; });
  return parts.length ? parts.join(", ") : null;
}
