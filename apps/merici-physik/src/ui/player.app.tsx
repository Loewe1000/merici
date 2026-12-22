// Was dieses Fach zum gemeinsamen Ablauf einer Übungsrunde mitbringt (kern ui/player/PracticeSession.tsx): der Rahmen für Aufgaben in der
// gespeicherten Form dieses Fachs (packages/luecken, liest auch pausierte Runden der Version 1), Beispiele und das Festhalten der Werkstatt.
export { PracticeRound } from "@schule/luecken/src/ui/PracticeRound";
export { FixedTaskSource, type PlayerSnapshot, type RoundPause, type RoundSource } from "@schule/luecken/src/ui/round";
export { ExampleOpener } from "@schule/luecken/src/ui/ExampleSheet";
/** Übungen der Werkstatt bleiben stehen, solange eine Runde läuft */
export { useWorkshopHold as useRoundHold } from "@schule/luecken/src/ui/workshopStore";
