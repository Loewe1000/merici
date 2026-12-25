// Entwurf eines begonnenen Levels: was das Kind eingestellt, gemessen, gewählt und getippt hat, bevor es fertig ist. Reine Logik ohne React.
// Gelesen wird streng: Der Entwurf kann aus einer älteren Fassung stammen, Unbrauchbares fällt weg, gesperrte Regler stehen immer auf dem Startwert.
import { levelStart, messplanStimmt, type Auswahl, type ErklaerLevel, type KursLevel } from "../kern/kurs";
import { schritteVon } from "../kern/ablauf";
import { tabelleAusJson } from "../kern/messtabelle";
import type { Messtabelle, SimDef, SimZustand } from "../kern/typen";

export interface LevelEntwurf {
  zustand: SimZustand;
  /** alle Zeilen, auch die eines anderen Aufbaus */
  tabelle: Messtabelle;
  /** eingetippte Antwort */
  text: string;
  wahl: number | null;
  wahlFest: boolean;
  begruendung: number | null;
  ursache: number | null;
  tipps: number;
  /** Messplan: Wahl je Frage und ob er stimmt (nur, wenn schon etwas gewählt ist) */
  plan?: (number | null)[];
  planFest?: boolean;
  /** Schritt, in dem das Kind war (kern/ablauf.ts) */
  schritt?: number;
}

/** Entwurf zum Sichern oder null, wenn noch nichts begonnen ist */
export function levelEntwurf(def: SimDef, level: KursLevel, e: LevelEntwurf): LevelEntwurf | null {
  const start = levelStart(def, level);
  const verstellt = Object.keys(start).some((id) => e.zustand[id] !== start[id]);
  const geplant = e.plan?.some((w) => w !== null) ?? false;
  const begonnen = verstellt || e.tabelle.zeilen.length > 0 || e.text.trim() !== "" || e.wahl !== null || e.begruendung !== null || e.ursache !== null || e.tipps > 0 || geplant;
  if (!begonnen) return null;
  if (geplant) return e;
  const { plan: _plan, planFest: _fest, ...ohnePlan } = e;
  return ohnePlan;
}

const option = (v: unknown, a: Auswahl | undefined): number | null => (a && Number.isInteger(v) && (v as number) >= 0 && (v as number) < a.optionen.length ? (v as number) : null);
const objekt = (v: unknown): Record<string, unknown> | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);

export function levelAusEntwurf(def: SimDef, level: KursLevel, roh: unknown): LevelEntwurf | null {
  const e = objekt(roh);
  if (!e) return null;
  const start = levelStart(def, level);
  const gesperrt = new Set(level.setup.gesperrt);
  const werte = objekt(e.zustand) ?? {};
  const eigene = Object.entries(werte).filter((kv): kv is [string, number | boolean] => kv[0] in start && !gesperrt.has(kv[0]) && typeof kv[1] === typeof start[kv[0]]);
  const ziel = level.ziel;
  const wahl = option(e.wahl, ziel.typ === "vorhersage" ? ziel.vorhersage : undefined);
  const roherPlan = Array.isArray(e.plan) ? e.plan : [];
  const plan = level.messplan?.map((f, i) => option(roherPlan[i], f));
  return levelEntwurf(def, level, {
    // „fest“ nur, wenn der Plan auch zur jetzigen Fassung des Levels passt
    ...(plan ? { plan, planFest: e.planFest === true && messplanStimmt(level.messplan!, plan) } : {}),
    zustand: def.normalisiere({ ...start, ...Object.fromEntries(eigene) }),
    tabelle: tabelleAusJson(e.tabelle, def),
    text: typeof e.text === "string" ? e.text.slice(0, 100) : "",
    wahl,
    wahlFest: wahl !== null && e.wahlFest === true,
    begruendung: option(e.begruendung, ziel.typ === "vorhersage" ? ziel.begruendung : undefined),
    ursache: option(e.ursache, ziel.typ === "fehlersuche" ? ziel.ursache : undefined),
    ...(typeof e.schritt === "number" && e.schritt > 0 ? { schritt: Math.min(schritteVon(level).length - 1, Math.floor(e.schritt)) } : {}),
    tipps: typeof e.tipps === "number" ? Math.max(0, Math.min(level.tipps.length, Math.floor(e.tipps))) : 0,
  });
}

/** Erklär-Level: gewählte Antworten je Frage */
export const erklaerEntwurf = (wahl: (number | null)[]): { wahl: (number | null)[] } | null => (wahl.some((w) => w !== null) ? { wahl } : null);
export function erklaerAusEntwurf(level: ErklaerLevel, roh: unknown): (number | null)[] | null {
  const wahl = objekt(roh)?.wahl;
  return Array.isArray(wahl) ? level.fragen.map((f, i) => option(wahl[i], f)) : null;
}
