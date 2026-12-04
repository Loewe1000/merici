// Routen: Einstellungen in der App (/api/mail, angemeldet) und Abmelden per Link aus der Mail (/mail/abmelden, ohne Anmeldung).
//
// Abmelden: GET zeigt nur eine Seite mit Knopf (Mail-Programme und Scanner öffnen Links von selbst, das soll nichts abbestellen),
// POST bestellt ab. Mail-Programme mit „Abbestellen“-Knopf schicken nach RFC 8058 ein POST mit „List-Unsubscribe=One-Click“.

import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { get, type Db } from "@app/server/db.ts";
import { HttpError, readJson } from "../errors.ts";
import { MAIL_KIND_INFO, MAIL_USER_SQL, isMailAdmin, isMailKind, parseClock, setMailClock, kindsFor, mailSettings, setMailAdmins, setMailHour, setMailPref, setMailRhythm, type MailUser } from "./prefs.ts";
import { verifyUnsubscribe } from "./token.ts";
import { addDevice, deviceCount, hasDevice, pushEnabled, removeDevice, setPushPref } from "../push/store.ts";
import { plausibleEndpoint, sendPush } from "../push/webpush.ts";
import { activePushKeys, pushSwitchedOn, setPushSwitch, vapidKeys } from "../push/keys.ts";

export function mailApiRoutes({ db, live, adminAccounts, secret }: { db: Db; live: () => boolean; adminAccounts: readonly string[]; secret: string }) {
  setMailAdmins(adminAccounts);
  const pushKeys = () => activePushKeys(db, secret);
  const settingsOf = (user: MailUser) => {
    const keys = pushKeys();
    return mailSettings(db, user, live(), keys ? { publicKey: keys.publicKey, devices: deviceCount(db, user.id), enabled: (kind) => pushEnabled(db, user, kind) } : null);
  };
  const app = new Hono<AppEnv>();
  const requireUser = (c: Context<AppEnv>) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    return user;
  };
  app.get("/", (c) => c.json(settingsOf(requireUser(c))));
  app.put("/", async (c) => {
    const user = requireUser(c);
    const body = await readJson(c);
    if (!isMailKind(body.kind) || !kindsFor(user).includes(body.kind)) throw new HttpError(400, "Diese Benachrichtigung gibt es nicht.");
    if (body.enabled === undefined && body.push === undefined && body.hour === undefined && body.rhythm === undefined && body.time === undefined) throw new HttpError(400, "enabled, push, hour, time oder rhythm fehlt.");
    if (body.time !== undefined) {
      const minutes = parseClock(body.time);
      if (minutes === null || !MAIL_KIND_INFO[body.kind].clock) throw new HttpError(400, "Diese Uhrzeit gibt es hier nicht.");
      try { setMailClock(db, user, body.kind, minutes); } catch (error) { throw new HttpError(400, (error as Error).message); }
    }
    if (body.push !== undefined) {
      if (typeof body.push !== "boolean") throw new HttpError(400, "push muss true oder false sein.");
      if (body.push && !pushKeys()) throw new HttpError(409, "Mitteilungen sind auf diesem Server nicht eingerichtet.");
      setPushPref(db, user, body.kind, body.push);
    }
    if (body.rhythm !== undefined) {
      const rhythms = MAIL_KIND_INFO[body.kind].rhythms;
      if (typeof body.rhythm !== "string" || !rhythms?.some((r) => r.value === body.rhythm)) throw new HttpError(400, "Diesen Rhythmus gibt es hier nicht.");
      setMailRhythm(db, user, body.kind, body.rhythm);
    }
    if (body.enabled !== undefined && typeof body.enabled !== "boolean") throw new HttpError(400, "enabled muss true oder false sein.");
    if (body.hour !== undefined) {
      const hours = MAIL_KIND_INFO[body.kind].hours;
      if (typeof body.hour !== "number" || !hours?.some((h) => h.hour === body.hour)) throw new HttpError(400, "Diese Uhrzeit gibt es hier nicht.");
      setMailHour(db, user, body.kind, body.hour);
    }
    if (typeof body.enabled === "boolean") setMailPref(db, user, body.kind, body.enabled);
    return c.json(settingsOf(user));
  });

  // Verwaltung → Benachrichtigungen (nur Admins): Stand von E-Mail und Mitteilungen, Mitteilungen für die Schule an/aus
  const requireAdmin = (c: Context<AppEnv>) => {
    const user = requireUser(c);
    if (!isMailAdmin(user)) throw new HttpError(403, "Nur für Admins.");
    return user;
  };
  const adminView = () => {
    const since = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
    const n = (sql: string, ...args: string[]) => get<{ n: number }>(db, sql, ...args)?.n ?? 0;
    return {
      mailLive: live(),
      push: {
        on: pushSwitchedOn(db),
        source: vapidKeys(db, secret).source,
        people: n("SELECT COUNT(DISTINCT user_id) AS n FROM push_subscriptions"),
        devices: n("SELECT COUNT(*) AS n FROM push_subscriptions"),
        sent7: n("SELECT COUNT(*) AS n FROM push_queue WHERE state = 'gesendet' AND done_at >= ?", since),
        failed7: n("SELECT COUNT(*) AS n FROM push_queue WHERE state = 'fehler' AND done_at >= ?", since),
      },
      mail: {
        sent7: n("SELECT COUNT(*) AS n FROM mail_queue WHERE state IN ('gesendet', 'probelauf') AND done_at >= ?", since),
        failed7: n("SELECT COUNT(*) AS n FROM mail_queue WHERE state = 'fehler' AND done_at >= ?", since),
      },
    };
  };
  app.get("/verwaltung", (c) => { requireAdmin(c); return c.json(adminView()); });
  app.put("/verwaltung", async (c) => {
    requireAdmin(c);
    const body = await readJson(c);
    if (typeof body.push !== "boolean") throw new HttpError(400, "push muss true oder false sein.");
    setPushSwitch(db, body.push);
    return c.json(adminView());
  });

  // Mitteilungen: dieses Gerät anmelden (PushSubscription.toJSON() aus dem Browser) bzw. abmelden
  app.post("/geraet", async (c) => {
    const user = requireUser(c);
    if (!pushKeys()) throw new HttpError(409, "Mitteilungen sind auf diesem Server nicht eingerichtet.");
    const body = await readJson(c);
    const keys = (body.keys ?? {}) as { p256dh?: unknown; auth?: unknown };
    const b64 = (v: unknown, min: number, max: number): v is string => typeof v === "string" && /^[A-Za-z0-9_-]+={0,2}$/.test(v) && v.length >= min && v.length <= max;
    if (!plausibleEndpoint(body.endpoint) || !b64(keys.p256dh, 80, 100) || !b64(keys.auth, 16, 30)) throw new HttpError(400, "Dieses Gerät lässt sich nicht anmelden.");
    addDevice(db, user.id, { endpoint: body.endpoint, p256dh: keys.p256dh, auth: keys.auth, device: typeof body.device === "string" ? body.device : null });
    return c.json(settingsOf(user));
  });
  app.delete("/geraet", async (c) => {
    const user = requireUser(c);
    const body = await readJson(c);
    if (typeof body.endpoint === "string") removeDevice(db, user.id, body.endpoint);
    return c.json(settingsOf(user));
  });
  // Test-Mitteilung an dieses Gerät, sofort (ohne Warteschlange und Ruhezeit)
  app.post("/geraet/probe", async (c) => {
    const user = requireUser(c);
    const keys = pushKeys();
    if (!keys) throw new HttpError(409, "Mitteilungen sind auf diesem Server nicht eingerichtet.");
    const body = await readJson(c);
    if (typeof body.endpoint !== "string" || !hasDevice(db, user.id, body.endpoint)) throw new HttpError(404, "Dieses Gerät ist nicht angemeldet.");
    const device = get<{ endpoint: string; p256dh: string; auth: string }>(db, "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ? AND endpoint = ?", user.id, body.endpoint)!;
    const result = await sendPush(device, { title: "Mitteilungen sind an", body: "Hier erscheinen ab jetzt Hinweise von Merici.", url: "/", tag: "probe" }, keys, 600);
    if (!result.ok) {
      if (result.gone) removeDevice(db, user.id, body.endpoint);
      throw new HttpError(503, result.gone ? "Das Gerät ist beim Push-Dienst nicht mehr bekannt. Bitte Mitteilungen neu erlauben." : `Der Push-Dienst hat die Mitteilung nicht angenommen (${result.status}${result.message ? `, ${result.message.slice(0, 80)}` : ""}).`);
    }
    return c.json({ ok: true });
  });
  return app;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function page(appName: string, title: string, body: string): string {
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${esc(appName)}</title>
<style>body{margin:0;background:#f4f5f7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1d2433;line-height:1.5}
main{max-width:480px;margin:48px auto;padding:24px;background:#fff;border-radius:12px}h1{font-size:22px;margin:0 0 12px}
button{font:inherit;font-weight:600;background:#2f5bd3;color:#fff;border:0;border-radius:8px;padding:10px 18px;cursor:pointer;margin:4px 8px 4px 0}
button.leise{background:#e8ebf2;color:#1d2433}a{color:#2f5bd3}</style></head>
<body><main>${body}</main></body></html>`;
}

export function mailPublicRoutes({ db, secret, appName, publicUrl }: { db: Db; secret: string; appName: string; publicUrl: string }) {
  const app = new Hono();
  const userOf = (token: unknown) => {
    const parsed = verifyUnsubscribe(secret, token);
    if (!parsed) return null;
    const user = get<MailUser>(db, `SELECT ${MAIL_USER_SQL} FROM users u WHERE u.id = ?`, parsed.userId);
    return user ? { user, kind: parsed.kind } : null;
  };
  const invalid = (c: Context) => c.html(page(appName, "Link ungültig", `<h1>Dieser Link funktioniert nicht</h1><p>Vielleicht ist er unvollständig. Du kannst die E-Mails auch in der App abbestellen: im Menü unter „Benachrichtigungen“.</p><p><a href="${esc(publicUrl)}/">Zu ${esc(appName)}</a></p>`), 400);

  app.get("/abmelden", (c) => {
    const token = c.req.query("t");
    const found = userOf(token);
    if (!found) return invalid(c);
    const label = found.kind === "alle" ? "alle E-Mails" : `E-Mails zu „${MAIL_KIND_INFO[found.kind].label}“`;
    const action = `/mail/abmelden?t=${encodeURIComponent(token!)}`;
    return c.html(page(appName, "Abbestellen", `<h1>E-Mails abbestellen</h1><p>Möchtest du ${esc(label)} von ${esc(appName)} nicht mehr bekommen?</p>
<form method="post" action="${esc(action)}"><button type="submit" name="was" value="diese">Abbestellen</button>${found.kind === "alle" ? "" : `<button type="submit" class="leise" name="was" value="alle">Alle E-Mails abbestellen</button>`}</form>
<p>Einschalten kannst du sie jederzeit wieder in der App im Menü unter „Benachrichtigungen“.</p>`));
  });

  app.post("/abmelden", async (c) => {
    const found = userOf(c.req.query("t"));
    if (!found) return invalid(c);
    let form: Record<string, unknown> = {};
    try { form = await c.req.parseBody(); } catch { /* leerer Körper */ }
    const all = found.kind === "alle" || form.was === "alle";
    const kinds = all ? kindsFor(found.user) : found.kind === "alle" ? [] : [found.kind];
    for (const kind of kinds) if (kindsFor(found.user).includes(kind)) setMailPref(db, found.user, kind, false);
    if (form["List-Unsubscribe"] === "One-Click") return c.text("Abbestellt.");
    const what = all ? "Du bekommst keine E-Mails mehr" : `Du bekommst keine E-Mails mehr zu „${MAIL_KIND_INFO[kinds[0]!].label}“`;
    return c.html(page(appName, "Abbestellt", `<h1>Erledigt</h1><p>${esc(what)} von ${esc(appName)}.</p><p>Einschalten kannst du sie jederzeit wieder in der App im Menü unter „Benachrichtigungen“.</p><p><a href="${esc(publicUrl)}/">Zu ${esc(appName)}</a></p>`));
  });

  return app;
}
