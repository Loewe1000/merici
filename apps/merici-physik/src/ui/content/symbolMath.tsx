// Formelzeichen als gesetzte Formel (v₀, E_kin, ρ) für Beschriftungen; bis MathLive geladen ist, der Klartext.
import { FormulaStatic } from "@schule/luecken/src/ui/content/formulaMath";
import { symbolLatex } from "../../content/physik/formelLatex";

export function SymbolMath({ symbol, suffix = "" }: { symbol: string; suffix?: string }) {
  return <FormulaStatic latex={`${symbolLatex(symbol)}${suffix.replace(/ /g, "\\,")}`} fallback={symbol + suffix} />;
}
