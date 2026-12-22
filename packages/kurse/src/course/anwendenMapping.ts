/**
 * Zuordnung der Anwenden-Aufgaben zu Gartenkapiteln: `anwendenNach` ist das früheste Gartenkapitel
 * (1 bis 11), nach dem die Aufgabe lösbar ist. Die Aufgabe ist frei, sobald alle Pflichtaufgaben
 * dieses Gartenkapitels gelöst sind (`src/lib/access.ts`), und zeigt die Blöcke des Gartens bis
 * zu diesem Kapitel (`accumulateToolboxes`).
 *
 * Ausdrücklich als Daten gespeichert, nicht zur Laufzeit berechnet. `tests/anwenden-mapping.test.ts`
 * rechnet nach (Regeln: `anwendenRegeln.ts`) und schlägt fehl, wenn eine Aufgabe ein späteres Kapitel
 * braucht als hier steht. Später als berechnet ist erlaubt und mit „bewusst später“ markiert.
 *
 * Neue Anwenden-Aufgabe: hier eintragen, `npm test` zeigt das früheste mögliche Kapitel.
 */
export const ANWENDEN_NACH: Readonly<Record<string, number>> = {
  // rakete
  "rakete-erster-flug": 1, // welt-rakete, core
  "rakete-lenken": 1, // welt-rakete, core
  "rakete-kurs-planen": 2, // bewusst später (berechnet 1) // welt-rakete, core
  "rakete-fehler-im-kurs": 2, // bewusst später (berechnet 1) // welt-rakete, core
  "rakete-lange-gerade": 3, // welt-rakete, core
  "rakete-sternenzickzack": 3, // welt-rakete, core
  "rakete-sternenwelle": 4, // welt-rakete, core
  "rakete-treppe": 3, // welt-rakete, transfer
  "rakete-schleifenfehler": 3, // welt-rakete, transfer
  "rakete-doppelmuster": 3, // welt-rakete, challenge
  "rakete-sensor-voraus": 5, // welt-rakete-ausweichen, core
  "rakete-ausweichen": 5, // welt-rakete-ausweichen, core
  "rakete-solange-fliegen": 6, // welt-rakete-ausweichen, core
  "rakete-links-oder-rechts": 7, // welt-rakete-ausweichen, core
  "rakete-enge-schlucht": 7, // welt-rakete-ausweichen, core
  "rakete-zurueck-zur-station": 7, // welt-rakete-ausweichen, core
  "rakete-spur-merken": 7, // welt-rakete-ausweichen, core
  "rakete-lenkungen-zaehlen": 7, // welt-rakete-ausweichen, core
  "rakete-ausweichen-fehlersuche": 5, // welt-rakete-ausweichen, transfer
  "rakete-funkpeilung": 7, // welt-rakete-ausweichen, challenge
  "rakete-sternenpfad": 1, // welt-rakete, core
  "rakete-slalom-plan": 2, // welt-rakete, core
  "rakete-sternen-umweg": 2, // welt-rakete, core
  "rakete-fehler-lenkrichtung": 2, // welt-rakete, core
  "rakete-fehler-fehlender-befehl": 2, // welt-rakete, core
  "rakete-pendelflug": 3, // welt-rakete, core
  "rakete-sternenleiter": 4, // welt-rakete, core
  "rakete-treppenhaus": 4, // welt-rakete, core
  "rakete-schlucht-wiederholt": 5, // welt-rakete-ausweichen, core
  "rakete-geradeaus-solange": 6, // welt-rakete-ausweichen, core
  "rakete-schraege-wand": 6, // welt-rakete-ausweichen, core
  "rakete-wachsende-stufen": 8, // welt-rakete-ausweichen, core
  "rakete-jede-dritte-reihe": 8, // welt-rakete-ausweichen, core
  "rakete-bogen": 8, // welt-rakete-ausweichen, core
  "rakete-umfliegen-funktion": 9, // welt-rakete-ausweichen, core
  "rakete-spurwechsel-funktion": 9, // welt-rakete-ausweichen, core
  "rakete-spurabstand-ergebnis": 9, // welt-rakete-ausweichen, core
  "rakete-reihen-funk": 10, // welt-rakete-ausweichen, core
  "rakete-zielspur-funk": 10, // welt-rakete-ausweichen, core
  "rakete-kursplan-text": 10, // welt-rakete-ausweichen, core
  "rakete-spurplan-liste": 11, // welt-rakete-ausweichen, core
  "rakete-asteroidenkarte-liste": 11, // welt-rakete-ausweichen, core
  "rakete-lenkbilanz-liste": 11, // welt-rakete-ausweichen, core
  // turtle
  "turtle-quadrat": 1, // welt-turtle, core
  "turtle-dreieck": 1, // welt-turtle, core
  "turtle-rechteck": 3, // welt-turtle, core
  "turtle-treppe": 3, // welt-turtle, core
  "turtle-sechseck": 3, // welt-turtle, core
  "turtle-fuenfeck-fehler": 3, // welt-turtle, core
  "turtle-stern": 3, // welt-turtle, core
  "turtle-haus": 2, // bewusst später (berechnet 1) // welt-turtle, transfer
  "turtle-achtstern": 3, // welt-turtle, transfer
  "turtle-siebenstern": 7, // welt-turtle, challenge
  "turtle-strichlinie": 3, // welt-turtle-funktionen, core
  "turtle-eigener-befehl": 9, // welt-turtle-funktionen, core
  "turtle-quadrat-parameter": 9, // welt-turtle-funktionen, core
  "turtle-vielecke": 9, // welt-turtle-funktionen, core
  "turtle-vieleck-fehler": 9, // welt-turtle-funktionen, core
  "turtle-haus-bausteine": 9, // welt-turtle-funktionen, core
  "turtle-sternenreihe": 9, // welt-turtle-funktionen, core
  "turtle-strichquadrat": 9, // welt-turtle-funktionen, transfer
  "turtle-skyline": 9, // welt-turtle-funktionen, transfer
  "turtle-rosette-befehle": 9, // welt-turtle-funktionen, challenge
  "turtle-spirale": 7, // welt-turtle-muster, core
  "turtle-treppe-wachsend": 8, // welt-turtle-muster, core
  "turtle-blume": 4, // welt-turtle-muster, core
  "turtle-wachsende-quadrate": 8, // welt-turtle-muster, core
  "turtle-stift-wechsel": 5, // welt-turtle-muster, core
  "turtle-strahlenkranz": 8, // welt-turtle-muster, core
  "turtle-dreiecksspirale-fehler": 7, // welt-turtle-muster, core
  "turtle-spirale-solange": 7, // welt-turtle-muster, core
  "turtle-farbrosette": 8, // welt-turtle-muster, transfer
  "turtle-kreis": 7, // welt-turtle-muster, transfer
  "turtle-wirbel": 8, // welt-turtle-muster, challenge
  "turtle-tor": 1, // welt-turtle, core
  "turtle-saegezahn": 2, // welt-turtle, core
  "turtle-fahne": 2, // welt-turtle, core
  "turtle-raute": 2, // welt-turtle, core
  "turtle-fehler-treppe": 2, // welt-turtle, core
  "turtle-fehler-parallelogramm": 2, // welt-turtle, core
  "turtle-fehler-sechseck": 2, // welt-turtle, core
  "turtle-dreiecksrad": 4, // welt-turtle, core
  "turtle-windrad": 4, // welt-turtle, core
  "turtle-zwei-pfosten": 5, // welt-turtle-muster, core
  "turtle-sechseck-luecken": 5, // welt-turtle-muster, core
  "turtle-quadrat-wunsch": 10, // welt-turtle-muster, core
  "turtle-rechteck-eingaben": 10, // welt-turtle-muster, core
  "turtle-vieleck-wunsch": 10, // welt-turtle-muster, core
  "turtle-streckenzug-liste": 11,
  "turtle-strahl": 6, // welt-turtle-muster, core
  "turtle-treppe-zaun": 6, // welt-turtle-muster, core
  "turtle-schleife-ohne-schritt": 6, // welt-turtle-muster, core
  "turtle-winkelliste": 11, // welt-turtle-muster, core
  "turtle-treppe-liste": 11, // welt-turtle-muster, core
  // pixel
  "pixel-erster-strich": 1, // welt-pixel, core
  "pixel-ampel": 1, // welt-pixel, core
  "pixel-ecke": 1, // welt-pixel, core
  "pixel-buchstabe-t": 2, // bewusst später (berechnet 1) // welt-pixel, core
  "pixel-pluszeichen": 2, // bewusst später (berechnet 1) // welt-pixel, core
  "pixel-stufenweg": 2, // bewusst später (berechnet 1) // welt-pixel, core
  "pixel-fehler-luecke": 2, // bewusst später (berechnet 1) // welt-pixel, core
  "pixel-fehler-schlange": 2, // bewusst später (berechnet 1) // welt-pixel, core
  "pixel-fehler-fahne": 2, // bewusst später (berechnet 1) // welt-pixel, core
  "pixel-lange-linie": 3, // welt-pixel, core
  "pixel-bilderrahmen": 3, // welt-pixel, core
  "pixel-zeile": 7, // welt-pixel, core
  "pixel-winkel": 7, // welt-pixel, core
  "pixel-zaun": 4, // welt-pixel, core
  "pixel-rahmen-leinwand": 3, // welt-pixel, core
  "pixel-flaeche": 4, // welt-pixel, core
  "pixel-streifen-zeilen": 4, // welt-pixel, core
  "pixel-plus-funktion": 9, // welt-pixel, core
  "pixel-balken-funktion": 9, // welt-pixel, core
  "pixel-rechtecke": 9, // welt-pixel, core
  "pixel-rahmen-im-rahmen": 9, // welt-pixel, transfer
  "pixel-quadrate-reihe": 9, // welt-pixel, transfer
  "pixel-treppe": 7, // welt-pixel, challenge
  "pixel-markierte-felder": 5, // welt-pixel-bedingt, core
  "pixel-flecken-loeschen": 5, // welt-pixel-bedingt, core
  "pixel-rot-oder-blau": 5, // welt-pixel-bedingt, core
  "pixel-markierter-streifen": 6, // welt-pixel-bedingt, core
  "pixel-regentropfen": 6, // welt-pixel-bedingt, core
  "pixel-markierter-weg": 6, // welt-pixel-bedingt, core
  "pixel-diagonale": 7, // welt-pixel-bedingt, core
  "pixel-senkrechte-streifen": 7, // welt-pixel-bedingt, core
  "pixel-schachbrett": 7, // welt-pixel-bedingt, core
  "pixel-rand-bedingung": 7, // welt-pixel-bedingt, core
  "pixel-malen-nach-zahlen": 7, // welt-pixel-bedingt, core
  "pixel-zwei-farben": 7, // welt-pixel-bedingt, core
  "pixel-waagerechte-streifen": 7, // welt-pixel-bedingt, transfer
  "pixel-quadrate": 9, // welt-pixel-bedingt, transfer
  "pixel-zielscheibe": 7, // welt-pixel-bedingt, challenge
  "pixel-eine-saeule": 10, // welt-pixel-daten, core
  "pixel-zwei-saeulen": 10, // welt-pixel-daten, core
  "pixel-linie-nach-auftrag": 10, // welt-pixel-daten, core
  "pixel-wortbalken": 10, // welt-pixel-daten, core
  "pixel-zwei-saeulen-liste": 11, // welt-pixel-daten, core
  "pixel-saeulendiagramm": 7, // welt-pixel-daten, core
  "pixel-wachsende-saeulen": 8, // welt-pixel-daten, core
  "pixel-wachsende-abstaende": 8, // welt-pixel-daten, core
  "pixel-liste-als-diagramm": 11, // welt-pixel-daten, core
  "pixel-balkendiagramm": 11, // welt-pixel-daten, core
  "pixel-skalieren": 11, // welt-pixel-daten, core
  "pixel-maximum-markieren": 11, // welt-pixel-daten, core
  "pixel-aufsummieren": 11, // welt-pixel-daten, transfer
  "pixel-haeufigkeit": 11, // welt-pixel-daten, transfer
  "pixel-sortiert": 11, // welt-pixel-daten, challenge
  "pixel-bits-malen": 11, // welt-pixel-codierung, core
  "pixel-bild-aus-bits": 11, // welt-pixel-codierung, core
  "pixel-zeile-lesen": 8, // welt-pixel-codierung, core
  "pixel-bild-codieren": 7, // welt-pixel-codierung, core
  "pixel-binaerzahl-zeile": 8, // welt-pixel-codierung, core
  "pixel-zahlen-zu-bild": 11, // welt-pixel-codierung, core
  "pixel-lauflaenge-lesen": 11, // welt-pixel-codierung, core
  "pixel-farbcodes": 8, // welt-pixel-codierung, transfer
  "pixel-lauflaenge-erzeugen": 8, // welt-pixel-codierung, transfer
  "pixel-kompression": 8, // welt-pixel-codierung, challenge
  // musik
  "musik-erste-toene": 1, // welt-musik, core
  "musik-lange-toene": 1, // welt-musik, core
  "musik-kuckuck": 1, // welt-musik, core
  "musik-treppe": 2, // welt-musik, core
  "musik-haenschen-klein": 2, // welt-musik, core
  "musik-floete-uebernimmt": 2, // welt-musik, core
  "musik-fehler-falscher-ton": 2, // welt-musik, core
  "musik-fehler-pause": 2, // welt-musik, core
  "musik-fehler-vertauscht": 2, // welt-musik, core
  "musik-trommelwirbel": 3, // welt-musik, core
  "musik-refrain-zweimal": 3, // welt-musik, core
  "musik-dreiklang": 3, // welt-musik, core
  "musik-bruder-jakob-eins": 3, // welt-musik, core
  "musik-rhythmus-strophe": 4, // welt-musik, core
  "musik-schaukel": 4, // welt-musik, core
  "musik-trommel-takte": 4, // welt-musik, core
  "musik-eins-gross": 5, // welt-musik-takt, core
  "musik-marsch": 5, // welt-musik-takt, core
  "musik-walzer": 5, // welt-musik-takt, core
  "musik-notenkarte": 6, // welt-musik-takt, core
  "musik-bis-zum-taktstrich": 6, // welt-musik-takt, core
  "musik-karte-und-schlussschlag": 6, // welt-musik-takt, core
  "musik-crescendo": 7, // welt-musik-takt, core
  "musik-schlag-drei-still": 7, // welt-musik-takt, core
  "musik-tonleiter-hinunter": 7, // welt-musik-takt, core
  "musik-jeder-dritte": 7, // welt-musik-takt, core
  "musik-tonleiter": 8, // welt-musik-bausteine, core
  "musik-arpeggio": 8, // welt-musik-bausteine, core
  "musik-terzenleiter": 8, // welt-musik-bausteine, core
  "musik-begleitung": 9, // welt-musik-bausteine, core
  "musik-motiv-transponieren": 9, // welt-musik-bausteine, core
  "musik-quinte-ergebnis": 9, // welt-musik-bausteine, core
  "musik-karte-lesen": 10, // welt-musik-bausteine, core
  "musik-karte-bis-stopp": 10, // welt-musik-bausteine, core
  "musik-karte-verschieben": 10, // welt-musik-bausteine, core
  "musik-melodie-liste": 11, // welt-musik-bausteine, core
  "musik-krebs": 11, // welt-musik-bausteine, core
  "musik-hoechster-ton": 11, // welt-musik-bausteine, core
};
