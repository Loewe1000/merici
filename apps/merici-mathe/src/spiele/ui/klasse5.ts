// Oberfläche der Klasse-5-Spiele dieser Reihe (Angaben: ../klasse5-spiele.ts).
import { registriereSpielUi } from "@schule/kern/src/ui/spiele/registry";
import { Rechenpfad } from "./Rechenpfad";
import { Eckenjaeger } from "./Eckenjaeger";
import { Zaunbauer } from "./Zaunbauer";
import { BauplanBaumeister } from "./Bauplan";
import { dominoSolo } from "./Domino";
import { FLAECHEN_DOMINO } from "../flaechenDomino";

registriereSpielUi("rechenpfad", { solo: Rechenpfad });
registriereSpielUi("eckenjaeger", { solo: Eckenjaeger });
registriereSpielUi("zaunbauer", { solo: Zaunbauer });
registriereSpielUi(FLAECHEN_DOMINO.id, { solo: dominoSolo(FLAECHEN_DOMINO) });
registriereSpielUi("bauplan-baumeister", { solo: BauplanBaumeister });
