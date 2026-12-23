// Routen: Einstellungen in der App (/api/mail, angemeldet) und Abmelden per Link aus der Mail (/mail/abmelden, ohne Anmeldung).
//
// Abmelden: GET zeigt nur eine Seite mit Knopf (Mail-Programme und Scanner öffnen Links von selbst, das soll nichts abbestellen),
// POST bestellt ab. Mail-Programme mit „Abbestellen“-Knopf schicken nach RFC 8058 ein POST mit „List-Unsubscribe=One-Click“.

import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { get, type Db } from "@app/server/db.ts";
import { HttpError, readJson } from "../errors.ts";
import { MAIL_KINDS, MAIL_KIND_INFO, MAIL_USER_SQL, addressOf, isMailAdmin, isMailKind, parseClock, setMailClock, kindsFor, mailSettings, setMailAdmins, setMailHour, setMailPref, setMailRhythm, type MailUser } from "./prefs.ts";
import { verifyUnsubscribe } from "./token.ts";
import { addDevice, deviceCount, hasDevice, pushEnabled, pushPrefEnabled, removeDevice, setPushPref } from "../push/store.ts";
import { plausibleEndpoint, sendPush } from "../push/webpush.ts";
import { activePushKeys, pushSwitchedOn, setPushSwitch, vapidKeys } from "../push/keys.ts";
import { offeneHausaufgaben } from "../push/offen.ts";
import { alleWahl, fachWahl, kontoBenachrichtigungsLage, setzeBenachrichtigungFuer } from "../konto/push-konto.ts";
import { kontoPruefung } from "../konto/sitzung.ts";
import { merkeAboDerAnfrage } from "../konto/aktivitaet.ts";
import { SESSION_COOKIE } from "../sessions.ts";
import { fachName } from "../../src/shared/konto-types.ts";
import { PUSH_FACH_WAHLEN, type KontoBenachrichtigungen, type MailKind, type MailSettings, type PushFachWahl } from "../../src/shared/mail-types.ts";

const istWahl = (wert: unknown): wert is PushFachWahl => PUSH_FACH_WAHLEN.includes(wert as PushFachWahl);
/** gleiche Reihenfolge wie die Startseite „Fach wählen“ */
const REIHENFOLGE = ["mathe", "physik", "informatik", "musik", "deutsch", "englisch", "franzoesisch", "spanisch", "latein"];
const rang = (fach: string) => { const i = REIHENFOLGE.indexOf(fach); return i < 0 ? REIHENFOLGE.length : i; };

export function mailApiRoutes({ db, live, adminAccounts, secret }: { db: Db; live: () => boolean; adminAccounts: readonly string[]; secret: string }) {
  setMailAdmins(adminAccounts);
  const pushKeys = () => activePushKeys(db, secret);
  /** Benachrichtigungen für alle Fächer (Paket 16, Ergänzung): Stand der Konto-Person, null ohne gemeinsames Konto. Fehler gibt 503. */
  const kontoLage = (user: MailUser) => kontoPruefung(() => kontoBenachrichtigungsLage(db, user.id));
  /** Hat sich die Fach-Person nie mit IServ angemeldet (Spalte sub leer)? Fehler (alte Tabelle ohne Spalte) zählen als nein. */
  const ohneIservAnmeldung = (userId: string): boolean => {
    try { return !get<{ sub: string | null }>(db, "SELECT sub FROM users WHERE id = ?", userId)?.sub; } catch { return false; }
  };
  const settingsOf = (user: MailUser): MailSettings => {
    const keys = pushKeys();
    const settings = mailSettings(db, user, live(), keys ? { publicKey: keys.publicKey, devices: deviceCount(db, user.id), enabled: (kind) => pushEnabled(db, user, kind) } : null);
    // Fehler der Konto-Ebene (Datenbank besetzt …) dürfen die E-Mail- und Fach-Einstellungen nicht mitreißen: dann ohne `konto`
    let lage: ReturnType<typeof kontoLage> = null;
    if (keys || user.role === "student") { try { lage = kontoLage(user); } catch { lage = null; } }
    if (!lage) return settings;
    // Kind ohne IServ-Anmeldung (nur mit Anmeldecode, Spalte sub leer) und ohne gespeicherte Adresse: E-Mails kämen nie an. Nur mit
    // gemeinsamem Konto (Einzel-Container wie vorher).
    const ohneIserv = user.role === "student" && !settings.address && ohneIservAnmeldung(user.id);
    if (!keys) return ohneIserv ? { ...settings, ohneIserv } : settings;
    const arten = kindsFor(user);
    return {
      ...settings,
      ...(ohneIserv ? { ohneIserv } : {}),
      konto: {
        fach: lage.fach,
        kinds: Object.fromEntries(arten.map((art) => [art, fachWahl(lage.zeilen, art, lage.fach)])) as Partial<Record<MailKind, PushFachWahl>>,
        alle: Object.fromEntries(arten.flatMap((art) => { const w = alleWahl(lage.zeilen, art); return w === null ? [] : [[art, w]]; })) as Partial<Record<MailKind, boolean>>,
      },
    };
  };
  /** Liste für „Mein Konto“: je Art der Eintrag für alle Fächer und die Abweichung je Fach; eine Art, die es in einem Fach (Rolle) nicht gibt, ist dort null */
  const kontoListe = (user: MailUser): KontoBenachrichtigungen | null => {
    const lage = kontoLage(user);
    if (!lage) return null;
    const faecher = [...lage.faecher].sort((a, b) => rang(a.fach) - rang(b.fach));
    // im eigenen Fach genau die Arten der Person (auch die nur für Admins), in den anderen die Arten der Rolle dort ohne die nur für Admins
    // (ob die Person dort Admin ist, weiß dieses Fach nicht; defaultFor filtert sie dort sonst ohnehin heraus)
    const artenIn = (f: { fach: string; rolle: "teacher" | "student" }): MailKind[] =>
      f.fach === lage.fach ? kindsFor(user) : MAIL_KINDS.filter((art) => MAIL_KIND_INFO[art].defaults.admin === undefined && MAIL_KIND_INFO[art].defaults[f.rolle] !== undefined);
    const jeFach = new Map(faecher.map((f) => [f.fach, new Set(artenIn(f))]));
    const arten = MAIL_KINDS.filter((art) => faecher.some((f) => jeFach.get(f.fach)!.has(art)));
    const hierArten = jeFach.get(lage.fach) ?? new Set<MailKind>();
    return {
      ...(user.role === "student" && ohneIservAnmeldung(user.id) && !addressOf(db, user.id) ? { ohneIserv: true } : {}),
      faecher: faecher.map((f) => ({ fach: f.fach, name: fachName(f.fach), hier: f.fach === lage.fach })),
      ohneKonto: [...lage.ohneKonto].sort((a, b) => rang(a) - rang(b)).map((fach) => ({ fach, name: fachName(fach) })),
      arten: arten.map((art) => ({
        art,
        label: MAIL_KIND_INFO[art].label,
        alle: alleWahl(lage.zeilen, art),
        // Anzeige, solange für alle Fächer nichts festgelegt ist: die Einstellung in diesem Fach (sonst aus, wie der Standard)
        standard: hierArten.has(art) ? pushPrefEnabled(db, user.id, art) : false,
        faecher: Object.fromEntries(faecher.map((f) => [f.fach, jeFach.get(f.fach)!.has(art) ? fachWahl(lage.zeilen, art, f.fach) : null])),
      })),
    };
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
    if (body.enabled === undefined && body.push === undefined && body.pushFach === undefined && body.hour === undefined && body.rhythm === undefined && body.time === undefined) throw new HttpError(400, "enabled, push, pushFach, hour, time oder rhythm fehlt.");
    if (body.pushFach !== undefined) {
      // Abweichung dieses Fachs von der Einstellung für alle Fächer (nur mit gemeinsamem Konto)
      if (!istWahl(body.pushFach)) throw new HttpError(400, "pushFach muss „wie-alle“, „an“ oder „aus“ sein.");
      if (!pushKeys()) throw new HttpError(409, "Mitteilungen sind auf diesem Server nicht eingerichtet.");
      const lage = kontoLage(user);
      if (!lage) throw new HttpError(409, "Die Einstellung für alle Fächer gibt es hier nicht.");
      kontoPruefung(() => setzeBenachrichtigungFuer(db, user.id, body.kind as MailKind, lage.fach, body.pushFach as PushFachWahl));
    }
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

  // „Mein Konto“ → Benachrichtigungen für alle Fächer (Paket 16, Ergänzung): 404 ohne gemeinsames Konto
  app.get("/konto", (c) => {
    const liste = kontoListe(requireUser(c));
    if (!liste) throw new HttpError(404, "Die Einstellung für alle Fächer gibt es hier nicht.");
    c.header("Cache-Control", "no-store");
    return c.json(liste);
  });
  app.put("/konto", async (c) => {
    const user = requireUser(c);
    const body = await readJson(c);
    const liste = kontoListe(user);
    if (!liste) throw new HttpError(404, "Die Einstellung für alle Fächer gibt es hier nicht.");
    const zeile = liste.arten.find((a) => a.art === body.art);
    if (!zeile) throw new HttpError(400, "Diese Benachrichtigung gibt es nicht.");
    if (!istWahl(body.wert)) throw new HttpError(400, "wert muss „wie-alle“, „an“ oder „aus“ sein.");
    const fach = body.fach === null || body.fach === undefined ? null : String(body.fach);
    if (fach !== null && (!Object.hasOwn(zeile.faecher, fach) || zeile.faecher[fach] === null)) throw new HttpError(400, "Diese Benachrichtigung gibt es in diesem Fach nicht.");
    kontoPruefung(() => setzeBenachrichtigungFuer(db, user.id, zeile.art, fach, body.wert as PushFachWahl));
    return c.json(kontoListe(user));
  });
  // Offene Hausaufgaben in diesem Fach (Zähler am Symbol der Merici-App, Startseite): nur Kinder, Lehrkräfte 0
  app.get("/offen", (c) => {
    const user = requireUser(c);
    c.header("Cache-Control", "no-store");
    return c.json({ offen: user.role === "student" ? offeneHausaufgaben(db, user.id) ?? 0 : 0 });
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
    // das Abo endet mit der Anmeldung, in der es entstand (Abmelden, Inaktivität; konto/leerlauf.ts), gefunden über die Fach-Sitzung
    merkeAboDerAnfrage(db, c, body.endpoint, { userId: user.id, secure: true, fachCookie: SESSION_COOKIE });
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
  const invalid = (c: Context) => c.html(page(appName, "Link ungültig", `<h1>Dieser Link funktioniert nicht</h1><p>Vielleicht ist er unvollständig. Du kannst die E-Mails auch in der App abbestellen: im Menü unter „Mitteilungen und E-Mails“.</p><p><a href="${esc(publicUrl)}/">Zu ${esc(appName)}</a></p>`), 400);

  app.get("/abmelden", (c) => {
    const token = c.req.query("t");
    const found = userOf(token);
    if (!found) return invalid(c);
    const label = found.kind === "alle" ? "alle E-Mails" : `E-Mails zu „${MAIL_KIND_INFO[found.kind].label}“`;
    const action = `/mail/abmelden?t=${encodeURIComponent(token!)}`;
    return c.html(page(appName, "Abbestellen", `<h1>E-Mails abbestellen</h1><p>Möchtest du ${esc(label)} von ${esc(appName)} nicht mehr bekommen?</p>
<form method="post" action="${esc(action)}"><button type="submit" name="was" value="diese">Abbestellen</button>${found.kind === "alle" ? "" : `<button type="submit" class="leise" name="was" value="alle">Alle E-Mails abbestellen</button>`}</form>
<p>Einschalten kannst du sie jederzeit wieder in der App im Menü unter „Mitteilungen und E-Mails“.</p>`));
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
    return c.html(page(appName, "Abbestellt", `<h1>Erledigt</h1><p>${esc(what)} von ${esc(appName)}.</p><p>Einschalten kannst du sie jederzeit wieder in der App im Menü unter „Mitteilungen und E-Mails“.</p><p><a href="${esc(publicUrl)}/">Zu ${esc(appName)}</a></p>`));
  });

  return app;
}
