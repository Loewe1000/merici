// Text mit "$…$"-Formeln (LaTeX) als Klartext für aria-label und Bildschirmleser: „r^{2} gegen U_{B}“ wird zu „r hoch 2 gegen U B“.
const GRIECHISCH: Record<string, string> = {
  alpha: "alpha", beta: "beta", gamma: "gamma", delta: "delta", Delta: "Delta", epsilon: "epsilon", varepsilon: "epsilon", lambda: "lambda", mu: "mü",
  tau: "tau", omega: "omega", Omega: "Omega", phi: "phi", varphi: "phi", pi: "pi", rho: "rho", sigma: "sigma", theta: "theta", nu: "nu", eta: "eta", psi: "psi",
};
const FUNKTIONEN = new Set(["sin", "cos", "tan", "ln", "log", "exp"]);

/** Inhalt der Klammer {…} ab Position i (zeigt auf „{“); liefert den Inhalt und die Position hinter der schließenden Klammer */
function gruppe(s: string, i: number): [string, number] {
  if (s[i] !== "{") return [s[i] ?? "", i + 1];
  let tiefe = 0;
  for (let k = i; k < s.length; k++) {
    if (s[k] === "{") tiefe++;
    else if (s[k] === "}" && --tiefe === 0) return [s.slice(i + 1, k), k + 1];
  }
  return [s.slice(i + 1), s.length];
}

function wandle(s: string): string {
  let out = "";
  for (let i = 0; i < s.length;) {
    const c = s[i]!;
    if (c === "\\") {
      const m = /^\\([A-Za-z]+|.)/.exec(s.slice(i))!;
      const name = m[1]!;
      i += m[0].length;
      if (name === "frac") { const [a, j] = gruppe(s, i); const [b, k] = gruppe(s, j); i = k; out += ` ${wandle(a).trim()} durch ${wandle(b).trim()} `; }
      else if (name === "sqrt") { const [a, j] = gruppe(s, i); i = j; out += ` Wurzel aus ${wandle(a).trim()} `; }
      else if (name === "cdot" || name === "times") out += " mal ";
      else if (name === "left" || name === "right") { if (s[i] === "|") { out += "Betrag "; i++; } else if (s[i] === "." ) i++; }
      else if (name === "mathrm" || name === "mathsf" || name === "mathit" || name === "text") { const [a, j] = gruppe(s, i); i = j; out += wandle(a); }
      else if (name === "ln" || FUNKTIONEN.has(name)) out += name;
      else if (GRIECHISCH[name]) out += GRIECHISCH[name];
      else if (name === "," || name === ";" || name === " " || name === "!") out += " ";
      continue;
    }
    if (c === "^") { const [a, j] = gruppe(s, i + 1); i = j; out += ` hoch ${wandle(a).trim()} `; continue; }
    if (c === "_") { const [a, j] = gruppe(s, i + 1); i = j; out += ` ${wandle(a).trim()} `; continue; }
    if (c === "{" || c === "}") { i++; continue; }
    out += c; i++;
  }
  return out;
}

export function klartext(text: string): string {
  return text.replace(/\$([^$]*)\$/g, (_, f: string) => wandle(f)).replace(/\s+/g, " ").trim();
}
