// Eingabe einer Zahl aus einem Textfeld: Komma, „1,76e11“, „1,76 · 10^11“, „4,7·10⁻⁷“, Minus als „−“. Liefert NaN, wenn nichts Sinnvolles dasteht.
const HOCH: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+" };

export function parseZahl(eingabe: string): number {
  let t = eingabe.trim().replace(/\s/g, "").replace(/[−–]/g, "-").replace(/,/g, ".");
  t = t.replace(/10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)/g, (_, h: string) => "10^" + [...h].map((c) => HOCH[c] ?? "").join(""));
  t = t.replace(/(?:[·×*]|x)10\^?\(?([+-]?\d+)\)?$/i, "e$1");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) return NaN;
  return Number(t);
}
