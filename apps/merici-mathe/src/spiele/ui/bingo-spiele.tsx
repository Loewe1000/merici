// Die Bingo-Spiele: Teiler-Bingo (Kl. 5), Bruch-Bingo (Kl. 6). Der Baustein steht in Bingo.tsx.
// Das Prozent-Spiel (Kl. 7) ist die Schnäppchenjagd (Schnaeppchen.tsx).
import { useCallback } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { BingoSpiel, BingoVorschau } from "./Bingo";
import { TEILER_KARTEN, teilerKarte } from "../teiler-bingo";
import { BRUCH_KARTEN, bruchKarte } from "../bruch-bingo";
import type { Gegner } from "../bingo";

/** Rudi stempelt nicht jede Kugel und wird mit der Stufe aufmerksamer und klüger */
export const RUDI: Record<1 | 2 | 3, Gegner> = { 1: { patzer: 0.45, klug: false }, 2: { patzer: 0.35, klug: false }, 3: { patzer: 0.3, klug: true } };

export function TeilerBingo({ stufe, onFertig }: SoloProps) {
  const erzeuge = useCallback((rnd: () => number) => teilerKarte(stufe, rnd), [stufe]);
  return <BingoSpiel erzeuge={erzeuge} karten={TEILER_KARTEN[stufe]} titel="Teiler-Bingo" gegner={RUDI[stufe]} onFertig={onFertig} />;
}

export function BruchBingo({ stufe, onFertig }: SoloProps) {
  const erzeuge = useCallback((rnd: () => number) => bruchKarte(stufe, rnd), [stufe]);
  return <BingoSpiel erzeuge={erzeuge} karten={BRUCH_KARTEN[stufe]} titel="Bruch-Bingo" gegner={RUDI[stufe]} angabe="Gleicher Wert zählt." onFertig={onFertig} />;
}

export const TeilerBingoVorschau = () => <BingoVorschau werte={["84", "95", "147", "208", "630", "179", "540", "12", "57"]} stempel={[0, 4, 8]} />;
export const BruchBingoVorschau = () => <BingoVorschau werte={["3/4", "1/2", "5/6", "2/3", "7/8", "1/4", "3/5", "5/4", "1/3"]} stempel={[2, 4, 6]} />;
