// Physik 5, Kapitel 1.1 und 1.3 (Katalog JG05-06): magnet-protokoll (Versuchsprotokoll: Aufbau, Beobachtung, Ergebnis in die Rubriken sortieren,
// Beobachtung vom Schluss trennen, fehlerhaftes Protokoll verbessern) und magnet-magnetisieren (Verfahren sortieren, Pole aus der Streichrichtung,
// Entmagnetisieren auswerten). Rein qualitativ.
import type { BlockDef, Content, Level, Rng } from "../types";
import {
  aufgabe, block, koerbe, magnet, magnetGap, pick, sample, shuffled, step, wahl,
  type Gen, type KorbKarte,
} from "./phy5-kit";

const ALT_INTRO = "Ein Eisennagel wird mit einem Magneten gestrichen. Am Ende, wo der Magnet abgehoben wird, entsteht der ungleichnamige Pol.";
/** Einleitung mit neuem Wortlaut, der Fingerabdruck bleibt (keyAs = frühere Fassung) */
const mitAltemKey = (g: Gen, alt: string): Gen => ({ ...g, intro: [{ ...g.intro![0]!, keyAs: [{ t: "text", parts: [alt] }] } as Content] });

const zeile = (label: string, satz: string): Content => ({ t: "text", parts: [{ bold: `${label}:` }, ` ${satz}`] });

// ---------------------------------------------------------------------------
// magnet-protokoll

interface Versuch {
  frage: string;
  aufbau: [string, string, string];
  /** das erste Element ist ohne Deutung geschrieben (Verbesserung zu schlecht) */
  beobachtung: [string, string, string];
  ergebnis: [string, string, string];
  schlecht: string;
  /** zweite Fassung des fehlerhaften Satzes: Erklärung als eigener Satz, ohne „weil“ oder „also“ */
  schlecht2: string;
  /** die reine Beobachtung des fehlerhaften Satzes in anderen Worten (richtige Option der Verbesserung, kein bloßes Weglassen) */
  beobNeu: string;
}

const VERSUCHE: Versuch[] = [
  {
    frage: "Zieht ein Magnet Gegenstände aus Holz, Eisen und Kunststoff an?",
    aufbau: ["Wir halten einen Stabmagneten nacheinander an einen Holzstab, einen Eisennagel und ein Plastiklineal.", "Wir legen einen Holzstab, einen Eisennagel und ein Plastiklineal auf den Tisch.", "Wir brauchen einen Stabmagneten und drei Gegenstände."],
    beobachtung: ["Der Eisennagel springt an den Magneten.", "Der Holzstab bewegt sich nicht.", "Das Plastiklineal bewegt sich nicht."],
    ergebnis: ["Ein Magnet zieht Gegenstände aus Eisen an.", "Ob ein Gegenstand angezogen wird, hängt vom Stoff ab.", "Nicht jeder Stoff wird von einem Magneten angezogen."],
    schlecht: "Der Eisennagel springt an den Magneten, weil Eisen magnetisch ist.",
    schlecht2: "Der Eisennagel springt an den Magneten. Eisen ist magnetisch.",
    beobNeu: "Der Nagel springt zum Magneten.",
  },
  {
    frage: "Wirkt ein Magnet durch Papier hindurch?",
    aufbau: ["Wir legen eine Büroklammer auf den Tisch und decken sie mit einem Blatt Papier zu.", "Wir halten den Magneten von oben über das Papier.", "Wir brauchen einen Magneten, eine Büroklammer und ein Blatt Papier."],
    beobachtung: ["Die Büroklammer bewegt sich unter dem Papier mit dem Magneten mit.", "Das Papier bewegt sich nicht.", "Nimmt man den Magneten weg, bleibt die Büroklammer liegen."],
    ergebnis: ["Ein Magnet wirkt durch Papier hindurch.", "Papier hält die Magnetwirkung nicht auf.", "Dünne Stoffe wie Papier stören die Magnetwirkung nicht."],
    schlecht: "Die Büroklammer bewegt sich unter dem Papier mit, also hält Papier die Magnetwirkung nicht auf.",
    schlecht2: "Die Büroklammer bewegt sich unter dem Papier mit. Papier hält die Magnetwirkung nicht auf.",
    beobNeu: "Die Büroklammer wird unter dem Papier mitgezogen, wenn der Magnet sich bewegt.",
  },
  {
    frage: "Wie ändert sich die Magnetwirkung mit dem Abstand?",
    aufbau: ["Wir halten den Magneten in verschiedenen Abständen über zwölf Büroklammern.", "Wir messen den Abstand mit einem Lineal.", "Wir brauchen einen Magneten, zwölf Büroklammern und ein Lineal."],
    beobachtung: ["Bei 4 cm Abstand hängt nur noch eine Büroklammer am Magneten.", "Bei 1 cm Abstand hängen acht Büroklammern am Magneten.", "Bei 6 cm Abstand hängt keine Büroklammer mehr am Magneten."],
    ergebnis: ["Je näher der Magnet ist, desto stärker wirkt er.", "Mit dem Abstand wird die Magnetwirkung schwächer.", "Bei großem Abstand wirkt der Magnet nicht mehr."],
    schlecht: "Bei 4 cm Abstand hängt nur noch eine Büroklammer am Magneten, weil die Kraft mit dem Abstand abnimmt.",
    schlecht2: "Bei 4 cm Abstand hängt nur noch eine Büroklammer am Magneten. Die Kraft nimmt mit dem Abstand ab.",
    beobNeu: "Bei 4 cm Abstand hält der Magnet noch eine Büroklammer fest.",
  },
  {
    frage: "Was passiert, wenn man zwei Magnete aneinander hält?",
    aufbau: ["Wir halten zwei Stabmagnete mit den Enden gegeneinander.", "Wir kleben auf jeden Pol ein Stück Klebeband mit N oder S.", "Wir brauchen zwei Stabmagnete."],
    beobachtung: ["Zwei Enden ziehen sich an, bis sie aneinander kleben.", "Dreht man einen Magneten um, schiebt er den anderen weg.", "Die Magnete bewegen sich aufeinander zu oder voneinander weg."],
    ergebnis: ["Ungleichnamige Pole ziehen sich an.", "Gleichnamige Pole stoßen sich ab.", "Ob sich zwei Magnete anziehen oder abstoßen, hängt von den Polen ab."],
    schlecht: "Zwei Enden ziehen sich an, weil dort ein Nordpol und ein Südpol aufeinandertreffen.",
    schlecht2: "Zwei Enden ziehen sich an. Dort treffen ein Nordpol und ein Südpol aufeinander.",
    beobNeu: "Zwei Magnetenden kleben aneinander.",
  },
  {
    frage: "Wie kann man einen Eisennagel magnetisieren?",
    aufbau: ["Wir streichen mit einem Magneten immer in dieselbe Richtung über einen Nagel.", "Wir halten den Nagel danach über Büroklammern.", "Wir brauchen einen Eisennagel, einen Magneten und Büroklammern."],
    beobachtung: ["Nach dem Streichen bleiben drei Büroklammern am Nagel hängen.", "Vor dem Streichen zieht der Nagel keine Büroklammer an.", "Nach noch mehr Strichen hängen mehr Büroklammern am Nagel."],
    ergebnis: ["Ein Eisennagel lässt sich durch Streichen mit einem Magneten magnetisieren.", "Je öfter man streicht, desto stärker wird der Nagel.", "Der Nagel ist nach dem Streichen selbst ein Magnet."],
    schlecht: "Nach dem Streichen bleiben drei Büroklammern am Nagel hängen, weil sich die Elementarmagnete ausgerichtet haben.",
    schlecht2: "Nach dem Streichen bleiben drei Büroklammern am Nagel hängen. Die Elementarmagnete haben sich ausgerichtet.",
    beobNeu: "Nach dem Streichen hängen drei Büroklammern am Nagel.",
  },
  {
    frage: "Wirkt ein Magnet durch Wasser hindurch?",
    aufbau: ["Wir legen eine Büroklammer in eine Glasschale mit Wasser.", "Wir halten den Magneten von außen an die Glasschale.", "Wir brauchen eine Glasschale, Wasser, eine Büroklammer und einen Magneten."],
    beobachtung: ["Die Büroklammer wandert im Wasser zum Magneten.", "Ohne Magnet liegt die Büroklammer am Boden der Schale.", "Das Wasser bleibt ruhig."],
    ergebnis: ["Ein Magnet wirkt durch Wasser und Glas hindurch.", "Wasser hält die Magnetwirkung nicht auf.", "Magnete wirken auch durch Flüssigkeiten wie Wasser."],
    schlecht: "Die Büroklammer wandert im Wasser zum Magneten, weil Wasser die Magnetwirkung nicht aufhält.",
    schlecht2: "Die Büroklammer wandert im Wasser zum Magneten. Wasser hält die Magnetwirkung nicht auf.",
    beobNeu: "Im Wasser bewegt sich die Büroklammer zum Magneten hin.",
  },
];

const RUBRIKEN = ["Aufbau", "Beobachtung", "Ergebnis"];
/** Zusätzliche Sätze aus einem anderen Versuch (Magnetnadel), für die Frage nach dem einzelnen Satz */
const EXTRA: { satz: string; korb: number }[] = [
  { satz: "Wir brauchen zwei Magnete und einen Faden.", korb: 0 },
  { satz: "Der Magnet hängt an einem Faden an einem Stativ.", korb: 0 },
  { satz: "Wir stellen den Versuch weit weg von Eisengegenständen auf.", korb: 0 },
  { satz: "Der Magnet dreht sich und bleibt ruhig stehen.", korb: 1 },
  { satz: "Die Nadel schwingt hin und her, dann bleibt sie stehen.", korb: 1 },
  { satz: "Auch nach dem Anstoßen zeigt dasselbe Ende wieder nach Norden.", korb: 1 },
  { satz: "Die Erde wirkt selbst wie ein großer Magnet.", korb: 2 },
  { satz: "Ein frei drehbarer Magnet wird vom Magnetfeld der Erde ausgerichtet.", korb: 2 },
  { satz: "Das Magnetfeld der Erde dreht den Magneten in Nord-Süd-Richtung.", korb: 2 },
];
const KORB_GRUND = ["Sagt der Satz, was du brauchst oder aufbaust?", "Kannst du das im Versuch sehen?", "Hast du das gesehen, oder schließt du es aus dem, was du gesehen hast?"];
const extraFrage = (rng: Rng) => {
  const e = pick(rng, EXTRA);
  return { e, optionen: RUBRIKEN.map((r, k) => ({ text: r, grund: KORB_GRUND[k]! })), richtigText: RUBRIKEN[e.korb]! };
};
/** Stufe 2: unter drei Sätzen aus dem Fadenversuch den einen finden, der zur gefragten Rubrik gehört (die anderen beiden gehören in die andere) */
const extraAuswahl = (rng: Rng) => {
  const nachBeob = rng() < 0.5;
  const beob = EXTRA.filter((x) => x.korb === 1).map((x) => x.satz), erg = EXTRA.filter((x) => x.korb === 2).map((x) => x.satz);
  const richtig = pick(rng, nachBeob ? beob : erg);
  const falsch = sample(rng, nachBeob ? erg : beob, 2);
  const gruende = nachBeob ? [KORB_GRUND[2]!, FRAGE_ERG[1]!] : [KORB_GRUND[1]!, FRAGE_BEOB[1]!];
  return { rubrik: nachBeob ? "Beobachtung" : "Ergebnis", richtig, falsch: falsch.map((text, i) => ({ text, grund: gruende[i]! })) };
};

/** je Karte eine andere Denkfrage (die Liste unter den Körben wiederholt sonst denselben Satz) */
const FRAGE_AUFBAU = ["Sagt der Satz, womit du den Versuch machst oder wie du ihn aufbaust?", "Passiert das erst im Versuch, oder bereitest du es vorher vor?", "Siehst du das beim Versuch, oder stellst du es vorher hin?"];
const FRAGE_BEOB = ["Kannst du das im Versuch sehen?", "Würdest du das mit den Augen sehen, wenn du den Versuch machst?", "Steht da, was passiert, und nicht, warum es passiert?"];
const FRAGE_ERG = ["Hast du das gesehen, oder folgt es aus dem, was du gesehen hast?", "Siehst du das im Versuch, oder schließt du es daraus?", "Ist das etwas, das man sehen kann, oder eine Schlussfolgerung?"];

function magnetProtokoll(level: Level, rng: Rng): Gen {
  const v = pick(rng, VERSUCHE);
  if (level === 1) {
    const vorrat: KorbKarte[] = [...v.aufbau.map((text) => ({ text, korb: 0 })), ...v.beobachtung.map((text) => ({ text, korb: 1 })), ...v.ergebnis.map((text) => ({ text, korb: 2 }))];
    const f = extraFrage(rng);
    const fehler1: Record<string, string> = {
      ...Object.fromEntries(v.aufbau.map((a, i) => [a, FRAGE_AUFBAU[i]!])),
      ...Object.fromEntries(v.beobachtung.map((b, i) => [b, FRAGE_BEOB[i]!])),
      ...Object.fromEntries(v.ergebnis.map((e, i) => [e, FRAGE_ERG[i]!])),
    };
    return aufgabe(`Versuchsfrage: ${v.frage}`, [
      step("Sortiere die Sätze in die Rubriken des Versuchsprotokolls.", [koerbe(rng, RUBRIKEN, vorrat, 6, fehler1)],
        "Aufbau: Was brauchst du und wie baust du es auf? Beobachtung: Was siehst du? Ergebnis: Was folgt daraus?", "Der Aufbau sagt, was du tust. Die Beobachtung sagt, was du siehst. Das Ergebnis sagt, was daraus folgt."),
      step(`Ein anderer Versuch, mit einem Magneten am Faden. In welche Rubrik gehört dieser Satz? „${f.e.satz}“`, [wahl(rng, f.richtigText, f.optionen.filter((o) => o.text !== f.richtigText))], "Brauchst du es, siehst du es, oder schließt du es aus dem Versuch?", `Der Satz gehört in die Rubrik ${f.richtigText}.`),
    ], `protokoll 1 ${v.frage} ${f.e.satz}`);
  }
  if (level === 2) {
    const vorrat: KorbKarte[] = [...v.beobachtung.map((text) => ({ text, korb: 0 })), ...v.ergebnis.map((text) => ({ text, korb: 1 }))];
    const fehler: Record<string, string> = {
      ...Object.fromEntries(v.ergebnis.map((e, i) => [e, FRAGE_ERG[i]!])),
      ...Object.fromEntries(v.beobachtung.map((b, i) => [b, FRAGE_BEOB[i]!])),
    };
    const frage = extraAuswahl(rng);
    return aufgabe(`Versuchsfrage: ${v.frage}`, [
      step("Trenne die Beobachtung vom Ergebnis. Sortiere die Sätze.", [koerbe(rng, ["Beobachtung", "Ergebnis"], vorrat, pick(rng, [4, 5, 6]), fehler)],
        "Die Beobachtung hast du gesehen. Das Ergebnis schließt du daraus.", "Was du siehst, ist die Beobachtung. Was du daraus folgerst, ist das Ergebnis."),
      step(`Ein anderer Versuch, mit einem Magneten am Faden. Welcher Satz gehört in die Rubrik „${frage.rubrik}“?`, [wahl(rng, frage.richtig, frage.falsch)], "Frag dich: Habe ich das gesehen oder daraus geschlossen?", frage.richtig),
    ], `protokoll 2 ${v.frage} ${frage.rubrik} ${frage.richtig}`);
  }
  // Stufe 3: fehlerhaftes Protokoll verbessern
  const gute = [v.beobachtung[1], v.beobachtung[2]];
  const schlecht = rng() < 0.5 ? v.schlecht : v.schlecht2;
  const saetze = shuffled(rng, [...gute, schlecht]);
  const fehlt = saetze.indexOf(schlecht);
  const protokoll: Content[] = [
    zeile("Versuchsfrage", v.frage),
    zeile("Aufbau", v.aufbau[0]),
    { t: "text", parts: [{ bold: "Beobachtung:" }] },
    ...saetze.map((s, i): Content => ({ t: "text", parts: [`${i + 1}. ${s}`] })),
    zeile("Ergebnis", v.ergebnis[0]),
  ];
  const optionen = shuffled(rng, [
    { text: v.beobNeu, ok: true, grund: "" },
    { text: v.ergebnis[0], ok: false, grund: "Siehst du das beim Versuch, oder schließt du es daraus?" },
    { text: v.aufbau[1], ok: false, grund: "Steht da, was du siehst, oder wie du den Versuch aufbaust?" },
    { text: schlecht, ok: false, grund: "Kannst du alles sehen, was in diesem Satz steht?" },
  ]);
  return aufgabe("Ein Protokoll ist nicht ganz richtig.", [
    step("Welcher Satz gehört nicht in die Beobachtung?", [...protokoll, { t: "choice", options: saetze.map((_, i) => `Satz ${i + 1}`), answer: [fehlt], mistakes: saetze.flatMap((_, option) => (option === fehlt ? [] : [{ option, message: option % 2 === 0 ? `Satz ${option + 1} sagt nur, was passiert. Wo steht in einem anderen Satz noch eine Erklärung dabei?` : `Bei Satz ${option + 1} kannst du zuschauen. Bei welchem Satz musst du erst nachdenken, ob er stimmt?` }])) }],
      "Frag dich bei jedem Satz: Habe ich das gesehen, oder erklärt der Satz etwas, was man nicht sehen kann?", `Satz ${fehlt + 1} enthält eine Erklärung. Die gehört in das Ergebnis, nicht in die Beobachtung.`),
    step(`Wie schreibst du Satz ${fehlt + 1} als reine Beobachtung?`, [{ t: "choice", options: optionen.map((o) => o.text), answer: [optionen.findIndex((o) => o.ok)], mistakes: optionen.flatMap((o, option) => (o.grund ? [{ option, message: o.grund }] : [])) }],
      "Schreib nur auf, was zu sehen war. Lass die Erklärung weg.", `Eine Beobachtung sagt nur, was du siehst: „${v.beobNeu}“`),
  ], `protokoll 3 ${v.frage} ${saetze.join("|")}`);
}

// ---------------------------------------------------------------------------
// magnet-magnetisieren

const MAGN = 0, ENTMAGN = 1, NICHTS = 2;
const VERFAHREN: KorbKarte[] = [
  { text: "Du streichst mit einem Magneten immer in dieselbe Richtung über den Nagel.", korb: MAGN },
  { text: "Du streichst mit dem Nordpol eines Magneten viele Male vom Kopf zur Spitze des Nagels.", korb: MAGN },
  { text: "Du streichst mit dem Südpol eines Magneten viele Male von der Spitze zum Kopf des Nagels.", korb: MAGN },
  { text: "Du erhitzt den Nagel stark in einer Flamme.", korb: ENTMAGN },
  { text: "Du lässt den Nagel viele Male hart auf den Boden fallen.", korb: ENTMAGN },
  { text: "Du schlägst mit einem Hammer fest auf den Nagel.", korb: ENTMAGN },
  { text: "Du spülst den Nagel mit Wasser ab.", korb: NICHTS },
  { text: "Du legst den Nagel auf ein Blatt Papier.", korb: NICHTS },
  { text: "Du malst den Nagel mit roter Farbe an.", korb: NICHTS },
];
const VERFAHREN_FEHLER: Record<string, string> = {
  "Du streichst mit einem Magneten immer in dieselbe Richtung über den Nagel.": "Was passiert mit den Elementarmagneten, wenn du immer in dieselbe Richtung streichst?",
  "Du streichst mit dem Nordpol eines Magneten viele Male vom Kopf zur Spitze des Nagels.": "Wie liegen die Elementarmagnete danach, wenn du viele Male in eine Richtung streichst?",
  "Du streichst mit dem Südpol eines Magneten viele Male von der Spitze zum Kopf des Nagels.": "Zieht der Südpol die Elementarmagnete im Nagel durcheinander oder bringt er sie in eine Ordnung?",
  "Du erhitzt den Nagel stark in einer Flamme.": "Was macht große Hitze mit der Ordnung der Elementarmagnete?",
  "Du lässt den Nagel viele Male hart auf den Boden fallen.": "Was machen viele harte Stöße mit den Elementarmagneten im Nagel?",
  "Du schlägst mit einem Hammer fest auf den Nagel.": "Was geschieht mit der Ordnung der Elementarmagnete, wenn du fest schlägst?",
  "Du spülst den Nagel mit Wasser ab.": "Ordnet Wasser die Elementarmagnete im Inneren des Nagels neu?",
  "Du legst den Nagel auf ein Blatt Papier.": "Verändert ein Blatt Papier etwas im Inneren des Nagels?",
  "Du malst den Nagel mit roter Farbe an.": "Kommt die Farbe an die Elementarmagnete im Inneren des Nagels?",
};
const MAGN_FRAGEN: { frage: string; richtig: string; falsch: { text: string; grund: string }[] }[] = [
  { frage: "Was passiert beim Streichen mit einem Magneten in den Elementarmagneten des Nagels?", richtig: "Sie richten sich in dieselbe Richtung aus.",
    falsch: [{ text: "Sie werden beim Streichen immer mehr.", grund: "Kann beim Streichen etwas im Nagel dazukommen?" }, { text: "Sie fallen beim Streichen aus dem Nagel heraus.", grund: "Verlässt beim Streichen etwas den Nagel, oder bewegt sich nur etwas in seinem Inneren?" }] },
  { frage: "Warum streichst du mit dem Magneten nicht hin und her?", richtig: "Sonst richten sich die Elementarmagnete nicht gleich aus.",
    falsch: [{ text: "Sonst wird der Magnet bei jedem Strich schwächer.", grund: "Wird der Magnet durch das Streichen schwächer, oder geht es um das Innere des Nagels?" }, { text: "Sonst wird der Nagel durch die Reibung zu heiß.", grund: "Wird ein Nagel beim Streichen spürbar heiß? Wohin zeigen die Elementarmagnete, wenn sich die Richtung dauernd ändert?" }] },
  { frage: "Warum zieht ein gut gestrichener Nagel Büroklammern an?", richtig: "Seine Elementarmagnete zeigen in dieselbe Richtung.",
    falsch: [{ text: "Er hat durch das Streichen mehr Eisen bekommen.", grund: "Kommt beim Streichen Eisen in den Nagel, oder ändert sich nur etwas in seinem Inneren?" }, { text: "Er ist durch das Streichen schwerer geworden.", grund: "Ziehen schwere Nägel Büroklammern stärker an als leichte?" }] },
];

/** Pol am Kopf und an der Spitze nach dem Streichen: Am Ende, wo der Magnet abgehoben wird, entsteht der ungleichnamige Pol. */
function polNachStreichen(pol: "N" | "S", richtung: "spitze" | "kopf"): { kopf: "N" | "S"; spitze: "N" | "S" } {
  const gegen = pol === "N" ? "S" : "N";
  return richtung === "spitze" ? { kopf: pol, spitze: gegen } : { kopf: gegen, spitze: pol };
}
const polName = (p: "N" | "S") => (p === "N" ? "Nordpol" : "Südpol");
const streichBild = (pol: "N" | "S", richtung: "spitze" | "kopf", caption?: string): Content => ({ t: "magnetszene", szene: { art: "streichen", pol, richtung }, ...(caption ? { caption } : {}) });
const KOMBIS: ["N" | "S", "spitze" | "kopf"][] = [["N", "spitze"], ["N", "kopf"], ["S", "spitze"], ["S", "kopf"]];
const richtungText = (r: "spitze" | "kopf") => (r === "spitze" ? "vom Kopf zur Spitze" : "von der Spitze zum Kopf");

function magnetMagnetisieren(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const f = pick(rng, MAGN_FRAGEN);
    return aufgabe("Ein Eisennagel soll magnetisch werden. Oder er soll nicht mehr magnetisch sein.", [
      step("Was passiert mit dem Nagel? Sortiere die Verfahren.", [koerbe(rng, ["magnetisiert den Nagel", "entmagnetisiert den Nagel", "ändert nichts"], VERFAHREN, 6, VERFAHREN_FEHLER)],
        "Überlege bei jedem Verfahren: Verändert es etwas im Inneren des Nagels, oder bleibt alles, wie es war?", "Streichen mit einem Magneten magnetisiert den Nagel. Hitze und harte Schläge entmagnetisieren ihn. Wasser, Papier und Farbe ändern nichts."),
      step(f.frage, [wahl(rng, f.richtig, f.falsch)], "Denk an das Modell der Elementarmagnete.", f.richtig),
    ], `magnetisieren 1 ${f.frage}`);
  }
  if (level === 2) {
    const zweite = pick(rng, [
      { frage: "Du streichst jetzt in die andere Richtung über den Nagel. Was passiert mit den Polen?", richtig: "Kopf und Spitze tauschen ihre Pole.", falsch: [{ text: "Nichts. Die Pole bleiben, wie sie waren.", grund: "Du streichst jetzt andersherum. Was machen die Elementarmagnete dabei?" }, { text: "Der Nagel hat jetzt gar keine Pole mehr.", grund: "Richten sich die Elementarmagnete beim Streichen aus, oder verschwinden sie?" }] },
      { frage: "Du streichst viel öfter in dieselbe Richtung über den Nagel. Was ändert sich?", richtig: "Der Nagel wird stärker magnetisch.", falsch: [{ text: "Kopf und Spitze tauschen ihre Pole.", grund: "Du streichst weiter in dieselbe Richtung. Hat sich dabei die Richtung geändert?" }, { text: "Der Nagel wird unmagnetisch.", grund: "Was passiert mit den Elementarmagneten, wenn du immer wieder in dieselbe Richtung streichst?" }] },
    ]);
    if (rng() < 0.5) {
      const [pol, richtung] = pick(rng, KOMBIS);
      const ende = polNachStreichen(pol, richtung);
      return mitAltemKey(aufgabe("Ein Eisennagel wird mit einem Magneten gestrichen.", [
        step(`Der Nagel wird mit dem ${polName(pol)} des Magneten ${richtungText(richtung)} gestrichen. Beschrifte links den Kopf und rechts die Spitze des Nagels mit N oder S.`,
          [streichBild(pol, richtung, "Der Nagel: Kopf links, Spitze rechts."), magnetGap({ modus: "pole", magnete: [magnet(ende.kopf === "N")], gesucht: [0, 1], name: "Nagel", polNamen: ["Kopf", "Spitze"] })],
          "Wo wird der Magnet abgehoben? Welcher Pol liegt dort, ein gleicher oder ein anderer als der Streichpol?", `Kopf: ${polName(ende.kopf)}, Spitze: ${polName(ende.spitze)}. Am Ende des Strichs liegt der ungleichnamige Pol.`, { keyInstruction: `Der Nagel wird mit dem ${polName(pol)} des Magneten ${richtungText(richtung)} gestrichen. Beschrifte Kopf und Spitze des Nagels mit N oder S.` }),
        step(zweite.frage, [wahl(rng, zweite.richtig, zweite.falsch)], "Beim Streichen richten sich die Elementarmagnete aus.", zweite.richtig),
      ], `magnetisieren 2a ${pol} ${richtung} ${zweite.frage}`), ALT_INTRO);
    }
    const ziel = pick(rng, [{ stelle: "spitze" as const, pol: "N" as const }, { stelle: "spitze" as const, pol: "S" as const }, { stelle: "kopf" as const, pol: "N" as const }, { stelle: "kopf" as const, pol: "S" as const }]);
    const passt = KOMBIS.filter(([p, r]) => polNachStreichen(p, r)[ziel.stelle] === ziel.pol);
    const richtigK = pick(rng, passt);
    const falsche = KOMBIS.filter((k) => !passt.includes(k));
    const karten = shuffled(rng, [richtigK, ...falsche]);
    const richtigIdx = karten.indexOf(richtigK);
    const stellenName = ziel.stelle === "spitze" ? "die Spitze" : "der Kopf";
    const stelleAkk = ziel.stelle === "spitze" ? "die Spitze" : "den Kopf";
    return mitAltemKey(aufgabe("Ein Eisennagel wird mit einem Magneten gestrichen.", [
      step(`${ziel.stelle === "spitze" ? "Die Spitze" : "Der Kopf"} des Nagels soll ${ziel.pol === "N" ? "ein Nordpol" : "ein Südpol"} werden. Welcher Versuch klappt?`, [{
        t: "choice", options: karten.map((_, i) => `Versuch ${String.fromCharCode(65 + i)}`), answer: [richtigIdx],
        cards: karten.map(([p, r]) => streichBild(p, r)),
        mistakes: karten.flatMap(([p, r], option) => (option === richtigIdx ? [] : [{ option, message: `Hier wird ${stellenName} ${polName(polNachStreichen(p, r)[ziel.stelle])}. ${option % 2 === 0 ? `Wo wird bei Versuch ${String.fromCharCode(65 + option)} der Magnet abgehoben?` : `Welcher Pol entsteht bei Versuch ${String.fromCharCode(65 + option)} am Ende des Strichs?`}` }])),
      }], "Wo wird der Magnet abgehoben? Welcher Pol liegt dort, ein gleicher oder ein anderer als der Streichpol?", `Nur dieser Versuch macht ${stelleAkk} zum ${polName(ziel.pol)}.`),
      step(zweite.frage, [wahl(rng, zweite.richtig, zweite.falsch)], "Beim Streichen richten sich die Elementarmagnete aus.", zweite.richtig),
    ], `magnetisieren 2b ${zweite.frage} ${ziel.stelle} ${ziel.pol} ${karten.map((k) => k.join("")).join("")}`), ALT_INTRO);
  }
  // Stufe 3: Entmagnetisieren planen (vor der Messung) und die Messreihe auswerten
  const behandlung = pick(rng, [
    { was: "Der Nagel wird immer wieder aus 1 m Höhe auf den Boden fallen gelassen.", kopf: "Zahl der Fälle", einheit: (i: number) => `${i * 10} Fälle`, tun: "fallen lassen" },
    { was: "Der Nagel wird mehrmals mit einem Hammer geschlagen.", kopf: "Zahl der Schläge", einheit: (i: number) => `${i * 5} Schläge`, tun: "mit dem Hammer schlagen" },
    { was: "Der Nagel wird mit einem Gasbrenner erhitzt. Ein Erwachsener macht das.", kopf: "Zeit in der Flamme", einheit: (i: number) => `${i * 20} Sekunden`, tun: "erhitzen" },
    { was: "Der Nagel wird in einer Dose lange und kräftig geschüttelt.", kopf: "Zeit in der Dose", einheit: (i: number) => `${i * 30} Sekunden`, tun: "in einer Dose schütteln" },
    { was: "Der Nagel wird immer wieder hart gegen eine Eisenplatte geklopft.", kopf: "Zahl der Klopfer", einheit: (i: number) => `${i * 10} Klopfer`, tun: "gegen die Eisenplatte klopfen" },
  ]);
  const werte = pick(rng, [[3, 2, 1, 0], [4, 2, 1, 0], [4, 3, 1, 0], [3, 1, 0], [4, 2, 0], [5, 3, 1, 0], [5, 2, 1, 0], [4, 3, 2, 0], [5, 4, 2, 0], [5, 3, 0]]);
  const tab: Content = { t: "table", head: [[behandlung.kopf], ["hängende Büroklammern"]], rows: werte.map((w, i) => [[i === 0 ? "vorher" : behandlung.einheit(i)], [String(w)]]) };
  const planOk = `Zwei gleiche Nägel nehmen, nur einen ${behandlung.tun} und beide an Büroklammern halten.`;
  const plan = step("Du willst prüfen, ob diese Behandlung den Nagel wirklich entmagnetisiert. Wie planst du den Versuch?", [wahl(rng, planOk, [
    { text: `Einen Nagel ${behandlung.tun} und dann nur anschauen, ob er anders aussieht.`, grund: "Kannst du einem Nagel ansehen, ob er noch Büroklammern festhält?" },
    { text: `Zwei Nägel nehmen, beide ${behandlung.tun} und nur einen an Büroklammern halten.`, grund: "Wenn beide Nägel behandelt werden: Womit vergleichst du dann das Ergebnis?" },
  ])], "Womit vergleichst du den behandelten Nagel? Was soll bei beiden gleich sein?", planOk);
  const deut = step("Der Versuch wurde so durchgeführt. Der zweite Nagel hielt immer gleich viele Büroklammern. Was zeigt die Messreihe des behandelten Nagels?", [tab, wahl(rng, "Der Nagel wird nach und nach unmagnetisch.", [
    { text: "Der Nagel wird immer stärker magnetisch.", grund: "Was passiert mit den Zahlen in der rechten Spalte von oben nach unten?" },
    { text: "Der Nagel bleibt gleich stark magnetisch.", grund: "Vergleiche die erste und die letzte Zahl. Sind sie gleich?" },
  ])], "Lies die rechte Spalte von oben nach unten.", "Je länger die Behandlung dauert, desto weniger Büroklammern hängen am Nagel.", { keyInstruction: "Der Versuch wurde so durchgeführt. Was zeigt die Messreihe?" });
  return aufgabe(`Ein gestrichener Nagel hält zu Beginn einige Büroklammern fest. ${behandlung.was}`, [plan, deut], `magnetisieren 3 ${behandlung.kopf} ${werte.join("")}`);
}

// ---------------------------------------------------------------------------

export const phy5MagnetModellBlocks: BlockDef[] = [
  block("magnet-protokoll", magnetProtokoll),
  block("magnet-magnetisieren", magnetMagnetisieren),
];
