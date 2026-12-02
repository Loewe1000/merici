// „Mehr Schritte, mehr Punkte“ (Challenges, Zählart Punkte): Faktor je Aufgabe nach ihrer Schrittzahl. Server (server/challenge/subject.ts)
// und Player (PlayerChallenge, Punkteflug) rechnen mit derselben Funktion.

/** Faktor: 1 Schritt 1×, 2 Schritte 1,5×, 3 und mehr 2× (höchstens doppelt); ohne Angabe oder Unsinn 1× */
export const stepFactor = (steps: number | undefined): number =>
  typeof steps === "number" && Number.isFinite(steps) && steps > 1 ? Math.min(2, 1 + 0.5 * (Math.floor(steps) - 1)) : 1;
