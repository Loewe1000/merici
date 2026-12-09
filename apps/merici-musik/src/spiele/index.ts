// Lernspiele von Merici Musik (Abschnitt „Knobeln und Spielen“ am Ende eines Kapitels).
// Hier stehen nur Regeln und Angaben (ohne React), damit Browser und Server dieselbe Liste kennen. Die Oberfläche meldet
// src/spiele/ui/index.ts an. Ein Spiel = eine Übung im Katalog (Block-ID „spiel-…“) im Abschnitt „Knobeln und Spielen“.
//
// Ein neues Einzelspiel anmelden (drei Schritte):
//   1. Regeln: src/spiele/<name>.ts (rein, mit <name>.test.ts) und dort eine SpielAnmeldung exportieren:
//        { block: "spiel-<name>", solo: { id, titel, kurz, stufen: {1, 2, 3}, ziel, anleitung? } }
//      Die Block-ID muss im ganzen Katalog eindeutig sein; die Spiel-ID ist der Schlüssel in game_results.
//   2. Hier in MUSIK_SPIELE aufnehmen (Import und Eintrag in die Liste).
//   3. Kapitel: die Block-ID in src/content/musik/spielkatalog.ts unter SPIEL_ABSCHNITTE beim Kapitel eintragen
//      (kapitel: "jg5-2", bloecke: ["spiel-<name>"]). Der Abschnitt „Knobeln und Spielen“ (Id „<kapitel>-knobeln“) entsteht
//      von selbst und erbt den Entwurf-Stand des Kapitels (ENTWURF_KAPITEL in src/content/catalog.ts).
// Die Oberfläche (Komponente mit SoloProps) meldet src/spiele/ui/index.ts mit registriereSpielUi(spielId, { solo, vorschau? }) an.
import { registriereSpiele, type SpielAnmeldung } from "@schule/kern/src/spiele";
import { akkordSchleuseAnmeldung } from "./akkord-schleuse";
import { TONLEITER_TREPPE } from "./tonleiter-treppe";
import { KONZERT_REGIE } from "./konzert-regie";
import { NOTENFANG } from "./notenfang";
import { ANMELDUNG as INTERVALL_SPRUNGTURM } from "./intervall-sprungturm";
import { TAKTBAHNHOF, TAKTBAHNHOF_6 } from "./taktbahnhof";

/** Alle Einzelspiele der Musik-App */
export const MUSIK_SPIELE: SpielAnmeldung[] = [KONZERT_REGIE, TONLEITER_TREPPE, INTERVALL_SPRUNGTURM, NOTENFANG, akkordSchleuseAnmeldung, TAKTBAHNHOF, TAKTBAHNHOF_6];

registriereSpiele(MUSIK_SPIELE);
