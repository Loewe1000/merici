/**
 * Code einer Fehlermeldung: MistakeDetail.code, sonst das Stichwort (tag) normalisiert – klein, ohne Ziffern und
 * Sonderzeichen, ohne Bindestrich am Rand („10-mal“ → „mal …“; dynamische Zahlen im Stichwort zählen so als derselbe Fehler).
 * null = unbekannter Fehler.
 */
export function mistakeCode(detail: { code?: string; tag?: string } | null | undefined): string | null {
  if (!detail) return null;
  if (detail.code && detail.code.trim()) return detail.code.trim().slice(0, 60);
  const tag = (detail.tag ?? "").toLowerCase().normalize("NFKC").replace(/[0-9]/g, " ").replace(/[^\p{L}\s-]/gu, " ").replace(/\s+/g, " ").trim().replace(/^[-\s]+|[-\s]+$/g, "");
  return tag ? tag.slice(0, 60) : null;
}
