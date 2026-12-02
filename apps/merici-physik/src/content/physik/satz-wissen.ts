// Wissen für die KI-Freitextaufgaben mit ganzen Sätzen: A „Sag es in einem Satz“ (Energiewandler, Abschnitt 1.2) und
// B „Wo ist die Energie geblieben?“ (Energieerhaltung, Abschnitt 1.5). Läuft im Browser und auf dem Server.
//
// Kernprinzip: Die KI urteilt nie. Sie zieht aus dem Satz des Kindes nur Merkmale (Energiearten, Ort, Fehlvorstellung ja/nein).
// Die Musterlösung baut der SERVER selbst aus der Aufgabe (Art + Kennung; dem Client wird nie eine Musterlösung geglaubt), und der
// Vergleich ist deterministisch (diese Datei). Rückmeldungen fragen gezielt und nennen nie das Lösungswort.
import type { EnergyForm } from "../types";
import { ENERGIEN } from "./energie";
import { geraetVonKennung, wortformen, type Geraet } from "./geraete-wissen";
import type { SceneId } from "./scenes";

export const SATZ_MAX_ZEICHEN = 200;

// ---------------------------------------------------------------- Aufgaben

/** A: ein Gerät der Tabelle (geraete-wissen.ts); mitUmgebung = auch die Energie an die Umgebung nennen (Stufe 3) */
export interface WandlerAufgabe { art: "wandler"; kennung: string; mitUmgebung?: boolean }
/** B: eine Szene aus SZENEN */
export interface ErhaltungAufgabe { art: "erhaltung"; kennung: string }
export type SatzAufgabe = WandlerAufgabe | ErhaltungAufgabe;
export type SatzArt = SatzAufgabe["art"];

const FORMEN = Object.keys(ENERGIEN) as EnergyForm[];
const istForm = (x: unknown): x is EnergyForm => typeof x === "string" && (FORMEN as string[]).includes(x);

// ---------------------------------------------------------------- Merkmale (das, was die KI liefert)

/** A: aufgenommene Energiearten, erwünscht abgegebene, an die Umgebung abgegebene, Richtung vertauscht */
export interface WandlerMerkmale { aufgenommen: EnergyForm[]; abgegeben: EnergyForm[]; umgebung: EnergyForm[]; vertauscht: boolean; wortwahl?: Wortwahl[] }
/** Falsche Wörter für eine Energieart, die das Kind benutzt hat („elektronische Energie“, „mechanische Energie“): richtig gedacht, App gibt nur den Hinweis zur Wortwahl */
export type Wortwahl = "elektronisch" | "mechanisch";
export const WORTWAHL: readonly Wortwahl[] = ["elektronisch", "mechanisch"];
export const istWortwahl = (x: unknown): x is Wortwahl => typeof x === "string" && (WORTWAHL as readonly string[]).includes(x);
/** Hinweis zur Wortwahl für das Kind: so sagt man es im Unterricht */
export function wortwahlHinweis(w: readonly Wortwahl[] | undefined): string | null {
  if (!w?.length) return null;
  const teile = [w.includes("elektronisch") ? "elektrische Energie" : null, w.includes("mechanisch") ? "Bewegungsenergie" : null].filter((x): x is string => !!x);
  return `Man sagt: ${teile.join(" und ")}.`;
}
/**
 * B: genannte Energiearten, Ort außerhalb des bewegten Körpers (auch nur „Umgebung“), genau genannte Orte (nach Gruppen, `orte`), behauptet „verschwunden/verbraucht“.
 * `orte` fehlt bei Antworten, die nur die Umgebung kennen (zählt dann als leer).
 */
export interface ErhaltungMerkmale { energiearten: EnergyForm[]; ortUmgebung: boolean; orte?: OrtArt[]; verschwunden: boolean; wortwahl?: Wortwahl[] }

/** Gruppen von Orten, an denen die Wärme am Ende steckt (die KI sortiert die Wörter des Kindes in diese Gruppen; der Server urteilt je Szene) */
export const ORT_ARTEN = ["luft", "boden", "wasser", "haende", "bauteile", "wand_moebel", "gegenstand"] as const;
export type OrtArt = (typeof ORT_ARTEN)[number];
export const istOrtArt = (x: unknown): x is OrtArt => typeof x === "string" && (ORT_ARTEN as readonly string[]).includes(x);
export type SatzMerkmale = ({ art: "wandler" } & WandlerMerkmale) | ({ art: "erhaltung" } & ErhaltungMerkmale);

/** Antwort auf eine Anfrage (Server) bzw. Urteil aus den Satzbausteinen (Browser); unklar = nichts gewertet, kein Versuch */
export interface SatzRuling {
  v: "richtig" | "falsch" | "unklar";
  src: "ki" | "auswahl" | "vorfilter";
  /** Rückmeldung für das Kind (bei falsch) */
  text?: string;
  merkmale?: SatzMerkmale;
}

// ---------------------------------------------------------------- Lesehilfen für den Satztext (deterministisch, ohne KI)

/** Wortwahl aus dem Satz: „elektronische Energie“, „mechanische Energie“ (die KI meldet sie auch selbst; beides wird vereint) */
export function wortwahlAusText(text: string): Wortwahl[] {
  const aus: Wortwahl[] = [];
  if (/elektronisch\w*\s+energie/i.test(text)) aus.push("elektronisch");
  if (/mechanisch\w*\s+energie/i.test(text)) aus.push("mechanisch");
  return aus;
}

const ORT_STICHWORTE: Record<OrtArt, string[]> = {
  luft: ["luft", "zimmer", "raum"],
  boden: ["boden", "strasse", "erde", "gras"],
  wasser: ["wasser", "fluessigkeit"],
  haende: ["haende", "haenden", "hand", "finger", "haut"],
  bauteile: ["bremse", "bremsen", "reifen", "raeder", "raedern", "bauteile", "teile", "feder", "getriebe", "schienen", "aufhaengung", "sprungtuch"],
  wand_moebel: ["wand", "waende", "waenden", "moebel", "moebeln"],
  gegenstand: ["ball", "pfeil", "koerper", "gegenstand", "flummi", "kugel", "masse"],
};
const NEGATOREN = new Set(["nicht", "kein", "keine", "keinen", "keinem", "keiner", "nirgends", "weder"]);
/** hier endet die Reichweite einer Verneinung („nicht mehr in Bewegung und die Luft ist wärmer“ verneint die Luft nicht) */
const VERNEINUNG_ENDE = new Set(["und", "oder", "ist", "sind", "wird", "werden", "steckt", "stecken", "hat", "haben", "geht", "gehen", "bleibt", "sondern"]);
const faltenWort = (t: string): string => t.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

/**
 * Orte, die der Satz verneint („nicht mehr an deinen Händen, sondern in der Luft“ → Hände). Verneint heißt: bis zu fünf Wörter hinter
 * „nicht“, „kein“ … im selben Satzteil (Komma, „sondern“, „aber“, „und“ und Verben wie „ist“ beenden ihn). „nicht nur“ verneint nichts. Zählen darf nur, wo die Energie JETZT steckt.
 */
export function verneinteOrte(text: string): OrtArt[] {
  const aus = new Set<OrtArt>();
  for (const teil of text.split(/[.,;:!?]+|\b(?:sondern|aber|doch)\b/i)) {
    const woerter = faltenWort(teil).split(/[^a-z]+/).filter(Boolean);
    for (let i = 0; i < woerter.length; i++) {
      if (!NEGATOREN.has(woerter[i]) || woerter[i + 1] === "nur") continue;
      for (const wort of woerter.slice(i + 1, i + 6)) {
        if (VERNEINUNG_ENDE.has(wort)) break;
        for (const art of ORT_ARTEN) if (ORT_STICHWORTE[art].some((k) => wort === k || (k.length >= 5 && wort.startsWith(k)))) aus.add(art);
      }
    }
  }
  return [...aus];
}

// ---------------------------------------------------------------- Szenen für B

export interface Szene {
  kennung: string;
  /** Name mit Artikel für Rückmeldungen („der Flummi“) */
  wer: string;
  /** Bewegungsszene der Simulation (Abschnitt 1.5), sonst eine Kette (Gong, Lampe …) */
  scene?: SceneId;
  /** diese Energiearten muss das Kind nennen */
  pflicht: EnergyForm[];
  /** diese dürfen zusätzlich genannt werden (zählt nicht als Fehler) */
  erlaubt: EnergyForm[];
  /** Gedankenstütze, wenn das Kind „verschwunden“ meint (nennt die Lösung nicht) */
  fuehle: string;
  /** Rückmeldungen zu Energiearten, die am Ende nicht mehr da sind */
  nicht: Partial<Record<EnergyForm, string>>;
  /**
   * Nur bei Wärme-Szenen, in denen das Kind den Ort genau nennen muss („in der Umgebung“ allein reicht dann nicht): die Orte, die als richtig zählen.
   * Der erste ist der der Musterlösung und der richtige Baustein im Rückfall. Fehlt `orte` (Stufe 1), genügt irgendein Ort außerhalb des Körpers.
   */
  orte?: OrtArt[];
  /** Wo die Energie steckt, als Wortgruppe mit Präposition für die Musterlösung („in Bremsen und Reifen, in der Straße und in der Luft“) */
  wo?: string;
  /** Wortlaut der Orte als Satzbausteine („in Bremsen und Reifen“); fehlt ein Eintrag, steht der allgemeine Wortlaut (ORT_TEXT_ART) */
  ortText?: Partial<Record<OrtArt, string>>;
}

/** Wärme-Szene: Die Energie endet als thermische Energie; sonst bleibt sie in anderer Form (Höhe, Spannung, chemisch) im Körper */
export const istWaermeSzene = (s: Pick<Szene, "pflicht">): boolean => s.pflicht.includes("thermisch");

const SZ = (kennung: string, wer: string, scene: SceneId | undefined, fuehle: string, nicht: Szene["nicht"], erlaubt: EnergyForm[] = [], extra: Partial<Szene> = {}): Szene =>
  ({ kennung, wer, ...(scene ? { scene } : {}), pflicht: ["thermisch"], erlaubt, fuehle, nicht, ...extra });
/** Szene, in der die Energie NICHT in Wärme endet, sondern in einer Energieart im Körper steckt (Stufe 2 und 3, gemischt mit den Wärme-Szenen) */
const BLEIBT = (kennung: string, wer: string, pflicht: EnergyForm, fuehle: string, nicht: Szene["nicht"], erlaubt: EnergyForm[] = []): Szene =>
  ({ kennung, wer, pflicht: [pflicht], erlaubt, fuehle, nicht });

const STILL = "Am Ende steht alles still. Dann gibt es keine Bewegungsenergie mehr.";
const NICHT_HOCH = "Am Ende ist nichts mehr hoch oben. Dann gibt es keine Höhenenergie mehr.";
const NICHT_GESPANNT = "Am Ende ist nichts mehr gespannt oder zusammengedrückt. Dann gibt es keine Spannenergie mehr.";
const KEIN_STROM = "Am Ende fließt kein Strom mehr. Elektrische Energie steckt dort nicht.";

export const SZENEN: readonly Szene[] = [
  // Stufe 1: Bewegungsszenen mit Wärmebild
  SZ("skatepark", "die Skaterin", "skatepark", "Was wird bei jeder Fahrt durch die Halfpipe ein wenig wärmer?", { bewegung: STILL, hoehe: NICHT_HOCH, spann: NICHT_GESPANNT, elektrisch: KEIN_STROM }),
  SZ("pendel", "die Kugel", "pendel", "Was wird bei jedem Schwung an der Aufhängung ein wenig wärmer?", { bewegung: STILL, hoehe: NICHT_HOCH, spann: NICHT_GESPANNT, elektrisch: KEIN_STROM }),
  SZ("flummi", "der Flummi", "flummi", "Was wird bei jedem Aufprall ein wenig wärmer?", { bewegung: STILL, hoehe: NICHT_HOCH, spann: "Am Ende ist der Ball nicht mehr zusammengedrückt. Dann steckt keine Spannenergie mehr in ihm.", elektrisch: KEIN_STROM }),
  SZ("trampolin", "das Kind", "trampolin", "Was wird bei jedem Eindrücken des Sprungtuchs ein wenig wärmer?", { bewegung: STILL, hoehe: NICHT_HOCH, spann: NICHT_GESPANNT, elektrisch: KEIN_STROM }),
  // Stufe 2: Szenen mit einmaligem Ablauf, ohne Wärmebild. Endet die Energie als Wärme, muss das Kind den Ort genau nennen (orte);
  // daneben Szenen, in denen die Energie nicht in Wärme endet (BLEIBT)
  SZ("bogen", "der Pfeil", "bogen", "Was wird beim Aufprall des Pfeils ein wenig wärmer?", { bewegung: STILL, hoehe: NICHT_HOCH, spann: "Der Bogen ist längst entspannt. Seine Spannenergie ist im Pfeil angekommen.", elektrisch: KEIN_STROM }, [],
    { orte: ["boden", "gegenstand", "luft"], wo: "im Boden, im Pfeil und in der Luft", ortText: { boden: "im Boden und im Pfeil" } }),
  SZ("aufziehauto", "das Aufziehauto", "aufziehauto", "Was wird in Getriebe und Rädern beim Fahren ein wenig wärmer?", { bewegung: STILL, hoehe: NICHT_HOCH, spann: "Die Feder ist leer. Ihre Spannenergie hat sie längst abgegeben.", elektrisch: KEIN_STROM }, [],
    { orte: ["bauteile", "boden", "luft"], wo: "in Getriebe und Rädern, im Boden und in der Luft", ortText: { bauteile: "in Getriebe und Rädern" } }),
  SZ("fahrrad", "das Fahrrad", "fahrrad", "Was wird beim Bremsen ein wenig wärmer?", { bewegung: STILL, hoehe: "Das Fahrrad steht unten. Dort gibt es keine Höhenenergie mehr.", spann: NICHT_GESPANNT, elektrisch: KEIN_STROM }, ["schall"],
    { orte: ["bauteile", "boden", "luft"], wo: "in Bremsen und Reifen, in der Straße und in der Luft", ortText: { bauteile: "in Bremsen und Reifen" } }),
  SZ("federpendel", "die Masse an der Feder", "federpendel", "Was wird bei jedem Schwingen der Feder ein wenig wärmer?", { bewegung: STILL, hoehe: NICHT_HOCH, spann: NICHT_GESPANNT, elektrisch: KEIN_STROM }, [],
    { orte: ["bauteile", "gegenstand", "luft"], wo: "in der Feder, in der Masse und in der Luft", ortText: { bauteile: "in der Feder" } }),
  SZ("achterbahn", "der Wagen", "achterbahn", "Was wird an den Rädern und Schienen beim Fahren ein wenig wärmer?", { bewegung: STILL, hoehe: NICHT_HOCH, spann: NICHT_GESPANNT, elektrisch: KEIN_STROM }, [],
    { orte: ["bauteile", "luft", "boden"], wo: "in Rädern und Schienen und in der Luft", ortText: { bauteile: "in Rädern und Schienen" } }),
  SZ("haendereiben", "die Hand", undefined, "Was wird bei jedem Reiben ein wenig wärmer?", { bewegung: STILL, hoehe: NICHT_HOCH, spann: NICHT_GESPANNT, elektrisch: KEIN_STROM }, [],
    { orte: ["haende", "luft"], wo: "in deinen Händen", ortText: { haende: "in deinen Händen" } }),
  SZ("ruehren", "das Wasser", undefined, "Was wird im Topf beim Rühren ein wenig wärmer?", { bewegung: STILL, hoehe: NICHT_HOCH, spann: NICHT_GESPANNT, elektrisch: KEIN_STROM }, [],
    { orte: ["wasser", "bauteile", "luft"], wo: "im Wasser im Topf, im Löffel und im Topf", ortText: { wasser: "im Wasser im Topf" } }),
  BLEIBT("kiste", "die Kiste", "hoehe", "Was hat die Kiste jetzt oben im Regal, was sie unten auf dem Boden nicht hatte?",
    { thermisch: "Die Kiste ist nicht wärmer geworden. Sie steht nur höher.", bewegung: "Die Kiste steht still im Regal. Dann gibt es keine Bewegungsenergie mehr.", spann: NICHT_GESPANNT, chemisch: "Die chemische Energie steckte in deinem Körper. Was ist bei der Kiste selbst anders?", elektrisch: KEIN_STROM }),
  BLEIBT("bogenspannen", "der Bogen", "spann", "Was ist am Bogen anders, solange du ihn gespannt hältst?",
    { thermisch: "Der Bogen ist nicht wärmer geworden. Er ist nur gespannt.", bewegung: "Der Pfeil ruht noch auf der Sehne. Dann gibt es noch keine Bewegungsenergie.", hoehe: "Der Bogen hängt nicht hoch oben. Dort steckt keine Höhenenergie.", chemisch: "Die chemische Energie steckte in deinen Muskeln. Was ist am Bogen selbst anders?", elektrisch: KEIN_STROM }),
  // Stufe 3: Ketten (Diagramm), die Energie steckt am Ende in der Luft, in Wänden und Möbeln; daneben Szenen mit Energie, die gespeichert bleibt
  SZ("gong", "der Gong", undefined, "Was geschieht mit dem Schall, wenn er verklingt?", { schall: "Der Ton ist verklungen. Dann gibt es keine Schallenergie mehr.", bewegung: STILL, elektrisch: KEIN_STROM }, [],
    { orte: ["luft", "wand_moebel", "gegenstand"], wo: "in der Luft im Raum und im Gong", ortText: { luft: "in der Luft im Raum" } }),
  SZ("glocke", "die Glocke", undefined, "Was geschieht mit dem Schall, wenn er verklingt?", { schall: "Der Ton ist verklungen. Dann gibt es keine Schallenergie mehr.", bewegung: STILL, elektrisch: KEIN_STROM }, [],
    { orte: ["luft", "wand_moebel", "gegenstand"], wo: "in der Luft, in den Wänden und in der Glocke", ortText: { luft: "in der Luft und in den Wänden" } }),
  SZ("lautsprecher", "der Lautsprecher", undefined, "Was geschieht mit dem Ton, wenn er verklingt?", { schall: "Der Ton ist verklungen. Dann gibt es keine Schallenergie mehr.", elektrisch: KEIN_STROM, bewegung: STILL }, [],
    { orte: ["luft", "wand_moebel", "gegenstand"], wo: "in der Luft und in den Wänden", ortText: { luft: "in der Luft und in den Wänden" } }),
  SZ("gluehlampe", "die Lampe", undefined, "Was geschieht mit dem Licht, wenn es auf eine Wand trifft?", { strahlung: "Das Licht ist von den Wänden aufgenommen worden. Dann gibt es dieses Licht nicht mehr.", elektrisch: KEIN_STROM, bewegung: STILL }, [],
    { orte: ["wand_moebel", "luft", "gegenstand"], wo: "in Wänden und Möbeln und in der Luft", ortText: { wand_moebel: "in Wänden und Möbeln" } }),
  SZ("ventilator", "der Ventilator", undefined, "Was geschieht mit der bewegten Luft, wenn der Ventilator steht?", { bewegung: STILL, elektrisch: KEIN_STROM, schall: "Am Ende ist es still. Dann gibt es keine Schallenergie mehr." }, [],
    { orte: ["luft", "wand_moebel", "gegenstand"], wo: "in der Luft und in den Möbeln im Zimmer", ortText: { luft: "in der Luft im Zimmer" } }),
  BLEIBT("akku", "der Akku", "chemisch", "Was passiert im Akku, solange beim Laden Strom fließt?",
    { elektrisch: "Das Kabel ist abgezogen. Es fließt kein Strom mehr.", thermisch: "Der Akku ist kaum wärmer geworden. Die Energie ist in ihm gespeichert.", bewegung: STILL, strahlung: "Am Ende leuchtet nichts mehr. Dann gibt es keine Strahlungsenergie mehr." }),
  BLEIBT("solarakku", "der Akku", "chemisch", "Was passiert im Akku, solange die Solarzelle ihn lädt?",
    { strahlung: "Das Sonnenlicht ist weg. Dann gibt es dieses Licht nicht mehr.", elektrisch: "Am Ende fließt kein Strom mehr. Elektrische Energie steckt dort nicht.", thermisch: "Der Akku ist kaum wärmer geworden. Die Energie ist in ihm gespeichert.", bewegung: STILL }),
];

const SZENEN_NACH = new Map(SZENEN.map((s) => [s.kennung, s]));
export const szeneVonKennung = (kennung: string): Szene | null => SZENEN_NACH.get(kennung) ?? null;

// ---------------------------------------------------------------- Musterlösung (vom Server aus der Aufgabe gebaut)

export interface WandlerMuster {
  name: string; genus: Geraet["genus"]; eingang: EnergyForm; ziel: EnergyForm[]; umgebung: EnergyForm[]; mitUmgebung: boolean;
  /** bei mehreren Zielen das wichtigste: es genügt, dieses zu nennen */
  hauptziel?: EnergyForm;
  /** weitere zulässige Eingangsarten */
  eingangAuch?: EnergyForm[];
}
export type Muster = ({ art: "wandler" } & WandlerMuster) | ({ art: "erhaltung" } & Szene);

/** prüft eine Aufgabe aus einer Anfrage (nie dem Client trauen) */
export function aufgabeGueltig(x: unknown): SatzAufgabe | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  if (typeof o.kennung !== "string" || o.kennung.length > 60) return null;
  if (o.art === "wandler") {
    const g = geraetVonKennung(o.kennung);
    if (!g || g.speicher !== undefined || g.eingang === null || !g.ziel.length) return null;
    const mit = o.mitUmgebung === true;
    if (mit && !g.umgebung.length) return null;
    return { art: "wandler", kennung: g.id, ...(mit ? { mitUmgebung: true } : {}) };
  }
  if (o.art === "erhaltung") return szeneVonKennung(o.kennung) ? { art: "erhaltung", kennung: o.kennung } : null;
  return null;
}

/** Musterlösung zu einer gültigen Aufgabe */
export function musterVon(aufgabe: SatzAufgabe): Muster {
  if (aufgabe.art === "wandler") {
    const g = geraetVonKennung(aufgabe.kennung)!;
    return {
      art: "wandler", name: g.name, genus: g.genus, eingang: g.eingang!, ziel: [...g.ziel], umgebung: [...g.umgebung], mitUmgebung: !!aufgabe.mitUmgebung,
      ...(g.hauptziel ? { hauptziel: g.hauptziel } : {}), ...(g.eingangAuch ? { eingangAuch: [...g.eingangAuch] } : {}),
    };
  }
  return { art: "erhaltung", ...szeneVonKennung(aufgabe.kennung)! };
}

/** Schlüssel der Aufgabe (für Sperren und Protokoll) */
export const aufgabeSchluessel = (a: SatzAufgabe): string => `${a.art}:${a.kennung}${a.art === "wandler" && a.mitUmgebung ? "+u" : ""}`;

// ---------------------------------------------------------------- Texte

const en = (f: EnergyForm): string => ENERGIEN[f].name;
const und = (items: string[]): string => (items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} und ${items[items.length - 1]}`);
const DET = { m: "der", f: "die", n: "das" } as const;
const wer = (m: WandlerMuster): string => `${DET[m.genus]} ${m.name}`;
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const pronomenVon = (m: Pick<WandlerMuster, "genus">): string => (m.genus === "f" ? "Sie" : m.genus === "m" ? "Er" : "Es");
/** „im Flummi“, „in der Kiste“ (Name mit Artikel → Ort mit Präposition) */
const imWer = (wer: string): string => (/^(der|das) /.test(wer) ? `im ${wer.replace(/^(der|das) /, "")}` : `in ${wer.replace(/^die /, "der ")}`);

/** Musterlösung als Satz (für „Lösung zeigen“ und Lösungswege) */
export function musterSatz(m: Muster): string {
  if (m.art === "wandler") {
    const kopf = `${cap(wer(m))} nimmt ${en(m.eingang)} auf und wandelt sie in ${und(m.ziel.map(en))} um.`;
    return m.mitUmgebung ? `${kopf} Nebenbei geht ${und(m.umgebung.map(en))} an die Umgebung.` : kopf;
  }
  if (!istWaermeSzene(m)) return `Die Energie steckt jetzt als ${und(m.pflicht.map(en))} ${imWer(m.wer)}.`;
  return `Die Energie steckt jetzt als ${und(m.pflicht.map(en))} ${m.wo ?? "in der Umgebung"}.`;
}

// ---------------------------------------------------------------- deterministischer Vergleich

export interface Vergleich { v: "richtig" | "falsch"; text?: string; grund?: string }
const ok: Vergleich = { v: "richtig" };

/** Energiearten, die jedes Gerät nebenbei abgeben kann: werden bei „abgegeben“ nie beanstandet */
const NEBENBEI: readonly EnergyForm[] = ["thermisch", "schall"];

export function vergleicheWandler(m: WandlerMuster, k: WandlerMerkmale): Vergleich {
  const falsch = (text: string, grund: string): Vergleich => ({ v: "falsch", text, grund });
  const habe = (liste: EnergyForm[], f: EnergyForm) => liste.includes(f);
  // Name mit richtigem Artikel und Fall: „der Föhn“, „in den Föhn“, „beim Mixer“, „bei der Bohrmaschine“
  const wf = wortformen(m.name, m.genus);
  const w = wf.nom;
  const eingaenge = [m.eingang, ...(m.eingangAuch ?? [])];
  const nimmtEin = eingaenge.some((e) => habe(k.aufgenommen, e));
  // Richtung: nimmt das Kind die Ziele auf und gibt es die Eingangsart ab (oder meldet die KI „vertauscht“, ohne dass die richtige Aufnahme steht)?
  const getauscht = !nimmtEin && (k.vertauscht || (m.ziel.some((z) => habe(k.aufgenommen, z)) && eingaenge.some((e) => habe(k.abgegeben, e) || habe(k.umgebung, e))));
  if (getauscht) return falsch(`Prüfe die Richtung: Was kommt ${wf.hinein} hinein, und was kommt heraus?`, "richtung");
  if (!nimmtEin) return falsch(`Was nimmt ${w} auf?`, "aufnahme");
  // zusätzlich Aufgenommenes, das nicht hineingeht („nimmt Bewegung und chemische Energie auf“)
  const fremdAuf = k.aufgenommen.find((f) => !eingaenge.includes(f));
  if (fremdAuf) return falsch(`Nimmt ${w} wirklich ${en(fremdAuf)} auf? Prüfe noch einmal.`, "fremd-aufnahme");
  // Ziele: auf Stufe 1 und 2 zählt auch, was das Kind als „an die Umgebung“ nennt; auf Stufe 3 muss es unter „abgegeben“ stehen
  const gefunden = (z: EnergyForm) => habe(k.abgegeben, z) || (!m.mitUmgebung && habe(k.umgebung, z));
  const fehlendeZiele = m.ziel.filter((z) => !gefunden(z));
  if (fehlendeZiele.length === m.ziel.length) return falsch(`In welche Energie wandelt ${w} sie um?`, "ziel");
  // Unpassendes unter „abgegeben“ (Wärme und Schall werden nie beanstandet); steht vor „ziel-mehr“, damit ein Fehler nicht hinter einem fehlenden Ziel verschwindet
  const erlaubt = new Set<EnergyForm>([...m.ziel, ...m.umgebung, ...NEBENBEI]);
  const fremd = k.abgegeben.find((f) => !erlaubt.has(f));
  if (fremd) return falsch(`Gibt ${w} wirklich ${en(fremd)} ab? Prüfe noch einmal.`, "fremd");
  // Mehrere Ziele: das Hauptziel genügt, das Nebenziel ist freiwillig (ohne Hauptziel in der Tabelle müssen alle genannt sein)
  const pflichtZiele = m.hauptziel ? [m.hauptziel] : m.ziel;
  if (pflichtZiele.some((z) => !gefunden(z))) return falsch(`${cap(w)} hat noch ein Ziel. Was macht ${w} außerdem?`, "ziel-mehr");
  const hinweise: string[] = [];
  const nebenziele = m.ziel.filter((z) => !gefunden(z));
  if (nebenziele.length) hinweise.push(`${pronomenVon(m)} macht außerdem ${und(nebenziele.map(en))}.`);
  if (m.mitUmgebung) {
    // was nebenbei an die Umgebung geht: thermische Energie geht immer an die Umgebung und genügt; sonst die genannte Energie aus der Musterlösung
    const genannt = m.umgebung.filter((u) => habe(k.umgebung, u));
    const warm = habe(k.umgebung, "thermisch");
    if (!warm && !genannt.length) {
      // entweder als zweites Ziel genannt, oder gar nicht
      const alsZiel = m.umgebung.find((u) => habe(k.abgegeben, u) && !m.ziel.includes(u));
      return alsZiel
        ? falsch(`Ist ${en(alsZiel)} das Ziel ${wf.von}, oder geht sie nebenbei an die Umgebung?`, "umgebung-als-ziel")
        : falsch(`Was geht ${wf.bei} nebenbei an die Umgebung?`, "umgebung");
    }
    // nur Schall (oder anderes) ohne Wärme, obwohl Wärme immer an die Umgebung geht: freundlicher Hinweis statt hartem Falsch
    if (!warm && m.umgebung.includes("thermisch")) return falsch("Welche Energie geht immer an die Umgebung?", "umgebung-immer");
  }
  const wort = wortwahlHinweis(k.wortwahl);
  if (wort) hinweise.push(wort);
  return hinweise.length ? { v: "richtig", text: hinweise.join(" ") } : ok;
}

export function vergleicheErhaltung(s: Szene, k: ErhaltungMerkmale): Vergleich {
  const falsch = (text: string, grund: string): Vergleich => ({ v: "falsch", text, grund });
  const warm = istWaermeSzene(s);
  if (k.verschwunden) return falsch(`Kann Energie verschwinden? ${s.fuehle}`, "verschwunden");
  const fehlt = s.pflicht.filter((f) => !k.energiearten.includes(f));
  if (fehlt.length) {
    // eine Energieart, die am Ende nicht mehr da ist: gezielter Hinweis; sonst die allgemeine Frage
    const falscheArt = k.energiearten.find((f) => !s.pflicht.includes(f) && !s.erlaubt.includes(f) && s.nicht[f]);
    if (falscheArt) return falsch(s.nicht[falscheArt]!, "art-weg");
    if (!warm) {
      if (!k.energiearten.length) return falsch(`Wo steckt die Energie jetzt? In welcher Energieart ist sie gespeichert?`, "keine-art");
      return falsch(`Ist das wirklich die Energieart, in der die Energie jetzt steckt? ${s.fuehle}`, "art");
    }
    if (!k.energiearten.length) return falsch(`Die Bewegung ist vorbei. In welche Energieart ist die Energie übergegangen?`, "keine-art");
    return falsch(`Die Bewegung ist vorbei. Ist das wirklich die Energieart, in der die Energie jetzt steckt? ${s.fuehle}`, "art");
  }
  // Energie bleibt gespeichert (keine Wärme): kein Ort verlangt, aber nur Orte in der Umgebung (Luft, Boden, Wände) sind falsch
  if (!warm) {
    const orteNurUmgebung = (k.orte ?? []).length > 0 && (k.orte ?? []).every((o) => o !== "gegenstand" && o !== "bauteile" && o !== "haende");
    if (orteNurUmgebung) return falsch(`${cap(en(s.pflicht[0]!))} stimmt. Aber steckt sie wirklich dort? ${s.fuehle}`, "ort-gespeichert");
    return ok;
  }
  const orte = k.orte ?? [];
  if (s.orte) {
    // genau nennen: mindestens ein passender Ort; „in der Umgebung“ allein reicht nicht
    if (orte.some((o) => s.orte!.includes(o))) return ok;
    const ohneKoerper = orte.filter((o) => o !== "gegenstand");
    if (ohneKoerper.length) return falsch(`Wird dort wirklich etwas wärmer? ${s.fuehle}`, "ort-falsch");
    if (orte.length || !k.ortUmgebung) return falsch(`Wo steckt die Energie jetzt? Wird nur ${s.wer} wärmer, oder auch etwas in der Nähe?`, "ort");
    return falsch(`„In der Umgebung“ stimmt, ist aber noch zu ungenau. ${s.fuehle}`, "ort-ungenau");
  }
  if (!k.ortUmgebung) return falsch(`Wo steckt die Energie jetzt? Wird nur ${s.wer} wärmer, oder auch etwas in der Nähe?`, "ort");
  return ok;
}

export function vergleiche(aufgabe: SatzAufgabe, k: SatzMerkmale): Vergleich {
  const m = musterVon(aufgabe);
  if (m.art === "wandler" && k.art === "wandler") return vergleicheWandler(m, k);
  if (m.art === "erhaltung" && k.art === "erhaltung") {
    const r = vergleicheErhaltung(m, k);
    const wort = r.v === "richtig" ? wortwahlHinweis(k.wortwahl) : null;
    return wort ? { ...r, text: wort } : r;
  }
  return { v: "falsch", text: "Das passt nicht zur Aufgabe.", grund: "art" };
}

/** Urteil für das Kind aus Merkmalen (Server aus der KI-Antwort, Browser aus den Satzbausteinen) */
export function rulingAusMerkmalen(aufgabe: SatzAufgabe, k: SatzMerkmale, src: SatzRuling["src"]): SatzRuling {
  const r = vergleiche(aufgabe, k);
  return { v: r.v, src, ...(r.text ? { text: r.text } : {}), merkmale: k };
}

// ---------------------------------------------------------------- Satzbausteine (Rückfall ohne KI)

export type OrtWahl = "umgebung" | "koerper" | "weg" | OrtArt;
/** Wortlaut der Orte im Satz (zweite Lücke von B) */
export const ORT_TEXT: Record<"umgebung" | "koerper" | "weg", (wer: string) => string> = {
  umgebung: () => "in der Umgebung",
  koerper: (wer) => `nur ${imWer(wer)}`,
  weg: () => "nirgends mehr",
};
/** allgemeiner Wortlaut der genauen Orte (eine Szene kann ihn mit ortText genauer fassen) */
export const ORT_TEXT_ART: Record<OrtArt, string> = {
  luft: "in der Luft", boden: "im Boden", wasser: "im Wasser", haende: "in den Händen", bauteile: "in den Teilen, die sich bewegen", wand_moebel: "in Wänden und Möbeln", gegenstand: "im bewegten Gegenstand",
};
/** Wortlaut eines Ortes im Satz zu einer Szene */
export function ortSatz(s: Pick<Szene, "wer" | "ortText">, ort: OrtWahl): string {
  if (istOrtArt(ort)) return s.ortText?.[ort] ?? ORT_TEXT_ART[ort];
  return ORT_TEXT[ort](s.wer);
}

export type Bausteine =
  | { art: "wandler"; aufnahme: EnergyForm[]; abgabe: EnergyForm[]; umgebung?: EnergyForm[] }
  | { art: "erhaltung"; arten: EnergyForm[]; orte: OrtWahl[] };

/** gewählte Bausteine der Eingabe: bei A Aufnahme, dann die Abgaben, dann die Umgebung; bei B Energieart, dann Ort (null = noch leer) */
export type Wahl = (string | null)[];

/** Anzahl der Lücken im Satz (B: Energieart und Ort; bleibt die Energie gespeichert, nur die Energieart, der Ort steht fest im Satz) */
export function luckenAnzahl(aufgabe: SatzAufgabe): number {
  if (aufgabe.art === "erhaltung") return istWaermeSzene(szeneVonKennung(aufgabe.kennung)!) ? 2 : 1;
  const m = musterVon(aufgabe) as { art: "wandler" } & WandlerMuster;
  return 1 + m.ziel.length + (m.mitUmgebung ? m.umgebung.length : 0);
}

/** Merkmale aus den gewählten Bausteinen; null, solange eine Lücke leer ist */
export function merkmaleAusWahl(aufgabe: SatzAufgabe, wahl: Wahl): SatzMerkmale | null {
  if (wahl.length !== luckenAnzahl(aufgabe) || wahl.some((w) => w === null)) return null;
  if (aufgabe.art === "erhaltung") {
    const [art, ort] = wahl as string[];
    if (!istForm(art)) return null;
    // eine Lücke: die Energie steckt im Körper (kein Ort, nichts verschwunden)
    if (wahl.length === 1) return { art: "erhaltung", energiearten: [art], ortUmgebung: false, orte: [], verschwunden: false };
    return { art: "erhaltung", energiearten: [art], ortUmgebung: ort === "umgebung" || istOrtArt(ort), orte: istOrtArt(ort) ? [ort] : [], verschwunden: ort === "weg" };
  }
  const m = musterVon(aufgabe) as { art: "wandler" } & WandlerMuster;
  const formen = (wahl as string[]).filter(istForm);
  if (formen.length !== wahl.length) return null;
  const abgegeben = unique(formen.slice(1, 1 + m.ziel.length));
  const umgebung = m.mitUmgebung ? unique(formen.slice(1 + m.ziel.length)) : [];
  return { art: "wandler", aufgenommen: [formen[0]], abgegeben, umgebung, vertauscht: false };
}
const unique = <T,>(xs: T[]): T[] => [...new Set(xs)];

/** Satz aus den gewählten Bausteinen (für Anzeige, Protokoll und die Lehrkraft) */
export function satzAusWahl(aufgabe: SatzAufgabe, wahl: Wahl): string {
  const f = (w: string | null) => (w && istForm(w) ? en(w) : "…");
  if (aufgabe.art === "erhaltung") {
    const s = szeneVonKennung(aufgabe.kennung)!;
    if (!istWaermeSzene(s)) return `Die Energie steckt jetzt als ${f(wahl[0])} ${imWer(s.wer)}.`;
    const ort = wahl[1] && (wahl[1] in ORT_TEXT || istOrtArt(wahl[1])) ? ortSatz(s, wahl[1] as OrtWahl) : "…";
    return `Die Energie steckt jetzt als ${f(wahl[0])} ${ort}.`;
  }
  const m = musterVon(aufgabe) as { art: "wandler" } & WandlerMuster;
  const abgabe = und(wahl.slice(1, 1 + m.ziel.length).map(f));
  const kopf = `${cap(wer(m))} nimmt ${f(wahl[0])} auf und wandelt sie in ${abgabe} um.`;
  return m.mitUmgebung ? `${kopf} Nebenbei geht ${und(wahl.slice(1 + m.ziel.length).map(f))} an die Umgebung.` : kopf;
}

/** Musterwahl: genau die Bausteine, die die Musterlösung ergeben */
export function musterWahl(aufgabe: SatzAufgabe): Wahl {
  const m = musterVon(aufgabe);
  if (m.art === "erhaltung") return !istWaermeSzene(m) ? [m.pflicht[0]] : [m.pflicht[0], m.orte ? m.orte[0] : "umgebung"];
  return [m.eingang, ...m.ziel, ...(m.mitUmgebung ? m.umgebung : [])];
}
