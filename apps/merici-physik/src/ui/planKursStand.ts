// Kurs-Zeilen im öffentlichen Trainingsplan: wie viele der Level geschafft sind (Gäste: auf diesem Gerät, angemeldet: vom Server).
import type { SheetKursInfo } from "../shared/api-types";
import { fortschrittSpeicher } from "../sim/kursui/speicher";
import { useKurse } from "../sim/kursui/useKurse";

export function usePlanKursStand(aktiv: boolean): (info: SheetKursInfo | undefined) => number {
  useKurse(aktiv);
  return (info) => {
    if (!aktiv || !info) return 0;
    const stand = fortschrittSpeicher().lesen(info.kursId);
    return info.levelIds.filter((id) => stand[id]?.geschafft).length;
  };
}
