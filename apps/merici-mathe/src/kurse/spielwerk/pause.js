// Hält das laufende Spiel an, solange ein Dialog der App darüber liegt („Fehler melden“), und lässt es genau dort weiterlaufen.
// Es läuft immer nur ein Spiel. Bildschleifen fragen pausiert() und lassen ihre Uhr stehen, der Ton hängt sich mit beiPause an.
let steht = false,
  bewegt = [];
const hoerer = new Set();

export const pausiert = () => steht;
/** tu(an) bei jedem Wechsel; gibt eine Funktion zum Abmelden zurück */
export function beiPause(tu) {
  hoerer.add(tu);
  return () => hoerer.delete(tu);
}
/** wurzel: Shadow-DOM des Spiels, darin halten auch Animationen aus dem Stil an */
export function pausiere(an, wurzel) {
  if (an === steht) return;
  steht = an;
  if (an) {
    bewegt = (wurzel?.getAnimations?.() ?? []).filter((a) => a.playState === "running");
    for (const a of bewegt) a.pause();
  } else {
    for (const a of bewegt) if (a.playState === "paused") a.play();
    bewegt = [];
  }
  for (const tu of [...hoerer]) tu(an);
}
