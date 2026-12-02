// Physik 7, Kapitel 4 Elektrik 1a, Abschnitt 4.3 (docs/physik/plan/KATALOG-JG07-08.md). Generatoren in blocks/phy7-kreis.ts (bau, energie, sprache).
import { b, s } from "./catalog-physik5-kit";
import type { Section } from "./types";

export const abschnittKreis: Section = s("phy7-elektrik-kreis", "4.3", "Der Stromkreis energetisch: Elektronenstrom und Energiestrom", [
  b("kreis-aufbau", "Bauteile und geschlossener Kreis", "Quelle, Schalter, Leiter und Verbraucher: Aufgaben der Bauteile, offener und geschlossener Kreis, Fehler im Aufbau finden.",
    ["Bauteile nach ihrer Aufgabe sortieren", "Ist der Kreis geschlossen? Wo ist er unterbrochen?", "Fehler im Aufbau finden: fehlende Rückleitung, Kurzschluss, überbrückter Verbraucher"], "schaltplan lesen und stellen, Sortierkörbe, Auswahl"),
  b("kreis-schaltplan-lesen", "Schaltplan lesen", "Schaltzeichen kennen und aus dem Plan ablesen, welche Verbraucher Energie bekommen.",
    ["Schaltzeichen zuordnen und ihre Aufgabe nennen", "Plan mit Zweigen und Schaltern lesen: Was arbeitet?", "Schalter in zwei Stellungen: ablesen und selbst einstellen"], "schaltplan lesen und stellen, Zuordnen"),
  b("kreis-schaltplan-zeichnen", "Schaltplan zeichnen", "Schaltungen aus Bauteilen, nach einem Foto oder nach einer Beschreibung als Plan bauen.",
    ["einfachen Kreis aus gegebenen Bauteilen bauen", "Aufbau (Foto) als Schaltplan zeichnen", "Plan mit zwei Verbrauchern aus der Beschreibung: Reihe, parallel, einzelne Schalter"], "schaltplan bauen"),
  b("kreis-energiekette", "Energiekette des Stromkreises", "Energieflussdiagramme von Batterie, Solarzelle, Windkraftanlage oder Dynamo zu Lampe, Motor, Lautsprecher und Heizplatte.",
    ["Pfeile der Kette beschriften", "mit Pfeilen an die Umgebung", "Kette mit Akku: Laden und Abgeben"], "Energieflussdiagramm mit Lücken"),
  b("kreis-elektronen-energie", "Elektronenstrom und Energiestrom", "Elektronen kreisen im Kreis, die Energie wird von der Quelle zum Verbraucher übertragen.",
    ["Beobachten und Aussagen zuordnen: kreist oder wird übertragen", "beide Ströme im Schaltplan einzeichnen", "Warum die Lampe sofort leuchtet, obwohl die Elektronen langsam wandern"], "Elektronenkreis (beobachten, Pfeile setzen), Bildkarten, Klassenchat"),
  b("kreis-fachsprache", "Alltagssprache und Fachsprache", "„Strom wird verbraucht“ und „Strom fließt in die Lampe“ in der Sprache der Physik sagen.",
    ["richtige Aussage wählen", "Aussage verbessern", "Satz in Fachsprache aus Lücken zusammensetzen"], "Auswahl, Klassenchat, Lückensatz"),
  b("kreis-bedeutung", "Bedeutung elektrischer Energieübertragung", "Wozu man elektrische Energie nutzt, was sie praktisch macht und was ohne sie ausfällt.",
    ["Geräte der Energieart zuordnen", "Vorteile elektrischer Energie wählen", "Folgen eines Stromausfalls bewerten"], "Zuordnen, Mehrfachauswahl"),
]);
