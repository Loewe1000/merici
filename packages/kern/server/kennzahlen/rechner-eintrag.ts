// Trägt den Kennzahlen-Rechner des Fachs ein (Paket 10b): Teilauftrag einer Fach-Klasse (Schulzahlen) und Personenliste.
// Import mit Wirkung; geladen von `apps/<app>/server/kennzahlen.app.ts` (Rechen-Thread der Bahn „kennzahlen“, Tests).
import { get } from "@app/server/db.ts";
import { profil } from "../../src/shared/profil.ts";
import { fachSchluessel } from "../fach-db/fach-database.ts";
import { berechneListe, berechneSchuleKlasse } from "./fach.ts";
import { registerKennzahlenRechner } from "./rechner.ts";

const fach = () => fachSchluessel(profil.key);

registerKennzahlenRechner({
  klasse(env, job) {
    const ctx = env.ctxOf(job.classId);
    const klasse = get<{ iserv_key: string | null }>(env.db, "SELECT iserv_key FROM classes WHERE id = ?", job.classId);
    return JSON.stringify(berechneSchuleKlasse(ctx, { from: job.range.from, to: job.range.to }, { fach: fach(), iservKey: klasse?.iserv_key ?? null, jahrgang: (ctx as { grade?: number | null }).grade ?? null }));
  },
  liste(env, kontexte, job) {
    return JSON.stringify(berechneListe(env.db, kontexte, { from: job.range.from, to: job.range.to }, { fach: fach(), gruppenKey: job.gruppe }));
  },
});
