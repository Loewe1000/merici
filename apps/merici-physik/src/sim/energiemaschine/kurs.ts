// Zwei Kurse zum Lernspiel „Energiemaschine“ (spiel/, Oberfläche ../kursui/SpielAnsicht.tsx): eine Maschine bauen, laufen lassen und ihr Energieflussdiagramm beschriften.
//   KURS_KETTEN: ohne Umgebung. Es geht nur um die Kette und die Energiearten; passt zum Abschnitt „Energieflussdiagramme und Ketten“.
//   KURS_UMGEBUNG: mit Umgebung. Jedes Gerät gibt unterwegs Energie ab, das Diagramm bekommt abknickende Pfeile; passt nach „Energie an die Umgebung“.
// Vier Erklär-Level (Bilder: erklaer.tsx) führen ein, was die Spiel-Level danach verlangen.
// Die Aufgaben stehen im Spiel (spiel/levels16.js). Seine eigene Zählung (1 bis 25) gilt hier nicht: Reihenfolge und Umgebung bestimmt diese Datei.
import type { ErklaerLevel, KursDef, SpielLevel } from "../kern/kurs";

const level = (umgebung: boolean) => (id: string, spielLevel: string, titel: string, lernziel: string, mehr: Partial<SpielLevel> = {}): SpielLevel => ({ art: "spiel", id, spielLevel, titel, lernziel, umgebung, ...mehr });
const ohne = level(false), mit = level(true);

const DIAGRAMM: ErklaerLevel = {
  art: "erklaeren",
  id: "em-e-diagramm",
  titel: "So liest du ein Energieflussdiagramm",
  anknuepfung: "Gleich baust du Maschinen. Zu jeder gehört ein Diagramm, das zeigt, wie die Energie durch sie hindurchgeht.",
  lernziel: "Du erklärst, was Kästchen, Pfeile und doppelte Rahmen in einem Energieflussdiagramm bedeuten.",
  bloecke: [
    { typ: "text", text: "Eine Handkurbel treibt einen Generator an, und der bringt eine Lampe zum Leuchten. Baue das Diagramm dazu Schritt für Schritt auf." },
    { typ: "bild", bild: "em-diagramm-aufbau", unterschrift: "Tippe die vier Schritte der Reihe nach an." },
    { typ: "text", text: "Ein Gerät wie der Generator heißt **Energiewandler**: Er nimmt eine Energieart auf und gibt eine andere ab." },
    { typ: "merke", text: "**Kästchen:** ein Gerät. **Pfeil:** Energie, die weitergegeben wird, mit ihrer Energieart. **Doppelter Rahmen:** ein Energiespeicher." },
  ],
  fragen: [
    { frage: "Vom Generator führt ein Pfeil zur Lampe. Was schreibst du an diesen Pfeil?", optionen: ["elektrisch", "Bewegung", "Strahlung"], richtig: 0, erklaerung: "An den Pfeil kommt die Energieart, die das Gerät davor abgibt. Der Generator gibt elektrische Energie ab." },
    { frage: "Ein Kästchen hat einen doppelten Rahmen. Was heißt das?", optionen: ["Das Gerät ist ein Energiespeicher.", "Das Gerät kommt zweimal vor.", "Das Gerät ist das Ziel der Kette."], richtig: 0, erklaerung: "Der doppelte Rahmen steht für gespeicherte Energie. Darunter steht, welche Energieart es ist." },
  ],
};

const HOEHE_BEWEGUNG: ErklaerLevel = {
  art: "erklaeren",
  id: "em-e-murmel",
  titel: "Höhenenergie und Bewegungsenergie",
  anknuepfung: "In den nächsten Maschinen gibt eine Murmel die Energie weiter. Woher hat sie die?",
  lernziel: "Du beschreibst, wie aus Höhenenergie Bewegungsenergie wird.",
  bloecke: [
    { typ: "text", text: "Je höher die Murmel liegt, desto mehr **Höhenenergie** hat sie. Je schneller sie ist, desto mehr **Bewegungsenergie** hat sie." },
    { typ: "bild", bild: "em-murmelbahn", unterschrift: "Ohne Umgebung gerechnet: Beide Säulen sind zusammen immer gleich hoch." },
    { typ: "text", text: "Trifft die Murmel eine Glocke oder ein Schaufelrad, gibt sie Bewegungsenergie weiter. Im Diagramm hat sie einen doppelten Rahmen, denn oben auf der Bahn ist Höhenenergie gespeichert." },
    { typ: "merke", text: "Wird die Murmel **gehoben**, nimmt ihre Höhenenergie zu. Rollt oder fällt sie **hinunter**, wird Höhenenergie zu Bewegungsenergie." },
  ],
  fragen: [
    { frage: "Die Murmel ist den halben Hang hinuntergerollt. Welche Energie hat sie?", optionen: ["Höhen- und Bewegungsenergie", "nur noch Höhenenergie", "nur noch Bewegungsenergie"], richtig: 0, erklaerung: "Sie liegt noch höher als das Ende der Bahn und bewegt sich schon. Also hat sie beides." },
  ],
};

const UMGEBUNG: ErklaerLevel = {
  art: "erklaeren",
  id: "em-e-umgebung",
  titel: "Wohin der abknickende Pfeil führt",
  anknuepfung: "Bisher ging es nur um die Kette von der Quelle zum Ziel. Echte Geräte werden aber warm.",
  lernziel: "Du erklärst, warum Geräte Energie an die Umgebung abgeben und wie das Diagramm das zeigt.",
  bloecke: [
    { typ: "text", text: "Fass nach dem Fahren an die Bremse deines Fahrrads: Sie ist warm. So ähnlich ist es in jeder Maschine. Durch Reibung und durch den Strom in den Kabeln werden Geräte warm und erwärmen die Luft um sie herum." },
    { typ: "bild", bild: "em-pfeil-umgebung", unterschrift: "Schalte die Umgebung dazu." },
    { typ: "text", text: "Der abknickende Pfeil zeigt diese thermische Energie. Für die Maschine ist sie nicht mehr nutzbar, aber sie ist noch da: Die Umgebung ist ein klein wenig wärmer geworden." },
    { typ: "merke", text: "**Energie geht nie verloren.** Ein Gerät gibt genauso viel Energie ab, wie es aufnimmt, solange es nichts speichert: einen Teil an das nächste Gerät, den Rest an die Umgebung." },
  ],
  fragen: [
    { frage: "Eine Lampe leuchtet und wird dabei warm. Wo bleibt die elektrische Energie, die sie aufnimmt?", optionen: ["Sie wird zu Strahlung und zu thermischer Energie.", "Sie wird verbraucht und ist danach weg.", "Sie bleibt in der Lampe gespeichert."], richtig: 0, erklaerung: "Energie verschwindet nicht. Die Lampe gibt sie als Strahlung und als thermische Energie ab." },
  ],
};

const SPEICHER: ErklaerLevel = {
  art: "erklaeren",
  id: "em-e-speicher",
  titel: "Speicher oder Wandler?",
  anknuepfung: "Die nächsten Maschinen sollen auch dann laufen, wenn die Quelle gerade nichts liefert.",
  lernziel: "Du unterscheidest Energiespeicher und Energiewandler.",
  bloecke: [
    { typ: "text", text: "Ein **Wandler** gibt Energie sofort weiter. Ein **Speicher** hebt sie auf und gibt sie erst später ab. Vergleiche die Geräte." },
    { typ: "bild", bild: "em-speicher-oder-wandler", unterschrift: "Der doppelte Rahmen verrät den Speicher." },
    { typ: "text", text: "Oft ändert sich beim Speichern die Energieart. In den Akku geht elektrische Energie hinein, gespeichert ist chemische Energie." },
    { typ: "merke", text: "Unter dem doppelten Rahmen steht die **gespeicherte** Energieart. An den Pfeilen stehen die Energiearten, die hinein- und herausgehen." },
  ],
  fragen: [
    { frage: "Die Sonne geht unter. Welches Gerät kann die Lampe trotzdem noch eine Weile versorgen?", optionen: ["ein geladener Akku", "eine Solarzelle", "ein Generator ohne Antrieb"], richtig: 0, erklaerung: "Nur der Akku hat Energie gespeichert. Solarzelle und Generator sind Wandler, sie brauchen ständig Nachschub." },
  ],
};

export const KURS_KETTEN: KursDef = {
  beschreibung: "Baue Maschinen, in denen Energie von Gerät zu Gerät weitergegeben wird. Läuft deine Maschine, beschriftest du ihr Energieflussdiagramm.",
  kapitel: [
    {
      id: "em-erste-ketten", uebung: "phy7-energie-ketten", titel: "Erste Ketten",
      lernziel: "Du baust Energieübertragungsketten aus Quelle, Wandlern und Ziel und nennst die Energieart an jedem Pfeil.",
      frage: "Wie kommt Energie von der Quelle bis zum Ziel?",
      fazit: "Ein Energiewandler nimmt eine Energieart auf und gibt eine andere weiter. Zwei Geräte passen nur zusammen, wenn das zweite die Energieart aufnimmt, die das erste abgibt.",
      level: [
        DIAGRAMM,
        ohne("em-licht-aus-muskelkraft", "werkstatt-1", "Licht aus Muskelkraft", "Du findest den Wandler zwischen Kurbel und Lampe."),
        ohne("em-wind", "lernen-2-strom-macht-bewegung", "Wind setzt etwas in Bewegung", "Du überträgst Bewegungsenergie mit einem Luftstrom."),
        ohne("em-sonnenlicht", "werkstatt-3", "Sonnenlicht treibt an", "Du baust eine Kette, die mit Strahlungsenergie beginnt."),
        ohne("em-warmes-wasser", "lernen-4-wasser-wird-warm", "Warmes Wasser aus Muskelkraft", "Du baust eine Kette, an deren Ende thermische Energie steht."),
      ],
    },
    {
      id: "em-murmel", uebung: "phy7-energie-arten", titel: "Die Murmel trägt Energie",
      lernziel: "Du überträgst Energie mit einer rollenden, fallenden oder gehobenen Murmel.",
      frage: "Kann auch eine Murmel Energie weitergeben?",
      fazit: "Eine gehobene Murmel hat Höhenenergie. Rollt oder fällt sie, wird daraus Bewegungsenergie, und beim Stoß gibt sie Energie an das nächste Gerät weiter.",
      level: [
        HOEHE_BEWEGUNG,
        ohne("em-stoss-macht-musik", "lernen-5-strom-wird-h-rbar", "Ein Stoß macht Musik", "Du nutzt die Bewegungsenergie einer fallenden Murmel."),
        ohne("em-murmel-trifft", "werkstatt-5", "Die Murmel trifft", "Du planst eine Bahn, auf der die Murmel ihr Ziel erreicht."),
        ohne("em-heben-rollen", "werkstatt-6", "Heben, rollen, antreiben", "Du verfolgst die Energie über Höhenenergie und Bewegungsenergie."),
      ],
    },
    {
      id: "em-wind-licht-wasser", uebung: "phy7-energie-wandler", titel: "Wind, Licht und Wasser",
      lernziel: "Du überträgst Energie auch ohne Kabel: mit Luft, Licht und Wasser.",
      frage: "Welche Wege gibt es, wenn kein Kabel liegt?",
      fazit: "Luft, Licht und Wasser können Energie weitergeben. Gehobenes Wasser im Tank ist außerdem ein Energiespeicher: Es liefert später Energie, wenn du sie brauchst.",
      level: [
        ohne("em-wind-macht-musik", "werkstatt-4", "Wind macht Musik", "Du erzeugst einen Luftstrom und wandelst seine Bewegungsenergie wieder um."),
        ohne("em-kerzenkraft", "lernen-13-kerzenkraft", "Kerzenkraft", "Du nutzt aufsteigende warme Luft als Antrieb."),
        ohne("em-licht-statt-kabel", "werkstatt-2", "Mit Licht statt Kabel", "Du überträgst Energie mit Licht."),
        ohne("em-wasser-nach-oben", "lernen-15-wasser-nach-oben", "Wasser nach oben", "Du speicherst Höhenenergie in einem Wassertank."),
        ohne("em-wasser-arbeitet", "lernen-16-gespeichertes-wasser-arbeitet", "Gespeichertes Wasser arbeitet", "Du nutzt die gespeicherte Höhenenergie des Wassers."),
      ],
    },
  ],
};

export const KURS_UMGEBUNG: KursDef = {
  beschreibung: "Jetzt gehört die Umgebung dazu: Jedes Gerät gibt einen Teil der Energie an sie ab. Du baust größere Maschinen, speicherst Energie und findest eigene Wege.",
  kapitel: [
    {
      id: "em-wohin", uebung: "phy7-energie-umgebung", titel: "Wohin geht die Energie?",
      lernziel: "Du erklärst, dass jedes Gerät einen Teil der Energie an die Umgebung abgibt, und zeichnest das ins Diagramm ein.",
      frage: "Warum kommt am Ende weniger Energie an, als am Anfang da war?",
      fazit: "An jeder Station geht ein Teil der Energie als thermische Energie in die Umgebung. Sie ist nicht verschwunden, aber für deine Maschine nicht mehr nutzbar.",
      level: [
        UMGEBUNG,
        mit("em-spannen-bremsen", "lernen-8-gebremst-ins-ziel", "Spannen und bremsen", "Du erkennst beim Bremsen, dass die Bewegungsenergie der Murmel in die Umgebung geht."),
        mit("em-feder-schiesst", "werkstatt-7", "Die Feder schießt", "Du nutzt Spannenergie als Zwischenschritt."),
        mit("em-wieder-nach-oben", "lernen-10-wieder-nach-oben", "Wieder nach oben", "Du planst eine Bahn mit genug Höhe, damit die Murmel ankommt."),
        mit("em-wie-tief", "lernen-11-wie-tief-muss-sie-fallen-", "Wie tief muss sie fallen?", "Du findest heraus: Je größer die Fallhöhe ist, desto länger leuchtet die Lampe."),
      ],
    },
    {
      id: "em-speichern", uebung: "phy7-energie-wandler", titel: "Energie speichern",
      lernziel: "Du baust Maschinen mit Speichern, die Energie für später aufheben.",
      frage: "Wie leuchtet die Lampe auch dann, wenn die Quelle gerade nichts liefert?",
      fazit: "Wassertank, Akku und gespannte Feder speichern Energie. Eine Maschine mit Speicher kann weiterlaufen, wenn die Quelle ausfällt, aber nur, bis der Vorrat verbraucht ist.",
      level: [
        SPEICHER,
        mit("em-wasser-in-bewegung", "lernen-17-wasser-in-bewegung-halten", "Wasser in Bewegung halten", "Du hältst einen Speicher gefüllt, während er Energie abgibt."),
        mit("em-licht-fuer-den-abend", "lernen-18-der-vorrat-reicht-noch", "Licht für den Abend", "Du speicherst Energie der Sonne als Höhenenergie."),
        mit("em-solarleuchte", "lernen-19-warme-luft-macht-licht", "Die Solarleuchte", "Du lädst erst einen Akku und nutzt ihn dann."),
        mit("em-eine-murmel-zwei-antriebe", "lernen-20-ein-sto-spannt-die-feder", "Eine Murmel, zwei Antriebe", "Du gibst einer Murmel neue Energie aus einer Feder."),
      ],
    },
    {
      id: "em-eigene-wege", uebung: "phy7-energie-ketten", titel: "Eigene Wege",
      lernziel: "Du planst Maschinen selbst und findest einen eigenen Weg von der Quelle zum Ziel.",
      frage: "Welchen Weg wählst du?",
      fazit: "Oft führen mehrere Ketten zum selben Ziel. Je mehr Stationen eine Kette hat, desto mehr Energie geht unterwegs in die Umgebung.",
      level: [
        mit("em-heisses-wasser", "lernen-21-warmes-wasser-aus-muskelkraft", "Heißes Wasser aus Sonnenlicht", "Du wählst selbst einen Weg zur thermischen Energie."),
        mit("em-kerze-laeutet", "lernen-22-kerze-l-utet", "Kerze läutet", "Du planst eine lange Kette mit mehreren Wandlern."),
        mit("em-immer-wieder", "lernen-23-immer-wieder-klingeln", "Immer wieder klingeln", "Du baust einen Kreislauf, der ständig neue Energie braucht."),
        mit("em-runde-fuer-runde", "lernen-24-geht-das-einfacher-", "Runde für Runde aufladen", "Du sammelst viele kleine Energiemengen in einem Akku."),
        mit("em-eigene-maschine", "lernen-25-eure-energiemaschine", "Eure Energiemaschine", "Du entwirfst eine eigene Maschine und beschriftest ihr Diagramm.", { zusatz: true }),
      ],
    },
  ],
};
