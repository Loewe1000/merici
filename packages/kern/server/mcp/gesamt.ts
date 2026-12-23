// Ein MCP-Server für alle Fächer (Plan einheitliche Anmeldung, Paket 17.6): <PUBLIC_URL>/mcp im gemeinsamen Container. Der Verteiler reicht den Pfad nur
// mit KONTO_VERWALTUNG an das Wurzel-Fach weiter, dort hängt dieser Handler unter /mcp-gesamt. Er hält selbst keine Fachlogik: Er prüft den
// Schlüssel der Konto-Person (mmg_…, konto/mcp-schluessel.ts), fragt die Fächer des Schlüssels intern unter /<fach>/mcp und reicht die Antworten durch.
//
//   tools/list   alle Fächer des Schlüssels, 3 Sekunden je Fach. Ein Fach ohne Rolle „MCP“ (403), mit abgeschaltetem MCP (404) oder ohne Antwort fehlt in
//                der Liste; ein Fach ohne Antwort nennt die Beschreibung von faecher_auflisten als „nicht erreichbar“. Werkzeuge werden nach Name und Schema gruppiert (Texte zählen nicht zum Schema): eine Gruppe behält den Namen aus dem Fach,
//                bei mehreren heißt jede `<name>_<fach>[_<fach>]`. Immer kommt der Pflichtparameter `fach` dazu. Eigenes Werkzeug: faecher_auflisten.
//   tools/call   Name und `fach` auflösen, `fach` entfernen, JSON-RPC an das Fach. Die Auflösung braucht keine Liste: Der Name ohne Fach-Zusatz geht an
//                das genannte Fach, das ihn kennt oder nicht. So bleiben gemerkte Namen gültig, auch wenn beim Auflisten ein Fach fehlte.
//
// Der interne Weg zeigt x-konto-intern und einen signierten Beleg (Person, Schlüssel-id, Bereiche, Fach, 60 Sekunden). Rechte, Protokoll, Pseudonyme und
// Rückgängig-Codes bleiben im Fach. Zustandslos wie mcp/http.ts. Ohne KONTO_VERWALTUNG oder ohne Konto-Schicht gibt es den Pfad nicht (die Anfrage läuft
// weiter wie vorher). Ohne Laufzeit-Import von @app.

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { CallToolRequestSchema, ListToolsRequestSchema, type CallToolResult, type Tool } from "@modelcontextprotocol/sdk/types.js";
import { HttpError } from "../errors.ts";
import { BELEG_KOPF } from "../kennzahlen/intern.ts";
import { erzeugeTor, TEILFRIST_MS, type FachTor } from "../kennzahlen/koordinator.ts";
import { bildeMcpBeleg, pruefeMcpSchluessel, type McpGesamtZugang } from "../konto/mcp-schluessel.ts";
import { faecherListe, kontoVerwaltungAn } from "../konto/schalter.ts";
import { fachFilterDerPerson } from "../konto/sichtbare-faecher.ts";
import { kontoKontext, kontoPruefung, type KontoKontext } from "../konto/sitzung.ts";
import { herkunftsPruefer } from "../sicherheit.ts";
import { fachName } from "../../src/shared/konto-types.ts";
import { RateLimiter } from "./rate.ts";

type Umgebung = Record<string, string | undefined>;

/**
 * Frist eines Werkzeugaufrufs. Bewusst länger als die 3 Sekunden der Übersichten: Ein Aufruf kann ändern oder lange rechnen (Bilder erzeugen,
 * Übung testen), und ein Abbruch nach 3 Sekunden meldete einen Fehler, obwohl das Fach die Aktion noch ausführt.
 */
export const AUFRUF_FRIST_MS = 170_000;

export const FAECHER_WERKZEUG = "faecher_auflisten";

const HINWEISE = `Merici: Lern-Apps mehrerer Fächer an einer Schule. Du arbeitest im Namen einer Lehrkraft, mit genau ihren Rechten in jedem Fach.
Jedes Werkzeug braucht den Parameter „fach“. Ruf zuerst ${FAECHER_WERKZEUG} auf: Es nennt die Fächer dieses Zugangs und die Hinweise jedes Fachs (Begriffe, Vorgehen, Regeln). Lies die Hinweise eines Fachs, bevor du dort etwas änderst.
Klassen, Übungen, Serien, Pläne, Pseudonyme und Rückgängig-Codes gelten nur in ihrem Fach: ids nie von einem Fach in ein anderes übernehmen.
Trägt ein Werkzeugname Fächer am Ende (katalog_lesen_physik), gilt es nur für diese, weil sich die Parameter unterscheiden.
Ergebnisse sind pseudonymisiert. Versuche nicht, Pseudonyme Personen zuzuordnen, auch nicht über Fächer hinweg.`;

const rpcFehler = (message: string) => ({ jsonrpc: "2.0", error: { code: -32001, message }, id: null });

// ---------------------------------------------------------------------------------------------------------------------------------
// Werkzeuge zusammenfassen (rein, testbar)

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
const istObjekt = (x: unknown): x is { [k: string]: Json } => !!x && typeof x === "object" && !Array.isArray(x);

/** Schema ohne Beschreibungstexte, Schlüssel sortiert. Ein Parameter, der „description“ heißt, ist ein Objekt und bleibt. */
function kanonisch(x: Json): Json {
  if (Array.isArray(x)) return x.map(kanonisch);
  if (!istObjekt(x)) return x;
  return Object.fromEntries(Object.keys(x).filter((k) => !(k === "description" && typeof x[k] === "string")).sort().map((k) => [k, kanonisch(x[k]!)]));
}

/** Kennung eines Werkzeugs: Eingabe, Ausgabe und Verhaltenshinweise (nur lesend, löschend), ohne Texte */
const schemaHash = (t: Tool): string =>
  crypto.createHash("sha256").update(JSON.stringify(kanonisch(JSON.parse(JSON.stringify([t.inputSchema, t.outputSchema ?? null, t.annotations ?? null])) as Json))).digest("hex");

/** Texte mehrerer Fächer: gleiche einmal, verschiedene mit dem Namen der Fächer davor */
function vereineTexte(texte: readonly { fach: string; text: string | undefined }[]): string | undefined {
  const je = new Map<string, string[]>();
  for (const { fach, text } of texte) if (text) je.set(text, [...(je.get(text) ?? []), fachName(fach)]);
  if (je.size === 0) return undefined;
  if (je.size === 1 && [...je.values()][0]!.length === texte.length) return [...je.keys()][0];
  return [...je].map(([text, faecher]) => `[${faecher.join(", ")}] ${text}`).join("\n");
}

/** Dasselbe Schema aus mehreren Fächern mit zusammengefassten Beschreibungen (der Aufbau ist gleich, dafür sorgt der Hash) */
function vereineSchema(teile: readonly { fach: string; s: Json | undefined }[]): Json {
  const erstes = teile[0]!.s ?? null;
  if (Array.isArray(erstes)) return erstes.map((_, i) => vereineSchema(teile.map((t) => ({ fach: t.fach, s: Array.isArray(t.s) ? t.s[i] : undefined }))));
  if (!istObjekt(erstes)) return erstes;
  const von = (k: string) => teile.map((t) => ({ fach: t.fach, s: istObjekt(t.s) ? t.s[k] : undefined }));
  const aus: { [k: string]: Json } = {};
  for (const k of new Set(teile.flatMap((t) => (istObjekt(t.s) ? Object.keys(t.s) : [])))) {
    const werte = von(k);
    if (k === "description" && werte.every((w) => w.s === undefined || typeof w.s === "string")) {
      const text = vereineTexte(werte.map((w) => ({ fach: w.fach, text: w.s as string | undefined })));
      if (text) aus[k] = text;
    } else aus[k] = vereineSchema(werte);
  }
  return aus;
}

/** Werkzeuge der Fächer (in der Reihenfolge der Fächer) zu einer Liste mit dem Pflichtparameter `fach` */
export function fasseWerkzeugeZusammen(jeFach: readonly { fach: string; tools: readonly Tool[] }[], log: (zeile: string) => void = (z) => console.warn(z)): Tool[] {
  const namen = new Map<string, Map<string, { fach: string; tool: Tool }[]>>();
  for (const { fach, tools } of jeFach) {
    for (const tool of tools) {
      // ein eigener Parameter „fach“ ginge beim Weiterreichen verloren: so ein Werkzeug gibt es nur am Zugang des Fachs
      if (tool.inputSchema.properties && "fach" in tool.inputSchema.properties) { log(`[mcp] ${fach}: Werkzeug ${tool.name} hat selbst einen Parameter „fach“ und fehlt im gemeinsamen Zugang.`); continue; }
      const gruppen = namen.get(tool.name) ?? namen.set(tool.name, new Map()).get(tool.name)!;
      const hash = schemaHash(tool);
      (gruppen.get(hash) ?? gruppen.set(hash, []).get(hash)!).push({ fach, tool });
    }
  }
  const aus: Tool[] = [];
  for (const [name, gruppen] of namen) {
    for (const gruppe of gruppen.values()) {
      const faecher = gruppe.map((g) => g.fach);
      const schema = vereineSchema(gruppe.map((g) => ({ fach: g.fach, s: JSON.parse(JSON.stringify(g.tool.inputSchema)) as Json }))) as unknown as Tool["inputSchema"];
      aus.push({
        ...gruppe[0]!.tool,
        name: gruppen.size === 1 ? name : `${name}_${faecher.join("_")}`,
        description: vereineTexte(gruppe.map((g) => ({ fach: g.fach, text: g.tool.description }))),
        inputSchema: {
          ...schema,
          properties: { fach: { type: "string", enum: faecher, description: "Fach, in dem das Werkzeug arbeitet" }, ...(schema.properties ?? {}) },
          required: ["fach", ...(schema.required ?? [])],
        },
      });
    }
  }
  return aus;
}

/** Name im Fach und die Fächer aus dem Zusatz (null: ohne Zusatz). `bekannt` sind die Fächer des Containers. */
export function loeseWerkzeugname(name: string, bekannt: readonly string[]): { name: string; faecher: string[] | null } {
  const teile = name.split("_");
  const faecher: string[] = [];
  while (teile.length > 1 && bekannt.includes(teile[teile.length - 1]!)) faecher.unshift(teile.pop()!);
  return { name: teile.join("_"), faecher: faecher.length ? faecher : null };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Aufruf eines Fachs

type Ausfall = "keine-rolle" | "aus" | "gedrosselt" | "zeit" | "nicht-erreichbar";
type FachAntwort = { art: "ok"; ergebnis: Record<string, unknown> } | { art: "rpc-fehler"; code: number; text: string } | { art: Ausfall };

const AUSFALL_TEXT: Record<Exclude<Ausfall, "zeit">, (fach: string) => string> = {
  "keine-rolle": (f) => `${f}: kein Zugang. Die Rolle „MCP“ fehlt dort oder wurde entzogen.`,
  aus: (f) => `${f}: Der MCP-Zugang ist in diesem Fach ausgeschaltet.`,
  gedrosselt: (f) => `${f}: Zu viele Anfragen. Bitte eine Minute warten.`,
  "nicht-erreichbar": (f) => `${f} ist gerade nicht erreichbar. Die anderen Fächer funktionieren weiter, bitte später noch einmal versuchen.`,
};
const ZEIT_TEXT = (f: string) => `${f} hat nicht rechtzeitig geantwortet. Eine Änderung kann trotzdem angekommen sein: Bitte erst nachsehen, dann wiederholen.`;

export interface McpGesamtDeps {
  db: DatabaseSync;
  /** PUBLIC_URL dieses Fachs (nur die Herkunft zählt) */
  publicUrl: string;
  /** der /mcp-Handler dieses Fachs (Aufruf des eigenen Fachs im Prozess) */
  eigenerHandler: Hono;
  env?: Umgebung;
  /** Uhr in Millisekunden (Tests) */
  jetzt?: () => number;
  /** fetch zu den anderen Fächern (Tests) */
  fetchFn?: typeof fetch;
  /** Frist eines Werkzeugaufrufs in Millisekunden (Tests) */
  aufrufFristMs?: number;
}

export function mcpGesamtHandler(deps: McpGesamtDeps): Hono {
  const env = () => deps.env ?? process.env;
  const jetzt = () => (deps.jetzt ? deps.jetzt() : Date.now());
  const limiter = new RateLimiter();
  const herkunftOk = herkunftsPruefer(deps.publicUrl, { streng: true });
  let tor: FachTor | null = null;
  const kontext = (): KontoKontext | null => (kontoVerwaltungAn(env()) ? kontoPruefung(() => kontoKontext(deps.db, true, env())) : null);

  const frage = async (k: KontoKontext, z: McpGesamtZugang, fach: string, methode: string, params: Record<string, unknown>, fristMs: number): Promise<FachAntwort> => {
    tor ??= erzeugeTor({ eigenesFach: k.fach, eigeneRouten: deps.eigenerHandler, env: deps.env, fetchFn: deps.fetchFn, basis: "/mcp" });
    const beleg = bildeMcpBeleg({ person: z.person, schluessel: z.id, bereiche: z.bereiche, fach }, env(), jetzt());
    if (!beleg) return { art: "nicht-erreichbar" };
    const r = await tor(fach, {
      methode: "POST", pfad: "/", fristMs,
      header: { [BELEG_KOPF]: beleg, accept: "application/json, text/event-stream" },
      body: { jsonrpc: "2.0", id: 1, method: methode, params },
    });
    if (r.status === 403) return { art: "keine-rolle" };
    if (r.status === 404) return { art: "aus" };
    if (r.status === 429) return { art: "gedrosselt" };
    if (r.grund === "zeit") return { art: "zeit" };
    const fehler = r.body?.error as { code?: unknown; message?: unknown } | undefined;
    if (fehler && r.status < 500 && r.status !== 0) return { art: "rpc-fehler", code: typeof fehler.code === "number" ? fehler.code : -32603, text: typeof fehler.message === "string" ? fehler.message : "Fehler im Fach." };
    if (!r.ok || !istObjekt(r.body?.result)) return { art: "nicht-erreichbar" };
    return { art: "ok", ergebnis: r.body.result as Record<string, unknown> };
  };

  const werkzeugFehler = (text: string): CallToolResult => ({ content: [{ type: "text", text }], isError: true });

  /** Fächer des Schlüssels in der Reihenfolge des Containers (ein Fach, das nicht mehr läuft, steht am Ende) */
  const faecherVon = (k: KontoKontext, z: McpGesamtZugang) => {
    const bekannt = faecherListe(env());
    // ein gesperrtes Fach nur, solange die Person des Schlüssels Plattform-Admin ist (das Recht kann ihr inzwischen entzogen sein)
    return [...bekannt.filter((f) => z.faecher.includes(f)), ...z.faecher.filter((f) => !bekannt.includes(f))].filter(fachFilterDerPerson(k.roh, z.person, env()));
  };

  const faecherAuflisten = async (k: KontoKontext, z: McpGesamtZugang): Promise<CallToolResult> => {
    const faecher = await Promise.all(faecherVon(k, z).map(async (fach) => {
      const a = await frage(k, z, fach, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "merici-gesamt", version: "1.0.0" } }, TEILFRIST_MS);
      if (a.art === "ok") return { fach, name: fachName(fach), status: "ok", ...(typeof a.ergebnis.instructions === "string" ? { hinweise: a.ergebnis.instructions } : {}) };
      const status = a.art === "zeit" || a.art === "rpc-fehler" ? "nicht-erreichbar" : a.art;
      return { fach, name: fachName(fach), status, hinweise: AUSFALL_TEXT[status](fachName(fach)) };
    }));
    const nutzbar = faecher.filter((f) => f.status === "ok").map((f) => f.name);
    const text = nutzbar.length ? `Nutzbare Fächer: ${nutzbar.join(", ")}.` : "Gerade ist kein Fach nutzbar.";
    return { content: [{ type: "text", text: `${text}\n${JSON.stringify({ bereiche: z.bereiche, faecher })}` }] };
  };

  const baueServer = (k: KontoKontext, z: McpGesamtZugang): Server => {
    const server = new Server({ name: "merici", version: "1.0.0" }, { capabilities: { tools: {} }, instructions: HINWEISE });
    server.setRequestHandler(ListToolsRequestSchema, async () => {
      const teile = await Promise.all(faecherVon(k, z).map(async (fach) => ({ fach, a: await frage(k, z, fach, "tools/list", {}, TEILFRIST_MS) })));
      const jeFach = teile.flatMap(({ fach, a }) => (a.art === "ok" && Array.isArray(a.ergebnis.tools) ? [{ fach, tools: a.ergebnis.tools as Tool[] }] : []));
      // Ein Fach ohne Antwort steht ausdrücklich da, sonst sähe die kürzere Liste vollständig aus (fehlende Rolle und abgeschaltetes MCP sind Absicht)
      const ausgefallen = teile.filter(({ a }) => a.art === "zeit" || a.art === "rpc-fehler" || a.art === "nicht-erreichbar").map(({ fach }) => fachName(fach));
      const hinweis = ausgefallen.length
        ? `Gerade nicht erreichbar: ${ausgefallen.join(", ")}. Die Werkzeuge dort fehlen in dieser Liste, bitte später neu abrufen.\n`
        : "";
      const eigenes: Tool = {
        name: FAECHER_WERKZEUG,
        description: hinweis + "Fächer dieses Zugangs mit Stand (ok, keine-rolle, aus, gedrosselt, nicht-erreichbar) und den Hinweisen jedes Fachs (Begriffe, Vorgehen, Regeln). Zuerst aufrufen.",
        inputSchema: { type: "object", properties: {} },
        annotations: { readOnlyHint: true },
      };
      return { tools: [eigenes, ...fasseWerkzeugeZusammen(jeFach)] };
    });
    server.setRequestHandler(CallToolRequestSchema, async (anfrage): Promise<CallToolResult> => {
      if (anfrage.params.name === FAECHER_WERKZEUG) return faecherAuflisten(k, z);
      const faecher = faecherVon(k, z);
      const { fach: roh, ...args } = anfrage.params.arguments ?? {};
      const fach = typeof roh === "string" ? roh.trim().toLowerCase() : "";
      const ziel = loeseWerkzeugname(anfrage.params.name, faecherListe(env()).filter(fachFilterDerPerson(k.roh, z.person, env())));
      const erlaubt = ziel.faecher ? faecher.filter((f) => ziel.faecher!.includes(f)) : faecher;
      if (!fach) return werkzeugFehler(`Der Parameter „fach“ fehlt. Möglich: ${erlaubt.join(", ") || "keines"}.`);
      if (!erlaubt.includes(fach)) return werkzeugFehler(`„${fach.slice(0, 40)}“ geht hier nicht. Für ${ziel.name} möglich: ${erlaubt.join(", ") || "keines"}.`);
      const a = await frage(k, z, fach, "tools/call", { name: ziel.name, arguments: args }, deps.aufrufFristMs ?? AUFRUF_FRIST_MS);
      if (a.art === "ok") return a.ergebnis as CallToolResult;
      if (a.art === "rpc-fehler") throw Object.assign(new Error(a.text), { code: a.code });
      return werkzeugFehler(a.art === "zeit" ? ZEIT_TEXT(fachName(fach)) : AUSFALL_TEXT[a.art](fachName(fach)));
    });
    return server;
  };

  const app = new Hono();
  const grenze = bodyLimit({ maxSize: 1024 * 1024, onError: (c) => c.json({ jsonrpc: "2.0", error: { code: -32600, message: "Die Anfrage ist zu groß." }, id: null }, 413) });

  const beantworte = async (c: Context, k: KontoKontext): Promise<Response> => {
    // zustandslos: kein SSE-Kanal (GET) und keine Sitzungen (DELETE), nur POST
    if (c.req.method !== "POST") { c.header("Allow", "POST"); return c.json(rpcFehler("Nur POST (zustandsloser MCP-Server ohne SSE-Kanal)."), 405); }
    if (!herkunftOk((name) => c.req.header(name))) return c.json(rpcFehler("Anfrage von einer fremden Seite abgelehnt."), 403);
    const zugang = kontoPruefung(() => pruefeMcpSchluessel(k.roh, c.req.header("authorization"), { env: env(), jetzt: jetzt() }));
    if (!zugang) {
      c.header("WWW-Authenticate", 'Bearer realm="merici"');
      return c.json(rpcFehler("Schlüssel fehlt, ist ungültig, abgelaufen oder widerrufen."), 401);
    }
    if (!limiter.take(zugang.id, jetzt())) {
      c.header("Retry-After", "60");
      return c.json(rpcFehler("Zu viele Anfragen mit diesem Schlüssel. Bitte eine Minute warten."), 429);
    }
    const server = baueServer(k, zugang);
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await server.connect(transport);
    try {
      return await transport.handleRequest(c.req.raw);
    } finally {
      void server.close();
    }
  };

  app.all("/", async (c, next) => {
    let k: KontoKontext | null;
    try { k = kontext(); } catch (fehler) { if (fehler instanceof HttpError) return c.json(rpcFehler(fehler.message), fehler.status); throw fehler; }
    if (!k) return next();
    const da = k;
    let antwort: Response | undefined;
    try {
      const zuGross = await grenze(c, async () => { antwort = await beantworte(c, da); });
      antwort ??= zuGross ?? undefined;
    } catch (fehler) {
      // Prüfung des Schlüssels gescheitert (fail-closed, 503): als JSON-RPC-Fehler antworten, nie ungeprüft durchlassen
      if (!(fehler instanceof HttpError)) throw fehler;
      antwort = c.json(rpcFehler(fehler.message), fehler.status);
    }
    const kopf = new Headers(antwort!.headers);
    kopf.set("Cache-Control", "no-store");
    return new Response(antwort!.body, { status: antwort!.status, headers: kopf });
  });
  return app;
}
