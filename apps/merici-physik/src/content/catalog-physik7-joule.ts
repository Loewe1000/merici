// Physik 7, Kapitel 1 Energie, Abschnitte 1.6 (Joule) und 1.7 (Nahrung): Ergänzungen für Jahrgang 7.
// Generatoren in blocks/phy7-joule*.ts und blocks/phy7-nahrung*.ts. Helfer b und s aus catalog-physik5-kit.ts.
import { b, s } from "./catalog-physik5-kit";
import type { Section } from "./types";

export const abschnittJoule: Section = s("phy7-energie-joule", "1.6", "Energie messen: Einheit Joule", [
  b("joule-einheit", "Einheit der Energie nennen", "Energie wird in Joule (J) gemessen, nicht in N, W oder kg.",
    ["Aus drei Einheiten die der Energie wählen", "Einheiten verschiedener Größen (m, kg, s, N, J, W) der richtigen Größe zuordnen", "Aussagen prüfen: Gehört die Einheit zur Größe?"], "auswahl, zuordnen"),
  b("joule-umrechnen", "J, kJ und MJ umrechnen", "Joule, Kilojoule und Megajoule ineinander umrechnen, mit Komma und großen Zahlen.",
    ["kJ und J (1 kJ = 1000 J)", "MJ und kJ, Kommazahlen wie 2,5 kJ", "Große Zahl in eine gut lesbare Einheit umschreiben (3 200 000 J)"], "einheit-umrechnen"),
  b("joule-groessenordnung", "Größenordnungen zuordnen", "Vorgänge und Gegenstände der richtigen Energiemenge zuordnen: vom hochgehobenen Apfel bis zum Tagesbedarf.",
    ["Zwei Vorgänge: Wo ist mehr Energie im Spiel?", "Sechs Beispiele den Bereichen J, kJ und MJ zuordnen (mit Energietreppe als Tipp)", "Fünf Mengen über mehrere Größenordnungen sortieren"], "sortierkörbe, sortieren"),
  b("joule-schaetzen", "Energiemengen schätzen", "Eine Energiemenge aus dem Alltag auf die richtige Zehnerpotenz schätzen.",
    ["Aus drei Mengen die passende wählen (Faktor 100 Abstand)", "Zahl schätzen, Faktor 10 Toleranz, mit Vergleichswerten als Hilfe", "Aus einer bekannten Menge die gesuchte berechnen („doppelt so viel wie …“)"], "schaetzen, groesse"),
  b("joule-vergleichen-kette", "Energie in der Kette mit Zahlen", "In einer Energiekette fehlende Zahlen nach dem Satz „Was hineingeht, kommt wieder heraus“ bestimmen.",
    ["Ein Wandler: Nutzen und Energie an die Umgebung", "Zwei Wandler: Zahlen entlang der Kette", "Speicher in der Mitte, Anteile als „von 100 J werden … J“"], "energiekette, zahl"),
]);
export const abschnittNahrung: Section = s("phy7-energie-nahrung", "1.7", "Nahrung und Energie", [
  b("nahrung-wert-lesen", "Energiegehalt aus der Nährwerttabelle lesen", "In einer Nährwerttabelle wie auf einer Verpackung den Energiegehalt in kJ ablesen, nicht Fett oder kcal.",
    ["Ein Lebensmittel: den Wert in kJ je 100 g finden", "Zwei Spalten (je 100 g, je Portion) und zwei Energiezeilen (kJ, kcal) unterscheiden", "Zwei Packungen: die richtige Tabelle, Spalte und Zeile finden, dann vergleichen"], "tabelle, zahl"),
  b("nahrung-vergleichen", "Lebensmittel nach Energiegehalt ordnen", "Je 100 g und je Portion vergleichen: Eine größere Zahl je 100 g heißt nicht immer mehr Energie in der Portion.",
    ["Zwei Lebensmittel: mehr oder weniger Energie je 100 g", "Fünf Lebensmittel nach dem Energiegehalt sortieren", "Portion statt 100 g (zum Beispiel Butter gegen Brötchen), Begründung wählen"], "sortieren, auswahl"),
  b("nahrung-portion", "Energie der Portion berechnen", "Von der Energie je 100 g auf die Energie einer Portion schließen, mit glatten Zahlen.",
    ["100 g auf 50 g, 200 g, 300 g, 500 g", "Bruchteile über 10 g: 30 g, 70 g, 150 g", "Mahlzeit aus drei Zutaten, Summe bilden"], "tabelle mit Zahlenlücken"),
  b("nahrung-kette", "Kette für den Körper", "Nahrung, Muskel, Bewegungsenergie und thermische Energie an die Umgebung in einer Energiekette.",
    ["Pfeile Nahrung zu Muskel beschriften", "Radfahren, Treppe oder Klettern mit Umgebungspfeil", "Fehler suchen (zum Beispiel: Muskel gibt elektrische Energie ab) und berichtigen"], "energiekette"),
  b("nahrung-bedarf", "Tagesbedarf einschätzen", "Bei welchen Tätigkeiten braucht der Körper mehr Energie, und wie hängt die Bilanz aus Aufnahme und Bedarf zusammen?",
    ["Zwei Tätigkeiten: Welche braucht mehr Energie?", "Säulendiagramm lesen: größte Säule, Wert ablesen, Unterschied", "Tagesbilanz aus Aufnahme und Bedarf bewerten (qualitativ) oder zwei Tage vergleichen"], "diagramm-lesen, auswahl"),
]);
