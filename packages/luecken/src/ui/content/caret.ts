// Cursor in den eigenen Eingabefeldern (Zahl, Term, Gleichung, Intervall, Umformungskette): Position bzw. Auswahl im
// Eingabetext, Einfügen/Löschen an der Stelle und die Zuordnung Tipp-Position → Zeichen. Die Felder zeigen formatierten
// Text (Minuszeichen, Abstände, Hochzahlen); jedes Zeichen des Eingabetexts wird dazu als eigenes Element mit data-ci
// (Index im Eingabetext) gezeichnet.

/** Auswahl im Eingabetext; anchor = focus ist ein einfacher Cursor */
export interface Sel { anchor: number; focus: number }

export const selStart = (sel: Sel) => Math.min(sel.anchor, sel.focus);
export const selEnd = (sel: Sel) => Math.max(sel.anchor, sel.focus);
export const collapsed = (sel: Sel) => sel.anchor === sel.focus;
export const caretAt = (pos: number): Sel => ({ anchor: pos, focus: pos });

/** Zeichengruppen, die als Ganzes eingefügt werden und als Ganzes gelöscht werden (kein Cursor mittendrin) */
const ATOM = /^(sin\(|cos\(|ln\(|\^\(|√\(|\)\/\()/;

/** erlaubte Cursorstellen 0 … text.length (nicht mitten in „sin(“, „ln(“, „^(“, „√(“ und dem Bruch-Übergang „)/(“) */
export function caretStops(text: string): boolean[] {
  const ok = new Array<boolean>(text.length + 1).fill(true);
  for (let i = 0; i < text.length; i++) {
    const atom = ATOM.exec(text.slice(i));
    if (!atom) continue;
    for (let k = 1; k < atom[0].length; k++) ok[i + k] = false;
    i += atom[0].length - 1;
  }
  return ok;
}

const clamp = (pos: number, text: string) => Math.max(0, Math.min(text.length, pos));

/** nächste erlaubte Stelle (dir 0: die nächstgelegene, bei Gleichstand links) */
export function snapCaret(text: string, pos: number, dir: -1 | 0 | 1 = 0): number {
  const ok = caretStops(text);
  let p = clamp(pos, text);
  if (ok[p]) return p;
  if (dir !== 0) { while (p > 0 && p < text.length && !ok[p]) p += dir; return p; }
  for (let d = 1; d <= text.length; d++) {
    if (p - d >= 0 && ok[p - d]) return p - d;
    if (p + d <= text.length && ok[p + d]) return p + d;
  }
  return text.length;
}

/** ein Schritt nach links/rechts (überspringt „sin(“ usw. als Ganzes) */
export function stepCaret(text: string, pos: number, dir: -1 | 1): number {
  const ok = caretStops(text);
  let p = clamp(pos, text) + dir;
  while (p > 0 && p < text.length && !ok[p]) p += dir;
  return clamp(p, text);
}

/** Pfeiltaste/Pfeil-Taste im Tastenfeld: Cursor bewegen; extend = Auswahl erweitern (Umschalt) */
export function moveSel(text: string, sel: Sel, dir: -1 | 1, extend = false): Sel {
  if (extend) return { anchor: sel.anchor, focus: stepCaret(text, sel.focus, dir) };
  // Auswahl: der erste Druck springt an ihren Rand
  if (!collapsed(sel)) return caretAt(dir < 0 ? selStart(sel) : selEnd(sel));
  return caretAt(stepCaret(text, sel.focus, dir));
}

const WORD = /[0-9,a-zA-Zπ²³⁰¹⁴⁵⁶⁷⁸⁹⁻√]/;

/** Doppeltipp: das Glied um die Stelle (Zahl mit Variablen, „4a“, „3x²“), sonst das Zeichen dahinter */
export function wordAt(text: string, pos: number): Sel {
  let a = clamp(pos, text), b = a;
  while (a > 0 && WORD.test(text[a - 1])) a--;
  while (b < text.length && WORD.test(text[b])) b++;
  if (a === b) {
    if (b < text.length) b = stepCaret(text, b, 1);
    else if (a > 0) a = stepCaret(text, a, -1);
  }
  return { anchor: a, focus: b };
}

export interface Edit { text: string; sel: Sel }

/** Rücktaste (dir −1) bzw. Entf (dir 1): Auswahl oder das Zeichen (bzw. „sin(“) vor/hinter dem Cursor */
export function deleteAt(text: string, sel: Sel, dir: -1 | 1): Edit | null {
  let a = selStart(sel), b = selEnd(sel);
  if (a === b) {
    if (dir < 0) { if (a === 0) return null; a = stepCaret(text, a, -1); }
    else { if (b === text.length) return null; b = stepCaret(text, b, 1); }
  }
  return { text: text.slice(0, a) + text.slice(b), sel: caretAt(a) };
}

/**
 * Taste an der Cursorstelle: die bisherige Tastenlogik (die nur ans Ende anhängt) wirkt auf den Text VOR dem Cursor,
 * der Rest bleibt dahinter stehen. Eine Auswahl wird ersetzt. valid prüft das Ergebnis (Länge, ein „=“ …).
 * null = Taste ändert nichts.
 */
export function insertAt(text: string, sel: Sel, apply: (before: string) => string, valid: (next: string) => boolean = () => true): Edit | null {
  const a = selStart(sel), b = selEnd(sel);
  const before = text.slice(0, a), after = text.slice(b);
  const nextBefore = apply(before);
  // Taste passt hier nicht: nichts ändern (auch eine Auswahl bleibt stehen)
  if (nextBefore === before) return null;
  const next = nextBefore + after;
  if (next !== text && !valid(next)) return null;
  return { text: next, sel: caretAt(nextBefore.length) };
}

/**
 * Anzeige-Stücke je Zeichen des Eingabetexts: shown ist die formatierte Anzeige (Minuszeichen, Abstände, Tausender-
 * Abstände, vorgesetzte 0). Eingefügte Zeichen hängen vorn am folgenden Stück (der Cursor steht dann direkt am Zeichen),
 * übrig gebliebene hinten am letzten. Leerzeichen im Eingabetext werden nicht gezeigt.
 */
export function alignChunks(source: string, shown: string): string[] {
  const same = (a: string, b: string) => a === b || ((a === "-" || a === "–") && b === "−") || (a === "*" && b === "·");
  const chunks: string[] = [];
  let p = 0;
  for (const ch of source) {
    if (/\s/.test(ch)) { chunks.push(""); continue; }
    let q = p;
    while (q < shown.length && !same(ch, shown[q])) q++;
    if (q >= shown.length) { chunks.push(""); continue; }
    chunks.push(shown.slice(p, q + 1));
    p = q + 1;
  }
  if (p < shown.length) {
    if (chunks.length) chunks[chunks.length - 1] += shown.slice(p);
    else chunks.push(shown.slice(p));
  }
  return chunks;
}

/**
 * Tipp-/Klickposition → Cursorstelle: die Kanten der Zeichen-Elemente ([data-ci], Länge data-cl) im Feld; die nächste
 * Kante gewinnt (waagerecht zählt voll, senkrecht – Hochzahlen – nur wenig). Leeres Feld → 0.
 */
export function caretFromPoint(root: Element, x: number, y: number, text: string): number {
  const leaves = root.querySelectorAll<HTMLElement>("[data-ci]");
  let best = text.length, bestScore = Infinity;
  if (!leaves.length) return text.length;
  let right = -Infinity;
  for (const leaf of leaves) {
    const ci = Number(leaf.dataset.ci);
    const len = Number(leaf.dataset.cl ?? 1);
    const rect = leaf.getBoundingClientRect();
    if (!rect.width && !rect.height) continue;
    right = Math.max(right, rect.right);
    const dy = Math.abs(y - (rect.top + rect.height / 2)) * 0.35;
    for (const [edge, pos] of [[rect.left, ci], [rect.right, ci + len]] as const) {
      const score = Math.abs(x - edge) + dy;
      if (score < bestScore) { bestScore = score; best = pos; }
    }
  }
  // rechts neben allem: ans Ende
  if (x > right) best = text.length;
  return snapCaret(text, best);
}
