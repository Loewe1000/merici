// Gemeinsame Bauteile der Unterkapitel von es6-1: Katalogeintrag, Verbformen und Rückmeldungen zu Verbformen.
import type { Aufgabe, FalschWort, Format } from "@app/src/content/sprache/aufgaben";
import type { Kopf } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { zufall, type Zufall } from "@app/src/content/sprache/zufall";

export type Stufe = 1 | 2 | 3;
export const STATION = "Artikel, ser und Verben auf -ar";

export type KopfBau = (auftrag: string, tipps: readonly [string, string, string], erklaerung: string, titel?: string) => Kopf;

export function eintrag(
  id: string,
  format: Format,
  ort: string,
  titel: string,
  beschreibung: string,
  stufen: readonly [string, string, string],
  bau: (rng: Zufall, stufe: Stufe, kopf: KopfBau) => Aufgabe,
): Katalogeintrag {
  return {
    id, format, ort, station: STATION, kompetenz: ort, titel, beschreibung,
    stufen: { 1: stufen[0], 2: stufen[1], 3: stufen[2] },
    generator: (seed, stufe) =>
      bau(zufall(seed * 3 + stufe), stufe as Stufe, (auftrag, tipps, erklaerung, t) => ({
        id, seed, station: STATION, kompetenz: ort, titel: t ?? titel, auftrag, tipps, erklaerung,
      })),
  };
}

/** Steht die Lücke am Anfang eines Satzes (dann beginnt die Form groß)? */
export const amSatzanfang = (text: string) => /(B: |[.?!] )[¿¡]?___|[¿¡]___/.test(text);

/** Satz in einer Rückmeldung zitieren: ohne seinen Schlusspunkt, sonst steht „….“. */
export const ohnePunkt = (text: string) => text.replace(/\.$/, "");

/** Falsche Eingaben ohne Doppelte und ohne alles, was als richtig gilt */
export function falschListe(loesungen: readonly string[], liste: readonly FalschWort[]): FalschWort[] {
  const gesehen = new Set(loesungen.map((l) => l.toLowerCase()));
  return liste.filter((f) => {
    const k = f.eingabe.toLowerCase();
    if (gesehen.has(k)) return false;
    gesehen.add(k);
    return true;
  });
}

// ------------------------------------------------------------ Personen und Formen

/** 0 yo, 1 tú, 2 él/ella, 3 nosotros, 4 vosotros, 5 ellos */
export type Person = 0 | 1 | 2 | 3 | 4 | 5;
export const PERSONEN: readonly Person[] = [0, 1, 2, 3, 4, 5];

export const PRONOMEN: readonly (readonly string[])[] = [["Yo"], ["Tú"], ["Él", "Ella"], ["Nosotros", "Nosotras"], ["Vosotros", "Vosotras"], ["Ellos", "Ellas"]];
export const WIE: readonly string[] = ["yo (ich)", "tú (du)", "él oder ella (er oder sie)", "nosotros (wir)", "vosotros (ihr)", "ellos oder ellas (sie, Mehrzahl)"];
export const DEUTSCH: readonly string[] = ["ich", "du", "er oder sie", "wir", "ihr", "sie (Mehrzahl)"];

export const SER: readonly string[] = ["soy", "eres", "es", "somos", "sois", "son"];
const ESTAR = ["estoy", "estás", "está", "estamos", "estáis", "están"];

export const istMehrzahl = (p: Person) => p >= 3;
export const fehlerPerson = (soll: Person, ist: Person) => (istMehrzahl(soll) === istMehrzahl(ist) ? "person-verwechselt" : "einzahl-mehrzahl");

export const TAGS_FORMEN: Readonly<Record<string, string>> = {
  "person-verwechselt": "Falsche Person beim Verb",
  "einzahl-mehrzahl": "Einzahl und Mehrzahl verwechselt",
  "estar-statt-ser": "estar statt ser",
  "grundform-statt-form": "Grundform statt Personalform",
  "endung-von-er": "Endung mit e bei Verb auf -ar",
  "pronomen-doppelt": "Pronomen doppelt geschrieben",
};

/** Rückmeldung zu einer Form, die zu einer anderen Person gehört */
export function hinweisForm(form: string, ist: Person, soll: Person): string {
  return istMehrzahl(soll) === istMehrzahl(ist)
    ? `„${form}“ passt zu ${WIE[ist]}. Überlege noch einmal, wer hier gemeint ist.`
    : `„${form}“ passt zu ${WIE[ist]}. Prüfe, ob eine Person gemeint ist oder mehrere.`;
}

export function falschSer(soll: Person): FalschWort[] {
  return falschListe([SER[soll]], [
    ...PERSONEN.filter((p) => p !== soll).map((p) => ({ eingabe: SER[p], fehlercode: fehlerPerson(soll, p), hinweis: hinweisForm(SER[p], p, soll) })),
    ...ESTAR.map((e) => ({ eingabe: e, fehlercode: "estar-statt-ser", hinweis: "Das ist eine Form von estar. Hier brauchst du das Verb ser." })),
    { eingabe: "ser", fehlercode: "grundform-statt-form", hinweis: "Das ist die Grundform. Setze die Form ein, die zur Person im Satz passt." },
  ]);
}

export const AR_ENDUNGEN: readonly string[] = ["o", "as", "a", "amos", "áis", "an"];
export const form = (infinitiv: string, p: Person) => infinitiv.slice(0, -2) + AR_ENDUNGEN[p];
const ER_ENDUNGEN = ["", "es", "e", "emos", "éis", "en"];

/** Falsche Eingaben zu einer Form eines Verbs auf -ar; `vor` steht vor jeder Eingabe (z. B. „no “) */
export function falschAr(infinitiv: string, soll: Person, vor = ""): FalschWort[] {
  const stamm = infinitiv.slice(0, -2);
  return falschListe([vor + form(infinitiv, soll)], [
    ...PERSONEN.filter((p) => p !== soll).map((p) => ({ eingabe: vor + form(infinitiv, p), fehlercode: fehlerPerson(soll, p), hinweis: hinweisForm(form(infinitiv, p), p, soll) })),
    ...PERSONEN.filter((p) => p > 0).map((p) => ({ eingabe: vor + stamm + ER_ENDUNGEN[p], fehlercode: "endung-von-er", hinweis: soll === 0 ? "Überlege, welche Endung bei ich jedes regelmäßige Verb hat." : `Ein Verb auf -ar behält meist das a in der Endung. Prüfe die Endung von ${infinitiv}.` })),
    { eingabe: vor + infinitiv, fehlercode: "grundform-statt-form", hinweis: "Das ist die Grundform. Tausche die Endung -ar passend zur Person aus." },
  ]);
}
