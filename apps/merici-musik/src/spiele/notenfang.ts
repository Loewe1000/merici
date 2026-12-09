// Notenfang: Regeln (rein, ohne React). Glühwürmchen mit Noten fliegen von rechts zum Tor am Notenschlüssel; das Kind tippt den
// Notennamen des vordersten. Nichts wird im Takt getroffen, es zählt nur Wissen: Das Lernziel hängt allein an den Fehlern
// (Herzen). Laterne, Funkeln und Sternbild sind Belohnung und ändern das Bestehen nie.
//
// Festlegungen (Auflösung der offenen Punkte des Spielplans):
// - Tempo ist eine Belohnung: Wer im ersten Versuch und in weniger als der halben Flugzeit fängt, schenkt der Laterne einen Funken.
//   Acht Funken rufen einen Leuchtkäfer-Schwarm (höchstens zwei je Runde), dort kostet nichts ein Herz. Langsame Kinder verlieren nichts.
// - Warteschlange: Die Zeit des vordersten läuft erst, wenn es vorn steht (Nachrücken zählt nicht).
// - Flugzeiten der Stufen 1 und 2 sind länger als im ersten Entwurf (18 bis 14 s, 16 bis 13 s statt 14 bis 11 s, 12 bis 9 s):
//   Ein langsames Kind (12 s je Antwort, Typ L) darf in Stufe 1 und 2 nie in einen Durchlass laufen. Stufe 3 bleibt bei 10 bis 7 s.
// - Wiederholtes Antippen derselben falschen Taste an derselben Note kostet nichts (Doppeltipp am Tablet).
// - Die Oktave wird nie gefragt und in Texten nie genannt.
import { midi, tonAn, type Schluessel, type Stamm } from "@schule/noten/src/tonhoehe";
import type { SpielAnmeldung } from "@schule/kern/src/spiele";

export type { Schluessel, Stamm };
export type Stufe = 1 | 2 | 3;
export const STUFEN_LISTE: readonly Stufe[] = [1, 2, 3];
export const STAMM_TASTEN: readonly Stamm[] = ["c", "d", "e", "f", "g", "a", "h"];

export const SPIEL_ID = "notenfang";
export const SPIEL_BLOCK = "spiel-notenfang";

export interface StufenDaten {
  /** Schwärme zu je vier Glühwürmchen (ohne Leuchtkäfer) */
  schwaerme: number;
  /** darstellbarer Bereich in Positionen (0 = unterste Linie) */
  von: number;
  bis: number;
  /** nur Linien (gerade Positionen) */
  nurLinien: boolean;
  /** erlaubte Schrittweiten zwischen zwei Tönen eines Schwarms in Positionen (2 = Terz) */
  schritte: readonly number[];
  /** Flugzeit des vordersten in Sekunden: erstes und letztes Glühwürmchen */
  flugStart: number;
  flugEnde: number;
  /** Vorschau-Noten am rechten Rand */
  vorschau: number;
  /** Herzen; jedes Herz sind zwei Punkte */
  herzen: number;
  /** ab so vielen Punkten ist die Runde verloren (geschafft: weniger) */
  schluss: number;
  /** Mindestzeit, die eine Rückmeldung stehen bleibt (Sekunden) */
  meldeZeit: number;
}

export const STUFEN: Record<Stufe, StufenDaten> = {
  1: { schwaerme: 7, von: 0, bis: 8, nurLinien: true, schritte: [2, 4], flugStart: 18, flugEnde: 14, vorschau: 0, herzen: 4, schluss: 8, meldeZeit: 4 },
  2: { schwaerme: 8, von: 0, bis: 8, nurLinien: false, schritte: [1, 2, 3, 4], flugStart: 16, flugEnde: 13, vorschau: 1, herzen: 3, schluss: 6, meldeZeit: 4 },
  3: { schwaerme: 9, von: -4, bis: 12, nurLinien: false, schritte: [1, 2, 3, 4], flugStart: 10, flugEnde: 7, vorschau: 2, herzen: 3, schluss: 6, meldeZeit: 2.5 },
};

/** Wartezeit zwischen zwei Glühwürmchen (Nachrücken, Fanganimation) */
export const NACHRUECKEN = 0.8;
/** Wartezeit nach einer Auflösung (die Meldung bleibt länger stehen, das Nachrücken wartet kurz) */
export const NACHRUECKEN_AUFLOESUNG = 1;
/** Der Flug steht nach dem ersten Fehler höchstens so lange */
export const BREMSE_MAX = 2.5;
export const FUNKEN_VOLL = 8;
export const MAX_KAEFER_SCHWAERME = 2;
/** Serie fehlerfreier Fänge, nach der die Hilfsleiste in Stufe 1 verschwindet */
export const HILFE_AUS_NACH = 10;
/** Sekunden, die die Hilfsleiste in Stufe 2 nach einem Fehler steht */
export const HILFE_NACH_FEHLER = 5;

export const poolVon = (stufe: Stufe): number[] => {
  const d = STUFEN[stufe];
  const liste: number[] = [];
  for (let p = d.von; p <= d.bis; p++) if (!d.nurLinien || p % 2 === 0) liste.push(p);
  return liste;
};

export const stammAn = (pos: number, schluessel: Schluessel): Stamm => tonAn(pos, schluessel).stamm;
const halbtonAn = (pos: number, schluessel: Schluessel): number => midi(tonAn(pos, schluessel));

/** Tritonus (sechs Halbtöne) zwischen zwei Positionen? Geprüft über die Halbtonzahl, nicht über die Position. */
export const istTritonus = (a: number, b: number, schluessel: Schluessel): boolean => Math.abs(halbtonAn(a, schluessel) - halbtonAn(b, schluessel)) % 12 === 6;

// ---------------------------------------------------------------------------------------------------------------------------
// Zufall und Schwärme

export function zufall(seed: number): () => number {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type SchwarmArt = "normal" | "melodie" | "kaefer";
export interface Schwarm {
  art: SchwarmArt;
  /** vier Positionen */
  positionen: number[];
}

export interface Runde {
  stufe: Stufe;
  schluessel: Schluessel;
  seed: number;
  /** Schwärme ohne Leuchtkäfer (der Melodie-Schwarm steht in der Mitte) */
  schwaerme: Schwarm[];
}

const FORMEN_FEIN: readonly (readonly number[])[] = [[1, 1, -1], [1, -1, 1], [2, -1, 1], [1, 1, -2], [-1, -1, 1], [-1, 1, -1], [2, -1, -1], [-2, 1, 1]];
const FORMEN_LINIEN: readonly (readonly number[])[] = [[2, 2, -2], [2, -2, 2], [-2, -2, 2], [-2, 2, -2]];

const mische = <T,>(liste: readonly T[], r: () => number): T[] => {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const wahl = <T,>(liste: readonly T[], r: () => number): T => liste[Math.floor(r() * liste.length)];

const ohneTritonus = (p: number, bisher: readonly number[], schluessel: Schluessel) => bisher.every((q) => !istTritonus(p, q, schluessel));

interface SchwarmWunsch {
  /** darf mit der letzten Note des vorigen Schwarms nicht übereinstimmen */
  nichtAnfang?: number | null;
  randErlaubt: boolean;
  umkehrNoetig: boolean;
}

/** Ein normaler Schwarm: der erste Ton ist frei, die Schritte kommen aus der Tabelle der Stufe */
function normalerSchwarm(stufe: Stufe, schluessel: Schluessel, r: () => number, w: SchwarmWunsch): number[] | null {
  const d = STUFEN[stufe];
  const pool = poolVon(stufe);
  const rand = [pool[0], pool[pool.length - 1]];
  for (let versuch = 0; versuch < 80; versuch++) {
    const anfaenge = pool.filter((p) => p !== w.nichtAnfang && (w.randErlaubt || !rand.includes(p)));
    if (anfaenge.length === 0) return null;
    const ton = [wahl(anfaenge, r)];
    let ok = true;
    for (let k = 1; k < 4 && ok; k++) {
      const jetzt = ton[k - 1];
      const kandidaten = pool.filter((p) => d.schritte.includes(Math.abs(p - jetzt)) && ohneTritonus(p, ton, schluessel));
      if (kandidaten.length === 0) { ok = false; break; }
      ton.push(wahl(kandidaten, r));
    }
    if (!ok) continue;
    const schr = [ton[1] - ton[0], ton[2] - ton[1], ton[3] - ton[2]];
    if (schr[0] === schr[1] && schr[1] === schr[2]) continue;
    const umkehr = schr.some((s) => Math.sign(s) !== Math.sign(schr[0]));
    if (w.umkehrNoetig && !umkehr) continue;
    return ton;
  }
  return null;
}

/** Melodie-Schwarm: ein kleines Motiv aus Sekund- und Terzschritten (Stufe 1: von Linie zu Linie) */
function melodieSchwarm(stufe: Stufe, schluessel: Schluessel, r: () => number, nichtAnfang: number | null, randErlaubt: boolean): number[] | null {
  const pool = poolVon(stufe);
  const rand = [pool[0], pool[pool.length - 1]];
  const formen = stufe === 1 ? FORMEN_LINIEN : FORMEN_FEIN;
  for (const form of mische(formen, r)) {
    for (const anfang of mische(pool, r)) {
      if (anfang === nichtAnfang || (!randErlaubt && rand.includes(anfang))) continue;
      const ton = [anfang];
      for (const s of form) ton.push(ton[ton.length - 1] + s);
      if (ton.every((p) => pool.includes(p)) && ton.every((p, i) => ohneTritonus(p, ton.slice(0, i), schluessel))) return ton;
    }
  }
  return null;
}

const istRand = (stufe: Stufe, p: number) => p === poolVon(stufe)[0] || p === poolVon(stufe)[poolVon(stufe).length - 1];

function baueSchwaerme(stufe: Stufe, schluessel: Schluessel, versuchSeed: number): Schwarm[] | null {
  const d = STUFEN[stufe];
  const r = zufall(versuchSeed);
  const mitte = Math.floor(d.schwaerme / 2);
  const liste: Schwarm[] = [];
  let letzte: number | null = null;
  let seitRand = 99;
  for (let i = 0; i < d.schwaerme; i++) {
    let positionen: number[] | null;
    let art: SchwarmArt = "normal";
    if (i === mitte) {
      art = "melodie";
      positionen = melodieSchwarm(stufe, schluessel, r, letzte, seitRand >= 2);
    } else {
      // Randposition als Anfang höchstens jeden dritten Schwarm; Richtungsumkehr in jedem zweiten Schwarm
      positionen = normalerSchwarm(stufe, schluessel, r, { nichtAnfang: letzte, randErlaubt: seitRand >= 2, umkehrNoetig: i % 2 === 0 });
    }
    if (!positionen) return null;
    liste.push({ art, positionen });
    seitRand = istRand(stufe, positionen[0]) ? 0 : seitRand + 1;
    letzte = positionen[3];
  }
  return liste;
}

/** Eine Runde: Der Seed legt alle Schwärme vorab fest. Jede Position des Bereichs kommt mindestens einmal vor. */
export function erzeugeRunde(stufe: Stufe, schluessel: Schluessel, seed: number): Runde {
  const pool = poolVon(stufe);
  let letzteOhneDeckung: Schwarm[] | null = null;
  for (let versuch = 0; versuch < 600; versuch++) {
    const schwaerme = baueSchwaerme(stufe, schluessel, Math.imul(seed + 1, 2654435761) + versuch * 40503);
    if (!schwaerme) continue;
    letzteOhneDeckung = schwaerme;
    const gesehen = new Set(schwaerme.flatMap((s) => s.positionen));
    if (pool.every((p) => gesehen.has(p))) return { stufe, schluessel, seed, schwaerme };
  }
  if (!letzteOhneDeckung) throw new Error("Notenfang: keine Runde gefunden");
  return { stufe, schluessel, seed, schwaerme: letzteOhneDeckung };
}

/** Der n-te Leuchtkäfer-Schwarm (vier goldene Tiere); fängt nie mit der Note an, bei der der vorige Schwarm endete */
export function kaeferSchwarm(runde: Runde, nummer: number, nichtAnfang: number | null): Schwarm {
  for (let versuch = 0; versuch < 50; versuch++) {
    const r = zufall(Math.imul(runde.seed + 7, 40503) + nummer * 7919 + versuch * 104729);
    const positionen = normalerSchwarm(runde.stufe, runde.schluessel, r, { nichtAnfang, randErlaubt: false, umkehrNoetig: versuch < 25 });
    if (positionen) return { art: "kaefer", positionen };
  }
  const pool = poolVon(runde.stufe);
  return { art: "kaefer", positionen: [pool[1], pool[2], pool[1], pool[3]] };
}

/** Flugzeit der k-ten Note (0 bis Anzahl−1) der Runde in Sekunden: sinkt gleichmäßig von flugStart auf flugEnde */
export function flugDauerFuer(stufe: Stufe, k: number): number {
  const d = STUFEN[stufe];
  const n = d.schwaerme * 4;
  return d.flugStart + ((d.flugEnde - d.flugStart) * Math.min(k, n - 1)) / (n - 1);
}

// ---------------------------------------------------------------------------------------------------------------------------
// Texte (immer auf die gezeigte Note bezogen, ohne Oktavzeichen)

export type Kategorie = "zwischenraum" | "linie" | "hilfslinie" | "unter" | "ueber";

export function kategorie(pos: number): Kategorie {
  if (pos >= 0 && pos <= 8) return pos % 2 === 0 ? "linie" : "zwischenraum";
  if (pos % 2 === 0) return "hilfslinie";
  return pos < 0 ? "unter" : "ueber";
}

const ZAEHLWORT = ["", "ersten", "zweiten", "dritten", "vierten"];

/** Platz der Note in Worten mit Zählwort („im ersten Zwischenraum“, „auf der untersten Linie“) */
export function platzText(pos: number): string {
  if (pos >= 0 && pos <= 8) {
    if (pos % 2 === 1) return `im ${ZAEHLWORT[(pos + 1) / 2]} Zwischenraum`;
    const nr = pos / 2 + 1;
    return nr === 1 ? "auf der untersten Linie" : nr === 5 ? "auf der obersten Linie" : `auf der ${ZAEHLWORT[nr]} Linie`;
  }
  if (pos < 0) {
    if (pos % 2 === 0) return pos === -2 ? "auf der Hilfslinie unter dem System" : "auf der zweiten Hilfslinie unter dem System";
    return pos === -1 ? "im Zwischenraum unter dem System" : "zwischen den Hilfslinien unter dem System";
  }
  if (pos % 2 === 0) return pos === 10 ? "auf der Hilfslinie über dem System" : "auf der zweiten Hilfslinie über dem System";
  return pos === 9 ? "im Zwischenraum über dem System" : "zwischen den Hilfslinien über dem System";
}

export const MERKREIHE: Record<Schluessel, string> = {
  violin: "Linien von unten: e g h d f. Zwischenräume von unten: f a c e.",
  bass: "Linien von unten: g h d f a. Zwischenräume von unten: a c e g.",
};
export const SCHLUESSEL_HINWEIS = "Bassschlüssel: Linien g h d f a";

/** Rückmeldung nach dem ersten Fehler: Kategorie oder Weg, nie der Name */
export function hinweisText(stufe: Stufe, pos: number, reiheDa = false): string {
  if (stufe === 1) return reiheDa ? "Zähle die Linien von unten. Die Reihe unter dem System hilft dir." : "Zähle die Linien von unten. Die Taste „Hilfe“ zeigt dir die Reihe.";
  switch (kategorie(pos)) {
    case "zwischenraum": return "Diese Note sitzt im Zwischenraum.";
    case "linie": return "Diese Note sitzt auf einer Linie.";
    case "hilfslinie": return "Diese Note sitzt auf einer Hilfslinie.";
    case "unter": return "Diese Note liegt unter dem System.";
    case "ueber": return "Diese Note liegt über dem System.";
  }
}

/** Rückmeldung nach dem zweiten Fehler oder bei einem Durchlass: jetzt mit Namen und Platz */
export function aufloesungText(pos: number, schluessel: Schluessel, zuSpaet: boolean): string {
  const name = stammAn(pos, schluessel);
  const platz = schluessel === "bass" ? `Im Bassschlüssel liegt es ${platzText(pos)}.` : `Es liegt ${platzText(pos)}.`;
  return `${zuSpaet ? "Zu spät: " : ""}Das war ${name}. ${platz}`;
}

/** Hilfslinien einer Note (Positionen), wie sie das Notensystem zeichnet */
export function hilfslinienFuer(pos: number): number[] {
  const liste: number[] = [];
  for (let p = -2; p >= pos; p -= 2) liste.push(p);
  for (let p = 10; p <= pos; p += 2) liste.push(p);
  return liste;
}

// ---------------------------------------------------------------------------------------------------------------------------
// Spielzustand

export interface Meldung {
  nr: number;
  art: "hinweis" | "aufloesung" | "info";
  text: string;
  /** Spielzeit (Sekunden), bis zu der die Meldung mindestens stehen bleibt */
  bis: number;
}

export type Phase = "flug" | "weiter" | "ende";
export type Ausgang = "geschafft" | "verloren";
export type Ereignis = "treffer" | "fehler" | "aufloesung" | "durchlass" | "stern" | "melodie" | "kaefer" | "laterne";

export interface Zustand {
  runde: Runde;
  /** Schwärme in Spielreihenfolge, mit den eingeschobenen Leuchtkäfer-Schwärmen */
  folge: Schwarm[];
  /** Ob der Schwarm an dieser Stelle noch fehlerfrei ist (Stern) */
  fehlerfrei: boolean[];
  /** Ob der Schwarm komplett erledigt ist */
  erledigt: boolean[];
  s: number;
  n: number;
  phase: Phase;
  ausgang: Ausgang | null;
  /** nach der nächsten Wartezeit ist die Runde verloren (zu viele Punkte) */
  verlorenBald: boolean;
  /** verstrichene Flugzeit des vordersten (ohne Bremse), Sekunden */
  flug: number;
  dauer: number;
  bremse: number;
  weiterRest: number;
  /** falsche Tasten an der aktuellen Note (höchstens zwei Versuche) */
  falsch: Stamm[];
  punkte: number;
  /** normale Glühwürmchen, die schon erledigt sind (bestimmt die Flugzeit) */
  normalFertig: number;
  laterne: number;
  kaeferGerufen: number;
  kaeferGefangen: number;
  kaeferGesamt: number;
  /** fehlerfreie Fänge in Folge (Funkeln, nur Optik) */
  serie: number;
  /** fehlerfreie Fänge in Folge für die Hilfsleiste (Stufe 1) */
  hilfeSerie: number;
  hilfeAus: boolean;
  /** gefangene normale Glühwürmchen (auch im zweiten Versuch) */
  gefangen: number;
  /** Stufe 2: Hilfsleiste sichtbar bis Spielzeit */
  hilfeBis: number;
  melodieOk: boolean;
  /** höchstens so viele Leuchtkäfer-Schwärme (Test: 0 = ohne Laterne) */
  kaeferMax: number;
  t: number;
  meldungen: Meldung[];
  meldungNr: number;
  /** verblasste Note, über die die Rückmeldung spricht (bleibt, solange die Meldung steht) */
  geist: { pos: number; anteil: number; bis: number } | null;
  /** die richtige Taste leuchtet (nach der Auflösung) */
  loesung: { stamm: Stamm; bis: number } | null;
  /** Fehler je Position (für „Noch knifflig“) */
  fehler: Record<number, number>;
  /** zählt jedes Ereignis, das die Oberfläche neu zeichnen muss (reine Zeitschritte zählen nicht) */
  ereignis: number;
  letzt: { art: Ereignis; nr: number; pos?: number } | null;
  /** Positionen des zuletzt fehlerfrei gefangenen Melodie-Schwarms (für den Ton) */
  melodieTon: { nr: number; positionen: number[] } | null;
}

export const PUNKTE_NOTE_MAX = 2;

export function start(runde: Runde, kaeferMax: number = MAX_KAEFER_SCHWAERME): Zustand {
  const folge = runde.schwaerme.map((s) => ({ ...s, positionen: [...s.positionen] }));
  const z: Zustand = {
    runde, folge, fehlerfrei: folge.map(() => true), erledigt: folge.map(() => false),
    s: 0, n: 0, phase: "flug", ausgang: null, verlorenBald: false,
    flug: 0, dauer: flugDauerFuer(runde.stufe, 0), bremse: 0, weiterRest: 0, falsch: [], punkte: 0, normalFertig: 0,
    laterne: 0, kaeferGerufen: 0, kaeferGefangen: 0, kaeferGesamt: 0, serie: 0, hilfeSerie: 0, hilfeAus: false, gefangen: 0, hilfeBis: 0,
    melodieOk: false, kaeferMax, t: 0, meldungen: [], meldungNr: 0, geist: null, loesung: null, fehler: {}, ereignis: 0, letzt: null, melodieTon: null,
  };
  return z;
}

export const schwarmJetzt = (z: Zustand): Schwarm | null => z.folge[z.s] ?? null;
export const aktuellePos = (z: Zustand): number | null => schwarmJetzt(z)?.positionen[z.n] ?? null;
export const aktuelleArt = (z: Zustand): SchwarmArt | null => schwarmJetzt(z)?.art ?? null;
export const richtigerStamm = (z: Zustand): Stamm | null => { const p = aktuellePos(z); return p === null ? null : stammAn(p, z.runde.schluessel); };

/** Vorschau: die nächsten Noten hinter der vordersten (nur innerhalb des Schwarms und der folgenden Schwärme, ohne eingeschobene Käfer) */
export function vorschauNoten(z: Zustand): number[] {
  const anzahl = STUFEN[z.runde.stufe].vorschau;
  const liste: number[] = [];
  let s = z.s;
  let n = z.n + 1;
  while (liste.length < anzahl && s < z.folge.length) {
    if (n >= 4) {
      // Ein Leuchtkäfer-Schwarm könnte sich einschieben: dann zeigt die Vorschau nichts Falsches
      if (z.kaeferGerufen < z.kaeferMax && z.laterne >= FUNKEN_VOLL - 1) break;
      s++; n = 0; continue;
    }
    const sw = z.folge[s];
    if (sw) liste.push(sw.positionen[n]);
    n++;
  }
  return liste;
}

/** Die Hilfsleiste (Merkreihe) soll jetzt zu sehen sein */
export function hilfeSichtbar(z: Zustand): boolean {
  if (z.runde.schluessel === "bass") return true;
  if (z.runde.stufe === 1) return !z.hilfeAus;
  if (z.runde.stufe === 2) return z.t < z.hilfeBis;
  return false;
}

/** „Hilfe“-Taste (Stufe 1): zeigt die Merkreihe wieder, bis zehn Fänge in Folge gelingen */
export function hilfeZeigen(z: Zustand): Zustand {
  if (!z.hilfeAus) return z;
  return { ...z, hilfeAus: false, hilfeSerie: 0, ereignis: z.ereignis + 1 };
}

const mitMeldung = (z: Zustand, art: Meldung["art"], text: string): Zustand => {
  const nr = z.meldungNr + 1;
  const neu: Meldung = { nr, art, text, bis: z.t + STUFEN[z.runde.stufe].meldeZeit };
  return { ...z, meldungNr: nr, meldungen: [...z.meldungen, neu].slice(-2) };
};

function ereignisAn(z: Zustand, art: Ereignis, pos?: number): Zustand {
  return { ...z, ereignis: z.ereignis + 1, letzt: { art, nr: (z.letzt?.nr ?? 0) + 1, pos } };
}

function beendeNote(z: Zustand, wartezeit: number): Zustand {
  const art = aktuelleArt(z);
  const normal = art !== "kaefer";
  const verloren = z.punkte >= STUFEN[z.runde.stufe].schluss;
  return { ...z, phase: "weiter", weiterRest: wartezeit, normalFertig: z.normalFertig + (normal ? 1 : 0), verlorenBald: verloren };
}

/** Eine Taste (Notenname) tippen */
export function antworte(z: Zustand, stamm: Stamm): Zustand {
  if (z.phase !== "flug") return z;
  const richtig = richtigerStamm(z);
  const pos = aktuellePos(z);
  if (richtig === null || pos === null) return z;
  const kaefer = aktuelleArt(z) === "kaefer";
  const d = STUFEN[z.runde.stufe];
  if (stamm === richtig) {
    let n: Zustand = { ...z };
    const erstenVersuch = z.falsch.length === 0;
    if (erstenVersuch) {
      n.serie = z.serie + 1;
      n.hilfeSerie = z.hilfeSerie + 1;
      if (n.hilfeSerie >= HILFE_AUS_NACH && !n.hilfeAus) n.hilfeAus = true;
      if (!kaefer && z.flug < z.dauer / 2 && n.kaeferGerufen < n.kaeferMax && n.laterne < FUNKEN_VOLL) n.laterne = z.laterne + 1;
    } else {
      n.serie = 0;
      n.hilfeSerie = 0;
    }
    if (kaefer) n.kaeferGefangen = z.kaeferGefangen + 1; else n.gefangen = z.gefangen + 1;
    if (!erstenVersuch) {
      // nach einem Fehler: kurze Bestätigung mit Namen und Platz ersetzt den Hinweis
      const nr = z.meldungNr + 1;
      n.meldungNr = nr;
      n.meldungen = [{ nr, art: "info", text: `Richtig: ${richtig}. Es liegt ${platzText(pos)}.`, bis: z.t + d.meldeZeit }];
    }
    n = ereignisAn(n, "treffer", pos);
    return beendeNote(n, NACHRUECKEN);
  }
  // falsche Taste
  if (z.falsch.includes(stamm)) return z;
  const punktPlus = kaefer ? 0 : 1;
  const fehler = { ...z.fehler, [pos]: (z.fehler[pos] ?? 0) + 1 };
  const fehlerfrei = z.fehlerfrei.map((f, i) => (i === z.s ? false : f));
  let n: Zustand = { ...z, falsch: [...z.falsch, stamm], punkte: z.punkte + punktPlus, fehler, fehlerfrei, serie: 0, hilfeSerie: 0, hilfeAus: false };
  if (z.falsch.length === 0) {
    n.bremse = BREMSE_MAX;
    if (z.runde.stufe === 2) n.hilfeBis = z.t + HILFE_NACH_FEHLER;
    n = mitMeldung(n, "hinweis", hinweisText(z.runde.stufe, pos, hilfeSichtbar(n)));
    return ereignisAn(n, "fehler", pos);
  }
  // zweiter Fehler: Auflösung, die richtige Taste leuchtet, die Note verblasst
  const bis = z.t + d.meldeZeit;
  n = mitMeldung(n, "aufloesung", aufloesungText(pos, z.runde.schluessel, false));
  n.geist = { pos, anteil: z.dauer > 0 ? z.flug / z.dauer : 0, bis };
  n.loesung = { stamm: richtig, bis: z.t + NACHRUECKEN_AUFLOESUNG };
  n.bremse = 0;
  n = ereignisAn(n, "aufloesung", pos);
  return beendeNote(n, NACHRUECKEN_AUFLOESUNG);
}

function durchlass(z: Zustand): Zustand {
  const pos = aktuellePos(z);
  if (pos === null) return z;
  const kaefer = aktuelleArt(z) === "kaefer";
  const nachFehler = z.falsch.length > 0;
  const punktPlus = kaefer ? 0 : nachFehler ? 1 : 2;
  const d = STUFEN[z.runde.stufe];
  const fehlerfrei = z.fehlerfrei.map((f, i) => (i === z.s ? false : f));
  let n: Zustand = { ...z, punkte: z.punkte + punktPlus, fehlerfrei, fehler: { ...z.fehler, [pos]: (z.fehler[pos] ?? 0) + 1 }, serie: 0, hilfeSerie: 0, hilfeAus: false, bremse: 0 };
  if (z.runde.stufe === 2) n.hilfeBis = z.t + HILFE_NACH_FEHLER;
  const bis = z.t + d.meldeZeit;
  n = mitMeldung(n, "aufloesung", aufloesungText(pos, z.runde.schluessel, true));
  n.geist = { pos, anteil: 1, bis };
  n.loesung = { stamm: stammAn(pos, z.runde.schluessel), bis: z.t + NACHRUECKEN_AUFLOESUNG };
  n = ereignisAn(n, "durchlass", pos);
  return beendeNote(n, NACHRUECKEN_AUFLOESUNG);
}

function naechsteNote(z: Zustand): Zustand {
  let n: Zustand = { ...z, n: z.n + 1, falsch: [], flug: 0, bremse: 0, phase: "flug", weiterRest: 0 };
  if (n.n >= 4) {
    // Schwarm abgeschlossen
    const sw = z.folge[z.s];
    const erledigt = z.erledigt.map((e, i) => (i === z.s ? true : e));
    n = { ...n, erledigt, s: z.s + 1, n: 0 };
    if (sw && z.fehlerfrei[z.s]) {
      if (sw.art === "melodie") n = { ...n, melodieOk: true, melodieTon: { nr: (z.melodieTon?.nr ?? 0) + 1, positionen: sw.positionen } };
      n = ereignisAn(n, sw.art === "melodie" ? "melodie" : "stern", undefined);
    }
    // volle Laterne: der nächste Schwarm ist ein Leuchtkäfer-Schwarm
    if (n.laterne >= FUNKEN_VOLL && n.kaeferGerufen < n.kaeferMax && n.s < n.folge.length) {
      const vorher = sw?.positionen[3] ?? null;
      const kaefer = kaeferSchwarm(n.runde, n.kaeferGerufen, vorher);
      const folge = [...n.folge.slice(0, n.s), kaefer, ...n.folge.slice(n.s)];
      const fehlerfrei = [...n.fehlerfrei.slice(0, n.s), true, ...n.fehlerfrei.slice(n.s)];
      const erl = [...n.erledigt.slice(0, n.s), false, ...n.erledigt.slice(n.s)];
      n = { ...n, folge, fehlerfrei, erledigt: erl, laterne: 0, kaeferGerufen: n.kaeferGerufen + 1, kaeferGesamt: n.kaeferGesamt + 4 };
      n = mitMeldung(n, "info", "Goldene Leuchtkäfer! Hier kostet nichts ein Herz.");
      n = ereignisAn(n, "kaefer", undefined);
    }
    if (n.s >= n.folge.length) {
      return { ...n, phase: "ende", ausgang: n.punkte >= STUFEN[n.runde.stufe].schluss ? "verloren" : "geschafft", ereignis: n.ereignis + 1 };
    }
  }
  n.dauer = flugDauerFuer(n.runde.stufe, n.normalFertig);
  return { ...n, ereignis: n.ereignis + 1 };
}

/** Zeit weiterlaufen lassen (dt in Sekunden, höchstens 0,1 empfohlen) */
export function tick(z: Zustand, dt: number): Zustand {
  if (z.phase === "ende" || dt <= 0) return z;
  let n: Zustand = { ...z, t: z.t + dt };
  // Meldungen, Geist und leuchtende Taste laufen ab
  if (n.meldungen.some((m) => m.bis <= n.t)) n = { ...n, meldungen: n.meldungen.filter((m) => m.bis > n.t), ereignis: n.ereignis + 1 };
  if (n.geist && n.geist.bis <= n.t) n = { ...n, geist: null, ereignis: n.ereignis + 1 };
  if (n.loesung && n.loesung.bis <= n.t) n = { ...n, loesung: null, ereignis: n.ereignis + 1 };
  if (n.runde.stufe === 2 && n.hilfeBis > 0 && z.t < n.hilfeBis && n.t >= n.hilfeBis) n = { ...n, ereignis: n.ereignis + 1 };
  if (n.phase === "flug") {
    let rest = dt;
    if (n.bremse > 0) {
      const verbraucht = Math.min(n.bremse, rest);
      n = { ...n, bremse: n.bremse - verbraucht };
      rest -= verbraucht;
      if (n.bremse <= 0) n = { ...n, ereignis: n.ereignis + 1 };
    }
    if (rest > 0) {
      n = { ...n, flug: n.flug + rest };
      if (n.flug >= n.dauer) return durchlass({ ...n, flug: n.dauer });
    }
    return n;
  }
  // Wartezeit zwischen zwei Glühwürmchen
  n = { ...n, weiterRest: n.weiterRest - dt };
  if (n.weiterRest <= 0) {
    if (n.verlorenBald) return { ...n, phase: "ende", ausgang: "verloren", ereignis: n.ereignis + 1 };
    return naechsteNote(n);
  }
  return n;
}

/** Sterne des Sternbilds: je normalem Schwarm einer (an, wenn fehlerfrei erledigt) */
export function sterneAn(z: Zustand): { gesamt: number; an: number } {
  let gesamt = 0;
  let an = 0;
  z.folge.forEach((sw, i) => {
    if (sw.art === "kaefer") return;
    gesamt++;
    if (z.erledigt[i] && z.fehlerfrei[i]) an++;
  });
  return { gesamt, an };
}

/** „Noch knifflig“: die Positionen mit den meisten Fehlern (höchstens drei) */
export function knifflig(z: Zustand, anzahl = 3): { pos: number; name: string; platz: string; fehler: number }[] {
  return Object.entries(z.fehler)
    .map(([p, f]) => ({ pos: Number(p), fehler: f }))
    .sort((a, b) => b.fehler - a.fehler || a.pos - b.pos)
    .slice(0, anzahl)
    .map((e) => ({ ...e, name: stammAn(e.pos, z.runde.schluessel), platz: platzText(e.pos) }));
}

/** Blitzfänger: beide Leuchtkäfer-Schwärme komplett gefangen */
export const blitzfaenger = (z: Zustand): boolean => z.kaeferGerufen === MAX_KAEFER_SCHWAERME && z.kaeferGefangen === z.kaeferGesamt;
/** Ganzer Himmel: alle Sterne leuchten */
export const ganzerHimmel = (z: Zustand): boolean => { const s = sterneAn(z); return s.gesamt > 0 && s.an === s.gesamt; };

// ---------------------------------------------------------------------------------------------------------------------------
// Anmeldung

export const NOTENFANG: SpielAnmeldung = {
  block: SPIEL_BLOCK,
  solo: {
    id: SPIEL_ID,
    titel: "Notenfang",
    kurz: "Glühwürmchen mit Noten fliegen über das System. Fange jedes, bevor es den Schlüssel erreicht: Tippe den richtigen Notennamen.",
    stufen: {
      1: "Nur Linien, langsam, die Merkreihe steht als Hilfe da.",
      2: "Linien und Zwischenräume, die Hilfe kommt nur nach einem Fehler.",
      3: "Auch Hilfslinien über und unter dem System, schneller, ohne Hilfe.",
    },
    ziel: "Fange alle Glühwürmchen, ohne dass alle Herzen leer werden.",
    anleitung: "Tippe den Namen der hellsten Note ganz vorn. Falsch tippen kostet ein halbes Herz, zu spät kostet ein ganzes. Fängst du einen Schwarm ohne Fehler, leuchtet ein Stern. Bist du schnell und sicher, füllt sich die Laterne und lockt goldene Leuchtkäfer. Mit P oder der Taste „Spiel anhalten“ hältst du an. Am Rechner gehen auch die Tasten c, d, e, f, g, a und h.",
  },
};

// ---------------------------------------------------------------------------------------------------------------------------
// Simulation (für Tests): echte Regeln, simulierte Kinder

export interface Spielertyp {
  name: string;
  /** Sekunden bis zur ersten Antwort auf eine neue Note */
  antwort: number;
  /** Sekunden bis zur nächsten Antwort nach einem Fehler */
  zweite: number;
  /** Wahrscheinlichkeit einer falschen ersten Antwort */
  fehlerRate: number;
  /** Wahrscheinlichkeit einer falschen zweiten Antwort */
  zweiteFehlerRate: number;
  /** eigene Wahl (Raten, Muster, Rand); fehlt sie, antwortet das Kind richtig oder zufällig falsch */
  waehle?: (z: Zustand, versuch: number, r: () => number) => Stamm;
}

const zufaelligFalsch = (z: Zustand, r: () => number): Stamm => {
  const richtig = richtigerStamm(z);
  const frei = STAMM_TASTEN.filter((s) => s !== richtig && !z.falsch.includes(s));
  return wahl(frei, r);
};

export const SPIELERTYPEN = {
  A: { name: "A: 2 s, nie falsch", antwort: 2, zweite: 1.5, fehlerRate: 0, zweiteFehlerRate: 0 },
  B: { name: "B: 4 s, nie falsch", antwort: 4, zweite: 2, fehlerRate: 0, zweiteFehlerRate: 0 },
  C: { name: "C: 6 s, nie falsch", antwort: 6, zweite: 2, fehlerRate: 0, zweiteFehlerRate: 0 },
  D: { name: "D: 4 s, 20 Prozent Fehler", antwort: 4, zweite: 2, fehlerRate: 0.2, zweiteFehlerRate: 0.1 },
  E: { name: "E: rät zufällig", antwort: 3, zweite: 2, fehlerRate: 1, zweiteFehlerRate: 1, waehle: (z, _v, r) => wahl(STAMM_TASTEN.filter((s) => !z.falsch.includes(s)), r) },
  L: { name: "L: langsames Kind, 12 s, nie falsch", antwort: 12, zweite: 4, fehlerRate: 0, zweiteFehlerRate: 0 },
} satisfies Record<string, Spielertyp>;

const vorigePositionen = (z: Zustand): number[] => (schwarmJetzt(z)?.positionen ?? []).slice(0, z.n);

/** Muster-Spieler: rät Ton 2 bis 4 jedes Schwarms nach „Terz aufwärts“ oder „wie der Schritt davor“ (die Melodie-Schwärme kann er) */
export const MUSTER_SPIELER: Spielertyp = {
  name: "Muster", antwort: 3, zweite: 2, fehlerRate: 1, zweiteFehlerRate: 1,
  waehle: (z, versuch, r) => {
    const sw = schwarmJetzt(z);
    const richtig = richtigerStamm(z)!;
    if (!sw || sw.art === "melodie" || z.n === 0) return richtig;
    const vor = vorigePositionen(z);
    const letzte = vor[vor.length - 1];
    const schrittDavor = vor.length >= 2 ? letzte - vor[vor.length - 2] : 2;
    const tipps = [letzte + schrittDavor, letzte + 2, letzte - 2].map((p) => stammAn(p, z.runde.schluessel));
    const frei = tipps.filter((s) => !z.falsch.includes(s));
    return frei[Math.min(versuch, frei.length - 1)] ?? zufaelligFalsch(z, r);
  },
};

/** Randspieler: nimmt aus den erlaubten Folgetönen die mit den meisten Zugängen (die wahrscheinlichste Position) */
export const RAND_SPIELER: Spielertyp = {
  name: "Rand", antwort: 3, zweite: 2, fehlerRate: 1, zweiteFehlerRate: 1,
  waehle: (z, versuch, r) => {
    const sw = schwarmJetzt(z);
    const richtig = richtigerStamm(z)!;
    if (!sw || sw.art === "melodie" || z.n === 0) return richtig;
    const { stufe, schluessel } = z.runde;
    const d = STUFEN[stufe];
    const pool = poolVon(stufe);
    const vor = vorigePositionen(z);
    const letzte = vor[vor.length - 1];
    const erlaubt = pool.filter((p) => d.schritte.includes(Math.abs(p - letzte)) && ohneTritonus(p, vor, schluessel));
    const gewicht = (p: number) => pool.filter((q) => d.schritte.includes(Math.abs(p - q))).length;
    const rangliste = [...erlaubt].sort((a, b) => gewicht(b) - gewicht(a) || a - b).map((p) => stammAn(p, schluessel)).filter((s) => !z.falsch.includes(s));
    return rangliste[Math.min(versuch, rangliste.length - 1)] ?? zufaelligFalsch(z, r);
  },
};

export interface SimErgebnis {
  ausgang: Ausgang;
  /** Sekunden Spielzeit */
  zeit: number;
  punkte: number;
  durchlaesse: number;
  kaeferGerufen: number;
  kaeferGefangen: number;
  zustand: Zustand;
}

/** Eine ganze Runde mit einem simulierten Kind durchspielen (Zeitschritt 0,1 s; jedes Element kostet 0,8 s Nachrücken) */
export function simuliere(typ: Spielertyp, stufe: Stufe, seed: number, schluessel: Schluessel = "violin", kaeferMax: number = MAX_KAEFER_SCHWAERME): SimErgebnis {
  let z = start(erzeugeRunde(stufe, schluessel, seed), kaeferMax);
  let warte = typ.antwort;
  let schluesselNote = `${z.s}:${z.n}`;
  let durchlaesse = 0;
  const DT = 0.1;
  for (let schritt = 0; schritt < 20000 && z.phase !== "ende"; schritt++) {
    const vorher = z;
    z = tick(z, DT);
    if (z.letzt?.art === "durchlass" && vorher.letzt?.nr !== z.letzt.nr) durchlaesse++;
    if (z.phase === "ende") break;
    const key = `${z.s}:${z.n}`;
    if (key !== schluesselNote) { schluesselNote = key; warte = typ.antwort; }
    if (z.phase !== "flug") continue;
    warte -= DT;
    if (warte > 0) continue;
    const versuch = z.falsch.length;
    const fehlRate = versuch === 0 ? typ.fehlerRate : typ.zweiteFehlerRate;
    // der Zufall hängt an der Note, nicht am Verlauf: Leuchtkäfer ändern die Entscheidungen bei den normalen Noten nicht
    const r = zufall(seed * 1000003 + z.normalFertig * 7919 + versuch * 104729 + (aktuelleArt(z) === "kaefer" ? 31 + z.n : 0));
    let tipp: Stamm;
    if (typ.waehle) tipp = typ.waehle(z, versuch, r);
    else tipp = r() < fehlRate ? zufaelligFalsch(z, r) : richtigerStamm(z)!;
    z = antworte(z, tipp);
    warte = typ.zweite;
  }
  return { ausgang: z.ausgang ?? "verloren", zeit: z.t, punkte: z.punkte, durchlaesse, kaeferGerufen: z.kaeferGerufen, kaeferGefangen: z.kaeferGefangen, zustand: z };
}
