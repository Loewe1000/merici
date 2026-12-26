// Hält den Ton am Leben. Safari schickt einen AudioContext beim Wechsel in ein anderes Fenster schlafen („interrupted“) und weckt ihn
// oft nicht mehr oder lässt ihn laufen, ohne dass etwas klingt. Darum: beim Verlassen schließen, bei der nächsten Berührung neu anlegen.
import { beiPause, pausiert } from "./pause.js";

/**
 * baue(ac) → Dinge, die an diesem Kontext hängen (Verstärker, Puffer). gewuenscht() → false bei „Ton aus“.
 * hole() liefert { ac, ...Dinge } oder null, wenn gerade nichts klingen kann.
 */
export function tonquelle(baue = () => ({}), gewuenscht = () => true) {
  const Kontext = window.AudioContext ?? window.webkitAudioContext,
    ab = new AbortController();
  let da = null, // { ac, ...Dinge }
    taub = false, // läuft angeblich, klingt aber nicht: beim nächsten Tippen neu
    getippt = -1e9; // letzte Berührung: nur dann darf ein Kontext aufwachen

  function weg() {
    const alt = da;
    da = null;
    taub = false;
    alt?.ac.close().catch(() => {});
  }
  function neu() {
    if (!Kontext || ab.signal.aborted) return;
    const ac = new Kontext();
    da = { ac, ...baue(ac) };
  }
  /** Bei jeder Berührung: aufwecken und kurz danach nachsehen, ob die Uhr des Tons wirklich läuft */
  function wecke() {
    getippt = performance.now();
    if (!gewuenscht() || pausiert()) return;
    if (taub) weg();
    if (!da) neu();
    if (!da) return;
    const { ac } = da,
      t = ac.currentTime;
    if (ac.state !== "running") ac.resume().catch(() => {});
    setTimeout(() => {
      if (da?.ac === ac && !document.hidden && !pausiert() && (ac.state !== "running" || ac.currentTime === t)) taub = true;
    }, 500);
  }
  // pointerdown allein genügt auf dem iPad nicht als Erlaubnis
  for (const art of ["pointerup", "touchend", "click", "keydown"]) window.addEventListener(art, wecke, { capture: true, signal: ab.signal });
  document.addEventListener("visibilitychange", () => document.hidden && weg(), { signal: ab.signal });
  window.addEventListener("pagehide", weg, { signal: ab.signal });

  const abmelden = beiPause((an) => da && (an ? da.ac.suspend() : da.ac.resume()).catch(() => {}));

  return {
    hole() {
      if (!gewuenscht() || pausiert()) return null;
      if (taub && performance.now() - getippt < 1000) weg();
      if (!da) neu();
      if (!da) return null;
      if (da.ac.state === "running") return da;
      // Schläft er noch: Töne nur kurz nach einer Berührung, sonst klingen später alle auf einmal
      if (performance.now() - getippt > 1000) return null;
      da.ac.resume().catch(() => {});
      return da;
    },
    beende() {
      ab.abort();
      abmelden();
      weg();
    },
  };
}
