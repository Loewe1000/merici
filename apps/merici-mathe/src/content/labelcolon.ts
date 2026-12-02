// Beschriftungs-Doppelpunkt vor einer Rechnung („x = −2: 2 · (4 − (−2))“, „Für x = 3: 4 · 5 + 2“, „Probe: 3 + 4 = 7“).
// Direkt vor einer Rechnung liest ein Kind den Doppelpunkt als Geteilt-Zeichen („−2 : 2 · …“). Darum bricht die Anzeige
// nach so einem Doppelpunkt die Zeile um: oben die Beschriftung, darunter die Rechnung. Nur Anzeige – die Texte der
// Generatoren (und damit die Aufgabenschlüssel) bleiben unverändert.
//
// Beschriftungs-Doppelpunkt: kein Leerzeichen davor, Leerzeichen (oder ein Eingabefeld) dahinter, davor eine kurze
// Beschriftung, dahinter eine Rechnung (beginnt mit Zahl, Klammer, Minus, Wurzel, Eingabefeld oder einer Variablen mit
// Rechenzeichen und enthält ein Rechen- oder Vergleichszeichen).
// Nicht gemeint: Geteilt „a : b“ (Leerzeichen auf beiden Seiten), Uhrzeit „12:30“, Verhältnis „3:4“, „z. B.: …“, Doppelpunkt
// vor Fließtext („Tipp: Rechne zuerst …“) oder vor einem bloßen Wert („Zähler: 3“).

/** Platzhalter für ein Eingabefeld in Tail-Texten (Aufgabenzeilen mit Lücken) */
export const GAP_MARK = "□";

/** Operanden-Ende vor einem zweistelligen Rechenzeichen (Zahl, Buchstabe, Klammer zu, Einheit, Lücke) */
const OPERAND_END = String.raw`[\p{L}\d)\]%°€′'²³₀-₉□]`;
/** zweistelliges Rechenzeichen („3 · 4“, „5 − 2“, „a + b“) oder Vergleich/Gleichheit – ein bloßes Vorzeichen („−5“) zählt nicht */
const OPERATOR = new RegExp(String.raw`[=<>≤≥≈≠]|${OPERAND_END}\s*[+−·×÷*^]|${OPERAND_END}\s+[:-]\s`, "u");
/** so beginnt eine Rechnung mit Zahl: Ziffer, Klammer, Minus, Lücke */
const NUMBER_START = /^[\d(\[|−□√]/;
/** oder mit einer Variablen, die gleich mit Rechenzeichen weitergeht („x + 3 = 5“) – nur hinter einer Zahl/Variablen als Beschriftung */
const VAR_START = /^[A-Za-zΑ-Ωα-ω][\d₀-₉′']*(?:\([^()]*\))?\s*(?:[=+−·×÷*<>≤≥≈≠^²³]|\s:\s)/;
/** Zeichen vor dem Doppelpunkt, die ihn missverständlich machen (Zahl, Klammer, Einheit, Einzelbuchstabe) */
const CONFUSABLE_END = /(?:[\d)\]%°€′'²³₀-₉□]|(?<![\p{L}])[\p{L}])$/u;
const COLON = /(?<=\S):(?:[ \u00a0\u202f]+(?=\S)|(?=□))/gu;
/** Satzende bzw. andere Grenze, hinter der eine neue Beschriftung beginnt */
const BOUNDARY = /[.?!;]\s+(?=\S)/g;

const MAX_LABEL_CHARS = 48;
const MAX_LABEL_WORDS = 4;
/** höchstens so viele längere Wörter (ab 4 Buchstaben) in der Rechnung dahinter – mehr ist ein Satz mit Rechnung, keine Rechenzeile */
const MAX_PROSE_WORDS = 1;

/** Wörter mit drei oder mehr Buchstaben hintereinander */
const hasLongWord = (text: string) => /\p{L}{3,}/u.test(text);

/**
 * Index, bis zu dem (ausschließlich) die Beschriftung samt Doppelpunkt reicht, oder null.
 * `text` ist das Textstück, `tail` der Text dahinter in derselben Zeile (Lücken als „□“) – die Rechnung darf dort weitergehen.
 */
export function labelColonEnd(text: string, tail = ""): number | null {
  if (!text.includes(":")) return null;
  const full = text + tail;
  for (const match of full.matchAll(COLON)) {
    const colon = match.index ?? 0;
    if (colon >= text.length) break;
    const before = full.slice(0, colon);
    // Beginn der Beschriftung: nach dem letzten Satzende/Doppelpunkt (sonst Textanfang)
    let start = 0;
    for (const b of before.matchAll(BOUNDARY)) start = (b.index ?? 0) + b[0].length;
    const label = before.slice(start);
    if (!label || label.length > MAX_LABEL_CHARS || label.split(/\s+/).length > (hasLongWord(label) ? MAX_LABEL_WORDS : 3 * MAX_LABEL_WORDS)) continue;
    if (/[$*]|\s:\s|:\s|[.?!;]\s/.test(label) || /[.?!;]$/.test(label)) continue;
    // Komma + Leerzeichen nur in reinen Rechen-Beschriftungen („a = −1, b = 2“), nicht in Sätzen
    if (/,\s/.test(label) && hasLongWord(label)) continue;
    // mitten im Text nur, wenn der Doppelpunkt hinter Zahl/Klammer/Variable steht (sonst liest niemand „geteilt“)
    const confusable = CONFUSABLE_END.test(label);
    if (start > 0 && !confusable) continue;
    const rest = full.slice(colon + 1).trimStart();
    if (!(NUMBER_START.test(rest) || (confusable && VAR_START.test(rest)))) continue;
    // die Rechnung steht gleich vorn (bis zum ersten längeren Wort), nicht erst irgendwo im Satz dahinter
    if (!OPERATOR.test(rest.split(/\p{L}{4,}/u)[0])) continue;
    // eine zweite Beschriftung dahinter („A: 3 · 2 · B: 4 · 1“, Listen): nicht nur die erste abbrechen
    if (/\S: \S/.test(rest)) continue;
    if ((rest.match(/\p{L}{4,}/gu) ?? []).length > MAX_PROSE_WORDS) continue;
    // Doppelpunkt in einer Klammer („(Hinweis: 3 + 4)“): nicht auseinanderreißen
    const open = (rest.match(/[(]/g) ?? []).length, close = (rest.match(/[)]/g) ?? []).length;
    if (close > open) continue;
    return colon + 1;
  }
  return null;
}

/** Beschriftung („x = −2:“) und Rechnung („2 · (4 − (−2)) = 12“) trennen – null, wenn kein Beschriftungs-Doppelpunkt vor einer Rechnung steht */
export function splitLabelColon(text: string, tail = ""): { label: string; rest: string } | null {
  const end = labelColonEnd(text, tail);
  if (end === null) return null;
  return { label: text.slice(0, end), rest: text.slice(end).replace(/^[ \u00a0\u202f]+/, "") };
}
