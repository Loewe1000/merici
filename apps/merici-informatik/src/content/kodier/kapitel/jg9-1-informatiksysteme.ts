/**
 * Jahrgang 9, Kapitel 1 Informatiksysteme (Unterkapitel jg9-1-1 Hardware und ihre Aufgaben, jg9-1-2 EVA-Prinzip,
 * jg9-1-3 Ein- und Ausgabegeräte). Je Unterkapitel sieben Übungen: zuerst die Erarbeitung (Info-Kasten und eine leichte
 * Frage), danach geführt vor frei. Alle Generatoren ziehen Geräte, Alltagskontexte und Formulierungen aus großen Listen.
 */
import type { Anzeige, AufgabeB, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ, KZelle } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf } from "./hilfen";

const ORT_HARDWARE = "jg9-1-1";
const ORT_EVA = "jg9-1-2";
const ORT_GERAETE = "jg9-1-3";

// ---------------------------------------------------------------------------
// Gemeinsame Hilfen

type Art = "der" | "die" | "das";
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const AKKUSATIV: Readonly<Record<Art, string>> = { der: "den", die: "die", das: "das" };
const PRONOMEN: Readonly<Record<Art, string>> = { der: "Er", die: "Sie", das: "Es" };

interface Opt {
  text: string;
  richtig: boolean;
  hinweis?: string;
  fehlercode?: string;
}

/** Antwortoptionen mischen und mit ids versehen; `richtige` sind die ids der richtigen Optionen */
function optionenVon(z: Zufall, liste: readonly Opt[]): { optionen: AufgabeS["optionen"]; richtige: string[] } {
  const m = z.mischen(liste).map((o, i) => ({ ...o, id: `o${i}` }));
  return {
    optionen: m.map((o) => ({
      id: o.id,
      anzeige: { art: "text" as const, text: o.text },
      text: o.text,
      ...(o.richtig ? {} : { hinweis: o.hinweis, fehlercode: o.fehlercode }),
    })),
    richtige: m.filter((o) => o.richtig).map((o) => o.id),
  };
}

/** Karten für die Reihenfolge: gemischt (nie schon richtig), ids nach der Anfangsreihenfolge */
function kartenOrdnen(z: Zufall, richtig: readonly string[]): { karten: AufgabeO["karten"]; loesung: string[] } {
  let gemischt = z.mischen(richtig);
  while (gemischt.every((t, i) => t === richtig[i])) gemischt = z.mischen(richtig);
  const karten = gemischt.map((text, i) => ({ id: `k${i}`, anzeige: { art: "text" as const, text } }));
  return { karten, loesung: richtig.map((t) => karten.find((k) => k.anzeige.text === t)!.id) };
}

const textReiz = (text: string): Anzeige => ({ art: "text", text });

// ---------------------------------------------------------------------------
// jg9-1-1 Hardware und ihre Aufgaben

interface Bauteil {
  /** So steht es in Antworten und Tabellen */
  name: string;
  /** So steht es im Satz */
  singular: string;
  art: Art;
  /** Aufgabe als Satzende nach „Das Bauteil …“ (dritte Person) */
  tut: readonly string[];
  /** Kurze Aufgabe für Karten und Tabellen */
  kurz: readonly string[];
  /** Geschichten aus dem Alltag, jede mit der Frage am Ende */
  szenen: readonly string[];
  /** Hilfe ohne den Namen zu nennen */
  hilfe: string;
  /** Erlaubte Antworten beim Eintippen */
  aliase: readonly string[];
}

const BAUTEILE: readonly Bauteil[] = [
  {
    name: "Prozessor (CPU)",
    singular: "Prozessor",
    art: "der",
    tut: ["führt die Befehle eines Programms aus", "rechnet und trifft Entscheidungen", "arbeitet ein Programm Schritt für Schritt ab"],
    kurz: ["rechnet und führt Befehle aus", "arbeitet Programme ab"],
    szenen: [
      "Die Supermarktkasse zeigt nach dem Einscannen sofort die Summe aller Preise. Welches Bauteil erledigt die Rechnung dahinter?",
      "Du spielst ein Spiel, und die Konsole wertet blitzschnell aus, ob deine Figur eine Münze berührt. Welches Bauteil übernimmt diese Auswertung?",
      "Eine Ampelsteuerung schaltet nach einem fest eingebauten Programm um. Welches Bauteil ist der Kopf dieser Steuerung?",
    ],
    hilfe: "Dieses Bauteil gilt als das Gehirn des Computers.",
    aliase: ["Prozessor", "CPU", "Hauptprozessor", "Prozessor (CPU)"],
  },
  {
    name: "Arbeitsspeicher (RAM)",
    singular: "Arbeitsspeicher",
    art: "der",
    tut: ["hält die Programme und Daten bereit, die gerade laufen", "merkt sich kurz, womit der Computer gerade arbeitet", "ist der schnelle Zwischenspeicher, der beim Ausschalten leer wird"],
    kurz: ["merkt sich Daten nur kurz", "hält die laufenden Programme bereit"],
    szenen: [
      "Auf dem Smartphone sind fünf Apps gleichzeitig offen, und das Wechseln zwischen ihnen geht flott. Welches Bauteil macht das möglich?",
      "Der Strom fällt aus, und der Text, den du noch nicht gespeichert hattest, ist weg. Welches Bauteil hat ihn vergessen?",
      "Der Laptop wird langsam, weil zu viele Programme offen sind. Welches Bauteil ist dafür zu voll?",
    ],
    hilfe: "Dieses Bauteil ist schnell, vergisst aber alles, wenn der Strom weg ist.",
    aliase: ["Arbeitsspeicher", "RAM", "Arbeitsspeicher (RAM)"],
  },
  {
    name: "Festplatte oder SSD",
    singular: "Festplatte",
    art: "die",
    tut: ["speichert Dateien und Programme dauerhaft", "behält die Daten auch ohne Strom", "ist der Ort, an dem deine Fotos und Dokumente liegen"],
    kurz: ["speichert Daten dauerhaft", "bewahrt Fotos und Dokumente auf"],
    szenen: [
      "Du schaltest das Tablet aus, und die Fotos sind morgen noch da. Welches Bauteil hat sie über Nacht bewahrt?",
      "Auf dem Computer ist kein Platz mehr für neue Videos. Welches Bauteil ist dafür voll?",
      "Nutrotto kopiert ein Spiel auf den Computer. Auf welchem Bauteil liegt es danach?",
    ],
    hilfe: "Dieses Bauteil ist der Dauerspeicher des Computers.",
    aliase: ["Festplatte", "SSD", "HDD", "Festplatte oder SSD", "SSD oder Festplatte", "Festplatte/SSD", "SSD/Festplatte", "Dauerspeicher", "USB-Stick", "SD-Karte", "Speicherkarte"],
  },
  {
    name: "Mainboard",
    singular: "Mainboard",
    art: "das",
    tut: ["verbindet alle Bauteile miteinander", "ist die große Platine, in die Prozessor und Arbeitsspeicher gesteckt werden", "leitet die Daten zwischen den Bauteilen weiter"],
    kurz: ["verbindet alle Teile", "trägt Prozessor und Arbeitsspeicher"],
    szenen: [
      "Prozessor, Arbeitsspeicher und Grafikkarte sind in einem Computer zusammen eingebaut. Woran sind sie alle angeschlossen?",
      "Du öffnest einen PC und siehst viele feine Leiterbahnen zwischen allen Steckplätzen. Zu welchem Bauteil gehören sie?",
      "Nutrotto baut einen Computer. Prozessor und Arbeitsspeicher brauchen einen Platz mit Steckplätzen. Welches Bauteil bietet ihn?",
    ],
    hilfe: "Dieses Bauteil ist eine große Platine mit vielen Steckplätzen.",
    aliase: ["Mainboard", "Hauptplatine", "Motherboard", "Platine"],
  },
  {
    name: "Grafikkarte",
    singular: "Grafikkarte",
    art: "die",
    tut: ["berechnet das Bild für den Monitor", "rechnet die Bilder von Spielen und Videos aus", "erzeugt das Bild, das du auf dem Bildschirm siehst"],
    kurz: ["berechnet das Bild", "erzeugt Bilder für den Monitor"],
    szenen: [
      "Das Spiel ruckelt, obwohl genug Arbeitsspeicher da ist, und der Bildaufbau kommt nicht nach. Welches Bauteil ist zu schwach?",
      "Nutrotto schließt einen zweiten Monitor an. Welches Bauteil liefert das Bild dafür?",
      "Ein 3D-Spiel braucht sehr viele Bildberechnungen. Welches Bauteil nimmt dem Prozessor diese Arbeit ab?",
    ],
    hilfe: "Dieses Bauteil kümmert sich um alles, was du auf dem Bildschirm siehst.",
    aliase: ["Grafikkarte", "GPU", "Grafikprozessor"],
  },
  {
    name: "Netzteil",
    singular: "Netzteil",
    art: "das",
    tut: ["versorgt alle Bauteile mit Strom", "wandelt den Strom aus der Steckdose für den Computer um", "sorgt dafür, dass jedes Bauteil die richtige Spannung bekommt"],
    kurz: ["liefert Strom", "wandelt Steckdosenstrom um"],
    szenen: [
      "Nach einem Gewitter bleibt der Computer ganz dunkel, und kein Lämpchen leuchtet. Welches Bauteil ist vermutlich durchgebrannt?",
      "Nutrotto zieht das Kabel aus der Steckdose und baut das Bauteil aus, an dem es hing. Welches ist das?",
      "Eine neue Grafikkarte braucht viel Leistung, und der Computer bekommt plötzlich zu wenig davon. Welches Bauteil muss stärker sein?",
    ],
    hilfe: "Dieses Bauteil hängt am Kabel zur Steckdose.",
    aliase: ["Netzteil"],
  },
  {
    name: "Lüfter (Kühler)",
    singular: "Lüfter",
    art: "der",
    tut: ["kühlt den Prozessor, damit er nicht zu heiß wird", "bläst die warme Luft aus dem Gehäuse", "sorgt dafür, dass der Computer nicht überhitzt"],
    kurz: ["kühlt den Prozessor", "bläst warme Luft heraus"],
    szenen: [
      "Der Laptop wird beim Spielen sehr heiß und rauscht laut. Welches Bauteil dreht dann auf Hochtouren?",
      "Staub verstopft die Luftwege, und der Prozessor wird zu heiß. Welches Bauteil muss Nutrotto reinigen?",
      "Beim Rechnen entsteht Wärme im Gehäuse. Welches Bauteil sorgt für Luftzug?",
    ],
    hilfe: "Dieses Bauteil dreht sich und bewegt Luft.",
    aliase: ["Lüfter", "Kühler", "Ventilator", "Lüfter (Kühler)", "Kühlkörper", "Kühlung", "CPU-Kühler", "Prozessorkühler", "Gehäuselüfter"],
  },
  {
    name: "Netzwerkkarte (WLAN)",
    singular: "Netzwerkkarte",
    art: "die",
    tut: ["verbindet den Computer über Kabel oder WLAN mit dem Netz", "sendet und empfängt Daten im Netzwerk", "stellt die Verbindung zum Internet her"],
    kurz: ["verbindet mit dem Netz", "sendet und empfängt Daten per WLAN"],
    szenen: [
      "Der Computer kann keine Webseite laden, sonst funktioniert alles. Welches Bauteil ist vermutlich defekt?",
      "Nutrotto sitzt im Garten und will ins Internet. Welches Bauteil des Computers fängt das Funksignal des Routers auf?",
      "Der PC soll ohne Kabel Daten mit dem Drucker im Nachbarraum austauschen. Welches Bauteil macht das möglich?",
    ],
    hilfe: "Dieses Bauteil kümmert sich um die Verbindung nach außen.",
    aliase: ["Netzwerkkarte", "WLAN-Karte", "WLAN", "LAN-Karte", "Netzwerkadapter", "Netzwerkkarte (WLAN)"],
  },
];

const anfang = (b: Bauteil): string => `Der Name beginnt mit „${b.singular[0]}“.`;
const bauteilHinweis = (a: Bauteil, schluss: string): string => `${cap(a.art)} ${a.singular} ${a.tut[0]}. ${schluss}`;

export const JG9_HW_BAUTEIL_AUFGABE_ID = "jg9-hw-bauteil-aufgabe";

/** Erarbeitung: Welches Bauteil hat diese Aufgabe? */
export function jg9HwBauteilAufgabe(seed: number): AufgabeS {
  const z = zufall(seed);
  const b = z.pick(BAUTEILE);
  const tut = z.pick(b.tut);
  const andere = z.auswahl(
    BAUTEILE.filter((x) => x !== b),
    3,
  );
  const { optionen, richtige } = optionenVon(z, [
    { text: b.name, richtig: true },
    ...andere.map((a) => ({ text: a.name, richtig: false, hinweis: bauteilHinweis(a, "Gefragt ist aber ein anderes Bauteil."), fehlercode: "bauteil-verwechselt" })),
  ]);
  return {
    id: JG9_HW_BAUTEIL_AUFGABE_ID,
    seed,
    format: "S",
    ...kopf(ORT_HARDWARE),
    titel: "Welches Bauteil ist das?",
    auftrag: `Nutrotto schaut in einen Computer. Welches Bauteil ${tut}?`,
    info: {
      titel: "Bauteile im Computer",
      absaetze: [
        "Ein Computer besteht aus vielen Bauteilen, und jedes hat eine feste Aufgabe. Zusammen arbeiten sie als ein System.",
        "Der Prozessor rechnet. Der Arbeitsspeicher merkt sich kurz, was gerade gebraucht wird. Die Festplatte oder SSD speichert dauerhaft. Das Mainboard verbindet alles.",
        "Manche Bauteile haben Kurznamen: CPU für den Prozessor, RAM für den Arbeitsspeicher, GPU für den Grafikprozessor der Grafikkarte, HDD für die klassische Festplatte und SSD für die schnelle Festplatte ohne bewegliche Teile.",
      ],
      anzeige: { art: "tabelle", kopf: ["Bauteil", "Aufgabe"], zeilen: BAUTEILE.map((x) => [x.name, cap(x.kurz[0])]) },
    },
    tipps: ["Lies, was das Bauteil tut. Überlege, ob es rechnet, speichert, verbindet, versorgt oder kühlt.", b.hilfe, anfang(b)],
    erklaerung: `${cap(b.art)} ${b.singular} ${tut}. Zum Vergleich: ${andere.map((a) => `${cap(a.art)} ${a.singular} ${a.kurz[0]}`).join(". ")}.`,
    reiz: textReiz(`Welches Bauteil ${tut}?`),
    ohneBuehne: true,
    optionen,
    richtig: richtige[0],
  };
}

export const JG9_HW_BAUTEILE_ZUORDNEN_ID = "jg9-hw-bauteile-zuordnen";

/** Z: Vier Bauteile und ihre Aufgaben zuordnen */
export function jg9HwBauteileZuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const gew = z.auswahl(BAUTEILE, 4);
  const texte = gew.map((b) => cap(z.pick(b.kurz)));
  const reihe = z.mischen(gew.map((_, i) => i));
  const links = gew.map((b, i) => ({ id: `l${i}`, anzeige: textReiz(b.name) }));
  const rechts = reihe.map((i, pos) => ({ id: `r${pos}`, anzeige: textReiz(texte[i]) }));
  const loesung = Object.fromEntries(gew.map((_, i) => [`l${i}`, `r${reihe.indexOf(i)}`]));
  const beispiel = z.int(0, gew.length - 1);
  return {
    id: JG9_HW_BAUTEILE_ZUORDNEN_ID,
    seed,
    format: "Z",
    ...kopf(ORT_HARDWARE),
    titel: "Bauteile und ihre Aufgaben",
    auftrag: "Nutrotto sortiert Bauteile. Ordne jedem Bauteil seine Aufgabe zu.",
    tipps: [
      "Beginne mit dem Bauteil, bei dem du dir am sichersten bist.",
      "Jedes Bauteil passt zu genau einer Aufgabe. Wenn du die sicheren Paare gelegt hast, bleiben weniger Karten übrig.",
      `Nimm „${gew[beispiel].name}“ und frage dich: Rechnet es, merkt es sich etwas, speichert es, verbindet es, liefert es Strom, kühlt es oder erzeugt es ein Bild?`,
    ],
    erklaerung: gew.map((b, i) => `${b.name}: ${texte[i]}.`).join("\n"),
    links,
    rechts,
    loesung,
    hinweis: "Lies bei jeder Karte genau, was das Bauteil tut. Rechnen, Merken, Speichern, Verbinden, Strom und Kühlen sind verschiedene Aufgaben.",
  };
}

export const JG9_HW_BAUTEIL_SZENARIO_ID = "jg9-hw-bauteil-szenario";

/** S: Eine Geschichte aus dem Alltag, welches Bauteil ist gemeint? */
export function jg9HwBauteilSzenario(seed: number): AufgabeS {
  const z = zufall(seed);
  const b = z.pick(BAUTEILE);
  const szene = z.pick(b.szenen);
  const andere = z.auswahl(
    BAUTEILE.filter((x) => x !== b),
    3,
  );
  const { optionen, richtige } = optionenVon(z, [
    { text: b.name, richtig: true },
    ...andere.map((a) => ({ text: a.name, richtig: false, hinweis: bauteilHinweis(a, "Das passt nicht zu dem, was in der Geschichte geschieht."), fehlercode: "bauteil-verwechselt" })),
  ]);
  return {
    id: JG9_HW_BAUTEIL_SZENARIO_ID,
    seed,
    format: "S",
    ...kopf(ORT_HARDWARE),
    titel: "Welches Bauteil steckt dahinter?",
    auftrag: szene,
    tipps: ["Überlege, was in der Geschichte gebraucht wird oder schiefgeht: rechnen, merken, speichern, verbinden, Strom, Kühlung oder Bild?", b.hilfe, anfang(b)],
    erklaerung: `${cap(b.art)} ${b.singular} ${b.tut[0]}. Darum passt es zu dieser Geschichte. Die anderen Bauteile haben andere Aufgaben.`,
    reiz: textReiz(szene),
    ohneBuehne: true,
    optionen,
    richtig: richtige[0],
  };
}

export const JG9_HW_DAUERSPEICHER_ID = "jg9-hw-dauerspeicher";

const DAUERSPEICHER = ["Festplatte", "SSD", "USB-Stick", "SD-Karte"] as const;
const KEIN_DAUERSPEICHER: readonly { name: string; hinweis: string }[] = [
  { name: "Arbeitsspeicher", hinweis: "Der Arbeitsspeicher vergisst alles, sobald der Strom weg ist. Er hält nur kurz fest, was gerade gebraucht wird." },
  { name: "Prozessor", hinweis: "Der Prozessor rechnet, er speichert aber keine Dateien." },
  { name: "Mainboard", hinweis: "Das Mainboard verbindet die Bauteile, es speichert keine Dateien." },
  { name: "Netzteil", hinweis: "Das Netzteil liefert Strom, es speichert nichts." },
  { name: "Lüfter", hinweis: "Der Lüfter kühlt, er speichert nichts." },
];

/** S mehrfach: Welche Teile behalten ihre Daten ohne Strom? */
export function jg9HwDauerspeicher(seed: number): AufgabeS {
  const z = zufall(seed);
  const n = z.int(2, 3);
  const richtige = z.auswahl(DAUERSPEICHER, n);
  const falsche = z.auswahl(KEIN_DAUERSPEICHER, 5 - n);
  const { optionen, richtige: ids } = optionenVon(z, [
    ...richtige.map((name) => ({ text: name, richtig: true })),
    ...falsche.map((f) => ({ text: f.name, richtig: false, hinweis: f.hinweis, fehlercode: "speicher-verwechselt" })),
  ]);
  return {
    id: JG9_HW_DAUERSPEICHER_ID,
    seed,
    format: "S",
    ...kopf(ORT_HARDWARE),
    titel: "Wer behält die Daten?",
    auftrag: "Nutrotto schaltet den Computer aus. Welche Teile behalten ihre Daten trotzdem? Es können mehrere richtig sein.",
    info: {
      titel: "Dauerhaft oder nur kurz",
      absaetze: [
        "Der Arbeitsspeicher merkt sich nur, solange der Strom fließt. Beim Ausschalten wird er leer.",
        "Dauerspeicher wie Festplatte, SSD, USB-Stick oder SD-Karte behalten ihre Daten auch ohne Strom. Deshalb speicherst du Dateien dort.",
      ],
    },
    tipps: [
      "Frage dich bei jedem Teil: Bleiben meine Fotos darin, wenn der Strom weg ist?",
      "Teile, die nur rechnen, verbinden oder kühlen, speichern keine Dateien.",
      `Es sind genau ${n} Teile richtig. Zähle deine Auswahl nach.`,
    ],
    erklaerung: `Diese Teile behalten ihre Daten ohne Strom: ${richtige.join(", ")}. Die anderen speichern nichts dauerhaft: ${falsche.map((f) => f.name).join(", ")}.`,
    reiz: textReiz("Teile im und am Computer"),
    ohneBuehne: true,
    optionen,
    richtig: ids[0],
    richtigMehrere: ids,
  };
}

export const JG9_HW_WEG_DER_DATEN_ID = "jg9-hw-weg-der-daten";

const OBJEKTE_HW = ["Spiel", "Video", "Foto", "Zeichenprogramm", "Quiz", "Lernprogramm"] as const;
const LIEDER_HW = [
  { ein: "ein Lied", nom: "Das Lied" },
  { ein: "ein Hörspiel", nom: "Das Hörspiel" },
  { ein: "einen Podcast", nom: "Der Podcast" },
  { ein: "eine Sprachnachricht", nom: "Die Sprachnachricht" },
] as const;

const startVon = (z: Zufall, ort: string): string =>
  ort === "SSD" ? z.pick(["liegt auf der SSD", "wartet auf der SSD"]) : z.pick(["ist auf der Festplatte gespeichert", "liegt auf der Festplatte"]);

/** O: Der Weg der Daten vom Dauerspeicher bis zum Bild oder Ton */
export function jg9HwWegDerDaten(seed: number): AufgabeO {
  const z = zufall(seed);
  const ort = z.pick(["SSD", "Festplatte"]);
  let richtig: string[];
  let auftrag: string;
  let start: string;
  let gegenstand: string;
  if (z.next() < 0.5) {
    const objekt = z.pick(OBJEKTE_HW);
    start = startVon(z, ort);
    richtig = [
      `Das ${objekt} ${start}`,
      "Der Computer lädt es in den Arbeitsspeicher",
      z.pick(["Der Prozessor führt die Befehle aus", "Der Prozessor rechnet mit den Daten", "Der Prozessor verarbeitet die Daten"]),
      "Die Grafikkarte berechnet das Bild",
      z.pick(["Der Monitor zeigt das Bild an", "Der Beamer zeigt das Bild an", "Der Fernseher zeigt das Bild an"]),
    ];
    gegenstand = `das ${objekt}`;
    auftrag = `Nutrotto startet ein ${objekt}. Bringe den Weg der Daten im Computer in die richtige Reihenfolge.`;
  } else {
    const o = z.pick(LIEDER_HW);
    start = startVon(z, ort);
    richtig = [
      `${o.nom} ${start}`,
      "Der Computer lädt die Datei in den Arbeitsspeicher",
      z.pick(["Der Prozessor verarbeitet die Daten", "Der Prozessor rechnet die Töne aus"]),
      z.pick(["Der Lautsprecher spielt den Ton ab", "Der Kopfhörer spielt den Ton ab", "Die Box spielt den Ton ab"]),
    ];
    gegenstand = o.nom.charAt(0).toLowerCase() + o.nom.slice(1);
    auftrag = `Nutrotto spielt ${o.ein} ab. Bringe den Weg der Daten im Computer in die richtige Reihenfolge.`;
  }
  const { karten, loesung } = kartenOrdnen(z, richtig);
  return {
    id: JG9_HW_WEG_DER_DATEN_ID,
    seed,
    format: "O",
    ...kopf(ORT_HARDWARE),
    titel: "Der Weg der Daten",
    auftrag,
    tipps: [
      `Überlege, wo ${gegenstand} liegt, bevor der Computer etwas damit macht, und was du am Ende davon siehst oder hörst.`,
      "Frage dich bei jeder Karte: Von wo kommen die Daten, und wohin geben sie das Ergebnis weiter?",
      "Der Prozessor kann nur mit Daten arbeiten, die schnell erreichbar sind. Überlege, wo sie dafür liegen müssen.",
    ],
    erklaerung: `Die Daten wandern von der ${ort} in den Arbeitsspeicher. Der Prozessor arbeitet damit, danach folgt das Ergebnis.\n${richtig.map((t, i) => `${i + 1}. ${t}`).join("\n")}`,
    karten,
    loesung,
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Frage dich bei jedem Schritt: Was passiert zuerst, und was braucht der nächste Schritt?",
  };
}

export const JG9_HW_BAUTEIL_TABELLE_ID = "jg9-hw-bauteil-tabelle";

/** K: Zu vier Aufgaben das Bauteil eintippen */
export function jg9HwBauteilTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const gew = z.auswahl(BAUTEILE, 4);
  const zeilen: KZelle[][] = gew.map((b) => [cap(z.pick(b.tut)), { erwartet: b.aliase, platzhalter: "Bauteil" }]);
  return {
    id: JG9_HW_BAUTEIL_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_HARDWARE),
    titel: "Bauteil-Steckbrief",
    auftrag: "Zu jeder Aufgabe fehlt das Bauteil. Tippe seinen Namen in die weiße Zelle.",
    tipps: [
      "Lies jede Aufgabe einzeln. Beginne mit der, die du am sichersten kennst.",
      "Kurznamen wie CPU, RAM oder GPU sind erlaubt. Die GPU ist der Grafikprozessor.",
      "Vier verschiedene Bauteile kommen vor, jedes nur einmal. Streiche die Namen durch, die du schon eingetragen hast.",
    ],
    erklaerung: gew.map((b) => `${b.name}: ${b.kurz[0]}.`).join("\n"),
    kopf: ["Aufgabe", "Bauteil"],
    zeilen,
    hinweis: "Vergleiche die Aufgabe mit dem, was du über die Bauteile weißt: Rechnen, Merken, Speichern, Verbinden, Bild, Strom, Kühlen, Netz.",
  };
}

// Dieses Beispiel stand schon im Gerüst und bleibt unverändert (Kennung, Inhalt, Reihenfolge der Optionen)
const EINGABEGERAETE = ["Tastatur", "Maus", "Mikrofon", "Webcam", "Scanner", "Joystick", "Grafiktablett"] as const;
/** Ausgabegeräte mit dem, was sie tun (alle männlich: „Der Monitor zeigt …“) */
const AUSGABEGERAETE = [
  { name: "Monitor", tut: "zeigt Bilder und Text an" },
  { name: "Drucker", tut: "bringt Text und Bilder auf Papier" },
  { name: "Lautsprecher", tut: "gibt Töne aus" },
  { name: "Beamer", tut: "wirft das Bild an die Wand" },
  { name: "Kopfhörer", tut: "spielt Töne in deine Ohren" },
] as const;

export const JG9_HARDWARE_EINGABE_ID = "jg9-hardware-eingabegeraete";

/** Mehrfachauswahl: Welche Geräte sind Eingabegeräte? (zwei oder drei richtige unter fünf) */
export function jg9HardwareEingabegeraete(seed: number): AufgabeS {
  const z = zufall(seed);
  const nRichtig = z.int(2, 3);
  const richtige = z.auswahl(EINGABEGERAETE, nRichtig);
  const falsche = z.auswahl(AUSGABEGERAETE, 5 - nRichtig);
  const optionen = z
    .mischen([
      ...richtige.map((name) => ({ name, richtig: true as const })),
      ...falsche.map((g) => ({
        name: g.name,
        richtig: false as const,
        hinweis: `Der ${g.name} ${g.tut}. Er gibt Daten aus, er nimmt keine entgegen. Ein Eingabegerät bringt Daten in den Computer hinein.`,
      })),
    ])
    .map((o, i) => ({ ...o, id: `o${i}` }));
  const ids = optionen.filter((o) => o.richtig).map((o) => o.id);
  return {
    id: JG9_HARDWARE_EINGABE_ID,
    seed,
    format: "S",
    ...kopf(ORT_HARDWARE),
    titel: "Welche Geräte sind Eingabegeräte?",
    auftrag: "Nutrotto richtet einen Arbeitsplatz ein. Welche Geräte bringen Daten in den Computer? Es können mehrere richtig sein.",
    info: {
      titel: "Eingabegeräte und Ausgabegeräte",
      absaetze: [
        "Ein Eingabegerät bringt Daten in den Computer, zum Beispiel die Tastatur. Ein Ausgabegerät gibt Ergebnisse aus, zum Beispiel der Drucker.",
        "Was der Computer mit den Daten macht, übernimmt der Prozessor.",
      ],
    },
    tipps: [
      "Ein Eingabegerät bringt etwas in den Computer hinein. Frage dich bei jedem Gerät: Gibst du damit etwas ein?",
      "Ausgabegeräte zeigen oder spielen etwas ab, das der Computer berechnet hat. Sie sind keine Eingabegeräte.",
      `Es sind genau ${nRichtig} Geräte richtig. Zähle deine Auswahl nach.`,
    ],
    erklaerung: `Eingabegeräte bringen Daten in den Computer: ${richtige.join(", ")}. Die anderen Geräte sind Ausgabegeräte: ${falsche.map((g) => g.name).join(", ")}. Sie geben Ergebnisse aus.`,
    reiz: { art: "text", text: "Geräte am Arbeitsplatz" },
    ohneBuehne: true,
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: { art: "text" as const, text: o.name },
      text: o.name,
      ...(o.richtig ? {} : { hinweis: o.hinweis, fehlercode: "ausgabegeraet-gewaehlt" }),
    })),
    richtig: ids[0],
    richtigMehrere: ids,
  };
}

// ---------------------------------------------------------------------------
// jg9-1-2 EVA-Prinzip

type Phase = "Eingabe" | "Verarbeitung" | "Ausgabe";
const PHASEN: readonly Phase[] = ["Eingabe", "Verarbeitung", "Ausgabe"];
const PHASEN_ERKLAERUNG: Readonly<Record<Phase, string>> = {
  Eingabe: "Bei der Eingabe kommt etwas in das Gerät hinein, zum Beispiel ein Tastendruck oder ein Messwert.",
  Verarbeitung: "Bei der Verarbeitung rechnet oder entscheidet das Gerät mit den Daten.",
  Ausgabe: "Bei der Ausgabe gibt das Gerät etwas heraus, das du sehen, hören oder spüren kannst.",
};
const PHASEN_RICHTUNG: Readonly<Record<Phase, string>> = {
  Eingabe: "Der Vorgang geht von außen in das Gerät hinein.",
  Verarbeitung: "Der Vorgang passiert im Inneren des Geräts, ohne dass etwas hineinkommt oder herausgeht.",
  Ausgabe: "Der Vorgang geht aus dem Gerät heraus zu dir.",
};
const PHASEN_ALLE = "Eingabe: etwas kommt hinein. Verarbeitung: das Gerät rechnet oder entscheidet. Ausgabe: etwas kommt heraus.";

interface Kontext {
  name: string;
  /** „an der Supermarktkasse“ */
  ort: string;
  vorgaenge: Readonly<Record<Phase, readonly string[]>>;
}

const KONTEXTE: readonly Kontext[] = [
  {
    name: "Supermarktkasse",
    ort: "an der Supermarktkasse",
    vorgaenge: {
      Eingabe: ["Der Scanner liest den Strichcode der Milch", "Du legst das Obst auf die Waage, sie misst das Gewicht", "Die Kasse liest deine Bankkarte ein", "Du tippst die Anzahl der Flaschen am Tastenfeld ein"],
      Verarbeitung: ["Die Kasse sucht zum Strichcode den Preis", "Die Kasse addiert alle Preise zur Summe", "Die Kasse rechnet das Rückgeld aus", "Die Kasse zieht den Rabatt vom Preis ab"],
      Ausgabe: ["Der Bon wird gedruckt", "Die Summe erscheint auf dem Display", "Die Kasse piept nach dem Einlesen", "Die Kassenlade öffnet sich"],
    },
  },
  {
    name: "Smartphone",
    ort: "am Smartphone",
    vorgaenge: {
      Eingabe: ["Du tippst auf das Display", "Du sprichst in das Mikrofon", "Du drückst die Lautstärketaste", "Du wischst über den Bildschirm"],
      Verarbeitung: ["Das Handy berechnet die Route zur Haltestelle", "Das Handy vergleicht deinen Code mit dem gespeicherten", "Das Handy sucht deinen Freund im Telefonbuch", "Das Handy zählt deine Schritte zusammen"],
      Ausgabe: ["Der Bildschirm zeigt die Route", "Der Lautsprecher spielt den Klingelton ab", "Das Handy vibriert bei einer Nachricht", "Die Taschenlampe leuchtet"],
    },
  },
  {
    name: "Spielkonsole",
    ort: "an der Spielkonsole",
    vorgaenge: {
      Eingabe: ["Du drückst die Sprungtaste am Controller", "Du bewegst den Joystick nach links", "Du sprichst in das Mikrofon des Headsets", "Du schüttelst den Controller"],
      Verarbeitung: ["Die Konsole berechnet, wohin die Figur springt", "Die Konsole prüft, ob die Figur eine Münze berührt", "Die Konsole zählt die Punkte zusammen", "Die Konsole berechnet, wie schnell das Auto fährt"],
      Ausgabe: ["Der Fernseher zeigt die springende Figur", "Aus dem Lautsprecher kommt der Münzklang", "Der Controller vibriert bei einem Treffer", "Der Bildschirm zeigt die Punktzahl"],
    },
  },
  {
    name: "Fußgängerampel",
    ort: "an der Fußgängerampel",
    vorgaenge: {
      Eingabe: ["Ein Kind drückt den Taster", "Ein Sensor meldet, dass ein Auto wartet", "Ein Sensor misst, dass es dunkel wird", "Eine Kamera erkennt einen Radfahrer"],
      Verarbeitung: ["Die Steuerung entscheidet, wann es Grün wird", "Die Steuerung zählt die Wartezeit mit", "Die Steuerung wählt die nächste Lichtphase", "Die Steuerung prüft, ob schon lange genug gewartet wurde"],
      Ausgabe: ["Das grüne Licht geht an", "Der Summer ertönt", "Das rote Licht erlischt", "Das gelbe Licht blinkt"],
    },
  },
  {
    name: "Taschenrechner",
    ort: "am Taschenrechner",
    vorgaenge: {
      Eingabe: ["Du tippst die Zahl 7 ein", "Du drückst die Taste mit dem Malzeichen", "Du drückst die Gleichheitstaste", "Du drückst die Taste für die Wurzel"],
      Verarbeitung: ["Der Rechner multipliziert die beiden Zahlen", "Der Rechner prüft, ob durch null geteilt wird", "Der Rechner rundet das Ergebnis auf zwei Stellen", "Der Rechner zieht die Wurzel aus der Zahl"],
      Ausgabe: ["Das Ergebnis erscheint im Display", "Eine Fehlermeldung erscheint im Display", "Die Ziffern erscheinen beim Tippen im Display", "Das Display zeigt das Komma an der richtigen Stelle"],
    },
  },
  {
    name: "Geldautomat",
    ort: "am Geldautomaten",
    vorgaenge: {
      Eingabe: ["Du steckst deine Karte ein", "Du tippst deine PIN ein", "Du wählst den Betrag auf dem Tastenfeld", "Du drückst die Taste für Abbrechen"],
      Verarbeitung: ["Der Automat prüft, ob die PIN stimmt", "Der Automat prüft, ob genug Geld auf dem Konto ist", "Der Automat bucht den Betrag vom Konto ab", "Der Automat zählt die Geldscheine ab"],
      Ausgabe: ["Die Geldscheine kommen heraus", "Das Display fragt nach dem Betrag", "Der Beleg wird gedruckt", "Das Display zeigt dein Guthaben an"],
    },
  },
  {
    name: "Waschmaschine",
    ort: "an der Waschmaschine",
    vorgaenge: {
      Eingabe: ["Du drehst den Regler auf 40 Grad", "Du drückst die Starttaste", "Ein Sensor misst, wie voll die Trommel ist", "Du stellst die Schleuderzahl am Drehknopf ein"],
      Verarbeitung: ["Die Steuerung berechnet die Wassermenge", "Die Steuerung wählt das passende Programm", "Die Steuerung zählt die Restzeit herunter", "Die Steuerung rechnet aus, wann das Wasser warm genug ist"],
      Ausgabe: ["Die Trommel beginnt sich zu drehen", "Das Wasser läuft ein", "Das Display zeigt die Restzeit", "Die Waschmaschine piept am Ende"],
    },
  },
  {
    name: "Fahrkartenautomat",
    ort: "am Fahrkartenautomaten",
    vorgaenge: {
      Eingabe: ["Du wählst das Ziel auf dem Touchscreen", "Du wirfst eine Münze ein", "Du hältst deine Karte an das Lesegerät", "Du wählst auf dem Touchscreen die Kinderkarte"],
      Verarbeitung: ["Der Automat sucht den Preis für die Strecke", "Der Automat rechnet das Wechselgeld aus", "Der Automat prüft, ob die Münze echt ist", "Der Automat zählt die eingeworfenen Münzen zusammen"],
      Ausgabe: ["Die Fahrkarte wird gedruckt", "Die Münzen fallen in die Ausgabe", "Das Display zeigt den Preis", "Der Automat zeigt eine Fehlermeldung an"],
    },
  },
];

const ALLE_VORGAENGE: readonly { text: string; phase: Phase }[] = KONTEXTE.flatMap((k) => PHASEN.flatMap((p) => k.vorgaenge[p].map((text) => ({ text, phase: p }))));

const EVA_GRAPH: Anzeige = {
  art: "graph",
  knoten: [
    { id: "e", x: 80, y: 40, text: "Eingabe", form: "rechteck" },
    { id: "v", x: 260, y: 40, text: "Verarbeitung", form: "rechteck" },
    { id: "a", x: 440, y: 40, text: "Ausgabe", form: "rechteck" },
  ],
  kanten: [
    { von: "e", nach: "v", gerichtet: true },
    { von: "v", nach: "a", gerichtet: true },
  ],
};

const phaseHinweis = (p: Phase): string => `${PHASEN_ERKLAERUNG[p]} Das passt nicht zu diesem Vorgang.`;

export const JG9_EVA_SCHRITT_ID = "jg9-eva-schritt-benennen";

/** Erarbeitung: Zu welchem Schritt des EVA-Prinzips gehört der Vorgang? */
export function jg9EvaSchrittBenennen(seed: number): AufgabeS {
  const z = zufall(seed);
  const k = z.pick(KONTEXTE);
  const phase = z.pick(PHASEN);
  const v = z.pick(k.vorgaenge[phase]);
  const stamm = z.pick([
    `Ein Vorgang ${k.ort}: ${v}. Zu welchem Schritt des EVA-Prinzips gehört das?`,
    `${cap(k.ort)}: ${v}. Welcher EVA-Schritt ist das?`,
    `${v}. Das geschieht ${k.ort}. Ist das Eingabe, Verarbeitung oder Ausgabe?`,
  ]);
  const { optionen, richtige } = optionenVon(
    z,
    PHASEN.map((p) => ({ text: p, richtig: p === phase, hinweis: phaseHinweis(p), fehlercode: "eva-verwechselt" })),
  );
  return {
    id: JG9_EVA_SCHRITT_ID,
    seed,
    format: "S",
    ...kopf(ORT_EVA),
    titel: "Welcher EVA-Schritt ist das?",
    auftrag: stamm,
    info: {
      titel: "Das EVA-Prinzip",
      absaetze: [
        "Fast jedes Gerät mit Computer arbeitet nach dem EVA-Prinzip: Eingabe, Verarbeitung, Ausgabe.",
        "Bei der Eingabe kommen Daten hinein, zum Beispiel durch eine Taste oder einen Sensor. Bei der Verarbeitung rechnet das Gerät. Bei der Ausgabe kommt das Ergebnis heraus, zum Beispiel als Bild oder Ton.",
      ],
      anzeige: EVA_GRAPH,
    },
    tipps: ["Frage dich: Kommt etwas in das Gerät hinein, rechnet es, oder kommt etwas heraus?", PHASEN_ALLE, PHASEN_RICHTUNG[phase]],
    erklaerung: `„${v}“ gehört zur ${phase}. ${PHASEN_ERKLAERUNG[phase]}`,
    reiz: textReiz(`${k.name}: ${v}`),
    ohneBuehne: true,
    optionen,
    richtig: richtige[0],
  };
}

export const JG9_EVA_ZUORDNEN_ID = "jg9-eva-zuordnen";

/** Z: Drei Vorgänge eines Geräts den drei Schritten zuordnen */
export function jg9EvaZuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const k = z.pick(KONTEXTE);
  const vorgang = PHASEN.map((p) => ({ phase: p, text: z.pick(k.vorgaenge[p]) }));
  const linksReihe = z.mischen(vorgang);
  const rechtsReihe = z.mischen([...PHASEN]);
  const links = linksReihe.map((v, i) => ({ id: `l${i}`, anzeige: textReiz(v.text) }));
  const rechts = rechtsReihe.map((p, i) => ({ id: `r${i}`, anzeige: textReiz(p) }));
  const loesung = Object.fromEntries(linksReihe.map((v, i) => [`l${i}`, `r${rechtsReihe.indexOf(v.phase)}`]));
  const beispiel = vorgang[1];
  return {
    id: JG9_EVA_ZUORDNEN_ID,
    seed,
    format: "Z",
    ...kopf(ORT_EVA),
    titel: "Drei Vorgänge, drei Schritte",
    auftrag: `Nutrotto beobachtet etwas ${k.ort}. Ordne jeden Vorgang dem passenden EVA-Schritt zu.`,
    tipps: ["Beginne mit dem Vorgang, bei dem du am sichersten bist.", PHASEN_ALLE, `Nimm den Vorgang „${beispiel.text}“ und frage dich: Kommt hier etwas hinein, wird gerechnet, oder kommt etwas heraus?`],
    erklaerung: vorgang.map((v) => `${v.text}: ${v.phase}.`).join("\n"),
    links,
    rechts,
    loesung,
    hinweis: "Frage dich bei jedem Vorgang: Kommt etwas hinein, wird gerechnet, oder kommt etwas heraus?",
  };
}

export const JG9_EVA_VORGAENGE_ID = "jg9-eva-vorgaenge-sammeln";

/** S mehrfach: Welche Vorgänge gehören zu einem Schritt? */
export function jg9EvaVorgaengeSammeln(seed: number): AufgabeS {
  const z = zufall(seed);
  const phase = z.pick(PHASEN);
  const n = z.int(2, 3);
  const richtige = z.auswahl(
    ALLE_VORGAENGE.filter((v) => v.phase === phase),
    n,
  );
  const falsche = z.auswahl(
    ALLE_VORGAENGE.filter((v) => v.phase !== phase),
    5 - n,
  );
  const { optionen, richtige: ids } = optionenVon(z, [
    ...richtige.map((v) => ({ text: v.text, richtig: true })),
    ...falsche.map((v) => ({ text: v.text, richtig: false, hinweis: `„${v.text}“ gehört zur ${v.phase}. ${PHASEN_ERKLAERUNG[v.phase]}`, fehlercode: "eva-verwechselt" })),
  ]);
  return {
    id: JG9_EVA_VORGAENGE_ID,
    seed,
    format: "S",
    ...kopf(ORT_EVA),
    titel: `Was gehört zur ${phase}?`,
    auftrag: `Nutrotto sammelt Beispiele. Welche Vorgänge gehören zur ${phase}? Es können mehrere richtig sein.`,
    tipps: [`Prüfe jeden Vorgang einzeln: Gehört er zur ${phase}? Nicht jeder passt.`, PHASEN_ERKLAERUNG[phase], `Es sind genau ${n} Vorgänge richtig. Zähle deine Auswahl nach.`],
    erklaerung: `Zur ${phase} gehören: ${richtige.map((v) => `„${v.text}“`).join("; ")}. ${PHASEN_ERKLAERUNG[phase]} Die anderen Vorgänge gehören zu einem anderen Schritt.`,
    reiz: textReiz("Vorgänge aus dem Alltag"),
    ohneBuehne: true,
    optionen,
    richtig: ids[0],
    richtigMehrere: ids,
  };
}

export const JG9_EVA_TABELLE_ID = "jg9-eva-tabelle";

/** K: Vier Vorgänge eines Geräts, der EVA-Schritt wird eingetippt */
export function jg9EvaTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const k = z.pick(KONTEXTE);
  // alle drei Schritte kommen vor, einer zweimal; je Schritt andere Vorgänge des Geräts
  const benutzt: Record<Phase, number> = { Eingabe: 0, Verarbeitung: 0, Ausgabe: 0 };
  const reihen = z.mischen([...PHASEN, z.pick(PHASEN)]).map((p) => ({ phase: p, text: k.vorgaenge[p][benutzt[p]++] }));
  const gemischt = z.mischen(reihen);
  const erwartet: Record<Phase, readonly string[]> = { Eingabe: ["Eingabe", "E"], Verarbeitung: ["Verarbeitung", "V"], Ausgabe: ["Ausgabe", "A"] };
  return {
    id: JG9_EVA_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_EVA),
    titel: "EVA-Tabelle",
    auftrag: `Das geschieht ${k.ort}. Tippe zu jedem Vorgang den Schritt: Eingabe, Verarbeitung oder Ausgabe.`,
    tipps: [
      "Gehe Zeile für Zeile vor. Frage dich: Kommt etwas hinein, wird gerechnet, oder kommt etwas heraus?",
      "Alle drei Schritte kommen in der Tabelle vor, einer sogar zweimal.",
      `Achte ${k.ort} auf das Verb: Tippen, Drücken oder Einlesen bringt etwas hinein. Berechnen, Prüfen oder Zählen ist Verarbeitung. Zeigen, Drucken oder Piepen gibt etwas heraus.`,
    ],
    erklaerung: gemischt.map((r) => `${r.text}: ${r.phase}.`).join("\n"),
    kopf: ["Vorgang", "EVA-Schritt"],
    zeilen: gemischt.map((r): KZelle[] => [r.text, { erwartet: erwartet[r.phase], platzhalter: "Schritt" }]),
    hinweis: "Du darfst auch nur den Anfangsbuchstaben schreiben: E, V oder A.",
  };
}

export const JG9_EVA_LUECKEN_ID = "jg9-eva-geraete-luecken";

const E_GERAETE = ["Die Tastatur", "Die Maus", "Das Mikrofon", "Der Scanner", "Die Webcam", "Der Joystick", "Das Grafiktablett"] as const;
const V_GERAETE = ["Der Prozessor", "Die CPU"] as const;
const A_GERAETE = ["Der Monitor", "Der Drucker", "Der Lautsprecher", "Der Beamer", "Der Kopfhörer"] as const;

/** B: Drei Geräte gehören zu Eingabe, Verarbeitung oder Ausgabe (Lückentext mit Wortbank) */
export function jg9EvaGeraeteLuecken(seed: number): AufgabeB {
  const z = zufall(seed);
  const reihe = z.mischen<{ geraet: string; phase: Phase }>([
    { geraet: z.pick(E_GERAETE), phase: "Eingabe" },
    { geraet: z.pick(V_GERAETE), phase: "Verarbeitung" },
    { geraet: z.pick(A_GERAETE), phase: "Ausgabe" },
  ]);
  const teile: (string | { luecke: number })[] = [];
  reihe.forEach((r, i) => {
    teile.push(`${i === 0 ? "" : " "}${r.geraet} gehört zur `, { luecke: i }, ".");
  });
  return {
    id: JG9_EVA_LUECKEN_ID,
    seed,
    format: "B",
    ...kopf(ORT_EVA),
    titel: "Geräte im EVA-Prinzip",
    auftrag: "Nutrotto ordnet drei Geräte dem EVA-Prinzip zu. Tippe eine Lücke an und wähle das passende Wort.",
    tipps: [
      "Eingabe bringt Daten hinein, Ausgabe gibt Ergebnisse heraus. Dazwischen steht ein dritter Schritt.",
      "Der Prozessor oder die CPU rechnet. Wie heißt der Schritt, in dem gerechnet wird?",
      "Ein Wort der Wortliste bleibt übrig. Es gehört in keine Lücke.",
    ],
    erklaerung: reihe.map((r) => `${r.geraet} gehört zur ${r.phase}.`).join("\n"),
    teile,
    wortliste: z.mischen([...PHASEN, "Hardware"]),
    loesung: reihe.map((r) => r.phase),
    buehne: EVA_GRAPH,
  };
}

export const JG9_EVA_SPEICHERUNG_ID = "jg9-eva-speicherung-ordnen";

const DOKUMENTE = [
  { ein: "einen Text", eingabe: "Du tippst den Text mit der Tastatur ein", nom: "Der Text", akk: "den Text" },
  { ein: "eine Notiz", eingabe: "Du schreibst die Notiz mit dem Stift auf dem Tablet", nom: "Die Notiz", akk: "die Notiz" },
  { ein: "eine Sprachnachricht", eingabe: "Du sprichst die Sprachnachricht ins Mikrofon", nom: "Die Sprachnachricht", akk: "die Sprachnachricht" },
  { ein: "ein Foto", eingabe: "Du machst das Foto mit der Kamera", nom: "Das Foto", akk: "das Foto" },
  { ein: "eine Zeichnung", eingabe: "Du malst die Zeichnung auf dem Grafiktablett", nom: "Die Zeichnung", akk: "die Zeichnung" },
  { ein: "ein Lied", eingabe: "Du singst das Lied ins Mikrofon", nom: "Das Lied", akk: "das Lied" },
  { ein: "einen Brief", eingabe: "Du tippst den Brief auf der Tastatur", nom: "Der Brief", akk: "den Brief" },
  { ein: "ein Video", eingabe: "Du filmst das Video mit der Webcam", nom: "Das Video", akk: "das Video" },
] as const;

/** O: Erweitertes EVA-Prinzip, vom Eingeben bis zum Speichern als Datei */
export function jg9EvaSpeicherungOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  const d = z.pick(DOKUMENTE);
  const ort = z.pick(["SSD", "Festplatte"]);
  const richtig = [
    d.eingabe,
    `${d.nom} ${z.pick(["liegt jetzt im Arbeitsspeicher", "wird im Arbeitsspeicher festgehalten", "steckt zunächst nur im Arbeitsspeicher"])}`,
  ];
  if (z.next() < 0.5) richtig.push("Du klickst auf Speichern");
  richtig.push(`Der Computer speichert ${d.akk} als Datei auf der ${ort}`, "Am nächsten Tag öffnest du die Datei wieder");
  const { karten, loesung } = kartenOrdnen(z, richtig);
  return {
    id: JG9_EVA_SPEICHERUNG_ID,
    seed,
    format: "O",
    ...kopf(ORT_EVA),
    titel: "Vom Eingeben zum Speichern",
    auftrag: `Nutrotto speichert ${d.ein}. Bringe die Schritte in die richtige Reihenfolge.`,
    info: {
      titel: "Das erweiterte EVA-Prinzip",
      absaetze: [
        "Ein Computer kann Daten auch speichern. Dann sprechen wir vom erweiterten EVA-Prinzip, kurz EVAS: Eingabe, Verarbeitung, Ausgabe und Speicherung.",
        "Bei der Eingabe wandelt das Gerät die Daten in Binärcode um, also in Nullen und Einsen, denn so kann der Computer sie verarbeiten. Zum Speichern legt der Computer sie als Datei auf der Festplatte oder SSD ab. Die Datei hat einen Namen und eine Endung.",
      ],
      anzeige: {
        art: "graph",
        knoten: [
          { id: "e", x: 80, y: 40, text: "Eingabe", form: "rechteck" },
          { id: "v", x: 260, y: 40, text: "Verarbeitung", form: "rechteck" },
          { id: "a", x: 440, y: 40, text: "Ausgabe", form: "rechteck" },
          { id: "s", x: 260, y: 130, text: "Speicherung", form: "rechteck" },
        ],
        kanten: [
          { von: "e", nach: "v", gerichtet: true },
          { von: "v", nach: "a", gerichtet: true },
          { von: "v", nach: "s", gerichtet: true },
        ],
      },
    },
    tipps: [
      "Frage dich bei jedem Schritt: Was muss vorher schon passiert sein?",
      `Überlege, wie ${d.ein} in den Computer kommt und wo es liegt, solange du damit arbeitest.`,
      "Dauerhaft abgelegt werden kann nur, was der Computer schon hat. Ob du die Datei später wieder öffnen kannst, hängt vom Speichern ab.",
    ],
    erklaerung: `Zuerst kommen die Daten durch die Eingabe in den Computer, dabei werden sie in Nullen und Einsen umgewandelt. Sie liegen im Arbeitsspeicher. Zum Speichern legt der Computer sie als Datei auf der ${ort} ab. Das ist die Speicherung beim erweiterten EVA-Prinzip.`,
    karten,
    loesung,
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Frage dich bei jedem Schritt: Was passiert zuerst, und was braucht der nächste Schritt?",
  };
}

export const JG9_EVA_DATEINAME_ID = "jg9-eva-dateiname";

const DATEINAMEN = ["Referat", "Urlaub", "Hausaufgabe", "Lied", "Zeugnis", "Klassenfoto", "Steckbrief", "Vortrag", "Rezept", "Tagebuch"] as const;
const ENDUNGEN = ["docx", "txt", "jpg", "png", "pdf", "mp3", "mp4"] as const;

/** T: Dateiname und Dateiendung unterscheiden */
export function jg9EvaDateiname(seed: number): AufgabeT {
  const z = zufall(seed);
  const name = z.pick(DATEINAMEN);
  const endung = z.pick(ENDUNGEN);
  const datei = `${name}.${endung}`;
  const frageEndung = z.next() < 0.5;
  const eroeffnung = z.pick([`Nutrotto hat die Datei „${datei}“ gespeichert.`, `Auf dem Computer liegt die Datei „${datei}“.`]);
  return {
    id: JG9_EVA_DATEINAME_ID,
    seed,
    format: "T",
    ...kopf(ORT_EVA),
    titel: "Name und Endung einer Datei",
    auftrag: frageEndung ? `${eroeffnung} Wie lautet ihre Dateiendung?` : `${eroeffnung} Wie heißt sie, ohne die Dateiendung?`,
    info: {
      titel: "Dateiname und Dateiendung",
      absaetze: [
        "Eine gespeicherte Datei hat einen Namen und eine Endung, getrennt durch einen Punkt, zum Beispiel Foto.jpg.",
        "Den Namen wählst du selbst. Die Endung zeigt, welche Art von Daten in der Datei stehen.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Endung", "Art der Daten"],
        zeilen: [
          [".docx", "Textdokument"],
          [".txt", "einfacher Text"],
          [".jpg", "Foto"],
          [".png", "Bild"],
          [".pdf", "Dokument zum Lesen"],
          [".mp3", "Musik"],
          [".mp4", "Video"],
        ],
      },
    },
    tipps: frageEndung
      ? ["Die Endung steht ganz hinten im Dateinamen, hinter dem Punkt.", "Sie hat drei oder vier Buchstaben und ist klein geschrieben.", `Die Endung beginnt mit „${endung[0]}“.`]
      : ["Der Name steht vorn, vor dem Punkt.", "Hinter dem Punkt steht die Endung. Sie gehört nicht zum Namen.", `Der Name beginnt mit „${name[0]}“.`],
    erklaerung: `Der Dateiname „${datei}“ besteht aus dem Namen „${name}“ und der Endung „.${endung}“. Der Punkt trennt beide. Die Endung zeigt die Art der Daten.`,
    reiz: [textReiz(datei)],
    eingabe: { label: "Antwort", platzhalter: "ein Wort", art: "text" },
    erwartet: frageEndung ? [endung, `.${endung}`] : [name],
    hinweis: "Schreibe nur das gesuchte Wort, ohne Leerzeichen.",
  };
}

// ---------------------------------------------------------------------------
// jg9-1-3 Ein- und Ausgabegeräte

type Typ = "E" | "A" | "B";

interface Geraet {
  name: string;
  art: Art;
  typ: Typ;
  /** Satzende nach „Es …“ (zwei Formulierungen) */
  p: readonly [string, string];
  hilfe: string;
  aliase: readonly string[];
}

const GERAETE: readonly Geraet[] = [
  {
    name: "Tastatur",
    art: "die",
    typ: "E",
    p: ["wandelt jeden Tastendruck in ein Zeichen um, das der Computer versteht", "meldet dem Computer, welche Taste du gedrückt hast"],
    hilfe: "Du benutzt es zum Schreiben.",
    aliase: ["Tastatur", "Keyboard"],
  },
  {
    name: "Maus",
    art: "die",
    typ: "E",
    p: ["misst mit einem Sensor, wie du es über den Tisch schiebst", "meldet dem Computer jede Bewegung und jeden Klick"],
    hilfe: "Du führst es mit der Hand über den Tisch.",
    aliase: ["Maus", "Computermaus"],
  },
  {
    name: "Mikrofon",
    art: "das",
    typ: "E",
    p: ["wandelt Schall in elektrische Signale um", "nimmt deine Stimme auf und gibt sie als Signal an den Computer"],
    hilfe: "Es hört zu.",
    aliase: ["Mikrofon", "Mikro"],
  },
  {
    name: "Scanner",
    art: "der",
    typ: "E",
    p: ["tastet eine Vorlage mit Licht ab und macht daraus ein Bild aus winzigen Bildpunkten", "liest ein Blatt Papier ein und macht eine Datei daraus"],
    hilfe: "Du legst ein Blatt darauf.",
    aliase: ["Scanner"],
  },
  {
    name: "Webcam",
    art: "die",
    typ: "E",
    p: ["nimmt mit einem Bildsensor Bilder auf und schickt sie an den Computer", "filmt dich und gibt das Bild an den Computer weiter"],
    hilfe: "Es schaut dich an.",
    aliase: ["Webcam", "Kamera"],
  },
  {
    name: "Joystick",
    art: "der",
    typ: "E",
    p: ["meldet dem Computer, in welche Richtung du den Hebel bewegst", "steuert Spielfiguren, indem du einen Hebel neigst"],
    hilfe: "Du neigst einen Hebel.",
    aliase: ["Joystick"],
  },
  {
    name: "Grafiktablett",
    art: "das",
    typ: "E",
    p: ["erkennt, wo der Stift die Fläche berührt, und gibt die Linien an den Computer", "überträgt deine Zeichnung mit dem Stift an den Computer"],
    hilfe: "Du zeichnest darauf mit einem Stift.",
    aliase: ["Grafiktablett", "Zeichentablett"],
  },
  {
    name: "Barcodeleser",
    art: "der",
    typ: "E",
    p: ["liest mit Licht die Striche eines Strichcodes und gibt die Zahl dazu an den Computer", "erkennt die Striche auf einer Verpackung und meldet die Nummer weiter"],
    hilfe: "Du siehst es an der Supermarktkasse.",
    aliase: ["Barcodeleser", "Barcodescanner", "Strichcodeleser", "Strichcodescanner", "Scanner"],
  },
  {
    name: "Monitor",
    art: "der",
    typ: "A",
    p: ["macht aus den Daten ein Bild aus leuchtenden Punkten", "zeigt dir Text und Bilder des Computers an"],
    hilfe: "Du schaust darauf.",
    aliase: ["Monitor", "Bildschirm", "Display"],
  },
  {
    name: "Drucker",
    art: "der",
    typ: "A",
    p: ["bringt Text und Bilder aus den Daten auf Papier", "druckt die Daten des Computers aus"],
    hilfe: "Er liefert Papier.",
    aliase: ["Drucker"],
  },
  {
    name: "Lautsprecher",
    art: "der",
    typ: "A",
    p: ["wandelt elektrische Signale in Schall um, den der ganze Raum hört", "gibt Töne und Musik des Computers in den Raum ab"],
    hilfe: "Du hörst damit, auch wenn andere im Raum sind.",
    aliase: ["Lautsprecher", "Box", "Boxen"],
  },
  {
    name: "Beamer",
    art: "der",
    typ: "A",
    p: ["wirft das Bild des Computers vergrößert an die Wand", "projiziert das Bild groß auf eine Leinwand"],
    hilfe: "Er hängt oft im Klassenraum an der Decke.",
    aliase: ["Beamer", "Projektor"],
  },
  {
    name: "Kopfhörer",
    art: "der",
    typ: "A",
    p: ["spielt Töne nur für dich ab, direkt in deinen Ohren", "gibt Musik so aus, dass nur du sie hörst"],
    hilfe: "Du setzt ihn auf.",
    aliase: ["Kopfhörer", "Kopfhoerer"],
  },
  {
    name: "Touchscreen",
    art: "der",
    typ: "B",
    p: ["zeigt ein Bild an und erkennt zugleich, wo du es berührst", "ist Bildschirm und Eingabe in einem: Du tippst direkt auf das Bild"],
    hilfe: "Du tippst direkt auf das Bild.",
    aliase: ["Touchscreen", "Touchdisplay"],
  },
  {
    name: "Headset",
    art: "das",
    typ: "B",
    p: ["spielt Töne in deine Ohren ab und nimmt zugleich deine Stimme auf", "hat Kopfhörer und Mikrofon in einem Gerät"],
    hilfe: "Du setzt es auf und sprichst hinein.",
    aliase: ["Headset"],
  },
];

/** Nur Geräte, die eindeutig Eingabe oder Ausgabe sind */
const REINE_GERAETE: readonly Geraet[] = GERAETE.filter((g) => g.typ !== "B");

const TYP_NAME: Readonly<Record<Typ, string>> = { E: "Eingabegerät", A: "Ausgabegerät", B: "Eingabe- und Ausgabegerät" };
const TYP_ERKLAERUNG: Readonly<Record<Typ, string>> = {
  E: "Es bringt Daten in den Computer hinein. Darum ist es ein Eingabegerät.",
  A: "Es gibt Ergebnisse aus, die du sehen oder hören kannst. Darum ist es ein Ausgabegerät.",
  B: "Es nimmt etwas auf und gibt zugleich etwas aus. Darum ist es ein Eingabe- und Ausgabegerät.",
};
const RAHMEN = ["Ein Gerät aus der Schule.", "Ein Gerät vom Schreibtisch.", "Ein Gerät aus dem Klassenraum.", "Ein Gerät von zu Hause."] as const;

const typHinweis = (gesucht: Typ, gewaehlt: Typ): string => {
  if (gesucht === "E" && gewaehlt === "A") return "Ein Ausgabegerät gibt Daten aus. Dieses Gerät bringt aber Daten oder Messwerte in den Computer hinein.";
  if (gesucht === "E") return "Dieses Gerät tut nur eines von beiden: Es bringt Daten in den Computer, gibt aber nichts aus.";
  if (gesucht === "A" && gewaehlt === "E") return "Ein Eingabegerät bringt Daten in den Computer. Dieses Gerät gibt etwas aus, das du siehst oder hörst.";
  if (gesucht === "A") return "Dieses Gerät tut nur eines von beiden: Es gibt etwas aus, nimmt aber nichts entgegen.";
  return gewaehlt === "E" ? "Das Gerät bringt Daten hinein, aber es gibt auch etwas aus. Es tut beides." : "Das Gerät gibt etwas aus, aber es nimmt auch etwas entgegen. Es tut beides.";
};

export const JG9_EA_GERAETETYP_ID = "jg9-ea-geraetetyp";

/** Erarbeitung: Eingabegerät, Ausgabegerät oder beides? */
export function jg9EaGeraetetyp(seed: number): AufgabeS {
  const z = zufall(seed);
  const g = z.pick(GERAETE);
  const p = z.pick(g.p);
  const typen: Typ[] = ["E", "A", "B"];
  const beschreibung = `${z.pick(RAHMEN)} Es ${p}.`;
  const { optionen, richtige } = optionenVon(
    z,
    typen.map((t) => ({ text: TYP_NAME[t], richtig: t === g.typ, hinweis: typHinweis(g.typ, t), fehlercode: "eingabe-ausgabe-verwechselt" })),
  );
  return {
    id: JG9_EA_GERAETETYP_ID,
    seed,
    format: "S",
    ...kopf(ORT_GERAETE),
    titel: "Eingabe, Ausgabe oder beides?",
    auftrag: `${beschreibung} Eingabe, Ausgabe oder beides?`,
    info: {
      titel: "Eingabegeräte und Ausgabegeräte",
      absaetze: [
        "Eingabegeräte bringen Daten in den Computer: Sie messen, lesen oder nehmen auf. Ausgabegeräte geben das Ergebnis aus: Sie zeigen, drucken oder spielen ab.",
        "Manche Geräte tun beides, zum Beispiel der Touchscreen (ein Bildschirm, den du mit dem Finger bedienst) und das Headset (Kopfhörer und Mikrofon in einem Gerät).",
        "Manche Geräte haben auch englische Namen: Keyboard heißt Tastatur, Display heißt Bildschirm.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Eingabegerät", "Ausgabegerät"],
        zeilen: [
          ["Tastatur", "Monitor"],
          ["Maus", "Drucker"],
          ["Mikrofon", "Lautsprecher"],
        ],
      },
    },
    tipps: [
      "Frage dich: Kommt durch das Gerät etwas in den Computer hinein, oder gibt der Computer damit etwas aus?",
      "Ein Eingabegerät misst, liest oder nimmt auf. Ein Ausgabegerät zeigt, druckt oder spielt ab.",
      g.typ === "E" ? "In der Beschreibung kommt etwas in den Computer hinein." : g.typ === "A" ? "In der Beschreibung kommt etwas aus dem Computer heraus." : "In der Beschreibung passiert beides: Etwas geht hinein, und etwas kommt heraus.",
    ],
    erklaerung: `Das beschriebene Gerät ist ${g.art} ${g.name}. ${PRONOMEN[g.art]} ${p}. ${TYP_ERKLAERUNG[g.typ]}`,
    reiz: textReiz(beschreibung),
    ohneBuehne: true,
    optionen,
    richtig: richtige[0],
  };
}

export const JG9_EA_ZUORDNEN_ID = "jg9-ea-funktion-zuordnen";

/** Z: Vier Geräte und ihre Funktion */
export function jg9EaFunktionZuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const gew = z.auswahl(REINE_GERAETE, 4);
  const texte = gew.map((g) => cap(z.pick(g.p)));
  const reihe = z.mischen(gew.map((_, i) => i));
  const links = gew.map((g, i) => ({ id: `l${i}`, anzeige: textReiz(g.name) }));
  const rechts = reihe.map((i, pos) => ({ id: `r${pos}`, anzeige: textReiz(texte[i]) }));
  const loesung = Object.fromEntries(gew.map((_, i) => [`l${i}`, `r${reihe.indexOf(i)}`]));
  const beispiel = z.int(0, gew.length - 1);
  return {
    id: JG9_EA_ZUORDNEN_ID,
    seed,
    format: "Z",
    ...kopf(ORT_GERAETE),
    titel: "Geräte und ihre Funktion",
    auftrag: "Nutrotto packt vier Geräte aus. Ordne jedem Gerät zu, was es tut.",
    tipps: [
      "Lies jede Beschreibung und überlege: Kommt etwas in den Computer hinein oder heraus?",
      "Jedes Gerät passt zu genau einer Beschreibung. Beginne mit dem Gerät, das du am sichersten kennst.",
      `Nimm „${gew[beispiel].name}“ und frage dich: Was nimmt das Gerät auf, oder was gibt es ab?`,
    ],
    erklaerung: gew.map((g, i) => `${g.name}: ${texte[i]}.`).join("\n"),
    links,
    rechts,
    loesung,
    hinweis: "Achte auf das, was umgewandelt wird: Tastendruck, Bewegung, Schall, Licht, Bild oder Papier.",
  };
}

export const JG9_EA_FUNKTIONSWEISE_ID = "jg9-ea-funktionsweise";

/** S: Welche Beschreibung passt zur Funktionsweise des Geräts? */
export function jg9EaFunktionsweise(seed: number): AufgabeS {
  const z = zufall(seed);
  const g = z.pick(REINE_GERAETE);
  const p = z.pick(g.p);
  const andere = z.auswahl(
    REINE_GERAETE.filter((x) => x !== g),
    3,
  );
  const gezogen = andere.map((a) => ({ g: a, text: cap(z.pick(a.p)) }));
  const { optionen, richtige } = optionenVon(z, [
    { text: cap(p), richtig: true },
    ...gezogen.map((x) => ({
      text: x.text,
      richtig: false,
      hinweis: `Das beschreibt ${AKKUSATIV[x.g.art]} ${x.g.name}. Gefragt ist aber ${AKKUSATIV[g.art]} ${g.name}.`,
      fehlercode: "geraet-verwechselt",
    })),
  ]);
  return {
    id: JG9_EA_FUNKTIONSWEISE_ID,
    seed,
    format: "S",
    ...kopf(ORT_GERAETE),
    titel: "Wie arbeitet das Gerät?",
    auftrag: `Nutrotto will wissen, wie ${g.art} ${g.name} arbeitet. Welche Beschreibung stimmt?`,
    tipps: ["Überlege, was das Gerät aufnimmt oder abgibt: Tastendrücke, Schall, Licht, Bewegung, Bilder oder Papier?", g.hilfe, `Das Gerät ist ein ${g.typ === "E" ? "Eingabegerät" : "Ausgabegerät"}.`],
    erklaerung: `${cap(g.art)} ${g.name} ${p}. Die anderen Beschreibungen gehören zu: ${andere.map((a) => a.name).join(", ")}.`,
    reiz: textReiz(`${cap(g.art)} ${g.name}`),
    ohneBuehne: true,
    optionen,
    richtig: richtige[0],
  };
}

interface EaKontext {
  name: string;
  ort: string;
  eingabe: readonly string[];
  ausgabe: readonly string[];
}

const EA_KONTEXTE: readonly EaKontext[] = [
  {
    name: "Supermarktkasse",
    ort: "an der Supermarktkasse",
    eingabe: ["Strichcode-Scanner", "Waage", "Kartenleser", "Tastenfeld"],
    ausgabe: ["Kundendisplay", "Bondrucker", "Lautsprecher für den Piepton"],
  },
  {
    name: "Smartphone",
    ort: "am Smartphone",
    eingabe: ["Mikrofon", "Kamera", "Lagesensor", "Fingerabdrucksensor", "Lautstärketaste"],
    ausgabe: ["Lautsprecher", "Vibrationsmotor", "Taschenlampe (LED)"],
  },
  {
    name: "Spielkonsole",
    ort: "an der Spielkonsole",
    eingabe: ["Controller", "Kamera", "Headset-Mikrofon", "Bewegungssensor"],
    ausgabe: ["Fernseher", "Lautsprecher", "Kopfhörer"],
  },
  {
    name: "Fußgängerampel",
    ort: "an der Fußgängerampel",
    eingabe: ["Taster", "Kamerasensor für Autos", "Helligkeitssensor"],
    ausgabe: ["Rotlicht", "Grünlicht", "Summer"],
  },
  {
    name: "Geldautomat",
    ort: "am Geldautomaten",
    eingabe: ["Kartenleser", "Tastenfeld", "Kamera"],
    ausgabe: ["Display", "Geldausgabe", "Belegdrucker", "Lautsprecher"],
  },
  {
    name: "Waschmaschine",
    ort: "an der Waschmaschine",
    eingabe: ["Programmwahlknopf", "Starttaste", "Beladungssensor", "Temperatursensor"],
    ausgabe: ["Trommelmotor", "Wasserventil", "Display", "Heizstab"],
  },
];

export const JG9_EA_KONTEXT_ID = "jg9-ea-kontext-geraete";

/** S mehrfach: Welche Teile eines Alltagsgeräts sind Eingabe- oder Ausgabegeräte? */
export function jg9EaKontextGeraete(seed: number): AufgabeS {
  const z = zufall(seed);
  const k = z.pick(EA_KONTEXTE);
  const frageEingabe = z.next() < 0.5;
  const n = z.int(2, 3);
  const gefragt = frageEingabe ? k.eingabe : k.ausgabe;
  const gegen = frageEingabe ? k.ausgabe : k.eingabe;
  const richtige = z.auswahl(gefragt, n);
  const falsche = z.auswahl(gegen, 5 - n);
  const hinweis = (name: string): string =>
    frageEingabe
      ? `„${name}“ gehört zur Ausgabe: Es gibt etwas aus, das du sehen, hören oder spüren kannst. Gefragt sind Teile, die etwas hineingeben.`
      : `„${name}“ gehört zur Eingabe: Es bringt Daten oder Messwerte hinein. Gefragt sind Teile, die etwas ausgeben.`;
  const { optionen, richtige: ids } = optionenVon(z, [
    ...richtige.map((name) => ({ text: name, richtig: true })),
    ...falsche.map((name) => ({ text: name, richtig: false, hinweis: hinweis(name), fehlercode: frageEingabe ? "ausgabegeraet-gewaehlt" : "eingabegeraet-gewaehlt" })),
  ]);
  const wort = frageEingabe ? "Eingabegeräte" : "Ausgabegeräte";
  return {
    id: JG9_EA_KONTEXT_ID,
    seed,
    format: "S",
    ...kopf(ORT_GERAETE),
    titel: `${wort} im Alltag`,
    auftrag: `Nutrotto untersucht etwas ${k.ort}. Welche Teile sind ${wort}? Es können mehrere richtig sein.`,
    tipps: [
      "Prüfe jedes Teil: Bringt es etwas hinein (Eingabe), oder gibt es etwas aus (Ausgabe)?",
      frageEingabe ? "Eingabegeräte erfassen etwas: Tastendrücke, Töne, Licht, Bewegung oder Messwerte." : "Ausgabegeräte zeigen, drucken, spielen ab oder bewegen etwas.",
      `Es sind genau ${n} Teile richtig. Zähle deine Auswahl nach.`,
    ],
    erklaerung: `${wort} ${k.ort}: ${richtige.join(", ")}. ${frageEingabe ? "Sie bringen Daten oder Messwerte hinein." : "Sie geben das Ergebnis aus."} Die anderen Teile gehören zur ${frageEingabe ? "Ausgabe" : "Eingabe"}: ${falsche.join(", ")}.`,
    reiz: textReiz(k.name),
    ohneBuehne: true,
    optionen,
    richtig: ids[0],
    richtigMehrere: ids,
  };
}

export const JG9_EA_TABELLE_ID = "jg9-ea-tabelle";

/** K: Fünf Geräte, Eingabe, Ausgabe oder beides eintippen */
export function jg9EaTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  let gew = z.auswahl(GERAETE, 5);
  while (!gew.some((g) => g.typ === "E") || !gew.some((g) => g.typ === "A")) gew = z.auswahl(GERAETE, 5);
  const erwartet: Record<Typ, readonly string[]> = {
    E: ["Eingabe", "E", "Eingabegerät"],
    A: ["Ausgabe", "A", "Ausgabegerät"],
    B: ["beides", "Eingabe und Ausgabe", "Ein- und Ausgabe", "Eingabe und Ausgabegerät", "Eingabe/Ausgabe", "B"],
  };
  return {
    id: JG9_EA_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_GERAETE),
    titel: "Geräte einsortieren",
    auftrag: "Tippe zu jedem Gerät: Eingabe, Ausgabe oder beides.",
    tipps: [
      "Gehe Zeile für Zeile vor. Frage dich: Bringt das Gerät etwas in den Computer hinein, gibt es etwas aus, oder beides?",
      "Beides tun nur wenige Geräte: Sie nehmen etwas auf und geben zugleich etwas aus.",
      `Bei „${gew[0].name}“ hilft die Frage: Geht etwas in den Computer hinein, kommt etwas heraus, oder passiert beides?`,
    ],
    erklaerung: gew.map((g) => `${g.name}: ${TYP_NAME[g.typ]}.`).join("\n"),
    kopf: ["Gerät", "Eingabe, Ausgabe oder beides?"],
    zeilen: gew.map((g): KZelle[] => [g.name, { erwartet: erwartet[g.typ], platzhalter: "Antwort" }]),
    hinweis: "Ein Gerät kann auch beides sein, wenn es etwas aufnimmt und zugleich etwas ausgibt.",
  };
}

export const JG9_EA_WEG_DER_EINGABE_ID = "jg9-ea-weg-der-eingabe";

const TASTEN = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"] as const;

/** O: Der Weg einer Eingabe durch den Computer bis zur Ausgabe (vier Abläufe mit Zufallsteilen) */
export function jg9EaWegDerEingabe(seed: number): AufgabeO {
  const z = zufall(seed);
  const art = z.int(0, 3);
  let richtig: string[];
  let auftrag: string;
  let thema: string;
  if (art === 0) {
    const t = z.pick(TASTEN);
    richtig = [
      `Du drückst die Taste ${t} auf der Tastatur`,
      z.pick(["Die Tastatur meldet dem Computer den Code der Taste", "Die Tastatur sendet den Code der Taste an den Computer"]),
      "Der Prozessor verarbeitet den Code",
      `Der Monitor zeigt das Zeichen ${t} an`,
    ];
    thema = `das Zeichen ${t}`;
    auftrag = "Nutrotto tippt auf der Tastatur. Bringe den Weg des Zeichens in die richtige Reihenfolge.";
  } else if (art === 1) {
    const cm = z.int(1, 9);
    const richtung = z.pick(["nach rechts", "nach links", "nach oben", "nach unten"]);
    richtig = [
      `Du schiebst die Maus ${cm} Zentimeter ${richtung}`,
      "Der Sensor in der Maus misst die Bewegung",
      "Die Maus meldet die Bewegung an den Computer",
      "Der Prozessor berechnet die neue Stelle des Zeigers",
      z.pick(["Der Monitor zeigt den Zeiger an der neuen Stelle", "Der Zeiger erscheint auf dem Monitor an der neuen Stelle"]),
    ];
    thema = "die Bewegung der Maus";
    auftrag = "Nutrotto bewegt die Maus. Bringe den Weg der Bewegung in die richtige Reihenfolge.";
  } else if (art === 2) {
    richtig = [
      z.pick(["Du sprichst einen Satz ins Mikrofon", "Du singst ein Lied ins Mikrofon", "Du rufst deinen Namen ins Mikrofon", "Du klatschst vor dem Mikrofon"]),
      z.pick(["Das Mikrofon wandelt den Schall in elektrische Signale um", "Das Mikrofon macht aus dem Schall elektrische Signale"]),
      z.pick(["Der Computer wandelt die Signale in Daten um", "Der Computer verarbeitet die Daten"]),
      z.pick(["Der Lautsprecher spielt den Ton ab", "Der Kopfhörer spielt den Ton ab", "Die Box spielt den Ton ab"]),
    ];
    thema = "den Ton";
    auftrag = "Nutrotto nimmt einen Ton auf und spielt ihn ab. Bringe den Weg des Tons in die richtige Reihenfolge.";
  } else {
    const vorlage = z.pick(["ein Foto", "eine Zeichnung", "einen Brief", "ein Rezept", "ein Plakat", "eine Postkarte", "einen Zettel", "ein Blatt"]);
    richtig = [
      `Du legst ${vorlage} auf den Scanner`,
      z.pick(["Der Scanner tastet die Vorlage mit Licht ab", "Der Scanner liest die Vorlage Zeile für Zeile mit Licht"]),
      "Der Computer macht aus den Messwerten ein Bild",
      z.pick(["Der Drucker druckt das Bild auf Papier", "Der Drucker bringt das Bild auf Papier"]),
    ];
    thema = "die Vorlage";
    auftrag = "Nutrotto kopiert etwas mit Scanner und Drucker. Bringe den Weg in die richtige Reihenfolge.";
  }
  const { karten, loesung } = kartenOrdnen(z, richtig);
  return {
    id: JG9_EA_WEG_DER_EINGABE_ID,
    seed,
    format: "O",
    ...kopf(ORT_GERAETE),
    titel: "Der Weg einer Eingabe",
    auftrag,
    tipps: [
      "Frage dich bei jeder Karte: Was muss davor schon passiert sein?",
      `Du verfolgst ${thema}. Überlege bei jeder Karte, wer gerade etwas tut: du, ein Gerät oder der Computer.`,
      "Es gibt Geräte, die Daten erfassen, und Geräte, die Ergebnisse abgeben. Dazwischen arbeitet der Computer.",
    ],
    erklaerung: `Eine Eingabe läuft durch das EVA-Prinzip: Das Eingabegerät erfasst etwas, der Computer verarbeitet es, das Ausgabegerät zeigt oder spielt das Ergebnis.\n${richtig.map((t, i) => `${i + 1}. ${t}`).join("\n")}`,
    karten,
    loesung,
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Frage dich bei jedem Schritt: Was passiert zuerst, und was braucht der nächste Schritt?",
  };
}

export const JG9_EA_GERAET_BENENNEN_ID = "jg9-ea-geraet-benennen";

/** T: Wie heißt das Gerät? (Beschreibung lesen, Name eintippen) */
export function jg9EaGeraetBenennen(seed: number): AufgabeT {
  const z = zufall(seed);
  const g = z.pick(REINE_GERAETE);
  const p = z.pick(g.p);
  const beschreibung = `${z.pick(RAHMEN)} Es ${p}.`;
  return {
    id: JG9_EA_GERAET_BENENNEN_ID,
    seed,
    format: "T",
    ...kopf(ORT_GERAETE),
    titel: "Wie heißt das Gerät?",
    auftrag: "Lies die Beschreibung. Wie heißt das Gerät?",
    tipps: [
      "Überlege: Bringt das Gerät etwas in den Computer hinein, oder gibt es etwas aus?",
      g.hilfe,
      `Das Wort beginnt mit „${g.name[0]}“.`,
    ],
    erklaerung: `Das ist ${g.art} ${g.name}. ${PRONOMEN[g.art]} ${p}. Es ist ein ${TYP_NAME[g.typ]}.`,
    reiz: [textReiz(beschreibung)],
    eingabe: { label: "Gerät", platzhalter: "Name des Geräts", art: "text" },
    erwartet: g.aliase,
    hinweis: "Schreibe nur den Namen des Geräts, zum Beispiel Maus. Auch englische Namen sind erlaubt.",
  };
}

// ---------------------------------------------------------------------------

export const JG9_1_EINTRAEGE: readonly Katalogeintrag[] = [
  eintrag(ORT_HARDWARE, { id: JG9_HW_BAUTEIL_AUFGABE_ID, format: "S", titel: "Welches Bauteil ist das?", generator: jg9HwBauteilAufgabe }),
  eintrag(ORT_HARDWARE, { id: JG9_HW_BAUTEILE_ZUORDNEN_ID, format: "Z", titel: "Bauteile und ihre Aufgaben", generator: jg9HwBauteileZuordnen }),
  eintrag(ORT_HARDWARE, { id: JG9_HW_BAUTEIL_SZENARIO_ID, format: "S", titel: "Welches Bauteil steckt dahinter?", generator: jg9HwBauteilSzenario }),
  eintrag(ORT_HARDWARE, { id: JG9_HW_DAUERSPEICHER_ID, format: "S", titel: "Wer behält die Daten?", generator: jg9HwDauerspeicher }),
  eintrag(ORT_HARDWARE, { id: JG9_HW_WEG_DER_DATEN_ID, format: "O", titel: "Der Weg der Daten", generator: jg9HwWegDerDaten }),
  eintrag(ORT_HARDWARE, { id: JG9_HW_BAUTEIL_TABELLE_ID, format: "K", titel: "Bauteil-Steckbrief", generator: jg9HwBauteilTabelle }),
  eintrag(ORT_HARDWARE, { id: JG9_HARDWARE_EINGABE_ID, format: "S", titel: "Welche Geräte sind Eingabegeräte?", generator: jg9HardwareEingabegeraete }),

  eintrag(ORT_EVA, { id: JG9_EVA_SCHRITT_ID, format: "S", titel: "Welcher EVA-Schritt ist das?", generator: jg9EvaSchrittBenennen }),
  eintrag(ORT_EVA, { id: JG9_EVA_ZUORDNEN_ID, format: "Z", titel: "Drei Vorgänge, drei Schritte", generator: jg9EvaZuordnen }),
  eintrag(ORT_EVA, { id: JG9_EVA_VORGAENGE_ID, format: "S", titel: "Was gehört zu einem EVA-Schritt?", generator: jg9EvaVorgaengeSammeln }),
  eintrag(ORT_EVA, { id: JG9_EVA_TABELLE_ID, format: "K", titel: "EVA-Tabelle", generator: jg9EvaTabelle }),
  eintrag(ORT_EVA, { id: JG9_EVA_LUECKEN_ID, format: "B", titel: "Geräte im EVA-Prinzip", generator: jg9EvaGeraeteLuecken }),
  eintrag(ORT_EVA, { id: JG9_EVA_SPEICHERUNG_ID, format: "O", titel: "Vom Eingeben zum Speichern", generator: jg9EvaSpeicherungOrdnen }),
  eintrag(ORT_EVA, { id: JG9_EVA_DATEINAME_ID, format: "T", titel: "Name und Endung einer Datei", generator: jg9EvaDateiname }),

  eintrag(ORT_GERAETE, { id: JG9_EA_GERAETETYP_ID, format: "S", titel: "Eingabe, Ausgabe oder beides?", generator: jg9EaGeraetetyp }),
  eintrag(ORT_GERAETE, { id: JG9_EA_ZUORDNEN_ID, format: "Z", titel: "Geräte und ihre Funktion", generator: jg9EaFunktionZuordnen }),
  eintrag(ORT_GERAETE, { id: JG9_EA_FUNKTIONSWEISE_ID, format: "S", titel: "Wie arbeitet das Gerät?", generator: jg9EaFunktionsweise }),
  eintrag(ORT_GERAETE, { id: JG9_EA_KONTEXT_ID, format: "S", titel: "Ein- und Ausgabegeräte im Alltag", generator: jg9EaKontextGeraete }),
  eintrag(ORT_GERAETE, { id: JG9_EA_TABELLE_ID, format: "K", titel: "Geräte einsortieren", generator: jg9EaTabelle }),
  eintrag(ORT_GERAETE, { id: JG9_EA_WEG_DER_EINGABE_ID, format: "O", titel: "Der Weg einer Eingabe", generator: jg9EaWegDerEingabe }),
  eintrag(ORT_GERAETE, { id: JG9_EA_GERAET_BENENNEN_ID, format: "T", titel: "Wie heißt das Gerät?", generator: jg9EaGeraetBenennen }),
];
