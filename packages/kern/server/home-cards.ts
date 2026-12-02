// GET /api/home-cards: Challenges, Duelle (und in Merici Tests) der Startseite eines Kindes in einer Antwort – ein Abruf alle
// 60 s statt drei. Die Teile kommen aus denselben Funktionen wie my-challenges, my-duels und my-exams (Zwischenspeicher: cache.ts);
// Tests (`exams`) sind zeitkritisch (Startcode, Abgabe) und bleiben ungepuffert.
import { Hono } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { BlockCatalog } from "@app/server/blocks.ts";
import type { Db, UserRow } from "@app/server/db.ts";
import { HttpError } from "./errors.ts";
import { studentChallenges } from "./challenge/challenges.ts";
import { studentDuels } from "./challenge/duels.ts";
import { HOME_CARDS_FAST_MS, HOME_CARDS_SLOW_MS, type HomeCards } from "../src/shared/home-cards.ts";

export interface HomeCardDeps {
  db: Db;
  catalog: BlockCatalog;
  /** Karten der Tests (nur Merici): immer frisch */
  exams?: (user: UserRow) => unknown[];
  /** gibt es für dieses Kind einen geplanten oder laufenden Test? Dann fragt der Client alle 15 s statt alle 60 s */
  examsSoon?: (user: UserRow) => boolean;
  /** Demo-Modus: Demo-Kinder zählen bei „übt gerade“ mit */
  demo?: boolean;
}

export function homeCardRoutes({ db, catalog, exams, examsSoon, demo = false }: HomeCardDeps) {
  const app = new Hono<AppEnv>();
  app.get("/home-cards", (c) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (user.role !== "student") throw new HttpError(403, "Das ist für Schüler:innen.");
    // Jeder Teil für sich: ein Fehler in einem Teil (z. B. Challenges) darf die anderen Karten (Tests!) nicht mitreißen
    const part = <T,>(name: string, fallback: T, read: () => T): T => {
      try { return read(); } catch (error) { console.error(`[home-cards] ${name} fehlgeschlagen (Kind ${user.id}):`, error); return fallback; }
    };
    const body: HomeCards = {
      challenges: part("challenges", [], () => studentChallenges(db, catalog, user, demo)),
      duels: part("duels", [], () => studentDuels(db, catalog, user, demo)),
      exams: part("exams", [], () => (exams ? exams(user) : [])),
      refreshMs: part("examsSoon", false, () => examsSoon?.(user) ?? false) ? HOME_CARDS_FAST_MS : HOME_CARDS_SLOW_MS,
    };
    return c.json(body);
  });
  return app;
}
