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
import { profil } from "../../shared/profil";
import { EMPTY_HOME_CARDS, HOME_CARDS_SLOW_MS, type HomeCards } from "../../shared/home-cards";

const DEBOUNCE_MS = 400;
const MIN_GAP_MS = 10_000;

let state: HomeCards = EMPTY_HOME_CARDS;
let loadedAt = 0;
/** die erste Antwort (oder der erste Fehlversuch) ist da: erst dann weiß die Startseite, ob und wie viele Karten kommen */
let settled = false;
let generation = 0;
let inflight: Promise<void> | null = null;
/** Runde (generation), zu der der laufende Abruf gehört */
let inflightGeneration = -1;
/** angemeldetes Kind: die Kartenzahl für die Platzhalter wird je Kind gemerkt (geteilte iPads) */
let shapeUser = "";
let teardown: (() => void) | null = null;
const listeners = new Set<() => void>();
/** kein Abruf, kein Takt (Vorschau der Lehrkraft: die Karten kommen fertig herein) */
const noSubscribe = () => () => {};

const emit = () => { for (const listener of listeners) listener(); };

/**
 * Jetzt laden (ein Abruf zur Zeit; läuft schon einer, wird er mitbenutzt). Mitbenutzt wird nur ein Abruf derselben Runde (generation):
 * Die Antwort eines Abrufs von vor dem Aushängen wird verworfen. Würde man auf ihn warten, bliebe „settled“ falsch und die Startseite
 * käme ohne Karten (erst der nächste 60-s-Abruf brächte sie). Das passiert z. B. bei schnellem Seitenwechsel oder im StrictMode.
 */
export function reloadHomeCards(): Promise<void> {
  if (inflight && inflightGeneration === generation) return inflight;
  const mine = generation;
  const call: Promise<void> = request<HomeCards>("GET", "/api/home-cards")
    .then((next) => { if (mine === generation) { state = next; loadedAt = Date.now(); settled = true; rememberShape(next); emit(); } })
    .catch(() => { /* beim nächsten Mal; die alten Karten bleiben stehen */ if (mine === generation && !settled) { settled = true; emit(); } })
    .finally(() => { if (inflight === call) inflight = null; });
  inflight = call;
  inflightGeneration = mine;
  return call;
}

// Wie viele Karten kamen zuletzt? Die grauen Flächen beim nächsten Laden halten dafür Platz frei, damit die Seite nicht springt.
// Nur eine Bequemlichkeit dieses Geräts (fehlt der Speicher, gibt es keine Platzhalter für Karten).
// Gemerkt je Kind (Schlüssel mit der Nutzer-ID): auf geteilten iPads bekommt das nächste Kind nicht die Platzhalter des vorigen.
/** Mit Fachpräfix: unter einer Domain mit Pfaden sehen alle Fächer denselben Speicher */
export const SHAPE_KEY = `${profil.storage.dot}.homeCards.shape.`;
export interface HomeCardShape { exams: number; challenges: number; duels: number }
/** Tests, die die Karte auch zeigt (freigegeben ohne Versuch bleibt weg, wie in ExamCards) */
const shownExams = (exams: unknown[]) => exams.filter((e) => { const x = e as { state?: string; attempt?: string }; return !(x.state === "released" && x.attempt === "none"); }).length;
function rememberShape(cards: HomeCards): void {
  if (!shapeUser) return;
  try { localStorage.removeItem("homeCards.shape"); /* alter Schlüssel ohne Nutzer-ID */ localStorage.removeItem("homeCards.shape." + shapeUser); /* früherer Schlüssel ohne Fachpräfix */ localStorage.setItem(SHAPE_KEY + shapeUser, JSON.stringify({ exams: shownExams(cards.exams), challenges: cards.challenges.length, duels: cards.duels.length })); } catch { /* ohne Speicher */ }
}
/** Kartenzahl der letzten Antwort für dieses Kind auf diesem Gerät (je Art höchstens 3) */
export function lastHomeCardShape(userId = shapeUser): HomeCardShape {
  if (!userId) return { exams: 0, challenges: 0, duels: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(SHAPE_KEY + userId) ?? "null") as Partial<HomeCardShape> | null;
    const n = (value: unknown) => (typeof value === "number" && value > 0 ? Math.min(3, Math.floor(value)) : 0);
    return { exams: n(raw?.exams), challenges: n(raw?.challenges), duels: n(raw?.duels) };
  } catch { return { exams: 0, challenges: 0, duels: 0 }; }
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
      settled = false;
      inflight = null;
    }
  };
}

/** Die gebündelten Karten (leer, bis die erste Antwort da ist). enabled = false: keine Quelle von außen (Vorschau), kein Abruf */
export function useHomeCards(enabled = true): HomeCards {
  return useSyncExternalStore(enabled ? subscribe : noSubscribe, () => (enabled ? state : EMPTY_HOME_CARDS), () => EMPTY_HOME_CARDS);
}

/**
 * Ist die erste Antwort da? Die Startseite zeigt bis dahin graue Flächen, damit Karten nicht nachträglich dazwischenrutschen. Hängt die
 * Karten ein (startet den Abruf). userId: für dieses Kind wird die Kartenzahl für die Platzhalter gemerkt (lastHomeCardShape).
 * enabled = false (Vorschau der Lehrkraft): die Karten kommen fertig herein, es wird nichts abgerufen.
 */
export function useHomeCardsSettled(userId?: string, enabled = true): boolean {
  if (userId) shapeUser = userId;
  return useSyncExternalStore(enabled ? subscribe : noSubscribe, () => (enabled ? settled : true), () => !enabled);
}
