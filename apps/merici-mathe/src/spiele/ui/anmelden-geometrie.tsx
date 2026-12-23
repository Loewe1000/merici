// Oberfläche der Spiele zu Geometrie, Gleichungen und Gleichungssystemen (Angaben: ../geometrie-spiele.ts).
import { registriereSpielUi } from "@schule/kern/src/ui/spiele/registry";
import { StaebeBaukasten } from "./Staebe";
import { Schatzkarte } from "./Schatzkarte";
import { Konstruktion } from "./Konstruktion";
import { Waagenmeister } from "./Waage";
import { Piratenkarte } from "./Piratenkarte";
import { LandnahmeBrett } from "./LandnahmeBrett";
import { LandVorschau } from "./vorschau-geometrie";
import { KonstruktionVorschau, PiratenVorschau, SchatzVorschau, StaebeVorschau, WaageVorschau } from "./vorschau-werkstatt";

registriereSpielUi("staebe-baukasten", { solo: StaebeBaukasten, vorschau: StaebeVorschau });
registriereSpielUi("schatzkarte", { solo: Schatzkarte, vorschau: SchatzVorschau });
registriereSpielUi("konstruktions-werkstatt", { solo: Konstruktion, vorschau: KonstruktionVorschau });
registriereSpielUi("waagenmeister", { solo: Waagenmeister, vorschau: WaageVorschau });
registriereSpielUi("piratenkarte", { solo: Piratenkarte, vorschau: PiratenVorschau });
registriereSpielUi("dreiecks-landnahme", { brett: LandnahmeBrett as never, vorschau: LandVorschau });
