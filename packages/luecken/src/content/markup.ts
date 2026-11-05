// Formel-Markierung „¤…¤“: Generatoren dürfen Formeln in Texten (Anweisung, Auswahl-Antworten, Tabellen, Text-Teile) als ¤TeX¤
// schreiben. generateTask bildet den Aufgaben-Schlüssel (taskKey) aus der früheren Klartext-Schreibweise (plainOf) und
// setzt danach ¤ → $ für die Anzeige (unmarkInPlace). So ändert die Notation-Umstellung keine Schlüssel.

export const MARK = "¤";
const MARK_RE = /¤([^¤]*)¤/g;

const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", varepsilon: "ε", epsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ",
  pi: "π", rho: "ρ", sigma: "σ", tau: "τ", varphi: "φ", phi: "φ", chi: "χ", psi: "ψ", omega: "ω",
};
const SUBS: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉" };

/** TeX-Stück → frühere Klartext-Schreibweise („\frac{1}{2}\sqrt{3}“ → „½√3“, „a^2 \cdot p“ → „a² · p“) */
export function texToPlain(tex: string): string {
  // Vektorpfeil gehört nur zur Darstellung: \vec{a} → „a“, \overrightarrow{AB} → „AB“ (der Schlüssel bleibt der des Klartextes)
  let t = tex.replace(/\\(?:vec|overrightarrow)\{([^{}]*)\}/g, "$1").replace(/\\times(?![a-z])/g, " × ");
  const group = (s: string, open: number): [string, number] => {
    let depth = 0;
    for (let i = open; i < s.length; i++) { if (s[i] === "{") depth++; else if (s[i] === "}" && --depth === 0) return [s.slice(open + 1, i), i + 1]; }
    return [s.slice(open + 1), s.length];
  };
  // \sqrt{…}, \frac{…}{…} von innen nach außen
  for (let guard = 0; guard < 20 && /\\(sqrt|frac)\{/.test(t); guard++) {
    t = t.replace(/\\(sqrt|frac)\{/, (m, name: string, off: number) => {
      void m; void off; return `\u0001${name}\u0002{`;
    });
    // erstes Vorkommen verarbeiten
    const at = t.indexOf("\u0001");
    const nameEnd = t.indexOf("\u0002", at);
    const name = t.slice(at + 1, nameEnd);
    const [a, next] = group(t, nameEnd + 1);
    if (name === "sqrt") {
      const body = texToPlain(a);
      t = t.slice(0, at) + (/^[\p{L}\d,]+$/u.test(body) ? `√${body}` : `√(${body})`) + t.slice(next);
    } else {
      const [b, next2] = group(t, next);
      const pa = texToPlain(a), pb = texToPlain(b);
      t = t.slice(0, at) + (pa === "1" && pb === "2" ? "½" : `${pa}/${pb}`) + t.slice(next2);
    }
  }
  t = t.replace(/\\left|\\right/g, "").replace(/\\mathbin\{:\}/g, " : ").replace(/\\colon/g, ":").replace(/\\cdot/g, " · ")
    .replace(/\\approx/g, " ≈ ").replace(/\\ne(?![a-z])/g, " ≠ ").replace(/\\ge(?![a-z])/g, " ≥ ").replace(/\\le(?![a-z])/g, " ≤ ")
    .replace(/\\,\\text\{([^}]*)\}\^\{2\}/g, " $1²").replace(/\\,\\text\{([^}]*)\}/g, " $1").replace(/\\text\{([^}]*)\}/g, "$1")
    .replace(/\\(sin|cos|tan)(?![a-z])/g, "$1 ").replace(/\^\\circ/g, "°").replace(/\\([a-zA-Z]+)/g, (m, n: string) => GREEK[n] ?? m)
    .replace(/\^\{?2\}?/g, "²").replace(/\^\{?3\}?/g, "³").replace(/_\{?(\d)\}?/g, (_m, d: string) => SUBS[d])
    .replace(/\{,\}/g, ",").replace(/\\,/g, " ").replace(/-/g, "−").replace(/[{}]/g, "");
  return t.replace(/\s+/g, " ").replace(/ \)/g, ")").replace(/\( /g, "(").replace(/ °/g, "°").replace(/\b(sin|cos|tan) \(/g, "$1(").replace(/'/g, "′").trim();
}

/** Text mit ¤…¤ → Klartext (für den Schlüssel) */
export const plainOf = (s: string): string => (s.includes(MARK) ? s.replace(MARK_RE, (_m, tex: string) => texToPlain(tex)) : s);

/** Tiefe Kopie mit Klartext statt ¤…¤ (nur wenn überhaupt markiert) */
export function plainCopy<T>(value: T): T {
  if (typeof value === "string") return plainOf(value) as T;
  if (Array.isArray(value)) return value.map(plainCopy) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plainCopy(v)])) as T;
  return value;
}

/** ¤ → $ in allen Texten (Anzeige), direkt am Objekt */
export function unmarkInPlace(value: unknown): void {
  if (Array.isArray(value)) { value.forEach((v, i) => { if (typeof v === "string") { if (v.includes(MARK)) value[i] = v.replaceAll(MARK, "$"); } else unmarkInPlace(v); }); return; }
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    for (const k of Object.keys(obj)) { const v = obj[k]; if (typeof v === "string") { if (v.includes(MARK)) obj[k] = v.replaceAll(MARK, "$"); } else unmarkInPlace(v); }
  }
}
