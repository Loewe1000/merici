// Kennzahlen dieser App (Paket 10b): trägt den Rechner für Kennzahlen-Aufträge und die fachlichen Zusätze (Spiele, Kurse) ein.
// Wird nur vom Rechen-Thread der Bahn „kennzahlen“ geladen (ClassComputeDeps.kennzahlenModul) und von den Tests.
import "@schule/kern/server/kennzahlen/rechner-eintrag.ts";
import { registerKennzahlenQuelle } from "@schule/kern/server/kennzahlen/quelle.ts";
import { kursKennzahlenQuelle } from "@schule/kurse/server/course-kennzahlen.ts";
import { spieleKennzahlenQuelle } from "@schule/kern/server/kennzahlen/spiele-quelle.ts";

registerKennzahlenQuelle(spieleKennzahlenQuelle);
registerKennzahlenQuelle(kursKennzahlenQuelle);
