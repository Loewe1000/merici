// Liste der Aktivitäten der Oberfläche. Eigenes Modul (wie packages/kern/server/activity-registry.ts), damit die
// Anmeldung der App (@app/src/ui/activities.app) sie beim Laden schon vorfindet; gelesen wird über ./activities.

/** Was die Oberfläche von einem Lob-Anlass kennen darf (Form von PraiseReason, ohne die App-Typen) */
export interface ActivityPraiseReason { kind: string; title: string; titles?: string[]; count?: number }

export interface ActivityUi {
  id: string;
  /** Kopfzeile eines Lob-Anlasses der Aktivität (z. B. „Kapitel „x“ geschafft“); null = nicht meine Art */
  praiseHead?: (reason: ActivityPraiseReason) => string | null;
}

const registry: ActivityUi[] = [];

export function registerActivityUi(activity: ActivityUi): void {
  const at = registry.findIndex((a) => a.id === activity.id);
  if (at >= 0) registry[at] = activity; else registry.push(activity);
}

export const activityPraiseHead = (reason: ActivityPraiseReason): string | null => {
  for (const a of registry) { const head = a.praiseHead?.(reason); if (head) return head; }
  return null;
};
