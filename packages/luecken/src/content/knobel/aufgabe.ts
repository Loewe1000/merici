// Aufgabe aus einem Rätsel bauen: EIN Schritt mit einem Brett, drei Tipps und einem Weg zur Lösung.
import type { Content, Step, Task, WorkedLine } from "../types";
import "./fach";
import { loesungText } from "./text";
import type { Anzeige, Brett, RegelAngabe, Stand } from "./typen";

export interface KnobelVorlage {
  /** Das Rätsel in ein bis zwei Sätzen */
  frage: string;
  brett: Brett;
  regeln: RegelAngabe[];
  /** Messwerte des eigenen Versuchs; weglassen, wenn sie zu viel verraten */
  anzeige?: Anzeige[];
  loesung: Stand;
  /** Tipp 1 lenkt den Blick, Tipp 2 gibt eine Strategie, Tipp 3 verrät einen Teil der Lösung */
  tipps: [string, string, string];
  /** So kommt man darauf (bei „Lösung ansehen“ und in der Vorschau der Lehrkraft): mindestens zwei Zeilen */
  weg: { titel: string; text: string; rechnung?: string[] }[];
  /** ein Satz nach dem Lösen */
  ueberraschung?: string;
  /** Bild oder Text über dem Brett (ohne Lücken), nur wenn nötig */
  davor?: Content[];
}

export function knobelAufgabe(v: KnobelVorlage): Pick<Task, "steps"> {
  const raetsel = {
    gap: "knobel" as const, brett: v.brett, regeln: v.regeln, ...(v.anzeige?.length ? { anzeige: v.anzeige } : {}), loesung: v.loesung,
    ...(v.ueberraschung ? { ueberraschung: v.ueberraschung } : {}),
  };
  const step: Step = {
    instruction: v.frage,
    content: [...(v.davor ?? []), { t: "knobel", raetsel }],
    hint: v.tipps[0],
    hintMore: v.tipps.slice(1),
    explanation: v.weg.at(-1)?.text ?? loesungText(raetsel),
    worked: v.weg.map((zeile): WorkedLine => ({ title: zeile.titel, text: zeile.text, ...(zeile.rechnung?.length ? { calc: zeile.rechnung } : {}) })),
  };
  return { steps: [step] };
}

/** Alle Tipps eines Schritts */
export const tippsVon = (step: Pick<Step, "hint" | "hintMore">): string[] => [step.hint, ...(step.hintMore ?? [])].filter((text) => !!text?.trim());

const zahlenIn = (text: string): string[] => (text.match(/\d+(?:,\d+)?/g) ?? []);

/**
 * Verrät dieser Tipp die ganze Musterlösung? Grobe Prüfung für den Selbsttest: alle Karten in der Reihenfolge der Plätze, alle Punkte,
 * alle Feldwerte. Gefärbte Figuren und Gebäude lassen sich in Worten kaum verraten; dort zählt der Blick des Autors.
 */
export function tippVerraet(brett: Brett, loesung: Stand, tipp: string): boolean {
  if (brett.art === "karten" && loesung.art === "karten") {
    const soll = loesung.plaetze.map((k) => (k === null ? "" : brett.karten[k].text));
    if (soll.length < 2) return false;
    const eng = (s: string) => s.replace(/[\s,;.]|und/g, "");
    return eng(tipp).includes(eng(soll.join("")));
  }
  if (brett.art === "punkte" && loesung.art === "punkte") return loesung.punkte.every(([x, y]) => new RegExp(`\\(\\s*${x}\\s*\\|\\s*${y}\\s*\\)`).test(tipp));
  if (brett.art === "zahlen" && loesung.art === "zahlen") {
    const da = zahlenIn(tipp);
    return loesung.texte.every((t) => { const i = da.indexOf(t); if (i < 0) return false; da.splice(i, 1); return true; });
  }
  return false;
}
