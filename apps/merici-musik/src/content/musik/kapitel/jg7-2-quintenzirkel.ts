/**
 * Jahrgang 7, Kapitel 2 „Quintenzirkel“: Tonarten bis fünf Vorzeichen, der Quintenzirkel als Kette der Quinten, Dur und Moll im Zirkel.
 * Übungs-ids stehen als String-Literal in dieser Datei (der Selbsttest ordnet so zu). Aufbau wie jg6-2-tonleiter.ts.
 *
 * Katalog-Vermerke (Plan moll-quinten, Abschnitt „Katalog-Vermerke“):
 * - a) jg7-2-2 führt den Begriff „Quinte“ selbst ein (mu7-quinte-taste, Tipp 1). Ein Intervall-Kapitel davor gibt es nicht.
 * - b) Enharmonische Tonarten (Fis-Dur und Ges-Dur, sechs Vorzeichen) kommen nicht vor. Die Erklärung von mu7-zirkel-schritte bei Summe sechs sagt nur,
 *   dass beide Wege um den Kreis gleich lang sind. Ein späteres Kapitel ist vorgemerkt.
 * - d) Kleine Inhaltsräume: mu7-vorzeichnung-lesen (Stufen etwa 14, 18, 22) und Typ C von mu7-parallel-zirkel (8 Paare).
 *   Wiederholung nach etwa zehn Aufgaben ist hinnehmbar.
 * - e) jg7-2-3 ist bewusst ein kurzes Unterkapitel mit zwei Übungen.
 * - h) Der Quintenzirkel wird als Kette der Quinten behandelt, nicht als Kreis. Das Bild fehlt und ist als spätere Grundlage vorgemerkt.
 *   Den Begriff erklärt Tipp 1 von mu7-zirkel-nachbar in einem Satz.
 * - i) mu7-tonart-vorzeichen Stufe 1 ist bewusst eine Brücke: G, D, A, F, B, Es sind aus Jg. 6 bekannt, neu sind E-Dur und As-Dur und
 *   werden doppelt gewichtet gezogen.
 * - j) Die Anzeige-Nummer ergibt sich aus der Position im Buch, die ids enthalten sie nicht.
 * - f) mu7-vorzeichnung-lesen nutzt die Anzeige „noten“ mit leerer Tonliste und Vorzeichnung (Grundlage 2 ist vorhanden).
 */
import { ausDiatonisch, diatonisch, midi, type Schluessel, type Ton } from "@schule/noten/src/tonhoehe";
import { kBereich, kBereichAbwaerts, pruefeKBereich, type TastenBereich } from "@schule/noten/src/kbereich";
import {
  ALLE_TONARTEN_BIS_5,
  B_REIHE,
  KREUZ_REIHE,
  paralleltonart,
  tonartDM,
  tonartText,
  tonleiterDM,
  type Geschlecht,
  type TonartDM,
} from "@schule/noten/src/tonleiter";
import type { Level } from "../../types";
import type { AufgabeK, AufgabeS, Anzeige } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf, mischeOptionen } from "./hilfen";
import {
  anzahlText,
  artNomen,
  grossWort,
  lageToene,
  liste,
  namenWeiss,
  nachStufen,
  nm,
  quinteTon,
  reiheVon,
  sekundeTon,
  tonText,
  tonartAusTonBis5 as tonartAusTon,
  tonartAusTon as tonartAusTonFrei,
  fuelleTonarten,
  fuellHinweis,
  zahlRang,
  mitDurOption,
  halbtoeneText,
  esIst,
  vzBeschreibung,
  vzNamen,
  vzTon,
  waehle,
  zahlWort,
  type Falsch,
} from "./moll-quinten-hilfen";

export const ORT_TONARTEN = "jg7-2-1";
export const ORT_ZIRKEL = "jg7-2-2";
export const ORT_DUR_MOLL = "jg7-2-3";

type Art = "kreuz" | "b";

// ---------------------------------------------------------------- gemeinsame Bausteine

/** Vorzeichenzahl mit Richtung: Kreuze positiv, b negativ */
const zahlVon = (t: TonartDM) => (t.art === "b" ? -t.anzahl : t.anzahl);
const artVon = (zahl: number): Art => (zahl < 0 ? "b" : "kreuz");
const anderer = (a: Art): Art => (a === "b" ? "kreuz" : "b");
/** Tonarten eines Geschlechts mit höchstens `max` Vorzeichen, von b nach Kreuz sortiert */
const kette = (g: Geschlecht, max: number): TonartDM[] =>
  ALLE_TONARTEN_BIS_5.filter((t) => t.geschlecht === g && t.anzahl <= max).sort((a, b) => zahlVon(a) - zahlVon(b));
const mitZahl = (g: Geschlecht, zahl: number): TonartDM | undefined => ALLE_TONARTEN_BIS_5.find((t) => t.geschlecht === g && zahlVon(t) === zahl);
const artWort = (g: Geschlecht) => (g === "dur" ? "Dur" : "Moll");
const GRUND = (t: TonartDM): Ton => ({ stamm: t.grundton.stamm, vz: t.grundton.vz, oktave: 4 });
const namenVonZahl = (zahl: number): string[] => (zahl === 0 ? [] : reiheVon(artVon(zahl)).slice(0, Math.abs(zahl)));
const zahlText = (zahl: number) => (zahl === 0 ? "keine Vorzeichen" : anzahlText(artVon(zahl), Math.abs(zahl)));
const kreuzWort = (n: number, art: Art) => (art === "b" ? "b" : n === 1 ? "Kreuz" : "Kreuze");
const ORDINAL = ["erste", "zweite", "dritte", "vierte", "fünfte"] as const;
const schritteText = (n: number) => (n === 1 ? "ein Schritt" : `${zahlWort(n)} Schritte`);

/**
 * Ablenker für „Wie viele Vorzeichen?“ und „Welche Vorzeichen?“. Jede Zahl kommt höchstens einmal vor, und Kreuze und b stehen je in
 * zwei der vier Optionen. So verrät weder eine doppelte Zahl noch die häufigere Art die Lösung. `als` bestimmt die Schreibweise.
 */
function zahlOptionen(z: Zufall, art: Art, n: number, als: "anzahl" | "liste", denkweg: string): Falsch[] {
  const text = (a: Art, m: number) => (als === "anzahl" ? anzahlText(a, m) : liste(reiheVon(a).slice(0, m)));
  const naeher = [n - 1, n + 1].filter((m) => m >= 1 && m <= 5);
  const m1 = z.pick(naeher);
  const andere = z.auswahl([1, 2, 3, 4, 5].filter((m) => m !== n && m !== m1), 2);
  return [
    // Der Hinweis nennt keine Richtung (ein Vorzeichen mehr oder weniger), sonst wäre die Lösung bei gleicher Art verraten
    { text: text(art, m1), hinweis: denkweg, fehlercode: m1 < n ? "vorzeichen-zuwenig" : "vorzeichen-zuviel" },
    ...andere.map((m): Falsch => ({ text: text(anderer(art), m), hinweis: "Prüfe, ob es Kreuze oder b sind, und zähle die Vorzeichen noch einmal.", fehlercode: "kreuz-b-verwechselt" })),
  ];
}

// ---------------------------------------------------------------- 2.1 Tonarten bis fünf Vorzeichen

const REIHE_ID = "mu7-vorzeichen-reihe";

const KETTEN_TIPP = `Die Kreuze kommen in dieser Reihenfolge.\n${KREUZ_REIHE.slice(0, 7).join(", ")}\nDie b kommen in der umgekehrten Reihenfolge.\n${B_REIHE.slice(0, 7).join(", ")}\nDas erste b heißt „b“, danach es, as, des, ges.`;

/**
 * Ablenker für ein einzelnes Vorzeichen an Platz k (0 bis 4) der Reihe von `art`: zwei der gleichen Art an falscher Stelle der Reihe
 * (so lässt sich die Antwort nicht durch Streichen der anderen Art finden) und eines der anderen Art.
 */
function einzelAblenker(z: Zufall, art: Art, k: number, art2: "dazu" | "weg" | "platz"): Falsch[] {
  const reihe = reiheVon(art);
  const gegen = reiheVon(anderer(art));
  const hinweisFrueh = art2 === "platz" ? "Dieses Vorzeichen steht früher in der Reihe." : art2 === "weg" ? "Dieses Vorzeichen bleibt stehen, es fällt nicht weg." : "Dieses Vorzeichen hat die Starttonart schon.";
  const hinweisSpaet = art2 === "platz" ? "Dieses Vorzeichen steht später in der Reihe." : "Dieses Vorzeichen kommt erst später in der Reihe.";
  const gegenstueck = art2 === "platz" ? "Prüfe, ob in dieser Aufgabe von Kreuzen oder von b die Rede ist." : "Prüfe, ob in dieser Aufgabe Kreuze oder b dazukommen.";
  const gleicheArt = z.auswahl([0, 1, 2, 3, 4].filter((j) => j !== k), 2).map((j): Falsch => (j < k ? { text: reihe[j], hinweis: hinweisFrueh, fehlercode: "reihenfolge-zu-frueh" } : { text: reihe[j], hinweis: hinweisSpaet, fehlercode: "reihenfolge-zu-spaet" }));
  // Früher stand hier bei der Lösung „b“ manchmal „hes“. Das verriet die Lösung (nur dann gezeigt, Hinweis nannte den Namen), darum
  // nicht mehr. Der Zufallszug bleibt, damit sich die übrigen Aufgaben nicht ändern.
  if (art === "b" && k === 0) z.next();
  const andere: Falsch = { text: gegen[k], hinweis: gegenstueck, fehlercode: "kreuz-b-verwechselt" };
  return [...gleicheArt, andere];
}

function reiheAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const art2 = stufe === 1 ? z.pick(["dazu", "weg", "platz"] as const) : stufe === 2 ? z.pick(["dazu", "weg", "tonart", "mehr"] as const) : z.pick(["mehr", "mehr", "platz"] as const);
  const art = z.pick(["kreuz", "b"] as const);
  const reihe = reiheVon(art);
  const vorz = (zahl: number) => (art === "b" ? -zahl : zahl);
  const nameZ = (zahl: number) => mitZahl("dur", vorz(zahl))!.name;
  let auftrag: string;
  let reiz: string;
  let richtigText: string;
  let falsche: Falsch[];
  let tipp3: string;
  let erklaerung: string;
  const ketteText = `${grossWort(artNomen(art) === "b" ? "die b" : "die Kreuze")}`;
  void ketteText;
  const wort = art === "b" ? "b" : "Kreuz";
  const komm = art === "b" ? "Die b kommen dazu." : "Die Kreuze kommen dazu.";
  const kommZeilen = `${komm}\n${reihe.join(", ")}`;
  if (art2 === "dazu" || art2 === "weg") {
    const maxK = stufe === 1 ? 3 : 4;
    const k = z.int(0, maxK);
    const von = art2 === "dazu" ? k : k + 1;
    const nach = art2 === "dazu" ? k + 1 : k;
    reiz = `Von ${nameZ(von)} zu ${nameZ(nach)}`;
    auftrag = art2 === "dazu" ? "Welches Vorzeichen kommt dazu?" : "Welches Vorzeichen fällt weg?";
    richtigText = reihe[k];
    falsche = einzelAblenker(z, art, k, art2);
    const st = nameZ(k);
    const ziel = nameZ(k + 1);
    tipp3 = `Das ${ORDINAL[k]} ${wort} steht auf dem Buchstaben ${(art === "b" ? B_REIHE : KREUZ_REIHE)[k]}. ${art === "b" ? (k === 0 ? "Mit einem b davor heißt der Ton b." : "Mit einem b davor heißt der Ton " + reihe[k] + ".") : "Ein Kreuz macht den Namen zu " + reihe[k] + "."}`;
    const stNamen = k === 0 ? `${st} hat keine Vorzeichen` : `${st} hat ${zahlWort(k)} ${kreuzWort(k, art)} (${liste(reihe.slice(0, k))})`;
    erklaerung =
      art2 === "dazu"
        ? `${kommZeilen}\n${stNamen}. ${ziel} hat ${zahlWort(k + 1)} ${kreuzWort(k + 1, art)}. Es kommt ${reihe[k]} dazu.`
        : `${kommZeilen}\n${ziel} hat ${zahlWort(k + 1)} ${kreuzWort(k + 1, art)} (${liste(reihe.slice(0, k + 1))}). ${st} hat ${k === 0 ? "keine Vorzeichen" : `nur ${zahlWort(k)} (${liste(reihe.slice(0, k))})`}. Es fällt ${reihe[k]} weg.`;
  } else if (art2 === "platz") {
    const k = stufe === 1 ? z.int(2, 3) : z.int(0, 4);
    reiz = "";
    auftrag = `Wie heißt das ${ORDINAL[k]} ${wort} in der Reihe der ${art === "b" ? "b" : "Kreuze"}?`;
    richtigText = reihe[k];
    falsche = einzelAblenker(z, art, k, "platz");
    tipp3 = `Das ${ORDINAL[k]} ${wort} steht auf dem Buchstaben ${(art === "b" ? B_REIHE : KREUZ_REIHE)[k]}. ${art === "b" ? (k === 0 ? "Mit einem b davor heißt der Ton b." : "Mit einem b davor heißt der Ton " + reihe[k] + ".") : "Ein Kreuz macht den Namen zu " + reihe[k] + "."}`;
    erklaerung = `${kommZeilen}\nDas ${ORDINAL[k]} ${wort} ist ${reihe[k]}.`;
  } else if (art2 === "tonart") {
    const n = z.int(1, 4);
    const start = mitZahl("dur", vorz(n))!;
    const ziel = mitZahl("dur", vorz(n + 1))!;
    reiz = `Zu den Vorzeichen von ${start.name} (${liste(reihe.slice(0, n))}) kommt ${reihe[n]} dazu.`;
    auftrag = `Welche Dur-Tonart hat dann diese ${zahlWort(n + 1)} Vorzeichen?`;
    richtigText = ziel.name;
    const gleichZahl = mitZahl("dur", vorz(n + 1) * -1);
    falsche = waehle(
      ziel.name,
      [
        { text: start.name, hinweis: `${start.name} hat nur ${zahlWort(n)} ${kreuzWort(n, art)}. Es kommt noch ein Vorzeichen dazu.`, fehlercode: "vorzeichen-zuwenig" },
        mitZahl("dur", vorz(n + 2)) ? { text: mitZahl("dur", vorz(n + 2))!.name, hinweis: `Diese Tonart hat ${zahlWort(n + 2)} ${kreuzWort(n + 2, art)}. Es kommt aber nur ein Vorzeichen dazu.`, fehlercode: "anzahl-falsch" } : undefined,
        gleichZahl ? { text: gleichZahl.name, hinweis: "Prüfe, ob in dieser Aufgabe Kreuze oder b dazukommen.", fehlercode: "kreuz-b-verwechselt" } : undefined,
      ],
      [{ text: (mitZahl("dur", vorz(n - 1)) ?? mitZahl("dur", 0)!).name, hinweis: "Gefragt ist genau ein Vorzeichen mehr. Zähle noch einmal.", fehlercode: "anzahl-falsch" }],
    );
    tipp3 = `${ziel.name} besteht aus diesen Tönen.\n${tonText(tonleiterDM(ziel, 4))}\nPrüfe, welche davon ein ${art === "b" ? "b" : "Kreuz"} haben.`;
    erklaerung = `${ziel.name} hat ${zahlWort(n + 1)} ${art === "b" ? "b" : "Kreuze"}, nämlich ${liste(reihe.slice(0, n + 1))}. Zu ${start.name} (${liste(reihe.slice(0, n))}) kommt ${reihe[n]} dazu.`;
  } else {
    // mehrere Übergänge
    const d = stufe === 2 ? 2 : z.pick([2, 3]);
    const a = z.int(0, 5 - d);
    const dazu = z.next() < 0.5;
    const vonZ = dazu ? a : a + d;
    const nachZ = dazu ? a + d : a;
    const neu = reihe.slice(a, a + d);
    reiz = `Von ${nameZ(vonZ)} zu ${nameZ(nachZ)}`;
    auftrag = dazu ? "Welche Vorzeichen kommen dazu?" : "Welche Vorzeichen fallen weg?";
    richtigText = liste(neu);
    // Gleich lange Listen, um eine Stelle verschoben: Sie teilen sich Töne mit der Lösung, so fällt keine Liste durch ihre Länge auf
    const verschoben = [-2, -1, 1, 2]
      .filter((v) => a + v >= 0 && a + v + d <= 5)
      .map((v): Falsch => ({
        text: liste(reihe.slice(a + v, a + v + d)),
        hinweis:
          v < 0
            ? dazu
              ? "In der Liste stehen Vorzeichen, die die Starttonart schon hat. Prüfe, welche Vorzeichen neu sind."
              : "In der Liste stehen Vorzeichen, die auch die Zieltonart noch hat. Prüfe, welche wegfallen."
            : dazu
              ? "In der Liste stehen Vorzeichen, die die Zieltonart noch nicht hat. Prüfe, welche Vorzeichen neu sind."
              : "In der Liste stehen Vorzeichen, die die Starttonart gar nicht hat. Prüfe, welche wegfallen.",
        fehlercode: v < 0 ? "reihenfolge-zu-frueh" : "reihenfolge-zu-spaet",
      }));
    const mehr = a + d < 5 ? reihe.slice(a, a + d + 1) : a > 0 ? reihe.slice(a - 1, a + d) : undefined;
    const zahlFalsch = ([
      mehr ? { text: liste(mehr), hinweis: "Die Zahl der Vorzeichen in dieser Liste stimmt nicht. Zähle, wie viele Vorzeichen zwischen den beiden Tonarten liegen.", fehlercode: "vorzeichen-zuviel" } : undefined,
      { text: liste(neu.slice(0, -1)), hinweis: "Die Zahl der Vorzeichen in dieser Liste stimmt nicht. Zähle, wie viele Vorzeichen zwischen den beiden Tonarten liegen.", fehlercode: "vorzeichen-zuwenig" },
    ] as (Falsch | undefined)[]).filter((x): x is Falsch => !!x);
    falsche = waehle(
      richtigText,
      [...z.auswahl(verschoben, 2), z.pick(zahlFalsch)],
      [
        ...zahlFalsch,
        ...verschoben,
        { text: liste(reiheVon(anderer(art)).slice(a, a + d)), hinweis: "Prüfe, ob in dieser Aufgabe Kreuze oder b dazukommen.", fehlercode: "kreuz-b-verwechselt" },
      ],
    );
    tipp3 = "Schreibe die Vorzeichen beider Tonarten untereinander und streiche die gemeinsamen.";
    erklaerung = `${nameZ(a + d)} hat ${zahlWort(a + d)} ${art === "b" ? "b" : "Kreuze"} (${liste(reihe.slice(0, a + d))}), ${nameZ(a)} hat ${a === 0 ? "keine Vorzeichen" : `${zahlWort(a)} (${liste(reihe.slice(0, a))})`}. ${dazu ? "Dazu kommen" : "Weg fallen"} ${liste(neu)}.`;
  }
  const { optionen, richtig } = mischeOptionen(z, { text: richtigText }, falsche);
  return {
    id: REIHE_ID,
    seed,
    format: "S",
    ...kopf(ORT_TONARTEN),
    titel: "Vorzeichen bis fünf",
    auftrag,
    ...(reiz ? { reiz: { art: "text" as const, text: reiz } } : {}),
    tipps: [
      "Die Vorzeichen kommen in jeder Tonart in derselben Reihenfolge dazu.",
      KETTEN_TIPP,
      tipp3,
    ],
    erklaerung,
    optionen,
    richtig,
  };
}

// ---- mu7-tonart-vorzeichen (auch Vorlage für mu7-moll-vorzeichen)

const TONART_VZ_ID = "mu7-tonart-vorzeichen";

/** Tonart nach dem Buchstaben des letzten Vorzeichens benannt (falscher Grundton) */
function grundtonFalsch(t: TonartDM, g: Geschlecht, namenGezeigt = false): Falsch | undefined {
  const namen = vzNamen(t);
  if (!namen.length) return undefined;
  const letzter = namen[namen.length - 1];
  if (t.art === "kreuz") {
    const text =
      g === "dur"
        ? tonartText(letzter[0], "dur")
        : tonartAusTon(vzTon(letzter), "moll");
    if (!text) return undefined;
    return {
      text,
      hinweis:
        g === "dur"
          ? "Das letzte Kreuz ist nicht selbst der Grundton. Geh vom letzten Kreuz einen Halbton aufwärts."
          : "Das letzte Kreuz ist nicht der Grundton der Moll-Tonart. Geh vom letzten Kreuz einen Halbton aufwärts zur Dur-Tonart und von dort drei Halbtöne abwärts.",
      fehlercode: "grundton-am-letzten-vorzeichen",
    };
  }
  const text = tonartAusTon(vzTon(letzter), g);
  if (!text) return undefined;
  return {
    text,
    hinweis:
      g === "dur"
        ? namen.length === 1
          ? "Ein einzelnes b ist nicht der Grundton. Überlege, zu welcher Dur-Tonart genau ein b gehört."
          : namenGezeigt
            ? // Stehen die Namen der b da, wäre „das vorletzte b“ schon die Lösung: dann nur der Denkfehler und die Frage nach der Regel
              "Das letzte b ist nicht der Grundton. Überlege, wie du bei b-Tonarten den Grundton findest."
            : "Bei b ist der Grundton nicht das letzte b. Schau auf das vorletzte b."
        : namen.length === 1
          ? "Das b ist nicht der Grundton der Moll-Tonart. Bestimme erst die Dur-Tonart mit einem b und geh dann drei Halbtöne abwärts."
          : "Das letzte b ist nicht der Grundton. Bestimme zuerst die Dur-Tonart (vorletztes b) und geh dann drei Halbtöne abwärts.",
    fehlercode: "grundton-falsch",
  };
}

const TONARTEN_VZ: Record<Geschlecht, Record<Level, readonly string[]>> = {
  dur: {
    1: ["G-Dur", "D-Dur", "A-Dur", "E-Dur", "E-Dur", "F-Dur", "B-Dur", "Es-Dur", "As-Dur", "As-Dur"],
    2: ["G-Dur", "D-Dur", "A-Dur", "E-Dur", "F-Dur", "B-Dur", "Es-Dur", "As-Dur"],
    3: ["G-Dur", "D-Dur", "A-Dur", "E-Dur", "H-Dur", "F-Dur", "B-Dur", "Es-Dur", "As-Dur", "Des-Dur"],
  },
  moll: {
    1: ["e-Moll", "h-Moll", "fis-Moll", "cis-Moll", "cis-Moll", "d-Moll", "g-Moll", "c-Moll", "f-Moll", "f-Moll"],
    2: ["e-Moll", "h-Moll", "fis-Moll", "cis-Moll", "gis-Moll", "d-Moll", "g-Moll", "c-Moll", "f-Moll", "b-Moll"],
    3: ["e-Moll", "h-Moll", "fis-Moll", "cis-Moll", "gis-Moll", "d-Moll", "g-Moll", "c-Moll", "f-Moll", "b-Moll"],
  },
};

/** Fragen nach Vorzeichen einer Tonart und nach der Tonart zu Vorzeichen (Dur und Moll, Stufen 1 und 2, Dur Stufe 3) */
function vorzeichenFrage(z: Zufall, stufe: Level, g: Geschlecht, id: string, ort: string, titel: string, nurListe: boolean): AufgabeS {
  const t = tonartDM(z.pick(TONARTEN_VZ[g][stufe]));
  const zahl = zahlVon(t);
  const art = artVon(zahl);
  const n = t.anzahl;
  const namen = vzNamen(t);
  const rueck = z.next() < 0.5;
  const dur = g === "dur" ? t : paralleltonart(t);
  const durNamen = vzNamen(dur);
  const gesName = artWort(g);
  let auftrag: string;
  let reiz: string;
  let richtigText: string;
  let falsche: Falsch[];
  // Anzahl bei Stufe 1, Listen bei Stufe 2, bei Stufe 3 (Dur) Namensliste ohne Zahlwort
  const modus: "anzahl" | "liste" | "namen" = stufe === 1 ? "anzahl" : stufe === 2 || g === "moll" ? "liste" : "namen";
  const nachbar = (d: number) => mitZahl(g, zahl + d);
  const denkweg =
    g === "dur"
      ? "Baue die Tonleiter mit dem Bauplan und markiere jeden Ton, der ein Vorzeichen braucht. Zähle dann die markierten Töne."
      : "Bestimme zuerst die Dur-Tonart mit denselben Vorzeichen. Zähle dann ihre Vorzeichen in der Reihenfolge ab.";
  const tonartAblenker = (): Falsch[] => {
    const q: (Falsch | undefined)[] = [];
    q.push(grundtonFalsch(t, g, modus !== "anzahl"));
    const gl = mitZahl(g, -zahl);
    if (gl && zahl !== 0) q.push({ text: gl.name, hinweis: "Prüfe, ob diese Tonart Kreuze oder b hat.", fehlercode: "kreuz-b-verwechselt" });
    for (const d of [1, -1]) {
      const x = nachbar(d);
      if (x) q.push({ text: x.name, hinweis: "Zähle die Vorzeichen noch einmal.", fehlercode: "anzahl-falsch" });
    }
    const ers: Falsch[] = [2, -2, 3].map(nachbar).filter((x): x is TonartDM => !!x).map((x) => ({ text: x.name, hinweis: "Zähle die Vorzeichen noch einmal.", fehlercode: "anzahl-falsch" }));
    // Moll: Die Dur-Option ist die Paralleltonart einer zufälligen Moll-Option, nicht immer die der Lösung (sonst erratbar)
    return g === "moll" ? mitDurOption(z, t.name, waehle(t.name, q, ers, 2)) : waehle(t.name, q, ers);
  };
  if (!rueck) {
    reiz = t.name;
    if (modus === "anzahl") {
      auftrag = "Wie viele Vorzeichen hat diese Tonart?";
      richtigText = zahlText(zahl);
      falsche = zahlOptionen(z, art, n, "anzahl", denkweg);
    } else {
      auftrag = "Welche Vorzeichen hat diese Tonart?";
      richtigText = n === 0 ? "keine Vorzeichen" : liste(namen);
      falsche = zahlOptionen(z, art, n, "liste", denkweg);
    }
  } else {
    if (modus === "anzahl") {
      reiz = grossWort(zahlText(zahl));
      auftrag = `Welche ${gesName}-Tonart hat diese Vorzeichen?`;
    } else if (modus === "liste") {
      // Dur, Stufe 2: nur die Namen der Vorzeichen, die Zahl muss das Kind selbst zählen
      reiz = g === "dur" ? namen.join(", ") : grossWort(vzBeschreibung(t, true));
      auftrag = `Welche ${gesName}-Tonart hat diese Vorzeichen?`;
    } else {
      reiz = namen.join(", ");
      auftrag = `Welche ${gesName}-Tonart hat diese Vorzeichen?`;
    }
    richtigText = t.name;
    falsche = tonartAblenker();
  }
  const letztes = namen[n - 1];
  const dopplung = n === 1 && art === "b";
  const tipp3 = !rueck
    ? g === "dur"
      ? `${t.name} besteht aus diesen Tönen.\n${tonText(tonleiterDM(t, 4))}\n${n === 0 ? "Kein Ton braucht ein Vorzeichen." : `Die Töne mit ${art === "b" ? "b" : "Kreuz"} sind ${liste(namen)}. Das ${n === 1 ? "ist" : "sind"} ${zahlText(zahl)}.`}`
      : `${t.name} gehört zu ${dur.name}. ${dur.name} besteht aus diesen Tönen.\n${tonText(tonleiterDM(dur, 4))}\n${n === 0 ? "Kein Ton braucht ein Vorzeichen." : `Die Töne mit ${art === "b" ? "b" : "Kreuz"} sind ${liste(namen)}.`}`
    : g === "dur"
      ? art === "kreuz"
        ? `${grossWort(zahlText(zahl))} ${n === 1 ? "ist" : "sind"} ${liste(namen)}. Das letzte Kreuz ist ${letztes}, der Grundton liegt einen Halbton darüber.`
        : dopplung
          ? "Ein einzelnes b gehört zu F-Dur."
          : `${grossWort(zahlText(zahl))} sind ${liste(namen)}. Das vorletzte b ist ${namen[n - 2]}, das ist der Grundton.`
      : `${grossWort(zahlText(zahl))} ${n === 1 ? "gehört" : "gehören"} zu ${dur.name}. ${art === "kreuz" ? `Drei Halbtöne unter ${nm(dur.grundton)} liegt ${nm(t.grundton)}.` : `Die Moll-Paralleltonart beginnt drei Halbtöne tiefer.`}`;
  const tipp2 = !rueck
    ? g === "dur"
      ? "Baue die Tonleiter mit dem Bauplan.\nGanzton, Ganzton, Halbton, Ganzton, Ganzton, Ganzton, Halbton\nZähle, welche Töne dabei ein Vorzeichen brauchen."
      : "Bestimme erst die Dur-Tonart mit denselben Vorzeichen. Dann lies dort die Vorzeichen ab."
    : g === "dur"
      ? "Bei Kreuzen liegt der Grundton einen Halbton über dem letzten Kreuz. Bei b ist der Grundton das vorletzte b (ein einzelnes b gehört zu F-Dur)."
      : "Bestimme erst die Dur-Tonart mit diesen Vorzeichen. Die Moll-Tonart beginnt drei Halbtöne tiefer. Bei Kreuzen liegt der Dur-Grundton einen Halbton über dem letzten Kreuz. Bei b ist er das vorletzte b (ein einzelnes b gehört zu F-Dur, die Moll-Tonart ist dann d-Moll).";
  const erklaerung =
    g === "dur"
      ? n === 0
        ? `${t.name} hat keine Vorzeichen.`
        : `${t.name} hat ${zahlText(zahl)}${dopplung ? "" : `, nämlich ${liste(namen)}`}. ${
            art === "kreuz" ? `Der Grundton ${nm(t.grundton)} liegt einen Halbton über dem letzten Kreuz ${letztes}.` : dopplung ? "Der Grundton f gehört zu einem b." : `Der Grundton ${nm(t.grundton)} ist das vorletzte b.`
          }`
      : `${t.name} hat ${zahlText(zahl)}${dopplung ? "" : `, nämlich ${liste(namen)}`}. Es ist die Paralleltonart von ${dur.name}. Der Grundton ${nm(t.grundton)} liegt drei Halbtöne unter dem Grundton ${nm(dur.grundton)}.`;
  void durNamen;
  void nurListe;
  const { optionen, richtig } = mischeOptionen(z, { text: richtigText }, falsche);
  return {
    id,
    seed: 0,
    format: "S",
    ...kopf(ort),
    titel,
    auftrag,
    reiz: { art: "text", text: reiz },
    tipps: ["Überlege zuerst: Hat die Tonart Kreuze oder b?", tipp2, tipp3],
    erklaerung,
    optionen,
    richtig,
  };
}

function tonartVorzeichenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  return { ...vorzeichenFrage(z, stufe, "dur", TONART_VZ_ID, ORT_TONARTEN, "Dur-Tonarten und ihre Vorzeichen", false), seed };
}

// ---- mu7-tonleiter-erkennen

const ERKENNEN_ID = "mu7-tonleiter-erkennen";
/** Vorzeichenzahl der gleichnamigen Tonart (Kreuze positiv, b negativ): Dur hat drei Kreuze mehr als Moll auf demselben Grundton */
const gleichnamigZahl = (t: TonartDM) => (t.geschlecht === "dur" ? zahlVon(t) - 3 : zahlVon(t) + 3);
/**
 * Regel 3: Jede Aufgabe zeigt die gleichnamige Tonart der Lösung (D-Dur zu d-Moll), sonst wäre die Lösung die einzige Option mit dem
 * ersten Ton als Grundton. Darum nur Tonarten, deren gleichnamige Tonart es gibt (höchstens sieben Vorzeichen, nicht Des-Dur, gis-Moll).
 */
// Regel 3: Schon Stufe 1 mischt Dur und Moll. Mit nur Dur-Lösungen träfe „die Dur-Option auf dem ersten Ton“ immer.
const ERKENNEN_TONARTEN: Record<Level, TonartDM[]> = {
  1: [...kette("dur", 3), ...kette("moll", 3)],
  2: [...kette("dur", 4), ...kette("moll", 4)],
  3: [...kette("dur", 5), ...kette("moll", 5)].filter((t) => t.anzahl >= 2 && Math.abs(gleichnamigZahl(t)) <= 7),
};

/** Paralleltonart als Name, auch über fünf Vorzeichen hinaus (es-Moll → Ges-Dur); undefined bei ungebräuchlichem Namen (Ces-Dur) */
function parallelName(grund: Ton, g: Geschlecht): string | undefined {
  return g === "dur" ? tonartAusTonFrei(nachStufen(grund, -2, -3), "moll") : tonartAusTonFrei(nachStufen(grund, 2, 3), "dur");
}

/**
 * Kette statt Rechteck: Lösung, gleichnamige Tonart, deren Paralleltonart und wieder deren gleichnamige Tonart (C-Dur, c-Moll, Es-Dur,
 * es-Moll). Die Lösung steht hier am Ende, im Rechteck in der Mitte. undefined, wenn die vierte Tonart mehr als sieben Vorzeichen hätte.
 */
function ketteVierte(t: TonartDM): string | undefined {
  const g = t.geschlecht;
  const andere: Geschlecht = g === "dur" ? "moll" : "dur";
  const vierteZahl = g === "dur" ? zahlVon(t) - 6 : zahlVon(t) + 6;
  if (Math.abs(vierteZahl) > 7) return undefined;
  const wurzel = andere === "moll" ? nachStufen(GRUND(t), 2, 3) : nachStufen(GRUND(t), -2, -3);
  return wurzel ? tonartAusTonFrei(wurzel, andere) : undefined;
}
/**
 * Regel 3: Wie oft eine Stufe die Kette zeigt. Im Rechteck hat die Lösung als eine von zwei Optionen einen Partner mit gleichem Grundton
 * und eine Paralleltonart, in der Kette als eine von zwei ein Partnerpaar (vier Optionen in zwei Grundton-Paaren). Bei etwa der Hälfte
 * Ketten trifft keine Strategie über die Form der Optionen (Mitte, Rand, „Paar mit gleichem Grundton“) mehr als 40 Prozent.
 */
const KETTE_ANTEIL: Record<Level, number> = (() => {
  const r = {} as Record<Level, number>;
  for (const st of [1, 2, 3] as Level[]) {
    const pool = ERKENNEN_TONARTEN[st];
    const f = pool.filter((t) => ketteVierte(t)).length / pool.length;
    r[st] = f ? Math.min(1, 0.5 / f) : 0;
  }
  return r;
})();

function erkennenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = z.pick(ERKENNEN_TONARTEN[stufe]);
  const schluessel: Schluessel = z.pick(["violin", "bass"] as const);
  const { toene } = lageToene(z, t, schluessel);
  const zahl = zahlVon(t);
  const g = t.geschlecht;
  const andere: Geschlecht = g === "dur" ? "moll" : "dur";
  const par = paralleltonart(t);
  // Gleichnamige Tonart (gleicher Grundton, anderes Geschlecht), auch mit sechs oder sieben Vorzeichen (es-Moll, Fis-Dur)
  const glName = tonartAusTonFrei(GRUND(t), andere)!;
  const parGlName = parallelName(GRUND(t), andere);
  const hbSwap = t.grundton.stamm === "h" && t.grundton.vz !== 1 ? tonartText(t.grundton.vz === -1 ? "h" : "b", g) : undefined;
  const ohneVz = t.grundton.vz !== 0 && !(t.grundton.stamm === "h" && t.grundton.vz === -1) ? tonartText(nm({ stamm: t.grundton.stamm, vz: 0 }), g) : undefined;
  const nah = [1, -1].map((d) => mitZahl(g, zahl + d));
  // Regel 3: Die Hinweise sagen nicht, welche Hälfte stimmt (Grundton oder Vorzeichen), sondern nennen den Prüfschritt.
  const hGl = "Prüfe die Vorzeichen in der Tonleiter. Gehören genau diese Vorzeichen zu dieser Tonart?";
  const hPar = "Prüfe, mit welchem Ton die Tonleiter beginnt. Der erste Ton gibt der Tonart den Namen.";
  // Regel 3: Lösung, gleichnamige Tonart und beide Paralleltonarten bilden ein Rechteck. Lösung und gleichnamige Tonart stehen darin
  // gleich da (je ein Partner mit gleichem Grundton, je eine Paralleltonart), ebenso die beiden Paralleltonarten. Der erste Ton lässt
  // zwei Optionen übrig, erst Vorzeichen und 3. Stufe entscheiden. Fehlt die Paralleltonart der gleichnamigen Tonart (Ces-Dur), füllt
  // ein Ablenker mit Grundton auf demselben Buchstaben oder eine Nachbartonart auf.
  // In etwa der Hälfte der Aufgaben steht statt der Paralleltonart der Lösung die Kette (siehe ketteVierte), dann steht die Lösung am Rand.
  const keinem = "Prüfe den ersten Ton und die Vorzeichen der Tonleiter. Diese Tonart passt zu keinem von beiden.";
  const vierte = ketteVierte(t);
  const alsKette = !!vierte && !!parGlName && z.next() < KETTE_ANTEIL[stufe];
  const q: (Falsch | undefined)[] = [
    alsKette ? { text: vierte!, hinweis: keinem, fehlercode: "anzahl-falsch" } : { text: par.name, hinweis: hPar, fehlercode: "paralleltonart-verwechselt" },
    { text: glName, hinweis: hGl, fehlercode: "gleichnamig-statt-parallel" },
    parGlName && parGlName !== t.name ? { text: parGlName, hinweis: keinem, fehlercode: "anzahl-falsch" } : undefined,
  ];
  const rest: Falsch[] = [];
  for (const x of nah) if (x) rest.push({ text: x.name, hinweis: "Zähle die Vorzeichen in der Tonleiter noch einmal.", fehlercode: "anzahl-falsch" });
  if (ohneVz) rest.push({ text: ohneVz, hinweis: "Achte auf das Vorzeichen am ersten Ton. Es gehört zum Namen des Grundtons.", fehlercode: "vorzeichen-uebersehen" });
  if (hbSwap) rest.push({ text: hbSwap, hinweis: "h ohne Vorzeichen heißt h, mit b davor heißt der Ton b. Prüfe den ersten Ton.", fehlercode: "namen-b-verwechselt" });
  q.push(...z.mischen(rest));
  const ers: Falsch[] = [2, -2, 3, -3]
    .map((d) => mitZahl(g, zahl + d))
    .filter((x): x is TonartDM => !!x)
    .map((x) => ({ text: x.name, hinweis: "Zähle die Vorzeichen in der Tonleiter noch einmal.", fehlercode: "anzahl-falsch" }));
  const falsche = waehle(t.name, q, ers);
  const { optionen, richtig } = mischeOptionen(z, { text: t.name }, falsche);
  const namen = vzNamen(t);
  const n1b = t.art === "b" && t.anzahl === 1;
  const erklaerung =
    zahl === 0
      ? `Die Tonleiter beginnt auf ${nm(t.grundton)} und hat keine Vorzeichen. Das ist ${t.name}. ${par.name} hat dieselben Vorzeichen, beginnt aber auf ${nm(par.grundton)}.`
      : `Die Tonleiter beginnt auf ${nm(t.grundton)} und hat ${zahlText(zahl)}${n1b ? "" : `, nämlich ${liste(namen)}`}. Das ist ${t.name}. Die Paralleltonart ${par.name} hat dieselben Vorzeichen, beginnt aber auf ${nm(par.grundton)}.`;
  return {
    id: ERKENNEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_TONARTEN),
    titel: "Welche Tonart ist das?",
    auftrag: "Welche Tonart ist das?",
    tipps: [
      "Der erste Ton der Tonleiter ist der Grundton. Er gibt der Tonart den Namen.",
      "Zähle die Vorzeichen in der Tonleiter. Ein Vorzeichen, das am ersten und am letzten Ton steht, zählt nur einmal. Dann kommen zwei Tonarten infrage, eine Dur- und eine Moll-Tonart. Der Grundton entscheidet.",
      `Die Tonleiter beginnt auf ${nm(t.grundton)} und hat ${zahl === 0 ? "keine Vorzeichen" : zahlText(zahl)}. Prüfe, welche Tonart mit ${nm(t.grundton)} beginnt und ${zahl === 0 ? "keine Vorzeichen" : zahlText(zahl)} hat.`,
    ],
    erklaerung,
    reiz: { art: "noten", schluessel, toene },
    optionen,
    richtig,
  };
}

/**
 * Ablenker für die Frage nach dem Paar aus Dur- und Moll-Tonart. Die vier Paare bilden ein Rechteck: Jede Dur- und jede Moll-Tonart steht in
 * genau zwei Optionen, so verrät keine einzelne Tonart die Lösung. `pt` setzt Dur und Moll in die gewählte Reihenfolge.
 */
function paarAblenker(z: Zufall, dur: TonartDM, moll: TonartDM, pt: (d: string, m: string) => string, ohneVz = false): Falsch[] {
  const zahl = zahlVon(dur);
  const gl = ALLE_TONARTEN_BIS_5.find((x) => x.geschlecht === "moll" && x.grundton.stamm === dur.grundton.stamm && x.grundton.vz === dur.grundton.vz)?.name;
  const dritte = tonartAusTon(nachStufen(GRUND(dur), 2, 4), "moll");
  const mollFalsch = z.pick([gl, dritte].filter((x): x is string => !!x && x !== moll.name));
  const nachbarn = [mitZahl("dur", zahl + 1), mitZahl("dur", zahl - 1)].filter((x): x is TonartDM => !!x);
  // falsche Dur-Tonart zur richtigen Moll-Tonart: gleicher Grundbuchstabe, sonst eine Nachbartonart
  const durFalsch = tonartAusTon(GRUND(moll), "dur") ?? nachbarn[0]?.name;
  const paar = (d: string | undefined, m: string | undefined, hinweis: string, code: string): Falsch | undefined => (d && m ? { text: pt(d, m), hinweis, fehlercode: code } : undefined);
  // Paar-Frage: Der Hinweis zur Anzahl folgt aus den echten Vorzeichen beider Tonarten (G-Dur und d-Moll haben beide eins, nur andere)
  const anzahlHinweis = (d: string, m: string): string => {
    const a = tonartDM(d);
    const b = tonartDM(m);
    if (a.anzahl !== b.anzahl || a.anzahl === 0) return "Die beiden Tonarten haben nicht gleich viele Vorzeichen. Zähle beide ab.";
    return a.anzahl === 1
      ? "Beide Tonarten haben ein Vorzeichen, aber bei der einen ist es ein Kreuz und bei der anderen ein b."
      : `Beide Tonarten haben ${zahlWort(a.anzahl)} Vorzeichen, aber die eine hat Kreuze und die andere b.`;
  };
  const paarZahl = (d: string | undefined, m: string | undefined, hinweis: string, code: string): Falsch | undefined =>
    paar(d, m, ohneVz && d && m ? anzahlHinweis(d, m) : hinweis, code);
  const gegen = mitZahl("dur", -zahl);
  // Ohne gezeigte Vorzeichen (Paar-Frage) reden die Hinweise nicht von „diesen Vorzeichen“ und loben keine Hälfte
  const H = ohneVz
    ? {
        gl: "Gleicher Grundton heißt nicht gleiche Vorzeichen. Zähle die Vorzeichen beider Tonarten.",
        dritte: "Prüfe, ob die Moll-Tonart auf der 6. Stufe der Dur-Tonart beginnt.",
        // Ohne gleichnamige Dur-Tonart (gis-Moll) ist durFalsch eine Nachbartonart mit anderem Grundton: dann der Anzahl-Hinweis
        durFalsch:
          tonartAusTon(GRUND(moll), "dur") || !durFalsch
            ? "Gleicher Grundton heißt nicht gleiche Vorzeichen. Zähle die Vorzeichen beider Tonarten."
            : anzahlHinweis(durFalsch, moll.name),
        beide: "Die beiden Tonarten haben nicht gleich viele Vorzeichen. Zähle beide ab.",
        nachbar: "Die beiden Tonarten haben nicht gleich viele Vorzeichen. Zähle beide ab.",
        gegen: "Die beiden Tonarten haben nicht gleich viele Vorzeichen. Zähle beide ab.",
        zufall: "Die beiden Tonarten haben nicht gleich viele Vorzeichen. Zähle beide ab.",
      }
    : {
        // Die Hinweise im Rechteck sagen nie, welche Hälfte stimmt: Sonst bliebe nach einem Fehlklick nur eine Option übrig
        gl: "Gleicher Grundton heißt nicht gleiche Vorzeichen. Prüfe beide Tonarten einzeln: Hat jede genau diese Vorzeichen?",
        dritte: "Prüfe beide Tonarten einzeln: Hat jede genau diese Vorzeichen? Die parallele Moll-Tonart beginnt drei Halbtöne unter der Dur-Tonart.",
        durFalsch: tonartAusTon(GRUND(moll), "dur")
          ? "Gleicher Grundton heißt nicht gleiche Vorzeichen. Prüfe beide Tonarten einzeln: Hat jede genau diese Vorzeichen?"
          : "Prüfe beide Tonarten einzeln: Hat jede genau diese Vorzeichen? Die parallele Moll-Tonart beginnt drei Halbtöne unter der Dur-Tonart.",
        beide: "Prüfe beide Tonarten einzeln: Hat jede genau diese Vorzeichen? Zähle die Vorzeichen noch einmal.",
        nachbar: "Diese Tonarten haben nicht gleich viele Vorzeichen. Zähle noch einmal.",
        gegen: "Zähle die Vorzeichen. Sind es Kreuze oder b?",
        zufall: "Diese Tonarten haben nicht dieselben Vorzeichen wie die gesuchten. Zähle noch einmal.",
      };
  const rechteck = [
    dur.name === "B-Dur" && mollFalsch === "b-Moll"
      ? paar(dur.name, mollFalsch, "Gleicher Grundton heißt nicht gleiche Vorzeichen. B-Dur und b-Moll sind verschiedene Tonarten.", "namen-b-verwechselt")
      : paar(dur.name, mollFalsch, mollFalsch === gl ? H.gl : H.dritte, mollFalsch === gl ? "gleichnamig-statt-parallel" : "dritte-stufe-statt-sechste"),
    paar(durFalsch, moll.name, H.durFalsch, "gleichnamig-statt-parallel"),
    paarZahl(durFalsch, mollFalsch, H.beide, "anzahl-falsch"),
  ];
  // Bei der Paar-Frage dürfen Ersatz-Optionen keine echten Paralleltonart-Paare sein (sonst zwei richtige)
  const duren = z.mischen(ALLE_TONARTEN_BIS_5.filter((x) => x.geschlecht === "dur" && x.name !== dur.name));
  const ersatz = ohneVz
    ? duren.slice(0, 4).map((x, i) => {
        const y = duren[(i + 1) % duren.length];
        return paarZahl(x.name, paralleltonart(y).name, H.zufall, "anzahl-falsch");
      })
    : [
        ...nachbarn.map((x) => paar(x.name, paralleltonart(x).name, H.nachbar, "anzahl-falsch")),
        gegen ? paar(gegen.name, paralleltonart(gegen).name, H.gegen, "kreuz-b-verwechselt") : undefined,
        ...duren.slice(0, 3).map((x) => paar(x.name, paralleltonart(x).name, H.zufall, "anzahl-falsch")),
      ];
  return waehle(pt(dur.name, moll.name), rechteck, ersatz);
}

// ---- mu7-vorzeichnung-lesen

const VORZEICHNUNG_ID = "mu7-vorzeichnung-lesen";
const VORZEICHNUNG_MAX: Record<Level, number> = { 1: 3, 2: 4, 3: 5 };

function vorzeichnungAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const max = VORZEICHNUNG_MAX[stufe];
  const moeglich = kette("dur", max).filter((t) => t.anzahl > 0 && (stufe < 3 || t.anzahl >= 3));
  const dur = z.pick(moeglich);
  const mollT = paralleltonart(dur);
  const zahl = zahlVon(dur);
  const art = artVon(zahl);
  const n = dur.anzahl;
  const namen = vzNamen(dur);
  const schluessel: Schluessel = z.pick(["violin", "bass"] as const);
  const paar = stufe >= 2;
  const nachAnzahl = stufe === 1 && z.next() < 0.5;
  const reiz: Anzeige = { art: "noten", schluessel, toene: [], vorzeichnung: { art, anzahl: n } };
  const letzter = namen[n - 1];
  let richtigText: string;
  let falsche: Falsch[];
  let auftrag: string;
  if (nachAnzahl) {
    auftrag = "Wie viele Vorzeichen sind das?";
    richtigText = zahlText(zahl);
    falsche = zahlOptionen(z, art, n, "anzahl", "Zähle die Zeichen hinter dem Schlüssel noch einmal. Zeige dabei mit dem Finger auf jedes einzelne Zeichen.");
  } else if (!paar) {
    auftrag = "Welche Dur-Tonart gehört zu diesen Vorzeichen?";
    richtigText = dur.name;
    const g = grundtonFalsch(dur, "dur");
    const gegen = mitZahl("dur", -zahl);
    const q: (Falsch | undefined)[] = [
      g,
      gegen ? { text: gegen.name, hinweis: "Zähle die Vorzeichen. Sind es Kreuze oder b?", fehlercode: "kreuz-b-verwechselt" } : undefined,
      ...[1, -1].map((d) => (mitZahl("dur", zahl + d) ? { text: mitZahl("dur", zahl + d)!.name, hinweis: "Zähle die Vorzeichen noch einmal.", fehlercode: "anzahl-falsch" } : undefined)),
    ];
    falsche = waehle(richtigText, q, [2, -2].map((d) => (mitZahl("dur", zahl + d) ? { text: mitZahl("dur", zahl + d)!.name, hinweis: "Zähle die Vorzeichen noch einmal.", fehlercode: "anzahl-falsch" } : undefined)));
  } else {
    auftrag = "Welche beiden Tonarten gehören zu diesen Vorzeichen?";
    richtigText = `${dur.name} und ${mollT.name}`;
    const mollZuerst = z.next() < 0.5;
    const pt = (d: string, m: string) => (mollZuerst ? `${m} und ${d}` : `${d} und ${m}`);
    richtigText = pt(dur.name, mollT.name);
    // Regel 3: Alle Optionen sind echte Paare aus Dur- und paralleler Moll-Tonart, nur mit anderen Vorzeichen. Wer bloß das Paar
    // erkennt, rät also. Unterscheiden lassen sie sich nur über das Ablesen der Vorzeichnung.
    const paarVon = (d: TonartDM | undefined, hinweis: string, fehlercode: string): Falsch | undefined => (d ? { text: pt(d.name, paralleltonart(d).name), hinweis, fehlercode } : undefined);
    const gt = grundtonFalsch(dur, "dur");
    const gtDur = gt ? ALLE_TONARTEN_BIS_5.find((x) => x.geschlecht === "dur" && x.name === gt.text) : undefined;
    const zaehl = "Zähle die Zeichen hinter dem Schlüssel noch einmal. Zeige dabei mit dem Finger auf jedes einzelne Zeichen.";
    falsche = waehle(
      richtigText,
      z.mischen([
        gt ? paarVon(gtDur, gt.hinweis ?? "", gt.fehlercode ?? "grundton-falsch") : undefined,
        paarVon(mitZahl("dur", -zahl), "Zähle die Vorzeichen. Sind es Kreuze oder b?", "kreuz-b-verwechselt"),
        paarVon(mitZahl("dur", zahl + z.pick([1, -1])), zaehl, "anzahl-falsch"),
      ]),
      z.mischen([1, -1, 2, -2].map((d) => paarVon(mitZahl("dur", zahl + d), zaehl, "anzahl-falsch"))),
    );
  }
  const { optionen, richtig } = mischeOptionen(z, { text: richtigText }, falsche);
  const tipp3 =
    art === "kreuz"
      ? `${grossWort(zahlText(zahl))} ${n === 1 ? "ist" : "sind"} ${liste(namen)}. Das letzte Kreuz ist ${letzter}, der Grundton liegt einen Halbton darüber, also ${nm(dur.grundton)}. Das ist ${dur.name}.${paar ? ` Moll beginnt drei Halbtöne tiefer, also ${mollT.name}.` : ""}`
      : n === 1
        ? `Ein b gehört zu F-Dur.${paar ? " Moll beginnt drei Halbtöne tiefer, also d-Moll." : ""}`
        : `${grossWort(zahlText(zahl))} sind ${liste(namen)}. Das vorletzte b ist ${namen[n - 2]}, das ist der Grundton, also ${dur.name}.${paar ? ` Moll beginnt drei Halbtöne tiefer, also ${mollT.name}.` : ""}`;
  const erkl =
    (art === "kreuz"
      ? `Der Grundton liegt einen Halbton über dem letzten Kreuz ${letzter}. Das ist ${dur.name}.`
      : n === 1
        ? "Ein einzelnes b gehört zu F-Dur."
        : `Das vorletzte b ist ${namen[n - 2]}. Das ist der Grundton, also ${dur.name}.`) + (paar ? ` Die Paralleltonart ist ${mollT.name}.` : "");
  const vorzeichenSatz = n === 1 ? `Es gibt nur ein Vorzeichen: ${namen[0]}.` : `Die Vorzeichen sind\n${namen.join(", ")}`;
  return {
    id: VORZEICHNUNG_ID,
    seed,
    format: "S",
    ...kopf(ORT_TONARTEN),
    titel: "Die Vorzeichen am Zeilenanfang",
    auftrag,
    // Die Zählfrage braucht weder Grundton noch Tonart: eigene Tipps, die die Zahl nicht nennen
    tipps: nachAnzahl
      ? ["Zähle die Zeichen hinter dem Schlüssel.", "Prüfe, ob es Kreuze oder b sind. Beide zusammen gibt es in einer Vorzeichnung nie.", `Hier stehen ${art === "kreuz" ? "Kreuze" : "b"}. Zähle sie von links nach rechts.`]
      : [
          "Zähle die Vorzeichen. Sind es Kreuze oder b?",
          "Bei Kreuzen liegt der Grundton der Dur-Tonart einen Halbton über dem letzten Kreuz. Bei b ist er das vorletzte b (ein einzelnes b gehört zu F-Dur). Moll beginnt drei Halbtöne tiefer.",
          tipp3,
        ],
    erklaerung: nachAnzahl ? `Hinter dem Schlüssel stehen ${zahlText(zahl)}. ${vorzeichenSatz}` : `${vorzeichenSatz}\n${erkl}`,
    reiz,
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- 2.2 Der Quintenzirkel

const QUINTE_ID = "mu7-quinte-taste";

const QUINTE_START = {
  1: [
    { grund: { stamm: "c", vz: 0 }, name: "c" },
    { grund: { stamm: "d", vz: 0 }, name: "d" },
    { grund: { stamm: "e", vz: 0 }, name: "e" },
    { grund: { stamm: "f", vz: 0 }, name: "f" },
    { grund: { stamm: "g", vz: 0 }, name: "g" },
    { grund: { stamm: "a", vz: 0 }, name: "a" },
  ],
} as const;

interface QuinteFall {
  start: Ton;
  auf: boolean;
  text: string;
  art: "ton" | "tonart";
  tonart?: TonartDM;
}

function quinteFall(z: Zufall, stufe: Level): QuinteFall {
  if (stufe === 1) {
    const s = z.pick(QUINTE_START[1]);
    const oktave = z.pick([3, 4]);
    return { start: { stamm: s.grund.stamm, vz: 0, oktave }, auf: true, text: s.name, art: "ton" };
  }
  const tonart = (name: string) => tonartDM(name);
  if (stufe === 2) {
    const name = z.pick(["C-Dur", "G-Dur", "D-Dur", "A-Dur", "F-Dur", "E-Dur", "a-Moll", "e-Moll", "d-Moll", "h-Moll"]);
    const t = tonart(name);
    return { start: { ...GRUND(t), oktave: z.pick([3, 4]) }, auf: true, text: t.name, art: "tonart", tonart: t };
  }
  const aufwaerts = z.next() < 0.5;
  if (aufwaerts) {
    if (z.next() < 0.2) return { start: { stamm: "h", vz: 0, oktave: z.pick([3, 4]) }, auf: true, text: "h", art: "ton" };
    const t = tonart(z.pick(["Des-Dur", "As-Dur", "Es-Dur", "B-Dur", "fis-Moll", "cis-Moll", "b-Moll"]));
    return { start: { ...GRUND(t), oktave: z.pick([3, 4]) }, auf: true, text: t.name, art: "tonart", tonart: t };
  }
  const t = tonart(z.pick(["As-Dur", "Es-Dur", "B-Dur", "F-Dur", "C-Dur", "D-Dur", "fis-Moll", "cis-Moll"]));
  return { start: { ...GRUND(t), oktave: z.pick([4, 5]) }, auf: false, text: t.name, art: "tonart", tonart: t };
}

function quinteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const f = quinteFall(z, stufe);
  const ziel0 = quinteTon(f.start, f.auf)!;
  const startM = midi(f.start);
  const ziel = midi(ziel0);
  // Bereich suchen: Zielklasse genau einmal, Ränder weiß
  let bereich: TastenBereich | undefined;
  const versaetze = z.mischen([0, 1, 2, 3]);
  for (const v of versaetze) {
    const b = f.auf ? kBereich(startM, ziel, 12, v) : kBereichAbwaerts(startM, v);
    if (b && pruefeKBereich(b, ziel, true).length === 0) {
      bereich = b;
      break;
    }
  }
  const b = bereich ?? (f.auf ? kBereich(startM, ziel, 12, 0)! : kBereichAbwaerts(startM, 0));
  const reizNoten = stufe === 1 || z.next() < 0.5;
  const schluessel: Schluessel = startM >= 57 ? "violin" : "bass";
  const reiz: Anzeige = reizNoten ? { art: "noten", schluessel, toene: [f.start] } : { art: "text", text: f.text };
  const richtungW = f.auf ? "über" : "unter";
  const fragtTonart = f.art === "tonart";
  const auftrag = fragtTonart
    ? `Tippe den Grundton der Tonart, die eine Quinte ${richtungW} ${f.text} liegt.`
    : `Tippe die Taste, die eine Quinte ${richtungW} ${f.text} liegt.`;
  const sgn = f.auf ? 1 : -1;
  const startName = nm(f.start);
  const falsch: { taste: number; fehlercode: string; hinweis: string }[] = [];
  for (let m = b.von; m <= b.bis; m++) {
    if (m === ziel || m === startM) continue;
    const d = (m - startM) * sgn;
    if (d < 0) {
      falsch.push({ taste: m, fehlercode: "richtung-falsch", hinweis: `Diese Taste liegt ${f.auf ? "unter" : "über"} ${startName}. Gesucht ist die Quinte ${f.auf ? "darüber" : "darunter"}.` });
    } else if (d === 5) {
      falsch.push({ taste: m, fehlercode: "quarte-statt-quinte", hinweis: "Das ist nur eine Quarte, vier Töne. Eine Quinte hat fünf Töne, zähle den Anfangston mit." });
    } else if (d === 2) {
      falsch.push({ taste: m, fehlercode: "sekunde-statt-quinte", hinweis: "Das ist erst die Sekunde, nur zwei Töne. Zähle fünf Töne ab dem Grundton." });
    } else {
      falsch.push({ taste: m, fehlercode: "halbtoene-falsch-gezaehlt", hinweis: `Von ${startName} bis zu dieser Taste ${esIst(d)} ${halbtoeneText(d)}. Prüfe, wie viele Halbtöne eine reine Quinte hat${d > 7 ? " und ob du zu weit " + (f.auf ? "nach oben" : "nach unten") + " gegangen bist" : d < 7 ? " und ob du zu früh aufgehört hast" : ""}.` });
    }
  }
  const sw = f.auf ? 1 : -1;
  const buchstabenTon = (i: number): Ton => ausDiatonisch(diatonisch(f.start) + sw * i, 0);
  // Gezählt wird immer in der Buchstabenreihe c d e f g a h; die Vorzeichen kommen erst danach dazu
  const buchstaben = [0, 1, 2, 3, 4].map((i) => nm({ stamm: buchstabenTon(i).stamm, vz: 0 }));
  const kettenText = buchstaben.join(", ");
  const richtungWort = f.auf ? "höher" : "tiefer";
  const stammZiel = buchstabenTon(4).stamm;
  const diff = Math.abs(midi(buchstabenTon(4)) - startM);
  const zielName = nm(ziel0);
  const erklaerungBasis = `${fragtTonart ? `Die Tonart eine Quinte ${richtungW} ${f.text} ist ${tonartText(zielName, f.tonart!.geschlecht)}` : `Eine Quinte ${richtungW} ${f.text} liegt ${zielName}`}.\n${f.start.vz !== 0 ? `Gezählt wird mit dem Buchstaben ${f.start.stamm}.\n` : ""}${kettenText}\nDas sind sieben Halbtöne. So eine Quinte nennt man reine Quinte.`;
  const erklaerung =
    ziel0.vz === 0
      ? erklaerungBasis
      : `${erklaerungBasis}\nDer Buchstabe ist ${stammZiel}. ${stammZiel} liegt ${diff === 6 ? "nur sechs" : "schon acht"} Halbtöne ${richtungW} ${nm(f.start)}, die Quinte hat aber sieben. Darum braucht der Ton ${ziel0.vz === 1 ? "ein Kreuz" : "ein b"} und heißt ${zielName}.`;
  return {
    id: QUINTE_ID,
    seed,
    format: "K",
    ...kopf(ORT_ZIRKEL),
    titel: "Eine Quinte höher oder tiefer",
    auftrag,
    tipps: [
      "Eine Quinte sind fünf Töne, wenn du den Anfangston mitzählst.",
      stufe === 1
        ? "Zähle fünf Buchstaben ab dem Start und prüfe an der Klaviatur, ob die Taste dazu passt."
        : "Zähle fünf Buchstaben ab dem Start. Prüfe dann an der Klaviatur: Eine reine Quinte hat sieben Halbtöne. Schwarze Tasten zählen mit.",
      // Bei Zielen mit Vorzeichen führt der Buchstabe allein auf die falsche Taste: dann nur die Prüffrage, keine Gleichsetzung
      `Von ${nm(f.start)} aus ${richtungWort}.${f.start.vz !== 0 ? ` Gezählt wird mit dem Buchstaben ${f.start.stamm}.` : ""}\n${kettenText}\n${
        ziel0.vz === 0
          ? `Der Buchstabe ist ${stammZiel}. Auf der Klaviatur sind das sieben Halbtöne, also sieben Tasten ${richtungWort}.`
          : `Der Buchstabe ist ${stammZiel}. Zähle nun sieben Halbtöne ${richtungWort} ab. Landest du auf ${stammZiel} ohne Vorzeichen? Wenn nicht, braucht der Ton ein Vorzeichen.`
      }`,
    ],
    erklaerung,
    reiz,
    von: b.von,
    bis: b.bis,
    ziel,
    zielTon: ziel0,
    ...(falsch.length ? { falsch } : {}),
    vorgabe: [startM],
    namen: namenWeiss(startM),
    hinweis: "Das ist eine andere Taste. Zähle fünf Töne ab dem Grundton und prüfe die Richtung.",
  };
}

// ---- mu7-zirkel-nachbar

const NACHBAR_ID = "mu7-zirkel-nachbar";
const NACHBAR_MAX: Record<Level, number> = { 1: 3, 2: 4, 3: 5 };

const HIN_RICHTUNG_AUF = "Diese Tonart liegt in der anderen Richtung. Zähle fünf Töne nach oben, mit dem Anfangston.";
const HIN_RICHTUNG_AB = "Diese Tonart liegt in der anderen Richtung. Zähle fünf Töne nach unten, mit dem Anfangston.";
const HIN_SEKUNDE = "Das ist nur eine Sekunde, also zwei Töne. Eine Quinte hat fünf Töne, zähle den Anfangston mit.";
const HIN_ANZAHL_QUINTE = "Gefragt ist genau eine Quinte. Zähle noch einmal.";

/** Tonart eine Quinte von `t` entfernt, auch außerhalb der Liste (Name) */
const quinteName = (t: TonartDM, auf: boolean): string | undefined => tonartAusTon(quinteTon(GRUND(t), auf), t.geschlecht);
const sekundeName = (t: TonartDM, auf: boolean): string | undefined => tonartAusTon(sekundeTon(GRUND(t), auf), t.geschlecht);

function nachbarAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const max = NACHBAR_MAX[stufe];
  const g: Geschlecht = stufe === 3 ? z.pick(["dur", "moll"] as const) : "dur";
  const k = kette(g, max);
  const typ = stufe === 1 ? z.pick(["Q1", "Q2", "Q3", "Q3"] as const) : stufe === 2 ? z.pick(["Q1", "Q2", "Q4", "Q5", "Q5"] as const) : z.pick(["Q1", "Q2", "Q4", "Q5", "Q5", "Q5"] as const);
  const gw = artWort(g);
  let auftrag: string;
  let reiz: string;
  let richtigText: string;
  let falsche: Falsch[];
  let t: TonartDM;
  let auf = true;
  let erklaerung: string;
  let tipp3: string;
  const scale = (x: TonartDM) => tonleiterDM(x, 4);
  const quintenKette = (x: TonartDM, aufw: boolean) => {
    const s = scale(x);
    const pos = aufw ? [0, 1, 2, 3, 4] : [0, 6, 5, 4, 3];
    return pos.map((i) => nm(s[i])).join(", ");
  };
  const zielName = (x: TonartDM, aufw: boolean) => {
    const s = scale(x);
    return nm(s[aufw ? 4 : 3]);
  };
  if (typ === "Q1" || typ === "Q2" || typ === "Q3") {
    if (typ === "Q3") {
      // Brücke zur Vorzeichenzahl
      const art = z.pick(["kreuz", "b"] as const);
      const mehr = z.next() < 0.5;
      const zahlen = k.map(zahlVon);
      const kand = zahlen.filter((zz) => {
        const ziel = art === "kreuz" ? (mehr ? zz + 1 : zz - 1) : mehr ? zz - 1 : zz + 1;
        const richtigArt = art === "kreuz" ? zz >= (mehr ? 0 : 1) : zz <= (mehr ? 0 : -1);
        return richtigArt && zahlen.includes(ziel);
      });
      const zz = z.pick(kand);
      const ziel = art === "kreuz" ? (mehr ? zz + 1 : zz - 1) : mehr ? zz - 1 : zz + 1;
      t = mitZahl("dur", zz)!;
      const r = mitZahl("dur", ziel)!;
      auf = ziel > zz;
      reiz = t.name;
      auftrag = `Welche Dur-Tonart hat ein ${art === "kreuz" ? "Kreuz" : "b"} ${mehr ? "mehr" : "weniger"} als diese?`;
      richtigText = r.name;
      const gegen = quinteName(t, !auf);
      const gegenT = mitZahl("dur", zz + (auf ? -1 : 1));
      const zwei = mitZahl("dur", zz + (auf ? 2 : -2));
      const sek = sekundeName(t, true);
      falsche = waehle(
        richtigText,
        [
          gegen ? { text: gegen, hinweis: gegenT ? `${gegenT.name} hat ${zahlText(zahlVon(gegenT))}, gesucht ist ${art === "kreuz" ? "ein Kreuz" : "ein b"} ${mehr ? "mehr" : "weniger"} als ${t.name}. Geht es dafür im Zirkel nach oben oder nach unten?` : "Prüfe, in welche Richtung im Zirkel ein Vorzeichen dazukommt.", fehlercode: "richtung-falsch" } : undefined,
          zwei ? { text: zwei.name, hinweis: "Gefragt ist genau ein Vorzeichen mehr oder weniger. Zähle noch einmal.", fehlercode: "anzahl-falsch" } : undefined,
          sek ? { text: sek, hinweis: HIN_SEKUNDE, fehlercode: "sekunde-statt-quinte" } : undefined,
        ],
        [mitZahl("dur", zz + (auf ? -2 : 2)), mitZahl("dur", zz + (auf ? 3 : -3))].filter((x): x is TonartDM => !!x).map((x) => ({ text: x.name, hinweis: "Gefragt ist genau ein Vorzeichen mehr oder weniger. Zähle noch einmal.", fehlercode: "anzahl-falsch" })),
      );
      tipp3 = `${t.name} hat ${zahlText(zahlVon(t))}. ${art === "kreuz" ? "Ein Kreuz" : "Ein b"} ${mehr ? "mehr" : "weniger"} heißt eine Quinte ${auf ? "höher" : "tiefer"}. Von ${nm(t.grundton)} aus ${auf ? "aufwärts" : "abwärts"}.\n${quintenKette(t, auf)}`;
      erklaerung = `${r.name} hat ${zahlText(zahlVon(r))}, ${t.name} hat ${zahlText(zahlVon(t))}. ${r.name} liegt eine Quinte ${auf ? "über" : "unter"} ${t.name}.\n${quintenKette(t, auf)}`;
    } else {
      const aufwaerts = typ === "Q1";
      const kand = k.filter((x) => {
        const r = mitZahl(g, zahlVon(x) + (aufwaerts ? 1 : -1));
        return !!r && r.anzahl <= max;
      });
      t = z.pick(kand);
      auf = aufwaerts;
      const r = mitZahl(g, zahlVon(t) + (aufwaerts ? 1 : -1))!;
      reiz = t.name;
      auftrag = `Welche ${gw}-Tonart liegt eine Quinte ${aufwaerts ? "über" : "unter"} dieser?`;
      richtigText = r.name;
      const gegen = quinteName(t, !aufwaerts);
      const sekAuf = sekundeName(t, true);
      const sekAb = sekundeName(t, false);
      const nm2 = (d: number) => mitZahl(g, zahlVon(t) + d);
      falsche = waehle(
        richtigText,
        [
          gegen ? { text: gegen, hinweis: aufwaerts ? HIN_RICHTUNG_AUF : HIN_RICHTUNG_AB, fehlercode: "richtung-falsch" } : undefined,
          sekAuf ? { text: sekAuf, hinweis: HIN_SEKUNDE, fehlercode: "sekunde-statt-quinte" } : undefined,
          sekAb ? { text: sekAb, hinweis: HIN_SEKUNDE, fehlercode: "sekunde-statt-quinte" } : undefined,
        ],
        [nm2(aufwaerts ? 2 : -2), nm2(aufwaerts ? -2 : 2), nm2(aufwaerts ? 3 : -3)].filter((x): x is TonartDM => !!x).map((x) => ({ text: x.name, hinweis: HIN_ANZAHL_QUINTE, fehlercode: "anzahl-falsch" })),
      );
      tipp3 = `Von ${nm(t.grundton)} ${aufwaerts ? "nach oben" : "nach unten"}.\n${quintenKette(t, aufwaerts)}\nDer ${aufwaerts ? "fünfte" : "fünfte"} Ton ist ${zielName(t, aufwaerts)}. ${r.name} ${zahlVon(r) !== 0 && Math.abs(zahlVon(r)) >= 1 ? `hat ${zahlText(zahlVon(r))}` : "hat keine Vorzeichen"}.`;
      erklaerung = `Eine Quinte ${aufwaerts ? "über" : "unter"} ${t.name} liegt ${r.name}. Von ${nm(t.grundton)} aus zählst du.\n${quintenKette(t, aufwaerts)}\n${r.name} hat ${zahlText(zahlVon(r))}${zahlVon(r) !== 0 ? `, ${zahlVon(t) !== 0 || true ? (aufwaerts === (zahlVon(r) > 0 || zahlVon(t) >= 0) ? "ein Kreuz mehr" : "ein b mehr") : ""}` : ""}.`;
      // einfacher, immer richtiger Satz zur Vorzeichenänderung
      const dz = zahlVon(r) - zahlVon(t);
      erklaerung = `Eine Quinte ${aufwaerts ? "über" : "unter"} ${t.name} liegt ${r.name}. Von ${nm(t.grundton)} aus zählst du.\n${quintenKette(t, aufwaerts)}\n${r.name} hat ${zahlText(zahlVon(r))}. Das ist ${dz > 0 ? "ein Kreuz mehr oder ein b weniger" : "ein Kreuz weniger oder ein b mehr"} als bei ${t.name}.`;
    }
  } else if (typ === "Q4") {
    const kand = k.filter((x) => {
      const u = mitZahl(g, zahlVon(x) + 1);
      const l = mitZahl(g, zahlVon(x) - 1);
      return !!u && !!l && u.anzahl <= max && l.anzahl <= max;
    });
    t = z.pick(kand);
    const hoch = mitZahl(g, zahlVon(t) + 1)!;
    const tief = mitZahl(g, zahlVon(t) - 1)!;
    reiz = t.name;
    auftrag = `Welche beiden ${gw}-Tonarten sind die Nachbarn dieser Tonart im Quintenzirkel?`;
    richtigText = `${hoch.name} und ${tief.name}`;
    const hoch2 = mitZahl(g, zahlVon(t) + 2);
    const tief2 = mitZahl(g, zahlVon(t) - 2);
    const sekA = sekundeName(t, true);
    const sekB = sekundeName(t, false);
    const hoch3 = mitZahl(g, zahlVon(t) + 3);
    const tief3 = mitZahl(g, zahlVon(t) - 3);
    const mix = hoch.name;
    const beideUeber = (x: TonartDM, y: TonartDM): Falsch => ({ text: `${x.name} und ${y.name}`, hinweis: `${x.name} und ${y.name} liegen beide über ${t.name}. Ein Nachbar muss darunter liegen.`, fehlercode: "richtung-falsch" });
    const beideUnter = (x: TonartDM, y: TonartDM): Falsch => ({ text: `${x.name} und ${y.name}`, hinweis: `${x.name} und ${y.name} liegen beide unter ${t.name}. Ein Nachbar muss darüber liegen.`, fehlercode: "richtung-falsch" });
    const paar = (x: TonartDM, y: TonartDM, hinweis: string, fehlercode: string): Falsch => ({ text: `${x.name} und ${y.name}`, hinweis, fehlercode });
    // Regel 3: Die falschen Paare bestehen vor allem aus Tonarten drei Quinten entfernt. Deren Buchstabe liegt nicht neben dem Grundton,
    // so hilft „streiche alles mit einem Nachbarbuchstaben“ nicht. Die richtigen Nachbarn haben immer benachbarte Buchstaben (e-Moll:
    // h und a), darum steht in jeder Form mindestens ein falsches Paar mit benachbarten Buchstaben daneben: „beide darüber“ mit der
    // Tonart drei Quinten weiter (h und cis) oder „beide darunter“ (a und g). Grundform: jede Tonart genau zweimal.
    const HIN_DREI = "Ein Nachbar stimmt. Der andere liegt drei Quinten entfernt, gesucht ist genau eine.";
    const HIN_KEINER = `Keine der beiden Tonarten ist ein direkter Nachbar. Zähle von ${nm(t.grundton)} aus fünf Töne nach oben und fünf nach unten, mit dem Anfangston.`;
    const d1 = tief3 && paar(hoch, tief3, HIN_DREI, "anzahl-falsch");
    const d2 = hoch3 && paar(hoch3, tief, HIN_DREI, "anzahl-falsch");
    const d3 = hoch3 && tief3 && paar(hoch3, tief3, HIN_KEINER, "anzahl-falsch");
    const uDrei = hoch3 && beideUeber(hoch, hoch3);
    const tDrei = tief3 && beideUnter(tief, tief3);
    const eOben = hoch2 && tief3 && paar(hoch2, tief3, HIN_KEINER, "anzahl-falsch");
    const eUnten = hoch3 && tief2 && paar(hoch3, tief2, HIN_KEINER, "anzahl-falsch");
    const fOben = hoch2 && hoch3 && beideUeber(hoch2, hoch3);
    const fUnten = tief2 && tief3 && beideUnter(tief2, tief3);
    // Formen gemessen über 300 Seeds je Stufe: keine Strategie (Nachbarbuchstaben streichen, Paar mit benachbarten Buchstaben,
    // mittleres Buchstabenpaar, häufigste Tonarten) trifft über 40 Prozent. Die Grundform allein hätte das mittlere Paar verraten.
    const form = z.pick(["grund", "zwei", "e", "e", "f"] as const);
    const oben = z.next() < 0.5;
    const vorne: (Falsch | undefined)[] =
      form === "grund"
        ? [uDrei, tDrei, d3]
        : form === "zwei"
          ? [uDrei, tDrei, oben ? eOben : eUnten]
          : form === "e"
            ? oben ? [eOben, uDrei, d2] : [eUnten, tDrei, d1]
            : oben ? [fOben, uDrei, tDrei] : [fUnten, tDrei, uDrei];
    const q: (Falsch | undefined)[] = [
      ...vorne,
      uDrei,
      tDrei,
      d1,
      d2,
      d3,
      ...z.mischen([eOben, eUnten, fOben, fUnten]),
      hoch2 ? beideUeber(hoch, hoch2) : undefined,
      tief2 ? beideUnter(tief, tief2) : undefined,
      sekA && sekB ? { text: `${sekA} und ${sekB}`, hinweis: HIN_SEKUNDE, fehlercode: "sekunde-statt-quinte" } : undefined,
      sekB ? { text: `${mix} und ${sekB}`, hinweis: HIN_SEKUNDE, fehlercode: "sekunde-statt-quinte" } : undefined,
      sekA ? { text: `${sekA} und ${tief.name}`, hinweis: HIN_SEKUNDE, fehlercode: "sekunde-statt-quinte" } : undefined,
    ];
    falsche = waehle(richtigText, q, [
      tief2 ? { text: `${hoch.name} und ${tief2.name}`, hinweis: "Ein Nachbar stimmt. Der andere liegt eine Quinte, nicht zwei Quinten entfernt.", fehlercode: "anzahl-falsch" } : undefined,
      hoch2 ? { text: `${hoch2.name} und ${tief.name}`, hinweis: "Ein Nachbar stimmt. Der andere liegt eine Quinte, nicht zwei Quinten entfernt.", fehlercode: "anzahl-falsch" } : undefined,
      hoch2 && tief2 ? { text: `${hoch2.name} und ${tief2.name}`, hinweis: "Diese Tonarten liegen zwei Quinten entfernt. Gesucht sind die direkten Nachbarn.", fehlercode: "anzahl-falsch" } : undefined,
      ...z.mischen(kette(g, 5).filter((x) => ![t.name, hoch.name, tief.name].includes(x.name))).slice(0, 2).map((x): Falsch => ({ text: `${hoch.name} und ${x.name}`, hinweis: "Ein Nachbar stimmt. Prüfe den anderen: Er liegt eine Quinte von der Tonart entfernt.", fehlercode: "anzahl-falsch" })),
    ]);
    tipp3 = `Von ${nm(t.grundton)} nach oben.\n${quintenKette(t, true)}\nUnd nach unten.\n${quintenKette(t, false)}`;
    erklaerung = `${hoch.name} liegt eine Quinte über ${t.name}, ${tief.name} eine Quinte darunter. So sind die Tonarten im Quintenzirkel angeordnet.`;
  } else {
    // Q5: Reihe mit Lücke
    const aufwaerts = z.next() < 0.5;
    const richt = aufwaerts ? 1 : -1;
    const starts = k.filter((x) => {
      const letzte = mitZahl(g, zahlVon(x) + 3 * richt);
      return !!letzte && letzte.anzahl <= max;
    });
    const s0 = z.pick(starts);
    const reihe = [0, 1, 2, 3].map((i) => mitZahl(g, zahlVon(s0) + i * richt)!);
    const luecke = z.pick([1, 2]);
    t = reihe[luecke - 1];
    auf = aufwaerts;
    const r = reihe[luecke];
    reiz = reihe.map((x, i) => (i === luecke ? "?" : x.name)).join(", ");
    auftrag = `Jede Tonart liegt eine Quinte ${aufwaerts ? "über" : "unter"} der vorigen. Welche ${gw}-Tonart fehlt in der Reihe?`;
    richtigText = r.name;
    const prev = reihe[luecke - 1];
    const gegen = quinteName(prev, !aufwaerts);
    const imReihe = gegen !== undefined && reihe.some((x, i) => i !== luecke && x.name === gegen);
    const sek = sekundeName(prev, true);
    const weiter = [2, -2, 3].map((d) => mitZahl(g, zahlVon(prev) + d * richt)).filter((x): x is TonartDM => !!x && !reihe.some((y) => y.name === x.name));
    falsche = waehle(
      richtigText,
      [
        gegen && !imReihe ? { text: gegen, hinweis: "Das ist eine Quinte in die falsche Richtung.", fehlercode: "richtung-falsch" } : undefined,
        sek ? { text: sek, hinweis: HIN_SEKUNDE, fehlercode: "sekunde-statt-quinte" } : undefined,
        ...weiter.map((x) => ({ text: x.name, hinweis: "Die Tonarten folgen im Abstand einer Quinte. Prüfe den Schritt von der Tonart davor.", fehlercode: "kette-falsch" })),
      ],
      [mitZahl(g, zahlVon(prev) - 2 * richt), mitZahl(g, zahlVon(prev) + 4 * richt)].filter((x): x is TonartDM => !!x).map((x) => ({ text: x.name, hinweis: "Die Tonarten folgen im Abstand einer Quinte. Prüfe den Schritt von der Tonart davor.", fehlercode: "kette-falsch" })),
    );
    tipp3 = `Von ${nm(prev.grundton)} ${aufwaerts ? "nach oben" : "nach unten"}.\n${quintenKette(prev, aufwaerts)}\nDer fünfte Ton ist ${zielName(prev, aufwaerts)}. Das ist die gesuchte Tonart.`;
    erklaerung = `Nach ${prev.name} folgt ${r.name}, eine Quinte ${aufwaerts ? "darüber" : "darunter"}.\n${quintenKette(prev, aufwaerts)}\n${reihe.map((x) => x.name).join(", ")}`;
  }
  void t;
  void auf;
  // Immer vier Optionen, und keine Tonart, die schon in der Reihe der Aufgabe steht (sie ließe sich ohne Fachwissen streichen)
  // Füll-Optionen: Der Hinweis nennt, was an der Tonart nicht passt (Art oder Zahl der Vorzeichen), und den nächsten Schritt
  const schrittSatz = typ === "Q5" ? "Zähle von der Tonart vor der Lücke fünf Töne ab." : typ === "Q3" ? "Prüfe, in welche Richtung im Zirkel ein Vorzeichen dazukommt." : "Zähle fünf Töne ab dem Grundton, mit dem Anfangston.";
  if (typ !== "Q4") {
    const loesungT = tonartDM(richtigText);
    falsche = fuelleTonarten(z, richtigText, falsche, g, typ === "Q5" ? reiz.split(", ") : [], (x) => fuellHinweis(x, loesungT, schrittSatz));
  }
  const { optionen, richtig } = mischeOptionen(z, { text: richtigText }, falsche);
  return {
    id: NACHBAR_ID,
    seed,
    format: "S",
    ...kopf(ORT_ZIRKEL),
    titel: "Nachbarn im Quintenzirkel",
    auftrag,
    reiz: { art: "text", text: reiz },
    tipps: [
      "Tonarten im Abstand einer Quinte bilden den Quintenzirkel. Eine Quinte sind fünf Töne, wenn du den Anfangston mitzählst.",
      "Eine Quinte nach oben bringt ein Kreuz mehr oder ein b weniger. Eine Quinte nach unten bringt ein Kreuz weniger oder ein b mehr.",
      tipp3,
    ],
    erklaerung,
    optionen,
    richtig,
  };
}

// ---- mu7-zirkel-schritte

const SCHRITTE_ID = "mu7-zirkel-schritte";

function schritteAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const g: Geschlecht = stufe === 1 ? "dur" : z.pick(["dur", "moll"] as const);
  const mitte = g === "dur" ? "C-Dur" : "a-Moll";
  const gw = artWort(g);
  let auftrag: string;
  let reiz: string;
  let n: number;
  let falsche: Falsch[];
  let tipp2: string;
  let tipp3: string;
  let erklaerung: string;
  let tipp1 = "Jeder Schritt im Quintenzirkel ändert die Zahl der Vorzeichen um eins.";
  const q = (text: string, fehlercode: string, hinweis: string): Falsch => ({ text, hinweis, fehlercode });
  // Mehr als sechs Schritte gibt es im Quintenzirkel zwischen zwei Tonarten nie (der Weg um den Kreis ist dann kürzer)
  const gueltig = (m: number) => m >= 1 && m <= 6;
  const zaehlHinweis = stufe === 1 ? "Zähle noch einmal die Pfeile zwischen den beiden Tonarten." : stufe === 2 ? "Vergleiche noch einmal die Zahl der Vorzeichen beider Tonarten." : `Vergleiche die Vorzeichen beider Tonarten und denke an den Weg über ${mitte}.`;
  void gueltig;
  // Regel 3: Die Lösung steht gleich oft an jeder Rangstelle der vier Zahlen (zahlRang). Der Ablenker „Starttonart mitgezählt“ ist
  // darum nicht fest dabei, sonst wäre die Lösung nie die größte Zahl.
  const zuViel = (m: number) => ({ wert: m + 1, falsch: q(schritteText(m + 1), "start-mitgezaehlt", "Du hast die Starttonart mitgezählt. Zähle nur die Schritte, nicht die Tonarten.") });
  const zuWenig = (m: number) => ({ wert: m - 1, falsch: q(schritteText(m - 1), "falsch-gezaehlt", zaehlHinweis) });
  const fuell = (m: number) => q(schritteText(m), "falsch-gezaehlt", zaehlHinweis);
  if (stufe === 1) {
    const reihe = kette("dur", 4);
    // Eine Kette aus fünf Tonarten ist gezeigt, gefragt ist der Abstand zweier Tonarten darin: Das Kind muss sie erst finden
    const start = z.int(0, reihe.length - 5);
    const teil = reihe.slice(start, start + 5);
    const abwaerts = z.next() < 0.5;
    const ketteT = abwaerts ? [...teil].reverse() : teil;
    // Bis vier Pfeile: Die Optionen sind dann immer ein bis vier Schritte, und keine Zahl fällt durch ihre Lage auf
    n = z.int(1, 4);
    const i = z.int(0, 4 - n);
    const a = ketteT[i];
    const b = ketteT[i + n];
    reiz = ketteT.map((x) => x.name).join(" → ");
    auftrag = `Wie viele Schritte liegen zwischen ${a.name} und ${b.name}?`;
    tipp1 = "Im Quintenzirkel folgen die Tonarten im Abstand einer Quinte. Jeder Pfeil von einer Tonart zur nächsten ist ein Schritt.";
    tipp2 = "Suche die beiden Tonarten in der Kette und zähle die Pfeile zwischen ihnen.";
    const pfeile = ketteT.slice(i, i + n).map((x, j) => `der Pfeil von ${x.name.replace("-Dur", "")} nach ${ketteT[i + j + 1].name.replace("-Dur", "")}`);
    tipp3 = `Zwischen ${a.name} und ${b.name} ${n === 1 ? "liegt" : "liegen"} ${liste(pfeile)}. Zähle sie.`;
    erklaerung = `Zwischen ${a.name} und ${b.name} ${n === 1 ? "liegt" : "liegen"} ${schritteText(n)}.\n${ketteT.slice(i, i + n + 1).map((x) => x.name).join(" → ")}\nJeder Pfeil ist ein Schritt.`;
    falsche = zahlRang(z, n, [zuViel(n), zuWenig(n)], fuell, 1, 4, 3, 1);
  } else if (stufe === 2) {
    const art = z.pick(["kreuz", "b"] as const);
    const vz = (m: number) => (art === "b" ? -m : m);
    n = z.int(2, 5);
    const lo = z.int(0, 5 - n);
    const [m1, m2] = z.next() < 0.5 ? [lo, lo + n] : [lo + n, lo];
    const a = mitZahl(g, vz(m1))!;
    const b = mitZahl(g, vz(m2))!;
    reiz = `${a.name} und ${b.name}`;
    auftrag = `Wie viele Schritte liegen im Quintenzirkel zwischen ${a.name} und ${b.name}?`;
    tipp2 = `Auf einer Seite (nur Kreuze oder nur b) rechnest du die Differenz der Vorzeichenzahlen. Über ${mitte} hinweg zählst du die Vorzeichen beider Tonarten zusammen.`;
    const kleiner = mitZahl(g, vz(Math.min(m1, m2)))!;
    const groesser = mitZahl(g, vz(Math.max(m1, m2)))!;
    tipp3 = `${kleiner.name} hat ${zahlText(vz(Math.min(m1, m2)))}, ${groesser.name} hat ${zahlText(vz(Math.max(m1, m2)))}. Rechne die Differenz.`;
    const k2 = kette(g, 5);
    const reihe = (art === "kreuz" ? k2.filter((x) => zahlVon(x) >= Math.min(m1, m2) * 1 && zahlVon(x) <= Math.max(m1, m2)) : k2.filter((x) => -zahlVon(x) >= Math.min(m1, m2) && -zahlVon(x) <= Math.max(m1, m2)));
    const ordnung = [...reihe].sort((x, y) => Math.abs(zahlVon(x)) - Math.abs(zahlVon(y)));
    erklaerung = `${kleiner.name} hat ${zahlText(vz(Math.min(m1, m2)))}, ${groesser.name} ${zahlText(vz(Math.max(m1, m2)))}.\n${Math.max(m1, m2)} − ${Math.min(m1, m2)} = ${n}\nZwischen ihnen liegen ${schritteText(n)}.\n${ordnung.map((x) => x.name).join(", ")}`;
    const summe = m1 + m2;
    const vzZahl = m2 !== n && m2 > 0 ? m2 : m1;
    falsche = zahlRang(
      z,
      n,
      [
        zuViel(n),
        zuWenig(n),
        ...(vzZahl !== n && vzZahl > 0 ? [{ wert: vzZahl, falsch: q(schritteText(vzZahl), "anzahl-falsch", "Die Zahl der Vorzeichen ist nicht die Zahl der Schritte. Zähle die Schritte zwischen den beiden Tonarten.") }] : []),
        { wert: summe, falsch: q(schritteText(summe), "summe-statt-differenz", `Beide Tonarten haben ${art === "b" ? "b" : "Kreuze"}. Sie liegen auf derselben Seite.`) },
      ],
      fuell,
      1,
      6,
    );
  } else {
    // Die Summe wird zuerst gewürfelt, damit alle Lösungen von zwei bis sechs gleich oft vorkommen
    n = z.int(2, 6);
    const a1 = z.int(Math.max(1, n - 5), Math.min(5, n - 1));
    const b1 = n - a1;
    const kreuzZuerst = z.next() < 0.5;
    const ka = mitZahl(g, a1)!;
    const bb = mitZahl(g, -b1)!;
    const [x, y] = kreuzZuerst ? [ka, bb] : [bb, ka];
    reiz = `${x.name} und ${y.name}`;
    auftrag = `Wie viele Schritte liegen im Quintenzirkel zwischen ${x.name} und ${y.name}?`;
    tipp2 = `Auf einer Seite (nur Kreuze oder nur b) rechnest du die Differenz der Vorzeichenzahlen. Über ${mitte} hinweg zählst du die Vorzeichen beider Tonarten zusammen.`;
    tipp3 = `${ka.name} hat ${zahlText(a1)}, ${bb.name} hat ${zahlText(-b1)}. Der Weg führt über ${mitte}.`;
    erklaerung = `${ka.name} hat ${zahlText(a1)}, ${bb.name} hat ${zahlText(-b1)}. Der Weg führt über ${mitte}.\n${a1} + ${b1} = ${n}\nDas sind ${zahlWort(n)} Schritte.${n === 6 ? "\nDer andere Weg um den Kreis ist auch sechs Schritte lang, die beiden Tonarten liegen sich gegenüber." : ""}`;
    const diff = Math.abs(a1 - b1);
    falsche = zahlRang(
      z,
      n,
      [
        ...(diff > 0 ? [{ wert: diff, falsch: q(schritteText(diff), "differenz-statt-summe", `Kreuze und b liegen auf verschiedenen Seiten von ${mitte}. Der Weg führt über ${mitte}.`) }] : []),
        zuViel(n),
        zuWenig(n),
      ],
      fuell,
      1,
      6,
    );
  }
  const { optionen, richtig } = mischeOptionen(z, { text: schritteText(n) }, falsche);
  void gw;
  return {
    id: SCHRITTE_ID,
    seed,
    format: "S",
    ...kopf(ORT_ZIRKEL),
    titel: "Wie weit liegen zwei Tonarten auseinander?",
    auftrag,
    reiz: { art: "text", text: reiz },
    tipps: [tipp1, tipp2, tipp3],
    erklaerung,
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- 2.3 Dur und Moll im Quintenzirkel

const PARALLEL_ZIRKEL_ID = "mu7-parallel-zirkel";
const PZ_SCHRITT = "Gehe erst eine Quinte weiter und suche dann die Tonart mit denselben Vorzeichen.";

const PAARE_NAMEN: readonly (readonly [string, string])[] = [
  ["B-Dur", "g-Moll"],
  ["H-Dur", "gis-Moll"],
  ["Des-Dur", "b-Moll"],
  ["D-Dur", "h-Moll"],
];

function parallelZirkelAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const typ = stufe === 1 ? "A" : stufe === 2 ? z.pick(["A", "B"] as const) : z.pick(["A", "B", "A", "B", "C"] as const);
  const max = stufe === 1 ? 3 : 5;
  if (typ === "C") return paareAufgabe(z, seed);
  const gStart: Geschlecht = typ === "A" ? "dur" : "moll";
  const gZiel: Geschlecht = typ === "A" ? "moll" : "dur";
  const k = kette(gStart, max);
  const auf = stufe === 1 ? z.next() < 0.5 : z.next() < 0.5;
  const kand = k.filter((x) => {
    const nb = mitZahl(gStart, zahlVon(x) + (auf ? 1 : -1));
    // Stufe 2 bis vier, Stufe 3 ab drei Vorzeichen: So ziehen die Stufen nicht dieselben Paare
    // Die Gegenrichtung muss es geben (siehe Ablenker unten)
    const gr = mitZahl(gStart, zahlVon(x) + (auf ? -1 : 1));
    return !!nb && !!gr && nb.anzahl <= (stufe === 1 ? 4 : stufe === 2 ? 4 : 5) && (stufe < 3 || nb.anzahl >= 3);
  });
  const t = z.pick(kand);
  const nb = mitZahl(gStart, zahlVon(t) + (auf ? 1 : -1))!;
  const par = paralleltonart(nb);
  const zahl = zahlVon(nb);
  const sdw = artWort(gStart);
  const zw = artWort(gZiel);
  const gegenRichtung = mitZahl(gStart, zahlVon(t) + (auf ? -1 : 1));
  const zweiQuinten = mitZahl(gStart, zahlVon(t) + (auf ? 2 : -2));
  // Keine Option im Geschlecht der Starttonart: Die Tonart nach dem Quintschritt wäre sonst immer dabei, und ihre Paralleltonart wäre
  // ohne Quintschritt erratbar. Die Kette der Paralleltonarten (Gegenrichtung, Start, Lösung, zwei Quinten) liefert die Ablenker:
  // „Quinte vergessen“ und Gegenrichtung immer, in der Hälfte der Aufgaben dazu zwei Quinten. So hat der Start immer zwei Nachbarn
  // unter den Optionen (wer nur die Paralleltonart des Starts kennt, muss die Richtung wissen), und die Lösung liegt mal am Rand, mal innen.
  const vergessen: Falsch = { text: paralleltonart(t).name, hinweis: "Du hast die Quinte vergessen. Gehe erst im Zirkel weiter.", fehlercode: "nachbar-vergessen" };
  const gegenF = gegenRichtung ? { text: paralleltonart(gegenRichtung).name, hinweis: auf ? HIN_RICHTUNG_AUF : HIN_RICHTUNG_AB, fehlercode: "richtung-falsch" } : undefined;
  const zweiF = zweiQuinten ? { text: paralleltonart(zweiQuinten).name, hinweis: "Du bist zwei Quinten weit gegangen. Gefragt ist nur eine Quinte.", fehlercode: "zwei-quinten" } : undefined;
  const mitte = z.next() < 1 / 2;
  const kette4 = mitte ? zweiF : undefined;
  const quellen: (Falsch | undefined)[] = [vergessen, gegenF, kette4];
  const dritte = typ === "A" ? tonartAusTon(nachStufen(GRUND(nb), 2, 4), "moll") : tonartAusTon(nachStufen(GRUND(nb), 5, 9), "dur");
  const terzFalsch = typ === "A" ? tonartAusTon(nachStufen(GRUND(nb), 2, 3), "moll") : tonartAusTon(nachStufen(GRUND(nb), -2, -3), "dur");
  const gegenArt = mitZahl(gZiel, -zahl);
  // Erst die Ablenker außerhalb der Kette: Die 3. bzw. 6. Stufe fällt immer auf ein Glied der Kette (Start oder zwei Quinten)
  quellen.push(
    terzFalsch && !!mitZahl(gZiel, zahl) ? { text: terzFalsch, hinweis: typ === "A" ? "Die Moll-Paralleltonart liegt unter der Dur-Tonart, nicht darüber." : "Die Dur-Paralleltonart liegt über der Moll-Tonart, nicht darunter.", fehlercode: "terz-richtung-falsch" } : undefined,
    gegenArt ? { text: gegenArt.name, hinweis: "Prüfe, ob die Tonart nach dem Quintschritt Kreuze oder b hat. Gleiche Vorzeichen heißt gleiche Art und gleiche Anzahl.", fehlercode: "kreuz-b-verwechselt" } : undefined,
    dritte ? { text: dritte, hinweis: typ === "A" ? "Du hast die 3. Stufe genommen. Prüfe, auf welcher Stufe die Paralleltonart beginnt." : "Du hast die 6. Stufe genommen. Prüfe, auf welcher Stufe die Paralleltonart beginnt.", fehlercode: typ === "A" ? "dritte-stufe-statt-sechste" : "sechste-stufe-statt-dritte" } : undefined,
  );

  // Regel 3: Die vierte Option liegt nie direkt neben der Kette aus Lösung, „Quinte vergessen“ und Kettenablenker. Sonst verlängerte sie
  // die Kette, und die Lösung läge öfter innen als am Rand. So trifft „innere Option der Kette“ in einem Drittel der Fälle, „Rand“ ebenso.
  const zahlVonName = (name: string) => {
    const x = ALLE_TONARTEN_BIS_5.find((y) => y.name === name);
    return x ? zahlVon(x) : undefined;
  };
  const kettenZahlen = [vergessen, gegenF, kette4, { text: par.name }].map((f) => (f ? zahlVonName(f.text) : undefined)).filter((x): x is number => x !== undefined);
  const lo = Math.min(...kettenZahlen);
  const hi = Math.max(...kettenZahlen);
  const abseits = (f: Falsch | undefined) => {
    const zz = f ? zahlVonName(f.text) : undefined;
    return zz !== undefined && (zz < lo - 1 || zz > hi + 1);
  };
  const aussen = quellen.slice(3).filter(abseits);
  const fuell: Falsch[] = z
    .mischen(ALLE_TONARTEN_BIS_5.filter((x) => x.geschlecht === gZiel))
    .map((x): Falsch => ({ text: x.name, hinweis: fuellHinweis(x, par, PZ_SCHRITT), fehlercode: "anzahl-falsch" }))
    .filter(abseits);
  const falsche = fuelleTonarten(z, par.name, waehle(par.name, [vergessen, gegenF, kette4, ...aussen], fuell), gZiel, [], (x) => fuellHinweis(x, par, PZ_SCHRITT));
  const { optionen, richtig } = mischeOptionen(z, { text: par.name }, falsche);
  const neuZeile = `${nm(t.grundton)} ${auf ? "nach oben" : "nach unten"}.`;
  const sc = tonleiterDM(t, 4);
  const kettenT = (auf ? [0, 1, 2, 3, 4] : [0, 6, 5, 4, 3]).map((i) => nm(sc[i])).join(", ");
  const nbSc = tonleiterDM(nb, 4);
  const stufeZ = typ === "A" ? 5 : 2;
  const nenne = typ === "A" ? "6. Stufe" : "3. Stufe";
  const lage = typ === "A" ? `${nm(par.grundton)} ist die 6. Stufe von ${nb.name} und liegt drei Halbtöne unter ${nm(nb.grundton)}.` : `${nm(par.grundton)} ist die 3. Stufe von ${nb.name} und liegt drei Halbtöne über ${nm(nb.grundton)}.`;
  void neuZeile;
  return {
    id: PARALLEL_ZIRKEL_ID,
    seed,
    format: "S",
    ...kopf(ORT_DUR_MOLL),
    titel: "Paralleltonarten im Quintenzirkel",
    auftrag: `Welche ${zw}-Tonart ist die Paralleltonart dieser Tonart?`,
    reiz: { art: "text", text: `Die ${sdw}-Tonart eine Quinte ${auf ? "über" : "unter"} ${t.name}` },
    tipps: [
      `Gehe erst eine Quinte ${auf ? "nach oben" : "nach unten"}. Du landest bei einer Tonart mit ${auf ? "einem Kreuz mehr oder einem b weniger" : "einem Kreuz weniger oder einem b mehr"}. Die Paralleltonart hat dieselben Vorzeichen.`,
      `Gehe erst eine Quinte ${auf ? "nach oben" : "nach unten"} (fünf Töne). Von Dur nach Moll dann drei Halbtöne abwärts (6. Stufe), von Moll nach Dur drei Halbtöne aufwärts (3. Stufe).`,
      `Von ${nm(t.grundton)} aus eine Quinte ${auf ? "höher" : "tiefer"}.\n${kettenT}\nDas ist ${nb.name}.\n${tonText(nbSc.slice(0, 7))}\nDie ${nenne} ist ${nm(nbSc[stufeZ])}.`,
    ],
    erklaerung: `Eine Quinte ${auf ? "über" : "unter"} ${t.name} liegt ${nb.name}. ${nb.name} und ${par.name} haben ${zahl === 0 ? "keine Vorzeichen" : `${zahlVonText(zahl)} (${liste(vzNamen(nb))})`} und dieselben Töne. ${lage}`,
    optionen,
    richtig,
  };
}

const zahlVonText = (zahl: number) => (Math.abs(zahl) === 1 ? "dasselbe Vorzeichen" : "dieselben Vorzeichen");

function paareAufgabe(z: Zufall, seed: number): AufgabeS {
  const paar = z.pick(PAARE_NAMEN);
  const dur = tonartDM(paar[0]);
  const moll = tonartDM(paar[1]);
  const mollZuerst = z.next() < 0.5;
  const pt = (d: string, m: string) => (mollZuerst ? `${m} und ${d}` : `${d} und ${m}`);
  const richtigText = pt(dur.name, moll.name);
  const falsche = paarAblenker(z, dur, moll, pt, true);
  const { optionen, richtig } = mischeOptionen(z, { text: richtigText }, falsche);
  return {
    id: PARALLEL_ZIRKEL_ID,
    seed,
    format: "S",
    ...kopf(ORT_DUR_MOLL),
    titel: "Paralleltonarten im Quintenzirkel",
    auftrag: "Welches Paar sind Paralleltonarten?",
    tipps: [
      "Paralleltonarten haben dieselben Vorzeichen und dieselben Töne, nur der Grundton ist ein anderer.",
      "Von Dur nach Moll gehst du drei Halbtöne abwärts (6. Stufe), von Moll nach Dur drei Halbtöne aufwärts (3. Stufe)",
      `${dur.name} besteht aus diesen Tönen.\n${tonText(tonleiterDM(dur, 4).slice(0, 7))}\nDie 6. Stufe ist ${nm(tonleiterDM(dur, 4)[5])}.`,
    ],
    erklaerung: `${dur.name} und ${moll.name} haben ${zahlText(zahlVon(dur))}${vzNamen(dur).length > 1 || dur.art === "kreuz" ? ` (${liste(vzNamen(dur))})` : ""} und dieselben Töne. ${nm(moll.grundton)} ist die 6. Stufe von ${dur.name} und liegt drei Halbtöne unter ${nm(dur.grundton)}.`,
    optionen,
    richtig,
  };
}

// ---- mu7-moll-vorzeichen

const MOLL_VZ7_ID = "mu7-moll-vorzeichen";

function mollVorzeichenZirkel(z: Zufall, seed: number): AufgabeS {
  const kM = kette("moll", 5);
  const auf = z.next() < 0.5;
  const s = auf ? 1 : -1;
  // Die Gegenrichtung muss es geben: Dann liegt die Starttonart in der Mitte, und wer nur ihre Vorzeichen kennt, muss die Richtung wissen
  const kand = kM.filter((x) => !!mitZahl("moll", zahlVon(x) + s) && !!mitZahl("moll", zahlVon(x) - s));
  const t = z.pick(kand);
  const nb = mitZahl("moll", zahlVon(t) + s)!;
  const zahl = zahlVon(nb);
  const art = artVon(zahl);
  const n = nb.anzahl;
  const eigene = reiheVon(art);
  const gegenR = mitZahl("moll", zahlVon(t) - s)!;
  const text = (zz: number) => (zz === 0 ? "keine Vorzeichen" : liste(namenVonZahl(zz)));
  const richtigText = text(zahl);
  // Regel 3: „Quinte vergessen“ und Gegenrichtung stehen immer da, so hat der Start immer zwei Nachbarn unter den Optionen (wer nur
  // die Vorzeichen des Starts kennt, muss die Richtung wissen). In der Hälfte der Aufgaben kommt „zwei Quinten“ dazu, dann liegt die
  // Lösung innen in einer Viererkette, sonst am Rand einer Dreierkette mit einer vierten Option abseits.
  const zwei = mitZahl("moll", zahl + s);
  const mitZwei = z.next() < 1 / 2 && !!zwei;
  const gegenF: Falsch = { text: text(zahlVon(gegenR)), hinweis: auf ? HIN_RICHTUNG_AUF : HIN_RICHTUNG_AB, fehlercode: "richtung-falsch" };
  const zweiF: Falsch = { text: text(zahl + s), hinweis: "Du bist zwei Quinten weit gegangen. Gefragt ist nur eine Quinte.", fehlercode: "zwei-quinten" };
  // Vierte Option außerhalb der Reihe aus Lösung, Start und Gegenrichtung.
  // Bei Kreuz statt b teilt sie die Anzahl höchstens mit einem Ablenker, nie mit der Lösung
  const belegt = [zahl, zahlVon(t), zahlVon(gegenR)];
  let vierte: Falsch;
  if (zahl === 0) {
    vierte = { text: text(2 * s), hinweis: HIN_ANZAHL_QUINTE, fehlercode: "anzahl-falsch" };
  } else {
    const gegenArt = (c: number) => -Math.sign(zahl) * c;
    const frei = [1, 2, 3, 4, 5].filter((c) => c !== Math.abs(zahl) && !belegt.includes(gegenArt(c)));
    const bevorzugt = frei.filter((c) => belegt.some((b) => b !== zahl && Math.abs(b) === c));
    const c = z.pick(bevorzugt.length ? bevorzugt : frei);
    vierte = { text: text(gegenArt(c)), hinweis: "Prüfe, ob diese Tonart Kreuze oder b hat.", fehlercode: "kreuz-b-verwechselt" };
  }
  const q: (Falsch | undefined)[] = [
    { text: text(zahlVon(t)), hinweis: "Du hast die Quinte vergessen. Gehe erst im Zirkel weiter.", fehlercode: "nachbar-vergessen" },
    gegenF,
    mitZwei ? zweiF : vierte,
  ];
  const falsche = waehle(richtigText, q, [vierte, { text: text(zahl + 2 * s), hinweis: HIN_ANZAHL_QUINTE, fehlercode: "anzahl-falsch" }]);
  const { optionen, richtig } = mischeOptionen(z, { text: richtigText }, falsche);
  void eigene;
  return {
    id: MOLL_VZ7_ID,
    seed,
    format: "S",
    ...kopf(ORT_DUR_MOLL),
    titel: "Moll-Vorzeichen im Quintenzirkel",
    auftrag: `Welche Vorzeichen hat die Moll-Tonart, die eine Quinte ${auf ? "über" : "unter"} ${t.name} liegt?`,
    tipps: [
      "Überlege zuerst: Kreuze oder b? Dann: Wie viele?",
      "Gehe erst eine Quinte weiter und lies dann die Vorzeichen der neuen Tonart ab.",
      `Eine Quinte ${auf ? "über" : "unter"} ${t.name} liegt ${nb.name}. Wie viele ${art === "b" ? "b" : "Kreuze"} hat ${nb.name}?`,
    ],
    erklaerung: `Eine Quinte ${auf ? "über" : "unter"} ${t.name} liegt ${nb.name}. ${nb.name} hat ${zahlText(zahl)}${n === 1 && art === "b" ? "" : `, nämlich ${liste(vzNamen(nb))}`}.`,
    optionen,
    richtig,
  };
}

function mollVorzeichenAufgabe7(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  // Stufe 3 fragt meist über den Zirkel: Die Frage nach Vorzeichen einer Moll-Tonart gab es in Jg. 6 schon
  if (stufe === 3 && z.next() < 0.75) return mollVorzeichenZirkel(z, seed);
  const a = vorzeichenFrage(z, stufe, "moll", MOLL_VZ7_ID, ORT_DUR_MOLL, "Moll-Vorzeichen im Quintenzirkel", false);
  return { ...a, seed };
}

// ---------------------------------------------------------------- Einträge

export const JG7_2_EINTRAEGE: Katalogeintrag[] = [
  eintrag(ORT_TONARTEN, {
    id: "mu7-vorzeichen-reihe",
    format: "S",
    titel: "Vorzeichen bis fünf",
    beschreibung: "Die Reihenfolge der Kreuze und b anwenden und bestimmen, welche Vorzeichen von Tonart zu Tonart dazukommen oder wegfallen.",
    stufen: {
      1: "Ein Übergang zur Nachbartonart bis vier Vorzeichen und das 3. und 4. Kreuz oder b.",
      2: "Bis fünf Vorzeichen: dazu, weg und die Frage nach der Dur-Tonart.",
      3: "Mehrere Übergänge auf einmal und alle fünf Plätze der Reihe.",
    },
    generator: reiheAufgabe,
  }),
  eintrag(ORT_TONARTEN, {
    id: "mu7-tonart-vorzeichen",
    format: "S",
    titel: "Dur-Tonarten und ihre Vorzeichen",
    beschreibung: "Zu einer Dur-Tonart bis fünf Vorzeichen die Vorzeichen und zu Vorzeichen die Dur-Tonart finden.",
    stufen: { 1: "Nur die Anzahl, bis vier Vorzeichen.", 2: "Die Vorzeichen mit Namen, bis vier Vorzeichen.", 3: "Bis fünf Vorzeichen, die Vorzeichen als Namensliste." },
    generator: tonartVorzeichenAufgabe,
  }),
  eintrag(ORT_TONARTEN, {
    id: "mu7-tonleiter-erkennen",
    format: "S",
    titel: "Welche Tonart ist das?",
    beschreibung: "An einer notierten Tonleiter die Tonart erkennen.",
    stufen: { 1: "Dur und Moll bis drei Vorzeichen.", 2: "Dur und Moll bis vier Vorzeichen.", 3: "Dur und Moll mit zwei bis fünf Vorzeichen." },
    generator: erkennenAufgabe,
  }),
  eintrag(ORT_TONARTEN, {
    id: "mu7-vorzeichnung-lesen",
    format: "S",
    titel: "Die Vorzeichen am Zeilenanfang",
    beschreibung: "Aus den Vorzeichen am Zeilenanfang die Tonart bestimmen.",
    stufen: { 1: "Bis drei Vorzeichen, Dur.", 2: "Bis vier Vorzeichen, Dur und Moll als Paar.", 3: "Bis fünf Vorzeichen, Dur und Moll als Paar." },
    generator: vorzeichnungAufgabe,
  }),
  eintrag(ORT_ZIRKEL, {
    id: "mu7-quinte-taste",
    format: "K",
    titel: "Eine Quinte höher oder tiefer",
    beschreibung: "Die Taste tippen, die eine Quinte über oder unter einem genannten Ton oder Grundton einer Tonart liegt.",
    stufen: { 1: "Töne auf weißen Tasten, aufwärts.", 2: "Grundtöne von Tonarten, aufwärts.", 3: "Auch schwarze Tasten und Quinten abwärts." },
    generator: quinteAufgabe,
  }),
  eintrag(ORT_ZIRKEL, {
    id: "mu7-zirkel-nachbar",
    format: "S",
    titel: "Nachbarn im Quintenzirkel",
    beschreibung: "Die Tonart eine Quinte über oder unter einer Tonart finden und die Nachbarn im Quintenzirkel nennen.",
    stufen: { 1: "Dur bis drei Vorzeichen, auch über die Zahl der Vorzeichen.", 2: "Dur bis vier Vorzeichen, Nachbarn und Reihen mit Lücke.", 3: "Dur und Moll bis fünf Vorzeichen." },
    generator: nachbarAufgabe,
  }),
  eintrag(ORT_ZIRKEL, {
    id: "mu7-zirkel-schritte",
    format: "S",
    titel: "Wie weit liegen zwei Tonarten auseinander?",
    beschreibung: "Die Zahl der Schritte im Quintenzirkel zwischen zwei Tonarten bestimmen.",
    stufen: { 1: "Die Kette der Tonarten ist gegeben, die Pfeile werden gezählt.", 2: "Auf einer Seite, durch Rechnen mit der Zahl der Vorzeichen.", 3: "Von einer Kreuz- zu einer b-Tonart über die Mitte." },
    generator: schritteAufgabe,
  }),
  eintrag(ORT_DUR_MOLL, {
    id: "mu7-parallel-zirkel",
    format: "S",
    titel: "Paralleltonarten im Quintenzirkel",
    beschreibung: "Im Quintenzirkel eine Quinte weitergehen und dann die Paralleltonart nennen, auch bei Tonarten mit h und b.",
    stufen: { 1: "Dur-Nachbar, dann Moll-Paralleltonart.", 2: "Dazu Moll-Nachbar, dann Dur-Paralleltonart, bis fünf Vorzeichen.", 3: "Dazu Paare, bei denen h und b leicht verwechselt werden." },
    generator: parallelZirkelAufgabe,
  }),
  eintrag(ORT_DUR_MOLL, {
    id: "mu7-moll-vorzeichen",
    format: "S",
    titel: "Moll-Vorzeichen im Quintenzirkel",
    beschreibung: "Zu einer Moll-Tonart bis fünf Vorzeichen die Vorzeichen und zu Vorzeichen die Moll-Tonart finden, auch für die Moll-Nachbarn im Zirkel.",
    stufen: { 1: "Moll bis vier Vorzeichen, nur die Anzahl.", 2: "Moll bis fünf Vorzeichen mit Namen der Vorzeichen.", 3: "Mit Zirkelbezug und Namenslisten." },
    generator: mollVorzeichenAufgabe7,
  }),
];
