// KI in der Aufgaben-Werkstatt (Schema 35): Chat mit einem OpenAI-kompatiblen Anbieter (Standard DeepSeek), Bilder (gpt-image),
// Bilderverwaltung (Upload, öffentliche Auslieferung), Admin-Einstellungen mit verschlüsselten Schlüsseln und Monatslimits.
//   /api/admin/ai            Einstellungen (nur Admin), /usage, /limits/:userId
//   /api/workshop/ai         /usage (eigener Verbrauch), /chat
//   /api/workshop/images     Liste, Upload, KI-Erzeugung (/generate), Löschen, GET /:id öffentlich (Kinder sehen die Bilder)
// Schlüssel liegen nur verschlüsselt in app_settings (AES-256-GCM, Schlüssel aus dem Sitzungsgeheimnis) und verlassen den Server nie.
// An den Anbieter gehen nur Vorlage, Prüfbericht und die Nachrichten der Lehrkraft – keine personenbezogenen Daten.

import crypto from "node:crypto";
import { Hono, type Context } from "hono";
import type {
  AiSettings, AiSettingsUpdate, AiUsageInfo, AiUserUsage, WorkshopChatEvent, WorkshopChatMessage, WorkshopChatResponse, WorkshopImageInfo, WorkshopTestReport,
} from "@app/src/shared/api-types.ts";
import type { AppEnv } from "@app/server/api.ts";
import { aiAllowPrivateUrls, type Config } from "@app/server/config.ts";
import { all, get, nowIso, run, type Db, type UserRow } from "@app/server/db.ts";
import { HttpError, readJson } from "@schule/kern/server/errors.ts";
import { isAdmin } from "@schule/kern/server/sessions.ts";
import { CHAT_TOOLS, chatSystemPrompt, reportText, runChat, type ChatMessage, type CompletionResult } from "@app/server/workshop-chat.ts";
import { RequestAborted, checkImageDimensions, checkTarget, checkTargetSync, rateLimit, readLimited, safeFetch, stripImageMetadata } from "./workshop-safety.ts";
import { hasRight } from "@schule/kern/server/rights.ts";
import { MAX_TEMPLATE_DEPTH, requireAuthor, tooDeep } from "./workshop.ts";
import { profil } from "@schule/kern/src/shared/profil.ts";
import { serverProfil } from "@schule/kern/server/profil.ts";

// ---------------------------------------------------------------------------
// Einstellungen

const DEFAULTS = {
  chat: { provider: "deepseek" as AiSettings["chat"]["provider"], baseUrl: "https://api.deepseek.com", model: "deepseek-chat", maxTokens: 8192 },
  image: { baseUrl: "https://api.openai.com/v1", model: "gpt-image-1", size: "1024x1024", quality: "medium" as AiSettings["image"]["quality"] },
  limits: { chatTokensPerMonth: 1_000_000 as number | null, imagesPerMonth: 30 as number | null },
};
const PRESETS: Record<AiSettings["chat"]["provider"], { baseUrl: string; model: string } | null> = {
  deepseek: { baseUrl: "https://api.deepseek.com", model: "deepseek-chat" },
  openai: { baseUrl: "https://api.openai.com/v1", model: "gpt-4.1-mini" },
  custom: null,
};
const IMAGE_SIZES = ["1024x1024", "1024x1536", "1536x1024", "auto"];
const QUALITIES = ["low", "medium", "high"] as const;
const PROVIDERS = ["deepseek", "openai", "custom"] as const;

interface StoredConfig {
  chat: { provider: AiSettings["chat"]["provider"]; baseUrl: string; model: string; maxTokens: number };
  image: { baseUrl: string; model: string; size: string; quality: AiSettings["image"]["quality"] };
  limits: AiSettings["limits"];
}

function setting(db: Db, key: string): string | null {
  return get<{ value: string }>(db, "SELECT value FROM app_settings WHERE key = ?", key)?.value ?? null;
}
function saveSetting(db: Db, key: string, value: string, userId: string) {
  run(db, "INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at", key, value, userId, nowIso());
}

export function readConfig(db: Db): StoredConfig {
  let stored: Partial<StoredConfig> = {};
  try { stored = JSON.parse(setting(db, "ai.config") ?? "{}") as Partial<StoredConfig>; } catch { /* Standard */ }
  return {
    chat: { ...DEFAULTS.chat, ...(stored.chat ?? {}) },
    image: { ...DEFAULTS.image, ...(stored.image ?? {}) },
    limits: { ...DEFAULTS.limits, ...(stored.limits ?? {}) },
  };
}

// --- Schlüssel verschlüsseln (AES-256-GCM, Schlüssel per HKDF aus dem Sitzungsgeheimnis) ---

const aesKey = (secret: string) => Buffer.from(crypto.hkdfSync("sha256", secret, serverProfil.salts.aiKeys, "ai-keys", 32));

export function encryptKey(secret: string, plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", aesKey(secret), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), data.toString("base64")].join(":");
}

export function decryptKey(secret: string, stored: string): string | null {
  const [version, iv, tag, data] = stored.split(":");
  if (version !== "v1" || !iv || !tag || !data) return null;
  try {
    const decipher = crypto.createDecipheriv("aes-256-gcm", aesKey(secret), Buffer.from(iv, "base64"));
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
  } catch {
    return null; // Sitzungsgeheimnis geändert → Schlüssel neu eintragen
  }
}

type KeyKind = "chat" | "image";
const keyName = (kind: KeyKind) => `ai.key.${kind}`;
const hintName = (kind: KeyKind) => `ai.hint.${kind}`;

function readKey(db: Db, secret: string, kind: KeyKind): string | null {
  const stored = setting(db, keyName(kind));
  const own = stored ? decryptKey(secret, stored) : null;
  if (own) return own;
  // Bilder ohne eigenen Schlüssel: Schlüssel des Chats, wenn dieser ebenfalls bei OpenAI liegt
  if (kind === "image" && readConfig(db).chat.provider === "openai") {
    const chat = setting(db, keyName("chat"));
    return chat ? decryptKey(secret, chat) : null;
  }
  return null;
}

export function readSettings(db: Db): AiSettings {
  const c = readConfig(db);
  const hint = (kind: KeyKind) => {
    const set = setting(db, keyName(kind)) !== null;
    return { keySet: set, keyHint: set ? setting(db, hintName(kind)) : null };
  };
  return { chat: { ...c.chat, ...hint("chat") }, image: { provider: "openai", ...c.image, ...hint("image") }, limits: c.limits };
}

function boundedInt(value: unknown, what: string, max = 1_000_000_000): number | null {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > max) throw new HttpError(400, `${what}: bitte eine ganze Zahl ab 0 angeben (leer = unbegrenzt).`);
  return value;
}

function cleanUrl(value: unknown): string {
  if (typeof value !== "string") throw new HttpError(400, "Die Basis-URL muss ein Text sein.");
  const text = value.trim().replace(/\/+$/, "");
  let url: URL;
  try { url = new URL(text); } catch { throw new HttpError(400, "Die Basis-URL ist keine gültige Adresse (z. B. https://api.deepseek.com)."); }
  if (url.protocol !== "https:" && !(url.protocol === "http:" && aiAllowPrivateUrls())) throw new HttpError(400, "Die Basis-URL muss mit https:// beginnen.");
  if (url.username || url.password) throw new HttpError(400, "Die Basis-URL darf keine Zugangsdaten enthalten.");
  checkTargetSync(url); // Namen werden bei jedem Aufruf zusätzlich aufgelöst und geprüft (workshop-safety.ts)
  return text;
}
const cleanModel = (value: unknown): string => {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 100) throw new HttpError(400, "Bitte einen Modellnamen angeben.");
  return value.trim();
};

export function updateSettings(db: Db, secret: string, admin: UserRow, update: AiSettingsUpdate): AiSettings {
  const c = readConfig(db);
  const body = update as Record<string, Record<string, unknown> | undefined>;
  const chat = body.chat, image = body.image, limits = body.limits;
  if (chat) {
    if (chat.provider !== undefined) {
      if (!PROVIDERS.includes(chat.provider as never)) throw new HttpError(400, "Diesen Anbieter gibt es nicht.");
      const next = chat.provider as AiSettings["chat"]["provider"];
      // Anbieter gewechselt, ohne Adresse/Modell mitzuschicken → Voreinstellung des Anbieters
      const preset = PRESETS[next];
      if (next !== c.chat.provider && preset) {
        if (chat.baseUrl === undefined) c.chat.baseUrl = preset.baseUrl;
        if (chat.model === undefined) c.chat.model = preset.model;
      }
      c.chat.provider = next;
    }
    if (chat.baseUrl !== undefined) c.chat.baseUrl = cleanUrl(chat.baseUrl);
    if (chat.model !== undefined) c.chat.model = cleanModel(chat.model);
    if (chat.maxTokens !== undefined) {
      // Höchstlänge einer Antwort: DeepSeek deepseek-chat bis 8 192, andere Modelle mehr – der Anbieter lehnt zu große Werte ab
      if (typeof chat.maxTokens !== "number" || !Number.isInteger(chat.maxTokens) || chat.maxTokens < 1000 || chat.maxTokens > 128_000) throw new HttpError(400, "Höchstlänge einer Antwort: bitte eine ganze Zahl von 1 000 bis 128 000 Tokens.");
      c.chat.maxTokens = chat.maxTokens;
    }
  }
  if (image) {
    if (image.baseUrl !== undefined) c.image.baseUrl = cleanUrl(image.baseUrl);
    if (image.model !== undefined) c.image.model = cleanModel(image.model);
    if (image.size !== undefined) {
      if (typeof image.size !== "string" || !(IMAGE_SIZES.includes(image.size) || /^\d{3,4}x\d{3,4}$/.test(image.size))) throw new HttpError(400, "Diese Bildgröße ist nicht möglich (z. B. 1024x1024).");
      c.image.size = image.size;
    }
    if (image.quality !== undefined) {
      if (!QUALITIES.includes(image.quality as never)) throw new HttpError(400, "Die Qualität muss low, medium oder high sein.");
      c.image.quality = image.quality as AiSettings["image"]["quality"];
    }
  }
  if (limits) {
    if ("chatTokensPerMonth" in limits) c.limits.chatTokensPerMonth = boundedInt(limits.chatTokensPerMonth, "Chat-Kontingent");
    if ("imagesPerMonth" in limits) c.limits.imagesPerMonth = boundedInt(limits.imagesPerMonth, "Bild-Kontingent", 100000);
  }
  for (const kind of ["chat", "image"] as const) {
    const key = (kind === "chat" ? chat : image)?.key;
    if (key === undefined) continue;
    if (typeof key !== "string" || key.length > 500) throw new HttpError(400, "Der Schlüssel ist ungültig.");
    const trimmed = key.trim();
    if (!trimmed) {
      run(db, "DELETE FROM app_settings WHERE key IN (?, ?)", keyName(kind), hintName(kind));
    } else {
      if (/\s/.test(trimmed)) throw new HttpError(400, "Der Schlüssel darf keine Leerzeichen enthalten.");
      saveSetting(db, keyName(kind), encryptKey(secret, trimmed), admin.id);
      saveSetting(db, hintName(kind), trimmed.slice(-4), admin.id);
    }
  }
  saveSetting(db, "ai.config", JSON.stringify(c), admin.id);
  return readSettings(db);
}

// ---------------------------------------------------------------------------
// Verbrauch und Limits (Monat in Europe/Berlin)

export function berlinMonth(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit" }).formatToParts(date);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${pick("year")}-${pick("month")}`;
}
const monthName = (month: string) => new Date(`${month}-15T12:00:00Z`).toLocaleString("de-DE", { month: "long", timeZone: "UTC" });

function userLimits(db: Db, userId: string): { chat: number | null; images: number | null } {
  const row = get<{ chat_tokens: number | null; images: number | null }>(db, "SELECT chat_tokens, images FROM ai_user_limits WHERE user_id = ?", userId);
  const d = readConfig(db).limits;
  return { chat: row?.chat_tokens ?? d.chatTokensPerMonth, images: row?.images ?? d.imagesPerMonth };
}

export function usageInfo(db: Db, userId: string, month = berlinMonth()): AiUsageInfo {
  const row = get<{ tokens: number | null; images: number | null }>(db, "SELECT SUM(tokens) AS tokens, SUM(images) AS images FROM ai_usage WHERE user_id = ? AND month = ?", userId, month);
  const limits = userLimits(db, userId);
  return { month, chatTokens: row?.tokens ?? 0, chatTokenLimit: limits.chat, images: row?.images ?? 0, imageLimit: limits.images };
}

function checkLimit(db: Db, userId: string, kind: "chat" | "image") {
  const info = usageInfo(db, userId);
  const name = monthName(info.month);
  if (kind === "chat" && info.chatTokenLimit !== null && info.chatTokens >= info.chatTokenLimit) {
    throw new HttpError(429, `Dein KI-Kontingent für ${name} ist aufgebraucht (${info.chatTokens.toLocaleString("de-DE")} von ${info.chatTokenLimit.toLocaleString("de-DE")} Tokens im Chat). Bitte den Admin um mehr oder warte bis zum nächsten Monat.`);
  }
  if (kind === "image" && info.imageLimit !== null && info.images >= info.imageLimit) {
    throw new HttpError(429, `Dein KI-Kontingent für ${name} ist aufgebraucht (${info.images} von ${info.imageLimit} Bildern). Bitte den Admin um mehr oder warte bis zum nächsten Monat.`);
  }
}

function recordUsage(db: Db, userId: string, kind: "chat" | "image", provider: string, tokens: number, images: number): number {
  const result = run(db, "INSERT INTO ai_usage (user_id, month, kind, provider, tokens, images, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", userId, berlinMonth(), kind, provider, Math.max(0, Math.round(tokens)), images, nowIso());
  return Number(result.lastInsertRowid);
}
/** Reservierung nach dem Anbieteraufruf auf den tatsächlichen Verbrauch korrigieren */
function settleUsage(db: Db, rowId: number, tokens: number, images: number) {
  run(db, "UPDATE ai_usage SET tokens = ?, images = ? WHERE id = ?", Math.max(0, Math.round(tokens)), images, rowId);
}

// Höchstens eine laufende KI-Anfrage je Person (sonst umgehen parallele Anfragen das Kontingent, weil der Verbrauch erst
// nach der Antwort feststeht). Zusätzlich wird vor dem Anbieteraufruf der geschätzte Verbrauch gebucht und danach korrigiert.
const busy = new Set<string>();
async function exclusive<T>(userId: string, work: () => Promise<T>): Promise<T> {
  if (busy.has(userId)) throw new HttpError(409, "Es läuft schon eine Anfrage. Bitte warte, bis sie fertig ist.");
  busy.add(userId);
  try { return await work(); } finally { busy.delete(userId); }
}

export function usageForMonth(db: Db, month: string): AiUserUsage[] {
  const rows = all<{ id: string; name: string; tokens: number | null; images: number | null; chat_limit: number | null; image_limit: number | null }>(
    db,
    `SELECT u.id, u.name, (SELECT SUM(tokens) FROM ai_usage WHERE user_id = u.id AND month = ?) AS tokens,
            (SELECT SUM(images) FROM ai_usage WHERE user_id = u.id AND month = ?) AS images, l.chat_tokens AS chat_limit, l.images AS image_limit
     FROM users u LEFT JOIN ai_user_limits l ON l.user_id = u.id
     WHERE u.role = 'teacher' AND (
       EXISTS (SELECT 1 FROM ai_usage a WHERE a.user_id = u.id AND a.month = ?) OR l.user_id IS NOT NULL
       OR EXISTS (SELECT 1 FROM teacher_rights r WHERE r.user_id = u.id AND r.right_key IN ('author', 'moderator')))
     ORDER BY u.name COLLATE NOCASE`,
    month, month, month,
  );
  return rows.map((r) => ({ userId: r.id, name: r.name, month, chatTokens: r.tokens ?? 0, images: r.images ?? 0, chatTokenLimit: r.chat_limit, imageLimit: r.image_limit }));
}

// ---------------------------------------------------------------------------
// Anbieter aufrufen

const CHAT_TIMEOUT_MS = 90_000;
const IMAGE_TIMEOUT_MS = 150_000;

/** Zeitüberschreitung: der Anbieter hat die Anfrage evtl. trotzdem bearbeitet → die Reservierung bleibt gebucht */
class ProviderTimeout extends HttpError {}
const MAX_PROVIDER_BYTES = 25 * 1024 * 1024;

async function callProvider(url: string, key: string, body: unknown, timeoutMs: number, what: string, signal?: AbortSignal): Promise<unknown> {
  if (signal?.aborted) throw new RequestAborted();
  const target = await checkTarget(url);
  // Abbruch während der Adressprüfung: der Listener unten käme zu spät
  if (signal?.aborted) throw new RequestAborted();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  let response: Response;
  let text = "";
  try {
    response = await safeFetch(target, { method: "POST", signal: controller.signal, headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify(body) });
    try { text = (await readLimited(response, MAX_PROVIDER_BYTES, () => new HttpError(503, `${what}: Die Antwort des KI-Anbieters ist zu groß.`))).toString("utf8"); } catch (error) {
      if (error instanceof HttpError) throw error;
      if ((error as Error).name === "AbortError") throw error;
    }
  } catch (error) {
    if (signal?.aborted) throw new RequestAborted();
    if (error instanceof HttpError) throw error;
    if ((error as Error).name === "AbortError") throw new ProviderTimeout(503, `${what}: Der KI-Anbieter hat nicht rechtzeitig geantwortet. Bitte versuch es nochmal.`);
    throw new HttpError(503, `${what}: Der KI-Anbieter ist gerade nicht erreichbar.`);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
  let data: unknown = null;
  try { data = JSON.parse(text); } catch { /* kein JSON */ }
  if (!response.ok) throw providerError(response.status, data, target.isPrivate, what);
  if (!data) throw new HttpError(503, `${what}: Die Antwort des KI-Anbieters war nicht lesbar.`);
  return data;
}

/** Fehlerantwort des Anbieters in eine verständliche Meldung übersetzen */
function providerError(status: number, data: unknown, isPrivate: boolean, what: string): HttpError {
  const detail = (data as { error?: { message?: unknown } | string } | null)?.error;
  // bei internen Zielen (nur mit AI_ALLOW_PRIVATE_URLS) keinen Rohtext der Gegenstelle weitergeben
  const message = isPrivate ? "" : typeof detail === "string" ? detail : typeof detail?.message === "string" ? detail.message : "";
  // Limit oder Guthaben des Schlüssels erschöpft: 402 immer, 403/429 mit passendem Text (OpenRouter „key limit“, OpenAI „insufficient_quota“)
  const code = typeof detail === "object" && detail && typeof (detail as { code?: unknown }).code === "string" ? (detail as { code: string }).code : "";
  if (status === 402 || ((status === 403 || status === 429) && /credit|quota|balance|insufficient|key limit|spending limit/i.test(`${message} ${code}`))) {
    return new HttpError(503, `${what}: Das Kontingent des KI-Schlüssels ist aufgebraucht. Der Admin kann das Limit beim Anbieter erhöhen. Bis dahin geht es nur ohne KI.`);
  }
  if (status === 401 || status === 403) return new HttpError(503, `${what}: Der KI-Anbieter hat den Schlüssel abgelehnt. Der Admin kann ihn unter Verwaltung → KI prüfen.`);
  if (status === 429) return new HttpError(503, `${what}: Der KI-Anbieter ist gerade überlastet oder sein Limit ist erreicht. Bitte später nochmal.`);
  return new HttpError(503, `${what}: Der KI-Anbieter meldet einen Fehler (${status})${message ? `: ${message.slice(0, 200).replace(/[.\s]+$/, "")}` : ""}.`);
}

// ---------------------------------------------------------------------------
// Chat gestreamt (Server-Sent Events, OpenAI-kompatibel): Text und Werkzeugaufrufe kommen stückweise – die Lehrkraft sieht live,
// was die KI tut. Liefert der Anbieter kein Streaming (JSON), wird die Antwort wie bisher gelesen.

/** ohne neue Daten so lange warten, insgesamt höchstens so lange je Runde */
const STREAM_IDLE_MS = 60_000;
const STREAM_TOTAL_MS = 300_000;

type ToolCallAcc = { id: string; name: string; args: string };

async function callProviderStream(url: string, key: string, body: Record<string, unknown>, what: string, signal: AbortSignal | undefined, onEvent: (event: ChatStreamEvent) => void): Promise<ChatCompletion> {
  if (signal?.aborted) throw new RequestAborted();
  const target = await checkTarget(url);
  // Abbruch während der Adressprüfung: der Listener unten käme zu spät
  if (signal?.aborted) throw new RequestAborted();
  const controller = new AbortController();
  let idle: ReturnType<typeof setTimeout> | undefined;
  const resetIdle = () => { clearTimeout(idle); idle = setTimeout(() => controller.abort(), STREAM_IDLE_MS); };
  const total = setTimeout(() => controller.abort(), STREAM_TOTAL_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  try {
    resetIdle();
    const response = await safeFetch(target, {
      method: "POST", signal: controller.signal,
      headers: { "Content-Type": "application/json", Accept: "text/event-stream", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ ...body, stream: true, stream_options: { include_usage: true } }),
    });
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !type.includes("text/event-stream")) {
      // kein Stream (Fehler oder Anbieter ohne Streaming): als JSON lesen
      const text = (await readLimited(response, MAX_PROVIDER_BYTES, () => new HttpError(503, `${what}: Die Antwort des KI-Anbieters ist zu groß.`))).toString("utf8");
      let data: unknown = null;
      try { data = JSON.parse(text); } catch { /* kein JSON */ }
      if (!response.ok) throw providerError(response.status, data, target.isPrivate, what);
      if (!data) throw new HttpError(503, `${what}: Die Antwort des KI-Anbieters war nicht lesbar.`);
      return data as ChatCompletion;
    }
    if (!response.body) throw new HttpError(503, `${what}: Die Antwort des KI-Anbieters war leer.`);
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "", bytes = 0, content = "", finish: string | null = null;
    let usage: ChatCompletion["usage"];
    const calls: ToolCallAcc[] = [];
    const shown = new Map<number, number>();
    const handle = (line: string) => {
      if (!line.startsWith("data:")) return;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") return;
      let chunk: { choices?: { delta?: { content?: string | null; tool_calls?: { index?: number; id?: string; function?: { name?: string; arguments?: string } }[] }; finish_reason?: string | null }[]; usage?: ChatCompletion["usage"] };
      try { chunk = JSON.parse(payload); } catch { return; }
      if (chunk.usage) usage = chunk.usage;
      const choice = chunk.choices?.[0];
      if (!choice) return;
      if (choice.finish_reason) finish = choice.finish_reason;
      const delta = choice.delta;
      if (typeof delta?.content === "string" && delta.content) { content += delta.content; onEvent({ t: "text", delta: delta.content }); }
      for (const part of delta?.tool_calls ?? []) {
        const index = part.index ?? 0;
        const call = (calls[index] ??= { id: "", name: "", args: "" });
        if (part.id) call.id = part.id;
        if (part.function?.name) call.name += part.function.name;
        if (part.function?.arguments) call.args += part.function.arguments;
        // Fortschritt beim Schreiben der Änderungen (gedrosselt: alle 300 Zeichen)
        if (call.name && call.args.length - (shown.get(index) ?? -300) >= 300) { shown.set(index, call.args.length); onEvent({ t: "tool", name: call.name, chars: call.args.length }); }
      }
    };
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      resetIdle();
      bytes += value.length;
      if (bytes > MAX_PROVIDER_BYTES) { void reader.cancel().catch(() => undefined); throw new HttpError(503, `${what}: Die Antwort des KI-Anbieters ist zu groß.`); }
      buffer += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = buffer.indexOf("\n")) >= 0) { handle(buffer.slice(0, nl).replace(/\r$/, "")); buffer = buffer.slice(nl + 1); }
    }
    if (buffer.trim()) handle(buffer.trim());
    const toolCalls = calls.filter(Boolean).map((call, i) => ({ id: call.id || `call_${i}`, type: "function" as const, function: { name: call.name, arguments: call.args } }));
    return { choices: [{ message: { role: "assistant", content, ...(toolCalls.length ? { tool_calls: toolCalls } : {}) } as ChatMessage, finish_reason: finish }], usage };
  } catch (error) {
    if (signal?.aborted) throw new RequestAborted();
    if (error instanceof HttpError) throw error;
    if ((error as Error).name === "AbortError") throw new ProviderTimeout(503, `${what}: Der KI-Anbieter hat nicht rechtzeitig geantwortet. Bitte versuch es nochmal.`);
    throw new HttpError(503, `${what}: Der KI-Anbieter ist gerade nicht erreichbar.`);
  } finally {
    clearTimeout(idle);
    clearTimeout(total);
    signal?.removeEventListener("abort", onAbort);
  }
}

const NO_KEY = "Kein KI-Schlüssel eingetragen. Der Admin kann ihn unter Verwaltung → KI eintragen.";

interface ChatCompletion {
  choices?: { message?: ChatMessage; finish_reason?: string | null }[];
  usage?: { total_tokens?: number; prompt_tokens?: number; completion_tokens?: number; prompt_cache_hit_tokens?: number };
}

/**
 * Verbrauch in Tokens: Eingabe aus dem Zwischenspeicher des Anbieters (DeepSeek: prompt_cache_hit_tokens, gleicher
 * Auftrag wie beim letzten Mal) zählt nur zu 10 % – das entspricht etwa dem Preis, und der lange Auftrag kostet sonst das
 * ganze Kontingent.
 */
export function countTokens(usage: ChatCompletion["usage"]): number {
  if (!usage) return 0;
  const prompt = usage.prompt_tokens ?? 0;
  const completion = usage.completion_tokens ?? Math.max(0, (usage.total_tokens ?? 0) - prompt);
  const hit = Math.min(prompt, usage.prompt_cache_hit_tokens ?? 0);
  return Math.ceil(prompt - hit + hit * 0.1 + completion);
}

/** Ereignisse einer Chat-Runde für die Live-Anzeige */
export type ChatStreamEvent = { t: "text"; delta: string } | { t: "tool"; name: string; chars: number };
/** grobe Schätzung (4 Zeichen ≈ 1 Token) */
const estimateTokens = (value: unknown) => Math.ceil((typeof value === "string" ? value : JSON.stringify(value ?? "")).length / 4);

/** ein Anbieter-Aufruf mit Werkzeugen; prüft vorher das Kontingent, reserviert den geschätzten Verbrauch und korrigiert ihn danach */
async function chatRound(db: Db, secret: string, user: UserRow, messages: ChatMessage[], signal?: AbortSignal, onEvent?: (event: ChatStreamEvent) => void): Promise<CompletionResult> {
  const key = readKey(db, secret, "chat");
  if (!key) throw new HttpError(503, NO_KEY);
  if (signal?.aborted) throw new RequestAborted();
  checkLimit(db, user.id, "chat");
  const { chat } = readConfig(db);
  // Reservierung: Eingabe + Werkzeugbeschreibungen + halbe Höchstlänge der Antwort; bei Abbruch/Zeitüberschreitung bleibt sie stehen
  const maxTokens = chat.maxTokens;
  const reserved = estimateTokens(messages) + estimateTokens(CHAT_TOOLS) + maxTokens / 2;
  const rowId = recordUsage(db, user.id, "chat", chat.provider, reserved, 0);
  let data: ChatCompletion;
  try {
    const request = { model: chat.model, messages, tools: CHAT_TOOLS, temperature: 0.3, max_tokens: maxTokens };
    data = onEvent
      ? await callProviderStream(`${chat.baseUrl}/chat/completions`, key, request, "KI-Chat", signal, onEvent)
      : (await callProvider(`${chat.baseUrl}/chat/completions`, key, { ...request, stream: false }, CHAT_TIMEOUT_MS, "KI-Chat", signal)) as ChatCompletion;
  } catch (error) {
    // Abbruch durch die Person: die Eingabe ist beim Anbieter angekommen (nur die geschätzte Eingabe buchen, nicht die halbe Antwort)
    if (error instanceof RequestAborted) settleUsage(db, rowId, estimateTokens(messages) + estimateTokens(CHAT_TOOLS), 0);
    else if (!(error instanceof ProviderTimeout)) settleUsage(db, rowId, 0, 0); // klarer Fehler: nichts verbraucht
    throw error;
  }
  // ohne Verbrauchsangabe grob schätzen, damit das Limit trotzdem greift
  const tokens = data.usage ? countTokens(data.usage) : estimateTokens(messages) + estimateTokens(data.choices ?? "");
  settleUsage(db, rowId, tokens, 0);
  const choice = data.choices?.[0];
  if (!choice?.message) throw new HttpError(503, "KI-Chat: Der KI-Anbieter hat keine Antwort geliefert.");
  return { message: { ...choice.message, role: "assistant" }, finishReason: choice.finish_reason ?? null };
}

// ---------------------------------------------------------------------------
// Chat (Werkzeug-Schleife in server/workshop-chat.ts)

const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 8000;
const MAX_CONTEXT_CHARS = 60_000;

function cleanMessages(raw: unknown): WorkshopChatMessage[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new HttpError(400, "Bitte schreib eine Nachricht.");
  const messages = raw.slice(-MAX_MESSAGES).map((m): WorkshopChatMessage => {
    const item = m as Partial<WorkshopChatMessage> | null;
    if (!item || (item.role !== "user" && item.role !== "assistant") || typeof item.content !== "string") throw new HttpError(400, "Die Nachrichten haben ein falsches Format.");
    return { role: item.role, content: item.content.slice(0, MAX_MESSAGE_CHARS) };
  });
  if (messages.at(-1)!.role !== "user" || !messages.at(-1)!.content.trim()) throw new HttpError(400, "Die letzte Nachricht muss von dir sein und darf nicht leer sein.");
  return messages;
}

/** übernimmt vom Prüfbericht des Browsers nur die Form (Texte und Zahlen); alles andere → ignorieren */
export function sanitizeReport(raw: unknown): WorkshopTestReport | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.issues)) return null;
  const issues = r.issues.slice(0, 60).flatMap((i): WorkshopTestReport["issues"] => {
    const item = i as Record<string, unknown> | null;
    if (!item || typeof item !== "object" || typeof item.message !== "string") return [];
    return [{ level: item.level === "error" ? "error" : "warning", where: typeof item.where === "string" ? item.where.slice(0, 200) : "", message: item.message.slice(0, 500) }];
  });
  const variety = (Array.isArray(r.variety) ? r.variety : []).slice(0, 20).flatMap((v): WorkshopTestReport["variety"] => {
    const item = v as Record<string, unknown> | null;
    return item && typeof item.level === "number" && typeof item.distinct === "number" && typeof item.tried === "number" ? [{ level: item.level, distinct: item.distinct, tried: item.tried }] : [];
  });
  return { ok: r.ok === true, issues, variety, samples: [] };
}

/** `signal`: Abbruch der Anfrage – stoppt den Anbieteraufruf und die Prüfläufe, löst die Sperre sofort und bucht nur Verbrauchtes */
/** `emit`: Live-Ereignisse (Runde, Schritte, gestreamter Text) – nur beim gestreamten Chat */
export function workshopChat(db: Db, secret: string, user: UserRow, body: Record<string, unknown>, signal?: AbortSignal, emit?: (event: WorkshopChatEvent) => void): Promise<WorkshopChatResponse> {
  return exclusive(user.id, () => chatConversation(db, secret, user, body, signal, emit));
}

async function chatConversation(db: Db, secret: string, user: UserRow, body: Record<string, unknown>, signal?: AbortSignal, emit?: (event: WorkshopChatEvent) => void): Promise<WorkshopChatResponse> {
  const messages = cleanMessages(body.messages);
  const report = sanitizeReport(body.report);
  const hasTemplate = body.template !== undefined && body.template !== null;
  let context = "";
  if (hasTemplate) {
    // erst die Tiefe prüfen: JSON.stringify auf 30 000-fach verschachteltem JSON wirft sonst einen 500er
    if (tooDeep(body.template)) throw new HttpError(400, `Die Vorlage ist zu tief verschachtelt (höchstens ${MAX_TEMPLATE_DEPTH} Ebenen).`);
    const json = JSON.stringify(body.template);
    if (json.length > MAX_CONTEXT_CHARS) throw new HttpError(413, "Die Vorlage ist für den KI-Chat zu groß.");
    context += `Aktuelle Vorlage im Editor (Pfade für vorlage_aendern beziehen sich hierauf):\n${json}\n`;
  } else {
    const notation = body.notation === "typst" ? "Typst" : "TeX";
    context += `Im Editor gibt es noch keine Vorlage – neue Übungen mit vorlage_ersetzen anlegen (Formeln in ${notation}${notation === "Typst" ? ', also "notation": "typst"' : ""}).\n`;
  }
  const rt = reportText(report);
  if (rt) context += `\nLetzter Prüfbericht zur aktuellen Vorlage:\n${rt.slice(0, 6000)}\n`;
  // Auftrag zuerst und unverändert (Zwischenspeicher des Anbieters), Kontext als eigene Nachricht davor
  const thread: ChatMessage[] = [
    { role: "system", content: chatSystemPrompt() },
    { role: "system", content: `=== Kontext ===\n${context}` },
    ...messages.map((m): ChatMessage => ({ role: m.role, content: m.content })),
  ];
  const result = await runChat(thread, hasTemplate ? body.template : null, (round, sig) => chatRound(db, secret, user, round, sig, emit), user.id, signal, emit);
  return { reply: result.reply, template: result.template, report: result.report, steps: result.steps, usage: usageInfo(db, user.id) };
}

// ---------------------------------------------------------------------------
// Bilder

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
/** Quote je Person (Admins ausgenommen) */
export const MAX_IMAGES_PER_USER = 100;
export const MAX_IMAGE_BYTES_PER_USER = 200 * 1024 * 1024;
/** Bild, das der Anbieter per URL liefert: höchstens so viel laden */
const MAX_PROVIDER_IMAGE_BYTES = 4 * 1024 * 1024;
const TRANSPARENT_SUFFIX = " Freigestellt auf transparentem Hintergrund, ohne Rahmen und ohne Boden-Schatten.";
const STYLE_SUFFIX = ` Stil: schlichte, freundliche Illustration für ein ${profil.fach}-Arbeitsblatt, keine Schrift im Bild, keine Zahlen.`;

/** Bildart an den ersten Bytes erkennen (nicht der Dateiendung oder dem Content-Type trauen) */
export function sniffImage(bytes: Uint8Array): "image/png" | "image/jpeg" | "image/webp" | null {
  const eq = (offset: number, sig: number[]) => sig.every((b, i) => bytes[offset + i] === b);
  if (bytes.length > 12 && eq(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (bytes.length > 12 && eq(0, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (bytes.length > 12 && eq(0, [0x52, 0x49, 0x46, 0x46]) && eq(8, [0x57, 0x45, 0x42, 0x50])) return "image/webp";
  return null;
}

interface ImageRow { id: string; owner_id: string | null; mime: string; bytes: number; prompt: string | null; created_at: string }
const imageInfo = (r: ImageRow): WorkshopImageInfo => ({ id: r.id, src: `/api/workshop/images/${r.id}`, prompt: r.prompt, bytes: r.bytes, createdAt: r.created_at });
const IMAGE_COLUMNS = "id, owner_id, mime, bytes, prompt, created_at";

/** Quote prüfen (Admins ausgenommen) */
function checkImageQuota(db: Db, config: Config | null, user: UserRow, incoming: number) {
  if (config && isAdmin(user, config)) return;
  const row = get<{ n: number; bytes: number | null }>(db, "SELECT COUNT(*) AS n, SUM(bytes) AS bytes FROM workshop_images WHERE owner_id = ?", user.id);
  if ((row?.n ?? 0) >= MAX_IMAGES_PER_USER) throw new HttpError(429, `Du hast schon ${MAX_IMAGES_PER_USER} Bilder gespeichert. Bitte lösche nicht mehr benutzte Bilder.`);
  if ((row?.bytes ?? 0) + incoming > MAX_IMAGE_BYTES_PER_USER) throw new HttpError(429, `Deine Bilder belegen schon ${Math.round((MAX_IMAGE_BYTES_PER_USER) / 1024 / 1024)} MB. Bitte lösche nicht mehr benutzte Bilder.`);
}

function storeImage(db: Db, ownerId: string, mime: string, data: Buffer, prompt: string | null): WorkshopImageInfo {
  const id = crypto.randomBytes(9).toString("base64url");
  const createdAt = nowIso();
  run(db, "INSERT INTO workshop_images (id, owner_id, mime, bytes, data, prompt, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", id, ownerId, mime, data.length, data, prompt, createdAt);
  return imageInfo({ id, owner_id: ownerId, mime, bytes: data.length, prompt, created_at: createdAt });
}

export function listImages(db: Db, config: Config, user: UserRow, all_: boolean): WorkshopImageInfo[] {
  const everything = all_ && (isAdmin(user, config) || hasRight(db, config, user, "moderator"));
  const rows = everything
    ? all<ImageRow>(db, `SELECT ${IMAGE_COLUMNS} FROM workshop_images ORDER BY created_at DESC LIMIT 500`)
    : all<ImageRow>(db, `SELECT ${IMAGE_COLUMNS} FROM workshop_images WHERE owner_id = ? ORDER BY created_at DESC LIMIT 500`, user.id);
  return rows.map(imageInfo);
}

export function createImageUpload(db: Db, user: UserRow, bytes: Buffer, config: Config | null = null): WorkshopImageInfo {
  if (bytes.length === 0) throw new HttpError(400, "Die Bilddatei ist leer.");
  if (bytes.length > MAX_UPLOAD_BYTES) throw new HttpError(413, "Das Bild ist größer als 2 MB. Bitte verkleinere es.");
  const mime = sniffImage(bytes);
  if (!mime) throw new HttpError(415, "Bitte ein Bild als PNG, JPEG oder WebP hochladen.");
  checkImageDimensions(bytes, mime);
  if (!(config && isAdmin(user, config))) rateLimit(`upload:${user.id}`, 20, 60_000, "Zu viele Uploads in kurzer Zeit. Bitte warte eine Minute.");
  checkImageQuota(db, config, user, bytes.length);
  // Ort, Kamera, Autor u. Ä. (EXIF, XMP, Textchunks) werden nicht gespeichert – die Bilder sind für alle Kinder sichtbar
  return storeImage(db, user.id, mime, stripImageMetadata(bytes, mime), null);
}

/** `signal`: Abbruch der Anfrage – stoppt den Anbieteraufruf und löst die Sperre (das Bild bleibt gebucht: der Anbieter hat den Auftrag) */
export function generateImage(db: Db, secret: string, user: UserRow, args: { prompt: string; size?: string; style?: boolean; transparent?: boolean }, config: Config | null = null, signal?: AbortSignal): Promise<{ image: WorkshopImageInfo; usage: AiUsageInfo }> {
  return exclusive(user.id, () => generateImageNow(db, secret, user, args, config, signal));
}

async function generateImageNow(db: Db, secret: string, user: UserRow, { prompt, size, style = true, transparent = false }: { prompt: string; size?: string; style?: boolean; transparent?: boolean }, config: Config | null, signal?: AbortSignal): Promise<{ image: WorkshopImageInfo; usage: AiUsageInfo }> {
  const text = prompt.trim();
  if (text.length < 3) throw new HttpError(400, "Bitte beschreibe, was auf dem Bild zu sehen sein soll.");
  if (text.length > 1000) throw new HttpError(400, "Die Beschreibung ist zu lang (höchstens 1000 Zeichen).");
  const key = readKey(db, secret, "image");
  if (!key) throw new HttpError(503, NO_KEY);
  checkLimit(db, user.id, "image");
  if (!(config && isAdmin(user, config))) rateLimit(`generate:${user.id}`, 5, 60_000, "Zu viele Bilder in kurzer Zeit. Bitte warte eine Minute.");
  checkImageQuota(db, config, user, 0);
  const { image } = readConfig(db);
  const wanted = size ?? image.size;
  if (!(IMAGE_SIZES.includes(wanted) || /^\d{3,4}x\d{3,4}$/.test(wanted))) throw new HttpError(400, "Diese Bildgröße ist nicht möglich.");
  // gpt-image-Modelle: immer WebP (klein, kann Transparenz); transparenter Hintergrund auf Wunsch. Andere Modelle kennen die
  // Angaben nicht – dort ohne (und ohne Transparenz)
  const gptImage = /^gpt-image/i.test(image.model);
  if (transparent && !gptImage) throw new HttpError(400, "Transparenter Hintergrund geht nur mit einem gpt-image-Modell (Verwaltung → KI → Bilder).");
  // Reservierung: das Bild gilt ab dem Anbieteraufruf als gebucht; ein klarer Fehler gibt es wieder frei, eine Zeitüberschreitung nicht
  const rowId = recordUsage(db, user.id, "image", "openai", 0, 1);
  let answered = false;
  try {
    const data = (await callProvider(`${image.baseUrl}/images/generations`, key, { model: image.model, prompt: (style ? text + STYLE_SUFFIX : text) + (transparent ? TRANSPARENT_SUFFIX : ""), size: wanted, quality: image.quality, n: 1, ...(gptImage ? { output_format: "webp", ...(transparent ? { background: "transparent" } : {}) } : {}) }, IMAGE_TIMEOUT_MS, "Bild", signal)) as { data?: { b64_json?: string; url?: string }[] };
    answered = true; // der Anbieter hat gerechnet – bleibt gebucht, auch wenn das Bild nicht brauchbar ist
    const item = data.data?.[0];
    let bytes: Buffer | null = null;
    if (typeof item?.b64_json === "string") bytes = Buffer.from(item.b64_json, "base64");
    else if (typeof item?.url === "string") {
      try {
        const target = await checkTarget(item.url);
        const res = await safeFetch(target, { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(30_000)]) : AbortSignal.timeout(30_000) });
        if (res.ok) bytes = await readLimited(res, MAX_PROVIDER_IMAGE_BYTES, () => new HttpError(503, "Bild: Das Bild des KI-Anbieters ist zu groß."));
      } catch (error) {
        if (signal?.aborted) throw new RequestAborted();
        if (error instanceof HttpError && error.status === 503) throw error;
        /* unten: kein brauchbares Bild */
      }
    }
    if (bytes && bytes.length > MAX_PROVIDER_IMAGE_BYTES * 2) bytes = null;
    const mime = bytes ? sniffImage(bytes) : null;
    if (!bytes || !mime) throw new HttpError(503, "Bild: Der KI-Anbieter hat kein brauchbares Bild geliefert.");
    try { checkImageDimensions(bytes, mime); } catch { throw new HttpError(503, "Bild: Der KI-Anbieter hat ein unbrauchbares oder zu großes Bild geliefert (höchstens 4096 × 4096 Pixel)."); }
    const stored = storeImage(db, user.id, mime, stripImageMetadata(bytes, mime), text);
    return { image: stored, usage: usageInfo(db, user.id) };
  } catch (error) {
    if (!answered && !(error instanceof ProviderTimeout) && !(error instanceof RequestAborted)) settleUsage(db, rowId, 0, 0);
    throw error;
  }
}

/** Löschen: nur eigene (Admin: jedes) und nur, solange keine gespeicherte Fassung einer Übung das Bild nutzt */
export function deleteImage(db: Db, config: Config, user: UserRow, id: string) {
  const row = get<ImageRow>(db, `SELECT ${IMAGE_COLUMNS} FROM workshop_images WHERE id = ?`, id);
  if (!row) throw new HttpError(404, "Dieses Bild gibt es nicht.");
  if (row.owner_id !== user.id && !isAdmin(user, config)) throw new HttpError(403, "Du kannst nur deine eigenen Bilder löschen.");
  const used = get(db, "SELECT 1 FROM workshop_versions WHERE instr(template, ?) > 0 LIMIT 1", `/api/workshop/images/${id}`);
  if (used) throw new HttpError(409, "Dieses Bild wird in einer Übung verwendet und kann nicht gelöscht werden.");
  run(db, "DELETE FROM workshop_images WHERE id = ?", id);
}

// ---------------------------------------------------------------------------
// Routen

/** /api/admin/ai – nur Admins */
export function aiAdminRoutes({ db, config, secret }: { db: Db; config: Config; secret: string }) {
  const app = new Hono<AppEnv>();
  const requireAdmin = (c: Context<AppEnv>): UserRow => {
    const user = c.get("user");
    if (!user) throw new HttpError(401, "Du bist nicht angemeldet. Bitte melde dich an.");
    if (!isAdmin(user, config)) throw new HttpError(403, "Die KI-Einstellungen darf nur der Admin ändern.");
    return user;
  };
  app.get("/", (c) => { requireAdmin(c); return c.json(readSettings(db)); });
  app.put("/", async (c) => {
    const admin = requireAdmin(c);
    return c.json(updateSettings(db, secret, admin, (await readJson(c)) as AiSettingsUpdate));
  });
  app.get("/usage", (c) => {
    requireAdmin(c);
    const month = c.req.query("month") ?? berlinMonth();
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new HttpError(400, "Der Monat muss als JJJJ-MM angegeben werden.");
    return c.json(usageForMonth(db, month));
  });
  app.put("/limits/:userId", async (c) => {
    requireAdmin(c);
    const target = get<UserRow>(db, "SELECT * FROM users WHERE id = ?", c.req.param("userId"));
    if (!target || target.role !== "teacher") throw new HttpError(404, "Diese Lehrkraft gibt es nicht.");
    const body = await readJson(c);
    const chat = "chatTokenLimit" in body ? boundedInt(body.chatTokenLimit, "Chat-Kontingent") : null;
    const images = "imageLimit" in body ? boundedInt(body.imageLimit, "Bild-Kontingent", 100000) : null;
    if (chat === null && images === null) run(db, "DELETE FROM ai_user_limits WHERE user_id = ?", target.id);
    else run(db, "INSERT INTO ai_user_limits (user_id, chat_tokens, images, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET chat_tokens = excluded.chat_tokens, images = excluded.images, updated_at = excluded.updated_at", target.id, chat, images, nowIso());
    return c.json(usageForMonth(db, berlinMonth()).find((u) => u.userId === target.id) ?? null);
  });
  return app;
}

/** /api/workshop/ai – Chat und eigener Verbrauch */
export function workshopAiRoutes({ db, config, secret }: { db: Db; config: Config; secret: string }) {
  const app = new Hono<AppEnv>();
  app.get("/usage", (c) => c.json(usageInfo(db, requireAuthor(db, config, c.get("user")).id)));
  app.post("/chat", async (c) => {
    const user = requireAuthor(db, config, c.get("user"));
    // Live-Ansicht: Accept application/x-ndjson → je Zeile ein Ereignis (Runde, Schritt, Text-Stück), zum Schluss „done“
    if ((c.req.header("accept") ?? "").includes("application/x-ndjson")) {
      const body = await readJson(c);
      const signal = c.req.raw.signal;
      const encoder = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          const send = (event: WorkshopChatEvent | { t: "ping" }) => { try { controller.enqueue(encoder.encode(JSON.stringify(event) + "\n")); } catch { /* Verbindung zu */ } };
          // Lebenszeichen, damit Proxys die ruhige Verbindung (Prüflauf) nicht schließen
          const ping = setInterval(() => send({ t: "ping" }), 15_000);
          try {
            send({ t: "done", response: await workshopChat(db, secret, user, body, signal, send) });
          } catch (error) {
            if (!(error instanceof RequestAborted)) {
              if (!(error instanceof HttpError)) console.error("[ki-chat]", error);
              send({ t: "error", error: error instanceof HttpError ? error.message : "Interner Fehler beim KI-Chat.", status: error instanceof HttpError ? error.status : 500 });
            }
          } finally {
            clearInterval(ping);
            try { controller.close(); } catch { /* schon zu */ }
          }
        },
      });
      return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" } });
    }
    try {
      return c.json(await workshopChat(db, secret, user, await readJson(c), c.req.raw.signal));
    } catch (error) {
      // Client hat abgebrochen: niemand wartet mehr auf die Antwort (nginx-Konvention 499)
      if (error instanceof RequestAborted) return c.json({ error: "Abgebrochen." }, 499 as never);
      throw error;
    }
  });
  return app;
}

/** /api/workshop/images – Bilder; nur GET /:id ist öffentlich */
export function workshopImageRoutes({ db, config, secret }: { db: Db; config: Config; secret: string }) {
  const app = new Hono<AppEnv>();
  app.get("/", (c) => c.json(listImages(db, config, requireAuthor(db, config, c.get("user")), c.req.query("alle") === "1")));

  // Upload als JSON { data: <Base64> } (die Anfrageprüfung verlangt JSON); Größe und Bildart prüft der Server selbst
  app.post("/", async (c) => {
    const user = requireAuthor(db, config, c.get("user"));
    const body = await readJson(c);
    if (typeof body.data !== "string") throw new HttpError(400, "Es fehlt das Bild (data als Base64).");
    const base64 = body.data.replace(/^data:[^,]*,/, "");
    if (base64.length > Math.ceil(MAX_UPLOAD_BYTES * 4 / 3) + 16) throw new HttpError(413, "Das Bild ist größer als 2 MB. Bitte verkleinere es.");
    return c.json(createImageUpload(db, user, Buffer.from(base64, "base64"), config));
  });

  app.post("/generate", async (c) => {
    const user = requireAuthor(db, config, c.get("user"));
    const body = await readJson(c);
    if (typeof body.prompt !== "string") throw new HttpError(400, "Es fehlt die Beschreibung des Bildes.");
    if (body.size !== undefined && typeof body.size !== "string") throw new HttpError(400, "Die Bildgröße muss ein Text sein.");
    try {
      return c.json(await generateImage(db, secret, user, { prompt: body.prompt, size: body.size as string | undefined, style: body.style !== false, transparent: body.transparent === true }, config, c.req.raw.signal));
    } catch (error) {
      if (error instanceof RequestAborted) return c.json({ error: "Abgebrochen." }, 499 as never);
      throw error;
    }
  });

  app.delete("/:id", (c) => {
    const user = requireAuthor(db, config, c.get("user"));
    deleteImage(db, config, user, c.req.param("id"));
    return c.json({ ok: true as const });
  });

  // öffentlich: die Kinder sehen die Bilder in den Übungen. IDs sind zufällig und ändern sich nie; trotzdem nur privat und einen Tag zwischenspeichern (Bilder können zurückgezogen/gelöscht werden, gemeinsame Proxys sollen sie nicht behalten)
  app.get("/:id", (c) => {
    const row = get<{ mime: string; data: Uint8Array }>(db, "SELECT mime, data FROM workshop_images WHERE id = ?", c.req.param("id"));
    if (!row) throw new HttpError(404, "Dieses Bild gibt es nicht.");
    return new Response(new Uint8Array(row.data), {
      headers: { "Content-Type": row.mime, "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox" },
    });
  });
  return app;
}
