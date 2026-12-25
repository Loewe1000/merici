// Weiche des Kerns (packages/kern/server/plan-kurse.ts): Kurse in Trainingsplänen. Die Programme prüft der Server je Konto,
// deshalb brauchen die Kurse eine Anmeldung: Im öffentlichen Plan sind sie ein Link, der zum Anmelden führt.
import type { PlanKurse } from "@schule/kern/server/plan-kurse.ts";
import { kursPlanAnbieter } from "@schule/kurse/server/plan-kurse.ts";

const enc = encodeURIComponent;

export const planKurse: PlanKurse | null = kursPlanAnbieter({
  adressen: {
    kurs: (kurs) => `#/kurse/${enc(kurs)}`,
    kapitel: (kurs, kapitel) => `#/kurse/${enc(kurs)}/${enc(kapitel)}`,
    level: (_kurs, level) => `#/kurs/level/${enc(level)}`,
  },
  ohneAnmeldung: false,
});
