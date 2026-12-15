// Fach-Zuordnungen in der Verwaltung an der Wurzel (Plan einheitliche Anmeldung, Paket 17.1 Nr. 3): /api/verwaltung/konto/fach/:fach/* im Wurzel-Fach,
// eingehängt von verwaltungsRouten (Schalter KONTO_VERWALTUNG, ohne Konto-Sitzung 403). Dasselbe wie der Reiter „Konten“ eines Fach-Admins im Fach
// (admin-routes.ts, /fach/*), nur für ein genanntes Fach:
//
//   GET  /:fach/zuordnungen   Personen mit Zuordnung in diesem Fach (Suche, seitenweise), nur Felder dieses Fachs, nie „auch in Fach X“.
//   POST /:fach/trennen       { userId }: Verbindung lösen. Antwortet immer gleich, auch wenn es nichts zu trennen gab (kein Orakel über andere Fächer).
//                             Verlangt eine frische Anmeldung (403 konto-frisch).
//
// Wer Fach-Admin ist, sagt bei jeder Anfrage das Fach selbst (interne Route rollen-der-person), nichts wird gemerkt: Ein entzogenes Recht wirkt sofort.
// Ein fremdes, ein unbekanntes und ein nicht laufendes Fach antworten gleich (403); ein eigenes Fach ohne Antwort 503. Plattform-Admins ohne Admin-Recht im
// Fach haben dafür /konto/admin/plattform/*. Ohne Laufzeit-Import von @app.

import { Hono, type Context } from "hono";
import { HttpError, readJson } from "../errors.ts";
import { fachName } from "../../src/shared/konto-types.ts";
import type { FachRollen } from "../../src/shared/verwaltung-types.ts";
import { fachZuordnungen, startOffset, suchbegriff, text, trenneAlsFachAdmin } from "./admin-routes.ts";
import { eine } from "./db.ts";
import { FRISCH_NOETIG, KEIN_PLATTFORM_ADMIN } from "./plattform-admin.ts";
import { kontoPruefung, type KontoKontext } from "./sitzung.ts";
import { verlangeVerwaltung, type VerwaltungsSicht } from "./verwaltung-recht.ts";

export interface FachZuordnungenDeps {
  jetzt: () => number;
  /** Konto-Zusammenhang (wirft 404 ohne Konto-Schicht) */
  kontext: () => KontoKontext;
  /** Sicht der Anfrage (verwaltungsSicht) */
  sicht: (k: KontoKontext, c: Context) => VerwaltungsSicht | null;
  /** Rollen der Person in diesem Fach, frisch vom Fach; null, wenn es das Fach hier nicht gibt */
  rolleImFach: (k: KontoKontext, s: VerwaltungsSicht, fach: string) => Promise<FachRollen | null>;
}

export function fachZuordnungenRouten(deps: FachZuordnungenDeps): Hono {
  const app = new Hono();

  const alsFachAdmin = async (c: Context): Promise<{ k: KontoKontext; s: VerwaltungsSicht; fach: string }> => {
    const fach = c.req.param("fach") ?? "";
    const { k, s } = kontoPruefung(() => { const k = deps.kontext(); return { k, s: verlangeVerwaltung(deps.sicht(k, c), "lehrkraft") }; });
    const rolle = await deps.rolleImFach(k, s, fach);
    if (rolle?.status === "ok" && rolle.admin) return { k, s, fach };
    // „nicht erreichbar“ nur für Lehrkräfte dieses Fachs, sonst dieselbe Ablehnung wie in jedem fremden Fach
    const eigenes = rolle?.status === "nicht-erreichbar"
      && kontoPruefung(() => !!eine(k.roh, "SELECT 1 AS x FROM konto__zuordnung WHERE person_id = ? AND fach = ? AND rolle = 'teacher'", s.personId, fach));
    if (eigenes) throw new HttpError(503, `${fachName(fach)} ist gerade nicht erreichbar. Bitte später erneut versuchen.`, { code: "nicht-erreichbar" });
    throw new HttpError(403, KEIN_PLATTFORM_ADMIN, { code: "kein-fach-admin" });
  };

  app.get("/:fach/zuordnungen", async (c) => {
    const { k, fach } = await alsFachAdmin(c);
    return kontoPruefung(() => c.json(fachZuordnungen(k.roh, fach, { suche: suchbegriff(c), beginn: startOffset(c) })));
  });

  app.post("/:fach/trennen", async (c) => {
    const { k, s, fach } = await alsFachAdmin(c);
    if (!s.frisch) throw new HttpError(403, FRISCH_NOETIG, { code: "konto-frisch" });
    const userId = text((await readJson(c)).userId, "Person");
    return kontoPruefung(() => c.json(trenneAlsFachAdmin(k, fach, userId, new Date(deps.jetzt()).toISOString(), s.personId)));
  });

  return app;
}
