// Hilfen für 4.1 und 4.2: Auswahl mit Rückmeldung und Kennung, Frage-Pool, Wortformen der Reibkörper.
import type { Content, LadungArt, Rng, Step } from "../types";
import { shuffled } from "./phy11-util";
import { step } from "../physik/formatkit";

/** falsche Antwort mit Grund (Rückmeldung) und Kennung (Fehlerart für die Lehrkraft) */
export interface Gr { text: string; grund: string; code: string; tag?: string }

/** Auswahl: richtige Antwort und falsche mit Grund und Kennung, gemischt; optional Bildkarten (cards in der Reihenfolge von richtig, falsch…) */
export function waehle(rng: Rng, richtig: string, falsche: Gr[], cards?: Content[]): Extract<Content, { t: "choice" }> {
  const alle = [{ text: richtig, ok: true, g: null as Gr | null, card: cards?.[0] }, ...falsche.map((g, i) => ({ text: g.text, ok: false, g, card: cards?.[i + 1] }))];
  const m = shuffled(rng, alle);
  const mistakes = m.flatMap((a, option) => (a.g ? [{ option, message: a.g.grund, code: a.g.code, ...(a.g.tag ? { tag: a.g.tag } : {}) }] : []));
  return { t: "choice", options: m.map((a) => a.text), answer: [m.findIndex((a) => a.ok)], ...(cards ? { cards: m.map((a) => a.card!) } : {}), ...(mistakes.length ? { mistakes } : {}) };
}

/** Frage mit einer richtigen und mehreren falschen Antworten */
export interface Fr { frage: string; richtig: string; falsch: Gr[]; hint: string; erklaerung: string; bild?: Content[] }
export const frageSchritt = (rng: Rng, f: Fr): Step => step(f.frage, [...(f.bild ?? []), waehle(rng, f.richtig, f.falsch)], f.hint, f.erklaerung);

/** Aussage prüfen: stimmt oder stimmt nicht, mit Grund */
export interface Aussage { satz: string; wahr: boolean; grund: string; code?: string; tag?: string }
export function aussageSchritt(a: Aussage, bild: Content[] = [], frage = "Stimmt die Aussage?"): Step {
  const richtig = a.wahr ? "Stimmt" : "Stimmt nicht";
  const falsch = a.wahr ? "Stimmt nicht" : "Stimmt";
  const g: Gr = { text: falsch, grund: a.grund, code: a.code ?? (a.wahr ? "phy7.zu-skeptisch" : "phy7.fehlvorstellung"), ...(a.tag ? { tag: a.tag } : {}) };
  // feste Reihenfolge „Stimmt“, „Stimmt nicht“ (kein Mischen), damit die Knöpfe immer gleich liegen
  const opts = ["Stimmt", "Stimmt nicht"];
  const answer = opts.indexOf(richtig);
  return step(`${frage}`, [...bild, { t: "text", bubble: true, parts: [`„${a.satz}“`] }, {
    t: "choice", options: opts, answer: [answer], mistakes: [{ option: opts.indexOf(g.text), message: g.grund, code: g.code, ...(g.tag ? { tag: g.tag } : {}) }],
  }], "Überlege, was du über Ladung und Elektronen gelernt hast.", a.wahr ? `Das stimmt. ${a.grund}` : `Das stimmt nicht. ${a.grund}`);
}

// ---------------------------------------------------------------------------
// Wortformen der Reibkörper

export interface Wort { nom: string; akk: string; von: string; zu: string; an: string; auf: string; mehrzahl?: boolean }
export const WORT: Record<LadungArt, Wort> = {
  ballon: { nom: "der Luftballon", akk: "den Luftballon", von: "vom Luftballon", zu: "zum Luftballon", an: "am Luftballon", auf: "auf den Luftballon" },
  kunststoffstab: { nom: "der Kunststoffstab", akk: "den Kunststoffstab", von: "vom Kunststoffstab", zu: "zum Kunststoffstab", an: "am Kunststoffstab", auf: "auf den Kunststoffstab" },
  glasstab: { nom: "der Glasstab", akk: "den Glasstab", von: "vom Glasstab", zu: "zum Glasstab", an: "am Glasstab", auf: "auf den Glasstab" },
  folie: { nom: "der Folienstreifen", akk: "den Folienstreifen", von: "vom Folienstreifen", zu: "zum Folienstreifen", an: "am Folienstreifen", auf: "auf den Folienstreifen" },
  kamm: { nom: "der Kamm", akk: "den Kamm", von: "vom Kamm", zu: "zum Kamm", an: "am Kamm", auf: "auf den Kamm" },
  wolltuch: { nom: "das Wolltuch", akk: "das Wolltuch", von: "vom Wolltuch", zu: "zum Wolltuch", an: "am Wolltuch", auf: "auf das Wolltuch" },
  haare: { nom: "die Haare", akk: "die Haare", von: "von den Haaren", zu: "zu den Haaren", an: "an den Haaren", auf: "auf die Haare", mehrzahl: true },
  papier: { nom: "der Papierschnipsel", akk: "den Papierschnipsel", von: "vom Papierschnipsel", zu: "zum Papierschnipsel", an: "am Papierschnipsel", auf: "auf den Papierschnipsel" },
  kugel: { nom: "die Kugel", akk: "die Kugel", von: "von der Kugel", zu: "zur Kugel", an: "an der Kugel", auf: "auf die Kugel" },
};
export const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** „gibt“ oder „geben“ usw. je nach Einzahl oder Mehrzahl */
export const verb = (art: LadungArt, sg: string, pl: string) => (WORT[art].mehrzahl ? pl : sg);
