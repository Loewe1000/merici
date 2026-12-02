// Physik 7, Abschnitt 1.8, Übung haus-sparen „Energiesparmaßnahmen bewerten“: Welche Maßnahme verringert den Energiestrom an die Umgebung?
// Stufe 1 Maßnahmen auswählen (Mehrfachauswahl), Stufe 2 Wirkung begründen und im Energieflussbild finden, Stufe 3 Maßnahmen nach Wirkung ordnen, Zielkonflikt erkennen.
import type { BlockDef, Content, Level, Rng } from "../types";
import {
  BAND_HAUS, aufgabe, block, hausAnteileVielfalt, koerbe, mehrfachC, pick, sample, sankeyHausGap, shuffled, step, text, wahlC, type FalschC, type Gen, type MehrC,
} from "./phy7-haus-kit";

const SPAREN_DEF = "Energie sparen heißt: Für dasselbe Ergebnis (warm, hell, sauber) wird weniger Energie umgewandelt und an die Umgebung abgegeben.";

interface Massnahme {
  satz: string;
  /** Band im Energieflussbild des Hauses, in dem die Maßnahme wirkt (0 Heizung, 1 Warmwasser, 2 Strom für Geräte, 3 Abgas); Dämmen wirkt in der Heizung: Es bleibt gleich warm, die Heizung muss weniger nachliefern */
  band?: number;
  grund: string;
  /** Rückmeldung, wenn die Maßnahme in der Mehrfachauswahl vergessen wurde */
  kurz: string;
  falsch: FalschC[];
}
const W = (text: string, grund: string): FalschC => ({ text, grund, code: "haus.sparen-grund-falsch", tag: "falscher Grund" });
/** zwei Gründe, die zu jeder Maßnahme als falsche Antwort passen */
const ALLGEMEIN: FalschC[] = [
  { text: "Die Maßnahme macht zusätzliche Energie, die das Haus dann nutzen kann.", grund: "Keine Maßnahme macht neue Energie. Sie ändert nur, wie viel Energie umgewandelt oder abgegeben wird.", code: "haus.sparen-erzeugt", tag: "Energie erzeugt" },
  { text: "Die Maßnahme vernichtet Energie, die sonst im Haus wäre.", grund: "Energie kann nicht vernichtet werden. Die Maßnahme sorgt dafür, dass weniger Energie umgewandelt oder abgegeben wird.", code: "haus.sparen-vernichtet", tag: "Energie vernichtet" },
];

const WIRKT: Massnahme[] = [
  { satz: "Die Außenwände dämmen", band: 0, kurz: "Eine Dämmung bremst die thermische Energie auf dem Weg durch die Wand nach außen.",
    grund: "Die Dämmung bremst die thermische Energie auf dem Weg nach außen.",
    falsch: [W("Die Dämmung heizt die Wand von innen.", "Eine Dämmung heizt nichts. Sie bremst nur den Weg der thermischen Energie nach außen."), W("Die Dämmung nimmt Energie aus der Außenluft auf.", "Die thermische Energie fließt vom warmen Haus nach außen. Die Dämmung bremst diesen Weg.")] },
  { satz: "Das Dach dämmen", band: 0, kurz: "Auch durch das Dach geht thermische Energie nach außen. Eine Dämmung bremst sie.",
    grund: "Die Dämmung bremst die thermische Energie im Dach.",
    falsch: [W("Mit gedämmtem Dach regnet es nicht mehr hinein.", "Es geht um thermische Energie, nicht um Regen. Die Dämmung bremst den Weg der thermischen Energie nach außen."), W("Das Dach gibt die Energie dann an die Wände weiter.", "Mit einer Dämmung geht weniger Energie durch das Dach. Sie wird nicht an die Wände abgeschoben.")] },
  { satz: "Alte Fenster durch Fenster mit Dreifachverglasung ersetzen", band: 0, kurz: "Mehrere Scheiben mit Luft dazwischen leiten thermische Energie schlechter als eine einzelne Scheibe.",
    grund: "Mehrere Scheiben mit Luft dazwischen leiten thermische Energie schlechter.",
    falsch: [W("Die neuen Scheiben speichern die Energie für den nächsten Tag.", "Scheiben speichern kaum Energie. Wichtig ist, dass sie den Weg der thermischen Energie nach außen bremsen."), W("Mehr Scheiben lassen mehr Licht hinaus, deshalb geht weniger Energie nach außen.", "Das Licht hat damit nichts zu tun. Die Scheiben bremsen die thermische Energie.")] },
  { satz: "Abends die Rollläden herunterlassen", band: 0, kurz: "Der Rollladen und das Luftpolster dahinter bremsen die thermische Energie auf dem Weg durch das Fenster.",
    grund: "Der Rollladen und die Luft dahinter bremsen die thermische Energie.",
    falsch: [W("Dunkle Fenster geben keine Energie ab.", "Auch dunkle Fenster leiten thermische Energie. Der Rollladen bremst sie mit dem Luftpolster dahinter."), W("Mit Rollladen wird das Licht ausgesperrt, und das spart Strom.", "Das Licht auszusperren spart keinen Strom. Der Rollladen bremst die thermische Energie, die durch das Fenster nach außen geht.")] },
  { satz: "Glühlampen durch LED-Lampen ersetzen", band: 2, kurz: "LED-Lampen wandeln für dieselbe Helligkeit weniger elektrische Energie um.",
    grund: "Eine LED wandelt für dasselbe Licht weniger Energie um.",
    falsch: [W("LED-Lampen leuchten ohne elektrische Energie.", "Auch LED-Lampen brauchen elektrische Energie, nur weniger für dieselbe Helligkeit."), W("LED-Lampen speichern das Licht vom Tag.", "Eine LED-Lampe speichert kein Licht. Sie wandelt weniger elektrische Energie um.")] },
  { satz: "Geräte ganz ausschalten statt im Standby lassen", band: 2, kurz: "Im Standby wandelt ein Gerät dauernd elektrische Energie um, ausgeschaltet nicht.",
    grund: "Im Standby wird dauernd Energie umgewandelt, ausgeschaltet nicht.",
    falsch: [W("Im Standby sammelt das Gerät Energie und gibt sie später ab.", "Im Standby wird nichts gesammelt. Die elektrische Energie wird dauernd umgewandelt."), W("Standby ist nur ein anderes Wort für ausgeschaltet.", "Im Standby fließt weiter elektrische Energie, das Gerät ist nicht wirklich aus.")] },
  { satz: "Duschen statt Baden", band: 1, kurz: "Für eine Dusche wird weniger Wasser erwärmt als für ein Bad.",
    grund: "Für eine Dusche wird weniger Wasser erwärmt als für ein Bad.",
    falsch: [W("Beim Duschen bleibt das Wasser kälter, deshalb ist weniger Energie nötig.", "Die Temperatur ist gleich. Entscheidend ist, dass weniger Wasser erwärmt werden muss."), W("Beim Duschen wird das Wasser mit Strom statt mit Gas erwärmt.", "Mit welcher Energie das Wasser erwärmt wird, ändert nichts. Es geht um die Menge des warmen Wassers.")] },
  { satz: "Den tropfenden Warmwasserhahn reparieren", band: 1, kurz: "Tropfendes warmes Wasser nimmt dauernd thermische Energie mit in den Abfluss.",
    grund: "Dann tropft kein warmes Wasser mehr ungenutzt in den Abfluss.",
    falsch: [W("Ein dichter Hahn macht das Wasser wärmer.", "Die Wassertemperatur ändert sich nicht. Es fließt nur kein warmes Wasser mehr ungenutzt ab."), W("Ein dichter Hahn speichert Wasser für später.", "Es geht darum, dass kein warmes Wasser ungenutzt in den Abfluss tropft.")] },
  { satz: "Die Heizung um 1 °C niedriger stellen", band: 0, kurz: "Der Unterschied zur Außentemperatur wird kleiner, deshalb geht weniger thermische Energie nach außen.",
    grund: "Dann fließt weniger thermische Energie nach außen.",
    falsch: [W("Die Heizung erzeugt bei niedrigerer Einstellung mehr Energie.", "Eine niedrigere Einstellung wandelt weniger chemische Energie in thermische um, nicht mehr."), W("Ein kälteres Zimmer nimmt Energie aus der Außenluft auf.", "Die thermische Energie fließt vom wärmeren Raum zur kälteren Umgebung, bei kleinerem Unterschied weniger.")] },
  { satz: "Stoßlüften statt das Fenster dauernd auf Kipp zu lassen", kurz: "Beim Kippen strömt dauernd warme Luft hinaus, beim kurzen Stoßlüften nur kurz.",
    grund: "Beim Kippen strömt über viele Stunden warme Luft hinaus. Kurzes, weites Öffnen tauscht die Luft schnell aus, und die Wände bleiben warm.",
    falsch: [W("Beim Kippen kommt gar keine Luft ins Zimmer.", "Beim Kippen kommt Luft hinein, aber es strömt dauernd warme Luft hinaus."), W("Beim Stoßlüften wird das Zimmer wärmer, weil die Sonne hereinkommt.", "Beim Stoßlüften tauscht man Luft aus. Die Luft draußen ist im Winter kälter.")] },
  { satz: "Beim Kochen den Deckel auf den Topf legen", kurz: "Mit Deckel geht weniger thermische Energie an die Luft, das Essen wird mit weniger Energie heiß.",
    grund: "Mit Deckel geht weniger thermische Energie an die Luft über dem Topf. Das Essen wird mit weniger Energie heiß.",
    falsch: [W("Der Deckel erzeugt zusätzliche thermische Energie im Topf.", "Ein Deckel erzeugt nichts. Er hält die thermische Energie im Topf."), W("Der Deckel macht das Wasser schwerer, deshalb kocht es früher.", "Das Gewicht des Wassers ändert sich nicht. Der Deckel bremst nur den Weg der thermischen Energie in die Luft.")] },
];

const WIRKT_NICHT: { satz: string; grund: string }[] = [
  { satz: "Die Heizkörper hinter einem langen, dicken Vorhang verstecken", grund: "Der Vorhang bremst die thermische Energie auf dem Weg in den Raum, und die Scheibe dahinter wird stärker erwärmt. Das Haus gibt mehr Energie an die Umgebung ab." },
  { satz: "Im Winter die Fenster den ganzen Tag auf Kipp lassen", grund: "Dabei strömt dauernd warme Luft hinaus, mehr thermische Energie geht an die Umgebung." },
  { satz: "Die Heizung bei offenem Fenster voll aufdrehen", grund: "Die thermische Energie strömt direkt nach draußen. Das Haus gibt mehr Energie an die Umgebung ab." },
  { satz: "Alle Lampen im Haus den ganzen Tag brennen lassen", grund: "Jede brennende Lampe wandelt dauernd elektrische Energie um. Das ist mehr Energie, nicht weniger." },
  { satz: "Die Außenwand nur neu streichen, ohne sie zu dämmen", grund: "Eine Farbschicht bremst den Weg der thermischen Energie kaum. Gespart wird dabei nichts." },
  { satz: "Den Wasserkocher immer randvoll füllen, auch für eine Tasse Tee", grund: "Mehr Wasser zu erwärmen heißt, mehr Energie umzuwandeln. Der Rest erkaltet ungenutzt." },
  { satz: "Den Kühlschrank offen stehen lassen", grund: "Dann muss der Kühlschrank dauernd mehr elektrische Energie umwandeln, um wieder kalt zu werden." },
];

// ---------------------------------------------------------------------------
// Stufe 1: Maßnahmen wählen

function sparen1(rng: Rng): Gen {
  const intro = `${SPAREN_DEF} Die Energie, die ein Haus nach außen abgibt, bildet den Energiestrom an die Umgebung.`;
  const tipp = "Frag dich bei jeder Maßnahme: Geht dadurch weniger thermische Energie nach außen, wird weniger elektrische Energie umgewandelt oder wird weniger Wasser erwärmt?";
  if (rng() < 0.5) {
    // Sortierkörbe: jede Maßnahme kommt in den Korb „spart Energie“ oder „spart keine Energie“
    const vorrat = [...WIRKT.map((m) => ({ text: m.satz, korb: 0 })), ...WIRKT_NICHT.map((m) => ({ text: m.satz, korb: 1 }))];
    const fehler: Record<string, string> = {};
    for (const m of WIRKT) fehler[m.satz] = m.kurz;
    for (const m of WIRKT_NICHT) fehler[m.satz] = m.grund;
    const korb = koerbe(rng, ["spart Energie", "spart keine Energie"], vorrat, 6, fehler);
    return aufgabe(intro, [step("Sortiere die Maßnahmen: Verringert sie den Energiestrom an die Umgebung oder nicht?", [korb], tipp,
      "Energie sparen heißt: weniger thermische Energie geht nach außen oder es wird weniger elektrische Energie umgewandelt. Offene Fenster, dauernd brennende Lampen und überflüssig erwärmtes Wasser sparen nichts.")],
    `sparen 1 koerbe ${korb.left.join("|")}`);
  }
  const anzahl = pick(rng, [2, 3, 3, 4]);
  const wirkt = sample(rng, WIRKT, anzahl);
  const nicht = sample(rng, WIRKT_NICHT, 6 - anzahl);
  const richtige: MehrC[] = wirkt.map((m) => ({ text: m.satz, grund: m.kurz, code: "haus.sparen-vergessen", tag: "Maßnahme vergessen" }));
  const falsche: MehrC[] = nicht.map((m) => ({ text: m.satz, grund: m.grund, code: "haus.sparen-falsch", tag: "bringt nichts" }));
  return aufgabe(intro,
    [step("Welche Maßnahmen verringern den Energiestrom an die Umgebung? Wähle alle.", [mehrfachC(rng, richtige, falsche)], tipp,
      `Richtig sind: ${wirkt.map((m) => m.satz).join("; ")}. Bei den anderen Maßnahmen geht gleich viel oder sogar mehr Energie an die Umgebung.`)],
    `sparen 1 ${wirkt.map((m) => m.satz).join("|")} ${nicht.map((m) => m.satz).join("|")}`);
}

// ---------------------------------------------------------------------------
// Stufe 2: Wirkung begründen, Band im Energieflussbild finden

function sparen2(rng: Rng): Gen {
  const m = pick(rng, WIRKT.filter((x) => x.band !== undefined));
  const a = hausAnteileVielfalt(rng);
  const falsche = sample(rng, [...m.falsch, ...ALLGEMEIN], 3);
  const s1 = step(`Warum verringert die Maßnahme „${m.satz}“ den Energiestrom an die Umgebung?`, [wahlC(rng, m.grund, falsche)],
    "Überlege, was bei dieser Maßnahme mit der Energie passiert: Wird sie gebremst, wird weniger umgewandelt oder weniger Wasser erwärmt?", m.grund);
  const bandName = BAND_HAUS[m.band!];
  const s2 = step("In welchem Band des Energieflussbildes wirkt die Maßnahme? Tippe das Band an.",
    [text("Zum Band „Strom für Geräte“ gehören auch die Lampen."), sankeyHausGap(a, { modus: "waehlen", ziel: "auswahl", richtig: [m.band!], gesucht: "das Band, in dem die Maßnahme wirkt" }, { titel: "Energie für ein Haus" })],
    "Überlege, welche Energie bei der Maßnahme weniger wird: für die Heizung, für warmes Wasser, für Strom oder im Abgas?",
    m.band === 0 ? `Die Maßnahme wirkt im Band „${bandName}“: Weniger thermische Energie geht nach außen, also muss die Heizung weniger nachliefern.` : `Die Maßnahme wirkt im Band „${bandName}“.`);
  return aufgabe(`${SPAREN_DEF}`, [s1, s2], `sparen 2 ${m.satz} ${[a.heizung, a.warm, a.strom, a.verlust].join("-")} ${falsche.map((f) => f.text).join("|")}`);
}

// ---------------------------------------------------------------------------
// Stufe 3: Maßnahmen nach Wirkung ordnen, Zielkonflikt

const BAUTEILE = [
  { band: "Außenwände", massnahme: "Außenwände dämmen" }, { band: "Dach", massnahme: "Dach dämmen" },
  { band: "Fenster", massnahme: "Fenster erneuern" }, { band: "Kellerdecke", massnahme: "Kellerdecke dämmen" },
];
const VERTEILUNGEN: number[][] = (() => {
  const aus: number[][] = [];
  for (let a = 10; a <= 45; a += 5) for (let b = a + 5; b <= 45; b += 5) for (let c = b + 5; c <= 45; c += 5) { const d = 100 - a - b - c; if (d > c && d <= 45) aus.push([a, b, c, d]); }
  return aus;
})();

const KONFLIKTE = [
  { fall: "Ein Haus wird sehr gut gedämmt und bekommt dichte Fenster. Danach beschlägt im Bad die Luft, und es bildet sich Schimmel.", konflikt: "Weniger thermische Energie geht nach außen, aber ohne regelmäßiges Lüften wird die Luft feucht." },
  { fall: "Eine Familie möchte ihr Haus dämmen. Die Dämmung kostet sehr viel Geld, die gesparte Energie bringt pro Jahr nur wenig Geld.", konflikt: "Hohe Kosten am Anfang gegen kleine Einsparungen, die sich erst nach vielen Jahren auszahlen." },
  { fall: "Die Fassade eines alten Hauses steht unter Denkmalschutz. Außen darf nichts verändert werden.", konflikt: "Energie sparen durch Dämmung gegen den Wunsch, das alte Aussehen des Hauses zu erhalten." },
  { fall: "Große Fenster lassen viel Sonnenstrahlung ins Haus, aber sie lassen auch mehr thermische Energie nach außen.", konflikt: "Mehr Licht und Sonnenstrahlung im Haus gegen mehr thermische Energie, die nach außen geht." },
  { fall: "Im Winter holt Stoßlüften frische Luft ins Zimmer, aber warme Luft strömt hinaus.", konflikt: "Frische Luft im Zimmer gegen die thermische Energie, die mit der Luft hinausgeht." },
  { fall: "Im Sommer bleiben die Rollläden den ganzen Tag unten, damit das Haus kühl bleibt. Drinnen muss man dafür das Licht anmachen.", konflikt: "Weniger Sonnenstrahlung im Haus gegen mehr elektrische Energie für die Lampen." },
];

function sparen3(rng: Rng): Gen {
  const w = pick(rng, VERTEILUNGEN);
  const zuteilung = shuffled(rng, w);
  const bild: Content = { t: "sankey", bild: {
    eingang: { name: "Thermische Energie, die das Haus verlässt", art: "thermisch" },
    baender: BAUTEILE.map((b, i) => ({ name: b.band, wert: zuteilung[i]!, art: "thermisch" as const, umgebung: true })), werte: true, einheit: "%", titel: "Wohin geht die thermische Energie?",
  } };
  const reihenfolge = BAUTEILE.map((b, i) => ({ ...b, wert: zuteilung[i]! })).sort((x, y) => y.wert - x.wert);
  const inReihe = reihenfolge.map((x) => x.massnahme);
  const items = (() => { for (let i = 0; i < 30; i++) { const m = shuffled(rng, BAUTEILE.map((b) => b.massnahme)); if (m.some((x, k) => x !== inReihe[k])) return m; } return [...inReihe].reverse(); })();
  const antwort = inReihe.map((t) => items.indexOf(t));
  const umgekehrt = [...antwort].reverse();
  const sort: Content = {
    t: "sort", items, answer: antwort, direction: "spart am meisten zuerst",
    mistakes: [{ order: umgekehrt, message: "Du hast mit der kleinsten Einsparung begonnen. Die Maßnahme mit der größten Einsparung soll zuerst stehen.", code: "haus.reihenfolge-umgekehrt", tag: "umgekehrt sortiert" }],
  };
  const s1 = step("Ordne die Maßnahmen: Welche spart am meisten Energie, welche am wenigsten?", [
    text("Jede Maßnahme halbiert den Energiestrom des Bauteils, das sie dämmt oder erneuert. Das Bild zeigt, wie sich die thermische Energie, die das Haus verlässt, auf die Bauteile verteilt."), bild, sort],
    "Eine Maßnahme spart um so mehr, je breiter das Band des Bauteils ist. Lies die Prozentzahlen an den Bändern.",
    `Der Reihe nach: ${inReihe.join(", ")}. Die Hälfte des größten Bandes ist die größte Einsparung.`);
  const k = pick(rng, KONFLIKTE);
  const andere = sample(rng, KONFLIKTE.filter((x) => x !== k), 3);
  const falsche: FalschC[] = andere.map((x) => ({ text: x.konflikt, grund: "Das ist ein Zielkonflikt, aber aus einem anderen Beispiel. Lies noch einmal, was im Text gegeneinander steht.", code: "haus.zielkonflikt-anderer-fall", tag: "anderer Zielkonflikt" }));
  const s2 = step("Energiesparen und andere Ziele passen nicht immer zusammen. Worin besteht der Zielkonflikt?", [text(k.fall), wahlC(rng, k.konflikt, falsche)],
    "Ein Zielkonflikt entsteht, wenn zwei Wünsche nicht zugleich erfüllt werden können. Welche zwei Wünsche stehen im Text?", k.konflikt);
  return aufgabe(`${SPAREN_DEF}`, [s1, s2], `sparen 3 ${zuteilung.join("-")} ${k.fall}`);
}

export const hausSparen: BlockDef = block("haus-sparen", (level: Level, rng) => (level === 1 ? sparen1(rng) : level === 2 ? sparen2(rng) : sparen3(rng)));
