// Physik 5, Kapitel 2 „Stromkreise“, Teil 3: Schaltungen im Alltag, Schalter und Taster, Quellen mit Spannungsangabe, Schutz, bestimmungsgemäßer Gebrauch,
// Elektromagnete im Alltag (Abschnitte 2.4 bis 2.7 des Katalogs). Rein qualitativ: Spannungsangaben werden nur abgelesen und zugeordnet.
import type { BlockDef, Content, Level, Rng, StromQuelleArt } from "../types";
import { QUELLEN } from "../physik/strombild";
import { aufgabe, block, einName, elektromagnetBild, koerbe, ordnenGemischt, pick, sample, shuffled, step, vorhersageSchritte, wahl, type Falsch, type Gen, type KorbKarte } from "./phy5-kit";
import { sb, zuordnenMit } from "./phy5-strom-bild";

type Frage = { frage: string; richtig: string; falsch: Falsch[]; hint: string };
const frageStep = (rng: Rng, f: Frage) => step(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig);
const quelleKarte = (q: StromQuelleArt, wert = false): Content => sb({ art: "quelle", quelle: q, wert }, "");

// ---------------------------------------------------------------------------
// 2.4 stromkreis-alltag-schaltung

const REIHE_ = 0, PARALLEL_ = 1;
const ALLTAG_KARTEN: KorbKarte[] = [
  { text: "alte Lichterkette, bei der alle Lampen ausgehen, wenn eine kaputt ist", korb: REIHE_ }, { text: "Heckenschere, die nur läuft, wenn beide Griffschalter gedrückt sind", korb: REIHE_ },
  { text: "Presse, die nur startet, wenn beide Hände an den Tastern liegen", korb: REIHE_ }, { text: "Spielzeugzug, der nur fährt, wenn Schalter und Sicherheitsriegel beide geschlossen sind", korb: REIHE_ }, { text: "Waschmaschine, die nur startet, wenn die Tür zu ist und der Knopf gedrückt wird", korb: REIHE_ },
  { text: "Steckdosenleiste", korb: PARALLEL_ }, { text: "Lampen und Steckdosen im Haus", korb: PARALLEL_ }, { text: "Scheinwerfer und Rücklicht am Auto", korb: PARALLEL_ }, { text: "Vorder- und Rücklicht am Fahrrad", korb: PARALLEL_ },
  { text: "Lichterkette, bei der die anderen Lampen weiterleuchten, wenn eine ausfällt", korb: PARALLEL_ }, { text: "Deckenleuchte mit drei Lampen, die einzeln ausfallen können", korb: PARALLEL_ },
];
const ALLTAG_FEHLER: Record<string, string> = {
  Steckdosenleiste: "Was passiert mit den anderen Geräten, wenn du eines ausschaltest?",
  "Lampen und Steckdosen im Haus": "Was passiert mit den anderen Geräten im Haus, wenn eines ausgeschaltet wird?",
  "alte Lichterkette, bei der alle Lampen ausgehen, wenn eine kaputt ist": "Wie viele Wege hat der Strom durch die Lampen dieser Lichterkette?",
  "Heckenschere, die nur läuft, wenn beide Griffschalter gedrückt sind": "Wie viele Schalter müssen geschlossen sein, damit der Motor läuft?",
  "Scheinwerfer und Rücklicht am Auto": "Was passiert mit dem Rücklicht, wenn ein Scheinwerfer ausfällt?",
  "Lichterkette, bei der die anderen Lampen weiterleuchten, wenn eine ausfällt": "Teilen sich die Lampen einen Weg, wenn die anderen trotz einer kaputten Lampe leuchten?",
  "Presse, die nur startet, wenn beide Hände an den Tastern liegen": "Wie viele Taster müssen gedrückt sein, damit die Presse startet?",
  "Spielzeugzug, der nur fährt, wenn Schalter und Sicherheitsriegel beide geschlossen sind": "Wie viele Bedingungen müssen gleichzeitig erfüllt sein, damit der Zug fährt?",
  "Waschmaschine, die nur startet, wenn die Tür zu ist und der Knopf gedrückt wird": "Wie viele Bedingungen müssen gleichzeitig erfüllt sein, damit die Waschmaschine startet?",
  "Vorder- und Rücklicht am Fahrrad": "Was passiert mit dem Rücklicht, wenn das Vorderlicht ausfällt?",
  "Deckenleuchte mit drei Lampen, die einzeln ausfallen können": "Hat jede der drei Lampen ihren eigenen Weg oder teilen sich alle einen?",
};
const ALLTAG_GRUENDE: Frage[] = [
  { frage: "Warum sind die Lampen und Steckdosen im Haus parallel geschaltet?", richtig: "Jedes Gerät hat seinen eigenen Weg und lässt sich einzeln ausschalten.", falsch: [{ text: "Die Geräte teilen sich den Strom, deshalb laufen alle.", grund: "Was geschieht mit den anderen Geräten, wenn du ein Gerät ausschaltest?" }, { text: "Weil dann mehr Strom durch jedes Gerät fließt.", grund: "Hilft mehr Strom dabei, ein einzelnes Gerät auszuschalten?" }], hint: "Was soll passieren, wenn du das Licht im Wohnzimmer ausmachst?" },
  { frage: "Warum hat ein Auto die Scheinwerfer parallel geschaltet?", richtig: "Fällt eine Lampe aus, brennt die andere weiter.", falsch: [{ text: "Die Lampen werden dann heller, weil sie sich verbinden.", grund: "Wird eine Lampe heller, nur weil es noch einen zweiten Weg gibt?" }, { text: "Beide Lampen gehen aus, wenn eine ausfällt, das ist sicherer.", grund: "Wäre es sicher, wenn nachts beide Lampen ausgehen, sobald eine ausfällt?" }], hint: "Was ist bei der Fahrt in der Nacht wichtig?" },
  { frage: "Warum liegen die Schalter einer Heckenschere in Reihe?", richtig: "Der Motor läuft nur, wenn beide Schalter gedrückt sind.", falsch: [{ text: "Der Motor läuft, sobald ein Schalter gedrückt ist.", grund: "Soll die Heckenschere laufen, wenn nur eine Hand am Griff ist?" }, { text: "Zwei Schalter in Reihe machen den Motor stärker.", grund: "Macht ein Schalter den Motor stärker, oder öffnet und schließt er nur den Weg?" }], hint: "Beide Hände sollen an den Griffen sein." },
  { frage: "Warum gehen bei der alten Lichterkette alle Lampen aus, wenn eine kaputt ist?", richtig: "Die Lampen liegen in Reihe, der Stromkreis ist unterbrochen.", falsch: [{ text: "Die Lampen sind parallel geschaltet und teilen sich den Strom.", grund: "Leuchten bei parallelen Lampen die anderen weiter, wenn eine ausfällt? Wie war es bei dieser Lichterkette?" }, { text: "Die kaputte Lampe schluckt den ganzen Strom.", grund: "Wie viele Wege hat der Strom bei dieser Lichterkette?" }], hint: "Ein einziger Weg für den Strom." },
  { frage: "Warum bleibt der Fernseher an, wenn du im Zimmer das Licht ausmachst?", richtig: "Beide Geräte liegen parallel, jedes hat seinen eigenen Weg.", falsch: [{ text: "Der Fernseher liegt in Reihe mit dem Licht.", grund: "Was würde mit dem Fernseher geschehen, wenn er mit dem Licht in Reihe läge? Und was geschieht wirklich?" }, { text: "Der Fernseher bekommt den Strom dann vom Licht zurück.", grund: "Woher bekommt der Fernseher seinen Strom: vom Licht oder aus dem Netz?" }], hint: "Was hängt unabhängig voneinander am Netz?" },
  { frage: "Warum haben moderne Lichterketten die Lampen parallel?", richtig: "Fällt eine Lampe aus, leuchten die anderen weiter.", falsch: [{ text: "Parallel geschaltete Lampen fallen nie aus.", grund: "Kann eine Lampe nicht kaputtgehen, nur weil sie parallel geschaltet ist?" }, { text: "Die Lampen leuchten dann abwechselnd, das spart Energie.", grund: "Leuchten Lampen in einer Parallelschaltung abwechselnd oder gleichzeitig?" }], hint: "Was ärgert dich bei der alten Lichterkette?" },
  { frage: "Warum sind die Geräte an einer Steckdosenleiste parallel angeschlossen?", richtig: "Jedes Gerät läuft unabhängig von den anderen.", falsch: [{ text: "Es kann immer nur ein Gerät auf einmal laufen.", grund: "Können an einer Steckdosenleiste mehrere Geräte zugleich laufen?" }, { text: "Der Strom wird bei jedem Gerät kleiner.", grund: "Wird ein Gerät schwächer, nur weil ein anderes Gerät am Netz hängt?" }], hint: "Jedes Gerät soll auch allein laufen." },
  { frage: "Warum ist die Fahrradbeleuchtung vorn und hinten parallel geschaltet?", richtig: "Beide Lampen leuchten unabhängig voneinander.", falsch: [{ text: "Das Rücklicht leuchtet nur, wenn das Vorderlicht leuchtet.", grund: "Leuchtet das Rücklicht auch, wenn das Vorderlicht kaputt ist?" }, { text: "Das Fahrrad fährt dadurch leichter.", grund: "Ändert die Schaltung der Lampen etwas daran, wie leicht das Fahrrad fährt?" }], hint: "Eine kaputte Lampe soll die andere nicht ausschalten." },
  { frage: "Warum liegt der Schalter einer Zimmerlampe in Reihe mit der Lampe?", richtig: "Er öffnet und schließt den Weg des Stroms durch die Lampe.", falsch: [{ text: "Er macht die Lampe heller, sobald er geschlossen ist.", grund: "Wird eine Lampe heller, nur weil ein Schalter geschlossen ist?" }, { text: "Er verbindet die Lampe mit allen anderen Lampen im Haus.", grund: "Was tut ein Schalter mit dem Weg des Stroms: Verbindet er Lampen oder gibt er den Weg frei?" }], hint: "Was passiert mit dem Weg des Stroms, wenn du den Schalter umlegst?" },
  { frage: "Warum startet eine Waschmaschine nur, wenn die Tür zu ist und der Knopf gedrückt wird?", richtig: "Beide Schalter liegen in Reihe und müssen geschlossen sein.", falsch: [{ text: "Die Schalter liegen parallel, ein geschlossener Schalter genügt.", grund: "Würde die Maschine bei parallelen Schaltern auch mit offener Tür starten?" }, { text: "Mit zwei Schaltern läuft die Maschine schneller.", grund: "Ändert die Zahl der Schalter etwas an der Geschwindigkeit des Motors?" }], hint: "Wie viele Bedingungen müssen gleichzeitig erfüllt sein?" },
  { frage: "Warum sind die drei Lampen einer Deckenleuchte parallel geschaltet?", richtig: "Jede Lampe kann einzeln ausfallen, die anderen leuchten weiter.", falsch: [{ text: "Dann leuchtet immer nur eine Lampe auf einmal.", grund: "Leuchten bei einer Parallelschaltung alle Lampen zugleich oder nur eine?" }, { text: "Die Lampen teilen sich einen Weg und gehen zusammen aus.", grund: "Wie viele Wege hat der Strom, wenn eine Lampe allein ausfallen kann?" }], hint: "Was soll mit den anderen Lampen geschehen, wenn eine kaputtgeht?" },
  { frage: "Warum haben Scheinwerfer und Rücklicht am Auto je einen eigenen Weg zur Batterie?", richtig: "Fällt ein Licht aus, bleibt das andere an.", falsch: [{ text: "Die Lampen machen sich dann gegenseitig heller.", grund: "Wird eine Lampe heller, weil eine zweite daneben leuchtet?" }, { text: "Das Auto braucht dann keine Batterie mehr.", grund: "Woher käme der Strom für die Lampen, wenn es keine Batterie gäbe?" }], hint: "Was ist bei einer Nachtfahrt wichtig?" },
  { frage: "Warum liegen bei einer Presse die beiden Taster in Reihe?", richtig: "Sie startet nur, wenn beide Hände an den Tastern sind.", falsch: [{ text: "Sie startet schon, wenn nur ein Taster gedrückt ist.", grund: "Wie viele Taster müssen geschlossen sein, wenn sie in einem Weg liegen?" }, { text: "Dann braucht die Presse weniger Strom.", grund: "Ändert die Reihenfolge der Taster etwas daran, wie viel Strom die Presse braucht?" }], hint: "Wo sollen die Hände der Person sein, während die Presse arbeitet?" },
];
const ABWAEGEN_KARTEN: KorbKarte[] = [
  { text: "Fällt ein Gerät aus, gehen alle aus.", korb: REIHE_ }, { text: "Es genügt wenig Leitung.", korb: REIHE_ }, { text: "Eine unterbrochene Stelle legt den ganzen Stromkreis still.", korb: REIHE_ }, { text: "Alle Teile liegen hintereinander, es gibt nur einen Weg.", korb: REIHE_ },
  { text: "Jedes Gerät lässt sich einzeln schalten.", korb: PARALLEL_ }, { text: "Fällt ein Gerät aus, laufen die anderen weiter.", korb: PARALLEL_ }, { text: "Man braucht mehr Leitungen.", korb: PARALLEL_ }, { text: "Jedes Gerät hat seinen eigenen Stromkreis.", korb: PARALLEL_ },
];
const ABWAEGEN_FEHLER: Record<string, string> = {
  "Fällt ein Gerät aus, gehen alle aus.": "Wie viele Wege hat der Strom, wenn ein Gerät ausfällt und alle ausgehen?",
  "Fällt ein Gerät aus, laufen die anderen weiter.": "Wie viele Wege hat der Strom, wenn die anderen Geräte weiterlaufen?",
  "Man braucht mehr Leitungen.": "Braucht man mehr Leitung, wenn jedes Gerät einen eigenen Weg bekommt?",
  "Es genügt wenig Leitung.": "Wie liegen die Teile, wenn man mit wenig Leitung auskommt?",
  "Eine unterbrochene Stelle legt den ganzen Stromkreis still.": "Wie viele Wege gibt es, wenn eine einzige Stelle alles stilllegt?",
};
const ABWAEGEN_FRAGEN: Frage[] = [
  { frage: "Für eine Fahrradbeleuchtung soll bei einer defekten Lampe die andere weiterleuchten. Welche Schaltung passt?", richtig: "die Parallelschaltung", falsch: [{ text: "die Reihenschaltung", grund: "Was passiert mit der zweiten Lampe, wenn in einer Reihenschaltung die erste ausfällt?" }, { text: "beide gleich gut", grund: "Verhalten sich beide Schaltungen gleich, wenn eine Lampe ausfällt?" }], hint: "Wie viele Wege braucht der Strom, wenn jede Lampe allein weiterleuchten soll?" },
  { frage: "Zwei Schalter sollen eine Maschine nur gemeinsam einschalten. Welche Schaltung der Schalter passt?", richtig: "die Reihenschaltung", falsch: [{ text: "die Parallelschaltung", grund: "Wie viele Schalter müssen bei parallelen Schaltern geschlossen sein, damit Strom fließt?" }, { text: "Dafür gibt es keine passende Schaltung.", grund: "Wie müssen zwei Schalter liegen, damit beide geschlossen sein müssen? Probiere es mit einer Skizze." }], hint: "Muss ein Schalter genügen oder müssen beide an sein?" },
  { frage: "Im Klassenzimmer hängen vier Lampen an einer Leitung. Nur eine Lampe soll sich allein ausschalten lassen. Was brauchst du dafür?", richtig: "einen Schalter im eigenen Weg dieser Lampe", falsch: [{ text: "einen Schalter in der gemeinsamen Zuleitung", grund: "Welche Lampen gehen aus, wenn du einen Schalter in der gemeinsamen Zuleitung öffnest: eine oder alle?" }, { text: "eine Reihenschaltung aller vier Lampen", grund: "Was passiert mit den anderen Lampen, wenn in einer Reihe eine Lampe ausgeschaltet wird?" }], hint: "Welchen Weg soll der Schalter öffnen?" },
  { frage: "Ein Rasenmäher soll nur laufen, wenn der Bügel gehalten wird und der Sicherheitsschlüssel steckt. Wie liegen die beiden Schalter?", richtig: "in Reihe", falsch: [{ text: "parallel", grund: "Läuft der Rasenmäher bei parallelen Schaltern auch, wenn nur einer geschlossen ist?" }, { text: "Man braucht dafür gar keinen Schalter.", grund: "Wie sollen Bügel und Schlüssel sonst den Motor beeinflussen?" }], hint: "Müssen beide Bedingungen zugleich erfüllt sein oder genügt eine?" },
  { frage: "Im Wohnzimmer sollen Deckenlampe und Stehlampe unabhängig voneinander an- und ausgehen. Welche Schaltung passt?", richtig: "die Parallelschaltung", falsch: [{ text: "die Reihenschaltung", grund: "Was geschieht mit der Stehlampe, wenn in einer Reihe die Deckenlampe ausgeschaltet wird?" }, { text: "Es geht nur mit zwei Batterien.", grund: "Braucht jede Lampe eine eigene Batterie, oder kann eine Batterie mehrere Wege versorgen?" }], hint: "Wie viele Wege braucht der Strom, wenn jede Lampe für sich schaltbar sein soll?" },
  { frage: "Ein Treppenlicht soll von oben und von unten einschaltbar sein. Jeder Schalter allein soll es einschalten. Wie liegen die Schalter?", richtig: "parallel", falsch: [{ text: "in Reihe", grund: "Wie viele Schalter müssten bei einer Reihenschaltung geschlossen sein, damit das Licht brennt?" }, { text: "Man braucht für jeden Schalter eine eigene Batterie.", grund: "Braucht man mehr Batterien, nur weil zwei Schalter dieselbe Lampe schalten?" }], hint: "Muss ein Schalter genügen oder müssen beide geschlossen sein?" },
];
function alltagSchaltung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return aufgabe(null, [step("Reihenschaltung oder Parallelschaltung? Sortiere die Beispiele in die passende Kategorie.", [koerbe(rng, ["Reihenschaltung", "Parallelschaltung"], ALLTAG_KARTEN, 7, ALLTAG_FEHLER)],
      "Fällt eine Lampe aus: Gehen alle aus (Reihe) oder leuchten die anderen weiter (parallel)?", "Geräte, die einzeln laufen sollen, sind parallel geschaltet. Ein gemeinsamer Weg mit mehreren Schaltern ist eine Reihenschaltung.", { keyInstruction: "Reihenschaltung oder Parallelschaltung? Sortiere die Beispiele in die Körbe." })], "alltag-sch 1");
  }
  if (level === 2) {
    const [a, b] = sample(rng, ALLTAG_GRUENDE, 2) as [Frage, Frage];
    return aufgabe(null, [frageStep(rng, a), frageStep(rng, b)], `alltag-sch 2 ${a.frage} ${b.frage}`);
  }
  const f = pick(rng, ABWAEGEN_FRAGEN);
  return aufgabe("Jede Schaltung hat Vor- und Nachteile.", [
    step("Was gilt für welche Schaltung? Sortiere die Aussagen.", [koerbe(rng, ["Reihenschaltung", "Parallelschaltung"], ABWAEGEN_KARTEN, 6, ABWAEGEN_FEHLER)], "Denk an den Weg des Stroms und an einen Ausfall.", "In der Reihe gibt es einen Weg, in der Parallelschaltung mehrere Wege."),
    frageStep(rng, f),
  ], `alltag-sch 3 ${f.frage}`);
}

// ---------------------------------------------------------------------------
// 2.5 stromkreis-schalter

const SCHALTER_ = 0, TASTER_ = 1;
const SCHALTER_KARTEN: KorbKarte[] = [
  { text: "Licht im Zimmer", korb: SCHALTER_ }, { text: "Radio in der Küche", korb: SCHALTER_ }, { text: "Steckdosenleiste am Schreibtisch", korb: SCHALTER_ }, { text: "Ventilator", korb: SCHALTER_ }, { text: "Schreibtischlampe am Abend", korb: SCHALTER_ }, { text: "Deckenlicht im Klassenraum", korb: SCHALTER_ },
  { text: "Klingel an der Haustür", korb: TASTER_ }, { text: "Knopf am Aufzug", korb: TASTER_ }, { text: "Hupe am Auto", korb: TASTER_ }, { text: "Taste auf der Tastatur", korb: TASTER_ }, { text: "Knopf an der Fußgängerampel", korb: TASTER_ }, { text: "Tischklingel", korb: TASTER_ },
];
const SCHALTER_FEHLER: Record<string, string> = {
  "Licht im Zimmer": "Was passiert mit dem Licht, wenn du die Hand wegnimmst?", "Klingel an der Haustür": "Was passiert mit der Klingel an der Haustür, wenn du den Knopf loslässt?",
  "Hupe am Auto": "Was passiert mit der Hupe, wenn du den Knopf loslässt?", "Tischklingel": "Was passiert mit der Tischklingel, wenn du den Knopf loslässt?",
  "Ventilator": "Läuft der Ventilator weiter, wenn du nichts mehr festhältst?", "Schreibtischlampe am Abend": "Was passiert mit der Lampe, wenn du sie am Abend anmachst und weggehst?",
  "Knopf am Aufzug": "Muss man den Knopf festhalten, bis der Aufzug kommt?",
  "Radio in der Küche": "Spielt das Radio weiter, wenn du den Knopf losgelassen hast?",
  "Steckdosenleiste am Schreibtisch": "Bleiben die Geräte an der Leiste an, wenn du den Schalter der Leiste umgelegt und losgelassen hast?",
  "Deckenlicht im Klassenraum": "Was passiert mit dem Deckenlicht, wenn du den Schalter an der Wand loslässt?",
  "Taste auf der Tastatur": "Schreibt die Tastatur weiter, wenn du den Finger von der Taste nimmst?",
  "Knopf an der Fußgängerampel": "Muss man den Knopf festhalten, bis die Ampel umschaltet?",
};
const TASTER_VERSUCHE: { frage: string; bild: "schalter" | "taster"; vermutung: string[]; richtig: number; beobachtung: string; erklaerung: string; falsch: Falsch[]; hint: string }[] = [
  { frage: "Du drückst den Klingelknopf und lässt ihn nach einer Sekunde wieder los. Was macht die Klingel?", bild: "taster", vermutung: ["Sie läutet nur, solange du drückst.", "Sie läutet weiter, bis du noch einmal drückst."], richtig: 0, beobachtung: "Die Klingel ist still, sobald du den Knopf loslässt.", erklaerung: "Eine Feder öffnet den Kontakt von selbst, wenn man loslässt.", falsch: [{ text: "Der Kontakt bleibt in der Stellung, bis man ihn wieder umlegt.", grund: "Bleibt der Kontakt einer Klingel in der Stellung, wenn du den Knopf loslässt?" }, { text: "Die Batterie der Klingel ist nach dem Loslassen leer.", grund: "Ist die Batterie leer, oder ist der Stromkreis nur nicht mehr geschlossen?" }], hint: "Was passiert mit dem Kontakt, wenn du den Finger wegnimmst?" },
  { frage: "Du schaltest die Lampe mit dem Lichtschalter an und nimmst die Hand weg. Was macht die Lampe?", bild: "schalter", vermutung: ["Sie leuchtet weiter.", "Sie geht sofort wieder aus."], richtig: 0, beobachtung: "Die Lampe leuchtet auch dann noch, wenn du die Hand längst weggenommen hast.", erklaerung: "Der Kontakt rastet ein und bleibt geschlossen.", falsch: [{ text: "Eine Feder öffnet den Kontakt von selbst, sobald man loslässt.", grund: "Was geschieht mit dem Kontakt, wenn du die Hand wegnimmst?" }, { text: "Die Lampe leuchtet nur, weil die Batterie noch voll ist.", grund: "Erklärt eine volle Batterie, warum der Kontakt geschlossen bleibt?" }], hint: "Bleibt der Schalter in der Stellung, in die du ihn gelegt hast?" },
  { frage: "Du hältst die Hupe gedrückt und lässt dann los. Was tut die Hupe?", bild: "taster", vermutung: ["Sie tönt nur, solange du drückst.", "Sie tönt noch lange weiter."], richtig: 0, beobachtung: "Die Hupe ist sofort still, wenn du den Knopf loslässt.", erklaerung: "Der Knopf geht von allein zurück und öffnet den Stromkreis.", falsch: [{ text: "Der Knopf rastet nach dem Drücken ein und bleibt geschlossen.", grund: "Wie lange würde die Hupe tönen, wenn der Knopf einrastet?" }, { text: "Die Hupe braucht erst eine Weile, um aufzuhören.", grund: "Wie lange ist der Stromkreis nach dem Loslassen noch geschlossen?" }], hint: "Ein Taster geht von allein in die Ausgangsstellung zurück." },
  { frage: "Du schaltest die Schreibtischlampe an, gehst weg und kommst zurück. Wie ist die Lampe?", bild: "schalter", vermutung: ["Sie leuchtet immer noch.", "Sie ist inzwischen von allein ausgegangen."], richtig: 0, beobachtung: "Die Lampe leuchtet immer noch, obwohl niemand etwas angefasst hat.", erklaerung: "Der Kontakt bleibt geschlossen, solange ihn niemand öffnet.", falsch: [{ text: "Der Kontakt öffnet sich nach einer Minute von selbst wieder.", grund: "Wer oder was öffnet den Kontakt, wenn niemand den Schalter anfasst?" }, { text: "Der Strom ist nach einiger Zeit aufgebraucht.", grund: "Wird Strom aufgebraucht, solange der Kreis geschlossen ist?" }], hint: "Wer öffnet den Stromkreis, wenn niemand den Schalter anfasst?" },
  { frage: "Du legst den Kippschalter am Radio um und nimmst den Finger weg. Was tut der Schalter?", bild: "schalter", vermutung: ["Er bleibt in der neuen Stellung.", "Er springt in die alte Stellung zurück."], richtig: 0, beobachtung: "Der Schalter steht noch in der neuen Stellung.", erklaerung: "Er rastet in der neuen Stellung ein.", falsch: [{ text: "Er hat eine Feder, die ihn in die alte Stellung zurückholt.", grund: "Was hält den Schalter in seiner Stellung, wenn du loslässt?" }, { text: "Er springt zurück, wenn die Batterie leer wird.", grund: "Hängt die Stellung des Schalters von der Batterie ab?" }], hint: "Denk an den Unterschied zum Taster mit Feder." },
];
const SCH_G = "Der Stromkreis bleibt geschlossen, bis man ihn wieder öffnet.";
const TAS_G = "Der Stromkreis ist nur geschlossen, solange man drückt.";
const SCHALTER_ANWENDUNG: { text: string; typ: number }[] = [
  { text: "Eine Türklingel am Eingang eines Hauses.", typ: TASTER_ }, { text: "Das Deckenlicht in einem Wohnzimmer.", typ: SCHALTER_ },
  { text: "Eine Hupe am Lenkrad.", typ: TASTER_ }, { text: "Ein Ventilator im Sommer, der den ganzen Nachmittag laufen soll.", typ: SCHALTER_ },
  { text: "Ein Rasenmäher, der sofort stehen soll, wenn der Fahrer den Bügel loslässt.", typ: TASTER_ }, { text: "Eine Schreibtischlampe, die am Abend an- und am Morgen ausgemacht wird.", typ: SCHALTER_ },
  { text: "Eine Heckenschere, die nur läuft, solange der Griff festgehalten wird.", typ: TASTER_ }, { text: "Ein Radio in der Küche, das stundenlang spielen soll.", typ: SCHALTER_ },
  { text: "Ein Handmixer, der nur rührt, solange man den Knopf drückt.", typ: TASTER_ }, { text: "Eine Nachttischlampe, die zum Lesen im Bett lange brennen soll.", typ: SCHALTER_ },
  { text: "Ein Laubbläser, der sofort stoppt, wenn man den Griff loslässt.", typ: TASTER_ }, { text: "Ein Heizlüfter im Bad, der eine Stunde lang laufen soll.", typ: SCHALTER_ },
  { text: "Eine Fahrradhupe, die nur tönt, solange der Daumen auf dem Knopf liegt.", typ: TASTER_ }, { text: "Eine Stehlampe im Wohnzimmer, die den ganzen Abend brennen soll.", typ: SCHALTER_ },
  { text: "Ein Türsummer, der nur summt, solange jemand den Knopf hält.", typ: TASTER_ }, { text: "Eine Lichterkette am Weihnachtsbaum, die stundenlang leuchten soll.", typ: SCHALTER_ },
  { text: "Eine Spielzeugeisenbahn, die nur fährt, solange der Regler gedrückt wird.", typ: TASTER_ }, { text: "Eine Wärmelampe im Terrarium, die den ganzen Tag brennen soll.", typ: SCHALTER_ },
  { text: "Eine Tischklingel im Restaurant, die nur läutet, solange man auf den Knopf drückt.", typ: TASTER_ }, { text: "Ein Aquariumfilter, der Tag und Nacht laufen soll.", typ: SCHALTER_ },
];
const FRAGE_BAUTEIL_GRUND = "Lies Bauteil und Begründung noch einmal. Passen beide dazu, wie lange der Stromkreis bei diesem Gerät geschlossen sein soll?";
const klein = (t: string) => t[0]!.toLowerCase() + t.slice(1);

const TASTER_GERAETE: { geraet: string; verb: string; taster: string }[] = [
  { geraet: "Die Klingel", verb: "läutet", taster: "den Klingelknopf" }, { geraet: "Die Hupe", verb: "tönt", taster: "den Hupenknopf" }, { geraet: "Der Summer", verb: "summt", taster: "den Taster am Summer" },
  { geraet: "Die Tischklingel", verb: "klingelt", taster: "den Knopf der Tischklingel" }, { geraet: "Die kleine Lampe am Tastknopf", verb: "leuchtet", taster: "den Tastknopf" },
];
const SCHALTER_GERAETE: { geraet: string; verb: string; schalter: string }[] = [
  { geraet: "Die Schreibtischlampe", verb: "leuchtet", schalter: "den Schalter an der Lampe" }, { geraet: "Der Ventilator", verb: "läuft", schalter: "den Schalter am Ventilator" }, { geraet: "Das Radio", verb: "spielt", schalter: "den Kippschalter am Radio" },
  { geraet: "Die Zeltlampe", verb: "leuchtet", schalter: "den Schiebeschalter" },
];
function versuchSchalter(rng: Rng): typeof TASTER_VERSUCHE[number] {
  if (rng() < 0.4) return pick(rng, TASTER_VERSUCHE);
  if (rng() < 0.5) {
    const g = pick(rng, TASTER_GERAETE);
    return { frage: `Du drückst ${g.taster} und lässt ihn nach einer Sekunde wieder los. Was passiert danach?`, bild: "taster", vermutung: [`${g.geraet} ${g.verb} nur, solange du drückst.`, `${g.geraet} ${g.verb} weiter, bis du noch einmal drückst.`], richtig: 0, beobachtung: `${g.geraet} ist still, sobald du den Knopf loslässt.`, erklaerung: "Eine Feder öffnet den Kontakt von selbst, wenn man loslässt.", falsch: [{ text: "Der Kontakt rastet ein und bleibt geschlossen, bis man ihn umlegt.", grund: "Bleibt der Kontakt in der Stellung, wenn du den Knopf loslässt?" }, { text: "Der Kontakt öffnet sich erst nach einer Minute.", grund: "Wann öffnet sich der Kontakt, nachdem du den Knopf losgelassen hast?" }], hint: "Was passiert mit dem Kontakt, wenn du den Finger wegnimmst?" };
  }
  const g = pick(rng, SCHALTER_GERAETE);
  return { frage: `Du betätigst ${g.schalter} und nimmst die Hand weg. Was passiert danach mit dem Gerät?`, bild: "schalter", vermutung: [`${g.geraet} ${g.verb} weiter.`, `${g.geraet} hört sofort wieder auf.`], richtig: 0, beobachtung: `${g.geraet} ${g.verb} auch noch, nachdem du die Hand weggenommen hast.`, erklaerung: "Der Kontakt rastet ein und bleibt geschlossen.", falsch: [{ text: "Eine Feder öffnet den Kontakt von selbst, sobald man loslässt.", grund: "Was geschieht mit dem Kontakt, wenn du die Hand wegnimmst?" }, { text: "Das Gerät läuft nur, weil die Batterie noch voll ist.", grund: "Erklärt eine volle Batterie, warum der Kontakt geschlossen bleibt?" }], hint: "Bleibt der Schalter in der Stellung, in die du ihn gelegt hast?" };
}

function schalter(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return aufgabe(null, [step("Schalter oder Taster? Sortiere die Beispiele in die passende Kategorie.", [sb({ art: "schalter", typ: "beide" }), koerbe(rng, ["Schalter", "Taster"], SCHALTER_KARTEN, 7, SCHALTER_FEHLER)],
      "Bleibt die Lampe an, wenn du loslässt? Dann ist es ein Schalter. Geht sie aus, ist es ein Taster.", "Ein Schalter bleibt in seiner Stellung. Ein Taster schließt den Stromkreis nur, solange man drückt.", { keyInstruction: "Schalter oder Taster? Sortiere die Beispiele in die Körbe." })], "schalter 1");
  }
  if (level === 2) {
    const v = versuchSchalter(rng);
    const flip = rng() < 0.5;
    const vm = flip ? [...v.vermutung].reverse() : v.vermutung;
    const richtig = flip ? 1 - v.richtig : v.richtig;
    return aufgabe(`${einName(rng)} probiert Schalter und Taster aus.`, vorhersageSchritte({
      frage: v.frage, vermutungen: vm, richtig, beobachtung: v.beobachtung, beobachtungBild: [sb({ art: "schalter", typ: v.bild }, "Probiere es selbst aus.")],
      warum: "Warum ist das so?", erklaerung: wahl(rng, v.erklaerung, v.falsch), hint: v.hint, explanation: v.erklaerung,
    }), `schalter 2 ${v.frage} ${flip}`);
  }
  const a = pick(rng, SCHALTER_ANWENDUNG);
  const b = pick(rng, SCHALTER_ANWENDUNG.filter((x) => x !== a && x.typ !== a.typ));
  const aufgabeStep = (x: typeof a) => {
    const [eigen, fremd, eigenG, fremdG] = x.typ === TASTER_ ? ["ein Taster", "ein Schalter", TAS_G, SCH_G] as const : ["ein Schalter", "ein Taster", SCH_G, TAS_G] as const;
    return step(`${x.text} Was passt dazu und warum?`, [wahl(rng, `${eigen}, denn ${klein(eigenG)}`, [
      { text: `${fremd}, denn ${klein(fremdG)}`, grund: FRAGE_BAUTEIL_GRUND },
      { text: `${eigen}, denn ${klein(fremdG)}`, grund: FRAGE_BAUTEIL_GRUND },
    ])], "Soll der Strom nur fließen, solange du etwas festhältst, oder dauerhaft?", `${eigen[0]!.toUpperCase()}${eigen.slice(1)} passt, denn ${klein(eigenG)}`);
  };
  return aufgabe(`${einName(rng)} sucht für Geräte das passende Bauteil.`, [aufgabeStep(a), aufgabeStep(b)], `schalter 3 ${a.text} ${b.text}`);
}

// ---------------------------------------------------------------------------
// 2.5 stromkreis-spannung-quelle

const QUELLEN_ALLE: StromQuelleArt[] = ["mignon", "flach", "block", "knopf", "steckdose", "dynamo"];
const GERAET_QUELLE: { geraet: string; quelle: StromQuelleArt }[] = [
  { geraet: "Fernbedienung mit der Angabe 1,5 V", quelle: "mignon" }, { geraet: "Spielzeug mit der Angabe 4,5 V", quelle: "flach" }, { geraet: "Handy-Ladegerät mit Eingang 230 V", quelle: "steckdose" },
  { geraet: "Fahrradlicht mit der Angabe 6 V", quelle: "dynamo" }, { geraet: "Rauchmelder mit der Angabe 9 V", quelle: "block" }, { geraet: "Armbanduhr mit der Angabe 3 V", quelle: "knopf" },
];
const SCHILDER: { titel: string; zeilen: [string, string][]; quelle: StromQuelleArt }[] = [
  { titel: "Taschenlampe", zeilen: [["Betrieb mit", "1,5 V"], ["Lampe", "Glühlampe"]], quelle: "mignon" },
  { titel: "Kinderradio", zeilen: [["Betrieb mit", "4,5 V"], ["Typ", "KR 450"]], quelle: "flach" },
  { titel: "Rauchmelder", zeilen: [["Betrieb mit", "9 V"], ["Prüfzeichen", "geprüft"]], quelle: "block" },
  { titel: "Armbanduhr", zeilen: [["Betrieb mit", "3 V"], ["Gehäuse", "wasserdicht"]], quelle: "knopf" },
  { titel: "Küchenmixer", zeilen: [["Anschluss", "230 V"], ["Leistung", "mittel"]], quelle: "steckdose" },
  { titel: "Fahrradlampe", zeilen: [["Betrieb mit", "6 V"], ["Lampe", "LED"]], quelle: "dynamo" },
];
const WERT_FRAGEN: Frage[] = [
  { frage: "Was sagt die Angabe „4,5 V“ auf einer Flachbatterie?", richtig: "wie stark die Batterie den Strom antreibt", falsch: [{ text: "wie lange die Batterie hält", grund: "Gibt man eine Zeitspanne mit der Zahl und dem Buchstaben V an?" }, { text: "wie viel die Batterie wiegt", grund: "Mit welchen Buchstaben gibt man ein Gewicht an, zum Beispiel beim Wiegen von Obst?" }], hint: "V steht für die Einheit der Spannung." },
  { frage: "Welche Quelle hat die größte Spannung?", richtig: "die Steckdose mit 230 V", falsch: [{ text: "die Mignonzelle mit 1,5 V", grund: "Ist 1,5 größer oder kleiner als die beiden anderen Zahlen?" }, { text: "die Flachbatterie mit 4,5 V", grund: "Hast du alle drei Zahlen verglichen? Ist 4,5 wirklich die größte?" }], hint: "Vergleiche die Zahlen." },
  { frage: "Eine Blockbatterie trägt „9 V“, eine Mignonzelle „1,5 V“. Was folgt daraus?", richtig: "Die Blockbatterie treibt den Strom stärker an.", falsch: [{ text: "Die Mignonzelle treibt den Strom stärker an.", grund: "Welche Zahl ist größer, 9 oder 1,5?" }, { text: "Die Blockbatterie hält länger als die Mignonzelle.", grund: "Sagt die Zahl vor dem V etwas über die Haltbarkeit?" }], hint: "Vergleiche die beiden Zahlen." },
  { frage: "Was bedeutet das V hinter einer Zahl auf einer Batterie?", richtig: "Es ist die Einheit der Spannung, sie heißt Volt.", falsch: [{ text: "Es steht für „Verbraucher“.", grund: "Würde man die Zahl der Verbraucher auf eine Batterie schreiben, zum Beispiel 4,5 Verbraucher?" }, { text: "Es steht für die Größe der Batterie.", grund: "Sind alle Batterien mit derselben Zahl vor dem V gleich groß?" }], hint: "Denk an die Einheit der Spannung." },
] as Frage[];

const SCHILD_FRAGEN: { steckdose: Frage; batterie: Frage } = {
  steckdose: { frage: "Warum darf man dieses Gerät nicht an die Steckdose anschließen?", richtig: "Die Steckdose liefert viel mehr Spannung als das Gerät verträgt.", falsch: [{ text: "Die Steckdose liefert zu wenig Spannung, damit das Gerät läuft.", grund: "Welche Zahl ist größer: die Spannung der Steckdose oder die Angabe auf dem Schild?" }, { text: "Ein Gerät mit Batterie hat keinen Platz für ein Kabel zur Steckdose.", grund: "Ist der Platz für das Kabel das Problem, oder kommt es auf die Spannung an?" }], hint: "Vergleiche die Zahl auf dem Schild mit 230 V." },
  batterie: { frage: "Warum darf man dieses Gerät nicht an eine kleine Batterie anschließen?", richtig: "Die Batterie liefert viel weniger Spannung, als das Gerät braucht.", falsch: [{ text: "Die Batterie liefert viel mehr Spannung, als das Gerät braucht.", grund: "Ist die Spannung einer kleinen Batterie größer oder kleiner als die auf dem Schild?" }, { text: "Eine Batterie darf nie an ein Gerät angeschlossen werden.", grund: "Laufen nicht viele Geräte mit Batterie? Wann passt die Spannung dann?" }], hint: "Vergleiche die Zahl auf dem Schild mit der Spannung kleiner Batterien." },
};
function spannungQuelle(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const qs = sample(rng, QUELLEN_ALLE, pick(rng, [3, 4]));
    const m = zuordnenMit(rng, qs.map((q) => ({ links: QUELLEN[q].wert, rechts: QUELLEN[q].name })), (p) => `Welche Quelle trägt ${p.links}? Vergleiche, welche Quelle größer und welche kleiner ist.`);
    const karten = m.right.map((r) => quelleKarte(QUELLEN_ALLE.find((q) => QUELLEN[q].name === r)!));
    return aufgabe("Quellen tragen eine Angabe, wie viel Spannung sie liefern.", [
      step("Ordne jeder Spannungsangabe die passende Quelle zu.", [{ ...m, rightCards: karten }], "Welche Quelle ist am größten, welche am kleinsten? Je größer die Zahl, desto mehr Spannung liefert die Quelle.", qs.map((q) => `${QUELLEN[q].wert}: ${QUELLEN[q].name}`).join(". ") + "."),
    ], `spq 1 ${qs.join(",")}`);
  }
  if (level === 2) {
    const ps = sample(rng, GERAET_QUELLE, 4);
    const f = pick(rng, WERT_FRAGEN);
    return aufgabe(null, [
      step("Welche Quelle passt zu welchem Gerät? Ordne zu.", [zuordnenMit(rng, ps.map((p) => ({ links: p.geraet, rechts: QUELLEN[p.quelle].name })), (p) => `Welche Quelle liefert genau die Spannung, die bei „${p.links}“ steht?`)], "Suche die Quelle, die dieselbe Spannung angibt wie das Gerät.", ps.map((p) => `${p.geraet}: ${QUELLEN[p.quelle].name}`).join(". ") + "."),
      frageStep(rng, f),
    ], `spq 2 ${ps.map((p) => p.quelle).join(",")} ${f.frage}`);
  }
  const s = pick(rng, SCHILDER);
  const wert = QUELLEN[s.quelle].wert;
  const andere = sample(rng, QUELLEN_ALLE.filter((q) => q !== s.quelle), 2);
  const optionen = shuffled(rng, [s.quelle, ...andere]);
  const f = s.quelle === "steckdose" ? SCHILD_FRAGEN.batterie : SCHILD_FRAGEN.steckdose;
  return aufgabe(`${einName(rng)} untersucht das Typenschild eines Geräts.`, [
    step("Welche Quelle liefert die Spannung, die auf dem Typenschild steht?", [sb({ art: "schild", titel: s.titel, zeilen: s.zeilen }),
      { t: "choice", options: optionen.map((q) => QUELLEN[q].name), answer: [optionen.indexOf(s.quelle)], cards: optionen.map((q) => quelleKarte(q)),
        mistakes: optionen.flatMap((q, i) => (q === s.quelle ? [] : [{ option: i, message: `Ist die Spannung bei „${QUELLEN[q].name}“ größer, kleiner oder gleich der Zahl auf dem Schild?` }])) }],
      "Suche die Zahl mit V auf dem Schild. Welche Quelle liefert diese Spannung?", `Auf dem Typenschild steht ${wert}. Dazu passt: ${QUELLEN[s.quelle].name}.`),
    frageStep(rng, f),
  ], `spq 3 ${s.titel} ${optionen.join("")} ${f.frage}`);
}

// ---------------------------------------------------------------------------
// 2.6 stromkreis-schutz

const SCHUTZ_PAARE = [
  { links: "Schutzleiter", rechts: "leitet bei einem Defekt den Strom sicher in die Erde ab" },
  { links: "Schmelzsicherung", rechts: "unterbricht bei zu viel Strom den Weg und muss danach erneuert werden" },
  { links: "Kunststoffmantel des Kabels", rechts: "verhindert, dass man den Draht berührt" },
  { links: "Sicherungsautomat im Sicherungskasten", rechts: "schaltet bei zu viel Strom selbst ab und lässt sich wieder einschalten" },
  { links: "Steckdose mit Kindersicherung", rechts: "verschließt die Öffnungen, damit nichts hineingesteckt werden kann" },
  { links: "Warnschild mit Blitzzeichen", rechts: "weist auf eine Gefahr hin, damit man Abstand hält" },
  { links: "Netzstecker ziehen vor einer Reparatur", rechts: "trennt das Gerät von der Steckdose, sodass kein Strom mehr hineinfließt" },
];
const SCHUTZ_PAAR_FRAGEN: Record<string, string> = {
  Schutzleiter: "Was soll passieren, wenn das Metallgehäuse eines Geräts unter Strom steht?",
  Schmelzsicherung: "Was soll bei zu viel Strom geschehen, und muss man danach etwas erneuern?",
  "Kunststoffmantel des Kabels": "Was soll verhindert werden, wenn man ein Kabel anfasst?",
  "Sicherungsautomat im Sicherungskasten": "Muss man diese Einrichtung nach dem Auslösen ersetzen oder kann man sie wieder einschalten?",
  "Steckdose mit Kindersicherung": "Was soll bei neugierigen kleinen Kindern verhindert werden?",
  "Warnschild mit Blitzzeichen": "Was soll jemand tun, der dieses Schild sieht?",
  "Netzstecker ziehen vor einer Reparatur": "Fließt noch Strom in ein Gerät, das nicht mehr an der Steckdose hängt?",
};
const SCHUTZ_SAETZE: { vorn: string; fehler: string[]; gaps: { richtig: string; falsch: string[]; mitte?: string }[]; ende: string; erklaerung: string }[] = [
  { vorn: "Je mehr Geräte an der Steckdosenleiste laufen, desto ", fehler: ["Fließt weniger Strom, wenn noch ein Gerät dazukommt?", "Bleibt der Strom gleich, wenn du ein weiteres Gerät einschaltest?"], gaps: [{ richtig: "mehr", falsch: ["weniger", "gleich viel"] }], ende: " Strom fließt durch die Sicherung.", erklaerung: "Mehr Geräte brauchen mehr Strom, er fließt durch die Sicherung." },
  { vorn: "Bei zu viel Strom wird der dünne Draht in der Sicherung ", fehler: ["Ändert sich die Dicke eines Drahts, wenn Strom hindurchfließt?", "Würde ein längerer Draht den Stromkreis unterbrechen?"], gaps: [{ richtig: "heiß", falsch: ["dicker", "länger"] }], ende: ".", erklaerung: "Zu viel Strom macht den dünnen Draht heiß, bis er schmilzt." },
  { vorn: "Die Sicherung soll früher durchbrennen als die Leitung. Deshalb ist ihr Draht ", fehler: ["Welcher Draht wird bei gleichem Strom zuerst zu warm: ein dicker oder ein dünner?", "Würde die Sicherung früher auslösen als die Leitung, wenn beide Drähte gleich dick sind?"], gaps: [{ richtig: "dünner", falsch: ["dicker", "gleich dick"] }], ende: " als der Draht der Leitung.", erklaerung: "Der dünne Draht wird zuerst heiß und schmilzt, bevor die Leitung zu heiß wird." },
  { vorn: "Die Schmelzsicherung schützt die ", fehler: ["Sitzt eine Sicherung in der Batterie oder in der Leitung zur Steckdose?", "Was wird zu heiß, wenn zu viel Strom fließt: der Stecker oder die Leitung im Haus?"], gaps: [{ richtig: "Leitungen", falsch: ["Batterien", "Stecker"] }], ende: " vor dem Überhitzen.", erklaerung: "Die Leitungen sollen nicht zu heiß werden." },
  { vorn: "Nach dem Durchbrennen muss die Sicherung ", fehler: ["Was nützt eine Sicherung, die man überbrückt hat?", "Ist eine durchgebrannte Sicherung nach dem Abkleben wieder ein dünner Draht?"], gaps: [{ richtig: "ersetzt", falsch: ["überbrückt", "abgeklebt"] }], ende: " werden.", erklaerung: "Eine durchgebrannte Sicherung wird erneuert, nie überbrückt." },
];
const SCHUTZ_FAELLE: { situation: string; richtig: string; wirkung: string; fall: string }[] = [
  { situation: "Das Metallgehäuse eines Toasters steht durch einen Defekt unter Strom.", richtig: "Schutzleiter", wirkung: "Der Strom wird in die Erde abgeleitet, bevor jemand einen Schlag bekommt.", fall: "Gehäuse" },
  { situation: "An einer Mehrfachsteckdose hängen viele starke Geräte, die Leitung wird sehr warm.", richtig: "Schmelzsicherung", wirkung: "Der Stromkreis wird unterbrochen, bevor die Leitung zu heiß wird.", fall: "Mehrfachsteckdose" },
  { situation: "Ein kleines Kind will eine Haarnadel in die Steckdose stecken.", richtig: "Steckdose mit Kindersicherung", wirkung: "Die Öffnungen sind verschlossen, es kommt nichts hinein.", fall: "Kind" },
  { situation: "Das Metallgehäuse einer Waschmaschine bekommt durch einen Defekt Kontakt zu einem stromführenden Draht.", richtig: "Schutzleiter", wirkung: "Der Strom wird sicher in die Erde geleitet, auch wenn das Gehäuse unter Strom steht.", fall: "Waschmaschine" },
  { situation: "Ein Gerät ist defekt und zieht plötzlich viel zu viel Strom.", richtig: "Schmelzsicherung", wirkung: "Der dünne Draht schmilzt durch und trennt das Gerät vom Netz.", fall: "defekt" },
];
const SCHUTZ_MASSNAHMEN = ["Schutzleiter", "Schmelzsicherung", "Steckdose mit Kindersicherung"];
const MASSNAHME_FRAGE: Record<string, string> = {
  Schutzleiter: "Gegen welche Gefahr schützt der Schutzleiter, und gibt es sie in dieser Situation?",
  Schmelzsicherung: "Gegen welche Gefahr schützt die Schmelzsicherung, und gibt es sie in dieser Situation?",
  "Steckdose mit Kindersicherung": "Gegen welche Gefahr schützt die Kindersicherung, und gibt es sie in dieser Situation?",
};
const SCHUTZ_FRAGEN: (Frage & { fall: string })[] = [
  { fall: "Sicherung", frage: "Eine Sicherung ist durchgebrannt. Was ist richtig?", richtig: "Die Ursache suchen und eine neue Sicherung einsetzen.", falsch: [{ text: "Eine Sicherung mit einer viel größeren Zahl einsetzen.", grund: "Eine zu große Sicherung löst zu spät aus, die Leitung kann vorher zu heiß werden." }, { text: "Die Sicherung mit einem dicken Draht überbrücken.", grund: "Dann unterbricht nichts mehr den Stromkreis, wenn zu viel Strom fließt." }], hint: "Was soll die Sicherung bei zu viel Strom tun, und was geht nicht, wenn man sie umgeht?" },
  { fall: "Stecker", frage: "Ein Stecker hat einen dritten Kontakt. Wozu ist er da?", richtig: "Er verbindet das Metallgehäuse mit dem Schutzleiter.", falsch: [{ text: "Er liefert dem Gerät noch mehr Energie für den Betrieb.", grund: "Die Energie kommt über die beiden anderen Kontakte. Der dritte Kontakt dient nur dem Schutz." }, { text: "Er sorgt dafür, dass der Stecker fest in der Dose sitzt.", grund: "Mit dem Halten hat er nichts zu tun. Er leitet bei einem Defekt den Strom ab." }], hint: "Was soll bei einem Defekt am Metallgehäuse passieren?" },
  { fall: "Automat", frage: "Der Sicherungsautomat hat ausgelöst. Was machst du zuerst?", richtig: "Den Grund suchen, zum Beispiel ein defektes Gerät.", falsch: [{ text: "Den Automaten sofort wieder einschalten und abwarten.", grund: "Ohne den Grund zu beheben, löst er gleich wieder aus oder es wird gefährlich." }, { text: "Den Automaten abkleben, damit er nicht mehr auslöst.", grund: "Dann schützt er nicht mehr. Der Grund bleibt und die Leitung kann zu heiß werden." }], hint: "Warum hat der Automat wohl ausgelöst?" },
];
function schutz(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const ps = sample(rng, SCHUTZ_PAARE, pick(rng, [3, 4]));
    return aufgabe("Elektrische Geräte werden vor Gefahren geschützt.", [step("Welche Schutzeinrichtung hat welche Aufgabe? Ordne zu.", [zuordnenMit(rng, ps, (p) => SCHUTZ_PAAR_FRAGEN[p.links] ?? "Gegen welche Gefahr soll diese Einrichtung schützen?")], "Was passiert bei den Einrichtungen, wenn zu viel Strom fließt, und was, wenn das Gehäuse unter Strom steht?", ps.map((p) => `${p.links}: ${p.rechts}`).join(". ") + ".")],
      `schutz 1 ${ps.map((p) => p.links).join(",")}`);
  }
  if (level === 2) {
    // Das Bild der Sicherung zeigt nur den Satz mit den Geräten; die Statuszeile des Bilds verrät die anderen Sätze sonst
    const a = SCHUTZ_SAETZE[0]!;
    const b = pick(rng, SCHUTZ_SAETZE.slice(1));
    const satz = (x: typeof a, vorn: Content[]) => {
      const g = x.gaps[0]!;
      const o = shuffled(rng, [g.richtig, ...g.falsch]);
      return step("Ergänze den Satz.", [...vorn, { t: "text", parts: [x.vorn, { gap: "select", options: o, answer: o.indexOf(g.richtig), mistakes: g.falsch.map((f, k) => ({ option: o.indexOf(f), message: x.fehler[k]! })) }, x.ende] }], vorn.length ? "Probiere es am Bild aus: Schalte immer mehr Geräte ein." : "Was geschieht in der Sicherung und in der Leitung, wenn zu viel Strom fließt?", x.vorn + g.richtig + x.ende);
    };
    return aufgabe("Zu jedem Stromkreis im Haus gehört eine Sicherung.", [satz(a, [sb({ art: "sicherung", geraete: pick(rng, [1, 2]) })]), satz(b, [])], `schutz 2 ${a.vorn} ${b.vorn}`);
  }
  const f = pick(rng, SCHUTZ_FAELLE);
  const r = pick(rng, SCHUTZ_FRAGEN);
  const falscheWirkung = SCHUTZ_FAELLE.filter((x) => x.richtig !== f.richtig).map((x) => x.wirkung);
  return aufgabe(f.situation, [
    step("Welche Schutzmaßnahme hilft hier?", [wahl(rng, f.richtig, SCHUTZ_MASSNAHMEN.filter((m) => m !== f.richtig).map((m) => ({ text: m, grund: MASSNAHME_FRAGE[m]! })))], "Was ist hier die Gefahr: ein Schlag am Gehäuse, zu viel Strom oder Neugier?", `${f.richtig}.`),
    step("Was bewirkt die Maßnahme?", [wahl(rng, f.wirkung, sample(rng, falscheWirkung.filter((w) => w !== f.wirkung), 2).map((w) => ({ text: w, grund: `Zu welcher Schutzmaßnahme gehört diese Wirkung? Ist es „${f.richtig}“?` })))], "Überlege, was bei der Maßnahme passiert.", f.wirkung),
    frageStep(rng, r),
  ], `schutz 3 ${f.fall} ${r.fall}`);
}

// ---------------------------------------------------------------------------
// 2.6 stromkreis-geraete-bestimmung

const GEBRAUCH_KARTEN: { text: string; passt: boolean; grund: string }[] = [
  { text: "Taschenlampe (1,5 V) mit einer Mignonzelle (1,5 V)", passt: true, grund: "" }, { text: "Kinderradio (4,5 V) mit einer Flachbatterie (4,5 V)", passt: true, grund: "" }, { text: "Küchenmixer (230 V) an der Steckdose (230 V)", passt: true, grund: "" },
  { text: "Rauchmelder (9 V) mit einer Blockbatterie (9 V)", passt: true, grund: "" }, { text: "Armbanduhr (3 V) mit einer Knopfzelle (3 V)", passt: true, grund: "" },
  { text: "Spielzeugauto (3 V) an der Steckdose (230 V)", passt: false, grund: "Die Spannung ist viel zu groß. Das Gerät geht kaputt und es ist lebensgefährlich." },
  { text: "Kinderradio (4,5 V) an der Steckdose (230 V)", passt: false, grund: "Die Steckdose liefert viel mehr Spannung als das Radio verträgt." },
  { text: "Taschenlampe (1,5 V) an einer Blockbatterie (9 V)", passt: false, grund: "Die Spannung ist zu groß, die Lampe brennt durch." },
  { text: "Küchenmixer (230 V) an einer Flachbatterie (4,5 V)", passt: false, grund: "Die Spannung ist viel zu klein, der Mixer läuft nicht." },
  { text: "Fernseher (230 V) an einer Mignonzelle (1,5 V)", passt: false, grund: "Die Batterie liefert viel zu wenig Spannung." },
];
const GEBRAUCH_FRAGEN: Frage[] = [
  { frage: "Was passiert, wenn man ein Spielzeug für 3 V an die Steckdose anschließt?", richtig: "Das Spielzeug geht kaputt und es wird gefährlich.", falsch: [{ text: "Das Spielzeug läuft nur ein wenig schneller.", grund: "Was geschieht mit einem Gerät für 3 V, wenn 230 V anliegen?" }, { text: "Es läuft normal, solange der Stecker in die Dose passt.", grund: "Sagt die Form des Steckers etwas über die Spannung?" }], hint: "230 V sind viel mehr als 3 V." },
  { frage: "Was passiert, wenn man ein Gerät für 230 V an eine kleine Batterie anschließt?", richtig: "Das Gerät läuft nicht richtig, weil die Spannung zu klein ist.", falsch: [{ text: "Das Gerät wird gefährlich heiß.", grund: "Ist die Spannung der Batterie größer oder kleiner als die 230 V, die das Gerät braucht?" }, { text: "Das Gerät läuft besonders schnell.", grund: "Bekommt das Gerät mit der kleinen Spannung mehr oder weniger als es braucht?" }], hint: "Die Batterie hat viel weniger Spannung als die Steckdose." },
  { frage: "Warum soll ein Gerät mit der Spannung laufen, die auf dem Typenschild steht?", richtig: "Bei dieser Spannung läuft es sicher und geht nicht kaputt.", falsch: [{ text: "Mit mehr Spannung läuft es immer besser.", grund: "Läuft ein Gerät bei beliebig viel Spannung gut?" }, { text: "Die Zahl sagt, wie schwer das Gerät ist.", grund: "Mit welchen Buchstaben gibt man ein Gewicht an, zum Beispiel beim Wiegen von Obst?" }], hint: "Das Schild sagt, wofür das Gerät gebaut ist." },
  { frage: "Was kann passieren, wenn die Spannung für ein Gerät zu groß ist?", richtig: "Das Gerät kann kaputtgehen oder gefährlich werden.", falsch: [{ text: "Das Gerät läuft dann einfach schneller und hält das aus.", grund: "Hält ein Gerät, das für eine kleine Spannung gebaut ist, jede größere Spannung aus?" }, { text: "Das Gerät schaltet sich nur ab und ist danach wieder heil.", grund: "Ist ein überlastetes Gerät danach sicher wieder unbeschädigt?" }], hint: "Denk an eine Lampe für 1,5 V an einer Steckdose." },
] as Frage[];
const NETZ_AUSSAGE_FRAGEN: Record<string, string> = {
  "Wenn der Stecker passt, passt auch die Spannung.": "Sagt die Form des Steckers etwas über die Spannung?",
  "Ein Netzteil mit größerer Spannung ist besser für das Gerät.": "Was kann mit einem Gerät geschehen, wenn die Spannung zu groß ist?",
  "Ein Netzteil mit 12 V darf man an ein Spielzeug für 3 V anschließen.": "Wie viel Spannung verträgt das Spielzeug höchstens?",
  "Alle Netzteile liefern dieselbe Spannung.": "Welche Zahlen stehen bei verschiedenen Netzteilen am Ausgang?",
};
const NETZ_AUSSAGEN: { text: string; wahr: boolean }[] = [
  { text: "Ein Netzteil macht aus den 230 V der Steckdose eine kleinere Spannung.", wahr: true }, { text: "Die Angabe am Ausgang des Netzteils nennt die Spannung, die das Gerät bekommt.", wahr: true },
  { text: "Auch wenn der Stecker passt, muss die Spannung zum Gerät passen.", wahr: true },
  { text: "Wenn der Stecker passt, passt auch die Spannung.", wahr: false }, { text: "Ein Netzteil mit größerer Spannung ist besser für das Gerät.", wahr: false },
  { text: "Ein Netzteil mit 12 V darf man an ein Spielzeug für 3 V anschließen.", wahr: false }, { text: "Alle Netzteile liefern dieselbe Spannung.", wahr: false },
];
const NETZ_FRAGEN: (Frage & { fall: string })[] = [
  { fall: "Handy", frage: "Du willst ein Handy laden. Das Netzteil passt in die Steckdose. Was prüfst du noch?", richtig: "ob die Ausgangsspannung zum Handy passt", falsch: [{ text: "nichts, denn der Stecker passt ja", grund: "Sagt der Stecker etwas darüber, welche Spannung am Ausgang herauskommt?" }, { text: "ob die Steckdose 230 V hat", grund: "Zeigt die Zahl der Steckdose, was das Netzteil an das Handy weitergibt?" }], hint: "Was bekommt das Handy vom Netzteil?" },
  { fall: "Spielzeug", frage: "Ein Spielzeug braucht 3 V. Du hast nur ein Netzteil für 9 V am Ausgang. Was ist richtig?", richtig: "Du suchst ein Netzteil mit passender Spannung.", falsch: [{ text: "Du nimmst das Netzteil, mehr Spannung ist besser.", grund: "Was kann mit einem Spielzeug für 3 V geschehen, wenn 9 V anliegen?" }, { text: "Du nimmst das Netzteil, es passt ja in die Steckdose.", grund: "Sagt das Passen in die Steckdose etwas darüber, ob die Spannung zum Spielzeug passt?" }], hint: "Vergleiche die 3 V des Spielzeugs mit den 9 V des Netzteils." },
];

function geraeteBestimmung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const s = pick(rng, SCHILDER);
    const andere = sample(rng, QUELLEN_ALLE.filter((q) => q !== s.quelle), 2);
    const optionen = shuffled(rng, [s.quelle, ...andere]);
    return aufgabe(`${einName(rng)} liest das Typenschild von „${s.titel}“.`, [
      step("Welche Quelle passt zu dem Gerät? Tippe sie an.", [sb({ art: "schild", titel: s.titel, zeilen: s.zeilen }), { t: "choice", options: optionen.map((q) => QUELLEN[q].name), answer: [optionen.indexOf(s.quelle)], cards: optionen.map((q) => quelleKarte(q, true)),
        mistakes: optionen.flatMap((q, i) => (q === s.quelle ? [] : [{ option: i, message: `Steht bei „${QUELLEN[q].name}“ dieselbe Spannung wie auf dem Typenschild?` }])) }],
        "Die Spannung der Quelle soll zur Angabe auf dem Typenschild passen.", `${s.titel}: ${QUELLEN[s.quelle].name} mit ${QUELLEN[s.quelle].wert}.`),
    ], `geraet 1 ${s.titel} ${optionen.join("")}`);
  }
  if (level === 2) {
    const k = sample(rng, GEBRAUCH_KARTEN.filter((x) => x.passt), 3).concat(sample(rng, GEBRAUCH_KARTEN.filter((x) => !x.passt), 3));
    const gemischt = shuffled(rng, k);
    // Frage je Karte mit Gerät und Quelle aus dem Kartentext, ohne zu sagen, ob die Zahlen gleich sind
    const fehler = Object.fromEntries(k.map((x) => {
      const m = /^(.+?) \([^)]*\) (?:mit|an) (?:einer |der )?(.+?) \([^)]*\)$/.exec(x.text);
      return [x.text, m ? `Vergleiche die Zahl bei „${m[1]}“ mit der Zahl bei „${m[2]}“. Was fällt dir auf?` : "Vergleiche die Zahl beim Gerät mit der Zahl bei der Quelle. Was fällt dir auf?"];
    }));
    const f = pick(rng, GEBRAUCH_FRAGEN);
    const kk: KorbKarte[] = gemischt.map((x) => ({ text: x.text, korb: x.passt ? 0 : 1 }));
    return aufgabe(null, [
      step("Passen die Spannungen von Gerät und Quelle zusammen? Sortiere in die passende Kategorie.", [koerbe(rng, ["Spannungen passen", "Spannungen passen nicht"], kk, 6, fehler)], "Vergleiche die Spannung des Geräts mit der Spannung der Quelle.", "Gerät und Quelle müssen dieselbe Spannung haben.", { keyInstruction: "Passen die Spannungen von Gerät und Quelle zusammen? Sortiere in die Körbe." }),
      frageStep(rng, f),
    ], `geraet 2 ${gemischt.map((x) => x.text.length).join(",")} ${f.frage}`);
  }
  const aussagen = shuffled(rng, [...sample(rng, NETZ_AUSSAGEN.filter((x) => x.wahr), pick(rng, [2, 3])), ...sample(rng, NETZ_AUSSAGEN.filter((x) => !x.wahr), pick(rng, [2, 3]))]);
  const r = pick(rng, NETZ_FRAGEN);
  const ausgang = pick(rng, ["5 V", "9 V", "12 V"]);
  const geraete = ausgang === "5 V" ? ["Handy mit 5 V", "Spielzeugauto mit 3 V", "Taschenlampe mit 1,5 V"] : ausgang === "9 V" ? ["Funkgerät mit 9 V", "Handy mit 5 V", "Radio mit 4,5 V"] : ["Lüfter mit 12 V", "Handy mit 5 V", "Rauchmelder mit 9 V"];
  return aufgabe("Netzteile stellen die Spannung für Geräte bereit.", [
    step("Welche Aussagen über Netzteile stimmen? Wähle alle.", [{ t: "choice", multiple: true, options: aussagen.map((x) => x.text), answer: aussagen.flatMap((x, i) => (x.wahr ? [i] : [])), mistakes: aussagen.flatMap((x, i) => (!x.wahr && NETZ_AUSSAGE_FRAGEN[x.text] ? [{ option: i, message: NETZ_AUSSAGE_FRAGEN[x.text]! }] : [])) }],
      "Ein Gerät braucht die Spannung, für die es gebaut ist.", "Das Netzteil muss zur Spannungsangabe des Geräts passen. Der Stecker allein reicht nicht."),
    step("Welches Gerät darfst du an dieses Netzteil anschließen?", [sb({ art: "schild", titel: "Netzteil", zeilen: [["Eingang", "230 V"], ["Ausgang", ausgang]] }), wahl(rng, geraete[0]!, [{ text: "Küchenmixer mit 230 V", grund: "Welche Zahl auf dem Schild steht beim Anschluss für das Gerät, und welche beim Anschluss an die Steckdose?" }, geraete[1]!])],
      "Die Spannung am Ausgang soll zur Angabe des Geräts passen.", `Am Ausgang liegen ${ausgang}, passend ist das ${geraete[0]!}.`),
    frageStep(rng, r),
  ], `geraet 3 ${aussagen.map((x) => x.text.length).join(",")} ${r.fall} ${ausgang}`);
}

// ---------------------------------------------------------------------------
// 2.7 stromkreis-em-alltag

const EM_EINSAETZE = [
  { links: "Schrottplatzkran", rechts: "hebt schwere Eisenteile an und lässt sie auf Knopfdruck wieder los" },
  { links: "elektrische Türklingel", rechts: "zieht einen Klöppel an die Glocke" },
  { links: "elektrischer Türöffner", rechts: "zieht den Riegel zurück, wenn man den Knopf drückt" },
  { links: "Magnet in der Müllsortieranlage", rechts: "zieht Eisenteile aus dem Müll und gibt sie bei ausgeschaltetem Strom frei" },
  { links: "Haltemagnet an der Brandschutztür", rechts: "lässt die offene Tür zufallen, wenn der Strom ausfällt" },
  { links: "Hebemagnet im Hafen", rechts: "hebt schwere Stahlteile an und setzt sie ab, wenn der Strom aus ist" },
  { links: "Magnetventil in der Waschmaschine", rechts: "öffnet den Wasserhahn, sobald Strom fließt" },
  { links: "Schloss mit Magnetverschluss", rechts: "hält die Tür zu, solange Strom fließt, und gibt sie bei ausgeschaltetem Strom frei" },
];
const EM_FRAGEN: Record<string, string> = {
  Schrottplatzkran: "Was soll der Magnet mit dem Eisen tun, und wann soll er es wieder loslassen?",
  "elektrische Türklingel": "Was muss der Elektromagnet in der Klingel bewegen, damit sie läutet?",
  "elektrischer Türöffner": "Was muss beim Türöffner bewegt werden, damit die Tür aufgeht?",
  "Magnet in der Müllsortieranlage": "Was soll aus dem Müll geholt werden, und wann soll es herunterfallen?",
  "Haltemagnet an der Brandschutztür": "Was soll mit der Tür geschehen, wenn kein Strom mehr fließt?",
  "Hebemagnet im Hafen": "Was wird im Hafen bewegt, und wann wird es abgesetzt?",
  "Magnetventil in der Waschmaschine": "Was wird im Magnetventil durch den Strom geöffnet?",
  "Schloss mit Magnetverschluss": "Soll die Tür bei ausgeschaltetem Strom zu oder frei sein?",
};
const EM_GRUENDE: Frage[] = [
  { frage: "Warum nutzt der Schrottplatzkran einen Elektromagneten und keinen Dauermagneten?", richtig: "Man kann ihn ausschalten, dann fällt der Schrott.", falsch: [{ text: "Ein Elektromagnet ist stärker, weil er Strom braucht.", grund: "Reicht es, wenn der Magnet stark ist? Wie wird der Kran den Schrott wieder los?" }, { text: "Ein Dauermagnet zieht kein Eisen an.", grund: "Zieht ein Dauermagnet, zum Beispiel an der Pinnwand, Eisen an?" }], hint: "Der Kran muss die Last auch wieder loswerden." },
  { frage: "Warum braucht die elektrische Klingel einen Elektromagneten?", richtig: "Man kann ihn immer wieder ein- und ausschalten.", falsch: [{ text: "Er wirkt immer gleich stark und muss nie geschaltet werden.", grund: "Soll die Klingel immer gleich wirken oder zwischendurch aus- und angehen?" }, { text: "Ein Elektromagnet ist leichter als ein Dauermagnet.", grund: "Spielt das Gewicht eine Rolle dafür, dass der Klöppel immer wieder anschlägt?" }], hint: "Die Klingel soll wiederholt anschlagen." },
  { frage: "Warum nimmt ein Türöffner einen Elektromagneten?", richtig: "Er zieht den Riegel nur zurück, wenn Strom fließt.", falsch: [{ text: "Er wirkt auch ohne Strom und braucht deshalb keinen Knopf.", grund: "Wirkt ein Elektromagnet ohne Strom? Wozu bräuchte der Türöffner dann einen Knopf?" }, { text: "Ein Dauermagnet lässt sich per Knopf ausschalten.", grund: "Lässt sich die Wirkung eines Dauermagneten per Knopf abschalten?" }], hint: "Der Riegel soll nur auf Knopfdruck frei sein." },
  { frage: "Warum sind Brandschutztüren oft mit Elektromagneten offen gehalten?", richtig: "Bei Alarm fällt der Strom aus, der Magnet lässt los, die Tür fällt zu.", falsch: [{ text: "Der Magnet bleibt auch ohne Strom noch lange stark genug.", grund: "Wirkt ein Elektromagnet noch, wenn kein Strom durch ihn fließt?" }, { text: "Bei Alarm wird der Magnet besonders stark und zieht die Tür zu.", grund: "Fließt bei Alarm noch Strom durch den Magneten?" }], hint: "Was passiert mit dem Magneten, wenn der Strom ausgeht?" },
  { frage: "Warum nimmt man in der Müllsortieranlage einen Elektromagneten für Eisenteile?", richtig: "Man kann ihn ausschalten, dann fallen die Eisenteile herunter.", falsch: [{ text: "Ein Elektromagnet zieht auch Plastik und Holz an.", grund: "Zieht ein Elektromagnet Plastik und Holz an?" }, { text: "Ein Dauermagnet ist für Eisenteile zu schwach.", grund: "Reicht es, wenn der Magnet stark ist? Müssen die Eisenteile später nicht auch wieder herunterfallen?" }], hint: "Die Eisenteile sollen später wieder losgelassen werden." },
  { frage: "Wann nimmst du lieber einen Dauermagneten statt eines Elektromagneten?", richtig: "wenn er immer wirken soll, zum Beispiel an der Pinnwand", falsch: [{ text: "wenn der Magnet bei Bedarf ausgeschaltet werden soll", grund: "Lässt sich ein Dauermagnet ausschalten?" }, { text: "wenn die Stärke des Magneten verändert werden soll", grund: "Wovon hängt die Stärke eines Elektromagneten ab, und wovon die eines Dauermagneten?" }], hint: "Ein Dauermagnet braucht keine Stromquelle." },
  { frage: "Warum nimmt man im Hafen einen Elektromagneten, um Stahlteile zu verladen?", richtig: "Man kann ihn ausschalten, dann setzt er die Last ab.", falsch: [{ text: "Ein Elektromagnet stößt Stahl ab und hebt ihn dadurch.", grund: "Zieht ein Magnet Stahl an oder stößt er ihn ab?" }, { text: "Ein Dauermagnet würde Stahlteile gar nicht halten.", grund: "Hält ein Dauermagnet Stahlteile fest? Denk an einen Magneten am Kühlschrank." }], hint: "Die Last soll auch wieder abgesetzt werden." },
  { frage: "Warum öffnet in der Waschmaschine ein Elektromagnet das Wasserventil?", richtig: "Mit Strom lässt sich das Ventil öffnen und schließen, ohne dass jemand dreht.", falsch: [{ text: "Der Elektromagnet pumpt das Wasser in die Maschine.", grund: "Pumpt ein Magnet das Wasser, oder bewegt er nur einen Teil im Ventil?" }, { text: "Ohne Elektromagnet bräuchte die Maschine kein Ventil.", grund: "Wie käme das Wasser dann kontrolliert in die Maschine?" }], hint: "Wer soll das Ventil bedienen, wenn niemand am Wasserhahn steht?" },
  { frage: "Warum ist ein Schloss mit Elektromagnet praktisch?", richtig: "Man kann es mit einem Schalter aus der Ferne öffnen und schließen.", falsch: [{ text: "Es braucht dafür keinen Strom.", grund: "Wirkt ein Elektromagnet, wenn kein Strom durch ihn fließt?" }, { text: "Es hält die Tür immer zu, auch wenn der Strom ausfällt.", grund: "Was passiert mit dem Elektromagneten, wenn kein Strom mehr fließt?" }], hint: "Was kannst du mit dem Strom machen, ohne zur Tür zu gehen?" },
] as Frage[];
// Die Frage nach der Reihenfolge nennt schon die Schritte des Ablaufs. Darum fragen die Anschlussfragen nach etwas, das in keinem Schritt steht
// (Stoffe, Ausfall, Übertragung auf einen anderen Fall). Gründe sind Fragen zur gewählten Option und nennen die richtige nicht.
const GRUND_HOLZ = "Gehört Holz zu den Stoffen, die ein Magnet anzieht?", GRUND_PLASTIK = "Gehört Plastik zu den Stoffen, die ein Magnet anzieht?";
const EM_ABLAEUFE: { name: string; schritte: string[]; fragen: Frage[] }[] = [
  {
    name: "Klingel", schritte: [
      "Du drückst den Klingelknopf, der Stromkreis ist geschlossen.", "Der Elektromagnet wird magnetisch und zieht den Anker an.", "Der Klöppel am Anker schlägt an die Glocke.",
      "Dabei öffnet sich der Kontakt und der Strom ist unterbrochen.", "Der Elektromagnet wirkt nicht mehr, eine Feder zieht den Anker zurück und der Kontakt schließt wieder.",
    ],
    fragen: [
      { frage: "Woraus muss der Anker in der Klingel bestehen, damit der Elektromagnet ihn anzieht?", richtig: "aus Eisen", falsch: [{ text: "aus Holz", grund: GRUND_HOLZ }, { text: "aus Kunststoff", grund: "Gehört Kunststoff zu den Stoffen, die ein Magnet anzieht?" }], hint: "Welche Stoffe zieht ein Magnet an?" },
      { frage: "Was würde passieren, wenn in der Klingel nichts den Anker zurückholte?", richtig: "Die Klingel würde nur einmal schlagen und dann still bleiben.", falsch: [{ text: "Die Klingel würde dauernd weiterläuten.", grund: "Was braucht der Anker, damit er ein zweites Mal anschlagen kann, wenn er an der Glocke hängt?" }, { text: "Die Klingel würde lauter schlagen.", grund: "Hängt die Lautstärke davon ab, ob der Anker zurückkommt? Was braucht der Klöppel für einen zweiten Schlag?" }], hint: "Was muss der Anker tun, damit der Kontakt wieder schließt?" },
      { frage: "Du hältst den Klingelknopf gedrückt, aber die Batterie der Klingel ist leer. Was passiert?", richtig: "Der Elektromagnet wirkt nicht, der Klöppel bewegt sich nicht.", falsch: [{ text: "Die Klingel läutet leiser, aber sie läutet.", grund: "Zieht ein Elektromagnet den Anker ein wenig an, wenn gar kein Strom fließt?" }, { text: "Der Klöppel schlägt einmal an und bleibt dann stehen.", grund: "Was braucht der Elektromagnet, um den Anker beim ersten Mal anzuziehen?" }], hint: "Was braucht der Elektromagnet, damit er wirkt?" },
      { frage: "Du lässt den Klingelknopf los. Was passiert mit dem Klöppel?", richtig: "Er bleibt still, denn der Stromkreis ist offen.", falsch: [{ text: "Er schlägt noch lange von allein weiter.", grund: "Was braucht der Elektromagnet, damit der Anker wieder angezogen wird? Fließt der Strom noch?" }, { text: "Er schlägt noch einmal besonders fest an.", grund: "Wird der Elektromagnet stärker, wenn du den Knopf loslässt?" }], hint: "Ist der Klingelknopf ein Schalter oder ein Taster?" },
    ],
  },
  {
    name: "Schrottplatzkran", schritte: [
      "Der Kran senkt den Magneten auf den Schrott.", "Der Strom wird eingeschaltet, der Elektromagnet hält den Schrott fest.", "Der Kran hebt den Schrott hoch und fährt zum Container.",
      "Der Strom wird ausgeschaltet.", "Der Elektromagnet wirkt nicht mehr, der Schrott fällt in den Container.",
    ],
    fragen: [
      { frage: "Welchen Schrott kann der Kran mit dem Elektromagneten heben?", richtig: "Gegenstände aus Eisen und Stahl", falsch: [{ text: "Gegenstände aus Holz", grund: GRUND_HOLZ }, { text: "Gegenstände aus Plastik", grund: GRUND_PLASTIK }], hint: "Magnete ziehen nur bestimmte Stoffe an." },
      { frage: "Was musst du am Kran ändern, damit er mehr Schrott festhält?", richtig: "Den Elektromagneten stärker machen, zum Beispiel mit mehr Strom.", falsch: [{ text: "Den Strom ausschalten und den Magneten kurz hochheben.", grund: "Hält der Elektromagnet etwas fest, wenn kein Strom fließt?" }, { text: "Den Magneten einmal um sich selbst drehen.", grund: "Wird ein Magnet stärker, wenn man ihn nur dreht? Wovon hängt seine Stärke ab?" }], hint: "Was macht einen Elektromagneten stärker?" },
      { frage: "Auf dem Platz liegen Aluminiumdosen und Eisenteile durcheinander. Was hebt der Magnet?", richtig: "nur die Eisenteile", falsch: [{ text: "alles, weil der Magnet so stark ist", grund: "Zieht ein Magnet alle Metalle an, oder nur bestimmte?" }, { text: "nur die Aluminiumdosen", grund: "Welches der beiden Metalle zieht ein Magnet an?" }], hint: "Welche Metalle zieht ein Magnet an?" },
      { frage: "Der Kranführer vergisst, den Strom einzuschalten, bevor er den Magneten auf den Schrott senkt. Was passiert?", richtig: "Der Magnet zieht den Schrott nicht an.", falsch: [{ text: "Der Magnet zieht den Schrott trotzdem ein wenig an.", grund: "Wirkt ein Elektromagnet, wenn kein Strom durch ihn fließt?" }, { text: "Der Schrott springt von selbst an den Magneten.", grund: "Was muss am Magneten geschehen, damit er etwas anzieht?" }], hint: "Wann wirkt ein Elektromagnet?" },
    ],
  },
  {
    name: "Brandschutztür", schritte: [
      "Strom fließt durch den Elektromagneten.", "Der Magnet hält die offene Brandschutztür fest.", "Der Feueralarm löst aus, der Strom wird unterbrochen.",
      "Der Elektromagnet wirkt nicht mehr.", "Die Tür schließt sich und hält Rauch und Feuer zurück.",
    ],
    fragen: [
      { frage: "Was muss an der Tür befestigt sein, damit der Magnet sie festhalten kann?", richtig: "ein Teil aus Eisen", falsch: [{ text: "ein Stück Holz", grund: GRUND_HOLZ }, { text: "eine Platte aus Plastik", grund: GRUND_PLASTIK }], hint: "Welche Stoffe zieht ein Magnet an?" },
      { frage: "Wie bringt man die Tür nach dem Alarm wieder dazu, offen zu bleiben?", richtig: "Man schaltet den Strom wieder ein, dann hält der Magnet die Tür.", falsch: [{ text: "Man dreht den Magneten um.", grund: "Wirkt ein Elektromagnet, wenn man ihn nur umdreht und kein Strom fließt?" }, { text: "Man nimmt einen Dauermagneten statt der Stromquelle.", grund: "Was würde ein Dauermagnet bei Alarm mit der Tür tun? Lässt er sie los?" }], hint: "Wann hält ein Elektromagnet etwas fest?" },
      { frage: "Der Strom bleibt den ganzen Tag eingeschaltet. Wie lange hält der Magnet die Tür dann offen?", richtig: "solange, bis jemand den Strom unterbricht", falsch: [{ text: "nur ein paar Minuten, dann lässt er von selbst los", grund: "Lässt ein Elektromagnet von selbst los, solange Strom durch ihn fließt?" }, { text: "nur, wenn jemand die Tür mit der Hand festhält", grund: "Braucht der Magnet die Hilfe einer Hand, solange Strom fließt?" }], hint: "Wovon hängt es ab, ob ein Elektromagnet wirkt?" },
    ],
  },
];

function emAlltag(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const ps = sample(rng, EM_EINSAETZE, pick(rng, [3, 4]));
    return aufgabe(null, [step("Wozu dient der Elektromagnet in dem Gerät? Ordne zu.", [elektromagnetBild({ windungen: 200, batterien: 2, kern: true, an: true }, ["schalter"], "Zur Erinnerung: Schalte den Elektromagneten an und aus und beobachte die Büroklammern."), zuordnenMit(rng, ps, (p) => EM_FRAGEN[p.links] ?? "Was soll der Elektromagnet hier tun?")],
      "Was soll der Elektromagnet festhalten, ziehen oder freigeben?", ps.map((p) => `${p.links}: ${p.rechts}`).join(". ") + ".")], `em-alltag 1 ${ps.map((p) => p.links).join(",")}`);
  }
  if (level === 2) {
    const [a, b] = sample(rng, EM_GRUENDE, 2) as [Frage, Frage];
    return aufgabe(null, [frageStep(rng, a), frageStep(rng, b)], `em-alltag 2 ${a.frage} ${b.frage}`);
  }
  const ab = pick(rng, EM_ABLAEUFE);
  const o = ordnenGemischt(rng, ab.schritte, "zuerst bis zuletzt");
  const fr = pick(rng, ab.fragen);
  return aufgabe(`${einName(rng)} erklärt: So arbeitet ${ab.name === "Klingel" ? "eine elektrische Klingel" : ab.name === "Schrottplatzkran" ? "ein Schrottplatzkran" : "eine Brandschutztür mit Haltemagnet"}.`, [
    step("Bringe die Schritte in die richtige Reihenfolge.", [...(ab.name === "Klingel" ? [sb({ art: "klingel" }, "Sieh dir die Bilder der Klingel an. Dann ordne die Schritte.")] : []), o], "Was passiert zuerst, was ist die Folge?", ab.schritte.join(" ")),
    frageStep(rng, fr),
  ], `em-alltag 3 ${ab.name} ${fr.frage}`);
}

export const phy5StromAlltag: BlockDef[] = [
  block("stromkreis-alltag-schaltung", alltagSchaltung),
  block("stromkreis-schalter", schalter),
  block("stromkreis-spannung-quelle", spannungQuelle),
  block("stromkreis-schutz", schutz),
  block("stromkreis-geraete-bestimmung", geraeteBestimmung),
  block("stromkreis-em-alltag", emAlltag),
];

