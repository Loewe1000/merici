// Katalog Physik Klasse 5 (Doppeljahrgang 5/6, Grundlage Kerncurriculum 5/6).
// Nur Übungen mit Generator stehen hier; die übrigen Blöcke des Plans folgen. Generatoren: blocks/phy5-*.ts.
import type { Book } from "./types";
import { b, s } from "./catalog-physik5-kit";
import { kapitelStrom } from "./catalog-physik5-strom";
import { kapitelOptik } from "./catalog-physik5-optik";

export const physik5: Book = {
  id: "physik-5",
  title: "Physik 5",
  grade: 5,
  chapters: [
    {
      id: "phy5-magnete",
      number: "1",
      title: "Dauermagnete",
      sections: [
        s("phy5-magnete-alltag", "1.1", "Magnete im Alltag", [
          b("magnet-stoffe", "Was zieht ein Magnet an?", "Gegenstände in die Körbe „wird angezogen“ und „wird nicht angezogen“ sortieren und auf den Stoff schließen.",
            ["Alltagsgegenstände sortieren", "auch Metalle, die nicht angezogen werden (Aluminium, Kupfer, Messing)", "Stolperstellen sortieren und die passende Regel wählen"], "Sortierkörbe"),
          b("magnet-wirkung", "Wirkt der Magnet durch Dinge und über Abstand?", "Erst vermuten, dann beobachten: Wirkt ein Magnet durch Papier, Glas, Wasser oder Eisenblech? Danach: Was ändert sich, wenn der Abstand größer wird?",
            ["Papier, Glas, Holz, Kunststoff", "auch Eisenblech (schirmt ab) und Alufolie", "Messreihe zum Abstand lesen und einen fairen Versuch erkennen"], "Erst vermuten, dann beobachten"),
          b("magnet-sicherheit", "Sicher mit Magneten", "Situationen in „unbedenklich“ und „gefährlich“ sortieren und die richtige Verhaltensregel wählen.",
            ["Situationen sortieren", "dazu die richtige Verhaltensregel wählen", "dazu im Klassenchat entscheiden, wer recht hat"], "Sortierkörbe, Klassenchat"),
          b("magnet-protokoll", "Ein Versuchsprotokoll führen", "Aufbau, Beobachtung und Ergebnis eines Versuchs in die richtigen Rubriken bringen und Beobachtung und Schluss trennen.",
            ["Sätze den Rubriken Aufbau, Beobachtung und Ergebnis zuordnen", "Beobachtung vom Ergebnis trennen", "ein fehlerhaftes Protokoll verbessern (die Beobachtung enthält schon eine Erklärung)"], "Sortierkörbe, Auswahl"),
        ]),
        s("phy5-magnete-pole", "1.2", "Magnetpole und Magnetfeld", [
          b("magnet-pole-benennen", "Nordpol und Südpol beschriften", "Pole von Magneten mit N und S beschriften, auch aus der Beobachtung, ob sich Magnete anziehen oder abstoßen.",
            ["je Magnet ist ein Pol bekannt", "zweiter Magnet ohne Farben, die Wirkung ist zu sehen", "drei Magnete, nur ein Pol bekannt"], "Magnete: Pole beschriften"),
          b("magnet-anziehen-abstossen", "Anziehen oder abstoßen?", "Vorhersagen, ob sich Magnete anziehen oder abstoßen, und Magnete so drehen, dass sich alle anziehen bzw. abstoßen.",
            ["je Paar die Wirkung wählen und die Regel anwenden", "Magnete umdrehen, einer ist festgeklebt", "umdrehen und vorhersagen, was ein weiteres Umdrehen bewirkt"], "Magnete: drehen und Wirkung wählen"),
          b("magnet-pole-nicht-trennbar", "Ein Magnet zerbricht", "Beim Zerbrechen entstehen neue Magnete mit je zwei Polen: Pole an den Bruchkanten beschriften.",
            ["zwei Bruchstücke", "drei oder vier Bruchstücke, Wirkung an den Bruchkanten", "nur ein Pol bekannt, dazu: Gibt es einen einzelnen Nordpol?"], "Magnete: Bruchstücke beschriften"),
          b("magnet-feldlinien", "Das Magnetfeld mit Feldlinien und Kompassnadeln erkunden", "Feldlinienbilder zuordnen, Pfeile setzen und Kompassnadeln um einen Magneten drehen: Außen laufen die Linien vom Nordpol zum Südpol, an den Polen liegen sie am dichtesten.",
            ["Feldlinienbild eines Stabmagneten wählen, dann Nadeln drehen", "Richtung der Feldlinien setzen und Stärke an der Dichte deuten", "zwei Magnete: Bild wählen, Nadeln drehen und anziehen oder abstoßen am Feld erkennen"], "Feldlinien: Bild wählen, Richtung setzen, Kompassnadeln drehen"),
          b("magnet-staerke-abstand", "Magnet und Abstand", "Mit dem Abstandsregler ausprobieren, wie viele Büroklammern bei welchem Abstand am Magneten hängen, und die Messreihe auswerten.",
            ["erst vermuten, dann mit dem Regler beobachten, Je-desto-Satz", "Büroklammern bei einem Abstand zählen, Messreihe lesen und Lücke schließen", "zwei Magnete vergleichen und einen fairen Versuch erkennen"], "Abstandsregler mit Büroklammern, Erst vermuten dann beobachten"),
        ]),
        s("phy5-magnete-modell", "1.3", "Das Modell der Elementarmagnete", [
          b("magnet-magnetisieren", "Einen Nagel magnetisieren und entmagnetisieren", "Verfahren sortieren, die Pole des gestrichenen Nagels bestimmen und das Entmagnetisieren mit einer Messreihe auswerten.",
            ["Verfahren in magnetisiert, entmagnetisiert und ändert nichts sortieren", "Pole aus der Streichrichtung bestimmen oder den passenden Versuch finden", "Messreihe zum Entmagnetisieren lesen und einen fairen Versuch planen"], "Streich-Bild, Magnete: Pole beschriften, Sortierkörbe"),
          b("magnet-elementar", "Elementarmagnete ordnen", "Im Modell den Nagel magnetisieren: Elementarmagnete umdrehen, bis alle in dieselbe Richtung zeigen.",
            ["magnetischen Nagel am Bild erkennen", "Elementarmagnete selbst ausrichten", "ausrichten, dann vermuten: Was passiert beim Erhitzen oder Fallenlassen?"], "Magnete: Elementarmagnete drehen"),
          b("magnet-modell-deutung", "Mit dem Modell erklären", "Magnetisieren, Entmagnetisieren und Zerbrechen mit dem Modell der Elementarmagnete erklären.",
            ["passende Deutung wählen", "Satz zum Modell ergänzen", "deuten und Grenzen des Modells erkennen"], "Auswahl, Lückensatz"),
        ]),
        s("phy5-magnete-kompass", "1.4", "Orientierung mit Magneten", [
          b("magnet-kompass-aufbau", "Der Kompass", "Teile und Wirkungsweise des Kompasses; was die Nadel ablenkt.",
            ["Teile ihrer Aufgabe zuordnen", "Sätze zur Wirkungsweise ergänzen", "Störungen sortieren und richtig messen"], "Zuordnen, Lückensatz, Sortierkörbe"),
          b("magnet-erde-pole", "Die Erde als Magnet", "Die Kompassnadel zeigt nach Norden, weil die Erde wie ein Magnet wirkt; im Norden liegt magnetisch ein Südpol.",
            ["Grundfragen zum Erdmagnetismus", "Pole der Erde magnetisch und geografisch", "im Klassenchat entscheiden, wer recht hat"], "Auswahl, Klassenchat"),
          b("magnet-orientieren", "Mit dem Kompass orientieren", "Himmelsrichtungen auf Kompassrose und Karte lesen, Wege nach dem Kompass gehen und einen gestörten Kompass erkennen.",
            ["Himmelsrichtung eines Pfeils und eines Ortes auf der Karte benennen", "Wegbeschreibung auf der Karte nachgehen und einen eingezeichneten Weg beschreiben", "den gestörten Kompass finden, den Grund nennen und richtig messen"], "Kompassrose, Karte, Kompass neben einem Gegenstand"),
          b("magnet-kompass-geschichte", "Der Kompass in Seefahrt und Entdeckungen", "Wozu der Kompass Seeleuten half, welche Folgen er hatte und in welcher Reihenfolge die großen Schritte kamen.",
            ["Aufgaben des Kompasses in Körbe sortieren", "richtige Folgen für Seefahrt und Handel wählen", "Ereignisse zeitlich ordnen und den Wert des Kompasses heute begründen"], "Sortierkörbe, Mehrfachauswahl, Zeitleiste"),
        ]),
      ],
    },
    kapitelStrom,
    kapitelOptik,
  ],
};
