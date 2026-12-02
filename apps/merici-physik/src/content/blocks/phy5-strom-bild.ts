// Physik 5, Kapitel 2 „Stromkreise“, Teil 2: Strom im Alltag, Modelle, Schaltplan zeichnen, Idealisierungen, Leitfähigkeitsversuch.
// (Abschnitte 2.1 bis 2.3 des Katalogs). Rein qualitativ. Bilder: strombild (Tester, Modell), Schaltplan bauen, Sortierkörbe.
import type { BlockDef, Content, Level, Rng, SchaltAufbau, SchaltDraht, SchaltFest, SchaltGap, StromBild } from "../types";
import { nameMath } from "../physik/schaltplan";
import { stoffVon } from "../physik/strombild";
import { aufgabe, block, einName, koerbe, ordnenGemischt, pick, sample, shuffled, step, text, wahl, zuordnen, type Falsch, type Gen, type KorbKarte } from "./phy5-kit";
import { P, bauenC, lam, mot, parallelBauen, reihe, reiheBauen, sch, undOderBauen, zeige, type Bt } from "./phy5-strom-kit";

const n = nameMath;
/** Zuordnung mit Frage je Zeile: Bei falscher Wahl kommt die Frage zu genau dieser Zeile */
export function zuordnenMit(rng: Rng, paare: { links: string; rechts: string }[], frage: (p: { links: string; rechts: string }) => string, extra: string[] = []): Extract<Content, { t: "match" }> {
  const m = zuordnen(rng, paare, extra);
  const mistakes = paare.flatMap((p, i) => m.right.map((_, r) => r).filter((r) => r !== m.answer[i]).map((right) => ({ left: i, right, message: frage(p) })));
  return { ...m, mistakes };
}
/** Frage je Karte der Körbe: vorhandene Fragen bleiben, fehlende kommen aus der Vorlage */
const fehlerFuer = (karten: readonly KorbKarte[], fehler: Record<string, string>, vorlage: (k: KorbKarte) => string): Record<string, string> => ({ ...Object.fromEntries(karten.map((k) => [k.text, vorlage(k)])), ...fehler });
export const sb = (bild: StromBild, caption?: string): Content => ({ t: "strombild", bild, ...(caption !== undefined ? { caption } : {}) });
type Frage = { frage: string; richtig: string; falsch: Falsch[]; hint: string; modell?: "auto" | "wasser" };
const frageStep = (rng: Rng, f: Frage) => step(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig);

// ---------------------------------------------------------------------------
// 2.1 stromkreis-bedeutung

const STROM_JA = 0, STROM_NEIN = 1;
const BEDEUTUNG: KorbKarte[] = [
  { text: "Kühlschrank", korb: STROM_JA }, { text: "Fernseher", korb: STROM_JA }, { text: "Ampel", korb: STROM_JA }, { text: "Waschmaschine", korb: STROM_JA },
  { text: "Taschenlampe", korb: STROM_JA }, { text: "Haarföhn", korb: STROM_JA }, { text: "Computer", korb: STROM_JA }, { text: "Staubsauger", korb: STROM_JA },
  { text: "Kerze", korb: STROM_NEIN }, { text: "Bleistift", korb: STROM_NEIN }, { text: "Buch", korb: STROM_NEIN }, { text: "Fahrrad ohne Licht", korb: STROM_NEIN }, { text: "Holzspielzeug", korb: STROM_NEIN },
  { text: "Tretroller", korb: STROM_NEIN }, { text: "Schere", korb: STROM_NEIN }, { text: "Sanduhr", korb: STROM_NEIN }, { text: "Lagerfeuer", korb: STROM_NEIN },
];
const BEDEUTUNG_FEHLER: Record<string, string> = {
  Kerze: "Woher kommt das Licht der Kerze?",
  Buch: "Braucht ein Buch Energie, damit man es lesen kann?",
  Bleistift: "Was braucht ein Bleistift zum Schreiben?",
  Schere: "Was bewegt die Schere beim Schneiden?",
  Holzspielzeug: "Was treibt das Holzspielzeug an?",
  Lagerfeuer: "Fließt im Lagerfeuer ein Strom, damit es Licht und Wärme gibt?",
  Sanduhr: "Was lässt den Sand nach unten rieseln?",
  "Fahrrad ohne Licht": "Was treibt das Fahrrad an?",
  Tretroller: "Was treibt den Tretroller an?",
  Taschenlampe: "Was steckt in der Taschenlampe, damit sie leuchtet?",
  Kühlschrank: "Woran ist der Kühlschrank angeschlossen?",
  Ampel: "Was braucht die Ampel, damit ihre Lampen leuchten?",
};
const NETZ = 0, BATTERIE = 1, AKKU = 2;
const QUELLE_KARTEN: KorbKarte[] = [
  { text: "Kühlschrank", korb: NETZ }, { text: "Toaster", korb: NETZ }, { text: "Waschmaschine", korb: NETZ }, { text: "Fernseher", korb: NETZ }, { text: "Wasserkocher", korb: NETZ }, { text: "Föhn", korb: NETZ },
  { text: "Fernbedienung", korb: BATTERIE }, { text: "digitales Fieberthermometer", korb: BATTERIE }, { text: "Reisewecker", korb: BATTERIE },
  { text: "Handy", korb: AKKU }, { text: "Tablet", korb: AKKU }, { text: "kabellose Kopfhörer", korb: AKKU }, { text: "Smartwatch", korb: AKKU }, { text: "Elektroroller", korb: AKKU },
];
const QUELLE_FEHLER: Record<string, string> = {
  Handy: "Was machst du abends mit dem Handy?", Smartwatch: "Wie bekommt die Smartwatch wieder Energie, wenn sie leer ist?", "kabellose Kopfhörer": "Wie bekommen Kopfhörer ohne Kabel wieder Energie, wenn sie leer sind?",
  Tablet: "Wie bekommt das Tablet wieder Energie, wenn es leer ist?", Elektroroller: "Wie bekommt der Elektroroller wieder Energie, wenn er leer ist?",
  Fernbedienung: "Was machst du, wenn die Fernbedienung nicht mehr geht?", "digitales Fieberthermometer": "Ein digitales Fieberthermometer misst ohne Stecker in der Wand. Woher nimmt es seine Energie?", Reisewecker: "Was machst du, wenn der Reisewecker nicht mehr geht?",
  Kühlschrank: "Womit ist der Kühlschrank beim Benutzen verbunden?", Toaster: "Womit ist der Toaster beim Benutzen verbunden?", Wasserkocher: "Womit ist der Wasserkocher beim Benutzen verbunden?", Föhn: "Womit ist der Föhn beim Benutzen verbunden?",
};
const AUSFALL_ALLE: { text: string; geht: boolean }[] = [
  { text: "der Kühlschrank", geht: false }, { text: "der Fernseher", geht: false }, { text: "die Deckenlampe", geht: false }, { text: "der Router für das WLAN", geht: false }, { text: "der Elektroherd", geht: false }, { text: "die Ampel an der Kreuzung", geht: false },
  { text: "die Taschenlampe mit Batterien", geht: true }, { text: "der Wecker mit Batterie", geht: true }, { text: "die Kerze auf dem Tisch", geht: true }, { text: "das Fahrrad ohne Licht", geht: true }, { text: "das Buch am Fenster", geht: true }, { text: "die Armbanduhr mit Batterie", geht: true },
];
const AUSFALL_REGELN: Frage[] = [
  { frage: "Warum bleibt bei einem Stromausfall der Aufzug im Haus stehen?", richtig: "Sein Antrieb bekommt keinen Strom mehr aus dem Netz.", falsch: [{ text: "Im Aufzug ist eine Batterie, die gerade leer geworden ist.", grund: "Was braucht der Antrieb eines Aufzugs zum Arbeiten?" }, { text: "Der Aufzug bleibt aus Vorsicht stehen, auch wenn Strom da ist.", grund: "Ist bei einem Stromausfall im Haus noch Strom da?" }], hint: "Woher bekommt der Motor des Aufzugs seine Energie?" },
  { frage: "Was ist bei einem Stromausfall mit dem Kühlschrank sinnvoll?", richtig: "Die Tür geschlossen lassen, damit die Kälte drin bleibt.", falsch: [{ text: "Die Tür weit aufmachen, damit er sich erholt.", grund: "Was geschieht mit der kalten Luft bei offener Tür?" }, { text: "Die Lebensmittel einmal gut durchschütteln.", grund: "Wird etwas kälter, nur weil man es schüttelt?" }], hint: "Was hält die Kälte im Kühlschrank?" },
  { frage: "Du brauchst bei Stromausfall im Dunkeln Licht. Was ist am sichersten?", richtig: "Eine Taschenlampe mit Batterien benutzen.", falsch: [{ text: "Mehrere Kerzen im Zimmer verteilen und weggehen.", grund: "Ist es sicher, brennende Kerzen allein zu lassen?" }, { text: "Den Fernseher als Lampe benutzen.", grund: "Was liefert der Fernseher bei einem Stromausfall?" }], hint: "Was leuchtet ohne Steckdose und ohne Flamme?" },
  { frage: "Warum ist ein Stromausfall in einer Eisdiele ein Problem?", richtig: "Die Kühlung stoppt, das Eis taut auf.", falsch: [{ text: "Bei Stromausfall wird das Eis besonders kalt.", grund: "Arbeitet die Kühlung, wenn sie keinen Strom bekommt? Was geschieht dann mit der Temperatur?" }, { text: "Die Kühltruhe läuft mit einer Batterie weiter.", grund: "Woher bekommt die Kühltruhe ihre Energie, wenn der Strom im Stadtteil ausfällt?" }], hint: "Woran ist die Kühltruhe angeschlossen?" },
  { frage: "Was passiert bei einem langen Stromausfall mit den Heizungen im Haus?", richtig: "Viele Heizungen brauchen Strom für Pumpe und Steuerung und fallen aus.", falsch: [{ text: "Sie heizen dann besonders stark.", grund: "Was geschieht mit einer Heizung, wenn Pumpe und Steuerung keinen Strom bekommen?" }, { text: "Nichts, sie brauchen nie Strom.", grund: "Woher bekommen Pumpe und Steuerung einer Heizung ihre Energie?" }], hint: "Woher bekommen Pumpe und Steuerung einer Heizung ihre Energie?" },
  { frage: "Warum fällt bei einem Stromausfall auch die Ampel aus?", richtig: "Die Lampen und die Steuerung der Ampel brauchen Strom aus dem Netz.", falsch: [{ text: "Die Ampel hat eine Batterie, die gerade leer ist.", grund: "Siehst du an einer Ampel eine Batterie? Woran hängt sie?" }, { text: "Bei Stromausfall schaltet jemand die Ampel aus Vorsicht ab.", grund: "Muss jemand die Ampel abschalten, wenn kein Strom ankommt?" }], hint: "Woran ist die Ampel angeschlossen?" },
];
function bedeutung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return aufgabe(null, [step("Läuft das Gerät mit elektrischem Strom? Sortiere die Dinge in die passende Kategorie.", [koerbe(rng, ["läuft mit Strom", "läuft ohne Strom"], BEDEUTUNG, 8, fehlerFuer(BEDEUTUNG, BEDEUTUNG_FEHLER, (k) => (k.korb === STROM_JA ? `Wie bekommt „${k.text}“ Energie: über Kabel oder Batterie?` : `Was lässt „${k.text}“ funktionieren: Strom oder etwas anderes?`)))],
      "Fließt in dem Gerät elektrischer Strom, wenn es funktioniert?", "Geräte mit Steckdose, Batterie oder Akku brauchen Strom. Die anderen Dinge funktionieren ohne Strom.",
      // keyInstruction: früherer Wortlaut („… in die Körbe“) bleibt der Fingerabdruck
      { keyInstruction: "Braucht das Gerät Strom? Sortiere die Dinge in die Körbe." })], "bedeutung 1");
  }
  if (level === 2) {
    const f = pick(rng, [
      { frage: "Was unterscheidet einen Akku von einer Batterie?", richtig: "Einen Akku kann man wieder aufladen, eine Batterie nicht.", falsch: [{ text: "Ein Akku liefert den Strom direkt aus der Steckdose.", grund: "Hängt ein Handy beim Telefonieren an der Steckdose?" }, { text: "Eine Batterie wird immer mit einem Kabel geladen.", grund: "Hast du schon einmal eine Fernbedienungsbatterie an ein Ladekabel gehängt?" }], hint: "Was machst du mit einem leeren Handy, was mit einer leeren Fernbedienung?" },
      { frage: "Woher kommt der Strom, wenn du einen Kühlschrank anschließt?", richtig: "aus dem Stromnetz über die Steckdose", falsch: [{ text: "aus einer Batterie im Kühlschrank", grund: "Würde eine Batterie reichen, wenn der Kühlschrank Tag und Nacht läuft?" }, { text: "aus dem Akku im Netzkabel", grund: "Muss ein Kabel Energie speichern, damit der Kühlschrank läuft?" }], hint: "Womit ist ein Kühlschrank Tag und Nacht verbunden?" },
      { frage: "Was passiert mit einer Batterie, die leer ist?", richtig: "Sie hat keine Energie mehr, die sie abgeben kann.", falsch: [{ text: "Der Strom ist aus ihr herausgelaufen.", grund: "Ist Strom ein Stoff, der ausläuft? Was hat sich in der Batterie verändert?" }, { text: "Sie wird leichter, weil Strom fehlt.", grund: "Ist eine leere Batterie leichter als eine volle?" }], hint: "Was ist in einer Batterie gespeichert? Was gibt sie beim Einschalten ab?" },
    ] as Frage[]);
    return aufgabe(null, [
      step("Woher bekommt das Gerät beim Benutzen seine Energie? Sortiere in die passende Kategorie.", [koerbe(rng, ["Kabel in der Steckdose", "Batterie zum Wechseln", "Akku zum Aufladen"], QUELLE_KARTEN, 7, fehlerFuer(QUELLE_KARTEN, QUELLE_FEHLER, (k) => `Woher kommt die Energie für „${k.text}“ beim Benutzen? Kabel in der Steckdose, Batterie zum Wechseln oder Akku zum Aufladen?`))],
        "Hängt das Gerät am Kabel? Hat es Batterien oder wird es aufgeladen?", "Geräte mit Kabel in der Steckdose hängen am Stromnetz. Bei Geräten mit Batterie wechselt man die leere Batterie. Geräte mit Akku lädt man wieder auf.",
        { keyInstruction: "Woher bekommt das Gerät seinen Strom? Sortiere in die Körbe." }),
      frageStep(rng, f),
    ], `bedeutung 2 ${f.frage}`);
  }
  const alle = shuffled(rng, [...sample(rng, AUSFALL_ALLE.filter((x) => !x.geht), pick(rng, [3, 4])), ...sample(rng, AUSFALL_ALLE.filter((x) => x.geht), pick(rng, [2, 3]))]);
  const fragen = sample(rng, AUSFALL_REGELN, 2);
  return aufgabe(`${einName(rng)} sitzt zu Hause. Plötzlich fällt der Strom im ganzen Stadtteil aus.`, [
    step("Was funktioniert bei dem Stromausfall nicht mehr? Wähle alle.", [{ t: "choice", multiple: true, options: alle.map((x) => x.text), answer: alle.flatMap((x, i) => (x.geht ? [] : [i])), mistakes: alle.flatMap((x, i) => (x.geht ? [{ option: i, message: `Braucht ${x.text} eine Steckdose?` }] : [])) }],
      "Hängt das Gerät am Stromnetz? Dann fällt es aus. Was läuft mit Batterie oder ganz ohne Strom?", "Alle Geräte am Stromnetz fallen aus. Batteriegeräte und Dinge ohne Strom funktionieren weiter."),
    ...fragen.map((x) => frageStep(rng, x)),
  ], `bedeutung 3 ${alle.map((x) => x.text.length).join(",")} ${fragen.map((x) => x.frage).join(" ")}`);
}

// ---------------------------------------------------------------------------
// 2.1 stromkreis-modell

interface ModellTeil { modell: string; bauteil: string }
const AUTO_TEILE: ModellTeil[] = [
  { modell: "der Antrieb", bauteil: "die Batterie" }, { modell: "die Schranke", bauteil: "der Schalter" }, { modell: "die Baustelle", bauteil: "die Lampe" },
  { modell: "die Straße", bauteil: "die Leitung" }, { modell: "die fahrenden Autos", bauteil: "der elektrische Strom" },
];
const WASSER_TEILE: ModellTeil[] = [
  { modell: "die Pumpe", bauteil: "die Batterie" }, { modell: "der Hahn", bauteil: "der Schalter" }, { modell: "das Wasserrad", bauteil: "die Lampe" },
  { modell: "das Rohr", bauteil: "die Leitung" }, { modell: "das fließende Wasser", bauteil: "der elektrische Strom" },
];
const AUTO_VORGANG: ModellTeil[] = [
  { modell: "Die Schranke wird geschlossen.", bauteil: "Der Schalter wird geöffnet." }, { modell: "Die Autos stehen im Stau.", bauteil: "Es fließt kein Strom." },
  { modell: "Der Antrieb fällt aus.", bauteil: "Die Batterie ist leer." }, { modell: "Die Schranke ist offen, die Autos fahren im Kreis.", bauteil: "Der Stromkreis ist geschlossen." },
  { modell: "Eine Absperrung unterbricht die Straße.", bauteil: "Eine Leitung ist durchgetrennt." }, { modell: "Die Autos geben an der Baustelle Energie ab.", bauteil: "Die Lampe wandelt Energie in Licht um." },
];
const WASSER_VORGANG: ModellTeil[] = [
  { modell: "Der Hahn wird zugedreht.", bauteil: "Der Schalter wird geöffnet." }, { modell: "Das Wasser steht still.", bauteil: "Es fließt kein Strom." },
  { modell: "Die Pumpe fällt aus.", bauteil: "Die Batterie ist leer." }, { modell: "Der Hahn ist offen, das Wasser fließt im Kreis.", bauteil: "Der Stromkreis ist geschlossen." },
  { modell: "Das Rohr ist an einer Stelle abgeschnitten.", bauteil: "Eine Leitung ist durchgetrennt." }, { modell: "Das Wasser treibt das Wasserrad an.", bauteil: "Die Lampe wandelt Energie in Licht um." },
];
const MODELL_GRENZEN: (Frage & { modell?: "auto" | "wasser" })[] = [
  { modell: "wasser", frage: "Im Wassermodell läuft Wasser aus, wenn das Rohr ein Loch hat. Was passiert im Stromkreis, wenn ein Kabel durchgeschnitten wird?", richtig: "Es läuft nichts aus, der Strom fließt nur nicht mehr weiter.", falsch: [{ text: "Aus dem Kabel tropft der Strom heraus.", grund: "Strom tropft nicht heraus. Das ist ein Unterschied zum Wasser." }, { text: "Der Strom sammelt sich auf dem Boden.", grund: "Strom sammelt sich nicht, er fließt nur im geschlossenen Kreis." }], hint: "Das Modell zeigt hier einen Unterschied zum echten Stromkreis." },
  { modell: "auto", frage: "Welche Aussage über das Autobahnmodell stimmt?", richtig: "Das Modell zeigt, dass der Strom im Kreis fließt. Im Kabel fahren aber keine Autos.", falsch: [{ text: "Im Stromkreis fahren wirklich kleine Autos durch das Kabel.", grund: "Die Autos sind nur ein Bild für den Strom." }, { text: "Das Modell zeigt alles genau so, wie es wirklich im Kabel ist.", grund: "Ein Modell vereinfacht und zeigt nur einen Teil der Wirklichkeit." }], hint: "Ein Modell vereinfacht." },
  { modell: "wasser", frage: "Wo passt das Wassermodell nicht zum echten Stromkreis?", richtig: "Aus einem durchgeschnittenen Kabel läuft nichts aus.", falsch: [{ text: "Das Wasser fließt im Kreis, der Strom ebenfalls.", grund: "Das passt zum Strom: Auch er fließt im geschlossenen Kreis." }, { text: "Die Pumpe treibt das Wasser an, die Batterie den Strom.", grund: "Das passt: Auch die Batterie treibt den Strom an." }], hint: "Suche etwas, das beim Wasser geschieht, aber nicht beim Strom." },
  { modell: "auto", frage: "Wo passt das Autobahnmodell nicht zum echten Stromkreis?", richtig: "Autos kann man sehen und anfassen, den Strom nicht.", falsch: [{ text: "Die Autos stehen, wenn die Schranke zu ist, der Strom bei offenem Schalter.", grund: "Das passt: Auch der Strom fließt nicht, wenn der Schalter offen ist." }, { text: "Die Autos fahren im Kreis, der Strom ebenfalls.", grund: "Das passt: Der Strom fließt ebenfalls im Kreis." }], hint: "Was ist im echten Kabel anders als auf der Straße?" },
  { frage: "Wozu sind Modelle in der Physik gut?", richtig: "Sie helfen, Unsichtbares zu verstehen, auch wenn sie nicht alles zeigen.", falsch: [{ text: "Sie zeigen immer die ganze Wahrheit über eine Sache.", grund: "Ein Modell vereinfacht und lässt vieles weg." }, { text: "Sie ersetzen das Original, sodass man nichts untersuchen muss.", grund: "Ein Modell ersetzt den Versuch nicht. Es ist ein Hilfsbild zum Verstehen." }], hint: "Ein Modell ist ein Hilfsbild." },
  { modell: "auto", frage: "Wofür steht die Schranke im Autobahnmodell?", richtig: "für den Schalter, weil sie den Weg sperrt", falsch: [{ text: "für die Batterie, weil sie die Autos antreibt", grund: "Das Antreiben macht die Batterie. Die Schranke sperrt nur den Weg." }, { text: "für die Lampe, weil sie Energie abgibt", grund: "Die Lampe wäre im Modell die Baustelle. Die Schranke gibt keine Energie ab." }], hint: "Was macht die Schranke mit den Autos?" },
  { modell: "wasser", frage: "Wofür steht der Hahn im Wassermodell?", richtig: "für den Schalter, weil er den Weg öffnet oder sperrt", falsch: [{ text: "für die Batterie, weil er das Wasser antreibt", grund: "Das Antreiben macht die Pumpe, sie entspricht der Batterie. Der Hahn sperrt nur den Weg." }, { text: "für die Lampe, weil er das Wasserrad dreht", grund: "Das Wasserrad entspricht der Lampe. Der Hahn dreht nichts, er lässt Wasser durch oder nicht." }], hint: "Was macht ein Hahn mit dem Wasser?" },
  { modell: "wasser", frage: "Wohin fließt das Wasser, nachdem es das Wasserrad angetrieben hat?", richtig: "Es fließt im Kreis weiter zur Pumpe zurück.", falsch: [{ text: "Es bleibt im Wasserrad hängen und ist danach nicht mehr da.", grund: "Das Wasser fließt im Kreis weiter, es bleibt nicht im Rad." }, { text: "Es verschwindet, die Pumpe holt neues aus dem Boden.", grund: "Das Wasser wird nicht neu gebraucht, es läuft im Kreis." }], hint: "Was zeigt das Bild bei geschlossenem Hahn?" },
  { modell: "auto", frage: "Was passiert im Autobahnmodell mit den Autos an der Baustelle?", richtig: "Sie fahren hindurch und geben dabei Energie ab.", falsch: [{ text: "Sie bleiben dort stehen und kommen nie zurück.", grund: "Der Strom geht im Kreis, die Autos kommen wieder zur Batterie." }, { text: "Sie verschwinden und der Antrieb schickt neue los.", grund: "Es gehen keine Autos verloren, sie fahren im Kreis." }], hint: "Was zeigt die Baustelle im Modell?" },
];

function modell(level: Level, rng: Rng): Gen {
  const art = pick(rng, ["auto", "wasser"] as const);
  const teile = art === "auto" ? AUTO_TEILE : WASSER_TEILE;
  const vorgaenge = art === "auto" ? AUTO_VORGANG : WASSER_VORGANG;
  const name = art === "auto" ? "Autobahnmodell" : "Wassermodell";
  const bild = sb({ art: "kreis", modell: art, offen: rng() < 0.5 });
  if (level === 1) {
    const ps = sample(rng, teile, pick(rng, [3, 4]));
    return aufgabe(`Ein Stromkreis lässt sich mit dem ${name} erklären.`, [
      step("Ordne jedem Teil des Modells das passende Teil im Stromkreis zu.", [bild, zuordnenMit(rng, ps.map((p) => ({ links: p.modell[0]!.toUpperCase() + p.modell.slice(1), rechts: p.bauteil })), (p) => `Was macht „${p.links}“ im Modell? Welches Bauteil im Stromkreis hat dieselbe Aufgabe?`)],
        "Was macht das Teil im Modell mit dem Wasser? Welches Teil im Stromkreis tut dasselbe?", ps.map((p) => `${p.modell}: ${p.bauteil}`).join(". ") + "."),
    ], `modell 1 ${art} ${ps.map((p) => p.modell).join(",")}`);
  }
  if (level === 2) {
    const ps = sample(rng, vorgaenge, 4);
    return aufgabe(`Das ${name} zeigt, was im Stromkreis passiert.`, [
      step("Ordne jeden Vorgang im Modell dem Vorgang im Stromkreis zu.", [bild, zuordnenMit(rng, ps.map((p) => ({ links: p.modell, rechts: p.bauteil })), (p) => `Was hat im Stromkreis dieselbe Folge wie „${p.links}“ im Modell?`)],
        "Probiere am Bild aus, was passiert. Vergleiche mit Schalter, Batterie und Leitung.", ps.map((p) => `${p.modell.replace(/\.$/, "")}. Im Stromkreis heißt das: ${p.bauteil[0]!.toLowerCase() + p.bauteil.slice(1)}`).join("\n")),
    ], `modell 2 ${art} ${ps.map((p) => p.modell).join(",")}`);
  }
  const passt = <T extends { modell?: "auto" | "wasser" }>(xs: T[]) => xs.filter((x) => !x.modell || x.modell === art);
  const f = pick(rng, passt(MODELL_GRENZEN));
  const g = pick(rng, passt(MODELL_GRENZEN).filter((x) => x !== f));
  return aufgabe(`${einName(rng)} erklärt den Stromkreis mit dem ${name}.`, [
    step(f.frage, [bild, wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig),
    frageStep(rng, g),
  ], `modell 3 ${art} ${f.frage} ${g.frage}`);
}

// ---------------------------------------------------------------------------
// 2.2 stromkreis-schaltplan-zeichnen

const t = (art: SchaltFest["art"], x: number, y: number, dreh: 0 | 90 | 180 | 270, name: string, extra: Partial<SchaltFest> = {}): SchaltFest => ({ art, x, y, dreh, name, ...extra });

/** Batterie und Lampe stehen schon im Raster, die Rückleitung ist gezogen; das Kind setzt den Schalter und verbindet */
function rahmenMitSchalter(geraet: Bt): SchaltGap {
  // feste Teile: 0 = Batterie (links, senkrecht), 1 = Gerät (rechts, senkrecht); Leiste: 2 = Schalter
  const fest: SchaltFest[] = [t("quelle", 0, 0, 90, "B"), t(geraet.art, 6, 0, 90, geraet.name!)];
  const drahte: SchaltDraht[] = [[0, 1, 1, 1]];
  const aufbau: SchaltAufbau = { breite: 7, hoehe: 3, fest, drahte };
  return {
    gap: "schaltplan", modus: "bauen", aufbau, leiste: [{ art: "schalter", name: "S" }],
    szenarien: [{ schalter: { S: 1 }, leuchtet: [geraet.name!] }, { schalter: { S: 0 }, leuchtet: [] }],
    struktur: [{ art: "reihe", a: "S", b: geraet.name! }],
    loesung: { teile: [P(2, 0)], drahte: [[0, 0, 2, 0], [2, 1, 1, 0]] },
  };
}

const ZEICHNEN_AUFTRAEGE: { text: string; gap: (rng: Rng) => SchaltGap; hint: string; erkl: string }[] = [
  { text: "Zeichne den Schaltplan einer Fahrradbeleuchtung mit zwei Lampen. Fällt eine Lampe aus, soll die andere weiterleuchten. Ein Schalter schaltet beide.", gap: () => parallelBauen(["L_1", "L_2"], true), hint: "Was soll mit der zweiten Lampe geschehen, wenn die erste fehlt?", erkl: "Jede Lampe hat einen eigenen Zweig, der Schalter sitzt im gemeinsamen Teil." },
  { text: "Zeichne den Schaltplan einer Lichterkette mit drei Lampen, bei der die anderen weiterleuchten, wenn eine ausfällt. Ein Schalter schaltet alle.", gap: () => parallelBauen(["L_1", "L_2", "L_3"], true), hint: "Was geschieht mit den anderen Lampen, wenn eine herausgedreht wird? Wie müssen die Lampen dafür liegen?", erkl: "Jede Lampe hat einen eigenen Zweig, der Schalter sitzt im gemeinsamen Teil." },
  { text: "Zeichne den Schaltplan einer Presse: Der Motor soll nur laufen, wenn beide Schalter geschlossen sind.", gap: () => reiheBauen([sch("S_1"), sch("S_2"), mot("M")]), hint: "Was muss mit beiden Schaltern geschehen, damit der Motor läuft? Wo müssen sie dafür im Stromkreis liegen?", erkl: "Zwei Schalter in Reihe: Nur wenn beide geschlossen sind, ist der Stromkreis geschlossen." },
  { text: "Zeichne den Schaltplan einer Maschine mit drei Sicherheitsschaltern: Der Motor soll nur laufen, wenn alle drei Schalter geschlossen sind.", gap: () => reiheBauen([sch("S_1"), sch("S_2"), sch("S_3"), mot("M")]), hint: "Wie viele Schalter müssen geschlossen sein, damit der Motor läuft? Wo müssen sie im Stromkreis liegen?", erkl: "Drei Schalter in Reihe: Nur wenn alle geschlossen sind, ist der Stromkreis geschlossen." },
  { text: "Zeichne den Schaltplan einer Kellerlampe, die an zwei Stellen einschaltbar ist: Jeder Schalter soll die Lampe allein einschalten.", gap: () => undOderBauen("oder", "S_1", "S_2", "L"), hint: "Wie viele Schalter müssen geschlossen sein, damit die Lampe leuchtet?", erkl: "Zwei Schalter parallel: Ein geschlossener Weg genügt." },
  { text: "Zeichne den Schaltplan einer alten Lichterkette mit zwei Lampen: Wird eine Lampe herausgedreht, sollen beide ausgehen. Ein Schalter schaltet beide.", gap: () => reiheBauen([sch("S"), lam("L_1"), lam("L_2")]), hint: "Wie viele Wege hat der Strom, wenn beide Lampen ausgehen, sobald eine fehlt?", erkl: "Schalter und beide Lampen liegen in Reihe: Fehlt eine Lampe, ist der Kreis offen." },
];
const ZEICHEN_REGELN: Frage[] = [
  { frage: "Wie zeichnet man die Leitungen in einem Schaltplan?", richtig: "mit geraden Linien, die rechtwinklig verlaufen", falsch: [{ text: "mit Wellenlinien, wie die Kabel wirklich liegen", grund: "Zeigt ein Schaltplan, wie die Kabel wirklich liegen, oder nur, was womit verbunden ist?" }, { text: "mit bunten Stiften, je nach Kabelfarbe", grund: "Kann man im Schaltplan die Kabelfarbe sehen, oder zeichnet man dort etwas anderes?" }], hint: "Der Plan soll übersichtlich sein." },
  { frage: "Was gehört unbedingt in jeden Schaltplan eines Stromkreises?", richtig: "Quelle, Verbraucher und eine geschlossene Leitung", falsch: [{ text: "ein Foto der Batterie und der Kabel", grund: "Zeichnet man im Schaltplan Fotos oder Schaltzeichen?" }, { text: "die genaue Länge jedes Kabels", grund: "Braucht man die Kabellänge, um zu sehen, ob der Kreis geschlossen ist?" }], hint: "Denk an den geschlossenen Kreis." },
  { frage: "Wie prüfst du, ob dein Schaltplan stimmt?", richtig: "Du folgst mit dem Finger dem Weg des Stroms im Kreis.", falsch: [{ text: "Du prüfst, ob der Plan genauso aussieht wie das Foto der Bauteile.", grund: "Kann man am Aussehen der Bauteile erkennen, ob der Kreis geschlossen ist?" }, { text: "Du prüfst, ob alle Leitungen gleich lang gezeichnet sind.", grund: "Sagt die Länge der Linien etwas darüber, ob der Kreis geschlossen ist?" }], hint: "Der Strom braucht einen geschlossenen Weg." },
] as Frage[];

function schaltplanZeichnen(level: Level, rng: Rng): Gen {
  const name = einName(rng);
  if (level === 1) {
    const ger = rng() < 0.3 ? mot("M") : lam("L");
    const gerText = ger.art === "motor" ? "den Motor" : "die Lampe";
    const gerDativ = ger.art === "motor" ? "dem Motor" : "der Lampe";
    const kontext = pick(rng, ger.art === "motor" ? ["ein Modellauto", "ein kleiner Ventilator", "ein Spielzeugboot"] : ["eine Taschenlampe", "ein Nachtlicht", "eine Zeltlampe", "eine Fahrradlampe"]);
    const f = pick(rng, ZEICHEN_REGELN);
    return aufgabe(`${name} zeichnet den Schaltplan für ${kontext}. Batterie und ${ger.art === "motor" ? "Motor" : "Lampe"} stehen schon im Plan.`, [
      step(`Ergänze den Schaltplan: Setze den Schalter ${n("S")} ein und verbinde ihn mit der Batterie ${n("B")} und mit ${gerDativ} ${n(ger.name!)}.`, [bauenC(rahmenMitSchalter(ger))],
        "Der Schalter liegt zwischen Batterie und Gerät. Der Kreis muss ganz geschlossen sein.", "Der Schalter liegt in Reihe mit dem Gerät. Bei geschlossenem Schalter ist der Stromkreis geschlossen.",
        { keyInstruction: `Ergänze den Schaltplan: Setze den Schalter ${n("S")} ein und verbinde ihn mit der Batterie ${n("B")} und ${gerText} ${n(ger.name!)}. Verbinde die Klemmen mit Leitungen.` }),
      frageStep(rng, f),
    ], `zeichnen 1 ${kontext} ${f.frage}`);
  }
  if (level === 2) {
    const kombis: Bt[][] = [[sch("S"), lam("L_1"), lam("L_2")], [sch("S"), lam("L"), mot("M")], [sch("S_1"), sch("S_2"), lam("L")], [sch("S"), mot("M"), lam("L")], [sch("S_1"), sch("S_2"), mot("M")], [sch("S"), lam("L_1"), lam("L_2"), lam("L_3")]];
    const teile: Bt[] = shuffled(rng, pick(rng, kombis));
    const namen = teile.map((x) => x.name!);
    const reihenfolge = namen.map(n).join(", ");
    const gap = reiheBauen(teile);
    return aufgabe(`${name} zeichnet einen Schaltplan.`, [
      step(`Die Bauteile ${reihenfolge} und die Batterie ${n("B")} liegen alle hintereinander. Zeichne den Schaltplan als geschlossenen Stromkreis.`, [bauenC(gap)],
        "Verbinde die Bauteile eins nach dem anderen. Am Ende muss die Leitung zur Batterie zurückführen.", "Alle Bauteile liegen in einem geschlossenen Kreis, der Strom hat nur einen Weg.",
        { keyInstruction: "Zeichne den Schaltplan: Setze die Bauteile ein und verbinde sie mit geraden Leitungen, sodass ein geschlossener Stromkreis entsteht." }),
    ], `zeichnen 2 ${teile.map((x) => x.art + (x.name ?? "")).join("")} ${name}`);
  }
  const a = pick(rng, ZEICHNEN_AUFTRAEGE);
  // ohne „struktur“: Die Rückmeldung kommt dann aus dem Verhalten (Frage zur Lampe) und nennt weder Fehler noch Regel
  const { struktur: _s, ...gap } = a.gap(rng);
  return aufgabe(`${name} bekommt einen Auftrag.`, [
    step(`${a.text} Baue den Plan mit den Bauteilen aus der Leiste.`, [bauenC(gap)], a.hint, a.erkl),
  ], `zeichnen 3 ${a.text}`);
}

// ---------------------------------------------------------------------------
// 2.2 stromkreis-idealisieren

const PLAN_JA = 0, PLAN_NEIN = 1;
const IDEAL_KARTEN: KorbKarte[] = [
  { text: "Schaltzeichen für jedes Bauteil", korb: PLAN_JA }, { text: "gerade, rechtwinklige Linien als Leitungen", korb: PLAN_JA }, { text: "Beschriftung der Bauteile mit Namen", korb: PLAN_JA }, { text: "welche Bauteile hintereinander und welche nebeneinander liegen", korb: PLAN_JA },
  { text: "Stellung des Schalters (offen oder geschlossen)", korb: PLAN_JA },
  { text: "Farbe der Kabel", korb: PLAN_NEIN }, { text: "Länge der Kabel", korb: PLAN_NEIN }, { text: "wirkliche Größe der Lampe", korb: PLAN_NEIN }, { text: "Gehäuse der Batterie", korb: PLAN_NEIN }, { text: "Material des Schalters", korb: PLAN_NEIN },
  { text: "Aussehen der Steckdose", korb: PLAN_NEIN }, { text: "wo die Bauteile auf dem Tisch liegen", korb: PLAN_NEIN },
];
const IDEAL_FEHLER: Record<string, string> = {
  "Stellung des Schalters (offen oder geschlossen)": "Woran erkennt man im Plan, ob der Schalter offen oder geschlossen ist?", "Beschriftung der Bauteile mit Namen": "Woran unterscheidest du im Plan zwei Lampen?",
  "Farbe der Kabel": "Ändert die Farbe eines Kabels etwas daran, ob der Strom fließt?", "Länge der Kabel": "Ändert ein langes oder kurzes Kabel etwas daran, wie die Bauteile verbunden sind?",
  "wirkliche Größe der Lampe": "Ist das Schaltzeichen der Lampe immer gleich groß, egal wie die Lampe aussieht?", "Gehäuse der Batterie": "Muss man das Gehäuse zeichnen, damit man den Stromkreis versteht?",
  "wo die Bauteile auf dem Tisch liegen": "Ändert die Lage auf dem Tisch etwas daran, wie die Bauteile verbunden sind?",
  "Material des Schalters": "Muss man wissen, aus welchem Material der Schalter ist, um den Stromkreis zu verstehen?",
};
const FOTO_PLAN: { aufbau: "lampe" | "kabel" | "motor"; intro: string; unterschiede: string[]; keine: string[] }[] = [
  { aufbau: "lampe", intro: "Vergleiche das Foto des Aufbaus mit dem Schaltplan darunter.",
    unterschiede: ["Die Kabelfarben fehlen im Plan.", "Der Plan zeigt nur Zeichen, keine echten Bauteile.", "Die Lage der Teile auf dem Tisch ist im Plan egal.", "Das gelbe Gehäuse der Batterie fehlt im Plan."],
    keine: ["Im Plan fehlt die Batterie.", "Im Plan sind die Bauteile anders verbunden.", "Im Plan fehlt der Schalter."] },
  { aufbau: "kabel", intro: "Vergleiche das Foto des Aufbaus mit dem Schaltplan darunter.",
    unterschiede: ["Der Plan zeichnet alle Leitungen gleich, egal wie lang.", "Die Lage links oder rechts spielt im Plan keine Rolle.", "Im Plan sind die Leitungen gerade Linien.", "Die Kabelfarben fehlen im Plan."],
    keine: ["Im Plan steckt ein zusätzliches Bauteil.", "Im Plan leuchtet die Lampe heller.", "Im Plan fehlt die Lampe."] },
  { aufbau: "motor", intro: "Vergleiche das Foto des Aufbaus mit dem Schaltplan darunter.",
    unterschiede: ["Im Plan steht nur das Zeichen für den Motor.", "Das Material des Schalters sieht man im Plan nicht.", "Das Aussehen der Batterie fehlt im Plan.", "Die Kabelfarben fehlen im Plan."],
    keine: ["Der Motor fehlt im Plan.", "Der Strom fließt im Plan anders.", "Im Plan fehlt der Schalter."] },
];
const KEINE_FRAGEN: Record<string, string> = {
  "Im Plan fehlt die Batterie.": "Zähle im Plan die Schaltzeichen. Ist eine Batterie dabei?",
  "Im Plan sind die Bauteile anders verbunden.": "Folge im Plan dem Weg des Stroms. Ist er anders als auf dem Foto?",
  "Im Plan fehlt der Schalter.": "Suche im Plan das Zeichen für den Schalter. Steht es dort?",
  "Im Plan steckt ein zusätzliches Bauteil.": "Vergleiche die Bauteile auf dem Foto mit denen im Plan. Hat der Plan mehr?",
  "Im Plan leuchtet die Lampe heller.": "Kann ein Schaltplan die Helligkeit einer Lampe verändern?",
  "Im Plan fehlt die Lampe.": "Suche im Plan das Zeichen für die Lampe. Steht es dort?",
  "Der Motor fehlt im Plan.": "Suche im Plan das Zeichen für den Motor. Steht es dort?",
  "Der Strom fließt im Plan anders.": "Vergleiche den Weg des Stroms im Plan mit dem auf dem Foto.",
};
const IDEAL_FRAGEN: Frage[] = [
  { frage: "Was zeigt ein Schaltplan von den Kabeln?", richtig: "nur, welche Teile verbunden sind", falsch: [{ text: "wie lang jedes Kabel in Wirklichkeit ist", grund: "Ändert die Länge eines Kabels etwas daran, wie die Teile verbunden sind?" }, { text: "welche Farbe jedes Kabel hat", grund: "Ändert die Farbe eines Kabels etwas daran, ob der Strom fließt?" }], hint: "Was braucht man, um den Stromkreis nachzubauen?" },
  { frage: "Wie wird eine Leitung im Schaltplan gezeichnet?", richtig: "als gerade Linie, weil sie den Strom sehr gut leitet", falsch: [{ text: "als Linie mit Hindernis, damit der Strom gebremst wird", grund: "Wäre ein Hindernis im Weg noch eine Leitung, oder ein eigenes Bauteil?" }, { text: "als dicke Linie, weil Kupferkabel schwer sind", grund: "Zeigt der Plan, wie dick oder wie schwer ein Kabel ist?" }], hint: "Wie gut leitet eine Leitung den Strom?" },
  { frage: "Warum steht für die Lampe im Plan immer derselbe Kreis mit Kreuz?", richtig: "Das Zeichen ist vereinbart, damit alle den Plan gleich lesen.", falsch: [{ text: "Alle Lampen sehen gleich aus, deshalb gibt es nur ein Zeichen.", grund: "Sehen alle Lampen gleich aus?" }, { text: "Das Zeichen zeigt die Farbe des Lichts der Lampe an.", grund: "Zeigt das Zeichen irgendwo die Farbe des Lichts?" }], hint: "Was passiert, wenn jeder ein eigenes Zeichen zeichnet?" },
  { frage: "Zwei Aufbauten sehen verschieden aus, haben aber dieselben Verbindungen. Was gilt für die Schaltpläne?", richtig: "Sie sind gleich, weil der Plan nur die Verbindungen zeigt.", falsch: [{ text: "Sie sind verschieden, weil der Plan die Farben zeigt.", grund: "Zeigt ein Schaltplan die Farben der Kabel?" }, { text: "Sie sind verschieden, weil die Lage auf dem Tisch zählt.", grund: "Steht die Lage der Bauteile auf dem Tisch im Schaltplan?" }], hint: "Wovon hängt der Schaltplan ab?" },
  { frage: "Warum lässt man im Schaltplan vieles weg?", richtig: "So sieht man das Wichtige besser, nämlich den Weg des Stroms.", falsch: [{ text: "Alles zu zeichnen wäre zu viel Arbeit für die Lehrkraft.", grund: "Geht es dabei um Arbeit, oder darum, was man im Plan erkennen will?" }, { text: "Die weggelassenen Dinge würden den Strom stören.", grund: "Stört die Farbe eines Kabels den Strom?" }], hint: "Was will man im Plan erkennen?" },
];

function idealisieren(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return aufgabe(null, [step("Was steht im Schaltplan und was lässt man weg? Sortiere in die passende Kategorie.", [koerbe(rng, ["steht im Schaltplan", "lässt man weg"], IDEAL_KARTEN, 7, IDEAL_FEHLER)],
      "Was braucht man, um den Stromkreis nachzubauen, und was nicht?", "Im Plan stehen Zeichen, Linien und Beschriftungen. Aussehen, Farbe und Länge lässt man weg.", { keyInstruction: "Was steht im Schaltplan und was lässt man weg? Sortiere in die Körbe." })], "ideal 1");
  }
  if (level === 2) {
    const fp = pick(rng, FOTO_PLAN);
    const unter = sample(rng, fp.unterschiede, pick(rng, [2, 2]));
    const alle = shuffled(rng, [...unter, ...sample(rng, fp.keine, pick(rng, [2, 2]))]);
    const offen = fp.aufbau !== "kabel" && rng() < 0.5;
    const a = fp.aufbau === "kabel" ? reihe([lam("L")]) : reihe([sch("S", !offen), fp.aufbau === "motor" ? mot("M") : lam("L")]);
    return aufgabe(fp.intro, [
      step("Welche Unterschiede zwischen Foto und Plan gibt es? Wähle alle.", [sb({ art: "foto", aufbau: fp.aufbau, offen }, "Das Foto: So sieht der Aufbau wirklich aus."), zeige(a, "Der Schaltplan dazu."), { t: "choice", multiple: true, options: alle, answer: alle.flatMap((x, i) => (unter.includes(x) ? [i] : [])), mistakes: alle.flatMap((x, i) => (!unter.includes(x) && KEINE_FRAGEN[x] ? [{ option: i, message: KEINE_FRAGEN[x]! }] : [])) }],
        "Was zeigt das Foto, was der Plan nicht zeigt? Was bleibt gleich?", "Der Plan lässt Farbe, Länge und Aussehen weg. Er zeigt nur die Verbindungen mit Schaltzeichen."),
    ], `ideal 2 ${fp.aufbau} ${offen} ${alle.map((x) => x.length).join(",")}`);
  }
  const [f1, f2] = sample(rng, IDEAL_FRAGEN, 2) as [Frage, Frage];
  const motor = rng() < 0.5;
  const offen = rng() < 0.5;
  const ger = motor ? mot("M") : lam("L");
  const anderes = motor ? lam("L") : mot("M");
  const planOpt: { a: SchaltAufbau; grund: string }[] = [
    { a: reihe([sch("S", !offen), ger]), grund: "" },
    { a: reihe([ger]), grund: "Welche Bauteile zeigt das Foto, und welche zeigt dieser Plan?" },
    { a: reihe([sch("S", offen), ger]), grund: "Ist der Schalter im Foto so gestellt wie im Plan?" },
    { a: reihe([sch("S", !offen), anderes]), grund: "Stimmen die Bauteile in Foto und Plan überein?" },
  ];
  const mix = shuffled(rng, planOpt);
  const richtigPlan = mix.findIndex((x) => x.grund === "");
  const planStep = step("Welcher Schaltplan gehört zu dem Aufbau auf dem Foto?", [sb({ art: "foto", aufbau: motor ? "motor" : "lampe", offen }, "Das Foto: So sieht der Aufbau wirklich aus."),
    { t: "choice", options: mix.map((_, i) => `Plan ${"ABCD"[i]}`), answer: [richtigPlan], cards: mix.map((x) => zeige(x.a)), mistakes: mix.flatMap((x, i) => (i === richtigPlan ? [] : [{ option: i, message: x.grund, tag: "Plan passt nicht", code: "phy5.ideal-plan" }])) }],
    "Welche Bauteile gehören in den Plan, und wie ist der Schalter gestellt?", "Der Plan zeigt für jedes Bauteil das Schaltzeichen und die Stellung des Schalters, nicht das Aussehen.");
  return aufgabe("Ein Aufbau soll als Schaltplan gezeichnet werden.", [planStep, frageStep(rng, f1), frageStep(rng, f2)], `ideal 3 ${motor} ${offen} ${f1.frage} ${f2.frage}`);
}

// ---------------------------------------------------------------------------
// 2.3 stromkreis-leitfaehigkeit-pruefen

const TESTER_METALL = ["kupfer", "nagel", "alufolie", "klammer", "muenze"];
const TESTER_FLUESSIG = ["salzwasser", "leitungswasser", "zitronensaft", "destwasser", "oel"];
const TESTER_NICHT = ["plastik", "holz", "gummi", "glas", "papier", "zucker", "radierer"];
const ersteGroesse = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const TESTER_FEHLER: { fehler: string; ursache: string; besser: string; falscheBesser: Falsch[]; falscheUrsache: Falsch[] }[] = [
  { fehler: "Die Lampe leuchtet nie, auch nicht bei Kupferdraht.", ursache: "Der Stromkreis ist unterbrochen, zum Beispiel durch ein loses Kabel.", besser: "Alle Verbindungen prüfen und den Versuch wiederholen.", falscheBesser: [{ text: "Einen anderen Stoff nehmen und noch einmal probieren.", grund: "Würde ein anderer Stoff etwas ändern, wenn die Lampe nicht einmal bei Kupfer leuchtet?" }, { text: "Die Lampe weglassen und nur mit der Batterie prüfen.", grund: "Woran siehst du dann, ob Strom durch den Stoff fließt?" }], falscheUrsache: [{ text: "Kupfer leitet den Strom nicht, deshalb bleibt die Lampe dunkel.", grund: "Müsste die Lampe leuchten, wenn Kupfer den Strom leitet?" }, { text: "Die Lampe leuchtet nur bei Stoffen, die den Strom gar nicht leiten.", grund: "Leuchtet die Lampe, wenn der Stoff leitet, oder wenn er nicht leitet?" }] },
  { fehler: "Der Prüfstoff liegt neben den Klemmen, nicht dazwischen. Die Lampe bleibt dunkel.", ursache: "Der Prüfstoff verbindet die Klemmen nicht, der Stromkreis ist offen.", besser: "Den Prüfstoff fest zwischen die beiden Klemmen klemmen.", falscheBesser: [{ text: "Die Klemmen weiter auseinanderziehen, damit mehr Platz ist.", grund: "Was geschieht mit der Lücke zwischen den Klemmen, wenn du sie auseinanderziehst?" }, { text: "Das Licht im Raum ausmachen, damit man besser sieht.", grund: "Hängt es vom Raumlicht ab, ob der Stromkreis geschlossen ist?" }], falscheUrsache: [{ text: "Der Stoff leitet den Strom nicht, deshalb bleibt die Lampe dunkel.", grund: "Kann man etwas über den Stoff sagen, wenn er gar nicht im Stromkreis liegt?" }, { text: "Die Batterie ist zu groß für diesen Versuch.", grund: "Verhindert die Größe einer Batterie, dass eine Lampe leuchtet?" }] },
  { fehler: "Jemand prüft mit nassen Fingern und hält beide Klemmen mit den Händen. Die Lampe glimmt.", ursache: "Der nasse Körper leitet den Strom mit, das Ergebnis stimmt nicht.", besser: "Mit trockenen Händen arbeiten und die Klemmen nicht berühren.", falscheBesser: [{ text: "Noch feuchtere Hände nehmen, dann leuchtet die Lampe deutlicher.", grund: "Was geschieht mit dem Strom durch deinen Körper, wenn die Hände noch feuchter sind? Löst das das Problem?" }, { text: "Zwei Batterien dazunehmen, damit die Lampe heller leuchtet.", grund: "Verhindern mehr Batterien, dass der Körper mitleitet?" }], falscheUrsache: [{ text: "Nasse Finger leiten den Strom nicht, sie stören den Versuch nicht.", grund: "Was geschieht mit dem Strom, wenn nasse Hände die Klemmen berühren?" }, { text: "Die Lampe ist kaputt und leuchtet deshalb nur schwach.", grund: "Glimmt eine kaputte Lampe überhaupt?" }] },
  { fehler: "Eine Gruppe testet Holz und Gummi. Zwischendurch ist ein Kabel aus der Lampenfassung gerutscht. Die Lampe leuchtet nie.", ursache: "Das lose Kabel unterbricht den Stromkreis, über Holz und Gummi weiß man nichts.", besser: "Erst mit Kupferdraht prüfen, ob die Lampe leuchtet.", falscheBesser: [{ text: "Holz und Gummi als Nichtleiter eintragen.", grund: "Was zeigt die Lampe, wenn der Kreis offen ist, egal welcher Stoff dazwischenliegt?" }, { text: "Die Lampe gegen eine größere Lampe tauschen.", grund: "Hilft eine andere Lampe, wenn ein Kabel nicht mehr in der Fassung steckt?" }], falscheUrsache: [{ text: "Holz und Gummi leiten den Strom, die Lampe ist nur zu schwach.", grund: "Kann man aus dem Versuch etwas über Holz und Gummi sagen, wenn die Lampe nie leuchtet? Was zeigt sie bei offenem Kreis?" }, { text: "Die Lampe darf nur bei Gummi leuchten, bei Holz nicht.", grund: "Würde die Lampe bei einem Stoff leuchten, der den Strom nicht leitet?" }] },
  { fehler: "Eine Gruppe prüft acht Stoffe nacheinander. Am Ende weiß niemand mehr, bei welchem Stoff die Lampe geleuchtet hat.", ursache: "Die Ergebnisse wurden nicht aufgeschrieben.", besser: "Jedes Ergebnis sofort in eine Tabelle eintragen.", falscheBesser: [{ text: "Am Ende alle Ergebnisse noch einmal aus dem Kopf aufsagen.", grund: "Wie sicher ist man bei acht Stoffen, dass man alles richtig behalten hat?" }, { text: "Nur die Stoffe festhalten, bei denen die Lampe leuchtet.", grund: "Sagt es auch etwas über einen Stoff, wenn die Lampe dunkel bleibt?" }], falscheUrsache: [{ text: "Die Stoffe haben sich beim Prüfen verändert.", grund: "Haben sich die Stoffe verändert, oder liegt es daran, was nach jedem Test mit dem Ergebnis geschah?" }, { text: "Die Lampe war zu schwach für alle Stoffe.", grund: "Hat die Lampe bei den Stoffen geleuchtet oder nicht? Woran liegt es dann, dass niemand es weiß?" }] },
];
const TESTER_SCHRITTE: string[][] = [
  ["Den Stromkreis mit Batterie, Lampe und Klemmen aufbauen.", "Den Prüfstoff zwischen die Klemmen legen.", "Beobachten, ob die Lampe leuchtet.", "Das Ergebnis in die Tabelle eintragen."],
  ["Batterie, Lampe, Kabel und Klemmen bereitlegen.", "Den Stromkreis aufbauen und mit Kupferdraht testen.", "Nacheinander die Prüfstoffe zwischen die Klemmen legen.", "Alle Ergebnisse in einer Tabelle ordnen."],
];

function leitfaehigkeit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const stoffe = shuffled(rng, [...sample(rng, TESTER_METALL, 2), ...sample(rng, TESTER_NICHT, 3), ...sample(rng, TESTER_FLUESSIG.slice(0, 3), 1)]);
    const karten: KorbKarte[] = stoffe.map((id) => ({ text: ersteGroesse(stoffVon(id)!.name), korb: stoffVon(id)!.leitet ? 0 : 1 }));
    const fehler = Object.fromEntries(karten.map((k, i) => [k.text, `Was zeigt die Lampe bei „${stoffVon(stoffe[i]!)!.name}“?`]));
    return aufgabe("Mit einem Leitfähigkeitstester prüfst du, ob ein Stoff den Strom leitet.", [
      step("Probiere die Stoffe mit dem Tester aus. Welche leiten den Strom? Sortiere in die passende Kategorie.", [sb({ art: "tester", stoffe }, "Lege Stoffe zwischen die Klemmen und beobachte die Lampe."), koerbe(rng, ["leitet den Strom", "leitet den Strom nicht"], karten, karten.length, fehler)],
        "Was zeigt die Lampe, wenn ein Stoff zwischen den Klemmen liegt?", karten.map((k) => `${k.text}: ${k.korb === 0 ? "leitet" : "leitet nicht"}`).join(". ") + ".", { keyInstruction: "Probiere die Stoffe mit dem Tester aus. Welche leiten den Strom? Sortiere in die Körbe." }),
    ], `leitpr 1 ${stoffe.join(",")}`);
  }
  if (level === 2) {
    const leitend = [...sample(rng, TESTER_METALL, pick(rng, [1, 2])), ...sample(rng, TESTER_FLUESSIG.slice(0, 3), pick(rng, [0, 1]))];
    const nicht = [...sample(rng, TESTER_NICHT, pick(rng, [1, 2])), ...sample(rng, TESTER_FLUESSIG.slice(3), pick(rng, [0, 1]))];
    if (leitend.length < 2) leitend.push(...sample(rng, TESTER_METALL.filter((x) => !leitend.includes(x)), 1));
    if (nicht.length < 1) nicht.push(...sample(rng, TESTER_NICHT, 1));
    const alle = shuffled(rng, [...leitend, ...nicht]);
    const tab: Content = {
      t: "table", head: [["Prüfstoff"], ["Lampe"]],
      rows: alle.map((id) => [[ersteGroesse(stoffVon(id)!.name)], [stoffVon(id)!.leitet ? (stoffVon(id)!.schwach ? "leuchtet schwach" : "leuchtet") : "leuchtet nicht"]]),
    };
    const namen = alle.map((id) => ersteGroesse(stoffVon(id)!.name));
    const leitNamen = alle.flatMap((id, i) => (stoffVon(id)!.leitet ? [i] : []));
    const alleMetalle = alle.filter((id) => TESTER_METALL.includes(id)).length >= 2;
    return aufgabe("Eine Gruppe hat Stoffe mit dem Leitfähigkeitstester geprüft. Hier ist die Ergebnistabelle.", [
      step("Welche der Stoffe leiten den Strom? Wähle alle.", [tab, { t: "choice", multiple: true, options: namen, answer: leitNamen, mistakes: alle.flatMap((id, i) => (stoffVon(id)!.leitet ? [] : [{ option: i, message: `Was zeigt die Lampe in der Tabelle bei „${namen[i]}“?` }])) }], "Was sagt die Lampe über den Stromkreis, wenn sie leuchtet, und was, wenn sie dunkel bleibt?", "Leuchtet die Lampe, leitet der Stoff den Strom. Bleibt sie dunkel, leitet er nicht."),
      alleMetalle
        ? step("Was kannst du aus der Tabelle schließen?", [wahl(rng, "Die geprüften Metalle leiten alle den Strom.", [{ text: "Die Metalle leiten nur manchmal den Strom.", grund: "Bleibt die Lampe in der Tabelle bei einem der Metalle dunkel?" }, { text: "Metalle leiten den Strom nicht.", grund: "Was zeigt die Lampe in der Tabelle bei den Metallen?" }])], "Schau, wie die Lampe bei den Metallen leuchtet.", "Bei allen Metallen leuchtet die Lampe, also leiten sie.")
        : step("Was kannst du aus der Tabelle schließen?", [wahl(rng, "Nur bei manchen Stoffen leuchtet die Lampe.", [{ text: "Bei allen geprüften Stoffen leuchtet die Lampe.", grund: "Gibt es in der Tabelle einen Stoff, bei dem die Lampe dunkel bleibt?" }, { text: "Bei keinem der geprüften Stoffe leuchtet die Lampe.", grund: "Gibt es in der Tabelle einen Stoff, bei dem die Lampe leuchtet?" }])], "Zähle, bei wie vielen Stoffen die Lampe leuchtet.", "Es gibt Leiter und Nichtleiter."),
    ], `leitpr 2 ${alle.join(",")}`);
  }
  const fall = pick(rng, TESTER_FEHLER);
  const folge = pick(rng, TESTER_SCHRITTE);
  const o = ordnenGemischt(rng, folge, "zuerst bis zuletzt");
  return aufgabe(`${einName(rng)} und eine Mitschülerin untersuchen Stoffe mit dem Leitfähigkeitstester. Dabei geht etwas schief.`, [
    step("Was ist hier schiefgegangen?", [text(fall.fehler), wahl(rng, fall.ursache, fall.falscheUrsache)], "Prüfe, ob der Stromkreis geschlossen ist und ob der Versuch fair abläuft.", fall.ursache),
    step("Wie macht man den Versuch besser?", [wahl(rng, fall.besser, fall.falscheBesser)], "Was würdest du ändern?", fall.besser),
    step("Bringe die Schritte eines guten Versuchs in die richtige Reihenfolge.", [o], "Erst aufbauen, dann prüfen, zuletzt festhalten.", folge.join(" ")),
  ], `leitpr 3 ${fall.fehler.length} ${folge[0]!.length}`);
}

export const phy5StromBild: BlockDef[] = [
  block("stromkreis-bedeutung", bedeutung),
  block("stromkreis-modell", modell),
  block("stromkreis-schaltplan-zeichnen", schaltplanZeichnen),
  block("stromkreis-idealisieren", idealisieren),
  block("stromkreis-leitfaehigkeit-pruefen", leitfaehigkeit),
];
