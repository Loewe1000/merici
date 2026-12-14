// Entwürfe (Mathe, Physik): Kapitel und Übungen mit `entwurf` im Code sind erst nach „Veröffentlichen“ für alle da.
// Tabelle, Regel und Katalogsperre: @schule/kern/server/entwurf.ts (applyDrafts macht aus einem Entwurf `ready = false, draft = true`).
//
// Hier: die Weiche für Mathe und Physik (Prüfstand aus reviews.ts, Katalog der Werkstatt). Routen und Liste: @schule/kern/server/entwurf-routes.ts.
//   GET  /api/content/published            öffentlich: { chapters, blocks } der Veröffentlichten (klein, ohne Geheimnisse)
//   GET  /api/admin/content/drafts          Admins und Lehrkräfte mit Recht „Aufgaben prüfen“: Entwürfe mit Prüfstand
//   POST /api/admin/content/publish         nur Admins: { kind, id } sofort für alle (ohne Deploy)
//   POST /api/admin/content/unpublish       nur Admins: wieder Entwurf
// Entwürfe sehen und testen: Admins und Lehrkräfte mit dem Recht „review“ (canSeeDrafts). Zuweisen bleibt für Entwürfe immer gesperrt.
//
// Nach dem Veröffentlichen: Katalog des Servers in place neu bauen (refreshCatalog), Zwischenspeicher leeren (der Katalog-Stempel des
// Klassen-Workers hängt daran), damit Kinder es nach spätestens einem Neuladen sehen.
import type { BlockCatalog } from "@app/server/blocks.ts";
import type { Config } from "@app/server/config.ts";
import type { Db, UserRow } from "@app/server/db.ts";
import { hasRight } from "@schule/kern/server/rights.ts";
import { isAdmin } from "@schule/kern/server/sessions.ts";
import { invalidateAll } from "@schule/kern/server/cache.ts";
import { isDraftEntry } from "@schule/kern/server/entwurf.ts";
import {
  adminRoutesOf, bookDraftTargets, bookTargetExists, entwurfListeOf, publishedRoutesOf, setPublishedOf,
  type DraftBookSource, type EntwurfRoutesDeps,
} from "@schule/kern/server/entwurf-routes.ts";
import type { EntwurfListe, PublishedList } from "@schule/kern/src/shared/entwurf.ts";
import { pruefstaende, type Fingerprinter } from "./reviews.ts";
import { refreshCatalog } from "./workshop.ts";

/** Bücher aus dem Inhalt der App, soweit der Baustein sie liest (`entwurf` steht in den Typen der App, die Entwürfe unterstützt) */
const loadBooks = async (): Promise<DraftBookSource[]> => (await import("@app/src/content/index.ts")).books as unknown as DraftBookSource[];

export interface EntwurfDeps { db: Db; config: Config; catalog: BlockCatalog; prints: Fingerprinter }

/** Entwürfe sehen und testen: Admins und Lehrkräfte mit dem Recht „review“ (Aufgaben prüfen) */
export const canSeeDrafts = (db: Db, config: Config, user: UserRow | null | undefined): boolean => hasRight(db, config, user, "review");
/** Veröffentlichen und Zurückziehen: nur Admins */
export const canPublishDrafts = (config: Config, user: UserRow | null | undefined): boolean => !!user && user.role === "teacher" && isAdmin(user, config);

/** Weiche zum gemeinsamen Baustein: Bücher der App, Prüfstand, nach dem Veröffentlichen den Katalog neu bauen */
function routeDeps(deps: EntwurfDeps): EntwurfRoutesDeps {
  // nur Übungen mit Aufgaben (Generator) zählen
  const hasTasks = (id: string) => { const entry = deps.catalog.get(id); return !!entry && (entry.ready || isDraftEntry(entry)); };
  return {
    db: deps.db,
    targets: async (published) => bookDraftTargets(await loadBooks(), hasTasks, published),
    exists: async (kind, id) => bookTargetExists(await loadBooks(), kind, id),
    canSee: (user) => canSeeDrafts(deps.db, deps.config, user),
    canPublish: (user) => canPublishDrafts(deps.config, user),
    pruefstaende: (idSets) => pruefstaende(deps, idSets.map((ids) => new Set(ids))),
    afterChange: async () => {
      await refreshCatalog(deps.catalog, deps.db);
      invalidateAll(deps.db);
    },
    notAllowed: "Entwürfe sehen nur Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“.",
  };
}

/** Liste der Entwürfe mit Prüfstand (für Berechtigte) */
export const entwurfListe = (deps: EntwurfDeps, user: UserRow): Promise<EntwurfListe> => entwurfListeOf(routeDeps(deps), user);

/** Veröffentlichen (true) oder zurückziehen (false); nur Admins. Baut den Katalog neu und leert die Zwischenspeicher. */
export const setContentPublished = (deps: EntwurfDeps, user: UserRow | null | undefined, kind: unknown, id: unknown, published: boolean): Promise<PublishedList> =>
  setPublishedOf(routeDeps(deps), user, kind, id, published);

/** /api/content/published: öffentlich, für alle */
export const contentPublishedRoutes = (deps: Pick<EntwurfDeps, "db">) => publishedRoutesOf(deps.db);

/** /api/admin/content: Liste (Berechtigte) und Veröffentlichen/Zurückziehen (Admins) */
export const contentAdminRoutes = (deps: EntwurfDeps) => adminRoutesOf(routeDeps(deps));
