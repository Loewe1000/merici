// Anmeldung der Oberflächen der Spiele der Qualifikationsphase (Kapitel 6 bis 10). Angaben: ../q-spiele.ts.
import { registriereSpielUi } from "@schule/kern/src/ui/spiele/registry";
import { EbenenBaumeister } from "./EbenenBaumeister";
import { LotsenSpiel } from "./Lotsen";
import { FairnessLabor } from "./Fairness";
import { PruefplanPlaner } from "./Pruefplan";
import { GlockenPasser } from "./Glocke";
import { KonfidenzFaenger } from "./Konfidenz";

registriereSpielUi("ebenen-baumeister", { solo: EbenenBaumeister });
registriereSpielUi("lotsen-spiel", { solo: LotsenSpiel });
registriereSpielUi("fairness-labor", { solo: FairnessLabor });
registriereSpielUi("pruefplan-planer", { solo: PruefplanPlaner });
registriereSpielUi("glocken-passer", { solo: GlockenPasser });
registriereSpielUi("konfidenz-faenger", { solo: KonfidenzFaenger });
import "./vorschau-q";
