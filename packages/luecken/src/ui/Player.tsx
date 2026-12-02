// Aufgaben-Player für Lückenaufgaben (Merici Mathe, Merici Physik): Sammelexport, damit die Apps bei einem Import bleiben.
// Aufbau: ui/PracticeRound (Rahmen des Kerns) und ui/LueckenExerciseView (Ansicht), ui/RoundEnd, ui/PracticeSession, ui/round (Typen), parts/ (Teile der Ansicht),
// hooks/ (Zustand und Abläufe), logic/ (reine Funktionen), registry.ts (Anmeldung der Fächer).
export * from "./round";
export { PracticeRound } from "./PracticeRound";
export * from "./RoundEnd";
export * from "./PracticeSession";
