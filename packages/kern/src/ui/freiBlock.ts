// „Frei üben“ je Klasse, Kinderseite: Prüfung je Übung (Physik, Informatik, Musik; Mathe: Book.tsx FreiBlockGate).
// Regel und Texte: freiRegel.tsx.
import { useEffect, useState } from "react";
import { locateBlock } from "@app/src/content";
import { useFrei } from "./freiRegel";
import { freiUebenApi } from "./FreiUebenEinstellung";

export const KEIN_FREI_TEXT = "Deine Lehrkraft hat gerade keine Kapitel zum freien Üben freigegeben.";

type Ort = NonNullable<ReturnType<typeof locateBlock>>;
/** Kapitel frei und, bei „Knobeln und Spielen“ (Musik), dieser Abschnitt freigeschaltet */
const ortFrei = (frei: ReturnType<typeof useFrei>, place: Ort | undefined): boolean => {
  if (!place) return true;
  const grade = place.book.grade;
  if ((place.section as { knobeln?: boolean }).knobeln && !frei.knobeln(grade, place.chapter.number)) return false;
  return frei.kapitel(grade, place.chapter.number);
};

/** Nur Kinder: Ist die Übung laut Regel der Klasse frei? Übungen ohne Fundort (Werkstatt, noch nicht geladen) zählen als frei. */
export function useFreiBlocks(): (blockId: string) => boolean {
  const frei = useFrei("student");
  return (blockId) => ortFrei(frei, locateBlock(blockId));
}

/**
 * Darf das Kind diese Übung öffnen? Ist ihr Kapitel nicht frei, fragt der Server, ob sie zugewiesen oder freigegeben ist
 * (Hausaufgabe, Plan, Serie, „Zum Üben“). Lehrkräfte: immer. Fehler beim Fragen: ja (der Server lehnt Runden ohnehin ab).
 */
export function useFreiBlock(blockId: string, role: "student" | "teacher"): "loading" | "yes" | "no" {
  const frei = useFrei(role);
  const free = role !== "student" || ortFrei(frei, locateBlock(blockId));
  const [state, setState] = useState<{ blockId: string; erlaubt: boolean } | null>(null);
  useEffect(() => {
    if (free) return;
    let live = true;
    freiUebenApi.check(blockId).then((result) => { if (live) setState({ blockId, erlaubt: result.erlaubt }); }).catch(() => { if (live) setState({ blockId, erlaubt: true }); });
    return () => { live = false; };
  }, [blockId, free]);
  if (free) return "yes";
  if (state?.blockId !== blockId) return "loading";
  return state.erlaubt ? "yes" : "no";
}
