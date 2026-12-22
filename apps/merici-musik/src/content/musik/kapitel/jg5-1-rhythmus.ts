/**
 * Jahrgang 5, Kapitel 1 „Rhythmus“: Fachbegriffe (Metrum, Takt, Rhythmus), Notenwerte und Pausen, Taktarten.
 * Rhythmen stehen auf einer Linie (Rhythmusschrift), Achtel einer Zählzeit mit Balken.
 *
 * Ohne Klang: Hörübungen (Rhythmus anhören, Marsch oder Walzer hören) und Taktstriche setzen fehlen noch (keine Klang-Anzeige,
 * keine frei wählbaren Taktstriche in der Rhythmus-Anzeige). „mu5-taktart-gerade-ungerade“ ist durch „mu5-betonung“ ersetzt
 * und steht nicht mehr im Katalog (die Lösung war an der Form der Optionen erratbar). Die id bleibt reserviert: nie neu vergeben,
 * alte Serien und Pläne zeigen die Übung als zurückgezogen.
 */
import { dauer, taktDauer, taktName, wertName, type RhythmusElement, type Taktart, type Wert } from "@schule/noten/src/rhythmus";
import type { Level } from "../../types";
import type { Anzeige, AufgabeS, AufgabeZ, FalschPaar, Option, ZeilenElement } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { bauePaare, type PaarEntwurf } from "../zuordnen-bau";
import { eintrag, kopf, mischeOptionen } from "./hilfen";

const BEGRIFFE = "jg5-1-1";
const WERTE = "jg5-1-2";
const TAKTARTEN = "jg5-1-3";

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const mitArtikel = (e: RhythmusElement) => `eine ${wertName(e)}`;
/** Dativ mit Artikel: „einer Viertelnote“, „einer halben Note“, „einer punktierten halben Note“ */
const mitDer = (e: RhythmusElement) => `der ${wertName(e).replace(/\b(ganze|halbe|punktierte)\b/g, "$1n")}`;
const mitEiner = (e: RhythmusElement) => `einer ${wertName(e).replace(/\b(ganze|halbe|punktierte)\b/g, "$1n")}`;
const PLURAL: Record<Wert, string> = { 1: "ganze Noten", 2: "halbe Noten", 4: "Viertelnoten", 8: "Achtelnoten", 16: "Sechzehntelnoten" };
const ZAHLWORT = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs"];
const ORDINAL_NOM = ["", "erste", "zweite", "dritte", "vierte", "fünfte", "sechste"];
const EINHALB = ["", "eineinhalb", "zweieinhalb", "dreieinhalb", "viereinhalb", "fünfeinhalb"];

/** Dauer in Sechzehnteln als Zählzeiten (eine Zählzeit ist eine Viertel): „3 Zählzeiten“, „eineinhalb Zählzeiten“ */
function zaehlzeiten(s16: number): string {
  const n = s16 / 4;
  if (n === 0.5) return "eine halbe Zählzeit";
  if (n === 0.25) return "eine viertel Zählzeit";
  if (n === 0.75) return "eine dreiviertel Zählzeit";
  if (n === 1) return "eine Zählzeit";
  if (Number.isInteger(n)) return `${n} Zählzeiten`;
  return `${EINHALB[Math.floor(n)] ?? String(n)} Zählzeiten`;
}

const einzeln = (e: RhythmusElement): Anzeige => ({ art: "rhythmus", elemente: [e] });
const textAnzeige = (t: string): Anzeige => ({ art: "text", text: t });
const taktartBild = (t: Taktart): Anzeige => ({ art: "taktart", takt: t });

// ---------------------------------------------------------------- 1.1 Fachbegriffe

interface Begriff {
  begriff: string;
  bedeutung: string;
  /** drei Tipps zum Begriff, vom Hinweis zum Alltagsbild bis zum Eingrenzen; nennen den Begriff nie selbst */
  tipps: readonly [string, string, string];
  /** Worum es in der Bedeutung geht, ohne den Begriff zu nennen: „Diese Bedeutung beschreibt …“ */
  art: string;
  /** Kernsatz zum Begriff: „Bei „Metrum“ …“. Nur für einen falsch gewählten Begriff (er umschreibt dessen Bedeutung). */
  kern: string;
  /**
   * Denkanstoß zum gesuchten Begriff, ohne seine Bedeutung zu umschreiben (ein Beispiel oder eine Frage). Steht, wo die
   * Bedeutung gesucht ist: Der Kernsatz verriete dort per Wortabgleich die richtige Option.
   */
  anstoss: string;
  /**
   * Was gesucht ist, für „Gesucht ist …“ bei „Welcher Begriff passt?“. Fehlt es, heißt es „ein Begriff für {art}“. Nötig, wo
   * `art` Wortteile des Begriffs enthält („Höhe“ in „Tonhöhe“): Der Hinweis verriete sonst die Lösung.
   */
  gesucht?: string;
}

const BEGRIFF_LISTE: readonly Begriff[] = [
  {
    begriff: "Metrum",
    bedeutung: "der gleichmäßige Grundschlag, den du mitklopfen kannst",
    tipps: [
      "Es geht um etwas, das in der Musik immer gleich schnell weiterläuft.",
      "Stell dir vor, du wippst zu einem Lied mit dem Fuß. Jeder Schlag kommt im gleichen Abstand.",
      "Es geht nicht um lange und kurze Töne, sondern um den Schlag, der darunter durchläuft.",
    ],
    art: "einen Schlag, der immer gleich weiterläuft",
    kern: "geht es um etwas, das in der Musik immer gleich schnell weiterläuft",
    anstoss: "Denk an ein Metronom, das beim Üben tickt: Was gibt es dir vor?",
  },
  {
    begriff: "Takt",
    bedeutung: "eine feste Gruppe von Schlägen, deren erster betont ist",
    tipps: [
      "Es geht darum, die Schläge in Gruppen zu ordnen.",
      "Bei einem Marsch zählst du „1 2, 1 2“, bei einem Walzer „1 2 3, 1 2 3“. Bei jeder Eins beginnt eine neue Gruppe.",
      "Gesucht ist die Gruppe von Schlägen, bei der der erste Schlag immer betont ist.",
    ],
    art: "eine Gruppe von Schlägen",
    kern: "geht es darum, Schläge in Gruppen zu ordnen",
    anstoss: "Denk an einen Walzer, bei dem du „1 2 3, 1 2 3“ zählst: Was fängt bei jeder Eins neu an?",
  },
  {
    begriff: "Rhythmus",
    bedeutung: "das Muster aus langen und kurzen Tönen und Pausen",
    tipps: [
      "Es geht um das, was du hörst, wenn du ein Lied nur klatschst.",
      "Beim Klatschen eines Lieds gibt es lange und kurze Klatscher in einer festen Reihenfolge.",
      "Es geht um die Reihenfolge von langen und kurzen Tönen und Pausen, nicht um hoch und tief.",
    ],
    art: "ein Muster aus langen und kurzen Tönen",
    kern: "geht es um das, was du hörst, wenn du ein Lied nur klatschst",
    anstoss: "Klatsche in Gedanken „Alle meine Entchen“: Was bleibt vom Lied übrig, wenn die Melodie fehlt?",
  },
  {
    begriff: "Tondauer",
    bedeutung: "wie lange ein einzelner Ton klingt",
    tipps: [
      "Es geht um einen einzigen Ton.",
      "Ein Ton kann kurz klingen wie ein Tupfer oder lange gehalten werden.",
      "Gesucht ist nicht, wie hoch der Ton ist, sondern wie lang.",
    ],
    art: "die Länge eines einzelnen Tons",
    kern: "steckt schon im Wort, worum es geht: um einen Ton und seine Dauer",
    anstoss: "Stell dir vor, du singst einen Ton einmal ganz kurz und einmal ganz lang: Was ist dabei verschieden?",
    gesucht: "ein Begriff dafür, ob ein Ton nur kurz wie ein Tupfer klingt oder lange gehalten wird",
  },
  {
    begriff: "Tonhöhe",
    bedeutung: "wie hoch oder tief ein Ton klingt",
    tipps: [
      "Es geht um eine Eigenschaft eines einzelnen Tons.",
      "Töne können hoch klingen wie bei einer Flöte oder tief wie bei einer Tuba.",
      "Gesucht ist nicht, wie lange der Ton klingt, sondern wie hoch oder tief er ist.",
    ],
    art: "die Höhe eines einzelnen Tons",
    kern: "steckt schon im Wort, worum es geht: um einen Ton und seine Höhe",
    anstoss: "Denk an eine Melodie, die nach oben steigt: Was ändert sich dabei von Ton zu Ton?",
    gesucht: "ein Begriff dafür, ob ein Ton so hoch klingt wie bei einer Flöte oder so tief wie bei einer Tuba",
  },
  {
    begriff: "Pause",
    bedeutung: "eine Zeit, in der nichts erklingt",
    tipps: [
      "Es geht um einen Moment in der Musik.",
      "Das Metrum läuft weiter, aber du singst oder spielst nicht.",
      "Im Notenbild hat dieser Moment sein eigenes Zeichen, so wie eine Note für einen Ton.",
    ],
    art: "eine Zeit ohne Ton",
    kern: "geht es um einen Moment, in dem du nicht singst und nicht spielst",
    anstoss: "Denk an die Pause zwischen zwei Schulstunden und übertrage das auf die Musik.",
  },
  {
    begriff: "Taktstrich",
    bedeutung: "der senkrechte Strich im Notenbild, der einen Takt vom nächsten trennt",
    tipps: [
      "Es geht um ein Zeichen im Notenbild.",
      "Schau dir ein Notenblatt an: Zwischen den Gruppen von Noten stehen senkrechte Striche.",
      "Gesucht ist der Strich zwischen zwei Takten, nicht die Angabe am Anfang.",
    ],
    art: "einen Strich im Notenbild",
    kern: "steckt schon im Wort, wie das Zeichen aussieht",
    anstoss: "Stell dir ein Notenblatt vor: Was steht dort jedes Mal, bevor du wieder bei „1“ zu zählen beginnst?",
    gesucht: "ein Zeichen, das die Noten im Notenbild in Gruppen teilt",
  },
  {
    begriff: "Taktart",
    bedeutung: "die Angabe am Anfang, die zeigt, wie viele Schläge in einen Takt passen, zum Beispiel 3/4",
    tipps: [
      "Es geht um eine Angabe, die nur einmal am Anfang steht.",
      "Zwei Zahlen stehen übereinander, zum Beispiel eine 3 über einer 4.",
      "Die obere Zahl sagt, wie viele Schläge in einen Takt gehören.",
    ],
    art: "eine Angabe aus zwei Zahlen am Anfang",
    kern: "geht es um eine Angabe, die nur einmal am Anfang steht",
    anstoss: "Überlege, woran du beim Notenlesen erkennst, ob du bis 3 oder bis 4 zählen musst.",
  },
];

/**
 * Rückmeldung, wenn zum Begriff `x` die Bedeutung von `y` gewählt wurde: beschreibt die gewählte Bedeutung und gibt einen
 * Denkanstoß zu `x` (ohne Umschreibung seiner Bedeutung). Nennt `y` nie (beim Zuordnen wäre das eine andere Karte).
 */
const bedeutungFalsch = (x: Begriff, y: Begriff) => `Diese Bedeutung beschreibt ${y.art}. ${x.anstoss}`;
/** Rückmeldung bei „Welcher Begriff passt?“, wenn `x` statt `ziel` gewählt wurde: der Kernsatz gilt dem gewählten Begriff `x` */
const begriffFalsch = (x: Begriff, ziel: Begriff) => `Gesucht ist ${ziel.gesucht ?? `ein Begriff für ${ziel.art}`}. Bei „${x.begriff}“ ${x.kern}.`;

const BEGRIFF_ID = "mu5-fachbegriffe-rhythmus";

function begriffAufgabe(seed: number): AufgabeS {
  const z = zufall(seed);
  const [ziel, ...andere] = z.auswahl(BEGRIFF_LISTE, 4);
  const begriffGesucht = z.next() < 0.6;
  const falsche: Omit<Option, "id">[] = andere.map((b) => ({
    text: begriffGesucht ? b.begriff : gross(b.bedeutung) + ".",
    hinweis: begriffGesucht ? begriffFalsch(b, ziel) : bedeutungFalsch(ziel, b),
    fehlercode: "begriff-verwechselt",
  }));
  const { optionen, richtig } = mischeOptionen(z, { text: begriffGesucht ? ziel.begriff : gross(ziel.bedeutung) + "." }, falsche);
  return {
    id: BEGRIFF_ID,
    seed,
    format: "S",
    ...kopf(BEGRIFFE),
    titel: "Fachbegriffe",
    auftrag: begriffGesucht ? "Welcher Fachbegriff passt zur Beschreibung?" : `Was bedeutet „${ziel.begriff}“?`,
    tipps: ziel.tipps,
    erklaerung: `„${ziel.begriff}“ bedeutet: ${ziel.bedeutung}.`,
    ...(begriffGesucht ? { reiz: textAnzeige(gross(ziel.bedeutung) + ".") } : {}),
    optionen,
    richtig,
  };
}

const BEGRIFF_Z_ID = "mu5-fachbegriffe-zuordnen";

function begriffZuordnenAufgabe(seed: number, stufe: Level): AufgabeZ {
  const z = zufall(seed);
  const pool = stufe === 1 ? BEGRIFF_LISTE.slice(0, 6) : BEGRIFF_LISTE;
  const anzahl = stufe === 1 ? 3 : 4;
  const gewaehlt = z.auswahl(pool, anzahl);
  // Immer eine Bedeutung übrig: Bei drei Paaren ohne Rest gäbe es nur zwei mögliche Anordnungen (kein Paar steht auf gleicher Höhe)
  const uebrig = z.auswahl((stufe === 1 ? pool : BEGRIFF_LISTE).filter((b) => !gewaehlt.includes(b)), 1);
  const rechtsText = (b: Begriff) => gross(b.bedeutung) + ".";
  const paare: PaarEntwurf[] = gewaehlt.map((b) => ({
    links: { anzeige: textAnzeige(b.begriff), text: b.begriff },
    rechts: { anzeige: textAnzeige(rechtsText(b)), text: rechtsText(b) },
  }));
  const extra = uebrig.map((b) => ({ anzeige: textAnzeige(rechtsText(b)), text: rechtsText(b) }));
  const karten = bauePaare(z, paare, extra);
  const linkeId = (b: Begriff) => karten.links[gewaehlt.indexOf(b)].id;
  const rechteId = (b: Begriff) => karten.rechts.find((k) => k.text === rechtsText(b))!.id;
  const falsch: FalschPaar[] = [];
  for (const l of gewaehlt) for (const r of [...gewaehlt, ...uebrig]) {
    if (l !== r) falsch.push({ links: linkeId(l), rechts: rechteId(r), fehlercode: "begriff-verwechselt", hinweis: bedeutungFalsch(l, r) });
  }
  return {
    id: BEGRIFF_Z_ID,
    seed,
    format: "Z",
    ...kopf(BEGRIFFE),
    titel: "Fachbegriffe zuordnen",
    auftrag: "Ordne jedem Begriff seine Bedeutung zu. Eine Bedeutung bleibt übrig.",
    tipps: [
      "Fang mit dem Begriff an, bei dem du dir am sichersten bist.",
      "Lies bei jeder Bedeutung genau, ob es um einen einzelnen Ton, um den gleichmäßigen Puls oder um Gruppen von Schlägen geht.",
      "Eine Bedeutung passt zu keinem Begriff. Prüfe am Ende noch einmal jedes Paar.",
    ],
    erklaerung: gewaehlt.map((b) => `„${b.begriff}“ bedeutet: ${b.bedeutung}.`).join(" "),
    ...karten,
    koepfe: ["Begriff", "Bedeutung"],
    falsch,
    hinweise: Object.fromEntries(gewaehlt.map((b) => [linkeId(b), `Das passt nicht zu „${b.begriff}“. ${b.anstoss}`])),
  };
}

// ---------------------------------------------------------------- 1.2 Notenwerte und Pausen

const MERKMAL_NOTE: Record<Wert, string> = {
  1: "hohler Notenkopf ohne Hals",
  2: "hohler Notenkopf mit Hals",
  4: "gefüllter Notenkopf mit Hals",
  8: "gefüllter Notenkopf mit Hals und einem Fähnchen, oder mehrere zusammen mit einem Balken",
  16: "gefüllter Notenkopf mit Hals und zwei Fähnchen, oder mehrere zusammen mit zwei Balken",
};
const MERKMAL_PAUSE: Record<Wert, string> = {
  1: "ein Balken, der unter der Linie hängt",
  2: "ein Balken, der auf der Linie sitzt",
  4: "ein Zickzack-Zeichen",
  8: "ein schräger Strich mit einem Häkchen",
  16: "ein schräger Strich mit zwei Häkchen",
};
/** Form eines einzelnen Zeichens, als Text einer Bildoption (Bildschirmleser, Zusammenfassung); nennt nie den Namen */
const FORM_NOTE: Record<Wert, string> = {
  1: "hohler Notenkopf ohne Hals",
  2: "hohler Notenkopf mit Hals",
  4: "gefüllter Notenkopf mit Hals",
  8: "gefüllter Notenkopf mit Hals und einem Fähnchen",
  16: "gefüllter Notenkopf mit Hals und zwei Fähnchen",
};
const formText = (e: RhythmusElement) => gross((e.pause ? MERKMAL_PAUSE[e.wert] : FORM_NOTE[e.wert]) + (e.punkt ? " und einem Punkt dahinter" : ""));
const merkmal = (e: RhythmusElement) => (e.pause ? MERKMAL_PAUSE[e.wert] : MERKMAL_NOTE[e.wert]) + (e.punkt ? " und einem Punkt dahinter" : "");

function wertePool(stufe: Level, pause: boolean): RhythmusElement[] {
  const werte: Wert[] = stufe === 1 ? [1, 2, 4] : stufe === 2 ? [1, 2, 4, 8] : [1, 2, 4, 8, 16];
  const pool: RhythmusElement[] = werte.map((wert) => (pause ? { wert, pause: true } : { wert }));
  if (stufe === 3 && !pause) pool.push({ wert: 2, punkt: true }, { wert: 4, punkt: true });
  return pool;
}

const gleichesZeichen = (a: RhythmusElement, b: RhythmusElement) => a.wert === b.wert && !!a.pause === !!b.pause && !!a.punkt === !!b.punkt;

/** Notenwerte erkennen: Ablenker sind die Nachbarwerte und die Variante mit oder ohne Punkt, danach beliebige andere */
function notenAblenker(z: Zufall, pool: readonly RhythmusElement[], ziel: RhythmusElement): RhythmusElement[] {
  const nach = [...pool].sort((a, b) => dauer(b) - dauer(a));
  const i = nach.findIndex((e) => gleichesZeichen(e, ziel));
  const bevorzugt = [
    nach.find((e) => e.wert === ziel.wert && !!e.punkt !== !!ziel.punkt),
    nach[i - 1],
    nach[i + 1],
  ].filter((e): e is RhythmusElement => !!e && !gleichesZeichen(e, ziel));
  const rest = z.mischen(nach.filter((e) => !gleichesZeichen(e, ziel) && !bevorzugt.includes(e)));
  return [...new Set([...bevorzugt, ...rest])].slice(0, 3);
}

/** Kopf, Hals, Fähnchen und Punkt einer Note */
const eigenschaften = (e: RhythmusElement) => ({ hohl: e.wert <= 2, hals: e.wert >= 2, faehnchen: e.wert === 8 ? 1 : e.wert === 16 ? 2 : 0, punkt: !!e.punkt });

/** Ein Merkmal, in dem sich die Note `e` von der gesuchten `ziel` unterscheidet, als Satz über `e` (der Satz nennt nur, was zu `e` gehört, und lädt zum Nachsehen ein) */
function notenUnterschied(e: RhythmusElement, ziel: RhythmusElement, bild: boolean): string {
  const a = eigenschaften(e);
  const b = eigenschaften(ziel);
  if (bild) {
    // Nur über das gewählte Zeichen sprechen: Ein Merkmal der gesuchten Note („hat einen anderen Kopf“) ließe oft nur eine Option übrig
    const teile = ["Kopf", "Hals", ...(a.faehnchen || b.faehnchen ? ["Fähnchen"] : []), ...(a.punkt || b.punkt ? ["Punkt"] : [])];
    const woran = `${teile.slice(0, -1).join(", ")} und ${teile[teile.length - 1]}`;
    return `Dieses Zeichen ist ${mitArtikel(e)}, sie dauert ${zaehlzeiten(dauer(e))}. Überlege, wie lange ${mitArtikel(ziel)} dauert und woran du das an ${woran} erkennst.`;
  }
  if (a.hohl !== b.hohl) return `${gross(mitArtikel(e))} hat einen ${a.hohl ? "hohlen" : "gefüllten"} Notenkopf. Schau, ob der Kopf der gezeigten Note auch so aussieht.`;
  if (a.hals !== b.hals) return `${gross(mitArtikel(e))} hat ${a.hals ? "einen" : "keinen"} Hals. Schau, ob die gezeigte Note einen Hals hat.`;
  if (a.faehnchen !== b.faehnchen) return `${gross(mitArtikel(e))} hat ${a.faehnchen === 0 ? "kein Fähnchen" : a.faehnchen === 1 ? "ein Fähnchen" : "zwei Fähnchen"}. Zähle die Fähnchen der gezeigten Note.`;
  return `${gross(mitArtikel(e))} hat ${a.punkt ? "einen" : "keinen"} Punkt. Schau, ob hinter der gezeigten Note ein Punkt steht.`;
}

const NOTENWERT_ID = "mu5-notenwert-benennen";
const PAUSE_ID = "mu5-pause-benennen";

/** Gebalkte Noten: Welchen Wert haben Noten, die an einem Balken hängen? */
function balkenAufgabe(z: Zufall, seed: number, stufe: Level): AufgabeS {
  const wert: Wert = stufe >= 3 && z.next() < 0.5 ? 16 : 8;
  const anzahl = wert === 16 ? 4 : z.pick([2, 4]);
  const elemente: RhythmusElement[] = Array.from({ length: anzahl }, () => ({ wert }));
  const ziel = PLURAL[wert];
  const andere: { wert: Wert; hinweis: string }[] =
    wert === 8
      ? [
          { wert: 4, hinweis: "Viertelnoten haben keinen Balken. Hier verbinden Balken die Hälse." },
          // Sechzehntel erst ab Stufe 3, vorher die ganze Note
          stufe >= 3
            ? { wert: 16, hinweis: "Bei Sechzehntelnoten liegen zwei Balken übereinander. Zähle noch einmal, wie viele Balken hier übereinander liegen." }
            : { wert: 1, hinweis: "Ganze Noten haben einen hohlen Kopf und keinen Hals. Hier sind die Köpfe gefüllt." },
          { wert: 2, hinweis: "Halbe Noten haben einen hohlen Kopf. Hier sind die Köpfe gefüllt." },
        ]
      : [
          { wert: 8, hinweis: "Bei Achtelnoten liegt nur ein Balken. Zähle noch einmal, wie viele Balken hier übereinander liegen." },
          { wert: 4, hinweis: "Viertelnoten haben keinen Balken. Hier verbinden Balken die Hälse." },
          { wert: 2, hinweis: "Halbe Noten haben einen hohlen Kopf. Hier sind die Köpfe gefüllt." },
        ];
  const falsche: Omit<Option, "id">[] = andere.map((a) => ({ text: gross(PLURAL[a.wert]), hinweis: a.hinweis, fehlercode: "wert-verwechselt" }));
  const { optionen, richtig } = mischeOptionen(z, { text: gross(ziel) }, falsche);
  return {
    id: NOTENWERT_ID,
    seed,
    format: "S",
    ...kopf(WERTE),
    titel: "Notenwerte erkennen",
    auftrag: "Wie heißen diese Noten?",
    tipps: [
      "Mehrere kurze Noten hängen oft an einem Balken statt an einzelnen Fähnchen.",
      "Jedes Fähnchen wird zu einem Balken. Zähle, wie viele Balken übereinander liegen.",
      "Jeder Balken zählt wie ein Fähnchen. Ein Fähnchen macht aus der Viertelnote eine Achtelnote.",
    ],
    erklaerung: `Jede Note hängt an ${wert === 8 ? "einem einfachen Balken" : "zwei Balken übereinander"}. Es sind ${ziel}.`,
    reiz: { art: "rhythmus", elemente },
    optionen,
    richtig,
  };
}

function notenwertAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  if (stufe >= 2 && z.next() < 0.25) return balkenAufgabe(z, seed, stufe);
  const pool = wertePool(stufe, false);
  const ziel = z.pick(pool);
  const namenGesucht = z.next() < 0.5;
  const falsche: Omit<Option, "id">[] = notenAblenker(z, pool, ziel).map((e) => ({
    ...(namenGesucht ? { text: gross(wertName(e)) } : { text: formText(e), anzeige: einzeln(e) }),
    hinweis: notenUnterschied(e, ziel, !namenGesucht),
    fehlercode: "wert-verwechselt",
  }));
  const { optionen, richtig } = mischeOptionen(z, namenGesucht ? { text: gross(wertName(ziel)) } : { text: formText(ziel), anzeige: einzeln(ziel) }, falsche);
  return {
    id: NOTENWERT_ID,
    seed,
    format: "S",
    ...kopf(WERTE),
    titel: "Notenwerte erkennen",
    auftrag: namenGesucht ? "Wie heißt diese Note?" : `Welches Zeichen ist ${mitArtikel(ziel)}?`,
    tipps:
      stufe === 1
        ? [
            "Schau zuerst auf den Notenkopf: Ist er hohl oder gefüllt?",
            "Ein hohler Kopf ohne Hals gehört zur ganzen Note, ein hohler Kopf mit Hals zur halben Note.",
            "Ein gefüllter Kopf mit Hals ist eine Viertelnote.",
          ]
        : stufe === 2
          ? [
              "Achte auf den Notenkopf und den Hals: Ist der Kopf hohl oder gefüllt? Hat die Note einen Hals?",
              "Jedes Fähnchen am Hals halbiert die Dauer: Mit einem Fähnchen wird aus der Viertelnote eine Achtelnote. Mehrere Achtel hängen oft an einem Balken.",
              "Hohl ohne Hals: ganze Note. Hohl mit Hals: halbe Note. Gefüllt mit Hals: Viertelnote. Gefüllt mit Fähnchen: Achtelnote.",
            ]
          : [
              "Achte auf Kopf, Hals, Fähnchen und Punkt.",
              "Jedes Fähnchen halbiert die Dauer: ein Fähnchen ist eine Achtelnote, zwei Fähnchen eine Sechzehntelnote. Mehrere Noten hängen oft an einem Balken.",
              "Ein Punkt hinter der Note verlängert sie um die Hälfte. Eine halbe Note mit Punkt ist eine punktierte halbe Note.",
            ],
    erklaerung: `${gross(mitArtikel(ziel))} erkennst du so: ${merkmal(ziel)}.`,
    ...(namenGesucht ? { reiz: einzeln(ziel) } : {}),
    optionen,
    richtig,
  };
}

function pauseAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const pool = wertePool(stufe, true);
  const ziel = z.pick(pool);
  const namenGesucht = z.next() < 0.5;
  const nachbarn = pool.filter((e) => e !== ziel);
  let falscheElemente: RhythmusElement[];
  if (namenGesucht) {
    // nur Pausen als Optionen. Ist eine Balken-Pause gesucht, stehen ganze und halbe immer zusammen; sonst stehen alle anderen
    // Zickzack- und Häkchen-Pausen da (Achtel- und Sechzehntelpause immer gemeinsam), aufgefüllt mit Balken-Pausen
    const ganzHalb = nachbarn.filter((e) => e.wert <= 2);
    const uebrige = nachbarn.filter((e) => e.wert > 2);
    if (ziel.wert <= 2) falscheElemente = [...ganzHalb, ...z.auswahl(uebrige, 3 - ganzHalb.length)];
    else if (uebrige.length >= 3) falscheElemente = z.auswahl(uebrige, 3);
    else if (nachbarn.length <= 3) falscheElemente = [...ganzHalb, ...uebrige];
    else falscheElemente = [...uebrige, ...z.auswahl(ganzHalb, 3 - uebrige.length)];
  } else {
    // Bilder: dazu die Note gleichen Werts (Note und Pause verwechselt)
    falscheElemente = [...z.auswahl(nachbarn, Math.min(2, nachbarn.length)), { wert: ziel.wert }];
  }
  const falsche: Omit<Option, "id">[] = falscheElemente.map((e) => ({
    ...(namenGesucht ? { text: gross(wertName(e)) } : { text: formText(e), anzeige: einzeln(e) }),
    hinweis: e.pause
      ? namenGesucht
        ? `${gross(wertName(e))}: ${merkmal(e)}. Vergleiche mit dem Zeichen im Bild.`
        : `Dieses Zeichen ist ${mitArtikel(e)} (${merkmal(e)}). Gesucht ist eine andere Pause.`
      : "Das ist eine Note, keine Pause. Eine Pause hat keinen Notenkopf.",
    fehlercode: e.pause ? "pause-verwechselt" : "note-statt-pause",
  }));
  const { optionen, richtig } = mischeOptionen(z, namenGesucht ? { text: gross(wertName(ziel)) } : { text: formText(ziel), anzeige: einzeln(ziel) }, falsche);
  return {
    id: PAUSE_ID,
    seed,
    format: "S",
    ...kopf(WERTE),
    titel: "Pausen erkennen",
    auftrag: namenGesucht ? "Wie heißt diese Pause?" : `Welches Zeichen ist ${mitArtikel(ziel)}?`,
    tipps: [
      "Schau, wo das Zeichen an der Linie liegt und welche Form es hat.",
      ziel.wert <= 2
        ? "Die ganze Pause hängt unter der Linie, die halbe Pause sitzt auf der Linie. Beide sehen aus wie ein kleiner Balken."
        : "Diese Pause ist kein kleiner Balken. Achte auf ihre Form und darauf, ob sie Häkchen hat.",
      ziel.wert <= 2
        ? "Schau, ob der Balken unter oder auf der Linie liegt. Die ganze Pause schweigt vier Zählzeiten lang, die halbe zwei."
        : ziel.wert === 4
          ? "Diese Pause schweigt eine Zählzeit lang, so lange wie eine Viertelnote dauert."
          : "Häkchen zählen wie Fähnchen: Ein Häkchen halbiert die Dauer der Viertelpause, zwei Häkchen halbieren sie noch einmal.",
    ],
    erklaerung: `${gross(mitArtikel(ziel))} erkennst du so: ${merkmal(ziel)}.`,
    ...(namenGesucht ? { reiz: einzeln(ziel) } : {}),
    optionen,
    richtig,
  };
}

// ---- Zuordnen: Zeichen und Namen, Note und Pause

const NOTENWERT_Z_ID = "mu5-notenwert-zuordnen";

function notenwertZuordnenAufgabe(seed: number, stufe: Level): AufgabeZ {
  const z = zufall(seed);
  const werte: Wert[] = stufe === 1 ? [1, 2, 4] : stufe === 2 ? [1, 2, 4, 8] : [1, 2, 4, 8, 16];
  const alle: RhythmusElement[] = [
    ...werte.flatMap((wert) => [{ wert } as RhythmusElement, { wert, pause: true } as RhythmusElement]),
    ...(stufe === 3 ? [{ wert: 2, punkt: true } as RhythmusElement, { wert: 4, punkt: true } as RhythmusElement] : []),
  ];
  const gewaehlt = z.auswahl(alle, stufe === 1 ? 3 : 4);
  const name = (e: RhythmusElement) => gross(wertName(e));
  const paare: PaarEntwurf[] = gewaehlt.map((e) => ({
    links: { anzeige: einzeln(e), text: gross(merkmal(e)) },
    rechts: { anzeige: textAnzeige(name(e)), text: name(e) },
  }));
  // Stufe 1: ein Name bleibt übrig. Bei drei Paaren ohne Rest gäbe es nur zwei mögliche Anordnungen (kein Paar steht auf gleicher Höhe)
  const uebrig = stufe === 1 ? z.auswahl(alle.filter((e) => !gewaehlt.includes(e)), 1) : [];
  const karten = bauePaare(z, paare, uebrig.map((e) => ({ anzeige: textAnzeige(name(e)), text: name(e) })));
  const linkeId = (e: RhythmusElement) => karten.links[gewaehlt.indexOf(e)].id;
  const rechteId = (e: RhythmusElement) => karten.rechts.find((k) => k.text === name(e))!.id;
  const falsch: FalschPaar[] = [];
  for (const l of gewaehlt) for (const r of [...gewaehlt, ...uebrig]) {
    if (l === r) continue;
    if (!!l.pause !== !!r.pause) {
      falsch.push({
        links: linkeId(l),
        rechts: rechteId(r),
        fehlercode: "note-statt-pause",
        hinweis: l.pause ? `Dieses Zeichen hat keinen Notenkopf. ${gross(mitArtikel(r))} hat einen.` : `Dieses Zeichen hat einen Notenkopf. ${gross(mitArtikel(r))} hat keinen.`,
      });
    } else if (!l.pause) {
      falsch.push({ links: linkeId(l), rechts: rechteId(r), fehlercode: "wert-verwechselt", hinweis: notenUnterschied(r, l, false).replace(/die gezeigte Note/g, "die Note links").replace(/der gezeigten Note/g, "der Note links") });
    } else {
      falsch.push({ links: linkeId(l), rechts: rechteId(r), fehlercode: "pause-verwechselt", hinweis: `Dieses Zeichen ist ${MERKMAL_PAUSE[l.wert]}. Prüfe, ob ${mitArtikel(r)} so aussieht.` });
    }
  }
  return {
    id: NOTENWERT_Z_ID,
    seed,
    format: "Z",
    ...kopf(WERTE),
    titel: "Noten und Pausen zuordnen",
    auftrag: stufe === 1 ? "Ordne jedem Zeichen seinen Namen zu. Ein Name bleibt übrig." : "Ordne jedem Zeichen seinen Namen zu.",
    tipps: [
      "Schau zuerst, ob das Zeichen eine Note oder eine Pause ist. Nur eine Note hat einen Kopf, das ist der Kreis. Der Hals ist der Strich daran.",
      stufe === 1
        ? "Bei Noten zählt der Kopf: hohl oder gefüllt, mit Hals oder ohne. Bei Pausen zählt, wo das Zeichen an der Linie liegt und welche Form es hat."
        : "Bei Noten zählen Kopf, Hals und Fähnchen. Bei Pausen zählen die Lage an der Linie und die Häkchen.",
      stufe === 1 ? "Ordne zuerst die Zeichen zu, bei denen du dir sicher bist. Ein Name passt zu keinem Zeichen." : "Ordne zuerst die Zeichen zu, bei denen du dir sicher bist. Der Rest ergibt sich.",
    ],
    erklaerung: gewaehlt.map((e) => `${gross(mitArtikel(e))}: ${merkmal(e)}.`).join(" "),
    ...karten,
    koepfe: ["Zeichen", "Name"],
    falsch,
    hinweise: Object.fromEntries(
      gewaehlt.map((e) => [linkeId(e), e.pause ? (e.wert <= 2 ? "Das ist eine Pause. Achte darauf, wo das Zeichen an der Linie liegt." : e.wert === 4 ? "Das ist eine Pause. Achte auf die Form des Zeichens." : "Das ist eine Pause. Achte auf den schrägen Strich und seine Häkchen.") : e.punkt ? "Das ist eine Note mit Punkt. Achte auf Kopf, Hals und Fähnchen, und denk an den Punkt." : "Das ist eine Note. Achte auf den Kopf (hohl oder gefüllt), den Hals und die Fähnchen."]),
    ),
  };
}

const NOTE_PAUSE_Z_ID = "mu5-note-pause-zuordnen";

function notePauseZuordnenAufgabe(seed: number, stufe: Level): AufgabeZ {
  const z = zufall(seed);
  const werte: Wert[] = stufe === 1 ? z.auswahl([1, 2, 4, 8] as Wert[], 3) : z.auswahl([1, 2, 4, 8, 16] as Wert[], 4);
  // Stufe 1: mal stehen links nur Noten oder nur Pausen, mal gemischt. Ab Stufe 2 immer gemischt: Wer die Art übersieht, verbindet zwei Noten
  const gemischt = stufe >= 2 || z.next() < 0.5;
  const alleNoten = z.next() < 0.5;
  let noteLinks: boolean[] = werte.map(() => (gemischt ? z.next() < 0.5 : alleNoten));
  // Gemischt heißt: Noten und Pausen stehen auf beiden Seiten
  if (gemischt && noteLinks.every((n) => n === noteLinks[0])) {
    const kippen = z.int(0, werte.length - 1);
    noteLinks = noteLinks.map((n, i) => (i === kippen ? !n : n));
  }
  const element = (wert: Wert, pause: boolean): RhythmusElement => (pause ? { wert, pause: true } : { wert });
  const linksE = (i: number) => element(werte[i], !noteLinks[i]);
  const rechtsE = (i: number) => element(werte[i], noteLinks[i]);
  const bild = (e: RhythmusElement) => ({ anzeige: einzeln(e), text: gross(merkmal(e)) });
  const paare: PaarEntwurf[] = werte.map((_, i) => ({ links: bild(linksE(i)), rechts: bild(rechtsE(i)) }));
  // Stufe 1 und 3: eine Karte bleibt übrig. Bei drei Paaren ohne Rest gäbe es nur zwei mögliche Anordnungen (kein Paar auf gleicher Höhe).
  // Stehen links nur Noten (oder nur Pausen), ist die übrige Karte von derselben Art wie die rechten, sonst fiele sie sofort heraus
  const uebrig: RhythmusElement[] =
    stufe === 3
      ? z.auswahl(([1, 2, 4, 8, 16] as Wert[]).filter((w) => !werte.includes(w)), 1).map((w) => element(w, z.next() < 0.5))
      : stufe === 1
        ? ([1, 2, 4, 8] as Wert[]).filter((w) => !werte.includes(w)).map((w) => element(w, gemischt ? z.next() < 0.5 : alleNoten))
        : [];
  const karten = bauePaare(z, paare, uebrig.map(bild));
  const rechtsAlle = [...werte.map((_, i) => rechtsE(i)), ...uebrig];
  const rechteId = (e: RhythmusElement) => karten.rechts.find((k) => k.text === gross(merkmal(e)))!.id;
  const falsch: FalschPaar[] = [];
  werte.forEach((_, i) => {
    const l = linksE(i);
    for (const r of rechtsAlle) {
      if (gleichesZeichen(r, rechtsE(i))) continue;
      const gleicheArt = !!l.pause === !!r.pause;
      falsch.push({
        links: karten.links[i].id,
        rechts: rechteId(r),
        fehlercode: gleicheArt ? "note-statt-pause" : "wert-verwechselt",
        hinweis: gleicheArt
          ? l.pause
            ? "Du hast zwei Pausen verbunden. Zu einer Pause gehört hier eine Note, die genauso lange dauert."
            : "Du hast zwei Noten verbunden. Zu einer Note gehört hier eine Pause, die genauso lange dauert."
          : `Die gewählte Karte dauert ${zaehlzeiten(dauer(r))}. Prüfe, ob das Zeichen links genauso lange dauert.`,
      });
    }
  });
  const art = gemischt ? "" : alleNoten ? "Note" : "Pause";
  return {
    id: NOTE_PAUSE_Z_ID,
    seed,
    format: "Z",
    ...kopf(WERTE),
    titel: "Note und Pause zuordnen",
    auftrag:
      (gemischt
        ? "Ordne jedem Zeichen das Zeichen zu, das genauso lange dauert. Zu einer Note gehört eine Pause, zu einer Pause eine Note."
        : alleNoten
          ? "Ordne jeder Note die Pause zu, die genauso lange dauert."
          : "Ordne jeder Pause die Note zu, die genauso lange dauert.") + (stufe !== 2 ? " Eine Karte bleibt übrig." : ""),
    tipps: [
      gemischt ? "Schau bei jedem Zeichen zuerst, ob es eine Note oder eine Pause ist, und überlege dann, wie lange es dauert." : "Überlege bei jedem Zeichen, wie lange es dauert.",
      `Eine Zählzeit ist eine Viertel. Eine ganze Note oder Pause dauert vier Zählzeiten, eine halbe zwei, eine Viertel eine, eine Achtel eine halbe${stufe >= 2 ? ", eine Sechzehntel eine viertel Zählzeit" : ""}.`,
      stufe !== 2 ? "Ordne zuerst das längste Zeichen zu, dann das nächstkürzere. Zum Schluss bleibt eine Karte übrig." : "Ordne zuerst das längste Zeichen zu, dann das nächstkürzere. Eine Pause dauert so lange wie die Note mit dem gleichen Namen.",
    ],
    erklaerung: werte.map((w) => `${gross(wertName(element(w, false)))} und ${wertName(element(w, true))} dauern gleich lang.`).join(" "),
    ...karten,
    koepfe: gemischt ? ["Zeichen", "Gleich lang"] : art === "Note" ? ["Note", "Pause"] : ["Pause", "Note"],
    falsch,
    hinweise: Object.fromEntries(werte.map((_, i) => [karten.links[i].id, "Die Karte, die du gewählt hast, dauert eine andere Zeit. Überlege bei diesem Zeichen noch einmal, wie viele Zählzeiten es dauert."])),
  };
}

// ---- Notenwerte vergleichen

const VERGLEICH_ID = "mu5-notenwerte-vergleichen";

const VERGLEICHE: Record<Level, readonly [RhythmusElement, Wert][]> = {
  1: [[{ wert: 1 }, 2], [{ wert: 1 }, 4], [{ wert: 2 }, 4]],
  2: [[{ wert: 1 }, 2], [{ wert: 1 }, 4], [{ wert: 2 }, 4], [{ wert: 1 }, 8], [{ wert: 2 }, 8], [{ wert: 4 }, 8]],
  3: [[{ wert: 2, punkt: true }, 4], [{ wert: 4, punkt: true }, 8], [{ wert: 2, punkt: true }, 8], [{ wert: 4 }, 16], [{ wert: 2 }, 16], [{ wert: 1 }, 8], [{ wert: 8 }, 16]],
};

/** Ein Beispiel für „doppelt so lang“, das nicht die gefragte Umrechnung ist */
function beispielPaar(gross_: RhythmusElement, klein: Wert, stufe: Level): string {
  const bsp: [Wert, Wert, string][] = [[1, 2, "In eine ganze Note passen zwei halbe Noten."], [2, 4, "In eine halbe Note passen zwei Viertelnoten."], ...(stufe >= 2 ? [[4, 8, "In eine Viertelnote passen zwei Achtelnoten."] as [Wert, Wert, string]] : [])];
  return (bsp.find(([g, k]) => !(g === gross_.wert && k === klein)) ?? bsp[0])[2];
}

/** Ablenker zu Form A: verdoppelt, halbiert, vervierfacht, geviertelt, dazu 3 und 6 als verzählte Anzahlen (bei jeder Lösung, nicht nur bei einer) */
function vergleichKandidaten(gross_: RhythmusElement, anzahl: number): { n: number; fehlercode: string }[] {
  const drittel = anzahl / 3;
  const kandidaten = gross_.punkt
    ? [
        { n: drittel * 2, fehlercode: "punkt-vergessen" },
        { n: drittel * 4, fehlercode: "punkt-doppelt" },
        { n: anzahl * 2, fehlercode: "dauer-verdoppelt" },
        { n: drittel, fehlercode: "falsch-gezaehlt" },
        { n: drittel * 5, fehlercode: "falsch-gezaehlt" },
      ]
    : [
        { n: anzahl * 2, fehlercode: "dauer-verdoppelt" },
        { n: anzahl / 2, fehlercode: "dauer-halbiert" },
        { n: anzahl * 4, fehlercode: "dauer-vervierfacht" },
        { n: anzahl / 4, fehlercode: "dauer-halbiert" },
        { n: 3, fehlercode: "falsch-gezaehlt" },
        { n: 6, fehlercode: "falsch-gezaehlt" },
      ];
  return kandidaten.filter((a, i, alle) => Number.isInteger(a.n) && a.n >= 1 && a.n <= 16 && a.n !== anzahl && alle.findIndex((x) => x.n === a.n) === i);
}

/**
 * Stufe 1, Form A mit zwei Noten zusammen: Sonst wäre die Lösung auf Stufe 1 immer 2 oder 4 (nur ganze, halbe und Viertel),
 * und ein Kind könnte unter den Zahlen einfach 2 oder 4 suchen. So sind auch 3, 5 und 6 Lösungen.
 */
const GRUPPEN: Record<Level, readonly [readonly [RhythmusElement, RhythmusElement], Wert][]> = {
  1: [[[{ wert: 1 }, { wert: 2 }], 4], [[{ wert: 2 }, { wert: 4 }], 4], [[{ wert: 1 }, { wert: 4 }], 4], [[{ wert: 1 }, { wert: 2 }], 2]],
  2: [],
  3: [],
};

/** Ablenker zu zwei Noten zusammen: nur eine der Noten umgerechnet, die Noten gezählt, verzählt, verdoppelt */
function gruppenKandidaten(teile: readonly [RhythmusElement, RhythmusElement], klein: Wert): { n: number; fehlercode: string; art: "eine" | "gezaehlt" | "summe" }[] {
  const [a1, a2] = teile.map((e) => dauer(e) / (16 / klein));
  const summe = a1 + a2;
  const kandidaten = [
    { n: a1, fehlercode: "falsch-gezaehlt", art: "eine" as const },
    { n: a2, fehlercode: "falsch-gezaehlt", art: "eine" as const },
    { n: 2, fehlercode: "falsch-gezaehlt", art: "gezaehlt" as const },
    { n: summe + 1, fehlercode: "falsch-gezaehlt", art: "summe" as const },
    { n: summe - 1, fehlercode: "falsch-gezaehlt", art: "summe" as const },
    { n: summe * 2, fehlercode: "dauer-verdoppelt", art: "summe" as const },
    { n: summe + 2, fehlercode: "falsch-gezaehlt", art: "summe" as const },
  ];
  return kandidaten.filter((a, i, alle) => Number.isInteger(a.n) && a.n >= 1 && a.n <= 16 && a.n !== summe && alle.findIndex((x) => x.n === a.n) === i);
}

/** „eine Viertelnote“, „3 Viertelnoten“ */
const anzahlText = (n: number, klein: Wert) => (n === 1 ? `eine ${wertName({ wert: klein })}` : `${n} ${PLURAL[klein]}`);

/** Form A: Wie viele kleine Noten dauern so lange wie eine große (auf Stufe 1 auch: wie zwei Noten zusammen)? */
function vergleichA(z: Zufall, seed: number, stufe: Level): AufgabeS {
  // Die Lösung soll an jeder Stelle der Zahlenreihe stehen können: erst die Stelle wählen, dann ein passendes Paar und Ablenker darunter und darüber
  const paare = [
    ...VERGLEICHE[stufe].map(([g, k]) => {
      const anzahl = dauer(g) / (16 / k);
      const kand = vergleichKandidaten(g, anzahl);
      return { g, teile: null, k, anzahl, unten: kand.filter((a) => a.n < anzahl), oben: kand.filter((a) => a.n > anzahl) };
    }),
    ...GRUPPEN[stufe].map(([teile, k]) => {
      const anzahl = (dauer(teile[0]) + dauer(teile[1])) / (16 / k);
      const kand = gruppenKandidaten(teile, k);
      return { g: teile[0], teile, k, anzahl, unten: kand.filter((a) => a.n < anzahl), oben: kand.filter((a) => a.n > anzahl) };
    }),
  ];
  const geht = (p: (typeof paare)[number], r: number) => p.unten.length >= r && p.oben.length >= 3 - r;
  const stelle = z.pick([0, 1, 2, 3].filter((r) => paare.some((p) => geht(p, r))));
  const { g: gross_, teile, k: klein, anzahl, unten, oben } = z.pick(paare.filter((p) => geht(p, stelle)));
  const gewaehlt = [...z.auswahl<{ n: number; fehlercode: string; art?: string }>(unten, stelle), ...z.auswahl<{ n: number; fehlercode: string; art?: string }>(oben, 3 - stelle)];
  if (teile) return vergleichGruppe(z, seed, stufe, teile, klein, anzahl, gewaehlt);
  const falsche: Omit<Option, "id">[] = gewaehlt.map((a) => ({
    text: String(a.n),
    hinweis: gross_.punkt
      ? `Mit der Anzahl ${a.n} stimmt die Länge nicht. Überlege, wie sich der Punkt auf die Dauer auswirkt.`
      : a.n === 1
        ? `Eine einzige ${wertName({ wert: klein })} ist zu wenig. Gehe von ${mitDer(gross_)} Schritt für Schritt zu den kleineren Noten und verdopple jedes Mal die Anzahl.`
        : // ohne „zu wenige/zu viele“: Bliebe in dieser Richtung nur eine Zahl übrig, verriete der Hinweis die Lösung
          `Mit ${a.n} ${PLURAL[klein]} stimmt die Länge nicht. Gehe von ${mitDer(gross_)} Schritt für Schritt zu den kleineren Noten und verdopple jedes Mal die Anzahl.`,
    fehlercode: a.fehlercode,
  }));
  const { optionen, richtig } = mischeOptionen(z, { text: String(anzahl) }, falsche);
  const ganzeZahl = (n: number) => (n === 1 ? "eine" : String(n));
  return {
    id: VERGLEICH_ID,
    seed,
    format: "S",
    ...kopf(WERTE),
    titel: "Notenwerte vergleichen",
    auftrag: `Wie viele ${PLURAL[klein]} dauern so lange wie ${mitArtikel(gross_)}?`,
    tipps: [
      `Vergleiche die Notenwerte der Reihe nach: ${stufe === 1 ? "ganze, halbe, Viertel" : stufe === 2 ? "ganze, halbe, Viertel, Achtel" : "ganze, halbe, Viertel, Achtel, Sechzehntel"}.`,
      `Jede Note ist doppelt so lang wie die nächstkleinere: ${beispielPaar(gross_, klein, stufe)}`,
      gross_.punkt ? "Der Punkt verlängert die Note um die Hälfte: Rechne erst ohne Punkt, dann nimm die Hälfte dazu." : "Gehe vom großen Notenwert nach unten und verdopple jedes Mal die Anzahl.",
    ],
    erklaerung: gross_.punkt
      ? `${gross(mitArtikel({ wert: gross_.wert }))} dauert so lange wie ${ganzeZahl((anzahl / 3) * 2)} ${PLURAL[klein]}. Der Punkt verlängert um die Hälfte, also sind es ${anzahl}.`
      : `Jeder Notenwert dauert doppelt so lange wie der nächstkleinere. ${gross(mitArtikel(gross_))} dauert so lange wie ${anzahl} ${PLURAL[klein]}.`,
    reiz: einzeln(gross_),
    optionen,
    richtig,
  };
}

/** Form A mit zwei Noten zusammen (Stufe 1): Wie viele kleine Noten dauern so lange wie beide zusammen? */
function vergleichGruppe(
  z: Zufall,
  seed: number,
  stufe: Level,
  teile: readonly [RhythmusElement, RhythmusElement],
  klein: Wert,
  anzahl: number,
  gewaehlt: readonly { n: number; fehlercode: string; art?: string }[],
): AufgabeS {
  const [e1, e2] = teile;
  const [a1, a2] = teile.map((e) => dauer(e) / (16 / klein));
  const umrechnen = `Rechne jede der beiden Noten einzeln in ${PLURAL[klein]} um und zähle zusammen.`;
  const falsche: Omit<Option, "id">[] = gewaehlt.map((a) => ({
    text: String(a.n),
    hinweis:
      a.art === "eine"
        ? `Das passt nur zu einer der beiden Noten. Rechne auch die andere in ${PLURAL[klein]} um und zähle zusammen.`
        : a.art === "gezaehlt"
          ? `Du hast die Noten gezählt, nicht ihre Dauer. ${umrechnen}`
          : a.n === 1
            ? `Eine einzige ${wertName({ wert: klein })} ist zu wenig. ${umrechnen}`
            : `Mit ${a.n} ${PLURAL[klein]} stimmt die Summe nicht. ${umrechnen}`,
    fehlercode: a.fehlercode,
  }));
  const { optionen, richtig } = mischeOptionen(z, { text: String(anzahl) }, falsche);
  return {
    id: VERGLEICH_ID,
    seed,
    format: "S",
    ...kopf(WERTE),
    titel: "Notenwerte vergleichen",
    auftrag: `Wie viele ${PLURAL[klein]} dauern so lange wie ${mitArtikel(e1)} und ${mitArtikel(e2)} zusammen?`,
    tipps: [
      `Rechne jede der beiden Noten einzeln in ${PLURAL[klein]} um.`,
      `Jede Note ist doppelt so lang wie die nächstkleinere: ${beispielPaar(e1, klein, stufe)}`,
      "Zähle die beiden Anzahlen zusammen.",
    ],
    erklaerung: `${gross(mitArtikel(e1))} dauert so lange wie ${anzahlText(a1, klein)}, ${mitArtikel(e2)} so lange wie ${anzahlText(a2, klein)}. Zusammen sind das ${anzahl} ${PLURAL[klein]}.`,
    reiz: { art: "rhythmus", elemente: [{ ...e1 }, { ...e2 }] },
    optionen,
    richtig,
  };
}

/** Form B: Mehrere gleiche kleine Noten sind gezeigt, welche einzelne Note dauert so lange? */
const REIHEN: Record<Level, readonly { ziel: RhythmusElement; teil: RhythmusElement; anzahl: number }[]> = {
  1: [
    { ziel: { wert: 1 }, teil: { wert: 2 }, anzahl: 2 },
    { ziel: { wert: 1 }, teil: { wert: 4 }, anzahl: 4 },
    { ziel: { wert: 2 }, teil: { wert: 4 }, anzahl: 2 },
  ],
  2: [
    { ziel: { wert: 1 }, teil: { wert: 4 }, anzahl: 4 },
    { ziel: { wert: 2 }, teil: { wert: 4 }, anzahl: 2 },
    { ziel: { wert: 2 }, teil: { wert: 8 }, anzahl: 4 },
    { ziel: { wert: 4 }, teil: { wert: 8 }, anzahl: 2 },
  ],
  3: [
    { ziel: { wert: 2 }, teil: { wert: 8 }, anzahl: 4 },
    { ziel: { wert: 4 }, teil: { wert: 16 }, anzahl: 4 },
    { ziel: { wert: 2, punkt: true }, teil: { wert: 4 }, anzahl: 3 },
    { ziel: { wert: 4, punkt: true }, teil: { wert: 8 }, anzahl: 3 },
    { ziel: { wert: 2, punkt: true }, teil: { wert: 8 }, anzahl: 6 },
    { ziel: { wert: 4 }, teil: { wert: 8 }, anzahl: 2 },
  ],
};

/**
 * Stufe 1 umgekehrt: Eine Note ist gezeigt, gesucht ist die Note, die zweimal gespielt so lange dauert (nicht viermal: das
 * ginge nur mit ganzer Note und Viertelnote, „viermal“ verriete dann die Viertelnote). Mit nur
 * ganzen, halben und Viertelnoten wäre die Viertelnote in Form B sonst nie die Lösung (ein toter Ablenker), und die ganze Note
 * wäre es meistens.
 */
const REIHEN_UMGEKEHRT: readonly { ziel: RhythmusElement; teil: RhythmusElement; anzahl: number }[] = [
  { ziel: { wert: 1 }, teil: { wert: 2 }, anzahl: 2 },
  { ziel: { wert: 2 }, teil: { wert: 4 }, anzahl: 2 },
];

/** Ablenker um die Lösung herum: erst die Stelle der Lösung in der Reihe nach Dauer wählen, dann die nächsten kürzeren und längeren Werte */
function ablenkerUm(z: Zufall, pool: readonly RhythmusElement[], loesung: RhythmusElement, anzahl: number): RhythmusElement[] {
  const d = dauer(loesung);
  const naeher = (a: RhythmusElement, b: RhythmusElement) => Math.abs(Math.log2(dauer(a) / d)) - Math.abs(Math.log2(dauer(b) / d));
  const kuerzer = pool.filter((e) => !gleichesZeichen(e, loesung) && dauer(e) < d).sort(naeher);
  const laenger = pool.filter((e) => !gleichesZeichen(e, loesung) && dauer(e) > d).sort(naeher);
  const stellen = Array.from({ length: anzahl + 1 }, (_, i) => i).filter((u) => kuerzer.length >= u && laenger.length >= anzahl - u);
  const unten = stellen.length > 0 ? z.pick(stellen) : Math.min(anzahl, kuerzer.length);
  return [...kuerzer.slice(0, unten), ...laenger.slice(0, anzahl - unten)];
}

function vergleichB(z: Zufall, seed: number, stufe: Level): AufgabeS {
  // Stufe 1: erst die Lösung (ganze, halbe oder Viertelnote je gleich oft), dann eine passende Folge oder die umgekehrte Frage
  const loesungWert = stufe === 1 ? z.pick<Wert>([1, 2, 4]) : null;
  const umgekehrt = loesungWert === 4 || (loesungWert === 2 && z.next() < 0.5);
  // Ab Stufe 2 ebenso erst die Lösung, jede gleich oft (sonst wäre die Lösung meist die halbe bzw. punktierte halbe Note)
  const zielKey = (e: RhythmusElement) => `${e.wert}${e.punkt ? "." : ""}`;
  const zielWahl = loesungWert === null ? z.pick([...new Set(REIHEN[stufe].map((r) => zielKey(r.ziel)))]) : null;
  const kandidaten = umgekehrt
    ? REIHEN_UMGEKEHRT.filter((r) => r.teil.wert === loesungWert)
    : REIHEN[stufe].filter((r) => (zielWahl === null ? r.ziel.wert === loesungWert : zielKey(r.ziel) === zielWahl));
  const { ziel, teil, anzahl } = z.pick(kandidaten);
  const loesung = umgekehrt ? teil : ziel;
  const gesamt = dauer(ziel);
  const pool = wertePool(stufe, false);
  const falscheE = ablenkerUm(z, pool, loesung, stufe === 1 ? 2 : 3);
  const malWort = anzahl === 2 ? "zweimal" : "viermal";
  const falsche: Omit<Option, "id">[] = falscheE.map((e) => ({
    text: gross(wertName(e)),
    anzeige: einzeln(e),
    hinweis: umgekehrt
      ? `${gross(malWort)} ${mitArtikel(e)} dauert ${zaehlzeiten(anzahl * dauer(e))}, die gezeigte Note dauert anders lang. Teile die Zählzeiten der gezeigten Note durch ${anzahl}.`
      : `${gross(mitArtikel(e))} dauert ${zaehlzeiten(dauer(e))}, die gezeigten Noten zusammen dauern anders lang. Zähle ihre Zählzeiten noch einmal zusammen.`,
    fehlercode: "wert-verwechselt",
  }));
  const { optionen, richtig } = mischeOptionen(z, { text: gross(wertName(loesung)), anzeige: einzeln(loesung) }, falsche);
  return {
    id: VERGLEICH_ID,
    seed,
    format: "S",
    ...kopf(WERTE),
    titel: "Notenwerte vergleichen",
    auftrag: umgekehrt ? `Welche Note musst du ${malWort} spielen, damit es so lange dauert wie diese Note?` : "Welche einzelne Note dauert so lange wie diese Noten zusammen?",
    tipps: umgekehrt
      ? [
          "Überlege zuerst, wie viele Zählzeiten die gezeigte Note dauert.",
          "Eine ganze Note dauert 4 Zählzeiten, eine halbe 2, eine Viertelnote 1.",
          `Teile die Zählzeiten der gezeigten Note durch ${anzahl} und suche die Note mit dieser Dauer.`,
        ]
      : [
          stufe === 1 ? "Rechne aus, wie viele Zählzeiten die gezeigten Noten zusammen dauern: Eine Viertelnote zählt 1, eine halbe Note 2." : "Rechne aus, wie viele Zählzeiten die gezeigten Noten zusammen dauern: Viertel zählt 1, Achtel zählt eine halbe.",
          "Eine ganze Note dauert 4 Zählzeiten, eine halbe 2, eine Viertelnote 1.",
          stufe === 3 ? "Ein Punkt verlängert die Note um die Hälfte: Rechne erst ohne Punkt, dann nimm die Hälfte dazu." : "Suche die Note, die genauso viele Zählzeiten dauert wie alle gezeigten zusammen.",
        ],
    erklaerung: umgekehrt
      ? `${gross(mitArtikel(ziel))} dauert ${zaehlzeiten(gesamt)}. ${gross(malWort)} ${mitArtikel(teil)} dauert genauso lange.`
      : `${anzahl} ${PLURAL[teil.wert]} dauern zusammen so lange wie ${mitArtikel(ziel)}.`,
    reiz: umgekehrt ? einzeln(ziel) : { art: "rhythmus", elemente: Array.from({ length: anzahl }, () => ({ ...teil })) },
    optionen,
    richtig,
  };
}

/** Form C: Zwei verschiedene Noten zusammen: Wie viele Achtelnoten dauern so lange? */
function vergleichC(z: Zufall, seed: number, stufe: Level): AufgabeS {
  const pool: RhythmusElement[] = stufe === 2 ? [{ wert: 2 }, { wert: 4 }, { wert: 8 }] : [{ wert: 2 }, { wert: 4 }, { wert: 8 }, { wert: 2, punkt: true }, { wert: 4, punkt: true }];
  const [e1, e2] = z.auswahl(pool, 2);
  const achtel = (e: RhythmusElement) => dauer(e) / 2;
  const summe = achtel(e1) + achtel(e2);
  const groesser = Math.max(achtel(e1), achtel(e2));
  const ohnePunkt = (e: RhythmusElement) => achtel({ ...e, punkt: false });
  const punktVergessen = ohnePunkt(e1) + ohnePunkt(e2);
  const kurz = "Rechne beide Noten in Achtel um und zähle zusammen.";
  const alle = [
    { n: 2, hinweis: `Du hast die Noten gezählt, nicht ihre Dauer. ${kurz}`, fehlercode: "falsch-gezaehlt" },
    { n: groesser, hinweis: `Das ist nur die Dauer einer der beiden Noten, die andere gehört dazu. ${kurz}`, fehlercode: "falsch-gezaehlt" },
    { n: summe * 2, hinweis: `Mit ${summe * 2} stimmt die Summe nicht. ${kurz}`, fehlercode: "dauer-verdoppelt" },
    { n: summe + 1, hinweis: `Mit ${summe + 1} stimmt die Summe nicht. Rechne noch einmal nach, wie viele Achtel jede Note hat.`, fehlercode: "falsch-gezaehlt" },
    { n: summe - 1, hinweis: `Mit ${summe - 1} stimmt die Summe nicht. Rechne noch einmal nach, wie viele Achtel jede Note hat.`, fehlercode: "falsch-gezaehlt" },
    { n: summe + 2, hinweis: `Mit ${summe + 2} stimmt die Summe nicht. Rechne noch einmal nach, wie viele Achtel jede Note hat.`, fehlercode: "falsch-gezaehlt" },
    { n: punktVergessen, hinweis: "Beim Punkt fehlt etwas. Ein Punkt verlängert die Note um die Hälfte.", fehlercode: "punkt-vergessen" },
    { n: summe / 2, hinweis: `Mit ${summe / 2} hast du vermutlich in Vierteln gerechnet. Gefragt sind Achtel.`, fehlercode: "einheit-verwechselt" },
    { n: groesser + 1, hinweis: `Mit ${groesser + 1} stimmt die Summe nicht. ${kurz}`, fehlercode: "falsch-gezaehlt" },
  ];
  // das Doppelte der Lösung kommt nur selten dazu, sonst wäre „die Hälfte der größten Zahl“ ein Trick
  const kandidaten = z.mischen(alle.filter((a) => a.fehlercode !== "dauer-verdoppelt" || z.next() < 0.25));
  const falsche: Omit<Option, "id">[] = kandidaten
    .filter((a, i, vorn) => Number.isInteger(a.n) && a.n >= 1 && a.n !== summe && vorn.findIndex((x) => x.n === a.n) === i)
    .slice(0, 3)
    .map((a) => ({ text: String(a.n), hinweis: a.hinweis, fehlercode: a.fehlercode }));
  const { optionen, richtig } = mischeOptionen(z, { text: String(summe) }, falsche);
  return {
    id: VERGLEICH_ID,
    seed,
    format: "S",
    ...kopf(WERTE),
    titel: "Notenwerte vergleichen",
    auftrag: "Wie viele Achtelnoten dauern so lange wie diese beiden Noten zusammen?",
    tipps: [
      "Rechne jede der beiden Noten in Achtel um.",
      stufe === 3 ? "Eine halbe Note hat 4 Achtel, eine Viertelnote 2. Ein Punkt verlängert die Note um die Hälfte." : "Eine halbe Note hat 4 Achtel, eine Viertelnote 2, eine Achtelnote 1.",
      "Zähle die Achtel der beiden Noten zusammen.",
    ],
    erklaerung: `${gross(mitArtikel(e1))} dauert ${achtel(e1)} Achtel, ${mitArtikel(e2)} dauert ${achtel(e2)} Achtel. Zusammen sind das ${summe} Achtelnoten.`,
    reiz: { art: "rhythmus", elemente: [e1, e2] },
    optionen,
    richtig,
  };
}

function vergleichAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const form = z.pick(stufe === 1 ? ["A", "B"] : ["A", "B", "C"]);
  return form === "A" ? vergleichA(z, seed, stufe) : form === "B" ? vergleichB(z, seed, stufe) : vergleichC(z, seed, stufe);
}

// ---------------------------------------------------------------- 1.3 Taktarten

/** Bausteine eines Takts: Elemente und ihre Dauer in Vierteln */
interface Baustein {
  elemente: RhythmusElement[];
  viertel: number;
}

function bausteine(stufe: Level): Baustein[] {
  const b: Baustein[] = [
    { elemente: [{ wert: 4 }], viertel: 1 },
    { elemente: [{ wert: 4 }], viertel: 1 },
    { elemente: [{ wert: 2 }], viertel: 2 },
  ];
  if (stufe >= 2) b.push({ elemente: [{ wert: 8 }, { wert: 8 }], viertel: 1 }, { elemente: [{ wert: 4, pause: true }], viertel: 1 });
  if (stufe >= 3) b.push({ elemente: [{ wert: 2, punkt: true }], viertel: 3 }, { elemente: [{ wert: 4, punkt: true }, { wert: 8 }], viertel: 2 });
  return b;
}

/**
 * Klingt der Takt wie echte Musik? Höchstens eine Pause und mindestens zwei Noten: drei Viertelpausen in einem Takt
 * schreibt niemand (ein leerer Takt wäre eine Ganztaktpause), ein Takt aus fast nur Pausen ist kein Rhythmus. Eine halbe Pause
 * steht im 4/4 nur auf Zählzeit 1 oder 3 (Sechzehntel 0 oder 8): Auf Zählzeit 2 verdeckte sie die Taktmitte, das gilt als Satzfehler.
 */
const realistisch = (takt: readonly RhythmusElement[], minNoten = 2) =>
  takt.filter((e) => e.pause).length <= 1 && takt.filter((e) => !e.pause).length >= minNoten && halbePauseAufSchwerpunkt(takt);

/** Im 4/4 beginnt jede halbe Pause auf Zählzeit 1 oder 3 (im 3/4 ist Viertel und halbe Pause üblicher Satz) */
function halbePauseAufSchwerpunkt(takt: readonly RhythmusElement[]): boolean {
  if (takt.reduce((s, e) => s + dauer(e), 0) !== 16) return true;
  let pos = 0;
  for (const e of takt) {
    if (e.pause && e.wert === 2 && !e.punkt && pos % 8 !== 0) return false;
    pos += dauer(e);
  }
  return true;
}

/**
 * Ein voller, realistischer Takt mit `viertel` Zählzeiten (nicht nur aus einer einzigen langen Note). `minNoten` 1 erlaubt
 * auch Takte wie halbe Note und Viertelpause (Ende einer Liedzeile).
 */
function fuelleTakt(z: Zufall, viertel: number, stufe: Level, extra: readonly Baustein[] = [], minNoten = 2): RhythmusElement[] {
  const vorrat = [...bausteine(stufe), ...extra];
  for (let versuch = 0; versuch < 50; versuch++) {
    const takt: RhythmusElement[] = [];
    let rest = viertel;
    while (rest > 0) {
      const passt = vorrat.filter((b) => b.viertel <= rest);
      const b = z.pick(passt);
      takt.push(...b.elemente);
      rest -= b.viertel;
    }
    if (realistisch(takt, minNoten)) return takt;
  }
  return Array.from({ length: viertel }, () => ({ wert: 4 as Wert }));
}

/** Keine Pausenkette über den Taktstrich: Endet ein Takt mit einer Pause, beginnt der nächste nicht auch mit einer */
const ohnePausenkette = (elemente: readonly RhythmusElement[]) => elemente.every((e, i) => !(e.pause && elemente[i + 1]?.pause));

/** Ein Takt aus einer einzigen langen Note, falls die Länge dazu passt (halbe, ganze, ab Stufe 3 punktierte halbe) */
const einzelNoteFuer = (viertel: number, stufe: Level): RhythmusElement | null =>
  viertel === 2 ? { wert: 2 } : viertel === 4 ? { wert: 1 } : viertel === 3 && stufe >= 3 ? { wert: 2, punkt: true } : null;

const TAKTARTEN_VIERTEL: readonly Taktart[] = [
  { z: 2, n: 4 },
  { z: 3, n: 4 },
  { z: 4, n: 4 },
];

const TAKTART_ID = "mu5-taktart-bestimmen";
/** Zahl der Takte in der Zeile je Taktart (obere Zahl), gemessen so, dass Zeichenzahl und Zeilenbreite die Taktart kaum verraten */
const TAKTE_JE_TAKTART: Readonly<Record<number, readonly number[]>> = { 2: [3, 4, 5, 6], 3: [3, 4, 5], 4: [2, 3, 4] };

function taktartAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const takt = z.pick(TAKTARTEN_VIERTEL);
  // Manche Takte bestehen nur aus einer Note: halbe im 2/4, ganze im 4/4, punktierte halbe im 3/4 (erst ab Stufe 3)
  const einzelNote = einzelNoteFuer(takt.z, stufe);
  // Zahl der Takte je nach Taktart: Sonst verrieten Zeilenlänge und Zahl der Zeichen die Taktart (im 4/4 mehr als im 2/4).
  // So kommen 2/4, 3/4 und 4/4 auf ähnlich viele Viertel in der Zeile (8 bis 12).
  const anzahlTakte = z.pick(TAKTE_JE_TAKTART[takt.z] ?? [3]);
  // Stufe 1 im 3/4 und 4/4: meist kein Takt nur aus Viertelnoten, sonst zählte man nur die Viertel bis zum Taktstrich
  // (ein Drittel der Aufgaben darf solche Takte behalten)
  const ohneViertelTakt = stufe === 1 && takt.z > 2 && z.next() >= 1 / 3;
  const nurViertel = (t: RhythmusElement[]) => t.every((e) => e.wert === 4 && !e.pause && !e.punkt);
  const gefuellt = (): RhythmusElement[] => {
    let t = fuelleTakt(z, takt.z, stufe);
    for (let v = 0; v < 30 && ohneViertelTakt && nurViertel(t); v++) t = fuelleTakt(z, takt.z, stufe);
    return t;
  };
  const einTakt = () => (einzelNote && z.next() < 0.25 ? [einzelNote] : gefuellt());
  const neueTakte = () => Array.from({ length: anzahlTakte }, einTakt);
  let takte: RhythmusElement[][] = neueTakte();
  const nochmal = (t: RhythmusElement[][]) => t.every((x) => JSON.stringify(x) === JSON.stringify(t[0])) || !ohnePausenkette(t.flat());
  for (let v = 0; v < 50 && nochmal(takte); v++) takte = neueTakte();
  const elemente = takte.flat();
  const ersterTakt = takte[0];
  // Der Hinweis nennt nur Zeichen, die im ersten Takt wirklich vorkommen
  const umrechnung: string[] = [];
  if (ersterTakt.some((e) => e.wert === 2 && !e.punkt)) umrechnung.push("Eine halbe Note zählt zwei Viertel");
  if (ersterTakt.some((e) => e.wert === 1)) umrechnung.push("Eine ganze Note zählt vier Viertel");
  if (ersterTakt.some((e) => e.wert === 2 && e.punkt)) umrechnung.push("Eine punktierte halbe Note zählt drei Viertel");
  if (ersterTakt.some((e) => e.wert === 8 && !e.pause)) umrechnung.push("Zwei Achtel zusammen zählen eins");
  // höchstens zwei Sätze: die Umrechnungen stehen in einem Satz
  const umrechnungSatz = umrechnung.map((u, i) => (i === 0 ? u : u.charAt(0).toLowerCase() + u.slice(1))).join(", ").replace(/, ([^,]*)$/, " und $1");
  const notenHinweis = `Du hast die Noten gezählt, nicht die Viertel. ${umrechnung.length ? umrechnungSatz + "." : "Zähle, wie viele Viertel jede Note dauert."}`;
  const falsche: Omit<Option, "id">[] = TAKTARTEN_VIERTEL.filter((t) => t.z !== takt.z).map((t) => {
    const nurNotenGezaehlt = ersterTakt.length === t.z;
    return {
      text: taktName(t),
      anzeige: taktartBild(t),
      hinweis: nurNotenGezaehlt
        ? notenHinweis
        : `Im ${taktName(t)} hätte jeder Takt ${t.z} Viertel. Zähle nur bis zum ersten Taktstrich und vergleiche noch einmal.`,
      fehlercode: nurNotenGezaehlt ? "falsch-gezaehlt" : "taktart-falsch",
    };
  });
  const { optionen, richtig } = mischeOptionen(z, { text: taktName(takt), anzeige: taktartBild(takt) }, falsche);
  return {
    id: TAKTART_ID,
    seed,
    format: "S",
    ...kopf(TAKTARTEN),
    titel: "Taktart bestimmen",
    auftrag: "Welche Taktart passt zu diesem Rhythmus?",
    tipps: [
      "Schau dir einen einzigen Takt an, also alles zwischen zwei Taktstrichen. Die untere 4 der Taktart heißt: Gezählt wird in Vierteln.",
      stufe >= 3
        ? "Zähle in Vierteln: Viertelnote und Viertelpause zählen 1, eine halbe Note 2, eine ganze Note 4, zwei Achtel zusammen 1. Eine punktierte halbe Note zählt 3 Viertel. Eine punktierte Viertel und eine Achtel zählen zusammen 2."
        : stufe >= 2
          ? "Zähle in Vierteln: Viertelnote und Viertelpause zählen 1, eine halbe Note 2, eine ganze Note 4, zwei Achtel zusammen 1."
          : "Zähle in Vierteln: Eine Viertelnote zählt 1, eine halbe Note 2, eine ganze Note 4.",
      "Die Zahl oben sagt, wie viele Viertel in einen Takt passen.",
    ],
    erklaerung: `Jeder Takt enthält ${takt.z} Viertel. Darum ist es ein ${taktName(takt)}.`,
    reiz: { art: "rhythmus", elemente, takt, taktartZeigen: false },
    optionen,
    richtig,
  };
}

// ---- Betonung: Schlagfolgen mit betontem Schlag den Taktarten zuordnen

const BETONUNG_ID = "mu5-betonung";
/**
 * ● = stärkster Schlag am Taktanfang, ○ = unbetont. Die Schläge eines Takts stehen mit festen Leerzeichen zusammen,
 * zwischen den Takten ist ein breiter Abstand: Ein Zeilenumbruch fällt nur zwischen zwei Takte.
 * `auftakt` unbetonte Schläge stehen vor dem ersten ●, der letzte Takt ist dann um so viele Schläge kürzer (zusammen ein voller Takt).
 */
function schlagfolge(t: Taktart, schlaege: number, auftakt = 0): string {
  const gruppen: string[][] = [];
  for (let p = 0; p < schlaege; p++) {
    const imTakt = (((p - auftakt) % t.z) + t.z) % t.z;
    if (p === 0 || imTakt === 0) gruppen.push([]);
    gruppen[gruppen.length - 1].push(imTakt === 0 ? "●" : "○");
  }
  return gruppen.map((g) => g.join("\u202F")).join("\u2003");
}

function betonungAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const takt = z.pick(TAKTARTEN_VIERTEL);
  const andere = TAKTARTEN_VIERTEL.filter((t) => t.z !== takt.z);
  const wort = (n: number) => ZAHLWORT[n];
  // Stufe 1: Folge gegeben, Taktart gesucht (zwei bis vier Takte). Stufe 2: mal so, mal Taktart gegeben und Folge gesucht (alle Folgen 12 Schläge).
  // Manchmal beginnt die Folge mit einem oder zwei unbetonten Schlägen: Dann hilft nur Zählen von ● zu ●, nicht das Teilen der Gesamtzahl.
  const folgeGesucht = stufe === 2 && z.next() < 0.5;
  const auftakt = z.next() < 0.4 ? z.int(1, folgeGesucht ? 1 : takt.z - 1) : 0;
  const schlaege = folgeGesucht ? 12 : takt.z * (stufe === 1 ? z.int(2, 4) : z.int(3, 4));
  const auftragsatz = "Der dicke Punkt ● ist der stärkste Schlag.";
  const vorEins = auftakt > 0 ? " Die Kreise vor dem ersten dicken Punkt gehören noch zu keinem ganzen Takt." : "";
  if (!folgeGesucht) {
    const falsche: Omit<Option, "id">[] = andere.map((t) => ({
      text: taktName(t),
      anzeige: taktartBild(t),
      hinweis: `Im ${taktName(t)} kommt alle ${wort(t.z)} Schläge ein ●. Zähle in der Folge die Schläge von einem ● bis vor den nächsten.`,
      fehlercode: "taktart-falsch",
    }));
    const { optionen, richtig } = mischeOptionen(z, { text: taktName(takt), anzeige: taktartBild(takt) }, falsche);
    return {
      id: BETONUNG_ID,
      seed,
      format: "S",
      ...kopf(TAKTARTEN),
      titel: "Betonte Schläge",
      auftrag: `${auftragsatz} Welche Taktart gehört zu diesen Schlägen?`,
      tipps: [
        "Jeder Takt beginnt mit einem starken Schlag. Der dicke Punkt zeigt, wo ein neuer Takt anfängt.",
        `Zähle die Schläge von einem dicken Punkt bis vor den nächsten, den ersten dicken Punkt mitgezählt. Der leere Kreis ○ zählt mit.${vorEins}`,
        "So viele Schläge, wie ein Takt hat, steht oben in der Taktart.",
      ],
      erklaerung: `Von einem dicken Punkt bis vor den nächsten liegen ${wort(takt.z)} Schläge. Jeder Takt hat ${takt.z} Schläge, darum passt der ${taktName(takt)}.`,
      reiz: textAnzeige(schlagfolge(takt, schlaege, auftakt)),
      optionen,
      richtig,
    };
  }
  const falsche: Omit<Option, "id">[] = andere.map((t) => ({
    text: schlagfolge(t, schlaege, auftakt),
    hinweis: `Hier kommt alle ${wort(t.z)} Schläge ein ●. Vergleiche das mit der oberen Zahl der Taktart.`,
    fehlercode: "taktart-falsch",
  }));
  const { optionen, richtig } = mischeOptionen(z, { text: schlagfolge(takt, schlaege, auftakt) }, falsche);
  return {
    id: BETONUNG_ID,
    seed,
    format: "S",
    ...kopf(TAKTARTEN),
    titel: "Betonte Schläge",
    auftrag: `${auftragsatz} Welche Schläge gehören zu dieser Taktart?`,
    tipps: [
      "Jeder Takt beginnt mit einem starken Schlag. Die obere Zahl der Taktart sagt, wie viele Schläge ein Takt hat.",
      `Der dicke Punkt kommt nach so vielen Schlägen wieder, wie die obere Zahl nennt. Der leere Kreis ○ zählt mit.${vorEins}`,
      "Zähle bei jeder Antwort von einem dicken Punkt bis vor den nächsten und vergleiche mit der oberen Zahl.",
    ],
    erklaerung: `Im ${taktName(takt)} hat jeder Takt ${takt.z} Schläge. Darum ist jeder ${ORDINAL_NOM[takt.z]} Schlag stark betont.`,
    reiz: taktartBild(takt),
    optionen,
    richtig,
  };
}

// ---- Zählzeiten: Auf welcher Zählzeit beginnt eine Note?

const ZAEHLZEIT_ID = "mu5-zaehlzeiten";

/** Beginn jedes Elements in Sechzehnteln */
function anfaenge(elemente: readonly RhythmusElement[]): number[] {
  let s = 0;
  return elemente.map((e) => {
    const von = s;
    s += dauer(e);
    return von;
  });
}

/** Was passiert an Position `pos` (Sechzehntel)? Das Element, das dort beginnt, sonst das, das dort noch klingt */
function ortText(elemente: readonly RhythmusElement[], pos: number, label: string): string {
  const a = anfaenge(elemente);
  const i = a.findIndex((v) => v === pos);
  if (i >= 0) return `Auf „${label}“ beginnt ${mitArtikel(elemente[i])}.`;
  const j = a.findIndex((v, k) => v < pos && (a[k + 1] ?? Infinity) > pos);
  return `Auf „${label}“ beginnt nichts Neues, hier dauert noch ${mitArtikel(elemente[j])}.`;
}

function zaehlzeitAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const takt = z.pick(TAKTARTEN_VIERTEL.filter((t) => t.z >= 3));
  let elemente: RhythmusElement[] = [];
  let index = -1;
  let phrase = "";
  let gleicheZeichen: { e: RhythmusElement; i: number }[] = [];
  let zweiteGesucht = true;
  if (stufe <= 2) {
    // gesucht ist ein Zeichen, das auf einer Zählzeit beginnt; der Beginn ist gleichmäßig über die Zählzeiten verteilt.
    // Kommt das Zeichen mehrmals vor, steht eine Ordnungszahl dabei („die zweite Viertelnote“). Gebalkte Achtel werden nicht erfragt.
    const wunsch = z.int(1, takt.z);
    for (let v = 0; v < 400 && index < 0; v++) {
      elemente = fuelleTakt(z, takt.z, stufe);
      const a = anfaenge(elemente);
      const alle = elemente.map((e, i) => ({ e, i })).filter(({ e }) => !(e.wert === 8 && !e.pause));
      const treffer = alle.filter(({ i }) => a[i] === (wunsch - 1) * 4);
      const nurViertel = stufe === 1 && elemente.every((e) => e.wert === 4 && !e.pause);
      const wahl = nurViertel && v < 300 ? [] : treffer.length ? treffer : v > 300 ? alle : [];
      if (wahl.length) index = z.pick(wahl).i;
    }
    if (index < 0) { elemente = takt.z === 3 ? [{ wert: 2 }, { wert: 4 }] : [{ wert: 4 }, { wert: 4 }, { wert: 2 }]; index = takt.z === 3 ? 0 : 2; }
    const gleiche = elemente.map((e, i) => ({ e, i })).filter(({ e }) => wertName(e) === wertName(elemente[index]));
    const nummer = gleiche.findIndex(({ i }) => i === index) + 1;
    gleicheZeichen = gleiche;
    phrase = gleiche.length === 1 ? `die ${wertName(elemente[index])}` : `die ${ORDINAL_NOM[nummer]} ${wertName(elemente[index])}`;
  } else {
    // gesucht ist die erste oder die zweite Note eines Achtelpaars: „2“ oder „2 und“
    zweiteGesucht = z.next() < 0.5;
    for (let v = 0; v < 500 && index < 0; v++) {
      elemente = fuelleTakt(z, takt.z, 3);
      const achtel = elemente.map((e, i) => ({ e, i })).filter(({ e }) => e.wert === 8 && !e.pause);
      if (achtel.length === 2 && achtel[1].i === achtel[0].i + 1 && anfaenge(elemente)[achtel[0].i] % 4 === 0) index = zweiteGesucht ? achtel[1].i : achtel[0].i;
    }
    if (index < 0) { elemente = [{ wert: 4 }, { wert: 8 }, { wert: 8 }, { wert: 2 }]; index = zweiteGesucht ? 2 : 1; if (takt.z === 3) elemente = [{ wert: 4 }, { wert: 8 }, { wert: 8 }, { wert: 4 }]; }
    phrase = zweiteGesucht ? "die zweite Achtelnote" : "die erste Achtelnote";
  }
  const pos = anfaenge(elemente)[index];
  const beat = Math.floor(pos / 4) + 1;
  const labelVon = (b: number, und: boolean) => (und ? `${b} und` : String(b));
  const posVon = (b: number, und: boolean) => (b - 1) * 4 + (und ? 2 : 0);
  const label = labelVon(beat, pos % 4 !== 0);
  type Kandidat = { b: number; und: boolean };
  const loesung: Kandidat = { b: beat, und: pos % 4 !== 0 };
  let kandidaten: Kandidat[];
  if (stufe <= 2) kandidaten = Array.from({ length: takt.z }, (_, i) => ({ b: i + 1, und: false }));
  else {
    // Das Paar auf derselben Zählzeit ist immer dabei, dazu je eine Option mit und ohne „und“: genau zwei von vier Optionen tragen „und“,
    // die Art der Option verrät also nichts
    // Dazu ein zweites vollständiges Paar „X“/„X und“ auf einer anderen Zählzeit: Sonst wäre das einzige vollständige Paar die Lösung.
    const partner: Kandidat = { b: beat, und: !loesung.und };
    const b2 = z.pick(Array.from({ length: takt.z }, (_, i) => i + 1).filter((b) => b !== beat));
    kandidaten = [loesung, partner, { b: b2, und: false }, { b: b2, und: true }];
  }
  // Beginnt dort eine Note der gefragten Art, aber eine andere als die gesuchte: kein Vergleich „die zweite, gefragt ist die erste“
  // (bei zwei gleichen Noten hintereinander stünde damit die Lösung fest), sondern der Auftrag, selbst abzuzählen
  const ordnungsHinweis = (p: number, lab: string): string => {
    const a = anfaenge(elemente);
    const i = a.findIndex((v) => v === p);
    const nr = gleicheZeichen.findIndex((g) => g.i === i) + 1;
    if (i >= 0 && nr > 0 && gleicheZeichen.length > 1) return `Auf „${lab}“ beginnt ${mitArtikel(elemente[i])}, aber nicht die gefragte. Zähle die Zeichen dieser Art von vorn ab und prüfe, das wievielte du gewählt hast.`;
    return `${ortText(elemente, p, lab)} Zähle von vorn, wie lange die Noten und Pausen davor dauern.`;
  };
  /** Die Rechnung dieser Aufgabe: was davor steht und wie lange es dauert */
  const rechnung = (): string => {
    const davor = elemente.slice(0, index);
    if (davor.length === 0) return `${gross(phrase)} steht ganz am Anfang. Sie beginnt auf Zählzeit 1.`;
    const teile = davor.map((e) => `${mitArtikel(e)} (${zaehlzeiten(dauer(e))})`).join(", ");
    return `Davor ${davor.length === 1 ? "steht" : "stehen"} ${teile}. Danach beginnt ${phrase} auf Zählzeit ${beat}.`;
  };
  const falsche: Omit<Option, "id">[] = kandidaten
    .filter((k) => !(k.b === loesung.b && k.und === loesung.und))
    .map((k) => {
      const lab = labelVon(k.b, k.und);
      const p = posVon(k.b, k.und);
      // Ab Stufe 3 hängt der Hinweis nur davon ab, ob die gewählte Option ein „und“ trägt: Ein eigener Text für die andere Achtel
      // desselben Paars verriete, wo das Paar liegt, und damit die Lösung.
      const achtelHinweis = k.und
        ? "Auf ein „und“ fällt immer die zweite Achtel eines Paars. Prüfe, welche Achtel gefragt ist, und zähle von vorn bis zu ihr."
        : "Auf eine Zahl fällt die erste Achtel eines Paars, nie die zweite. Prüfe, welche Achtel gefragt ist, und zähle von vorn bis zu ihr.";
      return {
        text: lab,
        hinweis: stufe >= 3 ? achtelHinweis : ordnungsHinweis(p, lab),
        fehlercode: "falsch-gezaehlt",
      };
    });
  const { optionen, richtig } = mischeOptionen(z, { text: label }, falsche);
  return {
    id: ZAEHLZEIT_ID,
    seed,
    format: "S",
    ...kopf(TAKTARTEN),
    titel: "Zählzeiten",
    auftrag: `Auf welcher Zählzeit beginnt ${phrase}?`,
    tipps:
      stufe <= 2
        ? [
            `Zähle laut mit: ${Array.from({ length: takt.z }, (_, i) => i + 1).join(" ")}. Jede Zahl ist eine Zählzeit, also eine Viertelnote.`,
            stufe === 1
              ? "Eine Viertelnote dauert eine Zählzeit, eine halbe Note zwei. Die nächste Note oder Pause beginnt dort, wo die vorige aufhört."
              : "Eine Viertelnote und eine Viertelpause dauern eine Zählzeit, eine halbe Note zwei, zwei Achtel zusammen eine. Die nächste Note oder Pause beginnt dort, wo die vorige aufhört.",
            "Zähle die Dauer aller Noten und Pausen vor der gesuchten zusammen. Danach beginnt die gesuchte Note.",
          ]
        : [
            `Zähle laut: ${Array.from({ length: takt.z }, (_, i) => `${i + 1} und`).join(" ")}. Jede Zahl und jedes „und“ ist ein Achtel.`,
            "Zwei Achtel zusammen dauern eine Zählzeit: Die erste fällt auf die Zahl, die zweite auf das „und“.",
            "Zähle die Dauer aller Noten und Pausen vor dem Achtelpaar zusammen. Dort beginnt die erste Achtelnote, die zweite folgt ein Achtel später, auf dem „und“.",
          ],
    erklaerung: stufe <= 2 ? rechnung() : `Das Achtelpaar beginnt auf Zählzeit ${beat}. ${zweiteGesucht ? `Die zweite Achtelnote fällt auf das „und“ danach: „${label}“.` : `Die erste Achtelnote fällt auf die Zahl: „${label}“.`}`,
    reiz: { art: "rhythmus", elemente, takt },
    optionen,
    richtig,
  };
}

// ---- Takt vervollständigen

const VERVOLLSTAENDIGEN_ID = "mu5-takt-vervollstaendigen";

/** Dauern (in Sechzehnteln), die als Antwort vorkommen. Je Dauer gibt es genau ein Zeichen als Note und, wo vorhanden, eines als Pause. */
const LUECKEN_DAUERN: Record<Level, readonly number[]> = { 1: [4, 8, 16], 2: [2, 4, 8, 16], 3: [2, 4, 6, 8, 12, 16] };
const NOTE_MIT_DAUER: Readonly<Record<number, RhythmusElement>> = {
  2: { wert: 8 },
  4: { wert: 4 },
  6: { wert: 4, punkt: true },
  8: { wert: 2 },
  12: { wert: 2, punkt: true },
  16: { wert: 1 },
};
const PAUSE_MIT_DAUER: Readonly<Record<number, RhythmusElement>> = { 2: { wert: 8, pause: true }, 4: { wert: 4, pause: true }, 8: { wert: 2, pause: true }, 16: { wert: 1, pause: true } };
/** Note oder Pause der Dauer `d`, je zur Hälfte (Pausen ab Stufe 2): So verrät die Art des Zeichens die Lösung nicht */
const zeichenMitDauer = (z: Zufall, d: number, stufe: Level): RhythmusElement => ({ ...(stufe >= 2 && PAUSE_MIT_DAUER[d] && z.next() < 0.5 ? PAUSE_MIT_DAUER[d] : NOTE_MIT_DAUER[d]) });

/** Zusätzliche Bausteine, damit auch einzelne Achtel, Achtelpausen und halbe Pausen als Lücke vorkommen */
const LUECKEN_BAUSTEINE: readonly Baustein[] = [
  { elemente: [{ wert: 8 }, { wert: 8, pause: true }], viertel: 1 },
  { elemente: [{ wert: 8, pause: true }, { wert: 8 }], viertel: 1 },
  { elemente: [{ wert: 2, pause: true }], viertel: 2 },
];

/**
 * Taktarten, in denen das Zeichen allein einen ganzen Takt füllt (dann ist der ganze Takt die Lücke): halbe Note im 2/4,
 * punktierte halbe im 3/4, ganze Note und ganze Pause im 4/4
 */
const fuelltTakt = (e: RhythmusElement): Taktart | null =>
  e.pause ? (e.wert === 1 ? { z: 4, n: 4 } : null) : e.wert === 1 ? { z: 4, n: 4 } : e.wert === 2 ? (e.punkt ? { z: 3, n: 4 } : { z: 2, n: 4 }) : null;

function vervollstaendigenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  // Zuerst die Stelle der Lösung in der Reihe der Antworten (nach Dauer geordnet): Sie soll auch die kürzeste oder die längste sein
  const dauern = LUECKEN_DAUERN[stufe];
  const k = stufe === 1 ? 3 : 4;
  const stelle = z.int(0, k - 1);
  const passend = dauern.filter((d) => dauern.filter((x) => x < d).length >= stelle && dauern.filter((x) => x > d).length >= k - 1 - stelle);
  const fehlt = zeichenMitDauer(z, z.pick(passend), stufe);
  const dFehlt = dauer(fehlt);
  const extra = stufe >= 2 ? LUECKEN_BAUSTEINE : [];
  const ganz = fuelltTakt(fehlt);
  const teil = TAKTARTEN_VIERTEL.filter((t) => taktDauer(t) > dFehlt);
  // Der ganze Takt ist die Lücke: bei ganzer Note und ganzer Pause immer, sonst manchmal
  const ganzerTakt = !!ganz && (teil.length === 0 || fehlt.wert === 1 || z.next() < 0.3);
  let takt: Taktart = ganz ?? teil[0];
  let mitLuecke: RhythmusElement[] = [];
  let index = -1;
  let anderer: RhythmusElement[] | null = null;
  let lueckeVorn = true;
  for (let versuch = 0; versuch < 400 && index < 0; versuch++) {
    if (ganzerTakt && ganz) {
      takt = ganz;
      mitLuecke = [fehlt];
      index = 0;
    } else {
      takt = z.pick(teil);
      mitLuecke = fuelleTakt(z, takt.z, stufe, extra);
      const moeglich = mitLuecke.map((e, i) => ({ e, i })).filter(({ e }) => gleichesZeichen(e, fehlt));
      index = moeglich.length > 0 ? z.pick(moeglich).i : -1;
      if (index < 0) continue;
    }
    // Ein zweiter Takt (immer, wenn die Lücke einen ganzen Takt füllt): Dann sieht man, dass die Lücke allein ein Takt ist
    const einzel = einzelNoteFuer(takt.z, stufe);
    anderer = ganzerTakt || z.next() < 0.3 ? (einzel && z.next() < 0.25 ? [einzel] : fuelleTakt(z, takt.z, stufe)) : null;
    lueckeVorn = z.next() < 0.5;
    const zeile = anderer ? (lueckeVorn ? [...mitLuecke, ...anderer] : [...anderer, ...mitLuecke]) : mitLuecke;
    if (!ohnePausenkette(zeile)) index = -1;
  }
  if (index < 0) {
    takt = { z: 3, n: 4 };
    mitLuecke = [{ wert: 4 }, { wert: 4 }, { wert: 4 }];
    index = 2;
    anderer = null;
  }
  const versatz = anderer && !lueckeVorn ? anderer.length : 0;
  const alle = anderer ? (lueckeVorn ? [...mitLuecke, ...anderer] : [...anderer, ...mitLuecke]) : mitLuecke;
  const zeile: ZeilenElement[] = alle.map((e, i) => (i === index + versatz ? { luecke: true, dauer: dFehlt } : e));
  const fehltEcht = mitLuecke[index];
  const dTakt = taktDauer(takt);
  const schon = dTakt - dFehlt;
  const zwei = !!anderer;
  // Ablenker: so viele kürzere und längere Dauern, dass die Lösung an der gewählten Stelle steht. Jede Dauer kommt nur einmal vor
  // (zwei gleich lange Antworten wären beide falsch und verrieten sich). Note oder Pause wird je Ablenker gewürfelt.
  const ablDauern = [...z.auswahl(dauern.filter((d) => d < dFehlt), Math.min(stelle, dauern.filter((d) => d < dFehlt).length)), ...z.auswahl(dauern.filter((d) => d > dFehlt), k - 1 - stelle)];
  // Füllt die Lücke einen ganzen Takt, wäre die ganze Pause als Ganztaktpause in jeder Taktart richtig: dann die ganze Note
  const gewaehlt = ablDauern.map((d) => zeichenMitDauer(z, d, stufe)).map((e) => (schon === 0 && e.pause && e.wert === 1 && takt.z !== 4 ? { wert: 1 as Wert } : e));
  const imTakt = zwei ? "im Takt mit der Lücke " : "";
  const falsche: Omit<Option, "id">[] = gewaehlt.map((e) => {
    const zuLang = schon + dauer(e) > dTakt;
    return {
      text: gross(wertName(e)),
      anzeige: einzeln(e),
      // Ohne Richtung (zu voll, noch Platz): Bliebe in dieser Richtung nur eine Antwort übrig, verriete der Hinweis die Lösung
      hinweis:
        schon === 0
          ? `Mit ${mitEiner(e)} ist der Takt nicht genau voll. Wie viele Zählzeiten passen in einen ganzen Takt?`
          : `Mit ${mitEiner(e)} ist der Takt nicht genau voll. Zähle zuerst nur die Zählzeiten, die ${imTakt}schon da sind, und rechne dann: obere Zahl minus das.`,
      fehlercode: zuLang ? "zu-lang" : "zu-kurz",
    };
  });
  const { optionen, richtig } = mischeOptionen(z, { text: gross(wertName(fehltEcht)), anzeige: einzeln(fehltEcht) }, falsche);
  const sichtbar = [...mitLuecke.filter((_, i) => i !== index), ...(anderer ?? []), ...gewaehlt, fehltEcht];
  return {
    id: VERVOLLSTAENDIGEN_ID,
    seed,
    format: "S",
    ...kopf(TAKTARTEN),
    titel: "Takt vervollständigen",
    auftrag: "Was gehört in die Lücke, damit der Takt voll ist?",
    tipps: [
      "Die obere Zahl der Taktart sagt, wie viele Zählzeiten in den Takt gehören. Die untere 4 heißt: Eine Zählzeit ist eine Viertelnote.",
      stufe >= 3
        ? `Zähle, wie viele Zählzeiten ${imTakt}schon da sind: Viertelnote 1, halbe Note 2, ganze Note 4, Achtelnote eine halbe, punktierte halbe Note 3. Eine Pause zählt wie die Note gleicher Dauer.`
        : stufe >= 2
          ? `Zähle, wie viele Zählzeiten ${imTakt}schon da sind: Viertelnote 1, halbe Note 2, ganze Note 4, Achtelnote eine halbe. Eine Pause zählt wie die Note gleicher Dauer.`
          : `Zähle, wie viele Zählzeiten ${imTakt}schon da sind: Eine Viertelnote zählt 1, eine halbe Note 2, eine ganze Note 4.`,
      stufe >= 3 && sichtbar.some((e) => e.punkt)
        ? "Der Punkt macht die Note um die Hälfte länger: Eine punktierte Viertel dauert eineinhalb Zählzeiten. Rechne dann: obere Zahl minus das, was schon da ist."
        : "Rechne: obere Zahl minus das, was schon da ist. So lang ist die Lücke.",
    ],
    erklaerung:
      schon === 0
        ? `Im ${taktName(takt)} gehören ${zaehlzeiten(dTakt)} in jeden Takt. Im Takt mit der Lücke steht sonst nichts. Es fehlt ${mitArtikel(fehltEcht)}.${takt.z !== 4 ? " Einen ganzen Takt Pause schreibt man übrigens in jeder Taktart mit der ganzen Pause." : ""}`
        : `Im ${taktName(takt)} gehören ${zaehlzeiten(dTakt)} in jeden Takt. ${zwei ? "Im Takt mit der Lücke" : "Ohne die Lücke"} ${schon <= 4 ? "ist" : "sind"} schon ${zaehlzeiten(schon)} da. Es fehlt ${mitArtikel(fehltEcht)}.`,
    reiz: { art: "rhythmus", elemente: zeile, takt },
    optionen,
    richtig,
  };
}

// ---- Welcher Takt stimmt nicht?

const TAKT_FEHLER_ID = "mu5-takt-fehler";
/**
 * Zusätzliche Bausteine, damit es je Taktart viele verschiedene richtige Takte gibt (sonst erkennt ein Kind den falschen Takt
 * daran, dass es ihn noch nie als richtigen gesehen hat): Stufe 1 Viertelpause und halbe Pause, ab Stufe 2 Achtel mit Achtelpause, ab
 * Stufe 3 die Synkope Achtel, Viertel, Achtel.
 */
const TAKT_FEHLER_BAUSTEINE: Record<Level, readonly Baustein[]> = {
  1: [
    { elemente: [{ wert: 4, pause: true }], viertel: 1 },
    { elemente: [{ wert: 2, pause: true }], viertel: 2 },
  ],
  2: [
    { elemente: [{ wert: 8 }, { wert: 8, pause: true }], viertel: 1 },
    { elemente: [{ wert: 8, pause: true }, { wert: 8 }], viertel: 1 },
  ],
  3: [
    { elemente: [{ wert: 8 }, { wert: 8, pause: true }], viertel: 1 },
    { elemente: [{ wert: 8, pause: true }, { wert: 8 }], viertel: 1 },
    { elemente: [{ wert: 8 }, { wert: 4 }, { wert: 8 }], viertel: 2 },
  ],
};

/**
 * Breite eines Optionsbilds (Rhythmus ohne Taktangabe) in Linienabständen, wie RhythmusZeile sie zeichnet (breiteVon in
 * packages/noten/src/RhythmusZeile.tsx: 2,4 plus 0,32 je Sechzehntel, Punkt 0,8; Rand vorn 0,8 und hinten 0,6). Ändert sich
 * die Zeichnung dort, hier mitziehen.
 */
const bildBreite = (bar: readonly RhythmusElement[]) => 1.4 + bar.reduce((s, e) => s + 2.4 + dauer(e) * 0.32 + (e.punkt ? 0.8 : 0), 0);
/** Unterschied in Linienabständen, den man in einer Reihe von Bildern nicht bemerkt */
const BREITE_TOLERANZ = 0.3;

function taktFehlerAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  // Stufe 1 ohne 2/4: Aus Viertel und halben Noten gibt es dort nur zwei volle Takte, die richtigen Takte wären schnell auswendig gelernt
  // Im 3/4 bleiben es auch so wenige, darum dort seltener (ein Drittel)
  const takt = z.pick(stufe === 1 ? [TAKTARTEN_VIERTEL[1], TAKTARTEN_VIERTEL[2], TAKTARTEN_VIERTEL[2]] : TAKTARTEN_VIERTEL);
  // Stufe 1 im 3/4: Es gibt nur wenige volle Takte, darum drei Antworten
  const k = stufe === 1 && takt.z < 4 ? 3 : 4;
  const extra = TAKT_FEHLER_BAUSTEINE[stufe];
  // Der falsche Takt ist um eine oder zwei Zählzeiten zu kurz oder zu lang
  const abweichungen = [-2, -1, 1, 2].filter((d) => takt.z + d >= 1 && takt.z + d <= 6);
  const genutzt = new Set<string>();
  const gleicheNoten = new Set<string>();
  const schluessel = (bar: readonly RhythmusElement[]) => bar.map(wertName).sort().join("|");
  /** Ein Takt mit `viertel` Zählzeiten, manchmal aus einer einzigen langen Note (auch als falscher Takt, z. B. eine ganze Note im 3/4) */
  const neuerTakt = (viertel: number): RhythmusElement[] => {
    const einzel = viertel === 4 ? ({ wert: 1 } as RhythmusElement) : viertel === 2 ? ({ wert: 2 } as RhythmusElement) : einzelNoteFuer(viertel, stufe);
    if (einzel && z.next() < 0.25) return [einzel];
    if (viertel === 1) return stufe >= 2 && z.next() < 0.5 ? [{ wert: 8 }, { wert: 8 }] : [{ wert: 4 }];
    return fuelleTakt(z, viertel, stufe, extra, 1);
  };
  /** Ein neuer Takt mit `viertel` Zählzeiten. Erst ohne gleiche Noten in anderer Reihenfolge, wenn es nicht anders geht mit; `passt` filtert zusätzlich. */
  const baue = (viertel: number, passt: (bar: RhythmusElement[]) => boolean = () => true): RhythmusElement[] | null => {
    for (const streng of [true, false]) {
      for (let v = 0; v < 200; v++) {
        const bar = neuerTakt(viertel);
        const key = JSON.stringify(bar);
        if (genutzt.has(key) || (streng && gleicheNoten.has(schluessel(bar))) || !passt(bar)) continue;
        genutzt.add(key);
        gleicheNoten.add(schluessel(bar));
        return bar;
      }
    }
    return null;
  };
  // Die Optionen stehen als Bilder in natürlicher Breite da, und lange Zeichen werden breiter gezeichnet. Der falsche Takt soll so oft
  // das schmalste oder das breiteste Bild sein wie jeder andere Takt auch (je 1 von k), sonst verriete die Breite ihn oder schlösse
  // ihn aus. Die gewünschte Lage wird vorher gewürfelt (mit kleiner Toleranz, die man nicht sieht).
  const lageWurf = z.int(0, k - 1);
  const lageWunsch = lageWurf === 0 ? "schmal" : lageWurf === 1 ? "breit" : "mitte";
  // Im 2/4 ist „nicht voll“ fast immer eine einzelne Zählzeit (eine Viertel oder zwei Achtel): dort öfter zu voll
  const zuVollWunsch = z.next() < (takt.z === 2 ? 0.75 : 0.5);
  let falschViertel = takt.z + 1;
  let falscherTakt: RhythmusElement[] = [];
  let richtige: RhythmusElement[][] = [];
  for (let versuch = 0; versuch < 3000 && richtige.length === 0; versuch++) {
    genutzt.clear();
    gleicheNoten.clear();
    // Zu voll und nicht voll gleich oft; geht die gewünschte Richtung mit der Lage nicht zusammen, später auch die andere
    const richtung = versuch < 800 ? zuVollWunsch : z.next() < 0.5;
    const moeglich = abweichungen.filter((d) => d > 0 === richtung);
    falschViertel = takt.z + z.pick(moeglich.length > 0 ? moeglich : abweichungen);
    falscherTakt = baue(falschViertel) ?? [];
    if (falscherTakt.length === 0) continue;
    // Merkmale des falschen Takts (Punkt, Pause, hohler Notenkopf, Zeichenzahl) kommen auch in einem richtigen Takt vor
    const hatPunkt = falscherTakt.some((e) => e.punkt);
    const hatPause = falscherTakt.some((e) => e.pause);
    const hatHohl = falscherTakt.some((e) => !e.pause && e.wert <= 2);
    const locker = versuch >= 2000;
    // gleich viele Zeichen, wo das geht (im 3/4 auf Stufe 1 hat kein voller Takt ein oder vier Zeichen)
    const gleichLang = baue(takt.z, (bar) => bar.length === falscherTakt.length) ?? baue(takt.z);
    if (!gleichLang) continue;
    const merkmale = [hatPunkt && !gleichLang.some((e) => e.punkt), hatPause && !gleichLang.some((e) => e.pause), hatHohl && !gleichLang.some((e) => !e.pause && e.wert <= 2)];
    const aehnlich = (bar: RhythmusElement[]) =>
      (!merkmale[0] || bar.some((e) => e.punkt)) && (!merkmale[1] || bar.some((e) => e.pause)) && (!merkmale[2] || bar.some((e) => !e.pause && e.wert <= 2));
    const rest: RhythmusElement[][] = [gleichLang];
    const zweiter = baue(takt.z, aehnlich) ?? (locker ? baue(takt.z) : null);
    if (!zweiter) continue;
    rest.push(zweiter);
    while (rest.length < k - 1) {
      const n = baue(takt.z);
      if (!n) break;
      rest.push(n);
    }
    if (rest.length < k - 1) continue;
    const wf = bildBreite(falscherTakt);
    const breiten = rest.map(bildBreite);
    const lage = breiten.every((w) => w > wf + BREITE_TOLERANZ) ? "schmal" : breiten.every((w) => w < wf - BREITE_TOLERANZ) ? "breit" : "mitte";
    if (lage === lageWunsch || versuch >= 2500) richtige = rest;
  }
  if (richtige.length === 0) throw new Error("mu5-takt-fehler: keine passenden Takte");
  const zuVoll = falschViertel > takt.z;
  const bautext = (bar: readonly RhythmusElement[]) => bar.map((e, i) => (i === 0 ? gross(wertName(e)) : wertName(e))).join(", ");
  const zahl = (e: RhythmusElement) => String(dauer(e) / 4).replace(".", ",");
  const summe = (bar: readonly RhythmusElement[]) => bar.map((e) => `${wertName(e)} ${zahl(e)}`).join(" + ");
  const option = (bar: RhythmusElement[]): Omit<Option, "id"> => ({ text: bautext(bar), anzeige: { art: "rhythmus", elemente: bar } });
  const falsche: Omit<Option, "id">[] = richtige.map((bar) => ({
    ...option(bar),
    hinweis: `Rechne nach: ${summe(bar)} = ${takt.z}, das passt zum ${taktName(takt)}. Prüfe die anderen Takte.`,
  }));
  const { optionen, richtig } = mischeOptionen(z, option(falscherTakt), falsche);
  return {
    id: TAKT_FEHLER_ID,
    seed,
    format: "S",
    ...kopf(TAKTARTEN),
    titel: "Welcher Takt stimmt nicht?",
    auftrag: "Welcher Takt hat nicht die richtige Länge für diese Taktart?",
    tipps: [
      "Prüfe jeden Takt einzeln. Die obere Zahl der Taktart sagt, wie viele Zählzeiten in einen Takt gehören.",
      stufe >= 3
        ? "Zähle: Viertelnote und Viertelpause 1, halbe Note 2, ganze Note 4, Achtelnote und Achtelpause je 0,5, punktierte Viertelnote 1,5, punktierte halbe Note 3."
        : stufe >= 2
          ? "Zähle: Viertelnote und Viertelpause 1, halbe Note 2, ganze Note 4, Achtelnote und Achtelpause je 0,5."
          : "Zähle: Viertelnote und Viertelpause zählen 1, halbe Note und halbe Pause 2, eine ganze Note 4.",
      "Zähle die Zählzeiten jedes Takts zusammen und vergleiche mit der Zahl oben. Einer der Takte weicht ab.",
    ],
    erklaerung: `Im ${taktName(takt)} gehören ${zaehlzeiten(takt.z * 4)} in jeden Takt. Der falsche Takt hat ${zaehlzeiten(falschViertel * 4)}, er ist ${zuVoll ? "zu voll" : "nicht voll"}.`,
    reiz: taktartBild(takt),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Einträge

const WERT_STUFEN = { 1: "Ganze, halbe und Viertel.", 2: "Dazu Achtel.", 3: "Dazu Sechzehntel und punktierte Noten." } as const;
const TAKT_STUFEN = { 1: "Viertel, halbe und ganze Noten.", 2: "Dazu Achtel und Viertelpausen.", 3: "Dazu punktierte Noten." } as const;

export const JG5_1_EINTRAEGE: readonly Katalogeintrag[] = [
  eintrag(BEGRIFFE, { id: "mu5-fachbegriffe-rhythmus", format: "S", titel: "Fachbegriffe", beschreibung: "Metrum, Takt, Rhythmus und weitere Begriffe ihrer Bedeutung zuordnen.", stufen: { 1: "Metrum, Takt, Rhythmus und weitere Begriffe." }, generator: begriffAufgabe }),
  eintrag(BEGRIFFE, { id: "mu5-fachbegriffe-zuordnen", format: "Z", titel: "Fachbegriffe zuordnen", beschreibung: "Jedem Begriff seine Bedeutung zuordnen.", stufen: { 1: "Drei Begriffe.", 2: "Vier Begriffe, dazu eine Bedeutung ohne Paar." }, generator: begriffZuordnenAufgabe }),
  eintrag(WERTE, { id: "mu5-notenwert-benennen", format: "S", titel: "Notenwerte erkennen", beschreibung: "Notenwerte am Zeichen erkennen und das Zeichen zum Namen finden.", stufen: WERT_STUFEN, generator: notenwertAufgabe }),
  eintrag(WERTE, { id: "mu5-pause-benennen", format: "S", titel: "Pausen erkennen", beschreibung: "Pausenzeichen erkennen und benennen.", stufen: { 1: "Ganze, halbe und Viertelpause.", 2: "Dazu die Achtelpause.", 3: "Dazu die Sechzehntelpause." }, generator: pauseAufgabe }),
  eintrag(WERTE, { id: "mu5-notenwert-zuordnen", format: "Z", titel: "Noten und Pausen zuordnen", beschreibung: "Zeichen von Noten und Pausen ihrem Namen zuordnen.", stufen: { 1: "Ganze, halbe und Viertel.", 2: "Dazu Achtel.", 3: "Dazu Sechzehntel und punktierte Noten." }, generator: notenwertZuordnenAufgabe }),
  eintrag(WERTE, { id: "mu5-note-pause-zuordnen", format: "Z", titel: "Note und Pause zuordnen", beschreibung: "Zu jeder Note die Pause finden, die genauso lange dauert.", stufen: { 1: "Drei Paare aus ganzen, halben, Viertel- und Achtelwerten.", 2: "Vier Paare, dazu Sechzehntel, Noten und Pausen auf beiden Seiten.", 3: "Vier Paare und eine Karte ohne Paar." }, generator: notePauseZuordnenAufgabe }),
  eintrag(WERTE, { id: "mu5-notenwerte-vergleichen", format: "S", titel: "Notenwerte vergleichen", beschreibung: "Wie lange dauern Noten im Vergleich zueinander?", stufen: { 1: "Ganze, halbe und Viertel, auch zwei Noten zusammen.", 2: "Dazu Achtel.", 3: "Mit Sechzehnteln und punktierten Noten." }, generator: vergleichAufgabe }),
  eintrag(TAKTARTEN, { id: "mu5-taktart-bestimmen", format: "S", titel: "Taktart bestimmen", beschreibung: "Schläge in den Takten zählen und die Taktart finden.", stufen: TAKT_STUFEN, generator: taktartAufgabe }),
  eintrag(TAKTARTEN, { id: "mu5-betonung", format: "S", titel: "Betonte Schläge", beschreibung: "Betonte Schläge einer Taktart zuordnen.", stufen: { 1: "Zu den betonten Schlägen die Taktart finden, manchmal mit Schlägen vor dem ersten Takt.", 2: "Dazu zur Taktart die betonten Schläge finden." }, generator: betonungAufgabe }),
  eintrag(TAKTARTEN, { id: "mu5-zaehlzeiten", format: "S", titel: "Zählzeiten", beschreibung: "Finden, auf welcher Zählzeit eine Note beginnt.", stufen: { 1: "Viertel, halbe und ganze Noten.", 2: "Dazu Achtel und Viertelpausen.", 3: "Achtelpaare: erste oder zweite Achtelnote, Zählzeit mit „und“." }, generator: zaehlzeitAufgabe }),
  eintrag(TAKTARTEN, { id: "mu5-takt-vervollstaendigen", format: "S", titel: "Takt vervollständigen", beschreibung: "Die fehlende Note oder Pause finden, damit der Takt voll ist.", stufen: TAKT_STUFEN, generator: vervollstaendigenAufgabe }),
  eintrag(TAKTARTEN, { id: "mu5-takt-fehler", format: "S", titel: "Welcher Takt stimmt nicht?", beschreibung: "Unter vier Takten den finden, der nicht zur Taktart passt.", stufen: { 1: "Viertel, halbe und ganze Noten, Viertelpause und halbe Pause; 3/4 und 4/4.", 2: "Dazu 2/4, Achtel und Achtelpausen.", 3: "Dazu punktierte Noten und Synkopen." }, generator: taktFehlerAufgabe }),
];
