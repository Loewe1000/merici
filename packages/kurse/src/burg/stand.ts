// Spielstand von Crypto-Castle, soweit Merici ihn kennt: welche Schlösser offen sind und welche Wappen gefunden. Alles andere (Platz der Figur,
// Stellung der Apparate, Notizen) reicht Merici nur durch. Dazu die Auswahl der Themen und was daraus folgt. Kein DOM, kein Datenbankzugriff.
import { BURG_BEREICHE, BURG_STANDARD } from "./aufgaben.generated.ts";
import type { BurgBereichId } from "./ids.ts";
import { teileVon } from "./schalten.ts";

export { BURG_IDS, istBurgBereich, type BurgBereichId } from "./ids.ts";

/** loest: Schlösser und Wappen („frag:…“), die danach offen sind */
export interface BurgAufgabe { id: string; name: string; loest: string[] }
/** minuten: geschätzt, mit Erklärungen; braucht: Themen, die dann auch dabei sind */
export interface BurgThema { id: string; name: string; minuten: number; pflicht?: boolean; braucht?: string[] }
/** fest: Minuten für die Wege; fundstuecke: F3b ist eine Fassung von F3, passend zur Auswahl; plaene: was zu welchen Auswahlen gehört (aufgaben: Stellen in der Liste darüber, wahlen: durch Leerzeichen getrennt) */
export interface BurgBereichDaten {
  fest: number;
  themen: BurgThema[];
  aufgaben: BurgAufgabe[];
  plaene: { neu: number; ueben: number; fundstuecke: string[]; aufgaben: number[]; wahlen: string }[];
}

// ---------------------------------------------------------------------------
// Auswahl der Lehrkraft: Themen von Turm, Burghof und Gruft, dazu, was davon in der Schatzhöhle vorkommt

export const BURG_TEILE = { c: "burg-turm", s: "burg-hof", a: "burg-gruft" } as const satisfies Record<string, BurgBereichId>;
export type BurgTeil = keyof typeof BURG_TEILE;
const TEILE = Object.keys(BURG_TEILE) as BurgTeil[];
/** themen: z. B. c1, s4; ein Bereich ohne Thema ist abgewählt. hoehle: woraus die Schatzhöhle Aufgaben stellt, leer: Sie ist abgewählt. */
export interface BurgWahl { themen: string[]; hoehle: BurgTeil[] }

export const burgThemen = (bereich: BurgBereichId): BurgThema[] => BURG_BEREICHE[bereich].themen;
export const burgFest = (bereich: BurgBereichId): number => BURG_BEREICHE[bereich].fest;
const code = (themen: readonly string[], teil: BurgTeil) => teil + burgThemen(BURG_TEILE[teil]).filter((t) => themen.includes(t.id)).map((t) => t.id.slice(1)).join("");
/** „c12345-s124-a123“, ohne Turm „s124-a123“ */
export const wahlCode = (wahl: BurgWahl): string => teileVon(wahl.themen).map((teil) => code(wahl.themen, teil)).join("-");
/** Ist der Bereich dabei? */
export const istDabei = (wahl: BurgWahl, bereich: BurgBereichId): boolean => (bereich === "burg-hoehle" ? wahl.hoehle.length > 0 : teileVon(wahl.themen).some((teil) => BURG_TEILE[teil] === bereich));

/** Gültig (bekannte Themen, mindestens ein Bereich, darin Pflicht und Voraussetzungen, Höhle nur aus gewählten Bereichen)? Dann geordnet zurück, sonst null */
export function pruefeBurgWahl(themen: unknown, hoehle: unknown): BurgWahl | null {
  if (!Array.isArray(themen) || !Array.isArray(hoehle)) return null;
  const alle = TEILE.flatMap((teil) => burgThemen(BURG_TEILE[teil])), teile = TEILE.filter((teil) => hoehle.includes(teil));
  if (!themen.every((id) => alle.some((t) => t.id === id))) return null;
  const da = teileVon(themen as string[]);
  if (!da.length || !hoehle.every((teil) => (da as unknown[]).includes(teil))) return null;
  if (alle.some((t) => (themen.includes(t.id) ? t.braucht?.some((b) => !themen.includes(b)) : t.pflicht && da.some((teil) => t.id.startsWith(teil))))) return null;
  return { themen: alle.filter((t) => themen.includes(t.id)).map((t) => t.id), hoehle: teile };
}
/** Aus der Datenbank: „c12-s1-a1“ und „csa“ (leer: ohne Schatzhöhle) */
export const leseBurgWahl = (themen: string, hoehle: string): BurgWahl | null =>
  pruefeBurgWahl(themen.split("-").flatMap((teil) => [...teil.slice(1)].map((n) => teil[0] + n)), [...hoehle]);
export const STANDARD_WAHL: BurgWahl = leseBurgWahl(BURG_STANDARD, "csa")!;
/** Alles, was in einer der Auswahlen vorkommt (Kind in mehreren Klassen) */
export const vereinige = (wahlen: readonly BurgWahl[]): BurgWahl => pruefeBurgWahl(wahlen.flatMap((w) => w.themen), wahlen.flatMap((w) => w.hoehle)) ?? STANDARD_WAHL;

/** Ist der Bereich abgewählt, gilt für ihn die Vorgabe: So lässt er sich ausprobieren, und alte Spielstände bleiben lesbar. */
const mitBereich = (wahl: BurgWahl, bereich: BurgBereichId): BurgWahl =>
  istDabei(wahl, bereich) ? wahl : bereich === "burg-hoehle" ? { ...wahl, hoehle: teileVon(wahl.themen) } : { ...wahl, themen: [...wahl.themen, ...STANDARD_WAHL.themen.filter((id) => BURG_TEILE[id[0] as BurgTeil] === bereich)] };

/** Ein Bereich mit einer Auswahl. k und g versteht das Spiel (leseWahl in chapters.js): g sind Wappen, die schon da sind */
export interface BurgPlan { k: string; g: string; neu: number; ueben: number; fundstuecke: string[]; themen: string[]; aufgaben: BurgAufgabe[] }
export function burgPlan(bereich: BurgBereichId, gewaehlt: BurgWahl): BurgPlan {
  const wahl = mitBereich(gewaehlt, bereich), daten = BURG_BEREICHE[bereich], hier = bereich === "burg-hoehle" ? wahl.hoehle : TEILE.filter((teil) => BURG_TEILE[teil] === bereich);
  const k = hier.map((teil) => code(wahl.themen, teil)).join("-"), plan = daten.plaene.find((p) => p.wahlen.split(" ").includes(k));
  if (!plan) throw new Error(`Crypto-Castle: Zu ${bereich} mit ${k} gibt es keinen Plan`);
  return {
    ...(bereich === "burg-hoehle" ? { k: `${k}-f2`, g: hier.join("") } : { k, g: "" }),
    neu: plan.neu, ueben: plan.ueben, fundstuecke: plan.fundstuecke,
    themen: hier.flatMap((teil) => burgThemen(BURG_TEILE[teil])).filter((t) => wahl.themen.includes(t.id)).map((t) => t.name),
    aufgaben: plan.aufgaben.map((i) => daten.aufgaben[i]),
  };
}

// ---------------------------------------------------------------------------
// Spielstand

export interface BurgStand {
  /** offene Schlösser */
  solved: string[];
  /** gefundene Wappen */
  frags: string[];
  read: string[];
  /** Spielzeit in Sekunden */
  time: number;
  memo: string;
  flags: Record<string, unknown>;
  [mehr: string]: unknown;
}

const texte = (x: unknown): string[] => (Array.isArray(x) ? [...new Set(x.filter((y): y is string => typeof y === "string" && y.length <= 60))].slice(0, 500) : []);
const ding = (x: unknown): Record<string, unknown> => (x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

/** Lesbar? Dann mit geprüften Listen zurück, sonst null */
export function pruefeBurgStand(roh: unknown): BurgStand | null {
  if (!roh || typeof roh !== "object" || Array.isArray(roh)) return null;
  const s = roh as Record<string, unknown>;
  if (!Array.isArray(s.solved) || !Array.isArray(s.frags)) return null;
  return {
    ...s,
    solved: texte(s.solved), frags: texte(s.frags), read: texte(s.read),
    time: typeof s.time === "number" && Number.isFinite(s.time) && s.time > 0 ? s.time : 0,
    memo: typeof s.memo === "string" ? s.memo.slice(0, 2000) : "",
    flags: ding(s.flags), hints: ding(s.hints), qtime: ding(s.qtime), mech: ding(s.mech),
  };
}

const offen = (stand: BurgStand, schloss: string) => (schloss.startsWith("frag:") ? stand.frags.includes(schloss.slice(5)) : stand.solved.includes(schloss));
export const geloest = (stand: BurgStand, aufgabe: BurgAufgabe): boolean => aufgabe.loest.every((d) => offen(stand, d));
/** Die Aufgabe, die gerade dran ist, oder undefined, wenn alles gelöst ist */
export const naechsteAufgabe = (plan: BurgPlan, stand: BurgStand | null): BurgAufgabe | undefined => plan.aufgaben.find((a) => !stand || !geloest(stand, a));
export const zaehleBurg = (plan: BurgPlan, stand: BurgStand | null): { geloest: number; von: number } => ({ geloest: stand ? plan.aufgaben.filter((a) => geloest(stand, a)).length : 0, von: plan.aufgaben.length });
export const burgGeschafft = (plan: BurgPlan, stand: BurgStand | null): boolean => !naechsteAufgabe(plan, stand);

/** Die nächste Aufgabe als gelöst eintragen (Lehrkraft hilft weiter). Das Spiel holt beim Laden nach, was dazugehört (flags.ausCode). */
export function ueberspringe(plan: BurgPlan, stand: BurgStand): { stand: BurgStand; aufgabe: BurgAufgabe } | null {
  const aufgabe = naechsteAufgabe(plan, stand);
  if (!aufgabe) return null;
  const neu: BurgStand = { ...stand, solved: [...stand.solved], frags: [...stand.frags], flags: { ...stand.flags, begun: true, ausCode: true } };
  for (const d of aufgabe.loest) {
    const [liste, name] = d.startsWith("frag:") ? [neu.frags, d.slice(5)] : [neu.solved, d];
    if (!liste.includes(name)) liste.push(name);
  }
  neu.uebersprungen = [...new Set([...texte(stand.uebersprungen), ...aufgabe.loest])];
  return { stand: neu, aufgabe };
}
