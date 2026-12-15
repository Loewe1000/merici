// Nur Admins: GET /api/admin/version (Verwaltung › Version). ?pruefen=1 fragt sofort bei GitHub nach (höchstens einmal pro Minute).
// Logik in version.ts. Abschalten mit UPDATE_HINWEIS=false; anderes Repository (Fork) mit UPDATE_QUELLE=besitzer/name oder der Adresse auf github.com.

import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { Config } from "@app/server/config.ts";
import { isAdmin } from "./sessions.ts";
import { readBuildInfo } from "../build-info.ts";
import { HttpError } from "./errors.ts";
import { aktualisiererStand, eigeneVersion, releaseCache, repoAus, STANDARD_QUELLE, vergleiche } from "./version.ts";
import type { VersionsStand } from "../src/shared/version.ts";

const hinweisAn = () => !/^(false|0|nein|aus)$/i.test(process.env.UPDATE_HINWEIS?.trim() ?? "");

// MERICI_APP_DIR: Ordner der App im gemeinsamen Container (Fach-Worker teilen sich ein Arbeitsverzeichnis); sonst wie bisher der Arbeitsordner
/**
 * `pruefer` (fachunabhängige Verwaltung, Paket 17): eigene Rechteprüfung, die wirft, wenn die Anfrage die Version nicht sehen darf. Ohne Angabe
 * gilt wie bisher: angemeldete Lehrkraft und Admin des Fachs.
 */
export function versionRoutes({ config, appDir = process.env.MERICI_APP_DIR || process.cwd(), quelle, pruefer }: { config: Config; appDir?: string; quelle?: Parameters<typeof releaseCache>[0]; pruefer?: (c: Context) => void }) {
  const app = new Hono<AppEnv>();
  const hole = releaseCache(quelle ?? { repo: repoAus(process.env.UPDATE_QUELLE?.trim() || STANDARD_QUELLE) });
  app.get("/", async (c) => {
    if (pruefer) pruefer(c);
    else {
      const user = c.get("user");
      if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
      if (user.role !== "teacher" || !isAdmin(user, config)) throw new HttpError(403, "Die Version sehen nur Admins.");
    }
    const eigen = eigeneVersion(appDir, () => readBuildInfo(appDir));
    const aktualisierer = aktualisiererStand(config.databasePath);
    if (!hinweisAn()) {
      return c.json({ eigen, stand: "aus", neueste: null, neuer: 0, aenderungen: [], aktualisierer, geprueft: null, fehler: null } satisfies VersionsStand);
    }
    const { releases, fehler, geprueft } = await hole(c.req.query("pruefen") === "1");
    const vergleich = releases ? vergleiche(eigen, releases) : { stand: "unbekannt" as const, neueste: null, neuer: 0, aenderungen: [] };
    return c.json({ eigen, ...vergleich, aktualisierer, geprueft, fehler } satisfies VersionsStand);
  });
  return app;
}
