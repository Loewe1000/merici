// Katalog Physik Jahrgang 11, Kapitel 4 „Akustik“ (Wahlmodul, ohne Wellenlehre). Eingehängt in catalog-physik11.ts.
// Die Generatoren stehen in blocks/phy11-akustik-*.ts: a = Abschnitte 4.1 und 4.2, b = 4.3 und 4.5, c = 4.4 (Nummern wie in der App).
import type { BlockInfo, Chapter, Level } from "./types";

const b = (id: string, title: string, description: string, stufen: [string, string, string], typeHint: string, digital = "gut"): BlockInfo => ({
  id, title, description, coverage: "taught", levels: { 1: stufen[0], 2: stufen[1], 3: stufen[2] } satisfies Record<Level, string>, typeHint, digital,
});

export const phy11Akustik: Chapter = {
  id: "phy11-akustik", number: "4", title: "Akustik", entwurf: true,
  sections: [
    {
      id: "phy11-akustik-1", number: "4.1", title: "Die Entstehung von Schall",
      blocks: [
        b("akus-schallquelle", "Schallquellen und Schwingung", "Schwingende Körper als Schallquellen erkennen und das Mitschwingen erklären.",
          ["Schallquelle erkennen", "Schwingende Teile benennen (Saite, Luftsäule, Membran)", "Mitschwingen und Resonanzkörper begründen"],
          "Zuordnen, Auswahl, Begründung wählen"),
        b("akus-schwingungsgroessen", "Amplitude, Periodendauer, Frequenz", "Die Begriffe am Schwingungsbild zuordnen.",
          ["Begriffe am Bild zuordnen", "Ein Schwingungsbild mit T und A beschriften", "Zwei Bilder vergleichen (größere Amplitude, kürzere Periodendauer)"],
          "Zuordnen, Schwingungsbild deuten"),
        b("akus-frequenz-rechnen", "Frequenz und Periodendauer rechnen", "Mit f = 1/T rechnen und Hz und kHz verwenden.",
          ["Frequenz aus der Periodendauer, glatte Zahlen", "ms in s und kHz in Hz umrechnen", "Frequenz aus der Anzahl der Schwingungen in einer Zeit"],
          "Größe mit Einheit, Einheit umrechnen, Zahl"),
      ],
    },
    {
      id: "phy11-akustik-2", number: "4.2", title: "Schwingungen unter der Lupe",
      blocks: [
        b("akus-oszillogramm-lesen", "Schwingungsbild ablesen", "Periodendauer, Amplitude und Frequenz aus einem Schwingungsbild bestimmen.",
          ["Eine Periode ablesen", "Periodendauer aus mehreren Perioden, Frequenz berechnen", "Zeitablenkung in ms pro cm umrechnen, Nulllinie beachten"],
          "Schwingungsbild deuten, Skala ablesen, Zahl"),
        b("akus-tonhoehe-lautstaerke", "Tonhöhe und Lautstärke am Schwingungsbild", "Die Frequenz mit der Tonhöhe und die Amplitude mit der Lautstärke verbinden.",
          ["Welches Bild zeigt den höchsten oder tiefsten Ton?", "Welcher Ton ist lauter und höher?", "Änderung zwischen zwei Bildern beschreiben und umgekehrt zeichnen"],
          "Schwingungsbild deuten, Auswahl, Je-desto"),
        b("akus-frequenz-bestimmen", "Frequenz eines Signals bestimmen", "Die Frequenz aus einem Schwingungsbild oder aus Messdaten bestimmen.",
          ["Frequenz aus der Periodendauer", "Frequenz aus Messdaten (Zeitpunkte der Hochpunkte)", "Frequenzen zweier Töne vergleichen und zeichnen"],
          "Schwingungsbild deuten, Messwerte, Zahl, Zeichnen"),
      ],
    },
    {
      id: "phy11-akustik-3", number: "4.3", title: "Schall unterwegs",
      blocks: [
        b("akus-ausbreitung", "Schallausbreitung", "Schall braucht ein Medium: Luft, Wasser, feste Körper und Vakuum vergleichen.",
          ["Aussagen als richtig oder falsch einordnen", "Medien nach der Schallgeschwindigkeit ordnen", "Mit dem Teilchenmodell begründen (Verdichtung und Verdünnung)"],
          "Auswahl, Sortieren, Modell deuten"),
        b("akus-schallgeschwindigkeit-rechnen", "Schallgeschwindigkeit berechnen", "Mit v = s/t Entfernungen, Zeiten und die Schallgeschwindigkeit berechnen.",
          ["Entfernung eines Blitzes aus der Zeit", "Echo mit doppeltem Weg", "Einfluss der Temperatur, Vergleich von Luft und Wasser"],
          "Rechenschema, Formel umstellen, Zahl"),
        b("akus-schallgeschwindigkeit-verfahren", "Die Schallgeschwindigkeit messen", "Verfahren zur Messung in Luft und in einem anderen Medium planen und auswerten.",
          ["Messgrößen zuordnen", "Aufbau mit zwei Mikrofonen und Zeitmessung planen", "Schallgeschwindigkeit aus einer Messreihe (s-t-Diagramm) bestimmen"],
          "Versuch planen, Messwerte auswerten, Regression"),
      ],
    },
    {
      id: "phy11-akustik-4", number: "4.4", title: "Arten von Schall",
      blocks: [
        b("akus-ton-klang-geraeusch", "Ton, Klang, Geräusch unterscheiden", "Die Schallarten am Schwingungsbild unterscheiden.",
          ["Sinuston, Klang, Geräusch und Knall zuordnen", "Instrumente zuordnen", "Kriterien nennen (regelmäßige Wiederholung, Anzahl der Teiltöne)"],
          "Schwingungsbild deuten, Zuordnen"),
        b("akus-spektrum", "Frequenzspektrum lesen", "Grundton und Obertöne in einem Spektrum ablesen.",
          ["Grundton benennen", "Obertöne ablesen", "Spektren zweier Instrumente vergleichen"],
          "Spektrum lesen"),
        b("akus-obertoene", "Obertöne berechnen", "Den Zusammenhang zwischen Grundfrequenz und den Frequenzen der Obertöne bestätigen und anwenden.",
          ["2. Oberton berechnen und mögliche Teiltöne erkennen", "Die Nummer eines Obertons aus seiner Frequenz erkennen", "Messreihe auswerten und fehlende Teiltöne finden"],
          "Formel, Spektrum lesen, Tabelle"),
        b("akus-klangfarbe", "Klangfarbe erklären", "Erklären, warum verschiedene Instrumente bei gleicher Note verschieden klingen.",
          ["Begriffe zuordnen", "Tonhöhe und Klangfarbe zweier Töne vergleichen", "Schwingungsbilder und Spektren gleich hoher Töne zuordnen"],
          "Zuordnen, Spektrum lesen, Begründung wählen"),
        b("akus-intervalle", "Intervalle und Frequenzverhältnisse", "Reine Intervalle über ihre Frequenzverhältnisse berechnen und erkennen.",
          ["Oktave berechnen (2:1)", "Quinte (3:2) und Quarte (4:3)", "Vom Ton zurück zum Grundton rechnen, Dur-Dreiklang erkennen"],
          "Zahl, Zuordnen, Tabelle"),
        b("akus-tonleiter", "Tonfrequenzen berechnen", "Aus dem Kammerton a′ = 440 Hz weitere Tonfrequenzen berechnen.",
          ["Eine falsche Oktave finden und berichtigen", "Quinte berechnen und einen gemessenen Ton prüfen", "Frequenzfolge einer Dur-Tonleiter"],
          "Tabelle, Zahl"),
      ],
    },
    {
      id: "phy11-akustik-5", number: "4.5", title: "Die Lautstärke",
      blocks: [
        b("akus-pegel-begriff", "Schalldruckpegel und Lautstärke", "Schalldruckpegel in dB ablesen und einordnen.",
          ["Alltagsgeräuschen Pegel zuordnen", "Eine Skala ablesen", "Hörschwelle (0 dB) und Schmerzgrenze (etwa 120 dB) deuten"],
          "Skala ablesen, Zuordnen, Sortieren"),
        b("akus-pegel-rechnen", "Pegeländerungen rechnen", "Ändern sich Schallleistung oder Schalldruck, den neuen Pegel bestimmen.",
          ["Zehnfache Schallleistung: +10 dB", "Schallleistung und Schalldruck unterscheiden (+3 dB, +6 dB)", "Doppelte Entfernung (−6 dB) und Gesamtpegel mehrerer Quellen"],
          "Zahl, Auswahl, Formel"),
        b("akus-laerm", "Lärm und Gehörgefährdung", "Pegel und Dauer beurteilen und Maßnahmen zum Gehörschutz bewerten.",
          ["Den Grenzwert von 85 dB kennen", "Messwerte in einem Raum einordnen (Lärmkarte)", "Maßnahmen bewerten (Abstand, Dämmung, Gehörschutz)"],
          "Tabelle, Diagramm lesen, Begründung wählen", "eingeschränkt (Messung mit eigenem Gerät analog, Auswertung digital)"),
      ],
    },
  ],
};
