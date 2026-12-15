// Web-Push ohne Zusatzpaket, nur mit node:crypto: Verschlüsselung nach RFC 8291 (aes128gcm, RFC 8188) und Absender-Ausweis nach
// RFC 8292 (VAPID, ES256). Die Nachricht ist Ende-zu-Ende verschlüsselt: Der Push-Dienst (Apple, Google, Mozilla) sieht nur, wann
// etwas an welches Gerät geht, nicht den Inhalt.
//
// Schlüssel: erzeugt der Server selbst und legt sie verschlüsselt in der Datenbank ab (keys.ts); feste Schlüssel aus der .env
// (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, optional VAPID_SUBJECT) haben Vorrang.

import { createECDH, createCipheriv, createPrivateKey, generateKeyPairSync, hkdfSync, randomBytes, sign } from "node:crypto";

export interface PushSubscriptionKeys { endpoint: string; p256dh: string; auth: string }
export interface VapidKeys { publicKey: string; privateKey: string; subject: string }

const b64u = (buf: Buffer | Uint8Array) => Buffer.from(buf).toString("base64url");
const fromB64u = (s: string) => Buffer.from(s, "base64url");

/** Neues Schlüsselpaar (öffentlich: 65 Byte unkomprimierter Punkt, privat: 32 Byte), beide base64url */
export function generateVapidKeys(): { publicKey: string; privateKey: string } {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const jwk = privateKey.export({ format: "jwk" }) as { d: string; x: string; y: string };
  return { publicKey: b64u(Buffer.concat([Buffer.from([4]), fromB64u(jwk.x), fromB64u(jwk.y)])), privateKey: jwk.d };
}

/** Schlüssel aus der Umgebung; null, wenn sie fehlen oder kaputt sind */
export function vapidFromEnv(env: NodeJS.ProcessEnv = process.env, fallbackSubject = "mailto:admin@localhost"): VapidKeys | null {
  const publicKey = env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = env.VAPID_PRIVATE_KEY?.trim();
  if (!publicKey || !privateKey) return null;
  if (fromB64u(publicKey).length !== 65 || fromB64u(privateKey).length !== 32) {
    console.error("[push] VAPID_PUBLIC_KEY oder VAPID_PRIVATE_KEY hat die falsche Länge: Mitteilungen bleiben aus.");
    return null;
  }
  return { publicKey, privateKey, subject: env.VAPID_SUBJECT?.trim() || fallbackSubject };
}

/** VAPID-Ausweis (JWT, ES256) für den Push-Dienst des Geräts, 12 Stunden gültig */
export function vapidAuthorization(endpoint: string, keys: VapidKeys, now = Date.now()): string {
  const pub = fromB64u(keys.publicKey);
  const key = createPrivateKey({ key: { kty: "EC", crv: "P-256", d: keys.privateKey, x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)) }, format: "jwk" });
  const header = b64u(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64u(Buffer.from(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: keys.subject })));
  const signature = sign("sha256", Buffer.from(`${header}.${claims}`), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${header}.${claims}.${b64u(signature)}, k=${keys.publicKey}`;
}

/** Inhalt für ein Gerät verschlüsseln (RFC 8291, ein Datensatz). `salt`/`serverKeys` nur für Tests. */
export function encryptPayload(payload: string | Buffer, sub: Pick<PushSubscriptionKeys, "p256dh" | "auth">, test?: { salt: Buffer; ecdh: ReturnType<typeof createECDH> }): Buffer {
  const uaPublic = fromB64u(sub.p256dh);
  const authSecret = fromB64u(sub.auth);
  if (uaPublic.length !== 65 || authSecret.length < 16) throw new Error("Ungültige Geräteschlüssel.");
  const ecdh = test?.ecdh ?? createECDH("prime256v1");
  if (!test) ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey();
  const shared = ecdh.computeSecret(uaPublic);
  const salt = test?.salt ?? randomBytes(16);
  const keyInfo = Buffer.concat([Buffer.from("WebPush: info\0"), uaPublic, asPublic]);
  const ikm = Buffer.from(hkdfSync("sha256", shared, authSecret, keyInfo, 32));
  const cek = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));
  const plain = Buffer.concat([Buffer.isBuffer(payload) ? payload : Buffer.from(payload, "utf8"), Buffer.from([2])]);
  const cipher = createCipheriv("aes-128-gcm", cek, nonce);
  const body = Buffer.concat([cipher.update(plain), cipher.final(), cipher.getAuthTag()]);
  const header = Buffer.alloc(21);
  salt.copy(header, 0);
  header.writeUInt32BE(4096, 16);
  header.writeUInt8(asPublic.length, 20);
  return Buffer.concat([header, asPublic, body]);
}

/** Nachricht an ein Gerät. `fach` und `offen` nur an Geräte der Merici-App (Paket 16): Fach der Mitteilung und offene Hausaufgaben dort (Zähler am Symbol) */
export interface PushMessage { title?: string; body: string; url?: string; tag?: string; fach?: string; offen?: number }
/** gone = Gerät abgemeldet (404/410): Anmeldung löschen; retry = später noch einmal; error = dauerhaft fehlgeschlagen */
export type PushOutcome = { ok: true } | { ok: false; gone?: boolean; retry?: boolean; status: number; message: string };

/** Eine Mitteilung an ein Gerät schicken. `ttl` = so lange hält der Push-Dienst sie vor, wenn das Gerät aus ist (Sekunden). */
export async function sendPush(sub: PushSubscriptionKeys, message: PushMessage, keys: VapidKeys, ttl = 24 * 3600, fetchImpl: typeof fetch = fetch): Promise<PushOutcome> {
  const body = encryptPayload(JSON.stringify(message), sub);
  const headers: Record<string, string> = {
    Authorization: vapidAuthorization(sub.endpoint, keys),
    "Content-Encoding": "aes128gcm",
    "Content-Type": "application/octet-stream",
    TTL: String(ttl),
    Urgency: "normal",
  };
  // Topic: eine neuere Mitteilung mit demselben Thema ersetzt eine noch nicht zugestellte (nur base64url-Zeichen, höchstens 32).
  // Nicht an Apple: web.push.apple.com lehnt die Mitteilung mit Topic ab (400 BadWebPushTopic, Safari auf Mac, iPad, iPhone)
  const topic = message.tag?.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32);
  if (topic && !isApple(sub.endpoint)) headers.Topic = topic;
  let res: Response;
  try {
    res = await fetchImpl(sub.endpoint, { method: "POST", headers, body: new Uint8Array(body), signal: AbortSignal.timeout(15_000) });
  } catch (error) {
    return { ok: false, retry: true, status: 0, message: String((error as Error)?.message ?? error).slice(0, 200) };
  }
  if (res.status >= 200 && res.status < 300) return { ok: true };
  const text = reasonOf((await res.text().catch(() => "")).slice(0, 200));
  if (res.status === 404 || res.status === 410) return { ok: false, gone: true, status: res.status, message: text || "Gerät abgemeldet" };
  return { ok: false, retry: res.status === 429 || res.status >= 500, status: res.status, message: text || `HTTP ${res.status}` };
}

function isApple(endpoint: string): boolean {
  try { const host = new URL(endpoint).hostname.toLowerCase(); return host === "push.apple.com" || host.endsWith(".push.apple.com"); } catch { return false; }
}

/** Antworttext des Push-Dienstes kurz machen: Apple schickt {"reason":"…"}, die anderen meist Klartext */
function reasonOf(text: string): string {
  try { const r = (JSON.parse(text) as { reason?: unknown }).reason; if (typeof r === "string" && r) return r; } catch { /* Klartext */ }
  return text.trim();
}

/** Push-Dienste der Browser (Chrome/Edge/Android: Google, Safari/iPad: Apple, Firefox: Mozilla, ältere Edge: Microsoft) */
const PUSH_HOSTS = ["fcm.googleapis.com", "android.googleapis.com", "push.apple.com", "push.services.mozilla.com", "notify.windows.com"];

/** Nur Adressen bekannter Push-Dienste (https) annehmen: Der Server ruft die Adresse später selbst auf, beliebige Adressen wären ein Einfallstor */
export function plausibleEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return false;
  try {
    const url = new URL(endpoint);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" && !url.port && PUSH_HOSTS.some((h) => host === h || host.endsWith("." + h));
  } catch { return false; }
}
