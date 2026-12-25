// Fortschritt der Kinder: Zwischenspeicher im Browser und Abgleich mit dem Server (/api/simkurs/progress, server/course-client-progress.ts).
//   Laden:     einmal je Person GET (Stand und Freigaben). Klappt das nicht (Gast, kein Netz), läuft alles lokal weiter.
//   Schreiben: sofort im Speicher und im Ausgang (localStorage), gebündelt per PUT. Erst wenn der Server bestätigt, verlässt ein
//              Eintrag den Ausgang; ein Rest geht beim nächsten Laden mit. Der Server nimmt das Maximum, doppelt senden schadet nicht.
//   Gäste:     behalten ihren Stand nur im Browser.
// Eigene Anfrage statt der API der App, weil 401 hier kein Fehler ist: Die Level bleiben spielbar.
import { beiSichern } from "@schule/kern/src/leerlauf/leerlauf-kern.mjs";
import { profil } from "@schule/kern/src/shared/profil";
import { currentSessionEpoch, userHeaders } from "@schule/kern/src/api-basis";
import { localUserKey } from "@app/src/ui/localData";
import { gleich, leererStand, vereinige, type KursStand, type KursZugang, type LevelStand } from "./kurs";

const PFAD = "/api/simkurs/progress";
interface ServerStand { taskId: string; completed: boolean; attempts: number; hintLevelMax: number; conceptOk: boolean | null }
interface Antwort { progress: ServerStand[]; access: KursZugang }

interface Zustand {
  person: string;
  epoche: number;
  /** laedt: Antwort steht aus · server: Stand und Freigaben da · lokal: ohne Server */
  status: "neu" | "laedt" | "server" | "lokal";
  zugang: KursZugang | null;
  stand: Map<string, LevelStand>;
  ausgang: Map<string, LevelStand>;
}

const schluessel = (person: string) => `${profil.storage.dot}.kurse.${person}`;
const istStand = (v: unknown): v is LevelStand => { const s = v as LevelStand | null; return !!s && typeof s.geschafft === "boolean" && Number.isFinite(s.versuche) && Number.isFinite(s.tipps); };

function leseAusgang(person: string): Map<string, LevelStand> {
  try {
    const roh = JSON.parse(localStorage.getItem(schluessel(person)) ?? "{}") as Record<string, unknown>;
    return new Map(Object.entries(roh).filter((e): e is [string, LevelStand] => istStand(e[1])));
  } catch { return new Map(); }
}
function sichereAusgang(s: Zustand): void {
  try {
    if (s.ausgang.size) localStorage.setItem(schluessel(s.person), JSON.stringify(Object.fromEntries(s.ausgang)));
    else localStorage.removeItem(schluessel(s.person));
  } catch { /* kein Speicher: gilt dann bis zum Schließen der Seite */ }
}

function neuerZustand(): Zustand {
  const person = localUserKey();
  const ausgang = leseAusgang(person);
  return { person, epoche: currentSessionEpoch(), status: "neu", zugang: null, stand: new Map(ausgang), ausgang };
}

let z: Zustand | null = null;
let version = 0;
let zeitgeber: ReturnType<typeof setTimeout> | undefined;
let sendet = false;
let fehlversuche = 0;
const hoerer = new Set<() => void>();
const melde = () => { version += 1; for (const h of [...hoerer]) h(); };

/** Zustand der angemeldeten Person; meldet sich jemand anderes an, fängt alles neu an */
function aktuell(): Zustand {
  if (!z || z.person !== localUserKey() || z.epoche !== currentSessionEpoch()) { z = neuerZustand(); version += 1; }
  return z;
}

export const kursVersion = (): number => version;
export function abonniereKurse(fn: () => void): () => void { hoerer.add(fn); return () => { hoerer.delete(fn); }; }
export const kursStatus = (): Zustand["status"] => aktuell().status;
export const kursZugang = (): KursZugang | null => aktuell().zugang;
export const kursStand = (): KursStand => aktuell().stand;

/** Stand eines Levels ändern: sofort sichtbar, dann zum Server */
export function schreibeStand(levelId: string, aenderung: (alt: LevelStand) => Partial<LevelStand>): void {
  const s = aktuell();
  const alt = s.stand.get(levelId) ?? leererStand();
  const neu = vereinige(alt, { ...alt, ...aenderung(alt) });
  s.stand.set(levelId, neu);
  s.ausgang.set(levelId, neu);
  sichereAusgang(s);
  if (s.status === "server") plane(600);
  melde();
}

async function hole(): Promise<Antwort | null> {
  try {
    const r = await fetch(PFAD, { credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json", ...userHeaders() } });
    if (!r.ok || !(r.headers.get("content-type") ?? "").includes("application/json")) return null;
    const a = (await r.json()) as Partial<Antwort>;
    return Array.isArray(a.progress) && Array.isArray(a.access?.releasedTaskIds) ? (a as Antwort) : null;
  } catch { return null; }
}

export async function ladeKurse(): Promise<void> {
  const s = aktuell();
  if (s.status !== "neu") return;
  if (s.person === "gast") { s.status = "lokal"; melde(); return; }
  s.status = "laedt";
  melde();
  const a = await hole();
  if (aktuell() !== s) return;
  if (a) {
    for (const p of a.progress) {
      const vomServer: LevelStand = { geschafft: p.completed, versuche: p.attempts, tipps: p.hintLevelMax, ...(p.conceptOk === null ? {} : { verstanden: p.conceptOk }) };
      const offen = s.ausgang.get(p.taskId);
      s.stand.set(p.taskId, offen ? vereinige(vomServer, offen) : vomServer);
    }
    s.zugang = a.access;
    if (s.ausgang.size) plane(300);
  }
  s.status = a ? "server" : "lokal";
  melde();
}

function plane(ms: number): void {
  clearTimeout(zeitgeber);
  zeitgeber = setTimeout(() => { void sende(); }, ms);
}

/** true = erledigt (gespeichert oder vom Server abgelehnt), false = später noch einmal */
async function sendeLevel(levelId: string, s: LevelStand): Promise<{ fertig: boolean; ok: boolean }> {
  try {
    const r = await fetch(`${PFAD}/${encodeURIComponent(levelId)}`, {
      method: "PUT", credentials: "same-origin", keepalive: true,
      headers: { Accept: "application/json", "Content-Type": "application/json", ...userHeaders() },
      body: JSON.stringify(s),
    });
    return { ok: r.ok, fertig: r.ok || r.status === 400 || r.status === 403 || r.status === 404 };
  } catch { return { ok: false, fertig: false }; }
}

async function sende(): Promise<void> {
  const s = aktuell();
  if (sendet || s.status !== "server" || !s.ausgang.size) return;
  sendet = true;
  let fehler = false;
  let geschafft = false;
  try {
    for (const [levelId, stand] of [...s.ausgang]) {
      if (aktuell() !== s) return; // inzwischen ab- oder umgemeldet
      const r = await sendeLevel(levelId, stand);
      if (!r.fertig) { fehler = true; continue; }
      if (gleich(s.ausgang.get(levelId), stand)) s.ausgang.delete(levelId);
      geschafft ||= r.ok && stand.geschafft;
    }
    sichereAusgang(s);
    fehlversuche = fehler ? fehlversuche + 1 : 0;
    if (s.ausgang.size) plane(fehler ? Math.min(60_000, 3000 * 2 ** Math.min(fehlversuche, 4)) : 300);
  } finally { sendet = false; }
  // Bei Kursen mit fester Reihenfolge öffnet ein geschafftes Level das nächste
  if (geschafft) {
    const a = await hole();
    if (a && aktuell() === s) { s.zugang = a.access; melde(); }
  }
}

if (typeof window !== "undefined") {
  const jetzt = () => { void sende(); };
  window.addEventListener("pagehide", jetzt);
  window.addEventListener("online", jetzt);
  document.addEventListener("visibilitychange", jetzt);
  beiSichern(sende); // kurz vor dem Abmelden durch Inaktivität
}
