// Reine Teile der Seite „Rollen“ der Verwaltung (Paket 17.2, Rollen.tsx): Marken einer Zelle, setzbare Rollen, Filter. Ohne React, testbar.
import type { FachRollen, RollenFach, RollenPerson, RollenZelle, VerwaltungIch } from "../../shared/verwaltung-types";

const fold = (text: string) => text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

/** Rollen einer Zelle als Liste (Fach-Admin zuerst, MCP zuletzt) */
export function rollenDerZelle(z: RollenZelle, katalog: readonly string[]): string[] {
  return [...(z.admin ? ["admin"] : []), ...katalog.filter((r) => z.rechte.includes(r)), ...z.rechte.filter((r) => !katalog.includes(r)), ...(z.mcp ? ["mcp"] : [])];
}

/** Setzbare Rollen eines Fachs für die anfragende Person (Fach-Admin nur mit darfAdmin) */
export const setzbar = (f: Pick<RollenFach, "katalog" | "darfAdmin">): string[] => [...(f.darfAdmin ? ["admin"] : []), ...f.katalog, "mcp"];

/** Passt die Person zu den Filtern? (rein, testbar) */
export function passt(p: RollenPerson, filter: { suche: string; fach: string; rolle: string }, faecher: readonly RollenFach[]): boolean {
  if (filter.suche && !fold(p.name).includes(fold(filter.suche.trim()))) return false;
  const imFach = (fach: string) => {
    const z = p.zellen[fach];
    if (!z) return false;
    if (!filter.rolle) return true;
    const katalog = faecher.find((f) => f.fach === fach)?.katalog ?? [];
    return rollenDerZelle(z, katalog).includes(filter.rolle);
  };
  return filter.fach ? imFach(filter.fach) : Object.keys(p.zellen).some(imFach);
}

/**
 * Fächer, die die Person im Fach-Teil sieht: Plattform-Admins alle, sonst nur Fächer mit Admin-Recht. Ein Fach ohne Antwort kann das Recht gerade nicht
 * bestätigen; es steht als „nicht erreichbar“ dabei, wenn die Person dort Lehrkraft ist, nie ein fremdes Fach.
 */
export const sichtbareFaecher = (ich: Pick<VerwaltungIch, "plattformAdmin" | "faecher">): FachRollen[] =>
  ich.plattformAdmin ? ich.faecher : ich.faecher.filter((f) => (f.status === "ok" ? f.admin : f.zugeordnet));

/** Eigene Rollen eines Fachs für die Marken in „Mein Zugang“ (Fach-Admin zuerst); null, wenn das Fach sie nicht nennt */
export const meineRollen = (f: Pick<FachRollen, "lehrkraft" | "rollen" | "admin">): string[] | null =>
  !f.lehrkraft ? [] : !f.rollen ? (f.admin ? ["admin"] : null) : [...(f.admin ? ["admin"] : []), ...f.rollen.filter((x) => x !== "admin")];
