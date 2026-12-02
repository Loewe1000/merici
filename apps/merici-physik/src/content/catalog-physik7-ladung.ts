// Physik 7, Kapitel 4 Elektrik 1a, Abschnitte 4.1 und 4.2 (docs/physik/plan/KATALOG-JG07-08.md). Generatoren in blocks/phy7-ladung-a.ts, phy7-strom-a.ts, phy7-strom-b.ts.
import { b, s } from "./catalog-physik5-kit";
import type { Section } from "./types";

export const abschnittLadung: Section = s("phy7-elektrik-ladung", "4.1", "Die elektrische Ladung", [
  b("ladung-reiben", "Aufladen durch Reiben", "Luftballon, Kamm und Folie werden gerieben und ziehen Papierschnipsel an. Dabei wandern Elektronen. Feuchte Luft lässt die Ladung abfließen.",
    ["Beobachtung deuten: Der Körper ist geladen", "Den Vorgang beschreiben: Elektronen wandern", "Warum der Effekt bei Feuchtigkeit schwächer ist"], "Reiben-Versuch (ladung), Auswahl, Reihenfolge, Wer hat recht?"),
  b("ladung-arten", "Zwei Ladungsarten", "Gleichnamige Ladungen stoßen sich ab, ungleichnamige ziehen sich an. Aus Beobachtungen auf Ladungen schließen.",
    ["Gleich oder ungleich: anziehen oder abstoßen", "Vorhersage bei zwei geladenen Körpern", "Aus Beobachtungen auf die Ladungen schließen"], "Wirkung wählen (ladung), erst vermuten dann beobachten, Rätsel"),
  b("ladung-kraftpfeile", "Kräfte zwischen geladenen Körpern", "Die Kräfte zwischen zwei oder drei geladenen Kugeln als Pfeile: Richtung, Wechselwirkung, mehrere Körper in einer Reihe.",
    ["Die Pfeilrichtung wählen", "Die Kraft auf den zweiten Körper zeichnen", "Drei Körper auf einer Linie"], "Kraftpfeile zeichnen und Paare antippen"),
  b("ladung-elektronen", "Aufladen als Elektronenübertrag", "Elektronenüberschuss macht negativ, Elektronenmangel positiv. Beim Reiben wandern Elektronen, die Gesamtladung bleibt gleich.",
    ["Negativ ist Überschuss, positiv ist Mangel", "Wer Elektronen abgibt, wer sie aufnimmt", "Die Gesamtladung bleibt gleich"], "Ladungszeichen setzen, Reiben mit Ziel (ladung), Zahlfeld"),
]);
export const abschnittElektronen: Section = s("phy7-elektrik-elektronen", "4.2", "Ladung und Strom, Elektronenmodell", [
  b("strom-leiter-isolator", "Leiter und Isolatoren", "Welche Stoffe leiten den Strom? Warum Metalle leiten: frei bewegliche Elektronen. Halbleiter als Wort, Salzwasser als Leiter.",
    ["Stoffe zuordnen: Leiter oder Isolator", "Begründen mit frei beweglichen Elektronen", "Halbleiter nur als Wort, Salzwasser als Leiter"], "Sortierkörbe, Auswahl mit Gründen"),
  b("strom-elektronenmodell", "Elektronen im Draht", "Alle Elektronen bewegen sich gleichzeitig. Es entstehen keine neuen, keines verschwindet: Die Elektronen kreisen.",
    ["Aussagen über Elektronen im Draht prüfen", "Das Bild des Drahtes mit Elektronen auswählen", "Elektronen werden nicht verbraucht, sondern kreisen"], "Stromkreis mit Elektronen (elektronenkreis), Bildkarten, Wer hat recht?"),
  b("strom-richtung", "Elektronenrichtung und technische Stromrichtung", "Elektronen laufen vom Minuspol zum Pluspol, die technische Stromrichtung zeigt umgekehrt. Vertauschte Pole bei Lampe, Motor und LED.",
    ["Richtung der Elektronen im Kreis einzeichnen", "Technische Stromrichtung angeben", "Vertauschte Pole: Wirkung auf Lampe, Motor und LED"], "Pfeile im Stromkreis (elektronenkreis), erst vermuten dann beobachten"),
  b("strom-wirkungen", "Wirkungen des elektrischen Stroms", "Wärme, Licht, Magnetfeld und chemische Veränderung an Alltagsgeräten, und welche Energieart dabei entsteht.",
    ["Geräten ihre Wirkung zuordnen", "Wirkungen am Beispiel erkennen", "Wirkung mit der Energieart verbinden"], "Sortierkörbe, Auswahl, Zuordnung"),
]);
