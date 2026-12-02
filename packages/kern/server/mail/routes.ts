// Routen: Einstellungen in der App (/api/mail, angemeldet) und Abmelden per Link aus der Mail (/mail/abmelden, ohne Anmeldung).
//
// Abmelden: GET zeigt nur eine Seite mit Knopf (Mail-Programme und Scanner öffnen Links von selbst, das soll nichts abbestellen),
// POST bestellt ab. Mail-Programme mit „Abbestellen“-Knopf schicken nach RFC 8058 ein POST mit „List-Unsubscribe=One-Click“.

import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { get, type Db } from "@app/server/db.ts";
import { HttpError, readJson } from "../errors.ts";
import { MAIL_KIND_INFO, MAIL_USER_SQL, isMailKind, kindsFor, mailSettings, setMailAdmins, setMailHour, setMailPref, setMailRhythm, type MailUser } from "./prefs.ts";
import { verifyUnsubscribe } from "./token.ts";

export function mailApiRoutes({ db, live, adminAccounts }: { db: Db; live: () => boolean; adminAccounts: readonly string[] }) {
  setMailAdmins(adminAccounts);
  const app = new Hono<AppEnv>();
  const requireUser = (c: Context<AppEnv>) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    return user;
  };
  app.get("/", (c) => c.json(mailSettings(db, requireUser(c), live())));
  app.put("/", async (c) => {
    const user = requireUser(c);
    const body = await readJson(c);
    if (!isMailKind(body.kind) || !kindsFor(user).includes(body.kind)) throw new HttpError(400, "Diese Benachrichtigung gibt es nicht.");
    if (body.enabled === undefined && body.hour === undefined && body.rhythm === undefined) throw new HttpError(400, "enabled, hour oder rhythm fehlt.");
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
    return c.json(mailSettings(db, user, live()));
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
  const invalid = (c: Context) => c.html(page(appName, "Link ungültig", `<h1>Dieser Link funktioniert nicht</h1><p>Vielleicht ist er unvollständig. Du kannst die E-Mails auch in der App abbestellen: im Menü unter „E-Mail-Benachrichtigungen“.</p><p><a href="${esc(publicUrl)}/">Zu ${esc(appName)}</a></p>`), 400);

  app.get("/abmelden", (c) => {
    const token = c.req.query("t");
    const found = userOf(token);
    if (!found) return invalid(c);
    const label = found.kind === "alle" ? "alle E-Mails" : `E-Mails zu „${MAIL_KIND_INFO[found.kind].label}“`;
    const action = `/mail/abmelden?t=${encodeURIComponent(token!)}`;
    return c.html(page(appName, "Abbestellen", `<h1>E-Mails abbestellen</h1><p>Möchtest du ${esc(label)} von ${esc(appName)} nicht mehr bekommen?</p>
<form method="post" action="${esc(action)}"><button type="submit" name="was" value="diese">Abbestellen</button>${found.kind === "alle" ? "" : `<button type="submit" class="leise" name="was" value="alle">Alle E-Mails abbestellen</button>`}</form>
<p>Einschalten kannst du sie jederzeit wieder in der App im Menü unter „E-Mail-Benachrichtigungen“.</p>`));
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
    return c.html(page(appName, "Abbestellt", `<h1>Erledigt</h1><p>${esc(what)} von ${esc(appName)}.</p><p>Einschalten kannst du sie jederzeit wieder in der App im Menü unter „E-Mail-Benachrichtigungen“.</p><p><a href="${esc(publicUrl)}/">Zu ${esc(appName)}</a></p>`));
  });

  return app;
}
