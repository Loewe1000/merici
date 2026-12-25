// Weiche des Kerns (packages/kern/server/plan-kurse.ts): Kurse in Trainingsplänen. Die Kurse laufen auch ohne Anmeldung.
// Kapitel haben keine eigene Seite: Die Adresse öffnet die Kursübersicht an der Stelle des Kapitels.
import type { PlanKurse } from "@schule/kern/server/plan-kurse.ts";
import { kursPlanAnbieter } from "@schule/kurse/server/plan-kurse.ts";

const adresse = (...teile: string[]) => "#/kurs/" + teile.map(encodeURIComponent).join("/");

export const planKurse: PlanKurse | null = kursPlanAnbieter({ adressen: { kurs: adresse, kapitel: adresse, level: adresse }, ohneAnmeldung: true });
