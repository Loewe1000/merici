// Server-Speicher für den Fortschritt in Simulations-Kursen (angemeldete Kinder). Ablauf:
//   1. Beim Öffnen der Kursseiten einmal GET /api/simkurs/progress (Zwischenspeicher + Freigaben).
//   2. `lesen` kommt aus dem Zwischenspeicher, `schreiben` ändert ihn sofort und meldet den Stand je Level gebündelt per PUT.
//      Klappt das Senden nicht, bleibt der Stand in der Warteschlange und geht beim nächsten Versuch (Zeitgeber, nächstes Schreiben,
//      Wiederkehr zum Tab) mit; beim Verlassen der Seite wird noch einmal gesendet.
//   3. Lokaler Fortschritt (localStorage) wird beim ersten Laden einmal hochgeladen; danach benutzt ihn niemand mehr.
//   4. Entwürfe begonnener Level (useEntwurf.ts) gehen nur auf Verlangen hinaus (beiSichern, Verlassen des Levels), und nur wenn der Server sie annimmt.
//   Gäste und jeder Fehler beim Laden: Status „lokal“, die Kurse laufen wie bisher mit dem lokalen Speicher.
import { beiSichern } from "@schule/kern/src/leerlauf/leerlauf-kern.mjs";
import { profil } from "@schule/kern/src/shared/profil";
import { currentSessionEpoch } from "../../api";
import { localUserKey } from "../../ui/localData";
import { KURSE } from "../kurse";
import { ladeKursStand, sendeEntwurf, sendeLevelStand, type KursZugang, type ServerLevelStand, type StandMeldung } from "./api";
import type { FortschrittSpeicher, KursStand, LevelStand } from "./fortschritt";

export type KursStatus = "neu" | "laedt" | "server" | "lokal";

interface Wartend { kursId: string; stand: LevelStand; epoche: number }

interface Zustand {
  /** Person, für die geladen wurde (localUserKey) */
  person: string;
  status: KursStatus;
  zugang: KursZugang | null;
  /** Level-id → Stand */
  stand: Map<string, LevelStand>;
  /** Level-id → Entwurf als JSON, so wie er auf dem Server liegt; null = der Server sichert keine Entwürfe */
  entwuerfe: Map<string, string> | null;
  laden: Promise<void> | null;
}

const neuerZustand = (person: string): Zustand => ({ person, status: "neu", zugang: null, stand: new Map(), entwuerfe: null, laden: null });

let z: Zustand = neuerZustand(localUserKey());
let version = 0;
const hoerer = new Set<() => void>();
const wartend = new Map<string, Wartend>();
let zeitgeber: ReturnType<typeof setTimeout> | null = null;
let sendet = false;
let fehlversuche = 0;

const melde = () => { version += 1; for (const h of [...hoerer]) h(); };
export const kursVersion = (): number => version;
export function abonniereKurse(fn: () => void): () => void { hoerer.add(fn); return () => { hoerer.delete(fn); }; }

/** Zustand passend zur aktuellen Person (wechselt das Kind am Gerät, fängt alles neu an) */
function aktuell(): Zustand {
  const person = localUserKey();
  if (z.person !== person) { z = neuerZustand(person); wartend.clear(); version += 1; }
  return z;
}

export const kursStatus = (): KursStatus => aktuell().status;
export const kursZugang = (): KursZugang | null => aktuell().zugang;
export const serverAktiv = (): boolean => aktuell().status === "server";

const kursVonLevel = new Map<string, string>();
for (const k of KURSE) for (const kap of k.kapitel) for (const l of kap.level) kursVonLevel.set(l.id, k.id);

export function ausServer(s: ServerLevelStand): LevelStand {
  return { geschafft: s.completed, versuche: s.attempts, tipps: s.hintLevelMax, ...(s.conceptOk === null ? {} : { verstanden: s.conceptOk }), ...(typeof s.conceptAnswer === "number" ? { antwort: s.conceptAnswer } : {}), zuletzt: s.completedAt ?? new Date().toISOString() };
}
export const zuMeldung = (s: LevelStand): StandMeldung => ({ geschafft: s.geschafft, versuche: s.versuche, tipps: Math.min(3, Math.max(0, s.tipps)), ...(s.verstanden === undefined ? {} : { verstanden: s.verstanden }), ...(s.antwort === undefined ? {} : { antwort: s.antwort }) });

/** Größeres von beiden (der Server nimmt ebenfalls das Maximum) */
function vereinige(a: LevelStand | undefined, b: LevelStand): LevelStand {
  if (!a) return b;
  return { geschafft: a.geschafft || b.geschafft, versuche: Math.max(a.versuche, b.versuche), tipps: Math.max(a.tipps, b.tipps), ...(a.verstanden || b.verstanden ? { verstanden: true } : a.verstanden === false || b.verstanden === false ? { verstanden: false } : {}), ...(b.antwort !== undefined ? { antwort: b.antwort } : a.antwort !== undefined ? { antwort: a.antwort } : {}), zuletzt: a.zuletzt > b.zuletzt ? a.zuletzt : b.zuletzt };
}

// ---- Senden ----

function plane(ms: number): void {
  if (zeitgeber) clearTimeout(zeitgeber);
  zeitgeber = setTimeout(() => { zeitgeber = null; void sende(); }, ms);
}

async function sende(): Promise<void> {
  if (sendet) return;
  sendet = true;
  let neuerZugang = false;
  let fehler = false;
  try {
    for (const [levelId, w] of [...wartend]) {
      const r = await sendeLevelStand(levelId, zuMeldung(w.stand), w.epoche);
      if (r === "fehler") { fehler = true; continue; }
      if (wartend.get(levelId) === w) wartend.delete(levelId);
      if (r === "ok" && w.stand.geschafft) neuerZugang = true;
    }
  } finally { sendet = false; }
  if (fehler) { fehlversuche += 1; plane(Math.min(60_000, 3000 * 2 ** Math.min(fehlversuche, 4))); } else {
    fehlversuche = 0;
    if (wartend.size > 0) plane(300);
  }
  // ein geschafftes Level kann weitere Level öffnen (Pflichtfolge): Freigaben neu holen
  if (neuerZugang && z.status === "server") {
    const person = z.person;
    const neu = await ladeKursStand();
    if (neu && z.person === person && z.status === "server") { z.zugang = neu.access; melde(); }
  }
}

if (typeof window !== "undefined") {
  const jetzt = () => { if (wartend.size > 0) void sende(); };
  window.addEventListener("pagehide", jetzt);
  beiSichern(() => (wartend.size > 0 ? sende() : undefined)); // kurz vor dem Abmelden durch Inaktivität
  window.addEventListener("online", jetzt);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" || document.visibilityState === "visible") jetzt(); });
}

// ---- Laden ----

const flagge = (person: string) => `${profil.storage.dot}.simkurs.hochgeladen.${person}`;
function hochgeladen(person: string): boolean { try { return localStorage.getItem(flagge(person)) === "1"; } catch { return true; } }
function merkeHochgeladen(person: string): void { try { localStorage.setItem(flagge(person), "1"); } catch { /* nächstes Mal erneut: harmlos, der Server nimmt das Maximum */ } }

/** Lokalen Fortschritt einmal hochladen (nur, was auf dem Server fehlt oder weiter ist) */
async function ladeLokalesHoch(lokal: FortschrittSpeicher, zustand: Zustand): Promise<void> {
  if (zustand.person === "gast" || hochgeladen(zustand.person)) return;
  let alleOk = true;
  for (const k of KURSE) {
    const lok: KursStand = lokal.lesen(k.id);
    for (const [levelId, s] of Object.entries(lok)) {
      if (!kursVonLevel.has(levelId)) continue;
      const alt = zustand.stand.get(levelId);
      const neu = vereinige(alt, s);
      const weiter = !alt || neu.geschafft !== alt.geschafft || neu.versuche > alt.versuche || neu.tipps > alt.tipps || (neu.verstanden === true && alt.verstanden !== true) || (neu.antwort !== undefined && neu.antwort !== alt.antwort);
      if (!weiter) continue;
      const r = await sendeLevelStand(levelId, zuMeldung(neu));
      if (r === "ok") zustand.stand.set(levelId, neu);
      else if (r === "fehler") alleOk = false;
    }
  }
  if (alleOk) merkeHochgeladen(zustand.person);
}

/** Einmal je Person laden; mehrfacher Aufruf teilt dasselbe Versprechen. Nie eine Ausnahme. */
export function ladeKursZustand(lokal: FortschrittSpeicher): Promise<void> {
  const zustand = aktuell();
  if (zustand.laden) return zustand.laden;
  zustand.status = "laedt";
  melde();
  zustand.laden = (async () => {
    const antwort = await ladeKursStand();
    if (z !== zustand) return; // Person inzwischen gewechselt
    if (!antwort) { zustand.status = "lokal"; melde(); return; }
    for (const p of antwort.progress) zustand.stand.set(p.taskId, ausServer(p));
    // noch nicht gesendete Änderungen gehen vor
    for (const [id, w] of wartend) zustand.stand.set(id, vereinige(zustand.stand.get(id), w.stand));
    zustand.zugang = antwort.access;
    zustand.entwuerfe = antwort.entwuerfe ? new Map(antwort.entwuerfe.map((e) => [e.taskId, JSON.stringify(e.stand)])) : null;
    try { await ladeLokalesHoch(lokal, zustand); } catch { /* nächstes Mal */ }
    if (z !== zustand) return;
    zustand.status = "server";
    melde();
  })();
  return zustand.laden;
}

// ---- Entwürfe begonnener Level ----

/** Gesicherter Entwurf der angemeldeten Person, ungeprüft (entwurf.ts prüft ihn) */
export function leseEntwurf(levelId: string): unknown {
  const json = aktuell().entwuerfe?.get(levelId);
  return json ? (JSON.parse(json) as unknown) : null;
}

/** eine Sendung nach der anderen: Ein älterer Entwurf darf einen neueren nicht überholen */
let kette: Promise<void> = Promise.resolve();

/** Sicherung eines offenen Levels, gebunden an die Person und Anmeldung, mit der es geöffnet wurde: Danach sendet sie nichts mehr */
export function entwurfSicherung(levelId: string): { sichere(stand: object | null): Promise<void> | undefined; offen(stand: object | null): boolean } {
  const zustand = aktuell();
  const epoche = currentSessionEpoch();
  const liegt = (json: string) => (zustand.entwuerfe?.get(levelId) ?? "") === json;
  return {
    sichere(stand) {
      if (!zustand.entwuerfe) return undefined;
      const json = stand ? JSON.stringify(stand) : "";
      kette = kette.then(async () => {
        if (liegt(json) || aktuell() !== zustand || epoche !== currentSessionEpoch()) return;
        if ((await sendeEntwurf(levelId, stand, epoche)) !== "ok") return; // bleibt offen, der nächste Anlass versucht es wieder
        if (json) zustand.entwuerfe!.set(levelId, json); else zustand.entwuerfe!.delete(levelId);
      });
      return kette;
    },
    offen: (stand) => stand !== null && !liegt(JSON.stringify(stand)),
  };
}

export function serverSpeicher(): FortschrittSpeicher {
  return {
    lesen(kursId) {
      const out: KursStand = {};
      for (const [id, s] of aktuell().stand) if (kursVonLevel.get(id) === kursId) out[id] = s;
      return out;
    },
    schreiben(kursId, levelId, stand) {
      const zustand = aktuell();
      zustand.stand.set(levelId, stand);
      const alt = wartend.get(levelId);
      wartend.set(levelId, { kursId, stand: alt ? vereinige(alt.stand, stand) : stand, epoche: currentSessionEpoch() });
      plane(600);
      melde();
    },
  };
}

