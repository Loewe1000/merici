// Hilfen für die Übungen von Physik Jahrgang 5 (phy5-magnete.ts, phy5-strom.ts, phy5-optik.ts): Block aus drei Stufen, Sortierkörbe,
// Auswahl mit Gründen, Magnete, Schatten-Szene und „Erst vermuten, dann beobachten“. Alles rein qualitativ (Katalog 5/6: keine Formeln).
import type { Content, ElektromagnetGap, ElektromagnetRegler, ElektromagnetSzene, MagnetGap, MagnetStab, MondGap, OptikbankGap, OptikbankRegler, OptikbankSzene, SchattenGap, SchattenSzene, Step } from "../types";
import type { Rng } from "../types";
import { vorhersageSchritte, type VorhersageSpec } from "@schule/luecken/src/content/vorhersage";
import { ordnen, step, wahl, zuordnen, type Falsch } from "../physik/formatkit";
import { aus, block, pick, sample, shuffled, type Gen } from "./phy11-util";

export { aus, block, ordnen, pick, sample, shuffled, step, wahl, zuordnen, type Falsch, type Gen };

/** Aufgabe aus Einleitung und Schritten */
export const aufgabe = (intro: string | null, steps: Step[], context?: string): Gen => ({ ...(intro ? { intro: [{ t: "text" as const, parts: [intro] }] } : {}), steps, ...(context ? { context } : {}) });

export const text = (s: string): Content => ({ t: "text", parts: [s] });

// ---------------------------------------------------------------------------
// Sortierkörbe

export interface KorbKarte { text: string; korb: number }

/** Rückmeldung zu einer falsch einsortierten Karte: fester Satz oder Satz je gewähltem (falschem) Korb: (Name des gewählten Korbs, Name des richtigen Korbs) */
export type KorbFehler = string | ((gewaehlterKorb: string, richtigerKorb: string) => string);

/** Zusatztexte je Kartentext: `next` („So kommst du weiter“, ein anderer Satz als die Rückmeldung), `short` (Zeile im Lösungsweg nach dem 2. Versuch) */
export interface KorbHilfe { next?: Record<string, string>; short?: Record<string, KorbFehler> }

/**
 * Sortierkörbe: n Karten aus dem Vorrat (aus jedem Korb mindestens eine), Reihenfolge gemischt. fehler: typische Fehlzuordnung je Kartentext
 * („Alufolie“ → Korb 0: „Aluminium ist ein Metall, wird aber nicht angezogen.“), fest oder je gewähltem Korb. Karten ohne Eintrag bekommen eine
 * Standard-Denkfrage mit Kartentext und gewähltem Korb („Prüfe „Lagerfeuer“ noch einmal. Passt das wirklich zu „wird beleuchtet“?“) und eine kurze
 * Zeile für den Lösungsweg; so gibt es für jede falsche Karte eine Rückmeldung, die zum gewählten Korb passt. hilfe: `next` und `short` je Kartentext.
 */
export function koerbe(rng: Rng, namen: string[], vorrat: readonly KorbKarte[], n: number, fehler: Record<string, KorbFehler> = {}, hilfe: KorbHilfe = {}): Extract<Content, { t: "match" }> {
  const proKorb = namen.map((_, k) => shuffled(rng, vorrat.filter((c) => c.korb === k)));
  const gewaehlt: KorbKarte[] = proKorb.map((liste) => liste[0]!).filter(Boolean);
  const rest = shuffled(rng, proKorb.flatMap((liste) => liste.slice(1)));
  while (gewaehlt.length < n && rest.length) gewaehlt.push(rest.shift()!);
  const karten = shuffled(rng, gewaehlt);
  const mistakes = karten.flatMap((c, left) => {
    const msg = fehler[c.text];
    const naechster = hilfe.next?.[c.text];
    const kurz = hilfe.short?.[c.text];
    return namen.map((_, right) => right).filter((right) => right !== c.korb).map((right) => {
      const gewahlt = namen[right]!;
      const richtiger = namen[c.korb]!;
      const message = msg ? (typeof msg === "function" ? msg(gewahlt, richtiger) : msg) : `Prüfe „${c.text}“ noch einmal. Passt das wirklich zu „${gewahlt}“?`;
      // ohne eigene Rückmeldung wäre die Frage im Lösungsweg zu dünn: dann eine kurze Zeile; mit eigener Rückmeldung bleibt es dabei, außer `short` ist angegeben
      const short = kurz ? (typeof kurz === "function" ? kurz(gewahlt, richtiger) : kurz) : msg ? undefined : `„${c.text}“ passt nicht zu „${gewahlt}“.`;
      return { left, right, message, ...(naechster ? { next: naechster } : {}), ...(short ? { short } : {}) };
    });
  });
  return { t: "match", layout: "bins", left: karten.map((c) => c.text), right: namen, answer: karten.map((c) => c.korb), ...(mistakes.length ? { mistakes } : {}) };
}

// ---------------------------------------------------------------------------
// Magnete

export const magnet = (nordLinks: boolean, fest = false): MagnetStab => ({ nordLinks, ...(fest ? { fest } : {}) });
export const magnetGap = (g: Omit<MagnetGap, "gap">): Content => ({ t: "magnete", draw: { gap: "magnete", ...g } });
export const magnetBild = (magnete: MagnetStab[], extra: { form?: MagnetGap["form"]; ohnePole?: boolean; caption?: string } = {}): Content => ({ t: "magnete", magnete, ...extra });

// ---------------------------------------------------------------------------
// Schatten

export const schattenGap = (g: Omit<SchattenGap, "gap">): Content => ({ t: "schatten", draw: { gap: "schatten", ...g } });
export const schattenBild = (szene: SchattenSzene, zeigen = true, caption?: string): Content => ({ t: "schatten", szene, zeigen, ...(caption ? { caption } : {}) });

// ---------------------------------------------------------------------------
// Mondphasen

export const mondGap = (g: Omit<MondGap, "gap">): Content => ({ t: "mond", draw: { gap: "mond", ...g } });
/** Draufsicht mit dem Mond auf Stellung 0 bis 7 */
export const mondBahn = (stellung: number, sonne?: "links" | "rechts", caption?: string): Content => ({ t: "mond", stellung, ansicht: "bahn", ...(sonne ? { sonne } : {}), ...(caption ? { caption } : {}) });
/** Draufsicht und Ansicht von der Erde aus */
export const mondBeides = (stellung: number, sonne?: "links" | "rechts", caption?: string): Content => ({ t: "mond", stellung, ansicht: "beides", ...(sonne ? { sonne } : {}), ...(caption ? { caption } : {}) });
/** nur das Phasenbild (Mond von der Erde aus), z. B. als Bildkarte */
export const mondPhase = (stellung: number): Content => ({ t: "mond", stellung, ansicht: "phase" });

// ---------------------------------------------------------------------------
// Optikbank

export const optikbankGap = (g: Omit<OptikbankGap, "gap" | "modus">): Content => ({ t: "optikbank", draw: { gap: "optikbank", modus: "einstellen", ...g } });
/** Versuch zum Ausprobieren (regler leer = nur Bild der Ausgangslage) */
export const optikbankBild = (szene: OptikbankSzene, regler: OptikbankRegler[] = [], extra: { folgt?: boolean; stumm?: boolean; caption?: string } = {}): Content => ({ t: "optikbank", szene, regler, ...extra });

/** Reihenfolge-Aufgabe, deren Kärtchen nie schon richtig liegen */
export function ordnenGemischt(rng: Rng, inReihenfolge: string[], direction: string): ReturnType<typeof ordnen> {
  for (let i = 0; i < 30; i++) {
    const o = ordnen(rng, inReihenfolge, direction);
    if (o.answer.some((a, k) => a !== k)) return o;
  }
  const o = ordnen(rng, inReihenfolge, direction);
  return { ...o, items: [...inReihenfolge].reverse(), answer: inReihenfolge.map((_, k) => inReihenfolge.length - 1 - k) };
}

// ---------------------------------------------------------------------------
// Elektromagnet

/** Lücke „einstellen“ (mindestens n Büroklammern oder ausschalten) */
export const elektromagnetGap = (g: Omit<ElektromagnetGap, "gap" | "modus">): Content => ({ t: "elektromagnet", draw: { gap: "elektromagnet", modus: "einstellen", ...g } });
/** Lücke „ablesen“: Zahl der hängenden Büroklammern angeben */
export const elektromagnetAblesen = (szene: ElektromagnetSzene): Content => ({ t: "elektromagnet", draw: { gap: "elektromagnet", modus: "ablesen", szene } });
/** Versuch zum Ausprobieren (regler leer = nur Bild der Ausgangslage) */
export const elektromagnetBild = (szene: ElektromagnetSzene, regler: ElektromagnetRegler[] = [], caption?: string): Content => ({ t: "elektromagnet", szene, regler, ...(caption ? { caption } : {}) });

// ---------------------------------------------------------------------------
// Erst vermuten, dann beobachten

export { vorhersageSchritte, type VorhersageSpec };

// ---------------------------------------------------------------------------
// Wer hat recht? (Klassenchat)

const NAMEN_F = ["Mia", "Lea", "Emma", "Lina", "Hanna", "Ida", "Nele", "Zoe", "Ella", "Maja"];
const NAMEN_M = ["Ben", "Tim", "Finn", "Paul", "Noah", "Luis", "Emil", "Theo", "Ole", "Jonas"];

/** Sprechblase im Klassenchat: fetter Vorname, danach die Aussage */
export const bubble = (name: string, say: string): Content => ({ t: "text", bubble: true, parts: [{ bold: `${name}:` }, ` ${say}`] });

export function zweiNamen(rng: Rng): [string, string] {
  const a = pick(rng, rng() < 0.5 ? NAMEN_F : NAMEN_M);
  return [a, pick(rng, [...NAMEN_F, ...NAMEN_M].filter((n) => n !== a && n[0] !== a[0]))];
}
export const einName = (rng: Rng): string => pick(rng, [...NAMEN_F, ...NAMEN_M]);

export interface RechtFall {
  thema: string;
  richtig: string;
  falsch: string;
  /** richtiger Grund und falsche Gründe (mit Rückmeldung) */
  grund: string;
  falscheGruende: Falsch[];
  /** Rückmeldung, wenn das Kind dem falschen Kind recht gibt */
  irrtum: string;
  /** Tipp zu „Wer hat recht?“ (Denkanstoß als Frage, ohne Ergebnis); ohne Angabe ein allgemeiner Prüfauftrag */
  hint?: string;
  /** Tipp zur Wahl des Grundes (Denkanstoß als Frage); ohne Angabe ein allgemeiner Prüfauftrag */
  grundHint?: string;
}

/** zwei Schritte: wer hat recht, dann warum */
export function werHatRecht(rng: Rng, fall: RechtFall): Step[] {
  const [a, b] = zweiNamen(rng);
  const richtigZuerst = rng() < 0.5;
  const [sa, sb] = richtigZuerst ? [fall.richtig, fall.falsch] : [fall.falsch, fall.richtig];
  const recht = richtigZuerst ? 0 : 1;
  return [
    step("Tippe an, wer recht hat.", [text(`Thema im Klassenchat: ${fall.thema}`), bubble(a, sa), bubble(b, sb),
      { t: "choice", options: [`${a} hat recht`, `${b} hat recht`], answer: [recht], mistakes: [{ option: 1 - recht, message: fall.irrtum, tag: "Irrtum", code: "phy5.recht-irrtum" }] }],
      fall.hint ?? "Prüfe beide Aussagen einzeln. Was würdest du sehen oder messen, wenn die Aussage stimmt?", `${recht === 0 ? a : b} hat recht.`),
    step("Wähle den Grund für die richtige Aussage.", [bubble(recht === 0 ? a : b, fall.richtig), wahl(rng, fall.grund, fall.falscheGruende)],
      fall.grundHint ?? "Lies jeden Grund einzeln. Welcher erklärt genau diese Aussage und nicht etwas anderes?", fall.grund, { keyInstruction: "Wähle den Grund." }),
  ];
}
