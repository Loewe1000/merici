// Tipp 3 zu allen Lösungen: Gilt der Satz für jede, steht er fest da. Sonst heißt er „Bei einer Lösung …“ und gehört zu der Lösung, die dem Brett am nächsten ist.
import type { KnobelVorlage } from "@schule/luecken/src/content/knobel";
import type { Stand } from "@schule/luecken/src/content/knobel/typen";

export function tippDrei<L>(alle: readonly L[], eigen: L, stand: (l: L) => Stand, sicher: (l: L) => string, offen: (l: L) => string): { tipp: string; mehr: Pick<KnobelVorlage, "tippJeLoesung"> } {
  if (alle.every((l) => sicher(l) === sicher(eigen))) return { tipp: sicher(eigen), mehr: {} };
  return { tipp: offen(eigen), mehr: { tippJeLoesung: alle.map((l) => ({ loesung: stand(l), tipp: offen(l) })) } };
}
