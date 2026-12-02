// Helfer für Klasse 10, Kapitel 1 (Vierfeldertafeln): Sachkontexte mit Grammatik-Bausteinen, Tafeln, Löser für
// „Tafel ergänzen“, Baumdiagramme aus Tafeln, Rundungs- und Tastenhelfer. Zufall nur über das übergebene rng.

import { formatNumber } from "../check";
import type { Content, Inline, Mistake, NumberGap, Rng, TreeBranch } from "../types";
import { num, reduce, type Draft } from "./util-f7-k6";

export const fmt = formatNumber;
export const r9 = (x: number) => Math.round(x * 1e9) / 1e9;
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const join = (...parts: string[]) => parts.filter((p) => p && p.trim()).join(" ");

// ---------------------------------------------------------------------------
// Sachkontexte: zwei Merkmale mit je zwei Ausprägungen

/** Merkmal der Zeilen (Personengruppen): Wortformen für Sätze */
export interface RowT {
  heads: [string, string];
  /** nach einer Zahl: „35 Mädchen“, „35 Geimpfte“ */
  cnt: [string, string];
  /** nach „der“ (Genitiv Plural): „der Mädchen“, „der Geimpften“ */
  gen: [string, string];
  /** nach „unter den“: „den Kindern“ */
  dat: [string, string];
  /** nach „ist“: „ein Mädchen“, „geimpft“ */
  sg: [string, string];
  /** nach „sind“: „Mädchen“, „geimpft“ */
  pl: [string, string];
}
/** Merkmal der Spalten (Eigenschaft als Verb): „kommt mit dem Bus“ */
export interface ColT {
  heads: [string, string];
  v: string;
  vPl: string;
  rest: [string, string];
}
export interface Who {
  /** Genitiv Plural: „der Befragten“ */
  pl: string;
  /** Dativ Plural: „unter allen Befragten“ */
  dat: string;
  /** „Die ausgewählte Person“ */
  Sg: string;
  pron: string;
  /** „eine Person“ */
  one: string;
  /** Satz mit der Gesamtzahl */
  total: (n: string) => string;
  /** „befragt“, „erfasst“, „geprüft“ */
  verb: string;
}
export interface Ctx {
  key: string; intro: string; who: Who; row: RowT; col: ColT; alt: ColT;
  /** zwei Klassen: höchstens etwa 60, Zeilensummen 22–32 */ small?: boolean;
  /** größte plausible Gesamtzahl */ maxN?: number;
  /** plausibler Anteil (in %) der Spalte 0 innerhalb von Zeile 0 bzw. Zeile 1 */ rate?: [[number, number], [number, number]];
  /** Zeilenmerkmal etwa halbe-halbe (Mädchen/Jungen, Jahrgänge): Zeile 0 macht 40–60 % aus */ half?: boolean;
  /** Richtung: −1 = Zeile 0 hat den kleineren Anteil, 1 = den größeren, 0 = egal */ dir?: -1 | 0 | 1;
}

const GETESTET: Who = { pl: "Getesteten", dat: "Getesteten", Sg: "Die ausgewählte Person", pron: "sie", one: "eine Person", total: (n) => `Insgesamt wurden ${n} Personen getestet.`, verb: "getestet" };
const PERSONEN = (verb = "befragt"): Who => ({ pl: "Befragten", dat: "Befragten", Sg: "Die ausgewählte Person", pron: "sie", one: "eine Person", total: (n) => `Insgesamt wurden ${n} Personen ${verb}.`, verb });
const JUGEND: Who = { pl: "Befragten", dat: "Befragten", Sg: "Die ausgewählte Person", pron: "sie", one: "eine Person", total: (n) => `Insgesamt wurden ${n} Jugendliche befragt.`, verb: "befragt" };
const MAEDCHEN: RowT = { heads: ["Mädchen", "Jungen"], cnt: ["Mädchen", "Jungen"], gen: ["Mädchen", "Jungen"], dat: ["Mädchen", "Jungen"], sg: ["ein Mädchen", "ein Junge"], pl: ["Mädchen", "Jungen"] };
const KINDER: RowT = { heads: ["Kinder", "Erwachsene"], cnt: ["Kinder", "Erwachsene"], gen: ["Kinder", "Erwachsenen"], dat: ["Kindern", "Erwachsenen"], sg: ["ein Kind", "erwachsen"], pl: ["Kinder", "Erwachsene"] };
const KLASSE = (a: string, b: string): RowT => ({
  heads: [a, b], cnt: [`Jugendliche aus der ${a}`, `Jugendliche aus der ${b}`], gen: [`Jugendlichen aus der ${a}`, `Jugendlichen aus der ${b}`],
  dat: [`Jugendlichen aus der ${a}`, `Jugendlichen aus der ${b}`], sg: [`in der ${a}`, `in der ${b}`], pl: [`in der ${a}`, `in der ${b}`],
});
const JAHRGANG = (a: number, b: number): RowT => ({
  heads: [`Jg. ${a}`, `Jg. ${b}`], cnt: [`Jugendliche aus Jahrgang ${a}`, `Jugendliche aus Jahrgang ${b}`], gen: [`Jugendlichen aus Jahrgang ${a}`, `Jugendlichen aus Jahrgang ${b}`],
  dat: [`Jugendlichen aus Jahrgang ${a}`, `Jugendlichen aus Jahrgang ${b}`], sg: [`aus Jahrgang ${a}`, `aus Jahrgang ${b}`], pl: [`aus Jahrgang ${a}`, `aus Jahrgang ${b}`],
});
const col = (heads: [string, string], v: string, vPl: string, rest: [string, string]): ColT => ({ heads, v, vPl, rest });

export const CTX: Ctx[] = [
  { key: "schulweg", maxN: 300, half: true, rate: [[20, 70], [20, 70]], dir: 0, intro: "An einer Schule wurden Jugendliche aus den Jahrgängen 9 und 10 zu ihrem Schulweg befragt.", who: JUGEND, row: MAEDCHEN, col: col(["Bus", "kein Bus"], "kommt", "kommen", ["mit dem Bus", "nicht mit dem Bus"]), alt: col(["Fahrrad", "kein Fahrrad"], "hat", "haben", ["ein Fahrrad", "kein Fahrrad"]) },
  { key: "brille", maxN: 400, rate: [[10, 35], [30, 65]], dir: -1, intro: "In einem Sportverein wurden die Mitglieder gefragt, ob sie eine Brille tragen.", who: { pl: "Mitglieder", dat: "Mitgliedern", Sg: "Das ausgewählte Mitglied", pron: "es", one: "ein Mitglied", total: (n) => `Insgesamt wurden ${n} Mitglieder befragt.`, verb: "befragt" }, row: KINDER, col: col(["Brille", "keine Brille"], "trägt", "tragen", ["eine Brille", "keine Brille"]), alt: col(["Fußball", "kein Fußball"], "spielt", "spielen", ["Fußball", "kein Fußball"]) },
  { key: "frühstück", maxN: 300, half: true, rate: [[55, 90], [55, 90]], dir: 0, intro: "In der Mittelstufe einer Schule wurde gefragt, wer morgens vor der Schule frühstückt.", who: JUGEND, row: JAHRGANG(8, 10), col: col(["frühstückt", "frühstückt nicht"], "frühstückt", "frühstücken", ["", "nicht"]), alt: col(["Pausenbrot", "kein Pausenbrot"], "hat", "haben", ["ein Pausenbrot dabei", "kein Pausenbrot dabei"]) },
  { key: "instrument", maxN: 300, half: true, rate: [[20, 60], [20, 60]], dir: 0, intro: "Für ein Musikprojekt wurde in den Jahrgängen 9 und 10 gefragt, wer ein Instrument spielt.", who: JUGEND, row: MAEDCHEN, col: col(["Instrument", "kein Instrument"], "spielt", "spielen", ["ein Instrument", "kein Instrument"]), alt: col(["Chor", "kein Chor"], "singt", "singen", ["im Chor", "nicht im Chor"]) },
  { key: "grippe", rate: [[5, 20], [15, 40]], dir: -1, intro: "In einer Gemeinde wurde nach dem Winter erfasst, wer gegen Grippe geimpft war und wer an Grippe erkrankt ist.", who: { ...PERSONEN("erfasst"), pl: "erfassten Personen", dat: "erfassten Personen", total: (n) => `Insgesamt wurden ${n} Personen erfasst.` }, row: { heads: ["geimpft", "nicht geimpft"], cnt: ["Geimpfte", "Ungeimpfte"], gen: ["Geimpften", "Ungeimpften"], dat: ["Geimpften", "Ungeimpften"], sg: ["geimpft", "nicht geimpft"], pl: ["geimpft", "nicht geimpft"] }, col: col(["erkrankt", "nicht erkrankt"], "ist", "sind", ["an Grippe erkrankt", "nicht an Grippe erkrankt"]), alt: col(["über 60", "bis 60"], "ist", "sind", ["älter als 60 Jahre", "höchstens 60 Jahre alt"]) },
  { key: "tablet", rate: [[35, 70], [60, 95]], dir: -1, intro: "In einem Jugendzentrum wurden Kinder und Jugendliche gefragt, ob sie ein eigenes Tablet besitzen.", who: PERSONEN(), row: { heads: ["unter 14", "ab 14"], cnt: ["Kinder unter 14 Jahren", "Jugendliche ab 14 Jahren"], gen: ["Kinder unter 14 Jahren", "Jugendlichen ab 14 Jahren"], dat: ["Kindern unter 14 Jahren", "Jugendlichen ab 14 Jahren"], sg: ["jünger als 14", "mindestens 14"], pl: ["jünger als 14", "mindestens 14"] }, col: col(["Tablet", "kein Tablet"], "besitzt", "besitzen", ["ein eigenes Tablet", "kein eigenes Tablet"]), alt: col(["Smartwatch", "keine Smartwatch"], "trägt", "tragen", ["eine Smartwatch", "keine Smartwatch"]) },
  { key: "klassenfahrt", small: true, intro: "Vor der Klassenfahrt wurden die 10a und die 10b gefragt, ob sie lieber an die Nordsee oder in den Harz fahren möchten.", who: { ...JUGEND, pl: "Jugendlichen", dat: "Jugendlichen" }, row: KLASSE("10a", "10b"), col: col(["Nordsee", "Harz"], "möchte", "möchten", ["an die Nordsee", "in den Harz"]), alt: col(["Bahn", "Bus"], "möchte", "möchten", ["mit der Bahn fahren", "mit dem Bus fahren"]) },
  { key: "schrauben", rate: [[2, 12], [2, 12]], dir: 0, intro: "Ein Betrieb stellt Schrauben auf zwei Maschinen her. Bei einer Kontrolle wurde geprüft, welche Schrauben fehlerhaft sind.", who: { pl: "Schrauben", dat: "Schrauben", Sg: "Die ausgewählte Schraube", pron: "sie", one: "eine Schraube", total: (n) => `Insgesamt wurden ${n} Schrauben geprüft.`, verb: "geprüft" }, row: { heads: ["Maschine A", "Maschine B"], cnt: ["Schrauben von Maschine A", "Schrauben von Maschine B"], gen: ["Schrauben von Maschine A", "Schrauben von Maschine B"], dat: ["Schrauben von Maschine A", "Schrauben von Maschine B"], sg: ["von Maschine A", "von Maschine B"], pl: ["von Maschine A", "von Maschine B"] }, col: col(["fehlerhaft", "in Ordnung"], "ist", "sind", ["fehlerhaft", "in Ordnung"]), alt: col(["verzinkt", "nicht verzinkt"], "ist", "sind", ["verzinkt", "nicht verzinkt"]) },
  { key: "sportfest", maxN: 300, rate: [[35, 75], [15, 50]], dir: 1, intro: "Beim Sportfest wurde erfasst, wer vorher am Zusatztraining teilgenommen hat und wer eine Urkunde bekommen hat.", who: { pl: "Teilnehmenden", dat: "Teilnehmenden", Sg: "Die ausgewählte Person", pron: "sie", one: "eine Person", total: (n) => `Insgesamt haben ${n} Jugendliche teilgenommen.`, verb: "erfasst" }, row: { heads: ["Training", "kein Training"], cnt: ["Teilnehmende mit Zusatztraining", "Teilnehmende ohne Zusatztraining"], gen: ["Teilnehmenden mit Zusatztraining", "Teilnehmenden ohne Zusatztraining"], dat: ["Teilnehmenden mit Zusatztraining", "Teilnehmenden ohne Zusatztraining"], sg: ["im Zusatztraining gewesen", "nicht im Zusatztraining gewesen"], pl: ["im Zusatztraining gewesen", "nicht im Zusatztraining gewesen"] }, col: col(["Urkunde", "keine Urkunde"], "hat", "haben", ["eine Urkunde bekommen", "keine Urkunde bekommen"]), alt: col(["Verein", "kein Verein"], "ist", "sind", ["in einem Sportverein", "in keinem Sportverein"]) },
  { key: "mensa", small: true, intro: "In den Klassen 10a und 10b wurde gefragt, wer mittags in der Mensa isst.", who: { ...JUGEND, pl: "Jugendlichen", dat: "Jugendlichen" }, row: KLASSE("10a", "10b"), col: col(["Mensa", "keine Mensa"], "isst", "essen", ["in der Mensa", "nicht in der Mensa"]), alt: col(["Ganztag", "kein Ganztag"], "ist", "sind", ["im Ganztag angemeldet", "nicht im Ganztag angemeldet"]) },
  { key: "bibliothek", rate: [[10, 45], [10, 45]], dir: 0, intro: "In der Stadtbibliothek wurden Besucherinnen und Besucher gefragt, ob sie E-Books lesen.", who: PERSONEN(), row: KINDER, col: col(["E-Books", "keine E-Books"], "liest", "lesen", ["E-Books", "keine E-Books"]), alt: col(["Ausweis", "kein Ausweis"], "hat", "haben", ["einen Leseausweis", "keinen Leseausweis"]) },
  { key: "lernapp", maxN: 300, rate: [[45, 90], [45, 90]], dir: 0, intro: "Vor einer Vokabelprüfung hat Gruppe A mit einer Lern-App gelernt, Gruppe B mit Karteikarten.", who: { ...JUGEND, pl: "Jugendlichen", dat: "Jugendlichen", total: (n) => `Insgesamt haben ${n} Jugendliche die Prüfung geschrieben.`, verb: "erfasst" }, row: { heads: ["Gruppe A", "Gruppe B"], cnt: ["Jugendliche aus Gruppe A", "Jugendliche aus Gruppe B"], gen: ["Jugendlichen aus Gruppe A", "Jugendlichen aus Gruppe B"], dat: ["Jugendlichen aus Gruppe A", "Jugendlichen aus Gruppe B"], sg: ["in Gruppe A", "in Gruppe B"], pl: ["in Gruppe A", "in Gruppe B"] }, col: col(["bestanden", "nicht bestanden"], "hat", "haben", ["die Prüfung bestanden", "die Prüfung nicht bestanden"]), alt: col(["Nachhilfe", "keine Nachhilfe"], "hat", "haben", ["Nachhilfe", "keine Nachhilfe"]) },
  { key: "tomaten", rate: [[60, 95], [35, 75]], dir: 1, intro: "Im Schulgarten wurden Tomatenpflanzen mit und ohne Dünger gezogen.", who: { pl: "Pflanzen", dat: "Pflanzen", Sg: "Die ausgewählte Pflanze", pron: "sie", one: "eine Pflanze", total: (n) => `Insgesamt wurden ${n} Pflanzen beobachtet.`, verb: "beobachtet" }, row: { heads: ["gedüngt", "nicht gedüngt"], cnt: ["gedüngte Pflanzen", "ungedüngte Pflanzen"], gen: ["gedüngten Pflanzen", "ungedüngten Pflanzen"], dat: ["gedüngten Pflanzen", "ungedüngten Pflanzen"], sg: ["gedüngt", "nicht gedüngt"], pl: ["gedüngt", "nicht gedüngt"] }, col: col(["Früchte", "keine Früchte"], "trägt", "tragen", ["Früchte", "keine Früchte"]), alt: col(["sonnig", "schattig"], "steht", "stehen", ["sonnig", "im Schatten"]) },
];

/** Kontexte für Vergleiche von zwei Gruppen (Erfolg in Spalte 0) */
export const COMPARE_KEYS = ["grippe", "sportfest", "lernapp", "schrauben", "tomaten"];

/** Tests mit Fehlerquoten: Zeile 0 = Merkmal liegt vor, Spalte 0 = Test schlägt an */
export const TEST_CTX: Ctx[] = [
  { key: "krankheit", intro: "Ein Schnelltest soll eine Stoffwechselkrankheit erkennen.", who: GETESTET, row: { heads: ["krank", "gesund"], cnt: ["Erkrankte", "Gesunde"], gen: ["Erkrankten", "Gesunden"], dat: ["Erkrankten", "Gesunden"], sg: ["erkrankt", "gesund"], pl: ["erkrankt", "gesund"] }, col: col(["positiv", "negativ"], "hat", "haben", ["ein positives Testergebnis", "ein negatives Testergebnis"]), alt: col(["positiv", "negativ"], "hat", "haben", ["ein positives Testergebnis", "ein negatives Testergebnis"]) },
  { key: "allergie", intro: "Ein Hauttest soll eine bestimmte Allergie erkennen.", who: GETESTET, row: { heads: ["Allergie", "keine Allergie"], cnt: ["Personen mit Allergie", "Personen ohne Allergie"], gen: ["Personen mit Allergie", "Personen ohne Allergie"], dat: ["Personen mit Allergie", "Personen ohne Allergie"], sg: ["allergisch", "nicht allergisch"], pl: ["allergisch", "nicht allergisch"] }, col: col(["positiv", "negativ"], "hat", "haben", ["ein positives Testergebnis", "ein negatives Testergebnis"]), alt: col(["positiv", "negativ"], "hat", "haben", ["ein positives Testergebnis", "ein negatives Testergebnis"]) },
  { key: "spam", intro: "Ein Spamfilter sortiert E-Mails aus, die er für Werbung hält.", who: { pl: "E-Mails", dat: "E-Mails", Sg: "Die ausgewählte E-Mail", pron: "sie", one: "eine E-Mail", total: (n) => `Insgesamt kamen ${n} E-Mails an.`, verb: "geprüft" }, row: { heads: ["Spam", "kein Spam"], cnt: ["Spam-Mails", "normale Mails"], gen: ["Spam-Mails", "normalen Mails"], dat: ["Spam-Mails", "normalen Mails"], sg: ["eine Spam-Mail", "eine normale Mail"], pl: ["Spam-Mails", "normale Mails"] }, col: col(["aussortiert", "nicht aussortiert"], "wird", "werden", ["vom Filter aussortiert", "nicht vom Filter aussortiert"]), alt: col(["Anhang", "kein Anhang"], "hat", "haben", ["einen Anhang", "keinen Anhang"]) },
  { key: "akku", intro: "Ein Prüfgerät soll defekte Akkus erkennen, bevor sie verkauft werden.", who: { pl: "Akkus", dat: "Akkus", Sg: "Der ausgewählte Akku", pron: "er", one: "ein Akku", total: (n) => `Insgesamt wurden ${n} Akkus geprüft.`, verb: "geprüft" }, row: { heads: ["defekt", "in Ordnung"], cnt: ["defekte Akkus", "einwandfreie Akkus"], gen: ["defekten Akkus", "einwandfreien Akkus"], dat: ["defekten Akkus", "einwandfreien Akkus"], sg: ["defekt", "in Ordnung"], pl: ["defekt", "in Ordnung"] }, col: col(["Fehlermeldung", "keine Meldung"], "bekommt", "bekommen", ["eine Fehlermeldung", "keine Fehlermeldung"]), alt: col(["Fehlermeldung", "keine Meldung"], "bekommt", "bekommen", ["eine Fehlermeldung", "keine Fehlermeldung"]) },
  { key: "pilze", intro: "Eine Pilz-App soll anhand eines Fotos erkennen, ob ein Pilz giftig ist.", who: { pl: "Pilze", dat: "Pilzen", Sg: "Der ausgewählte Pilz", pron: "er", one: "ein Pilz", total: (n) => `Insgesamt wurden ${n} Pilze fotografiert.`, verb: "geprüft" }, row: { heads: ["giftig", "essbar"], cnt: ["giftige Pilze", "essbare Pilze"], gen: ["giftigen Pilze", "essbaren Pilze"], dat: ["giftigen Pilzen", "essbaren Pilzen"], sg: ["giftig", "essbar"], pl: ["giftig", "essbar"] }, col: col(["Warnung", "keine Warnung"], "wird", "werden", ["von der App als giftig gemeldet", "von der App nicht als giftig gemeldet"]), alt: col(["Warnung", "keine Warnung"], "wird", "werden", ["von der App als giftig gemeldet", "von der App nicht als giftig gemeldet"]) },
  { key: "zecken", intro: "Ein Labortest soll erkennen, ob eine Zecke Krankheitserreger trägt.", who: { pl: "Zecken", dat: "Zecken", Sg: "Die ausgewählte Zecke", pron: "sie", one: "eine Zecke", total: (n) => `Insgesamt wurden ${n} Zecken untersucht.`, verb: "untersucht" }, row: { heads: ["infiziert", "nicht infiziert"], cnt: ["infizierte Zecken", "gesunde Zecken"], gen: ["infizierten Zecken", "gesunden Zecken"], dat: ["infizierten Zecken", "gesunden Zecken"], sg: ["infiziert", "nicht infiziert"], pl: ["infiziert", "nicht infiziert"] }, col: col(["positiv", "negativ"], "wird", "werden", ["positiv getestet", "negativ getestet"]), alt: col(["positiv", "negativ"], "wird", "werden", ["positiv getestet", "negativ getestet"]) },
];

/** plausible Grundraten (in %) je Test-Kontext */
export const PREV: Record<string, number[]> = {
  krankheit: [0.1, 0.2, 0.5, 1, 2], akku: [0.1, 0.2, 0.5, 1, 2], allergie: [1, 2, 4, 5, 8, 10],
  zecken: [5, 10, 15, 20, 25, 30], pilze: [5, 8, 10, 15, 20], spam: [20, 25, 30, 40, 50],
};
export const ctxByKey = (key: string) => CTX.find((c) => c.key === key)!;
/** Kontexte ohne „zwei Klassen“ (für Anteile, Wahrscheinlichkeiten, große Gesamtzahlen) */
export const BIG_CTX = CTX.filter((c) => !c.small);
/** „eine zufällig ausgewählte Schraube“ */
export const randomOne = (x: Ctx) => x.who.Sg.replace(/^Die ausgewählte /, "eine zufällig ausgewählte ").replace(/^Das ausgewählte /, "ein zufällig ausgewähltes ").replace(/^Der ausgewählte /, "ein zufällig ausgewählter ");

// ---------------------------------------------------------------------------
// Satzbausteine

/** „kommen mit dem Bus“ (pl) bzw. „kommt mit dem Bus“ */
export const colMain = (c: ColT, j: number, pl = true) => join(pl ? c.vPl : c.v, c.rest[j]);
/** Nebensatz-Stellung: „mit dem Bus kommen“ */
/** nach „ist … und“: „ist“ nicht doppelt („ist geimpft und an Grippe erkrankt“) */
export const andCol = (c: ColT, j: number, pl = true) => (c.v === "ist" || c.v === "sind" ? c.rest[j] : colMain(c, j, pl));
export const colSub = (c: ColT, j: number, pl = true) => join(c.rest[j], pl ? c.vPl : c.v);

/** „35 Mädchen kommen mit dem Bus.“ */
export const sInner = (x: Ctx, i: number, j: number, n: number) => `${fmt(n)} ${x.row.cnt[i]} ${colMain(x.col, j)}.`;
/** „80 der Befragten sind Mädchen.“ */
export const sRow = (x: Ctx, i: number, n: number) => `${fmt(n)} der ${x.who.pl} sind ${x.row.pl[i]}.`;
/** „45 der Befragten kommen mit dem Bus.“ */
export const sCol = (x: Ctx, j: number, n: number) => `${fmt(n)} der ${x.who.pl} ${colMain(x.col, j)}.`;
/** „25 der 60 Mädchen kommen mit dem Bus.“ */
export const sDavon = (x: Ctx, i: number, j: number, k: number, n: number) => `${fmt(k)} der ${fmt(n)} ${x.row.gen[i]} ${colMain(x.col, j)}.`;
/** „Unter den Jungen kommen 20 nicht mit dem Bus.“ */
export const sUnter = (x: Ctx, i: number, j: number, k: number) => join(`Unter den ${x.row.dat[i]} ${x.col.vPl} ${fmt(k)}`, x.col.rest[j]) + ".";

/** Bezugsgruppe als Nominativ: „die Mädchen“, „die Befragten, die mit dem Bus kommen“, „alle Befragten“ */
export const groupRow = (x: Ctx, i: number) => `die ${x.row.gen[i]}`;
export const groupCol = (x: Ctx, j: number) => `die ${x.who.pl}, die ${colSub(x.col, j)}`;
export const groupAll = (x: Ctx) => `alle ${x.who.pl}`;

/** Ereignisse als Satz über die ausgewählte Person */
export const evRow = (x: Ctx, i: number) => `${x.who.Sg} ist ${x.row.sg[i]}.`;
export const evCol = (x: Ctx, j: number) => `${x.who.Sg} ${colMain(x.col, j, false)}.`;
export const evAnd = (x: Ctx, i: number, j: number) => `${x.who.Sg} ist ${x.row.sg[i]} und ${andCol(x.col, j, false)}.`;
/** Frage nach dem Spaltenmerkmal: „Mit welcher Wahrscheinlichkeit kommt sie mit dem Bus?“ */
export const askCol = (x: Ctx, j: number) => join(`Mit welcher Wahrscheinlichkeit ${x.col.v} ${x.who.pron}`, x.col.rest[j]) + "?";
export const askRow = (x: Ctx, i: number) => `Mit welcher Wahrscheinlichkeit ist ${x.who.pron} ${x.row.sg[i]}?`;

/** Ereignisse für Zuordnen-Kärtchen („Ein Mitglied wird aus allen ausgewählt. Es ist erwachsen.“) */
const chosen = (x: Ctx, from: string) => `${cap(x.who.one)} wird aus ${from} ausgewählt. ${cap(x.who.pron)}`;
export const cardAnd = (x: Ctx, i: number, j: number) => `${chosen(x, `allen ${x.who.dat}`)} ist ${x.row.sg[i]} und ${andCol(x.col, j, false)}.`;
export const cardRow = (x: Ctx, i: number) => `${chosen(x, `allen ${x.who.dat}`)} ist ${x.row.sg[i]}.`;
export const cardCol = (x: Ctx, j: number) => `${chosen(x, `allen ${x.who.dat}`)} ${colMain(x.col, j, false)}.`;
export const cardRowCond = (x: Ctx, i: number, j: number) => `${chosen(x, x.row.sg[i].startsWith("in der ") ? x.row.sg[i].replace("in der ", "der ") : `den ${x.row.dat[i]}`)} ${colMain(x.col, j, false)}.`;
export const cardColCond = (x: Ctx, i: number, j: number) => `${chosen(x, `den ${x.who.dat}, die ${colSub(x.col, j)},`)} ist ${x.row.sg[i]}.`;

/** Feldname für Lösungswege und Auswahl: „Mädchen / Bus“, „Summe Mädchen“, „Gesamtzahl“ */
export function cellName(rowHeads: string[], colHeads: string[], i: number, j: number): string {
  const R = rowHeads.length, C = colHeads.length;
  if (i === R && j === C) return "Gesamt (unten rechts)";
  if (j === C) return `Summe ${rowHeads[i]}`;
  if (i === R) return `Summe ${colHeads[j]}`;
  return `${rowHeads[i]} / ${colHeads[j]}`;
}

// ---------------------------------------------------------------------------
// Tafeln

/** vollständige Tafel (Zeilen + Summenzeile) × (Spalten + Summenspalte) aus den inneren Feldern */
export function full(inner: number[][]): number[][] {
  const R = inner.length, C = inner[0].length;
  const out = inner.map((row) => [...row, r9(row.reduce((a, b) => a + b, 0))]);
  const last = Array.from({ length: C + 1 }, (_, j) => r9(out.reduce((a, row) => a + row[j], 0)));
  out.push(last);
  void R;
  return out;
}

/** Löser „Tafel ergänzen“: welche Felder lassen sich aus den bekannten nacheinander bestimmen? */
export interface Derivation { i: number; j: number; how: "diff" | "sum"; from: [number, number][]; line: [number, number] }
export function solve(R: number, C: number, known: boolean[][]): { ok: boolean; steps: Derivation[] } {
  const k = known.map((row) => [...row]);
  const steps: Derivation[] = [];
  const lines: { cells: [number, number][]; sum: [number, number] }[] = [];
  for (let i = 0; i <= R; i++) lines.push({ cells: Array.from({ length: C }, (_, j) => [i, j] as [number, number]), sum: [i, C] });
  for (let j = 0; j <= C; j++) lines.push({ cells: Array.from({ length: R }, (_, i) => [i, j] as [number, number]), sum: [R, j] });
  let changed = true;
  while (changed) {
    changed = false;
    for (const line of lines) {
      const all = [...line.cells, line.sum];
      const unknown = all.filter(([i, j]) => !k[i][j]);
      if (unknown.length !== 1) continue;
      const [ui, uj] = unknown[0];
      const isSum = ui === line.sum[0] && uj === line.sum[1];
      steps.push({ i: ui, j: uj, how: isSum ? "sum" : "diff", from: all.filter(([i, j]) => !(i === ui && j === uj)), line: line.sum });
      k[ui][uj] = true;
      changed = true;
    }
  }
  return { ok: k.every((row) => row.every(Boolean)), steps };
}

/** Rechnung zu einem Löser-Schritt: „60 − 25 = 35“ bzw. „25 + 35 = 60“ */
export function derivText(d: Derivation, values: number[][], show: (v: number) => string = fmt): string {
  const v = values[d.i][d.j];
  if (d.how === "sum") return `${d.from.map(([i, j]) => show(values[i][j])).join(" + ")} = ${show(v)}`;
  const sum = values[d.line[0]][d.line[1]];
  const others = d.from.filter(([i, j]) => !(i === d.line[0] && j === d.line[1]));
  return `${show(sum)} − ${others.map(([i, j]) => show(values[i][j])).join(" − ")} = ${show(v)}`;
}

/** Fehlerwert „addiert statt subtrahiert“ zu einem Löser-Schritt (nur bei diff) */
export function addedInstead(d: Derivation, values: number[][]): number | null {
  if (d.how !== "diff") return null;
  const sum = values[d.line[0]][d.line[1]];
  const others = d.from.filter(([i, j]) => !(i === d.line[0] && j === d.line[1]));
  return r9(sum + others.reduce((a, [i, j]) => a + values[i][j], 0));
}

/** Vierfeldertafel-Inhalt aus einer Zellfunktion über die vollständige Tafel */
export function ffC(rowHeads: string[], colHeads: string[], cell: (i: number, j: number) => Inline[], extra: { total?: number; corner?: string } = {}): Content {
  const R = rowHeads.length, C = colHeads.length;
  const cells = Array.from({ length: R + 1 }, (_, i) => Array.from({ length: C + 1 }, (_, j) => cell(i, j)));
  const c: Content = { t: "fourfold", colHeads, rowHeads, cells };
  if (extra.total) c.total = extra.total;
  if (extra.corner) c.corner = extra.corner;
  return c;
}

/** Tafel als Anzeige */
export const ffShow = (rowHeads: string[], colHeads: string[], values: number[][], show: (v: number) => string = fmt) =>
  ffC(rowHeads, colHeads, (i, j) => [show(values[i][j])]);

export const pctS = (v: number) => `${fmt(r9(v))} %`;
export const decS = (v: number) => fmt(r9(v));

// ---------------------------------------------------------------------------
// Zufallstafeln

/** innere Felder (R × C) mit Summe n, jedes Feld zwischen lo und hi; optional alle verschieden (auch Randsummen) */
export function randInner(rng: Rng, n: number, R: number, C: number, lo: number, hi: number, opts: { distinct?: boolean; step?: number } = {}): number[][] {
  const step = opts.step ?? 1;
  const units = Math.round(n / step), ulo = Math.ceil(lo / step), uhi = Math.floor(hi / step);
  for (let attempt = 0; attempt < 5000; attempt++) {
    const cells: number[] = [];
    let s = 0;
    for (let k = 0; k < R * C - 1; k++) { const v = ulo + Math.floor(rng() * (uhi - ulo + 1)); cells.push(v); s += v; }
    const last = units - s;
    if (last < ulo || last > uhi) continue;
    cells.push(last);
    const inner = Array.from({ length: R }, (_, i) => cells.slice(i * C, i * C + C).map((u) => r9(u * step)));
    if (opts.distinct) {
      const f = full(inner);
      const all = f.flat();
      if (new Set(all).size !== all.length) continue;
    }
    return inner;
  }
  throw new Error("randInner: keine Tafel gefunden");
}

/**
 * Kontext + absolute Tafel: Bei „zwei Klassen“ (small) Zeilensummen 22–32, sonst Gesamtzahl zwischen lo und hi
 * (höchstens maxN des Kontexts). Kontexte, deren maxN unter lo liegt, werden nicht gewählt.
 */
export function ctxTable(rng: Rng, pool: Ctx[], lo: number, hi: number, opts: { distinct?: boolean; C?: number; step?: number } = {}): { x: Ctx; n: number; inner: number[][] } {
  const C = opts.C ?? 2, step = opts.step ?? 1;
  const ok = pool.filter((c) => c.small || (c.maxN ?? Infinity) >= lo);
  const x = ok[Math.floor(rng() * ok.length)];
  for (let attempt = 0; attempt < 5000; attempt++) {
    let inner: number[][];
    if (x.small) {
      const rows = [22 + Math.floor(rng() * 11), 22 + Math.floor(rng() * 11)];
      try { inner = rows.map((r) => randInner(rng, r, 1, C, 2, r - 2 * (C - 1))[0]); } catch { continue; }
    } else {
      const top = Math.min(hi, x.maxN ?? Infinity);
      const n = lo + Math.floor(rng() * (top - lo + 1));
      if (n % step) continue;
      if (x.rate && C === 2) { const t = rateInner(rng, x, n / step); if (!t) continue; inner = t.map((row) => row.map((v) => v * step)); }
      else try { inner = randInner(rng, n, 2, C, Math.max(2, Math.round((n * 0.14) / C)), Math.round((n * 0.9) / C), { step }); } catch { continue; }
    }
    if (opts.distinct) { const all = full(inner).flat(); if (new Set(all).size !== all.length) continue; }
    return { x, n: full(inner)[2][C], inner };
  }
  throw new Error("ctxTable: keine Tafel gefunden");
}

/** zwei Anteile (in %) aus den plausiblen Bereichen des Kontexts, mit Richtung */
export function pickRates(rng: Rng, x: Ctx, grid = 1): [number, number] | null {
  if (!x.rate) return null;
  for (let t = 0; t < 500; t++) {
    const r = x.rate.map(([a, b]) => { const lo = Math.ceil(a / grid), hi = Math.floor(b / grid); return (lo + Math.floor(rng() * (hi - lo + 1))) * grid; }) as [number, number];
    if (x.dir === -1 && !(r[0] < r[1])) continue;
    if (x.dir === 1 && !(r[0] > r[1])) continue;
    return r;
  }
  return null;
}

/**
 * innere Felder (ganze Einheiten, Summe units) mit plausiblen Anteilen je Zeile: Zeile 0 macht 30–70 % aus, Spalte 0
 * in Zeile i liegt im Bereich rate[i] (Richtung dir). null = nicht gefunden.
 */
export function rateInner(rng: Rng, x: Ctx, units: number): number[][] | null {
  for (let t = 0; t < 200; t++) {
    const r0 = Math.round(units * (x.half ? 0.4 + 0.2 * rng() : 0.3 + 0.4 * rng()));
    const rows = [r0, units - r0];
    const rates = pickRates(rng, x);
    if (!rates || rows.some((r) => r < 4)) continue;
    const c0 = rows.map((r, i) => Math.round((r * rates[i]) / 100));
    if (c0.some((c, i) => c < 1 || c > rows[i] - 1)) continue;
    const real = c0.map((c, i) => (100 * c) / rows[i]);
    if (x.rate!.some(([a, b], i) => real[i] < a - 1.5 || real[i] > b + 1.5)) continue;
    if (x.dir === -1 && !(real[0] < real[1] - 1)) continue;
    if (x.dir === 1 && !(real[0] > real[1] + 1)) continue;
    return [[c0[0], rows[0] - c0[0]], [c0[1], rows[1] - c0[1]]];
  }
  return null;
}

/** passt eine Tafel (innere Felder) zu den Plausibilitätsbereichen des Kontexts? (Toleranz 3 Prozentpunkte) */
export function plausible(x: Ctx, inner: number[][]): boolean {
  if (!x.rate) return true;
  const r = inner.map((row) => (100 * row[0]) / (row[0] + row[1]));
  if (x.rate.some(([a, b], i) => r[i] < a - 3 || r[i] > b + 3)) return false;
  if (x.dir === -1 && !(r[0] < r[1] - 1)) return false;
  if (x.dir === 1 && !(r[0] > r[1] + 1)) return false;
  return true;
}

/** relative Tafel in Einheiten (Summe units): mit Plausibilitätsbereich des Kontexts, sonst jedes Feld zwischen lo und hi */
export function unitsTable(rng: Rng, x: Ctx, units: number, lo: number, hi: number): number[][] {
  if (x.rate) for (let t = 0; t < 200; t++) { const u = rateInner(rng, x, units); if (u) return u; }
  return randInner(rng, units, 2, 2, lo, hi);
}

/** kaufmännisches Runden ist eindeutig (Wert liegt nicht auf …5 der nächsten Stelle) */
export const roundSafe = (v: number, digits: number) => {
  const x = Math.abs(v) * 10 ** digits;
  return Math.abs(x - Math.floor(x) - 0.5) > 1e-6;
};
export const roundTo = (v: number, digits: number) => Math.round(r9(v) * 10 ** digits) / 10 ** digits;

// ---------------------------------------------------------------------------
// Lücken

/** Fehlerwerte bei Rundungsvorgabe so runden wie die Eingabe (sonst trifft der Hinweis nie) */
function roundMistakes(gap: NumberGap): NumberGap {
  if (gap.round === undefined || !gap.mistakes) return gap;
  const want = roundTo(gap.answer, gap.round);
  const seen = new Set<number>();
  gap.mistakes = gap.mistakes.map((m) => ({ ...m, value: roundTo(m.value, gap.round!) })).filter((m) => {
    if (Math.abs(m.value - want) < 1e-9 || seen.has(m.value)) return false;
    seen.add(m.value);
    return true;
  });
  if (!gap.mistakes.length) delete gap.mistakes;
  return gap;
}
/** ganze Zahl oder Dezimalzahl als Lücke (Breite fest, verrät nichts) */
export const ngap = (answer: number, extra: Partial<NumberGap> = {}) => roundMistakes(num(r9(answer), { width: 5, ...(Number.isInteger(r9(answer)) ? {} : { decimal: true }), ...extra }));
/** Prozentlücke (optional mit Rundungsvorgabe) */
export const pctGap = (answer: number, round?: number, mistakes?: Mistake[]) =>
  roundMistakes(num(r9(answer), { decimal: true, width: 5, unit: "%", ...(round !== undefined ? { round } : {}), ...(mistakes?.length ? { mistakes: mistakes.map((m) => ({ ...m })) } : {}) }));

/** „63/207 = 7/23“ bzw. „55/151“ (nur kürzen, wenn möglich) */
export const fracChain = (n: number, d: number) => { const [a, b] = reduce(n, d); return a === n ? `${n}/${d}` : `${n}/${d} = ${b === 1 ? a : `${a}/${b}`}`; };
/** gekürzter Bruch als Text „3/8“ */
export const fracS = (n: number, d: number) => { const [a, b] = reduce(n, d); return b === 1 ? String(a) : `${a}/${b}`; };

/**
 * Gleiche Tasten für alle Zahlenfelder einer Aufgabe: hat ein Feld die Komma- bzw. Minus-Taste, bekommen sie alle.
 * (Bruch-Gruppen in Formeln haben immer die Minus-Taste.)
 */
export function uniformKeys(draft: Draft): Draft {
  const gaps: NumberGap[] = [];
  let groups = false;
  const walk = (x: unknown) => {
    if (Array.isArray(x)) { x.forEach(walk); return; }
    if (!x || typeof x !== "object") return;
    const o = x as Record<string, unknown>;
    if (o.gap === "number") gaps.push(o as unknown as NumberGap);
    if (o.t === "math" && Array.isArray(o.groups) && o.groups.length) groups = true;
    for (const [key, v] of Object.entries(o)) if (key !== "mistakes" && key !== "worked" && key !== "hintShow") walk(v);
  };
  for (const s of draft.steps) walk(s.content);
  const signed = groups || gaps.some((g) => g.signed);
  const decimal = gaps.some((g) => g.decimal);
  for (const g of gaps) { if (signed) g.signed = true; if (decimal) g.decimal = true; }
  return draft;
}

// ---------------------------------------------------------------------------
// Baumdiagramme (zweistufig)

/** zweistufiger Baum: Köpfe der Stufen, Beschriftungen je Ast und optional je Pfadende */
export function tree2(first: string[], second: string[], p1: (i: number) => Inline[] | null, p2: (i: number, j: number) => Inline[] | null, end?: (i: number, j: number) => Inline[] | null, extra: { endHead?: string; root?: string } = {}): Content {
  const children: TreeBranch[] = first.map((a, i) => {
    const b: TreeBranch = { label: [a], children: second.map((s, j) => {
      const c: TreeBranch = { label: [s] };
      const p = p2(i, j);
      if (p) c.p = p;
      const e = end?.(i, j);
      if (e) c.end = e;
      return c;
    }) };
    const p = p1(i);
    if (p) b.p = p;
    return b;
  });
  const c: Content = { t: "tree", children };
  if (extra.endHead) c.endHead = extra.endHead;
  if (extra.root) c.root = extra.root;
  return c;
}
