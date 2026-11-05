// Werkstatt-Übungen (Vorlagen aus der Datenbank, server/workshop.ts) im Browser einhängen: /api/workshop/published laden
// (öffentlich, auch für Schüler:innen) und in Katalog und Generatoren registrieren. Der letzte Stand liegt in localStorage:
// damit wird sofort gerendert, der frische Stand kommt danach und löst einen neuen Render aus (useWorkshopVersion).
// Gerendert wird immer sofort; wo eine Werkstatt-Übung noch fehlt, zeigt die Seite „Lädt …“ (useWorkshopPending).
// Alles in try/catch – die App läuft auch ohne.

import { useEffect, useSyncExternalStore } from "react";
import { isWorkshopManaged, setTemplateVersionResolver, setTextFixes, registerWorkshopBlock, registerWorkshopSection, unregisterWorkshopBlock, unregisterWorkshopSection } from "@app/src/content/index";
import { normalizeTemplate, type WorkshopTemplate } from "../content/workshop/template";
import type { WorkshopPublishedBundle } from "@app/src/shared/api-types";
import { api } from "@app/src/api";
import { profil } from "@schule/kern/src/shared/profil";

const CACHE_KEY = `${profil.storage.dot}.workshop.published`;
let applied: { blocks: string[]; sections: string[] } = { blocks: [], sections: [] };
/** Version der Vorlage je eingehängter Werkstatt-Übung (die Meldung nennt sie, damit die Autor:in dieselbe Aufgabe sieht) */
const templateVersions = new Map<string, number>();
/** Version der Vorlage, aus der die Aufgaben der Werkstatt-Übung stammen (undefined = keine Werkstatt-Übung) */
export const workshopVersionOf = (id: string | null | undefined): number | undefined => (id ? templateVersions.get(id) : undefined);
// Aufgaben tragen die Version, aus der sie erzeugt wurden (Task.templateVersion)
setTemplateVersionResolver((id) => templateVersions.get(id));
/** Fingerabdruck des eingehängten Pakets (gleicher Stand → nichts neu rendern) */
let appliedKey: string | null = null;
/** Hat der Server schon geantwortet (frischer Stand eingehängt) – oder ist der Versuch gescheitert bzw. hat zu lange gedauert? */
let fresh = false;
/** Titel zurückgezogener Werkstatt-Übungen (nur Lehrkräfte laden sie, für Serien-/Plan-Editor) */
let withdrawn = new Map<string, string>();

// ---------------------------------------------------------------------------
// Kleiner Speicher: Versionszähler, den Seiten abonnieren, wenn sie vom Katalog abhängen

let version = 0;
const listeners = new Set<() => void>();
const bump = () => { version++; for (const listener of [...listeners]) listener(); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const getVersion = () => version;

/** Zähler des Werkstatt-Stands: ändert sich, sobald Übungen oder Abschnitte neu eingehängt wurden (Seiten rendern dann neu) */
export const workshopVersion = getVersion;
export function useWorkshopVersion(): number {
  return useSyncExternalStore(subscribe, getVersion, getVersion);
}
/** Hat der Server den Werkstatt-Stand schon geliefert? (Vorher kann eine unbekannte w-…-Übung noch kommen.) */
export const workshopFresh = () => fresh;
/** Seite abonnieren, solange der frische Werkstatt-Stand noch aussteht: true = „Lädt …“ statt „gibt es nicht“ zeigen */
export function useWorkshopPending(): boolean {
  useWorkshopVersion();
  return !fresh;
}
/** Nach dieser Zeit zeigt „Lädt …“ zu „Lädt noch …“ (der Abruf läuft weiter; „gibt es nicht“ gilt erst, wenn er beendet ist) */
const SLOW_MS = 8000;
/** Längste Wartezeit eines Abrufs: danach gilt er als gescheitert (Neuversuch folgt) */
const FETCH_TIMEOUT_MS = 30000;
let slow = false;
/** Dauert das Laden des Werkstatt-Stands ungewöhnlich lange? (Dann „Lädt noch …“ zeigen.) */
export function useWorkshopSlow(): boolean {
  useWorkshopVersion();
  return slow && !fresh;
}
function settle() {
  if (fresh) return;
  fresh = true;
  bump();
}

/** Titel einer zurückgezogenen Werkstatt-Übung („… (zurückgezogen)“), falls geladen */
export const withdrawnTitle = (id: string): string | undefined => withdrawn.get(id);
/** Zurückgezogene Übungen für die Titel in den Editoren laden (Lehrkräfte); Fehler bleiben still */
let wantsWithdrawn = false;
export async function loadWithdrawnTitles(): Promise<void> {
  wantsWithdrawn = true;
  try {
    const list = await api.withdrawnBlocks();
    const next = new Map(list.map((item) => [item.id, item.title]));
    if (next.size === withdrawn.size && [...next].every(([id, title]) => withdrawn.get(id) === title)) return;
    withdrawn = next;
    bump();
  } catch { /* dann bleibt die ID stehen */ }
}

/** Laufende Runden: solange eine Runde gespielt wird, bleibt der eingehängte Stand, wie er ist (ein Zurückziehen mitten in der Runde soll die Seite nicht ersetzen) */
let holds = 0;
let deferred: WorkshopPublishedBundle | null = null;
/** Stand einfrieren, bis die zurückgegebene Funktion aufgerufen wird; ein inzwischen eingetroffener neuer Stand wird dann eingehängt */
export function holdWorkshop(): () => void {
  holds++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds--;
    if (holds === 0 && deferred) { const next = deferred; deferred = null; applyWorkshopBundle(next); }
  };
}
/** Eine Runde (Üben, Serie, Hausaufgabe) läuft, solange die Komponente eingehängt ist: der Stand bleibt stehen */
export function useWorkshopHold() {
  useEffect(() => holdWorkshop(), []);
}

/** Stand einhängen (ersetzt vorher eingehängte Werkstatt-Übungen und -Abschnitte) */
export function applyWorkshopBundle(bundle: WorkshopPublishedBundle, serialized?: string) {
  if (holds > 0) { deferred = bundle; return; }
  const key = serialized ?? JSON.stringify(bundle);
  if (key === appliedKey) return;
  for (const id of applied.blocks) unregisterWorkshopBlock(id);
  for (const id of applied.sections) unregisterWorkshopSection(id);
  applied = { blocks: [], sections: [] };
  templateVersions.clear();
  for (const section of bundle.sections ?? []) {
    try { if (!registerWorkshopSection(section)) applied.sections.push(section.id); } catch (error) { console.warn("Werkstatt-Abschnitt", section.id, error); }
  }
  for (const block of bundle.blocks ?? []) {
    try {
      const error = registerWorkshopBlock({ id: block.id, sectionId: block.sectionId, template: normalizeTemplate(block.template as WorkshopTemplate) });
      if (error) console.warn("Werkstatt-Übung", block.id, error); else { applied.blocks.push(block.id); if (typeof block.version === "number") templateVersions.set(block.id, block.version); }
    } catch (error) { console.warn("Werkstatt-Übung", block.id, error); }
  }
  // Textkorrekturen eingebauter Übungen (gelten ab der nächsten erzeugten Aufgabe)
  try { setTextFixes(bundle.textFixes ?? []); } catch (error) { console.warn("Textkorrekturen", error); }
  appliedKey = key;
  bump();
}

function readCache(): WorkshopPublishedBundle | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as WorkshopPublishedBundle) : null;
  } catch { return null; }
}
let cachedKey: string | null = null;
function writeCache(serialized: string) {
  // unveränderter Stand: nichts neu schreiben
  if (serialized === cachedKey) return;
  // Speicher voll oder gesperrt (Quota): der Rückfall fehlt dann, mehr nicht
  try { localStorage.setItem(CACHE_KEY, serialized); cachedKey = serialized; } catch { /* nichts zu tun */ }
}

/** Letzter Ladeversuch gescheitert (Server nicht erreichbar) – dann wird automatisch mit wachsendem Abstand neu versucht */
let failed = false;
let lastTry = 0;
let inflight: Promise<boolean> | null = null;
let inflightControl: AbortController | null = null;
/** Zähler der Abrufe: nur die Antwort des neuesten gilt (sonst überschreibt eine späte alte den frischen Stand) */
let generation = 0;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let retryStep = 0;
/** Ist das Laden des Werkstatt-Stands gescheitert? (Dann „Konnte nicht geladen werden“ statt „gibt es nicht“.) */
export const workshopFailed = () => failed;
export function useWorkshopFailed(): boolean {
  useWorkshopVersion();
  return failed;
}

function scheduleRetry() {
  if (retryTimer) return;
  const wait = Math.min(60000, 3000 * 2 ** retryStep++);
  // nur bei sichtbarem Tab; ein versteckter Tab versucht es beim Zurückkehren (siehe loadWorkshopBlocks)
  retryTimer = setTimeout(() => { retryTimer = null; if (document.visibilityState === "visible") void reloadWorkshopBlocks(); }, wait);
}

/**
 * Neu vom Server laden und einhängen. Bei Fehler bleibt der alte Stand. Läuft schon ein Abruf, wird er mitbenutzt –
 * außer mit `fresh` (nach Freigeben/Zurückziehen im Editor): dann beginnt ein neuer, der alte wird verworfen.
 */
export function reloadWorkshopBlocks(options: { fresh?: boolean } = {}): Promise<boolean> {
  if (inflight && !options.fresh) return inflight;
  if (options.fresh) inflightControl?.abort();
  lastTry = Date.now();
  const mine = ++generation;
  const control = new AbortController();
  inflightControl = control;
  const timeout = setTimeout(() => control.abort(), FETCH_TIMEOUT_MS);
  const run = (async () => {
    try {
      const bundle = await api.workshopPublished(control.signal);
      if (mine !== generation) return false;
      const serialized = JSON.stringify(bundle); // nur einmal serialisieren: für Vergleich und Zwischenspeicher
      applyWorkshopBundle(bundle, serialized);
      writeCache(serialized);
      if (wantsWithdrawn) void loadWithdrawnTitles();
      const wasFailed = failed;
      failed = false;
      retryStep = 0;
      fresh = true;
      if (wasFailed) bump();
      bump();
      return true;
    } catch {
      // von einem neueren Abruf abgelöst: der entscheidet
      if (mine !== generation) return false;
      // Server nicht erreichbar: ohne eingehängten Stand wenigstens der gemerkte
      if (appliedKey === null) { const cached = readCache(); if (cached) applyWorkshopBundle(cached); }
      failed = true;
      scheduleRetry();
      settle();
      bump();
      return false;
    } finally { clearTimeout(timeout); if (mine === generation) { inflight = null; inflightControl = null; } }
  })();
  inflight = run;
  return run;
}

/** Höchstens alle `gapMs` neu laden (der Server antwortet mit ETag, ein unveränderter Stand kostet fast nichts) */
export function refreshWorkshop(gapMs = 30000) {
  if (Date.now() - lastTry < gapMs) return;
  void reloadWorkshopBlocks();
}

const WORKSHOP_ID = /\bw-[0-9a-f]{6,}\b/g;
/** Kommen in den Daten (Hausaufgaben, Freigaben, Pläne …) Werkstatt-Übungen vor, die dieser Tab noch nicht kennt, gleich neu laden */
export function noteWorkshopIds(data: unknown) {
  let text: string;
  try { text = JSON.stringify(data) ?? ""; } catch { return; }
  const ids = text.match(WORKSHOP_ID);
  if (ids && ids.some((id) => !isWorkshopManaged(id))) refreshWorkshop(10000);
}
/** Seite mit Hausaufgaben/Freigaben: beim Einhängen neu laden und bei unbekannten w-…-Übungen in den Daten nachziehen */
export function useWorkshopRefresh(...data: unknown[]) {
  useEffect(() => { refreshWorkshop(5000); }, []);
  useEffect(() => { for (const item of data) if (item) noteWorkshopIds(item); }, data); // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * Beim Start: den gemerkten Stand sofort einhängen und den frischen im Hintergrund holen (er löst einen neuen Render aus).
 * Die App rendert sofort (kein weißer Bildschirm); wo eine Werkstatt-Übung noch fehlt, steht „Lädt …“ (useWorkshopPending),
 * bis der Server geantwortet hat (nach SLOW_MS „Lädt noch …“); „unbekannt“ gilt erst, wenn der Abruf beendet ist.
 */
export async function loadWorkshopBlocks(): Promise<void> {
  try {
    const cached = readCache();
    if (cached) applyWorkshopBundle(cached);
    const timer = setTimeout(() => { if (!fresh) { slow = true; bump(); } }, SLOW_MS);
    // Ein offener Tab kennt neu freigegebene/zurückgezogene Übungen sonst erst nach Neuladen: beim Zurückkehren nachziehen
    // (war der letzte Versuch gescheitert, gleich neu versuchen – im versteckten Tab ruhte der Neuversuch)
    const again = () => { if (document.visibilityState !== "visible") return; if (failed) void reloadWorkshopBlocks(); else refreshWorkshop(30000); };
    document.addEventListener("visibilitychange", again);
    window.addEventListener("focus", again);
    await reloadWorkshopBlocks();
    clearTimeout(timer);
  } catch { /* ohne Werkstatt weiter */ }
}
