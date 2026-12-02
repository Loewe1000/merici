/**
 * Jahrgang 9, Kapitel 3 Sensoren und Aktoren (Unterkapitel jg9-3-1 Sensor, Verarbeitung, Aktor; jg9-3-2 Sensorwerte
 * auswerten; jg9-3-3 Steuerprogramme lesen). Alles im Stil des Calliope mini mit MakeCode: Lichtstärke 0 bis 255,
 * Temperatur in °C, Blocknamen sinngemäß auf Deutsch (Pseudocode), Python nur mit der LED-Matrix als Ausgabe.
 *
 * Je Unterkapitel zuerst eine Erarbeitung (Info-Kasten, leichte Frage), danach geführt vor frei. Alle Werte, Bedingungen und
 * Bauteile kommen aus dem Seed, die Lösungen werden im Generator berechnet. Fehlercodes `sa-…` stehen in TAGS
 * (zusammenfassung.ts).
 */
import type { Anzeige, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ, KZelle } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf } from "./hilfen";

const ORT_SENSOR = "jg9-3-1";
const ORT_WERTE = "jg9-3-2";
const ORT_STEUER = "jg9-3-3";

// ---------------------------------------------------------------------------
// Gemeinsame Bausteine

const txt = (text: string): Anzeige => ({ art: "text", text });
const gross = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const codeAnzeige = (zeilen: readonly string[], sprache: "pseudocode" | "python", markiert?: readonly number[]): Anzeige => ({
  art: "code",
  sprache,
  text: zeilen.join("\n"),
  ...(markiert ? { markiert } : {}),
});

interface Teil {
  name: string;
  artikel: "Der" | "Die" | "Das";
  art: "Sensor" | "Aktor" | "Verarbeitung";
  /** dritte Person, beginnt mit einem Verb */
  tut: string;
}

/** Bauteile des Calliope mini (Taste B nur dort, wo keine eigene Beschreibung gebraucht wird) */
const TEILE: readonly Teil[] = [
  { name: "Lichtsensor", artikel: "Der", art: "Sensor", tut: "misst, wie hell es ist" },
  { name: "Temperatursensor", artikel: "Der", art: "Sensor", tut: "misst die Temperatur in °C" },
  { name: "Lagesensor", artikel: "Der", art: "Sensor", tut: "erkennt Neigen und Schütteln" },
  { name: "Mikrofon", artikel: "Das", art: "Sensor", tut: "misst, wie laut es ist" },
  { name: "Touch-Pin", artikel: "Der", art: "Sensor", tut: "erkennt eine Berührung" },
  { name: "Taste A", artikel: "Die", art: "Sensor", tut: "meldet, ob sie gedrückt ist" },
  { name: "LED-Matrix", artikel: "Die", art: "Aktor", tut: "zeigt Bilder, Zahlen und Text" },
  { name: "RGB-LED", artikel: "Die", art: "Aktor", tut: "leuchtet in vielen Farben" },
  { name: "Lautsprecher", artikel: "Der", art: "Aktor", tut: "spielt Töne und Melodien" },
  { name: "Motor", artikel: "Der", art: "Aktor", tut: "dreht ein Rad oder einen Propeller" },
  { name: "Prozessor", artikel: "Der", art: "Verarbeitung", tut: "wertet Werte aus und führt das Programm aus" },
];
const TASTE_B: Teil = { name: "Taste B", artikel: "Die", art: "Sensor", tut: "meldet, ob sie gedrückt ist" };
const teil = (name: string): Teil => TEILE.find((t) => t.name === name)!;

// ===========================================================================
// jg9-3-1 Sensor, Verarbeitung, Aktor

export const JG9_SENSOREN_BENENNEN_ID = "jg9-sensoren-benennen";

/** Mehrfachauswahl: Welche Bauteile sind Sensoren? (Erarbeitung) */
export function jg9SensorenBenennen(seed: number): AufgabeS {
  const z = zufall(seed);
  const nRichtig = z.int(2, 3);
  const richtige = z.auswahl([...TEILE.filter((t) => t.art === "Sensor"), TASTE_B], nRichtig);
  const falsche = z.auswahl(TEILE.filter((t) => t.art !== "Sensor"), 5 - nRichtig);
  const optionen = z
    .mischen([...richtige.map((t) => ({ t, richtig: true })), ...falsche.map((t) => ({ t, richtig: false }))])
    .map((o, i) => ({ ...o, id: `o${i}` }));
  const ids = optionen.filter((o) => o.richtig).map((o) => o.id);
  return {
    id: JG9_SENSOREN_BENENNEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_SENSOR),
    titel: "Welche Bauteile sind Sensoren?",
    auftrag: "Nutrotto sieht sich den Calliope mini an. Welche Bauteile messen oder erkennen etwas? Es können mehrere richtig sein.",
    info: {
      titel: "Sensor, Verarbeitung, Aktor",
      absaetze: [
        "Jedes Informatiksystem arbeitet nach dem EVA-Prinzip: Eingabe, Verarbeitung, Ausgabe.",
        "Ein Sensor misst oder erkennt etwas aus der Umgebung, zum Beispiel Licht, Temperatur oder Lautstärke, und liefert die Eingabe. Eine Taste erkennt, ob du drückst. Sie zählt wie ein Sensor, weil sie Eingaben liefert. Der Prozessor verarbeitet die Werte mit deinem Programm. Ein Aktor ist die Ausgabe: Er leuchtet, spielt einen Ton oder dreht sich.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Eingabe", "Verarbeitung", "Ausgabe"],
        zeilen: [["Sensor, zum Beispiel der Lichtsensor", "Prozessor mit dem Programm", "Aktor, zum Beispiel die RGB-LED"]],
      },
    },
    tipps: [
      "Ein Sensor liefert dem Calliope Werte aus der Umgebung. Frage dich bei jedem Bauteil: Misst oder erkennt es etwas?",
      "Bauteile, die leuchten, zeigen oder Töne spielen, geben etwas aus. Der Prozessor rechnet nur.",
      `Es sind genau ${nRichtig} Bauteile richtig. Zähle deine Auswahl nach.`,
    ],
    erklaerung: `Sensoren messen oder erkennen etwas und liefern die Eingabe: ${richtige.map((t) => t.name).join(", ")}. ${falsche.map((t) => t.name).join(", ")} ${falsche.length === 1 ? "gehört" : "gehören"} zur Verarbeitung oder zur Ausgabe.`,
    reiz: txt("Bauteile des Calliope mini"),
    ohneBuehne: true,
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: txt(o.t.name),
      text: o.t.name,
      ...(o.richtig
        ? {}
        : o.t.art === "Aktor"
          ? { hinweis: `${o.t.artikel} ${o.t.name} ${o.t.tut}. Das ist eine Ausgabe. Ein Sensor misst oder erkennt etwas und liefert Werte.`, fehlercode: "sa-sensor-aktor" }
          : { hinweis: `${o.t.artikel} ${o.t.name} ${o.t.tut}. Das ist Verarbeitung, keine Messung. Ein Sensor liefert Werte aus der Umgebung.`, fehlercode: "eva-verwechselt" }),
    })),
    richtig: ids[0],
    richtigMehrere: ids,
  };
}

export const JG9_BAUTEIL_FUNKTION_ID = "jg9-bauteil-funktion";

/** Zuordnen: Vier Bauteile und ihre Aufgabe */
export function jg9BauteilFunktion(seed: number): AufgabeZ {
  const z = zufall(seed);
  const gewaehlt = z.auswahl(TEILE, 4);
  const links = z.mischen(gewaehlt).map((t) => ({ id: `b${TEILE.indexOf(t)}`, anzeige: txt(t.name) }));
  const BSP: Record<string, string> = {
    Lichtsensor: "Ein Lichtsensor hat mit Licht zu tun",
    Temperatursensor: "Ein Temperatursensor hat mit Wärme zu tun",
    Lagesensor: "Ein Lagesensor hat mit der Lage des Calliope zu tun",
    Mikrofon: "Ein Mikrofon hat mit Geräuschen zu tun",
    "Touch-Pin": "Ein Touch-Pin wird berührt",
    "Taste A": "Eine Taste wird gedrückt",
    Lautsprecher: "Ein Lautsprecher hat mit Tönen zu tun",
    Motor: "Ein Motor dreht sich",
    "RGB-LED": "Eine RGB-LED hat mit Farben zu tun",
    "LED-Matrix": "Eine LED-Matrix hat mit Bildern zu tun",
    Prozessor: "Ein Prozessor hat mit dem Programm zu tun",
  };
  const bsp = gewaehlt.slice(0, 2).map((t) => BSP[t.name]).join(". ");
  const rechts = z.mischen(gewaehlt).map((t) => ({ id: `f${TEILE.indexOf(t)}`, anzeige: txt(gross(t.tut)) }));
  return {
    id: JG9_BAUTEIL_FUNKTION_ID,
    seed,
    format: "Z",
    ...kopf(ORT_SENSOR),
    titel: "Was kann welches Bauteil?",
    auftrag: "Auf dem Calliope mini sitzen viele Bauteile. Ordne jedem Bauteil zu, was es tut.",
    tipps: [
      "Sensoren messen oder erkennen etwas. Aktoren geben etwas aus. Der Prozessor führt das Programm aus.",
      `Die Namen verraten viel. ${bsp}. Beginne mit den Bauteilen, die du sicher kennst.`,
      "Jede Beschreibung passt zu genau einem Bauteil. Streiche zugeordnete Paare im Kopf durch, dann bleiben für den Rest weniger Möglichkeiten.",
    ],
    erklaerung: gewaehlt.map((t) => `${t.artikel} ${t.name} ${t.tut}.`).join(" "),
    links,
    rechts,
    loesung: Object.fromEntries(gewaehlt.map((t) => [`b${TEILE.indexOf(t)}`, `f${TEILE.indexOf(t)}`])),
    hinweis: "Frage dich bei jedem Bauteil: Misst es etwas, rechnet es oder gibt es etwas aus?",
  };
}

interface Geraet {
  name: string;
  sensor: readonly [string, string];
  aktor: readonly [string, string];
}

const GERAETE: readonly Geraet[] = [
  { name: "automatische Tür", sensor: ["Bewegungsmelder", "Radarsensor"], aktor: ["Türmotor", "Antrieb der Schiebetür"] },
  { name: "Nachtlicht", sensor: ["Lichtsensor", "Helligkeitssensor"], aktor: ["LED-Lampe", "Leuchtdiode"] },
  { name: "Rauchmelder", sensor: ["Rauchsensor", "optischer Rauchsensor"], aktor: ["Alarmsirene", "Piepser"] },
  { name: "Heizungsthermostat", sensor: ["Temperaturfühler", "Raumthermometer"], aktor: ["Ventilmotor", "Heizungsventil"] },
  { name: "Fußgängerampel", sensor: ["Anforderungstaster", "Taster am Mast"], aktor: ["Signallampen", "Ampellichter"] },
  { name: "Alarmanlage", sensor: ["Bewegungssensor", "Türkontakt"], aktor: ["Sirene", "Blitzleuchte"] },
  { name: "automatische Jalousie", sensor: ["Lichtsensor", "Windsensor"], aktor: ["Jalousiemotor", "Antrieb der Jalousie"] },
  { name: "Wasserhahn mit Sensor", sensor: ["Infrarotsensor", "Näherungssensor"], aktor: ["Magnetventil", "Wasserventil"] },
  { name: "Mähroboter", sensor: ["Regensensor", "Hindernissensor"], aktor: ["Fahrmotor", "Messerantrieb"] },
  { name: "Klimaanlage", sensor: ["Temperatursensor", "Raumthermometer"], aktor: ["Lüfter", "Kompressor"] },
];
const VERARBEITUNG = ["Steuerplatine", "Mikrocontroller", "Steuergerät", "Prozessor"] as const;

export const JG9_GERAET_ZERLEGEN_ID = "jg9-geraet-zerlegen";

/** Zuordnen: Die drei Teile eines Alltagsgeräts und ihre Rolle im EVA-Prinzip */
export function jg9GeraetZerlegen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const g = z.pick(GERAETE);
  const sensor = z.pick(g.sensor);
  const aktor = z.pick(g.aktor);
  const verarbeitung = z.pick(VERARBEITUNG);
  const teile = z.mischen([
    { id: "l0", name: sensor },
    { id: "l1", name: verarbeitung },
    { id: "l2", name: aktor },
  ]);
  return {
    id: JG9_GERAET_ZERLEGEN_ID,
    seed,
    format: "Z",
    ...kopf(ORT_SENSOR),
    titel: "Ein Gerät zerlegen",
    auftrag: `Ein Gerät, drei Teile: ${g.name}. Ordne jedem Teil seine Rolle im EVA-Prinzip zu.`,
    tipps: [
      "Eingabe, Verarbeitung, Ausgabe: Ein Teil misst etwas, ein Teil entscheidet, ein Teil tut etwas.",
      "Was bemerkt, dass sich etwas ändert, zum Beispiel Licht, Wärme oder eine Bewegung? Das liefert die Eingabe.",
      "Ein Aktor bewirkt etwas in der Umgebung: Er leuchtet, bewegt, klingelt oder öffnet. Das Teil, das zwischen Eingabe und Ausgabe steht, rechnet nur.",
    ],
    erklaerung: `Bei diesem Gerät ist ${sensor} der Sensor (Eingabe), ${verarbeitung} wertet die Werte aus (Verarbeitung) und ${aktor} tut etwas (Ausgabe, Aktor).`,
    links: teile.map((t) => ({ id: t.id, anzeige: txt(t.name) })),
    rechts: [
      { id: "r0", anzeige: txt("Eingabe (Sensor)") },
      { id: "r1", anzeige: txt("Verarbeitung") },
      { id: "r2", anzeige: txt("Ausgabe (Aktor)") },
    ],
    loesung: { l0: "r0", l1: "r1", l2: "r2" },
    hinweis: "Frage dich bei jedem Teil: Misst es etwas, entscheidet es oder tut es etwas?",
  };
}

export const JG9_EVA_KETTE_ID = "jg9-eva-kette-ordnen";

interface Kette {
  titel: string;
  schritte: (z: Zufall) => [string, string, string, string];
}

const KETTEN: readonly Kette[] = [
  {
    titel: "Nachtlicht",
    schritte: (z) => {
      const s = z.int(3, 8) * 10;
      const v = s - z.int(5, 25);
      return ["Es wird dunkel.", `Der Lichtsensor misst ${v}.`, `Das Programm erkennt: ${v} ist kleiner als ${s}.`, "Die RGB-LED leuchtet auf."];
    },
  },
  {
    titel: "Heizungsregler",
    schritte: (z) => {
      const s = z.int(18, 21);
      const v = s - z.int(1, 4);
      return ["Der Raum kühlt ab.", `Der Temperatursensor misst ${v} °C.`, `Das Programm erkennt: ${v} ist kleiner als ${s}.`, "Der Motor öffnet das Heizungsventil."];
    },
  },
  {
    titel: "Klatschlicht",
    schritte: (z) => {
      const s = z.int(10, 16) * 10;
      const v = s + z.int(20, 90);
      return ["Jemand klatscht.", `Das Mikrofon misst ${v}.`, `Das Programm erkennt: ${v} ist größer als ${s}.`, "Die LED-Matrix zeigt ein Herz."];
    },
  },
  {
    titel: "Alarmanlage in der Federmappe",
    schritte: (z) => {
      const s = z.int(6, 10) * 10;
      const v = s + z.int(20, 120);
      return ["Jemand öffnet die Federmappe.", `Der Lichtsensor misst ${v}.`, `Das Programm erkennt: ${v} ist größer als ${s}.`, "Der Lautsprecher spielt einen Alarmton."];
    },
  },
  {
    titel: "Schrittzähler",
    schritte: (z) => {
      const n = z.int(2, 40);
      return ["Du machst einen Schritt.", "Der Lagesensor erkennt die Erschütterung.", `Das Programm erhöht den Zähler von ${n} auf ${n + 1}.`, `Die LED-Matrix zeigt die Zahl ${n + 1}.`];
    },
  },
  {
    titel: "Zimmerthermometer",
    schritte: (z) => {
      const v = z.int(16, 27);
      return ["Die Raumtemperatur ändert sich.", `Der Temperatursensor misst ${v} °C.`, `Das Programm wandelt ${v} in eine Anzeige um.`, `Die LED-Matrix zeigt die Zahl ${v}.`];
    },
  },
];

/** Reihenfolge: Vom Ereignis in der Umgebung bis zur Ausgabe (EVA-Prinzip) */
export function jg9EvaKetteOrdnen(seed: number): AufgabeO {
  const z = zufall(seed);
  const kette = z.pick(KETTEN);
  const richtig = kette.schritte(z);
  let gemischt = z.mischen(richtig);
  while (gemischt.every((t, i) => t === richtig[i])) gemischt = z.mischen(richtig);
  const karten = gemischt.map((text, i) => ({ id: `k${i}`, text }));
  const idVon = (text: string) => karten.find((k) => k.text === text)!.id;
  return {
    id: JG9_EVA_KETTE_ID,
    seed,
    format: "O",
    ...kopf(ORT_SENSOR),
    titel: "Von der Umgebung zur Ausgabe",
    auftrag: `${kette.titel}: Bringe die vier Schritte in die richtige Reihenfolge.`,
    tipps: [
      "Am Anfang passiert etwas in der Umgebung. Am Ende tut ein Aktor etwas.",
      "Der Sensor muss erst messen, bevor das Programm einen Wert vergleichen oder verarbeiten kann.",
      "Die Reihe folgt dem EVA-Prinzip: Umgebung, Sensor (Eingabe), Programm (Verarbeitung), Aktor (Ausgabe).",
    ],
    erklaerung: "Zuerst ändert sich etwas in der Umgebung. Der Sensor misst es (Eingabe), das Programm wertet den Wert aus (Verarbeitung), zuletzt gibt ein Aktor etwas aus (Ausgabe).",
    karten: karten.map((k) => ({ id: k.id, anzeige: txt(k.text) })),
    loesung: richtig.map(idVon),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Denke an das EVA-Prinzip: erst Eingabe, dann Verarbeitung, zuletzt Ausgabe.",
  };
}

// ---------------------------------------------------------------------------
// Pseudocode im MakeCode-Stil: Sensoren, Bedingungen, Ausgaben

type Op = "<" | ">" | "<=" | ">=";
const opZeichen = (op: Op): string => (op === "<=" ? "≤" : op === ">=" ? "≥" : op);
const gilt = (op: Op, wert: number, s: number): boolean => (op === "<" ? wert < s : op === ">" ? wert > s : op === "<=" ? wert <= s : wert >= s);
const opWort = (op: "<" | ">"): string => (op === "<" ? "kleiner als" : "größer als");

type SensorArt = "licht" | "temperatur" | "laut";
interface SensorDef {
  /** Block im Pseudocode */
  pseudo: string;
  /** MakeCode Python */
  py: string;
  /** im Satz: „die Lichtstärke“ */
  satz: string;
  /** Spaltenkopf einer Tabelle */
  kopf: string;
  einheit: string;
  /** Bereich und Schritt der Schwellenwerte */
  sMin: number;
  sMax: number;
  schritt: number;
}

const SENSOREN_PROG: Record<SensorArt, SensorDef> = {
  licht: { pseudo: "Lichtstärke", py: "input.light_level()", satz: "die Lichtstärke", kopf: "Lichtstärke", einheit: "", sMin: 40, sMax: 200, schritt: 10 },
  temperatur: { pseudo: "Temperatur", py: "input.temperature()", satz: "die Temperatur", kopf: "Temperatur in °C", einheit: " °C", sMin: 15, sMax: 32, schritt: 1 },
  laut: { pseudo: "Lautstärke", py: "input.sound_level()", satz: "die Lautstärke", kopf: "Lautstärke", einheit: "", sMin: 60, sMax: 180, schritt: 10 },
};
const BEREICH: Record<SensorArt, string> = {
  licht: "Der Lichtsensor misst Werte von 0 bis 255. Passt die Zahl in der Bedingung zu diesem Bereich?",
  temperatur: "Der Temperatursensor misst die Lufttemperatur, also eher wenige Dutzend Grad. Passt die Zahl in der Bedingung dazu?",
  laut: "Der Mikrofon-Wert liegt zwischen 0 und 255. Passt die Zahl in der Bedingung zu diesem Bereich?",
};
const SENSOR_ARTEN: readonly SensorArt[] = ["licht", "temperatur", "laut"];

const schwelle = (z: Zufall, sd: SensorDef): number => sd.sMin + sd.schritt * z.int(0, (sd.sMax - sd.sMin) / sd.schritt);

interface Ausgabe {
  pseudo: string;
  /** MakeCode Python, wenn es den Block gibt */
  py?: string;
  /** für „sonst …“: rot, ein Herz */
  kurz: string;
  /** für „dann …“: leuchtet die RGB-LED rot */
  voll: string;
}

const FARBEN = ["rot", "gelb", "grün", "blau"] as const;
const farbAusgabe = (f: string): Ausgabe => ({ pseudo: `setze RGB-LED auf ${f}`, kurz: f, voll: `leuchtet die RGB-LED ${f}` });
const SYMBOLE = [
  { name: "Herz", py: "HEART", akk: "ein Herz" },
  { name: "Smiley", py: "HAPPY", akk: "einen Smiley" },
  { name: "trauriger Smiley", py: "SAD", akk: "einen traurigen Smiley" },
  { name: "Haken", py: "YES", akk: "einen Haken" },
  { name: "Kreuz", py: "NO", akk: "ein Kreuz" },
] as const;
const symbolAusgabe = (s: (typeof SYMBOLE)[number]): Ausgabe => ({
  pseudo: `zeige Symbol ${s.name}`,
  py: `basic.show_icon(IconNames.${s.py})`,
  kurz: s.akk,
  voll: `zeigt die LED-Matrix ${s.akk}`,
});

/** Drei verschiedene Ausgaben einer Art (Farben oder Symbole) */
function dreiAusgaben(z: Zufall): [Ausgabe, Ausgabe, Ausgabe] {
  const [a, b, c] = z.next() < 0.5 ? z.auswahl(FARBEN, 3).map(farbAusgabe) : z.auswahl(SYMBOLE, 3).map(symbolAusgabe);
  return [a, b, c];
}

interface Prog {
  sensor: SensorArt;
  op: "<" | ">";
  s: number;
  ja: Ausgabe;
  nein: Ausgabe;
}

type Sprache = "pseudocode" | "python";

/** Zeilen: 1 Kopf, 2 Bedingung, 3 dann, 4 sonst, 5 sonst-Zweig (Python hat dahinter noch den Startblock) */
function progZeilen(p: Prog, sprache: Sprache): string[] {
  const sd = SENSOREN_PROG[p.sensor];
  if (sprache === "python")
    return ["def on_forever():", `    if ${sd.py} ${p.op} ${p.s}:`, `        ${p.ja.py}`, "    else:", `        ${p.nein.py}`, "basic.forever(on_forever)"];
  return ["dauerhaft", `  wenn ${sd.pseudo} ${opZeichen(p.op)} ${p.s} dann`, `    ${p.ja.pseudo}`, "  sonst", `    ${p.nein.pseudo}`];
}

const sprachwahl = (z: Zufall, p: Prog): Sprache => (p.ja.py && p.nein.py && z.next() < 0.4 ? "python" : "pseudocode");

/** Beschreibung in Worten: „Wenn die Temperatur größer als 30 °C ist, leuchtet die RGB-LED rot, sonst grün.“ */
const beschreibung = (p: Prog): string => {
  const sd = SENSOREN_PROG[p.sensor];
  return `Wenn ${sd.satz} ${opWort(p.op)} ${p.s}${sd.einheit} ist, ${p.ja.voll}, sonst ${p.nein.kurz}.`;
};

export const JG9_ZEILE_ROLLE_ID = "jg9-zeile-rolle";

const AKTOR_ZEILEN = [
  { an: "setze RGB-LED auf rot", aus: "schalte RGB-LED aus" },
  { an: "setze RGB-LED auf grün", aus: "schalte RGB-LED aus" },
  { an: "zeige Symbol Herz", aus: "lösche die LED-Matrix" },
  { an: "spiele Alarmton", aus: "stoppe den Ton" },
  { an: "schalte Motor an", aus: "schalte Motor aus" },
] as const;

type Rolle = "Eingabe" | "Verarbeitung" | "Ausgabe";

/** Auswahl: Welche Rolle hat die markierte Zeile eines Steuerprogramms? */
export function jg9ZeileRolle(seed: number): AufgabeS {
  const z = zufall(seed);
  const sensor = SENSOREN_PROG[z.pick(SENSOR_ARTEN)];
  const op = z.pick(["<", ">"] as const);
  const s = schwelle(z, sensor);
  const aktor = z.pick(AKTOR_ZEILEN);
  const zeilen = ["dauerhaft", `  setze Wert auf ${sensor.pseudo}`, `  wenn Wert ${op} ${s} dann`, `    ${aktor.an}`, "  sonst", `    ${aktor.aus}`];
  const markiert = z.pick([2, 3, 4, 6]);
  const gesucht: Rolle = markiert === 2 ? "Eingabe" : markiert === 3 ? "Verarbeitung" : "Ausgabe";
  const rollen = z.mischen<Rolle>(["Eingabe", "Verarbeitung", "Ausgabe"]).map((name, i) => ({ id: `o${i}`, name }));
  const FALSCH: Record<Rolle, string> = {
    Eingabe: "Eingabe heißt: Ein Sensor wird ausgelesen und liefert einen Wert. Liest die markierte Zeile einen Sensor aus?",
    Verarbeitung: "Verarbeitung heißt: Werte werden verglichen oder berechnet. Passiert das in der markierten Zeile?",
    Ausgabe: "Ausgabe heißt: Ein Aktor wird angesteuert, etwas leuchtet, klingt oder bewegt sich. Passiert das in der markierten Zeile?",
  };
  const tipp3: Record<Rolle, string> = {
    Eingabe: `In der Zeile steht „${sensor.pseudo}“. Ist das ein Messwert oder etwas, das ausgegeben wird?`,
    Verarbeitung: "Die Zeile beginnt mit „wenn“ und enthält ein Vergleichszeichen. Was wird dort getan?",
    Ausgabe: "Die Zeile steuert ein Bauteil an, das leuchtet, klingt oder sich bewegt. Misst es etwas oder gibt es etwas aus?",
  };
  const zeile = zeilen[markiert - 1].trim();
  return {
    id: JG9_ZEILE_ROLLE_ID,
    seed,
    format: "S",
    ...kopf(ORT_SENSOR),
    titel: "Welche Rolle hat die Zeile?",
    auftrag: "Das Programm läuft auf dem Calliope mini. Eine Zeile ist markiert. Gehört sie zur Eingabe, zur Verarbeitung oder zur Ausgabe?",
    tipps: [
      "Eingabe: ein Sensor wird ausgelesen. Verarbeitung: Werte werden verglichen. Ausgabe: ein Aktor wird angesteuert.",
      "Suche in der markierten Zeile ein Wort für ein Bauteil, einen Messwert oder ein Vergleichszeichen.",
      tipp3[gesucht],
    ],
    erklaerung:
      gesucht === "Eingabe"
        ? `In der Zeile „${zeile}“ wird der Sensor ausgelesen. Das ist die Eingabe: Der Wert kommt aus der Umgebung ins Programm.`
        : gesucht === "Verarbeitung"
          ? `Die Zeile „${zeile}“ vergleicht den Wert mit einer Zahl und entscheidet damit, was passiert. Das ist die Verarbeitung.`
          : `Die Zeile „${zeile}“ steuert einen Aktor an: Etwas leuchtet, klingt oder bewegt sich. Das ist die Ausgabe.`,
    reiz: codeAnzeige(zeilen, "pseudocode", [markiert]),
    optionen: rollen.map((o) => ({
      id: o.id,
      anzeige: txt(o.name),
      text: o.name,
      ...(o.name === gesucht ? {} : { hinweis: FALSCH[o.name], fehlercode: "sa-zeile-rolle" }),
    })),
    richtig: rollen.find((o) => o.name === gesucht)!.id,
  };
}

export const JG9_SENSOR_AUFGABE_ID = "jg9-sensor-fuer-aufgabe";

interface Einsatz {
  text: string;
  sensor: string;
  /** Frage zum Vorgang, ohne den Sensor oder die Messgröße zu nennen */
  frage: string;
}

const EINSAETZE: readonly Einsatz[] = [
  { text: "Eine Fahrradlampe soll bei Dunkelheit angehen.", sensor: "Lichtsensor", frage: "Was passiert mit der Fahrradlampe, wenn es draußen dunkel wird?" },
  { text: "Ein Thermometer soll die Raumtemperatur anzeigen.", sensor: "Temperatursensor", frage: "Was ändert sich im Raum, wenn die Heizung läuft oder das Fenster offen ist?" },
  { text: "Ein Schrittzähler soll mitzählen, wenn du gehst.", sensor: "Lagesensor", frage: "Was geschieht mit dem Calliope in deiner Tasche bei jedem Schritt?" },
  { text: "Ein Würfel soll beim Schütteln eine Zahl zeigen.", sensor: "Lagesensor", frage: "Was geschieht mit dem Calliope in deiner Hand, wenn du würfelst?" },
  { text: "Ein Klatschschalter soll beim Klatschen das Licht anmachen.", sensor: "Mikrofon", frage: "Was ändert sich im Raum, wenn jemand in die Hände klatscht?" },
  { text: "Eine Alarmanlage in der Federmappe soll melden, wenn Licht einfällt.", sensor: "Lichtsensor", frage: "Was ändert sich in der Federmappe, wenn jemand sie öffnet?" },
  { text: "Eine Anzeige soll zeigen, wie laut es in der Klasse ist.", sensor: "Mikrofon", frage: "Was ändert sich in der Klasse, wenn viele Leute reden?" },
  { text: "Ein Zähler soll bei jedem Tastendruck um 1 steigen.", sensor: "Taste A", frage: "Was tust du, damit sich der Zähler ändert?" },
  { text: "Ein Klavier soll einen Ton spielen, wenn du den Pin berührst.", sensor: "Touch-Pin", frage: "Was tust du mit dem Finger, damit der Ton erklingt?" },
  { text: "Eine Wasserwaage soll zeigen, ob der Calliope gerade liegt.", sensor: "Lagesensor", frage: "Was ist anders, wenn der Calliope schief auf dem Tisch liegt?" },
  { text: "Ein Fieberwarner soll piepen, wenn es zu warm wird.", sensor: "Temperatursensor", frage: "Was ändert sich am Körper, wenn jemand Fieber hat?" },
];
const SENSORNAMEN = ["Lichtsensor", "Temperatursensor", "Lagesensor", "Mikrofon", "Taste A", "Touch-Pin"] as const;

/** Auswahl: Welcher Sensor passt zur Aufgabe? */
export function jg9SensorFuerAufgabe(seed: number): AufgabeS {
  const z = zufall(seed);
  const e = z.pick(EINSAETZE);
  const falsche = z.auswahl(SENSORNAMEN.filter((n) => n !== e.sensor), 3);
  const optionen = z.mischen([e.sensor, ...falsche]).map((name, i) => ({ id: `o${i}`, name }));
  return {
    id: JG9_SENSOR_AUFGABE_ID,
    seed,
    format: "S",
    ...kopf(ORT_SENSOR),
    titel: "Welcher Sensor passt?",
    auftrag: "Nutrotto baut mit dem Calliope das System auf der Karte. Welchen Sensor braucht er dafür?",
    tipps: [
      "Überlege, was der Calliope hier wahrnehmen muss: Licht, Wärme, Bewegung, Ton, Druck oder Berührung?",
      "Jeder Sensor misst genau eine Sache. Sieh dir an, was die vier Sensoren messen.",
      `${e.frage} Genau das muss der Calliope bemerken.`,
    ],
    erklaerung: `${teil(e.sensor).artikel} ${e.sensor} ${teil(e.sensor).tut}. Genau das braucht diese Anlage.`,
    reiz: txt(e.text),
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: txt(o.name),
      text: o.name,
      ...(o.name === e.sensor
        ? {}
        : { hinweis: `${teil(o.name).artikel} ${o.name} ${teil(o.name).tut}. Das hilft hier nicht weiter. Was soll gemessen werden?`, fehlercode: "sa-sensor-unpassend" }),
    })),
    richtig: optionen.find((o) => o.name === e.sensor)!.id,
  };
}

export const JG9_BAUTEILLISTE_ID = "jg9-bauteilliste-system";

interface Anlage {
  text: string;
  braucht: readonly string[];
  /** gleichwertige Alternativen, die nicht als falsche Antwort auftauchen dürfen */
  nie: readonly string[];
}

const ANLAGEN: readonly Anlage[] = [
  { text: "ein Nachtlicht, das bei Dunkelheit leuchtet", braucht: ["Lichtsensor", "RGB-LED"], nie: ["LED-Matrix"] },
  { text: "ein Thermometer, das bei Hitze einen Warnton spielt", braucht: ["Temperatursensor", "Lautsprecher"], nie: [] },
  { text: "ein Klatschlicht, das beim Klatschen leuchtet", braucht: ["Mikrofon", "RGB-LED"], nie: ["LED-Matrix"] },
  { text: "einen Schrittzähler, der die Schritte als Zahl zeigt", braucht: ["Lagesensor", "LED-Matrix"], nie: [] },
  { text: "einen Würfel, der beim Schütteln eine Zahl zeigt", braucht: ["Lagesensor", "LED-Matrix"], nie: [] },
  { text: "einen Ventilator, der sich bei Wärme dreht", braucht: ["Temperatursensor", "Motor"], nie: [] },
  { text: "ein Klavier, das beim Berühren der Pins Töne spielt", braucht: ["Touch-Pin", "Lautsprecher"], nie: [] },
  { text: "eine Alarmanlage für die Federmappe, die bei Lichteinfall piept", braucht: ["Lichtsensor", "Lautsprecher"], nie: [] },
  { text: "eine Wetterstation, die Temperatur und Helligkeit als Zahlen zeigt", braucht: ["Temperatursensor", "Lichtsensor", "LED-Matrix"], nie: ["RGB-LED"] },
];
const OPTIONS_BAUTEILE = TEILE.filter((t) => t.art !== "Verarbeitung").map((t) => t.name);

/** Mehrfachauswahl: Welche Bauteile braucht das System? (aus Bauteilen ein Informatiksystem konstruieren) */
export function jg9BauteillisteSystem(seed: number): AufgabeS {
  const z = zufall(seed);
  const a = z.pick(ANLAGEN);
  const falsche = z.auswahl(OPTIONS_BAUTEILE.filter((n) => !a.braucht.includes(n) && !a.nie.includes(n)), 5 - a.braucht.length);
  const optionen = z
    .mischen([...a.braucht.map((name) => ({ name, richtig: true })), ...falsche.map((name) => ({ name, richtig: false }))])
    .map((o, i) => ({ ...o, id: `o${i}` }));
  const ids = optionen.filter((o) => o.richtig).map((o) => o.id);
  const sensoren = a.braucht.filter((n) => teil(n).art === "Sensor");
  const aktoren = a.braucht.filter((n) => teil(n).art === "Aktor");
  return {
    id: JG9_BAUTEILLISTE_ID,
    seed,
    format: "S",
    ...kopf(ORT_SENSOR),
    titel: "Welche Bauteile braucht das System?",
    auftrag: `Nutrotto baut ${a.text}. Welche Bauteile braucht er dafür? Der Prozessor ist immer dabei.`,
    tipps: [
      "Ein System braucht mindestens einen Sensor für die Eingabe und einen Aktor für die Ausgabe.",
      "Frage dich: Was muss der Calliope wahrnehmen? Und was soll er danach tun?",
      `Du suchst ${a.braucht.length} Bauteile, ${sensoren.length === 1 ? "einen Sensor" : `${sensoren.length} Sensoren`} und ${aktoren.length === 1 ? "einen Aktor" : `${aktoren.length} Aktoren`}.`,
    ],
    erklaerung: `Eingabe: ${sensoren.join(", ")}. Ausgabe: ${aktoren.join(", ")}. Dazwischen verarbeitet der Prozessor die Werte mit dem Programm. Die anderen Bauteile braucht diese Anlage nicht.`,
    reiz: txt("Bauteile zur Auswahl"),
    ohneBuehne: true,
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: txt(o.name),
      text: o.name,
      ...(o.richtig ? {} : { hinweis: `${teil(o.name).artikel} ${o.name} ${teil(o.name).tut}. Das braucht diese Anlage nicht.`, fehlercode: "sa-bauteil-zuviel" }),
    })),
    richtig: ids[0],
    richtigMehrere: ids,
  };
}

// ===========================================================================
// jg9-3-2 Sensorwerte auswerten

export const JG9_WERTE_LICHT_ID = "jg9-werte-lichtsensor";
const IN_RAUM = (r: string): string => (["Kantine", "Turnhalle", "Bibliothek"].includes(r) ? `In der ${r}` : `Im ${r}`);
const RAEUME = ["Keller", "Klassenzimmer", "Flur", "Pausenhof", "Turnhalle", "Bibliothek", "Werkraum", "Kantine"] as const;

/** Auswahl: Aus Lichtstärken den hellsten oder dunkelsten Raum finden (Erarbeitung) */
export function jg9WerteLichtsensor(seed: number): AufgabeS {
  const z = zufall(seed);
  const raeume = z.auswahl(RAEUME, 4);
  let werte: number[] = [];
  for (let n = 0; n < 200; n++) {
    werte = raeume.map(() => z.int(0, 255));
    const s = [...werte].sort((a, b) => a - b);
    if (s.every((w, i) => i === 0 || w - s[i - 1] >= 15)) break;
  }
  const dunkel = z.next() < 0.5;
  const ziel = werte.indexOf(dunkel ? Math.min(...werte) : Math.max(...werte));
  const gegenteil = werte.indexOf(dunkel ? Math.max(...werte) : Math.min(...werte));
  const optionen = raeume.map((r, i) => ({ id: `o${i}`, raum: r, wert: werte[i] }));
  return {
    id: JG9_WERTE_LICHT_ID,
    seed,
    format: "S",
    ...kopf(ORT_WERTE),
    titel: "Hell oder dunkel?",
    auftrag: `Der Lichtsensor hat in vier Räumen gemessen. In welchem Raum ist es am ${dunkel ? "dunkelsten" : "hellsten"}?`,
    info: {
      titel: "Der Lichtsensor liefert Zahlen",
      absaetze: [
        "Der Lichtsensor des Calliope mini misst die Lichtstärke als Zahl von 0 bis 255. Das Programm kann diese Zahl auslesen und mit anderen Zahlen vergleichen.",
        "Je größer der Wert, desto heller ist es. Je kleiner der Wert, desto dunkler.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Lichtstärke", "ungefähr"],
        zeilen: [["0", "ganz dunkel"], ["128", "mittel hell"], ["255", "sehr hell"]],
      },
    },
    tipps: [
      "Vergleiche die Zahlen miteinander. Du musst die Zahlen nicht umrechnen.",
      "Je größer die Lichtstärke, desto heller ist es.",
      `Suche den ${dunkel ? "kleinsten" : "größten"} Wert in der Tabelle. Zu welchem Raum gehört er?`,
    ],
    erklaerung: `Je größer die Lichtstärke, desto heller. ${IN_RAUM(raeume[ziel])} ist der Wert ${werte[ziel]}, das ist der ${dunkel ? "kleinste" : "größte"} der vier Werte. Dort ist es am ${dunkel ? "dunkelsten" : "hellsten"}.`,
    reiz: { art: "tabelle", kopf: ["Raum", "Lichtstärke"], zeilen: optionen.map((o) => [o.raum, String(o.wert)]) },
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: txt(o.raum),
      text: o.raum,
      ...(o.id === `o${ziel}`
        ? {}
        : o.id === `o${gegenteil}`
          ? { hinweis: `${IN_RAUM(o.raum)} ist die Lichtstärke ${o.wert}. Je kleiner der Wert, desto dunkler. Du hast den ${dunkel ? "hellsten" : "dunkelsten"} Raum gewählt.`, fehlercode: "sa-hell-dunkel" }
          : { hinweis: `${IN_RAUM(o.raum)} ist die Lichtstärke ${o.wert}. Es gibt einen Raum, der ${dunkel ? "noch dunkler" : "noch heller"} ist.`, fehlercode: "sa-werte-verglichen" }),
    })),
    richtig: `o${ziel}`,
  };
}

export const JG9_BEDINGUNG_ID = "jg9-bedingung-auswerten";

interface Schalter {
  teil: string;
  /** „die RGB-LED“ im Satz */
  mit: string;
  ja: Ausgabe;
  nein: Ausgabe;
  jaWort: string;
  neinWort: readonly string[];
  schreibe: string;
}

const SCHALTER: readonly Schalter[] = [
  { teil: "RGB-LED", mit: "die RGB-LED", ja: { pseudo: "schalte RGB-LED an", kurz: "an", voll: "" }, nein: { pseudo: "schalte RGB-LED aus", kurz: "aus", voll: "" }, jaWort: "an", neinWort: ["aus"], schreibe: "an oder aus" },
  { teil: "Motor", mit: "der Motor", ja: { pseudo: "schalte Motor an", kurz: "an", voll: "" }, nein: { pseudo: "schalte Motor aus", kurz: "aus", voll: "" }, jaWort: "an", neinWort: ["aus"], schreibe: "an oder aus" },
  {
    teil: "LED-Matrix",
    mit: "die LED-Matrix",
    ja: { pseudo: "zeige Symbol Herz", py: "basic.show_icon(IconNames.HEART)", kurz: "", voll: "" },
    nein: { pseudo: "lösche die LED-Matrix", py: "basic.clear_screen()", kurz: "", voll: "" },
    jaWort: "Herz",
    neinWort: ["leer", "nichts"],
    schreibe: "Herz oder leer",
  },
];

/** Tabelle ausfüllen: Was macht der Aktor bei diesen Sensorwerten? (Grenzwerte inklusive) */
export function jg9BedingungAuswerten(seed: number): AufgabeK {
  const z = zufall(seed);
  const art = z.pick(SENSOR_ARTEN);
  const sd = SENSOREN_PROG[art];
  const op = z.pick(["<", ">", "<=", ">="] as const);
  const s = schwelle(z, sd);
  const aktor = z.pick(SCHALTER);
  // fünf Werte: die Schwelle selbst, zwei darunter, zwei darüber
  const ks = z.mischen([1, 2, 3, 4]);
  const werte = z.mischen([s, s - ks[0] * sd.schritt, s - ks[1] * sd.schritt, s + ks[2] * sd.schritt, s + ks[3] * sd.schritt]);
  const zeilen: KZelle[][] = werte.map((w) => [String(w), { erwartet: gilt(op, w, s) ? [aktor.jaWort] : [...aktor.neinWort] }]);
  const zeichen = opZeichen(op);
  const strikt = op === "<" || op === ">";
  const sprache: Sprache = aktor.ja.py && z.next() < 0.4 ? "python" : "pseudocode";
  const zeilenText =
    sprache === "python"
      ? ["def on_forever():", `    if ${sd.py} ${op} ${s}:`, `        ${aktor.ja.py}`, "    else:", `        ${aktor.nein.py}`, "basic.forever(on_forever)"]
      : ["dauerhaft", `  wenn ${sd.pseudo} ${zeichen} ${s} dann`, `    ${aktor.ja.pseudo}`, "  sonst", `    ${aktor.nein.pseudo}`];
  const satz = (w: number) => (gilt(op, w, s) ? `Bei ${w} stimmt die Bedingung, also: ${aktor.jaWort}.` : `Bei ${w} stimmt die Bedingung nicht, also: ${aktor.neinWort[0]}.`);
  return {
    id: JG9_BEDINGUNG_ID,
    seed,
    format: "K",
    ...kopf(ORT_WERTE),
    titel: "Bedingung prüfen",
    auftrag: `Der Calliope liest dauerhaft ${sd.satz}. Was macht ${aktor.mit} bei diesen Messwerten? Schreibe ${aktor.schreibe}.`,
    tipps: [
      "Setze jeden Messwert in die Bedingung ein und prüfe, ob sie stimmt.",
      "Stimmt die Bedingung, läuft die Zeile unter „dann“. Stimmt sie nicht, läuft die Zeile unter „sonst“.",
      `Achte besonders auf den Wert ${s}: Er ist genau so groß wie die Zahl in der Bedingung. Zählt das Zeichen „${zeichen}“ ihn mit?`,
    ],
    erklaerung: `${[...werte].sort((a, b) => a - b).map(satz).join(" ")} Bei genau ${s} entscheidet das Zeichen: ${strikt ? "< und > zählen den Wert nicht mit." : "≤ und ≥ zählen den Wert mit."}`,
    reiz: codeAnzeige(zeilenText, sprache),
    kopf: [sd.kopf, aktor.teil],
    zeilen,
    hinweis: "Bei genau gleichem Wert entscheidet das Zeichen: < und > zählen ihn nicht mit, ≤ und ≥ schon.",
  };
}

export const JG9_ZWEI_BEDINGUNGEN_ID = "jg9-zwei-bedingungen";

const AUSGABEN_ZEILE = ["zeige Symbol Herz", "setze RGB-LED auf grün", "spiele Alarmton", "schalte Motor an"] as const;

/** Mehrfachauswahl: Bei welchen Messungen stimmt „und“ beziehungsweise „oder“? */
export function jg9ZweiBedingungen(seed: number): AufgabeS {
  const z = zufall(seed);
  const [artA, artB] = z.auswahl(SENSOR_ARTEN, 2);
  const a = { sd: SENSOREN_PROG[artA], op: z.pick(["<", ">"] as const), s: 0 };
  const b = { sd: SENSOREN_PROG[artB], op: z.pick(["<", ">"] as const), s: 0 };
  a.s = schwelle(z, a.sd);
  b.s = schwelle(z, b.sd);
  const und = z.next() < 0.5;
  /** ein Wert, der die Bedingung erfüllt (ja) oder nicht erfüllt (nein), nie genau auf der Schwelle */
  const wert = (c: typeof a, ja: boolean): number => {
    const nachUnten = (c.op === "<") === ja;
    // der Messwert bleibt im Bereich des Sensors (0 bis 255)
    const platz = nachUnten ? Math.floor((c.s - 5) / c.sd.schritt) : Math.floor((250 - c.s) / c.sd.schritt);
    const k = z.int(1, Math.min(6, platz)) * c.sd.schritt;
    return nachUnten ? c.s - k : c.s + k;
  };
  type Fall = { a: boolean; b: boolean };
  const faelle: Fall[] = und
    ? [{ a: true, b: true }, { a: true, b: true }, { a: true, b: false }, { a: false, b: true }, { a: false, b: false }]
    : [{ a: true, b: true }, { a: true, b: false }, { a: false, b: true }, { a: false, b: false }, { a: false, b: false }];
  let paare: { fall: Fall; wa: number; wb: number }[] = [];
  for (let n = 0; n < 200; n++) {
    paare = faelle.map((fall) => ({ fall, wa: wert(a, fall.a), wb: wert(b, fall.b) }));
    if (new Set(paare.map((p) => `${p.wa}|${p.wb}`)).size === 5) break;
  }
  const text = (p: { wa: number; wb: number }) => `${a.sd.pseudo} ${p.wa}${a.sd.einheit}, ${b.sd.pseudo} ${p.wb}${b.sd.einheit}`;
  const optionen = z.mischen(paare).map((p, i) => ({ ...p, id: `o${i}` }));
  const ids = optionen.filter((o) => (und ? o.fall.a && o.fall.b : o.fall.a || o.fall.b)).map((o) => o.id);
  const aktion = z.pick(AUSGABEN_ZEILE);
  const bed = `${a.sd.pseudo} ${a.op} ${a.s} ${und ? "und" : "oder"} ${b.sd.pseudo} ${b.op} ${b.s}`;
  return {
    id: JG9_ZWEI_BEDINGUNGEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_WERTE),
    titel: "Zwei Bedingungen auswerten",
    auftrag: "Bei welchen Messungen führt der Calliope die Zeile unter „wenn“ aus? Es können mehrere richtig sein.",
    tipps: [
      "Prüfe jede Messung einzeln: Stimmt die erste Bedingung? Stimmt die zweite?",
      und ? "Bei „und“ müssen beide Bedingungen stimmen." : "Bei „oder“ reicht es, wenn eine der beiden Bedingungen stimmt.",
      `Es sind genau ${ids.length} Messungen richtig. Zähle deine Auswahl nach.`,
    ],
    erklaerung: `${und ? "Bei „und“ müssen beide Bedingungen stimmen" : "Bei „oder“ reicht eine stimmende Bedingung"}. Das trifft hier auf ${ids.length} Messungen zu.`,
    reiz: codeAnzeige(["dauerhaft", `  wenn ${bed} dann`, `    ${aktion}`], "pseudocode"),
    optionen: optionen.map((o) => {
      const ok = ids.includes(o.id);
      const nurEine = o.fall.a !== o.fall.b;
      return {
        id: o.id,
        anzeige: txt(text(o)),
        text: text(o),
        ...(ok
          ? {}
          : nurEine
            ? { hinweis: `Hier stimmt nur ${o.fall.a ? "die erste" : "die zweite"} Bedingung. Bei „und“ müssen beide stimmen.`, fehlercode: "sa-und-oder" }
            : { hinweis: und ? "Hier stimmt keine der beiden Bedingungen." : "Bei „oder“ reicht eine stimmende Bedingung, aber hier stimmt keine.", fehlercode: "sa-bedingung-nein" }),
      };
    }),
    richtig: ids[0],
    richtigMehrere: ids,
  };
}

export const JG9_SCHWELLE_ID = "jg9-schwellenwert-waehlen";

/** Eine Antwort: der Schwellenwert und, wenn er falsch ist, die Rückmeldung dazu */
interface Schwelle {
  x: number;
  fehler?: { hinweis: string; code: string };
}

/** Auswahl: Welcher Schwellenwert trennt die Messwerte richtig? (Lampe bei Dunkelheit oder Alarm bei Licht) */
export function jg9SchwellenwertWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const dunkel = z.next() < 0.5;
  const mitte = (a: number, b: number) => 5 * Math.round((a + b) / 10);
  let optionen: Schwelle[] = [];
  let auftrag = "";
  let erklaerung = "";
  let gruppen: string[][] = [];
  const zu = (hinweis: string, code: string) => ({ hinweis, code });
  for (let n = 0; n < 100; n++) {
    if (dunkel) {
      // Lampe an, wenn Lichtstärke < x: nachts alle < x, tagsüber alle >= x
      const nacht = [z.int(4, 14), z.int(16, 28), z.int(30, 44)];
      const tag = [z.int(110, 140), z.int(150, 185), z.int(190, 225)];
      const richtig = mitte(nacht[2], tag[0]);
      const keinNachtwert = z.int(2, nacht[0]);
      const manchNachtwert = z.int(nacht[0] + 1, nacht[2]);
      const niedrig: Schwelle = z.next() < 0.5
        ? { x: keinNachtwert, fehler: zu(`Bei ${keinNachtwert} schaltet sich die Lampe nachts nie ein: Kein Nachtwert ist kleiner als ${keinNachtwert}.`, "sa-schwelle-niedrig") }
        : { x: manchNachtwert, fehler: zu(`Bei ${manchNachtwert} schaltet sich die Lampe nicht bei jedem Nachtwert ein: ${nacht[2]} ist nicht kleiner als ${manchNachtwert}.`, "sa-schwelle-niedrig") };
      const teilweise = z.int(tag[0] + 1, tag[2]);
      const immer = z.int(tag[2] + 5, 250);
      optionen = [
        { x: richtig },
        niedrig,
        { x: teilweise, fehler: zu(`Bei ${teilweise} geht die Lampe auch tagsüber an: ${tag[0]} ist kleiner als ${teilweise}.`, "sa-schwelle-hoch") },
        { x: immer, fehler: zu(`Bei ${immer} ist die Lampe immer an, sogar beim hellsten Tageswert ${tag[2]}.`, "sa-schwelle-hoch") },
      ];
      auftrag = "Eine Lampe soll nachts leuchten: wenn Lichtstärke < Schwellenwert. Welcher Schwellenwert passt zu den Messwerten?";
      erklaerung = `Nachts sind alle Werte kleiner als ${richtig}, tagsüber ist keiner kleiner als ${richtig}. Darum schaltet die Lampe genau nachts ein. Der Schwellenwert muss größer als ${nacht[2]} und höchstens ${tag[0]} sein.`;
      gruppen = [["nachts", nacht.join(", ")], ["tagsüber", tag.join(", ")]];
    } else {
      // Alarm, wenn Lichtstärke > x: Mappe zu alle <= x, Mappe offen alle > x
      const zu_ = [z.int(0, 6), z.int(7, 14), z.int(15, 28)];
      const offen = [z.int(90, 130), z.int(140, 180), z.int(190, 230)];
      const richtig = mitte(zu_[2], offen[0]);
      const niedrig = z.int(0, zu_[2] - 1);
      const teilweise = z.int(offen[0], offen[2] - 1);
      const nie = z.int(offen[2], 250);
      optionen = [
        { x: richtig },
        { x: niedrig, fehler: zu(`Bei ${niedrig} piept die Mappe schon, wenn sie zu ist: ${zu_[2]} ist größer als ${niedrig}.`, "sa-schwelle-niedrig") },
        { x: teilweise, fehler: zu(`Bei ${teilweise} piept die Mappe nicht bei jedem offenen Wert: ${offen[0]} ist nicht größer als ${teilweise}.`, "sa-schwelle-hoch") },
        { x: nie, fehler: zu(`Bei ${nie} piept die Mappe nie, auch nicht beim größten Wert ${offen[2]}.`, "sa-schwelle-hoch") },
      ];
      auftrag = "Die Federmappe soll piepen, wenn Licht einfällt: wenn Lichtstärke > Schwellenwert. Welcher Schwellenwert passt zu den Messwerten?";
      erklaerung = `Bei geschlossener Mappe ist kein Wert größer als ${richtig}, bei offener Mappe ist jeder Wert größer als ${richtig}. Der Schwellenwert muss mindestens ${zu_[2]} und kleiner als ${offen[0]} sein.`;
      gruppen = [["Mappe zu", zu_.join(", ")], ["Mappe offen", offen.join(", ")]];
    }
    if (new Set(optionen.map((o) => o.x)).size === 4) break;
  }
  const reihe = z.mischen(optionen).map((o, i) => ({ ...o, id: `o${i}` }));
  return {
    id: JG9_SCHWELLE_ID,
    seed,
    format: "S",
    ...kopf(ORT_WERTE),
    titel: "Den Schwellenwert wählen",
    auftrag,
    tipps: [
      "Sieh dir beide Zeilen der Tabelle an. In der einen Gruppe soll das Programm etwas tun, in der anderen nicht.",
      dunkel
        ? "Der Schwellenwert muss zwischen dem größten Wert der dunklen Gruppe und dem kleinsten Wert der hellen Gruppe liegen."
        : "Der Schwellenwert muss zwischen dem größten Wert der geschlossenen Mappe und dem kleinsten Wert der offenen Mappe liegen.",
      "Teste jeden Vorschlag mit allen Messwerten: Stimmt die Bedingung genau dort, wo sie stimmen soll?",
    ],
    erklaerung,
    reiz: { art: "tabelle", kopf: ["Situation", "Gemessene Lichtstärke"], zeilen: gruppen },
    optionen: reihe.map((o) => ({
      id: o.id,
      anzeige: txt(String(o.x)),
      text: String(o.x),
      ...(o.fehler ? { hinweis: o.fehler.hinweis, fehlercode: o.fehler.code } : {}),
    })),
    richtig: reihe.find((o) => !o.fehler)!.id,
  };
}

export const JG9_TEMP_AMPEL_ID = "jg9-temperatur-ampel";

/** Tabelle ausfüllen: Temperaturampel mit drei Zweigen (wenn, sonst wenn, sonst) */
export function jg9TemperaturAmpel(seed: number): AufgabeK {
  const z = zufall(seed);
  const a = z.int(5, 15);
  const b = a + z.int(10, 20);
  const op1 = z.pick(["<", "<="] as const);
  const op2 = z.pick(["<", "<="] as const);
  const [f1, f2, f3] = z.auswahl(FARBEN, 3);
  const farbe = (t: number) => (gilt(op1, t, a) ? f1 : gilt(op2, t, b) ? f2 : f3);
  const mittel = z.int(a + 2, b - 2);
  const werte = z.mischen([a - z.int(1, 4), a, mittel, b, b + z.int(1, 5)]);
  const erwartet = (f: string) => (f === "grün" ? ["grün", "gruen"] : [f]);
  const prog = [
    "dauerhaft",
    `  wenn Temperatur ${opZeichen(op1)} ${a} dann`,
    `    setze RGB-LED auf ${f1}`,
    `  sonst wenn Temperatur ${opZeichen(op2)} ${b} dann`,
    `    setze RGB-LED auf ${f2}`,
    "  sonst",
    `    setze RGB-LED auf ${f3}`,
  ];
  return {
    id: JG9_TEMP_AMPEL_ID,
    seed,
    format: "K",
    ...kopf(ORT_WERTE),
    titel: "Die Temperaturampel",
    auftrag: "Der Calliope misst die Temperatur. Welche Farbe zeigt die RGB-LED bei diesen Werten? Schreibe die Farbe.",
    tipps: [
      "Prüfe von oben nach unten: Die erste Bedingung, die stimmt, entscheidet. Danach wird nichts mehr geprüft.",
      "Stimmt keine der beiden Bedingungen, gilt das letzte „sonst“.",
      `Achte auf die Werte ${a} und ${b}: Zählt das Zeichen in der Bedingung sie mit?`,
    ],
    erklaerung: `Der Calliope prüft erst die erste Bedingung, dann die zweite, sonst gilt der letzte Zweig. Die Ergebnisse: ${[...werte].sort((x, y) => x - y).map((t) => `${t} °C ergibt ${farbe(t)}`).join(", ")}.`,
    reiz: codeAnzeige(prog, "pseudocode"),
    kopf: ["Temperatur in °C", "RGB-LED"],
    zeilen: werte.map((t) => [String(t), { erwartet: erwartet(farbe(t)) }]),
    hinweis: "Prüfe bei Werten auf der Grenze, ob in der Bedingung < oder ≤ steht.",
  };
}

export const JG9_TEMP_RT_ID = "jg9-temperatur-rt-tabelle";

/** Tabelle ausfüllen: Temperaturbereiche mit der Raumtemperatur RT als Bezug (fünf Farben, Grenzfälle) */
export function jg9TemperaturRtTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const rt = z.int(17, 25);
  const farbeZu = (d: number) => (d > 3 ? "Rot" : d > 2 ? "Orange" : d > 1 ? "Gelb" : d > -1 ? "Grün" : "Blau");
  const grenzen = [-1, 1, 2, 3];
  let abstaende: number[] = [];
  for (let n = 0; n < 100; n++) {
    abstaende = z.auswahl([-4, -2, -1, 0, 1, 2, 3, 4, 5], 5);
    if (abstaende.filter((d) => grenzen.includes(d)).length >= 2) break;
  }
  const erwartet = (f: string) => (f === "Grün" ? ["grün", "gruen"] : [f.toLowerCase()]);
  return {
    id: JG9_TEMP_RT_ID,
    seed,
    format: "K",
    ...kopf(ORT_WERTE),
    titel: "Temperatur rund um die Raumtemperatur",
    auftrag: `Raumtemperatur RT = ${rt} °C. Welche Farbe zeigt die RGB-LED bei diesen Messwerten? Schreibe die Farbe.`,
    tipps: [
      `Rechne zuerst die Grenzen mit deiner Raumtemperatur aus: RT + 1, RT + 2, RT + 3 und RT − 1 sind ${rt + 1}, ${rt + 2}, ${rt + 3} und ${rt - 1}.`,
      "Suche für jeden Messwert die Zeile, deren Bedingung stimmt. Es passt genau eine Zeile.",
      "Ein Wert genau auf einer Grenze gehört zur Zeile mit ≤, nicht zur Zeile mit <.",
    ],
    erklaerung: `Mit RT = ${rt} gelten diese Grenzen: Rot über ${rt + 3}, Orange über ${rt + 2} bis ${rt + 3}, Gelb über ${rt + 1} bis ${rt + 2}, Grün über ${rt - 1} bis ${rt + 1}, Blau bis ${rt - 1}. Ergebnis: ${[...abstaende].sort((x, y) => x - y).map((d) => `${rt + d} °C ergibt ${farbeZu(d)}`).join(", ")}.`,
    reiz: {
      art: "tabelle",
      kopf: ["Bedingung", "Farbe"],
      zeilen: [
        ["Temperatur > RT + 3", "Rot"],
        ["RT + 2 < Temperatur ≤ RT + 3", "Orange"],
        ["RT + 1 < Temperatur ≤ RT + 2", "Gelb"],
        ["RT − 1 < Temperatur ≤ RT + 1", "Grün"],
        ["Temperatur ≤ RT − 1", "Blau"],
      ],
    },
    kopf: ["Temperatur in °C", "RGB-LED"],
    zeilen: abstaende.map((d) => [String(rt + d), { erwartet: erwartet(farbeZu(d)) }]),
    hinweis: "Rechne die Grenzen mit deiner Raumtemperatur aus und achte auf < und ≤.",
  };
}

// ===========================================================================
// jg9-3-3 Steuerprogramme lesen

export const JG9_EREIGNIS_ID = "jg9-ereignis-programm";

const EREIGNISSE = [
  { key: "a", block: "wenn Taste A gedrückt", tat: "drückst Taste A" },
  { key: "b", block: "wenn Taste B gedrückt", tat: "drückst Taste B" },
  { key: "s", block: "wenn geschüttelt", tat: "schüttelst den Calliope" },
] as const;

/** Auswahl: Welches Symbol zeigt die Matrix nach einer Folge von Ereignissen? (Erarbeitung) */
export function jg9EreignisProgramm(seed: number): AufgabeS {
  const z = zufall(seed);
  const symbole = z.auswahl(SYMBOLE, 3);
  const bloecke = z.mischen(EREIGNISSE);
  const symbolVon = (key: string) => symbole[EREIGNISSE.findIndex((e) => e.key === key)];
  const zeilen = bloecke.flatMap((e) => [e.block, `  zeige Symbol ${symbolVon(e.key).name}`]);
  let folge: (typeof EREIGNISSE)[number][] = [];
  do folge = Array.from({ length: z.int(2, 3) }, () => z.pick(EREIGNISSE));
  while (new Set(folge.map((e) => e.key)).size < 2);
  const letzte = folge[folge.length - 1];
  const gesucht = symbolVon(letzte.key);
  const tatText = folge.map((e) => e.tat);
  const satz = tatText.length === 2 ? `${tatText[0]} und ${tatText[1]}` : `${tatText[0]}, ${tatText[1]} und ${tatText[2]}`;
  const LEER = "Nichts, die Matrix bleibt leer";
  const optionen = z
    .mischen([...symbole.map((s) => ({ name: gross(s.name) })), { name: LEER }])
    .map((o, i) => ({ ...o, id: `o${i}` }));
  const hinweisFuer = (name: string): { hinweis: string; fehlercode: string } => {
    if (name === LEER)
      return { hinweis: "Es ist mindestens ein Ereignis eingetreten. Dann läuft der Block dazu und die Matrix zeigt etwas.", fehlercode: "sa-ereignis-ignoriert" };
    const idx = symbole.findIndex((s) => gross(s.name) === name);
    const e = EREIGNISSE[idx];
    if (!folge.some((f) => f.key === e.key)) return { hinweis: `Das Symbol gehört zum Block „${e.block}“. Dieses Ereignis ist aber nicht eingetreten.`, fehlercode: "sa-ereignis-nicht" };
    return { hinweis: `Das Symbol gehört zum Block „${e.block}“. Danach ist noch ein Ereignis eingetreten, das die Matrix ändert.`, fehlercode: "sa-ereignis-ueberschrieben" };
  };
  return {
    id: JG9_EREIGNIS_ID,
    seed,
    format: "S",
    ...kopf(ORT_STEUER),
    titel: "Ereignisse und Symbole",
    auftrag: `Du ${satz}, in dieser Reihenfolge. Welches Symbol zeigt die LED-Matrix am Ende?`,
    info: {
      titel: "Ereignisse und Dauerschleife",
      absaetze: [
        "Ein Steuerprogramm besteht aus Blöcken. Ein Ereignisblock wie „wenn Taste A gedrückt“ läuft nur, wenn dieses Ereignis eintritt. Dann führt der Calliope die Zeilen darunter aus.",
        "Die LED-Matrix behält ihr Bild, bis ein anderer Block etwas Neues anzeigt. Der Block „dauerhaft“ wiederholt seine Zeilen immer wieder, zum Beispiel um einen Sensor auszulesen. Im Beispiel unten spielt der Calliope einen Alarmton, sobald du Taste A drückst.",
      ],
      anzeige: codeAnzeige(["wenn Taste A gedrückt", "  spiele Alarmton"], "pseudocode"),
    },
    tipps: [
      "Gehe die Ereignisse in der Reihenfolge durch, in der sie eintreten. Suche zu jedem den passenden Block.",
      "Jeder Block ersetzt das Bild, das vorher auf der Matrix stand.",
      "Entscheidend ist das Ereignis, das als letztes eintritt. Welchen Block löst es aus?",
    ],
    erklaerung: `Jedes Ereignis startet seinen Block und ersetzt das Bild. Das letzte Ereignis ist: du ${letzte.tat}. Der Block „${letzte.block}“ zeigt das Symbol ${gesucht.name}.`,
    reiz: codeAnzeige(zeilen, "pseudocode"),
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: txt(o.name),
      text: o.name,
      ...(o.name === gross(gesucht.name) ? {} : hinweisFuer(o.name)),
    })),
    richtig: optionen.find((o) => o.name === gross(gesucht.name))!.id,
  };
}

export const JG9_AMPEL_ID = "jg9-ampel-reihenfolge";

/** Reihenfolge: Die Phasen einer Ampel als Programmschritte (Autoampel oder Fußgängerampel mit Taste A) */
export function jg9AmpelReihenfolge(seed: number): AufgabeO {
  const z = zufall(seed);
  const auto = z.next() < 0.5;
  let richtig: string[];
  let titel: string;
  let tipps: [string, string, string];
  let erklaerung: string;
  if (auto) {
    const rot = z.int(4, 15);
    const gruen = z.int(4, 12);
    const gelb = z.int(2, 4);
    titel = "Die Autoampel";
    richtig = [`Rot leuchtet ${rot} s`, "Rot und Gelb leuchten 1 s", `Grün leuchtet ${gruen} s`, `Gelb leuchtet ${gelb} s`];
    tipps = [
      "Denke an eine Ampel an der Straße: Welche Farbe kommt nach Grün, welche vor Grün?",
      "Bevor die Autos fahren dürfen, warnt die Ampel mit zwei Farben gleichzeitig.",
      "Danach beginnt alles von vorn. Die Autos warten bei Rot, und der Ablauf beginnt mit der Phase, in der nur Rot leuchtet.",
    ];
    erklaerung = "Eine Autoampel läuft immer in dieser Reihe: Rot, Rot und Gelb zusammen, Grün, Gelb, dann wieder Rot. Gelb allein warnt vor Rot, Rot und Gelb warnt vor Grün.";
  } else {
    const gelb = z.int(2, 4);
    const gruen = z.int(5, 15);
    titel = "Die Fußgängerampel";
    richtig = [z.next() < 0.5 ? "Warte, bis Taste A gedrückt wird" : "Warte, bis Taste B gedrückt wird", `Autos: Gelb für ${gelb} s`, `Autos: Rot, Fußgänger: Grün für ${gruen} s`, "Autos: Grün, Fußgänger: Rot"];
    tipps = [
      "Eine Fußgängerampel wartet zuerst auf einen Tastendruck der Fußgänger. Erst dann ändert sich etwas.",
      "Die Autos bekommen erst eine Warnung, bevor sie halten müssen.",
      "Zum Schluss ist der Ausgangszustand wieder hergestellt: Die Autos fahren, die Fußgänger warten.",
    ];
    erklaerung = "Das Programm wartet auf den Tastendruck (Eingabe). Dann schaltet es die Autos über Gelb auf Rot, gibt den Fußgängern Grün und stellt am Ende den Ausgangszustand wieder her.";
  }
  let gemischt = z.mischen(richtig);
  while (gemischt.every((t, i) => t === richtig[i])) gemischt = z.mischen(richtig);
  const karten = gemischt.map((text, i) => ({ id: `k${i}`, text }));
  const idVon = (text: string) => karten.find((k) => k.text === text)!.id;
  return {
    id: JG9_AMPEL_ID,
    seed,
    format: "O",
    ...kopf(ORT_STEUER),
    titel,
    auftrag: `Der Calliope steuert eine Ampel. Bringe die Schritte des Programms in die richtige Reihenfolge.${auto ? " Der Ablauf beginnt in der Phase, in der nur Rot leuchtet." : ""}`,
    tipps,
    erklaerung,
    karten: karten.map((k) => ({ id: k.id, anzeige: txt(k.text) })),
    loesung: richtig.map(idVon),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Stelle dir die Ampel Schritt für Schritt vor.",
  };
}

export const JG9_ZAEHLER_ID = "jg9-zaehler-tabelle";

/** Tabelle ausfüllen: Der Zähler eines Programms nach Ereignissen (Schütteln, Taste A, Taste B) */
export function jg9ZaehlerTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const start = z.pick([0, 0, 5, 10]);
  const schritt = z.int(1, 3);
  let plus = z.int(2, 6);
  if (plus === schritt) plus += 3;
  type Ereignis = "s" | "a" | "b";
  let ereignisse: Ereignis[] = [];
  for (let n = 0; n < 200; n++) {
    ereignisse = Array.from({ length: 6 }, () => z.pick<Ereignis>(["s", "s", "a", "b"]));
    if (["s", "a", "b"].every((k) => ereignisse.includes(k as Ereignis)) && ereignisse[0] !== "a") break;
  }
  let zaehler = start;
  const verlauf = ereignisse.map((e) => {
    zaehler = e === "s" ? zaehler + schritt : e === "b" ? zaehler + plus : 0;
    return zaehler;
  });
  const text = { s: "du schüttelst", a: "du drückst Taste A", b: "du drückst Taste B" } as const;
  const prog = [
    `setze Zähler auf ${start}`,
    "dauerhaft",
    "  zeige Zahl Zähler",
    "wenn geschüttelt",
    `  ändere Zähler um ${schritt}`,
    "wenn Taste A gedrückt",
    "  setze Zähler auf 0",
    "wenn Taste B gedrückt",
    `  ändere Zähler um ${plus}`,
  ];
  return {
    id: JG9_ZAEHLER_ID,
    seed,
    format: "K",
    ...kopf(ORT_STEUER),
    titel: "Der Zähler im Programm",
    auftrag: "Die LED-Matrix zeigt den Zähler. Welche Zahl steht nach jedem Ereignis dort? Gehe von oben nach unten vor.",
    tipps: [
      "Beginne mit dem Startwert. Jedes Ereignis rechnet mit dem Wert, der vorher dastand.",
      "Schütteln und Taste B ändern den Zähler um die Zahl im Block. Taste A setzt ihn auf einen festen Wert.",
      "Schreibe den neuen Zählerstand in jede Zeile. Der Wert darüber ist dein Ausgangspunkt für die nächste Zeile.",
    ],
    erklaerung: `Der Zähler startet bei ${start}. ${ereignisse.map((e, i) => `${gross(text[e])}: ${e === "a" ? "Der Zähler wird 0." : `${i === 0 ? start : verlauf[i - 1]} + ${e === "s" ? schritt : plus} = ${verlauf[i]}.`}`).join(" ")}`,
    reiz: codeAnzeige(prog, "pseudocode"),
    kopf: ["Ereignis", "Zähler"],
    zeilen: [["Start", String(start)], ...ereignisse.map((e, i): KZelle[] => [text[e], { erwartet: [String(verlauf[i])] }])],
    hinweis: "Rechne in jeder Zeile mit dem Wert aus der Zeile darüber weiter.",
  };
}

export const JG9_AMPEL_DAUER_ID = "jg9-ampel-dauer";

/** Eintippen: Wie lange läuft ein Ampelprogramm (Pausen in Millisekunden, Wiederholung)? */
export function jg9AmpelDauer(seed: number): AufgabeT {
  const z = zufall(seed);
  // echte Ampelfolgen: Grün, Gelb, Rot (in jeder Drehung) oder nur Rot und Grün wie bei Fußgängern
  const dreier = ["grün", "gelb", "rot"];
  const start = z.int(0, 2);
  const folge: string[] = z.next() < 0.6 ? [...dreier.slice(start), ...dreier.slice(0, start)] : z.pick([["rot", "grün"], ["grün", "rot"]]);
  const phasen = folge.map((f) => ({ f, ms: (f === "gelb" ? z.int(1, 4) : z.int(2, 12)) * 1000 }));
  const n = z.int(2, 4);
  const vorlauf = z.next() < 0.5 ? z.int(1, 5) * 1000 : 0;
  const summe = phasen.reduce((s, p) => s + p.ms, 0);
  const gesamt = (vorlauf + n * summe) / 1000;
  const zeilen = [
    ...(vorlauf ? [`pausiere ${vorlauf} ms`] : []),
    `wiederhole ${n} mal`,
    ...phasen.flatMap((p) => [`  setze RGB-LED auf ${p.f}`, `  pausiere ${p.ms} ms`]),
    "setze RGB-LED auf aus",
  ];
  return {
    id: JG9_AMPEL_DAUER_ID,
    seed,
    format: "T",
    ...kopf(ORT_STEUER),
    titel: "Wie lange läuft das Programm?",
    auftrag: "Der Calliope startet dieses Ampelprogramm. Wie viele Sekunden dauert es, bis es zu Ende ist?",
    tipps: [
      "Eine Pause von 1000 ms dauert 1 Sekunde. Rechne die Pausen in Sekunden um.",
      "Zähle alle Pausen in einem Durchlauf der Schleife zusammen. Die Schleife läuft mehrmals.",
      vorlauf
        ? "Eine Pause vor der Schleife zählt nur einmal. Die Pausen in der Schleife zählen so oft, wie die Schleife läuft."
        : "Das Ausschalten am Ende braucht keine Zeit. Wie oft läuft die Schleife, und welche Pausen gehören zu einem Durchlauf?",
    ],
    erklaerung: `Ein Durchlauf dauert ${phasen.map((p) => p.ms / 1000).join(" + ")} = ${summe / 1000} s. Bei ${n} Durchläufen sind das ${n} · ${summe / 1000} = ${(n * summe) / 1000} s${vorlauf ? `. Dazu kommt die Pause vor der Schleife mit ${vorlauf / 1000} s, zusammen ${gesamt} s` : ""}.`,
    reiz: [codeAnzeige(zeilen, "pseudocode")],
    eingabe: { label: "Dauer in Sekunden", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(gesamt)],
    hinweis: "Rechne 1000 ms = 1 s. Pausen in der Schleife zählen bei jedem Durchlauf.",
  };
}

export const JG9_PROGRAMM_PASST_ID = "jg9-programm-passt";

/** Auswahl: Welches Programm erfüllt die Beschreibung? (vier Programme, drei davon mit je einem eigenen Fehler) */
export function jg9ProgrammPasst(seed: number): AufgabeS {
  const z = zufall(seed);
  const art = z.pick(SENSOR_ARTEN);
  const sd = SENSOREN_PROG[art];
  const [ja, nein] = dreiAusgaben(z);
  const p: Prog = { sensor: art, op: z.pick(["<", ">"] as const), s: schwelle(z, sd), ja, nein };
  const sprache = sprachwahl(z, p);
  const andererSensor = z.pick(SENSOR_ARTEN.filter((x) => x !== art));
  const abstand = z.int(2, 5) * sd.schritt;
  const andereSchwelle = z.next() < 0.5 && p.s - abstand >= 0 ? p.s - abstand : p.s + abstand;
  type Variante = { name: string; prog: Prog; hinweis: string; fehlercode: string };
  const alle: Variante[] = [
    { name: "umgekehrt", prog: { ...p, op: p.op === "<" ? ">" : "<" }, hinweis: `Dieses Programm vergleicht mit „${p.op === "<" ? ">" : "<"}“. Lies in der Beschreibung nach, ob „größer“ oder „kleiner“ gemeint ist.`, fehlercode: "sa-vergleich-umgekehrt" },
    { name: "vertauscht", prog: { ...p, ja: nein, nein: ja }, hinweis: "Dieses Programm gibt in beiden Fällen genau das Gegenteil von dem aus, was die Beschreibung verlangt.", fehlercode: "sa-ausgaben-vertauscht" },
    { name: "sensor", prog: { ...p, sensor: andererSensor }, hinweis: `Dieses Programm liest ${SENSOREN_PROG[andererSensor].satz} aus. Die Beschreibung nennt einen anderen Sensorwert.`, fehlercode: "sa-sensor-programm" },
    { name: "schwelle", prog: { ...p, s: andereSchwelle }, hinweis: `Dieses Programm vergleicht mit ${andereSchwelle}. Die Beschreibung nennt eine andere Zahl.`, fehlercode: "sa-schwelle-programm" },
  ];
  const falsche = z.auswahl(alle, 3);
  const optionen = z.mischen([{ name: "richtig", prog: p, hinweis: "", fehlercode: "" }, ...falsche]).map((o, i) => ({ ...o, id: `o${i}` }));
  return {
    id: JG9_PROGRAMM_PASST_ID,
    seed,
    format: "S",
    ...kopf(ORT_STEUER),
    titel: "Welches Programm passt?",
    auftrag: "Welches der vier Programme macht genau das, was in der Beschreibung steht?",
    tipps: [
      "Lies zuerst die Beschreibung genau und suche darin vier Angaben: Sensor, Vergleich, Zahl und die beiden Ausgaben.",
      "Prüfe jedes Programm mit diesen vier Angaben. Jedes falsche Programm weicht an einer Stelle ab.",
      `Achte auf die Zahl ${p.s} und auf das Vergleichszeichen. Das Zeichen muss zum Wort „${opWort(p.op)}“ passen.`,
    ],
    erklaerung: `${beschreibung(p)} Nur ein Programm stimmt in allen vier Angaben überein: Sensor, Vergleichszeichen, Zahl und Ausgaben. Die anderen weichen an einer Stelle ab.`,
    reiz: txt(`Beschreibung: ${beschreibung(p)}`),
    optionen: optionen.map((o) => {
      const zeilen = progZeilen(o.prog, sprache);
      return {
        id: o.id,
        anzeige: { art: "code" as const, sprache, text: zeilen.join("\n"), zeilennummern: false },
        text: zeilen.join(" | "),
        ...(o.name === "richtig" ? {} : { hinweis: o.hinweis, fehlercode: o.fehlercode }),
      };
    }),
    richtig: optionen.find((o) => o.name === "richtig")!.id,
  };
}

export const JG9_FEHLER_FINDEN_ID = "jg9-fehler-finden";

/** Auswahl: Welche Zeile des Steuerprogramms ist falsch? (Vergleich, unmögliche Schwelle, Sensor oder Ausgabe falsch) */
export function jg9FehlerFinden(seed: number): AufgabeS {
  const z = zufall(seed);
  const art = z.pick(SENSOR_ARTEN);
  const sd = SENSOREN_PROG[art];
  const [ja, nein, dritte] = dreiAusgaben(z);
  const soll: Prog = { sensor: art, op: z.pick(["<", ">"] as const), s: schwelle(z, sd), ja, nein };
  const fehler = z.pick(["vergleich", "schwelle", "sensor", "ja", "nein"] as const);
  const ist: Prog = { ...soll };
  let zeile = 2;
  let tipp3 = "";
  let erkl = "";
  const sprache = sprachwahl(z, soll);
  switch (fehler) {
    case "vergleich":
      ist.op = soll.op === "<" ? ">" : "<";
      tipp3 = "Lies das Vergleichszeichen in der Bedingung. Passt es zu „größer“ oder „kleiner“ in der Beschreibung?";
      erkl = `In Zeile 2 steht „${ist.op}“, die Beschreibung verlangt „${opWort(soll.op)}“. Mit dem falschen Zeichen läuft der Calliope genau im falschen Fall los.`;
      break;
    case "schwelle":
      ist.s = soll.s * 10;
      tipp3 = `Vergleiche die Zahl in der Bedingung mit der Zahl in der Beschreibung. ${BEREICH[art]}`;
      erkl = `In Zeile 2 steht ${ist.s} statt ${soll.s}. So einen großen Wert misst der Calliope nicht. Die Bedingung wäre ${soll.op === ">" ? "nie" : "immer"} wahr.`;
      break;
    case "sensor":
      ist.sensor = z.pick(SENSOR_ARTEN.filter((x) => x !== art));
      tipp3 = "Vergleiche den Sensorwert in der Bedingung mit dem Sensorwert aus der Beschreibung.";
      erkl = `In Zeile 2 wird ${SENSOREN_PROG[ist.sensor].satz} ausgelesen. Die Beschreibung verlangt aber ${sd.satz}.`;
      break;
    case "ja":
      ist.ja = dritte;
      zeile = 3;
      tipp3 = "Vergleiche die Ausgabe unter „dann“ mit der Ausgabe, die die Beschreibung für diesen Fall verlangt.";
      erkl = "Unter „dann“ steht eine andere Ausgabe als in der Beschreibung.";
      break;
    default:
      ist.nein = dritte;
      zeile = 5;
      tipp3 = "Prüfe, was nach „sonst“ passiert, wenn die Bedingung nicht stimmt. Steht dort, was die Beschreibung sagt?";
      erkl = "Nach „sonst“ steht eine andere Ausgabe als in der Beschreibung.";
  }
  const zeilen = progZeilen(ist, sprache);
  const korrekt = progZeilen(soll, sprache);
  const optionen = [2, 3, 4, 5].map((n) => ({ n, id: `z${n}`, text: `Zeile ${n}: ${zeilen[n - 1].trim()}` }));
  return {
    id: JG9_FEHLER_FINDEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_STEUER),
    titel: "Den Fehler im Programm finden",
    auftrag: `Soll: ${beschreibung(soll)} Welche Zeile ist falsch?`,
    tipps: [
      "Vergleiche die Beschreibung Wort für Wort mit dem Programm: Sensor, Vergleich, Zahl und beide Ausgaben.",
      "Eine Zeile passt nicht zur Beschreibung. Alle anderen tun genau das, was die Beschreibung sagt.",
      tipp3,
    ],
    erklaerung: `${erkl} Richtig wäre in Zeile ${zeile}: „${korrekt[zeile - 1].trim()}“.`,
    reiz: codeAnzeige(zeilen, sprache),
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: txt(o.text),
      text: o.text,
      ...(o.n === zeile ? {} : { hinweis: `Zeile ${o.n} macht, was die Beschreibung verlangt. Suche an einer anderen Stelle weiter.`, fehlercode: "sa-zeile-in-ordnung" }),
    })),
    richtig: `z${zeile}`,
  };
}

// ---------------------------------------------------------------------------

export const JG9_3_EINTRAEGE: readonly Katalogeintrag[] = [
  eintrag(ORT_SENSOR, { id: JG9_SENSOREN_BENENNEN_ID, format: "S", titel: "Welche Bauteile sind Sensoren?", generator: jg9SensorenBenennen }),
  eintrag(ORT_SENSOR, { id: JG9_BAUTEIL_FUNKTION_ID, format: "Z", titel: "Was kann welches Bauteil?", generator: jg9BauteilFunktion }),
  eintrag(ORT_SENSOR, { id: JG9_GERAET_ZERLEGEN_ID, format: "Z", titel: "Ein Gerät zerlegen", generator: jg9GeraetZerlegen }),
  eintrag(ORT_SENSOR, { id: JG9_EVA_KETTE_ID, format: "O", titel: "Von der Umgebung zur Ausgabe", generator: jg9EvaKetteOrdnen }),
  eintrag(ORT_SENSOR, { id: JG9_ZEILE_ROLLE_ID, format: "S", titel: "Welche Rolle hat die Zeile?", generator: jg9ZeileRolle }),
  eintrag(ORT_SENSOR, { id: JG9_SENSOR_AUFGABE_ID, format: "S", titel: "Welcher Sensor passt?", generator: jg9SensorFuerAufgabe }),
  eintrag(ORT_SENSOR, { id: JG9_BAUTEILLISTE_ID, format: "S", titel: "Welche Bauteile braucht das System?", generator: jg9BauteillisteSystem }),

  eintrag(ORT_WERTE, { id: JG9_WERTE_LICHT_ID, format: "S", titel: "Hell oder dunkel?", generator: jg9WerteLichtsensor }),
  eintrag(ORT_WERTE, { id: JG9_BEDINGUNG_ID, format: "K", titel: "Bedingung prüfen", generator: jg9BedingungAuswerten }),
  eintrag(ORT_WERTE, { id: JG9_ZWEI_BEDINGUNGEN_ID, format: "S", titel: "Zwei Bedingungen auswerten", generator: jg9ZweiBedingungen }),
  eintrag(ORT_WERTE, { id: JG9_SCHWELLE_ID, format: "S", titel: "Den Schwellenwert wählen", generator: jg9SchwellenwertWaehlen }),
  eintrag(ORT_WERTE, { id: JG9_TEMP_AMPEL_ID, format: "K", titel: "Die Temperaturampel", generator: jg9TemperaturAmpel }),
  eintrag(ORT_WERTE, { id: JG9_TEMP_RT_ID, format: "K", titel: "Temperatur rund um die Raumtemperatur", generator: jg9TemperaturRtTabelle }),

  eintrag(ORT_STEUER, { id: JG9_EREIGNIS_ID, format: "S", titel: "Ereignisse und Symbole", generator: jg9EreignisProgramm }),
  eintrag(ORT_STEUER, { id: JG9_AMPEL_ID, format: "O", titel: "Die Ampel", generator: jg9AmpelReihenfolge }),
  eintrag(ORT_STEUER, { id: JG9_ZAEHLER_ID, format: "K", titel: "Der Zähler im Programm", generator: jg9ZaehlerTabelle }),
  eintrag(ORT_STEUER, { id: JG9_AMPEL_DAUER_ID, format: "T", titel: "Wie lange läuft das Programm?", generator: jg9AmpelDauer }),
  eintrag(ORT_STEUER, { id: JG9_PROGRAMM_PASST_ID, format: "S", titel: "Welches Programm passt?", generator: jg9ProgrammPasst }),
  eintrag(ORT_STEUER, { id: JG9_FEHLER_FINDEN_ID, format: "S", titel: "Den Fehler im Programm finden", generator: jg9FehlerFinden }),
];
