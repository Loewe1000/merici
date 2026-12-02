// Formelzeichen mit Index im Fließtext („Lampe L_1“, „U_LDR“, „η_max“) in Formelschrift: $L_1$, $U_{\mathrm{LDR}}$, $\eta_{\mathrm{max}}$.
// Die Generatoren schreiben Klartext mit Unterstrich; ohne diesen Durchgang sähe das Kind den Unterstrich. Nur Anzeige:
// läuft in registry.ts NACH Fingerabdruck und Textkorrekturen (Schlüssel und Statistik bleiben gleich).
// Nur in Feldern, die Formeln darstellen (Auftrag, Text, Tipp, Lösungsweg, Rückmeldung, Optionen einer Auswahl), nie in
// Namen von Bauteilen oder Pfeilen (die setzen ihren Index selbst) und nie innerhalb von $…$.
// Getrennte Textteile mit je einem Satz bekommen ein Leerzeichen dazwischen.
// Ebenso wird ein Bindestrich als Vorzeichen („T = -12 + 273“, „bei -5 °C“) zum typografischen Minus „−“.

import { symbolLatex } from "./physik/umstellen";
import type { Task } from "./types";

const FELDER = new Set(["instruction", "hint", "hintRetry", "explanation", "message", "parts", "caption", "grund", "frage"]);
/** Zeichen (ein Buchstabe, auch griechisch oder Δ) mit Unterstrich und Index aus Buchstaben oder Ziffern */
const INDEX = /(?<![\p{L}\p{N}\\_$])([A-Za-zΔΦαβγδεηθλμρστφω])_(\{[\p{L}\p{N}]+\}|[\p{L}\p{N}]+)(?![\p{L}\p{N}_])/gu;

/** Vorzeichen: Bindestrich am Wortanfang vor einer Ziffer wird „−“ (nicht in „3-4“, „x-Achse“, „A-4“) */
const VORZEICHEN = /(^|[\s(\[=:;,/≈<>±·|])-(?=\d)/g;

/** Text außerhalb von $…$ umsetzen */
export function indexMarkText(text: string): string {
  if (!text.includes("_") && !text.includes("-")) return text;
  return text.split(/(\$[^$]*\$)/).map((part) => (part.length > 1 && part.startsWith("$") && part.endsWith("$")
    ? part
    : part
      .replace(INDEX, (_m, base: string, sub: string) => `$${symbolLatex(`${base}_${sub.replace(/[{}]/g, "")}`)}$`)
      .replace(VORZEICHEN, "$1−"))).join("");
}

export function indexMark<T extends Pick<Task, "intro" | "steps">>(task: T): T {
  const visit = (value: unknown, key: string, depth: number, choice: boolean): unknown => {
    if (depth > 20) return value;
    if (typeof value === "string") return FELDER.has(key) || (choice && key === "options") ? indexMarkText(value) : value;
    if (Array.isArray(value)) { for (let i = 0; i < value.length; i++) value[i] = visit(value[i], key, depth + 1, choice); return value; }
    if (value && typeof value === "object") {
      const obj = value as Record<string, unknown>;
      const isChoice = obj.t === "choice";
      // Zwei Sätze als getrennte Textteile („… ab.“, „Ergänze …“) würden ohne Leerzeichen aneinanderkleben
      if (Array.isArray(obj.parts)) {
        const parts = obj.parts as unknown[];
        for (let i = 0; i + 1 < parts.length; i++) {
          const a = parts[i], b = parts[i + 1];
          if (typeof a === "string" && typeof b === "string" && /[.?!:]$/.test(a) && /^[\p{Lu}„$]/u.test(b)) parts[i + 1] = ` ${b}`;
        }
      }
      for (const [k, item] of Object.entries(obj)) if (k !== "keyAs" && k !== "answer" && k !== "accept") obj[k] = visit(item, k, depth + 1, isChoice);
    }
    return value;
  };
  // nur Anzeige: eine unerwartete Form darf die Aufgabe nie verhindern
  try { if (task.intro) visit(task.intro, "", 0, false); visit(task.steps, "", 0, false); } catch { /* Aufgabe bleibt */ }
  return task;
}
