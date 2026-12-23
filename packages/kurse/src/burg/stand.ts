// Spielstand von Crypto-Castle, soweit Merici ihn kennt: welche Schlösser offen sind und welche Wappen gefunden. Alles andere (Platz der Figur,
// Stellung der Apparate, Notizen) reicht Merici nur durch. Kein DOM, kein Datenbankzugriff; Server und Oberfläche benutzen dieselbe Datei.
import { BURG_BEREICHE, type BurgAufgabe, type BurgBereich, type BurgBereichId } from "./aufgaben.generated.ts";

export type { BurgAufgabe, BurgBereichId };
export const BURG_IDS = Object.keys(BURG_BEREICHE) as BurgBereichId[];
export const istBurgBereich = (id: string): id is BurgBereichId => Object.hasOwn(BURG_BEREICHE, id);
export const burgBereich = (id: BurgBereichId): BurgBereich => BURG_BEREICHE[id];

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
export const pflichtAufgaben = (id: BurgBereichId): BurgAufgabe[] => burgBereich(id).aufgaben.filter((a) => !a.freiwillig);
/** Die Aufgabe, die gerade dran ist, oder undefined, wenn alles gelöst ist */
export const naechsteAufgabe = (id: BurgBereichId, stand: BurgStand | null): BurgAufgabe | undefined => pflichtAufgaben(id).find((a) => !stand || !geloest(stand, a));
export const zaehleBurg = (id: BurgBereichId, stand: BurgStand | null): { geloest: number; von: number } => {
  const alle = pflichtAufgaben(id);
  return { geloest: stand ? alle.filter((a) => geloest(stand, a)).length : 0, von: alle.length };
};
export const burgGeschafft = (id: BurgBereichId, stand: BurgStand | null): boolean => !naechsteAufgabe(id, stand);

/** Die nächste Aufgabe als gelöst eintragen (Lehrkraft hilft weiter). Das Spiel holt beim Laden nach, was dazugehört (flags.ausCode). */
export function ueberspringe(id: BurgBereichId, stand: BurgStand): { stand: BurgStand; aufgabe: BurgAufgabe } | null {
  const aufgabe = naechsteAufgabe(id, stand);
  if (!aufgabe) return null;
  const neu: BurgStand = { ...stand, solved: [...stand.solved], frags: [...stand.frags], flags: { ...stand.flags, begun: true, ausCode: true } };
  for (const d of aufgabe.loest) {
    const [liste, name] = d.startsWith("frag:") ? [neu.frags, d.slice(5)] : [neu.solved, d];
    if (!liste.includes(name)) liste.push(name);
  }
  neu.uebersprungen = [...new Set([...texte(stand.uebersprungen), ...aufgabe.loest])];
  return { stand: neu, aufgabe };
}
