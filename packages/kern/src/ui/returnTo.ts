// Zurück dorthin, wo man herkam: Wer von irgendwo eine Übung, eine Hausaufgabe, einen Plan-Eintrag, eine Serie oder
// einen Editor öffnet, landet mit „Zurück“, X, „Aufhören“, „Fertig“ und Browser-Zurück (iPad-Wischgeste) wieder auf der
// Seite davor – an derselben Scrollstelle und mit demselben Aufklappzustand.
//
// Umsetzung: Jeder Eintrag der Browser-Geschichte bekommt im history.state eine Position (navPos) und die Kennung
// dieses Verlaufs (navId). Dazu merkt sich der Tab (sessionStorage) je Position Adresse, Scrollstelle und kleinen
// UI-Zustand (useEntryState). Verlassen einer Übung = history.go(zurück zum Ursprung) statt neuer Einträge; so bleibt
// der Verlauf sauber und Browser-Zurück führt an dieselbe Stelle. Ohne bekannten Ursprung (direkt geöffnet, anderer
// Tab): das bisherige Ziel, ersetzt statt angehängt. Es werden nur interne Adressen (#/…) aus dem eigenen Verlauf
// angesteuert – keine offenen Umleitungen.
// zuerst: Anmeldecode aus dem QR-Link (#code=…) aus der Adresse nehmen, bevor der Verlauf sie sich merkt
import "./loginCodeFragment";
import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { navigate, parseHash, type Route } from "@app/src/ui/router";
import { profil } from "../shared/profil";

const STORE_KEY = `${profil.storage.dot}.nav`;
const MAX_GENS = 4;
const MAX_ENTRIES = 120;

interface Gen {
  /** Adresse je Position */
  stack: string[];
  /** Scrollstelle je Position */
  scroll: Record<number, number>;
  /** UI-Zustand je Position (useEntryState) */
  ui: Record<number, Record<string, unknown>>;
}
interface Store { gens: Record<string, Gen>; order: string[] }

let store: Store = { gens: {}, order: [] };
let navId = "";
let cur = 0;
let installed = false;

const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const gen = (): Gen => store.gens[navId];

function readStore(): Store {
  try {
    const raw = JSON.parse(sessionStorage.getItem(STORE_KEY) ?? "null") as Store | null;
    if (raw && typeof raw === "object" && raw.gens && Array.isArray(raw.order)) return raw;
  } catch { /* ohne Speicher: nur im Speicher dieser Seite */ }
  return { gens: {}, order: [] };
}

let saveTimer: number | null = null;
function saveNow() {
  if (saveTimer !== null) { window.clearTimeout(saveTimer); saveTimer = null; }
  try { sessionStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* voll/gesperrt: dann nur für diese Seite */ }
}
function saveSoon() {
  if (saveTimer === null) saveTimer = window.setTimeout(saveNow, 250);
}

/** interne Adresse vereinheitlichen („#/x/“ → „#/x“, leer → „#/“); null = keine interne Adresse */
export function internalHash(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("#/")) return null;
  if (value.startsWith("#//") || /[\s\\]/.test(value)) return null;
  const trimmed = value.replace(/\/+$/, "");
  return trimmed === "#" ? "#/" : trimmed;
}

/** Adresse ohne Abfrage („#/a/b?x=1“ → „#/a/b“) */
const pathOf = (hash: string) => hash.split("?")[0];
const currentHash = () => internalHash(window.location.hash || "#/") ?? "#/";

function stampState(pos: number) {
  const state = (window.history.state && typeof window.history.state === "object") ? window.history.state as Record<string, unknown> : {};
  if (state.navPos === pos && state.navId === navId) return;
  try { window.history.replaceState({ ...state, navPos: pos, navId }, ""); } catch { /* ohne Stempel: gilt dann als unbekannt */ }
}

function stateOf(): { pos: number; id: string } | null {
  const state = window.history.state as { navPos?: unknown; navId?: unknown } | null;
  if (!state || typeof state.navPos !== "number" || typeof state.navId !== "string") return null;
  return { pos: state.navPos, id: state.navId };
}

function startGen() {
  navId = newId();
  store.gens[navId] = { stack: [currentHash()], scroll: {}, ui: {} };
  store.order = [...store.order.filter((id) => id !== navId), navId];
  while (store.order.length > MAX_GENS) delete store.gens[store.order.shift()!];
  cur = 0;
  stampState(0);
  saveNow();
}

/** Eintrag an Position pos gehört ab jetzt zu einer anderen Seite: alten Zustand vergessen */
function forget(from: number, to = Infinity) {
  const g = gen();
  for (const key of Object.keys(g.ui)) { const pos = Number(key); if (pos >= from && pos <= to) delete g.ui[pos]; }
  for (const key of Object.keys(g.scroll)) { const pos = Number(key); if (pos >= from && pos <= to) delete g.scroll[pos]; }
}

/** Position des aktuellen Eintrags bestimmen (neuer Eintrag, ersetzt oder im Verlauf gesprungen) */
function sync(): "same" | "push" | "traverse" {
  const hash = currentHash();
  const known = stateOf();
  if (known && known.id === navId && gen()) {
    const g = gen();
    const moved = known.pos !== cur;
    cur = known.pos;
    if (g.stack[cur] !== hash) {
      // ersetzt (navigate replace / replaceState behalten den Stempel): andere Seite an derselben Stelle.
      // Nur die Abfrage geändert (z. B. Filter „?zeigen=lange“ der Schülerliste): dieselbe Seite, Sortierung und Scrollstelle bleiben
      if (g.stack[cur] !== undefined && pathOf(g.stack[cur]) !== pathOf(hash)) forget(cur, cur);
      g.stack[cur] = hash;
      saveSoon();
      return moved ? "traverse" : "same";
    }
    return moved ? "traverse" : "same";
  }
  if (known && store.gens[known.id]) {
    // anderer Verlauf dieses Tabs (z. B. nach einem Neuladen über eine fremde Seite zurück)
    navId = known.id;
    cur = known.pos;
    const g = gen();
    if (g.stack[cur] !== hash) { forget(cur, cur); g.stack[cur] = hash; }
    saveSoon();
    return "traverse";
  }
  // neuer Eintrag (Link, location.hash = …): hinter der aktuellen Position anhängen, Vorwärts-Einträge fallen weg
  const g = gen();
  cur += 1;
  g.stack.length = cur;
  g.stack[cur] = hash;
  forget(cur);
  if (cur > MAX_ENTRIES) {
    // sehr langer Verlauf: vorne kürzen geht nicht (Positionen), also neu beginnen
    startGen();
    return "push";
  }
  stampState(cur);
  saveSoon();
  return "push";
}

/** Ende der Anmeldung am gemeinsamen Gerät (Paket 19): alles Gemerkte dieses Tabs vergessen, der Verlauf beginnt neu */
export function vergissVerlauf() {
  if (!installed) return;
  store = { gens: {}, order: [] };
  startGen();
}

// ---------------------------------------------------------------------------
// Welche Seiten führen „zurück zum Ursprung“?

/** Runden und Editoren: Zurück/Fertig führen zur Seite davor (dem Ursprung) */
export function isReturnRoute(route: Route): boolean {
  switch (route.name) {
    case "practice":
    case "assignment":
    case "series":
    case "tryout":
    case "teacherSheet":
    case "teacherWorksheet":
      return true;
    case "sheet":
    case "classSheet":
      return !!route.blockId || !!route.entry;
    default:
      return false;
  }
}
const isReturnHash = (hash: string) => isReturnRoute(parseHash(hash));

/** Position der Seite, von der aus die laufende Runde bzw. der Editor geöffnet wurde (null = unbekannt) */
function originPos(): number | null {
  if (!installed) return null;
  sync();
  const g = gen();
  if (!isReturnHash(g.stack[cur] ?? currentHash())) return null;
  for (let pos = cur - 1; pos >= 0; pos -= 1) {
    const hash = g.stack[pos];
    if (!hash) return null;
    if (!isReturnHash(hash)) return pos;
  }
  return null;
}

/** Adresse des Ursprungs (für Anzeige/Links); sonst fallback */
export function returnHref(fallback: string): string {
  const pos = originPos();
  return pos === null ? fallback : gen().stack[pos];
}

function goTo(pos: number) {
  const delta = pos - cur;
  if (delta !== 0) window.history.go(delta);
}

/**
 * Runde bzw. Editor verlassen: zurück zum Ursprung (im Verlauf, mit Scrollstelle und Aufklappzustand); ohne bekannten
 * Ursprung zum bisherigen Ziel, ersetzt statt angehängt.
 */
export function leaveTo(fallback: string) {
  const pos = originPos();
  if (pos !== null) { goTo(pos); return; }
  const target = internalHash(fallback) ?? "#/";
  navigate(target, { replace: true });
}

/**
 * Nach „Später weitermachen“ in einem Plan-Eintrag: auf die Plan-Seite (nicht auf die Startseite, von der das Kind über
 * „Weiter bei …“ kam). Steht der Plan im Verlauf davor, geht es dorthin zurück (Scrollstelle bleibt), sonst ersetzt.
 */
export function leaveToPlan(planHref: string) {
  const target = internalHash(planHref);
  if (installed && target) {
    sync();
    const g = gen();
    for (let pos = cur - 1; pos >= 0; pos -= 1) if (g.stack[pos] === target) { goTo(pos); return; }
  }
  navigate(target ?? "#/", { replace: true });
}

/** Von einer Runde direkt zur nächsten (z. B. nächster Teil einer Hausaufgabe): ersetzt, der Ursprung bleibt derselbe */
export function nextInPlace(target: string) {
  const hash = internalHash(target);
  if (hash) navigate(hash, { replace: true });
}

/** Zum Ursprung zurück, falls bekannt (true = unterwegs) */
export function backToOrigin(): boolean {
  const pos = originPos();
  if (pos === null) return false;
  goTo(pos);
  return true;
}

// ---------------------------------------------------------------------------
// Scrollstelle je Eintrag

let restoring: { pos: number; cancel: () => void } | null = null;
const USER_EVENTS = ["wheel", "touchstart", "keydown", "mousedown"] as const;

function recordScroll() {
  if (!installed) return;
  if (restoring && restoring.pos === cur) return;
  const g = gen();
  if (!g) return;
  const y = Math.round(window.scrollY);
  if (g.scroll[cur] === y) return;
  if (y > 0) g.scroll[cur] = y; else delete g.scroll[cur];
  saveSoon();
}

/** Scrollstelle wiederherstellen, sobald die Seite hoch genug ist (Daten kommen oft nach); Nutzereingabe bricht ab */
function restoreScroll(pos: number) {
  restoring?.cancel();
  const y = gen()?.scroll[pos] ?? 0;
  if (y <= 0) { restoring = null; return; }
  const started = performance.now();
  let reachedAt: number | null = null;
  let frame = 0;
  const stop = () => {
    window.clearTimeout(frame);
    for (const type of USER_EVENTS) window.removeEventListener(type, stop, true);
    if (restoring?.cancel === stop) restoring = null;
  };
  for (const type of USER_EVENTS) window.addEventListener(type, stop, { capture: true, passive: true });
  restoring = { pos, cancel: stop };
  const step = () => {
    if (cur !== pos) { stop(); return; }
    const now = performance.now();
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max >= y - 1) {
      if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
      reachedAt ??= now;
    }
    // noch etwas nachhalten (Bilder, Vorschauen, nachgeladene Zeilen), dann loslassen
    if ((reachedAt !== null && now - reachedAt > 900) || now - started > 5000) {
      if (reachedAt === null) window.scrollTo(0, Math.min(y, Math.max(0, max)));
      stop();
      return;
    }
    frame = window.setTimeout(step, 40);
  };
  frame = window.setTimeout(step, 0);
}

// ---------------------------------------------------------------------------
// Links: „Zurück“ in Runden/Editoren → Ursprung; Link auf die Seite direkt davor → im Verlauf zurück

function onClick(event: MouseEvent) {
  if (!installed || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!anchor || (anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return;
  const target = internalHash(anchor.getAttribute("href"));
  if (!target) return;
  if (anchor.matches(".back-link, .ed-back") && backToOrigin()) { event.preventDefault(); return; }
  sync();
  const g = gen();
  const here = currentHash();
  if (cur > 0 && target !== here && g.stack[cur - 1] === target) {
    event.preventDefault();
    goTo(cur - 1);
  }
}

// ---------------------------------------------------------------------------
// UI-Zustand je Eintrag (aufgeklappte Abschnitte, Reiter, Filter, Suchtext)

const entryListeners = new Set<() => void>();

interface Codec<T> { save: (value: T) => unknown; load: (raw: unknown) => T | undefined }

/** Codec für Mengen von Texten (z. B. aufgeklappte Kapitel) */
export const setCodec: Codec<ReadonlySet<string>> = {
  save: (value) => [...value],
  load: (raw) => (Array.isArray(raw) ? new Set(raw.filter((item): item is string => typeof item === "string")) : undefined),
};

/**
 * Wie useState, aber je Eintrag der Browser-Geschichte gemerkt: Kommt man (Zurück, Runde fertig) auf denselben Eintrag
 * zurück, ist der Zustand wieder da; auf einem neuen Eintrag beginnt er frisch. key: eindeutig je Seite/Bereich.
 */
export function useEntryState<T>(key: string, initial: T | (() => T), codec?: Codec<T>): [T, Dispatch<SetStateAction<T>>] {
  const slot = useRef<{ id: string; pos: number } | null>(null);
  if (slot.current === null) {
    if (installed) sync();
    slot.current = { id: navId, pos: cur };
  }
  const stored = (id: string, pos: number): T | undefined => {
    const raw = store.gens[id]?.ui[pos]?.[key];
    return raw === undefined ? undefined : codec ? codec.load(raw) : (raw as T);
  };
  const [value, setValue] = useState<T>(() => {
    const loaded = stored(slot.current!.id, slot.current!.pos);
    if (loaded !== undefined) return loaded;
    return typeof initial === "function" ? (initial as () => T)() : initial;
  });
  // dieselbe Seite bleibt über einen Eintragswechsel stehen (z. B. Reiter per Link): ab jetzt dort merken
  useEffect(() => {
    const onEntry = () => {
      if (slot.current && slot.current.id === navId && slot.current.pos === cur) return;
      slot.current = { id: navId, pos: cur };
      const loaded = stored(navId, cur);
      if (loaded !== undefined) setValue(loaded);
    };
    entryListeners.add(onEntry);
    return () => { entryListeners.delete(onEntry); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const { id, pos } = slot.current!;
    const g = store.gens[id];
    if (!g) return;
    (g.ui[pos] ??= {})[key] = codec ? codec.save(value) : value;
    saveSoon();
  }, [key, value, codec]);
  return [value, useCallback<Dispatch<SetStateAction<T>>>((next) => setValue(next), [])];
}

// ---------------------------------------------------------------------------

function install() {
  if (installed || typeof window === "undefined") return;
  store = readStore();
  try { window.history.scrollRestoration = "manual"; } catch { /* alte Browser */ }
  const known = stateOf();
  if (known && store.gens[known.id]) {
    navId = known.id;
    cur = known.pos;
    const g = gen();
    if (g.stack[cur] !== currentHash()) { forget(cur, cur); g.stack[cur] = currentHash(); }
    store.order = [...store.order.filter((id) => id !== navId), navId];
    saveNow();
    installed = true;
    restoreScroll(cur);
  } else {
    startGen();
    installed = true;
  }
  window.addEventListener("hashchange", () => {
    // Scrollstelle der verlassenen Seite noch sichern (Scroll-Ereignisse kommen erst mit dem nächsten Bild)
    recordScroll();
    const kind = sync();
    if (kind === "traverse") restoreScroll(cur);
    else restoring?.cancel();
    for (const listener of [...entryListeners]) listener();
  });
  window.addEventListener("scroll", recordScroll, { passive: true });
  window.addEventListener("pagehide", () => { recordScroll(); saveNow(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { recordScroll(); saveNow(); } });
  document.addEventListener("click", onClick);
}

install();
