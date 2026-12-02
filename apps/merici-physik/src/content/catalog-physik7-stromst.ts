// Physik 7, Kapitel 4 Elektrik 1a, Abschnitte 4.4 und 4.5 (docs/physik/plan/KATALOG-JG07-08.md). Generatoren in blocks/phy7-stromst.ts und blocks/phy7-leistung.ts.
import { b, s } from "./catalog-physik5-kit";
import type { Section } from "./types";

export const abschnittStromstaerke: Section = s("phy7-elektrik-stromstaerke", "4.4", "Die elektrische Stromstärke", [
  b("stromst-symbol-einheit", "Formelzeichen I und Einheit A", "Die Stromstärke hat das Formelzeichen I und die Einheit Ampere. Du ordnest zu und rechnest zwischen A, mA und µA um.",
    ["Größe, Formelzeichen und Einheit zuordnen", "A, mA und µA umrechnen", "Zahl mit Vorsatz lesen, umrechnen und Stromstärken der Größe nach ordnen"], "zuordnen, einheit-umrechnen, sortieren"),
  b("stromst-groessenordnung", "Typische Stromstärken", "Wie groß sind die Stromstärken von LED, Taschenlampe, Föhn, Herd und Blitz? Du bekommst ein Gefühl für mA, A und kA.",
    ["Zwei Geräte vergleichen, passende Einheit wählen", "Geräte den Bereichen mA, A und kA zuordnen", "Stromstärken schätzen (Faktor 10 ist gut)"], "zuordnen, schaetzen"),
  b("stromst-messen-einsetzen", "Strommesser richtig einsetzen", "Der Strommesser liegt in Reihe, und der Messbereich muss passen.",
    ["Strommesser in den Schaltplan einzeichnen", "Messbereich wählen und bei zu großem oder kleinem Ausschlag richtig handeln", "Den richtigen Aufbau erkennen und den Fehler begründen"], "schaltplan, wahl"),
  b("stromst-ablesen", "Strommesser ablesen", "Ein Zeigerinstrument mit mehreren Messbereichen und feiner Skala richtig ablesen.",
    ["Zeiger auf einem Strich ablesen", "Skalenteil bestimmen, zwei Skalen und Messbereich beachten", "Zwischen zwei Strichen schätzen"], "skala-ablesen"),
  b("stromst-reihe", "Stromstärke im unverzweigten Kreis", "In einem unverzweigten Stromkreis ist die Stromstärke an jeder Stelle gleich groß.",
    ["Messwert von einer Stelle auf eine andere übertragen", "Fehlende Messwerte an mehreren Stellen ergänzen", "Im Klassenchat begründen, warum die Stromstärke vor und hinter dem Verbraucher gleich ist"], "schaltplan, groesse, wer-hat-recht"),
  b("stromst-verzweigung", "Stromstärke im verzweigten Kreis", "Verteilt sich der Strom auf mehrere Zweige, ergeben die Teilströme zusammen die Stromstärke in der Hauptleitung (nur gemessen und beobachtet).",
    ["Gleiche Lampen führen gleiche Teilströme", "Fehlende Stromstärke in Zweig oder Hauptleitung ergänzen", "Verschiedene Lampen: Gesamtstromstärke schätzen und größte Stromstärke finden"], "schaltplan, groesse"),
  b("stromst-messreihe", "Messreihe zur Stromstärke auswerten", "Eine Tabelle mit Messwerten ordnen, ein Muster erkennen und das Ergebnis in einem Satz sagen.",
    ["Fehlende Messwerte in der Tabelle ergänzen", "Regelmäßigkeit in der Tabelle erkennen", "Messtabelle planen und das Ergebnis formulieren"], "tabelle, zahl, wahl"),
]);

export const abschnittLeistung: Section = s("phy7-elektrik-leistung", "4.5", "Energiestromstärke P: Einheit und Größenordnungen", [
  b("leistung-symbol-einheit", "Formelzeichen P und Einheit W", "Die Energiestromstärke P (Leistung) hat die Einheit Watt. 1 W bedeutet 1 J Energie in jeder Sekunde.",
    ["Größe, Formelzeichen und Einheit zuordnen", "W, kW und MW umrechnen", "Die Einheit W als Joule pro Sekunde deuten"], "zuordnen, einheit-umrechnen, wahl"),
  b("leistung-groessenordnung", "Typische Energiestromstärken", "Von der LED bis zum Kraftwerk: Wie viel Energie wird in jeder Sekunde übertragen?",
    ["Zwei Geräte vergleichen, passende Einheit wählen", "Geräte den Bereichen W, kW und MW zuordnen", "Geräte der Größe nach ordnen und eine Energiestromstärke schätzen"], "zuordnen, sortieren, schaetzen"),
  b("leistung-energie-pro-sekunde", "Energie pro Sekunde", "60 W bedeuten 60 J in jeder Sekunde. Du rechnest mit glatten Zahlen die Energie für einige Sekunden aus.",
    ["Energie in 1 s und in wenigen Sekunden", "Energie in 10 s und Zeit für eine bestimmte Energie", "Zwei Geräte in gleicher Zeit vergleichen"], "zahl, wahl"),
  b("leistung-typenschild", "Typenschild lesen", "Auf Geräten steht die Leistung in W oder kW. Du liest sie ab und vergleichst Geräte.",
    ["Energiestromstärke auf dem Schild ablesen", "Zwei Schilder mit W und kW vergleichen", "Bei gleicher Helligkeit die sparsamste Lampe finden und begründen"], "typenschild, groesse, wahl"),
  b("leistung-kette", "Energiestromstärke im Energieflussbild", "An den Bändern steht P: Hineinfließende und herausfließende Energiestromstärken ergeben dieselbe Summe.",
    ["Fehlende Energiestromstärke im Bild ergänzen", "Energiestrom an die Umgebung berechnen und erkennen", "LED und Glühlampe bei gleichem Licht vergleichen"], "sankey, zahl, wahl"),
]);
