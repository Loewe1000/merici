// Physik 7, Kapitel 1 Energie, Abschnitt 1.8 Energie im Haushalt (docs/physik/plan/KATALOG-JG07-08.md). Generatoren in blocks/phy7-haus*.ts.
import { b, s } from "./catalog-physik5-kit";
import type { Section } from "./types";

export const abschnittHaus: Section = s("phy7-energie-haus", "1.8", "Energie im Haushalt", [
  b("haus-energietraeger", "Energieträger zuordnen", "Strom, Gas, Heizöl, Holz, Fernwärme, Sonnenstrahlung: Welche Energieart steckt im Träger, ist er Speicher oder Quelle, fossil oder erneuerbar?",
    ["Träger einer Energieart zuordnen", "Speicher und Quelle unterscheiden, Energieart nennen", "fossil, erneuerbar und Kernenergie sortieren und begründen"], "Sortierkörbe, Auswahl"),
  b("haus-sankey-lesen", "Energieflussbild des Hauses lesen", "Die Breite der Bänder gibt den Anteil: Heizung, Warmwasser, Strom, und was geht an die Umgebung?",
    ["Band antippen: das breiteste, das schmalste, das an die Umgebung", "fehlende Zahl am Band ergänzen, Bänder zusammenzählen und vergleichen", "Wirkung einer Dämmung im Bild vorhersagen und den neuen Bedarf nennen"], "Energieflussbild (sankey), Bildauswahl, Zahl"),
  b("haus-verteilung-schaetzen", "Verteilung des Energiebedarfs einschätzen", "Anteile von Heizung, Warmwasser, Strom und Verkehr abschätzen (grobe Toleranz).",
    ["Reihenfolge der Anteile ordnen", "Prozentstreifen einstellen, Summe 100 %", "zwei Haushalte vergleichen"], "Streifendiagramm, Reihenfolge, Bildauswahl"),
  b("haus-verbrauch-fachsprache", "„Energieverbrauch“ physikalisch", "Energie wird nicht verbraucht, sondern umgewandelt und an die Umgebung abgegeben.",
    ["richtige Aussage im Klassenchat wählen", "Aussage verbessern, Energiearten nennen", "Klassenchat: wer hat recht und warum"], "Klassenchat, Auswahl"),
  b("haus-sparen", "Energiesparmaßnahmen bewerten", "Welche Maßnahme verringert den Energiestrom an die Umgebung?",
    ["wirksame Maßnahmen auswählen", "Wirkung begründen und im Energieflussbild finden", "Maßnahmen nach Wirkung ordnen, Zielkonflikt erkennen"], "Mehrfachauswahl, Energieflussbild, Sortieren"),
]);
