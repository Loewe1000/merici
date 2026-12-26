// Oberfläche der Spiele aus ../index.ts: Bretter der Zugspiele und die Einzelspiele. Geladen von ../../kurse/stufenspiele.
import "../index";
import { registriereSpielUi, type BrettKomponente } from "@schule/kern/src/ui/spiele/registry";
import { FlottenradarBrett } from "./flottenradar/Brett";
import { Konstruktion } from "./Konstruktion";
import { LandnahmeBrett } from "./LandnahmeBrett";
import { MalBrett } from "./MalBrett";
import { NimFluss } from "./NimFluss";
import { QuadratBrett } from "./QuadratBrett";
import { TeilerBrett } from "./TeilerBrett";
import { UbootJagd } from "./uboot/UbootJagd";
import { ZaehlBrett } from "./ZaehlBrett";
import { ZufallsDetektiv } from "./ZufallsDetektiv";
import { ZwischenBrett } from "./ZwischenBrett";

registriereSpielUi("nim-zahlenstrahl", { brett: NimFluss as BrettKomponente, welt: "insel" });
registriereSpielUi("schiffe-koordinaten", { brett: FlottenradarBrett as BrettKomponente, welt: "meer" });
registriereSpielUi("wer-sagt-20", { brett: ZaehlBrett as BrettKomponente, welt: "insel" });
registriereSpielUi("teilerjagd", { brett: TeilerBrett as BrettKomponente, welt: "werkstatt" });
registriereSpielUi("dreiecks-landnahme", { brett: LandnahmeBrett as BrettKomponente, welt: "insel" });
registriereSpielUi("schraege-quadrate", { brett: QuadratBrett as BrettKomponente, welt: "insel" });
registriereSpielUi("mal-tausend", { brett: MalBrett as BrettKomponente, welt: "weltraum" });
registriereSpielUi("zwischen-duell", { brett: ZwischenBrett as BrettKomponente, welt: "insel" });
registriereSpielUi("konstruktions-werkstatt", { solo: Konstruktion, welt: "werkstatt" });
registriereSpielUi("zufalls-detektiv", { solo: ZufallsDetektiv, welt: "labor" });
registriereSpielUi("uboot-jagd", { solo: UbootJagd, welt: "meer" });
