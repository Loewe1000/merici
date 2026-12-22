// „Frei üben“ je Klasse, Kinderseite: wirksame Regel des Kindes (user.freiUeben) über einen Kontext, wie das Kursniveau.
// Regel: src/shared/frei-ueben.ts. Lehrkräfte sehen immer alles (kein Provider bzw. null).
import { profil } from "../shared/profil";
import { createContext, useContext, type ReactNode } from "react";
import { freiBuchSichtbar, freiErlaubt, knobelnFrei, type FreiRegel } from "../shared/frei-ueben";

const FreiRegelContext = createContext<FreiRegel | null>(null);
/** Knobeln und Spielen: freigeschaltete Kapitel des Kindes (leer = keins); Lehrkräfte ignorieren das */
const KnobelContext = createContext<readonly string[]>([]);

export function FreiRegelProvider({ regel, knobeln, children }: { regel: FreiRegel | null | undefined; knobeln?: readonly string[]; children: ReactNode }) {
  return <FreiRegelContext.Provider value={regel ?? null}><KnobelContext.Provider value={knobeln ?? []}>{children}</KnobelContext.Provider></FreiRegelContext.Provider>;
}

/** Regel des angemeldeten Kindes (null = alles frei); Lehrkräfte: immer null */
export function useFreiRegel(role: "student" | "teacher"): FreiRegel | null {
  const regel = useContext(FreiRegelContext);
  return role === "student" ? regel : null;
}

/** Prüffunktionen zur Regel: Buch sichtbar? Kapitel/Übung frei? (Buchjahrgang, Kapitelnummer) */
export function useFrei(role: "student" | "teacher") {
  const regel = useFreiRegel(role);
  const knobelListe = useContext(KnobelContext);
  return {
    /** „Knobeln und Spielen“ dieses Kapitels freigeschaltet? (Lehrkräfte immer) */
    knobeln: (grade: number | undefined, chapterNumber: string) => role !== "student" || !!profil.knobelnOffen || grade == null || knobelnFrei(knobelListe, grade, chapterNumber),
    regel,
    buch: (grade: number | undefined) => grade == null || freiBuchSichtbar(regel, grade),
    kapitel: (grade: number | undefined, chapterNumber: string) => grade == null || freiErlaubt(regel, grade, chapterNumber),
  };
}

export const FREI_GESPERRT_TEXT = "Diese Übung ist für deine Klasse gerade nicht zum freien Üben freigegeben.";
export const FREI_KAPITEL_GESPERRT_TEXT = "Dieses Kapitel ist für deine Klasse gerade nicht zum freien Üben freigegeben.";
export const KNOBELN_GESPERRT_TEXT = "Diesen Teil kann deine Lehrkraft für deine Klasse freischalten.";
