// Welche Konten eine Darstellung `konten` zeigt (ohne React – auch für Textfassung und Selbsttest).
import type { KontenContent } from "../types";
import { KONTO_IDS, type KontoId } from "./konten";

/** angezeigte Konten: accounts oder alle, die in values/draw vorkommen (Reihenfolge H B S C T) */
export function kontenOrder(node: KontenContent): KontoId[] {
  if (node.accounts?.length) return node.accounts;
  const used = new Set<KontoId>();
  for (const stelle of node.stellen) {
    for (const id of Object.keys(stelle.values ?? {}) as KontoId[]) used.add(id);
    stelle.draw?.accounts.forEach((id) => used.add(id));
  }
  return KONTO_IDS.filter((id) => used.has(id));
}
