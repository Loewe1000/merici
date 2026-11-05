// Formel-Schreibweise einer Werkstatt-Vorlage: TeX (intern, wie alle Aufgaben) oder Typst (für Lehrkräfte oft lesbarer:
// frac(a, b), sqrt(x), x^2). Eine Typst-Vorlage wird vor dem Erzeugen einmal nach TeX umgewandelt; Umschalten im Editor wandelt
// alle Formeln der Vorlage um. Platzhalter {{…}} werden dabei durch Ⓐ, Ⓑ, … geschützt (übersteht tex2typst in beide Richtungen).
//
// Formeln stehen in: Formel-Knoten (tex), Lösungsweg-Zeilen (math), Gesamtlösung (fullWay.math) und
// zwischen $…$ in allen Texten. Lücken: TeX \slot{0} ⇄ Typst slot(0).

import { tex2typst, typst2tex } from "tex2typst";
import { renderMath } from "../math";
import type { WorkshopTemplate } from "./template";

export type Notation = "tex" | "typst";
export const notationOf = (template: Pick<WorkshopTemplate, "notation">): Notation => (template.notation === "typst" ? "typst" : "tex");

const FORMULA_KEYS = new Set(["tex", "math"]);
const TOKENS = [..."ⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩ"];
const PLACEHOLDER = /\{\{[^{}]+\}\}/g;
const DOLLAR = /\$([^$\n]+)\$/g;

export class NotationError extends Error {}

/** Meldung des Formelsatzes (Temml) bzw. der Umwandlung → verständliche deutsche Meldung, nie Rohtext */
export function formulaProblem(technical: string): string {
  const cleaned = technical
    .replace(/\s+at position \d+:[\s\S]*$/, "").replace(/^\s*(?:KaTeX|LaTeX|Temml) parse error:\s*/i, "")
    .replace(/\[[a-z_]+\]/g, "").replace(/\\displaystyle/g, "").replace(/[\u0332\u0333]/g, "").replace(/\s+/g, " ").trim();
  const command = /(?:Unsupported function name|Undefined control sequence):\s*(\\[A-Za-z]+)/.exec(cleaned)?.[1];
  if (command) {
    const name = command.slice(1);
    return `${command} kennt der Formelsatz nicht – schreibe \\operatorname{${name}} (in Typst: op("${name}")) bzw. prüfe den Befehl auf Tippfehler`;
  }
  if (/Function "\\data" is not trusted/.test(cleaned)) return "eine Lücke slot(…) braucht eine Nummer, z. B. slot(0), slot(1)";
  const untrusted = /Function "(\\[A-Za-z]+)" is not trusted/.exec(cleaned)?.[1];
  if (untrusted) return `${untrusted} ist in Werkstatt-Formeln nicht erlaubt`;
  if (/Can't use function '\$'/.test(cleaned)) return "ein Dollarzeichen $ steht mitten in der Formel – $ begrenzt Formeln im Text; in Formel-Feldern (tex, math) steht die Formel ohne $";
  const mismatch = /Mismatch: (\\begin\{[^}]*\}) matched by (\\end\{[^}]*\})/.exec(cleaned);
  if (mismatch) return `${mismatch[1]} wird mit ${mismatch[2]} geschlossen – die Namen müssen gleich sein`;
  const environment = /No such environment: ([A-Za-z*]+)/.exec(cleaned)?.[1];
  if (environment) return `die Umgebung \\begin{${environment}} gibt es nicht`;
  if (/Expected '\\right', got/.test(cleaned) || /Missing \\right/.test(cleaned)) return "ein \\left( hat kein passendes \\right) – beide gehören zusammen";
  if (/got '\\right'/.test(cleaned)) return "ein \\right) hat kein vorangehendes \\left(";
  if (/Expected & or \\\\ or \\cr or \\end/.test(cleaned)) return "ein \\begin{…} wird nicht mit \\end{…} geschlossen";
  if (/got '\\end'/.test(cleaned) || /Expected 'EOF', got '\\end/.test(cleaned)) return "ein \\end{…} hat kein passendes \\begin{…}";
  if (/Expected '\}', got 'EOF'/.test(cleaned)) return "eine geöffnete Klammer { wird nicht geschlossen";
  if (/Expected 'EOF', got '\}'/.test(cleaned)) return "eine Klammer } hat keine öffnende Klammer {";
  if (/Double superscript/i.test(cleaned)) return "zwei Hochzahlen hintereinander (x^2^3) – mit Klammern gruppieren: x^{2^3} oder (x^2)^3";
  if (/Double subscript/i.test(cleaned)) return "zwei Indizes hintereinander (x_1_2) – mit Klammern gruppieren: x_{1_2}";
  if (/Expected group after '\^'|Expected group after '_'/.test(cleaned)) return "nach ^ bzw. _ fehlt die Hochzahl bzw. der Index";
  if (/Unexpected end of input|Expected 'EOF'/.test(cleaned)) return "die Formel bricht mitten im Ausdruck ab";
  if (/Unmatched/i.test(cleaned)) return "eine Klammer ( [ { wird nicht geschlossen oder hat keine Gegenklammer";
  if (/Expected group as argument to '?\\?(\w+)/.test(cleaned)) return `nach ${/Expected group as argument to '?\\?(\w+)/.exec(cleaned)![1]} fehlt die Angabe (eine Zahl oder ein Ausdruck in Klammern)`;
  if (/Got function '\\?(\w+)'/.test(cleaned)) return `an dieser Stelle steht „${/Got function '\\?(\w+)'/.exec(cleaned)![1]}“ ohne die nötige Angabe davor oder danach – fehlt nach ^ oder _ etwas, oder eine Klammer?`;
  if (/Cannot read propert|undefined|\bnull\b/i.test(cleaned)) return "die Formel ist unvollständig – fehlt nach ^ oder _ etwas, oder eine Klammer?";
  const control = /Unimplemented control sequence:\s*(\S*)/.exec(cleaned)?.[1];
  if (control === "_") return "zwei Indizes hintereinander (a_b_c) – mit Klammern gruppieren: a_(b_c)";
  if (control === "^") return "zwei Hochzahlen hintereinander (x^2^3) – mit Klammern gruppieren: x^(2^3) oder (x^2)^3";
  if (control !== undefined) return `${control ? `„${control}“` : "ein Zeichen"} ist in Typst-Formeln nicht bekannt`;
  // nie englischen oder internen Rohtext zeigen
  if (/[A-Za-z]{3,} [A-Za-z]{3,}|Expected|Unsupported|Unexpected|Got /.test(cleaned)) return "die Formel ist unvollständig oder falsch geschrieben – fehlt nach ^ oder _ etwas, oder eine Klammer?";
  return `der Formelsatz kann sie nicht lesen (${cleaned.slice(0, 100)})`;
}

/** Klammern um Brüche, Summen, Wurzeln … (auch hinter Funktionsnamen: f(1/2)) wachsen in Typst von selbst mit: in TeX \left…\right setzen */
const BIG_CONTENT = /\\(?:frac|dfrac|tfrac|sum|prod|int|iint|oint|sqrt|binom|lim|bigcup|bigcap|mid)(?![A-Za-z])/;
function scaleBrackets(tex: string): string {
  const stack: { kind: string; at: number; len: number }[] = [];
  const edits: [number, number, string][] = [];
  const skipGroup = (from: number) => { let depth = 0, j = from; for (; j < tex.length; j++) { if (tex[j] === "{") depth++; else if (tex[j] === "}" && --depth === 0) return j + 1; } return j; };
  for (let i = 0; i < tex.length; ) {
    const ch = tex[i];
    if (ch === "\\") {
      const word = /^\\([A-Za-z]+)/.exec(tex.slice(i))?.[1];
      if (word === "left" || word === "right") { i += word.length + 1; while (tex[i] === " ") i++; i += tex[i] === "\\" ? (/^\\[A-Za-z]+/.exec(tex.slice(i))?.[0].length ?? 2) : 1; continue; }
      if (word && /^(?:text|textrm|textbf|textit|mathrm|operatorname|mbox|class|data|color|textcolor)$/.test(word)) { i += word.length + 1; while (tex[i] === " ") i++; if (tex[i] === "{") i = skipGroup(i); continue; }
      if (!word && (tex[i + 1] === "{" || tex[i + 1] === "}")) {
        if (tex[i + 1] === "{") stack.push({ kind: "{", at: i, len: 2 });
        else { const top = stack[stack.length - 1]; if (top?.kind === "{") { stack.pop(); if (BIG_CONTENT.test(tex.slice(top.at + top.len, i))) edits.push([top.at, 2, "\\left\\{"], [i, 2, "\\right\\}"]); } }
        i += 2; continue;
      }
      i += word ? word.length + 1 : 2; continue;
    }
    if (ch === "(" || ch === "[") stack.push({ kind: ch, at: i, len: 1 });
    else if (ch === ")" || ch === "]") {
      // auch halboffene Intervalle (0, 1] und [0, 1) wachsen mit
      const top = stack[stack.length - 1];
      if (top && (top.kind === "(" || top.kind === "[")) { stack.pop(); if (BIG_CONTENT.test(tex.slice(top.at + 1, i))) edits.push([top.at, 1, `\\left${top.kind}`], [i, 1, `\\right${ch}`]); }
    }
    i++;
  }
  let out = tex;
  for (const [at, len, text] of edits.sort((x, y) => y[0] - x[0])) out = out.slice(0, at) + text + out.slice(at + len);
  return out;
}

// TeX-Befehle ohne Typst-Gegenstück (eigene Befehle der App bzw. Konstrukte, die tex2typst verfälscht)
const TEX_ONLY = new RegExp(`\\\\(${[
  "mk", "cmd", "err", "lbl", "stackrel", "overset", "underset", "class", "data", "tag", "color", "textcolor", "dfrac", "tfrac", "cfrac",
  // Schriftarten, Größen, Abstände, Rahmen: tex2typst lässt sie als bloße Wörter stehen („textrm P r e i s“) – nicht umwandeln
  "textrm", "textnormal", "textbf", "textit", "textsf", "texttt", "textstyle", "bm", "pmb", "phantom", "hphantom", "vphantom", "boxed", "fbox", "colorbox", "raisebox",
  "Huge", "huge", "LARGE", "Large", "large", "small", "footnotesize", "scriptsize", "tiny", "normalsize", "enspace", "thinspace", "negthinspace", "medspace", "thickspace",
  "nobreakspace", "hfill", "vspace", "hspace", "strut", "mathstrut", "smash", "ensuremath", "emph", "xrightarrow", "xleftarrow", "rule",
].join("|")})(?![A-Za-z])`);

/**
 * Gültige Typst-Namen, die die App nicht setzen kann (der Formelsatz hat kein Gegenstück) – mit echtem Typst (0.15) geprüft.
 * Meldung: „gültig in Typst, die App kann es nicht setzen“ statt „kein Typst-Befehl“.
 */
const UNSETTABLE = new Set(("Digamma Sha afghani amp angzarr arrowhead arrows at bag bracket caret cc cedi ceil chevron co convolve copyleft corner currency dash die digamma dong dorome dotless dram earth ellipse errorbar excl fence floor floral guarani harpoon harpoons hash hexa hryvnia jupiter kip lari lat lrm manat mars mercury miny mustache naira neptune note numero parallelogram paren pataca pee penta peso power quest quote rect refmark rest riel riyal rlm rupee saturn semi sha shekel shell smt som spacebar suit tack taka taman tenge tiny togrog underscore uranus venus yuan zero zwj zwnj zws acute.double angle.t angle.dot arrow.stroked arrow.filled arrow.double arrow.not arrow.long arrow.bar arrow.tilde arrow.wave arrow.curve arrow.stroked.t arrow.stroked.b arrow.double.long arrowhead.t arrowhead.b arrows.long ast.double bag.l bag.r bar.double bar.o bowtie.stroked bowtie.l bowtie.r bowtie.filled bowtie.big bowtie.l.r brace.stroked brace.t brace.b bracket.stroked bracket.t bullet.l bullet.r bullet.o bullet.tri chevron.double chevron.dot circle.tiny colon.double colon.tri comma.rev convolve.o corner.l corner.r corner.t corner.b dagger.l dagger.r dash.double dash.wave diamond.dot divides.rev dot.big ellipse.stroked ellipse.filled emptyset.l emptyset.r epsilon.rev eq.o eq.dot errorbar.stroked errorbar.filled errorbar.circle excl.double fence.double fence.l.double fence.r.double flat.t flat.b flat.double floral.l floral.r gt.arc harpoon.bar hexa.stroked hexa.filled interleave.big lat.eq lt.arc mapsfrom.long mapsto.long multimap.double natural.t natural.b nothing.l nothing.r nothing.circle nothing.rev nothing.bar parallelogram.stroked parallelogram.filled paren.stroked paren.t penta.stroked penta.filled plus.l plus.r prec.double prec.neq quest.double quote.l quote.r quote.double quote.l.double quote.r.double rect.stroked rect.filled semi.rev sharp.t sharp.b sharp.double shell.stroked shell.t shell.b shell.filled smt.eq subset.approx subset.tilde succ.double succ.neq suit.stroked suit.filled supset.approx supset.tilde tack.double tack.big tack.not tack.long tack.l.double tack.r.long tack.l.r triangle.r triangle.b triangle.small triangle.dot xor.big").split(" ").concat(["angle.acute", "angle.arc.rev", "angle.rev", "angle.right", "angle.right.arc", "angle.right.dot", "angle.spatial", "angle.spheric.rev", "angstrom", "arrow.ccw", "arrow.cw", "arrow.r.curve", "arrow.r.dashed", "arrow.r.dotted", "arrow.r.double.bar", "arrow.r.double.long.bar", "arrow.r.stop", "arrow.r.stroked", "arrow.r.tilde", "arrow.r.wave", "arrow.zigzag", "baht", "ballot", "ballot.check", "ballot.cross", "bar.h", "bar.v.triple", "bitcoin", "bracket.l.stroked", "bracket.r.stroked", "bullet.hole", "bullet.stroked", "caron", "circle", "circle.dotted", "circle.filled", "circle.filled.tiny", "circle.stroked", "circle.stroked.big", "compose", "crossmark", "diaer", "diamond.filled", "diamond.stroked", "diamond.stroked.dot", "diamond.stroked.medium", "diamond.stroked.small", "dollar", "dots.h.c", "dots.up", "emptyset.arrow.r", "emptyset.bar", "emptyset.circle", "emptyset.rev", "eq.gt", "eq.lt", "eq.quad", "eq.triple", "fence.dotted", "fence.l", "fence.r", "gt", "gt.not", "in.rev.small", "in.small", "infinity.bar", "integral.ccw", "interrobang", "laplace", "lira", "lozenge.filled", "lozenge.stroked", "lt", "lt.not", "minus.o", "note.down", "note.eighth", "note.half", "note.quarter", "note.up", "note.whole", "parallel.eq", "parallel.equiv", "parallel.tilde", "paren.l.stroked", "permille", "permyriad", "pilcrow.rev", "plus.big", "plus.double", "plus.o.arrow", "plus.triple", "ratio", "ruble", "shell.l", "shell.r", "slash", "slash.big", "space.nobreak", "square.filled", "square.stroked", "star.stroked", "subset.dot", "subset.sq.neq", "suit.club", "suit.diamond", "suit.heart", "sum.integral", "supset.dot", "tack.b", "tack.t", "tilde.dot", "tilde.not", "tilde.triple", "trademark", "triangle.filled.t", "union.dot", "union.minus", "union.or", "wj", "won", "xor"]));
/** Zeichen statt Name für die häufigsten davon */
const UNSETTABLE_CHARS: Record<string, string> = { gt: ">", lt: "<", circle: "○", "circle.stroked": "○", "circle.filled": "●", compose: "∘", permille: "‰", permyriad: "‱", xor: "⊕", slash: "/", dollar: "$", ratio: "∶", trademark: "™", interrobang: "‽", ruble: "₽", bitcoin: "₿", angstrom: "Å", won: "₩", lira: "₺", baht: "฿" };
/** App setzt sie, echtes Typst kennt sie aber nicht (dort heißen sie anders) */
export const NOT_IN_REAL_TYPST: Record<string, string> = { "times.circle": "times.o", "plus.circle": "plus.o", hbar: "planck.reduce", circ: "degree" };
/** Typst-Namen mit festem TeX-Gegenstück (der Umwandler macht daraus „×.o“, ▷ oder ein rohes % – das TeX-Kommentarzeichen) */
const DOTTED_TO_TEX: Record<string, string> = {
  "times.o": "\\otimes", "times.circle": "\\otimes", "plus.o": "\\oplus", "minus.o": "\\ominus", "dot.o": "\\odot", "ast.o": "\\circledast",
  triangle: "\\triangle", "triangle.stroked": "\\triangle", "triangle.stroked.t": "\\triangle", "triangle.filled": "\\blacktriangle", "triangle.filled.t": "\\blacktriangle",
  "square.stroked": "\\square", "square.small": "\\square", "square.tiny": "\\square", "square.big": "\\square", "square.filled": "\\blacksquare",
  "diamond.stroked": "\\diamond", "diamond.small": "\\diamond", "lozenge.stroked": "\\lozenge", "lozenge.small": "\\lozenge", "lozenge.filled": "\\blacklozenge",
  percent: "\\%", tilde: "\\sim", bar: "|",
};
/** nur ohne folgende Klammer ein Zeichen (tilde(x), bar(x) sind Akzente) */
const BARE_ONLY = new Set(["tilde", "bar"]);
/** Basisnamen der Typst-Symbole (sym.*) – gültig in Typst, auch wenn die App sie nicht setzen kann */
const SYMBOL_BASES = new Set("AA Alpha BB Beta CC Chi DD Delta Digamma EE Epsilon Eta FF GG Gamma HH II Im Iota JJ KK Kappa LL Lambda MM Mu NN Nu OO Omega Omicron PP Phi Pi Psi QQ RR Re Rho SS Sha Sigma TT Tau Theta UU Upsilon VV WW XX Xi YY ZZ Zeta acute afghani aleph alpha amp and angle angstrom angzarr approx arrow arrowhead arrows ast asymp at backslash bag baht ballot bar because beta beth bitcoin bot bowtie brace bracket breve bullet caret caron cc cedi ceil cent checkmark chevron chi circle co colon comma complement compose convolve copyleft copyright corner crossmark currency dagger daleth dash degree delta diaer diameter diamond die digamma div divides dollar dong dorome dot dotless dots dram earth ell ellipse emptyset epsilon eq equiv errorbar eta euro excl exists fence flat floor floral forall forces frown gamma gimel gradient grave gt guarani harpoon harpoons hash hat hexa hourglass hryvnia hyph image in infinity integral inter interleave interrobang iota join jupiter kappa kip lambda laplace lari lat lira lozenge lrm lt macron maltese manat mapsfrom mapsto mars mercury minus miny models mu multimap mustache nabla naira natural neptune not note nothing nu numero omega omicron oo or original parallel parallelogram paren partial pataca pee penta percent permille permyriad perp peso phi pi pilcrow planck plus pound power prec prime product prop psi qed quest quote ratio rect refmark rest rho riel riyal rlm ruble rupee saturn section semi sha sharp shekel shell sigma slash smash smile smt som space spacebar square star subset succ suit sum sun supset tack taka taman tau tenge therefore theta tilde times tiny togrog top trademark triangle underscore union upsilon uranus venus without wj won wreath xi xor yen yuan zero zeta zwj zwnj zws".split(" "));
/** Name steht als Funktionsaufruf (floor(x), arrow(v)) – dann ist es keine Symbol-Verwendung */
function isCall(source: string, word: string): boolean {
  return new RegExp(`(?<![\\p{L}\\d.])${word.replace(/\./g, "\\.")}\\(`, "u").test(source.replace(/"[^"]*"/g, '""'));
}
function unsettableMessage(word: string, source: string): string {
  const char = UNSETTABLE_CHARS[word];
  return `„${word}“ in „${shown(source)}“ ist gültig in Typst, die App kann es nicht setzen – ${char ? `schreibe das Zeichen ${char} selbst` : `nimm op("${word}") oder ein Zeichen (∘, ‰ …)`}.`;
}
/** TeX-Ergebnis mit „\name.endung“: tex2typst hat einen Typst-Namen mit Endung unverändert durchgereicht (der Formelsatz setzt „△.stroked“) */
const DOTTED_RESULT = /\\([A-Za-z]+(?:\.[a-z]+)+)/;

/** Wörter und Namen (mit Punkt-Endungen) einer Typst-Formel ohne Text in Anführungszeichen, Platzhalter und Zahlenwerte */
export function typstWords(formula: string): string[] {
  return [...formula.replace(/"[^"]*"/g, '""').replace(/\{\{[^{}]*\}\}/g, " 0 ").matchAll(/(?<![\p{L}\d.])\p{L}[\p{L}\d]*(?:\.[\p{L}\d]+)*/gu)].map((m) => m[0]);
}

/** kurzes Einheiten-Wort hinter einer Zahl (cm, km/h, %, €, °, m², Euro) – nur dann steht ein dünner Abstand dazwischen */
const UNIT_WORD = /^(?:[\p{L}%€°²³/]|\\%){1,6}$/u;
/** kurze Wörter aus dem Satz („3 "und" 4“) sind keine Einheiten */
const SHORT_WORDS = /^(?:und|oder|ist|sind|dann|mit|für|bei|wenn|auch|nur|als|wie|von|zu|im|in|am|an|auf|aus|bis|ob|so|je|pro|mal|sonst|falls|sowie|gilt|also|nicht)$/i;

/** Typst-Funktionen, deren Komma die Angaben trennt (Kommazahlen darin mit Punkt) */
const ARG_FUNCTIONS = new Set(["frac", "binom", "root", "sqrt", "cases", "vec", "mat", "abs", "norm", "floor", "ceil", "lr", "overline", "underline", "arrow", "hat", "tilde", "bar", "cancel", "attach", "limits", "op", "upright", "bold", "italic", "overbrace", "underbrace"]);

/** Zahlenfolgen mit mehr als einem Komma (1,2,3 · 1,234,567) sind Aufzählungen: Kommas bleiben Trenner, nie Dezimalkomma */
const NUMBER_LIST = /\d+(?:,\d+){2,}/g;

/**
 * Typst-Ausgabe: Dezimalpunkt zwischen Ziffern als deutsches Komma (1,5) – außer in Funktionsklammern (sqrt(1.21),
 * frac(1.5, 2)), wo das Komma die Angaben trennt
 */
function decimalCommas(text: string): string {
  let out = "";
  const calls: boolean[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    // nur eingebaute Typst-Funktionen (frac, sqrt, binom …) trennen ihre Angaben mit Komma; bei f(1,5), A(2,3) ist das Komma
    // ein Dezimalkomma bzw. Trenner wie in TeX und bleibt beim Zurückwandeln erhalten
    if (ch === "(") calls.push(ARG_FUNCTIONS.has(/([A-Za-z]+)$/.exec(text.slice(0, i))?.[1] ?? ""));
    else if (ch === ")") calls.pop();
    out += ch === "." && /\d/.test(text[i - 1] ?? "") && /\d/.test(text[i + 1] ?? "") && !calls.includes(true) ? "," : ch;
  }
  return out;
}

/** Betragsstriche |x| ohne Leerzeichen innen (Umwandler liefert „| x |“ bzw. „|x |“); nur bei paarweisen einfachen Strichen */
function tidyBars(text: string): string {
  const bars = [...text.matchAll(/(?<!\\left)(?<!\\right)(?<!\\)\|(?!\|)/g)].map((m) => m.index!);
  if (!bars.length || bars.length % 2) return text;
  let out = "", last = 0;
  for (let n = 0; n < bars.length; n += 2) {
    out += text.slice(last, bars[n]) + "|" + text.slice(bars[n] + 1, bars[n + 1]).trim() + "|";
    last = bars[n + 1] + 1;
  }
  return out + text.slice(last);
}

/** Typst-Aufruf name(…) mit ausgeglichenen Klammern ersetzen */
function replaceCalls(source: string, name: string, make: (inner: string) => string): string {
  let out = "";
  let i = 0;
  const re = new RegExp(`(?<![\\p{L}.])${name}\\(`, "gu");
  for (let m = re.exec(source); m; m = re.exec(source)) {
    let depth = 1, j = m.index + m[0].length;
    for (; j < source.length && depth > 0; j++) { if (source[j] === "(") depth++; else if (source[j] === ")") depth--; }
    if (depth !== 0) break;
    out += source.slice(i, m.index) + make(source.slice(m.index + m[0].length, j - 1));
    i = j;
    re.lastIndex = j;
  }
  return out + source.slice(i);
}

/**
 * Typst-Formel: halboffene Intervalle (0, 1] und x in (a, b] setzt echtes Typst als Zeichen – der Umwandler kennt (…] nicht.
 * Sie werden automatisch als lr((…]) behandelt; eine einzelne öffnende Runde Klammer ( ohne Gegenstück (auch in Typst erlaubt)
 * wird als Zeichen geschützt.
 */
function halfOpenIntervals(source: string, protect: (replacement: string) => string): string {
  const stack: { kind: string; at: number }[] = [];
  const edits: [number, number, string][] = [];
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch === "\"") { const end = source.indexOf("\"", i + 1); if (end < 0) break; i = end; continue; }
    if (ch === "\\") { i++; continue; }
    if (ch === "(" || ch === "[") stack.push({ kind: ch, at: i });
    else if (ch === ")" || ch === "]") {
      const top = stack[stack.length - 1];
      if (!top) continue;
      if (ch === "]" && top.kind === "(") {
        stack.pop();
        // schon lr((0, 1]) geschrieben: so lassen
        if (!source.slice(0, top.at).endsWith("lr(")) edits.push([top.at, 1, "lr(("], [i, 1, "])"]);
      } else if ((ch === ")" && top.kind === "(") || (ch === "]" && top.kind === "[") || (ch === ")" && top.kind === "[")) stack.pop();
    }
  }
  for (const open of stack) if (open.kind === "(") edits.push([open.at, 1, protect("(")]);
  let out = source;
  for (const [at, len, text] of edits.sort((x, y) => y[0] - x[0])) out = out.slice(0, at) + text + out.slice(at + len);
  return out;
}

/**
 * a^b^c und a_b_c sind in Typst gültig und bedeuten a^(b^c) bzw. a_(b_c) (rechtsverschachtelt) – TeX/der Umwandler lehnen sie
 * ab. Hier ausdrücklich klammern. Nur gleiche Zeichen hintereinander (a^b_c hat Hoch- und Tiefstellung).
 */
function nestScripts(source: string): string {
  const atomAt = (from: number): number => {
    let i = from;
    while (source[i] === " ") i++;
    const ch = source[i];
    if (ch === "(") { let depth = 0; for (let j = i; j < source.length; j++) { if (source[j] === "(") depth++; else if (source[j] === ")" && --depth === 0) return j + 1; } return -1; }
    if (ch === "\"") { const end = source.indexOf("\"", i + 1); return end < 0 ? -1 : end + 1; }
    const number = /^\d+(?:\.\d+)?/.exec(source.slice(i))?.[0];
    if (number) return i + number.length;
    return ch && /[\p{L}Ⓐ-ⓩ]/u.test(ch) ? i + 1 : -1;
  };
  let out = "", i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (ch !== "^" && ch !== "_") { out += ch; i++; continue; }
    // Kette gleicher Zeichen: ^A1 ^A2 ^A3 …
    const chain: string[] = [];
    let j = i;
    for (;;) {
      const end = atomAt(j + 1);
      if (end < 0) break;
      chain.push(source.slice(j + 1, end).trim());
      let k = end;
      while (source[k] === " ") k++;
      if (source[k] !== ch) { j = end; break; }
      j = k;
    }
    if (chain.length < 2) { out += ch; i++; continue; }
    const build = (n: number): string => (n === chain.length - 1 ? `${ch}${chain[n]}` : `${ch}(${chain[n]}${build(n + 1)})`);
    out += build(0);
    i = j;
  }
  return out;
}

/** Punkte und Funktionen mit einem | in der Klammer, z. B. A(3 | -2), P(A | B): der Strich ist \mid (Trenner), das Minus danach ein Vorzeichen */
function pointBars(source: string, protect: (replacement: string) => string): string {
  let out = "", i = 0;
  const re = /(?<![\p{L}\d.])\p{L}\(/gu;
  for (let m = re.exec(source); m; m = re.exec(source)) {
    let depth = 1, j = m.index + m[0].length, quoted = false;
    for (; j < source.length && depth > 0; j++) { if (source[j] === "\"") quoted = !quoted; else if (!quoted) { if (source[j] === "(") depth++; else if (source[j] === ")") depth--; } }
    if (depth !== 0) break;
    const inner = source.slice(m.index + m[0].length, j - 1);
    const bars = [...inner.matchAll(/\|/g)].map((b) => b.index!);
    const topLevel = bars.length === 1 && topLevelArgs(inner.replace(/\|/, ",")).length === 2 && !/\|\|/.test(inner) && !/\\/.test(inner);
    if (!topLevel) continue;
    const at = bars[0];
    out += source.slice(i, m.index + m[0].length) + inner.slice(0, at) + protect("\\mid ") + inner.slice(at + 1) + ")";
    i = j;
    re.lastIndex = j;
  }
  return out + source.slice(i);
}

/** oberste Angaben eines Funktionsaufrufs (Komma außerhalb von Klammern trennt) */
export function topLevelArgs(inner: string): string[] {
  const parts: string[] = [];
  let depth = 0, from = 0, quoted = false;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === "\"") quoted = !quoted;
    else if (quoted) continue;
    else if ("([{".includes(ch)) depth++;
    else if (")]}".includes(ch)) depth--;
    else if (ch === "," && depth === 0) { parts.push(inner.slice(from, i)); from = i + 1; }
  }
  parts.push(inner.slice(from));
  return parts;
}

/** eine Angabe ist ein einzelnes Zeichen/Wort/Platzhalter (arrow(v)) – sonst eine Gruppe (arrow(A B)) */
const SINGLE_ATOM = /^(?:[\p{L}\p{N}]|\p{L}{2,}(?:\.\p{L}+)*|[Ⓐ-ⓩ]|"[^"]*")$/u;

/** Operatorennamen, die Typst kennt (max, min, sin …) und TeX als Befehl \max setzt */
const OPERATOR_WORDS = "max|min|sup|inf|lim|liminf|limsup|sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|log|ln|lg|exp|det|dim|ker|deg|gcd|arg|hom";

/** eine Formel umwandeln (Platzhalter geschützt) */
/** Formel in Meldungen: lange Formeln gekürzt (eine 2 000-Zeichen-Formel sprengte zweimal zitiert die Seite) */
const shown = (text: string, max = 90) => (text.length > max ? `${text.slice(0, max).trimEnd()} …` : text);

/** „5 $ und 6 $“: der Text zwischen zwei Geld-Dollars wird als Formel gelesen – darauf hinweisen */
const moneyHint = (source: string) => (/^\s+\p{L}{3,}\s/u.test(source) ? " Ist hier ein $ als Geldzeichen gemeint? $ begrenzt eine Formel – Geld als „5 €“ schreiben." : "");

/** höchste Klammertiefe einer Typst-Formel */
const MAX_NESTING = 12;
/** längste Formel (Zeichen, TeX und Typst) – sehr lange Formeln machten Prüflauf und Editor langsam */
const MAX_FORMULA = 2000;

export function convertFormula(source: string, to: Notation): string {
  if (source.length > MAX_FORMULA) throw new NotationError(`Die Formel ist zu lang (${source.length.toLocaleString("de-DE")} Zeichen, höchstens ${MAX_FORMULA.toLocaleString("de-DE")}) – auf mehrere Formeln verteilen.`);
  const saved: string[] = [];
  const protect = (replacement: string) => {
    if (saved.length >= TOKENS.length) throw new NotationError("Zu viele Platzhalter und Lücken in einer Formel (höchstens 52).");
    saved.push(replacement);
    return TOKENS[saved.length - 1];
  };
  // Platzhalter bleiben wörtlich; Lücken \slot{0} kommen nach Typst als slot(0) zurück (tex2typst kennt \slot nicht)
  let protectedSource = source.replace(PLACEHOLDER, (match) => protect(match));
  // Zeilenumbrüche (TeX \\ bzw. \\[2pt], Typst \ ) kennt die Gegenrichtung von tex2typst nicht: schützen
  const BREAK = to === "typst" ? "\\ " : "\\\\ ";
  // TeX → Typst kann tex2typst selbst (aligned bleibt, \\ wird \); nur den Abstand \\[2pt] entfernen
  if (to === "typst") protectedSource = protectedSource.replace(/\\\\\[[^\]]*\]/g, "\\\\");
  else protectedSource = protectedSource.replace(/\\(?=\s|$)/g, () => protect(BREAK));
  const hadBreaks = saved.includes(BREAK);
  const hadAlign = /&/.test(protectedSource);
  if (to === "tex") {
    // sehr tief verschachtelte Klammern (frac(1, frac(1, …))); ( und [ öffnen, ) und ] schließen – halboffene Intervalle (0, 1] zählen nicht als Verschachtelung kosteten beim Umwandeln exponentiell Zeit und froren den Editor ein
    let depth = 0, deepest = 0;
    for (const c of protectedSource.replace(/"[^"]*"/g, '""')) { if (c === "(" || c === "[") deepest = Math.max(deepest, ++depth); else if (c === ")" || c === "]") depth = Math.max(0, depth - 1); }
    // nicht geschlossene ( bzw. [ (frac(1, 2) setzte Zeichenmüll) und ungerade Zahl von Anführungszeichen: harter Fehler
    // offene Funktionsklammer (frac(1, 2 – setzte Zeichenmüll): harter Fehler; eine offene Klammer ohne Funktion ((a + 1) bleibt
    // eine Warnung des Prüflaufs. ) und ] schließen (halboffen: (0, 1]), deutsche Intervalle ]0; 1[ bleiben unbeanstandet
    {
      const bare = protectedSource.replace(/"[^"]*"/g, '""');
      const open: number[] = [];
      for (let k = 0; k < bare.length; k++) { if (bare[k] === "(") open.push(k); else if ((bare[k] === ")" || bare[k] === "]") && open.length) open.pop(); }
      const call = open.find((k) => /[\p{L}\d_]$/u.test(bare.slice(0, k)) && /\p{L}/u.test(bare.slice(Math.max(0, k - 12), k)));
      if (call !== undefined) {
        const name = /[\p{L}][\p{L}\d.]*$/u.exec(bare.slice(0, call))?.[0] ?? "";
        throw new NotationError(`In „${source.slice(0, 60)}${source.length > 60 ? " …" : ""}“ fehlt die schließende Klammer von ${name ? `${name}(…)` : "„(“"}.`);
      }
    }
    if (((protectedSource.match(/(?<!\\)"/g) ?? []).length) % 2) throw new NotationError(`In „${source.slice(0, 60)}${source.length > 60 ? " …" : ""}“ fehlt ein Anführungszeichen " (Text in einer Formel steht zwischen zwei ").`);
    if (deepest > MAX_NESTING) throw new NotationError(`Die Formel „${source.slice(0, 60)}${source.length > 60 ? " …" : ""}“ ist zu tief verschachtelt (höchstens ${MAX_NESTING} Klammerebenen).`);
    // TeX-Gewohnheiten im Typst-Modus verständlich melden statt still falsch setzen
    if (/\\[A-Za-z]+/.test(protectedSource)) throw new NotationError(`In „${shown(source)}“ steht TeX (z. B. \\frac), die Vorlage ist aber auf Typst eingestellt. Schreibe die Formel in Typst (frac(a, b), sqrt(x)) oder schalte oben auf TeX um.`);
    const code = /(?<![\p{L}\d])#\s*[\p{L}(]/u.exec(protectedSource.replace(/"[^"]*"/g, '""'));
    if (code) throw new NotationError(`In „${shown(source)}“ steht ein Typst-Befehl mit # – Typst-Befehle mit # (#let, #sym …) gibt es hier nicht. Schreibe die Formel aus (z. B. α als alpha).`);
    for (const m of protectedSource.matchAll(/slot\(([^()]*)\)/g)) if (!/^\s*\d+\s*$/.test(m[1])) throw new NotationError(`In „${shown(source)}“ braucht die Lücke eine Nummer: slot(0), slot(1) … (nicht slot(${m[1].trim()})).`);
    if (/[\^_]\s*\{/.test(protectedSource)) throw new NotationError(`In „${shown(source)}“ klammert ein { – in Typst klammert man mit runden Klammern: x^(2), a_(12).`);
    const bare = protectedSource.replace(/"[^"]*"/g, '""');
    // plus.circle (alter Typst-Name, echtes Typst: plus.o) setzt die App über plus.o; times.circle kennt sie selbst
    protectedSource = protectedSource.replace(/(?<![\p{L}\d.])plus\.circle(?![\p{L}\d])/gu, "plus.o");
    // Typst-Namen, die der Umwandler falsch oder gar nicht kann (times.o → „×.o“, triangle → ▷, percent → rohes %), mit festem TeX-Gegenstück
    protectedSource = protectedSource.replace(/"[^"]*"|(?<![\p{L}\d.])\p{L}[\p{L}\d]*(?:\.[\p{L}\d]+)*/gu, (word, at: number, whole: string) => {
      const tex = DOTTED_TO_TEX[word];
      if (tex === undefined || (BARE_ONLY.has(word) && whole[at + word.length] === "(")) return word;
      return protect(tex);
    });
    for (const word of typstWords(protectedSource)) if (UNSETTABLE.has(word) && !isCall(protectedSource, word)) throw new NotationError(unsettableMessage(word, source));
    if (/\/\//.test(bare)) throw new NotationError(`In „${shown(source)}“ steht „//“ – in Typst beginnt das einen Kommentar (der Rest der Zeile wäre weg). Einen Bruchstrich nur einmal schreiben: a/b.`);
    // echtes Typst meldet „expected expression“ nur am Ende der Formel; mitten drin (1/), x_ = 1) setzt es das nächste Zeichen
    // ein – das meldet nur eine Warnung (validate.ts)
    if (/\/\s*$/.test(bare)) throw new NotationError(`In „${shown(source)}“ fehlt hinter dem Bruchstrich / der Nenner: 1/2.`);
    if (/[\^_]\s*$/.test(bare)) throw new NotationError(`In „${shown(source)}“ fehlt nach ^ bzw. _ die Hochzahl bzw. der Index (x^2, a_1).`);
    // a.5 und 3.5.2 setzt Typst als Text („a.5“, „3.5.2“, z. B. Datum): wörtlich übernehmen
    protectedSource = protectedSource.replace(/(?<![\p{L}\d.])\p{L}\.\d+|\d+(?:\.\d+){2,}/gu, (match) => protect(match));
    protectedSource = nestScripts(protectedSource);
    // mid(|) (Trenner mit Abstand, z. B. { x mid(|) x > 0 }) und bar(x) (in Typst ein Betrag |x|, nicht der Strich über x)
    protectedSource = replaceCalls(protectedSource, "mid", (inner) => (inner.trim() === "|" ? protect("\\mid ") : protect(`\\mathrel{${convertFormula(inner, "tex")}}`)));
    protectedSource = replaceCalls(protectedSource, "bar", (inner) => protect(`\\left| ${convertFormula(inner, "tex")} \\right|`));
    protectedSource = pointBars(protectedSource, protect);
    protectedSource = halfOpenIntervals(protectedSource, protect);
    // Text in Anführungszeichen mit Leerraum davor/danach (x "für" y, cases(1 "wenn" x > 0)): Typst setzt dort Abstände,
    // \text{…} in TeX nicht – den Leerraum in den Text übernehmen (am Klammerrand und am Formelanfang/-ende nicht)
    protectedSource = protectedSource.replace(/"([^"]*)"/g, (match, inner: string, at: number, whole: string) => {
      const before = whole.slice(0, at), after = whole.slice(at + match.length);
      // Einheit hinter einer Zahl (5 "cm", 3 thin "cm"): bekommt unten genau ein \, – hier nichts anfügen (sonst „cm “ mit
      // doppeltem Abstand vor dem Rechenzeichen, und der Rückweg nach Typst ginge nicht verlustfrei)
      if (UNIT_WORD.test(inner.trim()) && !SHORT_WORDS.test(inner.trim()) && /(?:[\d)}\]Ⓐ-ⓩ]|(?:^|[^\p{L}])thin)\s*$/u.test(before)) return match;
      // nur bei Wörtern (Buchstabe/Ziffer am Rand des Texts), nicht hinter Abstandsbefehlen (thin, quad …)
      const lead = /\s$/.test(before) && /[^\s(\[{,;:&]\s*$/.test(before) && /^[\p{L}\d]/u.test(inner) && !/(?:^|[^\p{L}])(?:thin|med|thick|space|quad|wide)\s*$/u.test(before) ? " " : "";
      const trail = /^\s/.test(after) && /^\s*[^\s)\]},;:&]/.test(after) && /\S$/u.test(inner) && !/^\s*(?:thin|med|thick|space|quad|wide)(?![\p{L}])/u.test(after) ? " " : "";
      return lead || trail ? `"${lead}${inner}${trail}"` : match;
    });
  }
  if (to === "typst") {
    const only = TEX_ONLY.exec(protectedSource);
    if (only) throw new NotationError(`Die Formel „${shown(source)}“ enthält \\${only[1]} – das gibt es nur in TeX. Die Vorlage bleibt in TeX.`);
    if (/\{,\}(?!\d)/.test(protectedSource)) throw new NotationError(`Die Formel „${shown(source)}“ hat ein Komma vor einem Befehl (z. B. 0{,}\\overline{3}) – das geht in Typst nicht eindeutig. Die Vorlage bleibt in TeX.`);
    protectedSource = protectedSource
      // x^23 ist in TeX x²·3 (nur eine Ziffer gehört zur Hochzahl), in Typst aber x^(23): Ziffer klammern und Abstand setzen
      .replace(/([\^_])(\d)(?=\d)/g, "$1{$2} ")
      .replace(/\\slot\{(\d+)\}/g, (_, n: string) => protect(`slot(${n})`))
      .replace(/\\[lr]vert\b/g, "|")
      // Normstriche \|v\| bzw. \lVert v \rVert → \left\| v \right\| (wird zu norm(v)); einzelne bleiben wie sie sind
      .replace(/(?<!\\left)(?<!\\right)\\(?:\||lVert)\s*((?:[^\\|]|\\(?!\||rVert))*?)\s*\\(?:\||rVert)/g, "\\left\\| $1 \\right\\|")
      .replace(/(?<!\\)\\!/g, "")
      // Ableitungsstriche (f''): kennt tex2typst nicht – geschützt und wörtlich übernommen (Typst schreibt sie genauso)
      .replace(/'+/g, (primes) => protect(primes));
  } else {
    // in Funktionen (frac, vec, mat, binom, root, cases …) trennt das Komma die Angaben (auch ohne Leerzeichen: frac(1,2)) –
    // Kommazahlen schreibt man dort mit Punkt: frac(1.5, 2)
    protectedSource = protectedSource.replace(NUMBER_LIST, (run) => run.replace(/,/g, ", "));
    const ARGS: Record<string, number> = { frac: 2, binom: 2, root: 2, sqrt: 1 };
    // Akzente über mehreren Zeichen sind in Typst breit (arrow(A B) = \overrightarrow, hat(A B C) = \widehat), über einem
    // einzelnen Zeichen normal (arrow(v) = \vec)
    for (const [fn, single, wide] of [["arrow", "vec", "overrightarrow"], ["hat", "hat", "widehat"], ["tilde", "tilde", "widetilde"]] as const) {
      protectedSource = replaceCalls(protectedSource, fn, (inner) => {
        const body = inner.trim();
        return `${protect(`\\${SINGLE_ATOM.test(body) ? single : wide}{`)} ${inner} ${protect("\u0001}")}`;
      });
    }
    for (const fn of ["frac", "binom", "root", "sqrt", "cases", "vec", "mat", "abs", "norm", "floor", "ceil", "lr", "overline", "cancel"]) {
      protectedSource = replaceCalls(protectedSource, fn, (inner) => {
        const spaced = inner.replace(/(\d),(?=\d)/g, "$1, ");
        if (ARGS[fn] !== undefined) {
          const args = topLevelArgs(spaced), filled = args.filter((a) => a.trim()).length;
          if (args.length !== ARGS[fn] || filled !== ARGS[fn]) {
            const decimal = fn === "sqrt" && args.length === 2 && args.every((a) => /^\s*\d+\s*$/.test(a));
            throw new NotationError(`${fn}(…) braucht ${ARGS[fn] === 1 ? "eine Angabe" : `${ARGS[fn]} Angaben`}, in „${shown(source)}“ stehen ${filled}.${decimal ? " Kommazahlen in sqrt(…) mit Punkt schreiben: sqrt(1.21)." : ""}`);
          }
        }
        return `${fn}(${spaced})`;
      });
    }
    // cases(frac(1, 2) & …, max(1, x)): der Umwandler verliert sich bei Kommas in verschachtelten Klammern („Unmatched
    // brackets“) – solche Teile vorab selbst umwandeln und schützen
    protectedSource = replaceCalls(protectedSource, "cases", (inner) => {
      let out = "", k = 0;
      while (k < inner.length) {
        const call = /^[\p{L}][\p{L}\d.]*\(|^\(/u.exec(inner.slice(k));
        const startsHere = call && (k === 0 || !/[\p{L}\d.]/u.test(inner[k - 1]));
        if (!startsHere) { out += inner[k++]; continue; }
        let depth = 0, j = k;
        for (; j < inner.length; j++) { if (inner[j] === "(") depth++; else if (inner[j] === ")" && --depth === 0) break; }
        const whole = inner.slice(k, j + 1);
        out += depth === 0 && /,/.test(whole) ? protect(`{${convertFormula(whole, "tex")}}`) : whole;
        k = j + 1;
      }
      return `cases(${out})`;
    });
    // lr(|x|) bleibt \left| x \right| (der Umwandler setzt sonst „|x |“ ohne Größenanpassung)
    protectedSource = replaceCalls(protectedSource, "lr", (inner) => {
      const bars = /^\s*\|([^|]*)\|\s*$/.exec(inner);
      return bars ? protect(`\\left| ${convertFormula(bars[1].trim(), "tex")} \\right|`) : `lr(${inner})`;
    });
    // abs(…) und norm(…) kennt der Umwandler nicht: selbst als Betrags- bzw. Normstriche setzen
    protectedSource = replaceCalls(protectedSource, "abs", (inner) => protect(`\\left| ${convertFormula(inner, "tex")} \\right|`));
    protectedSource = replaceCalls(protectedSource, "norm", (inner) => protect(`\\left\\| ${convertFormula(inner, "tex")} \\right\\|`));
  }
  let out: string;
  try {
    if (to === "tex") {
      // deutsches Komma zwischen Ziffern (ohne Leerzeichen) bleibt Teil der Zahl, sonst trennt es; Lücken slot(0) → \slot{0}
      out = typst2tex(protectedSource.replace(/(\d),(?=\d)/g, "$1."), { blockMathMode: false })
        .replace(/\\slot\s*\(\s*(\d+)\s*\)/g, "\\slot{$1}")
        .replace(/(\d)\.(?=\d)/g, "$1{,}")
        // x_max, T_(min): Operatorname im Index/Exponenten gruppieren (TeX setzt „x_\max“ nicht); lcm kennt der Formelsatz nicht
        .replace(/\\lcm(?![A-Za-z])/g, "\\operatorname{lcm}")
        .replace(new RegExp(`([_^])\\s*(\\\\(?:${OPERATOR_WORDS}))(?![A-Za-z])`, "g"), "$1{$2}");
      const dotted = DOTTED_RESULT.exec(out);
      if (dotted) throw new NotationError(unsettableMessage(dotted[1], source));
    } else {
      // Symbolwörter direkt vor einer Klammer (x in(a, b]) lesen Typst als Funktionsaufruf: Leerzeichen setzen
      out = tidyBars(decimalCommas(tex2typst(protectedSource.replace(/(\d)\{,\}(?=\d)/g, "$1."))))
        .replace(/(?<![\p{L}.])(in(?:\.not)?|subset(?:\.eq|\.not)?|supset(?:\.eq|\.not)?|union|sect|divides|forall|exists|approx|prop|and|or)(?=[(\[])/gu, "$1 ");
    }
  } catch (error) {
    const message = (error as Error).message;
    const unsupported = /Unsupported function name: \\([A-Za-z]{2,})/.exec(message);
    if (unsupported && to === "tex" && new RegExp(`(?<![\\p{L}\\\\])${unsupported[1]}\\(`, "u").test(source)) throw new NotationError(`„${unsupported[1]}“ in „${shown(source)}“ kennt der Formelsatz nicht – eigene Funktionsnamen schreibt man op("${unsupported[1]}")(…), z. B. op("${unsupported[1]}")(12, 18).`);
    const unknown = /Unsupported function name: \\?([A-Za-z]+)/.exec(message);
    if (unknown && to === "tex" && SYMBOL_BASES.has(unknown[1])) {
      const full = new RegExp(`(?<![\\p{L}\\d.])${unknown[1]}(?:\\.[\\p{L}\\d]+)*`, "u").exec(source)?.[0] ?? unknown[1];
      throw new NotationError(unsettableMessage(full, source));
    }
    if (unknown && to === "tex") throw new NotationError(`„${unknown[1]}“ in „${shown(source)}“ ist kein Typst-Befehl. Mehrere Buchstaben als Produkt mit Leerzeichen schreiben (z. B. „x y“ oder „A B“).${moneyHint(source)}`);
    throw new NotationError(`Die Formel „${shown(source)}“ lässt sich nicht lesen: ${formulaProblem(message)}.`);
  }
  if (to === "tex") {
    // ≠ zurück als \neq (tex2typst liefert \not =); Sonderzeichen in Text (20 "%") für TeX maskieren
    // Abstände wie geschrieben: \: (Typst „med“) war in TeX ein normales Leerzeichen \ , \, steht eng am Nachbarn
    out = out.replace(/\\text\{([^{}]*)\}/g, (_m, inner: string) => `\\text{${inner.replace(/(^|[\s(])-(?=\d)/g, "$1−")}}`);
    out = tidyBars(out.replace(/\s*\\:\s*/g, "\\ ").replace(/\s*(\\,)\s*/g, "$1"));
    out = out.replace(/\\not\s*=/g, "\\neq").replace(/\\not\s*\\in(?![A-Za-z])/g, "\\notin").replace(/\\text\{([^{}]*)\}/g, (_, inner: string) => `\\text{${inner.replace(/(?<!\\)([%&#_$])/g, "\\$1").replace(/(?<!\\)\^/g, "\\^{}")}}`);
    // Platzhalter direkt hinter ^ oder _ gruppieren (x^{{n}} wäre bei n = 11 „x¹1“), Abstand vor Einheiten (3 "cm" → 3\,\text{cm})
    out = out.replace(/([\^_])\s*\\(overline|underline|bar|hat|widehat|tilde|vec|dot|ddot)\{([^{}]*)\}/g, "$1{\\$2{$3}}")
      .replace(/([\^_])\s*([Ⓐ-ⓩ])/g, "$1{$2}")
      // Einheit hinter Zahl: genau ein Abstand (9 " cm" und 9 "cm" werden beide 9\,\text{cm}) – nur bei kurzen Einheiten-Wörtern
      // (Buchstaben, %, €, °, ², ³, /; höchstens 6 Zeichen, kein Satzzeichen am Anfang); sonstiger Text bleibt wie geschrieben
      .replace(/([\d}\)Ⓐ-ⓩ])\s*\\text\{(\s*)([^{}]*)\}/g, (match: string, before: string, _lead: string, body: string) => {
        const word = body.trim();
        return UNIT_WORD.test(word) && !SHORT_WORDS.test(word) ? `${before}\\,\\text{${word}}` : match;
      });
    out = scaleBrackets(out);
    if ((hadBreaks || hadAlign) && !/\\begin\{/.test(out)) out = `\\begin{aligned}${out}\\end{aligned}`;
  }
  if (to === "tex" && /\\(abs|norm)\b/.test(out)) throw new NotationError(`Die Formel „${shown(source)}“ enthält einen unbekannten Befehl.`);
  // Platzhalter rekursiv (abs/norm enthalten selbst geschützte Teile)
  const restore = (text: string): string => text.replace(/[Ⓐ-ⓩ]/g, (token) => { const i = TOKENS.indexOf(token); return i >= 0 && saved[i] !== undefined ? restore(saved[i]) : token; });
  // Akzent-Klammern ohne Leerraum innen (\vec{ v } → \vec{v})
  // \mid mit einfachem Leerzeichen; ein Minus danach ist ein Vorzeichen (A(3 \mid -2), nicht „\mid - 2“)
  // TeX: Zeilenumbrüche der Umgebungen (pmatrix, cases) zu Leerzeichen – ein $…$ im Fließtext darf nicht über Zeilen laufen
  const result = (to === "tex" ? restore(out).replace(/[ \t]*\n[ \t]*/g, " ") : restore(out)).replace(/(\\(?:vec|overrightarrow|hat|widehat|tilde|widetilde)\{)\s+/g, "$1").replace(/\s*\u0001/g, "").replace(/\\mid\s+([-−])\s*(?=[\d\p{L}(\\])/gu, "\\mid $1").replace(/\\mid {2,}/g, "\\mid ");
  if (to === "tex") {
    // „xy“ wird zu \xy (unbekannter Befehl): mit Probe-Werten setzen und verständlich melden
    try {
      renderMath(result.replace(PLACEHOLDER, "1").replace(/\\slot\{\d+\}/g, "1"), { throwOnError: true });
    } catch (error) {
      const message = (error as Error).message;
      const name = /\\([A-Za-z]{2,})/.exec(/(?:function name|control sequence)[^\\]*(\\[A-Za-z]+)/.exec(message)?.[1] ?? "")?.[1];
      // ein Typst-Name mit Endung (circle.stroked.tiny), den der Formelsatz nicht kennt: den Typst-Namen nennen, nicht den TeX-Befehl
      const dottedName = name ? typstWords(source).find((w) => w.includes(".")) : undefined;
      if (dottedName) throw new NotationError(unsettableMessage(dottedName, source));
      if (name && new RegExp(`[_^]\\s*\\(?\\s*${name}(?![\\p{L}])`, "u").test(source)) throw new NotationError(`In „${shown(source)}“ steht das Wort „${name}“ im Index oder Exponenten – in Typst in Anführungszeichen schreiben, z. B. T_"${name}" (nur max, min und andere Operatoren gehen ohne).`);
      if (name && new RegExp(`(?<![\\p{L}\\\\])${name}\\(`, "u").test(source)) throw new NotationError(`„${name}“ in „${shown(source)}“ kennt der Formelsatz nicht – eigene Funktionsnamen schreibt man op("${name}")(…), z. B. op("${name}")(12, 18).`);
      if (name && new RegExp(`(?<![\\p{L}])${name}(?![\\p{L}(])`, "u").test(source)) throw new NotationError(`„${name}“ in „${shown(source)}“ ist kein Typst-Befehl. Mehrere Buchstaben als Produkt mit Leerzeichen schreiben (z. B. „${[...name].join(" ")}“).${moneyHint(source)}`);
      if (/as (sub|super)script/.test(message)) throw new NotationError(`In „${shown(source)}“ steht ein Wort im Index oder Exponenten – in Typst in Anführungszeichen schreiben, z. B. T_"max".`);
      throw new NotationError(`Die Formel „${shown(source)}“ lässt sich so nicht setzen: ${formulaProblem(message)}.`);
    }
  }
  return result;
}

/** sichtbarer Inhalt einer gesetzten Formel (Zeichen ohne Auszeichnung) – zum Vergleich vor und nach dem Umwandeln */
function visible(tex: string): string {
  const html = renderMath(tex.replace(PLACEHOLDER, "1").replace(/\\slot\{\d+\}/g, "1"), { throwOnError: true });
  // Abstände (mspace, z. B. Tausendergruppen 324\,687) zählen mit
  return html.replace(/<annotation[\s\S]*?<\/annotation>/g, "").replace(/<mspace[^>]*>/g, "␣").replace(/<[^>]+>/g, "").replace(/[\s\u00a0\u2009\u202f␣]+/g, "␣").replace(/\s+/g, "").replace(/−/g, "-");
}

/**
 * TeX → Typst mit Gegenprobe: zurück nach TeX muss dieselbe Formel herauskommen (gleicher sichtbarer Inhalt, setzbar).
 * Sonst NotationError – die Vorlage bleibt dann in TeX, statt still verändert zu werden (z. B. f'', \sim, 324\,687).
 */
export function toTypstVerified(source: string): string {
  // Akzente: Typst setzt arrow/hat/tilde über mehreren Zeichen breit (\overrightarrow, \widehat), über einem Zeichen normal (\vec,
  // \hat). Das Gegenstück mit anderer Breite sähe nach dem Rückweg anders aus, obwohl der Text gleich bleibt.
  for (const m of source.matchAll(/\\(vec|hat|tilde|overrightarrow|widehat|widetilde)\s*\{([^{}]*)\}/g)) {
    const single = /^\s*(?:\\[A-Za-z]+|\S)\s*$/.test(m[2].replace(/\{\{[^{}]*\}\}/g, "x"));
    if ((m[1] === "vec" || m[1] === "hat" || m[1] === "tilde") !== single) throw new NotationError(`Die Formel „${shown(source)}“ enthält \\${m[1]}{${m[2]}} – in Typst hätte der Akzent eine andere Breite (${single ? "breit statt schmal" : "schmal statt breit"}). Die Vorlage bleibt in TeX.`);
  }
  const typst = convertFormula(source, "typst");
  let before: string;
  try { before = visible(source); } catch { return typst; } // schon in TeX nicht setzbar: meldet die Prüfung der Aufgabe
  let after: string | null = null;
  try { after = visible(convertFormula(typst, "tex")); } catch { after = null; }
  if (after !== before) throw new NotationError(`Die Formel „${shown(source)}“ lässt sich nicht verlustfrei in Typst umwandeln (würde zu „${shown(typst)}“ und sähe dann anders aus). Die Vorlage bleibt in TeX.`);
  return typst;
}

/** alle Formeln einer Vorlage in die andere Schreibweise (wirft NotationError mit der ersten unlesbaren Formel) */
export function convertTemplate(template: WorkshopTemplate, to: Notation): WorkshopTemplate {
  if (notationOf(template) === to) return template;
  const walk = (value: unknown, key: string): unknown => {
    if (typeof value === "string") {
      const one = (formula: string) => (to === "typst" ? toTypstVerified(formula) : convertFormula(formula, to));
      if (FORMULA_KEYS.has(key)) return one(value);
      return value.replace(DOLLAR, (_, inner: string) => `$${/^\s*/.exec(inner)![0]}${one(inner)}${/\s*$/.exec(inner)![0]}$`);
    }
    if (Array.isArray(value)) return value.map((item) => walk(item, key));
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k === "vars" || k === "where" || k.startsWith("$") ? v : walk(v, k)]));
    }
    return value;
  };
  const { notation: _old, ...rest } = template;
  const converted = walk(rest, "") as WorkshopTemplate;
  return to === "typst" ? { ...converted, notation: "typst" } : converted;
}

// Typst-Vorlagen werden je Vorlagen-Objekt nur einmal umgewandelt (Generator läuft hunderte Male)
const cache = new WeakMap<WorkshopTemplate, WorkshopTemplate>();
export function asTex(template: WorkshopTemplate): WorkshopTemplate {
  if (notationOf(template) === "tex") return template;
  let tex = cache.get(template);
  if (!tex) {
    tex = convertTemplate(template, "tex");
    cache.set(template, tex);
  }
  return tex;
}
