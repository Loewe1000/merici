// Drosselung beim Einlösen von Anmelde- und Einladungscodes (login-codes.ts, invitations.ts). Nur Fehlversuche zählen,
// nur im Arbeitsspeicher, Adressen werden nie gespeichert. Eine Klasse kommt oft über eine einzige Schul-Adresse, deshalb:
// - je Adresse FAILS_PER_IP Fehlversuche im Zeitfenster,
// - freigeschaltete Adressen oder Netze (Admin, Verwaltung → Anmeldung, in app_settings) FAILS_PER_TRUSTED_IP;
//   ihre Fehlversuche zählen nicht zur Gesamtgrenze, damit eine große Schule nicht alle anderen aussperrt,
// - über alle übrigen Adressen zusammen FAILS_TOTAL (schützt vor verteiltem Durchprobieren).
// Der lokale Admin-Zugang (local-admin.ts) hat eine eigene, strengere Drosselung.

import net from "node:net";
import { Hono, type Context } from "hono";
import type { AppEnv } from "@app/server/api.ts";
import { get, run, type Db } from "@app/server/db.ts";
import { isAdmin, type AdminOptions } from "@app/server/sessions.ts";
import { HttpError, readJson } from "./errors.ts";
import { clientIp } from "./reports.ts";
import type { CodeIpState } from "../src/shared/login-code-types.ts";

export const FAILS_PER_IP = 200;
export const FAILS_PER_TRUSTED_IP = 1000;
export const FAILS_TOTAL = 1000;
export const WINDOW_MINUTES = 15;
const WINDOW_MS = WINDOW_MINUTES * 60 * 1000;
/** höchstens so viele Einträge; Netze nicht größer als /16 (IPv4) bzw. /48 (IPv6) */
export const MAX_TRUSTED = 50;
const SETTING = "code-trusted-ips";

const fails = new Map<string, number[]>();

function recent(key: string, now: number): number[] {
  const list = (fails.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (list.length) fails.set(key, list); else fails.delete(key);
  return list;
}

/** „::ffff:1.2.3.4“ → „1.2.3.4“; Zonenangabe weg */
const plainIp = (ip: string) => ip.replace(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i, "$1").replace(/%.*$/, "");

/** Eintrag prüfen und vereinheitlichen: „1.2.3.4“, „1.2.3.0/24“, „2001:db8::/48“; Fehlertext oder Eintrag */
export function parseTrustedEntry(raw: string): { entry: string } | { error: string } {
  const text = raw.trim();
  const [addr = "", prefixText, extra] = text.split("/");
  const ip = plainIp(addr);
  const family = net.isIP(ip);
  if (!family || extra !== undefined) return { error: `„${text}“ ist keine IP-Adresse.` };
  if (prefixText === undefined) return { entry: ip };
  const prefix = Number(prefixText);
  const max = family === 4 ? 32 : 128;
  const min = family === 4 ? 16 : 48;
  if (!/^\d{1,3}$/.test(prefixText) || prefix > max) return { error: `„${text}“: die Netzangabe nach dem / stimmt nicht.` };
  if (prefix < min) return { error: `„${text}“ ist zu groß. Höchstens /${min} freischalten.` };
  return { entry: `${ip}/${prefix}` };
}

export function trustedEntries(db: Db): string[] {
  const raw = get<{ value: string }>(db, "SELECT value FROM app_settings WHERE key = ?", SETTING)?.value;
  try {
    const list: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

let cache: { raw: string; list: net.BlockList } | null = null;

function blockList(db: Db): net.BlockList {
  const entries = trustedEntries(db);
  const raw = JSON.stringify(entries);
  if (cache?.raw === raw) return cache.list;
  const list = new net.BlockList();
  for (const entry of entries) {
    const [ip = "", prefix] = entry.split("/");
    const type = net.isIP(ip) === 6 ? "ipv6" : "ipv4";
    try {
      if (prefix === undefined) list.addAddress(ip, type); else list.addSubnet(ip, Number(prefix), type);
    } catch { /* ungültiger Eintrag: ignorieren */ }
  }
  cache = { raw, list };
  return list;
}

export function isTrustedIp(db: Db, ip: string): boolean {
  const addr = plainIp(ip);
  const family = net.isIP(addr);
  if (!family) return false;
  return blockList(db).check(addr, family === 6 ? "ipv6" : "ipv4");
}

/** sieht nach Proxy oder Docker aus: dann ist TRUST_PROXY_HOPS vermutlich falsch und jede Anfrage käme von dieser Adresse */
export function looksLikeProxy(ip: string): boolean {
  const addr = plainIp(ip);
  if (addr === "::1" || addr === "unbekannt") return true;
  const m = /^(\d+)\.(\d+)\./.exec(addr);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 127 || (a === 172 && b >= 16 && b <= 31);
}

export function throttled(db: Db, ip: string, now: number): boolean {
  if (isTrustedIp(db, ip)) return recent("ip:" + ip, now).length >= FAILS_PER_TRUSTED_IP;
  return recent("ip:" + ip, now).length >= FAILS_PER_IP || recent("alle", now).length >= FAILS_TOTAL;
}

export function noteFail(db: Db, ip: string, now: number) {
  const keys = isTrustedIp(db, ip) ? ["ip:" + ip] : ["ip:" + ip, "alle"];
  for (const key of keys) fails.set(key, [...recent(key, now), now]);
  if (fails.size > 5000) for (const key of [...fails.keys()]) recent(key, now);
}

/** Für Tests */
export function resetCodeThrottle() {
  fails.clear();
  cache = null;
}

// ---------------------------------------------------------------------------
// Verwaltung → Anmeldung: freigeschaltete Adressen (nur Admins)

export function codeIpRoutes({ db, config }: { db: Db; config: AdminOptions & { trustProxyHops: number } }) {
  const app = new Hono<AppEnv>();
  const requireAdmin = (c: Context<AppEnv>) => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (!isAdmin(user, config)) throw new HttpError(403, "Das dürfen nur Admins.");
    return user;
  };
  const state = (c: Context<AppEnv>): CodeIpState => {
    const yourIp = plainIp(clientIp(c, config.trustProxyHops));
    return {
      ips: trustedEntries(db), yourIp, yourIpTrusted: isTrustedIp(db, yourIp), yourIpLooksLikeProxy: looksLikeProxy(yourIp),
      limits: { perIp: FAILS_PER_IP, perTrustedIp: FAILS_PER_TRUSTED_IP, total: FAILS_TOTAL, minutes: WINDOW_MINUTES, max: MAX_TRUSTED },
    };
  };

  app.get("/admin/code-ips", (c) => {
    requireAdmin(c);
    return c.json(state(c));
  });

  app.put("/admin/code-ips", async (c) => {
    const user = requireAdmin(c);
    const body = await readJson(c);
    if (!Array.isArray(body.ips) || body.ips.some((ip) => typeof ip !== "string")) throw new HttpError(400, "ips muss eine Liste sein.");
    const entries: string[] = [];
    for (const raw of body.ips as string[]) {
      if (!raw.trim()) continue;
      const parsed = parseTrustedEntry(raw);
      if ("error" in parsed) throw new HttpError(400, parsed.error);
      if (!entries.includes(parsed.entry)) entries.push(parsed.entry);
    }
    if (entries.length > MAX_TRUSTED) throw new HttpError(400, `Höchstens ${MAX_TRUSTED} Einträge.`);
    run(
      db,
      "INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at",
      SETTING, JSON.stringify(entries), user.id, new Date().toISOString(),
    );
    console.log(`[code] Freigeschaltete Adressen geändert von ${user.id.slice(0, 8)}…: ${entries.length} Einträge`);
    return c.json(state(c));
  });

  return app;
}
