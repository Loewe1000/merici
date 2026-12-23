// Oberfläche der Klasse-5-Spiele dieser Reihe (Angaben: ../klasse5-spiele.ts).
import { registriereSpielUi } from "@schule/kern/src/ui/spiele/registry";
import { Rechenpfad } from "./Rechenpfad";
import { Eckenjaeger } from "./Eckenjaeger";
import { Zaunbauer } from "./Zaunbauer";
import { BauplanBaumeister } from "./Bauplan";
import { WuerfelstadtVorschau } from "./wuerfelstadt/Vorschau";
import { Inselbauer, InselbauerVorschau } from "./Inselbauer";

registriereSpielUi("rechenpfad", { solo: Rechenpfad });
registriereSpielUi("eckenjaeger", { solo: Eckenjaeger });
registriereSpielUi("zaunbauer", { solo: Zaunbauer });
registriereSpielUi("domino-flaeche", { solo: Inselbauer, vorschau: InselbauerVorschau, welt: "meer" });
registriereSpielUi("bauplan-baumeister", { solo: BauplanBaumeister, vorschau: WuerfelstadtVorschau, welt: "werkstatt" });
