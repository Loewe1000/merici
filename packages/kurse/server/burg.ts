// Crypto-Castle (3D-Spiel, packages/crypto-castle): Spielstände je Konto und Bereich, Übersicht für die Lehrkraft.
//
// - Das Spiel ist eine eigene Seite (burg-seite.ts). Merici gibt ihm Auswahl, Spielstand und Rolle und nimmt den Spielstand zurück.
// - Der Server prüft den Aufbau (pruefeBurgStand), rechnet das Spiel aber nicht nach: Es zählt nirgends im Vergleich mit anderen.
// - Zwei Fenster erkennt die Revision: Wer auf einem alten Stand speichert, bekommt 409 und den neuen Stand.
// - Der erste gelöste Schritt trägt das Level als angefangen ein, der letzte als geschafft (course_progress) wie bei allen Kursen.
// - Das Spiel nennt beim Speichern sein Konto: Ein offen gebliebener Tab schreibt so nicht in das Konto, das inzwischen angemeldet ist.
// - Welche Bereiche und Themen dran sind, wählt die Lehrkraft je Klasse (burg-wahl.ts). Ändert sie das später, zählt Gelöstes weiter und Neues ist offen.
// - Die Lehrkraft sieht je Kind, wie weit es ist, alphabetisch und ohne Rangliste. Die Notizen des Kindes bekommt sie nicht.
import fs from "node:fs";
import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import type { Config } from "@app/server/config.ts";
import { classAccess, requireAssignAccess, requireClassAccess } from "@app/server/access.ts";
import { all, get, nowIso, run, transaction, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError, readJson } from "@schule/kern/server/errors.ts";
import { COURSE_TASKS, courseAccess } from "./course-access.ts";
import { burgFassung, LOESUNGEN } from "./burg-seite.ts";
import { abgewaehlt, klassenWahl, setzeKlassenWahl, wahlFuer } from "./burg-wahl.ts";
import { BURG_IDS, BURG_TEILE, burgFest, burgGeschafft, burgPlan, burgThemen, istBurgBereich, naechsteAufgabe, pruefeBurgStand, pruefeBurgWahl, STANDARD_WAHL, ueberspringe, zaehleBurg, type BurgBereichId, type BurgPlan, type BurgStand } from "../src/burg/stand.ts";
import type { BurgBereichStand, BurgKind, BurgThemenwahl, BurgUebersicht } from "../src/shared/burg-types.ts";

/** Ein Spielstand hat höchstens 20 KB; mehr Platz nur als Reserve */
const MAX_BYTES = 200_000;
interface Zeile { user_id: string; bereich: string; state_json: string | null; revision: number; durchgang: number; updated_at: string }
interface Gelesen { stand: BurgStand | null; revision: number; durchgang: number; updatedAt: string }

const ausZeile = (row: Zeile): Gelesen => {
  let stand: BurgStand | null = null;
  try { stand = row.state_json ? pruefeBurgStand(JSON.parse(row.state_json)) : null; } catch { /* unlesbar: wie ein leerer Stand, die Revision zählt weiter */ }
  return { stand, revision: row.revision, durchgang: row.durchgang, updatedAt: row.updated_at };
};
const lies = (db: Db, userId: string, bereich: BurgBereichId): Gelesen | null => {
  const row = get<Zeile>(db, "SELECT * FROM burg_staende WHERE user_id = ? AND bereich = ?", userId, bereich);
  return row ? ausZeile(row) : null;
};
const kurz = (plan: BurgPlan, da: Gelesen | null): BurgBereichStand => ({
  ...zaehleBurg(plan, da?.stand ?? null),
  geschafft: burgGeschafft(plan, da?.stand ?? null),
  dran: naechsteAufgabe(plan, da?.stand ?? null)?.name ?? null,
  minuten: Math.round((da?.stand?.time ?? 0) / 60),
  zuletzt: da?.stand ? da.updatedAt.slice(0, 10) : null,
});

/** Trägt das Level als angefangen oder geschafft ein */
function trageEin(db: Db, userId: string, bereich: BurgBereichId, plan: BurgPlan, stand: BurgStand | null): void {
  if (!stand || !zaehleBurg(plan, stand).geloest) return;
  // ON CONFLICT: Ein schon gelöstes Level behält sein Datum.
  run(db,
    `INSERT INTO course_progress (user_id, task_id, version, completed_at, attempts, hint_level_max) VALUES (?, ?, ?, ?, 1, 0)
     ON CONFLICT(user_id, task_id) DO UPDATE SET completed_at = COALESCE(course_progress.completed_at, excluded.completed_at), version = excluded.version`,
    userId, bereich, COURSE_TASKS.find((task) => task.id === bereich)?.version ?? 1, burgGeschafft(plan, stand) ? nowIso() : null);
}
/** Speichert und trägt das Level ein; nur innerhalb einer Transaktion. gespielt: Zeitpunkt für „Zuletzt“, wenn nicht jetzt */
function schreibe(db: Db, userId: string, bereich: BurgBereichId, plan: BurgPlan, stand: BurgStand | null, revision: number, gespielt = nowIso()): void {
  run(db,
    `INSERT INTO burg_staende (user_id, bereich, state_json, revision, durchgang, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, bereich) DO UPDATE SET state_json = excluded.state_json, revision = excluded.revision, durchgang = burg_staende.durchgang + excluded.durchgang, updated_at = excluded.updated_at`,
    userId, bereich, stand ? JSON.stringify(stand) : null, revision, stand ? 0 : 1, gespielt);
  trageEin(db, userId, bereich, plan, stand);
}

export function burgRoutes({ db, config }: { db: Db; config: Config }) {
  const app = new Hono<AppEnv>();
  const angemeldet = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    return user;
  };
  const lehrkraft = (c: Context<AppEnv>): UserRow => {
    const user = angemeldet(c);
    if (user.role !== "teacher") throw new HttpError(403, "Das ist nur für Lehrkräfte.");
    return user;
  };
  const offene = (user: UserRow): BurgBereichId[] => { const ids = courseAccess(db, config, user).unlockedTaskIds; return BURG_IDS.filter((id) => ids.includes(id)); };
  const planFuer = (user: Pick<UserRow, "id" | "role">, bereich: BurgBereichId): BurgPlan => burgPlan(bereich, wahlFuer(db, user, bereich));
  /** Angemeldet und Bereich offen (Entwurf, Freigabe) */
  const spieler = (c: Context<AppEnv>): { user: UserRow; bereich: BurgBereichId } => {
    const user = angemeldet(c), bereich = c.req.param("bereich") ?? "";
    if (!istBurgBereich(bereich)) throw new HttpError(404, "Diesen Bereich gibt es nicht.");
    if (!offene(user).includes(bereich)) throw new HttpError(403, "Diesen Bereich hat deine Lehrkraft noch nicht freigegeben.", { code: "locked" });
    return { user, bereich };
  };

  app.get("/", async (c) => {
    const user = angemeldet(c), ids = offene(user);
    const ordner = `burg/${ids.length ? await burgFassung(config.isProduction) : "-"}/`, antwort: BurgUebersicht = { ordner, staende: {}, plaene: {}, abgewaehlt: user.role === "teacher" ? abgewaehlt(db, user) : [] };
    for (const id of ids) {
      const plan = planFuer(user, id), { neu, ueben, fundstuecke, themen } = plan;
      antwort.staende[id] = kurz(plan, lies(db, user.id, id));
      antwort.plaene[id] = { neu, ueben, fundstuecke, themen };
    }
    return c.json(antwort);
  });

  // Lösungen der Fundstücke: nicht unter der offenen Adresse des Spiels
  app.get("/loesungen.pdf", async (c) => {
    if (!offene(lehrkraft(c)).length) throw new HttpError(403, "Diesen Kurs gibt es noch nicht.");
    return c.body(new Uint8Array(await fs.promises.readFile(LOESUNGEN)), 200, { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="crypto-castle-loesungen.pdf"' });
  });

  app.get("/klasse/:id", (c) => {
    const user = lehrkraft(c), classId = c.req.param("id");
    requireClassAccess(db, classId, user, "view");
    const zeilen = all<Zeile>(db, "SELECT b.* FROM burg_staende b JOIN memberships m ON m.user_id = b.user_id WHERE m.class_id = ? AND m.role = 'student'", classId);
    const jeKind = new Map<string, BurgKind["bereiche"]>();
    for (const zeile of zeilen) {
      const da = ausZeile(zeile);
      if (!istBurgBereich(zeile.bereich) || !da.stand) continue;
      const bereiche = jeKind.get(zeile.user_id) ?? {};
      bereiche[zeile.bereich] = kurz(planFuer({ id: zeile.user_id, role: "student" }, zeile.bereich), da);
      jeKind.set(zeile.user_id, bereiche);
    }
    const kinder = all<{ id: string; name: string }>(db, "SELECT u.id, u.name FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.class_id = ? AND m.role = 'student'", classId)
      .sort((a, b) => a.name.localeCompare(b.name, "de") || a.id.localeCompare(b.id))
      .map(({ id, name }): BurgKind => ({ id, name, bereiche: jeKind.get(id) ?? {} }));
    return c.json({ kinder });
  });

  // Bereiche und Themen: welche Stationen die Klasse in der Burg hat
  const themenwahl = (classId: string): BurgThemenwahl => ({
    bereiche: Object.values(BURG_TEILE).map((id) => ({ id, titel: COURSE_TASKS.find((task) => task.id === id)?.title ?? id, fest: burgFest(id), themen: burgThemen(id) })),
    wahl: klassenWahl(db, classId) ?? STANDARD_WAHL,
    vorgabe: STANDARD_WAHL,
  });
  const mitKurs = (c: Context<AppEnv>): UserRow => { const user = lehrkraft(c); if (!offene(user).length) throw new HttpError(403, "Diesen Kurs gibt es noch nicht."); return user; };
  app.get("/klasse/:id/themen", (c) => {
    const user = mitKurs(c), classId = c.req.param("id"), { member, ownerId } = classAccess(db, classId, user);
    if (!member || ownerId) requireClassAccess(db, classId, user, "view"); // Klasse ohne Lehrkraft: Speichern übernimmt sie wie beim Freigeben
    return c.json(themenwahl(classId));
  });
  app.put("/klasse/:id/themen", async (c) => {
    const user = mitKurs(c), classId = c.req.param("id"), { wahl } = await readJson(c), { themen, hoehle } = (wahl ?? {}) as Record<string, unknown>, neu = pruefeBurgWahl(themen, hoehle);
    if (!neu) throw new HttpError(400, "Diese Auswahl geht nicht. Turm, Burghof oder Gruft muss dabei sein und braucht sein erstes Thema.");
    transaction(db, () => {
      requireAssignAccess(db, classId, user);
      setzeKlassenWahl(db, classId, user.id, neu);
      // Wer mit weniger Themen schon alles gelöst hat, hat den Bereich damit geschafft
      for (const zeile of all<Zeile>(db, "SELECT b.* FROM burg_staende b JOIN memberships m ON m.user_id = b.user_id WHERE m.class_id = ? AND m.role = 'student'", classId))
        if (istBurgBereich(zeile.bereich)) trageEin(db, zeile.user_id, zeile.bereich, planFuer({ id: zeile.user_id, role: "student" }, zeile.bereich), ausZeile(zeile).stand);
    });
    return c.json(themenwahl(classId));
  });

  // Hängt ein Kind fest, trägt die Lehrkraft die Aufgabe, die gerade dran ist, als gelöst ein
  app.post("/klasse/:id/weiter", async (c) => {
    const user = lehrkraft(c), classId = c.req.param("id"), body = await readJson(c);
    requireClassAccess(db, classId, user, "edit");
    const { kind, bereich, aufgabe } = body;
    if (typeof kind !== "string" || typeof bereich !== "string" || !istBurgBereich(bereich)) throw new HttpError(400, "Kind oder Bereich fehlt.");
    if (!get(db, "SELECT 1 FROM memberships WHERE class_id = ? AND user_id = ? AND role = 'student'", classId, kind)) throw new HttpError(404, "Dieses Kind ist nicht in der Klasse.");
    const plan = planFuer({ id: kind, role: "student" }, bereich);
    const stand = transaction(db, () => {
      const da = lies(db, kind, bereich);
      if (!da?.stand) throw new HttpError(409, "Das Kind hat hier noch nicht gespielt.");
      const neu = ueberspringe(plan, da.stand);
      if (!neu || neu.aufgabe.name !== aufgabe) throw new HttpError(409, "Das Kind ist inzwischen weiter. Die Übersicht ist jetzt neu.");
      schreibe(db, kind, bereich, plan, neu.stand, da.revision + 1, da.updatedAt);
      return lies(db, kind, bereich);
    });
    return c.json({ stand: kurz(plan, stand) });
  });

  app.get("/:bereich", (c) => {
    const { user, bereich } = spieler(c), da = lies(db, user.id, bereich), { k, g } = planFuer(user, bereich);
    return c.json({ konto: user.id, lehrkraft: user.role === "teacher", wahl: { k, g }, stand: da?.stand ?? null, revision: da?.revision ?? 0, durchgang: da?.durchgang ?? 0 });
  });

  app.put("/:bereich", async (c) => {
    const { user, bereich } = spieler(c), body = await readJson(c);
    if (body.konto !== user.id) throw new HttpError(403, "Inzwischen ist ein anderes Konto angemeldet.", { code: "konto" });
    // stand: null löscht den Spielstand („Neu beginnen“); Fortschritt im Kurs bleibt
    const stand = body.stand === null ? null : pruefeBurgStand(body.stand);
    if (!stand && body.stand !== null) throw new HttpError(400, "Der Spielstand ist nicht lesbar.");
    if (typeof body.revision !== "number" || !Number.isInteger(body.revision)) throw new HttpError(400, "Die Revision fehlt.");
    if (stand && Buffer.byteLength(JSON.stringify(stand)) > MAX_BYTES) throw new HttpError(413, "Der Spielstand ist zu groß.");
    const revision = body.revision;
    const konflikt = transaction(db, () => {
      const alt = lies(db, user.id, bereich);
      if ((alt?.revision ?? 0) !== revision) return { stand: alt?.stand ?? null, revision: alt?.revision ?? 0, durchgang: alt?.durchgang ?? 0 };
      schreibe(db, user.id, bereich, planFuer(user, bereich), stand, revision + 1);
      return null;
    });
    if (konflikt) return c.json({ error: "Dein Spielstand hat sich an anderer Stelle geändert.", ...konflikt }, 409);
    return c.json({ revision: revision + 1 });
  });
  return app;
}
