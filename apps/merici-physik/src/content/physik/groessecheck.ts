// Prüfung der Lücke „Größe mit Einheit“ (gap: "groesse"): Maßzahl und Einheit getrennt, Vergleich über den SI-Wert (si.ts).
// Rückmeldungen nennen den Grund: Einheit fehlt, unbekannte Schreibweise (kostet keinen Versuch), falsche Größe („Das ist eine
// Energie, gesucht ist eine Leistung.“), andere Einheit als verlangt (kostet keinen Versuch), um einen Umrechnungsfaktor daneben.
import { checkQuantity, dimName, normUnit, parseNumber, parseQuantity, parseUnit, relDiff, sameDim, unitToLatex } from "@schule/luecken/src/content/si";
import type { GapInput, GapVerdict, GroesseGap } from "../types";
import { formatInput } from "../check";

/** Faktoren, um die sich Kinder beim Umrechnen typischerweise vertun */
const SLIPS: [number, string][] = [[1000, "1000"], [100, "100"], [10, "10"], [3.6, "3,6"], [60, "60"], [3600, "3600"], [1e6, "1 000 000"]];

/** Lösung als Eingabe: Maßzahl in der Einheit der Lösung */
export function groesseSolution(gap: GroesseGap): Extract<GapInput, { kind: "groesse" }> {
  return { kind: "groesse", value: formatInput(Number(gap.answer.toPrecision(12))), unit: gap.unit };
}

/** Maßzahl und Einheit; steht im Zahlfeld schon die ganze Größe („72 km/h“) und das Einheitenfeld ist leer, wird sie geteilt */
export function splitGroesse(value: string, unit: string): { value: string; unit: string } {
  if (unit.trim() || parseNumber(value) !== null) return { value, unit };
  const q = parseQuantity(value);
  if (q) return { value: value.trim().slice(0, value.trim().length - q.unitText.length).trim(), unit: q.unitText };
  // lesbare Maßzahl, aber unlesbarer Rest („4190 j/kg“, leerer Nenner): trennen, damit die Meldung die Einheit nennt und nicht die Zahl
  const m = ZAHL_VORN.exec(value.trim());
  return m && parseNumber(m[1]!.trim()) !== null ? { value: m[1]!.trim(), unit: m[2]! } : { value, unit };
}

/** Maßzahl am Anfang (auch „·10^…“), danach etwas, das wie eine Einheit beginnt */
const ZAHL_VORN = /^([-−]?\s*\d[\d.,]*(?:[eE][-+]?\d+)?(?:\s*[·*⋅×x]\s*10(?:\s*\^\s*\(?-?\d+\)?|[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?)\s*((?:[A-Za-zΩµμ°%(]|\/(?!\d)).*)$/;

/** leerer Bruchplatz, fehlende Hochzahl oder ein Zeichen, hinter dem noch etwas kommen muss */
const halbeEinheit = (unit: string) => /\(\s*\)|[\/·^]\s*$/.test(unit.trim());

export function checkGroesseGap(gap: GroesseGap, rawValue: string, rawUnit: string): GapVerdict {
  if (!rawValue.trim() && !rawUnit.trim()) return { status: "empty" };
  const { value, unit } = splitGroesse(rawValue, rawUnit);
  const tol = gap.absTolerance !== undefined && gap.answer !== 0 ? Math.abs(gap.absTolerance / gap.answer) : gap.relTolerance ?? 0.01;
  const verdict = checkQuantity({ value, unit }, { value: gap.answer, unit: gap.unit }, { tol, unit: gap.unitMode ?? "any" });
  if (verdict.ok) return { status: "ok" };
  // Eingaben, die nur noch nicht fertig sind: sagen, was fehlt (kostet keinen Versuch, wie jede nicht lesbare Einheit)
  if (verdict.why === "zahl" || verdict.why === "einheit-unbekannt") {
    if (/^\(\s*[-−]?\d[\d.,]*\s*[A-Za-zΩµ°%]/.test(value.trim())) return { status: "remark", message: "Schreib die Zahl vor den Bruch.", code: "groesse.einheit-unbekannt", tag: "Schreibweise" };
    if (parseNumber(value) !== null && halbeEinheit(unit)) return { status: "remark", message: "Deine Einheit ist noch nicht fertig.", code: "groesse.einheit-unbekannt", tag: "Schreibweise" };
  }
  const want = parseUnit(gap.unit)!;
  const wantName = dimName(want.d);
  switch (verdict.why) {
    case "zahl":
      return { status: "remark", message: "Schreib die Maßzahl als Zahl, zum Beispiel 2,5 oder 3,6·10^4.", code: "groesse.zahl", tag: "keine Zahl" };
    case "einheit-fehlt":
      return { status: "error", message: "Die Einheit fehlt. Zu einer Größe gehören Maßzahl und Einheit.", code: "groesse.ohne-einheit", tag: "Einheit fehlt" };
    case "einheit-unbekannt":
      return { status: "remark", message: `Die Einheit ${genannt(verdict.detail ?? unit)} kenne ich nicht. Prüfe die Schreibweise, zum Beispiel $${unitToLatex("km/h")}$, $${unitToLatex("m/s²")}$ oder $${unitToLatex("kWh")}$.`, code: "groesse.einheit-unbekannt", tag: "Schreibweise" };
    case "dimension":
      return {
        status: "error",
        message: verdict.detail && wantName ? `Deine Einheit gehört zu einer ${verdict.detail}. Gesucht ist eine ${wantName}.` : "Die Einheit passt nicht zur gesuchten Größe.",
        code: "groesse.falsche-groesse", tag: "falsche Größe",
      };
    case "zieleinheit": {
      // Wert stimmt, nur in einer anderen Einheit: kostet keinen Versuch
      return { status: "remark", message: `Der Wert stimmt. Gib ihn in $${unitToLatex(gap.unit)}$ an.`, code: "groesse.zieleinheit", tag: "andere Einheit" };
    }
    case "wert": {
      const got = parseNumber(value)! * parseUnit(unit)!.f;
      const should = gap.answer * want.f;
      // typische falsche Werte der Aufgabe (z. B. Schaltplan „Werte“: Regel, gegen die der Wert verstößt)
      for (const f of gap.fehler ?? []) {
        if (relDiff(got, f.value * want.f) > tol) continue;
        // „gewählt“ passt nicht, wo die Einheit geschrieben wird; ersetzt wird hier, weil der Text der Aufgabe in ihren Fingerabdruck eingeht
        const message = f.message.replace("die gewählte Einheit", "deine Einheit");
        return { status: f.remark ? "remark" : "error", message, code: "groesse.typisch", tag: f.tag ?? "typischer Fehler" };
      }
      // Zahl und Einheit passen nicht zusammen: Mit einer anderen Einheit der Leiste wäre die Zahl richtig („86,6 T“ statt „86,6 mT“)
      const gewaehlt = parseUnit(unit)!;
      for (const u of gap.units ?? []) {
        const cand = parseUnit(u);
        if (!cand || !sameDim(cand.d, want.d) || relDiff(cand.f, gewaehlt.f) < 1e-9) continue;
        if (relDiff(parseNumber(value)! * cand.f, should) <= tol) {
          return { status: "error", message: `Die Zahl passt zu $${unitToLatex(u)}$. Deine Einheit ist $${unitToLatex(unit)}$. Stimmen Zahl und Einheit zusammen?`, code: "groesse.einheit-zahl", tag: "Zahl passt zu anderer Einheit" };
        }
      }
      for (const [f, text] of SLIPS) {
        if (relDiff(got, should * f) <= tol) return { status: "error", message: `Dein Ergebnis ist um den Faktor ${text} zu groß. Prüfe die Umrechnung der Einheit.`, code: "groesse.faktor", tag: "Umrechnung" };
        if (relDiff(got, should / f) <= tol) return { status: "error", message: `Dein Ergebnis ist um den Faktor ${text} zu klein. Prüfe die Umrechnung der Einheit.`, code: "groesse.faktor", tag: "Umrechnung" };
      }
      // beliebige Zehnerpotenz daneben (10⁴, 10⁻⁶ …): nur der Hinweis auf die Größenordnung, ohne die Lösung zu nennen
      const k = Math.round(Math.log10(got / should));
      if (should > 0 && got > 0 && k !== 0 && Math.abs(k) <= 18 && relDiff(got, should * 10 ** k) <= tol) {
        return { status: "error", message: "Die Größenordnung stimmt nicht. Prüfe die Zehnerpotenz.", code: "groesse.faktor", tag: "Zehnerpotenz" };
      }
      return { status: "error", code: "groesse.wert", tag: "Wert" };
    }
  }
}

/** unbekannte Einheit in der Meldung: wie geschrieben, mit Bruchstrich aber als echter Bruch */
const genannt = (unit: string) => (unit.includes("/") ? `$${unitToLatex(unit)}$` : `„${unit}“`);

/** Text der Größe für Aufgaben-Dump und Lösungsanzeige: „20 m/s“ */
export const groesseText = (value: string, unit: string) => `${value.trim()} ${normUnit(unit)}`.trim();
