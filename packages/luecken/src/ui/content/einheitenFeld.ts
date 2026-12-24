import type { MathfieldElement } from "mathlive";
// Ganze Größe in einem Feld (groesseFeld.tsx): Umrechnung zwischen dem LaTeX des MathLive-Felds und dem gespeicherten Text
// { value: "72", unit: "(km)/(h)" }. Reine Funktionen, keine Abhängigkeit von React oder MathLive.
// Gespeichert wird weiter { kind: "groesse", value, unit }; ist die Eingabe keine lesbare Größe, steht alles in value und unit
// bleibt leer, die Prüfung meldet dann wie bisher den Grund (groessecheck.ts, splitGroesse).
import { parseNumber, parseQuantity, unitLatexToText, unitToLatex } from "../../content/si";

export interface GroesseText { value: string; unit: string }

/** Gradzeichen: ^{\circ} setzt MathLive als kleinen Ring „∘“, \degree als echtes „°“ */
const grad = (latex: string) => latex.replace(/\^\{\\circ\}/g, "\\degree ");

/** freier Text (Maßzahl, auch halbfertig wie „72 k“) als LaTeX: Buchstaben aufrecht, Komma als Dezimalkomma, Hochzahl, Malpunkt */
function freierText(text: string): string {
  const t = text.trim().replace(/[−–]/g, "-");
  return t.replace(/\^\(?(-?\d+)\)?|[A-Za-z]+|\s+|[\s\S]/g, (m: string, exp?: string) => {
    if (exp !== undefined) return `^{${exp}}`;
    if (/^[A-Za-z]/.test(m)) return `\\mathsf{${m}}`;
    if (/^\s/.test(m)) return "\\,";
    switch (m) {
      case ",": return "{,}";
      case "·": case "*": case "⋅": return "\\cdot ";
      case "Ω": case "Ω": return "\\Omega ";
      case "µ": case "μ": return "\\mu ";
      case "°": return "\\degree ";
      case "%": return "\\%";
      default: return m;
    }
  });
}

/**
 * Gespeicherte Größe als LaTeX fürs Feld: Maßzahl, dünner Abstand, Einheit (Bruch statt Schrägstrich, aufrecht).
 * Steht die ganze Größe in value („72 km/h“) und unit ist leer (alte Runden, nicht lesbare Eingaben), wird sie geteilt.
 */
export function groesseToLatex(value: string, unit: string): string {
  let v = value.trim();
  let u = unit.trim();
  if (!u && v && parseNumber(v) === null) {
    const q = parseQuantity(v);
    if (q && q.unitText) { u = q.unitText; v = v.slice(0, v.length - u.length).trim(); }
  }
  return grad([v && freierText(v), u && unitToLatex(u)].filter(Boolean).join("\\,"));
}

/** Leerräume, Hüllen und Platzhalter des Felds weg, damit si.ts den Text lesen kann */
const putzen = (latex: string) =>
  latex
    .replace(/\\placeholder(?:\[[^\]]*\])?\{[^{}]*\}/g, "")
    .replace(/\\left|\\right/g, "")
    .replace(/\\!/g, "")
    .replace(/\\(?:mathrm|mathsf|text|operatorname)\{\s*\}/g, "");

/** Text der Größe aus dem LaTeX des Felds: 6{,}63\cdot10^{-34}\,J\cdot s → „6,63·10^-34 J·s“ */
export function groesseLatexToText(latex: string): string {
  return unitLatexToText(putzen(latex)).replace(/\s*·\s*/g, "·").replace(/°\s+(?=[A-Za-z])/g, "°");
}

/** Maßzahl und Einheit aus dem LaTeX des Felds; keine lesbare Größe → alles in value, unit leer */
export function groesseFromLatex(latex: string): GroesseText {
  const text = groesseLatexToText(latex);
  if (!text) return { value: "", unit: "" };
  if (parseNumber(text) !== null) return { value: text, unit: "" };
  const q = parseQuantity(text);
  if (q && q.unitText) return { value: text.slice(0, text.length - q.unitText.length).trim(), unit: q.unitText };
  return { value: text, unit: "" };
}

/** Ob zwei gespeicherte Eingaben dieselbe sind (zum Nachführen des Felds von außen, ohne eigene Eingabe zu überschreiben) */
export const gleicheGroesse = (a: GroesseText, b: GroesseText) => a.value === b.value && a.unit === b.unit;

/**
 * Vor einem Bruch: steht die Einheit direkt an der Zahl („18km“), wird ein schmales Leerzeichen eingefügt („18\\,km“), damit der Bruch
 * nur die Einheit in den Zähler nimmt („18 km/h“ ohne Leertaste). Sonst null (nichts zu tun).
 */
export function trenneVorBruch(latex: string): string | null {
  const m = /^(-?\d+(?:\{,\}\d+)?(?:\\cdot\s*10\^\{-?\d+\}|\\cdot\s*10\^-?\d)?)((?:[A-Za-z]|\\mu|\\Omega|\\degree|°).*)$/.exec(latex.trim());
  return m ? `${m[1]}\\,${m[2]}` : null;
}

/** nur eine Maßzahl (auch mit „·10^…“), ohne Einheit und ohne Abstand dahinter */
const NUR_ZAHL = /^-?\d+(?:(?:\{,\}|[.,])\d*)?(?:\\cdot\s*10\^(?:\{-?\d+\}|-?\d))?$/;
export const istNurZahl = (latex: string) => NUR_ZAHL.test(latex.trim());

/** Vor dem ersten Einheitenzeichen hinter der Zahl ein schmales Leerzeichen setzen, damit im Feld „30 C“ steht und nicht „30C“ */
export function abstandVorEinheit(mf: MathfieldElement) {
  if (istNurZahl(mf.getValue(0, mf.position, "latex"))) mf.insert("\\,", { format: "latex" });
}

/** Bruch einfügen (Taste „/“ und Hardware-Tastatur): Die Einheit vor dem Cursor kommt in den Zähler, die Zahl bleibt davor. „18km“ wird dafür
    erst zu „18 km“ getrennt, so ergibt „18km/h“ direkt 18 km/h mit Bruch, wie in den Mathe-Feldern.
    Steht davor nur die Zahl, kommt ein leerer Bruch HINTER sie (die Zahl wandert nie in den Zähler). */
export function bruchEinfuegen(mf: MathfieldElement) {
  if (mf.position === mf.lastOffset) {
    const getrennt = trenneVorBruch(mf.getValue("latex"));
    if (getrennt) { mf.value = getrennt; mf.position = mf.lastOffset; }
  }
  const davor = mf.getValue(0, mf.position, "latex").replace(/\\,\s*$/, "");
  if (istNurZahl(davor)) {
    abstandVorEinheit(mf);
    mf.executeCommand(["insert", "\\frac{#?}{#?}", { format: "latex", selectionMode: "placeholder" }]);
    return;
  }
  mf.executeCommand(["insert", "\\frac{#@}{#?}", { format: "latex", selectionMode: "placeholder" }]);
}

/** Maßzahl als Eingabetext: Komma, sehr große oder kleine Werte als m·10^e (wie ein Taschenrechner, 12 gültige Stellen) */
function zahlText(value: number): string {
  if (value === 0) return "0";
  const abs = Math.abs(value);
  if (abs >= 1e-4 && abs < 1e9) return String(Number(value.toPrecision(12))).replace(".", ",");
  const [m, e] = value.toExponential(11).split("e");
  return `${String(Number(m)).replace(".", ",")}·10^${Number(e)}`;
}

/**
 * Eingefügter Text (Zwischenablage, z. B. Taschenrechner) als Größe: „6.63E-34“, „6,63×10⁻³⁴ J·s“, „18 km/h“, „−12,5 °C“.
 * Die Maßzahl wird zur Eingabeform (Komma, ·10^), die Einheit bleibt wie eingefügt. null = nicht lesbar.
 */
export function groesseAusText(text: string): GroesseText | null {
  const clean = text.trim().replace(/[\u00a0\u202f\u2009]/g, " ").replace(/[−–]/g, "-").replace(/\s+/g, " ");
  if (!clean || clean.length > 80) return null;
  const zahl = parseNumber(clean);
  if (zahl !== null) return { value: zahlText(zahl), unit: "" };
  const q = parseQuantity(clean);
  if (!q || !q.unitText) return null;
  const v = parseNumber(clean.slice(0, clean.length - q.unitText.length).trim());
  return v === null ? null : { value: zahlText(v), unit: q.unitText };
}

/** Text ins Größenfeld einfügen: lesbar → als gesetzte Größe ans Ende (ersetzt eine reine Zahl, ergänzt eine Einheit), sonst wie getippt */
export function fuegeGroesseEin(mf: MathfieldElement, text: string): void {
  const neu = groesseAusText(text);
  if (!neu) { mf.executeCommand(["typedText", text.trim()]); return; }
  const alt = groesseFromLatex(mf.getValue("latex"));
  // eine eingefügte reine Zahl ersetzt die bisherige Maßzahl und behält die schon getippte Einheit
  const ziel = neu.unit ? neu : { value: neu.value, unit: alt.unit };
  mf.value = groesseToLatex(ziel.value, ziel.unit);
  mf.position = mf.lastOffset;
}
