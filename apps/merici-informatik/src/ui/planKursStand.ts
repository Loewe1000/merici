// Kurs-Zeilen im öffentlichen Trainingsplan haben hier keinen Stand: Die Kurse brauchen eine Anmeldung (server/plan-kurse.app.ts).
import type { SheetKursInfo } from "../shared/api-types";

export const usePlanKursStand = (_aktiv: boolean) => (_info: SheetKursInfo | undefined): number => 0;
