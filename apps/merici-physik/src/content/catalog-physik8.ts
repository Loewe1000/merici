// Katalog Physik Jahrgang 8, Kapitel 3 „Masse und Kraft“ und Kapitel 5 „Elektrik 1b“
// (docs/physik/plan/KATALOG-JG07-08.md, Abschnitte 3.1 bis 3.8 und 5.1 bis 5.4).
// Die Generatoren stehen in blocks/phy8-kraft.ts und blocks/phy8-elektrik.ts und sind in blocks/index.ts eingetragen.
import { b } from "./catalog-physik5-kit";
import type { BlockInfo, Book, Section } from "./types";

/** Block mit eingeschränkter digitaler Umsetzung (echtes Gerät analog, Ersatz im Format) */
const bE = (id: string, title: string, description: string, levels: [string, string, string], typeHint: string): BlockInfo => ({
  ...b(id, title, description, levels, typeHint),
  digital: "eingeschränkt (Grund)",
});

const abschnitt31: Section = {
  id: "phy8-3-1",
  number: "3.1",
  title: "Wir erkennen Kräfte, hookesches Gesetz",
  blocks: [
    b("kraft-wirkung", "Wirkungen von Kräften", "Kräfte erkennt man an ihren Wirkungen: Verformen, schneller werden, langsamer werden, Richtung ändern oder Kräftegleichgewicht.", ["Beispiel einer Wirkung zuordnen", "Beispiele nach Wirkungen sortieren", "Kräftegleichgewicht als Erklärung für fehlende Wirkung"], "zuordnen, sortieren, wahl"),
    b("kraft-newton", "Einheit und Größenordnung der Kraft", "Die Einheit der Kraft ist Newton. Du ordnest Größenordnungen zu und schätzt Kräfte im Alltag.", ["Größe und Einheit zuordnen", "Kräfte den Bereichen N, 100 N und kN zuordnen", "Kraft schätzen (Faktor 3 ist gut)"], "zuordnen, sortieren, schaetzen"),
    bE("kraft-kraftmesser", "Kraftmesser ablesen", "Ein Kraftmesser mit Skala in Newton wird richtig abgelesen.", ["Wert auf einem Strich ablesen", "Skalenteil bestimmen und Wert ablesen", "Nullfehler ablesen und Messwert berichtigen"], "skala-ablesen"),
    b("feder-proportional", "Dehnung und Kraft sind proportional", "Die Messwerte einer Feder zeigen: Doppelte Kraft, doppelte Dehnung.", ["Dehnung bei doppelter Kraft ergänzen", "Fehlende Dehnungen in zwei Messreihen ergänzen", "An einer Messreihe die Grenze der Proportionalität finden"], "tabelle, zahl"),
    b("feder-diagramm", "F-s-Diagramm der Feder", "Im Diagramm ist die Steigung die Federhärte D.", ["Messpunkte eintragen und D bestimmen", "Ausgleichsgerade zeichnen und D bestimmen", "Zwei Federn im selben Diagramm vergleichen"], "ausgleichsgerade, steigung-flaeche, wahl"),
    b("feder-hooke-rechnen", "Hookesches Gesetz anwenden", "Mit F = D · s rechnest du Kraft, Dehnung und Federhärte aus.", ["Kraft aus D und s berechnen", "Dehnung oder Federhärte bestimmen", "Angaben in N/m oder mm selbst umrechnen"], "ggfra, formel-umstellen, einheit-umrechnen"),
    b("feder-gueltigkeit", "Gültigkeit des hookeschen Gesetzes", "Elastische Grenze, Gummiband und Stahlfeder: Wann darf man hookesch rechnen?", ["Diagramm mit Knick deuten", "Gummiband gegen Stahlfeder vergleichen", "Grenze im Messdiagramm markieren und begründen"], "diagramm-lesen, wahl"),
  ],
};

const abschnitt32: Section = {
  id: "phy8-3-2",
  number: "3.2",
  title: "Körper haben Masse",
  blocks: [
    b("masse-einheit", "Einheiten der Masse", "Masse wird in g, kg und t gemessen. Du rechnest Einheiten um und vergleichst Verpackungsangaben.", ["g und kg umrechnen", "t und kg sowie g und kg umrechnen", "Massen in verschiedenen Einheiten ordnen"], "einheit-umrechnen, sortieren"),
    b("masse-schaetzen", "Massen schätzen", "Du schätzt Massen von Alltagsgegenständen und ordnest sie der passenden Einheit zu.", ["Gegenstände nach Masse ordnen", "Massen Größenbereichen zuordnen", "Masse schätzen (Faktor 2 ist gut)"], "sortieren, zuordnen, schaetzen"),
    b("masse-waage-kraftmesser", "Waage und Kraftmesser", "Beide Messgeräte messen etwas anderes: Masse bleibt überall gleich, die Gewichtskraft nicht.", ["Messgerät und Größe zuordnen", "Anzeigen auf dem Mond eintragen und eine Aussage prüfen", "Mit Trägheit und Schwere begründen"], "zuordnen, tabelle, wahl"),
    b("masse-dreisatz", "Masse und Menge", "Masse aus Teilmassen, aus gleichen Teilen und als Differenz bestimmen.", ["Summe zweier Massen", "Masse einer Menge gleicher Teile", "Leermasse als Differenz berechnen"], "ggfra, zahl"),
  ],
};

const abschnitt33: Section = {
  id: "phy8-3-3",
  number: "3.3",
  title: "Kräfte ändern Bewegungen, Kraftpfeile",
  blocks: [
    b("kraft-bewegungsaenderung", "Kraft ändert Geschwindigkeit oder Richtung", "Du ordnest Beobachtungen den Wirkungen einer Kraft zu und begründest mit der Richtung der Kraft.", ["Beobachtungen nach schneller, langsamer, Richtung und gleich sortieren", "Wirkrichtung der Kraft zur Beobachtung wählen", "Kräftegleichgewicht als Erklärung für gleichbleibende Bewegung"], "sortieren, wahl"),
    b("kraft-pfeil-lesen", "Kraftpfeil lesen", "Betrag, Richtung und Angriffspunkt eines Kraftpfeils werden abgelesen.", ["Betrag aus der Pfeillänge bei 1 Kästchen = 1 N", "Maßstab wechselt: Länge und Betrag bestimmen", "Pfeile vergleichen, ordnen und einen Betrag ablesen"], "kraftpfeile, zahl"),
    b("kraft-pfeil-zeichnen", "Kraftpfeil zeichnen", "Du zeichnest Kräfte mit Angriffspunkt, Richtung und Länge nach Maßstab.", ["Pfeil waagerecht oder senkrecht zeichnen", "Kraft mit Betrag und Winkel von 45° zeichnen", "Maßstab selbst wählen und zeichnen"], "kraftpfeile, wahl"),
    b("kraft-angriffspunkt", "Angriffspunkt und Wirkung", "Der Angriffspunkt entscheidet mit, wo eine Kraft wirkt. Du wählst Punkte und verschiebst Pfeile entlang ihrer Wirkungslinie.", ["Angriffspunkt auf dem Körper wählen", "Pfeil am richtigen Punkt zeichnen", "Pfeil entlang der Wirkungslinie verschieben und Wirkung deuten"], "kraftpfeile, wahl"),
    b("kraft-sprache-grafik", "Von Text zum Pfeil und zurück", "Sprachliche und grafische Darstellung von Kräften wechseln.", ["Satz einem Pfeil zuordnen", "Pfeil mit Betrag und Richtung beschreiben", "Kraft aus dem Text mit Angriffspunkt, Richtung und Länge zeichnen"], "kraftpfeile, wahl"),
  ],
};

const abschnitt34: Section = {
  id: "phy8-3-4",
  number: "3.4",
  title: "Masse ist träge",
  blocks: [
    b("traegheit-erkennen", "Trägheit im Alltag erkennen", "Ein Körper behält seine Bewegung oder Ruhe, solange keine Kraft sie ändert.", ["Beobachtungen zuordnen", "Erklärung aus Auswahl wählen", "Bewegung vorhersagen und begründen"], "sortieren, wahl"),
    b("traegheit-masse", "Je größer die Masse, desto träger", "Größere Masse bedeutet größere Trägheit. Du trennst Trägheit und Schwere.", ["Drei Körper nach Trägheit ordnen", "Je-desto-Satz vervollständigen", "Trägheit und Schwere unterscheiden"], "ordnen, wahl"),
    b("traegheit-fehlvorstellung", "Fehlvorstellung „Ohne Kraft bleibt ein Körper stehen“", "Ein Körper braucht keine Kraft, um sich gleichförmig zu bewegen.", ["Aussagen prüfen", "Reibungskraft einzeichnen", "Begründung ordnen"], "wer-hat-recht, kraftpfeile, ordnen"),
    b("traegheit-sicherheit", "Trägheit und Sicherheit im Straßenverkehr", "Gurt, Kopfstütze, Abstand und Ladungssicherung schützen vor den Folgen der Trägheit.", ["Schutzmaßnahme zuordnen", "Wirkung mit Trägheit begründen", "Risiken abwägen"], "zuordnen, wahl"),
  ],
};

const abschnitt35: Section = {
  id: "phy8-3-5",
  number: "3.5",
  title: "Die Schwerkraft",
  blocks: [
    b("gewicht-masse-unterschied", "Gewichtskraft und Masse unterscheiden", "Masse ist ortsunabhängig, die Gewichtskraft hängt vom Ortsfaktor ab.", ["Größe, Einheit und Messgerät zuordnen", "Aussagen prüfen", "Alltagssprache richtigstellen"], "zuordnen, wahl"),
    b("gewicht-rechnen", "Gewichtskraft berechnen", "Mit F_G = m · g rechnest du die Gewichtskraft aus.", ["g = 10 N/kg, Masse in kg", "g = 9,81 N/kg, Masse in g", "Erde und Mond vergleichen"], "ggfra"),
    b("gewicht-umstellen", "Masse aus der Gewichtskraft", "Mit m = F_G : g bestimmst du die Masse.", ["Glatte Zahlen", "Einheiten N und kg", "Masse bestimmen und Anzeige auf dem Mond vorhersagen"], "ggfra, formel-umstellen"),
    b("gewicht-ortsfaktor", "Ortsfaktor verschiedener Himmelskörper", "Der Ortsfaktor ist auf Erde, Mond, Mars und Jupiter verschieden groß.", ["Ortsfaktor ablesen und vergleichen", "Gewichtskraft auf einem anderen Himmelskörper berechnen", "Unbekannten Himmelskörper aus zwei Kraftwerten bestimmen"], "tabelle, ggfra"),
    b("gewicht-diagramm", "Gewichtskraft-Masse-Diagramm", "Die Steigung im Diagramm ist der Ortsfaktor g.", ["Messpunkte eintragen und g bestimmen", "Ortsfaktor ablesen und Himmelskörper erkennen", "Zwei Himmelskörper im selben Diagramm vergleichen"], "diagramm, zahl"),
  ],
};

const abschnitt36: Section = {
  id: "phy8-3-6",
  number: "3.6",
  title: "Kombinieren von Kräften",
  blocks: [
    b("kombi-gleiche-richtung", "Ersatzkraft in einer Richtung", "Gleiche Richtung wird addiert, entgegengesetzte Richtung subtrahiert.", ["Zwei Kräfte gleicher Richtung", "Entgegengesetzte Kräfte und Richtung der Ersatzkraft", "Drei Kräfte: Ersatzkraft einzeichnen"], "kraftpfeile, zahl, wahl"),
    b("kombi-ersatzkraft-zeichnen", "Ersatzkraft zeichnerisch bestimmen", "Im Kräfteparallelogramm ist die Ersatzkraft die Diagonale.", ["Rechter Winkel", "Beliebiger Winkel", "Nach Maßstab zeichnen, Betrag und Winkel angeben"], "kraftpfeile, zahl"),
    b("kombi-ersatzkraft-ablesen", "Ersatzkraft aus der Zeichnung ablesen", "Betrag und Winkel der Ersatzkraft werden aus dem Diagramm abgelesen.", ["Betrag aus der Pfeillänge", "Winkel zur Waagerechten", "Fehler in einer Konstruktion finden"], "kraftpfeile, zahl, wahl"),
    b("kombi-gleichgewicht", "Kräftegleichgewicht erkennen", "Heben sich die Kräfte auf, bleibt die Bewegung gleich.", ["Körper auf dem Tisch", "Fehlende Kraft ergänzen", "Tauziehen mit drei Kräften"], "kraftpfeile, wahl"),
  ],
};

const abschnitt37: Section = {
  id: "phy8-3-7",
  number: "3.7",
  title: "Das Wechselwirkungsprinzip",
  blocks: [
    b("wechsel-paar-erkennen", "Kraft und Gegenkraft", "Kraft und Gegenkraft greifen an verschiedenen Körpern an.", ["Kraft und Gegenkraft zuordnen", "Körper und Richtung der Gegenkraft angeben", "Gegenkraft zeichnen"], "zuordnen, kraftpfeile"),
    b("wechsel-oder-gleichgewicht", "Wechselwirkung oder Gleichgewicht?", "Zwei gleich große, entgegengesetzte Kräfte wirken an einem oder an zwei Körpern.", ["Kräftepaar einordnen", "Ruhende Gegenstände: beide Paare unterscheiden", "Gleichgewichts- und Wechselwirkungspaar im selben Bild unterscheiden"], "wahl"),
    b("wechsel-fehlvorstellung", "Fehlvorstellungen korrigieren", "„Der Stärkere drückt mit mehr Kraft“ ist falsch: Kraft und Gegenkraft sind gleich groß.", ["Aussage prüfen", "Durch Auswahl begründen", "Aussagen richtigstellen"], "wer-hat-recht, wahl"),
    b("wechsel-alltag", "Wechselwirkung im Alltag", "Rudern, Gehen, Rückstoß und Stoß: Beide Körper bewegen sich.", ["Antreibende Kraft nennen", "Bewegung beider Körper angeben", "Warum ändert sich das Tempo des leichteren Körpers stärker"], "wahl, luecken-satz"),
  ],
};

const abschnitt38: Section = {
  id: "phy8-3-8",
  number: "3.8",
  title: "Kraft und Energie unterscheiden",
  blocks: [
    b("kraft-oder-energie", "Kraft oder Energie?", "Kraft wird in Newton gemessen, Energie in Joule. Kraft ist Ursache, Energie wird umgewandelt.", ["Aussagen nach Kraft und Energie sortieren", "Einheit einsetzen", "Mischsätze prüfen"], "sortieren, luecken-satz"),
    b("kraft-energie-aenderung", "Kräfte ändern Energien", "Beim Spannen, Anheben und Abbremsen wird Energie umgewandelt.", ["Tätigkeit und Energieart zuordnen", "Energiekonten nachher zeichnen", "Konten beim Bremsen zeichnen und begründen"], "sortieren, konten, wahl"),
    b("kraft-energie-saetze", "Wissenskasten Kraft und Energie", "Zusammenhänge von Kraft, Energie und Leistung in Sätzen formulieren.", ["Eine Lücke ergänzen", "Zwei Sätze ergänzen", "Kraft, Energie und Änderung einsetzen"], "luecken-satz"),
  ],
};

// ---------------------------------------------------------------------------
// Kapitel 5

const abschnitt51: Section = {
  id: "phy8-5-1",
  number: "5.1",
  title: "Die elektrische Spannung",
  blocks: [
    b("spannung-symbol-einheit", "Formelzeichen U und Einheit V", "Spannung wird in Volt gemessen. Du ordnest Einheiten zu, rechnest um und ordnest Größenordnungen.", ["Formelzeichen und Einheit zuordnen", "V, mV und kV umrechnen", "Spannungen der Größe nach ordnen"], "zuordnen, einheit-umrechnen, sortieren"),
    b("spannung-groessenordnung", "Typische Spannungen", "Von der Mignon-Zelle bis zum Blitz: Du bekommst ein Gefühl für V und kV.", ["Zwei Spannungsquellen vergleichen", "Quellen den Bereichen V und kV zuordnen", "Spannung schätzen (Faktor 3 ist gut)"], "zuordnen, wahl, schaetzen"),
    b("spannung-energie-je-elektron", "Spannung als Energie je Elektron", "Je größer die Spannung, desto mehr Energie kann je Elektron übertragen werden.", ["Je-desto-Aussage wählen", "Zwei Quellen vergleichen", "Quelle lädt Elektronen auf, Verbraucher gibt Energie ab"], "wahl"),
    b("spannung-quelle-verbraucher", "Spannung der Quelle und zwischen zwei Punkten", "Die Quelle gibt je Elektron Energie, der Verbraucher nimmt sie auf.", ["Voltmeter-Angabe von Quelle und Lampe zuordnen", "Spannung bei Last und im leeren Kreis deuten", "Mit der Energie je Elektron begründen"], "wahl"),
    bE("spannung-messen-einsetzen", "Spannungsmesser richtig einsetzen", "Der Spannungsmesser liegt parallel zum Bauteil, und der Messbereich muss passen.", ["Spannungsmesser parallel einzeichnen", "Zwischen die richtigen Punkte anschließen", "Fehler in einer Messschaltung finden"], "schaltplan, wahl"),
    bE("spannung-ablesen", "Spannung ablesen am Vielfachmessgerät", "Messbereich, Skala und Zwischenwerte werden richtig abgelesen.", ["Wert auf einem Strich ablesen", "Skalenteil bestimmen und Wert ablesen", "Zwischen zwei Strichen schätzen"], "skala-ablesen"),
  ],
};

const abschnitt52: Section = {
  id: "phy8-5-2",
  number: "5.2",
  title: "Der elektrische Widerstand, ohmsches Gesetz",
  blocks: [
    b("widerstand-symbol-einheit", "Formelzeichen R und Einheit Ω", "Der Widerstand wird in Ohm gemessen. Du ordnest Einheiten zu, rechnest um und ordnest Größenordnungen.", ["Formelzeichen und Einheit zuordnen", "Ω, kΩ und MΩ umrechnen", "Größenordnungen typischer Bauteile zuordnen"], "zuordnen, einheit-umrechnen"),
    b("widerstand-modell", "Widerstand im Elektronenmodell", "Der Widerstand ist ein Hindernis für die Elektronenbewegung; dabei wird Energie thermisch.", ["Aussage wählen", "Länge und Querschnitt qualitativ deuten", "Energie als thermische Energie an die Umgebung erklären"], "wahl"),
    b("widerstand-definition", "Widerstand berechnen: R = U : I", "Aus Spannung und Stromstärke bestimmst du den Widerstand.", ["Glatte Zahlen", "mA und V mit Einheit", "Widerstand aus einer Messreihe bestimmen"], "ggfra"),
    b("widerstand-umstellen", "U und I aus R", "Mit U = R · I und I = U : R rechnest du Spannung und Stromstärke aus.", ["Ein Schritt", "Einheiten mA und kΩ", "Gleichung umstellen und Einheitenprobe"], "ggfra, formel-umstellen"),
    b("widerstand-kennlinie-lesen", "Kennlinie lesen", "Im U-I-Diagramm liest du Strom, Spannung und Widerstand ab.", ["Strom bei gegebener Spannung ablesen", "Widerstand an einem Punkt bestimmen", "Mehrere Bauteile im selben Diagramm vergleichen"], "coord, zahl, wahl"),
    bE("widerstand-kennlinie-aufnehmen", "Kennlinie aufnehmen und zeichnen", "Aus einer Messreihe U und I entsteht die Ursprungsgerade; ihr Kehrwert ist der Widerstand.", ["Werte eintragen", "Ausgleichsgerade zeichnen und Steigung bestimmen", "Messreihe selbst planen und R bestimmen"], "messwerte-auswerten, sim-messen, steigung-flaeche"),
    b("widerstand-ohm-gueltig", "Ohmsches Gesetz: gilt es hier?", "Konstantandraht, Glühlampe und LED: Wo ist der Widerstand konstant?", ["Ursprungsgerade ja oder nein", "Bauteil aus der Kennlinie bestimmen", "Temperatur und Arbeitspunkt erklären"], "wahl"),
    b("widerstand-ohm-rechnen", "Einfache Rechnungen mit dem ohmschen Gesetz", "Du rechnest Strom, Spannung und Widerstand in ein- und zweistufigen Aufgaben.", ["Ein Wert gesucht", "Zwei Spannungen mit gleichem Widerstand", "Wert mit dem ohmschen Gesetz prüfen"], "ggfra"),
  ],
};

const abschnitt53: Section = {
  id: "phy8-5-3",
  number: "5.3",
  title: "Parallel- und Reihenschaltung, Knoten- und Maschenregel",
  blocks: [
    b("schalt-reihe-parallel", "Reihen- und Parallelschaltung erkennen", "Du erkennst Reihen-, Parallel- und gemischte Schaltungen und wählst die passende Schaltung.", ["Reihenschaltung erkennen", "Gemischte Schaltung benennen", "Schaltung nach Beschreibung bauen"], "schaltplan, wahl"),
    b("schalt-knoten", "Knotenregel anwenden", "Die Summe der hineinfließenden Ströme ist gleich der Summe der herausfließenden Ströme.", ["Ein Knoten im Schaltplan", "Zwei Knoten", "Knoten- und Maschenregel in einer gemischten Schaltung"], "schaltplan, zahl"),
    b("schalt-knoten-modell", "Knotenregel mit dem Elektronenmodell begründen", "Elektronen können nicht verschwinden oder entstehen.", ["Begründung wählen", "Lücken im Begründungstext ergänzen", "Elektronen im Modell zählen und begründen"], "wahl, lueckentext, zahl"),
    b("schalt-masche", "Maschenregel anwenden", "Die Quellenspannung ist gleich der Summe der Teilspannungen; Parallelzweige haben gleiche Spannung.", ["Reihenschaltung, ein Wert fehlt", "Zwei Zweige mit Lampen", "Maschen in gemischter Schaltung"], "schaltplan, zahl"),
    b("schalt-masche-modell", "Maschenregel mit dem Modell begründen", "Die je Elektron übertragbare Energie wird in der Masche vollständig übertragen.", ["Aussage wählen", "Energie je Elektron entlang der Masche ergänzen", "Begründung wählen"], "wahl, tabelle"),
    b("schalt-skizze", "Regel an Skizzen veranschaulichen", "Du verfolgst Stromwege im Schaltplan und baust Messgeräte an der richtigen Stelle ein.", ["Stromweg im Schaltplan verfolgen", "Messgeräte in die Schaltung einbauen", "Messplan für eine gegebene Frage wählen"], "schaltplan, wahl"),
    b("schalt-lampen-ausfall", "Ausfall einer Lampe", "In Reihe fällt alles aus, in parallel nur ein Zweig.", ["Aussage prüfen", "Leuchtende Lampen im Plan antippen", "Mit Knoten- und Maschenregel begründen"], "wahl, schaltplan"),
  ],
};

const abschnitt54: Section = {
  id: "phy8-5-4",
  number: "5.4",
  title: "Schaltungen im Haushalt",
  blocks: [
    b("haushalt-parallel", "Warum parallel?", "Jedes Gerät bekommt die volle Spannung und lässt sich einzeln schalten.", ["Aussage wählen", "Schaltung im Plan erkennen", "Folgen einer Reihenschaltung begründen"], "wahl, schaltplan"),
    b("haushalt-sicherung", "Sicherung und Überlastung", "Mehrere Geräte an einer Steckdosenleiste: Der Gesamtstrom steigt, die Sicherung schützt.", ["Wirkung der Sicherung", "Gesamtstrom und freien Strom berechnen", "Überlastung beurteilen"], "zahl, wahl"),
  ],
};

// ---------------------------------------------------------------------------
// Kapitel 2: Bewegung und Masse (phy8-bewegung.ts)

const abschnitt21: Section = {
  id: "phy8-2-1",
  number: "2.1",
  title: "Messen und Rechnen mit Größen",
  blocks: [
    b("groesse-wert-einheit", "Größe, Zahlenwert und Einheit", "Eine Größe besteht aus Zahlenwert und Einheit. Du ordnest Formelzeichen, Größe und Einheit zu.", ["Zahlenwert oder Einheit erkennen", "Einheiten den Formelzeichen zuordnen", "Fehlende oder falsche Einheit berichtigen"], "wahl, zuordnen"),
    b("groesse-umrechnen", "Einheiten umrechnen", "Länge, Zeit und Masse in anderen Einheiten angeben.", ["Einzelne Einheit umrechnen", "Hin und zurück in zwei Schritten", "Mehrstufig und mit Dezimalzahlen"], "einheit-umrechnen"),
    b("groesse-vorsatz", "Vorsätze und Zehnerpotenzen", "Milli, Kilo und Mega stehen für Faktoren. Du schreibst Werte mit Vorsatz und mit Zehnerpotenz.", ["Vorsatz und Faktor zuordnen", "Wert mit Vorsatz umschreiben", "Zehnerpotenz-Schreibweise lesen und schreiben"], "zehnerpotenz-vorsatz"),
    bE("groesse-ablesen", "Skala ablesen", "Messzylinder, Lineal, Kraftmesser und Thermometer werden richtig abgelesen.", ["Skala mit Zehnerteilung", "Skala mit Fünferteilung und Zweierteilung", "Zwischenwerte schätzen und Ablesefehler erkennen"], "skala-ablesen, wahl"),
    b("groesse-schaetzen", "Größen schätzen", "Typische Werte aus dem Alltag schätzen und vergleichen.", ["Größenordnung wählen", "Wert schätzen (Faktor 3 ist gut)", "Mit Bezugsgrößen vergleichen"], "schaetzen"),
    b("groesse-gleichung-umstellen", "Größengleichung umstellen", "Ein Produkt nach einem Faktor auflösen.", ["Gleichung nach einem Faktor umstellen", "Quotient umstellen und rechnen", "Mit Einheitenprobe prüfen"], "wahl, ggfra"),
  ],
};

const abschnitt22: Section = {
  id: "phy8-2-2",
  number: "2.2",
  title: "Einfache Bewegungen (gleichförmig)",
  blocks: [
    b("bew-gleichfoermig-erkennen", "Gleichförmige Bewegung erkennen", "Gleiche Wege in gleichen Zeiten bedeuten konstante Geschwindigkeit.", ["Messreihen vergleichen", "Zuwächse berechnen und beurteilen", "Alltagsbewegungen einordnen"], "wahl, tabelle"),
    b("bew-geschw-berechnen", "Geschwindigkeit berechnen", "v = s/t aus Weg und Zeit bestimmen.", ["Weg in m, Zeit in s", "Weg in km, Zeit in h", "Zeit erst umrechnen"], "ggfra"),
    b("bew-weg-zeit-berechnen", "Weg berechnen", "Den Weg aus Geschwindigkeit und Zeit bestimmen.", ["Weg berechnen", "Zeit erst umrechnen", "Zwei Größen umrechnen"], "ggfra, formel-umstellen"),
    b("bew-zeit-berechnen", "Zeit berechnen", "t = s/v mit Umrechnung der Einheiten.", ["Weg in km, Zeit in h", "Weg in m, Zeit in s", "Weg erst umrechnen"], "ggfra"),
    b("bew-kmh-ms", "km/h und m/s umrechnen", "Der Faktor 3,6 verbindet beide Einheiten.", ["km/h in m/s", "Beide Richtungen, runden", "Geschwindigkeiten vergleichen"], "einheit-umrechnen"),
    b("bew-durchschnitt", "Durchschnittsgeschwindigkeit", "Gesamtweg durch Gesamtzeit, nicht der Mittelwert der Geschwindigkeiten.", ["Fahrt mit Pause", "Zwei Teilstrecken", "Fehlvorstellung Mittelwert widerlegen"], "ggfra, wahl"),
    b("bew-begegnung", "Zwei Bewegungen vergleichen", "Begegnung und Überholung aus Weg und Geschwindigkeit.", ["Schneller oder langsamer", "Treffpunkt berechnen", "Überholvorgang"], "ggfra, tabelle"),
  ],
};

const abschnitt23: Section = {
  id: "phy8-2-3",
  number: "2.3",
  title: "Auswerten einer Messreihe",
  blocks: [
    b("mess-tabelle-anlegen", "Messtabelle anlegen", "Eine Messtabelle hat Spaltenköpfe mit Größe und Einheit. Du legst sie an und füllst sie.", ["Tabelle mit vorgegebenen Köpfen füllen", "Spaltenköpfe selbst setzen", "Fehlerhafte Tabelle verbessern"], "tabelle, messwerte-auswerten"),
    b("mess-achsen-skalieren", "Achsen zweckmäßig skalieren", "Wertebereich, Schrittweite und Beschriftung sorgen dafür, dass alle Werte gut in das Diagramm passen.", ["Passende Skalierung wählen", "Achse selbst einteilen", "Platz ausnutzen und falsche Skalierung begründen"], "diagramm-zeichnen, wahl"),
    b("mess-punkte-eintragen", "Messpunkte eintragen", "Du überträgst Messwerte als Punkte in ein Diagramm.", ["Vier Messwerte als Punkte eintragen", "Dezimalzahlen zwischen den Skalenstrichen eintragen", "Ausreißer in einer Messreihe erkennen"], "diagramm-zeichnen, koord-punkte"),
    b("mess-ausgleichsgerade", "Messwerte auswerten", "Punkte eintragen, Ausgleichsgerade legen und Zusammenhang deuten.", ["Zusammenhang und Gerade", "Mit streuenden Messwerten", "Punkte selbst eintragen"], "messwerte-auswerten, diagramm-zeichnen"),
    b("mess-steigung", "Steigung bestimmen", "Steigungsdreieck ablesen und die Steigung mit Einheit deuten.", ["Steigung aus dem Dreieck", "Unterschied selbst ablesen", "Zwei Abschnitte"], "steigung-flaeche"),
    b("mess-proportional", "Proportionale Zusammenhänge erkennen", "Doppelt so viel gehört zu doppelt so viel, und der Quotient bleibt gleich.", ["Tabelle durch Verdoppeln und Halbieren ergänzen", "Quotienten vergleichen", "Proportional und antiproportional unterscheiden"], "tabelle, wahl"),
  ],
};

const abschnitt24: Section = {
  id: "phy8-2-4",
  number: "2.4",
  title: "t-s- und t-v-Diagramme",
  blocks: [
    b("ts-diagramm-lesen", "t-s-Diagramm lesen", "Weg zu einer Zeit ablesen, Pausen und Rückweg erkennen.", ["Weg ablesen", "Zeit und Pause ablesen", "Hin- und Rückweg"], "steigung-flaeche, diagramm-lesen"),
    b("ts-steigung-geschwindigkeit", "Steigung ist die Geschwindigkeit", "Im t-s-Diagramm ist die Steigung die Geschwindigkeit: Je steiler, desto schneller.", ["Zwei Geraden vergleichen", "Geschwindigkeit aus dem Steigungsdreieck bestimmen", "Geschwindigkeit je Abschnitt und im Durchschnitt"], "steigung-flaeche"),
    b("ts-geschichte", "Diagramm und Geschichte zuordnen", "Ein t-s-Diagramm erzählt eine Bewegung. Du übersetzt zwischen Verlauf und Worten.", ["Geschichte zum Diagramm wählen", "Abschnitte beschreiben", "Fehler in einer Geschichte zum Diagramm finden"], "zuordnen, wahl"),
    b("ts-diagramm-zeichnen", "t-s-Diagramm zeichnen", "Aus einer Tabelle oder einer Geschichte zeichnest du ein t-s-Diagramm.", ["Bewegung mit gleicher Geschwindigkeit aus einer Tabelle", "Zwei Abschnitte mit Pause", "Hinweg und Rückweg mit eigener Skalierung"], "diagramm-zeichnen"),
    b("ts-tv-gleichfoermig", "t-v-Diagramm und Fläche", "Die Fläche unter der Geraden ist der Weg.", ["Geschwindigkeit ablesen", "Weg als Fläche", "Diagramme zuordnen"], "steigung-flaeche"),
    b("ts-diagramm-umwandeln", "t-s- und t-v-Diagramm umwandeln", "Aus den Abschnitten eines t-s-Diagramms entsteht das t-v-Diagramm.", ["Ein Abschnitt", "Zwei Abschnitte mit Pause", "Hinweg und Rückweg mit dem Betrag der Geschwindigkeit"], "diagramm-umwandeln"),
    b("ts-geschwindigkeitskontrolle", "Geschwindigkeitskontrollen", "Aus Messstrecke und Zeit bestimmst du die Durchschnittsgeschwindigkeit und prüfst das Tempolimit.", ["Geschwindigkeit zwischen zwei Messpunkten", "Tempolimit überschritten oder nicht", "Kürzeste erlaubte Zeit bestimmen"], "ggfra, einheit-umrechnen"),
  ],
};

const abschnitt25: Section = {
  id: "phy8-2-5",
  number: "2.5",
  title: "Die beschleunigte Bewegung",
  blocks: [
    b("beschl-erkennen", "Beschleunigte Bewegung erkennen", "Die Geschwindigkeit nimmt zu, nimmt ab oder bleibt gleich.", ["Messwerte und Alltag einordnen", "Diagramm Abschnitt für Abschnitt", "Geschichte und Diagramm zuordnen"], "wahl"),
    b("beschl-steigung", "Beschleunigung aus dem t-v-Diagramm", "Die Steigung im t-v-Diagramm ist die Beschleunigung.", ["Am Steigungsdreieck ablesen und die Zahl deuten", "Zuerst die Einheit der Geschwindigkeit umrechnen", "Zwei Fahrzeuge vergleichen"], "steigung-flaeche, ggfra"),
    b("beschl-v-berechnen", "Geschwindigkeit nach der Zeit", "Bei gleichmäßiger Beschleunigung wächst die Geschwindigkeit linear mit der Zeit.", ["Aus Beschleunigung und Zeit", "Zeit oder Beschleunigung gesucht", "Mit Anfangsgeschwindigkeit"], "formel-umstellen, ggfra"),
    b("beschl-weg-flaeche", "Weg als Fläche im t-v-Diagramm", "Die Fläche unter dem t-v-Diagramm ist der zurückgelegte Weg.", ["Dreieck beim Anfahren", "Rechteck und Dreieck", "Bremsweg aus dem Diagramm"], "steigung-flaeche"),
    b("beschl-diagramme-umwandeln", "Bewegungsdiagramme zuordnen", "t-s-, t-v- und t-a-Diagramm zeigen dieselbe Bewegung auf verschiedene Weise.", ["t-v und t-a bei gleicher Beschleunigung", "Diagramme zuordnen und das unpassende finden", "Anfahren, Fahren und Bremsen in Abschnitten"], "diagramm-umwandeln, zuordnen"),
  ],
};

export const physik8: Book = {
  id: "physik-8",
  title: "Physik 8",
  grade: 8,
  chapters: [
    {
      id: "phy8-2",
      entwurf: true,
      number: "2",
      title: "Bewegung und Masse",
      sections: [abschnitt21, abschnitt22, abschnitt23, abschnitt24, abschnitt25],
    },
    {
      id: "phy8-3",
      entwurf: true,
      number: "3",
      title: "Masse und Kraft",
      sections: [abschnitt31, abschnitt32, abschnitt33, abschnitt34, abschnitt35, abschnitt36, abschnitt37, abschnitt38],
    },
    {
      id: "phy8-5",
      entwurf: true,
      number: "5",
      title: "Elektrik 1b",
      sections: [abschnitt51, abschnitt52, abschnitt53, abschnitt54],
    },
  ],
};
