// Physik 5, Kapitel 1 „Dauermagnete“ (docs/physik/plan/KATALOG-JG05-06.md, Abschnitte 1.1 bis 1.4). Rein qualitativ.
// Neue Formate: Sortierkörbe (match layout "bins"), Magnete (t: "magnete": drehen, Pole beschriften, Wirkung wählen), Erst vermuten, dann beobachten.
import type { BlockDef, Content, Level, MagnetStab, MagnetszeneSzene, Rng, Step } from "../types";
import { ziehenAn } from "../physik/magnete";
import {
  aufgabe, block, koerbe, magnet, magnetBild, magnetGap, pick, sample, shuffled, step, text, vorhersageSchritte, wahl, werHatRecht, zuordnen,
  type Falsch, type Gen, type KorbKarte, type RechtFall,
} from "./phy5-kit";
import { phy5MagnetFeldBlocks } from "./phy5-magnete-feld";
import { phy5MagnetModellBlocks } from "./phy5-magnete-modell";
import { phy5MagnetKompassBlocks } from "./phy5-magnete-kompass";

const bildszene = (szene: MagnetszeneSzene, caption?: string): Content => ({ t: "magnetszene", szene, ...(caption ? { caption } : {}) });

/** eigener Tipp für den ersten Schritt eines „Wer hat recht?“-Paares */
const mitTipp = (steps: Step[], tipp: string): Step[] => steps.map((s, i) => (i === 0 ? { ...s, hint: tipp } : s));

const zufallsMagnete = (rng: Rng, n: number): MagnetStab[] => Array.from({ length: n }, () => magnet(rng() < 0.5));

// ---------------------------------------------------------------------------
// 1.1 magnet-stoffe: Was zieht ein Magnet an?

const ANGEZOGEN = 0, NICHT = 1;
const STOFFE_1: KorbKarte[] = [
  { text: "Büroklammer", korb: ANGEZOGEN }, { text: "Eisennagel", korb: ANGEZOGEN }, { text: "Stahlschraube", korb: ANGEZOGEN }, { text: "Schere aus Stahl", korb: ANGEZOGEN },
  { text: "Dose aus Weißblech", korb: ANGEZOGEN }, { text: "Stecknadel", korb: ANGEZOGEN },
  { text: "Holzstab", korb: NICHT }, { text: "Radiergummi", korb: NICHT }, { text: "Glasmurmel", korb: NICHT }, { text: "Plastiklineal", korb: NICHT },
  { text: "Blatt Papier", korb: NICHT }, { text: "Wollfaden", korb: NICHT }, { text: "Korken", korb: NICHT }, { text: "Bleistift", korb: NICHT },
];
const STOFFE_2: KorbKarte[] = [
  { text: "Eisenfeilspäne", korb: ANGEZOGEN }, { text: "Stahlwolle", korb: ANGEZOGEN }, { text: "Nickelblech", korb: ANGEZOGEN }, { text: "Kobaltstück", korb: ANGEZOGEN },
  { text: "Eisennagel", korb: ANGEZOGEN }, { text: "Büroklammer", korb: ANGEZOGEN },
  { text: "Aluminiumfolie", korb: NICHT }, { text: "Kupferdraht", korb: NICHT }, { text: "Messingschlüssel", korb: NICHT }, { text: "Alunagel", korb: NICHT },
  { text: "Goldring", korb: NICHT }, { text: "Silberlöffel", korb: NICHT }, { text: "Glasmurmel", korb: NICHT }, { text: "Holzstab", korb: NICHT },
];
const STOFFE_3: KorbKarte[] = [
  { text: "Stahlwolle", korb: ANGEZOGEN }, { text: "Nickelblech", korb: ANGEZOGEN }, { text: "Kobaltstück", korb: ANGEZOGEN }, { text: "Dose aus Weißblech", korb: ANGEZOGEN },
  { text: "Stahlschraube", korb: ANGEZOGEN }, { text: "Büroklammer", korb: ANGEZOGEN },
  { text: "Aluminiumfolie", korb: NICHT }, { text: "Kupferdraht", korb: NICHT }, { text: "Messingschlüssel", korb: NICHT }, { text: "Alunagel", korb: NICHT },
  { text: "Goldring", korb: NICHT }, { text: "Silberlöffel", korb: NICHT },
];
// Rückmeldungen sind Denkfragen; die Lösung steht erst im Lösungsweg
const METALL_FEHLER = "Aus welchem Metall ist der Gegenstand? Zieht ein Magnet wirklich jedes Metall an?";
const KEIN_EISEN = "Aus welchem Stoff ist der Gegenstand? Zieht ein Magnet diesen Stoff an?";
const STAHL_FEHLER = "Woraus wird Stahl hergestellt? Zieht ein Magnet diesen Stoff an?";
const STOFF_FEHLER: Record<string, string> = {
  Aluminiumfolie: METALL_FEHLER, Kupferdraht: METALL_FEHLER, Messingschlüssel: METALL_FEHLER, Alunagel: METALL_FEHLER, Goldring: METALL_FEHLER, Silberlöffel: METALL_FEHLER,
  Nickelblech: "Nickel ist ein Metall, das nicht so oft vorkommt. Gehört es zu den Stoffen, die ein Magnet anzieht?", Kobaltstück: "Kobalt ist ein Metall, das nicht so oft vorkommt. Gehört es zu den Stoffen, die ein Magnet anzieht?",
  Eisennagel: "Aus welchem Stoff ist ein Eisennagel? Zieht ein Magnet diesen Stoff an?", Eisenfeilspäne: "Aus welchem Stoff sind Eisenfeilspäne? Spielt es eine Rolle, dass sie winzig sind?",
  Büroklammer: "Woraus sind Büroklammern gemacht? Steckt darin Eisen?", Stecknadel: "Woraus sind Stecknadeln gemacht? Steckt darin Eisen?",
  Stahlschraube: STAHL_FEHLER, "Schere aus Stahl": STAHL_FEHLER, Stahlwolle: STAHL_FEHLER,
  "Dose aus Weißblech": "Weißblech ist dünnes Blech mit einer Schicht Zinn. Woraus besteht das Blech unter der Schicht?",
  Holzstab: KEIN_EISEN, Radiergummi: KEIN_EISEN, Glasmurmel: KEIN_EISEN, Plastiklineal: KEIN_EISEN, "Blatt Papier": KEIN_EISEN, Wollfaden: KEIN_EISEN, Korken: KEIN_EISEN, Bleistift: KEIN_EISEN,
};
const KOERBE_STOFF = ["wird angezogen", "wird nicht angezogen"];
const NAECHST_METALL = "Ein Magnet zieht nur ganz bestimmte Metalle an. Gehört dieses Metall dazu?";
const NAECHST_KEIN = "Steckt in diesem Gegenstand Eisen, Nickel oder Kobalt?";
const NAECHST_EISEN = "Eisen, Nickel und Kobalt zieht ein Magnet an. Besteht der Gegenstand daraus?";
const STOFF_NAECHSTER: Record<string, string> = Object.fromEntries(Object.keys(STOFF_FEHLER).map((k) => [k, STOFF_FEHLER[k] === METALL_FEHLER ? NAECHST_METALL : STOFF_FEHLER[k] === KEIN_EISEN ? NAECHST_KEIN : NAECHST_EISEN]));

/** Sortierkörbe: zweite Rückmeldung (`next`, „So kommst du weiter“) und eine Kurzzeile für den Lösungsweg je falsch einsortierter Karte */
function zweiteMeldung(node: Extract<Content, { t: "match" }>, naechster: Record<string, string>, kurz: (karte: string, richtigerKorb: number) => string): Extract<Content, { t: "match" }> {
  if (!node.mistakes) return node;
  return { ...node, mistakes: node.mistakes.map((m) => {
    const karte = node.left[m.left]!;
    return { ...m, ...(naechster[karte] ? { next: naechster[karte] } : {}), short: kurz(karte, node.answer[m.left]!) };
  }) };
}

function magnetStoffe(level: Level, rng: Rng): Gen {
  const vorrat = level === 1 ? STOFFE_1 : level === 2 ? [...STOFFE_2, ...sample(rng, STOFFE_1, 4)] : STOFFE_3;
  const n = level === 1 ? 6 : 8;
  const korbNode = zweiteMeldung(koerbe(rng, KOERBE_STOFF, vorrat.filter((c, i, all) => all.findIndex((d) => d.text === c.text) === i), n, STOFF_FEHLER), STOFF_NAECHSTER, (karte, korb) => `${karte} ${korb === ANGEZOGEN ? "wird angezogen." : "wird nicht angezogen."}`);
  // Stufe 1: erst ausprobieren (Magnet über die Gegenstände halten), dann sortieren
  const sort = step(level === 1 ? "Halte den Magneten an die Gegenstände: Tippe sie nacheinander an. Sortiere sie danach in die passende Kategorie." : "Sortiere die Gegenstände danach, ob ein Magnet sie anzieht.",
    [...(level === 1 ? [bildszene({ art: "probe", dinge: korbNode.left })] : []), korbNode],
    level === 1 ? "Schau, was bei deinem Versuch am Magneten hängen blieb. Aus welchem Stoff sind diese Gegenstände?" : "Überlege bei jedem Gegenstand: Aus welchem Stoff besteht er?",
    level === 3 ? "Sieh dir an, aus welchem Metall die Gegenstände sind." : "Angezogen werden Gegenstände aus Eisen und den meisten Stählen, aus Nickel und aus Kobalt. Alles andere wird nicht angezogen, auch andere Metalle wie Aluminium oder Kupfer.", level === 1 ? { keyInstruction: "Halte den Magneten an die Gegenstände: Tippe sie nacheinander an. Sortiere sie danach in die Körbe." } : {});
  if (level < 3) return aufgabe(null, [sort], `stoffe ${level}`);
  const regel = step("Welche Regel passt zu deinem Ergebnis?", [wahl(rng, "Nur Eisen, Nickel und Kobalt werden angezogen.", [
    { text: "Alle Metalle werden vom Magneten angezogen.", grund: "Gab es in deinem Ergebnis ein Metall, das nicht angezogen wurde?" },
    { text: "Alle glänzenden Gegenstände werden angezogen.", grund: "Schau dir die glänzenden Metalle in deinem Ergebnis an. Wurden alle angezogen?" },
    { text: "Alle schweren Gegenstände werden angezogen.", grund: "Schau dir die angezogenen Gegenstände in deinem Ergebnis an. Waren sie alle schwer?" },
  ])], "Schau dir die Metalle an, die nicht angezogen wurden.", "Nur Eisen und die meisten Stähle, Nickel und Kobalt werden angezogen. Andere Metalle wie Aluminium, Kupfer oder Messing nicht.");
  return aufgabe(null, [sort, regel], "stoffe 3");
}

// ---------------------------------------------------------------------------
// 1.1 magnet-wirkung: Wirkt der Magnet durch …? (Erst vermuten, dann beobachten)

interface Platte { name: string; material: string; durch: boolean; grund: string }
const PLATTEN_1: Platte[] = [
  { name: "ein Blatt Papier", material: "papier", durch: true, grund: "Papier hält die Magnetwirkung nicht auf." },
  { name: "eine Glasplatte", material: "glas", durch: true, grund: "Glas hält die Magnetwirkung nicht auf." },
  { name: "ein dünnes Holzbrett", material: "holz", durch: true, grund: "Holz hält die Magnetwirkung nicht auf." },
  { name: "eine Plastikdose", material: "kunststoff", durch: true, grund: "Kunststoff hält die Magnetwirkung nicht auf." },
  { name: "deine Hand", material: "hand", durch: true, grund: "Die Hand hält die Magnetwirkung nicht auf." },
  { name: "ein Stück Pappe", material: "pappe", durch: true, grund: "Pappe hält die Magnetwirkung nicht auf." },
  { name: "ein Stofftuch", material: "stoff", durch: true, grund: "Stoff hält die Magnetwirkung nicht auf." },
  { name: "eine Gummimatte", material: "gummi", durch: true, grund: "Gummi hält die Magnetwirkung nicht auf." },
  { name: "eine Platte aus Styropor", material: "styropor", durch: true, grund: "Styropor hält die Magnetwirkung nicht auf." },
];
const EISENBLECH: Platte = { name: "ein dickes Eisenblech", material: "eisen", durch: false, grund: "Das Eisenblech wird selbst angezogen und schirmt die Wirkung ab." };
const STAHLBLECH: Platte = { name: "ein dickes Stahlblech", material: "stahl", durch: false, grund: "Das Stahlblech wird selbst angezogen und schirmt die Wirkung ab." };
const PLATTEN_2: Platte[] = [
  ...PLATTEN_1,
  { name: "eine Schicht Wasser in einer Glasschale", material: "wasser", durch: true, grund: "Wasser hält die Magnetwirkung nicht auf." },
  { name: "ein Stück Alufolie", material: "alufolie", durch: true, grund: "Aluminium wird nicht angezogen und hält nichts auf." },
];

function magnetWirkung(level: Level, rng: Rng): Gen {
  if (level < 3) {
    // jede zweite Platte ist aus Eisen oder Stahl, damit die Vermutung „geht immer hindurch“ überrascht wird; Stufe 2 hat mehr Stoffe (auch Wasser, Alufolie) und zwei Eisenplatten
    const p = rng() < 0.5 ? (level === 1 ? EISENBLECH : pick(rng, [EISENBLECH, STAHLBLECH])) : pick(rng, level === 1 ? PLATTEN_1 : PLATTEN_2);
    const ding = pick(rng, [{ der: "Die Büroklammer", dem: "der Büroklammer", die: "die Büroklammer", er: "sie", bild: "Büroklammer" }, { der: "Der Eisennagel", dem: "dem Eisennagel", die: "der Eisennagel", er: "er", bild: "Eisennagel" }, { der: "Die Stahlschraube", dem: "der Stahlschraube", die: "die Stahlschraube", er: "sie", bild: "Stahlschraube" }]);
    const steps = vorhersageSchritte({
      frage: `Zwischen dem Magneten und ${ding.dem} liegt ${p.name}. Wird ${ding.die} trotzdem angezogen?`,
      situation: [bildszene({ art: "durch", platte: p.material, ding: ding.bild }, "So ist der Versuch aufgebaut.")],
      vermutungen: [`Ja, ${ding.er} wird angezogen.`, `Nein, ${ding.er} wird nicht angezogen.`],
      richtig: p.durch ? 0 : 1,
      beobachtung: p.durch ? `${ding.der} wird durch ${p.name} hindurch angezogen.` : `${ding.der} bleibt liegen und wird nicht angezogen.`,
      beobachtungBild: [bildszene({ art: "durch", platte: p.material, ding: ding.bild, haengt: p.durch }, p.durch ? "Im Versuch wird der Gegenstand hochgezogen und bleibt hängen." : "Im Versuch bleibt der Gegenstand liegen.")],
      warum: "Warum ist das so?",
      erklaerung: wahl(rng, p.grund, p.durch
        ? [{ text: "Der Magnet zieht auch den Stoff dazwischen an.", grund: "Wird der Stoff dazwischen selbst angezogen? Welcher Gegenstand wird im Versuch hochgezogen?" }, { text: "Magnete wirken nur, wenn sie den Gegenstand berühren.", grund: "Berührt der Magnet den Gegenstand im Versuch? Was liegt dazwischen?" }]
        : [{ text: "Der Magnet ist zu schwach, um durch ein dickes Blech zu wirken.", grund: "Was liegt zwischen dem Magneten und dem Gegenstand? Wird dieser Stoff selbst vom Magneten angezogen?" }, { text: "Alle Metalle halten die Magnetwirkung auf, auch Kupfer oder Alu.", grund: "Zieht ein Magnet jedes Metall an? Welches Metall liegt hier dazwischen?" }]),
      hint: "Denk an Stoffe, die ein Magnet anzieht, und an Stoffe, die er nicht anzieht. Zu welchen gehört der Stoff dazwischen?",
      explanation: p.grund,
    });
    return aufgabe("Versuch: Ein Magnet wird über einen kleinen Gegenstand gehalten. Dazwischen liegt etwas.", steps, `wirkung ${p.name}`);
  }
  // Stufe 3: Messreihe zum Abstand lesen und je-desto schließen (Wirkung durch Papier hindurch, aber wie weit reicht sie?)
  const start = pick(rng, [6, 7, 8, 9, 10]);
  const a2 = pick(rng, [4, 5]);
  const abnahme = [0, pick(rng, [2, 3]), a2, Math.min(start, a2 + pick(rng, [2, 3]))];
  const werte = abnahme.map((a) => Math.max(0, start - a));
  const ding = pick(rng, ["Büroklammern", "Eisennägel", "Stecknadeln"]);
  const tab: Content = { t: "table", head: [["Abstand zum Magneten"], [`angezogene ${ding}`]], rows: werte.map((w, i) => [[`${i + 1} cm`], [String(w)]]) };
  return aufgabe(`Versuch: Ein Magnet wirkt durch Papier hindurch. Er wird in verschiedenen Abständen über ${ding} gehalten. Gezählt wird, wie viele hängen bleiben.`, [
    step("Welche Aussage passt zur Messreihe?", [tab, wahl(rng, "Je größer der Abstand, desto schwächer wirkt der Magnet.", [
      { text: "Je größer der Abstand, desto stärker wirkt der Magnet.", grund: "Vergleiche die Zeilen 1 cm und 3 cm: Bleiben bei mehr Abstand mehr oder weniger hängen?" },
      { text: "Der Abstand spielt keine Rolle.", grund: "Schau in die Tabelle: Sind die Zahlen in allen Zeilen gleich?" },
      { text: "Bei 1 cm wirkt der Magnet gar nicht.", grund: `Wie viele ${ding} bleiben bei 1 cm hängen? Vergleiche mit den anderen Zeilen.` },
    ])], "Vergleiche die Zahlen von oben nach unten.", "Je näher der Magnet, desto mehr bleiben hängen: Die Magnetwirkung nimmt mit dem Abstand ab."),
    step("Worauf musst du bei diesem Versuch achten, damit er fair ist?", [wahl(rng, "Nur den Abstand ändern, alles andere gleich lassen.", [
      { text: "Bei jedem Abstand einen anderen Magneten verwenden.", grund: "Dann weißt du nicht, ob der Abstand oder der Magnet den Unterschied macht." },
      { text: "Bei jedem Abstand andere Gegenstände verwenden.", grund: "Dann weißt du nicht, ob der Abstand oder die Gegenstände den Unterschied machen." },
      { text: "Den Abstand und die Zahl der Gegenstände gleichzeitig ändern.", grund: "Dann weißt du nicht, welche der beiden Änderungen den Unterschied macht." },
    ])], "Was darf sich ändern, wenn du den Abstand untersuchen willst?", "Nur der Abstand wird geändert, alles andere bleibt gleich."),
  ], `abstand ${ding}`);
}

// ---------------------------------------------------------------------------
// 1.1 magnet-sicherheit

const SICHER = 0, GEFAHR = 1;
const SITUATIONEN: KorbKarte[] = [
  { text: "Ein Magnet hält einen Zettel am Kühlschrank.", korb: SICHER }, { text: "Magnetbuchstaben hängen an der Tafel.", korb: SICHER },
  { text: "Mit einem Magneten sammelst du verstreute Büroklammern ein.", korb: SICHER }, { text: "Eine Tasche hat einen Magnetverschluss.", korb: SICHER },
  { text: "Ein Kompass liegt im Rucksack neben dem Pausenbrot.", korb: SICHER }, { text: "Ein Magnet hält ein Bild an der Pinnwand aus Metall.", korb: SICHER },
  { text: "Ein kleines Kind steckt winzige Kugelmagnete in den Mund.", korb: GEFAHR }, { text: "Ein starker Magnet liegt direkt auf einer Bankkarte.", korb: GEFAHR },
  { text: "Zwei sehr starke Magnete schnappen zusammen, dein Finger ist dazwischen.", korb: GEFAHR },
  { text: "Opa trägt einen Herzschrittmacher und hat einen starken Magneten in der Brusttasche.", korb: GEFAHR },
  { text: "Zwei sehr starke Magnete knallen zusammen und splittern.", korb: GEFAHR },
];
// Rückmeldungen als Denkfragen; die Antwort steht erst im Lösungsweg
const SICHER_GRUND: Record<string, string> = {
  "Ein Magnet hält einen Zettel am Kühlschrank.": "Was könnte hier schlimmstenfalls passieren? Ist das wirklich gefährlich?",
  "Magnetbuchstaben hängen an der Tafel.": "Wie stark sind Magnetbuchstaben? Können sie hier jemandem oder etwas schaden?",
  "Mit einem Magneten sammelst du verstreute Büroklammern ein.": "Was könnte hier schlimmstenfalls passieren? Ist das wirklich gefährlich?",
  "Eine Tasche hat einen Magnetverschluss.": "Wie stark ist ein Magnetverschluss? Kann er hier jemanden oder etwas schädigen?",
  "Ein Kompass liegt im Rucksack neben dem Pausenbrot.": "Ist ein Kompass ein starker Magnet? Kann er im Rucksack etwas schädigen?",
  "Ein Magnet hält ein Bild an der Pinnwand aus Metall.": "Wie stark ist der Magnet? Wird hier jemand oder etwas geschädigt?",
  "Ein kleines Kind steckt winzige Kugelmagnete in den Mund.": "Was passiert, wenn ein Kind mehrere Magnete verschluckt? Ziehen sich die Magnete im Bauch an?",
  "Ein starker Magnet liegt direkt auf einer Bankkarte.": "Was ist auf dem Streifen der Bankkarte gespeichert? Was kann ein starker Magnet damit machen?",
  "Zwei sehr starke Magnete schnappen zusammen, dein Finger ist dazwischen.": "Wie fest ziehen sich zwei starke Magnete an? Was passiert mit dem Finger dazwischen?",
  "Opa trägt einen Herzschrittmacher und hat einen starken Magneten in der Brusttasche.": "Wie arbeitet ein Herzschrittmacher? Was kann ein starker Magnet in seiner Nähe bewirken?",
  "Zwei sehr starke Magnete knallen zusammen und splittern.": "Was passiert mit den Stücken, wenn ein Magnet splittert? Wohin könnten sie fliegen?",
  "Zwei kleine Kühlschrankmagnete kleben aneinander. Du ziehst sie auseinander.": "Wie stark sind kleine Kühlschrankmagnete? Kann man sich daran verletzen?",
  "Magnethaken halten Küchenhelfer an einer Metallleiste.": "Wie stark sind solche Haken? Kann das hier jemanden oder etwas schädigen?",
  "Ein kleiner Magnet hält einen Schlüssel an der Metallwand.": "Wie stark ist ein kleiner Magnet? Was könnte hier schlimmstenfalls passieren?",
  "Ein Magnet liegt in der Schublade neben Büroklammern.": "Was passiert mit den Büroklammern? Wird dadurch jemand verletzt oder etwas kaputt?",
  "Du hältst einen Magneten an ein Stück Alufolie.": "Zieht ein Magnet Aluminium an? Was würde schlimmstenfalls passieren?",
  "Eine Lehrerin zeigt einen starken Magneten und hält ihn weit weg von allen Geräten und Karten.": "Wie weit reicht die Wirkung eines Magneten? Was liegt hier in seiner Nähe?",
  "Ein starker Magnet steckt in der Hosentasche neben deiner Bankkarte.": "Was ist auf dem Streifen der Bankkarte gespeichert? Wie nah ist hier der starke Magnet?",
  "Ein Mann mit Herzschrittmacher hält einen starken Magneten dicht an die Brust.": "Wie arbeitet ein Herzschrittmacher? Was kann ein starker Magnet dicht daneben bewirken?",
  "Ein kleines Kind hat zwei Kugelmagnete in der Hand und steckt die Hand in den Mund.": "Was passiert, wenn ein Kind Magnete verschluckt? Ziehen sich zwei Magnete im Bauch an?",
  "Zwei starke Magnete werden mit der Hand zusammengeführt, dein Finger liegt dazwischen.": "Wie fest ziehen sich zwei starke Magnete an? Was passiert mit dem Finger dazwischen?",
  "Ein sehr starker Magnet schnellt auf eine Eisenplatte und bricht in Stücke.": "Was passiert mit den Stücken, wenn ein Magnet zerbricht? Wohin könnten sie fliegen?",
};
// Grenzfälle für Stufe 2 und 3: ohne verräterische Reizwörter, zum Teil mit „starker Magnet“ auf der unbedenklichen Seite
const GRENZ: KorbKarte[] = [
  { text: "Zwei kleine Kühlschrankmagnete kleben aneinander. Du ziehst sie auseinander.", korb: SICHER },
  { text: "Magnethaken halten Küchenhelfer an einer Metallleiste.", korb: SICHER },
  { text: "Ein kleiner Magnet hält einen Schlüssel an der Metallwand.", korb: SICHER },
  { text: "Ein Magnet liegt in der Schublade neben Büroklammern.", korb: SICHER },
  { text: "Du hältst einen Magneten an ein Stück Alufolie.", korb: SICHER },
  { text: "Eine Lehrerin zeigt einen starken Magneten und hält ihn weit weg von allen Geräten und Karten.", korb: SICHER },
  { text: "Ein starker Magnet steckt in der Hosentasche neben deiner Bankkarte.", korb: GEFAHR },
  { text: "Ein Mann mit Herzschrittmacher hält einen starken Magneten dicht an die Brust.", korb: GEFAHR },
  { text: "Ein kleines Kind hat zwei Kugelmagnete in der Hand und steckt die Hand in den Mund.", korb: GEFAHR },
  { text: "Zwei starke Magnete werden mit der Hand zusammengeführt, dein Finger liegt dazwischen.", korb: GEFAHR },
  { text: "Ein sehr starker Magnet schnellt auf eine Eisenplatte und bricht in Stücke.", korb: GEFAHR },
];
/** kw: Stichwort; Sortierkarten mit diesem Stichwort kommen im selben Durchgang nicht vor (sie würden die Frage vorwegnehmen) */
const REGELN: { fall: string; kw: string; richtig: string; falsch: { text: string; grund: string }[] }[] = [
  { fall: "Deine kleine Schwester spielt mit winzigen Kugelmagneten.", kw: "Kugelmagnet", richtig: "Die Magnete wegnehmen und außer Reichweite legen.", falsch: [
    { text: "Sie weiterspielen lassen, Magnete sind nur Spielzeug.", grund: "Was passiert, wenn ein kleines Kind winzige Magnete verschluckt?" },
    { text: "Die Magnete auf dem Boden liegen lassen.", grund: "Wer könnte die Magnete dort finden?" }] },
  { fall: "Du willst einen starken Magneten in deine Hosentasche stecken. Dort ist auch deine Bankkarte.", kw: "Bankkarte", richtig: "Den Magneten getrennt von der Karte aufbewahren.", falsch: [
    { text: "Die Karte mit Alufolie umwickeln, dann passiert nichts.", grund: "Hält Alufolie die Wirkung eines Magneten auf? Denk an das Versuchsergebnis mit den Platten." },
    { text: "Den Magneten zur Sicherheit auf die Karte legen.", grund: "Was ist auf dem Streifen der Karte gespeichert? Was macht ein starker Magnet damit?" }] },
  { fall: "Zwei sehr starke Magnete kleben aneinander. Du willst sie trennen.", kw: "Finger", richtig: "Seitlich auseinanderschieben, ohne die Finger dazwischen.", falsch: [
    { text: "Mit einem kräftigen Ruck auseinanderreißen.", grund: "Was passiert, wenn die Magnete plötzlich loskommen? Wohin schnellen sie?" },
    { text: "Die Finger zwischen die Magnete schieben und aufhebeln.", grund: "Was passiert mit den Fingern, wenn die Magnete zuschnappen?" }] },
  { fall: "Du willst mit einem Kompass die Richtung bestimmen. Neben dir liegt ein starker Magnet.", kw: "Kompass", richtig: "Den Magneten weit weg vom Kompass legen.", falsch: [
    { text: "Den Magneten direkt neben den Kompass legen, die Nadel merkt nichts.", grund: "Ist die Nadel selbst ein Magnet? Was passiert, wenn ihr ein starker Magnet nahe kommt?" },
    { text: "Den Kompass auf den Magneten legen, dann zeigt er genauer.", grund: "Zeigt die Nadel noch nach Norden, wenn ein starker Magnet direkt unter ihr liegt?" }] },
];

function magnetSicherheit(level: Level, rng: Rng): Gen {
  const [fall0, rechtFall] = [level === 2 ? pick(rng, REGELN) : undefined, level === 3 ? pick(rng, SICHERHEIT_RECHT) : undefined];
  const gesperrt = fall0?.kw ?? rechtFall?.kw;
  const vorrat = level === 1 ? SITUATIONEN : GRENZ.filter((c) => !gesperrt || !c.text.includes(gesperrt));
  const sort = step("Sortiere die Situationen: Ist das unbedenklich oder gefährlich?", [koerbe(rng, ["unbedenklich", "gefährlich"], vorrat, level === 1 ? 6 : 7, SICHER_GRUND)],
    "Starke Magnete können Menschen verletzen und Geräte stören.", "Gefährlich sind verschluckte Magnete, eingeklemmte Finger, splitternde Magnete und starke Magnete an Bankkarten oder Herzschrittmachern. Kleine, schwache Magnete mit Abstand zu Menschen und Geräten sind unbedenklich.");
  if (level === 1) return aufgabe(null, [sort], "sicherheit 1");
  if (fall0) {
    const regel = step(`${fall0.fall} Was solltest du tun?`, [wahl(rng, fall0.richtig, fall0.falsch)], "Was könnte schlimmstenfalls passieren?", fall0.richtig);
    return aufgabe(null, [sort, regel], `sicherheit 2 ${fall0.fall}`);
  }
  const fall = rechtFall!;
  return aufgabe(null, [sort, ...mitTipp(werHatRecht(rng, fall), "Frag dich bei jeder Aussage: Was könnte passieren, wenn jemand das so macht?")], `sicherheit 3 ${fall.thema}`);
}

const SICHERHEIT_RECHT: (RechtFall & { kw: string })[] = [
  { thema: "Kleine Magnete", kw: "Kugelmagnet", richtig: "Kleine Magnete sind nichts für kleine Kinder.", falsch: "Kleine Magnete sind ungefährlich, weil sie so klein sind.", grund: "Zwei verschluckte Magnete können im Bauch zusammenschnappen und verletzen.", falscheGruende: [{ text: "Kleine Magnete sind giftig, weil sie aus Metall bestehen und verschluckt werden.", grund: "Ein Stück Metall in der Hosentasche ist ja auch nicht giftig. Was können Magnete, was anderes Metall nicht kann?" }, { text: "Kleine Magnete werden im Mund heiß und verbrennen die Zunge.", grund: "Werden Magnete von selbst warm, wenn sie irgendwo liegen? Denk an einen Magneten am Kühlschrank." }], irrtum: "Lies beide Aussagen noch einmal. Welche passt zu den Regeln aus dem Unterricht?" },
  { thema: "Bankkarte", kw: "Bankkarte", richtig: "Ein starker Magnet kann einer Bankkarte schaden.", falsch: "Einer Bankkarte kann ein Magnet nichts tun.", grund: "Im Streifen sind Daten magnetisch gespeichert, der Magnet stört sie.", falscheGruende: [{ text: "Der Magnet zieht die Karte so stark an, dass sie sich verbiegt.", grund: "Besteht eine Bankkarte aus Eisen? Würde ein Magnet sie dann überhaupt anziehen?" }, { text: "Die Karte ist aus Eisen und wird durch den Magneten selbst magnetisch.", grund: "Aus welchem Stoff ist eine Bankkarte? Wird ein Stück Plastik neben einem Magneten selbst zum Magneten?" }], irrtum: "Lies beide Aussagen noch einmal. Welche passt zu den Regeln aus dem Unterricht?" },
];
// ---------------------------------------------------------------------------
// 1.2 magnet-pole-benennen: Pole beschriften (Format „pole-magnet“)

function magnetPole(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // jeder Magnet: ein Pol bekannt, der andere gesucht
    const n = pick(rng, [2, 3]);
    const m = zufallsMagnete(rng, n);
    const gesucht = m.map((_, i) => 2 * i + (rng() < 0.5 ? 0 : 1));
    return aufgabe(null, [step("Jeder Magnet hat zwei Pole. Beschrifte die fehlenden Pole mit N (Nordpol) oder S (Südpol).", [magnetGap({ modus: "pole", magnete: m, gesucht })],
      "Schau dir den bekannten Pol an. Was weißt du über das andere Ende desselben Magneten?", "Am anderen Ende jedes Magneten liegt immer der andere Pol.")], `pole 1 ${n}`);
  }
  if (level === 2) {
    // ein Magnet beschriftet, die anderen ohne Farben; die Wirkung ist zu sehen
    const n = pick(rng, [2, 3]);
    const m = zufallsMagnete(rng, n);
    const bekannt = pick(rng, Array.from({ length: n }, (_, i) => i));
    const gesucht = Array.from({ length: 2 * n }, (_, k) => k).filter((k) => Math.floor(k / 2) !== bekannt);
    return aufgabe(`Versuch: Nur ${n === 2 ? (bekannt === 0 ? "der linke" : "der rechte") : bekannt === 0 ? "der linke" : bekannt === 1 ? "der mittlere" : "der rechte"} Magnet ist beschriftet. Du siehst, ob sich die Magnete anziehen oder abstoßen.`, [
      step("Beschrifte die Pole der anderen Magnete.", [magnetGap({ modus: "pole", magnete: m, gesucht, wirkungZeigen: true })],
        "Gleichnamige Pole stoßen sich ab, ungleichnamige Pole ziehen sich an.", "Ziehen sich zwei Magnete an, liegen sich ungleichnamige Pole gegenüber. Stoßen sie sich ab, sind es gleichnamige Pole."),
    ], `pole 2 ${n}`);
  }
  // drei Magnete, nur ein Pol bekannt
  const m = zufallsMagnete(rng, 3);
  const bekannt = pick(rng, [0, 1, 4, 5]);
  const gesucht = [0, 1, 2, 3, 4, 5].filter((k) => k !== bekannt);
  return aufgabe("Versuch: Drei Magnete liegen in einer Reihe. Nur ein Pol ist beschriftet. Du siehst, welche Magnete sich anziehen und welche sich abstoßen.", [
    step("Beschrifte alle anderen Pole.", [magnetGap({ modus: "pole", magnete: m, gesucht, wirkungZeigen: true })],
      "Fang beim beschrifteten Pol an. Am anderen Ende desselben Magneten liegt der andere Pol. Dann hilft dir die Wirkung zum Nachbarn.", "Von Magnet zu Magnet: anderes Ende, anderer Pol; anziehen heißt ungleichnamig, abstoßen heißt gleichnamig."),
  ], "pole 3");
}

// ---------------------------------------------------------------------------
// 1.2 magnet-anziehen-abstossen

const NIX = "Zwischen zwei Magnetpolen wirkt immer etwas: Sie ziehen sich an oder sie stoßen sich ab.";
const REGEL_FRAGEN: { frage: string; richtig: string; falsch: { text: string; grund: string }[] }[] = [
  { frage: "Zwei Magnete ziehen sich an. Du drehst einen der beiden um. Was passiert jetzt?", richtig: "Sie stoßen sich ab.", falsch: [{ text: "Sie ziehen sich weiter an.", grund: "Was passiert mit den Polen, wenn du einen Magneten umdrehst? Welche Pole liegen sich jetzt gegenüber?" }, { text: "Es passiert nichts.", grund: NIX }] },
  { frage: "Zwei Magnete stoßen sich ab. Du drehst einen der beiden um. Was passiert jetzt?", richtig: "Sie ziehen sich an.", falsch: [{ text: "Sie stoßen sich weiter ab.", grund: "Was passiert mit den Polen, wenn du einen Magneten umdrehst? Welche Pole liegen sich jetzt gegenüber?" }, { text: "Es passiert nichts.", grund: NIX }] },
  { frage: "Zwei Magnete ziehen sich an. Du drehst beide gleichzeitig um. Was passiert jetzt?", richtig: "Sie ziehen sich weiter an.", falsch: [{ text: "Sie stoßen sich ab.", grund: "Beide Magnete werden umgedreht. Welche Pole liegen sich danach gegenüber?" }, { text: "Es passiert nichts.", grund: NIX }] },
  { frage: "Ein Pol eines Magneten wird vom Nordpol eines zweiten Magneten abgestoßen. Welcher Pol ist das?", richtig: "ein Nordpol", falsch: [{ text: "ein Südpol", grund: "Wie verhalten sich ein Nordpol und ein Südpol zueinander: Ziehen sie sich an oder stoßen sie sich ab?" }, { text: "Das lässt sich nicht sagen.", grund: "Was passiert zwischen zwei Magnetpolen immer? Welche Pole stoßen sich ab?" }] },
  { frage: "Ein Pol eines Magneten wird vom Südpol eines zweiten Magneten angezogen. Welcher Pol ist das?", richtig: "ein Nordpol", falsch: [{ text: "ein Südpol", grund: "Wie verhalten sich zwei Südpole: Ziehen sie sich an oder stoßen sie sich ab?" }, { text: "Das lässt sich nicht sagen.", grund: "Was passiert zwischen zwei Magnetpolen immer? Welche Pole ziehen sich an?" }] },
];

function magnetAnziehen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const n = pick(rng, [2, 3]);
    const m = zufallsMagnete(rng, n);
    const f = pick(rng, REGEL_FRAGEN);
    return aufgabe(null, [
      step("Was passiert zwischen den Magneten?", [magnetGap({ modus: "wirkung", magnete: m })], "Schau auf die Pole, die sich gegenüberliegen.", "Gleichnamige Pole stoßen sich ab, ungleichnamige Pole ziehen sich an."),
      step(f.frage, [wahl(rng, f.richtig, f.falsch)], "Denk an die Regel für Pole.", f.richtig),
    ], `wirkung 1 ${n}`);
  }
  const ziel = rng() < 0.5 ? "anziehen" : "abstossen";
  let m: MagnetStab[];
  do { m = zufallsMagnete(rng, 3); m[pick(rng, [0, 1, 2])]!.fest = true; } while (m.slice(1).every((_, i) => ziehenAn(m, i) === (ziel === "anziehen")));
  const auftrag = ziel === "anziehen" ? "Drehe Magnete so um, dass sich alle Nachbarn anziehen." : "Drehe Magnete so um, dass sich alle Nachbarn abstoßen.";
  const dreh = step(auftrag, [magnetGap({ modus: "drehen", magnete: m, ziel })], ziel === "anziehen" ? "Nebeneinander sollen immer ein Nordpol und ein Südpol liegen." : "Nebeneinander sollen immer zwei gleiche Pole liegen.", ziel === "anziehen" ? "Jetzt liegen sich überall ungleichnamige Pole gegenüber." : "Jetzt liegen sich überall gleichnamige Pole gegenüber.");
  if (level === 2) return aufgabe(null, [dreh], `drehen ${ziel}`);
  // Stufe 3, Schritt 2: eigener Fall mit Bild (alle Nachbarn ziehen sich an oder stoßen sich ab), ein beliebiger Magnet wird umgedreht
  const anz = rng() < 0.5;
  const reihe = Array.from({ length: 3 }, (_, i) => magnet(anz ? true : i % 2 === 0));
  const wer = pick(rng, [0, 1, 2]);
  const namen = ["linke", "mittlere", "rechte"];
  const beide = wer === 1;
  const neu = step(`Bei diesen drei Magneten wird der ${namen[wer]} Magnet umgedreht. Was passiert dann?`, [
    magnetBild(reihe, { caption: anz ? "Vorher: Alle Nachbarn ziehen sich an." : "Vorher: Alle Nachbarn stoßen sich ab." }),
    wahl(rng, anz ? (beide ? "Er stößt beide Nachbarn ab." : "Er stößt seinen Nachbarn ab.") : (beide ? "Er zieht beide Nachbarn an." : "Er zieht seinen Nachbarn an."), [
      { text: anz ? (beide ? "Er zieht beide Nachbarn weiter an." : "Er zieht seinen Nachbarn weiter an.") : (beide ? "Er stößt beide Nachbarn weiter ab." : "Er stößt seinen Nachbarn weiter ab."), grund: "Was passiert mit den Polen eines Magneten, wenn du ihn umdrehst? Welche Pole liegen sich dann gegenüber?" },
      { text: beide ? "Er zieht einen Nachbarn an und stößt den anderen ab." : "Es passiert nichts, weil er am Rand liegt.", grund: beide ? "Beim Umdrehen tauschen beide Enden ihren Pol. Gilt das nur für ein Ende?" : "Hat der Magnet am Rand einen Nachbarn? Welche Pole liegen sich dort gegenüber?" },
    ])], "Beim Umdrehen tauschen beide Pole des Magneten ihren Platz.", beide ? "Beide Enden des mittleren Magneten tauschen ihren Pol, also kehrt sich die Wirkung auf beiden Seiten um." : "Die Enden des umgedrehten Magneten tauschen ihren Pol, also kehrt sich die Wirkung zu seinem Nachbarn um.");
  return aufgabe(null, [dreh, neu], `drehen 3 ${ziel} ${wer}`);
}

// ---------------------------------------------------------------------------
// 1.2 magnet-pole-nicht-trennbar: zerbrochener Magnet

const BRUCH_KONTEXT = [
  "Ein Stabmagnet fällt auf den Boden und zerbricht.",
  "Ein langer Magnet aus der Sammlung bricht beim Experimentieren in Stücke.",
  "Ein Kühlschrankmagnet zerbricht in Stücke.",
  "Ein Magnetstab wird mit einer Zange in Stücke gebrochen.",
  "Beim Basteln bricht ein Magnetstreifen auseinander.",
];

function magnetBruch(level: Level, rng: Rng): Gen {
  const nl = rng() < 0.5;
  const teile = level === 1 ? pick(rng, [2, 3]) : level === 2 ? pick(rng, [3, 4]) : pick(rng, [3, 4]);
  const m = Array.from({ length: teile }, () => magnet(nl));
  const ganz = magnetBild([magnet(nl)], { caption: "vorher: der ganze Magnet" });
  const kontext = pick(rng, BRUCH_KONTEXT);
  const innen = Array.from({ length: 2 * teile }, (_, k) => k).filter((k) => k !== 0 && k !== 2 * teile - 1);
  // Stufe 3: genau ein Pol an einem Ende ist vorgegeben (einmal ziehen, nicht je Pol)
  const frei = rng() < 0.5 ? 0 : 2 * teile - 1;
  const gesucht = level === 3 ? Array.from({ length: 2 * teile }, (_, k) => k).filter((k) => k !== frei) : innen;
  const pole = step(level === 3 ? "Nur ein Pol ist noch zu erkennen. Beschrifte alle anderen Pole der Bruchstücke." : "Die Stücke liegen noch so wie vorher. Beschrifte die Pole an den Bruchkanten.",
    [...(level === 3 ? [] : [ganz]), magnetGap({ modus: "pole", magnete: m, gesucht, form: "bruch" })],
    level === 1 ? "Schau dir die Pole am Rand an. Welcher Pol gehört an die Bruchkante daneben?" : "Jedes Bruchstück ist wieder ein vollständiger Magnet.",
    level === 1 ? "An jeder Bruchkante liegen sich ein Nordpol und ein Südpol gegenüber." : "Jedes Stück hat einen Nordpol und einen Südpol. An jeder Bruchkante liegen sich ein Nordpol und ein Südpol gegenüber.");
  const frage = level === 1
    ? (rng() < 0.5
      ? step("Du zerbrichst eines der Bruchstücke noch einmal. Was entsteht?", [wahl(rng, "zwei kleinere Magnete mit je einem Nord- und Südpol", [{ text: "ein Stück nur mit Nordpol und ein Stück nur mit Südpol", grund: "Wie viele Pole hatte jedes der ersten Bruchstücke, das du beschriftet hast?" }, { text: "ein Magnet und ein Stück ohne Magnetwirkung", grund: "Schau noch einmal auf deine ersten Bruchstücke: Was hatte jedes von ihnen an den Bruchkanten?" }])], "Wie war es beim ersten Zerbrechen?", "Auch das kleinere Stück ist ein ganzer Magnet. Deshalb entstehen wieder zwei Magnete.")
      : step("Ziehen die Bruchstücke noch Büroklammern an?", [wahl(rng, "Ja, jedes Stück ist wieder ein Magnet.", [{ text: "Nein, ein zerbrochener Magnet wirkt nicht mehr.", grund: "Was haben die Bruchstücke an den Bruchkanten bekommen, als du sie eben beschriftet hast? Was sagen diese Pole über das einzelne Stück?" }, { text: "Nur das Stück mit dem Nordpol.", grund: "Schau auf deine Beschriftung: Welche Pole hat jedes einzelne Bruchstück?" }])], "Ist ein Bruchstück ein ganzer Magnet?", "Jedes Bruchstück ist wieder ein Magnet und zieht Büroklammern an."))
    : level === 2
      ? pick(rng, [true, false]) ? step("Du legst die Bruchstücke wieder genau so zusammen, wie sie vorher lagen. Was passiert an den Bruchkanten?", [wahl(rng, "Die Stücke ziehen sich an.", [{ text: "Die Stücke stoßen sich ab.", grund: "Welche Pole liegen sich an den Bruchkanten gegenüber? Ziehen sich gleichnamige oder ungleichnamige Pole an?" }, { text: "Es passiert nichts.", grund: "Hast du an den Bruchkanten Pole eingetragen? Wirken Pole aufeinander, die sich gegenüberliegen?" }])], "Welche Pole liegen sich an den Bruchkanten gegenüber?", "An jeder Bruchkante liegen sich ein Nordpol und ein Südpol gegenüber. Ungleichnamige Pole ziehen sich an.")
      : step("Du drehst ein Bruchstück um und hältst es wieder an das nächste Stück. Was passiert?", [wahl(rng, "Sie stoßen sich ab.", [{ text: "Sie ziehen sich weiter an.", grund: "Was passiert mit den Polen eines Stücks, wenn du es umdrehst? Welche Pole liegen sich jetzt gegenüber?" }, { text: "Es passiert nichts.", grund: "Zwischen zwei Magnetpolen wirkt immer etwas. Welche Pole liegen sich jetzt gegenüber?" }])], "Welche Pole liegen sich an der Bruchkante gegenüber, wenn du ein Stück umdrehst?", "Beim Umdrehen vertauschen die Pole ihren Platz: Dann liegen sich gleichnamige Pole gegenüber, und die Stücke stoßen sich ab.")
      : null;
  const steps = [pole, ...(frage ? [frage] : []), ...(level === 3 ? werHatRecht(rng, {
    thema: "Einzelner Nordpol",
    richtig: "Man kann keinen einzelnen Nordpol herstellen, auch nicht durch Zerbrechen.",
    falsch: "Wenn ich den Magneten genau in der Mitte durchbreche, habe ich einen Nordpol und einen Südpol einzeln.",
    grund: "Jedes Bruchstück ist wieder ein Magnet mit Nord- und Südpol.",
    falscheGruende: [{ text: "In der Mitte eines Magneten gibt es keine Pole.", grund: "Hast du in der Aufgabe oben an den Bruchkanten Pole eingetragen? Gab es Kanten ohne Pol?" }, { text: "Beim Brechen bleiben alle Nordpole in der einen und alle Südpole in der anderen Hälfte.", grund: "Hatte jedes Bruchstück aus der Aufgabe oben nur Nordpole oder nur Südpole?" }],
    irrtum: "Du hast gerade Bruchstücke beschriftet: Welche Pole hatte jedes Stück?",
  }).map((st, i) => (i === 0 ? { ...st, hint: "Denk an die Bruchstücke aus der Aufgabe oben: Wie viele Pole hat jedes Stück?" } : st)) : [])];
  return aufgabe(kontext, steps, `bruch ${level} ${teile}`);
}

// ---------------------------------------------------------------------------
// 1.3 magnet-elementar: Elementarmagnete ordnen (Format „pole-magnet“, form "elementar")

function magnetElementar(level: Level, rng: Rng): Gen {
  const n = level === 1 ? pick(rng, [6, 8]) : pick(rng, [8, 10, 12]);
  if (level === 1) {
    // drei Nägel (A, B, C): einer geordnet, zwei durcheinander, die Reihenfolge ist zufällig
    const geordnet = Array.from({ length: n }, () => magnet(true));
    // Das Bild zeigt von den zwei Zeilen je die ersten Spalten sicher: Dort sind in jedem durcheinanderliegenden Nagel beide Richtungen zu sehen,
    // und jede Richtung kommt im ganzen Nagel mindestens zu einem Drittel vor. So ist die Aufgabe immer am sichtbaren Teil zu entscheiden.
    const sicht = [0, 1, n / 2, n / 2 + 1];
    const durcheinander = (): MagnetStab[] => {
      for (;;) {
        const x = Array.from({ length: n }, () => magnet(rng() < 0.5));
        const rechts = x.filter((y) => y.nordLinks).length;
        if (rechts >= Math.ceil(n / 3) && n - rechts >= Math.ceil(n / 3) && sicht.some((i) => x[i]!.nordLinks) && sicht.some((i) => !x[i]!.nordLinks)) return x;
      }
    };
    const unterschiedlich = (a: MagnetStab[], b: MagnetStab[]) => a.some((y, i) => y.nordLinks !== b[i]!.nordLinks);
    let zweiter = durcheinander(), dritter = durcheinander();
    while (!unterschiedlich(zweiter, dritter)) dritter = durcheinander();
    const ordnung = shuffled(rng, [0, 1, 2]);
    const nagel = [geordnet, zweiter, dritter];
    const cards: Content[] = ordnung.map((k) => magnetBild(nagel[k]!, { form: "elementar" }));
    const richtig = ordnung.indexOf(0);
    const optionen = ["Nagel A", "Nagel B", "Nagel C"];
    // zwei verschiedene Denkfragen, damit ein zweiter Fehlversuch bei einem anderen Nagel nicht denselben Satz bringt
    const fragen = ["Schau auf die Elementarmagnete in diesem Nagel: Zeigen alle in dieselbe Richtung?", "Wirken die Elementarmagnete in diesem Nagel zusammen oder arbeiten sie gegeneinander?"];
    const falsche = optionen.map((_, option) => option).filter((option) => option !== richtig);
    const mistakes = falsche.map((option, k) => ({ option, message: fragen[k]!, next: fragen[1 - k]! }));
    return aufgabe("Im Modell besteht ein Eisennagel aus vielen winzigen Elementarmagneten. Einer der drei Nägel ist magnetisiert.", [
      step("Welcher Nagel ist magnetisch?", [{ t: "choice", options: optionen, answer: [richtig], cards, mistakes }],
        "Vergleiche die Richtungen der Elementarmagnete in den Nägeln. Wann können sie zusammen stark wirken?", "Im magnetischen Nagel sind die Elementarmagnete geordnet. In den unmagnetischen Nägeln liegen sie durcheinander."),
    ], `elementar 1 ${n}`);
  }
  const m = Array.from({ length: n }, () => magnet(rng() < 0.5));
  if (m.every((x) => x.nordLinks === m[0]!.nordLinks)) m[0] = magnet(!m[0]!.nordLinks);
  const fall = pick(rng, [
    { was: "Der magnetisierte Nagel wird in einer Flamme stark erhitzt.", passiert: 1, grund: "Durch die Hitze geraten die Elementarmagnete durcheinander." },
    { was: "Der magnetisierte Nagel fällt viele Male hart auf den Boden.", passiert: 1, grund: "Durch die Erschütterungen geraten die Elementarmagnete durcheinander." },
    { was: "Der magnetisierte Nagel liegt eine Woche ruhig in der Schublade.", passiert: 0, grund: "Ohne Hitze und Erschütterung bleiben die Elementarmagnete geordnet." },
    { was: "Der magnetisierte Nagel wird mit einem Hammer oft kräftig geschlagen.", passiert: 1, grund: "Durch die Schläge geraten die Elementarmagnete durcheinander." },
    { was: "Der magnetisierte Nagel wird im Feuer glühend heiß gemacht.", passiert: 1, grund: "Durch die Hitze geraten die Elementarmagnete durcheinander." },
    { was: "Der magnetisierte Nagel wird in einer Dose lange und kräftig geschüttelt.", passiert: 1, grund: "Durch das Schütteln geraten die Elementarmagnete durcheinander." },
    { was: "Der magnetisierte Nagel liegt einen Monat lang auf dem Tisch.", passiert: 0, grund: "Ohne Hitze und Erschütterung bleiben die Elementarmagnete geordnet." },
    { was: "Der magnetisierte Nagel liegt einen Tag lang im Kühlschrank.", passiert: 0, grund: "Kälte lässt die Elementarmagnete geordnet." },
    { was: "Der magnetisierte Nagel wird vorsichtig in Papier gewickelt und aufbewahrt.", passiert: 0, grund: "Ohne Hitze und Erschütterung bleiben die Elementarmagnete geordnet." },
    { was: "Der magnetisierte Nagel wird in Wasser getaucht und wieder abgetrocknet.", passiert: 0, grund: "Wasser lässt die Elementarmagnete geordnet." },
    { was: "Der magnetisierte Nagel wird mit einer Zange kräftig gegen einen Stein geschlagen.", passiert: 1, grund: "Durch die Schläge geraten die Elementarmagnete durcheinander." },
    { was: "Der magnetisierte Nagel wird in der Glut eines Lagerfeuers sehr heiß.", passiert: 1, grund: "Durch die Hitze geraten die Elementarmagnete durcheinander." },
    { was: "Der magnetisierte Nagel liegt zwei Wochen ruhig im Werkzeugkasten.", passiert: 0, grund: "Ohne Hitze und Erschütterung bleiben die Elementarmagnete geordnet." },
    { was: "Der magnetisierte Nagel steckt ein halbes Jahr lang ruhig in einer Schachtel im Regal.", passiert: 0, grund: "Ohne Hitze und Erschütterung bleiben die Elementarmagnete geordnet." },
  ]);
  if (level === 2) {
    const ordne = step("Magnetisiere den Nagel: Drehe Elementarmagnete um, bis alle in dieselbe Richtung zeigen.", [magnetGap({ modus: "drehen", magnete: m, ziel: "gleich", form: "elementar" })],
      "Tippe einen Elementarmagneten an, um ihn umzudrehen. Welche Richtung haben die meisten schon?", "Jetzt zeigen alle Nordpole in dieselbe Richtung. Der Nagel ist ein Magnet.");
    return aufgabe("Im Modell besteht ein Eisennagel aus vielen winzigen Elementarmagneten. Noch liegen sie durcheinander.", [ordne], `elementar 2 ${n}`);
  }
  // Stufe 3: nicht noch einmal ordnen, sondern vorhersagen und deuten (der magnetisierte Nagel wird gezeigt)
  const steps = vorhersageSchritte({
    frage: `${fall.was} Ist er danach noch magnetisch?`,
    situation: [magnetBild(Array.from({ length: n }, () => magnet(true)), { form: "elementar", caption: "Der magnetisierte Nagel im Modell, vor dem Versuch." })],
    vermutungen: ["Ja, er bleibt magnetisch.", "Nein, er ist nicht mehr magnetisch."],
    richtig: fall.passiert,
    beobachtung: fall.passiert === 1 ? "Der Nagel zieht kaum noch Büroklammern an." : "Der Nagel zieht weiter Büroklammern an.",
    warum: "Wie erklärst du das mit den Elementarmagneten?",
    erklaerung: wahl(rng, fall.grund, fall.passiert === 1
      ? [{ text: "Die Elementarmagnete werden dabei viel kleiner.", grund: "Wird ein Elementarmagnet dabei wirklich kleiner? Wovon hängt es ab, ob die Elementarmagnete zusammen wirken?" }, { text: "Der Nagel wird dabei zu einem anderen Stoff.", grund: "Aus welchem Stoff besteht der Nagel noch? Wovon hängt es im Modell ab, ob er magnetisch ist?" }]
      : [{ text: "Die Elementarmagnete werden mit der Zeit immer mehr und stärker.", grund: "Ändert sich die Zahl der Elementarmagnete? Was bringt sie durcheinander?" }, { text: "Der Magnetismus nutzt sich mit der Zeit von selbst ab.", grund: "Was müsste passieren, damit die Elementarmagnete durcheinandergeraten? Ist das hier der Fall?" }]),
    hint: "Magnetisch heißt im Modell: Die Elementarmagnete sind geordnet.",
    explanation: fall.grund,
  });
  return aufgabe("Im Modell besteht ein Eisennagel aus vielen winzigen Elementarmagneten.", steps, `elementar 3 ${fall.was}`);
}

// ---------------------------------------------------------------------------
// 1.3 magnet-modell-deutung

type G = { text: string; grund: string };
const DEUTUNGEN: { phaenomen: string; richtig: string; falsch: G[] }[] = [
  { phaenomen: "Eine Schere wird mehrmals in dieselbe Richtung mit einem Magneten bestrichen. Danach zieht sie Büroklammern an.", richtig: "Die Elementarmagnete in der Schere haben sich gleich ausgerichtet.", falsch: [
    { text: "Der Magnet hat beim Streichen neue Elementarmagnete auf der Schere abgelegt.", grund: "Wird beim Streichen etwas übertragen? Was geschieht mit den Elementarmagneten, die schon in der Schere sind?" },
    { text: "Durch das Streichen sind die Elementarmagnete in der Schere zu Nickel geworden.", grund: "Aus welchem Stoff ist die Schere? Ändert sich dieser Stoff durch das Streichen?" }] },
  { phaenomen: "Ein Magnet zerbricht. Beide Stücke sind wieder Magnete.", richtig: "Auch in jedem Stück sind die Elementarmagnete geordnet.", falsch: [
    { text: "Beim Brechen entstehen neue Elementarmagnete nur an der Bruchkante.", grund: "Entstehen beim Brechen neue Elementarmagnete? Wie sind die vorhandenen in beiden Stücken angeordnet?" },
    { text: "Beim Brechen wandern die Elementarmagnete aus der Mitte an die beiden Enden.", grund: "Können Elementarmagnete wandern? Woraus ist jedes Stück schon vorher aufgebaut?" }] },
  { phaenomen: "Ein Magnet wird stark erhitzt und zieht danach nichts mehr an.", richtig: "Die Elementarmagnete sind durcheinandergeraten.", falsch: [
    { text: "Die winzigen Elementarmagnete sind geschmolzen.", grund: "Können Elementarmagnete schmelzen? Was macht die Hitze mit ihrer Ordnung?" },
    { text: "Die Hitze hat alle Elementarmagnete in dieselbe Richtung gedreht.", grund: "Was bedeutet es für die Magnetwirkung, wenn alle Elementarmagnete gleich liegen? Passt das zur Beobachtung?" }] },
  { phaenomen: "Ein Eisennagel zieht keine Büroklammer an, obwohl er aus Eisen ist.", richtig: "Seine Elementarmagnete liegen ungeordnet, ihre Wirkungen heben sich auf.", falsch: [
    { text: "Ein Nagel aus Eisen besitzt gar keine Elementarmagnete im Inneren.", grund: "Woraus besteht Eisen im Modell? Wie könnten die Elementarmagnete im Nagel liegen?" },
    { text: "Die Elementarmagnete im Eisen lassen sich grundsätzlich nicht ausrichten.", grund: "Lässt sich Eisen magnetisieren? Was muss dafür mit den Elementarmagneten geschehen?" }] },
  { phaenomen: "Ein Stahlstab lässt sich magnetisieren, ein Holzstab nicht.", richtig: "Nur im Stahl gibt es Elementarmagnete, die sich ausrichten lassen.", falsch: [
    { text: "Streicht man den Holzstab lange genug, richten sich seine Elementarmagnete aus.", grund: "Wird Holz durch langes Streichen magnetisch? Gibt es in Holz Elementarmagnete?" },
    { text: "Holz hat so viele Elementarmagnete, dass sie sich nicht ordnen lassen.", grund: "Was ist im Modell die Voraussetzung dafür, dass sich ein Stoff magnetisieren lässt?" }] },
  { phaenomen: "Ein magnetisierter Nagel fällt oft hart auf den Boden und zieht danach kaum noch etwas an.", richtig: "Die Erschütterungen haben die Elementarmagnete durcheinandergebracht.", falsch: [
    { text: "Beim harten Aufprall haben sich alle Elementarmagnete nach unten gedreht.", grund: "Wie wirken Elementarmagnete, die alle gleich liegen? Was bewirken Erschütterungen im Nagel?" },
    { text: "Der Boden hat beim Aufprall die Elementarmagnete aus dem Nagel gesaugt.", grund: "Kann ein Boden Elementarmagnete aufsaugen? Was bewirken Erschütterungen im Nagel?" }] },
  { phaenomen: "Ein Nagel hängt an einem Magneten und zieht selbst eine Büroklammer an.", richtig: "Der Magnet richtet die Elementarmagnete im Nagel aus, solange er nah ist.", falsch: [
    { text: "Der Magnet schickt Elementarmagnete durch den Nagel zur Büroklammer.", grund: "Fließt etwas durch den Nagel? Was macht der Magnet mit den Elementarmagneten im Nagel?" },
    { text: "Die Elementarmagnete der Büroklammer wandern in den Nagel.", grund: "Wandern Elementarmagnete von einem Gegenstand zum anderen? Was macht der Magnet mit den Elementarmagneten im Nagel?" }] },
  { phaenomen: "Ein Nagel wird ein weiteres Mal in derselben Richtung gestrichen und zieht danach noch etwas stärker an.", richtig: "Noch mehr Elementarmagnete haben sich ausgerichtet.", falsch: [
    { text: "Der Nagel hat beim Streichen zusätzliche Elementarmagnete vom Magneten bekommen.", grund: "Gibt der Magnet beim Streichen Elementarmagnete ab? Was ändert sich bei den Elementarmagneten im Nagel?" },
    { text: "Die Elementarmagnete haben beim Streichen einen dritten Pol bekommen.", grund: "Wie viele Pole hat ein Elementarmagnet? Was ändert sich beim erneuten Streichen?" }] },
];
const GRENZEN_GRUND: Record<string, string> = {
  "Das Modell erklärt, warum nur Eisen, Nickel und Kobalt Elementarmagnete haben.": "Warum nur diese Stoffe magnetisierbar sind, kann das Modell nicht erklären.",
  "Unter dem Mikroskop sieht man im Eisen winzige Stabmagnete mit Nord- und Südpol.": "Elementarmagnete sind nur eine Vorstellung. Man sieht sie auch mit einem Mikroskop nicht als kleine Stabmagnete.",
};
const GRENZEN: { aussage: string; richtig: boolean }[] = [
  { aussage: "Elementarmagnete sind ein Modell, eine Vorstellung, die hilft, Beobachtungen zu erklären.", richtig: true },
  { aussage: "Das Modell erklärt, warum ein zerbrochener Magnet wieder zwei Pole hat.", richtig: true },
  { aussage: "Das Modell erklärt, warum nur Eisen, Nickel und Kobalt Elementarmagnete haben.", richtig: false },
  { aussage: "Unter dem Mikroskop sieht man im Eisen winzige Stabmagnete mit Nord- und Südpol.", richtig: false },
];

function magnetModell(level: Level, rng: Rng): Gen {
  const d = pick(rng, DEUTUNGEN);
  if (level === 1) {
    const [x, y] = sample(rng, DEUTUNGEN, 2) as [typeof d, typeof d];
    const modellBild: Content[] = [
      magnetBild(Array.from({ length: 6 }, () => magnet(true)), { form: "elementar", caption: "Modell: ein Nagel mit geordneten Elementarmagneten" }),
      magnetBild(Array.from({ length: 6 }, (_, i) => magnet(i % 3 !== 0)), { form: "elementar", caption: "Modell: ein Nagel mit durcheinanderliegenden Elementarmagneten" }),
    ];
    const frage = (z: typeof d, bild: Content[] = []) => step("Wie erklärt das Modell der Elementarmagnete diese Beobachtung?", [...bild, text(z.phaenomen), wahl(rng, z.richtig, z.falsch)], "Wie liegen die Elementarmagnete in einem Magneten, wie in einem unmagnetischen Stück Eisen?", `${z.phaenomen} ${z.richtig}`);
    return aufgabe(null, [frage(x, modellBild), frage(y)], `modell 1 ${x.phaenomen}`);
  }
  if (level === 2) {
    const zustand = pick(rng, [
      { satz: ["Beim Streichen mit dem Magneten werden die Elementarmagnete ", " ausgerichtet. Der Nagel wird ", "."], luecken: [
        ["gleich", { text: "zufällig", grund: "Kommt beim Streichen Ordnung hinein oder Unordnung? Was bedeutet „zufällig“?" }, { text: "nie", grund: "Beim Streichen geschieht etwas mit den Elementarmagneten. Wie liegen sie danach?" }],
        ["magnetisch", { text: "unmagnetisch", grund: "Wie liegen die Elementarmagnete nach dem Streichen? Was bedeutet das für den Nagel?" }, { text: "zu einem anderen Metall", grund: "Aus welchem Stoff ist der Nagel? Ändert sich der Stoff durch das Streichen?" }]] },
      { satz: ["Durch starkes Erhitzen geraten die Elementarmagnete ", ". Der Magnet wird ", "."], luecken: [
        ["durcheinander", { text: "in eine Reihe", grund: "Bringt Hitze Ordnung oder Unordnung in die Elementarmagnete?" }, { text: "weiter auseinander", grund: "Verändert Hitze den Abstand oder die Richtung der Elementarmagnete?" }],
        ["unmagnetisch", { text: "stärker magnetisch", grund: "Was bedeutet Unordnung der Elementarmagnete für die Magnetwirkung?" }, { text: "zu einem anderen Metall", grund: "Aus welchem Stoff ist der Magnet? Ändert Hitze den Stoff oder nur die Ordnung?" }]] },
      { satz: ["Wird ein Magnet zerbrochen, sind die Elementarmagnete in jedem Stück ", ". Jedes Stück ist deshalb ", "."], luecken: [
        ["geordnet", { text: "durcheinander", grund: "Waren die Elementarmagnete vor dem Zerbrechen geordnet? Was ändert das Zerbrechen an ihrer Lage?" }, { text: "verschwunden", grund: "Verschwinden beim Zerbrechen Elementarmagnete? Woraus besteht jedes Stück?" }],
        ["ein Magnet", { text: "unmagnetisch", grund: "Wie liegen die Elementarmagnete im Stück? Was bedeutet das für das Stück?" }, { text: "ein einzelner Pol", grund: "Wie viele Pole hat jedes Stück eines zerbrochenen Magneten?" }]] },
      { satz: ["Fällt ein magnetisierter Nagel oft hart auf den Boden, geraten die Elementarmagnete ", ". Er zieht danach ", " Büroklammern an."], luecken: [
        ["durcheinander", { text: "in eine Reihe", grund: "Bringen Erschütterungen Ordnung oder Unordnung in die Elementarmagnete?" }, { text: "näher zusammen", grund: "Verändern Erschütterungen den Abstand oder die Richtung der Elementarmagnete?" }],
        ["weniger", { text: "mehr", grund: "Was bedeutet Unordnung der Elementarmagnete für die Magnetwirkung?" }, { text: "genauso viele", grund: "Was ändert sich durch die Erschütterungen an der Magnetwirkung des Nagels?" }]] },
      { satz: ["Streichst du einen Stahlnagel mehrmals in dieselbe Richtung mit einem Magneten, richten sich ", " Elementarmagnete aus. Der Nagel wird dadurch ", "."], luecken: [
        ["immer mehr", { text: "immer weniger", grund: "Was bewirkt jedes weitere Streichen bei den Elementarmagneten?" }, { text: "keine", grund: "Beim Streichen geschieht etwas mit den Elementarmagneten. Richten sie sich aus oder nicht?" }],
        ["stärker magnetisch", { text: "schwächer magnetisch", grund: "Wie wirken viele gleich ausgerichtete Elementarmagnete zusammen?" }, { text: "schwerer", grund: "Ändert sich beim Streichen das Gewicht des Nagels? Was ändert sich bei den Elementarmagneten?" }]] },
      { satz: ["Im Holzstab gibt es ", " Elementarmagnete. Er lässt sich deshalb ", " magnetisieren."], luecken: [
        ["keine", { text: "sehr viele", grund: "Lässt sich Holz magnetisieren? Was braucht ein Stoff im Modell dafür?" }, { text: "nur wenige", grund: "Lässt sich Holz auch nur ein bisschen magnetisieren? Was braucht ein Stoff dafür?" }],
        ["nicht", { text: "leicht", grund: "Kann man einen Holzstab magnetisieren? Was fehlt ihm im Modell?" }, { text: "nur schwer", grund: "Kann man einen Holzstab auch mit viel Mühe magnetisieren? Was fehlt ihm im Modell?" }]] },
      { satz: ["Zeigen die Elementarmagnete eines Nagels alle in dieselbe Richtung, wirken sie ", ". Der Nagel ist dann ", "."], luecken: [
        ["zusammen", { text: "gegeneinander", grund: "Wie wirken Elementarmagnete, die alle gleich ausgerichtet sind?" }, { text: "gar nicht", grund: "Was bewirken Elementarmagnete, die sich gegenseitig verstärken?" }],
        ["stark magnetisch", { text: "unmagnetisch", grund: "Was bedeutet Ordnung der Elementarmagnete für den Nagel?" }, { text: "ein anderer Stoff", grund: "Aus welchem Stoff ist der Nagel? Ändert die Ordnung der Elementarmagnete den Stoff?" }]] },
      { satz: ["In einem unmagnetischen Eisennagel zeigen die Elementarmagnete ", ". Ihre Wirkungen ", "."], luecken: [
        ["in verschiedene Richtungen", { text: "alle in dieselbe Richtung", grund: "Wie liegen die Elementarmagnete in einem magnetisierten Nagel? Und im unmagnetischen?" }, { text: "gar nicht, es gibt keine", grund: "Auch ein unmagnetischer Nagel hat Elementarmagnete. Wie könnten sie dann liegen?" }],
        ["heben sich auf", { text: "addieren sich", grund: "Wirken die Elementarmagnete zusammen oder gegeneinander, wenn sie in verschiedene Richtungen zeigen?" }, { text: "verdoppeln sich", grund: "Wirken die Elementarmagnete zusammen oder gegeneinander, wenn sie in verschiedene Richtungen zeigen?" }]] },
    ]);
    const parts = [zustand.satz[0]!, ...zustand.luecken.flatMap((opts, i) => {
      const [richtig, ...falsch] = opts as [string, ...G[]];
      return [selectMit(rng, richtig, falsch), zustand.satz[i + 1]!];
    })];
    const loesung = zustand.satz.map((t, i) => t + (zustand.luecken[i] ? (zustand.luecken[i]![0] as string) : "")).join("");
    return aufgabe(null, [step("Ergänze den Satz zum Modell der Elementarmagnete.", [{ t: "text", parts }], "Wie liegen die Elementarmagnete in einem Magneten, wie in einem unmagnetischen Stück Eisen?", loesung)], `modell 2 ${zustand.satz[0]}`);
  }
  const g = shuffled(rng, [...sample(rng, GRENZEN.filter((x) => x.richtig), pick(rng, [1, 2])), ...sample(rng, GRENZEN.filter((x) => !x.richtig), pick(rng, [1, 2]))]);
  return aufgabe(null, [
    step("Wie erklärt das Modell diese Beobachtung?", [text(d.phaenomen), wahl(rng, d.richtig, d.falsch)], "Wie liegen die Elementarmagnete in einem Magneten, wie in einem unmagnetischen Stück Eisen?", d.richtig),
    step("Ein Modell hat Grenzen. Welche Aussagen stimmen?", [{ t: "choice", multiple: true, options: g.map((x) => x.aussage), answer: g.flatMap((x, i) => (x.richtig ? [i] : [])), mistakes: g.flatMap((x, option) => (GRENZEN_GRUND[x.aussage] ? [{ option, message: GRENZEN_GRUND[x.aussage]! }] : [])) }],
      "Ein Modell ist eine Vorstellung, die hilft, Beobachtungen zu erklären. Es ist kein Foto vom Inneren.", "Das Modell erklärt Magnetisieren, Entmagnetisieren und Zerbrechen. Es zeigt nicht, wie ein Magnet wirklich innen aussieht, und erklärt nicht, warum nur manche Stoffe magnetisch sind."),
  ], `modell 3 ${d.phaenomen}`);
}

// ---------------------------------------------------------------------------
// 1.4 magnet-kompass-aufbau

const KOMPASS_TEILE = [
  { links: "Magnetnadel", rechts: "richtet sich nach Norden aus" },
  { links: "Lagerung (Spitze)", rechts: "lässt die Nadel sich frei drehen" },
  { links: "Windrose", rechts: "zeigt die Himmelsrichtungen" },
  { links: "Gehäuse", rechts: "schützt die Nadel" },
  { links: "Glasdeckel", rechts: "lässt dich die Nadel sehen" },
  { links: "Ablesemarke", rechts: "an ihr liest du die Richtung ab" },
];
/** Rückfrage je Teil, wenn die Zuordnung falsch ist (ohne Lösung) */
const KOMPASS_TEIL_FRAGE: Record<string, string> = {
  Magnetnadel: "Welches Teil muss selbst ein Magnet sein, damit es sich im Magnetfeld ausrichtet?",
  "Lagerung (Spitze)": "Worauf sitzt die Nadel? Was muss die Nadel können, wenn du den Kompass drehst?",
  Windrose: "Was ist auf der Scheibe unter der Nadel aufgedruckt?",
  Gehäuse: "Was hält alle Teile zusammen und umgibt sie von außen?",
  Glasdeckel: "Was liegt oben auf dem Kompass, durch das du hindurchschaust?",
  Ablesemarke: "An welcher Stelle liest du ab, in welche Richtung du den Kompass hältst?",
};
/** teil: Karte, deren Aufgabe die Frage beantworten würde (die Frage kommt dann nicht in Schritt 2) */
const KOMPASS_FRAGEN: { frage: string; richtig: string; falsch: { text: string; grund: string }[]; hint: string; teil?: string }[] = [
  { frage: "Welches Teil des Kompasses ist ein Magnet?", richtig: "die Nadel", hint: "Welches Teil richtet sich von selbst nach Norden aus?", teil: "Magnetnadel",
    falsch: [{ text: "das Gehäuse", grund: "Das Gehäuse schützt nur die Nadel. Es ist kein Magnet." }, { text: "die Windrose", grund: "Die Windrose zeigt nur die Himmelsrichtungen. Sie ist kein Magnet." }] },
  { frage: "Warum muss die Nadel frei drehbar sein?", richtig: "Damit sie sich nach Norden ausrichten kann.", hint: "Was soll die Nadel tun, wenn du den Kompass drehst?", teil: "Lagerung (Spitze)",
    falsch: [{ text: "Damit sie nicht rostet.", grund: "Rost hat mit der Lagerung nichts zu tun. Die Nadel muss sich drehen, um nach Norden zu zeigen." }, { text: "Damit sie leichter ist.", grund: "Das Gewicht hängt nicht von der Lagerung ab. Die Nadel muss sich frei drehen, um nach Norden zu zeigen." }] },
  { frage: "Wie solltest du den Kompass beim Ablesen halten?", richtig: "waagerecht und ruhig", hint: "Wie muss die Nadel liegen, damit sie sich frei drehen kann?",
    falsch: [{ text: "senkrecht an die Wand", grund: "Senkrecht kann sich die Nadel nicht frei drehen. Außerdem stört eine Wand aus Stahl." }, { text: "schräg nach oben", grund: "Schräg streift die Nadel am Gehäuse. Halte den Kompass waagerecht." }] },
  { frage: "Woran erkennst du den Nordpol der Kompassnadel oft?", richtig: "Er ist rot gefärbt.", hint: "Schau dir das Bild der Kompassnadel an. Wie ist ein Ende markiert?",
    falsch: [{ text: "Er ist länger.", grund: "Sind beide Enden der Nadel nicht meist gleich lang? Woran erkennst du sonst, welches Ende der Nordpol ist?" }, { text: "Er ist dicker.", grund: "Sind beide Enden der Nadel nicht meist gleich dick? Woran erkennst du sonst, welches Ende der Nordpol ist?" }] },
];
const STOERT: KorbKarte[] = [
  { text: "Eisentür", korb: 0 }, { text: "Magnet in der Nähe", korb: 0 }, { text: "Stahlschrank", korb: 0 }, { text: "Schlüsselbund aus Eisen", korb: 0 }, { text: "Lautsprecher", korb: 0 },
  { text: "Holztisch", korb: 1 }, { text: "Plastiklineal", korb: 1 }, { text: "Glasflasche", korb: 1 }, { text: "Wollpullover", korb: 1 }, { text: "Papierkarte", korb: 1 },
];

const STOERT_GRUND: Record<string, string> = {
  Eisentür: "Aus welchem Stoff ist die Tür? Was macht die Nadel in der Nähe dieses Stoffes?", Stahlschrank: "Was steckt im Stahl? Wie verhält sich die Nadel in der Nähe davon?", "Schlüsselbund aus Eisen": "Aus welchem Stoff sind die Schlüssel? Was macht die Nadel in der Nähe dieses Stoffes?",
  "Magnet in der Nähe": "Was passiert, wenn zwei Magnete sich nähern? Die Nadel ist selbst ein Magnet.", Lautsprecher: "Was steckt im Lautsprecher, damit er Töne machen kann?",
  ...Object.fromEntries(STOERT.filter((c) => c.korb === 1).map((c) => [c.text, "Aus welchem Stoff ist der Gegenstand? Steckt darin Eisen oder ein Magnet?"])),
};

function kompassAufbau(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const teile = sample(rng, KOMPASS_TEILE, 3);
    const f = pick(rng, KOMPASS_FRAGEN.filter((x) => !x.teil || !teile.some((t) => t.links === x.teil)));
    const zu = zuordnen(rng, teile);
    // je falscher Zeile eine Rückfrage zum Teil
    const mistakes = teile.flatMap((t, left) => zu.right.map((_, right) => right).filter((right) => right !== zu.answer[left]).map((right) => ({ left, right, message: KOMPASS_TEIL_FRAGE[t.links] ?? "Was ist die Aufgabe dieses Teils?" })));
    return aufgabe(null, [
      step("Ordne jedem Teil des Kompasses seine Aufgabe zu.", [bildszene({ art: "aufbau" }, "So sieht ein Kompass von oben aus."), { ...zu, mistakes }], "Welches Teil ist selbst ein Magnet?", teile.map((t) => `${t.links}: ${t.rechts}`).join(". ") + "."),
      step(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig),
    ], "kompass 1");
  }
  if (level === 2) {
    const parts = [
      "Die Magnetnadel eines Kompasses ist ",
      selectMit(rng, "ein Magnet", [{ text: "ein Stück Aluminium", grund: "Zieht ein Magnet Aluminium an? Wie reagiert die Nadel auf Magnetfelder?" }, { text: "ein Stück Kupfer", grund: "Zieht ein Magnet Kupfer an? Wie reagiert die Nadel auf Magnetfelder?" }]), ". Sie ist ",
      selectMit(rng, "drehbar gelagert", [{ text: "festgeklebt", grund: "Kann sich eine festgeklebte Nadel nach Norden drehen?" }, { text: "fest im Gehäuse verschraubt", grund: "Kann sich eine verschraubte Nadel frei ausrichten, wenn du den Kompass drehst?" }]), ". Ihr Nordpol zeigt ungefähr nach ",
      selectMit(rng, "Norden", [{ text: "Süden", grund: "Welches Ende der Nadel zeigt nach Norden, wenn sich die Nadel frei dreht?" }, { text: "Osten", grund: "Wohin zeigt die Nadel, wenn du dich einmal im Kreis drehst? Ändert sich die Richtung?" }]), ".",
    ];
    return aufgabe(null, [step("Ergänze die Sätze zum Kompass.", [{ t: "text", parts }], "Woraus muss die Nadel sein, damit sie sich im Magnetfeld der Erde ausrichtet? Und was muss sie können?", "Die Magnetnadel ist ein drehbarer Magnet, ihr Nordpol zeigt nach Norden.")], `kompass 2 ${parts.length}`);
  }
  return aufgabe("Ein Kompass zeigt manchmal falsch.", [
    step("Was lenkt die Kompassnadel ab? Sortiere.", [koerbe(rng, ["lenkt die Nadel ab", "lenkt die Nadel nicht ab"], STOERT, 6, STOERT_GRUND)], "Die Nadel ist ein Magnet. Was wird von einem Magneten angezogen?", "Eisen, Stahl und andere Magnete in der Nähe lenken die Nadel ab. Holz, Glas, Kunststoff und Papier nicht."),
    step("Du willst die Himmelsrichtung genau bestimmen. Was tust du?", [wahl(rng, "Waagerecht halten, weg von Eisen und Magneten.", [{ text: "Den Kompass schütteln, bis die Nadel ruhig steht.", grund: "Kommt die Nadel durchs Schütteln zur Ruhe? Was braucht sie, um sich auszurichten?" }, { text: "Den Kompass neben ein Handy legen, damit er nicht wackelt.", grund: "Im Handy stecken Magnete und Metall. Was machen die mit der Nadel?" }])], "Was stört die Nadel?", "Ohne Eisen und Magnete in der Nähe richtet sich die Nadel nur nach dem Erdmagnetfeld aus."),
  ], "kompass 3");
}
/** Auswahl im Text mit gezielter Rückmeldung (Denkfrage) je falscher Option */
function selectMit(rng: Rng, richtig: string, falsch: G[]) {
  const o = shuffled(rng, [richtig, ...falsch.map((f) => f.text)]);
  return { gap: "select" as const, options: o, answer: o.indexOf(richtig), mistakes: falsch.map((f) => ({ option: o.indexOf(f.text), message: f.grund })) };
}

// ---------------------------------------------------------------------------
// 1.4 magnet-erde-pole

const erdeBild: Content = { t: "feldlinien", quelle: { art: "erde" }, caption: "Die Erde mit ihren Feldlinien. N und S sind die geografischen Pole." };

function erdePole(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const [f, g] = sample(rng, [
      { frage: "Wohin zeigt der Nordpol einer Kompassnadel?", richtig: "ungefähr zum geografischen Nordpol der Erde", falsch: [{ text: "ungefähr zum geografischen Südpol der Erde", grund: "Welcher Pol der Nadel zeigt nach Süden? Welcher nach Norden?" }, { text: "immer zur Sonne", grund: "Zeigt die Nadel nachts, wenn die Sonne weg ist, in eine andere Richtung?" }, { text: "dorthin, wo du gerade hinschaust", grund: "Was macht die Nadel, wenn du dich umdrehst?" }] },
      { frage: "Warum richtet sich eine Kompassnadel überhaupt aus?", richtig: "Die Erde wirkt wie ein riesiger Magnet.", falsch: [{ text: "Der Wind dreht die Nadel.", grund: "Zeigt die Nadel auch in einem Zimmer ohne Wind nach Norden?" }, { text: "Der Mond zieht die Nadel an.", grund: "Zeigt die Nadel auch bei Neumond nach Norden? Was zieht sie sonst?" }, { text: "Ein Ende der Nadel ist schwerer.", grund: "Zeigt die Nadel nach Norden, weil ein Ende schwerer ist? Was ist die Nadel noch?" }] },
      { frage: "Was ist eine Kompassnadel?", richtig: "ein kleiner, drehbar gelagerter Magnet", falsch: [{ text: "ein Stück Aluminium", grund: "Zieht ein Magnet Aluminium an? Wie reagiert die Nadel auf Magnete?" }, { text: "ein Zeiger, der von einer Batterie angetrieben wird", grund: "Braucht ein Kompass eine Batterie? Was dreht die Nadel?" }, { text: "ein Stück Holz mit roter Farbe", grund: "Ist Holz ein Magnet? Was reagiert auf Magnetfelder?" }] },
      { frage: "Wohin zeigt der Südpol einer Kompassnadel?", richtig: "ungefähr nach Süden", falsch: [{ text: "ungefähr nach Norden", grund: "Welches Ende der Nadel zeigt nach Norden? Wohin zeigt dann das andere Ende?" }, { text: "nach oben in den Himmel", grund: "Wie liegt die Nadel im Kompass? Kann sie nach oben zeigen?" }] },
      { frage: "Was zeigt dir eine Kompassnadel fast überall auf der Erde an?", richtig: "die Nord-Süd-Richtung", falsch: [{ text: "die Höhe über dem Meer", grund: "Womit misst man Höhen? Wonach richtet sich die Nadel aus?" }, { text: "die Richtung, aus der der Wind weht", grund: "Zeigt die Nadel auch in einem Zimmer ohne Wind in dieselbe Richtung?" }] },
      { frage: "Du drehst dich mit dem Kompass in der Hand einmal im Kreis. Was macht die Nadel?", richtig: "Sie zeigt weiter nach Norden.", falsch: [{ text: "Sie dreht sich mit dir mit.", grund: "Wirkt die Erde auf die Nadel, auch wenn du dich drehst? Wohin richtet sie sich aus?" }, { text: "Sie zeigt immer auf dich.", grund: "Ist die Nadel von dir abhängig oder von der Erde?" }] },
      { frage: "Wo kann ein Kompass nicht richtig funktionieren?", richtig: "neben einem starken Magneten", falsch: [{ text: "oben auf einem hohen Berg", grund: "Hängt die Richtung der Nadel von der Höhe ab? Was kann sie sonst ablenken?" }, { text: "draußen bei Nacht im Dunkeln", grund: "Braucht die Erde Licht, um die Nadel auszurichten? Was kann sie sonst ablenken?" }] },
      { frage: "Du drehst die Kompassnadel mit dem Finger aus ihrer Richtung und lässt los. Was passiert?", richtig: "Sie dreht sich zurück und zeigt wieder nach Norden.", falsch: [{ text: "Sie bleibt in der neuen Richtung stehen.", grund: "Wirkt die Erde auf die Nadel weiter, auch nachdem du losgelassen hast?" }, { text: "Sie dreht sich weiter im Kreis, ohne anzuhalten.", grund: "Wirkt die Erde immer in dieselbe Richtung? Wo kommt die Nadel dann zur Ruhe?" }] },
      { frage: "Was passiert, wenn du einen Magneten dicht neben den Kompass hältst?", richtig: "Er kann die Nadel aus der Nord-Süd-Richtung lenken.", falsch: [{ text: "Er macht die Nadel schwerer, sodass sie klemmt.", grund: "Ist die Nadel ein Magnet? Wie reagiert ein Magnet auf einen anderen Magneten?" }, { text: "Er lädt die Batterie des Kompasses leer.", grund: "Hat ein Kompass eine Batterie? Was wirkt zwischen zwei Magneten?" }] },
    ], 2) as [{ frage: string; richtig: string; falsch: Falsch[] }, { frage: string; richtig: string; falsch: Falsch[] }];
    // Das Nadelbild nur dort, wo es keine Antwort vorwegnimmt (nicht bei den Richtungsfragen)
    const frage = (x: typeof f) => step(x.frage, [...(x.frage === "Was ist eine Kompassnadel?" ? [bildszene({ art: "kompass", nadel: 0 }, "Eine Kompassnadel.")] : []), wahl(rng, x.richtig, x.falsch)], "Überlege, was du über die Kompassnadel und die Erde weißt.", x.richtig);
    return aufgabe(null, [frage(f), frage(g)], `erde 1 ${f.frage} ${g.frage}`);
  }
  if (level === 2) {
    // Schritt 1 (mit Erdbild): Pol der Erde im Norden oder im Süden; Schritt 2 überträgt die Regel auf einen Stabmagneten an der Nadel
    const nordZuerst = rng() < 0.5;
    const nord = step("Welcher magnetische Pol liegt in der Nähe des geografischen Nordpols?", [erdeBild, wahl(rng, "ein magnetischer Südpol", [
      { text: "ein magnetischer Nordpol", grund: "Welche Pole ziehen sich an? Welcher Pol der Nadel zeigt nach Norden?" }, { text: "gar kein Pol", grund: "Was zieht die Nadel nach Norden, wenn dort kein Pol liegt?" },
    ])], "Welche Pole ziehen sich an?", "Ungleichnamige Pole ziehen sich an: Im Norden der Erde liegt magnetisch ein Südpol.");
    const sued = step("Welcher magnetische Pol liegt in der Nähe des geografischen Südpols?", [erdeBild, wahl(rng, "ein magnetischer Nordpol", [
      { text: "ein magnetischer Südpol", grund: "Die Erde wirkt wie ein Stabmagnet. Hat ein Magnet zwei gleiche oder zwei verschiedene Pole?" }, { text: "gar kein Pol", grund: "Wie viele Pole hat jeder Magnet?" },
    ])], "Welche Pole ziehen sich an? Der Südpol der Nadel zeigt nach Süden.", "Im Süden liegt magnetisch ein Nordpol. Er zieht den Südpol der Kompassnadel an.");
    const kompass = pick(rng, ["Du hältst einen Kompass in der Hand.", "Auf dem Tisch liegt ein Kompass.", "Im Unterricht benutzt du einen Kompass."]);
    const anfang = `${kompass} ${nordZuerst ? "Der Nordpol der Kompassnadel zeigt nach Norden." : "Der Südpol der Kompassnadel zeigt nach Süden."}`;
    const stabPol = rng() < 0.5 ? "Südpol" : "Nordpol", nadelPol = rng() < 0.5 ? "Südpol" : "Nordpol";
    const gegen = (p: string) => (p === "Südpol" ? "Nordpol" : "Südpol");
    const form = pick(rng, ["nadel", "wirkung", "stab"]);
    const nadelFrage = "Ist die Nadel selbst ein Magnet? Was geschieht, wenn ihr ein anderer Magnet nahe kommt?";
    const stab = form === "nadel"
      ? step(`Jetzt hältst du den ${stabPol} eines Stabmagneten dicht neben die Nadel. Welcher Pol der Nadel dreht sich zum Stabmagneten hin?`, [wahl(rng, `der ${gegen(stabPol)} der Nadel`, [
        { text: `der ${stabPol} der Nadel`, grund: "Welche Pole ziehen sich an: gleichnamige oder ungleichnamige? Was liegt sich hier gegenüber?" },
        { text: "keiner, die Nadel zeigt weiter genau nach Norden", grund: nadelFrage },
      ])], "Welcher Pol liegt dem Stabmagneten gegenüber, wenn sich die Nadel dreht? Denk an die Regel für Pole.", `Ungleichnamige Pole ziehen sich an: Der ${stabPol} des Stabmagneten zieht den ${gegen(stabPol)} der Nadel an.`)
      : form === "wirkung"
        ? step(`Jetzt hältst du den ${stabPol} eines Stabmagneten dicht an den ${nadelPol} der Nadel. Was passiert?`, [wahl(rng, stabPol === nadelPol ? `Der ${nadelPol} der Nadel wird abgestoßen.` : `Der ${nadelPol} der Nadel wird angezogen.`, [
          { text: stabPol === nadelPol ? `Der ${nadelPol} der Nadel wird angezogen.` : `Der ${nadelPol} der Nadel wird abgestoßen.`, grund: "Welche Pole liegen sich gegenüber? Ziehen sich gleichnamige oder ungleichnamige Pole an?" },
          { text: "Nichts, ein Magnet wirkt nicht auf die Nadel.", grund: nadelFrage },
        ])], "Welche Pole liegen sich gegenüber? Denk an die Regel für Pole.", stabPol === nadelPol ? `Gleichnamige Pole stoßen sich ab: Der ${stabPol} des Stabmagneten stößt den ${nadelPol} der Nadel ab.` : `Ungleichnamige Pole ziehen sich an: Der ${stabPol} des Stabmagneten zieht den ${nadelPol} der Nadel an.`)
        : step(`Du hältst einen Stabmagneten dicht neben die Nadel. Der ${nadelPol} der Nadel dreht sich zum Stabmagneten hin. Welcher Pol des Stabmagneten liegt der Nadel gegenüber?`, [wahl(rng, `der ${gegen(nadelPol)}`, [
          { text: `der ${nadelPol}`, grund: "Welche Pole ziehen sich an: gleichnamige oder ungleichnamige? Was liegt sich hier gegenüber?" },
          { text: "keiner, ein Stabmagnet hat dort gar keinen Pol", grund: "Wie viele Pole hat ein Stabmagnet, und wo liegen sie?" },
        ])], "Der Pol der Nadel wird angezogen. Welcher Pol zieht ihn an?", `Ungleichnamige Pole ziehen sich an: Der ${nadelPol} der Nadel wird vom ${gegen(nadelPol)} des Stabmagneten angezogen.`);
    return aufgabe(anfang, [nordZuerst ? nord : sued, stab], `erde 2 ${nordZuerst ? "nord" : "sued"} ${form} ${stabPol} ${nadelPol}`);
  }
  const fall: RechtFall = pick(rng, [
    { thema: "Kompass am Nordpol", richtig: "In der Nähe des geografischen Nordpols liegt magnetisch ein Südpol.", falsch: "In der Nähe des geografischen Nordpols liegt magnetisch ein Nordpol, deshalb heißt er so.", grund: "Der Nordpol der Nadel zeigt dorthin, und ungleichnamige Pole ziehen sich an.", falscheGruende: [{ text: "Der Nordpol der Nadel zeigt dorthin, und gleichnamige Pole ziehen sich an.", grund: "Welche Pole ziehen sich an: gleichnamige oder ungleichnamige?" }, { text: "Die Nadel zeigt dorthin, weil dort der Boden besonders viel Eisen enthält.", grund: "Würde die Nadel dann auch im Süden zu Eisenvorkommen zeigen? Was bewirkt die Erde im Ganzen?" }], irrtum: "Würde dort ein Nordpol liegen, würde er den Nordpol der Nadel abstoßen." },
    { thema: "Pole der Erde", richtig: "Die Erde hat zwei magnetische Pole, einen im Norden und einen im Süden.", falsch: "Die Erde hat nur einen magnetischen Pol, den im Norden.", grund: "Die Erde wirkt wie ein Stabmagnet, und jeder Magnet hat zwei verschiedene Pole.", falscheGruende: [{ text: "Am Südpol der Erde ist nur Eis, deshalb kann dort kein Magnetpol sein.", grund: "Hat Eis etwas mit Magnetismus zu tun? Wovon hängt es ab, ob ein Magnet zwei Pole hat?" }, { text: "Ein Kompass braucht nur einen Pol, deshalb hat die Erde auch nur einen.", grund: "Wie viele Pole hat ein Magnet, auch wenn man nur einen benutzt?" }], irrtum: "Wie viele Pole hat jeder Magnet? Die Erde wirkt wie ein Stabmagnet." },
  ] as RechtFall[]);
  const chat = mitTipp(werHatRecht(rng, fall), fall.thema === "Kompass am Nordpol" ? "Denk an die Regel für Pole: Welche Pole ziehen sich an?" : "Wie viele Pole hat ein Stabmagnet? Die Erde wirkt wie einer.");
  if (fall.thema === "Kompass am Nordpol") chat[0] = { ...chat[0]!, content: [erdeBild, ...chat[0]!.content] };
  return aufgabe(null, chat, `erde 3 ${fall.thema}`);
}

// ---------------------------------------------------------------------------

export const phy5MagnetBlocks: BlockDef[] = [
  block("magnet-stoffe", magnetStoffe),
  block("magnet-wirkung", magnetWirkung),
  block("magnet-sicherheit", magnetSicherheit),
  block("magnet-pole-benennen", magnetPole),
  block("magnet-anziehen-abstossen", magnetAnziehen),
  block("magnet-pole-nicht-trennbar", magnetBruch),
  block("magnet-elementar", magnetElementar),
  block("magnet-modell-deutung", magnetModell),
  block("magnet-kompass-aufbau", kompassAufbau),
  block("magnet-erde-pole", erdePole),
  ...phy5MagnetFeldBlocks,
  ...phy5MagnetModellBlocks,
  ...phy5MagnetKompassBlocks,
];
