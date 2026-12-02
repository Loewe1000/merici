// Oberfläche der Spiele zu Geometrie, Gleichungen und Gleichungssystemen (Angaben: ../geometrie-spiele.ts).
import { registriereSpielUi } from "@schule/kern/src/ui/spiele/registry";
import { StaebeBaukasten } from "./Staebe";
import { Schatzkarte } from "./Schatzkarte";
import { Konstruktion } from "./Konstruktion";
import { Waagenmeister } from "./Waage";
import { Piratenkarte } from "./Piratenkarte";
import { LandnahmeBrett } from "./LandnahmeBrett";
import { LandVorschau } from "./vorschau-geometrie";

registriereSpielUi("staebe-baukasten", { solo: StaebeBaukasten });
registriereSpielUi("schatzkarte", { solo: Schatzkarte });
registriereSpielUi("konstruktions-werkstatt", { solo: Konstruktion });
registriereSpielUi("waagenmeister", { solo: Waagenmeister });
registriereSpielUi("piratenkarte", { solo: Piratenkarte });
registriereSpielUi("dreiecks-landnahme", { brett: LandnahmeBrett as never, vorschau: LandVorschau });
