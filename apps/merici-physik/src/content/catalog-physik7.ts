// Katalog Physik Klasse 7, Kapitel „Energie“ (Unterrichtsreihe 7c, docs/physik/MATERIAL-ENERGIE-7.md; Aufgabenkonzept
// docs/physik/AUFGABEN-ENERGIE-7.md). Die Generatoren stehen in blocks/energie-*.ts und sind in blocks/index.ts eingetragen.
import { abschnitt4, abschnitt5 } from "./catalog-physik7-45";
import { neueBloecke11, neueBloecke12, neueBloecke15 } from "./catalog-physik7-neu";
import { abschnittHaus } from "./catalog-physik7-haus";
import { abschnittJoule, abschnittNahrung } from "./catalog-physik7-joule";
import { abschnittKreis } from "./catalog-physik7-kreis";
import { abschnittElektronen, abschnittLadung } from "./catalog-physik7-ladung";
import { abschnittLeistung, abschnittStromstaerke } from "./catalog-physik7-stromst";
import type { Book } from "./types";

export const physik7: Book = {
  id: "physik-7",
  title: "Physik 7",
  grade: 7,
  chapters: [
    {
      id: "phy7-energie",
      number: "1",
      title: "Energie",
      sections: [
        {
          id: "phy7-energie-arten",
          number: "1.1",
          title: "Energiearten",
          blocks: [
            {
              id: "energiearten-erkennen",
              title: "Energiearten erkennen",
              description: "Im Energieflussdiagramm den leeren Pfeilen die passenden Energiearten zuordnen: bei Geräten und bei Situationen aus dem Alltag (Schaukel, Lagerfeuer, Gitarre …).",
              coverage: "taught",
              levels: {
                "1": "ein Gerät oder eine Situation, ein Pfeil, wenige Energiearten zur Auswahl",
                "2": "bei Situationen mindestens zwei Pfeile, alle Energiearten zur Auswahl, Situationen mit Speicher oder zwei Geräten, bei denen man genau hinsehen muss",
                "3": "mehrere Pfeile gleichzeitig, mehrere Ausgänge am Ende (Lagerfeuer, Gasherd, Rakete), Energie an die Umgebung",
              },
              typeHint: "Energieflussdiagramm mit Pfeil-Lücken (Energiearten zuordnen)",
              digital: "gut",
            },
            {
              id: "je-desto",
              title: "Je …, desto … zu Stationen",
              description: "Zusammenhänge der Stationsarbeit (Ball rollt, Feder, Luftballonfahrzeug, Skatepark, Alurohr, Solarzelle) als Je-desto-Aussage ergänzen. Beide Richtungen („je mehr, desto mehr“ und „je weniger, desto weniger“) sind richtig, wenn die Wörter zusammenpassen.",
              coverage: "taught",
              levels: {
                "1": "Satzanfang und ein Wort nach „desto“ wählen (die beiden müssen zusammenpassen); oder zwei Bilder vergleichen (Höhe, Dehnung, Weg, Masse) und den passenden Je-desto-Satz wählen",
                "2": "Satzanfang und beide Wörter nach „desto“ wählen",
                "3": "mit Fachwörtern: welche Energieart wird zu welcher",
              },
              typeHint: "Lückensatz mit Auswahl, Station als Bild mit Bewegung",
              digital: "gut",
            },
            ...neueBloecke11,
          ],
        },
        {
          id: "phy7-energie-wandler",
          number: "1.2",
          title: "Energiewandler und Energiespeicher",
          blocks: [
            {
              id: "wandler-oder-speicher",
              title: "Wandler oder Speicher?",
              description: "Gegenstände nach Wandler, Speicher oder beides ordnen und begründen.",
              coverage: "taught",
              levels: {
                "1": "vier eindeutige Gegenstände: Wandler oder Speicher",
                "2": "sechs bis acht Gegenstände, auch Muskel, Kerzenflamme, Holzscheit, Wärmflasche",
                "3": "mit „beides“ (Akku, aufgeblasener Luftballon) und einer Begründung",
              },
              typeHint: "Zuordnen mit Begründung, Beispiele als Energieflussdiagramm",
              digital: "gut",
            },
            {
              id: "welcher-wandler",
              title: "Welcher Energiewandler passt?",
              description: "Im Energieflussdiagramm das Kästchen mit dem passenden Wandler füllen (Geräte aus dem Alltag und aus den Stationen: Föhn, Toaster, Mixer, Mikrofon, Pflanze, Turbine, Elektroauto …).",
              coverage: "taught",
              levels: {
                "1": "ein Kästchen, drei Wandler zur Auswahl",
                "2": "Kette mit zwei bis drei Kästchen, ein Kästchen gesucht; Motor und Generator sind beide dabei",
                "3": "lange Kette (drei bis fünf Kästchen), mehrere Kästchen gleichzeitig gesucht",
              },
              typeHint: "Energieflussdiagramm mit Kästchen-Lücken",
              digital: "gut",
            },
            {
              id: "geraet-nennen",
              title: "Nenne ein Gerät",
              description: "Den Namen eines Geräts oder Speichers tippen: Bei dem Gerät ist eine vorgegebene Energieart das Ziel. Eine feste Liste prüft sofort, unbekannte Geräte prüft die KI oder die Lehrkraft.",
              coverage: "taught",
              levels: {
                "1": "ein Gerät, das elektrische Energie bekommt und bei dem eine vorgegebene Energieart das Ziel ist",
                "2": "zwei verschiedene Geräte zur selben Umwandlung (zwei Felder)",
                "3": "ein Speicher für eine vorgegebene Energieart, oder ein Gerät mit anderer Aufnahme (Gas, Bewegung, Sonne) und vorgegebenem Ziel",
              },
              typeHint: "Freitext mit Schreibhilfe; ohne KI vier Karten zur Auswahl",
              digital: "gut",
            },
            {
              id: "speicher-energieart",
              title: "Was steckt im Speicher?",
              description: "Die Energieart bestimmen, die ein Speicher aufbewahrt (Batterie: chemische Energie, Feder: Spannenergie, Stausee: Höhenenergie).",
              coverage: "taught",
              levels: {
                "1": "Pfeil zwischen „wird geladen“ und „gibt ab“, drei Energiearten zur Auswahl",
                "2": "alle Energiearten zur Auswahl, viele verschiedene Speicher (Akku, Feder, Stausee, Fahrradreifen, Uhrgewicht)",
                "3": "längere Kette: gespeicherte Energieart und Energieart nach dem Abgeben",
              },
              typeHint: "Energieflussdiagramm mit Pfeil-Lücke, Auswahl",
              digital: "gut",
            },
            ...neueBloecke12,
          ],
        },
        {
          id: "phy7-energie-ketten",
          number: "1.3",
          title: "Energieflussdiagramme und Ketten",
          blocks: [
            {
              id: "pfeile-beschriften",
              title: "Pfeile beschriften",
              description: "In einem Energieflussdiagramm die Energiearten auf die Pfeile schreiben.",
              coverage: "taught",
              levels: {
                "1": "ein Wandler, beide Pfeile, wenige Energiearten zur Auswahl",
                "2": "zwei bis drei Wandler, alle Energiearten zur Auswahl",
                "3": "Speicher (wird geladen / gibt ab) oder: Energie am Anfang und am Ende vorgegeben, Wandler und Energiearten in der Mitte selbst wählen",
              },
              typeHint: "Energieflussdiagramm mit Pfeil-Lücken",
              digital: "gut",
            },
            {
              id: "kette-ordnen",
              title: "Energieübertragungskette ordnen",
              description: "Eine Energieübertragungskette aufbauen: Die Energiearten bestimmen, welches Gerät auf welches folgt.",
              coverage: "taught",
              levels: {
                "1": "drei Karten „Gerät: nimmt auf → gibt ab“ ordnen, danach den Grund wählen",
                "2": "aus einem Gerätepool mit Ablenkern die passenden Geräte antippen, danach Energiearten und Geräte abwechselnd zur Kette legen",
                "3": "Karten mit Speicher (zwei Karten) und lange Ketten ordnen, danach die Frage zum Speicher",
              },
              typeHint: "Sortieren (Karten mit Energiearten), Mehrfachauswahl aus einem Gerätepool",
              digital: "gut",
            },
            {
              id: "kette-bauen",
              title: "Baue eine Energiekette",
              description: "Vom Anfang (eine Energieart) zum Ziel (eine Energieart) eine Kette aus Geräte-Karten bauen. Jedes Gerät nimmt auf, was davor ankommt. Es können mehrere Ketten richtig sein.",
              coverage: "taught",
              levels: {
                "1": "ein freier Platz, drei Karten (zwei passen nur auf einer Seite), die Pfeile beschriften sich selbst",
                "2": "zwei freie Plätze, fünf Karten (Motor und Generator, ein Speicher als Ablenker), die Pfeile selbst beschriften",
                "3": "Speicher auf einem Doppelplatz in der Mitte, oder: höchstens zwei Wandler, ein Platz darf leer bleiben (ein Speicher zählt als ein Wandler)",
              },
              typeHint: "Karten auf Plätze legen (antippen oder ziehen), Pfeile mit Energiearten beschriften",
              digital: "gut",
            },
            {
              id: "kette-fehlersuche",
              title: "Fehler in der Kette finden",
              description: "Fehler in einem Energieflussdiagramm antippen und berichtigen.",
              coverage: "taught",
              levels: {
                "1": "ein Fehler in einer kurzen Kette (falsche Energieart, Motor und Generator vertauscht, Umgebungspfeil falsch oder fehlt)",
                "2": "ein bis zwei Fehler, auch zu viele oder fehlende Pfeile an die Umgebung",
                "3": "mehrere Fehler in langen Ketten mit Speicher",
              },
              typeHint: "Energieflussdiagramm: Fehler antippen, dann berichtigen",
              digital: "gut",
            },
          ],
        },
        { id: "phy7-energie-umgebung", number: "1.4", title: "Energie an die Umgebung", blocks: abschnitt4.blocks },
        { id: "phy7-energie-konten", number: "1.5", title: "Energiekonten und Energieerhaltung", blocks: [...abschnitt5.blocks, ...neueBloecke15] },
        abschnittJoule,
        abschnittNahrung,
        abschnittHaus,
      ],
    },
    {
      // Kapitelnummer wie im Plan (Buchreihenfolge); Kapitel 2 und 3 (Bewegung, Masse und Kraft) sind Jg 8 und folgen später
      id: "phy7-elektrik",
      number: "4",
      title: "Elektrik 1a: Ladung, Strom, Stromstärke",
      sections: [abschnittLadung, abschnittElektronen, abschnittKreis, abschnittStromstaerke, abschnittLeistung],
    },
  ],
};
