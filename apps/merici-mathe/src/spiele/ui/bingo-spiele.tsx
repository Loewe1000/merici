// Die drei Bingo-Spiele: Teiler-Bingo (Kl. 5), Bruch-Bingo (Kl. 6), Prozent-Bingo (Kl. 7). Der Baustein steht in Bingo.tsx.
import { useCallback } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { BingoSpiel } from "./Bingo";
import { TEILER_KARTEN, teilerKarte } from "../teiler-bingo";
import { BRUCH_KARTEN, bruchKarte } from "../bruch-bingo";
import { PROZENT_KARTEN, prozentKarte } from "../prozent-bingo";

export function TeilerBingo({ stufe, onFertig }: SoloProps) {
  const erzeuge = useCallback((rnd: () => number) => teilerKarte(stufe, rnd), [stufe]);
  return <BingoSpiel erzeuge={erzeuge} karten={TEILER_KARTEN[stufe]} onFertig={onFertig} />;
}

export function BruchBingo({ stufe, onFertig }: SoloProps) {
  const erzeuge = useCallback((rnd: () => number) => bruchKarte(stufe, rnd), [stufe]);
  return <BingoSpiel erzeuge={erzeuge} karten={BRUCH_KARTEN[stufe]} angabe="Kürze das Ergebnis." onFertig={onFertig} />;
}

export function ProzentBingo({ stufe, onFertig }: SoloProps) {
  const erzeuge = useCallback((rnd: () => number) => prozentKarte(stufe, rnd), [stufe]);
  return <BingoSpiel erzeuge={erzeuge} karten={PROZENT_KARTEN[stufe]} onFertig={onFertig} />;
}
