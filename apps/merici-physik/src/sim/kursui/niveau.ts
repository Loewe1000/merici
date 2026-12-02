// Lernziele enden in den Kursdaten mit dem Anforderungsniveau als Kürzel: „(gA).“, „(eA).“, „(gA, Übergang zu eA).“.
// Für Kinder steht das als lesbares Schild daneben statt als unerklärtes Kürzel im Text.
const NAMEN: Record<string, string> = { gA: "grundlegend", eA: "erhöht" };

export function niveauTeilen(text: string): { text: string; niveau: string | null } {
  const m = /\s*\(((?:gA|eA)[^)]*)\)\s*(\.?)\s*$/.exec(text);
  if (!m) return { text, niveau: null };
  const teile = m[1]!.split(",").map((t) => t.trim()).map((t) => t.replace(/\b(gA|eA)\b/g, (k) => NAMEN[k]!));
  // „gA, Übergang zu eA“ → „grundlegend bis erhöht“; „gA, eA“ → „grundlegend und erhöht“
  const nur = teile.map((t) => (t.startsWith("Übergang zu ") ? t.slice("Übergang zu ".length) : t));
  const niveau = nur.length === 1 ? `Niveau ${nur[0]}` : `Niveau ${nur[0]} ${teile.some((t) => t.startsWith("Übergang")) ? "bis" : "und"} ${nur[nur.length - 1]}`;
  return { text: text.slice(0, m.index) + (m[2] || "."), niveau };
}
