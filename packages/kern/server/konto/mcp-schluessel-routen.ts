// Ein MCP-Zugang für alle Fächer (Plan einheitliche Anmeldung, Paket 17.6): /api/verwaltung/mcp/schluessel im Wurzel-Fach, eingehängt von
// verwaltungsRouten (Schalter KONTO_VERWALTUNG, ohne ihn 404). Nur für Lehrkräfte mit Konto-Sitzung, jede Person sieht und ändert nur ihre Schlüssel.
//
//   GET    /        gültige Schlüssel, Fächer mit und ohne Rolle „MCP“, Adresse
//   POST   /        { name, faecher, bereiche }: neuer Schlüssel, einmal im Klartext. Nur mit frischer Konto-Sitzung (15 Minuten, immer, auch ohne
//                   KONTO_MCP_ABLAUF) und nur für Fächer, die die Rolle „MCP“ gerade selbst bestätigen; ein Fach ohne Antwort: 503, nichts angelegt
//   DELETE /        alle Schlüssel widerrufen
//   DELETE /:id     einen Schlüssel widerrufen

import { Hono, type Context } from "hono";
import { HttpError, readJson } from "../errors.ts";
import { fachName } from "../../src/shared/konto-types.ts";
import type { McpGesamtErstellt, McpGesamtFach, McpGesamtListe } from "../../src/shared/mcp-gesamt-types.ts";
import type { FachRollen } from "../../src/shared/verwaltung-types.ts";
import { mcpAblaufAktiv } from "./mcp-ablauf.ts";
import { legeMcpSchluesselAn, listeMcpSchluessel, pruefeSchluesselWunsch, widerrufeAlleMcpSchluessel, widerrufeMcpSchluessel } from "./mcp-schluessel.ts";
import { FRISCH_NOETIG } from "./plattform-admin.ts";
import { fachFilter } from "./sichtbare-faecher.ts";
import { kontoPruefung, type KontoKontext } from "./sitzung.ts";
import { verlangeVerwaltung, type VerwaltungsSicht } from "./verwaltung-recht.ts";

type Umgebung = Record<string, string | undefined>;

export interface McpSchluesselRoutenDeps {
  env: () => Umgebung;
  jetzt: () => number;
  kontext: () => KontoKontext;
  sicht: (k: KontoKontext, c: Context) => VerwaltungsSicht | null;
  /** Rollen der Person in allen Fächern (verwaltung-recht.ts rollenAllerFaecher) */
  rollen: (k: KontoKontext, s: VerwaltungsSicht) => Promise<FachRollen[]>;
  /** PUBLIC_URL des Wurzel-Fachs (endet auf das Fach) */
  publicUrl: string;
}

/** Adresse des gemeinsamen MCP-Servers: PUBLIC_URL des Containers, also die des Fachs ohne „/<fach>“ am Ende */
export function mcpGesamtAdresse(publicUrl: string, fach: string): string {
  const url = publicUrl.replace(/\/+$/, "");
  return `${url.endsWith(`/${fach}`) ? url.slice(0, -fach.length - 1) : url}/mcp`;
}

export const mcpGesamtBefehl = (adresse: string, token: string) => `claude mcp add --transport http merici ${adresse} --header "Authorization: Bearer ${token}"`;

const hatRolle = (f: FachRollen): McpGesamtFach => ({ fach: f.fach, rolle: f.status === "ok" ? f.lehrkraft && (f.rollen ?? []).includes("mcp") : null });

export function mcpSchluesselRouten(deps: McpSchluesselRoutenDeps): Hono {
  const app = new Hono();
  const wer = (c: Context) => kontoPruefung(() => { const k = deps.kontext(); return { k, s: verlangeVerwaltung(deps.sicht(k, c), "lehrkraft") }; });
  const opt = () => ({ jetzt: deps.jetzt(), env: deps.env() });

  app.get("/", async (c) => {
    const { k, s } = wer(c);
    const faecher = (await deps.rollen(k, s)).map(hatRolle);
    const antwort: McpGesamtListe = {
      schluessel: kontoPruefung(() => listeMcpSchluessel(k.roh, s.personId, opt())).map((x) => ({ ...x, faecher: x.faecher.filter(fachFilter(s.plattformAdmin, deps.env())) })), faecher, adresse: mcpGesamtAdresse(deps.publicUrl, k.fach), frisch: s.frisch, ablauf: mcpAblaufAktiv(deps.env()),
    };
    return c.json(antwort);
  });

  app.post("/", async (c) => {
    const { k, s } = wer(c);
    if (!s.frisch) throw new HttpError(403, FRISCH_NOETIG, { code: "konto-frisch" });
    const wunsch = pruefeSchluesselWunsch(await readJson(c));
    const rollen = (await deps.rollen(k, s)).map(hatRolle);
    const unklar = wunsch.faecher.filter((f) => rollen.find((r) => r.fach === f)?.rolle === null);
    const ohne = wunsch.faecher.filter((f) => !rollen.some((r) => r.fach === f && r.rolle !== false));
    // ein gesperrtes Fach steht wie ein unbekanntes nur mit seinem Schlüssel da
    const genannt = fachFilter(s.plattformAdmin, deps.env());
    if (ohne.length) throw new HttpError(403, `Dafür fehlt Ihnen die Rolle „MCP“: ${ohne.map((f) => (genannt(f) ? fachName(f) : f)).join(", ")}.`, { code: "keine-rolle" });
    if (unklar.length) throw new HttpError(503, `Gerade nicht erreichbar: ${unklar.map(fachName).join(", ")}. Bitte gleich noch einmal versuchen.`, { code: "nicht-erreichbar" });
    const { token, info } = kontoPruefung(() => legeMcpSchluesselAn(k.roh, s.personId, wunsch, opt()));
    const antwort: McpGesamtErstellt = { token, info, befehl: mcpGesamtBefehl(mcpGesamtAdresse(deps.publicUrl, k.fach), token) };
    return c.json(antwort, 201);
  });

  app.delete("/", (c) => {
    const { k, s } = wer(c);
    return c.json({ ok: true as const, widerrufen: kontoPruefung(() => widerrufeAlleMcpSchluessel(k.roh, s.personId, new Date(deps.jetzt()).toISOString())) });
  });

  app.delete("/:id", (c) => {
    const { k, s } = wer(c);
    if (!kontoPruefung(() => widerrufeMcpSchluessel(k.roh, s.personId, c.req.param("id"), deps.jetzt()))) throw new HttpError(404, "Diesen Schlüssel gibt es nicht (mehr).");
    return c.json({ ok: true as const });
  });
  return app;
}
