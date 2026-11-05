// Verfahrenswahl beim schriftlichen Rechnen (src/content/methods.ts): Bezeichnungen für Lehrkraft und Admin.
//
// Dieselbe Fehlerart (Code) heißt je Verfahren anders: „Übertrag vergessen“ beim Ergänzen ist „Nachbarziffer nicht
// verringert“ beim Entbündeln. Kinder sehen das Stichwort ihres Verfahrens; Lehrkräfte (Lernstand, „Das fällt auf“,
// Gesprächsbogen, MCP) sehen ein neutrales Stichwort, damit Kinder mit verschiedenen Verfahren in einer Zeile landen.
// Jeder verfahrensabhängige Code (jeder Eintrag in src/content/blocks/kinds-*.ts) braucht hier einen Eintrag – auch neue
// Codes ohne Gegenstück (sd.* Entbündeln, gm.* Gittermethode, dk.* Kurzform); Prüfung: server/tests/methods-server.test.ts.

import { CALC_OPS, parseComboKey, type CalcMethod, type CalcOp } from "@schule/luecken/src/content/methods";

/** neutrale Stichwörter je Fehlercode (PLAN 2.3) */
export const NEUTRAL_TAGS: Readonly<Record<string, string>> = {
  // Subtraktion: Ergänzen mit Erweitern (Übertrag) ↔ Abziehen mit Entbündeln
  "ss.uebertrag-vergessen": "Stellenübergang vergessen",
  "ss.uebertrag-zu-viel": "Unnötiger Stellenübergang",
  "ss.hole-uebertrag": "Stellenübergang in der Spalte",
  "ss.uebertrag-groesse": "Stellenübergang falsch groß",
  "sw.kleinere-groessere": "Kleinere von größerer Ziffer",
  "sw.null-oben": "Null im Minuenden",
  "sw.untere-ziffer-stehen": "Null im Minuenden",
  "sw.ergaenzung": "Rechenfehler in der Spalte",
  "sl.ergaenzung-zehn": "Spalte mit Stellenübergang",
  "sach.cent-entbuendeln": "Euro für die Cent",
  // nur beim Entbündeln
  "sd.verringert-falsch": "Verringerte Ziffer falsch (Entbündeln)",
  "sd.zehn-fehlt": "Entbündelte 10 vergessen",
  // nur in der Gittermethode
  "gm.zehner-einer-vertauscht": "Gitter: Zehner und Einer vertauscht",
  "gm.kaestchen-zwei-ziffern": "Gitter: Produkt in einem Dreieck",
  "gm.diagonal-uebertrag": "Gitter: Übertrag der Diagonale vergessen",
  "gm.diagonale-falsch": "Gitter: Diagonale falsch addiert",
  "gm.diagonale-zwei-ziffern": "Gitter: zwei Ziffern in einem Feld",
  "gm.diagonale-zehnerziffer": "Gitter: Zehner- statt Einerziffer",
  "gm.ablese-richtung": "Gitter: falsch herum abgelesen",
  "gm.zeile-fehlt": "Gitter: Zeile fehlt",
  "gm.zeilen-mehr": "Gitter: zu viele Zeilen",
  // Division: Langform ↔ Kurzform
  "sw.div-abziehen": "Nicht abgezogen",
  "dk.rest-falsch": "Rest falsch (Kurzform)",
  "dk.produkt-statt-rest": "Produkt statt Rest (Kurzform)",
};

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
