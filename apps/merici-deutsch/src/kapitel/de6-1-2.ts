/** de6-1-2 Zeitformen des Verbs: erkennen, haben oder sein, bilden, Schritt für Schritt umformen. */
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import type { AufgabeW, FalschWort } from "@app/src/content/sprache/aufgaben";
import type { Level } from "@app/src/content/types";
import { zufall, type Zufall } from "@app/src/content/sprache/zufall";
import { auswahl, drei, wort } from "@app/src/content/sprache/bau";
import { eintrag, gross, kopfVon, schritt } from "./de6-gemeinsam";
import { FALLEN, MIT_AKKUSATIV, SCHWACH, STARK, VERBEN, type Verb, type Zeit } from "./de6-1-2-daten";

const ORT = "de6-1-2";

type Person = 0 | 1 | 2 | 3 | 4 | 5;
interface Subjekt { text: string; p: Person }
const SUBJEKTE: readonly Subjekt[] = [
  { text: "ich", p: 0 }, { text: "du", p: 1 }, { text: "er", p: 2 }, { text: "Amira", p: 2 }, { text: "Jonas", p: 2 }, { text: "Mila", p: 2 },
  { text: "wir", p: 3 }, { text: "ihr", p: 4 }, { text: "die Kinder", p: 5 }, { text: "die Zwillinge", p: 5 },
];
/** ich, er und die Mehrzahl: dort sind alle Verbformen ohne Sonderfälle */
const EINFACH = SUBJEKTE.filter((s) => s.p !== 1 && s.p !== 4);

const HABEN = ["habe", "hast", "hat", "haben", "habt", "haben"];
const SEIN = ["bin", "bist", "ist", "sind", "seid", "sind"];
const HATTE = ["hatte", "hattest", "hatte", "hatten", "hattet", "hatten"];
const WAR = ["war", "warst", "war", "waren", "wart", "waren"];
const WERDEN = ["werde", "wirst", "wird", "werden", "werdet", "werden"];

const perfektHilf = (v: Verb, p: Person) => (v.aux === "s" ? SEIN : HABEN)[p];
const plusqHilf = (v: Verb, p: Person) => (v.aux === "s" ? WAR : HATTE)[p];
const praesens = (v: Verb, p: Person) => (p === 0 ? v.ich : p === 2 ? v.er : v.inf);
const praeteritum = (v: Verb, p: Person) => (p === 0 || p === 2 ? v.prt : v.prt.endsWith("e") ? `${v.prt}n` : `${v.prt}en`);

const NAME: Readonly<Record<Zeit, string>> = { ps: "Präsens", pt: "Präteritum", pf: "Perfekt", pq: "Plusquamperfekt", fu: "Futur I" };
const SCHL: Readonly<Record<Zeit, string>> = { ps: "praesens", pt: "praeteritum", pf: "perfekt", pq: "plusquamperfekt", fu: "futur" };

function satzIn(v: Verb, s: Subjekt, z: Zeit): string {
  const kopf = gross(s.text);
  switch (z) {
    case "ps": return `${kopf} ${praesens(v, s.p)} ${v.rest}.`;
    case "pt": return `${kopf} ${praeteritum(v, s.p)} ${v.rest}.`;
    case "pf": return `${kopf} ${perfektHilf(v, s.p)} ${v.rest} ${v.part}.`;
    case "pq": return `${kopf} ${plusqHilf(v, s.p)} ${v.rest} ${v.part}.`;
    case "fu": return `${kopf} ${WERDEN[s.p]} ${v.rest} ${v.inf}.`;
  }
}

// ---------------------------------------------------------------- Zeitform erkennen

const ZEIT_PROBE: Readonly<Record<Zeit, string>> = {
  ps: "Steht das Verb wirklich allein in der Gegenwartsform, ohne Hilfsverb? Schau dir alle Verbteile an.",
  pt: "Ist es eine einfache Vergangenheitsform in einem einzigen Wort? Prüfe, wie viele Verbteile der Satz hat.",
  pf: "Gibt es ein Hilfsverb in der Gegenwartsform und dazu eine Form mit meist „ge-“? Prüfe beide Teile genau.",
  pq: "Steht das Hilfsverb selbst in der Vergangenheit und gehört eine Form mit meist „ge-“ dazu? Prüfe beide Teile.",
  fu: "Gibt es eine Form von „werden“ und dazu eine Grundform? Prüfe beide Teile.",
};
const ZEIT_REGEL: Readonly<Record<Zeit, string>> = {
  ps: "Das Präsens ist die Verbform der Gegenwart ohne Hilfsverb.",
  pt: "Das Präteritum ist die einfache Vergangenheit in einem Wort.",
  pf: "Das Perfekt bildest du mit „haben“ oder „sein“ im Präsens und dem Partizip II.",
  pq: "Das Plusquamperfekt bildest du mit „hatte“ oder „war“ und dem Partizip II.",
  fu: "Das Futur I bildest du mit „werden“ im Präsens und dem Infinitiv.",
};

function erkennen(seed: number, stufe: Level) {
  const rng = zufall(seed);
  const zeiten: Zeit[] = stufe === 1 ? ["ps", "pt", "pf", "fu"] : ["ps", "pt", "pf", "pq", "fu"];
  let zeit: Zeit, satz: string;
  if (stufe < 3) {
    zeit = rng.pick(zeiten);
    satz = satzIn(rng.pick(VERBEN), rng.pick(EINFACH), zeit);
  } else {
    zeit = rng.pick(zeiten);
    satz = rng.pick(FALLEN.filter((f) => f.zeit === zeit)).satz;
  }
  const ablenker = rng.auswahl(zeiten.filter((z) => z !== zeit), stufe === 1 ? 2 : 3).map((z) => ({ text: NAME[z], fehlercode: `${SCHL[z]}-gewaehlt`, hinweis: ZEIT_PROBE[z] }));
  const kopf = kopfVon("de6-zeit-erkennen", ORT, seed, {
    titel: "Welche Zeitform?",
    auftrag: "In welcher Zeitform steht der Satz?",
    tipps: drei(
      "Suche zuerst alle Wörter im Satz, die zum Verb gehören.",
      "Zähle die Verbteile: Ist es ein Wort oder gibt es ein Hilfsverb mit einer zweiten Form am Ende?",
      stufe === 3 ? "Lass Zeitwörter wie „morgen“ beiseite und bestimme nur die Form der Verbteile." : "Prüfe bei einem Hilfsverb, in welcher Zeit es selbst steht und welche Form am Satzende folgt.",
    ),
    erklaerung: `Der Satz steht im ${NAME[zeit]}. ${ZEIT_REGEL[zeit]}`,
  });
  return auswahl(rng, kopf, NAME[zeit], ablenker, { reiz: { art: "text", text: satz, sprache: "de" } });
}

// ---------------------------------------------------------------- haben oder sein

/** „bleiben“ nimmt „sein“, obwohl weder Ort noch Zustand wechseln */
const AUSNAHME = "bleiben";
const regelTipp = (v: Verb, regel: string) => (v.inf === AUSNAHME
  ? "„bleiben“ ist eine Ausnahme: Die Regel über Bewegung und Veränderung hilft hier nicht. Sprich beide Möglichkeiten laut."
  : regel);
const ausnahmeSatz = (v: Verb) => (v.inf === AUSNAHME ? " Das ist eine Ausnahme, denn dabei wechseln weder Ort noch Zustand."
  : MIT_AKKUSATIV.has(v.inf) ? " Auf „Wen oder was?“ gibt es hier eine Antwort (Akkusativobjekt), dann steht immer „haben“." : "");
const vertauschtHinweis = (v: Verb) => {
  if (v.inf === AUSNAHME) return "„bleiben“ ist eine Ausnahme von der Regel über Bewegung und Veränderung. Sprich den Satz mit beiden Hilfsverben laut.";
  if (MIT_AKKUSATIV.has(v.inf)) return `Frage bei „${v.inf}“ im Satz „Wen oder was?“. Gibt es darauf eine Antwort, gilt die Bewegungsregel nicht.`;
  return `Denke an „${v.inf}“: Wechselt dabei jemand den Ort oder den Zustand?`;
};

function hilfsverbOptionen(v: Verb, s: Subjekt, plusq: boolean, rng: Zufall) {
  const h = plusq ? HATTE : HABEN;
  const sn = plusq ? WAR : SEIN;
  const eigen = v.aux === "s" ? sn : h;
  const anders = v.aux === "s" ? h : sn;
  const andere = rng.pick(([0, 1, 2, 3, 4, 5] as const).filter((p) => eigen[p] !== eigen[s.p] && anders[p] !== anders[s.p]));
  return {
    richtig: eigen[s.p],
    ablenker: [
      { text: anders[s.p], fehlercode: "hilfsverb-vertauscht", hinweis: vertauschtHinweis(v) },
      { text: eigen[andere], fehlercode: "hilfsverb-person", hinweis: `Schau noch einmal, wer handelt: Die Form muss zu „${s.text}“ passen.` },
      { text: anders[andere], fehlercode: "hilfsverb-und-person", hinweis: `Prüfe zwei Dinge: welches Hilfsverb zu „${v.inf}“ gehört und welche Form zu „${s.text}“ passt.` },
    ],
  };
}

const luecke = (v: Verb, s: Subjekt) => `${gross(s.text)} ___ ${v.rest} ${v.part}.`;

function habenSein(seed: number, stufe: Level) {
  const rng = zufall(seed);
  const aux = rng.pick(["h", "s"] as const);
  const v = rng.pick(VERBEN.filter((x) => x.aux === aux));
  const plusq = stufe === 3;
  const s = rng.pick(stufe === 1 ? EINFACH : SUBJEKTE);
  const { richtig, ablenker } = hilfsverbOptionen(v, s, plusq, rng);
  const kopf = kopfVon("de6-zeit-haben-sein", ORT, seed, {
    titel: "haben oder sein?",
    auftrag: plusq ? "Ergänze das Hilfsverb so, dass der Satz im Plusquamperfekt steht." : "Ergänze das Hilfsverb so, dass der Satz im Perfekt steht.",
    tipps: drei(
      "Diese Zeitformen brauchen ein Hilfsverb. Zwei Verben kommen dafür infrage.",
      regelTipp(v, "Verben ohne Akkusativobjekt, die einen Ortswechsel oder Zustandswechsel ausdrücken, bilden die Form anders als die meisten. Prüfe mit „Wen oder was?“."),
      `Sprich den Satz mit „${v.inf}“ laut vor dich hin und achte darauf, wer handelt: ${s.text}.`,
    ),
    erklaerung: `„${v.inf}“ bildet ${plusq ? "das Plusquamperfekt" : "das Perfekt"} mit „${aux === "s" ? "sein" : "haben"}“, zu „${s.text}“ gehört „${richtig}“.${ausnahmeSatz(v)}`,
  });
  return auswahl(rng, kopf, richtig, ablenker, { reiz: { art: "text", text: luecke(v, s), sprache: "de" } });
}

// ---------------------------------------------------------------- Verbform bilden

function ohneDoppelte(loesung: string, liste: readonly FalschWort[]): FalschWort[] {
  const gesehen = new Set([loesung.toLocaleLowerCase("de")]);
  return liste.filter((f) => {
    const k = f.eingabe.toLocaleLowerCase("de");
    if (gesehen.has(k)) return false;
    gesehen.add(k);
    return true;
  });
}

const stamm = (inf: string) => inf.replace(/e?n$/, "");
const regelmaessig = (v: Verb, p: Person) => `${stamm(v.inf)}${/[td]$/.test(stamm(v.inf)) ? "e" : ""}te${p === 3 || p === 5 ? "n" : ""}`;

function bilden(seed: number, stufe: Level): AufgabeW {
  const rng = zufall(seed);
  const s = rng.pick(stufe === 3 ? SUBJEKTE : EINFACH);
  const v = rng.pick(stufe === 1 ? SCHWACH : stufe === 2 ? STARK : VERBEN);
  const z: Zeit = stufe === 3 ? rng.pick(["pf", "pq", "fu"] as const) : "pt";
  let loesung: string;
  const weitere: string[] = [];
  let falsch: FalschWort[];
  if (stufe < 3) {
    loesung = praeteritum(v, s.p);
    const anderePerson: Person = s.p === 0 || s.p === 2 ? 3 : 2;
    falsch = [
      { eingabe: praesens(v, s.p), fehlercode: "praesens-statt-praeteritum", hinweis: "Das ist die Form für jetzt. Gesucht ist die Form für die Vergangenheit." },
      { eingabe: praeteritum(v, anderePerson), fehlercode: "verbform-person", hinweis: `Die Zeit passt, aber die Endung passt nicht zu „${s.text}“.` },
      { eingabe: v.part, fehlercode: "partizip-allein", hinweis: "Das ist das Partizip II, es braucht ein Hilfsverb. Gesucht ist die Vergangenheit in einem Wort." },
      { eingabe: `${perfektHilf(v, s.p)} ${v.part}`, fehlercode: "perfekt-statt-praeteritum", hinweis: "Das sind zwei Wörter. Gesucht ist die Vergangenheit in einem einzigen Wort." },
      ...(stufe === 2 ? [{ eingabe: regelmaessig(v, s.p), fehlercode: "stark-wie-schwach", hinweis: `„${v.inf}“ ist ein starkes Verb. Hier hängst du nicht einfach eine Endung an, der Stamm ändert sich.` }] : []),
    ];
  } else {
    const hilf = z === "pf" ? perfektHilf(v, s.p) : z === "pq" ? plusqHilf(v, s.p) : WERDEN[s.p];
    const zweite = z === "fu" ? v.inf : v.part;
    loesung = `${hilf} ${zweite}`;
    weitere.push(`${hilf} ${v.rest} ${zweite}`);
    const vertauscht = (v.aux === "s" ? (z === "pq" ? HATTE : HABEN) : z === "pq" ? WAR : SEIN)[s.p];
    falsch = [
      ...(z === "fu"
        ? [{ eingabe: `${WERDEN[s.p]} ${v.part}`, fehlercode: "futur-mit-partizip", hinweis: "Nach „werden“ steht im Futur die Grundform des Verbs." }]
        : [
          { eingabe: `${vertauscht} ${v.part}`, fehlercode: "hilfsverb-vertauscht", hinweis: `Prüfe, welches der beiden Hilfsverben zu „${v.inf}“ gehört.` },
          { eingabe: `${z === "pf" ? plusqHilf(v, s.p) : perfektHilf(v, s.p)} ${v.part}`, fehlercode: "hilfsverb-zeit", hinweis: "Prüfe, in welcher Zeit das Hilfsverb stehen muss." },
        ]),
      { eingabe: praeteritum(v, s.p), fehlercode: "praeteritum-statt-zusammengesetzt", hinweis: "Die gesuchte Form besteht aus zwei Wörtern." },
      { eingabe: `${zweite} ${hilf}`, fehlercode: "verbteile-vertauscht", hinweis: "Schreibe zuerst das Hilfsverb und dann die zweite Verbform." },
    ];
  }
  const kopf = kopfVon("de6-zeit-bilden", ORT, seed, {
    titel: "Bilde die Zeitform",
    // Stufe 3 mit Ergänzung: Sie legt fest, ob das Verb „haben“ oder „sein“ braucht (den Schlitten ziehen, nach Berlin ziehen)
    auftrag: stufe < 3 ? `Setze „${v.inf}“ für „${s.text}“ ins ${NAME[z]}.` : `Setze „${v.inf}“ (wie in „${v.rest} ${v.inf}“) für „${s.text}“ ins ${NAME[z]}.`,
    tipps: stufe < 3
      ? drei(
        "Gesucht ist die einfache Vergangenheit, wie man sie in Erzählungen liest.",
        "Starke Verben ändern ihren Stammvokal, schwache bekommen ein -te.",
        `Beginne einen Erzählsatz mit „Damals …“ und setze „${v.inf}“ für „${s.text}“ ein.`,
      )
      : drei(
        `Überlege, aus welchen zwei Teilen das ${NAME[z]} besteht.`,
        z === "fu" ? "Ein Teil ist eine Form von „werden“." : "Ein Teil ist eine Form von „haben“ oder „sein“, der andere das Partizip II.",
        `Achte darauf, dass der erste Teil zu „${s.text}“ passt.`,
      ),
    erklaerung: `Richtig ist „${s.text} ${loesung}“. ${ZEIT_REGEL[z]}`,
  });
  // auch mit mitgeschriebenem Subjekt richtig
  const loesungen = [loesung, ...weitere].flatMap((l) => [l, `${s.text} ${l}`]).filter((l) => l.length <= 40);
  return wort(kopf, "de", loesungen, { vor: s.text, gross: false, falsch: ohneDoppelte(loesung, falsch) });
}

// ---------------------------------------------------------------- Kette: umformen

function partizipFalsch(v: Verb): FalschWort[] {
  const s = stamm(v.inf);
  return ohneDoppelte(v.part, [
    { eingabe: v.inf, fehlercode: "infinitiv-statt-partizip", hinweis: "Das ist die Form aus dem Wörterbuch. Gefragt ist das Partizip II." },
    { eingabe: v.prt, fehlercode: "praeteritum-statt-partizip", hinweis: "Das ist die einfache Vergangenheit. Gefragt ist die Form, die zusammen mit einem Hilfsverb steht." },
    { eingabe: `ge${s}t`, fehlercode: "partizip-falsch-gebildet", hinweis: `Sprich einen Satz über gestern, der mit „Er“ beginnt, und höre auf Endung und Vokal.` },
    { eingabe: `ge${v.inf}`, fehlercode: "partizip-endung", hinweis: "Prüfe den Stamm und die Endung des Partizips." },
  ]);
}

function partizipSchritt(v: Verb, seed: number) {
  return schritt(wort(kopfVon("de6-zeit-umformen", ORT, seed, {
    titel: "Partizip II",
    auftrag: `Wie lautet das Partizip II von „${v.inf}“?`,
    tipps: drei("Das Partizip II steht nach „haben“ oder „sein“.", "Es beginnt oft mit „ge-“ und endet auf -t oder -en.", `Bilde einen Satz über gestern mit „${v.inf}“, der mit „Ich“ beginnt. Welche Form steht ganz am Ende?`),
    erklaerung: `Das Partizip II von „${v.inf}“ heißt „${v.part}“.`,
  }), "de", [v.part], { gross: false, falsch: partizipFalsch(v) }));
}

function umformen(seed: number, stufe: Level) {
  const rng = zufall(seed);
  const aux = rng.pick(["h", "s"] as const);
  const v = rng.pick(VERBEN.filter((x) => x.aux === aux && x.inf !== x.part && (stufe === 1 || STARK.includes(x))));
  const s = rng.pick(EINFACH);
  const ausgang = satzIn(v, s, stufe === 3 ? "pt" : "ps");
  const ziel: Zeit = stufe === 2 ? "pq" : "pf";
  const hilf = ziel === "pq" ? plusqHilf(v, s.p) : perfektHilf(v, s.p);
  const k = (titel: string, auftrag: string, tipps: readonly [string, string, string], erklaerung: string) => kopfVon("de6-zeit-umformen", ORT, seed, { titel, auftrag, tipps, erklaerung });
  const hilfTipps = drei("Entscheide zuerst, welches der beiden Hilfsverben zum Verb passt.", regelTipp(v, "Bei Ortswechsel und Zustandswechsel gilt eine eigene Regel, aber nur ohne Akkusativobjekt. Prüfe mit „Wen oder was?“."), `Die Form muss zu „${s.text}“ passen.`);
  const erklHilf = `„${v.inf}“ braucht „${v.aux === "s" ? "sein" : "haben"}“, zu „${s.text}“ gehört „${hilf}“.${ausnahmeSatz(v)}`;
  let erster;
  if (stufe === 1) {
    const o = hilfsverbOptionen(v, s, false, rng);
    erster = schritt(auswahl(rng, k("Hilfsverb", `Welches Hilfsverb braucht „${s.text}“ im Perfekt?`, hilfTipps, erklHilf), o.richtig, o.ablenker));
  } else {
    const vertauscht = (v.aux === "s" ? (ziel === "pq" ? HATTE : HABEN) : ziel === "pq" ? WAR : SEIN)[s.p];
    const andereZeit = ziel === "pq" ? perfektHilf(v, s.p) : plusqHilf(v, s.p);
    erster = schritt(wort(k("Hilfsverb", `Schreibe das Hilfsverb für „${s.text}“ im ${NAME[ziel]}.`, hilfTipps, erklHilf), "de", [hilf, `${s.text} ${hilf}`], {
      gross: false,
      falsch: ohneDoppelte(hilf, [
        { eingabe: vertauscht, fehlercode: "hilfsverb-vertauscht", hinweis: `Prüfe, welches der beiden Hilfsverben zu „${v.inf}“ gehört.` },
        { eingabe: andereZeit, fehlercode: "hilfsverb-zeit", hinweis: "Prüfe, in welcher Zeit das Hilfsverb stehen muss." },
      ]),
    }));
  }
  const schritte = [erster, partizipSchritt(v, seed)];
  if (stufe === 3) {
    schritte.unshift(schritt(wort(k("Grundform", `Wie heißt die Grundform des Verbs im Satz?`,
      drei("Die Grundform steht so im Wörterbuch.", "Überlege, welches Verb hinter der Vergangenheitsform steckt.", `Ergänze: „Damals ${praeteritum(v, s.p)} ${s.text}. Heute möchte ich auch …“`),
      `„${praeteritum(v, s.p)}“ ist das Präteritum von „${v.inf}“.`), "de", [v.inf], {
      gross: false,
      falsch: ohneDoppelte(v.inf, [
        { eingabe: praeteritum(v, s.p), fehlercode: "form-abgeschrieben", hinweis: "Das ist die Form aus dem Satz. Gesucht ist die Grundform." },
        { eingabe: v.er, fehlercode: "praesens-statt-infinitiv", hinweis: "Das ist eine Form mit Person. Gesucht ist die Grundform auf -n oder -en." },
        { eingabe: v.part, fehlercode: "partizip-allein", hinweis: "Das ist das Partizip II. Gesucht ist die Grundform." },
      ]),
    })));
  }
  return {
    ...kopfVon("de6-zeit-umformen", ORT, seed, {
      titel: "Schritt für Schritt umformen",
      auftrag: `Forme den Satz Schritt für Schritt ins ${NAME[ziel]} um.`,
      tipps: drei("Lies den Satz und suche das Verb.", `Das ${NAME[ziel]} besteht aus zwei Verbteilen.`, "Bearbeite erst den einen Teil, dann den anderen."),
      erklaerung: `${satzIn(v, s, ziel)} ${ZEIT_REGEL[ziel]}`,
    }),
    format: "C" as const,
    reiz: { art: "text" as const, text: ausgang, sprache: "de" as const },
    schritte,
    inhalt: `${s.text} ${v.inf} ${ziel}`,
  };
}

export const EINTRAEGE: readonly Katalogeintrag[] = [
  eintrag("de6-zeit-erkennen", "S", ORT, "Welche Zeitform?", "Die Zeitform eines Satzes bestimmen.",
    { 1: "Präsens, Präteritum, Perfekt, Futur I", 2: "mit Plusquamperfekt", 3: "Sätze mit irreführenden Zeitwörtern und „werden“" }, erkennen),
  eintrag("de6-zeit-haben-sein", "S", ORT, "haben oder sein?", "Das passende Hilfsverb im Satz wählen.",
    { 1: "Perfekt mit ich, er und Mehrzahl", 2: "Perfekt mit allen Personen", 3: "Plusquamperfekt" }, habenSein),
  eintrag("de6-zeit-bilden", "W", ORT, "Bilde die Zeitform", "Eine Verbform selbst schreiben.",
    { 1: "Präteritum schwacher Verben", 2: "Präteritum starker Verben", 3: "Perfekt, Plusquamperfekt und Futur I" }, bilden),
  eintrag("de6-zeit-umformen", "C", ORT, "Schritt für Schritt umformen", "Einen Satz in eine zusammengesetzte Zeitform bringen.",
    { 1: "vom Präsens ins Perfekt", 2: "vom Präsens ins Plusquamperfekt", 3: "vom Präteritum ins Perfekt, mit Grundform" }, umformen),
];

export const TAGS: Readonly<Record<string, string>> = {
  ...Object.fromEntries((Object.keys(SCHL) as Zeit[]).map((z) => [`${SCHL[z]}-gewaehlt`, `${NAME[z]} gewählt`])),
  "hilfsverb-vertauscht": "haben und sein verwechselt",
  "hilfsverb-person": "Hilfsverb passt nicht zur Person",
  "hilfsverb-und-person": "Hilfsverb und Person falsch",
  "hilfsverb-zeit": "Hilfsverb in falscher Zeit",
  "praesens-statt-praeteritum": "Präsens statt Präteritum",
  "verbform-person": "Endung passt nicht zur Person",
  "partizip-allein": "nur das Partizip",
  "perfekt-statt-praeteritum": "Perfekt statt Präteritum",
  "stark-wie-schwach": "starkes Verb schwach gebeugt",
  "futur-mit-partizip": "Futur mit Partizip",
  "praeteritum-statt-zusammengesetzt": "Präteritum statt zweiteiliger Form",
  "verbteile-vertauscht": "Verbteile vertauscht",
  "infinitiv-statt-partizip": "Grundform statt Partizip",
  "praeteritum-statt-partizip": "Präteritum statt Partizip",
  "partizip-falsch-gebildet": "Partizip falsch gebildet",
  "partizip-endung": "Partizip-Endung falsch",
  "form-abgeschrieben": "Satzform statt Grundform",
  "praesens-statt-infinitiv": "Personalform statt Grundform",
};
