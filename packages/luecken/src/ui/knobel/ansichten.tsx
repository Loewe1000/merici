// Anmeldung neuer Ansichten: Brettart, Form eines vorhandenen Bretts, Bild über Zahlenfeldern, Bild in einer Kartenanordnung, Aufdruck einer Karte.
// Jede liegt in einer eigenen Datei und wird erst geladen, wenn ein Rätsel sie braucht (default export). Die Zeilen dazu stehen in weitere-ansichten.ts.
// Regeln, Texte und Prüfung dazu meldet content/knobel/arten.ts an.
import { createElement, useEffect, useState, type ComponentType, type CSSProperties } from "react";
import type { Brett, BrettArten, Karte, KartenBild, KartenBrett, Stand, versuch, ZahlenBild, ZahlenBrett } from "../../content/knobel";
import type { BrettProps } from "./typen";

type Versuch = ReturnType<typeof versuch>;
/** Bild über den Zahlenfeldern. zahlen = Werte der Felder (null = leer), v = Versuch mit v.genau(…); onStand: Bilder dürfen selbst einstellen */
export interface ZahlenBildProps<A extends ZahlenBild["art"]> { bild: Extract<ZahlenBild, { art: A }>; brett: ZahlenBrett; zahlen: (number | null)[]; v: Versuch; onStand?: (stand: Stand, mit?: boolean) => void }
/** Bild in einer Kartenanordnung: b und h in Einheiten (1 = eine Karte), ort = Lage, gehört als style an das äußerste Element */
export interface KartenBildProps<A extends KartenBild["art"]> { bild: Extract<KartenBild, { art: A }>; b: number; h: number; ort: CSSProperties; brett: KartenBrett; v: Versuch; onStand?: (stand: Stand, mit?: boolean) => void }
export interface AufdruckProps { karte: Karte }

type Laden<P> = () => Promise<{ default: ComponentType<P> }>;
type Nachlader<P> = ComponentType<P> & { hole(): Promise<void> };

/** Komponente, die ihre Datei beim ersten Gebrauch lädt. Ist sie schon da, erscheint sie sofort (kein Flackern). */
function nachladen<P extends object>(laden: Laden<P>): Nachlader<P> {
  let da: ComponentType<P> | null = null, laeuft: Promise<void> | null = null;
  const hole = () => (laeuft ??= laden().then((datei) => { da = datei.default; }, (fehler) => { laeuft = null; throw fehler; }));
  function Nachgeladen(props: P) {
    const [fehler, setFehler] = useState<unknown>(null), [, setFertig] = useState(false);
    useEffect(() => {
      let hier = true;
      if (!da) hole().then(() => { if (hier) setFertig(true); }, (f) => { if (hier) setFehler(f ?? new Error("Ansicht fehlt")); });
      return () => { hier = false; };
    }, []);
    // die Fehlerseite des Kerns kennt „Datei fehlt nach einer neuen Fassung“ und bietet Neuladen an
    if (fehler) throw fehler;
    return da ? createElement(da, props) : null;
  }
  return Object.assign(Nachgeladen, { hole });
}

type Hoehe<B> = number | ((brett: B) => number);
interface Eintrag { Ansicht: Nachlader<never>; handy?: Hoehe<never>; verhaeltnis?: string }
const liste = new Map<string, Eintrag>();
const merke = (name: string, laden: Laden<never>, mehr: Omit<Eintrag, "Ansicht"> = {}) => {
  if (liste.has(name)) throw new Error(`Knobelbrett: Ansicht „${name}“ ist doppelt angemeldet`);
  liste.set(name, { Ansicht: nachladen(laden), ...mehr });
};

/** Neue Brettart. handy = Höhe des Bretts am iPhone hoch in px (Breite dort etwa 366), damit jedes Ziel 44 px groß bleibt */
export function brettAnsicht<A extends keyof BrettArten>(art: A, laden: Laden<BrettProps<BrettArten[A] & Brett>>, mehr: { handy: Hoehe<BrettArten[A]> }): void { merke(art, laden as never, mehr as never); }
/** Eigene Form eines vorhandenen Bretts: ersetzt dessen ganze Ansicht */
export function formAnsicht<A extends keyof BrettArten>(art: A, form: string, laden: Laden<BrettProps<BrettArten[A] & Brett>>, mehr: { handy: Hoehe<BrettArten[A]> }): void { merke(`${art}.${form}`, laden as never, mehr as never); }
/** Bild über den Zahlenfeldern. handy = Höhe nur des Bildes am iPhone (Felder, Tasten und Zettel kommen dazu). verhaeltnis („10 / 4“) = das Bild bekommt nur so viel Höhe, sonst den ganzen Platz über den Feldern */
export function zahlenBildAnsicht<A extends ZahlenBild["art"]>(art: A, laden: Laden<ZahlenBildProps<A>>, mehr: { handy: Hoehe<ZahlenBrett>; verhaeltnis?: string }): void { merke(`zahlen:${art}`, laden as never, mehr as never); }
/** Bild in einer Kartenanordnung */
export function kartenBildAnsicht<A extends KartenBild["art"]>(art: A, laden: Laden<KartenBildProps<A>>): void { merke(`karten:${art}`, laden as never); }
/** Aufdruck einer Karte mit form: "…"; die Karte bekommt die Klasse knb-<form> */
export function aufdruckAnsicht(form: NonNullable<Karte["form"]>, laden: Laden<AufdruckProps>): void { merke(`aufdruck:${form}`, laden as never); }

const formName = (brett: Brett): string => `${brett.art}.${(brett as { form?: string }).form ?? ""}`;
/** eigene Ansicht eines Bretts (neue Art oder neue Form); undefined = eines der fünf Grundbretter */
export const eigeneAnsicht = (brett: Brett): ComponentType<BrettProps<Brett>> | undefined => (liste.get(formName(brett)) ?? liste.get(brett.art))?.Ansicht as never;
export const eigenesBild = (von: "zahlen" | "karten", art: string): { Bild: ComponentType<never>; verhaeltnis?: string } | undefined => { const e = liste.get(`${von}:${art}`); return e && { Bild: e.Ansicht, verhaeltnis: e.verhaeltnis }; };
export const eigenerAufdruck = (form: string | undefined): ComponentType<AufdruckProps> | undefined => (form ? (liste.get(`aufdruck:${form}`)?.Ansicht as never) : undefined);

const px = (eintrag: Eintrag | undefined, brett: Brett): number | undefined => (typeof eintrag?.handy === "function" ? eintrag.handy(brett as never) : eintrag?.handy);
/** angemeldete Höhe des ganzen Bretts am Handy in px */
export const handyHoehe = (brett: Brett): number | undefined => px(liste.get(formName(brett)) ?? liste.get(brett.art), brett);
/** angemeldete Höhe des Bildes über Zahlenfeldern */
export const bildHoehe = (brett: Brett): number | undefined => (brett.art === "zahlen" && brett.bild ? px(liste.get(`zahlen:${brett.bild.art}`), brett) : undefined);

/** Namen aller angemeldeten Ansichten: „figur“, „faerben.torte“, „zahlen:balken“, „karten:waage“, „aufdruck:gewicht“ (Tests) */
export const ansichtsNamen = (): string[] => [...liste.keys()];

/** alles laden, was dieses Brett braucht (beim Öffnen der Aufgabe; Tests warten darauf) */
export function ladeAnsichten(brett: Brett): Promise<unknown> {
  const namen = [formName(brett), brett.art, ...(brett.art === "zahlen" && brett.bild ? [`zahlen:${brett.bild.art}`] : []), ...(brett.art === "karten" ? [...brett.teile.flatMap((t) => (t.k === "bild" ? [`karten:${t.bild.art}`] : [])), ...brett.karten.map((k) => `aufdruck:${k.form ?? ""}`)] : [])];
  return Promise.all([...new Set(namen)].map((name) => liste.get(name)?.Ansicht.hole()));
}
