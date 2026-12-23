// Physik Jahrgang 11, Kapitel 4 „Akustik“, Abschnitte 4.3 „Schall unterwegs“ und 4.6 „Die Lautstärke“ (Katalog: catalog-physik11-akustik.ts).
// Ohne Wellenlehre: Schall wird über Teilchenmodell, Laufzeit (v = s/t) und Pegel beschrieben.
// Pegel: Schallleistung (+3 dB je Verdoppelung, +10 dB je Verzehnfachung) und Schalldruck (+6 dB, +20 dB) werden immer genau benannt.
import type { BlockDef, Content, Inline, Level, NumberGap, Rng } from "../types";
import { intro, ordnen, step, tabelle, wahl, zahlGap, zahlText, zg, zuordnen, type Falsch } from "../physik/formatkit";
import { messreihe } from "../physik/messreihe";
import { F, G, block, pick, rechne, rund, sample, shuffled, type Gen } from "./phy11-util";

/** Zahl im Text mit typografischem Minus */
const z = (n: number) => zahlText(n).replace("-", "−");
const db = (n: number) => `${z(n)} dB`;
const mps = (n: number) => zg(n, "m/s");

/** Auswahlfeld mit fester Reihenfolge der Möglichkeiten; `grund` je falscher Möglichkeit */
const feld = (options: string[], richtig: string, grund: (gewaehlt: string) => string): Inline => ({
  gap: "select", options, answer: options.indexOf(richtig),
  mistakes: options.flatMap((o, option) => (o === richtig ? [] : [{ option, message: grund(o) }])),
});

const mehrfach = (options: string[], richtig: number[], gruende: (string | null)[]): Content => ({
  t: "choice", options, answer: richtig, multiple: true,
  mistakes: gruende.flatMap((message, option) => (message ? [{ option, message }] : [])),
});

const zahlZeile = (vor: string, gap: NumberGap, nach = ""): Content => ({ t: "text", parts: [vor, gap, ...(nach ? [nach] : [])] });

// ===========================================================================
// 4.3 Schall unterwegs

/** `thema`: je Aufgabe höchstens eine Aussage pro Thema, sonst lösen sich Gegensatzpaare gegenseitig */
interface Aussage { text: string; stimmt: boolean; thema: string; grund: string }
const AUSSAGEN: Aussage[] = [
  { thema: "stoff", text: "Schall braucht einen Stoff, um sich auszubreiten.", stimmt: true, grund: "Denke an eine Klingel unter einer Glasglocke, aus der die Luft gepumpt wird." },
  { thema: "stoff", text: "Schall breitet sich auch im leeren Weltraum aus.", stimmt: false, grund: "Im leeren Weltraum gibt es fast keine Teilchen. Wer sollte den Stoß weitergeben?" },
  { thema: "stoff", text: "Schall braucht wie das Licht keinen Stoff.", stimmt: false, grund: "Licht kommt von der Sonne durch den leeren Raum. Hörst du die Sonne auch?" },
  { thema: "fest", text: "Feste Körper wie eine Holztür oder eine Wand leiten Schall.", stimmt: true, grund: "Hörst du ein Klopfen, wenn du dein Ohr an eine Tischplatte legst?" },
  { thema: "fest", text: "In Stahl ist Schall schneller als in Luft.", stimmt: true, grund: "Überlege, wie eng die Teilchen in Stahl aneinander gebunden sind." },
  { thema: "tempo", text: "Schall ist in Wasser langsamer als in Luft, weil Wasser ihn bremst.", stimmt: false, grund: "In Wasser liegen die Teilchen viel enger als in Luft. Was heißt das für die Weitergabe?" },
  { thema: "teilchen", text: "Ein Teilchen der Luft gibt den Stoß an seine Nachbarn weiter und bleibt dabei in der Nähe seines Platzes.", stimmt: true, grund: "Wie kommt der Schall sonst vom Lautsprecher zum Ohr, ohne dass ein Wind weht?" },
  { thema: "teilchen", text: "Die Luftteilchen fliegen vom Lautsprecher mit dem Schall bis zu deinem Ohr.", stimmt: false, grund: "Dann gäbe es vor jedem Lautsprecher einen Luftstrom. Was bewegt sich wirklich weiter?" },
  { thema: "laut", text: "Lauter Schall ist in Luft deutlich schneller als leiser.", stimmt: false, grund: "Kommen bei einem fernen Konzert die lauten Stellen vor den leisen an?" },
  { thema: "hoehe", text: "Hohe und tiefe Töne sind in Luft etwa gleich schnell.", stimmt: true, grund: "Stell dir ein fernes Konzert vor. Kommt die Musik durcheinander bei dir an?" },
  { thema: "licht", text: "Schall ist in Luft so schnell wie Licht.", stimmt: false, grund: "Vergleiche, was du beim Gewitter zuerst wahrnimmst." },
  { thema: "energie", text: "Mit dem Schall wird Energie übertragen, ohne dass die Luft insgesamt zum Ohr strömt.", stimmt: true, grund: "Was muss beim Ohr ankommen, damit das Trommelfell sich bewegt?" },
];

/** 4 Aussagen aus verschiedenen Themen, davon zufällig 1 bis 3 richtig */
function vierAussagen(rng: Rng): Aussage[] {
  const richtige = 1 + Math.floor(rng() * 3);
  const aus: Aussage[] = [];
  for (const a of shuffled(rng, AUSSAGEN)) {
    if (aus.length === 4) break;
    if (aus.some((b) => b.thema === a.thema)) continue;
    if (aus.filter((b) => b.stimmt === a.stimmt).length === (a.stimmt ? richtige : 4 - richtige)) continue;
    aus.push(a);
  }
  return aus.length === 4 ? shuffled(rng, aus) : vierAussagen(rng);
}

interface Medium { name: string; v: number }
/** je zwei Stoffe derselben Zustandsform: Gase, Flüssigkeiten, feste Körper */
const STOFFPAARE: [Medium, Medium][] = [
  [{ name: "Kohlenstoffdioxid", v: 266 }, { name: "Luft", v: 343 }],
  [{ name: "Alkohol", v: 1170 }, { name: "Wasser", v: 1480 }],
  [{ name: "Kupfer", v: 3700 }, { name: "Stahl", v: 5100 }],
];
const STOFFE = STOFFPAARE.flat();

interface Probe { stoff: Medium; s: number; t: number }
/** drei Proben, zwei davon in gleicher Zustandsform; weder Laufzeit noch Strecke allein ergeben die Reihenfolge */
function dreiProben(rng: Rng): Probe[] {
  const paar = pick(rng, [0, 1, 2]);
  const dritter = pick(rng, STOFFPAARE.filter((_, i) => i !== paar).flat());
  const stoffe = shuffled(rng, [...STOFFPAARE[paar]!, dritter]);
  const strecken = sample(rng, [2, 3, 4, 5, 6, 8, 10, 12], 3);
  const proben = stoffe.map((stoff, i) => ({ stoff, s: strecken[i]!, t: Number(((strecken[i]! / stoff.v) * 1000).toPrecision(3)) }));
  const folge = (wert: (p: Probe) => number) => [...proben].sort((a, b) => wert(a) - wert(b)).map((p) => p.stoff.name).join();
  const richtig = folge((p) => p.stoff.v);
  return folge((p) => -p.t) === richtig || folge((p) => p.s) === richtig ? dreiProben(rng) : proben;
}

interface Begruendung { lage: string; frage: string; richtig: string; falsch: Falsch[] }
const BEGRUENDUNGEN: Begruendung[] = [
  { lage: "Eine Klingel läuft unter einer Glasglocke. Man pumpt die Luft heraus, und sie wird immer leiser.", frage: "Wie erklärt das Teilchenmodell das?",
    richtig: "Es gibt immer weniger Teilchen, die den Stoß weitergeben.",
    falsch: [{ text: "Die Klingel schwingt ohne Luft viel schwächer als vorher.", grund: "Die Klingel schwingt weiter. Es geht darum, was zwischen Klingel und Glas passiert." }, { text: "Die Glasglocke wird beim Pumpen für Schall undurchlässig.", grund: "Das Glas bleibt gleich. Was ändert sich im Inneren der Glocke?" }, { text: "Der Schall wird mit der Luft aus der Glocke hinausgepumpt.", grund: "Schall ist kein Stoff, den man abpumpen kann." }] },
  { lage: "Zwei Personen auf dem Mond können sich nur über Funk unterhalten, auch wenn sie dicht beieinander stehen.", frage: "Warum hören sie einander nicht direkt?",
    richtig: "Zwischen ihnen sind kaum Teilchen, die den Stoß weitergeben.",
    falsch: [{ text: "Die Schwerkraft auf dem Mond ist zu klein für den Schall.", grund: "Schall wird durch Stöße zwischen Teilchen weitergegeben, nicht durch die Schwerkraft." }, { text: "Ihre Stimmbänder können ohne Luftdruck nicht schwingen.", grund: "Im Helm haben sie Luft und können sprechen. Was liegt zwischen den Helmen?" }, { text: "Der Schall ist auf dem Mond so schnell, dass man ihn verpasst.", grund: "Ohne Stoff kommt überhaupt kein Schall an." }] },
  { lage: "Ein Teilchen der Luft befindet sich direkt vor einem Lautsprecher, der Musik abspielt.", frage: "Kommt dieses Teilchen bis zu deinem Ohr?",
    richtig: "Nein, es schwingt hin und her und stößt nur seine Nachbarn an.",
    falsch: [{ text: "Ja, es fliegt zusammen mit der Musik den ganzen Weg bis zu deinem Ohr.", grund: "Dann würde vor dem Lautsprecher ein starker Wind wehen." }, { text: "Nein, es bleibt völlig in Ruhe.", grund: "Ohne Bewegung würde das Teilchen keinen Stoß weitergeben." }, { text: "Ja, aber erst einige Sekunden nach dem Ton.", grund: "Das Teilchen wandert nicht zum Ohr, es gibt nur den Stoß weiter." }] },
  { lage: "Ein Klopfen an einer langen Stahlschiene kommt schneller an als derselbe Ton durch die Luft.", frage: "Wie erklärt das Teilchenmodell das?",
    richtig: "Die Teilchen sind fest und eng gebunden und geben den Stoß rasch weiter.",
    falsch: [{ text: "Die Teilchen im Stahl fliegen schneller durch die Schiene als in der Luft.", grund: "Die Teilchen wandern nicht durch die Schiene. Sie schwingen nur um ihren Platz." }, { text: "Stahl ist schwer und reißt den Schall mit sich fort.", grund: "Ein schwererer Stoff zieht den Schall nicht mit." }, { text: "In der Schiene muss der Schall keinen Stoff mehr durchqueren.", grund: "Auch Stahl besteht aus Teilchen, die den Stoß weitergeben." }] },
  { lage: "Zwei Kinder spielen mit einem Dosentelefon. Die Schnur ist straff gespannt und das Flüstern kommt an.", frage: "Wie gelangt der Schall zur anderen Dose?",
    richtig: "Die Teilchen der Schnur geben die Schwingung an ihre Nachbarn weiter.",
    falsch: [{ text: "Die Luft in der Schnur strömt von Dose zu Dose.", grund: "Die Schnur ist kein Schlauch. Was schwingt entlang der Schnur?" }, { text: "Die Schnur leitet elektrischen Strom, der den Ton bis zur anderen Dose trägt.", grund: "Beim Dosentelefon fließt kein Strom." }, { text: "Der Schall fliegt außen neben der Schnur entlang.", grund: "Bei lockerer Schnur klappt es nicht. Woran liegt das?" }] },
  { lage: "Man legt ein Ohr auf eine Eisenbahnschiene und hört einen Zug, der noch weit entfernt ist.", frage: "Warum geht das?",
    richtig: "Die Schiene ist ein Stoff, in dem Teilchen den Stoß weit weitergeben.",
    falsch: [{ text: "Die Schiene saugt den Schall aus der Luft an.", grund: "Stoffe saugen keinen Schall an. Wo entsteht die Schwingung?" }, { text: "Der Zug schickt Teilchen durch die ganze Schiene, bis sie am Ohr ankommen.", grund: "Kein Teilchen legt den ganzen Weg zurück." }, { text: "Der Schall ist in der Schiene lauter als an der Quelle.", grund: "Unterwegs wird Schall nicht lauter. Wie gelangt er durch die Schiene?" }] },
  { lage: "Eine Taucherin hört unter Wasser das Motorboot, das weit entfernt fährt.", frage: "Wie kommt das Geräusch zu ihr?",
    richtig: "Die Wasserteilchen geben die Schwingung an die Nachbarn weiter.",
    falsch: [{ text: "Das Wasser strömt vom Boot bis zur Taucherin und trägt den Ton mit.", grund: "Ein Strom dorthin wäre nicht nötig. Was geben die Teilchen weiter?" }, { text: "Der Schall läuft nur durch die Luft und springt dann ins Wasser.", grund: "Das Geräusch kommt auch unter Wasser an. Welche Teilchen sind dort?" }, { text: "Die Luftblasen der Taucherin leiten den Ton.", grund: "Auch ohne Luftblasen hört man das Boot." }] },
  { lage: "Vor einem lauten Lautsprecher zittert eine Kerzenflamme hin und her, weht aber nicht weg.", frage: "Was zeigt das über die Luft?",
    richtig: "Die Luft schwingt hin und her, sie strömt nicht insgesamt weg.",
    falsch: [{ text: "Die Luft strömt ständig vom Lautsprecher weg und nimmt dabei den Ton mit.", grund: "Dann würde die Flamme dauerhaft in eine Richtung wehen." }, { text: "Die Flamme zittert durch das Licht des Lautsprechers.", grund: "Ein Lautsprecher sendet Schall aus, kein Licht." }, { text: "Die Luft bleibt völlig in Ruhe.", grund: "Dann würde die Flamme nicht zittern." }] },
  { lage: "Ein Lautsprecher wird lauter gestellt, ohne den Ton zu ändern.", frage: "Was ändert sich an den Verdichtungen und Verdünnungen der Luft?",
    richtig: "Verdichtungen werden dichter, Verdünnungen dünner.",
    falsch: [{ text: "Die Teilchen fliegen schneller bis zum Ohr.", grund: "Die Teilchen fliegen nicht bis zum Ohr. Wie stark schwingen sie?" }, { text: "Die Schallgeschwindigkeit in der Luft wird größer.", grund: "Die Schallgeschwindigkeit hängt vom Stoff ab, nicht von der Lautstärke." }, { text: "Es gibt nur noch Verdichtungen, keine Verdünnungen.", grund: "Wo Teilchen zusammenrücken, fehlen sie anderswo." }] },
];

/** Teilchenbild: Verdichtungen bei c, c + 8, c + 16, Verdünnungen dazwischen; vier dieser Stellen sind markiert (Pfeile 1 bis 4) */
function teilchenbild(rng: Rng): { bild: Content; dicht: boolean[] } {
  const P = 8, breite = 26;
  const c = pick(rng, [3, 3.5, 4, 4.5, 5, 5.5]);
  const items: Extract<Content, { t: "figure" }>["items"] = [];
  items.push({ k: "polygon", points: [[0, 2], [1, 2], [2, 1], [2, 6], [1, 5], [0, 5]], fill: true });
  const amp = (0.75 * P) / (2 * Math.PI);
  for (let reihe = 0; reihe < 5; reihe++) {
    const versatz = (reihe % 2) * 0.3;
    for (let u = 0; u < 34; u++) {
      const start = c - 3 * P / 4 + u * 0.75 + versatz;
      const x = start - amp * Math.sin((2 * Math.PI * (start - c)) / P);
      if (x < 2.5 || x > breite - 0.5) continue;
      items.push({ k: "circle", center: [rund(x, 4), rund(1.4 + reihe * 1.05 + 0.15 * ((u + reihe) % 3 - 1), 4)], r: 0.17, fill: true });
    }
  }
  // fünf mögliche Stellen (abwechselnd dicht und dünn), vier davon bekommen von links nach rechts die Nummern 1 bis 4
  const stellen = sample(rng, [0, 1, 2, 3, 4], 4).sort((x, y) => x - y);
  stellen.forEach((m, i) => {
    const x = c + (m * P) / 2;
    items.push({ k: "segment", from: [x, 7.6], to: [x, 6.6], arrow: true }, { k: "text", at: [x, 8.3], text: String(i + 1) });
  });
  return { bild: { t: "figure", width: breite, height: 9, items }, dicht: stellen.map((m) => m % 2 === 0) };
}

function ausbreitung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const zeilen = vierAussagen(rng);
    return {
      context: "Schallausbreitung",
      intro: intro("Prüfe die Aussagen zur Ausbreitung von Schall."),
      steps: [step("Entscheide bei jeder Aussage, ob sie stimmt.",
        [tabelle(["Aussage", "Urteil"], zeilen.map((a) => [[a.text], [feld(["stimmt", "stimmt nicht"], a.stimmt ? "stimmt" : "stimmt nicht", () => a.grund)]]))],
        "Stelle dir die Teilchen zwischen Quelle und Ohr vor und prüfe an Beispielen aus dem Alltag, ob die Aussage passt.",
        zeilen.map((a) => `${a.stimmt ? "Stimmt" : "Stimmt nicht"}: ${a.text}`).join("\n"))],
    };
  }
  if (level === 2) {
    const proben = dreiProben(rng);
    const namen = ["A", "B", "C"];
    const folge = proben.map((p, i) => ({ ...p, name: `Probe ${namen[i]}` })).sort((a, b) => a.stoff.v - b.stoff.v);
    const x = pick(rng, folge);
    const v = rund((x.s / x.t) * 1000, 4);
    const andere = sample(rng, STOFFE.filter((m) => m.name !== x.stoff.name), 3);
    return {
      context: "Stoffe bestimmen",
      intro: [
        { t: "text", parts: ["In drei Proben wird gemessen, wie lange der Schall von einem Sensor zum anderen braucht."] },
        tabelle(["Probe", "Strecke in $\\mathsf{m}$", "Laufzeit in $\\mathsf{ms}$"], proben.map((p, i) => [[`Probe ${namen[i]}`], [z(p.s)], [z(p.t)]]), true),
      ],
      steps: [
        step("Ordne die Proben nach der Schallgeschwindigkeit.",
          [ordnen(rng, folge.map((p) => p.name), "vom langsamsten zum schnellsten Schall")],
          "Die Strecken sind verschieden lang. Wie weit kommt der Schall in jeder Probe in derselben Zeit?",
          `${folge.map((p) => p.name).join(", dann ")}.\nEntscheidend ist die Strecke je Millisekunde, nicht die Strecke oder die Zeit allein.`),
        step(`Wie schnell ist der Schall in ${x.name}?`,
          [zahlZeile("Schallgeschwindigkeit: ", zahlGap(v, { unit: "m/s", relTolerance: 0.02, decimal: true, fehler: [
            { wert: rund(x.s / x.t, 4), frage: "Die Laufzeit steht in Millisekunden. Wie viele Sekunden sind das?" },
            { wert: rund(x.t / 1000 / x.s, 4), frage: "Prüfe die Einheit: Was musst du durch was teilen, damit Meter pro Sekunde herauskommt?" },
          ] }))],
          "Rechne die Laufzeit zuerst in Sekunden um. Teile dann die Strecke durch diese Zeit.",
          `$v = \\frac{s}{t}$ mit $t = ${z(x.t).replace(",", "{,}")}$ Millisekunden ergibt etwa ${mps(v)}.`),
        step(`Welcher Stoff passt zu ${x.name}?`,
          [tabelle(["Stoff", "Schallgeschwindigkeit"], STOFFE.map((m) => [[m.name], [mps(m.v)]]), true),
            wahl(rng, x.stoff.name, andere.map((m) => ({ text: m.name, grund: "Vergleiche den Tabellenwert dieses Stoffs mit deiner Geschwindigkeit." })))],
          "Suche in der Tabelle den Wert, der deiner Geschwindigkeit am nächsten liegt.",
          `${x.name} enthält ${x.stoff.name}: etwa ${mps(x.stoff.v)}.`),
      ],
    };
  }
  const { bild, dicht } = teilchenbild(rng);
  const gesucht = rng() < 0.5;
  const wort = gesucht ? "Verdichtung" : "Verdünnung";
  const namen = dicht.map((_, i) => `Pfeil ${i + 1}`);
  const richtig = dicht.flatMap((d, i) => (d === gesucht ? [i] : []));
  const b = pick(rng, BEGRUENDUNGEN);
  return {
    context: "Teilchenmodell",
    intro: [{ t: "text", parts: ["Das Bild zeigt Luftteilchen vor einem Lautsprecher in einem Augenblick."] }, bild],
    steps: [
      step(`Welche Pfeile zeigen auf eine ${wort}? Tippe alle an.`,
        [mehrfach(namen, richtig, dicht.map((d) => (d === gesucht
          ? `Ein Pfeil auf eine ${wort} fehlt noch. Schau dir jede Stelle an.`
          : gesucht ? "Liegen die Teilchen dort wirklich dicht zusammen?" : "Liegen die Teilchen dort wirklich weit auseinander?")))],
        "Vergleiche an den Pfeilen, wie eng die Punkte nebeneinander liegen.",
        dicht.map((d, i) => `Pfeil ${i + 1}: ${d ? "Verdichtung" : "Verdünnung"}`).join("\n")),
      step(`${b.lage}\n${b.frage}`,
        [wahl(rng, b.richtig, b.falsch)],
        "Beschreibe, was die einzelnen Teilchen tun und was von Teilchen zu Teilchen weitergegeben wird.",
        b.richtig),
    ],
  };
}
export const akusAusbreitung: BlockDef = block("akus-ausbreitung", ausbreitung, { 2: "wtr" });

// ---------------------------------------------------------------------------

const V_LUFT = 343;

function schallRechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const s = pick(rng, [
      { k: "Gewitter", tt: "Du siehst einen Blitz und hörst den Donner", ts: [3, 4, 5, 6, 7, 8, 9, 12], wo: "Wie weit ist der Blitz entfernt?" },
      { k: "Feuerwerk", tt: "Du siehst eine Rakete platzen und hörst den Knall", ts: [0.8, 1.2, 1.5, 2, 2.4, 3], wo: "Wie weit ist die Rakete entfernt?" },
      { k: "Startschuss", tt: "Beim Sportfest siehst du das Mündungsfeuer der Startpistole und hörst den Knall", ts: [0.2, 0.3, 0.4, 0.5, 0.6], wo: "Wie weit ist die Startpistole entfernt?" },
      { k: "Baustelle", tt: "Du siehst, wie ein Hammer auf einen Pfosten trifft, und hörst den Schlag", ts: [0.4, 0.6, 0.8, 1, 1.2, 1.4], wo: "Wie weit ist der Pfosten entfernt?" },
    ]);
    const t = pick(rng, s.ts);
    return rechne({
      kontext: s.k, aufgabe: `${s.tt} ${zg(t, "s")} später. Die Schallgeschwindigkeit ist ${mps(V_LUFT)}, das Licht braucht praktisch keine Zeit. ${s.wo}`,
      gegeben: [G("v", "Schallgeschwindigkeit", V_LUFT, "m/s"), G("t", "Zeit", t, "s")], gesucht: ["s", "Entfernung", "m", { units: ["m", "km", "s", "m/s"] }],
      formel: F("s = v · t", "v*t", ["s", "v", "t"], [{ gleichung: "s = v : t", grund: "Je länger der Schall unterwegs ist, desto weiter ist er gekommen. Passt das zu einem Bruch mit t im Nenner?" }, { gleichung: "s = t : v", grund: "Prüfe die Einheit: Sekunden durch Meter pro Sekunde ergeben keine Strecke." }, { gleichung: "s = v · t : 2", grund: "Teilen durch 2 braucht man nur, wenn der Schall hin und zurück läuft. Hier läuft er nur einmal." }]),
      antwort: "Die Entfernung beträgt {wert}.",
      antwortsatz: false,
    }, 1, rng);
  }
  if (level === 2) {
    const s = pick(rng, [
      { k: "Felswand", was: "Du klatschst vor einer Felswand in die Hände.", ds: [85, 120, 170, 200, 255] },
      { k: "Hauswand", was: "Du rufst vor einer großen Hauswand.", ds: [34, 51, 68, 86] },
      { k: "Staumauer", was: "Ein Ruf ertönt vor einer Staumauer.", ds: [260, 300, 340, 420] },
      { k: "Tunnelwand", was: "Eine Hupe ertönt vor der Wand am Ende eines Tunnels.", ds: [120, 180, 240, 290] },
    ]);
    const d = pick(rng, s.ds);
    /** Formelschritt mit eigenem Lösungsweg zum doppelten Weg */
    const mitEchoweg = (g: Gen, formel: string): Gen => ({ ...g, steps: g.steps.map((st0) => (st0.instruction.startsWith("Welche Formel")
      ? { ...st0, explanation: `Der Schall läuft zur Wand und wieder zurück, in der Zeit $t$ also die Strecke $2 \\cdot d$.\nDaraus folgt ${formel}.` }
      : st0)) });
    const tippEcho = "Welchen Weg legt der Schall bis zum Echo zurück?";
    if (rng() < 0.5) {
      const t = rund((2 * d) / V_LUFT, 3);
      return mitEchoweg(rechne({
        kontext: s.k, aufgabe: `${s.was} Das Echo ist ${zg(t, "s")} später zu hören. Die Schallgeschwindigkeit ist ${mps(V_LUFT)}. Wie weit ist die Wand entfernt?`,
        gegeben: [G("v", "Schallgeschwindigkeit", V_LUFT, "m/s"), G("t", "Echozeit", t, "s")], gesucht: ["d", "Abstand zur Wand", "m", { units: ["m", "km", "s", "m/s"] }],
        formel: F("d = v · t : 2", "v*t/2", ["d", "v", "t"], [{ gleichung: "d = v · t", grund: "Der Schall läuft zur Wand und wieder zurück. Welchen Weg legt er in der Zeit t zurück?" }, { gleichung: "d = v · t · 2", grund: "Der Weg hin und zurück ist schon die ganze Strecke. Wird der Abstand dann größer oder kleiner?" }, { gleichung: "d = v · t : (2 · v)", grund: "Dann kürzt sich v heraus, und die Schallgeschwindigkeit spielt keine Rolle. Kann das sein?" }], undefined, tippEcho),
        antwort: "Die Wand ist {wert} entfernt.",
      }, 2, rng), "$d = \\frac{v \\cdot t}{2}$");
    }
    return mitEchoweg(rechne({
      kontext: s.k, aufgabe: `${s.was} Die Wand ist ${zg(d, "m")} entfernt, die Schallgeschwindigkeit ist ${mps(V_LUFT)}. Nach welcher Zeit ist das Echo zu hören?`,
      gegeben: [G("v", "Schallgeschwindigkeit", V_LUFT, "m/s"), G("d", "Abstand zur Wand", d, "m")], gesucht: ["t", "Echozeit", "s", { units: ["s", "ms", "m", "m/s"] }],
      formel: F("t = 2 · d : v", "2*d/v", ["t", "d", "v"], [{ gleichung: "t = d : v", grund: "Der Schall muss zur Wand und zurück. Welche Strecke ist das?" }, { gleichung: "t = d : (2 · v)", grund: "Der Weg hin und zurück ist länger als der Abstand, nicht kürzer." }, { gleichung: "t = 2 · v : d", grund: "Bei weiter entfernter Wand muss die Zeit größer werden. Passt das zu d im Nenner?" }], undefined, tippEcho),
      antwort: "Das Echo ist nach {wert} zu hören.",
    }, 2, rng), "$t = \\frac{2 \\cdot d}{v}$");
  }
  if (rng() < 0.5) {
    const szene = pick(rng, [
      { k: "Gewitter", temps: [10, 15, 25, 30], satz: (dauerT: string) => `Du siehst einen Blitz und hörst den Donner ${dauerT} später.` },
      { k: "Steinbruch", temps: [-10, -5, 5, 10, 15, 25, 30], satz: (dauerT: string) => `In einem Steinbruch siehst du eine Sprengung und hörst den Knall ${dauerT} später.` },
      { k: "Wintertag", temps: [-10, -5, 5], satz: (dauerT: string) => `Am anderen Ufer eines Sees siehst du den Rauch eines Böllers und hörst den Knall ${dauerT} später.` },
    ]);
    const temp = pick(rng, szene.temps);
    const t = pick(rng, [3, 4, 5, 6, 8]);
    const v = rund(331 + 0.6 * temp, 6);
    const s = rund(v * t, 6);
    return {
      context: `Temperatur, ${szene.k}`,
      intro: intro(`Bei 0 °C ist Schall in Luft etwa ${mps(331)} schnell, je Grad wärmer um ${mps(0.6)} schneller. Es sind ${z(temp)} °C. ${szene.satz(zg(t, "s"))}`),
      steps: [
        step(`Wie schnell ist der Schall bei ${z(temp)} °C?`,
          [zahlZeile("Schallgeschwindigkeit: ", zahlGap(v, { unit: "m/s", tolerance: 0.51, decimal: true, fehler: [{ wert: rund(331 - 0.6 * temp, 6), frage: "Wird der Schall in wärmerer Luft schneller oder langsamer? Prüfe das Vorzeichen." }, { wert: 331, frage: "Das ist der Wert bei 0 °C. Wie ändert er sich bei deiner Temperatur?" }] }))],
          "Rechne den Zuwachs je Grad mal der Temperatur aus und zähle ihn zu 331 dazu. Bei Minusgraden ist er negativ.",
          `$v = 331 + 0{,}6 \\cdot ${temp < 0 ? `(-${-temp})` : temp} = ${z(v).replace(",", "{,}")}$, also ${mps(v)}.`),
        step("Wie weit ist die Quelle des Geräuschs entfernt?",
          [zahlZeile("Entfernung: ", zahlGap(rund(s, 4), { unit: "m", relTolerance: 0.003, decimal: true, fehler: [{ wert: rund(343 * t, 4), frage: "Du hast den Wert bei 20 °C benutzt. Welche Temperatur gilt hier?" }, { wert: rund(v * t / 2, 4), frage: "Läuft der Schall hin und zurück oder nur einmal?" }].filter((f) => Math.abs(f.wert - s) > 0.004 * s) }))],
          "Nimm die Geschwindigkeit aus dem ersten Schritt und die gemessene Zeit.",
          `$s = v \\cdot t$ ergibt ${zg(rund(s, 4), "m")}.`),
      ],
    };
  }
  const st = pick(rng, [
    { k: "Rohrleitung", wo: "Ein Hammer schlägt an ein langes Stahlrohr", stoff: "im Stahl", vs: 5100, ds: [170, 255, 340, 510, 680, 765, 850, 1020] },
    { k: "Bahnschiene", wo: "Ein Hammer schlägt auf eine Schiene", stoff: "in der Schiene", vs: 5100, ds: [340, 510, 680, 850, 1020, 1190, 1360, 1700] },
    { k: "Taucher", wo: "Im See wird ein Signal erzeugt, das unter Wasser und über Wasser zu hören ist", stoff: "im Wasser", vs: 1480, ds: [150, 200, 300, 370, 450, 500, 600, 740] },
    { k: "Hafen", wo: "Ein Schiffshorn und ein Unterwassersignal starten gleichzeitig", stoff: "im Wasser", vs: 1480, ds: [296, 444, 592, 740, 888, 1036, 1184, 1480] },
  ]);
  const d = pick(rng, st.ds);
  const tl = Number((d / V_LUFT).toFixed(3)), tm = Number((d / st.vs).toFixed(3));
  const dt = Number((tl - tm).toFixed(3));
  return {
    context: st.k,
    intro: intro(`${st.wo}. Ein Empfänger ist ${zg(d, "m")} entfernt. Der Schall ist in der Luft ${mps(V_LUFT)} und ${st.stoff} etwa ${mps(st.vs)} schnell.`),
    steps: [
      step("Berechne beide Laufzeiten. Runde auf 3 Nachkommastellen.",
        [tabelle(["Weg des Schalls", "Laufzeit in $\\mathsf{s}$"], [
          [["durch die Luft"], [zahlGap(tl, { tolerance: 0.006, decimal: true })]],
          [[st.stoff], [zahlGap(tm, { tolerance: 0.004, decimal: true })]],
        ], true)],
        "Stelle $s = v \\cdot t$ nach der Zeit um und setze für jeden Weg seine eigene Geschwindigkeit ein.",
        `In der Luft: $t = \\frac{${d}}{${V_LUFT}} \\approx ${z(tl).replace(",", "{,}")}$\n${st.stoff}: $t = \\frac{${d}}{${st.vs}} \\approx ${z(tm).replace(",", "{,}")}$`),
      step("Um wie viel kommt das Signal durch die Luft später an?",
        [zahlZeile("Zeitunterschied: ", zahlGap(dt, { unit: "s", tolerance: 0.008, decimal: true, fehler: [{ wert: Number((tl + tm).toFixed(3)), frage: "Gefragt ist der Unterschied der beiden Zeiten. Welche Rechnung liefert ihn?" }, { wert: Number((d / (st.vs - V_LUFT)).toFixed(3)), frage: "Du hast die Geschwindigkeiten voneinander abgezogen. Ziehe stattdessen die Laufzeiten voneinander ab." }] }))],
        "Ziehe die kürzere Laufzeit von der längeren ab.",
        `$\\Delta t = ${z(tl).replace(",", "{,}")} - ${z(tm).replace(",", "{,}")} = ${z(dt).replace(",", "{,}")}$, also ${zg(dt, "s")}.`),
    ],
  };
}
export const akusSchallgeschwindigkeitRechnen: BlockDef = block("akus-schallgeschwindigkeit-rechnen", schallRechnen, { 1: "wtr", 2: "wtr", 3: "wtr" });

// ---------------------------------------------------------------------------

interface Verfahren { k: string; text: string; misst: [string, string]; nicht: [string, string][]; formel: string; falsch: { text: string; grund: string }[] }
const WOMIT = "Welche zwei Angaben brauchst du für eine Geschwindigkeit?";
const zweiPunkte = (kurz: string, text: string, wort: "Mikrofone" | "Sensoren"): Verfahren => ({
  k: kurz, text,
  misst: [`den Abstand der beiden ${wort}`, "die Zeit zwischen den beiden Signalen"],
  nicht: [[`den Abstand von der Quelle zum ersten ${wort === "Mikrofone" ? "Mikrofon" : "Sensor"}`, "Die Zeit läuft erst ab dem ersten Signal. Welche Strecke legt der Schall in dieser Zeit zurück?"], ["die Tonhöhe des Signals", `Die Tonhöhe ändert die Rechnung nicht. ${WOMIT}`]],
  formel: "$v = \\frac{s}{\\Delta t}$",
  falsch: [{ text: "$v = \\frac{2 \\cdot s}{\\Delta t}$", grund: "Der Schall läuft vom ersten zum zweiten Messpunkt nur einmal." }, { text: "$v = s \\cdot \\Delta t$", grund: "Prüfe die Einheit: Meter mal Sekunde ergibt keine Geschwindigkeit." }, { text: "$v = \\frac{\\Delta t}{s}$", grund: "Prüfe die Einheit: Sekunde durch Meter ist keine Geschwindigkeit." }],
});
const echo = (kurz: string, text: string, ziel = "den Abstand zur Wand", ablenker: [string, string] = ["die Breite der Wand", "Die Breite ändert den Weg des Schalls nicht. Welche Strecke legt er zurück?"]): Verfahren => ({
  k: kurz, text,
  misst: [ziel, "die Zeit zwischen Signal und Echo"],
  nicht: [["die Lautstärke des Echos", `Ein leiseres Echo kommt nicht später an. ${WOMIT}`], ablenker],
  formel: "$v = \\frac{2 \\cdot d}{t}$",
  falsch: [{ text: "$v = \\frac{d}{t}$", grund: "Der Schall läuft hin und zurück. Welche Strecke steckt in der Zeit t?" }, { text: "$v = \\frac{d}{2 \\cdot t}$", grund: "Der Weg hin und zurück ist länger als der Abstand." }, { text: "$v = \\frac{t}{2 \\cdot d}$", grund: "Prüfe die Einheit: Sekunde durch Meter ist keine Geschwindigkeit." }],
});
const sichtknall = (kurz: string, text: string, sicht: string, ablenker: [string, string]): Verfahren => ({
  k: kurz, text,
  misst: ["den Abstand zur Schallquelle", `die Zeit zwischen ${sicht} und dem Knall`],
  nicht: [ablenker, ["die Zeit, die das Licht braucht", "Das Licht ist auf so kurzen Strecken praktisch sofort da. Welche Zeit misst du also?"]],
  formel: "$v = \\frac{s}{t}$",
  falsch: [{ text: "$v = \\frac{2 \\cdot s}{t}$", grund: "Der Knall läuft nur von der Quelle zu dir, nicht zurück." }, { text: "$v = s \\cdot t$", grund: "Prüfe die Einheit: Meter mal Sekunde ergibt keine Geschwindigkeit." }, { text: "$v = \\frac{t}{s}$", grund: "Prüfe die Einheit: Sekunde durch Meter ist keine Geschwindigkeit." }],
});
const VERFAHREN: Verfahren[] = [
  zweiPunkte("Luft, zwei Mikrofone", "Zwei Mikrofone stehen hintereinander in der Luft, ein Messgerät startet beim ersten und stoppt beim zweiten Signal.", "Mikrofone"),
  zweiPunkte("Stahlstange", "Ein Schlag auf das Ende einer Stahlstange wird von zwei Sensoren an der Stange nacheinander aufgenommen.", "Sensoren"),
  zweiPunkte("Wasserrohr", "In einem mit Wasser gefüllten Rohr nehmen zwei Unterwassermikrofone nacheinander denselben Knack auf.", "Mikrofone"),
  echo("Echo in der Turnhalle", "Jemand klatscht in einer Turnhalle, ein Mikrofon daneben zeichnet das Klatschen und das Echo von der Stirnwand auf."),
  echo("Echo an der Felswand", "Vor einer Felswand wird ein Ruf und sein Echo mit einem Mikrofon aufgezeichnet."),
  sichtknall("Startschuss", "Ein Helfer auf dem Sportplatz sieht den Rauch der Startpistole und stoppt, wann der Knall bei ihm ankommt.", "dem sichtbaren Rauch", ["die Höhe der Rauchwolke", `Die Wolke ändert nichts an der Laufzeit des Schalls. ${WOMIT}`]),
  sichtknall("Trommelschlag", "Am anderen Ende einer langen Wiese schlägt jemand auf eine große Trommel. Du siehst den Schlag und hörst ihn später.", "dem sichtbaren Schlag", ["den Durchmesser der Trommel", `Die Größe der Trommel ändert nicht, wie weit der Schall läuft. ${WOMIT}`]),
  sichtknall("Holzschlag", "Jemand schlägt weit entfernt zwei Bretter zusammen. Du siehst den Schlag und hörst ihn später.", "dem sichtbaren Schlag", ["die Länge der Bretter", `Die Länge der Bretter ändert nicht, wie weit der Schall läuft. ${WOMIT}`]),
  zweiPunkte("Holzbalken", "Ein Schlag auf die Stirnseite eines langen Holzbalkens wird von zwei Sensoren im Holz nacheinander aufgenommen.", "Sensoren"),
  zweiPunkte("Eisenbahnschiene", "An einer stillgelegten Schiene nehmen zwei Sensoren nacheinander einen Hammerschlag auf.", "Sensoren"),
  zweiPunkte("Aluminiumstab", "Ein langer Stab aus Aluminium wird am Ende angeschlagen, zwei Sensoren an ihm nehmen das Signal auf.", "Sensoren"),
  zweiPunkte("Schwimmbecken", "In einem langen Schwimmbecken nehmen zwei Unterwassermikrofone nacheinander denselben Schlag auf.", "Mikrofone"),
  zweiPunkte("Flur", "In einem langen Flur stehen zwei Mikrofone hintereinander, davor wird eine Klappe zugeschlagen.", "Mikrofone"),
  zweiPunkte("Gartenschlauch", "In die Enden eines langen, ausgelegten Schlauchs sind zwei Mikrofone gesteckt, ein Knack läuft hindurch.", "Mikrofone"),
  zweiPunkte("Gestein", "Nach einem Hammerschlag auf den Fels nehmen zwei Sensoren auf dem Gestein die Erschütterung nacheinander auf.", "Sensoren"),
  echo("Echo an der Hauswand", "Auf einem leeren Parkplatz wird vor einer großen Hauswand einmal laut geklatscht und das Echo aufgezeichnet."),
  echo("Echo im Steinbruch", "Im Steinbruch wird gegenüber einer steilen Wand ein Signalhorn kurz angeblasen und das Echo aufgezeichnet."),
  echo("Echo in der Unterführung", "Am Eingang einer geschlossenen Unterführung schlägt jemand zwei Hölzer zusammen, ein Mikrofon nimmt Schlag und Echo auf."),
  echo("Echolot", "Ein Schiff liegt über einer Stelle mit bekannter Tiefe, sendet ein Signal nach unten und empfängt das Echo vom Grund.", "die Wassertiefe", ["die Länge des Schiffs", "Die Länge des Schiffs ändert den Weg des Schalls nicht. Wohin läuft das Signal?"]),
  echo("Echo im Rohr", "In ein langes, am Ende verschlossenes Rohr wird geklopft, ein Mikrofon am Anfang nimmt das Klopfen und sein Echo auf.", "die Länge des Rohrs", ["den Durchmesser des Rohrs", "Der Durchmesser ändert den Weg des Schalls nicht. Welche Strecke legt er zurück?"]),
  sichtknall("Feuerwerk", "Von einer Feuerwerksrakete ist bekannt, wie weit entfernt sie platzt. Du siehst den Blitz und hörst später den Knall.", "dem sichtbaren Blitz", ["die Farbe der Rakete", `Die Farbe hat mit der Laufzeit des Schalls nichts zu tun. ${WOMIT}`]),
  sichtknall("Blitz und Donner", "Ein Blitz schlägt in einen Sendemast ein, dessen Entfernung auf der Karte abzulesen ist. Danach hörst du den Donner.", "dem sichtbaren Blitz", ["die Höhe des Sendemasts", `Die Höhe des Masts ist hier nicht die Laufstrecke. ${WOMIT}`]),
  sichtknall("Böllerschuss", "Beim Stadtfest wird auf einem fernen Hügel eine Kanone abgefeuert. Du siehst den Mündungsblitz und hörst dann den Knall.", "dem sichtbaren Mündungsblitz", ["die Größe der Kanone", `Die Größe der Kanone ändert nicht, wie weit der Schall läuft. ${WOMIT}`]),
  sichtknall("Ramme", "Auf einer fernen Baustelle schlägt eine Ramme auf einen Pfahl. Du siehst den Aufprall und hörst ihn später.", "dem sichtbaren Aufprall", ["die Masse der Ramme", `Die Masse ändert nicht, wie weit der Schall läuft. ${WOMIT}`]),
];

interface Medium2 { k: string; aufbau: string; quelle: string; v: number; vText: string; ss: number[]; res: number[] }
const MIKRO: Medium2[] = [
  { k: "Luft", aufbau: "in der Luft", quelle: "Vor dem ersten Sensor einen kurzen Knall erzeugen.", v: 343, vText: "343", ss: [1, 1.5, 2, 2.5, 3, 4], res: [0.05, 0.1] },
  { k: "Stahlstange", aufbau: "an einer langen Stahlstange", quelle: "Mit einem Hammer auf das Stangenende beim ersten Sensor schlagen.", v: 5100, vText: "5100", ss: [1, 2, 3, 4], res: [0.005, 0.01] },
  { k: "Wasserrohr", aufbau: "in einem mit Wasser gefüllten Rohr", quelle: "Am Rohranfang vor dem ersten Sensor klopfen.", v: 1480, vText: "1480", ss: [1, 2, 3, 4], res: [0.01, 0.02] },
];

function schallVerfahren(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const v = pick(rng, VERFAHREN);
    const optionen = shuffled(rng, [...v.misst, ...v.nicht.map((n) => n[0])]);
    return {
      context: v.k,
      intro: intro(`${v.text} So soll die Schallgeschwindigkeit bestimmt werden.`),
      steps: [
        step("Welche Größen musst du messen? Tippe alle an.",
          [mehrfach(optionen, v.misst.map((m) => optionen.indexOf(m)), optionen.map((o) => v.nicht.find((n) => n[0] === o)?.[1] ?? `Es fehlt noch eine Angabe. ${WOMIT}`))],
          "Eine Geschwindigkeit braucht eine Strecke und eine Zeit. Welche sind es hier?",
          `Du misst ${v.misst[0]} und ${v.misst[1]}.`),
        step("Mit welcher Formel wertest du die Messung aus?",
          [wahl(rng, v.formel, v.falsch)],
          "Überlege, welchen Weg der Schall in der gemessenen Zeit zurücklegt.",
          `Ausgewertet wird mit ${v.formel}.`),
      ],
    };
  }
  if (level === 2) {
    const m = pick(rng, MIKRO);
    const s = pick(rng, m.ss);
    const res = pick(rng, m.res);
    const prozent = pick(rng, [1, 2]);
    const dtMs = rund((s / m.v) * 1000, 3);
    const tmin = rund(res * (100 / prozent), 3);
    const smin = rund((m.v * tmin) / 1000, 3);
    return {
      context: `Aufbau ${m.k}`,
      intro: intro(`Du planst eine Messung der Schallgeschwindigkeit ${m.aufbau} mit zwei Sensoren und einem Messsystem. Erwartet werden etwa ${mps(m.v)}.`),
      steps: [
        step("Bringe die Schritte in die richtige Reihenfolge.",
          [ordnen(rng, [
            // reiner Text mit geschütztem Leerzeichen: gesetzte Formeln verlieren in langen Kärtchen die Abstände
            `Zwei Sensoren im Abstand von ${z(s)}\u00a0m befestigen und den Abstand mit dem Maßband prüfen.`,
            m.quelle,
            "Die Zeit zwischen beiden Signalen am Messsystem ablesen.",
            "Den Abstand durch die Zeit teilen.",
            "Das Ergebnis mit dem erwarteten Wert vergleichen.",
          ], "vom Aufbau bis zur Auswertung")],
          "Erst steht der Aufbau, dann wird der Schall erzeugt, gemessen und ausgewertet.",
          "Aufbauen und Abstand messen, Schall erzeugen, Zeit ablesen, teilen, vergleichen."),
        step(`Welche Zeit erwartest du zwischen den Signalen bei ${zg(s, "m")} Abstand? Gib sie in Millisekunden an.`,
          [zahlZeile("Erwartete Zeit: ", zahlGap(dtMs, { unit: "ms", relTolerance: 0.02, decimal: true, fehler: [{ wert: rund(s / m.v, 3), frage: "Das sind Sekunden. Wie viele Millisekunden hat eine Sekunde?" }, { wert: rund((2 * s / m.v) * 1000, 3), frage: "Läuft der Schall hier hin und zurück?" }] }))],
          "Die Zeit ist der Weg geteilt durch die Geschwindigkeit. Rechne danach von Sekunden in Millisekunden um.",
          `$t = \\frac{${z(s).replace(",", "{,}")}}{${m.v}}$ Sekunden, also etwa ${zg(dtMs, "ms")}.`),
        step(`Das Messsystem ist auf ${zg(res, "ms")} genau. Die Zeit soll höchstens um ${prozent} % unsicher sein. Wie groß muss der Abstand mindestens sein?`,
          [zahlZeile("Mindestabstand: ", zahlGap(smin, { unit: "m", relTolerance: 0.02, decimal: true, fehler: [{ wert: rund((m.v * res) / 1000, 3), frage: `Die Zeit muss so lang sein, dass die Genauigkeit des Messsystems nur ${prozent} % davon ausmacht. Wie lang ist das?` }, { wert: rund(smin * 1000, 3), frage: "Prüfe die Einheit der Zeit: Die Geschwindigkeit ist je Sekunde angegeben." }] }))],
          `Die Genauigkeit soll höchstens ${prozent} Hundertstel der gemessenen Zeit sein. Bestimme zuerst die kleinste passende Zeit, dann den Weg.`,
          `${zg(res, "ms")} sind ${prozent} % von ${zg(tmin, "ms")}.\nIn dieser Zeit läuft der Schall ${zg(smin, "m")}.`),
      ],
    };
  }
  // Laufzeiten bis 1,2 s: Der Anfasser der Ursprungsgeraden liegt bei t = 1 s im Diagramm.
  // Dazu passen nur lange Strecken: Luft im Freien, See und Meer, seismische Messungen im Gestein.
  const xs = [0.2, 0.4, 0.6, 0.8, 1, 1.2];
  const sz = pick(rng, [
    { k: "Feld", t: "Auf freiem Feld stehen Mikrofone in verschiedenen Abständen zu einer Sirene, die kurz ertönt.", v: 343 },
    { k: "Frosttag", t: "An einem Frosttag stehen Mikrofone in verschiedenen Abständen zu einem Böller auf freiem Feld.", v: 331 },
    { k: "See", t: "In einem großen See nehmen Unterwassermikrofone in verschiedenen Abständen ein Signal auf.", v: 1480 },
    { k: "Meer", t: "Im Meer nehmen Unterwassermikrofone in verschiedenen Abständen das Signal eines Forschungsschiffs auf.", v: 1520 },
    { k: "Granit", t: "Bei einer seismischen Messung nehmen Sensoren auf Granit in verschiedenen Abständen die Erschütterung einer Sprengung auf.", v: 4800 },
    { k: "Sandstein", t: "Bei einer seismischen Messung nehmen Sensoren auf Sandstein in verschiedenen Abständen die Erschütterung einer Sprengung auf.", v: 2800 },
  ]);
  const m = messreihe({
    aufgabe: `${sz.t} Zu jeder Laufzeit ist der Abstand aufgeschrieben. Bestimme die Schallgeschwindigkeit aus der Messreihe.`,
    stufe: 3, x: { symbol: "t", name: "Zeit", einheit: "s" }, y: { symbol: "s", name: "Abstand", einheit: "m" },
    xs, modell: "proportional", params: [sz.v], rauschen: 0.035, punkteSelbst: 3,
    steigung: { einheit: "m/s", units: ["m/s", "m/s²", "m", "s"], symbol: "v" },
    deutung: { frage: "Was bedeutet die Steigung der Ausgleichsgeraden?", richtig: "Sie ist die Schallgeschwindigkeit in diesem Stoff.", falsch: [
      { text: "Sie ist die Zeit, die der Schall für einen Meter braucht.", grund: "Die Steigung ist Abstand durch Zeit. Welche Einheit hat sie?" },
      { text: "Sie ist der größte Abstand, den der Schall in diesem Versuch erreicht.", grund: "Ein Abstand ist ein einzelner Messwert. Die Steigung vergleicht zwei Größen." },
      { text: "Sie ist die Lautstärke des Signals an den Messgeräten.", grund: "In das Diagramm gehen nur Zeit und Abstand ein." },
    ] },
  }, rng);
  // nur das Messverfahren: die Frage nach der Art des Zusammenhangs entfällt im ersten Schritt
  const [erster, ...rest] = m.steps;
  const punkte = {
    ...erster!,
    instruction: erster!.instruction.replace(" Welcher Zusammenhang passt zu den Messpunkten?", ""),
    content: erster!.content.filter((c) => c.t !== "choice"),
    explanation: erster!.explanation!.slice(0, erster!.explanation!.indexOf("). ") + 2),
  };
  return { context: sz.k, intro: m.intro, steps: [punkte, ...rest] };
}
export const akusSchallgeschwindigkeitVerfahren: BlockDef = block("akus-schallgeschwindigkeit-verfahren", schallVerfahren, { 2: "wtr", 3: "wtr" });

// ===========================================================================
// 4.6 Die Lautstärke

/** `zuHoch`/`zuTief`: Rückmeldung, wenn der gewählte Pegel über oder unter dem richtigen liegt */
interface Geraeusch { name: string; pegel: number; zuHoch: string; zuTief: string }
const GERAEUSCHE: Geraeusch[] = [
  { name: "raschelnde Blätter", pegel: 20, zuHoch: "Blätter rascheln so leise, dass man sie nur hört, wenn es sonst still ist.", zuTief: "Ein Rascheln ist leise, aber noch zu hören." },
  { name: "ruhiges Schlafzimmer nachts", pegel: 25, zuHoch: "Nachts ist es dort viel stiller als bei einem Gespräch.", zuTief: "Ganz ohne Geräusch ist auch ein Schlafzimmer nicht." },
  { name: "Flüstern", pegel: 35, zuHoch: "Flüstern ist viel leiser als ein normales Gespräch.", zuTief: "Ein Flüstern verstehst du besser als ein Rascheln von Blättern." },
  { name: "normales Gespräch", pegel: 60, zuHoch: "Ein Gespräch ist viel leiser als eine Säge oder ein Konzert.", zuTief: "Ein Gespräch ist deutlich lauter als ein Flüstern." },
  { name: "Staubsauger", pegel: 70, zuHoch: "Ein Staubsauger ist viel leiser als eine Kreissäge neben dir.", zuTief: "Neben einem Staubsauger musst du lauter sprechen. Er ist viel lauter als ein Flüstern." },
  { name: "Straße mit viel Verkehr", pegel: 80, zuHoch: "Eine Straße ist viel leiser als die Musik vor der Bühne.", zuTief: "An einer Straße mit viel Verkehr versteht man sich schlechter als in einem ruhigen Raum." },
  { name: "Presslufthammer in 10 m Entfernung", pegel: 90, zuHoch: "In 10 m Abstand ist er leiser als die Musik direkt vor der Bühne.", zuTief: "Ein Presslufthammer ist auch in 10 m Abstand viel lauter als ein Gespräch." },
  { name: "Kreissäge in der Nähe", pegel: 100, zuHoch: "Ein Düsentriebwerk ist noch viel lauter als eine Säge.", zuTief: "Eine Kreissäge neben dir ist viel lauter als ein Staubsauger." },
  { name: "Rockkonzert vor der Bühne", pegel: 110, zuHoch: "Ein Düsentriebwerk in der Nähe ist noch lauter als ein Konzert.", zuTief: "Vor der Bühne ist es viel lauter als neben einer Straße." },
  { name: "Düsentriebwerk in der Nähe", pegel: 135, zuHoch: "Lauter als ein Triebwerk in der Nähe ist hier nichts.", zuTief: "Ein Triebwerk in der Nähe ist lauter als jedes Konzert." },
];

/** vier Geräusche, deren Pegel sich um mindestens 15 dB unterscheiden */
function vierGeraeusche(rng: Rng): Geraeusch[] {
  const aus: Geraeusch[] = [];
  for (const g of shuffled(rng, GERAEUSCHE)) if (aus.length < 4 && aus.every((a) => Math.abs(a.pegel - g.pegel) >= 15)) aus.push(g);
  return aus;
}

const KATEGORIEN = ["unter der Hörschwelle", "hörbar, auch auf Dauer unbedenklich", "auf Dauer schädlich, noch nicht schmerzhaft", "schmerzhaft laut"];
/** Werte je Kategorie, mit Abstand zu den Grenzen 0 dB, 85 dB und 120 dB */
const KATEGORIE_WERTE = [[-3, -6, -8], [3, 12, 45, 65, 78], [88, 92, 105, 110], [125, 130, 138]];
const GRENZFRAGEN = [
  "Vergleiche den Wert mit der Hörschwelle. Bei welchem Pegel liegt sie?",
  "Vergleiche den Wert mit dem Grenzwert für Lärm an einem Arbeitstag. Liegt er darüber oder darunter?",
  "Vergleiche den Wert mit der Schmerzgrenze. Bei welchem Pegel liegt sie etwa?",
];

/** vier verschiedene Werte; Kategorien dürfen mehrfach oder gar nicht vorkommen, nie jede genau einmal */
function vierWerte(rng: Rng, ohne?: number): { wert: number; k: number }[] {
  const erlaubt = [0, 1, 2, 3].filter((k) => k !== ohne);
  const aus: { wert: number; k: number }[] = [];
  while (aus.length < 4) {
    const k = pick(rng, erlaubt);
    const wert = pick(rng, KATEGORIE_WERTE[k]!);
    if (!aus.some((a) => a.wert === wert)) aus.push({ wert, k });
  }
  return new Set(aus.map((a) => a.k)).size === 4 ? vierWerte(rng, ohne) : aus;
}

/** `ohne`: Kategorie, die in der Tabelle davor die Antwort verraten würde */
const DEUTUNGEN: { frage: string; richtig: string; falsch: Falsch[]; tipp: string; ohne?: number }[] = [
  { frage: "Was bedeutet der Pegel 0 dB?", richtig: "Der Schalldruck liegt etwa an der Hörschwelle.", tipp: "Womit vergleicht ein Messgerät, wenn es eine Zahl in dB anzeigt?", falsch: [{ text: "Es gibt dort gar keinen Schall und keine Teilchenbewegung.", grund: "0 dB ist ein Vergleichswert. Heißt 0 auf dieser Skala wirklich „nichts“?" }, { text: "Das Messgerät ist ausgeschaltet oder defekt.", grund: "Ein Pegelmesser zeigt auch bei sehr leisen Geräuschen einen Wert." }, { text: "Die Grenze, ab der Schall dem Ohr wehtut.", grund: "Schmerzen entstehen bei sehr hohen Pegeln." }] },
  { frage: "Ein Messgerät zeigt in einem Spezialraum −6 dB. Was heißt das?", richtig: "Es ist leiser als die Hörschwelle.", ohne: 0, tipp: "Was bedeutet es auf dieser Skala, wenn ein Signal schwächer ist als der Vergleichswert?", falsch: [{ text: "Der Schalldruck ist kleiner als null.", grund: "Ein negativer Pegel heißt nicht, dass der Druck negativ ist. Womit wird verglichen?" }, { text: "Die Messung ist auf jeden Fall falsch.", grund: "Überlege, ob es Signale geben kann, die schwächer sind als der Vergleichswert." }, { text: "Dort hört man besonders laut.", grund: "Kleinere Zahlen stehen für leisere Signale." }] },
  { frage: "Wie ist ein Pegel von etwa 120 dB zu deuten?", richtig: "Er liegt an der Schmerzgrenze.", ohne: 3, tipp: "Ordne den Wert zwischen bekannte Geräusche ein: Gespräch, Straße, Konzert.", falsch: [{ text: "Er liegt knapp über der Hörschwelle.", grund: "Die Hörschwelle liegt bei 0 dB." }, { text: "Er ist angenehm, wenn man ihn nur länger hört.", grund: "Länger hören macht laute Signale nicht ungefährlich." }, { text: "Er entspricht einem gewöhnlichen Gespräch zwischen zwei Personen.", grund: "Ein Gespräch liegt bei etwa 60 dB." }] },
  { frage: "Eine Person sagt: „Bei 0 dB ist es völlig still.“ Was stimmt?", richtig: "0 dB ist die Hörschwelle, nicht völlige Stille.", tipp: "Bedeutet die Zahl 0 auf jeder Skala „nichts“? Denke an das Thermometer.", falsch: [{ text: "Stimmt, denn 0 bedeutet: kein Schall.", grund: "Die 0 ist ein Vergleichswert der Skala." }, { text: "Bei 0 dB ist es schon so laut wie bei einem Gespräch.", grund: "Ein Gespräch liegt bei etwa 60 dB." }, { text: "0 dB kann man gar nicht messen.", grund: "Empfindliche Geräte messen auch sehr kleine Pegel." }] },
  { frage: "Ein Geräusch hat 45 dB, ein zweites 90 dB. Was stimmt?", richtig: "Das zweite hat den deutlich größeren Schalldruck.", tipp: "Stehen gleiche Schritte in dB für gleiche Zuwächse oder für gleiche Faktoren?", falsch: [{ text: "Das zweite hat genau den doppelten Schalldruck.", grund: "Pegel wachsen nicht gleichmäßig mit dem Schalldruck. Sie beschreiben Verhältnisse." }, { text: "Beide haben denselben Schalldruck.", grund: "Unterschiedliche Pegel stehen für unterschiedliche Drücke." }, { text: "Das erste hat den doppelten Schalldruck.", grund: "Ein größerer Pegel steht für den größeren Schalldruck." }] },
  { frage: "Warum beschreibt man die Lautstärke meist mit dem Pegel in dB?", richtig: "Die Schalldrücke unterscheiden sich um viele Zehnerpotenzen.", tipp: "Stell dir vor, du schreibst die Schalldrücke selbst auf, vom Flüstern bis zum Triebwerk. Wie sehen die Zahlen aus?", falsch: [{ text: "Weil man den Schalldruck gar nicht messen kann.", grund: "Mikrofone messen Schalldruck." }, { text: "Weil dB die Einheit ist, in der man die Frequenz eines Tons angibt.", grund: "Frequenzen misst man in Hertz." }, { text: "Weil ein Pegel nie größer als 100 werden kann.", grund: "An der Schmerzgrenze liegt der Pegel bei etwa 120 dB." }] },
  { frage: "Was zeigt ein Schalldruckpegel an?", richtig: "Wie groß der Schalldruck im Vergleich zur Hörschwelle ist.", tipp: "Welche Größe steckt im Namen? Prüfe auch, welche Einheit zu jeder Antwort gehören würde.", falsch: [{ text: "Wie viele Schwingungen die Quelle in jeder Sekunde macht.", grund: "Das wäre die Frequenz, sie hat die Einheit Hertz." }, { text: "Wie schnell sich der Schall ausbreitet.", grund: "Die Schallgeschwindigkeit hat die Einheit Meter pro Sekunde." }, { text: "Wie viele Teilchen in der Luft sind.", grund: "Der Pegel beschreibt Druckschwankungen, nicht die Teilchenzahl." }] },
  { frage: "Ein Lied wird von 50 dB auf 65 dB gestellt. Was weißt du sicher?", richtig: "Der Schalldruck ist gestiegen, das Lied ist lauter.", tipp: "Welche Größe beschreibt der Pegel, und was sagt er darüber nicht?", falsch: [{ text: "Der Schalldruck ist um 30 % gewachsen, mehr nicht.", grund: "Pegel rechnet man nicht wie Prozente. Sie beschreiben Verhältnisse." }, { text: "Die Töne sind höher geworden.", grund: "Die Tonhöhe hängt von der Frequenz ab." }, { text: "Der Ton ist nun schmerzhaft laut.", grund: "Die Schmerzgrenze liegt bei etwa 120 dB." }] },
];

function pegelBegriff(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const vier = vierGeraeusche(rng);
    return {
      context: "Alltagsgeräusche",
      intro: intro("Ein Schallpegelmessgerät hat verschiedene Geräusche in der Nähe gemessen."),
      steps: [step("Ordne jedem Geräusch den passenden ungefähren Pegel zu.",
        [zuordnen(rng, vier.map((g) => ({ links: g.name, rechts: db(g.pegel), grund: (gewaehlt: string) => (parseFloat(gewaehlt) > g.pegel ? g.zuHoch : g.zuTief) })))],
        "Ordne die Geräusche zuerst im Kopf von leise nach laut.",
        vier.map((g) => `${g.name}: ${db(g.pegel)}`).join("\n"))],
    };
  }
  if (level === 2) {
    const wert = pick(rng, [24, 36, 44, 52, 64, 72, 86, 94, 108]);
    const geraet = { art: "zeiger" as const, einheit: "dB", bereiche: [{ max: 120, teile: 60, zahlenJe: 10 }], bereich: 0, wert };
    const passend = GERAEUSCHE.reduce((a, b) => (Math.abs(b.pegel - wert) < Math.abs(a.pegel - wert) ? b : a));
    const andere = shuffled(rng, GERAEUSCHE.filter((g) => Math.abs(g.pegel - wert) >= 25)).slice(0, 3);
    const falschWert = (w: number) => [{ wert: w - 2, frage: "Zähle die kleinen Striche genau: Wie viel ist ein Strich wert?" }, { wert: w + 2, frage: "Zähle die kleinen Striche genau: Wie viel ist ein Strich wert?" }];
    return {
      context: "Pegel ablesen",
      intro: [{ t: "text", parts: ["Das Schallpegelmessgerät zeigt den Pegel eines Geräuschs an."] }, { t: "skala", geraet }],
      steps: [
        step("Lies den Pegel ab.", [zahlZeile("Pegel: ", zahlGap(wert, { unit: "dB", tolerance: 0.5, fehler: falschWert(wert) }))],
          "Zwischen zwei beschrifteten Zahlen liegen mehrere kleine Striche. Bestimme zuerst, wie viel ein Strich zählt.",
          `Der Zeiger steht auf ${db(wert)}. Ein kleiner Strich zählt 2 dB.`),
        step("Welches Geräusch passt am ehesten zu diesem Pegel?",
          [wahl(rng, passend.name, andere.map((g) => ({ text: g.name, grund: g.pegel > wert ? "Dieses Geräusch ist deutlich lauter als der angezeigte Pegel." : "Dieses Geräusch ist deutlich leiser als der angezeigte Pegel." })))],
          "Erinnere dich an bekannte Werte: Gespräch, Straße, Konzert.",
          `${passend.name} liegt bei etwa ${db(passend.pegel)}.`),
      ],
    };
  }
  const d = pick(rng, DEUTUNGEN);
  const zeilen = vierWerte(rng, d.ohne);
  return {
    context: "Hörschwelle und Schmerzgrenze",
    intro: intro("Verschiedene Signale wurden gemessen. Ordne sie ein und deute den Pegel."),
    steps: [
      step("Wie wirken Signale mit diesen Pegeln auf das Ohr?",
        [tabelle(["Pegel", "Einordnung"], zeilen.map(({ wert, k }) => [[db(wert)], [feld(KATEGORIEN, KATEGORIEN[k]!, (g) => GRENZFRAGEN[KATEGORIEN.indexOf(g) < k ? k - 1 : k]!)]]), true)],
        "Wichtig sind drei Werte: Hörschwelle, Grenze für dauerhaften Lärm und Schmerzgrenze.",
        zeilen.map(({ wert, k }) => `${db(wert)}: ${KATEGORIEN[k]}`).join("\n")),
      step(d.frage, [wahl(rng, d.richtig, d.falsch)], d.tipp, d.richtig),
    ],
  };
}
export const akusPegelBegriff: BlockDef = block("akus-pegel-begriff", pegelBegriff);

// ---------------------------------------------------------------------------

interface Fall { name: string; delta: number; art: "leistung" | "druck"; wie: string; grund: string }
const FAELLE: Fall[] = [
  { name: "die Schallleistung wird verdoppelt", delta: 3, art: "leistung", wie: "doppelte Schallleistung: +3 dB", grund: "Es geht um die Schallleistung. Wie viele dB bringt ihre Verdoppelung?" },
  { name: "die Schallleistung wird verzehnfacht", delta: 10, art: "leistung", wie: "zehnfache Schallleistung: +10 dB", grund: "Es geht um die Schallleistung, nicht um den Schalldruck." },
  { name: "die Schallleistung wird halbiert", delta: -3, art: "leistung", wie: "halbe Schallleistung: −3 dB", grund: "Weniger Leistung heißt kleinerer Pegel. Um wie viel?" },
  { name: "vier gleiche, unabhängig laufende Quellen statt einer", delta: 6, art: "leistung", wie: "vierfache Schallleistung: zweimal +3 dB", grund: "Vier Quellen heißen vierfache Schallleistung, also zweimal verdoppelt." },
  { name: "der Schalldruck wird verdoppelt", delta: 6, art: "druck", wie: "doppelter Schalldruck: +6 dB", grund: "Hier ändert sich der Schalldruck. Für den Druck gilt eine andere Zahl als für die Leistung." },
  { name: "der Schalldruck wird verzehnfacht", delta: 20, art: "druck", wie: "zehnfacher Schalldruck: +20 dB", grund: "Beim Schalldruck ist der Zuwachs doppelt so groß wie bei der Leistung." },
  { name: "der Schalldruck wird halbiert", delta: -6, art: "druck", wie: "halber Schalldruck: −6 dB", grund: "Weniger Druck heißt kleinerer Pegel. Wie groß ist der Schritt beim Halbieren des Drucks?" },
];

function pegelRechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const s = pick(rng, [
      { k: "Lüfter", q: "Ein Lüfter erzeugt am Messort", ps: [42, 46, 50] },
      { k: "Lautsprecher", q: "Ein Lautsprecher erzeugt am Messort", ps: [55, 60, 65] },
      { k: "Werkstatt", q: "Eine Maschine erzeugt am Messort", ps: [62, 66, 70] },
      { k: "Stadt", q: "Eine Hupe erzeugt am Messort", ps: [68, 72, 75] },
    ]);
    const L = pick(rng, s.ps);
    const fak = pick(rng, [10, 100, 1000]);
    const n = Math.log10(fak);
    const neu = L + 10 * n;
    // nie dieselbe Zehnerzahl wie in Schritt 1, sonst genügt Abschreiben
    const ab = pick(rng, [10, 20, 30, 40].filter((x) => x !== 10 * n));
    const faktor2 = 10 ** (ab / 10);
    return {
      context: s.k,
      intro: intro(`${s.q} einen Pegel von ${db(L)}.`),
      steps: [
        step(`Die Schallleistung der Quelle wird ${fak}-mal so groß. Wie groß ist jetzt der Pegel am selben Ort?`,
          [zahlZeile("Neuer Pegel: ", zahlGap(neu, { unit: "dB", tolerance: 0.3, fehler: [
            { wert: L * fak, frage: "Pegel werden nicht mit dem Faktor der Leistung malgenommen. Wie viele dB bringt ein Faktor 10?" },
            { wert: L + 3 * n, frage: "3 dB gehören zur Verdoppelung der Leistung. Was bringt ein Faktor 10?" },
            { wert: L + 20 * n, frage: "Du hast wie beim Schalldruck gerechnet. Hier ändert sich die Schallleistung." },
          ] }))],
          "Jeder Faktor 10 der Schallleistung bringt den gleichen Zuwachs in dB. Wie viele Faktoren 10 stecken in deiner Zahl?",
          `${fak} enthält den Faktor 10 genau ${n}-mal, je +10 dB.\n${db(L)} + ${10 * n} dB = ${db(neu)}`),
        step(`Später sinkt der Pegel gegenüber ${db(neu)} um ${ab} dB. Auf den wievielten Teil ist die Schallleistung gesunken?`,
          [zahlZeile("Die Leistung ist nur noch 1 durch ", zahlGap(faktor2, { tolerance: 0, fehler: [
            { wert: ab, frage: "Die dB-Zahl ist nicht der Faktor. Wie oft wurde durch 10 geteilt?" },
            { wert: ab / 10, frage: "Das ist die Zahl der Zehnerschritte. Welcher Faktor gehört dazu?" },
          ].filter((f) => f.wert !== faktor2) }), ".")],
          "Jeder Schritt von 10 dB nach unten teilt die Schallleistung durch 10.",
          `${ab} dB sind ${ab / 10} ${ab === 10 ? "Schritt" : "Schritte"} von 10 dB, also wird ${ab / 10}-mal durch 10 geteilt: 1 durch ${faktor2}.`),
      ],
    };
  }
  if (level === 2) {
    const L = pick(rng, [60, 64, 68, 72, 76]);
    const druck = sample(rng, FAELLE.filter((f) => f.art === "druck"), 1);
    const leistung = sample(rng, FAELLE.filter((f) => f.art === "leistung"), 2);
    const zeilen = shuffled(rng, [...druck, ...leistung]);
    const quellen = pick(rng, [{ d: 3, n: 2 }, { d: 6, n: 4 }, { d: 9, n: 8 }, { d: 20, n: 100 }, { d: 30, n: 1000 }]);
    // 3, 6, 9 dB: Verdoppelungen; 20, 30 dB: Verzehnfachungen (30 ist auch durch 3 teilbar)
    const doppelt = quellen.d < 10;
    return {
      context: "Leistung und Druck",
      intro: intro(`Am Messort herrscht zunächst ein Pegel von ${db(L)}. Vergleiche, was verschiedene Änderungen bewirken.`),
      steps: [
        step("Bestimme den neuen Pegel für jede Änderung. Jede Zeile beginnt wieder beim ersten Pegel.",
          [tabelle(["Änderung", "neuer Pegel in dB"], zeilen.map((f) => [[f.name], [zahlGap(L + f.delta, { tolerance: 0.3, mistakes: [
            { value: L - f.delta, message: "Prüfe die Richtung: Steigt oder sinkt der Pegel?" },
            // Wert der anderen Größenart (Leistung und Druck verwechselt)
            { value: L + (f.art === "druck" ? f.delta / 2 : 2 * f.delta), message: f.grund },
            ...(f.name.startsWith("vier") ? [{ value: L + 4, message: "Die Anzahl wird nicht einfach zum Pegel addiert. Welcher Faktor der Leistung ist das?" }] : []),
          ] })]]), true)],
          "Unterscheide genau: Ändert sich die Schallleistung oder der Schalldruck? Zum Druck gehören doppelt so große dB-Schritte.",
          zeilen.map((f) => `${f.wie}, also ${db(L + f.delta)}`).join("\n")),
        step(`Eine Maschine allein erzeugt am Messort ${db(L)}. Wie viele gleiche, unabhängig laufende Maschinen sind es insgesamt, wenn man dort ${db(L + quellen.d)} misst?`,
          [zahlZeile("Anzahl der Maschinen: ", zahlGap(quellen.n, { tolerance: 0, fehler: [
            ...[{ wert: quellen.d, frage: "Die dB-Zahl ist nicht die Anzahl. Welcher Faktor der Schallleistung gehört zu diesem Zuwachs?" }],
            doppelt
              ? { wert: quellen.d / 3, frage: "Das zählt nur die Schritte. Jeder Schritt von 3 dB verdoppelt die Anzahl." }
              : { wert: quellen.d / 10, frage: "Das zählt nur die Schritte. Jeder Schritt von 10 dB verzehnfacht die Anzahl." },
            { wert: quellen.n - 1, frage: "Gefragt sind alle Maschinen zusammen. Hast du die erste mitgezählt?" },
          ].filter((f, i, alle) => alle.findIndex((g) => g.wert === f.wert) === i) }))],
          "Gleiche Maschinen addieren ihre Schallleistung. Welcher Faktor gehört zum Zuwachs?",
          doppelt ? `${quellen.d} dB sind ${quellen.d / 3} ${quellen.d === 3 ? "Schritt" : "Schritte"} von 3 dB, also ${quellen.d / 3}-mal verdoppelt: ${quellen.n} Maschinen.` : `${quellen.d} dB sind ${quellen.d / 10} ${quellen.d === 10 ? "Schritt" : "Schritte"} von 10 dB, also ${quellen.n} Maschinen.`),
      ],
    };
  }
  const L1 = pick(rng, [72, 78, 84, 90, 96]);
  const zahl = pick(rng, [{ n: 2, d: 3, w: "Zwei" }, { n: 4, d: 6, w: "Vier" }, { n: 10, d: 10, w: "Zehn" }]);
  // bei vier Quellen in 2 m höbe der Zuwachs den Abstandsverlust genau auf (Abschreiben genügte)
  const r = pick(rng, zahl.n === 4 ? [4, 8] : [2, 4, 8]);
  const Lr = L1 - 6 * Math.log2(r);
  /** typische Fehlpunkte je Abstand: −3 dB je Verdoppelung bzw. gleicher Abfall je Meter */
  const drei = "3 dB gehören zur halben Schallleistung. Was halbiert sich hier, wenn sich der Abstand verdoppelt?";
  const fehlpunkte: { at: [number, number]; message: string }[][] = [
    [{ at: [2, L1 - 3], message: drei }],
    [{ at: [4, L1 - 6], message: drei }, { at: [4, L1 - 18], message: "Der Pegel sinkt nicht je Meter um denselben Betrag. Wie oft verdoppelt sich der Abstand von 1 m bis 4 m?" }],
    [{ at: [8, L1 - 9], message: drei }],
  ];
  const dia: Content = {
    t: "coord", xMin: 0, xMax: 9, xStep: 1, yMin: L1 - 24, yMax: L1 + 6, yStep: 3, yLabelEvery: 6, xLabel: "Abstand in m", yLabel: "Pegel in dB",
    dots: [[1, L1]],
    place: [2, 4, 8].map((x, i) => ({ gap: "gridpoint" as const, label: `P${["₁", "₂", "₃"][i]}`, answer: [x, L1 - 6 * (i + 1)] as [number, number], mistakes: fehlpunkte[i]! })),
  };
  return {
    context: "Abstand und Summe",
    intro: intro(`Ein Stromerzeuger steht im Freien, ohne Wände in der Nähe. In ${zg(1, "m")} Abstand misst man ${db(L1)}.`),
    steps: [
      step("Setze die Pegel für 2 m, 4 m und 8 m Abstand als Punkte ins Diagramm.",
        [dia],
        "Verdoppelt sich der Abstand, halbiert sich der Schalldruck. Welcher dB-Schritt gehört dazu?",
        `Je Verdoppelung des Abstands sinkt der Pegel um 6 dB:\n2 m: ${db(L1 - 6)}\n4 m: ${db(L1 - 12)}\n8 m: ${db(L1 - 18)}`),
      step(`${zahl.w} gleiche Stromerzeuger stehen nun dicht beieinander und laufen unabhängig voneinander. Welchen Gesamtpegel misst man in ${zg(r, "m")} Abstand?`,
        [zahlZeile("Gesamtpegel: ", zahlGap(Lr + zahl.d, { unit: "dB", tolerance: 0.3, fehler: [
          { wert: Lr * zahl.n, frage: "Pegel darf man nicht einfach vervielfachen. Addiert werden die Schallleistungen." },
          { wert: Lr, frage: "Das ist der Pegel eines Stromerzeugers. Was bringen die weiteren?" },
          { wert: L1 + zahl.d, frage: "Lies zuerst den Pegel eines Stromerzeugers im neuen Abstand ab." },
          { wert: Lr + zahl.d * 2, frage: "Du hast wie beim Schalldruck gerechnet. Hier addieren sich die Leistungen." },
        ].filter((f, i, alle) => f.wert !== Lr + zahl.d && alle.findIndex((g) => g.wert === f.wert) === i) }))],
        "Bestimme zuerst den Pegel eines Stromerzeugers in diesem Abstand. Unabhängige Quellen addieren ihre Schallleistungen.",
        `Ein Stromerzeuger in ${zg(r, "m")}: ${db(Lr)}.\n${zahl.n}-fache Schallleistung: +${zahl.d} dB.\n${db(Lr)} + ${zahl.d} dB = ${db(Lr + zahl.d)}`),
    ],
  };
}
export const akusPegelRechnen: BlockDef = block("akus-pegel-rechnen", pegelRechnen);

// ---------------------------------------------------------------------------

const ORTE = [
  { k: "Schreinerei", q: "Säge", an: "An einer Säge", die: "die Säge" }, { k: "Druckerei", q: "Druckmaschine", an: "An einer Druckmaschine", die: "die Druckmaschine" },
  { k: "Metallbau", q: "Presse", an: "An einer Presse", die: "die Presse" }, { k: "Probenraum", q: "Schlagzeug", an: "An einem Schlagzeug", die: "das Schlagzeug" },
  { k: "Bäckerei", q: "Knetmaschine", an: "An einer Knetmaschine", die: "die Knetmaschine" }, { k: "Werkhof", q: "Schredder", an: "An einem Schredder", die: "der Schredder" },
];
const dauer = (h: number) => (h === 1 ? "1 Stunde" : h > 1 ? `${z(h)} Stunden` : `${z(h * 60)} Minuten`);

function laerm(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const s = pick<{ k: string; leise: [string, number][]; laut: [string, number][] }>(rng, [
      { k: "Werkstätten", leise: [["Büro der Werkstatt", 62], ["Zeichenraum", 55], ["Nähmaschine", 78], ["Materiallager", 66], ["Verpackung", 82]], laut: [["Hobelmaschine", 100], ["Schmiede", 95], ["Kreissäge", 103], ["Flaschenabfüllung", 91], ["Stanze", 87]] },
      { k: "Dienstleistung", leise: [["Büro", 58], ["Rezeption eines Hotels", 65], ["Kasse im Supermarkt", 70], ["Küche einer Kantine", 78], ["Gruppenraum im Kindergarten", 82]], laut: [["Theke im Klub", 98], ["Boxengasse der Kartbahn", 93], ["Orchestergraben", 92], ["Gepäckabfertigung am Flugfeld", 89], ["Stand neben der Band", 101]] },
    ]);
    // Schritt 1 fragt einen der beiden Werte, Schritt 2 wendet den anderen an (kein Abschreiben)
    const zuerstPflicht = rng() < 0.5;
    const grenze = zuerstPflicht ? 80 : 85;
    const nochNicht = zuerstPflicht ? "Muss der Betrieb bei diesem Pegel schon Gehörschutz anbieten?" : "Ist Gehörschutz bei diesem Pegel schon Pflicht?";
    const ziehe = (): [string, number][] => {
      const zahlLaut = pick(rng, [1, 2, 3]);
      const orte = shuffled(rng, [...sample(rng, s.leise, 4 - zahlLaut), ...sample(rng, s.laut, zahlLaut)]);
      return orte.every((o) => o[1] >= grenze) ? ziehe() : orte;
    };
    const auswahl = ziehe();
    const orte = auswahl.map((o) => o[0]);
    const pegel = auswahl.map((o) => o[1]);
    return {
      context: s.k,
      intro: intro("Eine Messung ergibt die Pegel an verschiedenen Arbeitsplätzen. Dort arbeitet jeweils jemand 8 Stunden am Tag."),
      steps: [
        step(zuerstPflicht ? "Ab welchem Tagespegel (8 Stunden) ist Gehörschutz bei der Arbeit Pflicht?" : "Ab welchem Tagespegel (8 Stunden) muss der Betrieb Gehörschutz anbieten?",
          [zahlZeile("Grenzwert: ", zahlGap(zuerstPflicht ? 85 : 80, { unit: "dB", tolerance: 0, fehler: [
            zuerstPflicht
              ? { wert: 80, frage: "Bei diesem Wert muss der Betrieb Gehörschutz erst anbieten. Ab welchem Wert muss man ihn tragen?" }
              : { wert: 85, frage: "Bei diesem Wert muss man Gehörschutz schon tragen. Ab welchem Wert muss er angeboten werden?" },
            { wert: 120, frage: "Das ist die Schmerzgrenze. Gehörschäden entstehen schon bei deutlich kleineren Pegeln." },
            { wert: 0, frage: "Das ist die Hörschwelle." },
          ] }))],
          "Der Wert liegt deutlich unter der Schmerzgrenze und über der Lautstärke eines Gesprächs.",
          zuerstPflicht ? "Ab einem Tagespegel von 85 dB ist Gehörschutz Pflicht." : "Ab einem Tagespegel von 80 dB muss der Betrieb Gehörschutz anbieten."),
        step(zuerstPflicht ? "An welchen Arbeitsplätzen muss der Betrieb Gehörschutz mindestens anbieten? Tippe alle an." : "An welchen Arbeitsplätzen ist Gehörschutz Pflicht? Tippe alle an.",
          [mehrfach(orte.map((o, i) => `${o}: ${db(pegel[i]!)}`), pegel.flatMap((p, i) => (p >= grenze ? [i] : [])), pegel.map((p) => (p >= grenze ? "Es fehlt noch ein Arbeitsplatz. Vergleiche jeden Pegel mit dem passenden Grenzwert." : nochNicht)))],
          zuerstPflicht ? "Zum Anbieten gehört ein kleinerer Wert als zur Pflicht. Welcher ist es?" : "Zur Pflicht gehört ein größerer Wert als zum Anbieten. Welcher ist es?",
          orte.map((o, i) => `${o}: ${db(pegel[i]!)}, ${pegel[i]! >= grenze ? `ab ${grenze} dB` : `unter ${grenze} dB`}`).join("\n")),
      ],
    };
  }
  if (level === 2) {
    const o = pick(rng, ORTE);
    // Pegel nach dem Abstand zur Maschine: nah ist laut (P-Nummern und Seite wechseln)
    const nah = pick(rng, [88, 91, 94, 97, 100]);
    const nachAbstand = [nah, nah - 6, nah - 9, nah - 13, nah - 16].map((w, i) => {
      const v = i < 2 ? w : w + pick(rng, [-1, 0, 1]);
      return v === 85 ? 84 : v;
    });
    const spiegeln = rng() < 0.5;
    const plaetze = shuffled(rng, ([[9, 4.5], [14, 4], [3, 5.5], [16, 8], [2, 9]] as [number, number][]).map((p, i) => ({ p, w: nachAbstand[i]! })));
    const orte = plaetze.map(({ p: [x, y] }): [number, number] => [spiegeln ? 18 - x : x, y]);
    const werte = plaetze.map((q) => q.w);
    const items: Extract<Content, { t: "figure" }>["items"] = [
      { k: "polygon", points: [[0, 0], [20, 0], [20, 11], [0, 11]] },
      { k: "polygon", points: [[5.5, 1], [12.5, 1], [12.5, 3], [5.5, 3]], fill: true },
      { k: "text", at: [9, 2.2], text: o.q },
    ];
    orte.forEach(([x, y], i) => items.push({ k: "point", at: [x, y] }, { k: "text", at: [x, y + 1], text: `P${i + 1}: ${db(werte[i]!)}` }));
    const punktNamen = werte.map((_, i) => `P${i + 1}`);
    // nur ganze 3-dB-Schritte über 85 dB
    const ziel = pick(rng, werte.map((w, i) => ({ w, i })).filter((e) => e.w > 85 && (e.w - 85) % 3 === 0));
    const stunden = 8 / 2 ** ((ziel.w - 85) / 3);
    return {
      context: o.k,
      intro: [{ t: "text", parts: [`Lärmkarte (${o.k}): An fünf Stellen wurde der Pegel gemessen.`] }, { t: "figure", width: 20, height: 12, items }],
      steps: [
        step("An welchen Stellen muss man Gehörschutz tragen? Tippe alle an.",
          [mehrfach(punktNamen, werte.flatMap((w, i) => (w >= 85 ? [i] : [])), werte.map((w) => (w >= 85 ? "Es fehlt noch eine Stelle. Vergleiche jeden Wert mit dem Grenzwert." : "Dort liegt der Pegel noch unter dem Grenzwert.")))],
          "Lies an jedem Punkt den Pegel ab und vergleiche ihn mit dem Grenzwert für einen Arbeitstag.",
          werte.map((w, i) => `P${i + 1}: ${db(w)}, ${w >= 85 ? "Gehörschutz nötig" : "unter 85 dB"}`).join("\n")),
        step(`Bei 85 dB darf man höchstens 8 Stunden am Tag ungeschützt arbeiten. Wie viele Stunden sind es an Punkt P${ziel.i + 1}?`,
          [zahlZeile("Höchstdauer: ", zahlGap(rund(stunden, 4), { unit: "h", tolerance: 0.01, decimal: true, fehler: [
            { wert: rund(8 - (ziel.w - 85), 4), frage: "Die Zeit nimmt nicht um feste Stunden ab. Wie ändert sich die Schallleistung je 3 dB?" },
            { wert: rund(8 / ((ziel.w - 85) / 3 + 1), 4), frage: "Jeder Schritt halbiert die vorherige Zeit, er teilt nicht gleichmäßig auf." },
          ].filter((f) => f.wert > 0 && Math.abs(f.wert - stunden) > 0.02) }))],
          "Je 3 dB mehr ist die Schallleistung doppelt so groß. Die Zeit, in der dieselbe Energie ans Ohr kommt, halbiert sich.",
          `${db(ziel.w)} liegen ${ziel.w - 85} dB über 85 dB, ${ziel.w === 88 ? "das ist 1 Schritt zu 3 dB" : `das sind ${(ziel.w - 85) / 3} Schritte zu je 3 dB`}.\nBei jedem Schritt halbiert sich die Zeit: ${dauer(stunden)}.`),
      ],
    };
  }
  const o = pick(rng, ORTE.filter((e) => e.q !== "Schlagzeug"));
  const L = pick(rng, [93, 95, 99, 102, 105]);
  // beide Dämmungen müssen für sich genügen (Schritt 3 vergleicht sie), nie genau 85 dB
  const kapsel = pick(rng, [20, 24, 28].filter((d) => L - d < 85));
  const schutz = pick(rng, [25, 30]);
  const massnahmen = [
    { name: "Arbeitsplatz auf den doppelten Abstand verlegen", d: 6, wie: "doppelter Abstand: −6 dB" },
    { name: `${o.q} einhausen (Dämmung ${kapsel} dB)`, d: kapsel, wie: `Einhausung: −${kapsel} dB` },
    { name: `Gehörschutz tragen (Dämmung ${schutz} dB)`, d: schutz, wie: `Gehörschutz: −${schutz} dB` },
    { name: "Arbeitsplatz auf den vierfachen Abstand verlegen", d: 12, wie: "vierfacher Abstand: −6 dB und noch einmal −6 dB" },
  ];
  const zeilen = shuffled(rng, massnahmen);
  const lage = pick(rng, [
    { lage: "Im Raum arbeiten mehrere Personen, und Gehörschutz wird manchmal vergessen.", frage: "Was ist vorzuziehen?",
      richtig: "Einhausen, weil es auch alle schützt, die gerade keinen Schutz tragen.",
      falsch: [
        { text: "Abstand verdoppeln, weil sich der Pegel dann für alle im Raum halbiert.", grund: "Wird der Pegel bei doppeltem Abstand wirklich halb so groß? Schau in deine Tabelle." },
        { text: "Gehörschutz, weil er am Ohr wirkt und so auch den ganzen Raum leiser macht.", grund: "Gehörschutz sitzt am Ohr. Wird es dadurch für andere leiser?" },
        { text: "Einhausen, weil die Haube jeder Person direkt am Ohr den Schall abschirmt.", grund: "Die Haube sitzt an der Maschine, nicht am Ohr. Warum hilft sie trotzdem allen?" },
      ], tipp: "Wer ist durch welche Maßnahme geschützt, auch wenn jemand etwas vergisst?", weg: "Vorrang hat die Minderung an der Quelle: Sie schützt alle, die im Raum sind. Gehörschutz ergänzt sie." },
    { lage: "Für eine kurze Reparatur muss die Haube offen sein, während die Maschine läuft.", frage: "Was schützt die Person, die repariert?",
      richtig: "Gehörschutz, weil er direkt am Ohr wirkt, auch bei offener Haube.",
      falsch: [
        { text: "Einhausen, weil auch die offene Haube noch die halben dB abzieht.", grund: "Durch eine Öffnung kommt der Schall fast ungehindert heraus." },
        { text: "Einhausen, weil die Maschine darin leiser läuft, auch bei offener Haube.", grund: "Ändert die Haube, wie die Maschine läuft?" },
        { text: "Keine von beiden, weil sich bei kurzer Arbeit der Pegel halbiert.", grund: "Die Dauer ändert den Pegel nicht. Was ändert sie?" },
      ], tipp: "Welche Maßnahme wirkt noch, wenn die Haube geöffnet ist?", weg: "Bei offener Haube fehlt die Dämmung an der Quelle. Dann schützt der Gehörschutz am Ohr." },
    { lage: "Auch Menschen im Nachbarraum klagen über den Lärm.", frage: "Was hilft ihnen?",
      richtig: "Einhausen, weil dann weniger Schall den Raum erreicht.",
      falsch: [
        { text: "Einhausen, weil die Maschine dadurch schwächer schwingt.", grund: "Die Maschine läuft weiter. Was ändert die Haube am Weg des Schalls?" },
        { text: "Gehörschutz, weil er am Ohr dämpft und so den Raum leiser macht.", grund: "Gehörschutz wird am Ohr getragen. Wen schützt er?" },
        { text: "Gehörschutz, weil sich der Pegel im Raum dann halbiert.", grund: "Ändert sich durch Gehörschutz etwas am Schall im Raum?" },
      ], tipp: "Wo setzt jede Maßnahme an: an der Quelle oder am Ohr?", weg: "Die Einhausung hält den Schall an der Quelle zurück. Gehörschutz schützt nur die Person, die ihn trägt." },
  ]);
  const rest = zeilen.map((m) => L - m.d);
  const genug = rest.flatMap((w, i) => (w < 85 ? [i] : []));
  return {
    context: `Maßnahmen, ${o.k}`,
    intro: intro(`${o.an} liegt der Pegel am Arbeitsplatz in ${zg(1, "m")} Abstand bei ${db(L)}. Beurteile vier Maßnahmen, jede für sich.`),
    steps: [
      step(`Welcher Pegel kommt jeweils am Ohr an? Rechne so, als stünde ${o.die} im Freien.`,
        [tabelle(["Maßnahme", "Pegel am Ohr in dB"], zeilen.map((m, i) => [[m.name], [zahlGap(rest[i]!, { tolerance: 0.3, mistakes: [
          { value: L + m.d, message: "Eine Schutzmaßnahme macht den Pegel kleiner, nicht größer." },
          ...(m.name.includes("doppelten") ? [{ value: L - 3, message: "3 dB gehören zur halben Schallleistung. Was halbiert sich, wenn du den Abstand verdoppelst?" }] : []),
          ...(m.name.includes("vierfachen") ? [{ value: L - 6, message: "Vierfacher Abstand heißt zweimal verdoppelt. Wie viel bringt jede Verdoppelung?" }] : []),
        ] })]]), true)],
        "Ziehe die Dämmung vom Pegel ab. Beim Abstand zählt jede Verdoppelung mit 6 dB.",
        zeilen.map((m, i) => `${m.wie}, also ${db(rest[i]!)}`).join("\n")),
      step("Welche Maßnahmen bringen den Pegel am Ohr unter 85 dB? Tippe alle an.",
        [mehrfach(zeilen.map((m) => m.name), genug, rest.map((w) => (w < 85 ? "Es fehlt noch eine Maßnahme. Vergleiche jeden Wert mit dem Grenzwert." : "Mit dieser Maßnahme bleibt der Pegel zu hoch.")))],
        "Vergleiche deine Ergebnisse aus der Tabelle mit dem Grenzwert.",
        `Unter 85 dB: ${genug.map((i) => zeilen[i]!.name).join(", ")}.`),
      step(`Einhausen und Gehörschutz können beide genügen. ${lage.lage} ${lage.frage}`,
        [wahl(rng, lage.richtig, lage.falsch)],
        lage.tipp,
        lage.weg),
    ],
  };
}
export const akusLaerm: BlockDef = block("akus-laerm", laerm);

export const phy11AkustikBBlocks: BlockDef[] = [
  akusAusbreitung, akusSchallgeschwindigkeitRechnen, akusSchallgeschwindigkeitVerfahren,
  akusPegelBegriff, akusPegelRechnen, akusLaerm,
];
