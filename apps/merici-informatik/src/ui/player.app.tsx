// Was dieses Fach zum gemeinsamen Ablauf einer Übungsrunde mitbringt (kern ui/player/PracticeSession.tsx): der Rahmen des Kerns unverändert
// (die Ansichten der Aufgaben melden sich über ui/exercise an, auch für Aufgaben aus der Zeit vor dem gemeinsamen Format) und Beispiele.
export { PracticeRound } from "@schule/kern/src/ui/player/RoundFrame";
export { FixedTaskSource, type PlayerSnapshot, type RoundPause, type RoundSource } from "@schule/kern/src/ui/player/types";
export { ExampleOpener } from "@schule/luecken/src/ui/ExampleSheet";
/** keine Werkstatt in diesem Fach: während einer Runde ist nichts festzuhalten */
export const useRoundHold = (): void => {};
