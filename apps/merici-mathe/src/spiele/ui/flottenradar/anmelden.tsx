// Meldet das 3D-Brett „Flottenradar“ für Schiffe versenken an. Der gemeinsame Spielbereich meldet beim Laden das flache
// Brett an, darum wird er hier zuerst geladen und das 3D-Brett danach angemeldet (überschreibt das alte).
import "@schule/kern/src/ui/spiele/SpielBereich";
import { registriereSpielUi } from "@schule/kern/src/ui/spiele/registry";
import { FlottenradarBrett } from "./Brett";
import { FlottenradarVorschau } from "./Vorschau";

registriereSpielUi("schiffe-koordinaten", { brett: FlottenradarBrett as never, vorschau: FlottenradarVorschau, welt: "meer" });
