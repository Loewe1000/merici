// Gemeinsamer Abruf der Karten auf der Startseite des Kindes (Tests, Challenges, Duelle): EIN Aufruf von GET /api/home-cards
// für alle drei Kartenarten statt je eigenem Takt. Neu geladen wird
// - beim ersten Einhängen einer Karte,
// - im Takt, den der Server vorgibt (refreshMs): 60 Sekunden, bei geplantem oder laufendem Test der Klasse 15 Sekunden; nur bei sichtbarer Seite,
// - wenn die Seite wieder sichtbar wird oder den Fokus bekommt (visibilitychange und focus kommen fast gleichzeitig: entprellt,
//   und nicht öfter als alle 10 Sekunden),
// - auf Wunsch sofort (reloadHomeCards, z. B. nach einem Test oder einer Teamwahl).
// Sind alle Karten ausgehängt (Abmelden, andere Seite), wird alles aufgeräumt und der Stand verworfen: ein anderes Kind sieht nie
// die Karten des vorigen.
import { useSyncExternalStore } from "react";
import { apiRequest as request } from "@app/src/api";
import { EMPTY_HOME_CARDS, HOME_CARDS_SLOW_MS, type HomeCards } from "../../shared/home-cards";

const DEBOUNCE_MS = 400;
const MIN_GAP_MS = 10_000;

let state: HomeCards = EMPTY_HOME_CARDS;
let loadedAt = 0;
let generation = 0;
let inflight: Promise<void> | null = null;
let teardown: (() => void) | null = null;
const listeners = new Set<() => void>();

const emit = () => { for (const listener of listeners) listener(); };

/** Jetzt laden (ein Abruf zur Zeit; läuft schon einer, wird er mitbenutzt) */
export function reloadHomeCards(): Promise<void> {
  if (inflight) return inflight;
  const mine = generation;
  inflight = request<HomeCards>("GET", "/api/home-cards")
    .then((next) => { if (mine === generation) { state = next; loadedAt = Date.now(); emit(); } })
    .catch(() => { /* beim nächsten Mal; die alten Karten bleiben stehen */ })
    .finally(() => { inflight = null; });
  return inflight;
}

/** Stand lokal ändern (z. B. Teamwahl: die Antwort des Servers ersetzt eine Karte), ohne neu zu laden */
export function patchHomeCards(change: (current: HomeCards) => HomeCards): void {
  state = change(state);
  emit();
}

function start(): () => void {
  let timer = 0;
  const tick = () => {
    timer = window.setTimeout(async () => {
      if (document.visibilityState === "visible") await reloadHomeCards();
      tick();
    }, state.refreshMs || HOME_CARDS_SLOW_MS);
  };
  void reloadHomeCards();
  tick();
  let pending = 0;
  const visible = () => {
    if (document.visibilityState !== "visible") return;
    window.clearTimeout(pending);
    pending = window.setTimeout(() => { if (Date.now() - loadedAt >= MIN_GAP_MS) void reloadHomeCards(); }, DEBOUNCE_MS);
  };
  document.addEventListener("visibilitychange", visible);
  window.addEventListener("focus", visible);
  return () => {
    window.clearTimeout(timer);
    window.clearTimeout(pending);
    document.removeEventListener("visibilitychange", visible);
    window.removeEventListener("focus", visible);
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) teardown = start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      teardown?.();
      teardown = null;
      generation++;
      state = EMPTY_HOME_CARDS;
      loadedAt = 0;
    }
  };
}

/** Die gebündelten Karten (leer, bis die erste Antwort da ist) */
export function useHomeCards(): HomeCards {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY_HOME_CARDS);
}
