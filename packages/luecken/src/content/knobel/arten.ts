// Anmeldung neuer Brettarten, Formen und Bilder (nur Regeln und Texte, ohne React). Der gemeinsame Code kennt fünf Bretter selbst; jede andere
// Art beantwortet hier alle Fragen: leer, passt der Stand, was fehlt, Text, Nachbarstände, Mängel. So kommen sich Autoren nicht in die Quere:
// eine eigene Datei je Art (art-figur.ts), dazu EINE Zeile in weitere.ts. Die Ansicht dazu: ui/knobel/ansichten.tsx.
// Alles läuft auch auf dem Server (Melden, MCP, Beispielprotokolle): keine Oberfläche, kein Zufall.
import type { Brett, BrettArten, KartenBild, KartenBrett, Stand, StandArten, ZahlenBild, ZahlenBrett } from "./typen";
import type { Versuch } from "./regeln";

export interface BrettArt<B, S> {
  /** Anfangsstand; „Leeren“ führt hierher zurück */
  leer(brett: B): S;
  /** Sieht der Wert so aus wie ein Stand dieser Art? Ohne Brett, streng und mit Obergrenzen: hier kommt auch an, was ein Browser an den Server meldet. */
  istStand(wert: Record<string, unknown>): boolean;
  /** Passt der Stand zu genau diesem Brett (Pause, Protokoll)? istStand gilt dann schon. */
  passt(brett: B, stand: S): boolean;
  /** Was fehlt, bevor sich Prüfen lohnt? null = vollständig. Zählt nie als Fehlversuch. */
  fehlt(brett: B, stand: S): string | null;
  /** Brett in Worten, ohne Lösung (MCP, Melden) */
  brettText(brett: B): string;
  /** Versuch als kurzer Text (Protokoll, Häufige Fehler) */
  standText(brett: B, stand: S): string;
  /** Stände, die einen Zug neben der Musterlösung liegen (Beispielprotokolle, Tests) */
  nachbarn(brett: B, loesung: S): S[];
  /** Stücke des Stands für „Welche Lösung ist dem Brett am nächsten?“ (tippJeLoesung): gezählt werden gemeinsame, Reihenfolge egal */
  teile?(stand: S): readonly (string | number)[];
  /** Verrät dieser Tipp die ganze Lösung? fehlt = nie */
  verraet?(brett: B, loesung: S, tipp: string): boolean;
  /** Mängel des Bretts selbst (Selbsttest): Sätze; leer = in Ordnung */
  maengel?(brett: B, loesung: S): string[];
  /** Antworten für Regeln, die es schon gibt: v.zahl, v.text, v.punkte … (alles andere bleibt leer) */
  versuch?(brett: B, stand: S): Partial<Pick<Versuch, "text" | "wert" | "genau" | "plaetze" | "punkte" | "zahl">>;
}

/** Eigene Form eines vorhandenen Bretts: nur angeben, was anders ist als beim Grundbrett. undefined = wie das Grundbrett */
export interface BrettForm<B, S> {
  leer?(brett: B): S;
  /** zusätzliche Bedingung an den Stand */
  passt?(brett: B, stand: S): boolean;
  fehlt?(brett: B, stand: S): string | null | undefined;
  brettText?(brett: B): string | undefined;
  standText?(brett: B, stand: S): string | undefined;
  maengel?(brett: B, loesung: S): string[];
}

type StandZu<A> = A extends keyof StandArten ? StandArten[A] : never;
type FormVon<A extends keyof BrettArten> = BrettArten[A] extends { form?: infer F } ? NonNullable<F> & string : never;

const arten = new Map<string, BrettArt<never, never>>();
const formen = new Map<string, BrettForm<never, never>>();
const kartenBilder = new Map<string, (bild: never, brett: KartenBrett) => string>();
const zahlenBilder = new Map<string, (bild: never, brett: ZahlenBrett) => string>();

const einmal = <T>(liste: Map<string, T>, name: string, was: string, wert: T) => {
  if (liste.has(name)) throw new Error(`Knobelbrett: ${was} „${name}“ ist doppelt angemeldet`);
  liste.set(name, wert);
};

/** Neue Brettart anmelden: knobelArt("figur", { … }) */
export function knobelArt<A extends keyof BrettArten>(art: A, def: BrettArt<BrettArten[A], StandZu<A>>): void { einmal(arten, art, "Brettart", def as unknown as BrettArt<never, never>); }
/** Neue Form eines vorhandenen Bretts anmelden: knobelForm("faerben", "schuesse", { … }) */
export function knobelForm<A extends keyof BrettArten>(art: A, form: FormVon<A>, def: BrettForm<BrettArten[A], StandZu<A>>): void { einmal(formen, `${art}.${form}`, "Form", def as unknown as BrettForm<never, never>); }
/** Text zu einem neuen Bild in einer Kartenanordnung; steht in der Textfassung hinter den Plätzen */
export function knobelKartenBild<A extends KartenBild["art"]>(art: A, text: (bild: Extract<KartenBild, { art: A }>, brett: KartenBrett) => string): void { einmal(kartenBilder, art, "Kartenbild", text as never); }
/** Text zu einem neuen Bild über den Zahlenfeldern; steht in der Textfassung hinter den Feldern */
export function knobelZahlenBild<A extends ZahlenBild["art"]>(art: A, text: (bild: Extract<ZahlenBild, { art: A }>, brett: ZahlenBrett) => string): void { einmal(zahlenBilder, art, "Zahlenbild", text as never); }

/** angemeldete Art; null = eines der fünf Grundbretter */
export const eigeneArt = (art: string): BrettArt<Brett, Stand> | null => (arten.get(art) as unknown as BrettArt<Brett, Stand> | undefined) ?? null;
export const eigeneForm = (brett: Brett): BrettForm<Brett, Stand> | null => {
  const form = (brett as { form?: string }).form;
  return form === undefined ? null : (formen.get(`${brett.art}.${form}`) as unknown as BrettForm<Brett, Stand> | undefined) ?? null;
};
export const eigenesKartenBild = (bild: KartenBild, brett: KartenBrett): string | null => kartenBilder.get(bild.art)?.(bild as never, brett) ?? null;
export const eigenesZahlenBild = (bild: ZahlenBild, brett: ZahlenBrett): string | null => zahlenBilder.get(bild.art)?.(bild as never, brett) ?? null;
/** alle angemeldeten Arten und Formen (Tests) */
export const angemeldet = () => ({ arten: [...arten.keys()], formen: [...formen.keys()], kartenBilder: [...kartenBilder.keys()], zahlenBilder: [...zahlenBilder.keys()] });
