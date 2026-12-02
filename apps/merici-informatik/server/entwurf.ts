// Entwürfe in Merici Informatik: Kapitel und Übungen der Bücher (src/content/catalog.ts, ENTWURF_KAPITEL/ENTWURF_ABSCHNITTE)
// und Kurse bzw. Kurskapitel (server/course-catalog.app.ts, `entwurf`). Routen, Liste und Tabelle kommen aus dem Kern
// (@schule/kern/server/entwurf-routes.ts, entwurf.ts); die Kurs-Sperre aus dem Kurs-Paket (course-access.ts).
// Sehen und testen dürfen Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“ (wie in Mathe), veröffentlichen nur Admins.
// Kurse im Entwurf bleiben nur für Admins (die Prüfung umfasst nur die Übungen der Bücher).
import type { Config } from "./config.ts";
import type { Db, UserRow } from "./db.ts";
import type { BlockCatalog } from "./blocks.ts";
import { isAdmin } from "./sessions.ts";
import { hasRight } from "./rights.ts";
import { pruefstaende, type Fingerprinter } from "@schule/kern/server/reviews.ts";
import { books } from "../src/content/index.ts";
import { invalidateAll } from "@schule/kern/server/cache.ts";
import { readPublished, reapplyDrafts } from "@schule/kern/server/entwurf.ts";
import {
  adminRoutesOf, bookDraftTargets, bookTargetExists, entwurfListeOf, publishedRoutesOf, setPublishedOf, type EntwurfRoutesDeps,
} from "@schule/kern/server/entwurf-routes.ts";
import type { EntwurfListe, PublishedList } from "@schule/kern/src/shared/entwurf.ts";
import { courseDraftTargets, courseTargetExists } from "@schule/kurse/server/course-entwurf.ts";

export interface EntwurfDeps { db: Db; config: Config; catalog: BlockCatalog; /** Prüfstand je Eintrag aus der Prüfung der Aufgaben */ prints?: Fingerprinter }

/** Entwürfe sehen und testen: Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“ */
export const canSeeDrafts = (db: Db, config: Config, user: UserRow | null | undefined): boolean => hasRight(db, config, user, "review");
/** Veröffentlichen und zurückziehen: nur Admins */
export const canPublishDrafts = (config: Config, user: UserRow | null | undefined): boolean => !!user && user.role === "teacher" && isAdmin(user, config);

function routeDeps(deps: EntwurfDeps): EntwurfRoutesDeps {
  const hasTasks = (id: string) => { const entry = deps.catalog.get(id); return !!entry && (entry.ready || entry.draft === true); };
  return {
    db: deps.db,
    targets: (published) => [...bookDraftTargets(books, hasTasks, published), ...courseDraftTargets(published)],
    exists: (kind, id) => bookTargetExists(books, kind, id) || courseTargetExists(kind, id),
    canSee: (user) => canSeeDrafts(deps.db, deps.config, user),
    canPublish: (user) => canPublishDrafts(deps.config, user),
    ...(deps.prints ? { pruefstaende: (idSets: readonly ReadonlySet<string>[]) => pruefstaende({ db: deps.db, catalog: deps.catalog, prints: deps.prints! }, idSets) } : {}),
    afterChange: () => {
      // Katalog in place neu sperren; Kurs-Entwürfe liest das Kurs-Paket bei jeder Anfrage aus der Tabelle
      reapplyDrafts(deps.catalog, books, readPublished(deps.db));
      invalidateAll(deps.db);
    },
    notAllowed: "Entwürfe sehen nur Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“.",
  };
}

export const entwurfListe = (deps: EntwurfDeps, user: UserRow): Promise<EntwurfListe> => entwurfListeOf(routeDeps(deps), user);
export const setContentPublished = (deps: EntwurfDeps, user: UserRow | null | undefined, kind: unknown, id: unknown, published: boolean): Promise<PublishedList> =>
  setPublishedOf(routeDeps(deps), user, kind, id, published);
export const contentPublishedRoutes = (deps: Pick<EntwurfDeps, "db">) => publishedRoutesOf(deps.db);
export const contentAdminRoutes = (deps: EntwurfDeps) => adminRoutesOf(routeDeps(deps));
