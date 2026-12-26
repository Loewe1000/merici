// Lernspiele zu zweit an zwei Tablets und Bestwerte (Plan: apps/merici-mathe/docs/plan-knobeln/UEBERSICHT.md).
//   POST /api/spiele/raeume              Raum anlegen {spiel, variante} → Raum (mit vierstelligem Code)
//   GET  /api/spiele/raeume/offen?spiel= offene Räume von Kindern aus gemeinsamen Klassen (zum Beitreten ohne Code)
//   POST /api/spiele/raeume/beitreten    {code} → Raum
//   GET  /api/spiele/raeume/:id?v=       Stand aus eigener Sicht; wartet bis zu 20 s, bis sich die Fassung v ändert
//   POST /api/spiele/raeume/:id/zug      {zug} → Raum (der Server prüft jeden Zug mit den Spielregeln)
//   POST /api/spiele/raeume/:id/nochmal  nach dem Ende: Wollen beide, beginnt im selben Raum eine neue Partie
//   POST /api/spiele/raeume/:id/verlassen
//   POST /api/spiele/ergebnis            {spiel, variante, modus, stufe, gewonnen} → Bestwerte des Spiels
//   GET  /api/spiele/bestwerte?spiel=    eigene Sterne je Variante
// Räume leben nur im Speicher (ein Serverprozess; nach einem Neustart ist eine laufende Partie weg, das ist bei kurzen
// Spielen in Ordnung). Ergebnisse stehen in game_results. Mitspielen darf nur, wer mit dem Gastgeber eine Klasse teilt.
import { Hono, type Context } from "hono";
import { all, get, newId, nowIso, run, type Db, type UserRow } from "@app/server/db.ts";
import { SPIELE, spielBekannt, variantenVon } from "../src/spiele/index.ts";
import { anderer, type GegnerStufe, type Sitz } from "../src/spiele/types.ts";
import { HttpError } from "./errors.ts";

type Env = { Variables: { user: UserRow | null } };
type Ctx = Context<Env>;

export interface SpielRaum {
  id: string;
  code: string;
  spiel: string;
  variante: string;
  gastgeber: { id: string; name: string };
  gast: { id: string; name: string } | null;
  stand: unknown;
  /** Nummer der Partie im Raum, wer sie begonnen hat und wer (je Sitz) nach dem Ende nochmal will */
  partie: number;
  beginnt: Sitz;
  nochmal: [boolean, boolean];
  fassung: number;
  erstellt: number;
  geaendert: number;
  verlassen: boolean;
}

/** Antwort an den Browser: Stand aus eigener Sicht */
export interface RaumSicht {
  id: string;
  code: string;
  spiel: string;
  variante: string;
  sitz: Sitz;
  gegner: string | null;
  stand: unknown;
  partie: number;
  /** Wunsch nach einer neuen Partie: [ich, Gegenüber] */
  nochmal: [boolean, boolean];
  fassung: number;
  verlassen: boolean;
}

const RAUM_MAX_MS = 2 * 60 * 60 * 1000;
const WARTEN_MAX_MS = 20 * 1000;
const OFFEN_MAX_MS = 15 * 60 * 1000;

/** Vorname; „Frau Muster“ bleibt ganz */
const vorname = (name: string) => (/^(Frau|Herr)\s/.test(name) ? name : name.split(/\s+/)[0] ?? name);

export function spieleRouten(deps: { db: Db }): { path: string; app: Hono<Env> }[] {
  const { db } = deps;
  db.exec(`CREATE TABLE IF NOT EXISTS game_results (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game TEXT NOT NULL,
    variant TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('app', 'zwei')),
    level INTEGER,
    won INTEGER NOT NULL,
    created_at TEXT NOT NULL)`);
  db.exec("CREATE INDEX IF NOT EXISTS game_results_user ON game_results(user_id, game)");

  const raeume = new Map<string, SpielRaum>();
  const warter = new Map<string, Set<() => void>>();
  const melden = (raum: SpielRaum) => { raum.fassung += 1; raum.geaendert = Date.now(); for (const f of warter.get(raum.id) ?? []) f(); warter.delete(raum.id); };
  const aufraeumen = () => { const jetzt = Date.now(); for (const [id, r] of raeume) if (jetzt - r.geaendert > RAUM_MAX_MS) raeume.delete(id); };

  const requireUser = (c: Ctx): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    return user;
  };
  const klassen = (userId: string) => all<{ class_id: string }>(db, "SELECT class_id FROM memberships WHERE user_id = ?", userId).map((r) => r.class_id);
  const teilenKlasse = (a: string, b: string) => !!get(db, "SELECT 1 FROM memberships m1 JOIN memberships m2 ON m1.class_id = m2.class_id WHERE m1.user_id = ? AND m2.user_id = ?", a, b);

  const sicht = (raum: SpielRaum, userId: string): RaumSicht => {
    const sitz: Sitz = raum.gastgeber.id === userId ? 0 : 1;
    const def = SPIELE[raum.spiel];
    const gegner = sitz === 0 ? raum.gast?.name : raum.gastgeber.name;
    return { id: raum.id, code: raum.code, spiel: raum.spiel, variante: raum.variante, sitz, gegner: gegner ? vorname(gegner) : null, stand: def.sicht(raum.stand, sitz), partie: raum.partie, nochmal: [raum.nochmal[sitz], raum.nochmal[anderer(sitz)]], fassung: raum.fassung, verlassen: raum.verlassen };
  };
  const meinRaum = (c: Ctx): { raum: SpielRaum; user: UserRow } => {
    const user = requireUser(c);
    const raum = raeume.get(c.req.param("id") ?? "");
    if (!raum || (raum.gastgeber.id !== user.id && raum.gast?.id !== user.id)) throw new HttpError(404, "Dieses Spiel gibt es nicht mehr.");
    return { raum, user };
  };

  const app = new Hono<Env>();

  app.post("/raeume", async (c) => {
    const user = requireUser(c);
    aufraeumen();
    const body = await c.req.json<{ spiel?: string; variante?: string }>().catch(() => ({} as { spiel?: string; variante?: string }));
    const def = SPIELE[body.spiel ?? ""];
    if (!def) throw new HttpError(400, "Dieses Spiel gibt es nicht.");
    const variante = def.varianten.some((v) => v.id === body.variante) ? body.variante! : def.varianten[0].id;
    // ein Kind hat höchstens einen wartenden Raum
    for (const [id, r] of raeume) if (r.gastgeber.id === user.id && !r.gast) raeume.delete(id);
    let code = "";
    for (let i = 0; i < 50 && (!code || [...raeume.values()].some((r) => r.code === code)); i++) code = String(1000 + Math.floor(Math.random() * 9000));
    const beginnt: Sitz = Math.random() < 0.5 ? 0 : 1;
    const raum: SpielRaum = {
      id: newId(), code, spiel: def.id, variante, gastgeber: { id: user.id, name: user.name }, gast: null,
      stand: def.start(variante, Math.random, beginnt), partie: 1, beginnt, nochmal: [false, false], fassung: 1, erstellt: Date.now(), geaendert: Date.now(), verlassen: false,
    };
    raeume.set(raum.id, raum);
    return c.json(sicht(raum, user.id));
  });

  app.get("/raeume/offen", (c) => {
    const user = requireUser(c);
    aufraeumen();
    const spiel = c.req.query("spiel");
    const meine = new Set(klassen(user.id));
    const jetzt = Date.now();
    const liste = [...raeume.values()]
      .filter((r) => !r.gast && !r.verlassen && r.gastgeber.id !== user.id && (!spiel || r.spiel === spiel) && jetzt - r.erstellt < OFFEN_MAX_MS)
      .filter((r) => klassen(r.gastgeber.id).some((k) => meine.has(k)))
      .map((r) => ({ id: r.id, code: r.code, spiel: r.spiel, variante: r.variante, gastgeber: vorname(r.gastgeber.name) }));
    return c.json({ raeume: liste });
  });

  app.post("/raeume/beitreten", async (c) => {
    const user = requireUser(c);
    const body = await c.req.json<{ code?: string; id?: string }>().catch(() => ({} as { code?: string; id?: string }));
    const raum = [...raeume.values()].find((r) => (body.id ? r.id === body.id : r.code === String(body.code ?? "").trim()));
    if (!raum || raum.verlassen) throw new HttpError(404, "Zu diesem Code gibt es kein offenes Spiel.");
    if (raum.gastgeber.id === user.id || raum.gast?.id === user.id) return c.json(sicht(raum, user.id));
    if (raum.gast) throw new HttpError(409, "In diesem Spiel sind schon zwei.");
    if (!teilenKlasse(raum.gastgeber.id, user.id)) throw new HttpError(403, "Mitspielen geht nur mit Kindern aus deiner Klasse.");
    raum.gast = { id: user.id, name: user.name };
    melden(raum);
    return c.json(sicht(raum, user.id));
  });

  app.get("/raeume/:id", async (c) => {
    const { raum, user } = meinRaum(c);
    const v = Number(c.req.query("v") ?? 0);
    if (raum.fassung <= v) {
      await new Promise<void>((fertig) => {
        const set = warter.get(raum.id) ?? new Set();
        const f = () => { clearTimeout(t); fertig(); };
        const t = setTimeout(() => { set.delete(f); fertig(); }, WARTEN_MAX_MS);
        set.add(f);
        warter.set(raum.id, set);
      });
    }
    return c.json(sicht(raum, user.id));
  });

  app.post("/raeume/:id/zug", async (c) => {
    const { raum, user } = meinRaum(c);
    if (!raum.gast) throw new HttpError(409, "Warte, bis jemand beigetreten ist.");
    if (raum.verlassen) throw new HttpError(409, "Das Spiel wurde beendet.");
    const body = await c.req.json<{ zug?: unknown }>().catch(() => ({} as { zug?: unknown }));
    const def = SPIELE[raum.spiel];
    const sitz: Sitz = raum.gastgeber.id === user.id ? 0 : 1;
    const neu = def.zug(raum.stand, sitz, body.zug);
    if (typeof neu === "string") throw new HttpError(400, neu);
    const sieger = def.sieger(neu);
    const gewonnen = def.ergebnis ? (def.ergebnis(raum.stand) ? null : def.ergebnis(neu)) : sieger === null ? null : [sieger === 0, sieger === 1];
    raum.stand = neu;
    if (gewonnen) {
      for (const [s, p] of [[0, raum.gastgeber], [1, raum.gast]] as const) {
        run(db, "INSERT INTO game_results (id, user_id, game, variant, mode, level, won, created_at) VALUES (?, ?, ?, ?, 'zwei', NULL, ?, ?)", newId(), p.id, raum.spiel, raum.variante, gewonnen[s] ? 1 : 0, nowIso());
      }
    }
    melden(raum);
    return c.json(sicht(raum, user.id));
  });

  app.post("/raeume/:id/nochmal", (c) => {
    const { raum, user } = meinRaum(c);
    if (raum.verlassen) throw new HttpError(409, "Das Spiel wurde beendet.");
    const def = SPIELE[raum.spiel];
    // läuft schon wieder eine Partie, ist der Wunsch erledigt
    if (def.sieger(raum.stand) === null) return c.json(sicht(raum, user.id));
    raum.nochmal[raum.gastgeber.id === user.id ? 0 : 1] = true;
    if (raum.nochmal[0] && raum.nochmal[1]) {
      raum.beginnt = anderer(raum.beginnt);
      raum.stand = def.start(raum.variante, Math.random, raum.beginnt);
      raum.partie += 1;
      raum.nochmal = [false, false];
    }
    melden(raum);
    return c.json(sicht(raum, user.id));
  });

  app.post("/raeume/:id/verlassen", (c) => {
    const { raum } = meinRaum(c);
    raum.verlassen = true;
    melden(raum);
    return c.json({ ok: true });
  });

  const bestwerte = (userId: string, spiel: string) => {
    const rows = all<{ variant: string; level: number | null; mode: string; won: number }>(db, "SELECT variant, level, mode, won FROM game_results WHERE user_id = ? AND game = ?", userId, spiel);
    const sterne: Record<string, number> = {};
    const siege: Record<string, number> = {};
    for (const r of rows) {
      if (!r.won) continue;
      if (r.mode === "app") sterne[r.variant] = Math.max(sterne[r.variant] ?? 0, r.level ?? 0);
      else siege[r.variant] = (siege[r.variant] ?? 0) + 1;
    }
    return { sterne, siegeZuZweit: siege };
  };

  app.post("/ergebnis", async (c) => {
    const user = requireUser(c);
    const body = await c.req.json<{ spiel?: string; variante?: string; stufe?: number; gewonnen?: boolean }>().catch(() => ({} as Record<string, never>));
    const spiel = body.spiel ?? "";
    if (!spielBekannt(spiel) || !variantenVon(spiel).includes(body.variante ?? "")) throw new HttpError(400, "Unbekanntes Spiel.");
    const stufe = [1, 2, 3].includes(Number(body.stufe)) ? (Number(body.stufe) as GegnerStufe) : 1;
    run(db, "INSERT INTO game_results (id, user_id, game, variant, mode, level, won, created_at) VALUES (?, ?, ?, ?, 'app', ?, ?, ?)", newId(), user.id, spiel, body.variante!, stufe, body.gewonnen ? 1 : 0, nowIso());
    return c.json(bestwerte(user.id, spiel));
  });

  app.get("/bestwerte", (c) => {
    const user = requireUser(c);
    const spiel = c.req.query("spiel") ?? "";
    if (!spielBekannt(spiel)) throw new HttpError(400, "Unbekanntes Spiel.");
    return c.json(bestwerte(user.id, spiel));
  });

  return [{ path: "/api/spiele", app }];
}
