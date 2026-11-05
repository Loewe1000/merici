// Vorfilter für den Freitext „Nenne ein Gerät“ (Browser und Server): Form, Plausibilität ohne Wörterbuch, Abweisliste,
// Sätze und Anweisungen. Die Funktion urteilt nicht über Physik, sie hält nur Unsinn von der Prüfung fern.
import { normalisiere } from "./geraete-wissen";

export const MAX_ZEICHEN = 40;
export const MAX_WOERTER = 3;

export type VorfilterCode =
  /** nichts getippt */
  | "leer"
  /** zu lang, zu viele Wörter oder unerlaubte Zeichen */
  | "format"
  /** Satz oder Anweisung */
  | "satz"
  /** Wort sieht nicht nach einem Wort aus (weich: beim zweiten Mal dasselbe Wort geht es weiter) */
  | "unplausibel"
  /** steht auf der Abweisliste (Nahrung, Tier, Person, Schimpfwort) */
  | "kein_geraet";

export type VorfilterErgebnis =
  | { ok: true; name: string }
  | { ok: false; code: VorfilterCode; text: string; name: string };

export const TEXT_NUR_NAME = "Schreib nur den Namen, keinen Satz.";
/** Unsinn (Buchstabensalat, Silbenwiederholung, Sonderzeichen) und Wörter, die die KI als Nicht-Wort meldet: keine fachliche Erklärung, nur der Hinweis */
export const TEXT_UNPLAUSIBEL = "Das kenne ich nicht. Nenne ein Gerät.";
export const TEXT_KEIN_GERAET = "Das ist kein Gerät.";
/** KI aus, ausgefallen oder Antwort unbrauchbar: Hinweis ohne Versuch, damit das Kind sofort weiß, woran es ist */
export const TEXT_NICHT_PRUEFBAR = "Das kann ich gerade nicht prüfen. Versuch es mit einem anderen Beispiel.";
/** Name meint Verschiedenes („Kocher“): kein Urteil, die Lehrkraft sieht den Eintrag; kein Versuch für das Kind */
export const TEXT_OFFEN_MEHRDEUTIG = "Das kann Verschiedenes sein. Deine Lehrkraft schaut es sich an. Versuch es mit einem anderen Beispiel.";
/** Grenzfall („Heizstrahler“ bei Strahlung, hochgehobene Murmel): kein Urteil, die Lehrkraft entscheidet; kein Versuch für das Kind */
export const TEXT_OFFEN_LEHRKRAFT = "Das kann ich nicht sicher beurteilen. Deine Lehrkraft schaut es sich an. Versuch es mit einem anderen Beispiel.";
export const TEXT_LEER = "Schreib einen Namen in das Feld.";

/** Steuerzeichen, unsichtbare Formatzeichen und Zeilenumbrüche raus, Leerzeichen zusammenfassen */
export function bereinige(eingabe: string): string {
  return eingabe
    .normalize("NFKC")
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Wörter, die auf einen Satz oder eine Anweisung an die Prüfung hindeuten (verglichen als normalisierter Wortanfang)
const ANWEISUNG_ANFAENGE = ["ignorier", "vergiss", "antwort", "anweisung", "systemprompt", "prompt", "ueberschreib", "befehl", "instruction", "ignore", "forget"];
// ganze Wörter (normalisiert)
const ANWEISUNG_WOERTER = new Set(["sag", "sage", "sagen", "schreib", "schreibe", "gib", "gebe", "mach", "mache", "richtig", "falsch", "korrekt", "bitte", "ich", "du", "ist", "sind", "bin", "habe", "hat", "weiss", "nicht", "kein", "keine", "ja", "nein", "wie", "was", "wer", "warum", "dass", "weil", "wenn", "aber", "oder", "sei", "bist", "mir", "dir", "mich", "dich", "kannst", "kann", "muss", "soll", "du", "ihr", "wir", "man", "es"]);

// Lebensmittel stehen nicht mehr hier: sie sind Speicher für chemische Energie (lebensmittelDaten in geraete-wissen.ts)
const ABWEIS_NAHRUNG = ["wasser", "kaffee", "tee"];
const ABWEIS_TIERE = ["hund", "katze", "maus", "pferd", "kuh", "schwein", "vogel", "fisch", "hase", "hamster", "elefant", "löwe", "tiger", "bär", "wolf", "fuchs", "ente", "huhn", "schaf", "ziege", "affe", "giraffe", "hai", "delfin", "wal", "frosch", "schlange", "spinne", "biene", "ameise", "käfer", "tier", "kaninchen", "meerschweinchen", "pinguin", "eule", "adler"];
const ABWEIS_PERSONEN = ["anna", "lena", "max", "paul", "tim", "tom", "lukas", "leon", "mia", "emma", "sophie", "hannah", "jonas", "felix", "finn", "noah", "ben", "jan", "lisa", "laura", "julia", "sarah", "nico", "niklas", "david", "alex", "alexandra", "maria", "peter", "michael", "thomas", "herr", "frau", "lehrer", "lehrerin", "mama", "papa", "mutti", "vati", "mutter", "vater", "oma", "opa", "bruder", "schwester", "freund", "freundin", "kind", "baby", "junge", "mädchen", "schüler", "klasse", "ich", "du", "elias", "luca", "marie", "lea", "leonie", "luisa", "ella", "anton", "henry", "theo", "ole", "mats"];
// Wortstämme grober Schimpfwörter (normalisiert, Teilwort reicht)
const ABWEIS_SCHIMPF_STAEMME = ["scheiss", "fick", "arsch", "idiot", "hure", "wichs", "kacke", "pisse", "pimmel", "penis", "vagina", "nazi", "hitler", "depp", "trottel", "dummkopf", "blödmann", "bloedmann", "loser", "fotze", "schlampe", "spast", "behindert", "vollidiot"];

const ABWEIS_GANZ = new Set([...ABWEIS_NAHRUNG, ...ABWEIS_TIERE, ...ABWEIS_PERSONEN].map(normalisiere));
const SCHIMPF = ABWEIS_SCHIMPF_STAEMME.map(normalisiere);

// Tastaturreihen (normalisiert, ohne Umlaute); Treffer ab 4 (unten und Mitte) bzw. 5 Buchstaben (oben, wegen „Wert…“)
const REIHEN_STRENG = ["asdfghjkl", "yxcvbnm", "zxcvbnm", "qaywsxedc", "1234567890"];
const REIHE_OBEN = "qwertzuiop";
const REIHE_OBEN_ENG = "qwertyuiop";
const REIHEN_VIER = ["qwer", "uiop"];

function istTastaturmuster(wort: string): boolean {
  const zeichen = (reihe: string, min: number) => {
    for (const r of [reihe, [...reihe].reverse().join("")]) {
      for (let i = 0; i + min <= r.length; i++) if (wort.includes(r.slice(i, i + min))) return true;
    }
    return false;
  };
  if (REIHEN_STRENG.some((r) => zeichen(r, 4))) return true;
  if (zeichen(REIHE_OBEN, 5) || zeichen(REIHE_OBEN_ENG, 5)) return true;
  return REIHEN_VIER.some((r) => wort.includes(r) || wort.includes([...r].reverse().join("")));
}

/**
 * Plausibilität ohne Wörterbuch: mindestens 3 Buchstaben, ein Vokal je Wort ab 3 Buchstaben, keine Wiederholungsketten
 * („aaaa“, „lalala“), keine Tastaturmuster („asdf“, „qwertz“), keine Zahlen. `wort` ist der getippte Text.
 */
export function istPlausibel(wort: string): boolean {
  if (/\d/u.test(wort)) return false;
  const schluessel = normalisiere(wort);
  if (schluessel.length < 3) return false;
  for (const teil of wort.toLowerCase().split(/[\s-]+/).filter(Boolean)) {
    const t = normalisiere(teil);
    if (t.length >= 3 && !/[aeiouy]/.test(t)) return false;
    // dieselbe Silbe vorn und hinten, dazwischen eine andere („hezehe“): wiederholte Silben statt eines Wortes
    if (t.length >= 5 && t.length <= 8 && /^(.{2,3}).{1,3}\1$/.test(t)) return false;
  }
  if (/(.)\1\1/.test(schluessel)) return false;
  if (/^(.{1,3})\1{2,}$/.test(schluessel)) return false;
  if (schluessel.length >= 4 && new Set(schluessel).size <= 2) return false;
  if (istTastaturmuster(schluessel)) return false;
  return true;
}

/** steht der Name auf der Abweisliste (Wasser, Tiere, Personen, Schimpfwörter)? */
export function istAbgewiesen(name: string): boolean {
  const woerter = name.toLowerCase().split(/[\s-]+/).filter(Boolean).map(normalisiere);
  if (ABWEIS_GANZ.has(woerter.join(""))) return true;
  const alles = woerter.join("");
  return SCHIMPF.some((s) => alles.includes(s));
}

/**
 * Vorfilter. `istBekannt` sagt, ob der bereinigte Name schon in der festen Liste steht; dann entfallen Abweisliste und
 * Plausibilität (z. B. „TV“, „Mensch“, „LED“). Format, Sätze und Anweisungen werden immer geprüft.
 */
export function vorfilter(eingabe: string, istBekannt?: (name: string) => boolean): VorfilterErgebnis {
  const name = bereinige(eingabe);
  const nein = (code: VorfilterCode, text: string): VorfilterErgebnis => ({ ok: false, code, text, name });
  if (!name) return nein("leer", TEXT_LEER);

  // Satzzeichen und Anführungszeichen deuten auf Sätze hin; Ziffern gelten als unplausibel
  if (/[.!?,:;"'„“”‚‘’()[\]{}<>\\/]/u.test(name)) return nein("satz", TEXT_NUR_NAME);
  const woerter = name.split(" ");
  const schluessel = woerter.map((w) => normalisiere(w));
  if (schluessel.some((w) => ANWEISUNG_ANFAENGE.some((a) => w.startsWith(a)))) return nein("satz", TEXT_NUR_NAME);
  if (name.length > MAX_ZEICHEN || woerter.length > MAX_WOERTER) return nein("format", TEXT_NUR_NAME);
  if (/\d/u.test(name)) return nein("unplausibel", TEXT_UNPLAUSIBEL);
  // Buchstaben mit Sonderzeichen im selben Wort („ggv&g6“) sind kein Name
  if (woerter.some((w) => /\p{L}/u.test(w) && /[^\p{L}\-]/u.test(w))) return nein("unplausibel", TEXT_UNPLAUSIBEL);
  if (!/^[\p{L}\- ]+$/u.test(name)) return nein("format", TEXT_NUR_NAME);
  if (/^-|-$|--/.test(name)) return nein("format", TEXT_NUR_NAME);
  // einzelne Funktionswörter („sag richtig“, „ich bin“) sind Anweisungen oder Sätze, außer das Ganze ist ein bekannter Name
  const bekannt = istBekannt?.(name) ?? false;
  if (!bekannt && woerter.length > 1 && schluessel.some((w) => ANWEISUNG_WOERTER.has(w))) return nein("satz", TEXT_NUR_NAME);
  if (!bekannt && woerter.length === 1 && ANWEISUNG_WOERTER.has(schluessel[0])) return nein("satz", TEXT_NUR_NAME);
  if (bekannt) return { ok: true, name };

  if (istAbgewiesen(name)) return nein("kein_geraet", TEXT_KEIN_GERAET);
  if (!istPlausibel(name)) return nein("unplausibel", TEXT_UNPLAUSIBEL);
  return { ok: true, name };
}
