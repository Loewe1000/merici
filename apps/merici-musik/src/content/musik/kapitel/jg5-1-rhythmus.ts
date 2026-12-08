/**
 * Jahrgang 5, Kapitel 1 „Rhythmus“: Fachbegriffe (Metrum, Takt, Rhythmus), Notenwerte und Pausen, Taktarten.
 * Rhythmen stehen auf einer Linie (Rhythmusschrift), Achtel einer Zählzeit mit Balken.
 */
import { dauer, istGerade, taktDauer, taktName, wertName, type RhythmusElement, type Taktart, type Wert } from "@schule/noten/src/rhythmus";
import type { Level } from "../../types";
import type { AufgabeS, Option, ZeilenElement } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf, mischeOptionen } from "./hilfen";

const BEGRIFFE = "jg5-1-1";
const WERTE = "jg5-1-2";
const TAKTARTEN = "jg5-1-3";

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const mitArtikel = (e: RhythmusElement) => `eine ${wertName(e)}`;
/** Dativ mit Artikel: „einer Viertelnote“, „einer halben Note“, „einer punktierten halben Note“ */
const mitEiner = (e: RhythmusElement) => `einer ${wertName(e).replace(/\b(ganze|halbe|punktierte)\b/g, "$1n")}`;
const PLURAL: Record<Wert, string> = { 1: "ganze Noten", 2: "halbe Noten", 4: "Viertelnoten", 8: "Achtelnoten", 16: "Sechzehntelnoten" };

// ---------------------------------------------------------------- 1.1 Fachbegriffe

const BEGRIFF_LISTE: readonly { begriff: string; bedeutung: string }[] = [
  { begriff: "Metrum", bedeutung: "der gleichmäßige Grundschlag der Musik, auch Puls genannt" },
  { begriff: "Takt", bedeutung: "ein Abschnitt zwischen zwei Taktstrichen mit gleich vielen Schlägen, der erste ist betont" },
  { begriff: "Rhythmus", bedeutung: "die Folge von langen und kurzen Tönen und Pausen" },
  { begriff: "Tondauer", bedeutung: "wie lange ein einzelner Ton klingt" },
  { begriff: "Tonhöhe", bedeutung: "wie hoch oder tief ein Ton klingt" },
  { begriff: "Pause", bedeutung: "eine Zeit, in der kein Ton erklingt" },
  { begriff: "Taktstrich", bedeutung: "der senkrechte Strich, der die Noten in Abschnitte teilt" },
  { begriff: "Taktart", bedeutung: "die Angabe am Anfang, wie viele Schläge in einen Takt passen (zum Beispiel 3/4)" },
];

const BEGRIFF_ID = "mu5-fachbegriffe-rhythmus";

function begriffAufgabe(seed: number): AufgabeS {
  const z = zufall(seed);
  const [ziel, ...andere] = z.auswahl(BEGRIFF_LISTE, 4);
  const begriffGesucht = z.next() < 0.6;
  const falsche: Omit<Option, "id">[] = andere.map((b) => ({
    text: begriffGesucht ? b.begriff : gross(b.bedeutung) + ".",
    hinweis: `„${b.begriff}“ bedeutet: ${b.bedeutung}. Gesucht ist etwas anderes.`,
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
    tipps: [
      "Lies genau: Geht es um den gleichmäßigen Schlag, um Gruppen von Schlägen, um lange und kurze Töne oder um einen einzelnen Ton?",
      "Stell dir vor, du wippst mit dem Fuß zu einem Lied. Der Fuß wippt immer gleich schnell. Überlege, zu welcher Beschreibung das passt.",
      "Das Metrum ist der Puls, der Takt ordnet ihn in Gruppen, der Rhythmus ist das Muster aus langen und kurzen Tönen. Streiche zuerst die Antworten, die sicher nicht passen.",
    ],
    erklaerung: `„${ziel.begriff}“ bedeutet: ${ziel.bedeutung}.`,
    ...(begriffGesucht ? { reiz: { art: "text" as const, text: gross(ziel.bedeutung) + "." } } : {}),
    optionen,
    richtig,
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
const merkmal = (e: RhythmusElement) => (e.pause ? MERKMAL_PAUSE[e.wert] : MERKMAL_NOTE[e.wert]) + (e.punkt ? " und einem Punkt dahinter" : "");

function wertePool(stufe: Level, pause: boolean): RhythmusElement[] {
  const werte: Wert[] = stufe === 1 ? [1, 2, 4] : stufe === 2 ? [1, 2, 4, 8] : [1, 2, 4, 8, 16];
  const pool: RhythmusElement[] = werte.map((wert) => (pause ? { wert, pause: true } : { wert }));
  if (stufe === 3 && !pause) pool.push({ wert: 2, punkt: true }, { wert: 4, punkt: true });
  return pool;
}

const einzeln = (e: RhythmusElement) => ({ art: "rhythmus" as const, elemente: [e] });

function wertAufgabe(id: string, seed: number, stufe: Level, pause: boolean): AufgabeS {
  const z = zufall(seed);
  const pool = wertePool(stufe, pause);
  const ziel = z.pick(pool);
  const andere = z.auswahl(pool.filter((e) => e !== ziel), 3);
  // Bei Pausen: dazu die Note mit demselben Wert (Note und Pause verwechselt)
  const mitNote = pause && andere.length < 4 ? [{ wert: ziel.wert } as RhythmusElement] : [];
  const kandidaten = [...andere.slice(0, 3 - mitNote.length), ...mitNote];
  const namenGesucht = z.next() < 0.5;
  const falsche: Omit<Option, "id">[] = kandidaten.map((e) => ({
    text: gross(wertName(e)),
    ...(namenGesucht ? {} : { anzeige: einzeln(e) }),
    hinweis: namenGesucht
      ? `${gross(wertName(e))}: ${merkmal(e)}. Vergleiche mit dem Zeichen im Bild.`
      : `Dieses Zeichen ist ${mitArtikel(e)} (${merkmal(e)}).`,
    fehlercode: pause && !e.pause ? "note-statt-pause" : pause ? "pause-verwechselt" : "wert-verwechselt",
  }));
  const { optionen, richtig } = mischeOptionen(z, { text: gross(wertName(ziel)), ...(namenGesucht ? {} : { anzeige: einzeln(ziel) }) }, falsche);
  const art = pause ? "Pause" : "Note";
  return {
    id,
    seed,
    format: "S",
    ...kopf(WERTE),
    titel: pause ? "Pausen erkennen" : "Notenwerte erkennen",
    auftrag: namenGesucht ? `Wie heißt diese ${art}?` : `Welches Zeichen ist ${mitArtikel(ziel)}?`,
    tipps: pause
      ? [
          "Schau, wo das Zeichen an der Linie liegt und welche Form es hat.",
          "Ganze Pause: hängt unter der Linie. Halbe Pause: sitzt auf der Linie. Viertelpause: Zickzack.",
          "Häkchen zählen wie Fähnchen: ein Häkchen ist die Achtelpause, zwei Häkchen die Sechzehntelpause.",
        ]
      : [
          "Achte auf drei Dinge: Ist der Notenkopf hohl oder gefüllt? Hat die Note einen Hals? Wie viele Fähnchen oder Balken hat sie?",
          "Hohl ohne Hals: ganze Note. Hohl mit Hals: halbe Note. Gefüllt mit Hals: Viertelnote.",
          "Jedes Fähnchen halbiert die Dauer: ein Fähnchen ist eine Achtelnote, zwei Fähnchen eine Sechzehntelnote. Mehrere Noten hängen oft an einem Balken statt an Fähnchen. Ein Punkt verlängert um die Hälfte.",
        ],
    erklaerung: `${gross(mitArtikel(ziel))} erkennst du so: ${merkmal(ziel)}.`,
    ...(namenGesucht ? { reiz: einzeln(ziel) } : {}),
    optionen,
    richtig,
  };
}

const NOTENWERT_ID = "mu5-notenwert-benennen";
const PAUSE_ID = "mu5-pause-benennen";

const notenwertAufgabe = (seed: number, stufe: Level) => wertAufgabe(NOTENWERT_ID, seed, stufe, false);
const pauseAufgabe = (seed: number, stufe: Level) => wertAufgabe(PAUSE_ID, seed, stufe, true);

const VERGLEICH_ID = "mu5-notenwerte-vergleichen";

const VERGLEICHE: Record<Level, readonly [RhythmusElement, Wert][]> = {
  1: [[{ wert: 1 }, 2], [{ wert: 1 }, 4], [{ wert: 2 }, 4]],
  2: [[{ wert: 1 }, 2], [{ wert: 1 }, 4], [{ wert: 2 }, 4], [{ wert: 1 }, 8], [{ wert: 2 }, 8], [{ wert: 4 }, 8]],
  3: [[{ wert: 2, punkt: true }, 4], [{ wert: 4, punkt: true }, 8], [{ wert: 2, punkt: true }, 8], [{ wert: 4 }, 16], [{ wert: 2 }, 16], [{ wert: 1 }, 8], [{ wert: 8 }, 16]],
};

function vergleichAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const [gross_, klein] = z.pick(VERGLEICHE[stufe]);
  const anzahl = dauer(gross_) / (16 / klein);
  type Ablenker = { n: number; hinweis: string; fehlercode: string };
  let ablenker: Ablenker[];
  if (gross_.punkt) {
    // Typische Fehler bei punktierten Noten: Punkt vergessen, Punkt doppelt gezählt, eine Stufe zu viel
    ablenker = [
      { n: (anzahl / 3) * 2, hinweis: "Das wäre die Note ohne Punkt. Der Punkt verlängert die Note um die Hälfte ihres Werts.", fehlercode: "punkt-vergessen" },
      { n: (anzahl / 3) * 4, hinweis: "Du hast den Punkt doppelt gezählt. Er verlängert die Note nur einmal um die Hälfte.", fehlercode: "punkt-doppelt" },
      { n: anzahl * 2, hinweis: "Das sind doppelt so viele, wie wirklich passen. Du hast einen Schritt zu viel gemacht.", fehlercode: "dauer-verdoppelt" },
    ];
  } else {
    // Schritte vom großen zum kleinen Notenwert: 1 Schritt = 2 Noten, 2 Schritte = 4 Noten, ...
    const schritte = Math.log2(anzahl);
    ablenker = [
      { n: anzahl * 2, hinweis: "Das sind doppelt so viele, wie wirklich passen. Du hast einen Schritt zu viel gemacht.", fehlercode: "dauer-verdoppelt" },
      { n: anzahl / 2, hinweis: "Das ist nur halb so viel, wie du brauchst. Du hast einen Schritt zu wenig gemacht.", fehlercode: "dauer-halbiert" },
      schritte >= 3
        ? { n: schritte, hinweis: "Du hast nur die Schritte gezählt. Bei jedem Schritt verdoppelt sich die Anzahl, sie wird nicht um 1 größer.", fehlercode: "schritte-gezaehlt" }
        : { n: anzahl * 4, hinweis: "Das sind viel zu viele. Du hast zwei Schritte zu viel gemacht.", fehlercode: "dauer-vervierfacht" },
    ];
  }
  const falsche: Omit<Option, "id">[] = ablenker.filter((a, i, alle) => Number.isInteger(a.n) && a.n >= 1 && a.n !== anzahl && alle.findIndex((x) => x.n === a.n) === i).map((a) => ({ text: String(a.n), hinweis: a.hinweis, fehlercode: a.fehlercode }));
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
      "Überlege, wie viele Schritte es vom großen zum kleinen Notenwert sind: ganze, halbe, Viertel, Achtel, Sechzehntel.",
      "Bei jedem Schritt nach unten gibt es doppelt so viele Noten, die zusammen gleich lange dauern.",
      gross_.punkt ? "Der Punkt verlängert die Note um die Hälfte: Rechne erst ohne Punkt, dann nimm die Hälfte dazu." : "Gehe vom großen Notenwert Schritt für Schritt nach unten und verdopple jedes Mal.",
    ],
    erklaerung: gross_.punkt
      ? `${gross(mitArtikel({ wert: gross_.wert }))} dauert so lange wie ${ganzeZahl((anzahl / 3) * 2)} ${PLURAL[klein]}. Der Punkt verlängert um die Hälfte, also sind es ${anzahl}.`
      : `Jeder Notenwert dauert doppelt so lange wie der nächstkleinere. ${gross(mitArtikel(gross_))} dauert so lange wie ${anzahl} ${PLURAL[klein]}.`,
    reiz: einzeln(gross_),
    optionen,
    richtig,
  };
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

/** Ein voller Takt mit `viertel` Zählzeiten (nicht nur aus einer einzigen langen Note, außer `ganzeErlaubt`) */
function fuelleTakt(z: Zufall, viertel: number, stufe: Level): RhythmusElement[] {
  const vorrat = bausteine(stufe);
  for (let versuch = 0; versuch < 50; versuch++) {
    const takt: RhythmusElement[] = [];
    let rest = viertel;
    while (rest > 0) {
      const passt = vorrat.filter((b) => b.viertel <= rest);
      const b = z.pick(passt);
      takt.push(...b.elemente);
      rest -= b.viertel;
    }
    if (takt.length >= 2) return takt;
  }
  return Array.from({ length: viertel }, () => ({ wert: 4 as Wert }));
}

const TAKTARTEN_VIERTEL: readonly Taktart[] = [
  { z: 2, n: 4 },
  { z: 3, n: 4 },
  { z: 4, n: 4 },
];
const taktartBild = (t: Taktart) => ({ art: "taktart" as const, takt: t });

const TAKTART_ID = "mu5-taktart-bestimmen";

function taktartAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const takt = z.pick(TAKTARTEN_VIERTEL);
  // Manche Takte bestehen nur aus einer Note: halbe im 2/4, ganze im 4/4, punktierte halbe im 3/4 (erst ab Stufe 3)
  const einzelNote: RhythmusElement | null = takt.z === 2 ? { wert: 2 } : takt.z === 4 ? { wert: 1 } : stufe >= 3 ? { wert: 2, punkt: true } : null;
  const einTakt = () => (einzelNote && z.next() < 0.25 ? [einzelNote] : fuelleTakt(z, takt.z, stufe));
  const elemente = [...einTakt(), ...einTakt()];
  const falsche: Omit<Option, "id">[] = TAKTARTEN_VIERTEL.filter((t) => t !== takt).map((t) => ({
    text: taktName(t),
    anzeige: taktartBild(t),
    hinweis: `Im ${taktName(t)} hätte jeder Takt ${t.z} Viertel. Zähle in einem Takt noch einmal: Eine halbe Note zählt zwei Viertel, eine ganze Note vier Viertel${stufe >= 2 ? ", zwei Achtel zählen ein Viertel" : ""}.`,
    fehlercode: "taktart-falsch",
  }));
  const { optionen, richtig } = mischeOptionen(z, { text: taktName(takt), anzeige: taktartBild(takt) }, falsche);
  return {
    id: TAKTART_ID,
    seed,
    format: "S",
    ...kopf(TAKTARTEN),
    titel: "Taktart bestimmen",
    auftrag: "Welche Taktart passt zu diesem Rhythmus?",
    tipps: [
      "Schau dir einen Takt an, also alles zwischen zwei Taktstrichen.",
      stufe >= 3
        ? "Zähle in Vierteln: Viertelnote und Viertelpause zählen 1, eine halbe Note 2, eine ganze Note 4, zwei Achtel zusammen 1. Eine punktierte halbe Note zählt 3 Viertel. Eine punktierte Viertel und eine Achtel zählen zusammen 2."
        : stufe >= 2
          ? "Zähle in Vierteln: Viertelnote und Viertelpause zählen 1, eine halbe Note 2, eine ganze Note 4, zwei Achtel zusammen 1."
          : "Zähle in Vierteln: Eine Viertelnote zählt 1, eine halbe Note 2, eine ganze Note 4.",
      "So viele Viertel, wie ein Takt hat, steht oben in der Taktart.",
    ],
    erklaerung: `Jeder Takt enthält ${takt.z} Viertel. Darum ist es ein ${taktName(takt)}.`,
    reiz: { art: "rhythmus", elemente, takt, taktartZeigen: false },
    optionen,
    richtig,
  };
}

const VERVOLLSTAENDIGEN_ID = "mu5-takt-vervollstaendigen";

function vervollstaendigenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const takt = z.pick(TAKTARTEN_VIERTEL);
  let elemente: RhythmusElement[] = [];
  let index = 0;
  for (let versuch = 0; versuch < 50; versuch++) {
    elemente = fuelleTakt(z, takt.z, stufe);
    // Stufe 1: die Lücke am Ende; sonst irgendwo, aber nie mitten in einem Achtelpaar
    const moeglich = elemente.map((e, i) => ({ e, i })).filter(({ e, i }) => (stufe === 1 ? i === elemente.length - 1 : e.wert !== 8 || (elemente[i - 1]?.wert !== 8 && elemente[i + 1]?.wert !== 8)));
    if (moeglich.length > 0) {
      index = z.pick(moeglich).i;
      break;
    }
  }
  const fehlt = elemente[index];
  const dFehlt = dauer(fehlt);
  const zeile: ZeilenElement[] = elemente.map((e, i) => (i === index ? { luecke: true, dauer: dFehlt } : e));
  // Antworten mit anderer Dauer als die Lösung (eine Viertelnote und eine Viertelpause wären beide richtig).
  // Die Art (Pause, punktiert) darf die Lösung nicht verraten: Ist die Lösung eine Pause oder punktiert, kommt auch ein Ablenker dieser Art.
  const noten: RhythmusElement[] = [{ wert: 1 }, { wert: 2 }, { wert: 4 }];
  const pausen: RhythmusElement[] = [];
  const punktierte: RhythmusElement[] = [];
  if (stufe >= 2) {
    noten.push({ wert: 8 });
    pausen.push({ wert: 1, pause: true }, { wert: 2, pause: true }, { wert: 4, pause: true }, { wert: 8, pause: true });
  }
  if (stufe >= 3) {
    punktierte.push({ wert: 2, punkt: true }, { wert: 4, punkt: true });
    noten.push(...punktierte);
  }
  const andereDauer = (liste: readonly RhythmusElement[]) => liste.filter((e) => dauer(e) !== dFehlt);
  const pflicht = fehlt.pause ? andereDauer(pausen) : fehlt.punkt ? andereDauer(punktierte) : [];
  const gewaehlt = pflicht.length > 0 ? [z.pick(pflicht)] : [];
  const rest = andereDauer([...noten, ...pausen]).filter((e) => !gewaehlt.some((g) => wertName(g) === wertName(e)));
  const falscheWerte = [...gewaehlt, ...z.auswahl(rest, 3 - gewaehlt.length)];
  const sechzehntelDa = taktDauer(takt) - dFehlt;
  const falsche: Omit<Option, "id">[] = falscheWerte.map((e) => ({
    text: gross(wertName(e)),
    anzeige: einzeln(e),
    hinweis:
      dauer(e) > dFehlt
        ? `Mit ${mitEiner(e)} wäre der Takt zu voll. Ein ${taktName(takt)} hat nur ${takt.z} Viertel.`
        : `Mit ${mitEiner(e)} wäre der Takt noch nicht voll. Zähle, wie viele Viertel schon da sind.`,
    fehlercode: dauer(e) > dFehlt ? "zu-lang" : "zu-kurz",
  }));
  const { optionen, richtig } = mischeOptionen(z, { text: gross(wertName(fehlt)), anzeige: einzeln(fehlt) }, falsche);
  // In Vierteln und Achteln sprechen, nie als Dezimalzahl: „2 Viertel und eine Achtel“
  const viertelDa = Math.floor(sechzehntelDa / 4);
  const achtelDa = (sechzehntelDa % 4) / 2;
  const teile = [viertelDa > 0 ? (viertelDa === 1 ? "eine Viertel" : `${viertelDa} Viertel`) : "", achtelDa > 0 ? "eine Achtel" : ""].filter(Boolean);
  const schonText = teile.join(" und ");
  const schonIst = teile.length === 1 && viertelDa <= 1 ? "ist" : "sind";
  return {
    id: VERVOLLSTAENDIGEN_ID,
    seed,
    format: "S",
    ...kopf(TAKTARTEN),
    titel: "Takt vervollständigen",
    auftrag: "Was gehört in die Lücke, damit der Takt voll ist?",
    tipps: [
      "Die obere Zahl der Taktart sagt, wie viele Viertel in den Takt gehören.",
      stufe >= 3
        ? "Zähle, wie viele Viertel schon da sind. Eine halbe Note zählt 2, zwei Achtel zählen zusammen 1, eine punktierte halbe Note 3. Eine punktierte Viertelnote zählt so viel wie drei Achtel. Eine punktierte Viertel und eine Achtel zählen zusammen 2. Eine Pause zählt wie die Note gleicher Dauer."
        : stufe >= 2
          ? "Zähle, wie viele Viertel schon da sind. Eine halbe Note zählt 2, zwei Achtel zählen zusammen 1. Eine Pause zählt wie die Note gleicher Dauer."
          : "Zähle, wie viele Viertel schon da sind. Eine halbe Note zählt 2, eine Viertelnote 1.",
      "Die Lücke ist so lang wie das, was bis zum vollen Takt noch fehlt.",
    ],
    erklaerung: `Im ${taktName(takt)} gehören ${takt.z} Viertel in jeden Takt. Ohne die Lücke ${schonIst} schon ${schonText} da. Es fehlt ${mitArtikel(fehlt)}.`,
    reiz: { art: "rhythmus", elemente: zeile, takt },
    optionen,
    richtig,
  };
}

const GERADE_ID = "mu5-taktart-gerade-ungerade";

/** Stufe 1: nur Taktarten mit Viertel als Schlag. Stufe 2: dazu 2/2, 3/2 und 3/8 (untere Zahl wird erklärt). */
const GERADE_1: readonly Taktart[] = [{ z: 2, n: 4 }, { z: 4, n: 4 }, { z: 6, n: 4 }];
const UNGERADE_1: readonly Taktart[] = [{ z: 3, n: 4 }, { z: 5, n: 4 }];
const GERADE_2: readonly Taktart[] = [...GERADE_1, { z: 2, n: 2 }];
const UNGERADE_2: readonly Taktart[] = [...UNGERADE_1, { z: 3, n: 8 }, { z: 3, n: 2 }];

function geradeAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const gerade = stufe >= 2 ? GERADE_2 : GERADE_1;
  const ungerade = stufe >= 2 ? UNGERADE_2 : UNGERADE_1;
  const geradeGesucht = z.next() < 0.5;
  const ziel = z.pick(geradeGesucht ? gerade : ungerade);
  const andere = z.auswahl(geradeGesucht ? ungerade : gerade, 3);
  const falsche: Omit<Option, "id">[] = andere.map((t) => ({
    text: taktName(t),
    anzeige: taktartBild(t),
    hinweis: `Der ${taktName(t)} hat ${t.z} Schläge. ${t.z} ist eine ${istGerade(t) ? "gerade" : "ungerade"} Zahl.`,
    fehlercode: "gerade-ungerade",
  }));
  const { optionen, richtig } = mischeOptionen(z, { text: taktName(ziel), anzeige: taktartBild(ziel) }, falsche);
  return {
    id: GERADE_ID,
    seed,
    format: "S",
    ...kopf(TAKTARTEN),
    titel: "Gerade oder ungerade?",
    auftrag: `Welche Taktart ist ${geradeGesucht ? "gerade" : "ungerade"}?`,
    tipps: [
      "Schau nur auf die obere Zahl der Taktart.",
      "Die obere Zahl ist die Zahl der Schläge in einem Takt.",
      stufe >= 2 ? "Gerade Zahlen sind 2, 4 und 6, ungerade sind 3 und 5. Die untere Zahl ist hier egal." : "Gerade Zahlen sind 2, 4 und 6, ungerade sind 3 und 5.",
    ],
    erklaerung: `Der ${taktName(ziel)} hat ${ziel.z} Schläge in jedem Takt. ${ziel.z} ist ${istGerade(ziel) ? "gerade" : "ungerade"}, also ist der ${taktName(ziel)} eine ${istGerade(ziel) ? "gerade" : "ungerade"} Taktart.`,
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Einträge

const WERT_STUFEN = { 1: "Ganze, halbe und Viertel.", 2: "Dazu Achtel.", 3: "Dazu Sechzehntel und punktierte Noten." } as const;
const TAKT_STUFEN = { 1: "Viertel, halbe und ganze Noten.", 2: "Dazu Achtel und Viertelpausen.", 3: "Dazu punktierte Noten." } as const;

export const JG5_1_EINTRAEGE: readonly Katalogeintrag[] = [
  eintrag(BEGRIFFE, { id: "mu5-fachbegriffe-rhythmus", format: "S", titel: "Fachbegriffe", beschreibung: "Metrum, Takt, Rhythmus und weitere Begriffe ihrer Bedeutung zuordnen.", stufen: { 1: "Metrum, Takt, Rhythmus und weitere Begriffe." }, generator: begriffAufgabe }),
  eintrag(WERTE, { id: "mu5-notenwert-benennen", format: "S", titel: "Notenwerte erkennen", beschreibung: "Notenwerte am Zeichen erkennen und das Zeichen zum Namen finden.", stufen: WERT_STUFEN, generator: notenwertAufgabe }),
  eintrag(WERTE, { id: "mu5-pause-benennen", format: "S", titel: "Pausen erkennen", beschreibung: "Pausenzeichen erkennen und benennen.", stufen: { 1: "Ganze, halbe und Viertelpause.", 2: "Dazu die Achtelpause.", 3: "Dazu die Sechzehntelpause." }, generator: pauseAufgabe }),
  eintrag(WERTE, { id: "mu5-notenwerte-vergleichen", format: "S", titel: "Notenwerte vergleichen", beschreibung: "Wie viele kurze Noten dauern so lange wie eine lange?", stufen: { 1: "Ganze, halbe und Viertel.", 2: "Dazu Achtel.", 3: "Mit Sechzehnteln und punktierten Noten." }, generator: vergleichAufgabe }),
  eintrag(TAKTARTEN, { id: "mu5-taktart-bestimmen", format: "S", titel: "Taktart bestimmen", beschreibung: "Schläge in zwei Takten zählen und die Taktart finden.", stufen: TAKT_STUFEN, generator: taktartAufgabe }),
  eintrag(TAKTARTEN, { id: "mu5-takt-vervollstaendigen", format: "S", titel: "Takt vervollständigen", beschreibung: "Die fehlende Note oder Pause finden, damit der Takt voll ist.", stufen: TAKT_STUFEN, generator: vervollstaendigenAufgabe }),
  eintrag(TAKTARTEN, { id: "mu5-taktart-gerade-ungerade", format: "S", titel: "Gerade oder ungerade?", beschreibung: "Gerade und ungerade Taktarten unterscheiden.", stufen: { 1: "Taktarten mit Viertel: 2/4, 3/4, 4/4, 5/4, 6/4.", 2: "Dazu 2/2, 3/2 und 3/8." }, generator: geradeAufgabe }),
];
