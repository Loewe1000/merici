// Kartentext für Vorlesehilfen (aria-label): Formeln ($…$) und Auszeichnung als sprechbarer Text, nie als TeX-Rohtext.
// Bewusst klein gehalten: gängige Zeichen der Schulmathematik (Brüche mit Klammern um mehrgliedrige Zähler/Nenner, Wurzeln,
// Betrag, Mengen, Summe/Integral). Unbekannte Befehle fallen weg – ihr Inhalt wird gelesen, der Befehl selbst nicht.

const SYMBOLS: [RegExp, string][] = [
  [/\\(?:le|leq|leqslant)(?![A-Za-z])|≤/g, " kleiner gleich "], [/\\(?:ge|geq|geqslant)(?![A-Za-z])|≥/g, " größer gleich "],
  [/\\(?:neq|ne)(?![A-Za-z])|≠/g, " ungleich "], [/\\approx(?![A-Za-z])|≈/g, " ungefähr "],
  [/\\infty(?![A-Za-z])|∞/g, " unendlich "], [/\\(?:cdot|times)(?![A-Za-z])|[·×⋅]/g, " mal "],
  [/\\div(?![A-Za-z])|÷/g, " geteilt durch "], [/\\pm(?![A-Za-z])|±/g, " plus minus "], [/\\mp(?![A-Za-z])/g, " minus plus "],
  [/\\(?:to|rightarrow)(?![A-Za-z])|→/g, " gegen "], [/\\in(?![A-Za-z])|∈/g, " Element von "], [/\\notin(?![A-Za-z])|∉/g, " nicht Element von "],
  [/\\cup(?![A-Za-z])|∪/g, " vereinigt mit "], [/\\cap(?![A-Za-z])|∩/g, " geschnitten mit "], [/\\(?:ldots|dots|cdots)(?![A-Za-z])|…/g, " und so weiter "],
  [/\\pi(?![A-Za-z])|π/g, " Pi "], [/\\alpha(?![A-Za-z])|α/g, " Alpha "], [/\\beta(?![A-Za-z])|β/g, " Beta "], [/\\gamma(?![A-Za-z])|γ/g, " Gamma "],
  [/\\delta(?![A-Za-z])|δ/g, " Delta "], [/\\Delta(?![A-Za-z])|Δ/g, " Delta "], [/\\theta(?![A-Za-z])|θ/g, " Theta "], [/\\varphi(?![A-Za-z])|\\phi(?![A-Za-z])|φ/g, " Phi "],
  [/\\lambda(?![A-Za-z])|λ/g, " Lambda "], [/\\mu(?![A-Za-z])|μ/g, " Mü "], [/\\sigma(?![A-Za-z])|σ/g, " Sigma "], [/\\omega(?![A-Za-z])|ω/g, " Omega "],
  [/\\sin(?![A-Za-z])/g, " Sinus "], [/\\cos(?![A-Za-z])/g, " Kosinus "], [/\\tan(?![A-Za-z])/g, " Tangens "], [/\\ln(?![A-Za-z])/g, " natürlicher Logarithmus "],
  [/\\log(?![A-Za-z])/g, " Logarithmus "], [/\\lim(?![A-Za-z])/g, " Limes "], [/\\max(?![A-Za-z])/g, " Maximum "], [/\\min(?![A-Za-z])/g, " Minimum "],
  [/\\angle(?![A-Za-z])|∠/g, " Winkel "], [/\\triangle(?![A-Za-z])|△/g, " Dreieck "], [/\\parallel(?![A-Za-z])|∥/g, " parallel zu "], [/\\perp(?![A-Za-z])|⊥/g, " senkrecht auf "],
  [/\\setminus(?![A-Za-z])|∖/g, " ohne "], [/\\(?:\{|lbrace(?![A-Za-z]))/g, " die Menge "], [/\\(?:\}|rbrace(?![A-Za-z]))/g, " "],
  [/\\forall(?![A-Za-z])|∀/g, " für alle "], [/\\exists(?![A-Za-z])|∃/g, " es gibt "], [/\\emptyset(?![A-Za-z])|∅/g, " leere Menge "],
  [/\\(?:subseteq|subset)(?![A-Za-z])|⊆|⊂/g, " Teilmenge von "],
  [/\\(?:mathbb\{R\}|R)(?![A-Za-z])/g, " die reellen Zahlen "], [/\\mathbb\{N\}/g, " die natürlichen Zahlen "], [/\\mathbb\{Z\}/g, " die ganzen Zahlen "], [/\\mathbb\{Q\}/g, " die rationalen Zahlen "],
  [/\\neg(?![A-Za-z])|¬/g, " nicht "], [/\\(?:land|wedge)(?![A-Za-z])|∧/g, " und "], [/\\(?:lor|vee)(?![A-Za-z])|∨/g, " oder "],
  [/\\(?:Rightarrow|implies)(?![A-Za-z])|⇒/g, " daraus folgt "], [/\\(?:Leftrightarrow|iff)(?![A-Za-z])|⇔/g, " genau dann, wenn "],
  [/\\ell(?![A-Za-z])|ℓ/g, " ell "], [/\\varnothing(?![A-Za-z])/g, " leere Menge "], [/\\mid(?![A-Za-z])/g, " mit "],
  [/\\\\/g, ", "], [/\\left(?![A-Za-z])|\\right(?![A-Za-z])|\\displaystyle(?![A-Za-z])/g, " "],
];

const OPERATOR: Record<string, string> = { sum: "Summe", prod: "Produkt", int: "Integral" };
const UNIT_FRACTION: Record<string, string> = { "2": "ein halb", "3": "ein drittel", "4": "ein viertel", "5": "ein fünftel", "10": "ein zehntel" };
/** nach einem Bruch folgt direkt ein Faktor (Buchstabe, Zahl, Klammer, Funktions-/Wurzelbefehl): stilles Mal */
const IMPLICIT_FACTOR = /^\s*(?:[A-Za-z0-9(]|\\(?!(?:cdot|times|div|pm|mp|le|leq|ge|geq|neq|ne|approx|to|in|notin|cup|cap|right|quad|qquad|land|lor|mid|Rightarrow|Leftrightarrow)(?![A-Za-z]))[A-Za-z]+)/;
const ORDINAL: Record<string, string> = { "2": "Quadrat", "3": "dritte", "4": "vierte", "5": "fünfte", n: "n\u2010te" };

/** Eine Formel (ohne $) als gesprochener Text */
export function spokenFormula(tex: string): string {
  tex = tex.replace(/\\begin\{[pb]matrix\}([\s\S]*?)\\end\{[pb]matrix\}/g, (_m, inner: string) => ` Vektor ${inner.split(/\\\\|&/).map((x) => x.trim()).filter(Boolean).join(", ")} `); // Spaltenvektor (pmatrix): „Vektor 1, 2“
  let t = tex
    .replace(/(\d)\s*\\[,;:!]\s*(?=\d)/g, "$1 ") // Tausendergruppen 100\,000: „100 000“ (Zahl mit Leerzeichen)
    .replace(/\{,\}/g, ",").replace(/\\[,;:! ]|~/g, " ");
  // Grad und Prozent (vor den Hochzahlen: 30^\circ ist keine Potenz)
  t = t.replace(/\^\s*\{?\s*\\circ\s*\}?|°/g, " Grad ").replace(/\\%|%/g, " Prozent ");
  // bedingte Wahrscheinlichkeit P(A \mid B): „unter der Bedingung“, sonst „mit“ (s. u.)
  t = t.replace(/\(([^()]*?)\\mid(?![A-Za-z])([^()]*)\)/g, (_m, a: string, b: string) => /(?:^|[^A-Za-z])P\s*$/.test(t.slice(0, t.indexOf(_m))) ? `(${a.trim()} unter der Bedingung ${b.trim()})` : `(${a.trim()} mit ${b.trim()})`);
  // Norm \|v\| bzw. \lVert v \rVert
  t = t.replace(/\\(?:\||lVert)\s*([^\\|]*?)\s*\\(?:\||rVert)/g, (_m, x: string) => ` Norm von (${x.trim()}) `);
  // Abrunden/Aufrunden
  t = t.replace(/\\lfloor\s*([\s\S]*?)\s*\\rfloor/g, " abgerundet $1 ").replace(/\\lceil\s*([\s\S]*?)\s*\\rceil/g, " aufgerundet $1 ");
  // Betrag |x| bzw. \left| … \right|
  t = t.replace(/\\left\s*\|([^|]*)\\right\s*\||\\lvert([^|]*)\\rvert|\|([^|]+)\|/g, (_m, a?: string, b?: string, c?: string) => ` Betrag von (${(a ?? b ?? c ?? "").trim()}) `);
  // Summe, Produkt, Integral mit Grenzen
  t = t.replace(/\\(sum|prod|int)\s*_\s*\{([^{}]*)\}\s*\^\s*\{?([^{}\s]*)\}?/g, (_m, op: string, from: string, to: string) => ` ${OPERATOR[op]} von ${from} bis ${to}, `)
    .replace(/\\(sum|prod|int)\s*_\s*([^\s{^])\s*\^\s*(\{[^{}]*\}|[^\s{])/g, (_m, op: string, from: string, to: string) => ` ${OPERATOR[op]} von ${from} bis ${to.replace(/^\{|\}$/g, "")}, `)
    .replace(/\\(sum|prod|int)(?![A-Za-z])/g, (_m, op: string) => ` ${OPERATOR[op]} `);
  // Brüche, Wurzeln, Potenzen, Indizes von innen nach außen (verschachtelte Brüche, x^{2^3})
  const hasDurch = (s: string) => / durch /.test(s);
  // Zähler/Nenner mit mehreren Gliedern in Klammern: „(x plus 1) durch 2“ statt „x plus 1 durch 2“
  const part = (s: string) => (hasDurch(s) ? `der Bruch ${s.trim()},` : /[+\-−·]|\\cdot|\\times|\\pm|\s\S+\s/.test(s.trim()) ? `(${s.trim()})` : s);
  for (let guard = 0; guard < 20; guard++) {
    const before = t;
    t = t
      .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (m: string, a: string, b: string, at: number, whole: string) => {
        // Faktor direkt dahinter (\frac{1}{2}x): „ein halb mal x“ bzw. „(1 durch 2) mal x“
        const times = IMPLICIT_FACTOR.test(whole.slice(at + m.length));
        const small = times && /^\s*1\s*$/.test(a) ? UNIT_FRACTION[b.trim()] : undefined;
        const text = small ?? `${part(a)} durch ${part(b).replace(/,$/, "")}`;
        return times ? ` ${small ?? `(${text.replace(/,$/, "")})`} mal ` : ` ${text} `;
      })
      .replace(/\\binom\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, " $1 über $2 ")
      .replace(/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, (_m, n: string, x: string) => ` ${ORDINAL[n.trim()] ?? `${n.trim()}\u2010te`} Wurzel aus ${x} `)
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, " Wurzel aus $1 ")
      .replace(/\\(?:overrightarrow|vec)\s*\{([^{}]*)\}/g, " Vektor $1 ")
      .replace(/\\overline\s*\{(\p{L}{2})\}/gu, " Strecke $1 ") // \overline{AB}: Strecke AB
      .replace(/\\overline\s*\{(\d+)\}/g, " Periode $1 ") // 0{,}\overline{3}: „0, Periode 3“
      .replace(/\\(?:overline|widehat|hat|bar|tilde)\s*\{([^{}]*)\}/g, " $1 ")
      .replace(/\\(?:text|textrm|textbf|mathrm|mathbf|mathit|operatorname|mbox)\s*\{([^{}]*)\}/g, (_m, inner: string) => ` ${inner.replace(/-/g, "\u2010")} `) // Bindestrich im Text ist kein Minus
      .replace(/\^\s*\{([^{}]*)\}/g, " hoch $1 ")
      .replace(/_\s*\{([^{}]*)\}/g, " Index $1 ");
    if (t === before) break;
  }
  t = t.replace(/\^\s*(\\[A-Za-z]+|\S)/g, " hoch $1 ").replace(/_\s*(\\[A-Za-z]+|\S)/g, " Index $1 ");
  for (const [pattern, word] of SYMBOLS) t = t.replace(pattern, word);
  return t
    .replace(/[−–-]/g, " minus ").replace(/\+/g, " plus ").replace(/=/g, " gleich ").replace(/</g, " kleiner ").replace(/>/g, " größer ").replace(/\//g, " durch ")
    .replace(/\\[A-Za-z]+/g, " ").replace(/\\./g, " ").replace(/[{}|]/g, " ")
    .replace(/(Element|Teilmenge) von\s+die\s/g, "$1 der ").replace(/;(?=\S)/g, "; ")
    .replace(/\u2010/g, "-").replace(/\s+/g, " ").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").trim();
}

/** Kartentext: Text mit **Auszeichnung** und Formeln zwischen $…$ als sprechbarer Text */
export function spoken(text: string | undefined): string {
  return (text ?? "")
    .replace(/\*\*/g, "")
    .replace(/\$([^$]*)\$/g, (_m, tex: string) => ` ${spokenFormula(tex)} `)
    .replace(/\s+/g, " ").trim();
}
