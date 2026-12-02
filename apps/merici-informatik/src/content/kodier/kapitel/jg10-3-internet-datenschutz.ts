/**
 * Jahrgang 10, Kapitel 3 Internet und Datenschutz (Unterkapitel jg10-3-1 Suchanfragen, jg10-3-2 Seriosität von Quellen,
 * jg10-3-3 Soziale Netzwerke, jg10-3-4 Datenmissbrauch, jg10-3-5 Sichere Kommunikation, jg10-3-6 Recht und Datenschutz).
 *
 * Je Unterkapitel sechs Übungen: zuerst eine Erarbeitung (Info-Kasten, dann eine leichte Frage), danach geführt vor frei.
 * Alles ist automatisch prüfbar: Diskussionskompetenzen sind als Fallbeispiele mit Auswahl, Zuordnen, Reihenfolge,
 * Tabelle und Lückentext abgebildet. Apps, Seiten und Firmen sind ausgedacht (Adressen enden auf .example).
 *
 * Aufbau der Datei: kleine Bausteine (bauS, fallS, mehrS, bauZ, bauO) und je Unterkapitel die Daten und Generatoren.
 * Jeder Generator zieht seine Fälle, Optionen und Namen mit echtem Zufall aus dem Seed.
 */
import type { Anzeige, AufgabeB, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ, Info, KZelle } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { normalisiere } from "../pruefen";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf } from "./hilfen";

const ORT_SUCHE = "jg10-3-1";
const ORT_QUELLEN = "jg10-3-2";
const ORT_NETZWERKE = "jg10-3-3";
const ORT_MISSBRAUCH = "jg10-3-4";
const ORT_KOMM = "jg10-3-5";
const ORT_RECHT = "jg10-3-6";

// ---------------------------------------------------------------------------
// Bausteine

/** Vornamen aus packages/kern/src/content/names.ts; Pronomen in den Texten passen zur Gruppe (die Namenssperre tauscht nur innerhalb der Gruppe) */
export const NAMEN = ["Lea", "Mia", "Emma", "Hanna", "Mila", "Ida", "Lina", "Nele", "Greta", "Jana", "Tim", "Ole", "Finn", "Jonas", "Paul", "Noah", "Ben", "Milan", "Luca", "Emil"] as const;
const SUCHMASCHINEN = ["Findix", "Suchwolke", "Spürnase", "Schnellfinder"] as const;

const text = (t: string): Anzeige => ({ art: "text", text: t });
const ersetze = (s: string, ph: Readonly<Record<string, string>>): string => Object.entries(ph).reduce((acc, [k, v]) => acc.split(`{${k}}`).join(v), s);
const aufzaehlung = (liste: readonly string[]): string => liste.map((x) => `• ${x}`).join("\n");

/** Eine falsche Antwort mit Rückmeldung und Fehlerart */
interface Falsch {
  t: string;
  h: string;
  c: string;
}
interface Wahl {
  text: string;
  richtig?: boolean;
  hinweis?: string;
  code?: string;
}
interface SKopf {
  id: string;
  seed: number;
  ort: string;
  titel: string;
  auftrag: string;
  info?: Info;
  tipps: readonly [string, string, string];
  erklaerung: string;
  /** Bühne: ein Text oder eine Anzeige; ohne Angabe bleibt die Bühne weg (die Antworten zeigen schon alles) */
  reiz?: string | Anzeige;
}

/** Format S aus fertig gemischten Wahlmöglichkeiten; mit mehreren richtigen Wahlen eine Mehrfachauswahl */
function bauS(k: SKopf, wahlen: readonly Wahl[]): AufgabeS {
  const ids = wahlen.flatMap((w, i) => (w.richtig ? [`o${i}`] : []));
  const reiz = typeof k.reiz === "string" ? text(k.reiz) : k.reiz;
  return {
    id: k.id,
    seed: k.seed,
    format: "S",
    ...kopf(k.ort),
    titel: k.titel,
    auftrag: k.auftrag,
    ...(k.info ? { info: k.info } : {}),
    tipps: k.tipps,
    erklaerung: k.erklaerung,
    reiz: reiz ?? text(k.titel),
    ...(reiz ? {} : { ohneBuehne: true }),
    optionen: wahlen.map((w, i) => ({
      id: `o${i}`,
      anzeige: text(w.text),
      text: w.text,
      ...(w.richtig || !w.hinweis ? {} : { hinweis: w.hinweis, fehlercode: w.code }),
    })),
    richtig: ids[0],
    ...(ids.length > 1 ? { richtigMehrere: ids } : {}),
  };
}

/** Ein Fallbeispiel mit genau einer richtigen Antwort. Platzhalter: {n} Vorname, {f} weiblicher und {m} männlicher Vorname, {e} Suchmaschine. */
interface Fall {
  reiz: string;
  richtig: string;
  falsch: readonly Falsch[];
  /** Satzende nach „Achte besonders darauf, “ (dritter Tipp), ohne die Antwort zu nennen */
  merke: string;
  warum: string;
}

function fallS(z: Zufall, k: Omit<SKopf, "reiz" | "tipps" | "erklaerung"> & { faelle: readonly Fall[]; tipps: readonly [string, string]; vorsatz?: string }): AufgabeS {
  const f = z.pick(k.faelle);
  const ph = { n: z.pick(NAMEN), e: z.pick(SUCHMASCHINEN), f: z.pick(NAMEN.slice(0, 10)), m: z.pick(NAMEN.slice(10)) };
  const s = (x: string) => ersetze(x, ph);
  const falsche = z.auswahl(f.falsch, 3);
  const wahlen = z.mischen<Wahl>([{ text: s(f.richtig), richtig: true }, ...falsche.map((x) => ({ text: s(x.t), hinweis: s(x.h), code: x.c }))]);
  return bauS({ ...k, reiz: s(`${k.vorsatz ?? ""}${f.reiz}`), tipps: [k.tipps[0], k.tipps[1], `Achte besonders darauf, ${s(f.merke)}.`], erklaerung: s(f.warum) }, wahlen);
}

/** Mehrfachauswahl: einige richtige Aussagen aus einem Vorrat, dazu falsche mit Rückmeldung */
function mehrS(
  z: Zufall,
  k: Omit<SKopf, "tipps" | "erklaerung"> & {
    richtig: readonly string[];
    falsch: readonly Falsch[];
    nRichtig: readonly [number, number];
    gesamt: number;
    tipps: readonly [string, string];
    warum: string;
  },
): AufgabeS {
  const nR = z.int(k.nRichtig[0], k.nRichtig[1]);
  const r = z.auswahl(k.richtig, nR);
  const f = z.auswahl(k.falsch, k.gesamt - nR);
  const wahlen = z.mischen<Wahl>([...r.map((t) => ({ text: t, richtig: true })), ...f.map((x) => ({ text: x.t, hinweis: x.h, code: x.c }))]);
  return bauS(
    { ...k, tipps: [k.tipps[0], k.tipps[1], `Genau ${nR} Antworten sind richtig.`], erklaerung: `${k.warum}\nRichtig sind:\n${aufzaehlung(r)}` },
    wahlen,
  );
}

/** Zuordnen: jede linke Karte hat genau eine rechte (Eins-zu-eins) */
function bauZ(
  z: Zufall,
  k: { id: string; seed: number; ort: string; titel: string; auftrag: string; info?: Info; tipps: readonly [string, string, string]; paare: readonly { l: string; r: string }[]; hinweis?: string },
): AufgabeZ {
  const links = k.paare.map((p, i) => ({ id: `l${i}`, anzeige: text(p.l) }));
  const rechts = z.mischen(k.paare.map((p, i) => ({ id: `r${i}`, anzeige: text(p.r) })));
  return {
    id: k.id,
    seed: k.seed,
    format: "Z",
    ...kopf(k.ort),
    titel: k.titel,
    auftrag: k.auftrag,
    ...(k.info ? { info: k.info } : {}),
    tipps: k.tipps,
    erklaerung: k.paare.map((p) => `${p.l}\nGehört zu: ${p.r}`).join("\n\n"),
    links,
    rechts,
    loesung: Object.fromEntries(links.map((l, i) => [l.id, `r${i}`])),
    ...(k.hinweis ? { hinweis: k.hinweis } : {}),
  };
}

/** Ein Vorname für alle {n} in den Karten einer Zuordnung */
function mitName<T extends { l: string; r: string }>(z: Zufall, paare: readonly T[]): { l: string; r: string }[] {
  const n = z.pick(NAMEN);
  return paare.map((p) => ({ l: ersetze(p.l, { n }), r: ersetze(p.r, { n }) }));
}

/** Reihenfolge: die Schritte in richtiger Folge; die Karten liegen gemischt, nie schon richtig */
function bauO(
  z: Zufall,
  k: { id: string; seed: number; ort: string; titel: string; auftrag: string; tipps: readonly [string, string, string]; erklaerung: string; schritte: readonly string[]; hinweis?: string },
): AufgabeO {
  let gemischt = z.mischen(k.schritte);
  while (gemischt.every((t, i) => t === k.schritte[i])) gemischt = z.mischen(k.schritte);
  const karten = gemischt.map((t, i) => ({ id: `k${i}`, anzeige: text(t) }));
  const idVon = (t: string) => karten.find((c) => c.anzeige.art === "text" && c.anzeige.text === t)!.id;
  return {
    id: k.id,
    seed: k.seed,
    format: "O",
    ...kopf(k.ort),
    titel: k.titel,
    auftrag: k.auftrag,
    tipps: k.tipps,
    erklaerung: k.erklaerung,
    karten,
    loesung: k.schritte.map(idVon),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    ...(k.hinweis ? { hinweis: k.hinweis } : {}),
  };
}

// ===========================================================================
// jg10-3-1 Suchanfragen

const NUTZUNG: Readonly<Record<string, readonly string[]>> = {
  Kommunikation: [
    "Eine Sprachnachricht an die Klasse schicken",
    "Per Videoanruf mit der Oma sprechen",
    "Der Lehrerin eine E-Mail schreiben",
    "In einer Gruppe chatten",
    "Einem Freund ein Foto per Messenger schicken",
  ],
  Information: [
    "Den Busfahrplan nachsehen",
    "Das Wetter für morgen abrufen",
    "Eine Nachrichtenseite lesen",
    "In einem Online-Lexikon nachschlagen",
    "Die Öffnungszeiten der Bücherei suchen",
  ],
  Unterhaltung: [
    "Ein Musikvideo ansehen",
    "Ein Online-Spiel spielen",
    "Eine Serie streamen",
    "Einen Podcast zum Einschlafen hören",
    "Lustige Tiervideos anschauen",
  ],
  "Einkaufen und Verkaufen": [
    "Turnschuhe in einem Webshop bestellen",
    "Ein Bahnticket online kaufen",
    "Ein gebrauchtes Fahrrad online zum Verkauf anbieten",
    "Ein Konzertticket buchen",
    "Einen Gutschein im Onlineshop einlösen",
  ],
  "Lernen und Arbeiten": [
    "Ein Lernvideo zu Brüchen ansehen",
    "Im Schulportal Aufgaben abgeben",
    "Vokabeln in einer Lern-App üben",
    "Gemeinsam mit der Klasse an einer Präsentation arbeiten",
    "Mathe-Aufgaben mit einem Lernprogramm üben",
  ],
};

export const JG10_DS_NUTZUNG_ID = "jg10-ds-nutzung-zuordnen";

/** Erarbeitung: Tätigkeiten den Nutzungsarten des Internets zuordnen */
export function jg10DsNutzungZuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const gruppen = z.auswahl(Object.keys(NUTZUNG), 4);
  const paare = gruppen.map((g) => ({ l: z.pick(NUTZUNG[g]), r: g }));
  return bauZ(z, {
    id: JG10_DS_NUTZUNG_ID,
    seed,
    ort: ORT_SUCHE,
    titel: "Wozu nutzt man das Internet?",
    auftrag: "Nutrotto sammelt, wozu Menschen das Internet nutzen. Ordne jeder Tätigkeit ihre Nutzungsart zu.",
    info: {
      titel: "Wozu das Internet genutzt wird",
      absaetze: [
        "Das Internet kannst du für sehr Verschiedenes nutzen. Man teilt die Nutzung oft in Gruppen ein: Kommunikation, Information, Unterhaltung, Einkaufen und Verkaufen sowie Lernen und Arbeiten.",
        "Manches passt zu mehr als einer Gruppe. Dann fragst du dich: Was ist der Hauptzweck? Reden, nachschlagen, Spaß haben, Handel treiben oder lernen?",
      ],
    },
    tipps: [
      "Frage dich bei jeder Karte: Was ist der Hauptzweck? Mit jemandem reden, etwas nachschlagen, Spaß haben, etwas kaufen oder lernen?",
      "Beginne mit den Karten, bei denen du ganz sicher bist. Was übrig bleibt, wird leichter.",
      "Oft verrät ein Wort die Gruppe: schicken oder sprechen, nachsehen, ansehen oder spielen, bestellen oder kaufen, üben.",
    ],
    paare,
  });
}

export const JG10_DS_NUTZUNG_MEHRERE_ID = "jg10-ds-nutzung-mehrere";

/** Mehrfachauswahl: Welche Tätigkeiten gehören zu einer Nutzungsart? */
export function jg10DsNutzungMehrere(seed: number): AufgabeS {
  const z = zufall(seed);
  const gruppe = z.pick(Object.keys(NUTZUNG));
  const fremde: Falsch[] = Object.entries(NUTZUNG)
    .filter(([g]) => g !== gruppe)
    .flatMap(([g, liste]) => liste.map((t) => ({ t, h: `Das gehört zur Nutzungsart „${g}“, nicht zu „${gruppe}“.`, c: "nutzung-verwechselt" })));
  return mehrS(z, {
    id: JG10_DS_NUTZUNG_MEHRERE_ID,
    seed,
    ort: ORT_SUCHE,
    titel: "Welche Tätigkeiten passen zur Nutzungsart?",
    auftrag: `Welche Tätigkeiten gehören zur Nutzungsart „${gruppe}“? Es können mehrere richtig sein.`,
    reiz: `Nutzungsart: ${gruppe}`,
    richtig: NUTZUNG[gruppe],
    falsch: fremde,
    nRichtig: [2, 3],
    gesamt: 5,
    tipps: [
      `Überlege, was bei „${gruppe}“ im Mittelpunkt steht.`,
      "Prüfe jede Tätigkeit einzeln: Passt sie zu dieser Nutzungsart, oder steht etwas anderes im Mittelpunkt?",
    ],
    warum: `Zur Nutzungsart „${gruppe}“ gehören die gewählten Tätigkeiten. Die anderen haben einen anderen Hauptzweck.`,
  });
}

const ANFRAGEN: readonly Fall[] = [
  {
    reiz: "{n} sucht: die heutigen Öffnungszeiten des Hallenbads in Tannhausen.",
    richtig: "Hallenbad Tannhausen Öffnungszeiten",
    falsch: [
      { t: "Bad", h: "Das ist viel zu allgemein. Du bekommst Badezimmer, Badeseen und vieles mehr.", c: "anfrage-zu-allgemein" },
      { t: "Hallenbad Öffnungszeiten", h: "Es fehlt der Ort. Du bekommst Hallenbäder aus ganz Deutschland.", c: "anfrage-unvollstaendig" },
      { t: "Wann hat das Hallenbad in Tannhausen heute eigentlich auf, ich will nach der Schule noch hin", h: "Zu viele unwichtige Wörter. Wenige gute Stichwörter reichen.", c: "anfrage-zu-lang" },
      { t: "Tannhausen Schwimmen Preise", h: "Die Stichwörter passen nicht zum Ziel: Gesucht sind die Öffnungszeiten, nicht die Preise.", c: "anfrage-falscher-begriff" },
    ],
    merke: "ob Ort, Einrichtung und das gesuchte Thema in der Anfrage vorkommen",
    warum: "Die Anfrage nennt Ort, Einrichtung und Thema. Mehr braucht die Suchmaschine nicht.",
  },
  {
    reiz: "{n} sucht: eine Anleitung, wie man einen Fahrradschlauch wechselt.",
    richtig: "Fahrradschlauch wechseln Anleitung",
    falsch: [
      { t: "Fahrrad", h: "Das ist viel zu allgemein. Es geht um ein bestimmtes Teil und eine bestimmte Tätigkeit.", c: "anfrage-zu-allgemein" },
      { t: "Schlauch", h: "Zu allgemein: Hier kommen auch Gartenschläuche und Feuerwehrschläuche.", c: "anfrage-zu-allgemein" },
      { t: "Fahrradschlauch kaufen Preis", h: "Die Stichwörter passen nicht zum Ziel: Du willst nichts kaufen, sondern wissen, wie es geht.", c: "anfrage-falscher-begriff" },
      { t: "Wie wechsle ich einen Schlauch an meinem Fahrrad, wenn der Reifen plötzlich platt ist und ich keine Ahnung habe", h: "Zu viele unwichtige Wörter. Wenige gute Stichwörter reichen.", c: "anfrage-zu-lang" },
    ],
    merke: "ob die Anfrage den Gegenstand, die Tätigkeit und die Art der gewünschten Hilfe nennt",
    warum: "Gegenstand, Tätigkeit und Art der Hilfe stehen drin. So finden sich passende Anleitungen.",
  },
  {
    reiz: "{n} sucht: ein Rezept für Kartoffelsuppe ohne Fleisch.",
    richtig: "Kartoffelsuppe Rezept vegetarisch",
    falsch: [
      { t: "Suppe", h: "Das ist viel zu allgemein. Es gibt hunderte Suppen.", c: "anfrage-zu-allgemein" },
      { t: "Rezept vegetarisch", h: "Es fehlt das Gericht. Du bekommst vegetarische Rezepte aller Art.", c: "anfrage-unvollstaendig" },
      { t: "Kartoffelsuppe Rezept mit Würstchen", h: "Die Stichwörter passen nicht zum Ziel: Du suchst eine Suppe ohne Fleisch.", c: "anfrage-falscher-begriff" },
      { t: "Was kann man heute Abend Leckeres kochen, wenn man keine Lust auf Fleisch hat und Kartoffeln im Haus sind", h: "Zu viele unwichtige Wörter. Wenige gute Stichwörter reichen.", c: "anfrage-zu-lang" },
    ],
    merke: "ob das Gericht und die Besonderheit (ohne Fleisch) in der Anfrage vorkommen",
    warum: "Das Gericht, die Art der Anfrage (Rezept) und die Besonderheit stehen drin.",
  },
  {
    reiz: "{n} sucht: wie lang eine Pythonschlange (das Tier) wird.",
    richtig: "Python Schlange Körperlänge",
    falsch: [
      { t: "Python", h: "Das Wort ist mehrdeutig. Du bekommst vor allem die Programmiersprache.", c: "anfrage-mehrdeutig" },
      { t: "Schlange", h: "Das Wort ist mehrdeutig und zu allgemein. Es gibt auch die Schlange an der Kasse.", c: "anfrage-mehrdeutig" },
      { t: "Python Länge", h: "Mit „Python Länge“ landest du eher bei der Programmiersprache. Das Tier ist nicht eindeutig gemeint.", c: "anfrage-mehrdeutig" },
      { t: "Python Programmiersprache Länge", h: "Die Stichwörter passen nicht zum Ziel: Du suchst das Tier, nicht die Programmiersprache.", c: "anfrage-falscher-begriff" },
    ],
    merke: "ob die Anfrage eindeutig macht, dass das Tier gemeint ist",
    warum: "Mit „Schlange“ ist das Tier gemeint, mit „Körperlänge“ die gesuchte Eigenschaft. Mehrdeutige Wörter grenzt du mit einem Zusatzwort ein.",
  },
  {
    reiz: "{n} sucht: eine Zugverbindung von Eschenried nach Fuchsbach für morgen früh.",
    richtig: "Zug Eschenried Fuchsbach morgen früh",
    falsch: [
      { t: "Zug", h: "Das ist viel zu allgemein. Es fehlen Start, Ziel und Zeit.", c: "anfrage-zu-allgemein" },
      { t: "Eschenried Fuchsbach", h: "Es fehlt, was du suchst: ein Zug und die Zeit.", c: "anfrage-unvollstaendig" },
      { t: "Zug nach Fuchsbach", h: "Der Startort und die Zeit fehlen. Du bekommst Züge von überall.", c: "anfrage-unvollstaendig" },
      { t: "Wie komme ich von Eschenried nach Fuchsbach, ich muss morgen früh dort bei einem Termin sein und weiß nicht, wie", h: "Zu viele unwichtige Wörter. Wenige gute Stichwörter reichen.", c: "anfrage-zu-lang" },
    ],
    merke: "ob Start, Ziel, Verkehrsmittel und Zeit genannt werden",
    warum: "Verkehrsmittel, Start, Ziel und Zeit stehen drin. Das sind genau die Angaben, die die Suche braucht.",
  },
  {
    reiz: "{n} sucht: Zahlen dazu, wie sich die Temperatur in Deutschland seit 1990 verändert hat.",
    richtig: "Temperatur Deutschland seit 1990 Statistik",
    falsch: [
      { t: "Klima", h: "Das ist viel zu allgemein. Du bekommst alles Mögliche zum Klima.", c: "anfrage-zu-allgemein" },
      { t: "Temperatur", h: "Zu allgemein: Es fehlen Ort und Zeitraum.", c: "anfrage-zu-allgemein" },
      { t: "Wetter Deutschland", h: "Die Stichwörter passen nicht zum Ziel: Du suchst die Entwicklung über viele Jahre, nicht das Wetter von heute.", c: "anfrage-falscher-begriff" },
      { t: "Ist der Klimawandel schlimm oder nicht und was sagen die Leute so dazu", h: "Zu viele unwichtige Wörter, und gesucht sind Zahlen, keine Meinungen.", c: "anfrage-zu-lang" },
    ],
    merke: "ob Thema, Gebiet, Zeitraum und die Art der Information (Zahlen) vorkommen",
    warum: "Thema, Gebiet, Zeitraum und das Wort „Statistik“ führen zu Zahlen statt zu Meinungen.",
  },
  {
    reiz: "{n} sucht: eine verständliche Erklärung, wie man quadratische Gleichungen löst, mit Beispielen.",
    richtig: "quadratische Gleichungen lösen Beispiele Erklärung",
    falsch: [
      { t: "Mathe", h: "Das ist viel zu allgemein. Mathe ist ein riesiges Gebiet.", c: "anfrage-zu-allgemein" },
      { t: "Gleichungen", h: "Zu allgemein: Es gibt viele Arten von Gleichungen.", c: "anfrage-zu-allgemein" },
      { t: "quadratische Gleichungen Aufgaben Lösungen Download", h: "Die Stichwörter passen nicht zum Ziel: Du willst verstehen, wie es geht, nicht fertige Lösungen holen.", c: "anfrage-falscher-begriff" },
      { t: "Wie löse ich eigentlich diese komischen quadratischen Gleichungen aus der Schule am besten mit Beispielen", h: "Zu viele unwichtige Wörter. Wenige gute Stichwörter reichen.", c: "anfrage-zu-lang" },
    ],
    merke: "ob Thema, Tätigkeit und die gewünschte Art der Hilfe vorkommen",
    warum: "Thema, Tätigkeit und die Art der Hilfe (Beispiele, Erklärung) stehen drin.",
  },
  {
    reiz: "{n} sucht: wie hoch der höchste Berg Deutschlands ist.",
    richtig: "höchster Berg Deutschlands Höhe",
    falsch: [
      { t: "Berg", h: "Das ist viel zu allgemein. Es gibt unzählige Berge.", c: "anfrage-zu-allgemein" },
      { t: "Höhe", h: "Zu allgemein: Die Höhe wovon?", c: "anfrage-zu-allgemein" },
      { t: "Berge Deutschland Wanderung", h: "Die Stichwörter passen nicht zum Ziel: Du suchst eine Zahl, keine Wanderungen.", c: "anfrage-falscher-begriff" },
      { t: "Wie hoch ist denn der allerhöchste Berg in ganz Deutschland ungefähr", h: "Zu viele unwichtige Wörter. Wenige gute Stichwörter reichen.", c: "anfrage-zu-lang" },
    ],
    merke: "ob Gegenstand, Gebiet und die gesuchte Eigenschaft vorkommen",
    warum: "Gegenstand, Gebiet und die gesuchte Eigenschaft stehen drin.",
  },
];

export const JG10_DS_ANFRAGE_ID = "jg10-ds-anfrage-waehlen";

/** Welche Suchanfrage liefert die gesuchten Treffer? */
export function jg10DsAnfrageWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  return fallS(z, {
    id: JG10_DS_ANFRAGE_ID,
    seed,
    ort: ORT_SUCHE,
    titel: "Die passende Suchanfrage",
    auftrag: "Nutrotto will etwas finden. Welche Suchanfrage führt am ehesten zu passenden Treffern?",
    faelle: ANFRAGEN,
    tipps: [
      "Eine gute Suchanfrage hat wenige, aber passende Stichwörter. Nicht nur ein einziges Wort und auch nicht ein ganzer Satz.",
      "Frage dich bei jedem Vorschlag: Beschreiben die Wörter genau das, was gesucht ist? Fehlt etwas Wichtiges, oder ist etwas zu viel?",
    ],
  });
}

/** Suchoperatoren (in vielen Suchmaschinen üblich): eine Beispielanfrage und ihre Wirkung */
const MEHRDEUTIG = [
  { w: "Kiwi", aus: "Vogel" },
  { w: "Bank", aus: "Geld" },
  { w: "Maus", aus: "Computer" },
  { w: "Schloss", aus: "Tür" },
  { w: "Python", aus: "Programmieren" },
  { w: "Leiter", aus: "Chef" },
] as const;
const PAARE_ODER = [
  ["Kiwi", "Mango"],
  ["Tee", "Kaffee"],
  ["Fahrrad", "Roller"],
  ["Hockey", "Handball"],
  ["Buch", "Film"],
] as const;
const WORTGRUPPEN = ["blaue Stunde", "kalte Küche", "lange Nacht", "goldener Herbst", "stille Post", "roter Faden"] as const;
const SEITEN = ["schulwiki-nord.example", "stadtbibliothek-eschenried.example", "wetterkunde-online.example", "lernhilfe-ost.example"] as const;
const THEMEN = ["Vulkane", "Schimmel", "Gedichte", "Planeten", "Zahnpflege"] as const;
const BEISPIELE_ZWEI = [
  ["Rezept", "Pfannkuchen"],
  ["Fußball", "Regeln"],
  ["Mathe", "Hilfe"],
  ["Bus", "Fahrplan"],
] as const;

type OperatorFrage = (z: Zufall) => { l: string; r: string };
const OPERATOREN: readonly OperatorFrage[] = [
  (z) => ({ l: `"${z.pick(WORTGRUPPEN)}"`, r: "Genau diese Wortgruppe muss so im Text stehen." }),
  (z) => {
    const m = z.pick(MEHRDEUTIG);
    return { l: `${m.w} -${m.aus}`, r: `Treffer mit dem Wort „${m.aus}“ werden aussortiert.` };
  },
  (z) => ({ l: `site:${z.pick(SEITEN)} ${z.pick(THEMEN)}`, r: "Gesucht wird nur auf dieser einen Webseite." }),
  (z) => {
    const p = z.pick(PAARE_ODER);
    return { l: `${p[0]} OR ${p[1]}`, r: "Treffer mit dem einen oder mit dem anderen Wort." };
  },
  (z) => {
    const p = z.pick(BEISPIELE_ZWEI);
    return { l: `${p[0]} ${p[1]}`, r: "Beide Wörter kommen vor, aber nicht unbedingt nebeneinander." };
  },
];

export const JG10_DS_OPERATOREN_ID = "jg10-ds-operatoren";

/** Suchoperatoren ihrer Wirkung zuordnen */
export function jg10DsOperatoren(seed: number): AufgabeZ {
  const z = zufall(seed);
  const gewaehlt = z.auswahl(OPERATOREN, 4);
  const paare = gewaehlt.map((o) => o(z));
  return bauZ(z, {
    id: JG10_DS_OPERATOREN_ID,
    seed,
    ort: ORT_SUCHE,
    titel: "Suchanfragen verfeinern",
    auftrag: "Mit Zeichen in der Suchanfrage steuerst du die Treffer. Ordne jeder Suchanfrage ihre Wirkung zu.",
    info: {
      titel: "Suchanfragen mit Zeichen steuern",
      absaetze: [
        "In vielen Suchmaschinen kannst du die Suche mit einfachen Zeichen genauer machen. Die Zeichen in der Tabelle gelten in vielen, aber nicht in allen Suchmaschinen.",
        "Ohne besonderes Zeichen sucht die Suchmaschine Seiten, auf denen alle Wörter irgendwo vorkommen.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Eingabe", "Wirkung"],
        zeilen: [
          ['"zwei Wörter"', "genau diese Wortgruppe"],
          ["Wort -Ausschluss", "Treffer mit dem Ausschluss-Wort fallen weg"],
          ["site:adresse Thema", "Suche nur auf einer Seite"],
          ["Wort1 OR Wort2", "das eine oder das andere"],
        ],
      },
    },
    tipps: [
      "Sieh dir bei jeder Anfrage an, welches Zeichen darin vorkommt: Anführungszeichen, Minus, site: oder OR.",
      "Ein Minus vor einem Wort schließt es aus. Anführungszeichen halten Wörter zusammen. OR heißt „oder“.",
      "Die Anfrage ohne besonderes Zeichen sucht Seiten, auf denen beide Wörter irgendwo vorkommen.",
    ],
    paare,
  });
}

const VERFEINERN: readonly (readonly string[])[] = [
  ["Fahrrad", "Fahrrad reparieren", "Fahrrad Schlauch wechseln", "Fahrrad Schlauch wechseln Anleitung", "Fahrrad Schlauch wechseln Anleitung 28 Zoll Video"],
  ["Musik", "Musik lernen", "Gitarre online lernen", "Gitarre online lernen für Anfänger", "Gitarre online lernen für Anfänger Akkorde einfach"],
  ["Sport", "Fußball Regeln", "Fußball Regeln erklärt", "Fußball Abseitsregel einfach erklärt", "Fußball Abseitsregel einfach erklärt mit Beispielen"],
  ["Kochen", "Suppe kochen", "Kürbissuppe kochen einfach", "Kürbissuppe Rezept ohne Sahne", "Kürbissuppe Rezept ohne Sahne für vier Personen"],
  ["Reisen", "Reisen Italien", "Reisen Italien Zug", "Zugreise Italien günstig Tipps Sommer", "Zugreise Italien günstig Tipps Sommer Familie Kinder"],
  ["Computer", "Computer langsam", "Computer langsam Ursache", "Laptop startet langsam Ursache", "Laptop startet langsam Ursache Festplatte voll"],
];

export const JG10_DS_VERFEINERN_ID = "jg10-ds-verfeinern";

/** Reihenfolge: Suchanfragen vom allgemeinsten zum genauesten (die Wortzahl wächst jeweils) */
export function jg10DsVerfeinern(seed: number): AufgabeO {
  const z = zufall(seed);
  const thema = z.pick(VERFEINERN);
  const behalten = new Set(z.auswahl([0, 1, 2, 3, 4], z.int(3, 4)));
  const stufen = thema.filter((_, i) => behalten.has(i));
  return bauO(z, {
    id: JG10_DS_VERFEINERN_ID,
    seed,
    ort: ORT_SUCHE,
    titel: "Von allgemein zu genau",
    auftrag: "Nutrotto verfeinert seine Suche Schritt für Schritt. Ordne die Suchanfragen vom allgemeinsten zum genauesten.",
    tipps: [
      "Die erste Suche ist kurz und weit gefasst, die letzte nennt viele Einzelheiten.",
      "Jede Anfrage grenzt etwas mehr ein als die davor. Vergleiche, welche Anfrage weniger Treffer liefern würde.",
      "Achte darauf, welche Anfrage die meisten Einzelheiten nennt und welche die wenigsten.",
    ],
    erklaerung: `Mit jedem Stichwort wird die Suche genauer und die Trefferliste kürzer:\n${aufzaehlung(stufen)}`,
    schritte: stufen,
  });
}

const SUCHMASCHINEN_FAELLE: readonly Fall[] = [
  {
    reiz: "{n} nutzt die kostenlose Suchmaschine {e}. Bei zwei Treffern steht das Wort „Anzeige“. Warum?",
    richtig: "Firmen bezahlen dafür, dass ihre Seite dort erscheint.",
    falsch: [
      { t: "{e} hat diese Seiten besonders gründlich auf Richtigkeit geprüft.", h: "Das Wort „Anzeige“ bedeutet: bezahlt, nicht geprüft.", c: "anzeige-verwechselt" },
      { t: "Diese Seiten sind bei den Nutzern besonders beliebt.", h: "Beliebtheit wird nicht als „Anzeige“ markiert. Das Wort zeigt eine bezahlte Platzierung.", c: "anzeige-verwechselt" },
      { t: "Diese Seiten sind gefährlich, und {e} warnt davor.", h: "„Anzeige“ ist keine Warnung, sondern ein Hinweis auf bezahlte Werbung.", c: "anzeige-verwechselt" },
      { t: "Diese Seiten gehören immer {e} selbst.", h: "Meist sind es fremde Firmen, die für den Platz zahlen.", c: "anzeige-verwechselt" },
    ],
    merke: "wer dafür zahlt, dass ein Treffer oben steht",
    warum: "Wie in der Zeitung bedeutet „Anzeige“ bezahlte Werbung. {e} verdient daran, dass Firmen für Plätze weit oben zahlen.",
  },
  {
    reiz: "{n} nutzt die Suchmaschine {e}. Sie speichert, was gesucht wird. Wozu kann das dem Betreiber nützen?",
    richtig: "Er kann dir passendere Werbung zeigen und verdient damit mehr.",
    falsch: [
      { t: "Er muss die Suchen speichern, sonst funktioniert dein Computer nicht.", h: "Dafür sind die Suchen nicht nötig. Dein Computer arbeitet auch ohne gespeicherte Suchen.", c: "suche-mythos" },
      { t: "Das Gesetz verlangt, dass alle Suchen veröffentlicht werden.", h: "Im Gegenteil: Suchanfragen können personenbezogene Daten sein und sind geschützt.", c: "suche-mythos" },
      { t: "Andere Nutzer sollen deine Suchen lesen können.", h: "Andere Nutzer sehen deine Suchen nicht. Der Betreiber nutzt sie für sich.", c: "suche-mythos" },
      { t: "Er kann damit nichts anfangen, es ist nur Zufall.", h: "Suchen verraten Interessen. Das ist für Werbung wertvoll.", c: "suche-mythos" },
    ],
    merke: "wovon eine kostenlose Suchmaschine lebt",
    warum: "Gespeicherte Suchen verraten Interessen. Der Betreiber nutzt sie, um passendere Werbung zu zeigen. Damit verdient er sein Geld.",
  },
  {
    reiz: "Die Betreiberin einer Kochseite möchte, dass ihre Seite bei {e} weit oben steht. Was kann sie tun?",
    richtig: "Sie schreibt Texte mit den Wörtern, nach denen Menschen suchen, und baut eine schnelle, übersichtliche Seite.",
    falsch: [
      { t: "Sie ändert heimlich die Trefferliste von {e}.", h: "Dazu hat sie keinen Zugriff. Die Reihenfolge legt die Suchmaschine fest.", c: "suche-mythos" },
      { t: "Sie bittet {e}, ihre Seite ohne Bezahlung immer auf Platz 1 zu setzen.", h: "Eine Gegenleistung ohne Bezahlung gibt es nicht. Bezahlte Plätze sind als Anzeige gekennzeichnet.", c: "suche-mythos" },
      { t: "Sie schreibt den Namen ihrer Seite hundertmal unsichtbar auf die Seite.", h: "Solche Tricks erkennen Suchmaschinen und bestrafen sie meist.", c: "suche-mythos" },
      { t: "Sie löscht alle Texte, damit die Seite schneller wird.", h: "Ohne Inhalte gibt es nichts, was zu einer Suchanfrage passt.", c: "suche-mythos" },
    ],
    merke: "was Suchmaschinen belohnen: passende Inhalte auf einer guten Seite",
    warum: "Die Betreiberin will Besucher. Sie verbessert ihre Seite mit passenden Inhalten (Suchmaschinenoptimierung). Die Reihenfolge der Treffer legt trotzdem die Suchmaschine fest.",
  },
  {
    reiz: "{n} und ein Freund suchen beide nach „Pizzeria“ und bekommen unterschiedliche Treffer. Woran kann das liegen?",
    richtig: "Die Suchmaschine berücksichtigt unter anderem den Ort und frühere Suchen.",
    falsch: [
      { t: "Die Suchmaschine würfelt die Treffer bei jeder Suche neu aus.", h: "Die Treffer werden nach Regeln sortiert, nicht ausgewürfelt.", c: "suche-mythos" },
      { t: "Eines der beiden Geräte ist kaputt.", h: "Unterschiedliche Treffer sind normal und kein Defekt.", c: "suche-mythos" },
      { t: "Das Wort „Pizzeria“ bedeutet für jeden etwas anderes.", h: "Das Wort ist gleich. Die Suchmaschine passt die Treffer aber an die Person an.", c: "suche-mythos" },
      { t: "Die Suchmaschine zeigt Jüngeren nur Werbung.", h: "Es geht um Ort, Sprache und frühere Suchen, nicht nur um das Alter.", c: "suche-mythos" },
    ],
    merke: "was die Suchmaschine über die suchende Person wissen kann",
    warum: "Treffer können nach Ort, Sprache und früheren Suchen angepasst sein. Man nennt das personalisierte Ergebnisse. Das kann nützlich sein, führt aber auch dazu, dass man vor allem Ähnliches zu sehen bekommt.",
  },
];

export const JG10_DS_SUCHMASCHINE_ID = "jg10-ds-suchmaschine-interessen";

/** Welche Interessen und Mechanismen stecken hinter Suchmaschinen und ihren Treffern? */
export function jg10DsSuchmaschine(seed: number): AufgabeS {
  const z = zufall(seed);
  return fallS(z, {
    id: JG10_DS_SUCHMASCHINE_ID,
    seed,
    ort: ORT_SUCHE,
    titel: "Was steckt hinter der Suchmaschine?",
    auftrag: "Lies die Beschreibung. Welche Aussage passt dazu am besten?",
    faelle: SUCHMASCHINEN_FAELLE,
    tipps: [
      "Auch eine kostenlose Suchmaschine muss ihre Kosten decken. Frage dich: Wer verdient hier woran?",
      "Frage dich bei jeder Antwort, ob sie erklärt, wie der Betreiber oder eine Firma einen Vorteil hat.",
    ],
  });
}

// ===========================================================================
// jg10-3-2 Seriosität von Quellen

/** Die fünf Merkmale einer Quelle mit Beispielen, die für (ja) oder gegen (nein) Seriosität sprechen */
const MERKMALE = [
  { name: "Autor", ja: ["Dr. Mia Brandt, Biologin", "Redaktion, mit Namen genannt", "Prof. Jonas Weber, Universität"], nein: ["kein Autor genannt", "nur „Admin“", "anonymer Beitrag"] },
  { name: "Impressum", ja: ["vollständig, mit Anschrift", "mit Kontakt und Verantwortlichem", "Anbieter klar genannt"], nein: ["fehlt", "nicht auffindbar", "nur eine Postfachnummer"] },
  { name: "Quellen", ja: ["Studien verlinkt", "Quellenliste am Ende", "Belege mit Links"], nein: ["„Experten sagen“ ohne Beleg", "keine Quellen", "nur Behauptungen"] },
  { name: "Datum", ja: ["vor zwei Wochen aktualisiert", "Stand: dieser Monat", "aktuelles Datum"], nein: ["kein Datum", "zuletzt vor 11 Jahren geändert", "Datum fehlt"] },
  { name: "Ton", ja: ["sachlich", "ruhig und genau", "neutral formuliert"], nein: ["reißerisch mit Ausrufezeichen", "„Unglaublich!!!“", "Meinung als Tatsache"] },
] as const;
const THEMEN_QUELLE = ["Vitamin D", "Schlafmangel", "Erdbeben", "Solarenergie", "Zahnpflege", "Gletscherschmelze"] as const;

export const JG10_DS_QUELLE_VERGLEICH_ID = "jg10-ds-quelle-vergleich";

/** Erarbeitung: Zwei Seiten anhand der fünf Merkmale vergleichen */
export function jg10DsQuelleVergleich(seed: number): AufgabeS {
  const z = zufall(seed);
  const thema = z.pick(THEMEN_QUELLE);
  const serioesA = z.next() < 0.5;
  const ausnahmeSeriös = z.int(0, MERKMALE.length - 1);
  const ausnahmeUnsicher = z.int(0, MERKMALE.length - 1);
  const zeilen = MERKMALE.map((m, i) => {
    const gut = z.pick(m.ja);
    const schlecht = z.pick(m.nein);
    const seriös = i === ausnahmeSeriös ? schlecht : gut;
    const unsicher = i === ausnahmeUnsicher ? gut : schlecht;
    return [m.name, serioesA ? seriös : unsicher, serioesA ? unsicher : seriös];
  });
  const richtig = serioesA ? "Seite A" : "Seite B";
  const falsch = serioesA ? "Seite B" : "Seite A";
  const hinweisSeite = "Zähle für jede Seite, bei wie vielen Zeilen die Angabe für eine seriöse Quelle spricht.";
  return bauS(
    {
      id: JG10_DS_QUELLE_VERGLEICH_ID,
      seed,
      ort: ORT_QUELLEN,
      titel: "Welche Quelle ist seriöser?",
      auftrag: `Nutrotto findet zwei Seiten zum Thema „${thema}“. Welche ist die seriösere Quelle?`,
      info: {
        titel: "Woran du eine seriöse Quelle erkennst",
        absaetze: [
          "Nicht alles im Netz stimmt. Eine Quelle ist seriös, wenn du prüfen kannst, wer dahintersteht und woher die Angaben stammen.",
          "Achte auf fünf Merkmale: Wer ist der Autor? Gibt es ein Impressum? Sind Quellen genannt? Ist die Seite aktuell? Ist der Ton sachlich?",
        ],
        anzeige: {
          art: "tabelle",
          kopf: ["Merkmal", "Eher seriös", "Eher unsicher"],
          zeilen: [
            ["Autor", "mit Namen und Beruf", "anonym"],
            ["Impressum", "vollständig", "fehlt"],
            ["Quellen", "belegt und verlinkt", "nur Behauptungen"],
            ["Datum", "aktuell", "fehlt oder uralt"],
            ["Ton", "sachlich", "reißerisch"],
          ],
        },
      },
      tipps: [
        "Gehe die Tabelle Zeile für Zeile durch. Frage dich bei jeder Zeile: Spricht diese Angabe für eine seriöse Quelle oder dagegen?",
        "Zähle für jede Seite, wie viele Zeilen für Seriosität sprechen.",
        "Eine der beiden Seiten hat vier von fünf Merkmalen, die andere nur eines.",
      ],
      erklaerung: `${richtig} hat vier von fünf Merkmalen, die für eine seriöse Quelle sprechen. ${falsch} hat nur eines. Autor, Impressum, Belege, Datum und Ton helfen dir, Quellen zu vergleichen.`,
      reiz: { art: "tabelle", kopf: ["Merkmal", "Seite A", "Seite B"], zeilen },
    },
    [
      { text: "Seite A", richtig: serioesA, hinweis: hinweisSeite, code: "quelle-seite-falsch" },
      { text: "Seite B", richtig: !serioesA, hinweis: hinweisSeite, code: "quelle-seite-falsch" },
      { text: "Beide sind gleich seriös.", hinweis: "Die Tabelle zeigt deutliche Unterschiede. Zähle die Merkmale für jede Seite.", code: "quelle-seite-falsch" },
      { text: "Das lässt sich nicht beurteilen.", hinweis: "Mit den fünf Merkmalen kannst du die Seiten sehr wohl vergleichen.", code: "quelle-seite-falsch" },
    ],
  );
}

const QUELLE_MERKMALE_RICHTIG = [
  "Der Autor oder die Redaktion ist mit Namen genannt.",
  "Es gibt ein vollständiges Impressum.",
  "Die Angaben sind mit Quellen belegt.",
  "Das Datum der Veröffentlichung oder Änderung steht da.",
  "Der Text bleibt sachlich und trennt Meinung von Tatsache.",
  "Andere unabhängige Quellen berichten dasselbe.",
];
const QUELLE_MERKMALE_FALSCH: readonly Falsch[] = [
  { t: "Die Seite steht in der Suche ganz oben.", h: "Die Platzierung sagt wenig. Auch bezahlte Anzeigen und gut optimierte Seiten stehen oben.", c: "quelle-aeusserlich" },
  { t: "Die Seite sieht professionell und modern aus.", h: "Ein schönes Design kann jeder bauen. Es sagt nichts darüber, ob die Angaben stimmen.", c: "quelle-aeusserlich" },
  { t: "Der Beitrag hat viele Likes und wurde oft geteilt.", h: "Viele Klicks beweisen nichts. Auch Falschmeldungen verbreiten sich schnell.", c: "quelle-aeusserlich" },
  { t: "Der Text ist sehr lang.", h: "Die Länge sagt nichts darüber, ob etwas stimmt.", c: "quelle-aeusserlich" },
  { t: "Die Adresse der Seite endet auf „.de“.", h: "Die Endung .de sagt nichts über den Inhalt. Auch unseriöse Seiten können sie haben.", c: "quelle-aeusserlich" },
  { t: "Die Seite verspricht, dass alle Angaben garantiert stimmen.", h: "Ein Versprechen ersetzt keine Belege.", c: "quelle-aeusserlich" },
];

export const JG10_DS_QUELLE_MERKMALE_ID = "jg10-ds-quelle-merkmale";

/** Mehrfachauswahl: Merkmale einer seriösen Quelle */
export function jg10DsQuelleMerkmale(seed: number): AufgabeS {
  const z = zufall(seed);
  return mehrS(z, {
    id: JG10_DS_QUELLE_MERKMALE_ID,
    seed,
    ort: ORT_QUELLEN,
    titel: "Merkmale seriöser Quellen",
    auftrag: "Woran erkennst du eine seriöse Quelle? Wähle alle passenden Merkmale. Es können mehrere richtig sein.",
    reiz: "Merkmale einer Quelle",
    richtig: QUELLE_MERKMALE_RICHTIG,
    falsch: QUELLE_MERKMALE_FALSCH,
    nRichtig: [3, 4],
    gesamt: 6,
    tipps: [
      "Frage dich: Kann ich prüfen, wer das geschrieben hat und woher die Angaben stammen?",
      "Design, Platz in der Suche oder viele Likes sagen nichts darüber, ob etwas stimmt.",
    ],
    warum: "Seriös ist eine Quelle, wenn du prüfen kannst, wer dahintersteht und woher die Angaben stammen. Äußerlichkeiten wie Design, Suchplatz oder Likes beweisen nichts.",
  });
}

const WARNZEICHEN = [
  { l: "{n} liest die Überschrift: „Ärzte hassen diesen einen Trick!!!“", r: "Reißerische Überschrift (Clickbait)" },
  { l: "{n} findet eine Seite ohne Autor und ohne Impressum.", r: "Unklarer Absender" },
  { l: "{n} liest einen Artikel über Handytarife, der zuletzt 2009 geändert wurde.", r: "Veraltete Information" },
  { l: "{n} liest im Text nur „Forscher haben herausgefunden“, aber nicht, wer.", r: "Fehlende Belege" },
  { l: "{n} besucht eine Seite, die ein Produkt lobt und es im selben Moment verkauft.", r: "Eigeninteresse des Betreibers" },
  { l: "{n} sieht in einem Beitrag über die Demo von gestern ein Foto, das bei einer ganz anderen Veranstaltung aufgenommen wurde und nicht zum Beitrag gehört.", r: "Bild aus anderem Zusammenhang" },
] as const;

export const JG10_DS_QUELLE_WARNZEICHEN_ID = "jg10-ds-quelle-warnzeichen";

/** Zuordnen: Beobachtung an einer Seite und das Warnzeichen dahinter */
export function jg10DsQuelleWarnzeichen(seed: number): AufgabeZ {
  const z = zufall(seed);
  return bauZ(z, {
    id: JG10_DS_QUELLE_WARNZEICHEN_ID,
    seed,
    ort: ORT_QUELLEN,
    titel: "Warnzeichen erkennen",
    auftrag: "Nutrotto prüft Seiten. Ordne jeder Beobachtung das passende Warnzeichen zu.",
    tipps: [
      "Lies jede Beobachtung genau: Fehlt etwas, ist etwas zu laut, oder ist etwas alt?",
      "Frage dich bei jeder Karte: Was ist an dieser Seite nicht in Ordnung? Der Absender, der Beleg, das Alter oder der Ton?",
      "Das Wort „kein“ oder „fehlt“ weist auf ein Fehlendes hin. Eine Jahreszahl weist auf das Alter hin. Ein Ausrufezeichen weist auf den Ton hin.",
    ],
    paare: mitName(z, z.auswahl(WARNZEICHEN, 4)),
  });
}

const ORGANISATIONEN = [
  { name: "Stadt Fuchsbach", dom: "stadt-fuchsbach.example", aehnlich: "stadt-fuchsbah.example" },
  { name: "Schwimmverein Eschenried", dom: "sv-eschenried.example", aehnlich: "sv-eschenreid.example" },
  { name: "Stadtwerke Tannhausen", dom: "stadtwerke-tannhausen.example", aehnlich: "stadtwerke-tanhausen.example" },
  { name: "Gymnasium am Birkenhain", dom: "gym-birkenhain.example", aehnlich: "gym-birkenhein.example" },
  { name: "Bücherei Lindental", dom: "buecherei-lindental.example", aehnlich: "buecherei-lindenthal.example" },
] as const;
const FALLEN = ["gratis-gewinn.example", "sparpreis-club.example", "login-center.example", "aktion-heute.example"] as const;
const PFADE = ["aktuelles", "kontakt", "anmeldung", "service", "termine", "presse", "downloads", "hilfe"] as const;

export const JG10_DS_QUELLE_ADRESSE_ID = "jg10-ds-quelle-adresse";

/** Authentizität: Welcher Link führt wirklich zur echten Seite? (Subdomain-Falle, Tippfehler-Adresse, Zusatz) */
export function jg10DsQuelleAdresse(seed: number): AufgabeS {
  const z = zufall(seed);
  const o = z.pick(ORGANISATIONEN);
  const falle = z.pick(FALLEN);
  const pfad = z.pick(PFADE);
  const wahlen = z.mischen<Wahl>([
    { text: `https://www.${o.dom}/${pfad}`, richtig: true },
    {
      text: `https://${o.dom}.${falle}/${pfad}`,
      hinweis: `Der Betreiber steht ganz rechts vor dem ersten Schrägstrich. Hier ist das „${falle}“, nicht die echte Seite.`,
      code: "url-subdomain",
    },
    { text: `https://www.${o.aehnlich}/${pfad}`, hinweis: "Ein Buchstabe ist anders. Vergleiche die Schreibweise Zeichen für Zeichen.", code: "url-aehnlich" },
    {
      text: `https://www.${o.dom.replace(".example", "-service.example")}/${pfad}`,
      hinweis: `Mit dem Zusatz „-service“ ist es eine andere Adresse als „${o.dom}“.`,
      code: "url-zusatz",
    },
  ]);
  return bauS(
    {
      id: JG10_DS_QUELLE_ADRESSE_ID,
      seed,
      ort: ORT_QUELLEN,
      titel: "Echte Adresse erkennen",
      auftrag: "Welcher Link führt wirklich zur echten Seite? Prüfe die Adresse genau.",
      reiz: `Die echte Seite von „${o.name}“ hat die Adresse ${o.dom}.`,
      tipps: [
        "Sieh dir den Teil der Adresse zwischen „//“ und dem ersten „/“ an. Er verrät, wem die Seite gehört.",
        "Vergleiche die Adresse Zeichen für Zeichen mit der echten. Achte auf Zusätze, andere Buchstaben und darauf, was ganz rechts vor dem Schrägstrich steht.",
        `Bei der echten Seite endet dieser Teil genau auf „${o.dom}“.`,
      ],
      erklaerung: `Wem eine Adresse gehört, entscheidet ihr Ende vor dem ersten Schrägstrich. Bei der echten Seite endet es auf „${o.dom}“. Bei den anderen Links steht der Name nur davor, ist leicht verändert oder hat einen Zusatz. Solche Adressen nutzen Betrüger gern.`,
    },
    wahlen,
  );
}

const QUELLEN_NAMEN = ["Gesundheitsblatt", "Schnellnews24", "Wissensportal Nord", "Klickfutter", "Stadtanzeiger Eschenried", "Zukunftsforum", "Tierfreunde-Magazin", "Technikwelt"] as const;
const QUELLEN_KRITERIEN = ["Autor genannt", "Impressum", "Belege", "Aktuell"] as const;

export const JG10_DS_QUELLE_TABELLE_ID = "jg10-ds-quelle-tabelle";

/** Tabelle: Merkmale zählen und ein Urteil nach Regel fällen */
export function jg10DsQuelleTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const namen = z.auswahl(QUELLEN_NAMEN, 3);
  const anzahlen = z.mischen([z.int(3, 4), z.int(0, 2), z.int(0, 4)]);
  const reihen: KZelle[][] = namen.map((name, i) => {
    const n = anzahlen[i];
    const ja = new Set(z.auswahl([0, 1, 2, 3], n));
    return [
      name,
      ...QUELLEN_KRITERIEN.map((_, k) => (ja.has(k) ? "ja" : "nein")),
      { erwartet: [String(n)], platzhalter: "Zahl" },
      { erwartet: n >= 3 ? ["seriös", "serioes", "serios"] : ["unsicher"], platzhalter: "seriös oder unsicher" },
    ];
  });
  return {
    id: JG10_DS_QUELLE_TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_QUELLEN),
    titel: "Quellen prüfen und urteilen",
    auftrag: "Nutrotto hat drei Quellen geprüft. Zähle die „ja“ in jeder Zeile und gib dann dein Urteil an.",
    regel: {
      titel: "So urteilst du",
      schritte: ["Zähle die „ja“ in der Zeile.", "Ab drei „ja“ ist die Quelle eher seriös.", "Bei weniger als drei „ja“ gilt sie als unsicher."],
    },
    tipps: [
      "Gehe Zeile für Zeile vor. Zähle nur die „ja“, die „nein“ zählen nicht.",
      "Trage zuerst die Zahl ein. Danach vergleichst du die Zahl mit der Regel im Kasten.",
      "Du brauchst mindestens drei „ja“ für das Urteil „seriös“. Bei zwei oder weniger lautet es „unsicher“.",
    ],
    erklaerung: reihen
      .map((_r, i) => `${namen[i]}: ${anzahlen[i]} mal „ja“, also ${anzahlen[i] >= 3 ? "eher seriös" : "unsicher"}.`)
      .join("\n"),
    kopf: ["Quelle", ...QUELLEN_KRITERIEN, "Anzahl „ja“", "Urteil"],
    zeilen: reihen,
    hinweis: "Zähle die „ja“ der Zeile noch einmal und vergleiche mit der Regel.",
  };
}

const INTERESSEN = {
  verkaufen: { t: "Die Betreiber wollen ihr eigenes Produkt verkaufen.", h: "Das wäre richtig, wenn die Betreiber selbst etwas herstellen oder verkaufen. Wer verdient hier woran?" },
  provision: { t: "Die Betreiber bekommen Provision, wenn jemand über ihre Links kauft.", h: "Das wäre richtig, wenn Links zu Shops führen und der Betreiber bei Käufen Geld bekommt." },
  klicks: { t: "Die Betreiber wollen möglichst viele Klicks, weil sie mit Werbung Geld verdienen.", h: "Das wäre richtig, wenn die Seite von Werbeanzeigen lebt: mehr Klicks, mehr Einnahmen." },
  politik: { t: "Die Betreiber wollen Menschen für eine Meinung oder eine Wahl gewinnen.", h: "Das wäre richtig, wenn die Betreiber eine politische Meinung verbreiten wollen." },
  spenden: { t: "Die Betreiber wollen Spenden und neue Mitglieder gewinnen.", h: "Das wäre richtig, wenn der Betreiber auf Spenden oder Mitglieder angewiesen ist." },
  reichweite: { t: "Die Betreiber wollen bekannt werden, um Werbepartner zu gewinnen.", h: "Das wäre richtig, wenn der Betreiber vor allem Reichweite für Werbeverträge braucht." },
} as const;
type InteresseSchluessel = keyof typeof INTERESSEN;

/** `ohne`: Interessen, die im Fall ebenfalls vertretbar wären und deshalb nicht als falsche Antwort erscheinen */
function interesseFall(reiz: string, schluessel: InteresseSchluessel, merke: string, warum: string, ohne: readonly InteresseSchluessel[] = []): Fall {
  return {
    reiz,
    richtig: INTERESSEN[schluessel].t,
    falsch: (Object.keys(INTERESSEN) as InteresseSchluessel[])
      .filter((k) => k !== schluessel && !ohne.includes(k))
      .map((k) => ({ t: INTERESSEN[k].t, h: INTERESSEN[k].h, c: "interesse-falsch" })),
    merke,
    warum,
  };
}

const INTERESSE_FAELLE: readonly Fall[] = [
  interesseFall(
    "Der Hersteller von „Muskelmix“ veröffentlicht einen Ratgeber mit dem Titel: „Warum Muskelmix für dein Training unverzichtbar ist.“",
    "verkaufen",
    "wer das Produkt herstellt, das im Ratgeber gelobt wird",
    "Der Hersteller lobt sein eigenes Produkt. Er hat ein Interesse daran, dass du es kaufst. Solche Seiten sind deshalb nur eine von mehreren Quellen.",
  ),
  interesseFall(
    "Ein Vergleichsportal empfiehlt Kopfhörer und verlinkt zu Shops. Bei jedem Kauf über den Link erhält das Portal Geld.",
    "provision",
    "wer Geld bekommt, wenn du über einen Link kaufst",
    "Das Portal verdient an Käufen über seine Links. Deshalb kann es Produkte bevorzugen, bei denen es mehr verdient.",
  ),
  interesseFall(
    "Eine Nachrichtenseite finanziert sich nur mit Werbebannern. Die Überschrift lautet: „Du wirst nicht glauben, was dieser Hund tat!“",
    "klicks",
    "wovon die Seite lebt und was das mit der Überschrift zu tun hat",
    "Je mehr Menschen klicken, desto mehr Werbung wird angezeigt und bezahlt. Darum sind Überschriften oft reißerisch.",
  ),
  interesseFall(
    "Die Partei „Zukunft Heute“ stellt auf ihrer Seite nur die Vorteile ihrer eigenen Pläne dar.",
    "politik",
    "was eine Partei von ihren Besuchern will",
    "Eine Partei will überzeugen und gewählt werden. Ihre Seite zeigt deshalb vor allem die eigene Sicht.",
    ["spenden"],
  ),
  interesseFall(
    "Der Tierschutzverein Fuchsbach zeigt Fotos aus dem Tierheim und bittet am Ende um eine Spende.",
    "spenden",
    "worum am Ende der Seite gebeten wird",
    "Ein Verein lebt von Spenden und Mitgliedern. Dafür zeigt er seine Arbeit besonders eindrucksvoll.",
    ["politik"],
  ),
  interesseFall(
    "Auf einem Videokanal gibt es jede Woche neue Tricks. In jedem Video wird ein Werbepartner genannt.",
    "reichweite",
    "wen der Kanal mit vielen Zuschauern überzeugen will",
    "Je mehr Menschen zuschauen, desto interessanter ist der Kanal für Werbepartner. Reichweite bringt Geld.",
  ),
];

export const JG10_DS_QUELLE_INTERESSE_ID = "jg10-ds-quelle-interesse";

/** Welches Interesse hat der Betreiber einer Webseite? */
export function jg10DsQuelleInteresse(seed: number): AufgabeS {
  const z = zufall(seed);
  return fallS(z, {
    id: JG10_DS_QUELLE_INTERESSE_ID,
    seed,
    ort: ORT_QUELLEN,
    titel: "Welches Interesse steckt dahinter?",
    auftrag: "Lies die Beschreibung. Welches Interesse haben die Betreiber vermutlich?",
    faelle: INTERESSE_FAELLE,
    vorsatz: "{n} stößt im Netz auf Folgendes. ",
    tipps: [
      "Jede Seite hat einen Betreiber, und der hat einen Grund, sie zu betreiben. Frage dich: Wer verdient hier woran?",
      "Prüfe, ob Geld, Aufmerksamkeit oder Zustimmung im Mittelpunkt steht, und lies die Beschreibung auf solche Hinweise.",
    ],
  });
}

// ===========================================================================
// jg10-3-3 Soziale Netzwerke

/** Lückentext-Vorlage; `ablenker` sind Wörter, die nirgends passen (je Aufgabe werden drei gezogen); {n} wird ein Vorname */
interface LueckenVorlage {
  buehne: string;
  teile: readonly (string | { luecke: number })[];
  loesung: readonly string[];
  ablenker: readonly string[];
  tipps: readonly [string, string, string];
  erklaerung: string;
}

function bauB(z: Zufall, k: { id: string; seed: number; ort: string; titel: string; vorlagen: readonly LueckenVorlage[] }): AufgabeB {
  const v = z.pick(k.vorlagen);
  const n = z.pick(NAMEN);
  const s = (x: string) => ersetze(x, { n });
  const ablenker = z.auswahl(v.ablenker, 3);
  return {
    id: k.id,
    seed: k.seed,
    format: "B",
    ...kopf(k.ort),
    titel: k.titel,
    auftrag: "Vervollständige den Text. Tippe eine Lücke an und wähle das passende Wort.",
    tipps: [s(v.tipps[0]), s(v.tipps[1]), s(v.tipps[2])],
    erklaerung: s(v.erklaerung),
    teile: v.teile.map((t) => (typeof t === "string" ? s(t) : t)),
    wortliste: z.mischen([...v.loesung, ...ablenker]),
    loesung: v.loesung,
    buehne: text(v.buehne),
  };
}

const NETZ_CHANCEN = [
  "Ida hält über das Netzwerk Kontakt zu ihrer Cousine in Kanada.",
  "Ole findet in einer Gruppe andere Fans des Modellbaus.",
  "Emma erreicht mit ihrem Beitrag über die Schulhof-Aktion viele Mitschüler.",
  "Finn fragt in der Klassengruppe nach den verpassten Hausaufgaben und bekommt sofort Hilfe.",
  "Lina sammelt über ein Netzwerk Spenden für das Tierheim.",
  "Noah lernt in einem Forum Gleichgesinnte kennen und tauscht Tipps zum Gitarrespielen aus.",
] as const;
const NETZ_RISIKEN = [
  "Tim sieht zu spät, dass ein peinliches Foto von ihm schon hundertfach geteilt wurde.",
  "Mia bekommt täglich beleidigende Kommentare unter ihren Beiträgen.",
  "Jonas bemerkt, dass jemand mit seinem Namen und Foto ein falsches Profil betreibt.",
  "Hanna verbringt nachts Stunden im Netzwerk und ist morgens müde.",
  "Paul gibt Wohnort und Schule im Profil an, und Fremde können alles lesen.",
  "Mila postet ein Urlaubsfoto mit Standort, und alle sehen, dass die Wohnung leer ist.",
] as const;

export const JG10_DS_NETZ_CHANCE_ID = "jg10-ds-netz-chance-risiko";

/** Erarbeitung: Möglichkeit oder Risiko? (gefragt wird mal das eine, mal das andere) */
export function jg10DsNetzChanceRisiko(seed: number): AufgabeS {
  const z = zufall(seed);
  const risiko = z.next() < 0.5;
  const gesucht = risiko ? NETZ_RISIKEN : NETZ_CHANCEN;
  const andere = risiko ? NETZ_CHANCEN : NETZ_RISIKEN;
  const richtig = z.pick(gesucht);
  const wahlen = z.mischen<Wahl>([
    { text: richtig, richtig: true },
    ...z.auswahl(andere, 3).map((t) => ({
      text: t,
      hinweis: risiko ? "Das ist ein Vorteil von sozialen Netzwerken, kein Risiko." : "Das ist ein Risiko von sozialen Netzwerken, keine Möglichkeit.",
      code: "chance-risiko-verwechselt",
    })),
  ]);
  return bauS(
    {
      id: JG10_DS_NETZ_CHANCE_ID,
      seed,
      ort: ORT_NETZWERKE,
      titel: "Möglichkeit oder Risiko?",
      auftrag: `Nutrotto sammelt Beispiele zu sozialen Netzwerken. Welche Aussage beschreibt ${risiko ? "ein Risiko" : "eine Möglichkeit"}?`,
      info: {
        titel: "Soziale Netzwerke: Möglichkeiten und Risiken",
        absaetze: [
          "In sozialen Netzwerken tauschst du dich mit anderen aus, teilst Fotos und folgst Menschen, die dich interessieren. Das sind Möglichkeiten: Kontakt halten, Gleichgesinnte finden, viele Menschen erreichen.",
          "Es gibt auch Risiken: Persönliche Daten werden gespeichert, Beiträge lassen sich kopieren, andere können beleidigen (Cybermobbing) oder sich als dich ausgeben, und es kostet viel Zeit.",
        ],
      },
      tipps: [
        `Lies jede Aussage und frage dich: Nützt das der Person, oder entsteht ein Schaden?`,
        `Eine Möglichkeit bringt der Person etwas, zum Beispiel Kontakt, Hilfe oder Reichweite. Ein Risiko bringt Nachteile, zum Beispiel Spott, Datenverlust oder Zeitverlust.`,
        `Drei der vier Aussagen beschreiben ${risiko ? "eine Möglichkeit" : "ein Risiko"}. Eine einzige beschreibt ${risiko ? "ein Risiko" : "eine Möglichkeit"}.`,
      ],
      erklaerung: `${richtig}\nDas ist ${risiko ? "ein Risiko" : "eine Möglichkeit"}.\nSoziale Netzwerke bieten Kontakt, Austausch und Reichweite. Sie bringen aber auch Risiken wie Datenspuren, Mobbing, falsche Profile und Zeitverlust.`,
    },
    wahlen,
  );
}

const NETZ_RISIKOARTEN = [
  { l: "{n} wird jeden Tag in einer Gruppe von einem Mitschüler verspottet.", r: "Cybermobbing" },
  { l: "Jemand legt mit gestohlenen Fotos von {n} ein Profil an und schreibt Freunden im fremden Namen.", r: "Fake-Profil" },
  { l: "{n} löscht einen Beitrag, doch Kopien davon kursieren weiter.", r: "Dauerhaftigkeit der Daten" },
  { l: "Das Netzwerk zeigt {n} nur noch Beiträge, die zur eigenen Meinung passen.", r: "Filterblase" },
  { l: "Das Netzwerk merkt sich jeden Klick von {n} und baut daraus ein Profil für Werbung.", r: "Profilbildung durch Datensammlung" },
  { l: "{n} bleibt stundenlang dran, weil immer neue Beiträge nachladen.", r: "Suchtgefahr" },
] as const;

export const JG10_DS_NETZ_RISIKEN_ID = "jg10-ds-netz-risikoarten";

/** Zuordnen: Situation und das Risiko dahinter */
export function jg10DsNetzRisikoarten(seed: number): AufgabeZ {
  const z = zufall(seed);
  return bauZ(z, {
    id: JG10_DS_NETZ_RISIKEN_ID,
    seed,
    ort: ORT_NETZWERKE,
    titel: "Welches Risiko steckt dahinter?",
    auftrag: "Ordne jeder Situation das passende Risiko sozialer Netzwerke zu.",
    tipps: [
      "Frage dich bei jeder Situation: Wer oder was richtet hier einen Schaden an? Eine Person, das Netzwerk oder das Netz selbst?",
      "Cybermobbing und Fake-Profil gehen von Personen aus. Filterblase und Profilbildung gehen vom Netzwerk selbst aus.",
      "Wenn ein gelöschter Beitrag trotzdem noch zu sehen ist, geht es um die Dauerhaftigkeit. Wenn man nicht mehr aufhören kann, geht es um Sucht.",
    ],
    paare: mitName(z, z.auswahl(NETZ_RISIKOARTEN, 4)),
  });
}

const BEITRAG_RICHTIG = [
  "Andere können einen Screenshot machen oder den Beitrag speichern.",
  "Auch wenn du ihn löschst, können Kopien bei anderen weiter bestehen.",
  "Wer einen Beitrag weiterleitet, bestimmt danach mit, wer ihn noch sieht.",
  "Suchmaschinen können eine Kopie noch eine Zeit lang anzeigen.",
  "Je öfter ein Beitrag geteilt wird, desto schwerer lässt er sich ganz entfernen.",
];
const BEITRAG_FALSCH: readonly Falsch[] = [
  { t: "Löschst du einen Beitrag, ist er sofort überall verschwunden.", h: "Gelöscht ist er nur bei dir. Kopien bei anderen bleiben bestehen.", c: "loeschen-mythos" },
  { t: "Nach einem Jahr verschwindet jeder Beitrag von allein.", h: "Es gibt keine automatische Frist. Beiträge können jahrelang auffindbar bleiben.", c: "loeschen-mythos" },
  { t: "Nur öffentliche Beiträge können weitergegeben werden.", h: "Auch ein Beitrag nur für Freunde lässt sich per Screenshot weitergeben.", c: "loeschen-mythos" },
  { t: "In einer privaten Gruppe kann niemand etwas speichern.", h: "Wer den Beitrag sieht, kann ihn auch festhalten.", c: "loeschen-mythos" },
  { t: "Nur der Verfasser kann einen Beitrag speichern.", h: "Jeder, der den Beitrag sieht, kann ihn speichern.", c: "loeschen-mythos" },
];

export const JG10_DS_NETZ_LOESCHEN_ID = "jg10-ds-netz-loeschen";

/** Mehrfachauswahl: Lebensdauer und Verbreitung von Beiträgen */
export function jg10DsNetzLoeschen(seed: number): AufgabeS {
  const z = zufall(seed);
  return mehrS(z, {
    id: JG10_DS_NETZ_LOESCHEN_ID,
    seed,
    ort: ORT_NETZWERKE,
    titel: "Was bleibt von einem Beitrag?",
    auftrag: "Du löschst einen Beitrag aus deinem Profil. Was gilt für Beiträge im Netz? Es können mehrere richtig sein.",
    reiz: "Beiträge im Netz: Lebensdauer und Verbreitung",
    richtig: BEITRAG_RICHTIG,
    falsch: BEITRAG_FALSCH,
    nRichtig: [3, 4],
    gesamt: 6,
    tipps: [
      "Überlege, was andere mit einem Beitrag tun können, solange er zu sehen ist.",
      "Löschen entfernt den Beitrag nur an einer Stelle. Frage dich bei jeder Aussage, ob sie auch Kopien bedenkt.",
    ],
    warum: "Ein Beitrag lässt sich kopieren, solange er zu sehen ist. Löschen entfernt ihn nur bei dir. Darum denkst du vor dem Veröffentlichen nach.",
  });
}

const INHALTE = [
  { nom: "einen Beitrag", pron: "ihn" },
  { nom: "ein Video", pron: "es" },
  { nom: "ein Foto", pron: "es" },
  { nom: "eine Nachricht", pron: "sie" },
] as const;

export const JG10_DS_NETZ_VERBREITUNG_ID = "jg10-ds-netz-verbreitung";

/** Tabelle: Wie schnell verbreitet sich ein Beitrag, wenn jede Person ihn an k weitere schickt? */
export function jg10DsNetzVerbreitung(seed: number): AufgabeK {
  const z = zufall(seed);
  const name = z.pick(NAMEN);
  const k = z.int(2, 6);
  const runden = z.int(3, 5);
  const inhalt = z.pick(INHALTE);
  const neu: number[] = [];
  const gesamt: number[] = [];
  for (let r = 1; r <= runden; r++) {
    neu.push(r === 1 ? k : neu[r - 2] * k);
    gesamt.push((gesamt[r - 2] ?? 0) + neu[r - 1]);
  }
  const reihen: KZelle[][] = Array.from({ length: runden }, (_, i) =>
    i === 0
      ? ["1", String(neu[0]), String(gesamt[0])]
      : [String(i + 1), { erwartet: [String(neu[i])], platzhalter: "Zahl" }, { erwartet: [String(gesamt[i])], platzhalter: "Zahl" }],
  );
  return {
    id: JG10_DS_NETZ_VERBREITUNG_ID,
    seed,
    format: "K",
    ...kopf(ORT_NETZWERKE),
    titel: "Wie schnell verbreitet sich ein Beitrag?",
    auftrag: "Rechne aus, wie viele Personen erreicht werden. Fülle die Tabelle aus.",
    reiz: text(
      `${name} schickt ${inhalt.nom} in Runde 1 an ${k} Personen. In jeder weiteren Runde schickt jede neue Person ${inhalt.pron} an ${k} weitere, die ${inhalt.pron} noch nicht haben.`,
    ),
    tipps: [
      "Betrachte jede Runde einzeln: Wer hat es gerade neu bekommen, und wie viele weitere erreicht jede dieser Personen?",
      "Die Zahl der neuen Personen wächst von Runde zu Runde immer mit demselben Faktor. Vergleiche Runde 1 mit Runde 2.",
      "In der Spalte „Insgesamt“ zählen alle Runden zusammen: die Zeile darüber plus die neuen Personen dieser Runde.",
    ],
    erklaerung: reihen
      .map((_r, i) => `Runde ${i + 1}: ${i === 0 ? neu[0] : `${neu[i - 1]} mal ${k} = ${neu[i]}`} neue Personen, insgesamt ${gesamt[i]}.`)
      .join("\n") + "\nDie Zahl wächst immer schneller. Darum lässt sich ein geteilter Beitrag kaum zurückholen.",
    kopf: ["Runde", "Neue Personen", "Insgesamt"],
    zeilen: reihen,
    unterschrift: "Insgesamt zählt alle Runden zusammen.",
    hinweis: "Mit jeder Runde wird die Zahl der neuen Personen mit demselben Faktor größer.",
  };
}

interface Geschichte {
  /** Vornamen, die zur Geschichte passen (Pronomen) */
  namen: readonly string[];
  titel: string;
  /** Kontexte, die als k in die Schritte eingesetzt werden */
  kontexte: readonly string[];
  schritte: (n: string, k: string) => readonly string[];
}
const FRAUEN = NAMEN.slice(0, 10);
const GESCHICHTEN: readonly Geschichte[] = [
  {
    namen: FRAUEN,
    titel: "Das Leben eines Fotos im Netz",
    kontexte: ["bei der Klassenfahrt", "im Urlaub", "beim Sportfest", "auf dem Schulfest"],
    schritte: (n, k) => [
      `${n} macht ein Foto ${k}.`,
      `${n} veröffentlicht das Foto im Netzwerk.`,
      "Bekannte speichern das Foto und schicken es weiter.",
      `${n} löscht ihren Beitrag.`,
      "Das Foto ist trotzdem noch bei anderen zu sehen.",
    ],
  },
  {
    namen: NAMEN,
    titel: "Der Weg einer Nachricht",
    kontexte: ["eine private Sprachnachricht", "eine private Videonachricht", "eine private Textnachricht", "ein privates Foto"],
    schritte: (n, k) => [
      `${n} schickt ${k} an einen Freund.`,
      "Der Freund leitet die Nachricht an die Klassengruppe weiter.",
      "Aus der Klassengruppe kopieren Mitschüler sie in andere Chats.",
      `${n} erfährt davon und bittet alle um Löschung.`,
      "Die Nachricht ist in vielen Chats, und niemand kann alle Kopien einsammeln.",
    ],
  },
  {
    namen: NAMEN,
    titel: "Das Leben eines Kommentars",
    kontexte: ["unter einen öffentlichen Beitrag", "unter ein öffentliches Video", "in einem offenen Forum", "unter einen Zeitungsartikel"],
    schritte: (n, k) => [
      `${n} schreibt einen wütenden Kommentar ${k}.`,
      "Andere lesen den Kommentar und machen Screenshots.",
      `${n} merkt, dass der Kommentar schadet, und löscht ihn.`,
      "Auch nach dem Löschen werden die Screenshots weiter geteilt.",
      "Jahre später taucht der Kommentar bei einer Suche nach dem Namen wieder auf.",
    ],
  },
  {
    namen: NAMEN,
    titel: "Der Weg eines Scherzes",
    kontexte: ["im Klassenchat", "in der Fußballgruppe", "in der Gruppe der Parallelklasse", "im Chat der AG"],
    schritte: (n, k) => [
      `${n} schreibt ${k} einen Scherz über einen Mitschüler.`,
      "Jemand speichert den Scherz als Screenshot.",
      `${n} merkt, dass der Scherz verletzt, und löscht die Nachricht.`,
      "Auch nach dem Löschen wird der Screenshot in anderen Gruppen verschickt.",
      `Der Scherz ist noch lange im Umlauf, obwohl er ${k} gelöscht ist.`,
    ],
  },
];

export const JG10_DS_NETZ_LEBENSLAUF_ID = "jg10-ds-netz-lebenslauf";

/** Reihenfolge: Lebensdauer und Verbreitung eines Beitrags in Ereignissen */
export function jg10DsNetzLebenslauf(seed: number): AufgabeO {
  const z = zufall(seed);
  const g = z.pick(GESCHICHTEN);
  const schritte = g.schritte(z.pick(g.namen), z.pick(g.kontexte));
  return bauO(z, {
    id: JG10_DS_NETZ_LEBENSLAUF_ID,
    seed,
    ort: ORT_NETZWERKE,
    titel: g.titel,
    auftrag: "Bringe die Ereignisse in die Reihenfolge, in der sie geschehen.",
    tipps: [
      "Überlege, was zuerst geschehen muss, damit das Nächste überhaupt passieren kann.",
      "Löschen kann man nur etwas, das schon veröffentlicht ist. Kopien entstehen, solange der Beitrag zu sehen ist.",
      `Die Geschichte beginnt mit „${schritte[0]}“ und endet mit „${schritte[schritte.length - 1]}“.`,
    ],
    erklaerung: `Erst wird etwas veröffentlicht, dann kopieren andere es, dann wird gelöscht. Die Kopien bleiben.\n${schritte.map((s, i) => `${i + 1}. ${s}`).join("\n")}`,
    schritte,
  });
}

const NETZ_LUECKEN: readonly LueckenVorlage[] = [
  {
    buehne: "Soziale Netzwerke",
    teile: [
      "Kontakt zu Freunden zu halten ist für {n} eine ",
      { luecke: 0 },
      " sozialer Netzwerke. Wenn Fremde deine privaten Fotos sehen, ist das ein ",
      { luecke: 1 },
      ". Mit den Einstellungen zur ",
      { luecke: 2 },
      " legst du fest, wer deine Beiträge sieht.",
    ],
    loesung: ["Möglichkeit", "Risiko", "Privatsphäre"],
    ablenker: ["Pflicht", "Strafe", "Werbung", "Hausaufgabe", "Rechnung"],
    tipps: [
      "Lies jeden Satz zu Ende, bevor du ein Wort wählst. Achte auf „eine“ und „ein“ vor der Lücke.",
      "Kontakt halten ist etwas Gutes. Fremde, die private Fotos sehen, sind etwas Schlechtes.",
      "Denk an die Einstellungen, mit denen du bestimmst, wer deine Beiträge sieht.",
    ],
    erklaerung: "Kontakt halten ist eine Möglichkeit, private Fotos für Fremde sind ein Risiko. Mit den Einstellungen zur Privatsphäre bestimmst du, wer deine Beiträge sieht.",
  },
  {
    buehne: "Beiträge im Netz",
    teile: [
      "Was {n} einmal im Netz veröffentlicht, kann leicht ",
      { luecke: 0 },
      " werden. Auch nach dem Löschen kann eine ",
      { luecke: 1 },
      " bei anderen weiter bestehen. Darum denkst du vor dem ",
      { luecke: 2 },
      " nach, was du ins Netz stellst.",
    ],
    loesung: ["kopiert", "Kopie", "Veröffentlichen"],
    ablenker: ["kopieren", "Pause", "Abschalten", "Schlafen", "Rechnen"],
    tipps: [
      "Lies jeden Satz zu Ende, bevor du ein Wort wählst. Das Wort muss grammatisch passen.",
      "Nach „kann leicht“ und „werden“ braucht es die Partizipform eines Verbs.",
      "Überlege, was du tust, bevor du etwas veröffentlichst.",
    ],
    erklaerung: "Beiträge können leicht kopiert werden. Auch nach dem Löschen bleibt eine Kopie bestehen. Deshalb denkst du vor dem Veröffentlichen nach.",
  },
  {
    buehne: "Verbreitung im Netz",
    teile: [
      "Teilt jede Person einen Beitrag von {n} mit mehreren anderen, wächst die Zahl der Personen von Runde zu Runde immer ",
      { luecke: 0 },
      ". Man nennt das ",
      { luecke: 1 },
      " Wachstum. Ein geteilter Beitrag lässt sich darum kaum noch zurückholen.",
    ],
    loesung: ["schneller", "exponentielles"],
    ablenker: ["langsamer", "lineares", "leiser", "rundes", "kleineres"],
    tipps: [
      "Denke an die Tabelle mit den Runden: Die Zahlen werden von Runde zu Runde größer, und zwar nicht gleichmäßig.",
      "Beim Wachstum in der Lücke werden die Sprünge immer größer.",
      "Das Wort für das Wachstum beginnt mit „expo“.",
    ],
    erklaerung: "Die Zahl der erreichten Personen wächst immer schneller. Das nennt man exponentielles Wachstum. Deshalb lässt sich ein weit geteilter Beitrag kaum noch zurückholen.",
  },
];

export const JG10_DS_NETZ_LUECKEN_ID = "jg10-ds-netz-luecken";

/** Lückentext zu Möglichkeiten, Risiken und Verbreitung */
export function jg10DsNetzLuecken(seed: number): AufgabeB {
  const z = zufall(seed);
  return bauB(z, { id: JG10_DS_NETZ_LUECKEN_ID, seed, ort: ORT_NETZWERKE, titel: "Lücken im Netz füllen", vorlagen: NETZ_LUECKEN });
}

// ===========================================================================
// jg10-3-4 Datenmissbrauch

const PERSON_JA = [
  "Der Name von {n}",
  "Die Handynummer von {n}",
  "Ein Klassenfoto, auf dem {n} gut zu erkennen ist",
  "Die E-Mail-Adresse von {n}",
  "Die IP-Adresse des Tablets, das {n} zu Hause nutzt",
  "Die Mathenote von {n}",
  "Das Geburtsdatum von {n}",
  "Die Lieblingsserie von {n}",
  "Der Wohnort von {n}",
] as const;
const PERSON_NEIN = [
  "Die durchschnittliche Regenmenge im Mai in Deutschland",
  "Die Gesamtzahl der Schüler einer Schule: 640",
  "Die Höchstgeschwindigkeit eines Schnellzugs: 300 km/h",
  "Die Hauptstadt von Frankreich",
  "Die Durchschnittsnote aller Zehntklässler einer Schule",
  "Die Länge eines Fußballfelds",
  "Die Anzahl der Tage im Februar",
] as const;

export const JG10_DS_PERSONENBEZOGEN_ID = "jg10-ds-personenbezogen";

/** Erarbeitung: Tabelle, welche Angaben personenbezogen sind (je Zeile „ja“ oder „nein“) */
export function jg10DsPersonenbezogen(seed: number): AufgabeK {
  const z = zufall(seed);
  const name = z.pick(NAMEN);
  const ja = z.auswahl(PERSON_JA, z.int(2, 3));
  const nein = z.auswahl(PERSON_NEIN, 5 - ja.length);
  const reihen = z.mischen([...ja.map((t) => ({ t: ersetze(t, { n: name }), e: "ja" })), ...nein.map((t) => ({ t, e: "nein" }))]);
  return {
    id: JG10_DS_PERSONENBEZOGEN_ID,
    seed,
    format: "K",
    ...kopf(ORT_MISSBRAUCH),
    titel: "Welche Angaben sind personenbezogen?",
    auftrag: "Welche Angaben beziehen sich auf eine Person? Schreibe in jede Zeile „ja“ oder „nein“.",
    info: {
      titel: "Personenbezogene Daten",
      absaetze: [
        "Personenbezogene Daten sind alle Angaben, die sich auf eine bestimmte oder bestimmbare Person beziehen. Dazu gehören der Name, die Handynummer, die E-Mail-Adresse, ein Foto mit Gesicht und auch die IP-Adresse.",
        "Keine personenbezogenen Daten sind Angaben ohne Bezug zu einer einzelnen Person, zum Beispiel die Regenmenge im Mai oder die Zahl aller Schüler einer Schule.",
      ],
    },
    tipps: [
      "Frage dich bei jeder Angabe: Sagt sie etwas über eine bestimmte Person?",
      "Angaben über Dinge oder über viele Menschen zusammen sagen nichts über eine einzelne Person.",
      `Genau ${ja.length} Angaben sind personenbezogen.`,
    ],
    erklaerung: `Personenbezogen sind die Angaben, die sich auf ${name} beziehen:\n${aufzaehlung(ja.map((t) => ersetze(t, { n: name })))}\nDie übrigen Angaben beziehen sich auf keine bestimmte Person.`,
    kopf: ["Angabe", "Personenbezogen?"],
    zeilen: reihen.map((r) => [r.t, { erwartet: [r.e], platzhalter: "ja oder nein" }]),
    hinweis: "Prüfe, ob sich die Angabe auf eine bestimmte Person bezieht.",
  };
}

const BESONDERS_RICHTIG = [
  "Eine Allergie-Angabe in der Schülerakte (Gesundheitsdaten)",
  "Die Religionszugehörigkeit einer Person",
  "Die politische Meinung einer Person",
  "Ein Fingerabdruck, mit dem ein Handy entsperrt wird (biometrische Daten)",
  "Die Mitgliedschaft in einer Gewerkschaft",
  "Eine ärztliche Diagnose",
  "Genetische Daten aus einem Speicheltest",
];
const BESONDERS_FALSCH: readonly Falsch[] = [
  { t: "Der Vorname und der Nachname", h: "Der Name ist personenbezogen, gehört aber nicht zu den besonders schützenswerten Daten.", c: "schuetzenswert-verwechselt" },
  { t: "Die Wohnanschrift", h: "Die Anschrift ist personenbezogen, aber nicht besonders schützenswert.", c: "schuetzenswert-verwechselt" },
  { t: "Die Handynummer", h: "Die Handynummer ist personenbezogen, aber nicht besonders schützenswert.", c: "schuetzenswert-verwechselt" },
  { t: "Die Klassenstufe", h: "Die Klassenstufe ist personenbezogen, aber nicht besonders schützenswert.", c: "schuetzenswert-verwechselt" },
  { t: "Die E-Mail-Adresse", h: "Die E-Mail-Adresse ist personenbezogen, aber nicht besonders schützenswert.", c: "schuetzenswert-verwechselt" },
  { t: "Die Lieblingsfarbe", h: "Die Lieblingsfarbe ist personenbezogen, aber nicht besonders schützenswert.", c: "schuetzenswert-verwechselt" },
];

export const JG10_DS_BESONDERS_ID = "jg10-ds-besonders-schuetzenswert";

/** Mehrfachauswahl: Welche Daten sind besonders schützenswert? */
export function jg10DsBesonders(seed: number): AufgabeS {
  const z = zufall(seed);
  return mehrS(z, {
    id: JG10_DS_BESONDERS_ID,
    seed,
    ort: ORT_MISSBRAUCH,
    titel: "Besonders schützenswerte Daten",
    auftrag: "Welche Angaben zählen zu den besonders schützenswerten Daten? Es können mehrere richtig sein.",
    info: {
      titel: "Besonders schützenswerte Daten",
      absaetze: [
        "Manche Daten sind so sensibel, dass sie besonders geschützt sind. Dazu gehören Gesundheitsdaten, religiöse und politische Überzeugungen, Angaben zur ethnischen Herkunft, zur Gewerkschaftszugehörigkeit und zum Sexualleben sowie genetische und biometrische Daten.",
        "Wer solche Daten verarbeiten will, braucht in der Regel eine ausdrückliche Einwilligung oder eine besondere gesetzliche Erlaubnis. Name und Adresse sind personenbezogen, gelten aber nicht als besonders schützenswert.",
      ],
    },
    reiz: "Welche Daten sind besonders sensibel?",
    richtig: BESONDERS_RICHTIG,
    falsch: BESONDERS_FALSCH,
    nRichtig: [3, 4],
    gesamt: 6,
    tipps: [
      "Frage dich: Könnte jemand wegen dieser Angabe benachteiligt oder bloßgestellt werden, wenn sie bekannt wird?",
      "Gewöhnliche Angaben wie Name, Adresse oder Telefonnummer sind personenbezogen, aber nicht besonders schützenswert.",
    ],
    warum: "Besonders schützenswert sind sehr private Angaben wie Gesundheit, Glaube, politische Meinung, Gewerkschaft sowie genetische und biometrische Daten. Name, Anschrift oder Handynummer sind „nur“ personenbezogen.",
  });
}

const BANKEN = [
  { name: "Fidelio-Bank", dom: "fidelio-bank.example" },
  { name: "Sparfuchs-Bank", dom: "sparfuchs-bank.example" },
  { name: "Nordtal-Bank", dom: "nordtal-bank.example" },
  { name: "Kleeblatt-Bank", dom: "kleeblatt-bank.example" },
] as const;
const NACHNAMEN = ["Brandt", "Weber", "Schmidt", "Becker", "Krüger", "Berger"] as const;

interface PhishingMerkmal {
  /** Aussage über die Mail, wie sie als Antwort steht */
  aussage: string;
  /** Welche Zeile der Mail dazugehört */
  zeile: string;
  /** Der Inhalt der Zeile: mit Merkmal (da) oder harmlos (nicht) */
  inhalt: (da: boolean, bank: { name: string; dom: string }, nachname: string) => string;
}
const PHISHING_MERKMALE: readonly PhishingMerkmal[] = [
  {
    aussage: "Die Absenderadresse passt nicht zur Webadresse der Bank.",
    zeile: "Von",
    inhalt: (da, b) => (da ? `service@${b.dom.replace(".example", "-sicherheit.example")}` : `service@${b.dom}`),
  },
  {
    aussage: "Die Mail spricht dich nicht mit deinem Namen an.",
    zeile: "Anrede",
    inhalt: (da, _b, n) => (da ? "Sehr geehrter Kunde," : `Guten Tag Herr ${n},`),
  },
  {
    aussage: "Die Mail setzt dich unter Zeitdruck und droht mit einer Sperre.",
    zeile: "Text",
    inhalt: (da) => (da ? "Bitte handeln Sie sofort, sonst wird Ihr Konto in 24 Stunden gesperrt." : "Ab nächster Woche gibt es unsere neue App."),
  },
  {
    aussage: "Die Mail verlangt, dass du Passwort oder PIN eingibst.",
    zeile: "Aufforderung",
    inhalt: (da) => (da ? "Bitte geben Sie auf der Seite Ihr Passwort und Ihre PIN ein." : "Prüfen Sie die Angaben im Kundenportal."),
  },
  {
    aussage: "Der Link führt zu einer anderen Adresse, als er anzeigt.",
    zeile: "Link",
    inhalt: (da, b) => `Angezeigt: https://www.${b.dom}/konto | führt zu: ${da ? "http://konto-pruefung.sichere-eingabe.example" : `https://www.${b.dom}/konto`}`,
  },
];

export const JG10_DS_PHISHING_ID = "jg10-ds-phishing";

/** Mehrfachauswahl: Welche Merkmale verraten, dass die gezeigte Mail Phishing ist? (Die Mail enthält zwei oder drei) */
export function jg10DsPhishing(seed: number): AufgabeS {
  const z = zufall(seed);
  const bank = z.pick(BANKEN);
  const nachname = z.pick(NACHNAMEN);
  const n = z.int(2, 3);
  const da = new Set(z.auswahl(PHISHING_MERKMALE.map((_, i) => i), n));
  const inhalt = (i: number) => PHISHING_MERKMALE[i].inhalt(da.has(i), bank, nachname);
  const wahlen = z.mischen<Wahl>(
    PHISHING_MERKMALE.map((m, i) => ({
      text: m.aussage,
      richtig: da.has(i),
      hinweis: `Das trifft bei dieser Mail nicht zu. Sieh dir die Zeile „${m.zeile}“ genau an.`,
      code: "phishing-erfunden",
    })),
  );
  const zeilen: string[][] = [
    ["Von", inhalt(0)],
    ["Betreff", "Wichtige Mitteilung zu Ihrem Konto"],
    ["Anrede", inhalt(1)],
    ["Text", inhalt(2)],
    ["Aufforderung", inhalt(3)],
    ["Link", inhalt(4)],
  ];
  return bauS(
    {
      id: JG10_DS_PHISHING_ID,
      seed,
      ort: ORT_MISSBRAUCH,
      titel: "Phishing erkennen",
      auftrag: `Nutrotto hat diese Mail von der „${bank.name}“ bekommen. Welche Aussagen treffen auf die Mail zu?`,
      info: {
        titel: "Phishing",
        absaetze: [
          "Beim Phishing versuchen Betrüger, mit gefälschten Mails oder Nachrichten an Passwörter, PINs oder Kontodaten zu kommen. Sie ahmen Banken, Shops oder Behörden nach.",
          "Typische Warnzeichen: eine seltsame Absenderadresse, Zeitdruck oder Drohungen, eine unpersönliche Anrede, Links, die woanders hinführen, und die Aufforderung, Zugangsdaten einzugeben.",
        ],
      },
      reiz: { art: "tabelle", kopf: ["Feld", "Inhalt der Mail"], zeilen },
      tipps: [
        "Lies die Mail Zeile für Zeile und prüfe jede Aussage an der Tabelle.",
        "Prüfe auch, ob die Aussage wirklich in der Mail steht. Nicht jedes Warnzeichen kommt in jeder Mail vor.",
        `Genau ${n} Aussagen treffen zu.`,
      ],
      erklaerung: `Diese Mail ist ein Phishing-Versuch. Die Warnzeichen darin:\n${aufzaehlung(PHISHING_MERKMALE.filter((_, i) => da.has(i)).map((m) => m.aussage))}\nDie Bank würde dich nie auffordern, dein Passwort oder deine PIN über einen Link einzugeben. Lösche solche Mails oder melde sie.`,
    },
    wahlen,
  );
}

const FORMEN = [
  { l: "Jemand schickt {n} eine gefälschte Bank-Mail, damit das Passwort verraten wird.", r: "Phishing" },
  { l: "Ein Unbekannter bestellt mit den gestohlenen Daten von {n} Waren.", r: "Identitätsdiebstahl" },
  { l: "Eine App gibt ohne Wissen von {n} die Daten an eine Werbefirma weiter.", r: "Unerlaubte Weitergabe von Daten" },
  { l: "Angreifer dringen in einen Server ein und kopieren die Daten von Millionen Kunden, darunter {n}.", r: "Datendiebstahl durch Hacking" },
  { l: "Eine Software auf dem Handy von {n} liest heimlich Nachrichten mit und schickt sie weiter.", r: "Spionagesoftware" },
  { l: "Ein Shop wertet jeden Klick von {n} aus, ohne dass {n} es merkt, und erstellt ein Profil darüber, was gelesen und gekauft wird.", r: "Heimliches Tracking" },
] as const;

export const JG10_DS_FORMEN_ID = "jg10-ds-missbrauch-formen";

/** Zuordnen: Beispiele und die Form des Datenmissbrauchs */
export function jg10DsFormen(seed: number): AufgabeZ {
  const z = zufall(seed);
  return bauZ(z, {
    id: JG10_DS_FORMEN_ID,
    seed,
    ort: ORT_MISSBRAUCH,
    titel: "Formen des Datenmissbrauchs",
    auftrag: "Ordne jedem Beispiel die passende Form des Datenmissbrauchs zu.",
    tipps: [
      "Frage dich bei jedem Beispiel: Wer kommt hier wie an fremde Daten, und was macht er damit?",
      "Manche Formen täuschen Menschen (Phishing), manche greifen Geräte oder Server an (Hacking, Spionagesoftware), manche nutzen Daten ohne Erlaubnis (Weitergabe, Tracking).",
      "Wer mit gestohlenen Daten im Namen einer anderen Person handelt, begeht Identitätsdiebstahl. Wer Daten heimlich auswertet, trackt.",
    ],
    paare: mitName(z, z.auswahl(FORMEN, 4)),
  });
}

const APPS = [
  {
    name: "Wecker-Plus",
    was: "stellt Weckzeiten ein und klingelt zur eingestellten Zeit",
    noetig: ["Benachrichtigungen anzeigen", "Töne abspielen", "Im Hintergrund laufen"],
    unnoetig: ["Kontakte lesen", "Standort abfragen", "Mikrofon nutzen"],
  },
  {
    name: "Rechenfix",
    was: "ist ein einfacher Taschenrechner",
    noetig: ["Bildschirm anlassen", "Bei Tastendruck vibrieren", "Speicher für den Verlauf nutzen"],
    unnoetig: ["Kontakte lesen", "Standort abfragen", "Mikrofon nutzen"],
  },
  {
    name: "Gipfelpfad",
    was: "zeigt dir Wanderwege auf einer Karte",
    noetig: ["Standort abfragen", "Internet für Kartendaten nutzen", "Speicher für Offline-Karten nutzen"],
    unnoetig: ["Kontakte lesen", "Mikrofon nutzen", "Nachrichten lesen"],
  },
  {
    name: "Bunt-Knips",
    was: "legt Filter über deine Fotos",
    noetig: ["Kamera nutzen", "Fotos lesen", "Fotos speichern"],
    unnoetig: ["Kontakte lesen", "Standort abfragen", "Telefonstatus abfragen"],
  },
  {
    name: "Vokabelnest",
    was: "hilft dir beim Vokabeln lernen",
    noetig: ["Internet nutzen", "Erinnerungen anzeigen", "Speicher für Vokabeln nutzen"],
    unnoetig: ["Kamera nutzen", "Kontakte lesen", "Standort abfragen"],
  },
  {
    name: "Lichtblick",
    was: "schaltet das Licht der Handykamera als Taschenlampe ein",
    noetig: ["Kamerablitz nutzen", "Bildschirm anlassen", "Bei Tastendruck vibrieren"],
    unnoetig: ["Kontakte lesen", "Standort abfragen", "Mikrofon nutzen"],
  },
];
const BERECHTIGUNG_FAELLE: readonly Fall[] = APPS.flatMap((a) =>
  a.unnoetig.map(
    (u): Fall => ({
      reiz: `{n} lädt die kostenlose App „${a.name}“ herunter. Sie ${a.was}. Bei der Installation fragt sie nach mehreren Zugriffen.`,
      richtig: u,
      falsch: a.noetig.map((t) => ({ t, h: `Diesen Zugriff braucht „${a.name}“ für ihre Aufgabe.`, c: "berechtigung-noetig" })),
      merke: "was die App tun soll und welcher Zugriff dafür gar nichts beiträgt",
      warum: `„${a.name}“ braucht für ihre Aufgabe nur: ${a.noetig.join(", ")}. „${u}“ hat damit nichts zu tun. Kostenlose Apps verdienen oft an Werbung und Daten. Darum sind unnötige Zugriffe ein Warnzeichen.`,
    }),
  ),
);

export const JG10_DS_BERECHTIGUNG_ID = "jg10-ds-berechtigung";

/** Welchen Zugriff braucht die kostenlose App für ihre Aufgabe nicht? */
export function jg10DsBerechtigung(seed: number): AufgabeS {
  const z = zufall(seed);
  return fallS(z, {
    id: JG10_DS_BERECHTIGUNG_ID,
    seed,
    ort: ORT_MISSBRAUCH,
    titel: "Unnötiger Zugriff",
    auftrag: "Welchen Zugriff braucht die App für ihre Aufgabe nicht?",
    faelle: BERECHTIGUNG_FAELLE,
    tipps: [
      "Überlege zuerst, was die App eigentlich tun soll.",
      "Frage dich bei jedem Zugriff: Braucht die App das wirklich, damit sie ihre Aufgabe erfüllt?",
    ],
  });
}

const EINNAHMEN = {
  werbung: { t: "Personalisierte Werbung auf Grundlage gesammelter Nutzerdaten", h: "Das wäre richtig, wenn die App Anzeigen zeigt, die zu deinen Daten passen." },
  freemium: { t: "Bezahlte Zusatzfunktionen (Premium-Abo)", h: "Das wäre richtig, wenn es eine Bezahlversion mit mehr Funktionen gäbe." },
  inapp: { t: "Käufe innerhalb der App", h: "Das wäre richtig, wenn du in der App einzelne Dinge kaufen könntest." },
  daten: { t: "Weitergabe oder Verkauf gesammelter Daten an andere Firmen", h: "Das wäre richtig, wenn die Beschreibung die Weitergabe von Daten an andere Firmen nennt." },
  spenden: { t: "Freiwillige Spenden der Nutzer", h: "Das wäre richtig, wenn der Dienst um freiwillige Beiträge bittet." },
} as const;
type EinnahmeSchluessel = keyof typeof EINNAHMEN;

function einnahmeFall(reiz: string, schluessel: EinnahmeSchluessel, merke: string, warum: string): Fall {
  return {
    reiz,
    richtig: EINNAHMEN[schluessel].t,
    falsch: (Object.keys(EINNAHMEN) as EinnahmeSchluessel[]).filter((k) => k !== schluessel).map((k) => ({ t: EINNAHMEN[k].t, h: EINNAHMEN[k].h, c: "einnahme-falsch" })),
    merke,
    warum,
  };
}

const EINNAHME_FAELLE: readonly Fall[] = [
  einnahmeFall(
    "Die kostenlose Chat-App „Plauderei“ zeigt dir Werbung für Dinge, nach denen du zuletzt gesucht hast.",
    "werbung",
    "woher die Werbung weiß, wofür du dich interessierst",
    "Die Werbung passt zu deinen früheren Suchen. Dafür wertet der Anbieter Daten über dich aus. Du bezahlst mit deinen Daten und deiner Aufmerksamkeit.",
  ),
  einnahmeFall(
    "Die Notiz-App „Merkzettel“ ist gratis. Ordnersortierung und Sprachsuche gibt es nur für 2 Euro im Monat.",
    "freemium",
    "welche Funktionen etwas kosten und welche nicht",
    "Die Grundfunktionen sind gratis, Zusatzfunktionen kosten Geld. Das Modell heißt Freemium.",
  ),
  einnahmeFall(
    "Das Spiel „Beerenjagd“ kostet nichts. Für 99 Cent gibt es zusätzliche Leben und neue Kostüme.",
    "inapp",
    "wofür im Spiel einzelne Beträge fällig werden",
    "Das Spiel verdient an einzelnen Käufen innerhalb der App (In-App-Käufe).",
  ),
  einnahmeFall(
    "Die Wetter-App „Regenbogen“ ist gratis und zeigt keine Werbung. In den Datenschutzhinweisen steht, dass Standortdaten an Partnerfirmen weitergegeben werden.",
    "daten",
    "was in den Datenschutzhinweisen über den Standort steht",
    "Die gesammelten Standortdaten gehen an andere Firmen. Mit Daten lässt sich Geld verdienen.",
  ),
  einnahmeFall(
    "Das Online-Lexikon „Wissensbrunnen“ hat keine Werbung. Am Seitenende bittet es um freiwillige Beiträge.",
    "spenden",
    "worum am Ende der Seite gebeten wird",
    "Der Dienst lebt von freiwilligen Spenden und braucht deshalb keine Werbung.",
  ),
  einnahmeFall(
    "Das soziale Netzwerk „Klickwald“ ist kostenlos und fragt bei der Anmeldung nach Interessen und Wohnort. Auf der Startseite stehen Anzeigen.",
    "werbung",
    "wozu das Netzwerk deine Interessen und deinen Wohnort braucht",
    "Mit deinen Angaben zeigt das Netzwerk Anzeigen, die zu dir passen. Je genauer es dich kennt, desto mehr kann es mit Werbung verdienen.",
  ),
];

export const JG10_DS_EINNAHMEN_ID = "jg10-ds-einnahmen";

/** Das Geschäftsmodell einer kostenlosen App oder eines Dienstes */
export function jg10DsEinnahmen(seed: number): AufgabeS {
  const z = zufall(seed);
  return fallS(z, {
    id: JG10_DS_EINNAHMEN_ID,
    seed,
    ort: ORT_MISSBRAUCH,
    titel: "Wovon lebt der kostenlose Dienst?",
    auftrag: "Lies die Beschreibung. Wovon lebt der Dienst vermutlich?",
    info: {
      titel: "Kostenlos heißt selten umsonst",
      absaetze: [
        "Auch ein kostenloser Dienst muss Geld verdienen. Häufig bezahlst du mit deinen Daten oder deiner Aufmerksamkeit: Der Anbieter wertet aus, was du tust, und zeigt dir dazu passende Werbung.",
        "Andere Wege sind ein Bezahlangebot mit mehr Funktionen (Freemium), Käufe innerhalb der App und freiwillige Spenden.",
      ],
    },
    faelle: EINNAHME_FAELLE,
    vorsatz: "{n} probiert einen neuen Dienst aus. ",
    tipps: [
      "Frage dich: Was bekommt der Anbieter, wenn du die App nutzt? Geld, Daten oder Aufmerksamkeit?",
      "Suche in der Beschreibung nach dem Hinweis auf eine Einnahmequelle: Werbung, ein Preis, ein Kauf, Weitergabe oder eine Bitte um Geld.",
    ],
  });
}

// ===========================================================================
// jg10-3-5 Sichere Kommunikation

const HOSTS = ["meine-bank.example", "schulportal-fuchsbach.example", "webshop-kleeblatt.example", "musikstream.example", "arztpraxis-brandt.example", "stadtbuecherei-lindental.example", "fahrschule-tannhausen.example", "kino-birkenhain.example", "reisebuero-nordtal.example", "lernplattform-ost.example"] as const;
const SICHER_WORTE = ["sicher", "safe", "geschuetzt", "privat"] as const;
const LOGIN_PFADE = ["login", "konto", "bestellung", "anmeldung", "start", "profil", "buchung", "kasse"] as const;

export const JG10_DS_HTTPS_ID = "jg10-ds-https";

/** Erarbeitung: Welche Adresse führt zu einer verschlüsselten Verbindung? */
export function jg10DsHttps(seed: number): AufgabeS {
  const z = zufall(seed);
  const host = z.pick(HOSTS);
  const pfad = z.pick(LOGIN_PFADE);
  const sicherWort = z.pick(SICHER_WORTE);
  const wahlen = z.mischen<Wahl>([
    { text: `https://${host}/${pfad}`, richtig: true },
    { text: `http://${host}/${pfad}`, hinweis: "Das ist http ohne s. Die Daten werden unverschlüsselt übertragen.", code: "https-verwechselt" },
    {
      text: `http://${sicherWort}-${host}/${pfad}`,
      hinweis: `Das Wort „${sicherWort}“ im Namen macht die Verbindung nicht sicher. Entscheidend ist der Anfang: http ohne s.`,
      code: "https-verwechselt",
    },
    {
      text: `http://${host}/${pfad}?modus=https`,
      hinweis: "Das Wort https steht nur hinten in der Adresse. Entscheidend ist der Anfang der Adresse.",
      code: "https-verwechselt",
    },
  ]);
  return bauS(
    {
      id: JG10_DS_HTTPS_ID,
      seed,
      ort: ORT_KOMM,
      titel: "http oder https?",
      auftrag: "Nutrotto will sich anmelden und ein Passwort eingeben. Bei welcher Adresse ist die Verbindung verschlüsselt?",
      info: {
        titel: "http und https",
        absaetze: [
          "Dein Browser sendet beim Aufruf einer Seite Daten an einen Server. Bei http geschieht das unverschlüsselt, wie bei einer Postkarte: Wer unterwegs mitliest, sieht alles.",
          "Bei https werden die Daten verschlüsselt übertragen, wie in einem verschlossenen Brief. Das s steht für „secure“, sicher. https erkennst du am Anfang der Adresse und oft am Schloss-Symbol. Es sagt aber nichts darüber, ob die Seite selbst seriös ist.",
        ],
      },
      tipps: [
        "Sieh dir bei jeder Adresse an, womit sie beginnt. Der Anfang verrät die Art der Verbindung.",
        "Ein Wort im Namen oder hinter dem Fragezeichen verändert die Verbindung nicht. Nur der Anfang der Adresse zählt.",
        "Gesucht ist die Adresse, die mit https beginnt, also mit einem s hinter dem http.",
      ],
      erklaerung: `Nur die Adresse mit https am Anfang überträgt verschlüsselt. Bei http kann jemand im selben Netz mitlesen, auch dein Passwort. Wörter wie „sicher“ oder „https“ an anderer Stelle ändern daran nichts.`,
    },
    wahlen,
  );
}

const PW_WOERTER = ["Wolke", "Kürbis", "Brücke", "Tintenfisch", "Kaffeetasse", "Mondschein", "Rotkehlchen", "Bergsee"] as const;
const PW_SCHWACH = ["Sommer2024!", "Katze", "Hund2024", "ole2009", "fussballfussball11", "Mondschein7", "Blau", "Fahrrad123", "sonne"] as const;
const PW_SONDER = ["!", "?", "#", "%"] as const;

/** Wie viele der vier Zeichenarten (Großbuchstabe, Kleinbuchstabe, Ziffer, Sonderzeichen) kommen vor */
export function passwortArten(p: string): number {
  return [/[A-ZÄÖÜ]/, /[a-zäöüß]/, /[0-9]/, /[^A-Za-zÄÖÜäöüß0-9]/].filter((r) => r.test(p)).length;
}
/** Faustregel der Übung: mindestens 12 Zeichen und mindestens drei Zeichenarten */
export const passwortStark = (p: string): boolean => p.length >= 12 && passwortArten(p) >= 3;

export const JG10_DS_PASSWORT_ID = "jg10-ds-passwort-pruefen";

/** Tabelle: Länge und Zeichenarten zählen, dann nach der Faustregel urteilen (nur ausgedachte Beispiele) */
export function jg10DsPasswort(seed: number): AufgabeK {
  const z = zufall(seed);
  const nStark = z.int(1, 2);
  const stark = Array.from({ length: nStark }, () => `${z.auswahl(PW_WOERTER, 3).join("-")}${z.int(2, 9)}${z.pick(PW_SONDER)}`);
  const schwach = z.auswahl(PW_SCHWACH, 3 - nStark);
  const passwoerter = z.mischen([...stark, ...schwach]);
  const reihen: KZelle[][] = passwoerter.map((p) => [
    p,
    { erwartet: [String(p.length)], platzhalter: "Zahl" },
    { erwartet: [String(passwortArten(p))], platzhalter: "Zahl" },
    { erwartet: [passwortStark(p) ? "stark" : "schwach"], platzhalter: "stark oder schwach" },
  ]);
  return {
    id: JG10_DS_PASSWORT_ID,
    seed,
    format: "K",
    ...kopf(ORT_KOMM),
    titel: "Passwörter bewerten",
    auftrag: "Nutrotto prüft drei ausgedachte Beispiel-Passwörter. Zähle nach und fälle dein Urteil.",
    regel: {
      titel: "Die Faustregel",
      schritte: [
        "Zähle die Zeichen. Mindestens 12 Zeichen sind lang genug.",
        "Zähle die Zeichenarten: Großbuchstaben, Kleinbuchstaben, Ziffern, Sonderzeichen. Mindestens drei Arten sollen vorkommen.",
        "Nur wenn beides erfüllt ist, ist das Passwort stark. Sonst ist es schwach.",
      ],
    },
    tipps: [
      "Zähle die Zeichen einzeln. Sonderzeichen wie ! oder - zählen mit.",
      "Bei den Zeichenarten zählst du nicht die Zeichen, sondern die Arten: Wie viele der vier Gruppen kommen vor?",
      "Nur wenn mindestens 12 Zeichen und mindestens 3 Zeichenarten zusammenkommen, lautet das Urteil „stark“.",
    ],
    erklaerung:
      passwoerter.map((p) => `${p}: ${p.length} Zeichen, ${passwortArten(p)} ${passwortArten(p) === 1 ? "Zeichenart" : "Zeichenarten"}, also ${passwortStark(p) ? "stark" : "schwach"}.`).join("\n") +
      "\nDas ist eine Faustregel. Gut ist ein langes Passwort, das du nur für ein einziges Konto benutzt.",
    kopf: ["Beispiel-Passwort", "Länge", "Zeichenarten", "Urteil"],
    zeilen: reihen,
    hinweis: "Zähle noch einmal nach und vergleiche mit der Faustregel.",
  };
}

const MASSNAHMEN = [
  { l: "{n} benutzt dasselbe Passwort bei Mail und Online-Shop.", r: "Für jedes Konto ein eigenes Passwort verwenden" },
  { l: "Ein Fremder kennt das Passwort von {n}, soll aber trotzdem nicht ins Konto kommen.", r: "Zwei-Faktor-Anmeldung einschalten" },
  { l: "{n} ruft im offenen WLAN eines Cafés Seiten auf.", r: "Nur Seiten mit https nutzen oder ein VPN verwenden" },
  { l: "{n} will eine Nachricht schicken, die nur der Empfänger lesen kann, nicht einmal der Betreiber des Chats.", r: "Ende-zu-Ende-Verschlüsselung nutzen" },
  { l: "Auf dem Handy von {n} wartet ein Update für das Betriebssystem.", r: "Updates zeitnah installieren, weil sie Sicherheitslücken schließen" },
  { l: "Im Postfach von {n} liegt eine Mail mit einem unbekannten Anhang.", r: "Anhang nicht öffnen und den Absender prüfen" },
] as const;

export const JG10_DS_MASSNAHMEN_ID = "jg10-ds-massnahmen";

/** Zuordnen: Situation und die passende Schutzmaßnahme */
export function jg10DsMassnahmen(seed: number): AufgabeZ {
  const z = zufall(seed);
  return bauZ(z, {
    id: JG10_DS_MASSNAHMEN_ID,
    seed,
    ort: ORT_KOMM,
    titel: "Die passende Schutzmaßnahme",
    auftrag: "Ordne jeder Situation die Schutzmaßnahme zu, die am besten hilft.",
    tipps: [
      "Frage dich bei jeder Situation: Wovor soll geschützt werden? Vor dem Mitlesen, vor dem Erraten oder vor Schadsoftware?",
      "Jede Maßnahme schützt vor etwas anderem. Suche zu jeder Situation die, die genau diese Gefahr abwehrt.",
      "Bei einer Gefahr durch ein einziges Passwort hilft ein zweiter Faktor. Bei Mitlesern hilft Verschlüsselung.",
    ],
    paare: mitName(z, z.auswahl(MASSNAHMEN, 4)),
  });
}

const REISEN: readonly { frage: string; schritte: (n: string, g: string) => readonly string[] }[] = [
  {
    frage: "Wie läuft der Aufruf einer https-Seite ab?",
    schritte: (n) => [
      `${n} gibt die Adresse der Seite in den Browser ein.`,
      "Browser und Server vereinbaren eine verschlüsselte Verbindung.",
      "Der Browser sendet die Anfrage verschlüsselt an den Server.",
      "Der Server schickt die Seite verschlüsselt zurück.",
      `Der Browser entschlüsselt die Daten und zeigt ${n} die Seite.`,
    ],
  },
  {
    frage: "Wie läuft das Versenden einer Nachricht mit Ende-zu-Ende-Verschlüsselung ab?",
    schritte: (n, g) => [
      `${n} schreibt die Nachricht auf dem eigenen ${g}.`,
      `Das Gerät verschlüsselt die Nachricht.`,
      "Der Server des Dienstes leitet nur unlesbare Daten weiter.",
      "Das Gerät des Empfängers entschlüsselt die Nachricht.",
      "Der Empfänger liest die Nachricht.",
    ],
  },
  {
    frage: "Wie läuft eine Zwei-Faktor-Anmeldung ab?",
    schritte: (n) => [
      `${n} gibt Benutzername und Passwort ein.`,
      "Der Dienst prüft das Passwort.",
      `Der Dienst schickt einen Code an das Gerät von ${n}.`,
      `${n} tippt den Code ein.`,
      `Der Dienst prüft den Code und lässt ${n} ein.`,
    ],
  },
  {
    frage: "Wie geht man mit einer verdächtigen Mail um?",
    schritte: (n) => [
      `${n} erhält eine Mail mit der Aufforderung, sofort ein Passwort einzugeben.`,
      `${n} prüft Absenderadresse und Link.`,
      `${n} bemerkt, dass der Link zu einer anderen Adresse führt.`,
      `${n} klickt nicht und löscht die Mail.`,
      `${n} meldet die Mail anschließend als Phishing.`,
    ],
  },
];

export const JG10_DS_REISE_ID = "jg10-ds-reise-ordnen";

/** Reihenfolge: Ablauf einer sicheren Verbindung, Nachricht oder Anmeldung */
export function jg10DsReise(seed: number): AufgabeO {
  const z = zufall(seed);
  const r = z.pick(REISEN);
  const schritte = r.schritte(z.pick(NAMEN), z.pick(["Handy", "Tablet", "Laptop"]));
  return bauO(z, {
    id: JG10_DS_REISE_ID,
    seed,
    ort: ORT_KOMM,
    titel: "Der Ablauf Schritt für Schritt",
    auftrag: `Bringe die Schritte in die richtige Reihenfolge. ${r.frage}`,
    tipps: [
      "Überlege, womit der Ablauf anfängt und womit er endet.",
      "Manche Schritte brauchen etwas, das vorher fertig sein muss. Frage bei jeder Karte: Was muss schon erledigt sein?",
      "Suche zuerst die Karten, die unmittelbar aufeinander folgen müssen, und baue von dort aus weiter.",
    ],
    erklaerung: `So läuft es ab:\n${schritte.map((s, i) => `${i + 1}. ${s}`).join("\n")}`,
    schritte,
  });
}

const KOMM_LUECKEN: readonly LueckenVorlage[] = [
  {
    buehne: "https",
    teile: [
      "Mit https wird die Verbindung zwischen dem Gerät von {n} und dem ",
      { luecke: 0 },
      " verschlüsselt. Wer im selben WLAN mitliest, sieht nur ",
      { luecke: 1 },
      " Daten.",
    ],
    loesung: ["Server", "unlesbare"],
    ablenker: ["Drucker", "lesbare", "Monitor", "Toaster", "Radiergummi"],
    tipps: [
      "Lies jeden Satz zu Ende, bevor du ein Wort wählst.",
      "Eine Verbindung hat zwei Enden: das Gerät und den Computer, der die Seite bereitstellt.",
      "Denk daran, was ein Mitleser im WLAN sieht.",
    ],
    erklaerung: "https verschlüsselt die Verbindung zwischen dem Gerät und dem Server. Wer mitliest, sieht nur unlesbare Daten.",
  },
  {
    buehne: "Ende-zu-Ende-Verschlüsselung",
    teile: [
      "Schickt {n} eine Nachricht mit Ende-zu-Ende-Verschlüsselung, verschlüsselt das Gerät des ",
      { luecke: 0 },
      " sie, und erst das Gerät des ",
      { luecke: 1 },
      " entschlüsselt sie. Der ",
      { luecke: 2 },
      " des Dienstes sieht nur unlesbaren Text.",
    ],
    loesung: ["Absenders", "Empfängers", "Betreiber"],
    ablenker: ["Nachbarn", "Herstellers", "Lehrers", "Hundes", "Bäckers"],
    tipps: [
      "Folge der Nachricht von ihrem Anfang bis zu ihrem Ende.",
      "Zuerst wird sie verschlüsselt, am Ende wieder lesbar gemacht. Wer macht was zuerst?",
      "Wer den Dienst betreibt, kann die Nachricht nicht lesen, weil sie nur unlesbar bei ihm ankommt.",
    ],
    erklaerung: "Der Absender verschlüsselt, der Empfänger entschlüsselt. Der Betreiber des Dienstes leitet nur unlesbaren Text weiter.",
  },
  {
    buehne: "Zwei-Faktor-Anmeldung",
    teile: [
      "Bei der Zwei-Faktor-Anmeldung von {n} reicht das ",
      { luecke: 0 },
      " allein nicht aus. Zusätzlich brauchst du einen zweiten ",
      { luecke: 1 },
      ", zum Beispiel einen ",
      { luecke: 2 },
      " auf dem Handy.",
    ],
    loesung: ["Passwort", "Faktor", "Code"],
    ablenker: ["Lesezeichen", "Bildschirm", "Akku", "Gehäuse", "Kabel"],
    tipps: [
      "Lies jeden Satz zu Ende, bevor du ein Wort wählst.",
      "Schau dir den Namen der Anmeldung genau an.",
      "Der zweite Faktor ist etwas, das nur du hast, zum Beispiel eine Zahlenfolge auf deinem Handy.",
    ],
    erklaerung: "Zum Passwort kommt ein zweiter Faktor, zum Beispiel ein Code auf dem Handy. So hilft ein gestohlenes Passwort allein nicht.",
  },
  {
    buehne: "Starke Passwörter",
    teile: [
      "Ein starkes Passwort von {n} ist ",
      { luecke: 0 },
      " und mischt verschiedene ",
      { luecke: 1 },
      ". Du solltest es nie bei mehreren ",
      { luecke: 2 },
      " verwenden.",
    ],
    loesung: ["lang", "Zeichenarten", "Konten"],
    ablenker: ["kurz", "Farben", "Netzteilen", "Schuhen", "Wolken"],
    tipps: [
      "Lies jeden Satz zu Ende, bevor du ein Wort wählst.",
      "Gemischt werden Großbuchstaben, Kleinbuchstaben, Ziffern und Sonderzeichen.",
      "Wenn ein Passwort gestohlen wird, sollen nicht gleich alle deine anderen … betroffen sein.",
    ],
    erklaerung: "Ein starkes Passwort ist lang und mischt Zeichenarten. Für jedes Konto nimmst du ein eigenes, damit ein gestohlenes Passwort nicht alle Konten öffnet.",
  },
];

export const JG10_DS_KOMM_LUECKEN_ID = "jg10-ds-komm-luecken";

/** Lückentext zu Verschlüsselung und sicherer Anmeldung */
export function jg10DsKommLuecken(seed: number): AufgabeB {
  const z = zufall(seed);
  return bauB(z, { id: JG10_DS_KOMM_LUECKEN_ID, seed, ort: ORT_KOMM, titel: "Lücken in der Sicherheit füllen", vorlagen: KOMM_LUECKEN });
}

const URTEIL_FAELLE: readonly Fall[] = [
  {
    reiz: "{f} ruft im offenen WLAN eines Cafés ihre Schulmails auf. Die Adresse der Seite beginnt mit https.",
    richtig: "Mitlesen ist schwer, weil die Verbindung verschlüsselt ist.",
    falsch: [
      { t: "Jeder im Café kann den Inhalt der Seite mitlesen.", h: "Bei https sind die Inhalte verschlüsselt. Ein Mitleser sieht nur unlesbare Daten.", c: "urteil-falsch" },
      { t: "https garantiert, dass die Seite seriös ist.", h: "https schützt den Weg der Daten, sagt aber nichts darüber, wer die Seite betreibt.", c: "urteil-falsch" },
      { t: "Die Verbindung wird erst durch ein VPN verschlüsselt.", h: "Verschlüsselt ist sie schon durch https. Ein VPN wäre ein zusätzlicher Schutz.", c: "urteil-falsch" },
      { t: "Das offene WLAN schaltet die Verschlüsselung ab.", h: "Die https-Verschlüsselung gilt unabhängig vom WLAN.", c: "urteil-falsch" },
    ],
    merke: "was https schützt und was nicht",
    warum: "https verschlüsselt die Verbindung zwischen Browser und Server. Ein Mitleser im Café sieht nur unlesbare Daten. Ob die Seite seriös ist, sagt https nicht.",
  },
  {
    reiz: "{m} bekommt die Nachricht: „Dein Konto wird gesperrt! Klicke sofort auf den Link.“ Der Absender ist ihm unbekannt.",
    richtig: "{m} klickt nicht, sondern prüft die Nachricht über die offizielle Seite des Anbieters.",
    falsch: [
      { t: "{m} klickt schnell, bevor das Konto gesperrt wird.", h: "Zeitdruck ist ein typisches Phishing-Zeichen. Nicht klicken.", c: "urteil-falsch" },
      { t: "{m} leitet die Nachricht an alle Freunde weiter, damit sie gewarnt sind.", h: "Weiterleiten verbreitet den gefährlichen Link. Besser löschen oder melden.", c: "urteil-falsch" },
      { t: "{m} antwortet dem Absender und fragt, ob die Nachricht echt ist.", h: "Eine Antwort verrät dem Absender, dass die Adresse aktiv ist.", c: "urteil-falsch" },
      { t: "Die Nachricht ist harmlos, weil kein Anhang dabei ist.", h: "Auch ein Link allein kann auf eine gefälschte Seite führen.", c: "urteil-falsch" },
    ],
    merke: "welche Merkmale in der Nachricht auf Phishing hindeuten",
    warum: "Zeitdruck und ein unbekannter Absender sind Warnzeichen. {m} klickt nicht und prüft über die offizielle Seite des Anbieters, die er selbst eintippt.",
  },
  {
    reiz: "{f} nutzt für Mail, Webshop und Spielekonto dasselbe Passwort. Bei einem Webshop wird das Passwort gestohlen.",
    richtig: "Angreifer können nun auch ihr Mail- und Spielekonto öffnen.",
    falsch: [
      { t: "Nur der Webshop ist betroffen, die anderen Konten bleiben sicher.", h: "Wer überall dasselbe Passwort nutzt, öffnet mit einem gestohlenen Passwort alle Konten.", c: "urteil-falsch" },
      { t: "Das Passwort ist nach dem Diebstahl automatisch ungültig.", h: "Es bleibt gültig, bis {f} es selbst ändert.", c: "urteil-falsch" },
      { t: "{f} muss nichts tun, weil der Webshop alles repariert.", h: "{f} sollte das Passwort überall ändern und künftig für jedes Konto ein eigenes nutzen.", c: "urteil-falsch" },
    ],
    merke: "was passiert, wenn mehrere Konten dasselbe Passwort haben",
    warum: "Mit dem gestohlenen Passwort probieren Angreifer auch andere Dienste aus. Darum bekommt jedes Konto ein eigenes Passwort.",
  },
  {
    reiz: "Ein Chat-Dienst wirbt mit Ende-zu-Ende-Verschlüsselung. {m} schickt {f} eine Nachricht.",
    richtig: "Nur die Geräte von {m} und {f} können den Inhalt lesen, nicht einmal der Dienst.",
    falsch: [
      { t: "Der Betreiber des Dienstes kann alle Inhalte mitlesen.", h: "Genau das verhindert die Ende-zu-Ende-Verschlüsselung.", c: "urteil-falsch" },
      { t: "{f} kann die Nachricht nicht kopieren oder weitergeben.", h: "{f} kann sie speichern und weitergeben. Verschlüsselung schützt nur den Weg.", c: "urteil-falsch" },
      { t: "Die Nachricht ist nur bis zum Server des Dienstes verschlüsselt.", h: "Das wäre nur eine Verschlüsselung des Transportwegs. Ende-zu-Ende reicht bis zum Gerät des Empfängers.", c: "urteil-falsch" },
    ],
    merke: "von wo bis wo die Nachricht verschlüsselt bleibt",
    warum: "Ende-zu-Ende heißt: verschlüsselt vom Gerät des Absenders bis zum Gerät des Empfängers. Der Betreiber sieht nur unlesbare Daten.",
  },
  {
    reiz: "{f} hat für ihr Konto die Zwei-Faktor-Anmeldung eingerichtet. Später kennt ein Fremder ihr Passwort.",
    richtig: "Der Fremde kommt ohne den zweiten Faktor, zum Beispiel den Code auf dem Handy, nicht ins Konto.",
    falsch: [
      { t: "Der Fremde kommt mit dem Passwort allein ins Konto.", h: "Genau dafür gibt es den zweiten Faktor.", c: "urteil-falsch" },
      { t: "Die Zwei-Faktor-Anmeldung ersetzt das Passwort, es nützt dem Fremden nichts mehr.", h: "Der zweite Faktor kommt zum Passwort dazu, er ersetzt es nicht.", c: "urteil-falsch" },
      { t: "Die Anmeldung dauert länger, ist aber nicht sicherer.", h: "Der zweite Faktor erschwert das Eindringen deutlich.", c: "urteil-falsch" },
    ],
    merke: "was der Fremde außer dem Passwort noch bräuchte",
    warum: "Neben dem Passwort braucht man einen zweiten Faktor, den nur {f} hat. Ein gestohlenes Passwort allein reicht nicht.",
  },
  {
    reiz: "{m} bekommt per Mail eine Rechnung als Zip-Datei von einem Absender, den er nicht kennt. Er soll sie öffnen.",
    richtig: "{m} öffnet den Anhang nicht, löscht die Mail oder fragt über einen sicheren Weg nach.",
    falsch: [
      { t: "{m} öffnet die Datei nur kurz, das ist ungefährlich.", h: "Schon das Öffnen kann Schadsoftware starten.", c: "urteil-falsch" },
      { t: "{m} schaltet sein Virenprogramm aus, damit sich die Datei öffnen lässt.", h: "Das Gegenteil ist richtig: Der Schutz soll an bleiben.", c: "urteil-falsch" },
      { t: "{m} speichert die Datei auf einem USB-Stick, dann ist sie sicher.", h: "Der Speicherort ändert nichts am Inhalt der Datei.", c: "urteil-falsch" },
    ],
    merke: "was ein unbekannter Anhang von einem unbekannten Absender bedeuten kann",
    warum: "Anhänge von Unbekannten können Schadsoftware enthalten. Besser nicht öffnen, löschen oder über einen bekannten Weg beim Absender nachfragen.",
  },
];

export const JG10_DS_URTEIL_ID = "jg10-ds-sicherheit-urteil";

/** Fallbeispiele zur Sicherheit der Kommunikation beurteilen */
export function jg10DsUrteil(seed: number): AufgabeS {
  const z = zufall(seed);
  return fallS(z, {
    id: JG10_DS_URTEIL_ID,
    seed,
    ort: ORT_KOMM,
    titel: "Wie sicher ist das?",
    auftrag: "Lies den Fall. Welche Beurteilung oder welches Verhalten passt?",
    faelle: URTEIL_FAELLE,
    tipps: [
      "Frage dich: Was könnte hier schiefgehen, und welcher Schutz greift?",
      "Prüfe jede Antwort darauf, ob sie das Risiko erkennt oder auf einem Irrtum beruht.",
    ],
  });
}

// ===========================================================================
// jg10-3-6 Recht und Datenschutz

interface Grundfrage {
  frage: string;
  label: string;
  erwartet: readonly string[];
  tipps: readonly [string, string, string];
  erklaerung: string;
}

const GRUNDFRAGEN: readonly Grundfrage[] = [
  {
    frage: "Wie heißt das Recht, selbst über die Preisgabe und Verwendung der eigenen Daten zu bestimmen?",
    label: "Recht",
    erwartet: ["informationelle Selbstbestimmung", "Recht auf informationelle Selbstbestimmung"],
    tipps: [
      "Es geht um ein Recht, das du über deine eigenen Daten hast.",
      "Das Recht besteht aus zwei Wörtern: Das erste beschreibt die Art der Daten, das zweite, was du mit ihnen tust, nämlich selbst bestimmen.",
      "Lies den Info-Kasten noch einmal.",
    ],
    erklaerung: "Das Recht auf informationelle Selbstbestimmung bedeutet, dass jeder selbst über die Preisgabe und Verwendung seiner persönlichen Daten bestimmt.",
  },
  {
    frage: "Welches Gericht hat 1983 im Volkszählungsurteil das Recht auf informationelle Selbstbestimmung begründet?",
    label: "Gericht",
    erwartet: ["Bundesverfassungsgericht", "das Bundesverfassungsgericht", "BVerfG"],
    tipps: [
      "Es ist das höchste deutsche Gericht für Fragen des Grundgesetzes.",
      "Das Gericht sitzt in Karlsruhe und hat „Verfassung“ im Namen.",
      "Das Wort beginnt mit „Bundes“.",
    ],
    erklaerung: "Das Bundesverfassungsgericht hat 1983 im Volkszählungsurteil das Recht auf informationelle Selbstbestimmung aus dem Grundgesetz abgeleitet.",
  },
  {
    frage: "Wie lautet die Abkürzung der europäischen Datenschutz-Grundverordnung?",
    label: "Abkürzung",
    erwartet: ["DSGVO", "DS-GVO"],
    tipps: [
      "Die Verordnung gilt in der ganzen Europäischen Union, seit 2018.",
      "Die Verordnung steht im Info-Kasten.",
      "Gefragt ist die Kurzform des Namens, wie sie dort in Klammern steht.",
    ],
    erklaerung: "Die DSGVO ist die Datenschutz-Grundverordnung der EU. Sie gilt seit 2018 und regelt, wie personenbezogene Daten verarbeitet werden dürfen.",
  },
  {
    frage: "Wie nennt man die Person in einem Betrieb oder einer Behörde, die auf die Einhaltung des Datenschutzes achtet?",
    label: "Funktion",
    erwartet: ["Datenschutzbeauftragter", "Datenschutzbeauftragte", "Datenschutzbeauftragten", "der Datenschutzbeauftragte", "die Datenschutzbeauftragte"],
    tipps: [
      "Die Person arbeitet im Betrieb oder in der Behörde, kontrolliert aber die Regeln.",
      "Sie wird für die Aufgabe beauftragt, also eigens dafür benannt.",
      "Das Wort beginnt mit „Datenschutz“.",
    ],
    erklaerung: "Datenschutzbeauftragte achten in Betrieben und Behörden darauf, dass die Datenschutzregeln eingehalten werden.",
  },
];
const EINLEITUNGEN = ["{n} bereitet ein Referat vor.", "{n} lernt für den Politiktest.", "{n} schreibt einen Merkzettel.", "{n} wiederholt den Datenschutz."] as const;

export const JG10_DS_SELBSTBESTIMMUNG_ID = "jg10-ds-selbstbestimmung";

/** Erarbeitung: Grundbegriffe des Datenschutzrechts eintippen (die Fragen wechseln) */
export function jg10DsSelbstbestimmung(seed: number): AufgabeT {
  const z = zufall(seed);
  const f = z.pick(GRUNDFRAGEN);
  const einleitung = ersetze(z.pick(EINLEITUNGEN), { n: z.pick(NAMEN) });
  return {
    id: JG10_DS_SELBSTBESTIMMUNG_ID,
    seed,
    format: "T",
    ...kopf(ORT_RECHT),
    titel: "Die Grundbegriffe des Datenschutzes",
    auftrag: f.frage,
    info: {
      titel: "Informationelle Selbstbestimmung",
      absaetze: [
        "Du hast das Recht, selbst zu bestimmen, wer welche deiner persönlichen Daten erhält und wofür sie genutzt werden. Dieses Recht heißt informationelle Selbstbestimmung.",
        "Das Bundesverfassungsgericht hat es 1983 im Volkszählungsurteil aus dem Grundgesetz abgeleitet. Daraus entstanden Datenschutzgesetze, heute vor allem die europäische Datenschutz-Grundverordnung (DSGVO), die seit 2018 gilt.",
        "In Betrieben und Behörden achtet ein Datenschutzbeauftragter darauf, dass die Regeln eingehalten werden.",
      ],
    },
    tipps: f.tipps,
    erklaerung: f.erklaerung,
    reiz: [text(einleitung)],
    eingabe: { label: f.label, platzhalter: "Wort", art: "text" },
    erwartet: f.erwartet.map(normalisiere),
    hinweis: "Lies die Frage noch einmal und sieh in den Info-Kasten.",
  };
}

/** `stichwort`: Wortbestandteil als Hinweis im zweiten Tipp; `hinweis`: Satzteil für den dritten Tipp (nur bei Begriffen, deren Name allein wenig sagt) */
const GRUNDSAETZE_TIPPS: Readonly<Record<string, { stichwort: string; hinweis?: string }>> = {
  Zweckbindung: { stichwort: "Zweck", hinweis: "darum, wofür Daten genutzt werden dürfen" },
  Datenminimierung: { stichwort: "minimal", hinweis: "um möglichst wenig Daten" },
  Einwilligung: { stichwort: "einwilligen" },
  Auskunftsrecht: { stichwort: "Auskunft" },
  "Recht auf Löschung": { stichwort: "löschen" },
  Speicherbegrenzung: { stichwort: "Speicher", hinweis: "darum, wie lange Daten bleiben dürfen" },
};
const GRUNDSAETZE = [
  { l: "Zweckbindung", r: "Daten von {n} dürfen nur für den Zweck genutzt werden, für den sie erhoben wurden." },
  { l: "Datenminimierung", r: "Von {n} werden nur so viele Daten erhoben, wie für den Zweck nötig sind." },
  { l: "Einwilligung", r: "Die Zustimmung von {n} muss freiwillig und informiert sein und kann widerrufen werden." },
  { l: "Auskunftsrecht", r: "{n} darf erfahren, welche Daten über die eigene Person gespeichert sind." },
  { l: "Recht auf Löschung", r: "{n} kann unter bestimmten Bedingungen verlangen, dass die Daten gelöscht werden." },
  { l: "Speicherbegrenzung", r: "Daten von {n} werden nicht länger gespeichert, als es der Zweck erfordert." },
] as const;

export const JG10_DS_GRUNDSAETZE_ID = "jg10-ds-grundsaetze";

/** Zuordnen: Begriffe der DSGVO und ihre Bedeutung */
export function jg10DsGrundsaetze(seed: number): AufgabeZ {
  const z = zufall(seed);
  const paare = mitName(z, z.auswahl(GRUNDSAETZE, 4));
  const stichworte = paare.map((p) => GRUNDSAETZE_TIPPS[p.l].stichwort);
  const mitHinweis = paare.filter((p) => GRUNDSAETZE_TIPPS[p.l].hinweis).slice(0, 2);
  const hinweisTipp = mitHinweis.map((p, i) => `${i === 0 ? `Bei „${p.l}“ geht es ` : `bei „${p.l}“ `}${GRUNDSAETZE_TIPPS[p.l].hinweis}`).join(", ");
  return bauZ(z, {
    id: JG10_DS_GRUNDSAETZE_ID,
    seed,
    ort: ORT_RECHT,
    titel: "Regeln der DSGVO",
    auftrag: "Die DSGVO schützt deine Daten mit Regeln. Ordne jedem Begriff seine Bedeutung zu.",
    tipps: [
      "Lies zuerst die Bedeutungen und überlege, welches Wort jeweils im Mittelpunkt steht.",
      `Im Wort steckt oft ein Hinweis: ${stichworte.join(", ")}.`,
      `${hinweisTipp}.`,
    ],
    paare,
  });
}

const RECHTE = {
  zweck: { t: "Zweckbindung", h: "Zweckbindung greift, wenn Daten für einen anderen Zweck genutzt werden als angegeben." },
  minim: { t: "Datenminimierung", h: "Datenminimierung greift, wenn mehr Daten erhoben werden, als nötig sind." },
  auskunft: { t: "Auskunftsrecht", h: "Das Auskunftsrecht greift, wenn jemand wissen will, was über die eigene Person gespeichert ist." },
  widerruf: { t: "Widerruf der Einwilligung", h: "Der Widerruf greift, wenn jemand eine frühere Zustimmung zurücknimmt." },
  loeschung: { t: "Recht auf Löschung", h: "Das Recht auf Löschung greift, wenn jemand verlangt, dass die eigenen Daten entfernt werden." },
} as const;
type RechtSchluessel = keyof typeof RECHTE;

function rechtFall(reiz: string, schluessel: RechtSchluessel, merke: string, warum: string): Fall {
  return {
    reiz,
    richtig: RECHTE[schluessel].t,
    falsch: (Object.keys(RECHTE) as RechtSchluessel[]).filter((k) => k !== schluessel).map((k) => ({ t: RECHTE[k].t, h: RECHTE[k].h, c: "recht-verwechselt" })),
    merke,
    warum,
  };
}

const RECHT_FAELLE: readonly Fall[] = [
  rechtFall(
    "Ein Sportverein sammelt Adressen für Einladungen zum Training. Später gibt er die Adressen an einen Reiseveranstalter für Werbung weiter.",
    "zweck",
    "wofür die Adressen erhoben wurden und wofür sie später genutzt werden",
    "Die Adressen wurden für Einladungen erhoben. Nach der Zweckbindung dürfen Daten nur für den Zweck genutzt werden, für den man sie bekommen hat, und nicht ohne Weiteres für etwas ganz anderes.",
  ),
  rechtFall(
    "Die Schul-App fragt bei der Anmeldung nach Geburtsort und Religion, obwohl sie nur den Stundenplan zeigt.",
    "minim",
    "ob die App alle erfragten Daten für ihre Aufgabe braucht",
    "Für einen Stundenplan sind Geburtsort und Religion nicht nötig. Es sollen nur so viele Daten erhoben werden wie nötig (Datenminimierung).",
  ),
  rechtFall(
    "{n} möchte wissen, welche Daten der Webshop „Kleeblatt“ über die eigene Person gespeichert hat, und fragt dort nach.",
    "auskunft",
    "was die Person von dem Webshop erfahren möchte",
    "Jeder darf erfahren, welche Daten über ihn gespeichert sind. Das ist das Auskunftsrecht.",
  ),
  rechtFall(
    "{n} hat sich für einen Newsletter angemeldet. Jetzt will {n} ihn nicht mehr und nimmt die Zustimmung zurück. {n} verlangt nicht, dass die gespeicherte Adresse gelöscht wird.",
    "widerruf",
    "was die Person in dem Fall verlangt oder zurücknimmt",
    "Eine Einwilligung darf man jederzeit für die Zukunft zurücknehmen. Das ist der Widerruf.",
  ),
  rechtFall(
    "{n} nutzt das Spielekonto nicht mehr und verlangt, dass alle Daten dazu gelöscht werden.",
    "loeschung",
    "was die Person vom Anbieter verlangt",
    "Unter bestimmten Bedingungen kann man verlangen, dass Daten gelöscht werden. Das ist das Recht auf Löschung.",
  ),
];

export const JG10_DS_FALL_ID = "jg10-ds-recht-fall";

/** Fall: Welches Recht oder welcher Grundsatz greift? */
export function jg10DsRechtFall(seed: number): AufgabeS {
  const z = zufall(seed);
  return fallS(z, {
    id: JG10_DS_FALL_ID,
    seed,
    ort: ORT_RECHT,
    titel: "Welches Recht greift hier?",
    auftrag: "Lies den Fall. Welches Datenschutzrecht oder welcher Grundsatz greift?",
    faelle: RECHT_FAELLE,
    vorsatz: "{n} und die Klasse besprechen einen Fall. ",
    tipps: [
      "Finde heraus, was in dem Fall passiert: Wird etwas zu viel erhoben, anders genutzt, abgefragt, zurückgenommen oder verlangt?",
      "Jedes Recht passt zu einer anderen Handlung. Ordne die Handlung im Fall dem passenden Recht zu.",
    ],
  });
}

const AGB_RICHTIG = [
  "AGB sind Vertragsbedingungen, die ein Anbieter für viele Verträge vorformuliert.",
  "In der Datenschutzerklärung muss stehen, welche Daten zu welchem Zweck verarbeitet werden.",
  "Eine Einwilligung muss freiwillig und informiert erfolgen.",
  "Du kannst eine erteilte Einwilligung jederzeit für die Zukunft widerrufen.",
  "Anbieter müssen angeben, wer für die Datenverarbeitung verantwortlich ist.",
];
const AGB_FALSCH: readonly Falsch[] = [
  { t: "Mit dem Klick auf „Akzeptieren“ darf der Anbieter deine Daten beliebig verwenden.", h: "Auch nach einer Einwilligung dürfen Daten nur für den genannten Zweck genutzt werden.", c: "recht-mythos" },
  { t: "Eine Datenschutzerklärung darf geheim bleiben.", h: "Sie muss leicht auffindbar sein, damit du dich informieren kannst.", c: "recht-mythos" },
  { t: "AGB sind bei jedem Anbieter genau gleich.", h: "Jeder Anbieter formuliert eigene AGB.", c: "recht-mythos" },
  { t: "Eine Einwilligung kann man nie mehr zurücknehmen.", h: "Du kannst sie jederzeit für die Zukunft widerrufen.", c: "recht-mythos" },
  { t: "Ein Dienst darf Daten sammeln, solange er nichts darüber sagt.", h: "Er muss dich informieren, bevor er Daten verarbeitet.", c: "recht-mythos" },
];

export const JG10_DS_AGB_AUSSAGEN_ID = "jg10-ds-agb-aussagen";

/** Mehrfachauswahl: Aussagen zu AGB, Datenschutzerklärung und Einwilligung */
export function jg10DsAgbAussagen(seed: number): AufgabeS {
  const z = zufall(seed);
  return mehrS(z, {
    id: JG10_DS_AGB_AUSSAGEN_ID,
    seed,
    ort: ORT_RECHT,
    titel: "AGB, Datenschutzerklärung und Einwilligung",
    auftrag: "Nutrotto liest die Bedingungen einer App. Welche Aussagen sind richtig? Es können mehrere richtig sein.",
    reiz: "AGB (Allgemeine Geschäftsbedingungen), Datenschutzerklärung, Einwilligung",
    richtig: AGB_RICHTIG,
    falsch: AGB_FALSCH,
    nRichtig: [3, 4],
    gesamt: 6,
    tipps: [
      "AGB regeln den Vertrag, die Datenschutzerklärung regelt die Daten. Das sind zwei verschiedene Texte.",
      "Prüfe jede Aussage: Würde sie dich als Nutzer schützen oder dem Anbieter alles erlauben? Der Datenschutz schützt dich.",
    ],
    warum: "AGB regeln den Vertrag, die Datenschutzerklärung die Datenverarbeitung. Deine Einwilligung muss freiwillig und informiert sein, und du darfst sie widerrufen.",
  });
}

const DOKUMENTE = [
  { l: "AGB (Allgemeine Geschäftsbedingungen)", r: "Sie legen fest, unter welchen Bedingungen {n} den Dienst nutzen darf." },
  { l: "Datenschutzerklärung (Datenschutzrichtlinie)", r: "Sie nennt, welche Daten von {n} wozu verarbeitet werden." },
  { l: "Impressum", r: "Es nennt, wer für die Seite verantwortlich ist, die {n} besucht." },
  { l: "Cookie-Banner", r: "Hier entscheidet {n}, ob Tracking erlaubt ist." },
  { l: "Auskunftsanfrage", r: "Damit fragt {n} nach, welche Daten über die eigene Person gespeichert sind." },
  { l: "Löschantrag", r: "Damit verlangt {n}, dass gespeicherte Daten entfernt werden." },
] as const;

export const JG10_DS_DOKUMENTE_ID = "jg10-ds-dokumente";

/** Zuordnen: Dokumente und Bausteine einer Webseite und ihr Zweck */
export function jg10DsDokumente(seed: number): AufgabeZ {
  const z = zufall(seed);
  return bauZ(z, {
    id: JG10_DS_DOKUMENTE_ID,
    seed,
    ort: ORT_RECHT,
    titel: "Wozu dient welches Dokument?",
    auftrag: "Auf Webseiten begegnen dir Texte, und du kannst selbst Anfragen stellen. Ordne jedem Text oder jeder Anfrage ihren Zweck zu.",
    tipps: [
      "Überlege, wann du dem Text begegnest: bei der Anmeldung, im Fußbereich der Seite, beim ersten Besuch oder wenn du etwas wissen willst?",
      "Das Impressum nennt den Verantwortlichen. Die Datenschutzerklärung beschreibt die Datenverarbeitung. Die AGB beschreiben den Vertrag.",
      "Beim Cookie-Banner wirst du gefragt, ob du etwas erlaubst. Bei der Auskunftsanfrage fragst du selbst.",
    ],
    paare: mitName(z, z.auswahl(DOKUMENTE, 4)),
  });
}

const GRUNDLAGEN = {
  einwilligung: { t: "Einwilligung der Person", h: "Eine Einwilligung braucht man, wenn weder ein Vertrag noch ein Gesetz die Verarbeitung trägt." },
  vertrag: { t: "Vertrag mit der Person", h: "Ein Vertrag trägt die Verarbeitung nur, wenn sie für ihn nötig ist, zum Beispiel für Lieferung oder Zahlung." },
  gesetz: { t: "Gesetzliche Pflicht", h: "Hier schreibt kein Gesetz die Verarbeitung vor." },
  keine: { t: "Keine Grundlage nötig", h: "Für personenbezogene Daten braucht jede Verarbeitung eine Rechtsgrundlage." },
} as const;
type GrundlageSchluessel = keyof typeof GRUNDLAGEN;

function grundlageFall(reiz: string, schluessel: GrundlageSchluessel, merke: string, warum: string): Fall {
  return {
    reiz,
    richtig: GRUNDLAGEN[schluessel].t,
    falsch: (Object.keys(GRUNDLAGEN) as GrundlageSchluessel[]).filter((k) => k !== schluessel).map((k) => ({ t: GRUNDLAGEN[k].t, h: GRUNDLAGEN[k].h, c: "rechtsgrundlage-falsch" })),
    merke,
    warum: `${warum} Das ist ein vereinfachtes Beispiel, im Einzelfall kommt es auf Einzelheiten an.`,
  };
}

const EINWILLIGUNG_WARUM = "Weder ein Vertrag noch ein Gesetz verlangt das. Darum braucht es die freiwillige Einwilligung der Person.";
const VERTRAG_WARUM = "Die Daten werden gebraucht, damit der Vertrag erfüllt werden kann, zum Beispiel für Lieferung oder Abrechnung. Darum ist keine zusätzliche Einwilligung nötig.";
const GESETZ_WARUM = "Ein Gesetz verlangt die Verarbeitung. Darum ist sie auch ohne Einwilligung erlaubt.";

const GRUNDLAGE_FAELLE: readonly Fall[] = [
  grundlageFall("Ein Fotostudio möchte ein Foto von {n} auf der Webseite des Studios zeigen.", "einwilligung", "ob die Verarbeitung für einen Vertrag nötig ist oder vorgeschrieben wird", EINWILLIGUNG_WARUM),
  grundlageFall("Ein Shop will an {n} täglich Werbemails schicken, obwohl dort noch nie etwas gekauft wurde.", "einwilligung", "ob die Werbung für einen Vertrag nötig ist oder vorgeschrieben wird", EINWILLIGUNG_WARUM),
  grundlageFall("Ein Verein möchte Fotos von {n} auf der Social-Media-Seite des Vereins veröffentlichen.", "einwilligung", "ob die Veröffentlichung für den Vertrag nötig ist oder vorgeschrieben wird", EINWILLIGUNG_WARUM),
  grundlageFall("Ein Webshop speichert die Lieferadresse von {n}, um das bestellte Paket zu verschicken.", "vertrag", "wofür die Adresse gebraucht wird", VERTRAG_WARUM),
  grundlageFall("Ein Streamingdienst speichert den Nutzernamen von {n}, damit {n} sich beim Abo anmelden kann.", "vertrag", "wofür der Nutzername gebraucht wird", VERTRAG_WARUM),
  grundlageFall("Ein Arbeitgeber meldet das Gehalt von {n} an die Sozialversicherung.", "gesetz", "ob der Arbeitgeber hier eine Wahl hat", GESETZ_WARUM),
  grundlageFall("Ein Geschäft muss Rechnungen mehrere Jahre aufbewahren, auch die an {n}.", "gesetz", "wer hier verlangt, dass die Daten gespeichert bleiben", GESETZ_WARUM),
];

export const JG10_DS_GRUNDLAGE_ID = "jg10-ds-rechtsgrundlage";

/** Welche Rechtsgrundlage trägt die Verarbeitung personenbezogener Daten? */
export function jg10DsGrundlage(seed: number): AufgabeS {
  const z = zufall(seed);
  return fallS(z, {
    id: JG10_DS_GRUNDLAGE_ID,
    seed,
    ort: ORT_RECHT,
    titel: "Wann dürfen Daten verarbeitet werden?",
    auftrag: "Lies den Fall. Worauf stützt sich die Verarbeitung der Daten hier?",
    info: {
      titel: "Wann dürfen Daten verarbeitet werden?",
      absaetze: [
        "Die DSGVO verbietet nicht jede Datenverarbeitung. Sie verlangt aber für jede Verarbeitung personenbezogener Daten eine Rechtsgrundlage.",
        "Die häufigsten Gründe: Die Person hat eingewilligt. Die Verarbeitung ist für einen Vertrag nötig, zum Beispiel für die Lieferung einer Bestellung. Oder ein Gesetz schreibt sie vor, zum Beispiel für Steuern.",
      ],
    },
    faelle: GRUNDLAGE_FAELLE,
    tipps: [
      "Es gibt drei häufige Gründe: Einwilligung, Vertrag oder Gesetz. Suche den, der zum Fall passt.",
      "Frage dich: Braucht der Anbieter die Daten, um seine Leistung zu erbringen? Oder schreibt ein Gesetz sie vor? Oder fragt er freiwillig an?",
    ],
  });
}

// ===========================================================================
// Katalog

export const JG10_3_EINTRAEGE: readonly Katalogeintrag[] = [
  // 3.1 Suchanfragen
  eintrag(ORT_SUCHE, { id: JG10_DS_NUTZUNG_ID, format: "Z", titel: "Wozu nutzt man das Internet?", generator: jg10DsNutzungZuordnen }),
  eintrag(ORT_SUCHE, { id: JG10_DS_NUTZUNG_MEHRERE_ID, format: "S", titel: "Welche Tätigkeiten passen zur Nutzungsart?", generator: jg10DsNutzungMehrere }),
  eintrag(ORT_SUCHE, { id: JG10_DS_ANFRAGE_ID, format: "S", titel: "Die passende Suchanfrage", generator: jg10DsAnfrageWaehlen }),
  eintrag(ORT_SUCHE, { id: JG10_DS_OPERATOREN_ID, format: "Z", titel: "Suchanfragen verfeinern", generator: jg10DsOperatoren }),
  eintrag(ORT_SUCHE, { id: JG10_DS_VERFEINERN_ID, format: "O", titel: "Von allgemein zu genau", generator: jg10DsVerfeinern }),
  eintrag(ORT_SUCHE, { id: JG10_DS_SUCHMASCHINE_ID, format: "S", titel: "Was steckt hinter der Suchmaschine?", generator: jg10DsSuchmaschine }),
  // 3.2 Seriosität von Quellen
  eintrag(ORT_QUELLEN, { id: JG10_DS_QUELLE_VERGLEICH_ID, format: "S", titel: "Welche Quelle ist seriöser?", generator: jg10DsQuelleVergleich }),
  eintrag(ORT_QUELLEN, { id: JG10_DS_QUELLE_MERKMALE_ID, format: "S", titel: "Merkmale seriöser Quellen", generator: jg10DsQuelleMerkmale }),
  eintrag(ORT_QUELLEN, { id: JG10_DS_QUELLE_WARNZEICHEN_ID, format: "Z", titel: "Warnzeichen erkennen", generator: jg10DsQuelleWarnzeichen }),
  eintrag(ORT_QUELLEN, { id: JG10_DS_QUELLE_ADRESSE_ID, format: "S", titel: "Echte Adresse erkennen", generator: jg10DsQuelleAdresse }),
  eintrag(ORT_QUELLEN, { id: JG10_DS_QUELLE_TABELLE_ID, format: "K", titel: "Quellen prüfen und urteilen", generator: jg10DsQuelleTabelle }),
  eintrag(ORT_QUELLEN, { id: JG10_DS_QUELLE_INTERESSE_ID, format: "S", titel: "Welches Interesse steckt dahinter?", generator: jg10DsQuelleInteresse }),
  // 3.3 Soziale Netzwerke
  eintrag(ORT_NETZWERKE, { id: JG10_DS_NETZ_CHANCE_ID, format: "S", titel: "Möglichkeit oder Risiko?", generator: jg10DsNetzChanceRisiko }),
  eintrag(ORT_NETZWERKE, { id: JG10_DS_NETZ_RISIKEN_ID, format: "Z", titel: "Welches Risiko steckt dahinter?", generator: jg10DsNetzRisikoarten }),
  eintrag(ORT_NETZWERKE, { id: JG10_DS_NETZ_LOESCHEN_ID, format: "S", titel: "Was bleibt von einem Beitrag?", generator: jg10DsNetzLoeschen }),
  eintrag(ORT_NETZWERKE, { id: JG10_DS_NETZ_VERBREITUNG_ID, format: "K", titel: "Wie schnell verbreitet sich ein Beitrag?", generator: jg10DsNetzVerbreitung }),
  eintrag(ORT_NETZWERKE, { id: JG10_DS_NETZ_LEBENSLAUF_ID, format: "O", titel: "Das Leben eines Beitrags im Netz", generator: jg10DsNetzLebenslauf }),
  eintrag(ORT_NETZWERKE, { id: JG10_DS_NETZ_LUECKEN_ID, format: "B", titel: "Lücken im Netz füllen", generator: jg10DsNetzLuecken }),
  // 3.4 Datenmissbrauch
  eintrag(ORT_MISSBRAUCH, { id: JG10_DS_PERSONENBEZOGEN_ID, format: "K", titel: "Welche Angaben sind personenbezogen?", generator: jg10DsPersonenbezogen }),
  eintrag(ORT_MISSBRAUCH, { id: JG10_DS_BESONDERS_ID, format: "S", titel: "Besonders schützenswerte Daten", generator: jg10DsBesonders }),
  eintrag(ORT_MISSBRAUCH, { id: JG10_DS_PHISHING_ID, format: "S", titel: "Phishing erkennen", generator: jg10DsPhishing }),
  eintrag(ORT_MISSBRAUCH, { id: JG10_DS_FORMEN_ID, format: "Z", titel: "Formen des Datenmissbrauchs", generator: jg10DsFormen }),
  eintrag(ORT_MISSBRAUCH, { id: JG10_DS_BERECHTIGUNG_ID, format: "S", titel: "Unnötiger Zugriff", generator: jg10DsBerechtigung }),
  eintrag(ORT_MISSBRAUCH, { id: JG10_DS_EINNAHMEN_ID, format: "S", titel: "Wovon lebt der kostenlose Dienst?", generator: jg10DsEinnahmen }),
  // 3.5 Sichere Kommunikation
  eintrag(ORT_KOMM, { id: JG10_DS_HTTPS_ID, format: "S", titel: "http oder https?", generator: jg10DsHttps }),
  eintrag(ORT_KOMM, { id: JG10_DS_PASSWORT_ID, format: "K", titel: "Passwörter bewerten", generator: jg10DsPasswort }),
  eintrag(ORT_KOMM, { id: JG10_DS_MASSNAHMEN_ID, format: "Z", titel: "Die passende Schutzmaßnahme", generator: jg10DsMassnahmen }),
  eintrag(ORT_KOMM, { id: JG10_DS_REISE_ID, format: "O", titel: "Der Ablauf Schritt für Schritt", generator: jg10DsReise }),
  eintrag(ORT_KOMM, { id: JG10_DS_KOMM_LUECKEN_ID, format: "B", titel: "Lücken in der Sicherheit füllen", generator: jg10DsKommLuecken }),
  eintrag(ORT_KOMM, { id: JG10_DS_URTEIL_ID, format: "S", titel: "Wie sicher ist das?", generator: jg10DsUrteil }),
  // 3.6 Recht und Datenschutz
  eintrag(ORT_RECHT, { id: JG10_DS_SELBSTBESTIMMUNG_ID, format: "T", titel: "Die Grundbegriffe des Datenschutzes", generator: jg10DsSelbstbestimmung }),
  eintrag(ORT_RECHT, { id: JG10_DS_GRUNDSAETZE_ID, format: "Z", titel: "Regeln der DSGVO", generator: jg10DsGrundsaetze }),
  eintrag(ORT_RECHT, { id: JG10_DS_FALL_ID, format: "S", titel: "Welches Recht greift hier?", generator: jg10DsRechtFall }),
  eintrag(ORT_RECHT, { id: JG10_DS_AGB_AUSSAGEN_ID, format: "S", titel: "AGB, Datenschutzerklärung und Einwilligung", generator: jg10DsAgbAussagen }),
  eintrag(ORT_RECHT, { id: JG10_DS_DOKUMENTE_ID, format: "Z", titel: "Wozu dient welches Dokument?", generator: jg10DsDokumente }),
  eintrag(ORT_RECHT, { id: JG10_DS_GRUNDLAGE_ID, format: "S", titel: "Wann dürfen Daten verarbeitet werden?", generator: jg10DsGrundlage }),
];
