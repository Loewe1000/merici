// „Intervall-Sprungturm“ (Jg 6 Intervalle, Stufe 3 als Zusatz für Jg 7): Regeln ohne React, mit Tests in intervall-sprungturm.test.ts.
// Zwei Noten stehen im System. Das Kind nennt das Intervall (Prime bis Oktave, in Stufe 3 danach rein, groß oder klein); jede
// richtige Antwort lässt die Akrobatin ein Stockwerk höher springen. Ab Stufe 2 gibt es zu jedem Stockwerk zwei Aufgaben:
// die Tür (ein Stockwerk, Fehler kostet ein Netz) und das schwerere Dach (zwei Stockwerke, Fehler wirft zwei zurück).
// Geschafft: oberstes Stockwerk erreichen, bevor das letzte Netz gerissen ist. Tempo zählt nie fürs Bestehen.
// Alles hier ist rein und hängt nur vom Startwert (seed) und den Antworten ab; die Oberfläche steht in ui/IntervallSprungturm.tsx.
import type { SpielAnmeldung } from "@schule/kern/src/spiele";
import { INTERVALLE, intervallVon, ZAHL_NAMEN } from "@schule/noten/src/intervall";
import { diatonisch, grundname, STAEMME, tonAn, type Stamm, type Ton, type Vorzeichen } from "@schule/noten/src/tonhoehe";
import { vzSpalten } from "@schule/noten/src/vorzeichnung";
import { kopfVersatz } from "./notation";

export const SPIEL_ID = "intervall-sprungturm";
export const BLOCK_ID = "spiel-intervall-sprungturm";

export type Stufe = 1 | 2 | 3;
export type Art = "tuer" | "dach";
export type Groesse = "gross" | "klein";
export const STUFEN: readonly Stufe[] = [1, 2, 3];

export const ANMELDUNG: SpielAnmeldung = {
  block: BLOCK_ID,
  solo: {
    id: SPIEL_ID,
    titel: "Intervall-Sprungturm",
    kurz: "Zwei Noten stehen im System. Nenne das Intervall richtig und die Akrobatin springt ein Stockwerk höher.",
    stufen: {
      1: "Prime bis Quinte, nur weiße Töne, Hilfspunkte zeigen dir das Zählen.",
      2: "Alle Intervalle bis zur Oktave. Wähle die Tür oder das riskante Dach.",
      3: "Zusatz für Jg 7: Erst der Name, dann rein, groß oder klein, auch mit Vorzeichen.",
    },
    ziel: "Erreiche das oberste Stockwerk, bevor alle Netze gerissen sind.",
    anleitung: "Zähle die Töne vom unteren zum oberen und nimm den ersten mit. Tippe den Namen des Intervalls. Ab Stufe 2 gibt es das Dach: Du springst zwei Stockwerke, bei einem Fehler fällst du zwei zurück und das Dach ist kurz gesperrt.",
  },
};

// ---------------------------------------------------------------- Regeln je Stufe

export interface Regel {
  stockwerke: number;
  netze: number;
  /** Tür oder Dach zur Wahl */
  dach: boolean;
  /** nach dem Namen auch rein, groß oder klein (nur Zusatz Jg 7) */
  groesse: boolean;
  /** Abendsonne (Rundenuhr ohne Strafe) */
  sonne: boolean;
  /** Zählpunkte im Notenbild */
  punkte: boolean;
}

export const REGELN: Record<Stufe, Regel> = {
  1: { stockwerke: 30, netze: 7, dach: false, groesse: false, sonne: false, punkte: true },
  2: { stockwerke: 32, netze: 7, dach: true, groesse: false, sonne: false, punkte: false },
  3: { stockwerke: 20, netze: 4, dach: true, groesse: true, sonne: true, punkte: false },
};

/** alle sechs Stockwerke steckt ein Fähnchen (Sicherung beim Dach) */
export const ETAPPE = 6;
/** das Dach kann höchstens so oft genommen werden */
export const MAX_DACH = 5;
/** nach einem Sturz vom Dach so viele Aufgaben ohne Dach */
export const DACH_SPERRE = 3;
/** so viele richtige Antworten in Folge geben ein Netz zurück */
export const SERIE_NETZ = 4;
/** Abendsonne in Stufe 3: Sekunden aktive Spielzeit für das Abzeichen „vor Sonnenuntergang“ */
export const SONNE_SEKUNDEN = 240;
/** jede fünfte Aufgabe in Stufe 1 hat keine Zählpunkte */
export const OHNE_PUNKTE_ALLE = 5;

// ---------------------------------------------------------------- Texte der Oberfläche (hier, damit sie getestet werden)

export const TEXTE = {
  start: "Welches Intervall ist das? Zähle vom ersten bis zum zweiten Ton und nimm den ersten mit.",
  start3: "Erst der Name, dann rein, groß oder klein.",
  tuer: "Tür",
  tuerInfo: "1 Stockwerk. Fehler: ein Netz reißt.",
  dach: "Dach",
  dachInfo: "2 Stockwerke. Fehler: du fällst 2 zurück.",
  dachGesperrt: "Das Dach ist noch gesperrt.",
  dachAus: "Das Dach hast du fünfmal genommen.",
  netzZurueck: "Vier richtig in Folge: Ein Netz ist wieder da.",
  fahne: "Etappe geschafft: Das Fähnchen steckt.",
  gross: "große",
  klein: "kleine",
  ohnePunkte: "Diesmal ohne Zählpunkte.",
  tabelleTitel: "Halbtonzahlen",
  hilfeKlaviatur: "Klaviatur zeigen",
  hilfeKlaviaturInfo: "Die Klaviatur zeigt die Halbtöne, bricht aber deine Serie.",
  geschafft: "Du bist oben angekommen.",
  verloren: "Das letzte Netz ist gerissen.",
  netzLabel: "Netze",
  sonneLabel: "Abendsonne",
  anhalten: "Spiel anhalten",
  angehalten: "Angehalten",
  weiter: "Weiter",
  tonAn: "Ton: aus",
  tonAus: "Ton: an",
  neuGelernt: "Das hast du dir gemerkt",
  neuFrei: "Neu freigeschaltet",
} as const;

/** Halbtonzahlen der Tabelle in Stufe 3 (nach dem zweiten Fehler in Folge) */
export const HALBTON_TABELLE: readonly { name: string; halbtoene: number }[] = INTERVALLE.filter((i) => i.art !== "tritonus").map((i) => ({
  name: i.zahl === 1 ? "Prime" : i.zahl === 8 ? "Oktave" : i.art === "rein" ? i.name.replace("reine ", "") : i.name,
  halbtoene: i.halbtoene,
}));

// ---------------------------------------------------------------- Zufall

function mulberry32(a: number): () => number {
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Zufallsfolge aus Startwert und Zählern (gleicher Startwert, gleiche Folge) */
export function zufallVon(seed: number, ...teile: number[]): () => number {
  let h = seed >>> 0;
  for (const t of teile) {
    h = Math.imul(h ^ ((t + 0x9e3779b9) >>> 0), 0x85ebca6b) >>> 0;
    h ^= h >>> 13;
  }
  return mulberry32(h);
}

const wahl = <T,>(rnd: () => number, liste: readonly T[]): T => liste[Math.floor(rnd() * liste.length)];

// ---------------------------------------------------------------- Aufgaben

export interface Aufgabe {
  stufe: Stufe;
  art: Art;
  /** laufende Nummer des Schritts (1 = erste Aufgabe) */
  nr: number;
  /** gezeigte Reihenfolge: nacheinander erst, dann zweit; übereinander: erst ist der untere Ton */
  erst: Ton;
  zweit: Ton;
  posErst: number;
  posZweit: number;
  uebereinander: boolean;
  /** absteigend nacheinander */
  ab: boolean;
  /** richtige Zahl (Prime = 1 bis Oktave = 8) */
  zahl: number;
  halbtoene: number;
  /** rein bei Prime, Quarte, Quinte, Oktave; sonst groß oder klein */
  groesse: Groesse | null;
  /** in Stufe 3 danach noch rein, groß oder klein abfragen (nur bei Sekunde, Terz, Sexte, Septime) */
  mitGroesse: boolean;
  schwierigkeit: number;
  /** 1 bis 3 Federn auf dem Dach */
  federn: number;
  /** Zählpunkte im Notenbild (nur Stufe 1, nicht jede fünfte Aufgabe) */
  punkte: boolean;
}

export const GROESSE_ZAHLEN: readonly number[] = [2, 3, 6, 7];
export const brauchtGroesse = (zahl: number): boolean => GROESSE_ZAHLEN.includes(zahl);
export const zahlName = (zahl: number): string => ZAHL_NAMEN[zahl - 1];
/** Antworttasten: Prime bis Quinte (Stufe 1) oder bis Oktave */
export const optionenFuer = (stufe: Stufe): number[] => (stufe === 1 ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6, 7, 8]);

/** Stufe 1 und 2: nur weiße Töne ohne f und h (Positionen im Violinschlüssel: c′ d′ e′ g′ a′ c″ d″ e″ g″) */
export const POOL_WEISS: readonly number[] = [-2, -1, 0, 2, 3, 5, 6, 7, 9];
/** Stufe 3: Positionen c′ bis g″ */
export const POS_MIN = -2;
export const POS_MAX = 9;

/** erlaubte Vorzeichen je Stammton in Stufe 3: fis, cis, gis, dis, b, es, as, des, ges und die weißen Töne */
export const VZ_ERLAUBT: Record<Stamm, readonly Vorzeichen[]> = {
  c: [0, 1], d: [0, 1, -1], e: [0, -1], f: [0, 1], g: [0, 1, -1], a: [0, -1], h: [0, -1],
};

const ZAHL_PUNKTE = [0, 0, 1, 1, 2, 2, 3, 3, 2] as const;
/** Tür und Dach halten diese Grenzen ein: Das Dach ist immer schwerer als die Tür desselben Schritts */
export const TUER_MAX: Record<Stufe, number> = { 1: 99, 2: 3, 3: 4 };
export const DACH_MIN: Record<Stufe, number> = { 1: 99, 2: 4, 3: 5 };

function schwierigkeitVon(a: Pick<Aufgabe, "zahl" | "ab" | "uebereinander" | "mitGroesse" | "erst" | "zweit">): number {
  const vz = a.erst.vz !== 0 || a.zweit.vz !== 0;
  return ZAHL_PUNKTE[a.zahl] + (a.ab ? 1 : 0) + (a.uebereinander ? 1 : 0) + (vz ? 1 : 0) + (a.mitGroesse ? 1 : 0);
}

const federnVon = (schwierigkeit: number): number => Math.min(3, Math.max(1, schwierigkeit - 3));

/** Zählpunkte: Positionen vom tieferen bis zum höheren Ton (gezählt wird jede Linie und jeder Zwischenraum) */
export function zaehlPositionen(a: Pick<Aufgabe, "posErst" | "posZweit">): number[] {
  const lo = Math.min(a.posErst, a.posZweit);
  const hi = Math.max(a.posErst, a.posZweit);
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
}

/** Hilfe in der Aufgabe: Stufe 1 hat Punkte (jede fünfte Aufgabe nicht), nie Zahlen (die stehen erst in der Fehlerkarte) */
export function zaehlHilfe(stufe: Stufe, nr: number): { punkte: boolean; zahlen: false } {
  return { punkte: REGELN[stufe].punkte && nr % OHNE_PUNKTE_ALLE !== 0, zahlen: false };
}

interface Bauplan {
  stufe: Stufe;
  art: Art;
  nr: number;
  /** tieferer Ton (Position) und Abstand in Stufen (Zahl minus 1) */
  tief: number;
  schritte: number;
  vzTief: Vorzeichen;
  vzHoch: Vorzeichen;
  ab: boolean;
  uebereinander: boolean;
}

/** Aufgabe aus einem Bauplan; null, wenn die Töne kein Intervall der Stufe ergeben (Tritonus, übermäßig, vermindert) */
function baue(p: Bauplan): Aufgabe | null {
  const tief = tonAn(p.tief, "violin", p.vzTief);
  const hoch = tonAn(p.tief + p.schritte, "violin", p.vzHoch);
  const eintrag = intervallVon(tief, hoch);
  if (!eintrag || eintrag.art === "tritonus" || eintrag.zahl !== p.schritte + 1) return null;
  const zahl = eintrag.zahl;
  const mitGroesse = REGELN[p.stufe].groesse && brauchtGroesse(zahl);
  const nacheinander = !p.uebereinander;
  const ab = nacheinander && p.ab && zahl > 1;
  const erst = ab ? hoch : tief;
  const zweit = ab ? tief : hoch;
  const teil = { zahl, ab, uebereinander: p.uebereinander, mitGroesse, erst, zweit };
  const schwierigkeit = schwierigkeitVon(teil);
  return {
    stufe: p.stufe,
    art: p.art,
    nr: p.nr,
    erst,
    zweit,
    posErst: ab ? p.tief + p.schritte : p.tief,
    posZweit: ab ? p.tief : p.tief + p.schritte,
    uebereinander: p.uebereinander,
    ab,
    zahl,
    halbtoene: eintrag.halbtoene,
    groesse: eintrag.art === "gross" ? "gross" : eintrag.art === "klein" ? "klein" : null,
    mitGroesse,
    schwierigkeit,
    federn: p.art === "dach" ? federnVon(schwierigkeit) : 0,
    punkte: zaehlHilfe(p.stufe, p.nr).punkte,
  };
}

/** Prime und Oktave nur nacheinander; Sekunde mit Versatz nur, wenn der rechts versetzte (obere) Kopf kein Vorzeichen hat */
function uebereinanderErlaubt(stufe: Stufe, zahl: number, vzHoch: Vorzeichen): boolean {
  if (stufe === 1 || zahl === 1 || zahl === 8) return false;
  return !(zahl === 2 && vzHoch !== 0);
}

/** Sicher gültige Aufgaben, falls die Zufallssuche nichts findet (kommt praktisch nie vor) */
function ausweich(stufe: Stufe, art: Art, nr: number): Aufgabe {
  const plan: Bauplan = art === "tuer"
    ? { stufe, art, nr, tief: -2, schritte: 2, vzTief: 0, vzHoch: 0, ab: false, uebereinander: false }
    : { stufe, art, nr, tief: 0, schritte: 6, vzTief: 0, vzHoch: 0, ab: true, uebereinander: false };
  return baue(plan) as Aufgabe;
}

const ZAHL_GEWICHT_1 = [1, 1, 1, 1, 1];
const ZAHL_GEWICHT_2 = [1, 1, 1, 1, 1, 1, 1, 1];
/** Stufe 3 übt die Größe: Sekunde, Terz, Sexte und Septime kommen viermal so oft vor */
const ZAHL_GEWICHT_3 = [1, 4, 4, 1, 1, 4, 4, 1];

function zahlZiehen(rnd: () => number, gewichte: readonly number[]): number {
  const summe = gewichte.reduce((s, g) => s + g, 0);
  let r = rnd() * summe;
  for (let i = 0; i < gewichte.length; i++) {
    r -= gewichte[i];
    if (r < 0) return i + 1;
  }
  return gewichte.length;
}

/** Eine Aufgabe der Stufe: `art` bestimmt Schwierigkeit (Tür höchstens TUER_MAX, Dach mindestens DACH_MIN). `vorher`: nicht dasselbe Paar zweimal. */
export function neueAufgabe(rnd: () => number, stufe: Stufe, art: Art, nr: number, vorher?: Pick<Aufgabe, "posErst" | "posZweit" | "erst" | "zweit"> | null): Aufgabe {
  const gewichte = stufe === 1 ? ZAHL_GEWICHT_1 : stufe === 2 ? ZAHL_GEWICHT_2 : ZAHL_GEWICHT_3;
  for (let versuch = 0; versuch < 120; versuch++) {
    let zahl = zahlZiehen(rnd, gewichte);
    // das Dach holt seine Schwierigkeit aus Sexte und Septime
    if (art === "dach" && rnd() < 0.6) zahl = rnd() < 0.5 ? 6 : 7;
    const schritte = zahl - 1;
    let tief: number;
    let vzTief: Vorzeichen = 0;
    let vzHoch: Vorzeichen = 0;
    if (stufe === 3) {
      tief = POS_MIN + Math.floor(rnd() * (POS_MAX - schritte - POS_MIN + 1));
      const stammTief = tonAn(tief, "violin").stamm;
      const stammHoch = tonAn(tief + schritte, "violin").stamm;
      const ziehe = (stamm: Stamm): Vorzeichen => {
        const moegliche = VZ_ERLAUBT[stamm].filter((v) => v !== 0);
        return moegliche.length > 0 && rnd() < 0.45 ? wahl(rnd, moegliche) : 0;
      };
      vzTief = ziehe(stammTief);
      vzHoch = zahl === 1 ? vzTief : ziehe(stammHoch);
    } else {
      const kandidaten = POOL_WEISS.filter((p) => POOL_WEISS.includes(p + schritte));
      if (kandidaten.length === 0) continue;
      tief = wahl(rnd, kandidaten);
    }
    const uebereinander = uebereinanderErlaubt(stufe, zahl, vzHoch) && rnd() < 0.5;
    const ab = stufe >= 2 && rnd() < 0.5;
    const a = baue({ stufe, art, nr, tief, schritte, vzTief, vzHoch, ab, uebereinander });
    if (!a) continue;
    if (art === "tuer" && a.schwierigkeit > TUER_MAX[stufe]) continue;
    if (art === "dach" && (a.schwierigkeit < DACH_MIN[stufe] || (stufe === 3 && !a.mitGroesse))) continue;
    if (vorher && vorher.posErst === a.posErst && vorher.posZweit === a.posZweit && diatonisch(vorher.erst) === diatonisch(a.erst) && vorher.erst.vz === a.erst.vz && vorher.zweit.vz === a.zweit.vz) continue;
    return a;
  }
  return ausweich(stufe, art, nr);
}

// ---------------------------------------------------------------- Bewertung und Texte

export interface Bewertung {
  zahlRichtig: boolean;
  groesseRichtig: boolean;
  richtig: boolean;
}

/** Name (Zahl) und in Stufe 3 die Größe prüfen; bei falschem Namen zählt die Größe nicht mehr */
export function bewerte(a: Aufgabe, zahl: number, groesse: Groesse | null): Bewertung {
  const zahlRichtig = zahl === a.zahl;
  const groesseRichtig = !a.mitGroesse || (zahlRichtig && groesse === a.groesse);
  return { zahlRichtig, groesseRichtig, richtig: zahlRichtig && groesseRichtig };
}

const ZAHLWORT = ["null", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht"] as const;
const tonWort = (n: number) => (n === 1 ? "ein Ton" : `${ZAHLWORT[n]} Töne`);
const zaehlWort = (n: number) => (n === 1 ? "derselbe Ton" : `${ZAHLWORT[n]} Töne`);

/** Die Buchstaben vom ersten bis zum zweiten Ton, wie gezeigt: „c, d, es“ (nur die Enden tragen ihr Vorzeichen) */
export function toeneZaehlen(a: Pick<Aufgabe, "erst" | "zweit">): string {
  const d1 = diatonisch(a.erst);
  const d2 = diatonisch(a.zweit);
  const schritt = d2 >= d1 ? 1 : -1;
  const namen: string[] = [];
  for (let d = d1; d !== d2 + schritt; d += schritt) {
    if (d === d1) namen.push(grundname(a.erst.stamm, a.erst.vz));
    else if (d === d2) namen.push(grundname(a.zweit.stamm, a.zweit.vz));
    else namen.push(STAEMME[((d % 7) + 7) % 7]);
  }
  return namen.join(", ");
}

/** Name der Töne ohne Oktavzeichen, z. B. „c und es“ */
export const tonName = (t: Ton): string => grundname(t.stamm, t.vz);
const GROESSE_WORT: Record<Groesse | "rein", string> = { gross: "große", klein: "kleine", rein: "reine" };

/** Voller Name der Lösung: „Terz“ (Stufe 1, 2) oder „kleine Terz“ / „reine Quarte“ (Stufe 3) */
export function loesungsName(a: Aufgabe): string {
  if (!REGELN[a.stufe].groesse) return zahlName(a.zahl);
  const wort = a.groesse ? GROESSE_WORT[a.groesse] : GROESSE_WORT.rein;
  return `${wort} ${zahlName(a.zahl)}`;
}

/** Hinweis zur Bildform oder zum Zählen nach falschem Namen */
function hinweisZaehlen(a: Aufgabe, gewaehlt: number): string {
  if (a.zahl === 1) return "Stehen beide Noten auf derselben Stelle im System, ist es eine Prime.";
  if (gewaehlt === a.zahl - 1) return "Beim Zählen gehört der erste Ton mit dazu.";
  if (gewaehlt === a.zahl + 1) return "Gezählt wird nur bis zum zweiten Ton, nicht weiter.";
  return Math.abs(a.posErst - a.posZweit) % 2 === 0
    ? "Beide Noten stehen auf Linien oder beide in Zwischenräumen. So ist es bei Prime, Terz, Quinte und Septime."
    : "Eine Note steht auf einer Linie, die andere im Zwischenraum. So ist es bei Sekunde, Quarte, Sexte und Oktave.";
}

/** Satz zur Größe: „Eine Terz mit 3 Halbtönen ist klein. Groß wäre sie mit 4.“ */
export function groesseSatz(a: Aufgabe): string {
  const ist = a.groesse === "gross" ? "groß" : "klein";
  const anders = a.groesse === "gross" ? "Klein" : "Groß";
  const andereH = a.groesse === "gross" ? a.halbtoene - 1 : a.halbtoene + 1;
  return `Eine ${zahlName(a.zahl)} mit ${a.halbtoene} Halbtönen ist ${ist}. ${anders} wäre sie mit ${andereH}.`;
}

export interface Fehlerkarte {
  /** das tatsächlich gezeigte Paar (die Fehlerkarte bezieht sich darauf, nicht auf die nächste Aufgabe) */
  aufgabe: Aufgabe;
  gewaehlt: number;
  gewaehltGroesse: Groesse | null;
  zahlRichtig: boolean;
  /** Lösungssatz, ggf. Zusatz, dann was es gekostet hat */
  zeilen: string[];
  folge: string;
  art: Art;
}

function fehlerZeilen(a: Aufgabe, gewaehlt: number, zahlRichtig: boolean): string[] {
  const loesung = `Das war eine ${loesungsName(a)}: ${a.zahl === 1 ? `${tonName(a.erst)} und ${tonName(a.zweit)} sind derselbe Ton` : `${toeneZaehlen(a)} sind ${tonWort(a.zahl)}`}.`;
  if (zahlRichtig) {
    // Name stimmt, die Größe nicht
    return [loesung, groesseSatz(a)];
  }
  const gewaehltSatz = `Du hast ${zahlName(gewaehlt)} gewählt, das ${gewaehlt === 1 ? "wäre" : "wären"} ${zaehlWort(gewaehlt)}.`;
  return [loesung, gewaehltSatz, hinweisZaehlen(a, gewaehlt)];
}

// ---------------------------------------------------------------- Spielstand

export interface Meldung {
  art: "fehler" | "gut" | "info";
  text: string;
  /** Nummer der Antwort, die die Meldung ausgelöst hat (die Oberfläche zeigt die der letzten zwei Antworten) */
  nr: number;
}

export interface Zustand {
  stufe: Stufe;
  seed: number;
  stock: number;
  ziel: number;
  netze: number;
  netzeMax: number;
  serie: number;
  /** Stockwerk des letzten Fähnchens (0 = Start) */
  faehnchen: number;
  /** Nummer der aktuellen Aufgabe (1 = erste) */
  nr: number;
  dachGenommen: number;
  dachRichtig: number;
  dachFalsch: number;
  /** so viele Aufgaben bleibt das Dach noch gesperrt */
  dachSperre: number;
  fehler: number;
  /** Fehler in Folge (nach dem zweiten kommt in Stufe 3 die Tabelle) */
  fehlerFolge: number;
  /** Klaviatur-Hilfe bei der aktuellen Aufgabe benutzt */
  klaviatur: boolean;
  tuer: Aufgabe;
  dach: Aufgabe | null;
  karte: Fehlerkarte | null;
  /** die letzten zwei Meldungen, die neueste zuletzt */
  meldungen: Meldung[];
  ausgang: null | "geschafft" | "verloren";
  /** häufigste Fehler: Schlüssel → Anzahl und Satz mit dem zuletzt gezeigten Paar */
  fehlerbuch: Record<string, { anzahl: number; satz: string; zuletzt: number }>;
  /** Anzahl beantworteter Aufgaben */
  antworten: number;
}

const meldungenMit = (alt: Meldung[], neu: Meldung[]): Meldung[] => [...alt, ...neu].slice(-2);

function schritt(z: Pick<Zustand, "stufe" | "seed" | "stock" | "ziel" | "dachSperre" | "dachGenommen" | "faehnchen">, nr: number, vorher: Aufgabe | null): { tuer: Aufgabe; dach: Aufgabe | null } {
  const tuer = neueAufgabe(zufallVon(z.seed, nr, 1), z.stufe, "tuer", nr, vorher);
  const dachMoeglich = REGELN[z.stufe].dach && z.dachSperre === 0 && z.dachGenommen < MAX_DACH && z.stock <= z.ziel - 2
    // direkt auf dem Fähnchen (und am Start) wäre ein Sturz folgenlos: dort gibt es kein Dach
    && z.stock - z.faehnchen >= 1;
  const dach = dachMoeglich ? neueAufgabe(zufallVon(z.seed, nr, 2), z.stufe, "dach", nr, vorher) : null;
  return { tuer, dach };
}

export function neuesSpiel(stufe: Stufe, seed: number): Zustand {
  const regel = REGELN[stufe];
  const basis = { stufe, seed, stock: 0, ziel: regel.stockwerke, dachSperre: 0, dachGenommen: 0, faehnchen: 0 };
  const { tuer, dach } = schritt(basis, 1, null);
  return {
    ...basis,
    netze: regel.netze,
    netzeMax: regel.netze,
    serie: 0,
    nr: 1,
    dachRichtig: 0,
    dachFalsch: 0,
    fehler: 0,
    fehlerFolge: 0,
    klaviatur: false,
    tuer,
    dach,
    karte: null,
    meldungen: [],
    ausgang: null,
    fehlerbuch: {},
    antworten: 0,
  };
}

/** Das Dach ist jetzt wählbar? (sonst: warum nicht, für den Hinweis) */
export function dachStatus(z: Zustand): "frei" | "gesperrt" | "aus" | "nicht-da" {
  if (!REGELN[z.stufe].dach) return "nicht-da";
  if (z.dach) return "frei";
  if (z.dachGenommen >= MAX_DACH) return "aus";
  return "gesperrt";
}

/** Klaviatur als Halbtonhilfe (Stufe 3): bricht die Serie, kostet sonst nichts */
export function nimmKlaviatur(z: Zustand): Zustand {
  if (z.ausgang || z.stufe !== 3 || z.klaviatur) return z;
  return { ...z, klaviatur: true, serie: 0 };
}

function buchen(buch: Zustand["fehlerbuch"], schluessel: string, satz: string, nr: number): Zustand["fehlerbuch"] {
  const alt = buch[schluessel];
  return { ...buch, [schluessel]: { anzahl: (alt?.anzahl ?? 0) + 1, satz, zuletzt: nr } };
}

/**
 * Antwort geben: `art` = gewählte Aufgabe (Tür oder Dach), `zahl` = genannter Name, `groesse` nur in Stufe 3 bei Sekunde, Terz, Sexte, Septime.
 * Liefert den neuen Stand samt nächster Aufgabe (oder dem Ausgang).
 */
export function antworte(z: Zustand, art: Art, zahl: number, groesse: Groesse | null = null): Zustand {
  if (z.ausgang) return z;
  const a = art === "dach" ? z.dach : z.tuer;
  if (!a) return z;
  const bew = bewerte(a, zahl, groesse);
  const antworten = z.antworten + 1;
  const nr = z.nr + 1;
  if (bew.richtig) {
    const gewinn = art === "dach" ? 2 : 1;
    const stock = Math.min(z.ziel, z.stock + gewinn);
    // ein richtiges Dach zählt für die Serie doppelt: das ist der Lohn fürs Wagen
    const serie = z.serie + (art === "dach" ? 2 : 1);
    const netzZurueck = Math.floor(serie / SERIE_NETZ) > Math.floor(z.serie / SERIE_NETZ) && z.netze < z.netzeMax;
    const netze = z.netze + (netzZurueck ? 1 : 0);
    const faehnchenNeu = Math.floor(stock / ETAPPE) * ETAPPE;
    const faehnchen = Math.max(z.faehnchen, faehnchenNeu);
    const neueMeldungen: Meldung[] = [];
    if (netzZurueck) neueMeldungen.push({ art: "gut", text: TEXTE.netzZurueck, nr: antworten });
    if (faehnchen > z.faehnchen && stock < z.ziel) neueMeldungen.push({ art: "gut", text: TEXTE.fahne, nr: antworten });
    const teil = {
      ...z,
      stock,
      serie,
      netze,
      faehnchen,
      antworten,
      nr,
      fehlerFolge: 0,
      klaviatur: false,
      dachGenommen: z.dachGenommen + (art === "dach" ? 1 : 0),
      dachRichtig: z.dachRichtig + (art === "dach" ? 1 : 0),
      dachSperre: Math.max(0, z.dachSperre - 1),
      // die Fehlerkarte bleibt, bis die nächste Aufgabe beantwortet ist
      karte: null,
      meldungen: meldungenMit(z.meldungen, neueMeldungen),
    };
    if (stock >= z.ziel) return { ...teil, ausgang: "geschafft", tuer: z.tuer, dach: null };
    return { ...teil, ...schritt(teil, nr, a) };
  }
  // falsch
  const zeilen = fehlerZeilen(a, zahl, bew.zahlRichtig);
  const dachSturz = art === "dach";
  const folge = dachSturz
    ? `Du fällst zwei Stockwerke zurück, höchstens bis zum Fähnchen. Das Dach ist ${DACH_SPERRE} Aufgaben lang gesperrt.`
    : "Ein Netz ist gerissen.";
  const karte: Fehlerkarte = { aufgabe: a, gewaehlt: zahl, gewaehltGroesse: groesse, zahlRichtig: bew.zahlRichtig, zeilen, folge, art };
  const schluessel = bew.zahlRichtig ? `g${a.zahl}${a.groesse}` : `n${a.zahl}`;
  const satz = bew.zahlRichtig ? groesseSatz(a) : `${zahlName(a.zahl)}: ${a.zahl === 1 ? "derselbe Ton zweimal" : `${toeneZaehlen(a)} sind ${tonWort(a.zahl)}`}.`;
  const netze = dachSturz ? z.netze : z.netze - 1;
  const stock = dachSturz ? Math.max(z.faehnchen, z.stock - 2) : z.stock;
  const teil = {
    ...z,
    stock,
    netze,
    serie: 0,
    antworten,
    nr,
    fehler: z.fehler + 1,
    fehlerFolge: z.fehlerFolge + 1,
    klaviatur: false,
    dachGenommen: z.dachGenommen + (dachSturz ? 1 : 0),
    dachFalsch: z.dachFalsch + (dachSturz ? 1 : 0),
    dachSperre: dachSturz ? DACH_SPERRE : Math.max(0, z.dachSperre - 1),
    karte,
    meldungen: meldungenMit(z.meldungen, [{ art: "fehler", text: zeilen[0], nr: antworten }]),
    fehlerbuch: buchen(z.fehlerbuch, schluessel, satz, z.antworten),
  };
  if (netze <= 0) return { ...teil, ausgang: "verloren", tuer: z.tuer, dach: null };
  return { ...teil, ...schritt(teil, nr, a) };
}

/** Tabelle der Halbtonzahlen zeigen: Stufe 3 nach dem zweiten Fehler in Folge */
export const zeigeTabelle = (z: Zustand): boolean => z.stufe === 3 && z.fehlerFolge >= 2;

/** die häufigsten Fehler mit Erklärsatz („Das hast du dir gemerkt“) */
export function haeufigsteFehler(z: Zustand, n = 3): { satz: string; anzahl: number }[] {
  return Object.values(z.fehlerbuch)
    .sort((a, b) => b.anzahl - a.anzahl || b.zuletzt - a.zuletzt)
    .slice(0, n)
    .map(({ satz, anzahl }) => ({ satz, anzahl }));
}

/** Zusatz-Abzeichen der Runde (nur Anzeige): fehlerfrei, Dachläufer, vor Sonnenuntergang */
export function zusatzAbzeichen(z: Zustand, aktivSekunden: number): string[] {
  if (z.ausgang !== "geschafft") return [];
  const liste: string[] = [];
  if (z.fehler === 0) liste.push("fehlerfrei");
  if (z.dachGenommen > 0 && z.dachFalsch === 0) liste.push("Dachläufer");
  if (z.stufe === 3 && aktivSekunden <= SONNE_SEKUNDEN) liste.push("vor Sonnenuntergang");
  return liste;
}

// ---------------------------------------------------------------- Notenbild

export interface BildKopf {
  ton: Ton;
  pos: number;
  /** seitlicher Versatz in Linienabständen */
  dx: number;
  vzSpalte: number;
}

/** Abstand der beiden Köpfe nacheinander (links erster, rechts zweiter Ton), in Linienabständen von der Mitte */
export const NACHEINANDER_DX = 2.4;

/**
 * Wo stehen die beiden Köpfe? Nacheinander links und rechts der Mitte; übereinander in der Mitte (Sekunde: oberer Kopf rechts
 * daneben), Vorzeichen übereinander auf getrennten Spalten.
 */
export function bildKoepfe(a: Pick<Aufgabe, "erst" | "zweit" | "posErst" | "posZweit" | "uebereinander">): BildKopf[] {
  const toene = [a.erst, a.zweit];
  const pos = [a.posErst, a.posZweit];
  if (!a.uebereinander) {
    return toene.map((ton, i) => ({ ton, pos: pos[i], dx: i === 0 ? -NACHEINANDER_DX : NACHEINANDER_DX, vzSpalte: 0 }));
  }
  const versatz = kopfVersatz(pos[0], pos[1]);
  const spalten = vzSpalten(toene, "violin");
  return toene.map((ton, i) => ({ ton, pos: pos[i], dx: versatz[i], vzSpalte: spalten[i] }));
}

// ---------------------------------------------------------------- Simulation (für die Tests der Rundenlänge und des Ratens)

export interface Spielertyp {
  id: string;
  /** Sekunden Überlegen je Antwort */
  sekunden: number;
  /** Wahrscheinlichkeit einer falschen Antwort (0 = nie) */
  fehler: number;
  /** rät zufällig unter den Tasten */
  rat?: boolean;
  /** immer dieselbe Zahl antworten */
  immerZahl?: number;
  /** Dach: nie, immer wenn möglich, klug (nimmt es, wenn es sicher geht: nur bei fehlerfreiem Spieler) */
  dach: "nie" | "immer";
}

/** Zeit für Animation und Nachrücken je Antwort und Lesezeit für eine Fehlerkarte (Zeitmodell des Plans) */
export const ANIMATION_SEKUNDEN = 1;
export const MELDEZEIT_SEKUNDEN = 3;

export const SPIELERTYPEN: Record<string, Spielertyp> = {
  A: { id: "A", sekunden: 2, fehler: 0, dach: "nie" },
  B: { id: "B", sekunden: 4, fehler: 0, dach: "nie" },
  C: { id: "C", sekunden: 6, fehler: 0, dach: "nie" },
  D: { id: "D", sekunden: 4, fehler: 0.2, dach: "nie" },
  E: { id: "E", sekunden: 4, fehler: 0, rat: true, dach: "nie" },
  L: { id: "L", sekunden: 12, fehler: 0, dach: "nie" },
};

export interface SimErgebnis {
  ausgang: "geschafft" | "verloren" | "abgebrochen";
  sekunden: number;
  antworten: number;
  fehler: number;
  dachGenommen: number;
  zustand: Zustand;
}

/** Eine Runde mit einem Spielertyp durchspielen (Zeit in Sekunden nach dem Zeitmodell) */
export function simuliere(typ: Spielertyp, stufe: Stufe, seed: number, mitDach = typ.dach === "immer"): SimErgebnis {
  const rnd = zufallVon(seed, 99, typ.id.length, Math.round(typ.fehler * 100));
  let z = neuesSpiel(stufe, seed);
  let sekunden = 0;
  let zaehler = 0;
  while (!z.ausgang && zaehler++ < 2000) {
    const art: Art = mitDach && z.dach ? "dach" : "tuer";
    const a = (art === "dach" ? z.dach : z.tuer) as Aufgabe;
    const optionen = optionenFuer(stufe);
    let zahl: number;
    if (typ.rat) zahl = wahl(rnd, optionen);
    else if (typ.immerZahl) zahl = typ.immerZahl;
    else if (rnd() < typ.fehler) zahl = wahl(rnd, optionen.filter((o) => o !== a.zahl));
    else zahl = a.zahl;
    let groesse: Groesse | null = null;
    let schritte = 1;
    if (a.mitGroesse && zahl === a.zahl) {
      schritte = 2;
      const falsch = !typ.rat && !typ.immerZahl && rnd() < typ.fehler;
      groesse = typ.rat || typ.immerZahl ? wahl(rnd, ["gross", "klein"] as const) : (falsch ? (a.groesse === "gross" ? "klein" : "gross") : a.groesse);
    }
    sekunden += schritte * (typ.sekunden + ANIMATION_SEKUNDEN);
    const vorher = z.fehler;
    z = antworte(z, art, zahl, groesse);
    if (z.fehler > vorher) sekunden += MELDEZEIT_SEKUNDEN;
  }
  return { ausgang: z.ausgang ?? "abgebrochen", sekunden, antworten: z.antworten, fehler: z.fehler, dachGenommen: z.dachGenommen, zustand: z };
}
