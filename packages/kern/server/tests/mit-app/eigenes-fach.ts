// Fächerliste für Tests mit echter App: die vier Fächer im Betrieb und das Fach, dessen App den Test gerade ausführt
// (Sprachfächer stehen nicht in ALLE_FAECHER; ohne das eigene Fach in FAECHER schaltet sich die Konto-Schicht nicht ein).
import { fachSchluessel } from "../../fach-db/fach-database.ts";
import { profil } from "../../../src/shared/profil.ts";
import { ALLE_FAECHER } from "../konto-hilfe.ts";

export const ALLE_MIT_EIGENEM = [...new Set([...ALLE_FAECHER.split(","), fachSchluessel(profil.key)])].join(",");
