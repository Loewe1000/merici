// Kurs-Zeilen im öffentlichen Trainingsplan: wie viele der Level geschafft sind (Gäste: auf diesem Gerät, angemeldet: vom Server).
import type { SheetKursInfo } from "../shared/api-types";
import { useKurse } from "@schule/kurse/src/ui/kinderkurs/useKurse";

export function usePlanKursStand(aktiv: boolean): (info: SheetKursInfo | undefined) => number {
  const { stand } = useKurse(aktiv);
  return (info) => (aktiv && info ? info.levelIds.filter((id) => stand.get(id)?.geschafft).length : 0);
}
